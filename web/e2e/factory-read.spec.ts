// The factory's fourth slice (#429): Read the spec at its gate, in the card's file pane.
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

test('Read opens the gate document beside its card, and says when it is not readable here or has changed', async ({ page }) => {
  test.setTimeout(180_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-read-')));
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
  const dump = () => JSON.parse(admin('dump')) as Dump & { prs: Record<string, { headRefOid: string }> };
  const auth = { Authorization: `Bearer ${daemon.token}` };

  try {
    await setOnboarded(page, daemon, true);
    admin('add-issue', '7', TITLE);
    execFileSync(BIN, ['factory', 'labels'], { cwd: clone, env: loopEnv() });
    loop = spawn(BIN, ['factory'], { cwd: clone, env: loopEnv(), stdio: ['ignore', 'pipe', 'pipe'] });
    loop.stdout?.resume();
    loop.stderr?.resume();
    admin('label', '7', 'tabsh:factory:request', 'owner');
    await expect.poll(() => dump().issues['7'].labels, { timeout: 90_000 }).toContain('tabsh:factory:awaiting-approval');
    const prUrl = Object.keys(dump().prs)[0];
    const cards = async () =>
      (await (await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, { headers: auth })).json()) as Array<{
        id: string;
        worktree_path: string;
      }>;
    const worktree = (await cards())[0].worktree_path;

    await openApp(page, daemon);
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    await expect(lane(page)).toHaveAttribute('data-stage', 'spec_gate');

    // F7.1, F7.4: Read, and the PR link, sit on the gate row; neither writes to GitHub.
    const writes = () => JSON.stringify((JSON.parse(admin('calls')) as string[][]).filter((c) => ['edit', 'comment', 'create'].some((w) => c.includes(w))));
    const before = writes();
    const read = lane(page).getByRole('button', { name: 'Read spec' });
    await expect(read).toBeEnabled({ timeout: 30_000 });
    await expect(lane(page).getByRole('link', { name: /#\d+/ })).toHaveAttribute('href', prUrl);

    // F7.1: Read opens the card with the document as a File tab, rendered by the file pane's Markdown view.
    await read.click();
    await expect(page.locator('#frame')).toBeVisible();
    const preview = page.locator('#files .pane-frame');
    await expect(preview).toHaveAttribute('sandbox', 'allow-same-origin');
    await expect(page.frameLocator('#files .pane-frame').locator('body')).toContainText('Spec for #7');
    expect(writes()).toBe(before);
    await page.locator('#drawer-close').click();
    await expect(page.locator('#frame')).toBeHidden();

    // F7.5: a new head on the PR (the worktree moves with it): the row warns, until Read is clicked again.
    writeFileSync(path.join(worktree, 'docs/superpowers/specs/2026-01-01-issue-7-design.md'), '# Spec for #7\n\nRevised.\n');
    git(worktree, 'commit', '-qam', 'revise');
    const newHead = git(worktree, 'rev-parse', 'HEAD');
    admin('set-pr', prUrl, `headRefOid=${newHead}`);
    const changed = lane(page).getByText('changed since the gate opened: re-read before approving');
    await expect(changed).toBeVisible({ timeout: 30_000 });
    await lane(page).getByRole('button', { name: 'Read spec' }).click();
    await expect(page.frameLocator('#files .pane-frame').locator('body')).toContainText('Revised.');
    await page.locator('#drawer-close').click();
    await expect(changed).toBeHidden();

    // F7.6: a worktree that is not at the PR head: no Read, the PR link instead.
    admin('set-pr', prUrl, 'headRefOid=0000000000000000000000000000000000000000');
    await expect(lane(page).getByText('worktree is behind the PR')).toBeVisible({ timeout: 30_000 });
    await expect(lane(page).getByRole('button', { name: 'Read spec' })).toHaveCount(0);
    await expect(lane(page).getByRole('link', { name: /#\d+/ })).toHaveAttribute('href', prUrl);

    // F7.3: the worktree is gone: Read is disabled, the PR link stays.
    admin('set-pr', prUrl, `headRefOid=${newHead}`);
    execFileSync('git', ['worktree', 'remove', '--force', worktree], { cwd: clone });
    await expect(lane(page).getByText('document not on this machine')).toBeVisible({ timeout: 30_000 });
    await expect(lane(page).getByRole('button', { name: 'Read spec' })).toBeDisabled();
    await expect(lane(page).getByRole('link', { name: /#\d+/ })).toHaveAttribute('href', prUrl);

    // F7.2: a PR with two documents offers no Read, only the link.
    admin('set-pr', prUrl, 'files=docs/specs/a.md,docs/specs/b.md');
    await expect(lane(page).getByRole('button', { name: 'Read spec' })).toHaveCount(0, { timeout: 30_000 });
    await expect(lane(page).getByText('document not on this machine')).toHaveCount(0);
    await expect(lane(page).getByRole('link', { name: /#\d+/ })).toHaveAttribute('href', prUrl);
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
