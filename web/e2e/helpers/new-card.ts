// Shared New card helpers: the dialog now opens on the project picker, so
// specs that need the compose step pick a folder through "Use a folder…".
import type { Page } from '@playwright/test';
import { expect } from '../fixture.ts';

/** Board columns use "In progress"; Focus renames that column "Working". */
export type NewCardColumn = 'Backlog' | 'In progress' | 'Working';

function newCardButton(page: Page, status: NewCardColumn) {
  if (status === 'Backlog') return page.locator('[aria-label="New card in Backlog"]');
  return page.locator('[aria-label="New card in In progress"], [aria-label="New card in Working"]');
}

/**
 * Reach compose with `path` as a one-off folder.
 * If compose is already showing (caller attached images / set chips), leave it.
 * Otherwise dismiss a half-open picker and open in `status`.
 */
export async function openCompose(
  page: Page,
  path: string,
  status: NewCardColumn = 'Backlog',
): Promise<void> {
  const dialog = page.locator('#new-card');
  // A dialog fading out after Escape or a submit is still visible, and its
  // step is already back to compose: wait it out rather than take it as open.
  const closing = () => dialog.evaluate((el) => el.hasAttribute('data-ending-style') || !el.hasAttribute('data-open'));
  if ((await dialog.isVisible()) && (await closing())) await expect(dialog).toBeHidden();
  if (await dialog.isVisible()) {
    const step = (await dialog.getByTestId('new-card-step').textContent())?.trim();
    if (step === 'compose') return;
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  }
  await newCardButton(page, status).first().click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole('option', { name: 'Use a folder…' }).click();
  const cwd = dialog.locator('input[name="cwd"]');
  await expect(cwd).toBeVisible();
  await cwd.fill(path);
  // Enter picks the typed path when the list is empty or confirms the field.
  await cwd.press('Enter');
  await expect(dialog.locator('textarea[name="prompt"]')).toBeVisible();
  await expect(dialog.getByTestId('new-card-step')).toHaveText('compose');
}
