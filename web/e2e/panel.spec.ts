// The panel beside the agent: terminals open as panel tabs on the right while
// the agent stays on the left. One test per criterion group (F1.x, F2.x, F3.x
// of docs/superpowers/specs/2026-12-06-agent-panel-tabs-design.md), as the
// slice's flow runs: open a card, pick Panel, Terminal, work, close.
import type { Locator, Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Daemon } from './daemon.ts';
import {
  dropSessions,
  expect as baseExpect,
  openApp,
  openInPanel,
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
  await openInPanel(page, 'Terminal');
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
  // The daemon is the worker's: a width an earlier test saved is not this test's.
  await savePanelWidth(page, daemon, 0.45);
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

// The Panel button hides the panel, and hidden it stays: a switch of card (whose
// reconciled tab is a correction, not a pick) and a reload don't bring it back.
test('the Panel button hides the panel, and it stays hidden across a switch of card and a reload', async ({
  page,
  daemon,
  project,
}) => {
  const a = await cardIn(page, daemon, project);
  await sideFor(page, daemon, a);
  const b = await cardIn(page, daemon, project);
  await sideFor(page, daemon, b);
  await openApp(page, daemon);
  const tab = (id: string) => page.locator(`#tabs .tab[data-id="${id}"]`);
  await tab(a).click();
  await expect(panel(page)).toBeVisible();
  await expect(page.locator('#panel .term.active')).toBeVisible();

  await panelMenuButton(page).click();
  await expect(panel(page)).toBeHidden();
  await expect(panelMenuButton(page)).toHaveAttribute('aria-pressed', 'false');
  await tab(b).click();
  await expect(panel(page)).toBeHidden();
  await tab(a).click();
  await expect(panel(page)).toBeHidden();
  await page.reload();
  await expect(page.locator('#tabs .tab').first()).toBeVisible();
  await expect(panel(page)).toBeHidden();

  // Shown again, its terminal is there.
  await panelMenuButton(page).click();
  await expect(page.locator('#panel .term.active')).toBeVisible();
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

// F3.4, panel closed: the Panel button wears the mark. Under 800px the agent has
// the screen until a panel tab is opened, so a terminal there is out of sight.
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

async function savePanelWidth(page: Page, daemon: Daemon, panelWidth: number): Promise<void> {
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: headers(daemon) })).json();
  const res = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers: headers(daemon),
    data: { ...now, panelWidth },
  });
  expect(res.status()).toBe(204);
}

const settingsOf = async (page: Page, daemon: Daemon) =>
  (await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: headers(daemon) })).json()) as {
    panelWidth?: number;
  };

// The share of the workspace the panel takes.
const panelShare = async (page: Page) => (await width(panel(page))) / (await width(page.locator('#workspace')));

// Drags the panel's divider to `x`, in steps, as a hand would.
async function dragDividerTo(page: Page, x: number): Promise<void> {
  const box = (await page.locator('#panel-divider').boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(x, y, { steps: 8 });
  await page.mouse.up();
}

// F2.5: dragging the divider sets the panel's width, kept in settings as a
// share of the workspace (0.2 to 0.8) and applied on reload.
test('dragging the panel divider sets its width, kept across a reload and clamped to 0.2 to 0.8', async ({
  page,
  daemon,
  project,
}) => {
  await page.setViewportSize({ width: 1400, height: 800 });
  const card = await cardIn(page, daemon, project);
  await sideFor(page, daemon, card);
  await openApp(page, daemon);
  await expect(panel(page)).toBeVisible();
  expect(await panelShare(page)).toBeCloseTo(0.45, 1);

  const ws = (await page.locator('#workspace').boundingBox())!;
  await dragDividerTo(page, ws.x + ws.width * 0.7);
  await expect.poll(() => panelShare(page)).toBeCloseTo(0.3, 1);
  await expect.poll(async () => (await settingsOf(page, daemon)).panelWidth).toBeCloseTo(0.3, 1);

  await page.reload();
  await expect(panel(page)).toBeVisible();
  expect(await panelShare(page)).toBeCloseTo(0.3, 1);

  // Far left: the share stops at 0.8. Far right: at 0.2.
  await dragDividerTo(page, ws.x + 5);
  await expect.poll(async () => (await settingsOf(page, daemon)).panelWidth).toBe(0.8);
  await dragDividerTo(page, ws.x + ws.width - 5);
  await expect.poll(async () => (await settingsOf(page, daemon)).panelWidth).toBe(0.2);
  await expect.poll(() => panelShare(page)).toBeCloseTo(0.2, 1);
});

// F2.5: the agent never gets narrower than 20rem; the panel gives way first.
test('the agent keeps 20rem, and the panel gives way', async ({ page, daemon, project }) => {
  const card = await cardIn(page, daemon, project);
  await sideFor(page, daemon, card);
  await page.setViewportSize({ width: 900, height: 800 });
  await openApp(page, daemon);
  await savePanelWidth(page, daemon, 0.8);
  await page.reload();
  await expect(panel(page)).toBeVisible();
  const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  // 0.8 of the workspace would leave the agent about 180px; it keeps 20rem and the panel is the rest.
  await expect.poll(async () => await width(agent(page))).toBeGreaterThanOrEqual(20 * rem - 1);
  const [a, p, w] = [
    await agent(page).boundingBox(),
    await panel(page).boundingBox(),
    await page.locator('#workspace').boundingBox(),
  ];
  // The panel took more than its default share, then gave way at the agent's 20rem.
  expect(p!.width).toBeGreaterThan(0.45 * w!.width);
  expect(p!.width).toBeLessThan(0.8 * w!.width - 1);
  expect(a!.x + a!.width).toBeLessThanOrEqual(p!.x + 1);
  expect(p!.x + p!.width).toBeLessThanOrEqual(w!.x + w!.width + 1);
});

// F2.6: many tabs scroll the strip sideways; it is a tablist the arrows walk.
test('many panel tabs scroll the strip, and the arrow keys move along it', async ({ page, daemon, project }) => {
  const card = await cardIn(page, daemon, project);
  for (let i = 0; i < 12; i++) await sideFor(page, daemon, card);
  await openApp(page, daemon);
  const list = panel(page).getByRole('tablist', { name: 'Panel tabs' });
  await expect(list).toBeVisible();
  await expect(panel(page).getByRole('tab')).toHaveCount(12);
  // The strip is wider than its box and scrolls; the panel itself does not widen.
  const scrolls = () => list.evaluate((el) => ({ scroll: el.scrollWidth, box: el.clientWidth, left: el.scrollLeft }));
  const before = await scrolls();
  expect(before.scroll).toBeGreaterThan(before.box);
  expect(await list.evaluate((el) => getComputedStyle(el).overflowX)).toMatch(/auto|scroll/);
  expect(await width(panel(page))).toBeLessThan(0.5 * (await width(page.locator('#workspace'))));
  // Every tab keeps its own width: they are not squeezed to fit.
  expect(await width(panelTab(page, 'Terminal 12'))).toBeGreaterThan(40);

  // The arrows move focus tab to tab, and the strip follows to show the focused one.
  await panelTab(page, 'Terminal 1').focus();
  await page.keyboard.press('End');
  await expect(panelTab(page, 'Terminal 12')).toBeFocused();
  await expect.poll(async () => (await scrolls()).left).toBeGreaterThan(0);
  const last = (await panelTab(page, 'Terminal 12').boundingBox())!;
  const strip = (await list.boundingBox())!;
  expect(last.x + last.width).toBeLessThanOrEqual(strip.x + strip.width + 1);
  await page.keyboard.press('ArrowLeft');
  await expect(panelTab(page, 'Terminal 11')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  // Past the last tab, the arrow wraps to the first.
  await expect(panelTab(page, 'Terminal 1')).toBeFocused();
  await expect.poll(async () => (await scrolls()).left).toBe(0);

  // A tab picked out of sight, or walked back to, is brought into view.
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(panelTab(page, 'Terminal 12')).toHaveAttribute('aria-selected', 'true');
  await expect.poll(async () => (await scrolls()).left).toBeGreaterThan(0);
  await page.goBack();
  await expect(panelTab(page, 'Terminal 1')).toHaveAttribute('aria-selected', 'true');
  await expect.poll(async () => (await scrolls()).left).toBe(0);
});

const entries = (page: Page) => page.evaluate(() => navigation.entries().length);
const selected = (page: Page) => panel(page).getByRole('tab', { selected: true });

// F8.2: Back and Forward walk the selected panel tab; closing a tab is not a step.
test('Back and Forward walk the selected panel tab, and closing a tab adds no step', async ({
  page,
  daemon,
  project,
}) => {
  const card = await cardIn(page, daemon, project);
  for (let i = 0; i < 4; i++) await sideFor(page, daemon, card);
  await openApp(page, daemon);
  await expect(selected(page)).toHaveText('Terminal 1');

  await panelTab(page, 'Terminal 2').click();
  await expect(selected(page)).toHaveText('Terminal 2');
  await panelTab(page, 'Terminal 3').click();
  await expect(selected(page)).toHaveText('Terminal 3');
  await panelTab(page, 'Terminal 4').click();
  await expect(selected(page)).toHaveText('Terminal 4');

  await page.goBack();
  await expect(selected(page)).toHaveText('Terminal 3');
  await page.goBack();
  await expect(selected(page)).toHaveText('Terminal 2');
  await page.goForward();
  await expect(selected(page)).toHaveText('Terminal 3');
  await page.goForward();
  await expect(selected(page)).toHaveText('Terminal 4');

  // Closing the selected tab moves the selection without a step of its own.
  const before = await entries(page);
  await panel(page).getByRole('button', { name: 'Close Terminal 4' }).click();
  await expect(panelTab(page, 'Terminal 4')).toHaveCount(0);
  await expect(selected(page)).toHaveText('Terminal 1');
  expect(await entries(page)).toBe(before);
  // Back goes to the tab selected before the closed one, not through it.
  await page.goBack();
  await expect(selected(page)).toHaveText('Terminal 3');
  // Closing a tab that is not selected is no step either.
  const mid = await entries(page);
  await panel(page).getByRole('button', { name: 'Close Terminal 1' }).click();
  await expect(panelTab(page, 'Terminal 1')).toHaveCount(0);
  expect(await entries(page)).toBe(mid);
  await expect(selected(page)).toHaveText('Terminal 3');
});

// F8.1, F8.3: a card with Explorer, files, terminals and a Pull request, and its links.
function makeRepo(): string {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-panel-repo-')));
  const git = (args: string[]) => execFileSync('git', args, { cwd: dir });
  git(['init', '-q', '-b', 'main']);
  git(['config', 'user.email', 't@t.t']);
  git(['config', 'user.name', 'T']);
  writeFileSync(path.join(dir, 'a.txt'), 'a\n');
  writeFileSync(path.join(dir, 'b.txt'), 'b\n');
  git(['add', '.']);
  git(['commit', '-qm', 'init']);
  return dir;
}

// A worktree card (one with a branch, so it can have a Pull request tab) in `repo`: its id and folder.
async function worktreeCard(page: Page, daemon: Daemon, repo: string): Promise<{ id: string; dir: string }> {
  const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: headers(daemon),
    data: { cwd: repo, worktree: true },
  });
  expect(res.status()).toBe(200);
  const row = (await res.json()) as Row & { cwd: string };
  return { id: row.id, dir: realpathSync(row.cwd) };
}

// Opens the app on a link to `card`'s place, as a typed or followed link does. A
// pause first: the page's last write to localStorage may not have reached the
// browser's store yet, and a link that follows a millisecond after is no one's
// real use (a person takes far longer to type it).
const link = async (page: Page, daemon: Daemon, card: string, query: string) => {
  await page.waitForTimeout(300);
  await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${card}${query ? `&${query}` : ''}#token=${daemon.token}`);
};
const strip = (page: Page) => panel(page).getByRole('tab');
const names = (page: Page) => strip(page).evaluateAll((els) => els.map((e) => (e as HTMLElement).innerText.trim()));
const param = (page: Page, name: string) => new URL(page.url()).searchParams.get(name);

test('F8.1: a reload brings back the same tabs with the same one selected; a deleted file and an exited terminal are gone', async ({
  page,
  daemon,
}) => {
  test.setTimeout(60_000);
  const repo = makeRepo();
  try {
    const { id, dir } = await worktreeCard(page, daemon, repo);
    const first = await sideFor(page, daemon, id);
    const second = await sideFor(page, daemon, id);
    await openApp(page, daemon);
    await link(page, daemon, id, 'panel=explorer');
    await expect(panelTab(page, 'Explorer')).toHaveAttribute('aria-selected', 'true');
    await link(page, daemon, id, `file=${encodeURIComponent(`${dir}/a.txt`)}`);
    await expect(panelTab(page, 'a.txt')).toHaveAttribute('aria-selected', 'true');
    await link(page, daemon, id, `file=${encodeURIComponent(`${dir}/b.txt`)}`);
    await expect(panelTab(page, 'b.txt')).toHaveAttribute('aria-selected', 'true');
    await link(page, daemon, id, 'panel=pr');
    await expect(panelTab(page, 'Pull request')).toHaveAttribute('aria-selected', 'true');
    const all = ['Explorer', 'Terminal 1', 'Terminal 2', 'a.txt', 'b.txt', 'Pull request'];
    await expect.poll(() => names(page)).toEqual(all);

    // The same tabs come back, whichever one was selected.
    for (const name of ['a.txt', 'Terminal 2', 'Explorer', 'Pull request']) {
      await panelTab(page, name).click();
      await expect(panelTab(page, name)).toHaveAttribute('aria-selected', 'true');
      const url = page.url();
      await page.reload();
      await expect.poll(() => names(page)).toEqual(all);
      await expect(selected(page)).toHaveAccessibleName(name);
      expect(page.url()).toBe(url);
    }

    // A file that is gone is dropped on the way back (it was not the selected one), and a terminal that has exited is gone.
    rmSync(path.join(dir, 'b.txt'));
    await page.request.delete(`${daemon.baseUrl}/api/sessions/${second}`, { headers: headers(daemon) });
    await page.reload();
    await expect.poll(() => names(page)).toEqual(['Explorer', 'Terminal 1', 'a.txt', 'Pull request']);
    await expect(selected(page)).toHaveText('Pull request');
    expect((await sessions(page, daemon)).filter((s) => s.parent === id).map((s) => s.id)).toEqual([first]);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('F8.3: each row of the link table selects what exists, and a link never creates anything', async ({
  page,
  daemon,
  project,
}) => {
  test.setTimeout(90_000);
  const repo = makeRepo();
  try {
    const { id, dir } = await worktreeCard(page, daemon, repo);
    const plain = await cardIn(page, daemon, project);
    const first = await sideFor(page, daemon, id);
    const second = await sideFor(page, daemon, id);
    await openApp(page, daemon);
    const before = (await sessions(page, daemon)).length;
    const file = (name: string) => encodeURIComponent(`${dir}/${name}`);
    const on = async (name: string) => expect(panelTab(page, name)).toHaveAttribute('aria-selected', 'true');

    // `panel=term&term=<id>` and `term=<id>` select that card's side terminal.
    await link(page, daemon, id, `panel=term&term=${second}`);
    await on('Terminal 2');
    await link(page, daemon, id, `term=${second}`);
    await on('Terminal 2');
    // An unknown id is ignored: no tab for it, and what shows is what a link without it shows.
    await link(page, daemon, id, 'term=nope');
    await expect.poll(() => names(page)).toEqual(['Terminal 1', 'Terminal 2']);
    await on('Terminal 1');
    await expect.poll(() => param(page, 'term')).not.toBe('nope');

    // `panel=file` alone, with no file open, selects nothing new.
    await link(page, daemon, id, 'panel=file');
    await expect.poll(() => names(page)).toEqual(['Terminal 1', 'Terminal 2']);
    await on('Terminal 1');

    // `file=<path>` and `panel=file&file=<path>` add the file as a tab and select it; a relative path as `file=` reads it today.
    await link(page, daemon, id, `file=${file('a.txt')}`);
    await on('a.txt');
    await link(page, daemon, id, `panel=file&file=b.txt`);
    await on('b.txt');
    await expect.poll(() => param(page, 'file')).toMatch(/\/worktrees\/[^/]+\/b\.txt$/);
    await expect.poll(() => names(page)).toEqual(['Terminal 1', 'Terminal 2', 'a.txt', 'b.txt']);

    // `panel=file` alone selects the card's last file.
    await link(page, daemon, id, `term=${first}`);
    await on('Terminal 1');
    await link(page, daemon, id, 'panel=file');
    await on('b.txt');

    // `panel=explorer` and `explorer=1` select the Explorer (opened for the card); the old link is written back as the new one.
    await link(page, daemon, id, 'panel=explorer');
    await on('Explorer');
    await link(page, daemon, id, `term=${first}`);
    await on('Terminal 1');
    await link(page, daemon, id, 'explorer=1');
    await on('Explorer');
    await expect.poll(() => param(page, 'panel')).toBe('explorer');
    expect(param(page, 'explorer')).toBeNull();

    // Several of file, term and explorer without panel: file, then term, then explorer wins.
    await link(page, daemon, id, `term=${first}&file=${file('a.txt')}&explorer=1`);
    await on('a.txt');
    await link(page, daemon, id, `explorer=1&term=${second}`);
    await on('Terminal 2');

    // `panel=pr` on a worktree card selects the Pull request, on another card it is ignored.
    await link(page, daemon, id, 'panel=pr');
    await on('Pull request');
    await link(page, daemon, plain, 'panel=pr');
    await expect(agent(page)).toBeVisible();
    await expect(panelTab(page, 'Pull request')).toHaveCount(0);
    await expect(panel(page)).toBeHidden();
    await expect.poll(() => param(page, 'panel')).toBeNull();

    // What the other card opened is its own: a link to this card with no panel in it finds all its tabs, from storage alone.
    await link(page, daemon, id, '');
    await expect
      .poll(() => names(page))
      .toEqual(['Explorer', 'Terminal 1', 'Terminal 2', 'a.txt', 'b.txt', 'Pull request']);

    expect((await sessions(page, daemon)).length).toBe(before);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});

test('F8.1: a Pull request tab that was never opened is not there after a reload, and one that was closed stays closed', async ({
  page,
  daemon,
}) => {
  test.setTimeout(60_000);
  const repo = makeRepo();
  try {
    const { id } = await worktreeCard(page, daemon, repo);
    await sideFor(page, daemon, id);
    await openApp(page, daemon);
    await link(page, daemon, id, 'panel=explorer');
    await expect(panelTab(page, 'Explorer')).toHaveAttribute('aria-selected', 'true');
    await page.reload();
    await expect(panelTab(page, 'Explorer')).toHaveAttribute('aria-selected', 'true');
    await expect(panelTab(page, 'Pull request')).toHaveCount(0);

    await link(page, daemon, id, 'panel=pr');
    await expect(panelTab(page, 'Pull request')).toHaveAttribute('aria-selected', 'true');
    await page.reload();
    await expect(panelTab(page, 'Pull request')).toHaveAttribute('aria-selected', 'true');

    await panel(page).getByRole('button', { name: 'Close Pull request', exact: true }).click();
    await expect(panelTab(page, 'Pull request')).toHaveCount(0);
    await page.waitForTimeout(300); // as in `link`: the write reaches the browser's store
    await page.reload();
    await expect(panelTab(page, 'Explorer')).toBeVisible();
    await expect(panelTab(page, 'Pull request')).toHaveCount(0);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
});
