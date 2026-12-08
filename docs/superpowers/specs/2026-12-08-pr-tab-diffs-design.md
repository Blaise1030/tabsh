# The Pull request tab shows each changed file's diff

- Status: approved (2026-12-08)
- Tracker: none yet (asked for in chat; the plan files the slice items)
- Areas: `src/git/` (`ops.rs`, `mod.rs`: the `/changes` answer), `src/web/pages.rs` (the lazy-load test list), `web/src/app/panel/` (`pr.tsx`, a new `diffs.tsx`, `model.ts`), `web/src/vendor/` (NEW: build stubs), `web/astro.config.mjs` (aliases), `web/src/demo/daemon.ts` (the demo's `changes` answer), `web/e2e/worktree.spec.ts`, `docs/architecture.md`
- Repos: tabsh only

## Problem

The Pull request tab lists the files a worktree card's branch changed since it left the default branch (`GET /api/sessions/{id}/changes`, `panel/pr.tsx`): a status letter and a path per row. To see *what* changed you must open each file in a File tab, which shows the file as it is now, not what differs. Reviewing an agent's work, the thing this tab exists for, takes a click and a mental diff per file.

What the code gives us today:

- `ops::changed_files` (`src/git/ops.rs:542`) finds the fork point (`git merge-base HEAD origin/<default>`), runs `git diff --name-status -z -M <fork>` for committed and uncommitted changes, adds untracked files from `git ls-files --others`, and `cap_changes` sorts them by path and keeps 500 (`CHANGES_LIMIT`), counting the rest in `truncated`.
- `run_git_raw` (`ops.rs:29`) buffers all of git's stdout (`Command::output`); nothing bounds it today because the output is only names.
- The web asks when the tab is selected and on Refresh, drops a stale answer by ticket (`pr.tsx:30-45`), and each row opens a File tab (`openInPane`), except a deleted file's.
- `@pierre/diffs` 1.7.3 (Apache-2.0) renders a git patch as a diff with syntax colour, as a plain custom element, with no React (an optional peer) and, by default, the JS regex engine (no WebAssembly). It has `disableFileHeader` and marks each line with `data-line-type`. **Only checked in a scratch project, not in this repo; slice 1 starts by proving it here (see F4).**
- Weight is the catch. Left alone, the library's language and theme loaders are `import()` maps of every Shiki grammar and theme. Bundled with Vite in a scratch project, one entry using `FileDiff` emitted **404 files, 12 MB**; with the language, theme and alternative-engine modules aliased to small stubs (nine languages), **19 files, 1.3 MB**. This app commits every built chunk to `src/app-assets/` (today 65 files, 2.4 MB) and embeds them in the binary.

## Flows

### F1: Read what a branch changed
`user selects the Pull request tab on a card with changes → sees each changed file as a diff, in path order, with what was removed and what was added`

Acceptance criteria:
- F1.1: Given a worktree card whose branch edited `f.txt` (committed or not), when its Pull request tab is selected, then `f.txt` has a section with a removed line (`data-line-type="change-deletion"`) holding the old text and an added line (`change-addition`) holding the new text.
- F1.2: Given an added file, a deleted file, a renamed file and an untracked file, then each has a section: the added and the untracked file show only added lines, the deleted file only removed lines, and the renamed file's header shows "from `<old path>`" (a rename with no edits has that header and no lines).
- F1.3: Given edits made after the first load, when Refresh is pressed, then the sections show the new state; an answer for another card, or an older request, is not shown (as today).
- F1.4: The header still reads "Changed files since `<base>`", a card with no changes says "No changes yet", and a card with no branch says "No worktree" (as today).
- F1.5: Sections are in path order and are exactly the files of the 500-file list; "N more files not shown" still reports the rest.

### F2: Open a changed file
`user clicks a file's name above its diff → the file opens in a File tab and the Pull request tab stays open`

Each section's header is the app's own (the library's is switched off with `disableFileHeader`): the status letter, the path as a button, and `+N −M`.

Acceptance criteria:
- F2.1: Given a changed file that exists in the worktree, when its name is clicked, then a File tab for it is selected and the Pull request tab is still open.
- F2.2: Given a deleted file, then its name is not a control.

### F3: Files too big or not text
`user views a branch that changed a binary file and a huge one → sees each named, with a short reason in place of content`

Acceptance criteria:
- F3.1: Given a changed binary file, then its section shows "Binary file" and no lines.
- F3.2: Given a file whose patch is over 256 KB, then its section shows "Too large to show", and F2 still applies.
- F3.3: Files are taken in path order against a 2 MB budget for the whole patch; those past it show "Not shown: too many changes". The 500-file line is separate and unchanged.
- F3.4: Given an untracked symlink, FIFO, socket, device or nested repository, then its section shows "Not a regular file" and no lines.

### F4: Looks and weight
`user views a diff in light and dark → sees code in the app's colours; the page's size and speed are unchanged until they open the tab`

Acceptance criteria:
- F4.1: Given a changed `.ts`, `.tsx`, `.js`, `.json`, `.css`, `.py`, `.go`, `.rs` or `.yaml` file, then two token elements on one of its lines have different computed `color`; any other file's code is one colour.
- F4.2: Given the app's theme changes between light and dark, then an open diff's colours change without a reload. The theme is the library's CSS-variables theme, mapped to the app's colour variables.
- F4.3: `src/app-assets/` stays at or under 100 files and 4 MB, checked by a unit test that reads the directory (today 65 files, 2.4 MB; the diff view adds about 19 files and 1.3 MB).
- F4.4: Loading the app and opening any tab but the Pull request tab requests none of the diff view's chunks, and the daemon's lazy-load test (`LAZY` in `src/web/pages.rs`) holds a marker of the diff view's code so the entry script can't import it statically.
- F4.5: The diff view renders under the existing `APP_CSP`, unchanged, with no worker pool; the e2e fails the test on any `console` error or `securitypolicyviolation` event.
- F4.6: `npm run build` on a clean checkout leaves `src/app.html` and `src/app-assets/` as committed (the existing release check), so the aliases use project-relative paths and chunk names do not depend on the machine.

### F5: The daemon's patch is bounded and safe
`a request for a card's changes → returns text only, from git run without the repo's diff drivers, within a fixed size`

Acceptance criteria:
- F5.1: The request names only the card's id. Paths come from git's own output; the browser sends none.
- F5.2: Given a repo whose config sets `diff.external` and a `textconv` driver that would write a marker file, when the changes are requested, then neither runs (no marker file). Git is run with `--no-ext-diff --no-textconv -c core.fsmonitor=false`. (Clean and smudge filters named by `.gitattributes` are not disabled: the same exposure `changed_files` has today.)
- F5.3: The errors are `/changes`' today: 404 for an unknown card, 400 for a card with no branch or not a worktree card, 400 with git's message when the worktree or the fork point is gone.
- F5.4: An untracked file is read only when `symlink_metadata` says it is a regular file and its size is within 256 KB, checked before any read.
- F5.5: The daemon never holds more than the 2 MB budget plus one read of git's output: git's stdout is read through a cap and git is stopped when it is passed. Given a 3 MB changed tracked file, the answer is under 2.1 MB and returns without waiting for git to finish.

## Approach

**Chosen.** `/changes` itself gains the patch: one request, so the file list and the patch can't disagree and the web's stale-answer ticket covers both. The daemon builds the sections for exactly the capped file list (path order): tracked files from one `git diff`, read through a cap and split at `diff --git` lines, and untracked files written as all-added sections from a bounded read of a regular file. A file over its limit, a binary file or a file past the budget gets a `skipped` entry instead of lines. The web renders each section with `@pierre/diffs`' `FileDiff` (unified, stacked, because the panel is narrow) under the app's own header, loaded with `import()` the first time the tab is selected.

The library's catalogs are replaced at build time: `astro.config.mjs` aliases `shiki/langs`, `shiki/themes`, `shiki/wasm`, `@pierre/highlights/themes/loader`, `@pierre/theming/themes` and the library's `backends/highlights.js` to small modules in `web/src/vendor/`. The one real catalog lists the nine languages of F4.1. The theme is the library's CSS-variables theme, tied to the app's colour variables, so light and dark follow the app with no theme files.

**Rejected.**
- *A second endpoint for the patch:* two requests that can disagree, a second route to guard (`every_route_is_guarded`), a demo answer, and the e2e request counts to rework, for no gain.
- *A status tree with `@pierre/trees`* (already a dependency): shows which files, not what changed. You chose diffs.
- *A per-file endpoint taking a path:* a browser-supplied path is a new thing to validate.
- *Split (side by side) layout:* at the panel's width each side is too narrow to read.
- *The browser computing diffs from file contents* (`parseDiffFromFile`): needs the base version of every file from the daemon.
- *`git diff --no-index` or `git add -N` for untracked files:* the first runs git over arbitrary paths; the second writes the index, which the daemon's read-only git calls avoid (`--no-optional-locks`).
- *Highlighting everything:* the full grammar set is 12 MB of committed files. *Markdown and HTML:* their grammars embed some thirty others; they show plain.

```rust
// src/git/ops.rs (CHANGED): Changes gains two fields
pub(crate) struct Changes {
    pub(crate) base: String,
    pub(crate) files: Vec<ChangedFile>,      // the capped list, path order (as today)
    pub(crate) truncated: usize,             // as today
    pub(crate) patch: String,                // NEW: unified diff sections for `files`, in order, minus `skipped`
    pub(crate) skipped: Vec<Skipped>,        // NEW
}
pub(crate) struct Skipped {                  // NEW
    pub(crate) path: String,
    pub(crate) reason: SkipReason,           // Binary | TooLarge | Budget | NotAFile
}
// NEW: the tracked part is `git --no-pager --no-optional-locks -C <wt> -c core.fsmonitor=false
//   diff --no-ext-diff --no-textconv --no-color -M <fork> --`, its stdout read through a cap.
pub(crate) const PATCH_FILE_LIMIT: usize = 256 * 1024;
pub(crate) const PATCH_BUDGET: usize = 2 * 1024 * 1024;
```

```ts
// web/src/app/panel/model.ts (CHANGED)
export interface Changes {
  root: string; base: string; branch: string;
  files: ChangedFile[]; truncated: number;
  patch: string;                                                        // NEW
  skipped: { path: string; reason: 'binary' | 'too-large' | 'budget' | 'not-a-file' }[]; // NEW
}
export const skippedNote = (reason: Changes['skipped'][number]['reason']): string => /* 'Binary file', … */; // NEW

// web/src/app/panel/diffs.tsx (NEW, imported lazily by pr.tsx)
export function ChangesDiff(props: { changes: Changes; session: Session }): JSX.Element;
```

Existing behaviour that changes, and the tests that assert it:
- The per-file rows (`change-row`) go; each file's status letter, path and rename note move to its section header (`statusLabel`, `changeNote`, `changeFile` stay, so their unit tests in `model.test.ts` are **unchanged**).
- `e2e/worktree.spec.ts`: the helpers `changeList` and `changeRow` change to find sections and their headers. **Changes:** "F6.3, F6.4" (rows and `data-status`, now headers and F2), "F6.5" (counts sections; the "not shown" line stays), "F6.6" (four uses of `changeRow`; its request counts stay, since the URL is still `/changes`), and both "F6.7" tests (the missing-worktree one asserts `changeList` is absent; the cleanup one uses `changeList` and `changeRow`).
- `src/git/mod.rs` tests that assert the `/changes` JSON gain the two fields; `web/src/demo/daemon.ts:791`, the demo's `changes` answer, gains `patch` and `skipped` so the demo's tab does not error.
- `docs/architecture.md`: the `/changes` description, a row for `web/src/vendor/`, and a rule beside the editor's and the tree's that the diff view stays lazy.

## Out of scope

- A split layout, per-line comments or accepting and rejecting hunks (the library supports them).
- Diffs anywhere else (the card menu, the File tab, the board).
- Highlighting beyond the nine languages, and a setting to change them.
- Diffing against anything but the fork point (a chosen base, a single commit).
- Disabling clean and smudge filters (see F5.2).
- The model selector and an icon-set change, asked for in the same conversation: separate specs.

## Open questions

1. **Layout.** Unified, as above. *Recommended: unified.* Split is a later option.
2. **Languages.** TypeScript, TSX, JavaScript, JSON, CSS, Python, Go, Rust, YAML. *Recommended: these nine* (the editor's code languages, minus markup languages whose grammars pull in many others). Anything else shows plain.
3. **Limits.** 256 KB per file, 2 MB in all, on top of the 500 files. *Recommended: yes.*
4. **Where it ships.** You asked for the same branch, so the slices go on `feat/panel-toggle-ui-polish` and PR #304, which then grows; its description is updated as each slice lands. The SDLC doc's default is one PR per slice. *Recommended: the same branch as you asked, one commit group per slice so each can be reverted.*

## Release notes

The Pull request tab now shows what each changed file actually changed, as a coloured diff, instead of only a list of file names.
