//! Approve from the view: `POST /api/factory/approve {repo, issue, version}`
//! adds the one label `tabsh:factory:approved` to a gate's issue, as the
//! signed-in `gh` user. The loop then decides by its own rules (who added the
//! label, which PR head it names). Everything is checked against the
//! snapshot first, so a bad request never reaches `gh`.

use super::rules;
use crate::AppState;
use crate::auth::Credential;
use axum::{
    Extension, Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode, header},
    routing::post,
};
use serde::Deserialize;

pub(crate) fn routes() -> Router<AppState> {
    Router::new().route("/api/factory/approve", post(approve))
}

#[derive(Deserialize)]
struct Request {
    repo: String,
    issue: i64,
    version: String,
}

pub(super) type Refusal = (StatusCode, String);

pub(super) fn refuse(code: StatusCode, msg: &str) -> Refusal {
    (code, msg.to_owned())
}

/// F8.5 (and F12.4): a page asks, a script or a phone does not. The one check
/// every route that writes to GitHub on the owner's behalf runs first.
pub(super) fn page_only(
    credential: Option<&Extension<Credential>>,
    headers: &HeaderMap,
) -> Result<(), Refusal> {
    if matches!(credential, Some(Extension(Credential::Device(_)))) {
        return Err(refuse(StatusCode::FORBIDDEN, "not allowed from a device"));
    }
    if !headers.contains_key(header::ORIGIN) {
        return Err(refuse(
            StatusCode::FORBIDDEN,
            "a browser Origin is required",
        ));
    }
    Ok(())
}

async fn approve(
    State(st): State<AppState>,
    credential: Option<Extension<Credential>>,
    headers: HeaderMap,
    Json(req): Json<Request>,
) -> Result<StatusCode, Refusal> {
    page_only(credential.as_ref(), &headers)?;
    // F8.2 + F8.3: the snapshot decides; `gh` gets its repo, never the request's text.
    let repo = claim(&st, &req)?;
    let result = run_gh(&repo, req.issue).await;
    if let Err(msg) = result {
        release(&st, &repo, req.issue, &req.version);
        return Err((StatusCode::BAD_GATEWAY, msg));
    }
    Ok(StatusCode::NO_CONTENT)
}

/// Checks the request against the snapshot and marks the gate approved, so a
/// second click is refused while `gh` runs. Returns the snapshot's repo.
fn claim(st: &AppState, req: &Request) -> Result<String, Refusal> {
    let mut guard = st.factory.lock().unwrap();
    let snap = guard
        .get_mut(&req.repo)
        .ok_or_else(|| refuse(StatusCode::NOT_FOUND, "no such repo"))?;
    let repo = snap.repo.clone();
    let feature = snap
        .features
        .iter_mut()
        .find(|f| f.issue == req.issue)
        .ok_or_else(|| refuse(StatusCode::NOT_FOUND, "no such issue"))?;
    let gate = feature
        .gate
        .as_mut()
        .filter(|g| !g.approved)
        .ok_or_else(|| refuse(StatusCode::CONFLICT, "not at a gate, or already approved"))?;
    // A gate whose version the loop could not read has nothing to approve yet.
    if gate.version.is_empty() || gate.version != req.version {
        return Err(refuse(
            StatusCode::CONFLICT,
            "changed since you opened it: reload",
        ));
    }
    gate.approved = true;
    Ok(repo)
}

/// Undoes `claim` after `gh` failed, so the developer can try again.
fn release(st: &AppState, repo: &str, issue: i64, version: &str) {
    let mut guard = st.factory.lock().unwrap();
    let gate = guard
        .get_mut(repo)
        .and_then(|s| s.features.iter_mut().find(|f| f.issue == issue))
        .and_then(|f| f.gate.as_mut());
    // Only the gate that was claimed: a newer snapshot's gate is not ours to reopen.
    if let Some(g) = gate.filter(|g| g.version == version) {
        g.approved = false;
    }
}

/// The one write: `gh issue edit <n> -R <repo> --add-label tabsh:factory:approved`.
/// Adds a label and nothing else; `gh`'s own message is the error.
async fn run_gh(repo: &str, issue: i64) -> Result<(), String> {
    gh_write(vec![
        "issue".to_owned(),
        "edit".to_owned(),
        issue.to_string(),
        "-R".to_owned(),
        repo.to_owned(),
        "--add-label".to_owned(),
        rules::label("approved"),
    ])
    .await
    .map(drop)
}

/// Runs `gh` with a fixed argv (never a shell string) on the blocking pool and
/// answers its stdout, or `gh`'s own stderr as the error.
pub(super) async fn gh_write(args: Vec<String>) -> Result<String, String> {
    let out = tokio::task::spawn_blocking(move || {
        std::process::Command::new(crate::git::ops::gh_path())
            .args(&args)
            .env("GH_PROMPT_DISABLED", "1")
            .output()
    })
    .await
    .map_err(|e| e.to_string())?
    .map_err(|e| format!("could not run gh: {e}"))?;
    if out.status.success() {
        return Ok(String::from_utf8_lossy(&out.stdout).into_owned());
    }
    let msg = String::from_utf8_lossy(&out.stderr).trim().to_owned();
    Err(if msg.is_empty() {
        "gh failed".to_owned()
    } else {
        msg
    })
}

#[cfg(test)]
pub(super) mod tests {
    use super::*;
    use crate::factory::snapshot::{Snapshot, build};
    use crate::factory::{poll::IssueRef, rules::Card};
    use crate::test_support::{GH_ENV, scratch, test_state};
    use axum::http::{Method, Request as HttpRequest};
    use std::os::unix::fs::PermissionsExt;
    use tower::ServiceExt;

    const PR: &str = "https://github.com/acme/app/pull/9";

    /// A snapshot with issue 7 at its spec gate (head `abc123`) and issue 8 mid-spec.
    pub(in crate::factory) fn snapshot(roles7: &[&str]) -> Snapshot {
        let issue = |number, roles: &[&str]| IssueRef {
            number,
            title: format!("Issue {number}"),
            roles: roles.iter().map(|r| (*r).to_owned()).collect(),
        };
        let card = Card {
            issue: 7,
            stage: "spec".into(),
            status: "completed".into(),
            pr: Some(PR.into()),
            ..Default::default()
        };
        let mut s = build(
            "acme/app",
            1,
            60,
            &[issue(7, roles7), issue(8, &["spec"])],
            &[card],
            &std::collections::HashMap::new(),
        );
        s.features[0].gate.as_mut().unwrap().version = "abc123".into();
        s
    }

    /// A `gh` that logs its argv, one call per line (and each argument whole, in
    /// `argv`), prints `stdout`, and fails when `fail` is set.
    pub(in crate::factory) struct FakeGh {
        _g: std::sync::MutexGuard<'static, ()>,
        log: std::path::PathBuf,
        argv: std::path::PathBuf,
    }

    impl FakeGh {
        pub(in crate::factory) fn new(fail: bool) -> Self {
            Self::printing(fail, "")
        }
        pub(in crate::factory) fn printing(fail: bool, stdout: &str) -> Self {
            let g = GH_ENV.lock().unwrap_or_else(|e| e.into_inner());
            let dir = scratch();
            let log = dir.join("calls");
            let argv = dir.join("argv");
            let out = dir.join("out");
            std::fs::write(&out, stdout).unwrap();
            let gh = dir.join("gh");
            let body = if fail {
                "echo 'HTTP 403: Resource not accessible' >&2\nexit 1\n"
            } else {
                "exit 0\n"
            };
            std::fs::write(
                &gh,
                format!(
                    "#!/bin/sh\necho \"$@\" >> '{log}'\nfor a in \"$@\"; do printf '%s\\0' \"$a\" >> '{argv}'; done\nprintf '\\1\\0' >> '{argv}'\ncat '{out}'\n{body}",
                    log = log.display(),
                    argv = argv.display(),
                    out = out.display(),
                ),
            )
            .unwrap();
            std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
            // SAFETY: GH_ENV, held by `self`, serialises TABSH_GH.
            unsafe { std::env::set_var("TABSH_GH", &gh) };
            FakeGh { _g: g, log, argv }
        }
        pub(in crate::factory) fn calls(&self) -> Vec<String> {
            std::fs::read_to_string(&self.log)
                .unwrap_or_default()
                .lines()
                .map(str::to_owned)
                .collect()
        }
        /// Each call's arguments, each one whole (spaces, newlines and all).
        pub(in crate::factory) fn argv(&self) -> Vec<Vec<String>> {
            let raw = std::fs::read(&self.argv).unwrap_or_default();
            let mut calls = vec![];
            let mut call = vec![];
            let mut parts: Vec<&[u8]> = raw.split(|b| *b == 0).collect();
            parts.pop(); // what follows the last NUL: nothing
            for arg in parts {
                if arg == [1] {
                    calls.push(std::mem::take(&mut call));
                } else {
                    call.push(String::from_utf8_lossy(arg).into_owned());
                }
            }
            calls
        }
    }

    impl Drop for FakeGh {
        fn drop(&mut self) {
            // SAFETY: GH_ENV, still held, serialises TABSH_GH.
            unsafe { std::env::remove_var("TABSH_GH") };
        }
    }

    pub(in crate::factory) fn state_with(s: Snapshot) -> AppState {
        let st = test_state();
        st.factory.lock().unwrap().insert(s.repo.clone(), s);
        st
    }

    /// POSTs `body` with the token and, unless `origin` is None, an Origin.
    async fn post_it(
        st: &AppState,
        token: &str,
        origin: Option<&str>,
        body: serde_json::Value,
    ) -> (StatusCode, String) {
        post_to(st, "/api/factory/approve", token, origin, body).await
    }

    /// POSTs `body` to `uri` with `token` and, unless `origin` is None, an Origin.
    pub(in crate::factory) async fn post_to(
        st: &AppState,
        uri: &str,
        token: &str,
        origin: Option<&str>,
        body: serde_json::Value,
    ) -> (StatusCode, String) {
        let mut req = HttpRequest::builder()
            .method(Method::POST)
            .uri(uri)
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {token}"))
            .header("Content-Type", "application/json")
            .extension(crate::test_support::loopback_peer());
        if let Some(o) = origin {
            req = req.header("Origin", o);
        }
        let res = crate::state::router(st.clone())
            .oneshot(req.body(axum::body::Body::from(body.to_string())).unwrap())
            .await
            .unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, String::from_utf8_lossy(&bytes).into_owned())
    }

    pub(in crate::factory) const OWN: &str = "http://127.0.0.1:7681";

    async fn ok_post(st: &AppState, body: serde_json::Value) -> (StatusCode, String) {
        post_it(st, "t0k3n", Some(OWN), body).await
    }

    fn body(repo: &str, issue: i64, version: &str) -> serde_json::Value {
        serde_json::json!({"repo": repo, "issue": issue, "version": version})
    }

    // F8.1 + F8.4: one fixed `gh issue edit --add-label` call, with the snapshot's repo.
    #[tokio::test]
    async fn f8_1_approve_adds_the_one_label_with_a_fixed_argv() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        let (code, _) = ok_post(&st, body("acme/app", 7, "abc123")).await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        assert_eq!(
            gh.calls(),
            ["issue edit 7 -R acme/app --add-label tabsh:factory:approved"]
        );
    }

    // F9.4: two repos with the same issue and the same gate: approving one touches only that repo's gate and `gh -R`.
    #[tokio::test]
    async fn f9_4_approve_in_one_repo_leaves_the_other_repos_same_numbered_gate_alone() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        let mut other = snapshot(&["spec", "awaiting-approval"]);
        other.repo = "acme/other".into();
        st.factory.lock().unwrap().insert(other.repo.clone(), other);
        let (code, _) = ok_post(&st, body("acme/other", 7, "abc123")).await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        assert_eq!(
            gh.calls(),
            ["issue edit 7 -R acme/other --add-label tabsh:factory:approved"]
        );
        let all = st.factory.lock().unwrap();
        assert!(
            all["acme/other"].features[0]
                .gate
                .as_ref()
                .unwrap()
                .approved
        );
        assert!(!all["acme/app"].features[0].gate.as_ref().unwrap().approved);
        drop(all);
        // A failed gh reopens only the claimed repo's gate.
        release(&st, "acme/other", 7, "abc123");
        let all = st.factory.lock().unwrap();
        assert!(
            !all["acme/other"].features[0]
                .gate
                .as_ref()
                .unwrap()
                .approved
        );
    }

    // F8.1: the row shows it as approved at once, so a second click is refused.
    #[tokio::test]
    async fn f8_1_a_second_approve_of_the_same_gate_is_refused() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        ok_post(&st, body("acme/app", 7, "abc123")).await;
        let (code, _) = ok_post(&st, body("acme/app", 7, "abc123")).await;
        assert_eq!(code, StatusCode::CONFLICT);
        assert_eq!(gh.calls().len(), 1);
    }

    // F8.2: refused before gh runs.
    #[tokio::test]
    async fn f8_2_an_issue_not_in_the_snapshot_is_404() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        let (code, _) = ok_post(&st, body("acme/app", 99, "abc123")).await;
        assert_eq!(code, StatusCode::NOT_FOUND);
        assert!(gh.calls().is_empty());
    }

    #[tokio::test]
    async fn f8_2_an_issue_not_at_a_gate_is_409() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        let (code, _) = ok_post(&st, body("acme/app", 8, "abc123")).await;
        assert_eq!(code, StatusCode::CONFLICT);
        assert!(gh.calls().is_empty());
    }

    #[tokio::test]
    async fn f8_2_an_already_approved_gate_is_409() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval", "approved"]));
        let (code, _) = ok_post(&st, body("acme/app", 7, "abc123")).await;
        assert_eq!(code, StatusCode::CONFLICT);
        assert!(gh.calls().is_empty());
    }

    #[tokio::test]
    async fn f8_2_a_repo_that_is_not_the_snapshots_is_404_and_never_reaches_gh() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        for repo in ["evil/repo", "acme/app --repo x", "", "acme/app\n"] {
            let (code, _) = ok_post(&st, body(repo, 7, "abc123")).await;
            assert_eq!(code, StatusCode::NOT_FOUND, "{repo:?}");
        }
        assert!(gh.calls().is_empty());
    }

    #[tokio::test]
    async fn f8_2_without_any_snapshot_it_is_404() {
        let gh = FakeGh::new(false);
        let st = test_state();
        let (code, _) = ok_post(&st, body("acme/app", 7, "abc123")).await;
        assert_eq!(code, StatusCode::NOT_FOUND);
        assert!(gh.calls().is_empty());
    }

    // F8.3: the version the page showed must be the snapshot's.
    #[tokio::test]
    async fn f8_3_a_changed_version_is_409_and_nothing_is_added() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        let (code, msg) = ok_post(&st, body("acme/app", 7, "old999")).await;
        assert_eq!(code, StatusCode::CONFLICT);
        assert_eq!(msg, "changed since you opened it: reload");
        assert!(gh.calls().is_empty());
    }

    // F8.3: a gate whose version the loop could not read (a report or PR head gh failed on)
    // offers nothing to approve: an empty version is never a match.
    #[tokio::test]
    async fn f8_3_a_gate_with_no_version_is_409_and_nothing_is_added() {
        let gh = FakeGh::new(false);
        let mut s = snapshot(&["spec", "awaiting-approval"]);
        s.features[0].gate.as_mut().unwrap().version = String::new();
        let st = state_with(s);
        let (code, _) = ok_post(&st, body("acme/app", 7, "")).await;
        assert_eq!(code, StatusCode::CONFLICT);
        assert!(gh.calls().is_empty());
    }

    // F8.4: gh's own message is what is shown, and nothing is retried.
    #[tokio::test]
    async fn f8_4_a_gh_failure_is_shown_with_gh_s_own_message() {
        let gh = FakeGh::new(true);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        let (code, msg) = ok_post(&st, body("acme/app", 7, "abc123")).await;
        assert_eq!(code, StatusCode::BAD_GATEWAY);
        assert_eq!(msg, "HTTP 403: Resource not accessible");
        assert_eq!(gh.calls().len(), 1);
    }

    // F8.5: a browser Origin is required, and a device (the phone) is refused.
    #[tokio::test]
    async fn f8_5_a_call_without_an_origin_is_refused() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        let (code, _) = post_it(&st, "t0k3n", None, body("acme/app", 7, "abc123")).await;
        assert_eq!(code, StatusCode::FORBIDDEN);
        assert!(gh.calls().is_empty());
    }

    #[tokio::test]
    async fn f8_5_a_device_token_is_refused() {
        let gh = FakeGh::new(false);
        let st = state_with(snapshot(&["spec", "awaiting-approval"]));
        let (_, token) = crate::remote::mint(&st, "Pixel").unwrap();
        let (code, _) = post_it(&st, &token, Some(OWN), body("acme/app", 7, "abc123")).await;
        assert_eq!(code, StatusCode::FORBIDDEN);
        assert!(gh.calls().is_empty());
    }

    // F8.5: the phone cannot publish a snapshot either, or it could aim a later Approve click at another repo.
    #[tokio::test]
    async fn f8_5_a_device_token_cannot_put_a_snapshot() {
        let st = test_state();
        let (_, token) = crate::remote::mint(&st, "Pixel").unwrap();
        let req = HttpRequest::builder()
            .method(Method::PUT)
            .uri("/api/factory/snapshot")
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {token}"))
            .header("Content-Type", "application/json")
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::from(
                serde_json::to_string(&snapshot(&["spec", "awaiting-approval"])).unwrap(),
            ))
            .unwrap();
        let res = crate::state::router(st.clone()).oneshot(req).await.unwrap();
        assert_eq!(res.status(), StatusCode::FORBIDDEN);
        assert!(st.factory.lock().unwrap().is_empty());
    }

    // F8.2: a failed gh reopens only the gate it claimed, not a newer one a poll published meanwhile.
    #[test]
    fn f8_2_release_leaves_a_newer_gate_alone() {
        let mut s = snapshot(&["spec", "awaiting-approval", "approved"]);
        s.features[0].gate.as_mut().unwrap().version = "newer".into();
        let st = state_with(s);
        release(&st, "acme/app", 7, "abc123");
        let g = st.factory.lock().unwrap()["acme/app"].features[0]
            .gate
            .clone()
            .unwrap();
        assert!(g.approved);
    }

    // F8.2: the snapshot carries `approved` from the issue's labels.
    #[test]
    fn f8_2_the_gate_is_approved_when_the_issue_has_the_label() {
        let on = snapshot(&["spec", "awaiting-approval", "approved"]);
        let off = snapshot(&["spec", "awaiting-approval"]);
        assert!(on.features[0].gate.as_ref().unwrap().approved);
        assert!(!off.features[0].gate.as_ref().unwrap().approved);
    }
}
