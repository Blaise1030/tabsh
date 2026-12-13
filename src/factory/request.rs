//! New request from the view (F12): `POST /api/factory/request {repo, title, body}`
//! files one GitHub issue labelled `tabsh:factory:request`, as the signed-in
//! `gh` user, in a repo a factory is polling. The loop then takes it by R2,
//! as any writer's request. Everything is checked before `gh` runs, with
//! Approve's own page check ([`super::approve::page_only`]).

use super::gh::{Refusal, WriteError, gh_write, gh_write_within, page_only, refuse};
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
    /// Images to upload under the description (images F2.1, F3.1).
    #[serde(default)]
    images: Vec<Image>,
}

#[derive(Serialize)]
struct Created {
    /// The issue `gh` reports, as it printed it.
    url: String,
    /// `gh` filed the issue but some images may not have uploaded (images F2.5).
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    partial: bool,
}

async fn request(
    State(st): State<AppState>,
    Json(req): Json<Request>,
) -> Result<(StatusCode, Json<Created>), Refusal> {
    // F12.4 ran first, in `page_first`. F12.3: everything is checked before `gh` runs; `gh` gets the snapshot's key.
    let repo = polled_repo(&st, &req.repo)?;
    check_text(&req.title, &req.body)?;
    let claim = InFlight::claim(&repo, &req.title)?;
    // F3.1: every image is checked before any `gh` call.
    let images = images::check(req.images)?;
    let parent = images::staging_parent(&st.db_path);
    // Filed on its own task, which holds the claim and any staging folder until `gh` is done:
    // a request dropped mid-call (its tab closed) neither frees the claim nor pulls its images
    // from under `gh` (images F2.1, F3.4).
    tokio::spawn(async move {
        let _claim = claim;
        if !images.is_empty() {
            let parent = parent.map_err(|_| staging_failed())?;
            let (url, partial) = file_with_images(
                &repo,
                &req.title,
                &req.body,
                images,
                &parent,
                ATTACH_TIMEOUT,
            )
            .await?;
            return Ok((StatusCode::CREATED, Json(Created { url, partial })));
        }
        let out = gh_write(create_args(&repo, &req.title, &req.body))
            .await
            .map_err(|msg| (StatusCode::BAD_GATEWAY, msg))?;
        Ok((
            StatusCode::CREATED,
            Json(Created {
                url: out.trim().to_owned(),
                partial: false,
            }),
        ))
    })
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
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
    if title.chars().any(super::breaks_the_line) {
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

/// How long the `gh issue create` with images may take: it uploads up to 10 MB
/// (images F3.4). Other writes keep [`super::gh::GH_TIMEOUT`].
const ATTACH_TIMEOUT: std::time::Duration = std::time::Duration::from_secs(120);

/// The answer when the images can't be written to their staging folder.
fn staging_failed() -> Refusal {
    (
        StatusCode::INTERNAL_SERVER_ERROR,
        "could not stage the images".to_owned(),
    )
}

/// What a `gh` before 2.99.0, which has no `--attach`, gets in place of its own words (images F2.6).
const OLD_GH: &str = "Attaching images needs gh 2.99.0 or later.";

/// Images F2.1 to F2.6: stages the images and body in a new folder under `parent`, runs
/// the F12.2 `gh issue create` there with `--body-file` and one `--attach` per image,
/// stopped after `limit`, and removes the folder whatever happened. Answers the issue's
/// URL, and whether some images may not have uploaded (a non-zero exit that printed it).
async fn file_with_images(
    repo: &str,
    title: &str,
    body: &str,
    images: Vec<images::Checked>,
    parent: &std::path::Path,
    limit: std::time::Duration,
) -> Result<(String, bool), Refusal> {
    let (parent_owned, body_owned) = (parent.to_owned(), body.to_owned());
    let staged =
        tokio::task::spawn_blocking(move || images::stage(&parent_owned, &body_owned, &images))
            .await
            .map_err(|e| e.to_string())
            .and_then(|r| r.map_err(|e| e.to_string()))
            .map_err(|e| {
                // The daemon's log has the cause; the page gets fixed words, not the folder's path.
                eprintln!("tabsh: could not stage a request's images: {e}");
                staging_failed()
            })?;
    let result = gh_write_within(
        attach_args(repo, title, staged.files()),
        Some(staged.dir()),
        limit,
    )
    .await;
    drop(staged);
    let gh_failed = |msg: String| (StatusCode::BAD_GATEWAY, msg);
    match result {
        Ok(out) => Ok((
            issue_url(&out).unwrap_or_else(|| out.trim().to_owned()),
            false,
        )),
        Err(WriteError::Failed { message, stdout }) => match issue_url(&stdout) {
            Some(url) => Ok((url, true)),
            None if message.contains("unknown flag: --attach") => Err(gh_failed(OLD_GH.to_owned())),
            None => Err(gh_failed(message)),
        },
        Err(timed_out) => Err(gh_failed(format!(
            "{}: the issue may have been filed, so check {repo} before clicking Create again",
            timed_out.message(limit)
        ))),
    }
}

/// The issue URL in `gh issue create`'s stdout: a line `https://…/issues/<number>`.
fn issue_url(stdout: &str) -> Option<String> {
    stdout
        .lines()
        .map(str::trim)
        .find(|line| {
            line.starts_with("https://")
                && line
                    .rsplit_once("/issues/")
                    .is_some_and(|(_, n)| !n.is_empty() && n.chars().all(|c| c.is_ascii_digit()))
        })
        .map(str::to_owned)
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

/// F12.2's argv with images (images F2.1): `--body-file=./body.md` in place of
/// `--body=`, then one `--attach=./<k>-<name>` per image, in order, each relative to
/// the staging folder it runs in.
fn attach_args(repo: &str, title: &str, files: &[String]) -> Vec<String> {
    let mut args = vec![
        "issue".to_owned(),
        "create".to_owned(),
        "-R".to_owned(),
        repo.to_owned(),
        format!("--title={title}"),
        "--body-file=./body.md".to_owned(),
    ];
    args.extend(files.iter().map(|f| format!("--attach={f}")));
    args.extend(["--label".to_owned(), rules::label("request")]);
    args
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
    use crate::factory::images::tests::PNG;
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

    // F2.3: no images (or an empty list) makes no call besides `issue create`, in no working
    // folder of its own.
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
        assert_eq!(
            gh.cwds(),
            [std::env::current_dir().unwrap().canonicalize().unwrap()]
        );
    }

    // F3.5: with images, the F12.3 and F12.4 checks still refuse first: gh never runs.
    #[tokio::test]
    async fn f3_5_with_images_the_existing_checks_refuse_before_any_gh_call() {
        let gh = FakeGh::scripted(&[created()]);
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
        // With images that are refused too, the request's own checks still answer first.
        let mut both = with_images("Dark\nmode", "Please", &[("a.png", PNG); 6]);
        both["repo"] = "evil/repo".into();
        let (code, msg) = ok_post(&st, both.clone()).await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
        assert!(msg.starts_with("no factory is polling that repo"), "{msg}");
        both["repo"] = "acme/app".into();
        let (_, msg) = ok_post(&st, both).await;
        assert_eq!(msg, "the title must be one line of text");
        let (code, _) = post(&st, "t0k3n", None, req("acme/app", "Dark mode")).await;
        assert_eq!(code, StatusCode::FORBIDDEN);
        assert!(gh.argv().is_empty());
    }

    // F3.5: the same request with images while one is being filed: 409 before any gh call.
    #[tokio::test]
    async fn f3_5_the_same_request_with_images_in_flight_is_409_before_any_gh_call() {
        let gh = FakeGh::scripted(&[created()]);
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
        let gh = FakeGh::scripted(&[created()]);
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
        let gh = FakeGh::scripted(&[created()]);
        let st = polling();
        let text = "b".repeat(16 * 1024);
        let (code, msg) = ok_post(&st, with_images("Dark mode", &text, &[("a.png", PNG)])).await;
        assert_eq!(code, StatusCode::CREATED, "{msg}");
        let body = String::from_utf8(gh.seen(1)["body.md"].clone()).unwrap();
        assert_eq!(body, format!("{text}\n\n![a.png](./1-a.png)"));
    }

    const GIF: &[u8] = b"GIF89a....";

    fn args(a: &[&str]) -> Vec<String> {
        a.iter().map(|s| (*s).to_owned()).collect()
    }

    // F2.1, F2.2: one `gh issue create`, run in a new folder beside the database that holds the
    // images as `<k>-<name>` and body.md; `--body-file=./body.md` in place of `--body=`, one
    // `--attach` per image in order, the title, repo and label as today; the answer is the URL
    // gh printed; the folder is gone afterwards.
    #[tokio::test]
    async fn f2_1_images_are_staged_and_attached_from_a_folder_beside_the_database() {
        let gh = FakeGh::scripted(&[created()]);
        let st = polling();
        let (code, answer) = ok_post(
            &st,
            with_images(
                "Mockups",
                "See below",
                &[("shot.png", PNG), ("../anim.gif", GIF)],
            ),
        )
        .await;
        assert_eq!(code, StatusCode::CREATED, "{answer}");
        assert_eq!(
            serde_json::from_str::<serde_json::Value>(&answer).unwrap(),
            serde_json::json!({"url": "https://github.com/acme/app/issues/12"})
        );
        assert_eq!(
            gh.argv(),
            [args(&[
                "issue",
                "create",
                "-R",
                "acme/app",
                "--title=Mockups",
                "--body-file=./body.md",
                "--attach=./1-shot.png",
                "--attach=./2-anim.gif",
                "--label",
                "tabsh:factory:request",
            ])]
        );
        let cwd = &gh.cwds()[0];
        // A random name under `request-images/` (where that is: `staging_parent`'s own test).
        let parent = cwd.parent().unwrap().file_name().unwrap().to_str().unwrap();
        assert!(parent.ends_with("request-images"), "{cwd:?}");
        let name = cwd.file_name().unwrap().to_str().unwrap();
        assert!(
            name.len() == 32 && name.chars().all(|c| c.is_ascii_hexdigit()),
            "{name}"
        );
        let seen = gh.seen(1);
        assert_eq!(
            seen.keys().collect::<Vec<_>>(),
            ["1-shot.png", "2-anim.gif", "body.md"]
        );
        assert_eq!(seen["1-shot.png"], PNG);
        assert_eq!(seen["2-anim.gif"], GIF);
        assert_eq!(
            seen["body.md"],
            b"See below\n\n![shot.png](./1-shot.png)\n![anim.gif](./2-anim.gif)"
        );
        assert!(!cwd.exists(), "the staging folder is removed after success");
    }

    // F2.4, F2.1: gh exits non-zero with no URL: 502 with gh's own message, one call (no
    // retry), and the staging folder is removed.
    #[tokio::test]
    async fn f2_4_a_failure_without_a_url_is_502_with_gh_s_message() {
        let gh = FakeGh::scripted(&[Answer::fail("HTTP 403: Resource not accessible\n")]);
        let st = polling();
        let (code, msg) = ok_post(&st, with_images("Dark mode", "Please", &[("a.png", PNG)])).await;
        assert_eq!(
            (code, msg.as_str()),
            (StatusCode::BAD_GATEWAY, "HTTP 403: Resource not accessible")
        );
        assert_eq!(gh.argv().len(), 1);
        assert!(!gh.cwds()[0].exists(), "removed after a failure");
    }

    // F2.1, F3.4 (code review): a request dropped mid-call (its tab closed) keeps its staging
    // folder, and its claim, until gh is done; then the folder goes.
    #[tokio::test]
    async fn f2_1_a_request_dropped_mid_call_keeps_its_folder_and_claim_until_gh_is_done() {
        let gh = FakeGh::with(
            false,
            URL,
            r#"pwd -P > "$LOG.cwd"; sleep 1; ls > "$LOG.seen""#,
        );
        let st = polling();
        let req = || with_images("Dropped", "Please", &[("a.png", PNG)]);
        let dropped =
            tokio::time::timeout(std::time::Duration::from_millis(300), ok_post(&st, req())).await;
        assert!(dropped.is_err(), "still being filed");
        let (code, msg) = ok_post(&st, req()).await;
        assert_eq!(code, StatusCode::CONFLICT, "{msg}");
        let started = std::time::Instant::now();
        while gh.calls().is_empty() {
            assert!(started.elapsed() < std::time::Duration::from_secs(5));
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
        let seen = std::fs::read_to_string(gh.path("calls.seen")).unwrap();
        assert_eq!(seen.lines().collect::<Vec<_>>(), ["1-a.png", "body.md"]);
        let cwd = std::fs::read_to_string(gh.path("calls.cwd")).unwrap();
        let cwd = std::path::Path::new(cwd.trim());
        while cwd.exists() {
            assert!(
                started.elapsed() < std::time::Duration::from_secs(5),
                "removed once gh is done"
            );
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
    }

    // F3.4 (code review): images that can't be staged (a symlink planted as `request-images/`)
    // are a 500 in fixed words, without the data folder's path; gh never runs.
    #[tokio::test]
    async fn f3_4_a_staging_failure_is_500_without_the_folder_s_path() {
        let gh = FakeGh::scripted(&[created()]);
        let root = crate::test_support::scratch();
        let outside = crate::test_support::scratch();
        let parent = root.join("request-images");
        std::os::unix::fs::symlink(&outside, &parent).unwrap();
        let images = images::check(vec![images::Image {
            name: "a.png".into(),
            data: STANDARD.encode(PNG),
        }])
        .ok()
        .unwrap();
        let err = file_with_images("acme/app", "t", "b", images, &parent, ATTACH_TIMEOUT)
            .await
            .unwrap_err();
        assert_eq!(
            err,
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                "could not stage the images".to_owned()
            )
        );
        assert!(gh.argv().is_empty());
    }

    // F2.2 (code review): a call that worked but printed more than the URL answers the URL alone.
    #[tokio::test]
    async fn f2_2_a_success_answers_the_issue_url_alone() {
        let _gh = FakeGh::scripted(&[Answer::ok(
            "Creating issue in acme/app\n\nhttps://github.com/acme/app/issues/12\n",
        )]);
        let st = polling();
        let (code, answer) =
            ok_post(&st, with_images("Dark mode", "Please", &[("a.png", PNG)])).await;
        assert_eq!(code, StatusCode::CREATED, "{answer}");
        assert_eq!(
            serde_json::from_str::<serde_json::Value>(&answer).unwrap(),
            serde_json::json!({"url": "https://github.com/acme/app/issues/12"})
        );
    }

    // F2.4: gh exits non-zero having printed something other than an issue URL on stdout: still
    // 502 with gh's message, not a partial success.
    #[tokio::test]
    async fn f2_4_a_failure_with_other_text_on_stdout_is_502() {
        let _gh = FakeGh::scripted(&[Answer::exit(
            "Creating issue in acme/app\n\nhttps://github.com/acme/app/pull/3\n",
            "HTTP 403: Resource not accessible\n",
            1,
        )]);
        let st = polling();
        let (code, msg) = ok_post(&st, with_images("Dark mode", "Please", &[("a.png", PNG)])).await;
        assert_eq!(
            (code, msg.as_str()),
            (StatusCode::BAD_GATEWAY, "HTTP 403: Resource not accessible")
        );
    }

    // F2.4, F2.1: the call stopped at its limit says the issue may have been filed, and the
    // staging folder is removed.
    #[tokio::test]
    async fn f2_4_a_timeout_says_the_issue_may_have_been_filed() {
        let _gh = FakeGh::with(false, URL, "sleep 5");
        let parent = crate::test_support::scratch().join("request-images");
        let images = images::check(vec![images::Image {
            name: "a.png".into(),
            data: STANDARD.encode(PNG),
        }])
        .ok()
        .unwrap();
        let started = std::time::Instant::now();
        let err = file_with_images(
            "acme/app",
            "Dark mode",
            "Please",
            images,
            &parent,
            std::time::Duration::from_millis(300),
        )
        .await
        .unwrap_err();
        assert!(started.elapsed() < std::time::Duration::from_secs(4));
        assert_eq!(
            err,
            (
                StatusCode::BAD_GATEWAY,
                "gh: timed out after 1 s: the issue may have been filed, so check acme/app \
                 before clicking Create again"
                    .to_owned()
            )
        );
        assert_eq!(
            std::fs::read_dir(&parent).unwrap().count(),
            0,
            "removed after a timeout"
        );
    }

    // F2.5: gh exits non-zero but printed an issue URL (some uploads failed): 201 with that
    // URL and `partial: true`, and one call in all.
    #[tokio::test]
    async fn f2_5_a_non_zero_exit_with_a_url_is_created_and_partial() {
        let gh = FakeGh::scripted(&[Answer::exit(
            URL,
            "failed to upload ./2-b.png: HTTP 502\n",
            1,
        )]);
        let st = polling();
        let (code, answer) = ok_post(
            &st,
            with_images("Dark mode", "Please", &[("a.png", PNG), ("b.png", PNG)]),
        )
        .await;
        assert_eq!(code, StatusCode::CREATED, "{answer}");
        assert_eq!(
            serde_json::from_str::<serde_json::Value>(&answer).unwrap(),
            serde_json::json!({"url": "https://github.com/acme/app/issues/12", "partial": true})
        );
        assert_eq!(gh.argv().len(), 1);
    }

    // F2.6: a gh older than 2.99.0 refuses `--attach`: the answer names the version needed, in
    // place of gh's message, and no `gh --version` runs.
    #[tokio::test]
    async fn f2_6_an_old_gh_gets_the_version_message() {
        let gh = FakeGh::scripted(&[Answer::exit(
            "",
            "unknown flag: --attach\n\nUsage:  gh issue create [flags]\n",
            1,
        )]);
        let st = polling();
        let (code, msg) = ok_post(&st, with_images("Dark mode", "Please", &[("a.png", PNG)])).await;
        assert_eq!(
            (code, msg.as_str()),
            (
                StatusCode::BAD_GATEWAY,
                "Attaching images needs gh 2.99.0 or later."
            )
        );
        let calls = gh.argv();
        assert_eq!(calls.len(), 1);
        assert!(!calls[0].iter().any(|a| a == "--version"));
    }

    // F3.4: a title or image names holding `../`, `#`, a ref or a flag reach gh only as
    // `<k>-<name>` files and one `--title=` argument, in the snapshot's repo.
    #[tokio::test]
    async fn f3_4_odd_names_and_titles_reach_gh_only_as_k_name_files() {
        let gh = FakeGh::scripted(&[created()]);
        let st = polling();
        let title = "refs/heads/main#../x --repo=evil/repo";
        let (code, msg) = ok_post(
            &st,
            with_images(
                title,
                "b",
                &[
                    ("../../.github/workflows/x#y.png", PNG),
                    ("refs/heads/main", PNG),
                    ("--repo=evil/repo", PNG),
                ],
            ),
        )
        .await;
        assert_eq!(code, StatusCode::CREATED, "{msg}");
        assert_eq!(
            gh.argv(),
            [args(&[
                "issue",
                "create",
                "-R",
                "acme/app",
                &format!("--title={title}"),
                "--body-file=./body.md",
                "--attach=./1-x_y.png",
                "--attach=./2-main.png",
                "--attach=./3-repo.png",
                "--label",
                "tabsh:factory:request",
            ])]
        );
        assert_eq!(
            gh.seen(1).keys().collect::<Vec<_>>(),
            ["1-x_y.png", "2-main.png", "3-repo.png", "body.md"]
        );
    }

    // F3.4: the call with attachments is stopped at 120 s; other writes keep 30 s.
    #[test]
    fn f3_4_the_call_with_images_is_stopped_at_120_s_and_other_writes_at_30_s() {
        assert_eq!(ATTACH_TIMEOUT, std::time::Duration::from_secs(120));
        assert_eq!(
            super::super::gh::GH_TIMEOUT,
            std::time::Duration::from_secs(30)
        );
    }
}
