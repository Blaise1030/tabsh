// What the agent thought in each turn, folded one chunk at a time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stepThoughts } from './reasoning.ts';

type Chunk = { type: string; text?: string };

const thoughts = (chunks: Chunk[]): string[] => chunks.reduce(stepThoughts, ['']);

// The scan the panel ran over every chunk on each flush, before the fold.
function scanThoughts(chunks: Chunk[]): string[] {
  const turns = [''];
  for (const chunk of chunks) {
    if (chunk.type === 'user_text') turns.push('');
    else if (chunk.type === 'thought_delta') turns[turns.length - 1] += chunk.text ?? '';
  }
  return turns;
}

const FIXTURES: Chunk[][] = [
  [],
  [{ type: 'thought_delta', text: 'launch' }],
  [
    { type: 'user_text', text: 'first' },
    { type: 'thought_delta', text: 'Weigh ' },
    { type: 'thought_delta', text: 'it up' },
    { type: 'text_delta', text: 'answer' },
    { type: 'turn_end' },
    { type: 'thought_delta', text: 'late' },
    { type: 'user_text', text: 'second' },
    { type: 'text_delta', text: 'no thinking here' },
    { type: 'error' },
    { type: 'user_text', text: 'third' },
    { type: 'thought_delta' },
    { type: 'thought_delta', text: 'again' },
  ],
];

test('the folded thoughts match a full rescan at every prefix', () => {
  for (const chunks of FIXTURES) {
    for (let n = 0; n <= chunks.length; n++) {
      const prefix = chunks.slice(0, n);
      assert.deepEqual(thoughts(prefix), scanThoughts(prefix), `after ${n}: ${JSON.stringify(prefix)}`);
    }
  }
});

test('thoughts are joined per turn, a turn starting at each user message', () => {
  const out = thoughts([
    { type: 'user_text', text: 'first' },
    { type: 'thought_delta', text: 'Weigh ' },
    { type: 'thought_delta', text: 'it up' },
    { type: 'text_delta', text: 'answer' },
    { type: 'turn_end' },
    { type: 'user_text', text: 'second' },
    { type: 'text_delta', text: 'no thinking here' },
    { type: 'turn_end' },
    { type: 'user_text', text: 'third' },
    { type: 'thought_delta', text: 'again' },
  ]);
  assert.deepEqual(out, ['', 'Weigh it up', '', 'again']);
});

test('thinking before any user message belongs to turn zero', () => {
  assert.deepEqual(thoughts([{ type: 'thought_delta', text: 'launch' }]), ['launch']);
});

test('no chunks, no turns but the first', () => {
  assert.deepEqual(thoughts([]), ['']);
});

test('thinking after a turn ends stays in that turn until the next user message', () => {
  assert.deepEqual(
    thoughts([
      { type: 'user_text', text: 'one' },
      { type: 'turn_end' },
      { type: 'thought_delta', text: 'late' },
      { type: 'user_text', text: 'two' },
    ]),
    ['', 'late', ''],
  );
});

test('a step leaves the previous list as it was, and returns it when nothing changes', () => {
  const before = ['', 'a'];
  assert.deepEqual(stepThoughts(before, { type: 'thought_delta', text: 'b' }), ['', 'ab']);
  assert.deepEqual(stepThoughts(before, { type: 'user_text', text: 'x' }), ['', 'a', '']);
  assert.deepEqual(before, ['', 'a']);
  assert.equal(stepThoughts(before, { type: 'text_delta', text: 'reply' }), before);
});
