# Board rows: two lines, details in a hovercard: slice plan

- Status: draft
- Spec: [docs/superpowers/specs/2026-12-10-board-row-two-line-design.md](../specs/2026-12-10-board-row-two-line-design.md)
- Parent: (filed on approval)

```mermaid
graph LR
  S1["S1: two-line rows + hovercard on hover"] --> S3["S3: PR badges open the Pull requests tab"]
  S1 --> S4["S4: Open, Rename, Archive in the hovercard"]
  S4 --> S2["S2: hovercard from the keyboard"]
```

S1 is the walking skeleton. S3 and S4 run in parallel once S1 merges, or branch from S1's branch while its PR is open ([branching.md](../../conventions/branching.md)). S2 waits for S4: F3.1 focuses the hovercard's first control, and only S4's buttons guarantee every hovercard has one.

**Merge order and shared files:** S1, then S4 and S3 (either order), then S2. All slices edit `row-hovercard.tsx`, `view.tsx`, `board.spec.ts` and the embedded build (`src/app.html`, `src/app-assets/`). Each slice rebases onto the one merged before it and rebuilds the embedded assets after rebasing ([verification.md](../../conventions/verification.md)).

## Slice 1: See a card as two lines, and its details on hover

- Tracker: (filed on approval)
- Depends on: none
- Flow: user opens the board in list layout or Focus → sees each card as two short lines, and resting the pointer on one shows a card with everything about it
- Acceptance criteria:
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
  - F6.1: Given the kanban layout, then column cards are unchanged.
  - F6.2: Given the card menu, then its items and behaviour are unchanged.
- End-to-end test: `web/e2e/board.spec.ts`:
  1. Make a `needs_input` card titled `✳ Row me` with note "Claude is waiting for your input", a tag and one attached PR; switch to the list layout. Line 1 reads glyph, badge, `Row me`, age; line 2 reads "Needs input", `#<n>`, one dot; no project name, folder or agent icon.
  2. Hover the row: after ~400 ms the hovercard shows the status, project, full title, the note, Folder (full path), Tags and PRs. Move to a second row: the hovercard switches at once. Leave both: it closes.
  3. Scroll the board with it open: it closes. Start a drag: it closes.
  4. Switch to kanban: the column card is unchanged (its `.card-project` and `.card-status-name` still show).
  5. Rewrite `board.spec.ts:603-610`, `:698-706` and `:961-970` for F1 (they assert today's row).
  - `web/e2e/touch.spec.ts`: on a touch device, tapping a row opens it and no hovercard appears (F2.6).
  - **F6.2:** the existing card-menu tests stay green unchanged: `board.spec.ts` "a card is renamed from its menu" (:164), "Focus moves cards through the menu" (:763, Shift+F10 on a row), "a card menu opens on right-click or from the keyboard" (:1039).
  - **Checked, unchanged:** phone tests (`touch.spec.ts`, `dialogs.spec.ts`, `kit.spec.ts`) open in the list layout and so draw the new rows, but none asserts row contents.
- Unit tests (`web/src/app/board/model.test.ts`): F1.2 (`displayTitle`), F1.3 and F1.4 (`rowLine2`), F1.5 (`prMark`), F1.7 (`showAgentIcons`). The other S1 criteria are layout and interaction, proven by the end-to-end test.
- Touches: `web/src/app/board/view.tsx` (`Row`, removal of the row's tag-overflow and measuring code), `web/src/app/board/card-menu.ts` (closes the hovercard when the menu opens, F2.5), `web/src/app/board/model.ts`, `web/src/app/kit/hover-card.tsx` (new), `web/src/app/board/row-hovercard.tsx` (new), `web/src/app/ui/app.tsx`, `web/e2e/board.spec.ts`, `web/e2e/touch.spec.ts`, `src/app.html` and `src/app-assets/` (rebuilt)
- Builds: `displayTitle`, `rowLine2`, `prMark`, `showAgentIcons`; `kit/hover-card.tsx`; `RowHovercardHost` with the 400/120 ms delays, no open on focus, and closing on scroll, drag and card-menu open. F2.5 can't wait for a later slice: without it the hovercard stays open while a card is dragged. PR badges render with today's `PrBadges` (links to GitHub) until S3.
- **Spike first (before writing the row):** the kit's trigger slot hands over pointer, focus and keydown handlers and a `bind` as one set (`@ui-sdk/core/dist/foundation/popups/popup-slots.js:85-102`); there's no hover-only subset. Attach it with `HoverCardTrigger`'s `render` onto `CardFrame`, keeping or dropping the trigger's keydown on purpose, and confirm the row still opens on Enter, opens the card menu on Shift+F10, keeps `aria-haspopup="menu"`, and passes the kit's dev-only accessible-name check (`checkName`) without a console warning. If it can't, stop and bring the trade-off back before building.
- Removes: `fitRowEnd`, `layoutTags`, `paintPill`, `openTagPop`, `bindTagPop`, `ROW_NOTE`; `fittingCount` and `clippedTooltip` in `model.ts` and their tests in `model.test.ts` (no other callers); `tagBox` keeps only the column card's form.
- Owner: maintainer · Shared seams: `row-hovercard.tsx`, `view.tsx`, `board.spec.ts`, embedded build (S2, S3, S4 build on them)
- Not in this slice: Space and dialog focus (S2), in-app PR click (S3), action buttons (S4)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 2: Open the hovercard from the keyboard

- Tracker: (filed on approval)
- Depends on: S1, S4
- Flow: user tabs to a row and presses Space → sees the same hovercard and can tab through it
- Acceptance criteria:
  - F3.1: Given a focused row, when the user presses Space, then the hovercard opens for that row and focus moves to its first control.
  - F3.2: Given a hovercard opened with Space, when the user presses Esc, then it closes and focus returns to the row.
  - F3.3: Given a focused row, when focus merely arrives on it (Tab, arrow keys), then no hovercard opens.
  - F3.4: The hovercard is a non-modal dialog labelled with the card's title. Tab moves through its controls. Tabbing past the last control, or Shift+Tab before the first, closes it and returns focus to the row.
- End-to-end test: `web/e2e/board.spec.ts`: Tab to a row: no hovercard. Press Space: the hovercard opens as a dialog named by the title, focus is on its first control. Tab past the last control: it closes and focus is on the row. Space again, then Shift+Tab from the first control: it closes, focus on the row. Space, then Esc: it closes, focus on the row.
- Unit tests: none: F3.1–F3.4 are focus and keyboard behaviour, proven end to end.
- Touches: `web/src/app/board/row-hovercard.tsx`, `web/src/app/board/view.tsx` (`CardFrame` Space key), `web/e2e/board.spec.ts`, `src/app.html` and `src/app-assets/` (rebuilt)
- Builds: Space opens the shared hovercard against the row and moves focus in; the dialog role and label; focus returns to the row on Esc, Tab out and Shift+Tab out.
- Owner: maintainer · Shared seams: `row-hovercard.tsx`, `view.tsx`, `board.spec.ts`, embedded build (S1, S3, S4)
- Not in this slice: none
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 3: Click a PR in the hovercard to open its Pull requests tab

- Tracker: (filed on approval)
- Depends on: S1
- Flow: user clicks a PR badge in the hovercard → the session opens on its Pull requests tab; ⌘-click or ↗ opens GitHub
- Acceptance criteria:
  - F4.1: Given a card holding PRs, then the hovercard's PRs row shows one badge per PR, in added order, each reading `#<number> <State>` in its state colour (as `PrBadges` draws today), followed by a `↗` part.
  - F4.2: When the user clicks a badge's label with no modifier, then the card's session opens with its Pull requests tab selected, and the hovercard closes.
  - F4.3: When the user ⌘-clicks, Ctrl-clicks or middle-clicks a badge's label, then the PR's GitHub URL opens in a new browser tab and the app does not navigate.
  - F4.4: When the user clicks a badge's `↗`, then the PR's GitHub URL opens in a new browser tab. The `↗` has the accessible name "Open #<number> on GitHub".
  - F4.5: No click on a badge also triggers the row's own click (open session) or drag.
  - F4.6: Column cards' PR badges behave as today: a click opens GitHub.
- End-to-end test: `web/e2e/board.spec.ts` (PRs attached through the route the card-PR tests use, `web/e2e/card-prs.spec.ts`): hover a row with two PRs; each badge reads `#<n> <State>` with a `↗` named "Open #<n> on GitHub". Click a label: the session opens with the Pull requests tab selected and the hovercard is gone. ⌘-click a label: a new page opens at the PR URL and the app's URL is unchanged. Click `↗`: a new page opens at the PR URL. Neither click opened the session underneath. On a kanban card, clicking a badge still opens a new page at the PR URL (F4.6).
- Unit tests: none: F4.1–F4.6 are click routing, proven end to end.
- Touches: `web/src/app/board/view.tsx` (`PrBadges` gains `onOpen`), `web/src/app/board/row-hovercard.tsx`, `web/e2e/board.spec.ts`, `src/app.html` and `src/app-assets/` (rebuilt)
- Builds: `PrBadges`' optional `onOpen` and its `↗` link. `onOpen` opens the card's session with the panel's Pull requests tab selected through the router (`go`, with the session as `tab` and `panel: 'pr'`); confirm that place shows the panel on desktop and phone before relying on it.
- Owner: maintainer · Shared seams: `row-hovercard.tsx`, `view.tsx`, `board.spec.ts`, embedded build (S1, S2, S4)
- Not in this slice: action buttons (S4)
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Slice 4: Open, rename or archive a card from its hovercard

- Tracker: (filed on approval)
- Depends on: S1
- Flow: user clicks Open, Rename or Archive (Restore) in the hovercard → the same thing happens as from the card menu
- Acceptance criteria:
  - F5.1: The hovercard ends with Open, Rename and Archive buttons. Open shows "↵", because Enter on a row opens it; the others show no key hint, as the card menu shows none.
  - F5.2: When the user presses Open, then the session opens as a row click does.
  - F5.3: When the user presses Rename, then the palette opens on the card's name, as the card menu's Rename… does (`go({ palette: 'rename:<id>' })`).
  - F5.4: When the user presses Archive, then the card moves to Archived, as the card menu's Archive does. An archived card's hovercard shows Restore instead, which moves it to Backlog, as the menu's Restore does.
  - F5.5: After any action, the hovercard closes.
- End-to-end test: `web/e2e/board.spec.ts`: hover a row: Open (with `↵`), Rename and Archive show. Open: the session opens. Rename: the palette opens on the card's name. Archive: the card moves to Archived; its hovercard there shows Restore, which moves it to Backlog. The hovercard is closed after each.
- Unit tests: none: F5.1–F5.5 reuse the card menu's actions, proven end to end.
- Touches: `web/src/app/board/row-hovercard.tsx`, `web/src/app/board/move-menu.tsx` (reuses its archive and restore move), `web/e2e/board.spec.ts`, `src/app.html` and `src/app-assets/` (rebuilt)
- Builds: the hovercard's action row, reusing the card menu's Rename and Archive/Restore actions.
- Owner: maintainer · Shared seams: `row-hovercard.tsx`, `view.tsx`, `board.spec.ts`, embedded build (S1, S2, S3)
- Not in this slice: none
- Done when: every criterion above has a passing test, the end-to-end test passes, the required checks are green, and the PR links this item

## Criteria coverage

| Slice | Criteria |
|---|---|
| S1 | F1.1, F1.2, F1.3, F1.4, F1.5, F1.6, F1.7, F1.8, F1.9, F1.10, F2.1, F2.2, F2.3, F2.4, F2.5, F2.6, F6.1, F6.2 |
| S2 | F3.1, F3.2, F3.3, F3.4 |
| S3 | F4.1, F4.2, F4.3, F4.4, F4.5, F4.6 |
| S4 | F5.1, F5.2, F5.3, F5.4, F5.5 |

Every spec criterion (33) is in exactly one slice.

## Deployment

Merge only: merging to `main` updates the release PR, and merging that builds and ships everything from `.github/workflows/release.yml` ([ai-sdlc.md § Deployment](../../conventions/ai-sdlc.md#deployment)). This feature is web-only and needs no manual step.
