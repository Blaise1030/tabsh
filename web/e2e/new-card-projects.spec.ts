// New card's project list: pick, search, add, remove, use a folder once.
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, openApp, setOnboarded, test } from './fixture.ts';

test.beforeEach(async ({ page, daemon }) => setOnboarded(page, daemon, true));

test('project row Remove stays inside the New card dialog', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  // Long path + long name: the row used to spill Remove past the dialog edge.
  const deep = realpathSync(
    mkdtempSync(path.join(tmpdir(), 'tabsh-demo-a-very-long-project-name-vw9Yrq-')),
  );
  try {
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: {
        ...now,
        boardOnboarded: true,
        projects: [{ name: path.basename(deep), path: deep }],
      },
    });
    expect(put.status()).toBe(204);

    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('[aria-label="New card in Backlog"]').click();
    const dialog = page.locator('#new-card');
    await expect(dialog).toBeVisible();
    const row = dialog.getByRole('option', { name: path.basename(deep) });
    await row.hover();
    await expect(row).toHaveAttribute('data-highlighted', '');
    const remove = dialog.getByRole('button', { name: `Remove ${path.basename(deep)}` });
    await expect(remove).toBeVisible();
    const dialogBox = await dialog.boundingBox();
    const removeBox = await remove.boundingBox();
    expect(dialogBox).toBeTruthy();
    expect(removeBox).toBeTruthy();
    expect(removeBox!.x + removeBox!.width).toBeLessThanOrEqual(dialogBox!.x + dialogBox!.width + 1);
  } finally {
    rmSync(deep, { recursive: true, force: true });
  }
});

test('New card opens on projects: search, pick, chip, add, remove, use a folder', async ({
  page,
  daemon,
}) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const a = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-proj-a-')));
  const b = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-proj-b-')));
  const once = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-once-')));
  const added = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-added-')));
  try {
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: {
        ...now,
        boardOnboarded: true,
        projects: [
          { name: path.basename(a), path: a },
          { name: path.basename(b), path: b },
        ],
      },
    });
    expect(put.status()).toBe(204);

    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('[aria-label="New card in Backlog"]').click();
    const dialog = page.locator('#new-card');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId('new-card-step')).toHaveText('pick');
    const search = dialog.getByPlaceholder('Search projects…');
    await expect(search).toBeVisible();
    await expect(search).toBeFocused();
    // The first row is highlighted; ArrowDown past the two actions reaches
    // a, Enter selects
    await expect(dialog.getByRole('option', { name: 'Use a folder…' })).toHaveAttribute('data-highlighted', '');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(dialog.getByRole('option', { name: path.basename(a) })).toHaveAttribute(
      'data-highlighted',
      '',
    );
    await page.keyboard.press('Enter');    const prompt = dialog.locator('textarea[name="prompt"]');
    await expect(prompt).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Project' })).toContainText(path.basename(a));
    await dialog.getByRole('button', { name: 'Project' }).click();
    await expect(search).toBeFocused();

    await search.fill('proj-a');
    await expect(dialog.getByRole('option', { name: path.basename(a) })).toBeVisible();
    await expect(dialog.getByRole('option', { name: path.basename(b) })).toHaveCount(0);
    await expect(dialog.getByRole('option', { name: 'Use a folder…' })).toBeVisible();
    await expect(dialog.getByRole('option', { name: 'Add project…' })).toBeVisible();
    await search.fill('');
    await dialog.getByRole('option', { name: path.basename(a) }).click();
    await expect(prompt).toHaveValue('');
    await prompt.fill('keep me');
    await dialog.getByRole('button', { name: 'Create card' }).click();
    await expect(page.locator('#board .board-card').filter({ hasText: 'keep me' })).toBeVisible();
    const list = await (
      await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers })
    ).json();
    const made = (list as { name: string; cwd: string | null }[]).find((s) => s.name === 'keep me');
    expect(made?.cwd).toBe(a);

    // Use a folder… once: Create uses that cwd
    await page.locator('[aria-label="New card in Backlog"]').click();
    await dialog.getByRole('option', { name: 'Use a folder…' }).click();
    await dialog.locator('input[name="cwd"]').fill(once);
    await dialog.locator('input[name="cwd"]').press('Enter');
    await expect(dialog.getByRole('button', { name: 'Folder' })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Folder' })).toContainText(path.basename(once));
    await prompt.fill('once folder');
    await dialog.getByRole('button', { name: 'Create card' }).click();
    await expect(page.locator('#board .board-card').filter({ hasText: 'once folder' })).toBeVisible();
    const afterOnce = await (
      await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers })
    ).json();
    const onceCard = (afterOnce as { name: string; cwd: string | null }[]).find(
      (s) => s.name === 'once folder',
    );
    expect(onceCard?.cwd).toBe(once);
    // Add project…
    await page.locator('[aria-label="New card in Backlog"]').click();
    await dialog.getByRole('option', { name: 'Add project…' }).click();
    await expect(dialog.getByRole('heading', { name: 'Add project' })).toBeVisible();
    await dialog.locator('input[name="cwd"]').fill(added);
    await dialog.locator('input[name="cwd"]').press('Enter');
    await expect(dialog.getByRole('button', { name: 'Project' })).toContainText(path.basename(added));
    await dialog.getByRole('button', { name: 'Close' }).filter({ visible: true }).click();

    await page.reload();
    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('[aria-label="New card in Backlog"]').click();
    await expect(dialog.getByRole('option', { name: path.basename(added) })).toBeVisible();

    // Add again → no duplicate; Remove → gone, card stays
    await dialog.getByRole('option', { name: 'Add project…' }).click();
    await dialog.locator('input[name="cwd"]').fill(added);
    await dialog.locator('input[name="cwd"]').press('Enter');
    await dialog.getByRole('button', { name: 'Project' }).click();
    const options = dialog.getByRole('option', { name: path.basename(added) });
    await expect(options).toHaveCount(1);
    await options.hover();
    await dialog.getByRole('button', { name: `Remove ${path.basename(added)}` }).click();
    await expect(dialog.getByRole('option', { name: path.basename(added) })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('#board .board-card').filter({ hasText: 'keep me' })).toBeVisible();
  } finally {
    for (const d of [a, b, once, added]) rmSync(d, { recursive: true, force: true });
  }
});

test('a path typed and entered before its search answers is the one used', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const typed = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-typed-')));
  const recent = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-recent-')));
  try {
    // A card in `recent`, so the folder list opens offering it.
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { cwd: recent, command: 'sh', name: 'recent card' },
    });
    expect(made.ok()).toBe(true);
    // The folder search answers late: Enter lands while the list still shows
    // the recent folders.
    await page.route('**/api/files/folders**', async (route) => {
      await new Promise((r) => setTimeout(r, 1_000));
      await route.continue();
    });
    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('[aria-label="New card in Backlog"]').click();
    const dialog = page.locator('#new-card');
    await dialog.getByRole('option', { name: 'Use a folder…' }).click();
    const cwd = dialog.locator('input[name="cwd"]');
    await expect(cwd).toHaveAttribute('aria-expanded', 'true'); // the recent folders, listed
    await cwd.fill(typed);
    await cwd.press('Enter');
    await expect(dialog.getByRole('button', { name: 'Folder' })).toContainText(path.basename(typed));
  } finally {
    rmSync(typed, { recursive: true, force: true });
    rmSync(recent, { recursive: true, force: true });
  }
});

test('project picker: no X, actions above the projects, tight edge padding, room above Use a folder…', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const a = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-layout-a-')));
  try {
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: { ...now, boardOnboarded: true, projects: [{ name: path.basename(a), path: a }] },
    });
    expect(put.status()).toBe(204);

    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('[aria-label="New card in Backlog"]').click();
    const dialog = page.locator('#new-card');
    await expect(dialog.getByRole('combobox', { name: 'Search projects' })).toBeVisible();

    // No X on the picker; Esc still closes it.
    await expect(dialog.getByRole('button', { name: 'Close' }).filter({ visible: true })).toHaveCount(0);

    // Measured once the dialog's open animation has settled.
    await dialog.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
    // "Use a folder…" and "Add project…" sit above the project rows.
    const use = await dialog.getByRole('option', { name: 'Use a folder…' }).boundingBox();
    const add = await dialog.getByRole('option', { name: 'Add project…' }).boundingBox();
    const row = await dialog.getByRole('option', { name: path.basename(a) }).boundingBox();
    expect(use && add && row).toBeTruthy();
    expect(use!.y).toBeLessThan(add!.y);
    // Same row height as a project row.
    expect(use!.height).toBeCloseTo(row!.height, 0); // subpixel font metrics differ by CI
    expect(add!.height).toBeCloseTo(row!.height, 0);
    expect(add!.y).toBeLessThan(row!.y);

    // Tight inset: the search field sits within 8px of the dialog's edges.
    const box = await dialog.boundingBox();
    const search = await dialog.locator('[data-ui="command-input-wrapper"]').boundingBox();
    expect(search!.x - box!.x).toBeLessThanOrEqual(8);
    expect(search!.y - box!.y).toBeLessThanOrEqual(8);
    // ...but "Use a folder…" doesn't butt against the search field.
    expect(use!.y - (search!.y + search!.height)).toBeGreaterThanOrEqual(6);

    // Footer hints render their keys with the Kbd component.
    await expect(dialog.locator('kbd[data-slot="kbd"]:visible')).toHaveText(['↑', '↓', 'Enter', 'Esc']);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  } finally {
    rmSync(a, { recursive: true, force: true });
  }
});

test('clearing the project search highlights the first row, Use a folder…, again', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const a = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-clear-a-')));
  try {
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: { ...now, boardOnboarded: true, projects: [{ name: path.basename(a), path: a }] },
    });
    expect(put.status()).toBe(204);

    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('[aria-label="New card in Backlog"]').click();
    const dialog = page.locator('#new-card');
    const search = dialog.getByRole('combobox', { name: 'Search projects' });
    const useFolder = dialog.getByRole('option', { name: 'Use a folder…' });
    const project = dialog.getByRole('option', { name: path.basename(a) });
    await expect(project).toBeVisible();
    await expect(useFolder).toHaveAttribute('data-highlighted', '');
    await search.fill(path.basename(a));
    await expect(project).toHaveAttribute('data-highlighted', '');
    // Cleared as a user would: select it all, then Backspace.
    await search.press('ControlOrMeta+a');
    await search.press('Backspace');
    await expect(search).toHaveValue('');
    await expect(useFolder).toHaveAttribute('data-highlighted', '');
    await expect(project).not.toHaveAttribute('data-highlighted', '');
  } finally {
    rmSync(a, { recursive: true, force: true });
  }
});

test('removing the highlighted project during a search highlights the next match', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const a = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-rm-a-')));
  const b = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-rm-b-')));
  try {
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: {
        ...now,
        boardOnboarded: true,
        projects: [
          { name: path.basename(a), path: a },
          { name: path.basename(b), path: b },
        ],
      },
    });
    expect(put.status()).toBe(204);

    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('[aria-label="New card in Backlog"]').click();
    const dialog = page.locator('#new-card');
    const search = dialog.getByRole('combobox', { name: 'Search projects' });
    await search.fill('tabsh-rm-');
    const first = dialog.getByRole('option', { name: path.basename(a) });
    await expect(first).toHaveAttribute('data-highlighted', '');
    await dialog.getByRole('button', { name: `Remove ${path.basename(a)}` }).click();
    await expect(first).toHaveCount(0);
    await expect(dialog.getByRole('option', { name: path.basename(b) })).toHaveAttribute('data-highlighted', '');
    await search.press('Enter');
    await expect(dialog.getByRole('button', { name: 'Project' })).toContainText(path.basename(b));
  } finally {
    rmSync(a, { recursive: true, force: true });
    rmSync(b, { recursive: true, force: true });
  }
});

test('typing in the project search then Enter picks the first matching project', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const a = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-enter-a-')));
  const b = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-enter-b-')));
  try {
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: {
        ...now,
        boardOnboarded: true,
        projects: [
          { name: path.basename(a), path: a },
          { name: path.basename(b), path: b },
        ],
      },
    });
    expect(put.status()).toBe(204);

    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('[aria-label="New card in Backlog"]').click();
    const dialog = page.locator('#new-card');
    const search = dialog.getByRole('combobox', { name: 'Search projects' });
    await expect(search).toBeFocused();
    await search.fill(path.basename(b));
    await search.press('Enter');
    await expect(dialog.getByRole('button', { name: 'Project' })).toContainText(path.basename(b));

    // With nothing matching, Enter falls to "Use a folder…".
    await dialog.getByRole('button', { name: 'Project' }).click();
    await expect(search).toBeFocused();
    await search.fill('zzz-no-such-project');
    await search.press('Enter');
    await expect(dialog.getByRole('heading', { name: 'Use a folder' })).toBeVisible();
  } finally {
    rmSync(a, { recursive: true, force: true });
    rmSync(b, { recursive: true, force: true });
  }
});
