/**
 * Screenshots (and, for `after`, a demo) of the New card prompt as the chat Composer.
 *   cd web && npm run build:dev && cd .. && cargo build --locked
 *   cd web && SHOWIT_DIR=<showit skill dir> npx tsx scripts/shot-new-card-composer.ts before|after
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { startDaemon } from '../e2e/daemon.ts';
import { expect, openApp, setOnboarded } from '../e2e/fixture.ts';
import { openCompose } from '../e2e/helpers/new-card.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'docs/superpowers/demos');
const STEM = process.env.STEM ?? '2026-12-12-new-card-composer';
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);
const VP = { width: 1280, height: 720 };
const mode = process.argv[2];
if (mode !== 'before' && mode !== 'after') throw new Error('usage: before|after');

async function main() {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'shot-composer-')));
  const rawDir = mkdtempSync(path.join(tmpdir(), 'shot-composer-vid-'));
  const daemon = await startDaemon();
  const browser = await chromium.launch({ headless: true });
  mkdirSync(OUT, { recursive: true });
  try {
    const themes = [
      ['dark', 'nord', 'Nord'],
      ['light', 'github-light', 'GitHub Light'],
    ] as const;
    for (const [label, theme, themeName] of themes) {
      const record = mode === 'after' && label === 'dark';
      const context = await browser.newContext({
        viewport: VP,
        deviceScaleFactor: 1,
        reducedMotion: 'no-preference',
        ...(record && { recordVideo: { dir: rawDir, size: VP } }),
      });
      const started = Date.now();
      await context.addInitScript('window.__name = (f) => f;'); // tsx's keepNames, for showit's page.evaluate
      const page = await context.newPage();
      await setOnboarded(page, daemon, true);
      const headers = { Authorization: `Bearer ${daemon.token}` };
      const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
      await page.request.put(`${daemon.baseUrl}/api/settings`, {
        headers,
        data: { ...now, boardOnboarded: true, theme },
      });
      await openApp(page, daemon);
      await page.locator('#settings-btn').click();
      await page.locator('#palette-input').fill('theme');
      await page.keyboard.press('Enter');
      await page.locator('#palette-input').fill(themeName);
      await page.keyboard.press('Enter');
      if (await page.locator('#palette').isVisible()) await page.keyboard.press('Escape');
      await page.locator('#board-btn').click();
      await openCompose(page, dir, 'Backlog');
      const dialog = page.locator('#new-card');
      const prompt = dialog.locator('textarea[name="prompt"]');
      const file = { name: 'screenshot.png', mimeType: 'image/png', buffer: PNG };
      if (!record) {
        await prompt.fill('Add a dark mode toggle to the settings page');
        await dialog.locator('input[type="file"]').setInputFiles([file]);
        await page.waitForTimeout(500);
        const out = path.join(OUT, `${STEM}-prompt-${mode}-${label}.png`);
        await dialog.screenshot({ path: out });
        console.log('wrote', out);
        await context.close();
        continue;
      }
      // After, dark: also the demo.
      const { Demo, loadTheme } = await import(path.join(process.env.SHOWIT_DIR ?? '', 'showit.ts'));
      const from = (Date.now() - started) / 1000;
      const demo = new Demo(page, { theme: loadTheme('none.json') });
      await demo.caption('The New card prompt is the chat composer');
      await demo.click(prompt);
      await demo.type(prompt, 'Add a dark mode toggle to the settings page');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Keep the choice after a reload', { delay: 40 });
      await demo.caption('Enter adds a line; the paperclip lives in the toolbar');
      await dialog.locator('input[type="file"]').setInputFiles([file]);
      await demo.moveTo(dialog.getByRole('button', { name: 'Attach images' }));
      await demo.pause(1200);
      const out = path.join(OUT, `${STEM}-prompt-${mode}-${label}.png`);
      await dialog.screenshot({ path: out });
      await demo.caption('Ctrl or ⌘ + Enter creates the card');
      await demo.pause(900);
      await page.keyboard.press('ControlOrMeta+Enter');
      await expect(page.locator('#board .board-card').filter({ hasText: 'dark mode toggle' })).toBeVisible();
      await demo.pause(1300);
      await demo.caption(null);
      await context.close();
      const raw = await page.video()?.path();
      if (!raw) throw new Error('no video');
      const base = path.join(OUT, STEM);
      execFileSync('ffmpeg', ['-y', '-ss', String(from), '-i', raw, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-an', `${base}.webm`], { stdio: 'ignore' });
      execFileSync(
        'ffmpeg',
        ['-y', '-ss', String(from), '-i', raw, '-vf', 'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse', `${base}.gif`],
        { stdio: 'ignore' },
      );
      console.log('wrote', base);
    }
  } finally {
    await browser.close().catch(() => undefined);
    await daemon.cleanup();
    rmSync(dir, { recursive: true, force: true });
    rmSync(rawDir, { recursive: true, force: true });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
