// Every key press in the app sounds, wherever focus is: a terminal, the
// editor, the palette, a dialog's fields. App shortcuts (palette, tab
// switching) and lone modifiers stay silent. The pack played is the one on
// screen, so the palette's typing-sound preview is heard as you type.
import { matchesKey } from '../settings/keys.ts';
import { current, KEYBINDINGS, onApply, onSaved } from '../settings/settings.ts';
import { keyDown, keyUp, loadPack } from './packs.ts';

const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);
const held = new Set<string>(); // e.code of keys whose press sounded

const isShortcut = (e: KeyboardEvent) =>
  (Object.keys(KEYBINDINGS) as (keyof typeof KEYBINDINGS)[]).some((id) => matchesKey(e, current.saved[id]));

export function initTypingSound(): void {
  window.addEventListener(
    'keydown',
    (e) => {
      // Held keys auto-repeat; only the first press sounds.
      const pack = current.applied.typingSound;
      if (pack === 'off' || e.repeat || e.isComposing || MODIFIERS.has(e.key) || isShortcut(e)) return;
      keyDown(pack, e.code);
      held.add(e.code);
    },
    { capture: true },
  );
  window.addEventListener(
    'keyup',
    (e) => {
      if (held.delete(e.code)) keyUp(e.code);
    },
    { capture: true },
  );
  // Load the pack now, saved or previewed, so the first keystroke isn't silent.
  const preload = (s: { typingSound: string }) => {
    if (s.typingSound !== 'off') loadPack(s.typingSound).catch(() => {});
  };
  onSaved(preload);
  onApply(preload);
}
