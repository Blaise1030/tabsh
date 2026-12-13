# Factory: a local AI-SDLC loop on the board

- Status: approved (2026-12-12) by Blaise Tiong; F11 (agent providers) added after approval at their request, 2026-12-12, and applies to F1.1 as F11.5. F12 (New request) and F13 (the sidebar) added 2026-12-12 at the developer's request, design approved by them, no separate spec gate; F6.4 now names New request as the view's second write. F14 (the Factory as a page of its own, at `/app/factory/`) added 2026-12-12 at the developer's request, design approved by them, no separate spec gate; it rewords F6.1, F10, F10.3 and F10.4 and Approach item 3, which spoke of a Factory mode and a toggle. Original approval: with open questions 1 to 3 answered as recommended (second fresh-eyes review: 12 findings, resolved; the gates, verify, Approve, multi-repo and scope sections have had one review each)
- Tracker: #425
- Areas: `src/cli/` (new `factory.rs`; `cards.rs` gains `--worktree` and the factory flags), `src/sessions/` (two nullable columns, `NewSession`, `SessionInfo`), `src/factory/` (NEW: snapshot, approve and request routes), `src/state.rs` (merge the routes), `web/src/app/factory/` (NEW: the view; opens a card's file pane through `files/` and `panel/`, adding no renderer), `web/src/pages/app/factory.astro` and `src/web/` (the Factory page, F14), `docs/architecture.md`
- Cost: unknown · model Sonnet 5.5 · review 1 fresh-eyes pass (12 findings, resolved below) · generated 2026-12-12

## Problem

Taking a feature from idea to merged PR with agents means a person starts each stage by hand (a spec session, a plan session, one session per slice) and keeps in their head which feature is at which stage. tabsh runs agents as cards in worktrees, but a card knows nothing about the feature it serves, so the board cannot show "feature X waits on your approval; feature Y has 2 of 4 slices in review".

`shipit-factory` (separate Node project, `~/Developer/shipit/factory`) solves the loop with GitHub labels but runs agents headless (`claude -p`), so a person cannot watch or steer a stage, and it needs its own install, UI and config.

What the code shows today:
- `POST /api/sessions` accepts `cwd`, `prompt`, `worktree` (`src/sessions/mod.rs` `NewSession`). `tabsh new` sends `cwd`, `name`, `prompt`, `command`, `resume` and has **no** worktree flag (`src/cli/cards.rs`); `--status in_progress` starts the agent.
- `tabsh list` drops side terminals by filtering `parent` null (`cards.rs`); the loop's card reads must do the same.
- Cards carry PRs (`tabsh pr add`) and a status from hooks, but no link to an issue or a stage.
- The codebase runs `gh` with fixed argv in `git/ops.rs` (`gh_path()`, `TABSH_GH`, currently `pub(crate)` and called by the daemon). The CLI's `Env` locates the database through `TABSH_DB` and reads the token beside it (`cli/daemon.rs`).

## Model

State is only what GitHub and the board already hold: labels, sub-issues, PRs and cards. The loop keeps no file of its own besides a single-instance lock. Each poll computes what should be true from them and does the difference, so a restart, a crash or a repeated poll converges instead of duplicating.

Labels, all `tabsh:factory:<role>`:

| Role | On | Meaning |
|---|---|---|
| `request` | feature issue | A collaborator asks the factory to take it |
| `spec`, `plan`, `building`, `verifying` | feature issue | The stage it is in. **Exactly one** at a time |
| `awaiting-approval` | feature issue | A stage's PR is ready; the human decides |
| `approved` | feature issue | A collaborator approves the current gate; the loop consumes it |
| `ready` | slice | May be built now |
| `building`, `in-review` | slice | A card builds it; its PR is open |
| `blocked` | either | The loop stopped; a collaborator removes it to retry |

A slice with no label waits on `Blocked by: #n` lines in its body. Slices are sub-issues of the feature issue (`gh api repos/<repo>/issues/<n>/sub_issues`), and the loop acts only on sub-issues **created by the same `gh` login the loop runs as** and ending with the marker `<!-- tabsh-factory:slice -->`.

**Rule table** (applied per issue, in order; the first row that matches runs):

| # | Issue state | Cards for the issue (key: issue + stage, archived included) | Action |
|---|---|---|---|
| R1 | Two stage labels, or `blocked` with a stage label removed | any | Do nothing; comment once (marker `conflict`) |
| R2 | `request` by a writer | none | Start card `spec`; swap `request`→`spec` |
| R3 | `spec` or `plan`, no `awaiting-approval` | Completed, PR attached | Attach PR; add `awaiting-approval`; comment with marker `awaiting sha=<PR head>` |
| R4 | `spec` or `plan`, no `awaiting-approval` | Completed, no PR | `blocked`; comment (F5.2) |
| R5 | `spec`, `awaiting-approval`, `approved` by a writer, PR head unchanged since the marker | any | If a `plan` card for the issue exists in any status (a crash left it), only do the label swap; else start card `plan` (stage bases below). Remove both labels; swap `spec`→`plan` |
| R6 | `plan`, same as R5 | any | If a `track` card exists in any status, only do the label swap; else start card `track` with the plan-approved line (it tracks the slices). Remove both labels; swap `plan`→`building` |
| R7 | `building` | slices | Make unblocked slices `ready`; per slice rule S1–S3; when every slice is merged, swap `building`→`verifying` and start card `verify` (F4.3) |
| R10 | `verifying`, no `awaiting-approval` | `verify` card Completed, a report comment (marker `verify-report <sha> round=<n>`) exists | Add `awaiting-approval` (F4a.3) |
| R11 | `verifying`, no `awaiting-approval` | `verify` card Completed, no report comment | `blocked`; comment (as R4) |
| R8 | any of R5/R6 with PR head moved | any | Remove `approved`, post a new `awaiting` marker (F3.5) |
| R9 | `spec` or `plan`, `approved` but no `awaiting-approval` | any | Remove `approved`; no other change (F3a.3) |
| R13 | `verifying`, open regression slices exist | any | Swap `verifying`→`building`; they build by S1–S3 (F4a.2) |
| R12 | `verifying`, `awaiting-approval`, `approved` by a writer, report comment unchanged | any | Remove both labels, close the issue (F4a.4) |
| R14 | `spec`, `plan` or `building`, not `blocked` | no card at all for the issue's current stage (never started, or state was reset) | Start that stage's card, as R2 would. (An archived card is F5.2, not this row.) |

| # | Slice state | Action |
|---|---|---|
| S1 | `ready`, a slot is free, no live card for it | Start card `build`; label `building` |
| S2 | `building`, its card has a PR attached | Label `in-review` |
| S3 | PR merged | Close the slice |

A card is **live** when it is not archived and not Completed. A card for key (issue, stage) that exists and is live means "do nothing" (F2.4). Order of writes: **create the card first, then change labels**. A crash between them leaves a card with no label change; the next poll sees the live card and only applies the label swap. A rule that would start a card never does so while a live card holds its key.

**Stage bases.** The loop runs `git fetch origin <ref>` (fixed argv, in the clone) before it asks for a card, and `tabsh new --worktree --base <ref>` cuts the card's worktree from that ref instead of the local default branch. (`NewSession` gains `base`, validated like `create_worktree`'s branch names. Today a worktree card is cut from the local `repo.default_branch` with no fetch, so a slice merged on GitHub would be missing from it, and the spike showed a plan card cannot start from `main`, since the approved spec lives only on its PR branch.)

| Card | Cut from | Pushes to |
|---|---|---|
| spec | `origin/main` | a new docs branch |
| plan | `origin/<the spec PR's branch>` | that same branch (`git push origin HEAD:<branch>`), so spec and plan share one PR |
| track | `origin/<that branch>` | the same branch |
| build | `origin/main` | its own branch |
| verify | `origin/main` | none (it changes no code) |

## Flows

### F1: Start the factory
`developer runs tabsh factory in a clone → sees what it watches, then it polls`

- F1.1: Given the daemon is running, `gh` is signed in, the current folder is a clone of a GitHub repo, and `/shipit` and `/buildit` exist under `~/.claude/skills`, when `tabsh factory` runs, then it prints the repo, the ten label names, the concurrency limit (3, or `TABSH_FACTORY_CONCURRENCY` when it is a whole number above 0) and the poll interval (60 s), and polls until stopped.
- F1.2: Given any of those four is not true, then it prints which failed and exits 1.
- F1.3: Given the repo lacks some of the ten labels, when `tabsh factory labels` runs, then it creates only the missing ones and prints each; `tabsh factory` without them exits 1 naming them.
- F1.4: Given a factory already runs for this repo, a second `tabsh factory` exits 1 naming the first's pid. The lock is `factory.<owner>-<repo>.lock` beside the daemon's token file (`TABSH_DB`'s folder), taken with `flock` on a file opened `O_NOFOLLOW`; the pid is written inside, and a lock whose pid is dead is taken over.
- F1.5: Each `gh` call has a 30 s timeout. A failed or timed-out poll changes nothing, prints one line, and the next wait doubles up to 5 minutes, resetting after a good poll.

### F2: A request becomes a spec
`developer labels an issue request → sees a card write the spec, then awaiting-approval`

- F2.1: Given an open issue labelled `request` whose latest `labeled` event for that label is by a user with write access, then rule R2 runs: the loop runs `git fetch origin main`, starts one worktree card (`tabsh new --worktree --base origin/main`) with `factory_repo`, `factory_issue=<n>`, `factory_stage=spec`, In progress, and swaps the label. Spec, plan, track and verify cards do not wait for a free slot: the limit counts build cards only (F4.1).
- F2.2: The card's prompt contains only the issue number, the phase, shipit's orchestrator sentence (`You were called by an orchestrator: stop at its merge gate, don't merge, don't ask the human.`), a `Labels:` line with the ten names, and the instruction to run `tabsh pr add <url>` for the PR it opens. It never contains the issue's title or body.
- F2.3: Given the spec card is Completed and has a PR attached (through `tabsh pr add`), the loop adds `awaiting-approval` and the `awaiting sha=<head>` comment (R3).
- F2.4: Given a live card holds (issue, stage), when the loop polls or restarts, then it starts no second card.
- F2.5: Given a question the agent cannot settle, shipit ends the run `BLOCKED` (the prompt's `Labels:` line has no question label; question sub-issues are out of scope), the card completes with no PR, and R4 blocks the issue.

### F3: Approval advances the stage
`developer adds approved → sees the next stage start`

- F3.1: Given `spec` + `awaiting-approval` + `approved`, where the latest `labeled` event for `approved` is by a writer and the PR head equals the marker's sha, then R5 runs and the next card's prompt adds the line `The owner approved the spec.`.
- F3.2: Given the same for `plan`, then R6 runs and the card's prompt adds `The owner approved the plan.`; that card tracks the slices as sub-issues carrying the slice marker, labelled `ready` only when unblocked.
- F3.3: Given `approved` was added by a non-writer, then the loop removes it and comments once (marker `untrusted-approval`).
- F3.4: Changes to a draft are made by the developer on the PR, or by closing it and removing the stage label to start over. The loop has no changes-requested flow in v1, and re-adding `request` to an issue that already has a stage label is a conflict (R1), not a restart.
- F3.5: Given the PR's head changed after the `awaiting` marker, an `approved` label does not count: the loop removes it and posts a new marker with the new sha (R8). Approval is of the content the writer saw.
- F3.6: Given the plan's tracking card is live, a `building` issue with zero slices is not moved to `verifying`.

### F3a: Spec and plan are separate stops
`developer reads the spec, approves → sees only the plan start; reads the plan, approves → sees only then the slices start`

- F3a.1: Given a feature whose spec is approved, then no slice card, and no slice issue, exists until the plan has its own `awaiting-approval` and its own `approved`; approving the spec never approves the plan.
- F3a.2: The two gates are two stops in the view (`spec_gate`, `plan_gate`), each with its own PR, its own marker comment and its own PR-head check (F3.5).
- F3a.3: Given `approved` is present while the issue is in `spec` or `plan` without `awaiting-approval`, then it does nothing and the loop removes it (a label added early is not a stored approval).

### F4: Ready slices build in parallel
`developer approves the plan → sees slice cards build, then PRs in review`

- F4.1: Given `ready` slices, when fewer than 3 build cards are live across all repos (a build card in Needs input counts), then each gets one worktree card cut from `origin/main` after a fetch, oldest first, running `/buildit` with the orchestrator sentence, `factory_stage=build`, `factory_issue=<slice number>`. A slice that depends on an unmerged slice waits until it merges; building on unmerged work is out of scope in v1.
- F4.2: Given a `build` card has a PR attached, the slice's label becomes `in-review` (S2).
- F4.3: Given every sub-issue of a `building` issue is closed, at least one exists, and each closed with a merged PR (the slice's card has a merged PR attached, or the slice's `closedByPullRequestsReferences` lists one), then the loop moves the issue to `verifying` and starts the verify card (F4a). It does not close the issue. A slice closed without a merged PR gets `blocked` on the parent and a comment, never a silent close.
- F4.4: A slice with open `Blocked by: #n` issues gets no label and no card; the loop labels it `ready` after they close.

### F4a: One verification pass after the last slice merges
`developer sees all slices merged → sees one card verify the combined result, then a report to accept`

- F4a.1: Given every slice is merged, then one `verify` card (`factory_stage=verify`) starts in a worktree cut from `origin/main` after `git fetch origin main`, so the merged slices are in it. Its prompt names the issue number and the instruction to run the project's required checks (the SDLC doc's Required checks row, here `docs/conventions/verification.md`) including the full end-to-end suite, plus `security-review` when the project's rules say the merged changes need it, and to post one report comment on the issue. It never contains the issue's title or body, and it changes no code.
- F4a.2: Given the card finds a failure on `main` that is not in the project's known-flaky list, then it opens one sub-issue per failure, carrying the slice marker and `ready`; R13 moves the feature back to `building`. A listed flaky test is reported, not retried to green and not skipped. When those slices merge, a new verify card starts for round n+1, where n+1 is one more than the number of `verify-report` markers on the issue.
- F4a.3: Given the report comment exists (R10), then the issue gets `awaiting-approval` and the view shows a ◆ verify stop. Read report opens the report as GitHub's rendered comment (the comment is not a file in a worktree).
- F4a.4: Given `approved` by a writer on an unchanged report comment, then the loop closes the feature issue (R12). A report edited after the marker needs a new approval (as F3.5). The loop never closes the issue on a green report alone.
- F4a.5: Deploying stays outside the factory: for this project merging the release PR deploys everything merged, so the report ends with a line saying whether the release PR is ready for the human to merge, and the factory does not touch it.

### F5: A stuck stage is visible
`a card ends without a result → developer sees blocked, with why`

- F5.1: A card in Needs input is normal (an interactive question to the developer) and never blocks the issue; the view shows it as waiting on you.
- F5.2: Given a stage card is Completed with no PR (R4), or is archived or its shell exited while live, then the issue gets `blocked` and one comment (marker `blocked-<stage>`) linking the card. Nothing new starts for it until a collaborator removes `blocked`; then a new card starts only if no live card holds the key.

### F6: The factory view
`developer opens the Factory page → sees every feature at its stage`

- F6.1: Given a snapshot, when the developer opens the Factory page (`/app/factory/`, F14: the board's Factory link, or the palette), then each open feature issue is one lane of the canvas, its stages as nodes and a rail on the left lists what needs the developer first. The lane carries: title, stage (`request`, `spec`, `spec gate`, `plan`, `plan gate`; the later stages are F6.5 and F6.6; the gates are stops of their own, shown as such), what it waits on (`you` for `awaiting-approval` or a Needs input card, `a card`, `a slice`, `blocked`), and its cards (those whose `factory_issue` is the feature or one of its slices), each opening its card.
- F6.2: A `building` row shows slice counts (`merged / in review / building / ready / waiting / blocked`) and links each PR that matches `https://<host>/<owner>/<repo>/pull/<digits>`.
- F6.3: The view shows `last polled <time>`; with no snapshot it says no factory has run; a snapshot older than 3 intervals is marked stale.
- F6.4: The view starts and stops nothing; its writes are Approve (F8) and New request (F12, from slice 11), whose `gh issue create` may carry attachments: with images, `gh` uploads them with `--attach` in the same call ([request images](2026-12-13-factory-request-images-design.md) F2.1), and no git ref is created or moved. Factory cards do not appear on the ordinary board (F10).
- F6.5: Given a feature that is `building`, its lane shows the slices fanned out, each with its state, and the stage reads `in review` when every open slice is in review.
- F6.6: Given a feature that is `verifying`, its lane shows the verify node, and at the report the ◆ verify gate stop (`verify_gate`).

### F9: Several repos in one view
`developer runs a factory per repo → sees every repo's features in the one Factory view`

- F9.1: Given factories run in several clones (one `tabsh factory` per repo; the lock of F1.4 is per repo), when the developer opens the Factory view, then lanes are grouped under a header per repo, the top bar has a repo filter (All, then each repo), and the "needs you" rail names each item's repo.
- F9.2: Snapshots are keyed by repo (the clone's `origin` `owner/name`; a fork is a different key): `PUT /api/factory/snapshot` replaces only its own repo's, `GET /api/factory` returns all of them. The daemon keeps at most 10 repos and 256 KB per repo; an 11th repo's `PUT` is `409`, which its loop prints once and then keeps polling. Each repo has its own "last polled" and its own stale mark (F6.3), so one stopped factory shows as stale without hiding the others.
- F9.3: The limit of 3 counts **live build cards across all repos**, read from the daemon's card list (`factory_stage=build`), so factories share it. Two loops can read the same count at the same moment, so the total can pass 3 by at most the number of repos for one poll. Spec, plan, track and verify cards are one per feature, human-triggered, and are neither counted nor delayed.
- F9.4: Read, Approve and the card chips act on (repo, issue). An issue number is never used alone.
- F9.5: One factory watching a repo that another already locks exits as F1.4 says; two factories on two repos never block each other.

### F10: Factory sessions stay off the board page
`developer works on the board → sees none of the factory's cards, sounds or counts; opens the Factory page → sees only the factory's`

A card is a **factory card** when `factory_repo` is set. The board page (`/app/`) is the board in any layout (columns, list, Focus), its palette, tabs and notifications; with the CLI's default list, it is manual scope. The Factory page (`/app/factory/`, F14) is factory scope.

- F10.1: Given factory cards exist, when the developer uses the board in any layout, Focus or the card tabs, then no factory card is shown, counted in a column or group header, or reachable by next/previous card keys; manual cards keep their positions.
- F10.2: The Factory view shows only factory cards. A manual card never appears in it.
- F10.3: The palette's Sessions group and search, on the board page, omit factory cards; on the Factory page they list only factory cards.
- F10.4: A factory card's status changes, bells, unread marks and chimes do not notify, sound or badge on the board page, and do not change its tab title or the window title. The one allowed crossing is a count: the board page's Factory link (F14.2) shows `Factory (n)`, n being the gates and cards waiting on the developer, so a gate is not missed. It lists no card.
- F10.5: The scope is a visibility filter, not a security boundary: any token holder can ask for any scope. `GET /api/sessions` answers manual cards by default; `?scope=factory` answers factory cards (with `prs`, status, the `factory_*` fields and cwd) and `?scope=all` both. `/api/board/events` carries a `scope` on every event and a page ignores events of the other scope, including `{"created": card}` (so the exact-shape assertion at `src/sessions/mod.rs:1307` changes). `tabsh list` lists manual cards by default and takes `--factory` or `--all`. Routes that name a card by id (its terminal, status, files, PRs) work for any card, so the Factory view can use them. The loop reads `?scope=factory`.
- F10.6: A factory card never moves the order of manual cards: it is left out of `PUT /api/sessions/order` and of the "end of its new column" move a hook's status change makes.
- F10.7: `tabsh new` sends its caller's card id (`TABSH_SESSION_ID`) as `origin`; when that card is a factory card, the new card is a factory card too, with that card's `factory_repo` and no issue or stage. It shows in the inspector under "other cards", is not counted against the build limit and is not a key for any rule. The caller's id is not authenticated, which is acceptable because it only decides where a card is shown.
- F10.8: The loop removes a factory card's worktree (`git worktree remove`, never `--force`) once its stage's PR is merged or its issue is closed, and never otherwise; a worktree with uncommitted changes is left in place and the loop prints it once. No board lists the card, so its card-menu actions are unreachable. This is not a guard against a by-id call from the CLI.

### F11: Cards run on the chosen agent provider
`developer picks a provider for the factory → sees every card start with that provider's launch and resume commands`

- F11.1: Given `tabsh factory --provider <name>` (or `TABSH_FACTORY_PROVIDER`; default: the first provider in the daemon's settings, Claude Code in the stock list), when the loop starts any card, then it reads `GET /api/settings`, finds that provider case-insensitively, and passes its `command` as `--command` and its `resume` as `--resume`. A card never gets one without the other, so a restart resumes in the same agent that started it. The loop reads the settings at each start, so an edit applies to the next card.
- F11.2: Given the named provider is not in the list, or has an empty `command` or `resume`, then `tabsh factory` refuses to start and names it (exit 1, like F1.2); if it goes missing while the loop runs, the issue gets `blocked` and one comment (marker `blocked-provider`) naming it. The loop never falls back to Claude Code.
- F11.3: Given a provider whose `command` starts with `claude`, the card's prompt is the skill form (`/shipit` or `/buildit`, as in F2.2). Given any other provider, the prompt is the same facts in plain words (the issue number, the phase, the orchestrator sentence, the `Labels:` line, the `tabsh pr add` step) and the instruction to follow `docs/conventions/ai-sdlc.md`, and contains no slash command. Neither form contains issue text.
- F11.4: Given a provider other than Claude Code, then the prompt ends with: when the work is done, run `tabsh status completed --note '<one line>'`, because no hook sets Completed for that agent. An agent that cannot run shell commands never completes; the loop has no timeout in v1, so that card waits for the developer.
- F11.5: F1.1's check for the `/shipit` and `/buildit` skills applies only when the provider is Claude Code; for any other it checks that the command's first word is on `PATH`.
- F11.6: `TABSH_FACTORY_AGENT` (the test seam) still overrides the provider's command and resume, so existing end-to-end tests are unchanged.

### F7: Read the document at a gate
`developer clicks Read spec (or Read plan) on a gate row → sees the document rendered, beside the card that wrote it`

- F7.1: Given a feature at `spec_gate` or `plan_gate` whose document is known, when the developer clicks Read, then that card opens in the drawer with the document as a File tab in its panel, rendered by the file pane's existing Markdown view (`<iframe sandbox="allow-same-origin">`, scripts off), no new renderer.
- F7.2: The document is the one `.md` file the gate's PR adds under a `specs/` (spec gate) or `plans/` (plan gate) folder, found by the loop with `gh pr view <n> --json files` (fixed argv). Zero or several matches: the row shows no Read button and a link to the PR.
- F7.3: Given the card's worktree no longer exists on this machine (card archived, worktree removed), then Read is disabled with "document not on this machine" and the PR link stays.
- F7.4: The gate row also shows the PR link. Read never approves, comments to GitHub or changes a label; approving is a separate button (F8).
- F7.5: Given the document changes after the gate opened (a new commit on the PR), then the pane shows the new text and the row shows "changed since the gate opened: re-read before approving" until the page reloads the document (the page compares the snapshot's `version` with the one it showed when it opened the document).
- F7.6: `Gate.card` is the newest card for that (repo, issue, stage). The pane shows the worktree's file; when the worktree's HEAD is not the PR head, the pane header says "worktree is behind the PR" and the row offers the PR link instead of Read.

### F8: Approve from the view
`developer reads the document, clicks Approve → sees the next stage start`

- F8.1: Given a feature at a gate (`spec_gate`, `plan_gate`, `verify_gate`), when the developer clicks Approve in the card's drawer beside the document (or on the gate row) and confirms ("Approve the <spec|plan|verify report> for #<n>?"), then the daemon adds the label `tabsh:factory:approved` to the issue with `gh issue edit <n> -R <repo> --add-label tabsh:factory:approved` (fixed argv), as the signed-in `gh` user, and the row shows "approved: next stage starts within a minute". The loop then proceeds by its own rules, unchanged: it checks the label's actor and the PR head as for any approval.
- F8.2: The button appears only on a gate row of the current snapshot. `POST /api/factory/approve {repo, issue, version}` is refused before `gh` runs: `404` if `issue` is not in the snapshot, `409` if it is not at a gate or already approved. The request's `repo` must equal the key of a snapshot, and the value handed to `gh` is that snapshot key, never the request's text.
- F8.3: The request carries `version`, the value the page showed (`Gate.version`: the PR head commit for a spec or plan gate, the report comment's id and last edit time for a verify gate). If the snapshot's version differs, the answer is `409 "changed since you opened it: reload"` and nothing is added. The snapshot can be up to one poll old, so the loop's check against live GitHub (R8) is the one that counts.
- F8.4: The daemon adds that one label only. It never removes a label, comments, closes or edits anything else. A `gh` failure is shown with `gh`'s own message (as `tabsh pr add` does).
- F8.5: The route is behind the guard like every other, and also requires a browser `Origin` header. It is refused for a device token (the phone) in v1; there is no setting to turn that on.
- F8.6: Adding the label on GitHub still works and gives the same result.

### F12: Ask the factory for a feature from the view
`developer clicks New request, fills repo, title and description → sees the issue created with the request label, and the factory start it`

- F12.1: Given the daemon holds at least one snapshot, when the developer clicks New request at the top of the Factory sidebar, then the kit's dialog opens with a repo choice (the repos the daemon holds snapshots for, by name; the focused factory (F13.2) is chosen, else the first), a title and a description. Title and description are required: Create stays disabled while either is blank.
- F12.2: When they submit, the daemon runs `gh issue create -R <repo> --title=<title> --body=<description> --label tabsh:factory:request` (fixed argv, never a shell string; the title and the description are each one argument joined to their flag, so neither can be read as a flag), as the signed-in `gh` user. The dialog closes and the sidebar says `Requested #<n> in <repo>: the factory starts it on its next poll`. The loop then takes the issue by R2, as it takes any writer's `request`. A `gh` failure is shown in the dialog with `gh`'s own message, and the form keeps what was typed.
- F12.3: `POST /api/factory/request {repo, title, body}` is refused with `400` before `gh` runs when `repo` is not the key of a snapshot, when the title or the body is blank, when the title is over 256 characters or holds a control character, or when the body is over 16 KB. The value handed to `gh` is the snapshot's key, never the request's text.
- F12.4: The route is behind the guard, requires a browser `Origin` and refuses a device token, with the same check as Approve (F8.5).
- F12.5: The title and description never enter a card prompt: the spec card the loop starts for the new issue gets the prompt of F2.2, the same as for an issue labelled on GitHub.

### F13: The Factory sidebar
`developer opens Factory → sees, on the left, New request, every running factory and what needs them; picks a factory → sees only its features`

- F13.1: Given snapshots, the Factory view's left sidebar holds, top to bottom: New request (F12), a Factories list with one row per repo the daemon holds a snapshot for, by name (the repo, `last polled <time>` with the stale mark of F6.3, and how many of its features wait on you), and the "Needs you first" list (F6.1). The rows take the board card's look: its status glyph, its tokens, its hover and focus states; no borders between the regions.
- F13.2: When the developer clicks a Factories row, then that factory is focused: the canvas shows only its group (the repo filter of F9.1 selects it) and the row reads as pressed. Clicking the pressed row again shows all.
- F13.3: Given a focused factory, "Needs you first" lists only that factory's features; clicking an item brings its lane into view. With none focused it lists every repo's.
- F13.4: Given no snapshot, the Factories list says to run `tabsh factory` in a clone to start one, New request is disabled, and a line under it says it needs a running factory.
- F13.5: Given a window under 800 px wide, the sidebar folds away behind a Sidebar toggle in the view's header; the toggle shows and hides it. At 800 px and wider the sidebar is always shown and the toggle is not.
- F13.6: Nothing in the sidebar or the form starts or moves a card or puts one on the manual board (F6.4, F10.1): New request writes one issue on GitHub, and the loop decides the rest.

### F14: The Factory is a page of its own
`developer clicks Factory in the board's header → sees the Factory page at /app/factory/; clicks Board → back on the board`

The Factory was a mode of the board page (a toggle switched the page's list between manual and factory cards). It is now its own page, so there is one way in and the board page never holds a factory card.

- F14.1: Given the daemon is running, when the developer loads `/app/factory/` with the pairing link's token (or a token the browser already holds for that daemon), then the daemon serves the Factory page: a second embedded page with its own HTML, sharing the board page's bundle, behind the same guard, CSP, `no-referrer` header and token flow as `/app/`. `/app/factory` redirects to `/app/factory/`. Without a token it shows the board's pairing gate. The installed app's offline copy keeps each page's own shell.
- F14.2: The board page's header has a `Factory` link to `/app/factory/` (with F10.4's count), and the Factory page's header a `Board` link to `/app/`, each opening in the same tab. Neither link carries the token, except that a page which keeps it in its address (another device) keeps it in the link's fragment; a `?daemon=` override is kept.
- F14.3: The board page has no Factory mode: no toggle, and it never lists, shows or counts a factory card (it asks `GET /api/sessions` for manual cards only and ignores factory events). The Factory page lists only factory cards (`?scope=factory`) and ignores manual events.
- F14.4: On the board page the palette has an `Open Factory` row that goes to `/app/factory/`; on the Factory page a `Back to the board` row that goes to `/app/`.
- F14.5: The Factory page keeps everything the view had (the sidebar with New request and the factories list, lanes, gates with Read and Approve, slices, the countdown, cards opening in the drawer with their terminal and file pane), from the same code, and a hard reload keeps the developer on it.

## Approach

**Chosen.** Four parts in the one binary.

1. **Cards know their feature.** `sessions` gets `factory_repo TEXT` (`owner/name`), `factory_issue INTEGER` and `factory_stage TEXT` (`spec|plan|track|build|verify`). An issue number alone is ambiguous across repos, so a card is matched to its feature by (`factory_repo`, `factory_issue`), added by the `pragma_table_info` migration style used before; both in `SessionInfo`, `NewSession`, `tabsh list --json`. `tabsh new` gains `--worktree`, `--factory-repo <owner/name>`, `--factory-issue <n>`, `--factory-stage <s>`. Hooks, archiving, the board are untouched.
2. **The loop, `tabsh factory`.** A long-running subcommand next to `status/new/list/pr`, its own process, applying the rule tables above. It runs `gh` itself (fixed argv, never a shell string; `gh_path()` becomes callable from `cli/`) and starts agents only through `POST /api/sessions` plus the status move `tabsh new` already makes. It decides nothing about what to build.
3. **A page of its own.** The Factory is a second page of the web app, `/app/factory/` (F14), reached from the board page's header link and the palette, with its own layout: a rail of what needs you, a canvas with one lane per feature (its stages as nodes, its slices fanned out), and an inspector for the selected node (the document, the card's terminal, changes, timeline, Approve). It is not a board layout and shares none of the board's rows or columns. It reuses tabsh's mechanisms underneath: the daemon and its guard, cards and worktrees, the card drawer and terminal, the file pane's Markdown view, the palette. Its code is the `web/src/app/factory/` folder and may import `sessions`, `panel`, `files` and `palette` helpers, as `board` does; `docs/architecture.md`'s import order gets that line. Mockup: `2026-12-12-factory-mockup-v2.html`.
4. **A snapshot for the view.** After each poll the loop `PUT`s the snapshot to `/api/factory/snapshot` (behind the guard, in `AppState`, in memory); `GET /api/factory` returns it. The daemon runs no `gh` for it.

```rust
// (NEW) sessions columns, also in SessionInfo and NewSession
factory_repo: Option<String>,         // "owner/name"
factory_issue: Option<i64>,
factory_stage: Option<String>,        // "spec" | "plan" | "track" | "build" | "verify"

// (NEW) PUT /api/factory/snapshot, GET /api/factory   (src/factory/)
struct Snapshot { repo: String,          // key; one per factory polled_at: i64, interval_s: u32, features: Vec<Feature> }
struct Feature  { issue: i64, title: String,
                  stage: String,       // request|spec|spec_gate|plan|plan_gate|building|in_review|verifying|verify_gate
                  waiting_on: String,  // you|card|slice|blocked
                  gate: Option<Gate>,  // set at spec_gate, plan_gate and verify_gate
                  slices: Vec<Slice> }
struct Gate     { pr: Option<String>,  // validated PR URL; none at the verify gate
                  version: String,     // spec/plan gate: PR head commit; verify gate: report comment id + edit time (F8.3)
                  doc_path: Option<String>,  // repo-relative, from the PR's files (F7.2)
                  card: Option<String> }     // the card whose worktree holds it
struct Slice    { issue: i64,
                  state: String,       // waiting|ready|building|in_review|blocked|merged
                  pr: Option<String> }
```

**Limits on the snapshot.** At most 200 features, 50 slices each, 256 KB body, titles cut at 200 characters, PR strings accepted only if they match the PR URL shape above (the same rule `tabsh pr add` applies), else dropped. The view renders every field as text; only a matching PR URL becomes a link.

**Trust.** The architecture's threat model holds: the guard is a boundary against browsers and remote peers, not between local processes, so any holder of the token (including an agent in a card) can write a snapshot or create a card; the limits above bound the damage, and nothing here claims more. For the loop's own decisions:
- "Added by" means the latest `labeled` event for that label in `gh api repos/<repo>/issues/<n>/events`; permission means `gh api repos/<repo>/collaborators/<login>/permission` is `write` or `admin`. A label whose event is missing or whose actor cannot be checked does not count.
- Approval is bound to the PR head (F3.5), so editing the draft after the human looked invalidates it.
- Issue titles and bodies never enter a prompt (F2.2). Residual risk, stated plainly: the plan card reads the issue body and writes the slice issues, and `/buildit` later reads those. A prompt-injected plan could write malicious slices; the control is the human reading the plan PR before approving it, and the loop builds only slices created by its own `gh` login with the slice marker.
- Comment markers (`<!-- tabsh-factory:<kind> -->`) make every comment once-only without stored state.
- The Approve route (F8) is the daemon's first `gh` write on the owner's behalf. Bounds: one label; an issue in the snapshot at a gate; `repo` matching `^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$` and equal to a snapshot key; fixed argv with `--` before positional values; a browser `Origin` required on this route (a bearer-only call is refused); the version compared with the snapshot (up to one poll old, so first-line only) and then by the loop against live GitHub, which is the check that counts (R8). **Honest limit:** this is a single-user model. An agent running as the owner with shell access can already run `gh issue edit --add-label tabsh:factory:approved` or forge a snapshot, and the loop cannot tell it from the owner. Approval protects what the next stage runs (tokens, a draft PR), not what reaches `main`: nothing merges without the owner. Factory cards therefore start with best-effort deny rules for label writes of `approved`; they cannot deny `gh issue edit` outright, since the tracking card legitimately labels slices. Process spawning, new routes and `gh` writes mean the `security-review` skill runs on the implementation ([REVIEW.md](../../../REVIEW.md) item 5).
- New request (F12) is the daemon's second `gh` write. Bounds: one `gh issue create` with the one `request` label, in a repo that is a snapshot key; the same device and `Origin` check as Approve (it stops other web pages and the phone; a local process holding the token is trusted already); the title one argv entry joined to its flag (`--title=…`), so a value starting with `-` is never a flag, and without images the body too (`--body=…`); with images ([request images](2026-12-13-factory-request-images-design.md)), the body is `--body-file=./body.md` plus one `--attach=./<k>-<name>` per image, all relative to a staging folder that holds only files the daemon wrote, and that call is stopped after 120 s; the title at most 256 characters with no control, line-separator or bidi character, the body at most 16 KB; the same repo and title twice at once is refused (409), and `gh` is stopped after 30 s. The loop still requires the `request` label's actor to be a writer (R2): the daemon writes as the signed-in `gh` user, so it adds no reach that user lacks. The text goes to GitHub only; no prompt carries it (F2.2, F12.5).

**Existing tests.** Tests that assert `SessionInfo` fields or `tabsh list --json` output change to include the new keys (null for ordinary cards). The `created` event gains a `scope` field, so the exact-shape assertion at `src/sessions/mod.rs:1307` changes. Because factory cards exist only when the factory flags are used, no other existing test sees one, and the default listings keep their current results; new tests cover F10 for each surface (board layouts, Focus, palette, tabs, chimes, events, `tabsh list`, the phone). The `cli/` and `sessions/` rows of `docs/architecture.md` change.

**Rejected.**
- *Loop inside the daemon:* a stuck `gh` call or a bug would take every shell with it.
- *Derive stage from card names and `docs/`:* breaks on rename; two columns are exact, as `parent` was.
- *Reuse `shipit-factory` as is:* separate install and UI, and headless runs nobody can steer. Its label model and orchestrator protocol are reused; its code is not.
- *Linear, webhooks:* need an API key and a public endpoint; the signed-in `gh` needs neither.
- *A state file for the loop:* labels, cards and PRs already hold the state; a file could disagree with them.

## Out of scope

- A feature that spans two repos, and a shared config file. Several repos are in scope only as several single-repo factories seen in one view (F9).
- Request changes and Retry buttons in the view (Approve is in scope: F8). Adding the label on GitHub keeps working.
- Sending the file pane's selection Comments to GitHub or to the agent (the pane offers Comment today; wiring it to the gate is a later slice).
- `changes-requested`, `Revise:` rounds, question sub-issues, release (the release PR) and retro stages. The per-feature verification pass is in scope (F4a).
- Merging, tagging, deploying. The loop **does** edit labels, post comments and close issues whose PRs merged.
- LLM triage, Linear, webhooks, a per-card timeout.
- A provider per role (spec, build, review) and chat-mode (ACP) providers: v1 runs every card on one terminal provider (F11).
- Running next to `shipit-factory` on the same repo: the label names differ, but both would act on the same issues. Run one per repo.

## Open questions

All answered 2026-12-12, as recommended:

1. **Slice order:** slice 1 the walking skeleton, slice 2 approval to plan to slices building, slice 3 merge, verify, the full view and stale handling. Accepted as an outline; the plan (`../plans/2026-12-12-factory.md`) refines it into ten slices, and approving that plan approves the new order.
2. **Label spelling** `tabsh:factory:<role>` and a fixed 60-second poll in v1. Accepted.
3. **Residual risk of self-approval:** accepted for v1, with the best-effort deny rules (F8, Trust).

Not decided, so not in v1: a `tabsh factory request` helper command (the view's New request, F12, is the one way in besides GitHub), and time-in-stage on the view.

## Release notes

`tabsh factory` watches a GitHub repo for issues labelled as feature requests and runs each stage of the work (spec, plan and build) as a tabsh card in its own worktree. A new Factory page (`/app/factory/`, linked from the board's header) shows every feature and what it is waiting on, with a sidebar of the running factories and a New request button that files the request issue for you. You approve each gate in tabsh, beside the document, or on GitHub; nothing merges by itself.
