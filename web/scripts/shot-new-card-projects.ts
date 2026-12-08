/** After screenshots of the New card project picker (dark + light). */
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { startDaemon } from '../e2e/daemon.ts';
import { openApp, setOnboarded } from '../e2e/fixture.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'docs/superpowers/demos');

async function main() {
  const a = realpathSync(mkdtempSync(path.join(tmpdir(), 'shot-a-')));
  const b = realpathSync(mkdtempSync(path.join(tmpdir(), 'shot-b-')));
  const daemon = await startDaemon();
  const browser = await chromium.launch({ headless: true });
  try {
    for (const [label, theme, themeName] of [
      ['dark', 'nord', 'Nord'],
      ['light', 'github-light', 'GitHub Light'],
    ] as const) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      await setOnboarded(page, daemon, true);
      const headers = { Authorization: `Bearer ${daemon.token}` };
      const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
      await page.request.put(`${daemon.baseUrl}/api/settings`, {
        headers,
        data: {
          ...now,
          boardOnboarded: true,
          theme,
          projects: [
            { name: path.basename(a), path: a },
            { name: path.basename(b), path: b },
          ],
          lastProject: b,
        },
      });
      await openApp(page, daemon);
      // Palette Theme pick applies tokens the way a user would.
      await page.locator('#settings-btn').click();
      await page.locator('#palette-input').fill('theme');
      await page.keyboard.press('Enter');
      await page.locator('#palette-input').fill(themeName);
      await page.keyboard.press('Enter');
      if (await page.locator('#palette').isVisible()) await page.keyboard.press('Escape');
      await page.locator('#board-btn').click();
      await page.locator('[aria-label="New card in Backlog"]').click();
      await page.locator('#new-card').waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      const file = path.join(OUT, `2026-12-08-new-card-projects-picker-after-${label}.png`);
      await page.locator('#new-card').screenshot({ path: file });
      console.log('wrote', file, 'html', await page.locator('html').getAttribute('class'));
      await page.close();
    }
  } finally {
    await browser.close();
    await daemon.cleanup();
    for (const d of [a, b]) rmSync(d, { recursive: true, force: true });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
