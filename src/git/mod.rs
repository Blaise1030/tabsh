//! Worktree cards' git feature: repo lookup, Create PR, and cleanup.

pub(crate) mod ops;

use crate::{
    AppState,
    board::BoardEvent,
    sessions::{SessionInfo, store},
};
use axum::{
    Json, Router,
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{get, post},
};
use ops::{CleanupDecision, MergeCleanupOutcome};
use serde::Deserialize;
use std::time::Instant;

pub(crate) fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/git/repo", get(repo))
        .route("/api/sessions/{id}/pr", post(create_pr))
        .route("/api/sessions/{id}/changes", get(changes))
}

/// Throttled merge-cleanup pass over every worktree card that has a PR.
/// Called at daemon startup and on session sync (`GET /api/sessions`, F4.3).
pub(crate) fn check_merged_cleanups(st: &AppState) {
    let cards: Vec<SessionInfo> = {
        let db = st.db.lock().unwrap();
        let mut stmt = match db.prepare(&format!(
            "SELECT {} FROM sessions WHERE worktree_path IS NOT NULL AND pr_url IS NOT NULL AND parent IS NULL",
            store::INFO_COLUMNS
        )) {
            Ok(s) => s,
            Err(_) => return,
        };
        stmt.query_map([], store::info_row)
            .and_then(|rows| rows.collect::<Result<Vec<_>, _>>())
            .unwrap_or_default()
    };
    let now = Instant::now();
    for info in cards {
        {
            let map = st.merge_cleanup_at.lock().unwrap();
            if let Some(last) = map.get(&info.id)
                && now.duration_since(*last) < ops::MERGE_CLEANUP_THROTTLE
            {
                continue;
            }
        }
        match check_merged_cleanup_one(st, &info) {
            // Stamp throttle only after a definitive outcome (not on errors).
            Ok(()) => {
                st.merge_cleanup_at
                    .lock()
                    .unwrap()
                    .insert(info.id.clone(), now);
            }
            Err(e) => {
                eprintln!("merge cleanup for {}: {e}", info.id);
            }
        }
    }
}

/// One card: view the PR, update its state, and remove when eligible.
/// Holds the session's starting turn so remove cannot race spawn/ensure.
fn check_merged_cleanup_one(st: &AppState, info: &SessionInfo) -> Result<(), ops::GitError> {
    let (Some(wt), Some(repo), Some(branch), Some(pr_url)) = (
        info.worktree_path.as_deref(),
        info.repo_root.as_deref(),
        info.branch.as_deref(),
        info.pr_url.as_deref(),
    ) else {
        return Ok(());
    };
    let _turn = st.starting.turn(&info.id);
    let active = crate::sessions::session_active(st, &info.id);
    let wt_path = std::path::Path::new(wt);
    let default_branch = match ops::repo_info(std::path::Path::new(repo))? {
        Some(r) => r.default_branch,
        None => return Ok(()),
    };
    let managed = ops::worktrees_dir(&st.db_path).join(&info.id);
    let gh = ops::gh_path();

    // Directory already gone (partial remove): view the card's own PR by its
    // branch, and delete the local branch only when merged into default and
    // the tip is what was merged (the PR head) or already in origin/default.
    // Otherwise the branch holds commits nothing else has: keep it (#246).
    if !wt_path.is_dir() {
        let repo_p = std::path::Path::new(repo);
        let view = ops::pr_view_branch(&gh, repo_p, branch)?;
        if view.state != "merged" || view.base_ref != default_branch {
            return Ok(());
        }
        let origin_default = format!("origin/{default_branch}");
        if !ops::branch_tip_merged(repo_p, branch, &view.head_oid, &origin_default)? {
            let note = format!("kept: branch has commits not in {origin_default}");
            send_cleanup_note(st, info, note);
            return Ok(());
        }
        ops::delete_local_branch(repo_p, branch)?;
        let _ = store::clear_merged_worktree(&st.db.lock().unwrap(), &info.id, repo);
        let _ = store::set_pr(&st.db.lock().unwrap(), &info.id, &view.url, "merged");
        let _ = st.events.send(BoardEvent::Pr {
            pr: crate::board::PrEvent {
                session: info.id.clone(),
                pr_url: view.url,
                pr_state: "merged".into(),
            },
        });
        return Ok(());
    }

    let view = ops::pr_view_branch(&gh, wt_path, branch)?;
    if view.url != pr_url || info.pr_state.as_deref() != Some(view.state.as_str()) {
        let _ = store::set_pr(&st.db.lock().unwrap(), &info.id, &view.url, &view.state);
        let _ = st.events.send(BoardEvent::Pr {
            pr: crate::board::PrEvent {
                session: info.id.clone(),
                pr_url: view.url.clone(),
                pr_state: view.state.clone(),
            },
        });
    }
    // Re-check under the turn after gh (spawn may have started meanwhile).
    let active = active || crate::sessions::session_active(st, &info.id);
    let outcome = ops::try_merge_cleanup_from_view(
        &view,
        std::path::Path::new(repo),
        wt_path,
        branch,
        &default_branch,
        active,
        &managed,
    )?;
    match outcome {
        MergeCleanupOutcome::Removed => {
            let _ = store::clear_merged_worktree(&st.db.lock().unwrap(), &info.id, repo);
            let _ = store::set_pr(&st.db.lock().unwrap(), &info.id, &view.url, "merged");
            let _ = st.events.send(BoardEvent::Pr {
                pr: crate::board::PrEvent {
                    session: info.id.clone(),
                    pr_url: view.url.clone(),
                    pr_state: "merged".into(),
                },
            });
        }
        MergeCleanupOutcome::Kept(note) => send_cleanup_note(st, info, note),
        MergeCleanupOutcome::Untouched => {}
    }
    Ok(())
}

/// Stores a card's cleanup note and tells the board.
fn send_cleanup_note(st: &AppState, info: &SessionInfo, note: String) {
    let _ = store::set_cleanup_note(&st.db.lock().unwrap(), &info.id, Some(&note));
    let _ = st
        .events
        .send(BoardEvent::Status(crate::board::StatusEvent {
            id: info.id.clone(),
            status: info.status.clone(),
            status_at: info.status_at,
            note: info.note.clone(),
            source: "hook",
            cleanup_note: Some(note),
        }));
}

/// Runs the cleanup gate for a worktree card after its shell/chat have
/// stopped. Returns the keep reason when the worktree stays; `None` when
/// it was removed (or the card had no worktree). The branch is always kept.
pub(crate) fn cleanup_worktree(st: &AppState, id: &str, active: bool) -> Option<String> {
    let info = {
        let db = st.db.lock().unwrap();
        store::info(&db, id).ok().flatten()
    };
    let info = info?;
    let (Some(wt), Some(repo), Some(_branch)) = (
        info.worktree_path.as_deref(),
        info.repo_root.as_deref(),
        info.branch.as_deref(),
    ) else {
        return None;
    };
    let managed = ops::worktrees_dir(&st.db_path).join(id);
    let wt_path = std::path::Path::new(wt);
    let dirty = wt_path.is_dir() && ops::worktree_dirty(wt_path).unwrap_or(true);
    let decision = ops::cleanup_decision(dirty, active, true, wt_path, &managed);
    match decision {
        CleanupDecision::Keep(reason) => {
            let note = reason.as_str();
            let _ = store::set_cleanup_note(&st.db.lock().unwrap(), id, Some(note));
            Some(note.to_owned())
        }
        CleanupDecision::Remove => {
            if wt_path.exists()
                && let Err(e) = ops::remove_worktree(std::path::Path::new(repo), wt_path)
            {
                // A remove that fails mid-flight keeps the tree with a note.
                let note = format!("kept: local changes ({e})");
                let _ = store::set_cleanup_note(&st.db.lock().unwrap(), id, Some(&note));
                return Some(note);
            }
            let _ = store::set_cleanup_note(&st.db.lock().unwrap(), id, None);
            None
        }
    }
}

/// Recreates a missing worktree before PTY/ACP start. Plain cards are a
/// no-op. Failures are typed and written to `cleanup_note` for the card.
pub(crate) fn ensure_session_worktree(
    st: &AppState,
    info: &SessionInfo,
) -> Result<(), ops::GitError> {
    let (Some(wt), Some(repo), Some(branch)) = (
        info.worktree_path.as_deref(),
        info.repo_root.as_deref(),
        info.branch.as_deref(),
    ) else {
        return Ok(());
    };
    match ops::ensure_worktree(std::path::Path::new(repo), std::path::Path::new(wt), branch) {
        Ok(()) => {
            let _ = store::set_cleanup_note(&st.db.lock().unwrap(), &info.id, None);
            Ok(())
        }
        Err(e) => {
            let _ = store::set_cleanup_note(&st.db.lock().unwrap(), &info.id, Some(&e.0));
            let _ = st
                .events
                .send(BoardEvent::Status(crate::board::StatusEvent {
                    id: info.id.clone(),
                    status: info.status.clone(),
                    status_at: info.status_at,
                    note: info.note.clone(),
                    source: "user",
                    cleanup_note: Some(e.0.clone()),
                }));
            Err(e)
        }
    }
}

/// A PR's title and body for a card: the title is the card's name, else its
/// prompt's first line, else the branch; the body is the card's prompt, else
/// empty. The name wins even when unpinned: after launch `pending_prompt` is
/// cleared, and the derived title on the card is still the right PR title.
pub(crate) fn pr_title_body(info: &SessionInfo) -> (String, String) {
    let title = {
        let name = info.name.trim();
        if !name.is_empty() {
            name.to_owned()
        } else if let Some(t) = info
            .pending_prompt
            .as_deref()
            .and_then(crate::board::prompt_title)
        {
            t
        } else if let Some(b) = &info.branch {
            b.clone()
        } else {
            info.name.clone()
        }
    };
    let body = info.pending_prompt.clone().unwrap_or_default();
    (title, body)
}

#[derive(Deserialize, Default)]
struct CreatePr {
    #[serde(default)]
    draft: bool,
}

type ApiErr = (StatusCode, Json<serde_json::Value>);
fn api_err(code: StatusCode, msg: impl Into<String>) -> ApiErr {
    (code, Json(serde_json::json!({"error": msg.into()})))
}

/// Pushes the card's branch and opens its PR (or links the existing one),
/// then records the PR on the card and tells every page through the board
/// events socket. Every git/`gh` failure is the response's error: nothing
/// falls back silently.
async fn create_pr(
    State(st): State<AppState>,
    Path(id): Path<String>,
    body: Option<Json<CreatePr>>,
) -> Result<Json<SessionInfo>, ApiErr> {
    let draft = body.map(|Json(b)| b.draft).unwrap_or(false);
    tokio::task::spawn_blocking(move || create_pr_blocking(&st, &id, draft))
        .await
        .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
}

fn create_pr_blocking(st: &AppState, id: &str, draft: bool) -> Result<Json<SessionInfo>, ApiErr> {
    let info = {
        let db = st.db.lock().unwrap();
        store::info(&db, id)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    };
    let Some(info) = info else {
        return Err(api_err(StatusCode::NOT_FOUND, "no such card"));
    };
    if info.parent.is_some() {
        return Err(api_err(
            StatusCode::CONFLICT,
            "a side terminal has no pull request",
        ));
    }
    let (Some(worktree), Some(branch)) = (info.worktree_path.clone(), info.branch.clone()) else {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            "not a worktree card: it has no branch to push",
        ));
    };
    let wt = std::path::Path::new(&worktree);
    if !wt.is_dir() {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            format!("worktree {worktree} is gone"),
        ));
    }
    let (title, body) = pr_title_body(&info);
    let gh = ops::gh_path();
    ops::push_branch(wt, &branch).map_err(|e| api_err(StatusCode::BAD_REQUEST, e.to_string()))?;
    let pr = ops::create_pr(&gh, wt, &title, &body, draft)
        .map_err(|e| api_err(StatusCode::BAD_REQUEST, e.to_string()))?;
    let updated = {
        let db = st.db.lock().unwrap();
        store::set_pr(&db, id, &pr.url, &pr.state)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        store::info(&db, id)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    };
    let updated = updated.ok_or_else(|| api_err(StatusCode::NOT_FOUND, "no such card"))?;
    let _ = st.events.send(BoardEvent::Pr {
        pr: crate::board::PrEvent {
            session: id.to_owned(),
            pr_url: pr.url,
            pr_state: pr.state,
        },
    });
    Ok(Json(updated))
}

/// The files a worktree card's branch changed since it left the default
/// branch (`ops::changed_files`), for the panel's Pull request tab. Reads
/// only; the card comes from the session store, never from the request.
async fn changes(
    State(st): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<serde_json::Value>, ApiErr> {
    tokio::task::spawn_blocking(move || changes_blocking(&st, &id))
        .await
        .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
}

fn changes_blocking(st: &AppState, id: &str) -> Result<Json<serde_json::Value>, ApiErr> {
    let info = {
        let db = st.db.lock().unwrap();
        store::info(&db, id)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    };
    let Some(info) = info else {
        return Err(api_err(StatusCode::NOT_FOUND, "no such card"));
    };
    let (None, Some(worktree), Some(branch)) = (&info.parent, &info.worktree_path, &info.branch)
    else {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            "not a worktree card: it has no branch to compare",
        ));
    };
    let wt = std::path::Path::new(worktree);
    let repo_root = info.repo_root.as_deref().map_or(wt, std::path::Path::new);
    let changes = ops::changed_files(repo_root, wt)
        .map_err(|e| api_err(StatusCode::BAD_REQUEST, e.to_string()))?;
    Ok(Json(serde_json::json!({
        "root": worktree,
        "base": changes.base,
        "branch": branch,
        "files": changes.files,
        "truncated": changes.truncated,
        "patch": changes.patch,
        "skipped": changes.skipped,
    })))
}

#[derive(Deserialize)]
struct RepoQuery {
    path: String,
}

/// `~` / `~/…` as home, matching `files/folders`: the New card chip shows
/// tildified paths, and git itself does not expand them.
fn expand_repo_path(path: &str) -> std::path::PathBuf {
    let home = || {
        std::env::var_os("HOME")
            .map_or_else(|| std::path::PathBuf::from("/"), std::path::PathBuf::from)
    };
    match path.strip_prefix('~') {
        Some("") => home(),
        Some(rest) if rest.starts_with('/') => home().join(rest.trim_start_matches('/')),
        _ => std::path::PathBuf::from(path),
    }
}

async fn repo(
    State(_st): State<AppState>,
    Query(q): Query<RepoQuery>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let path = expand_repo_path(&q.path);
    let result = tokio::task::spawn_blocking(move || ops::repo_info(&path))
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
    use super::*;
    use crate::{sessions::store, state::router};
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
    async fn get_changes(st: &crate::AppState, id: &str) -> (StatusCode, serde_json::Value) {
        get_changes_at(st, &format!("/api/sessions/{id}/changes")).await
    }
    async fn get_changes_at(st: &crate::AppState, uri: &str) -> (StatusCode, serde_json::Value) {
        let req = Request::builder()
            .method(Method::GET)
            .uri(uri)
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
    /// A worktree card in a real repo, made as session creation makes it.
    fn worktree_card(st: &crate::AppState) -> (String, std::path::PathBuf) {
        let repo = make_repo();
        let db = st.db.lock().unwrap();
        let card = store::insert_card(
            &db,
            &store::NewCard {
                cwd: Some(&repo.to_string_lossy()),
                ..Default::default()
            },
        )
        .unwrap();
        let branch = format!("tabsh/{}", card.id);
        let wt = ops::worktrees_dir(&st.db_path).join(&card.id);
        ops::create_worktree(&repo, &wt, &branch, "main").unwrap();
        db.execute(
            "UPDATE sessions SET cwd=?1, repo_root=?2, worktree_path=?3, branch=?4 WHERE id=?5",
            rusqlite::params![
                wt.to_string_lossy(),
                repo.to_string_lossy(),
                wt.to_string_lossy(),
                branch,
                card.id
            ],
        )
        .unwrap();
        (card.id, wt)
    }
    #[tokio::test]
    async fn changes_route_lists_the_worktrees_files_with_root_base_and_branch() {
        let st = crate::test_support::test_state_at(
            crate::test_support::scratch()
                .join("state.db")
                .to_str()
                .unwrap(),
        );
        let (id, wt) = worktree_card(&st);
        std::fs::write(wt.join("f"), "x\nedited\n").unwrap();
        std::fs::write(wt.join("loose.txt"), "u\n").unwrap();
        let (code, body) = get_changes(&st, &id).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["root"], wt.to_string_lossy().as_ref());
        assert_eq!(body["base"], "main");
        assert_eq!(body["branch"], format!("tabsh/{id}"));
        assert_eq!(body["truncated"], 0);
        assert_eq!(
            body["files"],
            serde_json::json!([
                {"path": "f", "status": "M"},
                {"path": "loose.txt", "status": "A"},
            ])
        );
    }
    #[tokio::test]
    async fn changes_route_sends_the_patch_of_the_tracked_changes_and_no_skipped_files() {
        let st = crate::test_support::test_state_at(
            crate::test_support::scratch()
                .join("state.db")
                .to_str()
                .unwrap(),
        );
        let (id, wt) = worktree_card(&st);
        std::fs::write(wt.join("f"), "x\nedited\n").unwrap();
        let (code, body) = get_changes(&st, &id).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        let patch = body["patch"].as_str().expect("a patch string");
        assert!(patch.starts_with("diff --git a/f b/f\n"), "{patch}");
        assert!(patch.contains("\n x\n+edited\n"), "{patch}");
        assert_eq!(body["skipped"], serde_json::json!([]));
    }
    #[tokio::test]
    async fn changes_route_names_the_files_it_shows_no_lines_for_by_reason() {
        let st = crate::test_support::test_state_at(
            crate::test_support::scratch()
                .join("state.db")
                .to_str()
                .unwrap(),
        );
        let (id, wt) = worktree_card(&st);
        std::os::unix::fs::symlink("/etc/hosts", wt.join("link")).unwrap();
        std::fs::File::create(wt.join("big"))
            .unwrap()
            .set_len(300 * 1024)
            .unwrap();
        let (code, body) = get_changes(&st, &id).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        // The reasons are the web's: kebab-case words.
        assert_eq!(
            body["skipped"],
            serde_json::json!([
                {"path": "big", "reason": "too-large"},
                {"path": "link", "reason": "not-a-file"},
            ])
        );
        assert_eq!(body["patch"], "");
    }
    #[tokio::test]
    async fn changes_route_uses_nothing_the_request_carries_beyond_the_card_id() {
        let st = crate::test_support::test_state_at(
            crate::test_support::scratch()
                .join("state.db")
                .to_str()
                .unwrap(),
        );
        let (id, wt) = worktree_card(&st);
        std::fs::write(wt.join("f"), "x\nedited\n").unwrap();
        let (_, plain) = get_changes(&st, &id).await;
        let uri =
            format!("/api/sessions/{id}/changes?path=../../etc/passwd&file=f&patch=0&budget=1");
        let (code, asked) = get_changes_at(&st, &uri).await;
        assert_eq!(code, StatusCode::OK, "{asked}");
        assert_eq!(asked, plain);
        assert!(!asked["patch"].as_str().unwrap().contains("passwd"));
    }
    #[tokio::test]
    async fn changes_route_caps_the_list_and_counts_the_rest() {
        let st = crate::test_support::test_state_at(
            crate::test_support::scratch()
                .join("state.db")
                .to_str()
                .unwrap(),
        );
        let (id, wt) = worktree_card(&st);
        for i in 0..ops::CHANGES_LIMIT + 7 {
            std::fs::write(wt.join(format!("n{i:04}.txt")), "x\n").unwrap();
        }
        let (code, body) = get_changes(&st, &id).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["files"].as_array().unwrap().len(), 500);
        assert_eq!(body["truncated"], 7);
        // Exactly the limit leaves nothing out.
        for i in 0..ops::CHANGES_LIMIT + 7 - 500 {
            std::fs::remove_file(wt.join(format!("n{:04}.txt", ops::CHANGES_LIMIT + 6 - i)))
                .unwrap();
        }
        let (_, body) = get_changes(&st, &id).await;
        assert_eq!(body["files"].as_array().unwrap().len(), 500);
        assert_eq!(body["truncated"], 0);
    }
    #[tokio::test]
    async fn changes_route_refuses_what_has_no_worktree_and_reports_a_missing_one() {
        let st = crate::test_support::test_state_at(
            crate::test_support::scratch()
                .join("state.db")
                .to_str()
                .unwrap(),
        );
        let (code, _) = get_changes(&st, "missing").await;
        assert_eq!(code, StatusCode::NOT_FOUND);
        let (plain, side) = {
            let db = st.db.lock().unwrap();
            let plain = store::insert_card(&db, &store::NewCard::default()).unwrap();
            let side = store::insert_card(
                &db,
                &store::NewCard {
                    parent: Some(&plain.id),
                    ..Default::default()
                },
            )
            .unwrap();
            (plain.id, side.id)
        };
        for id in [plain, side] {
            let (code, body) = get_changes(&st, &id).await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
            assert!(
                body["error"].as_str().unwrap().contains("worktree"),
                "{body}"
            );
        }
        // A card merge cleanup has cleared: the repo root stays, the worktree and branch go.
        let (cleared, _) = worktree_card(&st);
        {
            let db = st.db.lock().unwrap();
            let root: String = db
                .query_row(
                    "SELECT repo_root FROM sessions WHERE id=?1",
                    [&cleared],
                    |r| r.get(0),
                )
                .unwrap();
            store::clear_merged_worktree(&db, &cleared, &root).unwrap();
        }
        let (code, body) = get_changes(&st, &cleared).await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        // The worktree folder is gone: git's own message, as a 400.
        let (id, wt) = worktree_card(&st);
        std::fs::remove_dir_all(&wt).unwrap();
        let (code, body) = get_changes(&st, &id).await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert!(
            body["error"]
                .as_str()
                .unwrap()
                .contains(wt.to_string_lossy().as_ref()),
            "{body}"
        );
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

    #[test]
    fn expand_repo_path_reads_tilde_as_home() {
        let home = std::env::var("HOME").expect("HOME");
        assert_eq!(
            expand_repo_path("~").as_os_str(),
            std::ffi::OsStr::new(&home)
        );
        assert_eq!(
            expand_repo_path("~/code/tabsh").as_os_str(),
            std::ffi::OsStr::new(&format!("{home}/code/tabsh"))
        );
        assert_eq!(
            expand_repo_path("/tmp/x").as_os_str(),
            std::ffi::OsStr::new("/tmp/x")
        );
        assert_eq!(
            expand_repo_path("~bob/x").as_os_str(),
            std::ffi::OsStr::new("~bob/x")
        );
    }

    #[tokio::test]
    async fn repo_expands_a_tilde_home_path() {
        let st = crate::test_support::test_state();
        let home = std::env::var("HOME").expect("HOME");
        let repo = make_repo();
        // Under $HOME so a ~/… query matches the New card chip's tildified path.
        let under_home =
            std::path::PathBuf::from(&home).join(format!("tabsh-git-tilde-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&under_home);
        std::fs::rename(&repo, &under_home).unwrap();
        let tilde = format!(
            "~/{}",
            under_home
                .strip_prefix(&home)
                .unwrap()
                .to_string_lossy()
                .replace('/', "%2F")
        );
        let (code, body) = get(&st, &tilde).await;
        let _ = std::fs::remove_dir_all(&under_home);
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["default_branch"], "main");
        assert_eq!(body["root"], under_home.to_string_lossy().as_ref());
    }
    fn info(pinned: bool, name: &str, prompt: Option<&str>, branch: Option<&str>) -> SessionInfo {
        SessionInfo {
            id: "x".into(),
            name: name.into(),
            status: "in_progress".into(),
            status_at: 0,
            note: None,
            cwd: None,
            pinned,
            pending_prompt: prompt.map(str::to_owned),
            pending_command: None,
            agent_command: None,
            parent: None,
            mode: "tui".into(),
            acp_command: None,
            repo_root: None,
            worktree_path: None,
            branch: branch.map(str::to_owned),
            pr_url: None,
            pr_state: None,
            cleanup_note: None,
        }
    }
    #[test]
    fn pr_title_is_name_then_prompt_first_line_then_branch_body_is_prompt() {
        // The card's name wins over the prompt; body is the whole prompt.
        assert_eq!(
            pr_title_body(&info(
                true,
                "Chosen",
                Some("prompt line\nmore"),
                Some("tabsh/x")
            )),
            ("Chosen".to_string(), "prompt line\nmore".to_string())
        );
        // An unpinned (derived) name still wins: after launch the prompt is gone.
        assert_eq!(
            pr_title_body(&info(
                false,
                "Derived",
                Some("  first line  \nsecond"),
                Some("tabsh/x")
            )),
            ("Derived".to_string(), "  first line  \nsecond".to_string())
        );
        // Empty name: the prompt's first line, then the branch.
        assert_eq!(
            pr_title_body(&info(
                false,
                "  ",
                Some("  first line  \nsecond"),
                Some("tabsh/x")
            )),
            (
                "first line".to_string(),
                "  first line  \nsecond".to_string()
            )
        );
        // No name and no prompt: the branch, and an empty body.
        assert_eq!(
            pr_title_body(&info(false, "", None, Some("tabsh/x"))),
            ("tabsh/x".to_string(), String::new())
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

    static GH_ENV: std::sync::Mutex<()> = std::sync::Mutex::new(());
    async fn post_pr(
        st: &crate::AppState,
        id: &str,
        draft: bool,
    ) -> (StatusCode, serde_json::Value) {
        let req = Request::builder()
            .method(Method::POST)
            .uri(format!("/api/sessions/{id}/pr"))
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .header("Content-Type", "application/json")
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::from(
                serde_json::json!({"draft": draft}).to_string(),
            ))
            .unwrap();
        let res = router(st.clone()).oneshot(req).await.unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, serde_json::from_slice(&bytes).unwrap_or_default())
    }
    // GH_ENV is a process-wide env mutex: holding it across awaits is the point
    // (no other test may touch TABSH_GH while we await the route).
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn create_pr_route_pushes_links_and_records_and_plain_card_is_400() {
        let _g = GH_ENV.lock().unwrap();
        use std::os::unix::fs::PermissionsExt;
        let dir = crate::test_support::scratch();
        // Fake gh: create prints a URL; view (existing) prints merged JSON.
        let gh = dir.join("gh");
        std::fs::write(&gh, "#!/bin/sh\nif [ \"$2\" = create ]; then echo https://github.com/o/r/pull/3; exit 0; fi\nif [ \"$2\" = view ]; then echo '{\"state\":\"OPEN\",\"url\":\"https://github.com/o/r/pull/3\",\"baseRefName\":\"main\",\"headRefOid\":\"a\"}'; exit 0; fi\nexit 1\n").unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        // SAFETY: GH_ENV serialises TABSH_GH in this module's tests.
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let repo = make_repo();
        // A bare origin so the push has somewhere to go.
        let bare = dir.join("bare.git");
        let o = std::process::Command::new("git")
            .args(["init", "-q", "--bare", bare.to_str().unwrap()])
            .output()
            .unwrap();
        assert!(o.status.success());
        let o = std::process::Command::new("git")
            .args(["remote", "add", "origin", bare.to_str().unwrap()])
            .current_dir(&repo)
            .output()
            .unwrap();
        assert!(o.status.success());
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        // A worktree card, made as session creation makes it.
        let wt_root = crate::git::ops::worktrees_dir(&st.db_path);
        let (card_id, wt) = {
            let db = st.db.lock().unwrap();
            let card = store::insert_card(
                &db,
                &store::NewCard {
                    cwd: Some(&repo.to_string_lossy()),
                    prompt: Some("Ship it"),
                    ..Default::default()
                },
            )
            .unwrap();
            let branch = format!("tabsh/{}", card.id);
            let wt = wt_root.join(&card.id);
            crate::git::ops::create_worktree(&repo, &wt, &branch, "main").unwrap();
            db.execute(
                "UPDATE sessions SET cwd=?1, repo_root=?2, worktree_path=?3, branch=?4 WHERE id=?5",
                rusqlite::params![
                    wt.to_string_lossy(),
                    repo.to_string_lossy(),
                    wt.to_string_lossy(),
                    branch,
                    card.id
                ],
            )
            .unwrap();
            (card.id, wt)
        };
        // A commit on the branch, so there is something to push.
        std::fs::write(wt.join("work.txt"), "work\n").unwrap();
        for args in [&["add", "."][..], &["commit", "-qm", "work"][..]] {
            let o = std::process::Command::new("git")
                .args(args)
                .current_dir(&wt)
                .output()
                .unwrap();
            assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
        }
        let (code, body) = post_pr(&st, &card_id, false).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["pr_url"], "https://github.com/o/r/pull/3");
        assert_eq!(body["pr_state"], "open");
        // The branch must have been pushed: a missing push would leave origin bare.
        let branch = format!("tabsh/{card_id}");
        let listed = std::process::Command::new("git")
            .args([
                "--git-dir",
                bare.to_str().unwrap(),
                "branch",
                "--list",
                &branch,
            ])
            .output()
            .unwrap();
        assert!(
            listed.status.success() && String::from_utf8_lossy(&listed.stdout).contains(&branch),
            "origin must have received {branch}"
        );
        // Draft uses the same route with draft: true (ops covers the argv).
        let (code, body) = post_pr(&st, &card_id, true).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["pr_url"], "https://github.com/o/r/pull/3");
        // A plain card has no branch: a typed 400, no silent fallback.
        let plain = {
            let db = st.db.lock().unwrap();
            store::insert_card(&db, &store::NewCard::default()).unwrap()
        };
        let (code, body) = post_pr(&st, &plain.id, false).await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert!(
            body["error"].as_str().unwrap().contains("worktree"),
            "{body}"
        );
        let (code, _) = post_pr(&st, "missing", false).await;
        assert_eq!(code, StatusCode::NOT_FOUND);
        // SAFETY: as above.
        unsafe { std::env::remove_var("TABSH_GH") };
    }

    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn create_pr_route_surfaces_gh_and_push_errors() {
        let _g = GH_ENV.lock().unwrap();
        use std::os::unix::fs::PermissionsExt;
        let dir = crate::test_support::scratch();
        let gh = dir.join("gh");
        std::fs::write(
            &gh,
            "#!/bin/sh\necho 'You are not logged into any GitHub hosts. Run gh auth login' >&2\nexit 1\n",
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        // SAFETY: GH_ENV serialises TABSH_GH in this module's tests.
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let repo = make_repo();
        let bare = dir.join("bare.git");
        assert!(
            std::process::Command::new("git")
                .args(["init", "-q", "--bare", bare.to_str().unwrap()])
                .output()
                .unwrap()
                .status
                .success()
        );
        assert!(
            std::process::Command::new("git")
                .args(["remote", "add", "origin", bare.to_str().unwrap()])
                .current_dir(&repo)
                .output()
                .unwrap()
                .status
                .success()
        );
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let wt_root = crate::git::ops::worktrees_dir(&st.db_path);
        let card_id = {
            let db = st.db.lock().unwrap();
            let card = store::insert_card(
                &db,
                &store::NewCard {
                    cwd: Some(&repo.to_string_lossy()),
                    prompt: Some("Ship it"),
                    ..Default::default()
                },
            )
            .unwrap();
            let branch = format!("tabsh/{}", card.id);
            let wt = wt_root.join(&card.id);
            crate::git::ops::create_worktree(&repo, &wt, &branch, "main").unwrap();
            db.execute(
                "UPDATE sessions SET cwd=?1, repo_root=?2, worktree_path=?3, branch=?4 WHERE id=?5",
                rusqlite::params![
                    wt.to_string_lossy(),
                    repo.to_string_lossy(),
                    wt.to_string_lossy(),
                    branch,
                    card.id
                ],
            )
            .unwrap();
            card.id
        };
        let (code, body) = post_pr(&st, &card_id, false).await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert!(
            body["error"].as_str().unwrap().contains("gh auth login"),
            "unauthenticated gh must reach the client: {body}"
        );
        // No origin: the push fails before gh, and the error is the response.
        assert!(
            std::process::Command::new("git")
                .args(["remote", "remove", "origin"])
                .current_dir(&repo)
                .output()
                .unwrap()
                .status
                .success()
        );
        let good = dir.join("good-gh");
        std::fs::write(
            &good,
            "#!/bin/sh\necho https://github.com/o/r/pull/1; exit 0\n",
        )
        .unwrap();
        std::fs::set_permissions(&good, std::fs::Permissions::from_mode(0o755)).unwrap();
        unsafe { std::env::set_var("TABSH_GH", &good) };
        let (code, body) = post_pr(&st, &card_id, false).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert!(
            body["error"].as_str().is_some_and(|e| !e.is_empty()),
            "a rejected push must not fall back silently: {body}"
        );
    }

    /// Break: a second check_merged_cleanups inside the throttle window must
    /// not re-run `gh`; clearing the map (as a restart does) retries (F4.3).
    #[test]
    fn check_merged_cleanups_throttles_gh_per_card() {
        let _g = GH_ENV.lock().unwrap();
        use std::os::unix::fs::PermissionsExt;
        let scratch = crate::test_support::scratch();
        let db_path = scratch.join("state.db");
        let st = crate::test_support::test_state_at(db_path.to_str().unwrap());
        let repo = make_repo();
        let git = |args: &[&str]| {
            let o = std::process::Command::new("git")
                .args(args)
                .current_dir(&repo)
                .output()
                .unwrap();
            assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
        };
        git(&["update-ref", "refs/remotes/origin/main", "main"]);
        let card = {
            let db = st.db.lock().unwrap();
            store::insert_card(
                &db,
                &store::NewCard {
                    name: Some("throttle"),
                    status: "in_progress",
                    cwd: Some(repo.to_str().unwrap()),
                    repo_root: Some(repo.to_str().unwrap()),
                    worktree_path: Some("pending"),
                    branch: Some("tabsh/pending"),
                    pr_url: Some("https://github.com/o/r/pull/9"),
                    pr_state: Some("open"),
                    ..Default::default()
                },
            )
            .unwrap()
        };
        let wt = ops::worktrees_dir(&st.db_path).join(&card.id);
        ops::create_worktree(&repo, &wt, &format!("tabsh/{}", card.id), "main").unwrap();
        {
            let db = st.db.lock().unwrap();
            db.execute(
                "UPDATE sessions SET worktree_path = ?1, branch = ?2, cwd = ?1 WHERE id = ?3",
                rusqlite::params![wt.to_str().unwrap(), format!("tabsh/{}", card.id), card.id],
            )
            .unwrap();
        }
        let head = std::process::Command::new("git")
            .args(["-C", wt.to_str().unwrap(), "rev-parse", "HEAD"])
            .output()
            .unwrap();
        let head = String::from_utf8_lossy(&head.stdout).trim().to_owned();
        let log = scratch.join("gh.log");
        let gh = scratch.join("gh");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\n{{ echo ---; for a in \"$@\"; do echo \"$a\"; done; }} >> '{}'\nif [ \"$2\" = view ]; then echo '{{\"state\":\"OPEN\",\"url\":\"https://github.com/o/r/pull/9\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1\n",
                log.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        check_merged_cleanups(&st);
        check_merged_cleanups(&st);
        let text = std::fs::read_to_string(&log).unwrap_or_default();
        let views = text.matches("pr\nview").count();
        assert_eq!(
            views, 1,
            "second check inside the window must not re-run gh: {text}"
        );
        assert!(
            text.contains(&format!("view\ntabsh/{}\n", card.id)),
            "the PR is looked up by the card's branch (#246): {text}"
        );
        // Restart clears the throttle map.
        st.merge_cleanup_at.lock().unwrap().clear();
        check_merged_cleanups(&st);
        let text = std::fs::read_to_string(&log).unwrap_or_default();
        let views = text.matches("pr\nview").count();
        assert_eq!(views, 2, "after restart the check runs again: {text}");
        unsafe { std::env::remove_var("TABSH_GH") };
        assert!(wt.is_dir(), "OPEN PR must not remove the worktree");
    }

    /// Break: GET /api/sessions (session sync) must kick off merge cleanup (F4.3).
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn list_sessions_runs_merge_cleanup() {
        let _g = GH_ENV.lock().unwrap();
        use std::os::unix::fs::PermissionsExt;
        let scratch = crate::test_support::scratch();
        let db_path = scratch.join("state.db");
        let st = crate::test_support::test_state_at(db_path.to_str().unwrap());
        let repo = make_repo();
        let git = |args: &[&str]| {
            let o = std::process::Command::new("git")
                .args(args)
                .current_dir(&repo)
                .output()
                .unwrap();
            assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
        };
        git(&["update-ref", "refs/remotes/origin/main", "main"]);
        let card = {
            let db = st.db.lock().unwrap();
            store::insert_card(
                &db,
                &store::NewCard {
                    name: Some("sync"),
                    status: "in_progress",
                    cwd: Some(repo.to_str().unwrap()),
                    repo_root: Some(repo.to_str().unwrap()),
                    worktree_path: Some("pending"),
                    branch: Some("tabsh/pending"),
                    pr_url: Some("https://github.com/o/r/pull/10"),
                    pr_state: Some("open"),
                    ..Default::default()
                },
            )
            .unwrap()
        };
        let wt = ops::worktrees_dir(&st.db_path).join(&card.id);
        ops::create_worktree(&repo, &wt, &format!("tabsh/{}", card.id), "main").unwrap();
        {
            let db = st.db.lock().unwrap();
            db.execute(
                "UPDATE sessions SET worktree_path = ?1, branch = ?2, cwd = ?1 WHERE id = ?3",
                rusqlite::params![wt.to_str().unwrap(), format!("tabsh/{}", card.id), card.id],
            )
            .unwrap();
        }
        let head = std::process::Command::new("git")
            .args(["-C", wt.to_str().unwrap(), "rev-parse", "HEAD"])
            .output()
            .unwrap();
        let head = String::from_utf8_lossy(&head.stdout).trim().to_owned();
        git(&["merge", "-q", "--ff-only", &format!("tabsh/{}", card.id)]);
        git(&["update-ref", "refs/remotes/origin/main", "main"]);
        let log = scratch.join("gh.log");
        let gh = scratch.join("gh");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\n{{ echo ---; for a in \"$@\"; do echo \"$a\"; done; }} >> '{}'\nif [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/10\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1\n",
                log.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let req = Request::builder()
            .method(Method::GET)
            .uri("/api/sessions")
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let res = router(st.clone()).oneshot(req).await.unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        // spawn_blocking from list_sessions; wait for cleanup to finish.
        for _ in 0..50 {
            if !wt.exists() {
                break;
            }
            std::thread::sleep(std::time::Duration::from_millis(50));
        }
        unsafe { std::env::remove_var("TABSH_GH") };
        assert!(!wt.exists(), "session sync must run merge cleanup");
        assert!(
            !std::fs::read_to_string(&log).unwrap_or_default().is_empty(),
            "gh must have been called from the sync path"
        );
    }

    /// A card whose worktree folder is gone, with a branch `tabsh/<id>` that
    /// has one commit past `main`. `origin/main` is `main` (or the branch tip
    /// when `pushed`). The fake `gh` answers a branch-less `pr view` with an
    /// unrelated merged PR (#77) and `pr view tabsh/<id>` with `own`, a
    /// `state` and `headRefOid` pair.
    fn gone_worktree_card(
        own: (&str, &str),
        pushed: bool,
    ) -> (
        AppState,
        std::path::PathBuf,
        String,
        String,
        std::path::PathBuf,
    ) {
        use std::os::unix::fs::PermissionsExt;
        let scratch = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(scratch.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let git = |args: &[&str]| {
            let o = std::process::Command::new("git")
                .args(args)
                .current_dir(&repo)
                .output()
                .unwrap();
            assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
            String::from_utf8_lossy(&o.stdout).trim().to_owned()
        };
        let card = {
            let db = st.db.lock().unwrap();
            store::insert_card(
                &db,
                &store::NewCard {
                    name: Some("gone"),
                    status: "in_progress",
                    cwd: Some(repo.to_str().unwrap()),
                    repo_root: Some(repo.to_str().unwrap()),
                    worktree_path: Some("pending"),
                    branch: Some("tabsh/pending"),
                    pr_url: Some("https://github.com/o/r/pull/9"),
                    pr_state: Some("open"),
                    ..Default::default()
                },
            )
            .unwrap()
        };
        let branch = format!("tabsh/{}", card.id);
        git(&["checkout", "-q", "-b", &branch]);
        std::fs::write(repo.join("f"), "unpushed\n").unwrap();
        git(&["commit", "-qam", "unpushed"]);
        let tip = git(&["rev-parse", "HEAD"]);
        git(&["checkout", "-q", "main"]);
        let origin = if pushed {
            tip.clone()
        } else {
            git(&["rev-parse", "main"])
        };
        git(&["update-ref", "refs/remotes/origin/main", &origin]);
        let wt = ops::worktrees_dir(&st.db_path).join(&card.id);
        {
            let db = st.db.lock().unwrap();
            db.execute(
                "UPDATE sessions SET worktree_path = ?1, branch = ?2 WHERE id = ?3",
                rusqlite::params![wt.to_str().unwrap(), branch, card.id],
            )
            .unwrap();
        }
        let head = if own.1 == "TIP" {
            tip.clone()
        } else {
            own.1.to_owned()
        };
        let log = scratch.join("gh.log");
        let gh = scratch.join("gh");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\n{{ echo ---; for a in \"$@\"; do echo \"$a\"; done; }} >> '{log}'\n\
                 if [ \"$2\" = view ] && [ \"$3\" = '{branch}' ]; then echo '{{\"state\":\"{st}\",\"url\":\"https://github.com/o/r/pull/9\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\n\
                 if [ \"$2\" = view ]; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/77\",\"baseRefName\":\"main\",\"headRefOid\":\"0000000000000000000000000000000000000077\"}}'; exit 0; fi\n\
                 exit 1\n",
                log = log.display(),
                st = own.0,
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        (st, repo, card.id, tip, gh)
    }

    fn branch_exists(repo: &std::path::Path, branch: &str) -> bool {
        std::process::Command::new("git")
            .args(["-C", repo.to_str().unwrap(), "rev-parse", "--verify", "-q"])
            .arg(format!("refs/heads/{branch}"))
            .output()
            .unwrap()
            .status
            .success()
    }

    fn run_one(st: &AppState, id: &str, gh: &std::path::Path) -> Result<(), ops::GitError> {
        let info = store::info(&st.db.lock().unwrap(), id).unwrap().unwrap();
        unsafe { std::env::set_var("TABSH_GH", gh) };
        let r = check_merged_cleanup_one(st, &info);
        unsafe { std::env::remove_var("TABSH_GH") };
        r
    }

    /// #246 break: with the worktree gone, another branch's merged PR (what a
    /// branch-less `gh pr view` from the main checkout returns) must not
    /// delete the card's branch or replace its PR.
    #[test]
    fn gone_worktree_ignores_another_branchs_merged_pr() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, _tip, gh) = gone_worktree_card(("OPEN", "TIP"), false);
        let branch = format!("tabsh/{id}");
        run_one(&st, &id, &gh).unwrap();
        assert!(
            branch_exists(&repo, &branch),
            "the card's unpushed branch must survive"
        );
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        assert_eq!(
            info.pr_url.as_deref(),
            Some("https://github.com/o/r/pull/9")
        );
        assert_eq!(info.branch.as_deref(), Some(branch.as_str()));
    }

    /// #246: the card's own PR merged, and its branch tip is in
    /// `origin/main`: the branch is deleted and the card marked merged.
    #[test]
    fn gone_worktree_deletes_branch_merged_by_its_own_pr() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, _tip, gh) =
            gone_worktree_card(("MERGED", "1111111111111111111111111111111111111111"), true);
        run_one(&st, &id, &gh).unwrap();
        assert!(!branch_exists(&repo, &format!("tabsh/{id}")));
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        assert_eq!(info.pr_state.as_deref(), Some("merged"));
        assert_eq!(
            info.pr_url.as_deref(),
            Some("https://github.com/o/r/pull/9")
        );
        assert_eq!(info.branch, None);
    }

    /// #246: a squash merge leaves the tip out of `origin/main`, but a tip
    /// equal to the merged PR's head is still exactly what was merged.
    #[test]
    fn gone_worktree_deletes_squash_merged_branch_at_pr_head() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, _tip, gh) = gone_worktree_card(("MERGED", "TIP"), false);
        run_one(&st, &id, &gh).unwrap();
        assert!(!branch_exists(&repo, &format!("tabsh/{id}")));
    }

    /// #246 break: the card's own PR merged, but the branch has a commit
    /// that is neither the PR head nor in `origin/main`: keep the branch
    /// and show a cleanup note.
    #[test]
    fn gone_worktree_keeps_branch_with_commits_not_in_default() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, _tip, gh) = gone_worktree_card(
            ("MERGED", "1111111111111111111111111111111111111111"),
            false,
        );
        let branch = format!("tabsh/{id}");
        run_one(&st, &id, &gh).unwrap();
        assert!(
            branch_exists(&repo, &branch),
            "unmerged commits must survive"
        );
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        assert_eq!(info.branch.as_deref(), Some(branch.as_str()));
        assert!(
            info.cleanup_note
                .as_deref()
                .is_some_and(|n| n.starts_with("kept:")),
            "{:?}",
            info.cleanup_note
        );
    }

    /// #246 break: the worktree exists but was switched off the card's
    /// branch onto `origin/main`; the PR merged. The branch still holds an
    /// unpushed commit, so neither it nor the worktree may be removed.
    #[test]
    fn switched_worktree_keeps_branch_with_unpushed_commits() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, _tip, gh) = gone_worktree_card(("MERGED", "PLACEHOLDER"), false);
        let branch = format!("tabsh/{id}");
        let main = String::from_utf8_lossy(
            &std::process::Command::new("git")
                .args(["-C", repo.to_str().unwrap(), "rev-parse", "main"])
                .output()
                .unwrap()
                .stdout,
        )
        .trim()
        .to_owned();
        // The PR head (main) is in origin/main; rewrite the fake gh to say so.
        let script = std::fs::read_to_string(&gh)
            .unwrap()
            .replace("PLACEHOLDER", &main);
        std::fs::write(&gh, script).unwrap();
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        let wt = std::path::PathBuf::from(info.worktree_path.unwrap());
        let o = std::process::Command::new("git")
            .args([
                "-C",
                repo.to_str().unwrap(),
                "worktree",
                "add",
                "-q",
                "--detach",
            ])
            .arg(&wt)
            .arg("origin/main")
            .output()
            .unwrap();
        assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
        run_one(&st, &id, &gh).unwrap();
        assert!(
            branch_exists(&repo, &branch),
            "unpushed commits must survive"
        );
        assert!(wt.is_dir(), "the worktree stays too");
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        assert!(
            info.cleanup_note
                .as_deref()
                .is_some_and(|n| n.starts_with("kept: branch")),
            "{:?}",
            info.cleanup_note
        );
    }
}
