# Board rows: two lines, details in a hovercard

- Status: approved (2026-12-10)
- Tracker: none yet (filed with the plan)
- Areas: `web/src/app/board/` (`Row` and `PrBadges` in `view.tsx`, `model.ts`, a new `row-hovercard.tsx`), `web/src/app/kit/` (a new `hover-card.tsx`), `web/src/app/ui/app.tsx` (mounts the hovercard host), `web/e2e/board.spec.ts`
- Prototype: [docs/superpowers/demos/2026-12-10-board-row-layouts.html](../demos/2026-12-10-board-row-layouts.html), layout G (picked 2026-12-10)

**Terms**
- **Row:** a card as the board's list layout and the Focus board draw it (`Row`, `web/src/app/board/view.tsx:416`).
- **Focus board:** the board layout that groups cards by what needs you (`FocusBoard`, `view.tsx:1037`). It draws rows too.
- **Column card:** a card in the kanban layout (`Card`, same file).
- **Card menu:** the right-click / long-press menu (`card-menu.ts`, items in `move-menu.tsx`).
- **Pull requests tab:** the panel tab that lists all of a card's PRs (`web/src/app/panel/pr.tsx`).
- **Status glyph:** the small status icon (`glyph`, `ui/icons.tsx`).
- **PR error:** the last failed Create PR message (`Card.prError`, worktree cards only).
- **Cleanup note:** why a worktree was kept or is missing after merge cleanup (`Card.cleanupNote`, worktree cards only).

## Problem

A row repeats itself. Today it shows, on one line that wraps when it runs out of room (`view.tsx:433-485`): project badge, project name, title, note, tags, folder name, PR badges, status glyph, status name, age and agent icon. For a typical card the same fact appears several times:

- **Project, 3 times:** badge, name, and the folder, whose name is usually the project's.
- **Status, up to 4 times:** a spinner glyph at the start of the title (`✳`, from Claude Code's terminal title, which the daemon passes through as the card's title, `src/board/mod.rs:1074`), the note ("Claude is waiting for your input", Claude Code's notification text, sent by its hook), the status glyph with its name, and the agent icon.

The row reads as crowded (user screenshot, 2026-12-09). The title, the one thing that tells cards apart, competes with eight other items.

## Flows

F1.8 removes details from the row that only the hovercard (F2) shows again, so F1 and F2 ship in the same slice. F3–F5 can follow as later slices.

### F1: A row shows two lines
`user opens the board in list layout or Focus → sees each card as two short lines: what it is, then what's happening`

Acceptance criteria:
- F1.1: Given a card, then line 1 of its row shows, in order: the status glyph, the project badge, the title, and the age (`now`, `2m`, `1h`, `3d`, from today's `since`).
- F1.2: Given a card whose title starts with one of `✳ ✶ ✻ ✽ ✢` or a Braille character (U+2800–U+28FF), followed by a space, then the row and the hovercard show the title without that glyph and space. The stored name is unchanged. Stripping at render time keeps this a web-only change; normalising titles in the daemon is out of scope.
- F1.3: Given a card, then line 2 shows the first of these that is present: the PR error (in the destructive colour), the note, the cleanup note, or the status name in its status colour.
- F1.4: Given a `needs_input` card whose note is exactly "Claude is waiting for your input" (Claude Code's notification) or "Agent finished its turn" (written by the daemon, `src/board/mod.rs:472`), then line 2 treats the note as absent, so F1.3 falls through to the next item. The hovercard still shows the note.
- F1.5: Given a card holding one PR, then line 2 ends with a PR mark reading `#<number>`; holding two or more, the mark reads the count. Its colour is the open colour if any PR is open, else the merged colour if any is merged, else the closed colour. A card holding none shows no mark.
- F1.6: Given a card with tags, then line 2 ends with one dot per tag in the tag's colour, and hovering the dots lists the tag names (`title`). A card without tags shows no dots.
- F1.7: Given the cards the board currently shows (after the filter) come from two or more agent types, then line 1 shows each card's agent icon after the age; otherwise no row shows it.
- F1.8: Then no row shows the project name, the folder, the status name next to the glyph, or the full PR badges. Those move to the hovercard (F2).
- F1.9: Given a title or line 2 longer than the row, then it is cut off with an ellipsis on one line; the row never wraps to a third line.
- F1.10: The row still opens its session on click and Enter, opens the card menu on right-click, long-press and Shift+F10, and drags between groups, as today.

### F2: Hovering a row shows its details
`user rests the pointer on a row → sees a card with everything about it`

Acceptance criteria:
- F2.1: Given a pointer that supports hover, when it rests on a row for 400 ms, then a hovercard opens below the row (above it when there's no room below), without moving focus.
- F2.2: Given an open hovercard, when the pointer moves to another row, then the hovercard switches to that row at once.
- F2.3: Given an open hovercard, when the pointer moves from the row into the hovercard, then it stays open; when the pointer leaves both, then it closes after 120 ms.
- F2.4: The hovercard shows, top to bottom:
  1. the status glyph, name and age; the project badge and name;
  2. the full title (F1.2 applied), wrapped, not cut off;
  3. the note, the cleanup note and the PR error, each in full, when present;
  4. labelled rows: **Folder** (the full path, `~` for home), **Branch** (worktree cards only, `Card.branch`), **Agent** (icon and name, when the card has one), **PRs** (F4, when it holds any), **Tags** (tag badges, when it has any);
  5. the actions (F5).
- F2.5: Given an open hovercard, when the board scrolls, a drag starts, or the card menu opens, then the hovercard closes.
- F2.6: Given a touch screen (no hover), then no hovercard opens; tap and long-press behave as today.

### F3: Opening the hovercard from the keyboard
`user tabs to a row and presses Space → sees the same hovercard and can tab through it`

Acceptance criteria:
- F3.1: Given a focused row, when the user presses Space, then the hovercard opens for that row and focus moves to its first control.
- F3.2: Given a hovercard opened with Space, when the user presses Esc, then it closes and focus returns to the row.
- F3.3: Given a focused row, when focus merely arrives on it (Tab, arrow keys), then no hovercard opens.
- F3.4: The hovercard is a non-modal dialog labelled with the card's title. Tab moves through its controls. Tabbing past the last control, or Shift+Tab before the first, closes it and returns focus to the row.

### F4: PR badges in the hovercard
`user clicks a PR badge in the hovercard → the session opens on its Pull requests tab; ⌘-click or ↗ opens GitHub`

Acceptance criteria:
- F4.1: Given a card holding PRs, then the hovercard's PRs row shows one badge per PR, in added order, each reading `#<number> <State>` in its state colour (as `PrBadges` draws today), followed by a `↗` part.
- F4.2: When the user clicks a badge's label with no modifier, then the card's session opens with its Pull requests tab selected, and the hovercard closes.
- F4.3: When the user ⌘-clicks, Ctrl-clicks or middle-clicks a badge's label, then the PR's GitHub URL opens in a new browser tab and the app does not navigate.
- F4.4: When the user clicks a badge's `↗`, then the PR's GitHub URL opens in a new browser tab. The `↗` has the accessible name "Open #<number> on GitHub".
- F4.5: No click on a badge also triggers the row's own click (open session) or drag.
- F4.6: Column cards' PR badges behave as today: a click opens GitHub.

### F5: Actions in the hovercard
`user clicks Open, Rename or Archive (Restore) in the hovercard → the same thing happens as from the card menu`

Acceptance criteria:
- F5.1: The hovercard ends with Open, Rename and Archive buttons. Open shows "↵", because Enter on a row opens it; the others show no key hint, as the card menu shows none.
- F5.2: When the user presses Open, then the session opens as a row click does.
- F5.3: When the user presses Rename, then the palette opens on the card's name, as the card menu's Rename… does (`go({ palette: 'rename:<id>' })`).
- F5.4: When the user presses Archive, then the card moves to Archived, as the card menu's Archive does. An archived card's hovercard shows Restore instead, which moves it to Backlog, as the menu's Restore does.
- F5.5: After any action, the hovercard closes.

### F6: What stays the same
`user uses the kanban layout or the card menu → sees what they see today`

Acceptance criteria:
- F6.1: Given the kanban layout, then column cards are unchanged.
- F6.2: Given the card menu, then its items and behaviour are unchanged.

## Approach

- **Hovercard:** use the kit's hovercard (`@ui-sdk/solid/hover-card`), re-exported from a new `kit/hover-card.tsx` the way `kit/popover.tsx` wraps its popover. Following `docs/architecture.md:157`, one `RowHovercardHost` is mounted by `ui/app.tsx` and opened with `createHoverCardController<Session>()`. Each row is a trigger with its session as the payload. The kit supplies positioning, the hover timers and the switch between rows (F2.2), and closes on Esc and outside press. The host adds the rest:
  - **Trigger on the row:** the kit's trigger is a link by default. The host spreads only its hover handlers onto `CardFrame`'s `<article>`, so the row keeps its own click, keys, drag and `aria-haspopup="menu"` for the card menu.
  - **Delays:** `delay` 400 and `closeDelay` 120 (the kit's defaults are 600 and 300).
  - **No open on focus:** cancels opens whose reason is `trigger-focus` (F3.3).
  - **Space:** `controller.open({ payload, anchor: row })`, then moves focus to the first control (F3.1).
  - **Dialog:** `role="dialog"` and `aria-label` set to the title on the content; the kit's content has no role (F3.4).
  - **Extra closes:** closes on board scroll, `dragstart` and the card menu opening (F2.5); the kit closes on none of these.
- **Row:** rebuilt in place for F1. The row's own measuring and tag-overflow code (`fitRowEnd`, `ROW_NOTE`, the row branch of `tagBox`, `layoutTags`, `paintPill`, `openTagPop`, `bindTagPop`) is removed, because F1.6's dots and the hovercard replace it. Column cards' `tagBox` stays.
- **PR badges:** `PrBadges` gains an optional `onOpen` handler. When it's set (in the hovercard), a plain click calls it and the badge grows a `↗` link (F4). Without it (column cards), badges behave as today.
- **Pure rules** go in the existing `web/src/app/board/model.ts`, with unit tests in `model.test.ts`: the displayed title (F1.2), what line 2 shows (F1.3, F1.4), the PR mark (F1.5, built on today's `boardPrBadges`), and whether agent icons show (F1.7). The folder path reuses `shortPath`.

```ts
// web/src/app/board/model.ts (CHANGED: new exports)
export function displayTitle(name: string): string;
export function rowLine2(card: Card): { kind: 'pr-error' | 'note' | 'cleanup' | 'status'; text: string };
export function prMark(prs: readonly CardPr[]): { label: string; state: PrState } | null; // PrState from worktree.ts
export function showAgentIcons(agents: Iterable<string | undefined>): boolean;

// web/src/app/kit/hover-card.tsx (NEW): re-exports HoverCard parts and createHoverCardController
// web/src/app/board/row-hovercard.tsx (NEW): RowHovercardHost, and the controller rows use
// web/src/app/board/view.tsx (CHANGED): Row draws F1 and is a hovercard trigger; Space opens it
```

Rejected:
- **Hand-built popup like `openTagPop`:** it would rebuild delays, positioning and dismissal the kit already provides, and it breaks the one-host rule for shared popups.
- **Rendering the column `Card` inside the hovercard:** it's a draggable, clickable frame without the full path or actions, so it would need forking anyway.

**Tests that assert today's row and change:**
- `board.spec.ts:603-610` (Focus row: `.row-note`, `.row-folder`, `.card-agent`): rewritten for F1 and the hovercard.
- `board.spec.ts:698-706` (archived group: `.row-folder` measured, `.row-end .card-tags` fits): rewritten for F1.6, since measuring goes away.
- `board.spec.ts:961-970` (list row: project name, `Backlog` status name, `.row-folder`, `.card-agent`): rewritten for F1 and the hovercard.

Other `.board-row` uses in `board.spec.ts` and `touch.spec.ts:120` only locate rows and don't change.

**New end-to-end tests, one per flow:**
- F1: a row's two lines, with the echo note hidden and the spinner stripped.
- F2: the hover delay, switching rows, and the fields.
- F3: Space, Esc and focus return; focus alone doesn't open.
- F4: a plain click opens the Pull requests tab; ⌘-click and `↗` open a new page.
- F5: Rename opens the palette; Archive and Restore.
- F6: a column card's PR badge still links to GitHub.

## Out of scope

- Column cards (kanban layout).
- Model and start time in the hovercard: the board doesn't have them today.
- Picking one PR inside the Pull requests tab: the tab lists all of a card's PRs, so F4.2 opens the tab, not a single PR.
- Normalising titles in the daemon (F1.2 strips at render time).
- A setting to switch back to the one-line row.

## Open questions

None. Decided 2026-12-10:
- Space opens the hovercard; focus alone doesn't.
- Open, Rename and Archive stay in the hovercard.
- Only the two known agent texts count as a note that repeats the status.
- The agent icon shows only when more than one agent type is on the board.
- No hovercard on touch.
- No new data (the hovercard shows only fields the board already has).

## Release notes

Board rows are now two quiet lines: status, project, title and age, then what's happening. Hovering a row, or pressing Space on it, shows everything else: the full title and note, folder path, agent, PRs and tags, with Open, Rename and Archive. Clicking a PR there opens the card's Pull requests tab; ⌘-click opens it on GitHub.
