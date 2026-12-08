// When a chat stream's chunks are painted. A connection that resumes sends
// only what the transcript lacks, so it is appended as it comes. A `reset`
// announces a full replay of n chunks, painted once all n are in and never
// in part. These fail if a resume replaces the transcript, a replay paints
// half a history, or a cursor goes missing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChatChunk } from './client.ts';
import { createReplay } from './replay.ts';

const said = (text: string): ChatChunk => ({ type: 'text_delta', session_id: 's', text });

test('chunks with no reset before them are appended, each batch once', () => {
  const replay = createReplay();
  replay.chunk('e-0:4', said('d'));
  replay.chunk('e-0:5', said('e'));
  assert.deepEqual(replay.take(), { replace: false, chunks: [said('d'), said('e')], cursor: 'e-0:5' });
  assert.equal(replay.take(), null);
  replay.chunk('e-0:6', said('f'));
  assert.deepEqual(replay.take(), { replace: false, chunks: [said('f')], cursor: 'e-0:6' });
});

test('after reset {n}, nothing is painted until n chunks are in; then they replace once', () => {
  const replay = createReplay();
  replay.reset(3);
  assert.equal(replay.take(), null);
  replay.chunk('e-0:1', said('a'));
  assert.equal(replay.take(), null);
  replay.chunk('e-0:2', said('b'));
  assert.equal(replay.take(), null);
  replay.chunk('e-0:3', said('c'));
  assert.deepEqual(replay.take(), {
    replace: true,
    chunks: [said('a'), said('b'), said('c')],
    cursor: 'e-0:3',
  });
  assert.equal(replay.take(), null);
  // What follows the replay is appended.
  replay.chunk('e-0:4', said('d'));
  assert.deepEqual(replay.take(), { replace: false, chunks: [said('d')], cursor: 'e-0:4' });
});

test('a reset of an empty history replaces at once, with no cursor', () => {
  const replay = createReplay();
  replay.reset(0);
  assert.deepEqual(replay.take(), { replace: true, chunks: [], cursor: null });
});

test('a second reset drops the replay the first one was holding', () => {
  const replay = createReplay();
  replay.reset(3);
  replay.chunk('e-0:1', said('old'));
  replay.reset(2);
  replay.chunk('e-1:1', said('a'));
  replay.chunk('e-1:2', said('b'));
  assert.deepEqual(replay.take(), { replace: true, chunks: [said('a'), said('b')], cursor: 'e-1:2' });
});

test('a chunk with no id is appended and leaves the cursor alone', () => {
  const replay = createReplay();
  replay.reset(0);
  replay.take();
  replay.chunk(null, { type: 'error', message: 'failed to spawn' });
  assert.deepEqual(replay.take(), {
    replace: false,
    chunks: [{ type: 'error', message: 'failed to spawn' }],
    cursor: null,
  });
});

test('a history frame the client cannot read still counts toward the replay and moves the cursor', () => {
  const replay = createReplay();
  replay.reset(3);
  replay.chunk('e-0:1', said('a'));
  replay.skip('e-0:2');
  assert.equal(replay.take(), null);
  replay.chunk('e-0:3', said('c'));
  assert.deepEqual(replay.take(), { replace: true, chunks: [said('a'), said('c')], cursor: 'e-0:3' });
  replay.skip('e-0:4');
  assert.deepEqual(replay.take(), { replace: false, chunks: [], cursor: 'e-0:4' });
});
