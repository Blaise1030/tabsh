// The build swaps small stand-ins for @pierre/diffs' grammar and theme catalogs, so the
// library doesn't put hundreds of chunks into the committed, embedded app (F4.6).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { DIFFS_ALIASES, diffsStubs } from './aliases.mjs';

const web = fileURLToPath(new URL('../..', import.meta.url));
const stubs = join(web, 'src/vendor/stubs');

test('every alias points at a stand-in inside the project, whatever machine builds it', () => {
  assert.ok(DIFFS_ALIASES.length > 0);
  for (const { replacement } of DIFFS_ALIASES) {
    assert.ok(replacement.startsWith(`${stubs}/`), `${replacement} is outside ${stubs}`);
    assert.ok(existsSync(replacement), `${replacement} does not exist`);
  }
});

// Every `import("…")` of a grammar, theme or engine catalog in the library must be aliased:
// a new one in an upgrade would put its chunks back into the build.
test('every catalog the library loads on demand is replaced', () => {
  const root = join(web, 'node_modules/@pierre/diffs/dist');
  const heavy = /^(shiki\/(langs|themes|wasm|engine\/oniguruma)|@pierre\/(highlights|theming)\/.+)$/;
  const found = new Set<string>();
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, e.name);
      if (e.isDirectory()) walk(path);
      else if (e.name.endsWith('.js')) {
        for (const m of readFileSync(path, 'utf8').matchAll(/import\("([^"]+)"\)/g))
          if (heavy.test(m[1])) found.add(m[1]);
      }
    }
  };
  walk(root);
  assert.ok(found.size >= 4, `found only ${[...found].join(', ')}: the scan is not reading the library`);
  for (const id of found) {
    assert.ok(
      DIFFS_ALIASES.some(({ find }) => find.test(id)),
      `${id} is not aliased`,
    );
  }
});

test("the library's own import of its alternative highlighter is replaced, and only the library's", () => {
  const plugin = diffsStubs();
  const hit = plugin.resolveId(
    './backends/highlights.js',
    '/p/node_modules/@pierre/diffs/dist/highlighter/shared_highlighter.js',
  );
  assert.equal(hit, join(stubs, 'highlights.js'));
  assert.equal(plugin.resolveId('./backends/highlights.js', '/p/src/app/other.ts'), null);
  assert.equal(plugin.resolveId('./other.js', '/p/node_modules/@pierre/diffs/dist/x.js'), null);
});
