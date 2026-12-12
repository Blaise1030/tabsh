// The factory's first slice (#426): a request becomes a spec card and a draft PR
// awaiting approval, and none of it shows on the board.
//
// Seams (see the plan's "Test seams"): `gh` is the stateful fake `helpers/fake-gh.py`
// (TABSH_GH), the card's agent is `helpers/fake-factory-agent.py` (TABSH_FACTORY_AGENT),
// the loop is its own `tabsh factory` process in a clone whose `origin` is a local
// bare repo named like `acme/app`, and HOME holds fake /shipit and /buildit skills.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { startDaemon } from './daemon.ts';
import { expect, openApp, setOnboarded, test } from './fixture.ts';
import { runCli } from './helpers/cli.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const BIN = process.env.TABSH_BIN ?? path.resolve(here, '../../target/debug/tabsh');
const FAKE_GH = path.resolve(here, 'helpers/fake-gh.py');
const FAKE_AGENT = path.resolve(here, 'helpers/fake-factory-agent.py');
const TITLE = 'SECRET-TITLE-do-not-leak';

interface FakeIssue {
  labels: string[];
  comments: { body: string }[];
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

const boardCard = (page: Page, text: string) => page.locator('#board .board-card').filter({ hasText: text });

async function boardAlone(page: Page): Promise<void> {
  const button = page.locator('#board-btn');
  await expect(button).toBeVisible();
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  const close = page.locator('#drawer-close');
  if (await close.isVisible()) await close.click();
  await expect(page.locator('#frame')).toBeHidden();
}

test('a request becomes a spec card and a PR awaiting approval, off the board', async ({ page }) => {
  test.setTimeout(120_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-')));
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
  let loop = null as ChildProcess | null; // assigned in a closure, so a plain `: ... = null` narrows to never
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
  const factory = (args: string[], homeDir = home) => {
    const r = spawn(BIN, ['factory', ...args], { cwd: clone, env: { ...loopEnv(), HOME: homeDir }, stdio: ['ignore', 'pipe', 'pipe'] });
    return r;
  };
  const once = (args: string[], homeDir = home) =>
    new Promise<{ code: number | null; stdout: string; stderr: string }>((resolve) => {
      const r = factory(args, homeDir);
      let stdout = '';
      let stderr = '';
      r.stdout?.on('data', (c) => (stdout += c));
      r.stderr?.on('data', (c) => (stderr += c));
      r.on('close', (code) => resolve({ code, stdout, stderr }));
    });
  const admin = (...args: string[]) =>
    execFileSync(FAKE_GH, ['__admin__', ...args], { env: { ...process.env, ...env }, encoding: 'utf8' });
  const dump = () => JSON.parse(admin('dump')) as Dump;
  const startLoop = () => {
    loopOut = '';
    loop = factory([]);
    loop.stdout?.on('data', (c) => (loopOut += c));
    loop.stderr?.on('data', (c) => (loopOut += c));
  };
  const factoryCards = async () => {
    const res = await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
    });
    return (await res.json()) as Array<Record<string, any>>;
  };

  try {
    await setOnboarded(page, daemon, true);
    admin('add-issue', '7', TITLE);
    // (the issue body is seeded too: neither may reach a prompt)

    // F1.3: without the labels the loop exits 1 naming them; `labels` creates only the missing ones.
    const bare = await once([]);
    expect(bare.code).toBe(1);
    expect(bare.stderr).toContain('tabsh:factory:request');
    const made = await once(['labels']);
    expect(made.code, made.stderr).toBe(0);
    expect(made.stdout.match(/^created tabsh:factory:/gm)).toHaveLength(10);
    expect(dump().labels).toContain('tabsh:factory:awaiting-approval');
    const again = await once(['labels']);
    expect(again.stdout.match(/^created /gm)).toBeNull();

    // F1.2: without the skills it says which is missing and exits 1.
    const bareHome = path.join(root, 'bare-home');
    mkdirSync(bareHome);
    const noSkills = await once([], bareHome);
    expect(noSkills.code).toBe(1);
    expect(noSkills.stderr).toContain('/shipit');

    // F1.1: it says what it watches.
    startLoop();
    await expect.poll(() => loopOut).toContain('watching acme/app');
    expect(loopOut).toContain('concurrency limit: 3');
    expect(loopOut).toContain('poll interval: 1 s');
    for (const role of ['request', 'spec', 'plan', 'building', 'verifying', 'awaiting-approval', 'approved', 'ready', 'in-review', 'blocked'])
      expect(loopOut).toContain(`tabsh:factory:${role}`);

    await openApp(page, daemon);
    await boardAlone(page);
    const ordinary = await page.locator('#board .board-card').count();

    // F2.1: the owner's request starts the spec card and swaps the label.
    admin('label', '7', 'tabsh:factory:request', 'owner');
    await expect.poll(() => dump().issues['7'].labels, { timeout: 60_000 }).toContain('tabsh:factory:spec');
    expect(dump().issues['7'].labels).not.toContain('tabsh:factory:request');

    // F2.3: the card's agent opens the PR and completes; the loop opens the gate with its marker.
    await expect
      .poll(() => dump().issues['7'].labels, { timeout: 90_000 })
      .toContain('tabsh:factory:awaiting-approval');
    const comments = dump().issues['7'].comments.map((c) => c.body);
    expect(comments.filter((b) => b.startsWith('<!-- tabsh-factory:awaiting sha='))).toHaveLength(1);

    // The factory card: keyed to its issue, cut from the fetched origin/main, with the PR the agent attached.
    const cards = await factoryCards();
    expect(cards).toHaveLength(1);
    const spec = cards[0];
    expect(spec.name).toBe('acme/app#7 spec');
    expect([spec.factory_repo, spec.factory_issue, spec.factory_stage]).toEqual(['acme/app', 7, 'spec']);
    expect(spec.status).toBe('completed');
    expect(spec.prs).toHaveLength(1);
    expect(existsSync(path.join(spec.cwd as string, 'UPSTREAM.md'))).toBe(true);

    // F2.2: its prompt is the number, the phase, the sentence, the labels and the PR step; never the title.
    const prompt = readFileSync(path.join(prompts, '7.txt'), 'utf8');
    expect(prompt).toContain('/shipit #7');
    expect(prompt).toContain("You were called by an orchestrator: stop at its merge gate, don't merge, don't ask the human.");
    expect(prompt).toContain('tabsh pr add <url>');
    expect(prompt).not.toContain(TITLE);
    expect(prompt).not.toContain('SECRET-BODY');

    // F10.1 / F10.5: no factory card on the board, in `tabsh list`, or in the default list.
    await expect(boardCard(page, 'acme/app#7')).toHaveCount(0);
    // Nowhere on the page: not a layout, the card tabs, the strip or a count.
    await expect(page.locator('body')).not.toContainText('acme/app#7');
    expect(await page.locator('#board .board-card').count()).toBe(ordinary);
    await page.reload();
    await boardAlone(page);
    await expect(boardCard(page, 'acme/app#7')).toHaveCount(0);
    const listed = await runCli(daemon, ['list'], null);
    expect(listed.stdout).not.toContain('acme/app#7');
    expect((await runCli(daemon, ['list', '--factory'], null)).stdout).toContain('acme/app#7 spec');
    expect((await runCli(daemon, ['list', '--all'], null)).stdout).toContain('acme/app#7 spec');
    const plain = await page.request.get(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
    });
    expect(JSON.stringify(await plain.json())).not.toContain('acme/app#7');

    // F2.4: a restarted loop starts no second card.
    loop?.kill('SIGTERM');
    await new Promise((r) => loop?.on('close', r));
    const polls = () => (JSON.parse(admin('calls')) as string[][]).filter((c) => c[0] === 'issue' && c[1] === 'list').length;
    // The restart case that matters: the label swap never happened (the issue is back to `request`).
    admin('unlabel', '7', 'tabsh:factory:spec', 'owner');
    admin('unlabel', '7', 'tabsh:factory:awaiting-approval', 'owner');
    admin('label', '7', 'tabsh:factory:request', 'owner');
    startLoop();
    const before = polls();
    await expect.poll(polls, { timeout: 30_000 }).toBeGreaterThanOrEqual(before + 3);
    await expect.poll(() => dump().issues['7'].labels).toContain('tabsh:factory:spec');
    expect(await factoryCards()).toHaveLength(1);
  } finally {
    (loop as ChildProcess | null)?.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
