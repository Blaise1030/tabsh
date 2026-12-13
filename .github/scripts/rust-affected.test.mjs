import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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

test('those embedded files are the ones the source reads', () => {
  const main = readFileSync(new URL('src/main.rs', root), 'utf8');
  assert.match(main, /mod architecture_doc_tests \{[^]*include_str!\("\.\.\/docs\/architecture\.md"\)/);
  const pages = readFileSync(new URL('src/web/pages.rs', root), 'utf8');
  for (const p of ['web/public/_headers', 'web/src/components/AppPage.astro', 'web/src/pages/demo/index.astro']) {
    assert.ok(pages.includes(`include_str!("../../${p}")`), p);
  }
});

test('every module main.rs declares maps to itself', () => {
  const main = readFileSync(new URL('src/main.rs', root), 'utf8');
  const modules = [...main.matchAll(/^mod (\w+);/gm)].map((m) => m[1]);
  assert.ok(modules.length > 10);
  for (const m of modules) {
    const file = existsSync(new URL(`src/${m}.rs`, root)) ? `src/${m}.rs` : `src/${m}/mod.rs`;
    const result = selectRust([file]);
    if (result.mode !== 'full') assert.deepEqual(result, { mode: 'selected', modules: [m] }, file);
  }
});

test('the filter matches whole module paths', () => {
  assert.equal(filterFor(['chat', 'git']), 'test(/^chat::/) | test(/^git::/)');
});
