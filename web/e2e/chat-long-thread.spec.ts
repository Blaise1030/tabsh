// F3.1: a streamed reply costs only the tip, however long the thread. The
// same Markdown reply streams at the end of a 20-turn thread and of a 500-turn
// one; main-thread time per flush (script, layout and style, from CDP) must
// not grow with the thread. The transcript is seeded by `fake-agent.py seed`,
// and the flush count is the panel's dev-build counter (`panel.tsx`).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CDPSession, Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { dropSessions, expect, openApp, setOnboarded, test } from './fixture.ts';

const FAKE_AGENT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fake-agent.py');
// About 200 deltas of Markdown sections, 10 ms apart.
const PROMPT = 'long please count=200 delay=0.01 md';
const RUNS = 3;

const chat = (page: Page) => page.getByRole('region', { name: 'Chat' });
const composer = (page: Page) => chat(page).getByRole('textbox', { name: 'Message' });

test.beforeEach(async ({ page, daemon }) => setOnboarded(page, daemon, true));
test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

// A finished UI card whose transcript holds `turns` turns. Completed, so
// nothing launches it until the chat opens.
async function seededCard(page: Page, daemon: Daemon, project: string, turns: number): Promise<string> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const name = `Thread of ${turns}`;
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { cwd: project, mode: 'ui', prompt: name, acp_command: 'fake-agent' },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  const moved = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers,
    data: { status: 'completed', source: 'user' },
  });
  expect(moved.status()).toBe(200);
  // Transcripts live beside the database (`src/chat/transcript.rs`).
  const chats = path.join(daemon.dir, 'chats');
  mkdirSync(chats, { recursive: true });
  execFileSync('python3', [FAKE_AGENT, 'seed', path.join(chats, `${id}.jsonl`), String(turns)]);
  return name;
}

// Seconds of main-thread work so far: script, layout and style recalc.
const PARTS = ['ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'] as const;
async function metrics(cdp: CDPSession): Promise<number[]> {
  const { metrics } = (await cdp.send('Performance.getMetrics')) as { metrics: { name: string; value: number }[] };
  return PARTS.map((name) => metrics.find((m) => m.name === name)?.value ?? 0);
}

const flushes = (page: Page) =>
  page.evaluate(() => (globalThis as { __tabshChatFlushes?: number }).__tabshChatFlushes ?? 0);

// A page showing a seeded thread, and one measured reply on it: main-thread
// ms per flush while the reply streams.
async function openThread(page: Page, daemon: Daemon, name: string, turns: number) {
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await page.locator('#board .board-card').filter({ hasText: name }).click();
  await expect(chat(page)).toContainText(`seeded reply ${turns} end`, { timeout: 30_000 });
  // The whole thread is on the page, not a tail of it.
  await expect(chat(page)).toContainText('seeded reply 1 end');
  await expect(chat(page).getByText(/^seeded prompt \d+$/)).toHaveCount(turns);
  await expect(composer(page)).toBeEnabled();
  // The flush counter is in the development build only (`npm run build:dev`,
  // as CI's e2e job builds); the release job's production build has none.
  const counted = await page.evaluate(() => '__tabshChatFlushes' in globalThis);
  test.skip(!counted, 'needs the development build, which counts flushes');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  let runs = 0;
  return async (): Promise<number> => {
    runs++;
    // Let the previous paint settle before the window opens.
    await page.waitForTimeout(300);
    const t0 = await metrics(cdp);
    const f0 = await flushes(page);
    await composer(page).fill(PROMPT);
    await composer(page).press('Enter');
    await expect(chat(page).getByText('long reply end')).toHaveCount(runs, { timeout: 30_000 });
    await expect(chat(page).getByRole('button', { name: 'Stop' })).toBeHidden();
    const t1 = await metrics(cdp);
    const f1 = await flushes(page);
    expect(f1 - f0).toBeGreaterThan(0);
    const parts = t1.map((v, i) => ((v - t0[i]!) * 1000) / (f1 - f0));
    const ms = parts.reduce((a, b) => a + b, 0);
    const split = parts.map((v) => v.toFixed(2)).join(' + ');
    console.log(`turns=${turns} run=${runs}: ${ms.toFixed(3)} ms/flush (script + layout + style: ${split}) over ${f1 - f0} flushes`);
    return ms;
  };
}

// Tagged @timing: CI runs it after the other specs, with one worker.
test('a streamed reply costs as much per flush at 500 turns as at 20', { tag: '@timing' }, async ({
  page,
  browser,
  daemon,
  project,
}) => {
  test.setTimeout(240_000);
  const shortName = await seededCard(page, daemon, project, 20);
  const longName = await seededCard(page, daemon, project, 500);
  // Each thread on its own page, measured in turns, so a busy machine slows
  // both alike: best of RUNS each.
  const other = await (await browser.newContext()).newPage();
  const shortRun = await openThread(page, daemon, shortName, 20);
  const longRun = await openThread(other, daemon, longName, 500);
  let short = Number.POSITIVE_INFINITY;
  let long = Number.POSITIVE_INFINITY;
  for (let run = 1; run <= RUNS; run++) {
    short = Math.min(short, await shortRun());
    long = Math.min(long, await longRun());
  }
  await other.context().close();
  const figures = `20 turns: ${short.toFixed(3)} ms/flush; 500 turns: ${long.toFixed(3)} ms/flush`;
  console.log(`F3.1 ${figures}`);
  test.info().annotations.push({ type: 'F3.1', description: figures });
  // Within 3x of the short thread, or under 5 ms (spec F3.1, revision 4).
  // Page-level :has() style recalculation outside chat still grows with the
  // page; #312 removes it and restores the 2x bound.
  expect(long < 5 || long <= 3 * short, figures).toBe(true);
});
