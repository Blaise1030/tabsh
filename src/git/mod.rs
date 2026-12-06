//! Worktree cards' git feature: repo lookup for the New card dialog.

pub(crate) mod ops;

use crate::AppState;
use axum::{
    Json, Router,
    extract::{Query, State},
    http::StatusCode,
    routing::get,
};
use serde::Deserialize;

pub(crate) fn routes() -> Router<AppState> {
    Router::new().route("/api/git/repo", get(repo))
}

#[derive(Deserialize)]
struct RepoQuery {
    path: String,
}

async fn repo(
    State(_st): State<AppState>,
    Query(q): Query<RepoQuery>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let path = q.path.clone();
    let result = tokio::task::spawn_blocking(move || ops::repo_info(std::path::Path::new(&path)))
        .await
        .map_err(|e| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(serde_json::json!({"error": e.to_string()})),
            )
        })?;
    match result {
        Ok(Some(info)) => Ok(Json(
            serde_json::json!({"root": info.root, "default_branch": info.default_branch}),
        )),
        Ok(None) => Ok(Json(serde_json::json!({"repo": false}))),
        Err(e) => Err((
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({"error": e.to_string()})),
        )),
    }
}

#[cfg(test)]
mod tests {
    use crate::state::router;
    use axum::http::{Method, Request, StatusCode};
    use tower::ServiceExt;
    async fn get(st: &crate::AppState, path: &str) -> (StatusCode, serde_json::Value) {
        let req = Request::builder()
            .method(Method::GET)
            .uri(format!("/api/git/repo?path={path}"))
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let res = router(st.clone()).oneshot(req).await.unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, serde_json::from_slice(&bytes).unwrap_or_default())
    }
    fn make_repo() -> std::path::PathBuf {
        let dir = crate::test_support::scratch();
        let git = |args: &[&str]| {
            let o = std::process::Command::new("git")
                .args(args)
                .current_dir(&dir)
                .output()
                .unwrap();
            assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
        };
        git(&["init", "-q", "-b", "main"]);
        git(&["config", "user.email", "t@t.t"]);
        git(&["config", "user.name", "T"]);
        std::fs::write(dir.join("f"), "x\n").unwrap();
        git(&["add", "."]);
        git(&["commit", "-qm", "i"]);
        dir
    }
    #[tokio::test]
    async fn repo_answers_root_and_default_branch_and_repo_false_outside() {
        let st = crate::test_support::test_state();
        let repo = make_repo();
        std::fs::create_dir_all(repo.join("sub")).unwrap();
        let (code, body) = get(&st, &repo.join("sub").to_string_lossy()).await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(body["default_branch"], "main");
        assert!(
            body["root"]
                .as_str()
                .unwrap()
                .ends_with(&repo.file_name().unwrap().to_string_lossy().as_ref())
        );
        let plain = crate::test_support::scratch();
        let (code, body) = get(&st, &plain.to_string_lossy()).await;
        assert_eq!(
            (code, body),
            (StatusCode::OK, serde_json::json!({"repo": false}))
        );
    }
    #[tokio::test]
    async fn detached_repo_is_a_typed_error() {
        let st = crate::test_support::test_state();
        let repo = make_repo();
        let o = std::process::Command::new("git")
            .args(["checkout", "-q", "--detach", "HEAD"])
            .current_dir(&repo)
            .output()
            .unwrap();
        assert!(o.status.success());
        let (code, body) = get(&st, &repo.to_string_lossy()).await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
        assert!(
            body["error"].as_str().unwrap().contains("default branch"),
            "{body}"
        );
    }
}
