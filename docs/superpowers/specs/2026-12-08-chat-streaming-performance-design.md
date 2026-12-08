# Chat streaming performance (Phase A)

- Status: approved (2026-12-08, revision 4)
- Tracker: #296
- Areas:
  - `src/chat/` (manager, routes, transcript)
  - `web/src/app/chat/` (client, thread, turn, reasoning, optimistic, replay, panel, markdown)
  - `web/src/demo/daemon.ts`, `web/e2e/`
  - `docs/architecture.md` (the `chat/` rows for the daemon and the web)

This is Phase A of the chat work that followed a comparison with T3 Code (github.com/pingdotgg/t3code).

| Phase | Covers | Spec |
|---|---|---|
| A | Streaming performance | This spec |
| B | UX: folding tool runs, a jump-to-latest pill, editable queued messages | Its own, later |
| C | A virtualized list, done only after measuring | Its own, later |

Terms used here:

- **UI card:** a card whose agent runs over ACP (the Agent Client Protocol: JSON-RPC over the agent's stdio) and is drawn as a chat, not a terminal.
- **Chunk:** one normalized agent event (`UiChunk`, `src/chat/normalize.rs`).
- **History:** a card's chunks, in order. The daemon keeps them in memory (`LiveChat.history`) and in a JSONL file.
- **Flush:** the browser applying one batch of received chunks (`web/src/app/chat/panel.tsx`).

## What changes

| | Today | After | Criteria |
|---|---|---|---|
| Reconnect or switching cards | The whole history is replayed and every message re-parsed | Only the missed chunks are sent; earlier messages keep their DOM | F1 |
| Slow client | Missed chunks are silently dropped | Missed chunks are re-sent from history | F1.6 |
| Events per streamed reply | One per token, on disk and on the wire | At most one per 50 ms | F2 |
| Cost of one streamed delta in the browser | Grows with the thread: every chunk is rescanned and the whole message re-parsed | Only the tip: the last Markdown block, plus the current turn's state | F3 |
| Idle stream on a finished chat | Reads the JSONL file 10 times a second | No disk reads | F4 |

## Problem

Long sessions are where agents get used most, and today they get slower every turn. Streaming one token costs work that grows with the thread, and every reconnect costs the whole thread. The evidence, from code read on 2026-12-08:

- **Every token is its own event.** `LiveChat::record` appends one JSONL line, pushes to history and broadcasts once per ACP delta (`src/chat/manager.rs:95-105`, `src/chat/transcript.rs:26-41`). Each append also opens the file.
- **Each flush rescans the whole thread.**
  - `turnOpen`, `turnWaiting` and `turnThoughts` scan every chunk (`web/src/app/chat/turn.ts:5-40`, `web/src/app/chat/reasoning.ts:4-11`, `web/src/app/chat/panel.tsx:65-82`).
  - `applyChunk` copies the chunk array (`web/src/app/chat/thread.ts:117`).
- **Markdown re-parses the whole message on every flush.** `createMemo(() => chatTree(props.text))` (`web/src/app/chat/markdown.tsx:18`) does this, so one streamed message costs O(L²).
- **There is no resume.**
  - The daemon replays all history on every connection (`src/chat/routes.rs:153-156`), and the client replaces its transcript (`web/src/app/chat/panel.tsx:186-188`).
  - Switching to another card drops the stream (`panel.tsx:137-145`), so coming back pays this again.
  - On replacement, every Markdown memo re-parses unchanged text.
- **A slow client loses chunks.** When the broadcast (capacity 256, `src/chat/manager.rs:463`) lags, the route does `continue` (`src/chat/routes.rs:176`), and the missed chunks are gone until a reconnect.
- **An idle stream polls the disk.** With no live agent, the stream calls `subscribe` every 100 ms, which reads and parses the whole JSONL (`src/chat/routes.rs:179-188`, `src/chat/manager.rs:924`).

## Flows

### F1: Reconnecting resumes instead of replaying (walking skeleton)
`user's stream drops, or they switch to another card and back → the thread continues where it was, with no gap, no duplicates, and earlier messages left as they were`

What comes back on a resume:
- the chunks after the client's cursor;
- the existing message DOM, including tool and reasoning rows the user expanded.

What stays as today:
- the scroll jumps to the end on reactivation;
- the queue persists in localStorage;
- pending optimistic lines are matched by text.

Acceptance criteria:
- F1.1: Every history chunk on `GET /api/sessions/{id}/chat/stream` carries the SSE `id` `<epoch>:<n>`, the same shape as the terminal's `resume=<epoch>:<offset>` (`src/sessions/ws.rs:73-86`).
  - `n` is the count of history chunks up to and including this one. The client sends back the last `id` it saw as its cursor.
  - `epoch` is the daemon run's boot id plus a per-card generation. Two loads of the same card in one daemon run get the same epoch, whether or not an agent is live. The generation goes up only when positions can diverge from the file: a transcript append fails, or the file is removed or recreated.
  - The launch-failure `error` the route sends (`routes.rs`, `told`) is not a history chunk; it is sent only on a connection that began with `reset`, so a resume never repeats it. It has no `id`, and it doesn't move the client's cursor.
- F1.2: Given a client whose cursor is `E:N`, when it opens `…/chat/stream?resume=E:N`, E is the current epoch and 0 ≤ N ≤ the history's length, then:
  - the daemon sends exactly the chunks from position N onward (none if N is the length);
  - the client appends them;
  - the DOM nodes of earlier messages are the same nodes as before the reconnect.
- F1.3: Given a client that switched to another card and back, when its chat panel reactivates, then it reconnects with its cursor and receives no chunk it already had. This holds whether or not the card's agent is running, and across the agent stopping or starting in between.
- F1.4: Given no `resume`, or a `resume` that isn't usable (another epoch, `n` out of range, negative, or malformed), when the stream opens, then the daemon sends `event: reset` and then the full history, and the client replaces its transcript. Every full replay starts with `reset`, so the client follows one rule: replace on `reset`, append otherwise.
- F1.5: Given a daemon restart, when a client resumes with a cursor from the previous run, then it gets `reset` and the full history (the epoch changed).
- F1.6: Given a subscriber more than 256 chunks behind the broadcast, when the route sees `Lagged`, then it resubscribes from the count it has sent and continues. The client ends with every chunk exactly once.
- F1.7: The demo daemon (`web/src/demo/daemon.ts`, the in-memory daemon behind the landing page's `/demo/`) sends `id`s and honours `resume` and `reset` in the same way.
- F1.8: Given a `reset`, when the full history streams in, then the client paints the replaced transcript once, when it holds the `n` chunks that `reset` announced (`event: reset`, `data: {"n": <history length>}`), never a partial history. Today's quiet window and deadline (`web/src/app/chat/replay.ts`) go.

### F2: The daemon sends fewer, larger deltas
`user watches an agent stream a long reply → the text arrives in batches no more than 50 ms apart, and the transcript file grows by one line per batch, not per token`

Acceptance criteria:
- F2.1: Given a live agent sending text deltas, when they arrive within 50 ms of the first pending one, then the history, the JSONL file and the stream receive them as one merged `text_delta`, whose text is the deltas joined in order. The window is fixed: it starts at the first pending delta.
- F2.2: Given a pending merged delta, when any other chunk is recorded, then the pending delta is recorded first. This applies to chunks from any task: tool call, plan, permission, permission answer, user text, turn end, and error (including agent exit and prompt failure). The order of chunks is unchanged.
- F2.3: Given a pending delta and no further events, when 50 ms pass, then the delta is recorded.
- F2.4: F2.1–F2.3 also hold for `thought_delta`. A text delta and a thought delta are never merged together.

### F3: A streamed delta costs only the tip
`user watches a reply stream at the end of a thread with hundreds of turns → it stays as smooth as in a new thread`

Acceptance criteria:
- F3.1: An e2e test, driven by `web/e2e/fake-agent.py`, streams the same reply twice: at the end of a 20-turn thread and at the end of a 500-turn thread. It measures main-thread time per flush as the sum of the CDP `Performance.getMetrics` `ScriptDuration`, `LayoutDuration` and `RecalcStyleDuration` over the whole stream, divided by the number of flushes, so it includes rendering. Then:
  - at 500 turns that figure is within 3× of the 20-turn figure, or under 5 ms (relaxed from 2× or 1 ms by the owner on 2026-12-08; #312 restores 2×);
  - the PR records both figures twice: once at a first commit that adds only the measurement, and once after the change.
- F3.2: Given a streaming message with N top-level Markdown blocks, when a delta extends it, then:
  - the message's component stays mounted (the same DOM root before and after);
  - only the text from the start of the last block is parsed (measured by a test hook on the parse);
  - the DOM nodes of the earlier N−1 blocks are the same nodes.
- F3.3: Given a message containing a footnote (`[^x]`) or a reference definition (`[x]: url` on its own line), when it renders, then the whole message is re-parsed, as today, because those references cross blocks. F3.2 doesn't apply to such messages.
- F3.4: For every fixture in a Markdown corpus, the incremental render produces the same DOM as a whole-message parse, both when complete and at every streamed prefix. The corpus covers: indented fences and indented lists, lists with blank lines between items, fenced code containing blank lines, an unclosed fence while streaming, tables, block quotes, footnotes, reference links, and raw HTML that is dropped.
- F3.5: Given a transcript with 500 turns, when a delta is applied, then:
  - every block except the tip is the same object;
  - turn state and each block's turn number come from the previous state and the new chunk, and match a full rescan over every prefix of the test fixtures.

### F4: An idle chat costs nothing
`user leaves a finished chat card open → the daemon reads nothing until an agent starts on that card`

Acceptance criteria:
- F4.1: Given an open stream on a card with no live or starting agent, when 1 s passes, then the transcript file has been read at most once, for the initial replay.
- F4.2: Given that idle stream, when an agent starts on the card, then within 200 ms of the first new chunk being recorded, the stream sends that chunk and every later one, continuing from the count it had sent, with no `reset`.

## Approach

**Chosen: give each chunk a resumable cursor, merge deltas where every chunk is recorded, and make the browser's turn state and Markdown incremental.**

- **Resume (F1).** One call, `subscribe(id, resume)`, serves three cases:
  - a new connection;
  - a lagged subscriber, which resubscribes from the count it has sent;
  - an idle stream picking up a newly started chat.

  The route already resubscribes and skips what it has sent (`routes.rs:183-186`); this generalizes that. The client keeps the last `id` it saw and sends it as `?resume=`. A query parameter, not `Last-Event-ID`, matches the terminal socket. The client reads its stream with `fetch`, so it would have to set either one itself.
- **Merging (F2).** The pending delta lives in `LiveChat`, under the history lock. `record()` flushes it before recording any other chunk, so chunks recorded by other tasks (`dispatch`, `answer`, `note_agent_exit`, prompt failure) keep their order. A one-shot 50 ms timer flushes a quiet tail. `record()` writes the transcript file under the history lock too, so the file's order always matches memory, even with the timer as a second writer.
- **Browser state (F3.5).** `Transcript` drops its `chunks` array and carries folded turn state. `turnOpen`, `turnWaiting` and `turnThoughts` become pure step functions, `(state, chunk) → state`, with the same rules as today.
  - The panel derives Loading as `pendingUser().length > 0 || (turn.open && !turn.sawAgent)`. That is today's rule: a pending line opens a turn, and queued lines are ignored.
  - Each block records its turn number when it is appended, replacing `turnStarts`'s scan over every block (`panel.tsx:83-91`). Updating the last line skips `replaceLineAt`'s search for its block.
  - `stabilizeBlocks` and `stabilizeSessionBlocks`, never called, are deleted. A `reset` replaces the transcript wholesale.
- **Markdown (F3.2–F3.4).**
  - **First, stop the remount.** Today the tip message is torn down and mounted again on every flush. `thread.ts` replaces the last `ChatLine` object on each delta (`replaceLineAt`, `thread.ts:200-226`), and `Block` draws lines with `<For each={seg().lines}>` (`parts.tsx:146`, `:164`). That `For` matches by object, which is Solid 2's default, so the `Part` and its `Markdown` are rebuilt from scratch. Those `For`s become `keyed={false}`, matched by position like the blocks already are.
  - **Then parse only the tail.** `parseIncremental(prev, text)` reuses the previous tree's top-level nodes up to the last one, and re-parses the text from the start of the line that node begins on (micromark puts a node's offset after its indent) with the same remark pipeline. It falls back to a full parse when `text` doesn't extend `prev.text`, or when the message has a footnote or a reference definition. The cut points come from the parser, so no hand-written block rules are needed.
  - The component keeps `prev` in its own memo. There is no module-level cache: `markdown.ts` stays pure.

Rejected:
- **A Solid 2 store with `reconcile`.** It is more churn, with new store semantics, for the same outcome as the incremental fold. The pure fold keeps the unit tests.
- **Paragraph pacing, as T3 Code does it** (`apps/server/src/orchestration-v2/assistantStreaming.ts:217`: deliver at Markdown boundaries every ≤400 ms). Decided 2026-12-08 by the owner: plain 50 ms merging only, because pacing at paragraphs makes text feel laggy.
- **Merging only what is already queued in the event pump, with no timer.** Tokens usually arrive slower than the pump drains them, so it would rarely merge anything.
- **Holding the pending delta in the event pump.** Chunks recorded from other tasks would overtake it (F2.2).
- **A per-card "chat started" channel for idle streams.** The 100 ms tick stays, but it checks the in-memory live map, then the transcript file's size (a `stat`, not a read), and calls `subscribe` only when either changed. The size check catches an agent that starts and exits between two ticks. That is a few lines and needs no new registry.
- **An LRU cache of parsed Markdown.** The incremental parse already skips unchanged blocks. A cache would only help on remount, and resume removes most remounts.
- **Splitting the text at blank lines by hand.** It re-implements CommonMark's block rules, and gets lists and fences wrong. The parser's own node offsets are exact.
- **Keeping the transcript file open for appending.** Merged deltas cut file opens to at most about 20 a second, and an open handle adds lifecycle work (agent exit, `seal_open_turn` as a second writer).
- **A new epoch per load from the file.** Every switch back to a card whose agent isn't running would replay the whole history.
- **Event sourcing, or effect/rpc over a WebSocket, as T3 Code does it.** It doesn't fit the daemon's SSE-and-POST design, and the cursor gets the reconnect benefit.

Shapes:

```
// src/chat/routes.rs (CHANGED) wire format
GET /api/sessions/{id}/chat/stream?resume=<epoch>:<n>
event: reset\ndata: {"n":<history length>}\n\n          (NEW) before every full replay
id: <epoch>:<n>\ndata: {"type":"text_delta",…}\n\n       (CHANGED) every history chunk
```

```rust
// src/chat/manager.rs (CHANGED)
pub(crate) fn subscribe(&self, session_id: &str, resume: Option<(&str, u64)>) -> Subscription;
pub(crate) struct Subscription {
    pub epoch: String,
    pub reset: bool,        // resume unusable or absent: replay is the full history
    pub from: u64,          // position of replay[0]
    pub replay: Vec<UiChunk>,
    pub rx: Option<broadcast::Receiver<UiChunk>>,
}
```

```ts
// web/src/app/chat/thread.ts (CHANGED)
export interface Transcript {
  lines: ChatLine[];
  blocks: ChatBlock[];
  answered: ReadonlySet<string>;
  cursor: string | null;   // (NEW) last SSE id seen, `<epoch>:<n>`
  turn: TurnState;         // (NEW)
}                          // chunks: ChatChunk[] (REMOVED)
export interface TurnState {
  open: boolean;           // a user_text opened a turn that no turn_end/error has closed
  sawAgent: boolean;       // this turn has visible agent output (text, tool, plan, permission)
  thoughts: string[];      // thought text per turn; [0] is before the first user message
}
// ChatBlock gains `turn: number` (NEW): the turn it belongs to, set when appended

// web/src/app/chat/client.ts (CHANGED)
export function openChatStream(sessionId: string, resume: string | null, on: {
  chunk(id: string | null, c: ChatChunk): void;   // id null only for the launch-failure error
  reset(): void;
}): () => void;

// web/src/app/chat/markdown.ts (NEW export)
export function parseIncremental(prev: { text: string; tree: Root } | null, text: string): Root;
```

Tests that assert today's behaviour:

| Test | Change |
|---|---|
| `web/src/app/chat/replay.test.ts` | Changes: replacing now follows `reset`, not "the first window" |
| `web/src/app/chat/client.test.ts` | Changes: the parser returns `id` and `reset` |
| `web/src/app/chat/parts.test.ts` (`:159-180`, `stabilizeBlocks`; `:210`, `:240`, read `chunks`) | Changes: `stabilizeBlocks` tests removed; `chunks` reads move to `turn` |
| `web/src/app/chat/turn.test.ts`, `reasoning.test.ts` | Changes: same cases, run through the step functions |
| `web/src/app/chat/optimistic.test.ts` | Changes: `withOptimisticUser` goes, since Loading reads `pendingUser` directly; `takePending` unchanged |
| `web/src/app/chat/markdown.test.ts` | Unchanged; gains `parseIncremental` cases |
| `src/chat/routes.rs` `chat_stream_replays_history_then_stays_open`, `chat_stream_before_start_receives_later_chunks`, `launch_ui_failure_reaches_the_chat_stream` | Change: assert `reset`, `id`s, and that the failure has no `id`; new `resume` and lag cases |
| `web/e2e/chat-ui.spec.ts` | Unchanged; must still pass (it covers markdown, tools, queue, stick-to-bottom) |

## Out of scope

- Phase B (UX) and Phase C (virtualization, and unmounting hidden chat panels).
- Compacting existing token-level JSONL files. Old files load and replay as they are; only new chunks are merged.
- Syntax highlighting, and streaming terminal output separately.
- The separate quick-fixes PR: IME, permission options, copy button, and tool content being appended.

## Open questions

None. The owner decided the 50 ms window and "no paragraph pacing" on 2026-12-08.

## Revision log

- 2026-12-08, revision 2, from the plan review:
  - The epoch is stable for a daemon run (F1.1, F1.3, F1.5), not new on every file load. A new epoch per load would have made every finished chat replay in full.
  - The cursor is a count, like the terminal's (F1.1, F1.2).
  - F1.8 is new: a `reset` replay still paints only once it is complete.
  - F3.1's measurement now includes rendering, has a noise floor, and gets its baseline from a measurement-only commit.
  - F3.2 is new in part: it adds the tip remount fix and replaces `splitBlocks` with `parseIncremental`.
  - F3.5 covers turn numbers, and is proven by equivalence with a full rescan.
  - The open transcript handle is dropped.
- 2026-12-08, revision 3, from a fresh re-check:
  - `reset` carries the history length, so F1.8 paints only a complete replay.
  - The launch failure is sent only after `reset`.
  - The incremental parse cuts at the start of the line.
  - F3.1 adds layout and style time.
  - The idle tick also checks the file's size.
  - File writes happen under the history lock.
- 2026-12-08, revision 4: F3.1 relaxed from 2× to 3× (or under 5 ms) by the owner. The remaining cost is page-level `:has()` style recalculation outside chat, tracked in #312.

## Release notes

Long chats stay fast: replies stream smoothly however long the thread gets, and switching between chat cards no longer reloads the whole conversation.
