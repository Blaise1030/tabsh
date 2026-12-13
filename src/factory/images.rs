//! Images in New request: checked before any `gh` call (F3.1, F3.2), then
//! written with the body to a staging folder beside the database for the one
//! `gh issue create --attach` that uploads them (F2.1).

use super::gh::{Refusal, refuse};
use axum::http::StatusCode;
use base64::{Engine, engine::general_purpose::STANDARD};
use serde::Deserialize;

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
    let mut kept = name.chars().filter(|c| !super::breaks_the_line(*c));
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

/// F2.1: a request's staging folder, holding its images as `<k>-<name>` and its
/// `body.md`, for the length of one `gh issue create`. Dropping it removes the folder.
pub(crate) struct Staged {
    dir: std::path::PathBuf,
    /// `./<k>-<name>`, one per image, in order: each one `--attach` argument.
    files: Vec<String>,
}

impl Staged {
    pub(crate) fn dir(&self) -> &std::path::Path {
        &self.dir
    }
    pub(crate) fn files(&self) -> &[String] {
        &self.files
    }
}

impl Drop for Staged {
    fn drop(&mut self) {
        remove_folder(&self.dir);
    }
}

/// Where the staging folders go: `request-images/` beside the database, as an
/// absolute path, as `/api/uploads` keeps its files (never the shared `/tmp`).
pub(crate) fn staging_parent(db_path: &str) -> std::io::Result<std::path::PathBuf> {
    // An in-memory database (tests) has no folder: never write into the cwd (#270).
    if db_path == ":memory:" {
        return Ok(std::env::temp_dir().join("tabsh-memory-request-images"));
    }
    let dir = std::path::Path::new(db_path)
        .parent()
        .unwrap_or(std::path::Path::new("."))
        .join("request-images");
    std::path::absolute(dir)
}

/// F2.1, F3.4: a new staging folder under `parent` (made `0700` if it is not
/// there yet), with a random name, holding the images as `<k>-<name>` and
/// `body.md`: the description, a blank line, and `![<name>](./<k>-<name>)` per
/// image. A symlink at `parent` or at the new folder's name is never followed:
/// staging fails instead, and leaves it there.
pub(crate) fn stage(
    parent: &std::path::Path,
    body: &str,
    images: &[Checked],
) -> std::io::Result<Staged> {
    stage_named(parent, &crate::auth::random_hex(16)?, body, images)
}

fn stage_named(
    parent: &std::path::Path,
    name: &str,
    body: &str,
    images: &[Checked],
) -> std::io::Result<Staged> {
    use std::os::unix::fs::{DirBuilderExt, OpenOptionsExt};
    match std::fs::DirBuilder::new().mode(0o700).create(parent) {
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => {}
        other => other?,
    }
    if !real_folder(parent) {
        return Err(std::io::Error::other(format!(
            "{} is not a folder",
            parent.display()
        )));
    }
    // mkdir(2) makes it new, or fails on anything already there, a symlink included.
    let dir = parent.join(name);
    std::fs::DirBuilder::new().mode(0o700).create(&dir)?;
    // From here, dropping it removes the folder.
    let mut staged = Staged { dir, files: vec![] };
    let write = |file: &str, bytes: &[u8]| {
        use std::io::Write;
        std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .mode(0o600)
            .custom_flags(libc::O_NOFOLLOW)
            .open(staged.dir.join(file))?
            .write_all(bytes)
    };
    let mut text = format!("{body}\n");
    for (k, image) in images.iter().enumerate() {
        let file = format!("{}-{}", k + 1, image.name);
        write(&file, &image.bytes)?;
        text.push_str(&format!("\n![{}](./{file})", image.name));
    }
    write("body.md", text.as_bytes())?;
    staged.files = (1..=images.len())
        .zip(images)
        .map(|(k, image)| format!("./{k}-{}", image.name))
        .collect();
    Ok(staged)
}

/// Whether `path` is a folder itself, not a symlink to one.
fn real_folder(path: &std::path::Path) -> bool {
    std::fs::symlink_metadata(path).is_ok_and(|m| m.file_type().is_dir())
}

/// Removes `dir` and what it holds when it is a folder itself; a symlink is left
/// alone. `remove_dir_all` follows no symlink inside it.
fn remove_folder(dir: &std::path::Path) {
    if real_folder(dir) {
        let _ = std::fs::remove_dir_all(dir);
    }
}

/// F3.4, at start: removes the staging folders a crash left under `parent`: only
/// those named as [`stage`] names them (32 lowercase hex characters). A symlink,
/// at `parent` or among its children, is neither followed nor removed.
pub(crate) fn clear_staging(parent: &std::path::Path) {
    if !real_folder(parent) {
        return;
    }
    let ours =
        |name: &str| name.len() == 32 && name.chars().all(|c| matches!(c, '0'..='9' | 'a'..='f'));
    for entry in std::fs::read_dir(parent).into_iter().flatten().flatten() {
        if entry.file_name().to_str().is_some_and(ours) {
            remove_folder(&entry.path());
        }
    }
}

#[cfg(test)]
pub(in crate::factory) mod tests {
    use super::*;

    pub(in crate::factory) const PNG: &[u8] = b"\x89PNG\r\n\x1a\nrest";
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

    const GIF: &[u8] = b"GIF89a....";

    fn checked(images: &[(&str, &[u8])]) -> Vec<Checked> {
        check(images.iter().map(|(n, b)| image(n, b)).collect())
            .ok()
            .unwrap()
    }

    fn listing(dir: &std::path::Path) -> Vec<String> {
        let mut names: Vec<String> = std::fs::read_dir(dir)
            .unwrap()
            .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
            .collect();
        names.sort();
        names
    }

    fn mode(path: &std::path::Path) -> u32 {
        use std::os::unix::fs::PermissionsExt;
        std::fs::metadata(path).unwrap().permissions().mode() & 0o777
    }

    // F2.1: a new folder, mode 0700 under a 0700 `request-images/`, with a random name, holding
    // the images as `<k>-<name>` and body.md: the description, a blank line, one line per image.
    // Dropping it removes the folder, and only it.
    #[test]
    fn f2_1_stage_writes_the_images_and_the_body_in_a_new_private_folder() {
        let parent = crate::test_support::scratch().join("request-images");
        let images = checked(&[("shot.png", PNG), ("../anim.gif", GIF)]);
        let staged = stage(&parent, "See below", &images).unwrap();
        let dir = staged.dir().to_owned();
        assert_eq!(dir.parent(), Some(parent.as_path()));
        let name = dir.file_name().unwrap().to_str().unwrap().to_owned();
        assert!(
            name.len() == 32 && name.chars().all(|c| c.is_ascii_hexdigit()),
            "{name}"
        );
        assert_eq!((mode(&parent), mode(&dir)), (0o700, 0o700));
        assert_eq!(staged.files(), ["./1-shot.png", "./2-anim.gif"]);
        assert_eq!(listing(&dir), ["1-shot.png", "2-anim.gif", "body.md"]);
        assert_eq!(std::fs::read(dir.join("1-shot.png")).unwrap(), PNG);
        assert_eq!(std::fs::read(dir.join("2-anim.gif")).unwrap(), GIF);
        assert_eq!(
            std::fs::read_to_string(dir.join("body.md")).unwrap(),
            "See below\n\n![shot.png](./1-shot.png)\n![anim.gif](./2-anim.gif)"
        );
        let other = stage(&parent, "Again", &images).unwrap();
        assert_ne!(other.dir(), staged.dir(), "a new name each time");
        // A symlink that appears inside it is removed as a link, never followed.
        let outside = crate::test_support::scratch();
        std::fs::write(outside.join("keep"), "k").unwrap();
        std::os::unix::fs::symlink(&outside, dir.join("evil")).unwrap();
        drop(staged);
        assert_eq!(listing(&outside), ["keep"]);
        assert!(!dir.exists());
        assert!(other.dir().exists(), "only its own folder");
        drop(other);
        assert!(parent.is_dir());
        assert_eq!(listing(&parent), Vec::<String>::new());
    }

    // F3.4: a name holding `../`, `#` or a ref still stages only `<k>-<name>` files.
    #[test]
    fn f3_4_odd_names_stage_only_k_name_files() {
        let parent = crate::test_support::scratch().join("request-images");
        let images = checked(&[
            ("../../.github/workflows/x#y.png", PNG),
            ("refs/heads/main", PNG),
            ("--repo=evil/repo", PNG),
        ]);
        let staged = stage(&parent, "b", &images).unwrap();
        assert_eq!(
            listing(staged.dir()),
            ["1-x_y.png", "2-main.png", "3-repo.png", "body.md"]
        );
        assert_eq!(listing(&parent).len(), 1, "nothing beside its folder");
    }

    // F3.4: a symlink planted at the staging folder's name is neither followed nor removed:
    // staging fails instead.
    #[test]
    fn f3_4_a_symlink_at_the_folder_s_name_is_not_followed_and_staging_fails() {
        let parent = crate::test_support::scratch();
        let outside = crate::test_support::scratch();
        std::os::unix::fs::symlink(&outside, parent.join("fixed")).unwrap();
        let images = checked(&[("a.png", PNG)]);
        assert!(stage_named(&parent, "fixed", "b", &images).is_err());
        assert_eq!(listing(&outside), Vec::<String>::new(), "not followed");
        assert!(
            std::fs::symlink_metadata(parent.join("fixed"))
                .unwrap()
                .file_type()
                .is_symlink(),
            "not removed"
        );
    }

    // F3.4: a symlink planted as `request-images/` itself is not followed: staging fails.
    #[test]
    fn f3_4_a_symlinked_parent_is_not_followed_and_staging_fails() {
        let root = crate::test_support::scratch();
        let outside = crate::test_support::scratch();
        let parent = root.join("request-images");
        std::os::unix::fs::symlink(&outside, &parent).unwrap();
        assert!(stage(&parent, "b", &checked(&[("a.png", PNG)])).is_err());
        assert_eq!(listing(&outside), Vec::<String>::new());
        assert!(
            std::fs::symlink_metadata(&parent)
                .unwrap()
                .file_type()
                .is_symlink()
        );
    }

    // F3.4: at start, the folders a crash left are removed; a symlink among them is neither
    // followed nor removed, one inside them is not followed, a folder the daemon did not
    // make is left alone, and nothing outside `request-images/` is touched.
    #[test]
    fn f3_4_start_up_cleanup_removes_leftover_folders_and_nothing_outside() {
        let root = crate::test_support::scratch();
        let parent = root.join("request-images");
        let (a, b) = ("a".repeat(32), "0123456789abcdef".repeat(2));
        std::fs::create_dir_all(parent.join(&a).join("deeper")).unwrap();
        std::fs::write(parent.join(&a).join("1-a.png"), PNG).unwrap();
        std::fs::write(parent.join(&a).join("deeper/x"), "x").unwrap();
        std::fs::create_dir(parent.join(&b)).unwrap();
        std::fs::write(parent.join(&b).join("body.md"), "b").unwrap();
        let outside = crate::test_support::scratch();
        std::fs::write(outside.join("keep"), "k").unwrap();
        std::os::unix::fs::symlink(&outside, parent.join("link")).unwrap();
        // One inside a leftover folder too: removed as a link, never followed.
        std::os::unix::fs::symlink(&outside, parent.join(&a).join("deeper/evil")).unwrap();
        std::fs::write(root.join("state.db"), "db").unwrap();
        // A folder the daemon did not make (not 32 hex characters) is left alone.
        std::fs::create_dir(parent.join("mine")).unwrap();
        std::fs::write(parent.join("mine/notes.txt"), "n").unwrap();
        clear_staging(&parent);
        assert_eq!(listing(&parent), ["link", "mine"]);
        assert_eq!(listing(&parent.join("mine")), ["notes.txt"]);
        assert_eq!(listing(&outside), ["keep"]);
        assert_eq!(listing(&root), ["request-images", "state.db"]);
        // A symlinked `request-images/` is not followed either.
        let other = crate::test_support::scratch();
        std::fs::create_dir(other.join("c".repeat(32))).unwrap();
        let linked = crate::test_support::scratch().join("request-images");
        std::os::unix::fs::symlink(&other, &linked).unwrap();
        clear_staging(&linked);
        assert_eq!(listing(&other), ["c".repeat(32)]);
        // No folder yet: nothing to do.
        clear_staging(&root.join("missing"));
    }

    // F2.1: the staging folders go beside the database, by an absolute path; an in-memory
    // database (tests) never puts them in the working folder (#270).
    #[test]
    fn f2_1_the_staging_folders_go_beside_the_database() {
        assert_eq!(
            staging_parent("/home/me/.tabsh/state.db").unwrap(),
            std::path::Path::new("/home/me/.tabsh/request-images")
        );
        let rel = staging_parent("target/dev/state.db").unwrap();
        assert!(
            rel.is_absolute() && rel.ends_with("target/dev/request-images"),
            "{rel:?}"
        );
        let mem = staging_parent(":memory:").unwrap();
        let cwd = std::env::current_dir().unwrap();
        assert!(mem.is_absolute() && !mem.starts_with(&cwd), "{mem:?}");
    }
}
