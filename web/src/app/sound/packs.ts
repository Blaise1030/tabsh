// Typing sound packs: clackety's switches (MIT; recordings from kbsim and
// Mechvibes, see its NOTICE.md), each a lazily imported chunk. Keys are
// KeyboardEvent.code names. One keyboard plays every pack; it is never
// enable()d, since typing.ts owns the key listeners (so app shortcuts and lone
// modifiers stay silent).
import { clackety, type Keyboard, type SwitchName } from 'clackety';

let keyboard: Keyboard | null = null;

// After the machine sleeps, a context can wake up running but late, so every
// sample sounds a beat after its key. A fresh context doesn't, so the first
// sound after a sleep swaps in a fresh keyboard. A sleep shows up as a long
// gap between ticks of this timer; a hidden tab's throttled timer can look the
// same, which costs one harmless swap.
const SLEEP_GAP_MS = 30_000;
let lastTick = Date.now();
let slept = false;
let watching = false;

function watchForSleep(): void {
  if (watching) return;
  watching = true;
  setInterval(() => {
    const now = Date.now();
    if (now - lastTick > SLEEP_GAP_MS) slept = true;
    lastTick = now;
  }, 5_000);
}

function current(): Keyboard {
  watchForSleep();
  if (slept && keyboard) {
    keyboard.destroy().catch(() => {});
    keyboard = null;
  }
  slept = false;
  // Made inside a key's event, so its context starts running.
  keyboard ??= clackety({ volume: 0.6, pitch: 0.05 });
  // Safari parks a context as 'interrupted' across a sleep.
  keyboard.resume();
  return keyboard;
}

// Fetches and decodes a pack, so its first keystroke isn't silent.
export function loadPack(id: string): Promise<void> {
  return current().setSwitch(id as SwitchName);
}

// Plays a key's press in the given pack (a no-op switch when it's already on).
export function keyDown(id: string, code: string): void {
  const kb = current();
  kb.setSwitch(id as SwitchName).catch(() => {}); // a failed load retries on the next key
  kb.play(code, 'down').catch(() => {});
}

// Plays a key's release in the pack last pressed.
export function keyUp(code: string): void {
  keyboard?.play(code, 'up').catch(() => {});
}

// Lets the palette play a pack while it's highlighted, so you hear it before
// choosing it.
export function previewSound(setting: string): void {
  if (setting === 'off') return;
  keyDown(setting, 'KeyA');
  setTimeout(() => keyUp('KeyA'), 90);
}
