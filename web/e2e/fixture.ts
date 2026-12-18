// The e2e fixtures: a daemon per worker, plus the helpers every spec uses.
// The conventions (selectors, typing, auth) live in web/e2e/README.md.
import { execFileSync } from 'node:child_process';
import {
  chmodSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test as base, expect, type Page } from '@playwright/test';
import { startDaemon, type Daemon } from './daemon.ts';
import { installTerminalSpy } from './term.ts';

// `fake-agent` on PATH: the worker daemon sets `TABSH_TEST_ACP=1`, which
// stores this command on a UI card instead of the provider's real ACP line.
function installFakeAgent(): string {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-fake-acp-')));
  const src = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fake-agent.py');
  const dest = path.join(dir, 'fake-agent');
  writeFileSync(dest, readFileSync(src));
  chmodSync(dest, 0o755);
  return dir;
}

// A Solid dev diagnostic: `[STRICT_READ_UNTRACKED] …`, `[REACTIVE_WRITE_IN_OWNED_SCOPE] …`,
// each code's guide under docs.solidjs.com. Only a development build prints
// them (`npm run build:dev`); the production build (`npm run build`, what releases embed) is silent.
export function isSolidDiagnostic(text: string): boolean {
  return /^\[[A-Z][A-Z0-9_]{3,}\]/.test(text.trimStart()) || text.includes('docs.solidjs.com/reference/solid-js/diagnostics');
}

// The Solid diagnostics a page logs or throws, as they come.
export function watchSolidDiagnostics(page: Page): string[] {
  const found: string[] = [];
  page.on('console', (m) => {
    if ((m.type() === 'warning' || m.type() === 'error') && isSolidDiagnostic(m.text())) found.push(m.text());
  });
  page.on('pageerror', (e) => {
    if (isSolidDiagnostic(`${e.message}\n${e.stack ?? ''}`)) found.push(e.message);
  });
  return found;
}

// One daemon — its own port and its own empty state dir — per worker, so
// specs never see each other's tabs. Tests within a worker run one at a time.
// (The second generic types worker-scoped fixtures; tests still get `daemon`.)
const test = base.extend<
  { project: string; crowd: string; twins: { alpha: string; beta: string }; terminalSpy: void; solidClean: void; freshTags: void },
  { daemon: Daemon }
>({
  // Fail any spec whose page logs a Solid dev warning or error, or throws one.
  // Auto: every spec gets it.
  solidClean: [
    async ({ page }, use) => {
      const found = watchSolidDiagnostics(page);
      await use();
      expect(found, 'Solid dev diagnostics logged by the page').toEqual([]);
    },
    { auto: true },
  ],
  // Tags live in the daemon, which a worker's specs share: each spec starts
  // with none, as it did when they lived in its fresh browser.
  freshTags: [
    async ({ daemon, request }, use) => {
      const headers = { Authorization: `Bearer ${daemon.token}` };
      const list = await request.get(`${daemon.baseUrl}/api/sessions?scope=all`, { headers });
      for (const s of (await list.json()) as { id: string; tags?: string[] }[]) {
        if (!s.tags?.length) continue;
        await request.put(`${daemon.baseUrl}/api/sessions/${s.id}/tags`, { headers, data: { tags: [] } });
      }
      await use();
    },
    { auto: true },
  ],
  // Record every xterm the page opens so termText() can read its buffer.
  // Auto: every spec gets it, even ones that only use tabs.
  terminalSpy: [
    async ({ page }, use) => {
      await page.addInitScript(installTerminalSpy);
      await use();
    },
    { auto: true },
  ],
  // A git project for the file explorer: a README, `src/main.rs`, an ignored
  // `target/`, an empty `docs/`, a dotfile, a file whose name is markup, and one whose name has a space
  // and a quote.
  // The path is the real one (the tmp dir is a symlink on macOS).
  project: async ({}, use) => {
    const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-project-')));
    execFileSync('git', ['init', '-q'], { cwd: dir });
    mkdirSync(path.join(dir, 'src'));
    mkdirSync(path.join(dir, 'target'));
    mkdirSync(path.join(dir, 'docs'));
    writeFileSync(path.join(dir, 'README.md'), '# project\n');
    writeFileSync(path.join(dir, 'src/main.rs'), 'fn main() {}\n');
    writeFileSync(path.join(dir, '.gitignore'), 'target/\n');
    writeFileSync(path.join(dir, 'target/junk.txt'), 'junk\n');
    writeFileSync(path.join(dir, '.env.example'), 'A=1\n');
    writeFileSync(path.join(dir, "my file's notes.md"), 'notes\n');
    writeFileSync(path.join(dir, '<img src=x onerror=alert(1)>.txt'), 'x\n');
    await use(dir);
    rmSync(dir, { recursive: true, force: true });
  },
  // Two git projects side by side, for a tab that moves between them: `alpha`
  // holds `alpha.md`; `beta` holds `beta.md` and `docs/guide.md`.
  twins: async ({}, use) => {
    const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-twins-')));
    const make = (name: string, files: Record<string, string>) => {
      const root = path.join(dir, name);
      mkdirSync(root);
      execFileSync('git', ['init', '-q'], { cwd: root });
      for (const [file, text] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
        writeFileSync(path.join(root, file), text);
      }
      return root;
    };
    const alpha = make('alpha', { 'alpha.md': '# alpha\n' });
    const beta = make('beta', { 'beta.md': '# beta\n', 'docs/guide.md': '# guide\n' });
    await use({ alpha, beta });
    rmSync(dir, { recursive: true, force: true });
  },
  // A directory outside any repo with more files than the explorer lists.
  // Read only, so global-setup.ts makes it once per run: making it here,
  // while the other worker runs, delayed that worker's file events.
  crowd: async ({}, use) => {
    const dir = process.env.TABSH_E2E_CROWD;
    if (!dir) throw new Error('no crowd directory: run through playwright.config.ts, whose global setup makes it');
    await use(dir);
  },
  daemon: [
    async ({}, use) => {
      const binDir = installFakeAgent();
      try {
        const daemon = await startDaemon({
          env: {
            TABSH_TEST_ACP: '1',
            PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}`,
          },
        });
        await use(daemon);
        await daemon.cleanup();
      } finally {
        rmSync(binDir, { recursive: true, force: true });
      }
    },
    { scope: 'worker' },
  ],
});

export { test, expect };
export { termCellPoint, termCols, termLines, termScroll, termText } from './term.ts';

// Pair the page with the daemon and wait for the app: the token rides in the
// URL fragment, exactly as in the link the daemon prints, and the page clears
// it from the address bar before talking to the API.
// On a phone (`phone: true`) the app opens on the board, its first terminal in the drawer.
export async function openApp(page: Page, daemon: Daemon, { phone = false } = {}): Promise<void> {
  // The daemon outlives a spec, and so does its saved `welcomeSeen`: a spec
  // that leaves the tour unseen would meet the welcome dialog instead of the
  // app. Start every spec with the tour seen, and the panel allowed to show (`panelOpen`).
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  // Desktop specs drive the terminal workspace, whose board is columns by
  // default here. Phone specs start on the board, where list is the default.
  const wantedLayout = phone ? 'list' : 'columns';
  if (now.welcomeSeen !== true || now.boardLayout !== wantedLayout || now.panelOpen === false) {
    const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: { ...now, welcomeSeen: true, boardLayout: wantedLayout, panelOpen: true },
    });
    expect(put.status()).toBe(204);
  }
  // The board is home now; the terminal workspace is a legacy link, which is
  // still the shortest way for a spec to drive a full tab strip.
  const url = phone ? `${daemon.baseUrl}/app/` : `${daemon.baseUrl}/app/?view=terms`;
  await page.goto(`${url}#token=${daemon.token}`);
  if (phone) {
    await expect(page.locator('#frame.in-drawer #terms .term.active .xterm-screen')).toBeVisible();
    return;
  }
  await expect(page.locator('#tabs')).toBeVisible();
  // A fresh daemon has no sessions, so the app opens its first terminal by
  // itself once paired (main.ts). Waiting for it means the page is settled:
  // newTab's count math starts from a known place.
  await expect(page.locator('#tabs .tab').first()).toBeVisible();
}

// Opens Explorer, Terminal or Pull request in the panel. Under 800px the Panel
// button is a menu of them. Wider, it shows the panel: an empty one lists them, and
// one with tabs has them on its + menu.
export async function openInPanel(page: Page, name: string): Promise<void> {
  const button = page.getByRole('button', { name: 'Panel', exact: true }).locator('visible=true');
  if ((await button.getAttribute('aria-haspopup')) !== null) {
    await button.click();
    await page.getByRole('menuitem', { name, exact: true }).click();
    return;
  }
  const panel = page.locator('#panel');
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
  await expect(panel).toBeVisible();
  const empty = panel.getByRole('navigation', { name: 'Open in panel' });
  if (await empty.isVisible()) {
    await empty.getByRole('button', { name, exact: true }).click();
    return;
  }
  await panel.getByRole('button', { name: 'Add panel tab', exact: true }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}

// Panel, then Explorer: the Explorer tab opens in the panel and is selected. The
// Panel button is the one on show (the tab bar's in the terminal view, the
// drawer bar's beside the board). Returns once the tab is selected.
export async function openExplorer(page: Page): Promise<void> {
  await openInPanel(page, 'Explorer');
  await expect(page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('#explorer')).toBeVisible();
}

// The Explorer tab, picked again: back to the tree from a File tab it opened.
export async function showExplorer(page: Page): Promise<void> {
  await page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true }).click();
  await expect(page.locator('#explorer')).toBeVisible();
}

// The Explorer tab's ×: closes the tab, which is how a spec leaves it.
export async function closeExplorer(page: Page): Promise<void> {
  await page.locator('#panel').getByRole('button', { name: 'Close Explorer', exact: true }).click();
  await expect(page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true })).toHaveCount(0);
}

// Close every session, so a spec starts on a fresh shell, not one an earlier
// spec left mid-command on the shared daemon.
export async function dropSessions(page: Page, daemon: Daemon): Promise<void> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers });
  for (const s of (await list.json()) as { id: string }[]) {
    await page.request.delete(`${daemon.baseUrl}/api/sessions/${s.id}`, { headers });
  }
}

// Click "new terminal" and wait for the tab strip and the terminal itself;
// the shell's prompt arrives over the socket a moment later.
// The app opens its first terminal by itself (main.ts); this clicks "new
// terminal" and waits for one MORE tab, so the helper stays honest however
// many tabs are already open.
export async function newTab(page: Page): Promise<void> {
  const tabs = page.locator('#tabs .tab:not(.mirror)');
  const before = await tabs.count();
  // Scoped to the tabbar: the empty state has a second new-terminal button.
  await page.locator('.tabbar [data-new-session]').click();
  await expect(tabs).toHaveCount(before + 1);
  await expect(page.locator('#terms .term.active')).toBeVisible();
}

// Focus a terminal and type. Clicking the terminal focuses xterm's hidden
// textarea; page.keyboard then sends real key events through the page, the
// socket and the PTY.
// The agent's terminal, or with `'panel'` the selected one in the panel.
export async function typeInTerminal(page: Page, text: string, where: 'agent' | 'panel' = 'agent'): Promise<void> {
  await page.locator(where === 'panel' ? '#panel .term.active' : '#terms .term.active').click();
  await page.keyboard.type(text);
}

// Make the active tab's shell `cd` somewhere, and wait until it has: the
// command renames the tab (OSC 0) once the `cd` is done, the one DOM effect
// of shell output. `mark` must differ from the tab's current name.
export async function cdInTerminal(page: Page, dir: string, mark: string): Promise<void> {
  await expect(async () => {
    await typeInTerminal(page, '\u0003');
    await typeInTerminal(page, `cd '${dir}' && printf '\\033]0;${mark}\\007'`);
    await page.keyboard.press('Enter');
    await expect(page.locator('#tabs .tab:not(.mirror)[aria-selected="true"] span')).toHaveText(mark, { timeout: 2_000 });
  }).toPass({ timeout: 10_000 });
}

// Agent providers for specs, each named by its command, so the real agents
// never start.
export const TEST_PROVIDERS = ['true', 'touch launched', 'touch dragged'].map((command) => ({
  name: command,
  command,
  resume: '',
}));

// Sets the stored `boardOnboarded` flag and the test providers, keeping the
// other settings.
// Back to the terminal workspace from the board. The board is home now, so
// this follows the legacy `view=terms` link; the daemon reattaches the tabs.
export async function leaveBoard(page: Page): Promise<void> {
  const url = new URL(page.url());
  url.searchParams.set('view', 'terms');
  url.searchParams.delete('drawer');
  await page.goto(url.toString());
  await expect(page.locator('#board')).toBeHidden();
}

export async function setOnboarded(page: Page, daemon: Daemon, on: boolean): Promise<void> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const res = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: { ...now, boardOnboarded: on, providers: TEST_PROVIDERS },
  });
  expect(res.status()).toBe(204);
}
