// The page's kept tool output (X2.4): the text of each answer by the `at` of
// the stand-in it replaced, asked for once, no size cap, cleared on `reset`.
// These fail if a second ask is sent, a text is dropped, or an answer that was
// in flight when the history was replaced lands in the new one.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createToolOutputs, type KeptTexts, type OutputFailures } from './outputs.ts';

function harness(answer: (at: string, signal: AbortSignal) => Promise<Record<string, unknown>>) {
  let kept: KeptTexts = {};
  let failures: OutputFailures = {};
  const asked: string[] = [];
  const signals: AbortSignal[] = [];
  const outputs = createToolOutputs(
    (at, signal) => {
      asked.push(at);
      signals.push(signal);
      return answer(at, signal);
    },
    { get: () => kept, set: (next) => (kept = next) },
    { get: () => failures, set: (next) => (failures = next) },
  );
  return { outputs, asked, signals, kept: () => kept };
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

const offline = () => Promise.reject(new TypeError('Failed to fetch'));
const status = (code: number) => () => Promise.reject(Object.assign(new Error(`HTTP ${code}`), { status: code }));

test('X4.1 a failed ask is recorded, by how it failed', async () => {
  for (const [answer, expected] of [
    [offline, 'failed'],
    [status(401), 'failed'],
    [status(500), 'failed'],
    [status(404), 'gone'],
    [status(410), 'gone'],
  ] as const) {
    const h = harness(answer);
    h.outputs.ask('e-1:2');
    await settle();
    assert.deepEqual(h.outputs.failed(), { 'e-1:2': expected }, String(answer));
  }
});

test('X4.1 the page never asks again by itself after a failure', async () => {
  const h = harness(offline);
  h.outputs.ask('e-1:2');
  await settle();
  // Another row's answer lands, and the open row's effect asks for it again.
  h.outputs.ask('e-1:5');
  await settle();
  h.outputs.ask('e-1:2');
  h.outputs.ask('e-1:2');
  await settle();
  assert.deepEqual(h.asked, ['e-1:2', 'e-1:5']);
});

test('X4.4 a failed ask keeps nothing, and retry asks again and keeps the answer', async () => {
  let fail = true;
  const h = harness(async () => {
    if (fail) throw new TypeError('offline');
    return { rawOutput: 'text' };
  });
  h.outputs.ask('e-1:2');
  await settle();
  assert.deepEqual(h.kept(), {});
  fail = false;
  h.outputs.retry('e-1:2');
  assert.deepEqual(h.outputs.failed(), {}, 'the failure is gone while the request is on its way');
  await settle();
  assert.deepEqual(h.asked, ['e-1:2', 'e-1:2']);
  assert.deepEqual(h.kept(), { 'e-1:2': { rawOutput: 'text' } });
  assert.deepEqual(h.outputs.failed(), {});
});

test('X4.1 retry that fails again is told again', async () => {
  const h = harness(offline);
  h.outputs.ask('e-1:2');
  await settle();
  h.outputs.retry('e-1:2');
  await settle();
  assert.deepEqual(h.asked, ['e-1:2', 'e-1:2']);
  assert.deepEqual(h.outputs.failed(), { 'e-1:2': 'failed' });
});

test('X4.2 retry sends nothing for an output that is gone, or one never asked for', async () => {
  const h = harness(status(410));
  h.outputs.ask('e-1:2');
  await settle();
  h.outputs.retry('e-1:2');
  h.outputs.retry('e-1:9');
  await settle();
  assert.deepEqual(h.asked, ['e-1:2']);
  assert.deepEqual(h.outputs.failed(), { 'e-1:2': 'gone' });
});

test('X4.3 release aborts a request in flight and drops its answer, and a later ask is sent', async () => {
  let release: (fields: Record<string, unknown>) => void = () => {};
  const h = harness(() => new Promise((resolve) => (release = resolve)));
  h.outputs.ask('e-1:2');
  h.outputs.release('e-1:2');
  assert.equal(h.signals[0]?.aborted, true);
  release({ rawOutput: 'late' });
  await settle();
  assert.deepEqual(h.kept(), {});
  assert.deepEqual(h.outputs.failed(), {});
  h.outputs.ask('e-1:2');
  assert.equal(h.asked.length, 2);
  assert.equal(h.signals[1]?.aborted, false);
});

test('X4.3 an aborted request that rejects is not a failure', async () => {
  const h = harness(
    (_at, signal) =>
      new Promise((_resolve, reject) =>
        signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError'))),
      ),
  );
  h.outputs.ask('e-1:2');
  h.outputs.release('e-1:2');
  await settle();
  assert.deepEqual(h.outputs.failed(), {});
});

test('X4.3 clear aborts every request in flight and forgets the failures', async () => {
  const h = harness((at) => (at === 'e-1:2' ? offline() : new Promise(() => {})));
  h.outputs.ask('e-1:2');
  await settle();
  h.outputs.ask('e-1:5');
  h.outputs.ask('e-1:6');
  assert.deepEqual(h.outputs.failed(), { 'e-1:2': 'failed' });
  h.outputs.clear();
  assert.deepEqual(
    h.signals.map((s) => s.aborted),
    [false, true, true],
  );
  assert.deepEqual(h.outputs.failed(), {});
  h.outputs.ask('e-1:2');
  assert.equal(h.asked.length, 4, 'a failure from the old history does not stop the new one asking');
});

test('release leaves a request for another position, and a kept answer, alone', async () => {
  const h = harness((at) => (at === 'e-1:2' ? Promise.resolve({ rawOutput: 'two' }) : new Promise(() => {})));
  h.outputs.ask('e-1:2');
  h.outputs.ask('e-1:5');
  await settle();
  h.outputs.release('e-1:2');
  h.outputs.release('e-1:9');
  assert.deepEqual(
    h.signals.map((s) => s.aborted),
    [false, false],
  );
  assert.deepEqual(h.kept(), { 'e-1:2': { rawOutput: 'two' } });
});

test('X4.3 a request that fails after its release or the clear is not told as a failure', async () => {
  const late: ((error: unknown) => void)[] = [];
  const h = harness(() => new Promise((_resolve, reject) => late.push(reject)));
  h.outputs.ask('e-1:2');
  h.outputs.release('e-1:2');
  h.outputs.ask('e-1:5');
  h.outputs.clear();
  late[0]!(new TypeError('Failed to fetch'));
  late[1]!(new TypeError('Failed to fetch'));
  await settle();
  assert.deepEqual(h.outputs.failed(), {});
  // The same position asked again after the release is the new request's to answer.
  h.outputs.ask('e-1:2');
  late[2]!(Object.assign(new Error('gone'), { status: 410 }));
  await settle();
  assert.deepEqual(h.outputs.failed(), { 'e-1:2': 'gone' });
});

test('X4.2 a reset forgets a gone output, and its row asks for its new position', async () => {
  const h = harness(async (at) => {
    if (at === 'old:2') throw Object.assign(new Error('gone'), { status: 410 });
    return { rawOutput: `text of ${at}` };
  });
  h.outputs.ask('old:2');
  await settle();
  assert.deepEqual(h.outputs.failed(), { 'old:2': 'gone' });
  h.outputs.clear();
  assert.deepEqual(h.outputs.failed(), {});
  h.outputs.ask('new:2');
  await settle();
  assert.deepEqual(h.kept(), { 'new:2': { rawOutput: 'text of new:2' } });
});
