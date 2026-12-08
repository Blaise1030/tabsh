// What Enter does in the chat composer. Pure, so it is unit-tested.

export interface ComposerKeyEvent {
  key: string;
  shiftKey: boolean;
  metaKey: boolean;
  ctrlKey: boolean;
  isComposing: boolean;
  keyCode: number;
}

/**
 * Enter sends (or queues while busy); ⌘/Ctrl+Enter steers a busy turn;
 * Shift+Enter is a newline. Null leaves the key to the textarea, as for the
 * Enter that commits an IME composition (keyCode 229 is how Safari reports it).
 */
export function composerKey(e: ComposerKeyEvent, busy: boolean): 'send' | 'steer' | null {
  if (e.key !== 'Enter' || e.shiftKey) return null;
  if (e.isComposing || e.keyCode === 229) return null;
  if (busy && (e.metaKey || e.ctrlKey)) return 'steer';
  return 'send';
}
