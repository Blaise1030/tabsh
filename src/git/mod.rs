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
