// What the panel holds, as plain data: its tabs (a card's side terminals and
// open files), the entries its menu offers, a registry of tab bodies, the
// stored list of a card's files, and the correction a place needs to name an
// open tab. Pure: no DOM.

import type { PanelKind, Place } from '../nav/place.ts';
import type { DiffLayout } from '../settings/schema.ts';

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

// The Pull requests tab: one for the card, when it is open.
export function prItems(open: boolean): PanelItem[] {
  return open ? [{ kind: 'pr' }] : [];
}

// The Pull requests tab's label: the number ("#304") of the one PR the card holds,
// "<count> PRs" for several, and the tab's name for none.
export function prLabel(prs: readonly { number: number }[]): string {
  if (prs.length === 0) return 'Pull requests';
  return prs.length === 1 ? `#${prs[0].number}` : `${prs.length} PRs`;
}

// A PR row's × names the PR it detaches.
export const detachLabel = (pr: { number: number }): string => `Detach pull request #${pr.number}`;
// The row's link shows only GitHub's mark, so its name says where it goes.
export const openLabel = (pr: { number: number }): string => `Open pull request #${pr.number} on GitHub`;

// The daemon path (under /api/sessions) that detaches `url` from card `id`.
export const detachPath = (id: string, url: string): string => `/${id}/prs?url=${encodeURIComponent(url)}`;

// A card with no branch previews each PR it holds from `gh pr diff`, under its row
// (#388); a worktree card lists its own branch's changes instead.
export const previewsPrs = (branch: string | null | undefined): boolean => !isWorktree(branch);

// The daemon path (under /api/sessions) of the changes of the PR card `id` holds at `url`.
export const prChangesPath = (id: string, url: string): string => `/${id}/prs/changes?url=${encodeURIComponent(url)}`;

// What a card with no branch shows of its PRs (#388): none, a hint; one, that PR's
// changes under its row; several, a list until one is `picked`, then that PR's
// changes with a way back. A picked PR the card no longer holds is the list again.
export type PlainPrView =
  | { kind: 'none' }
  | { kind: 'one'; url: string }
  | { kind: 'list' }
  | { kind: 'diff'; url: string };
export function plainPrView(prs: readonly { url: string }[], picked: string | null): PlainPrView {
  if (prs.length === 0) return { kind: 'none' };
  if (prs.length === 1) return { kind: 'one', url: prs[0].url };
  return picked && prs.some((p) => p.url === picked) ? { kind: 'diff', url: picked } : { kind: 'list' };
}

// What a card with no branch and no PR says in their place.
export const NO_PRS_HINT =
  'No pull requests yet. They show here when an agent runs tabsh pr add <url> or Create PR is used.';

// The control that leaves a PR's changes for the list of PRs.
export const BACK_LABEL = 'Back to pull requests';

// Split needs room for two columns of code: under this width (of the diff area, not
// the window) diffs draw Stacked, and the Split choice waits, kept, until it is wider.
export const SPLIT_MIN_WIDTH = 640;
export const SPLIT_NARROW_HINT = 'Split needs a wider panel';
export const diffStyleFor = (layout: DiffLayout, width: number): DiffLayout =>
  layout === 'split' && width >= SPLIT_MIN_WIDTH ? 'split' : 'unified';

// The name of a PR's list of changed files.
export const prFilesLabel = (pr: { number: number }): string => `Changed files in #${pr.number}`;

// What a PR's preview says when gh printed more than the daemon reads; null when it read it all.
export const partialNote = (partial: boolean): string | null =>
  partial ? 'The diff is over 2 MB: later files are not listed' : null;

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
// cleanup clears the branch; its Pull requests tab then lists no changed files.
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

// A card's tabs in the strip's order: the Explorer, its terminals, its files, then its Pull requests.
export function panelItems(
  explorer: boolean,
  sideIds: readonly string[],
  paths: readonly string[],
  pr = false,
): PanelItem[] {
  return [...explorerItems(explorer), ...termItems(sideIds), ...fileItems(paths), ...prItems(pr)];
}

// The files a worktree card's branch changed, as `GET /api/sessions/{id}/changes`
// answers: relative to `root`, the worktree.
export type ChangeStatus = 'A' | 'M' | 'D' | 'R';
export interface ChangedFile {
  path: string;
  status: ChangeStatus;
  from?: string;
}
export interface Changes {
  root: string;
  base: string;
  branch: string;
  files: ChangedFile[];
  // How many more changed files there were than the daemon lists.
  truncated: number;
  // The unified diff of the files above, in path order, and the files it leaves out.
  patch: string;
  skipped: { path: string; reason: SkipReason }[];
}
// A PR's changes, as `GET /api/sessions/{id}/prs/changes?url=<url>` answers from
// `gh pr diff`: the same list, patch and reasons, with paths the repo's (it may not be
// on this disk), and whether gh printed more than the daemon reads.
export type PrChanges = Pick<Changes, 'files' | 'truncated' | 'patch' | 'skipped'> & {
  url: string;
  partial: boolean;
};
// Why a changed file has no lines in the patch.
export type SkipReason = 'binary' | 'too-large' | 'budget' | 'not-a-file';

const STATUS_LABELS: Record<ChangeStatus, string> = { A: 'Added', M: 'Modified', D: 'Deleted', R: 'Renamed' };
export const statusLabel = (status: ChangeStatus): string => STATUS_LABELS[status];

// What a section says in place of lines.
const SKIP_NOTES: Record<SkipReason, string> = {
  binary: 'Binary file',
  'too-large': 'Too large to show',
  budget: 'Not shown: too many changes',
  'not-a-file': 'Not a regular file',
};
export const skippedNote = (reason: SkipReason): string => SKIP_NOTES[reason];

// What a rename adds to its row: where the file was.
export const changeNote = (f: ChangedFile): string | null => (f.status === 'R' && f.from ? `from ${f.from}` : null);

// The absolute path a row opens as a File tab; null for a deleted file, which is
// no longer on disk.
export function changeFile(root: string, f: ChangedFile): string | null {
  return f.status === 'D' ? null : `${root}/${f.path}`;
}

// The line saying how many changed files the list leaves out; null when it has them all.
export function unlisted(truncated: number): string | null {
  if (truncated <= 0) return null;
  return `${truncated} more ${truncated === 1 ? 'file' : 'files'} not shown`;
}

// An entry of the Panel menu: picking it opens a tab of `kind`.
export type PanelEntry = { kind: PanelKind; label: string };

const ENTRIES: readonly PanelEntry[] = [
  { kind: 'explorer', label: 'Explorer' },
  { kind: 'term', label: 'Terminal' },
  { kind: 'pr', label: 'Pull requests' },
];

// What the menu offers, on every card: a plain card can hold PRs too.
export function menuEntries(): readonly PanelEntry[] {
  return ENTRIES;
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
