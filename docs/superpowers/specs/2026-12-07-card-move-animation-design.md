# Card move animation: a card slides to its new status

- Status: approved (2026-12-07)
- Tracker: [#272](https://github.com/Blaise1030/tabsh/issues/272)
- Areas: `web/src/app/board/` (`motion.ts` new and pure, `motion-layer.tsx` new, `status.ts`, `events.ts`, `move-menu.tsx`, `view.tsx`), `web/e2e/board-motion.spec.ts` (new), `docs/architecture.md`, and the rebuilt `src/app.html` and `src/app-assets/` (verification.md)
- Conventions read: [docs/architecture.md](../../architecture.md) (the `board/` row, Timing, the pure-files list), [ai-sdlc.md](../../conventions/ai-sdlc.md), [testing.md](../../conventions/testing.md)

## Problem

When a card changes status, it disappears from one column (or list group, or Focus group) and a new one appears somewhere else, with nothing linking the two. On a busy board you see a card vanish and can't tell where it went. A card you drag and drop is different: you placed it, so you saw where it went.

Found in `web/src/app/board/view.tsx`: each status's cards are a keyed `<For>` per `Column` and per Focus group, so a move between two columns, or between Focus's top list and its bottom stack, destroys one row and creates another in a different parent (inside one list, as Focus's Needs input to Completed, the row is only reordered). Every status change lands in `applyCard` (`status.ts`). The columns, the list and Focus's two lists are all scrollers (`overflow-auto`), which clip anything drawn inside them: a row that animates from another column's position would be cut off until it arrived.

User decisions (interview): animate in **all three layouts**; **no slide after your own drop**; a card moving to a place you can't see **fades out where it was, no flight**.

Words: a **hook** here is any status change an agent reports (`tabsh status --hook`, or tabsh's own agent chat), a board event with `source: hook`; **Focus** is the third board layout (Needs input and Completed on top, Working = In progress, Backlog and Settled = Archived as groups at the bottom); the **ghost** is a copy of the card that travels over the board while the real card, already at its new place, waits. See the `board/` row of `docs/architecture.md`.

## Flows

### F1: A card slides to its new status
`a hook or the card menu moves a visible card → sees a copy of it travel from its old spot to its new one`

- F1.1: Given a card whose old and new spots are both seen (see F2), when a hook or its card menu changes its status, then a ghost travels from the old box to the new box over 250 ms (ease-out) above the board's scrollers, so no scroller clips it, and stays within the board's own box. The real card is already at its new place, hidden (`opacity: 0`) until the ghost lands or is cancelled (F1.4). The layer is clipped to `#board`'s box, so a half-scrolled card's ghost doesn't draw outside it.
- F1.2: Given the columns, the list or Focus, then F1.1 holds in each. In Focus it holds for a move inside the top list (Needs input to Completed), between the top list and the bottom stack, and between its groups.
- F1.3: Given a ghost is travelling, then it takes no pointer events, is `aria-hidden` and `inert`, carries no `data-id` or element ids, has the attribute `data-board-ghost`, and sits outside `#board`; the real card is in the board from the start, so a click, right-click, Enter, drawer, menu and focus on it work as on any card.
- F1.4: Given a ghost is travelling, when the card's status changes again (by a hook, the menu, a drop, or a rollback), or the card is deleted, or the layout is switched, or a filter or view changes, or the board is hidden, or the page becomes hidden, then that ghost is removed and the real card shows at once. If the change is a hook's or the menu's, a new ghost starts from where the first one was drawn at that moment.

### F2: A card that isn't where you can see
Seen: a box is **seen** when it has size and at least half of its width and half of its height lie inside the clip box, which is the intersection of the boxes of `#board` and of every ancestor of the card whose computed `overflow` is `auto`, `scroll` or `hidden`, up to `#board`. (`move-menu.tsx`'s `inView` answers a related question, whether any of a card shows, against the window too; this needs half, and the page's hidden state, so it is its own pure test.) A card in a folded group, in the Archived strip, scrolled out of its column, behind a hidden board, in a page the browser has hidden (`document.hidden`: animations don't run there, and most hook moves happen while you are elsewhere), or removed by the active filter or view has no seen box. Sticky headings and the lists' fade masks don't count as covering.

- F2.1: Given the old box is seen and the new one is not, then the ghost fades out in place over 150 ms and does not move; the real card is already at its new place.
- F2.2: Given the old box is not seen and the new one is, then the real card fades in over 150 ms; there is no ghost.
- F2.3: Given neither box is seen, then nothing animates.

### F3: Which changes animate
- F3.1: A change animates only if the card's status actually changes (a hook that only updates the note doesn't), and a hook made it (a board event with `source: hook`) or this page's card menu did (a stage pick, Archive or Restore). The menu marks the card and the target status first, before its optimistic write and its request; the first change of that card to that status (the optimistic write, the response or its echo on the events socket) consumes the mark, which also expires after 3 s. When the old and new box are the same, nothing animates.
- F3.2: A change by drag and drop, by another browser's user action, by the onboarding or welcome tour setting a card going, by a new card being made, by a reconnect's re-read of the list, and by the menu's rollback of a failed Archive does not animate.
- F3.3: Given the board is first drawn, shown again, switched between layouts, or a filter or view changes which cards show, or a card is deleted, or only reordered within its status, then nothing animates.

### F4: Limits
- F4.1: Given the user prefers reduced motion (`prefers-reduced-motion: reduce`, read on every change), then no card animates; the card appears at its new place.
- F4.2: Given more than 8 animations are running (ghosts and fade-ins), then a further change appears at once; the first 8 started keep running.

## Approach

**Picked: a ghost in a board-owned layer.** `applyCard` stays pure data: it gains an optional `animate` flag and a `motion` hook that the board registers (as `setNewCard` does in `view.tsx`), and the menu's mark (`expectMove`, `takeMark`) is a small pure table in `motion.ts` with an injectable clock; `status.ts` calls it. With no motion registered (before the board has loaded), `applyCard` is a plain apply. When a flagged change comes in, the hook (in `motion-layer.tsx`, DOM) reads the card's box by `data-id`, applies the change, calls `flush()` (architecture's Timing rule) so the new row is on the page, reads its new box, and asks the pure `planMove`. A slide or fade-out draws a clone of the old row in a fixed layer above the board, animated with the Web Animations API (as `sessions/tabs.ts`'s `slide()` already does for tabs, there at 150 ms; this one is 250 ms because it covers more distance), with the real row at `opacity: 0` until it lands. A fade-in animates the real row's opacity. The in-flight count is the layer's own. The layer is mounted by `Board` in `view.tsx`.

Rejected: **FLIP on the real row**: its destination scroller clips it (see Problem), so a cross-column slide would be cut off. Rejected: **moving the keyed row between parents**: Solid's `For` can't re-parent a row, and every column would have to be rewritten. Rejected: **`document.startViewTransition`**: it snapshots the whole page, including the terminal and drawer, and support is partial. Rejected: **`ui/presence.tsx`**: it keeps a leaving item in its own list, which doesn't help a row that arrives in a different list.

```ts
// web/src/app/board/motion.ts (NEW, pure; motion.test.ts)
export interface Box { top: number; left: number; width: number; height: number }
// The clip box of a card: the intersection of these boxes (the board and every scrolling ancestor).
export const clipBox = (boxes: Box[]): Box;
// Whether `box` is seen in `clip`: it has size and half its width and height lie inside.
export const seen = (box: Box | null, clip: Box): boolean;
// null = the card has no row on the page (hidden by a filter, folded, not mounted).
export type Motion = { kind: 'slide'; from: Box; to: Box } | { kind: 'fade-out'; at: Box } | { kind: 'fade-in' } | { kind: 'none' };
export function planMove(from: Box | null, to: Box | null, clip: Box): Motion; // none when from and to are the same box
// F4.2: whether another animation may start while `running` are in flight (limit 8).
export const canStart = (running: number, limit = 8): boolean => running < limit;
// The menu's mark: expectMove(id, status, now), takeMark(id, status, now) -> true once, false after 3 s.
export function expectMove(marks: Marks, id: string, status: Status, now: number): void;
export function takeMark(marks: Marks, id: string, status: Status, now: number): boolean;

// web/src/app/board/status.ts (CHANGED, still no DOM)
export function applyCard(s: Session, card: Card, opts?: { animate?: boolean }): void;
export function setMotion(fn: (id: string, apply: () => void) => void): void; // registered by the board

// web/src/app/board/events.ts (CHANGED): a hook event passes { animate: true }.
// web/src/app/board/move-menu.tsx (CHANGED): a stage pick, Archive and Restore mark first, before the optimistic write.
// web/src/app/board/motion-layer.tsx (NEW, DOM): the layer, the ghosts, the count, reduced motion.
```

`docs/architecture.md`'s `board/` row gains the motion paragraph and `board/motion.ts` joins its pure-files list.

## Tests

- **Unit** (`web/src/app/board/motion.test.ts`): `clipBox` and `seen` (half in, edge cases, zero size); `planMove`'s table: seen to seen is a slide, equal boxes none, seen to unseen a fade-out, unseen to seen a fade-in, neither none, null boxes; `canStart(running, limit)` (the cap of F4.2); the mark table: consumed once, expired after 3 s, a different status, the echo before the response, a drop to the same status within 3 s (F1.1, F2.1–F2.3, F3.1, F4.2). The gates that need the page (reduced motion, `document.hidden`, the board hidden) are checked before any layout read, and are covered by the e2e.
- **Existing e2e.** No config default changes: the existing specs now run the animated path, which many read right after a move. The full suite runs; a spec that fails because of a slide gets `test.use({ reducedMotion: 'reduce' })` at its file level, and is named in the PR.
- **New e2e** (`web/e2e/board-motion.spec.ts`). An init script wraps `Element.prototype.animate` so every animation starts paused, and a test finishes them explicitly (`document.getAnimations()`), so no assertion races the 250 ms. A ghost is found by `[data-board-ghost]`; the real cards by the existing `col()` and role helpers.
  1. *a hook move slides a ghost* in the columns, the list and Focus (inside the top list, between the top list and the stack, between groups): the ghost is outside `#board`, `aria-hidden`, `inert`, within the board's box, the real card sits at its new place, then the ghost is gone and the card shows; a hook move to the end of a column slides to the end position (F1.1, F1.2, F1.3).
  2. *the real card works while its ghost flies*: click, Enter and the card menu on it (F1.3).
  3. *a ghost is cancelled* by: a second hook move (a new ghost starts from the first's place), a drop, a menu move, the Archive rollback, a delete, a filter change, a layout switch, the board hidden, and the page hidden (`document.hidden` overridden, then `visibilitychange`); the real card shows each time (F1.4).
  4. *seen and unseen*: into a folded group the ghost fades and doesn't move, out of it the real card fades in; a card scrolled out of its column and one the filter removes don't animate when neither box is seen; a hidden page doesn't start one (F2.1–F2.3).
  5. *what doesn't animate*: a drop, a note-only hook, a user event from another browser, a new card, a reload, a socket reconnect and the Archive rollback (a stubbed failing PATCH); and what does: the menu's stage pick, Archive and Restore (F3.1–F3.3).
  6. *limits*: reduced motion on (own `describe`), then switched off mid-run with `page.emulateMedia`: no ghost, then a ghost (F4.1); ten simultaneous seen-to-seen hook moves start exactly 8 ghosts (F4.2).

## Out of scope

- Cards around the moving one sliding to close or open a gap (they jump).
- Animating order changes inside a status, creation, deletion or a count ticking.
- A setting for the speed, beyond the system's reduced-motion preference.
- Excluding the demo (`/demo/`): it runs the same app, so its scripted events animate too. That's intended.

## Open questions

None. Builder's calls: the easing curve within "ease-out", the fade's look, and the ghost's styling (the same card, lifted).

## Clarifications

- Q: Which layouts? → A: Columns, list and Focus.
- Q: Does a drop animate? → A: No.
- Q: A card moving to a place you can't see? → A: It fades out where it was, no flight.
- Assumed, not asked: 250 ms slide, 150 ms fade, the fade-in for a card arriving from where you can't see, at most 8 at once, neighbours don't animate, other browsers' user moves don't animate (only hooks and this page's menu do), a hidden browser tab skips the animation. Say if any is wrong.

## Release notes

Cards now slide to their new place when a hook or the card menu changes their status, in the columns, the list and Focus. A card you drag and drop stays where you put it, and nothing moves for people who prefer reduced motion.
