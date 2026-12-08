// The panel's open File tabs, Explorer tabs and Pull request tabs, per card, and the tab each card
// last had selected. What a card has open is kept in this browser (`tabsh.panel`) and read
// back on a reload; the terminals are the daemon's, so they are not here, and the selected
// tab is the URL's. Written by the panel step (a file, the Explorer or the Pull request
// opened), by the files' own events (a path the daemon resolved, a file that could not be
// read) and by a tab's close.

import { readRemembered, writeRemembered } from '../files/remember.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import {
  addPath,
  dropPath,
  type PanelItem,
  readStored,
  renamePath,
  type StoredCard,
  withOpen,
  writeStored,
} from './model.ts';

const NONE: readonly string[] = [];

const stored = (() => {
  const { panel, legacy } = readRemembered();
  const read = readStored(panel, legacy);
  // An earlier version's `tabsh.files` is read once: from here the files are `tabsh.panel`'s.
  if (legacy !== null) writeRemembered(writeStored(read));
  return read;
})();

const [lists, setLists] = syncSignal<Readonly<Record<string, readonly string[]>>>(
  Object.fromEntries(Object.entries(stored).map(([card, c]) => [card, c.files])),
);

// The card's open files, in the order they were opened; follows changes.
export const filesOf = (card: string | null): readonly string[] => (card ? (lists()[card] ?? NONE) : NONE);

// Writes over what is stored now, not over what this page read at load: another
// window of the app keeps its own cards' tabs there too.
function persist(change: (cards: Record<string, StoredCard>) => void): void {
  const { panel, legacy } = readRemembered();
  const cards = readStored(panel, legacy);
  change(cards);
  writeRemembered(writeStored(cards));
}

const cardOf = (cards: Record<string, StoredCard>, card: string): StoredCard =>
  cards[card] ?? { files: NONE, explorer: false, pr: false };

function set(card: string, paths: readonly string[]): void {
  const now = lists();
  if ((now[card] ?? NONE) === paths) return;
  const next = { ...now };
  if (paths.length) next[card] = paths;
  else delete next[card];
  setLists(next);
  persist((cards) => {
    cards[card] = { ...cardOf(cards, card), files: paths };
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
// active card's. Likewise the cards whose Pull request tab is open. Each is
// kept in this browser with the card's files.
function openSet(key: 'explorer' | 'pr') {
  const [cards, setCards] = syncSignal<ReadonlySet<string>>(
    new Set(Object.entries(stored).flatMap(([card, c]) => (c[key] ? [card] : []))),
  );
  return {
    has: (card: string | null): boolean => !!card && cards().has(card),
    ids: (): ReadonlySet<string> => cards(),
    set(card: string, open: boolean): void {
      const now = cards();
      const next = withOpen(now, card, open);
      if (next === now) return;
      setCards(next);
      persist((all) => {
        all[card] = { ...cardOf(all, card), [key]: open };
      });
    },
  };
}
const explorers = openSet('explorer');
const prs = openSet('pr');
export const explorerOf = explorers.has;
export const setExplorerOf = explorers.set;
export const prOf = prs.has;
export const setPrOf = prs.set;

// Cards that are gone take their files, their Explorer and their Pull request with them.
export function pruneFiles(cardIds: readonly string[]): void {
  for (const card of explorers.ids()) if (!cardIds.includes(card)) explorers.set(card, false);
  for (const card of prs.ids()) if (!cardIds.includes(card)) prs.set(card, false);
  const now = lists();
  const gone = Object.keys(now).filter((id) => !cardIds.includes(id));
  if (!gone.length) return;
  const next = { ...now };
  for (const id of gone) delete next[id];
  setLists(next);
  persist((cards) => {
    for (const id of Object.keys(cards)) if (!cardIds.includes(id)) delete cards[id];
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
