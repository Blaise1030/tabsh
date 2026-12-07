// The file step: the place's file is the selected File tab's, shown in the
// file pane (one view per card and file). The pane (with CodeMirror) is
// fetched on first use. Which files a card has open, and their tabs, are the
// panel's; this step tells it what it learns of a path (the daemon resolved it,
// or it could not be read).

import { render } from '@solidjs/web';
import { Button } from '../kit/button.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import type { Place } from '../nav/place.ts';
import { go, onPlace } from '../nav/router.ts';
import { narrow } from '../ui/dom.ts';
import type { Host } from './pane.tsx';

type Pane = typeof import('./pane.tsx');

let host: Host;
let activeId: () => string | null = () => null;
let pane: Pane | null = null; // the file-pane module, once loaded
let paneLoad: Promise<Pane> | null = null; // shared by clicks made while it loads, so init runs once
let loadFailed = false; // a second failure reloads the page instead
// The path last clicked: only a click may open a directory (in a new tab).
let clicked: { tab: string; file: string } | null = null;
let errorDispose: (() => void) | undefined;

// What the step learns of a path, for whoever keeps the tab list.
export type FileEvents = {
  // The daemon resolved `requested` (a link's `src/a.rs`) to the absolute `path`.
  resolved(card: string, requested: string, path: string): void;
  // `path` could not be shown (gone, or a directory): it is no tab.
  dropped(card: string, path: string): void;
};
let events: FileEvents = { resolved() {}, dropped() {} };
export function onFileEvents(e: FileEvents): void {
  events = e;
}

// The files whose tab shows an unsaved edit, by `${card}\0${path}`.
export const [dirtyFiles, setDirtyFiles] = syncSignal<ReadonlySet<string>>(new Set());

export function initFilePane(h: Host, active: () => string | null): void {
  host = h;
  activeId = active;
  onPlace('file', applyFile);
}

async function applyFile(to: Place, _from: Place, signal: AbortSignal, initial: boolean) {
  const tab = activeId();
  const file = to.panel === 'file' ? to.file : null;
  // No File tab selected, or one of another tab (the tab step had to correct
  // it): every view stays hidden, and the tab keeps its files.
  if (!file || !tab || tab !== to.tab) {
    pane?.select(null);
    return;
  }
  const clicked_ = !initial && clicked?.tab === tab && clicked.file === file;
  clicked = null;
  let p: Pane;
  try {
    p = await filePane();
  } catch (err) {
    console.error(err);
    paneLoadFailed(() => void reopen(tab, file, to.line), loadFailed);
    loadFailed = true;
    return;
  }
  const abs = await p.showFile(tab, file, to.line, {
    focus: !initial,
    signal,
    dirTab: clicked_,
  });
  if (signal.aborted) return;
  if (abs === null) {
    events.dropped(tab, file);
    return { file: null, line: null };
  }
  // The daemon's absolute path, so a reload after a `cd` reopens the same file.
  if (abs !== file) {
    events.resolved(tab, file, abs);
    return { file: abs, line: to.line };
  }
}

export function loadedPane(): Pane | null {
  return pane;
}

function filePane(): Promise<Pane> {
  paneLoad ??= import('./pane.tsx').then(
    (m) => {
      errorDispose?.();
      errorDispose = undefined;
      m.init(host);
      pane = m;
      return m;
    },
    (err) => {
      paneLoad = null;
      throw err;
    },
  );
  return paneLoad;
}

// A File tab's file, once more, outside a navigation: the editor's retry.
async function reopen(tab: string, file: string, line: number | null): Promise<void> {
  try {
    const p = await filePane();
    await p.showFile(tab, file, line, { focus: true, signal: new AbortController().signal });
  } catch (err) {
    console.error(err);
  }
}

// A clicked path: a move to it, in its tab. Under 800px the explorer covers the
// workspace, so it steps aside for the file, which has the screen.
export function openInPane(s: { id: string; closed: boolean }, f: { text: string; line?: number }): void {
  if (s.closed) return;
  clicked = { tab: s.id, file: f.text };
  go({ tab: s.id, file: f.text, line: f.line ?? null, ...(narrow.matches ? { explorer: false } : {}) });
}

// The bundle couldn't be fetched (offline, or a daemon that doesn't serve it yet).
// Chrome remembers a failed import(), so a second failure reloads the page
// instead; the shells survive that.
function paneLoadFailed(retry: () => void, retried: boolean): void {
  const box = document.getElementById('files') as HTMLElement;
  errorDispose?.();
  errorDispose = render(
    () => (
      <div class="pane-msg grid h-full place-content-center gap-3 p-4 text-center text-muted-foreground">
        <p>Couldn't load the editor</p>
        <Button
          onClick={() => {
            if (retried) return location.reload();
            pane = paneLoad = null;
            errorDispose?.();
            errorDispose = undefined;
            box.replaceChildren();
            retry();
          }}
        >
          Retry
        </Button>
      </div>
    ),
    box,
  );
}

// The editor's own unsaved-edits check, for the tab strip: asks before a File
// tab is closed. True when the tab may go.
export function confirmClose(card: string, path: string): boolean {
  return pane?.confirmDiscard(card, path) ?? true;
}

// Drops a File tab's view; its comments stay with the card.
export function forgetFile(card: string, path: string): void {
  pane?.forgetFile(card, path);
}
