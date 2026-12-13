//! Files dropped onto a terminal, saved so their path can be typed at the prompt.

use crate::{AppState, error::internal_error};
use axum::{
    Json, Router,
    body::Bytes,
    extract::{DefaultBodyLimit, Query, State},
    http::StatusCode,
    routing::post,
};
use serde::Deserialize;
use std::sync::atomic::{AtomicU64, Ordering};

pub(crate) fn routes() -> Router<AppState> {
    Router::new().route(
        "/api/uploads",
        post(upload).layer(DefaultBodyLimit::max(UPLOAD_LIMIT_BYTES)),
    )
}

#[derive(Deserialize)]
struct UploadQuery {
    name: String,
}

/// Largest file accepted from a drag-and-drop into a terminal.
const UPLOAD_LIMIT_BYTES: usize = 100 * 1024 * 1024;

/// Saves a file dropped onto a terminal (browsers never expose the dropped
/// file's own path) next to the database, and returns where it landed so the
/// client can type that path at the prompt.
async fn upload(
    State(st): State<AppState>,
    Query(q): Query<UploadQuery>,
    body: Bytes,
) -> Result<Json<serde_json::Value>, StatusCode> {
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    let safe: String = safe_name(&q.name)
        .unwrap_or_else(|| "file".to_owned())
        .chars()
        .take(100)
        .collect();
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let dir = uploads_dir(&st.db_path).map_err(internal_error)?;
    let path = dir.join(format!(
        "{nanos:x}-{:x}-{safe}",
        COUNTER.fetch_add(1, Ordering::Relaxed)
    ));
    let dest = path.clone();
    tokio::task::spawn_blocking(move || {
        std::fs::create_dir_all(&dir)?;
        std::fs::write(&dest, &body)
    })
    .await
    .map_err(internal_error)?
    .map_err(internal_error)?;
    Ok(Json(serde_json::json!({ "path": path.to_string_lossy() })))
}

/// A sent file name, safe to put in a path: its last path part, each character
/// outside `A–Z a–z 0–9 . _ -` as `_`; None when it has no last part (`..`, `/`).
/// Each caller adds its own length cap and fallback (factory images, F3.2, share it).
pub(crate) fn safe_name(name: &str) -> Option<String> {
    let base = std::path::Path::new(name).file_name()?.to_str()?;
    Some(
        base.chars()
            .map(|c| {
                if c.is_ascii_alphanumeric() || "._-".contains(c) {
                    c
                } else {
                    '_'
                }
            })
            .collect(),
    )
}

/// Where uploads are saved: beside the database, as an absolute path even
/// when `TABSH_DB` is relative, since the path is used from other folders
/// (a terminal's, or a new card's agent's).
fn uploads_dir(db_path: &str) -> std::io::Result<std::path::PathBuf> {
    // An in-memory database (tests) has no folder: never write into the cwd (#270).
    if db_path == ":memory:" {
        return Ok(std::env::temp_dir().join("tabsh-memory-uploads"));
    }
    let dir = std::path::Path::new(db_path)
        .parent()
        .unwrap_or(std::path::Path::new("."))
        .join("uploads");
    std::path::absolute(dir)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uploads_go_beside_the_database_by_an_absolute_path() {
        let rel = uploads_dir("target/dev/state.db").unwrap();
        assert!(rel.is_absolute());
        assert!(rel.ends_with("target/dev/uploads"));
        assert_eq!(
            uploads_dir("/home/me/.tabsh/state.db").unwrap(),
            std::path::Path::new("/home/me/.tabsh/uploads")
        );
    }

    /// A dropped file keeps its last path part, each other character as `_`, up to 100 of them.
    #[tokio::test]
    async fn a_dropped_file_s_name_is_its_last_part_with_odd_characters_replaced() {
        let saved = |name: &str| {
            let name = name.to_owned();
            async move {
                let st = crate::test_support::test_state();
                let Json(v) = upload(State(st), Query(UploadQuery { name }), Bytes::from("x"))
                    .await
                    .unwrap();
                let path = v["path"].as_str().unwrap().to_owned();
                std::fs::remove_file(&path).unwrap();
                // `<nanos>-<counter>-<name>`
                path.rsplit('/')
                    .next()
                    .unwrap()
                    .splitn(3, '-')
                    .nth(2)
                    .unwrap()
                    .to_owned()
            }
        };
        assert_eq!(
            saved("../../a dir/my file$(x).png").await,
            "my_file__x_.png"
        );
        assert_eq!(saved("é-ok_1.txt").await, "_-ok_1.txt");
        assert_eq!(saved("..").await, "file");
        let long = format!("{}.png", "n".repeat(120));
        assert_eq!(saved(&long).await, "n".repeat(100));
    }

    /// #270 break: tests use `:memory:`; uploads must not go into the cwd.
    #[test]
    fn in_memory_uploads_stay_out_of_the_cwd() {
        let dir = uploads_dir(":memory:").unwrap();
        let cwd = std::env::current_dir().unwrap();
        assert!(!dir.starts_with(&cwd), "{dir:?} is under {cwd:?}");
    }
}
