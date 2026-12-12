# Factory autostart: slice plan

- Status: approved (2026-12-13)
- Spec: [2026-12-13-factory-autostart-design.md](../specs/2026-12-13-factory-autostart-design.md) (approved 2026-12-13; one later edit, approved with this plan: F2.6's log is `<data folder>/factory/<owner>/<name>.log`, not `<owner>-<name>.log`, because `a-b/c` and `a/b-c` gave the same file)
- Parent: #475
- Cost: unknown · model Opus 5.5 · review Opus 5.5 (2 fresh-eyes reviewers, 17 findings, resolved below) · generated 2026-12-13

```mermaid
graph LR
  S1[1 Add a repo and its factory runs] --> S2[2 The factory restarts by itself]
  S1 --> S3[3 Ask before creating labels]
  S1 --> S4[4 Remove a repo, add it again]
```

Slice 1 is the walking skeleton: add a repo whose labels exist, see it clone and its loop start, file a request and see its spec card, with no terminal open. Slices 2, 3 and 4 run in parallel after it.

**The feature ships in one release.** Slice 1 alone leaves gaps a user would hit: a loop that exits still reads "running" and a restarted daemon starts no loop (slice 2), a repo missing labels can't be added (slice 3), and nothing can be removed (slice 4). So the release PR waits for all four (see Deployment).

**Test seams** (slice 1 builds them; later slices extend them):
- The e2e daemon starts with the loop's environment, so a supervised loop inherits it (F2.1): `TABSH_GH` (the fake `gh`), `HOME` (fake `~/.claude/skills/shipit` and `buildit`), `TABSH_FACTORY_AGENT` (the fake terminal agent) and `TABSH_FACTORY_POLL_SECS` (a short poll). `web/e2e/daemon.ts` already merges `opts.env` over the daemon's environment.
- The fake `gh` (`web/e2e/helpers/fake-gh.py`) keeps one world per repo. Today it holds one repo's labels and issues per `FAKE_GH_STATE`, named by `FAKE_GH_REPO`. Supervised loops share the daemon's one environment, so the fake keys its state by repo: from `-R`, from `repos/<owner>/<name>/…`, or else from the cwd's `origin`. Its admin ops take a repo. Existing specs that set `FAKE_GH_REPO` keep working.
- The fake `gh` learns `api user/repos --paginate --slurp` (a list the test sets, with `permissions.push` and `private`) and `repo clone owner/name <dir>` (a `git clone` of the test's local bare repo, with `origin` set like `owner/name`). Admin ops make the next clone fail or hang. It already answers `label list` and `label create`.
- Any slice that changes `web/src` rebuilds and commits `src/app.html`, `src/factory.html` and `src/app-assets/` in the same commit ([verification.md](../../conventions/verification.md)). The page's logic (the dialog's filter, "added" mark, missing labels, row states and buttons) lives in `web/src/app/factory/model.ts`, so its unit tests stay on pure code ([testing.md](../../conventions/testing.md)).
- Security: every slice spawns processes or deletes a folder, so the `security-review` skill runs on each slice's PR ([REVIEW.md](../../../REVIEW.md) item 5). Each slice updates `docs/architecture.md` for what it adds.

## Slice 1: Add a repo and see its factory run with no terminal open

- Tracker: #482
- Depends on: none
- Flow: developer clicks Add repo, picks a repo whose ten labels exist, adds it → sees its row read "cloning", then "running"; files a request → sees its spec card start, with no `tabsh factory` running in a terminal
- Acceptance criteria:
  - F1.1: Given `gh` is signed in, when the developer clicks Add repo at the top of the Factories list, then a dialog lists the repos the account can push to. The list comes from `gh api --paginate user/repos?affiliation=owner,collaborator,organization_member&per_page=100`, keeps `permissions.push == true`, and stops at 1000. Each row shows `owner/name` and whether the repo is private. A text field filters the rows. Added repos are marked "added" and can't be picked. When the list is cut at 1000, it says so.
  - F1.3: When the developer picks a repo, the dialog reads its labels (`gh label list -R owner/name --json name --limit 1000`). Given all ten exist, then the dialog says so and Add is enabled.
  - F1.5: When the developer confirms, then `POST /api/factory/repos {repo, create_labels}` answers 202. Before answering, it creates the missing labels (only when `create_labels` is true) with the colours and descriptions of `tabsh factory labels`, and saves the repo. Its row reads "cloning". The daemon then runs `gh repo clone owner/name <repos folder>/.cloning/<owner>/<name>` and renames the folder to `<repos folder>/<owner>/<name>` when the clone finishes. The clone runs with fixed argv, `GH_PROMPT_DISABLED=1` and a 15-minute limit, through `wait::run_with_timeout`, which kills the process group when the limit passes. A GitHub owner never starts with `.`, so `.cloning` can't clash with a real owner's folder.
  - F1.8: Given the clone fails or passes its limit, then the row reads "clone failed" with `gh`'s message. The daemon deletes the `.cloning` folder, which only clones use. The row's Retry button sends the same POST again. For an added repo in "clone failed", the POST clones again instead of answering 409.
  - F1.9: The route refuses these before `gh` runs, and writes nothing:
    - 403 for a device token, or a call without a browser `Origin` (`page_only`, as Approve and New request).
    - 400 when `repo` fails `factory::valid_repo`, which from now on also refuses a part that starts with `-`.
    - 409 when the repo is already added and not in "clone failed".
    - 409 "the factory watches at most 10 repos" when the added repos and the repos with a snapshot together already number 10 and this repo isn't one of them. The same union is the snapshot store's cap (`MAX_REPOS`), so an added repo's snapshot is never refused.
  - F2.1: Given an added repo's clone is ready, then within 5 s the daemon starts its loop. The loop is `tabsh factory --supervised`, the same binary as its own process. It runs with the clone as its cwd, in its own process group, with the daemon's environment (`PATH` included, so `TABSH_DB` finds this daemon), and with the default provider (the one `tabsh factory` picks without `--provider`). The row reads "running", and the repo's snapshot appears after the first poll.
  - F2.3: Given an added repo's loop is running, when a request arrives (New request on the page, or a writer adds `request` on GitHub), then its spec card starts on the loop's next poll, exactly as in #425 F2.1.
  - F2.5: Given the daemon exits or is killed, then each loop it started exits within 5 s, because `--supervised` makes the loop exit when its stdin, a pipe the daemon holds, reaches end of file. So a restarted daemon never finds its own old loop holding the lock.
  - F2.7: A hand-run `tabsh factory` works as it does today, with no flag.
  - F4.1: `GET /api/factory` answers `{now, snapshots, repos}`. `repos` holds one entry per added repo: `{repo, path, state, reason?, retry_at?}`, where `state` is `cloning`, `clone_failed`, `running` or `stopped`. The page builds no second list of its own: the Factories list has one row per repo in `repos` or `snapshots`, matched by `owner/name`.
  - F4.2: An added repo's row shows its state and reason. When it also has a snapshot, the row shows `last polled <time>` and the stale mark of #425 F6.3, whichever loop sent it. So a repo whose own loop is stopped because a hand-run loop holds the lock reads "stopped: another tabsh factory already runs for owner/name (pid N)", with a fresh `last polled`. A hand-run repo that isn't added shows exactly as today.
  - F4.4: Given no repo is added and no snapshot exists, then the list says "No factory yet. Add a repo to start one." under the Add repo button. New request stays disabled until a snapshot exists, as today.
- End-to-end test: `web/e2e/factory-autostart.spec.ts` (NEW).
  - Main flow (the skeleton): start the daemon with the seams above and no loop; open the Factory page and see F4.4's empty text; click Add repo and see the fake account's pushable repos (one private; a read-only one left out); filter to `acme/app`, pick it and see "all labels exist"; Add; see the row read "cloning", then "running", then `last polled`; file New request and see its spec card start. The test starts no `tabsh factory` itself.
  - Second test, same file: make the next clone of `acme/lib` fail, add it, see "clone failed" with the message and no `.cloning` folder; Retry and see "running". Start a hand-run `tabsh factory` in a clone of `acme/web` and see its row as today, with no buttons. Last, kill the daemon with SIGKILL and see every supervised loop's process gone within 5 s.
- Unit tests: Rust (`#[cfg(test)]`) and web (`node --test` on `model.ts`), one per criterion:
  - F1.1: the `user/repos` parse (push filter, private flag, the 1000 cut) and the model's filter and "added" mark.
  - F1.3: the `missing` list from `gh label list`.
  - F1.5: the route's 202 and saved row; the `.cloning` path and the rename; the clone's argv and env (fixed, `GH_PROMPT_DISABLED=1`, 15-minute limit).
  - F1.8: a failed or timed-out clone sets `clone_failed` with the message and deletes only the `.cloning` folder; a POST for a `clone_failed` repo clones again; a symlink at any level under the repos folder fails the clone and follows nothing.
  - F1.9: each refusal (403 device, 403 no `Origin`, 400 `-x/y` and `x/-y`, 409 already added, 409 the eleventh repo) writes nothing and runs no `gh`; two POSTs sent together for the same repo, or for the tenth and eleventh repo, add only one.
  - F2.1: the supervisor starts the loop with the clone as cwd, its own process group and `--supervised`.
  - F2.3: covered by the main-flow e2e (the loop's rules are unchanged).
  - F2.5: `--supervised` exits on stdin EOF; without the flag, stdin is ignored.
  - F2.7: `parse_args` without the flag is unchanged.
  - F4.1: `GET /api/factory` with and without added repos.
  - F4.2: the model's merged row list (added only, snapshot only, both, stopped with a fresh snapshot).
  - F4.4: the empty text.
- Touches: `src/factory/repos.rs` (NEW), `src/factory/supervisor.rs` (NEW), `src/factory/labels.rs` (MOVED from `src/cli/factory.rs`), `src/factory/gh.rs`, `src/factory/wait.rs`, `src/factory/mod.rs`, `src/factory/snapshot.rs`, `src/cli/factory.rs`, `src/sessions/store.rs`, `src/state.rs`, `src/main.rs`, `web/src/app/factory/` (`model.ts`, `view.tsx`, a new add-repo dialog), `web/e2e/helpers/fake-gh.py`, `web/e2e/factory-autostart.spec.ts`, embedded app rebuild, `docs/architecture.md`
- Builds:
  - The `factory_repos` table; `GET /api/factory/github-repos`, `GET /api/factory/github-repos/labels`, `POST /api/factory/repos`; `repos` in `GET /api/factory`.
  - `tabsh factory --supervised`; the supervisor: start, stop on daemon exit, and clone. A loop that exits in this slice keeps its last state; slice 2 adds "stopped" and the restart.
  - Reuse, not a third way to run `gh`: `gh.rs`'s `gh_write_within` (fixed argv, `GH_PROMPT_DISABLED=1`, stdin null, a time limit) becomes `pub(crate)` for `user/repos` and the label calls. `user/repos` runs with `--paginate --slurp` and the loop's `flatten`, which moves to `src/factory/` with `json`.
  - The clone can be cancelled: `wait::run_with_timeout` hands its process group to the caller, so the supervisor can kill a clone (slice 4's Remove), and a clone result is dropped when the repo was removed or re-added meanwhile (a generation number checked before the rename and the state write).
  - An in-flight guard on `POST /api/factory/repos`, as `request.rs`'s `InFlight` does, so the "already added" and cap checks hold across the label calls.
  - The repos folder and its path checks: paths built from the two checked parts, and no level a symlink (Approach § Security).
  - `labels.rs`; `valid_repo`'s leading `-` refusal; the shared repo cap.
  - In `docs/architecture.md`'s Security invariants: the new routes are `page_only`; `gh` runs with fixed argv; paths under the repos folder follow no symlink; only `.cloning` folders are deleted; supervised loops exit with the daemon.
- Existing tests that change: `f9_2_an_eleventh_repo_is_409_and_a_known_one_still_updates` (`src/factory/snapshot.rs:812`) keeps passing and gains a case with an added repo; `repo_names_are_owner_slash_name` (`src/factory/mod.rs`) gains `-x/y` and `x/-y`; `f1_3_labels_creates_only_the_missing_ones` and `f1_3_without_the_labels_the_loop_refuses_and_names_them` (`src/cli/factory.rs:1054`, `:1072`) move with the label code to `labels.rs`, unchanged; `web/e2e/factory-sidebar.spec.ts:131` expects F4.4's text. `docs/architecture.md` rewords #425 F6.4 (Add repo and Remove are the view's writes too) and F13.1 (one row per added repo or snapshot).
- Known risk: a daemon started by launchd may have a short `PATH`, so a supervised loop can fail its preflight (`gh` not found). Slice 2 shows it as "stopped" with the reason.
- Owner: one maintainer (not set)  ·  Shared seams: none
- Not in this slice: "stopped", the restart, the log, loops started on daemon start, and F4.5's note (slice 2); creating missing labels and the signed-out dialog (slice 3); Remove, and reusing a folder that already exists (slice 4). Until slice 3, Add stays disabled when labels are missing, and the route answers 409 for them, as F1.6 does. Until slice 4, an existing `<owner>/<name>` folder makes the rename fail, so the row reads "clone failed".
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 2: The factory restarts by itself

- Tracker: #483
- Depends on: 1
- Flow: developer's loop crashes or the daemon restarts → sees the row say why and when it retries, the loop start again on its own, and the request note name the row's state
- Acceptance criteria:
  - F2.2: When the daemon starts, then it starts the loop of each added repo whose clone is ready, and deletes any leftover `.cloning` folder. A repo whose clone is missing gets "clone failed" with the reason "no clone at <path>", and Retry clones it again (F1.8).
  - F2.4: Given the loop exits for any reason, then the row reads "stopped", with the last line the loop wrote to stderr and when it tries again. Some reasons: its preflight fails (`gh` or a skill not found in the daemon's environment, a label deleted on GitHub), it crashes, or a hand-run loop holds the repo's lock (#425 F1.4). The daemon starts it again after `wait::next_wait(5, <exits in a row>)` seconds, 5 s doubling to 5 minutes. The count goes back to zero after a run of 5 minutes or more.
  - F2.6: The daemon reads the loop's stdout and stderr through pipes. It keeps stderr's last line for the row and writes both to `<data folder>/factory/<owner>/<name>.log` (mode `0600`). Each time the loop starts, the previous log moves to `.log.1`, replacing an older one.
  - F4.5: After New request, the note for an added repo whose snapshot is stale names the row's state, not `tabsh factory`. Example: "Requested #12 in acme/app: its factory is stopped: <reason>". A hand-run repo that isn't added keeps today's note.
- End-to-end test: `web/e2e/factory-autostart.spec.ts`, a third test: start a hand-run `tabsh factory` for `acme/app`, then add `acme/app`; see its row read "stopped: another tabsh factory already runs for acme/app (pid N)" with a fresh `last polled`. Kill an added repo's loop by pid and see "stopped" with its last stderr line and a retry time, then "running" again; the log and `.log.1` exist with mode `0600`. Stop the daemon, leave a `.cloning` folder and delete one added repo's clone, then start the daemon again: the ready repo's loop starts, the `.cloning` folder is gone, and the other row reads "clone failed: no clone at <path>". With a repo's loop stopped and its snapshot stale, file New request and see F4.5's note.
- Unit tests: one per criterion: F2.2 start-up starts ready repos, deletes `.cloning`, and marks a missing clone; F2.4 the restart schedule (`next_wait(5, n)`, reset after 5 minutes) and the `stopped` state with reason and `retry_at`; F2.6 the last stderr line, the log's path, its mode, `O_NOFOLLOW`, and its rotation to `.log.1`; F4.5 `requestNote` for an added repo in each state.
- Touches: `src/factory/supervisor.rs`, `src/factory/repos.rs`, `src/main.rs`, `web/src/app/factory/` (`model.ts`, `view.tsx`: the stopped row, the note), `web/e2e/factory-autostart.spec.ts`, embedded app rebuild, `docs/architecture.md` (the log file, opened `O_NOFOLLOW`)
- Builds: the supervisor's restart and backoff, the loop log, start-up recovery
- Existing tests that change: `F12.2: a request to a factory that has stopped polling…` (`web/src/app/factory/model.test.ts:709`) keeps its hand-run case and gains F4.5's
- Owner: one maintainer (not set)  ·  Shared seams: `supervisor.rs`, `repos.rs` and the factory page files, also changed by slices 3 and 4 (rebase on whichever merges first)
- Not in this slice: two added repos whose names differ only by `/` and `-` (`a-b/c`, `a/b-c`) still share one lock file (`lock.rs` `lock_path`, from #425). The second reads "stopped" naming the first. Fixing the lock name is a follow-up
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 3: Ask before creating a repo's labels

- Tracker: #484
- Depends on: 1
- Flow: developer picks a repo that lacks some of the ten labels → sees which are missing and "tabsh will create these on owner/name", confirms → sees them created and the repo added; or, signed out of `gh` → sees `gh`'s message and `gh auth login`
- Acceptance criteria:
  - F1.2: Given `gh` is missing or signed out, then the dialog lists nothing, shows `gh`'s message (the route's 502), and says to run `gh auth login`.
  - F1.4: Given some are missing, then the dialog names each missing label and says "tabsh will create these on owner/name". The button reads "Create labels and add". Cancel closes the dialog without writing anything, on disk or on GitHub.
  - F1.6: Given labels are missing and `create_labels` is false, then the route answers 409 "missing labels: <names>" and writes nothing. Given creating a label fails, it answers 502 with `gh`'s message, and saves nothing. Labels it already created stay.
- End-to-end test: `web/e2e/factory-autostart.spec.ts`, a fourth test: with the fake `gh` signed out, open Add repo and see F1.2's message; sign it in. Pick a repo with three labels missing: see the three named, the sentence and "Create labels and add"; Cancel, and assert the fake `gh` created no label and no row appeared. Open it again, confirm, and see the three labels on that fake repo with `tabsh factory labels`' colours and descriptions, and the row reach "running". Make the fake `gh`'s second `label create` fail on another repo: see the 502 message, no row, and the first label kept.
- Unit tests: one per criterion: F1.2 the `github-repos` route answers 502 with `gh`'s message, and the model's signed-out text; F1.4 the model's missing list, sentence and button label; F1.6 the route's 409 with the names and no write, and the 502 on a failed create with nothing saved.
- Touches: `src/factory/repos.rs`, `src/factory/labels.rs`, `web/src/app/factory/` (`model.ts`, the add-repo dialog), `web/e2e/helpers/fake-gh.py` (signed out, a failing `label create`), `web/e2e/factory-autostart.spec.ts`, embedded app rebuild, `docs/architecture.md` (the route creates labels only with `create_labels`)
- Builds: `create_labels` in `POST /api/factory/repos`; the dialog's labels question and signed-out state
- Existing tests that change: slice 1's unit test of the 409 for missing labels moves under F1.6
- Owner: one maintainer (not set)  ·  Shared seams: `repos.rs` and the factory page files, also changed by slices 2 and 4
- Not in this slice: creating labels for a repo already added (out of scope in the spec)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 4: Remove a repo, and add it again

- Tracker: #485
- Depends on: 1
- Flow: developer clicks Remove on a repo's row, confirms → sees the row gone and its loop stopped, the clone, cards, labels and issues kept; adds it again → sees the clone reused
- Acceptance criteria:
  - F1.7: Given `<repos folder>/<owner>/<name>` already exists and is a git clone whose `origin` resolves to `owner/name` (the same check `tabsh factory` makes), then the clone is skipped and the loop starts (F2.1). Given it exists as anything else (not a clone, another `origin`, or a symlink at any level under the repos folder), then the route answers 409 naming the path, and writes nothing.
  - F3.1: When the developer clicks Remove and confirms "Stop the factory for owner/name? Its clone at <path> stays on disk.", then `DELETE /api/factory/repos?repo=owner/name` answers 204 and does three things:
    - It stops the repo's loop (SIGTERM to its process group, then SIGKILL after 5 s), or its clone, whose `.cloning` folder it deletes.
    - It forgets the repo.
    - It drops the repo's snapshot. A hand-run loop for the same repo puts it back on its next poll.
  - F3.2: The route refuses as F1.9 does (403, 400), and answers 404 for a repo that isn't added.
  - F3.3: Remove deletes nothing else on disk or on GitHub. The clone, factory worktrees, cards (live ones keep running), labels and issues all stay. Adding the repo again reuses the clone (F1.7).
  - F4.3: Buttons appear only on added repos' rows: Retry (in `clone_failed`) and Remove (in every state).
- End-to-end test: `web/e2e/factory-autostart.spec.ts`, a fifth test: add a repo and file a request so a spec card runs; click Remove, see the confirm text, cancel, then Remove and confirm; see the row gone, the loop's process gone within 5 s, and the spec card still live; assert the clone, the worktree, the labels and the issue remain. Add the repo again and see no clone run and the row reach "running". Make a clone hang, Remove it while "cloning", and see its `.cloning` folder gone and no row come back when the clone process dies. Add a repo whose folder is a plain folder and see the 409 naming the path. Assert a hand-run repo's row has no buttons, a `clone_failed` row has Retry and Remove, and every other state only Remove.
- Unit tests: one per criterion: F1.7 an existing matching clone is reused (its `origin` matched without regard to case), and a non-clone, another `origin` and a symlink at each level each answer 409 with nothing written; F3.1 the route's 204, the loop stopped (SIGTERM, then SIGKILL after 5 s), a clone killed with its `.cloning` folder deleted and its late result dropped, the row and snapshot gone; F3.2 403 device, 403 no `Origin`, 400 bad name, 404 not added; F3.3 nothing but `.cloning` is deleted, and no `gh` runs; F4.3 the model's buttons for each state and for a hand-run row.
- Touches: `src/factory/supervisor.rs`, `src/factory/repos.rs`, `src/factory/snapshot.rs`, `src/factory/` (the origin check `repo_of_url` and `RealProbe::repo`, moved from `src/cli/factory.rs` so the daemon reuses it), `web/src/app/factory/` (`model.ts`, `view.tsx`: Remove and its confirm), `web/e2e/helpers/fake-gh.py` (a hanging clone), `web/e2e/factory-autostart.spec.ts`, embedded app rebuild, `docs/architecture.md` (the DELETE route)
- Builds: `DELETE /api/factory/repos`; the supervisor's stop; Remove and its confirm; the reuse of an existing clone
- Existing tests that change: slice 1's rename-fails case (an existing folder reads "clone failed") becomes F1.7's 409 or reuse
- Owner: one maintainer (not set)  ·  Shared seams: `supervisor.rs`, `repos.rs` and the factory page files, also changed by slices 2 and 3
- Not in this slice: deleting a clone or labels from the page (out of scope in the spec)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Criteria coverage

| Slice | Criteria |
|---|---|
| 1 | F1.1, F1.3, F1.5, F1.8, F1.9, F2.1, F2.3, F2.5, F2.7, F4.1, F4.2, F4.4 |
| 2 | F2.2, F2.4, F2.6, F4.5 |
| 3 | F1.2, F1.4, F1.6 |
| 4 | F1.7, F3.1, F3.2, F3.3, F4.3 |

24 criteria, each in exactly one slice.

## Deployment

- Tracker: #486 · Blocked by: #482, #483, #484, #485 · Deployed by: a human, ticking each step at release

1. [ ] Merge the release PR (`release/next`) only after slices 1–4 have all merged (tabsh; slices 1–4). Slice 1 alone leaves a dead loop reading "running" and no way to remove a repo ⚠️ confirm owner
2. [ ] Check after deploy: on a machine with the released binary, add a repo from the Factory page and see it reach "running", then restart the daemon and see it running again. To roll back, Remove the repo: its loop stops and nothing else changes

Merging the release PR ships everything through `.github/workflows/release.yml`; the new `factory_repos` table is created by `CREATE TABLE IF NOT EXISTS` when the daemon starts, so no other step is manual ([ai-sdlc.md § Deployment](../../conventions/ai-sdlc.md#deployment)).

## Fresh-eyes review

Two reviewers (`zoom_out`, `design_critic`) read the plan without context. Each finding, and what changed:

| Finding | Severity | Resolution |
|---|---|---|
| Slice 1 alone strands a repo: a failed clone reads "cloning" forever and can't be retried or removed | Major | Fixed: F1.8 (clone failed, Retry) moved into slice 1; the feature ships in one release (Deployment step 1) |
| A loop that exits reads "running" in slice 1 | Major | Fixed: the one-release rule; slice 1's "Not in this slice" says so |
| `gh api --paginate` needs `--slurp` | Major | Fixed: slice 1 Builds reuses `--slurp` and `flatten` |
| A third way to run `gh`; the origin check sits in the CLI | Major | Fixed: reuse `gh_write_within`; move `repo_of_url` in slice 4 |
| The fake `gh` holds one repo's world | Major (both) | Fixed: Test seams key its state by repo |
| A clone in progress can't be cancelled; a late result can revive a removed repo | Major | Fixed: slice 1 builds a cancellable clone with a generation check; slice 4 tests it |
| Two POSTs at once both pass the checks | Major | Fixed: in-flight guard and a unit test in slice 1 |
| `<owner>-<name>.log` collides for `a-b/c` and `a/b-c` | Major | Fixed: spec F2.6 edited to `factory/<owner>/<name>.log` (approved with this plan), `O_NOFOLLOW`. The same collision in #425's lock file is named as a follow-up in slice 2 |
| Security invariants not updated | Major | Fixed: slice 1 adds them; each slice updates `docs/architecture.md` |
| GitHub API use of always-on loops not estimated | Major | Declined: a supervised loop makes the same calls as today's hand-run loop (the spec's Problem accepts the cost); a rate-limited poll shows in the loop's log. Showing it in the row would be a new criterion |
| Slice 4 waits on slice 2 only for Retry | Nit | Fixed: Retry is in slice 1, so slice 4 depends on 1 only |
| Slice 1 is heavy | Nit | Fixed: F1.7 moved to slice 4 (where F3.3 needs it); the main-flow e2e is its own test |
| SIGKILL mid-test | Nit | Fixed: it's the last step |
| `origin` case | Nit | Fixed: F1.7's unit test matches without regard to case. The added name comes from `user/repos`, so it matches the clone's `origin` and the snapshot key |
| F2.1's `PATH` wording; launchd's short `PATH` | Nit | The wording is the spec's verbatim criterion; the risk is named in slice 1 |
| Dialog logic must be pure to be unit-tested | Nit | Fixed: Test seams put it in `model.ts` |
