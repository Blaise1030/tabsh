// The file explorer: the body of the panel's Explorer tab, which lists the
// active tab's project. The tab is opened from the Panel menu, the palette or a
// keybinding (panel/panel.tsx), which tells this module when the tab is on
// screen (`showExplorer`); clicking a file opens it in a File tab. The tree's
// library loads on first use. The tab's chrome (sidebar.tsx) follows the
// states below.
import { deliverAgentText, focusAgentSurface } from '../chat/deliver.ts';
import { daemonFetch } from '../daemon/client.ts';
import { openInPane } from '../files/open.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { isChatCard, newTabAt, onActivate, store } from '../sessions/store.ts';
import { fetchTree } from './api.ts';
import { type Change, type Live, onMessage } from './changes.ts';
import {
  absolutePath,
  cdCommand,
  folderOf,
  type Listing,
  opensSearch,
  pastedPath,
  type RowAction,
  rootName,
  shown,
} from './listing.ts';
import { watchFiles } from './socket.ts';

type View = typeof import('./view.tsx');
// A listing's tree, ready for its host: fetch `mine` and its paths.
type Draw = { mine: number; view: View; paths: string[] };

// Whether the Explorer tab is on screen (selected, in a panel that shows):
// assigned only by `showExplorer`.
export const [open, setOpen] = syncSignal(false);
// The listed root, for the heading (its name, the path as its title).
export const [root, setRoot] = syncSignal<{ name: string; path: string } | null>(null);
// Only folders are shown (too many files to list).
export const [note, setNote] = syncSignal(false);
// A message in place of the tree; null while the tree shows. Before the
// first listing it is '', so neither shows.
export const [message, setMessage] = syncSignal<string | null>('');
// The last listing's tree; sidebar.tsx draws it once its host shows.
const [toDraw, setToDraw] = syncSignal<Draw | null>(null);
export const treeToDraw = toDraw;
let drawn: Draw | null = null;
let view: Promise<View> | null = null;
let ready: View | null = null; // the loaded tree library, once there is a tree
let listing: Listing | null = null; // what the tree shows
const live: Live = { known: null, settling: false }; // the paths the tree has, and whether a new root's listing is awaited
let unwatch: (() => void) | null = null;
let watched: string | null = null; // the session the socket is open for
let wantSearch = false; // "Search files" was picked and the tree isn't there yet
let seq = 0; // bumped by every fetch, so a slow answer to a superseded one is dropped

const isOpen = () => open();
const treeShown = () => !!ready && message() === null;

// The Search files action's part here: the tree's search field opens as soon as
// the tree is on screen (once the tab is selected and its tree drawn). The
// caller selects the tab; the palette that calls it closes after and hands
// focus back, so the field opens a moment later.
export function searchFiles(): void {
  wantSearch = true;
  if (isOpen() && treeShown()) openSearchSoon();
}

function openSearchSoon(): void {
  wantSearch = false;
  setTimeout(() => ready?.openSearch(), 0);
}

// The Explorer tab comes on screen or goes off it (the panel's step, and a close
// of its tab). On screen, its listing is fetched and its socket opened; off, the
// socket closes and the tree keeps its place for when it returns.
export function showExplorer(on: boolean): void {
  const was = open();
  if (on === was) return;
  // Hiding the tree under the keyboard would leave focus on <body>.
  const heldFocus = was && !!document.getElementById('explorer')?.contains(document.activeElement);
  setOpen(on);
  // The search a Search files asked for opens once the fresh listing is drawn (drawTree), not on
  // the tree an earlier card left, which the new root's listing would close again.
  if (on) void refresh();
  watch();
  const agent = store.active;
  if (heldFocus && agent) focusAgentSurface(isChatCard(agent), agent.id, agent.term);
}

export function initExplorer(): void {
  const mount = document.getElementById('explorer-tree') as HTMLElement;
  // `/` in the tree opens the search; anywhere else it is a plain key.
  mount.addEventListener(
    'keydown',
    (e) => {
      if (!ready || !opensSearch(e, ready.isSearchOpen())) return;
      e.preventDefault();
      e.stopPropagation();
      ready.openSearch();
    },
    true,
  );

  // A tab's project is fetched on opening and on switching tabs; after that
  // the socket keeps the tree current.
  onActivate(() => {
    void refresh();
    watch();
  });
}

// The live socket is open while the Explorer tab is on screen, for the active card only.
function watch(): void {
  const want = isOpen() ? (store.active?.id ?? null) : null;
  if (want === watched) return;
  unwatch?.();
  unwatch = null;
  watched = want;
  if (want) unwatch = watchFiles(want, () => void refresh(), onChange);
}

// A live update: operations for the open tree, or a re-fetch (once, for a new
// root, whatever arrives before its listing does).
function onChange(change: Change): void {
  if (!treeShown()) live.known = null;
  const action = onMessage(live, change);
  if (action.kind === 'reset') void refresh();
  else if (action.kind === 'ops') ready?.applyOps(action.ops);
}

async function refresh(): Promise<void> {
  const mine = ++seq;
  await load(mine);
  if (mine === seq) live.settling = false;
}

async function load(mine: number): Promise<void> {
  const tab = store.active;
  if (!isOpen() || !tab) return;
  let l: Listing;
  try {
    l = await fetchTree(daemonFetch, tab.id);
  } catch (err) {
    console.error(err);
    if (mine === seq) say("Couldn't list the files here");
    return;
  }
  if (mine !== seq) return;
  const s = shown(l);
  live.known = null;
  setRoot({ name: rootName(l.root), path: l.root });
  setNote(s.kind === 'folders');
  if (s.kind === 'too-many') return say('Too many files to show here. cd into a project.');
  if (s.kind === 'empty') return say('This folder is empty');
  if (listing && listing.root !== l.root) ready?.closeSearch(); // a new root starts unfiltered
  listing = l;
  view ??= import('./view.tsx').catch((err) => {
    view = null;
    throw err;
  });
  let v: View;
  try {
    v = await view;
  } catch (err) {
    console.error(err);
    if (mine === seq) say("Couldn't load the file tree");
    return;
  }
  if (mine !== seq) return;
  ready = v;
  live.known = new Set(s.paths);
  setMessage(null);
  setToDraw({ mine, view: v, paths: s.paths });
}

// Draws `tree` into the tab's host, once, unless a later fetch has
// superseded it. sidebar.tsx calls this once the host shows.
export function drawTree(host: HTMLElement, tree: Draw): void {
  if (tree === drawn || tree.mine !== seq) return;
  drawn = tree;
  tree.view.showTree(
    host,
    tree.paths,
    (path) => {
      const t = store.active;
      if (t && listing) void openInPane(t, { text: absolutePath(listing.root, path) });
    },
    act,
  );
  if (wantSearch) openSearchSoon();
}

// A pick from a row's menu. Paste never presses Enter (the front program may
// not be a shell). A UI card takes the text in its composer.
function act(action: RowAction, path: string): void {
  const t = store.active;
  if (!t || t.closed || !listing) return;
  if (action === 'tab') {
    void newTabAt(folderOf(listing.root, path));
    return;
  }
  const text = action === 'cd' ? cdCommand(listing.root, path) : pastedPath(listing.root, path);
  deliverAgentText(isChatCard(t), t.id, text, t.term);
}

// A message in place of the tree (the tree keeps its place, hidden).
function say(text: string): void {
  wantSearch = false;
  setNote(false);
  setMessage(text);
}
