// Stop is shown while a turn has no ending, and a permission row names the tool.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { permissionChoices, permissionLabel, primaryChoice, turnOpen, turnWaiting } from './turn.ts';

test('a turn is open from the user message until it ends or fails', () => {
  assert.equal(turnOpen([]), false);
  assert.equal(turnOpen([{ type: 'user_text' }]), true);
  assert.equal(turnOpen([{ type: 'user_text' }, { type: 'permission' }]), true);
  assert.equal(turnOpen([{ type: 'user_text' }, { type: 'turn_end' }]), false);
  assert.equal(turnOpen([{ type: 'user_text' }, { type: 'error' }]), false);
  assert.equal(turnOpen([{ type: 'user_text' }, { type: 'turn_end' }, { type: 'user_text' }]), true);
});

test('waiting ends once the agent has produced a visible chunk', () => {
  assert.equal(turnWaiting([{ type: 'user_text' }]), true);
  assert.equal(turnWaiting([{ type: 'user_text' }, { type: 'thought_delta' }]), true);
  assert.equal(turnWaiting([{ type: 'user_text' }, { type: 'text_delta' }]), false);
  assert.equal(turnWaiting([{ type: 'user_text' }, { type: 'tool_call' }]), false);
  assert.equal(turnWaiting([{ type: 'user_text' }, { type: 'turn_end' }]), false);
});

test('queued follow-ups do not reopen waiting after the agent has replied', () => {
  assert.equal(
    turnWaiting([{ type: 'user_text' }, { type: 'text_delta' }, { type: 'user_text', queued: true }]),
    false,
  );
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
