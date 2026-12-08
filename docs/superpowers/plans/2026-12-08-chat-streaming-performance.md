# Chat streaming performance (Phase A): slice plan

- Status: approved (2026-12-08)
- Spec: docs/superpowers/specs/2026-12-08-chat-streaming-performance-design.md (revision 4)
- Parent: #296

```mermaid
graph LR
  S1[1 Resume + idle]
  S2[2 Merge deltas]
  S3[3 Tip-only streaming]
  S1 -. rebase .- S3
```

All three slices start together. Slices 1 and 3 both change `Transcript` and the panel's stream loop, so whichever merges second rebases onto the other.

**Shared seams.** Whoever lands second rebases, then:
- runs `npm run build` again for `src/app.html` and `src/app-assets/` (never hand-merge them);
- re-applies its `chat/` row in `docs/architecture.md`.

The seams:
- the embedded app: slices 1 and 3;
- the `chat/` rows of `docs/architecture.md`: every slice;
- `web/e2e/fake-agent.py`: slices 2 and 3. Each adds parameters, such as delta count, delay and a seeded long transcript, to the existing `long please` streaming mode rather than adding a near-duplicate mode;
- `web/e2e/chat-ui.spec.ts`: slices 2 and 3;
- `.github/scripts/select-e2e.mjs` and its test: slices 1 and 3.

Every slice that changes `web/src` rebuilds the embedded app in the same commit (`docs/conventions/verification.md`).

## Slice 1: Resume a chat stream, and keep idle streams off the disk

- Tracker: #297
- Depends on: none
- Flow: `user's stream drops, or they switch to another card and back → the thread continues where it was, with no gap, no duplicates, and earlier messages left as they were`. Also: `user leaves a finished chat card open → the daemon reads nothing until an agent starts on that card`.
- Acceptance criteria (copied from the spec, revision 3):
  - F1.1: Every history chunk on `GET /api/sessions/{id}/chat/stream` carries the SSE `id` `<epoch>:<n>`, the same shape as the terminal's `resume=<epoch>:<offset>` (`src/sessions/ws.rs:73-86`). `n` is the count of history chunks up to and including this one; the client sends back the last `id` it saw as its cursor. `epoch` is the daemon run's boot id plus a per-card generation: two loads of the same card in one daemon run get the same epoch, whether or not an agent is live, and the generation goes up only when positions can diverge from the file (a transcript append fails, or the file is removed or recreated). The launch-failure `error` the route sends (`routes.rs`, `told`) is not a history chunk: it has no `id`, doesn't move the client's cursor, and is sent only on a connection that began with `reset`, so a resume never repeats it.
  - F1.2: Given a client whose cursor is `E:N`, when it opens `…/chat/stream?resume=E:N`, E is the current epoch and 0 ≤ N ≤ the history's length, then the daemon sends exactly the chunks from position N onward (none if N is the length), the client appends them, and the DOM nodes of earlier messages are the same nodes as before the reconnect.
  - F1.3: Given a client that switched to another card and back, when its chat panel reactivates, then it reconnects with its cursor and receives no chunk it already had. This holds whether or not the card's agent is running, and across the agent stopping or starting in between.
  - F1.4: Given no `resume`, or a `resume` that isn't usable (another epoch, `n` out of range, negative, or malformed), when the stream opens, then the daemon sends `event: reset` and then the full history, and the client replaces its transcript. Every full replay starts with `reset`.
  - F1.5: Given a daemon restart, when a client resumes with a cursor from the previous run, then it gets `reset` and the full history (the epoch changed).
  - F1.6: Given a subscriber more than 256 chunks behind the broadcast, when the route sees `Lagged`, then it resubscribes from the count it has sent and continues. The client ends with every chunk exactly once.
  - F1.7: The demo daemon (`web/src/demo/daemon.ts`) sends `id`s and honours `resume` and `reset` in the same way.
  - F1.8: Given a `reset`, when the full history streams in, then the client paints the replaced transcript once, when it holds the `n` chunks that `reset` announced (`event: reset`, `data: {"n": <history length>}`), never a partial history. Today's quiet window and deadline (`web/src/app/chat/replay.ts`) go.
  - F4.1: Given an open stream on a card with no live or starting agent, when 1 s passes, then the transcript file has been read at most once, for the initial replay.
  - F4.2: Given that idle stream, when an agent starts on the card, then within 200 ms of the first new chunk being recorded, the stream sends that chunk and every later one, continuing from the count it had sent, with no `reset`.
- End-to-end tests:
  - `web/e2e/chat-resume.spec.ts`:
    1. Open a UI card with `fake-agent.py` and send a prompt; the reply finishes.
    2. Put a `data-probe` attribute on the first agent message's element.
    3. Switch to another card and back. Assert the probe is still on the same element, the reply text appears once, and the stream request carried `resume=`.
    4. Stop the agent, then switch away and back again. Assert the same, with no `reset`.
    5. Reload the page. Assert the transcript is shown once, from the full replay after `reset`.
  - `src/chat/routes.rs`, API-level idle test:
    1. Open the stream on a finished card.
    2. Wait 1 s, then assert this card's transcript-load count is 1. The test-only counter in `transcript.rs` is kept per `(data_dir, session_id)`.
    3. Start the agent and send a prompt. Assert the new chunks arrive with `id`s continuing from the replay, and that no `reset` was sent.
    4. Start an agent that records chunks and exits within one tick. Assert its chunks still reach the stream.
  - The existing `web/e2e/chat-ui.spec.ts` "loading the app wakes no agent … opening it does" must still pass.
- Unit tests:
  - F1.1 (`src/chat/routes.rs`): `id`s are `E:1..n`; the launch failure has no `id`. This updates `launch_ui_failure_reaches_the_chat_stream`.
  - F1.2:
    - `routes.rs`: `resume=E:N` sends chunks from N onward, and nothing when N is the length.
    - `web/src/app/chat/client.test.ts`: the parser returns `id`.
    - `replay.test.ts`: chunks with no `reset` before them are appended.
  - F1.3: e2e steps 3 and 4. `panel.tsx` isn't a pure module, so it gets no unit test.
  - F1.4:
    - `routes.rs`: no resume, another epoch, out of range, negative and malformed each give `reset` and then a full replay.
    - `client.test.ts`: `event: reset` is parsed.
  - F1.5 (`manager.rs`): two loads in one run give the same epoch; a new boot id gives a different one; a failed append bumps the generation.
  - F1.6: driven on the route's `unfold` stream directly, with a receiver held and not polled:
    - record more than 256 chunks that can't be merged (`tool_call`);
    - assert the lag path ran (a `Lagged` was seen);
    - assert positions 1..n arrive exactly once, in order.
  - F1.7: new `web/src/demo/daemon.test.ts`.
  - F1.8 (`replay.test.ts`): after `reset {n}`, nothing is painted until `n` chunks have arrived; then they are painted once.
  - F1.1 (`routes.rs`): the launch failure is sent after `reset`, and not on a resumed connection.
  - F4.1: the per-card load-counter test.
  - F4.2: the continuation test, which updates `chat_stream_before_start_receives_later_chunks`.
- Touches:
  - `src/chat/manager.rs`: `subscribe`, the epoch generation per card, and the boot id;
  - `src/chat/routes.rs`: `stream`; `Lagged`; the idle tick checks the in-memory live map, then the file's size by `stat`, before `subscribe`;
  - `src/chat/transcript.rs`: the test counter;
  - `web/src/app/chat/{client.ts,thread.ts,replay.ts,panel.tsx}`;
  - `web/src/demo/daemon.ts`;
  - `.github/scripts/select-e2e.mjs` and `select-e2e.test.mjs` (add `chat-resume` to the chat rule);
  - `docs/architecture.md`.
- Builds:
  - the wire format (`id`, `reset {n}`, `?resume=`);
  - `subscribe(id, resume) -> Subscription`;
  - `Transcript.cursor`;
  - `openChatStream(sessionId, resume, { chunk, reset })`.
- Owner: one maintainer · Shared seams: `LiveChat` in `manager.rs` (slice 2); `Transcript` and the panel's stream loop (slice 3); plus the shared seams above
- Not in this slice: merging deltas (2); removing `chunks`, the scans and the Markdown work (3)
- Done when: every criterion above has a passing test, the end-to-end tests pass, the required checks are green, and the PR links this item

## Slice 2: The daemon merges deltas into 50 ms batches

- Tracker: #298
- Depends on: none
- Flow: `user watches an agent stream a long reply → the text arrives in batches no more than 50 ms apart, and the transcript file grows by one line per batch, not per token`
- Acceptance criteria:
  - F2.1: Given a live agent sending text deltas, when they arrive within 50 ms of the first pending one, then the history, the JSONL file and the stream receive them as one merged `text_delta`, whose text is the deltas joined in order. The window is fixed: it starts at the first pending delta.
  - F2.2: Given a pending merged delta, when any other chunk is recorded, then the pending delta is recorded first. This applies to chunks from any task: tool call, plan, permission, permission answer, user text, turn end, and error (including agent exit and prompt failure). The order of chunks is unchanged.
  - F2.3: Given a pending delta and no further events, when 50 ms pass, then the delta is recorded.
  - F2.4: F2.1–F2.3 also hold for `thought_delta`. A text delta and a thought delta are never merged together.
- End-to-end test: `web/e2e/chat-ui.spec.ts`, new case:
  1. `fake-agent.py` (its `long please` mode, with count 100 and delay 5 ms) streams 100 one-word deltas.
  2. Assert the reply renders in full and in order.
  3. Assert `GET …/chat` holds between 2 and 30 `text_delta`s for that turn.
- Unit tests (`src/chat/manager.rs`, with `tokio::time::pause`):
  - F2.1: deltas within the window become one merged chunk.
  - F2.2: a pending delta is recorded before each of these: a tool call, a `permission_answered` from `answer`, a `user_text` from `dispatch`, and an `error` from `note_agent_exit`.
  - F2.3: a lone delta is recorded after 50 ms.
  - F2.4: text and thought deltas are kept apart.
  - F2.2: after concurrent timer flushes and `record`s from other tasks, the JSONL file's order equals the history's.
- Touches: `src/chat/manager.rs` (`LiveChat`: the pending delta under the history lock, `record` writing the file under the same lock, the one-shot flush timer), `web/e2e/fake-agent.py`, `docs/architecture.md`
- Builds: none of the spec's public shapes; the pending delta is internal to `LiveChat`
- Owner: one maintainer · Shared seams: `LiveChat` in `manager.rs`, where slice 1 changes `subscribe` and the epoch; plus the shared seams above
- Not in this slice: compacting old JSONL files (out of scope)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item
## Slice 3: A streamed reply costs only the tip, however long the thread

- Tracker: #299
- Depends on: none to start. Rebase onto slice 1 once it merges: both change `Transcript` and the panel's stream loop. Whichever merges second adapts.
- Flow: `user watches a long Markdown reply stream at the end of a thread with hundreds of turns → it stays as smooth as in a new thread, and earlier paragraphs, lists and code blocks stay put`
- Acceptance criteria:
  - F3.1: An e2e test, driven by `web/e2e/fake-agent.py`, streams the same reply twice: at the end of a 20-turn thread and at the end of a 500-turn thread. It measures main-thread time per flush as the sum of the CDP `Performance.getMetrics` `ScriptDuration`, `LayoutDuration` and `RecalcStyleDuration` over the whole stream, divided by the number of flushes, so it includes rendering. Then:
    - at 500 turns that figure is within 3× of the 20-turn figure, or under 5 ms (relaxed from 2× or 1 ms by the owner on 2026-12-08; #312 restores 2×);
    - the PR records both figures twice: once at a first commit that adds only the measurement, and once after the change.
  - F3.5: Given a transcript with 500 turns, when a delta is applied, then:
    - every block except the tip is the same object;
    - turn state and each block's turn number come from the previous state and the new chunk, and match a full rescan over every prefix of the test fixtures.
  - F3.2: Given a streaming message with N top-level Markdown blocks, when a delta extends it, then:
    - the message's component stays mounted (the same DOM root before and after);
    - only the text from the start of the last block is parsed (measured by a test hook on the parse);
    - the DOM nodes of the earlier N−1 blocks are the same nodes.
  - F3.3: Given a message containing a footnote (`[^x]`) or a reference definition (`[x]: url` on its own line), when it renders, then the whole message is re-parsed, as today, because those references cross blocks. F3.2 doesn't apply to such messages.
  - F3.4: For every fixture in a Markdown corpus, the incremental render produces the same DOM as a whole-message parse, both when complete and at every streamed prefix. The corpus covers indented fences and indented lists, lists with blank lines between items, fenced code containing blank lines, an unclosed fence while streaming, tables, block quotes, footnotes, reference links, and raw HTML that is dropped.
- End-to-end tests:
  - `web/e2e/chat-long-thread.spec.ts`:
    1. The slice's first commit adds only this spec, a flush counter (dev build only) and `fake-agent.py`'s seeded-transcript option. Record the baseline figures at that commit.
    2. Seed a card's transcript JSONL with 20 finished turns, then with 500.
    3. Open the card and send a prompt that streams about 200 deltas.
    4. Read `ScriptDuration`, `LayoutDuration` and `RecalcStyleDuration` before and after the stream, sum the deltas, and divide by the flush count. Take the best of 3 runs.
    5. Assert the bound.
  - `web/e2e/chat-ui.spec.ts`, new case:
    1. `fake-agent.py` streams, delta by delta, a reply made of a heading, a paragraph, a list and a fenced code block.
    2. Mark the message root and the heading's element.
    3. Let the rest stream.
    4. Assert both marks are still on the same elements, and the whole reply renders correctly.
- Unit tests:
  - F3.5 (`turn.test.ts`, `reasoning.test.ts`): folding with the step functions equals today's `turnOpen`, `turnWaiting` and `turnThoughts` at every prefix of the fixtures.
  - F3.5 (`parts.test.ts`): block turn numbers equal today's `turnStarts` at every prefix; blocks before the tip are the same objects.
  - F3.5 (`optimistic.test.ts`): Loading is "pending, or open with no agent output yet"; queued lines are ignored.
  - F3.2 (`markdown.test.ts`): over a growing message, a parse hook shows each call parses only from the start of the last top-level node's line.
  - F3.3: `parseIncremental` falls back to a full parse for footnotes and for reference definitions.
  - F3.4: for every corpus fixture, at every prefix, `parseIncremental` deep-equals `chatTree(text)` (positions excluded).
- Touches:
  - `web/src/app/chat/parts.tsx`: `keyed={false}` on the two line `For`s (`:146`, `:164`); the block's `turn` replaces `turnStarts`;
  - `web/src/app/chat/markdown.ts` (`parseIncremental`) and `markdown.tsx` (the memo keeps `prev`);
  - `web/src/app/chat/{thread.ts,turn.ts,reasoning.ts,optimistic.ts,panel.tsx}` and their tests: remove `chunks`; add a last-line fast path in `replaceLineAt`;
  - `web/e2e/fake-agent.py`;
  - `.github/scripts/select-e2e.mjs` and `select-e2e.test.mjs` (add `chat-long-thread`);
  - `docs/architecture.md`.
- Builds:
  - adds `parseIncremental`, `TurnState` and `ChatBlock.turn`;
  - removes `Transcript.chunks`, `withOptimisticUser`, `stabilizeBlocks` and `stabilizeSessionBlocks`.
- Owner: one maintainer · Shared seams: `Transcript` and the panel's stream loop (slice 1), plus the shared seams above
- Not in this slice: virtualization (Phase C)
- Done when: every criterion above has a passing test, the end-to-end tests pass, the required checks are green, and the PR links this item

## Criteria coverage

| Criterion | Slice |
|---|---|
| F1.1, F1.2, F1.3, F1.4, F1.5, F1.6, F1.7, F1.8, F4.1, F4.2 | 1 |
| F2.1, F2.2, F2.3, F2.4 | 2 |
| F3.1, F3.2, F3.3, F3.4, F3.5 | 3 |

## Review resolutions (plan, round 1)

After review, the owner asked for fewer slices (2026-12-08). The five slices were regrouped by spec flow into three: resume and idle, merging, and tip-only streaming. The criteria and tests are unchanged.


Both reviewers raised two Blockers, which changed the spec (revision 2):
- **The epoch was new on every file load,** so finished chats would replay in full. Fixed: the epoch is stable for a daemon run.
- **The tip message remounted on every flush.** Fixed by the `keyed={false}` change and `parseIncremental` in slice 4.

| Finding | Severity | Resolution |
|---|---|---|
| Lag between slices 1 and 2 becomes a permanent gap | Major | Fixed: F1.6 moved into slice 1 |
| The `reset` replay has no end, so a partial paint comes back | Major | Fixed: `reset` carries `n`; F1.8 |
| The perf hook misses render cost; the ratio is noisy | Major | Fixed: CDP script + layout + style time over flushes, a 1 ms floor, best of 3 |
| The baseline can't be measured on `main` | Major | Fixed: a measurement-only first commit |
| `select-e2e` won't run the new specs | Major | Fixed: added to slices 1 and 5 |
| Shared seams not listed | Major | Fixed: the Shared seams section |
| The lag test may not lag | Major | Fixed: non-mergeable chunks, driven directly, lag asserted |
| A global load counter flakes | Major | Fixed: counted per card |
| Hand-written block splitting | Major | Fixed: `parseIncremental` uses the parser's offsets |
| The open file handle is untested | Major | Fixed: dropped |
| Unnamed scans (`turnStarts`, `replaceLineAt`) | Major | Fixed: named in slice 5 |
| Slice 6 → 5 dependency not needed | Nit | Fixed: removed (slice 5 now depends on slice 1 only, reason stated) |
| Untestable "or" unit tests; a signature test | Nit | Fixed: firm tests; an equivalence property |
| Slice 4's bound undefined | Nit | Fixed: between 2 and 30 |
| The cursor counts differently from the terminal | Nit | Fixed: the cursor is a count |
| `parts.ts(x)`; slice 2's architecture row | Nit | Fixed |
| "Modelled on `flush-under-load.spec.ts`" | Nit | Fixed: pointer removed |

Re-check by a fresh reviewer (6 Majors, all fixed; spec revision 3):
- `reset` carries `n`, so a replay is never painted in part;
- the launch failure is sent only after `reset`;
- the incremental parse cuts at line start, and the corpus gains indented fences and lists;
- F3.1 adds layout and style time;
- the idle tick `stat`s the file to catch an agent that starts and exits between ticks;
- file writes happen under the history lock.

## Deployment

Merge only: merging into `main` updates the release PR, and merging that builds and publishes everything through `.github/workflows/release.yml`, with no manual steps (`docs/conventions/ai-sdlc.md` § Deployment). The daemon and the web app ship in one binary. A page still open from the old version reconnects without `resume` and ignores `id` and the unknown `reset` frame (`client.ts` drops unknown types), so it keeps working until it reloads.
