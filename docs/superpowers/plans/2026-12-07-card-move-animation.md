# Card move animation: slice plan

- Status: draft
- Spec: [2026-12-07-card-move-animation-design.md](../specs/2026-12-07-card-move-animation-design.md)
- Parent: [#272](https://github.com/Blaise1030/tabsh/issues/272)

One slice: the animation is one flow with one mechanism (the status-change hook, the pure planner, the layer), and a split by layout or by slide versus fade would leave a half-working animation on `main`. It ends with `npm run check` (read the error count, not only the last lines), `npm run lint`, `npm test`, `npm run build` (committing the rebuilt `src/app.html` and `src/app-assets/`) and the board e2e ([verification.md](../../conventions/verification.md)).

Criteria coverage: all 12 spec criteria (F1.1, F1.2, F1.3, F1.4, F2.1, F2.2, F2.3, F3.1, F3.2, F3.3, F4.1, F4.2) are in Slice 1, none elsewhere.

## Slice 1: A card slides to its new status

- Tracker: [#272](https://github.com/Blaise1030/tabsh/issues/272)
- Depends on: none
- Flow: a hook or the card menu moves a visible card → you see a copy of it travel from its old spot to its new one
- Definition used by F2 (copied from the spec): Seen: a box is **seen** when it has size and at least half of its width and half of its height lie inside the clip box, which is the intersection of the boxes of `#board` and of every ancestor of the card whose computed `overflow` is `auto`, `scroll` or `hidden`, up to `#board`. (`move-menu.tsx`'s `inView` answers a related question, whether any of a card shows, against the window too; this needs half, and the page's hidden state, so it is its own pure test.) A card in a folded group, in the Archived strip, scrolled out of its column, behind a hidden board, in a page the browser has hidden (`document.hidden`: animations don't run there, and most hook moves happen while you are elsewhere), or removed by the active filter or view has no seen box. Sticky headings and the lists' fade masks don't count as covering.
- Acceptance criteria:
  - F1.1: Given a card whose old and new spots are both seen (see F2), when a hook or its card menu changes its status, then a ghost travels from the old box to the new box over 250 ms (ease-out) above the board's scrollers, so no scroller clips it, and stays within the board's own box. The real card is already at its new place, hidden (`opacity: 0`) until the ghost lands, and at the latest 400 ms after the start. The layer is clipped to `#board`'s box, so a half-scrolled card's ghost doesn't draw outside it.
  - F1.2: Given the columns, the list or Focus, then F1.1 holds in each. In Focus it holds for a move inside the top list (Needs input to Completed), between the top list and the bottom stack, and between its groups.
  - F1.3: Given a ghost is travelling, then it takes no pointer events, is `aria-hidden` and `inert`, carries no `data-id` or element ids, has the attribute `data-board-ghost`, and sits outside `#board`; the real card is in the board from the start, so a click, right-click, Enter, drawer, menu and focus on it work as on any card.
  - F1.4: Given a ghost is travelling, when the card's status changes again (by a hook, the menu, a drop, or a rollback), or the card is deleted, or the layout is switched, or a filter or view changes, or the board is hidden, then that ghost is removed and the real card shows at once. If the change is a hook's or the menu's, a new ghost starts from where the first one was drawn at that moment.
  - F2.1: Given the old box is seen and the new one is not, then the ghost fades out in place over 150 ms and does not move; the real card is already at its new place.
  - F2.2: Given the old box is not seen and the new one is, then the real card fades in over 150 ms; there is no ghost.
  - F2.3: Given neither box is seen, then nothing animates.
  - F3.1: A change animates only if the card's status actually changes (a hook that only updates the note doesn't), and a hook made it (a board event with `source: hook`) or this page's card menu did (a stage pick, Archive or Restore). The menu marks the card and the target status first, before its optimistic write and its request; the first change of that card to that status (the optimistic write, the response or its echo on the events socket) consumes the mark, which also expires after 3 s. When the old and new box are the same, nothing animates.
  - F3.2: A change by drag and drop, by another browser's user action, by the onboarding or welcome tour setting a card going, by a new card being made, by a reconnect's re-read of the list, and by the menu's rollback of a failed Archive does not animate.
  - F3.3: Given the board is first drawn, shown again, switched between layouts, or a filter or view changes which cards show, or a card is deleted, or only reordered within its status, then nothing animates.
  - F4.1: Given the user prefers reduced motion (`prefers-reduced-motion: reduce`, read on every change), then no card animates; the card appears at its new place.
  - F4.2: Given more than 8 animations are running (ghosts and fade-ins), then a further change appears at once; the first 8 started keep running.
- End-to-end tests and unit tests, from the spec's Tests section:

  - **Unit** (`web/src/app/board/motion.test.ts`): `clipBox` and `seen` (half in, edge cases, zero size); `planMove`'s table: seen to seen is a slide, equal boxes none, seen to unseen a fade-out, unseen to seen a fade-in, neither none, null boxes; the mark table: consumed once, expired after 3 s, a different status, the echo before the response (F1.1, F2.1–F2.3, F3.1).
  - **Existing e2e** don't assert on the absence of motion, but many read rows right after a move. `playwright.config.ts` sets `reducedMotion: 'reduce'` by default, so they run the non-animated path as today (the new tests below are the only ones that exercise the animated one; contexts made with `browser.newContext()` don't inherit it and don't need it); no existing spec is edited for this.
  - **New e2e** (`web/e2e/board.spec.ts`, in one `test.describe` with `test.use({ reducedMotion: 'no-preference' })`). A ghost is found by `[data-board-ghost]`; a test pauses it with `document.getAnimations()` so the assertions don't race the 250 ms:
    1. *a hook move slides a ghost across columns, in the list and in Focus*: the ghost is outside `#board`, `aria-hidden`, `inert`, within the board's box, the real card sits in its new place, then the ghost is gone and the card shows (F1.1–F1.3).
    2. *the real card works while its ghost flies*: click, Enter and the card menu on it (F1.3).
    3. *another change replaces the ghost*: a second hook move, a drop, a filter change and a layout switch each remove it and show the real card; a hook move starts a new one from where the first was (F1.4).
    4. *seen and unseen*: into a folded group the ghost fades and doesn't move, out of it the real card fades in, a card scrolled out of its column, one the filter removes and a hidden page don't animate (F2.1–F2.3).
    5. *what doesn't animate*: a drop, a note-only hook, a user event from another browser, a new card, a reload, a socket reconnect, and the Archive rollback (a stubbed failing PATCH); and what does: the menu's stage pick, Archive and Restore (F3.1–F3.3).
    6. *limits*: reduced motion (`test.use` in its own `describe`): no ghost on a hook move; ten simultaneous seen-to-seen hook moves (`Promise.all`) start exactly 8 ghosts (F4.1, F4.2).
- Touches: `web/src/app/board/motion.ts` and `motion.test.ts` (new, pure), `web/src/app/board/motion-layer.tsx` (new), `web/src/app/board/status.ts`, `events.ts`, `move-menu.tsx`, `view.tsx` (mounts the layer), `web/playwright.config.ts`, `web/e2e/board.spec.ts`, `docs/architecture.md` (the `board/` row's motion paragraph; `board/motion.ts` added to its pure-files list), embedded app rebuild.
- Builds: the spec's Approach shapes: `Box`, `clipBox`, `seen`, `Motion`, `planMove`, the mark table (`expectMove`, `takeMark`), `applyCard`'s `animate` option and `setMotion`, and the layer.
- Owner: one maintainer · Shared seams: `view.tsx`, `status.ts` (imported by `sessions/store.ts`, so it stays DOM-free).
- Not in this slice: neighbours sliding, a speed setting, animating a drop.
- Done when: every criterion above has a passing test, the end-to-end tests pass, the required checks are green, and the PR links this item.

## Deployment

Merge only: merging a PR into `main` deploys nothing by itself and there are no manual steps (no migrations, config or flags), as the SDLC doc's Deployment rule states.
