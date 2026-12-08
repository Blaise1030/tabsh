//! ACP events → the `UiChunk`s the browser renders (Task 3, locked shape).

// Consumers (manager/routes) land in Tasks 4/6; tests exercise this now.
#![allow(dead_code)]
use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::acp::AcpEvent;

/// One line of the chat transcript / one SSE `data:` payload.
///
/// Locked shape for Tasks 4/6: a flat object discriminated by `type`
/// (snake_case). Variants are only added, never renamed or removed.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub(crate) enum UiChunk {
    /// Streaming agent text (`agent_message_chunk`).
    TextDelta { session_id: String, text: String },
    /// Streaming agent reasoning text (`agent_thought_chunk`).
    ThoughtDelta { session_id: String, text: String },
    /// Echo of a user message chunk.
    UserText { session_id: String, text: String },
    /// A tool call (or its update); `tool_call` is the raw ACP update minus
    /// its `sessionUpdate` discriminator.
    ToolCall {
        session_id: String,
        tool_call: Value,
    },
    ToolCallUpdate {
        session_id: String,
        tool_call: Value,
    },
    /// The agent's plan; `entries` is the raw ACP plan entries array.
    Plan { session_id: String, entries: Value },
    /// A permission request. `request_id` is the JSON-RPC id (stringified).
    /// The UI answers it with `POST …/chat/approve`.
    Permission {
        session_id: String,
        request_id: String,
        tool_call: Value,
        options: Value,
    },
    /// The user answered a permission request. Kept in the transcript so
    /// the UI can hide that request across reloads.
    PermissionAnswered {
        session_id: String,
        request_id: String,
        allow: bool,
    },
    /// A prompt turn finished; `stop_reason` is the ACP `stopReason`
    /// (e.g. `end_turn`, `cancelled`).
    TurnEnd {
        session_id: String,
        stop_reason: String,
    },
    /// Anything else, kept raw so no agent output is silently dropped.
    Unknown { session_id: String, update: Value },
    /// A spawn, auth, or protocol failure. `message` is the daemon's
    /// string; the panel runs it through its hint for install or login.
    Error { message: String },
}

fn without_discriminator(update: &Value) -> Value {
    let mut update = update.clone();
    if let Some(obj) = update.as_object_mut() {
        obj.remove("sessionUpdate");
    }
    update
}

pub(crate) fn to_chunks(ev: &AcpEvent) -> Vec<UiChunk> {
    let chunk = match ev {
        AcpEvent::AgentMessageChunk { session_id, text } => UiChunk::TextDelta {
            session_id: session_id.clone(),
            text: text.clone(),
        },
        AcpEvent::AgentThoughtChunk { session_id, text } => UiChunk::ThoughtDelta {
            session_id: session_id.clone(),
            text: text.clone(),
        },
        AcpEvent::UserMessageChunk { session_id, text } => UiChunk::UserText {
            session_id: session_id.clone(),
            text: text.clone(),
        },
        AcpEvent::ToolCall { session_id, update } => UiChunk::ToolCall {
            session_id: session_id.clone(),
            tool_call: without_discriminator(update),
        },
        AcpEvent::ToolCallUpdate { session_id, update } => UiChunk::ToolCallUpdate {
            session_id: session_id.clone(),
            tool_call: without_discriminator(update),
        },
        AcpEvent::Plan { session_id, update } => UiChunk::Plan {
            session_id: session_id.clone(),
            entries: update.get("entries").cloned().unwrap_or(Value::Null),
        },
        AcpEvent::PermissionRequest {
            session_id,
            request_id,
            tool_call,
            options,
        } => UiChunk::Permission {
            session_id: session_id.clone(),
            request_id: request_id.clone(),
            tool_call: tool_call.clone(),
            options: options.clone(),
        },
        AcpEvent::PromptEnded {
            session_id,
            stop_reason,
        } => UiChunk::TurnEnd {
            session_id: session_id.clone(),
            stop_reason: stop_reason.clone(),
        },
        // Status mapping consumes this; the transcript has no chunk for it.
        AcpEvent::SessionEnded { .. } | AcpEvent::AgentExited => return Vec::new(),
        // The daemon keeps its own copy of the options (`manager.rs`); the
        // transcript holds the update as it always has.
        AcpEvent::ConfigOptions {
            session_id, update, ..
        }
        | AcpEvent::Unknown { session_id, update } => UiChunk::Unknown {
            session_id: session_id.clone(),
            update: update.clone(),
        },
    };
    vec![chunk]
}

/// A replayed tool chunk's output fields over this many bytes of compact
/// JSON are sent as a stand-in (see `elide_output`).
pub(crate) const ELIDE_OVER: usize = 2048;

/// Swaps each of a tool chunk's `content` and `rawOutput` over `ELIDE_OVER`
/// bytes for `{"tabsh_elided": {"at": <at>}}`, `at` being the chunk's own
/// stream id. Every other chunk, and every other key, passes whole.
pub(crate) fn elide_output(mut chunk: UiChunk, at: &str) -> UiChunk {
    if let UiChunk::ToolCall { tool_call, .. } | UiChunk::ToolCallUpdate { tool_call, .. } =
        &mut chunk
        && let Some(call) = tool_call.as_object_mut()
    {
        for key in ["content", "rawOutput"] {
            if let Some(field) = call.get_mut(key)
                && json_len(field) > ELIDE_OVER
            {
                *field = serde_json::json!({"tabsh_elided": {"at": at}});
            }
        }
    }
    chunk
}

/// Bytes of a value's compact JSON, counted without building the string.
fn json_len(value: &Value) -> usize {
    struct Count(usize);
    impl std::io::Write for Count {
        fn write(&mut self, buf: &[u8]) -> std::io::Result<usize> {
            self.0 += buf.len();
            Ok(buf.len())
        }
        fn flush(&mut self) -> std::io::Result<()> {
            Ok(())
        }
    }
    let mut count = Count(0);
    let _ = serde_json::to_writer(&mut count, value);
    count.0
}

#[cfg(test)]
mod tests {
    use super::*;

    // F6.5: the transcript holds the update as it did before the daemon read it.
    #[test]
    fn config_option_update_is_the_same_unknown_chunk_as_before() {
        let update = serde_json::json!({
            "sessionUpdate": "config_option_update",
            "configOptions": [{"id": "mode", "currentValue": "code"}],
            "_meta": {"from": "agent"},
        });
        let as_unknown = to_chunks(&AcpEvent::Unknown {
            session_id: "s1".into(),
            update: update.clone(),
        });
        let as_config = to_chunks(&AcpEvent::ConfigOptions {
            session_id: "s1".into(),
            options: update["configOptions"].clone(),
            update: update.clone(),
        });
        assert_eq!(as_config, as_unknown);
        assert_eq!(
            as_config,
            vec![UiChunk::Unknown {
                session_id: "s1".into(),
                update
            }]
        );
    }

    #[test]
    fn agent_message_chunk_serializes_with_type_tag() {
        let chunks = to_chunks(&AcpEvent::AgentMessageChunk {
            session_id: "s1".into(),
            text: "hi".into(),
        });
        assert_eq!(
            serde_json::to_value(&chunks[0]).unwrap(),
            serde_json::json!({"type": "text_delta", "session_id": "s1", "text": "hi"})
        );
    }

    #[test]
    fn prompt_ended_becomes_turn_end() {
        let chunks = to_chunks(&AcpEvent::PromptEnded {
            session_id: "s1".into(),
            stop_reason: "cancelled".into(),
        });
        assert_eq!(
            serde_json::to_value(&chunks[0]).unwrap(),
            serde_json::json!({"type": "turn_end", "session_id": "s1", "stop_reason": "cancelled"})
        );
    }

    fn field_of_len(len: usize) -> Value {
        // Compact JSON of a string is its length plus two quotes.
        Value::String("x".repeat(len - 2))
    }

    fn tool(kind: &str, call: Value) -> UiChunk {
        match kind {
            "tool_call" => UiChunk::ToolCall {
                session_id: "s1".into(),
                tool_call: call,
            },
            _ => UiChunk::ToolCallUpdate {
                session_id: "s1".into(),
                tool_call: call,
            },
        }
    }

    // X1.1: a `content` over 2048 bytes becomes a stand-in naming the
    // chunk's own id; the rest of the chunk is as it was.
    #[test]
    fn a_big_content_becomes_a_stand_in_and_nothing_else_changes() {
        let call = serde_json::json!({
            "toolCallId": "t1", "status": "completed", "title": "Read",
            "rawInput": {"command": "ls"}, "content": field_of_len(2049),
        });
        for kind in ["tool_call", "tool_call_update"] {
            let out = elide_output(tool(kind, call.clone()), "e-1:7");
            let mut want = call.clone();
            want["content"] = serde_json::json!({"tabsh_elided": {"at": "e-1:7"}});
            assert_eq!(out, tool(kind, want), "{kind}");
        }
    }

    // X1.2: `rawOutput` is judged on its own, and 2048 stays inline.
    #[test]
    fn each_output_field_is_judged_alone_and_2048_bytes_stay_inline() {
        let at = "e-1:3";
        let stand_in = serde_json::json!({"tabsh_elided": {"at": at}});
        let only_raw = serde_json::json!({"toolCallId": "t", "content": field_of_len(2048), "rawOutput": field_of_len(2049)});
        let UiChunk::ToolCallUpdate { tool_call, .. } =
            elide_output(tool("tool_call_update", only_raw), at)
        else {
            panic!()
        };
        assert_eq!(tool_call["content"], field_of_len(2048));
        assert_eq!(tool_call["rawOutput"], stand_in);

        let both =
            serde_json::json!({"content": field_of_len(5000), "rawOutput": field_of_len(5000)});
        let UiChunk::ToolCall { tool_call, .. } = elide_output(tool("tool_call", both), at) else {
            panic!()
        };
        assert_eq!(tool_call["content"], stand_in);
        assert_eq!(tool_call["rawOutput"], stand_in);

        let small =
            serde_json::json!({"content": field_of_len(2048), "rawOutput": field_of_len(2048)});
        assert_eq!(
            elide_output(tool("tool_call", small.clone()), at),
            tool("tool_call", small)
        );
    }

    // The 2048 bytes are the field's compact JSON, not its text length: an
    // array of short items can still be over.
    #[test]
    fn size_is_the_compact_json_of_the_field() {
        let items: Vec<Value> = (0..300)
            .map(|_| serde_json::json!({"type": "content", "content": {"type": "text", "text": "ab"}}))
            .collect();
        let call = serde_json::json!({"content": items});
        let UiChunk::ToolCall { tool_call, .. } = elide_output(tool("tool_call", call), "e-1:1")
        else {
            panic!()
        };
        assert!(tool_call["content"]["tabsh_elided"]["at"].is_string());
    }

    // X1.3: only tool chunks are rewritten, `permission` included.
    #[test]
    fn other_chunks_pass_whole_even_when_big() {
        let big = "y".repeat(5000);
        let others = vec![
            UiChunk::TextDelta {
                session_id: "s".into(),
                text: big.clone(),
            },
            UiChunk::ThoughtDelta {
                session_id: "s".into(),
                text: big.clone(),
            },
            UiChunk::Permission {
                session_id: "s".into(),
                request_id: "1".into(),
                tool_call: serde_json::json!({"content": big, "rawOutput": big}),
                options: serde_json::json!([]),
            },
            UiChunk::Unknown {
                session_id: "s".into(),
                update: serde_json::json!({"content": big}),
            },
            UiChunk::UserText {
                session_id: "s".into(),
                text: big.clone(),
            },
            UiChunk::Plan {
                session_id: "s".into(),
                entries: serde_json::json!([{"content": big}]),
            },
            UiChunk::PermissionAnswered {
                session_id: "s".into(),
                request_id: "1".into(),
                allow: true,
            },
            UiChunk::TurnEnd {
                session_id: "s".into(),
                stop_reason: big.clone(),
            },
            UiChunk::Error {
                message: big.clone(),
            },
        ];
        for chunk in others {
            assert_eq!(elide_output(chunk.clone(), "e-1:1"), chunk);
        }
    }

    // A tool chunk whose call isn't an object has no fields to elide.
    #[test]
    fn a_tool_call_that_is_not_an_object_passes_whole() {
        let chunk = tool("tool_call", Value::String("z".repeat(5000)));
        assert_eq!(elide_output(chunk.clone(), "e-1:1"), chunk);
    }
}
