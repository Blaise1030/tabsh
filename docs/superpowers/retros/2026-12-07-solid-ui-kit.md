# Retro: Solid UI as the sole component kit (v1.11.0)

- Date: 2026-12-07
- Spec: `docs/superpowers/specs/2026-12-06-solid-ui-kit-design.md` · Plan: `docs/superpowers/plans/2026-12-06-solid-ui-kit.md` · Issues: #219 (#220–#225) · PRs: #226, #229, #235, #236, #237, #239, #241, #242, #244 · Release: #228 (v1.11.0, with #258)

## Numbers

| Phase | Runs | Human interventions | Review passes | Notes |
|---|---|---|---|---|
| Spec | 1 | 1 (approval) | 1 | Spec and plan merged first (#226), unlike worktree cards |
| Plan | 2 | 2 (approval; adding Collapsible and Item to slice 6, #237) | 1 | Six slices, mostly stacked |
| Build/Review | 6 slices, plus fix #241 | 5 (1 spec conflict, 4 conflict resolutions) | 1–3 per slice | 9–13 commits per slice PR; every slice was rebased at least once |
| Release | 1 | 2 (the release gate; fix #246 first) | 1 security, 1 on #258 | Medium data-loss bug from the earlier feature found and fixed before release |

## What went wrong

| # | Phase | What happened | Root cause |
|---|---|---|---|
| 1 | Build/Review | Every slice lost time on unrelated e2e failures (`tabs.spec.ts:151`, the explorer specs, `navigation.spec.ts:170`, `tab-groups:178`, `worktree:310/387`, `inactive-terminal-pause:36`, `board:289`). #221 needed four rebuilds to clear itself | verification.md says "Known-flaky tests: none recorded", so every agent re-proved the same flakes from scratch |
| 2 | Build/Review | `trial-log.md` conflicted on almost every rebase between parallel slices, and a human asked for each conflict to be resolved | Every slice appends to the same last line of one file, with no merge strategy |
| 3 | Build | Solid 2 and Tailwind pitfalls were each found the hard way: microtask writes broke read-after-write (fixed with `syncSignal`); `onCleanup` inside a `ref` callback halted the board; `toHaveClass(/x/)` matched Tailwind variants; `data-[status=…]` in a JS string; computed styles read mid-transition | Nothing in the conventions records how this codebase uses Solid 2 and Tailwind, so each slice's agent started cold |
| 4 | Build | #222 stopped for a human: F4.1 said every dialog closes on Esc, but F4.3 and `welcome.spec.ts` say Welcome stays open | The spec changed existing behaviour without checking the tests that assert it |
| 5 | Release | #246 (an unpushed branch deleted by merge cleanup) shipped in the worktree-cards slices and was caught only by the release security review. Its fix review found a second path | Slice reviews check the diff, not "is the deleted thing the right one". Destructive git operations didn't trigger `security-review` |
| 6 | Release | First load grew from 157 KiB to 301 KiB with no decision on it | The spec had no size budget and CI doesn't measure it |
| 7 | Build/Review | The human had to ask where the visual proof of a UI change was | PR bodies linked to demos instead of showing them. #245 (open) fixes this |
| 8 | Dogfood | A relative `TABSH_DB` put a dev card's worktree inside another repo, and the board failed to connect | Bug: `worktrees_dir` doesn't make the path absolute |
| 9 | Release | Rust tests left empty files in `uploads/`, and three got committed | Bug: some test writes uploads relative to the cwd |

## Proposed fixes

| # | Fix | File | Approved? |
|---|---|---|---|
| 1 | Replace "none recorded" with a known-flaky table: spec, symptom, issue. A slice may ignore a listed failure that also fails on `main`. File one issue per flaky spec (#247 exists) | `docs/conventions/verification.md` | Yes: table added; issues #263–#268 filed (#247 existed) |
| 2 | `docs/superpowers/retros/trial-log.md merge=union`, so parallel appends merge without conflicts | `.gitattributes` | Yes: added |
| 3 | A "Solid 2 and Tailwind" section with the five pitfalls from row 3 and their fixes | `docs/conventions/testing.md` (or a new `docs/conventions/web.md`) | Yes: added to testing.md |
| 4 | Spec rule: a requirement that changes existing behaviour names the tests that assert the old behaviour, and says whether they change | `docs/conventions/ai-sdlc.md` | Yes: added |
| 5 | Review rule: code that deletes or overwrites user data (`git branch -D`, worktree remove, file deletion) also gets `security-review`, and needs a test where the target is the wrong object | `REVIEW.md` | Yes: REVIEW.md item 5, and the security row in ai-sdlc.md |
| 6 | Decide: set a first-load budget (for example 320 KiB) checked in CI, or open a follow-up to trim the bundle | a CI job, or a new issue | Yes: trim, #271 (no CI budget for now) |
| 7 | Merge #245 | PR #245 | Yes: the owner merges #245 |
| 8 | File bugs: relative `TABSH_DB` worktree path; `uploads/` written by tests into the checkout | new issues | Yes: #269, #270 |

## Keep doing

- Merge the spec and plan before the slices (the worktree-cards retro's fix #7 worked).
- Fresh-eyes review on every fix: it found the second data-loss path in #258.
- The release security review: it caught a bug that per-slice reviews missed.
- Dev-build e2e that fail on Solid warnings: they caught the `onCleanup` halt before users saw it.
