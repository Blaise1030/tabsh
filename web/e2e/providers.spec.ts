// Agent providers, end to end: added and edited in the command palette (its
// input becomes a text box), saved on the daemon, offered by New card; a
// name with markup stays text.
import type { Page } from '@playwright/test';
import { DEFAULT_PROVIDERS } from '../src/app/settings/schema.ts';
import { expect, openApp, test } from './fixture.ts';
import { openCompose } from './helpers/new-card.ts';

const item = (page: Page, label: string) => page.locator(`#palette [data-slot="command-item"][data-filter="${label}"]`);

async function type(page: Page, text: string): Promise<void> {
  await page.locator('#palette-input').fill(text);
  await page.locator('#palette-input').press('Enter');
}

test('a provider is added and edited in the palette and offered by New card', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const before = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  // New card is reached from the board's columns, not its setup screen;
  // other specs on this daemon leave providers of their own.
  await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: { ...before, boardOnboarded: true, providers: DEFAULT_PROVIDERS },
  });
  await openApp(page, daemon);
  await page.locator('#settings-btn').click();
  await item(page, 'Agent providers…').click();
  await item(page, 'Add provider…').click();
  await type(page, 'Codex');
  await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Another provider has that name/);
  await type(page, 'Aider <b>x</b>');
  await item(page, 'Startup command…').click();
  await expect(page.locator('#palette-input')).toHaveValue('aider <b>x</b> {prompt}');
  await type(page, 'aider --message {prompt}');
  await item(page, 'Resume command…').click();
  await type(page, 'aider --restore-chat-history');
  await expect(item(page, 'Resume command…')).toContainText('aider --restore-chat-history');
  await expect(page.locator('#palette b')).toHaveCount(0);

  await expect
    .poll(async () => (await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json()).providers)
    .toContainEqual({ name: 'Aider <b>x</b>', command: 'aider --message {prompt}', resume: 'aider --restore-chat-history' });

  await page.locator('#palette-input').press('Escape'); // back to the providers list
  await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Search providers/);
  await page.locator('#palette-input').press('Escape'); // back to the root page
  await page.locator('#palette-input').press('Escape'); // closed
  await page.locator('#board-btn').click();
  await openCompose(page, '/tmp');
  await page.locator('#new-card button[aria-label="Agent"]').click();
  const options = page.locator('#new-card [role="menu"][aria-label="Agent"] [role="menuitemradio"]');
  await expect(options).toHaveText(['Claude Code', 'Codex', 'Cursor CLI', 'OpenCode', 'Aider <b>x</b>']);
  await page.keyboard.press('Escape'); // the menu closes, not the dialog
  await expect(options.first()).toBeHidden();
  await page.locator('#new-card').getByRole('button', { name: 'Close' }).filter({ visible: true }).click();
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: before });
});
