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

// The switch asked for, and whether it has loaded: until it has, keys stay
// silent, since clackety's play() would queue them and sound them all at once.
let selected = '';
let ready = false;
let loading: Promise<void> = Promise.resolve();

function current(): Keyboard {
  watchForSleep();
  if (slept && keyboard) {
    keyboard.destroy().catch(() => {});
    keyboard = null;
  }
  slept = false;
  if (!keyboard) {
    // Its context may start suspended outside a gesture; resume() below, in a key's event, wakes it.
    keyboard = clackety({ volume: 0.6, pitch: 0.05 });
    selected = '';
  }
  // Also wakes a context Safari parked as 'interrupted' across a sleep.
  keyboard.resume();
  return keyboard;
}

function select(id: string): Keyboard {
  const kb = current();
  if (id !== selected) {
    selected = id;
    ready = false;
    loading = kb.setSwitch(id as SwitchName).then(
      () => {
        if (selected === id && kb === keyboard) ready = true;
      },
      (err) => {
        if (selected === id) selected = ''; // the next key retries
        throw err;
      },
    );
  }
  return kb;
}

// Fetches and decodes a pack, so its first keystroke isn't silent.
export function loadPack(id: string): Promise<void> {
  select(id);
  return loading;
}

// Plays a key's press in the given pack, once it has loaded.
export function keyDown(id: string, code: string): void {
  const kb = select(id);
  if (ready) kb.play(code, 'down').catch(() => {});
}

// Plays a key's release in the pack on now.
export function keyUp(code: string): void {
  if (ready) keyboard?.play(code, 'up').catch(() => {});
}

// Lets the palette play a pack while it's highlighted, so you hear it before
// choosing it.
export function previewSound(setting: string): void {
  if (setting === 'off') return;
  const play = () => {
    if (selected !== setting) return; // another row was highlighted meanwhile
    keyDown(setting, 'KeyA');
    setTimeout(() => keyUp('KeyA'), 90);
  };
  loadPack(setting).then(play, () => {});
}
