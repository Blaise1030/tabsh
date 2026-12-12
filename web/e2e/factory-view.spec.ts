// The factory's third slice (#428): open Factory, see each feature's lane up to its gate,
// the rail of what needs you, when the loop last polled, and the one count that crosses
// over to the board. Same seams as factory-spec-stage.spec.ts.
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

test('Factory shows each feature up to its gate, what waits on me, and nothing leaks to the board', async ({ page }) => {
  test.setTimeout(150_000);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-factory-view-')));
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
  const startLoop = () => {
    const e: Record<string, string | undefined> = {
      ...process.env,
      ...env,
      HOME: home,
      TABSH_URL: daemon.baseUrl,
      TABSH_DB: path.join(daemon.dir, 'state.db'),
    };
    delete e.TABSH_SESSION_ID;
    loop = spawn(BIN, ['factory'], { cwd: clone, env: e, stdio: ['ignore', 'pipe', 'pipe'] });
    loop.stdout?.resume();
    loop.stderr?.resume();
  };
  const stopLoop = async () => {
    const l = loop as ChildProcess | null;
    if (!l) return;
    l.kill('SIGTERM');
    await new Promise((r) => l.on('close', r));
    loop = null;
  };
  const admin = (...args: string[]) =>
    execFileSync(FAKE_GH, ['__admin__', ...args], { env: { ...process.env, ...env }, encoding: 'utf8' });
  const dump = () => JSON.parse(admin('dump')) as Dump;
  const auth = { Authorization: `Bearer ${daemon.token}` };

  try {
    await setOnboarded(page, daemon, true);
    admin('add-issue', '7', TITLE);
    admin('add-issue', '3', 'Older and idle');
    execFileSync(BIN, ['factory', 'labels'], {
      cwd: clone,
      env: { ...process.env, ...env, HOME: home, TABSH_URL: daemon.baseUrl, TABSH_DB: path.join(daemon.dir, 'state.db') },
    });

    // The page's own bell, chime and notification seams, to prove the board page stays silent (F10.4).
    // Each page is its own document (F14), so the counters start again on each load.
    await page.addInitScript(() => {
      const w = window as unknown as { oscillators: number; notes: string[][] };
      w.oscillators = 0;
      w.notes = [];
      class Stub {
        static permission = 'granted';
        static requestPermission = async () => 'granted';
        constructor(title: string) {
          w.notes.push([title]);
        }
        close() {}
      }
      (window as unknown as { Notification: unknown }).Notification = Stub;
      const make = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function (this: AudioContext) {
        w.oscillators++;
        return make.call(this);
      };
    });
    await openApp(page, daemon);
    const palette = page.getByRole('dialog', { name: 'Command menu' });
    const openFactory = async () => {
      await page.locator('#settings-btn').click();
      await page.locator('#palette-input').fill('Open Factory');
      await page.keyboard.press('Enter');
      await expect(page.locator('#factory')).toBeVisible();
    };

    // F6.3: with no loop yet, the view says no factory has run.
    await openFactory();
    await expect(page.locator('#factory-polled')).toHaveText('No factory has run yet.');
    await page.getByRole('link', { name: 'Board' }).click();
    await expect(page.locator('#board')).toBeVisible();
    await expect(page.locator('#factory')).toBeHidden();

    // A manual card, which must never show in the Factory view (F10.2).
    const manual = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: auth,
      data: { name: 'Manual one', cwd: root },
    });
    expect(manual.ok()).toBe(true);
    const manualId = ((await manual.json()) as { id: string }).id;

    startLoop();
    admin('label', '3', 'tabsh:factory:spec', 'owner');
    admin('label', '7', 'tabsh:factory:request', 'owner');
    await expect.poll(() => dump().issues['7'].labels, { timeout: 90_000 }).toContain('tabsh:factory:awaiting-approval');
    const quiet = () =>
      page.evaluate(() => {
        const w = window as unknown as { oscillators: number; notes: string[][] };
        return { sound: w.oscillators, notes: w.notes.length, title: document.title, icon: document.querySelector<HTMLLinkElement>('link[rel~="icon"]')?.href };
      });
    let before = await quiet();
    const gh = () => (JSON.parse(admin('calls')) as string[][]).filter((c) => ['edit', 'comment', 'create'].some((w) => c.includes(w)));
    const ghWrites = JSON.stringify(gh());

    // F6.1: open Factory from the palette: the lane up to the spec gate, as stops of their own.
    await openFactory();
    await expect(lane(page)).toHaveAttribute('data-stage', 'spec_gate');
    await expect(lane(page)).toContainText(TITLE);
    const label = '.factory-node-label';
    await expect(lane(page).locator(`.factory-node[data-state="current"] ${label}`)).toHaveText('spec gate');
    await expect(lane(page).locator(`.factory-node[data-gate] ${label}`)).toHaveText(['spec gate', 'plan gate']);
    await expect(lane(page).locator(`.factory-node ${label}`)).toHaveText(['request', 'spec', 'spec gate', 'plan', 'plan gate']);
    await expect(lane(page)).toHaveAttribute('data-waiting', 'you');
    // F6.1: the lane is drawn as a board card: status glyph, repo badge, title, time, a status line.
    await expect(lane(page).locator('.factory-feature .card-head .status-glyph[data-status="needs_input"]')).toBeVisible();
    await expect(lane(page).locator('.factory-feature .card-project-badge')).toHaveText('AA');
    await expect(lane(page).locator('.factory-feature .card-title')).toHaveText(`#7 ${TITLE}`);
    await expect(lane(page).locator('.factory-feature .card-since')).toHaveText(/^(now|\d+[mhd])$/);
    await expect(lane(page).locator('.factory-feature .card-project')).toHaveText('acme/app');
    await expect(lane(page).locator('.factory-feature .card-status-name')).toHaveText('Needs input');
    await expect(lane(page).locator('.row-line2-text')).toHaveText('Waits on you');
    await expect(lane(page).locator('.row-line2-text')).toHaveAttribute('data-status', 'needs_input');
    // The stages stay, as one compact line, the current one readable (bold, not just a colour).
    const stages = lane(page).locator('.factory-stages');
    await expect(stages).toBeVisible();
    await expect(stages.locator(`.factory-node[data-state="current"] ${label}`)).toHaveCSS('font-weight', '500');
    // Each stage is a card of its own (glyph, name, state, a tone behind it), joined to the next by an arrow.
    const nodes = stages.locator('.factory-node');
    await expect(nodes.locator('.status-glyph')).toHaveCount(5);
    // A stage reads as a board card: repo badge and name, glyph and status name, then its title; the time and card only when it has one.
    await expect(nodes.locator('.card-head .card-project-badge')).toHaveCount(5);
    await expect(nodes.locator('.card-project')).toHaveText(Array(5).fill('acme/app'));
    await expect(nodes.locator('.card-status-name')).toHaveText(['Completed', 'Completed', 'Needs input', 'Backlog', 'Backlog']);
    await expect(nodes.nth(0).locator('.card-since')).toHaveCount(0);
    await expect(nodes.nth(1).locator('.card-since')).toHaveText(/^(now|\d+[mhd])$/);
    await expect(nodes.nth(1)).toContainText('acme/app#7 spec');
    // A minimum width, so every node is as roomy as a board card; the canvas pans instead of squeezing them.
    for (let i = 0; i < 5; i++) {
      const b = (await nodes.nth(i).boundingBox())!;
      expect(b.width, `node ${i} width`).toBeGreaterThanOrEqual(220);
    }
    expect(((await lane(page).locator('.factory-feature').boundingBox())!).width).toBeGreaterThanOrEqual(280);
    // The height fits the content: a bare stage is shorter than the feature (which has more to say), not stretched to it.
    const [bare, tall] = await Promise.all([nodes.nth(0), lane(page).locator('.factory-feature')].map((l) => l.boundingBox()));
    expect(bare!.height).toBeLessThan(tall!.height - 8);
    expect(bare!.height).toBeLessThan(90);
    await expect(nodes.nth(0)).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const arrows = stages.locator('.factory-arrow');
    await expect(arrows).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const [a, arrow, b] = await Promise.all([nodes.nth(i), arrows.nth(i), nodes.nth(i + 1)].map((l) => l.boundingBox()));
      expect(arrow!.x, `arrow ${i} is right of card ${i}`).toBeGreaterThanOrEqual(a!.x + a!.width - 1);
      expect(arrow!.x + arrow!.width, `arrow ${i} is left of card ${i + 1}`).toBeLessThanOrEqual(b!.x + 1);
    }
    // One big canvas: the sidebar (holding the rail) floats on it, the lanes sit on it, on a dotted ground; nodes lift off it.
    const canvas = page.locator('#factory-canvas');
    await expect(canvas.locator('#factory-sidebar #factory-rail')).toHaveCount(1);
    await expect(canvas.locator('#factory-lanes .factory-lane')).toHaveCount(2);
    await expect(canvas).not.toHaveCSS('background-image', 'none');
    await expect(nodes.first()).not.toHaveCSS('box-shadow', 'none');
    // The feature is the first node: an arrow leads from it to the request stage, then on through the stages.
    const feature = lane(page).locator('.factory-feature');
    await expect(feature.locator('.card-title')).toHaveText(`#7 ${TITLE}`);
    const link = lane(page).locator('.factory-link');
    await expect(link).toHaveCount(1);
    const [fb, rb, nb] = await Promise.all([feature, link, nodes.first()].map((l) => l.boundingBox()));
    expect(rb!.x).toBeGreaterThanOrEqual(fb!.x + fb!.width - 1);
    expect(rb!.x + rb!.width).toBeLessThanOrEqual(nb!.x + 1);
    // Each arrow carries the state of the stage it points at, and draws a line to it.
    await expect(arrows.locator('.factory-edge-line')).toHaveCount(4);
    expect(await arrows.evaluateAll((els) => els.map((e) => e.getAttribute('data-state')))).toEqual(['done', 'current', 'todo', 'todo']);
    // No borders between the header, the rail, the canvas and the lanes: spacing and tones do it.
    for (const sel of ['#factory > header', '#factory-canvas', '#factory-sidebar', '#factory-rail', '#factory-lanes', '#factory .factory-lane', '#factory .factory-node']) {
      const widths = await page.locator(sel).first().evaluate((el) => {
        const c = getComputedStyle(el);
        return [c.borderTopWidth, c.borderRightWidth, c.borderBottomWidth, c.borderLeftWidth];
      });
      expect(widths, sel).toEqual(['0px', '0px', '0px', '0px']);
    }
    // The rail, on the left, lists what waits on me first even though #3 is the lower number.
    const rows = page.locator('#factory-rail .factory-rail-row');
    await expect(rows).toHaveText([/#7 Add dark mode\s*Waits on you/, /#3 Older and idle\s*Waits on a card/]);
    expect(((await page.locator('#factory-rail').boundingBox())?.x ?? 1) < ((await page.locator('#factory-lanes').boundingBox())?.x ?? 0)).toBe(true);
    // The rail folds, in a sidebar on a tone of its own (not the nodes'): its heading folds the list away and back.
    const fold = page.getByRole('button', { name: 'Needs you first' });
    await expect(fold).toHaveAttribute('aria-expanded', 'true');
    const tone = (sel: string) => page.locator(sel).first().evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(await tone('#factory-sidebar')).not.toBe(await tone('#factory .factory-node'));
    await fold.click();
    await expect(fold).toHaveAttribute('aria-expanded', 'false');
    await expect(rows.first()).toBeHidden();
    await expect(page.locator('#factory-rail')).toBeVisible();
    await fold.click();
    await expect(rows.first()).toBeVisible();
    // F10.2: only factory cards: the spec card is here, the manual card is not.
    await expect(lane(page).locator('.factory-card')).toHaveText(['acme/app#7 spec']);
    await expect(page.locator('#factory')).not.toContainText('Manual one');
    // F6.3: when the loop last polled.
    await expect(page.locator('#factory-polled')).toHaveText(/^last polled \d/);
    await expect(page.locator('#factory-polled')).toHaveAttribute('data-state', 'fresh');
    // F10.3: on the Factory page the palette lists only factory cards.
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('>');
    await expect(palette.locator('[data-slot="command-item"]')).toHaveText([/acme\/app#7 spec/]);
    await page.keyboard.press('Escape');
    // F6.1: a lane's card opens it.
    await lane(page).locator('.factory-card').click();
    await expect(page.locator('#frame')).toBeVisible();
    await expect(page.locator('#drawer-close')).toBeVisible();
    await page.locator('#drawer-close').click();
    await expect(page.locator('#frame')).toBeHidden();
    // Click-through: the stages that have a card (spec and its gate) open it; request has none; so does the feature card.
    await expect(lane(page).locator('button.factory-node .factory-node-label')).toHaveText(['spec', 'spec gate']);
    for (const open of [
      lane(page).locator('button.factory-node').nth(1),
      lane(page).locator('.factory-feature .card-title'),
      lane(page).locator('.factory-feature .card-since'),
    ]) {
      await open.click();
      await expect(page.locator('#frame')).toBeVisible();
      await page.locator('#drawer-close').click();
      await expect(page.locator('#frame')).toBeHidden();
    }

    // F6.3: stop the loop: the snapshot goes stale after 3 intervals.
    await stopLoop();
    await expect(page.locator('#factory-polled')).toHaveAttribute('data-state', 'stale', { timeout: 30_000 });
    await expect(page.locator('#factory-polled')).toContainText('stale');

    // Back on the board page: the one crossing is a count on its Factory link, so a gate is not
    // missed (F10.4). It lists no card.
    await page.getByRole('link', { name: 'Board' }).click();
    await expect(page.locator('#board')).toBeVisible();
    await expect(page.locator('#factory')).toBeHidden();
    await expect(page.locator('#factory-link')).toHaveText('Factory (1)');
    await expect(page.locator('body')).not.toContainText('acme/app#7');
    // F10.3: on the board page the palette lists my card and not the factory's.
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('>');
    await expect(palette).toContainText('Manual one');
    await expect(palette).not.toContainText('acme/app#7');
    await page.keyboard.press('Escape');
    // This board page's own baseline: the counters started again with it.
    before = await quiet();

    // F5.1: with no gate, a card asking a question is the feature waiting on me.
    admin('unlabel', '7', 'tabsh:factory:awaiting-approval', 'owner');
    const cards = (await (await page.request.get(`${daemon.baseUrl}/api/sessions?scope=factory`, { headers: auth })).json()) as Array<{ id: string }>;
    // A hook's status change would chime and notify on a manual card; here it must not.
    const patch = await page.request.patch(`${daemon.baseUrl}/api/sessions/${cards[0].id}/status`, {
      headers: auth,
      data: { status: 'needs_input', note: 'Which colour?', source: 'hook' },
    });
    expect(patch.ok()).toBe(true);
    startLoop();
    await page.waitForTimeout(3000); // a few polls
    expect(await quiet()).toEqual(before);

    // The row says it waits on me.
    await page.locator('#factory-link').click();
    await expect(page.locator('#factory')).toBeVisible();
    await expect(lane(page)).toHaveAttribute('data-stage', 'spec');
    await expect(lane(page)).toHaveAttribute('data-waiting', 'you');
    await expect(lane(page).locator('.factory-waiting')).toHaveText('Waits on you');
    // F6.4: the view wrote nothing to GitHub (the loop's own writes are the same as before it opened).
    expect(JSON.stringify(gh())).toBe(ghWrites);
    await page.getByRole('link', { name: 'Board' }).click();
    await expect(page.locator('#board')).toBeVisible();
    before = await quiet();

    // The control: the same hook on a manual card does chime and notify, so the silence above means something.
    const control = await page.request.patch(`${daemon.baseUrl}/api/sessions/${manualId}/status`, {
      headers: auth,
      data: { status: 'needs_input', note: 'Manual question', source: 'hook' },
    });
    expect(control.ok()).toBe(true);
    await expect.poll(async () => (await quiet()).notes, { timeout: 10_000 }).toBeGreaterThan(before.notes);
  } finally {
    await stopLoop().catch(() => {});
    await daemon.cleanup();
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  }
});

// F6.3: the countdown to the loop's next poll, at the top right. The page reads the snapshot
// from the route below, so the poll time is under the test's control.
test('Factory counts down to the next poll, reads overdue (not negative, not frozen) past zero, and shows the gate PR chip', async ({ page }) => {
  test.setTimeout(90_000);
  const daemon = await startDaemon({});
  let polledAt = Date.now() - 5_000;
  try {
    await setOnboarded(page, daemon, true);
    await page.route('**/api/factory', (route) =>
      route.fulfill({
        json: {
          now: Date.now(),
          snapshot: {
            repo: 'acme/app',
            polled_at: polledAt,
            interval_secs: 60,
            features: [
              {
                issue: 7,
                title: TITLE,
                stage: 'spec_gate',
                waiting_on: 'you',
                gate: { stage: 'spec', pr: 'https://github.com/acme/app/pull/123' },
                slices: [],
              },
            ],
          },
        },
      }),
    );
    await openApp(page, daemon);
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await page.keyboard.press('Enter');
    await expect(page.locator('#factory')).toBeVisible();

    // The canvas is white in light mode and black in dark mode, for contrast with the nodes on it.
    const ground = () => page.locator('#factory-canvas').evaluate((el) => getComputedStyle(el).backgroundColor);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(ground).toBe('rgb(255, 255, 255)');
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(ground).toBe('rgb(0, 0, 0)');
    await page.emulateMedia({ colorScheme: 'light' });

    const countdown = page.locator('#factory-countdown');
    await expect(countdown).toHaveAttribute('data-state', 'counting');
    const secs = async () => Number((await countdown.innerText()).match(/\d+/)?.[0]);
    // Top right of the view, beside the unchanged "last polled".
    const box = (await countdown.boundingBox())!;
    const view = (await page.locator('#factory').boundingBox())!;
    expect(box.x + box.width).toBeGreaterThan(view.x + view.width - 48);
    expect(box.y).toBeLessThan(view.y + 48);
    await expect(page.locator('#factory-polled')).toHaveText(/^last polled \d/);
    // It counts down.
    await expect(countdown).toHaveText(/Next poll in \d+s/);
    const first = await secs();
    expect(first).toBeLessThanOrEqual(55);
    await expect.poll(secs, { timeout: 10_000 }).toBeLessThan(first);

    // The gate's PR is the chip at the bottom right, linking to it.
    const chip = page.locator('#factory .factory-lane[data-issue="7"] .factory-feature .row-pr-mark');
    await expect(chip).toHaveText('#123');
    await expect(chip).toHaveAttribute('href', 'https://github.com/acme/app/pull/123');
    // The gate the feature stands at carries it too, at the bottom right of its card.
    await expect(page.locator('#factory .factory-lane[data-issue="7"] .factory-node[data-state="current"] .row-pr-mark')).toHaveText('#123');

    // Past zero with no new poll: overdue, counting up, never negative.
    polledAt = Date.now() - 70_000;
    await expect(countdown).toHaveAttribute('data-state', 'overdue', { timeout: 10_000 });
    await expect(countdown).toHaveText(/Poll overdue \d+s/);
    await expect(countdown).not.toContainText('-');
    const late = await secs();
    await expect.poll(secs, { timeout: 10_000 }).toBeGreaterThan(late);
  } finally {
    await daemon.cleanup();
  }
});
