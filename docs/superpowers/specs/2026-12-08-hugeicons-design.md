# Switch the icon set to Hugeicons

- Status: approved (2026-12-08)
- Tracker: none yet; an issue is opened when the plan is made (the request came in chat: "update all icons using Hugeicons")
- Areas:
  - `web/src/app/kit/`: new `hugeicons.ts`, and the seven files that draw an inline icon
  - `web/src/app/ui/icons.tsx`
  - `docs/architecture.md`, new `THIRD_PARTY_NOTICES.md`
  - the committed build: `src/app.html`, `src/app-assets/`
- Depends on: PR #304 (open). It adds five file icons to `icons.tsx` and the size test `ui/assets-size.test.ts`. Build this after #304 merges.

## What changes

| | Today | After | Criteria |
|---|---|---|---|
| The icons drawn from `icons.tsx` (51 on main, 56 with #304) | Lucide, stroke 2, written out as JSX | Hugeicons "stroke rounded" | F1 |
| The 12 icons the kit draws inline (menu check marks and chevrons, dialog close, select chevron, search box, scroll-to-bottom arrow) | Lucide SVG pasted into 7 kit files | The same Hugeicons table | F2 |
| Agent logos (4) and status glyphs (5) | Simple Icons and hand-drawn | Unchanged | C3 |
| Committed build | 65 files, 2,398,503 B | 65 files, +26.9 KB raw, +9.4 KB gzip (measured on a prototype) | C1 |

**Decisions needed** (all in [Open questions](#open-questions), each with a recommendation): copy the 57 drawings into the repo instead of adding the 80 MB package (Q1, recommended: copy); include the kit's 12 inline icons (Q2, yes); stroke weight (Q3, 1.75); three nearest-match icons (Q4, accept).

## Terms

- **Kit** (`web/src/app/kit/`): the UI components every feature uses. It is the lowest layer: "any feature may import it; it imports none" ([architecture](../../architecture.md)).
- **Palette**: the command palette. **Drawer**: the card's workspace beside the board. **Panel menu**: the tab-bar button that opens Explorer, Terminal or Pull request.
- **Mode picker**: the chat's select of an agent's session modes (Ask, Code, Plan), each with an icon. **Approvals toggle**: the chat button that switches auto-approval.
- **Status glyphs**: the five small circles for Backlog, In progress, Needs input, Completed and Archived, drawn by `glyph()` in `icons.tsx` in the style of Linear (the issue tracker).
- **`hidden`**: an `aria-hidden="true"` icon, for icons whose button or row has its own name.

## Problem

The app's icons are Lucide drawings pasted into the source, and the human wants the Hugeicons look. What the code shows (read on 2026-12-08 at `60a7f4be`):

- **One table.** `web/src/app/ui/icons.tsx` has `icons`, 55 entries: 51 Lucide icons through a `lucide(() => <path .../>)` helper (24-unit grid, `stroke="currentColor"`, `stroke-width="2"`) and 4 agent marks through `brand()` (Simple Icons, filled; Claude and Gemini coloured). Each call returns a fresh `<svg>` (`type Icon = () => SVGSVGElement`), so callers append it directly. `icons.` appears 154 times in 24 files; `providerIcon(command)`, `icons[name]` (`chat/select-picker.tsx:233`) and `glyph(status)` reach it indirectly. `search` and `forward` have no caller.
- **A second set the table doesn't hold.** Seven kit files carry 12 inline Lucide `<svg>`s, each repeating its attributes by hand: 3 each in `dropdown-menu.tsx` and `context-menu.tsx` (chevron-right, check, check), 2 in `select.tsx` (chevron-down, check), and 1 each in `dialog.tsx` (close), `command.tsx` (search), `trace.tsx` (chevron-right) and `message-scroller.tsx` (arrow-down).
- **Hugeicons has no Solid package.** `npm view`, 2026-12-08: `@hugeicons/react` 1.1.10 (peer `react >=16`), `vue`, `svelte`, `angular` and `react-native` exist; `@hugeicons/solid` is a 404. The icon data is framework-free: `@hugeicons/core-free-icons` 4.4.0, MIT, Stroke Rounded only, 6,059 icons.

If the swap is done file by file, the app shows two icon styles at once, and the kit's copies are easy to miss.

### The data, as it really is

Read from the package installed in `/tmp`, not from memory:

```js
// dist/esm/Search01Icon.js
const Search01Icon = [
  ["path", { d: "M17 17L21 21", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "1.5", key: "0" }],
  ["path", { d: "M19 11C19 6.58...Z", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round", strokeWidth: "1.5", key: "1" }],
];
```

- An icon is `[tag, attrs][]` on a 24-unit grid. Names are camelCase (`strokeLinecap`) and each part has a React `key`. `setAttribute('strokeLinecap', …)` silently does nothing, so a renderer must convert names.
- Of the 57 icons chosen below, parts are `path` and `circle` only, and every stroke width is 1.5. One (`ArrowRightToLineIcon`) has a filled part with no stroke; one (`PaletteIcon`) uses `fill-rule="evenodd"`.
- **Names don't always describe the drawing.** `KeyboardIcon` draws a robot face, `CursorIcon` a pointer (not Cursor's logo), `Activity01Icon` a chart tile. The package re-exports each icon under many aliases, some `@deprecated`. Every pick below was rendered and looked at, using canonical (non-alias) names.

## Mapping

Each current icon was rendered next to its candidate on a contact sheet before picking. **51 of 51 have an equivalent**; none stays Lucide and none is drawn by hand. Three picks are the nearest match rather than the same subject (marked **near**).

"Options" are what `icons.tsx` already sets on the icon today: a size other than 24, and `hidden`.

| Key (uses) | Hugeicons export | Options | Notes |
|---|---|---|---|
| `board` (2) | `SquareKanbanIcon` | | Two bars, as today |
| `boardPage` (2) | `KanbanIcon` | | Three bars |
| `boardOnboarding` (1) | `SquareKanbanIcon` | 16, hidden | Shares the `board` drawing |
| `rows` (2) | `Rows3Icon` | | |
| `explorer` (3) | `SidebarLeftIcon` | | |
| `panel` (2) | `SidebarRightIcon` | | |
| `collapse` (1) | `PanelRightCloseIcon` | hidden | |
| `gitPullRequest` (1) | `GitPullRequestIcon` | | |
| `terminal` (2), `agent` (2) | `TerminalIcon` | | One drawing today too |
| `arrowRightToLine` (2) | `ArrowRightToLineIcon` | | One filled part, no stroke |
| `plus` (10) | `PlusSignIcon` | | |
| `group` (3) | `GroupIcon` | | |
| `listFilter` (4) | `ListFilterIcon` | | |
| `settings` (2) | `Settings01Icon` | | |
| `search` (0) | `Search01Icon` | | No caller today; the kit's search box uses it (F2) |
| `tag` (2) | `Tag01Icon` | | |
| `chevronRight` (2) | `ArrowRight01Icon` | | A chevron, despite the name |
| `chevronDown` (7) | `ArrowDown01Icon` | | A chevron, despite the name |
| `more` (5) | `MoreHorizontalIcon` | | |
| `trash` (4) | `Delete02Icon` | | |
| `expand` (3), `shrink` (1) | `ArrowExpandIcon`, `ArrowShrinkIcon` | | Four corner arrows instead of two; same subject |
| `paperclip` (4) | `Attachment01Icon` | | |
| `stop` (1) | `StopIcon` | | Rounded square |
| `copy` (1) | `Copy01Icon` | | |
| `clipboardPaste` (1) | `ClipboardPasteIcon` | | |
| `close` (8) | `Cancel01Icon` | | |
| `check` (7) | `Tick02Icon` | | |
| `circleCheck` (1), `circleX` (1) | `CheckmarkCircle02Icon`, `CancelCircleIcon` | | |
| `theme` (1) | `PaletteIcon` | | |
| `font` (1) | `TextIcon` | | A serif T |
| `size` (1) | `TextFontIcon` | | **near**: "Aa"; Lucide's is a large and a small A |
| `sound` (3) | `VolumeHighIcon` | | **near**: Lucide's is a keyboard, but Hugeicons' `KeyboardIcon` is a robot face. The three Sound rows (typing, needs input, completed) all read as sound |
| `keybinding` (2) | `CommandIcon` | | ⌘ |
| `back` (3), `forward` (0) | `ArrowLeft02Icon`, `ArrowRight02Icon` | | `forward` has no caller |
| `shield` (2), `shieldOff` (1) | `Shield01Icon`, `ShieldOffIcon` | | The mode picker's and Approvals toggle's safety cue: the slash must read at 16 px (checked on the sheet) |
| `map` (1) | `MapIcon` | | |
| `circleDashed` (1) | `CircleDashedIcon` | | The mode picker's neutral mark |
| `bot` (1) | `BotIcon` | | |
| `info` (4) | `InformationCircleIcon` | | |
| `activity` (3) | `Pulse01Icon` | | Heartbeat line, not the chart tile |
| `send` (3) | `SendIcon` | hidden | |
| `messageSquarePlus` (2) | `MessageAdd01Icon` | hidden | |
| `edit` (10) | `Edit02Icon` | hidden | |
| `preview` (2) | `ViewIcon` | hidden | An eye |
| `folder` (9) | `Folder01Icon` | 12, hidden | |
| `arrowUpRight` (6) | `ArrowUpRight01Icon` | 14, hidden | |
| NEW `arrowDown` | `ArrowDown02Icon` | | The kit's scroll-to-bottom arrow (F2) |
| With #304: `fileText`, `fileCode`, `fileBraces`, `fileImage` | `FileTextIcon`, `FileCodeIcon`, `FileBracesIcon`, `FileImageIcon` | | |
| With #304: `file` | `File02Icon` | | **near**: no Hugeicons file is blank; this one has one line |

The kit's inline icons reuse the table: chevron-right → `chevronRight`, check → `check`, chevron-down → `chevronDown`, search → `search`, X → `close`, arrow-down → `arrowDown`.

Counts, so the numbers in this spec reconcile: 55 keys in `icons` today = 51 Lucide + 4 brand; 56 Lucide-drawn keys with #304's five, 57 with `arrowDown`. Those 57 keys use 55 distinct Hugeicons (`agent` and `terminal` share one, `board` and `boardOnboarding` share one).

### What stays as is

| Kept | Why |
|---|---|
| `claude`, `openai`, `gemini`, `cursor` (`brand()`) | Brand logos, filled, two in colour (Simple Icons, CC0). Hugeicons' free set has no OpenAI mark, its Claude and Gemini marks are mono outlines, and its `CursorIcon` is a pointer, not Cursor's logo |
| `glyph()`: Backlog, In progress, Completed, Archived | Drawn on a 14-unit grid for the board; their look is the product's, not an icon-set choice. CSS colours and animates them (`status-glyph`, `animate-status-pulse`) |
| `glyph('needs_input')` | Lucide's circle-question-mark at 14 px, one of the five glyphs; changing one breaks the family. The only Lucide drawing left, so its ISC credit stays |

## Flows

### F1: Open the app → see Hugeicons wherever `icons.tsx` draws one
`user` opens the board, a card, the Panel menu, the chat, the palette and Settings → sees the Hugeicons drawings from the table, at today's sizes and colours.

Acceptance criteria:
- F1.1: Given every icon in `hugeicons` (kit), when its parts are read, then every tag is `path`, `circle`, `ellipse` or `rect`.
- F1.2: Given every part, then no attribute name contains an upper-case letter.
- F1.3: Given every part, then none carries `stroke-width`, `stroke-linecap` or `stroke-linejoin` (they sit on the `<svg>`).
- F1.4: Given every part, then it carries `stroke="currentColor"` or `fill="currentColor"`.
- F1.5: Given the board open with a card in the drawer, when the page has loaded, then every `svg` in the tab bar, the board header and the card row has a child whose bounding box is not empty (an icon that lost its `d` draws nothing). *(e2e)*
- F1.6: Given the Board button's `svg`, then its computed `stroke-width` equals `STROKE_WIDTH`, the weight chosen in Q3. *(e2e)*
- F1.7: Given the chat composer's Send button, then its `svg` has `aria-hidden="true"` (the option is kept). *(e2e)*

### F2: Open a menu, dialog, select, search box or trace → see Hugeicons there too
`user` opens a dropdown or context menu with a checked item and a submenu, a dialog, a select, the palette's search box, a tool-call trace, and scrolls a chat up → sees Hugeicons' check, chevron, close, search and arrow.

Acceptance criteria:
- F2.1: Given the sources of `kit/*.tsx`, when scanned, then none contains `<svg`. *(unit)*
- F2.2: Given a checked menu item with its menu open, then the item's check `svg` is visible and has a drawn part. *(e2e)*
- F2.3: Given the filter menu's ticked box (`[&_svg]:stroke-3`, `board/filter-menu.tsx`), then the check path's computed `stroke-width` is `3`: a CSS rule on the `<svg>` still reaches the parts. *(e2e)*

### Constraints that hold across F1 and F2

Not flows; each is a check on the change.

- C1 (size): Given the committed build, when `ui/assets-size.test.ts` (from #304) runs, then it has at most 100 files and 4 MB. *(existing)*
- C2 (no markup): Given `ui/no-markup.test.ts`, which scans all of `web/src/app` including `kit/hugeicons.ts`, then it passes. *(existing)*
- C3 (unchanged): the `brand()` paths and `glyph()` are identical to the base commit. *(review check on the diff, not a test)* Given the existing specs that open the board, agent picker and tab strip (`board.spec.ts`, `providers.spec.ts`, `tabs.spec.ts`, `chat-ui.spec.ts`), then they pass unchanged. *(existing)*
- C4 (licence): Given `THIRD_PARTY_NOTICES.md`, then it contains `Copyright (c) 2025 Hugeicons` and the MIT permission paragraph. *(unit)*

### Existing and new tests

No existing test depends on icon markup in a way this change breaks (searched `web/e2e` and `web/src` for `svg`, `data-icon`, `outerHTML`, `stroke`, `viewBox`):

- `e2e/board.spec.ts:217` compares the Board button's `outerHTML` before and after a layout change: one icon against itself.
- `e2e/chat-ui.spec.ts:158-166` reads `svg[data-icon]`, which `modeMark` sets on the returned element (`select-picker.tsx:233`); the renderer returns the same kind of element.
- `e2e/chat-ui.spec.ts:67,251` and `e2e/remote.spec.ts:54` check that an `svg` is visible.
- No unit test reads icon markup: `node --test` can't load `.tsx`.

New: `kit/hugeicons.test.ts` (F1.1–F1.4, F2.1, C4) and `web/e2e/icons.spec.ts` (F1.5–F1.7, F2.2, F2.3).

## Approach

Copy the 57 drawings from `@hugeicons/core-free-icons` into one kit file as data, and draw them with a small DOM renderer. `ui/icons.tsx` builds its record from that table, and the kit's 12 inline SVGs call the same renderer. The package is used once, by whoever generates the file, and is **not** added as a dependency (Q1 weighs this against depending on it).

**Why the table is in the kit.** The kit imports nothing above it and needs these icons for its own 12 SVGs, so the table and renderer live in `kit/hugeicons.ts` and `ui/icons.tsx` imports them. This holds if Q2 is yes; if the kit's icons stay out of scope, the table belongs in `ui/`. The file runs nothing on import (a record and functions), so `node --test` can load it, as the architecture's pure-logic rule requires.

**Why copy and not depend.** The app draws 57 of the package's 6,059 icons, and an icon's drawing never changes. A dependency adds an 80 MB, 24,425-file install for every contributor and CI run, a barrel whose `import *` would blow the build ceiling (measured below), alias names that can be `@deprecated` or describe the wrong drawing, a runtime camelCase→kebab converter, and the tests that police all of it. Copying removes those: the data is stored already converted. It costs the ability to pull icon updates, which a frozen set doesn't need. A new icon is added by installing the package in a scratch folder and copying its entry.

**Stroke.** `buildSvg` puts `stroke-width`, `stroke-linecap` and `stroke-linejoin` on the `<svg>`, and the copied parts leave them out (Hugeicons draws them at 1.5, round, round). Two reasons. The filter menu draws its check with `[&_svg]:stroke-3`; a `stroke-width` attribute on each path would beat that rule, because an attribute on an element wins over a value inherited from its parent. And the weight becomes one constant, `STROKE_WIDTH`, which is the answer to Q3 (the package's own weight is 1.5; the draft uses 1.75). Each part keeps `stroke="currentColor"` where it had one, so the filled-only arrow in `ArrowRightToLineIcon` is not stroked, and its other attributes (`fill`, `fill-rule`, `clip-rule`, `opacity`).

```ts
// web/src/app/kit/hugeicons.ts (NEW)
// The Hugeicons (MIT, THIRD_PARTY_NOTICES.md) the app draws, copied from @hugeicons/core-free-icons 4.4.0.
export type Part = readonly [tag: string, attrs: Readonly<Record<string, string>>];

export const hugeicons = {
  // Search01Icon
  search: [['path', { d: 'M17 17L21 21', stroke: 'currentColor' }], ['path', { d: 'M19 11C…Z', stroke: 'currentColor' }]],
  // …one entry per key in the mapping; the comment names the Hugeicons export it came from…
} satisfies Record<string, readonly Part[]>;

export const STROKE_WIDTH = '1.75'; // see Q3

export type SvgOptions = { size?: string; hidden?: boolean; class?: string };

// A fresh <svg>: createElementNS and setAttribute, never markup.
export function buildSvg(parts: readonly Part[], opts?: SvgOptions): SVGSVGElement;
```

```tsx
// web/src/app/ui/icons.tsx (CHANGED): 550 lines become about 150 (prototype)
type HugeKey = keyof typeof hugeicons;
export type Icon = () => SVGSVGElement;                        // unchanged
const options: Partial<Record<HugeKey, SvgOptions>> = {        // the sizes and `hidden` set today
  send: { hidden: true }, folder: { size: '12', hidden: true }, arrowUpRight: { size: '14', hidden: true }, /* … */
};
// brand() and glyph() unchanged. The record is built from the table, so a key can't be in one and not the other:
export const icons: Record<HugeKey | 'claude' | 'openai' | 'gemini' | 'cursor', Icon> = {
  ...(Object.fromEntries(Object.keys(hugeicons).map((k) => [k, () => buildSvg(hugeicons[k as HugeKey], options[k as HugeKey])])) as Record<HugeKey, Icon>),
  claude: brand('…', '#D97757'),
  // …
};
```

```tsx
// web/src/app/kit/dialog.tsx (CHANGED), and the same in the six other kit files: a 14-line <svg> becomes one call.
{buildSvg(hugeicons.close, { hidden: true })}
// a class that sat on the <svg> moves to the options: buildSvg(hugeicons.chevronRight, { hidden: true, class: 'ml-auto' })
```

The 24 files that call `icons.x()` don't change: the keys and the `Icon` type are the same.

**DOM calls, not JSX.** `lucide()` used JSX and needed a `biome-ignore` for `noSvgWithoutTitle`. Plain DOM calls aren't linted by it, and `remote/qr.ts` already builds an SVG this way. A markup string would break `ui/no-markup.test.ts`. Icons stay decoration, named by their button or row; `hidden` is set only where it is set today, and the kit's 12 get `hidden: true` as they have now.

**Sizing.** Hugeicons share Lucide's 24-unit grid, so the kit's size rules (`[&_svg:not([class*='size-'])]:size-4` and the rest) apply as before.

**Demo.** `web/src/demo/daemon.ts` runs the same app (`import('../app/main.ts')`), so the demo page gets the icons with no change of its own. Not checked: the demo's own build size.

**Licence.** The icons are MIT, "Copyright (c) 2025 Hugeicons" (`LICENSE.md` in the package). The notice has to travel with a copy, and the build drops comments (as it does today for Lucide's ISC), so add `THIRD_PARTY_NOTICES.md` with the Hugeicons MIT text, and a header comment in `kit/hugeicons.ts` naming it. Lucide's header comments in the seven kit files go; its credit stays in `icons.tsx` for the Needs input glyph. Adding the Lucide and Simple Icons notices to that file is separate work (see Out of scope).

**Docs.** `docs/architecture.md`: the `ui/` row (`icons.tsx`: "every icon, as SVG in JSX" becomes the Hugeicons table and `brand()`/`glyph()`), the `kit/` row (add `hugeicons.ts`), and the pure-logic list under "Pure logic stays testable" (add `kit/hugeicons.ts`).

### Measured

Real build: the repo at `60a7f4be` copied to `/tmp`, `npm ci`, `npm run build`, with a prototype of this design (57 icons, kit file and `icons.tsx` as above; `biome ci .` clean, `astro check` 0 errors, `npm test` 471 pass).

| | Files | Raw | Gzip |
|---|---|---|---|
| Today (reproduced the committed build exactly) | 65 | 2,398,503 B | 872,375 B |
| Copied drawings (this design) | 65 | 2,425,414 B (+26,911, +1.1%) | 881,740 B (+9,365, +1.1%) |
| Depending on the package, 51 icons, named imports | 65 | 2,430,062 B (+31,559) | 881,865 B |

For the dependency option the import pattern matters. In a scratch Vite 8.4.1 (the project's version): 49 named imports from the package's barrel came to 41.7 KB raw (12 KB gzip); `import * as H` with `H[name]` came to 6.58 MB raw (1.48 MB gzip), alone over the 4 MB ceiling. #304's branch is at 79 files and 3.0 MB against the ceiling of 100 files and 4 MB, so the copy fits either way.

### Rejected

- **Add `@hugeicons/core-free-icons` as a dependency** (named imports, a renderer that converts names, a source guard against `import *`, a build guard for tree-shaking, a pinned version, a test against deprecated aliases). It works and costs about the same bytes (+31.6 KB), but adds the install, a 7.6 MB dev-server pre-bundle (first `astro dev` page load about 6 s in the test; the committed build and `build:dev` are unaffected) and the guard tests above, to keep 57 static drawings current. It is the first choice only if the human wants to pull Hugeicons updates (Q1).
- **A sprite or icon font of the whole set.** All 6,059 icons bundled came to 6.6 MB in the scratch build, alone over the ceiling; a font also can't take `stroke-width` per use.
- **`@hugeicons/react` through a wrapper.** It needs React to render; Solid 2 can't host it without adding React. Its work is turning this data into elements, which `buildSvg` does in 20 lines.
- **Keep Lucide.** No cost, but it doesn't do what was asked.
- **Draw the missing ones by hand.** None are missing; see the "near" rows.

## Slices

The project slices by user-visible flow, never by layer. This change can't be sliced by surface: every surface reads one record and one renderer, and half a swap shows two styles in one view. **Decided here: one PR**, about 1,300 changed lines by estimate (the prototype: `icons.tsx` diff 454 lines, the data file 840 lines, mostly path data copied once; plus 12 kit SVGs shrinking to one line each, the tests and the notice) and the rebuilt `src/app.html` and `src/app-assets/`.

If a smaller review is wanted, two PRs, each a whole flow: **slice 1** F1 and C1–C4 (the table, `icons.tsx`, the notice, the tests; the kit still shows Lucide for a while), then **slice 2** F2 (the 12 kit icons; adds the F2.1 test, so slice 1's test file doesn't carry it). Slice 2 depends on slice 1.

**Order against open work: after #304 merges.** It adds five Lucide entries to `icons.tsx` and the size test (C1), and edits `ui/app.tsx`, `kit/tabs.tsx` and the build output, so going first means conflicts and no size test. Rebuild the embedded app in the same commit (`npm run build`, commit `src/app.html` and `src/app-assets/`).

The PR shows before and after screenshots of the board, the Panel menu, the chat composer and the palette, and a contact sheet of old and new icons per key.

## Out of scope

- Agent logos and status glyphs, including Needs input.
- The landing site's own SVGs (`web/src/pages/index.astro`: GitHub mark, a spinner, a globe), the favicon, the tab bell badge (`sessions/bell.ts`).
- Text used as an icon (`×` in `welcome/view.tsx`, arrows in `sessions/keybar.tsx`, `⌘` in `files/pane.tsx`).
- Notices for Lucide (ISC) and Simple Icons (CC0). Nothing in the repo ships them today; raise separately.
- Removing the unused `search` and `forward` keys.
- Icons inside xterm, CodeMirror and the file-tree library (`@pierre/trees` draws its own).
- A weight per surface; Hugeicons Pro; animated icons.

## Open questions

1. **Copy the 57 drawings into the repo, or depend on `@hugeicons/core-free-icons`?** Same build size. Copying has no install cost, no guard tests and no alias risk, and can't pull updates; depending keeps the package's updates and a new icon is one import line. *Recommended: copy.* Everything above assumes it; the dependency variant is a smaller table plus the renderer and tests listed under Rejected.
2. **Does "all icons" include the kit's 12 inline icons?** If not, menus, selects and dialogs keep Lucide beside the new set, the Lucide credit stays in seven kit files, and the table belongs in `ui/`. *Recommended: yes (F2).*
3. **Stroke weight.** Hugeicons draws at 1.5, Lucide's is 2. On the contact sheet at 16 px, the app's usual size, 1.5 is clearly lighter than today and 1.75 is close. One constant, cheap to change after seeing screenshots. *Recommended: 1.75, to keep today's weight; 1.5 for the set as designed.*
4. **Accept the three nearest-match icons** (`sound` a speaker, `size` "Aa", `file` a page with one line), with no Lucide drawing kept and none drawn by hand? *Recommended: accept.*
5. **Leave the Needs input glyph as Lucide's circle-question-mark** so the five glyphs stay one family? *Recommended: leave it (C3); say if you want `HelpCircleIcon`.*

Decided in the body, change if you disagree: one PR (Slices); build after #304 (Slices); the notice covers Hugeicons only (Licence).

## Release notes

Every icon in the app except the agent logos and the status circles is now from Hugeicons, a lighter-line set, in the board, chat, palette, menus and dialogs.

## Evidence and what was not verified

Checked in this session: `npm view` for the package and the framework packages; the package installed in `/tmp` and its data read; all 57 mapped export names imported and found, none a `@deprecated` alias (`PulseIcon` was an alias of `Pulse01Icon`, so the canonical name is used); the build numbers above; contact sheets rendered and looked at for the 51 current icons, the 5 from #304 and `arrowDown`; the copied table rendered in a browser through the prototype's `buildSvg`, all 57 icons with a non-empty bounding box; F1.1–F1.4 hold on the prototype's data (a script over the 57 entries).

Not verified:

- The e2e suite (it needs a cargo build, the daemon and Chromium). The e2e claims come from reading the specs.
- The prototype did not convert the kit's 12 inline icons, so the size number is for the table and `icons.tsx` only.
- How the icons look inside the real app at each size and theme (only on the contact sheet).
- The demo page's own build size.
- Whether the human likes the icons; that is the gate's question.
