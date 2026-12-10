//! `tabsh pr add <url>`: attaches a pull request to the card of the terminal
//! it runs in. The daemon checks the URL and asks `gh` about it; its refusal
//! is printed as is. `tabsh pr remove <url>` detaches one the card holds; the
//! PR on GitHub is untouched.

use super::daemon::{Env, request_with};
use std::time::Duration;

pub(super) const HELP: &str = "usage: tabsh pr add <url> | tabsh pr remove <url>
  add     Attach the pull request at <url> to this terminal's card. `gh pr view`
          checks it; the card shows its state on the board.
  remove  Detach it from the card. The pull request on GitHub is untouched.";

/// `gh` answers over the network: wait for it longer than for a status change.
const GH_TIMEOUT: Duration = Duration::from_secs(30);

/// `s` percent-encoded for a query string, as the page's `encodeURIComponent`.
fn query_value(s: &str) -> String {
    s.bytes()
        .map(|b| match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                (b as char).to_string()
            }
            _ => format!("%{b:02X}"),
        })
        .collect()
}

pub(super) fn run(args: &[String], env: &Env) -> Result<String, String> {
    let (remove, url) = match args {
        [verb, url] if verb == "add" => (false, url),
        [verb, url] if verb == "remove" => (true, url),
        _ => {
            return Err(format!(
                "expected `pr add <url>` or `pr remove <url>`\n{HELP}"
            ));
        }
    };
    let id = env
        .session
        .as_deref()
        .ok_or("not inside a tabsh terminal (TABSH_SESSION_ID is not set)")?;
    if !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') {
        return Err(format!("odd TABSH_SESSION_ID '{id}'"));
    }
    if remove {
        let path = format!("/api/sessions/{id}/prs?url={}", query_value(url));
        let answer = request_with(env, "DELETE", &path, None, GH_TIMEOUT)?;
        let json: serde_json::Value = serde_json::from_str(&answer.body).unwrap_or_default();
        return match (answer.code, json["error"].as_str()) {
            (200, _) => Ok(format!("detached {}", url.trim_end_matches('/'))),
            (404, Some("no such card")) => Err("this terminal's card no longer exists".into()),
            (_, Some(e)) => Err(e.to_owned()),
            (code, None) => Err(format!("the daemon answered {code}")),
        };
    }
    let body = serde_json::json!({ "url": url }).to_string();
    let answer = request_with(
        env,
        "POST",
        &format!("/api/sessions/{id}/prs"),
        Some(&body),
        GH_TIMEOUT,
    )?;
    let json: serde_json::Value = serde_json::from_str(&answer.body).unwrap_or_default();
    match answer.code {
        200 => {
            // The one typed, as gh reports it (no trailing `/`), else the last added.
            let held: Vec<&serde_json::Value> =
                json["prs"].as_array().into_iter().flatten().collect();
            let typed = url.trim_end_matches('/');
            let pr = held
                .iter()
                .find(|p| p["url"] == typed)
                .or(held.last())
                .map(|p| (*p).clone())
                .unwrap_or_default();
            Ok(format!(
                "attached #{} ({}): {}",
                pr["number"],
                pr["state"].as_str().unwrap_or_default(),
                pr["url"].as_str().unwrap_or(url)
            ))
        }
        404 => Err("this terminal's card no longer exists".into()),
        code => Err(json["error"]
            .as_str()
            .map_or_else(|| format!("the daemon answered {code}"), str::to_owned)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{sessions::store, state::router, test_support::test_state};

    fn env(session: Option<&str>, url: &str, token: &str) -> Env {
        Env {
            session: session.map(String::from),
            url: url.into(),
            token: Some(token.into()),
            agent: None,
            conversation: None,
        }
    }
    fn args(s: &str) -> Vec<String> {
        s.split_whitespace().map(String::from).collect()
    }

    // F1.7: outside a tabsh terminal there is no card to attach to.
    #[test]
    fn outside_a_tabsh_terminal_it_says_so() {
        let e = env(None, "http://127.0.0.1:9", "t");
        assert_eq!(
            run(&args("add https://github.com/o/r/pull/7"), &e),
            Err("not inside a tabsh terminal (TABSH_SESSION_ID is not set)".into())
        );
        assert_eq!(super::super::report("pr", run(&args("add x"), &e)), 1);
    }

    #[test]
    fn it_needs_add_or_remove_and_one_url() {
        let e = env(Some("x"), "http://127.0.0.1:9", "t");
        for bad in [
            "",
            "add",
            "add a b",
            "remove",
            "remove a b",
            "detach https://github.com/o/r/pull/7",
        ] {
            assert!(run(&args(bad), &e).is_err(), "{bad}");
        }
    }

    // F1.6 through the daemon: its refusal is what the CLI prints.
    #[tokio::test(flavor = "multi_thread")]
    async fn the_daemons_refusal_is_the_error() {
        let st = test_state();
        let card = store::insert_session(&st.db.lock().unwrap(), None).unwrap();
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        let app = router(st.clone());
        tokio::spawn(async move {
            axum::serve(
                listener,
                app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
            )
            .await
        });
        let token = st.token.to_string();
        let out = tokio::task::spawn_blocking(move || {
            let e = env(Some(&card.id), &url, &token);
            (
                run(&args("add not-a-url"), &e),
                run(
                    &args("add https://github.com/o/r/pull/7"),
                    &env(Some("gone"), &e.url, &token),
                ),
            )
        })
        .await
        .unwrap();
        assert_eq!(out.0, Err("not a pull request URL".into()));
        assert_eq!(out.1, Err("this terminal's card no longer exists".into()));
    }

    // F1.5: what `gh` says when it cannot view the PR is what the CLI prints,
    // and the run exits 1.
    #[tokio::test(flavor = "multi_thread")]
    #[allow(clippy::await_holding_lock)]
    async fn gh_s_reason_is_the_error_and_exits_1() {
        use std::os::unix::fs::PermissionsExt;
        let _g = crate::test_support::GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let gh = dir.join("gh");
        std::fs::write(
            &gh,
            "#!/bin/sh\nif [ \"$1\" = auth ]; then exit 0; fi\necho 'GraphQL: Could not resolve to a PullRequest with the number of 9.' >&2\nexit 1\n",
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        // SAFETY: GH_ENV serialises TABSH_GH across the tests that set it.
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = test_state();
        let card = store::insert_session(&st.db.lock().unwrap(), None).unwrap();
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        let app = router(st.clone());
        tokio::spawn(async move {
            axum::serve(
                listener,
                app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
            )
            .await
        });
        let token = st.token.to_string();
        let out = tokio::task::spawn_blocking(move || {
            let e = env(Some(&card.id), &url, &token);
            let args = args("add https://github.com/o/r/pull/9");
            (run(&args, &e), super::super::report("pr", run(&args, &e)))
        })
        .await
        .unwrap();
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(
            out.0,
            Err("GraphQL: Could not resolve to a PullRequest with the number of 9.".into())
        );
        assert_eq!(out.1, 1);
    }

    /// A daemon on a loopback port, serving `st`; its base URL.
    async fn serve(st: &crate::AppState) -> String {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let url = format!("http://{}", listener.local_addr().unwrap());
        let app = router(st.clone());
        tokio::spawn(async move {
            axum::serve(
                listener,
                app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
            )
            .await
        });
        url
    }

    // F4.2, F4.3: `pr remove` detaches a PR the card holds and exits 0; a URL
    // it does not hold is the daemon's "not attached to this card", exit 1,
    // and the card holds what it held.
    #[tokio::test(flavor = "multi_thread")]
    async fn remove_detaches_a_held_pr_and_refuses_one_not_held() {
        let st = test_state();
        let card = store::insert_session(&st.db.lock().unwrap(), None).unwrap();
        for n in [7, 8] {
            let pr = crate::sessions::CardPr {
                url: format!("https://github.com/o/r/pull/{n}"),
                number: n,
                title: String::new(),
                head: format!("b{n}"),
                state: "open".into(),
            };
            assert!(store::add_pr(&st.db.lock().unwrap(), &card.id, &pr).unwrap());
        }
        let url = serve(&st).await;
        let token = st.token.to_string();
        let id = card.id.clone();
        let out = tokio::task::spawn_blocking(move || {
            let e = env(Some(&id), &url, &token);
            let remove = |u: &str| run(&args(&format!("remove {u}")), &e);
            let first = remove("https://github.com/o/r/pull/7");
            let first_exit = super::super::report("pr", first.clone());
            let again = remove("https://github.com/o/r/pull/7");
            let again_exit = super::super::report("pr", again.clone());
            let gone = run(
                &args("remove https://github.com/o/r/pull/8"),
                &env(Some("gone"), &url, &token),
            );
            (first, first_exit, again, again_exit, gone)
        })
        .await
        .unwrap();
        assert_eq!(out.0, Ok("detached https://github.com/o/r/pull/7".into()));
        assert_eq!(out.1, 0);
        assert_eq!(out.2, Err("not attached to this card".into()));
        assert_eq!(out.3, 1);
        assert_eq!(out.4, Err("this terminal's card no longer exists".into()));
        let held: Vec<String> = store::prs(&st.db.lock().unwrap(), &card.id)
            .unwrap()
            .into_iter()
            .map(|p| p.url)
            .collect();
        assert_eq!(held, vec!["https://github.com/o/r/pull/8".to_owned()]);
    }
}
