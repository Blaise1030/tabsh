// A phone's terminal: the key bar types what the phone keyboard lacks, and a
// finger drags the scrollback by whole lines (sessions/keybar.ts, touch.ts).
import type { Locator, Page } from '@playwright/test';
import { dropSessions, expect, openApp, setOnboarded, termText, test, typeInTerminal } from './fixture.ts';

type TouchType = 'touchStart' | 'touchMove' | 'touchEnd';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

function sentFrames(page: Page): string[] {
  const sent: string[] = [];
  page.on('websocket', (ws) => {
    ws.on('framesent', (f) => sent.push(typeof f.payload === 'string' ? f.payload : f.payload.toString('latin1')));
  });
  return sent;
}

test.beforeEach(async ({ page, daemon }) => dropSessions(page, daemon));

test('the key bar types Ctrl chords and arrows into the shell', async ({ page, daemon }) => {
  const sent = sentFrames(page);
  await openApp(page, daemon, { phone: true });
  const bar = page.getByRole('toolbar', { name: 'Terminal keys' });
  await expect(bar).toBeVisible();
  await typeInTerminal(page, 'x');

  const ctrl = bar.getByRole('button', { name: 'Control', exact: true });
  await ctrl.tap();
  await expect(ctrl).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.type('c');
  await expect.poll(() => sent.join('')).toContain('\u0003');
  await expect(ctrl).toHaveAttribute('aria-pressed', 'false');

  await bar.getByRole('button', { name: 'Up' }).tap();
  await expect.poll(() => sent.join('')).toContain('\u001b[A');

  await bar.getByRole('button', { name: 'Shift Tab' }).tap();
  await expect.poll(() => sent.join('')).toContain('\u001b[Z');
  sent.length = 0;
  await bar.getByRole('button', { name: 'Control C', exact: true }).tap();
  await expect.poll(() => sent.join('')).toContain('\u0003');
  // Thumb-sized: Apple's 44pt minimum.
  expect((await bar.getByRole('button', { name: 'Escape' }).boundingBox())?.height).toBeGreaterThanOrEqual(44);

  await bar.getByRole('button', { name: 'Space' }).tap();
  await bar.getByRole('button', { name: 'Enter' }).tap();
  await expect.poll(() => sent.join('')).toContain(' \r');
  await expect(page.locator('.term.active .xterm-helper-textarea')).toBeFocused();
});

test("the bars' icon buttons are thumb-sized", async ({ page, daemon }) => {
  const sizes = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('#app > .tabbar [data-slot][data-size^="icon"], .drawer-bar [data-slot][data-size^="icon"]')]
        .filter((b) => b.offsetParent)
        .map((b) => [b.getAttribute('aria-label'), b.getBoundingClientRect().width, b.getBoundingClientRect().height] as const),
    );
  await openApp(page, daemon, { phone: true });
  const drawer = await sizes();
  expect(drawer.length).toBeGreaterThan(1);
  for (const [name, w, h] of drawer) expect([name, w >= 44 && h >= 44]).toEqual([name, true]);
  await page.locator('#drawer-close').tap();
  await expect(page.locator('#board')).toBeVisible();
  const board = await sizes();
  expect(board.length).toBeGreaterThan(1);
  for (const [name, w, h] of board) expect([name, w >= 44 && h >= 44]).toEqual([name, true]);
});

test('a phone has no tab mode: the board as columns, a list or focus', async ({ page, daemon, project }) => {
  const view = () => new URL(page.url()).searchParams.get('view');
  await setOnboarded(page, daemon, true);
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { prompt: 'Phone focus', command: 'true', cwd: project },
  });
  expect(made.status()).toBe(200);
  await openApp(page, daemon, { phone: true });
  expect(view()).toBe('board');
  await page.locator('#drawer-close').tap();
  const layout = async () => {
    const c = (await page.locator('#board').getAttribute('class')) ?? '';
    return /\bfocus\b/.test(c) ? 'focus' : /\blist\b/.test(c) ? 'list' : 'columns';
  };
  await expect(page.locator('#board')).toBeVisible();
  // It starts as a list; each tap steps to the next layout, wrapping.
  const layouts = [await layout()];
  for (let i = 0; i < 2; i++) {
    await page.locator('#board-btn').tap();
    await expect.poll(layout).not.toBe(layouts.at(-1));
    layouts.push(await layout());
  }
  expect(layouts).toEqual(['list', 'focus', 'columns']);
  await page.locator('#board-btn').tap();
  await expect.poll(layout).toBe('list');
  // Focus works as the list does: the open card shows in the drawer.
  await page.locator('#board-btn').tap();
  await expect.poll(layout).toBe('focus');
  await page.locator('#board.focus .board-card').filter({ hasText: 'Phone focus' }).tap();
  await expect(page.locator('#frame')).toContainClass('in-drawer');
  await expect(page.locator('#frame .drawer-title')).toHaveText('Phone focus');
  // A link to the terminals lands on the board, the terminal in its drawer.
  await page.goto(`${daemon.baseUrl}/app/?view=terms`);
  await expect(page.locator('#frame')).toContainClass('in-drawer');
  await expect.poll(view).toBe('board');
});

test('a long-press on a Focus row opens its card menu', async ({ page, daemon, project }) => {
  await setOnboarded(page, daemon, true);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { prompt: 'Press in focus', command: 'true', cwd: project },
  });
  const { id } = (await made.json()) as { id: string };
  await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, { headers, data: { status: 'needs_input' } });
  await openApp(page, daemon, { phone: true });
  await page.locator('#drawer-close').tap();
  await page.locator('#board-btn').tap(); // list -> focus
  await expect(page.locator('#board.focus')).toBeVisible();
  const row = page.locator('#board.focus .focus-top .board-row').filter({ hasText: 'Press in focus' });
  await expect(row).toBeVisible();
  const box = await row.boundingBox();
  const point = { clientX: (box?.x ?? 0) + 20, clientY: (box?.y ?? 0) + 20 };
  await row.dispatchEvent('pointerdown', { pointerType: 'touch', button: 0, isPrimary: true, ...point });
  await expect(page.getByRole('menu', { name: 'Card' })).toHaveCount(1, { timeout: 2_000 });
  await row.dispatchEvent('pointerup', { pointerType: 'touch', button: 0, isPrimary: true, ...point });
});

// A touch screen has no hover: a row's hovercard never opens there (#392,
// F2.6), and a tap opens the card as before.
test('tapping a row opens it, and no hovercard appears', async ({ page, daemon, project }) => {
  await setOnboarded(page, daemon, true);
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { prompt: 'Tap my row', command: 'true', cwd: project },
  });
  expect(made.status()).toBe(200);
  await openApp(page, daemon, { phone: true });
  await page.locator('#drawer-close').tap();
  const row = page.locator('#board.list .board-row').filter({ hasText: 'Tap my row' });
  await expect(row).toBeVisible();
  // A finger resting on the row, as long as a hover takes to open one.
  const box = (await row.boundingBox())!;
  const point = { clientX: box.x + 20, clientY: box.y + 20 };
  await row.dispatchEvent('pointerover', { pointerType: 'touch', isPrimary: true, ...point });
  await row.dispatchEvent('pointerenter', { pointerType: 'touch', isPrimary: true, ...point });
  await page.waitForTimeout(600);
  await expect(page.locator('.row-hovercard')).toHaveCount(0);
  await row.tap();
  await expect(page.locator('#frame .drawer-title')).toHaveText('Tap my row');
  // Past the hover delay after the tap, still none.
  await page.waitForTimeout(600);
  await expect(page.locator('.row-hovercard')).toHaveCount(0);
});

test('a long-press opens a card menu, and its trailing click does not open the card', async ({
  page,
  daemon,
  project,
}) => {
  const visibleMenu = page.getByRole('menu', { name: 'Card' });
  await setOnboarded(page, daemon, true);
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
    data: { prompt: 'Long press me', command: 'true', cwd: project },
  });
  expect(made.status()).toBe(200);
  await openApp(page, daemon, { phone: true });
  await page.locator('#drawer-close').tap();
  const menuCard = page.locator('#board .board-card').filter({ hasText: 'Long press me' });
  await expect(menuCard).toBeVisible();
  await expect(menuCard.locator('.card-move')).toHaveCount(0);

  const box = await menuCard.boundingBox();
  const point = { clientX: (box?.x ?? 0) + 20, clientY: (box?.y ?? 0) + 20 };
  await menuCard.dispatchEvent('pointerdown', { pointerType: 'touch', button: 0, isPrimary: true, ...point });
  await expect(visibleMenu).toHaveCount(1, { timeout: 2_000 });
  // The same menu as a right-click's.
  await expect(visibleMenu.getByRole('menuitemradio')).toHaveText(['Backlog', 'In progress', 'Needs input', 'Completed']);
  for (const name of ['Tags', 'Archive', 'Delete session'])
    await expect(visibleMenu.getByRole('menuitem', { name })).toBeVisible();
  await menuCard.dispatchEvent('pointerup', { pointerType: 'touch', button: 0, isPrimary: true, ...point });

  // The click a touch makes after lifting, where the finger was, neither opens
  // the card nor closes the menu.
  await menuCard.dispatchEvent('click', point);
  await expect(page.locator('#frame')).toBeHidden();
  await expect(visibleMenu).toHaveCount(1);

  // Long-pressed again with the menu open: the lift's click doesn't close the
  // menu it just opened either.
  await menuCard.dispatchEvent('pointerdown', { pointerType: 'touch', button: 0, isPrimary: true, ...point });
  await page.waitForTimeout(650);
  await menuCard.dispatchEvent('pointerup', { pointerType: 'touch', button: 0, isPrimary: true, ...point });
  await menuCard.dispatchEvent('click', point);
  await page.waitForTimeout(200);
  await expect(visibleMenu).toHaveCount(1);
  await expect(page.locator('#frame')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(visibleMenu).toHaveCount(0);

  // Moving the finger cancels the press.
  const touch = { pointerType: 'touch', button: 0, isPrimary: true };
  await menuCard.dispatchEvent('pointerdown', { ...touch, ...point });
  await menuCard.dispatchEvent('pointermove', { ...touch, ...point, clientX: point.clientX + 24 });
  await page.waitForTimeout(650);
  await expect(visibleMenu).toHaveCount(0);
  await menuCard.dispatchEvent('pointerup', { ...touch, ...point });
});

test('the key bar fades at an edge with more keys past it', async ({ page, daemon }) => {
  await openApp(page, daemon, { phone: true });
  const bar = page.getByRole('toolbar', { name: 'Terminal keys' });
  await expect(bar).toContainClass('fade-right');
  await expect(bar).not.toContainClass('fade-left');
  // The keys can still be laying out (growing the bar's scroll width) on a
  // slow machine, so scroll to the end again until it holds.
  await expect(async () => {
    await bar.evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
    await expect(bar).toContainClass('fade-left', { timeout: 1_000 });
    await expect(bar).not.toContainClass('fade-right', { timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
});

test("the key bar's paperclip uploads picked files and types their paths", async ({ page, daemon }) => {
  const sent = sentFrames(page);
  await openApp(page, daemon, { phone: true });
  const bar = page.getByRole('toolbar', { name: 'Terminal keys' });
  const chooser = page.waitForEvent('filechooser');
  await bar.getByRole('button', { name: 'Attach files' }).tap();
  await (await chooser).setFiles([
    { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') },
    { name: 'shot.png', mimeType: 'image/png', buffer: Buffer.from('png') },
  ]);
  await expect.poll(() => sent.join('')).toMatch(/\/[^ ]*-notes\.txt '?\/[^ ]*-shot\.png/);
  await expect(page.locator('.term.active .xterm-helper-textarea')).toBeFocused();
});

test("the key bar's Paste reads the clipboard where the page may", async ({ page, daemon }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  const sent = sentFrames(page);
  await openApp(page, daemon, { phone: true });
  await page.evaluate(() => navigator.clipboard.writeText('from-clipboard'));
  await page.getByRole('toolbar', { name: 'Terminal keys' }).getByRole('button', { name: 'Paste' }).tap();
  await expect.poll(() => sent.join('')).toContain('from-clipboard');
  await expect(page.getByRole('dialog', { name: 'Paste' })).toBeHidden();
});

test("without the clipboard API (plain HTTP), Paste opens a sheet the phone's own Paste works in", async ({
  page,
  daemon,
}) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => undefined }));
  const sent = sentFrames(page);
  await openApp(page, daemon, { phone: true });
  const paste = page.getByRole('toolbar', { name: 'Terminal keys' }).getByRole('button', { name: 'Paste' });
  const sheet = page.getByRole('dialog', { name: 'Paste' });
  const box = sheet.getByRole('textbox', { name: 'Paste text' });

  await paste.tap();
  await expect(box).toBeFocused();
  await box.evaluate((el) => {
    const data = new DataTransfer();
    data.setData('text/plain', 'from-paste-event');
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect.poll(() => sent.join('')).toContain('from-paste-event');
  await expect(sheet).toBeHidden();
  await expect(page.locator('.term.active .xterm-helper-textarea')).toBeFocused();

  // A keyboard's clipboard chip types the text instead: Send takes it.
  await paste.tap();
  await box.fill('from-typing');
  await sheet.getByRole('button', { name: 'Send' }).tap();
  await expect.poll(() => sent.join('')).toContain('from-typing');
  await expect(sheet).toBeHidden();
});

test('a finger drags the scrollback', async ({ page, daemon }) => {
  await openApp(page, daemon, { phone: true });
  await typeInTerminal(page, 'seq 1 400');
  await page.keyboard.press('Enter');
  await expect(page.locator('.term.active .xterm-rows')).toContainText('399'); // output, not the command line
  const toBottom = page.getByRole('button', { name: 'Scroll to bottom' });
  await expect(toBottom).toBeHidden();

  const box = await page.locator('.term.active .xterm-screen').boundingBox();
  if (!box) throw new Error('no terminal screen');
  const x = box.x + box.width / 2;
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: TouchType, y: number) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await touch('touchStart', box.y + 40);
  for (let y = box.y + 40; y <= box.y + 340; y += 20) await touch('touchMove', y);
  await touch('touchEnd', box.y + 340);

  await expect(toBottom).toBeVisible();
});

test('a pinch sets this device’s font size, and fewer columns fit', async ({ page, daemon }) => {
  await openApp(page, daemon, { phone: true });
  await expect(page.locator('.term.active .xterm-screen')).toBeVisible();
  const cols = () => page.evaluate(() => (document.querySelector('.term.active .xterm-rows > div')?.textContent ?? '').length);
  const box = await page.locator('.term.active .xterm-screen').boundingBox();
  if (!box) throw new Error('no terminal screen');
  const cx = box.x + box.width / 2;
  const cy = box.y + 200;
  const cdp = await page.context().newCDPSession(page);
  const pinch = (type: TouchType, half: number) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd'
          ? []
          : [
              { x: cx - half, y: cy, id: 0 },
              { x: cx + half, y: cy, id: 1 },
            ],
    });
  await pinch('touchStart', 40);
  for (let half = 40; half <= 80; half += 10) await pinch('touchMove', half);
  await pinch('touchEnd', 80);

  await expect.poll(() => page.evaluate(() => Number(localStorage.getItem('tabsh.fontSize.device')))).toBeGreaterThan(20);
  await page.reload();
  await expect(page.locator('.term.active .xterm-screen')).toBeVisible();
  await expect.poll(cols).toBeLessThan(30);
});

test("a card's terminal has the screen: no tab bar, no Expand", async ({ page, daemon }) => {
  const tabbar = page.locator('#app > .tabbar');
  await openApp(page, daemon, { phone: true });
  await expect(page.locator('#frame')).toContainClass('in-drawer');
  await expect(tabbar).toBeHidden();
  await expect(page.locator('#drawer-expand')).toBeHidden();
  await expect(page.locator('.term.active .xterm-screen')).toBeVisible();

  await page.locator('#drawer-close').tap();
  await expect(page.locator('#board')).toBeVisible();
  await expect(tabbar).toBeVisible();
});

// The panel on a phone (F7.1 to F7.3 of
// docs/superpowers/specs/2026-12-06-agent-panel-tabs-design.md): the agent
// fills the drawer; a panel tab replaces it, never beside it; a control returns.
const agentTerm = (page: Page) => page.locator('#terms .term.active');
const panelTerm = (page: Page) => page.locator('#panel .term.active');
const panelMenuButton = (page: Page) => page.getByRole('button', { name: 'Panel', exact: true }).locator('visible=true');

// Whether the key bar ends where the terminal ends: under it, not over or beside it.
async function barUnder(page: Page, terminal: Locator): Promise<void> {
  const bar = page.getByRole('toolbar', { name: 'Terminal keys' });
  const [b, t] = await Promise.all([bar.boundingBox(), terminal.boundingBox()]);
  expect(b && t && b.y >= t.y + t.height - 1).toBe(true);
}

async function addTerminal(page: Page): Promise<void> {
  await panelMenuButton(page).tap();
  await page.getByRole('menuitem', { name: 'Terminal', exact: true }).tap();
}

test('a panel tab replaces the agent on a phone, and Back returns to it', async ({ page, daemon }) => {
  await openApp(page, daemon, { phone: true });
  // F7.1: the panel is closed, so the agent fills the drawer.
  await expect(agentTerm(page)).toBeVisible();
  await expect(page.locator('#panel')).toBeHidden();
  const back = page.getByRole('button', { name: 'Back to agent' });
  await expect(back).toBeHidden();

  // F7.2: opening a tab puts the panel on screen in the agent's place. Terminal is
  // the only kind of panel tab so far; each later kind's slice adds its own case.
  await addTerminal(page);
  await expect(panelTerm(page)).toBeVisible();
  await expect(agentTerm(page)).toBeHidden();
  await expect(page.locator('#main')).toBeHidden();
  await expect(back).toBeVisible();
  await expect(page.locator('#panel').getByRole('tab', { name: 'Terminal 1', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );

  // The control returns to the agent; the panel steps aside, its tab kept.
  await back.tap();
  await expect(agentTerm(page)).toBeVisible();
  await expect(page.locator('#panel')).toBeHidden();
  await expect(back).toBeHidden();

  // A tab that is already open comes back from the Panel menu, again in the agent's place.
  await panelMenuButton(page).tap();
  await page.getByRole('menuitem', { name: 'Terminal 1', exact: true }).tap();
  await expect(panelTerm(page)).toBeVisible();
  await expect(agentTerm(page)).toBeHidden();
  // Wherever the menu leaves the focus, the key bar is under the terminal on screen.
  await expect(page.locator('#panel').getByRole('toolbar', { name: 'Terminal keys' })).toBeVisible();
  await expect(page.locator('#main').getByRole('toolbar', { name: 'Terminal keys' })).toBeHidden();
});

test('closing the last panel tab gives the screen back to the agent', async ({ page, daemon }) => {
  await openApp(page, daemon, { phone: true });
  await addTerminal(page);
  await expect(panelTerm(page)).toBeVisible();
  await expect(agentTerm(page)).toBeHidden();
  await page.locator('#panel').getByRole('button', { name: 'Close Terminal 1' }).tap();
  await expect(page.locator('#panel')).toBeHidden();
  await expect(agentTerm(page)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to agent' })).toBeHidden();
});

test('a File tab has the screen on a phone, and Back returns to the agent', async ({ page, daemon, project }) => {
  const row = (name: string) => page.locator('#explorer').getByRole('treeitem', { name, exact: true });
  await openApp(page, daemon, { phone: true });
  await expect(agentTerm(page)).toBeVisible();
  await typeInTerminal(page, `cd '${project}'`);
  await page.keyboard.press('Enter');
  await expect(page.locator('#panel')).toBeHidden();

  // Opening a file from the explorer puts its tab on screen in the agent's place.
  await panelMenuButton(page).tap();
  await page.getByRole('menuitem', { name: 'Explorer', exact: true }).tap();
  await expect(page.locator('#explorer')).toBeVisible();
  await expect(agentTerm(page)).toBeHidden();
  await row('README.md').tap();
  const back = page.getByRole('button', { name: 'Back to agent' });
  await expect(page.locator('#panel .pane-view:not([hidden])')).toBeVisible();
  await expect(agentTerm(page)).toBeHidden();
  await expect(back).toBeVisible();
  await expect(page.locator('#panel').getByRole('tab', { name: 'README.md' })).toHaveAttribute('aria-selected', 'true');

  // Back gives the agent the screen; the tab is kept, and the Panel menu lists it.
  await back.tap();
  await expect(agentTerm(page)).toBeVisible();
  await expect(page.locator('#panel')).toBeHidden();
  await panelMenuButton(page).tap();
  await page.getByRole('menuitem', { name: 'README.md', exact: true }).tap();
  await expect(page.locator('#panel .pane-view:not([hidden])')).toBeVisible();
  await expect(agentTerm(page)).toBeHidden();

  // Closing a tab leaves the panel on the screen with the other (the Explorer); closing the
  // last one gives the screen back to the agent.
  await page.locator('#panel').getByRole('button', { name: 'Close README.md' }).tap();
  await expect(page.locator('#explorer')).toBeVisible();
  await expect(agentTerm(page)).toBeHidden();
  await page.locator('#panel').getByRole('button', { name: 'Close Explorer' }).tap();
  await expect(page.locator('#panel')).toBeHidden();
  await expect(agentTerm(page)).toBeVisible();
});

test('the key bar sits under the terminal that has focus, and types into it', async ({ page, daemon }) => {
  await openApp(page, daemon, { phone: true });
  const bar = page.getByRole('toolbar', { name: 'Terminal keys' });
  const text = (where: 'agent' | 'panel') => termText(page, where);

  // The agent has focus: the bar is under it, and Enter runs what was typed there.
  await typeInTerminal(page, 'echo $((20+22))');
  await expect(page.locator('#main').getByRole('toolbar', { name: 'Terminal keys' })).toBeVisible();
  await barUnder(page, agentTerm(page));
  await bar.getByRole('button', { name: 'Enter' }).tap();
  await expect.poll(() => text('agent')).toMatch(/^42$/m);

  // A side terminal has focus: the bar moves under it, and types into it alone.
  await addTerminal(page);
  await expect(panelTerm(page)).toBeVisible();
  await expect(page.locator('#panel').getByRole('toolbar', { name: 'Terminal keys' })).toBeVisible();
  await expect(page.locator('#main').getByRole('toolbar', { name: 'Terminal keys' })).toBeHidden();
  await expect(bar).toHaveCount(1);
  await expect(panelTerm(page).locator('.xterm-helper-textarea')).toBeFocused();
  await barUnder(page, panelTerm(page));
  // A shell that is still starting drops what is typed: clear the line and retype until it echoes.
  await expect(async () => {
    await page.keyboard.press('Control+U');
    await page.keyboard.type('echo $((30+3))');
    expect(await text('panel')).toContain('echo $((30+3))');
  }).toPass({ timeout: 10_000 });
  await bar.getByRole('button', { name: 'Enter' }).tap();
  await expect.poll(() => text('panel')).toMatch(/^33$/m);
  // The agent's 42 stayed in the agent.
  expect(await text('panel')).not.toMatch(/^42$/m);
  // The phone keyboard's Done blurs the terminal: the bar still types into the
  // one on screen, not into the agent behind it.
  await page.keyboard.type('echo $((60+7))');
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await bar.getByRole('button', { name: 'Enter' }).tap();
  await expect.poll(() => text('panel')).toMatch(/^67$/m);

  // Back at the agent, the bar is under it again and its Enter reaches the agent.
  await page.getByRole('button', { name: 'Back to agent' }).tap();
  await expect(page.locator('#main').getByRole('toolbar', { name: 'Terminal keys' })).toBeVisible();
  await expect(agentTerm(page).locator('.xterm-helper-textarea')).toBeFocused();
  // The agent's shell was off the screen, so its socket attaches again: what is
  // typed before that is dropped, so each try clears the line and types anew.
  await expect(async () => {
    await page.keyboard.press('Control+U');
    await page.keyboard.type('echo $((50+5))');
    expect(await text('agent')).toContain('echo $((50+5))');
  }).toPass({ timeout: 10_000 });
  await bar.getByRole('button', { name: 'Enter' }).tap();
  await expect.poll(() => text('agent')).toMatch(/^55$/m);
  expect(await text('agent')).not.toMatch(/^33$/m);
  // And the 55 did not reach the panel's shell.
  await panelMenuButton(page).tap();
  await page.getByRole('menuitem', { name: 'Terminal 1', exact: true }).tap();
  await expect(panelTerm(page)).toBeVisible();
  expect(await text('panel')).not.toMatch(/^55$/m);
});
