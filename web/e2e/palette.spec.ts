// The command palette, end to end: Solid UI's Command in a Solid UI Dialog.
// After a page change the arrow keys and the filter must work on the new
// page's rows, not the old page's.
import type { Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { dropSessions, expect, openApp, setOnboarded, test } from './fixture.ts';

// The palette's rows are the Command's items (`data-slot="command-item"`);
// only the rows the search matches are on the page, so every row is shown.
const palette = (page: Page) => page.getByRole('dialog', { name: 'Command menu' });
const items = (page: Page) => palette(page).locator('[data-slot="command-item"]');
const shown = items;
const active = (page: Page) => palette(page).locator('[data-slot="command-item"][data-highlighted]');

test('arrow keys work after changing page', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await page.locator('#settings-btn').click();
  await expect(palette(page)).toBeVisible();
  await page.locator('#palette-input').fill('theme');
  await expect(active(page)).toHaveAttribute('data-filter', 'Theme…');
  await page.keyboard.press('Enter');
  await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Search themes/);
  // The page starts on the current theme, the first item.
  await expect(active(page)).toHaveAttribute('data-filter', await items(page).nth(0).getAttribute('data-filter') ?? '');

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  const third = await items(page).nth(2).getAttribute('data-filter');
  expect(third).toBeTruthy();
  await expect(active(page)).toHaveCount(1);
  await expect(active(page)).toHaveAttribute('data-filter', third as string);

  await page.locator('#palette-input').pressSequentially('solarized');
  await expect(shown(page)).toHaveCount(2);
  await expect(shown(page).nth(0)).toHaveAttribute('data-filter', 'Solarized Dark');
  await expect(shown(page).nth(1)).toHaveAttribute('data-filter', 'Solarized Light');
});

const sessionRows = (page: Page) => items(page).and(page.locator('[data-session]'));
// The dialog stays on the page while closed: a missing one fails, not passes.
// Not on the page before it first opens: closed.
const paletteOpen = (page: Page) =>
  page.locator('#palette').evaluateAll((ds) => ds.some((d) => (d as HTMLElement).checkVisibility()));
const urlTab = (page: Page) => new URL(page.url()).searchParams.get('tab');

// A named card, made on the daemon; the app picks it up from the board events.
async function namedSession(page: Page, daemon: Daemon, name: string): Promise<string> {
  const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { name },
  });
  expect(res.ok()).toBe(true);
  const { id } = (await res.json()) as { id: string };
  await expect(page.locator(`#tabs .tab:not(.mirror)`, { hasText: name })).toHaveCount(1);
  return id;
}

// The palette's default keybinding: ⌘K on a Mac, Ctrl+Shift+K elsewhere.
async function openPaletteWithKeys(page: Page): Promise<void> {
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+K' : 'Control+Shift+K');
  await expect.poll(() => paletteOpen(page)).toBe(true);
}

test.describe('sessions in the palette', () => {
  test.beforeEach(async ({ page, daemon }) => dropSessions(page, daemon));
  test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

  test('typing part of a title lists that session, and Enter goes to it', async ({ page, daemon }) => {
    await openApp(page, daemon);
    const login = await namedSession(page, daemon, 'fix login bug');
    await namedSession(page, daemon, 'write release notes');
    await openPaletteWithKeys(page);
    await page.locator('#palette-input').fill('login');
    await expect(sessionRows(page)).toHaveCount(1);
    await expect(sessionRows(page).first()).toHaveAttribute('data-filter', 'fix login bug');
    await expect(active(page)).toHaveAttribute('data-session', login);
    await page.keyboard.press('Enter');
    await expect.poll(() => paletteOpen(page)).toBe(false);
    await expect.poll(() => urlTab(page)).toBe(login);
    await expect(page.locator('#tabs .tab:not(.mirror)[aria-selected="true"]')).toContainText('fix login bug');
  });

  test('> and part of a title lists only the sessions it matches', async ({ page, daemon }) => {
    await openApp(page, daemon);
    await namedSession(page, daemon, 'fix login bug');
    await namedSession(page, daemon, 'login page theme');
    await namedSession(page, daemon, 'write release notes');
    await openPaletteWithKeys(page);
    await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /> for sessions/);
    await page.locator('#palette-input').fill('>login');
    await expect(shown(page)).toHaveCount(2);
    await expect(sessionRows(page)).toHaveCount(2);
    // Without the prefix, settings match too.
    await page.locator('#palette-input').fill('theme');
    await expect(sessionRows(page)).toHaveCount(1);
    await expect(shown(page).filter({ hasNot: page.locator('[data-session]') })).not.toHaveCount(0);
    await expect(shown(page).nth(0)).toHaveAttribute('data-filter', 'login page theme');
    await page.locator('#palette-input').fill('>theme');
    await expect(shown(page)).toHaveCount(1);
  });

  test('with an empty search the recent sessions come first', async ({ page, daemon }) => {
    await openApp(page, daemon);
    const a = await namedSession(page, daemon, 'alpha');
    const b = await namedSession(page, daemon, 'bravo');
    await page.locator('#tabs .tab:not(.mirror)', { hasText: 'alpha' }).click();
    await expect.poll(() => urlTab(page)).toBe(a);
    await page.locator('#tabs .tab:not(.mirror)', { hasText: 'bravo' }).click();
    await expect.poll(() => urlTab(page)).toBe(b);
    await openPaletteWithKeys(page);
    // Sessions lead the list: the one visited before this one first.
    await expect(shown(page).first()).toHaveAttribute('data-session', a);
    await expect(sessionRows(page)).toHaveCount(3);
    await expect(sessionRows(page).last()).toHaveAttribute('data-session', b);
    await page.keyboard.press('Enter');
    await expect.poll(() => urlTab(page)).toBe(a);
  });

  // The slice's flow: the shortcut opens a Solid UI Command; a title narrows
  // it to that session, `>` to sessions only; on a sub-page ↓ ↓ Enter runs the
  // highlighted row.
  test('the palette is a Solid UI Command: search, > for sessions, arrows on a sub-page', async ({ page, daemon }) => {
    const headers = { Authorization: `Bearer ${daemon.token}` };
    const settings = async () => (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    const before = await settings();
    await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...before, tabGrouping: 'none' } });
    try {
      await openApp(page, daemon);
      const login = await namedSession(page, daemon, 'fix login bug');
      await namedSession(page, daemon, 'write release notes');
      await openPaletteWithKeys(page);
      await expect(palette(page).locator('[data-slot="command"]')).toBeVisible();
      await expect(palette(page).getByRole('combobox')).toBeFocused();

      await page.keyboard.type('login bug');
      await expect(items(page)).toHaveCount(1);
      await expect(items(page).first()).toHaveAttribute('data-session', login);
      await expect(items(page).first()).toHaveAttribute('role', 'option');

      await page.locator('#palette-input').fill('>');
      await expect(sessionRows(page)).toHaveCount(3);
      await expect(items(page)).toHaveCount(3);

      await page.locator('#palette-input').fill('group tabs');
      await expect(active(page)).toHaveAttribute('data-filter', 'Group tabs…');
      await page.keyboard.press('Enter');
      await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Group tabs/);
      await expect(items(page)).toHaveCount(3);
      await expect(active(page)).toHaveAttribute('data-filter', 'No grouping');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await expect(active(page)).toHaveAttribute('data-filter', 'By tag');
      await page.keyboard.press('Enter');
      await expect.poll(() => paletteOpen(page)).toBe(false);
      await expect.poll(async () => (await settings()).tabGrouping).toBe('tag');
    } finally {
      await page.request.put(`${daemon.baseUrl}/api/settings`, {
        headers,
        data: { ...(await settings()), tabGrouping: before.tabGrouping },
      });
    }
  });

  // A user rename: the tab shows it at once, and the daemon keeps it pinned,
  // so the shell's title no longer replaces it.
  test('Rename session… renames the open tab and pins the name', async ({ page, daemon }) => {
    await openApp(page, daemon);
    const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: {},
    });
    const { id, pinned } = (await res.json()) as { id: string; pinned: boolean };
    expect(pinned).toBe(false);
    await expect.poll(() => page.locator(`#tabs .tab:not(.mirror)`).count()).toBeGreaterThan(1);
    const url = new URL(page.url());
    url.searchParams.set('tab', id);
    await page.goto(url.toString());
    await expect.poll(() => urlTab(page)).toBe(id);

    await openPaletteWithKeys(page);
    await page.locator('#palette-input').fill('rename');
    await expect(active(page)).toHaveAttribute('data-filter', 'Rename session…');
    await page.keyboard.press('Enter');
    // A blank name is refused, and nothing is saved.
    await page.locator('#palette-input').fill('   ');
    await page.keyboard.press('Enter');
    await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /name can’t be empty/);
    await page.locator('#palette-input').fill('  my renamed session ');
    await page.keyboard.press('Enter');
    await expect.poll(() => paletteOpen(page)).toBe(false);

    await expect(page.locator('#tabs .tab:not(.mirror)[aria-selected="true"] .tab-name')).toHaveText(
      'my renamed session',
    );
    const list = async () =>
      (
        (await (
          await page.request.get(`${daemon.baseUrl}/api/sessions`, {
            headers: { Authorization: `Bearer ${daemon.token}` },
          })
        ).json()) as { id: string; name: string; pinned: boolean }[]
      ).find((s) => s.id === id);
    await expect.poll(async () => (await list())?.name).toBe('my renamed session');
    expect((await list())?.pinned).toBe(true);
    // A shell title, as another window would send it, leaves the name alone.
    const title = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: '~/elsewhere', auto: true },
    });
    expect(title.status()).toBe(204);
    expect((await list())?.name).toBe('my renamed session');
  });

  test('on the board, going to a session opens its card in the drawer', async ({ page, daemon }) => {
    await openApp(page, daemon);
    const login = await namedSession(page, daemon, 'fix login bug');
    const url = new URL(page.url());
    url.searchParams.set('view', 'board');
    url.searchParams.delete('tab');
    await page.goto(url.toString());
    await expect(page.locator('#board')).toBeVisible();
    await openPaletteWithKeys(page);
    await page.locator('#palette-input').fill('>login');
    await page.keyboard.press('Enter');
    await expect.poll(() => urlTab(page)).toBe(login);
    await expect.poll(() => new URL(page.url()).searchParams.get('drawer')).toBe('1');
    await expect(page.locator('#board')).toBeVisible();
  });
});

// The page's own shortcuts wait while the palette, a modal, is open: New card
// would open a second modal over it, and Toggle board change the page under it.
test('page shortcuts do nothing while the palette is open', async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  try {
    await openApp(page, daemon);
    await openPaletteWithKeys(page);
    const board = await page.locator('#board').isVisible();
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Shift+KeyC' : 'Alt+Shift+KeyN');
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+KeyB' : 'Control+Shift+KeyB');
    await page.waitForTimeout(300);
    await expect(page.locator('#new-card')).toBeHidden();
    expect(await page.locator('#board').isVisible()).toBe(board);
    expect(await paletteOpen(page)).toBe(true);
  } finally {
    await setOnboarded(page, daemon, false);
  }
});

// Saved board views are in the palette: picking one applies it; Clear view
// turns it off.
test.describe('board views in the palette', () => {
  // The daemon is shared by the worker: put the setup screen back after.
  test.afterEach(async ({ page, daemon }) => setOnboarded(page, daemon, false));

test('a saved board view is picked and cleared from the palette', async ({ page, daemon }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('tabsh.boardViews', '[{"id":"v","name":"Shipping","query":"tag:ship"}]');
  });
  await setOnboarded(page, daemon, true); // the filter shows once the board is set up
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  const chip = page.locator('#board-view-chip');
  await expect(chip).toBeHidden();
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.locator('#palette-input').fill('View: Ship');
  await expect(active(page)).toHaveAttribute('data-filter', 'View: Shipping');
  await page.keyboard.press('Enter');
  await expect.poll(() => paletteOpen(page)).toBe(false);
  await expect(chip).toBeVisible();
  await expect(chip).toHaveText('Shipping');
  await page.locator('#settings-btn').click();
  await expect.poll(() => paletteOpen(page)).toBe(true);
  await page.locator('#palette-input').fill('Clear view');
  await expect(active(page)).toHaveAttribute('data-filter', 'Clear view');
  await page.keyboard.press('Enter');
  await expect(chip).toBeHidden();
});
});

// A page left open across a daemon update asks for chunks the new binary no
// longer serves: the palette can't load, and a banner offers a reload
// instead of the button doing nothing.
test.describe('a chunk that fails to load', () => {
  // Routes don't see what a service worker serves.
  test.use({ serviceWorkers: 'block' });
  test('the palette shows a reload banner', async ({ page, daemon }) => {
  await page.route(/\/_astro\/palette\./, (route) => route.abort());
  await openApp(page, daemon);
  await page.locator('#settings-btn').click();
  const banner = page.getByRole('alert').filter({ hasText: "Couldn't load part of tabsh" });
  await expect(banner).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Reload' })).toBeVisible();
  await expect(palette(page)).toBeHidden();
});
});

// The Board layout row is three: one per layout, the shown one hinted Active.
test('the palette has a row per board layout', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await page.locator('#board-btn').click(); // columns, the board showing
  await expect(page.locator('#board')).toBeVisible();
  const settings = async () =>
    (await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: { Authorization: `Bearer ${daemon.token}` } })).json())
      .boardLayout;
  const open = async () => {
    await page.locator('#settings-btn').click();
    await expect.poll(() => paletteOpen(page)).toBe(true);
    await page.locator('#palette-input').fill('Board layout');
  };

  await open();
  await expect(items(page)).toHaveCount(3);
  await expect(items(page).nth(0)).toHaveAttribute('data-filter', 'Board layout: Columns');
  await expect(items(page).nth(1)).toHaveAttribute('data-filter', 'Board layout: List');
  await expect(items(page).nth(2)).toHaveAttribute('data-filter', 'Board layout: Focus');
  // Only the shown one says Active.
  await expect(items(page).filter({ hasText: 'Active' })).toHaveCount(1);
  await expect(items(page).nth(0)).toContainText('Active');
  await expect(palette(page).getByText('Board layout', { exact: true })).toHaveCount(0);

  await items(page).nth(2).click();
  await expect.poll(() => paletteOpen(page)).toBe(false);
  await expect(page.locator('#board')).toContainClass('focus');
  expect(await settings()).toBe('focus');
  await open();
  await expect(items(page).filter({ hasText: 'Active' })).toHaveCount(1);
  await expect(items(page).nth(2)).toContainText('Active');

  await items(page).nth(1).click();
  await expect(page.locator('#board')).toContainClass('list');
  await expect(page.locator('#board')).not.toContainClass('focus');
  expect(await settings()).toBe('list');
  await open();
  await items(page).nth(0).click();
  await expect(page.locator('#board')).not.toContainClass('list');
  await expect(page.locator('#board')).not.toContainClass('focus');
  expect(await settings()).toBe('columns');
});
