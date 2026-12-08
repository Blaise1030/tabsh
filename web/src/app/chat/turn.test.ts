// Stop is shown while a turn has no ending, Loading until the agent shows
// something, and a permission row names the tool. Turn state is folded one
// chunk at a time, so a delta never rescans the thread.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyTurn, permissionLabel, stepTurn, type TurnState } from './turn.ts';

type Chunk = { type: string; text?: string; queued?: boolean };

const fold = (chunks: Chunk[]): TurnState => chunks.reduce(stepTurn, emptyTurn());
const open = (chunks: Chunk[]) => fold(chunks).open;
const waiting = (chunks: Chunk[]) => {
  const turn = fold(chunks);
  return turn.open && !turn.sawAgent;
};

// The scans the panel ran over every chunk on each flush, before the fold:
// the reference the step function must agree with.
function scanOpen(chunks: Chunk[]): boolean {
  let isOpen = false;
  for (const chunk of chunks) {
    if (chunk.type === 'user_text') isOpen = true;
    else if (chunk.type === 'turn_end' || chunk.type === 'error') isOpen = false;
  }
  return isOpen;
}

function scanWaiting(chunks: Chunk[]): boolean {
  let isOpen = false;
  let sawAgent = false;
  for (const chunk of chunks) {
    if (chunk.queued) continue;
    if (chunk.type === 'user_text') {
      isOpen = true;
      sawAgent = false;
    } else if (chunk.type === 'turn_end' || chunk.type === 'error') {
      isOpen = false;
      sawAgent = false;
    } else if (isOpen && ['text_delta', 'tool_call', 'tool_call_update', 'plan', 'permission'].includes(chunk.type)) {
      sawAgent = true;
    }
  }
  return isOpen && !sawAgent;
}

// Server transcripts: every chunk type, turns that end, fail, or are left open.
const FIXTURES: Chunk[][] = [
  [],
  [
    { type: 'thought_delta', text: 'launch' },
    { type: 'text_delta', text: 'before any prompt' },
  ],
  [
    { type: 'user_text', text: 'one' },
    { type: 'thought_delta', text: 'hm' },
    { type: 'plan' },
    { type: 'tool_call' },
    { type: 'tool_call_update' },
    { type: 'permission' },
    { type: 'permission_answered' },
    { type: 'text_delta', text: 'done' },
    { type: 'turn_end' },
    { type: 'user_text', text: 'two' },
    { type: 'error' },
    { type: 'text_delta', text: 'after the error' },
    { type: 'user_text', text: 'three' },
    { type: 'thought_delta', text: 'still thinking' },
  ],
  [
    { type: 'user_text', text: 'a' },
    { type: 'user_text', text: 'b' },
    { type: 'text_delta', text: 'reply' },
    { type: 'turn_end' },
    { type: 'turn_end' },
    { type: 'tool_call' },
    { type: 'user_text', text: 'c' },
  ],
];

test('the folded turn matches a full rescan at every prefix', () => {
  for (const chunks of FIXTURES) {
    for (let n = 0; n <= chunks.length; n++) {
      const prefix = chunks.slice(0, n);
      assert.equal(open(prefix), scanOpen(prefix), `open after ${n}: ${JSON.stringify(prefix)}`);
      assert.equal(waiting(prefix), scanWaiting(prefix), `waiting after ${n}: ${JSON.stringify(prefix)}`);
    }
  }
});

test('a turn is open from the user message until it ends or fails', () => {
  assert.equal(open([]), false);
  assert.equal(open([{ type: 'user_text' }]), true);
  assert.equal(open([{ type: 'user_text' }, { type: 'permission' }]), true);
  assert.equal(open([{ type: 'user_text' }, { type: 'turn_end' }]), false);
  assert.equal(open([{ type: 'user_text' }, { type: 'error' }]), false);
  assert.equal(open([{ type: 'user_text' }, { type: 'turn_end' }, { type: 'user_text' }]), true);
});

test('waiting ends once the agent has produced a visible chunk', () => {
  assert.equal(waiting([{ type: 'user_text' }]), true);
  assert.equal(waiting([{ type: 'user_text' }, { type: 'thought_delta' }]), true);
  assert.equal(waiting([{ type: 'user_text' }, { type: 'text_delta' }]), false);
  assert.equal(waiting([{ type: 'user_text' }, { type: 'tool_call' }]), false);
  assert.equal(waiting([{ type: 'user_text' }, { type: 'turn_end' }]), false);
});

test('queued follow-ups do not reopen waiting after the agent has replied', () => {
  assert.equal(waiting([{ type: 'user_text' }, { type: 'text_delta' }, { type: 'user_text', queued: true }]), false);
});

test('a step leaves the previous state as it was', () => {
  const before = fold([{ type: 'user_text', text: 'one' }]);
  const copy = structuredClone(before);
  stepTurn(before, { type: 'thought_delta', text: 'x' });
  stepTurn(before, { type: 'user_text', text: 'two' });
  stepTurn(before, { type: 'turn_end' });
  assert.deepEqual(before, copy);
});

test('a permission row names the tool', () => {
  assert.equal(permissionLabel({ title: 'Fake tool' }), 'Fake tool');
  assert.equal(permissionLabel({ name: 'Bash' }), 'Bash');
  assert.equal(permissionLabel({ title: '  ' }), 'Permission requested');
  assert.equal(permissionLabel(null), 'Permission requested');
});
