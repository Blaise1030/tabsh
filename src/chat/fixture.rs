//! A synthetic transcript shaped like the biggest real one measured for the
//! tool-output spec (54 MB, 24,643 chunks), built in a temp data dir by tests.
//! Filler text and filler base64 only: nothing in it comes from a real chat.
//!
//! Shape, from aggregate sizes: 19,161 thought chunks (about 3 MB), 1,187
//! text deltas, 60 turns each opened by a user text and sealed by a
//! `turn_end` (so loading it never writes), and 4,175 tool chunks holding
//! 2,226 outputs. 352 of those are over 2 KiB and hold about 47.7 MB (149
//! also hold an image, the largest 4 MB, 32 a diff, 11 no text at all); the
//! other 1,874 hold about 0.47 MB.

use std::{
    io::Write,
    path::{Path, PathBuf},
};

use serde_json::{Value, json};

use super::normalize::UiChunk;

pub(crate) const CHUNKS: usize = 24_643;
pub(crate) const BIG_OUTPUTS: usize = 352;
pub(crate) const SMALL_OUTPUTS: usize = 1_874;
const TURNS: usize = 60;
const THOUGHTS: usize = 19_161;
const TEXTS: usize = 1_187;
const CALLS: usize = BIG_OUTPUTS + SMALL_OUTPUTS;
/// Calls whose output rides on the `tool_call` chunk itself (no update).
const SINGLES: usize = 277;

pub(crate) struct Fixture {
    pub file: PathBuf,
    /// The position of the last big output that holds text: the worst case
    /// for a read that parses to chunk `n`.
    pub last_big_text_at: u64,
    /// Positions of the chunks whose `content` is over 2 KiB.
    pub big_at: Vec<u64>,
}

/// `i`th of `total` evenly spread picks out of `of`: true for `total` of the
/// `of` indices.
fn spread(i: usize, total: usize, of: usize) -> bool {
    (i * total) / of != ((i + 1) * total) / of
}

fn filler(len: usize, seed: usize) -> String {
    const WORDS: [&str; 8] = [
        "lorem", "ipsum", "dolor", "sit", "amet", "elit", "sed", "do",
    ];
    let mut out = String::with_capacity(len + 8);
    let mut i = seed;
    while out.len() < len {
        out.push_str(WORDS[i % WORDS.len()]);
        out.push(' ');
        i += 1;
    }
    out.truncate(len);
    out
}

fn base64_filler(len: usize) -> String {
    "QUJDREVGR0hJSktMTU5PUA==".repeat(len / 24 + 1)[..len].to_string()
}

fn text_item(text: String) -> Value {
    json!({"type": "content", "content": {"type": "text", "text": text}})
}

/// The `content` of the `b`th big output (0-based among the big ones).
fn big_content(b: usize) -> Value {
    match b {
        // No text at all: a small diff, over 2 KiB.
        0..11 => {
            json!([{"type": "diff", "path": "a.rs", "oldText": filler(2_000, b), "newText": filler(2_100, b + 1)}])
        }
        // Text and an image; the biggest is 4 MB.
        11..160 => {
            let image = if b == 80 { 4_000_000 } else { 255_000 };
            json!([
                text_item(filler(8_000, b)),
                {"type": "content", "content": {"type": "image", "mimeType": "image/png", "data": base64_filler(image)}}
            ])
        }
        // Text and a diff.
        160..192 => json!([
            text_item(filler(8_000, b)),
            {"type": "diff", "path": "b.rs", "oldText": filler(50_000, b), "newText": filler(50_000, b + 3)}
        ]),
        _ => json!([text_item(filler(8_000, b))]),
    }
}

fn small_content(j: usize) -> Value {
    json!([text_item(filler(240 + j % 20, j))])
}

fn chunk(kind: &str, call: Value) -> UiChunk {
    let session_id = "acp-fixture".to_string();
    match kind {
        "tool_call" => UiChunk::ToolCall {
            session_id,
            tool_call: call,
        },
        _ => UiChunk::ToolCallUpdate {
            session_id,
            tool_call: call,
        },
    }
}

/// Every chunk of the fixture in order, each with whether its `content` is
/// big and holds text.
fn build() -> Vec<(UiChunk, bool, bool)> {
    let sid = || "acp-fixture".to_string();
    let mut out: Vec<(UiChunk, bool, bool)> = Vec::with_capacity(CHUNKS);
    let (mut call, mut big_seen, mut single_seen) = (0, 0, 0);
    for turn in 0..TURNS {
        let share = |total: usize| total * (turn + 1) / TURNS - total * turn / TURNS;
        out.push((
            UiChunk::UserText {
                session_id: sid(),
                text: format!("prompt {turn}"),
            },
            false,
            false,
        ));
        let calls = share(CALLS);
        let thoughts = share(THOUGHTS);
        for k in 0..calls {
            // The turn's thoughts, spread between its calls.
            for t in 0..(thoughts * (k + 1) / calls - thoughts * k / calls) {
                out.push((
                    UiChunk::ThoughtDelta {
                        session_id: sid(),
                        text: filler(150, t),
                    },
                    false,
                    false,
                ));
            }
            let id = format!("call-{call}");
            let big = spread(call, BIG_OUTPUTS, CALLS);
            let single = spread(call, SINGLES, CALLS);
            let (content, has_text) = if big {
                let c = big_content(big_seen);
                let text = !(0..11).contains(&big_seen);
                big_seen += 1;
                (c, text)
            } else {
                (small_content(call), true)
            };
            let input = json!({"command": filler(600, call)});
            if single {
                single_seen += 1;
                out.push((chunk("tool_call", json!({"toolCallId": id, "title": "Run", "kind": "execute", "status": "completed", "rawInput": input, "content": content})), big, big && has_text));
            } else {
                out.push((chunk("tool_call", json!({"toolCallId": id, "title": "Run", "kind": "execute", "status": "in_progress", "rawInput": input})), false, false));
                out.push((
                    chunk(
                        "tool_call_update",
                        json!({"toolCallId": id, "status": "completed", "content": content}),
                    ),
                    big,
                    big && has_text,
                ));
            }
            call += 1;
        }
        for t in 0..share(TEXTS) {
            out.push((
                UiChunk::TextDelta {
                    session_id: sid(),
                    text: filler(400, t),
                },
                false,
                false,
            ));
        }
        out.push((
            UiChunk::TurnEnd {
                session_id: sid(),
                stop_reason: "end_turn".into(),
            },
            false,
            false,
        ));
    }
    debug_assert_eq!(single_seen, SINGLES);
    out
}

/// Writes the fixture as `card`'s transcript in `data_dir`.
pub(crate) fn write(data_dir: &Path, card: &str) -> Fixture {
    let chunks = build();
    let file = super::transcript::path(data_dir, card);
    std::fs::create_dir_all(file.parent().unwrap()).unwrap();
    let mut out = std::io::BufWriter::new(std::fs::File::create(&file).unwrap());
    let (mut big_at, mut last_big_text_at) = (Vec::new(), 0);
    for (i, (chunk, big, big_text)) in chunks.iter().enumerate() {
        serde_json::to_writer(&mut out, chunk).unwrap();
        out.write_all(b"\n").unwrap();
        if *big {
            big_at.push(i as u64 + 1);
        }
        if *big_text {
            last_big_text_at = i as u64 + 1;
        }
    }
    out.flush().unwrap();
    Fixture {
        file,
        last_big_text_at,
        big_at,
    }
}
