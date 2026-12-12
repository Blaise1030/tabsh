//! Images in New request: checked before any `gh` call (F3.1, F3.2), then
//! stored in one commit on the repo's own `tabsh-factory-attachments` branch
//! through GitHub's Git Data API (F2.1), and linked from the issue by that
//! commit's SHA (F2.2). Every call is a fixed argv; each JSON body goes to
//! `gh` on its standard input (F3.4).

use super::gh::{Refusal, gh_write, gh_write_with_input, refuse};
use axum::http::StatusCode;
use base64::{Engine, engine::general_purpose::STANDARD};
use serde::Deserialize;

/// The one branch the daemon creates or moves (F3.4).
pub(crate) const BRANCH: &str = "tabsh-factory-attachments";

/// An image as the page sends it (F3.1).
#[derive(Deserialize)]
pub(crate) struct Image {
    /// As sent; [`check`] makes the stored name (F3.2).
    pub(crate) name: String,
    /// The file's bytes, in standard base64.
    pub(crate) data: String,
}

/// An image that passed [`check`]: its stored name and its bytes.
pub(crate) struct Checked {
    name: String,
    bytes: Vec<u8>,
}

/// At most this many images on one request (F3.1).
const MAX_IMAGES: usize = 5;
/// Each image's limit, decoded (F3.1).
const IMAGE_LIMIT: usize = 5 * 1024 * 1024;
/// All of a request's images together, decoded (F3.1).
const TOTAL_LIMIT: usize = 10 * 1024 * 1024;
/// A stored name's length before its extension (F3.2).
const NAME_LIMIT: usize = 60;

/// F3.1, F3.2: decode, sniff and name every image, or refuse; before any `gh` call.
pub(crate) fn check(images: Vec<Image>) -> Result<Vec<Checked>, Refusal> {
    let bad = |msg: &str| Err(refuse(StatusCode::BAD_REQUEST, msg));
    if images.len() > MAX_IMAGES {
        return bad("at most 5 images");
    }
    let mut checked = Vec::with_capacity(images.len());
    let mut total = 0;
    for Image { name, data } in images {
        let shown = shown_name(&name);
        let Ok(bytes) = STANDARD.decode(data.as_bytes()) else {
            return bad(&format!("{shown} is not valid base64"));
        };
        if bytes.len() > IMAGE_LIMIT {
            return bad(&format!("{shown} is over 5 MB"));
        }
        total += bytes.len();
        if total > TOTAL_LIMIT {
            return bad("the images are over 10 MB in total");
        }
        let Some(ext) = kind(&bytes) else {
            return bad(&format!("{shown} is not a PNG, JPEG, GIF or WebP image"));
        };
        checked.push(Checked {
            name: stored_name(&name, ext),
            bytes,
        });
    }
    Ok(checked)
}

/// The sent name as a refusal shows it: on one line, with no control or bidi
/// character, and at most 60 characters (then `…`).
fn shown_name(name: &str) -> String {
    let mut kept = name
        .chars()
        .filter(|c| !super::request::breaks_the_line(*c));
    let mut shown: String = kept.by_ref().take(NAME_LIMIT).collect();
    if kept.next().is_some() {
        shown.push('…');
    }
    shown
}

/// The extension of the image type the bytes' signature shows, or None for any
/// other file (an SVG, HTML renamed `.png`).
fn kind(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
        Some("png")
    } else if bytes.starts_with(&[0xff, 0xd8, 0xff]) {
        Some("jpg")
    } else if bytes.starts_with(b"GIF87a") || bytes.starts_with(b"GIF89a") {
        Some("gif")
    } else if bytes.len() >= 12 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some("webp")
    } else {
        None
    }
}

/// F3.2: cleaned as a dropped file's name, its own extension dropped, cut to
/// 60 characters, then `ext`; nothing left is `image`.
fn stored_name(sent: &str, ext: &str) -> String {
    let safe = crate::upload::safe_name(sent).unwrap_or_default();
    let stem = safe.rfind('.').map_or(safe.as_str(), |i| &safe[..i]);
    let stem: String = stem.chars().take(NAME_LIMIT).collect();
    let stem = if stem.is_empty() { "image" } else { &stem };
    format!("{stem}.{ext}")
}

/// F2.1: one commit of every image on [`BRANCH`] in `repo` (the snapshot's
/// key), its folder named for `now` (seconds since the epoch, UTC). Answers
/// each image's line for the issue body (F2.2), or `gh`'s own message.
pub(crate) async fn commit(
    repo: &str,
    images: Vec<Checked>,
    now: u64,
) -> Result<Vec<String>, String> {
    let git = |path: &str| format!("repos/{repo}/git/{path}");
    let ref_path = git(&format!("ref/heads/{BRANCH}"));
    // The tip, or None when the branch does not exist yet; then its tree.
    let tip = match gh_write(vec!["api".into(), ref_path]).await {
        Ok(out) => Some(sha_at(&out, &["object", "sha"])?),
        Err(msg) if msg.contains("HTTP 404") => None,
        Err(msg) => return Err(msg),
    };
    let base_tree = match &tip {
        Some(tip) => {
            let out = gh_write(vec!["api".into(), git(&format!("commits/{tip}"))]).await?;
            Some(sha_at(&out, &["tree", "sha"])?)
        }
        None => None,
    };
    let folder = format!("requests/{}", folder_time(now));
    let mut entries = Vec::with_capacity(images.len());
    let mut lines = Vec::with_capacity(images.len());
    for (k, image) in images.into_iter().enumerate() {
        let body =
            serde_json::json!({"content": STANDARD.encode(&image.bytes), "encoding": "base64"});
        let blob = sha_at(&send("POST", git("blobs"), &body).await?, &["sha"])?;
        let path = format!("{folder}/{}-{}", k + 1, image.name);
        entries
            .push(serde_json::json!({"path": path, "mode": "100644", "type": "blob", "sha": blob}));
        lines.push((image.name, path));
    }
    let mut tree = serde_json::json!({"tree": entries});
    if let Some(base) = base_tree {
        tree["base_tree"] = base.into();
    }
    let tree = sha_at(&send("POST", git("trees"), &tree).await?, &["sha"])?;
    let parents: Vec<&String> = tip.iter().collect();
    let commit = serde_json::json!({
        "message": "Images for a factory request [skip ci]",
        "tree": tree,
        "parents": parents,
    });
    let sha = sha_at(&send("POST", git("commits"), &commit).await?, &["sha"])?;
    match tip {
        // Moved, never forced: a tip that moved meanwhile is refused, not overwritten.
        Some(_) => {
            let body = serde_json::json!({"sha": sha, "force": false});
            send("PATCH", git(&format!("refs/heads/{BRANCH}")), &body).await?
        }
        None => {
            let body = serde_json::json!({"ref": format!("refs/heads/{BRANCH}"), "sha": sha});
            send("POST", git("refs"), &body).await?
        }
    };
    Ok(lines
        .into_iter()
        .map(|(name, path)| {
            format!("![{name}](https://github.com/{repo}/blob/{sha}/{path}?raw=true)")
        })
        .collect())
}

/// `gh api -X <method> <path> --input -`, with `body` on its standard input.
async fn send(method: &str, path: String, body: &serde_json::Value) -> Result<String, String> {
    let args = ["api", "-X", method, &path, "--input", "-"]
        .map(String::from)
        .to_vec();
    gh_write_with_input(args, body.to_string().into_bytes()).await
}

/// The SHA at `at` in `gh`'s JSON answer: hex only, as it goes into later paths and links.
fn sha_at(out: &str, at: &[&str]) -> Result<String, String> {
    let v: serde_json::Value = serde_json::from_str(out)
        .map_err(|e| format!("gh answered something other than JSON: {e}"))?;
    let sha = at
        .iter()
        .try_fold(&v, |v, k| v.get(k))
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty() && s.chars().all(|c| c.is_ascii_hexdigit()))
        .ok_or_else(|| format!("gh's answer has no SHA at {}", at.join(".")))?;
    Ok(sha.to_owned())
}

/// `YYYY-MM-DD-HHMMSS` in UTC for `secs` since the epoch.
fn folder_time(secs: u64) -> String {
    let (days, rest) = (secs / 86_400, secs % 86_400);
    // Days to a civil date (Howard Hinnant's algorithm).
    let z = days as i64 + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = yoe + era * 400 + i64::from(month <= 2);
    format!(
        "{year:04}-{month:02}-{day:02}-{:02}{:02}{:02}",
        rest / 3600,
        rest % 3600 / 60,
        rest % 60
    )
}

#[cfg(test)]
pub(in crate::factory) mod tests {
    use super::*;
    use crate::factory::gh::tests::{Answer, FakeGh};

    pub(in crate::factory) const PNG: &[u8] = b"\x89PNG\r\n\x1a\nrest";
    /// 2026-12-13 09:05:07 UTC.
    const NOW: u64 = 1_797_152_707;
    pub(in crate::factory) const TIP: &str = "1111111111111111111111111111111111111111";
    const TIP_TREE: &str = "2222222222222222222222222222222222222222";
    pub(in crate::factory) const COMMIT: &str = "cccccccccccccccccccccccccccccccccccccccc";

    fn image(name: &str, bytes: &[u8]) -> Image {
        Image {
            name: name.to_owned(),
            data: STANDARD.encode(bytes),
        }
    }

    fn names(images: Vec<Image>) -> Vec<String> {
        match check(images) {
            Ok(c) => c.into_iter().map(|c| c.name).collect(),
            Err((_, msg)) => panic!("refused: {msg}"),
        }
    }

    fn args(a: &[&str]) -> Vec<String> {
        a.iter().map(|s| (*s).to_owned()).collect()
    }

    fn json(s: &str) -> serde_json::Value {
        serde_json::from_str(s).unwrap_or_else(|e| panic!("{e}: {s}"))
    }

    // F3.2: the last path part, other characters as `_`, its own extension dropped, cut to
    // 60, and the extension of the type its bytes show; nothing left is `image`.
    #[test]
    fn f3_2_the_stored_name_is_the_cleaned_name_with_the_bytes_own_extension() {
        let gif = b"GIF89a....";
        let webp = b"RIFF\0\0\0\0WEBPVP8 ";
        let jpeg = b"\xff\xd8\xff\xe0JFIF";
        let long = "n".repeat(70);
        assert_eq!(
            names(vec![
                image("../../.github/workflows/x.yml", PNG),
                image("..", PNG),
                image("/", PNG),
                image(".png", PNG),
                image(&format!("{long}.png"), PNG),
            ]),
            [
                "x.png".to_owned(),
                "image.png".to_owned(),
                "image.png".to_owned(),
                "image.png".to_owned(),
                format!("{}.png", "n".repeat(60)),
            ]
        );
        assert_eq!(
            names(vec![
                image("mock up (2).jpeg", PNG),
                image("photo.png", jpeg),
                image("anim", gif),
                image("a.b.c", webp),
                image("$$$.gif", gif),
            ]),
            [
                "mock_up__2_.png",
                "photo.jpg",
                "anim.gif",
                "a.b.webp",
                "___.gif"
            ]
        );
        // As a dropped file's name: one `_` for each character, not each byte.
        assert_eq!(names(vec![image("é.gif", b"GIF87a....")]), ["_.gif"]);
    }

    // F3.1: the limits themselves pass: 5 images, 5 MB each, 10 MB in all.
    #[test]
    fn f3_1_images_at_the_limits_pass() {
        let five_mb = [PNG, &vec![0u8; 5 * 1024 * 1024 - PNG.len()]].concat();
        assert_eq!(
            check(vec![image("a.png", &five_mb), image("b.png", &five_mb)])
                .map(|c| c.len())
                .ok(),
            Some(2)
        );
        let five: Vec<Image> = (0..5).map(|i| image(&format!("{i}.png"), PNG)).collect();
        assert_eq!(check(five).map(|c| c.len()).ok(), Some(5));
    }

    // F3.1: each of the five refusals is a 400 in the daemon's own words.
    #[test]
    fn f3_1_each_refusal_is_400() {
        let mb = 1024 * 1024;
        let over_five = [PNG, &vec![0u8; 5 * mb + 1 - PNG.len()]].concat();
        let four = [PNG, &vec![0u8; 4 * mb - PNG.len()]].concat();
        let three = [PNG, &vec![0u8; 3 * mb - PNG.len()]].concat();
        let svg = b"<svg xmlns='http://www.w3.org/2000/svg'/>";
        let html = b"<!doctype html><script>alert(1)</script>";
        let cases: Vec<(Vec<Image>, &str)> = vec![
            (
                (0..6).map(|i| image(&format!("{i}.png"), PNG)).collect(),
                "at most 5 images",
            ),
            (vec![image("big.png", &over_five)], "big.png is over 5 MB"),
            (
                vec![
                    image("a.png", &four),
                    image("b.png", &four),
                    image("c.png", &three),
                ],
                "the images are over 10 MB in total",
            ),
            (
                vec![Image {
                    name: "bad.png".into(),
                    data: "not base64!".into(),
                }],
                "bad.png is not valid base64",
            ),
            (
                vec![image("x.svg", svg)],
                "x.svg is not a PNG, JPEG, GIF or WebP image",
            ),
            (
                vec![image("page.png", html)],
                "page.png is not a PNG, JPEG, GIF or WebP image",
            ),
            (
                vec![image("sound.webp", b"RIFF\0\0\0\0WAVEfmt ")],
                "sound.webp is not a PNG, JPEG, GIF or WebP image",
            ),
        ];
        for (images, want) in cases {
            match check(images) {
                Err((code, msg)) => {
                    assert_eq!(code, StatusCode::BAD_REQUEST, "{msg}");
                    assert_eq!(msg, want);
                }
                Ok(_) => panic!("accepted, want {want:?}"),
            }
        }
    }

    // F3.1 (security review): a refusal names the image as sent, but never a line break,
    // a control or bidi character, nor more than 60 characters of it.
    #[test]
    fn f3_1_a_refusal_names_the_image_on_one_short_line() {
        let name = format!("{}\u{202e}\n{}.svg", "a".repeat(30), "b".repeat(100));
        let Err((_, msg)) = check(vec![image(&name, b"<svg/>")]) else {
            panic!("accepted");
        };
        assert_eq!(
            msg,
            format!(
                "{}{}… is not a PNG, JPEG, GIF or WebP image",
                "a".repeat(30),
                "b".repeat(30)
            )
        );
        let Err((_, msg)) = check(vec![image("short.png", b"<svg/>")]) else {
            panic!("accepted");
        };
        assert_eq!(msg, "short.png is not a PNG, JPEG, GIF or WebP image");
    }

    /// The answers of a full run, on a branch that does not exist yet.
    pub(in crate::factory) fn new_branch(blobs: usize) -> Vec<Answer> {
        let mut a = vec![Answer::api_fail("Not Found", 404)];
        for i in 0..blobs {
            a.push(Answer::ok(&format!(r#"{{"sha":"b{i:039}"}}"#)));
        }
        a.push(Answer::ok(
            r#"{"sha":"dddddddddddddddddddddddddddddddddddddddd"}"#,
        ));
        a.push(Answer::ok(&format!(r#"{{"sha":"{COMMIT}"}}"#)));
        a.push(Answer::ok(
            r#"{"ref":"refs/heads/tabsh-factory-attachments"}"#,
        ));
        a
    }

    // F2.1, F3.4: the first images make the branch: a commit with no parent, then a ref create.
    #[tokio::test]
    async fn f2_1_on_a_new_branch_one_commit_with_no_parent_creates_it() {
        let gh = FakeGh::scripted(&new_branch(2));
        let checked = check(vec![image("one.png", PNG), image("../two.png", PNG)])
            .ok()
            .unwrap();
        let lines = commit("acme/app", checked, NOW).await.unwrap();
        let dir = "requests/2026-12-13-090507";
        assert_eq!(
            lines,
            [
                format!(
                    "![one.png](https://github.com/acme/app/blob/{COMMIT}/{dir}/1-one.png?raw=true)"
                ),
                format!(
                    "![two.png](https://github.com/acme/app/blob/{COMMIT}/{dir}/2-two.png?raw=true)"
                ),
            ]
        );
        let post = |path: &str| args(&["api", "-X", "POST", path, "--input", "-"]);
        assert_eq!(
            gh.argv(),
            [
                args(&[
                    "api",
                    "repos/acme/app/git/ref/heads/tabsh-factory-attachments"
                ]),
                post("repos/acme/app/git/blobs"),
                post("repos/acme/app/git/blobs"),
                post("repos/acme/app/git/trees"),
                post("repos/acme/app/git/commits"),
                post("repos/acme/app/git/refs"),
            ]
        );
        let stdin = gh.stdin();
        assert_eq!(stdin[0], "");
        let b64 = STANDARD.encode(PNG);
        assert_eq!(
            json(&stdin[1]),
            serde_json::json!({"content": b64, "encoding": "base64"})
        );
        assert_eq!(
            json(&stdin[2]),
            serde_json::json!({"content": b64, "encoding": "base64"})
        );
        assert_eq!(
            json(&stdin[3]),
            serde_json::json!({"tree": [
                {"path": format!("{dir}/1-one.png"), "mode": "100644", "type": "blob", "sha": format!("b{:039}", 0)},
                {"path": format!("{dir}/2-two.png"), "mode": "100644", "type": "blob", "sha": format!("b{:039}", 1)},
            ]})
        );
        let c = json(&stdin[4]);
        assert_eq!(c["tree"], "dddddddddddddddddddddddddddddddddddddddd");
        assert_eq!(c["parents"], serde_json::json!([]));
        assert!(c["message"].as_str().unwrap().ends_with("[skip ci]"), "{c}");
        assert_eq!(
            json(&stdin[5]),
            serde_json::json!({"ref": "refs/heads/tabsh-factory-attachments", "sha": COMMIT})
        );
    }

    /// The answers of a full run on a branch whose tip is [`TIP`].
    pub(in crate::factory) fn existing_branch(blobs: usize) -> Vec<Answer> {
        let mut a = vec![
            Answer::ok(&format!(
                r#"{{"ref":"refs/heads/tabsh-factory-attachments","object":{{"sha":"{TIP}","type":"commit"}}}}"#
            )),
            Answer::ok(&format!(
                r#"{{"sha":"{TIP}","tree":{{"sha":"{TIP_TREE}"}},"parents":[]}}"#
            )),
        ];
        for i in 0..blobs {
            a.push(Answer::ok(&format!(r#"{{"sha":"b{i:039}"}}"#)));
        }
        a.push(Answer::ok(
            r#"{"sha":"dddddddddddddddddddddddddddddddddddddddd"}"#,
        ));
        a.push(Answer::ok(&format!(r#"{{"sha":"{COMMIT}"}}"#)));
        a.push(Answer::ok(
            r#"{"ref":"refs/heads/tabsh-factory-attachments"}"#,
        ));
        a
    }

    // F2.1, F3.4: on an existing branch the commit's parent is its tip, its tree is on the
    // tip's tree, and the ref moves without force.
    #[tokio::test]
    async fn f2_1_on_an_existing_branch_the_tip_is_the_parent_and_the_ref_moves_without_force() {
        let gh = FakeGh::scripted(&existing_branch(1));
        let checked = check(vec![image("one.png", PNG)]).ok().unwrap();
        commit("acme/app", checked, NOW).await.unwrap();
        let post = |path: &str| args(&["api", "-X", "POST", path, "--input", "-"]);
        assert_eq!(
            gh.argv(),
            [
                args(&[
                    "api",
                    "repos/acme/app/git/ref/heads/tabsh-factory-attachments"
                ]),
                args(&["api", &format!("repos/acme/app/git/commits/{TIP}")]),
                post("repos/acme/app/git/blobs"),
                post("repos/acme/app/git/trees"),
                post("repos/acme/app/git/commits"),
                args(&[
                    "api",
                    "-X",
                    "PATCH",
                    "repos/acme/app/git/refs/heads/tabsh-factory-attachments",
                    "--input",
                    "-",
                ]),
            ]
        );
        let stdin = gh.stdin();
        assert_eq!(json(&stdin[3])["base_tree"], TIP_TREE);
        assert_eq!(json(&stdin[4])["parents"], serde_json::json!([TIP]));
        assert_eq!(
            json(&stdin[5]),
            serde_json::json!({"sha": COMMIT, "force": false})
        );
    }

    // F2.4: a failure at any step answers gh's own message and makes no later call;
    // a refused ref update (the tip moved) is not retried.
    #[tokio::test]
    async fn f2_4_a_failure_at_any_step_stops_there_with_gh_s_message() {
        for (script, steps) in [(new_branch(2), 6), (existing_branch(2), 7)] {
            // The new branch's first answer is its 404, which is not a failure.
            let first = if steps == 6 { 2 } else { 1 };
            for n in first..=steps {
                let mut answers = script.clone();
                answers[n - 1] = Answer::api_fail(&format!("step {n} refused"), 422);
                let msg = format!("gh: step {n} refused (HTTP 422)");
                let gh = FakeGh::scripted(&answers);
                let checked = check(vec![image("a.png", PNG), image("b.png", PNG)])
                    .ok()
                    .unwrap();
                let err = commit("acme/app", checked, NOW).await.unwrap_err();
                assert_eq!(err, msg);
                assert_eq!(gh.argv().len(), n, "step {n} of {steps}: no later call");
            }
        }
    }

    // F3.4: only `refs/heads/tabsh-factory-attachments`, in the given repo, whatever the names hold.
    #[tokio::test]
    async fn f3_4_only_the_attachments_ref_in_the_given_repo_is_named() {
        for script in [new_branch(2), existing_branch(2)] {
            let gh = FakeGh::scripted(&script);
            let checked = check(vec![
                image("refs/heads/main", PNG),
                image("--repo=evil/repo", PNG),
            ])
            .ok()
            .unwrap();
            commit("acme/app", checked, NOW).await.unwrap();
            for call in gh.argv() {
                let path = call.iter().find(|a| a.starts_with("repos/")).unwrap();
                assert!(path.starts_with("repos/acme/app/git/"), "{call:?}");
                assert!(
                    !call.iter().any(|a| a.contains('{')),
                    "a body in argv: {call:?}"
                );
                if path.contains("/git/ref") {
                    assert!(
                        path.ends_with("/git/ref/heads/tabsh-factory-attachments")
                            || path.ends_with("/git/refs/heads/tabsh-factory-attachments")
                            || path.ends_with("/git/refs"),
                        "{call:?}"
                    );
                }
            }
            let bodies: Vec<serde_json::Value> = gh
                .stdin()
                .iter()
                .filter(|s| !s.is_empty())
                .map(|s| json(s))
                .collect();
            let last = bodies.last().unwrap();
            match last.get("ref") {
                Some(r) => assert_eq!(r, "refs/heads/tabsh-factory-attachments"),
                None => assert_eq!(last["force"], false, "{last}"),
            }
            assert!(
                bodies
                    .iter()
                    .all(|b| b.get("force") != Some(&serde_json::json!(true)))
            );
        }
    }
}
