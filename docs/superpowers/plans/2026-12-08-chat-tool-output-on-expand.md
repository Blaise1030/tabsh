# Chat tool output loads on expand: slice plan

- Status: approved (2026-12-08)
- Spec: docs/superpowers/specs/2026-12-08-chat-tool-output-on-expand-design.md (approved 2026-12-08; X2.9 added and X2.8 tightened after the plan review, both listed at the plan gate)
- Parent: (tracker id filled in when tracked)

```mermaid
graph LR
  S1["1 Expand a big tool row; the 54 MB chat opens light (skeleton)"] --> S2["2 Rows keep and merge output"]
  S2 --> S3["3 A failed fetch says so"]
```

The spec's X1 and X2 ship together, so slice 1 holds both and the proof of the headline result (X1.6). Slice 3 waits for slice 2 because X4.3 and X4.4 act on the kept-text map and the in-flight handling that slice 2 adds. Slices are built one after another: all three change `ToolRow`.

Criteria coverage (32 of 32, each in exactly one slice): slice 1 has X1.1–X1.7, X2.1–X2.3, X2.6–X2.9, X3.1, X5.1–X5.4, X6.1–X6.5; slice 2 has X2.4, X2.5, X3.2, X3.3; slice 3 has X4.1–X4.4.

## Slice 1: Expand a big tool row and see its output; the 54 MB chat opens light

- Tracker: (filled in when tracked)
- Depends on: none
- Flow: user refreshes a long chat → the stream is a fraction of the size with every tool row in place; expands a row with big output → sees its command, then its output
- Acceptance criteria:
  - X1.1: Given a `tool_call` or `tool_call_update` chunk whose `content` is over 2048 bytes (the field's compact JSON), when the stream replays it, then its `content` is `{"tabsh_elided": {"at": "<the chunk's own SSE id>"}}`. The chunk's `type`, its SSE `id`, every other key of `tool_call`, and the number of chunks sent are as for an unelided replay.
  - X1.2: Given `rawOutput` over 2048 bytes, then it is replaced the same way, independently of `content`. The 2048-byte test is on one field of one chunk, not on the merged row. A field of exactly 2048 bytes stays inline; 2049 is elided.
  - X1.3: Only `tool_call` and `tool_call_update` chunks are rewritten. Every other type passes whole, including `permission`.
  - X1.4: Given each way a replay starts (no `resume`, a usable `resume`, a lag resubscribe, an idle stream picking up a chat), then it elides by X1.1–X1.3. The Phase A tests for ids, `resume`, `reset`, lag and idle ticks (`src/chat/routes.rs`, `web/src/app/chat/replay.test.ts`, `client.test.ts`, `web/e2e/chat-resume.spec.ts`) keep passing unchanged: none sends a field over 2 KiB.
  - X1.5: Given a stand-in, then the page's merge (`mergeToolCall`) and its output rule treat it as a field that is not output, and `tool.test.ts`'s existing cases pass unchanged.
  - X1.6: Given a synthetic fixture shaped like the 54 MB transcript (below), when a client opens `GET …/chat/stream` with no `resume`, then the body is at most 9 MB. The test gates on bytes, which don't vary between machines.
  - X1.7: Given the fixture, when it is opened, then the transcript file is byte-identical before and after, and `GET …/chat` returns the same bytes as on `main`.
  - X2.1: Given a row with a stand-in, when the user expands it, then the page sends `GET /api/sessions/{id}/chat/output?at=<at>` for each distinct `at` among the row's stand-ins (usually one). While it waits the body shows the command and cwd, if any, and "Loading output…". When the answers arrive, the page puts the returned fields back into the row's fields and the output rule (X2.2) runs. The body is then the same `<pre>` (command, cwd, a blank line, the output text), with the same height limit, that an inline row shows. If there is no output text, the body says "No output."
  - X2.2: The output rule is today's, unchanged: the text of `rawOutput` if it is a non-empty string; otherwise the text items of `content`, taken from `item.content` when that is an object and from the item otherwise, joined by newlines.
  - X2.3: A row that has a stand-in is expandable even when its output turns out to have no text. Today such a row opens only if it has a command or cwd; this is a deliberate change. In the 54 MB transcript, 11 of the 352 big fields hold no text (44 KB); the other 341 do.
  - X2.6: Given a valid `at`, when the daemon answers `GET …/chat/output`, then the body is `{"content": <value>, "rawOutput": <value>}` holding only the fields that chunk recorded, whole and never elided. `n` is the 1-based position in the stream's SSE id (chunk `n` is the `n`-th history chunk); `n` of 0, or past the history, is 404.
  - X2.7: The answer is a read, never a write. The daemon reads the live history under its lock without copying it, or, with no live agent, the transcript file without sealing an open turn (the load the stream uses appends a `turn_end` to the file; the fetch must not). A `turn_end` is never a tool chunk, so every tool chunk has the same position either way.
  - X2.8: Given the 54 MB fixture with no live agent, when the largest text output is requested, then it answers within 1.0 s on loopback. The request is for the text-bearing tool chunk with the highest `n` (the worst case for a read that parses to chunk `n`), and the handler does the file read off the async workers (`spawn_blocking`). Recorded in the PR, not gated in CI; the design is revisited if it is not met (see Approach).
  - X2.9: Given a request for output, then an `at` whose epoch is not the card's current one is 410, and an unknown card is 404. The check is the one `subscribe` uses, and the answer needs no live agent for either.
  - X3.1: Given a connected stream and a tool call being recorded, when a chunk arrives live, then it is sent whole, with no stand-in at any size.
  - X5.1: `GET /api/sessions/{id}/chat` returns every chunk whole, as today. It is the full-fidelity read (`web/e2e/chat-ui.spec.ts` reads it).
  - X5.2: Copy on an agent reply copies the same text as before: it never held tool output (`copy.ts`). The page has no tool-output search and no transcript export today, so there is nothing else to keep.
  - X5.3: Browser find-in-page is unchanged: it already can't see a collapsed row's output. The kit's collapsible mounts its panel only while open (`present` in `@ui-sdk/core`'s `components/collapsible/collapsible.js`; `ToolRow` sets neither `keepMounted` nor `hiddenUntilFound`), and `web/e2e/chat-ui.spec.ts` asserts the output is hidden until the row is opened.
  - X5.4: The demo daemon (`web/src/demo/daemon.ts`) is not changed: its tool calls carry no output, so its replays hold no stand-in. Its page code runs the same X1.5 rule.
  - X6.1: The route is in `chat::routes()`, so `state.rs` puts it behind the guard. `every_route_is_guarded` lists it, and it answers 401 without a token and 403 for a bad Host, as the other chat routes do.
  - X6.2: The route's only inputs are the card id in the path and `at`. The file read is the card's own transcript at `transcript::path(data_dir, id)`, which refuses an id that isn't `[A-Za-z0-9_-]+`. `at` is parsed as `<epoch>:<n>` with `n` a `u64`, never used as a path, and can't name another card's chunk. An `at` that doesn't parse is 400.
  - X6.3: The response carries only `content` and `rawOutput` of one `tool_call` or `tool_call_update` chunk; any other chunk is 404. It sends `Cache-Control: no-store`: the output can hold secrets, and a browser's disk cache would keep them outside the daemon's data dir. The stand-in's `at` holds the epoch and a position, no file path.
  - X6.4: The page draws the fetched text as text in a `<pre>`, never as markup (the architecture's no-markup invariant).
  - X6.5: The `security-review` skill runs on the PR and its result is recorded there: the route reads a user's transcript from disk (`docs/conventions/ai-sdlc.md`, Security row). The daemon is single-user and the guard keeps other origins and remote peers out, so no bound on concurrent reads is added; a non-live read parses the file, and the page sends one request per user expand.
- End-to-end test: `web/e2e/chat-tool-output.spec.ts`: seed a card with one tool call whose `content` is over 2 KiB, one under, and one big call whose output has no text; open the card; check the replayed chunk for the big one holds a stand-in and the small one stays inline; expand the big row and see "Loading output…" then its text in a `<pre>` (a script-looking string shows as text, X6.4); expand the no-text row and see "No output." (X2.3); expand the small row with no request to `/chat/output`; read `GET …/chat` and see both whole.
- Unit tests: one per criterion that can be one (X1.1, X1.2, X1.3, X1.4, X1.5, X1.6, X1.7, X2.1, X2.2, X2.3, X2.6, X2.7, X2.8, X2.9, X3.1, X5.1, X5.2, X5.3, X5.4, X6.1, X6.2, X6.3, X6.4, X6.5, except the ones below): Rust tests in `src/chat/routes.rs` (replay elision, the route, 400/404/410, no-store, no write) and `src/state.rs` (`every_route_is_guarded`); `tool.test.ts` for the pure rules (stand-in, output text) and `client.test.ts` for the fetch. The large-history check (X1.6, X1.7, X2.8) is a Rust test that builds the 54 MB-shaped fixture in a temporary data dir, so it needs no browser and does not touch `fake-agent.py seed`. The fixture ends every turn with `turn_end`, so loading it never writes. X1.7 compares `GET …/chat` with the fixture builder's own serialization, not with `main`. X1.6 gates on bytes (at most 9 MB). X2.8 asks for the text-bearing tool chunk with the highest `n`, is recorded in the PR with the stream time and heap before and after, and is not gated. X5.1 is `chat-ui.spec.ts`'s existing read of the history. X5.2, X5.3 and X5.4 are guarded by the existing `copy.ts` tests, the existing collapsed-row assertion in `chat-ui.spec.ts`, and the demo daemon's unchanged output; the PR names them. X6.5 is the `security-review` result on the PR.
- Touches: `src/chat/routes.rs`, `src/chat/manager.rs` (`chunk_at`, sharing `subscribe`'s epoch check), `src/chat/transcript.rs` (`load` split into a parse step and a seal step; `chunk_at` calls only the parse step), `src/chat/normalize.rs` if the stand-in lives there, `src/state.rs`, `web/src/app/chat/{tool.ts,client.ts,parts.tsx,thread.ts}`, `web/e2e/chat-tool-output.spec.ts`, `docs/architecture.md` (`chat/` rows), the embedded app rebuild (`src/app.html`, `src/app-assets/`)
- Builds: the stand-in, `GET …/chat/output` (its file read in `spawn_blocking`), `chunk_at`, the page's stand-in and output rules, and the 54 MB-shaped fixture
- Owner: the maintainer  ·  Shared seams: `ToolRow` and the stream replay in `routes.rs` (slices 2 and 3 build on both)
- Not in this slice: the kept-text map and merge cases (slice 2), failure states (slice 3). Until slice 3 merges, a failed fetch leaves "Loading output…", so the release PR is held (see Deployment)
- If X2.8 fails: stop and take the offset-index design change (a new file beside the transcript) back to the owner before slice 2 starts. Slice 1 runs it first, so this surfaces before slices 2 and 3
- Done when: every criterion above has a passing test or its named guard, the end-to-end test passes, the required checks are green, the before and after figures and the `security-review` result are on the PR, and the PR links this item

## Slice 2: Expanded rows keep their output and stay correct as chunks merge

- Tracker: (filled in when tracked)
- Depends on: slice 1
- Flow: user expands a row, collapses it, expands it again, or a running tool's chunks keep arriving → sees the same output with no second request, and never sees old and new text together
- Acceptance criteria:
  - X2.4: Given a row that was fetched, when the user collapses and expands it again, or collapses and expands the "N operations" group around it, then no second request is sent. The page keeps the resulting text in a map keyed by the row's `at`s, with no size cap (the text in the 54 MB transcript is about 1.1 MB in all), and clears it on `reset`.
  - X2.5: Given chunks that merge into one row (a later non-null field replaces the earlier one), then: stand-in then stand-in uses the later `at`; inline then stand-in uses the stand-in (it replaces the inline field); stand-in then inline uses the inline field and sends no request; a `rawOutput` stand-in beside an inline `content`, and two stand-ins at different chunks, send one request per distinct `at`. Each is a test case.
  - X3.2: Given a refresh while a tool is still running, then the replay carries stand-ins for the chunks so far, and each later live chunk replaces them with inline fields. An expanded row shows the live text and sends no request for it.
  - X3.3: Given a stream that dropped and resumed (or lagged), when the missed chunks are a replay and carry a stand-in for a field the row held inline, then the stand-in replaces it (X2.5) and an open row shows "Loading output…" and fetches it once. It never shows the old and new text together. This is accepted: it takes a gap in the stream, with the row open, on a call whose output is over 2 KiB.
- End-to-end test: `web/e2e/chat-tool-output.spec.ts` (added cases): expand a big row, collapse and expand it, and expand the "N operations" group around it, counting requests to `/chat/output` (one); refresh while a tool runs, send a live chunk, and see the open row show the live text with no request.
- Unit tests: one per criterion, by id (X2.4, X2.5, X3.2, X3.3): `tool.test.ts` for each merge case in X2.5 and the kept-text map; `client.test.ts` for the resume and lag case (X3.3). The map (X2.4) is what the row renders from; the raw fetched fields slice 1 keeps are dropped here.
- Touches: `web/src/app/chat/{tool.ts,thread.ts,parts.tsx}`, `docs/architecture.md` (`chat/` rows), the embedded app rebuild
- Builds: the page's kept-text map and its clear on `reset`
- Owner: the maintainer  ·  Shared seams: `ToolRow`
- Not in this slice: failure and retry states (slice 3)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 3: A failed output fetch says so and can be retried

- Tracker: (filled in when tracked)
- Depends on: slice 2
- Flow: user expands a big row while the daemon is unreachable, or after the card is gone → sees "Couldn't load output." with Retry, or "This output is no longer available."
- Acceptance criteria:
  - X4.1: Given a failed request (the network is down, the daemon is unreachable, 401, or a 5xx), then the body keeps the command and cwd and shows "Couldn't load output." with a Retry button. Retry sends the request again. The page never retries by itself. Inline rows and the stream's own reconnect are unaffected.
  - X4.2: Given 404 or 410 (the card is gone, the position is out of range, or the epoch has changed), then the body shows "This output is no longer available." with no Retry. A `reset` that follows gives the row a new `at`, and expanding works again.
  - X4.3: Given a request in flight when the row is removed, the page resets, or the card is switched, then it is aborted and its answer is dropped.
  - X4.4: A failed request leaves nothing in the page's kept text (X2.4), so Retry always asks again.
- End-to-end test: `web/e2e/chat-tool-output.spec.ts` (added cases): route `/chat/output` to fail with a 500, expand a big row and see "Couldn't load output." keeping the command; restore the route, click Retry and see the output; route a 410 and see "This output is no longer available." with no Retry.
- Unit tests: one per criterion, by id (X4.1, X4.2, X4.3, X4.4): `tool.test.ts` and `client.test.ts` (status mapping, abort on removal, reset and card switch, nothing kept after a failure).
- Touches: `web/src/app/chat/{tool.ts,client.ts,parts.tsx}`, `docs/architecture.md` (`chat/` rows), the embedded app rebuild
- Builds: the row's failure and retry states
- Owner: the maintainer  ·  Shared seams: `ToolRow`
- Not in this slice: anything on the daemon side
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Deployment

Merge only: merging updates the release PR (`release/next`) and the release workflow ships it; no migration, config or flag needs a manual step (`docs/conventions/ai-sdlc.md`, Deployment). **Hold the release PR until slice 3 merges:** before then a failed output fetch leaves "Loading output…" and every re-expand fetches again.
