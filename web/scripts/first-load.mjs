// What the app's first page load fetches from us, raw and gzipped (level 9):
// the page plus every script and stylesheet it names under /_astro/, and
// every chunk those scripts import statically, followed through. Dynamic
// `import()`s are left out: they load on first use. The CDN's xterm and the
// fonts are not counted.
//
//   node scripts/first-load.mjs [dir] [-v]
//
// `dir` holds `app/index.html` and `_astro/`: `dist` after `npm run build`
// (the default). To measure a commit's embedded copy, lay its `src/app.html`
// out as `app/index.html` and `src/app-assets/` as `_astro/`.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const args = process.argv.slice(2);
const verbose = args.includes('-v');
const dist = args.find((a) => a !== '-v') ?? 'dist';
const html = fs.readFileSync(path.join(dist, 'app/index.html'));
const seen = new Map();
const gzip = (bytes) => zlib.gzipSync(bytes, { level: 9 }).length;
// `import … from "./x"`, `import "./x"`, `export … from "./x"`; not `import("./x")`.
const STATIC = /(?:^|[;\s}])(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?["']([^"']+)["']/g;

function add(file) {
  if (seen.has(file) || !fs.existsSync(file)) return;
  const bytes = fs.readFileSync(file);
  seen.set(file, bytes);
  if (!file.endsWith('.js')) return;
  for (const [, spec] of bytes.toString().matchAll(STATIC))
    if (spec.startsWith('.')) add(path.resolve(path.dirname(file), spec));
}
for (const [, url] of html.toString().matchAll(/(?:src|href)="\/(_astro\/[^"]+)"/g)) add(path.join(dist, url));

const rows = [['app/index.html', html.length, gzip(html)]];
for (const [file, bytes] of seen) rows.push([path.relative(dist, file), bytes.length, gzip(bytes)]);
const kib = (n) => (n / 1024).toFixed(1);
if (verbose)
  for (const [name, raw, gz] of rows.toSorted((a, b) => b[1] - a[1]))
    console.log(`${kib(raw).padStart(8)} ${kib(gz).padStart(7)}  ${name}`);
const raw = rows.reduce((n, r) => n + r[1], 0);
const gz = rows.reduce((n, r) => n + r[2], 0);
console.log(`first load: ${kib(raw)} KiB raw, ${kib(gz)} KiB gzip, ${rows.length} files`);
