//! Chat HTTP routes: history, SSE stream, message, stop, approve.
//!
//! All routes sit behind the daemon guard (merged only in
//! `state::router()` and listed in `every_route_is_guarded`). The browser
//! never speaks ACP; it renders the `UiChunk`s these routes serve.

// Axum `Response` as `Err` is large; handlers stay `Result<T, Response>` for
// early returns with JSON bodies from `chat_error`.
#![allow(clippy::result_large_err)]

use std::{collections::VecDeque, convert::Infallible, path::PathBuf};

use axum::{
    Json, Router,
    extract::{Path, State},
    http::StatusCode,
    response::{IntoResponse, Response, Sse, sse::Event},
    routing::{get, post},
};
use rusqlite::{OptionalExtension, params};
use serde::{Deserialize, Serialize};

use super::{
    manager::{ChatError, ChunkAtError},
    normalize::{UiChunk, elide_output},
};
use crate::AppState;

pub(crate) fn routes() -> Router<AppState> {
    Router::new()
        .route("/api/sessions/{id}/chat", get(history))
        .route("/api/sessions/{id}/chat/stream", get(stream))
        .route("/api/sessions/{id}/chat/output", get(output))
        .route("/api/sessions/{id}/chat/message", post(message))
        .route("/api/sessions/{id}/chat/stop", post(stop))
        .route("/api/sessions/{id}/chat/approve", post(approve))
        .route("/api/sessions/{id}/chat/models", get(models))
        .route("/api/sessions/{id}/chat/model", post(set_model))
        .route(
            "/api/sessions/{id}/chat/config",
            get(config).post(set_config),
        )
        .route("/api/sessions/{id}/chat/modes", get(modes))
        .route("/api/sessions/{id}/chat/mode", post(set_mode))
        .route(
            "/api/sessions/{id}/chat/approvals",
            get(approvals).post(set_approvals),
        )
        .route("/api/sessions/{id}/chat/start", post(start))
}

/// What the chat handlers need of a card row.
struct CardRow {
    mode: String,
    acp_command: Option<String>,
    cwd: Option<String>,
    status: String,
}

fn card_row(st: &AppState, id: &str) -> Option<CardRow> {
    st.db
        .lock()
        .unwrap()
        .query_row(
            "SELECT mode, acp_command, cwd, status FROM sessions WHERE id = ?1",
            params![id],
            |r| {
                Ok(CardRow {
                    mode: r.get(0)?,
                    acp_command: r.get(1)?,
                    cwd: r.get(2)?,
                    status: r.get(3)?,
                })
            },
        )
        .optional()
        .ok()
        .flatten()
}

/// A message may continue a live chat in any column. The first start waits
/// for In progress, or a column the card reached after that (a dead agent
/// on Needs input must be able to start again).
fn may_start_chat(status: &str) -> bool {
    matches!(
        status,
        "in_progress" | "needs_input" | "completed" | "archived"
    )
}

fn chat_error(err: ChatError) -> Response {
    match err {
        ChatError::Invalid(e) => (
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({"message": e})),
        )
            .into_response(),
        // 409 keeps its status and an empty body. The page's own copy
        // ("This card already has a terminal running.") is the message.
        ChatError::NotLive | ChatError::Conflict(_) => StatusCode::CONFLICT.into_response(),
        // A turn is open: 409 with the reason, which the page can show.
        ChatError::TurnOpen(e) => (
            StatusCode::CONFLICT,
            Json(serde_json::json!({"message": e})),
        )
            .into_response(),
        ChatError::Failed(e) => {
            eprintln!("chat error: {e}");
            (
                StatusCode::BAD_GATEWAY,
                Json(serde_json::json!({"message": e})),
            )
                .into_response()
        }
    }
}

#[derive(Serialize)]
struct History {
    messages: Vec<UiChunk>,
}

async fn history(
    State(st): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<History>, StatusCode> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND);
    }
    Ok(Json(History {
        messages: st.chats.history(&id),
    }))
}

#[derive(Deserialize)]
struct StreamQuery {
    resume: Option<String>,
}

/// `resume=<epoch>:<n>`, as the terminal socket's. Anything else (no colon,
/// a negative or non-numeric `n`) is no cursor, so the stream resets.
fn resume_param(v: &str) -> Option<(&str, u64)> {
    let (epoch, n) = v.rsplit_once(':')?;
    Some((epoch, n.parse().ok()?))
}

/// How often a stream with no live agent looks for one, or for a
/// transcript that grew.
const IDLE_TICK: std::time::Duration = std::time::Duration::from_millis(100);

struct StreamState {
    st: AppState,
    id: String,
    /// The epoch of every id this stream sends.
    epoch: String,
    /// A `reset` frame owed before `replay`, with the history length.
    reset: Option<usize>,
    replay: VecDeque<UiChunk>,
    rx: Option<tokio::sync::broadcast::Receiver<UiChunk>>,
    /// The history position of the last chunk sent: the next chunk's id is
    /// `<epoch>:<sent + 1>`, and a resubscribe resumes from here.
    sent: u64,
    /// This connection started with a full replay. Only such a connection
    /// carries the launch failure, so a resume never repeats it.
    began_with_reset: bool,
    /// A start failure already written on this connection. It is not a
    /// history chunk: it has no id and does not count toward `sent`.
    told: Option<String>,
    /// The transcript file's size when this stream last subscribed, while
    /// no agent was live: the idle tick reads the file only once it changes.
    size: Option<u64>,
}

impl StreamState {
    /// Takes up a subscription: a reset starts the positions over.
    fn take(&mut self, sub: crate::chat::manager::Subscription) {
        if sub.reset {
            self.reset = Some(sub.replay.len());
        }
        self.epoch = sub.epoch;
        self.sent = sub.from;
        self.replay = sub.replay.into();
        self.rx = sub.rx;
    }

    /// Subscribes again from what this stream has sent.
    fn resubscribe(&mut self) {
        let sub = self
            .st
            .chats
            .subscribe(&self.id, Some((self.epoch.as_str(), self.sent)));
        self.take(sub);
    }

    fn transcript_size(&self) -> Option<u64> {
        std::fs::metadata(self.st.chats.transcript_path(&self.id))
            .ok()
            .map(|m| m.len())
    }

    /// The event for the next chunk. A replayed chunk's big tool output is a
    /// stand-in naming its own id (see `elide_output`); one read live from
    /// the broadcast goes out whole, so an open row of a running tool keeps
    /// updating with no fetch.
    fn chunk(&mut self, chunk: UiChunk, replayed: bool) -> Event {
        self.sent += 1;
        let id = format!("{}:{}", self.epoch, self.sent);
        let chunk = if replayed {
            elide_output(chunk, &id)
        } else {
            chunk
        };
        let data = serde_json::to_string(&chunk).unwrap_or_default();
        Event::default().id(id).data(data)
    }
}

/// Lagged receivers seen per card (tests only).
#[cfg(test)]
static LAGS: std::sync::Mutex<Option<std::collections::HashMap<String, usize>>> =
    std::sync::Mutex::new(None);

#[cfg(test)]
fn note_lag(id: &str) {
    let mut lags = LAGS.lock().unwrap_or_else(|e| e.into_inner());
    *lags
        .get_or_insert_with(Default::default)
        .entry(id.to_string())
        .or_default() += 1;
}

#[cfg(test)]
fn lag_count(id: &str) -> usize {
    LAGS.lock()
        .unwrap_or_else(|e| e.into_inner())
        .as_ref()
        .and_then(|lags| lags.get(id).copied())
        .unwrap_or(0)
}

/// `GET …/chat/stream[?resume=<epoch>:<n>]`: the history after the cursor,
/// or `event: reset` (`{"n": <history length>}`) and all of it, then live
/// chunks. Every history chunk carries the id `<epoch>:<n>`, n counting
/// from 1, which a client sends back as its cursor.
async fn stream(
    State(st): State<AppState>,
    Path(id): Path<String>,
    axum::extract::Query(query): axum::extract::Query<StreamQuery>,
) -> Result<Sse<impl futures_util::Stream<Item = Result<Event, Infallible>>>, StatusCode> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND);
    }
    Ok(Sse::new(chat_stream(st, id, query.resume.as_deref()))
        .keep_alive(axum::response::sse::KeepAlive::default()))
}

fn chat_stream(
    st: AppState,
    id: String,
    resume: Option<&str>,
) -> impl futures_util::Stream<Item = Result<Event, Infallible>> + use<> {
    let mut state = StreamState {
        st,
        id,
        epoch: String::new(),
        reset: None,
        replay: VecDeque::new(),
        rx: None,
        sent: 0,
        began_with_reset: false,
        told: None,
        size: None,
    };
    // Before the load, so a write landing after it shows as a change.
    state.size = state.transcript_size();
    let sub = state
        .st
        .chats
        .subscribe(&state.id, resume.and_then(resume_param));
    state.began_with_reset = sub.reset;
    state.take(sub);
    futures_util::stream::unfold(state, |mut state| async {
        loop {
            if let Some(n) = state.reset.take() {
                let data = serde_json::json!({ "n": n }).to_string();
                return Some((Ok(Event::default().event("reset").data(data)), state));
            }
            if let Some(chunk) = state.replay.pop_front() {
                let event = state.chunk(chunk, true);
                return Some((Ok(event), state));
            }
            // A launch that never became a live chat has no broadcast.
            // Hand the failure string over once, after the full replay.
            if state.rx.is_none()
                && state.began_with_reset
                && let Some(message) = state.st.chats.failure(&state.id)
                && state.told.as_deref() != Some(message.as_str())
            {
                state.told = Some(message.clone());
                let data = serde_json::json!({"type": "error", "message": message}).to_string();
                return Some((Ok(Event::default().data(data)), state));
            }
            match &mut state.rx {
                Some(rx) => match rx.recv().await {
                    Ok(chunk) => {
                        let event = state.chunk(chunk, false);
                        return Some((Ok(event), state));
                    }
                    // More than the channel holds went by: take them from
                    // the history instead, after what was sent.
                    Err(tokio::sync::broadcast::error::RecvError::Lagged(_)) => {
                        #[cfg(test)]
                        note_lag(&state.id);
                        state.resubscribe();
                    }
                    Err(tokio::sync::broadcast::error::RecvError::Closed) => return None,
                },
                // No chat is live: look for one in memory, and for chunks
                // written while none was seen (an agent that started and
                // exited between ticks) by the file's size. Only then read.
                None => {
                    tokio::time::sleep(IDLE_TICK).await;
                    if !state.st.chats.is_live(&state.id) {
                        let size = state.transcript_size();
                        if size == state.size {
                            continue;
                        }
                        state.size = size;
                    }
                    state.resubscribe();
                }
            }
        }
    })
}

#[derive(Deserialize)]
struct OutputQuery {
    at: String,
}

/// `GET …/chat/output?at=<epoch>:<n>`: the `content` and `rawOutput` of the
/// tool chunk at history position `n`, whole, as recorded. The page asks for
/// it when the user opens a row whose replay held a stand-in. A read only:
/// the file read runs off the async workers and never writes.
async fn output(
    State(st): State<AppState>,
    Path(id): Path<String>,
    axum::extract::Query(query): axum::extract::Query<OutputQuery>,
) -> Response {
    if card_row(&st, &id).is_none() {
        return StatusCode::NOT_FOUND.into_response();
    }
    let Some((epoch, n)) = resume_param(&query.at) else {
        return StatusCode::BAD_REQUEST.into_response();
    };
    let (epoch, chats) = (epoch.to_string(), st.chats.clone());
    let chunk = match tokio::task::spawn_blocking(move || chats.chunk_at(&id, &epoch, n)).await {
        Ok(Ok(chunk)) => chunk,
        Ok(Err(ChunkAtError::Stale)) => return StatusCode::GONE.into_response(),
        Ok(Err(ChunkAtError::Missing)) => return StatusCode::NOT_FOUND.into_response(),
        Err(e) => {
            eprintln!("chat output read failed: {e}");
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        }
    };
    let (UiChunk::ToolCall { tool_call, .. } | UiChunk::ToolCallUpdate { tool_call, .. }) = chunk
    else {
        return StatusCode::NOT_FOUND.into_response();
    };
    // The output can hold secrets: keep it out of the browser's disk cache.
    let mut out = serde_json::Map::new();
    for key in ["content", "rawOutput"] {
        if let Some(value) = tool_call.get(key) {
            out.insert(key.to_string(), value.clone());
        }
    }
    ([(axum::http::header::CACHE_CONTROL, "no-store")], Json(out)).into_response()
}

#[derive(Deserialize)]
struct Message {
    text: String,
}

/// Bring up the ACP agent with no prompt so the composer can read models
/// and modes. 204 when already live or starting; 202 after a fresh handshake.
async fn start(State(st): State<AppState>, Path(id): Path<String>) -> Result<StatusCode, Response> {
    let Some(card) = card_row(&st, &id) else {
        return Err(StatusCode::NOT_FOUND.into_response());
    };
    if st.chats.is_live_or_starting(&id) {
        return Ok(StatusCode::NO_CONTENT);
    }
    // An archived card's agent wakes on a real message, never just to fill
    // the composer's pickers.
    if card.status == "archived" {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({"message": "Send a message to wake this archived card's agent."})),
        )
            .into_response());
    }
    ensure_ui_agent(&st, &card, &id).await?;
    Ok(StatusCode::ACCEPTED)
}

async fn message(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<Message>,
) -> Result<StatusCode, Response> {
    let Some(card) = card_row(&st, &id) else {
        return Err(StatusCode::NOT_FOUND.into_response());
    };
    if body.text.trim().is_empty() {
        return Err(StatusCode::BAD_REQUEST.into_response());
    }
    if st.chats.is_live(&id) {
        st.chats
            .send_message(&id, &body.text)
            .await
            .map_err(chat_error)?;
        return Ok(StatusCode::ACCEPTED);
    }
    ensure_ui_agent(&st, &card, &id).await?;
    // This call was parked on Starting. Clearing the stop latch here would
    // let the launch prompt proceed after a stop during the handshake.
    st.chats
        .send_keeping_stop(&id, &body.text)
        .await
        .map_err(chat_error)?;
    Ok(StatusCode::ACCEPTED)
}

/// Shared guards + handshake for the first ACP process on a UI card.
async fn ensure_ui_agent(st: &AppState, card: &CardRow, id: &str) -> Result<(), Response> {
    // One active agent surface per card: a live agent PTY refuses chat.
    if st.live.lock().unwrap().contains_key(id) {
        return Err(StatusCode::CONFLICT.into_response());
    }
    if card.mode != "ui" {
        return Err(StatusCode::CONFLICT.into_response());
    }
    if !may_start_chat(&card.status) {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(serde_json::json!({
                "message": "Move this card to In progress to start the agent."
            })),
        )
            .into_response());
    }
    let Some(acp) = card
        .acp_command
        .as_ref()
        .filter(|c| !c.trim().is_empty())
        .cloned()
    else {
        return Err(StatusCode::BAD_REQUEST.into_response());
    };
    let cwd = card
        .cwd
        .as_ref()
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);
    st.chats
        .start(id, &acp, &cwd, None)
        .await
        .map_err(chat_error)?;
    Ok(())
}

async fn stop(State(st): State<AppState>, Path(id): Path<String>) -> Result<StatusCode, Response> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND.into_response());
    }
    // Including a chat that is still handshaking: the latch is what keeps
    // its first prompt from being sent once the agent is up.
    st.chats.cancel(&id).await.map_err(chat_error)?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
struct Approve {
    #[serde(rename = "requestId", alias = "request_id")]
    request_id: String,
    allow: bool,
    /// The agent's option the user picked. `allow` still says which way it
    /// went, for the transcript and for an id the agent did not offer.
    #[serde(default, rename = "optionId", alias = "option_id")]
    option_id: Option<String>,
}

/// Answers the pending `session/request_permission`. An unknown id still
/// acknowledges, matching a click that arrived after the agent moved on.
/// Always records the decision in the transcript (even when not live).
async fn approve(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<Approve>,
) -> Result<StatusCode, Response> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND.into_response());
    }
    st.chats
        .answer(&id, &body.request_id, body.allow, body.option_id.as_deref())
        .await
        .map_err(chat_error)?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Serialize)]
struct SelectBody {
    current: Option<String>,
    options: Vec<super::models::ModelChoice>,
}

/// Models the live ACP session advertises. Empty when the chat is not
/// live or the agent has no model `configOptions`.
async fn models(
    State(st): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<SelectBody>, StatusCode> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND);
    }
    let Some(cfg) = st.chats.models(&id) else {
        return Ok(Json(SelectBody {
            current: None,
            options: Vec::new(),
        }));
    };
    Ok(Json(SelectBody {
        current: Some(cfg.current),
        options: cfg.options,
    }))
}

#[derive(Serialize)]
struct ConfigBody {
    options: Vec<super::models::SelectConfig>,
}

/// Every select option the live agent advertises, in its order, each with
/// its role. Empty when the chat is not live.
async fn config(
    State(st): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<ConfigBody>, StatusCode> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND);
    }
    Ok(Json(ConfigBody {
        options: st.chats.config(&id).unwrap_or_default(),
    }))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SetConfig {
    config_id: String,
    value: String,
}

/// Sets one advertised option through ACP `session/set_config_option`.
/// 409 when a turn is open; 400 when the option or its value is not one
/// the agent advertised, so a client string never reaches the agent.
async fn set_config(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<SetConfig>,
) -> Result<Json<ConfigBody>, Response> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND.into_response());
    }
    let options = st
        .chats
        .set_config(&id, &body.config_id, &body.value)
        .await
        .map_err(chat_error)?;
    Ok(Json(ConfigBody { options }))
}

#[derive(Deserialize)]
struct SetModel {
    id: String,
}

/// Selects a model via ACP `session/set_config_option`. 409 when a turn
/// is open; 400 when the id is unknown or the agent has no model option.
async fn set_model(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<SetModel>,
) -> Result<Json<SelectBody>, Response> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND.into_response());
    }
    let cfg = st
        .chats
        .set_model(&id, &body.id)
        .await
        .map_err(chat_error)?;
    Ok(Json(SelectBody {
        current: Some(cfg.current),
        options: cfg.options,
    }))
}

/// Session modes the live ACP session advertises. Empty when the chat is
/// not live or the agent has no mode `configOptions`.
async fn modes(
    State(st): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<SelectBody>, StatusCode> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND);
    }
    let Some(cfg) = st.chats.modes(&id) else {
        return Ok(Json(SelectBody {
            current: None,
            options: Vec::new(),
        }));
    };
    Ok(Json(SelectBody {
        current: Some(cfg.current),
        options: cfg.options,
    }))
}

#[derive(Deserialize)]
struct SetMode {
    id: String,
}

/// Selects a session mode (how the agent asks permission) via ACP
/// `session/set_config_option`. 409 when a turn is open; 400 when the id
/// is unknown or the agent has no mode option.
async fn set_mode(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<SetMode>,
) -> Result<Json<SelectBody>, Response> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND.into_response());
    }
    let cfg = st.chats.set_mode(&id, &body.id).await.map_err(chat_error)?;
    Ok(Json(SelectBody {
        current: Some(cfg.current),
        options: cfg.options,
    }))
}

#[derive(Serialize, Deserialize)]
struct ApprovalsBody {
    auto: bool,
}

/// Whether this card auto-approves the agent's permission requests.
async fn approvals(
    State(st): State<AppState>,
    Path(id): Path<String>,
) -> Result<Json<ApprovalsBody>, StatusCode> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND);
    }
    Ok(Json(ApprovalsBody {
        auto: st.chats.approvals(&id),
    }))
}

/// Ask (false) or allow every permission request (true). Works before the
/// agent starts; a new agent process starts at Ask.
async fn set_approvals(
    State(st): State<AppState>,
    Path(id): Path<String>,
    Json(body): Json<ApprovalsBody>,
) -> Result<Json<ApprovalsBody>, StatusCode> {
    if card_row(&st, &id).is_none() {
        return Err(StatusCode::NOT_FOUND);
    }
    st.chats.set_approvals(&id, body.auto);
    Ok(Json(ApprovalsBody { auto: body.auto }))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::test_support::test_state;
    use axum::http::{Method, Request};
    use tower::ServiceExt;

    fn fake_acp_command() -> String {
        let (cmd, args) = crate::chat::acp::fake_agent();
        format!("{cmd} {}", args.join(" "))
    }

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
            .header("Authorization", format!("Bearer {}", st.token))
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

    async fn create_ui_card(st: &AppState, prompt: &str) -> String {
        create_ui_card_with(st, prompt, &fake_acp_command()).await
    }

    /// The fake agent started with `--profile <profile>`.
    async fn create_profile_card(st: &AppState, profile: &str) -> String {
        create_ui_card_with(
            st,
            "",
            &format!("{} --profile {profile}", fake_acp_command()),
        )
        .await
    }

    async fn create_ui_card_with(st: &AppState, prompt: &str, acp_command: &str) -> String {
        let (code, body) = req(
            st,
            Method::POST,
            "/api/sessions",
            serde_json::json!({
                "cwd": "/tmp", "mode": "ui", "prompt": prompt,
                "acp_command": acp_command,
            }),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "create: {body}");
        assert_eq!(body["mode"], "ui");
        body["id"].as_str().unwrap().to_string()
    }

    async fn move_in_progress(st: &AppState, id: &str) {
        let (code, body) = req(
            st,
            Method::PATCH,
            &format!("/api/sessions/{id}/status"),
            serde_json::json!({"status": "in_progress", "source": "user"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "status: {body}");
    }

    async fn chat_text(st: &AppState, id: &str) -> String {
        let (code, body) = req(
            st,
            Method::GET,
            &format!("/api/sessions/{id}/chat"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "history: {body}");
        body["messages"]
            .as_array()
            .map(|msgs| {
                msgs.iter()
                    .filter_map(|m| m["text"].as_str().map(str::to_string))
                    .collect::<Vec<_>>()
                    .join("")
            })
            .unwrap_or_default()
    }

    async fn wait_for_text(st: &AppState, id: &str, needle: &str) {
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        loop {
            if chat_text(st, id).await.contains(needle) {
                return;
            }
            assert!(
                std::time::Instant::now() < deadline,
                "timed out waiting for {needle:?} in chat of {id}"
            );
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
    }

    async fn wait_live(st: &AppState, id: &str) {
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        while !st.chats.is_live(id) {
            assert!(
                std::time::Instant::now() < deadline,
                "chat never went live for {id}"
            );
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
    }

    #[tokio::test]
    async fn chat_message_round_trip_with_fake_acp() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;

        // acp_command is stored on the session at create, like pending_command.
        let stored: Option<String> = st
            .db
            .lock()
            .unwrap()
            .query_row(
                "SELECT acp_command FROM sessions WHERE id = ?1",
                [&id],
                |r| r.get(0),
            )
            .unwrap();
        assert!(stored.is_some_and(|c| c.contains("python3")));

        let (code, _) = req(
            &st,
            Method::GET,
            "/api/sessions/nope/chat",
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::NOT_FOUND);

        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        // The pending prompt is the first ACP prompt.
        wait_for_text(&st, &id, "fake reply: hi").await;

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "again"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        wait_for_text(&st, &id, "fake reply: again").await;

        // The user message is in the transcript too.
        let (_, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat"),
            serde_json::Value::Null,
        )
        .await;
        assert!(
            body["messages"].as_array().is_some_and(|msgs| msgs
                .iter()
                .any(|m| m["type"] == "user_text" && m["text"] == "again")),
            "messages: {body}"
        );

        // Transcript jsonl at {data_dir}/chats/{session_id}.jsonl.
        let path = st.chats.transcript_path(&id);
        assert!(path.exists(), "transcript missing at {}", path.display());
        let lines = std::fs::read_to_string(&path).unwrap();
        assert!(lines.contains("fake reply: again"), "transcript: {lines}");

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/stop"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/approve"),
            serde_json::json!({"requestId": "1", "allow": true}),
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);

        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_start_makes_models_available_without_a_message() {
        let st = test_state();
        let id = create_ui_card(&st, "").await;
        move_in_progress(&st, &id).await;
        // Launch may race; start is what the composer uses.
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/start"),
            serde_json::Value::Null,
        )
        .await;
        assert!(
            code == StatusCode::ACCEPTED || code == StatusCode::NO_CONTENT,
            "start: {code}"
        );
        wait_live(&st, &id).await;
        let (code, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/models"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["current"], "fast");
        assert!(body["options"].as_array().is_some_and(|a| !a.is_empty()));
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_start_leaves_an_archived_card_asleep_but_a_message_wakes_it() {
        let st = test_state();
        let id = create_ui_card(&st, "").await;
        let (code, body) = req(
            &st,
            Method::PATCH,
            &format!("/api/sessions/{id}/status"),
            serde_json::json!({"status": "archived", "source": "user"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "archive: {body}");

        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/start"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "start on archived");
        assert!(
            body["message"]
                .as_str()
                .is_some_and(|m| m.contains("archived")),
            "{body}"
        );
        assert!(!st.chats.is_live_or_starting(&id));

        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "wake up"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED, "message: {body}");
        wait_for_text(&st, &id, "fake reply: wake up").await;
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_models_list_and_set_via_fake_acp() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        let (code, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/models"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["current"], "fast");
        assert_eq!(body["options"].as_array().map(|a| a.len()), Some(2));

        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/model"),
            serde_json::json!({"id": "smart"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["current"], "smart");

        let (code, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/models"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["current"], "smart");
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_set_model_rejects_unknown_id() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/model"),
            serde_json::json!({"id": "nope"}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_modes_list_and_set_via_fake_acp() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        let (code, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/modes"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["current"], "ask");
        assert_eq!(body["options"].as_array().map(|a| a.len()), Some(2));
        assert_eq!(
            body["options"][0]["description"],
            "Request permission before making changes"
        );

        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/mode"),
            serde_json::json!({"id": "code"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["current"], "code");

        // The reply carries the whole configuration state; the model
        // picker must not lose its list when the mode changes.
        let (code, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/models"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["current"], "fast");
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_set_mode_rejects_unknown_id() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/mode"),
            serde_json::json!({"id": "nope"}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST);
        st.chats.forget(&id);
    }

    /// The agent's own view of its options, by way of its "which config" echo.
    async fn agent_config(st: &AppState, id: &str, echo: &str) {
        let (code, _) = req(
            st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "which config"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        wait_for_text(st, id, echo).await;
    }

    #[tokio::test]
    async fn chat_config_lists_every_select_in_the_agents_order_with_its_role() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        let (code, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/config"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        let options = body["options"].as_array().expect("options");
        let seen: Vec<_> = options
            .iter()
            .map(|o| (o["id"].as_str().unwrap(), o["role"].as_str().unwrap()))
            .collect();
        assert_eq!(
            seen,
            [
                ("mode", "mode"),
                ("model", "model"),
                ("reasoning_effort", "effort"),
                ("fast", "speed"),
                ("ultracode", "ultracode")
            ]
        );
        assert_eq!(options[1]["name"], "Model");
        assert_eq!(options[1]["current"], "fast");
        assert_eq!(options[1]["options"][1]["id"], "smart");
        assert_eq!(options[0]["current"], "ask");
        // The effort option keeps the agent's own id and level names, in its order.
        assert_eq!(options[2]["current"], "medium");
        let levels: Vec<_> = options[2]["options"]
            .as_array()
            .expect("levels")
            .iter()
            .map(|l| l["name"].as_str().unwrap())
            .collect();
        assert_eq!(levels, ["Low", "Medium", "High", "Extra high"]);
        assert_eq!(
            options[0]["options"][0]["description"],
            "Request permission before making changes"
        );
        st.chats.forget(&id);
    }

    /// Sends `text` to the live card and waits for the agent's reply to it.
    async fn say_and_wait(st: &AppState, id: &str, text: &str) {
        let (code, body) = req(
            st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": text}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED, "{body}");
        wait_for_text(st, id, &format!("fake reply: {text}")).await;
    }

    /// `GET …/chat/config`: the mode option's current value and the whole body.
    async fn mode_now(st: &AppState, id: &str) -> (String, serde_json::Value) {
        let (code, body) = req(
            st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/config"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        let mode = body["options"]
            .as_array()
            .and_then(|o| o.iter().find(|o| o["role"] == "mode"))
            .and_then(|o| o["current"].as_str())
            .expect("a mode option")
            .to_string();
        (mode, body)
    }

    /// The `unknown` chunks of the card's history.
    async fn unknown_chunks(st: &AppState, id: &str) -> Vec<serde_json::Value> {
        let (code, body) = req(
            st,
            Method::GET,
            &format!("/api/sessions/{id}/chat"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        body["messages"]
            .as_array()
            .expect("messages")
            .iter()
            .filter(|m| m["type"] == "unknown")
            .cloned()
            .collect()
    }

    // F6.2
    #[tokio::test]
    async fn chat_config_follows_the_agents_own_config_option_update() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;
        let (before, whole) = mode_now(&st, &id).await;
        assert_eq!(before, "ask");

        say_and_wait(&st, &id, "flip mode").await;

        let (after, now) = mode_now(&st, &id).await;
        assert_eq!(after, "code", "{now}");
        // Only the mode moved: the rest of the list is the agent's own, in its order.
        let rest = |v: &serde_json::Value| {
            v["options"]
                .as_array()
                .unwrap()
                .iter()
                .filter(|o| o["role"] != "mode")
                .cloned()
                .collect::<Vec<_>>()
        };
        assert_eq!(rest(&now), rest(&whole));
        st.chats.forget(&id);
    }

    // F6.3
    #[tokio::test]
    async fn chat_config_ignores_a_config_option_update_for_another_session() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;
        let (_, before) = mode_now(&st, &id).await;

        say_and_wait(&st, &id, "subagent flip mode").await;

        // The update did arrive (it is in the transcript), and was not applied.
        let unknown = unknown_chunks(&st, &id).await;
        assert_eq!(unknown.len(), 1, "{unknown:?}");
        assert_eq!(unknown[0]["session_id"], "fake-subagent-1");
        // It said something other than the card's mode, so applying it would show.
        assert_eq!(
            unknown[0]["update"]["configOptions"][0]["currentValue"],
            "code"
        );
        let (mode, now) = mode_now(&st, &id).await;
        assert_eq!(mode, "ask", "{now}");
        assert_eq!(now, before);
        st.chats.forget(&id);
    }

    // F6.5
    #[tokio::test]
    async fn a_config_option_update_is_still_an_unknown_chunk_in_the_transcript() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        say_and_wait(&st, &id, "flip mode").await;

        let unknown = unknown_chunks(&st, &id).await;
        assert_eq!(unknown.len(), 1, "{unknown:?}");
        assert_eq!(unknown[0]["session_id"], "fake-session-1");
        let update = &unknown[0]["update"];
        assert_eq!(update["sessionUpdate"], "config_option_update");
        assert_eq!(
            update["configOptions"][0]["currentValue"], "code",
            "the chunk keeps the agent's payload as it sent it: {update}"
        );
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_config_is_empty_when_not_live_and_404_for_an_unknown_card() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        let (code, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/config"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body, serde_json::json!({"options": []}));

        for method in [Method::GET, Method::POST] {
            let (code, _) = req(
                &st,
                method,
                "/api/sessions/nope/chat/config",
                serde_json::json!({"configId": "model", "value": "smart"}),
            )
            .await;
            assert_eq!(code, StatusCode::NOT_FOUND);
        }

        // A card not live answers a write as the model route does: 409.
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/config"),
            serde_json::json!({"configId": "model", "value": "smart"}),
        )
        .await;
        assert_eq!(code, StatusCode::CONFLICT);
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/model"),
            serde_json::json!({"id": "smart"}),
        )
        .await;
        assert_eq!(code, StatusCode::CONFLICT);
    }

    #[tokio::test]
    async fn chat_config_post_sends_the_agent_exactly_the_option_and_value() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/config"),
            serde_json::json!({"configId": "model", "value": "smart"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        // The reply is the refreshed list: the new model, the mode untouched, and
        // the levels the agent reports for the new model; "smart" has no `fast`.
        let options = body["options"].as_array().expect("options");
        assert_eq!(options.len(), 4);
        assert_eq!(options[1]["id"], "model");
        assert_eq!(options[1]["current"], "smart");
        assert_eq!(options[0]["current"], "ask");
        assert_eq!(options[2]["current"], "standard");
        assert_eq!(options[2]["options"][1]["name"], "Extended thinking");

        let (_, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/config"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(body["options"][1]["current"], "smart");
        // One call reached the agent, and it took exactly model=smart.
        agent_config(
            &st,
            &id,
            "config: mode=ask model=smart reasoning_effort=standard ultracode=off sets=1",
        )
        .await;
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_config_post_sets_a_reasoning_level_by_the_options_own_id() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/config"),
            serde_json::json!({"configId": "reasoning_effort", "value": "high"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        let options = body["options"].as_array().expect("options");
        assert_eq!(options[2]["id"], "reasoning_effort");
        assert_eq!(options[2]["current"], "high");
        assert_eq!(options[1]["current"], "fast");
        agent_config(
            &st,
            &id,
            "config: mode=ask model=fast reasoning_effort=high fast=off ultracode=off sets=1",
        )
        .await;
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_config_post_rejects_an_unadvertised_option_or_value_and_sends_nothing() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        for body in [
            serde_json::json!({"configId": "nope", "value": "smart"}),
            serde_json::json!({"configId": "model", "value": "nope"}),
            // A value of another option is not this option's choice.
            serde_json::json!({"configId": "model", "value": "code"}),
        ] {
            let (code, res) = req(
                &st,
                Method::POST,
                &format!("/api/sessions/{id}/chat/config"),
                body.clone(),
            )
            .await;
            assert_eq!(code, StatusCode::BAD_REQUEST, "{body}: {res}");
            // The message names what was wrong: the option, or the value for a real option.
            let want = if body["configId"] == "nope" {
                "Unknown setting: nope"
            } else {
                "Unknown value for model: "
            };
            assert!(
                res["message"].as_str().is_some_and(|m| m.starts_with(want)),
                "{body}: {res}"
            );
        }
        agent_config(
            &st,
            &id,
            "config: mode=ask model=fast reasoning_effort=medium fast=off ultracode=off sets=0",
        )
        .await;
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_config_post_is_409_while_a_turn_is_open() {
        let st = test_state();
        let id = create_ui_card(&st, "slow please").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "slow started").await;

        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/config"),
            serde_json::json!({"configId": "model", "value": "smart"}),
        )
        .await;
        assert_eq!(code, StatusCode::CONFLICT, "{body}");
        assert!(
            body["message"]
                .as_str()
                .is_some_and(|m| m.starts_with("Wait for the current turn to finish")),
            "{body}"
        );
        // The old routes keep their own answer for the same state.
        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/model"),
            serde_json::json!({"id": "smart"}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert_eq!(
            body["message"],
            "Wait for the current turn to finish before changing the model."
        );
        // Neither write reached the agent: end the turn and ask it.
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/stop"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        loop {
            let (code, _) = req(
                &st,
                Method::POST,
                &format!("/api/sessions/{id}/chat/message"),
                serde_json::json!({"text": "which config"}),
            )
            .await;
            if code == StatusCode::ACCEPTED {
                break;
            }
            assert!(std::time::Instant::now() < deadline, "the turn never ended");
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
        wait_for_text(
            &st,
            &id,
            "config: mode=ask model=fast reasoning_effort=medium fast=off ultracode=off sets=0",
        )
        .await;
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_config_routes_refuse_a_foreign_origin_even_with_the_token() {
        let st = test_state();
        for method in [Method::GET, Method::POST] {
            let request = Request::builder()
                .method(method.clone())
                .uri("/api/sessions/x/chat/config")
                .header("Host", "127.0.0.1:7681")
                .header("Origin", "https://evil.example")
                .header("Authorization", format!("Bearer {}", st.token))
                .header("Content-Type", "application/json")
                .extension(crate::test_support::loopback_peer())
                .body(axum::body::Body::from(
                    serde_json::json!({"configId": "model", "value": "smart"}).to_string(),
                ))
                .unwrap();
            let res = crate::state::router(st.clone())
                .oneshot(request)
                .await
                .unwrap();
            assert_eq!(res.status(), StatusCode::FORBIDDEN, "{method}");
        }
    }

    #[tokio::test]
    async fn chat_config_follows_the_agents_profile() {
        let st = test_state();
        for (profile, want) in [
            ("models-only", vec!["model"]),
            ("mode-only", vec!["mode"]),
            ("none", vec![]),
        ] {
            let id = create_profile_card(&st, profile).await;
            move_in_progress(&st, &id).await;
            wait_live(&st, &id).await;
            let (code, body) = req(
                &st,
                Method::GET,
                &format!("/api/sessions/{id}/chat/config"),
                serde_json::Value::Null,
            )
            .await;
            assert_eq!(code, StatusCode::OK, "{profile}: {body}");
            let roles: Vec<_> = body["options"]
                .as_array()
                .unwrap()
                .iter()
                .map(|o| o["role"].as_str().unwrap().to_string())
                .collect();
            assert_eq!(roles, want, "{profile}");
            st.chats.forget(&id);
        }
    }

    #[tokio::test]
    async fn chat_approvals_auto_allow_permission_requests() {
        let st = test_state();
        let id = create_ui_card(&st, "").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;

        let (code, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat/approvals"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["auto"], false);

        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/approvals"),
            serde_json::json!({"auto": true}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "{body}");
        assert_eq!(body["auto"], true);

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "needs permission"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        wait_for_text(&st, &id, "permission outcome: selected:allow").await;

        // The user never saw a prompt to answer.
        let (_, body) = req(
            &st,
            Method::GET,
            &format!("/api/sessions/{id}/chat"),
            serde_json::Value::Null,
        )
        .await;
        assert!(
            body["messages"]
                .as_array()
                .is_some_and(|msgs| msgs.iter().all(|m| m["type"] != "permission")),
            "auto-approved request reached the transcript: {body}"
        );
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_approvals_reject_unknown_cards() {
        let st = test_state();
        for method in [Method::GET, Method::POST] {
            let (code, _) = req(
                &st,
                method,
                "/api/sessions/nope/chat/approvals",
                serde_json::json!({"auto": true}),
            )
            .await;
            assert_eq!(code, StatusCode::NOT_FOUND);
        }
    }

    #[tokio::test]
    async fn chat_stream_replays_history_then_stays_open() {
        let st = test_state();
        let (code, _) = req(
            &st,
            Method::GET,
            "/api/sessions/nope/chat/stream",
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::NOT_FOUND);

        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        let request = Request::builder()
            .method(Method::GET)
            .uri(format!("/api/sessions/{id}/chat/stream"))
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let res = crate::state::router(st.clone())
            .oneshot(request)
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        assert!(
            res.headers()["content-type"]
                .to_str()
                .unwrap()
                .starts_with("text/event-stream")
        );
        let mut sse = SseReader {
            body: Box::pin(res.into_body().into_data_stream()),
            buf: String::new(),
            bytes: 0,
        };
        let replay = sse.reset_and_replay().await;
        assert_eq!(
            positions(&replay),
            (1..=st.chats.history(&id).len() as u64).collect::<Vec<_>>()
        );
        assert!(texts(&replay).concat().contains("fake reply: hi"));
        let more = sse.next(std::time::Duration::from_millis(300)).await;
        assert!(more.is_none(), "the stream stays open and quiet: {more:?}");
        st.chats.forget(&id);
    }

    // F4.2: a stream opened before the card's first agent continues from
    // the count it sent (here none) once the agent starts: no second reset.
    #[tokio::test]
    async fn chat_stream_before_start_receives_later_chunks() {
        let st = test_state();
        let id = create_ui_card(&st, "early-bird").await;
        assert!(!st.chats.is_live(&id));

        // Subscribe before any chat exists for the card.
        let mut sse = open_stream(&st, &id, None).await;
        assert!(sse.reset_and_replay().await.is_empty());

        // The chat only starts now; its chunks must reach this stream.
        move_in_progress(&st, &id).await;
        let mut live = Vec::new();
        while !texts(&live).concat().contains("fake reply: early-bird") {
            let frame = sse.expect().await;
            assert!(frame.event.is_none(), "no reset: {frame:?}");
            live.push(frame);
        }
        assert_eq!(
            positions(&live),
            (1..=live.len() as u64).collect::<Vec<_>>()
        );
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn ui_card_in_progress_does_not_open_pty() {
        let st = test_state();
        let id = create_ui_card(&st, "hello").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hello").await;
        assert!(
            !st.live.lock().unwrap().contains_key(&id),
            "a UI card must never open an agent PTY"
        );
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_start_conflicts_with_live_pty() {
        let st = test_state();
        // A TUI card with a live agent PTY refuses a chat start.
        let (code, body) = req(
            &st,
            Method::POST,
            "/api/sessions",
            serde_json::json!({"cwd": "/tmp", "prompt": "hi"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "create: {body}");
        let tui_id = body["id"].as_str().unwrap().to_string();
        {
            let st = st.clone();
            let id = tui_id.clone();
            tokio::task::spawn_blocking(move || crate::sessions::pty::get_or_spawn(&st, &id))
                .await
                .unwrap()
                .unwrap()
                .unwrap();
        }
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{tui_id}/chat/message"),
            serde_json::json!({"text": "hi"}),
        )
        .await;
        assert_eq!(code, StatusCode::CONFLICT, "chat over a live PTY");
        let (code, _) = req(
            &st,
            Method::DELETE,
            &format!("/api/sessions/{tui_id}"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "delete returns cleanup_note JSON");

        // Reverse: a live chat refuses a PTY start for the same card.
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        let started = {
            let st = st.clone();
            let id = id.clone();
            tokio::task::spawn_blocking(move || crate::sessions::pty::get_or_spawn(&st, &id))
                .await
                .unwrap()
        };
        assert!(started.is_err(), "PTY start must refuse a live chat");
        crate::sessions::launch(&st, &id);
        assert!(
            !st.live.lock().unwrap().contains_key(&id),
            "PTY launch must not open a shell under a live chat"
        );
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn chat_message_spawn_failure_body_is_the_error() {
        let st = test_state();
        let (code, body) = req(
            &st,
            Method::POST,
            "/api/sessions",
            serde_json::json!({
                "cwd": "/tmp",
                "mode": "ui",
                "acp_command": "/no/such/tabsh-acp-agent",
            }),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "create: {body}");
        let id = body["id"].as_str().unwrap();
        // A backlog card does not start its agent; the spawn error is from
        // a message once the card is In progress.
        move_in_progress(&st, id).await;
        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "hi"}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_GATEWAY, "{body}");
        let message = body["message"].as_str().unwrap_or("");
        assert!(
            message.contains("spawn") && message.contains("tabsh-acp-agent"),
            "502 body must be the spawn error, got {body}"
        );
    }

    // F1.1: the launch failure is no history chunk: no id, sent after the
    // reset, and never again on a resumed connection.
    #[tokio::test]
    async fn launch_ui_failure_reaches_the_chat_stream() {
        let st = test_state();
        let (code, body) = req(
            &st,
            Method::POST,
            "/api/sessions",
            serde_json::json!({
                "cwd": "/tmp",
                "mode": "ui",
                "prompt": "hi",
                "acp_command": "/no/such/tabsh-acp-agent",
            }),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "create: {body}");
        let id = body["id"].as_str().unwrap().to_string();
        move_in_progress(&st, &id).await;

        let mut sse = open_stream(&st, &id, None).await;
        let replay = sse.reset_and_replay().await;
        assert!(replay.is_empty(), "{replay:?}");
        let failure = sse.expect().await;
        assert_eq!(failure.json()["type"], "error", "{failure:?}");
        assert!(failure.data.contains("tabsh-acp-agent"), "{failure:?}");
        assert!(failure.id.is_none(), "the failure has no id: {failure:?}");

        let epoch = st.chats.subscribe(&id, None).epoch;
        let mut resumed = open_stream(&st, &id, Some(&format!("{epoch}:0"))).await;
        let again = resumed.next(std::time::Duration::from_millis(500)).await;
        assert!(again.is_none(), "a resume never repeats it: {again:?}");

        // A connection with no cursor (a reload) shows it again.
        let mut reloaded = open_stream(&st, &id, None).await;
        assert!(reloaded.reset_and_replay().await.is_empty());
        let shown = reloaded.expect().await;
        assert!(shown.data.contains("tabsh-acp-agent") && shown.id.is_none());
    }

    /// One SSE frame as the browser parses it.
    #[derive(Debug, Clone, Default)]
    struct Frame {
        event: Option<String>,
        id: Option<String>,
        data: String,
    }

    impl Frame {
        fn json(&self) -> serde_json::Value {
            serde_json::from_str(&self.data).unwrap_or_default()
        }
        /// `n` of an `<epoch>:<n>` id.
        fn n(&self) -> u64 {
            let id = self.id.as_deref().expect("a history chunk has an id");
            id.rsplit_once(':').unwrap().1.parse().unwrap()
        }
        fn epoch(&self) -> String {
            let id = self.id.as_deref().expect("a history chunk has an id");
            id.rsplit_once(':').unwrap().0.to_string()
        }
    }

    /// A chat stream body, read frame by frame. Nothing runs the route's
    /// stream while this is not being read.
    struct SseReader {
        body: std::pin::Pin<
            Box<dyn futures_util::Stream<Item = Result<axum::body::Bytes, axum::Error>> + Send>,
        >,
        buf: String,
        /// Bytes of body read so far.
        bytes: usize,
    }

    impl SseReader {
        /// The next frame (keep-alive comments skipped), or `None` if none
        /// comes within `wait`.
        async fn next(&mut self, wait: std::time::Duration) -> Option<Frame> {
            use futures_util::StreamExt;
            let deadline = tokio::time::Instant::now() + wait;
            loop {
                while let Some(end) = self.buf.find("\n\n") {
                    let raw: String = self.buf.drain(..end + 2).collect();
                    let mut frame = Frame::default();
                    let mut data = Vec::new();
                    for line in raw.lines() {
                        if let Some(v) = line.strip_prefix("event:") {
                            frame.event = Some(v.trim_start().to_string());
                        } else if let Some(v) = line.strip_prefix("id:") {
                            frame.id = Some(v.trim_start().to_string());
                        } else if let Some(v) = line.strip_prefix("data:") {
                            data.push(v.strip_prefix(' ').unwrap_or(v).to_string());
                        }
                    }
                    if frame.event.is_none() && frame.id.is_none() && data.is_empty() {
                        continue;
                    }
                    frame.data = data.join("\n");
                    return Some(frame);
                }
                let bytes = tokio::time::timeout_at(deadline, self.body.next())
                    .await
                    .ok()?
                    .expect("SSE stream ended")
                    .unwrap();
                self.bytes += bytes.len();
                self.buf.push_str(&String::from_utf8_lossy(&bytes));
            }
        }

        async fn expect(&mut self) -> Frame {
            self.next(std::time::Duration::from_secs(10))
                .await
                .expect("SSE stream stalled")
        }

        /// The `reset` frame and the replay it announces.
        async fn reset_and_replay(&mut self) -> Vec<Frame> {
            let reset = self.expect().await;
            assert_eq!(reset.event.as_deref(), Some("reset"), "{reset:?}");
            assert!(reset.id.is_none(), "reset has no id: {reset:?}");
            let n = reset.json()["n"].as_u64().expect("reset carries n");
            let mut replay = Vec::new();
            for _ in 0..n {
                replay.push(self.expect().await);
            }
            replay
        }
    }

    async fn open_stream(st: &AppState, id: &str, resume: Option<&str>) -> SseReader {
        let uri = match resume {
            Some(r) => format!("/api/sessions/{id}/chat/stream?resume={r}"),
            None => format!("/api/sessions/{id}/chat/stream"),
        };
        let request = Request::builder()
            .method(Method::GET)
            .uri(uri)
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let res = crate::state::router(st.clone())
            .oneshot(request)
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        SseReader {
            body: Box::pin(res.into_body().into_data_stream()),
            buf: String::new(),
            bytes: 0,
        }
    }

    fn data_dir(st: &AppState, id: &str) -> PathBuf {
        let path = st.chats.transcript_path(id);
        path.parent().unwrap().parent().unwrap().to_path_buf()
    }

    fn said(text: &str) -> UiChunk {
        UiChunk::TextDelta {
            session_id: "acp-1".into(),
            text: text.into(),
        }
    }

    /// A UI card with no agent (Completed, never launched) whose transcript
    /// holds `texts`, one text delta each.
    async fn finished_card(st: &AppState, texts: &[&str]) -> String {
        let (code, body) = req(
            st,
            Method::POST,
            "/api/sessions",
            serde_json::json!({"cwd": "/tmp", "mode": "ui", "acp_command": fake_acp_command()}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "create: {body}");
        let id = body["id"].as_str().unwrap().to_string();
        let (code, body) = req(
            st,
            Method::PATCH,
            &format!("/api/sessions/{id}/status"),
            serde_json::json!({"status": "completed", "source": "user"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "status: {body}");
        for text in texts {
            crate::chat::transcript::append(&data_dir(st, &id), &id, &said(text)).unwrap();
        }
        assert!(!st.chats.is_live_or_starting(&id));
        id
    }

    fn texts(frames: &[Frame]) -> Vec<String> {
        frames
            .iter()
            .map(|f| f.json()["text"].as_str().unwrap_or_default().to_string())
            .collect()
    }

    fn positions(frames: &[Frame]) -> Vec<u64> {
        frames.iter().map(Frame::n).collect()
    }

    // F1.1 + F1.4: with no resume, `reset {n}` and then every history chunk
    // with the id `<epoch>:<n>`, n counting from 1.
    #[tokio::test]
    async fn a_stream_without_resume_sends_reset_then_ids_1_to_n() {
        let st = test_state();
        let id = finished_card(&st, &["a", "b", "c"]).await;
        let mut sse = open_stream(&st, &id, None).await;
        let replay = sse.reset_and_replay().await;
        assert_eq!(texts(&replay), ["a", "b", "c"]);
        assert_eq!(positions(&replay), [1, 2, 3]);
        let epoch = replay[0].epoch();
        assert!(replay.iter().all(|f| f.epoch() == epoch));
        assert_eq!(epoch, st.chats.subscribe(&id, None).epoch);
    }

    // F1.2: a cursor in the current epoch gets the chunks after it, and
    // nothing (not even a reset) when it is at the end.
    #[tokio::test]
    async fn a_resume_sends_the_chunks_from_the_cursor_on() {
        let st = test_state();
        let id = finished_card(&st, &["a", "b", "c"]).await;
        let epoch = st.chats.subscribe(&id, None).epoch;

        let mut sse = open_stream(&st, &id, Some(&format!("{epoch}:1"))).await;
        let (b, c) = (sse.expect().await, sse.expect().await);
        assert!(b.event.is_none() && c.event.is_none(), "no reset: {b:?}");
        assert_eq!(texts(&[b.clone(), c.clone()]), ["b", "c"]);
        assert_eq!(positions(&[b, c]), [2, 3]);

        let mut sse = open_stream(&st, &id, Some(&format!("{epoch}:3"))).await;
        let none = sse.next(std::time::Duration::from_millis(400)).await;
        assert!(none.is_none(), "a cursor at the end gets nothing: {none:?}");
    }

    // F1.4: anything but a usable cursor is a full replay after `reset`.
    #[tokio::test]
    async fn an_unusable_resume_resets_and_replays_everything() {
        let st = test_state();
        let id = finished_card(&st, &["a", "b", "c"]).await;
        let epoch = st.chats.subscribe(&id, None).epoch;
        for resume in [
            "another-0:1".to_string(),
            format!("{epoch}:4"),
            format!("{epoch}:-1"),
            format!("{epoch}:x"),
            epoch.clone(),
            "garbage".to_string(),
            String::new(),
        ] {
            let mut sse = open_stream(&st, &id, Some(&resume)).await;
            let replay = sse.reset_and_replay().await;
            assert_eq!(texts(&replay), ["a", "b", "c"], "resume={resume}");
            assert_eq!(positions(&replay), [1, 2, 3], "resume={resume}");
        }
    }

    // F4.1 + F4.2: an idle stream reads the file once, then picks up chunks
    // from an agent it never saw live and from one that starts, continuing
    // the ids with no reset.
    #[tokio::test]
    async fn an_idle_stream_reads_the_file_once_then_continues_when_chunks_come() {
        let st = test_state();
        let id = finished_card(&st, &["a", "b"]).await;
        let dir = data_dir(&st, &id);
        let before = crate::chat::transcript::loads(&dir, &id);

        let mut sse = open_stream(&st, &id, None).await;
        let replay = sse.reset_and_replay().await;
        assert_eq!(positions(&replay), [1, 2]);
        let epoch = replay[0].epoch();
        // A second of idle ticks, the stream being read all along.
        let idle = sse.next(std::time::Duration::from_secs(1)).await;
        assert!(idle.is_none(), "{idle:?}");
        assert_eq!(
            crate::chat::transcript::loads(&dir, &id) - before,
            1,
            "the transcript is read once, for the replay"
        );

        // Chunks an agent recorded between two ticks, never seen live,
        // arrive within 200 ms of being recorded.
        let recorded = std::time::Instant::now();
        crate::chat::transcript::append(&dir, &id, &said("between ticks")).unwrap();
        let missed = sse.expect().await;
        assert!(
            recorded.elapsed() < std::time::Duration::from_millis(200),
            "took {:?}",
            recorded.elapsed()
        );
        assert!(missed.event.is_none(), "no reset: {missed:?}");
        assert_eq!((missed.epoch(), missed.n()), (epoch.clone(), 3));
        assert_eq!(texts(&[missed]), ["between ticks"]);

        // An agent starts on the card.
        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "later"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED, "{body}");
        let mut live = Vec::new();
        while !texts(&live).concat().contains("fake reply: later") {
            let frame = sse.expect().await;
            assert!(frame.event.is_none(), "no reset: {frame:?}");
            live.push(frame);
        }
        assert_eq!(live[0].json()["type"], "user_text", "{live:?}");
        assert!(live.iter().all(|f| f.epoch() == epoch));
        assert_eq!(
            positions(&live),
            (4..4 + live.len() as u64).collect::<Vec<_>>()
        );
        st.chats.forget(&id);
    }

    // F1.6: a subscriber more than the broadcast's 256 behind takes up from
    // the count it has sent: every chunk once, in order.
    #[tokio::test]
    async fn a_lagging_stream_resubscribes_and_sends_every_chunk_once() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        // The route's stream holds its receiver; it is not read meanwhile.
        let mut sse = open_stream(&st, &id, None).await;
        let lags = lag_count(&id);
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "many-tools"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        let total = loop {
            let history = st.chats.history(&id);
            if matches!(history.last(), Some(UiChunk::TurnEnd { .. }))
                && history
                    .iter()
                    .filter(|c| matches!(c, UiChunk::ToolCall { .. }))
                    .count()
                    == 300
            {
                break history.len() as u64;
            }
            assert!(std::time::Instant::now() < deadline, "the tools never came");
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        };

        let mut frames = sse.reset_and_replay().await;
        while frames.last().map(Frame::n) != Some(total) {
            let frame = sse.expect().await;
            assert!(frame.event.is_none(), "no second reset: {frame:?}");
            frames.push(frame);
        }
        assert!(lag_count(&id) > lags, "the receiver lagged");
        assert_eq!(positions(&frames), (1..=total).collect::<Vec<_>>());
        // Each position holds its own chunk: the 300 tools once, in order.
        let tools: Vec<String> = frames
            .iter()
            .filter(|f| f.json()["type"] == "tool_call")
            .map(|f| {
                f.json()["tool_call"]["toolCallId"]
                    .as_str()
                    .unwrap()
                    .to_string()
            })
            .collect();
        assert_eq!(tools, (0..300).map(|n| format!("t{n}")).collect::<Vec<_>>());
        let history: Vec<serde_json::Value> = st
            .chats
            .history(&id)
            .iter()
            .map(|c| serde_json::to_value(c).unwrap())
            .collect();
        assert_eq!(frames.iter().map(Frame::json).collect::<Vec<_>>(), history);
        st.chats.forget(&id);
    }

    fn tool_chunk(kind: &str, id: &str, fields: serde_json::Value) -> UiChunk {
        let mut call =
            serde_json::json!({"toolCallId": id, "title": "Read", "status": "completed"});
        call.as_object_mut()
            .unwrap()
            .extend(fields.as_object().unwrap().clone());
        match kind {
            "tool_call" => UiChunk::ToolCall {
                session_id: "acp-1".into(),
                tool_call: call,
            },
            _ => UiChunk::ToolCallUpdate {
                session_id: "acp-1".into(),
                tool_call: call,
            },
        }
    }

    fn big_text() -> String {
        "o".repeat(3000)
    }

    /// A finished card whose transcript holds exactly `chunks`.
    async fn card_with(st: &AppState, chunks: &[UiChunk]) -> String {
        let id = finished_card(st, &[]).await;
        for chunk in chunks {
            crate::chat::transcript::append(&data_dir(st, &id), &id, chunk).unwrap();
        }
        id
    }

    /// A history that holds each case of the elision rule, by position:
    /// 1 text, 2 big `content`, 3 big `rawOutput` beside small `content`,
    /// 4 small `content`, 5 a big `permission`, 6 a big thought.
    fn mixed_history() -> Vec<UiChunk> {
        let big = big_text();
        vec![
            said("hello"),
            tool_chunk(
                "tool_call",
                "t1",
                serde_json::json!({"content": [{"type": "content", "content": {"type": "text", "text": big}}]}),
            ),
            tool_chunk(
                "tool_call_update",
                "t1",
                serde_json::json!({"rawOutput": big, "content": "small"}),
            ),
            tool_chunk("tool_call", "t2", serde_json::json!({"content": "small"})),
            UiChunk::Permission {
                session_id: "acp-1".into(),
                request_id: "7".into(),
                tool_call: serde_json::json!({"toolCallId": "t3", "content": big}),
                options: serde_json::json!([]),
            },
            UiChunk::ThoughtDelta {
                session_id: "acp-1".into(),
                text: big,
            },
        ]
    }

    fn stand_in(epoch: &str, n: u64) -> serde_json::Value {
        serde_json::json!({"tabsh_elided": {"at": format!("{epoch}:{n}")}})
    }

    /// X1.1–X1.3: the replay swaps each big tool field for a stand-in that
    /// names the chunk's own id; nothing else, and no chunk, is changed.
    fn assert_elided(frames: &[Frame], epoch: &str, from: u64) {
        let history: Vec<serde_json::Value> = mixed_history()
            .iter()
            .map(|c| serde_json::to_value(c).unwrap())
            .collect();
        for frame in frames {
            let n = frame.n();
            let mut want = history[n as usize - 1].clone();
            match n {
                2 => want["tool_call"]["content"] = stand_in(epoch, n),
                3 => want["tool_call"]["rawOutput"] = stand_in(epoch, n),
                _ => {}
            }
            assert_eq!(frame.json(), want, "chunk {n}");
        }
        assert_eq!(positions(frames), (from..=6).collect::<Vec<_>>());
    }

    // X1.1–X1.4: a new connection and a usable resume both elide.
    #[tokio::test]
    async fn a_replay_elides_big_tool_output_by_the_chunks_own_id() {
        let st = test_state();
        let id = card_with(&st, &mixed_history()).await;
        let epoch = st.chats.subscribe(&id, None).epoch;

        let mut sse = open_stream(&st, &id, None).await;
        let replay = sse.reset_and_replay().await;
        assert_elided(&replay, &epoch, 1);

        let mut sse = open_stream(&st, &id, Some(&format!("{epoch}:2"))).await;
        let mut resumed = Vec::new();
        for _ in 0..4 {
            resumed.push(sse.expect().await);
        }
        assert!(resumed.iter().all(|f| f.event.is_none()), "no reset");
        assert_elided(&resumed, &epoch, 3);
    }

    // X1.4: an idle stream that picks up chunks an agent wrote elides too.
    #[tokio::test]
    async fn an_idle_stream_elides_the_chunks_it_picks_up() {
        let st = test_state();
        let id = card_with(&st, &[said("a")]).await;
        let mut sse = open_stream(&st, &id, None).await;
        let replay = sse.reset_and_replay().await;
        let epoch = replay[0].epoch();
        let big = tool_chunk(
            "tool_call",
            "t1",
            serde_json::json!({"content": big_text()}),
        );
        crate::chat::transcript::append(&data_dir(&st, &id), &id, &big).unwrap();
        let picked = sse.expect().await;
        assert_eq!(picked.n(), 2);
        assert_eq!(picked.json()["tool_call"]["content"], stand_in(&epoch, 2));
    }

    // X1.4: the chunks after a lag come from the history, so they elide;
    // X3.1: a chunk read live from the broadcast is whole.
    #[tokio::test]
    async fn a_lag_resubscribe_elides_and_a_live_chunk_never_does() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;

        // Live: the stream is read as the chunk is recorded.
        let mut sse = open_stream(&st, &id, None).await;
        sse.reset_and_replay().await;
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "big-tools-1"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        let live = loop {
            let frame = sse.expect().await;
            if frame.json()["type"] == "tool_call" {
                break frame;
            }
        };
        let content = live.json()["tool_call"]["content"].to_string();
        assert!(
            content.len() > 3000 && !content.contains("tabsh_elided"),
            "{}",
            &content[..80]
        );

        // Lagged: the stream is not read while 300 big calls go by.
        let lags = lag_count(&id);
        let mut sse = open_stream(&st, &id, None).await;
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "big-tools-300"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        let total = loop {
            let history = st.chats.history(&id);
            let calls = history.iter().filter(|c| matches!(c, UiChunk::ToolCall { tool_call, .. } if tool_call["toolCallId"].as_str().is_some_and(|t| t.starts_with('b')))).count();
            if matches!(history.last(), Some(UiChunk::TurnEnd { .. })) && calls == 301 {
                break history.len() as u64;
            }
            assert!(std::time::Instant::now() < deadline, "the tools never came");
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        };
        let mut frames = sse.reset_and_replay().await;
        while frames.last().map(Frame::n) != Some(total) {
            frames.push(sse.expect().await);
        }
        assert!(lag_count(&id) > lags, "the receiver lagged");
        let calls: Vec<&Frame> = frames
            .iter()
            .filter(|f| {
                f.json()["type"] == "tool_call"
                    && f.json()["tool_call"]["toolCallId"]
                        .as_str()
                        .is_some_and(|t| t.starts_with('b'))
            })
            .collect();
        assert_eq!(calls.len(), 301);
        for frame in calls.iter().skip(1) {
            assert_eq!(
                frame.json()["tool_call"]["content"],
                stand_in(&frame.epoch(), frame.n()),
                "chunk {}",
                frame.n()
            );
        }
        st.chats.forget(&id);
    }

    /// `GET …/chat/output?at=…`: status, headers and JSON body.
    async fn output_of(
        st: &AppState,
        id: &str,
        at: &str,
    ) -> (StatusCode, axum::http::HeaderMap, serde_json::Value) {
        let request = Request::builder()
            .method(Method::GET)
            .uri(format!("/api/sessions/{id}/chat/output?at={at}"))
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let res = crate::state::router(st.clone())
            .oneshot(request)
            .await
            .unwrap();
        let (code, headers) = (res.status(), res.headers().clone());
        let bytes = axum::body::to_bytes(res.into_body(), 1 << 20)
            .await
            .unwrap();
        (
            code,
            headers,
            serde_json::from_slice(&bytes).unwrap_or_default(),
        )
    }

    // X2.6 + X6.3: the answer is the recorded fields, whole, for the chunk
    // the stand-in names; only those two fields, only if recorded; never cached.
    #[tokio::test]
    async fn the_output_route_returns_the_recorded_fields_whole_and_uncached() {
        let st = test_state();
        let id = card_with(&st, &mixed_history()).await;
        let mut sse = open_stream(&st, &id, None).await;
        let replay = sse.reset_and_replay().await;
        // Follow a stand-in the way the page does.
        let at = replay[1].json()["tool_call"]["content"]["tabsh_elided"]["at"]
            .as_str()
            .unwrap()
            .to_string();
        let (code, headers, body) = output_of(&st, &id, &at).await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(headers[axum::http::header::CACHE_CONTROL], "no-store");
        assert_eq!(
            body,
            serde_json::json!({"content": [{"type": "content", "content": {"type": "text", "text": big_text()}}]})
        );

        let epoch = replay[0].epoch();
        let (_, _, body) = output_of(&st, &id, &format!("{epoch}:3")).await;
        assert_eq!(
            body,
            serde_json::json!({"content": "small", "rawOutput": big_text()})
        );
        // A call that recorded neither field answers an empty object.
        let bare = card_with(&st, &[tool_chunk("tool_call", "t", serde_json::json!({}))]).await;
        let bare_epoch = st.chats.subscribe(&bare, None).epoch;
        assert_eq!(
            output_of(&st, &bare, &format!("{bare_epoch}:1")).await.2,
            serde_json::json!({})
        );
    }

    // X2.6, X6.2, X6.3, X2.9: the statuses.
    #[tokio::test]
    async fn the_output_route_refuses_what_it_cannot_answer() {
        let st = test_state();
        let id = card_with(&st, &mixed_history()).await;
        let epoch = st.chats.subscribe(&id, None).epoch;
        for (at, want) in [
            (format!("{epoch}:0"), StatusCode::NOT_FOUND),
            (format!("{epoch}:7"), StatusCode::NOT_FOUND),
            (format!("{epoch}:1"), StatusCode::NOT_FOUND), // a text chunk
            (format!("{epoch}:5"), StatusCode::NOT_FOUND), // a permission
            (format!("{epoch}:6"), StatusCode::NOT_FOUND), // a thought
            ("other-0:2".to_string(), StatusCode::GONE),
            ("nocolon".to_string(), StatusCode::BAD_REQUEST),
            (format!("{epoch}:x"), StatusCode::BAD_REQUEST),
            (format!("{epoch}:-1"), StatusCode::BAD_REQUEST),
            (
                format!("{epoch}:18446744073709551616"),
                StatusCode::BAD_REQUEST,
            ),
            (format!("{epoch}:"), StatusCode::BAD_REQUEST),
            (String::new(), StatusCode::BAD_REQUEST),
        ] {
            let (code, _, body) = output_of(&st, &id, &at).await;
            assert_eq!(code, want, "at={at:?}");
            assert!(body.get("content").is_none(), "no output in {at:?}: {body}");
        }
        // No card: 404, whatever the epoch.
        assert_eq!(
            output_of(&st, "nobody", &format!("{epoch}:2")).await.0,
            StatusCode::NOT_FOUND
        );
        assert_eq!(
            output_of(&st, "nobody", "other-0:2").await.0,
            StatusCode::NOT_FOUND
        );
    }

    // X6.2: the position names a chunk of this card only.
    #[tokio::test]
    async fn the_output_route_never_answers_with_another_cards_chunk() {
        let st = test_state();
        let mine = card_with(
            &st,
            &[tool_chunk(
                "tool_call",
                "a",
                serde_json::json!({"content": "mine"}),
            )],
        )
        .await;
        let _theirs = card_with(
            &st,
            &[
                tool_chunk("tool_call", "b", serde_json::json!({"content": "theirs 1"})),
                tool_chunk("tool_call", "c", serde_json::json!({"content": "theirs 2"})),
            ],
        )
        .await;
        let epoch = st.chats.subscribe(&mine, None).epoch;
        assert_eq!(
            output_of(&st, &mine, &format!("{epoch}:1")).await.2["content"],
            "mine"
        );
        // Position 2 exists only in the other card's transcript.
        assert_eq!(
            output_of(&st, &mine, &format!("{epoch}:2")).await.0,
            StatusCode::NOT_FOUND
        );
        // An id that is not a card, however it is spelt, reads no file.
        for id in ["..%2F..%2Felsewhere", "%2e%2e", "a%2Fb"] {
            assert_eq!(
                output_of(&st, id, &format!("{epoch}:1")).await.0,
                StatusCode::NOT_FOUND,
                "{id}"
            );
        }
    }

    // X2.7: a read never seals an open turn in the file; the stream's load does.
    #[tokio::test]
    async fn the_output_route_writes_nothing_to_the_transcript() {
        let st = test_state();
        let open = vec![
            UiChunk::UserText {
                session_id: "acp-1".into(),
                text: "go".into(),
            },
            tool_chunk("tool_call", "t1", serde_json::json!({"content": "out"})),
        ];
        let id = card_with(&st, &open).await;
        let file = st.chats.transcript_path(&id);
        let before = std::fs::read(&file).unwrap();
        let epoch = st.chats.subscribe(&id, None).epoch; // loads: seals the turn
        let sealed = std::fs::read(&file).unwrap();
        assert!(
            sealed.len() > before.len(),
            "the stream's load sealed the open turn"
        );
        // The tool chunk keeps its position either way.
        let (code, _, body) = output_of(&st, &id, &format!("{epoch}:2")).await;
        assert_eq!(
            (code, body["content"].as_str()),
            (StatusCode::OK, Some("out"))
        );

        let unsealed = card_with(&st, &open).await;
        let file = st.chats.transcript_path(&unsealed);
        let before = std::fs::read(&file).unwrap();
        let epoch = st.chats.subscribe(&unsealed, None).epoch;
        std::fs::write(&file, &before).unwrap(); // as it was, turn open
        let (code, _, body) = output_of(&st, &unsealed, &format!("{epoch}:2")).await;
        assert_eq!(
            (code, body["content"].as_str()),
            (StatusCode::OK, Some("out"))
        );
        assert_eq!(
            std::fs::read(&file).unwrap(),
            before,
            "the read left the open turn open"
        );
    }

    // X2.6: with an agent live, the answer is the live history's chunk.
    #[tokio::test]
    async fn the_output_route_reads_a_live_chats_history() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_live(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: hi").await;
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "big-tools-1"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        let n = loop {
            let found = st.chats.history(&id).iter().position(|c| matches!(c, UiChunk::ToolCall { tool_call, .. } if tool_call["toolCallId"] == "b0"));
            if let Some(i) = found {
                break i as u64 + 1;
            }
            assert!(std::time::Instant::now() < deadline, "no tool call");
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        };
        let epoch = st.chats.subscribe(&id, None).epoch;
        let (code, _, body) = output_of(&st, &id, &format!("{epoch}:{n}")).await;
        assert_eq!(code, StatusCode::OK);
        assert_eq!(body["content"][0]["content"]["text"], big_text());
        assert_eq!(
            output_of(&st, &id, &format!("old-0:{n}")).await.0,
            StatusCode::GONE
        );
        st.chats.forget(&id);
    }

    // X6.1: the same guard as the other chat routes.
    #[tokio::test]
    async fn the_output_route_is_behind_the_guard() {
        let st = test_state();
        let id = card_with(&st, &mixed_history()).await;
        let epoch = st.chats.subscribe(&id, None).epoch;
        let uri = format!("/api/sessions/{id}/chat/output?at={epoch}:2");
        for (host, auth, want) in [
            ("127.0.0.1:7681", None, StatusCode::UNAUTHORIZED),
            (
                "127.0.0.1:7681",
                Some("Bearer wrong"),
                StatusCode::UNAUTHORIZED,
            ),
            ("evil.example", Some("Bearer t0k3n"), StatusCode::FORBIDDEN),
            ("127.0.0.1:7681", Some("Bearer t0k3n"), StatusCode::OK),
        ] {
            let mut builder = Request::builder()
                .method(Method::GET)
                .uri(&uri)
                .header("Host", host);
            if let Some(auth) = auth {
                builder = builder.header("Authorization", auth);
            }
            let request = builder
                .extension(crate::test_support::loopback_peer())
                .body(axum::body::Body::empty())
                .unwrap();
            let res = crate::state::router(st.clone())
                .oneshot(request)
                .await
                .unwrap();
            assert_eq!(res.status(), want, "{host} {auth:?}");
        }
    }

    /// The 54 MB-shaped transcript (see `fixture`) as a finished card's.
    async fn big_card(st: &AppState) -> (String, crate::chat::fixture::Fixture) {
        let id = finished_card(st, &[]).await;
        let fixture = crate::chat::fixture::write(&data_dir(st, &id), &id);
        (id, fixture)
    }

    // The fixture is the shape the spec measured, so the numbers in the next
    // tests mean what they say.
    #[tokio::test]
    async fn the_fixture_has_the_measured_shape() {
        use crate::chat::fixture::*;
        let st = test_state();
        let (id, fixture) = big_card(&st).await;
        let size = std::fs::metadata(&fixture.file).unwrap().len();
        assert!((52_000_000..57_000_000).contains(&size), "{size} bytes");
        let chunks = crate::chat::transcript::load(&data_dir(&st, &id), &id);
        assert_eq!(chunks.len(), CHUNKS);
        let (mut big, mut small, mut image, mut diff, mut no_text, mut thoughts) =
            (0, 0, 0, 0, 0, 0);
        for chunk in &chunks {
            match chunk {
                UiChunk::ThoughtDelta { .. } => thoughts += 1,
                UiChunk::ToolCall { tool_call, .. } | UiChunk::ToolCallUpdate { tool_call, .. } => {
                    let Some(content) = tool_call.get("content") else {
                        continue;
                    };
                    if content.to_string().len() <= 2048 {
                        small += 1;
                        continue;
                    }
                    big += 1;
                    let has = |k: &str| {
                        content
                            .as_array()
                            .unwrap()
                            .iter()
                            .any(|i| i["type"] == k || i["content"]["type"] == k)
                    };
                    image += usize::from(has("image"));
                    diff += usize::from(has("diff"));
                    no_text += usize::from(!has("text"));
                }
                _ => {}
            }
        }
        assert_eq!((big, small, thoughts), (BIG_OUTPUTS, SMALL_OUTPUTS, 19_161));
        assert_eq!((image, no_text), (149, 11));
        assert!(diff >= 32, "{diff} diffs");
        assert_eq!(fixture.big_at.len(), BIG_OUTPUTS);
        // Every turn ends in `turn_end`, so loading it writes nothing.
        assert!(matches!(chunks.last(), Some(UiChunk::TurnEnd { .. })));
    }

    // X1.6: the 54 MB-shaped chat opens in at most 9 MB with every chunk and
    // id in place. X1.7: the file is untouched, and `GET …/chat` is whole.
    #[tokio::test]
    async fn a_54_mb_chat_opens_in_at_most_9_mb_and_is_left_untouched() {
        use crate::chat::fixture::*;
        let st = test_state();
        let (id, fixture) = big_card(&st).await;
        let before = std::fs::read(&fixture.file).unwrap();

        let mut sse = open_stream(&st, &id, None).await;
        let replay = sse.reset_and_replay().await;
        assert_eq!(replay.len(), CHUNKS);
        assert_eq!(positions(&replay), (1..=CHUNKS as u64).collect::<Vec<_>>());
        eprintln!(
            "X1.6: {} stream bytes for a {} byte file",
            sse.bytes,
            before.len()
        );
        assert!(sse.bytes <= 9_000_000, "the stream is {} bytes", sse.bytes);
        let elided = replay
            .iter()
            .filter(|f| f.data.contains("tabsh_elided"))
            .count();
        assert_eq!(elided, BIG_OUTPUTS);
        drop(sse);

        assert_eq!(
            std::fs::read(&fixture.file).unwrap(),
            before,
            "the file is untouched"
        );
        let request = Request::builder()
            .method(Method::GET)
            .uri(format!("/api/sessions/{id}/chat"))
            .header("Host", "127.0.0.1:7681")
            .header("Authorization", format!("Bearer {}", st.token))
            .extension(crate::test_support::loopback_peer())
            .body(axum::body::Body::empty())
            .unwrap();
        let res = crate::state::router(st.clone())
            .oneshot(request)
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let got = axum::body::to_bytes(res.into_body(), 1 << 30)
            .await
            .unwrap();
        // The builder's own serialization: one chunk per line of the file.
        let lines = std::str::from_utf8(&before)
            .unwrap()
            .lines()
            .collect::<Vec<_>>()
            .join(",");
        assert!(
            got == format!("{{\"messages\":[{lines}]}}").as_bytes(),
            "GET …/chat is not whole"
        );
    }

    // X2.8 (recorded, not gated): the biggest text output of the 54 MB chat,
    // asked of a daemon with no live agent.
    #[tokio::test]
    async fn the_last_big_text_output_of_a_54_mb_chat_is_fetched() {
        let st = test_state();
        let (id, fixture) = big_card(&st).await;
        let epoch = st.chats.subscribe(&id, None).epoch;
        let at = format!("{epoch}:{}", fixture.last_big_text_at);
        let started = std::time::Instant::now();
        let (code, _, body) = output_of(&st, &id, &at).await;
        eprintln!(
            "X2.8: chunk {} of 24643 answered in {:?}",
            fixture.last_big_text_at,
            started.elapsed()
        );
        assert_eq!(code, StatusCode::OK);
        assert!(body["content"].to_string().len() > 2048);
        // The answer is the chunk the file holds at that position.
        let line = std::fs::read_to_string(&fixture.file)
            .unwrap()
            .lines()
            .nth(fixture.last_big_text_at as usize - 1)
            .unwrap()
            .to_string();
        let want: serde_json::Value = serde_json::from_str(&line).unwrap();
        assert_eq!(body["content"], want["tool_call"]["content"]);
    }

    async fn messages(st: &AppState, id: &str) -> Vec<serde_json::Value> {
        let (code, body) = req(
            st,
            Method::GET,
            &format!("/api/sessions/{id}/chat"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::OK, "history: {body}");
        body["messages"].as_array().cloned().unwrap_or_default()
    }

    fn chunk_text(msgs: &[serde_json::Value]) -> String {
        msgs.iter().filter_map(|m| m["text"].as_str()).collect()
    }

    fn stop_reasons(msgs: &[serde_json::Value]) -> Vec<String> {
        msgs.iter()
            .filter(|m| m["type"] == "turn_end")
            .filter_map(|m| m["stop_reason"].as_str().map(str::to_string))
            .collect()
    }

    fn card_status(st: &AppState, id: &str) -> String {
        st.db
            .lock()
            .unwrap()
            .query_row("SELECT status FROM sessions WHERE id = ?1", [id], |r| {
                r.get(0)
            })
            .unwrap()
    }

    async fn wait_messages(
        st: &AppState,
        id: &str,
        ready: impl Fn(&[serde_json::Value]) -> bool,
    ) -> Vec<serde_json::Value> {
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(8);
        loop {
            let msgs = messages(st, id).await;
            if ready(&msgs) {
                return msgs;
            }
            assert!(
                std::time::Instant::now() < deadline,
                "timed out; messages: {msgs:?}"
            );
            tokio::time::sleep(std::time::Duration::from_millis(30)).await;
        }
    }

    /// Stop must end the turn even when the agent never answers `session/cancel`,
    /// so the composer can unlock. A cancel is not the user waiting, so the
    /// card stays In progress.
    #[tokio::test]
    async fn stop_ends_a_turn_the_agent_never_finishes() {
        let st = test_state();
        let id = create_ui_card(&st, "stuck").await;
        move_in_progress(&st, &id).await;
        wait_for_text(&st, &id, "stuck started").await;

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/stop"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);

        let msgs = wait_messages(&st, &id, |m| {
            stop_reasons(m).iter().any(|r| r == "cancelled")
        })
        .await;
        assert_eq!(stop_reasons(&msgs), vec!["cancelled".to_string()]);
        assert_eq!(card_status(&st, &id), "in_progress");
        st.chats.forget(&id);
    }

    /// The agent blocks on `session/request_permission` until approve.
    /// Deny selects the reject option; the chunk the stream replays is
    /// `type: permission` with the JSON-RPC id.
    #[tokio::test]
    async fn approve_deny_is_what_the_agent_receives() {
        let st = test_state();
        let id = create_ui_card(&st, "needs permission").await;
        move_in_progress(&st, &id).await;
        let msgs = wait_messages(&st, &id, |m| {
            m.iter()
                .any(|c| c["type"] == "permission" && c["request_id"] == "9000")
        })
        .await;
        assert!(
            !chunk_text(&msgs).contains("permission outcome"),
            "agent answered before approve: {msgs:?}"
        );

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/approve"),
            serde_json::json!({"requestId": "9000", "allow": false}),
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        wait_for_text(&st, &id, "permission outcome: selected:deny").await;
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn approve_allow_is_what_the_agent_receives() {
        let st = test_state();
        let id = create_ui_card(&st, "needs permission").await;
        move_in_progress(&st, &id).await;
        let msgs = wait_messages(&st, &id, |m| {
            m.iter()
                .any(|c| c["type"] == "permission" && c["request_id"] == "9000")
        })
        .await;
        assert!(
            !chunk_text(&msgs).contains("permission outcome"),
            "agent answered before approve: {msgs:?}"
        );

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/approve"),
            serde_json::json!({"requestId": "9000", "allow": true}),
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        wait_for_text(&st, &id, "permission outcome: selected:allow").await;
        st.chats.forget(&id);
    }

    /// An idle `end_turn` is the user waiting; the card leaves In progress.
    #[tokio::test]
    async fn idle_end_turn_moves_the_card_to_needs_input() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        wait_messages(&st, &id, |m| {
            stop_reasons(m).iter().any(|r| r == "end_turn")
        })
        .await;
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(3);
        while card_status(&st, &id) != "needs_input" {
            assert!(
                std::time::Instant::now() < deadline,
                "status stayed {}",
                card_status(&st, &id)
            );
            tokio::time::sleep(std::time::Duration::from_millis(30)).await;
        }
        st.chats.forget(&id);
    }

    /// A follow-up chat message mirrors the TUI prompt hook: back to In progress.
    #[tokio::test]
    async fn a_follow_up_message_moves_the_card_back_to_in_progress() {
        let st = test_state();
        let id = create_ui_card(&st, "hi").await;
        move_in_progress(&st, &id).await;
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(3);
        while card_status(&st, &id) != "needs_input" {
            assert!(
                std::time::Instant::now() < deadline,
                "status stayed {}",
                card_status(&st, &id)
            );
            tokio::time::sleep(std::time::Duration::from_millis(30)).await;
        }
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "more"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(3);
        while card_status(&st, &id) != "in_progress" {
            assert!(
                std::time::Instant::now() < deadline,
                "status stayed {}",
                card_status(&st, &id)
            );
            tokio::time::sleep(std::time::Duration::from_millis(30)).await;
        }
        st.chats.forget(&id);
    }

    /// Completed only when the agent sends a session-end update. The
    /// following `end_turn` must not pull the card back to Needs input.
    #[tokio::test]
    async fn session_end_moves_the_card_to_completed() {
        let st = test_state();
        let id = create_ui_card(&st, "end session").await;
        move_in_progress(&st, &id).await;
        wait_messages(&st, &id, |m| {
            stop_reasons(m).iter().any(|r| r == "end_turn")
        })
        .await;
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(3);
        while card_status(&st, &id) != "completed" {
            assert!(
                std::time::Instant::now() < deadline,
                "status stayed {}",
                card_status(&st, &id)
            );
            tokio::time::sleep(std::time::Duration::from_millis(30)).await;
        }
        st.chats.forget(&id);
    }

    /// A hook that already moved the card wins over the idle-turn mapping.
    #[tokio::test]
    async fn a_hook_status_survives_the_turn_end() {
        let st = test_state();
        let id = create_ui_card(&st, "hold").await;
        move_in_progress(&st, &id).await;
        wait_for_text(&st, &id, "holding").await;
        let (code, body) = req(
            &st,
            Method::PATCH,
            &format!("/api/sessions/{id}/status"),
            serde_json::json!({"status": "completed", "source": "hook"}),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "hook status: {body}");
        wait_messages(&st, &id, |m| {
            stop_reasons(m).iter().any(|r| r == "end_turn")
        })
        .await;
        tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        assert_eq!(card_status(&st, &id), "completed");
        st.chats.forget(&id);
    }

    /// allow_always listed before allow_once must not become a persistent allow.
    #[tokio::test]
    async fn approve_prefers_allow_once_over_allow_always() {
        let st = test_state();
        let id = create_ui_card(&st, "ordered permission").await;
        move_in_progress(&st, &id).await;
        wait_messages(&st, &id, |m| {
            m.iter()
                .any(|c| c["type"] == "permission" && c["request_id"] == "9000")
        })
        .await;
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/approve"),
            serde_json::json!({"requestId": "9000", "allow": true}),
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        let msgs = wait_messages(&st, &id, |m| chunk_text(m).contains("permission outcome")).await;
        assert!(
            chunk_text(&msgs).contains("permission outcome: selected:once"),
            "messages: {msgs:?}"
        );
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn approve_prefers_reject_once_over_reject_always() {
        let st = test_state();
        let id = create_ui_card(&st, "ordered permission").await;
        move_in_progress(&st, &id).await;
        wait_messages(&st, &id, |m| {
            m.iter()
                .any(|c| c["type"] == "permission" && c["request_id"] == "9000")
        })
        .await;
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/approve"),
            serde_json::json!({"requestId": "9000", "allow": false}),
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        let msgs = wait_messages(&st, &id, |m| chunk_text(m).contains("permission outcome")).await;
        assert!(
            chunk_text(&msgs).contains("permission outcome: selected:no-once"),
            "messages: {msgs:?}"
        );
        st.chats.forget(&id);
    }

    /// The option the user clicked is the one the agent receives, even an
    /// `allow_always` the bool alone would never pick.
    #[tokio::test]
    async fn approve_with_option_id_selects_that_option() {
        let st = test_state();
        let id = create_ui_card(&st, "ordered permission").await;
        move_in_progress(&st, &id).await;
        wait_messages(&st, &id, |m| {
            m.iter()
                .any(|c| c["type"] == "permission" && c["request_id"] == "9000")
        })
        .await;
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/approve"),
            serde_json::json!({"requestId": "9000", "allow": true, "optionId": "always"}),
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        let msgs = wait_messages(&st, &id, |m| chunk_text(m).contains("permission outcome")).await;
        assert!(
            chunk_text(&msgs).contains("permission outcome: selected:always"),
            "messages: {msgs:?}"
        );
        st.chats.forget(&id);
    }

    /// An `optionId` the agent never offered is not forwarded: the answer
    /// falls back to `allow`, here the reject option.
    #[tokio::test]
    async fn approve_with_unknown_option_id_falls_back_to_allow() {
        let st = test_state();
        let id = create_ui_card(&st, "ordered permission").await;
        move_in_progress(&st, &id).await;
        wait_messages(&st, &id, |m| {
            m.iter()
                .any(|c| c["type"] == "permission" && c["request_id"] == "9000")
        })
        .await;
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/approve"),
            serde_json::json!({"requestId": "9000", "allow": false, "optionId": "made-up"}),
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        let msgs = wait_messages(&st, &id, |m| chunk_text(m).contains("permission outcome")).await;
        assert!(
            chunk_text(&msgs).contains("permission outcome: selected:no-once"),
            "messages: {msgs:?}"
        );
        st.chats.forget(&id);
    }

    /// Stop during handshake latches the card. The pending prompt is not sent,
    /// and a later message still is.
    #[tokio::test]
    async fn stop_during_start_cancels_the_prompt_before_it_is_sent() {
        let st = test_state();
        let unique = crate::auth::random_hex(8).unwrap_or_else(|_| "hold".into());
        let gate = std::env::temp_dir().join(format!("tabsh-gate-{unique}"));
        let (cmd, args) = crate::chat::acp::fake_agent_hold(&gate);
        let (code, body) = req(
            &st,
            Method::POST,
            "/api/sessions",
            serde_json::json!({
                "cwd": "/tmp",
                "mode": "ui",
                "prompt": "please run",
                "acp_command": format!("{cmd} {}", args.join(" ")),
            }),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "create: {body}");
        let id = body["id"].as_str().unwrap().to_string();
        move_in_progress(&st, &id).await;

        let ready = gate.with_extension("ready");
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(5);
        while !ready.exists() {
            assert!(
                std::time::Instant::now() < deadline,
                "fake agent never reached the handshake hold"
            );
            tokio::time::sleep(std::time::Duration::from_millis(20)).await;
        }
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/stop"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        std::fs::write(gate.with_extension("go"), b"1").unwrap();

        let msgs = wait_messages(&st, &id, |m| {
            stop_reasons(m)
                .iter()
                .any(|r| r == "cancelled" || r == "end_turn")
        })
        .await;
        assert_eq!(
            stop_reasons(&msgs),
            vec!["cancelled".to_string()],
            "messages: {msgs:?}"
        );
        assert!(
            !chunk_text(&msgs).contains("fake reply"),
            "prompt was sent after stop: {msgs:?}"
        );

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "after stop"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        wait_for_text(&st, &id, "fake reply: after stop").await;
        st.chats.forget(&id);
    }

    /// A message parked on the handshake wakes when the agent is published
    /// and must not lift a stop that landed during Starting. The launch
    /// prompt stays cancelled; a later live message still runs.
    #[tokio::test]
    async fn stop_during_start_suppresses_the_launch_prompt_when_a_message_is_parked() {
        let st = test_state();
        let unique = crate::auth::random_hex(8).unwrap_or_else(|_| "hold".into());
        let gate = std::env::temp_dir().join(format!("tabsh-gate-{unique}"));
        let (cmd, args) = crate::chat::acp::fake_agent_hold(&gate);
        let (code, body) = req(
            &st,
            Method::POST,
            "/api/sessions",
            serde_json::json!({
                "cwd": "/tmp",
                "mode": "ui",
                "prompt": "please run",
                "acp_command": format!("{cmd} {}", args.join(" ")),
            }),
        )
        .await;
        assert_eq!(code, StatusCode::OK, "create: {body}");
        let id = body["id"].as_str().unwrap().to_string();
        move_in_progress(&st, &id).await;

        let ready = gate.with_extension("ready");
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(5);
        while !ready.exists() {
            assert!(
                std::time::Instant::now() < deadline,
                "fake agent never reached the handshake hold"
            );
            tokio::time::sleep(std::time::Duration::from_millis(20)).await;
        }

        let parked = {
            let st = st.clone();
            let id = id.clone();
            tokio::spawn(async move {
                req(
                    &st,
                    Method::POST,
                    &format!("/api/sessions/{id}/chat/message"),
                    serde_json::json!({"text": "parked line"}),
                )
                .await
            })
        };
        tokio::time::sleep(std::time::Duration::from_millis(80)).await;
        assert!(
            !parked.is_finished(),
            "message was not parked on the handshake"
        );

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/stop"),
            serde_json::Value::Null,
        )
        .await;
        assert_eq!(code, StatusCode::NO_CONTENT);
        std::fs::write(gate.with_extension("go"), b"1").unwrap();

        let (code, _) = parked.await.unwrap();
        assert_eq!(code, StatusCode::ACCEPTED);

        let msgs = wait_messages(&st, &id, |m| {
            stop_reasons(m).iter().any(|r| r == "cancelled")
        })
        .await;
        assert!(
            stop_reasons(&msgs).iter().all(|r| r == "cancelled"),
            "launch prompt ran after stop: {msgs:?}"
        );
        assert!(
            !chunk_text(&msgs).contains("fake reply"),
            "session/prompt was written after stop: {msgs:?}"
        );

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "after stop"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        wait_for_text(&st, &id, "fake reply: after stop").await;
        let msgs = messages(&st, &id).await;
        assert!(
            !chunk_text(&msgs).contains("fake reply: please run"),
            "launch prompt was sent: {msgs:?}"
        );
        st.chats.forget(&id);
    }

    fn pending_prompt(st: &AppState, id: &str) -> Option<String> {
        st.db
            .lock()
            .unwrap()
            .query_row(
                "SELECT pending_prompt FROM sessions WHERE id = ?1",
                [id],
                |r| r.get(0),
            )
            .unwrap()
    }

    fn stored_acp(st: &AppState, id: &str) -> String {
        st.db
            .lock()
            .unwrap()
            .query_row(
                "SELECT acp_command FROM sessions WHERE id = ?1",
                [id],
                |r| r.get(0),
            )
            .unwrap()
    }

    fn pids(text: &str) -> Vec<u32> {
        text.split("pid:")
            .skip(1)
            .filter_map(|part| {
                let digits: String = part.chars().take_while(|c| c.is_ascii_digit()).collect();
                digits.parse().ok()
            })
            .collect()
    }

    /// Holds `TABSH_SESSION_ID` / `TABSH_URL` for one test and puts the
    /// previous values back, including when the test panics.
    struct ParentEnv {
        id: Option<String>,
        url: Option<String>,
        _lock: std::sync::MutexGuard<'static, ()>,
    }

    impl ParentEnv {
        fn poison() -> Self {
            let guard = Self {
                _lock: crate::test_support::ENV
                    .lock()
                    .unwrap_or_else(|e| e.into_inner()),
                id: std::env::var("TABSH_SESSION_ID").ok(),
                url: std::env::var("TABSH_URL").ok(),
            };
            // SAFETY: `ENV` serialises process-global environment edits in tests.
            unsafe {
                std::env::set_var("TABSH_SESSION_ID", "parent-leak");
                std::env::set_var("TABSH_URL", "http://parent.invalid");
            }
            guard
        }
    }

    impl Drop for ParentEnv {
        fn drop(&mut self) {
            // SAFETY: the same `ENV` lock is still held.
            unsafe {
                match &self.id {
                    Some(value) => std::env::set_var("TABSH_SESSION_ID", value),
                    None => std::env::remove_var("TABSH_SESSION_ID"),
                }
                match &self.url {
                    Some(value) => std::env::set_var("TABSH_URL", value),
                    None => std::env::remove_var("TABSH_URL"),
                }
            }
        }
    }

    #[tokio::test]
    async fn a_backlog_message_does_not_start_the_agent_or_drop_the_launch_prompt() {
        let st = test_state();
        let id = create_ui_card(&st, "keep-me").await;
        let (code, body) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "from the backlog"}),
        )
        .await;
        assert_eq!(code, StatusCode::BAD_REQUEST, "{body}");
        assert!(
            body["message"]
                .as_str()
                .is_some_and(|m| m.contains("In progress")),
            "{body}"
        );
        assert!(!st.chats.is_live(&id));
        assert_eq!(pending_prompt(&st, &id).as_deref(), Some("keep-me"));

        move_in_progress(&st, &id).await;
        wait_for_text(&st, &id, "fake reply: keep-me").await;
        let text = chat_text(&st, &id).await;
        assert!(
            !text.contains("from the backlog"),
            "rejected backlog text was sent: {text}"
        );
        assert_eq!(text.matches("fake reply: keep-me").count(), 1, "{text}");
        assert_eq!(pending_prompt(&st, &id), None);
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn a_live_chat_still_receives_an_unsent_launch_prompt() {
        let st = test_state();
        let id = create_ui_card(&st, "keep-me").await;
        let cmd = stored_acp(&st, &id);
        st.chats
            .start(&id, &cmd, std::path::Path::new("/tmp"), None)
            .await
            .unwrap();
        assert!(st.chats.is_live(&id));
        assert_eq!(pending_prompt(&st, &id).as_deref(), Some("keep-me"));

        // The message attached first and did not send the card's prompt.
        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "while backlog"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        wait_for_text(&st, &id, "fake reply: while backlog").await;

        crate::chat::manager::launch_ui(&st, &id);
        wait_for_text(&st, &id, "fake reply: keep-me").await;
        let text = chat_text(&st, &id).await;
        assert_eq!(text.matches("fake reply: keep-me").count(), 1, "{text}");
        assert!(text.contains("fake reply: while backlog"), "{text}");
        assert_eq!(pending_prompt(&st, &id), None);

        // A second launch must not send the prompt again.
        crate::chat::manager::launch_ui(&st, &id);
        tokio::time::sleep(std::time::Duration::from_millis(300)).await;
        let again = chat_text(&st, &id).await;
        assert_eq!(again.matches("fake reply: keep-me").count(), 1, "{again}");
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn a_dead_agent_is_replaced_and_the_transcript_is_kept() {
        let st = test_state();
        let id = create_ui_card(&st, "show-pid").await;
        move_in_progress(&st, &id).await;
        wait_for_text(&st, &id, "pid:").await;
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        while card_status(&st, &id) != "needs_input" {
            assert!(
                std::time::Instant::now() < deadline,
                "status stayed {}",
                card_status(&st, &id)
            );
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
        let first = pids(&chat_text(&st, &id).await);
        assert_eq!(first.len(), 1, "history: {}", chat_text(&st, &id).await);

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "exit-after-turn"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);

        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        loop {
            let msgs = messages(&st, &id).await;
            let exits = msgs
                .iter()
                .filter(|m| m["type"] == "error" && m["message"] == "ACP agent exited")
                .count();
            if exits == 1 && !st.chats.is_live(&id) {
                break;
            }
            assert!(
                std::time::Instant::now() < deadline,
                "agent stayed live after exit: live={} msgs={msgs:?}",
                st.chats.is_live(&id)
            );
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
        assert_eq!(card_status(&st, &id), "needs_input");

        let (code, _) = req(
            &st,
            Method::POST,
            &format!("/api/sessions/{id}/chat/message"),
            serde_json::json!({"text": "show-pid"}),
        )
        .await;
        assert_eq!(code, StatusCode::ACCEPTED);
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(15);
        loop {
            let got = pids(&chat_text(&st, &id).await);
            if got.len() >= 2 {
                assert_ne!(
                    got[0], got[1],
                    "the same process answered the retry: {got:?}"
                );
                break;
            }
            assert!(
                std::time::Instant::now() < deadline,
                "no new process: {}",
                chat_text(&st, &id).await
            );
            tokio::time::sleep(std::time::Duration::from_millis(50)).await;
        }
        let text = chat_text(&st, &id).await;
        assert!(text.contains(&format!("pid:{}", first[0])), "{text}");
        assert!(text.contains("fake reply: show-pid"), "{text}");
        st.chats.forget(&id);
    }

    #[tokio::test]
    async fn acp_child_env_is_the_card_not_the_parent_shell() {
        let _parent = ParentEnv::poison();
        let st = test_state();
        let id = create_ui_card(&st, "report-env").await;
        move_in_progress(&st, &id).await;
        wait_for_text(&st, &id, "env:").await;
        let text = chat_text(&st, &id).await;
        assert!(
            text.contains(&format!("env:{id}")),
            "child did not see the card id: {text}"
        );
        assert!(
            text.contains("url:http://127.0.0.1:7681"),
            "child did not see the daemon url: {text}"
        );
        assert!(
            !text.contains("parent-leak"),
            "inherited session id: {text}"
        );
        assert!(
            !text.contains("parent.invalid"),
            "inherited daemon url: {text}"
        );
        st.chats.forget(&id);
    }
}
