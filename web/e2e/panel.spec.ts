// The panel beside the agent: terminals open as panel tabs on the right while
// the agent stays on the left. One test per criterion group (F1.x, F2.x, F3.x
// of docs/superpowers/specs/2026-12-06-agent-panel-tabs-design.md), as the
// slice's flow runs: open a card, pick Panel, Terminal, work, close.
import type { Locator, Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import {
  dropSessions,
  expect as baseExpect,
  openApp,
  setOnboarded,
  TEST_PROVIDERS,
  termScroll,
  termText,
  test,
} from './fixture.ts';

// Shells start, and the daemon spawns them, a little slower than the default
// five seconds allows on a busy machine.
const expect = baseExpect.configure({ timeout: 10_000 });

const panel = (page: Page) => page.locator('#panel');
const panelTab = (page: Page, name: string) => panel(page).getByRole('tab', { name, exact: true });
const panelMenuButton = (page: Page) => page.getByRole('button', { name: 'Panel', exact: true }).locator('visible=true');
const agent = (page: Page) => page.locator('#terms .term.active');
const headers = (daemon: Daemon) => ({ Authorization: `Bearer ${daemon.token}` });

type Row = { id: string; parent: string | null; name: string };
async function sessions(page: Page, daemon: Daemon): Promise<Row[]> {
  const res = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers: headers(daemon) });
  return (await res.json()) as Row[];
}

// A card whose shell starts in `cwd`, made on the daemon before the page loads.
async function cardIn(page: Page, daemon: Daemon, cwd: string): Promise<string> {
  const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, { headers: headers(daemon), data: { cwd } });
  expect(res.status()).toBe(200);
  return ((await res.json()) as Row).id;
}

// A side terminal made without this page: another browser's.
async function sideFor(page: Page, daemon: Daemon, card: string): Promise<string> {
  const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: headers(daemon),
    data: { parent: card },
  });
  expect(res.status()).toBe(200);
  return ((await res.json()) as Row).id;
}

// Panel, then Terminal: the Panel button is the one on show (the tab bar's in
// the terminal view, the drawer bar's beside the board).
// It returns once the new tab is there and selected.
async function addTerminal(page: Page, { seen = true } = {}): Promise<void> {
  const tabs = panel(page).getByRole('tab');
  const before = (await panel(page).isVisible()) ? await tabs.count() : 0;
  await panelMenuButton(page).click();
  await page.getByRole('menuitem', { name: 'Terminal', exact: true }).click();
  if (!seen) return;
  await expect(tabs).toHaveCount(before + 1);
  await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
}

async function ready(page: Page, where: 'agent' | 'panel'): Promise<void> {
  await expect.poll(async () => (await termText(page, where)).trim(), { timeout: 10_000 }).not.toBe('');
}

// Types a command into the terminal that has the keyboard and runs it. A shell
// that is still starting drops what is typed, so each try clears the line first
// and the command goes only once its echo is on screen.
async function run(page: Page, where: 'agent' | 'panel', command: string): Promise<void> {
  const seen = (text: string) => text.replace(/\s+/g, '');
  await expect(async () => {
    await page.keyboard.press('Control+U');
    await page.keyboard.type(command);
    expect(seen(await termText(page, where))).toContain(seen(command));
  }).toPass({ timeout: 10_000 });
  await page.keyboard.press('Enter');
}

const width = async (el: Locator) => (await el.boundingBox())?.width ?? 0;

// Whether `pseudo` of an element draws something: the dot a tab or the Panel
// button wears, not just the class that asks for it.
const draws = (el: Locator, pseudo: '::before' | '::after') =>
  el.evaluate((node, p) => !['none', 'normal'].includes(getComputedStyle(node, p).content), pseudo);

// No session bar, and no Agent tab: the agent has nothing over it.
async function expectNoSessionBar(page: Page): Promise<void> {
  await expect(page.locator('#session-bar')).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Agent', exact: true })).toHaveCount(0);
}

test.beforeEach(async ({ page, daemon }) => {
  await dropSessions(page, daemon);
  await setOnboarded(page, daemon, true);
});
test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

// F1.1, F1.3: a card with no panel tabs is the agent alone, with no session bar.
test('a card with no panel tabs shows the agent alone, with no session bar', async ({ page, daemon, project }) => {
  await cardIn(page, daemon, project);
  await openApp(page, daemon);
  await expect(agent(page)).toBeVisible();
  await expect(panel(page)).toBeHidden();
  await expectNoSessionBar(page);
  // The agent fills the workspace.
  const filled = (await width(agent(page))) / (await width(page.locator('#workspace')));
  expect(filled).toBeGreaterThan(0.95);
});

// F2.1, F3.1: Panel, then Terminal opens the panel with Terminal 1 selected,
// in the agent's folder, with the keyboard in it; a second is Terminal 2.
test('Panel, then Terminal opens Terminal N beside the agent, in its folder, with focus', async ({
  page,
  daemon,
  project,
}) => {
  await cardIn(page, daemon, project);
  await openApp(page, daemon);
  await expect(panel(page)).toBeHidden();

  await addTerminal(page);
  await expect(panel(page)).toBeVisible();
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'true');
  // The agent is still there, on the left of the panel, with no session bar over it.
  await expectNoSessionBar(page);
  await expect(agent(page)).toBeVisible();
  const [a, p] = [await agent(page).boundingBox(), await panel(page).boundingBox()];
  expect(a!.x + a!.width).toBeLessThanOrEqual(p!.x + 1);
  expect(p!.width / (await width(page.locator('#workspace')))).toBeCloseTo(0.45, 1);

  // Keyboard focus is in the new terminal: typing needs no click first.
  await ready(page, 'panel');
  await expect(page.locator('#panel .term.active .xterm-helper-textarea')).toBeFocused();
  await run(page, 'panel', 'pwd');
  await expect.poll(async () => (await termText(page, 'panel')).replace(/\s+/g, '')).toContain(project);

  await addTerminal(page);
  await expect(panelTab(page, 'Terminal 2')).toHaveAttribute('aria-selected', 'true');
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'false');
  // The panel's terminals are the card's side terminals on the daemon.
  expect((await sessions(page, daemon)).filter((s) => s.parent).map((s) => s.name).sort()).toEqual([
    'Terminal 1',
    'Terminal 2',
  ]);
  // The URL names the selection, as `term=` always has.
  expect(new URL(page.url()).searchParams.get('panel')).toBe('term');
  expect(new URL(page.url()).searchParams.get('term')).not.toBeNull();

  // Picking the tab that is already selected gives its terminal the keyboard.
  await page.locator('#terms .term.active').click();
  await panelTab(page, 'Terminal 2').click();
  await expect(page.locator('#panel .term.active .xterm-helper-textarea')).toBeFocused();
});

// F1.2: the agent keeps its content and its scroll while panel tabs open and
// switch: the same terminal, not one rebuilt from the daemon's replay.
test('the agent keeps its content and scroll when panel tabs open and switch', async ({ page, daemon, project }) => {
  await cardIn(page, daemon, project);
  await openApp(page, daemon);
  await ready(page, 'agent');
  await page.locator('#terms .term.active').click();
  await run(page, 'agent', 'echo agent-marker; seq 1 300');
  await expect.poll(() => termText(page, 'agent')).toContain('300');
  // Scrolled up into the history; this terminal is the one to find again.
  await page.locator('#terms .term.active').hover();
  await page.mouse.wheel(0, -1500);
  await expect
    .poll(async () => {
      const { viewportY, baseY } = await termScroll(page);
      return viewportY < baseY;
    })
    .toBe(true);
  const before = await termScroll(page);
  await page.evaluate(() => {
    const live = window.__terms?.find((t) => t.el.classList.contains('active') && !t.el.closest('#panel'));
    (window as unknown as { __kept?: HTMLElement }).__kept = live?.el;
  });

  await addTerminal(page);
  await ready(page, 'panel');
  await addTerminal(page);
  await panelTab(page, 'Terminal 1').click();
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'true');
  await panelTab(page, 'Terminal 2').click();
  await expect(agent(page)).toBeVisible();
  expect(await termScroll(page)).toEqual(before);
  expect(
    await page.evaluate(() => {
      const kept = (window as unknown as { __kept?: HTMLElement }).__kept;
      return !!kept?.isConnected && kept.classList.contains('active');
    }),
  ).toBe(true);
});

// F2.1 and F1.2 in the drawer, with a UI card: a chat draft survives opening
// and switching panel tabs.
test('a chat draft survives opening and switching panel tabs', async ({ page, daemon, project }) => {
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: headers(daemon) })).json();
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers: headers(daemon),
    data: {
      ...now,
      providers: [
        ...TEST_PROVIDERS,
        { name: 'Fake ACP', command: 'true', resume: '', acp: 'npx --yes @agentclientprotocol/claude-agent-acp' },
      ],
    },
  });
  expect(put.status()).toBe(204);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await page.locator('#board .board-col[data-status="in_progress"] header [aria-label^="New card"]').click();
  const dialog = page.locator('#new-card');
  await dialog.locator('button[aria-label="Folder"]').click();
  await dialog.locator('input[name="cwd"]').fill(project);
  await dialog.locator('textarea[name="prompt"]').fill('Draft card');
  await dialog.locator('button[aria-label="Agent"]').click();
  await dialog.getByRole('menuitemradio', { name: 'Fake ACP', exact: true }).click();
  await dialog.locator('button[aria-label="Agent"]').click();
  await dialog.getByRole('switch', { name: 'UI mode' }).check();
  await dialog.locator('button[type="submit"]').click();
  await page.locator('#board .board-card').filter({ hasText: 'Draft card' }).click();

  const composer = page.getByRole('region', { name: 'Chat' }).getByRole('textbox', { name: 'Message' });
  await expect(composer).toBeEnabled();
  await expect(panel(page)).toBeHidden();
  const chatHost = page.locator('.chat-host:not([hidden])');
  const drawerFilled = async () => (await width(chatHost)) / (await width(page.locator('#workspace')));
  expect(await drawerFilled()).toBeGreaterThan(0.95);
  await composer.fill('half a thought');

  // The drawer bar's Panel button opens a terminal beside the chat.
  await addTerminal(page);
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel .term.active')).toBeVisible();
  await addTerminal(page);
  await panelTab(page, 'Terminal 1').click();
  await expect(composer).toBeVisible();
  await expect(composer).toHaveValue('half a thought');
  expect(await drawerFilled()).toBeLessThan(0.7);

  // The x on each tab: the last one hides the panel and the chat fills the drawer again.
  await panel(page).getByRole('button', { name: 'Close Terminal 2' }).click();
  await panel(page).getByRole('button', { name: 'Close Terminal 1' }).click();
  await expect(panel(page)).toBeHidden();
  expect(await drawerFilled()).toBeGreaterThan(0.95);
  await expect(composer).toHaveValue('half a thought');
});

// F2.2, F3.2: × closes a tab and kills its shell; so does the shell exiting;
// closing the last hides the panel and the agent fills the drawer again.
test('× and exit close terminal tabs, and the last one hides the panel', async ({ page, daemon, project }) => {
  await cardIn(page, daemon, project);
  await openApp(page, daemon);
  await addTerminal(page);
  await addTerminal(page);
  await expect(panel(page).getByRole('tab')).toHaveCount(2);

  // The shell exits: its tab goes, the other stays.
  await ready(page, 'panel');
  await run(page, 'panel', 'exit');
  await expect(panel(page).getByRole('tab')).toHaveCount(1);
  await expect(panelTab(page, 'Terminal 1')).toBeVisible();
  await expect(agent(page)).toBeVisible();

  // ×: no confirmation; the shell is gone from the daemon.
  await panel(page).getByRole('button', { name: 'Close Terminal 1' }).click();
  await expect(panel(page)).toBeHidden();
  await expect.poll(async () => (await sessions(page, daemon)).filter((s) => s.parent).length).toBe(0);
  expect((await sessions(page, daemon)).length).toBe(1);
  const filled = (await width(agent(page))) / (await width(page.locator('#workspace')));
  expect(filled).toBeGreaterThan(0.95);
});

// The arrows walk the tab strip without taking the keyboard into a terminal;
// Enter picks the tab, and then the terminal has it.
test('arrow keys move along the panel tabs and Enter picks one', async ({ page, daemon, project }) => {
  await cardIn(page, daemon, project);
  await openApp(page, daemon);
  await addTerminal(page);
  await addTerminal(page);
  await panelTab(page, 'Terminal 2').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(panelTab(page, 'Terminal 1')).toBeFocused();
  await expect(panelTab(page, 'Terminal 2')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#panel .term.active .xterm-helper-textarea')).toBeFocused();
});

// F3.1: the name is the lowest unused N.
test('a new terminal takes the lowest unused number', async ({ page, daemon, project }) => {
  await cardIn(page, daemon, project);
  await openApp(page, daemon);
  await addTerminal(page);
  await addTerminal(page);
  await panel(page).getByRole('button', { name: 'Close Terminal 1' }).click();
  await expect(panelTab(page, 'Terminal 1')).toHaveCount(0);
  await addTerminal(page);
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'true');
  await expect(panelTab(page, 'Terminal 2')).toBeVisible();
});

// F3.3: a card's side terminals go with the card.
test('deleting a card takes its side terminals with it', async ({ page, daemon, project }) => {
  await cardIn(page, daemon, project);
  await openApp(page, daemon);
  await addTerminal(page);
  await addTerminal(page);
  await expect.poll(async () => (await sessions(page, daemon)).length).toBe(3);

  const first = page.locator('#tabs .tab:not(.mirror)').first();
  await first.hover();
  await first.getByRole('button', { name: 'Close terminal' }).click();
  await expect.poll(async () => (await sessions(page, daemon)).length).toBe(0);
});

// F3.5: a side terminal made in another browser is a tab here too, on load and
// while the page is open.
test('a side terminal made elsewhere shows as a panel tab', async ({ page, daemon, project }) => {
  const card = await cardIn(page, daemon, project);
  await sideFor(page, daemon, card);
  await openApp(page, daemon);
  await expect(panel(page)).toBeVisible();
  await expect(panelTab(page, 'Terminal 1')).toBeVisible();
  await expectNoSessionBar(page);

  await sideFor(page, daemon, card);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(panelTab(page, 'Terminal 2')).toBeVisible();
});

// `term=<id>` keeps selecting a side terminal, as `panel=term` does.
test('a term link selects that side terminal in the panel', async ({ page, daemon, project }) => {
  const card = await cardIn(page, daemon, project);
  await sideFor(page, daemon, card);
  const second = await sideFor(page, daemon, card);
  await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${card}&term=${second}#token=${daemon.token}`);
  await expect(panelTab(page, 'Terminal 2')).toHaveAttribute('aria-selected', 'true');
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'false');
  // An unknown id gives way to the first tab.
  await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${card}&term=nope#token=${daemon.token}`);
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'true');
});

// F3.4: a terminal that is not selected shows what it printed; the selected
// one, with the window focused, does not.
test('a background terminal marks its tab and the card; the selected one does not', async ({
  page,
  daemon,
  project,
}) => {
  await cardIn(page, daemon, project);
  await openApp(page, daemon);
  await addTerminal(page);
  await ready(page, 'panel');
  await addTerminal(page);
  await ready(page, 'panel');

  // Terminal 1 prints, then rings, while Terminal 2 is the one on screen.
  await panelTab(page, 'Terminal 1').click();
  await ready(page, 'panel');
  await run(page, 'panel', 'sleep 1; echo later');
  await panelTab(page, 'Terminal 2').click();
  await expect(panelTab(page, 'Terminal 1')).toContainClass('unread');
  expect(await draws(panelTab(page, 'Terminal 1'), '::before')).toBe(true);
  // Looking at it clears the mark.
  await panelTab(page, 'Terminal 1').click();
  await expect(panelTab(page, 'Terminal 1')).not.toContainClass('unread');
  await run(page, 'panel', "sleep 1; printf '\\a'");
  await panelTab(page, 'Terminal 2').click();
  await expect(panelTab(page, 'Terminal 1')).toContainClass('bell');
  // A bell rings the card as before.
  await expect(page.locator('#tabs .tab:not(.mirror)').first()).toContainClass('bell');

  // Terminal 2 is selected and the window is focused: its own output and bell
  // mark nothing. The marks above came after the same delay, so they would be
  // here by now if they were coming.
  await panelTab(page, 'Terminal 2').click();
  await run(page, 'panel', "echo looked-at; sleep 1; printf '\\a'");
  await expect.poll(() => termText(page, 'panel')).toContain('looked-at');
  await page.waitForTimeout(2_000);
  await expect(panelTab(page, 'Terminal 2')).not.toContainClass('unread');
  await expect(panelTab(page, 'Terminal 2')).not.toContainClass('bell');
  expect(await draws(panelTab(page, 'Terminal 2'), '::before')).toBe(false);
});

// F3.4, panel closed: the Panel button wears the mark. Under 800px the panel is
// hidden (until phones get their own layout), so a terminal there is out of sight.
test('with the panel out of sight, the Panel button wears a background terminal mark', async ({
  page,
  daemon,
  project,
}) => {
  const card = await cardIn(page, daemon, project);
  await sideFor(page, daemon, card);
  await page.setViewportSize({ width: 700, height: 800 });
  await openApp(page, daemon);
  await expect(panel(page)).toBeHidden();
  await expect(panelMenuButton(page)).not.toContainClass('bell');
  // Under 800px nothing can be seen in the panel, so the menu starts no shell.
  await addTerminal(page, { seen: false });
  await page.waitForTimeout(500);
  expect((await sessions(page, daemon)).filter((s) => s.parent)).toHaveLength(1);
  const side = (await sessions(page, daemon)).find((s) => s.parent)!;
  // The terminal in the hidden panel prints, then rings: only the daemon sees
  // it, through a socket of its own.
  const type = (text: string) =>
    page.evaluate(
      async ([base, id, token, input]) => {
        const socket = new WebSocket(`${base.replace(/^http/, 'ws')}/ws?id=${id}&token=${token}`);
        socket.binaryType = 'arraybuffer';
        await new Promise((r) => socket.addEventListener('message', r, { once: true }));
        socket.send(new TextEncoder().encode(input));
      },
      [daemon.baseUrl, side.id, daemon.token, text],
    );
  await type('echo out-of-sight\n');
  await expect(panelMenuButton(page)).toContainClass('unread');
  expect(await draws(panelMenuButton(page), '::after')).toBe(true);
  await type("printf '\\a'\n");
  await expect(panelMenuButton(page)).toContainClass('bell');
  // At 800px and wider the panel is there, and the button wears nothing.
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(panel(page)).toBeVisible();
  await expect(panelMenuButton(page)).not.toContainClass('bell');
});
