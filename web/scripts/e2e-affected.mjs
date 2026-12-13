// `npm run test:e2e:affected`: runs the e2e specs this branch's changes need,
// the same selection PR CI makes (.github/scripts/select-e2e.mjs). Compares
// the working tree, uncommitted and untracked files included, with the merge
// base of HEAD and origin/main (E2E_BASE overrides it).
//
// When the change maps to the full suite, it runs only the specs the branch
// changed, plus smoke, and leaves the full suite to PR CI; pass --all to run
// it here anyway. Other arguments go to `playwright test`, e.g.
// `npm run test:e2e:affected -- --workers=1`.
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { changedPaths, selectE2e } from '../../.github/scripts/select-e2e.mjs';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(web, '..');
const smoke = 'e2e/smoke.spec.ts';
const args = process.argv.slice(2);
const all = args.includes('--all');
const playwrightArgs = args.filter((arg) => arg !== '--all');

let base = process.env.E2E_BASE;
if (!base) {
  try {
    base = execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    console.error('No merge base with origin/main: run `git fetch origin main`, or set E2E_BASE.');
    process.exit(2);
  }
}

let paths;
try {
  paths = changedPaths(base, undefined, root);
} catch (error) {
  console.error(`Could not diff against ${base}: ${error.message.split('\n')[0]}`);
  process.exit(2);
}
// `npm run build:dev` rewrites the built app the daemon embeds; that isn't a change of the branch's.
paths = paths.filter((p) => p !== 'src/app.html' && p !== 'src/factory.html' && !p.startsWith('src/app-assets/'));

let { mode, specs } = paths.length === 0 ? { mode: 'selected', specs: [smoke] } : selectE2e(paths);
console.log(`Changed since ${base.slice(0, 8)}: ${paths.length ? paths.join(', ') : '(none)'}`);
if (mode === 'full' && !all) {
  const changedSpecs = paths
    .filter((p) => /^web\/e2e\/[^/]+\.spec\.ts$/.test(p))
    .map((p) => `e2e/${p.slice('web/e2e/'.length)}`);
  specs = [...new Set([smoke, ...changedSpecs])].sort();
  console.log('E2E selection: this change maps to the full suite, which PR CI runs.');
  console.log(`Running here only the changed specs and smoke: ${specs.join(' ')} (add --all for everything).`);
} else {
  console.log(`E2E selection: ${mode === 'full' ? 'full suite' : specs.join(' ')}`);
  if (mode === 'full') specs = [];
}

const result = spawnSync('npx', ['playwright', 'test', ...specs, ...playwrightArgs], { cwd: web, stdio: 'inherit' });
process.exit(result.status ?? 1);
