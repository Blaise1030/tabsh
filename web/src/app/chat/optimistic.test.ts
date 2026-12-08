import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loading, takePending } from './optimistic.ts';
import { emptyTurn, stepTurn } from './turn.ts';

type Chunk = { type: string; text?: string; queued?: boolean };
const fold = (chunks: Chunk[]) => chunks.reduce(stepTurn, emptyTurn());

// Before the fold, Loading folded the transcript with the pending lines and
// the queue appended as user lines (queued ones skipped): the reference.
function scanLoading(chunks: Chunk[], pending: string[], queue: string[]): boolean {
  let open = false;
  let sawAgent = false;
  const view: Chunk[] = [
    ...chunks,
    ...pending.map((text) => ({ type: 'user_text', text })),
    ...queue.map((text) => ({ type: 'user_text', text, queued: true })),
  ];
  for (const chunk of view) {
    if (chunk.queued) continue;
    if (chunk.type === 'user_text') [open, sawAgent] = [true, false];
    else if (chunk.type === 'turn_end' || chunk.type === 'error') [open, sawAgent] = [false, false];
    else if (open && ['text_delta', 'tool_call', 'tool_call_update', 'plan', 'permission'].includes(chunk.type)) {
      sawAgent = true;
    }
  }
  return open && !sawAgent;
}

test('Loading is a pending line, or an open turn with no agent output yet; the queue is ignored', () => {
  const chunks: Chunk[] = [
    { type: 'user_text', text: 'one' },
    { type: 'thought_delta', text: 'hm' },
    { type: 'text_delta', text: 'reply' },
    { type: 'turn_end' },
    { type: 'user_text', text: 'two' },
  ];
  for (let n = 0; n <= chunks.length; n++) {
    const prefix = chunks.slice(0, n);
    for (const pending of [[], ['sent']]) {
      for (const queue of [[], ['later']]) {
        assert.equal(
          loading(fold(prefix), pending),
          scanLoading(prefix, pending, queue),
          `after ${n}, pending ${pending}, queue ${queue}`,
        );
      }
    }
  }
});

test('Loading shows for a pending line and for a silent open turn, not for a reply under way', () => {
  assert.equal(loading(fold([]), []), false);
  assert.equal(loading(fold([]), ['sent']), true);
  assert.equal(loading(fold([{ type: 'user_text' }]), []), true);
  assert.equal(loading(fold([{ type: 'user_text' }, { type: 'text_delta', text: 'hi' }]), []), false);
  assert.equal(loading(fold([{ type: 'user_text' }, { type: 'text_delta', text: 'hi' }]), ['next']), true);
});

test('takePending removes the first matching line', () => {
  assert.deepEqual(takePending(['a', 'b', 'a'], 'a'), ['b', 'a']);
  assert.deepEqual(takePending(['a'], 'x'), ['a']);
});
