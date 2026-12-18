//! Shells that run in PTYs and outlive the browser tabs attached to them.

mod activity;
mod modes;
pub(crate) mod pty;
pub(crate) mod store;
mod ws;

use crate::{AppState, error::internal_error};
use axum::{
    Json, Router,
    body::Bytes,
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{get, patch, put},
};
use modes::ModeTracker;
use portable_pty::{ChildKiller, MasterPty};
use rusqlite::{OptionalExtension, params};
use serde::{Deserialize, Serialize};
use std::{
    collections::VecDeque,
    path::PathBuf,
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, Ordering},
    },
    time::Duration,
};
#[cfg(test)]
use store::insert_session;
use tokio::sync::broadcast;

pub(crate) use activity::Activity;
pub(crate) use pty::SHUTTING_DOWN;
pub(crate) use store::{flush, open_db};

/// The tab list and the socket each tab attaches through.
pub(crate) fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/sessions", get(list_sessions).post(create_session))
        .route("/api/sessions/order", put(reorder_sessions))
        .route(
            "/api/sessions/{id}",
            patch(rename_session).delete(delete_session),
        )
        .route("/api/sessions/{id}/tags", put(put_tags).patch(patch_tags))
        .route("/ws", get(ws::ws_handler))
}

/// A session's working directory: its shell's live one, else the last one
/// saved.
pub(crate) fn cwd(st: &AppState, id: &str) -> Option<PathBuf> {
    let pid = st.live.lock().unwrap().get(id).and_then(|s| s.pid);
    pid.and_then(pty::process_cwd)
        .or_else(|| {
            st.db
                .lock()
                .unwrap()
                .query_row("SELECT cwd FROM sessions WHERE id = ?1", params![id], |r| {
                    r.get::<_, Option<String>>(0)
                })
                .optional()
                .ok()
                .flatten()
                .flatten()
        })
        .map(PathBuf::from)
}

/// Whether a session is still there: running, or saved.
pub(crate) fn exists(st: &AppState, id: &str) -> bool {
    st.live.lock().unwrap().contains_key(id)
        || st
            .db
            .lock()
            .unwrap()
            .query_row("SELECT 1 FROM sessions WHERE id = ?1", params![id], |_| {
                Ok(())
            })
            .optional()
            .is_ok_and(|row| row.is_some())
}

/// Starts a card's agent: types its pending launch line into its shell, once.
/// Spawns the shell if it isn't running yet, so a board drag (or New card in
/// In progress) can start the agent with no browser socket attached.
pub(crate) fn launch(st: &AppState, id: &str) {
    let Ok(Some(session)) = pty::get_or_spawn(st, id) else {
        return;
    };
    // A fresh spawn already typed via startup_input when pending was set; a
    // shell that was already live still needs the line (pending then clears).
    pty::type_launch_line(st, id, &session);
}

/// Replaces a card's shell with a fresh one. The first prompt rides in the
/// shell's environment from its start, so an edited prompt needs a new shell:
/// the old one is killed with its screen saved, and the next tab to attach
/// spawns the replacement (in the saved cwd, with the scrollback replayed).
pub(crate) fn restart(st: &AppState, id: &str) {
    let _turn = st.starting.turn(id);
    let Some(session) = st.live.lock().unwrap().remove(id) else {
        return;
    };
    // Flagged before the save, so a flush holding an older copy skips it.
    session.restarting.store(true, Ordering::SeqCst);
    let scrollback = session.output.lock().unwrap().scrollback_bytes();
    let cwd = session.pid.and_then(pty::process_cwd);
    if let Err(e) = st.db.lock().unwrap().execute(
        "UPDATE sessions SET scrollback = ?1, cwd = COALESCE(?2, cwd) WHERE id = ?3",
        params![scrollback, cwd, id],
    ) {
        eprintln!("failed to save session {id}: {e}");
    }
    let _ = session.killer.lock().unwrap().kill();
}

/// Running shells, by the name stored for the session and the shell's pid.
/// The daemon's performance page samples each of these, including the
/// processes the shell has started.
pub(crate) fn running_shells(st: &AppState) -> Vec<(String, u32)> {
    let live = st.live.lock().unwrap();
    let db = st.db.lock().unwrap();
    let mut rows = Vec::new();
    for (id, session) in live.iter() {
        let Some(pid) = session.pid else { continue };
        let name: String = db
            .query_row("SELECT name FROM sessions WHERE id = ?1", [id], |row| {
                row.get(0)
            })
            .unwrap_or_else(|_| id.clone());
        rows.push((name, pid));
    }
    rows.sort_by(|a, b| a.0.cmp(&b.0).then(a.1.cmp(&b.1)));
    rows
}

/// Running shells and all sessions, for the About dialog.
pub(crate) fn counts(st: &AppState) -> rusqlite::Result<(usize, i64)> {
    let running = st.live.lock().unwrap().len();
    let total = st.db.lock().unwrap().query_row(
        "SELECT COUNT(*) FROM sessions WHERE parent IS NULL",
        [],
        |r| r.get(0),
    )?;
    Ok((running, total))
}

/// Output kept per session so a reconnecting client can redraw its screen.
const SCROLLBACK_BYTES: usize = 512 * 1024;
/// How often changed scrollback and cwd are written to the database.
pub(crate) const FLUSH_INTERVAL: Duration = Duration::from_secs(2);

#[derive(Clone, Debug)]
enum Event {
    Output(Bytes),
    /// A BEL outside an escape string, for attached pages.
    Bell,
    Exit,
    /// This shell was replaced (`restart`): the session stays; its tabs are
    /// told to reattach to the replacement.
    Restart,
}

/// A shell running in a PTY. It outlives any single WebSocket so a browser
/// reload can reattach; it ends when the shell exits or a client kills it.
pub(crate) struct Session {
    master: Mutex<Box<dyn MasterPty + Send>>,
    input: std::sync::mpsc::Sender<Bytes>,
    killer: Mutex<Box<dyn ChildKiller + Send + Sync>>,
    pid: Option<u32>,
    /// Set before `restart` kills this shell: its end keeps the session (the
    /// replacement carries on) instead of deleting it.
    restarting: AtomicBool,
    // Scrollback and broadcast are updated under one lock so a new subscriber
    // sees every byte exactly once: replayed history, then live output.
    output: Mutex<Output>,
}

struct Output {
    scrollback: VecDeque<u8>,
    /// Terminal modes in effect where the scrollback starts, i.e. set by
    /// output that has since been trimmed off the front.
    trimmed_modes: ModeTracker,
    tx: broadcast::Sender<Event>,
    exited: bool,
    /// Scrollback changed since the last flush to the database.
    dirty: bool,
    /// Bytes this output has held, the restored scrollback included: where
    /// a page that kept its screen resumes from (`ws::attach`).
    total: u64,
    /// Names this count: each shell, in each daemon run, starts a new one.
    epoch: String,
}

#[derive(Serialize, Clone, Debug)]
pub(crate) struct SessionInfo {
    pub(crate) id: String,
    pub(crate) name: String,
    pub(crate) status: String,
    pub(crate) status_at: i64,
    pub(crate) note: Option<String>,
    pub(crate) cwd: Option<String>,
    /// A name the user chose: shell titles don't replace it.
    pub(crate) pinned: bool,
    /// The card's first prompt, while it waits in Backlog for its drag.
    pub(crate) pending_prompt: Option<String>,
    /// The launch template that prompt runs (its provider's), for an edit.
    pub(crate) pending_command: Option<String>,
    /// The agent it runs, by its launch template or else its resume command,
    /// so the board can show which one.
    pub(crate) agent_command: Option<String>,
    /// Set on a side terminal: the card it belongs to. Null on a card.
    pub(crate) parent: Option<String>,
    /// How the card runs: `"tui"` (a PTY shell) or `"ui"` (an ACP chat).
    pub(crate) mode: String,
    /// The provider's ACP command stored at create, for `"ui"` cards.
    pub(crate) acp_command: Option<String>,
    pub(crate) repo_root: Option<String>,
    pub(crate) worktree_path: Option<String>,
    pub(crate) branch: Option<String>,
    /// The first of `prs`, for pages from before a card held several.
    pub(crate) pr_url: Option<String>,
    pub(crate) pr_state: Option<String>,
    pub(crate) cleanup_note: Option<String>,
    /// The pull requests the card holds, in the order they were added.
    pub(crate) prs: Vec<CardPr>,
    /// The card's tags, in order (`card_tags`).
    pub(crate) tags: Vec<String>,
    /// The factory feature this card serves (`owner/name`); null on a manual card.
    pub(crate) factory_repo: Option<String>,
    pub(crate) factory_issue: Option<i64>,
    /// `spec | plan | track | build | verify`.
    pub(crate) factory_stage: Option<String>,
}

impl SessionInfo {
    /// Sets the card's PRs, and `pr_url` / `pr_state` from the first (null
    /// when it holds none).
    pub(crate) fn set_prs(&mut self, prs: Vec<CardPr>) {
        self.pr_url = prs.first().map(|p| p.url.clone());
        self.pr_state = prs.first().map(|p| p.state.clone());
        self.prs = prs;
    }
}

/// A pull request a card holds (`card_prs`): its URL as `gh` reports it, its
/// number, title, head branch and lowercase state (`open | merged | closed`).
#[derive(Serialize, Clone, Debug, PartialEq, Eq)]
pub(crate) struct CardPr {
    pub(crate) url: String,
    pub(crate) number: u64,
    pub(crate) title: String,
    pub(crate) head: String,
    pub(crate) state: String,
}

/// The number at the end of a PR URL (`…/pull/7`, or `…/pull/7/`), or 0.
pub(crate) fn pr_number(url: &str) -> u64 {
    url.trim_end_matches('/')
        .rsplit_once("/pull/")
        .and_then(|(_, n)| n.parse().ok())
        .unwrap_or(0)
}

#[derive(Deserialize)]
struct Rename {
    name: String,
    /// The name came from the shell's title, not the user: it doesn't pin.
    #[serde(default)]
    auto: bool,
}

#[derive(Deserialize)]
struct Order {
    ids: Vec<String>,
}

#[derive(Deserialize, Default)]
struct NewSession {
    cwd: Option<String>,
    name: Option<String>,
    prompt: Option<String>,
    command: Option<String>,
    /// The agent provider's resume command, `{session}` for the conversation.
    resume: Option<String>,
    /// The card this side terminal belongs to. One level only.
    parent: Option<String>,
    /// `"tui"` or `"ui"`; omitted means `"tui"`.
    mode: Option<String>,
    /// The provider's ACP command, for a `"ui"` card.
    acp_command: Option<String>,
    /// The model picked in New card for a `"ui"` card: applied when its
    /// agent first starts, if the agent offers it. A plain id only.
    model: Option<String>,
    #[serde(default)]
    worktree: Option<bool>,
    /// The ref a worktree card is cut from (default: the repo's default branch).
    base: Option<String>,
    factory_repo: Option<String>,
    factory_issue: Option<i64>,
    factory_stage: Option<String>,
    /// The card whose terminal made this one (`tabsh new` sends `TABSH_SESSION_ID`).
    origin: Option<String>,
    /// The card's tags (`tabsh new --tag`). Never copied from `origin`.
    #[serde(default)]
    tags: Vec<String>,
}

/// `PUT /api/sessions/{id}/tags`: the card's whole list.
#[derive(Deserialize)]
struct SetTags {
    tags: Vec<String>,
}

/// `PATCH /api/sessions/{id}/tags`: tags added after the card's own, and
/// tags taken off.
#[derive(Deserialize)]
struct ChangeTags {
    #[serde(default)]
    add: Vec<String>,
    #[serde(default)]
    remove: Vec<String>,
}

#[derive(Deserialize)]
struct ListQuery {
    scope: Option<String>,
}

/// The cards of one scope (default: manual, the board's). `?scope=factory`
/// answers the factory's, `?scope=all` both.
async fn list_sessions(
    State(st): State<AppState>,
    Query(q): Query<ListQuery>,
) -> Result<Json<Vec<SessionInfo>>, StatusCode> {
    let scope = crate::factory::Scope::parse(q.scope.as_deref()).ok_or(StatusCode::BAD_REQUEST)?;
    let rows = {
        let db = st.db.lock().unwrap();
        let mut stmt = db
            .prepare(&format!(
                "SELECT {} FROM sessions WHERE {} ORDER BY position",
                store::INFO_COLUMNS,
                scope.sql()
            ))
            .map_err(internal_error)?;
        let mut rows = stmt
            .query_map([], store::info_row)
            .and_then(|rows| rows.collect::<Result<Vec<_>, _>>())
            .map_err(internal_error)?;
        store::with_prs(&db, &mut rows).map_err(internal_error)?;
        rows
    };
    // Session sync (`GET /api/sessions`): throttled merge-cleanup off the
    // request path. Dedicated thread (same as startup), not the blocking pool.
    let check = st.clone();
    std::thread::spawn(move || crate::git::check_merged_cleanups(&check));
    Ok(Json(rows))
}

/// When `TABSH_TEST_ACP=1`, a UI card's stored ACP command is
/// `TABSH_CHAT_ACP` if that is non-empty, otherwise `fake-agent` on `PATH`.
/// The page can still send the provider's real command; end-to-end tests
/// never launch it. A page-sent command that starts with `fake-agent`
/// (`fake-agent --profile mode-only`) is kept, so a test picks a profile.
fn ui_test_acp_override(mode: &str, given: Option<&str>) -> Option<String> {
    test_acp_command(
        mode,
        given,
        std::env::var("TABSH_TEST_ACP").ok().as_deref() == Some("1"),
        std::env::var("TABSH_CHAT_ACP").ok().as_deref(),
    )
}

fn test_acp_command(
    mode: &str,
    given: Option<&str>,
    test_acp: bool,
    chat_acp: Option<&str>,
) -> Option<String> {
    if mode != "ui" || !test_acp {
        return None;
    }
    // A test picks the fake agent's profile through its arguments, so a
    // command that is the fake agent, `fake-agent --profile mode-only`, stands.
    if let Some(given) = given.map(str::trim)
        && given.split_whitespace().next() == Some("fake-agent")
    {
        return Some(given.to_string());
    }
    Some(
        chat_acp
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or("fake-agent")
            .to_string(),
    )
}

type ApiErr = (StatusCode, Json<serde_json::Value>);
fn api_err(code: StatusCode, msg: impl Into<String>) -> ApiErr {
    (code, Json(serde_json::json!({"error": msg.into()})))
}

/// On the blocking pool: creating a worktree runs git, which can take a while.
async fn create_session(
    State(st): State<AppState>,
    body: Option<Json<NewSession>>,
) -> Result<Json<SessionInfo>, ApiErr> {
    let body = body.map(|Json(b)| b).unwrap_or_default();
    tokio::task::spawn_blocking(move || create_card(&st, body).map(Json))
        .await
        .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
}

fn create_card(st: &AppState, mut body: NewSession) -> Result<SessionInfo, ApiErr> {
    // A card made from a factory card's terminal is the factory's too: its
    // repo, no issue and no stage. The id is not checked against the caller:
    // it only decides where the card is shown.
    if body.factory_repo.is_none()
        && let Some(origin) = body.origin.as_deref()
    {
        body.factory_repo = st
            .db
            .lock()
            .unwrap()
            .query_row(
                "SELECT factory_repo FROM sessions WHERE id = ?1",
                params![origin],
                |r| r.get::<_, Option<String>>(0),
            )
            .optional()
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
            .flatten();
    }
    let tags = store::clean_tags(&body.tags).map_err(|e| api_err(StatusCode::BAD_REQUEST, e))?;
    let mode = match body.mode.as_deref() {
        None => "tui",
        Some(mode @ ("tui" | "ui")) => mode,
        Some(_) => return Err(api_err(StatusCode::BAD_REQUEST, "unknown mode")),
    };
    crate::factory::check_keys(
        body.factory_repo.as_deref(),
        body.factory_issue,
        body.factory_stage.as_deref(),
    )
    .map_err(|e| api_err(StatusCode::BAD_REQUEST, e))?;
    if let Some(base) = body.base.as_deref() {
        if body.worktree != Some(true) {
            return Err(api_err(StatusCode::BAD_REQUEST, "a base needs a worktree"));
        }
        if !crate::git::ops::valid_branch(base) {
            return Err(api_err(StatusCode::BAD_REQUEST, "invalid base"));
        }
    }
    if body.worktree == Some(true) && body.parent.is_some() {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            "a side terminal cannot have a worktree",
        ));
    }
    if let Some(parent) = body.parent.clone() {
        return create_side(st, &parent, body)
            .map(|Json(info)| info)
            .map_err(|c| api_err(c, "could not create side terminal"));
    }
    if let Some(cwd_path) = body.cwd.as_deref()
        && !std::path::Path::new(cwd_path).is_dir()
    {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            format!("No folder at {cwd_path}"),
        ));
    }
    let want_worktree = body.worktree == Some(true);
    // Resolve the repo before inserting, so a non-repo folder fails with no row.
    let repo = if want_worktree {
        let cwd = body
            .cwd
            .as_deref()
            .ok_or_else(|| api_err(StatusCode::BAD_REQUEST, "worktree needs a folder"))?;
        match crate::git::ops::repo_info(std::path::Path::new(cwd)) {
            Ok(Some(r)) => Some(r),
            Ok(None) => {
                return Err(api_err(
                    StatusCode::BAD_REQUEST,
                    format!("{cwd} is not inside a git repository"),
                ));
            }
            Err(e) => return Err(api_err(StatusCode::BAD_REQUEST, e.to_string())),
        }
    } else {
        None
    };
    let name: Option<String> = body
        .name
        .map(|n| n.trim().chars().take(100).collect::<String>())
        .filter(|n| !n.is_empty());
    let prompt = body.prompt.as_deref().and_then(crate::board::clean_prompt);
    let command = body
        .command
        .as_deref()
        .unwrap_or(crate::board::DEFAULT_COMMAND);
    // `{session}` in the command: tabsh names the agent's conversation, so
    // it can be resumed (and its hooks found) without the agent saying so.
    let agent_session =
        (prompt.is_some() && command.contains("{session}")).then(crate::board::mint_session);
    let pending = prompt.as_ref().map(|_| {
        let line = crate::board::launch_line(command);
        match &agent_session {
            Some(s) => line.replace("{session}", s),
            None => line,
        }
    });
    // Without a name, a card is titled by its prompt; the title isn't
    // pinned, so the agent's terminal title can replace it.
    let pinned = name.is_some();
    let name = name.or_else(|| prompt.as_deref().and_then(crate::board::prompt_title));
    // Only a card that starts an agent has one to resume.
    let resume = prompt
        .as_ref()
        .and(body.resume.as_deref())
        .map(crate::board::one_line)
        .filter(|r| !r.is_empty());
    let resume_input = agent_session
        .as_deref()
        .and_then(|s| crate::board::resume_line(resume.as_deref(), None, Some(s)));
    // E2E sets `TABSH_TEST_ACP=1` so a UI card stores `fake-agent` (or
    // `TABSH_CHAT_ACP`) instead of the provider command the page sent, unless
    // that command is `fake-agent` with arguments, which a test uses to pick a
    // profile and which stands (even over `TABSH_CHAT_ACP`).
    let model = body.model.as_deref();
    if model.is_some_and(|m| !store::plain_model(m)) {
        return Err(api_err(
            StatusCode::BAD_REQUEST,
            "model must be a plain id (letters, digits and . _ / : @ + -)",
        ));
    }
    let given_acp = body
        .acp_command
        .as_deref()
        .map(str::trim)
        .filter(|c| !c.is_empty());
    let test_acp = ui_test_acp_override(mode, given_acp);
    let acp_command = test_acp.as_deref().or(given_acp);
    let card = store::NewCard {
        cwd: body.cwd.as_deref(),
        name: name.as_deref(),
        // Its agent starts when the card is dragged to In progress.
        status: "backlog",
        pending: pending.as_deref(),
        prompt: prompt.as_deref(),
        command: prompt.as_ref().map(|_| command.trim()),
        pinned,
        resume: resume.as_deref(),
        agent_session: agent_session.as_deref(),
        resume_input: resume_input.as_deref(),
        parent: None,
        mode,
        acp_command,
        agent_model: model.filter(|_| mode == "ui"),
        factory_repo: body.factory_repo.as_deref(),
        factory_issue: body.factory_issue,
        factory_stage: body.factory_stage.as_deref(),
        ..Default::default()
    };
    let card = {
        let db = st.db.lock().unwrap();
        let mut card = store::insert_card(&db, &card)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        if !tags.is_empty() {
            store::set_tags(&db, &card.id, &tags)
                .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
            card.tags = tags;
        }
        card
    };
    // Worktree: insert first (real id), then create, then point cwd at it.
    // On failure the row and any partial worktree go: no half-made card.
    let card = if let Some(repo) = repo {
        let branch = format!("tabsh/{}", card.id);
        let wt_path = crate::git::ops::worktrees_dir(&st.db_path).join(&card.id);
        let wt_s = wt_path.to_string_lossy().into_owned();
        // No shell or chat can start for this card while its worktree is made.
        let _turn = st.starting.turn(&card.id);
        let created = crate::git::ops::create_worktree(
            std::path::Path::new(&repo.root),
            &wt_path,
            &branch,
            body.base.as_deref().unwrap_or(&repo.default_branch),
        );
        match created {
            Ok(()) => {
                let updated = (|| -> Result<SessionInfo, rusqlite::Error> {
                    let db = st.db.lock().unwrap();
                    db.execute("UPDATE sessions SET cwd=?1, repo_root=?2, worktree_path=?3, branch=?4 WHERE id=?5",
                        params![wt_s, repo.root, wt_s, branch, card.id])?;
                    store::info(&db, &card.id).map(|o| o.expect("just updated"))
                })();
                match updated {
                    Ok(info) => info,
                    Err(e) => {
                        // Roll the whole card back: worktree, branch and row.
                        let _ = crate::git::ops::remove_created_worktree(
                            std::path::Path::new(&repo.root),
                            &wt_path,
                            &branch,
                        );
                        let _ = store::delete_card(&st.db.lock().unwrap(), &card.id);
                        return Err(api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()));
                    }
                }
            }
            Err(e) => {
                if let Err(d) = store::delete_card(&st.db.lock().unwrap(), &card.id) {
                    return Err(api_err(
                        StatusCode::INTERNAL_SERVER_ERROR,
                        format!("{}; could not remove the card: {d}", e),
                    ));
                }
                return Err(api_err(StatusCode::BAD_REQUEST, e.to_string()));
            }
        }
    } else {
        card
    };
    let _ = st.events.send(crate::board::BoardEvent::Created {
        created: Box::new(card.clone()),
    });
    Ok(card)
}

/// A side terminal of `parent`: a shell in that card's folder, named the
/// lowest free `Terminal N` among that card's side terminals. It is not a card.
fn create_side(
    st: &AppState,
    parent: &str,
    body: NewSession,
) -> Result<Json<SessionInfo>, StatusCode> {
    if body.prompt.is_some() || body.command.is_some() || body.resume.is_some() {
        return Err(StatusCode::BAD_REQUEST);
    }
    let saved = {
        let db = st.db.lock().unwrap();
        db.query_row(
            "SELECT parent, cwd, factory_repo FROM sessions WHERE id = ?1",
            params![parent],
            |r| {
                Ok((
                    r.get::<_, Option<String>>(0)?,
                    r.get::<_, Option<String>>(1)?,
                    r.get::<_, Option<String>>(2)?,
                ))
            },
        )
        .optional()
        .map_err(internal_error)?
    };
    let Some((their_parent, saved_cwd, factory_repo)) = saved else {
        return Err(StatusCode::BAD_REQUEST);
    };
    if their_parent.is_some() {
        return Err(StatusCode::BAD_REQUEST);
    }
    let cwd = match body.cwd {
        Some(cwd) => Some(cwd),
        None => cwd(st, parent)
            .map(|p| p.to_string_lossy().into_owned())
            .or(saved_cwd),
    };
    if let Some(cwd_path) = cwd.as_deref()
        && !std::path::Path::new(cwd_path).is_dir()
    {
        return Err(StatusCode::BAD_REQUEST);
    }
    let db = st.db.lock().unwrap();
    let name = store::next_side_name(&db, parent).map_err(internal_error)?;
    let card = store::NewCard {
        cwd: cwd.as_deref(),
        name: Some(&name),
        parent: Some(parent),
        pinned: false,
        // A side terminal is in its card's scope.
        factory_repo: factory_repo.as_deref(),
        ..Default::default()
    };
    store::insert_card(&db, &card)
        .map(Json)
        .map_err(internal_error)
}

async fn rename_session(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<Rename>,
) -> StatusCode {
    let name: String = body.name.trim().chars().take(100).collect();
    if name.is_empty() {
        return StatusCode::BAD_REQUEST;
    }
    // A shell title (`auto`) leaves a pinned name alone: another window, or
    // one that hasn't synced the pin yet, may still send it.
    match st.db.lock().unwrap().execute(
        "UPDATE sessions SET name = CASE WHEN pinned AND NOT ?2 THEN name ELSE ?1 END,
                pinned = pinned OR ?2 WHERE id = ?3",
        params![name, !body.auto, id],
    ) {
        Ok(0) => StatusCode::NOT_FOUND,
        Ok(_) => StatusCode::NO_CONTENT,
        Err(e) => internal_error(e),
    }
}

/// Sets card `id`'s tags to `tags` (cleaned) under the database lock, tells
/// the pages, and answers the card's tags.
fn save_tags(
    st: &AppState,
    id: &str,
    change: impl FnOnce(Vec<String>) -> Vec<String>,
) -> Result<Json<serde_json::Value>, ApiErr> {
    let tags = {
        let db = st.db.lock().unwrap();
        let held = store::tags(&db, id)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        let tags =
            store::clean_tags(&change(held)).map_err(|e| api_err(StatusCode::BAD_REQUEST, e))?;
        let saved = store::set_tags(&db, id, &tags)
            .map_err(|e| api_err(StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
        if !saved {
            return Err(api_err(StatusCode::NOT_FOUND, "no such card"));
        }
        tags
    };
    let _ = st.events.send(crate::board::BoardEvent::Tags {
        tags: crate::board::TagsEvent {
            session: id.to_owned(),
            tags: tags.clone(),
        },
    });
    Ok(Json(serde_json::json!({ "tags": tags })))
}

/// The card's whole list of tags, as the board's Tags menu ticks them.
async fn put_tags(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<SetTags>,
) -> Result<Json<serde_json::Value>, ApiErr> {
    save_tags(&st, &id, |_| body.tags)
}

/// Tags added to (after its own) and taken off a card, read and written
/// under one lock, so a change from the board meanwhile isn't lost
/// (`tabsh tag add|remove`).
async fn patch_tags(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<ChangeTags>,
) -> Result<Json<serde_json::Value>, ApiErr> {
    let gone: Vec<String> = body.remove.iter().map(|t| t.trim().to_owned()).collect();
    save_tags(&st, &id, |held| {
        held.into_iter()
            .chain(body.add)
            .filter(|t| !gone.contains(&t.trim().to_owned()))
            .collect()
    })
}

/// Puts the tabs in the order given (the tab strip after a drag). Ids that
/// aren't sessions are skipped; sessions left out keep their place after the
/// ones given.
async fn reorder_sessions(State(st): State<AppState>, Json(body): Json<Order>) -> StatusCode {
    let mut db = st.db.lock().unwrap();
    // Factory cards are left out: they are no part of the board's order.
    let manual: Vec<String> = match store::manual_ids(&db, &body.ids) {
        Ok(ids) => ids,
        Err(e) => return internal_error(e),
    };
    match store::reorder(&mut db, &manual) {
        Ok(()) => StatusCode::NO_CONTENT,
        Err(e) => internal_error(e),
    }
}

/// Close a tab. A running shell is stopped and waited out, then worktree
/// cleanup runs; the response carries a keep reason when the worktree stays.
async fn delete_session(
    State(st): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<serde_json::Value>, StatusCode> {
    // On the blocking pool: the close waits out a start of this tab's shell.
    tokio::task::spawn_blocking(move || close(&st, &id))
        .await
        .map_err(internal_error)?
}

/// Closes each side terminal of a card, through [`close`].
pub(crate) fn close_children(st: &AppState, parent: &str) {
    let ids: Vec<String> = st
        .db
        .lock()
        .unwrap()
        .prepare("SELECT id FROM sessions WHERE parent = ?1")
        .and_then(|mut stmt| {
            stmt.query_map(params![parent], |r| r.get(0))?
                .collect::<Result<Vec<_>, _>>()
        })
        .unwrap_or_default();
    for id in ids {
        let _ = close(st, &id);
    }
}

/// The reader thread, once a shell has exited (not a restart): the row goes,
/// and a card takes its side terminals with it — unless close/archive is
/// waiting to run worktree cleanup itself (`defer_delete`), or the card is
/// archived (a timed-out stop must not erase the archived row on late exit).
pub(crate) fn forget_exited(st: &AppState, id: &str) {
    if st.defer_delete.lock().unwrap().contains(id) {
        return;
    }
    let row: Option<(Option<String>, String)> = st
        .db
        .lock()
        .unwrap()
        .query_row(
            "SELECT parent, status FROM sessions WHERE id = ?1",
            params![id],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()
        .ok()
        .flatten();
    let Some((parent, status)) = row else {
        return;
    };
    if status == "archived" {
        return;
    }
    if let Err(e) = store::delete_card(&st.db.lock().unwrap(), id) {
        eprintln!("failed to delete session {id}: {e}");
        return;
    }
    if parent.is_none() {
        close_children(st, id);
    }
}

fn is_card(st: &AppState, id: &str) -> bool {
    st.db
        .lock()
        .unwrap()
        .query_row(
            "SELECT parent FROM sessions WHERE id = ?1",
            params![id],
            |r| r.get::<_, Option<String>>(0),
        )
        .optional()
        .ok()
        .flatten()
        .is_some_and(|parent| parent.is_none())
}

/// Stops the card's chat and shell (if any) and waits until nothing is live.
/// Returns `true` when cleanup must treat the session as still active (live
/// after stop, or the reader did not clear `live` in time after kill).
/// Callers that already hold the starting turn use this; otherwise prefer
/// [`stop_and_cleanup`].
pub(crate) fn stop_session(st: &AppState, id: &str) -> bool {
    // Latch cancel on Live and Starting so a handshake cannot publish a
    // prompt after archive/delete decided to stop.
    st.chats.latch_cancel(id);
    st.chats.forget(id);
    st.defer_delete.lock().unwrap().insert(id.to_owned());
    let mut hung = false;
    let live = st.live.lock().unwrap().get(id).cloned();
    if let Some(session) = live {
        let _ = session.killer.lock().unwrap().kill();
        // Wait briefly for the reader to drop it from `live`. If the
        // reader's child.wait hangs, drop the map entry so delete/archive
        // cannot stall, but still report active so cleanup keeps the tree.
        let deadline = std::time::Instant::now() + Duration::from_secs(2);
        while st.live.lock().unwrap().contains_key(id) {
            if std::time::Instant::now() > deadline {
                let mut live = st.live.lock().unwrap();
                if live.get(id).is_some_and(|x| Arc::ptr_eq(x, &session)) {
                    live.remove(id);
                }
                hung = true;
                break;
            }
            std::thread::sleep(Duration::from_millis(10));
        }
    }
    // Chat forget drops the Live entry immediately; wait until nothing is
    // still starting so cleanup does not race a dying ACP process.
    let deadline = std::time::Instant::now() + Duration::from_secs(2);
    while st.chats.is_live_or_starting(id) {
        if std::time::Instant::now() > deadline {
            hung = true;
            break;
        }
        std::thread::sleep(Duration::from_millis(10));
    }
    st.chats.release_pty(id);
    hung || session_active(st, id)
}

/// Whether a shell or chat is live/starting for this card or a side terminal
/// (cleanup race after stop). Also used by merge-cleanup checks. Includes a
/// PTY claim so a shell mid-start (before `live`) keeps the worktree.
pub(crate) fn session_active(st: &AppState, id: &str) -> bool {
    if st.live.lock().unwrap().contains_key(id)
        || st.chats.is_live_or_starting(id)
        || st.chats.pty_claimed(id)
    {
        return true;
    }
    let sides: Vec<String> = st
        .db
        .lock()
        .unwrap()
        .prepare("SELECT id FROM sessions WHERE parent = ?1")
        .and_then(|mut stmt| {
            stmt.query_map(params![id], |r| r.get(0))?
                .collect::<Result<Vec<_>, _>>()
        })
        .unwrap_or_default();
    sides.iter().any(|side| {
        st.live.lock().unwrap().contains_key(side)
            || st.chats.is_live_or_starting(side)
            || st.chats.pty_claimed(side)
    })
}

/// Archive path: take the starting turn, stop side shells and the card,
/// run cleanup, and clear `defer_delete` so the archived row stays.
pub(crate) fn stop_and_cleanup(st: &AppState, id: &str) -> Option<String> {
    let _turn = st.starting.turn(id);
    // Same surface as delete: side terminals share the worktree cwd.
    close_children(st, id);
    let active = stop_session(st, id);
    let note = crate::git::cleanup_worktree(st, id, active);
    st.defer_delete.lock().unwrap().remove(id);
    note
}

fn close(st: &AppState, id: &str) -> Result<Json<serde_json::Value>, StatusCode> {
    let card = is_card(st, id);
    if card {
        close_children(st, id);
    }
    // Waits out a start of this tab's shell, so that shell is stopped too.
    let _turn = st.starting.turn(id);
    // Re-check under the starting turn: a restart race / hung stop keeps
    // the worktree.
    let active = stop_session(st, id);
    let cleanup_note = if card {
        crate::git::cleanup_worktree(st, id, active)
    } else {
        None
    };
    st.defer_delete.lock().unwrap().remove(id);
    if active {
        // Still live somehow: leave the row (shell owns it) but report keep.
        return Ok(Json(serde_json::json!({ "cleanup_note": cleanup_note })));
    }
    // Bind first: the db lock is released before the match.
    let deleted = store::delete_card(&st.db.lock().unwrap(), id);
    match deleted {
        Ok(0) => Err(StatusCode::NOT_FOUND),
        Ok(_) => Ok(Json(serde_json::json!({ "cleanup_note": cleanup_note }))),
        Err(e) => Err(internal_error(e)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::test_state;

    // Under `TABSH_TEST_ACP=1` a test picks the fake agent's profile through
    // the command it sends (`fake-agent --profile mode-only`); any other
    // command a page sends is still replaced, so no test launches a real agent.
    #[test]
    fn a_page_sent_fake_agent_command_survives_the_test_override() {
        let swap = |given: Option<&str>, on: bool, mode: &str, chat_acp: Option<&str>| {
            test_acp_command(mode, given, on, chat_acp)
        };
        // Kept, arguments and all.
        assert_eq!(
            swap(Some("fake-agent --profile mode-only"), true, "ui", None).as_deref(),
            Some("fake-agent --profile mode-only")
        );
        assert_eq!(
            swap(Some("  fake-agent  "), true, "ui", None).as_deref(),
            Some("fake-agent")
        );
        // Replaced: a real agent, and a path or name that only looks like it.
        for given in [
            "npx --yes @agentclientprotocol/claude-agent-acp",
            "fake-agentx --profile none",
            "/tmp/fake-agent",
            "sh -c fake-agent",
            "fake-agent; touch /tmp/pwned",
            "",
        ] {
            assert_eq!(
                swap(Some(given), true, "ui", None).as_deref(),
                Some("fake-agent"),
                "{given:?}"
            );
        }
        assert_eq!(swap(None, true, "ui", None).as_deref(), Some("fake-agent"));
        // `TABSH_CHAT_ACP` still stands in for a command that is not the fake's.
        assert_eq!(
            swap(Some("npx claude"), true, "ui", Some(" my-fake ")).as_deref(),
            Some("my-fake")
        );
        // Off, or not a UI card: the page's command stands.
        assert_eq!(swap(Some("fake-agent"), false, "ui", None), None);
        assert_eq!(swap(Some("fake-agent"), true, "tui", None), None);
    }

    // Closing a tab waits out a start of its shell: on the blocking pool, so
    // the worker that took the request moves on.
    #[test]
    fn closing_a_tab_waits_off_the_async_workers() {
        let st = test_state();
        let id = insert_session(&st.db.lock().unwrap(), None).unwrap().id;
        let (free, result) = crate::test_support::off_the_worker(
            &st,
            delete_session(State(st.clone()), Path(id.clone())),
        );
        let Json(body) = result.expect("delete ok");
        assert!(body["cleanup_note"].is_null(), "{body}");
        assert!(free, "the worker was free while the close waited");
        assert!(!exists(&st, &id));
    }

    #[test]
    fn cwd_falls_back_to_the_saved_column() {
        let st = test_state();
        let info = insert_session(&st.db.lock().unwrap(), Some("/tmp")).unwrap();
        assert_eq!(cwd(&st, &info.id), Some(PathBuf::from("/tmp")));
        assert_eq!(cwd(&st, "missing"), None);
    }

    use axum::http::{Method, Request};
    use tower::ServiceExt;

    async fn req(
        st: &AppState,
        method: Method,
        uri: &str,
        body: serde_json::Value,
    ) -> (StatusCode, serde_json::Value) {
        let req = Request::builder()
            .method(method)
            .uri(uri)
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", "Bearer t0k3n")
            .header("Content-Type", "application/json")
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::from(body.to_string()))
            .unwrap();
        let res = crate::state::router(st.clone()).oneshot(req).await.unwrap();
        let code = res.status();
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (code, serde_json::from_slice(&bytes).unwrap_or_default())
    }

    async fn create(st: &AppState, body: serde_json::Value) -> (StatusCode, serde_json::Value) {
        req(st, Method::POST, "/api/sessions", body).await
    }

    fn pending(st: &AppState, id: &serde_json::Value) -> Option<String> {
        st.db
            .lock()
            .unwrap()
            .query_row(
                "SELECT pending_input FROM sessions WHERE id = ?1",
                [id.as_str().unwrap()],
                |r| r.get(0),
            )
            .unwrap()
    }

    fn prompt(st: &AppState, id: &serde_json::Value) -> Option<String> {
        st.db
            .lock()
            .unwrap()
            .query_row(
                "SELECT pending_prompt FROM sessions WHERE id = ?1",
                [id.as_str().unwrap()],
                |r| r.get(0),
            )
            .unwrap()
    }

    fn command(st: &AppState, id: &serde_json::Value) -> Option<String> {
        st.db
            .lock()
            .unwrap()
            .query_row(
                "SELECT pending_command FROM sessions WHERE id = ?1",
                [id.as_str().unwrap()],
                |r| r.get(0),
            )
            .unwrap()
    }

    fn make_repo_e2e() -> std::path::PathBuf {
        let dir = crate::test_support::scratch();
        let git = |args: &[&str]| {
            let out = std::process::Command::new("git")
                .args(args)
                .current_dir(&dir)
                .output()
                .unwrap();
            assert!(
                out.status.success(),
                "git {args:?}: {}",
                String::from_utf8_lossy(&out.stderr)
            );
        };
        git(&["init", "-q", "-b", "main"]);
        git(&["config", "user.email", "t@t.t"]);
        git(&["config", "user.name", "T"]);
        std::fs::write(dir.join("f.txt"), "hi\n").unwrap();
        git(&["add", "."]);
        git(&["commit", "-qm", "init"]);
        dir
    }
    fn count_rows(st: &AppState) -> i64 {
        st.db
            .lock()
            .unwrap()
            .query_row("SELECT COUNT(*) FROM sessions", [], |r| r.get(0))
            .unwrap()
    }

    #[tokio::test]
    async fn worktree_outside_a_repo_is_400_with_reason_and_no_row() {
        let st = test_state();
        let dir = crate::test_support::scratch();
        let (code, body) = create(
            &st,
            serde_json::json!({"cwd": dir.to_string_lossy(), "prompt": "x", "worktree": true}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
        assert!(
            body["error"]
                .as_str()
                .unwrap()
                .contains("not inside a git repository"),
            "{body}"
        );
        assert_eq!(count_rows(&st), 0);
    }

    #[tokio::test]
    async fn worktree_card_points_at_its_worktree_and_plain_card_has_no_git_state() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo_e2e();
        let (code, body) = create(
            &st,
            serde_json::json!({"cwd": repo.to_string_lossy(), "prompt": "x", "worktree": true}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        let id = body["id"].as_str().unwrap();
        assert_eq!(body["branch"], format!("tabsh/{id}"));
        assert!(
            body["cwd"]
                .as_str()
                .unwrap()
                .ends_with(&format!("worktrees/{id}")),
            "{body}"
        );
        assert!(std::path::Path::new(body["cwd"].as_str().unwrap()).is_dir());
        assert_eq!(body["worktree_path"], body["cwd"]);
        assert_eq!(
            body["cwd"].as_str().unwrap(),
            dir.join("worktrees").join(id).to_string_lossy().as_ref()
        );
        let branch_out = std::process::Command::new("git")
            .args([
                "-C",
                body["cwd"].as_str().unwrap(),
                "branch",
                "--show-current",
            ])
            .output()
            .unwrap();
        assert_eq!(
            String::from_utf8_lossy(&branch_out.stdout).trim(),
            format!("tabsh/{id}")
        );
        assert_eq!(
            std::path::Path::new(body["repo_root"].as_str().unwrap())
                .canonicalize()
                .unwrap(),
            repo.canonicalize().unwrap()
        );
        let (code, plain) = create(
            &st,
            serde_json::json!({"cwd": repo.to_string_lossy(), "prompt": "y"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(plain["cwd"], repo.to_string_lossy().as_ref());
        assert!(
            plain["branch"].is_null()
                && plain["repo_root"].is_null()
                && plain["worktree_path"].is_null()
                && plain["pr_url"].is_null()
                && plain["pr_state"].is_null()
                && plain["prs"] == serde_json::json!([])
                && plain["cleanup_note"].is_null(),
            "{plain}"
        );
        let (code, off) = create(
            &st,
            serde_json::json!({"cwd": repo.to_string_lossy(), "prompt": "z", "worktree": false}),
        )
        .await;
        assert_eq!(code, StatusCode::OK);
        assert!(off["branch"].is_null() && off["worktree_path"].is_null());
        let (code, shell) = create(&st, serde_json::json!({"cwd": repo.to_string_lossy()})).await;
        assert_eq!(code, StatusCode::OK, "{shell}");
        assert!(shell["branch"].is_null() && shell["repo_root"].is_null());
    }

    fn git_out(dir: &std::path::Path, args: &[&str]) -> String {
        let o = std::process::Command::new("git")
            .args(args)
            .current_dir(dir)
            .output()
            .unwrap();
        assert!(o.status.success(), "{}", String::from_utf8_lossy(&o.stderr));
        String::from_utf8_lossy(&o.stdout).trim().to_owned()
    }

    // F2.1 / stage bases: a worktree card is cut from `base`, not from the
    // local default branch, so what a fetch brought in is in it.
    #[tokio::test]
    async fn a_worktree_card_is_cut_from_its_base_ref() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo_e2e();
        git_out(&repo, &["checkout", "-q", "-b", "up"]);
        std::fs::write(repo.join("new.txt"), "from origin\n").unwrap();
        git_out(&repo, &["add", "."]);
        git_out(&repo, &["commit", "-qm", "upstream"]);
        let tip = git_out(&repo, &["rev-parse", "HEAD"]);
        git_out(&repo, &["checkout", "-q", "main"]);
        git_out(&repo, &["update-ref", "refs/remotes/origin/main", &tip]);
        let (code, body) = create(
            &st,
            serde_json::json!({"cwd": repo.to_string_lossy(), "prompt": "x",
                "worktree": true, "base": "origin/main"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        let wt = std::path::Path::new(body["cwd"].as_str().unwrap());
        assert_eq!(git_out(wt, &["rev-parse", "HEAD"]), tip);
        assert!(wt.join("new.txt").is_file());
    }

    #[tokio::test]
    async fn an_odd_base_is_refused_and_leaves_no_row() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo_e2e();
        for base in ["--evil", "a..b", "x y"] {
            let (code, body) = create(
                &st,
                serde_json::json!({"cwd": repo.to_string_lossy(), "worktree": true, "base": base}),
            )
            .await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{base}: {body}");
        }
        let (code, _) = create(
            &st,
            serde_json::json!({"cwd": repo.to_string_lossy(), "base": "main"}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "a base needs a worktree");
        assert_eq!(count_rows(&st), 0);
    }

    #[tokio::test]
    async fn worktree_creation_failure_removes_the_row() {
        let dir = crate::test_support::scratch();
        // {data_dir}/worktrees as a regular file makes `git worktree add` fail after insertion.
        std::fs::write(dir.join("worktrees"), "not a dir").unwrap();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo_e2e();
        let (code, body) = create(
            &st,
            serde_json::json!({"cwd": repo.to_string_lossy(), "prompt": "x", "worktree": true}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert!(
            body["error"].as_str().unwrap_or("").contains("worktrees"),
            "{body}"
        );
        assert_eq!(count_rows(&st), 0, "no half-made card");
    }

    #[tokio::test]
    async fn a_card_with_a_prompt_waits_in_backlog_with_its_agent_pending() {
        let st = test_state();
        let (code, body) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "name": " Fix login ", "prompt": "fix it"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(
            (body["name"].as_str(), body["status"].as_str()),
            (Some("Fix login"), Some("backlog"))
        );
        assert_eq!(
            pending(&st, &body["id"]).as_deref(),
            Some("claude \"$TABSH_PROMPT\"\r")
        );
        assert_eq!(prompt(&st, &body["id"]).as_deref(), Some("fix it"));
        assert_eq!(
            command(&st, &body["id"]).as_deref(),
            Some("claude {prompt}"),
            "the default agent is remembered for an edit"
        );
        let (_, body) = create(
            &st,
            serde_json::json!({"prompt": "hi", "command": "gemini -i {prompt}"}),
        )
        .await;
        assert_eq!(
            pending(&st, &body["id"]).as_deref(),
            Some("gemini -i \"$TABSH_PROMPT\"\r")
        );
        assert_eq!(
            command(&st, &body["id"]).as_deref(),
            Some("gemini -i {prompt}")
        );
    }

    #[tokio::test]
    async fn a_long_nasty_prompt_is_stored_verbatim_and_the_typed_line_stays_short() {
        let st = test_state();
        let nasty = "it's $(rm -rf ~) `x` \"q\"\nsecond line\n".repeat(150);
        assert!(nasty.len() > 5000);
        let (code, body) =
            create(&st, serde_json::json!({"prompt": format!("  {nasty}\0  ")})).await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(prompt(&st, &body["id"]).as_deref(), Some(nasty.trim()));
        let line = pending(&st, &body["id"]).unwrap();
        assert_eq!(line, "claude \"$TABSH_PROMPT\"\r");
        assert!(line.len() < 100);
    }

    #[tokio::test]
    async fn a_named_card_is_pinned_and_a_user_rename_pins() {
        let st = test_state();
        let (_, named) = create(&st, serde_json::json!({"name": "Fix login"})).await;
        assert_eq!(named["pinned"], true);
        let (_, plain) = create(&st, serde_json::json!({})).await;
        assert_eq!(plain["pinned"], false);
        let id = plain["id"].as_str().unwrap();
        let rename = |body: serde_json::Value| {
            let req = Request::builder()
                .method(Method::PATCH)
                .uri(format!("/api/sessions/{id}"))
                .header("Host", "127.0.0.1:7681")
                .header("Authorization", "Bearer t0k3n")
                .header("Content-Type", "application/json")
                .extension(crate::test_support::loopback_peer())
                .body(axum::body::Body::from(body.to_string()))
                .unwrap();
            crate::state::router(st.clone()).oneshot(req)
        };
        let pinned = || -> bool {
            st.db
                .lock()
                .unwrap()
                .query_row("SELECT pinned FROM sessions WHERE id = ?1", [id], |r| {
                    r.get(0)
                })
                .unwrap()
        };
        rename(serde_json::json!({"name": "~/code", "auto": true}))
            .await
            .unwrap();
        assert!(!pinned(), "a shell title does not pin");
        rename(serde_json::json!({"name": "Mine"})).await.unwrap();
        assert!(pinned());
        // A shell title (from any window) no longer replaces the user's name.
        let res = rename(serde_json::json!({"name": "~/other", "auto": true}))
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::NO_CONTENT);
        let name: String = st
            .db
            .lock()
            .unwrap()
            .query_row("SELECT name FROM sessions WHERE id = ?1", [id], |r| {
                r.get(0)
            })
            .unwrap();
        assert_eq!(name, "Mine");
    }

    fn resume_command(st: &AppState, id: &serde_json::Value) -> Option<String> {
        st.db
            .lock()
            .unwrap()
            .query_row(
                "SELECT resume_command FROM sessions WHERE id = ?1",
                [id.as_str().unwrap()],
                |r| r.get(0),
            )
            .unwrap()
    }

    #[tokio::test]
    async fn a_card_keeps_its_providers_resume_command_on_one_line() {
        let st = test_state();
        let (_, body) = create(
            &st,
            serde_json::json!({"prompt": "go", "command": "codex {prompt}", "resume": " codex\n resume\u{7} {session} "}),
        )
        .await;
        assert_eq!(
            resume_command(&st, &body["id"]).as_deref(),
            Some("codex resume {session}")
        );
        let (_, body) = create(&st, serde_json::json!({"resume": "codex resume {session}"})).await;
        assert_eq!(
            resume_command(&st, &body["id"]),
            None,
            "no agent, no resume"
        );
        let (_, body) = create(&st, serde_json::json!({"prompt": "go", "resume": "  "})).await;
        assert_eq!(resume_command(&st, &body["id"]), None);
    }

    #[tokio::test]
    async fn a_card_without_a_name_is_titled_by_its_prompt_unpinned() {
        let st = test_state();
        let (_, body) = create(&st, serde_json::json!({"prompt": "Fix login\nmore"})).await;
        assert_eq!(body["name"], "Fix login");
        assert_eq!(body["pinned"], false);
    }

    fn column(st: &AppState, id: &serde_json::Value, col: &str) -> Option<String> {
        st.db
            .lock()
            .unwrap()
            .query_row(
                &format!("SELECT {col} FROM sessions WHERE id = ?1"),
                [id.as_str().unwrap()],
                |r| r.get(0),
            )
            .unwrap()
    }

    #[tokio::test]
    async fn a_session_in_the_command_is_named_by_tabsh_and_resumable_at_once() {
        let st = test_state();
        let (_, body) = create(
            &st,
            serde_json::json!({
                "prompt": "go",
                "command": "opencode --session ses_{session} --prompt {prompt}",
                "resume": "opencode --session ses_{session}",
            }),
        )
        .await;
        let session = column(&st, &body["id"], "agent_session").unwrap();
        assert_eq!(session.len(), 36);
        assert!(session.chars().all(|c| c.is_ascii_hexdigit() || c == '-'));
        assert_eq!(
            pending(&st, &body["id"]),
            Some(format!(
                "opencode --session ses_{session} --prompt \"$TABSH_PROMPT\"\r"
            ))
        );
        assert_eq!(
            column(&st, &body["id"], "resume_input"),
            Some(format!("opencode --session ses_{session}\r"))
        );
        let (_, other) = create(
            &st,
            serde_json::json!({"prompt": "go", "command": "x --session {session}"}),
        )
        .await;
        assert_ne!(column(&st, &other["id"], "agent_session"), Some(session));
        let (_, plain) = create(&st, serde_json::json!({"prompt": "go"})).await;
        assert_eq!(column(&st, &plain["id"], "agent_session"), None);
        assert_eq!(column(&st, &plain["id"], "resume_input"), None);
    }

    #[tokio::test]
    async fn a_card_without_a_prompt_is_a_backlog_shell() {
        let st = test_state();
        let (_, body) = create(&st, serde_json::json!({"name": "Docs", "prompt": "   "})).await;
        assert_eq!(body["status"], "backlog");
        assert_eq!(pending(&st, &body["id"]), None);
        let (_, body) = create(&st, serde_json::json!({})).await;
        assert_eq!(body["name"], "Terminal 1");
    }

    #[tokio::test]
    async fn a_new_card_is_announced_to_open_pages() {
        // `tabsh new` makes cards no page asked for: pages must hear of them.
        // The card itself, not a resync: re-reading the whole list would undo
        // the order a page just gave the card it made.
        let st = test_state();
        let mut rx = st.events.subscribe();
        let (code, card) = create(&st, serde_json::json!({"cwd": "/tmp", "prompt": "hi"})).await;
        assert_eq!(code, StatusCode::OK);
        let ev = serde_json::to_value(rx.try_recv().expect("an event")).unwrap();
        assert_eq!(ev, serde_json::json!({ "created": card }));
    }

    // F10.5 / columns: a card knows its feature; ordinary cards report null.
    #[tokio::test]
    async fn a_factory_card_reports_its_keys_and_an_ordinary_card_reports_null() {
        let st = test_state();
        let (code, card) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "factory_repo": "acme/app",
                "factory_issue": 7, "factory_stage": "spec"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{card}");
        assert_eq!(card["factory_repo"], "acme/app");
        assert_eq!(card["factory_issue"], 7);
        assert_eq!(card["factory_stage"], "spec");
        let (_, plain) = create(&st, serde_json::json!({"cwd": "/tmp"})).await;
        assert!(plain["factory_repo"].is_null());
        assert!(plain["factory_issue"].is_null());
        assert!(plain["factory_stage"].is_null());
    }

    // F10.7: a card made from a factory card's terminal is a factory card of
    // the same repo, with no issue or stage; any other origin changes nothing.
    #[tokio::test]
    async fn f10_7_a_card_made_by_a_factory_card_joins_its_repo_and_serves_no_issue() {
        let st = test_state();
        let (_, parent) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "factory_repo": "acme/app",
                "factory_issue": 7, "factory_stage": "build"}),
        )
        .await;
        let (code, kid) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "origin": parent["id"]}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{kid}");
        assert_eq!(kid["factory_repo"], "acme/app");
        assert!(kid["factory_issue"].is_null());
        assert!(kid["factory_stage"].is_null());
        // A subtask's own subtask is the factory's too; an explicit repo wins over the origin's.
        let (_, grandkid) =
            create(&st, serde_json::json!({"cwd": "/tmp", "origin": kid["id"]})).await;
        assert_eq!(grandkid["factory_repo"], "acme/app");
        let (_, own) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "origin": parent["id"], "factory_repo": "acme/other"}),
        )
        .await;
        assert_eq!(own["factory_repo"], "acme/other");
        // A manual card, or one that is not there, as origin: a manual card.
        let (_, manual) = create(&st, serde_json::json!({"cwd": "/tmp"})).await;
        for origin in [manual["id"].clone(), serde_json::json!("nope")] {
            let (code, c) = create(&st, serde_json::json!({"cwd": "/tmp", "origin": origin})).await;
            assert_eq!(code, StatusCode::OK, "{c}");
            assert!(c["factory_repo"].is_null(), "{c}");
        }
    }

    #[tokio::test]
    async fn factory_keys_that_are_odd_are_refused() {
        let st = test_state();
        for body in [
            serde_json::json!({"factory_repo": "no slash"}),
            serde_json::json!({"factory_repo": "a/b/c"}),
            serde_json::json!({"factory_repo": "acme/app", "factory_stage": "ship"}),
            serde_json::json!({"factory_repo": "acme/app", "factory_issue": 0}),
            serde_json::json!({"factory_issue": 3}),
            serde_json::json!({"factory_stage": "spec"}),
        ] {
            let (code, _) = create(&st, body.clone()).await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        }
        assert_eq!(list_ids(&st, "all").await.len(), 0, "no card left behind");
    }

    async fn list_ids(st: &AppState, scope: &str) -> Vec<String> {
        let uri = if scope.is_empty() {
            "/api/sessions".to_owned()
        } else {
            format!("/api/sessions?scope={scope}")
        };
        let (_, body) = req(st, Method::GET, &uri, serde_json::json!(null)).await;
        body.as_array()
            .unwrap_or(&Vec::new())
            .iter()
            .map(|c| c["name"].as_str().unwrap_or_default().to_owned())
            .collect()
    }

    // F10.5: the list answers manual cards by default, factory cards on ask.
    #[tokio::test]
    async fn the_list_answers_one_scope_at_a_time() {
        let st = test_state();
        create(&st, serde_json::json!({"name": "mine"})).await;
        let (_, f) = create(
            &st,
            serde_json::json!({"name": "theirs", "factory_repo": "acme/app"}),
        )
        .await;
        // A side terminal of a factory card is the factory's too.
        create(
            &st,
            serde_json::json!({"parent": f["id"], "factory_repo": null}),
        )
        .await;
        assert_eq!(list_ids(&st, "").await, ["mine"]);
        assert_eq!(list_ids(&st, "manual").await, ["mine"]);
        assert_eq!(list_ids(&st, "factory").await, ["theirs", "Terminal 1"]);
        assert_eq!(list_ids(&st, "all").await.len(), 3);
        let (code, _) = req(
            &st,
            Method::GET,
            "/api/sessions?scope=bogus",
            serde_json::json!(null),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
    }

    // F10.6: a factory card never moves the order of manual cards.
    #[tokio::test]
    async fn reordering_ignores_factory_cards() {
        let st = test_state();
        let (_, a) = create(&st, serde_json::json!({"name": "a"})).await;
        let (_, f) = create(&st, serde_json::json!({"name": "f", "factory_repo": "o/r"})).await;
        let (_, b) = create(&st, serde_json::json!({"name": "b"})).await;
        let before = position(&st, &f["id"]);
        let (code, _) = req(
            &st,
            Method::PUT,
            "/api/sessions/order",
            serde_json::json!({"ids": [b["id"], f["id"], a["id"]]}),
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        assert!(position(&st, &b["id"]) < position(&st, &a["id"]));
        assert!(
            position(&st, &f["id"]) > position(&st, &a["id"]),
            "after the given ones (was {before})"
        );
        assert!(position(&st, &f["id"]) > position(&st, &b["id"]));
        assert_eq!(position(&st, &b["id"]), 1, "the given ids lead");
    }

    fn position(st: &AppState, id: &serde_json::Value) -> i64 {
        st.db
            .lock()
            .unwrap()
            .query_row(
                "SELECT position FROM sessions WHERE id = ?1",
                [id.as_str().unwrap()],
                |r| r.get(0),
            )
            .unwrap()
    }

    #[tokio::test]
    async fn create_session_accepts_mode_ui() {
        let st = test_state();
        let (code, body) = create(&st, serde_json::json!({"cwd": "/tmp", "mode": "ui"})).await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(body["mode"], "ui");
        assert_eq!(
            column(&st, &body["id"], "mode").as_deref(),
            Some("ui"),
            "the mode is stored on the session"
        );
        let (_, plain) = create(&st, serde_json::json!({"cwd": "/tmp"})).await;
        assert_eq!(plain["mode"], "tui", "an omitted mode defaults to tui");
        assert_eq!(column(&st, &plain["id"], "mode").as_deref(), Some("tui"));
    }

    #[tokio::test]
    async fn a_card_is_made_with_its_tags_cleaned() {
        let st = test_state();
        let (code, body) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "tags": [" copilot ", "urgent", "copilot", ""]}),
        )
        .await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(body["tags"], serde_json::json!(["copilot", "urgent"]));
        let (_, plain) = create(&st, serde_json::json!({"cwd": "/tmp"})).await;
        assert_eq!(plain["tags"], serde_json::json!([]));
        let (code, _) = create(&st, serde_json::json!({"cwd": "/tmp", "tags": ["a\u{7}"]})).await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
    }

    // Made from a tagged card's terminal, a card still starts untagged: copying
    // them is the caller's choice (`--tag`).
    #[tokio::test]
    async fn a_card_never_takes_its_origins_tags() {
        let st = test_state();
        let (_, origin) =
            create(&st, serde_json::json!({"cwd": "/tmp", "tags": ["copilot"]})).await;
        let (_, made) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "origin": origin["id"]}),
        )
        .await;
        assert_eq!(made["tags"], serde_json::json!([]));
    }

    #[tokio::test]
    async fn tags_are_set_whole_or_changed_and_the_pages_hear_it() {
        let st = test_state();
        let (_, card) = create(&st, serde_json::json!({"cwd": "/tmp"})).await;
        let id = card["id"].as_str().unwrap().to_owned();
        let path = format!("/api/sessions/{id}/tags");
        let mut rx = st.events.subscribe();

        let (code, body) = req(
            &st,
            Method::PUT,
            &path,
            serde_json::json!({"tags": ["b", "a"]}),
        )
        .await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(body["tags"], serde_json::json!(["b", "a"]));
        match rx.try_recv().unwrap() {
            crate::board::BoardEvent::Tags { tags } => {
                assert_eq!(
                    (tags.session.as_str(), tags.tags),
                    (id.as_str(), vec!["b".to_owned(), "a".to_owned()])
                );
            }
            other => panic!("expected a tags event, got {other:?}"),
        }

        // Added after the card's own, an existing one not repeated; removed by name.
        let (code, body) = req(
            &st,
            Method::PATCH,
            &path,
            serde_json::json!({"add": ["c", "a"], "remove": [" b "]}),
        )
        .await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(body["tags"], serde_json::json!(["a", "c"]));
        let (_, listed) = req(&st, Method::GET, "/api/sessions", serde_json::Value::Null).await;
        let row = listed
            .as_array()
            .unwrap()
            .iter()
            .find(|c| c["id"] == id.as_str())
            .unwrap();
        assert_eq!(row["tags"], serde_json::json!(["a", "c"]));

        let (code, _) = req(
            &st,
            Method::PATCH,
            &path,
            serde_json::json!({"add": ["x\ny"]}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
        let (code, body) = req(
            &st,
            Method::PUT,
            "/api/sessions/gone/tags",
            serde_json::json!({"tags": ["a"]}),
        )
        .await;
        assert_eq!(code, StatusCode::NOT_FOUND);
        assert_eq!(body["error"], "no such card");
    }

    #[tokio::test]
    async fn a_ui_card_stores_the_model_picked_in_new_card() {
        let st = test_state();
        let (code, body) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "mode": "ui", "model": "claude-opus/4.5"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(
            column(&st, &body["id"], "agent_model").as_deref(),
            Some("claude-opus/4.5")
        );
        let (_, none) = create(&st, serde_json::json!({"cwd": "/tmp", "mode": "ui"})).await;
        assert_eq!(column(&st, &none["id"], "agent_model"), None);
        // The same rule as the page's: these are plain too.
        let longest = "m".repeat(128);
        for good in ["org:model@v2", "a+b_c", &longest] {
            let (code, _) = create(
                &st,
                serde_json::json!({"cwd": "/tmp", "mode": "ui", "model": good}),
            )
            .await;
            assert_eq!(code, StatusCode::OK, "model {good:?}");
        }
    }

    #[tokio::test]
    async fn a_model_that_is_not_a_plain_id_is_refused() {
        let st = test_state();
        let long = "m".repeat(129);
        for bad in [
            "a b",
            "x;rm -rf ~",
            "$(id)",
            "",
            &long,
            "--yolo",
            "-m",
            ".x",
        ] {
            let (code, _) = create(
                &st,
                serde_json::json!({"cwd": "/tmp", "mode": "ui", "model": bad}),
            )
            .await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "model {bad:?}");
        }
    }

    fn fake_acp() -> String {
        let (cmd, args) = crate::chat::acp::fake_agent();
        format!("{cmd} {}", args.join(" "))
    }

    fn current_model(st: &AppState, id: &str) -> Option<String> {
        st.chats
            .config(id)?
            .into_iter()
            .find(|c| c.role == Some(crate::chat::models::Role::Model))
            .map(|c| c.current)
    }

    #[tokio::test]
    async fn a_ui_card_s_agent_starts_on_the_model_picked_in_new_card() {
        let st = test_state();
        let (_, body) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "mode": "ui", "model": "smart"}),
        )
        .await;
        let id = body["id"].as_str().unwrap();
        st.chats
            .start(id, &fake_acp(), std::path::Path::new("/tmp"), None)
            .await
            .unwrap();
        assert_eq!(current_model(&st, id).as_deref(), Some("smart"));
        // Applied once: a later start opens on the agent's default, like any chat.
        assert_eq!(column(&st, &body["id"], "agent_model"), None);
        st.chats.forget(id);
        st.chats
            .start(id, &fake_acp(), std::path::Path::new("/tmp"), None)
            .await
            .unwrap();
        assert_eq!(current_model(&st, id).as_deref(), Some("fast"));
        st.chats.forget(id);
    }

    #[tokio::test]
    async fn a_picked_model_the_agent_no_longer_offers_leaves_its_default() {
        let st = test_state();
        let (_, body) = create(
            &st,
            serde_json::json!({"cwd": "/tmp", "mode": "ui", "model": "retired"}),
        )
        .await;
        let id = body["id"].as_str().unwrap();
        st.chats
            .start(id, &fake_acp(), std::path::Path::new("/tmp"), None)
            .await
            .unwrap();
        assert_eq!(current_model(&st, id).as_deref(), Some("fast"));
        assert_eq!(
            column(&st, &body["id"], "agent_model"),
            None,
            "nothing left to apply"
        );
        st.chats.forget(id);
    }

    #[tokio::test]
    async fn create_session_rejects_unknown_mode() {
        let st = test_state();
        let (code, _) = create(&st, serde_json::json!({"cwd": "/tmp", "mode": "bogus"})).await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
    }

    #[tokio::test]
    async fn a_side_terminal_belongs_to_its_card_and_takes_the_lowest_free_name() {
        let st = test_state();
        let (_, card) = create(&st, serde_json::json!({"cwd": "/tmp"})).await;
        let parent = card["id"].as_str().unwrap();
        let (code, side) = create(&st, serde_json::json!({"parent": parent})).await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(side["parent"], parent);
        assert_eq!(side["name"], "Terminal 1");
        assert_eq!(side["cwd"], "/tmp");
        let (_, second) = create(&st, serde_json::json!({"parent": parent})).await;
        assert_eq!(second["name"], "Terminal 2");
        let _ = close(&st, second["id"].as_str().unwrap());
        let (_, again) = create(&st, serde_json::json!({"parent": parent})).await;
        assert_eq!(again["name"], "Terminal 2");
        let _ = close(&st, side["id"].as_str().unwrap());
        let (_, reused) = create(&st, serde_json::json!({"parent": parent})).await;
        assert_eq!(reused["name"], "Terminal 1");
    }

    #[tokio::test]
    async fn a_side_terminal_is_refused_without_a_card_or_with_an_agent() {
        let st = test_state();
        let (missing, _) = create(&st, serde_json::json!({"parent": "nope"})).await;
        assert_eq!(missing, StatusCode::BAD_REQUEST);
        let (_, card) = create(&st, serde_json::json!({})).await;
        let parent = card["id"].as_str().unwrap();
        let (_, side) = create(&st, serde_json::json!({"parent": parent})).await;
        let (nested, _) = create(&st, serde_json::json!({"parent": side["id"]})).await;
        assert_eq!(nested, StatusCode::BAD_REQUEST);
        for extra in [
            serde_json::json!({"parent": parent, "prompt": "go"}),
            serde_json::json!({"parent": parent, "command": "true"}),
            serde_json::json!({"parent": parent, "resume": "agent --resume={session}"}),
        ] {
            let (code, _) = create(&st, extra).await;
            assert_eq!(code, StatusCode::BAD_REQUEST);
        }
    }

    #[tokio::test]
    async fn the_session_list_carries_parent_and_counts_count_cards() {
        let st = test_state();
        let (_, card) = create(&st, serde_json::json!({})).await;
        let (_, side) = create(&st, serde_json::json!({"parent": card["id"]})).await;
        let list = list_sessions(State(st.clone()), Query(ListQuery { scope: None }))
            .await
            .unwrap()
            .0;
        let side_row = list.iter().find(|s| s.id == side["id"]).unwrap();
        assert_eq!(
            side_row.parent.as_deref(),
            Some(card["id"].as_str().unwrap())
        );
        assert_eq!(
            list.iter().find(|s| s.id == card["id"]).unwrap().parent,
            None
        );
        assert_eq!(counts(&st).unwrap().1, 1);
    }

    #[tokio::test]
    async fn status_and_prompt_refuse_a_side_terminal() {
        let st = test_state();
        let (_, card) = create(&st, serde_json::json!({})).await;
        let (_, side) = create(&st, serde_json::json!({"parent": card["id"]})).await;
        let id = side["id"].as_str().unwrap();
        let (status, _) = req(
            &st,
            Method::PATCH,
            &format!("/api/sessions/{id}/status"),
            serde_json::json!({"status": "in_progress"}),
        )
        .await;
        assert_eq!(status, StatusCode::CONFLICT);
        let (prompt, _) = req(
            &st,
            Method::PATCH,
            &format!("/api/sessions/{id}/prompt"),
            serde_json::json!({"prompt": "go"}),
        )
        .await;
        assert_eq!(prompt, StatusCode::CONFLICT);
    }

    #[test]
    fn closing_a_card_closes_its_side_terminals_and_a_side_exit_leaves_the_card() {
        let st = test_state();
        let card = insert_session(&st.db.lock().unwrap(), Some("/tmp")).unwrap();
        let side = store::insert_card(
            &st.db.lock().unwrap(),
            &store::NewCard {
                parent: Some(&card.id),
                cwd: Some("/tmp"),
                ..Default::default()
            },
        )
        .unwrap();
        forget_exited(&st, &card.id);
        assert!(!exists(&st, &card.id));
        assert!(!exists(&st, &side.id));

        let card = insert_session(&st.db.lock().unwrap(), None).unwrap();
        let side = store::insert_card(
            &st.db.lock().unwrap(),
            &store::NewCard {
                parent: Some(&card.id),
                ..Default::default()
            },
        )
        .unwrap();
        forget_exited(&st, &side.id);
        assert!(exists(&st, &card.id));
        assert!(!exists(&st, &side.id));

        let card = insert_session(&st.db.lock().unwrap(), None).unwrap();
        let side = store::insert_card(
            &st.db.lock().unwrap(),
            &store::NewCard {
                parent: Some(&card.id),
                ..Default::default()
            },
        )
        .unwrap();
        let Json(body) = close(&st, &card.id).expect("close ok");
        assert!(body["cleanup_note"].is_null(), "{body}");
        assert!(!exists(&st, &card.id));
        assert!(!exists(&st, &side.id));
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
        std::fs::write(dir.join("f.txt"), "hi\n").unwrap();
        git(&["add", "."]);
        git(&["commit", "-qm", "init"]);
        dir
    }

    fn insert_worktree_card(st: &AppState, repo: &std::path::Path) -> (String, std::path::PathBuf) {
        let db = st.db.lock().unwrap();
        let card = store::insert_card(
            &db,
            &store::NewCard {
                cwd: Some(&repo.to_string_lossy()),
                prompt: Some("wt"),
                ..Default::default()
            },
        )
        .unwrap();
        let branch = format!("tabsh/{}", card.id);
        let wt = crate::git::ops::worktrees_dir(&st.db_path).join(&card.id);
        crate::git::ops::create_worktree(repo, &wt, &branch, "main").unwrap();
        db.execute(
            "UPDATE sessions SET cwd=?1, repo_root=?2, worktree_path=?3, branch=?4 WHERE id=?5",
            params![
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

    #[test]
    fn delete_removes_a_clean_worktree_and_keeps_the_branch() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let (id, wt) = insert_worktree_card(&st, &repo);
        let branch = format!("tabsh/{id}");
        let Json(body) = close(&st, &id).unwrap();
        assert!(body["cleanup_note"].is_null(), "{body}");
        assert!(!wt.exists(), "clean worktree removed");
        assert!(!exists(&st, &id));
        let listed = std::process::Command::new("git")
            .args(["-C", repo.to_str().unwrap(), "branch", "--list", &branch])
            .output()
            .unwrap();
        assert!(
            String::from_utf8_lossy(&listed.stdout).contains(&branch),
            "branch kept"
        );
    }

    #[test]
    fn delete_keeps_a_dirty_worktree_and_returns_the_reason() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let (id, wt) = insert_worktree_card(&st, &repo);
        std::fs::write(wt.join("dirty.txt"), "x\n").unwrap();
        let Json(body) = close(&st, &id).unwrap();
        assert_eq!(body["cleanup_note"], "kept: local changes");
        assert!(wt.exists(), "dirty worktree kept");
        assert!(!exists(&st, &id));
    }

    #[test]
    fn cleanup_keeps_when_session_still_active_under_the_turn() {
        // Delete path under the starting turn: a killer that does not reap
        // leaves the reader hung; stop times out, reports active, keeps the tree.
        #[derive(Debug)]
        struct NoKill;
        impl ChildKiller for NoKill {
            fn kill(&mut self) -> std::io::Result<()> {
                Ok(())
            }
            fn clone_killer(&self) -> Box<dyn ChildKiller + Send + Sync> {
                Box::new(NoKill)
            }
        }
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let (id, wt) = insert_worktree_card(&st, &repo);
        let session = pty::get_or_spawn(&st, &id).unwrap().unwrap();
        let real_killer = std::mem::replace(&mut *session.killer.lock().unwrap(), Box::new(NoKill));
        let Json(body) = close(&st, &id).unwrap();
        assert_eq!(body["cleanup_note"], "kept: session active");
        assert!(wt.exists(), "hung stop must not remove the worktree");
        assert!(exists(&st, &id), "row kept while session still active");
        // Teardown: restore the real killer so the reader can exit.
        *session.killer.lock().unwrap() = real_killer;
        let _ = session.killer.lock().unwrap().kill();
        st.defer_delete.lock().unwrap().remove(&id);
        let deadline = std::time::Instant::now() + Duration::from_secs(2);
        while st.live.lock().unwrap().contains_key(&id) && std::time::Instant::now() < deadline {
            std::thread::sleep(Duration::from_millis(10));
        }
        st.live.lock().unwrap().remove(&id);
        let _ = store::delete_card(&st.db.lock().unwrap(), &id);
    }

    #[test]
    fn not_tabsh_managed_worktree_is_kept_with_reason() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let elsewhere = crate::test_support::scratch().join("foreign-wt");
        crate::git::ops::create_worktree(&repo, &elsewhere, "tabsh/foreign", "main").unwrap();
        let id = {
            let db = st.db.lock().unwrap();
            let card = store::insert_card(
                &db,
                &store::NewCard {
                    cwd: Some(&elsewhere.to_string_lossy()),
                    ..Default::default()
                },
            )
            .unwrap();
            db.execute(
                "UPDATE sessions SET cwd=?1, repo_root=?2, worktree_path=?3, branch=?4 WHERE id=?5",
                params![
                    elsewhere.to_string_lossy(),
                    repo.to_string_lossy(),
                    elsewhere.to_string_lossy(),
                    "tabsh/foreign",
                    card.id
                ],
            )
            .unwrap();
            card.id
        };
        let Json(body) = close(&st, &id).unwrap();
        assert_eq!(body["cleanup_note"], "kept: not tabsh-managed");
        assert!(elsewhere.exists(), "foreign worktree must stay");
    }

    #[test]
    fn ensure_reports_a_missing_branch_and_does_not_spawn() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let (id, wt) = insert_worktree_card(&st, &repo);
        crate::git::ops::remove_worktree(&repo, &wt).unwrap();
        let branch = format!("tabsh/{id}");
        assert!(
            std::process::Command::new("git")
                .args(["-C", repo.to_str().unwrap(), "branch", "-D", &branch])
                .output()
                .unwrap()
                .status
                .success()
        );
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        let err = crate::git::ensure_session_worktree(&st, &info).unwrap_err();
        assert!(err.0.contains("branch missing"), "{err}");
        assert!(!wt.exists());
        let note: Option<String> = st
            .db
            .lock()
            .unwrap()
            .query_row(
                "SELECT cleanup_note FROM sessions WHERE id=?1",
                [&id],
                |r| r.get(0),
            )
            .unwrap();
        assert!(
            note.as_deref().unwrap().contains("branch missing"),
            "{note:?}"
        );
        assert!(pty::get_or_spawn(&st, &id).is_err());
        assert!(!st.live.lock().unwrap().contains_key(&id));
    }

    #[test]
    fn delete_stops_a_live_shell_before_removing_a_clean_worktree() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let (id, wt) = insert_worktree_card(&st, &repo);
        pty::get_or_spawn(&st, &id).unwrap().unwrap();
        assert!(st.live.lock().unwrap().contains_key(&id));
        let Json(body) = close(&st, &id).unwrap();
        assert!(body["cleanup_note"].is_null(), "{body}");
        assert!(!st.live.lock().unwrap().contains_key(&id), "shell stopped");
        assert!(!wt.exists(), "removed only after stop");
        assert!(!exists(&st, &id));
    }

    #[test]
    fn ensure_worktree_reports_a_moved_repo_and_does_not_spawn() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let (id, wt) = insert_worktree_card(&st, &repo);
        // Clean remove as archive would, then move the repo away.
        crate::git::ops::remove_worktree(&repo, &wt).unwrap();
        let gone = dir.join("moved-away");
        std::fs::rename(&repo, &gone).unwrap();
        let info = store::info(&st.db.lock().unwrap(), &id).unwrap().unwrap();
        let err = crate::git::ensure_session_worktree(&st, &info).unwrap_err();
        assert!(err.0.contains("repo missing"), "{err}");
        assert!(!wt.exists(), "must not spawn elsewhere");
        let note: Option<String> = st
            .db
            .lock()
            .unwrap()
            .query_row(
                "SELECT cleanup_note FROM sessions WHERE id=?1",
                [&id],
                |r| r.get(0),
            )
            .unwrap();
        assert!(
            note.as_deref().unwrap().contains("repo missing"),
            "{note:?}"
        );
        // get_or_spawn must refuse rather than start in a wrong directory.
        let spawned = pty::get_or_spawn(&st, &id);
        assert!(spawned.is_err(), "no shell when repo is missing");
        assert!(!st.live.lock().unwrap().contains_key(&id));
    }

    #[tokio::test]
    async fn ui_launch_ensure_refuses_missing_repo_without_starting_chat() {
        let dir = crate::test_support::scratch();
        let st = crate::test_support::test_state_at(dir.join("state.db").to_str().unwrap());
        let repo = make_repo();
        let (id, wt) = insert_worktree_card(&st, &repo);
        let (cmd, args) = crate::chat::acp::fake_agent();
        let acp = format!("{cmd} {}", args.join(" "));
        st.db
            .lock()
            .unwrap()
            .execute(
                "UPDATE sessions SET mode='ui', acp_command=?1 WHERE id=?2",
                params![acp, id],
            )
            .unwrap();
        crate::git::ops::remove_worktree(&repo, &wt).unwrap();
        let gone = dir.join("moved-away");
        std::fs::rename(&repo, &gone).unwrap();
        crate::chat::manager::launch_ui(&st, &id);
        // launch_ui is fire-and-forget; wait for ensure to write the note.
        let deadline = std::time::Instant::now() + Duration::from_secs(5);
        let mut note: Option<String> = None;
        while std::time::Instant::now() < deadline {
            note = st
                .db
                .lock()
                .unwrap()
                .query_row(
                    "SELECT cleanup_note FROM sessions WHERE id=?1",
                    [&id],
                    |r| r.get(0),
                )
                .ok();
            if note.as_ref().is_some_and(|n| n.contains("repo missing")) {
                break;
            }
            tokio::time::sleep(Duration::from_millis(20)).await;
        }
        assert!(
            note.as_deref().unwrap_or("").contains("repo missing"),
            "{note:?}"
        );
        assert!(!st.chats.is_live_or_starting(&id), "chat must not start");
        assert!(!wt.exists());
    }
}
