// The factory's slice 8 (#433): once the last slice merges, one verify card runs the checks on a
// freshly fetched main and reports; a failing report opens a regression slice and sends the feature
// back to building; a green round opens the verify gate, the owner approves it from the view, and
// only then the loop closes the feature. Seams as in factory-build-stage.spec.ts: the stateful fake
// `gh`, the fake card agent (its verify behaviour reads FAKE_AGENT_VERIFY_FILE) and the loop as its
// own `tabsh factory` process in a clone of a local bare `acme/app`.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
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
const TITLE = 'TITLE-SECRET feature';

interface Issue {
  state: string;
  labels: string[];
  body: string;
  comments: { id: number; body: string; html_url: string }[];
}
interface Dump {
  issues: Record<string, Issue>;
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
  return { bare, seed, clone, home };
}

test('the last merge starts one verify card on fresh main; a failure goes back to building; a green report closes the feature only once approved', async ({
  page,
}) => {
  test.setTimeout(480_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-verify-')));
  const { bare, seed, clone, home } = world(root);
  const state = path.join(root, 'gh-state.json');
  const prompts = path.join(root, 'prompts');
  mkdirSync(prompts);
  const verdict = path.join(root, 'verdict');
  writeFileSync(verdict, 'fail:20');
  const env = {
    FAKE_GH_STATE: state,
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '1',
    FAKE_AGENT_PROMPT_DIR: prompts,
    FAKE_AGENT_VERIFY_FILE: verdict,
    FAKE_AGENT_SLICES: '8:First;9:Second',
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
  const labels = (n: number) => dump().issues[String(n)]?.labels ?? [];
  const auth = { Authorization: `Bearer ${daemon.token}` };
  const cards = async () => {
    const res = await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, { headers: auth });
    return (await res.json()) as Array<Record<string, any>>;
  };
  const verifies = async () => (await cards()).filter((c) => c.factory_stage === 'verify');
  const prOf = (slice: number) => Object.entries(dump().prs).find(([, p]) => p.headRefName === `feat/slice-${slice}`)?.[0];
  const merge = (slice: number) => admin('set-pr', prOf(slice) as string, 'state=MERGED');
  const reports = () => dump().issues['7'].comments.filter((c) => c.body.includes('tabsh-factory:verify-report'));
  // The calls that add `approved` (the loop's own edits only ever remove it).
  const approveCalls = () =>
    (JSON.parse(admin('calls')) as string[][]).filter((c) =>
      c.some((a, i) => a === '--add-label' && c[i + 1] === L('approved')),
    );
  const lane = page.locator('#factory .factory-lane[data-issue="7"]');

  try {
    await setOnboarded(page, daemon, true);
    admin('add-issue', '7', TITLE);
    execFileSync(BIN, ['factory', 'labels'], { cwd: clone, env: loopEnv() });
    loop = spawn(BIN, ['factory'], { cwd: clone, env: loopEnv(), stdio: 'ignore' });

    // The earlier flow: request → spec gate → approve → plan gate → approve → two slices in review.
    admin('label', '7', L('request'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('awaiting-approval'));
    admin('label', '7', L('approved'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('plan'));
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('awaiting-approval'));
    admin('label', '7', L('approved'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('building'));
    for (const n of [8, 9]) await expect.poll(() => labels(n), { timeout: 120_000 }).toContain(L('in-review'));

    // F4.3: one slice merged is not every slice: still building, no verify card.
    merge(8);
    await expect.poll(() => dump().issues['8'].state, { timeout: 60_000 }).toBe('closed');
    await new Promise((r) => setTimeout(r, 3_000));
    expect(labels(7)).toContain(L('building'));
    expect(await verifies()).toHaveLength(0);

    // Main moves on GitHub (the merge) while the clone's origin/main stays behind.
    writeFileSync(path.join(seed, 'merged.txt'), 'slices merged\n');
    git(seed, 'add', '.');
    git(seed, 'commit', '-qm', 'merge the slices');
    git(seed, 'push', '-q', 'origin', 'main');
    const mainHead = git(bare, 'rev-parse', 'main');

    // F4.3 / F4a.1: the last slice merges: the issue is verifying, not closed, with one verify card cut
    // from a freshly fetched origin/main, its prompt naming the issue and the checks, never its text.
    merge(9);
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('verifying'));
    expect(labels(7)).not.toContain(L('building'));
    expect(dump().issues['7'].state).toBe('open');
    await expect.poll(async () => (await verifies()).length, { timeout: 60_000 }).toBe(1);
    const [first] = await verifies();
    expect(git(first.worktree_path, 'rev-parse', 'HEAD')).toBe(mainHead);
    await expect.poll(() => reports().length, { timeout: 60_000 }).toBe(1);
    const prompt1 = readFileSync(path.join(prompts, '7-verify-1.txt'), 'utf8');
    expect(prompt1).toContain('#7');
    expect(prompt1).toContain('docs/conventions/ai-sdlc.md');
    expect(prompt1).toContain('end-to-end');
    expect(prompt1).not.toContain('TITLE-SECRET');
    expect(prompt1).not.toContain('SECRET-BODY');

    // F4a.2 / R13: the failing report opened a ready regression slice, and the feature is building again.
    expect(labels(20)).toContain(L('ready'));
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('building'));
    expect(labels(7)).not.toContain(L('verifying'));
    expect(labels(7)).not.toContain(L('awaiting-approval'));
    await expect.poll(() => labels(20), { timeout: 120_000 }).toContain(L('in-review'));

    // Still the one round-1 card: the failing report started no second one.
    expect(await verifies()).toHaveLength(1);

    // The regression slice merges: round 2 starts, and this time it is green.
    writeFileSync(verdict, 'pass');
    merge(20);
    await expect.poll(async () => (await verifies()).length, { timeout: 120_000 }).toBe(2);
    await expect.poll(() => reports().length, { timeout: 60_000 }).toBe(2);
    expect(readFileSync(path.join(prompts, '7-verify-2.txt'), 'utf8')).toContain('round=2');

    // F4a.3 / F6.6: the report opens the verify gate, and the lane shows the verify node and the ◆ verify stop.
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('awaiting-approval'));
    expect(dump().issues['7'].state).toBe('open');
    await openApp(page, daemon);
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    await expect(lane).toHaveAttribute('data-stage', 'verify_gate', { timeout: 30_000 });
    const label = '.factory-node-label';
    await expect(lane.locator(`.factory-node ${label}`)).toContainText(['verify', 'verify gate']);
    await expect(lane.locator(`.factory-node[data-gate][data-state="current"] ${label}`)).toHaveText('verify gate');
    // Read report is GitHub's rendered comment, not a file.
    const report = reports()[1];
    await expect(lane.getByRole('link', { name: 'Read report' })).toHaveAttribute('href', report.html_url);

    // F4a.4 / F8.1: Approve from the view adds the one label; then the loop closes the issue.
    expect(approveCalls()).toHaveLength(0);
    const asked: string[] = [];
    page.once('dialog', (d) => {
      asked.push(d.message());
      void d.accept();
    });
    await lane.getByRole('button', { name: 'Approve report' }).click();
    expect(asked).toEqual(['Approve the verify report for #7?']);
    await expect.poll(approveCalls).toHaveLength(1);
    expect(approveCalls()[0]).toEqual(['issue', 'edit', '7', '-R', 'acme/app', '--add-label', L('approved')]);
    await expect.poll(() => dump().issues['7'].state, { timeout: 120_000 }).toBe('closed');
    expect(labels(7)).not.toContain(L('approved'));
    expect(labels(7)).not.toContain(L('awaiting-approval'));
    // F4a.5: deploying stays outside: nothing merged, reviewed, edited or closed a pull request.
    const prWrites = (JSON.parse(admin('calls')) as string[][]).filter(
      (c) => c[0] === 'pr' && ['merge', 'edit', 'review', 'close', 'ready'].includes(c[1]),
    );
    expect(prWrites).toEqual([]);
  } finally {
    (loop as ChildProcess | null)?.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
