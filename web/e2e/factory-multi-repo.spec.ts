// The factory's slice 9 (#434): several repos in one Factory view. Two clones, `acme/api` and
// `acme/web`, each with its own stateful fake `gh` (TABSH_GH, FAKE_GH_STATE, FAKE_GH_REPO) and
// its own `tabsh factory` loop, one daemon. A third repo is the 11th the daemon is offered.
// Seams as in factory-build-stage.spec.ts.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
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

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@t.t', ...args], { cwd, encoding: 'utf8' }).trim();

// A bare `origin` named `<repo>`, a clone of it, and a HOME with the skills.
function world(root: string, repo: string) {
  mkdirSync(root, { recursive: true });
  const bare = path.join(root, `remotes/${repo}.git`);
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
  return { clone, home, state: path.join(root, 'gh-state.json') };
}

test('several repos share one Factory view: groups, a filter, a stale repo alone, a cap of ten, and one build limit', async ({
  page,
}) => {
  test.setTimeout(300_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-multi-')));
  const hold = path.join(root, 'hold');
  mkdirSync(hold);
  const base = {
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '1',
    FAKE_AGENT_HOLD_DIR: hold,
  };
  const daemon = await startDaemon({ env: base });
  const auth = { Authorization: `Bearer ${daemon.token}` };
  const repos = ['acme/api', 'acme/web', 'acme/extra'] as const;
  const worlds = Object.fromEntries(repos.map((r) => [r, world(path.join(root, r.replace('/', '-')), r)]));
  // A snapshot is stale after 3 poll intervals, and one acme/web cycle (several fake `gh` runs)
  // took up to 8.5 s under load (#510): at 1 s it went stale while its loop still ran. At 10 s
  // (a 30 s window) it keeps a wide margin; acme/api keeps 1 s, so its stopped loop goes stale in seconds.
  const pollSecs = (repo: string) => (repo === 'acme/web' ? '10' : base.TABSH_FACTORY_POLL_SECS);
  const envOf = (repo: string) => {
    const w = worlds[repo];
    const e: Record<string, string | undefined> = {
      ...process.env,
      ...base,
      TABSH_FACTORY_POLL_SECS: pollSecs(repo),
      FAKE_GH_STATE: w.state,
      FAKE_GH_REPO: repo,
      HOME: w.home,
      TABSH_URL: daemon.baseUrl,
      TABSH_DB: path.join(daemon.dir, 'state.db'),
    };
    delete e.TABSH_SESSION_ID;
    return e;
  };
  const admin = (repo: string, ...args: string[]) =>
    execFileSync(FAKE_GH, ['__admin__', ...args], { env: envOf(repo), encoding: 'utf8' });
  const labelsOf = (repo: string, n: number) =>
    (JSON.parse(admin(repo, 'dump')) as { issues: Record<string, { labels: string[] }> }).issues[String(n)]?.labels ?? [];
  const loops: Record<string, ChildProcess> = {};
  const said: Record<string, string> = {};
  const startLoop = (repo: string) => {
    said[repo] = '';
    const l = spawn(BIN, ['factory'], { cwd: worlds[repo].clone, env: envOf(repo), stdio: ['ignore', 'pipe', 'pipe'] });
    l.stdout?.on('data', (d) => {
      said[repo] += String(d);
    });
    l.stderr?.resume();
    loops[repo] = l;
  };
  const factory = async () =>
    (await (await page.request.get(`${daemon.baseUrl}/api/factory`, { headers: auth })).json()) as {
      snapshots: { repo: string; polled_at: number }[];
    };
  const polledAt = async (repo: string) => (await factory()).snapshots.find((s) => s.repo === repo)?.polled_at ?? 0;
  const cards = async () =>
    (await (await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, { headers: auth })).json()) as Array<
      Record<string, any>
    >;
  const buildsOf = async (repo: string) =>
    (await cards()).filter((c) => c.factory_stage === 'build' && c.factory_repo === repo);
  const newBuild = (repo: string, issue: number) =>
    execFileSync(
      BIN,
      ['new', '--factory-repo', repo, '--factory-issue', String(issue), '--factory-stage', 'build', '--name', `${repo}#${issue} build`, '--status', 'in_progress', '--prompt', 'hold'],
      { cwd: worlds[repo].clone, env: envOf(repo), encoding: 'utf8' },
    ).trim();

  try {
    await setOnboarded(page, daemon, true);
    for (const r of ['acme/api', 'acme/web']) {
      execFileSync(BIN, ['factory', 'labels'], { cwd: worlds[r].clone, env: envOf(r) });
    }
    // acme/api: a feature that waits on a blocker. acme/web: a building feature with one ready slice.
    admin('acme/api', 'add-issue', '7', 'Api feature');
    admin('acme/api', 'label', '7', L('request'), 'owner');
    admin('acme/api', 'label', '7', L('blocked'));
    admin('acme/web', 'add-issue', '7', 'Web feature');
    admin('acme/web', 'label', '7', L('building'));
    admin('acme/web', 'add-sub-issue', '7', '8', 'Web slice', 'A slice.');
    admin('acme/web', 'label', '8', L('ready'));

    // F9.3: acme/api already holds three live build cards, so acme/web's ready slice waits: the limit is shared.
    const held = [newBuild('acme/api', 21), newBuild('acme/api', 22), newBuild('acme/api', 23)];
    startLoop('acme/api');
    startLoop('acme/web');
    await expect.poll(async () => (await factory()).snapshots.map((s) => s.repo).sort(), { timeout: 60_000 }).toEqual(['acme/api', 'acme/web']);
    // acme/web polls once more with the three still held (a loop publishes after it acts): its slice still waits.
    const first = await polledAt('acme/web');
    await expect.poll(() => polledAt('acme/web'), { timeout: 60_000 }).toBeGreaterThan(first);
    expect(await buildsOf('acme/web')).toEqual([]);
    expect(labelsOf('acme/web', 8)).not.toContain(L('building'));
    // One of the three finishes: a slot frees, and acme/web's slice takes it.
    const done = await page.request.patch(`${daemon.baseUrl}/api/sessions/${held[0]}/status`, {
      headers: auth,
      data: { status: 'completed' },
    });
    expect(done.ok()).toBe(true);
    await expect.poll(async () => (await buildsOf('acme/web')).map((c) => c.factory_issue), { timeout: 60_000 }).toEqual([8]);

    // F9.1: two repo groups, each under its header; the rail names each item's repo.
    await openApp(page, daemon);
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    await expect(page.locator('#factory')).toBeVisible();
    const groups = page.locator('#factory .factory-repo');
    await expect(groups).toHaveCount(2, { timeout: 30_000 });
    await expect(groups.locator('.factory-repo-header')).toContainText(['acme/api', 'acme/web']);
    await expect(page.locator('#factory .factory-repo[data-repo="acme/api"] .factory-lane[data-issue="7"]')).toBeVisible();
    await expect(page.locator('#factory .factory-repo[data-repo="acme/web"] .factory-lane[data-issue="7"]')).toBeVisible();
    const rail = page.locator('#factory-rail .factory-rail-row');
    // (The fake `gh` lists no issue bodies, so it shows the slice as a feature too: only the repos are asserted.)
    await expect(rail.filter({ hasText: 'Api feature' }).locator('.factory-rail-repo')).toHaveText('acme/api');
    await expect(rail.filter({ hasText: 'Web feature' }).locator('.factory-rail-repo')).toHaveText('acme/web');

    // F9.1: the filter is All, then each repo.
    const filter = page.locator('#factory-repo-filter');
    await expect(filter.getByRole('button')).toHaveText(['All', 'acme/api', 'acme/web']);
    await filter.getByRole('button', { name: 'acme/web' }).click();
    await expect(groups).toHaveCount(1);
    await expect(groups.first()).toHaveAttribute('data-repo', 'acme/web');
    await expect(rail.filter({ hasText: 'Api feature' })).toHaveCount(0);
    await expect(rail.filter({ hasText: 'Web feature' })).toHaveCount(1);
    await filter.getByRole('button', { name: 'All' }).click();
    await expect(groups).toHaveCount(2);

    // F9.2: stop acme/api's loop: its group goes stale, acme/web's does not.
    loops['acme/api'].kill('SIGKILL');
    const killedAt = Date.now();
    await expect(page.locator('.factory-repo[data-repo="acme/api"] .factory-repo-polled')).toHaveAttribute('data-state', 'stale', {
      timeout: 60_000,
    });
    // acme/web's loop still runs: it publishes a poll newer than the kill. The top bar follows the
    // newest poll. Until acme/web polls again, that can be acme/api's last one, as acme/web polls
    // less often. The three marks are read from one render, since checks run one after another can
    // see acme/web's snapshot age out between them under load (#510). This checks the end state
    // (one stopped loop marks only its own repo), not that acme/web never reads stale.
    await expect.poll(() => polledAt('acme/web'), { timeout: 60_000 }).toBeGreaterThan(killedAt);
    const marks = () =>
      page.evaluate(() =>
        ['.factory-repo[data-repo="acme/api"] .factory-repo-polled', '.factory-repo[data-repo="acme/web"] .factory-repo-polled', '#factory-polled'].map(
          (s) => document.querySelector(s)?.getAttribute('data-state'),
        ),
      );
    await expect.poll(marks, { timeout: 60_000 }).toEqual(['stale', 'fresh', 'fresh']);

    // F9.2: the daemon keeps ten repos. Eight more fill it; the 11th's loop is refused with 409,
    // says so once, and keeps polling.
    for (let i = 0; i < 8; i++) {
      const put = await page.request.put(`${daemon.baseUrl}/api/factory/snapshot`, {
        headers: auth,
        data: { repo: `acme/fill${i}`, polled_at: Date.now(), interval_secs: 60, features: [] },
      });
      expect(put.status()).toBe(204);
    }
    execFileSync(BIN, ['factory', 'labels'], { cwd: worlds['acme/extra'].clone, env: envOf('acme/extra') });
    startLoop('acme/extra');
    await expect.poll(() => said['acme/extra'], { timeout: 60_000 }).toContain('409');
    const calls = () => (JSON.parse(admin('acme/extra', 'calls')) as unknown[]).length;
    const before = calls();
    await expect.poll(calls, { timeout: 30_000 }).toBeGreaterThan(before + 5);
    expect(said['acme/extra'].match(/409/g)).toHaveLength(1);
    expect((await factory()).snapshots).toHaveLength(10);
    expect((await factory()).snapshots.map((s) => s.repo)).not.toContain('acme/extra');
  } finally {
    for (const l of Object.values(loops)) l.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
