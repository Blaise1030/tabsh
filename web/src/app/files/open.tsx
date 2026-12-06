// The file step: the place's file is the active tab's, shown in the file
// pane. The pane (with CodeMirror) is fetched on first use.

import { render } from '@solidjs/web';
import { createEffect, createRoot, untrack } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { fileAction, type Place } from '../nav/place.ts';
import { go, here, onLeave, onPlace } from '../nav/router.ts';
import type { Host } from './pane.tsx';
import { rememberedFiles, rememberFile } from './remember.ts';

type Pane = typeof import('./pane.tsx');

let host: Host;
let activeId: () => string | null = () => null;
let pane: Pane | null = null; // the file-pane module, once loaded
let paneLoad: Promise<Pane> | null = null; // shared by clicks made while it loads, so init runs once
let loadFailed = false; // a second failure reloads the page instead
// The path last clicked: only a click may open a directory (in a new tab).
let clicked: { tab: string; file: string } | null = null;
const never = new AbortController().signal;
let errorDispose: (() => void) | undefined;

// Whether #pane and its divider show: the active tab has a file (pane.ts
// derives it), or the editor couldn't load (the message says so).
export const [paneShown, setPaneShown] = syncSignal(false);

export function initFilePane(h: Host, active: () => string | null): void {
  host = h;
  activeId = active;
  // Replacing or closing a tab's file with unsaved edits or unsent comments asks first; a tab
  // switch doesn't (each tab keeps its file), nor does a move to another line.
  onLeave((to, from) => {
    const action = fileAction(from, to);
    if (!pane || !to.tab || (action !== 'open' && action !== 'close')) return true;
    if (pane.fileOf(to.tab) === to.file) return true;
    // Comments stay with the tab as you open other files. Only unsaved edits
    // block that. Closing the file still asks about unsent comments.
    if (action === 'open') return pane.hasEdits(to.tab) ? pane.confirmDiscard(to.tab, 'edits') : true;
    if (!pane.isDirty(to.tab)) return true;
    return pane.confirmDiscard(to.tab);
  });
  onPlace('file', applyFile);
  // Refit the terminal once the pane has shown or hidden. Own root: initFilePane
  // runs outside main's createRoot, and before the pane module's render root.
  createRoot(() => {
    let shown = false;
    createEffect(paneShown, (v) => {
      if (v === shown) return;
      shown = v;
      untrack(() => host.layout());
    });
  });
}

async function applyFile(to: Place, from: Place, signal: AbortSignal, initial: boolean) {
  const action = fileAction(from, to);
  if (action === 'keep') return;
  const tab = activeId();
  // Another tab, or one the tab step had to correct: whatever that tab shows.
  if (action === 'adopt' || !tab || tab !== to.tab) {
    const file = (tab && pane?.fileOf(tab)) || null;
    return file === to.file ? undefined : { file, line: null };
  }
  if (action === 'close') {
    pane?.showFile(tab, null, null, { focus: false, signal });
    if (!initial) host.focusTerminal();
    return;
  }
  const file = to.file as string;
  const clicked_ = !initial && clicked?.tab === tab && clicked.file === file;
  const dirTab = clicked_;
  clicked = null;
  let p: Pane;
  try {
    p = await filePane();
  } catch (err) {
    console.error(err);
    paneLoadFailed(() => go({ tab, file, line: to.line }), loadFailed);
    loadFailed = true;
    return { file: null, line: null };
  }
  // A load the user clicked says why it failed; URL, startup and restore loads drop it quietly.
  const quiet = initial || !clicked_;
  const abs = await p.showFile(tab, file, to.line, { focus: !initial, signal, dirTab, quiet });
  // The daemon's absolute path, so a reload after a `cd` reopens the same file.
  if (abs !== file) return { file: abs, line: abs ? to.line : null };
}

export function loadedPane(): Pane | null {
  return pane;
}

// Once the router has started: reopens the files the other tabs showed
// before a reload, and forgets those of tabs that are gone. The active tab's
// file is the place's (main.ts puts its remembered one in the startup place).
// The pane is only fetched if there's something to show.
export function restoreFiles(sessionIds: string[]): void {
  const saved = rememberedFiles();
  for (const id of Object.keys(saved)) if (!sessionIds.includes(id)) rememberFile(id, null);
  const { tab } = here();
  const ids = sessionIds.filter((id) => saved[id] && id !== tab);
  if (!ids.length) return;
  filePane().then((p) => {
    for (const id of ids) void p.showFile(id, saved[id], null, { focus: false, signal: never });
  }, console.error);
}

function filePane(): Promise<Pane> {
  paneLoad ??= import('./pane.tsx').then(
    (m) => {
      errorDispose?.();
      errorDispose = undefined;
      m.init(host);
      pane = m;
      m.show(activeId());
      return m;
    },
    (err) => {
      paneLoad = null;
      throw err;
    },
  );
  return paneLoad;
}

// A clicked path: a move to it, in its tab.
export function openInPane(s: { id: string; closed: boolean }, f: { text: string; line?: number }): void {
  if (s.closed) return;
  clicked = { tab: s.id, file: f.text };
  go({ tab: s.id, file: f.text, line: f.line ?? null });
}

// The bundle couldn't be fetched (offline, or a daemon that doesn't serve it yet).
// Chrome remembers a failed import(), so a second failure reloads the page
// instead; the shells survive that.
function paneLoadFailed(retry: () => void, retried: boolean): void {
  const box = document.getElementById('pane') as HTMLElement;
  errorDispose?.();
  errorDispose = render(
    () => (
      <div class="pane-msg grid h-full place-content-center gap-3 p-4 text-center text-muted-foreground">
        <p>Couldn't load the editor</p>
        <Button
          onClick={() => {
            if (retried) return location.reload();
            pane = paneLoad = null;
            setPaneShown(false);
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
  setPaneShown(true);
}
