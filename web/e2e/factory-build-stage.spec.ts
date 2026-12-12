// The factory's slice 7 (#432): the owner approves the plan on GitHub, the track card writes the
// slices as sub-issues, up to 3 build cards start from origin/main, a PR moves its slice to in
// review, a merged PR closes it, and the Factory view fans the slices out with their counts.
// Seams as in factory-plan-stage.spec.ts: the stateful fake `gh`, the fake card agent (its track
// and build behaviour hold a build card until a `<slice>.go` file appears), and the loop as its
// own `tabsh factory` process in a clone of a local bare `acme/app`.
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

interface Issue {
  state: string;
  labels: string[];
  comments: { body: string }[];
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
  return { bare, clone, home };
}

test('approving the plan fans the slices out: three build cards at most, in review on a PR, closed on merge', async ({
  page,
}) => {
  test.setTimeout(420_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-build-')));
  const { bare, clone, home } = world(root);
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
    // Five slices: #11 waits on #8, and #12 is ready but a fourth build.
    FAKE_AGENT_SLICES: '8:First;9:Second;10:Third;11:Fourth:8;12:Fifth',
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
  const cards = async () => {
    const res = await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
    });
    return (await res.json()) as Array<Record<string, any>>;
  };
  const builds = async () => (await cards()).filter((c) => c.factory_stage === 'build');
  const buildIssues = async () => (await builds()).map((c) => c.factory_issue as number).sort((a, b) => a - b);
  const prOf = (slice: number) => Object.entries(dump().prs).find(([, p]) => p.headRefName === `feat/slice-${slice}`)?.[0];
  const release = (slice: number) => writeFileSync(path.join(hold, `${slice}.go`), '');

  try {
    await setOnboarded(page, daemon, true);
    admin('add-issue', '7', 'A feature');
    execFileSync(BIN, ['factory', 'labels'], { cwd: clone, env: loopEnv() });
    loop = spawn(BIN, ['factory'], { cwd: clone, env: loopEnv(), stdio: 'ignore' });

    // The earlier flow: request → spec gate → approve → plan → plan gate.
    admin('label', '7', L('request'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('awaiting-approval'));
    admin('label', '7', L('approved'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('plan'));
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('awaiting-approval'));
    expect(labels(7)).not.toContain(L('building'));

    // F3.2: the owner approves the plan: one track card, and the feature is building.
    admin('label', '7', L('approved'), 'owner');
    await expect.poll(() => labels(7), { timeout: 120_000 }).toContain(L('building'));
    expect(labels(7)).not.toContain(L('plan'));
    expect(labels(7)).not.toContain(L('approved'));
    await expect.poll(async () => (await cards()).filter((c) => c.factory_stage === 'track').length).toBe(1);

    // F4.1 / F4.4: five slices, #11 blocked by #8: three build cards, oldest first; #12 waits for a
    // slot as ready, and #11 for its blocker with no label.
    await expect.poll(buildIssues, { timeout: 120_000 }).toEqual([8, 9, 10]);
    await expect.poll(() => labels(12), { timeout: 30_000 }).toContain(L('ready'));
    expect(labels(10)).toContain(L('building'));
    expect(labels(8)).toContain(L('building'));
    expect(labels(11)).toEqual([]);
    // A few more polls: still three (the limit), still none for #11 (the blocker).
    await new Promise((r) => setTimeout(r, 4_000));
    expect(await buildIssues()).toEqual([8, 9, 10]);
    expect(labels(11)).toEqual([]);
    expect(Object.keys(dump().issues).sort()).toEqual(['10', '11', '12', '7', '8', '9']);

    // F4.2: #8's build card opens its PR: its slice is in review. Its card is cut from origin/main,
    // so its branch carries no plan from the spec branch.
    release(8);
    await expect.poll(() => labels(8), { timeout: 120_000 }).toContain(L('in-review'));
    expect(labels(8)).not.toContain(L('building'));
    expect(git(bare, 'ls-tree', '-r', '--name-only', 'feat/slice-8').split('\n')).toEqual(['README.md', 'slice-8.txt']);
    // Its card is done, so its slot frees: #12 is built, #11 still waits on #8.
    await expect.poll(buildIssues, { timeout: 120_000 }).toEqual([8, 9, 10, 12]);
    expect(labels(11)).toEqual([]);

    // F6.2 / F6.5: the lane fans the slices out with each state, and counts them.
    await openApp(page, daemon);
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    const lane = page.locator('#factory .factory-lane[data-issue="7"]');
    await expect(lane.locator('.factory-slice')).toHaveCount(5, { timeout: 30_000 });
    const states = async () =>
      Object.fromEntries(
        await lane
          .locator('.factory-slice')
          .evaluateAll((els) => els.map((e) => [e.getAttribute('data-issue'), e.getAttribute('data-state')])),
      );
    // The page reads the snapshot every 5 s: give it time.
    await expect
      .poll(states, { timeout: 30_000 })
      .toEqual({ '8': 'in_review', '9': 'building', '10': 'building', '11': 'waiting', '12': 'building' });
    const counts = async () =>
      lane.locator('.factory-counts li').evaluateAll((els) => els.map((e) => e.textContent?.replace(/\s+/g, ' ').trim()));
    await expect
      .poll(counts, { timeout: 30_000 })
      .toEqual(['0 merged', '1 in review', '3 building', '0 ready', '1 waiting', '0 blocked']);
    await expect(lane.locator('.factory-build-stage')).toHaveText('build', { timeout: 30_000 });
    const pr8 = prOf(8) as string;
    await expect(lane.locator('.factory-slice[data-issue="8"] a')).toHaveAttribute('href', pr8, { timeout: 30_000 });

    // S3 / F4.4: #8's PR merges: its slice closes, and #11 is unblocked: ready, with the slots taken.
    admin('set-pr', pr8, 'state=MERGED');
    await expect.poll(() => dump().issues['8'].state, { timeout: 60_000 }).toBe('closed');
    await expect.poll(() => labels(11), { timeout: 60_000 }).toContain(L('ready'));
    expect(await buildIssues()).toEqual([8, 9, 10, 12]);
    await expect
      .poll(counts, { timeout: 30_000 })
      .toEqual(['1 merged', '0 in review', '3 building', '1 ready', '0 waiting', '0 blocked']);

    // #9's card is done: its slot goes to #11.
    release(9);
    await expect.poll(buildIssues, { timeout: 120_000 }).toEqual([8, 9, 10, 11, 12]);
    await expect.poll(() => labels(9), { timeout: 120_000 }).toContain(L('in-review'));

    // Every open slice in review: the stage reads in review.
    for (const n of [10, 11, 12]) release(n);
    for (const n of [10, 11, 12]) await expect.poll(() => labels(n), { timeout: 120_000 }).toContain(L('in-review'));
    await expect(lane.locator('.factory-build-stage')).toHaveText('in review', { timeout: 30_000 });
    expect(labels(7)).toContain(L('building'));
    expect(labels(7)).not.toContain(L('verifying'));
    expect(dump().issues['7'].state).toBe('open');
  } finally {
    (loop as ChildProcess | null)?.kill('SIGKILL');
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
