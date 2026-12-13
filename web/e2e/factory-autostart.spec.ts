// The factory autostart's slice 1 (#482): add a repo from the Factory page and see its factory
// run, with no `tabsh factory` started by hand. One daemon, one stateful fake `gh` (TABSH_GH,
// FAKE_GH_STATE) that keeps one world per repo, since the loops the daemon starts share its
// environment: it lists the account's repos and clones `FAKE_GH_REMOTES/<owner>/<name>.git`.
// The daemon's HOME holds the skills and TABSH_FACTORY_AGENT is the fake agent, so a supervised
// loop passes its preflight and starts cards as a hand-run one does.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { type Daemon, startDaemon } from './daemon.ts';
import { expect, setOnboarded, test } from './fixture.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const BIN = process.env.TABSH_BIN ?? path.resolve(here, '../../target/debug/tabsh');
const FAKE_GH = path.resolve(here, 'helpers/fake-gh.py');
const FAKE_AGENT = path.resolve(here, 'helpers/fake-factory-agent.py');
const ROLES = ['request', 'spec', 'plan', 'building', 'verifying', 'awaiting-approval', 'approved', 'ready', 'in-review', 'blocked'];
const LABELS = ROLES.map((r) => `tabsh:factory:${r}`);

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@t.t', ...args], { cwd, encoding: 'utf8' }).trim();

// A bare repo with one commit on main, at `<remotes>/<repo>.git`, where the fake `gh` clones from.
function remote(remotes: string, repo: string) {
  const bare = path.join(remotes, `${repo}.git`);
  mkdirSync(path.dirname(bare), { recursive: true });
  git(remotes, 'init', '-q', '--bare', '-b', 'main', bare);
  const seed = mkdtempSync(path.join(tmpdir(), 'tabsh-seed-'));
  git(seed, 'clone', '-q', bare, '.');
  git(seed, 'checkout', '-q', '-b', 'main');
  writeFileSync(path.join(seed, 'README.md'), 'hello\n');
  git(seed, 'add', '.');
  git(seed, 'commit', '-qm', 'init');
  git(seed, 'push', '-q', 'origin', 'main');
  rmSync(seed, { recursive: true, force: true });
}

// The account: three repos it can push to (acme/lib private) and one it can only read.
const ACCOUNT = [
  { full_name: 'acme/app', private: false, permissions: { push: true } },
  { full_name: 'acme/lib', private: true, permissions: { push: true } },
  { full_name: 'acme/web', private: false, permissions: { push: true } },
  { full_name: 'acme/readonly', private: false, permissions: { push: false } },
];

interface World {
  root: string;
  env: Record<string, string>;
  home: string;
  remotes: string;
  admin: (repo: string, ...args: string[]) => string;
}

function makeWorld(): World {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-autostart-')));
  const remotes = path.join(root, 'remotes');
  for (const r of ['acme/app', 'acme/lib', 'acme/web']) remote(remotes, r);
  const home = path.join(root, 'home');
  for (const skill of ['shipit', 'buildit']) mkdirSync(path.join(home, '.claude/skills', skill), { recursive: true });
  const env = {
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '1',
    FAKE_GH_STATE: path.join(root, 'gh-state.json'),
    FAKE_GH_REMOTES: remotes,
    HOME: home,
  };
  const admin = (repo: string, ...args: string[]) => {
    const e: Record<string, string | undefined> = { ...process.env, ...env };
    delete e.FAKE_GH_REPO;
    return execFileSync(FAKE_GH, ['__admin__', '--repo', repo, ...args], { env: e, encoding: 'utf8' });
  };
  admin('acme/app', 'set-user-repos', JSON.stringify(ACCOUNT));
  for (const r of ['acme/app', 'acme/lib']) admin(r, 'set-labels', 'bug', ...LABELS);
  return { root, env, home, remotes, admin };
}

async function openFactory(page: Page, daemon: Daemon) {
  await setOnboarded(page, daemon, true);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const settings = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...settings, welcomeSeen: true } });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${daemon.baseUrl}/app/factory/#token=${daemon.token}`);
  await expect(page.locator('#factory')).toBeVisible();
}

// Adds `repo` through the dialog: open it, filter to the repo, pick it, see its labels, Add.
async function addRepo(page: Page, repo: string) {
  await page.getByRole('button', { name: 'Add repo' }).click();
  const dialog = page.locator('#factory-add-repo');
  await expect(dialog.getByRole('heading', { name: 'Add repo' })).toBeVisible();
  await dialog.getByRole('textbox', { name: 'Filter' }).fill(repo.split('/')[1]);
  await expect(dialog.getByRole('option')).toHaveCount(1); // the filter hides the rest
  await dialog.getByRole('option', { name: new RegExp(`^${repo}\\b`) }).click();
  await expect(dialog.locator('#factory-add-repo-labels')).toHaveText(`All labels exist on ${repo}.`);
  await expect(dialog.getByRole('button', { name: 'Add', exact: true })).toBeEnabled();
  await dialog.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(dialog).toBeHidden();
}

// The pids of the `tabsh factory --supervised` loops the daemon `parent` started.
const supervised = (parent: number): number[] => {
  try {
    return execFileSync('pgrep', ['-P', String(parent), '-f', 'factory --supervised'], { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .map(Number);
  } catch {
    return []; // pgrep exits 1 when nothing matches
  }
};
const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

test('a repo added from the page clones, its factory runs, and a request starts its spec card', async ({ page }) => {
  test.setTimeout(120_000);
  const w = makeWorld();
  const daemon = await startDaemon({ env: w.env });
  const auth = { Authorization: `Bearer ${daemon.token}` };
  const row = (repo: string) => page.locator(`#factory-list .factory-item[data-repo="${repo}"]`);
  try {
    await openFactory(page, daemon);

    // F4.4: no repo added and no snapshot: the list says how to start one, under Add repo.
    await expect(page.locator('#factory-list .factory-list-empty')).toHaveText('No factory yet. Add a repo to start one.');
    await expect(page.locator('#factory-new-request')).toBeDisabled();

    // F1.1: the dialog lists the repos the account can push to; the read-only one is left out.
    await page.getByRole('button', { name: 'Add repo' }).click();
    const dialog = page.locator('#factory-add-repo');
    const options = dialog.getByRole('option');
    await expect(options).toHaveCount(3);
    await expect(options.nth(0)).toHaveText(/^acme\/app/);
    await expect(dialog.getByRole('option', { name: /acme\/lib/ })).toContainText('private');
    await expect(dialog.getByRole('option', { name: /acme\/app/ })).not.toContainText('private');
    await expect(dialog.getByRole('option', { name: /readonly/ })).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Add', exact: true })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();

    // F1.3, F1.5: pick acme/app (its labels all exist), Add; its row reads cloning (a slow clone), then running.
    w.admin('acme/app', 'slow-clone', '3');
    await addRepo(page, 'acme/app');
    await expect(row('acme/app').locator('.factory-row-state')).toHaveText('cloning');
    // F4.4: a repo is added: the empty text is gone; New request waits for a snapshot.
    await expect(page.locator('#factory-list .factory-list-empty')).toHaveCount(0);
    await expect(page.locator('#factory-new-request')).toBeDisabled();
    await expect(row('acme/app').locator('.factory-row-state')).toHaveText('running', { timeout: 20_000 });
    expect(existsSync(path.join(daemon.dir, 'repos/acme/app/README.md'))).toBe(true);
    // F2.1: the loop polls: the repo's snapshot appears, and the row says when it polled.
    await expect(row('acme/app').locator('.factory-row-polled')).toContainText('last polled', { timeout: 30_000 });
    // F1.1: an added repo is marked and can't be picked.
    await page.getByRole('button', { name: 'Add repo' }).click();
    const added = dialog.getByRole('option', { name: /acme\/app/ });
    await expect(added).toContainText('added');
    await expect(added).toBeDisabled();
    await dialog.getByRole('button', { name: 'Cancel' }).click();

    // F2.3: New request on the page; the supervised loop starts its spec card on its next poll.
    await page.locator('#factory-new-request').click();
    await page.locator('#factory-request-title').fill('Dark mode');
    await page.locator('#factory-request-body').fill('Please add a dark theme.');
    await page.locator('#factory-request-create').click();
    await expect
      .poll(
        async () =>
          (
            (await (await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, { headers: auth })).json()) as Array<
              Record<string, unknown>
            >
          ).filter((c) => c.factory_repo === 'acme/app' && c.factory_stage === 'spec').length,
        { timeout: 30_000 },
      )
      .toBe(1);
  } finally {
    await daemon.cleanup();
    rmSync(w.root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});

test('a failed clone can be retried, a hand-run loop shows as today, and loops exit with the daemon', async ({ page }) => {
  test.setTimeout(120_000);
  const w = makeWorld();
  const daemon = await startDaemon({ env: w.env });
  const row = (repo: string) => page.locator(`#factory-list .factory-item[data-repo="${repo}"]`);
  let hand: ChildProcess | undefined;
  try {
    await openFactory(page, daemon);

    // F1.8: the clone fails: the row reads clone failed with gh's message, and no .cloning folder is left.
    w.admin('acme/lib', 'fail-clone', '1');
    await addRepo(page, 'acme/lib');
    const state = row('acme/lib').locator('.factory-row-state');
    await expect(state).toHaveText(/^clone failed: GraphQL: Could not resolve to a Repository/, { timeout: 20_000 });
    expect(existsSync(path.join(daemon.dir, 'repos/.cloning'))).toBe(false);
    // Retry sends the same POST again, which clones again; a double click sends it once.
    const posts: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/factory/repos') posts.push(r.url());
    });
    await row('acme/lib').getByRole('button', { name: 'Retry' }).dblclick();
    await expect(state).toHaveText('running', { timeout: 20_000 });
    expect(posts).toHaveLength(1);

    // F2.7, F4.2: a hand-run `tabsh factory` in a clone of acme/web shows as today: polled, no state, no buttons.
    const clone = path.join(w.root, 'hand/web');
    mkdirSync(path.dirname(clone), { recursive: true });
    git(w.root, 'clone', '-q', path.join(w.remotes, 'acme/web.git'), clone);
    const env: Record<string, string | undefined> = {
      ...process.env,
      ...w.env,
      TABSH_URL: daemon.baseUrl,
      TABSH_DB: path.join(daemon.dir, 'state.db'),
    };
    delete env.TABSH_SESSION_ID;
    delete env.FAKE_GH_REPO;
    execFileSync(BIN, ['factory', 'labels'], { cwd: clone, env });
    hand = spawn(BIN, ['factory'], { cwd: clone, env, stdio: ['ignore', 'pipe', 'pipe'] });
    hand.stdout?.resume();
    hand.stderr?.resume();
    await expect(row('acme/web').locator('.factory-row-polled')).toContainText('last polled', { timeout: 30_000 });
    await expect(row('acme/web').locator('.factory-row-state')).toHaveCount(0);
    await expect(row('acme/web').getByRole('button', { name: 'Retry' })).toHaveCount(0);

    // F2.5: the daemon is killed outright; every loop it started exits within 5 s. The hand-run one stays.
    const loops = supervised(daemon.pid);
    expect(loops.length).toBeGreaterThan(0);
    process.kill(daemon.pid, 'SIGKILL');
    await expect.poll(() => loops.filter(alive), { timeout: 5_000 }).toEqual([]);
    expect(hand.exitCode).toBeNull();
  } finally {
    hand?.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(w.root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});

// The labels `repo`'s fake world holds, with the colour and description each was created with.
const labelsOf = (w: World, repo: string) => {
  const dump = JSON.parse(w.admin(repo, 'dump')) as { labels: string[]; label_meta?: Record<string, { color: string; description: string }> };
  return { names: dump.labels, meta: dump.label_meta ?? {} };
};
// Every `gh label create` the fake ran, for any repo.
const labelCreates = (w: World) =>
  (JSON.parse(w.admin('acme/app', 'calls')) as string[][]).filter((a) => a[0] === 'label' && a[1] === 'create');

test('signed out, the dialog says to sign in; missing labels are named and created only once confirmed', async ({ page }) => {
  test.setTimeout(120_000);
  const w = makeWorld();
  const daemon = await startDaemon({ env: w.env });
  const row = (repo: string) => page.locator(`#factory-list .factory-item[data-repo="${repo}"]`);
  const dialog = page.locator('#factory-add-repo');
  // The repos the daemon saved, as `GET /api/factory` lists them.
  const addedNames = async () =>
    (
      (await (
        await page.request.get(`${daemon.baseUrl}/api/factory`, { headers: { Authorization: `Bearer ${daemon.token}` } })
      ).json()) as { repos: Array<{ repo: string }> }
    ).repos.map((r) => r.repo);
  try {
    await openFactory(page, daemon);

    // F1.2: `gh` is signed out: the dialog lists nothing, shows gh's message and says to run gh auth login.
    w.admin('acme/app', 'sign-out');
    await page.getByRole('button', { name: 'Add repo' }).click();
    await expect(dialog.getByRole('alert')).toContainText('To get started with GitHub CLI');
    await expect(dialog.getByText('Run gh auth login in a terminal, then open Add repo again.')).toBeVisible();
    await expect(dialog.getByRole('option')).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    w.admin('acme/app', 'sign-in');

    // F1.4: acme/web lacks three labels: the dialog names them, says tabsh will create them, and asks to.
    const lacking = LABELS.slice(-3);
    w.admin('acme/web', 'set-labels', 'bug', ...LABELS.slice(0, -3));
    const pickWeb = async () => {
      await page.getByRole('button', { name: 'Add repo' }).click();
      await dialog.getByRole('option', { name: /^acme\/web/ }).click();
      await expect(dialog.getByRole('list', { name: 'Missing labels' }).getByRole('listitem')).toHaveText(lacking);
      await expect(dialog.locator('#factory-add-repo-labels')).toHaveText('tabsh will create these on acme/web.');
    };
    await pickWeb();
    await expect(dialog.getByRole('button', { name: 'Create labels and add' })).toBeEnabled();
    // Cancel writes nothing: no label created on GitHub, no row.
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    expect(labelCreates(w)).toEqual([]);
    await expect(row('acme/web')).toHaveCount(0);
    expect(await addedNames()).toEqual([]);

    // F1.5, F1.6: confirmed, the three labels are created with `tabsh factory labels`' colours and descriptions.
    await pickWeb();
    await dialog.getByRole('button', { name: 'Create labels and add' }).click();
    // The dialog closes once the daemon answers, after four `gh` calls.
    await expect(dialog).toBeHidden({ timeout: 20_000 });
    await expect(row('acme/web').locator('.factory-row-state')).toHaveText('running', { timeout: 20_000 });
    const web = labelsOf(w, 'acme/web');
    expect(web.names).toEqual(expect.arrayContaining(LABELS));
    // What `tabsh factory labels` gives the same three, in a clone of a repo that has none of them.
    remote(w.remotes, 'acme/ref');
    const ref = path.join(w.root, 'hand/ref');
    git(w.root, 'clone', '-q', path.join(w.remotes, 'acme/ref.git'), ref);
    const env: Record<string, string | undefined> = {
      ...process.env,
      ...w.env,
      TABSH_URL: daemon.baseUrl,
      TABSH_DB: path.join(daemon.dir, 'state.db'),
    };
    delete env.TABSH_SESSION_ID;
    delete env.FAKE_GH_REPO;
    execFileSync(BIN, ['factory', 'labels'], { cwd: ref, env });
    const cli = labelsOf(w, 'acme/ref').meta;
    for (const name of lacking) {
      expect(web.meta[name], name).toEqual(cli[name]);
      expect(web.meta[name]?.color, name).toMatch(/^[0-9a-f]{6}$/);
    }

    // F1.6: the second `label create` fails on acme/lib: gh's message, no row, and the first label stays.
    w.admin('acme/lib', 'set-labels', 'bug', ...LABELS.slice(0, -3));
    w.admin('acme/lib', 'fail-label-create', '2');
    await page.getByRole('button', { name: 'Add repo' }).click();
    await dialog.getByRole('option', { name: /^acme\/lib/ }).click();
    await dialog.getByRole('button', { name: 'Create labels and add' }).click();
    await expect(dialog.getByRole('alert')).toContainText('HTTP 422: Validation Failed');
    await expect(dialog).toBeVisible();
    await expect(row('acme/lib')).toHaveCount(0);
    expect(await addedNames()).toEqual(['acme/web']);
    expect(labelsOf(w, 'acme/lib').names).toEqual(['bug', ...LABELS.slice(0, -3), lacking[0]]);
    // The dialog reads the labels again: only the two still missing are named.
    await expect(dialog.getByRole('list', { name: 'Missing labels' }).getByRole('listitem')).toHaveText(lacking.slice(1));

    // F1.4: while the add runs (its gh calls write to GitHub), Cancel can't close the dialog as if nothing were written.
    w.admin('acme/lib', 'slow-label-create', '5');
    await dialog.getByRole('button', { name: 'Create labels and add' }).click();
    await expect(dialog.getByRole('button', { name: 'Adding…' })).toBeDisabled();
    await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
  } finally {
    await daemon.cleanup();
    rmSync(w.root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
