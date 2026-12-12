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
    /// The card's id, so the view can open it.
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
    gate_stage(roles).is_some() && has(roles, "approved") && has(roles, "awaiting-approval")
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

/// The writes for one issue: the first rule that matches.
pub(crate) fn decide(issue: i64, f: &Facts) -> Vec<Action> {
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
    // R9: `approved` with no gate open is not a stored approval (F3a.3).
    if gate_stage(&f.roles).is_some()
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
            out.push(remove_approved);
            return out;
        }
        // R5's crash case: the plan card exists, so the approval was already
        // honoured; its own pushes moved the head. Only the swap is left.
        let swap = Action::Labels {
            add: vec!["plan"],
            remove: vec!["spec", "awaiting-approval", "approved"],
        };
        if stage == "spec" && f.cards.iter().any(|c| c.stage == "plan") {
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
        // R5. (The plan's own approval, R6, is the next slice's.)
        if stage == "spec"
            && let Some(branch) = f
                .pr_branch
                .as_deref()
                .filter(|b| crate::git::ops::valid_branch(b))
        {
            return vec![
                Action::StartCard {
                    issue,
                    stage: "plan",
                    fetch: branch.to_owned(),
                    base: format!("origin/{branch}"),
                },
                swap,
            ];
        }
        return Vec::new();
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
        "plan" => {
            "plan: write the plan for the approved spec, push it to the spec PR's branch \
                   (`git push origin HEAD:<that branch>`) and stop at its gate"
        }
        other => other,
    };
    let approved = match stage {
        "plan" => "The owner approved the spec.\n",
        _ => "",
    };
    format!(
        "/shipit #{issue}\n\
         Phase: {phase}\n\
         {approved}{ORCHESTRATOR}\n\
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
    fn f2_1_a_request_on_an_issue_already_in_a_stage_does_nothing() {
        for other in ["spec", "plan", "building", "verifying", "blocked"] {
            let f = Facts {
                roles: roles(&["request", other]),
                request_by_writer: true,
                ..Default::default()
            };
            assert_eq!(decide(7, &f), [], "{other}");
        }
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
        for cards in [
            vec![card("spec", "in_progress", Some(PR))],
            vec![card("spec", "completed", None)],
            vec![],
        ] {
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
        assert_eq!(decide(7, &f), []);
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

    #[test]
    fn f3a_1_an_approved_plan_gate_starts_no_card_in_this_slice() {
        let mut f = gated(true, "abc123");
        f.roles = roles(&["plan", "awaiting-approval", "approved"]);
        f.cards = vec![
            card("spec", "completed", Some(PR)),
            card("plan", "completed", Some(PR)),
        ];
        f.markers = vec!["awaiting plan sha=abc123".into()];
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
}
