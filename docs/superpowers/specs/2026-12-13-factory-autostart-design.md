# Factory: add a repo from the page, and the daemon runs its loop

- Status: approved (2026-12-13)
- Tracker: #475 (follows #425, the factory: [spec](2026-12-12-factory-design.md); "#425 F<n>" below means a flow of that spec)
- Areas:
  - `src/factory/`: NEW `repos.rs` (the added repos and their routes) and `supervisor.rs` (one loop process per repo); `labels.rs` (MOVED from `src/cli/factory.rs`: `label_meta`, `ensure_labels`, `require_labels`, the `Labels` trait); `mod.rs` (`valid_repo` refuses a leading `-`); `snapshot.rs` (the 10-repo cap counts added repos too)
  - `src/cli/factory.rs`: `--supervised`
  - `src/sessions/store.rs`: one table
  - `src/state.rs`, `src/main.rs`: the routes; loops start with the daemon
  - `web/src/app/factory/`: Add repo, the repo rows
  - `web/e2e/`: the fake `gh` learns `api user/repos`, `repo clone` and `label create`
  - `docs/architecture.md`
- Cost: unknown · model Opus 5.5 · review Opus 5.5 · generated 2026-12-13

## Problem

Today a factory runs only while someone keeps `tabsh factory` running in a terminal, in a clone they made themselves (`src/cli/factory.rs` `run`, #425 F1). If that terminal closes or the machine restarts, requests sit unseen. Before the first run the user must also run `tabsh factory labels`, or the loop exits 1 naming the missing labels (#425 F1.3). The Factory page tells them to do all of this by hand. The empty Factories list says "Run `tabsh factory` in a clone to start one" (`web/src/app/factory/view.tsx:342`). After New request, a stale repo's note says the request "starts once `tabsh factory` runs there again" (`model.ts:421`).

Issue #475 asks four things:

1. Users onboard their GitHub repos through their `gh` login.
2. tabsh clones each repo into a folder of its own.
3. tabsh asks before it creates the factory's GitHub labels.
4. The factory starts by itself when a request comes in.

**What this spec assumes beyond the issue** (correct these at the gate):

- **Where you add a repo:** on the Factory page. The daemon uses the user's `gh` login. There is no new CLI command.
- **What "starts by itself" means:** the daemon keeps one loop running per added repo, once the repo is added and on every daemon start. A request, filed on the page or labelled on GitHub, starts its spec card on the next poll (60 s). Only a polling loop can see a label added on GitHub, so "start when a request comes in" and "always running" are the same thing here. An idle loop costs one `gh` issue list a minute per repo.
- **Where the loop runs:** in its own process. #425 rejected running the loop inside the daemon, because a stuck `gh` call or a bug would take every shell with it.

## Terms

- **Data folder:** the folder of the daemon's database (`TABSH_DB`'s folder, `~/.tabsh/` by default). `worktrees/` already lives there (`git::ops::worktrees_dir`).
- **Repos folder:** `<data folder>/repos/`. Repo `owner/name` is cloned to `<repos folder>/<owner>/<name>`.
- **Added repo:** a repo saved through Add repo. The daemon runs its loop.
- **Hand-run loop:** `tabsh factory` started by someone in a terminal, as today.
- **The ten labels:** `tabsh:factory:<role>`, one for each role in #425's Model table (`request`, `spec`, `plan`, `building`, `verifying`, `awaiting-approval`, `approved`, `ready`, `in-review`, `blocked`).

## Flows

### F1: Add a repo
`developer clicks Add repo, picks a repo, agrees to its labels → sees it clone, then its factory running`

- F1.1: Given `gh` is signed in, when the developer clicks Add repo at the top of the Factories list, then a dialog lists the repos the account can push to. The list comes from `gh api --paginate user/repos?affiliation=owner,collaborator,organization_member&per_page=100`, keeps `permissions.push == true`, and stops at 1000. Each row shows `owner/name` and whether the repo is private. A text field filters the rows. Added repos are marked "added" and can't be picked. When the list is cut at 1000, it says so.
- F1.2: Given `gh` is missing or signed out, then the dialog lists nothing, shows `gh`'s message (the route's 502), and says to run `gh auth login`.
- F1.3: When the developer picks a repo, the dialog reads its labels (`gh label list -R owner/name --json name --limit 1000`). Given all ten exist, then the dialog says so and Add is enabled.
- F1.4: Given some are missing, then the dialog names each missing label and says "tabsh will create these on owner/name". The button reads "Create labels and add". Cancel closes the dialog without writing anything, on disk or on GitHub.
- F1.5: When the developer confirms, then `POST /api/factory/repos {repo, create_labels}` answers 202. Before answering, it creates the missing labels (only when `create_labels` is true) with the colours and descriptions of `tabsh factory labels`, and saves the repo. Its row reads "cloning". The daemon then runs `gh repo clone owner/name <repos folder>/.cloning/<owner>/<name>` and renames the folder to `<repos folder>/<owner>/<name>` when the clone finishes. The clone runs with fixed argv, `GH_PROMPT_DISABLED=1` and a 15-minute limit, through `wait::run_with_timeout`, which kills the process group when the limit passes. A GitHub owner never starts with `.`, so `.cloning` can't clash with a real owner's folder.
- F1.6: Given labels are missing and `create_labels` is false, then the route answers 409 "missing labels: <names>" and writes nothing. Given creating a label fails, it answers 502 with `gh`'s message, and saves nothing. Labels it already created stay.
- F1.7: Given `<repos folder>/<owner>/<name>` already exists and is a git clone whose `origin` resolves to `owner/name` (the same check `tabsh factory` makes), then the clone is skipped and the loop starts (F2.1). Given it exists as anything else (not a clone, another `origin`, or a symlink at any level under the repos folder), then the route answers 409 naming the path, and writes nothing.
- F1.8: Given the clone fails or passes its limit, then the row reads "clone failed" with `gh`'s message. The daemon deletes the `.cloning` folder, which only clones use. The row's Retry button sends the same POST again. For an added repo in "clone failed", the POST clones again instead of answering 409.
- F1.9: The route refuses these before `gh` runs, and writes nothing:
  - 403 for a device token, or a call without a browser `Origin` (`page_only`, as Approve and New request).
  - 400 when `repo` fails `factory::valid_repo`, which from now on also refuses a part that starts with `-`.
  - 409 when the repo is already added and not in "clone failed".
  - 409 "the factory watches at most 10 repos" when the added repos and the repos with a snapshot together already number 10 and this repo isn't one of them. The same union is the snapshot store's cap (`MAX_REPOS`), so an added repo's snapshot is never refused.

### F2: The factory runs without anyone starting it
`developer files a request for an added repo → sees its spec card start, with no terminal open`

- F2.1: Given an added repo's clone is ready, then within 5 s the daemon starts its loop. The loop is `tabsh factory --supervised`, the same binary as its own process. It runs with the clone as its cwd, in its own process group, with the daemon's environment (`PATH` included, so `TABSH_DB` finds this daemon), and with the default provider (the one `tabsh factory` picks without `--provider`). The row reads "running", and the repo's snapshot appears after the first poll.
- F2.2: When the daemon starts, then it starts the loop of each added repo whose clone is ready, and deletes any leftover `.cloning` folder. A repo whose clone is missing gets "clone failed" with the reason "no clone at <path>", and Retry clones it again (F1.8).
- F2.3: Given an added repo's loop is running, when a request arrives (New request on the page, or a writer adds `request` on GitHub), then its spec card starts on the loop's next poll, exactly as in #425 F2.1.
- F2.4: Given the loop exits for any reason, then the row reads "stopped", with the last line the loop wrote to stderr and when it tries again. Some reasons: its preflight fails (`gh` or a skill not found in the daemon's environment, a label deleted on GitHub), it crashes, or a hand-run loop holds the repo's lock (#425 F1.4). The daemon starts it again after `wait::next_wait(5, <exits in a row>)` seconds, 5 s doubling to 5 minutes. The count goes back to zero after a run of 5 minutes or more.
- F2.5: Given the daemon exits or is killed, then each loop it started exits within 5 s, because `--supervised` makes the loop exit when its stdin, a pipe the daemon holds, reaches end of file. So a restarted daemon never finds its own old loop holding the lock.
- F2.6: The daemon reads the loop's stdout and stderr through pipes. It keeps stderr's last line for the row and writes both to `<data folder>/factory/<owner>/<name>.log` (mode `0600`). Each time the loop starts, the previous log moves to `.log.1`, replacing an older one.
- F2.7: A hand-run `tabsh factory` works as it does today, with no flag.

### F3: Remove a repo
`developer clicks Remove on a repo's row, confirms → sees the row gone and its loop stopped; the clone stays`

- F3.1: When the developer clicks Remove and confirms "Stop the factory for owner/name? Its clone at <path> stays on disk.", then `DELETE /api/factory/repos?repo=owner/name` answers 204 and does three things:
  - It stops the repo's loop (SIGTERM to its process group, then SIGKILL after 5 s), or its clone, whose `.cloning` folder it deletes.
  - It forgets the repo.
  - It drops the repo's snapshot. A hand-run loop for the same repo puts it back on its next poll.
- F3.2: The route refuses as F1.9 does (403, 400), and answers 404 for a repo that isn't added.
- F3.3: Remove deletes nothing else on disk or on GitHub. The clone, factory worktrees, cards (live ones keep running), labels and issues all stay. Adding the repo again reuses the clone (F1.7).

### F4: The Factories list shows each repo's state
`developer opens the Factory page → sees one row per repo, and what its factory is doing`

- F4.1: `GET /api/factory` answers `{now, snapshots, repos}`. `repos` holds one entry per added repo: `{repo, path, state, reason?, retry_at?}`, where `state` is `cloning`, `clone_failed`, `running` or `stopped`. The page builds no second list of its own: the Factories list has one row per repo in `repos` or `snapshots`, matched by `owner/name`.
- F4.2: An added repo's row shows its state and reason. When it also has a snapshot, the row shows `last polled <time>` and the stale mark of #425 F6.3, whichever loop sent it. So a repo whose own loop is stopped because a hand-run loop holds the lock reads "stopped: another tabsh factory already runs for owner/name (pid N)", with a fresh `last polled`. A hand-run repo that isn't added shows exactly as today.
- F4.3: Buttons appear only on added repos' rows: Retry (in `clone_failed`) and Remove (in every state).
- F4.4: Given no repo is added and no snapshot exists, then the list says "No factory yet. Add a repo to start one." under the Add repo button. New request stays disabled until a snapshot exists, as today.
- F4.5: After New request, the note for an added repo whose snapshot is stale names the row's state, not `tabsh factory`. Example: "Requested #12 in acme/app: its factory is stopped: <reason>". A hand-run repo that isn't added keeps today's note.

**Rules from #425 this changes, and the tests that assert them:**

| #425 rule or test | Says today | After |
|---|---|---|
| F6.4 | "The view starts and stops nothing" (its writes are Approve and New request) | Add repo and Remove are added to its writes. They start and stop loops, never cards: cards still start only from the loop's rules |
| F13.1 | the Factories list has one row per snapshot | one row per added repo or snapshot (F4.1) |
| F13.4 and `web/e2e/factory-sidebar.spec.ts:131` | empty list: "No factory is running. Run tabsh factory in a clone to start one." | F4.4's text |
| F9.2 and `snapshot.rs` `f9_2_an_eleventh_repo_is_409_and_a_known_one_still_updates` | the cap of 10 counts snapshots | it counts added repos and snapshots together (F1.9). The test keeps passing with no added repos, and gains a case for one |
| `web/src/app/factory/model.test.ts:712` (`requestNote`) | stale note: "starts once `tabsh factory` runs there again" | unchanged for a hand-run repo, plus a case for F4.5 |

Every other `web/e2e/factory-*.spec.ts` starts a hand-run loop. Those tests stay as they are (F2.7).

## Approach

Mockup: [`2026-12-13-factory-autostart-mockup.html`](2026-12-13-factory-autostart-mockup.html), with five scenes: first visit, pick a repo, the labels question, the repo rows in each state, and Remove. The mockup only illustrates; where it differs from the flows, the flows decide.

**Chosen: the daemon supervises one `tabsh factory --supervised` process per added repo.** A table holds the added repos. A supervisor in `AppState` starts, restarts and stops their loops, and reports their states through `GET /api/factory`. The new routes are `page_only` and reach `gh` only with fixed argv. The loop's code is unchanged apart from `--supervised`. The label code moves from `cli/factory.rs` to `factory/labels.rs`, so the loop and the Add route share one copy. The supervisor reuses `wait::run_with_timeout` and `wait::next_wait`.

Rejected:

- **The loop inside the daemon:** #425 rejected it, because a stuck `gh` call or a bug would take every shell with it.
- **A launchd or systemd unit per repo:** each platform needs its own installer, the unit outlives the daemon, and installing and removing it is new surface.
- **A hidden terminal card per repo running `tabsh factory`:** it shows the loop's output for free, but nothing restarts a card. It would also blur #425 F10's rule that a factory card belongs to an issue.

```sql
-- src/sessions/store.rs (NEW)
CREATE TABLE IF NOT EXISTS factory_repos (
  repo     TEXT PRIMARY KEY,   -- "owner/name", factory::valid_repo
  added_at INTEGER NOT NULL    -- the path is derived: <repos folder>/<owner>/<name>
);
```

```text
GET    /api/factory/github-repos              → 200 {repos: [{repo, private}], cut: bool} | 502 {error}  (F1.1, F1.2)
GET    /api/factory/github-repos/labels?repo=  → 200 {missing: [name]} | 400 | 502                       (F1.3)
POST   /api/factory/repos {repo, create_labels} → 202 | 400 | 403 | 409 | 502                            (F1.5–F1.9)
DELETE /api/factory/repos?repo=owner/name      → 204 | 400 | 403 | 404                                   (F3)
GET    /api/factory                            → (CHANGED) adds `repos` (F4.1)
tabsh factory --supervised                     → (CHANGED) as today, and exits when stdin reaches EOF (F2.5)
```

All four new routes take the 403 and 400 checks of F1.9.

**Security.** This spawns processes (the clone, the loop) and deletes a folder (`.cloning`), so the `security-review` skill runs on it ([REVIEW.md](../../../REVIEW.md) item 5). The bounds:

- The new routes refuse a device token and a call without a browser `Origin`.
- `repo` passes `valid_repo` before it reaches a path or `gh`.
- `gh` runs with fixed argv, `GH_PROMPT_DISABLED=1`, and a time limit.
- Paths are built from the two checked parts under the repos folder, and no level may be a symlink.
- Only `.cloning` folders are ever deleted.
- The loops run as the user with the daemon's environment. That is the trust a hand-run loop already has, and the threat model already trusts local processes.

## Out of scope

- A provider for each repo. A supervised loop uses the default, as `tabsh factory` does with no `--provider`. `TABSH_FACTORY_PROVIDER` in the daemon's environment still applies.
- Adding a clone that lives elsewhere on disk. A hand-run loop still covers it (F2.7).
- Deleting a clone, or its labels, from the page.
- Creating labels for an already added repo whose labels were deleted on GitHub. Its row reads "stopped" naming them (F2.4). Remove, then Add, asks again.
- Hosts other than github.com.
- Waking a loop at once on New request. The request waits for the next poll, at most 60 s.
- A CLI to add or remove repos.
- Showing the loop's log on the page. The row shows stderr's last line, and the full log is on disk (F2.6).
- Repos the account can only read, since the factory changes labels.

## Open questions

- None. The assumptions under Problem are this spec's reading of the issue. Correct them at the gate.

## Release notes

Add a GitHub repo from the Factory page: tabsh clones it, asks before it creates the factory's labels, and keeps its factory running, even after a restart. You no longer start `tabsh factory` by hand.
