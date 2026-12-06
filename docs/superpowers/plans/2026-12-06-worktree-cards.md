# Worktree cards: slice plan

- Status: approved (2026-12-06)
- Spec: [worktree-cards-design.md](/Users/blaise/Developer/tabsh/docs/superpowers/specs/2026-12-06-worktree-cards-design.md)
- Parent: [#213](https://github.com/Blaise1030/tabsh/issues/213)

Shared seams (all slices): `src/git/ops.rs`, `src/sessions/store.rs` (`NewCard`/`INFO_COLUMNS`), `src/state.rs` (router + guard list), and `web/src/app/board/view.tsx` are touched by more than one slice. Slices therefore build in order: a slice whose dependency is unmerged branches from that dependency's branch and retargets to `main` once it merges (per [branching.md](/Users/blaise/Developer/tabsh/docs/conventions/branching.md)). No two slices run in parallel against these seams. Every slice that changes the web app ends with `npm run build` and the embedded-app commit, and every slice that adds a route updates `every_route_is_guarded` and `docs/architecture.md`.

## Slice 1: Create a worktree card (walking skeleton, with rollback)

- Tracker: [#214](https://github.com/Blaise1030/tabsh/issues/214)
- Depends on: none
- Flow: you pick a folder in a git repo and tick Worktree → the card's agent starts in its own worktree on its own branch
- Acceptance criteria:
  - F1.1: Given the picked folder is inside a git repo, when the dialog asks the daemon about it (`GET /api/git/repo?path=<folder>`, answering `{root, default_branch}` or `{repo: false}`), then the Worktree toggle is enabled and shows the branch it will create.
  - F1.2: Given the toggle is on, when you create the card, then the daemon inserts the session first (so it has a real id), creates `{data_dir}/worktrees/{session_id}` on branch `tabsh/{session_id}` from the repo's default branch, and sets the card's `cwd` to the worktree before any shell or ACP chat starts.
  - F1.3: Given worktree creation fails after insertion, when creation is abandoned, then the session row and any partial worktree are removed and the dialog shows the git error — no half-made card.
  - F1.4: Given the toggle is off, or the card is a plain shell, then no git state is stored and the card behaves exactly as today.
  - F5.2: Every git failure returns a typed error shown in the dialog or on the card; no failure is swallowed into a log line or a fallback checkout.
- End-to-end test: `web/e2e/worktree.spec.ts`: (a) against a real daemon and a temp git repo, open New card, pick the repo folder, tick Worktree, create an In progress card whose command prints `pwd` and `git branch --show-current`; assert the terminal shows `{data_dir}/worktrees/<id>` and `tabsh/<id>`. (b) A plain card in the same repo lands in the repo root. (c) Failure: a second daemon fixture whose `{data_dir}/worktrees` is a regular file, so `git worktree add` fails after insertion; assert the dialog shows the error and the board gains no card.
- Unit tests: `src/git/ops.rs` temp-repo tests (subfolder → root, non-repo → `None`, detached/default-less HEAD → `Err`, create lands on `tabsh/<id>` from the default branch, failed create removes a partial path); `src/board` migration test (six columns, old rows read back `NULL`); `src/sessions/mod.rs` route tests (toggle on outside a repo → 400 with reason, no row; creation failure → row removed); `src/state.rs` guard list gains `GET /api/git/repo?path=/a`; `web/src/app/board/worktree.test.ts` (toggle enable state from a repo answer).
- Touches: `src/git/mod.rs`, `src/git/ops.rs` (new), `src/main.rs`, `src/state.rs`, `src/board/mod.rs` (migrate), `src/sessions/store.rs`, `src/sessions/mod.rs`, `web/src/app/board/new-card.tsx`, `web/src/app/board/worktree.ts`, `web/src/app/sessions/store.ts`, `web/src/demo/daemon.ts`, `docs/architecture.md`, embedded app rebuild.
- Owner: one maintainer · Shared seams: listed above.
- Not in this slice: Create PR (Slice 2), any cleanup (Slices 3–4).
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item.

## Slice 2: Create PR

- Tracker: [#215](https://github.com/Blaise1030/tabsh/issues/215)
- Depends on: Slice 1
- Flow: you press Create PR on a worktree card → the branch is pushed and the PR opens in your browser
- Acceptance criteria:
  - F2.1: Given the branch has commits, when you press Create PR (Draft or ready), then the daemon pushes it and runs `gh pr create`; the card then shows the PR link and its state.
  - F2.2: Given a PR already exists for the branch, when you press Create PR again, then the existing PR is linked and shown, not a duplicate or an error.
  - F2.3: Given `gh` is missing or unauthenticated, the push is rejected, or there is nothing to push, then the card shows that error; nothing falls back silently.
  - F2.4: The PR title is the card's name, else its prompt's first line (the existing `prompt_title`), else the branch name; the body is the card's prompt, else empty.
- End-to-end test: `web/e2e/worktree.spec.ts`: with a fake `gh` (a fixture script; the daemon reads its path from `TABSH_GH`, defaulting to `gh` on `PATH`) recording its argv, create a worktree card, commit in its terminal, press Create PR; assert a browser popup opens at the fake PR URL, the card shows the link/state, and the recorded argv is one fixed `pr create` call. Press again and assert the existing PR is shown.
- Unit tests: `src/git/ops.rs` with fake `gh` (create parses URL/state; existing-PR path; missing and unauthenticated `gh` errors); title/body fallback order test in `src/git/mod.rs`; `src/state.rs` guard list gains `POST /api/sessions/x/pr`; `web/src/app/board/worktree.test.ts` (PR badge mapping `open | merged | closed`).
- Touches: `src/git/mod.rs`, `src/git/ops.rs`, `src/sessions/store.rs` (`pr_url`, `pr_state`), `web/src/app/board/move-menu.tsx`, `web/src/app/board/view.tsx`, `web/src/app/board/worktree.ts`, `web/src/demo/daemon.ts`, `docs/architecture.md`, embedded app rebuild.
- Owner: one maintainer · Shared seams: listed above; board events socket carries PR state to the card.
- Not in this slice: reacting to a later merge (Slice 4).
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item.

## Slice 3: Cleanup on delete or archive

- Tracker: [#216](https://github.com/Blaise1030/tabsh/issues/216)
- Depends on: Slice 1 (builds on Slice 2's branch while it is unmerged — shared seams)
- Flow: you delete or archive a worktree card → its worktree is removed, but only when provably safe
- Acceptance criteria:
  - F3.1: Given the card has a tabsh-managed worktree, no live shell or chat (delete/archive stop it first and wait), and `git status --porcelain` is empty (ignored files do not count), then the worktree is removed with `git worktree remove` (never `--force`) and pruned; the branch is kept.
  - F3.2: Given the worktree has tracked or untracked changes, then it is kept, and the reason (`kept: local changes`, `kept: session active`, `kept: not tabsh-managed`) is written to the card's `cleanup_note` and shown before the card leaves the board; on delete, the API response carries the same reason to the confirming UI.
  - F3.3: Given an archived card is restored, then its worktree is recreated from its kept branch before its shell/chat starts; if the branch is gone too, the card reports that instead of starting in a wrong directory.
  - F5.1: Given the picked folder's repo has moved or vanished (`repo_root` no longer resolves), then the card reports the missing repo; there is no automatic relocation in v1.
- The `kept: session active` case is the stop race: the cleanup decision is re-checked under the session's `starting` turn at removal time, so a shell that (re)started between the stop and the check, or a stop that failed, keeps the worktree.
- End-to-end test: `web/e2e/worktree.spec.ts`: create a clean worktree card, delete it, assert the worktree directory is gone and the branch remains; create another, dirty it from its terminal, archive it, assert the directory remains and the kept reason showed; restore it and assert the shell starts in the recreated worktree. For F5.1: move the repo directory away, restore the card, assert the card reports the missing repo and no shell starts elsewhere.
- Unit tests: `src/git/ops.rs` (`worktree_dirty` tracked/untracked/ignored cases; the pure cleanup decision for each `Keep` reason and `Remove`, including `active` after a simulated restart); `src/sessions/mod.rs` / `src/board/mod.rs` (delete and archive trigger cleanup only after the session stops; moved repo → typed report, no spawn).
- Touches: `src/git/mod.rs`, `src/git/ops.rs`, `src/sessions/mod.rs` (delete, `ensure_worktree` call in `pty::get_or_spawn`), `src/chat/manager.rs` (same call before ACP start), `src/board/mod.rs` (archive trigger), `web/src/app/board/view.tsx` (kept reason), `web/src/demo/daemon.ts` if a message shape changes, `docs/architecture.md`, embedded app rebuild.
- Owner: one maintainer · Shared seams: `sessions::close`, board status route.
- Not in this slice: merge-triggered cleanup (Slice 4).
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item.

## Slice 4: Cleanup on PR merge

- Tracker: [#217](https://github.com/Blaise1030/tabsh/issues/217)
- Depends on: Slice 2, Slice 3
- Flow: a worktree card's PR merges → its worktree and branch are removed at the next cleanup check
- Acceptance criteria:
  - F4.1: Given `gh pr view --json state,baseRefName,headRefOid` reports the PR merged into the repo's default branch, and the PR's head commit is included in `origin/<default_branch>` (`git merge-base --is-ancestor`), or the worktree still sits exactly at the PR's last commit after a squash/rebase merge, then cleanup removes the worktree and deletes the local branch.
  - F4.2: Given the PR is merely closed, or its commits are not in the default branch, then nothing is removed.
  - F4.3: Cleanup checks run at daemon startup and on session sync, throttled per card, and retry kept worktrees as T3 retries after restart.
- Merge removal passes through Slice 3's cleanup gate unchanged (tabsh-managed, no live session, clean tree); the merge only adds "delete the local branch" to a passing `Remove`. A dirty or active worktree is kept with its reason, exactly as on delete.
- Throttle: an in-memory `Arc<Mutex<HashMap<String, Instant>>>` on `AppState` (new field), a five-minute window per card; process restart clears it, which is what makes the startup check the retry.
- End-to-end test: `web/e2e/worktree.spec.ts`: with fake `gh` reporting a merged PR whose head is in the local default branch, restart the daemon fixture, assert the worktree directory and local branch are gone and the card shows the merged PR state.
- Unit tests: `src/git/ops.rs` with fake `gh` (merged + included → remove and delete branch; merged squash-at-head → remove; closed → keep; merged but not included → keep; dirty worktree under a merged PR → keep with reason); throttle test (a second check inside five minutes does not re-run `gh`; after the window it does).
- Touches: `src/git/mod.rs`, `src/git/ops.rs`, `src/state.rs` (throttle field), `src/main.rs` (startup check), `src/sessions/mod.rs` (sync check), `web/src/app/board/view.tsx` (merged state), `docs/architecture.md`, embedded app rebuild if the web changes.
- Owner: one maintainer · Shared seams: Slice 3's cleanup gate.
- Not in this slice: a cleanup-results view (spec: out of scope for v1).
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item.

## Criteria coverage

- F1.1–F1.4, F5.2 → Slice 1 · F2.1–F2.4 → Slice 2 · F3.1–F3.3, F5.1 → Slice 3 · F4.1–F4.3 → Slice 4. Every criterion in exactly one slice.

## Deployment

Merge only: merging each slice's PR into `main` deploys nothing by itself (it updates `release/next` per the SDLC deployment rule); no migrations, config, or flags are applied by hand — the new columns migrate in the daemon at startup.
