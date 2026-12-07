// The file pane: one view per File tab (a card and a file), the selected tab's
// shown. A card's comments are shared by its views: one list, whichever file is
// open, kept when a tab closes. The
// header and the conflict bar are components following each view's states;
// the body is a host made once per view, filled with a sandboxed preview, an
// image, a message or CodeMirror. Nothing from a file goes in as markup: paths
// and messages are child strings or attribute values, previews are srcdoc in
// sandboxed frames, images and PDFs blob: URLs.

import { type JSX, render } from '@solidjs/web';
import { type Accessor, createEffect, createMemo, For, onSettled, type Setter, untrack } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { go, here } from '../nav/router.ts';
import { isMac } from '../ui/dom.ts';
import { icons } from '../ui/icons.tsx';
import {
  displayPath,
  type Fetcher,
  FileError,
  type FileInfo,
  fileVersion,
  formatSize,
  fromDisk,
  rawBlobUrl,
  readFile,
  saveFile,
  toDisk,
} from './api.ts';
import {
  type Comment,
  caretInSpan,
  oneLine,
  previewHtml,
  type SpanMarked,
  shortLines,
  sourceQuote,
  withSourceSpans,
} from './comments.ts';
import { createEditor, type Editor, type Rect } from './editor.ts';
import { createNotes, type FileBucket, type Notes, type PasteResult } from './notes.tsx';
import { dirtyFiles, setDirtyFiles } from './open.tsx';

export interface PaneTheme {
  background: string;
  foreground: string;
  cursor: string;
  selectionBackground: string;
  light: boolean;
  fontFamily: string; // the terminal's font, already loaded
  fontSize: number;
}

export interface Host {
  fetch: Fetcher;
  theme(): PaneTheme;
  newTabAt(cwd: string): void; // POST /api/sessions {cwd} then activate
  focusTerminal(): void;
  // Pastes into a tab's terminal (bracketed, never pressing Enter).
  paste(sessionId: string, text: string): PasteResult;
}

// What a load asks the view's effect to put in the body.
interface MountReq {
  seq: number;
  info: FileInfo | null;
  error: string | null;
  focus: boolean;
}

interface PaneState {
  id: string; // the card's
  key: string; // the view's: the card and the file's absolute path
  path: Accessor<{ abs: string; text: string }>;
  setPath: Setter<{ abs: string; text: string }>;
  dirty: Accessor<boolean>;
  setDirty: (v: boolean) => void; // also marks the file's tab
  status: Accessor<string>;
  setStatus: Setter<string>;
  conflict: Accessor<string | null>; // the version found on disk when a save was refused; the bar shows while set
  setConflict: Setter<string | null>;
  editing: Accessor<boolean>;
  setEditing: Setter<boolean>;
  editable: Accessor<boolean>;
  setEditable: Setter<boolean>;
  scrolled: Accessor<boolean>; // the body is scrolled: the header shows its shadow
  setScrolled: Setter<boolean>;
  body: HTMLElement; // made once for this view: a preview, an image, a message or CodeMirror
  mount: Accessor<MountReq | null>;
  setMount: Setter<MountReq | null>;
  commentsOpen: Accessor<boolean>;
  setCommentsOpen: Setter<boolean>;
  doc: string; // current text (\n endings) while no editor is mounted
  version: string;
  eol: 'crlf' | 'lf';
  saving: boolean;
  epoch: number; // bumped when the view is rebuilt, so a late save result is dropped
  previewSeq: number;
  timer: number | undefined;
  info: FileInfo | null;
  requested: string;
  line?: number;
  editor: Editor | null;
  blobUrl: string | null;
  markdown: string | null; // rendered HTML, re-wrapped when the theme changes
  frame: HTMLIFrameElement | null;
  notes: Notes; // comments on the source selection (notes.tsx)
  commentsWrap: HTMLElement | null;
}

let host: Host;
let filesEl: HTMLElement;
let disposeRoot: (() => void) | undefined;
// The views, by card and file path.
const states = new Map<string, PaneState>();
const keyOf = (card: string, path: string): string => `${card}\0${path}`;
// The views, in the order they were opened.
const [panes, setPanes] = syncSignal<PaneState[]>([]);
// The view that shows: the selected File tab's (a key of `states`), or none.
const [current, setCurrent] = syncSignal<string | null>(null);
// Bumped by every forget, so a slow mount of a dropped view is dropped.
const seqs = new Map<string, number>();
// Bumped by every read of a path, so the answer to a superseded one is dropped.
const reads = new Map<string, number>();
// Each card's comments, by file: the list every one of its views shows.
const buckets = new Map<string, [Accessor<readonly FileBucket[]>, Setter<readonly FileBucket[]>]>();
function bucketOf(card: string): [Accessor<readonly FileBucket[]>, Setter<readonly FileBucket[]>] {
  let b = buckets.get(card);
  if (!b) {
    b = syncSignal<readonly FileBucket[]>([]);
    buckets.set(card, b);
  }
  return b;
}
// The last comment id made for each card: unique across its views, which come and go.
const lastId = new Map<string, number>();
// A comment picked in the list for a file that is not shown yet: revealed once its view is.
const armed = new Map<string, number>();
const toReveal = new Map<string, Comment>();
// The list was open on the file the comment was picked from: it opens again on the file's view.
const listOpen = new Set<string>();
const EDITABLE = new Set(['text', 'html', 'markdown', 'svg']);
// How often the shown file is checked for changes on disk (a stat, no content).
const POLL_MS = 2000;
let polling = false;
let wired = false;

const currentState = (): PaneState | undefined => {
  const key = current();
  return key === null ? undefined : states.get(key);
};

// The view for the absolute `path` in the card. A relative path names no view
// until the daemon has resolved it (the card may have moved folder since).
function findState(card: string, path: string): PaneState | undefined {
  return states.get(keyOf(card, path));
}

export function init(h: Host): void {
  host = h;
  filesEl = document.getElementById('files')!;
  disposeRoot?.();
  filesEl.replaceChildren(); // drop a "couldn't load" message from an earlier attempt
  disposeRoot = render(() => <PaneChrome />, filesEl);
  if (wired) return;
  wired = true;
  // Esc goes back to the terminal, after CodeMirror's own Esc (closing search).
  filesEl.addEventListener('keydown', (e) => {
    const st = currentState();
    const key = e.key.toLowerCase();
    const mod = (isMac ? e.metaKey : e.ctrlKey) && !e.altKey && !e.shiftKey;
    if (mod && st && (key === 's' || key === 'e')) {
      // The editor's own Mod-s has already saved and set defaultPrevented.
      const handled = e.defaultPrevented;
      e.preventDefault();
      if (!handled) {
        if (key === 's') void save(st);
        else toggleMode(st);
      }
    } else if (e.key === 'Escape' && !e.defaultPrevented) {
      if (st?.commentsOpen()) {
        st.setCommentsOpen(false);
        return;
      }
      host.focusTerminal();
    }
  });
  // A click outside a comment list closes it.
  document.addEventListener('mousedown', (e) => {
    const t = e.target;
    const node = t instanceof Node ? t : null;
    for (const st of states.values()) {
      if (!st.commentsOpen()) continue;
      if (node && st.commentsWrap?.contains(node)) continue;
      st.setCommentsOpen(false);
    }
  });
  // Only while the page is visible; coming back checks at once.
  window.setInterval(() => void poll(), POLL_MS);
  document.addEventListener('visibilitychange', () => void poll());
  window.addEventListener('focus', () => void poll());
}

function PaneChrome(): JSX.Element {
  return <For each={panes()}>{(st) => <PaneView st={st} />}</For>;
}

function TextButton(props: { label: string; onClick: () => void }): JSX.Element {
  return (
    <Button variant="ghost" size="sm" title={props.label} onClick={props.onClick}>
      {props.label}
    </Button>
  );
}

function IconButton(props: { icon: () => Node; label: string; onClick: () => void; disabled?: boolean }): JSX.Element {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      title={props.label}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
    >
      {props.icon()}
    </Button>
  );
}

// The Edit/Preview toggle shows what pressing it does.
function EditToggle(props: { st: PaneState }): JSX.Element {
  const st = props.st;
  const mod = isMac ? '⌘' : 'Ctrl-';
  return (
    <IconButton
      icon={() => (st.editing() ? icons.preview() : icons.edit())}
      label={`${st.editing() ? 'Preview' : 'Edit'} (${mod}E)`}
      onClick={() => toggleMode(st)}
      disabled={!st.editable()}
    />
  );
}

// The source, so a comment in the list can be shown. Text files already have
// the editor; a preview is switched over to it.
function ensureEditor(st: PaneState): void {
  if (st.editor || !st.editable() || !st.info || st.info.kind === 'text') return;
  st.setEditing(true);
  mountRich(st);
}

function baseName(path: string): string {
  const i = Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'));
  return i >= 0 ? path.slice(i + 1) : path;
}

// Shows a comment from the list. One of another file goes to that file's tab
// (opened again if it was closed), and is revealed once its view shows.
function revealComment(st: PaneState, path: string, c: Comment): void {
  if (path !== st.path().abs) {
    const key = keyOf(st.id, path);
    if (states.has(key)) toReveal.set(key, c);
    else armed.set(key, c.id);
    listOpen.add(key);
    st.setCommentsOpen(false);
    go({ file: path, line: c.fromLine });
    return;
  }
  ensureEditor(st);
  const ed = st.editor;
  if (!ed) return;
  if (c.lost) ed.goTo(c.fromLine);
  else ed.reveal(c.from, c.to);
  ed.view.focus();
}

type Listed = Comment & { path: string; label: string };

// The paper plane, with how many comments are waiting. It opens the list;
// Send to terminal is the first row of that list.
function SendButton(props: { st: PaneState }): JSX.Element {
  const st = props.st;
  const listed = createMemo(() =>
    st.notes.files().flatMap((f) => f.comments.map((c) => ({ ...c, path: f.path, label: f.label }))),
  );
  const n = () => listed().length;
  const label = () => `${n()} comment${n() === 1 ? '' : 's'}`;
  const currentOf = (c: Listed): Listed => listed().find((x) => x.id === c.id && x.path === c.path) ?? c;

  // While the preview is showing, sending or clearing comments redraws it.
  // The first run matches the list as it is and does nothing.
  let shown: readonly Comment[] | undefined;
  createEffect(
    () => ({ list: st.notes.comments(), none: n() === 0, editing: st.editing() }),
    ({ list, none, editing }) => {
      if (none) st.setCommentsOpen(false);
      if (list === shown) return;
      const prev = shown;
      shown = list;
      if (prev === undefined) return;
      if (!st.frame || editing || st.info?.kind !== 'markdown') return;
      const seq = ++st.previewSeq;
      const frame = st.frame;
      const doc = st.doc;
      void import('marked').then((marked) => {
        if (seq !== st.previewSeq || st.frame !== frame) return;
        const html = previewHtml(withSourceSpans(marked as unknown as SpanMarked), doc, list);
        st.markdown = html;
        setPreview(frame, html);
      });
    },
  );

  return (
    <div
      class="pane-send-wrap relative"
      ref={(el) => {
        st.commentsWrap = el;
      }}
    >
      <Button
        variant="ghost"
        size="icon-sm"
        class="pane-send relative overflow-visible"
        title={label()}
        aria-label={label()}
        aria-expanded={st.commentsOpen() ? 'true' : 'false'}
        hidden={n() === 0}
        onClick={() => st.setCommentsOpen(!st.commentsOpen())}
      >
        {icons.send()}
        <span class="pane-send-badge pointer-events-none absolute -top-0.5 -right-0.5 h-3.5 min-w-3.5 rounded-full bg-primary px-[.2rem] text-center text-[.625rem] leading-3.5 font-semibold text-primary-foreground">
          {String(n())}
        </span>
      </Button>
      <div
        class="row-menu pane-comments absolute top-[calc(100%+.25rem)] right-0 z-5 flex max-h-72 w-64 flex-col overflow-auto rounded-lg border border-border bg-popover p-1 text-[.8125rem] text-popover-foreground shadow-[0_4px_16px_rgb(0_0_0/.25)]"
        role="menu"
        aria-label="Comments"
        hidden={!st.commentsOpen()}
      >
        <div class="pane-comments-send sticky -top-1 z-1 -mx-1 -mt-1 mb-1 bg-popover p-1">
          <Button size="sm" class="w-full" onClick={() => st.notes.send()}>
            Send to terminal
          </Button>
        </div>
        <div class="pane-comment-rows">
          <For each={listed()}>
            {(c) => {
              const row = () => currentOf(c);
              return (
                <Button
                  variant="ghost"
                  class={cn(
                    'comment-row h-auto w-full min-w-0 cursor-default flex-col items-start justify-start gap-0.5 rounded-md px-2 py-1.5 text-left font-normal whitespace-normal hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:ring-0 dark:hover:bg-accent',
                    row().lost && 'lost opacity-55',
                  )}
                  onClick={() => revealComment(st, c.path, row())}
                >
                  <span class="comment-top flex w-full min-w-0 items-baseline justify-between gap-1.5">
                    <span
                      class="comment-file min-w-0 truncate text-xs font-medium text-muted-foreground"
                      title={row().path}
                    >
                      {baseName(row().path)}
                    </span>
                    <code class="comment-lines shrink-0 text-xs text-muted-foreground">{shortLines(row())}</code>
                  </span>
                  <span class="comment-note block w-full min-w-0 truncate font-medium">{oneLine(row().note, 160)}</span>
                  <span class="comment-quote block w-full min-w-0 truncate text-muted-foreground">{`“${oneLine(row().quote, 160)}”`}</span>
                </Button>
              );
            }}
          </For>
        </div>
      </div>
    </div>
  );
}

function PaneHead(props: { st: PaneState }): JSX.Element {
  const st = props.st;
  return (
    <header
      class={[
        "pane-head relative z-2 flex items-center gap-1 bg-background px-1 py-0.5 text-[.8125rem] after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:from-background after:to-transparent after:opacity-0 after:transition-opacity after:duration-150 after:content-['']",
        { 'scrolled after:opacity-100': st.scrolled() },
      ]}
    >
      <span class="pane-path min-w-0 flex-1 truncate font-mono text-muted-foreground" title={st.path().abs}>
        {st.path().text}
      </span>
      <span class="pane-status text-xs whitespace-nowrap text-muted-foreground" role="status">
        {st.status()}
      </span>
      <span class="pane-dot text-primary" title="Unsaved changes" hidden={!st.dirty()}>
        ●
      </span>
      <SendButton st={st} />
      <EditToggle st={st} />
    </header>
  );
}

function ConflictBar(props: { st: PaneState }): JSX.Element {
  const st = props.st;
  return (
    <div
      class="pane-bar absolute inset-x-0 bottom-3 z-1 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-lg border border-border bg-background py-1 pr-1 pl-3 text-[.8125rem] text-foreground shadow-[0_4px_16px_rgb(0_0_0/.18)]"
      role="alert"
      hidden={st.conflict() === null}
    >
      <span class="mr-2 flex-1 before:text-destructive before:content-['●_']">
        Changed on disk. Your edits are unsaved.
      </span>
      <TextButton label="Reload" onClick={() => void reload(st)} />
      <TextButton label="Overwrite" onClick={() => void save(st, true)} />
    </div>
  );
}

function PaneView(props: { st: PaneState }): JSX.Element {
  const st = props.st;
  // Mount CodeMirror / preview after the view is on the page (replaces applied()).
  // `on` keeps this from re-running when mountRich reads editing() or comments().
  createEffect(
    () => st.mount(),
    (req) => {
      if (req) untrack(() => void fulfillMount(st, req));
    },
  );
  let view!: HTMLElement;
  onSettled(() => {
    // Scroll doesn't bubble, so catch the editor's or body's on the way down.
    view.addEventListener(
      'scroll',
      (e) => {
        st.setScrolled((e.target as HTMLElement).scrollTop > 0);
      },
      true,
    );
  });
  return (
    <section
      ref={(el) => {
        view = el;
      }}
      class="pane-view relative flex min-h-0 flex-1 flex-col"
      hidden={current() !== st.key}
    >
      <PaneHead st={st} />
      {st.body}
      <ConflictBar st={st} />
      {st.notes.pieces}
    </section>
  );
}

// Every preview frame and PDF viewer fills the pane's body.
const FRAME = 'pane-frame block h-full w-full border-0 bg-white';

// A preview: `srcdoc` in a frame sandboxed by `sandbox`. The sandbox is set
// before the document, so the frame never loads without it.
function Frame(srcdoc: string, sandbox: string, title: string): HTMLIFrameElement {
  const frame = document.createElement('iframe');
  frame.className = FRAME;
  frame.title = title;
  frame.setAttribute('sandbox', sandbox);
  frame.srcdoc = srcdoc;
  return frame;
}

// An image or a PDF from a blob: URL. A raster image can't run scripts; a PDF
// gets the browser's own viewer.
function Blob(kind: 'image' | 'pdf', url: string, title: string): HTMLElement {
  if (kind === 'pdf') {
    const frame = document.createElement('iframe');
    frame.className = FRAME;
    frame.src = url;
    frame.title = title;
    return frame;
  }
  const image = document.createElement('img');
  image.className = 'pane-img mx-auto my-4 block max-w-full';
  image.src = url;
  image.alt = title;
  return image;
}

function Msg(text: string): HTMLElement {
  return (
    <div class="pane-msg grid h-full place-content-center gap-3 p-4 text-center text-muted-foreground">
      <p>{text}</p>
    </div>
  ) as HTMLDivElement;
}

// Drops the editor. Comments stay, to be drawn again when it comes back.
function dropEditor(st: PaneState): void {
  st.notes.detach();
  st.editor?.destroy();
  st.editor = null;
}

// Drops whatever the body shows, freeing the editor and any blob.
function clear(st: PaneState): void {
  dropEditor(st);
  if (st.blobUrl) URL.revokeObjectURL(st.blobUrl);
  st.blobUrl = null;
  st.markdown = null;
  st.frame = null;
}

// The file's tab shows an unsaved edit while its view is dirty.
function markDirty(key: string, on: boolean): void {
  const now = dirtyFiles();
  if (now.has(key) === on) return;
  const next = new Set(now);
  if (on) next.add(key);
  else next.delete(key);
  setDirtyFiles(next);
}

// Shows the view of the card's file, or with no path (or card) none: the File
// tab selected is the router's to say, and this follows it.
export function select(card: string | null, path: string | null = null): void {
  const st = card && path ? findState(card, path) : undefined;
  setCurrent(st ? st.key : null);
  void poll();
}

function dropView(st: PaneState): void {
  seqs.set(st.key, (seqs.get(st.key) ?? 0) + 1);
  reads.set(st.key, (reads.get(st.key) ?? 0) + 1);
  if (current() === st.key) setCurrent(null);
  clear(st);
  st.notes.dispose();
  clearTimeout(st.timer);
  states.delete(st.key);
  armed.delete(st.key);
  toReveal.delete(st.key);
  listOpen.delete(st.key);
  markDirty(st.key, false);
  setPanes([...states.values()]);
}

// A File tab closed: its view goes, its comments stay on the card's list.
export function forgetFile(card: string, path: string): void {
  const st = findState(card, path);
  if (st) dropView(st);
}

// A card closed: its views and its comments go.
export function forget(card: string): void {
  for (const st of [...states.values()]) if (st.id === card) dropView(st);
  buckets.delete(card);
  lastId.delete(card);
}

const unsent = (card: string) => bucketOf(card)[0]().reduce((n, f) => n + f.comments.length, 0);

export function hasUnsaved(): boolean {
  for (const st of states.values()) if (st.dirty()) return true;
  for (const card of buckets.keys()) if (unsent(card) > 0) return true;
  return false;
}

const nameOf = (st: PaneState) => (st.info?.path ?? st.requested).split('/').pop();
const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

// What closing a card would lose: unsaved edits, unsent comments, or both.
// Null when there is nothing to drop.
function cardQuestion(card: string): string | null {
  const dirty = [...states.values()].filter((st) => st.id === card && st.dirty());
  const n = unsent(card);
  const edits = dirty.length === 1 ? `changes to ${nameOf(dirty[0])}` : `changes to ${plural(dirty.length, 'file')}`;
  if (dirty.length && n > 0) return `Discard unsaved ${edits} and ${plural(n, 'unsent comment')}?`;
  if (dirty.length) return `Discard unsaved ${edits}?`;
  if (n > 0) return `Discard ${plural(n, 'unsent comment')}?`;
  return null;
}

// Closing a card asks about everything of the card's; closing one File tab
// asks only about its unsaved edits: its comments stay on the list.
export function confirmDiscard(card: string, path?: string): boolean {
  let question: string | null;
  if (path === undefined) {
    question = cardQuestion(card);
  } else {
    const st = findState(card, path);
    question = st?.dirty() ? `Discard unsaved changes to ${nameOf(st)}?` : null;
  }
  if (!question) return true;
  return confirm(question);
}

// A relative path is shown relative to the directory it was resolved from.
function shownPath(st: PaneState, abs: string): string {
  const rel = st.requested.replace(/^\.\//, '');
  if (rel.startsWith('/') || rel.startsWith('~') || !abs.endsWith('/' + rel)) return abs;
  return displayPath(abs, abs.slice(0, abs.length - rel.length));
}

function setStatus(st: PaneState, text: string, ms?: number): void {
  clearTimeout(st.timer);
  st.setStatus(text);
  if (ms)
    st.timer = window.setTimeout(() => {
      st.setStatus('');
    }, ms);
}

function currentText(st: PaneState): string {
  return st.editor ? st.editor.text() : st.doc;
}

function toggleMode(st: PaneState): void {
  if (!st.editable() || !st.info) return;
  const edit = !st.editing();
  if (st.info.kind === 'text') {
    st.editor?.setReadOnly(!edit);
    if (edit) st.editor?.view.focus();
    st.setEditing(edit);
    return;
  }
  if (st.editor) st.doc = st.editor.text();
  st.setEditing(edit);
  mountRich(st);
}

async function save(st: PaneState, overwrite = false): Promise<void> {
  const info = st.info;
  if (!info || !st.editable() || st.saving) return;
  if (!overwrite && !st.dirty()) return;
  const conflict = st.conflict();
  const version = overwrite && conflict !== null ? conflict : st.version;
  const text = currentText(st);
  const epoch = st.epoch;
  st.saving = true;
  let res: { version: string } | { conflict: string } | null = null;
  let error = '';
  try {
    res = await saveFile(host.fetch, info.path, toDisk(text, st.eol), version);
  } catch (err) {
    error = err instanceof FileError ? err.message : "Couldn't reach tabsh";
  }
  if (st.epoch !== epoch || states.get(st.key) !== st) return; // reloaded or closed meanwhile
  st.saving = false;
  if (res && 'conflict' in res) {
    st.setConflict(res.conflict);
    setStatus(st, '');
  } else if (res && !res.version) {
    // Written, but we can't tell the next save's base version.
    st.setConflict(null);
    setStatus(st, "Saved, but the server didn't return a version; reload before saving again");
  } else if (res) {
    st.version = res.version;
    st.setConflict(null);
    // Edits made while the save was in flight stay unsaved.
    if (currentText(st) === text) st.setDirty(false);
    setStatus(st, 'Saved', 1500);
  } else {
    setStatus(st, error);
  }
}

// Re-reads the file, dropping the edits.
async function reload(st: PaneState, focus = true): Promise<void> {
  await load(st.id, st.info?.path ?? st.requested, { focus, reload: true });
}

// Checks whether the shown file changed on disk. Without edits it's reloaded
// in place; with them the bar asks whether to reload or overwrite.
async function poll(): Promise<void> {
  const st = currentState();
  if (polling || document.hidden || !st?.info || st.info.kind === 'dir' || st.saving) return;
  const { epoch, version } = st;
  polling = true;
  let disk: string | null;
  try {
    disk = await fileVersion(host.fetch, st.id, st.info.path);
  } catch {
    return; // the daemon is away; try again next time
  } finally {
    polling = false;
  }
  // A save, reload or close since then has its own idea of the version.
  if (st.epoch !== epoch || st.version !== version || st.saving || states.get(st.key) !== st) return;
  if (disk === null || disk === version || disk === st.conflict()) return;
  if (st.dirty()) st.setConflict(disk);
  else await pull(st);
}

// Shows the disk's copy of a file with no edits, keeping the mode and, in the
// editor, the cursor and scroll. Other kinds are simply reloaded.
async function pull(st: PaneState): Promise<void> {
  const epoch = st.epoch;
  let info: FileInfo;
  try {
    info = await readFile(host.fetch, st.id, st.info!.path);
  } catch {
    return;
  }
  if (st.epoch !== epoch || states.get(st.key) !== st || st.dirty() || st.saving) return;
  const editable = info.content !== undefined && EDITABLE.has(info.kind);
  if (!editable || !st.editable() || info.kind !== st.info!.kind) return reload(st, false);
  Object.assign(st, {
    info,
    version: info.version,
    eol: info.eol ?? 'lf',
    doc: fromDisk(info.content!),
  });
  st.setConflict(null);
  if (st.editor) st.editor.setText(st.doc);
  else mountRich(st);
}

function markdownDoc(html: string, th: PaneTheme): string {
  const style =
    `body{margin:0;padding:1rem 1.5rem;font:14px/1.6 system-ui,sans-serif;background:${th.background};color:${th.foreground}}` +
    `a{color:${th.cursor}}pre,code{font-family:ui-monospace,Menlo,monospace;font-size:.9em}` +
    `pre{padding:.75rem;overflow:auto;background:color-mix(in srgb,${th.foreground} 8%,${th.background})}` +
    `img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid color-mix(in srgb,${th.foreground} 20%,${th.background});padding:.25rem .5rem}` +
    // The preview scrolls inside its own frame, where the pane can't see it, so
    // it fades out under the header itself once scrolled (no script needed).
    `body::before{content:"";position:fixed;top:0;left:0;right:0;height:1rem;z-index:1;pointer-events:none;` +
    `background:linear-gradient(${th.background},transparent);opacity:0;` +
    `animation:fade linear both;animation-timeline:scroll(root);animation-range:0 1px}` +
    `@keyframes fade{to{opacity:1}}` +
    // A comment made in the source, drawn on the block it covers. No script:
    // the preview stays sandboxed.
    `.tabsh-comment{margin:.5rem 0;padding:.375rem .625rem;` +
    `background:${th.light ? 'oklch(0.93 0.08 85)' : `color-mix(in oklab, oklch(0.8 0.15 75) 30%, ${th.background})`};` +
    `box-shadow:inset 0 -2px 0 ${th.light ? 'oklch(0.72 0.16 70)' : 'oklch(0.8 0.15 75)'}}` +
    `.tabsh-comment-note{margin:0 0 .35rem;font-size:.75rem;line-height:1.4;user-select:none}` +
    `.tabsh-comment-quote{display:block;color:color-mix(in srgb,${th.foreground} 65%,${th.background})}`;
  return `<!doctype html><meta charset="utf-8"><style>${style}</style>${html}`;
}

function svgDoc(svg: string): string {
  return (
    '<!doctype html><meta charset="utf-8"><style>html,body{height:100%;margin:0}' +
    'body{display:grid;place-items:center}svg{max-width:100%;max-height:100%}</style>' +
    svg
  );
}

function newEditor(st: PaneState, body: HTMLElement, readOnly: boolean): Editor {
  const editor = createEditor(body, {
    doc: st.doc,
    path: st.info!.path,
    readOnly,
    theme: host.theme(),
    onChange: () => {
      st.setDirty(true);
      st.setStatus('');
    },
    onSave: () => void save(st),
    onCursor: (line) => reportLine(st, line),
    onSelection: (sel) => st.notes.pick(sel),
    onDoc: (doc, changes, list) => st.notes.mapped(doc, changes, list),
    onHover: (hit) => st.notes.hover(hit),
    onScroll: () => st.notes.scrolled(),
  });
  st.notes.attach(editor);
  return editor;
}

// The cursor's line goes in the place, by a replace, while this file is the
// place's; never in the middle of another move.
function reportLine(st: PaneState, line: number): void {
  const p = here();
  if (navigation.transition || current() !== st.key || p.tab !== st.id) return;
  if (!st.info || p.file !== st.info.path || p.line === line) return;
  go({ line }, 'replace');
}

// Replacing the preview document jumps to the top and then back, which also
// dismisses the Comment menu. The same document is updated in place instead.
function setPreview(frame: HTMLIFrameElement, html: string): void {
  const doc = frame.contentDocument;
  const scrolling = doc?.scrollingElement;
  if (!doc?.body || !scrolling) {
    frame.srcdoc = markdownDoc(html, host.theme());
    return;
  }
  const top = scrolling.scrollTop;
  const parsed = new DOMParser().parseFromString(markdownDoc(html, host.theme()), 'text/html');
  const nextStyle = parsed.querySelector('style');
  if (nextStyle) {
    let style = doc.querySelector('style');
    if (!style) {
      style = doc.createElement('style');
      doc.head.append(style);
    }
    style.textContent = nextStyle.textContent;
  }
  doc.body.replaceChildren(...[...parsed.body.childNodes].map((node) => doc.importNode(node, true)));
  if (scrolling.scrollTop !== top) scrolling.scrollTop = top;
}

// The Comment button follows a selection in the Markdown preview. The frame
// has no script of its own; these listeners are added by the pane. A fast
// release often never delivers mouseup to the frame, so the selection itself
// is what schedules the button. The range's box can also lag a frame behind
// the selection; those attempts are dropped once a newer gesture starts.
function watchPreviewSelection(st: PaneState, frame: HTMLIFrameElement): void {
  let timer = 0;
  let generation = 0;
  let bound: Document | null = null;
  const read = (gen: number, attempt: number) => {
    if (gen !== generation) return;
    const doc = frame.contentDocument;
    if (!doc) return;
    const sel = doc.getSelection();
    const picked = previewSelection(st.doc, sel);
    const rect = picked && sel ? selectionRect(frame, sel) : null;
    const pending = !!sel && !sel.isCollapsed && (!picked || !rect);
    if (pending && attempt < 4) {
      requestAnimationFrame(() => read(gen, attempt + 1));
      return;
    }
    st.notes.pick(picked, rect);
  };
  const schedule = () => {
    window.clearTimeout(timer);
    const gen = ++generation;
    timer = window.setTimeout(() => read(gen, 0), 150);
  };
  const bind = () => {
    const doc = frame.contentDocument;
    if (!doc || doc === bound) return;
    bound = doc;
    doc.addEventListener('selectionchange', schedule);
    doc.addEventListener('mouseup', schedule);
    doc.addEventListener('keyup', schedule);
    doc.addEventListener('mousedown', () => {
      window.clearTimeout(timer);
      generation++;
      st.notes.pick(null);
    });
    doc.addEventListener('scroll', () => st.notes.scrolled(), true);
  };
  frame.addEventListener('load', bind);
}

function selectionRect(frame: HTMLIFrameElement, sel: Selection): Rect | null {
  if (sel.rangeCount === 0) return null;
  const r = sel.getRangeAt(0).getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  const f = frame.getBoundingClientRect();
  return { top: f.top + r.top, left: f.left + r.left, bottom: f.top + r.bottom, right: f.left + r.right };
}

function previewSelection(src: string, sel: Selection | null): ReturnType<typeof sourceQuote> {
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  if (insideNote(range.startContainer) || insideNote(range.endContainer)) return null;
  const start = caretPoint(range.startContainer, range.startOffset);
  const end = caretPoint(range.endContainer, range.endOffset);
  if (start == null || end == null) return null;
  return sourceQuote(src, Math.min(start, end), Math.max(start, end));
}

function insideNote(node: Node): boolean {
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  return !!el?.closest('.tabsh-comment-note');
}

// `instanceof` is false for a node from the preview frame: it has its own
// window. `nodeType` is the same number in both.
function caretPoint(node: Node, offset: number): number | null {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node as Text;
    const span = text.parentElement?.closest<HTMLElement>('.src');
    if (!span) return null;
    return spanCaret(span, offset + textBefore(span, text));
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const el = node as HTMLElement;
  if (el.classList.contains('src')) return spanCaret(el, offset <= 0 ? 0 : (el.textContent?.length ?? 0));
  if (offset >= el.childNodes.length) {
    const last = lastSourceSpan(el);
    return last ? spanCaret(last, last.textContent?.length ?? 0) : null;
  }
  const span = firstSourceSpan(el.childNodes[offset]);
  return span ? spanCaret(span, 0) : null;
}

function spanCaret(span: HTMLElement, textOffset: number): number | null {
  const from = Number(span.dataset.from);
  const to = Number(span.dataset.to);
  if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
  return caretInSpan(from, to, span.textContent?.length ?? 0, textOffset);
}

function firstSourceSpan(node: Node): HTMLElement | null {
  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as HTMLElement;
    if (el.classList.contains('src')) return el;
    return el.querySelector<HTMLElement>('.src');
  }
  return node.parentElement?.closest<HTMLElement>('.src') ?? null;
}

function lastSourceSpan(node: Element): HTMLElement | null {
  const el = node as HTMLElement;
  if (el.classList.contains('src')) return el;
  const all = el.querySelectorAll<HTMLElement>('.src');
  return all.length ? all[all.length - 1] : null;
}

function textBefore(root: HTMLElement, target: Text): number {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let count = 0;
  let cur = walker.nextNode();
  while (cur && cur !== target) {
    count += cur.textContent?.length ?? 0;
    cur = walker.nextNode();
  }
  return count;
}

// Markdown, HTML and SVG: sandboxed preview of the current text, or its source in CodeMirror.
function mountRich(st: PaneState): void {
  const body = st.body;
  const kind = st.info!.kind;
  const seq = ++st.previewSeq;
  dropEditor(st);
  st.frame = null;
  st.markdown = null;
  body.replaceChildren();
  if (st.editing()) {
    st.editor = newEditor(st, body, false);
    st.editor.view.focus();
    return;
  }
  const title = st.info!.path;
  const show = (srcdoc: string, sandbox: string) => {
    const frame = Frame(srcdoc, sandbox, title);
    body.append(frame);
    return frame;
  };
  if (kind === 'html') {
    // No allow-same-origin: the page gets an opaque origin, away from the token.
    show(st.doc, 'allow-scripts allow-popups');
  } else if (kind === 'svg') {
    // Not a blob: an image/svg+xml blob URL has the app's origin, and opened
    // as a page it could run script there. An empty sandbox can't.
    show(svgDoc(st.doc), '');
  } else {
    void import('marked')
      .then((marked) => previewHtml(withSourceSpans(marked as unknown as SpanMarked), st.doc, st.notes.comments()))
      .then(
        (html) => {
          if (st.previewSeq !== seq || st.editing()) return;
          // Scripts stay off, so the frame cannot read the token. Same origin
          // is only so this pane can read a text selection and offer Comment.
          st.markdown = html;
          const frame = document.createElement('iframe');
          frame.className = FRAME;
          frame.title = title;
          frame.setAttribute('sandbox', 'allow-same-origin');
          watchPreviewSelection(st, frame);
          frame.srcdoc = markdownDoc(html, host.theme());
          body.append(frame);
          st.frame = frame;
        },
        () => {
          if (st.previewSeq === seq) body.replaceChildren(Msg("Couldn't render the preview"));
        },
      );
  }
}

async function renderBody(st: PaneState, info: FileInfo, body: HTMLElement, isCurrent: () => boolean): Promise<void> {
  const tooLarge = () => Msg(`Too large to open here (${formatSize(info.size)})`);
  switch (info.kind) {
    case 'image':
    case 'pdf': {
      const url = await rawBlobUrl(host.fetch, info.path);
      if (!isCurrent()) {
        URL.revokeObjectURL(url);
        return;
      }
      st.blobUrl = url;
      body.append(Blob(info.kind, url, info.path));
      return;
    }
    case 'binary':
      body.append(Msg(`Binary file, ${formatSize(info.size)}`));
      return;
    case 'html':
    case 'svg':
    case 'markdown':
      if (info.content === undefined) {
        body.append(tooLarge());
        return;
      }
      mountRich(st);
      return;
    case 'text': {
      if (info.content === undefined) {
        body.append(tooLarge());
        return;
      }
      st.editor = newEditor(st, body, true);
      if (!st.notes.jumped()) st.editor.goTo(st.line ?? 1);
      return;
    }
  }
}

// The view's effect runs this once the pane chrome has the body on the page.
async function fulfillMount(st: PaneState, req: MountReq): Promise<void> {
  const { seq, info, error, focus } = req;
  const isCurrent = () => states.get(st.key) === st && seqs.get(st.key) === seq && st.mount() === req;
  if (!isCurrent()) return;
  const body = st.body;
  body.replaceChildren();
  if (error || !info) {
    body.append(Msg(error ?? 'Not found'));
    return;
  }
  try {
    await renderBody(st, info, body, isCurrent);
    // So the keyboard (Cmd/Ctrl-E, -S) works at once; Esc goes back to the terminal.
    if (focus && isCurrent() && untrack(current) === st.key) {
      if (st.editor) st.editor.view.focus();
      else filesEl.focus();
    }
  } catch (err) {
    if (!isCurrent()) return;
    const big = err instanceof FileError && err.status === 413;
    body.replaceChildren(
      big
        ? Msg(`Too large to open here (${formatSize(info.size)})`)
        : Msg(err instanceof FileError ? err.message : `Couldn't open ${info.path}`),
    );
  }
}

// Shows the card's file `path` in its tab and selects the view: opened if it
// is not open, else only scrolled to `line` (the tab is the one already there,
// whatever the path was spelled as). Resolves to the absolute path shown: null
// when the file couldn't be read, or is a directory, which opens a new card
// only with `dirTab` (a click, never a URL).
export async function showFile(
  card: string,
  path: string,
  line: number | null,
  opts: { focus: boolean; signal: AbortSignal; dirTab?: boolean },
): Promise<string | null> {
  const known = findState(card, path);
  if (known?.info) return reveal(known, line, opts.focus);
  const res = await load(card, path, { ...opts, line: line ?? undefined });
  if (!res) return null;
  if (res.again) return reveal(res.st, line, opts.focus);
  return res.st.info?.path ?? path;
}

// A file that is open, selected again: at `line`, and the comment the list
// asked for, if any.
function reveal(st: PaneState, line: number | null, focus: boolean): string | null {
  const selected = current() === st.key;
  setCurrent(st.key);
  if (line !== null) {
    st.line = line;
    if (st.editor && st.editor.line() !== line) st.editor.goTo(line);
  }
  if (listOpen.delete(st.key)) st.setCommentsOpen(true);
  const c = toReveal.get(st.key);
  toReveal.delete(st.key);
  if (c) revealComment(st, st.path().abs, c);
  // The cursor's own line reports come back here: they keep the keyboard where it is.
  else if (focus && !selected) {
    if (st.editor) st.editor.view.focus();
    else filesEl.focus();
  }
  if (!selected) void poll();
  return st.info?.path ?? null;
}

function newState(id: string, key: string, requested: string): PaneState {
  let st!: PaneState;
  const [path, setPath] = syncSignal({ abs: requested, text: requested });
  const [dirty, setDirtyRaw] = syncSignal(false);
  const setDirty = (v: boolean) => {
    setDirtyRaw(v);
    markDirty(key, v);
  };
  const [status, setStatusSig] = syncSignal('');
  const [conflict, setConflict] = syncSignal<string | null>(null);
  const [editing, setEditing] = syncSignal(false);
  const [editable, setEditable] = syncSignal(false);
  const [scrolled, setScrolled] = syncSignal(false);
  const [mount, setMount] = syncSignal<MountReq | null>(null);
  const [commentsOpen, setCommentsOpen] = syncSignal(false);
  const body = document.createElement('div');
  body.className = 'pane-body relative min-h-0 flex-1 overflow-auto';
  const [files, setFiles] = bucketOf(id);
  const notes = createNotes({
    file: () => ({ path: st.path().abs, label: st.path().text }),
    files,
    setFiles,
    nextId: () => {
      const n = (lastId.get(id) ?? 0) + 1;
      lastId.set(id, n);
      return n;
    },
    paste: (text) => host.paste(id, text),
    status: (text) => setStatus(st, text),
    shownStatus: () => st.status(),
  });
  const jump = armed.get(key);
  armed.delete(key);
  if (jump !== undefined) notes.armJump(jump);
  st = {
    id,
    key,
    path,
    setPath,
    dirty,
    setDirty,
    status,
    setStatus: setStatusSig,
    conflict,
    setConflict,
    editing,
    setEditing,
    editable,
    setEditable,
    scrolled,
    setScrolled,
    body,
    mount,
    setMount,
    commentsOpen,
    setCommentsOpen,
    doc: '',
    version: '',
    eol: 'lf',
    saving: false,
    epoch: 0,
    previewSeq: 0,
    timer: undefined,
    info: null,
    requested,
    editor: null,
    blobUrl: null,
    markdown: null,
    frame: null,
    notes,
    commentsWrap: null,
  };
  return st;
}

// Reads the file and puts it in its view, made if need be. `focus` is false for a load nobody
// asked for, which mustn't take the keyboard; `signal` drops a load whose navigation was
// overtaken. `reload` re-reads a view that is open (its path is its own). Resolves to the
// view, with `again` when the file turned out to be open already (under another spelling):
// that one is only selected. Null when nothing was shown.
async function load(
  card: string,
  path: string,
  opts: { line?: number; focus?: boolean; signal?: AbortSignal; dirTab?: boolean; reload?: boolean } = {},
): Promise<{ st: PaneState; again: boolean } | null> {
  const { line, focus = true, signal } = opts;
  const asked = keyOf(card, path);
  const read = (reads.get(asked) ?? 0) + 1;
  reads.set(asked, read);
  let info: FileInfo | null = null;
  let error: string | null = null;
  try {
    info = await readFile(host.fetch, card, path);
  } catch (err) {
    error = err instanceof FileError ? `${err.message}: ${path}` : `Couldn't reach tabsh: ${path}`;
  }
  if (reads.get(asked) !== read || signal?.aborted) return null;
  if (info?.kind === 'dir') {
    if (opts.dirTab) host.newTabAt(info.path);
    return null;
  }
  const key = keyOf(card, info?.path ?? path);
  let st = states.get(key);
  // A file that can't be read is no tab, unless it was open: the view says why.
  if (!info && !st) return null;
  if (st?.info && !opts.reload) return { st, again: true };
  if (!st) {
    st = newState(card, key, path);
    states.set(key, st);
    setPanes([...states.values()]);
  }
  const seq = (seqs.get(key) ?? 0) + 1;
  seqs.set(key, seq);
  clear(st);
  clearTimeout(st.timer);
  st.epoch++;
  st.previewSeq++;
  const editable = !!info && info.content !== undefined && EDITABLE.has(info.kind);
  Object.assign(st, {
    info,
    requested: path,
    line,
    saving: false,
    doc: editable ? fromDisk(info!.content!) : '',
    version: info?.version ?? '',
    eol: info?.eol ?? 'lf',
  });
  const abs = info?.path ?? path;
  st.setPath({ abs, text: info ? shownPath(st, abs) : abs });
  st.notes.openedFile();
  st.setEditable(editable);
  st.setEditing(!!editable && st.notes.willJump());
  st.setDirty(false);
  st.setConflict(null);
  st.setStatus('');
  st.setScrolled(false);
  // The view that was asked for shows (so a focus request finds it current).
  if (!opts.reload) setCurrent(key);
  if (listOpen.delete(key)) st.setCommentsOpen(true);
  // The body host stays; the view effect mounts into it once the chrome shows.
  st.setMount({ seq, info, error, focus });
  return { st, again: false };
}

export function applyTheme(): void {
  const th = host.theme();
  for (const st of states.values()) {
    st.editor?.setTheme(th);
    if (st.frame && st.markdown !== null) setPreview(st.frame, st.markdown);
  }
}
