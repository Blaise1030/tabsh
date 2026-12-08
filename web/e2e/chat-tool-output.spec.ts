// Tool output over 2 KiB is not in the replay: the daemon sends a stand-in
// (`{"tabsh_elided": {"at": "<epoch>:<n>"}}`) and the page fetches the output
// when the user opens that row. The transcript is written straight to the
// card's JSONL, shaped as the daemon records it (`src/chat/normalize.rs`).
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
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
