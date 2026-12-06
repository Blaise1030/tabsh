# Focus layout: the board as "what needs me, then the rest"

- Status: approved (2026-12-06)
- Tracker: [#259](https://github.com/Blaise1030/tabsh/issues/259)
- Areas: `web/src/app/board/` (`model.ts`, `view.tsx`), `web/src/app/settings/schema.ts`, `web/src/app/palette/pages.ts` and `palette.tsx`, `web/src/app/ui/app.tsx` (the Board button's icon and the drawer-seam fade), `web/src/app/welcome/steps.ts` (`viewChoice`), `docs/architecture.md`. Tests: `model.test.ts`, `settings/schema.test.ts`, `web/e2e/board.spec.ts`, `web/e2e/palette.spec.ts`
- Conventions read: [docs/architecture.md](../../architecture.md) (the `board/`, `palette/`, `ui/` and `welcome/` rows and its pure-files list), [testing.md](../../conventions/testing.md)

## Problem

With many agents running, you scan the board for the few cards that wait on you. Columns spread five statuses sideways. The list stacks five headings, and Backlog and In progress are open by default (`COLLAPSED_KEY` defaults to `["archived"]` in `web/src/app/board/view.tsx`), so Needs input and Completed sit under them.

- **Needs input**: the agent stopped and asks you something.
- **Completed**: the agent finished and its result waits for you to look at.

Both are "yours to act on"; every other status is not. T3 Code's sidebar shows the shape wanted: those cards fill the top with no headings, and the rest sits in groups pinned to the bottom (the request's screenshot, sketched below). This adds it as a third `boardLayout`, **focus**. It changes the web layout only: statuses, the daemon, hooks and the card menu are as they are.

```
┌ Focus ───────────────────────────┐
│ ? Tabbed panel redesign   Input  │ ← top: Needs input, then Completed,
│ ✓ Fix flaky test            1m   │   rows only, no heading, scrolls
│          …                       │
│ ─────────────────────────────────│
│ ◐ Working                 1   ⌄ +│ ← bottom: pinned, collapsible,
│ ◌ Backlog                 6   ⌄ +│   scrolls on its own if tall
│ ⊖ Settled                58   ›  │   (Settled starts folded)
└──────────────────────────────────┘
```

| Status | Focus place | Group name |
|---|---|---|
| Needs input, Completed | top list | none |
| Backlog | bottom | Backlog |
| In progress | bottom | Working |
| Archived | bottom | Settled |

Working and Settled are Focus-only display names, the words from the request. Filter queries, the card menu and the palette keep saying In progress and Archived.

## Flows

### F1: Switch to Focus
`you press the Board button or ⌘B, or pick it in the palette → the board shows the Focus layout`

- F1.1: Given the board shows the columns, when you press the Board button, then it shows the list; given the list, then focus; given focus, then the columns.
- F1.2: Given the board is shown, when you press ⌘B (`keyToggleBoard`), then it steps through the layouts as F1.1. Given a hidden board or an expanded drawer, it does what it does today (shows the board or returns from the drawer) and keeps the layout.
- F1.3: Given the palette's Tabs group, then it has three rows replacing today's single "Board layout" row: "Board layout: Columns", "Board layout: List", "Board layout: Focus". The shown one is hinted "Active"; picking one shows that layout.
- F1.4: Given you chose Focus, when you reload, then it is still Focus (`boardLayout: 'focus'`, saved on the daemon like the other two).
- F1.5: Given a stored `boardLayout` that is none of the three, when settings load, then the default (`list`) is used, as today.
- F1.6: Given Focus is shown, then the Board button wears the list's icon (builder's call to give it its own), and the drawer-seam fade treats Focus like the list.

### F2: See what needs you
`you open Focus → sees Needs input and Completed cards as one list at the top, no headings`

- F2.1: Given cards in every status, when Focus is shown, then the top holds exactly the Needs input and Completed cards: Needs input first, then Completed, each ordered by `statusAt` (the time in its status, whole seconds), newest first. Cards with the same `statusAt` go later-in-the-tab-order first, since a hook-moved card goes to the end of its column.
- F2.2: Each top row is the list layout's row (status glyph, name, note, tags, folder, agent, time in status). Clicking it opens the card in the drawer as in the other layouts.
- F2.3: Given a hook moves a card to Needs input or Completed while Focus is shown, then its row appears at the top of its group without a reload. Given a card leaves those statuses, its row leaves the top and appears in its new group.
- F2.4: Given no card is in either status, the top shows "Nothing needs you" instead of rows.
- F2.5: Given more top rows than fit, the top list scrolls on its own and the bottom groups stay on screen.

**Ordering is a deliberate difference from the list.** The list shows the tab order, where a hook-moved card goes to the end of its column. Focus puts the newest arrival first on top, so a card that just needs you is at the top. The bottom groups keep the tab order, as in the list (F3.1).

### F3: Park the rest
`you look at the bottom of Focus → sees Working, Backlog and Settled as collapsible groups with counts`

- F3.1: Given Focus is shown, then, pinned to the bottom of the board in this order, three groups: **Working** (In progress cards), **Backlog** (Backlog cards), **Settled** (Archived cards). Each is a heading (status glyph, name, count) over its rows, rows in the tab order.
- F3.2: Given a heading, when you click it (or press Enter or Space on it), then its rows fold or unfold. Backlog and Working start open and Settled starts folded (the existing default).
- F3.3: The fold state is the list layout's, one per status, kept in this browser in `tabsh.boardCollapsed` (not on the daemon): folding In progress in the list folds Working in Focus, and the other way round. It survives a reload.
- F3.4: Given the groups are tall, then the bottom stack is at most half the board's height and scrolls on its own; the top list takes the rest. Headings are not sticky.
- F3.5: Backlog and Working headings have the list's + (new Backlog card; new In progress card, which starts its agent). Settled has none, as Archived in the list. Their accessible names say "New card in Backlog" and "New card in Working".
- F3.6: Given a group is empty, its heading still shows with count 0.

### F4: Move cards between groups
`you open a card's menu in Focus → moves, archives or deletes it, and it lands in its new group`

- F4.1: Given a card in any group, when you open its menu (right-click, long-press, Shift+F10), then you get the same menu as in the other layouts. Picking a stage moves the card to the place the table above gives that status.
- F4.2: Given a Focus row, when you press and drag it, then it doesn't drag: Focus has no drag and drop (see Clarifications for why).
- F4.3: Given a card is archived from its menu, then it leaves the top or Working and is counted in Settled, which stays folded until you open it.

### F5: Filter and views
`you filter the board while Focus is shown → sees only matching cards, in the same places`

- F5.1: Given a filter or view is on, then the top and each group hold only the cards it matches, the counts count only those, and the chip and Filter button behave as in the other layouts.
- F5.2: Given the filter hides every card, then the top shows "Nothing needs you" and every count is 0; the chip still says why.

### F6: What doesn't change
- F6.1: Columns and list: same headings, drag and drop and defaults. Only the Board button's and ⌘B's step after the list changes (F1.1): it was columns, it is now focus. The two e2e that step through the layouts (`board.spec.ts`'s `the board shortcut steps through columns and a list` and `touch.spec.ts`'s phone test) are updated to the three-step cycle; the other e2e clicks of `#board-btn` open a hidden board, which keeps its layout, so they are unaffected.
- F6.2: Given a phone, Focus works as the list does (the open card in the drawer); it adds no phone rule.
- F6.3: The welcome tour keeps two choices. Given Focus is saved when "Show welcome" opens, `viewChoice` reads it as List (today it would read anything but list as kanban), and picking a choice there replaces Focus. Accepted.
- F6.4: Until the board is onboarded (`boardOnboarded` false), the board shows its setup screen in every layout, Focus included.

## Approach

**Picked: a third layout in the same `Board`, drawn by its own small component.** `boardLayout` gains `'focus'`. `Board` branches on the layout in the places that now read `=== 'list'`: its class selection, the `parts()` flat list, and the cycle in `toggleBoardLayout` and `cycleBoard`. For focus it draws `FocusBoard`: a flex column with a scrolling top list of the existing `Row`, above a bottom stack of three `FocusGroup`s. `FocusGroup` is the list heading with the kit's `Collapsible`, `StatusGlyph`, `NewCardButton` and the shared `collapsed` fold state (the `Column` component stays as it is, since it assumes `#board` is the one scroller: sticky headings, board-level fades, drop targets). Drag is turned off through one flag on `Row`'s frame. The pure parts, `focusRegions` and `nextLayout`, have unit tests.

Rejected: **extending `Column`** with focus flags: it already serves two layouts and would carry a third, with two scrollers it wasn't built for. Rejected: **a separate Focus screen and route**: it would copy rows, folds, filter and the card menu. Rejected: **Focus-only sort, pin or fold settings**: nothing in the request asks for them.

```ts
// web/src/app/settings/schema.ts (CHANGED, pure; test in schema.test.ts)
export const BOARD_LAYOUTS = ['columns', 'list', 'focus'] as const;
// The layout after `layout`, in BOARD_LAYOUTS order, wrapping.
export function nextLayout(layout: BoardLayout): BoardLayout;

// web/src/app/board/model.ts (NEW, pure; test in model.test.ts)
// Focus's places for the cards (already filtered): `top` is Needs input
// then Completed, each by `card.statusAt`, newest first; the others keep
// the order given (the tab order). Built on `group()`.
export function focusRegions<T extends { card: Card }>(
  items: T[],
): { top: T[]; backlog: T[]; working: T[]; settled: T[] };

// web/src/app/palette/pages.ts (CHANGED): `toggleBoardLayout` in the ctx
// is replaced by `setBoardLayout(layout: BoardLayout): void` and three rows.
// web/src/app/welcome/steps.ts (CHANGED): viewChoice('focus') is 'list'.
```

`docs/architecture.md` is updated where it names two layouts: the `board/` row (opens as a list; the Board button and ⌘B "switch between the columns and the list"; the palette's "Board layout switches between the two"; a Focus paragraph), the `ui/` row ("in columns and in the list"), the `welcome/` row, and the stale `view.ts` file name there for `view.tsx` where the row is touched anyway.

No `src/web/`, auth, CSP, file-access or process change: the `security-review` skill doesn't apply.

## Out of scope

- A Focus-only filter, sort, pin, fold-default or notification setting.
- Drag and drop in Focus.
- A third choice in the welcome tour.
- Any daemon, status, hook or CLI change.
- Focus for the tab strip or the terminals-only workspace.

## Open questions

None. Builder's calls: the wording of "Nothing needs you", a distinct Board button icon for Focus, and the row's look within the list row's styles.

## Clarifications

- Q: Where do Backlog cards go? → A: Their own Backlog group, below Working (the order was changed to Working, Backlog, Settled after the first approval).
- Q: How do the Board button and ⌘B move between layouts? → A: Cycle columns → list → focus.
- Q: Where do the bottom groups sit? → A: Pinned to the bottom, the top list scrolling above them.
- Assumed, not asked: Backlog and Working start open (the list's default, shared, F3.3), so a long Working group can use up to half the board; the shared default was kept so the two layouts never disagree on a fold. No drag and drop in Focus: the top isn't a status, so a partly working drag would mislead, and the menu moves cards. The top is newest-first (F2). Say if any of these is wrong.

## Release notes

New **Focus** layout for the board: the cards that need you (Needs input and Completed) fill the top, and Working, Backlog and Settled are groups at the bottom. Switch layouts with the Board button, ⌘B or the palette.
