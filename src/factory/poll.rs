//! One poll of the loop: look up what GitHub and the board hold, apply the
//! rules, make the writes. `gh` and the board are traits, so the poll is
//! tested against in-memory fakes; `cli/factory.rs` supplies the real ones.

use super::provider::Provider;
use super::rules::{self, Action, Card, Facts};

/// An open issue that carries factory labels.
#[derive(Clone, Debug)]
pub(crate) struct IssueRef {
    pub(crate) number: i64,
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
    fn edit_labels(&self, issue: i64, add: &[String], remove: &[String]) -> Result<(), String>;
    fn comment(&self, issue: i64, body: &str) -> Result<(), String>;
}

/// Why the board gave no provider.
#[derive(Debug)]
pub(crate) enum NoProvider {
    /// The settings were read and the provider is not usable: block the issue.
    Unusable(String),
    /// The settings could not be read (the daemon blipped): try again next poll.
    Unreachable(String),
}

/// What the loop asks of the board and the clone.
pub(crate) trait Board {
    /// The factory cards of this repo that serve an issue (side terminals left out), oldest first.
    fn cards(&self) -> Result<Vec<Card>, String>;
    /// `git fetch origin <branch>` in the clone.
    fn fetch(&self, branch: &str) -> Result<(), String>;
    /// The agent provider the next card runs on, read from the board's settings
    /// now; an error says why there is none.
    fn provider(&self) -> Result<Provider, NoProvider>;
    /// Starts a worktree card cut from `base`, In progress, on `provider`, and returns its id.
    fn start_card(
        &self,
        issue: i64,
        stage: &str,
        base: &str,
        prompt: &str,
        provider: &Provider,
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
    if rules::wants_pr_head(&facts.roles, &facts.cards) {
        let pr = facts
            .cards
            .iter()
            .rev()
            .find(|c| c.stage == "spec")
            .and_then(|c| c.pr.clone())
            .unwrap_or_default();
        // The URL goes into a public comment, and its head is what an approval binds to.
        if !pr.contains(&format!("/{}/pull/", gh.repo())) {
            return Err(format!("{pr} is not a pull request of {}", gh.repo()));
        }
        facts.pr_head = Some(gh.pr_head(&pr)?);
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
                // Read at each start; a provider that is gone stops this issue, with
                // no card and no fallback to another agent (F11.2).
                let provider = match board.provider() {
                    Ok(p) => p,
                    Err(NoProvider::Unusable(why)) => return block_on_provider(gh, n, &why, log),
                    Err(NoProvider::Unreachable(why)) => return Err(why),
                };
                board.fetch(fetch)?;
                let prompt = rules::prompt_for(&provider, issue, stage);
                let id = board.start_card(issue, stage, base, &prompt, &provider)?;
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

/// Labels the issue `blocked` and says why, once (the marker `blocked-provider`).
fn block_on_provider(gh: &dyn Gh, n: i64, why: &str, log: &mut Vec<String>) -> Result<(), String> {
    let marker = "blocked-provider";
    let said = rules::markers_in(gh.comments(n)?.iter().map(String::as_str));
    if !said.iter().any(|m| m == marker) {
        let body = format!(
            "The factory stopped: {why}. Fix the provider in the board's settings, or start \
             `tabsh factory` with another `--provider`, then remove the `{}` label to retry.",
            rules::label("blocked")
        );
        gh.comment(n, &rules::comment_body(marker, &body))?;
        log.push(format!("#{n}: commented ({marker})"));
    }
    gh.edit_labels(n, &[rules::label("blocked")], &[])?;
    log.push(format!("#{n}: labels +blocked -: {why}"));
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
        permission: &'static str,
        comments: RefCell<Vec<String>>,
        head: &'static str,
        /// Fail the next label edit.
        fail_edit: RefCell<bool>,
        asked_events: RefCell<u32>,
    }
    impl FakeGh {
        fn new(roles: &[&str]) -> FakeGh {
            FakeGh {
                roles: RefCell::new(roles.iter().map(|r| r.to_string()).collect()),
                labeled_by: "owner",
                permission: "admin",
                comments: RefCell::new(Vec::new()),
                head: "abc123",
                fail_edit: RefCell::new(false),
                asked_events: RefCell::new(0),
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
                roles: self.roles(),
            }])
        }
        fn events(&self, _: i64) -> Result<serde_json::Value, String> {
            *self.asked_events.borrow_mut() += 1;
            Ok(serde_json::json!([{"event": "labeled",
                "label": {"name": "tabsh:factory:request"},
                "actor": {"login": self.labeled_by}}]))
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
            Ok(self.head.to_owned())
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
        /// The provider now, and each one a card was started on.
        provider: RefCell<Option<Provider>>,
        used: RefCell<Vec<Provider>>,
        unreachable: std::cell::Cell<bool>,
    }
    fn claude() -> Provider {
        Provider {
            name: "Claude Code".into(),
            command: "claude {prompt}".into(),
            resume: "claude --resume {session}".into(),
        }
    }
    fn codex() -> Provider {
        Provider {
            name: "Codex".into(),
            command: "codex {prompt}".into(),
            resume: "codex resume {session}".into(),
        }
    }
    impl Board for FakeBoard {
        fn provider(&self) -> Result<Provider, NoProvider> {
            if self.unreachable.get() {
                return Err(NoProvider::Unreachable("connection refused".into()));
            }
            self.provider.borrow().clone().ok_or_else(|| {
                NoProvider::Unusable("the board has no agent provider named Codex".to_owned())
            })
        }
        fn cards(&self) -> Result<Vec<Card>, String> {
            Ok(self.cards.borrow().clone())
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
            provider: &Provider,
        ) -> Result<String, String> {
            self.used.borrow_mut().push(provider.clone());
            self.started
                .borrow_mut()
                .push((issue, stage.into(), base.into(), prompt.into()));
            self.cards.borrow_mut().push(Card {
                issue,
                stage: stage.into(),
                status: "in_progress".into(),
                archived: false,
                pr: None,
            });
            Ok("card-1".into())
        }
    }

    fn board_on(p: Option<Provider>) -> FakeBoard {
        let b = FakeBoard::default();
        *b.provider.borrow_mut() = p;
        b
    }

    // F11.1 / F11.3: the card starts on the provider read now, with that provider's prompt.
    #[test]
    fn f11_1_a_card_starts_on_the_provider_read_at_that_start_with_its_prompt() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(codex()));
        poll_once(&gh, &board).unwrap();
        assert_eq!(*board.used.borrow(), [codex()]);
        assert_eq!(
            board.started.borrow()[0].3,
            rules::prompt_for(&codex(), 7, "spec")
        );
    }

    // F11.2: a provider that went missing blocks the issue, once, and starts no card.
    #[test]
    fn f11_2_a_missing_provider_blocks_the_issue_with_one_comment_and_no_card() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(None);
        for _ in 0..3 {
            poll_once(&gh, &board).unwrap();
        }
        assert!(board.started.borrow().is_empty(), "no card");
        assert!(board.fetched.borrow().is_empty());
        assert_eq!(
            gh.roles(),
            ["request", "blocked"],
            "stopped, not swapped to spec"
        );
        let comments = gh.comments.borrow();
        assert_eq!(comments.len(), 1, "{comments:?}");
        assert!(
            comments[0].starts_with("<!-- tabsh-factory:blocked-provider -->"),
            "{comments:?}"
        );
        assert!(
            comments[0].contains("Codex"),
            "names the provider: {comments:?}"
        );
    }

    // F11.2 is about the provider, not the daemon: unreadable settings block nothing.
    #[test]
    fn f11_2_unreadable_settings_block_nothing_and_are_retried() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(codex()));
        board.unreachable.set(true);
        let log = poll_once(&gh, &board).unwrap();
        assert!(
            log.iter().any(|l| l.contains("connection refused")),
            "{log:?}"
        );
        assert_eq!(gh.roles(), ["request"]);
        assert!(gh.comments.borrow().is_empty());
        board.unreachable.set(false);
        poll_once(&gh, &board).unwrap();
        assert_eq!(board.started.borrow().len(), 1, "next poll starts the card");
    }

    // F11.2: a comment already there is not repeated if the label write is what failed.
    #[test]
    fn f11_2_a_retry_after_a_failed_label_write_does_not_comment_twice() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(None);
        *gh.fail_edit.borrow_mut() = true;
        let _ = poll_once(&gh, &board).unwrap();
        poll_once(&gh, &board).unwrap();
        poll_once(&gh, &board).unwrap();
        assert_eq!(gh.comments.borrow().len(), 1);
        assert_eq!(gh.roles(), ["request", "blocked"]);
    }

    // F2.1: a writer's request starts one spec card from a fetched origin/main,
    // then swaps the label.
    #[test]
    fn f2_1_a_request_starts_one_card_after_a_fetch_and_swaps_the_label() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(claude()));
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
        let board = board_on(Some(claude()));
        poll_once(&gh, &board).unwrap();
        assert!(board.started.borrow().is_empty());
        assert_eq!(gh.roles(), ["request"]);
    }

    // F2.4: polling or restarting again starts no second card.
    #[test]
    fn f2_4_polling_again_starts_no_second_card() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(claude()));
        for _ in 0..3 {
            poll_once(&gh, &board).unwrap();
        }
        assert_eq!(board.started.borrow().len(), 1);
    }

    #[test]
    fn f2_4_a_crash_between_the_card_and_the_label_only_finishes_the_swap() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(claude()));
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
        let board = board_on(Some(claude()));
        board.cards.borrow_mut().push(Card {
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(PR.into()),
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
        let board = board_on(Some(claude()));
        board.cards.borrow_mut().push(Card {
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(PR.into()),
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
        let board = board_on(Some(claude()));
        let other = |issue, stage: &str| Card {
            issue,
            stage: stage.into(),
            status: "in_progress".into(),
            archived: false,
            pr: None,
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
        let board = board_on(Some(claude()));
        board.cards.borrow_mut().push(Card {
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some("https://github.com/other/repo/pull/9".into()),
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

    #[test]
    fn an_issue_that_needs_no_lookup_costs_no_gh_call() {
        let gh = FakeGh::new(&["spec", "awaiting-approval"]);
        let board = board_on(Some(claude()));
        poll_once(&gh, &board).unwrap();
        assert_eq!(*gh.asked_events.borrow(), 0);
    }
}
