import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { filterFor, selectRust } from './rust-affected.mjs';

const root = new URL('../../', import.meta.url);
const full = { mode: 'full', modules: [] };
const none = { mode: 'none', modules: [] };

test('a module folder or file selects that module', () => {
  assert.deepEqual(selectRust(['src/git/ops.rs']), { mode: 'selected', modules: ['git'] });
  assert.deepEqual(selectRust(['src/upload.rs']), { mode: 'selected', modules: ['upload'] });
  // Non-Rust files a module embeds, like cli's setup guide, count too.
  assert.deepEqual(selectRust(['src/cli/setup.md']), { mode: 'selected', modules: ['cli'] });
});

test('several modules are selected once each, sorted', () => {
  assert.deepEqual(selectRust(['src/web/pages.rs', 'src/chat/routes.rs', 'src/chat/acp.rs', 'README.md']), {
    mode: 'selected',
    modules: ['chat', 'web'],
  });
});

test('shared plumbing runs the full suite', () => {
  for (const p of ['src/main.rs', 'src/state.rs', 'src/test_support.rs', 'src/error.rs', 'Cargo.toml', 'Cargo.lock', 'build.rs']) {
    assert.deepEqual(selectRust(['src/git/ops.rs', p]), full, p);
  }
});

test('an unknown file directly in src runs the full suite', () => {
  assert.deepEqual(selectRust(['src/README']), full);
});

test('no Rust change runs nothing', () => {
  assert.deepEqual(selectRust([]), none);
  assert.deepEqual(selectRust(['web/src/app/board/model.ts', 'docs/conventions/git.md', '.github/workflows/ci.yml']), none);
  // The built app is generated, not the branch's change.
  assert.deepEqual(selectRust(['src/app.html', 'src/factory.html', 'src/app-assets/app.abc.js']), none);
});

test('files the tests embed select the module that reads them', () => {
  assert.deepEqual(selectRust(['docs/architecture.md']), { mode: 'selected', modules: ['architecture_doc_tests'] });
  for (const p of ['web/public/_headers', 'web/src/components/AppPage.astro', 'web/src/pages/demo/index.astro']) {
    assert.deepEqual(selectRust([p]), { mode: 'selected', modules: ['web'] }, p);
  }
});

test('every file a test embeds from outside its module selects some tests', () => {
  // A new include_str! of a file outside src/<module>/ needs an entry in `inputs`.
  const rustFiles = readdirSync(new URL('src/', root), { recursive: true }).filter((f) => f.endsWith('.rs'));
  let embedded = 0;
  for (const file of rustFiles) {
    const source = readFileSync(new URL(`src/${file}`, root), 'utf8');
    for (const [, target] of source.matchAll(/include_str!\("([^"]+)"\)/g)) {
      const repoPath = path.posix.normalize(path.posix.join('src', path.posix.dirname(file), target));
      assert.notDeepEqual(selectRust([repoPath]), none, `${file} embeds ${repoPath}`);
      embedded++;
    }
  }
  assert.ok(embedded >= 5);
});

test('every module main.rs declares maps to itself', () => {
  const main = readFileSync(new URL('src/main.rs', root), 'utf8');
  const modules = [...main.matchAll(/^mod (\w+);/gm)].map((m) => m[1]);
  assert.ok(modules.length > 10);
  for (const m of modules) {
    const file = existsSync(new URL(`src/${m}.rs`, root)) ? `src/${m}.rs` : `src/${m}/mod.rs`;
    const expected = ['error', 'state', 'test_support'].includes(m) ? full : { mode: 'selected', modules: [m] };
    assert.deepEqual(selectRust([file]), expected, file);
  }
});

test('the filter matches whole module paths', () => {
  assert.equal(filterFor(['chat', 'git']), 'test(/^chat::/) | test(/^git::/)');
});
