import assert from 'node:assert/strict';
import test from 'node:test';
import { modeIcon } from './mode-icon.ts';

test('a mode that lets the agent act wears the bot', () => {
  assert.equal(modeIcon('bypassPermissions', 'Bypass Permissions'), 'bot');
  assert.equal(modeIcon('acceptEdits', 'Accept Edits'), 'bot');
  assert.equal(modeIcon('auto', 'Auto'), 'bot');
  assert.equal(modeIcon('agent', 'Agent'), 'bot');
  assert.equal(modeIcon('build', 'Build'), 'bot');
  assert.equal(modeIcon('code', 'Code'), 'bot');
  assert.equal(modeIcon('full-access', 'Full Access'), 'bot');
});

test('a mode that only reads or plans wears the map', () => {
  assert.equal(modeIcon('plan', 'Plan Mode'), 'map');
  assert.equal(modeIcon('read-only', 'Read Only'), 'map');
  assert.equal(modeIcon('review', 'Review'), 'map');
});

test('a mode that asks first wears the shield', () => {
  assert.equal(modeIcon('ask', 'Ask'), 'shield');
  assert.equal(modeIcon('default', 'Default'), 'shield');
  assert.equal(modeIcon('confirm', 'Confirm each step'), 'shield');
});

test('either the id or the name alone decides the icon', () => {
  assert.equal(modeIcon('m2', 'Plan'), 'map');
  assert.equal(modeIcon('plan', 'Second'), 'map');
  assert.equal(modeIcon('x', 'Build'), 'bot');
  assert.equal(modeIcon('build', 'X'), 'bot');
});

test('a mode matching no pattern falls back to the shield', () => {
  assert.equal(modeIcon('zen', 'Zen'), 'shield');
  assert.equal(modeIcon('', ''), 'shield');
});
