// The factory's slice 5 (#430): the owner approves the spec on GitHub and only the plan starts.
// Seams as in factory-spec-stage.spec.ts: the stateful fake `gh`, the fake card agent,
// the loop as its own `tabsh factory` process in a clone of a local bare `acme/app`.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startDaemon } from './daemon.ts';
import { expect, setOnboarded, test } from './fixture.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const BIN = process.env.TABSH_BIN ?? path.resolve(here, '../../target/debug/tabsh');
const FAKE_GH = path.resolve(here, 'helpers/fake-gh.py');
const FAKE_AGENT = path.resolve(here, 'helpers/fake-factory-agent.py');
const L = (role: string) => `tabsh:factory:${role}`;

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
  return { bare, clone, home };
}

test('approving the spec on GitHub starts only the plan, on the spec branch, behind its own gate', async ({ page }) => {
  test.setTimeout(240_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-plan-')));
  const { bare, clone, home } = world(root);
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
  const labels = () => dump().issues['7'].labels;
  const markers = (kind: string) =>
    dump().issues['7'].comments.map((c) => c.body).filter((b) => b.startsWith(`<!-- tabsh-factory:${kind}`));
  const cards = async () => {
    const res = await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
    });
    return (await res.json()) as Array<Record<string, any>>;
  };
  const prHead = () => (JSON.parse(admin('dump')).prs as Record<string, { headRefOid: string }>);

  try {
    await setOnboarded(page, daemon, true);
    admin('add-issue', '7', 'A feature');
    execFileSync(BIN, ['factory', 'labels'], { cwd: clone, env: loopEnv() });
    loop = spawn(BIN, ['factory'], { cwd: clone, env: loopEnv(), stdio: 'ignore' });

    // Slice 1's flow: request → spec card → PR → the spec gate.
    admin('label', '7', L('request'), 'owner');
    await expect.poll(labels, { timeout: 120_000 }).toContain(L('awaiting-approval'));
    expect(markers('awaiting sha=')).toHaveLength(1);

    // F3.3: a non-writer's approval is removed, with one comment; nothing starts.
    admin('label', '7', L('approved'), 'reader');
    await expect.poll(labels, { timeout: 30_000 }).not.toContain(L('approved'));
    admin('label', '7', L('approved'), 'reader');
    await expect.poll(labels, { timeout: 30_000 }).not.toContain(L('approved'));
    expect(markers('untrusted-approval')).toHaveLength(1);
    expect(await cards()).toHaveLength(1);

    // F3.5: the PR changes after the marker: the owner's approval is refused and a new marker names the new head.
    const url = Object.keys(prHead())[0];
    admin('set-pr', url, 'headRefOid=moved-after-the-marker');
    admin('label', '7', L('approved'), 'owner');
    await expect.poll(() => markers('awaiting sha=').length, { timeout: 30_000 }).toBe(2);
    await expect.poll(labels, { timeout: 30_000 }).not.toContain(L('approved'));
    expect(labels()).toContain(L('awaiting-approval'));
    expect(markers('awaiting sha=')[1]).toContain('sha=moved-after-the-marker');
    expect(await cards()).toHaveLength(1);

    // F3.1 / F3a.1: the owner approves the head they saw: one plan card, cut from the spec's branch.
    admin('label', '7', L('approved'), 'owner');
    await expect.poll(labels, { timeout: 120_000 }).toContain(L('plan'));
    expect(labels()).not.toContain(L('spec'));
    const all = await cards();
    const plan = all.filter((c) => c.factory_stage === 'plan');
    expect(plan).toHaveLength(1);
    expect(all.filter((c) => !['spec', 'plan'].includes(c.factory_stage))).toHaveLength(0);
    expect(Object.keys(dump().issues)).toEqual(['7']);
    const planPrompt = () => readFileSync(path.join(prompts, '7-plan.txt'), 'utf8');
    await expect.poll(() => { try { return planPrompt(); } catch { return ''; } }, { timeout: 60_000 }).toContain(
      'The owner approved the spec.',
    );

    // The plan card pushed to the spec's branch, and its gate comes back with its own marker.
    await expect.poll(labels, { timeout: 120_000 }).toContain(L('awaiting-approval'));
    expect(markers('awaiting plan sha=')).toHaveLength(1);
    expect(git(bare, 'ls-tree', '-r', '--name-only', 'docs/issue-7-spec')).toContain('docs/superpowers/plans/');
    expect(labels()).not.toContain(L('building'));
    expect(Object.keys(dump().issues)).toEqual(['7']);

    // F3a.1: approving the spec never approved the plan: still no slice card or issue, two cards in all.
    expect(await cards()).toHaveLength(2);
  } finally {
    (loop as ChildProcess | null)?.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
