//! `tabsh tag add <tag>…` / `tabsh tag remove <tag>…`: changes the tags of
//! the card of the terminal it runs in, or of the card `--card` names. The
//! daemon adds and removes them under one lock, so a change made on the board
//! meanwhile stays.

use super::daemon::{Env, request};

pub(super) const HELP: &str = "usage: tabsh tag add|remove [--card <id>] <tag>…
  add     Tag this terminal's card: each tag after its own, a comma list read
          as several (a,b). The board shows them at once.
  remove  Take those tags off it.
  --card <id>   the card to change instead (an id from `tabsh list`)

Prints the card's tags after the change.";

pub(super) fn run(args: &[String], env: &Env) -> Result<String, String> {
    let mut it = args.iter();
    let add = match it.next().map(String::as_str) {
        Some("add") => true,
        Some("remove") => false,
        _ => return Err(format!("expected `tag add` or `tag remove`\n{HELP}")),
    };
    let (mut card, mut tags) = (None, Vec::new());
    while let Some(a) = it.next() {
        match a.as_str() {
            "--card" => card = Some(it.next().ok_or("--card needs a value")?.clone()),
            flag if flag.starts_with("--") => return Err(format!("unexpected argument '{flag}'")),
            // As the page reads a typed list: each comma-separated tag.
            tag => tags.extend(tag.split(',').map(str::to_owned)),
        }
    }
    if tags.iter().all(|t| t.trim().is_empty()) {
        return Err(format!("name at least one tag\n{HELP}"));
    }
    let id = match card {
        Some(id) => id,
        None => env
            .session
            .clone()
            .ok_or("not inside a tabsh terminal (TABSH_SESSION_ID is not set): give --card <id>")?,
    };
    if !id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-') {
        return Err(format!("odd card id '{id}'"));
    }
    let body = if add {
        serde_json::json!({ "add": tags })
    } else {
        serde_json::json!({ "remove": tags })
    };
    let answer = request(
        env,
        "PATCH",
        &format!("/api/sessions/{id}/tags"),
        Some(&body.to_string()),
    )?;
    let json: serde_json::Value = serde_json::from_str(&answer.body).unwrap_or_default();
    match (answer.code, json["error"].as_str()) {
        (200, _) => {
            let held: Vec<&str> = json["tags"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(|t| t.as_str())
                .collect();
            Ok(if held.is_empty() {
                "no tags".into()
            } else {
                format!("tags: {}", held.join(", "))
            })
        }
        (404, _) => Err(format!("no card '{id}'")),
        (401 | 403, _) => Err("the daemon refused this tabsh's token".into()),
        (_, Some(e)) => Err(e.to_owned()),
        (code, None) => Err(format!("the daemon answered {code}")),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{state::router, test_support::test_state};

    fn args(v: &[&str]) -> Vec<String> {
        v.iter().map(|s| s.to_string()).collect()
    }
    fn env(url: &str, session: Option<&str>) -> Env {
        Env {
            session: session.map(str::to_owned),
            url: url.into(),
            token: Some("t0k3n".into()),
            agent: None,
            conversation: None,
        }
    }

    #[test]
    fn it_needs_a_verb_a_tag_and_a_card() {
        let e = env("http://127.0.0.1:1", None);
        assert!(run(&args(&[]), &e).unwrap_err().contains("tag add"));
        assert!(
            run(&args(&["rename", "a"]), &e)
                .unwrap_err()
                .contains("tag add")
        );
        assert!(
            run(&args(&["add"]), &e)
                .unwrap_err()
                .contains("at least one tag")
        );
        assert!(
            run(&args(&["add", " , "]), &e)
                .unwrap_err()
                .contains("at least one tag")
        );
        assert!(
            run(&args(&["add", "--nope", "a"]), &e)
                .unwrap_err()
                .contains("--nope")
        );
        assert!(
            run(&args(&["add", "--card"]), &e)
                .unwrap_err()
                .contains("needs a value")
        );
        assert!(
            run(&args(&["add", "a"]), &e)
                .unwrap_err()
                .contains("TABSH_SESSION_ID"),
            "outside a terminal, a card must be named"
        );
        assert!(
            run(&args(&["add", "--card", "../x", "a"]), &e)
                .unwrap_err()
                .contains("odd card id")
        );
    }

    #[tokio::test(flavor = "multi_thread")]
    async fn it_adds_and_removes_this_terminals_card_or_the_one_named() {
        let st = test_state();
        let (mine, other) = {
            let db = st.db.lock().unwrap();
            let card = || {
                crate::sessions::store::insert_card(&db, &Default::default())
                    .unwrap()
                    .id
            };
            (card(), card())
        };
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
        let (m, o) = (mine.clone(), other.clone());
        let outs = tokio::task::spawn_blocking(move || {
            let e = env(&url, Some(&m));
            [
                run(&args(&["add", "copilot", "urgent,review"]), &e),
                run(&args(&["remove", "urgent"]), &e),
                run(&args(&["add", "--card", &o, "later"]), &e),
                run(&args(&["remove", "later", "--card", &o]), &e),
                run(&args(&["add", "--card", "gone", "x"]), &e),
            ]
        })
        .await
        .unwrap();
        assert_eq!(outs[0].as_deref(), Ok("tags: copilot, urgent, review"));
        assert_eq!(outs[1].as_deref(), Ok("tags: copilot, review"));
        assert_eq!(outs[2].as_deref(), Ok("tags: later"));
        assert_eq!(outs[3].as_deref(), Ok("no tags"));
        assert_eq!(outs[4].clone(), Err("no card 'gone'".to_owned()));
        let db = st.db.lock().unwrap();
        assert_eq!(
            crate::sessions::store::tags(&db, &mine).unwrap(),
            ["copilot", "review"]
        );
        assert!(
            crate::sessions::store::tags(&db, &other)
                .unwrap()
                .is_empty()
        );
    }
}
