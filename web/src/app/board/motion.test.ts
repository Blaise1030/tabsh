import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Box, canStart, clipBox, dropMark, expectMove, type Marks, planMove, seen, takeMark } from './motion.ts';

const box = (left: number, top: number, width: number, height: number): Box => ({ left, top, width, height });
const CLIP = box(0, 0, 100, 100);

test('clipBox is where every box overlaps', () => {
  assert.deepEqual(clipBox([box(0, 0, 100, 100), box(20, 10, 100, 50)]), box(20, 10, 80, 50));
  assert.deepEqual(clipBox([box(0, 0, 100, 100)]), box(0, 0, 100, 100));
});

test('clipBox of boxes that do not overlap, or of none, has no size', () => {
  const none = clipBox([box(0, 0, 10, 10), box(50, 50, 10, 10)]);
  assert.equal(none.width * none.height, 0);
  const empty = clipBox([]);
  assert.equal(empty.width * empty.height, 0);
});

test('seen needs at least half the width and half the height inside the clip', () => {
  assert.equal(seen(box(10, 10, 40, 20), CLIP), true); // all in
  assert.equal(seen(box(80, 10, 40, 20), CLIP), true); // exactly half the width in
  assert.equal(seen(box(81, 10, 40, 20), CLIP), false); // a hair under half the width
  assert.equal(seen(box(10, 90, 40, 20), CLIP), true); // exactly half the height in
  assert.equal(seen(box(10, 91, 40, 20), CLIP), false); // a hair under half the height
  assert.equal(seen(box(-20, -10, 40, 20), CLIP), true); // out at the top left, half in
  assert.equal(seen(box(-21, 10, 40, 20), CLIP), false); // a hair under half the width, out at the left
  assert.equal(seen(box(10, -11, 40, 20), CLIP), false); // a hair under half the height, out at the top
  assert.equal(seen(box(200, 200, 40, 20), CLIP), false); // elsewhere
});

test('seen is false for no box, a box with no size, and a clip with none', () => {
  assert.equal(seen(null, CLIP), false);
  assert.equal(seen(box(10, 10, 0, 20), CLIP), false);
  assert.equal(seen(box(10, 10, 40, 0), CLIP), false);
  assert.equal(seen(box(10, 10, 40, 20), box(0, 0, 0, 0)), false);
});

test('planMove: seen to seen slides from the old box to the new', () => {
  const from = box(10, 10, 40, 20);
  const to = box(60, 50, 40, 20);
  assert.deepEqual(planMove(from, to, CLIP), { kind: 'slide', from, to });
});

test('planMove: the same box is nothing', () => {
  assert.deepEqual(planMove(box(10, 10, 40, 20), box(10, 10, 40, 20), CLIP), { kind: 'none' });
});

test('planMove: seen to unseen fades out where it was', () => {
  const from = box(10, 10, 40, 20);
  assert.deepEqual(planMove(from, box(300, 10, 40, 20), CLIP), { kind: 'fade-out', at: from });
  assert.deepEqual(planMove(from, box(10, 10, 0, 0), CLIP), { kind: 'fade-out', at: from });
  assert.deepEqual(planMove(from, null, CLIP), { kind: 'fade-out', at: from });
});

test('planMove: unseen to seen fades the real card in', () => {
  assert.deepEqual(planMove(box(300, 10, 40, 20), box(10, 10, 40, 20), CLIP), { kind: 'fade-in' });
  assert.deepEqual(planMove(null, box(10, 10, 40, 20), CLIP), { kind: 'fade-in' });
});

test('planMove: neither seen is nothing', () => {
  assert.deepEqual(planMove(box(300, 10, 40, 20), box(400, 10, 40, 20), CLIP), { kind: 'none' });
  assert.deepEqual(planMove(null, null, CLIP), { kind: 'none' });
});

test('planMove: the new box is judged by its own clip', () => {
  const from = box(10, 10, 40, 20);
  const to = box(150, 10, 40, 20);
  assert.deepEqual(planMove(from, to, CLIP, box(100, 0, 100, 100)), { kind: 'slide', from, to });
  assert.deepEqual(planMove(from, to, CLIP), { kind: 'fade-out', at: from });
});

test('canStart allows a new animation below the limit only', () => {
  assert.equal(canStart(0), true);
  assert.equal(canStart(7), true);
  assert.equal(canStart(8), false);
  assert.equal(canStart(9), false);
  assert.equal(canStart(2, 3), true);
  assert.equal(canStart(3, 3), false);
});

test('a mark is consumed once', () => {
  const marks: Marks = new Map();
  expectMove(marks, 'a', 'completed', 1000);
  assert.equal(takeMark(marks, 'a', 'completed', 1100), true);
  assert.equal(takeMark(marks, 'a', 'completed', 1200), false); // the response, after the optimistic write
});

test('a mark expires after 3 s', () => {
  const marks: Marks = new Map();
  expectMove(marks, 'a', 'completed', 1000);
  assert.equal(takeMark(marks, 'a', 'completed', 3999), true);
  expectMove(marks, 'a', 'completed', 1000);
  assert.equal(takeMark(marks, 'a', 'completed', 4000), false);
  assert.equal(takeMark(marks, 'a', 'completed', 4001), false); // and it is gone, not kept
});

test('a mark is for its card and its status', () => {
  const marks: Marks = new Map();
  expectMove(marks, 'a', 'completed', 1000);
  assert.equal(takeMark(marks, 'b', 'completed', 1100), false);
  assert.equal(takeMark(marks, 'a', 'in_progress', 1100), false);
  // A change to another status leaves the mark for the one it waits on.
  assert.equal(takeMark(marks, 'a', 'completed', 1200), true);
});

test('the echo before the response still finds the mark, and the response after finds none', () => {
  const marks: Marks = new Map();
  expectMove(marks, 'a', 'archived', 1000);
  assert.equal(takeMark(marks, 'a', 'archived', 1050), true); // the echo on the socket
  assert.equal(takeMark(marks, 'a', 'archived', 1060), false); // the response
  assert.equal(takeMark(marks, 'a', 'backlog', 1070), false); // the rollback has no mark
});

test('a drop to the status of a spent mark finds none', () => {
  const marks: Marks = new Map();
  expectMove(marks, 'a', 'completed', 1000);
  assert.equal(takeMark(marks, 'a', 'completed', 1100), true); // the menu's move
  assert.equal(takeMark(marks, 'a', 'completed', 2000), false); // a drop to Completed 1 s later
});

test('a dropped mark is gone', () => {
  const marks: Marks = new Map();
  expectMove(marks, 'a', 'completed', 1000);
  dropMark(marks, 'a'); // the menu's request failed
  assert.equal(takeMark(marks, 'a', 'completed', 1100), false);
});

test('a newer mark replaces the older one for the same card', () => {
  const marks: Marks = new Map();
  expectMove(marks, 'a', 'completed', 1000);
  expectMove(marks, 'a', 'archived', 1500);
  assert.equal(takeMark(marks, 'a', 'completed', 1600), false);
  assert.equal(takeMark(marks, 'a', 'archived', 1600), true);
});
