//! Append-only chat transcripts: one JSONL file per card at
//! `{data_dir}/chats/{session_id}.jsonl`, one `UiChunk` per line — the
//! same JSON the SSE stream sends, so history survives daemon restarts.

use std::{
    io::Write,
    path::{Path, PathBuf},
};

use super::normalize::UiChunk;

/// Whether `id` is safe as a transcript file name (tabsh session ids are
/// hex-and-dash tokens; anything else never names a file).
fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

pub(crate) fn path(data_dir: &Path, session_id: &str) -> PathBuf {
    data_dir.join("chats").join(format!("{session_id}.jsonl"))
}

/// Appends one chunk as a JSON line, creating the chats dir on first use.
pub(crate) fn append(data_dir: &Path, session_id: &str, chunk: &UiChunk) -> std::io::Result<()> {
    if !valid_id(session_id) {
        return Ok(());
    }
    let path = path(data_dir, session_id);
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let mut line = serde_json::to_string(chunk).unwrap_or_default();
    line.push('\n');
    let mut file = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(path)?;
    file.write_all(line.as_bytes())
}

/// Every chunk recorded for a card, oldest first. A missing file is an
/// empty history; unreadable lines are skipped, never fatal.
///
/// A turn left open (daemon kill mid-prompt, agent hang without
/// `PromptEnded`) is sealed with `turn_end`/`cancelled` so the panel does
/// not stay `busy` forever and queue every send without POSTing.
pub(crate) fn load(data_dir: &Path, session_id: &str) -> Vec<UiChunk> {
    if !valid_id(session_id) {
        return Vec::new();
    }
    #[cfg(test)]
    count_load(data_dir, session_id);
    let Ok(text) = std::fs::read_to_string(path(data_dir, session_id)) else {
        return Vec::new();
    };
    let mut chunks: Vec<UiChunk> = text.lines().filter_map(parse_line).collect();
    seal_open_turn(data_dir, session_id, &mut chunks);
    chunks
}

/// The `n`th chunk (1-based, as `load` counts) of a card's transcript, read
/// without sealing an open turn or writing anything: it stops at chunk `n`.
/// `None` for `n` of 0, one past the end, or a missing file.
pub(crate) fn chunk_at(data_dir: &Path, session_id: &str, n: u64) -> Option<UiChunk> {
    use std::io::BufRead;
    if n == 0 || !valid_id(session_id) {
        return None;
    }
    let file = std::fs::File::open(path(data_dir, session_id)).ok()?;
    std::io::BufReader::new(file)
        .lines()
        .map_while(Result::ok)
        .filter_map(|line| parse_line(&line))
        .nth(usize::try_from(n - 1).ok()?)
}

/// A transcript line as a chunk; an unreadable line is `None`.
fn parse_line(line: &str) -> Option<UiChunk> {
    serde_json::from_str(line).ok()
}

/// Tests count each card's loads (keyed by data dir and card, so tests
/// running at once don't see each other's).
#[cfg(test)]
static LOADS: std::sync::Mutex<Option<std::collections::HashMap<PathBuf, usize>>> =
    std::sync::Mutex::new(None);

#[cfg(test)]
fn count_load(data_dir: &Path, session_id: &str) {
    let mut loads = LOADS.lock().unwrap_or_else(|e| e.into_inner());
    *loads
        .get_or_insert_with(Default::default)
        .entry(path(data_dir, session_id))
        .or_default() += 1;
}

/// How many times this card's transcript has been loaded (tests only).
#[cfg(test)]
pub(crate) fn loads(data_dir: &Path, session_id: &str) -> usize {
    LOADS
        .lock()
        .unwrap_or_else(|e| e.into_inner())
        .as_ref()
        .and_then(|loads| loads.get(&path(data_dir, session_id)).copied())
        .unwrap_or(0)
}

fn turn_open(chunks: &[UiChunk]) -> bool {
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

fn last_session_id(chunks: &[UiChunk]) -> String {
    for chunk in chunks.iter().rev() {
        let id = match chunk {
            UiChunk::TextDelta { session_id, .. }
            | UiChunk::ThoughtDelta { session_id, .. }
            | UiChunk::UserText { session_id, .. }
            | UiChunk::ToolCall { session_id, .. }
            | UiChunk::ToolCallUpdate { session_id, .. }
            | UiChunk::Plan { session_id, .. }
            | UiChunk::Permission { session_id, .. }
            | UiChunk::PermissionAnswered { session_id, .. }
            | UiChunk::TurnEnd { session_id, .. }
            | UiChunk::Unknown { session_id, .. } => session_id.as_str(),
            UiChunk::Error { .. } => continue,
        };
        if !id.is_empty() {
            return id.to_string();
        }
    }
    String::new()
}

fn seal_open_turn(data_dir: &Path, session_id: &str, chunks: &mut Vec<UiChunk>) {
    if !turn_open(chunks) {
        return;
    }
    let end = UiChunk::TurnEnd {
        session_id: last_session_id(chunks),
        stop_reason: "cancelled".into(),
    };
    let _ = append(data_dir, session_id, &end);
    chunks.push(end);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn append_then_load_round_trips() {
        let dir = crate::test_support::scratch();
        let chunk = UiChunk::TextDelta {
            session_id: "s1".into(),
            text: "hi".into(),
        };
        append(&dir, "card-1", &chunk).unwrap();
        append(&dir, "card-1", &chunk).unwrap();
        assert_eq!(load(&dir, "card-1"), vec![chunk.clone(), chunk]);
        assert!(path(&dir, "card-1").ends_with("chats/card-1.jsonl"));
        assert!(load(&dir, "missing").is_empty());
        assert!(load(&dir, "../evil").is_empty());
    }

    #[test]
    fn load_seals_a_turn_left_open_without_turn_end() {
        let dir = crate::test_support::scratch();
        append(
            &dir,
            "card-2",
            &UiChunk::UserText {
                session_id: "acp-1".into(),
                text: "hi".into(),
            },
        )
        .unwrap();
        append(
            &dir,
            "card-2",
            &UiChunk::TextDelta {
                session_id: "acp-1".into(),
                text: "partial".into(),
            },
        )
        .unwrap();
        let chunks = load(&dir, "card-2");
        assert!(matches!(
            chunks.last(),
            Some(UiChunk::TurnEnd {
                stop_reason,
                session_id
            }) if stop_reason == "cancelled" && session_id == "acp-1"
        ));
        // A second load must not append another seal.
        assert_eq!(load(&dir, "card-2").len(), chunks.len());
    }

    // X2.7: the read for one chunk never seals an open turn, which `load`
    // does by appending a `turn_end`; a skipped unreadable line is not
    // counted, as in `load`.
    #[test]
    fn chunk_at_reads_the_nth_chunk_and_writes_nothing() {
        let dir = crate::test_support::scratch();
        let user = UiChunk::UserText {
            session_id: "a".into(),
            text: "go".into(),
        };
        let tool = UiChunk::ToolCall {
            session_id: "a".into(),
            tool_call: serde_json::json!({"toolCallId": "t", "content": "out"}),
        };
        append(&dir, "card-3", &user).unwrap();
        let file = path(&dir, "card-3");
        let mut text = std::fs::read_to_string(&file).unwrap();
        text.push_str("not json\n");
        std::fs::write(&file, text).unwrap();
        append(&dir, "card-3", &tool).unwrap();
        let before = std::fs::read(&file).unwrap();

        assert_eq!(chunk_at(&dir, "card-3", 1), Some(user));
        assert_eq!(chunk_at(&dir, "card-3", 2), Some(tool));
        assert_eq!(chunk_at(&dir, "card-3", 0), None);
        assert_eq!(chunk_at(&dir, "card-3", 3), None, "no seal is read");
        assert_eq!(chunk_at(&dir, "missing", 1), None);
        assert_eq!(chunk_at(&dir, "../evil", 1), None);
        assert_eq!(
            std::fs::read(&file).unwrap(),
            before,
            "the file is unchanged"
        );
        assert_eq!(loads(&dir, "card-3"), 0, "it is not a load");
    }
}
