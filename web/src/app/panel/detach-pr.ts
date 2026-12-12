// Detach in the Pull requests tab: a row's × asks the daemon to let go of the PR
// (`DELETE /api/sessions/{id}/prs?url=<url>`) and shows the card's new list at once;
// the `pr` board event brings the same list to every other page. PRs are attached
// only by `tabsh pr add` and Create PR (#388), never from the page. Whether a detach
// is in flight, and the daemon's last reason, are kept per card, so a trip to
// another card and back finds the × still disabled, or the reason still shown.

import { prsOf } from '../board/model.ts';
import { applyCard } from '../board/status.ts';
import { ApiError, api } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import type { Session, SessionInfo } from '../sessions/store.ts';
import { detachPath, mergePath } from './model.ts';

const [errors, setErrors] = syncSignal<ReadonlyMap<string, string>>(new Map());

// The daemon's reason for card `id`'s last refused detach, until the next one.
export const detachError = (id: string): string | null => errors().get(id) ?? null;

function setError(id: string, reason: string | null): void {
  const next = new Map(errors());
  if (reason) next.set(id, reason);
  else next.delete(id);
  setErrors(next);
}

// Detaching a row's PR: in flight per card and URL, so its × is disabled meanwhile.
const [leaving, setLeaving] = syncSignal<ReadonlySet<string>>(new Set());
const leaveKey = (id: string, url: string) => `${id} ${url}`;
export const detaching = (id: string, url: string): boolean => leaving().has(leaveKey(id, url));

// A row's ×: only the card lets go; the PR on GitHub is untouched. A refusal shows
// as `detachError(id)`, under the PRs.
export async function detachPr(session: Session, url: string): Promise<void> {
  const key = leaveKey(session.id, url);
  if (leaving().has(key)) return;
  setLeaving(new Set([...leaving(), key]));
  try {
    const info = await api<SessionInfo>('DELETE', detachPath(session.id, url));
    if (info) applyCard(session, { ...session.card(), prs: prsOf(info) });
    setError(session.id, null);
  } catch (err) {
    setError(session.id, err instanceof ApiError ? err.message : "Couldn't detach the pull request");
  } finally {
    const next = new Set(leaving());
    next.delete(key);
    setLeaving(next);
  }
}

// Merging a row's PR: in flight per card and URL, and the daemon's reason when gh refuses.
const [merging, setMerging] = syncSignal<ReadonlySet<string>>(new Set());
export const mergingPr = (id: string, url: string): boolean => merging().has(leaveKey(id, url));

// The Merge button: the daemon runs `gh pr merge`, refreshes the row and tells every
// page; the card's new list is applied here at once. A refusal shows as `detachError`.
export async function mergePr(session: Session, url: string): Promise<void> {
  const key = leaveKey(session.id, url);
  if (merging().has(key)) return;
  setMerging(new Set([...merging(), key]));
  try {
    const info = await api<SessionInfo>('POST', mergePath(session.id, url));
    if (info) applyCard(session, { ...session.card(), prs: prsOf(info) });
    setError(session.id, null);
  } catch (err) {
    setError(session.id, err instanceof ApiError ? err.message : "Couldn't merge the pull request");
  } finally {
    const next = new Set(merging());
    next.delete(key);
    setMerging(next);
  }
}
