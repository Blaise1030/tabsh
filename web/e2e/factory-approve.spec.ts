// The factory's sixth slice (#431): Approve from the view.
// Same seams as factory-view.spec.ts.
//
// Seams (see the plan's "Test seams"): `gh` is the stateful fake `helpers/fake-gh.py`
// (TABSH_GH), the card's agent is `helpers/fake-factory-agent.py` (TABSH_FACTORY_AGENT),
// the loop is its own `tabsh factory` process in a clone whose `origin` is a local
// bare repo named like `acme/app`, and HOME holds fake /shipit and /buildit skills.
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
const TITLE = 'Add dark mode';

interface FakeIssue {
  labels: string[];
  comments: { body: string }[];
}
interface Feature {
  issue: number;
  stage: string;
  gate?: { version: string };
}
interface Dump {
  labels: string[];
  issues: Record<string, FakeIssue>;
}

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@t.t', ...args], { cwd, encoding: 'utf8' }).trim();

// A bare `origin` named like `acme/app`, a clone of it, and HOME with the skills.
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
  // After the clone, so the clone's origin/main is behind: the loop must fetch.
  writeFileSync(path.join(seed, 'UPSTREAM.md'), 'merged after the clone\n');
  git(seed, 'add', '.');
  git(seed, 'commit', '-qm', 'upstream');
  git(seed, 'push', '-q', 'origin', 'main');
  const home = path.join(root, 'home');
  for (const skill of ['shipit', 'buildit']) mkdirSync(path.join(home, '.claude/skills', skill), { recursive: true });
  return { clone, home };
}



const lane = (page: import('@playwright/test').Page) => page.locator('#factory .factory-lane[data-issue="7"]');

test('Approve at the spec gate adds the one label; the loop then starts the plan card; stale and unsafe calls are refused', async ({ page }) => {
  test.setTimeout(180_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-approve-')));
  const { clone, home } = world(root);
  const state = path.join(root, 'gh-state.json');
  const prompts = path.join(root, 'prompts');
  mkdirSync(prompts);
  const env = {
    FAKE_GH_STATE: state,
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '1',
    FAKE_AGENT_PROMPT_DIR: prompts,
  };
  const daemon = await startDaemon({ env });
  let loop: ChildProcess | null = null;
  const loopEnv = () => {
    const e: Record<string, string | undefined> = { ...process.env, ...env, HOME: home, TABSH_URL: daemon.baseUrl, TABSH_DB: path.join(daemon.dir, 'state.db') };
    delete e.TABSH_SESSION_ID;
    return e;
  };
  const admin = (...args: string[]) => execFileSync(FAKE_GH, ['__admin__', ...args], { env: { ...process.env, ...env }, encoding: 'utf8' });
  const dump = () => JSON.parse(admin('dump')) as Dump & { prs: Record<string, { headRefOid: string }> };
  const addLabelCalls = () => (JSON.parse(admin('calls')) as string[][]).filter((c) => c.includes('--add-label') && c.includes('tabsh:factory:approved'));
  const auth = { Authorization: `Bearer ${daemon.token}` };
  // Issue 7 in the snapshot the daemon holds, which is what the page reads.
  const feature7 = async (): Promise<Feature> => {
    const res = await page.request.get(`${daemon.baseUrl}/api/factory`, { headers: auth });
    if (!res.ok()) throw new Error(`GET /api/factory answered ${res.status()}`);
    const body = (await res.json()) as { snapshots: { features: Feature[] }[] };
    return body.snapshots[0]?.features.find((f) => f.issue === 7) ?? { issue: 7, stage: 'missing' };
  };
  const approve = (headers: Record<string, string>, data: object) =>
    page.request.post(`${daemon.baseUrl}/api/factory/approve`, { headers: { ...headers, 'Content-Type': 'application/json' }, data });

  try {
    await setOnboarded(page, daemon, true);
    admin('add-issue', '7', TITLE);
    execFileSync(BIN, ['factory', 'labels'], { cwd: clone, env: loopEnv() });
    loop = spawn(BIN, ['factory'], { cwd: clone, env: loopEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
    loop.stdout?.resume();
    loop.stderr?.resume();
    admin('label', '7', 'tabsh:factory:request', 'owner');
    await expect.poll(() => dump().issues['7'].labels, { timeout: 90_000 }).toContain('tabsh:factory:awaiting-approval');
    // The view shows the snapshot the loop publishes at the end of its tick, not the
    // label: wait for the daemon to hold the gate, which under load comes seconds later (#509).
    await expect.poll(async () => (await feature7()).stage, { timeout: 90_000 }).toBe('spec_gate');

    await openApp(page, daemon);
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    await expect(lane(page)).toHaveAttribute('data-stage', 'spec_gate');
    const button = lane(page).getByRole('button', { name: 'Approve spec' });
    await expect(button).toBeVisible({ timeout: 30_000 });

    // F8.5, F8.2, F8.3: refused before gh runs. No Origin; an issue that is not in the snapshot; a version the page did not show.
    const version = (await feature7()).gate?.version as string;
    expect(version).not.toBe('');
    const ok = { ...auth, Origin: daemon.baseUrl };
    expect((await approve(auth, { repo: 'acme/app', issue: 7, version })).status()).toBe(403);
    expect((await approve(ok, { repo: 'acme/app', issue: 99, version })).status()).toBe(404);
    expect((await approve(ok, { repo: 'evil/app', issue: 7, version })).status()).toBe(404);
    const stale = await approve(ok, { repo: 'acme/app', issue: 7, version: 'old' });
    expect(stale.status()).toBe(409);
    expect(await stale.text()).toBe('changed since you opened it: reload');
    expect(addLabelCalls()).toHaveLength(0);

    // F8.1: dismissing the confirm adds nothing; accepting it adds the one label and the row says so.
    const asked: string[] = [];
    page.once('dialog', (d) => {
      asked.push(d.message());
      void d.dismiss();
    });
    await button.click();
    expect(asked).toEqual(['Approve the spec for #7?']);
    expect(addLabelCalls()).toHaveLength(0);
    page.once('dialog', (d) => void d.accept());
    await button.click();
    await expect(lane(page).getByText('approved: next stage starts within a minute')).toBeVisible({ timeout: 30_000 });
    await expect.poll(addLabelCalls).toHaveLength(1);
    expect(addLabelCalls()[0]).toEqual(['issue', 'edit', '7', '-R', 'acme/app', '--add-label', 'tabsh:factory:approved']);

    // The loop proceeds by its own rules: the plan card starts.
    await expect.poll(() => dump().issues['7'].labels, { timeout: 90_000 }).toContain('tabsh:factory:plan');
    await expect
      .poll(async () => ((await (await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, { headers: auth })).json()) as unknown[]).length, { timeout: 60_000 })
      .toBe(2);
  } finally {
    const l = loop as ChildProcess | null;
    if (l) {
      l.kill('SIGTERM');
      await new Promise((r) => l.on('close', r));
    }
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
