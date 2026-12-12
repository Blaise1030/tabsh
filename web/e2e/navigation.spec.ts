// URL navigation, end to end: a tab switch is a navigation, so Back and
// Forward walk the tabs, a reload keeps the tab, and a `?tab=` that names no
// tab, or a tab closed elsewhere, falls back to a shown tab with the URL
// fixed by a replace. Each test starts from one tab: the daemon is shared by
// the worker.
import { rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { cdInTerminal, expect, newTab, openApp, openExplorer, setOnboarded, termCellPoint, test, typeInTerminal } from './fixture.ts';

const tabs = (page: Page) => page.locator('#tabs .tab:not(.mirror)');
const urlTab = (page: Page) => new URL(page.url()).searchParams.get('tab');
// The strip's index of the selected tab.
const selected = (page: Page) =>
  tabs(page).evaluateAll((els) => els.findIndex((t) => t.getAttribute('aria-selected') === 'true'));

// Waits until the selected tab is the `i`th and the URL names it, then
// returns its id.
async function onTab(page: Page, i: number): Promise<string> {
  await expect(tabs(page).nth(i)).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => urlTab(page)).not.toBeNull();
  return urlTab(page) as string;
}

async function dropSessions(page: Page, daemon: Daemon): Promise<void> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers });
  for (const s of (await list.json()) as { id: string }[]) {
    await page.request.delete(`${daemon.baseUrl}/api/sessions/${s.id}`, { headers });
  }
}

test.beforeEach(async ({ page, daemon }) => dropSessions(page, daemon));
test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

test('Back and Forward walk the tabs', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await newTab(page);
  const b = await onTab(page, 1);
  await tabs(page).nth(0).click();
  const a = await onTab(page, 0);
  expect(a).not.toBe(b);

  await page.goBack();
  await expect(tabs(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  expect(urlTab(page)).toBe(b);

  await page.goForward();
  await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
  expect(urlTab(page)).toBe(a);
});

test('a reload keeps the tab', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await newTab(page);
  await tabs(page).nth(0).click();
  const a = await onTab(page, 0);
  const url = page.url();

  await page.reload();
  await expect(tabs(page)).toHaveCount(2);
  await onTab(page, 0);
  expect(page.url()).toBe(url);
  expect(urlTab(page)).toBe(a);
});

test('an unknown tab falls back to a shown tab', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=nope`);
  await expect(tabs(page).first()).toBeVisible();
  await expect.poll(() => selected(page)).toBeGreaterThanOrEqual(0);
  await expect.poll(() => urlTab(page)).not.toBe('nope');
  await onTab(page, await selected(page));
});

test('a tab closed elsewhere is replaced, not pushed', async ({ page, daemon }) => {
  await openApp(page, daemon);
  const a = await onTab(page, 0);
  await newTab(page);
  const b = await onTab(page, 1);

  const headers = { Authorization: `Bearer ${daemon.token}` };
  await page.request.delete(`${daemon.baseUrl}/api/sessions/${b}`, { headers });
  await expect(tabs(page)).toHaveCount(1);
  await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => urlTab(page)).toBe(a);

  // B's entry was replaced, so Back lands on a place that still exists.
  await page.goBack();
  await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => urlTab(page)).toBe(a);
});

test('the board is a place', async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await newTab(page);
  await onTab(page, 1);
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#board')).toBeHidden();
  await page.goBack();
  await onTab(page, 0);
  await expect(page.locator('#terms')).toBeVisible();
  await expect(page.locator('#board')).toBeHidden();
  await page.goForward();
  await onTab(page, 1);
  await page.goForward();
  await expect(page.locator('#board')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('view')).toBe('board');
});

// Files: the selected File tab and its line are part of the place.
const pane = (page: Page) => page.locator('#panel');
const fileTab = (page: Page, name: string) => pane(page).getByRole('tab', { name, exact: true });
const fileTabs = (page: Page) => pane(page).getByRole('tab');
const urlFile = (page: Page) => new URL(page.url()).searchParams.get('file');
const urlLine = (page: Page) => new URL(page.url()).searchParams.get('line');

// Has the shell print `shown` on a line of its own (`typed` is how the
// command spells it, so the command's own line doesn't match), then
// Cmd/Ctrl-clicks it: a terminal link, opened through go().
// `until` is an extra check that the click opened the right file, for when a
// tab with the same name is already showing and the head check would pass early.
async function openLink(page: Page, typed: string, shown: string, until?: () => Promise<void>): Promise<void> {
  await typeInTerminal(page, `echo ${typed}`);
  await page.keyboard.press('Enter');
  const name = shown.split(':')[0].split('/').pop() as string;
  await expect(async () => {
    const { x, y } = await termCellPoint(page, shown);
    await page.mouse.move(x, y); // hover first: the linkifier decorates on hover
    await page.keyboard.down('ControlOrMeta');
    try {
      await page.mouse.click(x, y);
    } finally {
      await page.keyboard.up('ControlOrMeta');
    }
    await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText(name, { timeout: 1_000 });
    await until?.();
  }).toPass({ timeout: 10_000 });
}

test('a file and line survive a reload', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, "src/main.rs':1'", 'src/main.rs:1');
  // The resolved path, so a reload after a `cd` reopens the same file.
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
  expect(urlLine(page)).toBe('1');
  const url = page.url();

  await page.reload();
  await expect(pane(page)).toBeVisible();
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('main.rs');
  expect(page.url()).toBe(url);
});

test('a reload reopens the card\'s files, with the same one selected', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'README.md', 'README.md');
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect(fileTabs(page)).toHaveCount(2);
  const url = page.url();

  await page.reload();
  await expect(fileTabs(page)).toHaveCount(2);
  await expect(fileTab(page, 'README.md')).toBeVisible();
  await expect(fileTab(page, 'main.rs')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('main.rs');
  expect(page.url()).toBe(url);

  // The other tab loads when it is picked.
  await fileTab(page, 'README.md').click();
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('README.md');
});

test('a card\'s file kept by an earlier version (tabsh.files) reopens once, and moves to tabsh.panel', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  const tab = await onTab(page, 0);
  await page.evaluate(
    ([id, file]) => {
      localStorage.removeItem('tabsh.panel');
      localStorage.setItem('tabsh.files', JSON.stringify({ [id]: file }));
    },
    [tab, `${project}/README.md`],
  );
  // The panel was open (the `panelOpen` setting), so the restored tab is on screen.
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, panelOpen: true } });
  await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${tab}`);
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('README.md');
  const kept = await page.evaluate(() => ({
    panel: localStorage.getItem('tabsh.panel'),
    legacy: localStorage.getItem('tabsh.files'),
  }));
  expect(JSON.parse(kept.panel as string)[tab]).toEqual({ files: [`${project}/README.md`] });
  expect(kept.legacy).toBeNull();
});

test('a path link opens a File tab and the panel; a second file opens a second tab beside it', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await expect(pane(page)).toBeHidden();

  await openLink(page, 'README.md', 'README.md');
  await expect(pane(page)).toBeVisible();
  await expect(fileTabs(page)).toHaveCount(1);
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);

  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect(fileTabs(page)).toHaveCount(2);
  await expect(fileTab(page, 'main.rs')).toHaveAttribute('aria-selected', 'true');
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'false');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);

  // Switching is a click on a tab, and the other tab stays.
  await fileTab(page, 'README.md').click();
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('README.md');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);
  await expect(fileTabs(page)).toHaveCount(2);
});

test('a relative link after a cd opens the file of the new folder, not the open one of the same name', async ({ page, daemon, twins }) => {
  writeFileSync(path.join(twins.alpha, 'README.md'), '# in alpha\n');
  writeFileSync(path.join(twins.beta, 'README.md'), '# in beta\n');
  await openApp(page, daemon);
  await cdInTerminal(page, twins.alpha, 'in-alpha');
  await openLink(page, 'README.md', 'README.md');
  await expect.poll(() => urlFile(page)).toBe(`${twins.alpha}/README.md`);
  await expect(fileTabs(page)).toHaveCount(1);

  await cdInTerminal(page, twins.beta, 'in-beta');
  // A tab named README.md is already open, so wait for the click to resolve
  // against the new folder, which can lag the shell's `cd`.
  await openLink(page, 'README.md', 'README.md', async () => {
    await expect.poll(() => urlFile(page), { timeout: 1_500 }).toBe(`${twins.beta}/README.md`);
  });
  await expect(fileTabs(page)).toHaveCount(2);
  await expect(page.locator('#panel .pane-view:not([hidden]) .cm-content, #panel .pane-view:not([hidden]) .pane-frame')).toHaveCount(1);
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-path')).toHaveAttribute('title', `${twins.beta}/README.md`);
});

test('opening a file that is open selects its tab and scrolls to the line', async ({ page, daemon, project }) => {
  writeFileSync(path.join(project, 'long.txt'), Array.from({ length: 300 }, (_, i) => `row ${i + 1}`).join('\n') + '\n');
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, "long.txt':3'", 'long.txt:3');
  await openLink(page, 'README.md', 'README.md');
  await expect(fileTabs(page)).toHaveCount(2);
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');

  await openLink(page, "long.txt':240'", 'long.txt:240');
  await expect(fileTabs(page)).toHaveCount(2); // no third tab
  await expect(fileTab(page, 'long.txt')).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => urlLine(page)).toBe('240');
  await expect(page.locator('#panel .pane-view:not([hidden]) .cm-content')).toContainText('row 240');
  await expect(page.locator('#panel .pane-view:not([hidden]) .cm-content')).not.toContainText(/\brow 3\b/);

  // The tab that is selected already: another line moves it, with no new tab.
  await openLink(page, "long.txt':10'", 'long.txt:10');
  await expect(fileTabs(page)).toHaveCount(2);
  await expect.poll(() => urlLine(page)).toBe('10');
  await expect(page.locator('#panel .pane-view:not([hidden]) .cm-content')).toContainText('row 10');
  await expect(page.locator('#panel .pane-view:not([hidden]) .cm-content')).not.toContainText(/\brow 240\b/);
});

test('Back returns to the previous File tab, Forward to the next', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'README.md', 'README.md');
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);

  await page.goBack();
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('README.md');
  expect(urlFile(page)).toBe(`${project}/README.md`);
  // Moving between tabs closes nothing.
  await expect(fileTabs(page)).toHaveCount(2);

  await page.goForward();
  await expect(fileTab(page, 'main.rs')).toHaveAttribute('aria-selected', 'true');
  expect(urlFile(page)).toBe(`${project}/src/main.rs`);
});

test('closing a File tab with unsaved edits asks; declining keeps the tab and the edit', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'README.md', 'README.md');
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
  await page.locator('#panel .pane-view:not([hidden]) .cm-content').click();
  await page.keyboard.press('ControlOrMeta+E');
  await page.keyboard.press('End');
  await page.keyboard.type('// edited');
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-dot')).toBeVisible();

  const asked: string[] = [];
  page.once('dialog', (d) => {
    asked.push(d.message());
    void d.dismiss();
  });
  await pane(page).getByRole('button', { name: 'Close main.rs' }).click();
  await expect.poll(() => asked.length).toBe(1);
  expect(asked[0]).toContain('main.rs');
  await expect(fileTabs(page)).toHaveCount(2);
  await expect(page.locator('#panel .pane-view:not([hidden]) .cm-content')).toContainText('// edited');

  // The edit is main.rs's, not the selected tab's: closing it from another tab asks too.
  await fileTab(page, 'README.md').click();
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  page.once('dialog', (d) => {
    asked.push(d.message());
    void d.dismiss();
  });
  await pane(page).getByRole('button', { name: 'Close main.rs' }).click();
  await expect.poll(() => asked.length).toBe(2);
  await expect(fileTabs(page)).toHaveCount(2);

  // Another tab's close asks nothing: only edits are at stake, and they are in main.rs.
  await pane(page).getByRole('button', { name: 'Close README.md' }).click();
  await expect(fileTabs(page)).toHaveCount(1);

  page.once('dialog', (d) => void d.accept());
  await pane(page).getByRole('button', { name: 'Close main.rs' }).click();
  await expect(pane(page)).toBeHidden();
  expect(urlFile(page)).toBeNull();
});

test('rapid Back keeps the latest', async ({ page, daemon, project }) => {
  writeFileSync(path.join(project, 'src/lib.rs'), 'pub fn lib() {}\n');
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'README.md', 'README.md');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
  await openLink(page, 'src/lib.rs', 'src/lib.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/lib.rs`);

  // The second Back starts while the first is still moving.
  await page.evaluate(async () => {
    await navigation.back().committed;
    await navigation.back().finished.catch(() => {});
  });
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  expect(urlFile(page)).toBe(`${project}/README.md`);
  await expect(fileTabs(page)).toHaveCount(3);
});

test('a deleted file is dropped quietly', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'README.md', 'README.md');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
  await expect(fileTabs(page)).toHaveCount(2);
  rmSync(path.join(project, 'README.md'));

  // A reload finds README gone from disk: it is dropped with the rest of the card's
  // files, not left as a tab that fails when it is picked (F8.1).
  await page.reload();
  await expect(fileTab(page, 'main.rs')).toHaveAttribute('aria-selected', 'true');
  await expect(fileTab(page, 'README.md')).toHaveCount(0);
  await expect(fileTabs(page)).toHaveCount(1);
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('main.rs');
});

test('a file deleted while its tab is open is dropped quietly when the tab is picked', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'README.md', 'README.md');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
  await expect(fileTabs(page)).toHaveCount(2);
  // README is a tab that is not loaded; it goes missing while the page is open (after the
  // reload's own check of the card's files has found it there).
  const checked = page.waitForResponse((r) => r.request().method() === 'HEAD' && r.url().includes('README.md'));
  await page.reload();
  await checked;
  await expect(fileTabs(page)).toHaveCount(2);
  rmSync(path.join(project, 'README.md'));
  await fileTab(page, 'README.md').click();
  await expect(fileTab(page, 'README.md')).toHaveCount(0);
  await expect(fileTabs(page)).toHaveCount(1);
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
});

test('a deleted file that is selected is dropped quietly too, and the other tab takes the selection', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'README.md', 'README.md');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
  await expect(fileTabs(page)).toHaveCount(2);
  rmSync(path.join(project, 'src/main.rs'));

  await page.reload();
  await expect(fileTab(page, 'main.rs')).toHaveCount(0);
  await expect(fileTabs(page)).toHaveCount(1);
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);
});

test('the Explorer tab is kept for the card across a reload, selected or not (F8.1)', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openExplorer(page);
  await openLink(page, 'README.md', 'README.md');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);
  const explorer = pane(page).getByRole('tab', { name: 'Explorer', exact: true });
  await expect(explorer).toHaveAttribute('aria-selected', 'false');

  // The URL selects the file, and the Explorer, which it does not name, is still a tab.
  await page.reload();
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  await expect(explorer).toHaveAttribute('aria-selected', 'false');

  // Closed, it stays closed.
  await page.getByRole('button', { name: 'Close Explorer', exact: true }).click();
  await expect(explorer).toHaveCount(0);
  await page.reload();
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  await expect(explorer).toHaveCount(0);
});

test('steps an overtaken Back never ran still run', async ({ page, daemon, project }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'README.md', 'README.md');
  await expect.poll(() => urlFile(page)).toBe(`${project}/README.md`);
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toBeVisible();
  // A URL that keeps the board and names another file.
  const q = new URLSearchParams(new URL(page.url()).search);
  q.set('file', `${project}/src/main.rs`);
  await page.evaluate((s) => navigation.navigate(`?${s}`).finished, q.toString());
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('main.rs');

  // The first Back (to README, board open) is overtaken while README loads;
  // the second (board closed) must still show README.
  await page.evaluate(async () => {
    await navigation.back().committed;
    await navigation.back().finished.catch(() => {});
  });
  await expect(page.locator('#board')).toBeHidden();
  expect(urlFile(page)).toBe(`${project}/README.md`);
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('README.md');
});

test('a tab switch overtaken mid-load is still undone', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  const a = await onTab(page, 0);
  await newTab(page);
  const b = await onTab(page, 1);
  // B shows README, then back on A, with no file.
  await page.evaluate(
    (u) => navigation.navigate(u).finished,
    `?view=terms&tab=${b}&file=${encodeURIComponent(`${project}/README.md`)}`,
  );
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('README.md');
  await tabs(page).nth(0).click();
  await onTab(page, 0);
  await expect(pane(page)).toBeHidden();

  // To B with another file, and Back to A before that file loads.
  await page.evaluate(
    async (u) => {
      await navigation.navigate(u).committed;
      await navigation.back().finished.catch(() => {});
    },
    `?view=terms&tab=${b}&file=${encodeURIComponent(`${project}/src/main.rs`)}`,
  );
  await expect(tabs(page).nth(0)).toHaveAttribute('aria-selected', 'true');
  expect(urlTab(page)).toBe(a);
  expect(urlFile(page)).toBeNull();
  await expect(pane(page)).toBeHidden();

  // B kept README, and a switch to it brings its File tabs back (and one of them into the URL).
  await tabs(page).nth(1).click();
  await expect(fileTab(page, 'README.md')).toBeVisible();
  await expect.poll(() => urlFile(page)).not.toBeNull();
  const shownFile = path.basename(urlFile(page) as string);
  await expect(fileTab(page, shownFile)).toHaveAttribute('aria-selected', 'true');
});

// The Explorer is a panel tab: selecting it is a step of history, so Back from a
// File tab returns to it and Forward goes on to the file again.
test('Back from a file returns to the Explorer tab, Forward to the file', async ({ page, daemon, project }) => {
  const explorerTab = page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true });
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openExplorer(page);
  await expect.poll(() => new URL(page.url()).searchParams.get('panel')).toBe('explorer');
  await row('README.md').click();
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => new URL(page.url()).searchParams.get('panel')).toBe('file');

  await page.goBack();
  await expect(explorerTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#explorer')).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get('panel')).toBe('explorer');
  // Going back past a selection never closes a tab.
  await expect(fileTab(page, 'README.md')).toHaveCount(1);

  await page.goForward();
  await expect(fileTab(page, 'README.md')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#explorer')).toBeHidden();
});

test("settings from the daemon don't move you", async ({ page, daemon }) => {
  await openApp(page, daemon);
  await openExplorer(page);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const got = await page.request.get(`${daemon.baseUrl}/api/settings`, { headers });
  const settings = (await got.json()) as Record<string, unknown>;
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: settings });
  await page.evaluate(() => dispatchEvent(new Event('focus')));
  await page.waitForTimeout(300);
  await expect(page.locator('#explorer')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('panel')).toBe('explorer');
});

// The palette: opening it is a push, its pages replace, and closing it never
// leaves a step that reopens it.
// Not on the page before it first opens: closed.
const paletteOpen = (page: Page) =>
  page.locator('#palette').evaluateAll((ds) => ds.some((d) => (d as HTMLElement).checkVisibility()));
const urlPalette = (page: Page) => new URL(page.url()).searchParams.get('palette');

test('Back closes the palette', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await onTab(page, 0);
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await expect.poll(() => urlPalette(page)).toBe('root');
  await page.goBack();
  await expect.poll(() => paletteOpen(page)).toBe(false);
  expect(urlPalette(page)).toBeNull();
});

test('Esc leaves no dead step', async ({ page, daemon }) => {
  await openApp(page, daemon);
  const a = await onTab(page, 0);
  await newTab(page);
  await onTab(page, 1);
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => paletteOpen(page)).toBe(false);
  await expect.poll(() => urlPalette(page)).toBeNull();
  await page.goBack();
  await onTab(page, 0);
  expect(urlTab(page)).toBe(a);
  expect(await paletteOpen(page)).toBe(false);
});

test("a palette action replaces the palette's step", async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await onTab(page, 0);
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.locator('#palette-input').fill('toggle board');
  await page.keyboard.press('Enter');
  await expect(page.locator('#board')).toBeVisible();
  await expect.poll(() => paletteOpen(page)).toBe(false);
  await expect.poll(() => urlPalette(page)).toBeNull();
  await page.goBack();
  await expect(page.locator('#board')).toBeHidden();
  expect(await paletteOpen(page)).toBe(false);
  expect(urlPalette(page)).toBeNull();
});

test('a reload reopens the palette page', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await onTab(page, 0);
  await page.locator('#settings-btn').click();
  await page.locator('#palette [data-slot="command-item"][data-filter="Theme…"]').click();
  await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Search themes/);
  await expect.poll(() => urlPalette(page)).toBe('theme');
  await page.reload();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Search themes/);
  expect(urlPalette(page)).toBe('theme');
});

// Back and Forward keys and palette entries.
const backKey = process.platform === 'darwin' ? 'Control+Shift+Minus' : 'Alt+Shift+ArrowLeft';

test('the Back key works from the terminal', async ({ page, daemon }) => {
  await openApp(page, daemon);
  const a = await onTab(page, 0);
  await newTab(page);
  await onTab(page, 1);
  await page.locator('.term.active').click();
  await page.keyboard.press(backKey);
  await onTab(page, 0);
  expect(urlTab(page)).toBe(a);
});

test('the Back key does nothing behind a dialog', async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await onTab(page, 0);
  await newTab(page);
  const b = await onTab(page, 1);
  await page.locator('#board-btn').click();
  await page.locator('#board .board-col[data-status="backlog"] header [aria-label^="New card"]').click();
  const dialog = page.locator('#new-card');
  await expect(dialog).toBeVisible();
  await page.keyboard.press(backKey);
  await page.waitForTimeout(300);
  await expect(dialog).toBeVisible();
  expect(urlTab(page)).toBe(b);
});

test('the palette offers Go back', async ({ page, daemon }) => {
  await openApp(page, daemon);
  const a = await onTab(page, 0);
  await newTab(page);
  await onTab(page, 1);
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.locator('#palette-input').fill('go back');
  await page.keyboard.press('Enter');
  await expect.poll(() => paletteOpen(page)).toBe(false);
  await onTab(page, 0);
  expect(urlTab(page)).toBe(a);
});

test('a stale URL is fixed', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await onTab(page, 0);
  const app = page.url().split('?')[0];
  await page.goto(`${app}?tab=nope&file=../../nope&line=abc&view=grid`);
  // An unknown view falls back to the board, the app's home.
  await expect(page.locator('#board')).toBeVisible();
  await expect.poll(() => urlTab(page)).not.toBe('nope');
  const q = new URL(page.url()).searchParams;
  expect(q.get('tab')).toBeTruthy();
  for (const k of ['file', 'line', 'view']) expect(q.has(k)).toBe(false);
  await expect(page.locator('#file-pane')).toBeHidden();
});

test('the Back key closes the palette and stays on the tab', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await onTab(page, 0);
  await newTab(page);
  const b = await onTab(page, 1);
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.keyboard.press(backKey);
  await expect.poll(() => paletteOpen(page)).toBe(false);
  expect(urlTab(page)).toBe(b);
  expect(urlPalette(page)).toBeNull();
});

test("Back after a palette action goes to the place before it, not past it", async ({ page, daemon }) => {
  await openApp(page, daemon);
  await onTab(page, 0);
  await newTab(page);
  const b = await onTab(page, 1);
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.locator('#palette-input').fill('toggle file explorer');
  await page.keyboard.press('Enter');
  await expect.poll(() => paletteOpen(page)).toBe(false);
  await expect(page.locator('#explorer')).toBeVisible();
  await page.locator('.term.active').click();
  const entry = () => page.evaluate(() => navigation.currentEntry?.index ?? -1);
  const at = await entry();
  await page.keyboard.press(backKey);
  // Back moved one entry, to the one before the action: this tab's, not the one before it. The
  // panel still holds its Explorer tab, which a place without a selection falls back to.
  await expect.poll(entry).toBe(at - 1);
  expect(urlTab(page)).toBe(b);
  await expect(page.locator('#explorer')).toBeVisible();
});

test('a fresh launch reopens the remembered file and keeps the keyboard in the terminal', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);

  // A terminal launch: no tab or file in the URL.
  await page.goto(`${daemon.baseUrl}/app/?view=terms`);
  await expect(page.locator('#tabs .tab').first()).toBeVisible();
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('main.rs');
  await expect.poll(() => urlFile(page)).toBe(`${project}/src/main.rs`);
  // Give a stray focus() time to land, then check where the keyboard is.
  await page.waitForTimeout(500);
  const inTerm = await page.evaluate(() => !!document.activeElement?.closest('.term.active'));
  expect(inTerm).toBe(true);
});

// A move that doesn't switch tabs leaves the keyboard where it was: the
// router must not let the Navigation API reset focus to the page.
const inActiveTerm = (page: Page) => page.evaluate(() => !!document.activeElement?.closest('.term.active'));
const explorerKey = process.platform === 'darwin' ? 'Meta+Shift+KeyE' : 'Control+Shift+KeyE';
const forwardKey = process.platform === 'darwin' ? 'Control+Shift+Equal' : 'Alt+Shift+ArrowRight';

test('Back and Forward in the same tab keep the keyboard in the terminal', async ({ page, daemon, project }) => {
  const explorerTab = page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true });
  await openApp(page, daemon);
  await onTab(page, 0);
  await cdInTerminal(page, project, 'in-project');
  await page.locator('.term.active').click();
  await page.keyboard.press(explorerKey);
  await expect(page.locator('#explorer')).toBeVisible();
  await expect.poll(() => inActiveTerm(page)).toBe(true);
  await openLink(page, 'src/main.rs', 'src/main.rs');
  await expect(explorerTab).toHaveAttribute('aria-selected', 'false');
  // A clicked link takes the keyboard into its file; the moves below are the ones that must not.
  await page.locator('.term.active').click();
  await expect.poll(() => inActiveTerm(page)).toBe(true);

  await page.keyboard.press(backKey);
  await expect(explorerTab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#explorer')).toBeVisible();
  await expect.poll(() => inActiveTerm(page)).toBe(true);

  await page.keyboard.press(forwardKey);
  await expect(explorerTab).toHaveAttribute('aria-selected', 'false');
  await expect(page.locator('#explorer')).toBeHidden();
  await expect.poll(() => inActiveTerm(page)).toBe(true);

  await page.goBack();
  await expect(explorerTab).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => inActiveTerm(page)).toBe(true);
});

test('closing the palette gives the keyboard back to the terminal', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await onTab(page, 0);
  await page.locator('.term.active').click();
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.keyboard.press('Escape');
  await expect.poll(() => paletteOpen(page)).toBe(false);
  await expect.poll(() => urlPalette(page)).toBeNull();
  await expect.poll(() => inActiveTerm(page)).toBe(true);

  // "Go back" from the palette, staying on the tab: the place before the explorer
  // names no selection, so the panel's Explorer tab is selected again.
  await page.keyboard.press(explorerKey);
  await expect(page.locator('#explorer')).toBeVisible();
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.locator('#palette-input').fill('go back');
  await page.keyboard.press('Enter');
  await expect.poll(() => paletteOpen(page)).toBe(false);
  await expect(page.locator('#explorer')).toBeVisible();
  await expect.poll(() => inActiveTerm(page)).toBe(true);
});

// Hiding the explorer while the keyboard is inside it must not strand focus
// on <body>: the router resets nothing, so the explorer hands it back. The
// shortcut closes its tab.
test('closing the explorer from the tree gives the keyboard back to the terminal', async ({ page, daemon, project }) => {
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  const settled = () => page.evaluate(() => navigation.transition === null);
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'in-project');
  await page.locator('.term.active').click();

  await page.keyboard.press(explorerKey);
  await expect(page.locator('#explorer')).toBeVisible();
  await row('src').click();
  await expect(row('src')).toBeFocused();
  await page.keyboard.press(explorerKey);
  await expect(page.locator('#explorer')).toBeHidden();
  await expect.poll(settled).toBe(true);
  await expect.poll(() => inActiveTerm(page)).toBe(true);

  // Back can hide it too: from the Explorer, with the keyboard in its tree, to the File tab it came from.
  await page.keyboard.press(explorerKey);
  await expect(page.locator('#explorer')).toBeVisible();
  await row('README.md').click();
  await expect(page.locator('#explorer')).toBeHidden();
  await page.locator('#panel').getByRole('tab', { name: 'Explorer', exact: true }).click();
  await row('src').click();
  await expect(row('src')).toBeFocused();
  await page.goBack();
  await expect(page.locator('#explorer')).toBeHidden();
  await expect.poll(settled).toBe(true);
  // The File tab it returns to was opened by a click, so its editor takes the keyboard: not <body>.
  await expect.poll(() => page.evaluate(() => document.activeElement !== document.body)).toBe(true);
});

// A sync (here the window's `focus`) that lists a new session before the
// POST that made it has answered must not open it a second time.
test('a session listed by a sync before its POST answers opens once', async ({ page, daemon }) => {
  let slowed = false;
  await page.route('**/api/sessions', async (route) => {
    if (route.request().method() !== 'POST' || slowed) return route.continue();
    slowed = true;
    const res = await route.fetch();
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await new Promise((r) => setTimeout(r, 1500));
    await route.fulfill({ response: res });
  });
  await page.goto(`${daemon.baseUrl}/app/#token=${daemon.token}`);
  await expect(tabs(page).first()).toBeVisible();
  await page.waitForTimeout(2500);
  await expect(tabs(page)).toHaveCount(1);
  await expect(page.locator('.term')).toHaveCount(1);
  await expect(page.locator('.term.active')).toHaveCount(1);
});
