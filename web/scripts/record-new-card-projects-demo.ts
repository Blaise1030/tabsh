/**
 * Record New card project list for PR #350 (cursor + captions).
 *   cd web && npm run build:dev && cd .. && cargo build --locked
 *   cd web && npx tsx scripts/record-new-card-projects-demo.ts
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Locator, type Page } from '@playwright/test';
import { startDaemon } from '../e2e/daemon.ts';
import { openApp, setOnboarded } from '../e2e/fixture.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'docs/superpowers/demos');
const OUT_BASE = path.join(OUT_DIR, '2026-12-08-new-card-projects');
const VP = { width: 1280, height: 720 };

async function installChrome(page: Page) {
  await page.addStyleTag({
    content: `
      #demo-cap {
        position: fixed; z-index: 2147483000; left: 50%; bottom: 22px; translate: -50% 0;
        max-width: min(92vw, 920px); padding: 10px 18px; border-radius: 999px;
        background: rgb(12 12 13 / 88%); color: #ededed; border: 1px solid #2e2e33;
        font: 500 16px/1.35 ui-sans-serif, system-ui, sans-serif;
        opacity: 0; transition: opacity .25s ease; pointer-events: none;
        box-shadow: 0 10px 34px #0008;
      }
      #demo-cap.on { opacity: 1; }
      #demo-cursor {
        position: fixed; z-index: 2147482999; width: 18px; height: 18px; margin: -2px 0 0 -2px;
        border-radius: 50%; background: #fff; border: 2px solid #111;
        box-shadow: 0 2px 10px #0008; pointer-events: none;
        transition: left .35s cubic-bezier(.2,.8,.2,1), top .35s cubic-bezier(.2,.8,.2,1);
      }
      .demo-ripple {
        position: fixed; z-index: 2147482998; width: 18px; height: 18px; margin: -9px 0 0 -9px;
        border-radius: 50%; border: 2px solid #ededed; pointer-events: none;
        animation: demo-rip .45s ease-out forwards;
      }
      @keyframes demo-rip { from { scale: .5; opacity: .9 } to { scale: 2.4; opacity: 0 } }
    `,
  });
  await page.evaluate(() => {
    if (!document.getElementById('demo-cap')) {
      const cap = document.createElement('div');
      cap.id = 'demo-cap';
      document.body.append(cap);
    }
    if (!document.getElementById('demo-cursor')) {
      const c = document.createElement('div');
      c.id = 'demo-cursor';
      document.body.append(c);
    }
  });
}

async function caption(page: Page, text: string | null) {
  await page.evaluate((t) => {
    const cap = document.getElementById('demo-cap');
    if (!cap) return;
    cap.textContent = t ?? '';
    cap.classList.toggle('on', !!t);
  }, text);
}

async function moveClick(page: Page, target: Locator) {
  await target.waitFor({ state: 'visible' });
  const box = await target.boundingBox();
  if (!box) throw new Error('no box');
  const x = box.x + box.width / 2;
  const y = box.y + Math.min(12, box.height / 2);
  await page.evaluate(
    ({ x, y }) => {
      const c = document.getElementById('demo-cursor');
      if (c) {
        c.style.left = `${x}px`;
        c.style.top = `${y}px`;
      }
    },
    { x, y },
  );
  await page.waitForTimeout(380);
  await page.evaluate(
    ({ x, y }) => {
      const d = document.createElement('div');
      d.className = 'demo-ripple';
      d.style.left = `${x}px`;
      d.style.top = `${y}px`;
      document.body.append(d);
      setTimeout(() => d.remove(), 500);
    },
    { x, y },
  );
  await page.mouse.click(x, y);
  await page.waitForTimeout(280);
}

async function main() {
  const a = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-demo-a-')));
  const b = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-demo-b-')));
  const rawDir = await mkdtemp(path.join(tmpdir(), 'tabsh-demo-vid-'));
  const daemon = await startDaemon();
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: VP,
    deviceScaleFactor: 1,
    recordVideo: { dir: rawDir, size: VP },
  });
  const started = Date.now();
  const page = await context.newPage();
  try {
    await setOnboarded(page, daemon, true);
    const headers = { Authorization: `Bearer ${daemon.token}` };
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: {
        ...now,
        boardOnboarded: true,
        projects: [
          { name: path.basename(a), path: a },
          { name: path.basename(b), path: b },
        ],
        lastProject: b,
      },
    });
    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await installChrome(page);
    const from = (Date.now() - started) / 1000;

    await caption(page, 'New card opens on your projects');
    await page.waitForTimeout(700);
    await moveClick(page, page.locator('[aria-label="New card in Backlog"]'));
    const dialog = page.locator('#new-card');
    await dialog.waitFor({ state: 'visible' });
    await page.waitForTimeout(900);

    await caption(page, 'Search, then pick one');
    const search = dialog.getByPlaceholder('Search projects…');
    await moveClick(page, search);
    await page.keyboard.type(path.basename(a).slice(0, 8), { delay: 55 });
    await page.waitForTimeout(600);
    await moveClick(page, dialog.getByRole('option', { name: path.basename(a) }));
    await page.waitForTimeout(700);

    await caption(page, 'Compose shows the project chip');
    await page.waitForTimeout(800);
    const prompt = dialog.locator('textarea[name="prompt"]');
    await moveClick(page, prompt);
    await page.keyboard.type('Ship the picker', { delay: 45 });
    await page.waitForTimeout(500);
    await moveClick(page, dialog.getByRole('button', { name: 'Create card' }));
    await page.locator('#board .board-card').filter({ hasText: 'Ship the picker' }).waitFor();
    await caption(page, 'Create uses that folder as cwd');
    await page.waitForTimeout(1400);
    await caption(page, null);
    await page.waitForTimeout(400);

    await context.close();
    const raw = await page.video()?.path();
    if (!raw) throw new Error('no video');
    await mkdir(OUT_DIR, { recursive: true });
    const webm = `${OUT_BASE}.webm`;
    const gif = `${OUT_BASE}.gif`;
    execFileSync(
      'ffmpeg',
      ['-y', '-ss', String(from), '-i', raw, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-an', webm],
      { stdio: 'inherit' },
    );
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-ss',
        String(from),
        '-i',
        raw,
        '-vf',
        'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse',
        gif,
      ],
      { stdio: 'inherit' },
    );
    // keep a copy of raw path name for debugging
    await rename(raw, `${OUT_BASE}-raw.webm`).catch(() => undefined);
    console.log('wrote', webm, gif);
  } finally {
    await browser.close().catch(() => undefined);
    await daemon.cleanup();
    await rm(rawDir, { recursive: true, force: true });
    for (const d of [a, b]) rmSync(d, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
