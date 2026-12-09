// Attach in the Pull requests tab: asks the daemon to attach the PR at `url` to the
// card (`POST /api/sessions/{id}/prs`) and shows the card's new list at once; the
// `pr` board event brings the same list to every other page.

import { prsOf } from '../board/model.ts';
import { applyCard } from '../board/status.ts';
import { ApiError, api } from '../daemon/client.ts';
import type { Session, SessionInfo } from '../sessions/store.ts';

// Null once the card holds the PR; else the daemon's reason (gh's own message,
// "not a pull request URL", …) for the tab to show.
export async function attachPr(session: Session, url: string): Promise<string | null> {
  try {
    const info = await api<SessionInfo>('POST', `/${session.id}/prs`, { url });
    if (info) applyCard(session, { ...session.card(), prs: prsOf(info) });
    return null;
  } catch (err) {
    return err instanceof ApiError ? err.message : "Couldn't attach the pull request";
  }
}
