import assert from 'node:assert/strict';
import { test } from 'node:test';
import { turnThoughts } from './reasoning.ts';

test('thoughts are joined per turn, a turn starting at each user message', () => {
  const thoughts = turnThoughts([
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
  assert.deepEqual(thoughts, ['', 'Weigh it up', '', 'again']);
});

test('thinking before any user message belongs to turn zero', () => {
  assert.deepEqual(turnThoughts([{ type: 'thought_delta', text: 'launch' }]), ['launch']);
});

test('no chunks, no turns but the first', () => {
  assert.deepEqual(turnThoughts([]), ['']);
});

test('thinking after a turn ends stays in that turn until the next user message', () => {
  assert.deepEqual(
    turnThoughts([
      { type: 'user_text', text: 'one' },
      { type: 'turn_end' },
      { type: 'thought_delta', text: 'late' },
      { type: 'user_text', text: 'two' },
    ]),
    ['', 'late', ''],
  );
});
