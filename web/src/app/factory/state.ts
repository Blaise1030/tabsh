// The Factory's state on this page: the loop's latest snapshot, read from the
// daemon, and switching the page to the factory's cards and back. The view
// starts and stops nothing: it only reads.
import { daemonFetch } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { go } from '../nav/router.ts';
import { switchMode } from '../sessions/store.ts';
import { type Envelope, snapshotsOf } from './model.ts';

export const [envelope, setEnvelope] = syncSignal<Envelope | null>(null);
/** The repo the top bar shows, or null for All. */
export const [repoFilter, setRepoFilter] = syncSignal<string | null>(null);
/** Every repo's snapshot, in the daemon's order. */
export const snapshots = () => snapshotsOf(envelope());
/** When this page (its own clock) received the envelope: the countdown runs on from the daemon's `now`. */
export const [receivedAt, setReceivedAt] = syncSignal(0);

/** Reads the snapshot. A daemon that doesn't know the route, or can't be reached, leaves the last one. */
export async function refreshFactory(): Promise<void> {
  const res = await daemonFetch('/api/factory').catch(() => null);
  if (!res?.ok) return;
  const body = (await res.json().catch(() => null)) as Envelope | null;
  if (body && typeof body.now === 'number') {
    setReceivedAt(Date.now());
    setEnvelope(body);
  }
}

/** Shows the Factory view: the board's place, with the factory's cards. */
export function openFactory(): void {
  switchMode('factory');
  go({ view: 'board', drawer: false });
  void refreshFactory();
}

/** Back to the board and its own cards. */
export function closeFactory(): void {
  switchMode('manual');
}

const REFRESH_MS = 5000;

export function initFactory(): void {
  void refreshFactory();
  setInterval(() => void refreshFactory(), REFRESH_MS);
}
