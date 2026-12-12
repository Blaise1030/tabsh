//! The factory's snapshot: what the loop saw at its last poll, as the Factory
//! view reads it. The loop builds it (`build`) and `PUT`s it after each poll;
//! the daemon keeps the latest of each repo in memory (`validate` first: the loop is a
//! client like any other) and `GET /api/factory` answers it. The view starts
//! and stops nothing: the snapshot is the whole of what it learns from GitHub.

use super::poll::IssueRef;
use super::rules::{self, Card, SliceFact};
use crate::AppState;
use axum::{
    Json, Router,
    extract::{DefaultBodyLimit, State},
    http::StatusCode,
    routing::{get, put},
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// The stages a feature can be shown in, in order. The gates are stops of
/// their own, not the stage before them.
pub(crate) const FEATURE_STAGES: [&str; 7] = [
    "request",
    "spec",
    "spec_gate",
    "plan",
    "plan_gate",
    "build",
    "verify",
];

/// A slice's states, as the view counts them.
pub(crate) const SLICE_STATES: [&str; 6] = [
    "merged",
    "in_review",
    "building",
    "ready",
    "waiting",
    "blocked",
];

/// What a feature waits on.
pub(crate) const WAITING_ON: [&str; 4] = ["you", "a card", "a slice", "blocked"];

/// The most features, slices and bytes a snapshot may hold.
const MAX_FEATURES: usize = 500;
const MAX_SLICES: usize = 100;
const MAX_TITLE: usize = 300;
const MAX_BODY_BYTES: usize = 256 * 1024;
/// The most repos the daemon keeps a snapshot for.
const MAX_REPOS: usize = 10;

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub(crate) struct Snapshot {
    /// `owner/name`, the repo the loop watches.
    pub(crate) repo: String,
    /// When the loop polled, in milliseconds since the epoch.
    pub(crate) polled_at: i64,
    /// The loop's poll interval in seconds, so a page can tell a stale snapshot.
    pub(crate) interval_secs: u64,
    pub(crate) features: Vec<Feature>,
}

/// One open feature issue.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub(crate) struct Feature {
    pub(crate) issue: i64,
    pub(crate) title: String,
    /// One of [`FEATURE_STAGES`].
    pub(crate) stage: String,
    /// One of [`WAITING_ON`].
    pub(crate) waiting_on: String,
    /// The gate the feature stands at, when it stands at one.
    pub(crate) gate: Option<Gate>,
    pub(crate) slices: Vec<Slice>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub(crate) struct Gate {
    /// `spec` or `plan`.
    pub(crate) stage: String,
    /// The gate's pull request, a URL of `github.com/<owner>/<name>/pull/<n>`.
    pub(crate) pr: Option<String>,
}

/// A slice issue of a feature (none until the plan is fanned out).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub(crate) struct Slice {
    pub(crate) issue: i64,
    pub(crate) title: String,
    /// One of [`SLICE_STATES`].
    pub(crate) state: String,
    /// The PR of its build card, a URL of `github.com/<owner>/<name>/pull/<n>`.
    pub(crate) pr: Option<String>,
}

fn has(roles: &[String], role: &str) -> bool {
    roles.iter().any(|r| r == role)
}

/// The newest card for a stage: the board lists oldest first.
fn newest<'a>(cards: &'a [Card], stage: &str) -> Option<&'a Card> {
    cards.iter().rev().find(|c| c.stage == stage)
}

/// `s` cut to at most `max` bytes, on a character boundary.
fn clamp(s: &str, max: usize) -> String {
    let mut end = s.len().min(max);
    while !s.is_char_boundary(end) {
        end -= 1;
    }
    s[..end].to_owned()
}

/// A feature's stage, what it waits on and its gate, from its labels and cards.
fn feature_of(issue: &IssueRef, cards: &[Card]) -> Feature {
    let mine: Vec<Card> = cards
        .iter()
        .filter(|c| c.issue == issue.number)
        .cloned()
        .collect();
    let roles = &issue.roles;
    let awaiting = has(roles, "awaiting-approval");
    let (stage, card_stage) = if has(roles, "verifying") {
        ("verify", "verify")
    } else if has(roles, "building") {
        ("build", "build")
    } else if has(roles, "plan") {
        (if awaiting { "plan_gate" } else { "plan" }, "plan")
    } else if has(roles, "spec") {
        (if awaiting { "spec_gate" } else { "spec" }, "spec")
    } else {
        ("request", "spec")
    };
    let card = newest(&mine, card_stage);
    // A card in Needs input is a question for the developer: it waits on them,
    // and never blocks the issue (F5.1).
    let asks = mine
        .iter()
        .any(|c| c.status == "needs_input" && !c.archived);
    let waiting_on = if asks {
        "you"
    } else if has(roles, "blocked") {
        "blocked"
    } else if awaiting {
        "you"
    } else if matches!(stage, "build" | "verify") {
        "a slice"
    } else {
        "a card"
    };
    let gate = stage.strip_suffix("_gate").map(|which| Gate {
        stage: which.to_owned(),
        // A PR the daemon would refuse is left out, so one odd card can't cost every feature.
        pr: card.and_then(|c| c.pr.clone()).filter(|p| pr_url_ok(p)),
    });
    Feature {
        issue: issue.number,
        title: clamp(&issue.title, MAX_TITLE),
        stage: stage.to_owned(),
        waiting_on: waiting_on.to_owned(),
        gate,
        slices: Vec::new(),
    }
}

/// A slice as the view shows it: its state, and the PR of its build card if it is a good link.
fn slice_of(s: &SliceFact) -> Slice {
    Slice {
        issue: s.number,
        title: clamp(&s.title, MAX_TITLE),
        state: rules::slice_state(s).to_owned(),
        pr: rules::slice_pr(s).filter(|p| pr_url_ok(p)),
    }
}

/// The snapshot of one poll: every open issue with a factory label, by number,
/// and the slices of those that are building.
pub(crate) fn build(
    repo: &str,
    polled_at: i64,
    interval_secs: u64,
    issues: &[IssueRef],
    cards: &[Card],
    slices: &HashMap<i64, Vec<SliceFact>>,
) -> Snapshot {
    let mut features: Vec<Feature> = issues
        .iter()
        .map(|i| {
            let mut f = feature_of(i, cards);
            if let Some(found) = slices.get(&i.number) {
                let mut found: Vec<&SliceFact> = found.iter().collect();
                found.sort_by_key(|s| s.number);
                f.slices = found.into_iter().take(MAX_SLICES).map(slice_of).collect();
            }
            f
        })
        .collect();
    features.sort_by_key(|f| f.issue);
    // The most the daemon takes; the lowest issue numbers stay.
    features.truncate(MAX_FEATURES);
    Snapshot {
        repo: repo.to_owned(),
        polled_at,
        interval_secs,
        features,
    }
}

/// Whether `url` is `https://github.com/<owner>/<name>/pull/<n>`.
fn pr_url_ok(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://github.com/") else {
        return false;
    };
    let parts: Vec<&str> = rest.split('/').collect();
    let [owner, name, "pull", n] = parts[..] else {
        return false;
    };
    super::valid_repo(&format!("{owner}/{name}"))
        && !n.is_empty()
        && n.len() <= 9
        && n.bytes().all(|b| b.is_ascii_digit())
}

/// Checks a snapshot a client sent: known vocabularies, sane sizes, PR URLs
/// of GitHub's shape (the page links them, so nothing else gets through).
pub(crate) fn validate(s: &Snapshot) -> Result<(), &'static str> {
    if !super::valid_repo(&s.repo) {
        return Err("repo must be owner/name");
    }
    if s.polled_at < 0 || s.interval_secs == 0 || s.interval_secs > 86_400 {
        return Err("polled_at or interval_secs out of range");
    }
    if s.features.len() > MAX_FEATURES {
        return Err("too many features");
    }
    for f in &s.features {
        if f.issue < 1 || f.title.len() > MAX_TITLE {
            return Err("odd feature issue or title");
        }
        if !FEATURE_STAGES.contains(&f.stage.as_str()) {
            return Err("unknown feature stage");
        }
        if !WAITING_ON.contains(&f.waiting_on.as_str()) {
            return Err("unknown waiting_on");
        }
        if f.slices.len() > MAX_SLICES
            || f.slices
                .iter()
                .any(|x| x.issue < 1 || x.title.len() > MAX_TITLE)
            || f.slices.iter().any(|x| {
                !SLICE_STATES.contains(&x.state.as_str())
                    || x.pr.as_deref().is_some_and(|p| !pr_url_ok(p))
            })
        {
            return Err("odd slices");
        }
        if let Some(g) = &f.gate {
            if !matches!(g.stage.as_str(), "spec" | "plan") {
                return Err("unknown gate stage");
            }
            if g.pr.as_deref().is_some_and(|p| !pr_url_ok(p)) {
                return Err("pr must be a github.com pull request URL");
            }
        }
    }
    Ok(())
}

pub(crate) fn routes() -> Router<AppState> {
    Router::new()
        .route(
            "/api/factory/snapshot",
            put(put_snapshot).layer(DefaultBodyLimit::max(MAX_BODY_BYTES)),
        )
        .route("/api/factory", get(get_factory))
}

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map_or(0, |d| d.as_millis() as i64)
}

async fn put_snapshot(
    State(st): State<AppState>,
    Json(s): Json<Snapshot>,
) -> Result<StatusCode, (StatusCode, &'static str)> {
    validate(&s).map_err(|e| (StatusCode::BAD_REQUEST, e))?;
    let mut all = st.factory.lock().unwrap();
    if !all.contains_key(&s.repo) && all.len() >= MAX_REPOS {
        return Err((StatusCode::CONFLICT, "too many repos"));
    }
    all.insert(s.repo.clone(), s);
    Ok(StatusCode::NO_CONTENT)
}

/// `{now, snapshots}`: the daemon's clock beside every repo's snapshot (by
/// repo), so a page on another device judges staleness by one clock; `[]`
/// before any poll.
async fn get_factory(State(st): State<AppState>) -> Json<serde_json::Value> {
    let snapshots: Vec<Snapshot> = st.factory.lock().unwrap().values().cloned().collect();
    Json(serde_json::json!({ "now": now_ms(), "snapshots": snapshots }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::test_state;
    use axum::http::{Method, Request};
    use tower::ServiceExt;

    const PR: &str = "https://github.com/acme/app/pull/9";

    fn issue(number: i64, roles: &[&str]) -> IssueRef {
        IssueRef {
            number,
            title: format!("Issue {number}"),
            roles: roles.iter().map(|r| (*r).to_owned()).collect(),
        }
    }

    fn card(issue: i64, stage: &str, status: &str, pr: Option<&str>) -> Card {
        Card {
            issue,
            stage: stage.to_owned(),
            status: status.to_owned(),
            archived: status == "archived",
            pr: pr.map(str::to_owned),
        }
    }

    fn one(i: IssueRef, cards: &[Card]) -> Feature {
        build("acme/app", 1, 60, &[i], cards, &HashMap::new())
            .features
            .remove(0)
    }

    // F6.1: the stage vocabulary, each stage and what it waits on.
    #[test]
    fn f6_1_a_request_waits_on_a_card() {
        let f = one(issue(7, &["request"]), &[]);
        assert_eq!(
            (f.stage.as_str(), f.waiting_on.as_str()),
            ("request", "a card")
        );
        assert_eq!(f.title, "Issue 7");
        assert!(f.gate.is_none());
    }

    #[test]
    fn f6_1_a_spec_with_a_working_card_waits_on_a_card() {
        let f = one(issue(7, &["spec"]), &[card(7, "spec", "in_progress", None)]);
        assert_eq!(
            (f.stage.as_str(), f.waiting_on.as_str()),
            ("spec", "a card")
        );
    }

    #[test]
    fn f6_1_awaiting_approval_is_a_gate_of_its_own_and_waits_on_you() {
        let f = one(
            issue(7, &["spec", "awaiting-approval"]),
            &[card(7, "spec", "completed", Some(PR))],
        );
        assert_eq!(
            (f.stage.as_str(), f.waiting_on.as_str()),
            ("spec_gate", "you")
        );
        let gate = f.gate.expect("a gate");
        assert_eq!(
            (gate.stage.as_str(), gate.pr.as_deref()),
            ("spec", Some(PR))
        );
    }

    #[test]
    fn f6_1_the_plan_has_its_own_gate() {
        let f = one(
            issue(7, &["plan", "awaiting-approval"]),
            &[card(7, "plan", "completed", None)],
        );
        assert_eq!(
            (f.stage.as_str(), f.waiting_on.as_str()),
            ("plan_gate", "you")
        );
        assert_eq!(f.gate.expect("a gate").stage, "plan");
    }

    #[test]
    fn f6_1_a_blocked_label_waits_on_blocked() {
        let f = one(issue(7, &["spec", "blocked"]), &[]);
        assert_eq!(f.waiting_on, "blocked");
    }

    #[test]
    fn f6_1_features_come_in_issue_order() {
        let s = build(
            "acme/app",
            1,
            60,
            &[issue(9, &["spec"]), issue(3, &["request"])],
            &[],
            &HashMap::new(),
        );
        let order: Vec<i64> = s.features.iter().map(|f| f.issue).collect();
        assert_eq!(order, [3, 9]);
    }

    // F5.1: a card in Needs input is a question for the developer, never a block.
    #[test]
    fn f5_1_a_card_in_needs_input_waits_on_you_and_does_not_block() {
        let f = one(issue(7, &["spec"]), &[card(7, "spec", "needs_input", None)]);
        assert_eq!(f.waiting_on, "you");
        assert_ne!(f.waiting_on, "blocked");
    }

    #[test]
    fn f5_1_a_needs_input_card_of_another_issue_asks_nothing_here() {
        let f = one(issue(7, &["spec"]), &[card(8, "spec", "needs_input", None)]);
        assert_eq!(f.waiting_on, "a card");
    }

    // F5.1: a question for the developer is never hidden by a blocked label.
    #[test]
    fn f5_1_a_needs_input_card_on_a_blocked_issue_still_waits_on_you() {
        let f = one(
            issue(7, &["spec", "blocked"]),
            &[card(7, "spec", "needs_input", None)],
        );
        assert_eq!(f.waiting_on, "you");
    }

    #[test]
    fn f5_1_an_archived_needs_input_card_asks_nothing() {
        let f = one(issue(7, &["spec"]), &[card(7, "spec", "archived", None)]);
        let mut archived = card(7, "spec", "needs_input", None);
        archived.archived = true;
        let g = one(issue(7, &["spec"]), &[archived]);
        assert_eq!(
            (f.waiting_on.as_str(), g.waiting_on.as_str()),
            ("a card", "a card")
        );
    }

    // What the loop builds must be what the daemon accepts: one odd issue must
    // not make the daemon refuse every feature.
    #[test]
    fn a_built_snapshot_always_passes_validation() {
        let mut long = issue(1, &["spec", "awaiting-approval"]);
        long.title = "題".repeat(MAX_TITLE); // 3 bytes each: far past the byte limit
        let many: Vec<IssueRef> = (2..(MAX_FEATURES as i64 + 50))
            .map(|n| issue(n, &["request"]))
            .collect();
        let mut issues = vec![long];
        issues.extend(many);
        let cards = [card(
            1,
            "spec",
            "completed",
            Some("https://ghe.example/acme/app/pull/9"),
        )];
        let s = build("acme/app", 1, 60, &issues, &cards, &HashMap::new());
        assert_eq!(validate(&s), Ok(()));
        assert_eq!(s.features.len(), MAX_FEATURES);
        // The odd PR is dropped, the feature stays.
        assert_eq!(s.features[0].gate.as_ref().unwrap().pr, None);
        assert!(s.features[0].title.starts_with('題'));
    }

    fn snapshot() -> Snapshot {
        build(
            "acme/app",
            1_000,
            60,
            &[issue(7, &["spec", "awaiting-approval"])],
            &[card(7, "spec", "completed", Some(PR))],
            &HashMap::new(),
        )
    }

    async fn call(
        st: &AppState,
        method: Method,
        uri: &str,
        body: Vec<u8>,
    ) -> (StatusCode, serde_json::Value) {
        let req = Request::builder()
            .method(method)
            .uri(uri)
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", "Bearer t0k3n")
            .header("Content-Type", "application/json")
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::from(body))
            .unwrap();
        let res = crate::state::router(st.clone()).oneshot(req).await.unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, serde_json::from_slice(&bytes).unwrap_or_default())
    }

    async fn put_it(st: &AppState, s: &serde_json::Value) -> StatusCode {
        call(
            st,
            Method::PUT,
            "/api/factory/snapshot",
            s.to_string().into_bytes(),
        )
        .await
        .0
    }

    // F6.3: before any poll there is no snapshot.
    #[tokio::test]
    async fn f6_3_before_any_poll_the_snapshot_is_null() {
        let st = test_state();
        let (code, body) = call(&st, Method::GET, "/api/factory", vec![]).await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(body["snapshots"], serde_json::json!([]));
        assert!(body["now"].as_i64().unwrap() > 0);
    }

    #[tokio::test]
    async fn f6_3_a_published_snapshot_is_read_back_with_the_daemons_clock() {
        let st = test_state();
        let sent = serde_json::to_value(snapshot()).unwrap();
        assert_eq!(put_it(&st, &sent).await, StatusCode::NO_CONTENT);
        let (_, body) = call(&st, Method::GET, "/api/factory", vec![]).await;
        assert_eq!(body["snapshots"], serde_json::json!([sent]));
    }

    fn of_repo(repo: &str, polled_at: i64) -> serde_json::Value {
        let mut s = snapshot();
        s.repo = repo.to_owned();
        s.polled_at = polled_at;
        serde_json::to_value(s).unwrap()
    }

    // F9.2: a snapshot replaces only its own repo's; GET answers every repo's, by repo.
    #[tokio::test]
    async fn f9_2_snapshots_are_keyed_by_repo_and_a_put_replaces_only_its_own() {
        let st = test_state();
        assert_eq!(
            put_it(&st, &of_repo("acme/web", 1)).await,
            StatusCode::NO_CONTENT
        );
        assert_eq!(
            put_it(&st, &of_repo("acme/api", 2)).await,
            StatusCode::NO_CONTENT
        );
        assert_eq!(
            put_it(&st, &of_repo("acme/web", 3)).await,
            StatusCode::NO_CONTENT
        );
        let (_, body) = call(&st, Method::GET, "/api/factory", vec![]).await;
        let got: Vec<(String, i64)> = body["snapshots"]
            .as_array()
            .unwrap()
            .iter()
            .map(|s| {
                (
                    s["repo"].as_str().unwrap().to_owned(),
                    s["polled_at"].as_i64().unwrap(),
                )
            })
            .collect();
        assert_eq!(
            got,
            vec![("acme/api".to_owned(), 2), ("acme/web".to_owned(), 3)]
        );
    }

    // F9.2: an 11th repo is refused with 409; a repo already held still updates.
    #[tokio::test]
    async fn f9_2_an_eleventh_repo_is_409_and_a_known_one_still_updates() {
        let st = test_state();
        for i in 0..MAX_REPOS {
            let r = format!("acme/r{i}");
            assert_eq!(put_it(&st, &of_repo(&r, 1)).await, StatusCode::NO_CONTENT);
        }
        assert_eq!(
            put_it(&st, &of_repo("acme/r10", 1)).await,
            StatusCode::CONFLICT
        );
        assert_eq!(
            put_it(&st, &of_repo("acme/r3", 9)).await,
            StatusCode::NO_CONTENT
        );
        let (_, body) = call(&st, Method::GET, "/api/factory", vec![]).await;
        let all = body["snapshots"].as_array().unwrap();
        assert_eq!(all.len(), MAX_REPOS);
        assert!(all.iter().all(|s| s["repo"] != "acme/r10"));
        assert!(
            all.iter()
                .any(|s| s["repo"] == "acme/r3" && s["polled_at"] == 9)
        );
    }

    // F9.2: 256 KB a repo: a body just past it is refused before it is read, one just under it is read.
    #[tokio::test]
    async fn f9_2_a_body_past_256_kb_is_413_and_one_under_it_is_read() {
        let st = test_state();
        let over = vec![b' '; 256 * 1024 + 1];
        let (code, _) = call(&st, Method::PUT, "/api/factory/snapshot", over).await;
        assert_eq!(code, StatusCode::PAYLOAD_TOO_LARGE);
        // Under the limit it reaches the parser: not a 413 (here a 400 for the empty body).
        let under = vec![b' '; 256 * 1024 - 1];
        let (code, _) = call(&st, Method::PUT, "/api/factory/snapshot", under).await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
    }

    #[tokio::test]
    async fn a_snapshot_with_a_bad_pr_url_is_refused_and_keeps_the_last_good_one() {
        let st = test_state();
        let good = serde_json::to_value(snapshot()).unwrap();
        assert_eq!(put_it(&st, &good).await, StatusCode::NO_CONTENT);
        for bad in [
            "javascript:alert(1)",
            "https://evil.example/acme/app/pull/9",
            "https://github.com/acme/app/issues/9",
            "https://github.com/acme/app/pull/9/files",
            "https://github.com/acme/app/pull/x",
            "http://github.com/acme/app/pull/9",
        ] {
            let mut s = snapshot();
            s.features[0].gate.as_mut().unwrap().pr = Some(bad.to_owned());
            let sent = serde_json::to_value(&s).unwrap();
            assert_eq!(put_it(&st, &sent).await, StatusCode::BAD_REQUEST, "{bad}");
        }
        let (_, body) = call(&st, Method::GET, "/api/factory", vec![]).await;
        assert_eq!(body["snapshots"], serde_json::json!([good]));
    }

    #[tokio::test]
    async fn a_snapshot_with_an_unknown_stage_or_waiting_on_is_refused() {
        let st = test_state();
        let mut s = snapshot();
        s.features[0].stage = "ship".into();
        assert_eq!(
            put_it(&st, &serde_json::to_value(&s).unwrap()).await,
            StatusCode::BAD_REQUEST
        );
        let mut s = snapshot();
        s.features[0].waiting_on = "<img src=x>".into();
        assert_eq!(
            put_it(&st, &serde_json::to_value(&s).unwrap()).await,
            StatusCode::BAD_REQUEST
        );
        let mut s = snapshot();
        s.repo = "no slash".into();
        assert_eq!(
            put_it(&st, &serde_json::to_value(&s).unwrap()).await,
            StatusCode::BAD_REQUEST
        );
    }

    #[tokio::test]
    async fn a_snapshot_past_the_size_limits_is_refused() {
        let st = test_state();
        // Too many features.
        let mut s = snapshot();
        let f = s.features[0].clone();
        s.features = vec![f; MAX_FEATURES + 1];
        assert_eq!(
            put_it(&st, &serde_json::to_value(&s).unwrap()).await,
            StatusCode::BAD_REQUEST
        );
        // A title that is too long.
        let mut s = snapshot();
        s.features[0].title = "x".repeat(MAX_TITLE + 1);
        assert_eq!(
            put_it(&st, &serde_json::to_value(&s).unwrap()).await,
            StatusCode::BAD_REQUEST
        );
        // A body past the byte limit never reaches the parser.
        let big = vec![b' '; MAX_BODY_BYTES + 1];
        let (code, _) = call(&st, Method::PUT, "/api/factory/snapshot", big).await;
        assert_eq!(code, StatusCode::PAYLOAD_TOO_LARGE);
        let (_, body) = call(&st, Method::GET, "/api/factory", vec![]).await;
        assert_eq!(body["snapshots"], serde_json::json!([]));
    }

    // F6.2: the page links a slice's PR and counts its state, so the daemon takes only known ones.
    #[test]
    fn f6_2_a_snapshot_with_an_unknown_slice_state_or_an_odd_pr_is_refused() {
        let slice = |state: &str, pr: Option<&str>| Slice {
            issue: 8,
            title: "A slice".into(),
            state: state.into(),
            pr: pr.map(String::from),
        };
        let with = |x: Slice| {
            let mut s = snapshot();
            s.features[0].slices = vec![x];
            validate(&s)
        };
        assert_eq!(with(slice("in_review", Some(PR))), Ok(()));
        assert!(with(slice("done", None)).is_err());
        assert!(with(slice("building", Some("https://evil.example/x/y/pull/1"))).is_err());
        assert!(with(slice("building", Some("javascript:alert(1)"))).is_err());
    }
}
