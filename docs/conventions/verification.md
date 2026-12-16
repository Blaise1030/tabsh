# Verification

The checks a PR must pass, as CI runs them (`.github/workflows/ci.yml`), plus the end-to-end suite, which runs locally and again in full before a release.

| Area | Command (from the repo root unless noted) |
|---|---|
| Rust format | `cargo fmt --check` |
| Rust lint | `cargo clippy --all-targets --locked -- -D warnings` |
| Rust tests | `cargo nextest run --locked` (CI adds `--no-fail-fast`): one process per test, in parallel. Install it with `cargo install cargo-nextest --locked`; without it, `cargo test --locked` runs the same tests (the crate is a binary, so there are no doctests nextest would skip). `node .github/scripts/rust-affected.mjs` runs only the tests of the modules your branch touches |
| Web types | `cd web && npm run check` |
| Web lint | `cd web && npm run lint` |
| Web unit tests | `cd web && npm test` |
| End-to-end | `cd web && npm run build:dev && cd .. && cargo build --locked && cd web && npm run test:e2e`: the specs drive a development build, and fail on any Solid dev diagnostic (`e2e/fixture.ts`); the built app is not committed. PR CI runs the specs the changed paths map to (`.github/scripts/select-e2e.mjs`, split across runners; unmapped paths, which include board, chat, sessions and git, run the full suite; `@timing` specs run only at release); locally `npm run test:e2e:affected` runs the same selection, or only your changed specs and smoke when it maps to the full suite. The release workflow runs the full suite before publishing |
| Embedded app | `cd web && npm run build`, then `cargo build`: writes `src/app.html`, `src/factory.html` and `src/app-assets/` (git ignores them) and embeds them. Without them the daemon embeds a placeholder page and the test run reports the bundle tests as ignored; CI's Linux daemon job and the release build the app first |

Any change under `web/src` that should show in the running daemon needs that rebuild, then a daemon restart (or a hard refresh against a freshly built binary). Editing `web/src` alone leaves the embedded copy stale.

**What to run locally:** PR CI runs every check above, e2e included (the specs the changed paths map to), so locally run only what the diff touches (see [REVIEW.md](../../REVIEW.md)). A web-only or docs-only change needs no `cargo` command at all except the daemon build an e2e run needs. For e2e, run `npm run test:e2e:affected` or the specs you changed, and state which ones and their result in the PR's Verification section; don't rerun the full suite locally, CI and the release gate do that. A rule picks up a new spec named after its feature (`factory-*.spec.ts`) by itself; `select-e2e.test.mjs` fails when an import between features leaves a rule short.

While iterating, check types with `cargo check` (or `cargo clippy`) rather than a full build or test run: it skips codegen and linking, so it answers in seconds. Run the commands above once the change compiles.

For Rust tests, `node .github/scripts/rust-affected.mjs` runs the tests of the modules the branch changes, uncommitted and untracked files included, against the merge base with `origin/main`: `src/git/ops.rs` runs `git::` tests, as `cargo nextest run -E 'test(/^git::/)'`. Shared plumbing (`src/main.rs`, `src/state.rs`, `src/test_support.rs`, `src/error.rs`, `Cargo.toml`, `Cargo.lock`, `build.rs`) or `--all` runs the full suite; no Rust change runs nothing (a `web/src` change included: after rebuilding the app, run the bundle tests with `cargo nextest run -E 'test(/^web::/)'`). Other arguments go to `cargo nextest run`. This is a fast inner loop, not a gate: every module reaches the others through `AppState`, so a change can break tests outside the modules it touches. PR CI runs the full suite.

## Known-flaky tests

A slice may treat a failure listed here as unrelated when the same spec also fails on `main` (run it there, or cite the issue). Don't retry it to green and don't skip it. (The release workflow is the one exception: its full E2E run retries a failing test twice, so one rare flake doesn't stop a release. A test that passes only on retry shows as flaky in that run's log and still belongs in this table.) When a spec is fixed, delete its row. When a new one turns up on `main`, file an issue and add a row.

| Spec | Issue | Seen |
|---|---|---|
| `theme.spec.ts` › every surface follows the terminal theme, dark and light | #289 | fails on CI (ubuntu) on `main` since #276: the computed colour is `oklab(…)`, the spec expects `color(srgb …)` |
| `board-motion.spec.ts` › what does not animate, and what does | #320 | fails on a clean `main` in about 6 of 15 repeated runs, and once in each of the #314 and #319 full runs: the ghost's changed property is `opacity` where `transform` is expected |
| `panel.spec.ts` › the agent keeps its content and scroll when panel tabs open and switch | #399 | fails on a clean `main` (45c9b889) in 5 of 6 local runs: the agent's scroll position is off by one line |
| `card-prs.spec.ts` › PR badges read at 4.5:1 in dark and light themes, … | #397 | fails on a clean `main` in 1 of 5 runs: "the canvas cannot parse" an empty colour |
| `factory-page.spec.ts` › the Factory is a page of its own: direct load, links both ways, … | #508 | fails on a clean `main` (c8401fb5) in 2 of 3 runs: after the Board link, the URL is `/app/?tab=<id>`, not `/app/` |
| `worktree.spec.ts` › dirty archive keeps the worktree with a reason; …, and › dirty delete shows the kept reason … | #407 | dirty archive failed on a clean `main` in 1 of 1 run; on #395's branch each failed 1 of 3: the "kept: local changes" note never shows |
| `board.spec.ts` › Focus moves cards through the menu, never by drag | #490 | fails on a clean `main` (eab62f0b) in 1 of 10 runs: the first Focus-top row is never stable for the click |
| Rust tests › `chat::routes::tests` (a different one each run: `a_follow_up_message…`, `approve_…`, `stop_during_start_…`) | #503 | fails on a clean `main` (93d9653f) in 3 of 3 runs at load averages 22–65: a fixed 3 s deadline passes before the fake agent answers |
| `factory-page.spec.ts` › the Factory is a page of its own: … | #494 | fails on a clean `main` (eab62f0b) in 3 of 4 local runs under load: after the Board link, the URL is `/app/?tab=<id>`, not `/app/` |
| `chat-long-thread.spec.ts` › a streamed reply costs as much per flush at 500 turns as at 20 @timing | #312 | fails on a clean `main` (eab62f0b) in 2 of 2 local runs: 500 turns cost about 3.2× 20 turns, over the 3× bound |
| `explorer-actions.spec.ts` › a row's menu inserts its path, cds there and opens a tab there, step "Open in new tab opens a terminal in the folder" | #537 | fails on a clean `main` (9ece096a) in 1 of 58 runs: the new tab's label never reads `src` in 10 s. The failure was a full run at load about 17; the 57 passes were 10 alone, 40 at load up to 78, 1 suite prefix, 1 full suite and 5 more alone. Root cause not found |
| `worktree.spec.ts` › merged PR cleanup removes the worktree and branch on daemon restart | #512 | fails on a clean `main` (c8401fb5) in 2 of 2 local runs: `head-oid` is read before the terminal command writes it |

#265, #266 and #268 stopped reproducing (40–75 runs each, plus 6 full suites) once the `crowd` fixture stopped flooding macOS file events (#263); reopen the issue and add a row if one comes back.
