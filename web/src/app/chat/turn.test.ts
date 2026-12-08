// Stop is shown while a turn has no ending, Loading until the agent shows
// something, and a permission row names the tool. Turn state is folded one
// chunk at a time, so a delta never rescans the thread.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyTurn, permissionChoices, permissionLabel, primaryChoice, stepTurn, type TurnState } from './turn.ts';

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

test("a permission row offers the agent's own options, in its order", () => {
  assert.deepEqual(
    permissionChoices([
      { optionId: 'once', name: 'Allow once', kind: 'allow_once' },
      { optionId: 'always', name: 'Allow always', kind: 'allow_always' },
      { optionId: 'no', name: 'Reject', kind: 'reject_once' },
    ]),
    [
      { id: 'once', name: 'Allow once', kind: 'allow_once', allow: true },
      { id: 'always', name: 'Allow always', kind: 'allow_always', allow: true },
      { id: 'no', name: 'Reject', kind: 'reject_once', allow: false },
    ],
  );
});

test('a permission option without an id is skipped; one without a name shows its id', () => {
  assert.deepEqual(
    permissionChoices([{ name: 'No id', kind: 'allow_once' }, { optionId: 'x', kind: 'reject_always' }, 'junk']),
    [{ id: 'x', name: 'x', kind: 'reject_always', allow: false }],
  );
  assert.deepEqual(permissionChoices(undefined), []);
  assert.deepEqual(permissionChoices({}), []);
});

// The daemon prefers a once-option whatever order the agent lists them; the
// emphasised button must not be a permanent grant just because it came first.
test('the primary choice is the first allow-once option, not an allow-always listed before it', () => {
  const choices = permissionChoices([
    { optionId: 'always', name: 'Always', kind: 'allow_always' },
    { optionId: 'once', name: 'Once', kind: 'allow_once' },
    { optionId: 'no', name: 'No', kind: 'reject_once' },
  ]);
  assert.equal(primaryChoice(choices)?.id, 'once');
});

test('with no allow-once option the first allowing one is primary; with none, nothing is', () => {
  assert.equal(
    primaryChoice(
      permissionChoices([
        { optionId: 'no', kind: 'reject_once' },
        { optionId: 'always', kind: 'allow_always' },
      ]),
    )?.id,
    'always',
  );
  assert.equal(primaryChoice(permissionChoices([{ optionId: 'no', kind: 'reject_once' }])), undefined);
});

// Model Selector F6.4: the model button reloads what the agent reports when a turn ends. A
// fast turn arrives in one flush, so `open` is false before and after; `ended` is what moves.
test('ended counts the turns that closed, even when open never shows true', () => {
  const user = { type: 'user_text' };
  assert.equal(fold([]).ended, 0);
  assert.equal(fold([user]).ended, 0);
  assert.equal(fold([user, { type: 'turn_end' }]).ended, 1);
  assert.equal(
    fold([user, { type: 'text_delta', text: 'hi' }, { type: 'turn_end' }, user, { type: 'error' }]).ended,
    2,
  );
  // A turn the user queued on the client is not one the agent ran.
  assert.equal(fold([{ type: 'turn_end', queued: true }]).ended, 0);
  // Output in the middle of a turn changes nothing.
  assert.equal(fold([user, { type: 'text_delta', text: 'hi' }, { type: 'plan' }]).ended, 0);
  // Folding a turn_end that closes nothing (a late one) still counts: the agent did report.
  assert.equal(fold([{ type: 'turn_end' }]).ended, 1);
});
