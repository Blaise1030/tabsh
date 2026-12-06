# Focus layout: slice plan

- Status: approved (2026-12-07)
- Spec: [2026-12-06-focus-layout-design.md](../specs/2026-12-06-focus-layout-design.md)
- Parent: [#259](https://github.com/Blaise1030/tabsh/issues/259)

One slice. The spec is one flow family on one component (`view.tsx`), and a split would merge a Focus with only its top list (Backlog, In progress and Archived cards shown nowhere) onto `main` while the Board button already cycles into it. The slice ends with `npm run check`, `npm run lint`, `npm test`, `npm run build` (committing the rebuilt `src/app.html` and `src/app-assets/`) and the board e2e ([verification.md](../../conventions/verification.md)).

Criteria coverage: all 26 spec criteria (F1.1, F1.2, F1.3, F1.4, F1.5, F1.6, F2.1, F2.2, F2.3, F2.4, F2.5, F3.1, F3.2, F3.3, F3.4, F3.5, F3.6, F4.1, F4.2, F4.3, F5.1, F5.2, F6.1, F6.2, F6.3, F6.4) are in Slice 1, none elsewhere.

## Slice 1: See what needs you in Focus, and park the rest

- Tracker: [#260](https://github.com/Blaise1030/tabsh/issues/260)
- Depends on: none
- Flow: you press the Board button, ⌘B or pick Focus in the palette → the board shows Needs input and Completed cards on top, and Backlog, Working and Settled as groups at the bottom
- Acceptance criteria:
  - F1.1: Given the board shows the columns, when you press the Board button, then it shows the list; given the list, then focus; given focus, then the columns.
  - F1.2: Given the board is shown, when you press ⌘B (`keyToggleBoard`), then it steps through the layouts as F1.1. Given a hidden board or an expanded drawer, it does what it does today (shows the board or returns from the drawer) and keeps the layout.
  - F1.3: Given the palette's Tabs group, then it has three rows replacing today's single "Board layout" row: "Board layout: Columns", "Board layout: List", "Board layout: Focus". The shown one is hinted "Active"; picking one shows that layout.
  - F1.4: Given you chose Focus, when you reload, then it is still Focus (`boardLayout: 'focus'`, saved on the daemon like the other two).
  - F1.5: Given a stored `boardLayout` that is none of the three, when settings load, then the default (`list`) is used, as today.
  - F1.6: Given Focus is shown, then the Board button wears the list's icon (builder's call to give it its own), and the drawer-seam fade treats Focus like the list.
  - F2.1: Given cards in every status, when Focus is shown, then the top holds exactly the Needs input and Completed cards: Needs input first, then Completed, each ordered by `statusAt` (the time in its status, whole seconds), newest first. Cards with the same `statusAt` go later-in-the-tab-order first, since a hook-moved card goes to the end of its column.
  - F2.2: Each top row is the list layout's row (status glyph, name, note, tags, folder, agent, time in status). Clicking it opens the card in the drawer as in the other layouts.
  - F2.3: Given a hook moves a card to Needs input or Completed while Focus is shown, then its row appears at the top of its group without a reload. Given a card leaves those statuses, its row leaves the top and appears in its new group.
  - F2.4: Given no card is in either status, the top shows "Nothing needs you" instead of rows.
  - F2.5: Given more top rows than fit, the top list scrolls on its own and the bottom groups stay on screen.
  - F3.1: Given Focus is shown, then, pinned to the bottom of the board in this order, three groups: **Backlog** (Backlog cards), **Working** (In progress cards), **Settled** (Archived cards). Each is a heading (status glyph, name, count) over its rows, rows in the tab order.
  - F3.2: Given a heading, when you click it (or press Enter or Space on it), then its rows fold or unfold. Backlog and Working start open and Settled starts folded (the existing default).
  - F3.3: The fold state is the list layout's, one per status, kept in this browser in `tabsh.boardCollapsed` (not on the daemon): folding In progress in the list folds Working in Focus, and the other way round. It survives a reload.
  - F3.4: Given the groups are tall, then the bottom stack is at most half the board's height and scrolls on its own; the top list takes the rest. Headings are not sticky.
  - F3.5: Backlog and Working headings have the list's + (new Backlog card; new In progress card, which starts its agent). Settled has none, as Archived in the list. Their accessible names say "New card in Backlog" and "New card in Working".
  - F3.6: Given a group is empty, its heading still shows with count 0.
  - F4.1: Given a card in any group, when you open its menu (right-click, long-press, Shift+F10), then you get the same menu as in the other layouts. Picking a stage moves the card to the place the table above gives that status.
  - F4.2: Given a Focus row, when you press and drag it, then it doesn't drag: Focus has no drag and drop (see Clarifications for why).
  - F4.3: Given a card is archived from its menu, then it leaves the top or Working and is counted in Settled, which stays folded until you open it.
  - F5.1: Given a filter or view is on, then the top and each group hold only the cards it matches, the counts count only those, and the chip and Filter button behave as in the other layouts.
  - F5.2: Given the filter hides every card, then the top shows "Nothing needs you" and every count is 0; the chip still says why.
  - F6.1: Columns and list: same headings, drag and drop and defaults. Only the Board button's and ⌘B's step after the list changes (F1.1): it was columns, it is now focus. The two e2e that step through the layouts (`board.spec.ts`'s `the board shortcut steps through columns and a list` and `touch.spec.ts`'s phone test) are updated to the three-step cycle; the other e2e clicks of `#board-btn` open a hidden board, which keeps its layout, so they are unaffected.
  - F6.2: Given a phone, Focus works as the list does (the open card in the drawer); it adds no phone rule.
  - F6.3: The welcome tour keeps two choices. Given Focus is saved when "Show welcome" opens, `viewChoice` reads it as List (today it would read anything but list as kanban), and picking a choice there replaces Focus. Accepted.
  - F6.4: Until the board is onboarded (`boardOnboarded` false), the board shows its setup screen in every layout, Focus included.
- End-to-end tests, as separate named tests. Cards are seeded through the API (`PATCH /api/sessions/{id}/status`, a trivial command, about a dozen at most, in a short viewport set with `page.setViewportSize`, not dozens of shells). Focus tests scope to `#board.focus`:
  1. `board.spec.ts`, *the board shortcut steps through columns, a list and focus*: the existing cycle test, now three steps by the Board button and by ⌘B; a reload stays on Focus; a stored unknown layout opens as the list; `#board` has class `focus` (not `list`), the Board button wears the list icon, and the drawer-seam fade is off in Focus as in the list (F1.1, F1.2, F1.4, F1.5, F1.6, F6.1). Before onboarding, Focus shows the setup screen (F6.4).
  2. `palette.spec.ts`, *the palette has a row per board layout*: three rows replace "Board layout", the shown one hinted Active, picking one shows that layout (F1.3).
  3. `touch.spec.ts`, *a phone has no tab mode: the board as columns, a list or focus*: the existing test updated to the three-step cycle (`['list','focus','columns']` from a list start), telling focus from columns by the `focus` class; the open card shows in the drawer (F6.2).
  4. `board.spec.ts`, *Focus lists Needs input then Completed on top, newest first*: cards in every status; a top row shows its glyph, name, note, tags, folder, agent and time, and a click opens the drawer; the Needs input cards come before the Completed ones (the newest-first order and its same-second tie-break are the unit test's, since `status_at` has one-second resolution); a hook-style PATCH into Needs input adds a row at the top without a reload, and one out moves it to its group; with none, "Nothing needs you" shows; with more rows than fit, the top scrolls while the three group headings stay on screen (F2.1–F2.5).
  5. `board.spec.ts`, *Focus parks Backlog, Working and Settled in folding groups*: headings in order with counts, 0 for an empty one, Settled folded, none sticky; fold Working and open Settled, reload, same; fold In progress in the list and Working is folded in Focus; opening Settled shows its rows' tags and folder fitted (the rows are measured on first open); + on Backlog and Working by accessible name and none on Settled; with enough In progress cards the stack stays within half the board and scrolls (F3.1–F3.6).
  6. `board.spec.ts`, *Focus moves cards through the menu, never by drag*: right-click a Needs input card and pick In progress, it appears under Working; Archive a Working card, Settled's count rises and it stays folded; the menu stays pinned to its row and closes when the row scrolls out of the top list or the stack; no top row or group row is `draggable` (F4.1–F4.3).
  7. `board.spec.ts`, *Focus applies a view's filter to the top and the groups*: a `tag:` view shrinks the top, the groups and the counts; one matching nothing shows "Nothing needs you", zeros and the chip (F5.1, F5.2).
  F6.3 is the unit test below.
- Unit tests: `settings/schema.test.ts` (the three layouts; a stored `focus` kept, others dropped; `nextLayout` steps and wraps) for F1.1, F1.2, F1.4, F1.5; `board/model.test.ts` (`focusRegions`: each status to its place, Needs input before Completed, `statusAt` newest first, equal `statusAt` later-in-tab-order first, tab order kept in the groups, empty groups as empty arrays, a filtered input counted as given) for F2.1, F2.3, F3.1, F3.6, F4.3, F5.1, F5.2; `welcome/steps.test.ts` (extends its `viewChoice` tests: `'focus'` is `'list'`) for F6.3. The other criteria are DOM behaviour, proved by the end-to-end tests.
- Touches: `web/src/app/settings/schema.ts`, `web/src/app/board/model.ts`, `web/src/app/board/view.tsx` (see Builds), `web/src/app/board/move-menu.tsx` (its pin and close follow the new scrollers), `web/src/app/palette/pages.ts` and `palette.tsx`, `web/src/app/ui/app.tsx`, `web/src/app/welcome/steps.ts`, `web/e2e/board.spec.ts`, `palette.spec.ts`, `touch.spec.ts`, `docs/architecture.md` (the `board/`, `ui/` and `welcome/` rows; `board/model.ts` added to its pure-files list), embedded app rebuild.
- Builds: `nextLayout`, `focusRegions`; in `view.tsx`, `FocusBoard` (a top list and a bottom stack, each a scroller carrying `.board-cards` so the card menu pins to it, and each observed for resizes as `Column` does for its rows), `FocusGroup` keeping `.board-col[data-status]`, `.col-toggle` and `.col-count`, and the list heading's fold trigger with its count and + extracted as one shared `GroupHeading` that `Column` and `FocusGroup` both use (no second copy to drift); `CardFrame` gets a flag that turns its drag off (`Row` passes it); `#board` gets a `focus` class beside today's `list`, and the drawer-seam selector in `ui/app.tsx` names both; the palette's three rows and `setBoardLayout`, with `toggleBoardLayout` deleted and `cycleBoard` using `nextLayout`.
- Owner: one maintainer · Shared seams: `view.tsx`, `ui/app.tsx`.
- Not in this slice: drag and drop, a Focus-only setting, a landing-page or demo-query for Focus.
- Done when: every criterion above has a passing test, the end-to-end tests pass, the required checks are green, and the PR links this item.

## Deployment

Merge only: merging a PR into `main` deploys nothing by itself and there are no manual steps (no migrations, config or flags), as the SDLC doc's Deployment rule states.
