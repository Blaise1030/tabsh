/**
 * Demo and before/after shots for New card's agent and model picker.
 *   cd web && npm run build:dev && cd .. && cargo build --locked
 *   cd web && SHOWIT=<path to showit.ts> npx tsx scripts/record-new-card-model-picker-demo.ts demo
 *   TABSH_BIN=<main build> npx tsx scripts/record-new-card-model-picker-demo.ts shots before
 *   npx tsx scripts/record-new-card-model-picker-demo.ts shots after
 * The models shown are seeded into `agentModels`, as if each agent's GUI chat
 * had reported them; nothing here starts a real agent.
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
const STEM = '2026-12-13-new-card-model-picker';
const VP = { width: 1280, height: 800 };
const DEMO_VP = { width: 1100, height: 720 };

// A caption in the top layer, above the modal dialog's backdrop.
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

async function seed(page: Page, daemon: Daemon, project: string): Promise<void> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const at = Date.now() - 2 * 3_600_000;
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: {
      ...now,
      boardOnboarded: true,
      theme: 'tabsh',
      projects: [{ name: path.basename(project), path: project }],
      agentModels: {
        'Claude Code': {
          at,
          models: [
            { id: 'opus', name: 'Opus' },
            { id: 'sonnet', name: 'Sonnet' },
            { id: 'haiku', name: 'Haiku' },
          ],
        },
        Codex: {
          at,
          models: [
            { id: 'gpt-5', name: 'GPT-5' },
            { id: 'gpt-5-codex', name: 'GPT-5 Codex' },
          ],
        },
      },
    },
  });
  if (put.status() !== 204) throw new Error(`settings: ${put.status()}`);
}

const settle = (page: Page) =>
  page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));

async function compose(page: Page, daemon: Daemon, project: string): Promise<void> {
  await seed(page, daemon, project);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('[aria-label="New card in Backlog"]').click();
  await page.locator('#new-card').getByRole('option', { name: path.basename(project) }).click();
  await page.locator('#new-card textarea[name="prompt"]').waitFor();
}

async function shots(browser: Browser, phase: 'before' | 'after', project: string): Promise<void> {
  for (const scheme of ['dark', 'light'] as const) {
    const daemon = await startDaemon();
    const context = await browser.newContext({ viewport: VP, deviceScaleFactor: 2, colorScheme: scheme });
    const page = await context.newPage();
    try {
      await compose(page, daemon, project);
      await page.locator('#new-card button[aria-label="Agent"]').click();
      const open = page.locator('[data-slot="menu-content"], [aria-label="Agent and model"]').first();
      await open.waitFor();
      await settle(page);
      await page.waitForTimeout(300);
      const a = (await page.locator('#new-card [data-slot="dialog-content"], #new-card').first().boundingBox())!;
      const b = (await open.boundingBox())!;
      const x = Math.min(a.x, b.x) - 16;
      const y = Math.min(a.y, b.y) - 16;
      const clip = {
        x,
        y,
        width: Math.max(a.x + a.width, b.x + b.width) + 16 - x,
        height: Math.max(a.y + a.height, b.y + b.height) + 16 - y,
      };
      await page.screenshot({ path: path.join(OUT_DIR, `${STEM}-${phase}-${scheme}.png`), clip });
    } finally {
      await context.close();
      await daemon.cleanup();
    }
  }
}

async function demo(browser: Browser, project: string): Promise<void> {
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
    await compose(page, daemon, project);
    await settle(page);
    const from = (Date.now() - started) / 1000;
    const d = new Demo(page);
    const button = page.locator('#new-card button[aria-label="Agent"]');
    const picker = page.locator('[aria-label="Agent and model"]');

    await caption(page, 'The agent chip names the agent, its model and the mode');
    await d.moveTo(button);
    await d.pause(1800);

    await caption(page, 'Agents on the left, the models each one reported on the right');
    await d.click(button);
    await picker.waitFor();
    await d.pause(1800);

    await caption(page, 'Pick another agent: its own models show');
    await d.click(picker.getByRole('radio', { name: 'Codex' }));
    await d.pause(1600);

    await caption(page, 'TUI or GUI, in the same picker');
    await d.click(picker.getByRole('radio', { name: 'GUI' }));
    await d.pause(1400);

    await caption(page, 'Pick a model, and the chip says so');
    await d.click(picker.getByRole('option', { name: 'GPT-5 Codex' }));
    await picker.waitFor({ state: 'hidden' });
    await d.pause(2200);
    await caption(page, null);
    await d.pause(600);

    await context.close();
    const raw = await page.video()?.path();
    if (!raw) throw new Error('no video');
    const base = path.join(OUT_DIR, STEM);
    const ff = (args: string[]) =>
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from), '-i', raw, ...args]);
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
  const project = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-web-')));
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    if (mode === 'demo') await demo(browser, project);
    else if (mode === 'shots' && (phase === 'before' || phase === 'after')) await shots(browser, phase, project);
    else throw new Error('usage: demo | shots before|after');
  } finally {
    await browser.close();
    rmSync(project, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
