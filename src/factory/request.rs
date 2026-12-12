//! New request from the view (F12): `POST /api/factory/request {repo, title, body}`
//! files one GitHub issue labelled `tabsh:factory:request`, as the signed-in
//! `gh` user, in a repo a factory is polling. The loop then takes it by R2,
//! as any writer's request. Everything is checked before `gh` runs, with
//! Approve's own page check ([`super::approve::page_only`]).

use super::gh::{Refusal, gh_write, page_only, refuse};
use super::rules;
use crate::AppState;
use crate::auth::Credential;
use axum::{
    Extension, Json, Router,
    extract::State,
    http::{HeaderMap, StatusCode},
    routing::post,
};
use serde::{Deserialize, Serialize};

/// A title's limit, in characters (F12.3).
pub(crate) const TITLE_LIMIT: usize = 256;
/// A body's limit, in bytes (F12.3).
pub(crate) const BODY_LIMIT: usize = 16 * 1024;

pub(crate) fn routes() -> Router<AppState> {
    Router::new().route("/api/factory/request", post(request))
}

#[derive(Deserialize)]
struct Request {
    repo: String,
    title: String,
    body: String,
}

#[derive(Serialize)]
struct Created {
    /// The issue `gh` reports, as it printed it.
    url: String,
}

async fn request(
    State(st): State<AppState>,
    credential: Option<Extension<Credential>>,
    headers: HeaderMap,
    Json(req): Json<Request>,
) -> Result<(StatusCode, Json<Created>), Refusal> {
    // F12.4: Approve's own check, first.
    page_only(credential.as_ref(), &headers)?;
    // F12.3: everything is checked before `gh` runs; `gh` gets the snapshot's key.
    let repo = polled_repo(&st, &req.repo)?;
    check_text(&req.title, &req.body)?;
    let _claim = InFlight::claim(&repo, &req.title)?;
    let out = gh_write(create_args(&repo, &req.title, &req.body))
        .await
        .map_err(|msg| (StatusCode::BAD_GATEWAY, msg))?;
    Ok((
        StatusCode::CREATED,
        Json(Created {
            url: out.trim().to_owned(),
        }),
    ))
}

/// The requests `gh` is filing now, by (repo, title): the same one sent again
/// before it is done (a double click, a second tab) is refused, so one issue is
/// filed, not two (and the loop starts one spec card, not two).
static IN_FLIGHT: std::sync::Mutex<std::collections::BTreeSet<(String, String)>> =
    std::sync::Mutex::new(std::collections::BTreeSet::new());

/// A held claim on one request; dropping it lets the same text be sent again.
struct InFlight((String, String));

impl InFlight {
    fn claim(repo: &str, title: &str) -> Result<Self, Refusal> {
        let key = (repo.to_owned(), title.to_owned());
        if !IN_FLIGHT.lock().unwrap().insert(key.clone()) {
            return Err(refuse(
                StatusCode::CONFLICT,
                "this request is already being filed",
            ));
        }
        Ok(InFlight(key))
    }
}

impl Drop for InFlight {
    fn drop(&mut self) {
        IN_FLIGHT.lock().unwrap().remove(&self.0);
    }
}

/// The snapshot's own key for `repo`: only a repo a factory polls takes a request.
fn polled_repo(st: &AppState, repo: &str) -> Result<String, Refusal> {
    st.factory
        .lock()
        .unwrap()
        .get(repo)
        .map(|s| s.repo.clone())
        .ok_or_else(|| {
            refuse(
                StatusCode::BAD_REQUEST,
                "no factory is polling that repo: run `tabsh factory` in a clone of it",
            )
        })
}

/// F12.3: a title of 1 to 256 characters on one line, a body of 1 byte to 16 KB.
fn check_text(title: &str, body: &str) -> Result<(), Refusal> {
    let bad = |msg| Err(refuse(StatusCode::BAD_REQUEST, msg));
    if title.trim().is_empty() {
        return bad("a title is required");
    }
    if title.chars().count() > TITLE_LIMIT {
        return bad("the title is over 256 characters");
    }
    if title.chars().any(breaks_the_line) {
        return bad("the title must be one line of text");
    }
    if body.trim().is_empty() {
        return bad("a description is required");
    }
    if body.len() > BODY_LIMIT {
        return bad("the description is over 16 KB");
    }
    // An argument cannot hold a NUL byte.
    if body.contains('\0') {
        return bad("the description holds a NUL character");
    }
    Ok(())
}

/// A character that would make a title not one line of plain text: a control
/// character, a Unicode line or paragraph separator, or a bidi control that
/// would show it in another order than it was typed.
fn breaks_the_line(c: char) -> bool {
    c.is_control()
        || matches!(c, '\u{2028}' | '\u{2029}' | '\u{200e}' | '\u{200f}')
        || ('\u{202a}'..='\u{202e}').contains(&c)
        || ('\u{2066}'..='\u{2069}').contains(&c)
}

/// `gh issue create -R <repo> --title=<title> --body=<body> --label tabsh:factory:request`:
/// each value one argument, joined to its flag, so none can be read as a flag (F12.2).
fn create_args(repo: &str, title: &str, body: &str) -> Vec<String> {
    vec![
        "issue".to_owned(),
        "create".to_owned(),
        "-R".to_owned(),
        repo.to_owned(),
        format!("--title={title}"),
        format!("--body={body}"),
        "--label".to_owned(),
        rules::label("request"),
    ]
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::factory::approve::tests::{snapshot, state_with};
    use crate::factory::gh::tests::{FakeGh, OWN, post_to};
    use crate::test_support::test_state;

    const URL: &str = "https://github.com/acme/app/issues/12\n";

    async fn post(
        st: &AppState,
        token: &str,
        origin: Option<&str>,
        body: serde_json::Value,
    ) -> (StatusCode, String) {
        post_to(st, "/api/factory/request", token, origin, body).await
    }

    async fn ok_post(st: &AppState, body: serde_json::Value) -> (StatusCode, String) {
        post(st, "t0k3n", Some(OWN), body).await
    }

    fn body(repo: &str, title: &str, text: &str) -> serde_json::Value {
        serde_json::json!({"repo": repo, "title": title, "body": text})
    }

    fn polling() -> AppState {
        state_with(snapshot(&["spec", "awaiting-approval"]))
    }

    // F12.2: one fixed-argv `gh issue create` with the request label, in the snapshot's repo;
    // the title and body are one argument each, joined to their flag, whatever they hold.
    #[tokio::test]
    async fn f12_2_a_request_runs_one_fixed_argv_issue_create_with_the_request_label() {
        let gh = FakeGh::printing(false, URL);
        let st = polling();
        let title = "--web; rm -rf / $(whoami)";
        let text = "Line one\n-R evil/repo\n`backticks` and \"quotes\"";
        let (code, answer) = ok_post(&st, body("acme/app", title, text)).await;
        assert_eq!(code, StatusCode::CREATED, "{answer}");
        assert_eq!(
            serde_json::from_str::<serde_json::Value>(&answer).unwrap(),
            serde_json::json!({"url": "https://github.com/acme/app/issues/12"})
        );
        assert_eq!(
            gh.argv(),
            [vec![
                "issue".to_owned(),
                "create".to_owned(),
                "-R".to_owned(),
                "acme/app".to_owned(),
                format!("--title={title}"),
                format!("--body={text}"),
                "--label".to_owned(),
                "tabsh:factory:request".to_owned(),
            ]]
        );
    }

    // F12.2: gh's own message is the answer, and nothing is retried.
    #[tokio::test]
    async fn f12_2_a_gh_failure_is_answered_with_gh_s_own_message() {
        let gh = FakeGh::new(true);
        let st = polling();
        let (code, msg) = ok_post(&st, body("acme/app", "Dark mode", "Please")).await;
        assert_eq!(code, StatusCode::BAD_GATEWAY);
        assert_eq!(msg, "HTTP 403: Resource not accessible");
        assert_eq!(gh.calls().len(), 1);
    }

    // F12.3: a repo no factory polls is 400, before gh runs.
    #[tokio::test]
    async fn f12_3_a_repo_that_is_not_a_snapshot_key_is_400_and_never_reaches_gh() {
        let gh = FakeGh::printing(false, URL);
        let st = polling();
        for repo in [
            "evil/repo",
            "acme/app --repo x",
            "",
            "acme/app\n",
            "ACME/APP",
        ] {
            let (code, _) = ok_post(&st, body(repo, "Dark mode", "Please")).await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{repo:?}");
        }
        let (code, _) = ok_post(&test_state(), body("acme/app", "Dark mode", "Please")).await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "no snapshot at all");
        assert!(gh.calls().is_empty());
    }

    // F12.3: blank, over-long or control-character text is 400, before gh runs.
    #[tokio::test]
    async fn f12_3_blank_or_over_long_text_is_400_and_never_reaches_gh() {
        let gh = FakeGh::printing(false, URL);
        let st = polling();
        // The limits as the spec states them: 256 characters, 16 KB of bytes.
        let long_title = "t".repeat(257);
        let long_body = "b".repeat(16 * 1024 + 1);
        let long_wide_body = "é".repeat(8 * 1024 + 1); // 8193 characters, 16386 bytes
        for (title, text) in [
            ("", "Please"),
            ("   ", "Please"),
            ("Dark mode", ""),
            ("Dark mode", " \n\t "),
            (long_title.as_str(), "Please"),
            ("Dark mode", long_body.as_str()),
            ("Dark mode", long_wide_body.as_str()),
            ("Dark\nmode", "Please"),
            ("Dark\rmode", "Please"),
            ("Dark\tmode", "Please"),
            ("Dark\u{7}mode", "Please"),
            ("Dark\u{7f}mode", "Please"),
            ("Dark\u{85}mode", "Please"),
            ("Dark\u{2028}mode", "Please"),
            ("Dark\u{2029}mode", "Please"),
            ("Dark\u{202e}mode", "Please"),
            ("Dark\u{2066}mode", "Please"),
            ("Dark\u{200f}mode", "Please"),
            ("Dark mode", "Nul\0byte"),
        ] {
            let (code, msg) = ok_post(&st, body("acme/app", title, text)).await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{title:?} {msg}");
        }
        assert!(gh.calls().is_empty());
    }

    // F12.3: the limits themselves pass: 256 characters (not bytes), 16 KB of body.
    #[tokio::test]
    async fn f12_3_text_at_the_limits_is_accepted() {
        let gh = FakeGh::printing(false, URL);
        let st = polling();
        let title = "é".repeat(256);
        let text = "b".repeat(16 * 1024);
        let (code, msg) = ok_post(&st, body("acme/app", &title, &text)).await;
        assert_eq!(code, StatusCode::CREATED, "{msg}");
        assert_eq!(gh.calls().len(), 1);
    }

    // F12.4: Approve's own check: a browser Origin is required and a device is refused.
    #[tokio::test]
    async fn f12_4_a_call_without_an_origin_is_refused() {
        let gh = FakeGh::printing(false, URL);
        let st = polling();
        let (code, msg) = post(&st, "t0k3n", None, body("acme/app", "Dark mode", "Please")).await;
        assert_eq!(code, StatusCode::FORBIDDEN);
        assert_eq!(msg, "a browser Origin is required");
        assert!(gh.calls().is_empty());
    }

    #[tokio::test]
    async fn f12_4_a_device_token_is_refused() {
        let gh = FakeGh::printing(false, URL);
        let st = polling();
        let (_, token) = crate::remote::mint(&st, "Pixel").unwrap();
        let (code, msg) = post(
            &st,
            &token,
            Some(OWN),
            body("acme/app", "Dark mode", "Please"),
        )
        .await;
        assert_eq!(code, StatusCode::FORBIDDEN);
        // Approve's own check refused it, not the guard.
        assert_eq!(msg, "not allowed from a device");
        assert!(gh.calls().is_empty());
    }

    // F12.2: the same request twice at once (a double click, two tabs) files one issue;
    // once the first is done, the same text may be sent again.
    #[tokio::test]
    async fn f12_2_the_same_request_in_flight_twice_files_one_issue() {
        let gh = FakeGh::with(false, URL, "sleep 1");
        let st = polling();
        let same = || body("acme/app", "Dark mode", "Please");
        let (a, b) = tokio::join!(ok_post(&st, same()), ok_post(&st, same()));
        let mut codes = [a.0, b.0];
        codes.sort();
        assert_eq!(codes, [StatusCode::CREATED, StatusCode::CONFLICT]);
        assert_eq!(gh.calls().len(), 1);
        let (code, _) = ok_post(&st, same()).await;
        assert_eq!(code, StatusCode::CREATED);
        assert_eq!(gh.calls().len(), 2);
    }

    // F13.6: the route writes one issue and nothing else: no card, no snapshot change.
    #[tokio::test]
    async fn f13_6_a_request_starts_no_card_and_leaves_the_snapshot_alone() {
        let _gh = FakeGh::printing(false, URL);
        let st = polling();
        let before = serde_json::to_string(&st.factory.lock().unwrap()["acme/app"]).unwrap();
        let (code, _) = ok_post(&st, body("acme/app", "Dark mode", "Please")).await;
        assert_eq!(code, StatusCode::CREATED);
        let after = serde_json::to_string(&st.factory.lock().unwrap()["acme/app"]).unwrap();
        assert_eq!(before, after);
        let cards: i64 = st
            .db
            .lock()
            .unwrap()
            .query_row("SELECT COUNT(*) FROM sessions", [], |r| r.get(0))
            .unwrap();
        assert_eq!(cards, 0);
    }
}
