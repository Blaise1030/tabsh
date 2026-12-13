import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  type KnownModels,
  modelIn,
  modelsFor,
  plainModel,
  providerForAcp,
  recordModels,
  reportedAgo,
  takesModel,
  withModel,
} from './agent-models.ts';
import type { Provider } from './schema.ts';

test('plainModel takes ids made of letters, digits and . _ / : @ + -, up to 128, starting with a letter or digit', () => {
  for (const id of ['opus', 'gpt-5-codex', 'anthropic/claude-sonnet-4.5', 'org:model@v2', 'a+b_c', 'm'.repeat(128)]) {
    assert.equal(plainModel(id), true, id);
  }
  for (const id of [
    '',
    'a b',
    'x;rm -rf ~',
    '$(id)',
    '`id`',
    "o'p",
    'sonnet[1m]',
    'm'.repeat(129),
    '--dangerously-skip-permissions',
    '-m',
    '.hidden',
  ]) {
    assert.equal(plainModel(id), false, id);
  }
});

test('takesModel says whether a command has a {model} placeholder', () => {
  assert.equal(takesModel('claude --model {model} {prompt}'), true);
  assert.equal(takesModel('muse {prompt}'), false);
});

test('withModel fills {model}, or drops it and the flag before it for Default', () => {
  assert.equal(withModel('claude --model {model} {prompt}', 'opus'), 'claude --model opus {prompt}');
  assert.equal(withModel('codex -m {model} {prompt}', 'gpt-5'), 'codex -m gpt-5 {prompt}');
  assert.equal(withModel('x --model={model} {prompt}', 'm1'), 'x --model=m1 {prompt}');
  assert.equal(withModel('claude --model {model} {prompt}', null), 'claude {prompt}');
  assert.equal(withModel('codex -m {model} {prompt}', null), 'codex {prompt}');
  assert.equal(withModel('x --model={model} {prompt}', null), 'x {prompt}');
  assert.equal(withModel('x {model} {prompt}', null), 'x {prompt}');
  assert.equal(withModel('muse {prompt}', 'opus'), 'muse {prompt}');
  // A quoted placeholder is still the flag's value.
  assert.equal(withModel('claude --model "{model}" {prompt}', null), 'claude {prompt}');
  assert.equal(withModel("claude --model '{model}' {prompt}", 'opus'), "claude --model 'opus' {prompt}");
  // A {model} inside the flag's value takes the flag with it.
  assert.equal(withModel('opencode --model anthropic/{model} --prompt {prompt}', null), 'opencode --prompt {prompt}');
  assert.equal(
    withModel('opencode --model anthropic/{model} {prompt}', 'opus'),
    'opencode --model anthropic/opus {prompt}',
  );
});

test('modelIn finds the model a stored command was made with from its template', () => {
  const t = 'claude --model {model} {prompt}';
  assert.equal(modelIn(t, 'claude --model opus {prompt}'), 'opus');
  assert.equal(modelIn(t, 'claude {prompt}'), null, 'Default dropped the flag');
  assert.equal(modelIn(t, t), null, 'an older card stored the template itself');
  assert.equal(modelIn('codex -m {model} {prompt}', 'codex {prompt}'), null);
  assert.equal(modelIn('x --model={model} {prompt}', 'x --model=m1 {prompt}'), 'm1');
  assert.equal(modelIn('muse {prompt}', 'muse {prompt}'), null);
  assert.equal(modelIn(t, 'codex {prompt}'), undefined, 'another agent');
  assert.equal(modelIn(t, 'claude --model x;id {prompt}'), undefined, 'not a plain id');
  assert.equal(modelIn('muse {prompt}', 'muse --fast {prompt}'), undefined);
});

test('withModel never types an id that is not plain: it runs the default instead', () => {
  assert.equal(withModel('claude --model {model} {prompt}', 'opus; rm -rf ~'), 'claude {prompt}');
});

const providers: Provider[] = [
  { name: 'Claude Code', command: 'claude --model {model} {prompt}', resume: '', acp: 'npx claude-acp' },
  { name: 'muse', command: 'muse {prompt}', resume: '', acp: 'muse acp' },
  { name: 'Plain', command: 'plain {prompt}', resume: '' },
];

test('providerForAcp finds the provider a UI card runs, by its ACP command', () => {
  assert.equal(providerForAcp(providers, '  npx claude-acp ')?.name, 'Claude Code');
  assert.equal(providerForAcp(providers, 'other acp'), undefined);
  assert.equal(providerForAcp(providers, null), undefined);
});

test('recordModels keeps the latest list per provider, plain ids only', () => {
  const first = recordModels({}, 'Claude Code', [{ id: 'opus', name: 'Opus' }], 1);
  assert.deepEqual(first, { 'Claude Code': { models: [{ id: 'opus', name: 'Opus' }], at: 1 } });
  const next = recordModels(
    first,
    'Claude Code',
    [
      { id: 'sonnet', name: 'Sonnet' },
      { id: 'sonnet[1m]', name: 'Sonnet 1M' },
    ],
    2,
  );
  assert.deepEqual(next['Claude Code'], { models: [{ id: 'sonnet', name: 'Sonnet' }], at: 2 });
});

test('modelsFor: GUI offers what the agent reported; TUI only when the command takes {model}', () => {
  const known: Record<string, KnownModels> = {
    'Claude Code': { models: [{ id: 'opus', name: 'Opus' }], at: 1 },
    muse: { models: [{ id: 'm1', name: 'M1' }], at: 1 },
  };
  assert.deepEqual(
    modelsFor(providers[0], 'tui', known).map((m) => m.id),
    ['opus'],
  );
  assert.deepEqual(
    modelsFor(providers[0], 'ui', known).map((m) => m.id),
    ['opus'],
  );
  assert.deepEqual(modelsFor(providers[1], 'tui', known), [], 'muse has no {model}');
  assert.deepEqual(
    modelsFor(providers[1], 'ui', known).map((m) => m.id),
    ['m1'],
  );
  assert.deepEqual(modelsFor(providers[2], 'ui', known), [], 'never reported');
  assert.deepEqual(modelsFor(undefined, 'ui', known), []);
});

test('reportedAgo says how long ago a list was reported', () => {
  const now = 10_000_000;
  assert.equal(reportedAgo(now - 20_000, now), 'just now');
  assert.equal(reportedAgo(now - 5 * 60_000, now), '5 min ago');
  assert.equal(reportedAgo(now - 3 * 3_600_000, now), '3 h ago');
  assert.equal(reportedAgo(now - 2 * 86_400_000, now), '2 d ago');
});
