# SDLC

How a feature goes from idea to release when agents do the work, This doc holds **this project's rules**. 🧑 marks a gate, where the agent stops for a human.

## Project rules

| Rule | Here |
|---|---|
| Tracker | GitHub Issues in `Blaise1030/tabsh`, through `gh` as account `Blaise1030` ([CLAUDE.md](../../CLAUDE.md)) |
| Labels | ready: `ready` · blocked: `blocked` · lanes: none |
| Specs | `docs/superpowers/specs/YYYY-MM-DD-<slug>-design.md` |
| Plans | `docs/superpowers/plans/YYYY-MM-DD-<slug>.md` |
| Demos | `docs/superpowers/demos/YYYY-MM-DD-<slug>.<ext>`, a `.webm` and a `.gif`; the GIF and before/after screenshots are embedded in the PR body ([git.md](git.md)) |
| Retros and trial log | `docs/superpowers/retros/YYYY-MM-DD-<slug>.md`, [`docs/superpowers/retros/trial-log.md`](../superpowers/retros/trial-log.md) |
| Integration: branch names, base, building on unmerged work, PR target | [branching.md](branching.md) |
| Commit and PR format, tracker linking, how a PR requests review | [git.md](git.md), [PR template](../../.github/pull_request_template.md) |
| Required checks and known-flaky tests | [verification.md](verification.md) |
| Tests and end-to-end location | [testing.md](testing.md) |
| Area conventions | [docs/architecture.md](../architecture.md) |
| Owners and shared seams | not set (owner's choice: one maintainer) |
| Code review | [REVIEW.md](../../REVIEW.md) |
| Security | [SECURITY.md](../../SECURITY.md) and the security invariants in [docs/architecture.md](../architecture.md); the `security-review` skill runs on any change to `src/web/`, auth or the token, the CSP (`APP_CSP`, `web/public/_headers`), file access, process spawning, or code that deletes or overwrites user data ([REVIEW.md](../../REVIEW.md) item 5) |
| Release checklist | [CONTRIBUTING.md § Commits and releases](../../CONTRIBUTING.md#commits-and-releases), including [§ Release docs and announcements](../../CONTRIBUTING.md#release-docs-and-announcements) |
| Deployment: how changes reach production, and in what order | See Deployment below |

A rule marked `not set` was skipped at init. A phase that needs it asks the human.

## Deployment

Merging a PR into `main` deploys nothing by itself; it updates the release PR (`release/next`). Merging the release PR builds the binaries, publishes the GitHub release, updates the Homebrew tap and deploys the site, all from `.github/workflows/release.yml`. There are no manual deploy steps: no migrations, config or flags to apply by hand. Before the release PR merges, run the release checklist, including the docs and announcements review, whose page edits merge to `main` first. Don't tag or edit a release by hand.

## How work is sliced

These hold for any work bigger than one PR, whether or not a planning skill is loaded.

- No code before the spec is approved 🧑.
- Slice by user-visible flow, never by layer. No "foundation", "types", "contract", "integration" or "e2e-only" slices.
- Slice 1 is the walking skeleton: the thinnest end-to-end version of the main flow.
- Each slice ships with the test that proves its flow end to end.
- Dependencies are slice ids, listed only when a flow really needs the other slice. Independent slices run in parallel, **at most 2 at once** on one machine, until e2e runs in CI on PRs (#501): with 3 or more, the load average reached 50–390 and `chat::routes` tests and timing specs failed at random (trial log, 2026-12-13, #475).
- A criterion that **restores**, **resumes**, or **reopens** must name **what** comes back (git worktree, agent transcript/`resume_input`, scrollback, UI, …). Anything not named belongs in Out of scope or a later slice — never leave "restore" ambiguous.
- A requirement that changes existing behaviour names the tests that assert the old behaviour, and says whether they change. Two requirements must not contradict each other (search the spec for the same surface).
- Before closing the parent, the approved spec and plan files must be on `main` (merge the docs PR if it's still open).
