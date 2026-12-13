// New card's agent picker: agents on the left, the models each one reported on
// the right, and a TUI | GUI switch at the bottom. Models come from what the
// chat's Model picker last saw for that agent (`agentModels` in settings); a
// TUI command takes the pick through `{model}`, a GUI card's agent starts on it.
// The GUI agent is the fake ACP binary (`fake-agent` on PATH).
import type { Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { dropSessions, expect, openApp, setOnboarded, TEST_PROVIDERS, test } from './fixture.ts';
import { openCompose, pickAgent } from './helpers/new-card.ts';

const FAKE = { name: 'Fake ACP', command: 'true --model {model} {prompt}', resume: '', acp: 'fake-agent' };
const REPORTED = [
  { id: 'fast', name: 'Fast' },
  { id: 'smart', name: 'Smart' },
];

const auth = (daemon: Daemon) => ({ Authorization: `Bearer ${daemon.token}` });
const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });
const agentButton = (page: Page) => page.locator('#new-card').getByRole('button', { name: 'Agent' });
const picker = (page: Page) => page.locator('[aria-label="Agent and model"]');

async function settings(page: Page, daemon: Daemon): Promise<Record<string, unknown>> {
  return (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: auth(daemon) })).json();
}

async function putSettings(page: Page, daemon: Daemon, extra: Record<string, unknown>): Promise<void> {
  const now = await settings(page, daemon);
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers: auth(daemon),
    data: { ...now, ...extra },
  });
  expect(put.status()).toBe(204);
}

async function openBoard(page: Page, daemon: Daemon): Promise<void> {
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
}

async function session(page: Page, daemon: Daemon, name: string) {
  const id = await card(page, name).getAttribute('data-id');
  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers: auth(daemon) });
  const all = (await list.json()) as { id: string; mode: string; agent_command: string | null }[];
  return all.find((s) => s.id === id);
}

test.beforeEach(async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await putSettings(page, daemon, {
    providers: [...TEST_PROVIDERS, FAKE],
    agentModels: { 'Fake ACP': { models: REPORTED, at: Date.now() - 3 * 60_000 } },
    agentModel: {},
  });
});

test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

test('the agent picker lists the agents, the models each reported and a TUI | GUI switch', async ({
  page,
  daemon,
  project,
}) => {
  await openBoard(page, daemon);
  await openCompose(page, project, 'Backlog');
  await agentButton(page).click();

  const agents = picker(page).getByRole('radiogroup', { name: 'Agent' });
  await expect(agents.getByRole('radio')).toHaveText(['true', 'touch launched', 'touch dragged', 'Fake ACP']);
  await agents.getByRole('radio', { name: 'Fake ACP' }).click();
  await expect(picker(page).getByRole('option')).toHaveText([/^Default/, 'Fast', 'Smart']);
  await expect(picker(page)).toContainText('Models as Fake ACP reported them 3 min ago');
  const mode = picker(page).getByRole('radiogroup', { name: 'Mode' });
  await expect(mode.getByRole('radio', { name: 'GUI' })).toBeEnabled();

  // An agent with no `{model}` in its command and no ACP command offers only
  // its default, and no GUI.
  await agents.getByRole('radio', { name: 'true', exact: true }).click();
  await expect(picker(page).getByRole('option')).toHaveText([/^Default/]);
  await expect(mode.getByRole('radio', { name: 'GUI' })).toBeDisabled();

  await page.keyboard.press('Escape');
  await expect(agentButton(page)).toContainText('true');
  await expect(agentButton(page)).toContainText('Default');
  await expect(agentButton(page)).toContainText('TUI');
});

test("a TUI card's command carries the picked model, and Default leaves the flag out", async ({
  page,
  daemon,
  project,
}) => {
  await openBoard(page, daemon);
  await openCompose(page, project, 'Backlog');
  const dialog = page.locator('#new-card');
  await dialog.locator('textarea[name="prompt"]').fill('Picked smart');
  await pickAgent(page, 'Fake ACP', 'TUI');
  await agentButton(page).click();
  await picker(page).getByRole('option', { name: 'Smart' }).click();
  await expect(picker(page)).toBeHidden();
  await expect(agentButton(page)).toContainText('Smart');
  await dialog.getByRole('button', { name: 'Create card' }).click();
  await expect(card(page, 'Picked smart')).toBeVisible();
  expect((await session(page, daemon, 'Picked smart'))?.agent_command).toContain('true --model smart');

  // The pick is remembered for that agent: New card opens on it next time.
  await expect
    .poll(async () => (await settings(page, daemon)).agentModel)
    .toEqual({ 'Fake ACP': 'smart' });
  await openCompose(page, project, 'Backlog');
  await expect(agentButton(page)).toContainText('Smart');

  await dialog.locator('textarea[name="prompt"]').fill('Picked default');
  await agentButton(page).click();
  await picker(page).getByRole('option', { name: /^Default/ }).click();
  await dialog.getByRole('button', { name: 'Create card' }).click();
  await expect(card(page, 'Picked default')).toBeVisible();
  const command = (await session(page, daemon, 'Picked default'))?.agent_command ?? '';
  expect(command).toMatch(/^true /);
  expect(command).not.toContain('--model');
  expect(command).not.toContain('{model}');
});

test("a GUI card's agent starts on the model picked in New card", async ({ page, daemon, project }) => {
  await openBoard(page, daemon);
  await openCompose(page, project, 'In progress');
  const dialog = page.locator('#new-card');
  await dialog.locator('textarea[name="prompt"]').fill('Smart chat');
  await pickAgent(page, 'Fake ACP', 'GUI');
  await agentButton(page).click();
  await picker(page).getByRole('option', { name: 'Smart' }).click();
  await expect(agentButton(page)).toContainText('Smart');
  await expect(agentButton(page)).toContainText('GUI');
  await dialog.getByRole('button', { name: 'Create card' }).click();
  await expect(dialog).toBeHidden();
  expect((await session(page, daemon, 'Smart chat'))?.mode).toBe('ui');

  await card(page, 'Smart chat').click();
  const chat = page.getByRole('region', { name: 'Chat' });
  await expect(chat.getByRole('button', { name: 'Model' })).toContainText('Smart');
});

test("opening a GUI card's chat records the models its agent offers", async ({ page, daemon, project }) => {
  await putSettings(page, daemon, { agentModels: {} });
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers: auth(daemon),
    data: { cwd: project, mode: 'ui', prompt: 'Record models', acp_command: FAKE.acp },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  const moved = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers: auth(daemon),
    data: { status: 'in_progress', source: 'user' },
  });
  expect(moved.status()).toBe(200);
  await openApp(page, daemon);
  if (!(await card(page, 'Record models').isVisible())) await page.locator('#board-btn').click();
  await card(page, 'Record models').click();
  await expect(page.getByRole('region', { name: 'Chat' }).getByRole('button', { name: 'Model' })).toContainText(
    'Fast',
  );

  await expect
    .poll(async () => {
      const known = (await settings(page, daemon)).agentModels as Record<string, { models: { id: string }[] }>;
      return known['Fake ACP']?.models.map((m) => m.id);
    })
    .toEqual(['fast', 'smart', 'claude-sonnet-4-5', 'gpt-5']);
});
