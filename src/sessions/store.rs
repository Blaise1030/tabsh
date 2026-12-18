//! The SQLite database: which sessions exist, their saved scrollback and cwd.

use super::{CardPr, Session, SessionInfo, pty::process_cwd};
use crate::{AppState, error::BoxError};
use rusqlite::{Connection, OptionalExtension, params};
use std::sync::{
    Arc, Mutex,
    atomic::{AtomicU64, Ordering},
};

/// Makes the database, which holds device tokens, readable by its owner only.
/// SQLite gives the journal files it creates the database's mode; ones left
/// from an earlier run are fixed here.
fn owner_only(path: &str) -> Result<(), BoxError> {
    use std::os::unix::fs::{OpenOptionsExt, PermissionsExt};
    std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .mode(0o600)
        .open(path)?;
    for file in [
        path.to_owned(),
        format!("{path}-wal"),
        format!("{path}-shm"),
    ] {
        match std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o600)) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(e.into()),
            _ => {}
        }
    }
    Ok(())
}

pub(crate) fn open_db(path: &str) -> Result<Connection, BoxError> {
    if let Some(dir) = std::path::Path::new(path).parent() {
        std::fs::create_dir_all(dir)?;
    }
    if path != ":memory:" {
        owner_only(path)?;
    }
    let conn = Connection::open(path)?;
    conn.execute_batch(
        "PRAGMA journal_mode = WAL;
         CREATE TABLE IF NOT EXISTS sessions (
             id         TEXT PRIMARY KEY,
             name       TEXT NOT NULL,
             position   INTEGER NOT NULL,
             cwd        TEXT,
             scrollback BLOB NOT NULL DEFAULT x'',
             updated_at INTEGER NOT NULL DEFAULT (unixepoch())
         );
         -- UI preferences (theme, font, ...) as one JSON object; the page owns its shape.
         CREATE TABLE IF NOT EXISTS settings (
             id    INTEGER PRIMARY KEY CHECK (id = 1),
             value TEXT NOT NULL
         );
         -- Whether tabsh is shared with other devices.
         CREATE TABLE IF NOT EXISTS remote (
             id      INTEGER PRIMARY KEY CHECK (id = 1),
             enabled INTEGER NOT NULL DEFAULT 0
         );
         -- One row per device that may connect, by its own token.
         CREATE TABLE IF NOT EXISTS devices (
             id        TEXT PRIMARY KEY,
             name      TEXT NOT NULL,
             token     TEXT NOT NULL UNIQUE,
             created   INTEGER NOT NULL DEFAULT (unixepoch()),
             last_seen INTEGER
         );
         -- The repos added on the Factory page; the daemon runs a factory for each.
         -- The clone's path is derived: <repos folder>/<owner>/<name>.
         CREATE TABLE IF NOT EXISTS factory_repos (
             repo     TEXT PRIMARY KEY,
             added_at INTEGER NOT NULL
         );",
    )?;
    crate::board::migrate(&conn)?;
    migrate_card_prs(&conn)?;
    migrate_card_tags(&conn)?;
    Ok(conn)
}

/// Write scrollback and cwd of every session whose output changed.
///
/// Each session's scrollback is copied out under its `output` lock alone, and
/// the database is locked only for that session's write: never while waiting
/// on a busy shell's output, nor across every session's copy, so hooks,
/// status changes and the session list don't queue behind a flush.
///
/// Whole flushes run one at a time: the shutdown flush waits for a periodic
/// one still holding a copy it has yet to write.
pub(crate) fn flush(state: &AppState) {
    static FLUSHING: Mutex<()> = Mutex::new(());
    let _turn = FLUSHING.lock().unwrap_or_else(|e| e.into_inner());
    let live: Vec<(String, Arc<Session>)> = state
        .live
        .lock()
        .unwrap()
        .iter()
        .map(|(id, s)| (id.clone(), s.clone()))
        .collect();
    for (id, session) in live {
        if let Some(scrollback) = take_dirty(&session) {
            save(state, &id, &session, scrollback);
        }
    }
}

/// A copy of the session's scrollback if it changed since the last flush,
/// taken under its `output` lock alone.
fn take_dirty(session: &Session) -> Option<Vec<u8>> {
    let mut out = session.output.lock().unwrap();
    if !out.dirty {
        return None;
    }
    out.dirty = false;
    Some(out.scrollback_bytes())
}

/// Writes one session's copied scrollback and its cwd, holding `db` for that
/// write alone. A session being restarted is skipped: `restart` flags it
/// before saving its newer screen, so this copy is stale. A failed write
/// leaves the session dirty for the next flush.
fn save(state: &AppState, id: &str, session: &Session, scrollback: Vec<u8>) {
    let cwd = session.pid.and_then(process_cwd);
    let saved = {
        let db = state.db.lock().unwrap();
        if session.restarting.load(Ordering::SeqCst) {
            return;
        }
        db.execute(
            "UPDATE sessions SET scrollback = ?1, cwd = COALESCE(?2, cwd), updated_at = unixepoch()
             WHERE id = ?3",
            params![scrollback, cwd, id],
        )
    };
    if let Err(e) = saved {
        eprintln!("failed to save session {id}: {e}");
        session.output.lock().unwrap().dirty = true;
    }
}

/// The columns `SessionInfo` is read from, in `info_row`'s order.
pub(crate) const INFO_COLUMNS: &str =
    "id, name, status, status_at, note, cwd, pinned, pending_prompt, pending_command,
     COALESCE(pending_command, resume_command), parent, mode, acp_command,
     repo_root, worktree_path, branch, cleanup_note,
     factory_repo, factory_issue, factory_stage";

pub(crate) fn info_row(r: &rusqlite::Row) -> rusqlite::Result<SessionInfo> {
    Ok(SessionInfo {
        id: r.get(0)?,
        name: r.get(1)?,
        status: r.get(2)?,
        status_at: r.get(3)?,
        note: r.get(4)?,
        cwd: r.get(5)?,
        pinned: r.get(6)?,
        pending_prompt: r.get(7)?,
        pending_command: r.get(8)?,
        agent_command: r.get(9)?,
        parent: r.get(10)?,
        mode: r.get(11)?,
        acp_command: r.get(12)?,
        repo_root: r.get(13)?,
        worktree_path: r.get(14)?,
        branch: r.get(15)?,
        pr_url: None,
        pr_state: None,
        cleanup_note: r.get(16)?,
        prs: Vec::new(),
        tags: Vec::new(),
        factory_repo: r.get(17)?,
        factory_issue: r.get(18)?,
        factory_stage: r.get(19)?,
    })
}

/// One session as the tab strip and the board see it.
pub(crate) fn info(db: &Connection, id: &str) -> rusqlite::Result<Option<SessionInfo>> {
    let Some(mut info) = db
        .query_row(
            &format!("SELECT {INFO_COLUMNS} FROM sessions WHERE id = ?1"),
            params![id],
            info_row,
        )
        .optional()?
    else {
        return Ok(None);
    };
    info.set_prs(prs(db, id)?);
    info.tags = tags(db, id)?;
    Ok(Some(info))
}

/// What a new session starts as.
pub(crate) struct NewCard<'a> {
    pub(crate) cwd: Option<&'a str>,
    /// `None`: the next free "Terminal N".
    pub(crate) name: Option<&'a str>,
    pub(crate) status: &'a str,
    /// Typed into the shell once the card is In progress and it runs.
    pub(crate) pending: Option<&'a str>,
    /// Handed to that shell as `TABSH_PROMPT`.
    pub(crate) prompt: Option<&'a str>,
    /// The launch template `pending` was built from (`launch_line`'s input),
    /// so an edit of the prompt can prefill the card's agent.
    pub(crate) command: Option<&'a str>,
    /// The name was chosen by the user: shell titles don't replace it.
    pub(crate) pinned: bool,
    /// How its agent's conversation is reopened after a restart, with
    /// `{session}` for the id its hooks report.
    pub(crate) resume: Option<&'a str>,
    /// The agent's conversation, when tabsh chose it (`{session}` in the
    /// startup command), and the line that resumes it.
    pub(crate) agent_session: Option<&'a str>,
    pub(crate) resume_input: Option<&'a str>,
    /// The card this row is a side terminal of. None for a card.
    pub(crate) parent: Option<&'a str>,
    /// `"tui"` or `"ui"`.
    pub(crate) mode: &'a str,
    /// The provider's ACP command for a `"ui"` card, stored at create so
    /// the daemon can start (and restart) the chat without the page.
    pub(crate) acp_command: Option<&'a str>,
    /// The model New card picked for a `"ui"` card (a plain id), until its
    /// agent first starts on it.
    pub(crate) agent_model: Option<&'a str>,
    pub(crate) repo_root: Option<&'a str>,
    pub(crate) worktree_path: Option<&'a str>,
    pub(crate) branch: Option<&'a str>,
    pub(crate) cleanup_note: Option<&'a str>,
    /// The factory feature this card serves; see `SessionInfo`.
    pub(crate) factory_repo: Option<&'a str>,
    pub(crate) factory_issue: Option<i64>,
    pub(crate) factory_stage: Option<&'a str>,
}

impl Default for NewCard<'_> {
    fn default() -> Self {
        NewCard {
            cwd: None,
            name: None,
            status: "backlog",
            pending: None,
            prompt: None,
            command: None,
            pinned: false,
            resume: None,
            agent_session: None,
            resume_input: None,
            parent: None,
            mode: "tui",
            acp_command: None,
            agent_model: None,
            repo_root: None,
            worktree_path: None,
            branch: None,
            cleanup_note: None,
            factory_repo: None,
            factory_issue: None,
            factory_stage: None,
        }
    }
}

/// Lowest `Terminal N` not used by `parent`'s side terminals.
pub(super) fn next_side_name(db: &Connection, parent: &str) -> rusqlite::Result<String> {
    let names: Vec<String> = db
        .prepare("SELECT name FROM sessions WHERE parent = ?1")?
        .query_map(params![parent], |r| r.get(0))?
        .collect::<Result<Vec<_>, _>>()?;
    let mut n = 1;
    let taken = |n: u32| names.iter().any(|name| name == &format!("Terminal {n}"));
    while taken(n) {
        n += 1;
    }
    Ok(format!("Terminal {n}"))
}

#[cfg(test)]
pub(crate) fn insert_session(db: &Connection, cwd: Option<&str>) -> rusqlite::Result<SessionInfo> {
    insert_card(
        db,
        &NewCard {
            cwd,
            ..Default::default()
        },
    )
}

/// A model id safe to store and hand on: 1–128 of `[A-Za-z0-9._/:@+-]`,
/// starting with a letter or digit (so a command never takes it as a flag).
pub(crate) fn plain_model(model: &str) -> bool {
    (1..=128).contains(&model.len())
        && model.as_bytes()[0].is_ascii_alphanumeric()
        && model
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._/:@+-".contains(&b))
}

/// The model New card picked for card `id`, while its agent hasn't started on it.
pub(crate) fn agent_model(conn: &Connection, id: &str) -> rusqlite::Result<Option<String>> {
    Ok(conn
        .query_row(
            "SELECT agent_model FROM sessions WHERE id = ?1",
            [id],
            |r| r.get(0),
        )
        .optional()?
        .flatten())
}

/// Forgets card `id`'s picked model: its agent started on it, or doesn't offer it.
pub(crate) fn clear_agent_model(conn: &Connection, id: &str) -> rusqlite::Result<()> {
    conn.execute("UPDATE sessions SET agent_model = NULL WHERE id = ?1", [id])?;
    Ok(())
}

pub(crate) fn insert_card(db: &Connection, card: &NewCard) -> rusqlite::Result<SessionInfo> {
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let id = format!("{nanos:x}-{:x}", COUNTER.fetch_add(1, Ordering::Relaxed));

    let name = match card.name {
        Some(n) => n.to_owned(),
        None => {
            let names: Vec<String> = db
                .prepare("SELECT name FROM sessions WHERE parent IS NULL")?
                .query_map([], |r| r.get(0))?
                .collect::<Result<Vec<_>, _>>()?;
            let n = names
                .iter()
                .filter_map(|n| n.strip_prefix("Terminal ")?.parse::<u32>().ok())
                .max()
                .unwrap_or(0)
                + 1;
            format!("Terminal {n}")
        }
    };
    db.execute(
        "INSERT INTO sessions (id, name, position, cwd, status, status_at, pending_input, pending_prompt,
                                pending_command, pinned, resume_command, agent_session, resume_input, parent, mode,
                                acp_command, repo_root, worktree_path, branch, cleanup_note,
                                factory_repo, factory_issue, factory_stage, agent_model)
         VALUES (?1, ?2, (SELECT COALESCE(MAX(position), 0) + 1 FROM sessions), ?3, ?4, unixepoch(), ?5, ?6,
                 ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22)",
        params![
            id,
            name,
            card.cwd,
            card.status,
            card.pending,
            card.prompt,
            card.command,
            card.pinned,
            card.resume,
            card.agent_session,
            card.resume_input,
            card.parent,
            card.mode,
            card.acp_command,
            card.repo_root,
            card.worktree_path,
            card.branch,
            card.cleanup_note,
            card.factory_repo,
            card.factory_issue,
            card.factory_stage,
            card.agent_model
        ],
    )?;
    Ok(info(db, &id)?.expect("just inserted"))
}

/// The PRs card `id` holds, in the order they were added.
pub(crate) fn prs(db: &Connection, id: &str) -> rusqlite::Result<Vec<CardPr>> {
    db.prepare_cached(
        "SELECT url, number, title, head, state FROM card_prs
         WHERE session_id = ?1 ORDER BY added_at, rowid",
    )?
    .query_map(params![id], |r| {
        Ok(CardPr {
            url: r.get(0)?,
            number: r.get::<_, i64>(1)?.max(0) as u64,
            title: r.get(2)?,
            head: r.get(3)?,
            state: r.get(4)?,
        })
    })?
    .collect()
}

/// Fills each session's `prs` (and the `pr_url` / `pr_state` taken from
/// them) and its `tags`.
pub(crate) fn with_prs(db: &Connection, infos: &mut [SessionInfo]) -> rusqlite::Result<()> {
    for info in infos {
        info.set_prs(prs(db, &info.id)?);
        info.tags = tags(db, &info.id)?;
    }
    Ok(())
}

/// The most characters a tag keeps, as the page's `cleanTag`.
pub(crate) const TAG_CHARS: usize = 24;
/// The most tags a card holds.
pub(crate) const MAX_TAGS: usize = 32;

/// Tags as given, cleaned as the page cleans one typed: each trimmed and cut
/// to `TAG_CHARS`, blanks and repeats dropped, the order kept. A control
/// character (a tag is printed one card a line) or more than `MAX_TAGS` is
/// refused.
pub(crate) fn clean_tags(raw: &[String]) -> Result<Vec<String>, String> {
    let mut out: Vec<String> = Vec::new();
    for t in raw {
        if t.chars().any(char::is_control) {
            return Err("a tag can't hold a control character".into());
        }
        let t: String = t.trim().chars().take(TAG_CHARS).collect();
        let t = t.trim_end().to_owned();
        if !t.is_empty() && !out.contains(&t) {
            out.push(t);
        }
    }
    if out.len() > MAX_TAGS {
        return Err(format!("a card holds at most {MAX_TAGS} tags"));
    }
    Ok(out)
}

/// The tags card `id` holds, in order.
pub(crate) fn tags(db: &Connection, id: &str) -> rusqlite::Result<Vec<String>> {
    db.prepare_cached("SELECT tag FROM card_tags WHERE session_id = ?1 ORDER BY position")?
        .query_map(params![id], |r| r.get(0))?
        .collect()
}

/// Replaces card `id`'s tags with `tags` (already cleaned). `false` when the
/// card is gone.
pub(crate) fn set_tags(db: &Connection, id: &str, tags: &[String]) -> rusqlite::Result<bool> {
    let tx = db.unchecked_transaction()?;
    let exists = tx
        .query_row("SELECT 1 FROM sessions WHERE id = ?1", params![id], |_| {
            Ok(())
        })
        .optional()?
        .is_some();
    if !exists {
        return Ok(false);
    }
    tx.execute("DELETE FROM card_tags WHERE session_id = ?1", params![id])?;
    for (i, tag) in tags.iter().enumerate() {
        tx.execute(
            "INSERT INTO card_tags (session_id, tag, position) VALUES (?1, ?2, ?3)",
            params![id, tag, i as i64],
        )?;
    }
    tx.commit()?;
    Ok(true)
}

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64
}

/// Adds `pr` to card `id`, or refreshes the row it already has for that URL
/// in place. Only attach and Create PR add a row. `false` when the card is gone.
pub(crate) fn add_pr(db: &Connection, id: &str, pr: &CardPr) -> rusqlite::Result<bool> {
    let n = db.execute(
        "INSERT INTO card_prs (session_id, url, number, title, head, state, added_at)
         SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7 WHERE EXISTS (SELECT 1 FROM sessions WHERE id = ?1)
         ON CONFLICT (session_id, url) DO UPDATE SET
           number = excluded.number, title = excluded.title,
           head = excluded.head, state = excluded.state",
        params![
            id,
            pr.url,
            pr.number as i64,
            pr.title,
            pr.head,
            pr.state,
            now_ms()
        ],
    )?;
    Ok(n > 0)
}

/// Refreshes the row card `id` holds for `pr.url`; does nothing when that row
/// is gone (detached, or its card deleted while `gh` ran). `true` when a row
/// was updated.
pub(crate) fn update_pr(db: &Connection, id: &str, pr: &CardPr) -> rusqlite::Result<bool> {
    let n = db.execute(
        "UPDATE card_prs SET number = ?3, title = ?4, head = ?5, state = ?6
         WHERE session_id = ?1 AND url = ?2",
        params![id, pr.url, pr.number as i64, pr.title, pr.head, pr.state],
    )?;
    Ok(n > 0)
}

/// The cards the merge-state poll visits, in tab order, with their PRs: those
/// holding a PR it views (F5.3), an open one, or a worktree card's branch PR
/// while the card still has its worktree. A card holding only merged or
/// closed PRs is not visited, so it is not stamped either (the throttle rule).
pub(crate) fn cards_to_poll(db: &Connection) -> rusqlite::Result<Vec<SessionInfo>> {
    let mut cards = db
        .prepare(&format!(
            "SELECT {INFO_COLUMNS} FROM sessions WHERE parent IS NULL
             AND EXISTS (SELECT 1 FROM card_prs WHERE card_prs.session_id = sessions.id
                 AND (card_prs.state = 'open'
                      OR (sessions.worktree_path IS NOT NULL AND card_prs.head = sessions.branch)))
             ORDER BY position"
        ))?
        .query_map([], info_row)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    with_prs(db, &mut cards)?;
    Ok(cards)
}

/// Drops the row card `id` holds for `url`. `true` when it held one.
pub(crate) fn remove_pr(db: &Connection, id: &str, url: &str) -> rusqlite::Result<bool> {
    let n = db.execute(
        "DELETE FROM card_prs WHERE session_id = ?1 AND url = ?2",
        params![id, url],
    )?;
    Ok(n > 0)
}

/// Deletes card (or side terminal) `id` and the PRs and tags it holds, in one
/// transaction: the one place a session row is deleted. The rows deleted.
pub(crate) fn delete_card(db: &Connection, id: &str) -> rusqlite::Result<usize> {
    let tx = db.unchecked_transaction()?;
    tx.execute("DELETE FROM card_prs WHERE session_id = ?1", params![id])?;
    tx.execute("DELETE FROM card_tags WHERE session_id = ?1", params![id])?;
    let n = tx.execute("DELETE FROM sessions WHERE id = ?1", params![id])?;
    tx.commit()?;
    Ok(n)
}

/// `card_tags`: a card's tags, in the order given (the board's groups and
/// filters, `tabsh new --tag` and `tabsh tag`). Before it, tags lived in each
/// browser; the page moves those up itself.
pub(crate) fn migrate_card_tags(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch(
        "CREATE TABLE IF NOT EXISTS card_tags (
             session_id TEXT NOT NULL,
             tag        TEXT NOT NULL,
             position   INTEGER NOT NULL,
             PRIMARY KEY (session_id, tag)
         );",
    )
}

/// `card_prs`, and the move of a card's single PR (`sessions.pr_url` /
/// `pr_state`, from before a card could hold several) into it. The old
/// columns are cleared in the same transaction, so the copy happens once and
/// nothing reads or writes them after.
pub(crate) fn migrate_card_prs(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch(
        "CREATE TABLE IF NOT EXISTS card_prs (
             session_id TEXT NOT NULL,
             url        TEXT NOT NULL,
             number     INTEGER NOT NULL,
             title      TEXT NOT NULL DEFAULT '',
             head       TEXT NOT NULL DEFAULT '',
             state      TEXT NOT NULL,
             added_at   INTEGER NOT NULL,
             PRIMARY KEY (session_id, url)
         );",
    )?;
    let tx = db.unchecked_transaction()?;
    let old: Vec<(String, String, Option<String>, Option<String>)> = tx
        .prepare(
            "SELECT id, pr_url, pr_state, CASE WHEN worktree_path IS NOT NULL THEN branch END
             FROM sessions WHERE pr_url IS NOT NULL",
        )?
        .query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?)))?
        .collect::<Result<_, _>>()?;
    for (id, url, state, branch) in old {
        tx.execute(
            "INSERT OR IGNORE INTO card_prs (session_id, url, number, title, head, state, added_at)
             VALUES (?1, ?2, ?3, '', ?4, ?5, ?6)",
            params![
                id,
                url,
                super::pr_number(&url) as i64,
                branch.unwrap_or_default(),
                state.unwrap_or_else(|| "open".into()),
                now_ms()
            ],
        )?;
    }
    tx.execute(
        "UPDATE sessions SET pr_url = NULL, pr_state = NULL
         WHERE pr_url IS NOT NULL OR pr_state IS NOT NULL",
        [],
    )?;
    tx.commit()
}

/// Writes why a worktree was kept, or clears it (`None`).
pub(crate) fn set_cleanup_note(
    db: &Connection,
    id: &str,
    note: Option<&str>,
) -> rusqlite::Result<()> {
    db.execute(
        "UPDATE sessions SET cleanup_note = ?1 WHERE id = ?2",
        params![note, id],
    )?;
    Ok(())
}

/// After a merge removed the worktree: drop worktree fields, point `cwd` at
/// the repo root, and clear any keep note so the card is a plain shell with
/// its PR badge.
pub(crate) fn clear_merged_worktree(
    db: &Connection,
    id: &str,
    repo_root: &str,
) -> rusqlite::Result<()> {
    db.execute(
        "UPDATE sessions SET worktree_path = NULL, branch = NULL, cwd = ?1, cleanup_note = NULL WHERE id = ?2",
        params![repo_root, id],
    )?;
    Ok(())
}

/// `ids` without the factory cards (and side terminals of one).
pub(crate) fn manual_ids(db: &Connection, ids: &[String]) -> rusqlite::Result<Vec<String>> {
    let factory: Vec<String> = db
        .prepare("SELECT id FROM sessions WHERE factory_repo IS NOT NULL")?
        .query_map([], |r| r.get(0))?
        .collect::<Result<_, _>>()?;
    Ok(ids
        .iter()
        .filter(|id| !factory.contains(id))
        .cloned()
        .collect())
}

/// Sets the tab order: `ids` first, in that order, then any other sessions in
/// their old order.
pub(crate) fn reorder(db: &mut Connection, ids: &[String]) -> rusqlite::Result<()> {
    let tx = db.transaction()?;
    let old: Vec<String> = tx
        .prepare("SELECT id FROM sessions ORDER BY position")?
        .query_map([], |r| r.get(0))?
        .collect::<Result<_, _>>()?;
    let given = ids.iter().filter(|id| old.contains(id));
    let rest = old.iter().filter(|id| !ids.contains(id));
    for (pos, id) in given.chain(rest).enumerate() {
        tx.execute(
            "UPDATE sessions SET position = ?1 WHERE id = ?2",
            params![pos as i64 + 1, id],
        )?;
    }
    tx.commit()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn mode(path: &std::path::Path) -> u32 {
        use std::os::unix::fs::PermissionsExt;
        std::fs::metadata(path).unwrap().permissions().mode() & 0o777
    }

    fn make_readable(path: &std::path::Path) {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(path, std::fs::Permissions::from_mode(0o644)).unwrap();
    }

    // It holds the device tokens, like the token file beside it.
    #[test]
    fn the_database_is_readable_by_its_owner_only() {
        let path = crate::test_support::scratch().join("state.db");
        std::fs::write(&path, b"").unwrap();
        make_readable(&path);
        let conn = open_db(path.to_str().unwrap()).unwrap();
        conn.execute(
            "INSERT INTO sessions (id, name, position) VALUES ('s', 'T', 1)",
            [],
        )
        .unwrap();
        assert_eq!(mode(&path), 0o600);
        assert_eq!(mode(&path.with_file_name("state.db-wal")), 0o600);
    }

    #[test]
    fn its_left_over_journal_files_are_owner_only_too() {
        let path = crate::test_support::scratch().join("state.db");
        drop(open_db(path.to_str().unwrap()).unwrap());
        let wal = path.with_file_name("state.db-wal");
        let shm = path.with_file_name("state.db-shm");
        for p in [&path, &wal, &shm] {
            if !p.exists() {
                std::fs::write(p, b"").unwrap();
            }
            make_readable(p);
        }
        let _conn = open_db(path.to_str().unwrap()).unwrap();
        for p in [&path, &wal, &shm] {
            assert_eq!(mode(p), 0o600, "{}", p.display());
        }
    }

    fn saved_scrollback(st: &AppState, id: &str) -> Vec<u8> {
        st.db
            .lock()
            .unwrap()
            .query_row(
                "SELECT scrollback FROM sessions WHERE id = ?1",
                params![id],
                |r| r.get(0),
            )
            .unwrap()
    }

    // A busy shell's reader holds its `output` while it appends: the flusher
    // waiting on it must not hold the database, or every hook, status change
    // and session list waits too.
    #[test]
    fn flush_never_holds_the_db_while_waiting_on_a_sessions_output() {
        let st = crate::test_support::test_state();
        let id = insert_session(&st.db.lock().unwrap(), None).unwrap().id;
        let session = super::super::pty::get_or_spawn(&st, &id).unwrap().unwrap();

        let mut out = session.output.lock().unwrap();
        out.scrollback = vec![b'x'; super::super::SCROLLBACK_BYTES].into();
        out.dirty = true;
        let flusher = {
            let st = st.clone();
            std::thread::spawn(move || flush(&st))
        };
        std::thread::sleep(std::time::Duration::from_millis(100));

        // A hook's status change and a session list, while the output is held.
        let deadline = std::time::Instant::now() + std::time::Duration::from_millis(500);
        let db_free = loop {
            if let Ok(db) = st.db.try_lock() {
                db.execute(
                    "UPDATE sessions SET status = 'needs_input' WHERE id = ?1",
                    params![id],
                )
                .unwrap();
                assert!(info(&db, &id).unwrap().is_some());
                break true;
            }
            if std::time::Instant::now() > deadline {
                break false;
            }
            std::thread::sleep(std::time::Duration::from_millis(5));
        };
        drop(out);
        flusher.join().unwrap();
        let saved = saved_scrollback(&st, &id);
        let _ = session.killer.lock().unwrap().kill();

        assert!(db_free, "flush held the db while waiting on output");
        assert!(saved.len() >= 1000 && saved[..1000].iter().all(|&b| b == b'x'));
    }

    /// A live session whose screen is `scrollback` alone and dirty, once its
    /// shell has gone quiet (no prompt still on its way to dirty it again).
    fn spawn_dirty(st: &AppState, scrollback: &[u8]) -> (String, Arc<Session>) {
        let id = insert_session(&st.db.lock().unwrap(), None).unwrap().id;
        let session = super::super::pty::get_or_spawn(st, &id).unwrap().unwrap();
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(20);
        loop {
            session.output.lock().unwrap().dirty = false;
            std::thread::sleep(std::time::Duration::from_millis(400));
            if !session.output.lock().unwrap().dirty {
                break;
            }
            assert!(
                std::time::Instant::now() < deadline,
                "shell never went quiet"
            );
        }
        let mut out = session.output.lock().unwrap();
        out.scrollback = scrollback.to_vec().into();
        out.dirty = true;
        drop(out);
        (id, session)
    }

    /// Ends a test's shell, keeping its row (as a restart does).
    fn end(session: &Session) {
        session.restarting.store(true, Ordering::SeqCst);
        let _ = session.killer.lock().unwrap().kill();
    }

    fn pause() {
        std::thread::sleep(std::time::Duration::from_millis(150));
    }

    // The shutdown flush must not finish while the periodic one still holds
    // a copy it has yet to write: the daemon exits right after it.
    #[test]
    fn a_flush_waits_for_the_one_still_writing() {
        let st = crate::test_support::test_state();
        let (id, session) = spawn_dirty(&st, b"latest screen");

        let db = st.db.lock().unwrap();
        let periodic = {
            let st = st.clone();
            std::thread::spawn(move || flush(&st))
        };
        pause(); // it has copied the screen and waits on the db
        let done = Arc::new(std::sync::atomic::AtomicBool::new(false));
        let shutdown = {
            let (st, done) = (st.clone(), done.clone());
            std::thread::spawn(move || {
                flush(&st);
                done.store(true, Ordering::SeqCst);
            })
        };
        pause();
        let finished_early = done.load(Ordering::SeqCst);
        drop(db);
        periodic.join().unwrap();
        shutdown.join().unwrap();
        let saved = saved_scrollback(&st, &id);
        end(&session);

        assert!(
            !finished_early,
            "the second flush returned before the first wrote"
        );
        assert!(saved.starts_with(b"latest screen"));
    }

    // A flush that copied the screen before a restart must not overwrite the
    // newer screen the restart saved: the replacement shell replays it.
    #[test]
    fn a_flush_copied_before_a_restart_keeps_the_restarts_screen() {
        let st = crate::test_support::test_state();
        let (id, session) = spawn_dirty(&st, b"older screen");
        let stale = take_dirty(&session).unwrap();
        session.output.lock().unwrap().scrollback = b"newer screen".to_vec().into();
        super::super::restart(&st, &id);
        save(&st, &id, &session, stale);
        assert!(
            saved_scrollback(&st, &id).starts_with(b"newer screen"),
            "a stale flush overwrote the restart's save"
        );

        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(5);
        while !session.output.lock().unwrap().exited {
            assert!(std::time::Instant::now() < deadline, "shell did not exit");
            std::thread::sleep(std::time::Duration::from_millis(10));
        }
        let again = super::super::pty::get_or_spawn(&st, &id).unwrap().unwrap();
        let replay: Vec<u8> = again
            .output
            .lock()
            .unwrap()
            .scrollback
            .iter()
            .copied()
            .collect();
        end(&again);
        assert!(replay.starts_with(b"newer screen"));
    }

    // A write that fails leaves the screen dirty, so the next flush retries.
    #[test]
    fn a_failed_write_is_retried_by_the_next_flush() {
        let st = crate::test_support::test_state();
        let (id, session) = spawn_dirty(&st, b"unsaved screen");
        st.db
            .lock()
            .unwrap()
            .execute_batch(
                "CREATE TRIGGER no_save BEFORE UPDATE OF scrollback ON sessions
                 BEGIN SELECT RAISE(FAIL, 'disk full'); END;",
            )
            .unwrap();
        flush(&st);
        let dirty = session.output.lock().unwrap().dirty;
        st.db
            .lock()
            .unwrap()
            .execute_batch("DROP TRIGGER no_save;")
            .unwrap();
        flush(&st);
        let saved = saved_scrollback(&st, &id);
        end(&session);
        assert!(dirty, "a failed write must leave the screen dirty");
        assert!(saved.starts_with(b"unsaved screen"));
    }

    // What a flush saves is what the shell started after a daemon restart
    // replays.
    #[test]
    fn flushed_scrollback_is_restored_by_the_next_shell() {
        let st = crate::test_support::test_state();
        let id = insert_session(&st.db.lock().unwrap(), None).unwrap().id;
        let first = super::super::pty::get_or_spawn(&st, &id).unwrap().unwrap();
        {
            let mut out = first.output.lock().unwrap();
            out.scrollback = b"hello from before".to_vec().into();
            out.dirty = true;
        }
        flush(&st);
        assert!(saved_scrollback(&st, &id).starts_with(b"hello from before"));

        // The shell goes, keeping its session (as a restart does).
        first.restarting.store(true, Ordering::SeqCst);
        let _ = first.killer.lock().unwrap().kill();
        let deadline = std::time::Instant::now() + std::time::Duration::from_secs(5);
        while st.live.lock().unwrap().contains_key(&id) {
            assert!(std::time::Instant::now() < deadline, "shell did not exit");
            std::thread::sleep(std::time::Duration::from_millis(10));
        }

        let again = super::super::pty::get_or_spawn(&st, &id).unwrap().unwrap();
        let restored: Vec<u8> = again
            .output
            .lock()
            .unwrap()
            .scrollback
            .iter()
            .copied()
            .collect();
        again.restarting.store(true, Ordering::SeqCst);
        let _ = again.killer.lock().unwrap().kill();
        assert!(restored.starts_with(b"hello from before"));
    }

    #[test]
    fn new_session_can_start_in_a_directory() {
        let db = open_db(":memory:").unwrap();
        let a = insert_session(&db, None).unwrap();
        let b = insert_session(&db, Some("/tmp")).unwrap();
        assert_eq!(a.name, "Terminal 1");
        assert_eq!(b.name, "Terminal 2");
        let cwd: Option<String> = db
            .query_row(
                "SELECT cwd FROM sessions WHERE id = ?1",
                params![b.id],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(cwd.as_deref(), Some("/tmp"));
    }

    #[test]
    fn reorder_puts_given_ids_first_and_keeps_the_rest_in_order() {
        let mut db = open_db(":memory:").unwrap();
        let [a, b, c, d] = [(); 4].map(|_| insert_session(&db, None).unwrap().id);
        reorder(&mut db, &[c.clone(), "nope".into(), a.clone()]).unwrap();
        let order: Vec<String> = db
            .prepare("SELECT id FROM sessions ORDER BY position")
            .unwrap()
            .query_map([], |r| r.get(0))
            .unwrap()
            .collect::<Result<_, _>>()
            .unwrap();
        assert_eq!(order, [c, a, b, d]);
    }

    #[test]
    fn new_sessions_are_backlog_cards() {
        let db = open_db(":memory:").unwrap();
        let a = insert_session(&db, Some("/tmp")).unwrap();
        assert_eq!(a.status, "backlog");
        assert!(a.status_at > 1_700_000_000, "status_at is now, not 0");
        assert_eq!(a.note, None);
        assert_eq!(a.cwd.as_deref(), Some("/tmp"));
    }

    #[test]
    fn a_card_can_start_named_with_a_status_and_pending_input() {
        let db = open_db(":memory:").unwrap();
        let c = insert_card(
            &db,
            &NewCard {
                cwd: None,
                name: Some("Fix login"),
                status: "in_progress",
                pending: Some("claude 'x'\r"),
                prompt: None,
                command: None,
                pinned: false,
                resume: None,
                agent_session: None,
                resume_input: None,
                parent: None,
                mode: "tui",
                acp_command: None,
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!(
            (c.name.as_str(), c.status.as_str()),
            ("Fix login", "in_progress")
        );
        let pending: Option<String> = db
            .query_row(
                "SELECT pending_input FROM sessions WHERE id = ?1",
                params![c.id],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(pending.as_deref(), Some("claude 'x'\r"));
        assert_eq!(info(&db, &c.id).unwrap().unwrap().name, "Fix login");
        assert!(info(&db, "missing").unwrap().is_none());
    }

    #[test]
    fn an_old_database_gains_the_card_columns() {
        let dir = crate::test_support::scratch();
        let path = dir.join("state.db");
        let path = path.to_str().unwrap();
        {
            let old = Connection::open(path).unwrap();
            old.execute_batch(
                "CREATE TABLE sessions (id TEXT PRIMARY KEY, name TEXT NOT NULL, position INTEGER NOT NULL,
                 cwd TEXT, scrollback BLOB NOT NULL DEFAULT x'', updated_at INTEGER NOT NULL DEFAULT (unixepoch()));
                 INSERT INTO sessions (id, name, position) VALUES ('old', 'Terminal 1', 1);",
            )
            .unwrap();
        }
        let db = open_db(path).unwrap();
        let s = info(&db, "old").unwrap().unwrap();
        assert_eq!(s.status, "backlog");
        assert!(s.status_at > 1_700_000_000);
        assert_eq!(s.parent, None);
        // Opening twice is fine (migration is idempotent).
        drop(db);
        open_db(path).unwrap();
    }

    fn strings(v: &[&str]) -> Vec<String> {
        v.iter().map(|s| s.to_string()).collect()
    }

    #[test]
    fn tags_are_cleaned_as_the_page_cleans_one_typed() {
        let long = "a".repeat(30);
        assert_eq!(
            clean_tags(&strings(&[" copilot ", "", "urgent", "copilot", &long])).unwrap(),
            strings(&["copilot", "urgent", &"a".repeat(24)])
        );
        assert!(clean_tags(&strings(&["bad\nline"])).is_err());
        assert!(clean_tags(&strings(&["\u{1b}[31m"])).is_err());
        let many: Vec<String> = (0..33).map(|i| format!("t{i}")).collect();
        assert!(clean_tags(&many[..32]).is_ok());
        assert!(clean_tags(&many).is_err());
    }

    #[test]
    fn a_cards_tags_ride_on_its_info_and_go_with_it() {
        let db = open_db(":memory:").unwrap();
        let card = insert_session(&db, None).unwrap();
        assert_eq!(
            info(&db, &card.id).unwrap().unwrap().tags,
            Vec::<String>::new()
        );
        assert!(set_tags(&db, &card.id, &strings(&["b", "a"])).unwrap());
        assert_eq!(
            info(&db, &card.id).unwrap().unwrap().tags,
            strings(&["b", "a"])
        );
        let json = serde_json::to_value(info(&db, &card.id).unwrap().unwrap()).unwrap();
        assert_eq!(json["tags"], serde_json::json!(["b", "a"]));
        // Replaced whole, in the new order.
        assert!(set_tags(&db, &card.id, &strings(&["a", "c"])).unwrap());
        assert_eq!(tags(&db, &card.id).unwrap(), strings(&["a", "c"]));
        assert!(!set_tags(&db, "gone", &strings(&["x"])).unwrap());
        delete_card(&db, &card.id).unwrap();
        let left: i64 = db
            .query_row("SELECT COUNT(*) FROM card_tags", [], |r| r.get(0))
            .unwrap();
        assert_eq!(left, 0);
    }

    fn pr(url: &str, state: &str) -> CardPr {
        CardPr {
            url: url.into(),
            number: super::super::pr_number(url),
            title: "Fix it".into(),
            head: "fix/it".into(),
            state: state.into(),
        }
    }

    // F6.6: the card's PRs ride on its info, and the old single-PR fields
    // name the first one; a card with none has nulls and an empty list.
    #[test]
    fn a_cards_info_holds_its_prs_and_names_the_first_in_pr_url() {
        let db = open_db(":memory:").unwrap();
        let card = insert_session(&db, None).unwrap();
        let bare = info(&db, &card.id).unwrap().unwrap();
        assert_eq!(bare.prs, Vec::<CardPr>::new());
        let json = serde_json::to_value(&bare).unwrap();
        assert!(
            json["pr_url"].is_null() && json["pr_state"].is_null(),
            "{json}"
        );
        assert_eq!(json["prs"], serde_json::json!([]));

        // Added #8 first: the list keeps the added order, not the URLs'.
        let first = pr("https://github.com/o/r/pull/8", "merged");
        let second = pr("https://github.com/o/r/pull/7", "open");
        assert!(add_pr(&db, &card.id, &first).unwrap());
        assert!(add_pr(&db, &card.id, &second).unwrap());
        let got = info(&db, &card.id).unwrap().unwrap();
        assert_eq!(got.prs, vec![first.clone(), second]);
        let json = serde_json::to_value(&got).unwrap();
        assert_eq!(json["pr_url"], "https://github.com/o/r/pull/8");
        assert_eq!(json["pr_state"], "merged");
        assert_eq!(
            json["prs"][0],
            serde_json::json!({"url": "https://github.com/o/r/pull/8", "number": 8,
                "title": "Fix it", "head": "fix/it", "state": "merged"})
        );
    }

    // Create PR on a branch that already has one links it again: one row, in place.
    #[test]
    fn adding_a_pr_the_card_holds_refreshes_its_row_in_place() {
        let db = open_db(":memory:").unwrap();
        let card = insert_session(&db, None).unwrap();
        add_pr(&db, &card.id, &pr("https://github.com/o/r/pull/7", "open")).unwrap();
        add_pr(&db, &card.id, &pr("https://github.com/o/r/pull/8", "open")).unwrap();
        add_pr(
            &db,
            &card.id,
            &pr("https://github.com/o/r/pull/7", "closed"),
        )
        .unwrap();
        let got = prs(&db, &card.id).unwrap();
        let urls: Vec<(&str, &str)> = got
            .iter()
            .map(|p| (p.url.as_str(), p.state.as_str()))
            .collect();
        assert_eq!(
            urls,
            [
                ("https://github.com/o/r/pull/7", "closed"),
                ("https://github.com/o/r/pull/8", "open")
            ]
        );
    }

    // F5.5: only attach and Create PR add a row; the poll's refresh of a row
    // that is gone (detached, or its card deleted) adds nothing.
    #[test]
    fn update_pr_refreshes_a_held_pr_and_never_adds_one() {
        let db = open_db(":memory:").unwrap();
        let card = insert_session(&db, None).unwrap();
        let held = pr("https://github.com/o/r/pull/7", "open");
        add_pr(&db, &card.id, &held).unwrap();
        let merged = CardPr {
            state: "merged".into(),
            title: "Fixed".into(),
            ..held.clone()
        };
        assert!(update_pr(&db, &card.id, &merged).unwrap());
        assert_eq!(prs(&db, &card.id).unwrap(), vec![merged]);
        let other = pr("https://github.com/o/r/pull/9", "open");
        assert!(!update_pr(&db, &card.id, &other).unwrap());
        assert_eq!(prs(&db, &card.id).unwrap().len(), 1);
        assert!(!update_pr(&db, "gone", &held).unwrap());
        let rows: i64 = db
            .query_row("SELECT COUNT(*) FROM card_prs", [], |r| r.get(0))
            .unwrap();
        assert_eq!(rows, 1);
    }

    // F5.3, the throttle rule: the poll visits a card only when it holds a PR
    // to view: an open one, or a worktree card's branch PR while the card
    // still has its worktree. A merged or closed PR alone is not viewed.
    #[test]
    fn the_poll_visits_only_cards_holding_a_pr_to_view() {
        let db = open_db(":memory:").unwrap();
        let card = |name: &'static str, worktree: Option<&'static str>, branch| {
            insert_card(
                &db,
                &NewCard {
                    name: Some(name),
                    worktree_path: worktree,
                    branch,
                    ..Default::default()
                },
            )
            .unwrap()
            .id
        };
        let none = card("none", None, None);
        let open = card("open", None, None);
        add_pr(&db, &open, &pr("https://github.com/o/r/pull/1", "merged")).unwrap();
        add_pr(&db, &open, &pr("https://github.com/o/r/pull/2", "open")).unwrap();
        let settled = card("settled", None, None);
        add_pr(
            &db,
            &settled,
            &pr("https://github.com/o/r/pull/3", "merged"),
        )
        .unwrap();
        add_pr(
            &db,
            &settled,
            &pr("https://github.com/o/r/pull/4", "closed"),
        )
        .unwrap();
        // A kept worktree: its merged branch PR is retried.
        let kept = card("kept", Some("/wt/kept"), Some("tabsh/kept"));
        let branch_pr = CardPr {
            head: "tabsh/kept".into(),
            ..pr("https://github.com/o/r/pull/5", "merged")
        };
        add_pr(&db, &kept, &branch_pr).unwrap();
        // A worktree card's merged PR from another branch is not viewed.
        let other = card("other", Some("/wt/other"), Some("tabsh/other"));
        add_pr(&db, &other, &pr("https://github.com/o/r/pull/6", "merged")).unwrap();
        // Its worktree cleared after the merge: nothing left to retry.
        let cleared = card("cleared", None, Some("fix/it"));
        add_pr(
            &db,
            &cleared,
            &pr("https://github.com/o/r/pull/7", "merged"),
        )
        .unwrap();

        let visited: Vec<(String, usize)> = cards_to_poll(&db)
            .unwrap()
            .into_iter()
            .map(|c| (c.id, c.prs.len()))
            .collect();
        assert_eq!(
            visited,
            [(open, 2), (kept, 1)],
            "none {none}, settled {settled}, other {other}, cleared {cleared}"
        );
    }

    // Attach checks the card first, but it may be deleted while gh runs.
    #[test]
    fn add_pr_to_a_card_that_is_gone_adds_nothing() {
        let db = open_db(":memory:").unwrap();
        assert!(!add_pr(&db, "gone", &pr("https://github.com/o/r/pull/7", "open")).unwrap());
        let rows: i64 = db
            .query_row("SELECT COUNT(*) FROM card_prs", [], |r| r.get(0))
            .unwrap();
        assert_eq!(rows, 0);
    }

    // Deleting a card deletes the PRs it holds, and no other card's.
    #[test]
    fn delete_card_removes_the_cards_prs_with_it() {
        let db = open_db(":memory:").unwrap();
        let gone = insert_session(&db, None).unwrap();
        let kept = insert_session(&db, None).unwrap();
        add_pr(&db, &gone.id, &pr("https://github.com/o/r/pull/7", "open")).unwrap();
        add_pr(&db, &kept.id, &pr("https://github.com/o/r/pull/7", "open")).unwrap();
        assert_eq!(delete_card(&db, &gone.id).unwrap(), 1);
        assert!(info(&db, &gone.id).unwrap().is_none());
        let left: Vec<String> = db
            .prepare("SELECT session_id FROM card_prs")
            .unwrap()
            .query_map([], |r| r.get(0))
            .unwrap()
            .collect::<Result<_, _>>()
            .unwrap();
        assert_eq!(left, vec![kept.id]);
        assert_eq!(delete_card(&db, "missing").unwrap(), 0);
    }

    // F6.5: a card from before card_prs keeps its PR, copied once: the old
    // columns are cleared, so a PR detached afterwards stays detached.
    #[test]
    fn the_old_single_pr_moves_into_card_prs_once() {
        let dir = crate::test_support::scratch();
        let path = dir.join("state.db");
        let path = path.to_str().unwrap();
        let (wt, plain) = {
            let db = open_db(path).unwrap();
            let wt = insert_session(&db, None).unwrap().id;
            let plain = insert_session(&db, None).unwrap().id;
            db.execute(
                "UPDATE sessions SET worktree_path = '/w', branch = 'tabsh/x',
                 pr_url = 'https://github.com/o/r/pull/12', pr_state = 'merged' WHERE id = ?1",
                params![wt],
            )
            .unwrap();
            db.execute(
                "UPDATE sessions SET pr_url = 'https://github.com/o/r/pull/3', pr_state = 'open'
                 WHERE id = ?1",
                params![plain],
            )
            .unwrap();
            (wt, plain)
        };
        // The daemon starts: the migration runs.
        let db = open_db(path).unwrap();
        assert_eq!(
            prs(&db, &wt).unwrap(),
            vec![CardPr {
                url: "https://github.com/o/r/pull/12".into(),
                number: 12,
                title: String::new(),
                head: "tabsh/x".into(),
                state: "merged".into(),
            }]
        );
        assert_eq!(
            prs(&db, &plain).unwrap(),
            vec![CardPr {
                url: "https://github.com/o/r/pull/3".into(),
                number: 3,
                title: String::new(),
                head: String::new(),
                state: "open".into(),
            }]
        );
        let left: i64 = db
            .query_row(
                "SELECT COUNT(*) FROM sessions WHERE pr_url IS NOT NULL OR pr_state IS NOT NULL",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(left, 0, "the old columns are cleared with the copy");
        // Detached (S4's route; here through the store), then a restart.
        db.execute("DELETE FROM card_prs WHERE session_id = ?1", params![plain])
            .unwrap();
        drop(db);
        let db = open_db(path).unwrap();
        assert_eq!(prs(&db, &plain).unwrap(), Vec::<CardPr>::new());
        assert_eq!(prs(&db, &wt).unwrap().len(), 1, "copied once, not twice");
    }
}
