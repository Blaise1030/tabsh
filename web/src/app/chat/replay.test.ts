import assert from 'node:assert/strict';
import { test } from 'node:test';
import { replayFlushDelay } from './replay.ts';

test('a replay flushes once the stream goes idle', () => {
  // A chunk at t=10 of a replay that started at t=0 waits the idle window.
  assert.equal(replayFlushDelay(0, 10), 48);
});

test('a stream that never goes idle still flushes by the max wait', () => {
  // Live chunks every 30 ms keep resetting the idle window; the first paint
  // must not wait for the reply to end.
  for (let now = 0; now < 200; now += 30) {
    const delay = replayFlushDelay(0, now);
    assert.ok(now + delay <= 200, `chunk at ${now} ms flushes at ${now + delay} ms`);
  }
  // A chunk past the deadline flushes at once.
  assert.equal(replayFlushDelay(0, 250), 0);
});

test('a replay waits the quiet gap until the deadline is nearer', () => {
  assert.equal(replayFlushDelay(0, 100), 48);
  assert.equal(replayFlushDelay(0, 180), 20);
  assert.equal(replayFlushDelay(0, 200), 0);
});

test('the deadline counts from the first chunk, not from zero', () => {
  assert.equal(replayFlushDelay(1000, 1010), 48);
  assert.equal(replayFlushDelay(1000, 1180), 20);
  assert.equal(replayFlushDelay(1000, 1200), 0);
});
