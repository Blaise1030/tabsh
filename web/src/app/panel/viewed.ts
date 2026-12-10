// The Pull requests tab's Viewed ticks, kept in this browser (`tabsh.viewed`): per card,
// per list (the branch's own changes, or a PR's by URL) and per file, each the print of the
// diff the file had when it was ticked (model.ts's `diffPrint`). Read at load; written when
// a file is ticked or unticked, when a tick goes stale (the file's diff changed) and when
// cards are gone (`pruneViewedCards`, with the panel's other per-card state).

import { syncSignal } from '../kit/sync-signal.ts';
import { pruneViewed, readViewed, type Viewed, viewedPrint, withViewed, writeViewed } from './model.ts';

const KEY = 'tabsh.viewed';

function readText(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

const [ticks, setTicks] = syncSignal<Viewed>(readViewed(readText()));

// Writes over what is stored now, not what this page read at load: another window of
// the app keeps its own ticks there too.
function persist(change: (v: Viewed) => Viewed): void {
  setTicks(change(ticks()));
  try {
    const now = readViewed(readText());
    const next = change(now);
    if (next === now) return;
    if (Object.keys(next).length) localStorage.setItem(KEY, writeViewed(next));
    else localStorage.removeItem(KEY);
  } catch {}
}

// The print the file was ticked at, or null; follows changes.
export const tickOf = (card: string, list: string, path: string): string | null =>
  viewedPrint(ticks(), card, list, path);

// Ticks the file at `print`, or clears its tick for null.
export function setTick(card: string, list: string, path: string, print: string | null): void {
  if (tickOf(card, list, path) === print) return;
  persist((v) => withViewed(v, card, list, path, print));
}

// Cards that are gone take their ticks with them.
export function pruneViewedCards(cardIds: readonly string[]): void {
  persist((v) => pruneViewed(v, cardIds));
}
