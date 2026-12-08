import assert from 'node:assert/strict';
import test from 'node:test';
import { searchChoices } from './model-search.ts';

const models = [
  { id: 'fast', name: 'Fast' },
  { id: 'smart', name: 'Smart' },
  { id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5' },
  { id: 'gpt-5', name: 'GPT-5' },
];
const names = (q: string) => searchChoices(models, q).map((m) => m.name);

test('an empty search lists every model in the agent order', () => {
  assert.deepEqual(names(''), ['Fast', 'Smart', 'Claude Sonnet 4.5', 'GPT-5']);
  assert.deepEqual(names('   '), ['Fast', 'Smart', 'Claude Sonnet 4.5', 'GPT-5']);
});

test('a search keeps the models whose name holds it, ignoring case', () => {
  assert.deepEqual(names('SONNET'), ['Claude Sonnet 4.5']);
  assert.deepEqual(names('s'), ['Fast', 'Smart', 'Claude Sonnet 4.5']);
});

test('a search matches a name alone, where the id differs', () => {
  assert.deepEqual(names('4.5'), ['Claude Sonnet 4.5']);
  assert.deepEqual(names('sonnet 4'), ['Claude Sonnet 4.5']);
});

test('a search also matches part of a model id', () => {
  assert.deepEqual(names('4-5'), ['Claude Sonnet 4.5']);
});

test('a search matching nothing lists nothing', () => {
  assert.deepEqual(names('zzz'), []);
});

test('a search matches the text as typed, not letters spread apart', () => {
  assert.deepEqual(names('ft'), []);
});
