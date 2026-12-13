//! The loop's rules as pure functions of what GitHub and the board hold:
//! labels, the cards for an issue, and facts the loop looked up. They return
//! the writes to make, in order. The loop (`poll.rs`) does the looking up
//! and the writing.

/// Every label's role. The label on GitHub is `tabsh:factory:<role>`.
pub(crate) const ROLES: [&str; 10] = [
    "request",
    "spec",
    "plan",
    "building",
    "verifying",
    "awaiting-approval",
    "approved",
    "ready",
    "in-review",
    "blocked",
];

/// Labels that say which stage a feature issue is in.
pub(crate) const STAGE_ROLES: [&str; 4] = ["spec", "plan", "building", "verifying"];

const PREFIX: &str = "tabsh:factory:";

/// `tabsh:factory:<role>`.
pub(crate) fn label(role: &str) -> String {
    format!("{PREFIX}{role}")
}

/// The ten label names, in [`ROLES`] order.
pub(crate) fn labels() -> Vec<String> {
    ROLES.iter().map(|r| label(r)).collect()
}

/// A label's role, if it is one of ours.
pub(crate) fn role_of(name: &str) -> Option<&'static str> {
    let role = name.strip_prefix(PREFIX)?;
    ROLES.iter().copied().find(|r| *r == role)
}

/// The labels of `want` that `have` lacks, in `want`'s order.
pub(crate) fn missing(have: &[String], want: &[String]) -> Vec<String> {
    want.iter().filter(|w| !have.contains(w)).cloned().collect()
}

/// Whether a collaborator's permission lets them steer the factory.
pub(crate) fn can_write(permission: &str) -> bool {
    matches!(permission, "write" | "admin")
}

/// The login that most recently added `label`, from an issue's events as
/// `gh api repos/<repo>/issues/<n>/events` answers them (oldest first). None
/// when no event names it: a label whose event is missing does not count.
pub(crate) fn latest_labeler(events: &serde_json::Value, label: &str) -> Option<String> {
    events
        .as_array()?
        .iter()
        .rev()
        .find(|e| e["event"] == "labeled" && e["label"]["name"] == label)
        .and_then(|e| e["actor"]["login"].as_str())
        .map(str::to_owned)
}

/// A card the board holds, as far as the rules care.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub(crate) struct Card {
    /// The card's id, so the view can open it and a comment can point at it.
    pub(crate) id: String,
    /// Its worktree on this machine, when the folder still exists.
    pub(crate) worktree: Option<String>,
    pub(crate) issue: i64,
    pub(crate) stage: String,
    pub(crate) status: String,
    pub(crate) archived: bool,
    /// The first PR it holds (attached by `tabsh pr add`).
    pub(crate) pr: Option<String>,
}

/// The marker a slice issue ends with: the loop builds only slices that carry it.
pub(crate) const SLICE_MARKER: &str = "<!-- tabsh-factory:slice -->";

/// Build cards that may be live at once, unless `TABSH_FACTORY_CONCURRENCY` says otherwise.
pub(crate) const DEFAULT_MAX_BUILDS: u32 = 3;

/// A slice (a sub-issue of a feature) as the loop looked it up.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub(crate) struct SliceFact {
    pub(crate) number: i64,
    pub(crate) title: String,
    pub(crate) open: bool,
    /// The roles of its factory labels.
    pub(crate) roles: Vec<String>,
    /// The `Blocked by:` issues that are still open.
    pub(crate) open_blockers: Vec<i64>,
    /// The cards for this slice (any stage, any status).
    pub(crate) cards: Vec<Card>,
    /// Whether the PR its build card holds is merged. Looked up only when [`wants_merge_check`].
    pub(crate) pr_merged: bool,
}

/// Whether `body` carries the slice marker as its last line.
pub(crate) fn is_slice_body(body: &str) -> bool {
    body.trim_end().lines().next_back() == Some(SLICE_MARKER)
}

/// Whether `url` is exactly `https://github.com/<repo>/pull/<digits>`. A card's PR
/// URL is an agent's word: nothing else is asked of `gh` or put in a comment.
pub(crate) fn is_repo_pr(url: &str, repo: &str) -> bool {
    url.strip_prefix("https://github.com/")
        .and_then(|r| {
            r.get(..repo.len())
                .filter(|n| n.eq_ignore_ascii_case(repo))
                .map(|_| &r[repo.len()..])
        })
        .and_then(|r| r.strip_prefix("/pull/"))
        .is_some_and(|n| !n.is_empty() && n.len() <= 9 && n.bytes().all(|b| b.is_ascii_digit()))
}

/// The most `Blocked by:` issues a slice may name.
pub(crate) const MAX_BLOCKERS: usize = 20;

/// The issue numbers on the `Blocked by:` lines of a slice's body.
pub(crate) fn blocked_by(body: &str) -> Vec<i64> {
    let mut out = Vec::new();
    for line in body.lines() {
        let Some((head, rest)) = line.split_once(':') else {
            continue;
        };
        // A list bullet, a quote, bold or italics around the words are still the line.
        let head =
            head.trim_matches(|c: char| c.is_whitespace() || matches!(c, '-' | '*' | '_' | '>'));
        if !head.eq_ignore_ascii_case("blocked by") {
            continue;
        }
        for n in rest
            .split(|c: char| !c.is_ascii_digit() && c != '#')
            .filter_map(|t| t.strip_prefix('#'))
            .filter_map(|d| d.parse::<i64>().ok())
        {
            if n > 0 && !out.contains(&n) && out.len() < MAX_BLOCKERS {
                out.push(n);
            }
        }
    }
    out
}

/// A slice's state, as the Factory view counts it: `merged`, `in_review`,
/// `building`, `ready`, `waiting` or `blocked`.
pub(crate) fn slice_state(s: &SliceFact) -> &'static str {
    let role = |r: &str| has(&s.roles, r);
    if !s.open {
        "merged"
    } else if role("blocked") {
        "blocked"
    } else if role("in-review") {
        "in_review"
    } else if role("building") {
        "building"
    } else if s.open_blockers.is_empty() {
        "ready"
    } else {
        "waiting"
    }
}

/// The PR of a slice's newest live build card.
pub(crate) fn slice_pr(s: &SliceFact) -> Option<String> {
    s.cards
        .iter()
        .rev()
        .filter(|c| c.stage == "build" && !c.archived)
        .find_map(|c| c.pr.clone())
}

/// Whether the loop must look up if the slice's PR is merged (S3).
pub(crate) fn wants_merge_check(s: &SliceFact) -> bool {
    s.open && (has(&s.roles, "building") || has(&s.roles, "in-review")) && slice_pr(s).is_some()
}

/// Build cards that hold a slot: not archived, not Completed (a card in Needs input counts).
pub(crate) fn live_builds(cards: &[Card]) -> u32 {
    cards
        .iter()
        .filter(|c| c.stage == "build" && !c.archived && c.status != "completed")
        .count() as u32
}

/// R7's slice rules: S3 (close a merged slice), S2 (a PR means in review), S1
/// (a ready slice with a free slot gets a build card) and F4.4 (`ready` once
/// its blockers close). Oldest slice first; the card is created before the label.
fn decide_slices(f: &Facts) -> Vec<Action> {
    let mut out = Vec::new();
    let mut free = f.free_slots;
    let mut slices: Vec<&SliceFact> = f.slices.iter().filter(|s| s.open).collect();
    slices.sort_by_key(|s| s.number);
    for s in slices {
        let role = |r: &str| has(&s.roles, r);
        if s.pr_merged {
            out.push(Action::CloseSlice { slice: s.number });
            continue;
        }
        if role("blocked") {
            continue;
        }
        if role("in-review") {
            continue;
        }
        if role("building") {
            if slice_pr(s).is_some() {
                out.push(Action::SliceLabels {
                    slice: s.number,
                    add: vec!["in-review"],
                    remove: vec!["building"],
                });
            }
            continue;
        }
        if !s.open_blockers.is_empty() {
            continue;
        }
        if !role("ready") {
            out.push(Action::SliceLabels {
                slice: s.number,
                add: vec!["ready"],
                remove: Vec::new(),
            });
        }
        let has_card = s.cards.iter().any(|c| c.stage == "build");
        if !has_card {
            if free == 0 {
                continue;
            }
            free -= 1;
            out.push(Action::StartCard {
                issue: s.number,
                stage: "build",
                fetch: "main".into(),
                base: "origin/main".into(),
            });
        }
        out.push(Action::SliceLabels {
            slice: s.number,
            add: vec!["building"],
            remove: vec!["ready"],
        });
    }
    out
}

/// A write the loop makes, in the order given.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) enum Action {
    /// Start a card for (issue, stage) in a worktree cut from `base`, after
    /// `git fetch origin <fetch>`.
    StartCard {
        issue: i64,
        stage: &'static str,
        fetch: String,
        base: String,
    },
    /// Add and remove labels, by role.
    Labels {
        add: Vec<&'static str>,
        remove: Vec<&'static str>,
    },
    /// Post a comment whose first line is the marker `<!-- tabsh-factory:<marker> -->`,
    /// once: the loop skips it when a comment already carries the marker.
    Comment { marker: String, body: String },
    /// Add and remove labels on a slice, by role.
    SliceLabels {
        slice: i64,
        add: Vec<&'static str>,
        remove: Vec<&'static str>,
    },
    /// Close a slice whose PR merged.
    CloseSlice { slice: i64 },
    /// Close the feature issue: the developer accepted its verify report (R12).
    Close,
}

/// One of the loop's own comments on an issue, as GitHub answers it.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub(crate) struct Comment {
    pub(crate) id: i64,
    /// When it was last edited (GitHub's `updated_at`).
    pub(crate) updated_at: String,
    /// Its page on GitHub (`html_url`).
    pub(crate) url: String,
    pub(crate) body: String,
}

/// The verify report of the current round: the comment a verify card posted.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub(crate) struct Report {
    /// The comment's id and last edit time: what an approval is of (F8.3).
    pub(crate) version: String,
    /// The comment on GitHub, where Read report opens it.
    pub(crate) url: String,
}

/// The marker the loop posts when it starts verify round `n`.
pub(crate) fn round_marker(n: u32) -> String {
    format!("verifying round={n}")
}

/// The round a `verify-report <sha> round=<n>` marker reports on.
fn report_round(marker: &str) -> Option<u32> {
    marker
        .strip_prefix("verify-report ")?
        .split_whitespace()
        .last()?
        .strip_prefix("round=")?
        .parse()
        .ok()
}

/// The round the issue's verify stage is in: the latest one the loop started.
fn current_round(markers: &[String]) -> u32 {
    markers
        .iter()
        .rev()
        .find_map(|m| m.strip_prefix("verifying round=")?.parse().ok())
        .unwrap_or(1)
}

/// Whether the current round has its report (R10, R11). An earlier round's is not it.
fn has_report(markers: &[String]) -> bool {
    let round = current_round(markers);
    markers.iter().any(|m| report_round(m) == Some(round))
}

/// The report of the current round among the loop's own comments, if one was posted:
/// the newest comment that carries its marker.
pub(crate) fn report_of(comments: &[Comment]) -> Option<Report> {
    let markers = markers_in(comments.iter().map(|c| c.body.as_str()));
    let round = current_round(&markers);
    comments.iter().rev().find_map(|c| {
        let marker = markers_in([c.body.as_str()]).pop()?;
        (report_round(&marker) == Some(round)).then(|| Report {
            version: format!("{}@{}", c.id, c.updated_at),
            url: c.url.clone(),
        })
    })
}

/// F4a.2: the round a new verify card runs: one more than the reports on the issue.
pub(crate) fn next_round(markers: &[String]) -> u32 {
    markers.iter().filter(|m| report_round(m).is_some()).count() as u32 + 1
}

/// Whether the loop must ask GitHub how each closed slice was closed (F4.3):
/// only once every slice is, which is when it matters.
pub(crate) fn wants_closed_check(slices: &[SliceFact]) -> bool {
    !slices.is_empty() && slices.iter().all(|s| !s.open)
}

/// A card still working or waiting on the developer.
fn live(c: &Card) -> bool {
    !c.archived && c.status != "completed"
}

/// The verify phase: the checks on `main`, one report, no code (F4a.1, F4a.2, F4a.5).
fn verify_phase(round: u32) -> String {
    format!(
        "verify round={round}: every slice of this issue is merged. Change no code. On `main` as \
         checked out here, run the project's required checks (the Required checks row of \
         `docs/conventions/ai-sdlc.md`), including the full end-to-end suite, and the \
         `security-review` skill when the project's rules say the merged changes need it. A test \
         in the project's known-flaky list is reported, never retried to green and never skipped. \
         For each other failure, open one sub-issue of this issue that ends with the line \
         `{SLICE_MARKER}` and carries the label `{}`. Then post one comment on this issue whose \
         first line is `<!-- tabsh-factory:verify-report <commit> round={round} -->` (<commit>: the \
         commit you checked), with each check and its result; end the report with a line saying \
         whether the release PR is ready for the human to merge, and do not merge, approve or \
         edit the release PR. Then stop",
        label("ready")
    )
}

/// What the verify card is told (F4a.1, F4a.2, F4a.5): the skill form for Claude
/// Code, else plain words (F11.3); never the issue's title or body.
pub(crate) fn verify_prompt(
    provider: &super::provider::Provider,
    issue: i64,
    round: u32,
) -> String {
    let phase = verify_phase(round);
    let labels = labels().join(", ");
    if provider.is_claude() {
        return format!("/shipit #{issue}\nPhase: {phase}\n{ORCHESTRATOR}\nLabels: {labels}");
    }
    format!(
        "Work on issue #{issue} of this repository. Phase: {phase}\n\
         {ORCHESTRATOR}\n\
         Labels: {labels}\n\
         Follow `docs/conventions/ai-sdlc.md`.\n\
         When your work is done, run `tabsh status completed --note '<one line: what you did>'`."
    )
}

/// The marker that opens the verify gate on a report's version (as `awaiting sha=` does for a PR).
fn verify_marker(version: &str) -> String {
    format!("awaiting verify version={version}")
}

/// The version the verify gate's latest marker names: the report the writer saw.
fn verify_seen(markers: &[String]) -> Option<&str> {
    markers
        .iter()
        .rev()
        .find_map(|m| m.strip_prefix("awaiting verify version="))
}

/// The comment that opens the verify gate on `report`, unless the latest marker already names it.
fn verify_gate_comment(report: &Report, markers: &[String]) -> Option<Action> {
    (verify_seen(markers) != Some(report.version.as_str())).then(|| Action::Comment {
        marker: verify_marker(&report.version),
        body: format!(
            "The verify report is ready for review: {}\n\nAdd the label `{}` to accept it; the \
             factory then closes this issue. Editing the report after this comment voids the approval.",
            report.url,
            label("approved")
        ),
    })
}

/// Whether the issue's one stage is `verifying`, and nothing is `blocked`.
fn verify_stage(roles: &[String]) -> bool {
    !has(roles, "blocked")
        && STAGE_ROLES
            .iter()
            .filter(|s| has(roles, s))
            .eq([&"verifying"])
}

/// F4.3 and R7's last step: once every slice is closed, block on one closed without
/// a merged PR, else start the verify card and move the issue to `verifying`.
/// None while a slice is open (or none exists, or the track card may add more).
fn verify_move(issue: i64, f: &Facts) -> Option<Vec<Action>> {
    if !wants_closed_check(&f.slices) || f.cards.iter().any(|c| c.stage == "track" && live(c)) {
        return None;
    }
    let blocked = has(&f.roles, "blocked");
    let mut unmerged: Vec<i64> = f
        .slices
        .iter()
        .filter(|s| !s.pr_merged)
        .map(|s| s.number)
        .collect();
    unmerged.sort_unstable();
    if !unmerged.is_empty() {
        let list: Vec<String> = unmerged.iter().map(|n| format!("#{n}")).collect();
        let marker = format!("unmerged {}", list.join(","));
        let posted = f.markers.contains(&marker);
        let comment = Action::Comment {
            body: format!(
                "Every slice is closed, but {} closed without a merged pull request, so the factory \
                 stopped before verifying. Look at it, then remove the label `{}` to verify without it.",
                list.join(", "),
                label("blocked")
            ),
            marker,
        };
        let block = Action::Labels {
            add: vec!["blocked"],
            remove: Vec::new(),
        };
        match (blocked, posted) {
            (true, true) => return Some(Vec::new()),
            (true, false) => return Some(vec![comment]),
            (false, false) => return Some(vec![block, comment]),
            // The developer read it and removed `blocked`: verify without those slices.
            (false, true) => {}
        }
    } else if blocked {
        return None;
    }
    let round = next_round(&f.markers);
    let mut out = Vec::new();
    // A live verify card means a crash came between the writes: only the rest is left.
    if !f.cards.iter().any(|c| c.stage == "verify" && live(c)) {
        out.push(Action::StartCard {
            issue,
            stage: "verify",
            fetch: "main".into(),
            base: "origin/main".into(),
        });
    }
    let marker = round_marker(round);
    if !f.markers.contains(&marker) {
        out.push(Action::Comment {
            marker,
            body: format!(
                "Every slice is merged: verify round {round} runs the project's checks on `main` \
                 and reports here."
            ),
        });
    }
    out.push(Action::Labels {
        add: vec!["verifying"],
        remove: vec!["building"],
    });
    Some(out)
}

/// R13, R12 and R10, for a feature in `verifying`; None leaves it to R11 (`stuck`).
fn decide_verifying(f: &Facts) -> Option<Vec<Action>> {
    // R13 (before R12): an open regression slice sends the feature back to building, once the
    // round's verify card is done: a live one may still report, and would be taken for a crash.
    let card_live = f.cards.iter().any(|c| c.stage == "verify" && live(c));
    if f.slices.iter().any(|s| s.open) {
        if card_live {
            return Some(Vec::new());
        }
        return Some(vec![Action::Labels {
            add: vec!["building"],
            remove: vec!["verifying", "awaiting-approval", "approved"],
        }]);
    }
    if has(&f.roles, "awaiting-approval") {
        if !has(&f.roles, "approved") {
            // The loop never closes the issue on a green report alone (F4a.4). A report edited
            // while the gate waits gets its new marker now, so one approval of it counts.
            return Some(
                f.report
                    .as_ref()
                    .and_then(|r| verify_gate_comment(r, &f.markers))
                    .into_iter()
                    .collect(),
            );
        }
        if !f.approved_by_writer {
            return Some(untrusted(f));
        }
        let remove_approved = Action::Labels {
            add: Vec::new(),
            remove: vec!["approved"],
        };
        let Some(report) = &f.report else {
            // The report is gone: there is nothing to accept.
            return Some(vec![remove_approved]);
        };
        if verify_seen(&f.markers) != Some(report.version.as_str()) {
            // Edited after the marker: approval is of the report the writer saw (as F3.5).
            let mut out = vec![remove_approved];
            out.extend(verify_gate_comment(report, &f.markers));
            return Some(out);
        }
        // R12: closed first, so a crash never loses the approval with the labels.
        return Some(vec![
            Action::Close,
            Action::Labels {
                add: Vec::new(),
                remove: vec!["awaiting-approval", "approved"],
            },
        ]);
    }
    // R10: the round's verify card finished and left its report: open the gate.
    let done = newest(&f.cards, "verify").is_some_and(|c| c.status == "completed" && !c.archived);
    if let (true, true, Some(report)) = (done, has_report(&f.markers), &f.report) {
        let mut out: Vec<Action> = verify_gate_comment(report, &f.markers)
            .into_iter()
            .collect();
        out.push(Action::Labels {
            add: vec!["awaiting-approval"],
            remove: Vec::new(),
        });
        return Some(out);
    }
    None
}

/// F3.3: an `approved` by someone who cannot write is removed, with one comment.
fn untrusted(f: &Facts) -> Vec<Action> {
    let mut out = Vec::new();
    if !f.markers.iter().any(|m| m == "untrusted-approval") {
        out.push(Action::Comment {
            marker: "untrusted-approval".into(),
            body: format!(
                "The label `{}` was removed: only someone who can write to this repo can approve.",
                label("approved")
            ),
        });
    }
    out.push(Action::Labels {
        add: Vec::new(),
        remove: vec!["approved"],
    });
    out
}

/// What the loop looked up about one issue.
#[derive(Clone, Debug, Default)]
pub(crate) struct Facts {
    /// The roles of the issue's factory labels.
    pub(crate) roles: Vec<String>,
    /// The cards for this issue (any stage, any status).
    pub(crate) cards: Vec<Card>,
    /// Whether the latest `request` label was added by a writer. Looked up
    /// only when [`wants_request_check`].
    pub(crate) request_by_writer: bool,
    /// The head commit of the spec card's PR. Looked up only when [`wants_pr_head`].
    pub(crate) pr_head: Option<String>,
    /// The markers already in the issue's comments (`awaiting sha=…`), oldest first.
    pub(crate) markers: Vec<String>,
    /// Whether the latest `approved` label was added by a writer. Looked up
    /// only when [`wants_approval_check`].
    pub(crate) approved_by_writer: bool,
    /// The head branch of the gate's PR; the plan card is cut from it.
    pub(crate) pr_branch: Option<String>,
    /// The feature's slices, when it is `building`.
    pub(crate) slices: Vec<SliceFact>,
    /// Build slots free right now, across repos.
    pub(crate) free_slots: u32,
    /// The current round's verify report, when one was posted.
    pub(crate) report: Option<Report>,
}

fn has(roles: &[String], role: &str) -> bool {
    roles.iter().any(|r| r == role)
}

fn stage_labelled(roles: &[String]) -> bool {
    STAGE_ROLES.iter().any(|s| has(roles, s))
}

/// The newest card for (issue, stage): the board lists oldest first.
fn newest<'a>(cards: &'a [Card], stage: &str) -> Option<&'a Card> {
    cards.iter().rev().find(|c| c.stage == stage)
}

/// Whether R2 would run, so the loop needs the label's actor and permission.
pub(crate) fn wants_request_check(roles: &[String]) -> bool {
    has(roles, "request") && !stage_labelled(roles) && !has(roles, "blocked")
}

/// The stage a gate is for: exactly one of `spec` and `plan` is labelled, and
/// nothing is `blocked`. Two stage labels is a conflict the loop leaves alone.
fn gate_stage(roles: &[String]) -> Option<&'static str> {
    if has(roles, "blocked") {
        return None;
    }
    let on: Vec<&str> = STAGE_ROLES
        .iter()
        .copied()
        .filter(|s| has(roles, s))
        .collect();
    match on.as_slice() {
        ["spec"] => Some("spec"),
        ["plan"] => Some("plan"),
        _ => None,
    }
}

/// The PR a gate is about: the newest live card of its stage that holds one.
/// The plan shares the spec's PR, so a plan card without its own falls back to it.
pub(crate) fn gate_pr(roles: &[String], cards: &[Card]) -> Option<String> {
    let stage = gate_stage(roles)?;
    let of = |s: &str| {
        newest(cards, s)
            .filter(|c| !c.archived)
            .and_then(|c| c.pr.clone())
    };
    of(stage).or_else(|| if stage == "plan" { of("spec") } else { None })
}

/// Whether the loop needs the PR's head (and the comments): R3 would run, or
/// an approval is waiting to be checked against the head (R5, R8).
pub(crate) fn wants_pr_head(roles: &[String], cards: &[Card]) -> bool {
    r3_card(roles, cards).is_some()
        || (wants_approval_check(roles) && gate_pr(roles, cards).is_some())
}

/// Whether an `approved` label sits on an open gate, so the loop needs the
/// label's actor and permission (R5, R8, F3.3).
pub(crate) fn wants_approval_check(roles: &[String]) -> bool {
    (gate_stage(roles).is_some() || verify_stage(roles))
        && has(roles, "approved")
        && has(roles, "awaiting-approval")
}

/// The card R3 acts on: the issue is at a stage with no gate yet, and its
/// newest card of that stage is Completed with a PR attached.
fn r3_card<'a>(roles: &[String], cards: &'a [Card]) -> Option<&'a Card> {
    let stage = gate_stage(roles)?;
    if has(roles, "awaiting-approval") {
        return None;
    }
    newest(cards, stage).filter(|c| c.status == "completed" && !c.archived && c.pr.is_some())
}

/// The marker text of a gate comment for a PR head. The plan's gate has its
/// own marker, so the two gates never read each other's (F3a.2).
pub(crate) fn awaiting_marker(stage: &str, sha: &str) -> String {
    match stage {
        "plan" => format!("awaiting plan sha={sha}"),
        _ => format!("awaiting sha={sha}"),
    }
}

/// The head the gate's latest marker names: what the writer saw.
fn gate_sha<'a>(markers: &'a [String], stage: &str) -> Option<&'a str> {
    let prefix = awaiting_marker(stage, "");
    markers
        .iter()
        .rev()
        .find_map(|m| m.strip_prefix(prefix.as_str()))
}

/// The comment that opens a gate on `sha`, unless the latest marker already names that head.
fn gate_comment(stage: &str, pr: &str, sha: &str, markers: &[String]) -> Option<Action> {
    let marker = awaiting_marker(stage, sha);
    (gate_sha(markers, stage) != Some(sha)).then(|| Action::Comment {
        body: format!(
            "The {stage} is ready for review: {pr}\n\nAdd the label `{}` to approve it. \
             Changing the PR after this comment voids the approval.",
            label("approved")
        ),
        marker,
    })
}

/// R1: two stage labels, or `request` on an issue already in a stage. Re-adding
/// `request` is a conflict, not a restart (F3.4).
fn conflict(roles: &[String]) -> bool {
    let stages = STAGE_ROLES.iter().filter(|s| has(roles, s)).count();
    stages > 1 || (stages == 1 && has(roles, "request"))
}

/// The marker of R1's comment.
const CONFLICT_MARKER: &str = "conflict";

/// The card stage an issue's one stage label waits on. `building` waits on
/// slices, not a card of its own.
fn waiting_stage(roles: &[String]) -> Option<&'static str> {
    match STAGE_ROLES
        .iter()
        .filter(|s| has(roles, s))
        .collect::<Vec<_>>()[..]
    {
        [&"spec"] => Some("spec"),
        [&"plan"] => Some("plan"),
        [&"verifying"] => Some("verify"),
        _ => None,
    }
}

/// R4, R11 and F5.2: the stage the issue waits on, and how many cards that
/// stage has had, when its newest card ended without a result: archived, or
/// Completed with no PR (spec, plan) or no report (verify). A card still
/// working or waiting on the developer is not stuck (F5.1).
fn stuck(roles: &[String], cards: &[Card], report: bool) -> Option<(&'static str, usize)> {
    if has(roles, "awaiting-approval") {
        return None;
    }
    let stage = waiting_stage(roles)?;
    let newest = newest(cards, stage)?;
    let result = if stage == "verify" {
        report
    } else {
        newest.pr.is_some()
    };
    let ended = newest.archived || (newest.status == "completed" && !result);
    ended.then(|| (stage, cards.iter().filter(|c| c.stage == stage).count()))
}

/// The marker of the comment that explains a block. It carries how many cards
/// the stage has had, so a retry that ends the same way is told again.
pub(crate) fn blocked_marker(stage: &str, cards: usize) -> String {
    format!("blocked-{stage} cards={cards}")
}

/// Whether the loop needs the issue's comments to apply R1, R3, R4, R11, or to
/// check an approval against the gate's marker (R5, R8).
pub(crate) fn wants_comments(roles: &[String], cards: &[Card]) -> bool {
    conflict(roles)
        || r3_card(roles, cards).is_some()
        || stuck(roles, cards, false).is_some()
        || wants_approval_check(roles)
}

/// The writes for one issue: the first rule that matches.
pub(crate) fn decide(issue: i64, f: &Facts) -> Vec<Action> {
    // R1: conflicting labels: say so once, change nothing.
    if conflict(&f.roles) {
        if f.markers.iter().any(|m| m == CONFLICT_MARKER) {
            return Vec::new();
        }
        return vec![Action::Comment {
            marker: CONFLICT_MARKER.to_owned(),
            body: format!(
                "This issue has labels that contradict each other ({}). The factory does \
                 nothing with it until one stage label is left and `{}` is gone.",
                f.roles.join(", "),
                label("request")
            ),
        }];
    }
    // R2: a writer's `request` starts the spec card, then swaps the label.
    if wants_request_check(&f.roles) {
        if !f.request_by_writer {
            return Vec::new();
        }
        let swap = Action::Labels {
            add: vec!["spec"],
            remove: vec!["request"],
        };
        // A card for the key already exists (a crash between the two writes,
        // or a restart): only the swap is left. Never a second card.
        if f.cards.iter().any(|c| c.stage == "spec") {
            return vec![swap];
        }
        return vec![
            Action::StartCard {
                issue,
                stage: "spec",
                fetch: "main".into(),
                base: "origin/main".into(),
            },
            swap,
        ];
    }
    // R9: `approved` with no gate open is not a stored approval (F3a.3), at the
    // verify stage too: it was not given on the report (F4a.4).
    if (gate_stage(&f.roles).is_some() || verify_stage(&f.roles))
        && has(&f.roles, "approved")
        && !has(&f.roles, "awaiting-approval")
    {
        return vec![Action::Labels {
            add: Vec::new(),
            remove: vec!["approved"],
        }];
    }
    // R3: the stage's card is done and holds its PR: open the gate.
    if let (Some(card), Some(sha), Some(stage)) = (
        r3_card(&f.roles, &f.cards),
        f.pr_head.as_deref(),
        gate_stage(&f.roles),
    ) {
        let pr = card.pr.as_deref().unwrap_or_default();
        let mut out: Vec<Action> = gate_comment(stage, pr, sha, &f.markers)
            .into_iter()
            .collect();
        out.push(Action::Labels {
            add: vec!["awaiting-approval"],
            remove: Vec::new(),
        });
        return out;
    }
    // An approval on an open gate: R5 (spec), R8, or refused (F3.3).
    if let (true, Some(stage)) = (wants_approval_check(&f.roles), gate_stage(&f.roles)) {
        let remove_approved = Action::Labels {
            add: Vec::new(),
            remove: vec!["approved"],
        };
        if !f.approved_by_writer {
            return untrusted(f);
        }
        // R5's and R6's crash case: the next stage's card exists, so the
        // approval was already honoured; its own pushes moved the head. Only
        // the swap is left.
        let (next, swap) = if stage == "plan" {
            (
                "track",
                Action::Labels {
                    add: vec!["building"],
                    remove: vec!["plan", "awaiting-approval", "approved"],
                },
            )
        } else {
            (
                "plan",
                Action::Labels {
                    add: vec!["plan"],
                    remove: vec!["spec", "awaiting-approval", "approved"],
                },
            )
        };
        if f.cards.iter().any(|c| c.stage == next) {
            return vec![swap];
        }
        let Some(head) = f.pr_head.as_deref() else {
            return Vec::new();
        };
        if gate_sha(&f.markers, stage) != Some(head) {
            // R8: approval is of the content the writer saw (F3.5).
            let pr = gate_pr(&f.roles, &f.cards).unwrap_or_default();
            // Removal first: were the comment posted first, a crash would leave
            // a marker for the new head with the old approval still on it.
            let mut out = vec![remove_approved];
            out.extend(gate_comment(stage, &pr, head, &f.markers));
            return out;
        }
        // R5 (spec) and R6 (plan): the next card is cut from the PR's branch.
        if let Some(branch) = f
            .pr_branch
            .as_deref()
            .filter(|b| crate::git::ops::valid_branch(b))
        {
            return vec![
                Action::StartCard {
                    issue,
                    stage: next,
                    fetch: branch.to_owned(),
                    base: format!("origin/{branch}"),
                },
                swap,
            ];
        }
        return Vec::new();
    }
    // R7: a building feature's slices; once every one is merged, the verify card (F4.3).
    if has(&f.roles, "building") {
        if let Some(out) = verify_move(issue, f) {
            return out;
        }
        if !has(&f.roles, "blocked") {
            return decide_slices(f);
        }
    }
    // R13, R12, R10: a feature in verification.
    if verify_stage(&f.roles)
        && let Some(out) = decide_verifying(f)
    {
        return out;
    }
    // R4, R11, F5.2: the stage's card ended without a result.
    if let Some((stage, n)) = stuck(&f.roles, &f.cards, has_report(&f.markers)) {
        let marker = blocked_marker(stage, n);
        let posted = f.markers.contains(&marker);
        let card = newest(&f.cards, stage)
            .map(|c| c.id.as_str())
            .unwrap_or_default();
        let comment = Action::Comment {
            body: format!(
                "The {stage} card (id {card}) ended without a result, so the factory stopped \
                 on this issue. Look at the card, then remove the label `{}` to try again.",
                label("blocked")
            ),
            marker,
        };
        let block = Action::Labels {
            add: vec!["blocked"],
            remove: Vec::new(),
        };
        return match (has(&f.roles, "blocked"), posted) {
            // Held until a collaborator removes `blocked`.
            (true, true) => Vec::new(),
            // The label went on but the comment did not (a crash between them).
            (true, false) => vec![comment],
            (false, false) => vec![block, comment],
            // The comment is there and the label is gone: a collaborator asked
            // for a retry. No live card holds the key, since the newest ended.
            // (A plan retry comes with its own slice.) Spec and verify are cut from main.
            (false, true) if matches!(stage, "spec" | "verify") => {
                // A verify retry runs the next round: mark it first, so a failed comment never
                // leaves a live card running a round the loop does not know of.
                let round = round_marker(next_round(&f.markers));
                let mut out = Vec::new();
                if stage == "verify" && !f.markers.contains(&round) {
                    out.push(Action::Comment {
                        marker: round,
                        body: "The verify card starts again on `main`.".into(),
                    });
                }
                out.push(Action::StartCard {
                    issue,
                    stage,
                    fetch: "main".into(),
                    base: "origin/main".into(),
                });
                out
            }
            (false, true) => Vec::new(),
        };
    }
    Vec::new()
}

/// The comment text for a marker: the marker on its first line, in an HTML
/// comment GitHub does not show, so the loop can find its own comments again.
pub(crate) fn comment_body(marker: &str, body: &str) -> String {
    format!("<!-- tabsh-factory:{marker} -->\n{body}")
}

/// The markers in comment texts, as [`comment_body`] wrote them.
pub(crate) fn markers_in<'a>(bodies: impl IntoIterator<Item = &'a str>) -> Vec<String> {
    bodies
        .into_iter()
        .filter_map(|b| {
            let first = b.lines().next()?;
            let inner = first
                .strip_prefix("<!-- tabsh-factory:")?
                .strip_suffix(" -->")?;
            Some(inner.to_owned())
        })
        .collect()
}

/// shipit's sentence for a run an orchestrator started.
pub(crate) const ORCHESTRATOR: &str =
    "You were called by an orchestrator: stop at its merge gate, don't merge, don't ask the human.";

fn phase(stage: &str) -> &str {
    match stage {
        "spec" => "spec: write the spec for the issue and stop at its gate, with a draft PR",
        "plan" => {
            "plan: write the plan for the approved spec, push it to the spec PR's branch \
                   (`git push origin HEAD:<that branch>`) and stop at its gate"
        }
        "track" => {
            "track: create one sub-issue of this issue for each slice of the approved plan. \
             End each slice's body with the line `<!-- tabsh-factory:slice -->`, and put each \
             slice it waits on on a line `Blocked by: #<number>`. Then stop"
        }
        "build" => "build: build the slice and stop at its merge gate, with a draft pull request",
        other => other,
    }
}

/// The sentence that tells a card an earlier stage's work was approved.
fn approved(stage: &str) -> &'static str {
    match stage {
        "plan" => "The owner approved the spec.\n",
        "track" => "The owner approved the plan.\n",
        _ => "",
    }
}

/// What a stage's card is told. Only the issue number, the phase and fixed
/// text: never the issue's title or body, which anyone who can file an issue
/// can write.
pub(crate) fn prompt(issue: i64, stage: &str) -> String {
    let command = if stage == "build" {
        "/buildit"
    } else {
        "/shipit"
    };
    let phase = phase(stage);
    let approved = approved(stage);
    format!(
        "{command} #{issue}\n\
         Phase: {phase}\n\
         {approved}{ORCHESTRATOR}\n\
         Labels: {}\n\
         When you open the pull request, run `tabsh pr add <url>` for it.",
        labels().join(", ")
    )
}

/// What a card on `provider` is told: the skill form for Claude Code, else the same
/// facts in plain words (F11.3), ending with how to finish (F11.4).
pub(crate) fn prompt_for(provider: &super::provider::Provider, issue: i64, stage: &str) -> String {
    if provider.is_claude() {
        return prompt(issue, stage);
    }
    let (phase, approved) = (phase(stage), approved(stage));
    format!(
        "Work on issue #{issue} of this repository. Phase: {phase}\n\
         {approved}{ORCHESTRATOR}\n\
         Labels: {}\n\
         Follow `docs/conventions/ai-sdlc.md`.\n\
         When you open the pull request, run `tabsh pr add <url>` for it.\n\
         When your work is done, run `tabsh status completed --note '<one line: what you did>'`.",
        labels().join(", ")
    )
}

/// A card's name on the board of the Factory view: the repo, the issue and the stage.
pub(crate) fn card_name(repo: &str, issue: i64, stage: &str) -> String {
    format!("{repo}#{issue} {stage}")
}

#[cfg(test)]
mod tests {
    use super::*;

    fn roles(r: &[&str]) -> Vec<String> {
        r.iter().map(|r| r.to_string()).collect()
    }
    fn card(stage: &str, status: &str, pr: Option<&str>) -> Card {
        Card {
            id: "c1".into(),
            issue: 7,
            stage: stage.into(),
            status: status.into(),
            archived: false,
            pr: pr.map(String::from),
            ..Default::default()
        }
    }
    const PR: &str = "https://github.com/acme/app/pull/9";
    fn swap() -> Action {
        Action::Labels {
            add: vec!["spec"],
            remove: vec!["request"],
        }
    }
    fn start() -> Action {
        Action::StartCard {
            issue: 7,
            stage: "spec",
            fetch: "main".into(),
            base: "origin/main".into(),
        }
    }

    // F2.1 (R2): a writer's request starts one spec card from origin/main,
    // then swaps the label: the card first, so a crash leaves a card to find.
    #[test]
    fn f2_1_a_writers_request_starts_a_spec_card_then_swaps_the_label() {
        let f = Facts {
            roles: roles(&["request"]),
            request_by_writer: true,
            ..Default::default()
        };
        assert_eq!(decide(7, &f), [start(), swap()]);
    }

    #[test]
    fn f2_1_a_request_by_someone_who_cannot_write_does_nothing() {
        let f = Facts {
            roles: roles(&["request"]),
            request_by_writer: false,
            ..Default::default()
        };
        assert_eq!(decide(7, &f), []);
    }

    #[test]
    fn f2_1_a_request_on_an_issue_already_in_a_stage_starts_nothing() {
        for other in ["spec", "plan", "building", "verifying"] {
            let f = Facts {
                roles: roles(&["request", other]),
                request_by_writer: true,
                ..Default::default()
            };
            let got = decide(7, &f);
            assert!(
                matches!(got.as_slice(), [Action::Comment { marker, .. }] if marker == "conflict"),
                "{other}: only R1's comment: {got:?}"
            );
        }
        let f = Facts {
            roles: roles(&["request", "blocked"]),
            request_by_writer: true,
            ..Default::default()
        };
        assert_eq!(decide(7, &f), []);
    }

    // F2.4: a card that holds the key is never started twice.
    #[test]
    fn f2_4_a_card_that_holds_the_key_gets_no_second_card_only_the_swap() {
        for status in ["in_progress", "needs_input", "completed", "backlog"] {
            let f = Facts {
                roles: roles(&["request"]),
                cards: vec![card("spec", status, None)],
                request_by_writer: true,
                ..Default::default()
            };
            assert_eq!(decide(7, &f), [swap()], "{status}");
        }
    }

    #[test]
    fn f2_4_once_the_label_is_swapped_a_live_card_means_nothing_to_do() {
        let f = Facts {
            roles: roles(&["spec"]),
            cards: vec![card("spec", "in_progress", None)],
            ..Default::default()
        };
        assert_eq!(decide(7, &f), []);
    }

    // F2.3 (R3): a Completed spec card with its PR opens the gate.
    #[test]
    fn f2_3_a_finished_spec_card_with_a_pr_opens_the_gate_with_a_marker() {
        let f = Facts {
            roles: roles(&["spec"]),
            cards: vec![card("spec", "completed", Some(PR))],
            pr_head: Some("abc123".into()),
            ..Default::default()
        };
        let got = decide(7, &f);
        assert_eq!(got.len(), 2, "{got:?}");
        match &got[0] {
            Action::Comment { marker, body } => {
                assert_eq!(marker, "awaiting sha=abc123");
                assert!(body.contains(PR), "{body}");
            }
            other => panic!("first write is the comment, got {other:?}"),
        }
        assert_eq!(
            got[1],
            Action::Labels {
                add: vec!["awaiting-approval"],
                remove: vec![]
            }
        );
    }

    #[test]
    fn f2_3_a_comment_already_posted_for_that_head_is_not_posted_again() {
        let f = Facts {
            roles: roles(&["spec"]),
            cards: vec![card("spec", "completed", Some(PR))],
            pr_head: Some("abc123".into()),
            markers: vec!["awaiting sha=abc123".into()],
            ..Default::default()
        };
        assert_eq!(
            decide(7, &f),
            [Action::Labels {
                add: vec!["awaiting-approval"],
                remove: vec![]
            }]
        );
    }

    #[test]
    fn f2_3_no_gate_until_the_card_is_completed_and_holds_a_pr() {
        let base = Facts {
            roles: roles(&["spec"]),
            pr_head: Some("abc123".into()),
            ..Default::default()
        };
        for cards in [vec![card("spec", "in_progress", Some(PR))], vec![]] {
            let f = Facts {
                cards,
                ..base.clone()
            };
            assert_eq!(decide(7, &f), []);
        }
        let gated = Facts {
            roles: roles(&["spec", "awaiting-approval"]),
            cards: vec![card("spec", "completed", Some(PR))],
            ..base
        };
        assert_eq!(decide(7, &gated), [], "already at the gate");
    }

    #[test]
    fn f2_3_an_archived_card_does_not_open_the_gate() {
        let mut archived = card("spec", "completed", Some(PR));
        archived.archived = true;
        let f = Facts {
            roles: roles(&["spec"]),
            cards: vec![archived],
            pr_head: Some("abc123".into()),
            ..Default::default()
        };
        let got = decide(7, &f);
        assert!(
            !got.iter().any(
                |a| matches!(a, Action::Labels { add, .. } if add.contains(&"awaiting-approval"))
            ),
            "{got:?}"
        );
        assert_eq!(
            got.first(),
            Some(&blocked_labels()),
            "F5.2: it is blocked instead"
        );
    }

    #[test]
    fn f2_3_only_the_newest_spec_card_counts() {
        let f = Facts {
            roles: roles(&["spec"]),
            cards: vec![
                card("spec", "completed", Some(PR)),
                card("spec", "in_progress", None),
            ],
            pr_head: Some("abc123".into()),
            ..Default::default()
        };
        assert_eq!(decide(7, &f), []);
    }

    // The gate at `spec` with an approval on it, as the loop looked it up.
    fn gated(approved_by_writer: bool, head: &str) -> Facts {
        Facts {
            roles: roles(&["spec", "awaiting-approval", "approved"]),
            cards: vec![card("spec", "completed", Some(PR))],
            approved_by_writer,
            pr_head: Some(head.into()),
            pr_branch: Some("docs/issue-7-spec".into()),
            markers: vec!["awaiting sha=abc123".into()],
            ..Default::default()
        }
    }
    fn remove_approved() -> Action {
        Action::Labels {
            add: vec![],
            remove: vec!["approved"],
        }
    }

    // F3.1 (R5): a writer's approval of the head they saw starts the plan card
    // on the spec's branch, then swaps the labels.
    #[test]
    fn f3_1_a_writers_approval_of_an_unchanged_head_starts_the_plan_card_then_swaps() {
        assert_eq!(
            decide(7, &gated(true, "abc123")),
            [
                Action::StartCard {
                    issue: 7,
                    stage: "plan",
                    fetch: "docs/issue-7-spec".into(),
                    base: "origin/docs/issue-7-spec".into(),
                },
                Action::Labels {
                    add: vec!["plan"],
                    remove: vec!["spec", "awaiting-approval", "approved"],
                },
            ]
        );
    }

    #[test]
    fn f3_1_the_plan_card_is_told_the_owner_approved_the_spec() {
        assert!(prompt(7, "plan").contains("\nThe owner approved the spec.\n"));
        assert!(!prompt(7, "spec").contains("The owner approved"));
    }

    // R5's crash case: the card exists but the swap did not happen. The card's
    // own pushes moved the head, which must not read as a changed spec.
    #[test]
    fn f3_1_a_plan_card_in_any_status_means_only_the_swap_is_left() {
        for status in ["in_progress", "needs_input", "completed", "backlog"] {
            let mut f = gated(true, "moved-by-the-plan-card");
            f.cards.push(card("plan", status, None));
            assert_eq!(
                decide(7, &f),
                [Action::Labels {
                    add: vec!["plan"],
                    remove: vec!["spec", "awaiting-approval", "approved"],
                }],
                "{status}"
            );
        }
    }

    // F3.3: a non-writer's label is removed, with one comment.
    #[test]
    fn f3_3_an_approval_by_a_non_writer_is_removed_with_one_comment() {
        let got = decide(7, &gated(false, "abc123"));
        assert_eq!(got.len(), 2, "{got:?}");
        assert!(
            matches!(&got[0], Action::Comment { marker, .. } if marker == "untrusted-approval")
        );
        assert_eq!(got[1], remove_approved());
        let mut again = gated(false, "abc123");
        again.markers.push("untrusted-approval".into());
        assert_eq!(
            decide(7, &again),
            [remove_approved()],
            "the comment is posted once"
        );
    }

    // F3.5 (R8): the head moved after the marker: the approval does not count.
    #[test]
    fn f3_5_a_head_that_moved_since_the_marker_voids_the_approval_and_posts_a_new_marker() {
        let got = decide(7, &gated(true, "def456"));
        assert_eq!(got.len(), 2, "{got:?}");
        // Removal first: a crash between the two must not leave the old
        // approval standing on a marker for content the writer never saw.
        assert_eq!(got[0], remove_approved());
        assert!(
            matches!(&got[1], Action::Comment { marker, body }
            if marker == "awaiting sha=def456" && body.contains(PR)),
            "{got:?}"
        );
    }

    // A head that returns to an earlier marked sha still needs a marker as the
    // latest, or the writer's approval is refused for ever.
    #[test]
    fn f3_5_a_head_that_returns_to_an_older_marked_sha_gets_a_fresh_marker() {
        let mut f = gated(true, "abc123");
        f.markers = vec!["awaiting sha=abc123".into(), "awaiting sha=def456".into()];
        let got = decide(7, &f);
        assert_eq!(got.len(), 2, "{got:?}");
        assert!(
            matches!(&got[1], Action::Comment { marker, .. } if marker == "awaiting sha=abc123"),
            "{got:?}"
        );
    }

    #[test]
    fn f3_5_the_latest_marker_is_the_one_an_approval_is_checked_against() {
        let mut f = gated(true, "def456");
        f.markers.push("awaiting sha=def456".into());
        assert_eq!(
            decide(7, &f).len(),
            2,
            "head matches the newest marker: R5 runs"
        );
    }

    // F3a.3 (R9): `approved` without a gate is not a stored approval.
    #[test]
    fn f3a_3_an_approval_added_before_the_gate_is_removed_and_does_nothing_else() {
        for stage in ["spec", "plan"] {
            let f = Facts {
                roles: roles(&[stage, "approved"]),
                cards: vec![card(stage, "completed", Some(PR))],
                pr_head: Some("abc123".into()),
                ..Default::default()
            };
            assert_eq!(decide(7, &f), [remove_approved()], "{stage}");
        }
    }

    // F3a.1 / F3a.2: the plan's gate is its own: its own marker, its own head
    // check, and an approval of the spec never carries over to it.
    #[test]
    fn f3a_2_the_plan_gate_has_its_own_marker_and_never_starts_a_slice_card() {
        let mut f = Facts {
            roles: roles(&["plan"]),
            cards: vec![
                card("spec", "completed", Some(PR)),
                card("plan", "completed", Some(PR)),
            ],
            pr_head: Some("abc123".into()),
            markers: vec!["awaiting sha=abc123".into()],
            ..Default::default()
        };
        let got = decide(7, &f);
        assert!(
            matches!(&got[0], Action::Comment { marker, .. } if marker == "awaiting plan sha=abc123"),
            "{got:?}"
        );
        assert!(!got.iter().any(|a| matches!(a, Action::StartCard { .. })));
        // The spec's marker does not stand in for the plan's: a head that
        // matches only the spec marker is a moved head at the plan gate.
        f.roles = roles(&["plan", "awaiting-approval", "approved"]);
        f.approved_by_writer = true;
        let got = decide(7, &f);
        assert_eq!(got.len(), 2, "{got:?}");
        assert_eq!(got[0], remove_approved());
        assert!(
            matches!(&got[1], Action::Comment { marker, .. } if marker == "awaiting plan sha=abc123"),
            "{got:?}"
        );
    }

    // The plan gate with an approval on it, as the loop looked it up.
    fn plan_gated(approved_by_writer: bool, head: &str) -> Facts {
        Facts {
            roles: roles(&["plan", "awaiting-approval", "approved"]),
            cards: vec![
                card("spec", "completed", Some(PR)),
                card("plan", "completed", Some(PR)),
            ],
            approved_by_writer,
            pr_head: Some(head.into()),
            pr_branch: Some("docs/issue-7-spec".into()),
            markers: vec!["awaiting plan sha=abc123".into()],
            ..Default::default()
        }
    }
    fn building_swap() -> Action {
        Action::Labels {
            add: vec!["building"],
            remove: vec!["plan", "awaiting-approval", "approved"],
        }
    }

    // F3.2 (R6): a writer's approval of the plan they saw starts the track card
    // on the spec's branch, then swaps plan for building. (This replaces slice 5's
    // test that an approved plan gate starts nothing: slice 7 is where it starts one.)
    #[test]
    fn f3_2_a_writers_approval_of_the_plan_starts_the_track_card_then_swaps_to_building() {
        assert_eq!(
            decide(7, &plan_gated(true, "abc123")),
            [
                Action::StartCard {
                    issue: 7,
                    stage: "track",
                    fetch: "docs/issue-7-spec".into(),
                    base: "origin/docs/issue-7-spec".into(),
                },
                building_swap(),
            ]
        );
    }

    #[test]
    fn f3_2_a_track_card_in_any_status_means_only_the_swap_is_left() {
        for status in ["in_progress", "needs_input", "completed", "backlog"] {
            let mut f = plan_gated(true, "moved-by-the-track-card");
            f.cards.push(card("track", status, None));
            assert_eq!(decide(7, &f), [building_swap()], "{status}");
        }
    }

    #[test]
    fn f3_2_a_plan_approval_by_a_non_writer_or_of_a_moved_head_starts_no_card() {
        let got = decide(7, &plan_gated(false, "abc123"));
        assert!(
            matches!(&got[0], Action::Comment { marker, .. } if marker == "untrusted-approval")
        );
        assert_eq!(got[1..], [remove_approved()]);
        let got = decide(7, &plan_gated(true, "def456"));
        assert_eq!(got.len(), 2, "{got:?}");
        assert_eq!(got[0], remove_approved());
        assert!(
            matches!(&got[1], Action::Comment { marker, .. } if marker == "awaiting plan sha=def456")
        );
    }

    #[test]
    fn f3_2_the_track_card_is_told_the_owner_approved_the_plan_and_what_to_write() {
        let p = prompt(7, "track");
        assert!(p.starts_with("/shipit #7\n"), "{p}");
        assert!(p.contains("\nThe owner approved the plan.\n"), "{p}");
        assert!(
            p.contains(SLICE_MARKER) && p.contains("Blocked by: #"),
            "{p}"
        );
        assert!(p.contains(ORCHESTRATOR));
        assert!(!prompt(7, "plan").contains("approved the plan"));
    }

    // F4.1: a build card runs /buildit on the slice.
    #[test]
    fn f4_1_the_build_card_runs_buildit_with_the_orchestrator_sentence() {
        let p = prompt(12, "build");
        assert!(p.starts_with("/buildit #12\n"), "{p}");
        assert!(p.contains(ORCHESTRATOR));
        assert!(p.contains("tabsh pr add <url>"));
    }

    // F2.2: what the card is told.
    #[test]
    fn f2_2_the_prompt_is_the_number_the_phase_the_sentence_the_labels_and_the_pr_step() {
        let p = prompt(7, "spec");
        let labels = labels().join(", ");
        assert_eq!(
            p,
            format!(
                "/shipit #7
Phase: spec: write the spec for the issue and stop at its gate, \
                 with a draft PR\n{ORCHESTRATOR}\nLabels: {labels}\n\
                 When you open the pull request, run `tabsh pr add <url>` for it."
            )
        );
        assert!(p.contains("You were called by an orchestrator: stop at its merge gate, don't merge, don't ask the human."));
        assert!(p.contains("tabsh:factory:request") && p.contains("tabsh:factory:blocked"));
        assert!(!p.contains("question"), "no question label: {p}");
    }

    fn provider(name: &str) -> super::super::provider::Provider {
        super::super::provider::Provider {
            name: name.into(),
            command: format!("{} {{prompt}}", name.to_lowercase()),
            resume: "r {session}".into(),
        }
    }

    // F11.3: Claude Code keeps the skill form, exactly.
    #[test]
    fn f11_3_claude_code_gets_the_skill_prompt_unchanged() {
        assert_eq!(
            prompt_for(&provider("Claude"), 7, "spec"),
            prompt(7, "spec")
        );
    }

    // F11.3: any other provider gets the facts in plain words: no slash command, no issue text.
    #[test]
    fn f11_3_another_provider_gets_plain_words_without_a_slash_command() {
        let p = prompt_for(&provider("Codex"), 7, "spec");
        assert!(
            p.contains("#7") && p.contains("write the spec for the issue"),
            "{p}"
        );
        assert!(
            p.contains(ORCHESTRATOR) && p.contains("tabsh:factory:blocked"),
            "{p}"
        );
        assert!(p.contains("Follow `docs/conventions/ai-sdlc.md`"), "{p}");
        assert!(p.contains("tabsh pr add <url>"), "{p}");
        assert!(!p.contains("/shipit") && !p.contains("/buildit"), "{p}");
        assert!(p.lines().all(|l| !l.starts_with('/')), "{p}");
        assert!(!prompt(7, "spec").contains("ai-sdlc.md"));
    }

    // F11.4: only the other providers are told how to finish, and it is the last thing said.
    #[test]
    fn f11_4_only_a_non_claude_prompt_ends_with_the_completed_instruction() {
        let p = prompt_for(&provider("Codex"), 7, "spec");
        let last = p.lines().last().unwrap();
        assert!(last.contains("tabsh status completed --note"), "{p}");
        assert!(!prompt(7, "spec").contains("tabsh status"));
    }

    // F1.1 / F1.3: the ten names, and which are missing.
    #[test]
    fn f1_3_there_are_ten_labels_and_only_the_missing_ones_are_named() {
        let all = labels();
        assert_eq!(all.len(), 10);
        assert!(all.iter().all(|l| l.starts_with("tabsh:factory:")));
        let have = vec![label("request"), "bug".to_owned(), label("blocked")];
        let miss = missing(&have, &all);
        let want: Vec<String> = all
            .iter()
            .filter(|l| **l != label("request") && **l != label("blocked"))
            .cloned()
            .collect();
        assert_eq!(miss, want);
        assert!(missing(&all, &all).is_empty());
        assert_eq!(role_of("tabsh:factory:ready"), Some("ready"));
        assert_eq!(role_of("tabsh:factory:nope"), None);
        assert_eq!(role_of("ready"), None);
    }

    #[test]
    fn a_marker_comment_is_found_again_and_a_plain_one_is_not() {
        let text = comment_body("awaiting sha=abc", "The spec is ready.");
        assert_eq!(
            markers_in(["hello", text.as_str(), "<!-- other:x -->"]),
            ["awaiting sha=abc"]
        );
    }

    // Trust: "added by" is the latest labeled event for that label.
    #[test]
    fn the_latest_labeler_of_a_label_is_the_actor_of_its_last_labeled_event() {
        let events = serde_json::json!([
            {"event": "labeled", "label": {"name": "tabsh:factory:request"}, "actor": {"login": "old"}},
            {"event": "unlabeled", "label": {"name": "tabsh:factory:request"}, "actor": {"login": "x"}},
            {"event": "labeled", "label": {"name": "bug"}, "actor": {"login": "other"}},
            {"event": "labeled", "label": {"name": "tabsh:factory:request"}, "actor": {"login": "owner"}},
        ]);
        assert_eq!(
            latest_labeler(&events, "tabsh:factory:request").as_deref(),
            Some("owner")
        );
        assert_eq!(latest_labeler(&events, "tabsh:factory:approved"), None);
        assert_eq!(latest_labeler(&serde_json::json!({}), "x"), None);
        assert!(can_write("write") && can_write("admin"));
        assert!(!can_write("read") && !can_write("triage") && !can_write(""));
    }

    // ---- slices: R7, S1 to S3 ----

    fn slice(n: i64, role: Option<&str>) -> SliceFact {
        SliceFact {
            number: n,
            title: format!("Slice {n}"),
            open: true,
            roles: role.map(|r| r.to_string()).into_iter().collect(),
            ..Default::default()
        }
    }
    fn build_card(n: i64, status: &str, pr: Option<&str>) -> Card {
        Card {
            issue: n,
            stage: "build".into(),
            status: status.into(),
            archived: false,
            pr: pr.map(String::from),
            ..Default::default()
        }
    }
    fn building(slices: Vec<SliceFact>, free: u32) -> Facts {
        Facts {
            roles: roles(&["building"]),
            cards: vec![card("track", "in_progress", None)],
            slices,
            free_slots: free,
            ..Default::default()
        }
    }
    fn start_build(n: i64) -> Action {
        Action::StartCard {
            issue: n,
            stage: "build",
            fetch: "main".into(),
            base: "origin/main".into(),
        }
    }
    fn slice_labels(n: i64, add: &[&'static str], remove: &[&'static str]) -> Action {
        Action::SliceLabels {
            slice: n,
            add: add.to_vec(),
            remove: remove.to_vec(),
        }
    }

    // Sub-issue and `Blocked by:` parsing.
    #[test]
    fn a_slice_body_must_end_with_the_marker() {
        assert!(is_slice_body(&format!("Do it.\n\n{SLICE_MARKER}")));
        assert!(is_slice_body(&format!("Do it.\n{SLICE_MARKER}\n\n")));
        assert!(!is_slice_body("Do it."));
        assert!(!is_slice_body(&format!("{SLICE_MARKER}\nthen more text")));
        assert!(!is_slice_body(""));
    }

    #[test]
    fn blocked_by_lines_name_the_issues_a_slice_waits_on() {
        let body =
            format!("Why.\n\nBlocked by: #3, #12\nblocked by: #5\nSee #99 too.\n{SLICE_MARKER}");
        assert_eq!(blocked_by(&body), [3, 12, 5]);
        assert_eq!(
            blocked_by("No deps. Blocked by nothing."),
            Vec::<i64>::new()
        );
        assert_eq!(blocked_by("Blocked by: #3, #3"), [3]);
    }

    // F4.4: no label and no card while a `Blocked by:` issue is open; `ready` once they close.
    #[test]
    fn f4_4_a_slice_with_open_blockers_gets_no_label_and_no_card() {
        let mut s = slice(8, None);
        s.open_blockers = vec![5];
        assert_eq!(decide(7, &building(vec![s], 3)), []);
        let mut ready = slice(8, Some("ready"));
        ready.open_blockers = vec![5];
        assert_eq!(decide(7, &building(vec![ready], 3)), []);
    }

    #[test]
    fn f4_4_once_the_blockers_close_the_slice_is_labelled_ready() {
        assert_eq!(
            decide(7, &building(vec![slice(8, None)], 0)),
            [slice_labels(8, &["ready"], &[])]
        );
    }

    // F4.1 / S1: ready slices start build cards from origin/main, oldest first, while a slot is free.
    #[test]
    fn f4_1_ready_slices_get_a_build_card_oldest_first_up_to_the_free_slots() {
        let slices = vec![
            slice(11, Some("ready")),
            slice(9, Some("ready")),
            slice(10, Some("ready")),
        ];
        assert_eq!(
            decide(7, &building(slices, 2)),
            [
                start_build(9),
                slice_labels(9, &["building"], &["ready"]),
                start_build(10),
                slice_labels(10, &["building"], &["ready"]),
            ]
        );
    }

    #[test]
    fn f4_1_no_free_slot_starts_no_card() {
        assert_eq!(decide(7, &building(vec![slice(9, Some("ready"))], 0)), []);
    }

    #[test]
    fn f4_1_an_unlabelled_unblocked_slice_is_made_ready_then_built_in_the_same_poll() {
        assert_eq!(
            decide(7, &building(vec![slice(9, None)], 1)),
            [
                slice_labels(9, &["ready"], &[]),
                start_build(9),
                slice_labels(9, &["building"], &["ready"]),
            ]
        );
    }

    // S1's crash case: a card exists for the slice, so never a second one; only the label.
    #[test]
    fn f4_1_a_slice_that_already_has_a_build_card_gets_only_the_label() {
        for status in ["in_progress", "needs_input", "completed", "backlog"] {
            let mut s = slice(9, Some("ready"));
            s.cards = vec![build_card(9, status, None)];
            assert_eq!(
                decide(7, &building(vec![s], 3)),
                [slice_labels(9, &["building"], &["ready"])],
                "{status}"
            );
        }
    }

    // F4.1: the limit counts live build cards, a card in Needs input too; a Completed or archived one frees its slot.
    #[test]
    fn f4_1_the_limit_counts_live_build_cards_including_needs_input() {
        let mut archived = build_card(4, "in_progress", None);
        archived.archived = true;
        let cards = vec![
            build_card(1, "in_progress", None),
            build_card(2, "needs_input", None),
            build_card(3, "completed", None),
            archived,
            card("spec", "in_progress", None),
            Card {
                issue: 5,
                ..build_card(5, "backlog", None)
            },
        ];
        assert_eq!(live_builds(&cards), 3);
    }

    // F4.2 / S2: a build card holding a PR moves its slice to in-review.
    #[test]
    fn f4_2_a_building_slice_whose_card_holds_a_pr_becomes_in_review() {
        let mut s = slice(9, Some("building"));
        s.cards = vec![build_card(9, "in_progress", Some(PR))];
        assert_eq!(
            decide(7, &building(vec![s], 3)),
            [slice_labels(9, &["in-review"], &["building"])]
        );
        let mut no_pr = slice(9, Some("building"));
        no_pr.cards = vec![build_card(9, "in_progress", None)];
        assert_eq!(decide(7, &building(vec![no_pr], 3)), []);
    }

    // S3: the slice's PR merged: close the slice.
    #[test]
    fn f4_3_a_slice_whose_pr_merged_is_closed() {
        let mut s = slice(9, Some("in-review"));
        s.cards = vec![build_card(9, "completed", Some(PR))];
        assert!(wants_merge_check(&s));
        s.pr_merged = true;
        assert_eq!(
            decide(7, &building(vec![s], 3)),
            [Action::CloseSlice { slice: 9 }]
        );
    }

    #[test]
    fn f4_3_only_a_slice_with_a_build_pr_needs_the_merge_lookup() {
        assert!(!wants_merge_check(&slice(9, Some("ready"))));
        let mut done = slice(9, Some("in-review"));
        done.cards = vec![build_card(9, "completed", Some(PR))];
        done.open = false;
        assert!(!wants_merge_check(&done));
    }

    // F3.6: a `building` issue with zero slices stays `building` while its tracking card is live.
    #[test]
    fn f3_6_a_building_issue_with_no_slices_and_a_live_track_card_does_not_move() {
        for status in ["in_progress", "needs_input"] {
            let f = Facts {
                roles: roles(&["building"]),
                cards: vec![card("track", status, None)],
                free_slots: 3,
                ..Default::default()
            };
            assert_eq!(decide(7, &f), [], "{status}");
        }
    }

    #[test]
    fn a_blocked_building_issue_runs_no_slice_rule() {
        let mut f = building(vec![slice(9, Some("ready"))], 3);
        f.roles = roles(&["building", "blocked"]);
        assert_eq!(decide(7, &f), []);
    }

    // F6.2: slice states, as the counts name them.
    #[test]
    fn f6_2_a_slice_is_in_one_state_by_its_label_and_blockers() {
        let mut closed = slice(1, Some("in-review"));
        closed.open = false;
        let mut waiting = slice(2, None);
        waiting.open_blockers = vec![1];
        let states: Vec<&str> = [
            closed,
            slice(3, Some("in-review")),
            slice(4, Some("building")),
            slice(5, Some("ready")),
            waiting,
            slice(7, Some("blocked")),
        ]
        .iter()
        .map(slice_state)
        .collect();
        assert_eq!(
            states,
            [
                "merged",
                "in_review",
                "building",
                "ready",
                "waiting",
                "blocked"
            ]
        );
        assert_eq!(
            slice_state(&slice(8, None)),
            "ready",
            "about to be labelled"
        );
    }

    #[test]
    fn f6_2_a_slice_shows_the_pr_of_its_newest_live_build_card() {
        let mut s = slice(9, Some("in-review"));
        let mut old = build_card(9, "in_progress", Some("https://github.com/acme/app/pull/1"));
        old.archived = true;
        s.cards = vec![old, build_card(9, "in_progress", Some(PR))];
        assert_eq!(slice_pr(&s).as_deref(), Some(PR));
        assert_eq!(slice_pr(&slice(9, None)), None);
    }

    #[test]
    fn a_repo_pr_url_is_exactly_this_repos_github_pull_url() {
        let ok = |u: &str| is_repo_pr(u, "acme/app");
        assert!(ok("https://github.com/acme/app/pull/9"));
        assert!(ok("https://github.com/Acme/App/pull/9"));
        for bad in [
            "https://evil.example/x/acme/app/pull/1",
            "https://github.com/evil/y?/acme/app/pull/1",
            "https://github.com/acme/app/pull/9/files",
            "https://github.com/acme/app/pull/",
            "https://github.com/acme/app2/pull/9",
            "http://github.com/acme/app/pull/9",
            "",
        ] {
            assert!(!ok(bad), "{bad}");
        }
    }

    #[test]
    fn blocked_by_names_at_most_twenty_issues() {
        let many: String = (1..=50).map(|n| format!("#{n} ")).collect();
        assert_eq!(
            blocked_by(&format!("Blocked by: {many}")).len(),
            MAX_BLOCKERS
        );
    }

    #[test]
    fn blocked_by_reads_the_forms_a_writer_is_likely_to_use() {
        for line in [
            "- Blocked by: #3",
            "* **Blocked by:** #3",
            "> _Blocked by_: #3",
            "**Blocked by: #3**",
            "BLOCKED BY: #3",
        ] {
            assert_eq!(blocked_by(line), [3], "{line}");
        }
    }

    // The view counts what the loop does: a ready slice with open blockers is waiting.
    #[test]
    fn f6_2_a_ready_slice_with_open_blockers_counts_as_waiting() {
        let mut s = slice(9, Some("ready"));
        s.open_blockers = vec![4];
        assert_eq!(slice_state(&s), "waiting");
        let mut building = slice(9, Some("building"));
        building.open_blockers = vec![4];
        assert_eq!(slice_state(&building), "building");
    }

    // S3 first: a merged PR closes a slice even when it was labelled blocked.
    #[test]
    fn f4_3_a_merged_slice_is_closed_even_if_labelled_blocked() {
        let mut s = slice(9, Some("blocked"));
        s.cards = vec![build_card(9, "completed", Some(PR))];
        s.pr_merged = true;
        assert_eq!(
            decide(7, &building(vec![s], 3)),
            [Action::CloseSlice { slice: 9 }]
        );
    }

    fn dead_spec(status: &str, archived: bool, pr: Option<&str>) -> Card {
        let mut c = card("spec", status, pr);
        c.archived = archived;
        c
    }
    fn block_marker(stage: &str, n: usize) -> String {
        format!("blocked-{stage} cards={n}")
    }
    fn blocked_labels() -> Action {
        Action::Labels {
            add: vec!["blocked"],
            remove: vec![],
        }
    }

    // F5.2 / R4 (and F2.5: a run that ends BLOCKED completes with no PR): one comment, then `blocked`.
    #[test]
    fn f5_2_r4_a_finished_spec_card_with_no_pr_blocks_the_issue_with_one_comment() {
        let f = Facts {
            roles: roles(&["spec"]),
            cards: vec![card("spec", "completed", None)],
            ..Default::default()
        };
        let got = decide(7, &f);
        assert_eq!(got.len(), 2, "{got:?}");
        assert_eq!(got[0], blocked_labels());
        match &got[1] {
            Action::Comment { marker, body } => {
                assert_eq!(marker, &block_marker("spec", 1));
                assert!(body.contains("c1"), "links the card: {body}");
                assert!(
                    body.contains("tabsh:factory:blocked"),
                    "says how to retry: {body}"
                );
            }
            other => panic!("second write is the comment, got {other:?}"),
        }
    }

    #[test]
    fn f2_5_a_plan_card_that_ends_blocked_blocks_the_issue_the_same_way() {
        let mut plan = card("plan", "completed", None);
        plan.id = "p1".into();
        let f = Facts {
            roles: roles(&["plan"]),
            cards: vec![plan],
            ..Default::default()
        };
        let got = decide(7, &f);
        assert_eq!(got[0], blocked_labels());
        assert!(
            matches!(&got[1], Action::Comment { marker, .. } if marker == &block_marker("plan", 1))
        );
    }

    #[test]
    fn f5_2_an_archived_card_blocks_the_issue_too() {
        for status in ["completed", "in_progress", "needs_input", "backlog"] {
            let f = Facts {
                roles: roles(&["spec"]),
                cards: vec![dead_spec(status, true, None)],
                ..Default::default()
            };
            assert_eq!(decide(7, &f).first(), Some(&blocked_labels()), "{status}");
        }
    }

    // F5.2: a card that is working, waiting on the developer, or done with its PR never blocks.
    #[test]
    fn f5_1_a_live_card_never_blocks_the_issue() {
        for status in ["in_progress", "needs_input", "backlog"] {
            let f = Facts {
                roles: roles(&["spec"]),
                cards: vec![card("spec", status, None)],
                ..Default::default()
            };
            assert_eq!(decide(7, &f), [], "{status}");
        }
    }

    // F5.2: blocked once means blocked until a collaborator removes the label.
    #[test]
    fn f5_2_a_blocked_issue_gets_nothing_new_started_or_posted_again() {
        let f = Facts {
            roles: roles(&["spec", "blocked"]),
            cards: vec![card("spec", "completed", None)],
            markers: vec![block_marker("spec", 1)],
            ..Default::default()
        };
        assert_eq!(decide(7, &f), []);
        let req = Facts {
            roles: roles(&["request", "blocked"]),
            request_by_writer: true,
            ..Default::default()
        };
        assert_eq!(decide(7, &req), []);
    }

    // F5.2: a crash between the label and the comment leaves the comment to post, once.
    #[test]
    fn f5_2_a_blocked_issue_missing_its_comment_gets_just_the_comment() {
        let f = Facts {
            roles: roles(&["spec", "blocked"]),
            cards: vec![card("spec", "completed", None)],
            ..Default::default()
        };
        let got = decide(7, &f);
        assert_eq!(got.len(), 1, "{got:?}");
        assert!(
            matches!(&got[0], Action::Comment { marker, .. } if marker == &block_marker("spec", 1))
        );
    }

    // F5.2: once `blocked` is removed, a new card starts, since no live card holds the key.
    #[test]
    fn f5_2_after_blocked_is_removed_a_new_spec_card_starts_from_origin_main() {
        let f = Facts {
            roles: roles(&["spec"]),
            cards: vec![card("spec", "completed", None)],
            markers: vec![block_marker("spec", 1)],
            ..Default::default()
        };
        assert_eq!(decide(7, &f), [start()]);
    }

    // F5.2: the retry's card, ended without a result, blocks again, with a comment of its own.
    #[test]
    fn f5_2_a_retry_that_also_ends_without_a_result_blocks_again() {
        let f = Facts {
            roles: roles(&["spec"]),
            cards: vec![
                dead_spec("completed", true, None),
                card("spec", "completed", None),
            ],
            markers: vec![block_marker("spec", 1)],
            ..Default::default()
        };
        let got = decide(7, &f);
        assert_eq!(got[0], blocked_labels());
        assert!(
            matches!(&got[1], Action::Comment { marker, .. } if marker == &block_marker("spec", 2))
        );
    }

    // R11: a finished verify card with no report comment blocks, as R4 does.
    #[test]
    fn r11_a_finished_verify_card_with_no_report_blocks_the_issue() {
        let mut verify = card("verify", "completed", None);
        verify.id = "v1".into();
        let f = Facts {
            roles: roles(&["verifying"]),
            cards: vec![verify.clone()],
            ..Default::default()
        };
        let got = decide(7, &f);
        assert_eq!(got[0], blocked_labels());
        assert!(
            matches!(&got[1], Action::Comment { marker, .. } if marker == &block_marker("verify", 1))
        );
        let reported = Facts {
            markers: vec!["verify-report abc round=1".into()],
            ..f.clone()
        };
        assert_eq!(decide(7, &reported), [], "a report is R10's, not a block");
        let gated = Facts {
            roles: roles(&["verifying", "awaiting-approval"]),
            ..f
        };
        assert_eq!(decide(7, &gated), []);
    }

    // R1: two stage labels, or a request on an issue already in a stage, is a conflict: one comment, no writes else.
    #[test]
    fn r1_two_stage_labels_do_nothing_but_comment_once() {
        for pair in [
            ["spec", "plan"],
            ["plan", "building"],
            ["spec", "verifying"],
        ] {
            let f = Facts {
                roles: roles(&pair),
                cards: vec![card("spec", "completed", None)],
                ..Default::default()
            };
            let got = decide(7, &f);
            assert_eq!(got.len(), 1, "{pair:?}: {got:?}");
            assert!(
                matches!(&got[0], Action::Comment { marker, .. } if marker == "conflict"),
                "{got:?}"
            );
            let again = Facts {
                markers: vec!["conflict".into()],
                ..f
            };
            assert_eq!(decide(7, &again), [], "{pair:?}: once");
        }
    }

    #[test]
    fn r1_a_request_on_an_issue_with_a_stage_label_is_a_conflict_not_a_restart() {
        let f = Facts {
            roles: roles(&["request", "spec"]),
            request_by_writer: true,
            ..Default::default()
        };
        let got = decide(7, &f);
        assert!(
            matches!(got.as_slice(), [Action::Comment { marker, .. }] if marker == "conflict"),
            "{got:?}"
        );
    }

    // The loop reads comments only when one of these rules could act on them.
    #[test]
    fn the_loop_reads_comments_only_where_a_marker_decides_something() {
        let r = |x: &[&str]| roles(x);
        assert!(wants_comments(&r(&["spec", "plan"]), &[]), "R1");
        assert!(wants_comments(&r(&["request", "spec"]), &[]), "R1");
        assert!(
            wants_comments(&r(&["spec"]), &[card("spec", "completed", None)]),
            "R4"
        );
        assert!(
            wants_comments(
                &r(&["spec", "blocked"]),
                &[dead_spec("in_progress", true, None)]
            ),
            "F5.2"
        );
        assert!(
            wants_comments(&r(&["verifying"]), &[card("verify", "completed", None)]),
            "R11"
        );
        assert!(!wants_comments(
            &r(&["spec"]),
            &[card("spec", "in_progress", None)]
        ));
        assert!(!wants_comments(&r(&["request"]), &[]));
        assert!(!wants_comments(&r(&["spec"]), &[]));
    }

    // Slice 8: merged slices are verified and accepted.

    fn merged_slice(n: i64) -> SliceFact {
        SliceFact {
            number: n,
            title: format!("Slice {n}"),
            open: false,
            pr_merged: true,
            ..Default::default()
        }
    }
    fn start_verify() -> Action {
        Action::StartCard {
            issue: 7,
            stage: "verify",
            fetch: "main".into(),
            base: "origin/main".into(),
        }
    }
    fn to_verifying() -> Action {
        Action::Labels {
            add: vec!["verifying"],
            remove: vec!["building"],
        }
    }
    fn all_merged(markers: &[&str]) -> Facts {
        Facts {
            roles: roles(&["building"]),
            cards: vec![card("track", "completed", None)],
            slices: vec![merged_slice(8), merged_slice(9)],
            markers: markers.iter().map(|m| m.to_string()).collect(),
            free_slots: 3,
            ..Default::default()
        }
    }
    fn is_comment(a: &Action, want: &str) -> bool {
        matches!(a, Action::Comment { marker, .. } if marker == want)
    }
    fn report() -> Report {
        Report {
            version: "41@2026-12-12T10:00:00Z".into(),
            url: "https://github.com/acme/app/issues/7#issuecomment-41".into(),
        }
    }
    /// A verifying feature whose round-1 verify card finished with its report.
    fn reported(roles_: &[&str]) -> Facts {
        Facts {
            roles: roles(roles_),
            cards: vec![card("verify", "completed", None)],
            markers: vec![
                "verifying round=1".into(),
                "verify-report abc round=1".into(),
            ],
            report: Some(report()),
            ..Default::default()
        }
    }
    fn at_verify_gate(approved_by_writer: bool) -> Facts {
        let mut f = reported(&["verifying", "awaiting-approval", "approved"]);
        f.markers
            .push(format!("awaiting verify version={}", report().version));
        f.approved_by_writer = approved_by_writer;
        f
    }

    // F4.3 (R7): every slice closed with a merged PR: the verify card starts, then the issue moves to verifying.
    #[test]
    fn f4_3_every_slice_merged_starts_the_verify_card_then_moves_the_issue_to_verifying() {
        let got = decide(7, &all_merged(&[]));
        assert_eq!(got.len(), 3, "{got:?}");
        assert_eq!(got[0], start_verify());
        assert!(is_comment(&got[1], "verifying round=1"), "{got:?}");
        assert_eq!(got[2], to_verifying());
        assert!(!got.contains(&Action::Close), "the issue is not closed");
    }

    #[test]
    fn f4_3_an_open_slice_keeps_the_issue_building() {
        let mut f = all_merged(&[]);
        f.slices[1] = slice(9, Some("in-review"));
        let got = decide(7, &f);
        assert!(!got.contains(&start_verify()), "{got:?}");
        assert!(!got.contains(&to_verifying()), "{got:?}");
    }

    #[test]
    fn f4_3_no_slice_at_all_is_not_every_slice_merged() {
        let mut f = all_merged(&[]);
        f.slices.clear();
        assert_eq!(decide(7, &f), []);
    }

    #[test]
    fn f4_3_a_live_track_card_may_still_add_slices_so_nothing_moves() {
        let mut f = all_merged(&[]);
        f.cards = vec![card("track", "in_progress", None)];
        assert_eq!(decide(7, &f), []);
    }

    // A crash between the writes: the verify card exists and is live, so only the rest is left.
    #[test]
    fn f4_3_a_live_verify_card_gets_no_second_card_only_the_swap() {
        let mut f = all_merged(&["verifying round=1"]);
        f.cards.push(card("verify", "in_progress", None));
        assert_eq!(decide(7, &f), [to_verifying()]);
    }

    #[test]
    fn f4_3_a_slice_closed_without_a_merged_pr_blocks_the_parent_with_a_comment() {
        let mut f = all_merged(&[]);
        f.slices[1].pr_merged = false;
        let got = decide(7, &f);
        assert_eq!(got.len(), 2, "{got:?}");
        assert_eq!(got[0], blocked_labels());
        assert!(is_comment(&got[1], "unmerged #9"), "{got:?}");
        // Held while blocked; the comment once.
        let mut held = f.clone();
        held.roles = roles(&["building", "blocked"]);
        held.markers = vec!["unmerged #9".into()];
        assert_eq!(decide(7, &held), []);
        // The label went on but the comment did not (a crash between them).
        held.markers.clear();
        let got = decide(7, &held);
        assert!(
            matches!(got.as_slice(), [c] if is_comment(c, "unmerged #9")),
            "{got:?}"
        );
        // The developer read it and removed `blocked`: verify without that slice.
        let mut accepted = f;
        accepted.markers = vec!["unmerged #9".into()];
        assert_eq!(decide(7, &accepted).first(), Some(&start_verify()));
    }

    #[test]
    fn f4_3_the_loop_asks_how_closed_slices_closed_only_once_every_slice_is_closed() {
        assert!(wants_closed_check(&[merged_slice(8), merged_slice(9)]));
        assert!(!wants_closed_check(&[
            merged_slice(8),
            slice(9, Some("in-review"))
        ]));
        assert!(!wants_closed_check(&[]));
    }

    // F4a.1: the verify card's prompt: the issue, the required checks with the full end-to-end
    // suite, security-review when the rules ask for it, one report comment; never the issue's text.
    #[test]
    fn f4a_1_the_verify_prompt_names_the_issue_the_checks_and_the_one_report() {
        let claude = super::super::provider::Provider {
            name: "Claude Code".into(),
            command: "claude {prompt}".into(),
            resume: "claude --resume {session}".into(),
        };
        let codex = super::super::provider::Provider {
            name: "Codex".into(),
            command: "codex {prompt}".into(),
            resume: "codex resume {session}".into(),
        };
        for p in [&claude, &codex] {
            let text = verify_prompt(p, 7, 1);
            for want in [
                "#7",
                "Phase: verify",
                "docs/conventions/ai-sdlc.md",
                "required checks",
                "full end-to-end suite",
                "security-review",
                "one comment on this issue",
                "<!-- tabsh-factory:verify-report <commit> round=1 -->",
                "Change no code",
                ORCHESTRATOR,
            ] {
                assert!(text.contains(want), "{}: {want:?} in {text}", p.name);
            }
            assert!(!text.contains("tabsh pr add"), "it opens no PR: {text}");
        }
        assert!(verify_prompt(&claude, 7, 1).starts_with("/shipit #7\n"));
        assert!(verify_prompt(&codex, 7, 1).contains("tabsh status completed"));
    }

    // F4a.2: a failure that is not known-flaky becomes a ready slice; a flaky test is reported, not retried.
    #[test]
    fn f4a_2_the_verify_prompt_turns_each_failure_into_a_ready_slice_and_reports_flaky_tests() {
        let claude = super::super::provider::Provider {
            name: "Claude Code".into(),
            command: "claude {prompt}".into(),
            resume: "claude --resume {session}".into(),
        };
        let text = verify_prompt(&claude, 7, 2);
        for want in [
            "known-flaky",
            "never retried to green",
            "never skipped",
            "one sub-issue of this issue",
            "<!-- tabsh-factory:slice -->",
            "tabsh:factory:ready",
            "round=2",
        ] {
            assert!(text.contains(want), "{want:?} in {text}");
        }
    }

    // F4a.2 (R13, before R12): open regression slices send a verifying feature back to building.
    #[test]
    fn f4a_2_r13_an_open_regression_slice_sends_the_feature_back_to_building() {
        let back = Action::Labels {
            add: vec!["building"],
            remove: vec!["verifying", "awaiting-approval", "approved"],
        };
        let mut f = reported(&["verifying"]);
        f.slices = vec![merged_slice(8), slice(20, Some("ready"))];
        assert_eq!(decide(7, &f), std::slice::from_ref(&back));
        // Even at the gate with a writer's approval: R13 comes before R12, so nothing closes.
        let mut gated = at_verify_gate(true);
        gated.slices = vec![slice(20, Some("ready"))];
        assert_eq!(decide(7, &gated), [back]);
    }

    // F4a.2: the round count comes from the markers: one more than the reports.
    #[test]
    fn f4a_2_the_next_round_is_one_more_than_the_verify_reports() {
        let m = |x: &[&str]| x.iter().map(|s| s.to_string()).collect::<Vec<_>>();
        assert_eq!(next_round(&[]), 1);
        assert_eq!(
            next_round(&m(&["verifying round=1", "verify-report abc round=1"])),
            2
        );
        assert_eq!(
            next_round(&m(&[
                "awaiting sha=1",
                "verify-report abc round=1",
                "verify-report def round=2",
                "verifying round=3"
            ])),
            3
        );
    }

    #[test]
    fn f4a_2_when_the_regression_slices_merge_the_next_round_starts() {
        let f = all_merged(&["verifying round=1", "verify-report abc round=1"]);
        let got = decide(7, &f);
        assert_eq!(got.len(), 3, "{got:?}");
        assert_eq!(got[0], start_verify());
        assert!(is_comment(&got[1], "verifying round=2"), "{got:?}");
        assert_eq!(got[2], to_verifying());
    }

    // An earlier round's report is not this round's: round 2's card ended without one, so R11 blocks.
    #[test]
    fn f4a_2_an_earlier_rounds_report_does_not_open_the_gate() {
        let mut f = reported(&["verifying"]);
        f.markers.push("verifying round=2".into());
        f.cards.push(card("verify", "completed", None));
        f.report = None;
        let got = decide(7, &f);
        assert_eq!(got.first(), Some(&blocked_labels()), "{got:?}");
    }

    // F4a.3 (R10): the round's report opens the verify gate, with a marker naming the report's version.
    #[test]
    fn f4a_3_r10_the_report_opens_the_verify_gate() {
        let marker = format!("awaiting verify version={}", report().version);
        let got = decide(7, &reported(&["verifying"]));
        assert_eq!(got.len(), 2, "{got:?}");
        assert!(is_comment(&got[0], &marker), "{got:?}");
        assert!(
            matches!(&got[0], Action::Comment { body, .. } if body.contains(&report().url)),
            "{got:?}"
        );
        assert_eq!(
            got[1],
            Action::Labels {
                add: vec!["awaiting-approval"],
                remove: vec![]
            }
        );
        // The marker is once per version.
        let mut again = reported(&["verifying"]);
        again.markers.push(marker);
        assert_eq!(decide(7, &again).len(), 1);
    }

    #[test]
    fn f4a_3_a_verify_card_still_working_opens_no_gate() {
        let mut f = reported(&["verifying"]);
        f.cards = vec![card("verify", "in_progress", None)];
        assert_eq!(decide(7, &f), []);
    }

    #[test]
    fn f4a_3_the_report_is_the_current_rounds_comment_with_its_id_and_edit_time() {
        let c = |id: i64, body: &str| Comment {
            id,
            updated_at: format!("2026-12-12T10:00:{id:02}Z"),
            url: format!("https://github.com/acme/app/issues/7#issuecomment-{id}"),
            body: body.into(),
        };
        let comments = [
            c(1, &comment_body("verifying round=1", "Round 1.")),
            c(2, &comment_body("verify-report abc round=1", "Failed.")),
            c(3, &comment_body("verifying round=2", "Round 2.")),
            c(
                4,
                "<!-- tabsh-factory:verify-report def round=2 -->\nGreen.",
            ),
        ];
        assert_eq!(
            report_of(&comments),
            Some(Report {
                version: "4@2026-12-12T10:00:04Z".into(),
                url: "https://github.com/acme/app/issues/7#issuecomment-4".into(),
            })
        );
        assert_eq!(report_of(&comments[..3]), None, "round 2 has no report yet");
    }

    // F4a.4 (R12): a writer's approval of the unchanged report closes the issue; nothing else does.
    #[test]
    fn f4a_4_r12_a_writers_approval_of_the_unchanged_report_closes_the_issue() {
        assert_eq!(
            decide(7, &at_verify_gate(true)),
            [
                Action::Close,
                Action::Labels {
                    add: vec![],
                    remove: vec!["awaiting-approval", "approved"]
                }
            ]
        );
    }

    #[test]
    fn f4a_4_a_report_edited_after_the_marker_needs_a_new_approval() {
        let mut f = at_verify_gate(true);
        f.report = Some(Report {
            version: "41@2026-12-12T11:00:00Z".into(),
            ..report()
        });
        let got = decide(7, &f);
        assert_eq!(got.len(), 2, "{got:?}");
        assert_eq!(
            got[0],
            Action::Labels {
                add: vec![],
                remove: vec!["approved"]
            }
        );
        assert!(
            is_comment(&got[1], "awaiting verify version=41@2026-12-12T11:00:00Z"),
            "{got:?}"
        );
        assert!(!got.contains(&Action::Close));
    }

    #[test]
    fn f4a_4_an_approval_by_someone_who_cannot_write_is_removed_and_closes_nothing() {
        let got = decide(7, &at_verify_gate(false));
        assert!(!got.contains(&Action::Close), "{got:?}");
        assert!(got.iter().any(|a| is_comment(a, "untrusted-approval")));
        assert_eq!(
            got.last(),
            Some(&Action::Labels {
                add: vec![],
                remove: vec!["approved"]
            })
        );
    }

    #[test]
    fn f4a_4_a_green_report_alone_never_closes_the_issue() {
        let mut f = at_verify_gate(true);
        f.roles = roles(&["verifying", "awaiting-approval"]);
        assert_eq!(decide(7, &f), []);
        // `approved` added before the gate opened is not an approval of the report (as F3a.3).
        let early = Facts {
            roles: roles(&["verifying", "approved"]),
            cards: vec![card("verify", "in_progress", None)],
            ..Default::default()
        };
        assert_eq!(
            decide(7, &early),
            [Action::Labels {
                add: vec![],
                remove: vec!["approved"]
            }]
        );
    }

    #[test]
    fn f4a_4_the_loop_checks_who_approved_the_verify_gate() {
        assert!(wants_approval_check(&roles(&[
            "verifying",
            "awaiting-approval",
            "approved"
        ])));
        assert!(!wants_approval_check(&roles(&["verifying", "approved"])));
    }

    // F4a.5: the report ends with whether the release PR is ready for the human; the factory leaves it alone.
    #[test]
    fn f4a_5_the_report_ends_with_the_release_pr_line_and_the_card_leaves_the_release_pr_alone() {
        let claude = super::super::provider::Provider {
            name: "Claude Code".into(),
            command: "claude {prompt}".into(),
            resume: "claude --resume {session}".into(),
        };
        let text = verify_prompt(&claude, 7, 1);
        assert!(
            text.contains("end the report with a line saying whether the release PR is ready for the human to merge"),
            "{text}"
        );
        assert!(
            text.contains("do not merge, approve or edit the release PR"),
            "{text}"
        );
    }

    // F5.2 for verify: once `blocked` is removed, a new verify card starts for the same round.
    #[test]
    fn f5_2_after_blocked_is_removed_a_new_verify_card_starts() {
        let f = Facts {
            roles: roles(&["verifying"]),
            cards: vec![card("verify", "completed", None)],
            markers: vec!["verifying round=1".into(), block_marker("verify", 1)],
            ..Default::default()
        };
        assert_eq!(decide(7, &f), [start_verify()]);
    }

    // R13 waits for the round's verify card: while it may still post its report, the
    // regression slices it opened do not send the feature back (a later merge would
    // otherwise take that live card for a crash and start no new round).
    #[test]
    fn f4a_2_r13_waits_while_the_rounds_verify_card_is_live() {
        for status in ["in_progress", "needs_input"] {
            let mut f = reported(&["verifying"]);
            f.cards = vec![card("verify", status, None)];
            f.slices = vec![slice(20, Some("ready"))];
            assert_eq!(decide(7, &f), [], "{status}");
        }
    }

    // F4.3: the comment offers only what works: removing `blocked`.
    #[test]
    fn f4_3_the_unmerged_comment_offers_only_removing_blocked() {
        let mut f = all_merged(&[]);
        f.slices[1].pr_merged = false;
        let got = decide(7, &f);
        let Some(Action::Comment { body, .. }) = got.get(1) else {
            panic!("{got:?}");
        };
        assert!(
            body.contains("remove the label `tabsh:factory:blocked`"),
            "{body}"
        );
        assert!(!body.to_lowercase().contains("reopen"), "{body}");
    }

    // A retry after a block is a new round when the old one reported: its round is marked too,
    // so the report the new card posts is the one that counts.
    #[test]
    fn f5_2_a_verify_retry_marks_its_round() {
        let mut dead = card("verify", "completed", None);
        dead.archived = true;
        let f = Facts {
            roles: roles(&["verifying"]),
            cards: vec![dead],
            markers: vec![
                "verifying round=1".into(),
                "verify-report abc round=1".into(),
                block_marker("verify", 1),
            ],
            ..Default::default()
        };
        // The marker first: were the card started first and the comment then failed, the
        // live card would run round 2 while the loop still read round 1's report.
        let got = decide(7, &f);
        assert_eq!(got.len(), 2, "{got:?}");
        assert!(is_comment(&got[0], "verifying round=2"), "{got:?}");
        assert_eq!(got[1], start_verify());
    }

    // F4a.4: a report edited while the gate waits gets a new marker at once, so the
    // developer approves the report they read, once.
    #[test]
    fn f4a_4_an_edit_while_the_gate_waits_moves_the_marker() {
        let mut f = reported(&["verifying", "awaiting-approval"]);
        f.markers
            .push(format!("awaiting verify version={}", report().version));
        assert_eq!(decide(7, &f), []);
        f.report = Some(Report {
            version: "41@2026-12-12T11:00:00Z".into(),
            ..report()
        });
        let got = decide(7, &f);
        assert!(
            matches!(got.as_slice(), [c] if is_comment(c, "awaiting verify version=41@2026-12-12T11:00:00Z")),
            "{got:?}"
        );
    }
}
