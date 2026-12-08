// Shared New card helpers: the dialog now opens on the project picker, so
// specs that need the compose step pick a folder through "Use a folder…".
import type { Page } from '@playwright/test';
import { expect } from '../fixture.ts';

/** Open New card in `status` and reach compose with `path` as a one-off folder. */
export async function openCompose(
  page: Page,
  path: string,
  status: 'Backlog' | 'In progress' = 'Backlog',
): Promise<void> {
  await page.locator(`[aria-label="New card in ${status}"]`).click();
  const dialog = page.locator('#new-card');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('option', { name: 'Use a folder…' }).click();
  const cwd = dialog.locator('input[name="cwd"]');
  await expect(cwd).toBeVisible();
  await cwd.fill(path);
  // Enter picks the typed path when the list is empty or confirms the field.
  await cwd.press('Enter');
  await expect(dialog.locator('textarea[name="prompt"]')).toBeVisible();
}
