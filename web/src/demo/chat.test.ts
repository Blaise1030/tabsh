// The pretend daemon's chat stream speaks the real one's wire format: ids
// `<epoch>:<n>`, `resume=` honoured within its epoch, `event: reset` before
// every full replay. Parsed here with the app's own SSE reader.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type ChatStreamEvent, feedSse } from '../app/chat/client.ts';
import { chunkFrame, demoConfig, demoSetConfig, openingFrames, recordChunk } from './chat.ts';

const history = [
  { type: 'user_text', session_id: 's', text: 'hi' },
  { type: 'text_delta', session_id: 's', text: 'yo' },
  { type: 'turn_end', session_id: 's', stop_reason: 'end_turn' },
];

const events = (frames: string[]): ChatStreamEvent[] => feedSse('', frames.join('')).events;
const ids = (frames: string[]) => events(frames).map((e) => (e.kind === 'reset' ? `reset ${e.n}` : e.id));

test('with no resume the stream sends reset {n}, then ids 1 to n', () => {
  assert.deepEqual(ids(openingFrames(history, 'demo-a', null)), ['reset 3', 'demo-a:1', 'demo-a:2', 'demo-a:3']);
  const first = events(openingFrames(history, 'demo-a', null))[1];
  assert.deepEqual(first, { kind: 'chunk', id: 'demo-a:1', chunk: history[0] });
});

test('a resume in this epoch sends the chunks after the cursor, or nothing at the end', () => {
  assert.deepEqual(ids(openingFrames(history, 'demo-a', 'demo-a:1')), ['demo-a:2', 'demo-a:3']);
  assert.deepEqual(ids(openingFrames(history, 'demo-a', 'demo-a:0')), ['demo-a:1', 'demo-a:2', 'demo-a:3']);
  assert.deepEqual(openingFrames(history, 'demo-a', 'demo-a:3'), []);
});

test('an unusable resume resets and replays everything', () => {
  for (const resume of ['demo-b:1', 'demo-a:4', 'demo-a:-1', 'demo-a:x', 'demo-a', '']) {
    assert.deepEqual(
      ids(openingFrames(history, 'demo-a', resume)),
      ['reset 3', 'demo-a:1', 'demo-a:2', 'demo-a:3'],
      `resume=${resume}`,
    );
  }
});

test('a chunk pushed later carries the next position', () => {
  const pushed = { type: 'text_delta', session_id: 's', text: 'more' };
  assert.deepEqual(events([chunkFrame('demo-a', 4, pushed)]), [{ kind: 'chunk', id: 'demo-a:4', chunk: pushed }]);
});

test('a recorded chunk joins the history and is framed at its new position', () => {
  const log = [...history];
  const pushed = { type: 'text_delta', session_id: 's', text: 'more' };
  assert.deepEqual(events([recordChunk(log, 'demo-a', pushed)]), [{ kind: 'chunk', id: 'demo-a:4', chunk: pushed }]);
  assert.equal(log.length, 4);
  // A cursor at that position resumes after it.
  assert.deepEqual(openingFrames(log, 'demo-a', 'demo-a:4'), []);
});

// The popover reads `…/chat/config`; the demo's agent has only its model list.
test('the demo answers the config route with its models as the model role', () => {
  const models = {
    current: 'b',
    options: [
      { id: 'a', name: 'Alpha' },
      { id: 'b', name: 'Beta', description: 'The second' },
    ],
  };
  assert.deepEqual(demoConfig(models), {
    options: [
      {
        id: 'model',
        name: 'Model',
        role: 'model',
        current: 'b',
        options: [
          { id: 'a', name: 'Alpha' },
          { id: 'b', name: 'Beta', description: 'The second' },
        ],
      },
    ],
  });
});

test('the demo config follows the models it is given', () => {
  const models = { current: 'a', options: [{ id: 'a', name: 'Alpha' }] };
  assert.equal(demoConfig(models).options[0]?.current, 'a');
  models.current = 'b';
  models.options.push({ id: 'b', name: 'Beta' });
  const [model] = demoConfig(models).options;
  assert.equal(model?.current, 'b');
  assert.deepEqual(
    model?.options.map((o) => o.id),
    ['a', 'b'],
  );
});

// `POST …/chat/config` in the demo: the picked model becomes the current one,
// and the answer is the refreshed config, as the real daemon's is.
test('the demo applies a picked model and answers the refreshed config', () => {
  const models = {
    current: 'a',
    options: [
      { id: 'a', name: 'Alpha' },
      { id: 'b', name: 'Beta' },
    ],
  };
  const answer = demoSetConfig(models, 'model', 'b');
  assert.equal(models.current, 'b');
  assert.equal(answer.options[0]?.current, 'b');
  assert.deepEqual(answer, demoConfig(models));
});

test('the demo ignores a value its model list does not offer, or another option', () => {
  const models = { current: 'a', options: [{ id: 'a', name: 'Alpha' }] };
  assert.equal(demoSetConfig(models, 'model', 'nope').options[0]?.current, 'a');
  assert.equal(demoSetConfig(models, 'effort', 'a').options[0]?.current, 'a');
  assert.equal(models.current, 'a');
});
