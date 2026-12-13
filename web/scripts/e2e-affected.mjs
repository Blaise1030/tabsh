// `npm run test:e2e:affected`: runs the e2e specs this branch's changes need,
// the same selection PR CI makes (.github/scripts/select-e2e.mjs). Compares
// the working tree, uncommitted and untracked files included, with the merge
// base of HEAD and origin/main (E2E_BASE overrides it). Paths no rule maps run
// the full suite. Extra arguments go to `playwright test`, e.g.
// `npm run test:e2e:affected -- --workers=1`.
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { changedPaths, selectE2e } from '../../.github/scripts/select-e2e.mjs';

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const root = path.resolve(web, '..');

let base = process.env.E2E_BASE;
if (!base) {
  try {
    base = execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    console.warn('No merge base with origin/main (run `git fetch origin main`?); running the full e2e suite.');
  }
}

const paths = base ? changedPaths(base, undefined, root) : [];
// Nothing changed: smoke only. (CI reads an empty diff as unknown: full suite.)
const { mode, specs } = base && paths.length === 0 ? { mode: 'selected', specs: ['e2e/smoke.spec.ts'] } : selectE2e(paths);
console.log(`Changed since ${base ? base.slice(0, 8) : '(unknown)'}: ${paths.length ? paths.join(', ') : '(none)'}`);
console.log(`E2E selection: ${mode === 'full' ? 'full suite' : specs.join(' ')}`);

const result = spawnSync('npx', ['playwright', 'test', ...specs, ...process.argv.slice(2)], {
  cwd: web,
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
