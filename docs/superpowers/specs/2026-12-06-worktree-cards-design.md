# Worktree cards: one worktree per card, with Create PR

- Status: approved (2026-12-06)
- Tracker: [#213](https://github.com/Blaise1030/tabsh/issues/213)
- Areas: `src/git/` (new), `src/sessions/`, `src/board/`, `src/state.rs`, `src/main.rs`, `web/src/app/board/`, `web/src/app/sessions/`, `web/src/demo/`

## Problem

You, working in tabsh in the browser, start several agent cards against
the same repository at once. Today each card is a shell whose `cwd` is
the folder you picked, so parallel agents edit the same checkout and
collide. T3 Code's answer — one git worktree per task, shippable as a
PR — is the model to adopt, without giving up tabsh's plain-shell cards.

User decisions already made: worktree is **opt-in per card**; Create PR
runs through the **`gh` CLI** (GitHub only for v1); cleanup mirrors
[T3 Code's rules](https://source.tanstack.com/@pingdotgg/t3code/blob/b3998581c5046de9466124a7a8dfc61863e8b209/docs/user/project-settings.md)
— those rules are restated normatively below, so this spec stands
alone; the reference is provenance, not a dependency.

## Flows

### F1: Create a worktree card
`you pick a folder in a git repo and tick Worktree → the card's agent starts in its own worktree on its own branch`

- F1.1: Given the picked folder is inside a git repo, when the dialog asks the daemon about it (`GET /api/git/repo?path=<folder>`, answering `{root, default_branch}` or `{repo: false}`), then the Worktree toggle is enabled and shows the branch it will create.
- F1.2: Given the toggle is on, when you create the card, then the daemon inserts the session first (so it has a real id), creates `{data_dir}/worktrees/{session_id}` on branch `tabsh/{session_id}` from the repo's default branch, and sets the card's `cwd` to the worktree before any shell or ACP chat starts.
- F1.3: Given worktree creation fails after insertion, when creation is abandoned, then the session row and any partial worktree are removed and the dialog shows the git error — no half-made card.
- F1.4: Given the toggle is off, or the card is a plain shell, then no git state is stored and the card behaves exactly as today.

### F2: Create PR
`you press Create PR on a worktree card → the branch is pushed and the PR opens in your browser`

- F2.1: Given the branch has commits, when you press Create PR (Draft or ready), then the daemon pushes it and runs `gh pr create`; the card then shows the PR link and its state.
- F2.2: Given a PR already exists for the branch, when you press Create PR again, then the existing PR is linked and shown, not a duplicate or an error.
- F2.3: Given `gh` is missing or unauthenticated, the push is rejected, or there is nothing to push, then the card shows that error; nothing falls back silently.
- F2.4: The PR title is the card's name, else its prompt's first line (the existing `prompt_title`), else the branch name; the body is the card's prompt, else empty.

### F3: Cleanup on delete or archive
`you delete or archive a worktree card → its worktree is removed, but only when provably safe`

- F3.1: Given the card has a tabsh-managed worktree, no live shell or chat (delete/archive stop it first and wait), and `git status --porcelain` is empty (ignored files do not count), then the worktree is removed with `git worktree remove` (never `--force`) and pruned; the branch is kept.
- F3.2: Given the worktree has tracked or untracked changes, then it is kept, and the reason (`kept: local changes`, `kept: session active`, `kept: not tabsh-managed`) is written to the card's `cleanup_note` and shown before the card leaves the board; on delete, the API response carries the same reason to the confirming UI.
- F3.3: Given an archived card is restored, then its worktree is recreated from its kept branch before its shell/chat starts; if the branch is gone too, the card reports that instead of starting in a wrong directory.

### F4: Cleanup on PR merge
`a worktree card's PR merges → its worktree and branch are removed at the next cleanup check`

- F4.1: Given `gh pr view --json state,baseRefName,headRefOid` reports the PR merged into the repo's default branch, and the PR's head commit is included in `origin/<default_branch>` (`git merge-base --is-ancestor`), or the worktree still sits exactly at the PR's last commit after a squash/rebase merge, then cleanup removes the worktree and deletes the local branch.
- F4.2: Given the PR is merely closed, or its commits are not in the default branch, then nothing is removed.
- F4.3: Cleanup checks run at daemon startup and on session sync, throttled per card, and retry kept worktrees as T3 retries after restart.

### F5: Failures are visible, never silent
`anything git-related fails → you see it where you acted`

- F5.1: Given the picked folder's repo has moved or vanished (`repo_root` no longer resolves), then the card reports the missing repo; there is no automatic relocation in v1.
- F5.2: Every git failure returns a typed error shown in the dialog or on the card; no failure is swallowed into a log line or a fallback checkout.

## Architecture

- **`src/git/` (new daemon feature):** `pub(crate) fn routes()`, merged in `state::router()`, owning `GET /api/git/repo`, `POST /api/sessions/{id}/pr`, and `pub(crate) fn ensure_worktree(st: &AppState, info: &SessionInfo) -> Result<(), GitError>` — called by `sessions::pty::get_or_spawn` and the chat manager before spawn (sessions asking git, as files already ask `sessions::cwd`). It owns all process invocation: fixed argument arrays, never a shell string; user-derived values (folder path, card name, prompt) travel only as single argv elements, and the branch comes from the daemon-generated session id.
- **Session record:** six nullable columns via `board::migrate` — `repo_root`, `worktree_path`, `branch`, `pr_url`, `pr_state` (stored lowercase `open | merged | closed`, mapped from `gh`'s uppercase), and `cleanup_note`. A plain card has them all `NULL` and is unchanged. Because `cwd` holds the worktree path, PTY spawn, side terminals, explorer root, and scrollback restore need no plumbing changes — the one new call is `ensure_worktree`.
- **PR state:** `pr_view` reads `gh pr view --json state,url,baseRefName,headRefOid`; state transitions update the card via the board events socket.
- **Web:** the New card dialog's toggle and payload, Create PR in the card menu/drawer, and branch + PR state on the card, with pure logic in `board/worktree.ts` beside its test. The demo daemon answers `GET /api/git/repo` with `{repo: false}` and Create PR with an error, as new endpoints require.
- **Security:** all new routes sit behind the existing guard and join `every_route_is_guarded`; no git action is reachable from a URL.

## Testing (per flow)

Rust tests in `src/git/` against temp repos (subfolder root resolution, detached/default-less HEAD error, create/rollback, dirty-tracked / dirty-untracked / ignored-only) and a fake `gh` on the `TABSH_GH` path (existing-PR, merged-state, head-inclusion) cases; cleanup-gate tests for each `Keep` reason; route tests for the guard and the non-repo 400; a web pure-logic test for toggle and badge mapping. Gates: the repo's `cargo` and `web/` check suites.

## Out of scope

- Non-GitHub hosts; stacked PRs; PR review/CI display beyond state; diff review UI; multi-repo cards; worktrees for plain shells; automatic relocation of moved repos; a cleanup-results settings view (v1 shows the reason on the card).
- Slicing is the plan's job: per the SDLC rules it cuts by flow above, walking skeleton first — never one monolith slice.

## Open questions

- None. (Title/body fallback, repo-check contract, inclusion test, kept-reason storage, and spawn interface were all settled in review.)

## Release notes

Cards can now run in their own git worktree: tick Worktree on a new card, and Create PR ships its branch when the work is done. Merged, deleted, or archived cards clean their worktrees up automatically when it's safe.
