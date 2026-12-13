/**
 * Demo and before/after shots for the New card picker and composer polish.
 *   cd web && npm run build:dev && cd .. && cargo build --locked
 *   cd web && npx tsx scripts/record-new-card-picker-polish-demo.ts demo
 *   TABSH_BIN=<main build> npx tsx scripts/record-new-card-picker-polish-demo.ts shots before
 *   npx tsx scripts/record-new-card-picker-polish-demo.ts shots after
 * The demo uses showit's Demo for the cursor and clicks: SHOWIT=<path to showit.ts>.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Browser, chromium, type Page } from '@playwright/test';
import { startDaemon } from '../e2e/daemon.ts';
import { openApp } from '../e2e/fixture.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'docs/superpowers/demos');
const STEM = '2026-12-13-new-card-picker-polish';
const VP = { width: 1280, height: 720 };
// The demo records smaller, so the fixed-width dialog fills more of the frame.
const DEMO_VP = { width: 1024, height: 640 };

// A caption in the top layer: the modal dialog's blurred backdrop covers
// anything else, showit's own caption included. Re-shown each time so it
// stays above the dialog.
async function caption(page: Page, text: string | null): Promise<void> {
  await page.evaluate((t) => {
    let el = document.getElementById('demo-caption');
    if (!el) {
      el = document.createElement('div');
      el.id = 'demo-caption';
      el.setAttribute('popover', 'manual');
      el.style.cssText =
        'inset:auto auto 28px 50%;translate:-50% 0;margin:0;border:1px solid #2e2e33;padding:10px 18px;' +
        'border-radius:999px;background:rgb(12 12 13 / 90%);color:#ededed;' +
        'font:500 17px/1.3 ui-sans-serif,system-ui,sans-serif;box-shadow:0 10px 34px #0008;white-space:nowrap;';
      document.body.append(el);
    }
    if (el.matches(':popover-open')) el.hidePopover();
    el.textContent = t ?? '';
    if (t) el.showPopover();
  }, text);
}

type Daemon = Awaited<ReturnType<typeof startDaemon>>;

async function seed(page: Page, daemon: Daemon, projects: string[]): Promise<void> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: {
      ...now,
      boardOnboarded: true,
      theme: 'tabsh',
      projects: projects.map((p) => ({ name: path.basename(p), path: p })),
      lastProject: projects.at(-1),
    },
  });
  if (put.status() !== 204) throw new Error(`settings: ${put.status()}`);
}

const settle = (page: Page) =>
  page
    .locator('#new-card')
    .evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));

async function shots(browser: Browser, phase: 'before' | 'after', projects: string[]): Promise<void> {
  for (const scheme of ['dark', 'light'] as const) {
    const daemon = await startDaemon();
    const context = await browser.newContext({ viewport: VP, deviceScaleFactor: 2, colorScheme: scheme });
    const page = await context.newPage();
    try {
      await seed(page, daemon, projects);
      await openApp(page, daemon);
      await page.locator('#board-btn').click();
      await page.locator('[aria-label="New card in Backlog"]').click();
      const dialog = page.locator('#new-card');
      await dialog.getByRole('option', { name: path.basename(projects[0]) }).waitFor();
      await settle(page);
      const clip = async () => {
        const b = (await dialog.boundingBox())!;
        return { x: b.x - 16, y: b.y - 16, width: b.width + 32, height: b.height + 32 };
      };
      await page.screenshot({ path: path.join(OUT_DIR, `${STEM}-picker-${phase}-${scheme}.png`), clip: await clip() });
      await dialog.getByRole('option', { name: path.basename(projects[0]) }).click();
      const prompt = dialog.locator('textarea[name="prompt"]');
      await prompt.waitFor();
      await prompt.focus();
      await settle(page);
      await page.waitForTimeout(300);
      await page.screenshot({ path: path.join(OUT_DIR, `${STEM}-composer-${phase}-${scheme}.png`), clip: await clip() });
    } finally {
      await context.close();
      await daemon.cleanup();
    }
  }
}

async function demo(browser: Browser, projects: string[]): Promise<void> {
  const showit = process.env.SHOWIT;
  if (!showit) throw new Error('set SHOWIT to the path of showit.ts');
  const { Demo } = await import(showit);
  const rawDir = await mkdtemp(path.join(tmpdir(), 'tabsh-demo-vid-'));
  const daemon = await startDaemon();
  const context = await browser.newContext({
    viewport: DEMO_VP,
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
    recordVideo: { dir: rawDir, size: DEMO_VP },
  });
  // tsx keeps function names with an __name helper the page doesn't have.
  await context.addInitScript({ content: 'globalThis.__name = (f) => f;' });
  const started = Date.now();
  const page = await context.newPage();
  try {
    await seed(page, daemon, projects);
    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    const from = (Date.now() - started) / 1000;
    const d = new Demo(page);
    const dialog = page.locator('#new-card');
    const name = path.basename(projects[0]);

    await caption(page, 'New card opens on its first row, Use a folder…');
    await d.click(page.locator('[aria-label="New card in Backlog"]'));
    await dialog.getByRole('option', { name }).waitFor();
    await settle(page);
    await d.pause(1800);

    await caption(page, 'A search highlights the first matching project');
    const search = dialog.getByRole('combobox', { name: 'Search projects' });
    await d.type(search, name.slice(0, 10));
    await d.pause(1300);

    await caption(page, 'Clear it, and Use a folder… is highlighted again');
    await search.press('ControlOrMeta+a');
    await d.pause(300);
    await search.press('Backspace');
    await d.pause(1600);

    await caption(page, 'Pick a project: no outline round the composer');
    await d.click(dialog.getByRole('option', { name }));
    await dialog.locator('textarea[name="prompt"]').waitFor();
    await caption(page, 'Pick a project: no outline round the composer');
    await d.type(dialog.locator('textarea[name="prompt"]'), 'Tidy the picker');
    await d.pause(2000);
    await caption(page, null);
    await d.pause(600);

    await context.close();
    const raw = await page.video()?.path();
    if (!raw) throw new Error('no video');
    const base = path.join(OUT_DIR, STEM);
    const ff = (args: string[]) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from), '-i', raw, ...args]);
    ff(['-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-an', `${base}.webm`]);
    ff(['-vf', 'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse', `${base}.gif`]);
    console.log('wrote', `${base}.webm`, `${base}.gif`);
  } finally {
    await context.close().catch(() => undefined);
    await daemon.cleanup();
    await rm(rawDir, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  const [mode, phase] = process.argv.slice(2);
  const projects = ['tabsh-api', 'tabsh-web'].map((n) =>
    realpathSync(mkdtempSync(path.join(tmpdir(), `${n}-`))),
  );
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    if (mode === 'demo') await demo(browser, projects);
    else if (mode === 'shots' && (phase === 'before' || phase === 'after')) await shots(browser, phase, projects);
    else throw new Error('usage: demo | shots before|after');
  } finally {
    await browser.close();
    for (const p of projects) rmSync(p, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
