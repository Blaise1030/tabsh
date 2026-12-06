// Pure logic for the New card Worktree toggle: what the daemon's repo
// answer means for the toggle, and what the create payload carries.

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
