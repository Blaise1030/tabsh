// The page's kept tool output (X2.4): the text of each answer by the `at` of
// the stand-in it replaced, asked for once, no size cap, cleared on `reset`.
// These fail if a second ask is sent, a text is dropped, or an answer that was
// in flight when the history was replaced lands in the new one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createToolOutputs, type KeptTexts } from './outputs.ts';

function harness(answer: (at: string) => Promise<Record<string, unknown>>) {
  let kept: KeptTexts = {};
  const asked: string[] = [];
  const outputs = createToolOutputs(
    (at) => {
      asked.push(at);
      return answer(at);
    },
    { get: () => kept, set: (next) => (kept = next) },
  );
  return { outputs, asked, kept: () => kept };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

test('an answer is kept as text, and asking again sends nothing', async () => {
  const h = harness(async () => ({ content: [{ content: { text: 'kept text' } }], rawOutput: 'raw' }));
  h.outputs.ask('e-1:2');
  await settle();
  assert.deepEqual(h.kept(), { 'e-1:2': { content: 'kept text', rawOutput: 'raw' } });
  h.outputs.ask('e-1:2');
  await settle();
  assert.deepEqual(h.asked, ['e-1:2']);
});

test('asking while the first ask is in flight sends nothing more', async () => {
  const h = harness(() => new Promise(() => {}));
  h.outputs.ask('e-1:2');
  h.outputs.ask('e-1:2');
  h.outputs.ask('e-1:5');
  assert.deepEqual(h.asked, ['e-1:2', 'e-1:5']);
});

test('an answer with no text is kept too, so the row says "No output." and does not ask again', async () => {
  const h = harness(async () => ({ content: [{ type: 'diff', path: 'a', newText: 'n' }] }));
  h.outputs.ask('e-1:2');
  await settle();
  assert.deepEqual(h.kept(), { 'e-1:2': {} });
  h.outputs.ask('e-1:2');
  assert.equal(h.asked.length, 1);
});

test('a text of any size is kept whole', async () => {
  const big = 'x'.repeat(2_000_000);
  const h = harness(async () => ({ rawOutput: big }));
  h.outputs.ask('e-1:2');
  await settle();
  assert.equal(h.kept()['e-1:2']?.rawOutput, big);
});

test('clear empties the map, and the next ask sends a request again', async () => {
  const h = harness(async () => ({ rawOutput: 'text' }));
  h.outputs.ask('e-1:2');
  await settle();
  h.outputs.clear();
  assert.deepEqual(h.kept(), {});
  h.outputs.ask('e-1:2');
  await settle();
  assert.deepEqual(h.asked, ['e-1:2', 'e-1:2']);
  assert.deepEqual(h.kept(), { 'e-1:2': { rawOutput: 'text' } });
});

test('an answer that was in flight when the map was cleared is dropped', async () => {
  let release: (fields: Record<string, unknown>) => void = () => {};
  const h = harness(() => new Promise((resolve) => (release = resolve)));
  h.outputs.ask('e-1:2');
  h.outputs.clear();
  release({ rawOutput: 'from the old history' });
  await settle();
  assert.deepEqual(h.kept(), {});
});

test('a failed ask keeps nothing, and the next ask sends a request again', async () => {
  let fail = true;
  const h = harness(async () => {
    if (fail) throw new Error('offline');
    return { rawOutput: 'text' };
  });
  h.outputs.ask('e-1:2');
  await settle();
  assert.deepEqual(h.kept(), {});
  fail = false;
  h.outputs.ask('e-1:2');
  await settle();
  assert.deepEqual(h.kept(), { 'e-1:2': { rawOutput: 'text' } });
  assert.equal(h.asked.length, 2);
});

test('an answer in flight from before a clear never lands under an ask made after it', async () => {
  const pending: ((fields: Record<string, unknown>) => void)[] = [];
  const h = harness(() => new Promise((resolve) => pending.push(resolve)));
  h.outputs.ask('e-1:2'); // the old history's
  h.outputs.clear();
  h.outputs.ask('e-1:2'); // the new history's, same position
  assert.equal(h.asked.length, 2);
  pending[0]!({ rawOutput: 'from the old history' });
  await settle();
  assert.deepEqual(h.kept(), {}, 'the old answer is dropped');
  pending[1]!({ rawOutput: 'from the new history' });
  await settle();
  assert.deepEqual(h.kept(), { 'e-1:2': { rawOutput: 'from the new history' } });
});

test('nothing is evicted: many outputs are all kept', async () => {
  const h = harness(async (at) => ({ rawOutput: `text of ${at}` }));
  for (let n = 1; n <= 1000; n++) h.outputs.ask(`e-1:${n}`);
  await settle();
  assert.equal(Object.keys(h.kept()).length, 1000);
  assert.equal(h.kept()['e-1:1']?.rawOutput, 'text of e-1:1');
  h.outputs.ask('e-1:1');
  assert.equal(h.asked.length, 1000);
});
