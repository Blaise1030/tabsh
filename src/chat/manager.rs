//! Per-card ACP lifecycle: at most one live ACP agent per UI card.
//!
//! Starting a chat while that card's agent PTY is live is refused (409),
//! and the PTY start path refuses while a chat is live — see
//! `sessions::pty::get_or_spawn`. A UI card moved to In progress starts
//! here with its `pending_prompt` as the first ACP prompt; no PTY launch
//! line is ever typed for it.
//!
//! Mutual exclusion is one atomic claim, not two check-then-act
//! sequences: the chat entries and the PTY claims live behind the same
//! lock, so reserving either surface is a single locked step. A chat
//! claim is its map entry (`Starting` or `Live`); a PTY claim is an id
//! in `pty` from `try_claim_pty` until the shell's exit or close
//! releases it (`release_pty`). Whoever claims first wins — the loser
//! gets a conflict, never a second live surface.

use std::{
    collections::{HashMap, HashSet},
    path::{Path, PathBuf},
    sync::{
        Arc, Mutex,
        atomic::{AtomicBool, AtomicU64, Ordering},
    },
    time::Duration,
};

use rusqlite::params;
use tokio::sync::{broadcast, watch};

use super::{
    acp::{AcpClient, AcpEvent},
    models::{ConfigOptions, ModeConfig, ModelConfig, Role, SelectConfig, parse_config_options},
    normalize::{UiChunk, to_chunks},
    transcript,
};
use crate::AppState;

#[derive(Debug)]
pub(crate) enum ChatError {
    Invalid(String),
    NotLive,
    /// The card's other agent surface (its PTY) holds the claim.
    Conflict(String),
    /// A turn is open: the agent's settings wait for it to end.
    TurnOpen(String),
    Failed(String),
}

impl std::fmt::Display for ChatError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            ChatError::Invalid(m)
            | ChatError::Conflict(m)
            | ChatError::TurnOpen(m)
            | ChatError::Failed(m) => {
                write!(f, "{m}")
            }
            ChatError::NotLive => write!(f, "no live chat for this session"),
        }
    }
}

impl std::error::Error for ChatError {}

type ChatResult<T> = std::result::Result<T, ChatError>;

/// Which option a setter writes: the one with this id, or the one holding
/// this role. `kind` is the word its errors use ("model", "setting").
struct Target<'a> {
    kind: &'a str,
    config_id: Option<&'a str>,
    role: Option<Role>,
}

/// How long an agent gets to answer `initialize` / `session/new`.
const HANDSHAKE_TIMEOUT: Duration = Duration::from_secs(30);

/// Database and board events, so a turn can move the card without holding
/// `AppState` (that would cycle: state owns the chats).
#[derive(Clone)]
struct BoardPipe {
    db: Arc<Mutex<rusqlite::Connection>>,
    events: broadcast::Sender<crate::board::BoardEvent>,
}

struct LiveChat {
    client: Arc<AcpClient>,
    acp_session_id: String,
    tx: broadcast::Sender<UiChunk>,
    history: Mutex<History>,
    /// Select options from ACP `configOptions` (model, mode, …).
    config: Mutex<ConfigOptions>,
    data_dir: PathBuf,
    card_id: String,
    board: Option<BoardPipe>,
    /// Shared with the `Starting` entry so a stop during handshake is
    /// still visible once the client exists.
    cancel: Arc<AtomicBool>,
    /// The card's `pending_prompt` has been handed to this process once.
    launch_sent: AtomicBool,
    /// Process death is one error chunk, then the live entry is dropped.
    exited: AtomicBool,
    /// The card's generation (`Generation`), shared with the manager.
    generation: Arc<AtomicU64>,
    /// A chunk is in this history but not in the file: the file is behind,
    /// so its positions part from this history's once the chat ends.
    diverged: AtomicBool,
}

/// How long a text or thought delta waits for more of the same before it
/// is recorded. The window starts at the first pending delta and is fixed.
const MERGE_WINDOW: Duration = Duration::from_millis(50);

/// A card's recorded chunks, plus the delta still being merged. Both live
/// under one lock, so every task that records sees the pending delta.
struct History {
    chunks: Vec<UiChunk>,
    pending: Option<Pending>,
    /// Counts pending deltas, so a flush timer only flushes its own.
    seq: u64,
}

impl History {
    fn new(chunks: Vec<UiChunk>) -> History {
        History {
            chunks,
            pending: None,
            seq: 0,
        }
    }
}

struct Pending {
    chunk: UiChunk,
    since: tokio::time::Instant,
    seq: u64,
}

/// Appends `next`'s text to `pending` when both are the same kind of
/// delta from the same ACP session.
fn merge_into(pending: &mut UiChunk, next: &UiChunk) -> bool {
    match (pending, next) {
        (
            UiChunk::TextDelta {
                session_id: a,
                text,
            },
            UiChunk::TextDelta {
                session_id: b,
                text: more,
            },
        )
        | (
            UiChunk::ThoughtDelta {
                session_id: a,
                text,
            },
            UiChunk::ThoughtDelta {
                session_id: b,
                text: more,
            },
        ) if a == b => {
            text.push_str(more);
            true
        }
        _ => false,
    }
}

impl LiveChat {
    /// One chunk, in order. A text or thought delta waits up to
    /// `MERGE_WINDOW` for more of the same and is recorded as one merged
    /// delta; any other chunk records the pending delta first.
    fn record(self: &Arc<Self>, chunk: UiChunk) {
        let mut history = self.history.lock().unwrap_or_else(|e| e.into_inner());
        let now = tokio::time::Instant::now();
        if let Some(p) = &mut history.pending
            && now < p.since + MERGE_WINDOW
            && merge_into(&mut p.chunk, &chunk)
        {
            return;
        }
        if let Some(p) = history.pending.take() {
            self.commit(&mut history, p.chunk);
        }
        let delta = matches!(
            chunk,
            UiChunk::TextDelta { .. } | UiChunk::ThoughtDelta { .. }
        );
        let runtime = tokio::runtime::Handle::try_current();
        let Some(runtime) = runtime.ok().filter(|_| delta) else {
            self.commit(&mut history, chunk);
            return;
        };
        history.seq += 1;
        let seq = history.seq;
        history.pending = Some(Pending {
            chunk,
            since: now,
            seq,
        });
        // A quiet tail: nothing else arrives to flush it.
        let weak = Arc::downgrade(self);
        runtime.spawn(async move {
            tokio::time::sleep_until(now + MERGE_WINDOW).await;
            if let Some(live) = weak.upgrade() {
                live.flush(seq);
            }
        });
    }

    /// Records the pending delta, if any, now.
    fn flush_pending(&self) {
        let mut history = self.history.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(p) = history.pending.take() {
            self.commit(&mut history, p.chunk);
        }
    }

    /// Records the pending delta if it is still the one numbered `seq`.
    fn flush(&self, seq: u64) {
        let mut history = self.history.lock().unwrap_or_else(|e| e.into_inner());
        if history.pending.as_ref().is_some_and(|p| p.seq == seq)
            && let Some(p) = history.pending.take()
        {
            self.commit(&mut history, p.chunk);
        }
    }

    /// Writes the transcript, pushes and broadcasts, all under the history
    /// lock: `subscribe` clones the history and subscribes under the same
    /// lock, so a chunk is always in exactly one of a subscriber's replay or
    /// live stream, and the file holds chunks in the history's order, so a
    /// position names the same chunk in both. Every recorded chunk comes
    /// through here: a chunk recorded at once, a merged delta flushed by the
    /// next chunk, its timer, `forget` or `flush_all`.
    fn commit(&self, history: &mut History, chunk: UiChunk) {
        self.write(&chunk);
        history.chunks.push(chunk.clone());
        let _ = self.tx.send(chunk);
    }

    /// Appends one chunk to the transcript. A failed append bumps the
    /// card's generation: positions past here differ between the file and
    /// the history, so cursors taken before must not be honoured.
    fn write(&self, chunk: &UiChunk) {
        if let Err(e) = transcript::append(&self.data_dir, &self.card_id, chunk) {
            eprintln!("chat: failed to write transcript of {}: {e}", self.card_id);
            self.diverged.store(true, Ordering::SeqCst);
            self.generation.fetch_add(1, Ordering::SeqCst);
        }
    }
}

impl Drop for LiveChat {
    /// `forget` records the pending delta; this catches one recorded into
    /// the chat after that, by a task still holding it.
    fn drop(&mut self) {
        let pending = self
            .history
            .get_mut()
            .unwrap_or_else(|e| e.into_inner())
            .pending
            .take();
        if let Some(p) = pending {
            self.write(&p.chunk);
        }
    }
}

/// What a stream needs to send a card's chunks from a position on: see
/// `ChatManager::subscribe`.
pub(crate) struct Subscription {
    /// The prefix of every SSE `id` (`<epoch>:<n>`): this daemon run's boot
    /// id and the card's generation. Positions in one epoch never change.
    pub epoch: String,
    /// The resume was absent or unusable: `replay` is the full history.
    pub reset: bool,
    /// The history position of `replay[0]` (0 on a reset).
    pub from: u64,
    pub replay: Vec<UiChunk>,
    /// Live chunks after `replay`; `None` while no agent is live.
    pub rx: Option<broadcast::Receiver<UiChunk>>,
}

/// Why `ChatManager::chunk_at` has no chunk to give.
#[derive(Debug, PartialEq, Eq)]
pub(crate) enum ChunkAtError {
    /// The epoch is not the card's current one: positions may have moved.
    Stale,
    /// No chunk at that position (0, past the history, or no history).
    Missing,
}

/// A start in flight: its handshake runs outside every lock, waiters
/// park on `done` until the live chat (or the failure) is published.
struct Starting {
    done: watch::Sender<bool>,
    cancel: Arc<AtomicBool>,
}

enum Entry {
    Live(Arc<LiveChat>),
    Starting(Arc<Starting>),
}

/// Both agent surfaces' claims, under one lock so claiming either is
/// atomic against claiming the other.
#[derive(Default)]
struct Surfaces {
    chats: HashMap<String, Entry>,
    /// Cards whose PTY surface is claimed: starting, live, or between
    /// a restart and its replacement shell.
    pty: HashSet<String>,
}

struct Inner {
    surfaces: Mutex<Surfaces>,
    data_dir: PathBuf,
    /// The latest start failure for a card that never became live, so an
    /// SSE subscriber can show it. Cleared once a chat does start.
    failures: Mutex<HashMap<String, String>>,
    /// Per-card "approve permission requests automatically". Survives
    /// before the agent is live; dropped with the live chat on exit.
    approvals: Mutex<HashMap<String, bool>>,
    /// Set once the daemon (or a test) has a database. Chats started
    /// before that do not move board cards.
    board: Mutex<Option<BoardPipe>>,
    /// This daemon's address, given to every ACP child as `TABSH_URL`.
    self_url: Mutex<String>,
    /// Random per daemon run: the first half of every chat stream epoch.
    boot: String,
    /// Per card: the generation, the second half of its epoch.
    generations: Mutex<HashMap<String, Generation>>,
}

/// A card's stream generation. It goes up only when history positions may
/// no longer name the same chunks: an append failed, or the transcript file
/// was removed or written anew (it no longer holds the last chunk seen, at
/// the position it had).
#[derive(Default)]
struct Generation {
    n: Arc<AtomicU64>,
    /// The file as of the last load: its chunk count and last chunk.
    /// `None` before the first load and while the file is missing.
    file: Option<(usize, UiChunk)>,
}

/// The outcome of a PTY surface claim (`ChatManager::try_claim_pty`).
#[derive(Debug, PartialEq, Eq)]
pub(crate) enum PtyClaim {
    /// This caller now holds the card's one agent-surface claim.
    Acquired,
    /// A PTY claim is already held for this card (a shell starting,
    /// live, or restarting): this PTY start may proceed under it.
    AlreadyPty,
    /// A chat is starting or live for this card: no PTY may start.
    BlockedByChat,
}

/// Every live chat, keyed by tabsh session (card) id. Clones share the
/// same chats, like the rest of `AppState`.
#[derive(Clone)]
pub(crate) struct ChatManager {
    inner: Arc<Inner>,
}

/// The ACP command as argv: the provider string (e.g. `cursor-agent acp`)
/// split on whitespace. Quoting is not supported in v1.
fn split_command(acp_command: &str) -> ChatResult<(String, Vec<String>)> {
    let mut parts = acp_command.split_whitespace();
    let cmd = parts
        .next()
        .ok_or_else(|| ChatError::Invalid("empty ACP command".into()))?;
    Ok((cmd.to_string(), parts.map(str::to_string).collect()))
}

impl ChatManager {
    pub(crate) fn new(data_dir: PathBuf) -> ChatManager {
        ChatManager {
            inner: Arc::new(Inner {
                surfaces: Mutex::new(Surfaces::default()),
                data_dir,
                failures: Mutex::new(HashMap::new()),
                approvals: Mutex::new(HashMap::new()),
                board: Mutex::new(None),
                self_url: Mutex::new(String::new()),
                boot: crate::auth::random_hex(8).unwrap_or_else(|_| {
                    let now = std::time::SystemTime::now()
                        .duration_since(std::time::UNIX_EPOCH)
                        .unwrap_or_default();
                    format!("{:x}", now.as_nanos())
                }),
                generations: Mutex::new(HashMap::new()),
            }),
        }
    }

    /// The address shells already get as `TABSH_URL`. ACP children get
    /// the same one, overriding anything inherited from the daemon.
    pub(crate) fn bind_url(&self, url: &str) {
        *self
            .inner
            .self_url
            .lock()
            .unwrap_or_else(|e| e.into_inner()) = url.to_string();
    }

    /// The manager for a daemon whose database is at `db_path`:
    /// transcripts live beside it. An in-memory database (tests) gets a
    /// fresh temp dir instead.
    pub(crate) fn from_db_path(db_path: &str) -> ChatManager {
        let data_dir = if db_path == ":memory:" {
            let unique = crate::auth::random_hex(8).unwrap_or_else(|_| "test".into());
            std::env::temp_dir().join(format!("tabsh-chats-{unique}"))
        } else {
            Path::new(db_path)
                .parent()
                .map(Path::to_path_buf)
                .filter(|p| !p.as_os_str().is_empty())
                .unwrap_or_else(|| PathBuf::from("."))
        };
        ChatManager::new(data_dir)
    }

    /// Where the card's transcript is written.
    pub(crate) fn transcript_path(&self, session_id: &str) -> PathBuf {
        transcript::path(&self.inner.data_dir, session_id)
    }

    /// Wires board updates. Called once when `AppState` exists; not stored
    /// as `AppState` itself, which owns this manager.
    pub(crate) fn bind_board(
        &self,
        db: Arc<Mutex<rusqlite::Connection>>,
        events: broadcast::Sender<crate::board::BoardEvent>,
    ) {
        *self.inner.board.lock().unwrap_or_else(|e| e.into_inner()) =
            Some(BoardPipe { db, events });
    }

    /// The card's model picked in New card, taken so it applies once.
    /// Runs `f` on the board's database, when there is one.
    fn with_board_db<T>(&self, f: impl FnOnce(&rusqlite::Connection) -> T) -> Option<T> {
        let db = self
            .inner
            .board
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .as_ref()
            .map(|b| b.db.clone())?;
        let conn = db.lock().unwrap_or_else(|e| e.into_inner());
        Some(f(&conn))
    }

    /// The model New card picked for the card, while its agent hasn't started on it.
    fn picked_model(&self, session_id: &str) -> Option<String> {
        self.with_board_db(|c| crate::sessions::store::agent_model(c, session_id))
            .and_then(Result::ok)
            .flatten()
    }

    fn clear_picked_model(&self, session_id: &str) {
        if let Some(Err(e)) =
            self.with_board_db(|c| crate::sessions::store::clear_agent_model(c, session_id))
        {
            eprintln!("chat: could not clear {session_id}'s picked model: {e}");
        }
    }

    pub(crate) fn is_live(&self, session_id: &str) -> bool {
        self.live(session_id).is_some()
    }

    /// Live, or a start is handshaking (composer start / PTY claim).
    pub(crate) fn is_live_or_starting(&self, session_id: &str) -> bool {
        self.inner
            .surfaces
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .chats
            .contains_key(session_id)
    }

    /// Atomically claims the card's PTY surface: succeeds only when no
    /// chat is starting or live for it. The claim holds until
    /// `release_pty`, so a chat starting at any point during the PTY's
    /// life — spawn included — loses to it, with no check-then-act gap.
    pub(crate) fn try_claim_pty(&self, session_id: &str) -> PtyClaim {
        let mut surfaces = self
            .inner
            .surfaces
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        if surfaces.chats.contains_key(session_id) {
            PtyClaim::BlockedByChat
        } else if !surfaces.pty.insert(session_id.to_string()) {
            PtyClaim::AlreadyPty
        } else {
            PtyClaim::Acquired
        }
    }

    /// Releases a PTY claim (`try_claim_pty`): a chat may start after.
    pub(crate) fn release_pty(&self, session_id: &str) {
        self.inner
            .surfaces
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .pty
            .remove(session_id);
    }

    /// Whether a PTY claim is held for the card (mid-start, before `live`).
    pub(crate) fn pty_claimed(&self, session_id: &str) -> bool {
        self.inner
            .surfaces
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .pty
            .contains(session_id)
    }

    fn live(&self, session_id: &str) -> Option<Arc<LiveChat>> {
        self.inner
            .surfaces
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .chats
            .get(session_id)
            .and_then(|e| match e {
                Entry::Live(live) => Some(live.clone()),
                Entry::Starting(_) => None,
            })
    }

    /// Starts the card's ACP agent and, when `initial_prompt` is
    /// non-empty, sends it as a prompt. The first caller reserves the
    /// card before handshaking; concurrent callers wait for that one
    /// agent, then dispatch their own prompt to it exactly once. A
    /// failed handshake clears the reservation, and a waiter retries
    /// as the new starter.
    pub(crate) async fn start(
        &self,
        session_id: &str,
        acp_command: &str,
        cwd: &Path,
        initial_prompt: Option<&str>,
    ) -> ChatResult<()> {
        let (live, _won) = self.start_inner(session_id, acp_command, cwd, None).await?;
        if let Some(prompt) = initial_prompt.filter(|p| !p.trim().is_empty()) {
            self.dispatch(&live, prompt);
        }
        Ok(())
    }

    /// Starts the chat unless it is already live (or starting): only
    /// the caller that actually starts the agent sends the prompt, so
    /// a repeated board launch never replays it.
    pub(crate) async fn ensure_started(
        &self,
        session_id: &str,
        acp_command: &str,
        cwd: &Path,
        initial_prompt: Option<&str>,
    ) -> ChatResult<()> {
        // Settled inside `start_inner` before the chat is published, so a
        // message parked on the handshake cannot clear a stop and then
        // let this prompt be written.
        self.start_inner(session_id, acp_command, cwd, initial_prompt)
            .await?;
        Ok(())
    }

    /// The one agent for the card: `(live, this call started it)`.
    async fn start_inner(
        &self,
        session_id: &str,
        acp_command: &str,
        cwd: &Path,
        launch_prompt: Option<&str>,
    ) -> ChatResult<(Arc<LiveChat>, bool)> {
        enum Action {
            Existing(Arc<LiveChat>),
            Wait(Arc<Starting>),
            Reserve(Arc<Starting>),
            BlockedByPty,
        }
        let starting = loop {
            let action = {
                let mut surfaces = self
                    .inner
                    .surfaces
                    .lock()
                    .unwrap_or_else(|e| e.into_inner());
                match surfaces.chats.get(session_id) {
                    Some(Entry::Live(live)) => Action::Existing(live.clone()),
                    Some(Entry::Starting(s)) => Action::Wait(s.clone()),
                    // The chat claim and the PTY claim are taken under
                    // this one lock: a PTY claimed first (starting or
                    // live) blocks the reservation outright, with no
                    // window for a PTY to claim in between either.
                    None if surfaces.pty.contains(session_id) => Action::BlockedByPty,
                    None => {
                        let s = Arc::new(Starting {
                            done: watch::channel(false).0,
                            cancel: Arc::new(AtomicBool::new(false)),
                        });
                        surfaces
                            .chats
                            .insert(session_id.to_string(), Entry::Starting(s.clone()));
                        Action::Reserve(s)
                    }
                }
            };
            match action {
                Action::Existing(live) => {
                    // The starter already sent the launch prompt, unless a
                    // message reserved the card first and passed none.
                    self.deliver_launch(&live, launch_prompt);
                    return Ok((live, false));
                }
                Action::Wait(s) => {
                    let mut rx = s.done.subscribe();
                    // Err only means the starter is gone; loop to retry.
                    let _ = rx.wait_for(|done| *done).await;
                }
                Action::Reserve(s) => break s,
                Action::BlockedByPty => {
                    return Err(ChatError::Conflict(format!(
                        "a PTY is live for session {session_id}"
                    )));
                }
            }
        };

        let handshake = tokio::time::timeout(HANDSHAKE_TIMEOUT, async {
            let (cmd, args) = split_command(acp_command)?;
            let url = self
                .inner
                .self_url
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .clone();
            let client = AcpClient::spawn_with_env(
                &cmd,
                &args,
                cwd,
                &[("TABSH_SESSION_ID", session_id), ("TABSH_URL", &url)],
            )
            .await
            .map_err(|e| ChatError::Failed(e.to_string()))?;
            client
                .initialize()
                .await
                .map_err(|e| ChatError::Failed(e.to_string()))?;
            let mut created = client
                .session_new(cwd)
                .await
                .map_err(|e| ChatError::Failed(e.to_string()))?;
            // The model picked in New card, before the first prompt: only one
            // the agent offers. It applies once: it is forgotten once the agent
            // is on it (or doesn't offer it), and a later start, like a chat
            // that was never given one, opens on the agent's default. A
            // failed set leaves it for the next start.
            if let Some(model) = self.picked_model(session_id) {
                let config_id = created
                    .config
                    .by_role(Role::Model)
                    .filter(|c| c.options.iter().any(|o| o.id == model))
                    .map(|c| c.config_id.clone());
                if let Some(config_id) = config_id {
                    match client
                        .set_config_option(&created.session_id, &config_id, &model)
                        .await
                    {
                        Ok(Some(next)) => {
                            created.config = next;
                            self.clear_picked_model(session_id);
                        }
                        Ok(None) => {
                            if let Some(c) = created
                                .config
                                .0
                                .iter_mut()
                                .find(|c| c.config_id == config_id)
                            {
                                c.current = model;
                            }
                            self.clear_picked_model(session_id);
                        }
                        Err(e) => {
                            eprintln!("chat: could not start {session_id} on its picked model: {e}")
                        }
                    }
                } else {
                    self.clear_picked_model(session_id);
                }
            }
            // OpenCode (and similar) can resume a backend session that still
            // holds a prompt from a prior daemon death. Clear it so the first
            // real message is not rejected with "already has an active ACP prompt".
            let _ = client.cancel(&created.session_id).await;
            client.clear_cancelled();
            Ok::<_, ChatError>((client, created))
        })
        .await
        .map_err(|_| ChatError::Failed("ACP agent handshake timed out".into()))
        .and_then(|r| r);

        let (client, created) = match handshake {
            Ok(pair) => pair,
            Err(e) => {
                let mut surfaces = self
                    .inner
                    .surfaces
                    .lock()
                    .unwrap_or_else(|e| e.into_inner());
                if matches!(surfaces.chats.get(session_id), Some(Entry::Starting(s)) if Arc::ptr_eq(s, &starting))
                {
                    surfaces.chats.remove(session_id);
                }
                drop(surfaces);
                let _ = starting.done.send(true);
                return Err(e);
            }
        };

        let client = Arc::new(client);
        let mut rx = client.event_stream();
        let board = self
            .inner
            .board
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .clone();
        let live = Arc::new(LiveChat {
            client,
            acp_session_id: created.session_id,
            tx: broadcast::channel(256).0,
            history: Mutex::new(History::new(self.load(session_id))),
            config: Mutex::new(created.config),
            data_dir: self.inner.data_dir.clone(),
            card_id: session_id.to_string(),
            board,
            cancel: starting.cancel.clone(),
            launch_sent: AtomicBool::new(false),
            exited: AtomicBool::new(false),
            generation: self.generation(session_id),
            diverged: AtomicBool::new(false),
        });
        // A toggle set before the handshake finished applies to this process.
        live.client.set_auto_approve(self.approvals(session_id));
        // Stop may have landed while this was `Starting`. Settle the
        // launch prompt before the chat is live and before waiters wake:
        // a parked message must not clear the latch first.
        if live.cancel.load(Ordering::SeqCst) {
            live.client.mark_cancelled();
        }
        self.deliver_launch(&live, launch_prompt);
        {
            let mut surfaces = self
                .inner
                .surfaces
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            surfaces
                .chats
                .insert(session_id.to_string(), Entry::Live(live.clone()));
        }
        // Stop can land after `dispatch` spawned the prompt and before the
        // insert. `cancel` on `Starting` only sets the flag; copy it onto
        // the client before waiters wake. This does not clear the latch.
        if live.cancel.load(Ordering::SeqCst) {
            live.client.mark_cancelled();
        }

        // Drain agent events concurrently so chunks reach the transcript
        // and subscribers before the turn ends. Process death closes the
        // stream; trailing turn-end events that race the exit are applied
        // before the live entry is dropped.
        let weak = Arc::downgrade(&live);
        let mgr = self.clone();
        let card_id = session_id.to_string();
        tokio::spawn(async move {
            loop {
                match rx.recv().await {
                    Some(AcpEvent::AgentExited) => {
                        let deadline = tokio::time::Instant::now() + Duration::from_millis(50);
                        loop {
                            let left =
                                deadline.saturating_duration_since(tokio::time::Instant::now());
                            if left.is_zero() {
                                break;
                            }
                            match tokio::time::timeout(left, rx.recv()).await {
                                Ok(Some(AcpEvent::AgentExited)) => continue,
                                Ok(Some(ev)) => apply_event(&weak, &ev),
                                _ => break,
                            }
                        }
                        mgr.note_agent_exit(&card_id);
                        break;
                    }
                    None => {
                        mgr.note_agent_exit(&card_id);
                        break;
                    }
                    Some(ev) => {
                        if weak.upgrade().is_none() {
                            break;
                        }
                        apply_event(&weak, &ev);
                    }
                }
            }
        });
        // Waiters were parked on the handshake. They wake only after the
        // launch prompt has been settled and the live chat is in the map.
        let _ = starting.done.send(true);
        self.clear_failure(session_id);
        Ok((live, true))
    }

    /// Records `text` as the user's chunk and runs it as an ACP prompt on
    /// a spawned task; the turn's chunks arrive through the event pump.
    /// A stop latched during handshake ends the turn here, before
    /// `prompt` can observe a later clear and write `session/prompt`.
    fn dispatch(&self, live: &Arc<LiveChat>, text: &str) {
        // Mirror the TUI UserPromptSubmit hook: a new prompt means working again.
        if let Some(board) = &live.board {
            crate::board::note_acp_prompt(&board.db, &board.events, &live.card_id);
        }
        live.record(UiChunk::UserText {
            session_id: live.acp_session_id.clone(),
            text: text.to_string(),
        });
        if live.cancel.load(Ordering::SeqCst) {
            live.record(UiChunk::TurnEnd {
                session_id: live.acp_session_id.clone(),
                stop_reason: "cancelled".into(),
            });
            return;
        }
        let client = live.client.clone();
        let acp_session_id = live.acp_session_id.clone();
        let text = text.to_string();
        let weak = Arc::downgrade(live);
        let mgr = self.clone();
        tokio::spawn(async move {
            let first = client.prompt(&acp_session_id, &text).await;
            let result = match first {
                Err(e) if prompt_busy(&e.to_string()) => {
                    // Agent still thinks a prior turn is running; cancel and
                    // try this message once more.
                    let _ = client.cancel(&acp_session_id).await;
                    client.clear_cancelled();
                    client.prompt(&acp_session_id, &text).await
                }
                other => other,
            };
            if let Err(e) = result {
                eprintln!("chat: ACP prompt failed: {e}");
                // The POST already returned 202. Auth and protocol
                // failures reach the panel only as a chunk. A dead
                // process is one error, then the live entry is dropped
                // so the next message can start again.
                let message = e.to_string();
                let Some(live) = weak.upgrade() else { return };
                if agent_gone(&message) {
                    mgr.note_agent_exit(&live.card_id);
                } else {
                    live.record(UiChunk::Error { message });
                }
            }
        });
    }

    /// Sends the card's launch prompt the first time this process is asked.
    /// A repeated board launch does not replay it; a message that reserved
    /// the card first left it unsent, and this is what delivers it.
    fn deliver_launch(&self, live: &Arc<LiveChat>, launch_prompt: Option<&str>) {
        let Some(prompt) = launch_prompt.filter(|p| !p.trim().is_empty()) else {
            return;
        };
        if live.launch_sent.swap(true, Ordering::SeqCst) {
            return;
        }
        self.dispatch(live, prompt);
    }

    /// The agent process is gone. One error chunk, then the card can start
    /// a new process on the next message. The JSONL history stays.
    fn note_agent_exit(&self, session_id: &str) {
        let Some(live) = self.live(session_id) else {
            return;
        };
        if live.exited.swap(true, Ordering::SeqCst) {
            return;
        }
        live.record(UiChunk::Error {
            message: "ACP agent exited".into(),
        });
        self.forget(session_id);
    }

    /// Remembers a start that never became a live chat, for the SSE stream.
    pub(crate) fn note_failure(&self, session_id: &str, message: &str) {
        self.inner
            .failures
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(session_id.to_string(), message.to_string());
    }

    pub(crate) fn failure(&self, session_id: &str) -> Option<String> {
        self.inner
            .failures
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(session_id)
            .cloned()
    }

    fn clear_failure(&self, session_id: &str) {
        self.inner
            .failures
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(session_id);
    }

    pub(crate) async fn send_message(&self, session_id: &str, text: &str) -> ChatResult<()> {
        let live = self.live(session_id).ok_or(ChatError::NotLive)?;
        // Stop latches the card until the user sends again. Only a message
        // that finds the chat already live clears it — see `send_keeping_stop`.
        live.cancel.store(false, Ordering::SeqCst);
        live.client.clear_cancelled();
        self.dispatch(&live, text);
        Ok(())
    }

    /// Delivers `text` without lifting a stop latched while the agent was
    /// still starting. The message route uses this after waiting out the
    /// handshake, so a parked send cannot un-cancel the launch prompt.
    pub(crate) async fn send_keeping_stop(&self, session_id: &str, text: &str) -> ChatResult<()> {
        let live = self.live(session_id).ok_or(ChatError::NotLive)?;
        self.dispatch(&live, text);
        Ok(())
    }

    /// Latches cancel for a live chat or one still handshaking (`Starting`).
    /// A live agent's in-flight prompts all end `cancelled`. With no chat
    /// yet this is a no-op.
    pub(crate) async fn cancel(&self, session_id: &str) -> ChatResult<()> {
        let client = {
            let surfaces = self
                .inner
                .surfaces
                .lock()
                .unwrap_or_else(|e| e.into_inner());
            match surfaces.chats.get(session_id) {
                Some(Entry::Live(live)) => {
                    live.cancel.store(true, Ordering::SeqCst);
                    Some((live.client.clone(), live.acp_session_id.clone()))
                }
                Some(Entry::Starting(starting)) => {
                    starting.cancel.store(true, Ordering::SeqCst);
                    None
                }
                None => None,
            }
        };
        if let Some((client, acp_session_id)) = client {
            client
                .cancel(&acp_session_id)
                .await
                .map_err(|e| ChatError::Failed(e.to_string()))?;
        }
        Ok(())
    }

    /// Answers a `session/request_permission` the agent is blocked on, and
    /// records `permission_answered` in the transcript so the UI stays
    /// hidden across reloads. An id that is not pending still succeeds.
    pub(crate) async fn answer(
        &self,
        session_id: &str,
        request_id: &str,
        allow: bool,
        option_id: Option<&str>,
    ) -> ChatResult<()> {
        if let Some(live) = self.live(session_id) {
            live.client
                .answer_permission(request_id, allow, option_id)
                .await
                .map_err(|e| ChatError::Failed(e.to_string()))?;
            live.record(UiChunk::PermissionAnswered {
                session_id: live.acp_session_id.clone(),
                request_id: request_id.to_string(),
                allow,
            });
            return Ok(());
        }
        // Agent gone: still persist so a reload does not resurrect the card.
        let acp_sid = transcript::load(&self.inner.data_dir, session_id)
            .into_iter()
            .rev()
            .find_map(|c| match c {
                UiChunk::Permission {
                    session_id: sid,
                    request_id: rid,
                    ..
                } if rid == request_id => Some(sid),
                _ => None,
            })
            .unwrap_or_default();
        transcript::append(
            &self.inner.data_dir,
            session_id,
            &UiChunk::PermissionAnswered {
                session_id: acp_sid,
                request_id: request_id.to_string(),
                allow,
            },
        )
        .map_err(|e| ChatError::Failed(e.to_string()))
    }

    /// Every select option the live session advertises, in the agent's order,
    /// each with its role. `None` when not live.
    pub(crate) fn config(&self, session_id: &str) -> Option<Vec<SelectConfig>> {
        let live = self.live(session_id)?;
        let options = live.config.lock().unwrap_or_else(|e| e.into_inner());
        Some(options.0.clone())
    }

    /// Models the live session advertises. `None` when not live or empty.
    pub(crate) fn models(&self, session_id: &str) -> Option<ModelConfig> {
        let live = self.live(session_id)?;
        live.config
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .model()
            .cloned()
    }

    /// Session modes the live session advertises. `None` when not live or empty.
    pub(crate) fn modes(&self, session_id: &str) -> Option<ModeConfig> {
        let live = self.live(session_id)?;
        live.config
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .mode()
            .cloned()
    }

    /// Whether this card's live agent auto-approves permission requests.
    pub(crate) fn approvals(&self, session_id: &str) -> bool {
        self.inner
            .approvals
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .get(session_id)
            .copied()
            .unwrap_or(false)
    }

    /// Sets auto-approval for this card. Works before the agent starts and
    /// updates a live process at once.
    pub(crate) fn set_approvals(&self, session_id: &str, auto: bool) {
        self.inner
            .approvals
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .insert(session_id.to_string(), auto);
        if let Some(live) = self.live(session_id) {
            live.client.set_auto_approve(auto);
        }
    }

    /// Sets one of the live agent's select options: `config_id` and `value`
    /// must be ones the agent advertised, and no turn may be open. Answers
    /// the refreshed list.
    pub(crate) async fn set_config(
        &self,
        session_id: &str,
        config_id: &str,
        value: &str,
    ) -> ChatResult<Vec<SelectConfig>> {
        let target = Target {
            kind: "setting",
            config_id: Some(config_id),
            role: None,
        };
        self.set_select(session_id, target, value).await
    }

    /// Selects a model on the live ACP session. Refused while a turn is open.
    pub(crate) async fn set_model(
        &self,
        session_id: &str,
        model_id: &str,
    ) -> ChatResult<ModelConfig> {
        self.set_role(session_id, Role::Model, "model", model_id)
            .await
    }

    /// Selects a session mode (how the agent asks permission) on the live
    /// ACP session. Refused while a turn is open.
    pub(crate) async fn set_mode(&self, session_id: &str, mode_id: &str) -> ChatResult<ModeConfig> {
        self.set_role(session_id, Role::Mode, "mode", mode_id).await
    }

    /// The old per-role setters: the option is the one holding `role`, and a
    /// refused turn is a 400 with its own wording, as before `set_config`.
    async fn set_role(
        &self,
        session_id: &str,
        role: Role,
        kind: &str,
        value: &str,
    ) -> ChatResult<SelectConfig> {
        let target = Target {
            kind,
            config_id: None,
            role: Some(role),
        };
        let refreshed = self
            .set_select(session_id, target, value)
            .await
            .map_err(|e| match e {
                ChatError::TurnOpen(m) => ChatError::Invalid(m),
                other => other,
            })?;
        refreshed
            .into_iter()
            .find(|c| c.role == Some(role))
            .ok_or_else(|| ChatError::Invalid(format!("This agent does not expose a {kind} list.")))
    }

    async fn set_select(
        &self,
        session_id: &str,
        target: Target<'_>,
        value: &str,
    ) -> ChatResult<Vec<SelectConfig>> {
        let kind = target.kind;
        let live = self.live(session_id).ok_or(ChatError::NotLive)?;
        {
            let history = live.history.lock().unwrap_or_else(|e| e.into_inner());
            if transcript_turn_open(&history.chunks) {
                return Err(ChatError::TurnOpen(format!(
                    "Wait for the current turn to finish before changing the {kind}."
                )));
            }
        }
        let config_id = {
            let config = live.config.lock().unwrap_or_else(|e| e.into_inner());
            let found = match (target.config_id, target.role) {
                (Some(id), _) => config.0.iter().find(|c| c.config_id == id),
                (None, Some(role)) => config.by_role(role),
                (None, None) => None,
            };
            let Some(cfg) = found else {
                return Err(match target.config_id {
                    Some(id) => ChatError::Invalid(format!("Unknown setting: {id}")),
                    None => {
                        ChatError::Invalid(format!("This agent does not expose a {kind} list."))
                    }
                });
            };
            if !cfg.options.iter().any(|o| o.id == value) {
                return Err(ChatError::Invalid(match target.config_id {
                    Some(id) => format!("Unknown value for {id}: {value}"),
                    None => format!("Unknown {kind}: {value}"),
                }));
            }
            cfg.config_id.clone()
        };
        let refreshed = live
            .client
            .set_config_option(&live.acp_session_id, &config_id, value)
            .await
            .map_err(|e| ChatError::Failed(e.to_string()))?;
        let mut config = live.config.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(next) = refreshed {
            *config = next;
        } else if let Some(cfg) = config.0.iter_mut().find(|c| c.config_id == config_id) {
            // The agent did not echo its options: take our own write as the truth.
            cfg.current = value.to_string();
        }
        Ok(config.0.clone())
    }

    /// Sets the stop latch on a live chat or a handshake still in
    /// `Starting`, without awaiting ACP. Used from sync stop paths
    /// (delete/archive) before [`Self::forget`].
    pub(crate) fn latch_cancel(&self, session_id: &str) {
        let surfaces = self
            .inner
            .surfaces
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        match surfaces.chats.get(session_id) {
            Some(Entry::Live(live)) => live.cancel.store(true, Ordering::SeqCst),
            Some(Entry::Starting(starting)) => starting.cancel.store(true, Ordering::SeqCst),
            None => {}
        }
    }

    /// Drops the live chat, if any; the agent process dies with its last
    /// client reference (`kill_on_drop`).
    pub(crate) fn forget(&self, session_id: &str) {
        let mut surfaces = self
            .inner
            .surfaces
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        // A start in flight is not forgotten: it publishes (or clears)
        // its own reservation when its handshake settles.
        let removed = if let Some(Entry::Live(live)) = surfaces.chats.get(session_id) {
            // From now on the file is the history, and it lacks a chunk
            // the live history had.
            if live.diverged.load(Ordering::SeqCst) {
                live.generation.fetch_add(1, Ordering::SeqCst);
            }
            surfaces.chats.remove(session_id)
        } else {
            None
        };
        drop(surfaces);
        // Its tail is recorded now, in order, not whenever the last holder
        // drops it; and outside the surfaces lock, since it writes a file.
        if let Some(Entry::Live(live)) = removed {
            live.flush_pending();
        }
        // A fresh agent process starts at Ask, not with the last card's choice.
        self.inner
            .approvals
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .remove(session_id);
    }

    /// Records every live chat's pending delta. The daemon's shutdown
    /// calls this: it exits the process, so no `LiveChat` is dropped.
    pub(crate) fn flush_all(&self) {
        let live: Vec<Arc<LiveChat>> = self
            .inner
            .surfaces
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .chats
            .values()
            .filter_map(|e| match e {
                Entry::Live(live) => Some(live.clone()),
                Entry::Starting(_) => None,
            })
            .collect();
        for live in live {
            live.flush_pending();
        }
    }

    /// The assembled transcript: the live history when a chat is running,
    /// else what the transcript file holds.
    pub(crate) fn history(&self, session_id: &str) -> Vec<UiChunk> {
        match self.live(session_id) {
            Some(live) => live
                .history
                .lock()
                .unwrap_or_else(|e| e.into_inner())
                .chunks
                .clone(),
            None => self.load(session_id),
        }
    }

    /// The chunk at history position `n` (1-based) of the card's `epoch`.
    /// Reads only: with an agent live, the one chunk under the history lock
    /// (never `history()`, which clones them all); with none, the file, up to
    /// chunk `n` and without sealing an open turn. Blocking: call it off the
    /// async workers.
    pub(crate) fn chunk_at(
        &self,
        session_id: &str,
        epoch: &str,
        n: u64,
    ) -> Result<UiChunk, ChunkAtError> {
        if let Some(live) = self.live(session_id) {
            let history = live.history.lock().unwrap_or_else(|e| e.into_inner());
            if self.epoch(&live.generation) != epoch {
                return Err(ChunkAtError::Stale);
            }
            return usize::try_from(n)
                .ok()
                .and_then(|n| n.checked_sub(1))
                .and_then(|i| history.chunks.get(i))
                .cloned()
                .ok_or(ChunkAtError::Missing);
        }
        if self.epoch(&self.generation(session_id)) != epoch {
            return Err(ChunkAtError::Stale);
        }
        transcript::chunk_at(&self.inner.data_dir, session_id, n).ok_or(ChunkAtError::Missing)
    }

    /// The card's generation counter, made on first use.
    fn generation(&self, session_id: &str) -> Arc<AtomicU64> {
        self.inner
            .generations
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .entry(session_id.to_string())
            .or_default()
            .n
            .clone()
    }

    fn epoch(&self, generation: &AtomicU64) -> String {
        format!("{}-{}", self.inner.boot, generation.load(Ordering::SeqCst))
    }

    /// The transcript file's chunks. When the file no longer holds the
    /// last load's last chunk at its position (it was removed, cut short or
    /// written anew), positions have moved: the generation goes up.
    fn load(&self, session_id: &str) -> Vec<UiChunk> {
        let chunks = transcript::load(&self.inner.data_dir, session_id);
        let mut generations = self
            .inner
            .generations
            .lock()
            .unwrap_or_else(|e| e.into_inner());
        let card = generations.entry(session_id.to_string()).or_default();
        if let Some((count, last)) = &card.file
            && chunks.get(count - 1) != Some(last)
        {
            card.n.fetch_add(1, Ordering::SeqCst);
        }
        card.file = chunks.last().map(|last| (chunks.len(), last.clone()));
        chunks
    }

    /// What a stream sends next. With a `resume` cursor in the card's
    /// current epoch and within its history, the replay is the chunks after
    /// it; otherwise (`reset`) it is the full history. The receiver, while
    /// an agent is live, carries every chunk recorded after the replay.
    pub(crate) fn subscribe(&self, session_id: &str, resume: Option<(&str, u64)>) -> Subscription {
        let resumed = |epoch: &str, len: usize| {
            resume
                .filter(|&(e, n)| e == epoch && n <= len as u64)
                .map(|(_, n)| n)
        };
        let slice = |epoch: String, history: &[UiChunk], rx| {
            let from = resumed(&epoch, history.len());
            Subscription {
                epoch,
                reset: from.is_none(),
                from: from.unwrap_or(0),
                replay: history[from.unwrap_or(0) as usize..].to_vec(),
                rx,
            }
        };
        match self.live(session_id) {
            Some(live) => {
                // Clone and subscribe under the history lock: `record`
                // pushes, bumps the generation and broadcasts under the same
                // lock, so no chunk can fall between the replay snapshot and
                // the receiver, and the epoch matches the snapshot.
                let history = live.history.lock().unwrap_or_else(|e| e.into_inner());
                let rx = live.tx.subscribe();
                slice(self.epoch(&live.generation), &history.chunks, Some(rx))
            }
            None => {
                let history = self.load(session_id);
                let epoch = self.epoch(&self.generation(session_id));
                slice(epoch, &history, None)
            }
        }
    }
}

fn apply_event(live: &std::sync::Weak<LiveChat>, ev: &AcpEvent) {
    let Some(live) = live.upgrade() else { return };
    for chunk in to_chunks(ev) {
        live.record(chunk);
    }
    if let Some(next) = config_from_event(&live.acp_session_id, ev) {
        *live.config.lock().unwrap_or_else(|e| e.into_inner()) = next;
    }
    if let Some(status) = acp_card_status(ev)
        && let Some(board) = &live.board
    {
        crate::board::note_acp_status(&board.db, &board.events, &live.card_id, status);
    }
}

/// The options an agent's own `config_option_update` replaces ours with, or
/// `None` when it is not for this card. An agent that spawns subagents sends
/// updates for their sessions down the same pipe; those are not the card's
/// options. A payload that is not a list is ignored rather than read as
/// "no options", so a malformed update cannot empty the dialog.
fn config_from_event(acp_session_id: &str, ev: &AcpEvent) -> Option<ConfigOptions> {
    match ev {
        AcpEvent::ConfigOptions {
            session_id,
            options,
            ..
        } if session_id == acp_session_id && options.is_array() => {
            Some(parse_config_options(options))
        }
        _ => None,
    }
}

fn transcript_turn_open(chunks: &[UiChunk]) -> bool {
    let mut open = false;
    for chunk in chunks {
        match chunk {
            UiChunk::UserText { .. } => open = true,
            UiChunk::TurnEnd { .. } | UiChunk::Error { .. } => open = false,
            _ => {}
        }
    }
    open
}

/// A write or a waiter failed because the child is gone, not because the
/// agent rejected the prompt.
fn agent_gone(err: &str) -> bool {
    let lower = err.to_ascii_lowercase();
    lower.contains("acp agent exited")
        || lower.contains("broken pipe")
        || lower.contains("os error 32")
}

/// OpenCode (and peers) reject a new prompt while a prior one is still open
/// on the resumed session — often after a daemon restart mid-turn.
fn prompt_busy(err: &str) -> bool {
    err.to_ascii_lowercase()
        .contains("already has an active acp prompt")
}

/// Idle `end_turn` means the agent is waiting on the user. `completed` only
/// when the agent sends a session-end update. Cancel and other stop reasons
/// stay `in_progress` so a hook can still report them.
fn acp_card_status(ev: &AcpEvent) -> Option<&'static str> {
    match ev {
        AcpEvent::PromptEnded { stop_reason, .. } if stop_reason == "end_turn" => {
            Some("needs_input")
        }
        AcpEvent::SessionEnded { .. } => Some("completed"),
        _ => None,
    }
}

/// Starts a UI card's chat from its stored row: the board's launch for
/// `mode == "ui"` cards. Fire-and-forget — the agent comes up in the
/// background, exactly as a PTY launch does not block the status change.
pub(crate) fn launch_ui(st: &AppState, id: &str) {
    let st = st.clone();
    let id = id.to_string();
    match tokio::runtime::Handle::try_current() {
        Ok(handle) => {
            handle.spawn(async move { launch_ui_async(st, id).await });
        }
        Err(_) => {
            std::thread::spawn(move || {
                let rt = tokio::runtime::Builder::new_current_thread()
                    .enable_all()
                    .build();
                if let Ok(rt) = rt {
                    rt.block_on(launch_ui_async(st, id));
                }
            });
        }
    }
}

async fn launch_ui_async(st: AppState, id: String) {
    let info = crate::sessions::store::info(&st.db.lock().unwrap(), &id)
        .ok()
        .flatten();
    let Some(info) = info else {
        return;
    };
    if info.mode != "ui" {
        return;
    }
    // Same starting turn as PTY spawn / cleanup so ensure cannot race remove.
    let ensure = {
        let _turn = st.starting.turn(&id);
        crate::git::ensure_session_worktree(&st, &info)
    };
    if let Err(e) = ensure {
        eprintln!("chat: worktree ensure failed for {id}: {e}");
        st.chats.note_failure(&id, &e.0);
        return;
    }
    let Some(acp) = info.acp_command.filter(|c| !c.trim().is_empty()) else {
        let message = "no ACP command stored for this card";
        eprintln!("chat: UI card {id} has {message}");
        st.chats.note_failure(&id, message);
        return;
    };
    // One active agent surface per card: never over a live agent PTY.
    // A chat that is already live still falls through: `ensure_started`
    // sends `pending_prompt` once if this process has not had it.
    if st.live.lock().unwrap().contains_key(&id) {
        eprintln!("chat: refusing to start over the live PTY of {id}");
        st.chats
            .note_failure(&id, "This card already has a terminal running.");
        return;
    }
    let pending_prompt = info.pending_prompt;
    // Worktree cards start in the managed path after ensure, never a stale cwd.
    let cwd = info
        .worktree_path
        .as_deref()
        .or(info.cwd.as_deref())
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);
    if let Some(wt) = info.worktree_path.as_deref() {
        let _ = st.db.lock().unwrap().execute(
            "UPDATE sessions SET cwd = ?1 WHERE id = ?2",
            params![wt, id],
        );
    }
    match st
        .chats
        .ensure_started(&id, &acp, &cwd, pending_prompt.as_deref())
        .await
    {
        Ok(()) => {
            // The prompt has been handed to the agent; it is no longer
            // pending. `acp_command` stays, so later messages can restart
            // the chat after a daemon restart.
            if let Err(e) = st.db.lock().unwrap().execute(
                "UPDATE sessions SET pending_input = NULL, pending_prompt = NULL,
                     pending_command = NULL WHERE id = ?1",
                params![id],
            ) {
                eprintln!("chat: failed to clear pending prompt of {id}: {e}");
            }
        }
        Err(e) => {
            eprintln!("chat: failed to start UI card {id}: {e}");
            st.chats.note_failure(&id, &e.to_string());
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fake_acp_command() -> String {
        let (cmd, args) = crate::chat::acp::fake_agent();
        format!("{cmd} {}", args.join(" "))
    }

    fn test_manager() -> ChatManager {
        let unique = crate::auth::random_hex(8).unwrap_or_else(|_| "test".into());
        ChatManager::new(std::env::temp_dir().join(format!("tabsh-chats-test-{unique}")))
    }

    fn config_update(session: &str, options: serde_json::Value) -> AcpEvent {
        AcpEvent::ConfigOptions {
            session_id: session.to_string(),
            update: serde_json::json!({
                "sessionUpdate": "config_option_update",
                "configOptions": options.clone(),
            }),
            options,
        }
    }

    fn one_mode(current: &str) -> serde_json::Value {
        serde_json::json!([{
            "id": "mode", "name": "Mode", "category": "mode", "currentValue": current,
            "options": [{"value": "ask", "name": "Ask"}, {"value": "code", "name": "Code"}],
        }])
    }

    // F6.2, F6.3
    #[test]
    fn a_config_update_replaces_the_options_only_for_the_cards_own_session() {
        let own = config_update("acp-1", one_mode("code"));
        let next = config_from_event("acp-1", &own).expect("the card's own update applies");
        assert_eq!(next.mode().map(|m| m.current.as_str()), Some("code"));

        let theirs = config_update("acp-sub-2", one_mode("code"));
        assert_eq!(config_from_event("acp-1", &theirs), None);
        // Nothing but a config update changes the options.
        let other = AcpEvent::Unknown {
            session_id: "acp-1".into(),
            update: serde_json::json!({"sessionUpdate": "x"}),
        };
        assert_eq!(config_from_event("acp-1", &other), None);
    }

    #[test]
    fn a_config_update_with_no_list_leaves_the_options_alone() {
        for bad in [
            serde_json::Value::Null,
            serde_json::json!("code"),
            serde_json::json!({"id": "mode"}),
        ] {
            assert_eq!(
                config_from_event("acp-1", &config_update("acp-1", bad)),
                None
            );
        }
        // An agent that now has no options says so with an empty list.
        let empty = config_from_event("acp-1", &config_update("acp-1", serde_json::json!([])));
        assert_eq!(empty, Some(ConfigOptions::default()));
    }

    fn user_texts(chunks: &[UiChunk]) -> Vec<String> {
        chunks
            .iter()
            .filter_map(|c| match c {
                UiChunk::UserText { text, .. } => Some(text.clone()),
                _ => None,
            })
            .collect()
    }

    fn all_text(chunks: &[UiChunk]) -> String {
        chunks
            .iter()
            .filter_map(|c| serde_json::to_value(c).ok())
            .filter_map(|v| v["text"].as_str().map(str::to_string))
            .collect()
    }

    #[tokio::test]
    async fn concurrent_starts_spawn_one_agent_and_dispatch_both_prompts() {
        let chats = test_manager();
        let cmd = fake_acp_command();
        let cwd = Path::new("/tmp");
        let (a, b) = tokio::join!(
            chats.start("card-1", &cmd, cwd, Some("one")),
            chats.start("card-1", &cmd, cwd, Some("two")),
        );
        a.unwrap();
        b.unwrap();
        assert!(chats.is_live("card-1"));

        // Both prompts answered by the one agent; neither dropped, neither doubled.
        let deadline = std::time::Instant::now() + Duration::from_secs(15);
        loop {
            let history = chats.history("card-1");
            let text = all_text(&history);
            if text.contains("fake reply: one") && text.contains("fake reply: two") {
                let mut sent = user_texts(&history);
                sent.sort();
                assert_eq!(sent, vec!["one".to_string(), "two".to_string()]);
                break;
            }
            assert!(std::time::Instant::now() < deadline, "history: {text}");
            tokio::time::sleep(Duration::from_millis(50)).await;
        }
        chats.forget("card-1");
    }

    #[tokio::test]
    async fn pty_claim_blocks_chat_start_until_released() {
        let chats = test_manager();
        assert_eq!(chats.try_claim_pty("card-p"), PtyClaim::Acquired);
        assert_eq!(chats.try_claim_pty("card-p"), PtyClaim::AlreadyPty);
        let cmd = fake_acp_command();
        let err = chats
            .start("card-p", &cmd, Path::new("/tmp"), Some("hi"))
            .await
            .unwrap_err();
        assert!(matches!(err, ChatError::Conflict(_)), "start: {err}");
        assert!(!chats.is_live_or_starting("card-p"), "no chat reserved");
        chats.release_pty("card-p");
        assert!(!chats.pty_claimed("card-p"));
        chats
            .start("card-p", &cmd, Path::new("/tmp"), Some("hi"))
            .await
            .unwrap();
        assert!(chats.is_live("card-p"));
        // And while the chat is live, the PTY claim loses.
        assert_eq!(chats.try_claim_pty("card-p"), PtyClaim::BlockedByChat);
        chats.forget("card-p");
        assert_eq!(chats.try_claim_pty("card-p"), PtyClaim::Acquired);
        chats.release_pty("card-p");
    }

    // The race itself: a PTY claim and a chat start released at the
    // same instant must produce exactly one winner, every time.
    #[tokio::test]
    async fn concurrent_pty_claim_and_chat_start_have_one_winner() {
        let chats = test_manager();
        let cmd = fake_acp_command();
        for n in 0..16 {
            let id = format!("race-{n}");
            let barrier = Arc::new(tokio::sync::Barrier::new(2));
            let claim = {
                let chats = chats.clone();
                let barrier = barrier.clone();
                let id = id.clone();
                tokio::spawn(async move {
                    barrier.wait().await;
                    chats.try_claim_pty(&id)
                })
            };
            let start = {
                let chats = chats.clone();
                let barrier = barrier.clone();
                let cmd = cmd.clone();
                let id = id.clone();
                tokio::spawn(async move {
                    barrier.wait().await;
                    chats.start(&id, &cmd, Path::new("/tmp"), None).await
                })
            };
            let claim = claim.await.unwrap();
            let started = start.await.unwrap();
            match claim {
                PtyClaim::Acquired | PtyClaim::AlreadyPty => {
                    assert!(
                        matches!(started, Err(ChatError::Conflict(_))),
                        "PTY claimed {id} but chat also started: {started:?}"
                    );
                    assert!(!chats.is_live(&id));
                    chats.release_pty(&id);
                }
                PtyClaim::BlockedByChat => {
                    started.unwrap_or_else(|e| panic!("chat won {id} but failed: {e}"));
                    assert!(chats.is_live(&id));
                    chats.forget(&id);
                }
            }
            assert!(!chats.is_live_or_starting(&id) && !chats.pty_claimed(&id));
        }
    }

    #[tokio::test]
    async fn failed_start_clears_the_reservation() {
        let chats = test_manager();
        assert!(
            chats
                .start(
                    "card-x",
                    "/nonexistent-agent-xyz acp",
                    Path::new("/tmp"),
                    Some("hi")
                )
                .await
                .is_err()
        );
        assert!(!chats.is_live_or_starting("card-x"));
        // A later start with a working command succeeds on the same card.
        let cmd = fake_acp_command();
        chats
            .start("card-x", &cmd, Path::new("/tmp"), Some("hi"))
            .await
            .unwrap();
        assert!(chats.is_live("card-x"));
        chats.forget("card-x");
    }

    // F2: deltas merge into 50 ms batches. These drive `LiveChat::record`
    // on a live fake agent with tokio's clock paused after the handshake.

    async fn live_chat(chats: &ChatManager, id: &str) -> Arc<LiveChat> {
        chats
            .start(id, &fake_acp_command(), Path::new("/tmp"), None)
            .await
            .unwrap();
        chats.live(id).unwrap()
    }

    fn text(live: &LiveChat, t: &str) -> UiChunk {
        UiChunk::TextDelta {
            session_id: live.acp_session_id.clone(),
            text: t.into(),
        }
    }

    fn text_for(t: &str) -> UiChunk {
        UiChunk::TextDelta {
            session_id: "fake-session-1".into(),
            text: t.into(),
        }
    }

    fn thought(live: &LiveChat, t: &str) -> UiChunk {
        UiChunk::ThoughtDelta {
            session_id: live.acp_session_id.clone(),
            text: t.into(),
        }
    }

    fn tool(live: &LiveChat, n: usize) -> UiChunk {
        UiChunk::ToolCall {
            session_id: live.acp_session_id.clone(),
            tool_call: serde_json::json!({ "toolCallId": format!("t{n}") }),
        }
    }

    /// The transcript file, line by line, as written (no sealing).
    fn file(chats: &ChatManager, id: &str) -> Vec<UiChunk> {
        std::fs::read_to_string(chats.transcript_path(id))
            .unwrap_or_default()
            .lines()
            .map(|l| serde_json::from_str(l).unwrap())
            .collect()
    }

    fn drain(rx: &mut broadcast::Receiver<UiChunk>) -> Vec<UiChunk> {
        std::iter::from_fn(|| rx.try_recv().ok()).collect()
    }

    async fn wait(ms: u64) {
        tokio::time::sleep(Duration::from_millis(ms)).await;
    }

    /// History, file and stream all hold exactly `want`.
    fn assert_recorded(
        chats: &ChatManager,
        id: &str,
        rx: &mut broadcast::Receiver<UiChunk>,
        want: &[UiChunk],
    ) {
        assert_eq!(chats.history(id), want, "history");
        assert_eq!(file(chats, id), want, "file");
        assert_eq!(drain(rx), want, "stream");
    }

    #[tokio::test]
    async fn deltas_within_the_window_are_recorded_as_one_merged_delta() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-1").await;
        tokio::time::pause();
        let mut rx = live.tx.subscribe();
        live.record(text(&live, "a"));
        wait(20).await;
        live.record(text(&live, "b"));
        wait(20).await;
        live.record(text(&live, "c"));
        // Sleeps round up to the next millisecond: keep clear of 50.
        wait(5).await;
        assert_recorded(&chats, "merge-1", &mut rx, &[]);
        wait(15).await;
        assert_recorded(&chats, "merge-1", &mut rx, &[text(&live, "abc")]);
        chats.forget("merge-1");
    }

    // The window is fixed at the first pending delta: one that arrives
    // after it closed starts the next batch rather than extending it.
    #[tokio::test]
    async fn the_window_starts_at_the_first_pending_delta() {
        let chats = test_manager();
        let kinds: [fn(&LiveChat, &str) -> UiChunk; 2] = [text, thought];
        for (n, kind) in kinds.into_iter().enumerate() {
            let id = format!("merge-2-{n}");
            let live = live_chat(&chats, &id).await;
            tokio::time::pause();
            let mut rx = live.tx.subscribe();
            for t in ["a", "b", "c", "d"] {
                live.record(kind(&live, t));
                wait(20).await;
            }
            wait(100).await;
            assert_recorded(
                &chats,
                &id,
                &mut rx,
                &[kind(&live, "abc"), kind(&live, "d")],
            );
            chats.forget(&id);
            tokio::time::resume();
        }
    }

    // A window closed early by another chunk leaves no timer behind that
    // would cut the next delta's own window short.
    #[tokio::test]
    async fn a_window_closed_early_does_not_shorten_the_next_one() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-9").await;
        tokio::time::pause();
        let mut rx = live.tx.subscribe();
        live.record(text(&live, "a"));
        wait(30).await;
        live.record(tool(&live, 1));
        wait(10).await;
        live.record(text(&live, "b"));
        wait(15).await;
        assert_recorded(
            &chats,
            "merge-9",
            &mut rx,
            &[text(&live, "a"), tool(&live, 1)],
        );
        wait(40).await;
        assert_eq!(drain(&mut rx), [text(&live, "b")]);
        assert_eq!(chats.history("merge-9").len(), 3);
        chats.forget("merge-9");
    }

    #[tokio::test]
    async fn a_lone_delta_is_recorded_after_50_ms() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-3").await;
        tokio::time::pause();
        let mut rx = live.tx.subscribe();
        live.record(text(&live, "alone"));
        wait(45).await;
        assert_recorded(&chats, "merge-3", &mut rx, &[]);
        wait(10).await;
        assert_recorded(&chats, "merge-3", &mut rx, &[text(&live, "alone")]);
        chats.forget("merge-3");
    }

    #[tokio::test]
    async fn text_and_thought_deltas_are_never_merged_together() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-4").await;
        tokio::time::pause();
        let mut rx = live.tx.subscribe();
        live.record(thought(&live, "th"));
        live.record(thought(&live, "ink"));
        live.record(text(&live, "say"));
        live.record(text(&live, "ing"));
        live.record(thought(&live, "more"));
        assert_recorded(
            &chats,
            "merge-4",
            &mut rx,
            &[thought(&live, "think"), text(&live, "saying")],
        );
        wait(60).await;
        assert_eq!(drain(&mut rx), [thought(&live, "more")], "stream");
        let want = [
            thought(&live, "think"),
            text(&live, "saying"),
            thought(&live, "more"),
        ];
        assert_eq!(chats.history("merge-4"), want, "history");
        assert_eq!(file(&chats, "merge-4"), want, "file");
        chats.forget("merge-4");
    }

    // F2.2, from the event pump's own task: every other kind of chunk
    // records the pending delta first.
    #[tokio::test]
    async fn any_other_chunk_records_the_pending_delta_first() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-5").await;
        tokio::time::pause();
        let sid = live.acp_session_id.clone();
        let others = [
            tool(&live, 1),
            UiChunk::ToolCallUpdate {
                session_id: sid.clone(),
                tool_call: serde_json::json!({ "toolCallId": "t1" }),
            },
            UiChunk::Plan {
                session_id: sid.clone(),
                entries: serde_json::json!([]),
            },
            UiChunk::Permission {
                session_id: sid.clone(),
                request_id: "9".into(),
                tool_call: serde_json::json!({}),
                options: serde_json::json!([]),
            },
            UiChunk::Unknown {
                session_id: sid.clone(),
                update: serde_json::json!({}),
            },
            UiChunk::TurnEnd {
                session_id: sid.clone(),
                stop_reason: "end_turn".into(),
            },
            UiChunk::Error {
                message: "boom".into(),
            },
        ];
        let mut rx = live.tx.subscribe();
        let mut want = Vec::new();
        let kinds: [fn(&LiveChat, &str) -> UiChunk; 2] = [text, thought];
        for kind in kinds {
            for (n, other) in others.iter().enumerate() {
                live.record(kind(&live, &format!("before {n}")));
                live.record(other.clone());
                let pair = [kind(&live, &format!("before {n}")), other.clone()];
                assert_eq!(drain(&mut rx), pair, "stream");
                want.extend(pair);
                assert_eq!(chats.history("merge-5"), want, "history");
                assert_eq!(file(&chats, "merge-5"), want, "file");
            }
        }
        chats.forget("merge-5");
    }

    // F2.2, from other tasks: `answer`, `dispatch` and `note_agent_exit`
    // record their chunk behind the pending delta, never ahead of it.
    #[tokio::test]
    async fn chunks_from_other_tasks_follow_the_pending_delta() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-6").await;
        tokio::time::pause();
        let sid = live.acp_session_id.clone();
        let mut rx = live.tx.subscribe();

        live.record(text(&live, "one"));
        assert!(chats.history("merge-6").is_empty(), "\"one\" is pending");
        chats
            .answer("merge-6", "no-such-request", true, None)
            .await
            .unwrap();
        live.record(text(&live, "two"));
        assert_eq!(chats.history("merge-6").len(), 2, "\"two\" is pending");
        chats.dispatch(&live, "hi");
        let history = chats.history("merge-6");
        assert_eq!(
            history,
            vec![
                text(&live, "one"),
                UiChunk::PermissionAnswered {
                    session_id: sid.clone(),
                    request_id: "no-such-request".into(),
                    allow: true,
                },
                text(&live, "two"),
                UiChunk::UserText {
                    session_id: sid.clone(),
                    text: "hi".into(),
                },
            ]
        );

        live.record(text(&live, "three"));
        assert_eq!(file(&chats, "merge-6"), history, "\"three\" is pending");
        chats.note_agent_exit("merge-6");
        let file = file(&chats, "merge-6");
        assert_eq!(file[..history.len()], history[..]);
        assert_eq!(
            file[history.len()..],
            [
                text(&live, "three"),
                UiChunk::Error {
                    message: "ACP agent exited".into(),
                },
            ]
        );
        assert_eq!(drain(&mut rx), file, "stream");
    }

    // F2.2: a prompt failure is recorded from the prompt's own task, behind
    // a delta still pending when it arrives. Real time: the failure comes
    // over the agent's stdio.
    #[tokio::test]
    async fn a_prompt_failure_follows_the_pending_delta() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-10").await;
        chats.dispatch(&live, "fail-prompt");
        live.record(text(&live, "pending"));
        let deadline = std::time::Instant::now() + Duration::from_secs(5);
        let history = loop {
            let history = chats.history("merge-10");
            if matches!(history.last(), Some(UiChunk::Error { .. })) {
                break history;
            }
            assert!(std::time::Instant::now() < deadline, "history: {history:?}");
            tokio::time::sleep(Duration::from_millis(5)).await;
        };
        assert!(
            matches!(&history[..], [UiChunk::UserText { .. }, d, UiChunk::Error { .. }] if *d == text(&live, "pending")),
            "history: {history:?}"
        );
        assert_eq!(file(&chats, "merge-10"), history);
        chats.forget("merge-10");
    }

    // F2.2: with timer flushes and records racing on several threads, the
    // file is written in the history's order and no task's chunk is lost,
    // doubled or reordered. Half the tasks stream deltas a millisecond
    // apart, so timers fire while the other half record tool calls.
    #[tokio::test(flavor = "multi_thread", worker_threads = 4)]
    async fn the_file_keeps_the_history_order_under_concurrent_records() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-7").await;
        const EACH: usize = 150;
        let tasks: Vec<_> = (0..8)
            .map(|t| {
                let live = live.clone();
                tokio::spawn(async move {
                    for n in 0..EACH {
                        if t % 2 == 0 {
                            live.record(text(&live, &format!("{t}.{n} ")));
                        } else {
                            live.record(tool(&live, t * 1000 + n));
                        }
                        tokio::time::sleep(Duration::from_millis(1)).await;
                    }
                })
            })
            .collect();
        for task in tasks {
            task.await.unwrap();
        }
        tokio::time::sleep(Duration::from_millis(120)).await;
        let history = chats.history("merge-7");
        assert_eq!(file(&chats, "merge-7"), history);
        assert!(
            history.len() < 8 * EACH,
            "some deltas merged: {}",
            history.len()
        );
        let words = all_text(&history);
        let tools: Vec<usize> = history
            .iter()
            .filter_map(|c| match c {
                UiChunk::ToolCall { tool_call, .. } => tool_call["toolCallId"]
                    .as_str()
                    .and_then(|id| id[1..].parse().ok()),
                _ => None,
            })
            .collect();
        let expected: Vec<usize> = (0..EACH).collect();
        for t in 0..8usize {
            let seen: Vec<usize> = if t % 2 == 0 {
                let prefix = format!("{t}.");
                words
                    .split_whitespace()
                    .filter_map(|w| w.strip_prefix(&prefix)?.parse().ok())
                    .collect()
            } else {
                tools
                    .iter()
                    .filter(|id| *id / 1000 == t)
                    .map(|id| id % 1000)
                    .collect()
            };
            assert_eq!(seen, expected, "task {t}");
        }
        chats.forget("merge-7");
    }

    // A chat forgotten mid-window (delete, archive) records its tail at
    // once, in order, even while another task still holds the chat.
    #[tokio::test]
    async fn forgetting_a_chat_records_its_pending_delta_first() {
        let chats = test_manager();
        let live = live_chat(&chats, "merge-8").await;
        tokio::time::pause();
        let mut rx = live.tx.subscribe();
        live.record(text(&live, "tail"));
        chats.forget("merge-8");
        let want = [text(&live, "tail")];
        assert_eq!(drain(&mut rx), want, "stream");
        assert_eq!(file(&chats, "merge-8"), want, "file");
        assert_eq!(*live.history.lock().unwrap().chunks, want, "history");

        // A delta recorded into the forgotten chat still reaches the file
        // when the last holder lets it go.
        live.record(text(&live, "late"));
        drop(live);
        assert_eq!(
            file(&chats, "merge-8"),
            [text_for("tail"), text_for("late")]
        );
    }

    // The daemon's shutdown exits the process, so no destructor runs: it
    // records every live chat's pending delta first.
    #[tokio::test]
    async fn flush_all_records_every_pending_delta() {
        let chats = test_manager();
        let one = live_chat(&chats, "merge-11").await;
        let two = live_chat(&chats, "merge-12").await;
        tokio::time::pause();
        one.record(text(&one, "one"));
        two.record(thought(&two, "two"));
        chats.flush_all();
        assert_eq!(file(&chats, "merge-11"), [text(&one, "one")]);
        assert_eq!(file(&chats, "merge-12"), [thought(&two, "two")]);
        assert_eq!(chats.history("merge-11"), [text(&one, "one")]);
        chats.forget("merge-11");
        chats.forget("merge-12");
    }

    // A merged delta is recorded like any other chunk: when its append
    // fails, whether its timer, `flush_all` or `forget` flushed it, the
    // card's generation goes up so earlier cursors are not honoured.
    #[tokio::test]
    async fn a_flushed_delta_whose_append_fails_bumps_the_generation() {
        use std::os::unix::fs::PermissionsExt;
        for (n, flush) in ["timer", "flush_all", "forget"].into_iter().enumerate() {
            let chats = test_manager();
            let id = format!("merge-1{}", n + 3);
            let live = live_chat(&chats, &id).await;
            // A chunk recorded at once makes the file; then appends fail.
            live.record(tool(&live, 1));
            let path = chats.transcript_path(&id);
            let writable = std::fs::metadata(&path).unwrap().permissions();
            std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o444)).unwrap();
            let before = chats.subscribe(&id, None).epoch;
            live.record(text(&live, flush));
            assert_eq!(chats.subscribe(&id, None).epoch, before, "{flush}: pending");
            match flush {
                "timer" => wait(120).await,
                "flush_all" => chats.flush_all(),
                _ => chats.forget(&id),
            }
            assert_ne!(chats.subscribe(&id, None).epoch, before, "{flush}");
            assert_eq!(
                live.history.lock().unwrap().chunks.last(),
                Some(&text(&live, flush)),
                "{flush}: recorded"
            );
            std::fs::set_permissions(&path, writable).unwrap();
            chats.forget(&id);
        }
    }

    fn said(text: &str) -> UiChunk {
        UiChunk::TextDelta {
            session_id: "acp-1".into(),
            text: text.into(),
        }
    }

    async fn wait_for(chats: &ChatManager, id: &str, needle: &str) {
        let deadline = std::time::Instant::now() + Duration::from_secs(15);
        while !all_text(&chats.history(id)).contains(needle) {
            assert!(
                std::time::Instant::now() < deadline,
                "no {needle:?} in {}",
                all_text(&chats.history(id))
            );
            tokio::time::sleep(Duration::from_millis(50)).await;
        }
    }

    // F1.5: positions mean the same chunks for as long as this daemon runs,
    // so the epoch holds across loads; a restart must not honour old cursors.
    #[test]
    fn a_card_keeps_its_epoch_across_loads_and_a_new_daemon_run_changes_it() {
        let dir = crate::test_support::scratch();
        transcript::append(&dir, "card-e", &said("a")).unwrap();
        let chats = ChatManager::new(dir.clone());
        let one = chats.subscribe("card-e", None).epoch;
        let two = chats.subscribe("card-e", None).epoch;
        assert!(!one.is_empty() && !one.contains(':'), "epoch {one:?}");
        assert_eq!(one, two, "two loads in one run share an epoch");
        let restarted = ChatManager::new(dir);
        assert_ne!(restarted.subscribe("card-e", None).epoch, one);
    }

    // F1.3: the epoch is the same whether or not the card's agent is live.
    #[tokio::test]
    async fn a_card_keeps_its_epoch_while_its_agent_starts_and_stops() {
        let chats = test_manager();
        let idle = chats.subscribe("card-l", None).epoch;
        assert!(!idle.is_empty());
        chats
            .start("card-l", &fake_acp_command(), Path::new("/tmp"), Some("hi"))
            .await
            .unwrap();
        wait_for(&chats, "card-l", "fake reply: hi").await;
        assert_eq!(chats.subscribe("card-l", None).epoch, idle, "live");
        chats.forget("card-l");
        assert_eq!(chats.subscribe("card-l", None).epoch, idle, "stopped");
    }

    // X2.6, X2.7, X2.9: one chunk by position, in the card's current epoch
    // only; with no agent the file is read, and nothing is written.
    #[test]
    fn chunk_at_reads_a_position_of_the_current_epoch_from_the_file() {
        let dir = crate::test_support::scratch();
        transcript::append(&dir, "card-c", &said("a")).unwrap();
        transcript::append(&dir, "card-c", &said("b")).unwrap();
        let chats = ChatManager::new(dir.clone());
        let epoch = chats.subscribe("card-c", None).epoch;
        let before = std::fs::read(chats.transcript_path("card-c")).unwrap();
        assert_eq!(chats.chunk_at("card-c", &epoch, 2), Ok(said("b")));
        assert_eq!(
            chats.chunk_at("card-c", &epoch, 0),
            Err(ChunkAtError::Missing)
        );
        assert_eq!(
            chats.chunk_at("card-c", &epoch, 3),
            Err(ChunkAtError::Missing)
        );
        assert_eq!(
            chats.chunk_at("card-c", "other-0", 1),
            Err(ChunkAtError::Stale),
            "a stale epoch is told apart from a missing position"
        );
        assert_eq!(
            chats.chunk_at("nobody", &chats.subscribe("nobody", None).epoch, 1),
            Err(ChunkAtError::Missing)
        );
        assert_eq!(
            std::fs::read(chats.transcript_path("card-c")).unwrap(),
            before
        );
    }

    // X2.6: with an agent live, the position is in the live history.
    #[tokio::test]
    async fn chunk_at_reads_a_live_chats_history_by_position() {
        let chats = test_manager();
        chats
            .start("card-q", &fake_acp_command(), Path::new("/tmp"), Some("hi"))
            .await
            .unwrap();
        wait_for(&chats, "card-q", "fake reply: hi").await;
        let epoch = chats.subscribe("card-q", None).epoch;
        let history = chats.history("card-q");
        assert!(!history.is_empty());
        for (i, chunk) in history.iter().enumerate() {
            assert_eq!(
                chats.chunk_at("card-q", &epoch, i as u64 + 1).as_ref(),
                Ok(chunk)
            );
        }
        let past = history.len() as u64 + 1;
        assert_eq!(
            chats.chunk_at("card-q", &epoch, past),
            Err(ChunkAtError::Missing)
        );
        assert_eq!(
            chats.chunk_at("card-q", "old-0", 1),
            Err(ChunkAtError::Stale)
        );
    }

    // F1.1: a chunk that never reached the file shifts every later position
    // against it, so cursors from before the failure must not be honoured.
    #[tokio::test]
    async fn a_failed_transcript_append_bumps_the_generation() {
        let chats = test_manager();
        chats
            .start("card-f", &fake_acp_command(), Path::new("/tmp"), Some("hi"))
            .await
            .unwrap();
        wait_for(&chats, "card-f", "fake reply: hi").await;
        let before = chats.subscribe("card-f", None).epoch;
        // The file stays, but read-only: every append now fails.
        use std::os::unix::fs::PermissionsExt;
        let path = chats.transcript_path("card-f");
        let writable = std::fs::metadata(&path).unwrap().permissions();
        std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o444)).unwrap();
        chats.send_message("card-f", "again").await.unwrap();
        wait_for(&chats, "card-f", "fake reply: again").await;
        let during = chats.subscribe("card-f", None).epoch;
        assert_ne!(during, before, "a failed append bumps the generation");
        chats.forget("card-f");
        std::fs::set_permissions(&path, writable).unwrap();
        assert_ne!(
            chats.subscribe("card-f", None).epoch,
            during,
            "the file is behind the live history it replaced"
        );
    }

    // F1.1: a transcript removed or written anew holds other chunks at the
    // same positions.
    #[test]
    fn a_removed_or_recreated_transcript_bumps_the_generation() {
        let dir = crate::test_support::scratch();
        let chats = ChatManager::new(dir.clone());
        let path = transcript::path(&dir, "card-r");
        let epoch = || chats.subscribe("card-r", None).epoch;
        transcript::append(&dir, "card-r", &said("a")).unwrap();
        transcript::append(&dir, "card-r", &said("b")).unwrap();
        let first = epoch();
        // Written anew between two loads, longer than before.
        std::fs::remove_file(&path).unwrap();
        for text in ["c", "d", "e"] {
            transcript::append(&dir, "card-r", &said(text)).unwrap();
        }
        let rewritten = epoch();
        assert_ne!(rewritten, first, "written anew");
        transcript::append(&dir, "card-r", &said("f")).unwrap();
        assert_eq!(epoch(), rewritten, "an append keeps the epoch");
        std::fs::remove_file(&path).unwrap();
        let removed = epoch();
        assert_ne!(removed, rewritten, "removed");
        transcript::append(&dir, "card-r", &said("g")).unwrap();
        assert_eq!(epoch(), removed, "a history grown from empty keeps it");
    }

    // F1.2: positions in the file are positions in the live history, so
    // chunks recorded from several tasks at once land in the same order in
    // both.
    #[tokio::test]
    async fn concurrent_records_keep_the_file_in_the_history_order() {
        let chats = test_manager();
        chats
            .start("card-o", &fake_acp_command(), Path::new("/tmp"), Some("hi"))
            .await
            .unwrap();
        wait_for(&chats, "card-o", "fake reply: hi").await;
        let live = chats.live("card-o").unwrap();
        let writers: Vec<_> = (0..8)
            .map(|w| {
                let live = live.clone();
                std::thread::spawn(move || {
                    for n in 0..50 {
                        live.record(said(&format!("{w}-{n}")));
                    }
                })
            })
            .collect();
        for writer in writers {
            writer.join().unwrap();
        }
        let history = chats.history("card-o");
        chats.forget("card-o");
        assert_eq!(transcript::load(&chats.inner.data_dir, "card-o"), history);
    }
}
