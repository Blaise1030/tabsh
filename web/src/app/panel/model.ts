// What the panel holds, as plain data: its tabs (a card's side terminals and
// open files), the entries its menu offers, a registry of tab bodies, the
// stored list of a card's files, and the correction a place needs to name an
// open tab. Pure: no DOM.

import type { PanelKind, Place } from '../nav/place.ts';

// One tab.
export type PanelItem =
  | { kind: 'explorer' }
  | { kind: 'pr' }
  | { kind: 'term'; id: string }
  | { kind: 'file'; path: string };

export function itemKey(item: PanelItem): string {
  if (item.kind === 'explorer' || item.kind === 'pr') return item.kind;
  return item.kind === 'term' ? `term:${item.id}` : `file:${item.path}`;
}

// The Explorer tab: one for the card, when it is open.
export function explorerItems(open: boolean): PanelItem[] {
  return open ? [{ kind: 'explorer' }] : [];
}

// The Pull request tab: one for the card, when it is open.
export function prItems(open: boolean): PanelItem[] {
  return open ? [{ kind: 'pr' }] : [];
}

// A kind with one tab per card: picking it again selects that tab, never a second.
export function isSingleton(kind: PanelKind): kind is 'explorer' | 'pr' {
  return kind === 'explorer' || kind === 'pr';
}

// The cards whose singleton tab is open, once `card`'s is opened or closed: the very
// same set when nothing changes (opening an open tab, closing a closed one), else a
// new one; the read set is never changed.
export function withOpen(cards: ReadonlySet<string>, card: string, open: boolean): ReadonlySet<string> {
  if (cards.has(card) === open) return cards;
  const next = new Set(cards);
  if (open) next.add(card);
  else next.delete(card);
  return next;
}

// A worktree card is one with a branch (what the card menu's Create PR tests). Merge
// cleanup clears the branch, and the Pull request is then no longer offered.
export function isWorktree(branch: string | null | undefined): boolean {
  return !!branch;
}

// The card's terminal tabs, in the order of its side terminals.
export function termItems(sideIds: readonly string[]): PanelItem[] {
  return sideIds.map((id) => ({ kind: 'term', id }));
}

// The card's File tabs, in the order they were opened.
export function fileItems(paths: readonly string[]): PanelItem[] {
  return paths.map((path) => ({ kind: 'file', path }));
}

// A card's tabs in the strip's order: the Explorer, its terminals, its files, then its Pull request.
export function panelItems(
  explorer: boolean,
  sideIds: readonly string[],
  paths: readonly string[],
  pr = false,
): PanelItem[] {
  return [...explorerItems(explorer), ...termItems(sideIds), ...fileItems(paths), ...prItems(pr)];
}

// An entry of the Panel menu: picking it opens a tab of `kind`.
export type PanelEntry = { kind: PanelKind; label: string };

const ENTRIES: readonly PanelEntry[] = [
  { kind: 'explorer', label: 'Explorer' },
  { kind: 'term', label: 'Terminal' },
];
const WORKTREE_ENTRIES: readonly PanelEntry[] = [...ENTRIES, { kind: 'pr', label: 'Pull request' }];

// What the menu offers: the Pull request only on a worktree card.
export function menuEntries(worktree = false): readonly PanelEntry[] {
  return worktree ? WORKTREE_ENTRIES : ENTRIES;
}

// Tab bodies by the kind of their tab: each feature registers its own, so the
// panel never names one.
export function createRegistry<B>(): {
  register(kind: PanelKind, body: B): void;
  get(kind: PanelKind): B | undefined;
  kinds(): PanelKind[];
} {
  const bodies = new Map<PanelKind, B>();
  return {
    register(kind, body) {
      if (!bodies.has(kind)) bodies.set(kind, body);
    },
    get: (kind) => bodies.get(kind),
    kinds: () => [...bodies.keys()],
  };
}

// Opening a file: its tab is added after the others, unless it is open, when
// the list is the same one (and the tab is only selected).
export function addPath(paths: readonly string[], path: string): readonly string[] {
  return paths.includes(path) ? paths : [...paths, path];
}

export function dropPath(paths: readonly string[], path: string): readonly string[] {
  return paths.includes(path) ? paths.filter((p) => p !== path) : paths;
}

// A file the daemon resolved to another path (a link's `src/a.rs` is
// `/repo/src/a.rs`): the tab keeps its place, and a tab already open for the
// resolved path absorbs it.
export function renamePath(paths: readonly string[], from: string, to: string): readonly string[] {
  if (from === to) return paths;
  if (!paths.includes(from)) return addPath(paths, to);
  if (paths.includes(to)) return dropPath(paths, from);
  return paths.map((p) => (p === from ? to : p));
}

// Only an absolute path names one file whatever the card's folder; a link's
// relative path is a tab only once the daemon has resolved it.
export const isResolved = (path: string): boolean => path.startsWith('/');

// Tab names: a file's own name, with its folder when two open files share one.
export function tabLabels(paths: readonly string[]): string[] {
  const parts = paths.map((p) => p.split('/').filter(Boolean));
  const name = (p: string[]) => p[p.length - 1] ?? '';
  const taken = new Map<string, number>();
  for (const p of parts) taken.set(name(p), (taken.get(name(p)) ?? 0) + 1);
  return parts.map((p, i) => {
    if ((taken.get(name(p)) ?? 0) < 2) return name(p) || paths[i];
    return p.length > 1 ? `${p[p.length - 2]}/${name(p)}` : name(p);
  });
}

// What a card has open, as kept in this browser: `tabsh.panel` holds
// `{ [card]: { files: [path, …], explorer?: true, pr?: true } }`: the open File
// paths, and whether its Explorer and Pull request tabs are open. The selected
// tab is the URL's, and the terminals the daemon's, so neither is here. The
// tab list of an earlier version, `tabsh.files` (`{ [card]: path }`), is read
// when there is no `tabsh.panel` yet.
const MAX_FILES = 100;
const MAX_PATH = 4096;

function parseJson(raw: string | null): unknown {
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function cleanPaths(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const out: string[] = [];
  for (const p of v) if (typeof p === 'string' && p && p.length <= MAX_PATH && !out.includes(p)) out.push(p);
  return out.slice(0, MAX_FILES);
}

export type StoredCard = { files: readonly string[]; explorer: boolean; pr: boolean };

const isEmpty = (c: StoredCard): boolean => !c.files.length && !c.explorer && !c.pr;

export function readStored(panel: string | null, legacy: string | null): Record<string, StoredCard> {
  const out: Record<string, StoredCard> = {};
  const now = parseJson(panel);
  if (isRecord(now)) {
    for (const [card, entry] of Object.entries(now)) {
      if (!isRecord(entry)) continue;
      const stored = { files: cleanPaths(entry.files), explorer: entry.explorer === true, pr: entry.pr === true };
      if (!isEmpty(stored)) out[card] = stored;
    }
    return out;
  }
  const old = parseJson(legacy);
  if (isRecord(old)) {
    for (const [card, path] of Object.entries(old)) {
      const files = cleanPaths([path]);
      if (files.length) out[card] = { files, explorer: false, pr: false };
    }
  }
  return out;
}

// A card with nothing open is not written; a flag only when it is set.
export function writeStored(cards: Readonly<Record<string, StoredCard>>): string {
  const out: Record<string, { files: readonly string[]; explorer?: true; pr?: true }> = {};
  for (const [card, c] of Object.entries(cards)) {
    if (isEmpty(c)) continue;
    out[card] = {
      files: c.files,
      ...(c.explorer ? { explorer: true as const } : {}),
      ...(c.pr ? { pr: true as const } : {}),
    };
  }
  return JSON.stringify(out);
}

type Sel = Pick<Place, 'panel' | 'term' | 'file'>;

const sameItem = (a: PanelItem, b: PanelItem): boolean => itemKey(a) === itemKey(b);

// The patch that selects `item`.
function select(item: PanelItem): Partial<Sel> {
  if (item.kind === 'explorer' || item.kind === 'pr') return { panel: item.kind };
  return item.kind === 'term' ? { panel: 'term', term: item.id } : { panel: 'file', file: item.path };
}

// The patch that makes `place` name an open tab, or undefined when it already
// does: tabs open and none selected selects `last` (the card's previous
// selection, when still open) or the first; a terminal or file that is not
// open (closed, or never was) gives way the same, the Explorer included;
// `panel=file` without a file selects the card's last file; no tabs closes the
// panel.
export function reconcile(items: readonly PanelItem[], place: Sel, last?: PanelItem | null): Partial<Sel> | undefined {
  if (place.panel === 'term' && items.some((i) => i.kind === 'term' && i.id === place.term)) return undefined;
  if (place.panel === 'file' && place.file !== null && items.some((i) => i.kind === 'file' && i.path === place.file)) {
    return undefined;
  }
  if (place.panel === 'explorer' && items.some((i) => i.kind === 'explorer')) return undefined;
  if (place.panel === 'pr' && items.some((i) => i.kind === 'pr')) return undefined;
  if (place.panel === 'file' && place.file === null) {
    const files = items.filter((i) => i.kind === 'file');
    const lastFile = files[files.length - 1];
    if (lastFile) return select(lastFile);
  }
  const pick = (last && items.find((i) => sameItem(i, last))) || items[0];
  if (pick) return select(pick);
  return place.panel === null ? undefined : { panel: null, term: null };
}
