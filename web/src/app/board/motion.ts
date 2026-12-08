// How a card's move to a new status is drawn: where a copy of it travels, or
// whether it fades, from where the old and the new box are. No DOM: the layer
// (motion-layer.tsx) reads the boxes and draws what this plans, and status.ts
// asks the mark table below whether a change is the card menu's.
import type { Status } from './model.ts';

export interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

const NOTHING: Box = { top: 0, left: 0, width: 0, height: 0 };

// What a card is seen through: where the boxes overlap (the board's and each
// scrolling ancestor's). No boxes, or boxes apart, show nothing.
export function clipBox(boxes: Box[]): Box {
  if (!boxes.length) return NOTHING;
  let top = -Infinity;
  let left = -Infinity;
  let bottom = Infinity;
  let right = Infinity;
  for (const b of boxes) {
    top = Math.max(top, b.top);
    left = Math.max(left, b.left);
    bottom = Math.min(bottom, b.top + b.height);
    right = Math.min(right, b.left + b.width);
  }
  return right > left && bottom > top ? { top, left, width: right - left, height: bottom - top } : NOTHING;
}

// A box is seen when it has size and at least half its width and half its
// height lie inside the clip.
export function seen(box: Box | null, clip: Box): boolean {
  if (!box || box.width <= 0 || box.height <= 0 || clip.width <= 0 || clip.height <= 0) return false;
  const w = Math.min(box.left + box.width, clip.left + clip.width) - Math.max(box.left, clip.left);
  const h = Math.min(box.top + box.height, clip.top + clip.height) - Math.max(box.top, clip.top);
  return w >= box.width / 2 && h >= box.height / 2;
}

// null = the card has no row on the page (hidden by a filter, folded, not mounted).
export type Motion =
  | { kind: 'slide'; from: Box; to: Box }
  | { kind: 'fade-out'; at: Box }
  | { kind: 'fade-in' }
  | { kind: 'none' };

const same = (a: Box, b: Box) => a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;

// What to draw for a card that was at `from` and is now at `to`. `clip` is
// what the old box is seen through, `clipTo` the new (they differ when the
// card changes scrollers, as a move to another column does).
export function planMove(from: Box | null, to: Box | null, clip: Box, clipTo: Box = clip): Motion {
  const was = from !== null && seen(from, clip);
  const is = to !== null && seen(to, clipTo);
  if (was && is) return same(from, to) ? { kind: 'none' } : { kind: 'slide', from, to };
  if (was) return { kind: 'fade-out', at: from };
  if (is) return { kind: 'fade-in' };
  return { kind: 'none' };
}

// Whether another animation may start while `running` are in flight.
export const canStart = (running: number, limit = 8): boolean => running < limit;

// The card menu's marks. A hook's move says so itself (a board event's
// `source`); the menu's own change comes back as a user event, which doesn't
// animate. So the menu marks the card and the status it asks for first, and
// the first change of that card to that status, whichever of the optimistic
// write, the response and the echo on the events socket comes first, takes the
// mark and animates. A mark nobody took is dropped after 3 s.
export type Marks = Map<string, { status: Status; at: number }>;
export const MARK_MS = 3000;

export function expectMove(marks: Marks, id: string, status: Status, now: number): void {
  marks.set(id, { status, at: now });
}

export function takeMark(marks: Marks, id: string, status: Status, now: number): boolean {
  const mark = marks.get(id);
  if (!mark || mark.status !== status) return false;
  marks.delete(id);
  return now - mark.at < MARK_MS;
}

// A request that failed leaves no mark behind for a later change to find.
export function dropMark(marks: Marks, id: string): void {
  marks.delete(id);
}
