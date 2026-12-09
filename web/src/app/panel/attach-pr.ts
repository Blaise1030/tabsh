// Attach in the Pull requests tab: asks the daemon to attach the PR at `url` to the
// card (`POST /api/sessions/{id}/prs`) and shows the card's new list at once; the
// `pr` board event brings the same list to every other page. Whether an attach is
// in flight, and the daemon's last reason, are kept per card, so a trip to another
// card and back finds Attach still disabled, or the reason still shown.

import { prsOf } from '../board/model.ts';
import { applyCard } from '../board/status.ts';
import { ApiError, api } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import type { Session, SessionInfo } from '../sessions/store.ts';

const [busy, setBusy] = syncSignal<ReadonlySet<string>>(new Set());
const [errors, setErrors] = syncSignal<ReadonlyMap<string, string>>(new Map());

// Whether card `id` has an attach in flight; follows changes.
export const attaching = (id: string): boolean => busy().has(id);
// The daemon's reason for card `id`'s last refused attach, until the next one.
export const attachError = (id: string): string | null => errors().get(id) ?? null;

function mark(id: string, on: boolean): void {
  const next = new Set(busy());
  if (on) next.add(id);
  else next.delete(id);
  setBusy(next);
}

function setError(id: string, reason: string | null): void {
  const next = new Map(errors());
  if (reason) next.set(id, reason);
  else next.delete(id);
  setErrors(next);
}

// True once the card holds the PR; false when the daemon refused it (its reason,
// gh's own message or "not a pull request URL", is then `attachError(id)`) or
// another attach for the card is still in flight.
export async function attachPr(session: Session, url: string): Promise<boolean> {
  if (attaching(session.id)) return false;
  mark(session.id, true);
  try {
    const info = await api<SessionInfo>('POST', `/${session.id}/prs`, { url });
    if (info) applyCard(session, { ...session.card(), prs: prsOf(info) });
    setError(session.id, null);
    return true;
  } catch (err) {
    setError(session.id, err instanceof ApiError ? err.message : "Couldn't attach the pull request");
    return false;
  } finally {
    mark(session.id, false);
  }
}
