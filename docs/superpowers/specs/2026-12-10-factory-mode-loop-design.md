# Factory mode, part A: the loop

- Status: draft
- Tracker: none yet (filed with the plan)
- Areas: NEW `src/factory/` (`mod.rs`, `config.rs`, `github.rs`, `poll.rs`, `queue.rs`, `run.rs`, `trust.rs`, `store.rs`), `src/state.rs` (routes, `every_route_is_guarded`), `src/main.rs` (the poll loop), `src/sessions/` (expose `create_card` with a base ref; a branch setter in `store.rs`; the active-run check in `stop_and_cleanup`), `src/board/` (a run's status through the existing path), `src/git/` (a card's branch follows its PR), `src/cli/` (`tabsh factory`), `docs/architecture.md`, `docs/conventions/testing.md`, `SECURITY.md`
- Part A of 3. Part B: intake, questions, approvals. Part C: the Factory view (graph, inbox, request form, settings page, live log). Specs for the reference implementation, the Node `factory/` in [shipit](https://github.com/Blaise1030/shipit): **P1** = [factory-loop](https://github.com/Blaise1030/shipit/blob/main/docs/specs/2026-12-10-factory-loop.md), **P2** = [factory-intake](https://github.com/Blaise1030/shipit/blob/main/docs/specs/2026-12-10-factory-intake.md), **P3** = [factory-ui](https://github.com/Blaise1030/shipit/blob/main/docs/specs/2026-12-10-factory-ui.md). Ids written **P1-F…** and **P2-F…** refer to those.
- Needs on the machine: `claude` and `gh`, both signed in, and the **shipit plugin 0.9.0 or later** in Claude Code (buildkit's `Under an orchestrator` section: it makes `/buildkit` end with the `DONE:` or `BLOCKED:` line this spec reads).

Terms: see `docs/architecture.md` for **card**, **worktree card** and **board**. Here: a **poll** is one pass over every watched repo; to **claim** an issue is to give it `building` and start its run; a **slot** is one of the `concurrency` runs allowed at once; a **run** is one headless `claude` process on one issue; a **watched repo** is a GitHub repo in the factory's settings with a local clone.

## Problem

Every `/buildkit` run starts by hand: open a card, type `/buildkit #N`, wait at the merge gate, remove the worktree afterwards. The shipit factory removes that, but as a separate Node process with its own status file, token, worktrees and (in part 3) UI. tabsh already has what it needs and doesn't use it: the board and its statuses, worktree cards with merge-triggered cleanup (`git::check_merged_cleanups`), PRs on cards (`card_prs`), notifications, remote access and the token guard. So the factory runs next to tabsh, and its runs are invisible on the board.

## Flows

```mermaid
flowchart LR
  I[issue with ready] -->|poll: trusted? slot free?| C[claim: building, card + worktree]
  C --> R[run: claude -p /buildkit]
  R -->|DONE: PR| P[in review: PR on the card]
  R -->|BLOCKED / failed / timed out| B[blocked]
  P -->|PR merged or closed| X[worktree removed, card Completed]
  B -->|owner adds ready| C
```

### F1: A ready issue becomes a PR
`owner adds the ready label to an issue in a watched repo → when a slot is free, tabsh claims it and runs /buildkit in a worktree → a card for the run moves across the board, and the issue ends up linked to a ready-for-review PR`

- F1.1 (P1-F1.1): Given factory mode on, a watched repo with an open issue labelled `ready` that F8 trusts, and a free slot, when a poll runs, then the issue has `building` and no longer has `ready` or `blocked`.
- F1.2 (P1-F1.2, changed): Given a claimed issue with no live card for it, when its run starts, then a worktree card exists for it, named `<repo>#<n> <issue title>`, made through `sessions::create_card`, which this slice exposes to the factory (`pub(crate)`, with a base-ref parameter; today it is private and uses the repo's local default branch with no fetch). The factory fetches the default branch in that poll and passes its tip as the base. `create_card` keeps its own insert, `tabsh/<id>` branch, rollback and `Created` event. The card starts in Backlog and moves to In progress when the run starts. If the issue already has a card with a worktree (a retry, F2.4, or a restart, F3.4), the run reuses that card and worktree unchanged and the card moves back to In progress.
- F1.3 (P1-F1.3): Given a claimed issue, when its run starts, then `claude -p <prompt> --output-format stream-json` runs in the card's worktree as a child process of the daemon, started with fixed argv and no shell. The prompt is `/buildkit #<n>` followed by the orchestrator sentence, `You were called by an orchestrator: stop at its merge gate, don't merge, don't ask the human.` It also gets `--allowedTools Read Edit Write Glob Grep Agent Skill Bash(git:*) Bash(gh:*) Bash(node:*) Bash(npm:*) Bash(npx:*)` (fixed in code, F5), and `--max-budget-usd` when `budgetUsd` is set.
- F1.4 (P1-F1.4, P1-F1.4a–d): Given a claimed issue, when its run starts, then the prompt ends with `--build-model <b>` when a build model is set and `--review-model <r>` when a review model is set, neither otherwise. The build model is the first set of: the `build` half of a `Models:` line in the issue body, the repo's `models`, the top-level `models`. The review model is the first set of the repo's, then the top-level `models`, never the issue's. A name that doesn't match `^[A-Za-z0-9._-]{1,64}$` is refused: in the issue, it blocks it as in F2.2 with the reason `invalid build model in Models line`; in settings, as in F5.2.
- F1.5 (P1-F1.5): Given a running build, when the stream's `result` event (`type: "result"`, its `result` text) has a last line starting `DONE: PR <url>`, then the issue has `inReview` and no longer has `building`, the run's card holds that PR as `tabsh pr add` would, and the card's `branch` is that PR's head branch (so the existing merge cleanup, F4, matches it).
- F1.6 (P1-F1.6): Given any run, when it ends, then its full stream is in `<data dir>/factory/logs/<owner>-<repo>/issue-<n>-<UTC timestamp>.jsonl`.
- F1.7: Given a run, when it starts, then its environment is the daemon's minus every `TABSH_*` variable, so a run can't set the daemon's own cards. `HOME`, `PATH` and the GitHub and Claude credentials are kept on purpose: `claude` and `gh` need them.

### F2: A run that can't finish is blocked, not lost
`a run ends BLOCKED, fails or times out → the issue shows the blocked label and why, its card says so, and the factory moves on`

- F2.1 (P1-F2.1): Given a running build whose final result's last line starts `BLOCKED:`, when it ends, then the factory removes `building` and writes no label or comment of its own.
- F2.2 (P1-F2.2): Given a running build, when `claude` exits non-zero, or exits without a final `DONE:` or `BLOCKED:` line (including a budget stop, a missing `result` event, or a run killed for F6.4), then the issue has `blocked` and no longer has `building`, and gets one comment with the exit code, the last 20 lines of the final result text and the log path.
- F2.3 (P1-F2.3): Given a running build, when it has run longer than `runTimeoutMinutes`, then the daemon kills the process and blocks the issue as in F2.2 with the reason `timed out after <m> minutes`. Each run, including a resumed one, gets the full timeout.
- F2.4 (P1-F2.4): Given a blocked issue, when a trusted `ready` label is added again, then the next poll with a free slot claims it as in F1.1 and runs it in its existing card and worktree.

### F3: The queue runs a few at a time
`owner labels more issues than there are slots → they build oldest first, never more than the limit at once`

- F3.1 (P1-F3.1): Given `concurrency: N` and more than N ready issues across all watched repos, when polls run, then at most N runs are active at any moment.
- F3.2 (P1-F3.2): Given more ready issues than free slots, when a slot frees, then the next one claimed is the oldest open ready issue by creation time, across all repos.
- F3.3 (P1-F3.3): Given ready issues waiting for a slot, when a poll runs, then their labels are unchanged.
- F3.4 (P1-F3.4): Given the daemon starts while issues carry `building` and no run is active for them, when the first poll runs, then each is run again as in F1.3, counted against the limit, if F8 trusts its `building`. What comes back: the card, its worktree and branch, and the issue. The agent's earlier conversation does not. The new run gets a new run id, and the old `factory_runs` row is marked `interrupted`. If the card's worktree is gone, the issue is blocked as in F2.2 with the reason `worktree missing`.
- F3.5: Given the daemon starts and a `factory_runs` row marked running holds the pid of a `claude` process that is still alive (the daemon crashed without killing it), when the first poll runs, then the daemon stops that process before F3.4 runs the issue again, and does not stop a process whose name isn't `claude`.

### F4: Worktrees go away after the PR is done
`owner merges or closes the PR → the worktree is removed and the card is done`

- F4.0: Given factory mode on, when a poll runs, then it calls `git::check_merged_cleanups` itself, so cleanup doesn't depend on a browser loading `GET /api/sessions` (today only that route and daemon startup call it; its 5-minute per-card throttle stays). The same poll reads each `inReview` issue's PR state with `gh`.
- F4.1 (P1-F4.1): Given an issue with `inReview` whose PR is merged, when a poll has run, then the card's worktree is removed (by the existing `check_merged_cleanups`), the original `tabsh/<id>` branch is deleted too (F1.5 replaced the card's branch, so the existing cleanup would leave it), `inReview` is removed, and the card is in Completed. The poll, not the cleanup, moves the card.
- F4.2 (P1-F4.2): Given such an issue whose PR is closed without merging, when a poll runs, then `inReview` is removed, the card is in Completed with the note `PR closed without merge`, the worktree is removed by the same gate as F4.3, and the issue gets one comment: `PR closed without merge; worktree removed. Add <ready> to try again.`
- F4.3 (P1-F4.3, changed: uncommitted work only): Given such an issue whose worktree has uncommitted changes, when a poll runs, then the worktree is kept, and the issue gets one comment naming its path, carrying the marker `<!-- tabsh-factory:worktree-kept -->`, not posted again while one exists. The check is `git::ops::cleanup_decision` as it is; the unpushed-commits check part 1 had is dropped, since a merged PR's commits are on the remote and a closed one's are on its branch.

### F5: Settings and repo health
`owner turns factory mode on and lists repos → tabsh watches them, or refuses and says why`

The settings are one JSON object in their own table (`factory_settings`, one row), read and written through `GET` and `PUT /api/factory/settings`. They are separate from the page's `/api/settings` because that `PUT` replaces its whole object, so a save of the page's own settings would erase them.

| Setting | Default | Notes |
|---|---|---|
| `enabled` | `false` | |
| `pollIntervalSeconds` | `60` | a number greater than 0 (tests use fractions) |
| `concurrency` | `3` | a whole number, 1 to 16 |
| `runTimeoutMinutes` | `90` | a number greater than 0 |
| `budgetUsd` | none | a number greater than 0 |
| `models` | none | `build`, `review`; names as F1.4 |
| `labels` | `factory:ready`, `factory:blocked`, `factory:building`, `factory:in-review` | roles `ready`, `blocked`, `building`, `inReview`; each a non-empty string, all different |
| `repos` | none | each `github` (`owner/name`), `path`, optional `models` |

Not settings: the worktrees' folder (tabsh's own `worktrees_dir`), the log folder, and `--allowedTools`. They are fixed in code, so a client holding the pairing token can't point the daemon at other folders or widen what a run may do.

- F5.1: Given valid settings with `enabled: true`, when the daemon starts or the settings are saved, then the daemon log prints each watched repo with its state and the labels in use, `GET /api/factory/state` returns the same, and the poll runs every `pollIntervalSeconds`. A repo's state is `watching`, or the first of F5.4–F5.6 that applies.
- F5.2 (P1-F5.2): Given a `PUT` whose body has an unknown key, a wrong type, a value outside the table's ranges, a bad model name, or a repo `path` that is not a git clone whose `origin` is that `github` repo, when it arrives, then it answers 400 naming each bad field by path (for example `repos[1].path: required`) and stores nothing.
- F5.3 (P1-F5.3): Given custom label names, when the factory runs, then every label it reads or writes uses them, and no `factory:*` default appears.
- F5.4 (P1-F5.4): Given a watched repo whose SDLC conventions doc (on the fetched default branch) names a ready or blocked label different from the settings, then the repo is `label mismatch`, showing both names, and none of its issues are claimed.
- F5.5 (P1-F5.5): Given a watched repo with no SDLC conventions doc linked from `AGENTS.md` or `CLAUDE.md` on the fetched default branch, then the repo is `needs /shipkit init` and none of its issues are claimed.
- F5.6 (P1-F5.6): Given a watched repo missing a configured label on GitHub, then the repo is `missing labels` with each name and none of its issues are claimed. `tabsh factory labels` creates them for every watched repo and prints each one created.
- F5.7: Given `enabled: false` or no settings, when the daemon starts, then it makes no `gh` call for the factory and starts no poll. Turning `enabled` on or off in a saved change takes effect on the next poll; turning it off lets running runs finish and starts none.
- F5.8: Given a saved change to `concurrency`, `pollIntervalSeconds`, `runTimeoutMinutes`, `budgetUsd`, `models`, `labels` or `repos`, when the next poll starts, then it uses the new values without a restart. A lower `concurrency` stops new claims until fewer runs are active and doesn't stop running ones. A repo removed or its `path` changed while an issue of it is `building` or `inReview` is refused with 400, as in F5.2.

### F6: A run is a card
`owner opens the board → sees each run as a card, moving with the run`

A run's card is an ordinary worktree card (`mode: "tui"`, so no new card type), with a link from the run (`factory_runs.card_id`). Its status changes go through the board's own status path with a source that never launches an agent (as a hook's does), so board events and notifications fire as for any card. Opening it gives its terminal in the run's worktree.

- F6.1: Given a claim, when the run starts, then the card is in In progress, and a `Created` board event reaches every open page.
- F6.2: Given a run's ending, when it is handled, then its card moves: `DONE` to Needs input with the note `In review`; `BLOCKED`, a failure, a timeout or a stop to Needs input with the ending line as its note, cut to the board's note limit; a merged or closed PR (F4) to Completed.
- F6.3: Given a card whose issue is claimed again (F2.4, F3.4), when the run starts, then the same card moves back to In progress, and no second card is made.
- F6.4: Given a card whose run is active, when the user archives it, then the run is killed first, the issue is blocked as in F2.2 with the reason `stopped from the board`, and then the existing archive handling runs. Archiving is synchronous (`board` sends the event, then `sessions::stop_and_cleanup` removes the worktree in the same handler), so a board-event subscriber would be too late. Instead `AppState` holds a registry of active runs by card id, and `stop_and_cleanup` (and `session_active`) asks it first: a card with an active run is stopped through it, and its worktree is not removed while the run lives. This is the one call from `sessions` into the factory.

### F7: See what the factory is doing
`owner runs tabsh factory status, or reads GET /api/factory/state → sees each repo's running, queued, blocked and in-review issues`

- F7.1 (P1-F6.1): Given factory mode on, when `tabsh factory status` runs, then it prints per repo its state and its issues: running (elapsed time and log path), queued (in order), blocked, in review, each with its number and title.
- F7.2 (P1-F6.2): Given the daemon is not running, when `tabsh factory status` runs, then it prints the message the other `tabsh` commands print (`can't reach the tabsh daemon at …`, `src/cli/daemon.rs`) and exits non-zero.
- F7.3 (P1-F6.3, changed): Given a second tabsh daemon on the same data directory with factory mode on, when its poll starts, then it fails to take the exclusive lock `<data dir>/factory/poll.lock` (`flock`), logs `another tabsh daemon is polling this data directory`, and claims nothing. Without it, both would resume the same `building` issues.

### F8: Only collaborators start runs
`someone without write access adds the ready label → nothing runs, and the issue says why once`

- F8.1 (P2-F9.1): Given the factory is about to act on `ready`, or on `building` at a restart (F3.4), when the label's latest actor is not the factory's own `gh` login (`viewer`) and has a permission below `write`, then it takes no action for it: no claim, no run, no card.
- F8.2 (P2-F9.2): Given F8.1, then the issue gets one comment carrying the marker `<!-- tabsh-factory:untrusted-label -->`, naming the label and saying a collaborator with write access must add it. A refused `building` keeps its label, and the issue isn't run.
- F8.3 (P2-F9.3): Given the same label added by a user with `write`, `maintain` or `admin`, when a poll runs, then the factory acts on it as the flows above say.
- F8.4a: Given the issue's author has a permission below `write` (and isn't the factory's login), then it is treated as F8.1 treats an untrusted actor, whoever added the label, and when the factory restarts (F3.4) this check runs again, because the `building` label's actor is the factory itself. A collaborator's label alone does not make an outsider's text trusted.
- F8.4: Given the actor can't be read (an event too old to list, or a `gh` error), when the check runs, then it is treated as untrusted and a `gh` error leaves the issue for the next poll, without the F8.2 comment.
- F8.5: Given the permission check, then a user's permission is remembered for 10 minutes, and the label's actor is read only when a slot is free.

### Security
`an unattended agent with write tools runs on text from an issue → what it can reach is no wider than the owner chose`

- F9.1: Given any run, then the issue's text reaches `claude` only as part of the stdin or argument it reads through `/buildkit #<n>` (the number), never as part of the daemon's own argv, a path or a shell string; a `Models:` name must match F1.4's pattern.
- F9.2: Given `GET /api/factory/state`, `GET` and `PUT /api/factory/settings`, then each is behind the guard and listed in `every_route_is_guarded`, and `PUT` needs the token as `PUT /api/settings` does.
- F9.3: Given `TABSH_CLAUDE` (a variable that names the `claude` binary, as `TABSH_GH` does for `gh`), then it is read in every build, as `TABSH_GH` is (`gh_path()`), because the e2e tests run a normal `cargo build --locked` daemon. `SECURITY.md` gains an entry for both, as variables that pick an executable the daemon runs (it has none for `TABSH_*` today).

A run is **not** sandboxed: a worktree is a folder, not a boundary, and `Bash(node:*)`, `Bash(npm:*)` and `Bash(npx:*)` can run code. F8 is the control: only a collaborator's label on a collaborator's issue starts a run. Accepted residual risk: a comment from anyone, or an edit to the body after the label, is still read by `/buildkit` through `gh`. The owner chooses to watch only repos where that's acceptable; no content pinning in part A. Every slice that touches the poll, the run or the settings route passes the `security-review` skill.

## Approach

The factory is a feature of the daemon: a new `src/factory/` folder with `pub(crate) fn routes()` merged in `state::router()`, and a poll loop started in `daemon()` after `AppState` is built, only when `enabled`.

**A run is a headless child process,** the way the daemon already runs ACP agents (`chat/acp.rs`: `tokio::process::Command`, piped stdio, `kill_on_drop`) and capped `gh` output (`git/ops.rs: capped_output`); it reuses that spawn, line-reading and kill code where it fits, and adds the environment scrub (F1.7). It is not a card typing `claude -p` into a shell (a terminal card records no exit code and its log is raw terminal bytes; `launch_line` types a shell line), and not an ACP chat card (it needs an ACP adapter, has no budget flag, and `/buildkit` isn't known to work through it).

**A run's card is a plain worktree card.** That reuses `create_worktree` (a `tabsh/<id>` branch under `worktrees_dir`), `card_prs` and its merge-state poll, `cleanup_decision`, and `check_merged_cleanups`, with no new card mode. `/buildkit` makes its own branch in the worktree; when the run ends `DONE`, the factory sets the card's `branch` to the PR's head branch (F1.5) so `check_merged_cleanup_one`, which needs a held PR whose head equals the card's branch, matches.

**State** is SQLite, created by `CREATE TABLE IF NOT EXISTS` from `open_db` as `card_prs` is: `factory_settings` (F5) and `factory_runs` (run id, repo, issue, card id, the card's original `tabsh/<id>` branch, pid, status `running | done | blocked | interrupted`, log path, started and ended at).

**GitHub** goes through `gh` with fixed argv and `GH_PROMPT_DISABLED=1`, as `git/ops.rs` does, behind a `GitHub` trait so tests use a fake. No HTTP client crate is added. Tests use `TABSH_GH` for a fake `gh` (as `card-prs.spec.ts`) and `TABSH_CLAUDE` for a fake `claude`.

**Slicing** (the plan decides the details): slice 1 is the walking skeleton and the security it can't ship without, F1 and F8 end to end with `enabled`, `repos` and fixed values for the rest, one repo. Later slices: F2, F3, F4, F5's settings routes and repo health, F6.4, F7, and the lock. Settings are not a "foundation" slice.

**Unknowns to settle first, in slice 1, with a test each** (the plan stops and asks if one fails): a worktree card can be made and moved through statuses without any shell or agent launching; setting a card's `branch` after creation makes `check_merged_cleanup_one` match; an archived card's cleanup doesn't remove a worktree whose run is still active (F6.4 runs first); `/buildkit` running on a branch it made in a `tabsh/<id>` worktree is fine. If the second or third fails, F4 gets its own gate in `src/factory/`, and this spec is amended before slice 2.

Rejected:
- **A TUI card per run** that types the command into a shell: no exit code, raw terminal output, and issue text would reach a shell line.
- **An ACP chat card per run:** adapter dependency, no budget flag, final report not guaranteed.
- **A new card mode `factory`:** about eight places assume `tui` or `ui` (create's validation, launch on In progress, `/ws` attach, resume, the chat routes, the web's `AGENT_MODES`, the new-card dialog, the demo daemon).
- **Detached worktrees under a factory folder:** `cleanup_decision` refuses a path that isn't `worktrees_dir/<card id>`, and `create_worktree` makes a branch.
- **Keep the Node factory and bridge it with hooks:** two stores, two tokens, runs invisible to tabsh's own cleanup and notifications.
- **A `shipit.yml`:** no YAML crate in the daemon, and a second source of truth.

```rust
// src/factory/config.rs (NEW): one JSON row; validated on write and on read
pub(crate) struct Settings {
    pub enabled: bool,
    pub poll_interval_seconds: f64,
    pub concurrency: u32,
    pub run_timeout_minutes: f64,
    pub budget_usd: Option<f64>,
    pub models: Models,            // build, review
    pub labels: Labels,            // ready, blocked, building, in_review
    pub repos: Vec<Repo>,          // github, path, models
}

// src/factory/github.rs (NEW): the only module that runs `gh` for the factory
pub(crate) trait GitHub: Send + Sync {
    fn issues_with_label(&self, repo: &str, label: &str) -> Result<Vec<Issue>, GhError>;
    fn set_labels(&self, repo: &str, issue: u64, add: &[String], remove: &[String]) -> Result<(), GhError>;
    fn comment(&self, repo: &str, issue: u64, body: &str) -> Result<(), GhError>;
    fn has_comment_with_marker(&self, repo: &str, issue: u64, marker: &str) -> Result<bool, GhError>;
    fn label_actor(&self, repo: &str, issue: u64, label: &str) -> Result<Option<String>, GhError>;
    fn permission(&self, repo: &str, user: &str) -> Result<Permission, GhError>;
    fn missing_labels(&self, repo: &str, names: &[String]) -> Result<Vec<String>, GhError>;
    fn viewer(&self) -> Result<String, GhError>;
}

// src/factory/run.rs (NEW)
pub(crate) enum RunEnd { Done { pr_url: String }, Blocked { line: String }, Failed { exit: Option<i32>, tail: Vec<String> }, TimedOut { minutes: f64 }, Stopped }
pub(crate) async fn run(req: RunRequest, settings: &Settings) -> RunEnd;

// src/sessions/ (CHANGED): `factory_runs.card_id` links a run to its card; SessionInfo is unchanged
```

```
GET  /api/factory/state     → { repos: [{ github, state, running, queued, blocked, inReview }] }
GET  /api/factory/settings  → Settings
PUT  /api/factory/settings  → 204 | 400 { errors: [{ path, message }] }
tabsh factory status | labels
```

**Tests.** Rust unit tests beside the code (`mod tests`), one per criterion. End to end: `web/e2e/factory-loop.spec.ts` against a real daemon with `TABSH_GH` and `TABSH_CLAUDE`, covering the issue-to-PR flow, a blocked run, the queue limit, the untrusted label, and the card on the board; its waits are on conditions (a status or event), never fixed sleeps. Existing tests this touches: `every_route_is_guarded` (three routes added) and the board event tests (the factory's status moves). The cleanup tests don't change. `docs/architecture.md` gains the `factory/` row, `testing.md` the fake-`claude` note, and `SECURITY.md` F9.3. A web change (the card needs none in part A) would also need `npm run build` and the refreshed `src/app.html`.

## Out of scope

- Intake, questions, specs, plans, sub-issues, approvals (part B). The Factory view with graph, inbox, request form, settings page and the live log (part C): until then settings change through the API, and a run's log is read at its path.
- Any agent other than `claude`. Other vendors come through tabsh's agent providers later.
- Moving a worktree made by the shipit factory into tabsh. **One factory per repo:** don't enable both on the same repo, or both claim its `ready` issues. Finish or block in-flight shipit-factory issues first; the shipit factory and its dashboard are a separate product that keeps being developed; the two share no code or state.
- Merging PRs from tabsh. The owner merges on GitHub.

## Open questions

None for the human beyond the three decisions below, which the owner made when choosing to build the factory into tabsh. Confirm them at this gate.

1. Settings live in the database, not `shipit.yml`.
2. Three specs: this loop, then intake, then the UI.
3. The shipit factory and its dashboard stay a separate product (not frozen, not removed).

## Release notes

tabsh can now build your ready issues into PRs. Turn on factory mode (off by default), list your repos, and add the ready label to an issue: tabsh runs `/buildkit` on it in its own worktree, shows the run as a card on the board, opens a PR for review, and cleans up the worktree after you merge or close it. Only collaborators with write access can start a run.
