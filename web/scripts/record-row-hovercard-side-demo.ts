/**
 * Record the row hovercard opening beside the session, and stills of that
 * placement in a dark and a light theme.
 *   cd web && npx tsx scripts/record-row-hovercard-side-demo.ts demo
 *   cd web && npx tsx scripts/record-row-hovercard-side-demo.ts shots before|after
 * `shots` only picks the filename. `before` stills need a build of the old
 * placement (side bottom). `after` stills need this branch.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync } from 'node:fs';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import { startDaemon } from '../e2e/daemon.ts';
import { openApp, setOnboarded } from '../e2e/fixture.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'docs/superpowers/demos');
const STEM = '2026-12-16-row-hovercard-side';
const VP = { width: 1280, height: 720 };
const BOARD_KEY = process.platform === 'darwin' ? 'Meta+KeyB' : 'Control+Shift+KeyB';

async function stage(page: Page, daemon: Awaited<ReturnType<typeof startDaemon>>, theme: string, name: string) {
  await setOnboarded(page, daemon, true);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const project = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-hover-')));
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { name, command: 'true', cwd: project },
  });
  if (made.status() !== 200) throw new Error(`session ${made.status()}`);
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: { ...now, welcomeSeen: true, boardOnboarded: true, panelOpen: true, theme },
  });
  await page.emulateMedia({ colorScheme: theme === 'solarized-light' ? 'light' : 'dark' });
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#frame').waitFor({ state: 'visible' });
  await page.keyboard.press(BOARD_KEY);
  await page.locator('#board.list').waitFor();
  const row = page.locator('#board .board-row').filter({ hasText: name });
  await row.waitFor();
  return row;
}

async function hoverRow(page: Page, row: Awaited<ReturnType<typeof stage>>) {
  const title = row.locator('.card-title');
  const box = await title.boundingBox();
  if (!box) throw new Error('no title');
  await page.mouse.move(box.x + 8, box.y + box.height / 2);
  await page.locator('.row-hovercard').waitFor({ state: 'visible' });
  await page.waitForTimeout(500);
}

async function shots(which: 'before' | 'after') {
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [theme, tone] of [
      ['default-dark', 'dark'],
      ['solarized-light', 'light'],
    ] as const) {
      const daemon = await startDaemon();
      const page = await browser.newPage({ viewport: VP, deviceScaleFactor: 2 });
      const row = await stage(page, daemon, theme, `Header shot ${tone}`);
      await hoverRow(page, row);
      await mkdir(OUT_DIR, { recursive: true });
      const file = path.join(OUT_DIR, `${STEM}-board-${which}-${tone}.png`);
      await page.screenshot({ path: file });
      console.log('wrote', file);
      await page.close();
      await daemon.cleanup();
    }
  } finally {
    await browser.close();
  }
}

async function demo() {
  const rawDir = await mkdtemp(path.join(tmpdir(), 'tabsh-hover-vid-'));
  const daemon = await startDaemon();
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: VP,
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    recordVideo: { dir: rawDir, size: VP },
  });
  const started = Date.now();
  const page = await context.newPage();
  try {
    const row = await stage(page, daemon, 'default-dark', 'Header shot');
    const from = (Date.now() - started) / 1000;
    await page.addStyleTag({
      content: `#demo-cap{position:fixed;z-index:2147483000;left:50%;bottom:22px;translate:-50% 0;padding:10px 18px;border-radius:999px;background:rgb(12 12 13 / 88%);color:#ededed;font:500 16px/1.35 ui-sans-serif,system-ui,sans-serif;pointer-events:none}#demo-cursor{position:fixed;z-index:2147482999;width:18px;height:18px;margin:-2px 0 0 -2px;border-radius:50%;background:#fff;border:2px solid #111;pointer-events:none}`,
    });
    await page.evaluate(() => {
      const cap = document.createElement('div');
      cap.id = 'demo-cap';
      cap.textContent = 'Details open beside the session';
      const cur = document.createElement('div');
      cur.id = 'demo-cursor';
      document.body.append(cap, cur);
    });
    const box = await row.locator('.card-title').boundingBox();
    if (!box) throw new Error('no title');
    const x = box.x + 8;
    const y = box.y + box.height / 2;
    await page.evaluate(({ x, y }) => {
      const c = document.getElementById('demo-cursor');
      if (c) {
        c.style.left = `${x}px`;
        c.style.top = `${y}px`;
      }
    }, { x, y });
    await page.mouse.move(x, y);
    await page.locator('.row-hovercard').waitFor({ state: 'visible' });
    await page.waitForTimeout(1600);
    await context.close();
    const raw = await page.video()?.path();
    if (!raw) throw new Error('no video');
    await mkdir(OUT_DIR, { recursive: true });
    const webm = path.join(OUT_DIR, `${STEM}.webm`);
    const gif = path.join(OUT_DIR, `${STEM}.gif`);
    execFileSync('ffmpeg', ['-y', '-ss', String(from), '-i', raw, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-an', webm], {
      stdio: 'inherit',
    });
    execFileSync(
      'ffmpeg',
      ['-y', '-ss', String(from), '-i', raw, '-vf', 'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse', gif],
      { stdio: 'inherit' },
    );
    await writeFile(
      path.join(OUT_DIR, `${STEM}.cost.json`),
      JSON.stringify({ usd: 'unknown', model: 'session', phase: 'demo', at: new Date().toISOString() }),
    );
    console.log('wrote', webm, gif);
  } finally {
    await browser.close().catch(() => undefined);
    await daemon.cleanup();
  }
}

const mode = process.argv[2];
const which = process.argv[3];
if (mode === 'demo') await demo();
else if (mode === 'shots' && (which === 'before' || which === 'after')) await shots(which);
else {
  console.error('usage: demo | shots before|after');
  process.exit(1);
}
