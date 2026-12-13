// Picks the e2e specs a change needs, from the paths it touches. Used by PR CI
// (`node select-e2e.mjs` with E2E_BASE/E2E_HEAD) and locally by
// `npm run test:e2e:affected` (web/scripts/e2e-affected.mjs).
//
// Conservative: a path no rule maps (shared code, the e2e harness, config,
// anything new) runs the full suite. `smoke` always runs. When you add a spec,
// add it to the rule for the feature it covers, or to `fullSuiteOnly`;
// select-e2e.test.mjs fails until you do. `kit` scans every screen for
// controls off the kit, so UI features run it.
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const smoke = 'e2e/smoke.spec.ts';

const factorySpecs = [
  'factory-approve', 'factory-autostart', 'factory-build-stage', 'factory-hardening', 'factory-multi-repo',
  'factory-page', 'factory-plan-stage', 'factory-provider', 'factory-read', 'factory-request-images',
  'factory-scope', 'factory-sidebar', 'factory-spec-stage', 'factory-verify', 'factory-view',
];
const explorerSpecs = [
  'editor-comments', 'explorer', 'explorer-actions', 'explorer-chrome', 'explorer-follow', 'explorer-live',
  'explorer-search',
];

export const featureRules = [
  {
    paths: [/^web\/src\/app\/board\//, /^src\/board\//],
    specs: [
      'board', 'board-motion', 'card-prs', 'dialogs', 'kit', 'navigation', 'new-card-models',
      'new-card-projects', 'providers', 'tab-groups', 'tabs', 'worktree',
    ],
  },
  {
    paths: [/^src\/git\//],
    specs: ['board', 'card-prs', 'new-card-projects', 'panel', 'worktree'],
  },
  {
    paths: [/^web\/src\/app\/explorer\//, /^src\/files\//],
    specs: [...explorerSpecs, 'board', 'kit', 'navigation', 'pane', 'panel', 'touch'],
  },
  {
    paths: [/^web\/src\/app\/files\//, /^src\/upload\.rs$/],
    specs: ['editor-comments', 'explorer', 'kit', 'navigation', 'pane'],
  },
  {
    paths: [/^web\/src\/app\/panel\//],
    specs: [...explorerSpecs, 'card-prs', 'kit', 'navigation', 'pane', 'panel', 'side-terminals', 'tabs', 'touch'],
  },
  {
    paths: [/^web\/src\/app\/palette\//],
    specs: [
      'board', 'dialogs', 'kit', 'navigation', 'palette', 'providers', 'tab-groups', 'tooltips', 'typing-sound',
      'welcome',
    ],
  },
  {
    paths: [/^web\/src\/app\/welcome\//],
    specs: ['board', 'kit', 'palette', 'welcome'],
  },
  {
    paths: [/^src\/remote\//, /^web\/src\/app\/remote\//],
    specs: ['pairing', 'remote'],
  },
  {
    paths: [/^web\/src\/app\/sound\//],
    specs: ['typing-sound'],
  },
  {
    paths: [/^web\/src\/app\/voice\//],
    specs: ['kit', 'voice'],
  },
  {
    paths: [/^web\/src\/app\/chat\//, /^src\/chat\//],
    specs: ['chat-long-thread', 'chat-resume', 'chat-tool-output', 'chat-ui', 'kit', 'new-card-models'],
  },
  {
    paths: [/^web\/src\/app\/factory\//, /^src\/factory\//, /^web\/src\/pages\/app\/factory\//],
    specs: [...factorySpecs, 'kit'],
  },
  {
    paths: [/^web\/src\/app\/sessions\//, /^src\/sessions\//],
    specs: [
      'active-terminal-coalesce', 'attach-under-load', 'flush-under-load', 'inactive-terminal-pause', 'pane',
      'replay', 'resume', 'side-terminals', 'spawn-under-load', 'tab-groups', 'tabs', 'touch',
    ],
  },
];

// Specs no feature rule maps: they cover shared surfaces, whose changes run the
// full suite anyway.
export const fullSuiteOnly = ['icons', 'theme'];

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
