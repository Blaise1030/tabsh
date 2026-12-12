// The factory's second slice (#427): a second factory is refused, a hung `gh` does
// not stop the loop, and a stage that ends without a result blocks its issue once.
//
// Same seams as factory-spec-stage.spec.ts: the stateful fake `gh`, the fake terminal
// agent (its mode is read from a file so a card can end BLOCKED, then with no PR),
// the loop as its own `tabsh factory` process in a clone of a bare `acme/app`.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDaemon } from './daemon.ts';
import { expect, test } from './fixture.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const BIN = process.env.TABSH_BIN ?? path.resolve(here, '../../target/debug/tabsh');
const FAKE_GH = path.resolve(here, 'helpers/fake-gh.py');
const FAKE_AGENT = path.resolve(here, 'helpers/fake-factory-agent.py');

interface Dump {
  issues: Record<string, { labels: string[]; comments: { body: string }[] }>;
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

test('a second factory is refused, a hung gh is survived, and a stage with no result blocks its issue once', async ({ page }) => {
  test.setTimeout(180_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-hard-')));
  const { clone, home } = world(root);
  const modeFile = path.join(root, 'agent-mode');
  const env = {
    FAKE_GH_STATE: path.join(root, 'gh-state.json'),
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '1',
    TABSH_FACTORY_GH_TIMEOUT_SECS: '2',
    FAKE_AGENT_MODE_FILE: modeFile,
  };
  const daemon = await startDaemon({ env });
  let loop: ChildProcess | null = null;
  let out = '';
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
  const factory = () => spawn(BIN, ['factory'], { cwd: clone, env: loopEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
  const admin = (...args: string[]) =>
    execFileSync(FAKE_GH, ['__admin__', ...args], { env: { ...process.env, ...env }, encoding: 'utf8' });
  const dump = () => JSON.parse(admin('dump')) as Dump;
  const calls = () => JSON.parse(admin('calls')) as string[][];
  const issueLists = () => calls().filter((c) => c[0] === 'issue' && c[1] === 'list').length;
  const factoryCards = async () => {
    const res = await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
    });
    return (await res.json()) as Array<Record<string, unknown>>;
  };
  const marked = (issue: string, marker: string) =>
    dump().issues[issue].comments.filter((c) => c.body.startsWith(`<!-- tabsh-factory:${marker}`));

  try {
    execFileSync(BIN, ['factory', 'labels'], { cwd: clone, env: loopEnv() });
    admin('add-issue', '7', 'blocked by BLOCKED');
    admin('add-issue', '8', 'blocked by no PR');

    loop = factory();
    loop.stdout?.on('data', (c) => (out += c));
    loop.stderr?.on('data', (c) => (out += c));
    await expect.poll(() => out).toContain('watching acme/app');

    // F1.4: a second factory on the same repo exits 1 and names the first's pid.
    const second = spawn(BIN, ['factory'], { cwd: clone, env: loopEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
    let secondErr = '';
    second.stderr?.on('data', (c) => (secondErr += c));
    const code = await new Promise((r) => second.on('close', r));
    expect(code).toBe(1);
    expect(secondErr).toContain(`pid ${loop.pid}`);
    expect(out).not.toContain('poll failed');

    // F1.5: one hung gh call is one line; a later poll is good and the loop goes on.
    admin('hang-next', '1');
    await expect.poll(() => out.match(/^poll failed/gm)?.length ?? 0, { timeout: 30_000 }).toBe(1);
    const afterHang = issueLists();
    await expect.poll(issueLists, { timeout: 30_000 }).toBeGreaterThanOrEqual(afterHang + 2);
    expect(out.match(/^poll failed/gm)).toHaveLength(1);

    // F2.5 / F5.2: a spec run that ends BLOCKED completes with no PR; the issue is blocked, with one comment.
    writeFileSync(modeFile, 'blocked');
    admin('label', '7', 'tabsh:factory:request', 'owner');
    await expect.poll(() => dump().issues['7'].labels, { timeout: 90_000 }).toContain('tabsh:factory:blocked');
    expect(dump().issues['7'].labels).not.toContain('tabsh:factory:awaiting-approval');
    expect(marked('7', 'blocked-spec')).toHaveLength(1);

    // F5.2: a card that completes with no PR at all blocks its issue the same way.
    writeFileSync(modeFile, 'no-pr');
    admin('label', '8', 'tabsh:factory:request', 'owner');
    await expect.poll(() => dump().issues['8'].labels, { timeout: 90_000 }).toContain('tabsh:factory:blocked');
    expect(marked('8', 'blocked-spec')).toHaveLength(1);

    // Nothing is respawned and nothing is commented twice, however long the loop keeps polling.
    const polls = issueLists();
    await expect.poll(issueLists, { timeout: 30_000 }).toBeGreaterThanOrEqual(polls + 4);
    expect(await factoryCards()).toHaveLength(2);
    expect(marked('7', 'blocked-spec')).toHaveLength(1);
    expect(marked('8', 'blocked-spec')).toHaveLength(1);
  } finally {
    (loop as ChildProcess | null)?.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
