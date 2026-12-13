/**
 * Record the factory autostart's slice 2 (#483): a supervised loop is killed, its row says why and
 * when it retries, then it runs again by itself.
 *   cd web && npm run build:dev && cd .. && cargo build --locked
 *   cd web && node scripts/record-factory-restart-demo.ts
 * SHOWIT points at the showit skill's showit.ts (cursor, clicks, captions).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { startDaemon } from '../e2e/daemon.ts';
import { setOnboarded } from '../e2e/fixture.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../..');
const OUT = path.join(ROOT, 'docs/superpowers/demos/2026-12-13-factory-restart');
const SHOWIT = process.env.SHOWIT ?? path.join(homedir(), '.claude/skills/showit/showit.ts');
const BIN = path.join(ROOT, 'target/debug/tabsh');
const FAKE_GH = path.join(here, '../e2e/helpers/fake-gh.py');
const FAKE_AGENT = path.join(here, '../e2e/helpers/fake-factory-agent.py');
const ROLES = ['request', 'spec', 'plan', 'building', 'verifying', 'awaiting-approval', 'approved', 'ready', 'in-review', 'blocked'];
const VP = { width: 1280, height: 720 };

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@t.t', ...args], { cwd, encoding: 'utf8' });

async function main() {
  const { Demo } = await import(SHOWIT);
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-demo-483-')));
  const remotes = path.join(root, 'remotes');
  const bare = path.join(remotes, 'acme/lib.git');
  mkdirSync(path.dirname(bare), { recursive: true });
  git(remotes, 'init', '-q', '--bare', '-b', 'main', bare);
  const seed = path.join(root, 'seed');
  mkdirSync(seed);
  git(seed, 'clone', '-q', bare, '.');
  git(seed, 'checkout', '-q', '-b', 'main');
  writeFileSync(path.join(seed, 'README.md'), 'hello\n');
  git(seed, 'add', '.');
  git(seed, 'commit', '-qm', 'init');
  git(seed, 'push', '-q', 'origin', 'main');
  const home = path.join(root, 'home');
  for (const s of ['shipit', 'buildit']) mkdirSync(path.join(home, '.claude/skills', s), { recursive: true });
  const env = {
    TABSH_GH: FAKE_GH,
    TABSH_BIN: BIN,
    TABSH_FACTORY_AGENT: `python3 ${FAKE_AGENT} {prompt}`,
    TABSH_FACTORY_POLL_SECS: '2',
    FAKE_GH_STATE: path.join(root, 'gh-state.json'),
    FAKE_GH_REMOTES: remotes,
    HOME: home,
  };
  const admin = (...args: string[]) =>
    execFileSync(FAKE_GH, ['__admin__', '--repo', 'acme/lib', ...args], { env: { ...process.env, ...env } });
  admin('set-user-repos', JSON.stringify([{ full_name: 'acme/lib', private: true, permissions: { push: true } }]));
  admin('set-labels', ...ROLES.map((r) => `tabsh:factory:${r}`));

  const daemon = await startDaemon({ env });
  const browser = await chromium.launch();
  const rawDir = mkdtempSync(path.join(tmpdir(), 'tabsh-demo-raw-'));
  try {
    const context = await browser.newContext({
      viewport: VP,
      deviceScaleFactor: 1,
      colorScheme: 'dark',
      reducedMotion: 'no-preference',
      recordVideo: { dir: rawDir, size: VP },
    });
    const started = Date.now();
    const page = await context.newPage();
    await setOnboarded(page, daemon, true);
    const headers = { Authorization: `Bearer ${daemon.token}` };
    const settings = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...settings, welcomeSeen: true } });
    const state = async () =>
      (
        (await (await page.request.get(`${daemon.baseUrl}/api/factory`, { headers })).json()) as {
          repos: Array<{ repo: string; state: string }>;
        }
      ).repos.find((r) => r.repo === 'acme/lib')?.state;
    const until = async (want: string) => {
      for (let i = 0; i < 200 && (await state()) !== want; i++) await page.waitForTimeout(100);
    };
    const kill = () => {
      const pid = execFileSync('pgrep', ['-P', String(daemon.pid), '-f', 'factory --supervised'], { encoding: 'utf8' })
        .split('\n')
        .filter(Boolean)[0];
      process.kill(Number(pid), 'SIGKILL');
    };
    // Staging: add acme/lib, let it run, and kill it once, so the next wait is 10 s.
    await page.request.post(`${daemon.baseUrl}/api/factory/repos`, {
      headers: { ...headers, Origin: daemon.baseUrl },
      data: { repo: 'acme/lib', create_labels: false },
    });
    await until('running');
    kill();
    await until('stopped');
    await until('running');
    await page.goto(`${daemon.baseUrl}/app/factory/#token=${daemon.token}`);
    const row = page.locator('#factory-list .factory-item[data-repo="acme/lib"]');
    await row.locator('.factory-row-polled').waitFor();
    const from = (Date.now() - started) / 1000;

    const demo = new Demo(page);
    await demo.caption('acme/lib was added on the page: the daemon runs its factory');
    await demo.zoomTo(row, { scale: 2 });
    await demo.pause(1800);
    await demo.caption('Its loop is killed');
    kill();
    await row.locator('.factory-row-retry-at').waitFor({ timeout: 10_000 });
    await demo.caption('The row says why it stopped, and when it tries again');
    await demo.pause(3500);
    await demo.caption('The daemon starts it again by itself');
    await row.locator('.factory-row-retry-at').waitFor({ state: 'detached', timeout: 20_000 });
    await demo.pause(2000);
    await demo.caption(null);
    await demo.zoomOut();
    await demo.pause(800);

    await context.close();
    const raw = await page.video()?.path();
    if (!raw) throw new Error('no video');
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(from), '-i', raw, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-an', `${OUT}.webm`]);
    execFileSync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-ss',
      String(from),
      '-i',
      raw,
      '-vf',
      'fps=12,scale=960:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse',
      `${OUT}.gif`,
    ]);
    console.log('wrote', `${OUT}.webm`, `${OUT}.gif`);
  } finally {
    await browser.close().catch(() => undefined);
    await daemon.cleanup();
    await rm(rawDir, { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
