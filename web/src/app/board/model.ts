// The board's data, with no DOM: statuses, columns, and the small
// calculations the view needs.

import type { CardPr } from '../sessions/store.ts';
import { STATUS_NAMES } from './glyph.ts';
import { type PrBadge, type PrState, prBadge } from './worktree.ts';

export type Status = 'backlog' | 'in_progress' | 'needs_input' | 'completed' | 'archived';
export const STATUSES: Status[] = ['backlog', 'in_progress', 'needs_input', 'completed', 'archived'];

// The stages a card moves through; the board shows Archived after them.
export const COLUMNS: { status: Status; name: string }[] = [
  { status: 'backlog', name: 'Backlog' },
  { status: 'in_progress', name: 'In progress' },
  { status: 'needs_input', name: 'Needs input' },
  { status: 'completed', name: 'Completed' },
];

export interface Card {
  status: Status;
  statusAt: number; // unix seconds
  note: string | null;
  cwd: string | null;
  // Its first prompt while the card waits in Backlog for its drag, and the
  // agent launch template that runs it. Both once it starts.
  prompt: string | null;
  command: string | null;
  // The agent it runs, by command, for its icon.
  agent: string | null;
  // Worktree card fields: null on a plain card. `prError` is local only
  // (Create PR failed); the rest come from the daemon.
  branch: string | null;
  // The pull requests the card holds, in the order they were added.
  prs: CardPr[];
  prError: string | null;
  /** Why a worktree was kept, or a missing-repo/branch report. */
  cleanupNote: string | null;
  // A worktree card's repo, by name (its folder is named for the card): null on a plain card.
  repo: string | null;
  // The issue a factory card serves; null on a manual card.
  factoryIssue: number | null;
  factoryStage: string | null;
  // The `owner/name` the factory card's issue belongs to: an issue number alone names nothing.
  factoryRepo: string | null;
}

export type { CardPr };

// What a session or `pr` event says of a card's pull requests.
export interface PrFields {
  prs?: CardPr[];
  pr_url?: string | null;
  pr_state?: string | null;
  branch?: string | null;
}

// A card's pull requests. An older daemon sends no `prs`, only `pr_url` and
// `pr_state` (empty strings in its `pr` event when there is none): that is a
// one-PR list, its head the card's branch, so Create PR stays hidden as before.
export function prsOf(info: PrFields): CardPr[] {
  if (Array.isArray(info.prs)) return info.prs;
  if (!info.pr_url) return [];
  const number = Number(info.pr_url.match(/\/pull\/(\d+)\/?$/)?.[1] ?? 0);
  const state = info.pr_state === 'merged' || info.pr_state === 'closed' ? info.pr_state : 'open';
  return [{ url: info.pr_url, number, title: '', head: info.branch ?? '', state }];
}

// How many PR badges a board card shows before the rest fold into "+N".
const SHOWN_PR_BADGES = 3;

// A board card's PR badges: one per PR, in added order, each reading
// "#<number> <State>" and linking to its PR; past three, the first three and a "+N" mark whose title lists the rest.
// With `all` (a row's hovercard), every PR is a badge and none folds.
export function boardPrBadges(
  prs: readonly CardPr[],
  opts: { all?: boolean } = {},
): {
  badges: (PrBadge & { number: number; url: string })[];
  more: { label: string; title: string } | null;
} {
  const shown = opts.all ? prs.length : SHOWN_PR_BADGES;
  const badges = prs.slice(0, shown).flatMap((p) => {
    const badge = prBadge(p.state);
    return badge ? [{ ...badge, label: `#${p.number} ${badge.label}`, number: p.number, url: p.url }] : [];
  });
  const rest = prs.slice(shown);
  const more = rest.length ? { label: `+${rest.length}`, title: rest.map((p) => `#${p.number}`).join(', ') } : null;
  return { badges, more };
}

// The project a card is in, for its badge: a worktree card's repo, else its folder's name.
export function projectOf(card: Pick<Card, 'repo' | 'cwd'>): string {
  if (card.repo) return card.repo;
  const parts = (card.cwd ?? '').split(/[\\/]/).filter(Boolean);
  return parts.at(-1) ?? '~';
}

// A project's badge: two letters, the first of each of its first two words, or of a
// one-word name its first and last (tabsh: TH).
export function projectInitials(name: string): string {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return '~';
  const [a, b] = words;
  const two = b ? a[0] + b[0] : a.length > 1 ? a[0] + a[a.length - 1] : a[0];
  return two.toUpperCase();
}

/** Whether an event is about the cards this page lists in `mode` (an older daemon sends no scope). */
export const inScope = (ev: { scope?: string }, mode: 'manual' | 'factory'): boolean =>
  ev.scope === undefined || ev.scope === 'all' || ev.scope === mode;

/** Whether a board event is for this page: the board is manual mode, so an event of the factory's scope is not. */
export const inManualScope = (ev: { scope?: string }): boolean => ev.scope !== 'factory';

export const asStatus = (v: unknown): Status => (STATUSES.includes(v as Status) ? (v as Status) : 'backlog');

// Items by status, each list in the order given (the tab order).
export function group<T extends { card: Card }>(items: T[]): Record<Status, T[]> {
  const out = Object.fromEntries(STATUSES.map((s) => [s, [] as T[]])) as Record<Status, T[]>;
  for (const x of items) out[x.card.status].push(x);
  return out;
}

// Focus's places for the cards (already filtered): `top` is Needs input then
// Completed, each by `statusAt`, newest first, and the card later in the tab
// order first when they tie (a hook-moved card goes to the end of its
// column); the other places keep the order given (the tab order).
export function focusRegions<T extends { card: Card }>(
  items: T[],
): { top: T[]; backlog: T[]; working: T[]; settled: T[] } {
  const g = group(items);
  const newest = (list: T[]) =>
    list
      .map((x, i) => ({ x, i }))
      .sort((a, b) => b.x.card.statusAt - a.x.card.statusAt || b.i - a.i)
      .map(({ x }) => x);
  return {
    top: [...newest(g.needs_input), ...newest(g.completed)],
    backlog: g.backlog,
    working: g.in_progress,
    settled: g.archived,
  };
}

// How long a card has been in its status: now, 5m, 3h, 2d.
export function since(statusAt: number, nowSec: number): string {
  const s = Math.max(0, nowSec - statusAt);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

// A folder with the home directory written as ~.
export function shortPath(p: string | null): string {
  if (!p) return '';
  return p.replace(/^\/(Users|home)\/[^/]+(?=\/|$)/, '~');
}

// The folder's own name: the last segment of its path. Home alone stays ~.
export function folderName(p: string | null): string {
  const short = shortPath(p);
  if (!short) return '';
  const parts = short.split('/').filter(Boolean);
  return parts.at(-1) ?? short;
}

// The folders cards are in, most recently moved card first, without repeats.
export function foldersOf(items: { card: Card }[]): string[] {
  const sorted = [...items].sort((a, b) => b.card.statusAt - a.card.statusAt);
  return [...new Set(sorted.map((x) => x.card.cwd).filter((c): c is string => !!c))];
}

// The folders offered when making a card: the same list, capped.
export function recentFolders(items: { card: Card }[], limit = 8): string[] {
  return foldersOf(items).slice(0, limit);
}

// Tags in use, in the order they first show up.
export function tagsInUse(items: { tags: string[] }[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const { tags } of items) {
    for (const tag of tags) {
      if (seen.has(tag)) continue;
      seen.add(tag);
      out.push(tag);
    }
  }
  return out;
}

// The whole tab order after dropping `movedId` into `status`'s column:
// before `beforeId`, or after that column's last card (at the very end when
// the column is empty).
export function dropOrder(
  items: { id: string; card: Card }[],
  movedId: string,
  status: Status,
  beforeId: string | null,
): string[] {
  const rest = items.filter((x) => x.id !== movedId);
  let at = beforeId ? rest.findIndex((x) => x.id === beforeId) : -1;
  if (at < 0) {
    const last = rest.map((x) => x.card.status).lastIndexOf(status);
    at = last < 0 ? rest.length : last + 1;
  }
  const ids = rest.map((x) => x.id);
  ids.splice(at, 0, movedId);
  return ids;
}

export const DEFAULT_COMMAND = 'claude {prompt}';

// The first prompt of the card the board's setup screen opens: the agent
// wires its own hooks by following `tabsh setup`'s guide. The docs page
// (web/src/pages/docs.astro) pastes this same line.
export const SETUP_PROMPT =
  'Run `tabsh setup` and follow the guide it prints, so your hooks keep your card on the tabsh board current.';

// A card's first prompt with its attached images: their saved paths, one per
// line after the prompt, which agents like Claude Code read as images. The
// prompt's first line stays the card's title.
export function withImages(prompt: string, paths: string[]): string {
  return paths.length ? `${prompt}\n\n${paths.join('\n')}` : prompt;
}

// A card's title as a row and its hovercard show it: without the spinner
// glyph and space Claude Code puts before its terminal title (✳ ✶ ✻ ✽ ✢, or
// a Braille dot), which the daemon passes through as the card's name. The
// stored name keeps it.
export function displayTitle(name: string): string {
  return name.replace(/^[✳✶✻✽✢⠀-⣿] /u, '');
}

// Notes that only say a Needs input card is waiting: Claude Code's
// notification, and the daemon's own (src/board/mod.rs).
const ECHO_NOTES = new Set(['Claude is waiting for your input', 'Agent finished its turn']);

// What a row's second line says: the PR error, else the note (unless it only
// repeats Needs input), else the cleanup note, else the status's name.
export function rowLine2(card: Card): { kind: 'pr-error' | 'note' | 'cleanup' | 'status'; text: string } {
  if (card.prError) return { kind: 'pr-error', text: card.prError };
  const echo = card.status === 'needs_input' && ECHO_NOTES.has(card.note ?? '');
  if (card.note && !echo) return { kind: 'note', text: card.note };
  if (card.cleanupNote) return { kind: 'cleanup', text: card.cleanupNote };
  return { kind: 'status', text: STATUS_NAMES[card.status] };
}

// A row's PR mark: "#<number>" for one PR, the count for more, in the colour
// of the liveliest state (open, else merged, else closed). None for no PRs.
export function prMark(prs: readonly CardPr[]): { label: string; state: PrState } | null {
  if (prs.length === 0) return null;
  const label = prs.length === 1 ? `#${prs[0].number}` : String(prs.length);
  const has = (state: PrState) => prs.some((p) => p.state === state);
  const state: PrState = has('open') ? 'open' : has('merged') ? 'merged' : 'closed';
  return { label, state };
}

// Whether rows show their agent's icon: only when the cards shown come from
// two or more agents, else it tells no card from another.
export function showAgentIcons(agents: Iterable<string | undefined>): boolean {
  const kinds = new Set<string>();
  for (const a of agents) if (a) kinds.add(a);
  return kinds.size > 1;
}

// The statuses whose cards a layout folds away, given the folded headings
// (`collapsed`): any of them in the list; in Focus only its groups (In
// progress, Backlog, Archived), as its top has no heading; in columns only
// Archived, which folds to a strip.
const FOCUS_FOLDS: readonly Status[] = ['in_progress', 'backlog', 'archived'];
export function foldedStatuses(layout: 'columns' | 'list' | 'focus', collapsed: readonly Status[]): Set<Status> {
  const foldable = (s: Status) =>
    layout === 'list' || (layout === 'focus' ? FOCUS_FOLDS.includes(s) : s === 'archived');
  return new Set(collapsed.filter(foldable));
}
