// The pure rules of voice input: whether the page can dictate at all, what the
// mic button's tooltip says, how the recognizer's results become one text, and
// which recognizer errors the user is told about, and what a key press does to
// the push-to-talk shortcut.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  errorMessage,
  forTerminal,
  joinResults,
  micTitle,
  type ShortcutEvent,
  type ShortcutState,
  shortcutAction,
  voiceSupport,
} from './model.ts';

const idle: ShortcutState = { support: 'ok', voice: 'idle', held: false };
const heldDown: ShortcutState = { support: 'ok', voice: 'listening', held: true };
const press = (bound: boolean, repeat = false): ShortcutEvent => ({ type: 'keydown', code: 'Space', bound, repeat });
const up = (code: string): ShortcutEvent => ({ type: 'keyup', code });

test('F1.4 pressing the shortcut starts a recording; key repeat and other keys do nothing', () => {
  assert.equal(shortcutAction(press(true), 'alt+Space', idle), 'start');
  assert.equal(shortcutAction(press(true, true), 'alt+Space', idle), 'ignore');
  assert.equal(shortcutAction(press(true, true), 'alt+Space', heldDown), 'ignore');
  assert.equal(shortcutAction(press(false), 'alt+Space', idle), 'ignore');
});

test('F1.5 letting go of any key of the combination, or the window losing focus, stops it', () => {
  assert.equal(shortcutAction(up('AltLeft'), 'alt+Space', heldDown), 'stop');
  assert.equal(shortcutAction(up('AltRight'), 'alt+Space', heldDown), 'stop');
  assert.equal(shortcutAction(up('Space'), 'alt+Space', heldDown), 'stop');
  assert.equal(shortcutAction(up('ControlRight'), 'ctrl+alt+Space', heldDown), 'stop');
  assert.equal(shortcutAction(up('ShiftLeft'), 'ctrl+shift+Period', heldDown), 'stop');
  assert.equal(shortcutAction(up('MetaLeft'), 'meta+shift+KeyU', heldDown), 'stop');
  assert.equal(shortcutAction({ type: 'blur' }, 'alt+Space', heldDown), 'stop');
  // A key that isn't in the combination leaves it running.
  assert.equal(shortcutAction(up('ShiftLeft'), 'alt+Space', heldDown), 'ignore');
  assert.equal(shortcutAction(up('KeyA'), 'alt+Space', heldDown), 'ignore');
});

test('F1.5 a release or blur with nothing held (a recording the button started) leaves it running', () => {
  const button: ShortcutState = { support: 'ok', voice: 'listening', held: false };
  assert.equal(shortcutAction(up('AltLeft'), 'alt+Space', button), 'ignore');
  assert.equal(shortcutAction({ type: 'blur' }, 'alt+Space', button), 'ignore');
});

test('F1.6 the shortcut stops a running recording, and a press while the last text arrives is ignored', () => {
  assert.equal(shortcutAction(press(true), 'alt+Space', { support: 'ok', voice: 'listening', held: false }), 'stop');
  assert.equal(shortcutAction(press(true), 'alt+Space', { support: 'ok', voice: 'stopping', held: false }), 'ignore');
});

test('F1.7 F1.8 the shortcut does nothing where the page cannot dictate', () => {
  for (const support of ['unsupported', 'insecure'] as const) {
    assert.equal(shortcutAction(press(true), 'alt+Space', { ...idle, support }), 'ignore');
  }
});

test('the idle tooltip names the shortcut, whatever it is bound to', () => {
  assert.equal(micTitle('ok', false, '⌥Space'), "Dictate: audio goes to your browser's speech service (⌥Space)");
  assert.equal(
    micTitle('ok', false, 'Ctrl+Alt+Space'),
    "Dictate: audio goes to your browser's speech service (Ctrl+Alt+Space)",
  );
  assert.equal(micTitle('ok', true, '⌥Space'), 'Stop dictation');
  assert.equal(micTitle('unsupported', false, '⌥Space'), "Voice input isn't supported in this browser");
});

test('F2.3 for a terminal, each line break becomes a space, so nothing runs', () => {
  assert.equal(forTerminal('echo hi\nthere'), 'echo hi there');
  assert.equal(forTerminal('a\r\nb\rc'), 'a b c');
  assert.equal(forTerminal('one\n\ntwo'), 'one  two');
  assert.equal(forTerminal('git status'), 'git status');
});

test('for a terminal, no other control character reaches the shell either', () => {
  // Ctrl-O runs the line in readline; ESC[201~ ends a bracketed paste early; Ctrl-C, tab, DEL and C1 act as keys.
  assert.equal(forTerminal('ls\x0f'), 'ls ');
  assert.equal(forTerminal('a\x1b[201~rm'), 'a [201~rm');
  assert.equal(forTerminal('x\x03y\tz\x7fw\x9bv'), 'x y z w v');
  assert.equal(forTerminal('café – naïve'), 'café – naïve');
});

test('F2.4 every mic, the terminal’s included, is titled from the one support check', () => {
  const title = (page: { secure: boolean; recognizer: boolean }) => micTitle(voiceSupport(page), false);
  assert.equal(title({ secure: true, recognizer: false }), "Voice input isn't supported in this browser");
  assert.equal(title({ secure: false, recognizer: true }), 'Voice input needs localhost or HTTPS');
  assert.equal(title({ secure: true, recognizer: true }), "Dictate: audio goes to your browser's speech service");
});

test('F1.7 a browser without speech recognition is unsupported, and the mic says so', () => {
  assert.equal(voiceSupport({ secure: true, recognizer: false }), 'unsupported');
  assert.equal(micTitle('unsupported', false), "Voice input isn't supported in this browser");
});

test('F1.8 a page that is not a secure context is insecure, even with a recognizer, and the mic says so', () => {
  assert.equal(voiceSupport({ secure: false, recognizer: true }), 'insecure');
  assert.equal(voiceSupport({ secure: false, recognizer: false }), 'insecure');
  assert.equal(micTitle('insecure', false), 'Voice input needs localhost or HTTPS');
});

test('a secure page with a recognizer can dictate; the idle tooltip names where audio goes', () => {
  assert.equal(voiceSupport({ secure: true, recognizer: true }), 'ok');
  assert.equal(micTitle('ok', false), "Dictate: audio goes to your browser's speech service");
  assert.equal(micTitle('ok', true), 'Stop dictation');
});

test('F1.9 a refused microphone is reported; no speech and an abort are not', () => {
  assert.equal(errorMessage('not-allowed'), 'Microphone access was blocked');
  assert.equal(errorMessage('service-not-allowed'), 'Microphone access was blocked');
  assert.equal(errorMessage('no-speech'), null);
  assert.equal(errorMessage('aborted'), null);
});

test('any other recognizer error is reported, not swallowed', () => {
  assert.match(errorMessage('network') ?? '', /speech service/);
  assert.match(errorMessage('audio-capture') ?? '', /microphone/i);
  assert.match(errorMessage('something-new') ?? '', /something-new/);
});

test('the final segments join into one trimmed text', () => {
  assert.equal(joinResults(['run the', ' tests ']), 'run the tests');
  assert.equal(joinResults([' hello']), 'hello');
  assert.equal(joinResults([]), '');
  assert.equal(joinResults(['', '  ']), '');
});
