# Retro: Worktree cards (v1.11.0)

- Date: 2026-12-06
- Spec: `docs/superpowers/specs/2026-12-06-worktree-cards-design.md` · Plan: `docs/superpowers/plans/2026-12-06-worktree-cards.md` · Issues: #213 (#214–#217) · PRs: #227, #230, #233, #234 · Docs PR: #218 (still draft) · Release: #228 (open)

## Numbers

| Phase | Runs | Human interventions | Review passes | Notes |
|---|---|---|---|---|
| Spec | 1 | yes (open questions) | — | Spec/plan shipped as draft docs PR #218 and were never merged to `main` |
| Plan | 1 | — | — | Four slices; F3.3 = git worktree restore only |
| Build/Review | 4 | several (CI, goldfish, demos) | per-slice | All slice issues closed; feature dogfood after release PR exposed gaps |
| Release | 1 | demo recording + local daemon | — | #228 open; local dogfood against release/next |

## What went wrong

| # | Phase | What happened | Root cause |
|---|---|---|---|
| 1 | Plan | After archive/restore, users expected the *agent session* to resume; `resume_input` stayed empty and cards looked “not restored” | Spec/plan F3.3 only required recreating the git worktree before shell/chat start. Agent resume via hooks/`session_id` was out of scope and never an acceptance criterion |
| 2 | Build | Worktree toggle stayed disabled for folders shown as `~/…` | New card queried `/api/git/repo` with the tildified chip text; daemon/`git` do not expand `~` |
| 3 | Dogfood | Terminals rendered monochrome under a daemon started from an agent/CI shell | PTY inherited `NO_COLOR`/`CI` and never set `COLORTERM` |
| 4 | Dogfood | Card menu showed a useless horizontal scrollbar; palette right-edge values shifted | `overflow-y: auto` implies `overflow-x: auto`; palette list used `.no-scrollbar` but the utility was never defined |
| 5 | Dogfood | Local `TABSH_DB=…` daemons broke hook auth (`tabsh status`) | Shells got `TABSH_URL`/`TABSH_SESSION_ID` but not `TABSH_DB` |
| 6 | Dogfood | Resume still failed after path fixes until hooks were pointed at `tabs-browser` | Host agent config used a broken `tabsh-browser` binary path — outside the feature’s tests |
| 7 | Process | Spec/plan live only on draft #218; trial log had no worktree lines until retro | Docs PR never required to land before slices; dogfood pain wasn’t appended to the trial log as it happened |
| 8 | Release | Embedded CSS/JS fixes needed `npm run build` + daemon restart before the local URL showed them | Easy to forget when iterating on `web/src` against an already-running binary |

## Proposed fixes

| # | Fix | File | Approved? |
|---|---|---|---|
| 1 | In plan/spec templates: when a flow says “restore”, force an explicit line for *what* is restored (git tree vs agent transcript vs both), and put agent-resume in “Not in this slice” or its own criterion | `shipkit` `templates/plan.md` / `templates/spec.md` (and a one-line note in `docs/conventions/ai-sdlc.md` How work is sliced) | yes |
| 2 | Keep the tilde expand + `folder.value()` query fix; add a regression that a tildified New-card path enables Worktree (unit already covers `expand_repo_path`) | land with the feedback PR against `main` | yes |
| 3 | Keep PTY `COLORTERM` + strip `NO_COLOR`/`CI` + pass `TABSH_DB` | same feedback PR | yes |
| 4 | Keep `.no-scrollbar` + `overflow-x: hidden` on tall menus; require a rebuild of the embedded app in the same commit | same feedback PR · remind in `docs/conventions/verification.md` if missing | yes |
| 5 | Before `/shipkit release` (or when closing the parent): require the docs PR that holds the approved spec/plan to be merged (or the files on `main`) | `shipkit` `release.md` or project `docs/conventions/ai-sdlc.md` | yes |
| 6 | After each dogfood stumble that needed a human, append a trial-log line the same turn (don’t wait for retro) | `shipkit` Always / trial-log habit · already stated; reinforce in `retro.md` Gather | yes |

## Keep doing

- Slice by user-visible flow with e2e on the happy path (create → Create PR → cleanup).
- Record demos into the release PR body.
- Isolate local dogfood with `TABSH_DB` under `/tmp` so a bad daemon doesn’t trash `~/.tabsh`.
