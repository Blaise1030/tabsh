/**
 * Record the terminal's mic (voice input S2) for its PR: a demo, and the
 * terminal's bottom-right corner in a dark and a light theme.
 *   cd web && npm run build:dev && cd .. && cargo build --locked
 *   cd web && npx tsx scripts/record-voice-terminal-demo.ts            # demo .webm and .gif
 *   cd web && npx tsx scripts/record-voice-terminal-demo.ts shots after # or `before`, on a build without the mic
 * Headless Chromium has no speech service, so a scripted fake recognizer
 * stands in (as in e2e/voice.spec.ts): `window.__voice` says what it hears.
 */
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Browser, chromium, expect, type Locator, type Page } from '@playwright/test';
import { type Daemon, startDaemon } from '../e2e/daemon.ts';
import { openApp, setOnboarded } from '../e2e/fixture.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT_DIR = path.join(ROOT, 'docs/superpowers/demos');
const SLUG = '2026-12-09-voice-input-terminal';
const VP = { width: 960, height: 540 };

type Script = { mode: 'transcript' | 'silent' | 'not-allowed'; text?: string };

// Plain JS, not a function: tsx's transpile adds helpers the page doesn't have.
const FAKE_RECOGNIZER = `(() => {
  window.__voice = { mode: 'silent' };
  const later = (fn) => setTimeout(fn, 200);
  class FakeRecognition {
    continuous = false;
    interimResults = true;
    onresult = null;
    onerror = null;
    onend = null;
    script = { mode: 'silent' };
    start() {
      this.script = { ...window.__voice };
      if (this.script.mode === 'not-allowed')
        later(() => {
          this.onerror?.({ error: 'not-allowed' });
          this.onend?.({});
        });
    }
    stop() {
      later(() => {
        if (this.script.mode === 'transcript') {
          const result = Object.assign([{ transcript: this.script.text ?? '' }], { isFinal: true });
          this.onresult?.({ resultIndex: 0, results: [result] });
        }
        this.onend?.({});
      });
    }
    abort() {}
  }
  for (const name of ['SpeechRecognition', 'webkitSpeechRecognition'])
    Object.defineProperty(window, name, { value: FakeRecognition, configurable: true, writable: true });
})();`;
const installFakeRecognizer = { content: FAKE_RECOGNIZER };

const script = (page: Page, s: Script) =>
  page.evaluate((s) => {
    (window as unknown as { __voice: Script }).__voice = s;
  }, s);

async function setTheme(page: Page, daemon: Daemon, theme: string) {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, theme } });
}

// A cursor, click ripples and caption pills: headless Chromium draws none.
async function installChrome(page: Page) {
  await page.addStyleTag({
    content: `
      #demo-cap { position: fixed; z-index: 2147483000; left: 50%; top: 18px; translate: -50% 0;
        max-width: 92vw; padding: 9px 16px; border-radius: 999px; background: rgb(12 12 13 / 90%);
        color: #ededed; border: 1px solid #2e2e33; font: 500 15px/1.35 ui-sans-serif, system-ui, sans-serif;
        opacity: 0; transition: opacity .25s ease; pointer-events: none; box-shadow: 0 10px 34px #0008; }
      #demo-cap.on { opacity: 1; }
      #demo-cursor { position: fixed; z-index: 2147482999; width: 12px; height: 12px; left: 480px; top: 300px;
        border-radius: 50%; background: #fff; border: 2px solid #111; box-shadow: 0 2px 10px #0008;
        pointer-events: none; transition: left .45s cubic-bezier(.2,.8,.2,1), top .45s cubic-bezier(.2,.8,.2,1); }
      .demo-ripple { position: fixed; z-index: 2147482998; width: 18px; height: 18px; margin: -9px 0 0 -9px;
        border-radius: 50%; border: 2px solid #ededed; pointer-events: none; animation: demo-rip .45s ease-out forwards; }
      @keyframes demo-rip { from { scale: .5; opacity: .9 } to { scale: 2.4; opacity: 0 } }`,
  });
  await page.evaluate(() => {
    for (const id of ['demo-cap', 'demo-cursor']) {
      const el = document.createElement('div');
      el.id = id;
      document.body.append(el);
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

async function click(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('no box');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.evaluate(
    ({ x, y }) => {
      const c = document.getElementById('demo-cursor');
      // Its top-left at the point, so it doesn't hide what it clicks.
      if (c) Object.assign(c.style, { left: `${x + 4}px`, top: `${y + 4}px` });
    },
    { x, y },
  );
  await page.waitForTimeout(500);
  await page.evaluate(
    ({ x, y }) => {
      const d = document.createElement('div');
      d.className = 'demo-ripple';
      Object.assign(d.style, { left: `${x}px`, top: `${y}px` });
      document.body.append(d);
      setTimeout(() => d.remove(), 500);
    },
    { x, y },
  );
  await page.mouse.click(x, y);
  await page.waitForTimeout(300);
}

const terminal = (page: Page) => page.locator('#terms .term.active');
const mic = (page: Page) => terminal(page).getByRole('button', { name: /^(Dictate|Stop dictation)$/ });

async function demo(browser: Browser, daemon: Daemon) {
  const rawDir = await mkdtemp(path.join(tmpdir(), 'tabsh-demo-vid-'));
  const context = await browser.newContext({ viewport: VP, deviceScaleFactor: 1, recordVideo: { dir: rawDir, size: VP } });
  const started = Date.now();
  const page = await context.newPage();
  await page.addInitScript(installFakeRecognizer);
  await setTheme(page, daemon, 'one-dark');
  await openApp(page, daemon);
  await expect(mic(page)).toBeVisible();
  await page.waitForTimeout(1500); // the shell's prompt
  await installChrome(page);
  const from = (Date.now() - started) / 1000;

  await caption(page, 'A terminal now has a mic, bottom right');
  await page.waitForTimeout(1500);
  await script(page, { mode: 'transcript', text: 'git log --oneline\n-5' });
  await click(page, mic(page));
  await caption(page, 'Speak, then click it again to stop');
  await expect(mic(page)).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(1800);
  await click(page, mic(page));
  await expect(mic(page)).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(400);
  await caption(page, 'The words land on the prompt as one line, not run');
  await page.waitForTimeout(2500);

  await script(page, { mode: 'not-allowed' });
  await caption(page, 'A blocked microphone says so beside the button');
  await click(page, mic(page));
  await expect(terminal(page).getByRole('alert')).toBeVisible();
  await page.waitForTimeout(2200);
  await script(page, { mode: 'silent' });
  await caption(page, 'until the next click');
  await click(page, mic(page));
  await expect(terminal(page).getByRole('alert')).toHaveCount(0);
  await page.waitForTimeout(1000);
  await click(page, mic(page));
  await page.waitForTimeout(1200);
  await caption(page, null);
  await page.waitForTimeout(400);

  await context.close();
  const raw = await page.video()?.path();
  if (!raw) throw new Error('no video');
  const base = path.join(OUT_DIR, SLUG);
  const ff = (args: string[]) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from), '-i', raw, ...args]);
  ff(['-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-an', `${base}.webm`]);
  ff(['-vf', 'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse', `${base}.gif`]);
  await rm(rawDir, { recursive: true, force: true });
  console.log('wrote', `${base}.webm`, `${base}.gif`);
}

// The terminal's bottom-right corner, where the mic sits, in each theme.
async function shots(browser: Browser, daemon: Daemon, when: string) {
  for (const [look, theme] of [
    ['dark', 'one-dark'],
    ['light', 'github-light'],
  ]) {
    const page = await browser.newPage({ viewport: VP, deviceScaleFactor: 2 });
    await page.addInitScript(installFakeRecognizer);
    await setTheme(page, daemon, theme);
    await openApp(page, daemon);
    await expect(terminal(page)).toBeVisible();
    await page.waitForTimeout(1500);
    const box = await terminal(page).boundingBox();
    if (!box) throw new Error('no terminal');
    const clip = { x: box.x + box.width - 360, y: box.y + box.height - 90, width: 360, height: 90 };
    const file = path.join(OUT_DIR, `${SLUG}-terminal-${when}-${look}.png`);
    await page.screenshot({ path: file, clip });
    console.log('wrote', file);
    await page.close();
  }
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  const daemon = await startDaemon();
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await setOnboarded(page, daemon, true);
    await page.close();
    if (process.argv[2] === 'shots') await shots(browser, daemon, process.argv[3] ?? 'after');
    else await demo(browser, daemon);
  } finally {
    await browser.close().catch(() => undefined);
    await daemon.cleanup();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
