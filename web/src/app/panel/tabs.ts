// The panel's open File tabs and Explorer tabs, per card, and the tab each card
// last had selected. The files are kept in this browser (`tabsh.panel`) and read
// back on a reload; the terminals are the daemon's, so they are not here. Whether
// a card's Explorer is open is kept in memory for now (a reload brings back the
// one the place selects). Written by the panel step (a file or the Explorer
// opened), by the files' own events (a path the daemon resolved, a file that
// could not be read) and by a tab's close.

import { readRemembered, writeRemembered } from '../files/remember.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { addPath, dropPath, type PanelItem, readStoredFiles, renamePath, writeStoredFiles } from './model.ts';

const NONE: readonly string[] = [];

const [lists, setLists] = syncSignal<Readonly<Record<string, readonly string[]>>>(
  (() => {
    const { panel, legacy } = readRemembered();
    const read = readStoredFiles(panel, legacy);
    // An earlier version's `tabsh.files` is read once: from here the files are `tabsh.panel`'s.
    if (legacy !== null) writeRemembered(writeStoredFiles(read));
    return read;
  })(),
);

// The card's open files, in the order they were opened; follows changes.
export const filesOf = (card: string | null): readonly string[] => (card ? (lists()[card] ?? NONE) : NONE);

// Writes over what is stored now, not over what this page read at load: another
// window of the app keeps its own cards' files there too.
function persist(change: (stored: Record<string, readonly string[]>) => void): void {
  const { panel, legacy } = readRemembered();
  const stored: Record<string, readonly string[]> = readStoredFiles(panel, legacy);
  change(stored);
  writeRemembered(writeStoredFiles(stored));
}

function set(card: string, paths: readonly string[]): void {
  const now = lists();
  if ((now[card] ?? NONE) === paths) return;
  const next = { ...now };
  if (paths.length) next[card] = paths;
  else delete next[card];
  setLists(next);
  persist((stored) => {
    if (paths.length) stored[card] = paths;
    else delete stored[card];
  });
}

export const addFile = (card: string, path: string): void => set(card, addPath(filesOf(card), path));
export const dropFile = (card: string, path: string): void => set(card, dropPath(filesOf(card), path));
export const renameFile = (card: string, from: string, to: string): void =>
  set(card, renamePath(filesOf(card), from, to));

// The last file a card had open: where a launch with no file in its link starts.
export function lastFileOf(card: string | null): string | null {
  const files = filesOf(card);
  return files[files.length - 1] ?? null;
}

// The cards whose Explorer tab is open: one per card, and the tree is the
// active card's.
const [explorers, setExplorers] = syncSignal<ReadonlySet<string>>(new Set());
export const explorerOf = (card: string | null): boolean => !!card && explorers().has(card);
export function setExplorerOf(card: string, open: boolean): void {
  const now = explorers();
  if (now.has(card) === open) return;
  const next = new Set(now);
  if (open) next.add(card);
  else next.delete(card);
  setExplorers(next);
}

// Cards that are gone take their files and their Explorer with them.
export function pruneFiles(cardIds: readonly string[]): void {
  for (const card of explorers()) if (!cardIds.includes(card)) setExplorerOf(card, false);
  const now = lists();
  const gone = Object.keys(now).filter((id) => !cardIds.includes(id));
  if (!gone.length) return;
  const next = { ...now };
  for (const id of gone) delete next[id];
  setLists(next);
  persist((stored) => {
    for (const id of Object.keys(stored)) if (!cardIds.includes(id)) delete stored[id];
  });
}

// The tab each card had selected last, in memory: a switch back to the card
// selects it again, and a closed tab hands the selection to its neighbour.
const picks = new Map<string, PanelItem>();
export const lastPick = (card: string): PanelItem | null => picks.get(card) ?? null;
export function setLastPick(card: string, item: PanelItem | null): void {
  if (item) picks.set(card, item);
  else picks.delete(card);
}
