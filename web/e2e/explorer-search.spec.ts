// Searching the explorer by name, end to end: `/` opens the search field from
// a focused row, typing filters to matches and their folders, Enter opens the
// focused match in the pane, Escape restores the tree with its open folders,
// live updates still reach a filtered tree, and the palette's "Search files"
// opens the Explorer tab and the field.
import { cdInTerminal, expect, newTab, openApp, openExplorer, test, typeInTerminal } from './fixture.ts';

test('search filters the tree by name, opens a match and restores the tree', async ({ page, daemon, project }) => {
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  const field = page.locator('#explorer').getByPlaceholder('Search…');
  const open = page.locator('#explorer [data-file-tree-search-container]'); // stays in the DOM, closed
  const within = { timeout: 3_000 };

  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openExplorer(page);
  // First listing after open can trail the cwd mark; wait for the repo root.
  await expect(row('README.md')).toBeVisible({ timeout: 10_000 });
  await expect(row('docs')).toBeVisible({ timeout: 10_000 });
  await row('docs').click(); // open, so that Escape has folders to restore
  await expect(row('docs')).toHaveAttribute('aria-expanded', 'true');

  await test.step('/ opens the search field from a focused row', async () => {
    await row('README.md').focus();
    await page.keyboard.press('/');
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('');
  });

  await test.step('typing filters to matches and their folders', async () => {
    await page.keyboard.type('main');
    await expect(row('main.rs')).toBeVisible();
    await expect(row('src')).toBeVisible();
    await expect(row('README.md')).toHaveCount(0);
    await expect(row('.env.example')).toHaveCount(0);
  });

  await test.step('Enter opens the focused match in the pane', async () => {
    await page.keyboard.press('Enter');
    await expect(page.locator('#panel')).toBeVisible();
    await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('main.rs');
  });

  await test.step('Escape clears the search and keeps the open folders', async () => {
    await page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true }).click(); // back from the File tab
    await row('src').focus();
    await page.keyboard.press('/');
    await expect(field).toBeFocused();
    await page.keyboard.type('read');
    await expect(row('docs')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(open).toHaveAttribute('data-open', 'false');
    await expect(row('README.md')).toBeVisible();
    await expect(row('docs')).toHaveAttribute('aria-expanded', 'true');
  });

  await test.step('live updates still apply while searching', async () => {
    // A blur closes the search, so the file is made by a command that waits:
    // typed in the terminal first, landing while the search is open.
    await typeInTerminal(page, 'sleep 2 && touch src/new-file.rs');
    await page.keyboard.press('Enter');
    await row('src').focus();
    await page.keyboard.press('/');
    await page.keyboard.type('new');
    await expect(row('main.rs')).toHaveCount(0);
    await expect(row('new-file.rs')).toBeVisible({ timeout: 6_000 });
    await page.keyboard.press('Escape');
  });

  await test.step('the palette opens the Explorer tab with the field focused', async () => {
    await page.keyboard.press('ControlOrMeta+Shift+KeyE');
    await expect(page.locator('#explorer')).toBeHidden();
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('#palette').getByRole('option', { name: /^Search files(?!…)/ }).click();
    await expect(page.locator('#explorer')).toBeVisible();
    await expect(field).toBeFocused();
  });
});

test('the search shortcut focuses the field, opening the Explorer tab first if needed', async ({ page, daemon, project }) => {
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  const field = page.locator('#explorer').getByPlaceholder('Search…');
  const open = page.locator('#explorer [data-file-tree-search-container]');
  const tab = page.locator('#tabs .tab[aria-selected="true"] span');

  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openExplorer(page);
  await expect(row('README.md')).toBeVisible({ timeout: 10_000 });

  await test.step('from the terminal, with the Explorer tab selected', async () => {
    await page.locator('.term.active').click();
    await page.keyboard.press('ControlOrMeta+Shift+KeyF');
    await expect(field).toBeFocused();
    await page.keyboard.type('main');
    await expect(row('main.rs')).toBeVisible();
    await expect(row('README.md')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(open).toHaveAttribute('data-open', 'false');
  });

  await test.step('with the Explorer tab closed, it opens first', async () => {
    await page.keyboard.press('ControlOrMeta+Shift+KeyE');
    await expect(page.locator('#explorer')).toBeHidden();
    await page.locator('.term.active').click();
    await page.keyboard.press('ControlOrMeta+Shift+KeyF');
    await expect(page.locator('#explorer')).toBeVisible();
    await expect(field).toBeFocused();
    await page.keyboard.press('Escape');
  });

  await test.step('F2.7: with the Explorer tab open but another tab selected, it is selected and the field focused', async () => {
    await row('README.md').click();
    await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('README.md');
    await expect(page.locator('#explorer')).toBeHidden();
    await page.locator('.term.active').click();
    await page.keyboard.press('ControlOrMeta+Shift+KeyF');
    await expect(page.locator('#explorer')).toBeVisible();
    await expect(page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.locator('#panel').getByRole('tab')).toHaveCount(2); // no second Explorer
    expect(new URL(page.url()).searchParams.get('panel')).toBe('explorer');
    await expect(field).toBeFocused();
    await page.keyboard.press('Escape');
  });

  await test.step('F2.7: `/` on the tab strip, with another tab selected, selects Explorer and focuses the field', async () => {
    await page.locator('#panel').getByRole('tab', { name: 'README.md', exact: true }).click();
    await expect(page.locator('#explorer')).toBeHidden();
    // An arrow moves the focus along the strip without picking: the Explorer's tab has it, unselected.
    await page.locator('#panel').getByRole('tab', { name: 'README.md', exact: true }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true })).toBeFocused();
    await page.keyboard.press('/');
    await expect(page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(field).toBeFocused();
    await expect(field).toHaveValue(''); // the slash opened the field; it was not typed into it
    await expect(page.locator('#panel').getByRole('tab')).toHaveCount(2);
    await page.keyboard.press('Escape');
  });

  await test.step('the terminal never receives the keystroke', async () => {
    // A key that reached the shell would be typed into the line (Ctrl-F shows
    // as ^F), so the command, split around the shortcut, would no longer
    // rename the tab to "kept".
    await typeInTerminal(page, "printf '\\033]0;ke");
    await page.keyboard.press('ControlOrMeta+Shift+KeyF');
    await expect(field).toBeFocused();
    await page.keyboard.press('Escape');
    await typeInTerminal(page, "pt\\007'");
    await page.keyboard.press('Enter');
    await expect(tab).toHaveText('kept');
  });
});

// F2.7 on a card that has no Explorer tab yet, while the page still holds the tree another
// card's Explorer drew: the field opens on the new card's own listing, and stays open.
test("the search shortcut on another card opens the field on that card's tree", async ({ page, daemon, twins }) => {
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  const field = page.locator('#explorer').getByPlaceholder('Search…');

  await openApp(page, daemon);
  await cdInTerminal(page, twins.alpha, 'in-alpha');
  await openExplorer(page);
  await row('alpha.md').click(); // a File tab is selected; the first card's tree is out of sight
  await expect(page.locator('#explorer')).toBeHidden();

  await newTab(page);
  await cdInTerminal(page, twins.beta, 'in-beta');
  await page.locator('.term.active').click();
  await page.keyboard.press('ControlOrMeta+Shift+KeyF');
  await expect(row('beta.md')).toBeVisible();
  await expect(row('alpha.md')).toHaveCount(0);
  await expect(field).toBeFocused();
  await page.waitForTimeout(500); // a late close of the field would show by now
  await expect(field).toBeFocused();
});
