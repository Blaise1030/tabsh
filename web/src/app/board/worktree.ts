// Pure logic for the New card Worktree toggle: what the daemon's repo
// answer means for the toggle, and what the create payload carries. Also
// the PR badge a worktree card shows after Create PR.

import type { CardPr } from './model.ts';

export type RepoAnswer = { root: string; default_branch: string } | { repo: false } | null;

export interface WorktreeToggle {
  enabled: boolean;
  // The branch a new card will get, as far as it is known before the card
  // (and so its session id) exists.
  branchLabel: string | null;
}

export function worktreeToggle(answer: RepoAnswer): WorktreeToggle {
  if (!answer || 'repo' in answer) return { enabled: false, branchLabel: null };
  return { enabled: true, branchLabel: 'tabsh/<new card>' };
}

// What the toggle contributes to the create payload: nothing when off, so a
// plain card stores no git state.
export function worktreeBody(on: boolean): { worktree?: boolean } {
  return on ? { worktree: true } : {};
}

export type PrState = 'open' | 'merged' | 'closed';

export interface PrBadge {
  state: PrState;
  label: string;
}

// Maps the card's stored (lowercase) PR state to the badge the board shows.
// Unknown or missing states yield no badge, so a plain card stays clean.
export function prBadge(state: string | null | undefined): PrBadge | null {
  if (state === 'open') return { state: 'open', label: 'Open' };
  if (state === 'merged') return { state: 'merged', label: 'Merged' };
  if (state === 'closed') return { state: 'closed', label: 'Closed' };
  return null;
}

// Create PR is offered on a worktree card until it holds an open or merged PR
// from its own branch; a closed one, or only other PRs, still offer it.
export function canCreatePr(card: { branch: string | null; prs: readonly CardPr[] }): boolean {
  if (!card.branch) return false;
  return !card.prs.some((p) => p.head === card.branch && (p.state === 'open' || p.state === 'merged'));
}

// The PR Create PR just made or linked, from the card it answers: Create PR is
// offered only while no open branch PR is held, so an open one is it; else
// (gh linked a closed or merged one) the branch's last.
export function createdPr(card: { branch: string | null; prs: readonly CardPr[] }): CardPr | undefined {
  const own = card.prs.filter((p) => p.head === card.branch);
  return own.find((p) => p.state === 'open') ?? own.at(-1);
}

// A worktree card's pull request, in its state's colour: its look on a card and in
// the panel's Pull request tab. A dark theme (`dark` on the root) swaps the
// text for a light shade (Tailwind's green, violet and rose 200), so it reads at
// 4.5:1 or more on the tint over every theme's card (worktree.test.ts, #381).
export const PR_BADGE =
  'pr-badge inline-flex w-fit items-center rounded-sm px-[.45rem] py-[.2rem] text-[.6875rem] leading-none font-medium no-underline data-[state=closed]:bg-[color-mix(in_srgb,#f43f5e_18%,transparent)] data-[state=closed]:text-[#9f1239] dark:data-[state=closed]:text-[#fecdd3] data-[state=merged]:bg-[color-mix(in_srgb,#8b5cf6_18%,transparent)] data-[state=merged]:text-[#5b21b6] dark:data-[state=merged]:text-[#ddd6fe] data-[state=open]:bg-[color-mix(in_srgb,#22c55e_18%,transparent)] data-[state=open]:text-[#166534] dark:data-[state=open]:text-[#bbf7d0]';
