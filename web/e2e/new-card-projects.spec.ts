// New card's project list: pick, search, add, remove, use a folder once.
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, openApp, setOnboarded, test } from './fixture.ts';

test.beforeEach(async ({ page, daemon }) => setOnboarded(page, daemon, true));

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
        lastProject: b,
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
    await expect(dialog.getByText('↑↓ Navigate · Enter Select · Esc Close')).toBeVisible();
    // lastProject = b → highlighted
    await expect(dialog.getByRole('option', { name: path.basename(b) })).toHaveAttribute(
      'data-highlighted',
      '',
    );

    await search.fill('proj-a');
    await expect(dialog.getByRole('option', { name: path.basename(a) })).toBeVisible();
    await expect(dialog.getByRole('option', { name: path.basename(b) })).toHaveCount(0);
    await expect(dialog.getByRole('option', { name: 'Use a folder…' })).toBeVisible();
    await expect(dialog.getByRole('option', { name: 'Add project…' })).toBeVisible();
    await search.fill('');
    await dialog.getByRole('option', { name: path.basename(a) }).click();

    const prompt = dialog.locator('textarea[name="prompt"]');
    await expect(prompt).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Project' })).toContainText(path.basename(a));
    await prompt.fill('keep me');
    await dialog.getByRole('button', { name: 'Project' }).click();
    await expect(search).toBeFocused();
    await dialog.getByRole('option', { name: path.basename(a) }).click();
    await expect(prompt).toHaveValue('keep me');
    await dialog.getByRole('button', { name: 'Create card' }).click();
    await expect(page.locator('#board .board-card').filter({ hasText: 'keep me' })).toBeVisible();
    const list = await (
      await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers })
    ).json();
    const made = (list as { name: string; cwd: string | null }[]).find((s) => s.name === 'keep me');
    expect(made?.cwd).toBe(a);
    const settings = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    expect(settings.lastProject).toBe(a);

    // Use a folder…
    await page.locator('[aria-label="New card in Backlog"]').click();
    await dialog.getByRole('option', { name: 'Use a folder…' }).click();
    await dialog.locator('input[name="cwd"]').fill(once);
    await dialog.locator('input[name="cwd"]').press('Enter');
    await expect(dialog.getByRole('button', { name: 'Folder' })).toBeVisible();
    await dialog.locator('input[name="cwd"]').press('Backspace'); // empty → already on compose; go via chip
    await dialog.getByRole('button', { name: 'Folder' }).click();
    await expect(dialog.getByRole('option', { name: 'Use a folder…' })).toBeVisible();
    await page.keyboard.press('Escape');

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
