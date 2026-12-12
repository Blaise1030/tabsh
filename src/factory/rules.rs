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
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct Card {
    /// The card's id on the board, for the comment that points at it.
    pub(crate) id: String,
    pub(crate) issue: i64,
    pub(crate) stage: String,
    pub(crate) status: String,
    pub(crate) archived: bool,
    /// The first PR it holds (attached by `tabsh pr add`).
    pub(crate) pr: Option<String>,
}

/// A write the loop makes, in the order given.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) enum Action {
    /// Start a card for (issue, stage) in a worktree cut from `base`, after
    /// `git fetch origin <fetch>`.
    StartCard {
        issue: i64,
        stage: &'static str,
        fetch: &'static str,
        base: &'static str,
    },
    /// Add and remove labels, by role.
    Labels {
        add: Vec<&'static str>,
        remove: Vec<&'static str>,
    },
    /// Post a comment whose first line is the marker `<!-- tabsh-factory:<marker> -->`,
    /// once: the loop skips it when a comment already carries the marker.
    Comment { marker: String, body: String },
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
    /// The markers already in the issue's comments (`awaiting sha=…`).
    pub(crate) markers: Vec<String>,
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

/// Whether R3 would run, so the loop needs the PR's head and the comments.
pub(crate) fn wants_pr_head(roles: &[String], cards: &[Card]) -> bool {
    r3_card(roles, cards).is_some()
}

/// The spec card R3 acts on: the issue is in `spec` with no gate yet, and its
/// newest spec card is Completed with a PR attached.
fn r3_card<'a>(roles: &[String], cards: &'a [Card]) -> Option<&'a Card> {
    if !has(roles, "spec") || has(roles, "awaiting-approval") || has(roles, "blocked") {
        return None;
    }
    newest(cards, "spec").filter(|c| c.status == "completed" && !c.archived && c.pr.is_some())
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

/// Whether a verify card left its report (the marker R10 acts on).
fn has_report(markers: &[String]) -> bool {
    markers.iter().any(|m| m.starts_with("verify-report "))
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

/// Whether the loop needs the issue's comments to apply R1, R3, R4 or R11.
pub(crate) fn wants_comments(roles: &[String], cards: &[Card]) -> bool {
    conflict(roles) || r3_card(roles, cards).is_some() || stuck(roles, cards, false).is_some()
}

/// The marker text of the gate comment for a PR head.
pub(crate) fn awaiting_marker(sha: &str) -> String {
    format!("awaiting sha={sha}")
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
                fetch: "main",
                base: "origin/main",
            },
            swap,
        ];
    }
    // R3: the spec card is done and holds its PR: open the gate.
    if let (Some(card), Some(sha)) = (r3_card(&f.roles, &f.cards), f.pr_head.as_deref()) {
        let marker = awaiting_marker(sha);
        let mut out = Vec::new();
        if !f.markers.contains(&marker) {
            out.push(Action::Comment {
                body: format!(
                    "The spec is ready for review: {}\n\nAdd the label `{}` to approve it. \
                     Changing the PR after this comment voids the approval.",
                    card.pr.as_deref().unwrap_or_default(),
                    label("approved")
                ),
                marker,
            });
        }
        out.push(Action::Labels {
            add: vec!["awaiting-approval"],
            remove: Vec::new(),
        });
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
            // (Plan and verify retries come with their own slices.)
            (false, true) if stage == "spec" => vec![Action::StartCard {
                issue,
                stage: "spec",
                fetch: "main",
                base: "origin/main",
            }],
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

/// What a stage's card is told. Only the issue number, the phase and fixed
/// text: never the issue's title or body, which anyone who can file an issue
/// can write.
pub(crate) fn prompt(issue: i64, stage: &str) -> String {
    let phase = match stage {
        "spec" => "spec: write the spec for the issue and stop at its gate, with a draft PR",
        other => other,
    };
    format!(
        "/shipit #{issue}\n\
         Phase: {phase}\n\
         {ORCHESTRATOR}\n\
         Labels: {}\n\
         When you open the pull request, run `tabsh pr add <url>` for it.",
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
            fetch: "main",
            base: "origin/main",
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
}
