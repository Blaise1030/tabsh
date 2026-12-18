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
        .route("/api/sessions/{id}/prs", post(attach_pr).delete(detach_pr))
        .route("/api/sessions/{id}/changes", get(changes))
        .route("/api/sessions/{id}/prs/changes", get(pr_changes))
        .route("/api/sessions/{id}/prs/description", get(pr_description))
        .route("/api/sessions/{id}/prs/merge", post(merge_pr))
}

/// Throttled merge-state poll over every card holding a PR to view (F5.3):
/// a worktree card's branch PR goes through merge cleanup, viewed by branch
/// (F6.3; a card holding none gets no cleanup, F6.4), and every other open
/// PR is viewed by its URL. A card is stamped only when every view of it
/// answered (F5.4). Called at daemon startup and on session sync
/// (`GET /api/sessions`, F4.3).
pub(crate) fn check_merged_cleanups(st: &AppState) {
    let cards = match store::cards_to_poll(&st.db.lock().unwrap()) {
        Ok(cards) => cards,
        Err(e) => {
            poll_log(format!("merge-state poll: {e}"));
            return;
        }
    };
    let gh = ops::gh_path();
    // `gh auth status` per host, asked once per pass.
    let mut logged_in = std::collections::HashMap::new();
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
        let mut answered = true;
        // The branch PR merge cleanup just viewed and refreshed, if any.
        let by_branch = match check_merged_cleanup_one(st, &info) {
            Ok(viewed) => viewed,
            Err(e) => {
                poll_log(format!("merge cleanup for {}: {e}", info.id));
                answered = false;
                None
            }
        };
        for pr in prs_to_view_by_url(&info, by_branch.as_deref()) {
            if let Err(e) = refresh_by_url(st, &gh, &info, pr, &mut logged_in) {
                poll_log(format!(
                    "merge-state poll for {} ({}): {e}",
                    info.id, pr.url
                ));
                answered = false;
            }
        }
        // Stamp throttle only after a definitive outcome (not on errors).
        if answered {
            st.merge_cleanup_at
                .lock()
                .unwrap()
                .insert(info.id.clone(), now);
        }
    }
}

#[cfg(test)]
thread_local! {
    /// What the poll logged on this thread, for tests.
    static POLL_LOG: std::cell::RefCell<Vec<String>> = const { std::cell::RefCell::new(Vec::new()) };
}

/// Logs a poll problem to stderr (and, in tests, to `POLL_LOG`).
fn poll_log(msg: String) {
    eprintln!("{msg}");
    #[cfg(test)]
    POLL_LOG.with(|l| l.borrow_mut().push(msg));
}

/// The PRs of `info` the poll views by URL: its open ones, except the branch
/// PR merge cleanup has just viewed by branch (`by_branch`, F6.3), so no PR
/// is viewed twice. An open branch PR the branch view did not answer (the
/// branch's PR is now another one) is viewed by URL like any other (F5.3).
fn prs_to_view_by_url<'a>(
    info: &'a SessionInfo,
    by_branch: Option<&'a str>,
) -> impl Iterator<Item = &'a crate::sessions::CardPr> {
    info.prs
        .iter()
        .filter(move |p| p.state == "open" && Some(p.url.as_str()) != by_branch)
}

/// Views `pr` by its URL and refreshes the row from what `gh` reports. As
/// attach does, it views only on a host `gh` is logged in to, so `gh` never
/// sends `GH_ENTERPRISE_TOKEN` elsewhere. Errors only when `gh` could not
/// answer; an answer for another PR changes nothing.
fn refresh_by_url(
    st: &AppState,
    gh: &std::path::Path,
    info: &SessionInfo,
    pr: &crate::sessions::CardPr,
    logged_in: &mut std::collections::HashMap<String, bool>,
) -> Result<(), ops::GitError> {
    if !is_pr_url(&pr.url) {
        poll_log(format!(
            "merge-state poll for {}: not a pull request URL: {}",
            info.id, pr.url
        ));
        return Ok(());
    }
    // `is_pr_url` passed, so the host is the text between `https://` and `/`.
    let host = pr
        .url
        .trim_start_matches("https://")
        .split('/')
        .next()
        .unwrap_or_default();
    let ok = *logged_in
        .entry(host.to_owned())
        .or_insert_with(|| ops::gh_logged_in(gh, host));
    if !ok {
        return Err(ops::GitError(format!(
            "not a GitHub host gh is logged in to: {host}"
        )));
    }
    let view = ops::pr_view_url(gh, &pr.url)?;
    if view.url != pr.url {
        poll_log(format!(
            "merge-state poll for {}: gh answered {} for {}",
            info.id, view.url, pr.url
        ));
        return Ok(());
    }
    refresh_pr(st, &info.id, &view, &info.prs);
    Ok(())
}

/// Refreshes the PR card `id` holds at `view.url` from what `gh` reported,
/// only if it still holds it (F5.5), and tells every page when it changed.
fn refresh_pr(st: &AppState, id: &str, view: &ops::PrView, held: &[crate::sessions::CardPr]) {
    let mut pr = view.card_pr();
    // A `gh` that leaves out the head or title doesn't clear what is held.
    if let Some(was) = held.iter().find(|h| h.url == pr.url) {
        if pr.head.is_empty() {
            pr.head.clone_from(&was.head);
        }
        if pr.title.is_empty() {
            pr.title.clone_from(&was.title);
        }
    }
    if held.contains(&pr) {
        return;
    }
    let prs = {
        let db = st.db.lock().unwrap();
        match store::update_pr(&db, id, &pr) {
            Ok(true) => store::prs(&db, id).ok(),
            _ => None,
        }
    };
    if let Some(prs) = prs {
        let _ = st.events.send(BoardEvent::Pr {
            pr: crate::board::PrEvent::of(id, prs),
        });
    }
}

/// One card: view its branch's PR, and act only when that is a PR the card
/// holds as a branch PR (F6.3): refresh it, and remove the worktree when
/// eligible. Holds the session's starting turn so remove cannot race
/// spawn/ensure. Returns the URL of the branch PR it viewed and refreshed,
/// if any, so the poll views the card's other open PRs by URL (F5.3).
fn check_merged_cleanup_one(
    st: &AppState,
    info: &SessionInfo,
) -> Result<Option<String>, ops::GitError> {
    let (Some(wt), Some(repo), Some(branch)) = (
        info.worktree_path.as_deref(),
        info.repo_root.as_deref(),
        info.branch.as_deref(),
    ) else {
        return Ok(None);
    };
    // Its branch PRs: a card holding none gets no cleanup and no PR (F6.4).
    if !info.prs.iter().any(|p| p.head == branch) {
        return Ok(None);
    }
    // Read again after `gh` returns, before anything is removed: a PR
    // detached (or a card deleted) meanwhile is no longer held (F5.5).
    let holds = |url: &str| {
        store::prs(&st.db.lock().unwrap(), &info.id)
            .is_ok_and(|held| held.iter().any(|p| p.head == branch && p.url == url))
    };
    let _turn = st.starting.turn(&info.id);
    let active = crate::sessions::session_active(st, &info.id);
    let wt_path = std::path::Path::new(wt);
    let default_branch = match ops::repo_info(std::path::Path::new(repo))? {
        Some(r) => r.default_branch,
        None => return Ok(None),
    };
    let managed = ops::worktrees_dir(&st.db_path).join(&info.id);
    let gh = ops::gh_path();

    // Directory already gone (partial remove): view the card's own PR by its
    // branch, and delete the local branch only when it is a PR the card holds,
    // merged into default, and the tip is what was merged (the PR head) or
    // already in origin/default. Otherwise the branch holds commits nothing
    // else has: keep it (#246).
    if !wt_path.is_dir() {
        let repo_p = std::path::Path::new(repo);
        let view = ops::pr_view_branch(&gh, repo_p, branch)?;
        if !holds(&view.url) {
            return Ok(None);
        }
        refresh_pr(st, &info.id, &view, &info.prs);
        if view.state != "merged" || view.base_ref != default_branch {
            return Ok(Some(view.url));
        }
        let origin_default = format!("origin/{default_branch}");
        if !ops::branch_tip_merged(repo_p, branch, &view.head_oid, &origin_default)? {
            let note = format!("kept: branch has commits not in {origin_default}");
            send_cleanup_note(st, info, note);
            return Ok(Some(view.url));
        }
        ops::delete_local_branch(repo_p, branch)?;
        let _ = store::clear_merged_worktree(&st.db.lock().unwrap(), &info.id, repo);
        return Ok(Some(view.url));
    }

    let view = ops::pr_view_branch(&gh, wt_path, branch)?;
    if !holds(&view.url) {
        return Ok(None);
    }
    refresh_pr(st, &info.id, &view, &info.prs);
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
        }
        MergeCleanupOutcome::Kept(note) => send_cleanup_note(st, info, note),
        MergeCleanupOutcome::Untouched => {}
    }
    Ok(Some(view.url))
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
    // The board renders it as a link: hold only a pull request URL.
    if !is_pr_url(&pr.url) {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            format!("gh reported '{}', not a pull request URL", pr.url),
        ));
    }
    // Held from the card's branch, with the title sent (F6.1); Create PR on a
    // branch whose PR it already holds refreshes that row in place.
    let held = crate::sessions::CardPr {
        number: crate::sessions::pr_number(&pr.url),
        url: pr.url,
        title,
        head: branch,
        state: pr.state,
    };
    let updated = {
        let db = st.db.lock().unwrap();
        store::add_pr(&db, id, &held)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        store::info(&db, id)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    };
    let updated = updated.ok_or_else(|| api_err(StatusCode::NOT_FOUND, "no such card"))?;
    let _ = st.events.send(BoardEvent::Pr {
        pr: crate::board::PrEvent::of(id, updated.prs.clone()),
    });
    Ok(Json(updated))
}

/// `https://<host>/<owner>/<repo>/pull/<digits>`, with an optional trailing
/// `/` and nothing else: no query, fragment, user or port. The shape only:
/// attach also needs `gh` to be logged in to the host (`ops::gh_logged_in`),
/// so `gh` never sends an enterprise token to a host it does not know.
fn is_pr_url(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else {
        return false;
    };
    let rest = rest.strip_suffix('/').unwrap_or(rest);
    let parts: Vec<&str> = rest.split('/').collect();
    let name = |s: &str| {
        !s.is_empty()
            && s != "."
            && s != ".."
            && s.chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
    };
    let host = |s: &str| {
        !s.is_empty()
            && !s.starts_with(['.', '-'])
            && s.chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '.'))
    };
    matches!(parts.as_slice(), [h, owner, repo, "pull", n]
        if host(h) && name(owner) && name(repo)
            && !n.is_empty() && n.chars().all(|c| c.is_ascii_digit()))
}

#[derive(Deserialize)]
struct AttachPr {
    url: String,
}

/// Attaches an existing PR to a card, by its URL: `gh pr view` checks it and
/// the card holds what `gh` reports (its URL, never the typed text, F1.1),
/// then every page is told. A side terminal's id attaches to its card.
async fn attach_pr(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<AttachPr>,
) -> Result<Json<SessionInfo>, ApiErr> {
    if !is_pr_url(&body.url) {
        return Err(api_err(StatusCode::BAD_REQUEST, "not a pull request URL"));
    }
    tokio::task::spawn_blocking(move || attach_pr_blocking(&st, &id, &body.url))
        .await
        .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
}

fn attach_pr_blocking(st: &AppState, id: &str, url: &str) -> Result<Json<SessionInfo>, ApiErr> {
    let info = store::info(&st.db.lock().unwrap(), id)
        .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| api_err(StatusCode::NOT_FOUND, "no such card"))?;
    // A side terminal's PR belongs to its card (F1.8).
    let id = info.parent.as_deref().unwrap_or(id);
    let gh = ops::gh_path();
    // `is_pr_url` passed, so the host is the text between `https://` and `/`.
    let host = url
        .trim_start_matches("https://")
        .split('/')
        .next()
        .unwrap_or_default();
    if !ops::gh_logged_in(&gh, host) {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            "not a GitHub host gh is logged in to",
        ));
    }
    let view = ops::pr_view_url(&gh, url).map_err(|e| api_err(StatusCode::BAD_REQUEST, e.0))?;
    // What gh reports is stored and shown as a link: it must be a PR URL too.
    if !is_pr_url(&view.url) {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            format!("gh reported an odd pull request URL: {}", view.url),
        ));
    }
    let updated = {
        let db = st.db.lock().unwrap();
        let added = store::add_pr(&db, id, &view.card_pr())
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        if !added {
            return Err(api_err(StatusCode::NOT_FOUND, "no such card"));
        }
        store::info(&db, id)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
    };
    let updated = updated.ok_or_else(|| api_err(StatusCode::NOT_FOUND, "no such card"))?;
    let _ = st.events.send(BoardEvent::Pr {
        pr: crate::board::PrEvent::of(id, updated.prs.clone()),
    });
    Ok(Json(updated))
}

/// Detaches the PR card `id` holds at `url`: the card stops holding it, so
/// merge cleanup no longer acts on it (F6.3), and every page is told. Only
/// the card's row changes; `gh` never runs and the PR on GitHub is untouched.
/// `url` matches as attach dedupes: the held URL is the one `gh` reported,
/// which has no trailing `/`, so one trailing `/` on `url` is dropped. A side
/// terminal's id detaches from its card.
async fn detach_pr(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Query(q): Query<AttachPr>,
) -> Result<Json<SessionInfo>, ApiErr> {
    let err = |e: rusqlite::Error| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string());
    let url = q.url.strip_suffix('/').unwrap_or(&q.url);
    let updated = {
        let db = st.db.lock().unwrap();
        let info = store::info(&db, &id)
            .map_err(err)?
            .ok_or_else(|| api_err(StatusCode::NOT_FOUND, "no such card"))?;
        let id = info.parent.unwrap_or(info.id);
        if !store::remove_pr(&db, &id, url).map_err(err)? {
            return Err(api_err(StatusCode::NOT_FOUND, "not attached to this card"));
        }
        store::info(&db, &id)
            .map_err(err)?
            .ok_or_else(|| api_err(StatusCode::NOT_FOUND, "no such card"))?
    };
    let _ = st.events.send(BoardEvent::Pr {
        pr: crate::board::PrEvent::of(&updated.id, updated.prs.clone()),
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

/// The changes of a PR card `id` holds at `url`, for a card with no branch to
/// compare (#388): `ops::pr_diff`'s `gh pr diff -- <url>`. Before `gh` runs,
/// `url` must be one the card holds (matched as detach matches it: exact,
/// after one trailing `/` is dropped) else 404, and `gh` must be logged in to
/// its host else 400, as attach checks: `gh` sends a GitHub Enterprise token
/// to whatever host it is pointed at. Only the held URL reaches `gh`. A side
/// terminal's id is its card's. Reads only.
async fn pr_changes(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Query(q): Query<AttachPr>,
) -> Result<Json<serde_json::Value>, ApiErr> {
    tokio::task::spawn_blocking(move || pr_changes_blocking(&st, &id, &q.url))
        .await
        .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
}

fn pr_changes_blocking(
    st: &AppState,
    id: &str,
    url: &str,
) -> Result<Json<serde_json::Value>, ApiErr> {
    let (gh, held, _) = held_pr_for_gh(st, id, url)?;
    let url = held.url;
    let changes = ops::pr_diff(&gh, &url).map_err(|e| api_err(StatusCode::BAD_REQUEST, e.0))?;
    Ok(Json(serde_json::json!({
        "url": url,
        "files": changes.files,
        "truncated": changes.truncated,
        "patch": changes.patch,
        "skipped": changes.skipped,
        "partial": changes.partial,
    })))
}

/// The description of a PR card `id` holds at `url` (#403): `ops::pr_body`'s
/// `gh pr view --json body -- <url>`, behind the same checks as `pr_changes`
/// (`held_pr_for_gh`). Answers `{url, body}`; a `gh` failure is 400 with its
/// own message. Reads only.
async fn pr_description(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Query(q): Query<AttachPr>,
) -> Result<Json<serde_json::Value>, ApiErr> {
    tokio::task::spawn_blocking(move || {
        let (gh, held, _) = held_pr_for_gh(&st, &id, &q.url)?;
        let url = held.url;
        let body = ops::pr_body(&gh, &url).map_err(|e| api_err(StatusCode::BAD_REQUEST, e.0))?;
        Ok(Json(serde_json::json!({ "url": url, "body": body })))
    })
    .await
    .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
}

/// Merges a PR the card holds (`?url=<held url>`, the Pull request tab's Merge
/// button): the same two checks as `prs/description` (`held_pr_for_gh`), then
/// `ops::pr_merge`, then the PR is viewed again and the card's row refreshed, and
/// every page told. Only an open PR is merged (409 otherwise); a `gh` failure is
/// 400 with its own message and changes nothing. Answers the card's `SessionInfo`.
async fn merge_pr(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Query(q): Query<AttachPr>,
) -> Result<Json<SessionInfo>, ApiErr> {
    tokio::task::spawn_blocking(move || {
        let (gh, held, card) = held_pr_for_gh(&st, &id, &q.url)?;
        let err = |e: rusqlite::Error| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string());
        if held.state != "open" {
            return Err(api_err(
                StatusCode::CONFLICT,
                "the pull request is not open",
            ));
        }
        let url = held.url.clone();
        ops::pr_merge(&gh, &url).map_err(|e| api_err(StatusCode::BAD_REQUEST, e.0))?;
        // The merge went through even if the view fails, or the PR is still open (auto-merge,
        // a merge queue): the row then stays as it was, the page says so, and the poll catches
        // up. A PR detached meanwhile is not refreshed, and the answer simply lacks it.
        match ops::pr_view_url(&gh, &url) {
            Ok(view) if view.url == url => refresh_pr(&st, &card, &view, &[held]),
            Ok(view) => poll_log(format!("merge of {url}: gh then answered {}", view.url)),
            Err(e) => poll_log(format!("merge of {url}: could not view it after: {}", e.0)),
        }
        let db = st.db.lock().unwrap();
        store::info(&db, &card)
            .map_err(err)?
            .ok_or_else(|| api_err(StatusCode::NOT_FOUND, "no such card"))
            .map(Json)
    })
    .await
    .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
}

/// The `gh` to run and the held URL to give it, for a route that reads a PR a
/// card holds: `url` must be one card `id` holds (matched as detach matches
/// it: exact, after one trailing `/` is dropped) else 404 "not attached to
/// this card", and `gh` must be logged in to its host else 400, as attach
/// checks: `gh` sends a GitHub Enterprise token to whatever host it is
/// pointed at. Both are checked before `gh` views anything, and only the held
/// URL is returned, with the held row and the card that holds it. A side
/// terminal's id is its card's.
fn held_pr_for_gh(
    st: &AppState,
    id: &str,
    url: &str,
) -> Result<(std::path::PathBuf, crate::sessions::CardPr, String), ApiErr> {
    let err = |e: rusqlite::Error| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string());
    let asked = url.strip_suffix('/').unwrap_or(url);
    let (held, card) = {
        let db = st.db.lock().unwrap();
        let info = store::info(&db, id)
            .map_err(err)?
            .ok_or_else(|| api_err(StatusCode::NOT_FOUND, "no such card"))?;
        let card = info.parent.unwrap_or(info.id);
        let held = store::prs(&db, &card)
            .map_err(err)?
            .into_iter()
            .find(|p| p.url == asked)
            .ok_or_else(|| api_err(StatusCode::NOT_FOUND, "not attached to this card"))?;
        (held, card)
    };
    // Held URLs passed `is_pr_url` when attached; checked again before `gh` sees one.
    if !is_pr_url(&held.url) {
        return Err(api_err(StatusCode::BAD_REQUEST, "not a pull request URL"));
    }
    let host = held
        .url
        .trim_start_matches("https://")
        .split('/')
        .next()
        .unwrap_or_default();
    let gh = ops::gh_path();
    if !ops::gh_logged_in(&gh, host) {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            "not a GitHub host gh is logged in to",
        ));
    }
    Ok((gh, held, card))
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
            prs: Vec::new(),
            tags: Vec::new(),
            factory_repo: None,
            factory_issue: None,
            factory_stage: None,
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

    use crate::test_support::GH_ENV;

    /// A `gh` at `<dir>/gh` that logs its argv to `<dir>/gh.log`, one `---`
    /// line before each call, then runs `body`.
    fn fake_gh(dir: &std::path::Path, body: &str) -> (std::path::PathBuf, std::path::PathBuf) {
        use std::os::unix::fs::PermissionsExt;
        let log = dir.join("gh.log");
        let gh = dir.join("gh");
        std::fs::write(
            &gh,
            format!(
                "#!/bin/sh\n{{ echo ---; for a in \"$@\"; do echo \"$a\"; done; }} >> '{}'\n{body}\n",
                log.display()
            ),
        )
        .unwrap();
        std::fs::set_permissions(&gh, std::fs::Permissions::from_mode(0o755)).unwrap();
        (gh, log)
    }

    /// Views `https://github.com/o/r/pull/7` (typed with or without a
    /// trailing `/`) as open, "Fix it", from `fix/it`; anything else fails as
    /// `gh` does.
    const VIEW_PR_7: &str = "for last; do :; done\n\
        if [ \"$1\" = auth ] && [ \"$2\" = status ]; then [ \"$last\" = github.com ] && exit 0; echo \"not logged in to $last\" >&2; exit 1; fi\n\
        if [ \"$2\" = view ] && { [ \"$last\" = https://github.com/o/r/pull/7 ] || [ \"$last\" = https://github.com/o/r/pull/7/ ]; }; then\n\
        echo '{\"state\":\"OPEN\",\"url\":\"https://github.com/o/r/pull/7\",\"number\":7,\"title\":\"Fix it\",\"headRefName\":\"fix/it\",\"baseRefName\":\"main\",\"headRefOid\":\"abc\"}'; exit 0; fi\n\
        echo 'GraphQL: Could not resolve to a PullRequest with the number of 8. (repository.pullRequest)' >&2\nexit 1";

    async fn attach(st: &crate::AppState, id: &str, url: &str) -> (StatusCode, serde_json::Value) {
        let req = Request::builder()
            .method(Method::POST)
            .uri(format!("/api/sessions/{id}/prs"))
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .header("Content-Type", "application/json")
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::from(
                serde_json::json!({ "url": url }).to_string(),
            ))
            .unwrap();
        let res = router(st.clone()).oneshot(req).await.unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, serde_json::from_slice(&bytes).unwrap_or_default())
    }

    fn held(st: &crate::AppState, id: &str) -> Vec<crate::sessions::CardPr> {
        store::prs(&st.db.lock().unwrap(), id).unwrap()
    }

    /// F1.1, F1.2: a plain card attaches the PR `gh` views; it holds the URL
    /// `gh` reports, not the typed one, and every page is told.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn attach_route_stores_what_gh_reports_and_tells_every_page() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = fake_gh(&dir, VIEW_PR_7);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        let mut events = st.events.subscribe();
        let (code, body) = attach(&st, &card.id, "https://github.com/o/r/pull/7/").await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        let want = serde_json::json!([{"url": "https://github.com/o/r/pull/7", "number": 7,
            "title": "Fix it", "head": "fix/it", "state": "open"}]);
        assert_eq!(body["id"], card.id.as_str());
        assert_eq!(body["prs"], want);
        assert_eq!(body["pr_url"], "https://github.com/o/r/pull/7");
        assert_eq!(
            serde_json::to_value(held(&st, &card.id)).unwrap(),
            want,
            "stored, not just answered"
        );
        let calls = std::fs::read_to_string(&log).unwrap();
        assert!(
            calls.contains("--\nhttps://github.com/o/r/pull/7/\n"),
            "the typed URL is one argv entry after `--`: {calls}"
        );
        let ev = loop {
            match events.try_recv().expect("a pr event") {
                BoardEvent::Pr { pr } => break pr,
                _ => continue,
            }
        };
        assert_eq!(
            serde_json::to_value(&ev).unwrap(),
            serde_json::json!({"session": card.id, "pr_url": "https://github.com/o/r/pull/7",
                "pr_state": "open", "prs": want})
        );
    }

    /// F1.5: a URL `gh` cannot view is refused with `gh`'s own reason, and
    /// the card holds what it held.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn attach_route_refuses_what_gh_cannot_view_with_its_reason() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = fake_gh(&dir, VIEW_PR_7);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        let (code, _) = attach(&st, &card.id, "https://github.com/o/r/pull/7").await;
        assert_eq!(code, StatusCode::OK);
        let before = held(&st, &card.id);
        let (code, body) = attach(&st, &card.id, "https://github.com/o/r/pull/8").await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(
            body["error"],
            "GraphQL: Could not resolve to a PullRequest with the number of 8. (repository.pullRequest)"
        );
        assert_eq!(held(&st, &card.id), before);
        let (code, _) = attach(&st, "missing", "https://github.com/o/r/pull/7").await;
        assert_eq!(code, StatusCode::NOT_FOUND);
    }

    /// F1.6: anything but `https://<host>/<owner>/<repo>/pull/<digits>[/]`
    /// is refused before `gh` runs.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn attach_route_refuses_what_is_not_a_pull_request_url_without_running_gh() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = fake_gh(&dir, VIEW_PR_7);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        for bad in [
            "not-a-url",
            "",
            "http://github.com/o/r/pull/7",
            "https://github.com/o/r/pull/7?x=1",
            "https://github.com/o/r/pull/7#top",
            "https://github.com/o/r/pull/7//",
            "https://github.com/o/r/pull/",
            "https://github.com/o/r/pull/7a",
            "https://github.com/o/r/issues/7",
            "https://github.com/o/pull/7",
            "https://github.com/o/r/x/pull/7",
            "https://github.com//r/pull/7",
            "https:///o/r/pull/7",
            "https://user@github.com/o/r/pull/7",
            "--repo=x https://github.com/o/r/pull/7",
            "https://github.com/o/r/pull/7 --web",
        ] {
            let (code, body) = attach(&st, &card.id, bad).await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{bad}: {body}");
            assert_eq!(body["error"], "not a pull request URL", "{bad}");
        }
        unsafe { std::env::remove_var("TABSH_GH") };
        assert!(!log.exists(), "gh never ran");
        assert!(held(&st, &card.id).is_empty());
    }

    #[test]
    fn a_pull_request_url_may_be_on_any_host_with_an_optional_trailing_slash() {
        for good in [
            "https://github.com/o/r/pull/7",
            "https://github.com/o/r/pull/7/",
            "https://github.example.com/my-org/my.repo_x/pull/12345",
        ] {
            assert!(is_pr_url(good), "{good}");
        }
    }

    /// `gh` sends a GitHub Enterprise token to any host it is pointed at: a
    /// host `gh` is not logged in to is refused before `gh pr view` runs.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn attach_route_refuses_a_host_gh_is_not_logged_in_to_before_viewing() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = fake_gh(&dir, VIEW_PR_7);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        for url in [
            "https://attacker.example/o/r/pull/1",
            "https://127.0.0.1/o/r/pull/1",
        ] {
            let (code, body) = attach(&st, &card.id, url).await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{url}: {body}");
            assert_eq!(body["error"], "not a GitHub host gh is logged in to");
        }
        unsafe { std::env::remove_var("TABSH_GH") };
        let calls = std::fs::read_to_string(&log).unwrap();
        assert!(!calls.contains("view"), "gh pr view never ran: {calls}");
        assert!(
            calls.contains("auth\nstatus\n--hostname\nattacker.example\n"),
            "{calls}"
        );
        assert!(held(&st, &card.id).is_empty());
    }

    /// A GitHub Enterprise host `gh` is logged in to is attached as any other.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn attach_route_accepts_an_enterprise_host_gh_is_logged_in_to() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = fake_gh(
            &dir,
            "for last; do :; done\n\
             if [ \"$1\" = auth ]; then [ \"$last\" = ghe.example.com ] && exit 0; exit 1; fi\n\
             if [ \"$2\" = view ] && [ \"$last\" = https://ghe.example.com/team/app/pull/12 ]; then echo '{\"state\":\"MERGED\",\"url\":\"https://ghe.example.com/team/app/pull/12\",\"number\":12,\"title\":\"T\",\"headRefName\":\"h\",\"baseRefName\":\"main\",\"headRefOid\":\"abc\"}'; exit 0; fi\n\
             exit 1",
        );
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        let (code, body) = attach(&st, &card.id, "https://ghe.example.com/team/app/pull/12").await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["prs"][0]["state"], "merged");
        assert_eq!(
            body["prs"][0]["url"],
            "https://ghe.example.com/team/app/pull/12"
        );
    }

    /// Views PRs 7 and 8 of `o/r` and PR 7 of `o/s` (with or without a
    /// trailing `/`), from `b<n>`, titled from `<dir>/title-<repo>-<n>` and in
    /// the state in `<dir>/state-<repo>-<n>` when those exist, else `PR <n>`
    /// and `OPEN`.
    fn view_prs_7_and_8(dir: &std::path::Path) -> String {
        format!(
            "for last; do :; done\n\
             if [ \"$1\" = auth ]; then [ \"$last\" = github.com ] && exit 0; exit 1; fi\n\
             rest=${{last#https://github.com/o/}}; repo=${{rest%%/*}}; n=${{rest##*/pull/}}; n=${{n%/}}\n\
             case \"$2 $repo/pull/$n\" in 'view r/pull/7'|'view r/pull/8'|'view s/pull/7')\n\
               title=\"PR $n\"; [ -f '{d}/title-'$repo-$n ] && title=$(cat '{d}/title-'$repo-$n)\n\
               state=OPEN; [ -f '{d}/state-'$repo-$n ] && state=$(cat '{d}/state-'$repo-$n)\n\
               echo '{{\"state\":\"'$state'\",\"url\":\"https://github.com/o/'$repo'/pull/'$n'\",\"number\":'$n',\"title\":\"'\"$title\"'\",\"headRefName\":\"b'$n'\",\"baseRefName\":\"main\",\"headRefOid\":\"abc\"}}'; exit 0;;\n\
             esac\n\
             echo 'GraphQL: Could not resolve to a PullRequest' >&2; exit 1",
            d = dir.display()
        )
    }

    /// Each held PR as (url, title, state), in list order.
    fn urls_titles_states(prs: &[crate::sessions::CardPr]) -> Vec<(String, String, String)> {
        prs.iter()
            .map(|p| (p.url.clone(), p.title.clone(), p.state.clone()))
            .collect()
    }

    fn row(url: &str, title: &str, state: &str) -> (String, String, String) {
        (url.to_owned(), title.to_owned(), state.to_owned())
    }

    /// The `prs` of a route's answer as (url, title, state), in list order.
    fn answered(body: &serde_json::Value) -> Vec<(String, String, String)> {
        let field = |p: &serde_json::Value, k: &str| p[k].as_str().unwrap_or_default().to_owned();
        body["prs"]
            .as_array()
            .expect("prs in the answer")
            .iter()
            .map(|p| (field(p, "url"), field(p, "title"), field(p, "state")))
            .collect()
    }

    /// F1.4: a second PR is held beside the first, in the order they were
    /// added, even one with the same number in another repo.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn attach_route_keeps_a_second_pr_after_the_first() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = fake_gh(&dir, &view_prs_7_and_8(&dir));
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        // Added 8 first: a list sorted by number or URL would put 7 first.
        let (a, _) = attach(&st, &card.id, "https://github.com/o/r/pull/8").await;
        let (b, _) = attach(&st, &card.id, "https://github.com/o/r/pull/7").await;
        let (c, body) = attach(&st, &card.id, "https://github.com/o/s/pull/7").await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(
            (a, b, c),
            (StatusCode::OK, StatusCode::OK, StatusCode::OK),
            "{body}"
        );
        let want = vec![
            row("https://github.com/o/r/pull/8", "PR 8", "open"),
            row("https://github.com/o/r/pull/7", "PR 7", "open"),
            row("https://github.com/o/s/pull/7", "PR 7", "open"),
        ];
        assert_eq!(urls_titles_states(&held(&st, &card.id)), want);
        assert_eq!(answered(&body), want);
    }

    /// F1.3: the same PR named again (here with a trailing `/`) adds no row;
    /// it keeps its place and takes the state and title `gh` reports now.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn attach_route_refreshes_a_held_pr_in_its_place() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = fake_gh(&dir, &view_prs_7_and_8(&dir));
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        attach(&st, &card.id, "https://github.com/o/r/pull/7").await;
        // Added in a later millisecond than 7, so order rests on `added_at`.
        std::thread::sleep(std::time::Duration::from_millis(5));
        attach(&st, &card.id, "https://github.com/o/r/pull/8").await;
        std::fs::write(dir.join("title-r-7"), "Renamed").unwrap();
        std::fs::write(dir.join("state-r-7"), "MERGED").unwrap();
        let (code, body) = attach(&st, &card.id, "https://github.com/o/r/pull/7/").await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        let want = vec![
            row("https://github.com/o/r/pull/7", "Renamed", "merged"),
            row("https://github.com/o/r/pull/8", "PR 8", "open"),
        ];
        assert_eq!(urls_titles_states(&held(&st, &card.id)), want);
        assert_eq!(answered(&body), want, "the answer too");
    }

    async fn detach(st: &crate::AppState, id: &str, url: &str) -> (StatusCode, serde_json::Value) {
        // Percent-encoded as the page's `encodeURIComponent` does.
        let q: String = url
            .bytes()
            .map(|b| match b {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                    (b as char).to_string()
                }
                _ => format!("%{b:02X}"),
            })
            .collect();
        let req = Request::builder()
            .method(Method::DELETE)
            .uri(format!("/api/sessions/{id}/prs?url={q}"))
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

    /// The first `pr` event on `events`, if one was sent.
    fn pr_event(
        events: &mut tokio::sync::broadcast::Receiver<BoardEvent>,
    ) -> Option<crate::board::PrEvent> {
        loop {
            match events.try_recv() {
                Ok(BoardEvent::Pr { pr }) => return Some(pr),
                Ok(_) => continue,
                Err(_) => return None,
            }
        }
    }

    const PR_7: &str = "https://github.com/o/r/pull/7";
    const PR_8: &str = "https://github.com/o/r/pull/8";

    /// F4.1: detaching drops the PR from the card's list, answers the new
    /// list and tells every page; `gh` never runs, so the PR on GitHub is
    /// untouched.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn detach_route_drops_the_pr_tells_every_page_and_never_runs_gh() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = fake_gh(&dir, "exit 0");
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        {
            let db = st.db.lock().unwrap();
            hold_pr(&db, &card.id, PR_7, "b7");
            hold_pr(&db, &card.id, PR_8, "b8");
        }
        let mut events = st.events.subscribe();
        let (code, body) = detach(&st, &card.id, PR_7).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["id"], card.id.as_str());
        assert_eq!(answered(&body), vec![row(PR_8, "Held", "open")]);
        assert_eq!(body["pr_url"], PR_8, "the first PR is now 8");
        assert_eq!(
            urls_titles_states(&held(&st, &card.id)),
            vec![row(PR_8, "Held", "open")]
        );
        let ev = pr_event(&mut events).expect("a pr event");
        let ev = serde_json::to_value(&ev).unwrap();
        assert_eq!(ev["session"], card.id.as_str());
        assert_eq!(answered(&ev), vec![row(PR_8, "Held", "open")]);
        assert!(!log.exists(), "gh never ran");

        // The last one: an empty list, and no first PR.
        let (code, body) = detach(&st, &card.id, PR_8).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["prs"], serde_json::json!([]));
        assert!(body["pr_url"].is_null(), "{body}");
        assert!(held(&st, &card.id).is_empty());
    }

    async fn merge(st: &crate::AppState, id: &str, url: &str) -> (StatusCode, serde_json::Value) {
        let req = Request::builder()
            .method(Method::POST)
            .uri(format!(
                "/api/sessions/{id}/prs/merge?url={}",
                url.replace(':', "%3A").replace('/', "%2F")
            ))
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

    /// Merge runs `gh pr merge --merge -- <url>`, then views the PR again, so the
    /// card's row turns merged and every page is told; a refusal is 400 with
    /// `gh`'s message; a PR that is not open or not held never reaches `gh`.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn merge_route_merges_refreshes_the_row_and_surfaces_gh_errors() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let body = "for last; do :; done\n\
            if [ \"$1\" = auth ]; then exit 0; fi\n\
            if [ \"$2\" = merge ]; then [ -f refuse ] && { echo 'not mergeable' >&2; exit 1; }; touch merged; exit 0; fi\n\
            if [ \"$2\" = view ]; then [ -f viewfail ] && { echo 'boom' >&2; exit 1; }; s=OPEN; [ -f merged ] && s=MERGED; echo \"{\\\"state\\\":\\\"$s\\\",\\\"url\\\":\\\"$last\\\",\\\"number\\\":7,\\\"title\\\":\\\"Held\\\",\\\"headRefName\\\":\\\"b7\\\",\\\"baseRefName\\\":\\\"main\\\",\\\"headRefOid\\\":\\\"abc\\\"}\"; exit 0; fi\nexit 1";
        let (gh, log) = fake_gh(&dir, &format!("cd '{}'\n{body}", dir.display()));
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        hold_pr(&st.db.lock().unwrap(), &card.id, PR_7, "b7");

        // Not held: 404, and gh never merges.
        let (code, _) = merge(&st, &card.id, PR_8).await;
        assert_eq!(code, StatusCode::NOT_FOUND);
        let merged_calls = |log: &std::path::Path| {
            std::fs::read_to_string(log)
                .unwrap_or_default()
                .lines()
                .filter(|l| *l == "merge")
                .count()
        };
        assert_eq!(merged_calls(&log), 0, "gh never merged");

        // A closed PR is 409 and gh never merges it.
        let closed = "https://github.com/o/r/pull/9";
        hold_pr(&st.db.lock().unwrap(), &card.id, closed, "b9");
        let mut pr = held(&st, &card.id)
            .into_iter()
            .find(|p| p.url == closed)
            .unwrap();
        pr.state = "closed".into();
        store::update_pr(&st.db.lock().unwrap(), &card.id, &pr).unwrap();
        let (code, _) = merge(&st, &card.id, closed).await;
        assert_eq!(code, StatusCode::CONFLICT);
        assert_eq!(merged_calls(&log), 0, "gh never merged the closed PR");

        // The merge goes through but gh cannot view the PR after: 200, the row stays open
        // (the poll catches up) and no page is told of a change.
        let mut events = st.events.subscribe();
        std::fs::write(dir.join("viewfail"), "").unwrap();
        let (code, b) = merge(&st, &card.id, PR_7).await;
        assert_eq!(code, StatusCode::OK, "{b}");
        assert_eq!(merged_calls(&log), 1, "gh merged once");
        assert_eq!(
            held(&st, &card.id)
                .iter()
                .find(|p| p.url == PR_7)
                .unwrap()
                .state,
            "open"
        );
        assert!(pr_event(&mut events).is_none(), "no change, no event");
        std::fs::remove_file(dir.join("viewfail")).unwrap();
        std::fs::remove_file(dir.join("merged")).unwrap();

        // A refusal shows gh's message and leaves the row open.
        std::fs::write(dir.join("refuse"), "").unwrap();
        let (code, b) = merge(&st, &card.id, PR_7).await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "{b}");
        assert_eq!(
            b["error"].as_str().unwrap_or_default(),
            "not mergeable",
            "{b}"
        );
        assert_eq!(held(&st, &card.id)[0].state, "open");
        assert_eq!(merged_calls(&log), 2, "a refusal is one more gh call");
        std::fs::remove_file(dir.join("refuse")).unwrap();

        let mut events = st.events.subscribe();
        let (code, b) = merge(&st, &card.id, PR_7).await;
        assert_eq!(code, StatusCode::OK, "{b}");
        assert_eq!(held(&st, &card.id)[0].state, "merged");
        assert_eq!(
            answered(&b),
            vec![row(PR_7, "Held", "merged"), row(closed, "Held", "closed")]
        );
        assert!(pr_event(&mut events).is_some(), "a pr event");
        let args = std::fs::read_to_string(&log).unwrap();
        assert!(args.contains("merge\n--merge\n--\n"), "{args}");

        // Merged now: not open, 409.
        let (code, _) = merge(&st, &card.id, PR_7).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::CONFLICT);
    }

    /// Matching as attach dedupes: the card holds the URL `gh` reported (no
    /// trailing `/`), and the URL typed with one still finds it. A side
    /// terminal's id detaches from its card.
    #[tokio::test]
    async fn detach_route_matches_a_trailing_slash_and_a_side_terminals_card() {
        let st = crate::test_support::test_state();
        let (card, side) = {
            let db = st.db.lock().unwrap();
            let card = store::insert_card(&db, &store::NewCard::default()).unwrap();
            let side = store::insert_card(
                &db,
                &store::NewCard {
                    parent: Some(&card.id),
                    ..Default::default()
                },
            )
            .unwrap();
            hold_pr(&db, &card.id, PR_7, "b7");
            hold_pr(&db, &card.id, PR_8, "b8");
            (card.id, side.id)
        };
        let mut events = st.events.subscribe();
        let (code, body) = detach(&st, &side, &format!("{PR_7}/")).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["id"], card.as_str());
        assert_eq!(
            urls_titles_states(&held(&st, &card)),
            vec![row(PR_8, "Held", "open")]
        );
        let ev = serde_json::to_value(pr_event(&mut events).expect("a pr event")).unwrap();
        assert_eq!(ev["session"], card.as_str(), "told of the card");
    }

    /// F4.3: a URL the card does not hold is 404 "not attached to this
    /// card", and nothing changes or is told. A card that is gone is 404
    /// "no such card".
    #[tokio::test]
    async fn detach_route_refuses_a_url_the_card_does_not_hold() {
        let st = crate::test_support::test_state();
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        hold_pr(&st.db.lock().unwrap(), &card.id, PR_7, "b7");
        let mut events = st.events.subscribe();
        for not_held in [
            PR_8,
            "https://github.com/o/s/pull/7",
            "https://github.com/o/r/pull/7//",
            "not-a-url",
            "",
        ] {
            let (code, body) = detach(&st, &card.id, not_held).await;
            assert_eq!(code, StatusCode::NOT_FOUND, "{not_held}: {body}");
            assert_eq!(body["error"], "not attached to this card", "{not_held}");
        }
        assert_eq!(
            urls_titles_states(&held(&st, &card.id)),
            vec![row(PR_7, "Held", "open")]
        );
        assert!(pr_event(&mut events).is_none(), "no event");
        let (code, body) = detach(&st, "missing", PR_7).await;
        assert_eq!(code, StatusCode::NOT_FOUND);
        assert_eq!(body["error"], "no such card");
    }

    /// The wrong object: another card holding the same PR keeps it when this
    /// card detaches it, and a side terminal's own id never names another card.
    #[tokio::test]
    async fn detach_route_leaves_another_card_holding_the_same_pr_alone() {
        let st = crate::test_support::test_state();
        let (a, b) = {
            let db = st.db.lock().unwrap();
            let a = store::insert_card(&db, &store::NewCard::default()).unwrap();
            let b = store::insert_card(&db, &store::NewCard::default()).unwrap();
            hold_pr(&db, &a.id, PR_7, "b7");
            hold_pr(&db, &b.id, PR_7, "b7");
            (a.id, b.id)
        };
        let (code, body) = detach(&st, &a, PR_7).await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert!(held(&st, &a).is_empty());
        assert_eq!(
            urls_titles_states(&held(&st, &b)),
            vec![row(PR_7, "Held", "open")],
            "the other card still holds it"
        );
    }

    /// F1.8: a side terminal's id attaches the PR to its card, and the board
    /// is told of the card, not the side terminal.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn attach_route_from_a_side_terminal_attaches_to_its_card() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = fake_gh(&dir, &view_prs_7_and_8(&dir));
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (card, side) = {
            let db = st.db.lock().unwrap();
            let card = store::insert_card(&db, &store::NewCard::default()).unwrap();
            let side = store::insert_card(
                &db,
                &store::NewCard {
                    parent: Some(&card.id),
                    ..Default::default()
                },
            )
            .unwrap();
            (card.id, side.id)
        };
        let mut events = st.events.subscribe();
        let (code, body) = attach(&st, &side, "https://github.com/o/r/pull/7").await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["id"], card.as_str());
        assert_eq!(
            urls_titles_states(&held(&st, &card)),
            vec![row("https://github.com/o/r/pull/7", "PR 7", "open")]
        );
        assert!(held(&st, &side).is_empty(), "the side terminal holds none");
        let ev = loop {
            match events.try_recv().expect("a pr event") {
                BoardEvent::Pr { pr } => break pr,
                _ => continue,
            }
        };
        assert_eq!(serde_json::to_value(&ev).unwrap()["session"], card.as_str());
    }

    /// Attaching a worktree card's own branch PR with `tabsh pr add` makes it a
    /// branch PR: merge cleanup then acts on it, as on one Create PR made.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn an_attached_branch_pr_arms_merge_cleanup() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, wt, gh) = merged_card(&[]);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let (code, body) = attach(&st, &id, "https://github.com/o/r/pull/10").await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["prs"][0]["head"], format!("tabsh/{id}"));
        run_one(&st, &id, &gh).unwrap();
        assert!(!wt.exists(), "its merged branch PR removes the worktree");
        assert!(!branch_exists(&repo, &format!("tabsh/{id}")));
    }

    /// Create PR on a branch whose PR already exists links that PR (`gh pr
    /// create` fails "already exists", then `gh pr view`): still one row.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn create_pr_route_links_an_existing_pr_once() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = fake_gh(
            &dir,
            "if [ \"$2\" = create ]; then echo 'a pull request for branch \"x\" already exists' >&2; exit 1; fi\n\
             if [ \"$2\" = view ]; then echo '{\"state\":\"OPEN\",\"url\":\"https://github.com/o/r/pull/5\",\"baseRefName\":\"main\",\"headRefOid\":\"a\"}'; exit 0; fi\nexit 1",
        );
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (id, _wt) = pushable_worktree_card(&st, &dir);
        for _ in 0..2 {
            let (code, body) = post_pr(&st, &id, false).await;
            assert_eq!(code, StatusCode::OK, "{body}");
        }
        unsafe { std::env::remove_var("TABSH_GH") };
        let prs = held(&st, &id);
        assert_eq!(prs.len(), 1, "{prs:?}");
        assert_eq!(prs[0].url, "https://github.com/o/r/pull/5");
        let calls = std::fs::read_to_string(&log).unwrap();
        assert_eq!(calls.matches("pr\ncreate").count(), 2, "{calls}");
        assert_eq!(calls.matches("pr\nview").count(), 2, "{calls}");
    }

    /// The board shows a held URL as a link: Create PR holds nothing when
    /// `gh` prints something that is not a pull request URL.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn create_pr_route_holds_only_a_pull_request_url() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = fake_gh(&dir, "echo 'http://evil.example/o/r/pull/1?x=\"'; exit 0");
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (id, _wt) = pushable_worktree_card(&st, &dir);
        let (code, body) = post_pr(&st, &id, false).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert!(
            body["error"]
                .as_str()
                .unwrap()
                .contains("not a pull request URL"),
            "{body}"
        );
        assert!(held(&st, &id).is_empty());
    }

    /// A worktree card in a repo with a bare origin, so Create PR can push.
    fn pushable_worktree_card(
        st: &AppState,
        dir: &std::path::Path,
    ) -> (String, std::path::PathBuf) {
        let (id, wt) = worktree_card(st);
        let bare = dir.join("bare.git");
        let run = |args: &[&str], cwd: &std::path::Path| {
            let o = std::process::Command::new("git")
                .args(args)
                .current_dir(cwd)
                .output()
                .unwrap();
            assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
        };
        run(&["init", "-q", "--bare", bare.to_str().unwrap()], dir);
        run(&["remote", "add", "origin", bare.to_str().unwrap()], &wt);
        (id, wt)
    }

    /// Deleting a card through the route deletes the PRs it holds.
    #[tokio::test]
    async fn deleting_a_card_through_the_route_drops_its_prs() {
        let st = crate::test_support::test_state();
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        hold_pr(
            &st.db.lock().unwrap(),
            &card.id,
            "https://github.com/o/r/pull/7",
            "",
        );
        let req = Request::builder()
            .method(Method::DELETE)
            .uri(format!("/api/sessions/{}", card.id))
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let res = router(st.clone()).oneshot(req).await.unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let rows: i64 = st
            .db
            .lock()
            .unwrap()
            .query_row("SELECT COUNT(*) FROM card_prs", [], |r| r.get(0))
            .unwrap();
        assert_eq!(rows, 0);
    }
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
        // F6.1: the PR is held from the card's branch, with the title Create PR
        // sent (the card's name, pr_title_body).
        let created = serde_json::json!([{"url": "https://github.com/o/r/pull/3", "number": 3,
            "title": "Terminal 1", "head": format!("tabsh/{card_id}"), "state": "open"}]);
        assert_eq!(body["prs"], created);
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
        assert_eq!(body["prs"], created, "the same PR again: still one");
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
        let held_url = "https://github.com/o/r/pull/9";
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
        hold_branch_pr(&st, &card.id, held_url);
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
        let held_url = "https://github.com/o/r/pull/10";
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
        hold_branch_pr(&st, &card.id, held_url);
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
        // The card holds PR #9, its branch's (the URL `gh pr view <branch>` gives).
        hold_branch_pr(&st, &card.id, "https://github.com/o/r/pull/9");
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
        let r = check_merged_cleanup_one(st, &info).map(|_| ());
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

    /// Card `id` holds `url`, open, as a branch PR (its head is the card's branch).
    fn hold_branch_pr(st: &AppState, id: &str, url: &str) {
        let db = st.db.lock().unwrap();
        let branch = store::info(&db, id).unwrap().unwrap().branch.unwrap();
        hold_pr(&db, id, url, &branch);
    }
    fn hold_pr(db: &rusqlite::Connection, id: &str, url: &str, head: &str) {
        let pr = crate::sessions::CardPr {
            url: url.into(),
            number: crate::sessions::pr_number(url),
            title: "Held".into(),
            head: head.into(),
            state: "open".into(),
        };
        assert!(store::add_pr(db, id, &pr).unwrap());
    }

    /// A worktree card whose branch `gh pr view <branch>` reports as PR #10,
    /// merged into `main`, titled "Merged it", with `origin/main` at the
    /// worktree's tip: merge cleanup would remove it. It holds `held`, each a
    /// URL and a head (`BRANCH` for the card's own). The fake `gh` answers
    /// that branch view and a view of #10 by its URL; any other view fails.
    fn merged_card(
        held: &[(&str, &str)],
    ) -> (
        AppState,
        std::path::PathBuf,
        String,
        std::path::PathBuf,
        std::path::PathBuf,
    ) {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (id, wt) = worktree_card(&st);
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        let repo = std::path::PathBuf::from(info.repo_root.unwrap());
        let branch = info.branch.unwrap();
        let git = |args: &[&str]| {
            let o = std::process::Command::new("git")
                .args(args)
                .current_dir(&repo)
                .output()
                .unwrap();
            assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
            String::from_utf8_lossy(&o.stdout).trim().to_owned()
        };
        git(&["update-ref", "refs/remotes/origin/main", "main"]);
        let head = git(&["rev-parse", &branch]);
        for (url, head_ref) in held {
            let head_ref = if *head_ref == "BRANCH" {
                &branch
            } else {
                *head_ref
            };
            hold_pr(&st.db.lock().unwrap(), &id, url, head_ref);
        }
        let (gh, _log) = fake_gh(
            &dir,
            &format!(
                "if [ \"$1\" = auth ]; then exit 0; fi\nif [ \"$2\" = view ] && {{ [ \"$3\" = {branch} ] || [ \"$6\" = https://github.com/o/r/pull/10 ]; }}; then echo '{{\"state\":\"MERGED\",\"url\":\"https://github.com/o/r/pull/10\",\"number\":10,\"title\":\"Merged it\",\"headRefName\":\"{branch}\",\"baseRefName\":\"main\",\"headRefOid\":\"{head}\"}}'; exit 0; fi\nexit 1"
            ),
        );
        (st, repo, id, wt, gh)
    }

    /// F6.3: the card's own branch PR merged: the worktree goes, and the row
    /// takes the state, title and head `gh` reported.
    #[test]
    fn merge_cleanup_refreshes_the_branch_pr_it_acts_on() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, wt, gh) = merged_card(&[("https://github.com/o/r/pull/10", "BRANCH")]);
        let branch = format!("tabsh/{id}");
        run_one(&st, &id, &gh).unwrap();
        assert!(!wt.exists(), "its own merged PR removes the worktree");
        assert!(!branch_exists(&repo, &branch));
        let prs = held(&st, &id);
        assert_eq!(prs.len(), 1);
        assert_eq!(
            (
                prs[0].state.as_str(),
                prs[0].title.as_str(),
                prs[0].head.as_str()
            ),
            ("merged", "Merged it", branch.as_str())
        );
    }

    /// F6.3 break, worktree path: `gh pr view <branch>` answers a PR the card
    /// does not hold as a branch PR. The worktree, the branch and the card's
    /// PRs stay as they are.
    #[test]
    fn merge_cleanup_keeps_the_worktree_when_gh_answers_a_pr_the_card_does_not_hold() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, wt, gh) = merged_card(&[("https://github.com/o/r/pull/11", "BRANCH")]);
        let before = held(&st, &id);
        run_one(&st, &id, &gh).unwrap();
        assert!(wt.is_dir(), "the worktree stays");
        assert!(branch_exists(&repo, &format!("tabsh/{id}")));
        assert_eq!(held(&st, &id), before, "no PR changed or added");
    }

    /// F6.3 break, gone-worktree path: the folder is gone and `gh` answers a
    /// merged PR (#9) the card does not hold: its branch is not deleted.
    #[test]
    fn gone_worktree_keeps_the_branch_when_gh_answers_a_pr_the_card_does_not_hold() {
        let _g = GH_ENV.lock().unwrap();
        // Merged at the branch tip: without the check, the branch is deleted
        // (gone_worktree_deletes_squash_merged_branch_at_pr_head).
        let (st, repo, id, _tip, gh) = gone_worktree_card(("MERGED", "TIP"), false);
        {
            let db = st.db.lock().unwrap();
            db.execute("DELETE FROM card_prs WHERE session_id = ?1", [&id])
                .unwrap();
        }
        hold_branch_pr(&st, &id, "https://github.com/o/r/pull/5");
        let before = held(&st, &id);
        run_one(&st, &id, &gh).unwrap();
        let branch = format!("tabsh/{id}");
        assert!(branch_exists(&repo, &branch), "the branch stays");
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        assert_eq!(info.branch.as_deref(), Some(branch.as_str()));
        assert_eq!(info.prs, before);
    }

    /// F6.4: a worktree card holding no branch PR (none at all, or only
    /// another branch's) gets no cleanup and no PR from the poll.
    #[test]
    fn merge_cleanup_leaves_a_card_holding_no_branch_pr_alone() {
        let _g = GH_ENV.lock().unwrap();
        // Another branch's PR is one `gh` doesn't view as the card's (#12, not
        // #10): the poll's view of it by URL (F5.3) fails and changes nothing.
        for held_prs in [&[][..], &[("https://github.com/o/r/pull/12", "fix/it")][..]] {
            let (st, repo, id, wt, gh) = merged_card(held_prs);
            let before = held(&st, &id);
            unsafe { std::env::set_var("TABSH_GH", &gh) };
            check_merged_cleanups(&st);
            unsafe { std::env::remove_var("TABSH_GH") };
            run_one(&st, &id, &gh).unwrap();
            assert!(wt.is_dir(), "{held_prs:?}: the worktree stays");
            assert!(branch_exists(&repo, &format!("tabsh/{id}")));
            assert_eq!(
                held(&st, &id),
                before,
                "{held_prs:?}: no PR added or changed"
            );
        }
    }

    /// A worktree card holding its branch PR #9, and a `gh` that, viewing
    /// it, waits for `<dir>/go` and then answers it open, retitled.
    fn slow_poll_card() -> (AppState, String, std::path::PathBuf, std::path::PathBuf) {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (id, _wt) = worktree_card(&st);
        hold_branch_pr(&st, &id, "https://github.com/o/r/pull/9");
        let (gh, _log) = fake_gh(
            &dir,
            &format!(
                "touch '{d}/started'\nwhile [ ! -f '{d}/go' ]; do sleep 0.02; done\n\
                 echo '{{\"state\":\"OPEN\",\"url\":\"https://github.com/o/r/pull/9\",\"number\":9,\"title\":\"Renamed\",\"headRefName\":\"tabsh/{id}\",\"baseRefName\":\"main\",\"headRefOid\":\"abc\"}}'",
                d = dir.display()
            ),
        );
        (st, id, gh, dir)
    }

    /// Runs the poll of card `id` and, once its `gh` has started, `meanwhile`.
    fn while_gh_runs(
        st: &AppState,
        id: &str,
        gh: &std::path::Path,
        dir: &std::path::Path,
        meanwhile: impl FnOnce(),
    ) {
        let poll = {
            let (st, id, gh) = (st.clone(), id.to_owned(), gh.to_owned());
            std::thread::spawn(move || run_one(&st, &id, &gh))
        };
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(10);
        while !dir.join("started").exists() {
            assert!(std::time::Instant::now() < deadline, "gh never started");
            std::thread::sleep(std::time::Duration::from_millis(10));
        }
        meanwhile();
        std::fs::write(dir.join("go"), "").unwrap();
        poll.join().unwrap().unwrap();
    }

    /// F5.5: a PR detached while the poll's `gh` runs stays detached.
    #[test]
    fn a_branch_pr_detached_while_gh_runs_stops_the_worktree_removal() {
        let _g = GH_ENV.lock().unwrap();
        let (st, repo, id, wt, gh) = merged_card(&[("https://github.com/o/r/pull/10", "BRANCH")]);
        let dir = gh.parent().unwrap().to_owned();
        let script = std::fs::read_to_string(&gh).unwrap().replacen(
            "if [ \"$2\" = view ]",
            &format!(
                "touch '{d}/started'\nwhile [ ! -f '{d}/go' ]; do sleep 0.02; done\nif [ \"$2\" = view ]",
                d = dir.display()
            ),
            1,
        );
        std::fs::write(&gh, script).unwrap();
        while_gh_runs(&st, &id, &gh, &dir, || {
            st.db
                .lock()
                .unwrap()
                .execute("DELETE FROM card_prs WHERE session_id = ?1", [&id])
                .unwrap();
        });
        assert!(
            wt.is_dir(),
            "the worktree stays: the card no longer holds that PR"
        );
        assert!(branch_exists(&repo, &format!("tabsh/{id}")));
        assert!(held(&st, &id).is_empty());
    }

    /// F5.5: a PR detached while the poll's `gh` runs stays detached.
    #[test]
    fn a_pr_detached_while_the_poll_views_it_stays_detached() {
        let _g = GH_ENV.lock().unwrap();
        // Control: left alone, the same poll does write the row (retitled).
        let (st, id, gh, dir) = slow_poll_card();
        while_gh_runs(&st, &id, &gh, &dir, || {});
        let titles: Vec<String> = held(&st, &id).into_iter().map(|p| p.title).collect();
        assert_eq!(
            titles,
            ["Renamed"],
            "the poll refreshes a PR it still holds"
        );

        let (st, id, gh, dir) = slow_poll_card();
        while_gh_runs(&st, &id, &gh, &dir, || {
            // Detach has no route until S4: through the store.
            st.db
                .lock()
                .unwrap()
                .execute("DELETE FROM card_prs WHERE session_id = ?1", [&id])
                .unwrap();
        });
        assert!(held(&st, &id).is_empty(), "the poll added it back");
    }

    /// F5.5: a card deleted while the poll's `gh` runs leaves no PR behind.
    #[test]
    fn a_card_deleted_while_the_poll_views_its_pr_leaves_no_row() {
        let _g = GH_ENV.lock().unwrap();
        let (st, id, gh, dir) = slow_poll_card();
        while_gh_runs(&st, &id, &gh, &dir, || {
            store::delete_card(&st.db.lock().unwrap(), &id).unwrap();
        });
        let rows: i64 = st
            .db
            .lock()
            .unwrap()
            .query_row(
                "SELECT COUNT(*) FROM card_prs WHERE session_id = ?1",
                [&id],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(rows, 0, "the poll added a row for a deleted card");
    }

    /// A `gh` logged in to github.com that views each `(url, answer)` by its
    /// URL: `Some(state)` answers that PR in that state (`OPEN`, `MERGED`,
    /// `CLOSED`), titled `Title <n>` from `head/<n>`; `None` fails as `gh`
    /// does on a network error. Any other view fails too.
    fn url_gh(dir: &std::path::Path, views: &[(&str, Option<&str>)]) -> std::path::PathBuf {
        let mut body = String::from(
            "for last; do :; done\n\
             if [ \"$1\" = auth ] && [ \"$2\" = status ]; then [ \"$last\" = github.com ] && exit 0; exit 1; fi\n\
             case \"$last\" in\n",
        );
        for (url, answer) in views {
            let n = crate::sessions::pr_number(url);
            body += &match answer {
                Some(state) => format!(
                    "  {url}) echo '{{\"state\":\"{state}\",\"url\":\"{url}\",\"number\":{n},\"title\":\"Title {n}\",\"headRefName\":\"head/{n}\",\"baseRefName\":\"main\",\"headRefOid\":\"abc\"}}'; exit 0;;\n"
                ),
                None => format!("  {url}) echo 'HTTP 502: Bad Gateway' >&2; exit 1;;\n"),
            };
        }
        body += "esac\necho 'GraphQL: Could not resolve to a PullRequest' >&2\nexit 1";
        fake_gh(dir, &body).0
    }

    /// The PRs `gh pr view` was asked for, in order: the URL or branch named
    /// last in each call.
    fn viewed(dir: &std::path::Path) -> Vec<String> {
        let log = std::fs::read_to_string(dir.join("gh.log")).unwrap_or_default();
        log.split("---\n")
            .filter(|call| call.starts_with("pr\nview\n"))
            .filter_map(|call| call.lines().last().map(str::to_owned))
            .collect()
    }

    /// A plain card holding each `(url, state)`, titled "Held" from `fix/it`.
    fn plain_card_holding(st: &AppState, held: &[(&str, &str)]) -> String {
        let db = st.db.lock().unwrap();
        let id = store::insert_card(&db, &store::NewCard::default())
            .unwrap()
            .id;
        for (url, state) in held {
            let pr = crate::sessions::CardPr {
                url: (*url).into(),
                number: crate::sessions::pr_number(url),
                title: "Held".into(),
                head: "fix/it".into(),
                state: (*state).into(),
            };
            assert!(store::add_pr(&db, &id, &pr).unwrap());
        }
        id
    }

    /// One poll (`check_merged_cleanups`), as a session sync runs it, with
    /// `gh` as the `gh`.
    fn poll(st: &AppState, gh: &std::path::Path) {
        unsafe { std::env::set_var("TABSH_GH", gh) };
        check_merged_cleanups(st);
        unsafe { std::env::remove_var("TABSH_GH") };
    }

    fn states(st: &AppState, id: &str) -> Vec<(String, String)> {
        held(st, id).into_iter().map(|p| (p.url, p.state)).collect()
    }

    /// F5.1, F5.2: a plain card's open PR, merged or closed on GitHub, takes
    /// that state, title and head on the next poll, and every page is told.
    fn a_plain_cards_open_pr_takes_the_state_gh_reports(gh_state: &str, want: &str) {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let url = "https://github.com/o/r/pull/7";
        let id = plain_card_holding(&st, &[(url, "open")]);
        let gh = url_gh(&dir, &[(url, Some(gh_state))]);
        let mut events = st.events.subscribe();
        poll(&st, &gh);
        let want_pr = crate::sessions::CardPr {
            url: url.into(),
            number: 7,
            title: "Title 7".into(),
            head: "head/7".into(),
            state: want.into(),
        };
        assert_eq!(held(&st, &id), std::slice::from_ref(&want_pr));
        let log = std::fs::read_to_string(dir.join("gh.log")).unwrap();
        // A stored URL reaches `gh` as data, never as an option or a shell word.
        assert!(
            log.contains(&format!("--\n{url}\n")),
            "viewed by its URL, one argv entry after `--`: {log}"
        );
        let ev = loop {
            match events.try_recv().expect("a pr event") {
                BoardEvent::Pr { pr } => break pr,
                _ => continue,
            }
        };
        assert_eq!(ev.session, id);
        assert_eq!(ev.prs, [want_pr]);
        assert_eq!(ev.pr_state, want);
    }

    #[test]
    fn the_poll_marks_a_plain_cards_merged_pr_merged_and_tells_every_page() {
        a_plain_cards_open_pr_takes_the_state_gh_reports("MERGED", "merged");
    }

    #[test]
    fn the_poll_marks_a_plain_cards_closed_pr_closed_and_tells_every_page() {
        a_plain_cards_open_pr_takes_the_state_gh_reports("CLOSED", "closed");
    }

    /// F5.3: a plain card's merged and closed PRs are not viewed (`gh` would
    /// answer them reopened); only its open one is.
    #[test]
    fn the_poll_views_a_plain_cards_open_prs_only() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (open, merged, closed) = (
            "https://github.com/o/r/pull/1",
            "https://github.com/o/r/pull/2",
            "https://github.com/o/r/pull/3",
        );
        let id = plain_card_holding(
            &st,
            &[(merged, "merged"), (open, "open"), (closed, "closed")],
        );
        let gh = url_gh(
            &dir,
            &[
                (open, Some("MERGED")),
                (merged, Some("OPEN")),
                (closed, Some("OPEN")),
            ],
        );
        poll(&st, &gh);
        assert_eq!(viewed(&dir), [open]);
        assert_eq!(
            states(&st, &id),
            [
                (merged.to_owned(), "merged".to_owned()),
                (open.to_owned(), "merged".to_owned()),
                (closed.to_owned(), "closed".to_owned())
            ]
        );
    }

    /// F5.3: a worktree card keeping its worktree has its branch PR retried by
    /// merge cleanup (by branch, as today), whether stored open or merged, and its
    /// other open PRs viewed by URL; its other merged PRs are not viewed, and
    /// no PR is viewed twice.
    #[test]
    fn the_poll_retries_a_kept_worktrees_branch_pr_and_views_its_other_open_prs() {
        let _g = GH_ENV.lock().unwrap();
        // Stored open (the usual case) or already merged (a kept worktree).
        for branch_state in ["open", "merged"] {
            let (open, settled) = (
                "https://github.com/o/r/pull/11",
                "https://github.com/o/r/pull/12",
            );
            let (st, _repo, id, wt, merged_gh) = merged_card(&[
                ("https://github.com/o/r/pull/10", "BRANCH"),
                (open, "fix/it"),
                (settled, "fix/it"),
            ]);
            let branch = format!("tabsh/{id}");
            {
                let db = st.db.lock().unwrap();
                for (url, state) in [
                    ("https://github.com/o/r/pull/10", branch_state),
                    (settled, "merged"),
                ] {
                    db.execute(
                        "UPDATE card_prs SET state = ?1 WHERE url = ?2",
                        [state, url],
                    )
                    .unwrap();
                }
            }
            let dir = merged_gh.parent().unwrap().to_owned();
            // By branch, `merged_card`'s answer (#10 merged); by URL, #11 closed.
            let by_branch = std::fs::read_to_string(&merged_gh).unwrap();
            let by_branch = by_branch
                .lines()
                .find(|l| l.starts_with("if [ \"$2\" = view ]"))
                .unwrap();
            let gh = url_gh(&dir, &[(open, Some("CLOSED")), (settled, Some("OPEN"))]);
            let script = std::fs::read_to_string(&gh).unwrap().replacen(
                "case ",
                &format!("{by_branch}\ncase "),
                1,
            );
            std::fs::write(&gh, script).unwrap();
            std::fs::write(dir.join("gh.log"), "").unwrap();
            poll(&st, &gh);
            // The branch view names the branch right after `view`; its last argv
            // entry is the `--json` fields.
            let log = std::fs::read_to_string(dir.join("gh.log")).unwrap();
            assert!(log.contains(&format!("view\n{branch}\n")), "{log}");
            assert_eq!(
                viewed(&dir).len(),
                2,
                "{branch_state}: one view each: {log}"
            );
            assert!(
                !log.contains(settled),
                "a merged PR from another branch: {log}"
            );
            assert!(
                !log.contains("https://github.com/o/r/pull/10"),
                "the branch PR is viewed by branch only: {log}"
            );
            assert!(!wt.exists(), "the kept worktree was retried and removed");
            let got: Vec<(String, String)> = states(&st, &id);
            assert_eq!(
                got[0],
                (
                    "https://github.com/o/r/pull/10".to_owned(),
                    "merged".to_owned()
                ),
                "{branch_state}: the branch view refreshes the branch PR"
            );
            assert_eq!(got[1], (open.to_owned(), "closed".to_owned()));
            assert_eq!(got[2], (settled.to_owned(), "merged".to_owned()));
        }
    }

    /// F5.3 with F6.4: a worktree card holding only another branch's PR has
    /// it viewed by URL like any open PR; that it merged refreshes its row and
    /// is no reason to clean up the card's worktree or branch.
    #[test]
    fn another_branchs_merged_pr_is_refreshed_and_leaves_the_worktree() {
        let _g = GH_ENV.lock().unwrap();
        let other = "https://github.com/o/r/pull/12";
        let (st, repo, id, wt, merged_gh) = merged_card(&[(other, "fix/it")]);
        let dir = merged_gh.parent().unwrap().to_owned();
        let gh = url_gh(&dir, &[(other, Some("MERGED"))]);
        poll(&st, &gh);
        assert_eq!(viewed(&dir), [other]);
        assert_eq!(states(&st, &id), [(other.to_owned(), "merged".to_owned())]);
        assert!(wt.is_dir(), "the worktree stays");
        assert!(branch_exists(&repo, &format!("tabsh/{id}")));
    }

    /// F5.3: a worktree card's open branch PR that merge cleanup's branch view
    /// did not answer (the branch's PR is now another one, #10) is viewed by
    /// its URL, so a closed one doesn't stay Open; the worktree stays.
    #[test]
    fn an_open_branch_pr_the_branch_view_misses_is_viewed_by_url() {
        let _g = GH_ENV.lock().unwrap();
        let held = "https://github.com/o/r/pull/11";
        let (st, repo, id, wt, merged_gh) = merged_card(&[(held, "BRANCH")]);
        let dir = merged_gh.parent().unwrap().to_owned();
        let by_branch = std::fs::read_to_string(&merged_gh).unwrap();
        let by_branch = by_branch
            .lines()
            .find(|l| l.starts_with("if [ \"$2\" = view ]"))
            .unwrap();
        let gh = url_gh(&dir, &[(held, Some("CLOSED"))]);
        let script = std::fs::read_to_string(&gh).unwrap().replacen(
            "case ",
            &format!("{by_branch}\ncase "),
            1,
        );
        std::fs::write(&gh, script).unwrap();
        poll(&st, &gh);
        assert_eq!(states(&st, &id), [(held.to_owned(), "closed".to_owned())]);
        assert!(wt.is_dir(), "the worktree stays");
        assert!(branch_exists(&repo, &format!("tabsh/{id}")));
    }

    /// F5.4: a failed view is logged, naming the card, the PR and `gh`'s reason.
    #[test]
    fn a_failed_view_is_logged() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let url = "https://github.com/o/r/pull/7";
        let id = plain_card_holding(&st, &[(url, "open")]);
        let gh = url_gh(&dir, &[(url, None)]);
        POLL_LOG.with(|l| l.borrow_mut().clear());
        poll(&st, &gh);
        let logged = POLL_LOG.with(|l| l.borrow().clone());
        assert!(
            logged
                .iter()
                .any(|m| m.contains(&id) && m.contains(url) && m.contains("HTTP 502")),
            "{logged:?}"
        );
    }

    /// F5.3: a view refreshes only the row it viewed; when `gh` reports
    /// another PR's URL for it, nothing changes.
    #[test]
    fn a_url_view_answering_another_pr_changes_nothing() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (asked, other) = (
            "https://github.com/o/r/pull/7",
            "https://github.com/o/r/pull/8",
        );
        let id = plain_card_holding(&st, &[(asked, "open"), (other, "open")]);
        // Viewing #7 answers #8 merged; viewing #8 itself fails.
        let gh = url_gh(&dir, &[(asked, Some("MERGED")), (other, None)]);
        let script = std::fs::read_to_string(&gh).unwrap().replacen(
            &format!("\"url\":\"{asked}\""),
            &format!("\"url\":\"{other}\""),
            1,
        );
        std::fs::write(&gh, script).unwrap();
        poll(&st, &gh);
        assert_eq!(
            states(&st, &id),
            [
                (asked.to_owned(), "open".to_owned()),
                (other.to_owned(), "open".to_owned())
            ]
        );
    }

    /// As attach does, the poll views a PR only on a host `gh` is logged in
    /// to, so `gh` never sends `GH_ENTERPRISE_TOKEN` to another host. Such a
    /// PR is a failed view (F5.4): the card is not stamped.
    #[test]
    fn the_poll_views_no_pr_on_a_host_gh_is_not_logged_in_to() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let url = "https://ghe.example/o/r/pull/7";
        let id = plain_card_holding(&st, &[(url, "open")]);
        let gh = url_gh(&dir, &[(url, Some("MERGED"))]);
        poll(&st, &gh);
        assert!(viewed(&dir).is_empty(), "{:?}", viewed(&dir));
        assert_eq!(states(&st, &id), [(url.to_owned(), "open".to_owned())]);
        assert!(!st.merge_cleanup_at.lock().unwrap().contains_key(&id));
    }

    /// F5.4: `gh` fails viewing one PR: the card's other PR and the other
    /// cards are still checked, and that card is not stamped, so the next
    /// sync views it again while the stamped card waits out its throttle.
    #[test]
    fn a_failed_view_leaves_the_card_unstamped_and_the_rest_checked() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (fails, merges, closes) = (
            "https://github.com/o/r/pull/7",
            "https://github.com/o/r/pull/8",
            "https://github.com/o/r/pull/9",
        );
        let a = plain_card_holding(&st, &[(fails, "open"), (merges, "open")]);
        let b = plain_card_holding(&st, &[(closes, "open")]);
        let gh = url_gh(
            &dir,
            &[
                (fails, None),
                (merges, Some("MERGED")),
                (closes, Some("CLOSED")),
            ],
        );
        poll(&st, &gh);
        assert_eq!(viewed(&dir), [fails, merges, closes]);
        assert_eq!(
            states(&st, &a),
            [
                (fails.to_owned(), "open".to_owned()),
                (merges.to_owned(), "merged".to_owned())
            ]
        );
        assert_eq!(states(&st, &b), [(closes.to_owned(), "closed".to_owned())]);
        {
            let stamped = st.merge_cleanup_at.lock().unwrap();
            assert!(!stamped.contains_key(&a), "a failed view must not stamp");
            assert!(stamped.contains_key(&b));
        }
        poll(&st, &gh);
        assert_eq!(
            viewed(&dir)[3..],
            [fails],
            "the next sync retries the failed card, its open PRs only"
        );
    }

    /// The throttle rule: a sync while a card holds nothing to view neither
    /// views nor stamps it, so a PR attached afterwards is viewed by the very
    /// next sync rather than five minutes later.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn a_sync_before_the_attach_does_not_hold_off_the_poll() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let url = "https://github.com/o/r/pull/7";
        let id = plain_card_holding(&st, &[]);
        let gh = url_gh(&dir, &[(url, Some("OPEN"))]);
        poll(&st, &gh);
        assert!(viewed(&dir).is_empty());
        assert!(!st.merge_cleanup_at.lock().unwrap().contains_key(&id));

        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let (code, body) = attach(&st, &id, url).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        url_gh(&dir, &[(url, Some("MERGED"))]);
        poll(&st, &gh);
        assert_eq!(states(&st, &id), [(url.to_owned(), "merged".to_owned())]);
    }

    /// What `gh pr diff` prints for PR #7 in the tests below: `b.txt` before
    /// `a.txt`, as GitHub may order them.
    const PR_7_DIFF: &str = "diff --git a/b.txt b/b.txt\n\
        new file mode 100644\n\
        index 0000000..1111111\n\
        --- /dev/null\n\
        +++ b/b.txt\n\
        @@ -0,0 +1 @@\n\
        +bee\n\
        diff --git a/a.txt b/a.txt\n\
        index 2222222..3333333 100644\n\
        --- a/a.txt\n\
        +++ b/a.txt\n\
        @@ -1 +1 @@\n\
        -old\n\
        +new\n";

    /// A `gh` logged in to github.com only, whose `pr diff` of `PR_7` prints
    /// `PR_7_DIFF` and of anything else fails as `gh` does. Its argv is logged.
    fn diff_gh(dir: &std::path::Path) -> (std::path::PathBuf, std::path::PathBuf) {
        let patch = dir.join("diff-7");
        std::fs::write(&patch, PR_7_DIFF).unwrap();
        fake_gh(
            dir,
            &format!(
                "for last; do :; done\n\
                 if [ \"$1\" = auth ] && [ \"$2\" = status ]; then [ \"$last\" = github.com ] && exit 0; echo \"not logged in to $last\" >&2; exit 1; fi\n\
                 if [ \"$1\" = pr ] && [ \"$2\" = diff ] && [ \"$last\" = {PR_7} ]; then cat '{}'; exit 0; fi\n\
                 echo 'could not find pull request diff: HTTP 404' >&2\nexit 1",
                patch.display()
            ),
        )
    }

    async fn pr_changes(
        st: &crate::AppState,
        id: &str,
        url: &str,
    ) -> (StatusCode, serde_json::Value) {
        // Percent-encoded as the page's `encodeURIComponent` does.
        let q: String = url
            .bytes()
            .map(|b| match b {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                    (b as char).to_string()
                }
                _ => format!("%{b:02X}"),
            })
            .collect();
        get_changes_at(st, &format!("/api/sessions/{id}/prs/changes?url={q}")).await
    }

    /// #388: a plain card's held PR answers in the shape of `/changes`, from
    /// one fixed `gh pr diff --color=never -- <url>`: the files from the
    /// patch's headers in path order, the patch in path order, nothing skipped.
    /// Typed with a trailing `/`, or from a side terminal, it is the card's PR.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn pr_changes_route_answers_what_gh_pr_diff_prints_for_a_held_pr() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = diff_gh(&dir);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (card, side) = {
            let db = st.db.lock().unwrap();
            let card = store::insert_card(&db, &store::NewCard::default()).unwrap();
            let side = store::insert_card(
                &db,
                &store::NewCard {
                    parent: Some(&card.id),
                    ..Default::default()
                },
            )
            .unwrap();
            hold_pr(&db, &card.id, PR_7, "b7");
            (card.id, side.id)
        };
        let (code, body) = pr_changes(&st, &card, PR_7).await;
        let (side_code, side_body) = pr_changes(&st, &side, &format!("{PR_7}/")).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(
            body["files"],
            serde_json::json!([
                {"path": "a.txt", "status": "M"},
                {"path": "b.txt", "status": "A"},
            ])
        );
        let patch = body["patch"].as_str().unwrap();
        assert!(patch.starts_with("diff --git a/a.txt b/a.txt\n"), "{patch}");
        assert!(patch.ends_with("+bee\n"), "{patch}");
        assert_eq!(patch.len(), PR_7_DIFF.len());
        assert_eq!(body["skipped"], serde_json::json!([]));
        assert_eq!(body["truncated"], 0);
        assert_eq!(body["partial"], false);
        assert_eq!(body["url"], PR_7);
        assert_eq!(side_code, StatusCode::OK, "{side_body}");
        assert_eq!(side_body, body);
        let calls = std::fs::read_to_string(&log).unwrap();
        assert!(
            calls.contains(&format!("---\npr\ndiff\n--color=never\n--\n{PR_7}\n")),
            "{calls}"
        );
        assert!(
            calls.contains("---\nauth\nstatus\n--hostname\ngithub.com\n"),
            "{calls}"
        );
    }

    /// #388: a URL the card does not hold is 404 "not attached to this card"
    /// and `gh` never runs, whatever the URL: another card's PR, another
    /// repo's, a host never attached, an option. An unknown card is 404 too.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn pr_changes_route_refuses_a_url_the_card_does_not_hold_before_gh_runs() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = diff_gh(&dir);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let a = {
            let db = st.db.lock().unwrap();
            let a = store::insert_card(&db, &store::NewCard::default()).unwrap();
            let b = store::insert_card(&db, &store::NewCard::default()).unwrap();
            hold_pr(&db, &a.id, PR_8, "b8");
            hold_pr(&db, &b.id, PR_7, "b7");
            a.id
        };
        let mut seen = Vec::new();
        for not_held in [
            PR_7,
            "https://github.com/o/s/pull/8",
            "https://github.com/o/r/pull/8//",
            "https://attacker.example/o/r/pull/8",
            "--help",
            "",
        ] {
            seen.push((not_held, pr_changes(&st, &a, not_held).await));
        }
        let missing = pr_changes(&st, "missing", PR_7).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        for (url, (code, body)) in seen {
            assert_eq!(code, StatusCode::NOT_FOUND, "{url}: {body}");
            assert_eq!(body["error"], "not attached to this card", "{url}");
        }
        assert_eq!(missing.0, StatusCode::NOT_FOUND);
        assert_eq!(missing.1["error"], "no such card");
        assert!(
            !log.exists(),
            "gh never ran: {:?}",
            std::fs::read_to_string(&log)
        );
    }

    /// #388: `gh` sends a GitHub Enterprise token to any host it is pointed
    /// at, so a held PR on a host `gh` is not logged in to is 400 before
    /// `gh pr diff` runs.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn pr_changes_route_refuses_a_host_gh_is_not_logged_in_to_before_diffing() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = diff_gh(&dir);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let foreign = "https://ghe.example/o/r/pull/1";
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        hold_pr(&st.db.lock().unwrap(), &card.id, foreign, "b1");
        let (code, body) = pr_changes(&st, &card.id, foreign).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(body["error"], "not a GitHub host gh is logged in to");
        let calls = std::fs::read_to_string(&log).unwrap();
        assert!(!calls.contains("diff"), "gh pr diff never ran: {calls}");
        assert!(
            calls.contains("auth\nstatus\n--hostname\nghe.example\n"),
            "{calls}"
        );
    }

    /// #388: a held PR `gh` cannot diff is 400 with `gh`'s own message.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn pr_changes_route_answers_gh_s_own_reason_when_it_cannot_diff() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = diff_gh(&dir);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        hold_pr(&st.db.lock().unwrap(), &card.id, PR_8, "b8");
        let (code, body) = pr_changes(&st, &card.id, PR_8).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(body["error"], "could not find pull request diff: HTTP 404");
    }

    /// A `gh` logged in to github.com only, whose `pr view --json body` of
    /// `PR_7` prints a markdown body and of anything else fails as `gh` does.
    /// Its argv is logged.
    fn body_gh(dir: &std::path::Path) -> (std::path::PathBuf, std::path::PathBuf) {
        fake_gh(
            dir,
            &format!(
                "for last; do :; done\n\
                 if [ \"$1\" = auth ] && [ \"$2\" = status ]; then [ \"$last\" = github.com ] && exit 0; echo \"not logged in to $last\" >&2; exit 1; fi\n\
                 if [ \"$1\" = pr ] && [ \"$2\" = view ] && [ \"$4\" = body ] && [ \"$last\" = {PR_7} ]; then printf '%s\\n' '{{\"body\":\"# Why\\n\\n- one\"}}'; exit 0; fi\n\
                 echo 'GraphQL: Could not resolve to a PullRequest' >&2\nexit 1"
            ),
        )
    }

    async fn pr_description(
        st: &crate::AppState,
        id: &str,
        url: &str,
    ) -> (StatusCode, serde_json::Value) {
        let q: String = url
            .bytes()
            .map(|b| match b {
                b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                    (b as char).to_string()
                }
                _ => format!("%{b:02X}"),
            })
            .collect();
        get_changes_at(st, &format!("/api/sessions/{id}/prs/description?url={q}")).await
    }

    /// #403: a held PR's description is the body `gh pr view --json body --
    /// <url>` reports, run from one fixed argv; from a side terminal, or typed
    /// with a trailing `/`, it is the card's PR.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn pr_description_route_answers_the_body_gh_reports_for_a_held_pr() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = body_gh(&dir);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let (card, side) = {
            let db = st.db.lock().unwrap();
            let card = store::insert_card(&db, &store::NewCard::default()).unwrap();
            let side = store::insert_card(
                &db,
                &store::NewCard {
                    parent: Some(&card.id),
                    ..Default::default()
                },
            )
            .unwrap();
            hold_pr(&db, &card.id, PR_7, "b7");
            (card.id, side.id)
        };
        let (code, body) = pr_description(&st, &card, PR_7).await;
        let (side_code, side_body) = pr_description(&st, &side, &format!("{PR_7}/")).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(
            body,
            serde_json::json!({"url": PR_7, "body": "# Why\n\n- one"})
        );
        assert_eq!(side_code, StatusCode::OK, "{side_body}");
        assert_eq!(side_body, body);
        let calls = std::fs::read_to_string(&log).unwrap();
        assert!(
            calls.contains(&format!("---\npr\nview\n--json\nbody\n--\n{PR_7}\n")),
            "{calls}"
        );
    }

    /// #403: a URL the card does not hold is 404 and a host `gh` is not logged
    /// in to is 400, both before `gh pr view` runs.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn pr_description_route_refuses_a_url_not_held_or_a_host_gh_is_not_logged_in_to() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, log) = body_gh(&dir);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let foreign = "https://ghe.example/o/r/pull/1";
        let (a, b) = {
            let db = st.db.lock().unwrap();
            let a = store::insert_card(&db, &store::NewCard::default()).unwrap();
            let b = store::insert_card(&db, &store::NewCard::default()).unwrap();
            hold_pr(&db, &a.id, PR_8, "b8");
            hold_pr(&db, &b.id, PR_7, "b7");
            hold_pr(&db, &b.id, foreign, "b1");
            (a.id, b.id)
        };
        let mut seen = Vec::new();
        for not_held in [PR_7, "https://attacker.example/o/r/pull/8", "--help", ""] {
            seen.push((not_held, pr_description(&st, &a, not_held).await));
        }
        let unlogged = log.exists();
        let (code, body) = pr_description(&st, &b, foreign).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        for (url, (code, body)) in seen {
            assert_eq!(code, StatusCode::NOT_FOUND, "{url}: {body}");
            assert_eq!(body["error"], "not attached to this card", "{url}");
        }
        assert!(!unlogged, "gh never ran for a URL the card does not hold");
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(body["error"], "not a GitHub host gh is logged in to");
        let calls = std::fs::read_to_string(&log).unwrap();
        assert!(!calls.contains("view"), "gh pr view never ran: {calls}");
    }

    /// #403: a held PR `gh` cannot view is 400 with `gh`'s own message.
    #[tokio::test]
    #[allow(clippy::await_holding_lock)]
    async fn pr_description_route_answers_gh_s_own_reason_when_it_cannot_view() {
        let _g = GH_ENV.lock().unwrap();
        let dir = crate::test_support::scratch();
        let (gh, _log) = body_gh(&dir);
        unsafe { std::env::set_var("TABSH_GH", &gh) };
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let card = store::insert_card(&st.db.lock().unwrap(), &store::NewCard::default()).unwrap();
        hold_pr(&st.db.lock().unwrap(), &card.id, PR_8, "b8");
        let (code, body) = pr_description(&st, &card.id, PR_8).await;
        unsafe { std::env::remove_var("TABSH_GH") };
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(body["error"], "GraphQL: Could not resolve to a PullRequest");
    }
}
