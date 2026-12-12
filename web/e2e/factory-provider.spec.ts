// The factory's slice 2b (#444): cards run on the agent provider the developer
// chose (`--provider`), read from the daemon's settings; an unknown provider
// stops the factory, and one that disappears mid-run blocks the issue.
//
// Seams as in factory-spec-stage.spec.ts: `gh` is the stateful fake (TABSH_GH),
// the loop is its own `tabsh factory` process in a clone of a local bare
// `acme/app`. Here the card's agent comes from the *provider*, not
// TABSH_FACTORY_AGENT, and HOME holds no skills: only Claude Code needs them.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, existsSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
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
  labels: string[];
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
  const home = path.join(root, 'home'); // no skills
  mkdirSync(home);
  return { clone, home };
}

test('cards run on the chosen provider, and an unknown or vanished one stops the factory', async ({ page }) => {
  test.setTimeout(150_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-provider-')));
  const { clone, home } = world(root);
  const state = path.join(root, 'gh-state.json');
  const prompts = path.join(root, 'prompts');
  mkdirSync(prompts);
  const env = {
    FAKE_GH_STATE: state,
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_POLL_SECS: '1',
    FAKE_AGENT_PROMPT_DIR: prompts,
  };
  const daemon = await startDaemon({ env });
  const headers = { Authorization: `Bearer ${daemon.token}` };
  let loop: ChildProcess | null = null;
  let loopOut = '';
  const alpha = { name: 'Alpha', command: 'alpha-agent-not-installed {prompt}', resume: 'alpha-resume {session}' };
  const beta = { name: 'Beta Agent', command: `python3 ${FAKE_AGENT} {prompt}`, resume: 'beta-resume {session}' };
  const setProviders = async (providers: unknown[]) => {
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    const res = await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, providers } });
    expect(res.ok()).toBe(true);
  };
  const factory = (args: string[]) => {
    const e: Record<string, string | undefined> = {
      ...process.env,
      ...env,
      HOME: home,
      TABSH_URL: daemon.baseUrl,
      TABSH_DB: path.join(daemon.dir, 'state.db'),
    };
    delete e.TABSH_SESSION_ID;
    delete e.TABSH_FACTORY_AGENT;
    delete e.TABSH_FACTORY_PROVIDER;
    return spawn(BIN, ['factory', ...args], { cwd: clone, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
  };
  const once = (args: string[]) =>
    new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve) => {
      const r = factory(args);
      let stdout = '';
      let stderr = '';
      r.stdout?.on('data', (c) => (stdout += c));
      r.stderr?.on('data', (c) => (stderr += c));
      r.on('close', (code) => resolve({ code, stdout, stderr }));
    });
  const admin = (...args: string[]) =>
    execFileSync(FAKE_GH, ['__admin__', ...args], { env: { ...process.env, ...env }, encoding: 'utf8' });
  const dump = () => JSON.parse(admin('dump')) as Dump;
  const factoryCards = async () =>
    (await (await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, { headers })).json()) as Array<
      Record<string, any>
    >;

  try {
    admin('add-issue', '7', 'first');
    admin('add-issue', '8', 'second');
    await setProviders([alpha, beta]);
    const labelled = await once(['--provider', 'Beta Agent', 'labels']);
    expect(labelled.code, labelled.stderr).toBe(0);

    // F11.2: an unknown provider, or one with no resume command, exits 1 naming it.
    const unknown = await once(['--provider', 'Nope']);
    expect(unknown.code).toBe(1);
    expect(unknown.stderr).toContain('Nope');
    await setProviders([alpha, { ...beta, resume: '' }]);
    const half = await once(['--provider', 'beta agent']);
    expect(half.code).toBe(1);
    expect(half.stderr).toContain('Beta Agent');
    // F11.5: a provider whose program is not on PATH is refused too.
    await setProviders([{ ...alpha, name: 'Alpha' }, beta]);
    const gone = await once(['--provider', 'alpha']);
    expect(gone.code).toBe(1);
    expect(gone.stderr).toContain('alpha-agent-not-installed');

    // F11.1: the second provider, named in another case; no skills needed (F11.5).
    await setProviders([alpha, beta]);
    loop = factory(['--provider', 'beta agent']);
    loop.stdout?.on('data', (c) => (loopOut += c));
    loop.stderr?.on('data', (c) => (loopOut += c));
    await expect.poll(() => loopOut).toContain('watching acme/app');
    admin('label', '7', 'tabsh:factory:request', 'owner');
    await expect.poll(() => existsSync(path.join(prompts, '7.txt')), { timeout: 60_000 }).toBe(true);

    // Its launch ran (the fake agent wrote the prompt) and the card stores its resume.
    const cards = await factoryCards();
    expect(cards).toHaveLength(1);
    await expect.poll(async () => (await factoryCards())[0].agent_command, { timeout: 30_000 }).toBe(beta.resume);

    // F11.3 / F11.4: plain words, no slash command, the status instruction last.
    const prompt = readFileSync(path.join(prompts, '7.txt'), 'utf8');
    expect(prompt).toContain('#7');
    expect(prompt).toContain('docs/conventions/ai-sdlc.md');
    expect(prompt).not.toMatch(/\/shipit|\/buildit/);
    expect(prompt.trim().split('\n').at(-1)).toContain('tabsh status completed --note');
    expect(prompt).not.toContain('first');

    // F11.2: the provider vanishes while running: blocked, one comment, no card.
    await setProviders([alpha]);
    admin('label', '8', 'tabsh:factory:request', 'owner');
    await expect.poll(() => dump().issues['8'].labels, { timeout: 60_000 }).toContain('tabsh:factory:blocked');
    await new Promise((r) => setTimeout(r, 3_500)); // a few more polls
    const marked = dump().issues['8'].comments.filter((c) => c.body.startsWith('<!-- tabsh-factory:blocked-provider -->'));
    expect(marked).toHaveLength(1);
    expect(marked[0].body).toContain('beta agent');
    expect(dump().issues['8'].labels).not.toContain('tabsh:factory:spec');
    expect((await factoryCards()).filter((c) => c.factory_issue === 8)).toHaveLength(0);
  } finally {
    (loop as ChildProcess | null)?.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
