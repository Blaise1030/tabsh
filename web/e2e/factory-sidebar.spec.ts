// The factory's slice 11 (#470): the Factory view's sidebar and New request.
// Two clones, `acme/api` and `acme/web`, each with its own stateful fake `gh` (TABSH_GH,
// FAKE_GH_STATE, FAKE_GH_REPO) and its own `tabsh factory` loop, one daemon. The daemon's own
// `gh` (New request) shares acme/web's fake, so a request filed there is one its loop sees.
// Seams as in factory-multi-repo.spec.ts.
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { startDaemon } from './daemon.ts';
import { expect, openApp, setOnboarded, test } from './fixture.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const BIN = process.env.TABSH_BIN ?? path.resolve(here, '../../target/debug/tabsh');
const FAKE_GH = path.resolve(here, 'helpers/fake-gh.py');
const FAKE_AGENT = path.resolve(here, 'helpers/fake-factory-agent.py');
const L = (role: string) => `tabsh:factory:${role}`;
const TITLE = 'Sidebar secret title';
const BODY = 'Sidebar secret body\n-R evil/repo --web';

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

const borders = (page: Page, sel: string) =>
  page
    .locator(sel)
    .first()
    .evaluate((el) => {
      const c = getComputedStyle(el);
      return [c.borderTopWidth, c.borderRightWidth, c.borderBottomWidth, c.borderLeftWidth];
    });

test('the sidebar lists the factories, focuses one, files a New request the loop then starts, and folds on a narrow window', async ({
  page,
}, info) => {
  test.setTimeout(300_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-sidebar-')));
  const prompts = path.join(root, 'prompts');
  mkdirSync(prompts);
  const repos = ['acme/api', 'acme/web'] as const;
  const worlds = Object.fromEntries(repos.map((r) => [r, world(path.join(root, r.replace('/', '-')), r)]));
  const base = {
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '1',
    FAKE_AGENT_PROMPT_DIR: prompts,
  };
  // The daemon's `gh` is acme/web's fake.
  const daemon = await startDaemon({
    env: { ...base, FAKE_GH_STATE: worlds['acme/web'].state, FAKE_GH_REPO: 'acme/web' },
  });
  const auth = { Authorization: `Bearer ${daemon.token}` };
  const envOf = (repo: string) => {
    const w = worlds[repo];
    const e: Record<string, string | undefined> = {
      ...process.env,
      ...base,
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
  const dump = (repo: string) =>
    JSON.parse(admin(repo, 'dump')) as { issues: Record<string, { title: string; body: string; labels: string[] }> };
  const creates = (repo: string) =>
    (JSON.parse(admin(repo, 'calls')) as string[][]).filter((c) => c[0] === 'issue' && c[1] === 'create');
  const loops: ChildProcess[] = [];
  const startLoop = (repo: string) => {
    const l = spawn(BIN, ['factory'], { cwd: worlds[repo].clone, env: envOf(repo), stdio: ['ignore', 'pipe', 'pipe'] });
    l.stdout?.resume();
    l.stderr?.resume();
    loops.push(l);
  };
  const request = (headers: Record<string, string>, data: object) =>
    page.request.post(`${daemon.baseUrl}/api/factory/request`, {
      headers: { ...headers, 'Content-Type': 'application/json' },
      data,
    });
  const sidebar = page.locator('#factory-sidebar');
  const rows = page.locator('#factory-list .factory-row');
  const row = (repo: string) => page.locator(`#factory-list .factory-row[data-repo="${repo}"]`);
  const newRequest = page.locator('#factory-new-request');
  // The sidebar's look, for review: saved beside the test's results, never committed.
  const shot = async (name: string) => {
    const file = info.outputPath(`${name}.png`);
    await page.screenshot({ path: file, animations: 'disabled' });
    await info.attach(name, { path: file, contentType: 'image/png' });
  };

  try {
    await setOnboarded(page, daemon, true);
    await page.setViewportSize({ width: 1280, height: 800 });
    await openApp(page, daemon);
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    await expect(page.locator('#factory')).toBeVisible();
    await expect(page.locator('#palette-input')).toBeHidden();

    // F13.4 (autostart F4.4): no loop runs and no repo is added: the list says to add one, and New
    // request is disabled, saying why.
    await expect(page.locator('#factory-list .factory-list-empty')).toHaveText('No factory yet. Add a repo to start one.');
    await expect(rows).toHaveCount(0);
    await expect(newRequest).toBeDisabled();
    await expect(page.locator('#factory-new-request-why')).toHaveText('New request needs a running factory.');
    await shot('sidebar-empty');

    // Two factories: acme/web's #7 reaches its spec gate (waits on you); acme/api's #7 is blocked.
    for (const r of repos) execFileSync(BIN, ['factory', 'labels'], { cwd: worlds[r].clone, env: envOf(r) });
    admin('acme/web', 'add-issue', '7', 'Web feature');
    admin('acme/web', 'label', '7', L('request'), 'owner');
    admin('acme/api', 'add-issue', '7', 'Api feature');
    admin('acme/api', 'label', '7', L('request'), 'owner');
    admin('acme/api', 'label', '7', L('blocked'));
    for (const r of repos) startLoop(r);
    await expect
      .poll(() => dump('acme/web').issues['7'].labels, { timeout: 90_000 })
      .toContain(L('awaiting-approval'));

    // F13.1: one row per factory, by name, each with its last poll and what waits on you.
    await expect(rows).toHaveCount(2, { timeout: 30_000 });
    await expect(rows.locator('.factory-row-repo')).toHaveText(['acme/api', 'acme/web']);
    await expect(row('acme/web').locator('.factory-row-waiting')).toHaveText(/^1\s*waiting on you$/, { timeout: 30_000 });
    await expect(row('acme/api').locator('.factory-row-waiting')).toHaveText(/^0\s*waiting on you$/);
    for (const r of repos) await expect(row(r).locator('.factory-row-polled')).toHaveText(/^last polled \d/);
    await expect(row('acme/web').locator('[data-status="needs_input"]')).toHaveCount(1);
    await expect(newRequest).toBeEnabled();
    await expect(page.locator('#factory-new-request-why')).toHaveCount(0);
    // Top to bottom: New request, Factories, Needs you first; on the canvas, left of the lanes.
    const [nb, lb, rb] = await Promise.all(
      [newRequest, page.locator('#factory-list'), page.locator('#factory-rail')].map((l) => l.boundingBox()),
    );
    expect(nb!.y).toBeLessThan(lb!.y);
    expect(lb!.y).toBeLessThan(rb!.y);
    await expect(page.locator('#factory-canvas #factory-sidebar')).toHaveCount(1);
    expect((await sidebar.boundingBox())!.x).toBeLessThan((await page.locator('#factory-lanes').boundingBox())!.x);
    // The board's look: no borders between regions, a hover tone on a row.
    for (const sel of ['#factory-sidebar', '#factory-list', '#factory-rail', '#factory-list .factory-row']) {
      expect(await borders(page, sel), sel).toEqual(['0px', '0px', '0px', '0px']);
    }
    const tone = () => row('acme/api').evaluate((el) => getComputedStyle(el).backgroundColor);
    const rest = await tone();
    await row('acme/api').hover();
    await expect.poll(tone).not.toBe(rest);
    await shot('sidebar-factories');
    // Keyboard focus on a row outlives the page's 5 s refresh of the snapshots.
    await row('acme/api').focus();
    await page.waitForTimeout(6_000);
    await expect(row('acme/api')).toBeFocused();

    const manualIds = async () =>
      ((await (await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers: auth })).json()) as { id: string }[])
        .map((c) => c.id)
        .sort();
    const manualBefore = await manualIds();
    // F13.2 + F13.3: a row focuses its factory: only its group, only its items; again shows all.
    const groups = page.locator('#factory .factory-repo');
    const railRepos = page.locator('#factory-rail .factory-rail-row .factory-rail-repo');
    await expect(groups).toHaveCount(2);
    await expect(railRepos).toHaveText(['acme/web', 'acme/api']);
    await row('acme/web').click();
    await expect(row('acme/web')).toHaveAttribute('aria-pressed', 'true');
    await expect(row('acme/api')).toHaveAttribute('aria-pressed', 'false');
    await expect(groups).toHaveCount(1);
    await expect(groups).toHaveAttribute('data-repo', 'acme/web');
    await expect(railRepos).toHaveText(['acme/web']);
    await expect(page.locator('#factory-repo-filter [aria-pressed="true"]')).toHaveText('acme/web');
    await row('acme/web').click();
    await expect(row('acme/web')).toHaveAttribute('aria-pressed', 'false');
    await expect(groups).toHaveCount(2);
    await expect(railRepos).toHaveText(['acme/web', 'acme/api']);
    // An item brings its lane into view: scrolled away first, the canvas comes back to it.
    const apiFeature = page.locator('#factory .factory-repo[data-repo="acme/api"] .factory-lane[data-issue="7"] .factory-feature');
    await page.locator('#factory-canvas').evaluate((el) => el.scrollTo(el.scrollWidth, el.scrollHeight));
    await expect(apiFeature).not.toBeInViewport();
    await page.locator('#factory-rail .factory-rail-row[data-repo="acme/api"]').click();
    await expect(apiFeature).toBeInViewport({ ratio: 0.9 });
    // Not under the sidebar floating on the canvas.
    expect((await apiFeature.boundingBox())!.x).toBeGreaterThanOrEqual((await sidebar.boundingBox())!.x + (await sidebar.boundingBox())!.width);

    // F12.1: with none focused, New request starts on the first factory by name.
    const dialog = page.locator('#factory-request');
    const repoChoice = page.locator('#factory-request-repo');
    await newRequest.click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'New request' })).toBeVisible();
    await expect(repoChoice).toHaveText('acme/api');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    // F12.1: on the focused factory; the choice lists every factory; Create waits for both fields.
    await row('acme/web').click();
    await newRequest.click();
    await expect(dialog).toBeVisible();
    await expect(repoChoice).toHaveText('acme/web');
    await repoChoice.click();
    await expect(page.getByRole('option')).toHaveText(['acme/api', 'acme/web']);
    await page.getByRole('option', { name: 'acme/api' }).click();
    await expect(repoChoice).toHaveText('acme/api');
    const create = page.locator('#factory-request-create');
    await expect(create).toBeDisabled();
    await page.locator('#factory-request-title').fill(TITLE);
    await expect(create).toBeDisabled();
    await page.locator('#factory-request-body').fill(BODY);
    await expect(create).toBeEnabled();
    await shot('sidebar-new-request');

    // F12.2: the picked repo goes to gh; a gh failure is shown in gh's own words, and the form keeps its text.
    admin('acme/web', 'fail-create', '1');
    await create.click();
    await expect(dialog.locator('.factory-request-failure')).toHaveText('HTTP 403: Resource not accessible by integration');
    await expect(page.locator('#factory-request-title')).toHaveValue(TITLE);
    await expect(page.locator('#factory-request-body')).toHaveValue(BODY);
    await repoChoice.click();
    await page.getByRole('option', { name: 'acme/web' }).click();
    await expect(repoChoice).toHaveText('acme/web');

    // F12.2: Create files one issue with one fixed argv; the dialog closes and the sidebar names it.
    const before = Object.keys(dump('acme/web').issues);
    await create.click();
    await expect(dialog).toBeHidden();
    const note = page.locator('#factory-sidebar .factory-request-done');
    await expect(note).toHaveText(/^Requested #(\d+) in acme\/web: the factory starts it on its next poll$/);
    const n = (await note.textContent())!.match(/#(\d+)/)![1];
    expect(before).not.toContain(n);
    const argv = (repo: string) => ['issue', 'create', '-R', repo, `--title=${TITLE}`, `--body=${BODY}`, '--label', L('request')];
    // The daemon's gh is acme/web's fake, so both calls land in its log.
    expect(creates('acme/web')).toEqual([argv('acme/api'), argv('acme/web')]);
    expect(creates('acme/api')).toEqual([]);
    expect(dump('acme/web').issues[n].body).toBe(BODY);
    // Opening New request again starts without the last note.
    await newRequest.click();
    await expect(dialog).toBeVisible();
    await expect(note).toHaveText('');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();

    // F12.5: the loop takes it by R2; its spec card's prompt holds neither the title nor the body.
    await expect.poll(() => dump('acme/web').issues[n].labels, { timeout: 90_000 }).toContain(L('spec'));
    const promptFile = path.join(prompts, `${n}.txt`);
    await expect.poll(() => existsSync(promptFile), { timeout: 60_000 }).toBe(true);
    const prompt = readFileSync(promptFile, 'utf8');
    expect(prompt).toContain(`#${n}`);
    for (const secret of ['Sidebar secret', 'evil/repo']) expect(prompt).not.toContain(secret);
    // The same prompt as #7's, an issue labelled on GitHub, but for its number.
    expect(prompt.replaceAll(`#${n}`, '#7')).toBe(readFileSync(path.join(prompts, '7.txt'), 'utf8'));
    await expect(page.locator(`#factory .factory-lane[data-repo="acme/web"][data-issue="${n}"]`)).toBeVisible({
      timeout: 30_000,
    });

    // F13.6: nothing reached the manual board.
    expect(await manualIds()).toEqual(manualBefore);

    // F12.3, F12.4: refused before gh runs: no Origin, a repo no factory polls, an over-long title.
    const ok = { ...auth, Origin: daemon.baseUrl };
    const filed = creates('acme/web').length;
    expect((await request(auth, { repo: 'acme/web', title: 'x', body: 'y' })).status()).toBe(403);
    expect((await request(ok, { repo: 'evil/repo', title: 'x', body: 'y' })).status()).toBe(400);
    expect((await request(ok, { repo: 'acme/web', title: 't'.repeat(257), body: 'y' })).status()).toBe(400);
    expect((await request(ok, { repo: 'acme/web', title: 'x', body: '   ' })).status()).toBe(400);
    expect(creates('acme/web')).toHaveLength(filed);

    // F13.5: under 800 px the sidebar folds behind the header's toggle; wide again, it is always shown.
    const toggle = page.locator('#factory-sidebar-toggle');
    await expect(toggle).toBeHidden();
    await page.setViewportSize({ width: 800, height: 800 });
    await expect(sidebar).toBeVisible();
    await expect(toggle).toBeHidden();
    await page.setViewportSize({ width: 799, height: 800 });
    await expect(sidebar).toBeHidden();
    await page.setViewportSize({ width: 600, height: 800 });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(sidebar).toBeHidden();
    await toggle.click();
    await expect(sidebar).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await shot('sidebar-narrow-open');
    // An item closes the sidebar to show its lane, and hands keyboard focus to the toggle.
    await page.locator('#factory-rail .factory-rail-row').first().click();
    await expect(sidebar).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await expect(sidebar).toBeVisible();
    await toggle.click();
    await expect(sidebar).toBeHidden();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(sidebar).toBeVisible();
    await expect(toggle).toBeHidden();

    // F13.1: a stopped factory's row carries the stale mark; the other's does not.
    const api = loops[0];
    api.kill('SIGTERM');
    await new Promise((r) => api.on('close', r));
    await expect(row('acme/api').locator('.factory-row-polled')).toHaveAttribute('data-state', 'stale', { timeout: 30_000 });
    await expect(row('acme/api')).toHaveAttribute('data-state', 'stale');
    await expect(row('acme/web').locator('.factory-row-polled')).toHaveAttribute('data-state', 'fresh');
  } finally {
    for (const l of loops) {
      if (l.exitCode !== null || l.signalCode !== null) continue;
      l.kill('SIGTERM');
      await new Promise((r) => l.on('close', r));
    }
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});
