# Card tags in the daemon Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Card tags live in the daemon's database, so `tabsh new --tag`, `tabsh tag add|remove` and the board share them, live.

**Architecture:** A `card_tags` table beside `card_prs`; `SessionInfo.tags`; `PUT`/`PATCH /api/sessions/{id}/tags`; a `BoardEvent::Tags` pushed to pages as `Pr` is. The page reads tags from the card and the event, writes with `PUT`, and moves `localStorage['tabsh.tags']` up once.

**Tech Stack:** Rust (axum, rusqlite), SolidJS/TypeScript page, Playwright e2e.

**Spec:** `docs/superpowers/specs/2026-12-18-card-tags-in-daemon-design.md`

## Global Constraints

- A tag: trimmed, at most 24 characters (chars, as the page's `slice(0, 24)`), non-empty; a control character anywhere refuses the request with 400.
- A card's list: order kept, repeats dropped, at most 32 tags (400 past it).
- A new card never copies its origin card's tags.
- Every new route sits behind the existing guard; add each to `src/state.rs`' guarded-routes test.
- `cargo fmt`, `cargo clippy`, `cargo nextest run`; `cd web && npm test && npm run check && npm run lint`.

## Review Focus

1. A tag change on a card that is deleted meanwhile: 404, no orphan rows (test in Task 1).
2. Two browsers holding old local tags for the same card: the second never overwrites the first (test in Task 4's unit test of the migration rule).
3. A factory card's tags (Factory page): migration reads `?scope=all`, so they are moved too (Task 4).
4. `tabsh tag add` outside a tabsh terminal without `--card`: clear error, exit 1 (Task 3).
5. A tag holding a comma typed in `--tag a,b`: split into two, as the page's `parseTagList` (Task 3).

---

### Task 1: Store, API and event

**Files:**
- Modify: `src/sessions/store.rs` (table, read/write, delete with card)
- Modify: `src/sessions/mod.rs` (`SessionInfo.tags`, `NewSession.tags`, `create_card`, routes, handlers)
- Modify: `src/board/mod.rs`, `src/board/events.rs` (`BoardEvent::Tags`, `scope_of`)
- Modify: `src/state.rs` (guarded-routes test)

**Interfaces (produces):**
- `store::clean_tags(raw: &[String]) -> Result<Vec<String>, String>`
- `store::tags(db, id) -> rusqlite::Result<Vec<String>>`; `store::set_tags(db, id, &[String]) -> rusqlite::Result<bool>` (false: no card)
- `SessionInfo.tags: Vec<String>` (JSON `tags`), filled by `store::info` and `store::with_prs`
- `PUT /api/sessions/{id}/tags {tags}` and `PATCH … {add?, remove?}` → `200 {tags}`, `400 {error}`, `404 {error:"no such card"}`
- `POST /api/sessions` accepts `tags`
- `BoardEvent::Tags { tags: TagsEvent { session, tags } }`

- [ ] Tests: `clean_tags` (trim, 24-char cut, blanks and repeats dropped, order kept, control char → Err, 33 → Err); `set_tags` round-trip and replace, `delete_card` removes rows, `info` carries tags; route tests: PUT sets and sends a `Tags` event, PATCH add/remove keeps order, 404 for unknown id, 400 for a control char; create with `tags` stores them.
- [ ] Implement; `card_tags (session_id TEXT, tag TEXT, position INTEGER, PRIMARY KEY (session_id, tag))` created in `open_db`.
- [ ] `cargo nextest run` green; commit.

### Task 2: `tabsh new --tag` and tags in `tabsh list`

**Files:** `src/cli/cards.rs`, `src/cli/mod.rs` (USAGE)

- [ ] Tests: `--tag a --tag b,c` sends `tags: ["a","b","c"]`; `list` text shows ` [a, b]` after the title when tagged; `--json` has `tags`.
- [ ] Implement; `NEW_HELP` gains `--tag <tag>` (repeatable, or a comma list).
- [ ] Commit.

### Task 3: `tabsh tag add|remove`

**Files:** Create `src/cli/tags.rs`; modify `src/cli/mod.rs`.

- `tabsh tag add|remove [--card <id>] <tag>…` → `PATCH /api/sessions/{id}/tags`, prints the card's tags (`tags: a, b` or `no tags`). Card from `--card`, else `TABSH_SESSION_ID` (same plain-id check as `pr.rs`).
- [ ] Tests: argument parsing (no verb, no tags, unknown flag, no card) and an end-to-end add/remove against a test router, as `status.rs`' tests do.
- [ ] Implement, `--help`, USAGE line, `setup.md` mention; commit.

### Task 4: The page reads and writes the daemon's tags

**Files:** `web/src/app/sessions/store.ts` (`SessionInfo.tags`, sync applies them, `openTab` sends the group's tag as `tags`), `web/src/app/sessions/tags.tsx` (`setTags` → optimistic + `PUT`; `usedTags` from the cards; `adoptTag` and the `storage` listener go; `labelTab(s, info)`; `moveLocalTags()`), `web/src/app/sessions/terminal.tsx` (pass info), `web/src/app/board/events.ts` (`tags` event), `web/src/app/sessions/labels.ts` (pure `tagsToMove(local, server)`), `web/src/demo/daemon.ts` (serve `tags`, accept `PUT`).

- `tagsToMove(local: Record<string,string[]>, server: {id, tags}[]): Record<string,string[]>`: local entries whose card exists with no tags.
- `moveLocalTags()`: if `tabsh.tags` is set, `GET /api/sessions?scope=all`, `PUT` each of `tagsToMove`, apply to open sessions at once, then remove the key. Runs once at start-up.
- [ ] Unit test `tagsToMove` in `labels.test.ts`; existing e2e that seed `tabsh.tags` keep passing through the move.
- [ ] `npm test && npm run check && npm run lint`, build, affected e2e; commit.

### Task 5: Docs

- `docs/architecture.md`: `sessions/` row (`card_tags`, the routes), `board/` (Tags event), `cli/` (`tag`, `new --tag`). README CLI section if it lists commands. Commit.
