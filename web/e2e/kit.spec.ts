// The whole app is on the Solid UI kit, and Basecoat is gone: on every
// screen each button is one the kit rendered (UI SDK gives every part it
// renders a `data-slot`; a hand-built button has none), no element carries a
// Basecoat class, and the page fetches nothing from `basecoat-css`. A button,
// an input and a menu row each show their focus and act from the keyboard.
// xterm, CodeMirror and the file tree draw their own controls, so the scan
// skips them (the tree sits in a shadow root the scan never enters).
import type { Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { cdInTerminal, dropSessions, expect, openApp, openExplorer, setOnboarded, TEST_PROVIDERS, test } from './fixture.ts';

const BASECOAT = ['btn', 'badge', 'input', 'select', 'card', 'kbd', 'dropdown-menu', 'command', 'popover', 'tabs'];
const BOARD_KEY = process.platform === 'darwin' ? 'Meta+KeyB' : 'Control+Shift+KeyB';
const PALETTE_KEY = process.platform === 'darwin' ? 'Meta+K' : 'Control+Shift+K';

// What the page shows that isn't the kit: buttons without a slot, elements
// with a Basecoat class, Basecoat stylesheets or scripts, and a rule for a
// Basecoat class in any stylesheet the page can read (Basecoat bundled in, not linked). `scanned`
// counts the buttons looked at, so an empty screen can't pass.
async function offKit(
  page: Page,
): Promise<{ bare: string[]; basecoat: string[]; assets: string[]; rules: string[]; scanned: number }> {
  return page.evaluate((names) => {
    const own = (el: Element) => el.closest('.xterm, .cm-editor') === null;
    const short = (el: Element) => el.outerHTML.slice(0, 160);
    const buttons = [...document.querySelectorAll('button')].filter(own);
    const bare = buttons.filter((b) => !b.hasAttribute('data-slot'));
    const basecoat = [...document.querySelectorAll('[class]')].filter(
      (el) => own(el) && [...el.classList].some((c) => names.includes(c) || c.startsWith('btn-')),
    );
    const assets = [...document.querySelectorAll('link[href], script[src]')]
      .map((el) => el.getAttribute('href') ?? el.getAttribute('src') ?? '')
      .filter((url) => url.includes('basecoat'));
    const rules: string[] = [];
    const basecoatRule = new RegExp(`(^|[\\s,>+~(])\\.(${names.join('|')}|btn-[\\w-]+)(?![\\w-])`);
    const walk = (list: CSSRuleList) => {
      for (const r of list) {
        if (r instanceof CSSStyleRule && basecoatRule.test(r.selectorText)) rules.push(r.selectorText);
        if ('cssRules' in r) walk((r as CSSGroupingRule).cssRules);
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        walk(sheet.cssRules);
      } catch {} // a cross-origin sheet (xterm's, on the CDN) can't be read
    }
    return { bare: bare.map(short), basecoat: basecoat.map(short), assets, rules, scanned: buttons.length };
  }, BASECOAT);
}

async function expectOnKit(page: Page): Promise<void> {
  const { scanned, ...off } = await offKit(page);
  expect(off).toEqual({ bare: [], basecoat: [], assets: [], rules: [] });
  expect(scanned, 'buttons on the screen').toBeGreaterThan(0);
}

// Every request the page makes to Basecoat's package, from the first load on.
function basecoatRequests(page: Page): string[] {
  const seen: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('basecoat-css')) seen.push(r.url());
  });
  return seen;
}

type Ring = { focusVisible: boolean; outline: string; shadow: string };
const ringOf = (target: ReturnType<Page['locator']>): Promise<Ring> =>
  target.evaluate(async (el) => {
    // As it ends up: the kit's ring fades in and out.
    await Promise.all(el.getAnimations().map((a) => a.finished));
    const s = getComputedStyle(el);
    const outline = s.outlineStyle === 'none' || Number.parseFloat(s.outlineWidth) === 0 ? 'none' : s.outline;
    return { focusVisible: el.matches(':focus-visible'), outline, shadow: s.boxShadow };
  });

// Tab until `target` has focus, as a keyboard user reaches it. Returns how
// its outline and shadow looked before it had focus.
async function tabTo(page: Page, target: ReturnType<Page['locator']>, max = 80): Promise<Ring> {
  const before = await ringOf(target);
  for (let i = 0; i < max; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return before;
    await page.keyboard.press('Tab');
  }
  throw new Error('Tab never reached the control');
}

// A focus ring: focused from the keyboard, it gains an outline or a shadow
// (the kit's ring) that it didn't have before.
async function expectFocusRing(target: ReturnType<Page['locator']>, before: Ring): Promise<void> {
  const now = await ringOf(target);
  expect(now.focusVisible, 'focused from the keyboard').toBe(true);
  expect(now.outline !== before.outline || now.shadow !== before.shadow, 'a visible focus ring').toBe(true);
  expect(now.outline !== 'none' || now.shadow !== 'none', 'a visible focus ring').toBe(true);
}

async function uiProviders(page: Page, daemon: Daemon): Promise<void> {
  await setOnboarded(page, daemon, true);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const providers = [
    ...TEST_PROVIDERS,
    { name: 'Fake ACP', command: 'true', resume: '', acp: 'npx --yes @agentclientprotocol/claude-agent-acp' },
  ];
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, providers } });
  expect(put.status()).toBe(204);
}

test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

test('the terminals, explorer, pane and palette are all kit controls, with no Basecoat', async ({
  page,
  daemon,
  project,
}) => {
  const requests = basecoatRequests(page);
  await openApp(page, daemon);
  await expect(page.locator('#board-btn')).toBeVisible();
  await test.step('the tab bar and the terminal', () => expectOnKit(page));

  await test.step('the explorer', async () => {
    await cdInTerminal(page, project, 'in-project');
    await openExplorer(page);
    await expect(page.locator('#explorer')).toBeVisible();
    await expectOnKit(page);
  });

  await test.step('the file pane', async () => {
    await page.locator('#explorer').getByRole('treeitem', { name: 'README.md', exact: true }).click();
    await expect(page.locator('#panel')).toBeVisible();
    await expectOnKit(page);
  });

  await test.step('the palette', async () => {
    await page.keyboard.press(PALETTE_KEY);
    await expect(page.getByRole('dialog', { name: 'Command menu' })).toBeVisible();
    await expectOnKit(page);
    await page.keyboard.press('Escape');
  });

  expect(requests).toEqual([]);
});

test('the board, its list and its drawer are all kit controls', async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  const requests = basecoatRequests(page);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toBeVisible();
  await expect(page.locator('#frame')).toBeVisible();
  await test.step('the columns and the drawer', () => expectOnKit(page));

  await test.step('the Filter menu, open', async () => {
    await page.locator('#board-filter-btn').click();
    await expect(page.getByRole('dialog', { name: 'Filter cards' })).toBeVisible();
    await expectOnKit(page);
    await page.keyboard.press('Escape');
  });

  await test.step('the list', async () => {
    await page.locator('#board').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press(BOARD_KEY);
    await expect(page.locator('#board')).toContainClass('list');
    await expectOnKit(page);
  });
  expect(requests).toEqual([]);
});

test('the chat is all kit controls', async ({ page, daemon, project }) => {
  await uiProviders(page, daemon);
  const requests = basecoatRequests(page);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await page.getByRole('button', { name: 'New card in In progress' }).click();
  const dialog = page.locator('#new-card');
  await dialog.getByRole('button', { name: 'Folder' }).click();
  await dialog.locator('input[name="cwd"]').fill(project);
  await dialog.locator('textarea[name="prompt"]').fill('Kit chat');
  await dialog.getByRole('button', { name: 'Agent' }).click();
  await dialog.getByRole('menuitemradio', { name: 'Fake ACP', exact: true }).click();
  await dialog.getByRole('button', { name: 'Agent' }).click();
  await dialog.getByRole('switch', { name: 'UI mode' }).check();
  await expectOnKit(page);
  await dialog.getByRole('button', { name: 'Create card' }).click();
  await page.locator('#board .board-card').filter({ hasText: 'Kit chat' }).click();
  const chat = page.getByRole('region', { name: 'Chat' });
  await expect(chat.getByRole('textbox', { name: 'Message' })).toBeEnabled();
  await expectOnKit(page);
  // The model dialog's Reasoning radios are the kit's segmented control: its
  // root, each item and the indicator carry their slots, and the items are kit buttons.
  await chat.getByRole('button', { name: 'Model' }).click();
  const levels = page.getByRole('radiogroup', { name: 'Reasoning' });
  await expect(levels).toHaveAttribute('data-slot', 'segmented-control');
  await expect(levels.getByRole('radio').first()).toHaveAttribute('data-slot', 'segmented-control-item');
  await expect(levels.locator('[data-slot=segmented-control-indicator]')).toHaveAttribute('data-visible', '');
  await expectOnKit(page);
  expect(requests).toEqual([]);
});

test('the welcome tour is all kit controls', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: { ...now, welcomeSeen: false, boardOnboarded: false, boardLayout: 'list', providers: TEST_PROVIDERS },
  });
  expect(put.status()).toBe(204);
  const requests = basecoatRequests(page);
  await page.goto(`${daemon.baseUrl}/app/#token=${daemon.token}`);
  const welcome = page.getByRole('dialog', { name: 'Welcome' });
  await expect(welcome).toBeVisible();
  await expectOnKit(page);
  await welcome.getByRole('button', { name: 'Continue' }).click();
  await expectOnKit(page);
  expect(requests).toEqual([]);
});

test('an input shows focus and acts on Enter', async ({ browser, daemon }) => {
  // A browser that was never paired: the gate asks for the link.
  const context = await browser.newContext();
  const page = await context.newPage();
  const requests = basecoatRequests(page);
  await page.goto(`${daemon.baseUrl}/app/`);
  const field = page.getByRole('textbox', { name: 'Pairing link or token' });
  await expect(field).toBeVisible();
  await expectOnKit(page);
  await expectFocusRing(field, await tabTo(page, field));
  await page.keyboard.type(`${daemon.baseUrl}/app/#token=${daemon.token}`);
  await page.keyboard.press('Enter');
  await expect(page.locator('#gate')).toBeHidden();
  expect(requests).toEqual([]);
  await context.close();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the key bar is all kit controls', async ({ page, daemon }) => {
    const requests = basecoatRequests(page);
    await openApp(page, daemon, { phone: true });
    await expect(page.getByRole('toolbar', { name: 'Terminal keys' })).toBeVisible();
    await expectOnKit(page);
    expect(requests).toEqual([]);
  });
});

test('a button and a menu row show focus and act from the keyboard', async ({ page, daemon, project }) => {
  await setOnboarded(page, daemon, true);
  const requests = basecoatRequests(page);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  const dialog = page.locator('#new-card');

  await test.step('a button: Enter and Space press it', async () => {
    const add = page.getByRole('button', { name: 'New card in Backlog' });
    await expectFocusRing(add, await tabTo(page, add));
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await tabTo(page, add);
    await page.keyboard.press('Space');
    await expect(dialog).toBeVisible();
  });

  await test.step('a card to move', async () => {
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'New card in Backlog' }).click();
    await dialog.locator('textarea[name="prompt"]').fill('Keyboard card');
    await dialog.getByRole('button', { name: 'Folder' }).click();
    await dialog.locator('input[name="cwd"]').fill(project);
    await dialog.getByRole('button', { name: 'Create card' }).click();
    await expect(dialog).toBeHidden();
  });

  await test.step('a menu row: Enter and Space pick it', async () => {
    await page.locator('#board .board-card').filter({ hasText: 'Keyboard card' }).click();
    const move = page.locator('.drawer-move');
    const column = (status: string) =>
      page.locator(`#board .board-col[data-status="${status}"] .board-card`).filter({ hasText: 'Keyboard card' });
    for (const [key, to] of [
      ['Enter', 'Needs input'],
      ['Space', 'Backlog'],
    ] as const) {
      // From the drawer's close button: the terminal keeps Tab for the shell.
      await page.locator('#drawer-close').focus();
      await expectFocusRing(move, await tabTo(page, move));
      await page.keyboard.press('Enter');
      const menu = page.getByRole('menu', { name: 'Card' });
      await expect(menu).toBeVisible();
      if (key === 'Enter') await expectOnKit(page); // the menu's rows, open
      const row = menu.getByRole('menuitemradio', { name: to });
      for (let i = 0; i < 10 && !(await row.evaluate((el) => el === document.activeElement)); i++) {
        await page.keyboard.press('ArrowDown');
      }
      await expect(row).toBeFocused();
      // The highlighted row stands out from a row that isn't.
      const other = menu.getByRole('menuitemradio', { name: 'Completed' });
      const bg = (l: typeof row) => l.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(await bg(row)).not.toBe(await bg(other));
      await page.keyboard.press(key);
      await expect(menu).toBeHidden();
      await expect(column(to === 'Backlog' ? 'backlog' : 'needs_input')).toBeVisible();
    }
  });
  expect(requests).toEqual([]);
});
