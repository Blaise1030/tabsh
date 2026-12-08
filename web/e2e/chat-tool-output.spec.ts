// Tool output over 2 KiB is not in the replay: the daemon sends a stand-in
// (`{"tabsh_elided": {"at": "<epoch>:<n>"}}`) and the page fetches the output
// when the user opens that row. The transcript is written straight to the
// card's JSONL, shaped as the daemon records it (`src/chat/normalize.rs`).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Page, Route } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { dropSessions, expect, openApp, setOnboarded, test } from './fixture.ts';

const chat = (page: Page) => page.getByRole('region', { name: 'Chat' });

test.beforeEach(async ({ page, daemon }) => setOnboarded(page, daemon, true));
test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

const SID = 'fake-session-1';
// Looks like markup: it must show as text (X6.4).
const SCRIPT = '<script>window.__pwned = 1</script><img src=x onerror="window.__pwned = 2">';
const BIG_TEXT = `big output start ${SCRIPT} ${'filler '.repeat(500)}big output end`;
const SMALL_TEXT = 'small output text';

const text = (t: string) => ({ type: 'content', content: { type: 'text', text: t } });
const call = (type: string, tool_call: Record<string, unknown>) => ({ type, session_id: SID, tool_call });

// A finished UI card: one turn with three tool calls (one group), a big
// output with text, a small one, and a big one with no text (a diff).
const HISTORY = [
  { type: 'user_text', session_id: SID, text: 'seeded prompt' },
  call('tool_call', {
    toolCallId: 'big',
    title: 'Read',
    status: 'completed',
    rawInput: { command: 'cat big.txt', cwd: '/work' },
    content: [text(BIG_TEXT)],
  }),
  call('tool_call', { toolCallId: 'small', title: 'List', status: 'completed', content: [text(SMALL_TEXT)] }),
  call('tool_call', {
    toolCallId: 'none',
    title: 'Grep',
    status: 'completed',
    rawInput: { command: 'grep nothing' },
    content: [{ type: 'diff', path: 'a.txt', oldText: 'a'.repeat(3000), newText: 'b'.repeat(3000) }],
  }),
  { type: 'text_delta', session_id: SID, text: 'seeded reply end' },
  { type: 'turn_end', session_id: SID, stop_reason: 'end_turn' },
];

async function seededCard(
  page: Page,
  daemon: Daemon,
  project: string,
  history: unknown[] = HISTORY,
  name = 'Tool output card',
): Promise<string> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { cwd: project, mode: 'ui', prompt: name, acp_command: 'fake-agent' },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  const moved = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers,
    data: { status: 'completed', source: 'user' },
  });
  expect(moved.status()).toBe(200);
  mkdirSync(path.join(daemon.dir, 'chats'), { recursive: true });
  writeFileSync(path.join(daemon.dir, 'chats', `${id}.jsonl`), `${history.map((c) => JSON.stringify(c)).join('\n')}\n`);
  return id;
}

async function openCard(page: Page, daemon: Daemon, name = 'Tool output card', last = 'seeded reply end') {
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await page.locator('#board .board-card').filter({ hasText: name }).click();
  await expect(chat(page)).toContainText(last);
}

// What a fresh connection to the card's stream is sent, as the data of each
// chunk by its id: read until the turn ends, then hang up.
async function replayed(page: Page, daemon: Daemon, id: string): Promise<{ id: string; data: any }[]> {
  return page.evaluate(
    async ({ base, token, id }) => {
      const ac = new AbortController();
      const res = await fetch(`${base}/api/sessions/${id}/chat/stream`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: ac.signal,
      });
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      const frames: { id: string; data: any }[] = [];
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split('\n\n');
        buf = parts.pop() ?? '';
        for (const part of parts) {
          const idLine = part.split('\n').find((l) => l.startsWith('id:'));
          const dataLine = part.split('\n').find((l) => l.startsWith('data:'));
          if (idLine && dataLine) frames.push({ id: idLine.slice(3).trim(), data: JSON.parse(dataLine.slice(5)) });
        }
        if (frames.some((f) => f.data.type === 'turn_end')) break;
      }
      ac.abort();
      return frames;
    },
    { base: daemon.baseUrl, token: daemon.token, id },
  );
}

test('a big tool output is fetched when its row opens, a small one is already there', async ({ page, daemon, project }) => {
  const id = await seededCard(page, daemon, project);
  const outputRequests: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/chat/output')) outputRequests.push(req.url());
  });
  // Hold the answer, to see the row wait.
  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/chat/output?*', async (route) => {
    await gate;
    await route.continue();
  });
  await openCard(page, daemon);

  // The replay: the big output's chunks hold a stand-in naming their own ids, the small one is whole.
  const frames = await replayed(page, daemon, id);
  const epoch = frames[0]!.id.split(':')[0];
  const big = frames.find((f) => f.data.tool_call?.toolCallId === 'big')!;
  const small = frames.find((f) => f.data.tool_call?.toolCallId === 'small')!;
  const none = frames.find((f) => f.data.tool_call?.toolCallId === 'none')!;
  expect(big.data.tool_call.content).toEqual({ tabsh_elided: { at: big.id } });
  expect(big.id).toBe(`${epoch}:2`);
  expect(big.data.tool_call.rawInput).toEqual({ command: 'cat big.txt', cwd: '/work' });
  expect(none.data.tool_call.content).toEqual({ tabsh_elided: { at: none.id } });
  expect(small.data.tool_call.content).toEqual([text(SMALL_TEXT)]);
  expect(frames.length).toBe(HISTORY.length);

  await chat(page).getByRole('button', { name: '3 operations', exact: true }).click();
  const row = (name: string) => chat(page).getByRole('button', { name: new RegExp(`^${name}`) });

  // The small row opens with no request.
  await row('List').click();
  await expect(chat(page).getByText(SMALL_TEXT)).toBeVisible();
  expect(outputRequests).toEqual([]);

  // The big row shows its command and "Loading output…", then its output as text.
  await row('Read').click();
  const body = chat(page).locator('pre').filter({ hasText: 'cat big.txt' });
  await expect(body).toContainText('Loading output…');
  await expect(body).toContainText('cwd: /work');
  await expect(body).not.toContainText('big output start');
  release();
  await expect(body).toContainText('big output end');
  await expect(body).not.toContainText('Loading output…');
  await expect(body).toContainText(SCRIPT); // shown as text, not parsed as markup
  expect(await page.evaluate(() => (globalThis as { __pwned?: number }).__pwned)).toBeUndefined();
  expect(await body.locator('script, img').count()).toBe(0);
  expect(outputRequests).toEqual([expect.stringContaining(`at=${encodeURIComponent(big.id)}`)]);

  // A big output with no text still opens, and says so (X2.3).
  await row('Grep').click();
  const none$ = chat(page).locator('pre').filter({ hasText: 'grep nothing' });
  await expect(none$).toContainText('No output.');
  expect(outputRequests.length).toBe(2);

  // The full history is as it was: every chunk whole.
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const res = await page.request.get(`${daemon.baseUrl}/api/sessions/${id}/chat`, { headers });
  const history = (await res.json()) as { messages: unknown[] };
  expect(history.messages).toEqual(HISTORY);
  expect(JSON.stringify(history)).not.toContain('tabsh_elided');
});

// X2.1: one request per distinct `at` among a row's stand-ins, not one per field.
test('a row with stand-ins at two chunks asks for both, and at one chunk asks once', async ({ page, daemon, project }) => {
  const RAW = `raw output ${'r'.repeat(3000)} raw end`;
  const history = [
    { type: 'user_text', session_id: SID, text: 'two places' },
    // `content` and `rawOutput` over 2 KiB in the same chunk: one `at`.
    call('tool_call', { toolCallId: 'same', title: 'Read', status: 'completed', content: [text(BIG_TEXT)], rawOutput: RAW }),
    // `content` in one chunk, `rawOutput` in a later one: two `at`s.
    call('tool_call', { toolCallId: 'apart', title: 'Grep', status: 'in_progress', content: [text(BIG_TEXT)] }),
    call('tool_call_update', { toolCallId: 'apart', status: 'completed', rawOutput: RAW }),
    { type: 'text_delta', session_id: SID, text: 'two places done' },
    { type: 'turn_end', session_id: SID, stop_reason: 'end_turn' },
  ];
  await seededCard(page, daemon, project, history, 'Two places card');
  const asked: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/chat/output')) asked.push(decodeURIComponent(req.url().split('at=')[1]!));
  });
  await openCard(page, daemon, 'Two places card', 'two places done');
  await chat(page).getByRole('button', { name: '2 operations', exact: true }).click();

  await chat(page).getByRole('button', { name: /^Read/ }).click();
  await expect(chat(page).getByText('raw end')).toBeVisible();
  expect(asked.length).toBe(1);
  const [same] = asked;

  await chat(page).getByRole('button', { name: /^Grep/ }).click();
  await expect.poll(() => asked.length).toBe(3);
  const [first, second] = asked.slice(1);
  expect(new Set([same, first, second]).size).toBe(3);
  // `rawOutput` is the row's output when it is text.
  await expect(chat(page).getByText('raw end').nth(1)).toBeVisible();
});

// X2.4: what was fetched is kept: a row closed and opened again, or its group,
// sends no second request.
test('a fetched row shows its output again with no second request, also after its group closes', async ({
  page,
  daemon,
  project,
}) => {
  await seededCard(page, daemon, project);
  const asked: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/chat/output')) asked.push(req.url());
  });
  await openCard(page, daemon);
  const group = chat(page).getByRole('button', { name: '3 operations', exact: true });
  const row = chat(page).getByRole('button', { name: /^Read/ });
  const body = () => chat(page).locator('pre').filter({ hasText: 'cat big.txt' });

  await group.click();
  await row.click();
  await expect(body()).toContainText('big output end');
  expect(asked.length).toBe(1);

  // The row closed and opened again.
  await row.click();
  await expect(body()).toHaveCount(0);
  await row.click();
  await expect(body()).toContainText('big output end');
  await expect(body()).not.toContainText('Loading output…');

  // The group closed and opened again, which mounts its rows anew.
  await group.click();
  await expect(row).toHaveCount(0);
  await group.click();
  await row.click();
  await expect(body()).toContainText('big output end');
  await expect(body()).not.toContainText('Loading output…');
  await page.waitForTimeout(300);
  expect(asked.length).toBe(1);
});

// A UI card with a live agent, sent `big tool please <file>`: its tool call
// runs with a big output until the file exists, then finishes with another.
async function bigToolCard(page: Page, daemon: Daemon, project: string, name: string, release: string) {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { cwd: project, mode: 'ui', prompt: name, acp_command: 'fake-agent' },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  const moved = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers,
    data: { status: 'in_progress', source: 'user' },
  });
  expect(moved.status()).toBe(200);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#board .board-card').filter({ hasText: name }).click();
  await expect(chat(page).getByText(`fake reply: ${name}`)).toBeVisible();
  const composer = chat(page).getByRole('textbox', { name: 'Message' });
  await expect(composer).toBeEnabled();
  await composer.fill(`big tool please ${release}`);
  await composer.press('Enter');
  await chat(page).getByRole('button', { name: '1 operation', exact: true }).click();
  await expect(chat(page).getByRole('button', { name: /^Big/ })).toBeVisible();
  return id;
}

// X3.2: a refresh while a tool runs replays a stand-in for what it has
// output so far (opening the row fetches it); the live chunk that follows
// replaces it, so the open row shows the live text, and nothing more is requested.
test('a refresh mid-tool, then a live chunk: the open row shows the live text with no request', async ({
  page,
  daemon,
  project,
}) => {
  const release = path.join(project, 'release-refresh');
  await bigToolCard(page, daemon, project, 'Refresh card', release);
  const asked: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/chat/output')) asked.push(req.url());
  });

  await page.reload();
  await page.locator('#board-btn').click();
  await page.locator('#board .board-card').filter({ hasText: 'Refresh card' }).click();
  await chat(page).getByRole('button', { name: '1 operation', exact: true }).click();
  const big = chat(page).getByRole('button', { name: /^Big/ });
  await expect(big).toBeVisible();
  expect(asked).toEqual([]);

  // The replay holds a stand-in for the output so far: opening the row fetches it.
  await big.click();
  const body = chat(page).locator('pre').filter({ hasText: 'cat big.txt' });
  await expect(body).toContainText('first end');
  expect(asked.length).toBe(1);

  // The live chunk replaces it with an inline field: the open row shows it, and asks for nothing.
  writeFileSync(release, 'go');
  await expect(chat(page).getByText('big tool done')).toBeVisible();
  await expect(body).toContainText('second end');
  await expect(body).not.toContainText('first');
  await expect(body).not.toContainText('Loading output…');
  await page.waitForTimeout(300);
  expect(asked.length).toBe(1);
});

// X3.3: the card is left while the agent finishes the tool call; coming back,
// the stream resumes and the missed chunk is a replay, a stand-in for the field
// the open row held inline.
test('an open row whose inline output is replaced by a stand-in loads it once, never both texts', async ({
  page,
  daemon,
  project,
}) => {
  const release = path.join(project, 'release-resume');
  const id = await bigToolCard(page, daemon, project, 'Resume card', release);
  // A second card to leave for.
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const other = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
    headers,
    data: { cwd: project, mode: 'ui', prompt: 'Other card', acp_command: 'fake-agent' },
  });
  const { id: otherId } = (await other.json()) as { id: string };
  await page.request.patch(`${daemon.baseUrl}/api/sessions/${otherId}/status`, {
    headers,
    data: { status: 'in_progress', source: 'user' },
  });

  const asked: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/chat/output')) asked.push(req.url());
  });
  let releaseAnswer: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    releaseAnswer = resolve;
  });
  await page.route('**/chat/output?*', async (route) => {
    await gate;
    await route.continue();
  });

  // Open the row while the live chunk is whole: its text is inline, no request.
  await chat(page).getByRole('button', { name: /^Big/ }).click();
  const body = chat(page).locator('pre').filter({ hasText: 'cat big.txt' });
  await expect(body).toContainText('first end');
  expect(asked).toEqual([]);
  await body.evaluate((el) => el.setAttribute('data-probe', 'same-row'));
  const streams: string[] = [];
  page.on('request', (req) => {
    if (req.url().includes('/chat/stream')) streams.push(req.url());
  });

  // Leave the card (the panel drops its stream), finish the call, come back.
  const card = (name: string) => page.locator('#board .board-card').filter({ hasText: name });
  if (!(await card('Other card').isVisible())) await page.locator('#board-btn').click();
  await card('Other card').click();
  await expect(chat(page).getByText('fake reply: Other card')).toBeVisible();
  writeFileSync(release, 'go');
  const history = () =>
    page.request.get(`${daemon.baseUrl}/api/sessions/${id}/chat`, { headers }).then((r) => r.text());
  await expect.poll(history).toContain('big tool done');
  if (!(await card('Resume card').isVisible())) await page.locator('#board-btn').click();
  await card('Resume card').click();

  // The resumed stream carries a stand-in for the field: the open row waits for it, with none of the old text.
  await expect(chat(page).getByText('big tool done')).toBeVisible();
  await expect(body).toContainText('Loading output…');
  await expect(body).not.toContainText('first');
  expect(asked.length).toBe(1);
  // The stream resumed from its cursor, and the row is the one that was open, not a rebuilt one.
  expect(streams.at(-1)).toContain('resume=');
  await expect(body).toHaveAttribute('data-probe', 'same-row');
  releaseAnswer();
  await expect(body).toContainText('second end');
  await expect(body).not.toContainText('first');
  await expect(body).not.toContainText('Loading output…');
  await page.waitForTimeout(300);
  expect(asked.length).toBe(1);
});

// X4.1, X4.4: a failed fetch is told to the user, keeps the command and cwd,
// and is asked again only when the user presses Retry.
test('a failed output fetch says so, and Retry asks again and shows the output', async ({ page, daemon, project }) => {
  await seededCard(page, daemon, project);
  const asked: string[] = [];
  let status = 500;
  await page.route('**/chat/output?*', async (route) => {
    asked.push(route.request().url());
    if (status === 200) await route.continue();
    else await route.fulfill({ status, body: 'nope' });
  });
  await openCard(page, daemon);
  await chat(page).getByRole('button', { name: '3 operations', exact: true }).click();
  const body = chat(page).locator('pre').filter({ hasText: 'cat big.txt' });
  const retry = chat(page).getByRole('button', { name: 'Retry', exact: true });

  await chat(page).getByRole('button', { name: /^Read/ }).click();
  await expect(body).toContainText("Couldn't load output.");
  await expect(body).toContainText('cwd: /work');
  await expect(body).not.toContainText('Loading output…');
  await expect(retry).toBeVisible();

  // Nothing asks again by itself: not another row's answer, not time.
  await chat(page).getByRole('button', { name: /^Grep/ }).click();
  await expect(chat(page).locator('pre').filter({ hasText: 'grep nothing' })).toContainText("Couldn't load output.");
  await page.waitForTimeout(500);
  expect(asked.length).toBe(2);

  // The row closed and opened again asks nothing either; the failure is still told.
  await chat(page).getByRole('button', { name: /^Read/ }).click();
  await chat(page).getByRole('button', { name: /^Read/ }).click();
  await expect(body).toContainText("Couldn't load output.");
  expect(asked.length).toBe(2);

  // Retry sends the request again; the answer replaces the failure.
  status = 200;
  await retry.first().click();
  await expect(body).toContainText('big output end');
  await expect(body).not.toContainText("Couldn't load output.");
  expect(asked.length).toBe(3);
  expect(asked[2]).toBe(asked[0]);
  await expect(chat(page).getByRole('button', { name: 'Retry', exact: true })).toHaveCount(1);
});

// X4.2: the card or position is gone: no Retry.
test('a 410 says the output is no longer available, with no Retry', async ({ page, daemon, project }) => {
  await seededCard(page, daemon, project);
  const asked: string[] = [];
  await page.route('**/chat/output?*', async (route) => {
    asked.push(route.request().url());
    await route.fulfill({ status: 410, body: 'gone' });
  });
  await openCard(page, daemon);
  await chat(page).getByRole('button', { name: '3 operations', exact: true }).click();
  await chat(page).getByRole('button', { name: /^Read/ }).click();
  const body = chat(page).locator('pre').filter({ hasText: 'cat big.txt' });
  await expect(body).toContainText('This output is no longer available.');
  await expect(body).toContainText('cwd: /work');
  await expect(chat(page).getByRole('button', { name: 'Retry' })).toHaveCount(0);
  await page.waitForTimeout(300);
  expect(asked.length).toBe(1);
});

// X4.1: a failed row stays failed while another row's answer lands; the page
// never asks again by itself.
test('a failed row is not asked again when another row’s output arrives', async ({ page, daemon, project }) => {
  await seededCard(page, daemon, project);
  const asked: string[] = [];
  await page.route('**/chat/output?*', async (route) => {
    asked.push(decodeURIComponent(route.request().url().split('at=')[1]!));
    if (asked.at(-1)!.endsWith(':2')) await route.fulfill({ status: 503, body: 'down' });
    else await route.continue();
  });
  await openCard(page, daemon);
  await chat(page).getByRole('button', { name: '3 operations', exact: true }).click();
  await chat(page).getByRole('button', { name: /^Read/ }).click();
  await expect(chat(page).locator('pre').filter({ hasText: 'cat big.txt' })).toContainText("Couldn't load output.");
  await chat(page).getByRole('button', { name: /^Grep/ }).click();
  await expect(chat(page).locator('pre').filter({ hasText: 'grep nothing' })).toContainText('No output.');
  await page.waitForTimeout(500);
  expect(asked.map((at) => at.split(':')[1])).toEqual(['2', '4']);
});

// X4.3: a row that goes away (its group closes) aborts the request on its way.
test('closing the group of a row whose output is on its way aborts the request', async ({ page, daemon, project }) => {
  await seededCard(page, daemon, project);
  // The signal of each output request, to see whether the page aborted it.
  await page.addInitScript(() => {
    const signals: (AbortSignal | null | undefined)[] = [];
    (globalThis as { __outputSignals?: typeof signals }).__outputSignals = signals;
    const real = globalThis.fetch;
    globalThis.fetch = (input, init) => {
      if (String(input instanceof Request ? input.url : input).includes('/chat/output')) signals.push(init?.signal);
      return real(input, init);
    };
  });
  await page.route('**/chat/output?*', () => {}); // never answered
  await openCard(page, daemon);
  const group = chat(page).getByRole('button', { name: '3 operations', exact: true });
  await group.click();
  await chat(page).getByRole('button', { name: /^Read/ }).click();
  await expect(chat(page).locator('pre').filter({ hasText: 'cat big.txt' })).toContainText('Loading output…');
  const aborted = () =>
    page.evaluate(() => (globalThis as { __outputSignals?: AbortSignal[] }).__outputSignals?.map((s) => s.aborted));
  expect(await aborted()).toEqual([false]);
  await group.click();
  await expect(chat(page).getByRole('button', { name: /^Read/ })).toHaveCount(0);
  await expect.poll(aborted).toEqual([true]);
});

// X4.1, X4.2: how the request failed decides what the row says: a dropped connection and
// a 401 may pass, so Retry; a 404 is gone.
for (const [name, fail, note, retry] of [
  ['the connection drops', (r: Route) => r.abort('connectionrefused'), "Couldn't load output.", true],
  ['the daemon answers 401', (r: Route) => r.fulfill({ status: 401, body: 'no' }), "Couldn't load output.", true],
  ['the daemon answers 404', (r: Route) => r.fulfill({ status: 404, body: 'none' }), 'This output is no longer available.', false],
] as const) {
  test(`when ${name}, the row says ${note}`, async ({ page, daemon, project }) => {
    await seededCard(page, daemon, project);
    await page.route('**/chat/output?*', fail);
    await openCard(page, daemon);
    await chat(page).getByRole('button', { name: '3 operations', exact: true }).click();
    await chat(page).getByRole('button', { name: /^Read/ }).click();
    const body = chat(page).locator('pre').filter({ hasText: 'cat big.txt' });
    await expect(body).toContainText(note);
    await expect(body).toContainText('cwd: /work');
    await expect(chat(page).getByRole('button', { name: 'Retry', exact: true })).toHaveCount(retry ? 1 : 0);
  });
}
