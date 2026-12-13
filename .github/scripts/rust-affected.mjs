// `node .github/scripts/rust-affected.mjs`: runs the Rust tests of the modules
// this branch changes, with cargo-nextest. Compares the working tree,
// uncommitted and untracked files included, with the merge base of HEAD and
// origin/main (RUST_BASE overrides it).
//
// A fast local inner loop, not a gate: every module reaches the others through
// AppState, so a change can break tests outside the modules it touches. PR CI
// runs the full suite. Shared plumbing (main.rs, state.rs, ...) runs the full
// suite here too, as does --all. Other arguments go to `cargo nextest run`,
// e.g. `node .github/scripts/rust-affected.mjs --no-capture`.
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { changedPaths } from './select-e2e.mjs';

// Changes to these can affect any test.
const shared = new Set([
  'src/main.rs',
  'src/state.rs',
  'src/test_support.rs',
  'src/error.rs',
  'Cargo.toml',
  'Cargo.lock',
  'build.rs',
]);

// Files outside src/ that tests read through include_str! or build.rs, and the
// module whose tests read them.
const inputs = [
  [/^docs\/architecture\.md$/, 'architecture_doc_tests'],
  [/^web\/public\//, 'web'],
  [/^web\/src\/pages\/demo\/index\.astro$/, 'web'],
  [/^web\/src\/components\/AppPage\.astro$/, 'web'],
];

// The built app build.rs embeds; generated, so not a change of the branch's.
// The web:: bundle tests read it: after a web/src change, rebuild the app and
// run `cargo nextest run -E 'test(/^web::/)'`.
const generatedApp = (p) => p === 'src/app.html' || p === 'src/factory.html' || p.startsWith('src/app-assets/');

// Maps changed paths to `{ mode: 'full' | 'selected' | 'none', modules }`.
export function selectRust(paths) {
  const modules = new Set();
  for (const p of paths) {
    if (shared.has(p)) return { mode: 'full', modules: [] };
    if (generatedApp(p)) continue;
    const input = inputs.find(([pattern]) => pattern.test(p));
    if (input) {
      modules.add(input[1]);
      continue;
    }
    if (!p.startsWith('src/')) continue;
    const match = /^src\/([a-z0-9_]+)(?:\.rs$|\/)/.exec(p);
    // Anything else directly in src/ is unknown: test everything.
    if (!match) return { mode: 'full', modules: [] };
    modules.add(match[1]);
  }
  return modules.size ? { mode: 'selected', modules: [...modules].sort() } : { mode: 'none', modules: [] };
}

// The nextest filter expression for a set of modules.
export function filterFor(modules) {
  return modules.map((m) => `test(/^${m}::/)`).join(' | ');
}

function run() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const args = process.argv.slice(2);
  const all = args.includes('--all');
  const nextestArgs = args.filter((arg) => arg !== '--all');

  let selection = { mode: 'full', modules: [] };
  if (!all) {
    let base = process.env.RUST_BASE;
    try {
      base ||= execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { cwd: root, encoding: 'utf8' }).trim();
      const paths = changedPaths(base, undefined, root);
      console.log(`Changed since ${base.slice(0, 8)}: ${paths.length ? paths.join(', ') : '(none)'}`);
      selection = selectRust(paths);
    } catch (error) {
      console.error(`Could not diff against origin/main: ${error.message.split('\n')[0]}`);
      console.error('Run `git fetch origin main`, set RUST_BASE, or pass --all.');
      process.exit(2);
    }
  }

  if (selection.mode === 'none') {
    console.log('No Rust changes: nothing to test (pass --all to run the full suite).');
    return;
  }
  // --no-tests=warn: a changed module may have no tests of its own.
  const filter = selection.mode === 'full' ? [] : ['-E', filterFor(selection.modules), '--no-tests=warn'];
  console.log(
    selection.mode === 'full'
      ? 'Rust tests: full suite.'
      : `Rust tests: ${selection.modules.join(', ')} only. PR CI runs the full suite.`,
  );

  if (spawnSync('cargo', ['nextest', '--version'], { cwd: root, stdio: 'ignore' }).status !== 0) {
    console.error('cargo-nextest is not installed: `cargo install cargo-nextest --locked`.');
    const libtest = selection.mode === 'full' ? '' : ` -- ${selection.modules.map((m) => `${m}::`).join(' ')}`;
    // libtest filters match substrings, so this can also run e.g. cli::factory:: for factory::.
    console.error(`Or run them (and a few more) with cargo test: cargo test --locked${libtest}`);
    process.exit(2);
  }
  const command = ['nextest', 'run', '--locked', ...filter, ...nextestArgs];
  console.log(`$ cargo ${command.map((a) => (/[\s|()^]/.test(a) ? `'${a}'` : a)).join(' ')}`);
  const result = spawnSync('cargo', command, { cwd: root, stdio: 'inherit' });
  process.exit(result.status ?? 1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) run();
