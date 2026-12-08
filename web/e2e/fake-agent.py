#!/usr/bin/env python3
"""Minimal ACP agent for e2e. Same stdio shape as src/chat/acp.rs's fake agent."""
import json
import sys
import time


def send(obj):
    sys.stdout.write(json.dumps(obj) + "\n")
    sys.stdout.flush()


def update(session_id, upd):
    send(
        {
            "jsonrpc": "2.0",
            "method": "session/update",
            "params": {"sessionId": session_id, "update": upd},
        }
    )


MODE = {"current": "ask"}
MODEL = {"current": "fast"}


def mode_options():
    return [
        {
            "id": "mode",
            "name": "Session Mode",
            "category": "mode",
            "currentValue": MODE["current"],
            "options": [
                {"value": "ask", "name": "Ask", "description": "Request permission before making changes"},
                {"value": "code", "name": "Code", "description": "Write and modify code with full tool access"},
                {"value": "plan", "name": "Plan", "description": "Read and plan without changing anything"},
            ],
        }
    ]


def model_options():
    return [
        {
            "id": "model",
            "name": "Model",
            "category": "model",
            "currentValue": MODEL["current"],
            "options": [
                {"value": "fast", "name": "Fast"},
                {"value": "smart", "name": "Smart"},
                {"value": "claude-sonnet-4-5", "name": "Claude Sonnet 4.5"},
                {"value": "gpt-5", "name": "GPT-5"},
            ],
        }
    ]


def config_options():
    return mode_options() + model_options()


while True:
    line = sys.stdin.readline()
    if not line:
        break
    line = line.strip()
    if not line:
        continue
    msg = json.loads(line)
    method = msg.get("method")
    mid = msg.get("id")
    params = msg.get("params") or {}
    if method == "initialize":
        send(
            {
                "jsonrpc": "2.0",
                "id": mid,
                "result": {
                    "protocolVersion": 1,
                    "agentCapabilities": {},
                    "agentInfo": {"name": "fake-agent", "version": "0.1.0"},
                    "authMethods": [],
                },
            }
        )
    elif method == "session/new":
        send(
            {
                "jsonrpc": "2.0",
                "id": mid,
                "result": {"sessionId": "fake-session-1", "configOptions": config_options()},
            }
        )
    elif method == "session/set_config_option":
        if params.get("configId") == "mode":
            MODE["current"] = params.get("value") or MODE["current"]
        if params.get("configId") == "model":
            MODEL["current"] = params.get("value") or MODEL["current"]
        send(
            {
                "jsonrpc": "2.0",
                "id": mid,
                "result": {"configOptions": config_options()},
            }
        )
    elif method == "session/prompt":
        sid = params.get("sessionId", "")
        text = "".join(
            c.get("text", "") for c in params.get("prompt", []) if c.get("type") == "text"
        )
        if "slow" in text:
            update(
                sid,
                {
                    "sessionUpdate": "agent_message_chunk",
                    "content": {"type": "text", "text": "slow started"},
                },
            )
            while True:
                nxt = sys.stdin.readline()
                if not nxt:
                    break
                if json.loads(nxt).get("method") == "session/cancel":
                    break
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "cancelled"}})
            continue
        if text.startswith("image"):
            # A reply with a markdown image: the chat shows it zoomable.
            update(
                sid,
                {
                    "sessionUpdate": "agent_message_chunk",
                    "content": {"type": "text", "text": "![A tabsh icon](/app/icon-192.png)"},
                },
            )
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "tools please" in text:
            # One tool call that runs, then finishes with output.
            call = {"toolCallId": "tool-1", "title": "Read", "kind": "read", "status": "in_progress",
                    "rawInput": {"command": "cat notes.txt"}}
            update(sid, dict(call, sessionUpdate="tool_call"))
            time.sleep(1.5)
            update(sid, {"sessionUpdate": "tool_call_update", "toolCallId": "tool-1",
                         "status": "completed", "rawOutput": "tool output text"})
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "tools done"}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "streamed tool please" in text:
            # Each update resends the whole content array, as ACP says it does.
            update(sid, {"sessionUpdate": "tool_call", "toolCallId": "stream-1", "title": "Run",
                         "kind": "execute", "status": "in_progress",
                         "content": [{"type": "content", "content": {"type": "text", "text": "stream line 1"}}]})
            update(sid, {"sessionUpdate": "tool_call_update", "toolCallId": "stream-1", "status": "completed",
                         "content": [{"type": "content", "content": {"type": "text", "text": "stream line 1"}},
                                     {"type": "content", "content": {"type": "text", "text": "stream line 2"}}]})
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "streamed tool done"}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "ops please" in text:
            # Three tool calls in a row, text, then one more call.
            for n, title in enumerate(["Read", "Grep", "List"], start=1):
                update(sid, {"sessionUpdate": "tool_call", "toolCallId": "op-%d" % n, "title": title,
                             "kind": "read", "status": "completed",
                             "rawInput": {"command": "op %d input" % n}, "rawOutput": "op %d output" % n})
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "between calls"}})
            update(sid, {"sessionUpdate": "tool_call", "toolCallId": "op-4", "title": "Write",
                         "kind": "edit", "status": "completed", "rawOutput": "op 4 output"})
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "\n\nops done"}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "which config" in text:
            update(sid, {"sessionUpdate": "agent_message_chunk", "content": {"type": "text",
                         "text": "config: mode=%s model=%s" % (MODE["current"], MODEL["current"])}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "think please" in text:
            # Reasoning, then a plan update, then the answer.
            update(sid, {"sessionUpdate": "agent_thought_chunk",
                         "content": {"type": "text", "text": "pondering the problem"}})
            update(sid, {"sessionUpdate": "plan", "entries": [
                {"content": "Step one", "priority": "high", "status": "completed"},
                {"content": "Step two", "priority": "medium", "status": "pending"},
            ]})
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "thinking done"}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "exit-after-turn" in text:
            # Reply, end the turn, then quit: the daemon records the agent's exit.
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "exiting"}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            sys.stdout.flush()
            sys.exit(0)
        if "long please" in text:
            # A long reply, streamed delta by delta. `key=value` words in the
            # prompt change it: `count` deltas (150), `delay` ms between them
            # (30), and `unit=word` for one word per delta ("w<n> ") instead
            # of a line ("long line <n>" and a blank line).
            opts = dict(w.split("=", 1) for w in text.split() if "=" in w)
            count = int(opts.get("count", 150))
            delay = int(opts.get("delay", 30)) / 1000
            piece = "w%d " if opts.get("unit") == "word" else "long line %d\n\n"
            for n in range(1, count + 1):
                update(sid, {"sessionUpdate": "agent_message_chunk",
                             "content": {"type": "text", "text": piece % n}})
                time.sleep(delay)
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "long reply end"}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if text.startswith("markdown "):
            # A reply in markdown: every block the chat renders, a file path
            # (the prompt's) and raw HTML that must stay text.
            path = text[len("markdown "):].strip()
            reply = "\n".join(
                [
                    "## Heading two",
                    "",
                    "- first item",
                    "- second item",
                    "",
                    "| Col A | Col B |",
                    "| ----- | ----- |",
                    "| a1 | b1 |",
                    "",
                    "```",
                    "let code = 1;",
                    "```",
                    "",
                    "See [the docs](https://example.com/docs) and " + path + " here.",
                    "",
                    "Raw <b>bold</b> stays text.",
                    "",
                    'An <img src=x onerror="window.__agentHtmlRan=1"> image tag.',
                ]
            )
            update(
                sid,
                {"sessionUpdate": "agent_message_chunk", "content": {"type": "text", "text": reply}},
            )
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "permission" in text:
            if "bare" in text:
                opts = []
            elif "choose" in text:
                opts = [
                    {"optionId": "once", "name": "Allow once", "kind": "allow_once"},
                    {"optionId": "always", "name": "Allow always", "kind": "allow_always"},
                    {"optionId": "no", "name": "Reject", "kind": "reject_once"},
                ]
            else:
                opts = [
                    {"optionId": "allow", "name": "Allow", "kind": "allow_once"},
                    {"optionId": "deny", "name": "Deny", "kind": "reject_once"},
                ]
            send(
                {
                    "jsonrpc": "2.0",
                    "id": 9000,
                    "method": "session/request_permission",
                    "params": {
                        "sessionId": sid,
                        "toolCall": {"toolCallId": "tc-1", "title": "Fake tool"},
                        "options": opts,
                    },
                }
            )
            resp = json.loads(sys.stdin.readline() or "{}")
            outcome = (resp.get("result") or {}).get("outcome") or {}
            if outcome.get("outcome") == "selected":
                outcome_text = "selected:" + str(outcome.get("optionId"))
            else:
                outcome_text = str(outcome.get("outcome", "unknown"))
            update(
                sid,
                {
                    "sessionUpdate": "agent_message_chunk",
                    "content": {
                        "type": "text",
                        "text": "permission outcome: " + outcome_text,
                    },
                },
            )
        update(
            sid,
            {
                "sessionUpdate": "agent_message_chunk",
                "content": {"type": "text", "text": "fake reply: " + text},
            },
        )
        send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
    elif method == "session/cancel":
        pass
    elif mid is not None:
        send(
            {
                "jsonrpc": "2.0",
                "id": mid,
                "error": {"code": -32601, "message": "unknown method"},
            }
        )
