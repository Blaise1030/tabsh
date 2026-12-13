// The Factory's state: the loop's latest snapshot, read from the daemon on both
// pages (the board page shows only its waiting count, F10.4; the Factory page,
// F14, everything). The view starts and stops no card; it writes to GitHub only
// through Approve and New request, and adds repos the daemon runs a factory for.
import { daemonFetch } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { go } from '../nav/router.ts';
import {
  type AddedRepo,
  addedOf,
  approveNote,
  type Envelope,
  type GithubRepo,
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
/** The repos added on the page, with their states (autostart F4.1). */
export const addedRepos = (): AddedRepo[] => addedOf(envelope());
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

/** A file's bytes in standard base64, as the daemon takes an image (images F3.1). */
const base64Of = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/**
 * Asks the daemon to file the request issue (F12.2), with `images` uploaded under the description
 * (images F2.1, F2.2); a `partial` answer says some may not have uploaded (images F2.5). Answers null once it exists (the sidebar then names it), else
 * the daemon's or `gh`'s own words for the form to show.
 */
export async function sendRequest(
  repo: string,
  title: string,
  body: string,
  images: File[] = [],
): Promise<string | null> {
  let encoded: { name: string; data: string }[];
  try {
    encoded = await Promise.all(images.map(async (f) => ({ name: f.name, data: await base64Of(f) })));
  } catch {
    return 'could not read an attached image';
  }
  const res = await daemonFetch('/api/factory/request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(encoded.length ? { repo, title, body, images: encoded } : { repo, title, body }),
  }).catch(() => null);
  if (!res) return 'could not reach the daemon';
  const text = await res.text().catch(() => '');
  if (!res.ok) return requestFailure(res.status, text);
  let url = '';
  let partial = false;
  try {
    const answer = JSON.parse(text) as { url?: unknown; partial?: unknown };
    url = String(answer.url ?? '');
    partial = answer.partial === true;
  } catch {
    // An answer that isn't JSON still means the issue was filed.
  }
  const env = envelope();
  const stale = pollState(snapshots().find((s) => s.repo === repo) ?? null, env?.now ?? 0).kind === 'stale';
  setRequestDone(requestNote(url, repo, stale, addedRepos().find((a) => a.repo === repo) ?? null, partial));
  void refreshFactory();
  return null;
}

/** Add repo's dialog (autostart F1): open or not. */
export const [addOpen, setAddOpen] = syncSignal(false);

/** A POST to one of the daemon's factory routes, answering its JSON or the daemon's or `gh`'s words. */
/** A refusal's words, and its HTTP status (null when the daemon gave no answer). */
type Posted<T> = { ok: true; value: T } | { ok: false; error: string; status: number | null };
async function post<T>(path: string, body: object): Promise<Posted<T>> {
  const res = await daemonFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res) return { ok: false, error: 'could not reach the daemon', status: null };
  const text = await res.text().catch(() => '');
  if (!res.ok) return { ok: false, error: text.trim() || `failed (${res.status})`, status: res.status };
  try {
    return { ok: true, value: (text ? JSON.parse(text) : null) as T };
  } catch {
    return { ok: false, error: 'the daemon answered something odd', status: res.status };
  }
}

/** The repos the signed-in `gh` account can push to (F1.1). */
export const listGithubRepos = () => post<{ repos: GithubRepo[]; cut: boolean }>('/api/factory/github-repos', {});

/** The factory labels `repo` lacks (F1.3). */
export const repoLabels = (repo: string) => post<{ missing: string[] }>('/api/factory/github-repos/labels', { repo });

/**
 * Adds `repo`, or clones it again after a failed clone (F1.5, F1.8), first creating the labels it
 * lacks when `createLabels` (F1.4, F1.6): null once the daemon took it, else why not.
 */
export async function addRepo(repo: string, createLabels = false): Promise<string | null> {
  const r = await post<null>('/api/factory/repos', { repo, create_labels: createLabels });
  void refreshFactory();
  return r.ok ? null : r.error;
}

/** What each row's Retry or Remove last said, by repo (F1.8, F3.1). */
export const [retryNotes, setRetryNotes] = syncSignal<Record<string, string>>({});
/** The repos whose Retry is on its way: a second click waits for the first. */
export const [retrying, setRetrying] = syncSignal<Record<string, boolean>>({});
export async function retryRepo(repo: string): Promise<void> {
  if (retrying()[repo]) return;
  setRetrying({ ...retrying(), [repo]: true });
  const refused = await addRepo(repo);
  setRetrying({ ...retrying(), [repo]: false });
  setRetryNotes({ ...retryNotes(), [repo]: refused ?? '' });
}

/** Removes `repo` (F3.1): the daemon stops its loop or clone and forgets it; the clone stays. */
export const [removing, setRemoving] = syncSignal<Record<string, boolean>>({});
export async function removeRepo(repo: string): Promise<void> {
  if (removing()[repo]) return;
  setRemoving({ ...removing(), [repo]: true });
  const res = await daemonFetch(`/api/factory/repos?repo=${encodeURIComponent(repo)}`, { method: 'DELETE' }).catch(
    () => null,
  );
  const refused = !res
    ? 'could not reach the daemon'
    : res.ok
      ? ''
      : (await res.text().catch(() => '')).trim() || `failed (${res.status})`;
  setRemoving({ ...removing(), [repo]: false });
  setRetryNotes({ ...retryNotes(), [repo]: refused });
  void refreshFactory();
}
