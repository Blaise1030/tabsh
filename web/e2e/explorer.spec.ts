// The file explorer as a panel tab, end to end: pick Panel, Explorer in a
// project, see its files (ignored ones left out, names rendered as text), click
// one and have it open in a File tab while the Explorer tab stays, come back to the
// tab again, and see the folders-only note where a
// project is too big to list.
import { cdInTerminal, closeExplorer, expect, newTab, openApp, openExplorer, test } from './fixture.ts';

const MARKUP = '<img src=x onerror=alert(1)>.txt';

test('the explorer tab shows the tab\'s project and opens a file in a File tab', async ({ page, daemon, project, crowd }) => {
  // A file name that ran script would raise an alert.
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  const tabs = page.locator('#panel').getByRole('tab');
  const explorerTab = page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true });
  const toggleKey = 'ControlOrMeta+Shift+E';

  await openApp(page, daemon);
  // Inside src/: the tree is still rooted at the repo.
  await cdInTerminal(page, `${project}/src`, 'in-src');

  await test.step('F4.1: Panel, Explorer opens a tab on the repo root', async () => {
    await expect(page.locator('#panel')).toBeHidden();
    await openExplorer(page);
    await expect(tabs).toHaveCount(1);
    await expect(explorerTab).toHaveAttribute('aria-selected', 'true');
    // The tab is in the panel, to the right of the agent.
    const x = async (sel: string) => (await page.locator(sel).boundingBox())!.x;
    expect(await x('#explorer')).toBeGreaterThan(await x('#terms'));
    expect(await page.locator('#panel #explorer').count()).toBe(1);
    for (const name of ['README.md', 'src', 'docs', '.env.example']) await expect(row(name)).toBeVisible();
    await expect(row('target')).toHaveCount(0);
    await expect(row('main.rs')).toHaveCount(0); // src is closed
  });

  await test.step('a name that is markup shows as text', async () => {
    await expect(row(MARKUP)).toBeVisible();
    const img = await page.locator('file-tree-container').evaluate((host) => host.shadowRoot?.querySelector('img'));
    expect(img).toBeNull();
  });

  await test.step('F4.2: clicking a file opens a File tab, selected; Explorer stays', async () => {
    await row('src').click();
    await row('main.rs').click();
    await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('main.rs');
    await expect(tabs).toHaveCount(2);
    await expect(page.locator('#panel').getByRole('tab', { name: 'main.rs', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(explorerTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('#explorer')).toBeHidden();
  });

  await test.step('picking the Explorer tab again shows the tree as it was', async () => {
    await explorerTab.click();
    await expect(page.locator('#explorer')).toBeVisible();
    await expect(row('main.rs')).toBeVisible(); // src is still open
    await expect(page.locator('#panel .pane-view:not([hidden])')).toHaveCount(0);
  });

  await test.step('F2.3: picking Explorer from the Panel menu again selects the tab it has', async () => {
    await page.locator('#panel').getByRole('tab', { name: 'main.rs', exact: true }).click();
    await openExplorer(page);
    await expect(tabs).toHaveCount(2);
  });

  await test.step('the shortcut closes the Explorer tab, and opens it again', async () => {
    await page.locator('.term.active').click();
    await page.keyboard.press(toggleKey);
    await expect(explorerTab).toHaveCount(0);
    await expect(page.locator('#explorer')).toBeHidden();
    await page.keyboard.press(toggleKey);
    await expect(explorerTab).toHaveAttribute('aria-selected', 'true');
    await expect(row('README.md')).toBeVisible();
  });

  await test.step('a reload keeps the selected Explorer tab', async () => {
    await page.reload();
    await expect(page.locator('#tabs .tab').first()).toBeVisible();
    await expect(explorerTab).toHaveAttribute('aria-selected', 'true');
    await expect(row('README.md')).toBeVisible();
  });

  await test.step('the old link, explorer=1, selects the Explorer tab', async () => {
    await closeExplorer(page);
    const url = new URL(page.url());
    url.searchParams.delete('panel');
    url.searchParams.delete('file');
    url.searchParams.set('explorer', '1');
    await page.goto(`${url.toString()}#token=${daemon.token}`);
    await expect(explorerTab).toHaveAttribute('aria-selected', 'true');
    await expect.poll(() => new URL(page.url()).searchParams.get('panel')).toBe('explorer');
    expect(new URL(page.url()).searchParams.get('explorer')).toBeNull();
  });

  await test.step('a place with too many files says so, and lists only its first level', async () => {
    await newTab(page);
    await cdInTerminal(page, crowd, 'in-crowd');
    await openExplorer(page);
    await expect(page.locator('#explorer-note')).toBeVisible();
    await expect(page.locator('#explorer-note')).toContainText('Too many files');
    await expect(row('f0')).toBeVisible();
    await expect(row('README.md')).toHaveCount(0); // not the previous card's tree
  });

  expect(dialogs).toEqual([]);
});
