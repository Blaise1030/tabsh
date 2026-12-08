// The popover's pure side: which option plays which role, what the trigger
// says, and the options an older daemon's model and mode routes make.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type ChatConfigOption, legacyOptions } from './client.ts';
import { configRoles, providers, triggerLabel } from './config-roles.ts';

const option = (
  id: string,
  role: ChatConfigOption['role'],
  current: string,
  choices: [string, string][],
): ChatConfigOption => ({
  id,
  name: id,
  role,
  current,
  options: choices.map(([cid, name]) => ({ id: cid, name })),
});

const opus = option('model', 'model', 'opus', [
  ['opus', 'Opus 5.5'],
  ['sonnet', 'Sonnet 5.5'],
]);
const high = option('effort', 'effort', 'high', [
  ['default', 'Default'],
  ['low', 'Low'],
  ['high', 'High'],
]);
const ask = option('mode', 'mode', 'ask', [
  ['ask', 'Ask'],
  ['code', 'Code'],
]);

test('configRoles picks each option by its role, not its position or id', () => {
  const roles = configRoles([
    ask,
    { ...high, id: 'reasoning_effort' },
    opus,
    option('agent', undefined, 'a', [['a', 'A']]),
  ]);
  assert.equal(roles.model, opus);
  assert.equal(roles.mode, ask);
  assert.equal(roles.effort?.id, 'reasoning_effort');
  assert.equal(roles.speed, null);
  assert.equal(roles.ultracode, null);
});

test('the label is the model name and the effort name', () => {
  assert.equal(triggerLabel(configRoles([opus, high])), 'Opus 5.5 High');
});

test('the label is the model name alone for the default effort or no effort', () => {
  assert.equal(triggerLabel(configRoles([opus, { ...high, current: 'default' }])), 'Opus 5.5');
  assert.equal(triggerLabel(configRoles([opus])), 'Opus 5.5');
  assert.equal(triggerLabel(configRoles([opus, ask])), 'Opus 5.5');
});

test('the label is the current mode name when the agent has no model option', () => {
  assert.equal(triggerLabel(configRoles([ask])), 'Ask');
  assert.equal(triggerLabel(configRoles([{ ...ask, current: 'code' }])), 'Code');
});

test('there is no label when the agent has neither a model nor a mode', () => {
  assert.equal(triggerLabel(configRoles([high])), null);
  assert.equal(triggerLabel(configRoles([])), null);
});

test('an unknown current value shows its id rather than nothing', () => {
  assert.equal(triggerLabel(configRoles([{ ...opus, current: 'opus-next' }])), 'opus-next');
});

test('an older daemon gives the model and the mode, and only those', () => {
  const options = legacyOptions(
    {
      current: 'fast',
      options: [
        { id: 'fast', name: 'Fast', description: 'Quick' },
        { id: 'smart', name: 'Smart' },
      ],
    },
    { current: 'ask', options: [{ id: 'ask', name: 'Ask' }] },
  );
  assert.deepEqual(options, [
    {
      id: 'model',
      name: 'Model',
      role: 'model',
      current: 'fast',
      options: [
        { id: 'fast', name: 'Fast', description: 'Quick' },
        { id: 'smart', name: 'Smart' },
      ],
    },
    { id: 'mode', name: 'Mode', role: 'mode', current: 'ask', options: [{ id: 'ask', name: 'Ask' }] },
  ]);
});

test('an older daemon with no list for a role gives no option for it', () => {
  assert.deepEqual(legacyOptions(null, null), []);
  assert.deepEqual(
    legacyOptions({ current: null, options: [] }, { current: 'ask', options: [{ id: 'ask', name: 'Ask' }] }).map(
      (o) => o.role,
    ),
    ['mode'],
  );
});

// F2.4, F2.5: the vendor rail's entries.
const choice = (id: string, name: string) => ({ id, name });
const fast = choice('fast', 'Fast');
const smart = choice('smart', 'Smart');
const sonnet = choice('claude-sonnet-4-5', 'Claude Sonnet 4.5');
const opusChoice = choice('claude-opus-5-5', 'Claude Opus 5.5');
const gpt = choice('gpt-5', 'GPT-5');
const gemini = choice('gemini-3', 'Gemini 3');

test('providers lists All, then each vendor in first-seen order, then Other for what no rule matched', () => {
  const rail = providers([fast, gpt, sonnet, smart, opusChoice, gemini]);
  assert.deepEqual(
    rail.map((p) => [p.id, p.label, p.brand]),
    [
      ['all', 'All', null],
      ['openai', 'OpenAI', 'openai'],
      ['claude', 'Claude', 'claude'],
      ['gemini', 'Gemini', 'gemini'],
      ['other', 'Other', null],
    ],
  );
  // All holds every model; a vendor holds its own, in the agent's order; Other holds the unmatched ones.
  assert.deepEqual(rail[0]?.choices, [fast, gpt, sonnet, smart, opusChoice, gemini]);
  assert.deepEqual(rail[1]?.choices, [gpt]);
  assert.deepEqual(rail[2]?.choices, [sonnet, opusChoice]);
  assert.deepEqual(rail[4]?.choices, [fast, smart]);
});

test('providers leaves Other out when every model matched a vendor', () => {
  assert.deepEqual(
    providers([sonnet, gpt]).map((p) => p.id),
    ['all', 'claude', 'openai'],
  );
});

test('providers gives no rail for fewer than two vendors', () => {
  assert.deepEqual(providers([]), []);
  assert.deepEqual(providers([fast, smart]), []);
  assert.deepEqual(providers([sonnet, opusChoice]), []);
  // Unmatched models are not a second vendor.
  assert.deepEqual(providers([sonnet, fast]), []);
});
