//! One poll of the loop: look up what GitHub and the board hold, apply the
//! rules, make the writes. `gh` and the board are traits, so the poll is
//! tested against in-memory fakes; `cli/factory.rs` supplies the real ones.

use super::rules::{self, Action, Card, Facts};

/// An open issue that carries factory labels.
#[derive(Clone, Debug)]
pub(crate) struct IssueRef {
    pub(crate) number: i64,
    /// Its title, for the Factory view only: never put in a prompt.
    pub(crate) title: String,
    /// The roles of its factory labels (`request`, `spec`, …).
    pub(crate) roles: Vec<String>,
}

/// What the loop asks of GitHub, as `gh` answers it.
pub(crate) trait Gh {
    /// `owner/name`, the repo this loop watches.
    fn repo(&self) -> &str;
    /// The open issues with a factory label.
    fn issues(&self) -> Result<Vec<IssueRef>, String>;
    /// `gh api repos/<repo>/issues/<n>/events`.
    fn events(&self, issue: i64) -> Result<serde_json::Value, String>;
    /// A collaborator's permission: `admin`, `write`, `read`, …
    fn permission(&self, login: &str) -> Result<String, String>;
    /// The texts of the issue's comments.
    fn comments(&self, issue: i64) -> Result<Vec<String>, String>;
    /// The head commit of the PR at `url`.
    fn pr_head(&self, url: &str) -> Result<String, String>;
    /// The paths of the files of the PR at `url` (`gh pr view --json files`).
    fn pr_files(&self, url: &str) -> Result<Vec<String>, String>;
    /// The head branch of the PR at `url`.
    fn pr_branch(&self, url: &str) -> Result<String, String>;
    fn edit_labels(&self, issue: i64, add: &[String], remove: &[String]) -> Result<(), String>;
    fn comment(&self, issue: i64, body: &str) -> Result<(), String>;
}

/// What the loop asks of the board and the clone.
pub(crate) trait Board {
    /// The factory cards of this repo that serve an issue (side terminals left out), oldest first.
    fn cards(&self) -> Result<Vec<Card>, String>;
    /// `git fetch origin <branch>` in the clone.
    fn fetch(&self, branch: &str) -> Result<(), String>;
    /// The commit a card's worktree is at, if it can be read.
    fn head_of(&self, worktree: &str) -> Option<String>;
    /// Starts a worktree card cut from `base`, In progress, and returns its id.
    fn start_card(
        &self,
        issue: i64,
        stage: &str,
        base: &str,
        prompt: &str,
    ) -> Result<String, String>;
}

/// Polls once and returns a line for each write it made (or failed to).
/// Only an unreadable issue list or board fails the poll; a failure on one
/// issue is a line, and the other issues go on.
pub(crate) fn poll_once(gh: &dyn Gh, board: &dyn Board) -> Result<Vec<String>, String> {
    let issues = gh.issues()?;
    let cards = board.cards()?;
    let mut log = Vec::new();
    for issue in issues {
        if let Err(e) = poll_issue(gh, board, &issue, &cards, &mut log) {
            log.push(format!("#{}: {e}", issue.number));
        }
    }
    Ok(log)
}

/// The snapshot the Factory view reads: the issues and cards as they are now.
pub(crate) fn snapshot_of(
    gh: &dyn Gh,
    board: &dyn Board,
    polled_at: i64,
    interval_secs: u64,
) -> Result<super::snapshot::Snapshot, String> {
    let cards = board.cards()?;
    let mut snapshot =
        super::snapshot::build(gh.repo(), polled_at, interval_secs, &gh.issues()?, &cards);
    for feature in &mut snapshot.features {
        if let Some(gate) = &mut feature.gate {
            fill_gate(gate, gh, board, &cards, feature.issue);
        }
    }
    Ok(snapshot)
}

/// What Read needs at a gate: the PR head, the one document, and where the
/// card's worktree stands. A PR `gh` cannot read leaves the gate without a
/// document; it never fails the snapshot.
fn fill_gate(
    gate: &mut super::snapshot::Gate,
    gh: &dyn Gh,
    board: &dyn Board,
    cards: &[Card],
    issue: i64,
) {
    let Some(pr) = gate.pr.clone() else { return };
    let Ok(head) = gh.pr_head(&pr) else { return };
    let worktree = cards
        .iter()
        .rev()
        .find(|c| c.issue == issue && c.stage == gate.stage)
        .and_then(|c| c.worktree.as_deref());
    // The document must be a real file inside the worktree (never a symlink out of it, never a deleted file).
    gate.doc_path = gh
        .pr_files(&pr)
        .ok()
        .and_then(|files| super::snapshot::pick_doc(&gate.stage, &files))
        .filter(|doc| worktree.is_none_or(|w| super::snapshot::doc_in_worktree(w, doc)));
    gate.worktree = super::snapshot::worktree_state(
        worktree.is_some(),
        worktree.and_then(|w| board.head_of(w)).as_deref(),
        &head,
    )
    .to_owned();
    gate.version = head;
}

fn poll_issue(
    gh: &dyn Gh,
    board: &dyn Board,
    issue: &IssueRef,
    cards: &[Card],
    log: &mut Vec<String>,
) -> Result<(), String> {
    let n = issue.number;
    let cards: Vec<Card> = cards.iter().filter(|c| c.issue == n).cloned().collect();
    let mut facts = Facts {
        roles: issue.roles.clone(),
        cards,
        ..Default::default()
    };
    if rules::wants_request_check(&facts.roles) {
        // Who added `request`, and may they write? Anything unknown says no.
        let events = gh.events(n)?;
        facts.request_by_writer = match rules::latest_labeler(&events, &rules::label("request")) {
            Some(login) => rules::can_write(&gh.permission(&login)?),
            None => false,
        };
    }
    if rules::wants_approval_check(&facts.roles) {
        // Who added `approved`, and may they write? Anything unknown says no.
        let events = gh.events(n)?;
        facts.approved_by_writer = match rules::latest_labeler(&events, &rules::label("approved")) {
            Some(login) => rules::can_write(&gh.permission(&login)?),
            None => false,
        };
    }
    if rules::wants_pr_head(&facts.roles, &facts.cards) {
        let pr = rules::gate_pr(&facts.roles, &facts.cards).unwrap_or_default();
        // The URL goes into a public comment, and its head is what an approval binds to.
        if !pr.contains(&format!("/{}/pull/", gh.repo())) {
            return Err(format!("{pr} is not a pull request of {}", gh.repo()));
        }
        facts.pr_head = Some(gh.pr_head(&pr)?);
        if rules::wants_approval_check(&facts.roles) {
            let branch = gh.pr_branch(&pr)?;
            if !crate::git::ops::valid_branch(&branch) {
                return Err(format!("odd branch name {branch} on {pr}"));
            }
            facts.pr_branch = Some(branch);
        }
    }
    if rules::wants_pr_head(&facts.roles, &facts.cards) || rules::wants_approval_check(&facts.roles)
    {
        let comments = gh.comments(n)?;
        facts.markers = rules::markers_in(comments.iter().map(String::as_str));
    }
    for action in rules::decide(n, &facts) {
        match action {
            Action::StartCard {
                issue,
                stage,
                fetch,
                base,
            } => {
                board.fetch(&fetch)?;
                let id = board.start_card(issue, stage, &base, &rules::prompt(issue, stage))?;
                log.push(format!("#{n}: started the {stage} card {id}"));
            }
            Action::Labels { add, remove } => {
                let names =
                    |roles: &[&str]| roles.iter().map(|r| rules::label(r)).collect::<Vec<_>>();
                gh.edit_labels(n, &names(&add), &names(&remove))?;
                log.push(format!(
                    "#{n}: labels +{} -{}",
                    add.join(","),
                    remove.join(",")
                ));
            }
            Action::Comment { marker, body } => {
                gh.comment(n, &rules::comment_body(&marker, &body))?;
                log.push(format!("#{n}: commented ({marker})"));
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;

    const PR: &str = "https://github.com/acme/app/pull/9";

    /// An in-memory GitHub with one issue, #7.
    struct FakeGh {
        roles: RefCell<Vec<String>>,
        labeled_by: &'static str,
        approved_by: &'static str,
        permission: &'static str,
        comments: RefCell<Vec<String>>,
        head: RefCell<&'static str>,
        /// Fail the next label edit.
        fail_edit: RefCell<bool>,
        asked_events: RefCell<u32>,
        files: RefCell<Vec<String>>,
    }
    impl FakeGh {
        fn new(roles: &[&str]) -> FakeGh {
            FakeGh {
                roles: RefCell::new(roles.iter().map(|r| r.to_string()).collect()),
                labeled_by: "owner",
                approved_by: "owner",
                permission: "admin",
                comments: RefCell::new(Vec::new()),
                head: RefCell::new("abc123"),
                fail_edit: RefCell::new(false),
                asked_events: RefCell::new(0),
                files: RefCell::new(Vec::new()),
            }
        }
        fn roles(&self) -> Vec<String> {
            self.roles.borrow().clone()
        }
    }
    impl Gh for FakeGh {
        fn repo(&self) -> &str {
            "acme/app"
        }
        fn issues(&self) -> Result<Vec<IssueRef>, String> {
            Ok(vec![IssueRef {
                number: 7,
                title: "A feature".into(),
                roles: self.roles(),
            }])
        }
        fn events(&self, _: i64) -> Result<serde_json::Value, String> {
            *self.asked_events.borrow_mut() += 1;
            Ok(serde_json::json!([
                {"event": "labeled", "label": {"name": "tabsh:factory:request"},
                 "actor": {"login": self.labeled_by}},
                {"event": "labeled", "label": {"name": "tabsh:factory:approved"},
                 "actor": {"login": self.approved_by}}]))
        }
        fn permission(&self, login: &str) -> Result<String, String> {
            Ok(if login == "owner" {
                self.permission
            } else {
                "read"
            }
            .to_owned())
        }
        fn comments(&self, _: i64) -> Result<Vec<String>, String> {
            Ok(self.comments.borrow().clone())
        }
        fn pr_head(&self, _: &str) -> Result<String, String> {
            Ok(self.head.borrow().to_string())
        }
        fn pr_branch(&self, _: &str) -> Result<String, String> {
            Ok("docs/issue-7-spec".into())
        }
        fn pr_files(&self, _: &str) -> Result<Vec<String>, String> {
            if self.head.borrow().is_empty() {
                return Err("gh cannot read the PR".into());
            }
            Ok(self.files.borrow().clone())
        }
        fn edit_labels(&self, _: i64, add: &[String], remove: &[String]) -> Result<(), String> {
            if self.fail_edit.replace(false) {
                return Err("gh failed".into());
            }
            let mut roles = self.roles.borrow_mut();
            let role = |l: &String| l.strip_prefix("tabsh:factory:").unwrap().to_owned();
            roles.retain(|r| !remove.iter().any(|l| role(l) == *r));
            roles.extend(add.iter().map(role));
            Ok(())
        }
        fn comment(&self, _: i64, body: &str) -> Result<(), String> {
            self.comments.borrow_mut().push(body.to_owned());
            Ok(())
        }
    }

    #[derive(Default)]
    struct FakeBoard {
        cards: RefCell<Vec<Card>>,
        started: RefCell<Vec<(i64, String, String, String)>>,
        fetched: RefCell<Vec<String>>,
        /// What every worktree is at.
        at: RefCell<Option<String>>,
    }
    impl Board for FakeBoard {
        fn cards(&self) -> Result<Vec<Card>, String> {
            Ok(self.cards.borrow().clone())
        }
        fn head_of(&self, _: &str) -> Option<String> {
            self.at.borrow().clone()
        }
        fn fetch(&self, branch: &str) -> Result<(), String> {
            self.fetched.borrow_mut().push(branch.to_owned());
            Ok(())
        }
        fn start_card(
            &self,
            issue: i64,
            stage: &str,
            base: &str,
            prompt: &str,
        ) -> Result<String, String> {
            self.started
                .borrow_mut()
                .push((issue, stage.into(), base.into(), prompt.into()));
            self.cards.borrow_mut().push(Card {
                issue,
                stage: stage.into(),
                status: "in_progress".into(),
                archived: false,
                pr: None,
                ..Default::default()
            });
            Ok("card-1".into())
        }
    }

    // F6.1: the publisher's snapshot is the issues and cards as they are, stamped
    // with when it polled and how often it does.
    #[test]
    fn f6_1_the_snapshot_holds_each_issue_with_its_stage_and_what_it_waits_on() {
        let gh = FakeGh::new(&["spec"]);
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(Card {
            issue: 7,
            stage: "spec".into(),
            status: "needs_input".into(),
            archived: false,
            pr: None,
            ..Default::default()
        });
        let s = snapshot_of(&gh, &board, 5_000, 60).unwrap();
        assert_eq!(
            (s.repo.as_str(), s.polled_at, s.interval_secs),
            ("acme/app", 5_000, 60)
        );
        assert_eq!(s.features.len(), 1);
        let f = &s.features[0];
        assert_eq!(
            (
                f.issue,
                f.title.as_str(),
                f.stage.as_str(),
                f.waiting_on.as_str()
            ),
            (7, "A feature", "spec", "you")
        );
    }

    // F7.2, F7.3, F7.6: the gate in the snapshot carries what Read needs, from live GitHub and the worktree.
    /// A worktree folder holding the spec document the fake PR lists.
    fn worktree_dir(tag: &str) -> String {
        let d = std::env::temp_dir().join(format!("tabsh-poll-{tag}-{}", std::process::id()));
        std::fs::create_dir_all(d.join("docs/specs")).unwrap();
        std::fs::write(d.join("docs/specs/d.md"), "# spec").unwrap();
        d.to_str().unwrap().to_owned()
    }

    fn at_the_spec_gate(gh: &FakeGh, board: &FakeBoard, worktree: Option<&str>) {
        *gh.files.borrow_mut() = vec!["docs/specs/d.md".into(), "src/x.rs".into()];
        board.cards.borrow_mut().push(Card {
            id: "c1".into(),
            worktree: worktree.map(str::to_owned),
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(PR.into()),
        });
    }

    #[test]
    fn f7_2_the_gate_carries_the_pr_head_and_the_one_document() {
        let gh = FakeGh::new(&["spec", "awaiting-approval"]);
        let board = FakeBoard::default();
        let wt = worktree_dir(&line!().to_string());
        at_the_spec_gate(&gh, &board, Some(&wt));
        *board.at.borrow_mut() = Some("abc123".into());
        let g = snapshot_of(&gh, &board, 1, 60)
            .unwrap()
            .features
            .remove(0)
            .gate
            .unwrap();
        assert_eq!(
            (
                g.version.as_str(),
                g.doc_path.as_deref(),
                g.card.as_deref(),
                g.worktree.as_str()
            ),
            ("abc123", Some("docs/specs/d.md"), Some("c1"), "ok")
        );
    }

    #[test]
    fn f7_3_a_card_without_its_worktree_is_missing() {
        let gh = FakeGh::new(&["spec", "awaiting-approval"]);
        let board = FakeBoard::default();
        at_the_spec_gate(&gh, &board, None);
        let g = snapshot_of(&gh, &board, 1, 60)
            .unwrap()
            .features
            .remove(0)
            .gate
            .unwrap();
        assert_eq!(g.worktree, "missing");
    }

    #[test]
    fn f7_6_a_worktree_off_the_pr_head_is_behind() {
        let gh = FakeGh::new(&["spec", "awaiting-approval"]);
        let board = FakeBoard::default();
        let wt = worktree_dir(&line!().to_string());
        at_the_spec_gate(&gh, &board, Some(&wt));
        *board.at.borrow_mut() = Some("older".into());
        let g = snapshot_of(&gh, &board, 1, 60)
            .unwrap()
            .features
            .remove(0)
            .gate
            .unwrap();
        assert_eq!(g.worktree, "behind");
    }

    #[test]
    fn f7_2_a_document_the_worktree_does_not_hold_is_not_offered() {
        let gh = FakeGh::new(&["spec", "awaiting-approval"]);
        let board = FakeBoard::default();
        let wt = worktree_dir("gone");
        std::fs::remove_file(format!("{wt}/docs/specs/d.md")).unwrap();
        at_the_spec_gate(&gh, &board, Some(&wt));
        *board.at.borrow_mut() = Some("abc123".into());
        let g = snapshot_of(&gh, &board, 1, 60)
            .unwrap()
            .features
            .remove(0)
            .gate
            .unwrap();
        assert_eq!(g.doc_path, None);
    }

    // A gh failure on one gate must not cost the whole snapshot.
    #[test]
    fn f7_2_a_pr_gh_cannot_read_leaves_the_gate_without_a_document() {
        let gh = FakeGh::new(&["spec", "awaiting-approval"]);
        *gh.head.borrow_mut() = "";
        let board = FakeBoard::default();
        let wt = worktree_dir(&line!().to_string());
        at_the_spec_gate(&gh, &board, Some(&wt));
        let g = snapshot_of(&gh, &board, 1, 60)
            .unwrap()
            .features
            .remove(0)
            .gate
            .unwrap();
        assert_eq!(g.doc_path, None);
    }

    // F2.1: a writer's request starts one spec card from a fetched origin/main,
    // then swaps the label.
    #[test]
    fn f2_1_a_request_starts_one_card_after_a_fetch_and_swaps_the_label() {
        let gh = FakeGh::new(&["request"]);
        let board = FakeBoard::default();
        poll_once(&gh, &board).unwrap();
        assert_eq!(*board.fetched.borrow(), ["main"]);
        let started = board.started.borrow();
        assert_eq!(started.len(), 1);
        assert_eq!(started[0].0, 7);
        assert_eq!(started[0].1, "spec");
        assert_eq!(started[0].2, "origin/main");
        assert_eq!(started[0].3, rules::prompt(7, "spec"));
        assert_eq!(gh.roles(), ["spec"]);
    }

    #[test]
    fn f2_1_a_request_by_a_reader_starts_nothing() {
        let mut gh = FakeGh::new(&["request"]);
        gh.permission = "read";
        let board = FakeBoard::default();
        poll_once(&gh, &board).unwrap();
        assert!(board.started.borrow().is_empty());
        assert_eq!(gh.roles(), ["request"]);
    }

    // F2.4: polling or restarting again starts no second card.
    #[test]
    fn f2_4_polling_again_starts_no_second_card() {
        let gh = FakeGh::new(&["request"]);
        let board = FakeBoard::default();
        for _ in 0..3 {
            poll_once(&gh, &board).unwrap();
        }
        assert_eq!(board.started.borrow().len(), 1);
    }

    #[test]
    fn f2_4_a_crash_between_the_card_and_the_label_only_finishes_the_swap() {
        let gh = FakeGh::new(&["request"]);
        let board = FakeBoard::default();
        *gh.fail_edit.borrow_mut() = true;
        let log = poll_once(&gh, &board).unwrap();
        assert!(log.iter().any(|l| l.contains("gh failed")), "{log:?}");
        assert_eq!(gh.roles(), ["request"], "the swap did not happen");
        assert_eq!(board.started.borrow().len(), 1);
        // The loop restarts (a new poll sees the card, not the label change).
        poll_once(&gh, &board).unwrap();
        assert_eq!(board.started.borrow().len(), 1, "no second card");
        assert_eq!(gh.roles(), ["spec"]);
    }

    // F2.3: the finished spec card with its PR opens the gate, once.
    #[test]
    fn f2_3_a_finished_spec_card_opens_the_gate_once() {
        let gh = FakeGh::new(&["spec"]);
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(Card {
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(PR.into()),
            ..Default::default()
        });
        poll_once(&gh, &board).unwrap();
        poll_once(&gh, &board).unwrap();
        assert_eq!(gh.roles(), ["spec", "awaiting-approval"]);
        let comments = gh.comments.borrow();
        assert_eq!(comments.len(), 1, "one marker comment: {comments:?}");
        assert!(comments[0].starts_with("<!-- tabsh-factory:awaiting sha=abc123 -->"));
    }

    // A crash after the comment, before the label: the label is added, the comment not repeated.
    #[test]
    fn f2_3_a_comment_without_its_label_gets_the_label_and_no_second_comment() {
        let gh = FakeGh::new(&["spec"]);
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(Card {
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(PR.into()),
            ..Default::default()
        });
        *gh.fail_edit.borrow_mut() = true;
        poll_once(&gh, &board).unwrap();
        assert_eq!(gh.comments.borrow().len(), 1);
        assert_eq!(gh.roles(), ["spec"]);
        poll_once(&gh, &board).unwrap();
        assert_eq!(gh.comments.borrow().len(), 1);
        assert_eq!(gh.roles(), ["spec", "awaiting-approval"]);
    }

    #[test]
    fn f2_4_a_card_for_another_issue_or_stage_holds_nothing_for_this_one() {
        let gh = FakeGh::new(&["request"]);
        let board = FakeBoard::default();
        let other = |issue, stage: &str| Card {
            issue,
            stage: stage.into(),
            status: "in_progress".into(),
            archived: false,
            pr: None,
            ..Default::default()
        };
        board.cards.borrow_mut().push(other(8, "spec"));
        board.cards.borrow_mut().push(other(7, "build"));
        poll_once(&gh, &board).unwrap();
        assert_eq!(
            board.started.borrow().len(),
            1,
            "#7 still got its spec card"
        );
    }

    // The PR a card holds must be this repo's: its URL goes into a public comment.
    #[test]
    fn f2_3_a_pr_of_another_repo_opens_no_gate() {
        let gh = FakeGh::new(&["spec"]);
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(Card {
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some("https://github.com/other/repo/pull/9".into()),
            ..Default::default()
        });
        let log = poll_once(&gh, &board).unwrap();
        assert!(
            log.iter()
                .any(|l| l.contains("not a pull request of acme/app")),
            "{log:?}"
        );
        assert!(gh.comments.borrow().is_empty());
        assert_eq!(gh.roles(), ["spec"]);
    }

    fn spec_card(status: &str) -> Card {
        Card {
            issue: 7,
            stage: "spec".into(),
            status: status.into(),
            archived: false,
            pr: Some(PR.into()),
            ..Default::default()
        }
    }

    // F3.1 + F3a.1: a writer's approval starts one plan card on the spec's
    // branch, swaps the labels, and polling again starts nothing more.
    #[test]
    fn f3_1_approval_starts_one_plan_card_from_the_spec_branch_and_swaps_the_labels() {
        let gh = FakeGh::new(&["spec", "awaiting-approval", "approved"]);
        gh.comments
            .borrow_mut()
            .push(rules::comment_body("awaiting sha=abc123", "x"));
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(spec_card("completed"));
        for _ in 0..3 {
            poll_once(&gh, &board).unwrap();
        }
        assert_eq!(*board.fetched.borrow(), ["docs/issue-7-spec"]);
        let started = board.started.borrow();
        assert_eq!(started.len(), 1, "{started:?}");
        assert_eq!(started[0].1, "plan");
        assert_eq!(started[0].2, "origin/docs/issue-7-spec");
        assert!(started[0].3.contains("The owner approved the spec."));
        assert_eq!(gh.roles(), ["plan"]);
    }

    // The crash case: the card exists, the swap failed; the next poll swaps, and starts no second card.
    #[test]
    fn f3_1_a_crash_after_the_plan_card_only_finishes_the_swap_even_though_the_head_moved() {
        let gh = FakeGh::new(&["spec", "awaiting-approval", "approved"]);
        gh.comments
            .borrow_mut()
            .push(rules::comment_body("awaiting sha=abc123", "x"));
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(spec_card("completed"));
        *gh.fail_edit.borrow_mut() = true;
        poll_once(&gh, &board).unwrap();
        assert_eq!(gh.roles(), ["spec", "awaiting-approval", "approved"]);
        *gh.head.borrow_mut() = "pushed-by-the-plan-card";
        poll_once(&gh, &board).unwrap();
        assert_eq!(board.started.borrow().len(), 1);
        assert_eq!(gh.roles(), ["plan"]);
    }

    // F3.3: a reader's approval is removed with one comment, however often the loop polls.
    #[test]
    fn f3_3_a_non_writers_approval_is_removed_with_one_comment() {
        let mut gh = FakeGh::new(&["spec", "awaiting-approval", "approved"]);
        gh.approved_by = "stranger";
        gh.comments
            .borrow_mut()
            .push(rules::comment_body("awaiting sha=abc123", "x"));
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(spec_card("completed"));
        poll_once(&gh, &board).unwrap();
        assert_eq!(gh.roles(), ["spec", "awaiting-approval"]);
        gh.roles.borrow_mut().push("approved".into());
        poll_once(&gh, &board).unwrap();
        let comments = gh.comments.borrow();
        let own = comments
            .iter()
            .filter(|c| c.contains("untrusted-approval"))
            .count();
        assert_eq!(own, 1, "{comments:?}");
        assert!(board.started.borrow().is_empty());
    }

    // F3.5: the PR changed after the marker: the approval is refused, a new marker names the new head.
    #[test]
    fn f3_5_a_pr_that_changed_after_the_marker_refuses_the_approval() {
        let gh = FakeGh::new(&["spec", "awaiting-approval", "approved"]);
        gh.comments
            .borrow_mut()
            .push(rules::comment_body("awaiting sha=abc123", "x"));
        *gh.head.borrow_mut() = "def456";
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(spec_card("completed"));
        poll_once(&gh, &board).unwrap();
        assert!(board.started.borrow().is_empty());
        assert_eq!(gh.roles(), ["spec", "awaiting-approval"]);
        let comments = gh.comments.borrow();
        assert!(
            comments
                .last()
                .unwrap()
                .starts_with("<!-- tabsh-factory:awaiting sha=def456 -->"),
            "{comments:?}"
        );
    }

    // F3a.3: an approval added before the gate does nothing and is removed.
    #[test]
    fn f3a_3_an_early_approval_is_removed_and_a_later_gate_is_not_pre_approved() {
        let gh = FakeGh::new(&["spec", "approved"]);
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(spec_card("completed"));
        poll_once(&gh, &board).unwrap();
        assert_eq!(gh.roles(), ["spec"]);
        poll_once(&gh, &board).unwrap();
        assert_eq!(gh.roles(), ["spec", "awaiting-approval"]);
        assert!(board.started.borrow().is_empty());
    }

    #[test]
    fn an_issue_that_needs_no_lookup_costs_no_gh_call() {
        let gh = FakeGh::new(&["spec", "awaiting-approval"]);
        let board = FakeBoard::default();
        poll_once(&gh, &board).unwrap();
        assert_eq!(*gh.asked_events.borrow(), 0);
    }
}
