/**
 * Before/after screenshots and the demo for #416 (Files changed: a gap between file
 * headers, files start closed, and Expand all / Collapse all), against a fake `gh`.
 *   cd web && npm run build:dev && cd .. && cargo build --locked
 *   cd web && npx tsx scripts/shot-files-changed-closed.ts after   # shots + demo
 *   cd web && npx tsx scripts/shot-files-changed-closed.ts before  # shots only, on main's build
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Browser, chromium, type Locator, type Page } from '@playwright/test';
import { type Daemon, startDaemon } from '../e2e/daemon.ts';
import { openApp, setOnboarded } from '../e2e/fixture.ts';
import { runCli } from '../e2e/helpers/cli.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'docs/superpowers/demos');
const SLUG = '2026-12-10-files-changed-closed';
const VP = { width: 1280, height: 760 };
const mode = process.argv[2] === 'before' ? 'before' : 'after';

const PRS: [number, string, string][] = [[416, 'OPEN', 'feat(panel): files changed start closed, with a gap']];
const DIFF = `diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -1,2 +1,2 @@
 # tabsh
-Diffs open.
+Diffs closed until asked for.
diff --git a/docs/architecture.md b/docs/architecture.md
--- a/docs/architecture.md
+++ b/docs/architecture.md
@@ -1,2 +1,2 @@
 # Architecture
-Every file starts open.
+Every file starts closed.
diff --git a/web/e2e/worktree.spec.ts b/web/e2e/worktree.spec.ts
--- a/web/e2e/worktree.spec.ts
+++ b/web/e2e/worktree.spec.ts
@@ -1,2 +1,3 @@
 import { test } from './fixture.ts';
+test('files start closed', () => {});
 export {};
diff --git a/web/src/app/panel/model.ts b/web/src/app/panel/model.ts
--- a/web/src/app/panel/model.ts
+++ b/web/src/app/panel/model.ts
@@ -1,2 +1,3 @@
 export const LIST = 'files';
+export const fileOpen = (choice: boolean | undefined): boolean => choice ?? false;
 export default LIST;
diff --git a/web/src/app/panel/pr.tsx b/web/src/app/panel/pr.tsx
--- a/web/src/app/panel/pr.tsx
+++ b/web/src/app/panel/pr.tsx
@@ -1,3 +1,3 @@
 import { For } from 'solid-js';
-const GAP = 'flex-col';
+const GAP = 'flex-col gap-1';
 export default GAP;
`;

function fakeGh(dir: string): string {
  const gh = path.join(dir, 'fake-gh');
  const views = PRS.map(
    ([n, state, title]) =>
      `  'pr view ${n}') echo '{"state":"${state}","url":"https://github.com/example/repo/pull/${n}","number":${n},"title":"${title.replace(/'/g, "'\\''")}","headRefName":"b${n}","baseRefName":"main","headRefOid":"abc"}'; exit 0;;`,
  ).join('\n');
  writeFileSync(path.join(dir, 'diff'), DIFF);
  writeFileSync(
    gh,
    `#!/bin/sh
for last; do :; done
if [ "$1" = auth ]; then exit 0; fi
n=\${last#https://github.com/example/repo/pull/}
n=\${n%/}
if [ "$1 $2 $3 $4" = 'pr view --json body' ]; then echo '{"body":"Rows are two lines."}'; exit 0; fi
case "$1 $2 $n" in
${views}
  'pr diff '*) cat '${dir}/diff'; exit 0;;
esac
echo 'GraphQL: Could not resolve to a PullRequest' >&2
exit 1
`,
  );
  execFileSync('chmod', ['+x', gh]);
  return gh;
}

async function setTheme(page: Page, daemon: Daemon, scheme: 'dark' | 'light') {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, theme: 'tabsh' } });
  await page.emulateMedia({ colorScheme: scheme });
}

async function newCard(page: Page, daemon: Daemon, name: string, cwd: string, prs: number[]): Promise<string> {
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { name, cwd },
  });
  const { id } = (await made.json()) as { id: string };
  for (const n of prs) await runCli(daemon, ['pr', 'add', `https://github.com/example/repo/pull/${n}`], id);
  return id;
}

async function shots(browser: Browser, daemon: Daemon, one: string) {
  for (const scheme of ['dark', 'light'] as const) {
    const page = await browser.newPage({ viewport: VP, deviceScaleFactor: 2 });
    await setTheme(page, daemon, scheme);
    await openApp(page, daemon);
    await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${one}&panel=pr#token=${daemon.token}`);
    const files = page.locator('#pr').getByRole('list', { name: /^Changed files in #/ });
    await files.locator(':scope > li').nth(4).waitFor({ timeout: 20_000 });
    if (mode === 'before') await files.locator('[data-line]').first().waitFor({ timeout: 20_000 });
    await page.waitForTimeout(500);
    await page.mouse.move(0, 0);
    // The bar (Split | Stacked, the count) and the list under it.
    await files.locator('xpath=..').screenshot({ path: path.join(OUT, `${SLUG}-files-changed-${mode}-${scheme}.png`) });
    await page.close();
  }
}

async function demo(browser: Browser, daemon: Daemon, several: string) {
  const rawDir = await mkdtemp(path.join(tmpdir(), 'tabsh-demo-vid-'));
  const context = await browser.newContext({ viewport: VP, deviceScaleFactor: 1, recordVideo: { dir: rawDir, size: VP } });
  const page = await context.newPage();
  const started = Date.now();
  await setTheme(page, daemon, 'dark');
  await openApp(page, daemon);
  await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${several}&panel=pr#token=${daemon.token}`);
  const files = page.locator('#pr').getByRole('list', { name: /^Changed files in #/ });
  await files.locator(':scope > li').nth(4).waitFor({ timeout: 20_000 });
  // The login shell's profile sets its own prompt: replace it before the cut starts.
  await page.mouse.click(300, 200);
  await page.keyboard.type("PS1='$ '; clear\n");
  await page.waitForTimeout(800);
  await page.addStyleTag({
    content: `#demo-cap{position:fixed;z-index:2147483000;left:50%;bottom:22px;translate:-50% 0;padding:10px 18px;border-radius:999px;background:rgb(12 12 13/88%);color:#ededed;border:1px solid #2e2e33;font:500 16px/1.35 ui-sans-serif,system-ui,sans-serif;opacity:0;transition:opacity .25s;pointer-events:none}#demo-cap.on{opacity:1}#demo-cursor{position:fixed;z-index:2147482999;width:18px;height:18px;margin:-2px 0 0 -2px;border-radius:50%;background:#fff;border:2px solid #111;box-shadow:0 2px 10px #0008;pointer-events:none;transition:left .35s cubic-bezier(.2,.8,.2,1),top .35s cubic-bezier(.2,.8,.2,1)}`,
  });
  await page.evaluate(() => {
    for (const id of ['demo-cap', 'demo-cursor']) {
      const d = document.createElement('div');
      d.id = id;
      document.body.append(d);
    }
  });
  const from = (Date.now() - started) / 1000;
  const caption = (t: string | null) =>
    page.evaluate((t) => {
      const c = document.getElementById('demo-cap');
      if (c) {
        c.textContent = t ?? '';
        c.classList.toggle('on', !!t);
      }
    }, t);
  const point = async (target: Locator, click: boolean) => {
    const b = await target.boundingBox();
    if (!b) throw new Error('no box');
    const x = b.x + b.width / 2;
    const y = b.y + Math.min(12, b.height / 2);
    await page.evaluate(
      ({ x, y }) => {
        const c = document.getElementById('demo-cursor');
        if (c) Object.assign(c.style, { left: `${x}px`, top: `${y}px` });
      },
      { x, y },
    );
    await page.waitForTimeout(400);
    if (click) await page.mouse.click(x, y);
    else await page.mouse.move(x, y);
    await page.waitForTimeout(500);
  };
  const chevron = (file: string) => page.getByRole('button', { name: `Diff of ${file}`, exact: true });
  const all = (name: string) => page.locator('#pr').getByRole('button', { name, exact: true });
  await caption('Every file starts closed, each header on its own');
  await page.waitForTimeout(2400);
  await caption('A chevron opens one file');
  await point(chevron('web/src/app/panel/model.ts'), true);
  await page.locator('#pr [data-line]').first().waitFor({ timeout: 20_000 });
  await page.waitForTimeout(1600);
  await caption('Expand all opens every file');
  await point(all('Expand all files'), true);
  await page.waitForTimeout(2000);
  await caption('Now it reads Collapse all, and closes them again');
  await point(all('Collapse all files'), true);
  await page.waitForTimeout(1800);
  await caption(null);
  await page.waitForTimeout(300);
  await context.close();
  const raw = await page.video()?.path();
  if (!raw) throw new Error('no video');
  const base = path.join(OUT, SLUG);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(from), '-i', raw, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-an', `${base}.webm`]);
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-ss',
    String(from),
    '-i',
    raw,
    '-vf',
    'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse',
    `${base}.gif`,
  ]);
  await rm(rawDir, { recursive: true, force: true });
}

async function main() {
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-shot-gh-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-shot-')));
  const home = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-shot-home-')));
  // A neutral shell prompt in the recording: /bin/sh, a scratch HOME, `$ `.
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGh(ghDir), SHELL: '/bin/sh', HOME: home, PS1: '$ ' } });
  const browser = await chromium.launch({ headless: true });
  try {
    await mkdir(OUT, { recursive: true });
    const setup = await browser.newPage();
    await setOnboarded(setup, daemon, true);
    const one = await newCard(setup, daemon, 'Files changed', folder, [416]);
    await setup.close();
    await shots(browser, daemon, one);
    if (mode === 'after') await demo(browser, daemon, one);
    console.log('wrote', mode);
  } finally {
    await browser.close().catch(() => undefined);
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
    rmSync(home, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
