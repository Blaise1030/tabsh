// A chat stream resumes from the client's cursor: switching to another card
// and back, with the agent running or stopped, sends only what the page has
// not seen, so the messages already on screen keep their DOM. A reload has no
// cursor and gets `event: reset` and the full history, shown once.
import type { Page } from '@playwright/test';
import { dropSessions, expect, openApp, setOnboarded, test } from './fixture.ts';

type Stream = { url: string; body: string };

const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });
const chat = (page: Page) => page.getByRole('region', { name: 'Chat' });
const composer = (page: Page) => chat(page).getByRole('textbox', { name: 'Message' });

// The app reads the chat stream with fetch. Wrap fetch so the test sees each
// stream's URL and the body read so far, through a tee of the response.
async function recordStreams(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __chatStreams: { url: string; body: string }[] };
    w.__chatStreams = [];
    const real = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await real(input, init);
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (!url.includes('/chat/stream') || !res.body) return res;
      const [mine, theirs] = res.body.tee();
      const entry = { url, body: '' };
      w.__chatStreams.push(entry);
      void (async () => {
        const reader = theirs.getReader();
        const decoder = new TextDecoder();
        try {
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            entry.body += decoder.decode(value, { stream: true });
          }
        } catch {
          // Aborted with the page's own reader.
        }
      })();
      return new Response(mine, { status: res.status, statusText: res.statusText, headers: res.headers });
    };
  });
}

async function streams(page: Page, id: string): Promise<Stream[]> {
  const all = await page.evaluate(() => (window as unknown as { __chatStreams: Stream[] }).__chatStreams);
  return all.filter((s) => s.url.includes(`/api/sessions/${id}/chat/stream`));
}

async function createUiCard(page: Page, baseUrl: string, token: string, project: string, prompt: string, status: string) {
  const headers = { Authorization: `Bearer ${token}` };
  const made = await page.request.post(`${baseUrl}/api/sessions`, {
    headers,
    data: { cwd: project, mode: 'ui', prompt, acp_command: 'fake-agent' },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  const moved = await page.request.patch(`${baseUrl}/api/sessions/${id}/status`, {
    headers,
    data: { status, source: 'user' },
  });
  expect(moved.status()).toBe(200);
  return id;
}

// Open a card from the board, showing the board first when it is closed.
async function open(page: Page, name: string): Promise<void> {
  if (!(await card(page, name).isVisible())) await page.locator('#board-btn').click();
  await card(page, name).click();
  await expect(chat(page).getByText(`fake reply: ${name}`)).toBeVisible();
}

// Switch to the other card, then back, and wait for the stream that
// coming back opened.
async function switchAwayAndBack(
  page: Page,
  id: string,
  here: string,
  other: string,
  whileAway?: () => Promise<void>,
): Promise<Stream> {
  const before = (await streams(page, id)).length;
  await open(page, other);
  await whileAway?.();
  await open(page, here);
  await expect.poll(async () => (await streams(page, id)).length).toBe(before + 1);
  // Let the resumed stream deliver anything it has before asserting on it.
  await page.waitForTimeout(500);
  return (await streams(page, id)).at(-1)!;
}

// A resumed stream: no reset, and its ids continue from the cursor it sent,
// so it repeats nothing the page had.
function expectResumed(stream: Stream): void {
  const cursor = new URL(stream.url).searchParams.get('resume');
  expect(cursor, 'the stream request carried resume=').toBeTruthy();
  expect(stream.body).not.toContain('event: reset');
  const [epoch, from] = [cursor!.slice(0, cursor!.lastIndexOf(':')), Number(cursor!.split(':').at(-1))];
  const sent = [...stream.body.matchAll(/^id: (.+):(\d+)$/gm)];
  expect(sent.map((m) => m[1])).toEqual(sent.map(() => epoch));
  expect(sent.map((m) => Number(m[2]))).toEqual(sent.map((_, i) => from + 1 + i));
}

test.beforeEach(async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await recordStreams(page);
});

test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

test('switching cards resumes the chat stream; a reload replays it once', async ({ page, daemon, project }) => {
  const here = 'Resume me';
  const other = 'Other card';
  const id = await createUiCard(page, daemon.baseUrl, daemon.token, project, here, 'in_progress');
  await createUiCard(page, daemon.baseUrl, daemon.token, project, other, 'in_progress');

  // 1. Open the card; its launch prompt has a reply. Send one more prompt.
  await openApp(page, daemon);
  await open(page, here);
  await expect(composer(page)).toBeEnabled();
  await composer(page).fill('second prompt');
  await composer(page).press('Enter');
  await expect(chat(page).getByText('fake reply: second prompt')).toBeVisible();

  // 2. Mark the first agent message's element.
  const first = chat(page).getByText(`fake reply: ${here}`);
  await first.evaluate((el) => el.setAttribute('data-probe', 'kept'));

  // 3. Away and back, with the agent live: a resume, and the same element.
  expectResumed(await switchAwayAndBack(page, id, here, other));
  await expect(chat(page).locator('[data-probe="kept"]')).toHaveText(`fake reply: ${here}`);
  await expect(chat(page).getByText(`fake reply: ${here}`)).toHaveCount(1);
  await expect(chat(page).getByText('fake reply: second prompt')).toHaveText('fake reply: second prompt');

  // 4. Stop the agent, then away and back again: still a resume, no reset.
  await composer(page).fill('exit-after-turn');
  await composer(page).press('Enter');
  await expect(chat(page).getByText('ACP agent exited')).toBeVisible();
  expectResumed(await switchAwayAndBack(page, id, here, other));

  // An agent starts on the card while the page shows the other one.
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const started = await switchAwayAndBack(page, id, here, other, async () => {
    const sent = await page.request.post(`${daemon.baseUrl}/api/sessions/${id}/chat/message`, {
      headers,
      data: { text: 'while away' },
    });
    expect(sent.status()).toBe(202);
    await expect
      .poll(async () => JSON.stringify(await (await page.request.get(`${daemon.baseUrl}/api/sessions/${id}/chat`, { headers })).json()))
      .toContain('fake reply: while away');
  });
  expectResumed(started);
  expect(started.body).toContain('fake reply: while away');
  await expect(chat(page).getByText('fake reply: while away')).toHaveText('fake reply: while away');
  for (const s of (await streams(page, id)).slice(1)) expectResumed(s);
  await expect(chat(page).locator('[data-probe="kept"]')).toHaveText(`fake reply: ${here}`);
  await expect(chat(page).getByText(`fake reply: ${here}`)).toHaveCount(1);
  await expect(chat(page).getByText('fake reply: second prompt')).toHaveCount(1);
  await expect(chat(page).getByText('ACP agent exited')).toHaveCount(1);

  // A cursor the daemon can't use (as after a restart): `reset`, and the
  // page replaces what it shows instead of adding the replay to it.
  await page.route(/\/chat\/stream\?resume=/, (route) =>
    route.continue({ url: route.request().url().replace(/resume=[^&]*/, 'resume=stale-0%3A1') }),
  );
  const replaced = await switchAwayAndBack(page, id, here, other);
  await page.unroute(/\/chat\/stream\?resume=/);
  expect(replaced.body.startsWith('event: reset')).toBe(true);
  // Blocks are matched by position (`panel.tsx`), so the replaced transcript
  // may keep the same elements; what it must not do is show the replay twice.
  await expect(chat(page).getByText(`fake reply: ${here}`)).toHaveCount(1);
  await expect(chat(page).getByText('fake reply: second prompt')).toHaveCount(1);
  await expect(chat(page).getByText('fake reply: while away')).toHaveCount(1);
  await expect(chat(page).getByText('ACP agent exited')).toHaveCount(1);

  // 5. A reload has no cursor: `reset`, then the whole history, shown once.
  await page.reload();
  await open(page, here);
  await expect(chat(page).getByText('fake reply: second prompt')).toHaveCount(1);
  await expect(chat(page).getByText(`fake reply: ${here}`)).toHaveCount(1);
  await expect(chat(page).locator('[data-probe]')).toHaveCount(0);
  const reloaded = (await streams(page, id))[0]!;
  expect(reloaded.url).not.toContain('resume=');
  expect(reloaded.body.startsWith('event: reset')).toBe(true);
});
