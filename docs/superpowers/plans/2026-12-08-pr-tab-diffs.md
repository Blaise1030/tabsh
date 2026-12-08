# The Pull request tab shows each changed file's diff: slice plan

- Status: draft
- Spec: [docs/superpowers/specs/2026-12-08-pr-tab-diffs-design.md](../specs/2026-12-08-pr-tab-diffs-design.md) (approved 2026-12-08)
- Parent: none yet (filed on approval)

```mermaid
graph LR
  S1[S1 Read a modified file's diff] --> S2[S2 See every kind of change]
  S1 --> S3[S3 Read code in the app's colours]
  S2 --> S4[S4 Big and binary files are named]
```

All four slices ship on `feat/panel-toggle-ui-polish` (PR #304), as the spec's open question 4 decided, in the order S1, S2, S3, S4: one commit group each (S1 as two commits, the daemon's then the web's). S2 and S3 don't depend on each other in logic, but both edit `diffs.tsx` and rebuild `src/app-assets/`, so they are built one after the other. A slice can be reverted by reverting its commits and rebuilding `src/app.html` and `src/app-assets/` (their hashed names change with every slice).

**Shared build rule (S1 to S4).** A section is `{ header from the file list, body from the patch if the daemon sent one }`. The header is drawn for every file in `files`, whatever the patch holds, so a file the patch lacks (an untracked file before S2, a skipped one) still shows its name and status. The daemon applies one path-ordered budget (`PATCH_BUDGET`) to everything it puts in `patch`; each slice below says what it adds to that accounting. A body is mounted when its section nears the viewport, so a long list does not create hundreds of diff elements at once.

## Slice 1: Read a modified file's diff (walking skeleton)

- Tracker: filed on approval
- Depends on: none
- Flow: user selects the Pull request tab on a card whose branch changed tracked files → sees each as a diff (removed and added lines) under a header whose name opens the file
- **Step 0, a go/no-go spike (its own first commit):** add `@pierre/diffs` to `web/package.json`, add the aliases and stubs, render one hard-coded patch from `diffs.tsx` behind the Pull request tab, and check three things in this repo: the build adds at most 40 files and 2 MB to `src/app-assets/`; the diff renders under `APP_CSP` with no console error and no worker; the aliased catalogs resolve (no `resolveLanguage` or theme error). **If any fails, stop and take the spec back to its gate** (the fallbacks are `@pierre/trees` with git status marks, or a minimal unified-diff renderer of our own); nothing later in this plan is built on a failed spike.
- Acceptance criteria:
  - F1.1: Given a worktree card whose branch edited `f.txt` (committed or not), when its Pull request tab is selected, then `f.txt` has a section with a removed line (`data-line-type="change-deletion"`) holding the old text and an added line (`change-addition`) holding the new text.
  - F1.3: Given edits made after the first load, when Refresh is pressed, then the sections show the new state; an answer for another card, or an older request, is not shown (as today).
  - F1.4: The header still reads "Changed files since `<base>`", a card with no changes says "No changes yet", and a card with no branch says "No worktree" (as today).
  - F2.1: Given a changed file that exists in the worktree, when its name is clicked, then a File tab for it is selected and the Pull request tab is still open.
  - F2.2: Given a deleted file, then its name is not a control.
  - F4.3: `src/app-assets/` stays at or under 100 files and 4 MB, checked by a unit test that reads the directory (today 65 files, 2.4 MB; the diff view adds about 19 files and 1.3 MB).
  - F4.4: Loading the app and opening any tab but the Pull request tab requests none of the diff view's chunks, and the daemon's lazy-load test (`LAZY` in `src/web/pages.rs`) holds a marker of the diff view's code so the entry script can't import it statically.
  - F4.5: The diff view renders under the existing `APP_CSP`, unchanged, with no worker pool; the e2e fails the test on any `console` error or `securitypolicyviolation` event.
  - F4.6: `npm run build` on a clean checkout leaves `src/app.html` and `src/app-assets/` as committed (the existing release check), so the aliases use project-relative paths and chunk names do not depend on the machine.
  - F5.1: The request names only the card's id. Paths come from git's own output; the browser sends none.
  - F5.2: Given a repo whose config sets `diff.external` and a `textconv` driver that would write a marker file, when the changes are requested, then neither runs (no marker file). Git is run with `--no-ext-diff --no-textconv -c core.fsmonitor=false`. (Clean and smudge filters named by `.gitattributes` are not disabled: the same exposure `changed_files` has today.)
  - F5.3: The errors are `/changes`' today: 404 for an unknown card, 400 for a card with no branch or not a worktree card, 400 with git's message when the worktree or the fork point is gone.
  - F5.5: The daemon never holds more than the 2 MB budget plus one read of git's output: git's stdout is read through a cap and git is stopped when it is passed. Given a 3 MB changed tracked file, the answer is under 2.1 MB and returns without waiting for git to finish.
- End-to-end test: `web/e2e/worktree.spec.ts`, the reworked "F6.3, F6.4" test, with a console and `securitypolicyviolation` listener installed with `addInitScript` before the page loads (any console error or violation in this test fails it): make a worktree card with an edited, a deleted and an added tracked file → select the Pull request tab → the edited file's section has a deletion line and an addition line with the old and new text → click its name, a File tab is selected and the Pull request tab is still there → the deleted file's name has no button. Plus a second test: load the app, open the Explorer and a terminal, assert no request matching `/_astro/diffs\.[\w-]+\.js` (the diff view's entry module is `panel/diffs.tsx`, so its chunk is `diffs.<hash>.js`, as `palette.*` and `pane.*` are); then open the Pull request tab and assert one is requested.
  Existing tests adapted in this slice, because they write **untracked** files and S1 gives those a header but no body: "F6.6" (`first.txt` and the rest: it now asserts the header via the new `changeHeader` helper, and its request counts stay) and "F6.5" (507 untracked files: it asserts 500 headers and the "7 more files not shown" line, not bodies).
- Unit tests (one per criterion):
  - F1.1: the e2e above. F1.3: the existing e2e "F6.6", adapted (its `/changes` request counts stay). F1.4: the two "F6.7" e2e tests (the first holds the "No changes yet" and missing-worktree checks, the second "No worktree"), adapted to the new helpers.
  - F2.1, F2.2: the e2e above.
  - F4.3: `web/src/app/ui/assets-size.test.ts` (counts files and bytes under `src/app-assets/`).
  - F4.4: `src/web/pages.rs`, the `LAZY` test gains a diff-view marker; the second e2e above.
  - F4.5: the console and CSP listener in the first e2e.
  - F4.6: `web/src/vendor/aliases.test.ts` (the alias map lives in a plain module, `web/src/vendor/aliases.mjs`, that `astro.config.mjs` imports, so the test can load it under `node --test` without Astro: every target is project-relative and exists); the existing CI "Check the daemon's copy of the app page" step.
  - F5.1: `src/git/mod.rs`, a test that `/changes?path=../x&patch=0` answers as `/changes` does (nothing from the query is used).
  - F5.2: `src/git/ops.rs`, a test with `diff.external`, a `textconv` driver and `core.fsmonitor` each set to write a marker file; no marker appears. Every git call in `changed_files` (the existing `merge-base`, `diff --name-status` and `ls-files` too) gets `-c core.fsmonitor=false`, so the test can cover it.
  - F5.3: `src/git/mod.rs`, the existing `/changes` error tests, extended to the new answer.
  - F5.5: `src/git/ops.rs`, two tests. The capped reader against a child that never stops (`yes`): it returns after the cap and the child is dead. And 30 tracked files edited by about 100 KB each (3 MB in all, none over the 256 KB per-file limit S2 adds): the answer is under 2.1 MB; a section cut by the cap is dropped and its file, and every later one, shows its header only (S4 gives them their reason).
- Touches: `src/git/ops.rs`, `src/git/mod.rs`, `src/web/pages.rs`, `web/package.json` (the dependency), `web/astro.config.mjs`, `web/src/vendor/` (`aliases.mjs` and the stubs, with a one-entry plain-text language catalog), `web/src/app/panel/pr.tsx`, `web/src/app/panel/diffs.tsx`, `web/src/app/panel/model.ts`, `web/src/demo/daemon.ts`, `web/e2e/worktree.spec.ts`, `docs/architecture.md`, `src/app.html` and `src/app-assets/`
- Builds: `Changes.patch` and `Changes.skipped` (the field exists, empty until S2), `PATCH_BUDGET`, the capped, split `git diff` read (git's stdout read through the cap, git stopped past it), `ChangesDiff` with its own header and lazily mounted bodies, the `changeHeader` e2e helper, the build aliases and stubs
- Owner: not set (one maintainer)  ·  Shared seams: `web/e2e/worktree.spec.ts` and `docs/architecture.md` (every slice edits them), `src/git/ops.rs`
- Not in this slice: bodies for untracked files and the per-file 256 KB limit (S2); the real language catalog and colours (S3); binary files, reasons for dropped sections and the exact path-ordered budget (S4). Until S3 the diff is uncoloured but readable, using a one-colour theme from the app's variables
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 2: See every kind of change

- Tracker: filed on approval
- Depends on: S1
- Flow: user selects the Pull request tab on a card with added, renamed and untracked files → sees each as a section, in path order, and a file git can't read as text is named with a reason
- Acceptance criteria:
  - F1.2: Given an added file, a deleted file, a renamed file and an untracked file, then each has a section: the added and the untracked file show only added lines, the deleted file only removed lines, and the renamed file's header shows "from `<old path>`" (a rename with no edits has that header and no lines).
  - F1.5: Sections are in path order and are exactly the files of the 500-file list; "N more files not shown" still reports the rest.
  - F3.4: Given an untracked symlink, FIFO, socket, device or nested repository, then its section shows "Not a regular file" and no lines.
  - F5.4: An untracked file is read only when `symlink_metadata` says it is a regular file and its size is within 256 KB, checked before any read.
- End-to-end test: `web/e2e/worktree.spec.ts`, "F6.3, F6.4" extended: add a committed new file, rename a file without editing it, leave an untracked file and an untracked symlink → select the tab → the new and the untracked file have only addition lines, the rename's header says "from `<old>`" with no lines, the symlink says "Not a regular file", all in path order. And "F6.5" (more than 500 files): 500 headers and the "not shown" line (headers only: bodies mount lazily).
- Unit tests (one per criterion):
  - F1.2: `src/git/ops.rs`, `changed_files` builds an added, a deleted, a renamed-unedited and an untracked section (the daemon's side); the e2e above (the web's).
  - F1.5: `src/git/ops.rs`, with 502 changed files the sections are the first 500 in path order and `truncated` is 2; the e2e "F6.5" (headers only, as in S1).
  - F3.4: `src/git/ops.rs`, a pure `classify(&Metadata) -> Option<SkipReason>` tested on real metadata: an untracked symlink to a file outside the worktree (`symlink_metadata`), a FIFO (made with `mkfifo`), a directory (a nested repository is listed by `ls-files --others` as `dir/`, with a trailing slash) each give `Some(NotAFile)`; and the section writer's FIFO case runs under a timeout thread so a regression fails instead of hanging.
  - F5.4: `src/git/ops.rs`, `classify` on a sparse 300 KB file (`set_len`, so it is quick) gives `Some(TooLarge)`, and a regular small file gives `None`; the section writer calls `classify` before any open, so a skipped file is never opened (a code path, not a permission trick: no `chmod` or root dependence).
  - `skippedNote` (not a spec criterion; it is the label F3.4 shows): `web/src/app/panel/model.test.ts`, `NotAFile` and `TooLarge`.
- Touches: `src/git/ops.rs`, `web/src/app/panel/diffs.tsx`, `web/src/app/panel/model.ts` (`skippedNote`), `web/e2e/worktree.spec.ts`, `docs/architecture.md`, `src/app.html` and `src/app-assets/`
- Builds: the untracked-file section writer (`classify`, then a bounded read), `PATCH_FILE_LIMIT` (256 KB), `SkipReason::NotAFile` and `SkipReason::TooLarge` (for untracked files), `skippedNote`; the untracked bytes are read within what the tracked part left of `PATCH_BUDGET`
- Owner: not set  ·  Shared seams: `web/e2e/worktree.spec.ts`, `docs/architecture.md`, `src/git/ops.rs`
- Not in this slice: binary files, the 256 KB limit on tracked files, reasons for sections the cap dropped, and interleaving tracked and untracked files in one path-ordered budget (S4)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 3: Read code in the app's colours

- Tracker: filed on approval
- Depends on: S1
- Flow: user views a diff of a `.ts` file, in light then dark → sees syntax colours that follow the app
- Acceptance criteria:
  - F4.1: Given a changed `.ts`, `.tsx`, `.js`, `.json`, `.css`, `.py`, `.go`, `.rs` or `.yaml` file, then two token elements on one of its lines have different computed `color`; any other file's code is one colour.
  - F4.2: Given the app's theme changes between light and dark, then an open diff's colours change without a reload. The theme is the library's CSS-variables theme, mapped to the app's colour variables.
- End-to-end test: `web/e2e/worktree.spec.ts`, a new test: a worktree card with an edited `a.ts` and an edited `notes.txt` → select the tab → two tokens on one `a.ts` line differ in computed `color`; every token on a `notes.txt` line has the same → switch the app's theme to light → the `a.ts` token's computed colour differs from before, with no reload (inequality only; it reuses none of `theme.spec.ts`'s colour assertions, which `verification.md` lists as flaky on CI, #289).
- Unit tests (one per criterion):
  - F4.1: `web/src/vendor/langs.test.ts` (the catalog names exactly the nine languages, and a file name maps to its language or to plain); the e2e above (colours).
  - F4.2: `web/src/app/panel/diffs-theme.test.ts` (the CSS-variables theme maps each token role to an app colour variable that exists in `styles/tokens.css`); the e2e above (the switch).
- Touches: `web/src/vendor/` (the catalog), `web/src/app/panel/diffs.tsx`, a new `web/src/app/panel/diffs-theme.ts` and `web/src/app/panel/lang.ts`, `web/e2e/worktree.spec.ts`, `docs/architecture.md`, `src/app.html` and `src/app-assets/`
- Builds: the nine-language catalog behind the `shiki/langs` alias (replacing S1's one-entry catalog), the CSS-variables theme, `langOf(path)`
- Owner: not set  ·  Shared seams: `web/e2e/worktree.spec.ts`, `docs/architecture.md`, `web/src/app/panel/diffs.tsx`
- Not in this slice: anything outside the nine languages
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 4: Big and binary files are named, not shown

- Tracker: filed on approval
- Depends on: S1, S2 (the budget is spent over the whole path-ordered list, untracked files included)
- Flow: user views a branch that changed a binary file, a huge file and many more besides → sees each named with a reason, and the rest of the diffs still show
- How the accounting works: S1 caps git's output at `PATCH_BUDGET`; S2 reads untracked files within what is left. S4 replaces that with one pass: collect the tracked sections (git's output split at `diff --git`) and the untracked sections' sizes (from `metadata`, before any read), merge them in path order, spend the budget in that order, and read only the untracked files that are included.
- Acceptance criteria:
  - F3.1: Given a changed binary file, then its section shows "Binary file" and no lines.
  - F3.2: Given a file whose patch is over 256 KB, then its section shows "Too large to show", and F2 still applies.
  - F3.3: Files are taken in path order against a 2 MB budget for the whole patch; those past it show "Not shown: too many changes". The 500-file line is separate and unchanged.
- End-to-end test: `web/e2e/worktree.spec.ts`, a new test: a worktree card with a changed binary file, a changed 300 KB text file and a small edited file → select the tab → the binary file says "Binary file", the big one says "Too large to show" and its name still opens a File tab, the small one shows its diff. The 2 MB budget has no e2e of its own (about 2 MB of diff in a browser is slow and adds nothing the Rust tests don't prove); the web's `skippedNote` for `Budget` is a unit test.
- Unit tests (one per criterion):
  - F3.1: `src/git/ops.rs`, a binary change gives `skipped: Binary` and no section.
  - F3.2: `src/git/ops.rs`, a tracked change whose patch is over 256 KB gives `skipped: TooLarge`; `web/src/app/panel/model.test.ts`, `skippedNote` for each reason.
  - F3.3: `src/git/ops.rs`, 12 files, each a patch of about 200 KB (a new 200 KB block added to a small file, so old and new don't both count): the first ten sections fit, the rest are `skipped: Budget`, in path order, with tracked and untracked files interleaved by path.
- Touches: `src/git/ops.rs`, `web/src/app/panel/model.ts`, `web/src/app/panel/model.test.ts`, `web/e2e/worktree.spec.ts`, `docs/architecture.md`, `src/app.html` and `src/app-assets/`
- Builds: `SkipReason::Binary`, `SkipReason::Budget`, the tracked use of `PATCH_FILE_LIMIT` (built in S2), the single path-ordered accounting, the reasons for sections S1's cap dropped
- Owner: not set  ·  Shared seams: `src/git/ops.rs`, `web/e2e/worktree.spec.ts`, `docs/architecture.md`
- Not in this slice: nothing; it ends the spec
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Criteria coverage

| Criterion | Slice | | Criterion | Slice |
|---|---|---|---|---|
| F1.1 | S1 | | F4.1 | S3 |
| F1.2 | S2 | | F4.2 | S3 |
| F1.3 | S1 | | F4.3 | S1 |
| F1.4 | S1 | | F4.4 | S1 |
| F1.5 | S2 | | F4.5 | S1 |
| F2.1 | S1 | | F4.6 | S1 |
| F2.2 | S1 | | F5.1 | S1 |
| F3.1 | S4 | | F5.2 | S1 |
| F3.2 | S4 | | F5.3 | S1 |
| F3.3 | S4 | | F5.4 | S2 |
| F3.4 | S2 | | F5.5 | S1 |

22 criteria, each in exactly one slice (S1 13, S2 4, S3 2, S4 3).

## Deployment

Merge only: merging into `main` deploys nothing by itself (it updates the release PR, `docs/conventions/ai-sdlc.md` § Deployment), and no slice needs a manual step: no migration, config or flag.
