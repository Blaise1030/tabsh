// The file pane, in a File tab of the panel, end to end: a theme change re-themes the open file in
// place, keeping its one frame or editor, the unsaved dot and the edit.
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cdInTerminal, expect, openApp, openExplorer, showExplorer, test } from './fixture.ts';

const shown = (page: Page) => page.locator('#panel .pane-view:not([hidden])');

// Picks `name` from the palette's theme page.
async function pickTheme(page: Page, name: string): Promise<void> {
  await page.locator('#settings-btn').click();
  await expect.poll(() => page.locator('#palette').evaluate((d) => d.checkVisibility())).toBe(true);
  await page.locator('#palette-input').fill('theme');
  await expect(page.locator('#palette-menu [data-slot="command-item"][data-highlighted]')).toHaveAttribute('data-filter', 'Theme…');
  await page.keyboard.press('Enter');
  await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Search themes/);
  await page.locator('#palette-input').fill(name);
  await expect(page.locator('#palette-menu [data-slot="command-item"][data-highlighted]')).toHaveAttribute('data-filter', name);
  await page.keyboard.press('Enter');
  await expect.poll(() => page.locator('#palette').evaluate((d) => d.checkVisibility())).toBe(false);
}

// One frame or one editor, never both or two.
async function oneBody(page: Page): Promise<void> {
  await expect(shown(page)).toHaveCount(1);
  await expect(shown(page).locator('.pane-frame, .cm-editor')).toHaveCount(1);
}

test('a theme change keeps the edit and the dirty dot', async ({ page, daemon, project }) => {
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  const toggle = () => shown(page).locator('.pane-head button[title^="Edit"], .pane-head button[title^="Preview"]');

  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openExplorer(page);
  await row('README.md').click();
  await expect(shown(page).locator('.pane-head')).toContainText('README.md');
  await expect(shown(page).locator('.pane-frame')).toHaveCount(1);

  // Edit: the source in CodeMirror, then a change.
  await toggle().click();
  await expect(shown(page).locator('.cm-content')).toBeVisible();
  await shown(page).locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('typed here');
  await expect(shown(page).locator('.pane-dot')).toBeVisible();

  await pickTheme(page, 'Solarized Light');
  await oneBody(page);
  await expect(shown(page).locator('.cm-editor')).toHaveCount(1);
  await expect(shown(page).locator('.pane-dot')).toBeVisible();
  await expect(shown(page).locator('.cm-content')).toContainText('typed here');

  // The preview of the edited text, re-themed in its one frame.
  await toggle().click();
  await expect(shown(page).locator('.pane-frame')).toHaveCount(1);
  await expect(shown(page).frameLocator('.pane-frame').locator('body')).toContainText('typed here');
  await pickTheme(page, 'Solarized Dark');
  await oneBody(page);
  await expect(shown(page).frameLocator('.pane-frame').locator('body')).toContainText('typed here');
  await expect(shown(page).locator('.pane-dot')).toBeVisible();

  await toggle().click();
  await oneBody(page);
  await expect(shown(page).locator('.cm-content')).toContainText('typed here');
  await expect(shown(page).locator('.pane-dot')).toBeVisible();
});

test('save in a File tab writes that tab\'s file and clears its dot', async ({ page, daemon, project }) => {
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  const tab = (name: string) => page.locator('#panel').getByRole('tab', { name, exact: true });
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openExplorer(page);
  await row('README.md').click();
  await showExplorer(page);
  await row('src').click();
  await row('main.rs').click();
  await expect(tab('main.rs')).toHaveAttribute('aria-selected', 'true');
  await expect(tab('README.md')).toBeVisible();

  await shown(page).locator('.cm-content').click();
  await page.keyboard.press('ControlOrMeta+E');
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('// saved from a tab');
  await expect(shown(page).locator('.pane-dot')).toBeVisible();
  await page.keyboard.press('ControlOrMeta+s');
  await expect(shown(page).locator('.pane-dot')).toBeHidden();
  await expect.poll(() => readFileSync(path.join(project, 'src/main.rs'), 'utf8')).toContain('// saved from a tab');
  expect(readFileSync(path.join(project, 'README.md'), 'utf8')).toBe('# project\n');
});
