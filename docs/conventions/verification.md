# Verification

The checks a PR must pass, as CI runs them (`.github/workflows/ci.yml`).

| Area | Command (from the repo root unless noted) |
|---|---|
| Rust format | `cargo fmt --check` |
| Rust lint | `cargo clippy --all-targets --locked -- -D warnings` |
| Rust tests | `cargo test --locked` |
| Web types | `cd web && npm run check` |
| Web lint | `cd web && npm run lint` |
| Web unit tests | `cd web && npm test` |
| E2E selection test | `cd web && node --test ../.github/scripts/select-e2e.test.mjs` |
| End-to-end | `cd web && npm run build:dev && cd .. && cargo build --locked && cd web && npm run test:e2e`: the specs drive a development build, and fail on any Solid dev diagnostic (`e2e/fixture.ts`); rebuild with `npm run build` before committing `src/app.html` and `src/app-assets/` (CI runs the specs `select-e2e.mjs` picks for the diff) |
| Embedded app | `cd web && npm run build` from a clean checkout, then commit `src/app.html` and `src/app-assets/`; the release build fails if they don't match |

Any change under `web/src` that should show in the running daemon needs that embedded rebuild **in the same commit**, then a daemon restart (or a hard refresh against a freshly built binary). Editing `web/src` alone leaves `src/app.html` / `src/app-assets/` stale.

**What to run locally:** CI runs every check above, so locally run only what the diff touches (see [REVIEW.md](../../REVIEW.md)). A web-only or docs-only change needs no `cargo` command at all; the end-to-end row (which builds the daemon) is for changes that need it to be proven, otherwise CI runs the specs `select-e2e.mjs` picks.

While iterating, check types with `cargo check` (or `cargo clippy`) rather than a full build or test run: it skips codegen and linking, so it answers in seconds. Run the commands above once the change compiles.

## Known-flaky tests

A slice may treat a failure listed here as unrelated when the same spec also fails on `main` (run it there, or cite the issue). Don't retry it to green and don't skip it. When a spec is fixed, delete its row. When a new one turns up on `main`, file an issue and add a row.

| Spec | Symptom | Issue |
|---|---|---|
| `tabs.spec.ts` "a rename mid-drag keeps the drag" | Fails about half the time, worse with another Chrome running | #247 |
| `explorer-follow.spec.ts`, `explorer.spec.ts` | About 1 run in 4 on two workers: a 3 s wait against the 3 s repo poll | #263 |
| `navigation.spec.ts` "unsaved edits ask before Back" | The URL gains `&line=2` | #264 |
| `inactive-terminal-pause.spec.ts` "a parked tab flooding output…" | Intermittent in the full suite | #265 |
| `board.spec.ts` "a card made from In progress's + starts its agent at once" | Intermittent in the full suite | #266 |
| `attach-under-load.spec.ts` "attaching to a flooding shell…" | Intermittent, timing-sensitive | #267 |
| `tab-groups.spec.ts` "by repo, a new tab…", `worktree.spec.ts` "dirty delete shows the kept reason…" | Fail in the full suite on two workers, pass alone | #268 |
