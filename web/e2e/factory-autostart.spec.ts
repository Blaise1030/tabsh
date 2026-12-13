// The factory autostart (#482, #485): add a repo from the Factory page and see its factory run,
// with no `tabsh factory` started by hand; remove it, and add it again. One daemon, one stateful fake `gh` (TABSH_GH,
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
    // F4.3: a hand-run repo's row has no buttons; an added one's has Remove.
    await expect(row('acme/web').getByRole('button', { name: 'Remove' })).toHaveCount(0);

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

// The processes running `gh repo clone <repo>` (the fake `gh`'s).
const clones = (repo: string): number[] => {
  try {
    return execFileSync('pgrep', ['-f', `fake-gh.py repo clone ${repo} `], { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean)
      .map(Number);
  } catch {
    return [];
  }
};

test('Remove stops a repo and keeps its clone, cards and issues; adding it again reuses the clone', async ({ page }) => {
  test.setTimeout(180_000);
  const w = makeWorld();
  w.admin('acme/web', 'set-labels', ...LABELS);
  const daemon = await startDaemon({ env: w.env });
  const auth = { Authorization: `Bearer ${daemon.token}` };
  const row = (repo: string) => page.locator(`#factory-list .factory-item[data-repo="${repo}"]`);
  const stateOf = (repo: string) => row(repo).locator('.factory-row-state');
  const button = (repo: string, name: string) => row(repo).getByRole('button', { name, exact: true });
  const cards = async () =>
    (await (await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, { headers: auth })).json()) as Array<
      Record<string, unknown>
    >;
  const cloneCalls = (repo: string) =>
    (JSON.parse(w.admin(repo, 'calls')) as string[][]).filter((c) => c[0] === 'repo' && c[1] === 'clone' && c[2] === repo)
      .length;
  // The daemon names its data folder by its real path (/private/var on macOS).
  const repos = path.join(realpathSync(daemon.dir), 'repos');
  try {
    await openFactory(page, daemon);

    // Add acme/app, see it run, and file a request so a spec card runs.
    await addRepo(page, 'acme/app');
    await expect(stateOf('acme/app')).toHaveText('running', { timeout: 20_000 });
    await expect(row('acme/app').locator('.factory-row-polled')).toContainText('last polled', { timeout: 30_000 });
    // F4.3: a running repo's row has Remove only.
    await expect(button('acme/app', 'Remove')).toBeVisible();
    await expect(button('acme/app', 'Retry')).toHaveCount(0);
    await page.locator('#factory-new-request').click();
    await page.locator('#factory-request-title').fill('Dark mode');
    await page.locator('#factory-request-body').fill('Please add a dark theme.');
    await page.locator('#factory-request-create').click();
    await expect
      .poll(async () => (await cards()).filter((c) => c.factory_repo === 'acme/app' && c.factory_stage === 'spec').length, {
        timeout: 30_000,
      })
      .toBe(1);
    const specCard = async () => (await cards()).find((c) => c.factory_repo === 'acme/app' && c.factory_stage === 'spec');
    // Its worktree is made as the card starts.
    await expect
      .poll(async () => {
        const wt = (await specCard())?.worktree_path;
        return typeof wt === 'string' && existsSync(wt);
      }, { timeout: 30_000 })
      .toBe(true);
    const card = await specCard();
    const worktree = String(card?.worktree_path);
    const loops = supervised(daemon.pid);
    expect(loops.length).toBe(1);

    // F3.1: Remove asks first; cancelling it changes nothing.
    let asked = '';
    page.once('dialog', (d) => {
      asked = d.message();
      void d.dismiss();
    });
    await button('acme/app', 'Remove').click();
    await expect.poll(() => asked).toBe(`Stop the factory for acme/app? Its clone at ${path.join(repos, 'acme/app')} stays on disk.`);
    await expect(stateOf('acme/app')).toHaveText('running');
    expect(loops.filter(alive)).toEqual(loops);

    // Confirmed: the row goes, and the loop's process within 5 s.
    page.once('dialog', (d) => void d.accept());
    await button('acme/app', 'Remove').click();
    await expect(row('acme/app')).toHaveCount(0);
    await expect.poll(() => loops.filter(alive), { timeout: 5_000 }).toEqual([]);
    const listed = await (await page.request.get(`${daemon.baseUrl}/api/factory`, { headers: auth })).json();
    expect(listed.repos).toEqual([]);
    expect(listed.snapshots.map((s: { repo: string }) => s.repo)).not.toContain('acme/app');

    // F3.3: the clone, the card and its worktree, the labels and the issue all stay. A card whose
    // shell exits leaves the list (sessions' `forget_exited`), so a listed card is a live one.
    expect(existsSync(path.join(repos, 'acme/app/README.md'))).toBe(true);
    expect((await cards()).map((c) => c.id)).toContain(card?.id);
    expect(existsSync(worktree)).toBe(true);
    const world = JSON.parse(w.admin('acme/app', 'dump'));
    for (const l of LABELS) expect(world.labels).toContain(l);
    expect(Object.values(world.issues as Record<string, { title: string; state: string }>)).toContainEqual(
      expect.objectContaining({ title: 'Dark mode', state: 'open' }),
    );

    // F1.7: added again, the clone is reused: no clone runs, and the loop starts.
    const before = cloneCalls('acme/app');
    await addRepo(page, 'acme/app');
    await expect(stateOf('acme/app')).toHaveText('running', { timeout: 20_000 });
    expect(cloneCalls('acme/app')).toBe(before);
    await expect.poll(() => supervised(daemon.pid).length, { timeout: 5_000 }).toBe(1);

    // F3.1: a repo removed while it clones: the clone is stopped, its .cloning folder goes, no row comes back.
    w.admin('acme/lib', 'hang-clone', '6');
    await addRepo(page, 'acme/lib');
    await expect(stateOf('acme/lib')).toHaveText('cloning');
    // F4.3: a cloning repo's row has Remove only.
    await expect(button('acme/lib', 'Retry')).toHaveCount(0);
    await expect.poll(() => existsSync(path.join(repos, '.cloning/acme/lib/partial')), { timeout: 10_000 }).toBe(true);
    expect(clones('acme/lib').length).toBeGreaterThan(0);
    page.once('dialog', (d) => void d.accept());
    await button('acme/lib', 'Remove').click();
    await expect(row('acme/lib')).toHaveCount(0);
    expect(existsSync(path.join(repos, '.cloning/acme/lib'))).toBe(false);
    await expect.poll(() => clones('acme/lib'), { timeout: 5_000 }).toEqual([]);
    // Past the hang: had the clone lived, it would have landed by now.
    await page.waitForTimeout(7_000);
    await expect(row('acme/lib')).toHaveCount(0);
    // The spec card, seconds after its repo's Remove, is still live.
    expect((await cards()).map((c) => c.id)).toContain(card?.id);
    expect(existsSync(path.join(repos, 'acme/lib'))).toBe(false);
    expect(existsSync(path.join(repos, '.cloning/acme/lib'))).toBe(false);

    // F1.7: a plain folder where the clone would go: Add is refused, naming the path, and nothing is added.
    mkdirSync(path.join(repos, 'acme/web'), { recursive: true });
    writeFileSync(path.join(repos, 'acme/web/notes.txt'), 'mine\n');
    await page.getByRole('button', { name: 'Add repo' }).click();
    const dialog = page.locator('#factory-add-repo');
    await dialog.getByRole('textbox', { name: 'Filter' }).fill('web');
    await dialog.getByRole('option', { name: /^acme\/web\b/ }).click();
    await expect(dialog.locator('#factory-add-repo-labels')).toHaveText('All labels exist on acme/web.');
    await dialog.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText(path.join(repos, 'acme/web'));
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(row('acme/web')).toHaveCount(0);
    expect(cloneCalls('acme/web')).toBe(0);
    expect(existsSync(path.join(repos, 'acme/web/notes.txt'))).toBe(true);

    // F4.3: a repo whose clone failed has Retry and Remove.
    w.admin('acme/lib', 'fail-clone', '1');
    await addRepo(page, 'acme/lib');
    await expect(stateOf('acme/lib')).toHaveText(/^clone failed/, { timeout: 20_000 });
    await expect(button('acme/lib', 'Retry')).toBeVisible();
    await expect(button('acme/lib', 'Remove')).toBeVisible();

    // F3.1: Remove sends once, however fast it is clicked again while it stops the repo.
    const deletes: string[] = [];
    page.on('request', (r) => {
      if (r.method() === 'DELETE' && r.url().includes('/api/factory/repos')) deletes.push(r.url());
    });
    page.on('dialog', (d) => void d.accept());
    await button('acme/lib', 'Remove').dblclick();
    await expect(row('acme/lib')).toHaveCount(0);
    expect(deletes).toHaveLength(1);
  } finally {
    await daemon.cleanup();
    rmSync(w.root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
