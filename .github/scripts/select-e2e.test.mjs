import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { featureRules, fullSuiteOnly, selectE2e } from './select-e2e.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const specs = (...names) => names.map((name) => `e2e/${name}.spec.ts`).sort();

test('a feature change runs that feature’s specs, and always smoke', () => {
  assert.deepEqual(selectE2e(['web/src/app/remote/view.ts']), {
    mode: 'selected',
    specs: specs('pairing', 'remote', 'smoke'),
  });
});

test('daemon and web sides of a feature select the same specs', () => {
  for (const [daemon, web] of [
    ['src/chat/routes.rs', 'web/src/app/chat/client.ts'],
    ['src/board/mod.rs', 'web/src/app/board/model.ts'],
    ['src/factory/supervisor.rs', 'web/src/app/factory/view.tsx'],
    ['src/sessions/pty.rs', 'web/src/app/sessions/store.ts'],
  ]) {
    assert.deepEqual(selectE2e([daemon]), selectE2e([web]), `${daemon} vs ${web}`);
  }
});

test('chat changes run every chat spec', () => {
  const result = selectE2e(['src/chat/acp.rs']);
  for (const name of ['chat-ui', 'chat-resume', 'chat-long-thread', 'chat-tool-output']) {
    assert.ok(result.specs.includes(`e2e/${name}.spec.ts`), name);
  }
});

test('factory changes run every factory spec', () => {
  const factory = readdirSync(path.join(root, 'web/e2e')).filter((f) => /^factory-.*\.spec\.ts$/.test(f));
  assert.ok(factory.length > 5);
  const result = selectE2e(['web/src/app/factory/view.tsx']);
  for (const file of factory) assert.ok(result.specs.includes(`e2e/${file}`), file);
});

test('git changes run the worktree and PR specs', () => {
  const result = selectE2e(['src/git/ops.rs']);
  assert.ok(result.specs.includes('e2e/worktree.spec.ts'));
  assert.ok(result.specs.includes('e2e/card-prs.spec.ts'));
});

test('selections combine without duplicates', () => {
  const both = selectE2e(['web/src/app/remote/view.ts', 'web/src/app/sound/typing.ts']);
  assert.deepEqual(both, { mode: 'selected', specs: specs('pairing', 'remote', 'smoke', 'typing-sound') });
});

test('a changed spec runs itself', () => {
  assert.deepEqual(selectE2e(['web/e2e/voice.spec.ts']), { mode: 'selected', specs: specs('smoke', 'voice') });
});

test('docs, landing pages and unit tests alone run only smoke', () => {
  assert.deepEqual(
    selectE2e([
      'README.md',
      'docs/architecture.md',
      'web/src/pages/index.astro',
      'web/src/app/board/model.test.ts',
      'web/scripts/shots.mjs',
    ]),
    { mode: 'selected', specs: specs('smoke') },
  );
});

test('release metadata alone runs smoke; the release workflow runs the full suite', () => {
  assert.deepEqual(selectE2e(['package.json', 'Cargo.toml', 'Cargo.lock', 'CHANGELOG.md']), {
    mode: 'selected',
    specs: specs('smoke'),
  });
  assert.equal(selectE2e(['Cargo.toml']).mode, 'full');
});

test('shared code, the e2e harness, unknown paths and empty diffs run the full suite', () => {
  for (const changed of [
    ['src/web/guard.rs'],
    ['src/main.rs'],
    ['web/src/app/main.ts'],
    ['web/src/app/kit/popover.tsx'],
    ['web/src/app/nav/router.ts'],
    ['web/src/pages/app/index.astro'],
    ['web/e2e/fixture.ts'],
    ['web/e2e/helpers/fake-gh.py'],
    ['web/playwright.config.ts'],
    ['.github/workflows/ci.yml'],
    ['src/brand-new.rs'],
    [],
  ]) {
    assert.deepEqual(selectE2e(changed), { mode: 'full', specs: [] }, changed.join(', ') || '(empty)');
  }
});

test('a generated bundle with mapped source keeps the selection; on its own it runs the full suite', () => {
  assert.deepEqual(
    selectE2e(['web/src/app/sound/typing.ts', 'src/app.html', 'src/factory.html', 'src/app-assets/a.js']),
    selectE2e(['web/src/app/sound/typing.ts']),
  );
  assert.equal(selectE2e(['src/app-assets/a.js']).mode, 'full');
});

test('every mapped spec exists', () => {
  for (const rule of featureRules) {
    for (const name of rule.specs) {
      assert.ok(existsSync(path.join(root, 'web/e2e', `${name}.spec.ts`)), `rule maps to missing ${name}.spec.ts`);
    }
  }
  for (const name of fullSuiteOnly) {
    assert.ok(existsSync(path.join(root, 'web/e2e', `${name}.spec.ts`)), `fullSuiteOnly lists missing ${name}`);
  }
});

test('every spec is mapped from a feature, or listed as full-suite only', () => {
  const mapped = new Set([...featureRules.flatMap((rule) => rule.specs), ...fullSuiteOnly, 'smoke']);
  const unmapped = readdirSync(path.join(root, 'web/e2e'))
    .filter((f) => f.endsWith('.spec.ts'))
    .map((f) => f.slice(0, -'.spec.ts'.length))
    .filter((name) => !mapped.has(name));
  assert.deepEqual(
    unmapped,
    [],
    'add each new spec to a rule in .github/scripts/select-e2e.mjs (or to fullSuiteOnly), or PRs never run it',
  );
});
