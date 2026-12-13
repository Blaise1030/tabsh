import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { featureRules, selectE2e } from './select-e2e.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const specs = (...names) => names.map((name) => `e2e/${name}.spec.ts`).sort();
const full = { mode: 'full', specs: [] };

test('a mapped feature runs its specs, and always smoke', () => {
  const result = selectE2e(['web/src/app/welcome/steps.ts']);
  assert.equal(result.mode, 'selected');
  for (const spec of specs('welcome', 'palette', 'smoke')) assert.ok(result.specs.includes(spec), spec);
});

test('daemon and web sides of a feature select the same specs', () => {
  assert.deepEqual(selectE2e(['src/factory/request.rs']), selectE2e(['web/src/app/factory/view.tsx']));
});

test('factory changes run every factory spec, new ones included by name', () => {
  const factory = readdirSync(path.join(root, 'web/e2e')).filter((f) => /^factory-.*\.spec\.ts$/.test(f));
  assert.ok(factory.length > 5);
  const result = selectE2e(['web/src/app/factory/view.tsx']);
  for (const file of factory) assert.ok(result.specs.includes(`e2e/${file}`), file);
});

test("factory's mod.rs, which card creation calls, runs the full suite", () => {
  assert.deepEqual(selectE2e(['src/factory/mod.rs']), full);
});

test('a feature that others import runs the specs of its importers too', () => {
  // The palette imports the panel, and factory reuses upload's safe_name.
  assert.ok(selectE2e(['web/src/app/panel/model.ts']).specs.includes('e2e/palette.spec.ts'));
  assert.ok(selectE2e(['src/upload.rs']).specs.includes('e2e/factory-request-images.spec.ts'));
});

test('features imported across the app run the full suite', () => {
  for (const changed of [
    'web/src/app/board/model.ts',
    'src/board/mod.rs',
    'web/src/app/chat/composer.tsx',
    'src/chat/routes.rs',
    'web/src/app/sessions/store.ts',
    'src/sessions/mod.rs',
    'src/git/ops.rs',
    'src/remote/mod.rs',
    'web/src/app/remote/view.ts',
    'web/src/app/explorer/view.ts',
    'web/src/app/files/pane.ts',
    'web/src/app/voice/mic.ts',
    'web/src/app/sound/chime.ts',
  ]) {
    assert.deepEqual(selectE2e([changed]), full, changed);
  }
});

test('selections combine without duplicates', () => {
  const both = selectE2e(['src/files/tree.rs', 'web/src/app/welcome/steps.ts']);
  assert.equal(both.mode, 'selected');
  assert.equal(new Set(both.specs).size, both.specs.length);
  assert.ok(both.specs.includes('e2e/explorer.spec.ts') && both.specs.includes('e2e/welcome.spec.ts'));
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
  assert.deepEqual(selectE2e(['Cargo.toml']), full);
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
    assert.deepEqual(selectE2e(changed), full, changed.join(', ') || '(empty)');
  }
});

test('a generated bundle with mapped source keeps the selection; on its own it runs the full suite', () => {
  assert.deepEqual(
    selectE2e(['web/src/app/welcome/steps.ts', 'src/app.html', 'src/factory.html', 'src/app-assets/a.js']),
    selectE2e(['web/src/app/welcome/steps.ts']),
  );
  assert.deepEqual(selectE2e(['src/app-assets/a.js']), full);
});

test('every mapped spec exists', () => {
  for (const rule of featureRules) {
    for (const name of rule.specs) {
      assert.ok(existsSync(path.join(root, 'web/e2e', `${name}.spec.ts`)), `rule maps to missing ${name}.spec.ts`);
    }
  }
});

// The import graph between feature folders: `web:<folder>` for web/src/app/<folder>/,
// `rs:<module>` for src/<module>/ or src/<module>.rs. Test code is left out.
const walk = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

function importEdges() {
  const edges = []; // { from, to, file, names }
  const app = path.join(root, 'web/src/app');
  for (const file of walk(app).filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f))) {
    const from = path.relative(app, file).split(path.sep)[0];
    if (from.includes('.')) continue; // a file at the app root: shared
    for (const m of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
      let to;
      if (m[1].startsWith('~/app/')) to = m[1].split('/')[2];
      else if (m[1].startsWith('.')) {
        const rel = path.relative(app, path.resolve(path.dirname(file), m[1]));
        if (!rel.startsWith('..')) to = rel.split(path.sep)[0];
      }
      if (to && to !== from && !to.includes('.')) edges.push({ from: `web:${from}`, to: `web:${to}`, file });
    }
  }
  const src = path.join(root, 'src');
  for (const file of walk(src).filter((f) => f.endsWith('.rs'))) {
    const parts = path.relative(src, file).split(path.sep);
    const from = parts.length > 1 ? parts[0] : parts[0].replace(/\.rs$/, '');
    // Drop the test module (`#[cfg(test)] mod tests { … }`, at the end of a file).
    const text = readFileSync(file, 'utf8');
    const testModule = text.search(/#\[cfg\(test\)\]\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+\w+\s*\{/);
    const code = testModule === -1 ? text : text.slice(0, testModule);
    const byModule = new Map();
    const add = (module, name) => {
      if (module === from || module === 'self' || module === 'super') return;
      if (!byModule.has(module)) byModule.set(module, new Set());
      if (name) byModule.get(module).add(name);
    };
    for (const [module, names] of crateUses(code)) for (const name of names.length ? names : [null]) add(module, name);
    for (const [to, names] of byModule) edges.push({ from: `rs:${from}`, to: `rs:${to}`, file, names });
  }
  return edges;
}

// Every `crate::` use in Rust source, as [module, item names]: `crate::a::b`,
// and grouped `use crate::{a::{b, c}, d}`.
function crateUses(code) {
  const out = [];
  for (const m of code.matchAll(/crate::(\w+)(?:::(\w+|\{))?/g)) {
    if (m[1] === '{' ) continue;
    if (m[2] === '{') out.push([m[1], groupNames(code, m.index + m[0].length - 1).map((p) => p.split('::')[0])]);
    else out.push([m[1], m[2] ? [m[2]] : []]);
  }
  for (const m of code.matchAll(/crate::\{/g)) {
    for (const item of groupNames(code, m.index + m[0].length - 1)) {
      const [module, ...rest] = item.split('::');
      const tail = rest.join('::');
      const names = tail.startsWith('{') ? groupNames(tail, 0).map((p) => p.split('::')[0]) : rest.length ? [rest[0]] : [];
      out.push([module, names]);
    }
  }
  return out;
}

// The top-level items of the `{…}` group that starts at `open`.
function groupNames(text, open) {
  const items = [];
  let depth = 0;
  let current = '';
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (c === '{') {
      depth++;
      if (depth === 1) continue;
    } else if (c === '}') {
      depth--;
      if (depth === 0) break;
    } else if (c === ',' && depth === 1) {
      items.push(current);
      current = '';
      continue;
    }
    current += c;
  }
  items.push(current);
  return items.map((item) => item.replace(/\s+/g, '').replace(/\bas\w+$/, '')).filter(Boolean);
}

// A sample path for a graph node, to find the rule that maps it.
const samplePath = (node) => {
  const [side, name] = node.split(':');
  if (side === 'web') return `web/src/app/${name}/x.ts`;
  return existsSync(path.join(root, 'src', name)) ? `src/${name}/x.rs` : `src/${name}.rs`;
};
const ruleFor = (node) => featureRules.find((rule) => rule.paths.some((p) => p.test(samplePath(node))));

// The app's composition roots: they mount or register each feature, so their
// importing one says nothing about who else depends on it. Shared plumbing
// (the guard, the daemon client, kit, nav…) is not a root: if it imports a
// feature, that feature reaches everything and must run the full suite.
const roots = new Set(['web:ui', 'rs:main', 'rs:state', 'rs:cli', 'rs:test_support']);

// Imports of a mapped feature by an unmapped one that touch only files sent to
// the full suite. Each is checked: the importer may name only items defined there.
const narrow = [{ from: 'rs:sessions', to: 'rs:factory', files: ['src/factory/mod.rs'] }];

test('each rule covers every feature that imports it (the real import graph)', () => {
  const problems = [];
  for (const edge of importEdges()) {
    const imported = ruleFor(edge.to);
    if (!imported || roots.has(edge.from)) continue;
    const importer = ruleFor(edge.from);
    if (importer) {
      const missing = importer.specs.filter((s) => !imported.specs.includes(s));
      if (missing.length) problems.push(`${edge.from} imports ${edge.to} but its rule lacks ${missing.join(', ')}`);
      continue;
    }
    const allowed = narrow.find((n) => n.from === edge.from && n.to === edge.to);
    if (!allowed) {
      problems.push(`${edge.from} (full suite) imports mapped ${edge.to} in ${path.relative(root, edge.file)}`);
      continue;
    }
    const defined = allowed.files.map((f) => readFileSync(path.join(root, f), 'utf8')).join('\n');
    for (const name of edge.names ?? []) {
      const re = new RegExp(`\\b(fn|struct|enum|type|const|static|trait|mod)\\s+${name}\\b`);
      if (!re.test(defined)) problems.push(`${edge.from} uses ${edge.to}::${name}, not defined in ${allowed.files}`);
    }
    for (const f of allowed.files) {
      if (featureRules.some((rule) => rule.paths.some((p) => p.test(f)))) problems.push(`${f} must run the full suite`);
    }
  }
  assert.deepEqual(problems, [], 'widen the rule, add a narrow exception, or drop the rule (full suite)');
});
