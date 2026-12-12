// The Merge button in the Pull requests tab: `POST /api/sessions/{id}/prs/merge?url=<url>` runs
// `gh pr merge --merge` for a PR the card holds. The daemon refreshes the row and the `pr` board
// event brings the card's list to every other page; this page applies the answer at once. Whether a
// merge is in flight, and its last problem, are kept per card and PR, so a PR's message is its own:
// another PR's merge or a detach never clears it, and a trip to another card and back finds it.

import { prsOf } from '../board/model.ts';
import { applyCard } from '../board/status.ts';
import { ApiError, api } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import type { Session, SessionInfo } from '../sessions/store.ts';
import { mergeNotice, mergePath, mergeStep } from './model.ts';

const key = (id: string, url: string) => `${id} ${url}`;

const [pending, setPending] = syncSignal<ReadonlySet<string>>(new Set());
// The PRs whose Merge was clicked once and now reads "Confirm ?"; disarmed after a while, or when the
// button loses focus, so a stray later click never merges.
const [armed, setArmed] = syncSignal<ReadonlySet<string>>(new Set());
const ARM_MS = 5000;
const timers = new Map<string, ReturnType<typeof setTimeout>>();
export const mergeArmed = (id: string, url: string): boolean => armed().has(key(id, url));

export function disarmMerge(id: string, url: string): void {
  const k = key(id, url);
  clearTimeout(timers.get(k));
  timers.delete(k);
  if (!armed().has(k)) return;
  const next = new Set(armed());
  next.delete(k);
  setArmed(next);
}

// A click on Merge: the first arms it, the second (within ARM_MS, still focused) merges.
export function clickMerge(session: Session, url: string, prNumber: number): void {
  const k = key(session.id, url);
  if (mergeStep(armed().has(k), { number: prNumber }).click === 'merge') {
    disarmMerge(session.id, url);
    void mergePr(session, url, prNumber);
    return;
  }
  setArmed(new Set([...armed(), k]));
  timers.set(
    k,
    setTimeout(() => disarmMerge(session.id, url), ARM_MS),
  );
}

const [problems, setProblems] = syncSignal<ReadonlyMap<string, string>>(new Map());

// Whether PR `url` of card `id` is being merged now.
export const mergingPr = (id: string, url: string): boolean => pending().has(key(id, url));

// The last problem merging PR `url` of card `id`, until its next attempt.
export const mergeError = (id: string, url: string): string | null => problems().get(key(id, url)) ?? null;

function setProblem(k: string, text: string | null): void {
  const next = new Map(problems());
  if (text) next.set(k, text);
  else next.delete(k);
  setProblems(next);
}

export async function mergePr(session: Session, url: string, prNumber: number): Promise<void> {
  const k = key(session.id, url);
  if (pending().has(k)) return;
  setPending(new Set([...pending(), k]));
  setProblem(k, null);
  try {
    const info = await api<SessionInfo>('POST', mergePath(session.id, url));
    if (info) {
      const prs = prsOf(info);
      applyCard(session, { ...session.card(), prs });
      setProblem(k, mergeNotice(prs, url));
    }
  } catch (err) {
    const why = err instanceof ApiError ? err.message : "Couldn't merge the pull request";
    setProblem(k, `#${prNumber}: ${why}`);
  } finally {
    const next = new Set(pending());
    next.delete(k);
    setPending(next);
  }
}
