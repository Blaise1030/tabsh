# Chat tool output loads on expand

- Status: approved (2026-12-08)
- Tracker: none yet (the owner approved the direction in chat on 2026-12-08; the plan opens the item)
- Areas:
  - `src/chat/` (routes, manager, normalize)
  - `src/state.rs` (the `every_route_is_guarded` test)
  - `web/src/app/chat/` (tool, client, parts)
  - `web/e2e/` (a fixture built on `fake-agent.py seed`)
  - `docs/architecture.md` (the `chat/` rows)

Follows [Chat streaming performance](2026-12-08-chat-streaming-performance-design.md) (Phase A, #296) and keeps its resume protocol exactly as it is. This spec's criteria are numbered `X1.1`, `X2.1`, … so they don't clash with Phase A's `F1.1`, `F2.1`, ….

Terms:

- **UI card:** a card whose agent runs over ACP and is drawn as a chat.
- **Chunk:** one normalized agent event (`UiChunk`, `src/chat/normalize.rs`). A tool call is a `tool_call` chunk, then `tool_call_update` chunks; the page folds them into one row per `toolCallId` (the agent's id for the call; `web/src/app/chat/thread.ts`).
- **Position, epoch:** each history chunk's SSE id is `<epoch>:<n>`. `n` counts from 1; the epoch is the daemon run plus the card's generation, and positions in one epoch never change (Phase A, F1.1).
- **Tool output:** the `content` and `rawOutput` fields of a tool chunk's `tool_call` object.
- **Replay:** a chunk the stream sends from history rather than as it is recorded: a new connection, a resume, a resubscribe after lag, or an idle stream picking up a chat. **Live:** sent as recorded.
- **Stand-in:** the small object that takes the place of an elided field.
- **Row:** a tool call's line in the thread; its body is the part that opens when the user expands it.

## What changes

| | Today | After | Criteria |
|---|---|---|---|
| Replay of a tool chunk | The whole `content` and `rawOutput`, however big | A field over 2 KiB is a stand-in; smaller fields stay inline | X1 |
| Opening the 54 MB chat | A 55.2 MB stream | About 7.7 MB | X1.6 |
| Expanding a tool row | Output is already in the page | Fetched on the first expand, then kept | X2 |
| Live tool chunks | Whole | Whole (no change) | X3 |
| The fetch fails | n/a | The row says so; Retry | X4 |
| `GET …/chat`, Copy on a reply, find-in-page | Full history; reply text only; no collapsed output | No change | X5 |

## Problem

Opening a chat card replays its whole history, and tool output is nearly all of it. Measured on the owner's real transcripts (aggregate sizes only; no content is in the repo):

- The biggest transcript is 54.3 MB in 24,643 chunks. Of that, 50.7 MB is `tool_call_update` chunks and one chunk is 4 MB. A second transcript is 50 MB, 38.7 MB of it tool output.
- In the biggest one, `content` is 48.0 MB of the 51.0 MB of tool chunks. 352 output fields are over 2 KiB and hold 47.7 MB; 1,874 fields of 2 KiB or less hold 0.47 MB. `rawInput` is 1.1 MB and `rawOutput` 0.18 MB.
- Across three large transcripts (4,247 calls) each call's `content` arrived in one update; none had a second. By bytes, `content` is 69.6 MB image items (239, base64), 30.2 MB diff items and 10.0 MB text. **The page draws neither images nor diffs** (`toolOutput` in `web/src/app/chat/tool.ts` reads only `text`), so about 91% of what a refresh downloads is never shown.
- Refresh with that chat open (headless Chromium, dev daemon): the stream is 55.2 MB. On loopback the page is idle after 0.7–0.9 s. Throttled to 100 Mbps the stream alone takes 4.4–4.5 s (5.5–5.7 s to idle). With tool output stripped: 7.2 MB, 0.55 s at 100 Mbps, and the JS heap falls from 138 MB to 84 MB.
- Main-thread paint (about 0.2–0.3 s, 6,449 DOM nodes) does not change when output is stripped, because tool rows render folded. That is out of scope.

So the win is mainly for a slow or remote link (a phone on the daemon's shared address) and for page memory; on loopback it is under a second either way. The cost recurs on every refresh, every reset, and every first open of a card, and the user opens almost no rows.

## Flows

### X1: A long chat opens with stand-ins for big tool output (walking skeleton, with X2)
`user opens or refreshes a long chat → the thread paints from a stream a fraction of the size, every tool row still in place`

Stays as it is: the chunk count, each chunk's SSE `id`, `event: reset` with `{"n": <history length>}`, `?resume=`, the paint rule of `replay.ts`, the transcript file. Nothing is deleted or rewritten on disk.

Acceptance criteria:
- X1.1: Given a `tool_call` or `tool_call_update` chunk whose `content` is over 2048 bytes (the field's compact JSON), when the stream replays it, then its `content` is `{"tabsh_elided": {"at": "<the chunk's own SSE id>"}}`. The chunk's `type`, its SSE `id`, every other key of `tool_call`, and the number of chunks sent are as for an unelided replay.
- X1.2: Given `rawOutput` over 2048 bytes, then it is replaced the same way, independently of `content`. The 2048-byte test is on one field of one chunk, not on the merged row. A field of exactly 2048 bytes stays inline; 2049 is elided.
- X1.3: Only `tool_call` and `tool_call_update` chunks are rewritten. Every other type passes whole, including `permission`.
- X1.4: Given each way a replay starts (no `resume`, a usable `resume`, a lag resubscribe, an idle stream picking up a chat), then it elides by X1.1–X1.3. The Phase A tests for ids, `resume`, `reset`, lag and idle ticks (`src/chat/routes.rs`, `web/src/app/chat/replay.test.ts`, `client.test.ts`, `web/e2e/chat-resume.spec.ts`) keep passing unchanged: none sends a field over 2 KiB.
- X1.5: Given a stand-in, then the page's merge (`mergeToolCall`) and its output rule treat it as a field that is not output, and `tool.test.ts`'s existing cases pass unchanged.
- X1.6: Given a synthetic fixture shaped like the 54 MB transcript (below), when a client opens `GET …/chat/stream` with no `resume`, then the body is at most 9 MB. The test gates on bytes, which don't vary between machines.

  | Fixture, headless Chromium, dev daemon | Today | Bound after |
  |---|---|---|
  | Stream bytes | 55.2 MB | 9 MB (about 7.7 MB expected) |
  | Stream time at 100 Mbps | 4.4–4.5 s | 1.0 s |
  | JS heap | 138 MB | 100 MB |

  The PR records the three figures before and after. Time and heap are recorded, not gated in CI: timing gates there have been flaky (`docs/superpowers/retros/trial-log.md`, #299).
- X1.7: Given the fixture, when it is opened, then the transcript file is byte-identical before and after, and `GET …/chat` returns the same bytes as on `main`.

The fixture extends `fake-agent.py seed` (the seed `web/e2e/chat-long-thread.spec.ts` already uses), writes to a temporary data dir, and uses filler text and filler base64. What it must match, from the real transcript: 24,643 chunks, of which 19,161 thought chunks (3.0 MB) and 4,175 tool chunks; 352 output fields over 2 KiB totalling 47.7 MB (149 image items, 32 diff items, the rest text; the largest 4 MB); 1,874 fields of 2 KiB or less totalling 0.47 MB. No real transcript is read by, or copied into, the repo.

### X2: Expanding a tool row shows its output (walking skeleton, with X1)
`user expands a tool row whose output was elided → sees its command, then its output, as for any other row`

X1 and X2 ship together: eliding without the fetch would hide output, and the fetch without eliding does nothing.

Acceptance criteria:
- X2.1: Given a row with a stand-in, when the user expands it, then the page sends `GET /api/sessions/{id}/chat/output?at=<at>` for each distinct `at` among the row's stand-ins (usually one). While it waits the body shows the command and cwd, if any, and "Loading output…". When the answers arrive, the page puts the returned fields back into the row's fields and the output rule (X2.2) runs. The body is then the same `<pre>` (command, cwd, a blank line, the output text), with the same height limit, that an inline row shows. If there is no output text, the body says "No output."
- X2.2: The output rule is today's, unchanged: the text of `rawOutput` if it is a non-empty string; otherwise the text items of `content`, taken from `item.content` when that is an object and from the item otherwise, joined by newlines.
- X2.3: A row that has a stand-in is expandable even when its output turns out to have no text. Today such a row opens only if it has a command or cwd; this is a deliberate change. In the 54 MB transcript, 11 of the 352 big fields hold no text (44 KB); the other 341 do.
- X2.4: Given a row that was fetched, when the user collapses and expands it again, or collapses and expands the "N operations" group around it, then no second request is sent. The page keeps the resulting text in a map keyed by the row's `at`s, with no size cap (the text in the 54 MB transcript is about 1.1 MB in all), and clears it on `reset`.
- X2.5: Given chunks that merge into one row (a later non-null field replaces the earlier one), then: stand-in then stand-in uses the later `at`; inline then stand-in uses the stand-in (it replaces the inline field); stand-in then inline uses the inline field and sends no request; a `rawOutput` stand-in beside an inline `content`, and two stand-ins at different chunks, send one request per distinct `at`. Each is a test case.
- X2.6: Given a valid `at`, when the daemon answers `GET …/chat/output`, then the body is `{"content": <value>, "rawOutput": <value>}` holding only the fields that chunk recorded, whole and never elided. `n` is the 1-based position in the stream's SSE id (chunk `n` is the `n`-th history chunk); `n` of 0, or past the history, is 404.
- X2.7: The answer is a read, never a write. The daemon reads the live history under its lock without copying it, or, with no live agent, the transcript file without sealing an open turn (the load the stream uses appends a `turn_end` to the file; the fetch must not). A `turn_end` is never a tool chunk, so every tool chunk has the same position either way.
- X2.8: Given the 54 MB fixture with no live agent, when the largest text output is requested, then it answers within 1.0 s on loopback. The request is for the text-bearing tool chunk with the highest `n` (the worst case for a read that parses to chunk `n`), and the handler does the file read off the async workers (`spawn_blocking`). Recorded in the PR, not gated in CI; the design is revisited if it is not met (see Approach).
- X2.9: Given a request for output, then an `at` whose epoch is not the card's current one is 410, and an unknown card is 404. The check is the one `subscribe` uses, and the answer needs no live agent for either.

### X3: Live tool output is unchanged
`user watches a tool run → its output streams into the open row as it does today`

Acceptance criteria:
- X3.1: Given a connected stream and a tool call being recorded, when a chunk arrives live, then it is sent whole, with no stand-in at any size.
- X3.2: Given a refresh while a tool is still running, then the replay carries stand-ins for the chunks so far, and each later live chunk replaces them with inline fields. An expanded row shows the live text and sends no request for it.
- X3.3: Given a stream that dropped and resumed (or lagged), when the missed chunks are a replay and carry a stand-in for a field the row held inline, then the stand-in replaces it (X2.5) and an open row shows "Loading output…" and fetches it once. It never shows the old and new text together. This is accepted: it takes a gap in the stream, with the row open, on a call whose output is over 2 KiB.

### X4: Failure and offline
`the fetch fails → the row says so and the user can try again`

Acceptance criteria:
- X4.1: Given a failed request (the network is down, the daemon is unreachable, 401, or a 5xx), then the body keeps the command and cwd and shows "Couldn't load output." with a Retry button. Retry sends the request again. The page never retries by itself. Inline rows and the stream's own reconnect are unaffected.
- X4.2: Given 404 or 410 (the card is gone, the position is out of range, or the epoch has changed), then the body shows "This output is no longer available." with no Retry. A `reset` that follows gives the row a new `at`, and expanding works again.
- X4.3: Given a request in flight when the row is removed, the page resets, or the card is switched, then it is aborted and its answer is dropped.
- X4.4: A failed request leaves nothing in the page's kept text (X2.4), so Retry always asks again.

### X5: Everything else sees what it saw before
`user copies a reply, a script reads the history, the demo runs → same as today`

Acceptance criteria:
- X5.1: `GET /api/sessions/{id}/chat` returns every chunk whole, as today. It is the full-fidelity read (`web/e2e/chat-ui.spec.ts` reads it).
- X5.2: Copy on an agent reply copies the same text as before: it never held tool output (`copy.ts`). The page has no tool-output search and no transcript export today, so there is nothing else to keep.
- X5.3: Browser find-in-page is unchanged: it already can't see a collapsed row's output. The kit's collapsible mounts its panel only while open (`present` in `@ui-sdk/core`'s `components/collapsible/collapsible.js`; `ToolRow` sets neither `keepMounted` nor `hiddenUntilFound`), and `web/e2e/chat-ui.spec.ts` asserts the output is hidden until the row is opened.
- X5.4: The demo daemon (`web/src/demo/daemon.ts`) is not changed: its tool calls carry no output, so its replays hold no stand-in. Its page code runs the same X1.5 rule.

Existing tests that assert behaviour this spec touches, and whether they change:

| Test | Asserts today | Changes? |
|---|---|---|
| `web/src/app/chat/tool.test.ts`: `toolDetail` cases | The detail string from inline output | No; `toolDetail` keeps its result for inline rows |
| `web/src/app/chat/parts.test.ts` | Part and tool rendering with inline output | No |
| `web/e2e/chat-ui.spec.ts`: collapsed Tool, "resent content shows once", the group | Inline output hidden until opened, shown once, in the group | No (outputs are under 2 KiB); new cases added alongside |
| `src/chat/routes.rs` `chat_stream_*`, `src/state.rs` `every_route_is_guarded` | The stream's replay; the guarded routes | The stream tests: no. The guard test gains the new route |

### X6: Access
`a request for output → the same guard, the same card, nothing else`

Acceptance criteria:
- X6.1: The route is in `chat::routes()`, so `state.rs` puts it behind the guard. `every_route_is_guarded` lists it, and it answers 401 without a token and 403 for a bad Host, as the other chat routes do.
- X6.2: The route's only inputs are the card id in the path and `at`. The file read is the card's own transcript at `transcript::path(data_dir, id)`, which refuses an id that isn't `[A-Za-z0-9_-]+`. `at` is parsed as `<epoch>:<n>` with `n` a `u64`, never used as a path, and can't name another card's chunk. An `at` that doesn't parse is 400.
- X6.3: The response carries only `content` and `rawOutput` of one `tool_call` or `tool_call_update` chunk; any other chunk is 404. It sends `Cache-Control: no-store`: the output can hold secrets, and a browser's disk cache would keep them outside the daemon's data dir. The stand-in's `at` holds the epoch and a position, no file path.
- X6.4: The page draws the fetched text as text in a `<pre>`, never as markup (the architecture's no-markup invariant).
- X6.5: The `security-review` skill runs on the PR and its result is recorded there: the route reads a user's transcript from disk (`docs/conventions/ai-sdlc.md`, Security row). The daemon is single-user and the guard keeps other origins and remote peers out, so no bound on concurrent reads is added; a non-live read parses the file, and the page sends one request per user expand.

## Approach

**Chosen: on replay, the daemon swaps each tool output field over 2 KiB for a stand-in naming its chunk; the page fetches that one chunk when the row is first expanded.**

```mermaid
sequenceDiagram
  participant P as Page
  participant D as Daemon
  P->>D: GET …/chat/stream (reset or resume)
  D-->>P: chunks; big tool fields are stand-ins; live chunks whole
  Note over P: rows paint folded, a few KB each
  P->>D: GET …/chat/output?at=E:N (first expand of a row)
  D-->>P: {"content": …, "rawOutput": …} of chunk N
```

- **Why the chunk position, not the `toolCallId`.** The page keeps one row per call by replacing a field with the newest chunk's (`mergeToolCall`), so the row's output is the field in the last chunk that carried it. A stand-in that names its own chunk, merged by that same rule, always names the right one. The daemon never folds chunks, and the answer is exactly what was sent. A stale position is a clean 410.
- **The stand-in is the field.** `content` becomes an object where ACP puts an array; `rawOutput` becomes an object. The page already ignores a `content` that isn't an array and a `rawOutput` that isn't a string, and its merge already replaces by key, so no merge rule changes.
- **Only `at`.** Not the size, not a text flag, not a first line. A `text` flag would need the daemon to know the page's display rule, which is the duplication this design avoids by returning raw fields. In the 54 MB transcript it would have spared a fetch for 11 of 352 outputs. A first line would put a slice of output in the stream for nothing: a collapsed row shows none.
- **Replay only.** Live chunks go out whole, so an open row of a running tool updates as it does today and nothing needs a refetch while it streams (Open question 2).
- **The threshold.** 2 KiB per field. In the 54 MB transcript, the 352 fields over 2 KiB hold 99.0% of the output bytes. Eliding the 1,874 small ones too would save 0.5 MB more (0.9% of the file) and add a round trip to each of those outputs, which open at once today. Across three large transcripts, 93% of tool chunk bytes sit in the 17% of tool chunks over 2 KiB.
- **Fetch cost of what the page never draws.** The fetch returns the fields whole. Of the 341 big fields with text, 149 also hold an image (mean about 280 KB, largest about 4 MB), so expanding such a row downloads an image the page drops (Open question 4).
- **Reading a chunk.** `chunk_at(session_id, epoch, n)` checks the epoch the way `subscribe` does, then reads index `n−1` of the live history under its lock (never `history()`, which clones the lot), or from the file when no agent is live. The file path parses lines until it reaches chunk `n`, counting as `load` counts (unreadable lines skipped), and writes nothing (X2.7). The plan decides whether that is a new reader or `load` split in two.

Shapes (the contract; names are the plan's to settle):

```jsonc
// A replayed tool chunk, content over 2 KiB (CHANGED: `content` is a stand-in)
{"type": "tool_call_update", "session_id": "…",
 "tool_call": {"toolCallId": "t1", "status": "completed",
               "content": {"tabsh_elided": {"at": "7f3a-2:1042"}}}}

// GET /api/sessions/{id}/chat/output?at=<epoch>:<n>   (NEW)
// 200 {"content": …, "rawOutput": …}   fields as recorded, either may be absent
// 400 `at` malformed · 404 no card, n out of range, or not a tool chunk
// 410 `at`'s epoch is not the current one · 401/403 by the guard
```

Page: `tool.ts` gains one rule that finds a field's stand-in (an object whose only key is `tabsh_elided` with a string `at`) and one rule that gives the output text of a row given any fetched fields (X2.2); `client.ts` gains the fetch through `daemonFetch`; `ToolRow` takes the card's id (the group passes it down) and holds the fetch state per row.

Rejected:
- **Elide all tool output.** One rule and 0.5 MB more saved, but every expand needs a round trip, including 1,874 small outputs that open instantly today.
- **Also elide live chunks.** Smaller page heap in long live sessions, but each update of a running tool would need a new fetch for an open row, and the stand-in would change on every update. Revisit if live heap matters.
- **Fetch by `toolCallId`.** The daemon would fold the history on every expand.
- **A `text` flag, a size, or a first line in the stand-in.** See above.
- **Strip images and diffs only.** It leaves 10 MB of text in the stream and needs the daemon to know the page's display rule for every item type.
- **An offset index beside the transcript for the non-live fetch.** Parsing to chunk `n` is about 0.3 s on 54 MB by estimate (not measured). X2.8 checks that; an index (a new file next to user data) is added only if it fails.
- **Relying on HTTP compression.** It would not change the page's parse time or heap, which is where the 138 → 84 MB came from, and base64 images compress poorly.
- **An HTTP cache for fetched output.** A chunk is immutable within an epoch, so it would work, but it would keep possible secrets in the browser's disk cache (X6.3). The page's own in-memory map (X2.4) does the job.

## Out of scope

- Drawing images, diffs or terminals in a tool row (they are fetched whole and dropped; Phase B can use them).
- Loading fewer turns, or a virtualized list: the 0.2–0.3 s paint and 6,449 DOM nodes stay.
- The daemon's memory: `subscribe` still clones the whole history and holds it for a live card.
- Thought deltas (19,161 chunks, 3.0 MB in the big transcript), `rawInput`, and `permission` chunks. They are small next to tool output; `rawInput` is 2% of that transcript.
- A tool-output search, a transcript export, or a Copy button on tool rows. None exists today.
- Eliding in the demo daemon, until its tool calls carry output.

## Open questions

Each is decided in this draft with the recommended answer; the owner can change any, and the line says what moves.

1. **Threshold: 2 KiB per field, or all tool output?** Recommended: 2 KiB. All output would save only 0.5 MB more and put a round trip before 1,874 small outputs. Changes X1.1, X1.2, X1.6 (the 9 MB bound falls to about 7.5 MB).
2. **Live chunks: whole, or stand-ins too?** Recommended: whole. A running tool's open row keeps updating with no fetch; the page's heap holds what was sent live until the next reload. Changes X3 and adds a refetch rule for open rows.
3. **Address a chunk by position (`<epoch>:<n>`), or by `toolCallId`?** Recommended: position. No fold on the daemon, exactly what was sent, a clear 410 after a restart. Changes X2.6, X2.7, X4.2 and the stand-in.
4. **The fetch returns `content` and `rawOutput` whole (images and diffs included, up to about 4 MB), or only the text the row draws?** Recommended: whole. The page keeps one display rule and Phase B can draw diffs. The price: 149 of 341 text-bearing outputs in the big transcript also carry an image, mean about 280 KB (22 ms at 100 Mbps, about 0.3 s for the largest). A text-only answer puts the display rule in the daemon as well. Changes X2.6 and the stand-in's reach.

## Release notes

Opening or refreshing a long chat is much lighter: big tool output (file reads, command output, diffs) is no longer sent until you expand that tool row. Short output opens at once; big output loads in a moment.
