// Create PR / Create draft PR for a worktree card: the one call the card menu
// (move-menu.tsx) and the panel's Pull request tab both make, so the two behave
// the same. It lives apart from the menu so `panel` imports an action, not a menu.
// (Not worktree.ts: that file is pure and tested by node, and this one reaches
// the daemon and the card's state.)

import { ApiError, api } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import type { Session, SessionInfo } from '../sessions/store.ts';
import { applyCard, cardOf } from './status.ts';

// The cards whose pull request is being made.
const [creating, setCreating] = syncSignal<ReadonlySet<string>>(new Set());

// Whether `id`'s pull request is being made now; follows changes.
export const creatingPr = (id: string): boolean => creating().has(id);

function mark(id: string, on: boolean): void {
  const next = new Set(creating());
  if (on) next.add(id);
  else next.delete(id);
  setCreating(next);
}

export function createPr(session: Session, draft: boolean): void {
  if (creating().has(session.id)) return;
  mark(session.id, true);
  // Open under the click gesture; set the URL after the daemon answers so
  // a popup blocker does not swallow Create PR. The PR's page gets no hold
  // on this one.
  const popup = window.open('about:blank', '_blank');
  if (popup) popup.opener = null;
  void (async () => {
    try {
      const info = await api<SessionInfo>('POST', `/${session.id}/pr`, { draft });
      if (!info) {
        popup?.close();
        return;
      }
      const card = cardOf(info);
      applyCard(session, { ...card, prError: null });
      // The PR just made (or linked) is the card's last from its branch.
      const made = card.prs.filter((p) => p.head === card.branch).at(-1)?.url;
      if (made && popup) popup.location.href = made;
      else popup?.close();
    } catch (err) {
      popup?.close();
      const message = err instanceof ApiError ? err.message : "Couldn't create the pull request";
      applyCard(session, { ...session.card(), prError: message });
    } finally {
      mark(session.id, false);
    }
  })();
}
