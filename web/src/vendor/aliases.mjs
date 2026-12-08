// What the build swaps in for @pierre/diffs' catalogs. Left alone, the library loads every
// Shiki grammar and theme through `import()` maps, and the build would emit a chunk for each:
// 404 files and 12 MB, all committed to src/app-assets/ and embedded in the daemon. These
// stand-ins keep that to the files the diff view uses (panel/diffs.tsx registers its own
// languages and theme). Plain module, no Astro: astro.config.mjs and the unit test load it.
import { fileURLToPath } from 'node:url';

const stub = (name) => fileURLToPath(new URL(`./stubs/${name}`, import.meta.url));

// Module ids the library imports, and the stub each gets.
export const DIFFS_ALIASES = [
  { find: /^shiki\/langs$/, replacement: stub('langs.js') },
  { find: /^shiki\/themes$/, replacement: stub('themes.js') },
  { find: /^shiki\/wasm$/, replacement: stub('wasm.js') },
  { find: /^shiki\/engine\/oniguruma$/, replacement: stub('engine-oniguruma.js') },
  { find: /^@pierre\/highlights\/themes\/loader$/, replacement: stub('theme-catalog.js') },
  { find: /^@pierre\/theming\/themes$/, replacement: stub('theme-catalog.js') },
];

// The library's own relative import of its alternative highlighter, which an alias on a
// package name can't reach.
export const diffsStubs = () => ({
  name: 'diffs-stubs',
  enforce: 'pre',
  resolveId(id, importer) {
    if (importer?.includes('@pierre/diffs') && /(^|\/)backends\/highlights\.js$/.test(id)) return stub('highlights.js');
    return null;
  },
});
