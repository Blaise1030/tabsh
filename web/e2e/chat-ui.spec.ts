// A UI-mode card shows the chat composer once it is In progress and open.
// The agent is the fake ACP binary (`fake-agent` on PATH). `TABSH_TEST_ACP=1`
// makes the daemon store that command instead of the provider's real one.
import type { Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { dropSessions, expect, openApp, setOnboarded, TEST_PROVIDERS, test } from './fixture.ts';
import { openCompose } from './helpers/new-card.ts';

const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });
const col = (page: Page, status: string) => page.locator(`#board .board-col[data-status="${status}"]`);

async function boardAlone(page: Page): Promise<void> {
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await expect(page.locator('#frame')).toBeHidden();
}

test.beforeEach(async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: {
      ...now,
      providers: [
        ...TEST_PROVIDERS,
        { name: 'Fake ACP', command: 'true', resume: '', acp: 'npx --yes @agentclientprotocol/claude-agent-acp' },
      ],
    },
  });
  expect(put.status()).toBe(204);
});

test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

test('a UI card in progress shows the chat composer', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await boardAlone(page);
  await col(page, 'in_progress').locator('header [aria-label^="New card"]').click();

  const dialog = page.locator('#new-card');
  await dialog.getByRole('option', { name: 'Use a folder…' }).click();
  await dialog.locator('input[name="cwd"]').fill(project);
  await dialog.locator('input[name="cwd"]').press('Enter');
  await dialog.locator('textarea[name="prompt"]').fill('Say hello');
  await dialog.locator('button[aria-label="Agent"]').click();
  await dialog.getByRole('menuitemradio', { name: 'Fake ACP', exact: true }).click();
  await dialog.locator('button[aria-label="Agent"]').click();
  await dialog.getByRole('switch', { name: 'UI mode' }).check();
  await page.keyboard.press('Escape'); // the open Agent menu would cover the toolbar
  await expect(dialog.locator('button[aria-label="Agent"]')).toContainText('UI');
  await dialog.locator('button[type="submit"]').click();

  const created = card(page, 'Say hello');
  // Launch can move the card to Needs input before this assertion runs.
  await expect(created).toBeVisible();
  const id = await created.getAttribute('data-id');
  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
  });
  const sessions = (await list.json()) as { id: string; mode: string; acp_command: string | null }[];
  const session = sessions.find((s) => s.id === id);
  expect(session?.mode).toBe('ui');
  expect(session?.acp_command).toBe('fake-agent');

  await created.click();
  await expect(composer(page)).toBeVisible();
  const model = page.getByRole('button', { name: 'Model' });
  await expect(model).toContainText('Fast');
  await expect(model.locator('svg').first()).toBeVisible();

  // Unlike New card's, the chat composer keeps its focus ring (a box-shadow
  // with a non-zero spread on its input group) while its field is focused.
  await composer(page).focus();
  // `has` is matched inside each group, so it takes the field by role alone.
  const group = chat(page)
    .locator('[data-slot="input-group"]')
    .filter({ has: page.getByRole('textbox', { name: 'Message' }) });
  await expect(group).toHaveCount(1);
  await expect
    .poll(() => group.evaluate((el) => (getComputedStyle(el).boxShadow.match(/\S+px/g) ?? []).some((v) => v !== '0px')))
    .toBe(true);
});

// Every UI card keeps a hidden chat panel. Loading the app must not wake an
// agent for each one: only the card on screen starts its agent.
test('loading the app wakes no agent for a UI card off screen; opening it does', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { cwd: project, mode: 'ui', prompt: 'Sleeping card', acp_command: 'fake-agent' },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  const moved = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers,
    data: { status: 'completed', source: 'user' },
  });
  expect(moved.status()).toBe(200);

  const starts: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes(`/api/sessions/${id}/chat/start`)) starts.push(r.url());
  });
  await page.reload();
  await expect(page.locator('#tabs .tab').first()).toBeVisible();
  await expect(card(page, 'Sleeping card')).toHaveCount(1);
  // The bug fired on mount; give a stray wake time to show.
  await page.waitForTimeout(1500);
  expect(starts).toEqual([]);

  await boardAlone(page);
  await card(page, 'Sleeping card').click();
  await expect(chat(page).getByRole('button', { name: 'Model' })).toContainText('Fast');
  expect(starts.length).toBeGreaterThan(0);
});

async function openUiCard(page: Page, project: string, name: string): Promise<void> {
  await boardAlone(page);
  await col(page, 'in_progress').locator('header [aria-label^="New card"]').click();
  const dialog = page.locator('#new-card');
  await dialog.getByRole('option', { name: 'Use a folder…' }).click();
  await dialog.locator('input[name="cwd"]').fill(project);
  await dialog.locator('input[name="cwd"]').press('Enter');
  await dialog.locator('textarea[name="prompt"]').fill(name);
  await dialog.locator('button[aria-label="Agent"]').click();
  await dialog.getByRole('menuitemradio', { name: 'Fake ACP', exact: true }).click();
  await dialog.locator('button[aria-label="Agent"]').click();
  await dialog.getByRole('switch', { name: 'UI mode' }).check();
  await page.keyboard.press('Escape'); // the open Agent menu would cover the toolbar
  await dialog.locator('button[type="submit"]').click();
  // The launch turn can move the card to Needs input before this looks.
  const created = card(page, name);
  await expect(created).toBeVisible();
  await created.click();
  // Enter sends. The field is what a finished launch turn leaves usable.
  await expect(composer(page)).toBeEnabled();
  // The field is enabled before the launch turn ends: wait for its reply, or
  // its turn_end can land after the test's first message and close that turn.
  await expect(chat(page)).toContainText(`fake reply: ${name}`);
}

// The chat panel and its Prompt Input's field, by role.
const chat = (page: Page) => page.getByRole('region', { name: 'Chat' });
const composer = (page: Page) => chat(page).getByRole('textbox', { name: 'Message' });

async function sendChat(page: Page, text: string): Promise<void> {
  const field = composer(page);
  await field.fill(text);
  await field.press('Enter');
}

// F6.5: the Model Selector (a search over the agent's models, the kit's Command
// in a popover) lists the agent's choices and changes them. The mode is the
// Permissions popover's.
test('the Model Selector lists the agent choices and changes them', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model' });
  await expect(model).toContainText('Fast');
  await model.click();
  const models = page.getByRole('dialog', { name: 'Model' });
  await expectInViewport(page, models);
  await expect(models.getByRole('option')).toHaveText(['Fast', 'Smart', 'Claude Sonnet 4.5', 'GPT-5']);
  await expect(models.getByRole('option', { name: 'Fast' })).toHaveAttribute('aria-current', 'true');
  await expect(models.getByRole('option', { name: 'Smart' })).not.toHaveAttribute('aria-current', 'true');
  await models.getByRole('option', { name: 'Smart' }).click();
  await expect(model).toContainText('Smart');
  await expect(models).toBeHidden();
  // The agent itself is now on those choices.
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('config: mode=ask model=smart');
});

// #278: the Model Selector opens on its search field, which narrows the
// models by name or id; arrows and Enter pick among those left.
test('the Model Selector search narrows the models and picks one by keys', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model' });
  await expect(model).toContainText('Fast');
  await model.click();
  const models = page.getByRole('dialog', { name: 'Model' });
  const search = models.getByRole('combobox', { name: 'Search models' });
  await expect(search).toBeFocused();

  // By id: only claude-sonnet-4-5 holds "4-5".
  await search.pressSequentially('4-5');
  await expect(models.getByRole('option')).toHaveText(['Claude Sonnet 4.5']);
  await expect(models).not.toContainText('No matches');
  // By name: only "Claude Sonnet 4.5" holds "4.5"; no id does.
  await search.fill('');
  await search.pressSequentially('4.5');
  await expect(models.getByRole('option')).toHaveText(['Claude Sonnet 4.5']);
  // "5" leaves Sonnet and GPT-5. The arrows move among those left, from the
  // first match: ↑ wraps to GPT-5 (over the whole list it would be Smart).
  await search.fill('');
  await search.pressSequentially('5');
  const left = models.getByRole('option');
  await expect(left).toHaveText(['Claude Sonnet 4.5', 'GPT-5']);
  await expect(left.first()).toHaveAttribute('aria-selected', 'true');
  await search.press('ArrowUp');
  await expect(left.last()).toHaveAttribute('aria-selected', 'true');
  await search.press('Enter');
  await expect(models).toBeHidden();
  await expect(model).toContainText('GPT-5');
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('model=gpt-5');

  // Nothing matches: the list says so.
  await model.click();
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('');
  await search.pressSequentially('zzz');
  await expect(models.getByRole('option')).toHaveCount(0);
  await expect(models).toContainText('No matches');

  // Esc closes it, focus back on the button.
  await search.press('Escape');
  await expect(models).toBeHidden();
  await expect(model).toBeFocused();
});

// F2.4, F2.6: the fake agent's models span Claude, OpenAI and unmatched ones, so
// the dialog has a vendor rail: All first and selected; a vendor narrows the
// list to its models, with the search text narrowing it further.
test('the vendor rail narrows the model list, with the search narrowing it too', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model' });
  await expect(model).toContainText('Fast');
  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  const vendors = dialog.getByRole('group', { name: 'Vendor' });
  const rail = (name: string) => vendors.getByRole('button', { name, exact: true });
  const rows = dialog.getByRole('option');

  // All first, then each vendor in the agent's order, then Other; All is selected.
  await expect
    .poll(() => vendors.getByRole('button').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label'))))
    .toEqual(['All', 'Claude', 'OpenAI', 'Other']);
  // Each vendor wears its own mark; Other wears the card agent's, the one the button shows.
  const agentMark = await markOf(model);
  const claudeMark = await markOf(rail('Claude'));
  const openaiMark = await markOf(rail('OpenAI'));
  expect(await markOf(rail('Other'))).toBe(agentMark);
  expect(new Set([agentMark, claudeMark, openaiMark]).size).toBe(3);
  await expect(rail('All')).toHaveAttribute('aria-pressed', 'true');
  for (const name of ['Claude', 'OpenAI', 'Other']) await expect(rail(name)).toHaveAttribute('aria-pressed', 'false');
  await expect(rows).toHaveText(['Fast', 'Smart', 'Claude Sonnet 4.5', 'GPT-5']);

  // A vendor lists only its models; Other the ones no rule matched.
  await rail('Claude').click();
  await expect(rail('Claude')).toHaveAttribute('aria-pressed', 'true');
  await expect(rail('All')).toHaveAttribute('aria-pressed', 'false');
  await expect(rows).toHaveText(['Claude Sonnet 4.5']);
  await rail('OpenAI').click();
  await expect(rows).toHaveText(['GPT-5']);
  await rail('Other').click();
  await expect(rows).toHaveText(['Fast', 'Smart']);

  // The search narrows within the vendor.
  const search = dialog.getByRole('combobox', { name: 'Search models' });
  await search.fill('smart');
  await expect(rows).toHaveText(['Smart']);
  await search.fill('gpt');
  await expect(rows).toHaveCount(0);
  await expect(dialog).toContainText('No matches');
  await rail('All').click();
  await expect(rows).toHaveText(['GPT-5']);

  // The keys move among the rows left and pick: "5" leaves Sonnet and GPT-5, and ArrowDown moves
  // from the first to the second.
  await search.fill('');
  await search.pressSequentially('5');
  await expect(rows).toHaveText(['Claude Sonnet 4.5', 'GPT-5']);
  await expect(rows.first()).toHaveAttribute('aria-selected', 'true');
  await search.press('ArrowDown');
  await expect(rows.last()).toHaveAttribute('aria-selected', 'true');
  await search.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(model).toContainText('GPT-5');
  await model.click();
  await expect(rail('All')).toHaveAttribute('aria-pressed', 'true');
  await expect(rows).toHaveCount(4);

  // A click on the rail leaves the focus in the search field: the keys, with no
  // locator to focus the field for them, type, move and pick.
  await rail('OpenAI').click();
  await rail('All').click();
  await expect(search).toBeFocused();
  await page.keyboard.type('5');
  await expect(rows).toHaveText(['Claude Sonnet 4.5', 'GPT-5']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(model).toContainText('Claude Sonnet 4.5');
});

// F2.5: an agent whose models span fewer than two vendors gets the list and no rail.
test('an agent with one vendor has no vendor rail', async ({ page, daemon, project }) => {
  await openCardWith(page, daemon, project, 'One vendor', 'fake-agent --profile one-vendor');
  const model = chat(page).getByRole('button', { name: 'Model' });
  await expect(model).toContainText('Fast');
  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  await expect(dialog.getByRole('option')).toHaveText(['Fast', 'Smart', 'Claude Sonnet 4.5']);
  await expect(dialog.getByRole('group', { name: 'Vendor' })).toHaveCount(0);
  await expect(dialog.locator('[aria-pressed]')).toHaveCount(0);
});

// A UI card made through the API with its own agent command, so a test can
// pick the fake agent's profile (`fake-agent --profile mode-only`), opened from the board.
async function openCardWith(
  page: Page,
  daemon: Daemon,
  project: string,
  name: string,
  acpCommand: string,
): Promise<void> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { cwd: project, mode: 'ui', prompt: name, acp_command: acpCommand },
  });
  expect(made.status()).toBe(200);
  const { id, acp_command } = (await made.json()) as { id: string; acp_command: string };
  // The test override keeps a command that starts with `fake-agent`.
  expect(acp_command).toBe(acpCommand);
  const moved = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers,
    data: { status: 'in_progress', source: 'user' },
  });
  expect(moved.status()).toBe(200);
  await openApp(page, daemon);
  if (!(await card(page, name).isVisible())) await page.locator('#board-btn').click();
  await card(page, name).click();
  await expect(chat(page)).toContainText(`fake reply: ${name}`);
}

// A mark is compared with the other marks on screen, not with its artwork: the
// card agent's mark is every unbranded row's, and each vendor's differs from it.
const markOf = (el: ReturnType<Page['locator']>) => el.locator('svg').first().evaluate((svg) => svg.outerHTML);

// F1.1, F1.6, F1.7, F1.8, F1.9: one button, "Model", wears the mark, the model
// and a chevron; it opens a dialog on the search field with every model, the
// current one checked; picking one closes it and the button shows it.
test('one Model button opens the model dialog and picks a model', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const buttons = chat(page).getByRole('button', { name: 'Model', exact: true });
  await expect(buttons).toHaveCount(1);
  const model = buttons;
  await expect(model).toContainText('Fast');
  // The card agent's mark, the label, the chevron.
  await expect(model.locator('svg')).toHaveCount(2);
  const agentMark = await markOf(model);
  await expect(model.locator('span.truncate')).toHaveText('Fast Medium');

  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  await expect(dialog.getByRole('combobox', { name: 'Search models' })).toBeFocused();
  const rows = dialog.getByRole('option');
  await expect(rows).toHaveText(['Fast', 'Smart', 'Claude Sonnet 4.5', 'GPT-5']);
  // The current one is marked and checked: its mark and a check; the others have the mark only.
  await expect(rows.nth(0)).toHaveAttribute('aria-current', 'true');
  await expect(rows.nth(0).locator('svg')).toHaveCount(2);
  for (const n of [1, 2, 3]) {
    await expect(rows.nth(n)).not.toHaveAttribute('aria-current', 'true');
    await expect(rows.nth(n).locator('svg')).toHaveCount(1);
  }
  // Each row wears its vendor's mark, else the card agent's.
  const claudeMark = await markOf(rows.nth(2));
  const openaiMark = await markOf(rows.nth(3));
  expect(await markOf(rows.nth(0))).toBe(agentMark);
  expect(await markOf(rows.nth(1))).toBe(agentMark);
  expect(new Set([agentMark, claudeMark, openaiMark]).size).toBe(3);

  // Esc closes it, focus back on the button.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(model).toBeFocused();

  // Picking sets the model on the agent, closes the dialog and the button shows it.
  // The page sends the option's id and the value to the config route, nothing else.
  await model.click();
  const written = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/chat/config'));
  await dialog.getByRole('option', { name: 'Claude Sonnet 4.5' }).click();
  expect((await written).postDataJSON()).toEqual({ configId: 'model', value: 'claude-sonnet-4-5' });
  await expect(dialog).toBeHidden();
  await expect(model).toContainText('Claude Sonnet 4.5');
  expect(await markOf(model)).toBe(claudeMark);
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('config: mode=ask model=claude-sonnet-4-5');
  await model.click();
  await expect(dialog.getByRole('option', { name: 'Claude Sonnet 4.5' })).toHaveAttribute('aria-current', 'true');
  await expect(dialog.getByRole('option', { name: 'Fast' })).not.toHaveAttribute('aria-current', 'true');
});

// A write the daemon refuses because a turn opened since the page last looked
// says why, not "This card already has a terminal running."
test('a model pick refused for an open turn shows the daemon reason', async ({ page, daemon, project }) => {
  const reason = 'Wait for the current turn to finish before changing the setting.';
  await page.route('**/api/sessions/*/chat/config', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 409, json: { message: reason } })
      : route.continue(),
  );
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await chat(page).getByRole('button', { name: 'Model' }).click();
  await page.getByRole('dialog', { name: 'Model' }).getByRole('option', { name: 'Smart' }).click();
  await expect(chat(page)).toContainText(reason);
  await expect(chat(page)).not.toContainText('already has a terminal');
  await expect(chat(page).getByRole('button', { name: 'Model' })).toContainText('Fast');
});

// F1.9: a model row shows the agent's description when it sent one.
test('a model row shows the description the agent sent', async ({ page, daemon, project }) => {
  await page.route('**/api/sessions/*/chat/config', async (route) => {
    const res = await route.fetch();
    const body = (await res.json()) as { options: { role?: string; options: { id: string; description?: string }[] }[] };
    const models = body.options.find((o) => o.role === 'model');
    const smart = models?.options.find((o) => o.id === 'smart');
    if (smart) smart.description = 'Slower, more careful';
    await route.fulfill({ response: res, json: body });
  });
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await chat(page).getByRole('button', { name: 'Model' }).click();
  const rows = page.getByRole('dialog', { name: 'Model' }).getByRole('option');
  await expect(rows.nth(1)).toContainText('Smart');
  await expect(rows.nth(1)).toContainText('Slower, more careful');
  await expect(rows.nth(0)).not.toContainText('Slower');
});

// F1.4, F5.1: an agent with a mode and no model shows the mode's name on a
// button named "Permissions", which opens a dialog holding only the bottom bar.
test('an agent with only a mode shows the mode on the button', async ({ page, daemon, project }) => {
  await openCardWith(page, daemon, project, 'Mode only', 'fake-agent --profile mode-only');
  const trigger = chat(page).getByRole('button', { name: 'Permissions' });
  await expect(trigger).toHaveText('Ask');
  await expect(trigger).toBeEnabled();
  await expect(chat(page).getByRole('button', { name: 'Model' })).toHaveCount(0);
  await expect(chat(page).getByRole('combobox', { name: 'Agent mode' })).toHaveCount(0);
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  // No model: no list and no search. The mode shows twice, here and on the trigger (F5.1).
  await expect(dialog.getByRole('combobox')).toHaveCount(0);
  const bar = dialog.getByRole('button', { name: 'Permissions' });
  await expect(bar).toHaveText('Ask');
  await expect(bar.locator('svg[data-icon]')).toHaveAttribute('data-icon', 'shield');
  await bar.click();
  await page.getByRole('dialog', { name: 'Permissions' }).getByRole('radio', { name: 'Code' }).click();
  await expect(bar).toHaveText('Code');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toHaveText('Code');
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('config: mode=code');
});

test('an agent with only models shows the model button and no mode', async ({ page, daemon, project }) => {
  await openCardWith(page, daemon, project, 'Models only', 'fake-agent --profile models-only');
  await expect(chat(page).getByRole('button', { name: 'Model' })).toContainText('Fast');
  await expect(chat(page).getByRole('combobox', { name: 'Agent mode' })).toHaveCount(0);
  // No mode: the dialog's bar holds Allow all and no Permissions button (F1.5).
  await chat(page).getByRole('button', { name: 'Model' }).click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  await expect(dialog.getByRole('switch', { name: 'Allow all permission requests' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Permissions' })).toHaveCount(0);
});

// F1.5: an agent that advertises nothing still gets the button, named
// "Permissions", and its dialog holds only the bottom bar with Allow all, so the
// switch is reachable for every agent.
test('an agent with no options shows the Permissions button with only Allow all', async ({
  page,
  daemon,
  project,
}) => {
  await openCardWith(page, daemon, project, 'No options', 'fake-agent --profile none');
  await sendChat(page, 'which config');
  // The agent has no options: its echo is empty.
  await expect(chat(page)).toContainText('config:');
  await expect(chat(page)).not.toContainText(/mode=|model=/);
  await expect(chat(page).getByRole('button', { name: 'Model' })).toHaveCount(0);
  await expect(chat(page).getByRole('button', { name: 'Approvals' })).toHaveCount(0);
  const trigger = chat(page).getByRole('button', { name: 'Permissions' });
  await expect(trigger).toHaveText('Permissions');
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  const allow = dialog.getByRole('switch', { name: 'Allow all permission requests' });
  await expect(allow).toBeVisible();
  await expect(dialog.getByRole('option')).toHaveCount(0);
  await expect(dialog.getByRole('combobox')).toHaveCount(0);
  await expect(dialog.getByRole('radio')).toHaveCount(0);
  await expect(dialog.getByRole('switch')).toHaveCount(1);
  await expect(dialog.getByRole('button')).toHaveCount(0);
  // The switch works here too.
  await allow.click();
  await expect(trigger).toHaveAttribute('data-auto', 'true');
  await expect(trigger.locator('svg[data-icon="shieldOff"]')).toBeVisible();
});

// F1.5: before the agent has reported anything (a chat not live yet), the button
// is the same: "Permissions", and a dialog of only the Allow all switch.
test('before the agent reports its options the button is Permissions with Allow all', async ({
  page,
  daemon,
  project,
}) => {
  await page.route('**/api/sessions/*/chat/config', (route) =>
    route.request().method() === 'GET' ? route.fulfill({ json: { options: [] } }) : route.continue(),
  );
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const trigger = chat(page).getByRole('button', { name: 'Permissions' });
  await expect(trigger).toHaveText('Permissions');
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await expect(dialog.getByRole('switch')).toHaveCount(1);
  await expect(dialog.getByRole('switch', { name: 'Allow all permission requests' })).toBeVisible();
  await expect(dialog.getByRole('option')).toHaveCount(0);
  await expect(dialog.getByRole('radio')).toHaveCount(0);
});

// F5.2: a mode with no description has no caption.
test('a mode without a description shows no caption', async ({ page, daemon, project }) => {
  await page.route('**/api/sessions/*/chat/config', async (route) => {
    const res = await route.fetch();
    const body = (await res.json()) as { options: { role?: string; options: { description?: string }[] }[] };
    for (const o of body.options.filter((o) => o.role === 'mode')) for (const c of o.options) delete c.description;
    await route.fulfill({ response: res, json: body });
  });
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await chat(page).getByRole('button', { name: 'Model', exact: true }).click();
  await page.getByRole('dialog', { name: 'Model' }).getByRole('button', { name: 'Permissions' }).click();
  const popover = page.getByRole('dialog', { name: 'Permissions' });
  await expect(popover.getByRole('radio')).toHaveCount(3);
  await expect(popover.locator('p')).toHaveCount(0);
  await expect(popover.getByRole('radiogroup', { name: 'Mode' })).not.toHaveAttribute('aria-describedby');
});

// F1.16: a daemon older than this app answers 404 to `…/chat/config`. The
// button still lists the model from `…/chat/models` and sets it through `…/chat/model`.
test('an older daemon without the config route still lists and sets the model', async ({ page, daemon, project }) => {
  const seen: string[] = [];
  page.on('request', (r) => {
    if (/\/chat\/(config|models|modes|model|mode)$/.test(r.url())) seen.push(`${r.method()} ${r.url().split('/chat/')[1]}`);
  });
  await page.route('**/api/sessions/*/chat/config', (route) => route.fulfill({ status: 404, body: '' }));
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model' });
  await expect(model).toContainText('Fast');
  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  await expect(dialog.getByRole('option')).toHaveText(['Fast', 'Smart', 'Claude Sonnet 4.5', 'GPT-5']);
  await dialog.getByRole('option', { name: 'Smart' }).click();
  await expect(dialog).toBeHidden();
  await expect(model).toContainText('Smart');
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('config: mode=ask model=smart');
  // It asked the new route first, fell back to the old lists, and wrote through the old route.
  expect(seen).toContain('GET config');
  expect(seen).toContain('GET models');
  expect(seen).toContain('POST model');
  expect(seen).not.toContain('POST config');
});

// F1.16: the older daemon's mode list is the other role the button can show.
test('an older daemon gives the button the mode of an agent with no model', async ({ page, daemon, project }) => {
  await page.route('**/api/sessions/*/chat/config', (route) => route.fulfill({ status: 404, body: '' }));
  await openCardWith(page, daemon, project, 'Old daemon mode', 'fake-agent --profile mode-only');
  await expect(chat(page).getByRole('button', { name: 'Permissions' })).toHaveText('Ask');
  await expect(chat(page).getByRole('button', { name: 'Model' })).toHaveCount(0);
});

// F1.16 with the Permissions popover: against an older daemon a mode pick goes
// to the old mode route, not the model route.
test('an older daemon changes the mode through its own mode route', async ({ page, daemon, project }) => {
  const seen: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && /\/chat\/(config|model|mode)$/.test(r.url())) seen.push(r.url().split('/chat/')[1]!);
  });
  await page.route('**/api/sessions/*/chat/config', (route) => route.fulfill({ status: 404, body: '' }));
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await chat(page).getByRole('button', { name: 'Model', exact: true }).click();
  await page.getByRole('dialog', { name: 'Model' }).getByRole('button', { name: 'Permissions' }).click();
  const popover = page.getByRole('dialog', { name: 'Permissions' });
  await popover.getByRole('radio', { name: 'Code', exact: true }).click();
  await expect(popover.getByRole('radio', { name: 'Code', exact: true })).toBeChecked();
  await expect.poll(() => seen).toEqual(['mode']);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('mode=code model=fast');
});

// The whole popup is on screen: a chat edge or the dock never clips it.
async function expectInViewport(page: Page, popup: ReturnType<Page['locator']>): Promise<void> {
  await expect(popup).toBeVisible();
  const box = await popup.boundingBox();
  const view = page.viewportSize();
  expect(box && view).toBeTruthy();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(view!.height);
  expect(box!.x + box!.width).toBeLessThanOrEqual(view!.width);
}

// F5.4, F5.5: Allow all is a switch in the Permissions popover; on, the daemon
// answers each permission request as allow, and the trigger wears the open
// shield with `data-auto="true"` without opening anything.
test('Allow all answers permission requests without asking', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model', exact: true });
  await expect(model).not.toHaveAttribute('data-auto', 'true');
  await expect(model.locator('svg[data-icon="shieldOff"]')).toHaveCount(0);
  await model.click();
  await page.getByRole('dialog', { name: 'Model' }).getByRole('button', { name: 'Permissions' }).click();
  const allow = page.getByRole('dialog', { name: 'Permissions' }).getByRole('switch', {
    name: 'Allow all permission requests',
  });
  await expect(allow).not.toBeChecked();
  const written = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/chat/approvals'));
  await allow.click();
  expect((await written).postDataJSON()).toEqual({ auto: true });
  await expect(allow).toBeChecked();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The toolbar shows it with nothing open.
  await expect(model).toHaveAttribute('data-auto', 'true');
  await expect(model.locator('svg[data-icon="shieldOff"]')).toBeVisible();

  await sendChat(page, 'needs permission');
  await expect(chat(page)).toContainText('permission outcome: selected:allow');
  await expect(confirmation(page)).toHaveCount(0);

  // Off: the next request waits for the user.
  await model.click();
  await page.getByRole('dialog', { name: 'Model' }).getByRole('button', { name: 'Permissions' }).click();
  await expect(allow).toBeChecked();
  await allow.click();
  await expect(allow).not.toBeChecked();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(model).not.toHaveAttribute('data-auto', 'true');
  await sendChat(page, 'needs permission');
  await expect(confirmation(page)).toContainText('Fake tool');
  await confirmation(page).getByRole('button', { name: 'Allow' }).click();
  await expect(chat(page).getByText('permission outcome: selected:allow')).toHaveCount(2);
});

// A read of Allow all that was sent before the user flipped the switch and answers after
// must not turn the switch, and the toolbar's shield-off, back off.
test('a late read of Allow all does not undo a switch the user just flipped', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  let release: () => void = () => {};
  const late = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/sessions/*/chat/approvals', async (route) => {
    if (route.request().method() !== 'GET') return route.continue();
    await late;
    await route.fulfill({ json: { auto: false } });
  });
  // A turn opening makes the page read Allow all again; that read waits.
  await sendChat(page, 'slow please');
  await expect(chat(page)).toContainText('slow started');
  const model = chat(page).getByRole('button', { name: 'Model', exact: true });
  await model.click();
  await page.getByRole('dialog', { name: 'Model' }).getByRole('button', { name: 'Permissions' }).click();
  const allow = page.getByRole('dialog', { name: 'Permissions' }).getByRole('switch', {
    name: 'Allow all permission requests',
  });
  await allow.click();
  await expect(allow).toBeChecked();
  release();
  // Give the late answer time to land, then look.
  await page.waitForTimeout(500);
  await expect(allow).toBeChecked();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(model).toHaveAttribute('data-auto', 'true');
});

// F5.1, F5.2, F5.3, F5.6, F5.8: the bottom bar's Permissions button shows the
// mode and its icon; it opens a popover of one radio per mode and the mode's
// caption; picking one writes the mode option; Esc closes only the popover and a
// click inside it keeps the dialog.
test('the Permissions button shows the mode, lists the modes and changes it', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  // F5.8: the old controls are gone (with the new button on screen, so the toolbar has rendered).
  await expect(chat(page).getByRole('button', { name: 'Model', exact: true })).toBeVisible();
  await expect(chat(page).getByRole('combobox', { name: 'Agent mode' })).toHaveCount(0);
  await expect(chat(page).getByRole('button', { name: 'Approvals' })).toHaveCount(0);
  const model = chat(page).getByRole('button', { name: 'Model', exact: true });
  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });

  // F5.1: on the bar's right, named "Permissions", its text the mode, with its icon.
  const button = dialog.getByRole('button', { name: 'Permissions' });
  await expect(button).toHaveText('Ask');
  await expect(button.locator('svg[data-icon]').first()).toHaveAttribute('data-icon', 'shield');
  const bar = (await dialog.getByRole('radiogroup', { name: 'Speed' }).boundingBox())!;
  const at = (await button.boundingBox())!;
  expect(at.x).toBeGreaterThan(bar.x + bar.width);

  // F5.2: a popover titled "Permissions", a radio per mode with its icon, the current one checked, a caption.
  await button.click();
  const popover = page.getByRole('dialog', { name: 'Permissions' });
  await expectInViewport(page, popover);
  await expect(popover.getByRole('heading', { name: 'Permissions' })).toBeVisible();
  const modes = popover.getByRole('radiogroup', { name: 'Mode' });
  const radios = modes.getByRole('radio');
  await expect(radios).toHaveText(['Ask', 'Code', 'Plan']);
  await expect(radios.nth(0)).toBeChecked();
  await expect(radios.nth(1)).not.toBeChecked();
  await expect(radios.nth(2)).not.toBeChecked();
  const icon = (name: string) => modes.getByRole('radio', { name, exact: true }).locator('svg[data-icon]');
  await expect(icon('Ask')).toHaveAttribute('data-icon', 'shield');
  await expect(icon('Code')).toHaveAttribute('data-icon', 'bot');
  await expect(icon('Plan')).toHaveAttribute('data-icon', 'map');
  const caption = popover.getByText('Request permission before making changes');
  await expect(caption).toBeVisible();

  // F5.6: a click inside keeps both open; Esc closes only the popover.
  await caption.click();
  await expect(popover).toBeVisible();
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  await expect(dialog).toBeVisible();
  await button.click();
  await expect(popover).toBeVisible();

  // F5.3: picking Plan writes the mode option's id; the button and the caption follow.
  const written = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/chat/config'));
  await modes.getByRole('radio', { name: 'Plan', exact: true }).click();
  expect((await written).postDataJSON()).toEqual({ configId: 'mode', value: 'plan' });
  await expect(modes.getByRole('radio', { name: 'Plan', exact: true })).toBeChecked();
  await expect(popover.getByText('Read and plan without changing anything')).toBeVisible();
  await expect(popover.getByText('Request permission before making changes')).toHaveCount(0);
  await expect(button).toHaveText('Plan');
  await expect(button.locator('svg[data-icon]').first()).toHaveAttribute('data-icon', 'map');
  // The popover stays open, the dialog too; the agent holds the mode.
  await expect(popover).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('config: mode=plan');
});

// F6.1: a turn is open: the trigger still opens the dialog; every control that
// needs the agent is disabled with the reason, and Allow all is not.
test('during a turn the dialog opens, its controls wait and Allow all still works', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'slow please');
  await expect(chat(page)).toContainText('slow started');
  const model = chat(page).getByRole('button', { name: 'Model', exact: true });
  await expect(model).toBeEnabled();
  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  const hint = 'Wait for the current turn to finish';
  await expect(dialog.getByRole('option').first()).toBeVisible();
  for (const row of await dialog.getByRole('option').all()) {
    await expect(row).toHaveAttribute('aria-disabled', 'true');
    await expect(row).toHaveAttribute('title', hint);
  }
  const waiting = [
    dialog.getByRole('radiogroup', { name: 'Reasoning' }),
    dialog.getByRole('radiogroup', { name: 'Speed' }),
  ];
  const counts = [4, 2];
  for (const [n, group] of waiting.entries()) {
    await expect(group).toHaveAttribute('title', hint);
    await expect(group.getByRole('radio')).toHaveCount(counts[n]!);
    for (const radio of await group.getByRole('radio').all()) await expect(radio).toBeDisabled();
  }
  const ultracode = dialog.getByRole('switch', { name: 'Ultracode' });
  await expect(ultracode).toBeDisabled();
  await expect(ultracode).toHaveAttribute('title', hint);
  // A pick on a disabled row sends nothing.
  let writes = 0;
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/chat/config')) writes += 1;
  });
  await dialog.getByRole('option', { name: 'Smart' }).click({ force: true });
  await expect(model).toContainText('Fast');

  // The mode segments wait; Allow all does not.
  await dialog.getByRole('button', { name: 'Permissions' }).click();
  const popover = page.getByRole('dialog', { name: 'Permissions' });
  const modes = popover.getByRole('radiogroup', { name: 'Mode' });
  await expect(modes).toHaveAttribute('title', hint);
  await expect(modes.getByRole('radio')).toHaveCount(3);
  for (const radio of await modes.getByRole('radio').all()) await expect(radio).toBeDisabled();
  const allow = popover.getByRole('switch', { name: 'Allow all permission requests' });
  await expect(allow).toBeEnabled();
  const written = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/chat/approvals'));
  await allow.click();
  expect((await written).postDataJSON()).toEqual({ auto: true });
  await expect(allow).toBeChecked();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(model).toHaveAttribute('data-auto', 'true');
  expect(writes).toBe(0);

  // The turn ends: the controls come back.
  await chat(page).getByRole('button', { name: 'Stop' }).click();
  await expect(model).toBeEnabled();
  await model.click();
  await expect(dialog.getByRole('option', { name: 'Smart' })).not.toHaveAttribute('aria-disabled', 'true');
  await expect(dialog.getByRole('switch', { name: 'Ultracode' })).toBeEnabled();
  for (const radio of await dialog.getByRole('radiogroup', { name: 'Reasoning' }).getByRole('radio').all())
    await expect(radio).toBeEnabled();
  for (const radio of await dialog.getByRole('radiogroup', { name: 'Speed' }).getByRole('radio').all())
    await expect(radio).toBeEnabled();
  await dialog.getByRole('button', { name: 'Permissions' }).click();
  for (const radio of await page.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio').all())
    await expect(radio).toBeEnabled();
});

// Model Selector F6.4: the agent changes its own mode during a turn; when the turn ends the
// Permissions button and its caption show the mode the agent now reports. A subagent's
// update (another ACP session id) changes nothing.
test('the agent changing its own mode shows on the Permissions button after the turn', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Model' });
  const popover = page.getByRole('dialog', { name: 'Permissions' });
  const showsMode = async (name: string, caption: string) => {
    await model.click();
    const button = dialog.getByRole('button', { name: 'Permissions' });
    await expect(button).toHaveText(name);
    await button.click();
    await expect(popover.getByRole('radiogroup', { name: 'Mode' }).getByRole('radio', { name, exact: true })).toBeChecked();
    await expect(popover.getByText(caption)).toBeVisible();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  };
  await showsMode('Ask', 'Request permission before making changes');

  await sendChat(page, 'flip mode');
  await expect(chat(page)).toContainText('fake reply: flip mode');
  await expect(chat(page).getByRole('button', { name: 'Stop' })).toHaveCount(0);
  await showsMode('Code', 'Write and modify code with full tool access');

  // A subagent's session reports another mode: the card's own stays.
  await sendChat(page, 'subagent flip mode');
  await expect(chat(page)).toContainText('fake reply: subagent flip mode');
  await expect(chat(page).getByRole('button', { name: 'Stop' })).toHaveCount(0);
  await showsMode('Code', 'Write and modify code with full tool access');
});

// Model Selector F6.4: the reload is for a turn that ends, not for every chunk of one. A turn
// that streams eight thoughts asks for the agent's options a couple of times, not eight.
test('the model button reloads the options at the turn boundaries, not on every thought', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  let reads = 0;
  page.on('request', (r) => {
    if (r.method() === 'GET' && r.url().endsWith('/chat/config')) reads += 1;
  });
  await sendChat(page, 'ponder awhile');
  await expect(chat(page)).toContainText('pondered');
  await expect(chat(page).getByRole('button', { name: 'Stop' })).toHaveCount(0);
  expect(reads).toBeGreaterThan(0);
  expect(reads).toBeLessThanOrEqual(3);
});

const confirmation = (page: Page) => chat(page).getByRole('group', { name: 'Permission request' });

// F6.4: a permission request is a Confirmation; Allow in it answers the agent.
test('Allow in the Confirmation answers a permission request', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'needs permission');
  await expect(confirmation(page)).toContainText('Fake tool');
  await confirmation(page).getByRole('button', { name: 'Allow' }).click();
  await expect(chat(page)).toContainText('permission outcome: selected:allow');
  await expect(confirmation(page)).toHaveCount(0);
  await expect(composer(page)).toBeEnabled();
});

// Rows are matched by position: answering the first of two requests removes
// its row, and the second moves into its place. That row must show the
// second request, still unanswered, not the first one's answered state.
test('answering one of two permission requests leaves the other to answer', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await expect(chat(page)).toContainText('fake reply: Say hello');
  await sendChat(page, 'two permissions please');
  await expect(confirmation(page)).toHaveCount(2);
  await expect(confirmation(page)).toContainText(['First tool', 'Second tool']);
  await confirmation(page).first().getByRole('button', { name: 'Allow' }).click();
  await expect(confirmation(page)).toHaveCount(1);
  await expect(confirmation(page)).toContainText('Second tool');
  await confirmation(page).getByRole('button', { name: 'Deny' }).click();
  await expect(chat(page)).toContainText('permission outcomes: allow deny');
  await expect(confirmation(page)).toHaveCount(0);
});

test('Deny in the Confirmation rejects a permission request', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'needs permission');
  await confirmation(page).getByRole('button', { name: 'Deny' }).click();
  await expect(chat(page)).toContainText('permission outcome: selected:deny');
  await expect(confirmation(page)).toHaveCount(0);
});

// #295: a permission request offers the agent's own options, and the one
// clicked is the one the agent receives.
test("a permission request offers the agent's options and answers with the one picked", async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'choose permission');
  const buttons = confirmation(page).getByRole('button');
  await expect(buttons).toHaveText(['Allow once', 'Allow always', 'Reject']);
  // The first allowing option is the primary button; the rest are outlined.
  await expect(buttons.nth(0)).toHaveAttribute('data-variant', 'default');
  await expect(buttons.nth(1)).toHaveAttribute('data-variant', 'outline');
  await expect(buttons.nth(2)).toHaveAttribute('data-variant', 'outline');
  await confirmation(page).getByRole('button', { name: 'Allow always' }).click();
  await expect(chat(page)).toContainText('permission outcome: selected:always');
  await expect(confirmation(page)).toHaveCount(0);
});

// #295: a request that carries no options of its own still gets Allow and Deny.
test('a permission request with no options offers Allow and Deny', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'bare permission');
  await expect(confirmation(page).getByRole('button')).toHaveText(['Allow', 'Deny']);
  await confirmation(page).getByRole('button', { name: 'Allow' }).click();
  // No option to select, so the daemon cancels the request.
  await expect(chat(page)).toContainText('permission outcome: cancelled');
  await expect(confirmation(page)).toHaveCount(0);
});

// #295: Enter that commits an IME composition (Chinese, Japanese, Korean…)
// must not send the half-typed message.
test('Enter during an IME composition does not send', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const field = composer(page);
  await field.fill('ni hao');
  for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
    await field.evaluate((el, extra) => {
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...extra }));
    }, init);
  }
  await expect(field).toHaveValue('ni hao');
  await field.press('Enter');
  await expect(chat(page)).toContainText('fake reply: ni hao');
  await expect(field).toHaveValue('');
  // Sent once, by the plain Enter only.
  await expect(chat(page).getByText('fake reply: ni hao')).toHaveCount(1);
});

// #295: Copy on an agent reply and on a fenced code block.
test('Copy puts an agent reply or a code block on the clipboard', async ({ page, daemon, project }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await sendChat(page, `markdown ${project}/README.md`);
  const reply = chat(page).locator('[data-slot="message"][data-align="start"]').filter({ hasText: 'Heading two' });
  const code = reply.locator('[data-slot="code-block"]');
  await code.getByRole('button', { name: 'Copy code' }).click();
  await expect.poll(clipboard).toBe('let code = 1;');
  await expect(code.getByRole('button', { name: 'Copied' })).toBeVisible();

  await sendChat(page, 'hello there');
  const hello = chat(page).locator('[data-slot="message"][data-align="start"]').filter({ hasText: 'fake reply: hello there' });
  await hello.getByRole('button', { name: 'Copy message' }).click();
  await expect.poll(clipboard).toBe('fake reply: hello there');
  // Each reply copies its own text, not the latest one.
  await reply.getByRole('button', { name: 'Copy message' }).click();
  await expect.poll(clipboard).toContain('## Heading two');
  expect(await clipboard()).not.toContain('hello there');
});

// #295: without the clipboard API (plain HTTP from another device) Copy
// could do nothing, so it is not offered.
test('without the clipboard API there are no Copy buttons', async ({ page, daemon, project }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => undefined }));
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, `markdown ${project}/README.md`);
  await expect(chat(page).locator('[data-slot="code-block"]')).toBeVisible();
  await expect(chat(page).getByRole('button', { name: /^Copy/ })).toHaveCount(0);
});

test('Stop ends the running turn and the composer works again', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'slow please');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(composer(page)).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Stop' })).toBeHidden();
});

// F6.7: the agent's markdown renders through the in-repo renderer: each block
// as its element, raw HTML only as text, and a file path opening in the pane.
test('agent markdown renders its blocks, keeps raw HTML out, and opens file paths', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const readme = `${project}/README.md`;
  await sendChat(page, `markdown ${readme}`);
  const reply = chat(page).locator('.chat-md').filter({ hasText: 'Heading two' });
  await expect(reply.getByRole('heading', { level: 2, name: 'Heading two' })).toBeVisible();
  await expect(reply.getByRole('listitem')).toHaveText(['first item', 'second item']);
  await expect(reply.getByRole('table')).toBeVisible();
  await expect(reply.getByRole('cell', { name: 'b1' })).toBeVisible();
  await expect(reply.locator('pre code')).toHaveText('let code = 1;');
  const docs = reply.getByRole('link', { name: 'the docs' });
  await expect(docs).toHaveAttribute('href', 'https://example.com/docs');
  await expect(docs).toHaveAttribute('target', '_blank');
  // The agent's raw <b> never becomes an element.
  await expect(reply.locator('b')).toHaveCount(0);
  await expect(reply).toContainText('bold stays text');
  await expect(reply).toContainText('image tag.');
  await expect(reply.locator('img')).toHaveCount(0);
  expect(await page.evaluate(() => (window as { __agentHtmlRan?: number }).__agentHtmlRan)).toBeUndefined();
  // The file path is a link that opens the file in the pane.
  await reply.getByRole('link', { name: readme }).click();
  await expect(page.locator('#panel .pane-view:not([hidden]) .pane-head')).toContainText('README.md');
});

// F6.1: the transcript is the Chat element, each turn a Message, the user's
// on the right and the agent's on the left.
test('each turn is a Message, the user and the agent aligned apart', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'hello there');
  const user = chat(page).locator('[data-slot="message"][data-align="end"]').filter({ hasText: 'hello there' });
  const agent = chat(page)
    .locator('[data-slot="message"][data-align="start"]')
    .filter({ hasText: 'fake reply: hello there' });
  await expect(user).toBeVisible();
  await expect(agent).toBeVisible();
  const userBox = await user.locator('[data-slot="bubble"]').boundingBox();
  const agentBox = await agent.locator('[data-slot="message-content"]').boundingBox();
  expect(userBox && agentBox).toBeTruthy();
  // The user's bubble hugs the right edge; the agent's text starts at the left.
  expect(userBox!.x).toBeGreaterThan(agentBox!.x + 40);
});

// F6.2: the composer is the Prompt Input: a pasted image is an Attachment
// whose uploaded path follows the prompt, and a send during a turn waits in
// the Queue.
test('a pasted image shows as an Attachment and its path follows the prompt', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await composer(page).evaluate((el) => {
    const png = Uint8Array.from(
      atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='),
      (c) => c.charCodeAt(0),
    );
    const data = new DataTransfer();
    data.items.add(new File([png], 'shot.png', { type: 'image/png' }));
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  const attachment = chat(page).locator('[data-slot="attachment"]').filter({ hasText: 'shot.png' });
  await expect(attachment).toBeVisible();
  await sendChat(page, 'look at this');
  await expect(attachment).toHaveCount(0);
  // The agent got the prompt with the uploaded path on its own line after it.
  await expect(chat(page)).toContainText(/fake reply: look at this\s*\/\S+-shot\.png/);
});

// A wide screenshot's thumbnail hugs the right edge like the user's bubble:
// its width is definite (`w-80`), so the zoom button shrink-wraps it instead
// of sizing to the height-capped intrinsic width and centring it.
test('a wide screenshot in a user message hugs the right edge', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await composer(page).evaluate(async (el) => {
    const canvas = document.createElement('canvas');
    canvas.width = 930;
    canvas.height = 482;
    canvas.getContext('2d')!.fillRect(0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
    const data = new DataTransfer();
    data.items.add(new File([blob!], 'shot.png', { type: 'image/png' }));
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await sendChat(page, 'look at this screenshot');
  const user = chat(page).locator('[data-slot="message"][data-align="end"]');
  const bubbleEl = user.filter({ hasText: 'look at this screenshot' }).locator('[data-slot="bubble"]');
  const shotEl = user.locator('img.chat-user-image');
  // boundingBox() doesn't wait: measure once both are drawn and the image has its size.
  await expect(bubbleEl).toBeVisible();
  await expect(shotEl).toBeVisible();
  await expect.poll(() => shotEl.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  const bubble = await bubbleEl.boundingBox();
  const shot = await shotEl.boundingBox();
  expect(bubble && shot).toBeTruthy();
  expect(Math.abs(shot!.x + shot!.width - (bubble!.x + bubble!.width))).toBeLessThanOrEqual(2);
});

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('an image picked with the paperclip or dropped on the page is an Attachment', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const chooser = page.waitForEvent('filechooser');
  await chat(page).getByRole('button', { name: 'Attach images' }).click();
  await (await chooser).setFiles({ name: 'picked.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') });
  await expect(chat(page).getByRole('button', { name: 'Remove picked.png' })).toBeVisible();

  await page.evaluate((b64) => {
    const png = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const data = new DataTransfer();
    data.items.add(new File([png], 'dropped.png', { type: 'image/png' }));
    window.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
  }, PNG);
  await expect(chat(page).getByRole('button', { name: 'Remove dropped.png' })).toBeVisible();

  // Remove takes one away; the other goes with the prompt.
  await chat(page).getByRole('button', { name: 'Remove picked.png' }).click();
  await expect(chat(page).getByRole('button', { name: 'Remove picked.png' })).toHaveCount(0);
  await sendChat(page, 'two images');
  await expect(chat(page)).toContainText(/fake reply: two images\s*\/\S+-dropped\.png/);
  await expect(chat(page)).not.toContainText('picked.png');
});

test('a message sent while a turn runs waits in the Queue, then goes', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'slow please');
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  await sendChat(page, 'queued one');
  const queue = chat(page).getByRole('region', { name: 'Queue' });
  await expect(queue).toContainText('1 queued');
  await expect(queue).toContainText('queued one');
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(chat(page)).toContainText('fake reply: queued one');
  await expect(queue).toHaveCount(0);
});

// F6.3: a tool call is a Tool element: its name and status, collapsed, with
// the output inside.
test('a tool call shows as a collapsed Tool with name, status and output', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'tools please');
  const group = chat(page).getByRole('button', { name: '1 operation', exact: true });
  const groupLine = group.locator('[data-slot="trace-line"]');
  await expect(group).toHaveAttribute('aria-expanded', 'false');
  // Collapsed, the group still shows that a call is running.
  await expect(groupLine).toHaveAttribute('data-status', 'running');
  await group.click();
  const tool = chat(page).getByRole('button', { name: /Read/ });
  await expect(tool).toContainText('in progress');
  await expect(chat(page)).toContainText('tools done');
  await expect(tool).toContainText('completed');
  await expect(tool).not.toContainText('in progress');
  // The update is the same call: still one operation, no longer running.
  await expect(group).toHaveAttribute('aria-expanded', 'true');
  await expect(groupLine).not.toHaveAttribute('data-status', 'running');
  await expect(tool).toHaveAttribute('aria-expanded', 'false');
  await expect(chat(page).getByText('tool output text')).toBeHidden();
  await tool.click();
  await expect(chat(page).getByText('tool output text')).toBeVisible();
  await expect(chat(page).getByText('cat notes.txt')).toBeVisible();
});

// #295: an update that resends a call's content replaces it, so the output
// shows once (ACP: `content` on `tool_call_update` replaces the array).
test("a tool call's resent content shows once", async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'streamed tool please');
  await expect(chat(page)).toContainText('streamed tool done');
  await chat(page).getByRole('button', { name: '1 operation', exact: true }).click();
  await chat(page).getByRole('button', { name: /Run/ }).click();
  await expect(chat(page).getByText('stream line 2')).toBeVisible();
  const text = await chat(page).innerText();
  expect(text.split('stream line 1').length - 1).toBe(1);
});

// #279: consecutive tool calls fold into one "N operations" row, and text
// between calls starts a new group. Each call keeps its own collapsed row.
test('consecutive tool calls fold into an N operations group', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'ops please');
  await expect(chat(page)).toContainText('ops done');
  const three = chat(page).getByRole('button', { name: '3 operations', exact: true });
  const one = chat(page).getByRole('button', { name: '1 operation', exact: true });
  const row = (name: string) => chat(page).getByRole('button', { name: new RegExp(`^${name}`) });
  await expect(three).toHaveAttribute('aria-expanded', 'false');
  await expect(one).toHaveAttribute('aria-expanded', 'false');
  for (const name of ['Read', 'Grep', 'List', 'Write']) await expect(row(name)).toHaveCount(0);

  await three.click();
  await expect(three).toHaveAttribute('aria-expanded', 'true');
  await expect(row('Write')).toHaveCount(0);
  for (const [n, name] of ['Read', 'Grep', 'List'].entries()) {
    const output = chat(page).getByText(`op ${n + 1} output`);
    await expect(row(name)).toHaveAttribute('aria-expanded', 'false');
    await expect(output).toBeHidden();
    await row(name).click();
    await expect(output).toBeVisible();
  }

  await one.click();
  await row('Write').click();
  await expect(chat(page).getByText('op 4 output')).toBeVisible();
});

// F6.6: thinking is a Reasoning element and a plan update a Plan.
test('agent thinking and a plan update show as Reasoning and Plan', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'think please');
  await expect(chat(page)).toContainText('thinking done');
  const reasoning = chat(page).getByRole('button', { name: 'Thought' });
  await expect(reasoning).toHaveAttribute('aria-expanded', 'false');
  await expect(chat(page).getByText('pondering the problem')).toBeHidden();
  await reasoning.click();
  await expect(chat(page).getByText('pondering the problem')).toBeVisible();
  const plan = chat(page).getByRole('button', { name: /Plan/ });
  await expect(plan).toContainText('1 of 2 done');
  await expect(chat(page).getByText('Step one')).toBeVisible();
  await expect(chat(page).getByText('Step two')).toBeVisible();
});

// F6.8: a long streaming reply keeps the view at the bottom, until the user
// scrolls up; then it stays where they put it.
test('a long reply keeps the Chat at the bottom unless the user scrolled up', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const viewport = chat(page).locator('[data-slot="scroll-area-viewport"]');
  const gap = () => viewport.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop);
  const end = chat(page).getByText('long reply end');
  await sendChat(page, 'long please');
  // At two points mid-stream the view follows the end, each read well before
  // the reply ends: within the line or two that land between frames (a line
  // is about 28px), where a scroller that only caught up at turn end would be
  // hundreds of pixels behind.
  for (const line of ['long line 30', 'long line 70']) {
    await expect(chat(page)).toContainText(line);
    expect(await gap()).toBeLessThan(60);
    await expect(end).toHaveCount(0);
  }
  // The user scrolls up while the reply still streams; more lines arrive and
  // the view stays where they put it.
  await viewport.evaluate((el) => {
    el.dispatchEvent(new WheelEvent('wheel', { deltaY: -400, bubbles: true }));
    el.scrollTop = 0;
  });
  await expect(end).toHaveCount(0);
  await expect(end).toHaveCount(1, { timeout: 15_000 });
  expect(await viewport.evaluate((el) => el.scrollTop)).toBeLessThan(40);
  // The scroll button takes them back to the bottom.
  await chat(page).getByRole('button', { name: 'Scroll to end' }).click();
  await expect.poll(gap).toBeLessThan(8);
});

// F3.2: a streaming reply grows in place. The message's root and the blocks
// that are already finished keep their elements while later deltas arrive:
// neither the message nor its Markdown is mounted again on each flush.
test('a streaming Markdown reply keeps its message and finished blocks mounted', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  // The launch turn has ended, so its reply is not part of the next one.
  await expect(chat(page)).toContainText('fake reply: Say hello');
  await expect(chat(page).getByRole('button', { name: 'Stop' })).toBeHidden();
  // Two sections, each a heading, a paragraph, a list and a fenced code
  // block, in about 30 deltas 100 ms apart.
  await sendChat(page, 'long please count=20 delay=100 md');
  const reply = chat(page).locator('.chat-md').filter({ hasText: 'Section 1' });
  const heading = reply.getByRole('heading', { level: 2, name: 'Section 1' });
  await expect(heading).toBeVisible();
  await expect(reply).not.toContainText('long reply end');
  const list = reply.getByRole('list').first();
  const code = reply.locator('pre').first();
  await expect(code).toBeVisible();
  await reply.evaluate((el) => el.setAttribute('data-probe', 'root'));
  await heading.evaluate((el) => el.setAttribute('data-probe', 'heading'));
  await list.evaluate((el) => el.setAttribute('data-probe', 'list'));
  await code.evaluate((el) => el.setAttribute('data-probe', 'code'));
  // Marked mid-stream: the reply is still coming.
  await expect(chat(page).getByRole('button', { name: 'Stop' })).toBeVisible();
  await expect(reply).not.toContainText('long reply end');

  await expect(reply).toContainText('long reply end', { timeout: 15_000 });
  await expect(reply).toHaveAttribute('data-probe', 'root');
  await expect(heading).toHaveAttribute('data-probe', 'heading');
  await expect(list).toHaveAttribute('data-probe', 'list');
  await expect(code).toHaveAttribute('data-probe', 'code');
  // And the whole reply rendered as Markdown.
  await expect(reply.getByRole('heading', { level: 2 })).toHaveText(['Section 1', 'Section 2']);
  await expect(reply.getByRole('listitem')).toHaveText([
    'first point of 1',
    'second point of 1',
    'third point of 1',
    'first point of 2',
    'second point of 2',
    'third point of 2',
  ]);
  await expect(reply.locator('pre code')).toHaveText([
    'def section_1():\n    return 1\n\nprint(section_1())',
    'def section_2():\n    return 2\n\nprint(section_2())',
  ]);
  await expect(reply.locator('strong').first()).toHaveText('bold');
});

// F2: the daemon merges an agent's deltas into 50 ms batches, so a reply of
// 100 one-word deltas, 5 ms apart, still renders in full and in order, while
// the history holds a few merged text_deltas for it rather than 100.
test('a reply of many small deltas renders in full and is stored as a few merged ones', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await sendChat(page, 'long please count=100 delay=5 unit=word');
  const words = Array.from({ length: 100 }, (_, n) => `w${n + 1}`).join(' ');
  await expect(chat(page)).toContainText(`${words} long reply end`, { timeout: 15_000 });

  const id = await card(page, 'Say hello').getAttribute('data-id');
  const res = await page.request.get(`${daemon.baseUrl}/api/sessions/${id}/chat`, {
    headers: { Authorization: `Bearer ${daemon.token}` },
  });
  const { messages } = (await res.json()) as { messages: { type: string; text?: string }[] };
  const turn = messages.slice(messages.findLastIndex((m) => m.type === 'user_text') + 1);
  const deltas = turn.filter((m) => m.type === 'text_delta');
  expect(deltas.map((m) => m.text).join('')).toBe(`${words} long reply end`);
  expect(deltas.length).toBeGreaterThanOrEqual(2);
  expect(deltas.length).toBeLessThanOrEqual(30);
});

// F3.1, F3.2, F3.3, F3.5: the dialog has a "Reasoning" radio group beside the
// model list, with the agent's own levels for the model it runs. The fake names
// its effort option `reasoning_effort` (as Codex does), so a page that wrote to
// a guessed id would fail. Picking a level changes the button, not the dialog.
test('the Reasoning group lists the agent levels, sets one and follows the model', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model', exact: true });
  await expect(model).toContainText('Fast Medium');
  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  const levels = dialog.getByRole('radiogroup', { name: 'Reasoning' });

  // F3.1: the agent's levels, in its order and names, the current one checked;
  // the heading says whose levels they are.
  await expect(levels.getByRole('radio')).toHaveText(['Low', 'Medium', 'High', 'Extra high']);
  await expect(levels.getByRole('radio', { name: 'Medium', exact: true })).toBeChecked();
  await expect(levels.getByRole('radio', { name: 'High', exact: true })).not.toBeChecked();
  await expect(dialog.getByRole('heading', { name: /Reasoning/ })).toContainText('Fast');

  // F3.2: the write names the effort option's own id and the level's value; the
  // button shows the level's name; the dialog stays open on it.
  const written = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/chat/config'));
  await levels.getByRole('radio', { name: 'High', exact: true }).click();
  expect((await written).postDataJSON()).toEqual({ configId: 'reasoning_effort', value: 'high' });
  await expect(model).toContainText('Fast High');
  await expect(levels.getByRole('radio', { name: 'High', exact: true })).toBeChecked();
  await expect(dialog).toBeVisible();

  // The agent holds it, and the dialog shows the agent's level on reopening.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('reasoning_effort=high');
  await model.click();
  await expect(levels.getByRole('radio', { name: 'High', exact: true })).toBeChecked();

  // F3.5: ArrowDown moves focus to the next level and checks it, one at a time
  // from the top of the list, and the level it leaves is no longer checked.
  const radio = (name: string) => levels.getByRole('radio', { name, exact: true });
  await radio('Low').click();
  await expect(model).toContainText('Fast Low');
  await page.keyboard.press('ArrowDown');
  await expect(radio('Medium')).toBeFocused();
  await expect(radio('Medium')).toBeChecked();
  await expect(radio('Low')).not.toBeChecked();
  await expect(model).toContainText('Fast Medium');
  await page.keyboard.press('ArrowDown');
  await expect(radio('High')).toBeFocused();
  await expect(radio('High')).toBeChecked();
  await expect(radio('Medium')).not.toBeChecked();
  await expect(model).toContainText('Fast High');

  // F3.3: another model brings its own levels, and the heading names it.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await model.click();
  await dialog.getByRole('option', { name: 'Smart' }).click();
  await expect(dialog).toBeHidden();
  await expect(model).toContainText('Smart Standard');
  await model.click();
  await expect(levels.getByRole('radio')).toHaveText(['Standard', 'Extended thinking']);
  await expect(levels.getByRole('radio', { name: 'Standard', exact: true })).toBeChecked();
  await expect(dialog.getByRole('heading', { name: /Reasoning/ })).toContainText('Smart');
});

// F3.5 against an agent that answers slowly: arrow keys pressed faster than the
// agent replies keep the checked level under the focused one, and the last
// level is the one the agent holds.
test('Reasoning arrow keys pressed faster than the agent answers end on the last level', async ({
  page,
  daemon,
  project,
}) => {
  await page.route('**/api/sessions/*/chat/config', async (route) => {
    if (route.request().method() === 'POST') await new Promise((done) => setTimeout(done, 600));
    await route.continue();
  });
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model', exact: true });
  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  const radio = (name: string) =>
    dialog.getByRole('radiogroup', { name: 'Reasoning' }).getByRole('radio', { name, exact: true });
  await radio('Low').click();
  await expect(model).toContainText('Fast Low');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  // Focus is on High while the agent is still answering: High is the one checked.
  await expect(radio('High')).toBeFocused();
  await expect(radio('High')).toBeChecked();
  await expect(model).toContainText('Fast High');
  await expect(radio('Medium')).not.toBeChecked();
  await page.keyboard.press('Escape');
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('reasoning_effort=high');
});

// F3.4: an agent that advertises no effort option gets no Reasoning column.
test('an agent with no effort option shows no Reasoning column', async ({ page, daemon, project }) => {
  await openCardWith(page, daemon, project, 'Models only', 'fake-agent --profile models-only');
  await chat(page).getByRole('button', { name: 'Model' }).click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  await expect(dialog.getByRole('option').first()).toBeVisible();
  await expect(dialog.getByRole('radiogroup')).toHaveCount(0);
  await expect(dialog.getByText('Reasoning')).toHaveCount(0);
});

// F4.1 to F4.4, F4.6, F4.7: the bottom bar of the model dialog. A speed option
// is a Standard | Fast radio group (`off` | `on`), an ultracode option a switch
// named after it; each write names the option's own id, and each control's
// `title` is the description the agent sent. "Smart" has no `fast` option.
test('the bottom bar picks Standard or Fast and turns Ultracode on and off', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  const model = chat(page).getByRole('button', { name: 'Model', exact: true });
  await model.click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  const speed = dialog.getByRole('radiogroup', { name: 'Speed' });
  const ultracode = dialog.getByRole('switch', { name: 'Ultracode' });
  const write = () => page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/chat/config'));

  // F4.1: Standard | Fast, the agent's value (`off`) checked. F4.3: the switch, off.
  await expect(speed.getByRole('radio')).toHaveText(['Standard', 'Fast']);
  await expect(speed.getByRole('radio', { name: 'Standard', exact: true })).toBeChecked();
  await expect(speed.getByRole('radio', { name: 'Fast', exact: true })).not.toBeChecked();
  await expect(ultracode).not.toBeChecked();
  // F4.7: the agent's descriptions are the controls' titles.
  await expect(speed).toHaveAttribute('title', 'About 2.5x faster output at a higher price');
  await expect(ultracode).toHaveAttribute('title', 'Spends extra effort on hard problems');

  // F4.2: Fast writes `on` to the speed option's id; the dialog stays open on it.
  let written = write();
  await speed.getByRole('radio', { name: 'Fast', exact: true }).click();
  expect((await written).postDataJSON()).toEqual({ configId: 'fast', value: 'on' });
  await expect(speed.getByRole('radio', { name: 'Fast', exact: true })).toBeChecked();
  await expect(dialog).toBeVisible();
  // F4.4: flipping the switch writes `on` to the ultracode option's id.
  written = write();
  await ultracode.click();
  expect((await written).postDataJSON()).toEqual({ configId: 'ultracode', value: 'on' });
  await expect(ultracode).toBeChecked();

  // The agent holds both, and the dialog shows the agent's values on reopening.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await sendChat(page, 'which config');
  await expect(chat(page)).toContainText('fast=on ultracode=on');
  await model.click();
  await expect(speed.getByRole('radio', { name: 'Fast', exact: true })).toBeChecked();
  await expect(ultracode).toBeChecked();

  // F4.2: Standard writes `off`. F4.4: flipping back writes `off`.
  written = write();
  await speed.getByRole('radio', { name: 'Standard', exact: true }).click();
  expect((await written).postDataJSON()).toEqual({ configId: 'fast', value: 'off' });
  await expect(speed.getByRole('radio', { name: 'Standard', exact: true })).toBeChecked();
  written = write();
  await ultracode.click();
  expect((await written).postDataJSON()).toEqual({ configId: 'ultracode', value: 'off' });
  await expect(ultracode).not.toBeChecked();
  // The agent holds both `off`s too, not only the page.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await sendChat(page, 'which config again');
  await expect(chat(page)).toContainText('fast=off ultracode=off');
  await model.click();

  // The bar sits under the model list and the Reasoning column.
  const list = (await dialog.getByRole('listbox').boundingBox())!;
  const bar = (await speed.boundingBox())!;
  expect(bar.y).toBeGreaterThanOrEqual(list.y + list.height);

  // F4.6: "Smart" has no `fast`: the Standard | Fast group is gone, Ultracode stays.
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await model.click();
  await dialog.getByRole('option', { name: 'Smart' }).click();
  await expect(dialog).toBeHidden();
  await expect(model).toContainText('Smart');
  await model.click();
  await expect(ultracode).toBeVisible();
  await expect(dialog.getByRole('radiogroup', { name: 'Speed' })).toHaveCount(0);
  await expect(dialog.getByRole('radio', { name: 'Fast', exact: true })).toHaveCount(0);
});

// F4.5: an agent that advertises neither option gets neither control.
test('an agent with no speed or ultracode option shows neither in the bottom bar', async ({
  page,
  daemon,
  project,
}) => {
  await openCardWith(page, daemon, project, 'Models only', 'fake-agent --profile models-only');
  await chat(page).getByRole('button', { name: 'Model' }).click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  await expect(dialog.getByRole('option').first()).toBeVisible();
  await expect(dialog.getByRole('radiogroup', { name: 'Speed' })).toHaveCount(0);
  await expect(dialog.getByRole('radio', { name: 'Fast', exact: true })).toHaveCount(0);
  await expect(dialog.getByRole('switch', { name: 'Ultracode' })).toHaveCount(0);
});

// On a narrow screen the Model dialog fits the viewport: Reasoning moves under
// the model list as a row, so no level is cut off at the screen's edge.
test('the Model dialog fits a phone-width screen with Reasoning under the list', async ({
  page,
  daemon,
  project,
}) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await page.setViewportSize({ width: 390, height: 844 });
  await chat(page).getByRole('button', { name: 'Model', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  await expectInViewport(page, dialog);
  const reasoning = dialog.getByRole('radiogroup', { name: 'Reasoning' });
  await expect(reasoning).toHaveAttribute('aria-orientation', 'horizontal');
  for (const level of await reasoning.getByRole('radio').all()) await expectInViewport(page, level);
  const list = await dialog.getByRole('listbox').boundingBox();
  const levels = await reasoning.boundingBox();
  expect(levels!.y).toBeGreaterThanOrEqual(list!.y + list!.height);
  await expect(dialog.getByRole('switch', { name: 'Ultracode' })).toBeInViewport({ ratio: 1 });
  // A pick still works there.
  await reasoning.getByRole('radio', { name: 'High', exact: true }).click();
  await expect(chat(page).getByRole('button', { name: 'Model', exact: true })).toContainText('High');
});

// On a touch phone the dialog opens without focusing the search field, so no
// on-screen keyboard covers the models.
test('the Model dialog on a touch phone does not focus the search field', async ({ page, daemon, project }) => {
  await openApp(page, daemon);
  await openUiCard(page, project, 'Say hello');
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await expect.poll(() => page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
  await chat(page).getByRole('button', { name: 'Model', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Model' });
  await expect(dialog).toBeFocused();
  await expect(dialog.getByRole('combobox', { name: 'Search models' })).not.toBeFocused();
  await expect(dialog.getByRole('option', { name: 'Smart' })).toBeVisible();
});
