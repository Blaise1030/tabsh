#!/usr/bin/env python3
"""Minimal ACP agent for e2e. Same stdio shape as src/chat/acp.rs's fake agent."""
import json
import os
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


# `fake-agent --profile <name>` picks the options the agent advertises: `full`
# (the default), `models-only`, `mode-only`, `none` or `one-vendor` (the
# model list without GPT: one vendor, so no rail). The embedded copy in
# src/chat/acp.rs takes the first four; `one-vendor` is only here.
PROFILE = "full"
if "--profile" in sys.argv[1:-1]:
    PROFILE = sys.argv[sys.argv.index("--profile") + 1]

MODE = {"current": "ask"}
MODEL = {"current": "fast"}
# The agent reports reasoning levels for its current model only, so each model
# has its own list ("smart" has other names) and its own current level.
EFFORT = {"fast": "medium", "smart": "standard", "claude-sonnet-4-5": "medium", "gpt-5": "medium"}
EFFORT_LEVELS = {
    "smart": [
        {"value": "standard", "name": "Standard"},
        {"value": "extended", "name": "Extended thinking"},
    ],
}
DEFAULT_LEVELS = [
    {"value": "low", "name": "Low"},
    {"value": "medium", "name": "Medium"},
    {"value": "high", "name": "High"},
    {"value": "xhigh", "name": "Extra high"},
]


def effort_options():
    # Named as Codex names it, so a client that guessed the id would fail.
    model = MODEL["current"]
    return [
        {
            "id": "reasoning_effort",
            "name": "Reasoning effort",
            "category": "thought_level",
            "currentValue": EFFORT[model],
            "options": EFFORT_LEVELS.get(model, DEFAULT_LEVELS),
        }
    ]


# Claude's two on/off selects (`off` and `on`, as an agent sends a client that
# has no boolean options). Speed belongs to a model: "smart" does not offer it.
SPEED = {"current": "off"}
ULTRACODE = {"current": "off"}
ON_OFF = [{"value": "off", "name": "Off"}, {"value": "on", "name": "On"}]


def speed_options():
    if MODEL["current"] == "smart":
        return []
    return [
        {
            "id": "fast",
            "name": "Fast mode",
            "category": "speed",
            "description": "About 2.5x faster output at a higher price",
            "currentValue": SPEED["current"],
            "options": ON_OFF,
        }
    ]


def ultracode_options():
    return [
        {
            "id": "ultracode",
            "name": "Ultracode",
            "category": "model_config",
            "description": "Spends extra effort on hard problems",
            "currentValue": ULTRACODE["current"],
            "options": ON_OFF,
        }
    ]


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
    if PROFILE == "one-vendor":
        return [
            {**o, "options": [c for c in o["options"] if c["value"] != "gpt-5"]}
            for o in model_options()
        ]
    if PROFILE == "models-only":
        return model_options()
    if PROFILE == "mode-only":
        return mode_options()
    if PROFILE == "none":
        return []
    return mode_options() + model_options() + effort_options() + speed_options() + ultracode_options()


def config_result():
    # An agent with no options sends no `configOptions` at all.
    options = config_options()
    return {"configOptions": options} if options else {}


def markdown_section(n):
    """One section of a Markdown reply: a heading, a paragraph, a list and a
    fenced code block (with a blank line inside the fence)."""
    return (
        "## Section %d\n\n"
        "This is paragraph %d of the reply, long enough to wrap over a line or two "
        "in the chat, with `inline code` and **bold** words in it.\n\n"
        "- first point of %d\n- second point of %d\n- third point of %d\n\n"
        "```python\ndef section_%d():\n    return %d\n\nprint(section_%d())\n```\n\n"
    ) % (n, n, n, n, n, n, n, n)


def markdown_deltas(count):
    """At least `count` deltas of a Markdown reply, a few words each, cut
    mid-block as tokens are; whole sections, so the reply ends after a block."""
    deltas = []
    n = 0
    while len(deltas) < count:
        n += 1
        words = markdown_section(n).split(" ")
        for i in range(0, len(words), 3):
            piece = " ".join(words[i:i + 3])
            deltas.append(piece if i + 3 >= len(words) else piece + " ")
    return deltas


def long_options(text):
    """`long please [count=N] [delay=MS] [unit=word] [md]`: how many deltas
    (150), the milliseconds between them (30), and their shape: a numbered
    line and a blank line, one word ("w<n> ") with `unit=word`, or Markdown
    sections with `md`."""
    opts = {"count": 150, "delay": 0.03, "unit": "line", "md": False}
    for word in text.split():
        if word.startswith("count="):
            opts["count"] = int(word[len("count="):])
        elif word.startswith("delay="):
            opts["delay"] = int(word[len("delay="):]) / 1000
        elif word.startswith("unit="):
            opts["unit"] = word[len("unit="):]
        elif word == "md":
            opts["md"] = True
    return opts


def seed(path, turns):
    """Write `turns` finished turns to the transcript JSONL at `path`, the
    shape the daemon records (`src/chat/normalize.rs`), so a card opens on a
    long thread without streaming it first."""
    sid = "fake-session-1"
    with open(path, "w") as out:
        for n in range(1, turns + 1):
            for chunk in (
                {"type": "user_text", "session_id": sid, "text": "seeded prompt %d" % n},
                {"type": "text_delta", "session_id": sid, "text": markdown_section(n)},
                {"type": "text_delta", "session_id": sid, "text": "seeded reply %d end" % n},
                {"type": "turn_end", "session_id": sid, "stop_reason": "end_turn"},
            ):
                out.write(json.dumps(chunk) + "\n")


# `fake-agent seed <path> <turns>`: seed a transcript and exit (the e2e
# specs run this before opening the card); otherwise speak ACP on stdio.
if len(sys.argv) == 4 and sys.argv[1] == "seed":
    seed(sys.argv[2], int(sys.argv[3]))
    sys.exit(0)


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
                "result": dict(config_result(), sessionId="fake-session-1"),
            }
        )
    elif method == "session/set_config_option":
        if params.get("configId") == "mode":
            MODE["current"] = params.get("value") or MODE["current"]
        if params.get("configId") == "model":
            MODEL["current"] = params.get("value") or MODEL["current"]
        if params.get("configId") == "reasoning_effort":
            EFFORT[MODEL["current"]] = params.get("value") or EFFORT[MODEL["current"]]
        if params.get("configId") == "fast":
            SPEED["current"] = params.get("value") or SPEED["current"]
        if params.get("configId") == "ultracode":
            ULTRACODE["current"] = params.get("value") or ULTRACODE["current"]
        send(
            {
                "jsonrpc": "2.0",
                "id": mid,
                "result": config_result(),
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
        if "big tool please" in text:
            # `big tool please <path>`: one tool call with output over 2 KiB, held
            # running until the file at <path> exists, then finished with other
            # output over 2 KiB. Lets a spec reload or leave the card meanwhile.
            release = text.split("big tool please", 1)[1].strip()
            big = lambda word: word + " " + "filler " * 500 + word + " end"
            call = {"toolCallId": "big-1", "title": "Big", "kind": "read", "status": "in_progress",
                    "rawInput": {"command": "cat big.txt"},
                    "content": [{"type": "content", "content": {"type": "text", "text": big("first")}}]}
            update(sid, dict(call, sessionUpdate="tool_call"))
            for _ in range(600):
                if os.path.exists(release):
                    break
                time.sleep(0.05)
            update(sid, {"sessionUpdate": "tool_call_update", "toolCallId": "big-1", "status": "completed",
                         "content": [{"type": "content", "content": {"type": "text", "text": big("second")}}]})
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "big tool done"}})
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
        if "flip mode" in text:
            # The agent changes its own mode and says so. A subagent (another
            # ACP session id) sends the same update, which is not this card's.
            other = "code" if MODE["current"] == "ask" else "ask"
            owner = "fake-subagent-1" if "subagent" in text else sid
            if owner == sid:
                MODE["current"] = other
            options = config_options()
            for o in options:
                if o["id"] == "mode":
                    o["currentValue"] = other
            update(owner, {"sessionUpdate": "config_option_update", "configOptions": options})
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "fake reply: " + text}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "which config" in text:
            # The agent's own state: each option's current value, in its order.
            state = " ".join("%s=%s" % (o["id"], o["currentValue"]) for o in config_options())
            update(sid, {"sessionUpdate": "agent_message_chunk", "content": {"type": "text",
                         "text": "config: " + state}})
            send({"jsonrpc": "2.0", "id": mid, "result": {"stopReason": "end_turn"}})
            continue
        if "ponder awhile" in text:
            # Eight thought chunks, spread out, so each one reaches the page on its own.
            for n in range(8):
                update(sid, {"sessionUpdate": "agent_thought_chunk",
                             "content": {"type": "text", "text": "thought %d " % n}})
                time.sleep(0.15)
            update(sid, {"sessionUpdate": "agent_message_chunk",
                         "content": {"type": "text", "text": "pondered"}})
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
            # A long reply, streamed delta by delta (long_options).
            opts = long_options(text)
            if opts["md"]:
                deltas = markdown_deltas(opts["count"])
            else:
                piece = "w%d " if opts["unit"] == "word" else "long line %d\n\n"
                deltas = [piece % n for n in range(1, opts["count"] + 1)]
            for delta in deltas:
                update(sid, {"sessionUpdate": "agent_message_chunk",
                             "content": {"type": "text", "text": delta}})
                time.sleep(opts["delay"])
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
        if "two permissions" in text:
            # Two requests at once, answered in any order: one outcome each.
            for rid, title in ((9001, "First tool"), (9002, "Second tool")):
                send({"jsonrpc": "2.0", "id": rid, "method": "session/request_permission",
                      "params": {"sessionId": sid,
                                 "toolCall": {"toolCallId": "tc-%d" % rid, "title": title},
                                 "options": [
                                     {"optionId": "allow", "name": "Allow", "kind": "allow_once"},
                                     {"optionId": "deny", "name": "Deny", "kind": "reject_once"},
                                 ]}})
            outcomes = {}
            while len(outcomes) < 2:
                resp = json.loads(sys.stdin.readline() or "{}")
                if resp.get("id") in (9001, 9002):
                    picked = ((resp.get("result") or {}).get("outcome") or {}).get("optionId")
                    outcomes[resp["id"]] = str(picked)
            update(sid, {"sessionUpdate": "agent_message_chunk", "content": {"type": "text",
                         "text": "permission outcomes: %s %s" % (outcomes[9001], outcomes[9002])}})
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
