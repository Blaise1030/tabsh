// The board, end to end (the agent is `true`, so the real `claude` never
// starts; the launch line is covered by the daemon's tests): a new card waits
// in Backlog with the board still open, and dragging it to In progress starts
// its agent (and a drop types nothing into a terminal); one made from another
// column starts at once; a status set through the daemon's API (as `tabsh status` does) moves it and
// colours its tab; dragging moves it on; a name with markup stays text; tags
// ticked in the Tags panel show on the card; the folder is searched as it's typed;
// attached images reach the agent's prompt as paths.
// A new card is titled by its prompt, so cards are found by their prompts.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { hugeicons } from '../src/app/kit/hugeicons.ts';
import type { Daemon } from './daemon.ts';
import {
  cdInTerminal,
  closeExplorer,
  expect,
  leaveBoard,
  newTab,
  openApp,
  openExplorer,
  setOnboarded,
  TEST_PROVIDERS,
  test,
  typeInTerminal,
} from './fixture.ts';

// A provider whose agent writes its prompt to a file.
const WRITES_PROMPT = "printf '%s' {prompt} > prompt.txt";

// The welcome tour's preview reuses these classes, so the board is named.
const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });
const col = (page: Page, status: string) => page.locator(`#board .board-col[data-status="${status}"]`);
const visibleMenu = (page: Page) => page.getByRole('menu', { name: 'Card' });

// Opens Archived, which starts folded (to a strip, in the columns layout).
async function openArchived(page: Page): Promise<void> {
  const toggle = col(page, 'archived').locator('.col-toggle');
  if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  await expect(col(page, 'archived').locator('.board-cards')).toBeVisible();
}

// Opens the board on its own: with a tab open it shows that tab in its
// drawer, so this closes the drawer, giving the columns the whole width.
async function boardAlone(page: Page): Promise<void> {
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await expect(page.locator('#frame')).toBeHidden();
}

// Fills in and submits the New card dialog, by default with an agent that
// exits at once (`command` names one of the providers `setOnboarded` sets).
async function newCard(
  page: Page,
  prompt: string,
  cwd: string,
  command = 'true',
  status: 'Backlog' | 'In progress' | 'Working' = 'Backlog',
): Promise<void> {
  const { openCompose, pickAgent } = await import('./helpers/new-card.ts');
  await openCompose(page, cwd, status);
  const dialog = page.locator('#new-card');
  await dialog.locator('textarea[name="prompt"]').fill(prompt);
  await pickAgent(page, command);
  await dialog.getByRole('button', { name: 'Create card' }).click();
  await expect(dialog).toBeHidden();
}

// These cards need the columns, not the setup screen.
test.beforeEach(async ({ page, daemon }) => setOnboarded(page, daemon, true));

// The daemon is shared by the worker's later specs, some of which count tabs:
// leave it with no sessions.
test.afterEach(async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers });
  for (const s of (await list.json()) as { id: string }[]) {
    await page.request.delete(`${daemon.baseUrl}/api/sessions/${s.id}`, { headers });
  }
});

test('a fresh settings blob opens the board as a list', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  // Put only the flags: every other field falls back to the app's defaults.
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: { welcomeSeen: true, boardOnboarded: true },
  });
  expect(put.status()).toBe(204);
  await page.goto(`${daemon.baseUrl}/app/#token=${daemon.token}`);

  const board = page.locator('#board');
  await expect(board).toBeVisible();
  await expect(board).toContainClass('list');
  expect(new URL(page.url()).searchParams.get('view')).toBeNull();
});

test('cards move through the board', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Fix login', project);

  // Still on the board, with the card waiting in Backlog and its tab not
  // selected.
  await expect(col(page, 'backlog').locator('.board-card').filter({ hasText: 'Fix login' })).toBeVisible();
  await expect(page.locator('#tabs')).toBeHidden();
  await expect(page.locator('#tabs .tab:has-text("Fix login")')).toHaveAttribute('aria-selected', 'false');

  await card(page, 'Fix login').dragTo(col(page, 'in_progress').locator('.board-cards'));
  await expect(col(page, 'in_progress').locator('.board-card').filter({ hasText: 'Fix login' })).toBeVisible();

  const id = await card(page, 'Fix login').getAttribute('data-id');
  const res = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { status: 'needs_input', note: 'Claude needs your permission to use Bash' },
  });
  expect(res.status()).toBe(200);
  await expect(col(page, 'needs_input').locator('.board-card').filter({ hasText: 'Fix login' })).toContainText(
    'needs your permission',
  );
  await expect(page.locator(`#tabs .tab:has-text("Fix login") .tab-status`)).toHaveAttribute(
    'data-status',
    'needs_input',
  );

  await card(page, 'Fix login').dragTo(col(page, 'completed').locator('.board-cards'));
  await expect(col(page, 'completed').locator('.board-card').filter({ hasText: 'Fix login' })).toBeVisible();

  // Archived starts folded to a strip: dropping a card on it archives it.
  await col(page, 'archived').scrollIntoViewIfNeeded();
  await expect(col(page, 'archived')).toContainClass('folded');
  await card(page, 'Fix login').dragTo(col(page, 'archived'));
  await expect(col(page, 'completed').locator('.board-card')).toHaveCount(0);
  await expect(col(page, 'archived').locator('.col-count')).toHaveText('1');
  await expect(col(page, 'archived').locator('.board-card').filter({ hasText: 'Fix login' })).toBeHidden();
  // Its heading opens it into a column, and folds it back.
  const toggle = col(page, 'archived').locator('.col-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(col(page, 'archived').locator('.board-card').filter({ hasText: 'Fix login' })).toBeVisible();
  await toggle.click();
  await expect(col(page, 'archived')).toContainClass('folded');
  // It stays as it was left, across a reload.
  await openArchived(page);
  await page.reload();
  await expect(col(page, 'archived').locator('.board-card').filter({ hasText: 'Fix login' })).toBeVisible();
});

// The board shortcut steps through the columns, the list and Focus. The list
// has the same statuses as headings over one-line rows, as Linear's list view:
// dragging a row moves it on, a heading folds its rows away, and the layout is
// saved. The terminal is the board's drawer now, never a third workspace.
const BOARD_KEY = process.platform === 'darwin' ? 'Meta+KeyB' : 'Control+Shift+KeyB';

const savedLayout = async (page: Page, daemon: Daemon): Promise<string> => {
  const res = await page.request.get(`${daemon.baseUrl}/api/settings`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
  });
  return (await res.json()).boardLayout;
};

// A card's menu renames it: the palette opens on its name, and Enter saves it.
test('a card is renamed from its menu', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Old title', project);
  const id = await card(page, 'Old title').getAttribute('data-id');
  await card(page, 'Old title').click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Rename…' }).click();
  const input = page.locator('#palette-input');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Old title');
  await input.fill('New title');
  await input.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
  await expect(card(page, 'New title')).toHaveAttribute('data-id', id as string);
  await expect(card(page, 'Old title')).toHaveCount(0);
  // The save is sent without waiting, so the daemon is polled.
  const saved = async () =>
    (
      (await (
        await page.request.get(`${daemon.baseUrl}/api/sessions`, {
          headers: { Authorization: `Bearer ${daemon.token}` },
        })
      ).json()) as { id: string; name: string; pinned: boolean }[]
    ).find((x) => x.id === id);
  await expect.poll(async () => (await saved())?.name).toBe('New title');
  expect((await saved())?.pinned).toBe(true);

  // Esc leaves the name as it was.
  await card(page, 'New title').click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Rename…' }).click();
  await expect(input).toBeFocused();
  await input.fill('Never saved');
  await input.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
  await expect(card(page, 'New title')).toHaveCount(1);
});

test('the board shortcut steps through columns, a list and focus', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'List me', project);

  await expect(page.locator('#board')).not.toContainClass('list');
  await expect(page.locator('#board')).not.toContainClass('focus');
  await expect(page.locator('#new-card')).toBeHidden(); // the shortcut does nothing while a dialog is open
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');
  await expect(page.locator('#board')).not.toContainClass('focus');
  await expect(col(page, 'backlog').locator('.board-row').filter({ hasText: 'List me' })).toBeVisible();
  // The status heading keeps its band; a hovered row is lighter than it.
  const header = col(page, 'backlog').locator('header');
  const boardBg = await page.locator('#board').evaluate((el) => getComputedStyle(el).backgroundColor);
  const headerBg = await header.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(headerBg).not.toBe(boardBg);
  const row = card(page, 'List me');
  await row.hover();
  const rowBg = await row.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(rowBg).not.toBe(headerBg);
  // A row has no menu button either: right-click opens the same menu.
  await expect(row.locator('.card-move')).toHaveCount(0);
  // It opens at the pointer.
  await row.click({ button: 'right', position: { x: 40, y: 10 } });
  await expect(visibleMenu(page)).toHaveCount(1);
  const rowBox = (await row.boundingBox())!;
  await expect
    .poll(async () => {
      const m = (await visibleMenu(page).boundingBox())!;
      return Math.abs(m.x - (rowBox.x + 40)) < 12 && Math.abs(m.y - (rowBox.y + 10)) < 12;
    })
    .toBe(true);
  await page.keyboard.press('Escape');
  await expect(visibleMenu(page)).toHaveCount(0);
  expect(await savedLayout(page, daemon)).toBe('list');

  // The headings stack: In progress sits under Backlog, not beside it.
  const backlog = await col(page, 'backlog').boundingBox();
  const inProgress = await col(page, 'in_progress').boundingBox();
  expect(inProgress?.y).toBeGreaterThan((backlog?.y ?? 0) + (backlog?.height ?? 0) - 1);

  await card(page, 'List me').dragTo(col(page, 'needs_input').locator('header'));
  await expect(col(page, 'needs_input').locator('.board-row').filter({ hasText: 'List me' })).toBeVisible();

  const toggle = col(page, 'needs_input').locator('.col-toggle');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(card(page, 'List me')).toBeHidden();
  await expect(col(page, 'needs_input').locator('.col-count')).toHaveText('1');
  await toggle.click();
  await expect(card(page, 'List me')).toBeVisible();

  await card(page, 'List me').click();
  await expect(page.locator('#frame .drawer-title')).toHaveText('List me');
  await page.locator('#drawer-close').click();

  // The list's next step is Focus: not the list, not the columns. The Board
  // button wears the list's icon, and the drawer's seam fade is off, as in the
  // list (`#stage:has(#board.list)` hid it).
  const boardIcon = page.locator('#board-btn svg').first();
  const listIcon = await boardIcon.evaluate((el) => el.outerHTML);
  const seam = () => page.locator('#frame').evaluate((el) => getComputedStyle(el, '::before').display);
  await card(page, 'List me').click();
  await expect(page.locator('#frame')).toContainClass('in-drawer');
  expect(await seam()).toBe('none'); // the list: no fade
  await page.locator('#drawer-close').click();
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#board')).toContainClass('focus');
  await expect(page.locator('#board')).not.toContainClass('list');
  expect(await boardIcon.evaluate((el) => el.outerHTML)).toBe(listIcon);
  expect(await savedLayout(page, daemon)).toBe('focus');
  await expect(page.locator('#board.focus .board-row').filter({ hasText: 'List me' })).toBeVisible();
  await card(page, 'List me').click();
  await expect(page.locator('#frame')).toContainClass('in-drawer');
  expect(await seam()).toBe('none');
  await page.locator('#drawer-close').click();

  // It is still Focus after a reload.
  await page.reload();
  await expect(page.locator('#board')).toContainClass('focus');

  // Then the columns again, still on the board, and the list after them.
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#board')).not.toContainClass('list');
  await expect(page.locator('#board')).not.toContainClass('focus');
  await expect(col(page, 'needs_input').locator('.board-card:not(.board-row)')).toHaveCount(1);
  // The columns wear another icon than the list and Focus, and keep the fade
  // on the drawer's seam.
  expect(await boardIcon.evaluate((el) => el.outerHTML)).not.toBe(listIcon);
  await card(page, 'List me').click();
  await expect(page.locator('#frame')).toContainClass('in-drawer');
  expect(await seam()).not.toBe('none');
  await page.locator('#drawer-close').click();
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('focus');

  // The Board button steps the same way, from Focus back to the columns.
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).not.toContainClass('focus');
  await expect(page.locator('#board')).not.toContainClass('list');
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toContainClass('list');
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toContainClass('focus');

  // A hidden board shows again as it was left, Focus included, by the button
  // and by the shortcut: neither steps the layout.
  await leaveBoard(page);
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#board')).toContainClass('focus');
  await leaveBoard(page);
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#board')).toContainClass('focus');
  // An expanded drawer returns the same way.
  await card(page, 'List me').click();
  await page.locator('#drawer-expand').click(); // the drawer takes the page
  await expect(page.locator('#board')).toBeHidden();
  await page.keyboard.press(BOARD_KEY); // back from the expanded drawer, same layout
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#board')).toContainClass('focus');
});

// The card open in the drawer is marked as the current one, in the columns
// and in the list, with a fill of its own (bg-secondary, stronger than the
// status headings' and the hover's) and a solid border (the ring colour);
// opening another card moves the mark, fill and border, and closing the
// drawer leaves none marked (#313, #317).
test('the card open in the drawer looks selected', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  for (const name of ['Pick A', 'Pick B']) {
    await newCard(page, name, project);
    await expect(card(page, name)).toBeVisible();
  }
  // Cards fade between fills; without the fade each read is the settled one.
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  const bg = (name: string) => card(page, name).evaluate((el) => getComputedStyle(el).backgroundColor);
  // The selected fill (bg-background, lifted off the card fill by a shadow),
  // read off a probe wearing it.
  const fillOf = (token: string) =>
    page.evaluate((cls) => {
      const probe = document.createElement('div');
      probe.className = cls;
      document.body.append(probe);
      const color = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return color;
    }, token);
  const picked = await fillOf('bg-background');
  // A list row's fill: between the hover's tint and a status heading's.
  const rowPicked = await fillOf('bg-[color-mix(in_srgb,var(--foreground)_6%,var(--background))]');
  // A card's shadow: only the open one is lifted.
  const lifted = (name: string) => card(page, name).evaluate((el) => getComputedStyle(el).boxShadow !== 'none');
  const shadowOf = (name: string) => card(page, name).evaluate((el) => getComputedStyle(el).boxShadow);
  // The shadow-xs an open column card wears, read off a probe wearing it.
  const shadowXs = await page.evaluate(() => {
    const probe = document.createElement('div');
    probe.className = 'shadow-xs';
    document.body.append(probe);
    const shadow = getComputedStyle(probe).boxShadow;
    probe.remove();
    return shadow;
  });
  // The layers of a card's shadow that are outside it and draw something (an
  // offset, blur or spread): an open row has none, so the shadow under its
  // bottom edge doesn't make it heavier than the top and left (#413).
  const outer = (name: string) =>
    card(page, name).evaluate((el) =>
      getComputedStyle(el)
        .boxShadow.split(/,(?![^(]*\))/)
        .filter((layer) => !/inset/.test(layer) && (layer.match(/-?[\d.]+px/g) ?? []).some((v) => parseFloat(v) !== 0))
        .map((layer) => layer.trim()),
    );
  // The WCAG contrast of the card's note-grey text (the folder) on the card's
  // own fill, so a stronger fill never takes the small text under 4.5:1.
  const meta = (name: string) =>
    card(page, name).evaluate((el) => {
      const rgb = (c: string) => {
        const cx = document.createElement('canvas').getContext('2d')!;
        cx.fillStyle = '#000';
        cx.fillStyle = c;
        cx.fillRect(0, 0, 1, 1);
        return [...cx.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => {
          const x = v / 255;
          return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
        });
      };
      const lum = (c: string) => {
        const [r, g, b] = rgb(c);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const text = el.querySelector('.text-muted-foreground');
      if (!text) throw new Error('no muted text in the card');
      const [a, b] = [lum(getComputedStyle(text).color), lum(getComputedStyle(el).backgroundColor)];
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
  // Whether a row draws the selected border: a 1px inset ring (rows have no
  // border of their own, so the ring adds no size).
  const hasRing = (el: Element) => {
    const shadow = getComputedStyle(el).boxShadow;
    return /inset/.test(shadow) && /\b0px 0px 0px 1px\b/.test(shadow);
  };
  const rings = () =>
    page.locator('#board .board-card, #board header').evaluateAll((els, f) => {
      const has = new Function(`return (${f})`)() as (el: Element) => boolean;
      return els.filter(has).map((el) => (el.querySelector('.card-title') ?? el).textContent?.trim());
    }, hasRing.toString());
  const current = page.locator('#board .board-card[aria-current="true"]');
  // Opens `name`, then reads the fills with the pointer and focus away.
  const open = async (name: string) => {
    await card(page, name).click();
    await expect(page.locator('#frame .drawer-title')).toHaveText(name);
    await expect(card(page, name)).toHaveAttribute('aria-current', 'true');
    await expect(current).toHaveCount(1);
    await page.mouse.move(0, 0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  };
  const close = async () => {
    await page.locator('#drawer-close').click();
    await expect(page.locator('#frame')).toBeHidden();
    await expect(current).toHaveCount(0);
    await page.mouse.move(0, 0);
  };

  // The columns: nothing marked, then the open card and only it, then the
  // next one instead.
  await expect(current).toHaveCount(0);
  const card0 = await bg('Pick B');
  expect(await bg('Pick A')).toBe(card0);
  await open('Pick A');
  await expect.poll(() => bg('Pick A')).toBe(picked);
  expect(await meta('Pick A')).toBeGreaterThanOrEqual(4.5);
  expect(await bg('Pick B')).toBe(card0);
  expect(picked).not.toBe(card0);
  expect(await lifted('Pick A')).toBe(true);
  expect(await lifted('Pick B')).toBe(false);
  // The open column card keeps its border and shadow-xs.
  expect(await shadowOf('Pick A')).toBe(shadowXs);
  expect(await outer('Pick A')).toHaveLength(1);
  expect(await card(page, 'Pick A').evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px');
  // Hovering the open card keeps its fill; a hovered card is not filled as
  // the open one is.
  await card(page, 'Pick A').hover();
  expect(await bg('Pick A')).toBe(picked);
  await card(page, 'Pick B').hover();
  await expect.poll(() => bg('Pick B')).not.toBe(card0);
  expect(await bg('Pick B')).not.toBe(picked);
  await open('Pick B');
  await expect(card(page, 'Pick A')).not.toHaveAttribute('aria-current', 'true');
  await expect.poll(() => bg('Pick B')).toBe(picked);
  expect(await bg('Pick A')).toBe(card0);
  await close();
  await expect.poll(() => bg('Pick B')).toBe(card0);

  // The list: the same, but its fill is lighter than the status headings'
  // (the border marks the open row), and not the hover's.
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');
  await page.mouse.move(0, 0);
  await expect(current).toHaveCount(0);
  const row0 = await bg('Pick A');
  expect(await bg('Pick B')).toBe(row0);
  expect(rowPicked).not.toBe(row0);
  const heading = await col(page, 'backlog').locator('header').evaluate((el) => getComputedStyle(el).backgroundColor);
  const page0 = await page.locator('#board').evaluate((el) => getComputedStyle(el).backgroundColor);
  // How far a fill is from the page's: the open row's is less than a heading's.
  const gap = (a: string, b: string) =>
    page.evaluate(
      ([x, y]) => {
        const lum = (c: string) => {
          const cx = document.createElement('canvas').getContext('2d')!;
          cx.fillStyle = '#000';
          cx.fillStyle = c;
          cx.fillRect(0, 0, 1, 1);
          const [r, g, b2] = [...cx.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => {
            const u = v / 255;
            return u <= 0.03928 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
        };
        return Math.abs(lum(x) - lum(y));
      },
      [a, b],
    );
  expect(await gap(rowPicked, page0)).toBeGreaterThan(0);
  expect(await gap(rowPicked, page0)).toBeLessThan(await gap(heading, page0));
  expect(await rings()).toEqual([]);
  await open('Pick A');
  await expect.poll(() => bg('Pick A')).toBe(rowPicked);
  expect(await meta('Pick A')).toBeGreaterThanOrEqual(4.5);
  expect(await bg('Pick B')).toBe(row0);
  // Only the open row has the border: not the others, not the headings.
  expect(await rings()).toEqual(['Pick A']);
  // Its border is the inset ring alone, with no shadow outside it, so all
  // four edges draw alike.
  expect(await outer('Pick A')).toEqual([]);
  await card(page, 'Pick A').hover();
  expect(await bg('Pick A')).toBe(rowPicked);
  expect(await outer('Pick A')).toEqual([]);
  await card(page, 'Pick B').hover();
  await expect.poll(() => bg('Pick B')).not.toBe(row0);
  expect(await bg('Pick B')).not.toBe(rowPicked);

  // Opening another card moves the mark and the fill to it.
  await open('Pick B');
  await expect(card(page, 'Pick A')).not.toHaveAttribute('aria-current', 'true');
  await expect.poll(() => bg('Pick B')).toBe(rowPicked);
  expect(await bg('Pick A')).toBe(row0);
  expect(await rings()).toEqual(['Pick B']);

  // Closing the drawer leaves no card marked or filled.
  await close();
  await expect.poll(() => bg('Pick B')).toBe(row0);
  expect(await bg('Pick A')).toBe(row0);
  expect(await rings()).toEqual([]);

  // Focus draws the same rows: the open one has the ring and no outer shadow.
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('focus');
  await open('Pick A');
  expect(await rings()).toEqual(['Pick A']);
  expect(await outer('Pick A')).toEqual([]);
});

test('a stored layout that is none of the three opens as the list', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: { ...now, welcomeSeen: true, boardOnboarded: true, boardLayout: 'grid' },
  });
  expect(put.status()).toBe(204);
  await page.goto(`${daemon.baseUrl}/app/#token=${daemon.token}`);
  await expect(page.locator('#board')).toContainClass('list');
  await expect(page.locator('#board')).not.toContainClass('focus');
});

test('before onboarding, Focus shows the setup screen too', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: { ...now, welcomeSeen: true, boardOnboarded: false, boardLayout: 'focus' },
  });
  await page.goto(`${daemon.baseUrl}/app/#token=${daemon.token}`);
  await expect(page.locator('#board')).toContainClass('focus');
  await expect(page.locator('.board-onboarding')).toBeVisible();
  await expect(page.locator('#board .board-col')).toHaveCount(0);
  await expect(page.locator('#board .focus-top')).toHaveCount(0);
});

// Focus: the cards that need you (Needs input, then Completed) fill the top as
// rows with no heading; Backlog, Working (In progress) and Settled (Archived)
// are folding groups pinned to the bottom. Cards are made on the daemon, in
// the status they should start in, before the page opens, in a short window.
type Seed = [name: string, status: string, note?: string];

async function seed(page: Page, daemon: Daemon, project: string, cards: Seed[]): Promise<Record<string, string>> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const ids: Record<string, string> = {};
  for (const [name, status, note] of cards) {
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { prompt: name, command: 'true', cwd: project },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    ids[name] = id;
    await hook(page, daemon, id, status, note);
  }
  return ids;
}

async function hook(page: Page, daemon: Daemon, id: string, status: string, note?: string): Promise<void> {
  const res = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { status, ...(note ? { note } : {}) },
  });
  expect(res.status()).toBe(200);
}

// Tags and saved views are kept in this browser: set before the page loads.
async function seedBrowser(page: Page, tags: Record<string, string[]>, views: object[] = []): Promise<void> {
  await page.addInitScript(
    ([t, v]) => {
      localStorage.setItem('tabsh.tags', t);
      localStorage.setItem('tabsh.boardViews', v);
    },
    [JSON.stringify(tags), JSON.stringify(views)],
  );
}

// Opens the board alone, in Focus (the columns, then the list, then Focus).
async function focusBoard(page: Page, daemon: Daemon): Promise<void> {
  await openApp(page, daemon);
  await boardAlone(page);
  await page.keyboard.press(BOARD_KEY);
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board.focus')).toBeVisible();
}

const focusBoardEl = (page: Page) => page.locator('#board.focus');
const topList = (page: Page) => focusBoardEl(page).locator('.focus-top');
const bottomStack = (page: Page) => focusBoardEl(page).locator('.focus-bottom');
const group = (page: Page, status: string) => bottomStack(page).locator(`.board-col[data-status="${status}"]`);
const topTitles = (page: Page) => topList(page).locator('.board-row .card-title').allTextContents();
const counts = (page: Page) => bottomStack(page).locator('.col-count').allTextContents();

test('Focus lists Needs input then Completed on top, newest first', async ({ page, daemon, project }) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  const ids = await seed(page, daemon, project, [
    ['Wait A', 'needs_input', 'Pick a branch'],
    ['Done B', 'completed'],
    ['Wait C', 'needs_input'],
    ['Idle', 'backlog'],
    ['Busy', 'in_progress'],
    ['Old', 'archived'],
  ]);
  await seedBrowser(page, { [ids['Wait A']]: ['ship'] });
  await focusBoard(page, daemon);

  // Exactly the Needs input and Completed cards, the Needs input ones first.
  await expect.poll(async () => (await topTitles(page)).length).toBe(3);
  const titles = await topTitles(page);
  expect(titles.slice(0, 2).sort()).toEqual(['Wait A', 'Wait C']);
  expect(titles[2]).toBe('Done B');
  // The top has no heading of its own.
  await expect(topList(page).locator('header')).toHaveCount(0);
  await expect(topList(page).getByText('Nothing needs you')).toHaveCount(0);

  // A row is the list's row: glyph, name and time, then the note and tag dots;
  // the folder and agent wait in its hovercard.
  const row = topList(page).locator('.board-row').filter({ hasText: 'Wait A' });
  await expect(row.locator('i[data-status="needs_input"]')).toBeVisible();
  await expect(row.locator('.card-title')).toHaveText('Wait A');
  await expect(row.locator('.row-line2-text')).toHaveText('Pick a branch');
  await expect(row.locator('.row-tag-dots')).toHaveAttribute('title', 'ship');
  await expect(row.locator('.row-folder')).toHaveCount(0);
  await expect(row.locator('.card-agent')).toHaveCount(0);
  await expect(row.locator('.row-since')).toHaveText(/^(now|\d+[smhd])$/);
  await row.locator('.card-title').hover();
  await expect(page.locator('.row-hovercard dt:text-is("Folder") + dd')).toHaveText(
    project.replace(/^\/(Users|home)\/[^/]+/, '~'),
  );
  await expect(page.locator('.row-hovercard dt:text-is("Agent") + dd')).toContainText('true');
  await row.click();
  await expect(page.locator('#frame .drawer-title')).toHaveText('Wait A');
  await page.locator('#drawer-close').click();

  // A hook moving a card into Needs input adds its row, first of its group,
  // with no reload.
  await hook(page, daemon, ids.Idle, 'needs_input');
  await expect.poll(async () => (await topTitles(page))[0]).toBe('Idle');
  expect(await topTitles(page)).toHaveLength(4);
  await expect(group(page, 'backlog').locator('.board-row')).toHaveCount(0);
  // And out of it: the row leaves the top and shows in its new group.
  await hook(page, daemon, ids.Idle, 'in_progress');
  await expect.poll(async () => (await topTitles(page)).length).toBe(3);
  await expect(group(page, 'in_progress').locator('.board-row').filter({ hasText: 'Idle' })).toBeVisible();

  // With more rows than fit, the top scrolls on its own and the groups stay.
  await page.setViewportSize({ width: 1100, height: 440 });
  for (let i = 1; i <= 7; i++) await seed(page, daemon, project, [[`Extra ${i}`, 'needs_input']]);
  await expect.poll(async () => (await topTitles(page)).length).toBe(10);
  const fits = await topList(page).evaluate((el) => ({
    over: el.scrollHeight > el.clientHeight + 1,
    scrolls: getComputedStyle(el).overflowY,
  }));
  expect(fits).toEqual({ over: true, scrolls: 'auto' });
  expect(await focusBoardEl(page).evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  // The groups sit in the stack, above the window's bottom edge (the stack
  // scrolls when its groups are taller than the half it may take).
  const stackBottom = (await bottomStack(page).evaluate((el) => el.getBoundingClientRect().bottom)) as number;
  expect(stackBottom).toBeLessThanOrEqual(440);
  for (const status of ['backlog', 'in_progress', 'archived']) {
    const head = group(page, status).locator('header');
    await expect(head).toBeVisible();
    const box = (await head.boundingBox())!;
    expect(box.y).toBeLessThan(stackBottom);
  }

  // With none, the top says so.
  for (const id of Object.values(ids)) await hook(page, daemon, id, 'backlog');
  const extras = await page.locator('#board.focus .board-row').evaluateAll((rs) => rs.map((r) => r.getAttribute('data-id')));
  for (const id of extras) await hook(page, daemon, id as string, 'backlog');
  await expect(topList(page).getByText('Nothing needs you')).toBeVisible();
  await expect(topList(page).locator('.board-row')).toHaveCount(0);
});

test('Focus parks Working, Backlog and Settled in folding groups', async ({ page, daemon, project }) => {
  await page.setViewportSize({ width: 1100, height: 640 });
  const ids = await seed(page, daemon, project, [
    ['Idle one', 'backlog'],
    ['Idle two', 'backlog'],
    ['Old one', 'archived'],
  ]);
  await seedBrowser(page, { [ids['Old one']]: ['ship', 'docs', 'release', 'review'] });
  await focusBoard(page, daemon);

  // In order, with counts (0 for the empty Working), Settled folded, none sticky.
  await expect(bottomStack(page).locator('.board-col')).toHaveCount(3);
  expect(
    await bottomStack(page).locator('.board-col').evaluateAll((cs) => cs.map((c) => (c as HTMLElement).dataset.status)),
  ).toEqual(['in_progress', 'backlog', 'archived']);
  await expect(bottomStack(page).locator('.col-name')).toHaveText(['Working', 'Backlog', 'Settled']);
  await expect(bottomStack(page).locator('.col-count')).toHaveText(['0', '2', '1']);
  await expect(group(page, 'backlog').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(group(page, 'in_progress').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(group(page, 'archived').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(group(page, 'archived').locator('.board-row')).toBeHidden();
  for (const status of ['backlog', 'in_progress', 'archived']) {
    expect(await group(page, status).locator('header').evaluate((h) => getComputedStyle(h).position)).not.toBe('sticky');
  }
  // Backlog's rows, in the group.
  await expect(group(page, 'backlog').locator('.board-row .card-title')).toHaveCount(2);

  // The + of Backlog and Working, by name; Settled has none.
  await expect(bottomStack(page).getByRole('button', { name: 'New card in Backlog' })).toBeVisible();
  await expect(bottomStack(page).getByRole('button', { name: 'New card in Working' })).toBeVisible();
  await expect(group(page, 'archived').getByRole('button', { name: /New card/ })).toHaveCount(0);
  // Each + makes a card in its own group; Working's starts its agent at once.
  await newCard(page, 'From Backlog plus', project);
  await expect(group(page, 'backlog').locator('.board-row').filter({ hasText: 'From Backlog plus' })).toBeVisible();
  await expect(group(page, 'backlog').locator('.col-count')).toHaveText('3');
  await newCard(page, 'From Working plus', project, 'touch launched', 'Working');
  await expect(group(page, 'in_progress').locator('.board-row').filter({ hasText: 'From Working plus' })).toBeVisible();
  await expect.poll(() => existsSync(join(project, 'launched')), { timeout: 10_000 }).toBe(true);
  await expect(group(page, 'in_progress').locator('.col-count')).toHaveText('1');

  // Fold Working, open Settled; a reload keeps both.
  await group(page, 'in_progress').locator('.col-toggle').click();
  await expect(group(page, 'in_progress').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'false');
  await group(page, 'archived').locator('.col-toggle').click();
  await expect(group(page, 'archived').locator('.board-row')).toBeVisible();
  // Its rows show on first open: one dot per tag, every tag named in the dots' title.
  const old = group(page, 'archived').locator('.board-row').filter({ hasText: 'Old one' });
  await expect(old.locator('.row-tag-dots i')).toHaveCount(4);
  await expect(old.locator('.row-tag-dots')).toHaveAttribute('title', 'ship, docs, release, review');
  await page.reload();
  await expect(focusBoardEl(page)).toBeVisible();
  await expect(group(page, 'in_progress').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(group(page, 'archived').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => localStorage.getItem('tabsh.boardCollapsed'))).toContain('in_progress');

  // The fold is the list's, one per status: Working folded is In progress
  // folded in the list, and folding it there folds Working here.
  await page.keyboard.press(BOARD_KEY); // columns
  await page.keyboard.press(BOARD_KEY); // list
  await expect(page.locator('#board.list')).toBeVisible();
  const inProgress = col(page, 'in_progress').locator('.col-toggle');
  await expect(inProgress).toHaveAttribute('aria-expanded', 'false');
  await inProgress.click();
  await expect(inProgress).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press(BOARD_KEY); // focus
  await expect(group(page, 'in_progress').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press(BOARD_KEY);
  await page.keyboard.press(BOARD_KEY);
  await col(page, 'in_progress').locator('.col-toggle').click(); // fold it in the list
  await page.keyboard.press(BOARD_KEY);
  await expect(focusBoardEl(page)).toBeVisible();
  await expect(group(page, 'in_progress').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'false');

  // From the keyboard: Enter or Space on a heading folds it.
  const working = group(page, 'in_progress').locator('.col-toggle');
  await working.focus();
  await page.keyboard.press('Enter');
  await expect(working).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Space');
  await expect(working).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Space');
  await expect(working).toHaveAttribute('aria-expanded', 'true');

  // With enough In progress cards, the stack stays within half the board and
  // scrolls on its own.
  for (let i = 1; i <= 8; i++) await seed(page, daemon, project, [[`Busy ${i}`, 'in_progress']]);
  await expect(group(page, 'in_progress').locator('.col-count')).toHaveText('9');
  const sizes = await page.evaluate(() => {
    const board = document.getElementById('board') as HTMLElement;
    const stack = board.querySelector('.focus-bottom') as HTMLElement;
    return {
      board: board.getBoundingClientRect().height,
      stack: stack.getBoundingClientRect().height,
      over: stack.scrollHeight > stack.clientHeight + 1,
      overflowY: getComputedStyle(stack).overflowY,
    };
  });
  expect(sizes.stack).toBeLessThanOrEqual(sizes.board / 2 + 1);
  expect(sizes.over).toBe(true);
  expect(sizes.overflowY).toBe('auto');
});

test('Focus moves cards through the menu, never by drag', async ({ page, daemon, project }) => {
  await page.setViewportSize({ width: 1100, height: 520 });
  const ids = await seed(page, daemon, project, [
    ['Needs me', 'needs_input'],
    ['Busy one', 'in_progress'],
    ['Idle one', 'backlog'],
  ]);
  await focusBoard(page, daemon);
  const settled = group(page, 'archived');
  await expect(settled.locator('.col-count')).toHaveText('0');

  // Right-click a Needs input card: In progress puts it under Working.
  await topList(page).locator('.board-row').filter({ hasText: 'Needs me' }).click({ button: 'right' });
  await expect(visibleMenu(page).getByRole('menuitemradio')).toHaveText(['Backlog', 'In progress', 'Needs input', 'Completed']);
  await visibleMenu(page).getByRole('menuitemradio', { name: 'In progress' }).click();
  await expect(group(page, 'in_progress').locator('.board-row').filter({ hasText: 'Needs me' })).toBeVisible();
  await expect(topList(page).locator('.board-row')).toHaveCount(0);

  // Archive a Working card: Settled's count rises and Settled stays folded.
  await group(page, 'in_progress').locator('.board-row').filter({ hasText: 'Busy one' }).click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Archive' }).click();
  await expect(settled.locator('.col-count')).toHaveText('1');
  await expect(settled.locator('.col-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(settled.locator('.board-row')).toBeHidden();
  await expect(group(page, 'in_progress').locator('.col-count')).toHaveText('1');

  // From a group, by the keyboard: Completed puts a card on top, Backlog
  // puts it in Backlog's group.
  const needsMe = group(page, 'in_progress').locator('.board-row').filter({ hasText: 'Needs me' });
  await needsMe.focus();
  await page.keyboard.press('Shift+F10');
  await visibleMenu(page).getByRole('menuitemradio', { name: 'Completed' }).click();
  await expect(topList(page).locator('.board-row').filter({ hasText: 'Needs me' })).toBeVisible();
  await expect(topList(page).locator('.board-row').filter({ hasText: 'Needs me' }).locator('i[data-status="completed"]')).toBeVisible();
  await expect(group(page, 'in_progress').locator('.col-count')).toHaveText('0');
  await topList(page).locator('.board-row').filter({ hasText: 'Needs me' }).focus();
  await page.keyboard.press('Shift+F10');
  await visibleMenu(page).getByRole('menuitemradio', { name: 'Needs input' }).click();
  await expect(topList(page).locator('.board-row').filter({ hasText: 'Needs me' }).locator('i[data-status="needs_input"]')).toBeVisible();
  await group(page, 'backlog').locator('.board-row').filter({ hasText: 'Idle one' }).click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitemradio', { name: 'Completed' }).click();
  await expect(topList(page).locator('.board-row').filter({ hasText: 'Idle one' })).toBeVisible();
  await expect(group(page, 'backlog').locator('.col-count')).toHaveText('0');
  await hook(page, daemon, ids['Idle one'], 'in_progress');
  await group(page, 'in_progress').locator('.board-row').filter({ hasText: 'Idle one' }).click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitemradio', { name: 'Backlog' }).click();
  await expect(group(page, 'backlog').locator('.board-row').filter({ hasText: 'Idle one' })).toBeVisible();

  // Nothing drags: no top row or group row is draggable, and dragging one
  // moves nothing.
  await hook(page, daemon, ids['Idle one'], 'needs_input');
  await expect(topList(page).locator('.board-row')).toHaveCount(2);
  const draggable = await focusBoardEl(page).locator('.board-card').evaluateAll((cs) => cs.map((c) => (c as HTMLElement).draggable));
  expect(draggable.length).toBeGreaterThan(1);
  expect(draggable.every((d) => d === false)).toBe(true);
  await topList(page).locator('.board-row').filter({ hasText: 'Idle one' }).dragTo(group(page, 'backlog').locator('header'));
  await expect(topList(page).locator('.board-row').filter({ hasText: 'Idle one' })).toBeVisible();
  await expect(group(page, 'backlog').locator('.col-count')).toHaveText('0');

  // The menu stays pinned to its row as the top scrolls, and closes when the
  // row scrolls out of the top list.
  for (let i = 1; i <= 8; i++) await seed(page, daemon, project, [[`Pile ${i}`, 'needs_input']]);
  await expect.poll(async () => (await topTitles(page)).length).toBe(10);
  const first = topList(page).locator('.board-row').first();
  await first.click({ button: 'right', position: { x: 40, y: 30 } });
  await expect(visibleMenu(page)).toHaveCount(1);
  const gap = async () => {
    const m = await visibleMenu(page).boundingBox();
    const c = await first.boundingBox();
    if (!m || !c) throw new Error('no box for the menu or the row');
    return `${Math.round(m.x - c.x)},${Math.round(m.y - c.y)}`;
  };
  // Read once its opening animation has finished, as the other menu tests do.
  await visibleMenu(page).evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const before = await gap();
  const rowY = (await first.boundingBox())?.y ?? 0;
  await topList(page).evaluate((el) => {
    el.scrollTop = 12;
  });
  await expect.poll(async () => (await first.boundingBox())?.y).not.toBe(rowY);
  await expect.poll(gap).toBe(before);
  await topList(page).evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(visibleMenu(page)).toHaveCount(0);

  // The same in the bottom stack: pinned, then closed once its row is out.
  for (let i = 1; i <= 6; i++) await seed(page, daemon, project, [[`Busy ${i}`, 'in_progress']]);
  await expect(group(page, 'in_progress').locator('.col-count')).toHaveText('6');
  await bottomStack(page).evaluate((el) => {
    el.scrollTop = 0;
  });
  const wRow = group(page, 'in_progress').locator('.board-row').first();
  await wRow.scrollIntoViewIfNeeded();
  await wRow.click({ button: 'right', position: { x: 40, y: 10 } });
  await expect(visibleMenu(page)).toHaveCount(1);
  await bottomStack(page).evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await expect(visibleMenu(page)).toHaveCount(0);
});

test("Focus applies a view's filter to the top and the groups", async ({ page, daemon, project }) => {
  await page.setViewportSize({ width: 1100, height: 640 });
  const ids = await seed(page, daemon, project, [
    ['Ship wait', 'needs_input'],
    ['Other wait', 'needs_input'],
    ['Ship done', 'completed'],
    ['Ship busy', 'in_progress'],
    ['Other busy', 'in_progress'],
    ['Ship idle', 'backlog'],
    ['Other idle', 'backlog'],
    ['Ship old', 'archived'],
  ]);
  await seedBrowser(
    page,
    Object.fromEntries(Object.entries(ids).filter(([n]) => n.startsWith('Ship')).map(([, id]) => [id, ['ship']])),
    [
      { id: 'v1', name: 'Shipping', query: 'tag:ship' },
      { id: 'v2', name: 'Ghosts', query: 'tag:ghost' },
    ],
  );
  await focusBoard(page, daemon);
  await expect.poll(async () => (await topTitles(page)).length).toBe(3);
  await expect(bottomStack(page).locator('.col-count')).toHaveText(['2', '2', '1']);

  const pick = async (name: string) => {
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill(`View: ${name}`);
    await page.keyboard.press('Enter');
    await expect(page.locator('#board-view-chip')).toHaveText(name);
  };
  await pick('Shipping');
  await expect.poll(async () => (await topTitles(page)).length).toBe(2);
  expect((await topTitles(page)).sort()).toEqual(['Ship done', 'Ship wait']);
  await expect(bottomStack(page).locator('.col-count')).toHaveText(['1', '1', '1']);
  await expect(group(page, 'backlog').locator('.board-row .card-title')).toHaveText(['Ship idle']);
  await expect(group(page, 'in_progress').locator('.board-row .card-title')).toHaveText(['Ship busy']);

  // A view that keeps nothing: "Nothing needs you", every count 0, the chip says why.
  await pick('Ghosts');
  await expect(topList(page).getByText('Nothing needs you')).toBeVisible();
  await expect(topList(page).locator('.board-row')).toHaveCount(0);
  await expect(bottomStack(page).locator('.col-count')).toHaveText(['0', '0', '0']);
  await expect(bottomStack(page).locator('.col-name')).toHaveText(['Working', 'Backlog', 'Settled']);
  await expect(page.locator('#board-view-chip')).toHaveText('Ghosts');
});

// The list layout's stage groups are the kit's Collapsible: a heading is its
// trigger (Enter or Space from the keyboard, with aria-expanded), its rows the
// panel, and a fold survives a reload. Each row is built on the kit's Item and
// still drags and opens the card menu.
test('a list heading folds its rows as a Collapsible and each row is an Item', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Fold me', project, 'true', 'In progress');
  await expect(card(page, 'Fold me')).toBeVisible();
  // A second card waits in Backlog with its agent still to start, so its row
  // shows that agent.
  await newCard(page, 'Row me', project);
  await expect(card(page, 'Row me')).toBeVisible();
  // A third waits with another agent, so the rows show their agents' icons.
  await newCard(page, 'Other agent', project, 'touch dragged');
  await expect(card(page, 'Other agent')).toBeVisible();
  await expect(page.locator('#new-card')).toBeHidden(); // the shortcut does nothing while a dialog is open
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');

  for (const status of ['backlog', 'in_progress', 'needs_input', 'completed']) {
    const head = col(page, status).locator('header .col-toggle');
    await expect(head).toHaveAttribute('data-slot', 'collapsible-trigger');
    await expect(head).toHaveAttribute('aria-expanded', 'true');
  }
  const toggle = col(page, 'in_progress').locator('.col-toggle');
  // From the keyboard: Tab from Backlog's heading reaches In progress's.
  await col(page, 'backlog').locator('.col-toggle').focus();
  for (let i = 0; i < 10 && !(await toggle.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(toggle).toBeFocused();
  // Reached by Tab, the heading shows its focus outline.
  expect(await toggle.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(card(page, 'Fold me')).toBeHidden();

  await page.reload();
  await expect(page.locator('#board')).toContainClass('list');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(card(page, 'Fold me')).toBeHidden();
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(card(page, 'Fold me')).toBeVisible();

  // Every row is an Item.
  const rows = page.locator('#board .board-row');
  await expect(rows).toHaveCount(4); // Fold me, Row me, Other agent and the first terminal's card
  for (const slot of await rows.evaluateAll((rs) => rs.map((r) => r.getAttribute('data-slot')))) {
    expect(slot).toBe('item');
  }
  // A row's first line: glyph, kanban's project badge, title, age, and (two
  // agent types on the board) the agent; its second line the status name.
  const row = card(page, 'Row me');
  await expect(row.locator('.card-project-badge')).toHaveText(/^[A-Z0-9]{1,2}$/);
  await expect(row.locator('i[data-status="backlog"]')).toBeVisible();
  await expect(row.locator('.row-since')).toHaveText(/^(now|\d+[smhd])$/);
  await expect(row.locator('.row-line1 .card-agent')).toHaveAttribute('title', 'true');
  await expect(row.locator('.row-line2-text')).toHaveText('Backlog');
  // The project name, folder and status name by the glyph are the hovercard's.
  for (const gone of ['.card-project', '.row-folder', '.card-status-name']) {
    await expect(row.locator(gone)).toHaveCount(0);
  }
  await card(page, 'Fold me').dragTo(col(page, 'completed').locator('header'));
  await expect(col(page, 'completed').locator('.board-row').filter({ hasText: 'Fold me' })).toBeVisible();
  await card(page, 'Fold me').click({ button: 'right' });
  await expect(visibleMenu(page)).toHaveCount(1);
});

// Board rows: two lines, details in a hovercard (#392). A row is two short
// lines: status glyph, project badge, title and age, then what's happening
// with a PR mark and tag dots. Resting the pointer on it shows the rest.
test('a row is two lines, and hovering it shows its details', async ({ page, daemon, project }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 640, height: 420 });
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const make = async (name: string, status: string, note?: string): Promise<string> => {
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { name, command: 'true', cwd: project },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    await hook(page, daemon, id, status, note);
    return id;
  };
  // A long title and note, in the row above the next one.
  const long = `Second row ${'with a title far longer than any row is wide '.repeat(4)}`.trim();
  await make(long, 'needs_input', `A note ${'that runs on and on past the end of the row '.repeat(4)}`);
  // Claude Code's spinner leads the title, and its notification is the note.
  const id = await make('✳ Row me', 'needs_input', 'Claude is waiting for your input');
  const fillers: string[] = [];
  for (let i = 1; i <= 4; i++) fillers.push(await make(`Filler ${i}`, 'backlog'));
  await seedBrowser(page, { [id]: ['ship'] });
  // One attached PR, as the daemon lists it. Filler 1 reads as a worktree card
  // in a folder under home, kept after cleanup.
  const PR = { url: 'https://github.com/example/repo/pull/7', number: 7, title: 'Fix it', head: 'fix/it', state: 'open' };
  const HOME_DIR = `${homedir()}/code/shop-wt`;
  await page.route('**/api/sessions', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const res = await route.fetch();
    const sessions = (await res.json()) as Record<string, unknown>[];
    for (const s of sessions) {
      if (s.id === id) s.prs = [PR];
      if (s.id === fillers[0]) Object.assign(s, { branch: 'feat/shop', cwd: HOME_DIR, cleanup_note: 'Kept: uncommitted changes' });
    }
    await route.fulfill({ response: res, json: sessions });
  });
  await openApp(page, daemon);
  await boardAlone(page);
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');

  // 1. Line 1: glyph, badge, the title without the spinner, age; line 2: the
  // status (the note only repeats it), the PR mark, one dot per tag.
  const row = card(page, 'Row me');
  const line1 = row.locator('.row-line1');
  const line2 = row.locator('.row-line2');
  const LINE1 = /^(status-glyph|card-project-badge|card-title|row-since)$/;
  expect(
    await line1.evaluate(
      (l, re) => [...l.children].map((c) => c.className.split(' ').find((k) => new RegExp(re).test(k))),
      LINE1.source,
    ),
  ).toEqual(['status-glyph', 'card-project-badge', 'card-title', 'row-since']);
  await expect(line1.locator('i[data-status="needs_input"]')).toBeVisible();
  await expect(line1.locator('.card-project-badge')).toHaveText(/^[A-Z0-9]{1,2}$/);
  await expect(line1.locator('.card-title')).toHaveText('Row me');
  await expect(line1.locator('.row-since')).toHaveText(/^(now|\d+[smhd])$/);
  await expect(line2.locator('.row-line2-text')).toHaveText('Needs input');
  await expect(line2.locator('.row-pr-mark')).toHaveText('#7');
  await expect(line2.locator('.row-pr-mark')).toHaveAttribute('data-state', 'open');
  await expect(line2.locator('.row-tag-dots i')).toHaveCount(1);
  await expect(line2.locator('.row-tag-dots')).toHaveAttribute('title', 'ship');
  // The status name in its colour, not a note's grey.
  const colour = (l: typeof row) => l.evaluate((el) => getComputedStyle(el).color);
  expect(await colour(line2.locator('.row-line2-text'))).not.toBe(
    await colour(card(page, 'Second row').locator('.row-line2-text')),
  );
  // A card with no PRs and no tags has no mark and no dots.
  await expect(card(page, 'Filler 2').locator('.row-pr-mark, .row-tag-dots')).toHaveCount(0);
  // Not on the row: the project name, the folder, the status name by the glyph,
  // the full PR badges, an agent icon (one agent type on the board).
  for (const gone of ['.card-project', '.row-folder', '.card-status-name', 'a.pr-badge', '.card-agent', '.card-tags']) {
    await expect(row.locator(gone)).toHaveCount(0);
  }
  // A long title and note are cut off on one line each: the row is no taller.
  const tall = card(page, 'Second row');
  await expect(tall.locator('.row-line2-text')).toContainText('A note that runs on');
  const height = async (r: typeof row) => (await r.boundingBox())?.height ?? 0;
  expect(Math.abs((await height(tall)) - (await height(row)))).toBeLessThan(1);
  for (const cut of [tall.locator('.card-title'), tall.locator('.row-line2-text')]) {
    expect(await cut.evaluate((el) => [getComputedStyle(el).textOverflow, el.scrollWidth > el.clientWidth])).toEqual([
      'ellipsis',
      true,
    ]);
  }

  // 2. Resting on the row opens its hovercard after about 400 ms, beside it,
  // and focus stays where it was.
  const hovercard = page.locator('.row-hovercard');
  // Open, not closed and on its way out of the page (the kit removes it a
  // frame or so after it closes).
  const openHovercard = page.locator('.row-hovercard[data-open]');
  await row.locator('.card-title').hover();
  const rested = Date.now();
  await page.waitForTimeout(200);
  await expect(hovercard).toHaveCount(0);
  await expect(hovercard).toBeVisible();
  expect(Date.now() - rested).toBeGreaterThanOrEqual(380);
  // This row fills the window, so the card cannot sit clear of it. It opens
  // on the row's right, overlapping that row, and stays inside the window.
  const edges = async (r: typeof row) => {
    // Once its slide in is over.
    await hovercard.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const rb = (await r.boundingBox())!;
    const hb = (await hovercard.boundingBox())!;
    return {
      rowTop: rb.y,
      rowBottom: rb.y + rb.height,
      rowLeft: rb.x,
      rowRight: rb.x + rb.width,
      top: hb.y,
      bottom: hb.y + hb.height,
      left: hb.x,
      right: hb.x + hb.width,
    };
  };
  // The row fills the window. The card starts at the row's top, overlaps it,
  // and ends at the row's right edge, inside the window. A row at the foot
  // hangs past the window, so the card stops at the window instead of
  // covering that hidden bit. It does not sit wholly above or below the row.
  const coversRow = (b: Awaited<ReturnType<typeof edges>>) => {
    expect(b.rowLeft).toBeLessThan(24);
    expect(b.rowRight).toBeGreaterThan(600);
    // A row at the foot hangs past the window, so the card stops at the
    // window and still starts at the row instead of sitting above or below it.
    expect(b.top).toBeLessThanOrEqual(b.rowTop + 2);
    expect(b.bottom).toBeGreaterThan(b.rowTop + 8);
    expect(b.bottom).toBeLessThanOrEqual(420);
    expect(b.left).toBeGreaterThanOrEqual(b.rowRight - 376);
    expect(b.right).toBeGreaterThanOrEqual(b.rowRight - 16);
    expect(b.right).toBeLessThanOrEqual(640);
    expect(b.left).toBeGreaterThanOrEqual(0);
  };
  const foot = await edges(row);
  expect(foot.rowBottom + 200).toBeGreaterThan(420);
  coversRow(foot);
  expect(await page.evaluate(() => !!document.activeElement?.closest('.row-hovercard'))).toBe(false);
  // Top to bottom: status and project, title, note, the labelled rows, then
  // the actions.
  expect(
    await hovercard.evaluate((el) =>
      [...el.children].map((c) => c.className.split(' ').find((k) => k.startsWith("hc-")) ?? c.tagName),
    ),
  ).toEqual(['hc-head', 'hc-title', 'hc-note', 'DL', 'hc-actions']);
  await expect(hovercard.locator('.hc-head i[data-status="needs_input"]')).toBeVisible();
  await expect(hovercard.locator('.hc-head .card-project-badge')).toHaveText(/^[A-Z0-9]{1,2}$/);
  await expect(hovercard.locator('.hc-since')).toHaveText(/(now|\d+[smhd])$/);
  await expect(hovercard.locator('.hc-status-name')).toHaveText('Needs input');
  await expect(hovercard.locator('.hc-project')).toHaveText(project.split('/').pop() as string);
  await expect(hovercard.locator('.hc-title')).toHaveText('Row me');
  await expect(hovercard.locator('.hc-note')).toHaveText('Claude is waiting for your input');
  const field = (name: string) => hovercard.locator(`dt:text-is("${name}") + dd`);
  await expect(field('Folder')).toHaveText(project.replace(/^\/(Users|home)\/[^/]+/, '~'));
  await expect(field('Tags')).toContainText('ship');
  await expect(field('PRs').locator('a.pr-badge')).toHaveText('#7 Open');
  await expect(field('PRs').locator('a.pr-badge')).toHaveAttribute('href', PR.url);
  // A plain card made with a name, not a prompt: no branch, no agent. (Focus's
  // test shows an agent.)
  await expect(field('Branch')).toHaveCount(0);
  await expect(field('Agent')).toHaveCount(0);
  // The pointer moves into the hovercard: it stays.
  await hovercard.locator('.hc-title').hover();
  await page.waitForTimeout(300);
  await expect(hovercard).toBeVisible();
  // Onto another row: it switches at once, the full title wrapped (as the
  // daemon keeps it).
  const longTitle = (await tall.locator('.card-title').textContent()) as string;
  expect(longTitle.length).toBeGreaterThan(80);
  // The card covers the row's right end, so the pointer meets the title's left.
  await tall.locator('.card-title').hover({ position: { x: 2, y: 2 } });
  await expect(hovercard.locator('.hc-title')).toHaveText(longTitle, { timeout: 150 });
  expect(
    await hovercard.locator('.hc-title').evaluate((el) => [el.scrollWidth <= el.clientWidth + 1, el.clientHeight > 30]),
  ).toEqual([true, true]);
  // Leaving both: it closes.
  await page.mouse.move(630, 10);
  await expect(hovercard).toHaveCount(0);
  // A row near the top gets the card on its right too, not under it. A
  // worktree card shows its branch, its folder under home as ~, and its
  // cleanup note in full.
  await card(page, 'Filler 1').locator('.card-title').hover();
  await expect(hovercard).toBeVisible();
  const top = await edges(card(page, 'Filler 1'));
  coversRow(top);
  await expect(field('Branch')).toHaveText('feat/shop');
  await expect(field('Folder')).toHaveText('~/code/shop-wt');
  await expect(hovercard.locator('.hc-cleanup-note')).toHaveText('Kept: uncommitted changes');
  // Leaving it closes it after a short delay, not at once.
  await page.mouse.move(630, 10);
  expect(await hovercard.count()).toBe(1);
  await expect(hovercard).toHaveCount(0, { timeout: 500 });

  // 3. Scrolling the board closes it.
  await row.locator('.card-title').hover();
  await expect(hovercard).toBeVisible();
  await page.locator('#board').evaluate((b) => {
    b.scrollTop = b.scrollTop > 0 ? 0 : 40;
  });
  await expect(hovercard).toHaveCount(0);
  // So does the card menu opening.
  await page.locator('#board').evaluate((b) => b.scrollTo(0, 0));
  await row.locator('.card-title').hover();
  await expect(hovercard).toBeVisible();
  await expect(openHovercard).toHaveCount(1); // open, so its closing below is seen
  await row.click({ button: 'right' });
  await expect(visibleMenu(page)).toHaveCount(1);
  expect(await openHovercard.count()).toBe(0);
  // It stays shut while the menu is open, though the pointer rests on the row
  // past the hover delay.
  await page.waitForTimeout(700);
  expect(await hovercard.count()).toBe(0);
  await page.keyboard.press('Escape');
  await expect(visibleMenu(page)).toHaveCount(0);
  // From the keyboard too (Shift+F10 on the row), the pointer still on it.
  await page.mouse.move(630, 10);
  await row.locator('.card-title').hover();
  await expect(hovercard).toBeVisible();
  await expect(openHovercard).toHaveCount(1);
  await row.focus();
  await page.keyboard.press('Shift+F10');
  await expect(visibleMenu(page)).toHaveCount(1);
  expect(await openHovercard.count()).toBe(0);
  await page.waitForTimeout(700);
  expect(await hovercard.count()).toBe(0);
  await page.keyboard.press('Escape');
  await expect(visibleMenu(page)).toHaveCount(0);
  // And starting a drag, the pointer still on the row.
  await page.mouse.move(630, 10);
  await row.locator('.card-title').hover({ position: { x: 2, y: 4 } });
  await expect(hovercard).toBeVisible();
  await expect(openHovercard).toHaveCount(1);
  // The card covers the row's right, so the drag starts on the title's left.
  const at = (await row.locator('.card-title').boundingBox())!;
  await page.mouse.move(at.x + 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 28, at.y + at.height / 2, { steps: 4 });
  await expect(row).toContainClass('dragging');
  // At once, as the drag starts: not the close delay after the pointer leaves.
  expect(await openHovercard.count()).toBe(0);
  await page.mouse.up();
  await expect(hovercard).toHaveCount(0);

  // Enter on a focused row still opens its card.
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#frame .drawer-title')).toContainText('Row me');
  await page.locator('#drawer-close').click();

  // 4. The kanban layout's cards are as they were, the name as stored.
  await page.keyboard.press(BOARD_KEY); // Focus
  await page.keyboard.press(BOARD_KEY); // columns
  await expect(page.locator('#board')).not.toContainClass('list');
  await expect(card(page, 'Row me').locator('.card-project')).toBeVisible();
  await expect(card(page, 'Row me').locator('.card-title')).toHaveText('✳ Row me');
  await expect(card(page, 'Row me').locator('.card-status-name')).toHaveText('Needs input');
  await expect(card(page, 'Row me').locator('a.pr-badge')).toHaveText('#7 Open');
});

// The drawer leaves room beside a list row, so the hovercard opens there,
// level with the row and clear of it.
test("a row's hovercard opens to the right of the row when that side has room", async ({ page, daemon, project }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1400, height: 800 });
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { name: 'Beside me', command: 'true', cwd: project },
  });
  expect(made.status()).toBe(200);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await expect(page.locator('#frame')).toBeVisible();
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');
  const row = card(page, 'Beside me');
  const hovercard = page.locator('.row-hovercard');
  const beside = async () => {
    await hovercard.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const rb = (await row.boundingBox())!;
    const hb = (await hovercard.boundingBox())!;
    expect(Math.abs(hb.y - rb.y)).toBeLessThanOrEqual(2);
    expect(hb.x).toBeGreaterThanOrEqual(rb.x + rb.width - 1);
    expect(hb.x + hb.width).toBeLessThanOrEqual(1400);
    expect(hb.y).toBeGreaterThanOrEqual(0);
  };
  await row.locator('.card-title').hover();
  await expect(hovercard).toBeVisible();
  await beside();
  await page.mouse.move(8, 8);
  await expect(hovercard).toHaveCount(0);
  await row.focus();
  await page.keyboard.press('Space');
  await expect(hovercard).toBeVisible();
  await beside();
});

// A row shoved against the window's right edge has no room there and room
// on its left, so the hovercard flips to the left and stays on screen.
test("a row's hovercard opens to the left of the row when the right side is full", async ({
  page,
  daemon,
  project,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1400, height: 800 });
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { name: 'Beside me', command: 'true', cwd: project },
  });
  expect(made.status()).toBe(200);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');
  await page.locator('#board').evaluate((el) => {
    el.style.flex = '0 0 240px';
    el.style.width = '240px';
    el.style.maxWidth = '240px';
    el.style.marginLeft = 'auto';
  });
  const row = card(page, 'Beside me');
  const hovercard = page.locator('.row-hovercard');
  await row.locator('.card-title').hover();
  await expect(hovercard).toBeVisible();
  await hovercard.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const rb = (await row.boundingBox())!;
  const hb = (await hovercard.boundingBox())!;
  expect(1400 - (rb.x + rb.width)).toBeLessThan(360);
  expect(rb.x).toBeGreaterThan(360);
  expect(Math.abs(hb.y - rb.y)).toBeLessThanOrEqual(2);
  expect(hb.x + hb.width).toBeLessThanOrEqual(rb.x - 2);
  expect(hb.x).toBeGreaterThanOrEqual(8);
});

// A PR in a row's hovercard (#394): a plain click on its badge opens the
// card on its Pull requests tab; ⌘-click, Ctrl-click, middle-click or its ↗
// opens the PR on GitHub. A column card's badge still opens GitHub.
test("a PR in a row's hovercard opens its Pull requests tab", async ({ page, daemon, project }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1100, height: 640 });
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { name: 'PR row', command: 'true', cwd: project },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  const other = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { name: 'Other row', command: 'true', cwd: project },
  });
  expect(other.status()).toBe(200);
  // Two attached PRs, as the daemon lists them (as card-prs.spec.ts's do).
  const PRS = [
    { url: 'https://github.com/example/repo/pull/7', number: 7, title: 'Fix it', head: 'fix/it', state: 'open' },
    { url: 'https://github.com/example/repo/pull/8', number: 8, title: '', head: 'docs/it', state: 'merged' },
    // Past three, where a column card folds the rest into "+N".
    { url: 'https://github.com/example/repo/pull/3', number: 3, title: 'Old', head: 'old/it', state: 'closed' },
    { url: 'https://github.com/example/repo/pull/9', number: 9, title: 'More', head: 'more/it', state: 'open' },
  ];
  await page.route('**/api/sessions', async (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const res = await route.fetch();
    const sessions = (await res.json()) as Record<string, unknown>[];
    for (const s of sessions) if (s.id === id) s.prs = PRS;
    await route.fulfill({ response: res, json: sessions });
  });
  // GitHub, for the pages a badge opens.
  await page.context().route('https://github.com/**', (route) => route.fulfill({ body: 'a PR' }));
  await openApp(page, daemon);
  await boardAlone(page);
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');

  const row = card(page, 'PR row');
  const hovercard = page.locator('.row-hovercard');
  const prs = hovercard.locator('dt:text-is("PRs") + dd');
  const frame = page.locator('#frame');
  const hover = async () => {
    const size = page.viewportSize()!;
    await page.mouse.move(size.width - 10, size.height - 10);
    await row.locator('.card-title').hover();
    await expect(hovercard).toBeVisible();
  };
  // Opens a new page by `act`, and checks it is at `url` and this page
  // stayed where it was, with no card opened under the hovercard. A ⌘-click
  // or middle-click opens a background tab, which headless Chromium doesn't
  // load: there the checks are that a page opened and the click (or
  // auxclick) on the link to `url` was left to the browser.
  const opensGitHub = async (url: string, act: () => Promise<void>, background = false) => {
    const was = page.url();
    await page.evaluate(() => {
      const w = window as unknown as { clicked?: { href?: string; prevented: boolean } };
      w.clicked = undefined;
      const seen = (e: Event) =>
        setTimeout(() => {
          w.clicked = { href: (e.target as Element).closest('a')?.href, prevented: e.defaultPrevented };
        });
      addEventListener('click', seen, { capture: true, once: true });
      addEventListener('auxclick', seen, { capture: true, once: true });
    });
    const popup = page.context().waitForEvent('page', { timeout: 5_000 });
    await act();
    const tab = await popup;
    if (background) {
      expect(await page.evaluate(() => (window as unknown as { clicked?: unknown }).clicked)).toEqual({
        href: url,
        prevented: false,
      });
    } else await expect(tab).toHaveURL(url);
    await tab.close();
    expect(page.url()).toBe(was);
    await expect(frame).toBeHidden();
  };

  // F4.1: one badge per PR (none folds into "+N"), in added order, each
  // `#<n> <State>` in its state colour, followed by a ↗ named for GitHub.
  await hover();
  const badges = prs.locator('a.pr-badge');
  await expect(badges).toHaveText(['#7 Open', '#8 Merged', '#3 Closed', '#9 Open']);
  await expect(prs.locator('.pr-more')).toHaveCount(0);
  for (const [i, state] of ['open', 'merged', 'closed', 'open'].entries()) {
    await expect(badges.nth(i)).toHaveAttribute('data-state', state);
  }
  // The state colours: three different ones, the two open badges alike, and
  // each ↗ in its badge's.
  const colours = (l: typeof badges) =>
    l.evaluateAll((els) => els.map((el) => `${getComputedStyle(el).color} on ${getComputedStyle(el).backgroundColor}`));
  const hovercardColours = await colours(badges);
  expect(new Set(hovercardColours.slice(0, 3)).size).toBe(3);
  expect(hovercardColours[3]).toBe(hovercardColours[0]);
  expect(await colours(prs.getByRole('link', { name: /on GitHub$/ }))).toEqual(hovercardColours);
  for (const pr of PRS) {
    const out = prs.getByRole('link', { name: `Open #${pr.number} on GitHub`, exact: true });
    await expect(out).toHaveText('↗');
    await expect(out).toHaveAttribute('href', pr.url);
  }
  expect(
    await prs.evaluate((dd) => [...dd.querySelectorAll('a')].map((a) => a.getAttribute('aria-label') ?? a.textContent)),
  ).toEqual(PRS.flatMap((p, i) => [['#7 Open', '#8 Merged', '#3 Closed', '#9 Open'][i], `Open #${p.number} on GitHub`]));

  // F4.3, F4.5: ⌘-click (Ctrl-click off macOS) and middle-click on a label
  // open GitHub; the app doesn't move.
  await opensGitHub(PRS[0].url, () => badges.nth(0).click({ modifiers: ['ControlOrMeta'] }), true);
  await hover();
  await opensGitHub(PRS[1].url, () => badges.nth(1).click({ button: 'middle' }), true);
  // The other of ⌘ and Ctrl, which this platform's real click can't send
  // (Ctrl-click on macOS is a right click): the label leaves that click to
  // the browser too.
  await hover();
  const was = page.url();
  const otherKey = process.platform === 'darwin' ? { ctrlKey: true } : { metaKey: true };
  const prevented = await badges.nth(0).evaluate((a, mods) => {
    let seen: boolean | null = null;
    // Runs after the label's own listener (added later, on the same link):
    // what that left, and then the link isn't followed.
    a.addEventListener(
      'click',
      (e) => {
        seen = e.defaultPrevented;
        e.preventDefault();
      },
      { once: true },
    );
    a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...mods }));
    return seen;
  }, otherKey);
  expect(prevented).toBe(false);
  await page.waitForTimeout(300);
  expect(page.url()).toBe(was);
  await expect(frame).toBeHidden();
  // F4.4, F4.5: the ↗ opens GitHub too.
  await hover();
  await opensGitHub(PRS[1].url, () => prs.getByRole('link', { name: 'Open #8 on GitHub', exact: true }).click());
  // F4.5: a drag starting on a badge doesn't drag the row. (The badge sits
  // outside the row, so none of its events reach it; a real mouse drag of a
  // link hangs Playwright, so the drag is dispatched.)
  await hover();
  expect(await row.evaluate((r) => r.contains(document.querySelector('.row-hovercard a.pr-badge')))).toBe(false);
  await badges.nth(0).dispatchEvent('dragstart');
  await expect(row).not.toContainClass('dragging');
  await expect(frame).toBeHidden();
  expect(page.url()).toBe(was);

  // F4.2: a plain click on a label opens the card with its Pull requests tab
  // selected and on screen, and the hovercard closes: from another card in
  // the drawer, with the panel closed.
  const panelButton = page.getByRole('button', { name: 'Panel', exact: true }).locator('visible=true');
  await card(page, 'Other row').click();
  await expect(page.locator('#frame .drawer-title')).toContainText('Other row');
  // (The Panel button shows the panel only while the card has a tab in it.)
  await openExplorer(page);
  await expect(panelButton).toHaveAttribute('aria-pressed', 'true');
  await panelButton.click();
  await expect(panelButton).toHaveAttribute('aria-pressed', 'false');
  await hover();
  await badges.nth(1).click();
  await expect(hovercard).toHaveCount(0);
  await expect(page.locator('#frame .drawer-title')).toContainText('PR row');
  const tab = page.locator('#panel').getByRole('tab', { name: '4 PRs', exact: true });
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#pr')).toBeVisible();
  await expect(page.locator('#pr')).toContainText('#8');
  expect(context(page)).toEqual({ tab: id, panel: 'pr' });

  // On a phone-sized window the tab has the screen, from another card too.
  await page.setViewportSize({ width: 390, height: 700 });
  await page.locator('#drawer-close').click();
  await expect(frame).toBeHidden();
  await card(page, 'Other row').click();
  await expect(page.locator('#frame .drawer-title')).toContainText('Other row');
  await page.locator('#drawer-close').click();
  await expect(frame).toBeHidden();
  await hover();
  await badges.nth(0).click();
  await expect(hovercard).toHaveCount(0);
  await expect(page.locator('#pr')).toBeVisible();
  await expect(page.locator('#pr')).toContainText('#7');
  await expect(tab).toHaveAttribute('aria-selected', 'true');
  expect(context(page)).toEqual({ tab: id, panel: 'pr' });
  await page.setViewportSize({ width: 1100, height: 640 });
  await page.locator('#drawer-close').click();
  await expect(frame).toBeHidden();

  // F4.6: a column card's badge still opens GitHub on a plain click. Its
  // badges are drawn as the hovercard's (F4.1: "as PrBadges draws today").
  await page.keyboard.press(BOARD_KEY); // Focus
  await page.keyboard.press(BOARD_KEY); // columns
  await expect(page.locator('#board')).not.toContainClass('list');
  const column = card(page, 'PR row');
  await expect(column.getByRole('link', { name: /on GitHub$/ })).toHaveCount(0);
  expect(await colours(column.locator('a.pr-badge'))).toEqual(hovercardColours.slice(0, 3));
  await opensGitHub(PRS[0].url, () => column.locator('a.pr-badge').first().click());
});

// The card and panel tab the page's address names.
function context(page: Page): { tab: string | null; panel: string | null } {
  const q = new URL(page.url()).searchParams;
  return { tab: q.get('tab'), panel: q.get('panel') };
}

// The hovercard's actions (#395): Open, Rename and Archive (Restore, for an
// archived card) do what the row's click and the card menu do, and close it.
test("a row's hovercard opens, renames and archives its card", async ({ page, daemon, project }) => {
  test.setTimeout(60_000);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { name: 'Act on me', command: 'true', cwd: project },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  await hook(page, daemon, id, 'completed');
  await openApp(page, daemon);
  await boardAlone(page);
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');
  const hovercard = page.locator('.row-hovercard');
  // Open, not closed and on its way out (the kit removes it a frame later).
  const openHovercard = page.locator('.row-hovercard[data-open]');
  const actions = hovercard.locator('.hc-actions');
  const action = (name: string) => actions.getByRole('button', { name, exact: true });
  // The icon an action leads with (its first node, before the label's text):
  // a Hugeicons path, or a status glyph, and whether a screen reader skips it
  // (so the button's name stays its label).
  const iconOf = (name: string) =>
    action(name).evaluate((el) => {
      const first = el.firstChild instanceof Element ? el.firstChild : null;
      const svg = first?.tagName === 'svg' ? first : first?.querySelector('svg');
      return {
        path: first === svg ? (svg?.querySelector('path')?.getAttribute('d') ?? null) : null,
        status: first?.getAttribute('data-status') ?? null,
        hidden: svg?.getAttribute('aria-hidden') === 'true',
      };
    });
  const hoverRow = async () => {
    await page.mouse.move(5, 5);
    await expect(hovercard).toHaveCount(0);
    await card(page, 'Act on me').locator('.card-title').hover();
    await expect(hovercard).toBeVisible();
    await expect(openHovercard).toHaveCount(1); // open, so its closing below is seen
  };
  // The action itself closes it, at once: not the close delay after the
  // drawer or palette covers the pointer, nor the row moving away.
  const press = async (name: string) => {
    await action(name).click();
    expect(await openHovercard.count()).toBe(0);
  };
  const status = async () => {
    const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers });
    return ((await list.json()) as { id: string; status: string }[]).find((s) => s.id === id)?.status;
  };

  // 1. The hovercard ends with Open (showing ↵), Rename and Archive; only Open
  // has a key hint.
  await hoverRow();
  expect(await hovercard.evaluate((el) => el.lastElementChild?.classList.contains('hc-actions'))).toBe(true);
  expect(await actions.getByRole('button').allTextContents()).toEqual(['Open↵', 'Rename', 'Archive']);
  await expect(action('Open').locator('kbd')).toHaveText('↵');
  await expect(actions.locator('kbd')).toHaveCount(1);
  // The ↵ is a hint, not Open's own shortcut: no aria-keyshortcuts for a
  // screen reader to announce as the button's.
  await expect(action('Open')).not.toHaveAttribute('aria-keyshortcuts');
  // Each leads with the card menu's icon for it (#413): the terminal for
  // Open, the pencil for Rename, the Archived glyph for Archive.
  expect(await iconOf('Open')).toEqual({ path: hugeicons.terminal[0][1].d, status: null, hidden: true });
  expect(await iconOf('Rename')).toEqual({ path: hugeicons.edit[0][1].d, status: null, hidden: true });
  expect(await iconOf('Archive')).toEqual({ path: null, status: 'archived', hidden: true });

  // 2. Open opens the session as a row click does, and the hovercard closes.
  await press('Open');
  await expect(page.locator('#frame .drawer-title')).toContainText('Act on me');
  await page.locator('#drawer-close').click();
  await expect(page.locator('#frame')).toBeHidden();

  // 3. Rename opens the palette on the card's name, renaming it, and the
  // hovercard closes.
  await hoverRow();
  await press('Rename');
  const input = page.locator('#palette-input');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Act on me');
  await input.fill('Act on me too');
  await input.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeHidden();
  await expect(card(page, 'Act on me too')).toHaveAttribute('data-id', id);

  // 4. Archive moves the card to Archived, and the hovercard closes.
  await hoverRow();
  await press('Archive');
  await expect(col(page, 'completed').locator('.board-card')).toHaveCount(0);
  await openArchived(page);
  await expect(col(page, 'archived').locator('.board-card').filter({ hasText: 'Act on me' })).toBeVisible();
  await expect.poll(status).toBe('archived');

  // 5. There its hovercard shows Restore, which moves it to Backlog.
  await hoverRow();
  expect(await actions.getByRole('button').allTextContents()).toEqual(['Open↵', 'Rename', 'Restore']);
  expect(await iconOf('Restore')).toEqual({ path: null, status: 'backlog', hidden: true });
  await press('Restore');
  await expect(col(page, 'backlog').locator('.board-card').filter({ hasText: 'Act on me' })).toBeVisible();
  await expect(col(page, 'archived').locator('.board-card')).toHaveCount(0);
  await expect.poll(status).toBe('backlog');
});

// Board rows: open the hovercard from the keyboard (#393). Focus alone never
// opens it; Space does, as a dialog named by the card's title, with focus on
// its first control. Esc, Tab past its last control and Shift+Tab before its
// first each close it and put focus back on the row. Its Archive and Restore
// put focus back on the card in its new place, as the card menu's do.
test("Space opens a row's hovercard as a dialog, and focus comes back to the row", async ({
  page,
  daemon,
  project,
}) => {
  test.setTimeout(60_000);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  for (const name of ['Key me', 'Key next']) {
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { name, command: 'true', cwd: project },
    });
    expect(made.status()).toBe(200);
    await hook(page, daemon, ((await made.json()) as { id: string }).id, 'completed');
  }
  await openApp(page, daemon);
  await boardAlone(page);
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');
  const row = card(page, 'Key me');
  const next = card(page, 'Key next');
  const hovercard = page.locator('.row-hovercard');
  // Open, not closed and on its way out (the kit removes it a frame later).
  const openHovercard = page.locator('.row-hovercard[data-open]');
  const dialog = (name: string) => page.getByRole('dialog', { name, exact: true });
  const action = (name: string) => dialog('Key me').getByRole('button', { name, exact: true });
  // Nothing under the pointer: only the keyboard opens it here.
  await page.mouse.move(1, 1);

  // 1. Tab to the row: longer than the hover delay (400 ms, row-hovercard.tsx)
  // later, still no hovercard. Rows take no arrow keys, so Tab is the only
  // way focus arrives from the keyboard.
  await col(page, 'completed').locator('.col-toggle').focus();
  for (let i = 0; i < 10 && !(await row.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(row).toBeFocused();
  await page.waitForTimeout(700);
  await expect(hovercard).toHaveCount(0);

  // 2. Space opens it for this row, as a non-modal dialog named by the title,
  // with focus on its first control (Open). The board doesn't scroll.
  const scrollTop = await page.locator('#board').evaluate((el) => el.scrollTop);
  await page.keyboard.press('Space');
  await expect(dialog('Key me')).toBeVisible();
  await expect(openHovercard).toHaveCount(1);
  await expect(dialog('Key me')).not.toHaveAttribute('aria-modal', 'true');
  await expect(action('Open')).toBeFocused();
  expect(await page.locator('#board').evaluate((el) => el.scrollTop)).toBe(scrollTop);

  // 3. Tab moves through its controls; Tab past the last closes it, with
  // focus back on the row.
  await page.keyboard.press('Tab');
  await expect(action('Rename')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(action('Archive')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(openHovercard).toHaveCount(0);
  await expect(row).toBeFocused();

  // 4. Space again, then Shift+Tab from the first control: it closes, focus
  // on the row.
  await page.keyboard.press('Space');
  await expect(action('Open')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(openHovercard).toHaveCount(0);
  await expect(row).toBeFocused();

  // 5. Space, then Esc: it closes, focus on the row.
  await page.keyboard.press('Space');
  await expect(action('Open')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(openHovercard).toHaveCount(0);
  await expect(row).toBeFocused();

  // 6. Tab on to the next row: no hovercard; Space opens that row's.
  await page.keyboard.press('Tab');
  await expect(next).toBeFocused();
  await page.waitForTimeout(700);
  await expect(hovercard).toHaveCount(0);
  await page.keyboard.press('Space');
  await expect(dialog('Key next')).toBeVisible();
  await expect(dialog('Key me')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(openHovercard).toHaveCount(0);
  await expect(next).toBeFocused();

  // 6b. With the pointer resting on the other row (its hovercard open), Space
  // on this row opens this row's, and Esc puts focus back on this row, not on
  // the one under the pointer.
  await next.locator('.card-title').hover();
  await expect(dialog('Key next')).toBeVisible();
  await row.focus();
  await page.keyboard.press('Space');
  await expect(dialog('Key me')).toBeVisible();
  await expect(action('Open')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(openHovercard).toHaveCount(0);
  await expect(row).toBeFocused();
  await page.mouse.move(1, 1);

  // 7. Its Archive puts focus on the card in Archived (opened first, so its
  // rows show), and Restore on the card in Backlog, as the card menu's do.
  const archivedToggle = col(page, 'archived').locator('.col-toggle');
  await archivedToggle.click();
  await expect(archivedToggle).toHaveAttribute('aria-expanded', 'true');
  await row.focus();
  await page.keyboard.press('Space');
  await expect(action('Open')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(action('Archive')).toBeFocused();
  await page.keyboard.press('Enter');
  const archived = col(page, 'archived').locator('.board-card').filter({ hasText: 'Key me' });
  await expect(archived).toBeVisible();
  await expect(archived).toBeFocused();
  await page.keyboard.press('Space');
  await expect(action('Open')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(action('Restore')).toBeFocused();
  await page.keyboard.press('Enter');
  const restored = col(page, 'backlog').locator('.board-card').filter({ hasText: 'Key me' });
  await expect(restored).toBeVisible();
  await expect(restored).toBeFocused();
});

// F1.7: agent icons count only the cards the board shows. A card in a folded
// group isn't shown, so its agent doesn't count.
test("a folded group's cards don't count toward showing agent icons", async ({ page, daemon, project }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  for (const [name, command, status] of [
    ['Agent one', 'true', 'backlog'],
    ['Agent two', 'touch other', 'archived'],
  ]) {
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { prompt: name, command, resume: command, cwd: project },
    });
    expect(made.status()).toBe(200);
    await hook(page, daemon, ((await made.json()) as { id: string }).id, status);
  }
  await openApp(page, daemon);
  await boardAlone(page);
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('list');
  // Archived starts folded: one agent type shows, so no row has an icon.
  await expect(col(page, 'archived').locator('.col-toggle')).toHaveAttribute('aria-expanded', 'false');
  await expect(card(page, 'Agent one')).toBeVisible();
  await expect(page.locator('#board .board-row .card-agent')).toHaveCount(0);
  // Opened, both agent types show, and so do their icons.
  await openArchived(page);
  await expect(card(page, 'Agent one').locator('.card-agent')).toBeVisible();
  await expect(card(page, 'Agent two').locator('.card-agent')).toBeVisible();
  // Focus shares the fold: Settled (Archived) open, the icons show; folded,
  // they go.
  await page.keyboard.press(BOARD_KEY);
  await expect(page.locator('#board')).toContainClass('focus');
  const settled = group(page, 'archived').locator('.col-toggle');
  await expect(settled).toHaveAttribute('aria-expanded', 'true');
  await expect(card(page, 'Agent one').locator('.card-agent')).toBeVisible();
  await settled.click();
  await expect(settled).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#board .board-row .card-agent')).toHaveCount(0);
});

test("a card made from In progress's + starts its agent at once", async ({ page, daemon, project }) => {
  const mark = join(project, 'launched');
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  // The agent `touch`es a file (and one named for the prompt), so it shows it
  // ran.
  await newCard(page, 'Right away', project, 'touch launched', 'In progress');
  await expect(col(page, 'in_progress').locator('.board-card').filter({ hasText: 'Right away' })).toBeVisible();
  await expect.poll(() => existsSync(mark), { timeout: 10_000 }).toBe(true);
});

test("dragging a card doesn't type its id into the active terminal", async ({ page, daemon, project }) => {
  const mark = join(project, 'dragged');
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await newCard(page, 'Drag me', project, 'touch dragged');
  // Its own tab is the active one, so a stray paste would land before its
  // launch line.
  await card(page, 'Drag me').click(); // opens it in the drawer
  await expect(page.locator('#frame .drawer-title')).toHaveText('Drag me');
  await page.locator('#drawer-close').click();
  await card(page, 'Drag me').dragTo(col(page, 'needs_input').locator('.board-cards'));
  await card(page, 'Drag me').dragTo(col(page, 'in_progress').locator('.board-cards'));
  await expect.poll(() => existsSync(mark), { timeout: 10_000 }).toBe(true);
});

test('a card dragged to In progress takes the title its agent sets, unopened', async ({ page, daemon, project }) => {
  // An agent that names its terminal, as Claude Code does, then keeps running.
  const TITLED = "printf '\\033]0;Agent at work\\007'; sleep 30";
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const providers = [...TEST_PROVIDERS, { name: TITLED, command: TITLED, resume: '' }];
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, providers } });
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Name me', project, TITLED);
  await card(page, 'Name me').dragTo(col(page, 'in_progress').locator('.board-cards'));
  // Never opened, so its tab has no socket: the title comes from the daemon.
  await expect(col(page, 'in_progress').locator('.board-card').filter({ hasText: 'Agent at work' })).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.locator('#tabs .tab:has-text("Agent at work")')).toHaveAttribute('aria-selected', 'false');
});

test("a completed card is archived from its menu, and has no Archive button", async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await newCard(page, 'Ship it', project);
  const id = await card(page, 'Ship it').getAttribute('data-id');
  await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { status: 'completed', source: 'user' },
  });
  await expect(col(page, 'completed').locator('.board-card').filter({ hasText: 'Ship it' })).toBeVisible();
  await expect(card(page, 'Ship it').getByRole('button', { name: 'Archive' })).toHaveCount(0);
  await card(page, 'Ship it').click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Archive' }).click();
  await expect(col(page, 'completed').locator('.board-card')).toHaveCount(0);
  await openArchived(page);
  await expect(col(page, 'archived').locator('.board-card').filter({ hasText: 'Ship it' })).toBeVisible();
});

test('a card menu opens on right-click or from the keyboard, with no menu button', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Menu me', project);
  const menuCard = card(page, 'Menu me');
  await expect(page.locator('#board .card-move')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Card menu' })).toHaveCount(0);

  // Right-click opens it at the pointer without opening the card.
  await menuCard.click({ button: 'right' });
  await expect(visibleMenu(page)).toHaveCount(1);
  await expect(page.locator('#frame')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(visibleMenu(page)).toHaveCount(0);

  // Opened at the window's edge, it clamps inside.
  const size = page.viewportSize()!;
  await menuCard.dispatchEvent('contextmenu', { clientX: size.width - 2, clientY: size.height - 2, button: 2 });
  await expect(visibleMenu(page)).toBeVisible();
  // The dropdown eases into place for ~100ms; wait for it to rest before
  // measuring it.
  await expect
    .poll(async () => {
      const b = await visibleMenu(page).boundingBox();
      return !!b && b.x >= 0 && b.y >= 0 && b.x + b.width <= size.width && b.y + b.height <= size.height;
    })
    .toBe(true);
  const box = (await visibleMenu(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(size.width);
  expect(box.y + box.height).toBeLessThanOrEqual(size.height);
  await page.keyboard.press('Escape');
  await expect(visibleMenu(page)).toHaveCount(0);

  // Shift+F10 opens it for the keyboard, and Escape returns focus to the card.
  await menuCard.focus();
  await page.keyboard.press('Shift+F10');
  await expect(visibleMenu(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(visibleMenu(page)).toHaveCount(0);
  await expect(menuCard).toBeFocused();
});

test("folded Archived docks at the board's right edge, not after the last column", async ({ page, daemon }) => {
  await page.setViewportSize({ width: 1800, height: 700 });
  await openApp(page, daemon);
  await boardAlone(page);
  const board = await page.locator('#board').boundingBox();
  const strip = await col(page, 'archived').boundingBox();
  const completed = await col(page, 'completed').boundingBox();
  if (!board || !strip || !completed) throw new Error('board not laid out');
  // Flush with the board's .75rem padding on the right, a wide gap on its left.
  expect(Math.abs(board.x + board.width - 12 - (strip.x + strip.width))).toBeLessThan(2);
  expect(strip.x - (completed.x + completed.width)).toBeGreaterThan(100);
  // Opened, it takes its place as a column again.
  await openArchived(page);
  const open = await col(page, 'archived').boundingBox();
  expect((open?.x ?? 0) - (completed.x + completed.width)).toBeLessThan(20);
});

test('the board hides the tabs, and the drawer expands over it', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await expect(page.locator('#tabs')).toBeVisible();
  const tab = await page.locator('#tabs .tab[aria-selected="true"]').textContent();
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toBeVisible();
  for (const id of ['#tabs', '#tab-group-btn']) await expect(page.locator(id)).toBeHidden();
  await expect(page.locator('#settings-btn')).toBeVisible();
  // The tab that was open stays in view, in the drawer.
  await expect(page.locator('#frame')).toContainClass('in-drawer');
  await expect(page.locator('#frame .drawer-title')).toHaveText(tab ?? '');

  // Expanded, the board and its list step aside and the terminal has the page;
  // the drawer bar stays for the way back.
  await page.locator('#drawer-expand').click();
  await expect(page.locator('#board')).toBeHidden();
  // The board's bar (Board, Filter, Settings) steps aside too; the drawer's
  // own bar is the way back.
  await expect(page.locator('.tabbar.on-board')).toBeHidden();
  await expect(page.locator('#frame')).toBeVisible();
  await expect(page.locator('#frame .drawer-title')).toHaveText(tab ?? '');
  const frame = await page.locator('#frame').boundingBox();
  expect(frame?.width ?? 0).toBeGreaterThan((page.viewportSize()?.width ?? 0) * 0.8);
  await page.locator('#drawer-expand').click();
  await expect(page.locator('.tabbar.on-board')).toBeVisible();
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#frame')).toContainClass('in-drawer');

  // Closed, the board has the whole page: no workspace.
  await page.locator('#drawer-close').click();
  await expect(page.locator('#workspace')).toBeHidden();
  await leaveBoard(page);
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#tabs')).toBeVisible();
});

test('a card opens its terminal in a drawer beside the board', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await newCard(page, 'In a drawer', project);
  await card(page, 'In a drawer').click();
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#frame')).toContainClass('in-drawer');
  await expect(page.locator('#frame .drawer-title')).toHaveText('In a drawer');
  await expect(page.locator('#terms')).toBeVisible();
  expect(new URL(page.url()).searchParams.get('drawer')).toBe('1');

  // The file explorer opens inside the drawer, as a panel tab.
  await openExplorer(page);
  await expect(page.locator('#frame #panel #explorer')).toBeVisible();

  // Dragging the divider resizes it.
  const before = (await page.locator('#frame').boundingBox())?.width ?? 0;
  const d = await page.locator('#drawer-divider').boundingBox();
  await page.mouse.move((d?.x ?? 0) + 1, (d?.y ?? 0) + 200);
  await page.mouse.down();
  await page.mouse.move((d?.x ?? 0) - 150, (d?.y ?? 0) + 200, { steps: 5 });
  await page.mouse.up();
  expect((await page.locator('#frame').boundingBox())?.width ?? 0).toBeGreaterThan(before + 100);

  // Closing the Explorer tab hides the panel; closing the drawer leaves the board alone.
  await closeExplorer(page);
  await expect(page.locator('#explorer')).toBeHidden();
  await page.locator('#drawer-close').click();
  await expect(page.locator('#frame')).toBeHidden();
  await expect(page.locator('#board')).toBeVisible();

  // A click on the board's empty space closes it; a card's click opens it.
  await card(page, 'In a drawer').click();
  await expect(page.locator('#frame')).toBeVisible();
  await page.locator('#board').click({ position: { x: 300, y: 600 } });
  await expect(page.locator('#frame')).toBeHidden();
  await expect(page.locator('#board')).toBeVisible();

  // Expanding hides the board and gives the drawer the page.
  await card(page, 'In a drawer').click();
  await page.locator('#drawer-expand').click();
  await expect(page.locator('#board')).toBeHidden();
  await expect(page.locator('#frame .drawer-title')).toHaveText('In a drawer');
});

test("a card's Move menu sets its status, on the board and in the drawer", async ({ page, daemon, project }) => {
  const shownMenu = visibleMenu(page);
  const item = (name: string) => shownMenu.locator('[role^="menuitem"]').filter({ hasText: name });
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Move me', project);

  await card(page, 'Move me').click({ button: 'right' });
  await expect(item('Backlog')).toHaveAttribute('aria-disabled', 'true');
  await item('Completed').click();
  await expect(shownMenu).toHaveCount(0);
  await expect(col(page, 'completed').locator('.board-card').filter({ hasText: 'Move me' })).toBeVisible();
  await expect(page.locator('#board')).toBeVisible(); // the click didn't open the card

  // Escape closes it without a move.
  await card(page, 'Move me').click({ button: 'right' });
  await expect(shownMenu).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(shownMenu).toHaveCount(0);

  await card(page, 'Move me').click();
  await expect(page.locator('.drawer-move')).toContainText('Completed');
  // The drawer's button opens the same rows below it; Esc hands focus back.
  await page.locator('.drawer-move').click();
  await expect(item('Archive')).toBeVisible();
  await expect.poll(() => shownMenu.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(shownMenu).toHaveCount(0);
  await expect(page.locator('.drawer-move')).toBeFocused();
  await page.locator('.drawer-move').click();
  await item('Archive').click();
  await expect(col(page, 'completed').locator('.board-card')).toHaveCount(0);
  await expect(col(page, 'archived').locator('.col-count')).toHaveText('1');

  // An archived card has no buttons of its own; its menu restores it.
  await page.locator('#drawer-close').click();
  await openArchived(page);
  await expect(card(page, 'Move me').getByRole('button', { name: /Restore|Delete/ })).toHaveCount(0);
  await card(page, 'Move me').click({ button: 'right' });
  await expect(shownMenu.getByRole('menuitem', { name: 'Archive', exact: true })).toHaveCount(0);
  await item('Restore').click();
  await expect(col(page, 'backlog').locator('.board-card').filter({ hasText: 'Move me' })).toBeVisible();
  await card(page, 'Move me').click({ button: 'right' });
  await expect(shownMenu.getByRole('menuitem', { name: 'Restore', exact: true })).toHaveCount(0);
  await item('Archive').click();
  await expect(col(page, 'archived').locator('.board-card').filter({ hasText: 'Move me' })).toBeVisible();

  // Delete session closes it: its card and its tab go.
  await card(page, 'Move me').click({ button: 'right' });
  await item('Delete session').click();
  await expect(card(page, 'Move me')).toHaveCount(0);
  await expect(col(page, 'archived').locator('.col-count')).toHaveText('0');
});

test("a card's menu has a Tags submenu: tags made and toggled there show on the card", async ({
  page,
  daemon,
  project,
}) => {
  const submenu = page.getByRole('menu', { name: 'Tags' });
  const tagRow = (tag: string) => submenu.getByRole('menuitemcheckbox', { name: tag });
  const createRow = submenu.getByRole('menuitem', { name: /^Create/ });
  const rows = submenu.getByRole('menuitemcheckbox');
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Tag from menu', project);

  await card(page, 'Tag from menu').click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Tags' }).click();
  await expect(submenu).toBeVisible();
  const field = submenu.getByRole('textbox', { name: 'Search or create tag' });
  await field.fill('bug');
  await expect(createRow).toHaveText('Create “bug”');
  await field.press('Enter');
  await expect(card(page, 'Tag from menu').locator('.tag-badge')).toHaveText(['bug']);
  await expect(tagRow('bug')).toBeChecked();

  // The field searches the tags; the Create row makes one it doesn't find.
  await field.fill('docs');
  await createRow.click();
  await field.fill('BU');
  await expect(rows).toHaveText(['bug']);
  await expect(createRow).toHaveCount(1); // "BU" is no tag yet
  await field.fill('DOCS');
  await expect(rows).toHaveText(['docs']);
  await expect(createRow).toHaveCount(0); // names one, ignoring case
  await field.fill('');
  await expect(rows).toHaveText(['bug', 'docs']);
  await tagRow('docs').click();
  await expect(card(page, 'Tag from menu').locator('.tag-badge')).toHaveText(['bug']);

  // Toggling keeps it open.
  await tagRow('bug').click();
  await expect(card(page, 'Tag from menu').locator('.tag-badge')).toHaveCount(0);
  await expect(tagRow('bug')).not.toBeChecked();
  await tagRow('bug').click();
  await expect(card(page, 'Tag from menu').locator('.tag-badge')).toHaveText(['bug']);
  await expect(page.locator('#frame')).toBeHidden(); // no click opened the card

  // Escape goes back; closing the menu closes it.
  await page.keyboard.press('Escape');
  await expect(submenu).toHaveCount(0);
  await page.keyboard.press('Escape');

  // From the keyboard: → on Tags opens it at the field, typing types, Enter
  // makes the tag; ↓ goes on to the rows and ↑ from the first comes back.
  await card(page, 'Tag from menu').focus();
  await page.keyboard.press('Shift+F10');
  const tagsItem = visibleMenu(page).getByRole('menuitem', { name: 'Tags' });
  await expect(tagsItem).toBeVisible();
  await page.keyboard.press('t'); // typeahead
  await expect(tagsItem).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(field).toBeFocused();
  await page.keyboard.type('kb');
  await expect(field).toHaveValue('kb');
  await page.keyboard.press('Enter');
  await expect(card(page, 'Tag from menu').locator('.tag-badge')).toHaveText(['bug', 'kb']);
  await expect(field).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(tagRow('bug')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(field).toBeFocused();
});

// The card's menu is UI SDK's: a `role="menu"` in the top layer (the
// `popover` attribute), opened by right-click or Shift+F10, focus going back
// to the card once a stage is picked; anchored to the card as the board
// scrolls. The Filter menu is a popover: Esc closes it, and focus goes back to
// the Filter button.
test('a card opens a Solid UI menu: move, tag, stay anchored; the Filter menu is a popover', async ({
  page,
  daemon,
  twins,
}) => {
  const menu = page.getByRole('menu', { name: 'Card' });
  const inTopLayer = (l: ReturnType<Page['locator']>) => l.evaluate((el) => el.matches(':popover-open'));
  const stages = ['Backlog', 'In progress', 'Needs input', 'Completed'];
  await twoCards(page, daemon, twins);
  await page.locator('#drawer-close').click();
  const alpha = card(page, 'Alpha');

  // Right-click: the stages, Tags, Archive and Delete session.
  await alpha.click({ button: 'right' });
  await expect(menu).toBeVisible();
  await expect.poll(() => inTopLayer(menu)).toBe(true);
  await expect(menu.getByRole('menuitemradio')).toHaveText(stages);
  await expect(menu.getByRole('menuitem', { name: 'Tags' })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Archive' })).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Delete session' })).toBeVisible();

  // Picking a stage moves the card, closes the menu and focuses the card.
  await menu.getByRole('menuitemradio', { name: 'In progress' }).click();
  await expect(menu).toHaveCount(0);
  await expect(col(page, 'in_progress').locator('.board-card').filter({ hasText: 'Alpha' })).toBeVisible();
  await expect(alpha).toBeFocused();

  // Shift+F10 opens the same menu from the keyboard.
  await page.keyboard.press('Shift+F10');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitemradio')).toHaveText(stages);
  await expect(menu.getByRole('menuitem', { name: 'Delete session' })).toBeVisible();
  await expect(menu.getByRole('menuitemradio', { name: 'In progress' })).toHaveAttribute('aria-checked', 'true');
  await expect.poll(() => menu.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(alpha).toBeFocused();

  // On a card that never opened it, Shift+F10 opens it for that card; off the
  // cards it opens nothing.
  const beta = card(page, 'Beta');
  await beta.focus();
  await page.keyboard.press('Shift+F10');
  await expect(menu.getByRole('menuitemradio', { name: 'Backlog' })).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await expect(beta).toBeFocused();
  await page.getByRole('button', { name: 'Filter', exact: true }).focus();
  await page.keyboard.press('Shift+F10');
  await page.waitForTimeout(300);
  await expect(menu).toHaveCount(0);

  // Tags: tick the tag in use (ship, on Alpha) on Beta, and make a new one.
  await beta.click({ button: 'right' });
  await menu.getByRole('menuitem', { name: 'Tags' }).click();
  const tags = page.getByRole('menu', { name: 'Tags' });
  await expect(tags).toBeVisible();
  await tags.getByRole('menuitemcheckbox', { name: 'ship' }).click();
  await expect(beta.locator('.tag-badge')).toHaveText(['ship']);
  await tags.getByRole('textbox', { name: 'Search or create tag' }).fill('docs');
  await page.keyboard.press('Enter');
  await expect(beta.locator('.tag-badge')).toHaveText(['ship', 'docs']);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);

  // Scrolling the board carries the open menu with its card.
  await page.setViewportSize({ width: 700, height: 700 });
  await beta.click({ button: 'right' });
  await expect(menu).toBeVisible();
  const gap = async () => {
    const m = await menu.boundingBox();
    const c = await beta.boundingBox();
    if (!m || !c) throw new Error('no box for the menu or the card');
    return `${Math.round(m.x - c.x)},${Math.round(m.y - c.y)}`;
  };
  // Read once its opening animation (a slide and a zoom) has finished: two
  // reads alike can come from the same frame, mid-slide.
  await menu.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const before = await gap();
  const cardX = (await beta.boundingBox())?.x ?? 0;
  await page.locator('#board').evaluate((el) => el.scrollBy({ left: 120 }));
  await expect.poll(async () => (await beta.boundingBox())?.x).not.toBe(cardX);
  await expect.poll(gap).toBe(before);
  // And as its column scrolls down.
  const cardY = (await beta.boundingBox())?.y ?? 0;
  await col(page, 'backlog').locator('.board-cards').evaluate((el) => {
    const room = document.createElement('div'); // room to scroll
    room.style.cssText = 'height:3000px;flex:none';
    el.append(room);
    el.scrollBy({ top: 30 });
  });
  await expect.poll(async () => (await beta.boundingBox())?.y).not.toBe(cardY);
  await expect.poll(gap).toBe(before);
  // Scrolled out of its column, the card takes its menu with it: it closes.
  await col(page, 'backlog')
    .locator('.board-cards')
    .evaluate((el) => el.scrollBy({ top: 1000 }));
  await expect(menu).toHaveCount(0);

  // The Filter menu: its tag and folder choices; Esc closes it and focuses
  // the Filter button again.
  const filterBtn = page.getByRole('button', { name: 'Filter', exact: true });
  await filterBtn.click();
  const filters = page.getByRole('dialog', { name: 'Filter cards' });
  await expect(filters).toBeVisible();
  await expect.poll(() => inTopLayer(filters)).toBe(true);
  await expect(filters.locator('.fm-heading')).toHaveText(['Views', 'Tags', 'Folders']);
  await expect(filters.getByRole('button', { name: 'ship' })).toBeVisible();
  await expect(filters.getByRole('button', { name: twins.alpha.split('/').pop() as string })).toBeVisible();
  await expect.poll(() => filters.evaluate((el) => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(filters).toHaveCount(0);
  await expect(filterBtn).toBeFocused();
});

test('a hook moving a card to Needs input or Completed notifies; a move on the board does not', async ({
  page,
  daemon,
  project,
}) => {
  // The browser's notifications, granted and recorded.
  await page.addInitScript(() => {
    const notes: string[][] = [];
    (window as unknown as { notes: string[][] }).notes = notes;
    class Stub {
      static permission = 'granted';
      static requestPermission = async () => 'granted';
      onclick: (() => void) | null = null;
      constructor(title: string, options?: { body?: string }) {
        notes.push([title, options?.body ?? '']);
      }
      close() {}
    }
    (window as unknown as { Notification: unknown }).Notification = Stub;
    // And the chimes, counted by the oscillators they start.
    const w = window as unknown as { oscillators: number };
    w.oscillators = 0;
    const make = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      w.oscillators++;
      return make.call(this);
    };
  });
  const oscillators = () => page.evaluate(() => (window as unknown as { oscillators: number }).oscillators);
  const notes = () => page.evaluate(() => (window as unknown as { notes: string[][] }).notes);
  const hook = async (id: string | null, data: object) =>
    page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data,
    });
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Notify me', project);
  const id = await card(page, 'Notify me').getAttribute('data-id');

  await hook(id, { status: 'needs_input', note: 'Claude needs your permission' });
  await expect.poll(notes).toEqual([['Notify me', 'Needs your input: Claude needs your permission']]);
  expect(await oscillators()).toBeGreaterThan(0); // it chimed
  await hook(id, { status: 'in_progress' }); // not one that notifies
  await hook(id, { status: 'completed' });
  await expect.poll(notes).toHaveLength(2);
  expect((await notes())[1]).toEqual(['Notify me', 'Completed']);

  // A move made on the board doesn't.
  await card(page, 'Notify me').click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitemradio', { name: 'Needs input' }).click();
  await expect(col(page, 'needs_input').locator('.board-card').filter({ hasText: 'Notify me' })).toBeVisible();
  const chimed = await oscillators();
  await page.waitForTimeout(300);
  expect(await notes()).toHaveLength(2);
  expect(await oscillators()).toBe(chimed);
});

test('dragging a card does not light the file drop', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  await newCard(page, 'Drag me', project);
  await card(page, 'Drag me').hover();
  await page.mouse.down();
  const to = await col(page, 'in_progress').locator('.board-cards').boundingBox();
  await page.mouse.move((to?.x ?? 0) + 20, (to?.y ?? 0) + 20, { steps: 5 });
  await expect(page.locator('#drop-glow')).not.toContainClass('active');
  await page.mouse.up();
  await expect(col(page, 'in_progress').locator('.board-card').filter({ hasText: 'Drag me' })).toBeVisible();
});

test('only Backlog and In progress offer a new card', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  for (const status of ['backlog', 'in_progress']) await expect(col(page, status).locator('header [aria-label^="New card"]')).toHaveCount(1);
  for (const status of ['needs_input', 'completed', 'archived']) await expect(col(page, status).locator('header [aria-label^="New card"]')).toHaveCount(0);
  // The open columns' headers line up (folded Archived runs down its strip).
  const heights = await page.locator('#board .board-col:not(.folded) > header').evaluateAll((hs) => hs.map((h) => h.getBoundingClientRect().height));
  expect(new Set(heights).size).toBe(1);
});

test('a long note is clamped, with Show more', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  for (const name of ['Short', 'Long']) {
    await newCard(page, name, project);
  }
  // A note as a hook sets it; titles are cut at 200 characters, two lines at most.
  const id = await card(page, 'Long').getAttribute('data-id');
  await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { status: 'needs_input', note: 'Waiting on you '.repeat(30) },
  });
  const more = card(page, 'Long').locator('.card-more');
  await expect(more).toHaveText('Show more');
  await expect(card(page, 'Short').locator('.card-more')).toHaveCount(0);
  const clamped = (await card(page, 'Long').boundingBox())?.height ?? 0;
  await more.click();
  await expect(more).toHaveText('Show less');
  await expect(page.locator('#frame')).toBeHidden(); // the click didn't open the card
  expect((await card(page, 'Long').boundingBox())?.height ?? 0).toBeGreaterThan(clamped);
});

test('tags ticked in the Tags panel show on the card, and are offered next time', async ({ page, daemon, project }) => {
  const chip = page.locator('#new-card button[aria-label="Tags"]');
  const field = page.locator('#new-card input[aria-label="Search or create tag"]');
  const rows = page.locator('#new-card .tags-submenu .menu-check');
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  const { openCompose, pickAgent } = await import('./helpers/new-card.ts');
  await openCompose(page, project);
  await page.locator('#new-card textarea[name="prompt"]').fill('Tag me');
  await expect(chip).toHaveText('Tags');
  await chip.click();
  await expect(page.locator('#new-card .tags-submenu-empty')).toHaveText('No tags yet');
  await field.fill('bug');
  await field.press('Enter'); // a tag, ticked, not the card
  await expect(page.locator('#new-card-form')).toBeVisible();
  await field.fill('ui, docs'); // a list makes several
  await field.press('Enter');
  await expect(rows).toHaveText(['bug', 'docs', 'ui']);
  await expect(chip.locator('.tag-badge')).toHaveText(['bug', 'ui', 'docs']);
  await rows.filter({ hasText: 'docs' }).click(); // untick; the panel stays open
  await expect(rows.filter({ hasText: 'docs' }).locator('input')).not.toBeChecked();
  await expect(page.locator('#new-card .tags-submenu')).toBeVisible();
  await rows.filter({ hasText: 'bug' }).click();
  await expect(rows.filter({ hasText: 'bug' }).locator('input')).not.toBeChecked();
  await field.fill('bu'); // a search: it finds bug, and makes no tag
  await expect(rows).toHaveText(['bug']);
  await field.fill('perf'); // typed but not entered: still counts
  await page.keyboard.press('Escape'); // the open panel would cover Create card
  await expect(page.locator('#new-card .tags-submenu')).toBeHidden();
  await page.locator('#new-card button[type="submit"]').click();

  await expect(card(page, 'Tag me').locator('.tag-badge')).toHaveText(['ui', 'perf']);
  await openCompose(page, project);
  await expect(chip).toHaveText('Tags');
  // The tags in use, offered to tick several.
  await chip.click();
  await expect(rows).toHaveText(['perf', 'ui']);
  // The field is first; arrows move onto the checkboxes.
  await expect(field).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press(' '); // perf
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press(' '); // ui
  await expect(chip.locator('.tag-badge')).toHaveText(['perf', 'ui']);
  await page.keyboard.press('Escape'); // the panel closes, not the dialog
  await expect(rows.first()).toBeHidden();
  await expect(chip).toBeFocused();
  await expect(page.locator('#new-card-form')).toBeVisible();
});

test('the folder is searched as it is typed, and Tab goes into the highlighted one', async ({
  page,
  daemon,
  project,
}) => {
  mkdirSync(join(project, 'src', 'app'));
  const folder = page.locator('#new-card input[name="cwd"]');
  const options = page.locator('#new-card-folders [role="option"]');
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await col(page, 'backlog').locator('header [aria-label^="New card"]').click();
  await page.locator('#new-card').getByRole('option', { name: 'Use a folder…' }).click();
  await folder.fill(`${project}/`);
  // Its folders, not its files, nor `.git` until a `.` is typed.
  await expect(options).toHaveText(['docs', 'src', 'target'].map((d) => `${project}/${d}`));
  await expect(options.nth(0)).toHaveAttribute('aria-selected', 'true');
  await folder.press('ArrowDown');
  await folder.press('Tab');
  await expect(folder).toHaveValue(`${project}/src/`);
  await expect(options).toHaveText([`${project}/src/app`]);
  await folder.press('Escape'); // the list closes, not the dialog
  await expect(page.locator('#new-card-folders')).toBeHidden();
  await expect(page.locator('#new-card')).toBeVisible();
  await folder.focus();
  await folder.press('ArrowDown'); // reopen the list for what's typed
  await expect(options).toHaveText([`${project}/src/app`]);
  await folder.press('Enter'); // picks it, opens compose
  await expect(page.locator('#new-card textarea[name="prompt"]')).toBeVisible();
  await expect(page.locator('#new-card button[aria-label="Folder"]')).toHaveText(`${project}/src/app`);
  await page.locator('#new-card textarea[name="prompt"]').fill('In app');
  await page.locator('#new-card button[type="submit"]').click();

  await expect(card(page, 'In app')).toBeVisible();
  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
  });
  const made = ((await list.json()) as { name: string; cwd: string | null }[]).find((s) => s.name === 'In app');
  expect(made?.cwd).toBe(join(project, 'src', 'app'));
});

test("the group's tag starts as a chip, and taking it off leaves the card untagged", async ({
  page,
  daemon,
  project,
}) => {
  const grouping = (label: string) => page.locator(`#palette [data-slot="command-item"][data-filter="${label}"]`);
  await openApp(page, daemon);
  // The active tab, tagged, with tabs grouped by tag: a new card joins its group.
  await page.locator('#tabs .tab[aria-selected="true"]').click({ button: 'right' });
  await page.getByRole('dialog', { name: 'Tab tags' }).getByRole('textbox', { name: 'Search or create tag' }).fill('deploy');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.locator('#tab-group-btn').click();
  await grouping('By tag').click();

  await page.locator('#board-btn').click();
  {
    const { openCompose, pickAgent } = await import('./helpers/new-card.ts');
    await openCompose(page, project);
  }
  const chips = page.locator('#new-card button[aria-label="Tags"] .tag-badge');
  await expect(chips).toHaveText(['deploy']);
  await page.locator('#new-card button[aria-label="Tags"]').click();
  const deploy = page.locator('#new-card .tags-submenu').getByRole('checkbox', { name: 'deploy' });
  await expect(deploy).toBeChecked();
  await deploy.click();
  await expect(chips).toHaveCount(0);
  await page.locator('#new-card textarea[name="prompt"]').fill('No group');
  await page.locator('#new-card button[type="submit"]').click();  await expect(card(page, 'No group')).toBeVisible();
  await expect(card(page, 'No group').locator('.tag-badge')).toHaveCount(0);

  await leaveBoard(page);
  await page.locator('#tab-group-btn').click();
  await grouping('No grouping').click();
});

// Alpha (tagged ship) and Beta, each in its own folder, with the board open.
async function twoCards(page: Page, daemon: Daemon, twins: { alpha: string; beta: string }): Promise<void> {
  const alphaTab = page.locator('#tabs .tab:not(.mirror)').filter({ hasText: 'Alpha' });
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await newCard(page, 'Alpha', twins.alpha);
  await newCard(page, 'Beta', twins.beta);
  await expect(page.locator('#tabs')).toBeHidden();
  await leaveBoard(page);

  await alphaTab.click({ button: 'right' });
  const menu = page.getByRole('dialog', { name: 'Tab tags' });
  await menu.getByRole('textbox', { name: 'Search or create tag' }).fill('ship');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.locator('#board-btn').click();
}

// Ticked tags and folders are a quick filter of their own (any ticked tag,
// any ticked folder), shown on the chip; they never touch a saved view.
test('the board filters cards by tag and folder', async ({ page, daemon, twins }) => {
  await twoCards(page, daemon, twins);
  const filterBtn = page.locator('#board-filter-btn');
  await expect(filterBtn).toBeVisible();
  await filterBtn.click();
  const filters = page.locator('.board-filter-menu');
  // Views, Tags and Folders always show; the query editor doesn't.
  await expect(filters.locator('.fm-heading')).toHaveText(['Views', 'Tags', 'Folders']);
  await expect(filters.getByRole('combobox', { name: 'Filter query' })).toHaveCount(0);
  const tick = (name: string) => filters.locator('button.fm-row', { hasText: name });
  await tick('ship').click();
  await expect(tick('ship')).toHaveAttribute('aria-pressed', 'true');
  await expect(card(page, 'Alpha')).toBeVisible();
  await expect(card(page, 'Beta')).toHaveCount(0);
  const chip = page.locator('#board-view-chip');
  await expect(chip).toBeVisible();
  await expect(chip).toHaveText('ship');

  const alphaDir = twins.alpha.split('/').pop() as string;
  const betaDir = twins.beta.split('/').pop() as string;
  await tick(alphaDir).click();
  await expect(card(page, 'Beta')).toHaveCount(0);
  await tick('ship').click();
  await tick(alphaDir).click();
  await expect(card(page, 'Beta')).toBeVisible();
  await tick(betaDir).click();
  await expect(card(page, 'Alpha')).toHaveCount(0);
  await expect(card(page, 'Beta')).toBeVisible();
  await tick(betaDir).click();
  await expect(card(page, 'Alpha')).toBeVisible();
  await expect(chip).toBeHidden();
});

// A view is made in the editor: the query excludes, keeps the last good
// result while it's wrong or half typed (saying why in a toast), and the view
// is there after a reload, alongside any ticks.
test('a filter query saves as a view and comes back after a reload', async ({ page, daemon, twins }) => {
  await twoCards(page, daemon, twins);
  const filters = page.locator('.board-filter-menu');
  await page.locator('#board-filter-btn').click();
  await filters.getByRole('button', { name: 'New view' }).click();
  const field = filters.getByRole('combobox', { name: 'Filter query' });
  await field.click();
  await field.fill('-tag:ship');
  await field.press('Enter');
  await expect(card(page, 'Alpha')).toHaveCount(0);
  await expect(card(page, 'Beta')).toBeVisible();

  await field.fill('tag:ship oops');
  await field.press('Enter');
  await expect(page.locator('.fm-toast')).toHaveText('Unknown term "oops". Did you mean tag:oops?');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(card(page, 'Beta')).toBeVisible(); // the last good query still applies

  // Half typed, with the caret at its end: the board doesn't empty.
  await field.fill('');
  await field.press('Enter');
  await field.pressSequentially('tag:shi');
  await expect(filters.getByRole('option', { name: 'ship' })).toBeVisible();
  await page.waitForTimeout(500);
  await expect(card(page, 'Alpha')).toBeVisible();
  await expect(card(page, 'Beta')).toBeVisible();
  // Enter applies the text as typed; Tab takes the first suggestion.
  await field.press('Enter');
  await expect(field).toHaveValue('tag:shi');
  await field.press('Tab');
  await expect(field).toHaveValue('tag:ship ');
  await expect(card(page, 'Beta')).toHaveCount(0);

  // The and / or buttons, and a field's button narrowing the list to tick.
  await filters.getByRole('button', { name: 'or', exact: true }).click();
  await filters.getByRole('button', { name: 'tag', exact: true }).click();
  await expect(filters.locator('.fm-heading')).toHaveText(['Tags']);
  // Pressed and hovered, the field's button stays filled in the text color,
  // in a dark theme too (the default theme follows the system's).
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toContainClass('dark');
  const pressed = filters.getByRole('button', { name: 'tag', exact: true });
  await pressed.hover();
  const [fill, text] = await pressed.evaluate(async (el) => {
    await Promise.all(el.getAnimations().map((a) => a.finished)); // as it ends up
    return [getComputedStyle(el).backgroundColor, getComputedStyle(document.body).color];
  });
  expect(fill).toBe(text);
  await filters.getByRole('option', { name: 'ship' }).click(); // already in: unticks it
  await expect(field).toHaveValue('');

  await field.fill('-tag:ship');
  await field.press('Enter');
  await filters.getByRole('button', { name: 'Save view' }).click();
  await expect(page.locator('.fm-toast')).toHaveText('Give the view a name');
  await filters.getByRole('textbox', { name: 'View name' }).fill('Not shipping');
  await filters.getByRole('button', { name: 'Save view' }).click();
  await expect(page.locator('#board-view-chip')).toHaveText('Not shipping');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('#board-view-chip')).toHaveText('Not shipping');
  await expect(card(page, 'Alpha')).toHaveCount(0);
  await page.locator('#board-view-chip').click();
  await filters.getByRole('menuitemradio', { name: /Not shipping/ }).click(); // clears
  await expect(card(page, 'Alpha')).toBeVisible();
  await expect(page.locator('#board-view-chip')).toBeHidden();
});

// Ticks become a view on request; the view then stands for them.
test('ticked tags save as a view', async ({ page, daemon, twins }) => {
  await twoCards(page, daemon, twins);
  const filters = page.locator('.board-filter-menu');
  await page.locator('#board-filter-btn').click();
  await filters.locator('button.fm-row', { hasText: 'ship' }).click();
  await filters.getByRole('button', { name: 'Save these as a view' }).click();
  await expect(filters.getByRole('combobox', { name: 'Filter query' })).toHaveValue('tag:ship');
  await filters.getByRole('textbox', { name: 'View name' }).fill('Shipping');
  await filters.getByRole('button', { name: 'Save view' }).click();
  await expect(page.locator('#board-view-chip')).toHaveText('Shipping');
  await expect(filters.locator('button.fm-row[aria-pressed="true"]')).toHaveCount(0);
  await expect(card(page, 'Beta')).toHaveCount(0);
});

// The filter saved before views (ticks only) comes back as the same ticks;
// unreadable saved views are dropped.
test('an old saved filter comes back as ticks', async ({ page, daemon, twins }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('tabsh.boardViews', '{');
    localStorage.setItem('tabsh.boardFilter', '{"tags":["ship"],"folders":[]}');
  });
  await twoCards(page, daemon, twins);
  await expect(card(page, 'Alpha')).toBeVisible();
  await expect(card(page, 'Beta')).toHaveCount(0);
  await expect(page.locator('#board-view-chip')).toHaveText('ship');
  await page.locator('#board-filter-btn').click();
  await expect(page.locator('.board-filter-menu button.fm-row', { hasText: 'ship' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('a card name with markup is shown as text', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await expect(async () => {
    await typeInTerminal(page, '\u0003');
    await typeInTerminal(page, "printf '\\033]0;<b>bold</b>\\007'");
    await page.keyboard.press('Enter');
    await expect(page.locator('#tabs .tab[aria-selected="true"] span')).toHaveText('<b>bold</b>');
  }).toPass({ timeout: 10_000 });
  await page.locator('#board-btn').click();
  await expect(card(page, '<b>bold</b>').locator('.card-title')).toHaveText('<b>bold</b>');
  await expect(page.locator('#board .board-card b')).toHaveCount(0);
});

// A drop within a column reorders its cards and leaves none marked as
// dragged, even without a dragend.
test('a new card goes on top; cards reorder within a column', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  for (const name of ['First card', 'Second card']) {
    await newCard(page, name, project);
    await expect(card(page, name)).toBeVisible();
  }
  const titles = col(page, 'backlog').locator('.board-card .card-title');
  // The order of the two among the column's cards (the first terminal is there too).
  const secondFirst = async () => {
    const names = await titles.allTextContents();
    return names.indexOf('Second card') < names.indexOf('First card');
  };
  // New cards go first in their column, so they're seen without scrolling.
  expect(await secondFirst()).toBe(true);
  expect((await titles.allTextContents())[0]).toBe('Second card');

  // As where a browser loses dragend once the dragged node has moved (Firefox
  // bug 460801): the drop alone must end the drag.
  await page.evaluate(() => window.addEventListener('dragend', (e) => e.stopImmediatePropagation(), true));
  await card(page, 'First card').dragTo(card(page, 'Second card'), { targetPosition: { x: 10, y: 2 } });
  await expect.poll(secondFirst).toBe(false);
  await expect(page.locator('#board .board-card.dragging')).toHaveCount(0);
  await expect(page.locator('.drop-before, .drop-end')).toHaveCount(0);
});

// `tabsh new` makes a card no page asked for: an open board shows it without
// a reload, and the cards already there keep their order.
test('a card made by tabsh new shows up on an open board', async ({ page, daemon, project }) => {
  const names = async () =>
    (await col(page, 'backlog').locator('.board-card .card-title').allTextContents()).filter((n) =>
      ['One', 'Two'].includes(n),
    );
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  for (const name of ['One', 'Two']) {
    await newCard(page, name, project);
    await expect(card(page, name)).toBeVisible();
  }
  await expect.poll(names).toEqual(['Two', 'One']);

  const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { cwd: project, name: 'From the CLI', prompt: 'hi' },
  });
  expect(res.status()).toBe(200);
  await expect(card(page, 'From the CLI')).toBeVisible();
  expect(await names()).toEqual(['Two', 'One']);
});

// Tags live in the daemon: a card made tagged (`tabsh new --tag`) shows them,
// and `tabsh tag add|remove` reaches an open board without a reload.
test('tags given by the CLI show on an open board at once', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  const auth = { Authorization: `Bearer ${daemon.token}` };
  const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: auth,
    data: { cwd: project, name: 'Tagged by the CLI', prompt: 'hi', tags: ['copilot', 'urgent'] },
  });
  expect(res.status()).toBe(200);
  const made = card(page, 'Tagged by the CLI');
  await expect(made.locator('.tag-badge')).toHaveText(['copilot', 'urgent']);
  const { id } = (await res.json()) as { id: string };
  const change = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/tags`, {
    headers: auth,
    data: { add: ['review'], remove: ['urgent'] },
  });
  expect(change.status()).toBe(200);
  await expect(made.locator('.tag-badge')).toHaveText(['copilot', 'review']);
});

// Tags this browser kept before the daemon held them move up once, and the
// browser forgets its own copy.
test("a browser's own tags move up to the daemon once", async ({ page, daemon, project }) => {
  const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { cwd: project, name: 'Kept in the browser' },
  });
  const { id } = (await res.json()) as { id: string };
  await page.addInitScript((t) => {
    if (!sessionStorage.getItem('seeded')) localStorage.setItem('tabsh.tags', t);
    sessionStorage.setItem('seeded', '1');
  }, JSON.stringify({ [id]: ['old'] }));
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await expect(card(page, 'Kept in the browser').locator('.tag-badge')).toHaveText(['old']);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('tabsh.tags'))).toBeNull();
  const listed = await page.request.get(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
  });
  const cards = (await listed.json()) as { id: string; tags: string[] }[];
  expect(cards.find((c) => c.id === id)?.tags).toEqual(['old']);
});

// tabsh.cc's page may talk to a daemon before 1.21, which lists cards without
// tags and has no tags route: the browser keeps its own tags, shows them, and
// saves changes to them, never deleting them.
test('with a daemon that keeps no tags, the browser keeps its own', async ({ page, daemon, project }) => {
  const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { cwd: project, name: 'Older daemon card' },
  });
  const { id } = (await res.json()) as { id: string };
  // As 1.20 answers: no `tags` on a card, and no tags route.
  await page.route(`${daemon.baseUrl}/api/sessions**`, async (route) => {
    const req = route.request();
    if (/\/tags$/.test(new URL(req.url()).pathname)) return route.fulfill({ status: 405, body: '' });
    if (req.method() !== 'GET') return route.continue();
    const real = await route.fetch();
    const body = await real.json();
    const strip = (c: Record<string, unknown>) => {
      delete c.tags;
      return c;
    };
    return route.fulfill({ response: real, json: Array.isArray(body) ? body.map(strip) : strip(body) });
  });
  await page.addInitScript((t) => {
    if (!sessionStorage.getItem('seeded')) localStorage.setItem('tabsh.tags', t);
    sessionStorage.setItem('seeded', '1');
  }, JSON.stringify({ [id]: ['kept'] }));
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  const kept = card(page, 'Older daemon card');
  await expect(kept.locator('.tag-badge')).toHaveText(['kept']);
  // Long enough for the move up to have tried and given up.
  await page.waitForTimeout(1_000);
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('tabsh.tags') ?? 'null'));
  expect(await stored()).toEqual({ [id]: ['kept'] });

  await kept.click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Tags' }).click();
  const field = page.getByRole('menu', { name: 'Tags' }).getByRole('textbox', { name: 'Search or create tag' });
  await field.fill('more');
  await field.press('Enter');
  await expect(kept.locator('.tag-badge')).toHaveText(['kept', 'more']);
  await expect.poll(stored).toEqual({ [id]: ['kept', 'more'] });
});

// A hook's move (as `tabsh status`) puts the card last in its new column, on
// the page and in the daemon's order alike.
test("a hook's move puts the card at the end of its new column", async ({ page, daemon, project }) => {
  const names = async (status: string) =>
    (await col(page, status).locator('.board-card .card-title').allTextContents()).filter((n) =>
      ['One', 'Two', 'Three'].includes(n),
    );
  const hook = async (name: string, status: string) => {
    const id = await card(page, name).getAttribute('data-id');
    const res = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { status },
    });
    expect(res.status()).toBe(200);
  };
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  for (const name of ['One', 'Two', 'Three']) {
    await newCard(page, name, project);
    await expect(card(page, name)).toBeVisible();
  }
  await expect.poll(() => names('backlog')).toEqual(['Three', 'Two', 'One']);

  await hook('One', 'needs_input');
  await expect.poll(() => names('needs_input')).toEqual(['One']);
  await hook('Three', 'needs_input');
  await expect.poll(() => names('needs_input')).toEqual(['One', 'Three']);

  await page.reload();
  await page.locator('#board-btn').click();
  await expect.poll(() => names('needs_input')).toEqual(['One', 'Three']);
});

// The open board follows its cards: a terminal renamed while it's shown
// renames its card at once, not at the next 30 s refresh.
test('a card follows its terminal while the board is open', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await cdInTerminal(page, project, 'Ready');
  await typeInTerminal(page, "sleep 2; printf '\\033]0;Renamed later\\007'");
  await page.keyboard.press('Enter');
  await page.locator('#board-btn').click();
  const renamed = col(page, 'backlog').locator('.board-card').filter({ hasText: 'Renamed later' });
  await expect(renamed.locator('.card-title')).toHaveText('Renamed later', { timeout: 10_000 });
  await expect(page.locator('#board')).toBeVisible();
  await expect(renamed.locator('.card-since')).toHaveText('now'); // its time in status
});

test("an archived card's tab leaves the strip, grouped or not", async ({ page, daemon, project }) => {
  const oldTab = page.locator('#tabs .tab:not(.mirror)').filter({ hasText: 'Old work' });
  const grouping = (label: string) => page.locator(`#palette [data-slot="command-item"][data-filter="${label}"]`);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await newCard(page, 'Old work', project);
  await expect(oldTab).toBeHidden(); // the board stays open after a new card, its tabs hidden
  await leaveBoard(page);
  await expect(oldTab).toBeVisible();
  await newTab(page); // another tab is active: an active archived tab stays shown

  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
  });
  const old = ((await list.json()) as { id: string; name: string }[]).find((s) => s.name === 'Old work');
  expect(old).toBeTruthy();
  await page.request.patch(`${daemon.baseUrl}/api/sessions/${old?.id}/status`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { status: 'archived', source: 'user' },
  });
  await expect(oldTab).toBeHidden();

  // Grouped by repo, it is in no group and stays hidden.
  await page.locator('#tab-group-btn').click();
  await grouping('By repo').click();
  await expect(page.locator('#tabs .tab-group').first()).toBeVisible();
  await expect(oldTab).toBeHidden();
  await expect(oldTab).not.toHaveAttribute('data-group', /.*/);

  await page.locator('#tab-group-btn').click();
  await grouping('No grouping').click();
  await expect(page.locator('#tabs .tab-group')).toHaveCount(0);
});

// Until it's onboarded, the board offers to set up the agent's hooks instead
// of showing columns; skipping stores the flag, so a reload shows columns.
// (Set up isn't clicked: it would start the real `claude`.)
test('the board shows its setup screen until skipped', async ({ page, daemon }) => {
  await setOnboarded(page, daemon, false);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await expect(page.locator('.board-onboarding')).toBeVisible();
  await expect(page.locator('.board-onboarding')).toContainText('Set up with Claude Code');
  await expect(page.locator('#board .board-col')).toHaveCount(0);

  const saved = page.waitForResponse((r) => r.url().includes('/api/settings') && r.request().method() === 'PUT');
  await page.locator('.board-onboarding button', { hasText: 'Skip' }).click();
  await saved;
  await expect(page.locator('.board-onboarding')).toHaveCount(0);
  await expect(page.locator('#board .board-col[data-status="backlog"]')).toBeVisible();

  await page.goto('about:blank'); // a fresh load, not just a new fragment
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await expect(page.locator('#board .board-col[data-status="backlog"]')).toBeVisible();
  await expect(page.locator('.board-onboarding')).toHaveCount(0);
});

test("images attached to a new card reach its agent's prompt as paths", async ({ page, daemon, project }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const providers = [...TEST_PROVIDERS, { name: WRITES_PROMPT, command: WRITES_PROMPT, resume: '' }];
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, providers } });
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  await openApp(page, daemon);
  await boardAlone(page);
  {
    const { openCompose, pickAgent } = await import('./helpers/new-card.ts');
    await openCompose(page, project, 'In progress');
  }
  const dialog = page.locator('#new-card');
  await dialog.locator('input[type="file"]').setInputFiles([
    { name: 'shot.png', mimeType: 'image/png', buffer: png },
    { name: 'other.png', mimeType: 'image/png', buffer: png },
  ]);
  await expect(dialog.getByText(/\.png$/)).toHaveCount(2);
  await dialog.getByRole('button', { name: 'Remove other.png' }).click();
  await expect(dialog.getByText(/\.png$/)).toHaveText('shot.png');
  // The agent writes its prompt to a file, so the test can read it.
  await newCard(page, 'Look at this', project, WRITES_PROMPT);
  await expect(card(page, 'Look at this')).toBeVisible();
  const out = join(project, 'prompt.txt');
  await expect.poll(() => existsSync(out) && readFileSync(out, 'utf8'), { timeout: 15_000 }).toMatch(/^Look at this\n\n\//);
  const paths = readFileSync(out, 'utf8').split('\n').slice(2);
  expect(paths).toHaveLength(1);
  expect(paths[0]).toMatch(/-shot\.png$/);
  expect(readFileSync(paths[0])).toEqual(png);
});

test("the column chip's select picks where a new card goes, and Esc closes only the select", async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await boardAlone(page);
  {
    const { openCompose, pickAgent } = await import('./helpers/new-card.ts');
    await openCompose(page, project);
  }
  const chip = page.locator('#new-card').getByRole('combobox', { name: 'Column' });
  const rows = page.getByRole('listbox', { name: 'Column' }).getByRole('option');
  await expect(chip).toHaveText('Backlog');
  await chip.click();
  await expect(rows).toHaveText(['Backlog', 'In progress']);
  await expect(rows.first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Escape'); // the select closes, not the dialog
  await expect(rows.first()).toBeHidden();
  await expect(page.locator('#new-card-form')).toBeVisible();
  await chip.click();
  await rows.filter({ hasText: 'In progress' }).click();
  await expect(chip).toHaveText('In progress');
  await newCard(page, 'Straight in', project);
  await expect(col(page, 'in_progress').locator('.board-card').filter({ hasText: 'Straight in' })).toBeVisible();
});