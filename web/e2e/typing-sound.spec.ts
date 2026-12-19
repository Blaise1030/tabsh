// Typing sounds everywhere in the app, end to end. No real sound is needed:
// an init script wraps the audio calls, numbering each decoded pack and
// recording which one every started sample came from.
import { expect, openApp, test } from './fixture.ts';
import type { Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';

declare global {
  interface Window {
    __plays: number[];
    __decodes: number;
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__plays = [];
    window.__decodes = 0;
    const decode = AudioContext.prototype.decodeAudioData;
    // biome-ignore lint/suspicious/noExplicitAny: wrapping a overloaded DOM method
    AudioContext.prototype.decodeAudioData = function (this: AudioContext, ...args: any[]) {
      // biome-ignore lint/suspicious/noExplicitAny: as above
      return (decode as any).apply(this, args).then((buf: AudioBuffer) => {
        (buf as unknown as { pack: number }).pack = ++window.__decodes;
        return buf;
      });
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: []) {
      window.__plays.push((this.buffer as unknown as { pack?: number } | null)?.pack ?? 0);
      return start.apply(this, args);
    };
  });
});

const plays = (page: Page) => page.evaluate(() => window.__plays.length);

async function setTypingSound(page: Page, daemon: Daemon, typingSound: string): Promise<void> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const res = await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, typingSound } });
  expect(res.status()).toBe(204);
}

async function openPalette(page: Page): Promise<void> {
  await page.locator('#settings-btn').click();
  await expect(page.locator('#palette-input')).toBeFocused();
}

test.afterEach(async ({ page, daemon }) => setTypingSound(page, daemon, 'cherry-mx-black-pbt'));

test('typing in the palette sounds, and app shortcuts stay silent', async ({ page, daemon }) => {
  await setTypingSound(page, daemon, 'cherry-mx-black-pbt');
  await openApp(page, daemon);
  await openPalette(page);
  // The first keys may only start the pack's download; the rest sound.
  await expect
    .poll(async () => {
      const before = await plays(page);
      await page.keyboard.type('abc');
      return (await plays(page)) - before;
    })
    .toBeGreaterThan(0);

  await page.waitForTimeout(300);
  const before = await plays(page);
  await page.keyboard.press('Control+Shift+BracketRight'); // next tab
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+KeyK' : 'Control+Shift+KeyK'); // the palette's own shortcut
  await page.keyboard.press('Shift'); // a lone modifier
  await page.waitForTimeout(300);
  expect(await plays(page)).toBe(before);
});

test('with typing sound off, nothing plays', async ({ page, daemon }) => {
  await setTypingSound(page, daemon, 'off');
  await openApp(page, daemon);
  await openPalette(page);
  await page.keyboard.type('abc');
  await page.keyboard.press('ArrowDown');
  await page.waitForTimeout(300);
  expect(await plays(page)).toBe(0);
});

test('the palette plays the pack it is previewing', async ({ page, daemon }) => {
  await setTypingSound(page, daemon, 'cherry-mx-black-pbt');
  await openApp(page, daemon);
  await openPalette(page);
  await page.keyboard.type('typing sound');
  await page.keyboard.press('Enter');
  await expect(page.locator('#palette [data-slot="command-item"]', { hasText: 'Holy Panda' })).toBeVisible();
  // Cherry MX Black, the saved pack, has loaded and sounded before Holy Panda is asked for.
  await expect.poll(() => page.evaluate(() => window.__decodes > 0 && window.__plays.length > 0)).toBe(true);
  const decoded = await page.evaluate(() => window.__decodes);
  // Highlight Holy Panda (its highlight previews it, which also loads it).
  await page.locator('#palette [data-slot="command-item"]', { hasText: 'Holy Panda' }).hover();
  await expect(page.locator('#palette [data-slot="command-item"][data-highlighted]', { hasText: 'Holy Panda' })).toBeVisible();
  await expect.poll(() => page.evaluate((d) => window.__plays.some((p) => p > d), decoded)).toBe(true);
  await page.waitForTimeout(500);

  await page.evaluate(() => {
    window.__plays = [];
  });
  await page.keyboard.press('ArrowLeft'); // moves the caret, so the highlight stays
  await expect.poll(() => page.evaluate(() => window.__plays.length)).toBeGreaterThan(0);
  const packs = await page.evaluate(() => window.__plays);
  expect(packs.every((p) => p > decoded)).toBe(true);
});
