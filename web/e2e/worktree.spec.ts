// Worktree cards, end to end: a card ticked Worktree starts in its own
// worktree on tabsh/<id>; a plain card lands in the repo root; a failed
// creation shows the git error in the dialog and leaves no card.
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import { startDaemon, type Daemon } from './daemon.ts';
import { expect, openApp, openInPanel, setOnboarded, termText, TEST_PROVIDERS, test, typeInTerminal } from './fixture.ts';
import { openCompose, pickAgent } from './helpers/new-card.ts';

const PRINT = 'pwd; git branch --show-current; echo';
const col = (page: Page, status: string) => page.locator(`#board .board-col[data-status="${status}"]`);
const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });

async function openArchived(page: Page): Promise<void> {
  const toggle = col(page, 'archived').locator('.col-toggle');
  if (await col(page, 'archived').evaluate((el) => el.classList.contains('folded'))) {
    await toggle.click();
  }
  await expect(col(page, 'archived').locator('.board-cards')).toBeVisible();
}

function makeRepo(): string {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-wt-repo-')));
  const git = (args: string[]) => execFileSync('git', args, { cwd: dir });
  git(['init', '-q', '-b', 'main']);
  git(['config', 'user.email', 't@t.t']);
  git(['config', 'user.name', 'T']);
  writeFileSync(path.join(dir, 'f.txt'), 'hi\n');
  git(['add', '.']);
  git(['commit', '-qm', 'init']);
  return dir;
}

async function setProviders(page: Page, daemon: Daemon): Promise<void> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const providers = [...TEST_PROVIDERS, { name: PRINT, command: PRINT, resume: '' }];
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, providers, boardOnboarded: true } });
}

// The board, its drawer closed. With the board already showing the drawer,
// closing it is enough: the Board button would switch the board's layout,
// and these specs read the column cards (#392: a list row shows less).
async function boardAlone(page: Page): Promise<void> {
  const close = page.locator('#drawer-close');
  if ((await page.locator('#frame').isVisible()) && !(await close.isVisible())) {
    await page.locator('#board-btn').click();
  }
  if (await close.isVisible()) await close.click();
  await expect(page.locator('#frame')).toBeHidden();
  await expect(page.locator('#board')).not.toContainClass('list');
}

async function fillDialog(page: Page, prompt: string, repo: string, worktree: boolean): Promise<void> {
  await openCompose(page, repo, 'In progress');
  await page.locator('#new-card textarea[name="prompt"]').fill(prompt);
  const toggle = page.locator('#new-card').getByRole('switch', { name: 'Worktree' });
  if (worktree) {
    await expect(toggle).toBeEnabled({ timeout: 10_000 });
    // The chip names no branch: the card's branch isn't known until it exists.
    await expect(page.locator('#new-card label').filter({ has: page.getByRole('switch', { name: 'Worktree' }) })).toHaveText('Worktree');
    await toggle.check();
  }
  await pickAgent(page, PRINT);
}

test.beforeEach(async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await setProviders(page, daemon);
});
test.afterEach(async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers });
  for (const s of (await list.json()) as { id: string }[]) {
    await page.request.delete(`${daemon.baseUrl}/api/sessions/${s.id}`, { headers });
  }
});

test('a worktree card starts in its worktree on its own branch', async ({ page, daemon }) => {
  const repo = makeRepo();
  try {
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Worktree one', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Worktree one')).toBeVisible();
    const id = await card(page, 'Worktree one').getAttribute('data-id');
    expect(id).toBeTruthy();
    await card(page, 'Worktree one').click();
    // The terminal wraps the long path, so compare with whitespace removed.
    const flat = async () => (await termText(page)).replace(/\s+/g, '');
    await expect.poll(flat, { timeout: 15_000 }).toContain(`/worktrees/${id}`);
    await expect.poll(() => termText(page), { timeout: 15_000 }).toContain(`tabsh/${id}`);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('a plain card in the same repo lands in the repo root', async ({ page, daemon }) => {
  const repo = makeRepo();
  try {
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Plain one', repo, false);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Plain one')).toBeVisible();
    await card(page, 'Plain one').click();
    await expect.poll(() => termText(page), { timeout: 15_000 }).toContain(repo);
    await expect.poll(() => termText(page), { timeout: 15_000 }).toContain('main');
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('a failed worktree creation shows the error and leaves no card', async ({ page }) => {
  const repo = makeRepo();
  const bad = await startDaemon();
  try {
    // {data_dir}/worktrees as a regular file: creation fails after insertion.
    writeFileSync(path.join(bad.dir, 'worktrees'), 'not a directory');
    await setOnboarded(page, bad, true);
    await setProviders(page, bad);
    await openApp(page, bad);
    await boardAlone(page);
    await fillDialog(page, 'Doomed one', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    const err = page.locator('#new-card .new-card-error');
    await expect(err).toBeVisible({ timeout: 10_000 });
    await expect(err).not.toHaveText('');
    await page.locator('#new-card').getByRole('button', { name: 'Close' }).filter({ visible: true }).click();
    await expect(card(page, 'Doomed one')).toHaveCount(0);
    const headers = { Authorization: `Bearer ${bad.token}` };
    const list = await page.request.get(`${bad.baseUrl}/api/sessions`, { headers });
    const sessions = (await list.json()) as { pending_prompt?: string | null }[];
    expect(sessions.filter((s) => s.pending_prompt === 'Doomed one')).toHaveLength(0);
  } finally {
    await bad.cleanup();
    rmSync(repo, { recursive: true, force: true });
  }
});

const PR_URL = 'https://github.com/example/repo/pull/42';
const visibleMenu = (page: Page) => page.getByRole('menu', { name: 'Card' });

function makeRepoWithOrigin(): { repo: string; bare: string } {
  const repo = makeRepo();
  const bare = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-wt-bare-')));
  execFileSync('git', ['init', '-q', '--bare'], { cwd: bare });
  execFileSync('git', ['remote', 'add', 'origin', bare], { cwd: repo });
  execFileSync('git', ['push', '-u', 'origin', 'main'], { cwd: repo });
  return { repo, bare };
}

function fakeGh(dir: string): { gh: string; log: string } {
  const log = path.join(dir, 'gh.log');
  const state = path.join(dir, 'gh-created');
  const gh = path.join(dir, 'fake-gh');
  writeFileSync(
    gh,
    `#!/bin/sh
{ echo ---; for a in "$@"; do echo "$a"; done; } >> '${log}'
if [ "$1" = pr ] && [ "$2" = create ]; then
  if [ -f '${state}' ]; then
    echo 'a pull request for branch "tabsh/x" already exists' >&2
    exit 1
  fi
  echo ${PR_URL}
  touch '${state}'
  exit 0
fi
if [ "$1" = pr ] && [ "$2" = view ]; then
  echo '{"state":"OPEN","url":"${PR_URL}","baseRefName":"main","headRefOid":"abc"}'
  exit 0
fi
exit 1
`,
  );
  execFileSync('chmod', ['+x', gh]);
  return { gh, log };
}

function ghCalls(logPath: string): string[][] {
  const text = readFileSync(logPath, 'utf8');
  // Keep empty argv entries (e.g. `--body` with an empty string): only drop
  // the trailing newline each call's echo leaves.
  return text
    .split('---\n')
    .filter((c) => c.length > 0)
    .map((c) => (c.endsWith('\n') ? c.slice(0, -1) : c).split('\n'));
}

async function openCreatePr(page: Page, target: ReturnType<typeof card>): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  await expect(target).toBeVisible();
  const box = await target.boundingBox();
  expect(box, 'card must be on screen to open its menu').toBeTruthy();
  // Near the top of the card so the tall menu still keeps Create PR on screen.
  await target.dispatchEvent('contextmenu', {
    clientX: box!.x + box!.width / 2,
    clientY: box!.y + 8,
    button: 2,
  });
  await expect(visibleMenu(page)).toBeVisible();
  const item = visibleMenu(page).getByRole('menuitem', { name: 'Create PR', exact: true });
  await item.evaluate((el: HTMLElement) => {
    el.scrollIntoView({ block: 'nearest' });
    el.click();
  });
}

test('Create PR shows a gh auth error on the card', async ({ page }) => {
  test.setTimeout(60_000);
  const { repo, bare } = makeRepoWithOrigin();
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-bad-')));
  const gh = path.join(ghDir, 'fake-gh');
  writeFileSync(
    gh,
    `#!/bin/sh\necho 'You are not logged into any GitHub hosts. Run gh auth login' >&2\nexit 1\n`,
  );
  execFileSync('chmod', ['+x', gh]);
  const daemon = await startDaemon({ env: { TABSH_GH: gh } });
  try {
    await setOnboarded(page, daemon, true);
    await setProviders(page, daemon);
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Broken gh card', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Broken gh card')).toBeVisible();
    // Stay on the board alone: a card created in In progress opens its terminal.
    await boardAlone(page);
    await openCreatePr(page, card(page, 'Broken gh card'));
    await expect(card(page, 'Broken gh card').locator('.card-pr-error')).toContainText(
      'gh auth login',
      { timeout: 15_000 },
    );
    // In the list, the row's second line leads with the error in the
    // destructive colour, and its hovercard shows it in full (#392).
    await page.locator('#board-btn').click();
    await expect(page.locator('#board')).toContainClass('list');
    const line2 = card(page, 'Broken gh card').locator('.row-line2-text');
    await expect(line2).toHaveAttribute('data-kind', 'pr-error');
    await expect(line2).toContainText('gh auth login');
    await expect(line2).toContainClass('text-destructive');
    await card(page, 'Broken gh card').locator('.card-title').hover();
    await expect(page.locator('.row-hovercard .hc-pr-error')).toContainText('gh auth login');
  } finally {
    await daemon.cleanup();
    rmSync(repo, { recursive: true, force: true });
    rmSync(bare, { recursive: true, force: true });
    rmSync(ghDir, { recursive: true, force: true });
  }
});

async function openCardMenu(page: Page, target: ReturnType<typeof card>): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  expect(box).toBeTruthy();
  // Near the top of the card so the tall menu keeps Archive/Delete on screen.
  await target.dispatchEvent('contextmenu', {
    clientX: box!.x + box!.width / 2,
    clientY: box!.y + 8,
    button: 2,
  });
  await expect(visibleMenu(page)).toBeVisible();
}

async function clickMenuItem(
  page: Page,
  name: string,
  role: 'menuitem' | 'menuitemradio' = 'menuitem',
): Promise<void> {
  const item = visibleMenu(page).getByRole(role, { name, exact: true });
  await item.evaluate((el: HTMLElement) => {
    el.scrollIntoView({ block: 'nearest' });
    el.click();
  });
}

test('clean worktree delete removes the directory and keeps the branch', async ({ page, daemon }) => {
  test.setTimeout(60_000);
  const repo = makeRepo();
  try {
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Clean delete', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Clean delete')).toBeVisible();
    const id = await card(page, 'Clean delete').getAttribute('data-id');
    expect(id).toBeTruthy();
    const wt = path.join(daemon.dir, 'worktrees', id!);
    await expect.poll(() => existsSync(wt), { timeout: 15_000 }).toBe(true);

    await boardAlone(page);
    await openCardMenu(page, card(page, 'Clean delete'));
    await clickMenuItem(page, 'Delete session');
    await expect(card(page, 'Clean delete')).toHaveCount(0, { timeout: 15_000 });
    await expect.poll(() => existsSync(wt), { timeout: 15_000 }).toBe(false);
    const branch = execFileSync('git', ['-C', repo, 'branch', '--list', `tabsh/${id}`], {
      encoding: 'utf8',
    });
    expect(branch).toContain(`tabsh/${id}`);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('dirty delete shows the kept reason before the card leaves', async ({ page, daemon }) => {
  test.setTimeout(60_000);
  const repo = makeRepo();
  try {
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Dirty delete', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Dirty delete')).toBeVisible();
    const id = await card(page, 'Dirty delete').getAttribute('data-id');
    expect(id).toBeTruthy();
    const wt = path.join(daemon.dir, 'worktrees', id!);
    await card(page, 'Dirty delete').click();
    await typeInTerminal(page, `echo dirt > dirt.txt && echo dirty-done`);
    await page.keyboard.press('Enter');
    await expect.poll(() => termText(page), { timeout: 15_000 }).toContain('dirty-done');

    await boardAlone(page);
    await openCardMenu(page, card(page, 'Dirty delete'));
    await clickMenuItem(page, 'Delete session');
    await expect(card(page, 'Dirty delete').locator('.card-cleanup-note')).toContainText(
      'kept: local changes',
      { timeout: 5_000 },
    );
    await expect(card(page, 'Dirty delete')).toHaveCount(0, { timeout: 15_000 });
    expect(existsSync(wt)).toBe(true);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('dirty archive keeps the worktree with a reason; restore starts in it', async ({
  page,
  daemon,
}) => {
  test.setTimeout(90_000);
  const repo = makeRepo();
  try {
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Dirty archive', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Dirty archive')).toBeVisible();
    const id = await card(page, 'Dirty archive').getAttribute('data-id');
    expect(id).toBeTruthy();
    const wt = path.join(daemon.dir, 'worktrees', id!);
    await card(page, 'Dirty archive').click();
    await typeInTerminal(page, `echo dirt > dirt.txt && echo dirty-done`);
    await page.keyboard.press('Enter');
    await expect.poll(() => termText(page), { timeout: 15_000 }).toContain('dirty-done');

    await boardAlone(page);
    await openCardMenu(page, card(page, 'Dirty archive'));
    await clickMenuItem(page, 'Archive');
    await openArchived(page);
    const archived = col(page, 'archived').locator('.board-card').filter({ hasText: 'Dirty archive' });
    await expect(archived.locator('.card-cleanup-note')).toContainText('kept: local changes', {
      timeout: 15_000,
    });
    expect(existsSync(wt)).toBe(true);

    await openCardMenu(page, archived);
    await clickMenuItem(page, 'Restore');
    await expect(card(page, 'Dirty archive')).toBeVisible();
    await card(page, 'Dirty archive').click();
    await typeInTerminal(page, `pwd; echo restored-in-wt`);
    await page.keyboard.press('Enter');
    await expect
      .poll(async () => (await termText(page)).replace(/\s+/g, ''), { timeout: 15_000 })
      .toContain(`/worktrees/${id}`);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('clean archive removes the worktree; restore recreates it before the shell starts', async ({
  page,
  daemon,
}) => {
  test.setTimeout(90_000);
  const repo = makeRepo();
  try {
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Clean archive', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Clean archive')).toBeVisible();
    const id = await card(page, 'Clean archive').getAttribute('data-id');
    expect(id).toBeTruthy();
    const wt = path.join(daemon.dir, 'worktrees', id!);
    await expect.poll(() => existsSync(wt), { timeout: 15_000 }).toBe(true);

    await boardAlone(page);
    await openCardMenu(page, card(page, 'Clean archive'));
    await clickMenuItem(page, 'Archive');
    await expect.poll(() => existsSync(wt), { timeout: 15_000 }).toBe(false);
    const branch = execFileSync('git', ['-C', repo, 'branch', '--list', `tabsh/${id}`], {
      encoding: 'utf8',
    });
    expect(branch).toContain(`tabsh/${id}`);

    await openArchived(page);
    await openCardMenu(
      page,
      col(page, 'archived').locator('.board-card').filter({ hasText: 'Clean archive' }),
    );
    await clickMenuItem(page, 'Restore');
    // Restored to Backlog: open its menu there, not on the archived copy leaving.
    const restored = col(page, 'backlog').locator('.board-card').filter({ hasText: 'Clean archive' });
    await expect(restored).toBeVisible();
    await openCardMenu(page, restored);
    await clickMenuItem(page, 'In progress', 'menuitemradio');
    await card(page, 'Clean archive').click();
    await expect.poll(() => existsSync(wt), { timeout: 15_000 }).toBe(true);
    await typeInTerminal(page, `pwd; git branch --show-current; echo recreated-ok`);
    await page.keyboard.press('Enter');
    const flat = async () => (await termText(page)).replace(/\s+/g, '');
    await expect.poll(flat, { timeout: 15_000 }).toContain(`/worktrees/${id}`);
    await expect.poll(() => termText(page), { timeout: 15_000 }).toContain(`tabsh/${id}`);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('restoring after a moved repo reports missing repo and starts no shell', async ({ page, daemon }) => {
  test.setTimeout(90_000);
  const repo = makeRepo();
  const moved = `${repo}.moved`;
  try {
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Missing repo', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Missing repo')).toBeVisible();
    const id = await card(page, 'Missing repo').getAttribute('data-id');
    expect(id).toBeTruthy();
    const wt = path.join(daemon.dir, 'worktrees', id!);

    await boardAlone(page);
    await openCardMenu(page, card(page, 'Missing repo'));
    await clickMenuItem(page, 'Archive');
    await expect.poll(() => existsSync(wt), { timeout: 15_000 }).toBe(false);

    renameSync(repo, moved);
    await openArchived(page);
    await openCardMenu(page, col(page, 'archived').locator('.board-card').filter({ hasText: 'Missing repo' }));
    await clickMenuItem(page, 'Restore');
    // Move to In progress so ensure runs before spawn, once it is back in Backlog.
    const restored = col(page, 'backlog').locator('.board-card').filter({ hasText: 'Missing repo' });
    await expect(restored).toBeVisible();
    await openCardMenu(page, restored);
    await clickMenuItem(page, 'In progress', 'menuitemradio');
    await expect(card(page, 'Missing repo').locator('.card-cleanup-note')).toContainText(
      'repo missing',
      { timeout: 15_000 },
    );
    expect(existsSync(wt)).toBe(false);
    const headers = { Authorization: `Bearer ${daemon.token}` };
    const list = (await (
      await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers })
    ).json()) as { id: string; cleanup_note?: string | null }[];
    const row = list.find((s) => s.id === id);
    expect(row?.cleanup_note).toMatch(/repo missing/);
    // Opening the card must not spawn a shell elsewhere or recreate the tree.
    await card(page, 'Missing repo').click();
    await expect.poll(() => existsSync(wt), { timeout: 5_000 }).toBe(false);
    await expect(card(page, 'Missing repo').locator('.card-cleanup-note')).toContainText(
      'repo missing',
    );
  } finally {
    rmSync(moved, { recursive: true, force: true });
    rmSync(repo, { recursive: true, force: true });
  }
});

test('Create PR pushes, opens the PR URL, and links an existing PR on press-again', async ({ page }) => {
  test.setTimeout(60_000);
  const { repo, bare } = makeRepoWithOrigin();
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-')));
  const { gh, log } = fakeGh(ghDir);
  const daemon = await startDaemon({ env: { TABSH_GH: gh } });
  try {
    await setOnboarded(page, daemon, true);
    await setProviders(page, daemon);
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Ship the create-pr slice', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Ship the create-pr slice')).toBeVisible();
    const id = await card(page, 'Ship the create-pr slice').getAttribute('data-id');
    expect(id).toBeTruthy();
    await card(page, 'Ship the create-pr slice').click();
    // A commit so push has something beyond the base branch tip.
    await typeInTerminal(page, `echo more >> f.txt && git add f.txt && git commit -qm 'work' && echo done`);
    await page.keyboard.press('Enter');
    await expect.poll(() => termText(page), { timeout: 15_000 }).toContain('done');

    await boardAlone(page);
    const target = card(page, 'Ship the create-pr slice');
    const popupPromise = page.waitForEvent('popup');
    await openCreatePr(page, target);
    const popup = await popupPromise;
    // Create PR opens about:blank under the click, then navigates after the API.
    await expect.poll(() => popup.url()).toBe(PR_URL);
    await popup.close();

    const badge = target.locator('a.pr-badge');
    await expect(badge).toHaveAttribute('href', PR_URL);
    await expect(badge).toHaveAttribute('data-state', 'open');
    await expect(badge).toContainText('Open');
    // After launch the pending prompt is cleared, so the title is the card's
    // name and the body is empty (F2.4).
    expect(ghCalls(log)).toEqual([
      ['pr', 'create', '--title', 'Ship the create-pr slice', '--body', ''],
    ]);

    // The card now holds an open PR from its branch: its menu no longer offers
    // Create PR (#367 F6.2). Linking an existing PR on a second create is the
    // daemon's `create_pr_route_pushes_links_and_records_and_plain_card_is_400`.
    await openCardMenu(page, target);
    await expect(visibleMenu(page).getByRole('menuitem', { name: 'Create PR', exact: true })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(badge).toHaveAttribute('href', PR_URL);
    await expect(badge).toHaveAttribute('data-state', 'open');
    expect(ghCalls(log).filter((c) => c[0] === 'pr' && c[1] === 'create')).toHaveLength(1);
  } finally {
    await daemon.cleanup();
    rmSync(repo, { recursive: true, force: true });
    rmSync(bare, { recursive: true, force: true });
    rmSync(ghDir, { recursive: true, force: true });
  }
});

test('merged PR cleanup removes the worktree and branch on daemon restart', async ({ page }) => {
  test.setTimeout(90_000);
  const { repo, bare } = makeRepoWithOrigin();
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-merge-')));
  const log = path.join(ghDir, 'gh.log');
  const headFile = path.join(ghDir, 'head-oid');
  const mergedFlag = path.join(ghDir, 'merged');
  const gh = path.join(ghDir, 'fake-gh');
  writeFileSync(
    gh,
    `#!/bin/sh
{ echo ---; for a in "$@"; do echo "$a"; done; } >> '${log}'
if [ "$1" = pr ] && [ "$2" = create ]; then
  echo ${PR_URL}
  exit 0
fi
if [ "$1" = pr ] && [ "$2" = view ]; then
  HEAD=$(cat '${headFile}' 2>/dev/null || echo abc)
  if [ -f '${mergedFlag}' ]; then
    echo "{\\"state\\":\\"MERGED\\",\\"url\\":\\"${PR_URL}\\",\\"baseRefName\\":\\"main\\",\\"headRefOid\\":\\"$HEAD\\"}"
  else
    echo "{\\"state\\":\\"OPEN\\",\\"url\\":\\"${PR_URL}\\",\\"baseRefName\\":\\"main\\",\\"headRefOid\\":\\"$HEAD\\"}"
  fi
  exit 0
fi
exit 1
`,
  );
  execFileSync('chmod', ['+x', gh]);
  let daemon = await startDaemon({ env: { TABSH_GH: gh } });
  try {
    await setOnboarded(page, daemon, true);
    await setProviders(page, daemon);
    await openApp(page, daemon);
    await boardAlone(page);
    await fillDialog(page, 'Merge cleanup card', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    await expect(card(page, 'Merge cleanup card')).toBeVisible();
    const id = await card(page, 'Merge cleanup card').getAttribute('data-id');
    expect(id).toBeTruthy();
    const wt = path.join(daemon.dir, 'worktrees', id!);
    await card(page, 'Merge cleanup card').click();
    await typeInTerminal(
      page,
      `echo more >> f.txt && git add f.txt && git commit -qm 'work' && git rev-parse HEAD > '${headFile}' && echo done`,
    );
    await page.keyboard.press('Enter');
    await expect.poll(() => termText(page), { timeout: 15_000 }).toContain('done');
    await boardAlone(page);
    const popupPromise = page.waitForEvent('popup');
    await openCreatePr(page, card(page, 'Merge cleanup card'));
    const popup = await popupPromise;
    await expect.poll(() => popup.url()).toBe(PR_URL);
    await popup.close();

    // Land the PR head on origin/main (merge), then mark gh as MERGED.
    const head = readFileSync(headFile, 'utf8').trim();
    execFileSync('git', ['merge', '-q', '--ff-only', `tabsh/${id}`], { cwd: repo });
    execFileSync('git', ['push', 'origin', 'main'], { cwd: repo });
    execFileSync('git', ['fetch', 'origin'], { cwd: repo });
    writeFileSync(mergedFlag, '1');
    writeFileSync(headFile, head);

    const stateDir = daemon.dir;
    const token = daemon.token;
    await daemon.stop();
    daemon = await startDaemon({ env: { TABSH_GH: gh }, dir: stateDir });
    expect(daemon.token).toBe(token);

    // Startup check (before any session sync from the page) removes the tree
    // and deletes the branch; poll both so we don't race remove vs branch -D.
    await expect
      .poll(
        () => {
          const branches = execFileSync('git', ['branch', '--list', `tabsh/${id}`], {
            cwd: repo,
            encoding: 'utf8',
          }).trim();
          return !existsSync(wt) && branches === '';
        },
        { timeout: 20_000 },
      )
      .toBe(true);

    await openApp(page, daemon);
    await boardAlone(page);
    const target = card(page, 'Merge cleanup card');
    await expect(target.locator('a.pr-badge')).toHaveAttribute('data-state', 'merged', {
      timeout: 20_000,
    });
  } finally {
    await daemon.cleanup();
    rmSync(repo, { recursive: true, force: true });
    rmSync(bare, { recursive: true, force: true });
    rmSync(ghDir, { recursive: true, force: true });
  }
});

// The Pull requests tab (F2.3, F2.4, F6.1, F6.2): a worktree card's panel shows
// its branch and PR, or Create PR. Since #368 every card's Panel menu offers it.
const panel = (page: Page) => page.locator('#panel');
const panelTab = (page: Page, name: string) => panel(page).getByRole('tab', { name, exact: true });
const panelMenuButton = (page: Page) =>
  page.getByRole('button', { name: 'Panel', exact: true }).locator('visible=true');
const prBody = (page: Page) => page.locator('#pr');

async function pickPanelEntry(page: Page, name: string): Promise<void> {
  await openInPanel(page, name);
}

// A worktree (or plain) card made in In progress, then opened in the drawer.
async function openNewCard(page: Page, repo: string, name: string, worktree: boolean): Promise<string> {
  await boardAlone(page);
  await fillDialog(page, name, repo, worktree);
  await page.locator('#new-card button[type="submit"]').click();
  await expect(card(page, name)).toBeVisible();
  const id = await card(page, name).getAttribute('data-id');
  expect(id).toBeTruthy();
  await card(page, name).click();
  await expect(panelMenuButton(page)).toBeVisible();
  return id!;
}

// A commit on the card's branch, so there is something to push.
function commitIn(daemon: Daemon, id: string): void {
  const wt = path.join(daemon.dir, 'worktrees', id);
  writeFileSync(path.join(wt, 'work.txt'), 'work\n');
  execFileSync('git', ['add', 'work.txt'], { cwd: wt });
  execFileSync('git', ['commit', '-qm', 'work'], { cwd: wt });
}

async function withGhDaemon(
  page: Page,
  run: (daemon: Daemon, repo: string, log: string) => Promise<void>,
): Promise<void> {
  const { repo, bare } = makeRepoWithOrigin();
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-')));
  const { gh, log } = fakeGh(ghDir);
  const daemon = await startDaemon({ env: { TABSH_GH: gh } });
  try {
    await setOnboarded(page, daemon, true);
    await setProviders(page, daemon);
    await openApp(page, daemon);
    await run(daemon, repo, log);
  } finally {
    await daemon.cleanup();
    rmSync(repo, { recursive: true, force: true });
    rmSync(bare, { recursive: true, force: true });
    rmSync(ghDir, { recursive: true, force: true });
  }
}

test('F6.1: a worktree card with a PR shows the PR state, a link to it and the branch', async ({ page }) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo) => {
    const previewAsks: string[] = [];
    page.on('request', (r) => {
      if (r.url().includes('/prs/changes')) previewAsks.push(r.url());
    });
    const id = await openNewCard(page, repo, 'Has a PR', true);
    commitIn(daemon, id);
    await boardAlone(page);
    const popupPromise = page.waitForEvent('popup');
    await openCreatePr(page, card(page, 'Has a PR'));
    await (await popupPromise).close();
    await expect(card(page, 'Has a PR').locator('a.pr-badge')).toHaveAttribute('data-state', 'open');

    await card(page, 'Has a PR').click();
    await pickPanelEntry(page, 'Pull requests');
    await expect(panelTab(page, 'Pull request #42')).toHaveAttribute('aria-selected', 'true');
    await expect(prBody(page)).toBeVisible();
    await expect(prBody(page).getByText('Open', { exact: true })).toBeVisible();
    const link = prBody(page).getByRole('link', { name: /pull request/i });
    await expect(link).toHaveAttribute('href', PR_URL);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(prBody(page)).toContainText(`tabsh/${id}`);
    // A card with a PR has nothing left to create.
    await expect(prBody(page).getByRole('button', { name: 'Create PR' })).toHaveCount(0);

    // #388: no card's tab has a field or Attach; only the CLI and Create PR attach.
    await expect(prBody(page).getByRole('textbox')).toHaveCount(0);
    await expect(prBody(page).getByRole('button', { name: 'Attach', exact: true })).toHaveCount(0);
    // F3.5: the PR is a row, and the Branch line and changed-files list are still there, below it.
    const rows = prBody(page).getByRole('list', { name: 'Pull requests', exact: true });
    await expect(rows.getByRole('listitem')).toHaveCount(1);
    await expect(rows.getByRole('listitem')).toContainText('#42');
    await expect(rows.getByRole('listitem')).toContainText('Has a PR');
    // #388: a worktree card lists its own branch's changes; its PR rows have no preview toggle.
    await expect(rows.getByRole('button', { name: /changes/i })).toHaveCount(0);
    expect(previewAsks).toEqual([]);
    const branch = prBody(page).locator('.pr-branch');
    const files = prBody(page).getByRole('list', { name: 'Changed files', exact: true });
    await expect(branch).toHaveText(`tabsh/${id}`);
    await expect(files.getByRole('listitem')).toContainText('work.txt');
    const below = (el: Element, list: Element | SVGElement) =>
      !!(list.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(await branch.evaluate(below, await rows.elementHandle())).toBe(true);
    expect(await files.evaluate(below, await rows.elementHandle())).toBe(true);
  });
});

test('F6.2: a worktree card with no PR shows the branch and Create PR, which behaves as the card menu does', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo, log) => {
    const id = await openNewCard(page, repo, 'No PR yet', true);
    commitIn(daemon, id);
    await pickPanelEntry(page, 'Pull requests');
    await expect(prBody(page)).toContainText(`tabsh/${id}`);
    await expect(prBody(page).getByRole('button', { name: 'Create PR', exact: true })).toBeVisible();
    await expect(prBody(page).getByRole('button', { name: 'Create draft PR', exact: true })).toBeVisible();
    // No PR yet: no state and no link.
    await expect(prBody(page).getByText('Open', { exact: true })).toHaveCount(0);
    await expect(prBody(page).getByRole('link')).toHaveCount(0);

    const popupPromise = page.waitForEvent('popup');
    await prBody(page).getByRole('button', { name: 'Create PR', exact: true }).click();
    const popup = await popupPromise;
    await expect.poll(() => popup.url()).toBe(PR_URL);
    await popup.close();
    expect(ghCalls(log)[0]).toEqual(['pr', 'create', '--title', 'No PR yet', '--body', '']);
    expect(ghCalls(log).filter((c) => c[0] === 'pr' && c[1] === 'create')).toHaveLength(1);
    // The tab now shows the PR it made, in place of the buttons.
    await expect(prBody(page).getByText('Open', { exact: true })).toBeVisible();
    await expect(prBody(page).getByRole('link', { name: /pull request/i })).toHaveAttribute('href', PR_URL);
    await expect(prBody(page).getByRole('button', { name: 'Create PR' })).toHaveCount(0);
  });
});

test('F6.2: Create draft PR from the tab asks gh for a draft', async ({ page }) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo, log) => {
    const id = await openNewCard(page, repo, 'Draft PR', true);
    commitIn(daemon, id);
    await pickPanelEntry(page, 'Pull requests');
    const popupPromise = page.waitForEvent('popup');
    await prBody(page).getByRole('button', { name: 'Create draft PR', exact: true }).click();
    const popup = await popupPromise;
    await expect.poll(() => popup.url()).toBe(PR_URL);
    await popup.close();
    expect(ghCalls(log)[0]).toEqual(['pr', 'create', '--title', 'Draft PR', '--body', '', '--draft']);
    await expect(prBody(page).getByRole('link', { name: /pull request/i })).toHaveAttribute('href', PR_URL);
  });
});

test('F2.1: the empty panel of a worktree card offers Pull requests, and so does that of a plain card', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (_daemon, repo) => {
    const choices = page.locator('#panel').getByRole('navigation', { name: 'Open in panel' });
    await openNewCard(page, repo, 'Worktree one', true);
    // The Panel button shows the panel; with no tab, it lists what it can open.
    await panelMenuButton(page).click();
    await expect(choices.getByRole('button', { name: 'Pull requests', exact: true })).toBeVisible();

    // Another card with no tab hides it again: the button shows it.
    await openNewCard(page, repo, 'Plain one', false);
    await expect(page.locator('#panel')).toBeHidden();
    await panelMenuButton(page).click();
    await expect(choices.getByRole('button', { name: 'Terminal', exact: true })).toBeVisible();
    await expect(choices.getByRole('button', { name: 'Pull requests', exact: true })).toBeVisible();
  });
});

test('F2.3: picking Explorer or Pull request again selects the open tab, and Back returns to the one before', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (_daemon, repo) => {
    await openNewCard(page, repo, 'Twice', true);
    const tabs = panel(page).getByRole('tablist', { name: 'Panel tabs' }).getByRole('tab');
    await pickPanelEntry(page, 'Explorer');
    await pickPanelEntry(page, 'Pull requests');
    await expect(tabs).toHaveCount(2);
    await expect(panelTab(page, 'Pull requests')).toHaveAttribute('aria-selected', 'true');

    // The selected tab, picked again, stays the one tab and adds no step of history.
    await pickPanelEntry(page, 'Pull requests');
    await expect(tabs).toHaveCount(2);
    await expect(panelTab(page, 'Pull requests')).toHaveAttribute('aria-selected', 'true');

    // An open tab that is not selected, picked again, is selected.
    await pickPanelEntry(page, 'Explorer');
    await expect(tabs).toHaveCount(2);
    await expect(panelTab(page, 'Explorer')).toHaveAttribute('aria-selected', 'true');
    await pickPanelEntry(page, 'Explorer');
    await expect(tabs).toHaveCount(2);
    await expect(panelTab(page, 'Explorer')).toHaveAttribute('aria-selected', 'true');

    await pickPanelEntry(page, 'Pull requests');
    await expect(tabs).toHaveCount(2);
    await expect(panelTab(page, 'Pull requests')).toHaveAttribute('aria-selected', 'true');

    await page.goBack();
    await expect(panelTab(page, 'Explorer')).toHaveAttribute('aria-selected', 'true');
    await expect(tabs).toHaveCount(2);
  });
});

test('a link to the Pull requests tab selects it on a worktree card, and on a plain card too', async ({ page }) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo) => {
    const worktreeId = await openNewCard(page, repo, 'Linked worktree', true);
    const plainId = await openNewCard(page, repo, 'Linked plain', false);
    const open = (id: string) => page.goto(`${daemon.baseUrl}/app/?tab=${id}&view=board&drawer=1&panel=pr`);

    await open(plainId);
    await expect(panelTab(page, 'Pull requests')).toHaveAttribute('aria-selected', 'true');
    await expect(prBody(page)).toContainText('No pull requests yet');

    // A reload of a link to the worktree card's Pull request brings its tab back, selected.
    await open(worktreeId);
    await expect(panelTab(page, 'Pull requests')).toHaveAttribute('aria-selected', 'true');
    await expect(prBody(page)).toContainText(`tabsh/${worktreeId}`);
  });
});

// The files the branch changed (F6.3 to F6.7), listed in the Pull request tab.
const changeList = (page: Page) => prBody(page).getByRole('list', { name: 'Changed files' });
const changeRow = (page: Page, file: string) =>
  changeList(page)
    .getByRole('listitem')
    .filter({ has: page.getByText(file, { exact: true }) });

function wtOf(daemon: Daemon, id: string): string {
  return path.join(daemon.dir, 'worktrees', id);
}
const runGit = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd });

// Files on main that the branch will then delete and rename, pushed so the base has them.
function seedBase(repo: string): void {
  writeFileSync(path.join(repo, 'gone.txt'), 'goes away\n');
  writeFileSync(path.join(repo, 'keep.txt'), 'a long enough body\nto be seen as a rename\nby the tool\n');
  runGit(repo, 'add', '.');
  runGit(repo, 'commit', '-qm', 'base files');
  runGit(repo, 'push', 'origin', 'main');
}

// One of each: committed, edited, deleted, renamed and untracked.
function changeWorktree(wt: string): void {
  mkdirSync(path.join(wt, 'sub'));
  writeFileSync(path.join(wt, 'sub', 'work.txt'), 'work\n');
  runGit(wt, 'add', 'sub/work.txt');
  runGit(wt, 'commit', '-qm', 'work');
  writeFileSync(path.join(wt, 'f.txt'), 'hi\nedited\n');
  runGit(wt, 'rm', '-q', 'gone.txt');
  runGit(wt, 'mv', 'keep.txt', 'moved.txt');
  writeFileSync(path.join(wt, 'loose.txt'), 'loose\n');
}

// The button that opens a changed file (its header's name), not its chevron, which has no text.
const fileButton = (page: Page, file: string) => changeRow(page, file).getByRole('button').filter({ hasText: file });

// A diff line of a changed file's section: its code row, not the line number beside it.
const diffLine = (row: Locator, type: 'change-addition' | 'change-deletion') =>
  row.locator(`[data-line][data-line-type="${type}"]`);

// Files start closed (#416): a test that reads diffs opens them all first, once the list shows.
const expandAll = (page: Page) =>
  prBody(page).getByRole('button', { name: 'Expand all files', exact: true }).click({ timeout: 20_000 });

test('F6.3, F6.4: the tab lists what the branch changed with a status each and its diff, and a name opens its File tab but a deleted one does not', async ({
  page,
}) => {
  test.setTimeout(60_000);
  // Nothing the diff view does may raise a console error or break the page's CSP (F4.5).
  const problems: string[] = [];
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      console.error(`CSP ${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  await withGhDaemon(page, async (daemon, repo) => {
    seedBase(repo);
    const id = await openNewCard(page, repo, 'Changed files', true);
    changeWorktree(wtOf(daemon, id));
    // An edit that removes a line as well as adding two.
    writeFileSync(path.join(wtOf(daemon, id), 'f.txt'), 'hello\nedited\n');
    symlinkSync('/etc/hosts', path.join(wtOf(daemon, id), 'ln.txt'));
    await pickPanelEntry(page, 'Pull requests');
    await expandAll(page);

    // Each tracked file shows what changed (F1.1): the removed line and the added ones.
    // The first diff waits for the lazy chunk, its parse and its render on a cold page.
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-deletion')).toHaveText('hi', { timeout: 20_000 });
    await expect(prBody(page)).toContainText('Changed files since origin/main');
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText(['hello', 'edited']);
    await expect(diffLine(changeRow(page, 'sub/work.txt'), 'change-addition')).toHaveText('work');
    await expect(diffLine(changeRow(page, 'gone.txt'), 'change-deletion')).toHaveText('goes away');

    // An untracked symlink to a file outside the worktree: named, never followed.
    await expect(changeList(page).getByRole('listitem')).toHaveCount(6);
    const want: [string, string, string][] = [
      ['ln.txt', 'A', 'Added'],
      ['sub/work.txt', 'A', 'Added'],
      ['f.txt', 'M', 'Modified'],
      ['gone.txt', 'D', 'Deleted'],
      ['moved.txt', 'R', 'Renamed'],
      ['loose.txt', 'A', 'Added'],
    ];
    for (const [file, status, label] of want) {
      await expect(changeRow(page, file)).toHaveAttribute('data-status', status);
      await expect(changeRow(page, file).getByLabel(label)).toBeVisible();
    }
    await expect(changeRow(page, 'moved.txt')).toContainText('from keep.txt');
    // The sections are in path order (F1.5).
    await expect(changeList(page).getByRole('listitem')).toContainText([
      'f.txt',
      'gone.txt',
      'ln.txt',
      'loose.txt',
      'moved.txt',
      'sub/work.txt',
    ]);
    // An added file and an untracked one show only added lines (F1.2).
    for (const file of ['sub/work.txt', 'loose.txt']) {
      await expect(diffLine(changeRow(page, file), 'change-addition')).toHaveCount(1);
      await expect(diffLine(changeRow(page, file), 'change-deletion')).toHaveCount(0);
    }
    // A deleted file only removed ones.
    await expect(diffLine(changeRow(page, 'gone.txt'), 'change-addition')).toHaveCount(0);
    // A rename with no edits has its header and no lines; the link says why it has none (F3.4).
    await changeRow(page, 'moved.txt').scrollIntoViewIfNeeded();
    await expect(changeRow(page, 'moved.txt').locator('diffs-container')).toBeAttached();
    await expect(changeRow(page, 'moved.txt').locator('[data-line]')).toHaveCount(0);
    await expect(changeRow(page, 'ln.txt')).toContainText('Not a regular file');
    await expect(changeRow(page, 'ln.txt').locator('[data-line]')).toHaveCount(0);
    // Nothing is claimed as left out when the daemon lists them all.
    await expect(prBody(page)).not.toContainText('not shown');

    // A row opens its file in a File tab (the file as it is in the worktree), and the
    // Pull request stays open beside it.
    const view = (name: string) =>
      page
        .locator('#panel .pane-view')
        .filter({ has: page.locator('.pane-head', { hasText: name }) })
        .locator('.cm-content');
    await fileButton(page, 'f.txt').click();
    await expect(panelTab(page, 'f.txt')).toHaveAttribute('aria-selected', 'true');
    await expect(view('f.txt')).toContainText('edited');
    await expect(panelTab(page, 'Pull requests')).toBeVisible();
    await panelTab(page, 'Pull requests').click();
    await expect(changeList(page)).toBeVisible();
    await fileButton(page, 'sub/work.txt').click();
    await expect(panelTab(page, 'work.txt')).toHaveAttribute('aria-selected', 'true');
    await expect(view('work.txt')).toContainText('work');
    await panelTab(page, 'Pull requests').click();

    // A deleted file is on no disk: its row has nothing to click.
    await expect(fileButton(page, 'gone.txt')).toHaveCount(0);
    await changeRow(page, 'gone.txt').click();
    await expect(panelTab(page, 'gone.txt')).toHaveCount(0);
    await expect(panelTab(page, 'Pull requests')).toHaveAttribute('aria-selected', 'true');
    expect(problems).toEqual([]);
  });
});

// F4.4: the diff view's code (the library, its grammars) comes with the Pull request tab,
// not with the app. Its entry module is panel/diffs.tsx, so its chunk is `diffs.<hash>.js`,
// as the palette's and the editor's are named for theirs.
test('F4.4: the diff view loads when the Pull request tab is selected, not before', async ({ page }) => {
  test.setTimeout(60_000);
  // Whatever it is named, a script that holds the library's element name is the diff view.
  const holders: string[] = [];
  const reading: Promise<void>[] = [];
  page.on('response', (r) => {
    if (!/\/_astro\/[^/]+\.js(\?|$)/.test(r.url())) return;
    reading.push(
      r
        .text()
        .then((body) => {
          if (body.includes('diffs-container')) holders.push(r.url());
        })
        .catch(() => {}),
    );
  });
  await withGhDaemon(page, async (daemon, repo) => {
    seedBase(repo);
    const id = await openNewCard(page, repo, 'Lazy diffs', true);
    changeWorktree(wtOf(daemon, id));
    await pickPanelEntry(page, 'Explorer');
    await pickPanelEntry(page, 'Terminal');
    await expect(panelTab(page, 'Terminal 1')).toBeVisible();
    await page.waitForTimeout(1000);
    await Promise.all(reading);
    expect(holders).toEqual([]);
    await pickPanelEntry(page, 'Pull requests');
    await expandAll(page);
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toBeVisible({ timeout: 20_000 });
    await Promise.all(reading);
    expect(holders.length).toBeGreaterThan(0);
  });
});

// F1.3: Refresh shows a drawn file's new state.
test('F1.3: Refresh redraws a file whose diff was already shown', async ({ page }) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo) => {
    seedBase(repo);
    const id = await openNewCard(page, repo, 'Refreshed diffs', true);
    const wt = wtOf(daemon, id);
    changeWorktree(wt);
    await pickPanelEntry(page, 'Pull requests');
    await expandAll(page);
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edited', { timeout: 20_000 });
    writeFileSync(path.join(wt, 'f.txt'), 'hi\nedited again\nand more\n');
    await prBody(page).getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText(['edited again', 'and more']);
  });
});

// Each file's chevron hides and shows its diff; Viewed collapses it, is counted, is kept
// over a reload, and clears when that file's diff changes (a new edit, then Refresh).
test("a file's chevron collapses its diff, and Viewed collapses it, is counted, survives a reload and clears when the diff changes", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await withGhDaemon(page, async (daemon, repo) => {
    const id = await openNewCard(page, repo, 'Viewed files', true);
    const wt = wtOf(daemon, id);
    writeFileSync(path.join(wt, 'f.txt'), 'hi\nedited\n');
    writeFileSync(path.join(wt, 'b.txt'), 'bee\n');
    await pickPanelEntry(page, 'Pull requests');
    await expandAll(page);
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edited', { timeout: 20_000 });
    await expect(diffLine(changeRow(page, 'b.txt'), 'change-addition')).toHaveText('bee');
    const chevron = (file: string) => changeRow(page, file).getByRole('button', { name: `Diff of ${file}`, exact: true });
    const viewed = (file: string) => changeRow(page, file).getByRole('checkbox', { name: 'Viewed', exact: true });
    const drawn = (file: string) => changeRow(page, file).locator('diffs-container');
    const count = prBody(page).getByText(/^\d+ \/ \d+ viewed$/);
    await expect(count).toHaveText('0 / 2 viewed');

    // The chevron hides the diff and shows it again, by click and by keyboard.
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'true');
    await expect(drawn('f.txt')).toHaveCount(1);
    await chevron('f.txt').click();
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('f.txt')).toHaveCount(0);
    await chevron('f.txt').click();
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'true');
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edited');
    await chevron('f.txt').press('Enter');
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'false');
    await chevron('f.txt').press('Space');
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'true');
    // Collapsing alone marks nothing viewed.
    await expect(count).toHaveText('0 / 2 viewed');

    // Viewed collapses the file and counts it; unticking leaves it closed (#416), and its
    // chevron shows it again.
    await viewed('b.txt').check();
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('b.txt')).toHaveCount(0);
    await expect(count).toHaveText('1 / 2 viewed');
    await viewed('b.txt').uncheck();
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('b.txt')).toHaveCount(0);
    await chevron('b.txt').click();
    await expect(diffLine(changeRow(page, 'b.txt'), 'change-addition')).toHaveText('bee');
    await expect(count).toHaveText('0 / 2 viewed');
    await viewed('f.txt').check();
    await viewed('b.txt').check();
    await expect(count).toHaveText('2 / 2 viewed');

    // A reload keeps both ticked and collapsed, and draws neither diff.
    await page.reload();
    await expect(viewed('f.txt')).toBeChecked({ timeout: 20_000 });
    await expect(viewed('b.txt')).toBeChecked();
    await expect(count).toHaveText('2 / 2 viewed');
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'false');
    // Expanding a ticked file draws its diff and leaves it ticked.
    await chevron('b.txt').click();
    await expect(diffLine(changeRow(page, 'b.txt'), 'change-addition')).toHaveText('bee');
    await expect(viewed('b.txt')).toBeChecked();
    await chevron('b.txt').click();
    await expect(drawn('f.txt')).toHaveCount(0);
    await expect(drawn('b.txt')).toHaveCount(0);

    // A new edit to f.txt: after Refresh it is no longer ticked and stays closed (#416)
    // until opened; b.txt, whose diff is the same, stays ticked.
    writeFileSync(path.join(wt, 'f.txt'), 'hi\nedited\nmore\n');
    await prBody(page).getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect(viewed('f.txt')).not.toBeChecked();
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'false');
    await chevron('f.txt').click();
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText(['edited', 'more']);
    await expect(viewed('b.txt')).toBeChecked();
    await expect(count).toHaveText('1 / 2 viewed');
    // And it stays cleared over a reload.
    await page.reload();
    await expect(viewed('b.txt')).toBeChecked({ timeout: 20_000 });
    await expect(viewed('f.txt')).not.toBeChecked();
    await expect(count).toHaveText('1 / 2 viewed');
  });
});

// #416: files start closed, ticked or not, with a 4px gap between their headers; a chevron
// opens one; Viewed, an untick and a stale tick leave a file closed; one button in the bar
// expands every file or collapses them all, and follows each chevron.
test('files start closed with a gap between headers, and one button expands or collapses them all', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await withGhDaemon(page, async (daemon, repo) => {
    const id = await openNewCard(page, repo, 'Closed files', true);
    const wt = wtOf(daemon, id);
    writeFileSync(path.join(wt, 'f.txt'), 'hi\nedited\n');
    writeFileSync(path.join(wt, 'b.txt'), 'bee\n');
    await pickPanelEntry(page, 'Pull requests');
    const chevron = (file: string) => changeRow(page, file).getByRole('button', { name: `Diff of ${file}`, exact: true });
    const viewed = (file: string) => changeRow(page, file).getByRole('checkbox', { name: 'Viewed', exact: true });
    const drawn = (file: string) => changeRow(page, file).locator('diffs-container');
    const expandAll = prBody(page).getByRole('button', { name: 'Expand all files', exact: true });
    const collapseAll = prBody(page).getByRole('button', { name: 'Collapse all files', exact: true });
    await expect(chevron('f.txt')).toBeVisible({ timeout: 20_000 });
    await expect(chevron('b.txt')).toBeVisible();

    // The chevron's arrow turns down (rotate-90) only while its file is open.
    const turned = (file: string) => chevron(file).locator('span').first();
    // C2: every file starts closed, its chevron pointing right, and draws no diff.
    for (const file of ['b.txt', 'f.txt']) {
      await expect(chevron(file)).toHaveAttribute('aria-expanded', 'false');
      await expect(turned(file)).not.toContainClass('rotate-90');
      await expect(drawn(file)).toHaveCount(0);
    }
    // C1: consecutive rows sit 4px apart.
    const boxB = (await changeRow(page, 'b.txt').boundingBox())!;
    const boxF = (await changeRow(page, 'f.txt').boundingBox())!;
    expect(Math.round(boxF.y - (boxB.y + boxB.height))).toBe(4);

    // C3: a chevron opens its file and draws its diff; the closed one, given that time to
    // draw, still has none.
    await chevron('f.txt').click();
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'true');
    await expect(turned('f.txt')).toContainClass('rotate-90');
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edited');
    await expect(drawn('b.txt')).toHaveCount(0);
    // C3: the choice is kept: Refresh leaves f.txt open and b.txt closed.
    await prBody(page).getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edited');
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'false');
    // C4: ticking Viewed closes it; C5: unticking leaves it closed.
    await viewed('f.txt').check();
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('f.txt')).toHaveCount(0);
    await viewed('f.txt').uncheck();
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('f.txt')).toHaveCount(0);

    // C6: while any file is closed the button expands; it sits just before the count, and
    // its icon is another than Collapse all's.
    await expect(expandAll).toHaveAttribute('title', 'Expand all files');
    expect(await expandAll.evaluate((el) => el.nextElementSibling?.textContent)).toMatch(/^\d+ \/ \d+ viewed$/);
    const iconOf = (button: Locator) => button.locator('svg').evaluate((el) => el.innerHTML);
    // The drawer's Expand terminal button draws icons.expand: the same shape, by its paths.
    const expandIcon = await iconOf(page.locator('#drawer-expand'));
    expect(await iconOf(expandAll)).toBe(expandIcon);
    await expect(collapseAll).toHaveCount(0);
    // Pressing it opens every file.
    await expandAll.click();
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'true');
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'true');
    await expect(diffLine(changeRow(page, 'b.txt'), 'change-addition')).toHaveText('bee');
    await expect(collapseAll).toHaveAttribute('title', 'Collapse all files');
    expect(await iconOf(collapseAll)).not.toBe(expandIcon);
    await expect(expandAll).toHaveCount(0);
    // C7: one chevron still closes its file alone, and the button expands again.
    await chevron('b.txt').click();
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'true');
    await expect(expandAll).toBeVisible();
    await expect(collapseAll).toHaveCount(0);
    await chevron('b.txt').click();
    await expect(collapseAll).toBeVisible();
    await expect(expandAll).toHaveCount(0);
    // C6: pressing it with every file open closes them all.
    await collapseAll.click();
    for (const file of ['b.txt', 'f.txt']) {
      await expect(chevron(file)).toHaveAttribute('aria-expanded', 'false');
      await expect(drawn(file)).toHaveCount(0);
    }
    await expect(expandAll).toBeVisible();

    // C2: a ticked file starts closed after a reload, and so does an unticked one.
    await viewed('b.txt').check();
    await page.reload();
    await expect(viewed('b.txt')).toBeChecked({ timeout: 20_000 });
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'false');
    // C6: Expand all opens the ticked file too, and then reads Collapse all.
    await expandAll.click();
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'true');
    await expect(diffLine(changeRow(page, 'b.txt'), 'change-addition')).toHaveText('bee');
    await expect(viewed('b.txt')).toBeChecked();
    await expect(collapseAll).toBeVisible();
    // C6: it set each file's choice as a chevron would: Refresh keeps them open, and a
    // tick then an untick closes that file alone.
    await prBody(page).getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'true');
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'true');
    await viewed('f.txt').check();
    await viewed('f.txt').uncheck();
    await expect(chevron('f.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'true');
    // C5: a stale tick is cleared and the file closes, though it was open.
    writeFileSync(path.join(wt, 'b.txt'), 'bee\nmore\n');
    await prBody(page).getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect(viewed('b.txt')).not.toBeChecked({ timeout: 20_000 });
    await expect(chevron('b.txt')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('b.txt')).toHaveCount(0);
  });
});

// Split / Stacked: one control over the changed files switches every drawn diff in place,
// the choice is a setting (every card, every reload), and a diff area under 640px draws
// Stacked with Split disabled until it is wide again.
const authOf = (daemon: Daemon) => ({ Authorization: `Bearer ${daemon.token}` });
async function patchSettings(page: Page, daemon: Daemon, patch: Record<string, unknown>): Promise<void> {
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: authOf(daemon) })).json();
  const res = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers: authOf(daemon),
    data: { ...now, ...patch },
  });
  expect(res.status()).toBe(204);
}
const storedLayout = async (page: Page, daemon: Daemon): Promise<string | undefined> =>
  ((await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: authOf(daemon) })).json()) as {
    diffLayout?: string;
  }).diffLayout;

test('Split draws every diff in two columns, is remembered, and gives way to Stacked when the diff area is narrow', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1400, height: 900 });
  await withGhDaemon(page, async (daemon, repo) => {
    // A wide drawer and panel: the diff area is well over 640px at 1400px.
    await patchSettings(page, daemon, { drawerWidth: 0.85, panelWidth: 0.8 });
    await page.reload();
    seedBase(repo);
    writeFileSync(path.join(repo, 'two.txt'), 'one\ntwo\n');
    runGit(repo, 'add', '.');
    runGit(repo, 'commit', '-qm', 'a second file to edit');
    runGit(repo, 'push', 'origin', 'main');
    const id = await openNewCard(page, repo, 'Split diffs', true);
    changeWorktree(wtOf(daemon, id));
    writeFileSync(path.join(wtOf(daemon, id), 'two.txt'), 'one\n2\n');
    await pickPanelEntry(page, 'Pull requests');
    const layout = prBody(page).getByRole('radiogroup', { name: 'Diff layout', exact: true });
    const split = layout.getByRole('radio', { name: 'Split', exact: true });
    const stacked = layout.getByRole('radio', { name: 'Stacked', exact: true });
    const styleOf = (file: string) => changeRow(page, file).locator('[data-diff-type]');
    const hint = prBody(page).getByText('Split needs a wider panel', { exact: true });
    await expandAll(page);
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edited', { timeout: 20_000 });

    // No setting: Stacked, one column.
    await expect(stacked).toBeChecked();
    await expect(styleOf('f.txt')).toHaveAttribute('data-diff-type', 'single');
    // The edited files have an old and a new side to split. (A file only added or only
    // deleted has one side: the library draws it in one column either way.)
    const files = ['f.txt', 'two.txt'];
    for (const f of files) await expect(styleOf(f)).toHaveAttribute('data-diff-type', 'single');
    // A mark on a drawn diff: one redrawn in place keeps it, a rebuilt one would not.
    const container = changeRow(page, 'f.txt').locator('diffs-container');
    await container.evaluate((el) => {
      (el as unknown as { kept: boolean }).kept = true;
    });

    // One control for the tab, over the list.
    await expect(prBody(page).getByRole('radiogroup', { name: 'Diff layout' })).toHaveCount(1);
    await split.click();
    for (const f of files) await expect(styleOf(f)).toHaveAttribute('data-diff-type', 'split');
    await expect(split).toBeChecked();
    const kept = () => container.evaluate((el) => (el as unknown as { kept?: boolean }).kept);
    expect(await kept()).toBe(true);
    await expect.poll(() => storedLayout(page, daemon)).toBe('split');

    // Remembered: a reload draws Split.
    await page.reload();
    await expandAll(page);
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edited', { timeout: 20_000 });
    for (const f of files) await expect(styleOf(f)).toHaveAttribute('data-diff-type', 'split');
    await expect(split).toBeChecked();
    await container.evaluate((el) => {
      (el as unknown as { kept: boolean }).kept = true;
    });

    // Narrow: the window stays 1400px wide, the panel is dragged under 640px. Stacked,
    // Split disabled with a hint, the choice kept.
    const dragDividerTo = async (x: number) => {
      const box = (await page.locator('#panel-divider').boundingBox())!;
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width / 2, y);
      await page.mouse.down();
      await page.mouse.move(x, y, { steps: 8 });
      await page.mouse.up();
    };
    const ws = (await page.locator('#workspace').boundingBox())!;
    await dragDividerTo(ws.x + ws.width * 0.65);
    await expect.poll(async () => (await changeList(page).boundingBox())!.width).toBeLessThan(640);
    for (const f of files) await expect(styleOf(f)).toHaveAttribute('data-diff-type', 'single');
    await expect(split).toBeDisabled();
    await expect(hint).toBeVisible();
    expect(await storedLayout(page, daemon)).toBe('split');
    // Wide again: Split comes back, on the same drawn diffs.
    await dragDividerTo(ws.x + ws.width * 0.2);
    await expect.poll(async () => (await changeList(page).boundingBox())!.width).toBeGreaterThan(640);
    for (const f of files) await expect(styleOf(f)).toHaveAttribute('data-diff-type', 'split');
    await expect(split).toBeEnabled();
    await expect(hint).toHaveCount(0);
    expect(await kept()).toBe(true);

    // Another card draws Split too.
    const other = await openNewCard(page, repo, 'Split elsewhere', true);
    writeFileSync(path.join(wtOf(daemon, other), 'two.txt'), 'one\nzwei\n');
    await pickPanelEntry(page, 'Pull requests');
    await expandAll(page);
    await expect(diffLine(changeRow(page, 'two.txt'), 'change-addition')).toHaveText('zwei', { timeout: 20_000 });
    await expect(styleOf('two.txt')).toHaveAttribute('data-diff-type', 'split');

    // Stacked returns to one column.
    await stacked.click();
    await expect(styleOf('two.txt')).toHaveAttribute('data-diff-type', 'single');
    await expect.poll(() => storedLayout(page, daemon)).toBe('unified');
  });
});

// Content and names are data: a changed line or a file name with markup in it is shown as
// text, never run or built into elements (the app never puts file content through innerHTML).
test('a changed line and a file name with markup are shown as text', async ({ page }) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo) => {
    seedBase(repo);
    writeFileSync(path.join(repo, 'tag<b>.txt'), 'safe\n');
    runGit(repo, 'add', '.');
    runGit(repo, 'commit', '-qm', 'a file named with markup');
    runGit(repo, 'push', 'origin', 'main');
    const id = await openNewCard(page, repo, 'Markup', true);
    const payload = '</div><img src=x onerror="window.__pwned=1"><script>window.__pwned=1</script>';
    writeFileSync(path.join(wtOf(daemon, id), 'tag<b>.txt'), `safe\n${payload}\n`);
    await pickPanelEntry(page, 'Pull requests');
    const row = changeRow(page, 'tag<b>.txt');
    await expandAll(page);
    await expect(diffLine(row, 'change-addition')).toHaveText(payload, { timeout: 20_000 });
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
    await expect(row.locator('img, script, b')).toHaveCount(0);
  });
});

// F1.3: an answer for another card, held back until it is out of date, is not shown.
test("F1.3: another card's late answer does not replace the one on screen", async ({ page }) => {
  test.setTimeout(90_000);
  await withGhDaemon(page, async (daemon, repo) => {
    seedBase(repo);
    const a = await openNewCard(page, repo, 'Late A', true);
    writeFileSync(path.join(wtOf(daemon, a), 'f.txt'), 'hi\nedit from A\n');
    const b = await openNewCard(page, repo, 'Late B', true);
    writeFileSync(path.join(wtOf(daemon, b), 'f.txt'), 'hi\nedit from B\n');
    // A's answer is held until B's is on screen.
    let release!: () => void;
    const held = new Promise<void>((r) => {
      release = r;
    });
    await page.route(`**/api/sessions/${a}/changes`, async (route) => {
      await held;
      await route.continue();
    });
    const go = (id: string) =>
      page.evaluate((tab) => navigation.navigate(`?view=board&tab=${tab}&drawer=1&panel=pr`).finished, id);
    await go(a);
    await go(b);
    await expandAll(page);
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edit from B', { timeout: 20_000 });
    release();
    await page.waitForTimeout(1500);
    await expect(diffLine(changeRow(page, 'f.txt'), 'change-addition')).toHaveText('edit from B');
    await expect(prBody(page)).not.toContainText('edit from A');
  });
});

test('F6.5: more than 500 changed files lists 500 and says how many are not shown', async ({ page }) => {
  test.setTimeout(90_000);
  await withGhDaemon(page, async (daemon, repo) => {
    const id = await openNewCard(page, repo, 'Many files', true);
    const wt = wtOf(daemon, id);
    for (let i = 0; i < 507; i++) writeFileSync(path.join(wt, `n${String(i).padStart(4, '0')}.txt`), 'x\n');
    await pickPanelEntry(page, 'Pull requests');
    await expect(changeList(page).getByRole('listitem')).toHaveCount(500);
    await expect(prBody(page)).toContainText('7 more files not shown');
    // 500 headers, all closed until opened (#416), then, opened, bodies only for the ones
    // near the screen (F1.5): a diff view is built as its row nears the viewport, not for the
    // whole list.
    await expect(prBody(page).locator('diffs-container')).toHaveCount(0);
    await expandAll(page);
    await expect(prBody(page).locator('diffs-container').first()).toBeAttached({ timeout: 20_000 });
    const drawn = await prBody(page).locator('diffs-container').count();
    expect(drawn).toBeGreaterThan(0);
    expect(drawn).toBeLessThan(150);
  });
});

// F4.1, F4.2: code in the nine languages is coloured, anything else is one colour, and the
// colours follow the app's theme. Inequality only: the exact colours are the theme's choice
// (and theme.spec.ts's colour assertions are known flaky on CI, #289).
const palette = (page: Page) => page.getByRole('dialog', { name: 'Command menu' });
async function pickTheme(page: Page, name: string): Promise<void> {
  await page.locator('#settings-btn').click();
  await expect(palette(page)).toBeVisible();
  await page.locator('#palette-input').fill('theme');
  await expect(palette(page).locator('[data-slot="command-item"][data-highlighted]')).toHaveAttribute(
    'data-filter',
    'Theme…',
  );
  await page.keyboard.press('Enter');
  await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Search themes/);
  await page.locator('#palette-input').fill(name);
  await expect(palette(page).locator('[data-slot="command-item"][data-highlighted]')).toHaveAttribute(
    'data-filter',
    name,
  );
  await page.keyboard.press('Enter');
  if (await palette(page).isVisible()) await page.keyboard.press('Escape');
  await expect(palette(page)).toBeHidden();
}
// The computed colour of each token (span) on the first added line of a file's section.
const tokenColours = (row: Locator): Promise<string[]> =>
  row
    .locator('[data-line][data-line-type="change-addition"]')
    .first()
    .locator('span')
    .evaluateAll((els) => els.map((e) => getComputedStyle(e).color));

test('F4.1, F4.2: a .ts diff has token colours, a .txt one has a single colour, and the theme changes them without a reload', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await withGhDaemon(page, async (daemon, repo) => {
    // The same line in both files, so only the kind of file can make the colours differ.
    writeFileSync(path.join(repo, 'a.ts'), 'export const a = 1;\n');
    writeFileSync(path.join(repo, 'notes.txt'), 'export const a = 1;\n');
    runGit(repo, 'add', '.');
    runGit(repo, 'commit', '-qm', 'base files');
    runGit(repo, 'push', 'origin', 'main');
    const id = await openNewCard(page, repo, 'Coloured diffs', true);
    const wt = wtOf(daemon, id);
    writeFileSync(path.join(wt, 'a.ts'), 'export const a = "two";\n');
    writeFileSync(path.join(wt, 'notes.txt'), 'export const a = "two";\n');
    await pickTheme(page, 'Nord');
    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await pickPanelEntry(page, 'Pull requests');
    await expandAll(page);
    await expect(diffLine(changeRow(page, 'a.ts'), 'change-addition')).toHaveText('export const a = "two";', {
      timeout: 20_000,
    });
    await expect(diffLine(changeRow(page, 'notes.txt'), 'change-addition')).toHaveText('export const a = "two";');

    // Two tokens of the .ts line differ (keyword, string, ...), once the grammar has loaded.
    await expect.poll(async () => new Set(await tokenColours(changeRow(page, 'a.ts'))).size).toBeGreaterThan(1);
    // Every token of the .txt line is one colour.
    expect(new Set(await tokenColours(changeRow(page, 'notes.txt'))).size).toBeLessThanOrEqual(1);

    // The colours are the app's own variables, read live: change one and its tokens change.
    const keyword = (await tokenColours(changeRow(page, 'a.ts')))[0];
    await page.evaluate(() => document.documentElement.style.setProperty('--syntax-keyword', 'rgb(1, 2, 3)'));
    await expect.poll(async () => (await tokenColours(changeRow(page, 'a.ts')))[0]).toBe('rgb(1, 2, 3)');
    expect(keyword).not.toBe('rgb(1, 2, 3)');
    await page.evaluate(() => document.documentElement.style.removeProperty('--syntax-keyword'));
    await expect.poll(async () => (await tokenColours(changeRow(page, 'a.ts')))[0]).toBe(keyword);

    // The app goes light: the same tokens take other colours, and the page is not reloaded.
    const dark = await tokenColours(changeRow(page, 'a.ts'));
    await page.evaluate(() => {
      (window as unknown as { __kept?: number }).__kept = 1;
    });
    await pickTheme(page, 'GitHub Light');
    await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
    await expect.poll(async () => JSON.stringify(await tokenColours(changeRow(page, 'a.ts')))).not.toBe(JSON.stringify(dark));
    expect(await page.evaluate(() => (window as unknown as { __kept?: number }).__kept)).toBe(1);
  });
});

// F3.1, F3.2: a file git can't show as text, or whose diff is too big, is named with a reason and
// the rest still show. (The 2 MB budget, F3.3, is proved in the daemon's tests: about 2 MB of
// diff in a browser is slow and shows nothing they don't.)
test('F3.1, F3.2: a binary file and a 300 KB one are named with a reason, the other file shows its diff, and the big one still opens', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo) => {
    writeFileSync(path.join(repo, 'a-bin.dat'), Buffer.from([1, 0, 2, 0, 3]));
    writeFileSync(path.join(repo, 'b-big.txt'), 'base\n');
    writeFileSync(path.join(repo, 'c-small.txt'), 'small\n');
    runGit(repo, 'add', '.');
    runGit(repo, 'commit', '-qm', 'base files');
    runGit(repo, 'push', 'origin', 'main');
    const id = await openNewCard(page, repo, 'Big and binary', true);
    const wt = wtOf(daemon, id);
    writeFileSync(path.join(wt, 'a-bin.dat'), Buffer.from([9, 0, 8, 0, 7, 0]));
    writeFileSync(path.join(wt, 'b-big.txt'), `${'0123456789'.repeat(9)}\n`.repeat(3_400));
    writeFileSync(path.join(wt, 'c-small.txt'), 'small\nedited\n');
    await pickPanelEntry(page, 'Pull requests');
    await expandAll(page);

    await expect(diffLine(changeRow(page, 'c-small.txt'), 'change-addition')).toHaveText('edited', { timeout: 20_000 });
    await expect(changeRow(page, 'a-bin.dat')).toContainText('Binary file');
    await expect(changeRow(page, 'b-big.txt')).toContainText('Too large to show');
    for (const file of ['a-bin.dat', 'b-big.txt']) {
      await expect(changeRow(page, file).locator('[data-line]')).toHaveCount(0);
      await expect(changeRow(page, file).locator('diffs-container')).toHaveCount(0);
    }
    // The file that shows has no note, and the big one's name still opens its File tab (F2).
    await expect(changeRow(page, 'c-small.txt')).not.toContainText('Too large');
    await fileButton(page, 'b-big.txt').click();
    await expect(panelTab(page, 'b-big.txt')).toHaveAttribute('aria-selected', 'true');
    await expect(panelTab(page, 'Pull requests')).toBeVisible();
  });
});

test('F6.6: the tab loads its list when selected and again on Refresh, and a PR event updates its PR line', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo) => {
    const id = await openNewCard(page, repo, 'Refreshing', true);
    const wt = wtOf(daemon, id);
    // How many times the page has asked for the list: once on selection, once more on each Refresh
    // or later selection, and never on its own.
    let asked = 0;
    page.on('request', (r) => {
      if (r.url().endsWith(`/api/sessions/${id}/changes`)) asked++;
    });
    writeFileSync(path.join(wt, 'first.txt'), '1\n');
    await pickPanelEntry(page, 'Pull requests');
    await expect(changeRow(page, 'first.txt')).toBeVisible();
    expect(asked).toBe(1);

    // A change made after the list loaded is not there until Refresh is pressed.
    writeFileSync(path.join(wt, 'second.txt'), '2\n');
    await page.waitForTimeout(1_500);
    await expect(changeRow(page, 'second.txt')).toHaveCount(0);
    expect(asked).toBe(1);
    await prBody(page).getByRole('button', { name: 'Refresh', exact: true }).click();
    await expect(changeRow(page, 'second.txt')).toBeVisible();
    expect(asked).toBe(2);

    // Selecting the tab loads it: leave it, change the worktree, come back.
    await pickPanelEntry(page, 'Explorer');
    writeFileSync(path.join(wt, 'third.txt'), '3\n');
    await panelTab(page, 'Pull requests').click();
    await expect(changeRow(page, 'third.txt')).toBeVisible();
    expect(asked).toBe(3);

    // A PR made elsewhere (another browser, or `gh`) comes as the daemon's board event.
    await expect(prBody(page).getByRole('link', { name: /pull request/i })).toHaveCount(0);
    // The tab is named for what it is until there is a pull request; Refresh is an icon button.
    await expect(panel(page).getByRole('tab', { name: 'Pull requests', exact: true })).toBeVisible();
    await expect(prBody(page).getByRole('button', { name: 'Refresh', exact: true })).toHaveText('');
    runGit(wt, 'add', '.');
    runGit(wt, 'commit', '-qm', 'work');
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions/${id}/pr`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: {},
    });
    expect(made.ok()).toBe(true);
    await expect(prBody(page).getByRole('link', { name: /pull request/i })).toHaveAttribute('href', PR_URL);
    await expect(prBody(page).getByText('Open', { exact: true })).toBeVisible();
    // The tab now carries the pull request's number.
    const number = PR_URL.match(/\/pull\/(\d+)/)?.[1];
    await expect(panel(page).getByRole('tab', { name: `Pull request #${number}`, exact: true })).toContainText(`#${number}`);
    await expect(changeRow(page, 'first.txt')).toBeVisible();
    // The event updates the PR line alone: the list is not asked for again.
    expect(asked).toBe(3);
  });
});

test('F6.7: a missing worktree shows the daemon\'s message', async ({ page }) => {
  test.setTimeout(60_000);
  await withGhDaemon(page, async (daemon, repo) => {
    const id = await openNewCard(page, repo, 'Lost worktree', true);
    await pickPanelEntry(page, 'Pull requests');
    await expect(prBody(page)).toContainText('No changes yet');
    rmSync(wtOf(daemon, id), { recursive: true, force: true });
    await prBody(page).getByRole('button', { name: 'Refresh', exact: true }).click();
    // Git's own message, naming the folder; no list, and the branch and the rest stay.
    await expect(prBody(page).getByRole('alert')).toContainText(wtOf(daemon, id));
    await expect(changeList(page)).toHaveCount(0);
    await expect(prBody(page)).toContainText(`tabsh/${id}`);
  });
});

test('F6.7: once merge cleanup has cleared the worktree the tab says "No worktree", keeps the PR link and lists no files', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const { repo, bare } = makeRepoWithOrigin();
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-clean-')));
  const mergedFlag = path.join(ghDir, 'merged');
  const headFile = path.join(ghDir, 'head-oid');
  const gh = path.join(ghDir, 'fake-gh');
  writeFileSync(
    gh,
    `#!/bin/sh
if [ "$1" = pr ] && [ "$2" = create ]; then echo ${PR_URL}; exit 0; fi
if [ "$1" = pr ] && [ "$2" = view ]; then
  HEAD=$(cat '${headFile}' 2>/dev/null || echo abc)
  if [ -f '${mergedFlag}' ]; then S=MERGED; else S=OPEN; fi
  echo "{\\"state\\":\\"$S\\",\\"url\\":\\"${PR_URL}\\",\\"baseRefName\\":\\"main\\",\\"headRefOid\\":\\"$HEAD\\"}"
  exit 0
fi
exit 1
`,
  );
  execFileSync('chmod', ['+x', gh]);
  let daemon = await startDaemon({ env: { TABSH_GH: gh } });
  try {
    await setOnboarded(page, daemon, true);
    await setProviders(page, daemon);
    await openApp(page, daemon);
    const id = await openNewCard(page, repo, 'Cleaned up', true);
    const wt = wtOf(daemon, id);
    writeFileSync(path.join(wt, 'work.txt'), 'work\n');
    runGit(wt, 'add', '.');
    runGit(wt, 'commit', '-qm', 'work');
    await pickPanelEntry(page, 'Pull requests');
    await expect(changeRow(page, 'work.txt')).toBeVisible();
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions/${id}/pr`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: {},
    });
    expect(made.ok()).toBe(true);
    await expect(prBody(page).getByRole('link', { name: /pull request/i })).toHaveAttribute('href', PR_URL);

    // The PR merges: its head is on origin/main and gh says MERGED. Restarting the daemon
    // ends the card's shell and runs its merge cleanup at startup, as the merged PR cleanup
    // test above does; the page stays open on the same address and reconnects.
    runGit(wt, 'push', 'origin', 'HEAD:main');
    runGit(repo, 'fetch', 'origin');
    writeFileSync(headFile, runGit(wt, 'rev-parse', 'HEAD').toString().trim());
    writeFileSync(mergedFlag, '1');
    const { dir } = daemon;
    const port = Number(new URL(daemon.baseUrl).port);
    await daemon.stop();
    daemon = await startDaemon({ env: { TABSH_GH: gh }, dir, port });
    await expect.poll(() => existsSync(wt), { timeout: 20_000 }).toBe(false);

    await expect(prBody(page)).toContainText('No worktree', { timeout: 20_000 });
    await expect(prBody(page).getByRole('link', { name: /pull request/i })).toHaveAttribute('href', PR_URL);
    await expect(prBody(page).getByText('Merged', { exact: true })).toBeVisible();
    await expect(changeList(page)).toHaveCount(0);
    await expect(prBody(page).getByRole('button', { name: 'Refresh', exact: true })).toHaveCount(0);
  } finally {
    await daemon.cleanup();
    rmSync(repo, { recursive: true, force: true });
    rmSync(bare, { recursive: true, force: true });
    rmSync(ghDir, { recursive: true, force: true });
  }
});
