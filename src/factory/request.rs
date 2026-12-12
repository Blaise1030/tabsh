//! New request from the view (F12): `POST /api/factory/request {repo, title, body}`
//! files one GitHub issue labelled `tabsh:factory:request`, as the signed-in
//! `gh` user, in a repo a factory is polling. The loop then takes it by R2,
//! as any writer's request. Everything is checked before `gh` runs, with
//! Approve's own page check ([`super::approve::page_only`]).

use super::gh::{Refusal, gh_write, page_only, refuse};
use super::images::{self, Image};
use super::rules;
use crate::AppState;
use crate::auth::Credential;
use axum::{
    Extension, Json, Router,
    extract::{DefaultBodyLimit, State},
    http::StatusCode,
    middleware::{self, Next},
    response::Response,
    routing::post,
};
use serde::{Deserialize, Serialize};

/// A title's limit, in characters (F12.3).
pub(crate) const TITLE_LIMIT: usize = 256;
/// A body's limit, in bytes (F12.3).
pub(crate) const BODY_LIMIT: usize = 16 * 1024;

/// The route's body limit: 10 MB of images in base64, plus the text (F3.3).
const REQUEST_LIMIT_BYTES: usize = 14 * 1024 * 1024;

pub(crate) fn routes() -> Router<AppState> {
    Router::new().route(
        "/api/factory/request",
        post(request)
            .layer(DefaultBodyLimit::max(REQUEST_LIMIT_BYTES))
            // F12.4 before the body is read: a device or a script never gets 14 MB parsed.
            .layer(middleware::from_fn(page_first)),
    )
}

/// F12.4: Approve's own check, run before the body is read.
async fn page_first(req: axum::extract::Request, next: Next) -> Result<Response, Refusal> {
    let credential = req.extensions().get::<Credential>().cloned().map(Extension);
    page_only(credential.as_ref(), req.headers())?;
    Ok(next.run(req).await)
}

#[derive(Deserialize)]
struct Request {
    repo: String,
    title: String,
    body: String,
    /// Images to store and link under the description (F2.1, F3.1).
    #[serde(default)]
    images: Vec<Image>,
}

#[derive(Serialize)]
struct Created {
    /// The issue `gh` reports, as it printed it.
    url: String,
}

async fn request(
    State(st): State<AppState>,
    Json(req): Json<Request>,
) -> Result<(StatusCode, Json<Created>), Refusal> {
    // F12.4 ran first, in `page_first`. F12.3: everything is checked before `gh` runs; `gh` gets the snapshot's key.
    let repo = polled_repo(&st, &req.repo)?;
    check_text(&req.title, &req.body)?;
    let _claim = InFlight::claim(&repo, &req.title)?;
    // F3.1: every image is checked before any `gh` call.
    let images = images::check(req.images)?;
    let gh_failed = |msg| (StatusCode::BAD_GATEWAY, msg);
    // F2.1, F2.2: the images first, in one commit; then the issue, linking each by that commit.
    // Image requests to one repo take turns, so each commits on the tip the last one left.
    let _turn = match images.is_empty() {
        true => None,
        false => Some(repo_turn(&repo).lock_owned().await),
    };
    let body = if images.is_empty() {
        req.body
    } else {
        let lines = images::commit(&repo, images, now_secs())
            .await
            .map_err(gh_failed)?;
        format!("{}\n\n{}", req.body, lines.join("\n"))
    };
    let out = gh_write(create_args(&repo, &req.title, &body))
        .await
        .map_err(gh_failed)?;
    Ok((
        StatusCode::CREATED,
        Json(Created {
            url: out.trim().to_owned(),
        }),
    ))
}

/// The daemon's clock, in seconds since the epoch: names the images' folder (F2.1).
fn now_secs() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

/// One lock per repo for requests with images: two at once would race for the
/// attachments branch, and GitHub would refuse the second's ref update.
fn repo_turn(repo: &str) -> std::sync::Arc<tokio::sync::Mutex<()>> {
    static TURNS: std::sync::Mutex<
        std::collections::BTreeMap<String, std::sync::Arc<tokio::sync::Mutex<()>>>,
    > = std::sync::Mutex::new(std::collections::BTreeMap::new());
    TURNS
        .lock()
        .unwrap()
        .entry(repo.to_owned())
        .or_default()
        .clone()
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
pub(super) fn breaks_the_line(c: char) -> bool {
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

    // --- Images (factory request images, slice 1) ---

    use crate::factory::gh::tests::Answer;
    use crate::factory::images::tests::{COMMIT, PNG, TIP, existing_branch, new_branch};
    use base64::{Engine, engine::general_purpose::STANDARD};

    fn with_images(title: &str, text: &str, images: &[(&str, &[u8])]) -> serde_json::Value {
        let images: Vec<_> = images
            .iter()
            .map(|(name, bytes)| serde_json::json!({"name": name, "data": STANDARD.encode(bytes)}))
            .collect();
        serde_json::json!({"repo": "acme/app", "title": title, "body": text, "images": images})
    }

    fn created() -> Answer {
        Answer::ok(URL)
    }

    /// The tree call's paths, from its JSON on standard input.
    fn tree_paths(gh: &FakeGh) -> Vec<String> {
        let (n, _) = gh
            .argv()
            .iter()
            .enumerate()
            .rfind(|(_, c)| c.iter().any(|a| a.ends_with("/git/trees")))
            .unwrap();
        let tree: serde_json::Value = serde_json::from_str(&gh.stdin()[n]).unwrap();
        tree["tree"]
            .as_array()
            .unwrap()
            .iter()
            .map(|e| e["path"].as_str().unwrap().to_owned())
            .collect()
    }

    // F3.3 (security review): a device, or a call with no Origin, is refused before its
    // body (up to 14 MB) is read: a body that isn't a request still answers 403.
    #[tokio::test]
    async fn f3_3_a_device_or_a_call_without_an_origin_is_refused_before_the_body_is_read() {
        let gh = FakeGh::scripted(&[]);
        let st = polling();
        let not_a_request = serde_json::json!("not a request");
        let (code, msg) = post(&st, "t0k3n", None, not_a_request.clone()).await;
        assert_eq!(
            (code, msg.as_str()),
            (StatusCode::FORBIDDEN, "a browser Origin is required")
        );
        let (_, token) = crate::remote::mint(&st, "Pixel").unwrap();
        let (code, msg) = post(&st, &token, Some(OWN), not_a_request).await;
        assert_eq!(
            (code, msg.as_str()),
            (StatusCode::FORBIDDEN, "not allowed from a device")
        );
        assert!(gh.argv().is_empty());
    }

    // F2.2, F3.4: the images are committed, then `issue create` gets the description, a blank
    // line and one line per image, linked by the commit; every call stays in the snapshot's repo.
    #[tokio::test]
    async fn f2_2_the_issue_body_is_the_description_then_one_line_per_image() {
        let gh = FakeGh::scripted(&[new_branch(2), vec![created()]].concat());
        let st = polling();
        let title = "refs/heads/main";
        let (code, answer) = ok_post(
            &st,
            with_images(
                title,
                "See below",
                &[("shot.png", PNG), ("refs/heads/main", PNG)],
            ),
        )
        .await;
        assert_eq!(code, StatusCode::CREATED, "{answer}");
        let paths = tree_paths(&gh);
        let dir = paths[0].strip_suffix("/1-shot.png").unwrap();
        assert!(
            dir.len() == "requests/2026-12-13-090507".len() && dir.starts_with("requests/20"),
            "{dir}"
        );
        assert_eq!(paths[1], format!("{dir}/2-main.png"));
        let calls = gh.argv();
        assert_eq!(calls.len(), 7);
        assert_eq!(
            calls[6],
            [
                "issue".to_owned(),
                "create".to_owned(),
                "-R".to_owned(),
                "acme/app".to_owned(),
                format!("--title={title}"),
                format!(
                    "--body=See below\n\n\
                     ![shot.png](https://github.com/acme/app/blob/{COMMIT}/{dir}/1-shot.png?raw=true)\n\
                     ![main.png](https://github.com/acme/app/blob/{COMMIT}/{dir}/2-main.png?raw=true)"
                ),
                "--label".to_owned(),
                "tabsh:factory:request".to_owned(),
            ]
        );
        for call in &calls[..6] {
            let path = call.iter().find(|a| a.starts_with("repos/")).unwrap();
            assert!(path.starts_with("repos/acme/app/git/"), "{call:?}");
        }
    }

    // F2.3: no images (or an empty list) makes no call besides `issue create`.
    #[tokio::test]
    async fn f2_3_an_empty_image_list_makes_only_the_issue_create_call() {
        let gh = FakeGh::scripted(&[created()]);
        let st = polling();
        let (code, msg) = ok_post(&st, with_images("Dark mode", "Please", &[])).await;
        assert_eq!(code, StatusCode::CREATED, "{msg}");
        assert_eq!(
            gh.argv(),
            [[
                "issue",
                "create",
                "-R",
                "acme/app",
                "--title=Dark mode",
                "--body=Please",
                "--label",
                "tabsh:factory:request",
            ]]
        );
    }

    // F3.5: with images, the F12.3 and F12.4 checks still refuse first: nothing is committed.
    #[tokio::test]
    async fn f3_5_with_images_the_existing_checks_refuse_before_any_commit() {
        let gh = FakeGh::scripted(&new_branch(1));
        let st = polling();
        let req = |repo: &str, title: &str| {
            let mut r = with_images(title, "Please", &[("a.png", PNG)]);
            r["repo"] = repo.into();
            r
        };
        let (code, _) = ok_post(&st, req("evil/repo", "Dark mode")).await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
        let (code, _) = ok_post(&st, req("acme/app", "Dark\nmode")).await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
        let (code, _) = post(&st, "t0k3n", None, req("acme/app", "Dark mode")).await;
        assert_eq!(code, StatusCode::FORBIDDEN);
        assert!(gh.argv().is_empty());
    }

    // F3.5: the same request with images while one is being filed: 409 before any commit.
    #[tokio::test]
    async fn f3_5_the_same_request_with_images_in_flight_is_409_before_any_commit() {
        let gh = FakeGh::scripted(&[new_branch(1), vec![created()]].concat());
        let st = polling();
        let same = || with_images("Dark mode", "Please", &[("a.png", PNG)]);
        let held = InFlight::claim("acme/app", "Dark mode").ok().unwrap();
        let (code, msg) = ok_post(&st, same()).await;
        assert_eq!(code, StatusCode::CONFLICT, "{msg}");
        assert!(gh.argv().is_empty());
        drop(held);
        let (code, msg) = ok_post(&st, same()).await;
        assert_eq!(code, StatusCode::CREATED, "{msg}");
    }

    // F2.4 (code review): two image requests to one repo at once take turns, so the
    // second commits on the first's tip instead of racing it for the branch.
    #[tokio::test]
    async fn f2_4_two_image_requests_to_one_repo_take_turns() {
        let script = [
            new_branch(1),
            vec![created()],
            existing_branch(1),
            vec![created()],
        ]
        .concat();
        let gh = FakeGh::scripted(&script);
        let st = polling();
        let (a, b) = tokio::join!(
            ok_post(&st, with_images("First", "Please", &[("a.png", PNG)])),
            ok_post(&st, with_images("Second", "Please", &[("b.png", PNG)])),
        );
        assert_eq!(
            (a.0, b.0),
            (StatusCode::CREATED, StatusCode::CREATED),
            "{a:?} {b:?}"
        );
        let calls = gh.argv();
        assert_eq!(calls.len(), 13);
        assert_eq!(calls[5][..2], ["issue", "create"]);
        assert_eq!(calls[12][..2], ["issue", "create"]);
    }

    // F2.4: an images call that fails answers 502 with gh's message, and files no issue.
    #[tokio::test]
    async fn f2_4_a_failed_images_call_files_no_issue() {
        let mut script = existing_branch(1);
        let last = script.len() - 1;
        script[last] = Answer::fail("gh: Update is not a fast forward (HTTP 422)");
        let gh = FakeGh::scripted(&[script, vec![created()]].concat());
        let st = polling();
        let (code, msg) = ok_post(&st, with_images("Dark mode", "Please", &[("a.png", PNG)])).await;
        assert_eq!(code, StatusCode::BAD_GATEWAY);
        assert_eq!(msg, "gh: Update is not a fast forward (HTTP 422)");
        assert_eq!(gh.argv().len(), 6, "no retry, no issue create");
        assert!(!gh.argv().iter().any(|c| c[0] == "issue"));
    }

    // F2.5: committed, then `issue create` fails: 502 with gh's message; a retry commits again.
    #[tokio::test]
    async fn f2_5_a_failed_issue_create_after_the_commit_is_502_and_a_retry_commits_again() {
        let script = [
            new_branch(1),
            vec![Answer::fail("HTTP 403: Resource not accessible")],
            existing_branch(1),
            vec![created()],
        ]
        .concat();
        let gh = FakeGh::scripted(&script);
        let st = polling();
        let req = || with_images("Dark mode", "Please", &[("a.png", PNG)]);
        let (code, msg) = ok_post(&st, req()).await;
        assert_eq!(code, StatusCode::BAD_GATEWAY);
        assert_eq!(msg, "HTTP 403: Resource not accessible");
        assert_eq!(gh.argv().len(), 6);
        let (code, msg) = ok_post(&st, req()).await;
        assert_eq!(code, StatusCode::CREATED, "{msg}");
        let calls = gh.argv();
        assert_eq!(calls.len(), 13);
        // The retry commits again, its parent the tip its ref read gave.
        assert_eq!(calls[10][3], "repos/acme/app/git/commits");
        let commit: serde_json::Value = serde_json::from_str(&gh.stdin()[10]).unwrap();
        assert_eq!(commit["parents"], serde_json::json!([TIP]));
    }

    // F3.1: each refusal is 400 before any gh call.
    #[tokio::test]
    async fn f3_1_bad_images_are_400_and_never_reach_gh() {
        let gh = FakeGh::scripted(&[]);
        let st = polling();
        let mb = 1024 * 1024;
        let over_five = [PNG, &vec![0u8; 5 * mb + 1 - PNG.len()]].concat();
        let four = [PNG, &vec![0u8; 4 * mb - PNG.len()]].concat();
        // 10 MB and one byte in all: still under the route's body limit in base64.
        let two = [PNG, &vec![0u8; 2 * mb + 1 - PNG.len()]].concat();
        let six: Vec<(&str, &[u8])> = vec![("a.png", PNG); 6];
        for (req, want) in [
            (with_images("t", "b", &six), "at most 5 images"),
            (
                with_images("t", "b", &[("big.png", &over_five)]),
                "big.png is over 5 MB",
            ),
            (
                with_images(
                    "t",
                    "b",
                    &[("a.png", &four), ("b.png", &four), ("c.png", &two)],
                ),
                "the images are over 10 MB in total",
            ),
            (
                serde_json::json!({"repo": "acme/app", "title": "t", "body": "b",
                    "images": [{"name": "x.png", "data": "%%%"}]}),
                "x.png is not valid base64",
            ),
            (
                with_images("t", "b", &[("x.svg", b"<svg/>")]),
                "x.svg is not a PNG, JPEG, GIF or WebP image",
            ),
        ] {
            let (code, msg) = ok_post(&st, req).await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{msg}");
            assert_eq!(msg, want);
        }
        assert!(gh.argv().is_empty());
    }

    // F3.3: 10 MB of images (base64, plus the text) fits the route's 14 MB body limit; a body
    // just under it reaches the checks, and one over it is refused unread, before gh runs.
    #[tokio::test]
    async fn f3_3_the_body_limit_is_14_mb() {
        let gh = FakeGh::scripted(&[new_branch(2), vec![created()]].concat());
        let st = polling();
        let five_mb = [PNG, &vec![0u8; 5 * 1024 * 1024 - PNG.len()]].concat();
        let (code, msg) = ok_post(
            &st,
            with_images("t", "b", &[("a.png", &five_mb), ("b.png", &five_mb)]),
        )
        .await;
        assert_eq!(code, StatusCode::CREATED, "{msg}");
        let calls = gh.argv().len();
        let pad = |n: usize| {
            serde_json::json!({"repo": "acme/app", "title": "t", "body": "b",
                "images": [{"name": "a.png", "data": "%".repeat(n)}]})
        };
        let limit = 14 * 1024 * 1024;
        let overhead = pad(0).to_string().len();
        let (code, msg) = ok_post(&st, pad(limit - overhead)).await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "reached the checks: {msg}");
        let (code, _) = ok_post(&st, pad(limit - overhead + 1)).await;
        assert_eq!(code, StatusCode::PAYLOAD_TOO_LARGE);
        assert_eq!(gh.argv().len(), calls);
    }

    // F3.5: the 16 KB limit counts the typed text only, not the image lines.
    #[tokio::test]
    async fn f3_5_a_16_kb_description_with_images_is_accepted() {
        let gh = FakeGh::scripted(&[new_branch(1), vec![created()]].concat());
        let st = polling();
        let text = "b".repeat(16 * 1024);
        let (code, msg) = ok_post(&st, with_images("Dark mode", &text, &[("a.png", PNG)])).await;
        assert_eq!(code, StatusCode::CREATED, "{msg}");
        let body = gh.argv()[5]
            .iter()
            .find_map(|a| a.strip_prefix("--body="))
            .map(str::to_owned)
            .unwrap();
        assert!(
            body.starts_with(&format!("{text}\n\n![a.png](")),
            "{}",
            &body[16 * 1024..]
        );
    }
}
