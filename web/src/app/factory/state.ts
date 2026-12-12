// The Factory's state on this page: the loop's latest snapshot, read from the
// daemon, and switching the page to the factory's cards and back. The view
// starts and stops nothing; it writes to GitHub only through Approve and New
// request.
import { daemonFetch } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { go } from '../nav/router.ts';
import { switchMode } from '../sessions/store.ts';
import {
  approveNote,
  type Envelope,
  pollState,
  type Read,
  requestFailure,
  requestNote,
  requestRepo,
  snapshotsOf,
} from './model.ts';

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

/** The version of each gate's document the page last opened, by `repo#issue:stage` (F7.5). */
export const [shownVersions, setShownVersions] = syncSignal<Record<string, string>>({});
export const gateKey = (repo: string, issue: number, stage: string): string => `${repo}#${issue}:${stage}`;

/** Opens a gate's document in its card's file pane, and remembers the version it showed. Writes nothing to GitHub (F7.4). */
export function readDocument(key: string, version: string, read: Extract<Read, { kind: 'read' }>): void {
  setShownVersions({ ...shownVersions(), [key]: version });
  go({ tab: read.card, drawer: true, file: read.path });
}

/** Remembers the report version the page sent the developer to read on GitHub, so Approve is of that one (F4a.4, F8.3). */
export function readReport(key: string, version: string): void {
  setShownVersions({ ...shownVersions(), [key]: version });
}

/** What each gate's Approve last said, by `repo#issue:stage`. */
export const [approveNotes, setApproveNotes] = syncSignal<Record<string, string>>({});

/** Asks the daemon to add the approved label (F8.1). `version` is the one the page showed; the daemon refuses a changed one (F8.3). */
export async function approveGate(key: string, repo: string, issue: number, version: string): Promise<void> {
  const res = await daemonFetch('/api/factory/approve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repo, issue, version }),
  }).catch(() => null);
  const note = res ? approveNote(res.status, await res.text().catch(() => '')) : 'could not reach the daemon';
  setApproveNotes({ ...approveNotes(), [key]: note });
  if (res?.ok) void refreshFactory();
}

/** Whether the sidebar is shown on a narrow window, where it folds behind its toggle (F13.5). */
export const [sidebarOpen, setSidebarOpen] = syncSignal(false);

/** New request's dialog (F12): open or not, and the repo it starts on. */
export const [requestOpen, setRequestOpen] = syncSignal(false);
export const [requestPick, setRequestPick] = syncSignal<string | null>(null);
/** What the sidebar says after the last request was filed. */
export const [requestDone, setRequestDone] = syncSignal<string | null>(null);

/** Opens New request on the focused factory, else the first (F12.1). */
export function openRequest(): void {
  setRequestPick(
    requestRepo(
      snapshots().map((s) => s.repo),
      repoFilter(),
    ),
  );
  setRequestDone(null);
  setRequestOpen(true);
}

/**
 * Asks the daemon to file the request issue (F12.2). Answers null once it exists (the sidebar
 * then names it), else the daemon's or `gh`'s own words for the form to show.
 */
export async function sendRequest(repo: string, title: string, body: string): Promise<string | null> {
  const res = await daemonFetch('/api/factory/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repo, title, body }),
  }).catch(() => null);
  if (!res) return 'could not reach the daemon';
  const text = await res.text().catch(() => '');
  if (!res.ok) return requestFailure(res.status, text);
  let url = '';
  try {
    url = String((JSON.parse(text) as { url?: unknown }).url ?? '');
  } catch {
    // An answer that isn't JSON still means the issue was filed.
  }
  const env = envelope();
  const stale = pollState(snapshots().find((s) => s.repo === repo) ?? null, env?.now ?? 0).kind === 'stale';
  setRequestDone(requestNote(url, repo, stale));
  void refreshFactory();
  return null;
}
