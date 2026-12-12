// The factory's slice 10 (#435): a card a factory agent makes with `tabsh new` stays off the board
// and out of `tabsh list`, shows under "Other cards" in the Factory view and takes no build slot;
// when a slice's PR merges, the loop removes that build card's worktree and leaves one with an
// uncommitted change (printing it once). Seams as in factory-build-stage.spec.ts.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDaemon } from './daemon.ts';
import { expect, openApp, setOnboarded, test } from './fixture.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const BIN = process.env.TABSH_BIN ?? path.resolve(here, '../../target/debug/tabsh');
const FAKE_GH = path.resolve(here, 'helpers/fake-gh.py');
const FAKE_AGENT = path.resolve(here, 'helpers/fake-factory-agent.py');
const L = (role: string) => `tabsh:factory:${role}`;

interface Dump {
  issues: Record<string, { state: string; labels: string[] }>;
  prs: Record<string, { headRefName: string }>;
}

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@t.t', ...args], { cwd, encoding: 'utf8' }).trim();

function world(root: string) {
  const bare = path.join(root, 'remotes/acme/app.git');
  mkdirSync(path.dirname(bare), { recursive: true });
  git(root, 'init', '-q', '--bare', '-b', 'main', bare);
  const seed = path.join(root, 'seed');
  git(root, 'clone', '-q', bare, seed);
  git(seed, 'checkout', '-q', '-b', 'main');
  writeFileSync(path.join(seed, 'README.md'), 'hello\n');
  git(seed, 'add', '.');
  git(seed, 'commit', '-qm', 'init');
  git(seed, 'push', '-q', 'origin', 'main');
  const clone = path.join(root, 'clone');
  git(root, 'clone', '-q', bare, clone);
  const home = path.join(root, 'home');
  for (const skill of ['shipit', 'buildit']) mkdirSync(path.join(home, '.claude/skills', skill), { recursive: true });
  return { clone, home };
}

test('a subagent card stays off the board and takes no slot; a merged slice loses its worktree, a dirty one keeps it', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-scope-')));
  const { clone, home } = world(root);
  const state = path.join(root, 'gh-state.json');
  const hold = path.join(root, 'hold');
  mkdirSync(hold);
  const env = {
    FAKE_GH_STATE: state,
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '1',
    FAKE_AGENT_HOLD_DIR: hold,
    // Four slices, three build slots: #8's agent hands a subtask to a card of its own, and #9 leaves
    // a change uncommitted.
    FAKE_AGENT_SLICES: '8:First;9:Second;10:Third;11:Fourth',
    FAKE_AGENT_SUBTASK: '8',
    FAKE_AGENT_DIRTY: '9',
  };
  const daemon = await startDaemon({ env });
  let loop: ChildProcess | null = null;
  let loopOut = '';
  const loopEnv = () => {
    const e: Record<string, string | undefined> = {
      ...process.env,
      ...env,
      HOME: home,
      TABSH_URL: daemon.baseUrl,
      TABSH_DB: path.join(daemon.dir, 'state.db'),
    };
    delete e.TABSH_SESSION_ID;
    return e;
  };
  const admin = (...args: string[]) =>
    execFileSync(FAKE_GH, ['__admin__', ...args], { env: { ...process.env, ...env }, encoding: 'utf8' });
  const dump = () => JSON.parse(admin('dump')) as Dump;
  const labels = (n: number) => dump().issues[String(n)]?.labels ?? [];
  const api = async (query: string) => {
    const res = await page.request.get(`${daemon.baseUrl}/api/sessions${query}`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
    });
    return (await res.json()) as Array<Record<string, any>>;
  };
  const factoryCards = () => api('?scope=factory');
  const builds = async () => (await factoryCards()).filter((c) => c.factory_stage === 'build');
  const buildIssues = async () => (await builds()).map((c) => c.factory_issue as number).sort((a, b) => a - b);
  const buildCard = async (issue: number) => (await builds()).find((c) => c.factory_issue === issue);
  const prOf = (slice: number) => Object.entries(dump().prs).find(([, p]) => p.headRefName === `feat/slice-${slice}`)?.[0] as string;
  const release = (slice: number) => writeFileSync(path.join(hold, `${slice}.go`), '');
  const list = (...args: string[]) => execFileSync(BIN, ['list', ...args], { env: loopEnv(), encoding: 'utf8' });

  try {
    await setOnboarded(page, daemon, true);
    admin('add-issue', '7', 'A feature');
    execFileSync(BIN, ['factory', 'labels'], { cwd: clone, env: loopEnv() });
    loop = spawn(BIN, ['factory'], { cwd: clone, env: loopEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
    loop.stdout?.on('data', (d) => {
      loopOut += d;
    });

    admin('label', '7', L('request'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('awaiting-approval'));
    admin('label', '7', L('approved'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('plan'));
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('awaiting-approval'));
    admin('label', '7', L('approved'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('building'));

    // F10.7: three build cards, and the subtask #8's agent made is the factory's, not the board's.
    await expect.poll(buildIssues, { timeout: 120_000 }).toEqual([8, 9, 10]);
    await expect
      .poll(async () => (await factoryCards()).filter((c) => c.factory_issue === null && c.factory_stage === null).length, {
        timeout: 60_000,
      })
      .toBe(1);
    const sub = (await factoryCards()).find((c) => c.factory_issue === null) as Record<string, any>;
    expect(sub.factory_repo).toBe('acme/app');
    expect(sub.name).toBe('subtask of #8');
    expect((await api('')).map((c) => c.id)).not.toContain(sub.id);
    expect(list()).not.toContain(sub.id);
    expect(list('--factory')).toContain(sub.id);
    // It is no build card: the limit still holds three slices, and #11 waits for a slot.
    await new Promise((r) => setTimeout(r, 4_000));
    expect(await buildIssues()).toEqual([8, 9, 10]);
    expect(labels(11)).not.toContain(L('building'));

    // F10.7: the Factory view lists it under "Other cards", in no lane.
    await openApp(page, daemon);
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    const other = page.locator('#factory').getByRole('region', { name: 'Other cards' });
    await expect(other.getByRole('button', { name: 'subtask of #8' })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('#factory .factory-lane[data-issue="7"] .factory-card', { hasText: 'subtask' })).toHaveCount(0);

    // F10.8: #8 and #9 open their PRs. Nothing is merged yet: every worktree stays.
    release(8);
    release(9);
    await expect.poll(() => labels(8), { timeout: 120_000 }).toContain(L('in-review'));
    await expect.poll(() => labels(9), { timeout: 120_000 }).toContain(L('in-review'));
    const wt8 = (await buildCard(8))?.worktree_path as string;
    const wt9 = (await buildCard(9))?.worktree_path as string;
    expect(existsSync(wt8) && existsSync(wt9)).toBe(true);
    await new Promise((r) => setTimeout(r, 4_000));
    expect(existsSync(wt8) && existsSync(wt9)).toBe(true);

    // Both PRs merge: #8's clean worktree goes; #9's, with an uncommitted file, stays and is said once.
    admin('set-pr', prOf(8), 'state=MERGED');
    admin('set-pr', prOf(9), 'state=MERGED');
    await expect.poll(() => existsSync(wt8), { timeout: 60_000 }).toBe(false);
    await expect.poll(() => dump().issues['9'].state, { timeout: 60_000 }).toBe('closed');
    await new Promise((r) => setTimeout(r, 5_000));
    expect(existsSync(path.join(wt9, 'wip.txt'))).toBe(true);
    expect(loopOut.match(/uncommitted changes/g)?.length).toBe(1);
    // A card whose stage is still going keeps its worktree: #10's PR is not merged.
    expect(existsSync((await buildCard(10))?.worktree_path as string)).toBe(true);
  } finally {
    (loop as ChildProcess | null)?.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
