# Card move animation: slice plan

- Status: draft
- Spec: [2026-12-07-card-move-animation-design.md](../specs/2026-12-07-card-move-animation-design.md)
- Parent: [#272](https://github.com/Blaise1030/tabsh/issues/272)

Two slices, in order. Both end with `npm run check` (read the error count, not only the last lines), `npm run lint`, `npm test`, `npm run build` (committing the rebuilt `src/app.html` and `src/app-assets/`), then `npm run build:dev`, `cargo build --locked` and the **full** e2e suite, which now runs the animated path ([verification.md](../../conventions/verification.md)); each adds a short demo through `demokit`. Slice 2 builds on Slice 1's branch while it is unmerged and retargets to `main` after ([branching.md](../../conventions/branching.md)).

Criteria coverage (12 criteria, each in exactly one slice):

| Slice | Criteria |
|---|---|
| 1 | F1.1, F1.2, F1.3, F1.4, F2.3, F3.1, F3.2, F3.3, F4.1 |
| 2 | F2.1, F2.2, F4.2 |

Seen definition used by F2 (copied from the spec): Seen: a box is **seen** when it has size and at least half of its width and half of its height lie inside the clip box, which is the intersection of the boxes of `#board` and of every ancestor of the card whose computed `overflow` is `auto`, `scroll` or `hidden`, up to `#board`. (`move-menu.tsx`'s `inView` answers a related question, whether any of a card shows, against the window too; this needs half, and the page's hidden state, so it is its own pure test.) A card in a folded group, in the Archived strip, scrolled out of its column, behind a hidden board, in a page the browser has hidden (`document.hidden`: animations don't run there, and most hook moves happen while you are elsewhere), or removed by the active filter or view has no seen box. Sticky headings and the lists' fade masks don't count as covering.

Mechanisms both slices rely on (from the spec's Approach, with the reviewers' points):
- **Order on the hook path:** `events.ts` reorders the tabs (`orderTabs`) and then applies the card. The motion hook wraps **both** in its `apply`, so the old box is read before the reorder and the new box after `flush()`; a test proves a hook move to the end of a column slides to the end position.
- **Cheap gates first:** reduced motion (read every change), `document.hidden`, the board hidden and the cap are checked before any `flush()` or layout read, so a burst of hook events forces no reflow when nothing will animate.
- **What cancels a ghost** is watched by effects in the layer's component body (`createEffect(read, apply)`, cleanup in the body, not in a `ref`): the layout, the filter, the board shown, the drawer expanded, the sessions list (delete), any `applyCard` for that card (flagged or not), and `visibilitychange`. The real card's hold is released on the animation's `finish` and `cancel`, not by a timer.
- **The mark table exists because** the menu's PATCH echoes on the events socket as `source: user`, which doesn't animate; the mark lets the menu's own change animate whichever of the optimistic write, the response or the echo arrives first. Archive's optimistic write and its rollback stay distinguishable by consume-once; a test asserts it.
- **The layer** is a fixed element appended to `document.body` (as `tag-more-pop` is), created at the first ghost so it costs nothing at first load; it is sized to `#board`'s box and follows its resizes. The ghost is a clone of the row with `id`, `data-id`, `tabindex`, `draggable` and every `aria-*` stripped, given the measured width and height. `scripts/first-load.mjs` is run and its delta reported.

## Slice 1: Hook and menu moves slide

- Tracker: none yet
- Depends on: none
- Flow: a hook or the card menu moves a card whose old and new spots you can see → you see a copy of it travel from its old spot to its new one
- Acceptance criteria:
  - F1.1: Given a card whose old and new spots are both seen (see F2), when a hook or its card menu changes its status, then a ghost travels from the old box to the new box over 250 ms (ease-out) above the board's scrollers, so no scroller clips it, and stays within the board's own box. The real card is already at its new place, hidden (`opacity: 0`) until the ghost lands or is cancelled (F1.4). The layer is clipped to `#board`'s box, so a half-scrolled card's ghost doesn't draw outside it.
  - F1.2: Given the columns, the list or Focus, then F1.1 holds in each. In Focus it holds for a move inside the top list (Needs input to Completed), between the top list and the bottom stack, and between its groups.
  - F1.3: Given a ghost is travelling, then it takes no pointer events, is `aria-hidden` and `inert`, carries no `data-id` or element ids, has the attribute `data-board-ghost`, and sits outside `#board`; the real card is in the board from the start, so a click, right-click, Enter, drawer, menu and focus on it work as on any card.
  - F1.4: Given a ghost is travelling, when the card's status changes again (by a hook, the menu, a drop, or a rollback), or the card is deleted, or the layout is switched, or a filter or view changes, or the board is hidden, or the page becomes hidden, then that ghost is removed and the real card shows at once. If the change is a hook's or the menu's, a new ghost starts from where the first one was drawn at that moment.
  - F2.3: Given neither box is seen, then nothing animates.
  - F3.1: A change animates only if the card's status actually changes (a hook that only updates the note doesn't), and a hook made it (a board event with `source: hook`) or this page's card menu did (a stage pick, Archive or Restore). The menu marks the card and the target status first, before its optimistic write and its request; the first change of that card to that status (the optimistic write, the response or its echo on the events socket) consumes the mark, which also expires after 3 s. When the old and new box are the same, nothing animates.
  - F3.2: A change by drag and drop, by another browser's user action, by the onboarding or welcome tour setting a card going, by a new card being made, by a reconnect's re-read of the list, and by the menu's rollback of a failed Archive does not animate.
  - F3.3: Given the board is first drawn, shown again, switched between layouts, or a filter or view changes which cards show, or a card is deleted, or only reordered within its status, then nothing animates.
  - F4.1: Given the user prefers reduced motion (`prefers-reduced-motion: reduce`, read on every change), then no card animates; the card appears at its new place.
- Tests: the spec's Tests section, items **Unit** (`clipBox`, `seen`, `planMove` for slide, none and the neither-seen case, the mark table) and **e2e** 1, 2, 3, 5 and the first half of 6 (reduced motion), in `web/e2e/board-motion.spec.ts`, with the init script that pauses animations. Per criterion: F1.1 e2e 1; F1.2 e2e 1; F1.3 e2e 1, 2; F1.4 e2e 3; F2.3 unit `planMove` and e2e 4's neither-seen cases; F3.1 unit (marks), e2e 5 (menu and hook); F3.2, F3.3 e2e 5; F4.1 e2e 6.
- Not animated until Slice 2: a move with only one seen box jumps as today (`planMove` returns `none` for it).
- Touches: `web/src/app/board/motion.ts` and `motion.test.ts` (new, pure), `motion-layer.tsx` (new), `status.ts`, `events.ts`, `move-menu.tsx`, `view.tsx` (mounts the layer), `web/e2e/board-motion.spec.ts` (new), any existing spec that needs a file-level `reducedMotion: 'reduce'` (named in the PR), `docs/architecture.md` (the `board/` row's motion paragraph; `board/motion.ts` in its pure-files list), embedded app rebuild.
- Builds: `Box`, `clipBox`, `seen`, `Motion`, `planMove`, the mark table (`expectMove`, `takeMark`), `applyCard`'s `animate` option and `setMotion`, the layer.
- Owner: one maintainer · Shared seams: `view.tsx`, `status.ts` (imported by `sessions/store.ts`, so it stays DOM-free).
- Not in this slice: fades, the cap, neighbours sliding, a speed setting, animating a drop.
- Done when: every criterion above has a passing test, the end-to-end tests pass, the required checks are green, and the PR links this item.

## Slice 2: Moves to or from a place you can't see fade, and a cap

- Tracker: none yet
- Depends on: Slice 1
- Flow: a hook or the menu moves a card into or out of a folded group, or a burst of moves arrives → the card fades instead of flying, and no more than 8 animations run at once
- Acceptance criteria:
  - F2.1: Given the old box is seen and the new one is not, then the ghost fades out in place over 150 ms and does not move; the real card is already at its new place.
  - F2.2: Given the old box is not seen and the new one is, then the real card fades in over 150 ms; there is no ghost.
  - F4.2: Given more than 8 animations are running (ghosts and fade-ins), then a further change appears at once; the first 8 started keep running.
- Tests: the spec's e2e 4 (the folded-group fades) and the second half of e2e 6 (exactly 8 ghosts), and the unit `planMove` fade rows and `canStart`. Per criterion: F2.1, F2.2 e2e 4 and unit; F4.2 e2e 6 and unit `canStart`.
- Touches: `motion.ts` and its test, `motion-layer.tsx`, `web/e2e/board-motion.spec.ts`, `docs/architecture.md` (the fade and the cap in the same paragraph), embedded app rebuild.
- Builds: the fade kinds of `Motion` and the layer's fade-out ghost and fade-in, `canStart`.
- Owner: one maintainer · Shared seams: `motion-layer.tsx`.
- Not in this slice: anything beyond fades and the cap. The cap is the first thing to cut if this slice grows.
- Done when: every criterion above has a passing test, the end-to-end tests pass, the required checks are green, and the PR links this item.

## Deployment

Merge only: merging a PR into `main` deploys nothing by itself and there are no manual steps (no migrations, config or flags), as the SDLC doc's Deployment rule states.
