// Picks the e2e specs a change needs, from the paths it touches. Used by PR CI
// (`node select-e2e.mjs` with E2E_BASE/E2E_HEAD) and locally by
// `npm run test:e2e:affected` (web/scripts/e2e-affected.mjs).
//
// Conservative: a path no rule maps runs the full suite. Only features that
// little else imports have a rule; board, chat, sessions, git, explorer, files,
// voice, sound and the shared code are imported across the app, so a change
// to them runs everything. A rule's specs include the specs of every mapped
// feature that imports it; select-e2e.test.mjs checks that against the real
// import graph, so a new import that crosses features fails it until the
// rules catch up. `smoke` always runs; `kit` scans every screen for controls
// off the kit, so UI features run it.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const smoke = 'e2e/smoke.spec.ts';

// Every spec in web/e2e, by name: a rule also picks up new specs named after
// its feature (`factory-*.spec.ts` for factory) without an edit here.
const specNames = readdirSync(new URL('../../web/e2e/', import.meta.url))
  .filter((file) => file.endsWith('.spec.ts'))
  .map((file) => file.slice(0, -'.spec.ts'.length));
const named = (prefix) => specNames.filter((name) => name === prefix || name.startsWith(`${prefix}-`));

const explorerSpecs = named('explorer').concat('editor-comments');
const paletteSpecs = [
  ...named('palette'), 'board', 'dialogs', 'kit', 'navigation', 'providers', 'tab-groups', 'tooltips',
  'typing-sound', 'welcome',
];
const factorySpecs = [...named('factory'), 'kit'];

export const featureRules = [
  {
    // src/factory/mod.rs is left out: sessions calls its check_keys and Scope
    // when it creates a card, so a change there runs the full suite.
    paths: [/^web\/src\/app\/factory\//, /^web\/src\/pages\/app\/factory\.astro$/, /^src\/factory\/(?!mod\.rs$)/],
    specs: factorySpecs,
  },
  {
    paths: [/^web\/src\/app\/palette\//],
    specs: paletteSpecs,
  },
  {
    // The palette imports the panel.
    paths: [/^web\/src\/app\/panel\//],
    specs: [
      ...named('panel'), ...explorerSpecs, ...paletteSpecs, 'card-prs', 'pane', 'side-terminals', 'tabs', 'touch',
    ],
  },
  {
    // The palette imports the welcome steps.
    paths: [/^web\/src\/app\/welcome\//],
    specs: [...named('welcome'), ...paletteSpecs],
  },
  {
    // The palette imports remote's share flow.
    paths: [/^web\/src\/app\/remote\//, /^src\/remote\//],
    specs: [...named('remote'), 'pairing', ...paletteSpecs],
  },
  {
    // The daemon's file routes; no other daemon module imports them.
    paths: [/^src\/files\//],
    specs: [...explorerSpecs, 'board', 'kit', 'navigation', 'pane', 'panel', 'touch'],
  },
  {
    // Factory's request images reuse upload's safe_name.
    paths: [/^src\/upload\.rs$/],
    specs: ['editor-comments', 'explorer', 'kit', 'navigation', 'pane', ...factorySpecs],
  },
].map((rule) => ({ ...rule, specs: [...new Set(rule.specs)].sort() }));

// The built app the daemon embeds. CI rebuilds it before e2e, so on its own it
// says nothing about which feature changed.
const generatedApp = (path) =>
  path === 'src/app.html' || path === 'src/factory.html' || path.startsWith('src/app-assets/');

// Paths that can't change what the e2e specs see.
const noAppE2e = (path) =>
  /^[^/]+\.md$/.test(path) ||
  path.startsWith('docs/') ||
  path.startsWith('web/scripts/') ||
  path.startsWith('web/src/demo/') ||
  path.startsWith('web/src/pages/demo/') ||
  (path.startsWith('web/src/') && /\.test\.ts$/.test(path)) ||
  path === 'web/src/pages/index.astro' ||
  path === 'web/src/pages/changelog.astro' ||
  path === 'web/src/pages/docs.astro' ||
  path === 'web/src/layouts/Site.astro' ||
  path === 'web/src/site.ts';

export function selectE2e(paths) {
  if (paths.length === 0) return { mode: 'full', specs: [] };

  // A release PR changes only version metadata and the changelog. The release
  // workflow runs the full suite on the resulting main commit before publish.
  const releaseMetadata = new Set(['package.json', 'Cargo.toml', 'Cargo.lock', 'CHANGELOG.md']);
  if (paths.includes('package.json') && paths.every((path) => releaseMetadata.has(path))) {
    return { mode: 'selected', specs: [smoke] };
  }

  const specs = new Set([smoke]);
  let mappedAppSource = false;
  let generated = false;
  for (const path of paths) {
    if (generatedApp(path)) {
      generated = true;
      continue;
    }
    if (noAppE2e(path)) continue;
    if (/^web\/e2e\/[^/]+\.spec\.ts$/.test(path)) {
      specs.add(`e2e/${path.slice('web/e2e/'.length)}`);
      mappedAppSource = true;
      continue;
    }
    const rule = featureRules.find(({ paths: patterns }) => patterns.some((pattern) => pattern.test(path)));
    if (!rule) return { mode: 'full', specs: [] };
    for (const name of rule.specs) specs.add(`e2e/${name}.spec.ts`);
    mappedAppSource = true;
  }
  // A generated bundle with no mapped app source may have changed by hand.
  if (generated && !mappedAppSource) return { mode: 'full', specs: [] };
  return { mode: 'selected', specs: [...specs].sort() };
}

// The files changed between two commits (`git diff base head`), or between a
// commit and the working tree when head is omitted, untracked files included.
export function changedPaths(base, head, cwd) {
  const git = (args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).split('\0').filter(Boolean);
  if (head) return git(['diff', '--no-renames', '--name-only', '-z', base, head]);
  return [
    ...new Set([
      ...git(['diff', '--no-renames', '--name-only', '-z', base]),
      ...git(['ls-files', '--others', '--exclude-standard', '-z']),
    ]),
  ];
}

function run() {
  const base = process.env.E2E_BASE;
  const head = process.env.E2E_HEAD;
  let paths = [];
  if (base && head && !/^0+$/.test(base)) {
    try {
      paths = changedPaths(base, head);
    } catch (error) {
      console.warn(`Could not inspect changed files: ${error.message}; running the full e2e suite.`);
    }
  }
  const result = selectE2e(paths);
  console.log(`Changed files: ${paths.length ? paths.join(', ') : '(unavailable)'}`);
  console.log(`E2E selection: ${result.mode === 'full' ? 'full suite' : result.specs.join(', ')}`);
  if (process.env.GITHUB_OUTPUT) {
    // A full run or a long list is split across four runners; a short list fits on one.
    const shards = result.mode === 'full' || result.specs.length > 8 ? [1, 2, 3, 4] : [1];
    appendFileSync(
      process.env.GITHUB_OUTPUT,
      `specs=${result.specs.join(' ')}\nshards=${JSON.stringify(shards)}\nshard_count=${shards.length}\n`,
    );
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) run();
