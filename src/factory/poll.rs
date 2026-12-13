//! One poll of the loop: look up what GitHub and the board hold, apply the
//! rules, make the writes. `gh` and the board are traits, so the poll is
//! tested against in-memory fakes; `cli/factory.rs` supplies the real ones.

use super::provider::Provider;
use super::rules::{self, Action, Card, Comment, Facts, SliceFact};

/// An open issue that carries factory labels.
#[derive(Clone, Debug)]
pub(crate) struct IssueRef {
    pub(crate) number: i64,
    /// Its title, for the Factory view only: never put in a prompt.
    pub(crate) title: String,
    /// The roles of its factory labels (`request`, `spec`, …).
    pub(crate) roles: Vec<String>,
}

/// The feature issues among the items of `gh issue list --json number,title,labels,body`:
/// those with a factory label that are not slices (a slice carries the `ready`,
/// `building`, `in-review` or `blocked` labels too, and is no feature).
pub(crate) fn issues_from(items: &[serde_json::Value]) -> Vec<IssueRef> {
    items
        .iter()
        .filter_map(|i| {
            let roles: Vec<String> = i["labels"]
                .as_array()?
                .iter()
                .filter_map(|l| rules::role_of(l["name"].as_str()?))
                .map(str::to_owned)
                .collect();
            let slice = i["body"].as_str().is_some_and(rules::is_slice_body);
            (!roles.is_empty() && !slice).then(|| IssueRef {
                number: i["number"].as_i64().unwrap_or(0),
                title: i["title"].as_str().unwrap_or_default().to_owned(),
                roles,
            })
        })
        .collect()
}

/// A sub-issue of a feature that the loop may build: created by the loop's own
/// `gh` login and ending with the slice marker (the real `gh` filters).
#[derive(Clone, Debug, Default)]
pub(crate) struct SliceIssue {
    pub(crate) number: i64,
    pub(crate) title: String,
    pub(crate) open: bool,
    /// The roles of its factory labels.
    pub(crate) roles: Vec<String>,
    pub(crate) body: String,
}

/// The slices among the items of `gh api repos/<repo>/issues/<n>/sub_issues`:
/// those `me` created that end with the slice marker. Anyone can file an issue.
pub(crate) fn slices_from(items: &[serde_json::Value], me: &str, repo: &str) -> Vec<SliceIssue> {
    let suffix = format!("/{}", repo.to_ascii_lowercase());
    items
        .iter()
        .filter(|i| i["user"]["login"] == me)
        // A sub-issue may live in another repo: its number means nothing here.
        .filter(|i| {
            i["repository_url"]
                .as_str()
                .is_none_or(|u| u.to_ascii_lowercase().ends_with(&suffix))
        })
        .filter_map(|i| {
            let body = i["body"].as_str()?;
            rules::is_slice_body(body).then(|| SliceIssue {
                number: i["number"].as_i64().unwrap_or(0),
                title: i["title"].as_str().unwrap_or_default().to_owned(),
                open: i["state"] == "open",
                roles: i["labels"]
                    .as_array()
                    .into_iter()
                    .flatten()
                    .filter_map(|l| rules::role_of(l["name"].as_str()?))
                    .map(str::to_owned)
                    .collect(),
                body: body.to_owned(),
            })
        })
        .filter(|s| s.number > 0)
        .collect()
}

/// What the loop knows of a feature's slices. `check_merge` also asks GitHub
/// whether each in-flight slice's PR merged (S3); the snapshot does not need it.
pub(crate) fn slice_facts(
    gh: &dyn Gh,
    feature: i64,
    cards: &[Card],
    check_merge: bool,
) -> Result<Vec<SliceFact>, String> {
    let subs = gh.slices(feature)?;
    let mut out = Vec::new();
    for s in &subs {
        let mut open_blockers = Vec::new();
        for b in rules::blocked_by(&s.body) {
            let open = match subs.iter().find(|x| x.number == b) {
                Some(x) => x.open,
                // A blocker that can't be read (gone, or a lookup that failed) still blocks.
                None => gh.issue_open(b).unwrap_or(true),
            };
            if open {
                open_blockers.push(b);
            }
        }
        let mut fact = SliceFact {
            number: s.number,
            title: s.title.clone(),
            open: s.open,
            roles: s.roles.clone(),
            open_blockers,
            cards: cards
                .iter()
                .filter(|c| c.issue == s.number)
                .cloned()
                .collect(),
            pr_merged: false,
        };
        if check_merge && rules::wants_merge_check(&fact) {
            // The URL is a card's: ask only about this repo's pull requests.
            if let Some(pr) = rules::slice_pr(&fact).filter(|p| rules::is_repo_pr(p, gh.repo())) {
                // A lookup that fails leaves this slice as it is; the others go on.
                fact.pr_merged = gh.pr_merged(&pr).unwrap_or(false);
            }
        }
        out.push(fact);
    }
    // F4.3: once every slice is closed, how each closed matters: by its build card's merged
    // PR, else by a merged PR of this repo that `closedByPullRequestsReferences` lists.
    if check_merge && rules::wants_closed_check(&out) {
        for fact in &mut out {
            fact.pr_merged = merged_by(gh, fact)?;
        }
    }
    Ok(out)
}

/// Whether a closed slice closed with a merged PR. A lookup that fails is an error, never
/// a "no": the slice would be reported as closed without a merged PR when it was not.
fn merged_by(gh: &dyn Gh, s: &SliceFact) -> Result<bool, String> {
    let merged = |pr: &str| -> Result<bool, String> {
        Ok(rules::is_repo_pr(pr, gh.repo()) && gh.pr_merged(pr)?)
    };
    if let Some(pr) = rules::slice_pr(s)
        && merged(&pr)?
    {
        return Ok(true);
    }
    for pr in gh.closing_prs(s.number)? {
        if merged(&pr)? {
            return Ok(true);
        }
    }
    Ok(false)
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
    /// The loop's own comments on the issue, oldest first: anyone can comment.
    fn comments(&self, issue: i64) -> Result<Vec<Comment>, String>;
    /// The head commit of the PR at `url`.
    fn pr_head(&self, url: &str) -> Result<String, String>;
    /// The head branch of the PR at `url`.
    fn pr_branch(&self, url: &str) -> Result<String, String>;
    /// The paths of the files of the PR at `url` (`gh pr view --json files`).
    fn pr_files(&self, url: &str) -> Result<Vec<String>, String>;
    fn edit_labels(&self, issue: i64, add: &[String], remove: &[String]) -> Result<(), String>;
    fn comment(&self, issue: i64, body: &str) -> Result<(), String>;
    /// The feature's slices (sub-issues, open and closed).
    fn slices(&self, feature: i64) -> Result<Vec<SliceIssue>, String>;
    /// Whether an issue is open (a `Blocked by:` issue outside the feature).
    fn issue_open(&self, issue: i64) -> Result<bool, String>;
    /// Whether the PR at `url` is merged.
    fn pr_merged(&self, url: &str) -> Result<bool, String>;
    /// The PRs that close an issue (`closedByPullRequestsReferences`), as URLs.
    fn closing_prs(&self, issue: i64) -> Result<Vec<String>, String>;
    fn close_issue(&self, issue: i64) -> Result<(), String>;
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
    /// Build cards that hold a slot, across every repo on the board.
    fn live_builds(&self) -> Result<u32, String>;
    /// `git fetch origin <branch>` in the clone.
    fn fetch(&self, branch: &str) -> Result<(), String>;
    /// The commit a card's worktree is at, if it can be read.
    fn head_of(&self, worktree: &str) -> Option<String>;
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
    /// The worktrees of this repo's factory cards that are still on disk.
    fn worktrees(&self) -> Result<Vec<super::cleanup::Worktree>, String> {
        Ok(Vec::new())
    }
    /// Removes one, without `--force`.
    fn remove_worktree(
        &self,
        w: &super::cleanup::Worktree,
    ) -> Result<super::cleanup::Removal, String> {
        super::cleanup::remove(w)
    }
}

/// Polls once, with at most `max_builds` build cards live, and returns a line for each write it made (or failed to).
/// Only an unreadable issue list or board fails the poll; a failure on one
/// issue is a line, and the other issues go on.
pub(crate) fn poll_once(
    gh: &dyn Gh,
    board: &dyn Board,
    max_builds: u32,
) -> Result<Vec<String>, String> {
    let issues = gh.issues()?;
    let cards = board.cards()?;
    // Slots free now; each build card this poll starts takes one.
    let mut free = max_builds.saturating_sub(board.live_builds()?);
    let mut log = Vec::new();
    for issue in issues {
        if let Err(e) = poll_issue(gh, board, &issue, &cards, &mut free, &mut log) {
            log.push(format!("#{}: {e}", issue.number));
        }
    }
    super::cleanup::clean_worktrees(gh, board, &mut log);
    Ok(log)
}

/// The snapshot the Factory view reads: the issues and cards as they are now.
pub(crate) fn snapshot_of(
    gh: &dyn Gh,
    board: &dyn Board,
    polled_at: i64,
    interval_secs: u64,
) -> Result<super::snapshot::Snapshot, String> {
    let issues = gh.issues()?;
    let cards = board.cards()?;
    // A feature whose slices can't be read shows none, rather than costing the snapshot.
    let slices = issues
        .iter()
        .filter(|i| i.roles.iter().any(|r| r == "building"))
        .map(|i| {
            (
                i.number,
                slice_facts(gh, i.number, &cards, false).unwrap_or_default(),
            )
        })
        .collect();
    let mut snapshot = super::snapshot::build(
        gh.repo(),
        polled_at,
        interval_secs,
        &issues,
        &cards,
        &slices,
    );
    for feature in &mut snapshot.features {
        if let Some(gate) = &mut feature.gate {
            if gate.stage == "verify" {
                fill_verify_gate(gate, gh, feature.issue);
            } else {
                fill_gate(gate, gh, board, &cards, feature.issue);
            }
        }
    }
    Ok(snapshot)
}

/// The verify gate's report: its version (id and last edit, F8.3) and its page on GitHub.
/// Comments `gh` cannot read leave the gate without them, so Approve is refused until they come.
fn fill_verify_gate(gate: &mut super::snapshot::Gate, gh: &dyn Gh, issue: i64) {
    let Some(report) = gh.comments(issue).ok().and_then(|c| rules::report_of(&c)) else {
        return;
    };
    // A version the daemon would refuse must not cost the whole snapshot.
    if report.version.len() > 64 {
        return;
    }
    gate.version = report.version;
    gate.report =
        super::snapshot::report_url_ok(&report.url, gh.repo(), issue).then_some(report.url);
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
    all_cards: &[Card],
    free: &mut u32,
    log: &mut Vec<String>,
) -> Result<(), String> {
    let n = issue.number;
    let cards: Vec<Card> = all_cards.iter().filter(|c| c.issue == n).cloned().collect();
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
        if !rules::is_repo_pr(&pr, gh.repo()) {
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
    facts.free_slots = *free;
    // A verifying feature's slices too: a regression slice sends it back (R13). Only a
    // building one asks GitHub about merges: once verifying, they no longer matter.
    let building = issue.roles.iter().any(|r| r == "building");
    if building || issue.roles.iter().any(|r| r == "verifying") {
        facts.slices = slice_facts(gh, n, all_cards, building)?;
    }
    let verifying = issue.roles.iter().any(|r| r == "verifying");
    if rules::wants_comments(&facts.roles, &facts.cards)
        || rules::wants_closed_check(&facts.slices)
        || verifying
    {
        let comments = gh.comments(n)?;
        facts.markers = rules::markers_in(comments.iter().map(|c| c.body.as_str()));
        if verifying {
            facts.report = rules::report_of(&comments);
        }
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
                board.fetch(&fetch)?;
                let prompt = if stage == "verify" {
                    rules::verify_prompt(&provider, issue, rules::next_round(&facts.markers))
                } else {
                    rules::prompt_for(&provider, issue, stage)
                };
                let id = board.start_card(issue, stage, &base, &prompt, &provider)?;
                if stage == "build" {
                    *free = free.saturating_sub(1);
                }
                log.push(format!("#{issue}: started the {stage} card {id}"));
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
            Action::SliceLabels { slice, add, remove } => {
                let names =
                    |roles: &[&str]| roles.iter().map(|r| rules::label(r)).collect::<Vec<_>>();
                gh.edit_labels(slice, &names(&add), &names(&remove))?;
                log.push(format!(
                    "#{slice}: labels +{} -{}",
                    add.join(","),
                    remove.join(",")
                ));
            }
            Action::CloseSlice { slice } => {
                gh.close_issue(slice)?;
                log.push(format!("#{slice}: closed, its PR merged"));
            }
            Action::Close => {
                gh.close_issue(n)?;
                log.push(format!("#{n}: closed, its verify report accepted"));
            }
        }
    }
    Ok(())
}

/// Labels the issue `blocked` and says why, once (the marker `blocked-provider`).
fn block_on_provider(gh: &dyn Gh, n: i64, why: &str, log: &mut Vec<String>) -> Result<(), String> {
    let marker = "blocked-provider";
    let said = rules::markers_in(gh.comments(n)?.iter().map(|c| c.body.as_str()));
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
        approved_by: &'static str,
        permission: &'static str,
        comments: RefCell<Vec<String>>,
        head: RefCell<&'static str>,
        /// Fail the next label edit.
        fail_edit: RefCell<bool>,
        asked_events: RefCell<u32>,
        files: RefCell<Vec<String>>,
        /// The feature's sub-issues, as `slices` answers them.
        slices: RefCell<Vec<SliceIssue>>,
        /// PR URLs that are merged.
        merged: RefCell<Vec<String>>,
        closed: RefCell<Vec<i64>>,
        /// Make `issue_open` fail.
        fail_issue_view: RefCell<bool>,
        /// PR URLs whose merge lookup fails.
        fail_merge_for: RefCell<Vec<String>>,
        /// Comment ids edited since they were posted.
        edited: RefCell<Vec<i64>>,
        /// (issue, PR URL) pairs `closedByPullRequestsReferences` lists.
        closing: RefCell<Vec<(i64, String)>>,
        /// Edited comments report an edit time far too long.
        long_edit: RefCell<bool>,
        /// How often `closing_prs` was asked.
        asked_closing: RefCell<u32>,
        /// Make `closing_prs` fail.
        fail_closing: RefCell<bool>,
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
                slices: RefCell::new(Vec::new()),
                merged: RefCell::new(Vec::new()),
                closed: RefCell::new(Vec::new()),
                fail_issue_view: RefCell::new(false),
                fail_merge_for: RefCell::new(Vec::new()),
                edited: RefCell::new(Vec::new()),
                closing: RefCell::new(Vec::new()),
                long_edit: RefCell::new(false),
                asked_closing: RefCell::new(0),
                fail_closing: RefCell::new(false),
            }
        }
        fn roles(&self) -> Vec<String> {
            self.roles.borrow().clone()
        }
        fn add_slice(&self, number: i64, roles: &[&str], body: &str) {
            self.slices.borrow_mut().push(SliceIssue {
                number,
                title: format!("Slice {number}"),
                open: true,
                roles: roles.iter().map(|r| r.to_string()).collect(),
                body: format!("{body}\n{}", rules::SLICE_MARKER),
            });
        }
        fn slice_roles(&self, number: i64) -> Vec<String> {
            let slices = self.slices.borrow();
            slices
                .iter()
                .find(|s| s.number == number)
                .unwrap()
                .roles
                .clone()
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
        fn comments(&self, _: i64) -> Result<Vec<Comment>, String> {
            let edited = self.edited.borrow();
            Ok(self
                .comments
                .borrow()
                .iter()
                .enumerate()
                .map(|(i, body)| Comment {
                    id: i as i64 + 1,
                    updated_at: if edited.contains(&(i as i64 + 1)) && *self.long_edit.borrow() {
                        "9".repeat(70)
                    } else if edited.contains(&(i as i64 + 1)) {
                        "t1".into()
                    } else {
                        "t0".into()
                    },
                    url: format!(
                        "https://github.com/acme/app/issues/7#issuecomment-{}",
                        i + 1
                    ),
                    body: body.clone(),
                })
                .collect())
        }
        fn closing_prs(&self, n: i64) -> Result<Vec<String>, String> {
            *self.asked_closing.borrow_mut() += 1;
            if *self.fail_closing.borrow() {
                return Err("gh: rate limited".into());
            }
            Ok(self
                .closing
                .borrow()
                .iter()
                .filter(|(i, _)| *i == n)
                .map(|(_, u)| u.clone())
                .collect())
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
        fn edit_labels(&self, n: i64, add: &[String], remove: &[String]) -> Result<(), String> {
            if self.fail_edit.replace(false) {
                return Err("gh failed".into());
            }
            let role = |l: &String| l.strip_prefix("tabsh:factory:").unwrap().to_owned();
            if n != 7 {
                let mut slices = self.slices.borrow_mut();
                let s = slices.iter_mut().find(|s| s.number == n).unwrap();
                s.roles.retain(|r| !remove.iter().any(|l| role(l) == *r));
                s.roles.extend(add.iter().map(role));
                return Ok(());
            }
            let mut roles = self.roles.borrow_mut();
            roles.retain(|r| !remove.iter().any(|l| role(l) == *r));
            roles.extend(add.iter().map(role));
            Ok(())
        }
        fn slices(&self, _: i64) -> Result<Vec<SliceIssue>, String> {
            Ok(self.slices.borrow().clone())
        }
        fn issue_open(&self, _: i64) -> Result<bool, String> {
            if *self.fail_issue_view.borrow() {
                return Err("not found".into());
            }
            Ok(true)
        }
        fn pr_merged(&self, url: &str) -> Result<bool, String> {
            if self.fail_merge_for.borrow().iter().any(|u| u == url) {
                return Err("gh failed".into());
            }
            Ok(self.merged.borrow().iter().any(|m| m == url))
        }
        fn close_issue(&self, n: i64) -> Result<(), String> {
            self.closed.borrow_mut().push(n);
            self.slices
                .borrow_mut()
                .iter_mut()
                .filter(|s| s.number == n)
                .for_each(|s| s.open = false);
            Ok(())
        }
        fn comment(&self, _: i64, body: &str) -> Result<(), String> {
            self.comments.borrow_mut().push(body.to_owned());
            Ok(())
        }
    }

    struct FakeBoard {
        cards: RefCell<Vec<Card>>,
        started: RefCell<Vec<(i64, String, String, String)>>,
        fetched: RefCell<Vec<String>>,
        /// What every worktree is at.
        at: RefCell<Option<String>>,
        /// Live build cards of other repos.
        elsewhere: RefCell<u32>,
        /// The provider now, and each one a card was started on.
        provider: RefCell<Option<Provider>>,
        used: RefCell<Vec<Provider>>,
        unreachable: std::cell::Cell<bool>,
    }
    /// A board whose provider is Claude Code, as the loop's own tests expect.
    impl Default for FakeBoard {
        fn default() -> Self {
            FakeBoard {
                cards: Default::default(),
                started: Default::default(),
                fetched: Default::default(),
                at: Default::default(),
                elsewhere: Default::default(),
                provider: RefCell::new(Some(claude())),
                used: Default::default(),
                unreachable: Default::default(),
            }
        }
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
        fn head_of(&self, _: &str) -> Option<String> {
            self.at.borrow().clone()
        }
        fn live_builds(&self) -> Result<u32, String> {
            Ok(*self.elsewhere.borrow() + rules::live_builds(&self.cards.borrow()))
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
                id: "card-1".into(),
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
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
            poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
        let log = poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(
            log.iter().any(|l| l.contains("connection refused")),
            "{log:?}"
        );
        assert_eq!(gh.roles(), ["request"]);
        assert!(gh.comments.borrow().is_empty());
        board.unreachable.set(false);
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(board.started.borrow().len(), 1, "next poll starts the card");
    }

    // F11.2: a comment already there is not repeated if the label write is what failed.
    #[test]
    fn f11_2_a_retry_after_a_failed_label_write_does_not_comment_twice() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(None);
        *gh.fail_edit.borrow_mut() = true;
        let _ = poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.comments.borrow().len(), 1);
        assert_eq!(gh.roles(), ["request", "blocked"]);
    }

    // F2.1: a writer's request starts one spec card from a fetched origin/main,
    // then swaps the label.
    #[test]
    fn f2_1_a_request_starts_one_card_after_a_fetch_and_swaps_the_label() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(claude()));
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(board.started.borrow().is_empty());
        assert_eq!(gh.roles(), ["request"]);
    }

    // F5.2 / F2.5: a stage that ends with no PR blocks the issue once; nothing
    // starts until `blocked` is removed, then one new card starts.
    #[test]
    fn f5_2_a_stage_that_ends_with_no_pr_blocks_once_and_retries_when_unblocked() {
        let gh = FakeGh::new(&["spec"]);
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(Card {
            id: "c1".into(),
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: None,
            ..Default::default()
        });
        for _ in 0..3 {
            poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        }
        assert_eq!(gh.roles(), ["spec", "blocked"]);
        let comments = gh.comments.borrow().clone();
        assert_eq!(comments.len(), 1, "{comments:?}");
        assert!(comments[0].starts_with("<!-- tabsh-factory:blocked-spec cards=1 -->"));
        assert!(
            board.started.borrow().is_empty(),
            "nothing starts while blocked"
        );

        gh.roles.borrow_mut().retain(|r| r != "blocked");
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(board.started.borrow().len(), 1, "one new card, not two");
        assert_eq!(gh.comments.borrow().len(), 1);
        assert_eq!(gh.roles(), ["spec"]);
    }

    // F2.4: polling or restarting again starts no second card.
    #[test]
    fn f2_4_polling_again_starts_no_second_card() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(claude()));
        for _ in 0..3 {
            poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        }
        assert_eq!(board.started.borrow().len(), 1);
    }

    #[test]
    fn f2_4_a_crash_between_the_card_and_the_label_only_finishes_the_swap() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(claude()));
        *gh.fail_edit.borrow_mut() = true;
        let log = poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(log.iter().any(|l| l.contains("gh failed")), "{log:?}");
        assert_eq!(gh.roles(), ["request"], "the swap did not happen");
        assert_eq!(board.started.borrow().len(), 1);
        // The loop restarts (a new poll sees the card, not the label change).
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(board.started.borrow().len(), 1, "no second card");
        assert_eq!(gh.roles(), ["spec"]);
    }

    // F2.3: the finished spec card with its PR opens the gate, once.
    #[test]
    fn f2_3_a_finished_spec_card_opens_the_gate_once() {
        let gh = FakeGh::new(&["spec"]);
        let board = board_on(Some(claude()));
        board.cards.borrow_mut().push(Card {
            id: "c".into(),
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(PR.into()),
            ..Default::default()
        });
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
            id: "c".into(),
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(PR.into()),
            ..Default::default()
        });
        *gh.fail_edit.borrow_mut() = true;
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.comments.borrow().len(), 1);
        assert_eq!(gh.roles(), ["spec"]);
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.comments.borrow().len(), 1);
        assert_eq!(gh.roles(), ["spec", "awaiting-approval"]);
    }

    #[test]
    fn f2_4_a_card_for_another_issue_or_stage_holds_nothing_for_this_one() {
        let gh = FakeGh::new(&["request"]);
        let board = board_on(Some(claude()));
        let other = |issue, stage: &str| Card {
            id: "c".into(),
            issue,
            stage: stage.into(),
            status: "in_progress".into(),
            archived: false,
            pr: None,
            ..Default::default()
        };
        board.cards.borrow_mut().push(other(8, "spec"));
        board.cards.borrow_mut().push(other(7, "build"));
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
            id: "c".into(),
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            archived: false,
            pr: Some("https://github.com/other/repo/pull/9".into()),
            ..Default::default()
        });
        let log = poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
            poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.roles(), ["spec", "awaiting-approval", "approved"]);
        *gh.head.borrow_mut() = "pushed-by-the-plan-card";
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.roles(), ["spec", "awaiting-approval"]);
        gh.roles.borrow_mut().push("approved".into());
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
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
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.roles(), ["spec"]);
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.roles(), ["spec", "awaiting-approval"]);
        assert!(board.started.borrow().is_empty());
    }

    #[test]
    fn an_issue_that_needs_no_lookup_costs_no_gh_call() {
        let gh = FakeGh::new(&["spec", "awaiting-approval"]);
        let board = board_on(Some(claude()));
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(*gh.asked_events.borrow(), 0);
    }

    // ---- the plan is approved and the slices build (slice 7) ----

    const SPEC_BRANCH: &str = "docs/issue-7-spec";
    fn plan_gh() -> FakeGh {
        let gh = FakeGh::new(&["plan", "awaiting-approval", "approved"]);
        gh.comments
            .borrow_mut()
            .push(rules::comment_body("awaiting plan sha=abc123", "x"));
        gh
    }
    fn plan_board() -> FakeBoard {
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(spec_card("completed"));
        board.cards.borrow_mut().push(Card {
            stage: "plan".into(),
            ..spec_card("completed")
        });
        board
    }

    // F3.2: a writer's approval of the plan starts one track card on the spec's
    // branch, told the owner approved the plan; the feature is `building`.
    #[test]
    fn f3_2_plan_approval_starts_one_track_card_from_the_spec_branch_and_moves_to_building() {
        let gh = plan_gh();
        let board = plan_board();
        for _ in 0..3 {
            poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        }
        assert_eq!(*board.fetched.borrow(), [SPEC_BRANCH]);
        let started = board.started.borrow();
        assert_eq!(started.len(), 1, "{started:?}");
        assert_eq!(started[0].1, "track");
        assert_eq!(started[0].2, format!("origin/{SPEC_BRANCH}"));
        assert!(started[0].3.contains("The owner approved the plan."));
        assert_eq!(gh.roles(), ["building"]);
    }

    fn building_gh() -> FakeGh {
        FakeGh::new(&["building"])
    }
    fn track_board() -> FakeBoard {
        let board = FakeBoard::default();
        board.cards.borrow_mut().push(Card {
            stage: "track".into(),
            ..spec_card("in_progress")
        });
        board
    }
    fn started_builds(board: &FakeBoard) -> Vec<i64> {
        board
            .started
            .borrow()
            .iter()
            .filter(|s| s.1 == "build")
            .map(|s| s.0)
            .collect()
    }

    // F4.1 / F4.4: four slices, one blocked by another: three build cards from
    // a fetched origin/main, oldest first; the blocked one waits.
    #[test]
    fn f4_1_four_slices_one_blocked_start_three_build_cards_and_the_blocked_one_waits() {
        let gh = building_gh();
        gh.add_slice(8, &[], "First.");
        gh.add_slice(9, &[], "Second.");
        gh.add_slice(10, &[], "Third.");
        gh.add_slice(11, &[], "Fourth.\nBlocked by: #8");
        let board = track_board();
        for _ in 0..3 {
            poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        }
        assert_eq!(started_builds(&board), [8, 9, 10]);
        assert_eq!(
            *board.fetched.borrow(),
            ["main", "main", "main"],
            "one fetch before each card"
        );
        let started = board.started.borrow();
        assert!(started.iter().all(|s| s.2 == "origin/main"));
        assert_eq!(started[0].3, rules::prompt(8, "build"));
        assert_eq!(gh.slice_roles(8), ["building"]);
        assert_eq!(
            gh.slice_roles(11),
            Vec::<String>::new(),
            "no label, no card"
        );
    }

    // F4.1: the limit is across repos and counts the cards already live.
    #[test]
    fn f4_1_builds_in_other_repos_use_up_the_slots() {
        let gh = building_gh();
        gh.add_slice(8, &[], "A");
        gh.add_slice(9, &[], "B");
        let board = track_board();
        *board.elsewhere.borrow_mut() = 2;
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(started_builds(&board), [8]);
        assert_eq!(gh.slice_roles(9), ["ready"], "ready, waiting for a slot");
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(started_builds(&board), [8], "the slot is still taken");
    }

    // F4.2: a build card with a PR moves its slice to in-review.
    #[test]
    fn f4_2_a_build_card_with_a_pr_moves_its_slice_to_in_review() {
        let gh = building_gh();
        gh.add_slice(8, &["building"], "A");
        let board = track_board();
        board.cards.borrow_mut().push(Card {
            issue: 8,
            stage: "build".into(),
            status: "in_progress".into(),
            archived: false,
            pr: Some("https://github.com/acme/app/pull/20".into()),
            ..Default::default()
        });
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.slice_roles(8), ["in-review"]);
        assert!(gh.closed.borrow().is_empty());
    }

    // S3: a merged PR closes its slice; F4.4: the slice that waited on it becomes ready.
    #[test]
    fn f4_4_a_merged_slice_is_closed_and_the_slice_that_waited_on_it_is_then_built() {
        let gh = building_gh();
        gh.add_slice(8, &["in-review"], "A");
        gh.add_slice(11, &[], "D.\nBlocked by: #8");
        let board = track_board();
        let pr = "https://github.com/acme/app/pull/20";
        board.cards.borrow_mut().push(Card {
            issue: 8,
            stage: "build".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(pr.into()),
            ..Default::default()
        });
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(gh.closed.borrow().is_empty(), "not merged yet");
        assert!(started_builds(&board).is_empty());
        gh.merged.borrow_mut().push(pr.into());
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(*gh.closed.borrow(), [8]);
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(started_builds(&board), [11]);
    }

    // A PR of another repo is never asked about: its URL is the card's, not ours.
    #[test]
    fn s3_a_slice_pr_that_only_contains_this_repos_path_is_not_looked_up() {
        let gh = building_gh();
        gh.add_slice(8, &["in-review"], "A");
        let board = track_board();
        let odd = "https://evil.example/x/acme/app/pull/20";
        board.cards.borrow_mut().push(Card {
            issue: 8,
            stage: "build".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(odd.into()),
            ..Default::default()
        });
        gh.merged.borrow_mut().push(odd.into());
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(gh.closed.borrow().is_empty());
    }

    // One slice's lookup failing must not stop the feature's other slices.
    #[test]
    fn a_blocker_that_cannot_be_read_blocks_its_slice_and_no_other() {
        let gh = building_gh();
        gh.add_slice(8, &[], "Blocked by: #4040");
        gh.add_slice(9, &[], "Free");
        let board = track_board();
        *gh.fail_issue_view.borrow_mut() = true;
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(started_builds(&board), [9]);
        assert_eq!(gh.slice_roles(8), Vec::<String>::new());
    }

    #[test]
    fn s3_a_failed_merge_lookup_for_one_slice_does_not_stop_the_others() {
        let gh = building_gh();
        gh.add_slice(8, &["in-review"], "A");
        gh.add_slice(9, &["in-review"], "B");
        let board = track_board();
        for (n, pr) in [(8, 20), (9, 21)] {
            board.cards.borrow_mut().push(Card {
                issue: n,
                stage: "build".into(),
                status: "completed".into(),
                archived: false,
                pr: Some(format!("https://github.com/acme/app/pull/{pr}")),
                ..Default::default()
            });
        }
        gh.merged
            .borrow_mut()
            .push("https://github.com/acme/app/pull/21".into());
        gh.fail_merge_for
            .borrow_mut()
            .push("https://github.com/acme/app/pull/20".into());
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(*gh.closed.borrow(), [9]);
    }

    #[test]
    fn s3_a_slice_pr_of_another_repo_is_not_looked_up() {
        let gh = building_gh();
        gh.add_slice(8, &["in-review"], "A");
        let board = track_board();
        let other = "https://github.com/other/repo/pull/20";
        board.cards.borrow_mut().push(Card {
            issue: 8,
            stage: "build".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(other.into()),
            ..Default::default()
        });
        gh.merged.borrow_mut().push(other.into());
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(gh.closed.borrow().is_empty());
    }

    // A slice carries factory labels too, but it is no feature: it gets no lane and no stage rules.
    #[test]
    fn issues_from_leaves_out_slices_and_issues_without_factory_labels() {
        let marked = format!("Do it.\n{}", rules::SLICE_MARKER);
        let item = |n: i64, label: &str, body: &str| {
            serde_json::json!({"number": n, "title": "t", "body": body,
                "labels": [{"name": label}]})
        };
        let items = vec![
            item(1, "tabsh:factory:building", "A feature."),
            item(2, "tabsh:factory:building", &marked),
            item(3, "tabsh:factory:ready", &marked),
            item(4, "bug", "x"),
            item(5, "tabsh:factory:request", ""),
        ];
        let numbers: Vec<i64> = issues_from(&items).iter().map(|i| i.number).collect();
        assert_eq!(numbers, [1, 5]);
    }

    // F4.4: a blocker outside the feature is looked up; a sub-issue the loop did not make is not a slice.
    #[test]
    fn slices_from_keeps_only_marked_sub_issues_made_by_the_loops_login() {
        let marked = format!("Do it.\n{}", rules::SLICE_MARKER);
        let items = vec![
            serde_json::json!({"number": 1, "title": "mine", "state": "open", "body": marked,
                "user": {"login": "owner"}, "labels": [{"name": "tabsh:factory:ready"}, {"name": "bug"}]}),
            serde_json::json!({"number": 2, "title": "theirs", "state": "open", "body": marked,
                "user": {"login": "stranger"}, "labels": []}),
            serde_json::json!({"number": 3, "title": "unmarked", "state": "open", "body": "Do it.",
                "user": {"login": "owner"}, "labels": []}),
            serde_json::json!({"number": 5, "title": "elsewhere", "state": "open", "body": marked,
                "user": {"login": "owner"}, "labels": [], "repository_url": "https://api.github.com/repos/other/repo"}),
            serde_json::json!({"number": 4, "title": "done", "state": "closed", "body": marked,
                "user": {"login": "owner"}, "labels": []}),
        ];
        let got = slices_from(&items, "owner", "acme/app");
        let numbers: Vec<i64> = got.iter().map(|s| s.number).collect();
        assert_eq!(numbers, [1, 4]);
        assert_eq!(
            (got[0].title.as_str(), got[0].open, &got[0].roles[..]),
            ("mine", true, &["ready".to_string()][..])
        );
        assert!(!got[1].open);
    }

    // F6.2 / F6.5: the snapshot's `building` row holds each slice with its state and PR.
    #[test]
    fn f6_2_the_snapshot_holds_each_slice_with_its_state_and_pr() {
        let gh = building_gh();
        gh.add_slice(8, &["in-review"], "A");
        gh.add_slice(9, &[], "B");
        gh.add_slice(11, &[], "C.\nBlocked by: #9");
        let board = track_board();
        let pr = "https://github.com/acme/app/pull/20";
        board.cards.borrow_mut().push(Card {
            issue: 8,
            stage: "build".into(),
            status: "completed".into(),
            archived: false,
            pr: Some(pr.into()),
            ..Default::default()
        });
        let s = snapshot_of(&gh, &board, 1, 60).unwrap();
        let slices = &s.features[0].slices;
        let got: Vec<(i64, &str, Option<&str>)> = slices
            .iter()
            .map(|x| (x.issue, x.state.as_str(), x.pr.as_deref()))
            .collect();
        assert_eq!(
            got,
            [
                (8, "in_review", Some(pr)),
                (9, "ready", None),
                (11, "waiting", None)
            ]
        );
    }

    // F4.1: the limit is three even with more ready slices, and a build card in Needs input holds a slot.
    #[test]
    fn f4_1_four_ready_slices_start_three_cards_and_a_needs_input_card_holds_a_slot() {
        let gh = building_gh();
        for n in 8..=11 {
            gh.add_slice(n, &[], "x");
        }
        let board = track_board();
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(started_builds(&board), [8, 9, 10]);
        assert_eq!(gh.slice_roles(11), ["ready"]);

        let gh = building_gh();
        for n in 8..=11 {
            gh.add_slice(n, &[], "x");
        }
        let board = track_board();
        board.cards.borrow_mut().push(Card {
            issue: 99,
            stage: "build".into(),
            status: "needs_input".into(),
            archived: false,
            pr: None,
            ..Default::default()
        });
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(
            started_builds(&board),
            [8, 9],
            "the question holds its slot"
        );
    }

    // F1.1: a higher limit starts more build cards, and a lower one fewer.
    #[test]
    fn f1_1_the_limit_given_to_the_poll_sets_how_many_build_cards_start() {
        for (limit, want) in [(5, vec![8, 9, 10, 11]), (2, vec![8, 9])] {
            let gh = building_gh();
            for n in 8..=11 {
                gh.add_slice(n, &[], "x");
            }
            let board = track_board();
            poll_once(&gh, &board, limit).unwrap();
            assert_eq!(started_builds(&board), want, "limit {limit}");
        }
    }

    // Slice 8: merged slices are verified and accepted.

    fn pr_of(n: i64) -> String {
        format!("https://github.com/acme/app/pull/{n}")
    }
    /// A building feature whose slices `merged` are closed with their build card's PR merged.
    fn all_slices_merged(gh: &FakeGh, board: &FakeBoard, merged: &[i64]) {
        for &n in merged {
            gh.add_slice(n, &["in-review"], "x");
            gh.slices
                .borrow_mut()
                .iter_mut()
                .filter(|s| s.number == n)
                .for_each(|s| s.open = false);
            gh.merged.borrow_mut().push(pr_of(n));
            board.cards.borrow_mut().push(Card {
                issue: n,
                stage: "build".into(),
                status: "completed".into(),
                pr: Some(pr_of(n)),
                ..Default::default()
            });
        }
    }
    fn report_comments(gh: &FakeGh, extra: &[&str]) {
        let mut c = gh.comments.borrow_mut();
        c.push(rules::comment_body("verifying round=1", "Round 1."));
        c.push(rules::comment_body("verify-report abc round=1", "Green."));
        c.extend(extra.iter().map(|e| e.to_string()));
    }
    fn verify_done(board: &FakeBoard) {
        board.cards.borrow_mut().push(Card {
            id: "v1".into(),
            issue: 7,
            stage: "verify".into(),
            status: "completed".into(),
            ..Default::default()
        });
    }

    // F4.3: the merged-PR mapping: a closed slice counts as merged when its build card's PR merged,
    // or when `closedByPullRequestsReferences` lists a merged PR of this repo.
    #[test]
    fn f4_3_a_closed_slice_is_merged_by_its_cards_pr_or_a_closing_pr() {
        let gh = FakeGh::new(&["building"]);
        let board = FakeBoard::default();
        all_slices_merged(&gh, &board, &[8]);
        for n in [9, 10, 11] {
            gh.add_slice(n, &[], "x");
        }
        for s in gh.slices.borrow_mut().iter_mut() {
            s.open = false;
        }
        // #9: no card, closed by a merged PR. #10: closed by a PR that never merged. #11: by another repo's.
        gh.closing.borrow_mut().push((9, pr_of(90)));
        gh.merged.borrow_mut().push(pr_of(90));
        gh.closing.borrow_mut().push((10, pr_of(100)));
        gh.closing
            .borrow_mut()
            .push((11, "https://github.com/evil/app/pull/1".into()));
        gh.merged
            .borrow_mut()
            .push("https://github.com/evil/app/pull/1".into());
        let facts = slice_facts(&gh, 7, &board.cards.borrow(), true).unwrap();
        let merged: Vec<(i64, bool)> = facts.iter().map(|s| (s.number, s.pr_merged)).collect();
        assert_eq!(merged, [(8, true), (9, true), (10, false), (11, false)]);
    }

    // F4.3 / F4a.1: the last merge starts the verify card cut from origin/main after a fetch of
    // main, then moves the issue to verifying; the issue stays open.
    #[test]
    fn f4a_1_the_verify_card_is_cut_from_a_freshly_fetched_origin_main() {
        let gh = FakeGh::new(&["building"]);
        let board = FakeBoard::default();
        all_slices_merged(&gh, &board, &[8, 9]);
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        let started = board.started.borrow();
        let verify: Vec<_> = started.iter().filter(|s| s.1 == "verify").collect();
        assert_eq!(verify.len(), 1, "{started:?}");
        assert_eq!((verify[0].0, verify[0].2.as_str()), (7, "origin/main"));
        assert!(verify[0].3.contains("round=1"), "{}", verify[0].3);
        assert!(verify[0].3.contains("Phase: verify"), "{}", verify[0].3);
        assert_eq!(board.fetched.borrow().as_slice(), ["main"]);
        assert!(gh.roles().contains(&"verifying".to_string()));
        assert!(!gh.roles().contains(&"building".to_string()));
        assert!(!gh.closed.borrow().contains(&7));
    }

    // F4a.2 (R13): a verifying feature with an open regression slice goes back to building.
    #[test]
    fn f4a_2_a_regression_slice_sends_a_verifying_feature_back_to_building() {
        let gh = FakeGh::new(&["verifying"]);
        let board = FakeBoard::default();
        all_slices_merged(&gh, &board, &[8]);
        gh.add_slice(20, &["ready"], "A check failed.");
        verify_done(&board);
        report_comments(&gh, &[]);
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(
            gh.roles().contains(&"building".to_string()),
            "{:?}",
            gh.roles()
        );
        assert!(!gh.roles().contains(&"verifying".to_string()));
    }

    // F4a.3 / F6.6: at the report the snapshot shows the verify gate, its version the report's id
    // and last edit, and the report's page for Read report.
    #[test]
    fn f4a_3_the_snapshot_shows_the_verify_gate_with_the_reports_version_and_page() {
        let gh = FakeGh::new(&["verifying", "awaiting-approval"]);
        let board = FakeBoard::default();
        verify_done(&board);
        report_comments(&gh, &[]);
        let s = snapshot_of(&gh, &board, 5_000, 60).unwrap();
        let f = &s.features[0];
        assert_eq!(
            (f.stage.as_str(), f.waiting_on.as_str()),
            ("verify_gate", "you")
        );
        let g = f.gate.as_ref().expect("a verify gate");
        assert_eq!(g.stage, "verify");
        assert_eq!(g.version, "2@t0");
        assert_eq!(
            g.report.as_deref(),
            Some("https://github.com/acme/app/issues/7#issuecomment-2")
        );
        assert_eq!((g.pr.as_deref(), g.doc_path.as_deref()), (None, None));
        assert_eq!(super::super::snapshot::validate(&s), Ok(()));
    }

    // F4a.4 (R12): a writer's approval of the unchanged report closes the feature issue.
    #[test]
    fn f4a_4_approving_the_unchanged_report_closes_the_issue() {
        let gh = FakeGh::new(&["verifying", "awaiting-approval", "approved"]);
        let board = FakeBoard::default();
        verify_done(&board);
        report_comments(
            &gh,
            &[&rules::comment_body(
                "awaiting verify version=2@t0",
                "Ready.",
            )],
        );
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(gh.closed.borrow().as_slice(), [7]);
        assert!(!gh.roles().contains(&"approved".to_string()));
    }

    // F4a.4: the report was edited after the marker: no close, and a new marker for the new version.
    #[test]
    fn f4a_4_an_edited_report_closes_nothing() {
        let gh = FakeGh::new(&["verifying", "awaiting-approval", "approved"]);
        let board = FakeBoard::default();
        verify_done(&board);
        report_comments(
            &gh,
            &[&rules::comment_body(
                "awaiting verify version=2@t0",
                "Ready.",
            )],
        );
        gh.edited.borrow_mut().push(2);
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(gh.closed.borrow().is_empty());
        assert!(!gh.roles().contains(&"approved".to_string()));
        let markers = rules::markers_in(gh.comments.borrow().iter().map(String::as_str));
        assert_eq!(
            markers.last().map(String::as_str),
            Some("awaiting verify version=2@t1")
        );
    }

    // One odd report (an edit time too long for the daemon) must not cost the whole snapshot.
    #[test]
    fn f4a_3_a_report_version_the_daemon_would_refuse_is_left_out() {
        let gh = FakeGh::new(&["verifying", "awaiting-approval"]);
        let board = FakeBoard::default();
        verify_done(&board);
        report_comments(&gh, &[]);
        gh.edited.borrow_mut().push(2);
        // An edit time of 70 characters.
        *gh.long_edit.borrow_mut() = true;
        let s = snapshot_of(&gh, &board, 5_000, 60).unwrap();
        let g = s.features[0].gate.as_ref().unwrap();
        assert_eq!((g.version.as_str(), g.report.as_deref()), ("", None));
        assert_eq!(super::super::snapshot::validate(&s), Ok(()));
    }

    // F4.3: every slice closed, one of them without a merged PR: the feature is blocked with one
    // comment naming it, and no verify card starts.
    #[test]
    fn f4_3_a_slice_closed_without_a_merged_pr_blocks_the_feature() {
        let gh = FakeGh::new(&["building"]);
        let board = FakeBoard::default();
        all_slices_merged(&gh, &board, &[8]);
        gh.add_slice(9, &["in-review"], "x");
        gh.slices
            .borrow_mut()
            .iter_mut()
            .for_each(|s| s.open = false);
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(board.started.borrow().is_empty());
        assert!(
            gh.roles().contains(&"blocked".to_string()),
            "{:?}",
            gh.roles()
        );
        let markers = rules::markers_in(gh.comments.borrow().iter().map(String::as_str));
        assert_eq!(markers, ["unmerged #9"]);
    }

    // While a feature is verifying, how its closed slices closed no longer matters: each poll
    // asks GitHub nothing about them (it would cost two `gh` calls a slice a minute).
    #[test]
    fn f4a_2_a_verifying_feature_asks_nothing_about_its_closed_slices() {
        let gh = FakeGh::new(&["verifying"]);
        let board = FakeBoard::default();
        all_slices_merged(&gh, &board, &[8, 9]);
        gh.add_slice(10, &[], "x");
        gh.slices
            .borrow_mut()
            .iter_mut()
            .for_each(|s| s.open = false);
        board.cards.borrow_mut().push(Card {
            issue: 7,
            stage: "verify".into(),
            status: "in_progress".into(),
            ..Default::default()
        });
        poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert_eq!(*gh.asked_closing.borrow(), 0);
    }

    // F4.3: a lookup that fails is not "closed without a merged PR": the poll of that
    // issue stops and the next one asks again, with no block and no comment.
    #[test]
    fn f4_3_a_failed_merge_lookup_blocks_nothing() {
        let gh = FakeGh::new(&["building"]);
        let board = FakeBoard::default();
        all_slices_merged(&gh, &board, &[8]);
        gh.add_slice(9, &["in-review"], "x");
        gh.slices
            .borrow_mut()
            .iter_mut()
            .for_each(|s| s.open = false);
        *gh.fail_closing.borrow_mut() = true;
        let log = poll_once(&gh, &board, rules::DEFAULT_MAX_BUILDS).unwrap();
        assert!(
            !gh.roles().contains(&"blocked".to_string()),
            "{:?}",
            gh.roles()
        );
        assert!(gh.comments.borrow().is_empty());
        assert!(board.started.borrow().is_empty());
        assert!(log.iter().any(|l| l.contains("rate limited")), "{log:?}");
    }
}
