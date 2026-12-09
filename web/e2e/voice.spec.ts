// Voice input: the mic button in a UI card's message box, the one beside a
// terminal's scroll-to-bottom button, and the push-to-talk shortcut. Headless Chromium has no microphone or
// speech service, so `addInitScript` swaps the browser's recognizer for a
// scripted fake. The test sets `window.__voice` to say what the next recording
// does: hear some words, hear nothing, be refused the microphone, or never
// send `end` after being told to stop.
import type { Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { keybindings, keyLabel } from '../src/app/settings/keys.ts';
import { dropSessions, expect, openApp, setOnboarded, termText, test } from './fixture.ts';

// The daemon serves the page on the OS the spec runs on (Linux on CI), and the
// page picks that OS's default shortcut: the spec reads it from the app's own
// keybindings rather than hard-coding a combination.
const mac = process.platform === 'darwin';
const VOICE = keybindings(mac).keyVoice.presets[0];
const IDLE = `Dictate: audio goes to your browser's speech service (${keyLabel(VOICE, mac)})`;

type Script = { mode: 'transcript' | 'silent' | 'not-allowed' | 'never-ends'; text?: string };

// Runs in the page before the app. A minimal SpeechRecognition: events are
// sent on a later task, as a real recognizer does.
function installFakeRecognizer(): void {
  type Handler = ((e: unknown) => void) | null;
  const w = window as unknown as { __voice: Script; __voiceStarts: number; __voiceEnds: number };
  w.__voice = { mode: 'silent' };
  w.__voiceStarts = 0;
  w.__voiceEnds = 0;
  const later = (fn: () => void) => setTimeout(fn, 20);
  const results = (text: string) => {
    const alt = { transcript: text, confidence: 0.9 };
    const result = Object.assign([alt], { isFinal: true });
    return { resultIndex: 0, results: [result] };
  };
  class FakeRecognition {
    continuous = false;
    interimResults = true;
    lang = '';
    onresult: Handler = null;
    onerror: Handler = null;
    onend: Handler = null;
    private script: Script = { mode: 'silent' };
    start() {
      w.__voiceStarts++;
      this.script = { ...w.__voice };
      if (this.script.mode === 'not-allowed')
        later(() => {
          this.onerror?.({ error: 'not-allowed' });
          this.onend?.({});
        });
      // A recognizer that heard words and then hangs: the words came in while listening.
      if (this.script.mode === 'never-ends') later(() => this.onresult?.(results(this.script.text ?? '')));
    }
    stop() {
      if (this.script.mode === 'never-ends') return;
      later(() => {
        if (this.script.mode === 'transcript') this.onresult?.(results(this.script.text ?? ''));
        // A real recognizer that heard nothing reports `no-speech` before it ends.
        if (this.script.mode === 'silent') this.onerror?.({ error: 'no-speech' });
        this.onend?.({});
        w.__voiceEnds++;
      });
    }
    abort() {}
  }
  Object.defineProperty(window, 'SpeechRecognition', { value: FakeRecognition, configurable: true, writable: true });
  Object.defineProperty(window, 'webkitSpeechRecognition', {
    value: FakeRecognition,
    configurable: true,
    writable: true,
  });
}

const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });
const chat = (page: Page) => page.getByRole('region', { name: 'Chat' });
const composer = (page: Page) => chat(page).getByRole('textbox', { name: 'Message' });
// The card's error line: the chat's destructive alert.
const errorLine = (page: Page) => chat(page).getByRole('alert');
const mic = (page: Page) => chat(page).getByRole('button', { name: /^(Dictate|Stop dictation)$/ });

const script = (page: Page, s: Script) =>
  page.evaluate((s) => {
    (window as unknown as { __voice: Script }).__voice = s;
  }, s);

// A UI card In progress, opened from the board, its launch prompt answered.
async function openUiCard(page: Page, daemon: Daemon, project: string, name: string) {
  const { baseUrl, token } = daemon;
  const headers = { Authorization: `Bearer ${token}` };
  const made = await page.request.post(`${baseUrl}/api/sessions`, {
    headers,
    data: { cwd: project, mode: 'ui', prompt: name, acp_command: 'fake-agent' },
  });
  expect(made.status()).toBe(200);
  const { id } = (await made.json()) as { id: string };
  const moved = await page.request.patch(`${baseUrl}/api/sessions/${id}/status`, {
    headers,
    data: { status: 'in_progress', source: 'user' },
  });
  expect(moved.status()).toBe(200);
  await openApp(page, daemon);
  if (!(await card(page, name).isVisible())) await page.locator('#board-btn').click();
  await card(page, name).click();
  await expect(chat(page).getByText(`fake reply: ${name}`)).toBeVisible();
}

test.beforeEach(async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  // The daemon outlives a spec: a shortcut an earlier test rebound goes back to the default.
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  if (now.keyVoice && now.keyVoice !== VOICE) {
    const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers,
      data: { ...now, keyVoice: VOICE },
    });
    expect(put.status()).toBe(204);
  }
});

test.afterEach(async ({ page, daemon }) => dropSessions(page, daemon));

test('dictating into a UI card fills its message box and sends nothing (F1.1, F1.2, F1.3, F1.10)', async ({
  page,
  daemon,
  project,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openUiCard(page, daemon, project, 'Voice card');
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/chat/message')) sent.push(r.url());
  });

  const button = mic(page);
  await expect(button).toBeEnabled();
  await expect(button).toHaveAccessibleName('Dictate');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toHaveAttribute('title', IDLE);

  // F1.1, F1.2: start, speak, stop.
  await script(page, { mode: 'transcript', text: 'run the tests' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toHaveAccessibleName('Stop dictation');
  await button.click();
  await expect(composer(page)).toHaveValue('run the tests');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toHaveAccessibleName('Dictate');

  // F1.3: dictation joins what is already typed.
  await composer(page).fill('fix the');
  await script(page, { mode: 'transcript', text: 'login bug' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(composer(page)).toHaveValue('fix the login bug');

  // F1.10: start and stop without speaking: the box is unchanged, no error.
  await script(page, { mode: 'silent' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  // Wait for the recognizer's `end`, so anything it reported has reached the card.
  await expect.poll(() => page.evaluate(() => (window as unknown as { __voiceEnds: number }).__voiceEnds)).toBe(3);
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(composer(page)).toHaveValue('fix the login bug');
  await expect(errorLine(page)).toHaveCount(0);

  // Nothing was sent: the words wait in the box, and the chat holds only the launch prompt's reply.
  expect(sent).toEqual([]);
  await expect(chat(page).getByText(/^fake reply: /)).toHaveCount(1);
});

test('a blocked microphone shows on the card’s error line and frees the button (F1.9)', async ({
  page,
  daemon,
  project,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openUiCard(page, daemon, project, 'Blocked mic');
  await script(page, { mode: 'not-allowed' });
  const button = mic(page);
  await button.click();
  await expect(errorLine(page)).toHaveText('Microphone access was blocked');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toHaveAccessibleName('Dictate');
  await expect(button).toBeEnabled();
});

test('a recognizer that never ends still delivers its words and frees the button (F1.12)', async ({
  page,
  daemon,
  project,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openUiCard(page, daemon, project, 'Hung recognizer');
  await script(page, { mode: 'never-ends', text: 'words so far' });
  const button = mic(page);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  // The 3-second guard ends the recording without the recognizer's `end`.
  await expect(composer(page)).toHaveValue('words so far', { timeout: 6000 });
  await expect(button).toHaveAttribute('aria-pressed', 'false');

  // The button works again: a fresh recording starts.
  await script(page, { mode: 'transcript', text: 'again' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(composer(page)).toHaveValue('words so far again');
  expect(await page.evaluate(() => (window as unknown as { __voiceStarts: number }).__voiceStarts)).toBe(2);
});

test('without speech recognition the mic is disabled and says why (F1.7)', async ({ page, daemon, project }) => {
  await page.addInitScript(() => {
    for (const name of ['SpeechRecognition', 'webkitSpeechRecognition'])
      Object.defineProperty(window, name, { value: undefined, configurable: true, writable: true });
  });
  await openUiCard(page, daemon, project, 'No speech API');
  const button = mic(page);
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('title', "Voice input isn't supported in this browser");
});

test('on a page that is not a secure context the mic is disabled and says why (F1.8)', async ({
  page,
  daemon,
  project,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'isSecureContext', { get: () => false, configurable: true });
  });
  await openUiCard(page, daemon, project, 'Insecure page');
  const button = mic(page);
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('title', 'Voice input needs localhost or HTTPS');
});

test('closing the card being dictated into stops the recording', async ({ page, daemon, project }) => {
  await page.addInitScript(installFakeRecognizer);
  await openUiCard(page, daemon, project, 'Closed mid-dictation');
  await script(page, { mode: 'transcript', text: 'never delivered' });
  await mic(page).click();
  await expect(mic(page)).toHaveAttribute('aria-pressed', 'true');
  // Close the card from the board's own API; its mic goes with it.
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const list = (await (await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers })).json()) as {
    id: string;
    prompt?: string;
  }[];
  for (const s of list) await page.request.delete(`${daemon.baseUrl}/api/sessions/${s.id}`, { headers });
  // The page syncs its cards when the window gains focus.
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(chat(page)).toHaveCount(0);
  // The recognizer was told to stop: the microphone is not left on with no button to stop it.
  await expect.poll(() => page.evaluate(() => (window as unknown as { __voiceEnds: number }).__voiceEnds)).toBe(1);
});

// The agent's terminal on screen, and its own mic and alert.
const terminal = (page: Page) => page.locator('#terms .term.active');
const termMic = (page: Page) => terminal(page).getByRole('button', { name: /^(Dictate|Stop dictation)$/ });
const termAlert = (page: Page) => terminal(page).getByRole('alert');

// Where the shell's cursor is: its row in the buffer (scrollback included) and
// that row's text.
function cursorLine(page: Page): Promise<{ row: number; text: string }> {
  return page.evaluate(() => {
    const state = window.__terms?.find((t) => t.el.classList.contains('active') && !t.el.closest('#panel'));
    const buf = state?.term.buffer.active as
      | {
          baseY: number;
          cursorY: number;
          getLine(y: number): { translateToString(trim?: boolean): string } | undefined;
        }
      | undefined;
    if (!buf) return { row: -1, text: '' };
    const row = buf.baseY + buf.cursorY;
    return { row, text: buf.getLine(row)?.translateToString(true) ?? '' };
  });
}

// The first terminal, with its shell's prompt drawn and settled.
async function openTerminal(page: Page, daemon: Daemon) {
  await openApp(page, daemon);
  await expect(terminal(page)).toBeVisible();
  let last = '';
  await expect
    .poll(
      async () => {
        const line = await cursorLine(page);
        const now = JSON.stringify([line, await termText(page)]);
        const settled = now === last && line.text.trim() !== '';
        last = now;
        return settled;
      },
      { intervals: [300] },
    )
    .toBe(true);
}

test('dictating into a terminal puts the words on the prompt line, one line, and runs nothing (F2.2, F2.3)', async ({
  page,
  daemon,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openTerminal(page, daemon);
  const prompt = await cursorLine(page);

  const button = termMic(page);
  await expect(button).toBeEnabled();
  await expect(button).toHaveAccessibleName('Dictate');
  await expect(button).toHaveAttribute('title', IDLE);
  await script(page, { mode: 'transcript', text: 'echo hi\nthere' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toHaveAccessibleName('Stop dictation');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');

  // The line break became a space, on the prompt's own row.
  await expect.poll(async () => (await cursorLine(page)).text).toContain('echo hi there');
  // Nothing ran: keys typed next join the same line. Had a \r or \n been
  // sent, they would land on a fresh prompt below the command's output.
  await page.keyboard.type(' mark');
  await expect.poll(async () => (await cursorLine(page)).text).toContain('echo hi there mark');
  const after = await cursorLine(page);
  expect(after.row).toBe(prompt.row);
  expect(after.text.startsWith(prompt.text.trimEnd())).toBe(true);
  expect((await termText(page)).split('\n').map((l) => l.trim())).not.toContain('hi there');
  await expect(termAlert(page)).toHaveCount(0);
});

test('a blocked microphone shows an alert beside the terminal’s mic until the next click (F2.5)', async ({
  page,
  daemon,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openTerminal(page, daemon);
  await script(page, { mode: 'not-allowed' });
  const button = termMic(page);
  await button.click();
  await expect(termAlert(page)).toHaveText('Microphone access was blocked');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toBeEnabled();
  // The recording is over (the button is idle), and the alert stays.
  await expect(termAlert(page)).toHaveText('Microphone access was blocked');

  // The next click clears it, and starts a recording.
  await script(page, { mode: 'silent' });
  await button.click();
  await expect(termAlert(page)).toHaveCount(0);
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

test('without speech recognition the terminal’s mic is disabled and says why (F2.4)', async ({ page, daemon }) => {
  await page.addInitScript(() => {
    for (const name of ['SpeechRecognition', 'webkitSpeechRecognition'])
      Object.defineProperty(window, name, { value: undefined, configurable: true, writable: true });
  });
  await openApp(page, daemon);
  const button = termMic(page);
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('title', "Voice input isn't supported in this browser");
});

test('on a page that is not a secure context the terminal’s mic is disabled and says why (F2.4)', async ({
  page,
  daemon,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await page.addInitScript(() => {
    Object.defineProperty(window, 'isSecureContext', { get: () => false, configurable: true });
  });
  await openApp(page, daemon);
  const button = termMic(page);
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('title', 'Voice input needs localhost or HTTPS');
});

// Playwright's names for a combination's keys, in the order it is written: modifiers first.
const MOD_KEYS: Record<string, string> = { ctrl: 'Control', alt: 'Alt', shift: 'Shift', meta: 'Meta' };
const keysOf = (combo: string) => combo.split('+').map((part) => MOD_KEYS[part] ?? part);
async function hold(page: Page, combo: string) {
  for (const key of keysOf(combo)) await page.keyboard.down(key);
}
// Lets go of the first modifier, then the rest.
async function release(page: Page, combo: string) {
  for (const key of keysOf(combo)) await page.keyboard.up(key);
}
const starts = (page: Page) => page.evaluate(() => (window as unknown as { __voiceStarts: number }).__voiceStarts);

test('holding the shortcut on a UI card dictates into its message box, and types no space (F1.4, F1.5, F1.6)', async ({
  page,
  daemon,
  project,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openUiCard(page, daemon, project, 'Shortcut card');
  const button = mic(page);
  await expect(button).toHaveAttribute('title', IDLE);
  await composer(page).click();
  // Whether the page took each key press: a window listener added after the app's sees it.
  await page.evaluate(() => {
    const w = window as unknown as { __taken: [string, boolean][] };
    w.__taken = [];
    window.addEventListener('keydown', (e) => w.__taken.push([e.code, e.defaultPrevented]), true);
  });
  const taken = () => page.evaluate(() => (window as unknown as { __taken: [string, boolean][] }).__taken);
  const ends = () => page.evaluate(() => (window as unknown as { __voiceEnds: number }).__voiceEnds);

  // F1.4: while it is held the card's mic shows it, and key repeat starts nothing more.
  await script(page, { mode: 'transcript', text: 'hello' });
  await hold(page, VOICE);
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(button).toHaveAccessibleName('Stop dictation');
  const key = keysOf(VOICE).at(-1) as string;
  await page.keyboard.down(key); // the held key's auto-repeat
  await page.keyboard.down(key);
  // Still the one recording, still listening: a repeat neither restarts nor stops it.
  await page.waitForTimeout(200);
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(await starts(page)).toBe(1);
  expect(await ends()).toBe(0);
  await expect(composer(page)).toHaveValue('');
  // The press and its repeats were the page's: none reached the message box as a keystroke.
  expect((await taken()).filter(([code]) => code === key)).toEqual([
    [key, true],
    [key, true],
    [key, true],
  ]);

  // F1.5: letting go of the modifier first stops it, and the words arrive with no stray space.
  await page.keyboard.up(keysOf(VOICE)[0]);
  await expect(composer(page)).toHaveValue('hello');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await release(page, VOICE);
  await expect(composer(page)).toHaveValue('hello');

  // F1.5: the window losing focus while it is held stops it too.
  await script(page, { mode: 'transcript', text: 'world' });
  await hold(page, VOICE);
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(composer(page)).toHaveValue('hello world');
  await release(page, VOICE);

  // F1.6: the shortcut stops a recording the button started, and starts no second one.
  await script(page, { mode: 'transcript', text: 'again' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await hold(page, VOICE);
  await expect(composer(page)).toHaveValue('hello world again');
  await release(page, VOICE);
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(await starts(page)).toBe(3);
});

// The text of buffer row `row` from column `x` on.
function lineFrom(page: Page, row: number, x: number): Promise<string> {
  return page.evaluate(
    ([row, x]) => {
      const state = window.__terms?.find((t) => t.el.classList.contains('active') && !t.el.closest('#panel'));
      const buf = state?.term.buffer.active as
        | { getLine(y: number): { translateToString(trim?: boolean, start?: number): string } | undefined }
        | undefined;
      return buf?.getLine(row)?.translateToString(true, x) ?? '';
    },
    [row, x],
  );
}
function cursorX(page: Page): Promise<number> {
  return page.evaluate(() => {
    const state = window.__terms?.find((t) => t.el.classList.contains('active') && !t.el.closest('#panel'));
    return (state?.term.buffer.active as { cursorX: number } | undefined)?.cursorX ?? -1;
  });
}

test('holding the shortcut on a terminal puts the words at the prompt, and runs nothing (F2.1)', async ({
  page,
  daemon,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openTerminal(page, daemon);
  const prompt = await cursorLine(page);
  const x = await cursorX(page);

  await script(page, { mode: 'transcript', text: 'git\nstatus' });
  await hold(page, VOICE);
  await expect(termMic(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(termMic(page)).toHaveAccessibleName('Stop dictation');
  await release(page, VOICE);
  await expect(termMic(page)).toHaveAttribute('aria-pressed', 'false');

  // Exactly the words, from where the cursor was: the shortcut typed no space,
  // and the line break became a space.
  await expect.poll(() => lineFrom(page, prompt.row, x)).toBe('git status');
  // Nothing ran: keys typed next join the same line.
  await page.keyboard.type(' mark');
  await expect.poll(() => lineFrom(page, prompt.row, x)).toBe('git status mark');
  expect((await cursorLine(page)).row).toBe(prompt.row);
});

test('a rebound shortcut starts dictation, and the mic’s tooltip names it (F1.11)', async ({
  page,
  daemon,
  project,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openUiCard(page, daemon, project, 'Rebound card');

  // Rebind it through the Settings palette, as a user would.
  await page.locator('#settings-btn').click();
  await page.locator('#palette-input').fill('voice');
  await page.locator('#palette').getByRole('option', { name: /Voice input…/ }).click();
  await page.locator('#palette').getByRole('option', { name: /Record shortcut…/ }).click();
  await page.keyboard.press('Control+Shift+Digit9');
  await page.keyboard.press('Escape'); // back to the palette's root page
  await page.keyboard.press('Escape'); // closes the palette
  await expect(page.locator('#palette')).toBeHidden();

  const button = mic(page);
  await button.hover();
  await expect(button).toHaveAttribute(
    'title',
    `Dictate: audio goes to your browser's speech service (${keyLabel('ctrl+shift+Digit9', mac)})`,
  );
  await composer(page).click();
  await script(page, { mode: 'transcript', text: 'rebound' });
  await hold(page, 'ctrl+shift+Digit9');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await release(page, 'ctrl+shift+Digit9');
  await expect(composer(page)).toHaveValue('rebound');
  expect(await starts(page)).toBe(1);
});

test('while the Settings palette is open the shortcut records nothing for the card behind it', async ({
  page,
  daemon,
  project,
}) => {
  await page.addInitScript(installFakeRecognizer);
  await openUiCard(page, daemon, project, 'Behind the palette');
  await page.locator('#settings-btn').click();
  await expect(page.locator('#palette-input')).toBeFocused();
  await hold(page, VOICE);
  await release(page, VOICE);
  await expect(page.locator('#palette')).toBeVisible();
  expect(await starts(page)).toBe(0);
  await expect(mic(page)).toHaveAttribute('aria-pressed', 'false');
});

test('without speech recognition the shortcut does nothing (F1.7)', async ({ page, daemon, project }) => {
  await page.addInitScript(() => {
    for (const name of ['SpeechRecognition', 'webkitSpeechRecognition'])
      Object.defineProperty(window, name, { value: undefined, configurable: true, writable: true });
  });
  await openUiCard(page, daemon, project, 'No speech shortcut');
  // Whether the page took each key: a listener after the app's sees it.
  await page.evaluate(() => {
    const w = window as unknown as { __taken: boolean[] };
    w.__taken = [];
    document.addEventListener('keydown', (e) => w.__taken.push(e.defaultPrevented));
  });
  await composer(page).click();
  await hold(page, VOICE);
  await expect(mic(page)).toHaveAttribute('aria-pressed', 'false');
  await expect(mic(page)).toHaveAccessibleName('Dictate');
  await release(page, VOICE);
  await expect(mic(page)).toBeDisabled();
  // Every key went on through the page as if there were no shortcut.
  const taken = await page.evaluate(() => (window as unknown as { __taken: boolean[] }).__taken);
  expect(taken).toEqual(keysOf(VOICE).map(() => false));
});
