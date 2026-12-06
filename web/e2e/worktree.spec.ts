// Worktree cards, end to end: a card ticked Worktree starts in its own
// worktree on tabsh/<id>; a plain card lands in the repo root; a failed
// creation shows the git error in the dialog and leaves no card.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { startDaemon, type Daemon } from './daemon.ts';
import { expect, openApp, setOnboarded, termText, TEST_PROVIDERS, test } from './fixture.ts';

const PRINT = 'pwd; git branch --show-current; echo';
const col = (page: Page, status: string) => page.locator(`#board .board-col[data-status="${status}"]`);
const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });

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

async function boardAlone(page: Page): Promise<void> {
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await expect(page.locator('#frame')).toBeHidden();
}

async function fillDialog(page: Page, prompt: string, repo: string, worktree: boolean): Promise<void> {
  await page.locator('#new-card button[aria-label="Folder"]').click();
  await page.locator('#new-card input[name="cwd"]').fill(repo);
  await page.locator('#new-card textarea[name="prompt"]').fill(prompt);
  const toggle = page.locator('#new-card input[aria-label="Worktree"]');
  if (worktree) {
    await expect(toggle).toBeEnabled({ timeout: 10_000 });
    await expect(page.locator('#new-card')).toContainText('tabsh/');
    await toggle.check();
  }
  await page.locator('#new-card button[aria-label="Agent"]').click();
  await page.locator('#new-card').getByRole('menuitemradio', { name: PRINT, exact: true }).click();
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
    await col(page, 'in_progress').locator('header .btn').click();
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
    await col(page, 'in_progress').locator('header .btn').click();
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
    await col(page, 'in_progress').locator('header .btn').click();
    await fillDialog(page, 'Doomed one', repo, true);
    await page.locator('#new-card button[type="submit"]').click();
    const err = page.locator('#new-card .new-card-error');
    await expect(err).toBeVisible({ timeout: 10_000 });
    await expect(err).not.toHaveText('');
    await page.locator('#new-card').locator('button[aria-label="Close"]').click();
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
