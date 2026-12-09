// Voice input's pure rules: whether this page can dictate, what the mic
// button's tooltip says, how the recognizer's final results become one text,
// and which recognizer errors the user hears about, and what a key does to the
// push-to-talk shortcut. No DOM: `node --test` loads this file.

/** Whether dictation can run here: `insecure` wins, as the browser won't open the microphone anyway. */
export type Support = 'ok' | 'insecure' | 'unsupported';

export function voiceSupport(page: { secure: boolean; recognizer: boolean }): Support {
  if (!page.secure) return 'insecure';
  if (!page.recognizer) return 'unsupported';
  return 'ok';
}

export const IDLE_TITLE = "Dictate: audio goes to your browser's speech service";
export const BLOCKED = 'Microphone access was blocked';

/** The mic button's tooltip: why it is disabled, or what pressing it does, with the voice shortcut. */
export function micTitle(support: Support, listening: boolean, shortcut?: string): string {
  if (support === 'insecure') return 'Voice input needs localhost or HTTPS';
  if (support === 'unsupported') return "Voice input isn't supported in this browser";
  if (listening) return 'Stop dictation';
  return shortcut ? `${IDLE_TITLE} (${shortcut})` : IDLE_TITLE;
}

/**
 * A key event as the push-to-talk shortcut sees it. `bound` is whether a
 * keydown is the shortcut's combination (main.ts's matcher decides).
 */
export type ShortcutEvent =
  | { type: 'keydown'; code: string; repeat: boolean; bound: boolean }
  | { type: 'keyup'; code: string }
  | { type: 'blur' };

/** `held`: the running recording is the shortcut's, started by a press not yet let go. */
export type ShortcutState = { support: Support; voice: 'idle' | 'listening' | 'stopping'; held: boolean };

// The key codes of a combination's modifiers, either side of the keyboard.
const MODIFIER_CODES: Record<string, string> = { ctrl: 'Control', alt: 'Alt', shift: 'Shift', meta: 'Meta' };

/** Whether `code` is one of the keys of `combo` (`modifier+…+code`). */
function inCombo(code: string, combo: string): boolean {
  const parts = combo.split('+');
  const key = parts.pop();
  if (code === key) return true;
  return parts.some((m) => code === `${MODIFIER_CODES[m]}Left` || code === `${MODIFIER_CODES[m]}Right`);
}

/**
 * Push to talk: pressing the combination starts a recording (or stops one
 * that runs, F1.6); letting go of any of its keys, or the window losing focus,
 * stops the one it started. Key repeat never starts a second one.
 */
export function shortcutAction(e: ShortcutEvent, combo: string, state: ShortcutState): 'start' | 'stop' | 'ignore' {
  if (e.type === 'blur') return state.held ? 'stop' : 'ignore';
  if (e.type === 'keyup') return state.held && inCombo(e.code, combo) ? 'stop' : 'ignore';
  if (state.support !== 'ok' || !e.bound || e.repeat) return 'ignore';
  if (state.voice === 'idle') return 'start';
  return state.voice === 'listening' ? 'stop' : 'ignore';
}

/** The final results of one recording, as one text. */
export function joinResults(segments: readonly string[]): string {
  return segments
    .map((s) => s.trim())
    .filter(Boolean)
    .join(' ');
}

/** What to tell the user about a recognizer error code, or null for one that isn't a failure. */
export function errorMessage(code: string): string | null {
  switch (code) {
    case 'no-speech':
    case 'aborted':
      return null;
    case 'not-allowed':
    case 'service-not-allowed':
      return BLOCKED;
    case 'audio-capture':
      return 'No microphone was found';
    case 'network':
      return "Voice input couldn't reach the speech service";
    default:
      return `Voice input stopped (${code})`;
  }
}

/**
 * Dictated text for a shell prompt: each line break, and every other control
 * character (C0, DEL, C1: Ctrl-O, ESC, a bracketed paste's end), becomes a
 * space, so pasting it never runs a command or acts as a key.
 */
export function forTerminal(text: string): string {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: matching control characters is the point.
  return text.replace(/\r\n/g, ' ').replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ');
}
