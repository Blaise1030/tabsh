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
  assert.equal(modeIcon('yolo', 'YOLO'), 'bot');
});

test('a mode that only reads or plans wears the map', () => {
  assert.equal(modeIcon('plan', 'Plan Mode'), 'map');
  assert.equal(modeIcon('read-only', 'Read Only'), 'map');
  assert.equal(modeIcon('read_only', 'Read only'), 'map');
  assert.equal(modeIcon('review', 'Review'), 'map');
});

test('a mode that asks first wears the shield', () => {
  assert.equal(modeIcon('ask', 'Ask'), 'shield');
  assert.equal(modeIcon('default', 'Default'), 'shield');
  assert.equal(modeIcon('x', 'Ask permission'), 'shield');
  assert.equal(modeIcon('confirm', 'Confirm each step'), 'shield');
});

test('either the id or the name alone decides the icon', () => {
  assert.equal(modeIcon('m2', 'Plan'), 'map');
  assert.equal(modeIcon('plan', 'Second'), 'map');
  assert.equal(modeIcon('x', 'Build'), 'bot');
  assert.equal(modeIcon('build', 'X'), 'bot');
  assert.equal(modeIcon('m3', 'Ask'), 'shield');
});

test('a pattern matches whole words only', () => {
  assert.equal(modeIcon('allowlist', 'Allowlist'), 'neutral');
  assert.equal(modeIcon('autocomplete', 'Autocomplete'), 'neutral');
  assert.equal(modeIcon('planet', 'Planet'), 'neutral');
  assert.equal(modeIcon('task', 'Task'), 'neutral');
  assert.equal(modeIcon('reviewer', 'Reviewer'), 'neutral');
});

test('a mode matching two kinds wears the more permissive one, so the icon over-warns', () => {
  assert.equal(modeIcon('code-review', 'Code Review'), 'bot');
  assert.equal(modeIcon('plan-auto', 'Plan (auto)'), 'bot');
  assert.equal(modeIcon('ask-build', 'Ask before build'), 'bot');
  assert.equal(modeIcon('plan-ask', 'Plan, ask first'), 'map');
  assert.equal(modeIcon('default', 'Default (read-only)'), 'map');
});

test('a mode matching no pattern wears the neutral icon, not a safety cue', () => {
  assert.equal(modeIcon('zen', 'Zen'), 'neutral');
  assert.equal(modeIcon('unrestricted', 'Unrestricted'), 'neutral');
  assert.equal(modeIcon('', ''), 'neutral');
});
