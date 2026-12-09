// Voice input's pure rules: whether this page can dictate, what the mic
// button's tooltip says, how the recognizer's final results become one text,
// and which recognizer errors the user hears about. No DOM: `node --test`
// loads this file.

/** Whether dictation can run here: `insecure` wins, as the browser won't open the microphone anyway. */
export type Support = 'ok' | 'insecure' | 'unsupported';

export function voiceSupport(page: { secure: boolean; recognizer: boolean }): Support {
  if (!page.secure) return 'insecure';
  if (!page.recognizer) return 'unsupported';
  return 'ok';
}

export const IDLE_TITLE = "Dictate: audio goes to your browser's speech service";
export const BLOCKED = 'Microphone access was blocked';

/** The mic button's tooltip: why it is disabled, or what pressing it does. */
export function micTitle(support: Support, listening: boolean): string {
  if (support === 'insecure') return 'Voice input needs localhost or HTTPS';
  if (support === 'unsupported') return "Voice input isn't supported in this browser";
  return listening ? 'Stop dictation' : IDLE_TITLE;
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
