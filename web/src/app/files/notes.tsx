// Comments on a CodeMirror selection: the Comment button, the box, the card a
// highlight shows on hover, and Send. One `Notes` per pane view; the comments
// live in the page, in a list the card's views share. The editor draws the highlights. Comment text goes into
// the DOM only as child strings and a textarea's value.
import type { ChangeSet, Text } from '@codemirror/state';
import { type JSX, render } from '@solidjs/web';
import { type Accessor, createEffect, createRoot, untrack } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { Kbd } from '../kit/kbd.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { isMac } from '../ui/dom.ts';
import { type Icon, icons } from '../ui/icons.tsx';
import { type Comment, commentMessage, mapComments, projectMessage, quoteParts, shortLines } from './comments.ts';
import type { CommentHover, Editor, Rect, RestedSelection } from './editor.ts';

export type PasteResult = 'pasted' | 'closed' | 'unsafe';

export interface NotesHost {
  file(): { path: string; label: string }; // the open file: absolute path, and the path as shown
  files: Accessor<readonly FileBucket[]>; // the card's comments by file, shared by its views
  setFiles(next: readonly FileBucket[]): void;
  nextId(): number; // a comment id no other comment of the card has: views come and go, the list stays
  paste(text: string): PasteResult; // into this tab's terminal
  status(text: string): void; // the pane header's status line
  shownStatus(): string; // what the status line shows now
}

// Comments on one file. The list keeps every file opened in this card, closed tabs too.
export interface FileBucket {
  path: string;
  label: string;
  comments: readonly Comment[];
}

export interface Notes {
  comments: Accessor<readonly Comment[]>; // the open file, what the editor and preview draw
  files: Accessor<readonly FileBucket[]>; // every file of this card
  pieces: HTMLElement[]; // the floating parts, for the pane view
  attach(editor: Editor): void;
  detach(): void; // the editor is gone (preview, another file)
  openedFile(): void; // the pane opened a file; show that file's comments
  armJump(id: number): void; // after the next file opens, select this comment
  willJump(): boolean;
  jumped(): boolean; // the editor just revealed the armed comment
  pick(sel: RestedSelection | null, rect?: Rect | null): void;
  mapped(doc: Text, changes: ChangeSet, comments: readonly Comment[]): void;
  hover(hit: CommentHover | null): void;
  scrolled(): void;
  send(): void;
  clear(): void;
  dispose(): void;
}

interface Spot {
  top: number;
  left: number;
}

const GAP = 6;
const NO_COMMENTS: readonly Comment[] = [];
const HIDE_MS = 250;

// A key's hint inside a button, in the button's own colors.
function KbdHint(props: { keys: string }): JSX.Element {
  return <Kbd class="h-auto min-w-0 bg-transparent px-0 text-xs text-current opacity-72">{props.keys}</Kbd>;
}

function SmallButton(props: { icon: Icon; label: string; onClick: () => void }): JSX.Element {
  return (
    <Button
      variant="ghost"
      size="icon-xs"
      class="first-of-type:ml-auto"
      title={props.label}
      aria-label={props.label}
      onClick={props.onClick}
    >
      {props.icon()}
    </Button>
  );
}

export function createNotes(host: NotesHost): Notes {
  const [comments, setComments] = syncSignal<readonly Comment[]>([]);
  const files = host.files;
  const setFiles = host.setFiles;
  const [hovered, setHovered] = syncSignal<Comment | null>(null);
  const [quoteLead, setQuoteLead] = syncSignal('');
  const [quoteRest, setQuoteRest] = syncSignal('');
  let editor: Editor | null = null;
  let lostText = '';
  let picked: RestedSelection | null = null;
  let pickedLost = false;
  let editing: Comment | null = null;
  let hoverRect: Rect | null = null;
  let menuAt: Spot | null = null;
  let anchor: Rect | null = null; // where the preview selection sits; the editor measures its own
  let filePath = '';
  let fileLabel = '';
  let jumpId: number | null = null;
  let didJump = false;
  let hideTimer = 0;

  // Hosts the Solid roots fill; they are the floating pieces in the pane view,
  // each a popover surface like the file tree's row menu.
  const surface =
    'row-menu absolute z-4 flex flex-col gap-1.5 rounded-lg border border-border bg-popover p-1 text-[.8125rem] text-popover-foreground shadow-[0_4px_16px_rgb(0_0_0/.25)]';
  const menu = document.createElement('div');
  menu.className = `${surface} comment-menu w-max min-w-0`;
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Selection');
  menu.hidden = true;

  const box = document.createElement('div');
  box.className = `${surface} comment-box w-88`;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Comment');
  box.hidden = true;

  const card = document.createElement('div');
  card.className = `${surface} comment-hover w-64`;
  card.hidden = true;

  const note = (
    <textarea
      class="box-border w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      rows={3}
      placeholder="What should change?"
      aria-label="Comment"
    />
  ) as HTMLTextAreaElement;

  function place(el: HTMLElement, rect: Rect, above: boolean, at?: Spot): Spot {
    el.hidden = false;
    const view = el.offsetParent;
    if (!(view instanceof HTMLElement)) return { top: 0, left: 0 };
    const v = view.getBoundingClientRect();
    const head = view.querySelector<HTMLElement>('.pane-head')?.offsetHeight ?? 0;
    let top: number;
    let left: number;
    if (at) {
      ({ top, left } = at);
    } else {
      top = rect.top - v.top - el.offsetHeight - GAP;
      if (!above || top < head + GAP) top = rect.bottom - v.top + GAP;
      left = rect.left - v.left;
    }
    top = Math.max(head + GAP, Math.min(top, v.height - el.offsetHeight - 8));
    left = Math.max(8, Math.min(left, v.width - el.offsetWidth - 8));
    el.style.top = `${top}px`;
    el.style.left = `${left}px`;
    return { top, left };
  }

  function hideCard(): void {
    clearTimeout(hideTimer);
    card.hidden = true;
    setHovered(null);
  }
  function hideCardSoon(): void {
    clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hideCard, HIDE_MS);
  }
  function hideAll(): void {
    menu.hidden = true;
    box.hidden = true;
    editing = null;
    hideCard();
  }

  function push(): void {
    editor?.setComments(comments());
  }

  // The open file's comments are `comments`; `files` keeps the rest of the project.
  function commit(): void {
    if (!filePath) return;
    const next = comments();
    const i = files().findIndex((f) => f.path === filePath);
    if (!next.length) {
      if (i >= 0) setFiles(files().filter((f) => f.path !== filePath));
      return;
    }
    const bucket = { path: filePath, label: fileLabel, comments: next };
    setFiles(i < 0 ? [...files(), bucket] : files().map((f, n) => (n === i ? bucket : f)));
  }

  function openBox(c: Comment | null): void {
    const target = c ?? picked;
    if (!target) return;
    const at = c ? hoverRect : (editor?.rangeRect(target.from, target.to) ?? anchor);
    if (!at) return;
    editing = c;
    const parts = quoteParts(target.quote);
    setQuoteLead(parts.lead);
    setQuoteRest(parts.rest);
    note.value = c?.note ?? '';
    menu.hidden = true;
    hideCard();
    // After the box is shown and its quote lines lay out, so place() measures them.
    queueMicrotask(() => {
      if (c || !menuAt) place(box, at, false);
      else place(box, at, false, menuAt);
      note.focus({ preventScroll: true });
    });
  }

  function save(): void {
    const text = note.value.trim();
    if (!text) return;
    if (editing) {
      const id = editing.id;
      setComments(comments().map((c) => (c.id === id ? { ...c, note: text } : c)));
    } else if (picked) {
      const id = host.nextId();
      setComments([...comments(), { id, ...picked, note: text, lost: pickedLost }]);
      picked = null;
      pickedLost = false;
    } else {
      return;
    }
    commit();
    push();
    hideAll();
    reportLost();
  }

  // This comment goes to the terminal now. A queued one is taken off the list
  // so it is not sent again; a new one is not queued.
  function sendDirect(): void {
    const text = note.value.trim();
    const target = editing ?? picked;
    if (!text || !target) return;
    const result = host.paste(
      commentMessage(fileLabel || host.file().label, [
        {
          id: editing?.id ?? 0,
          from: target.from,
          to: target.to,
          quote: target.quote,
          fromLine: target.fromLine,
          toLine: target.toLine,
          note: text,
          lost: editing ? editing.lost : pickedLost,
        },
      ]),
    );
    if (result !== 'pasted') {
      pasteFailed(result);
      return;
    }
    if (editing) {
      setComments(comments().filter((c) => c.id !== editing?.id));
      commit();
      push();
      reportLost();
    }
    picked = null;
    pickedLost = false;
    hideAll();
  }

  function pasteFailed(result: PasteResult): void {
    host.status(
      result === 'closed'
        ? "Not sent: this tab's terminal is closed"
        : "Not sent: the terminal isn't at a prompt that takes a paste safely",
    );
  }

  function reportLost(): void {
    const n = comments().filter((c) => c.lost).length;
    if (n === 0) {
      if (lostText && host.shownStatus() === lostText) host.status('');
      lostText = '';
      return;
    }
    lostText = n === 1 ? '1 comment no longer matches the file' : `${n} comments no longer match the file`;
    host.status(lostText);
  }

  function remove(id: number): void {
    setComments(comments().filter((c) => c.id !== id));
    commit();
    push();
    hideCard();
    reportLost();
  }

  box.addEventListener('keydown', (e) => {
    const mod = (isMac ? e.metaKey : e.ctrlKey) && !e.altKey && !e.shiftKey;
    const key = e.key.toLowerCase();
    if (mod && (key === 'e' || key === 's')) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      hideAll();
    } else if (e.key === 'Enter' && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) save();
      else sendDirect();
    }
  });
  card.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  card.addEventListener('mouseleave', hideCardSoon);

  const outside = (e: MouseEvent) => {
    const t = e.target;
    if (t instanceof Node && (menu.contains(t) || box.contains(t) || card.contains(t))) return;
    menu.hidden = true;
  };
  document.addEventListener('mousedown', outside);

  // Another view of the card sent or cleared the list, or changed this file's
  // comments: this view shows what the list holds.
  function followList(next: readonly Comment[]): void {
    const now = comments();
    if (next === now || (!next.length && !now.length)) return;
    setComments(next);
    push();
    reportLost();
  }

  const stop = createRoot((dispose) => {
    createEffect(
      () => host.files().find((f) => f.path === filePath)?.comments ?? NO_COMMENTS,
      (next) => untrack(() => followList(next)),
    );
    render(
      () => (
        <Button
          variant="ghost"
          role="menuitem"
          class="h-auto justify-start gap-1.5 rounded-md px-2 py-1.5 font-normal hover:bg-accent focus-visible:bg-accent [&_svg]:size-4 [&_svg]:text-muted-foreground hover:[&_svg]:text-inherit focus-visible:[&_svg]:text-inherit"
          onClick={() => openBox(null)}
        >
          {icons.messageSquarePlus()}
          <span>Comment</span>
        </Button>
      ),
      menu,
    );
    render(
      () => (
        <>
          <div class="comment-quote flex max-h-30 flex-col gap-0.5 overflow-auto rounded-md bg-foreground/8 px-2 py-1.5 text-foreground">
            <p class="comment-quote-lead leading-[1.35] font-semibold">{quoteLead()}</p>
            <p
              class="comment-quote-rest leading-[1.4] font-normal whitespace-pre-wrap text-muted-foreground"
              hidden={quoteRest() === ''}
            >
              {quoteRest()}
            </p>
          </div>
          {note}
          <footer class="flex w-full items-center justify-between gap-1">
            <Button variant="secondary" size="sm" onClick={() => hideAll()}>
              Cancel
            </Button>
            <div class="comment-box-actions flex items-center gap-1.5">
              <Button variant="outline" size="sm" class="gap-1.5" onClick={() => save()}>
                Queue
                <KbdHint keys={isMac ? '⇧↩' : 'Shift+Enter'} />
              </Button>
              <Button size="sm" class="gap-1.5" onClick={() => sendDirect()}>
                Send directly
                <KbdHint keys={isMac ? '↩' : 'Enter'} />
              </Button>
            </div>
          </footer>
        </>
      ),
      box,
    );
    render(
      () => (
        <>
          <p class="comment-note">{hovered()?.note ?? ''}</p>
          <footer class="flex items-center gap-1">
            <code class="comment-lines text-xs text-muted-foreground">{hovered() ? shortLines(hovered()!) : ''}</code>
            <SmallButton
              icon={icons.edit}
              label="Edit comment"
              onClick={() => {
                const c = hovered();
                if (c) openBox(c);
              }}
            />
            <SmallButton
              icon={icons.close}
              label="Delete comment"
              onClick={() => {
                const c = hovered();
                if (c) remove(c.id);
              }}
            />
          </footer>
        </>
      ),
      card,
    );
    return dispose;
  });

  return {
    comments,
    files,
    pieces: [menu, box, card],
    attach(ed) {
      editor = ed;
      ed.setComments(comments());
      didJump = false;
      if (jumpId == null) return;
      const c = comments().find((x) => x.id === jumpId);
      jumpId = null;
      if (!c) return;
      if (c.lost) ed.goTo(c.fromLine);
      else ed.reveal(c.from, c.to);
      ed.view.focus();
      didJump = true;
    },
    openedFile() {
      const file = host.file();
      filePath = file.path;
      fileLabel = file.label;
      const shown = files().find((f) => f.path === filePath)?.comments ?? [];
      setComments(shown);
      if (jumpId != null && !shown.some((c) => c.id === jumpId)) jumpId = null;

      const i = files().findIndex((f) => f.path === filePath);
      if (i >= 0 && files()[i].label !== fileLabel) {
        setFiles(files().map((f, n) => (n === i ? { ...f, label: fileLabel } : f)));
      }
      push();
      reportLost();
    },
    armJump(id) {
      jumpId = id;
    },
    willJump: () => jumpId != null,
    jumped: () => didJump,
    detach() {
      editor = null;
      menu.hidden = true;
      hideCard();
    },
    pick(sel, rect) {
      if (!box.hidden) return;
      const at = rect ?? (sel && editor ? editor.rangeRect(sel.from, sel.to) : null);
      if (!sel?.quote.trim() || !at) {
        menu.hidden = true;
        return;
      }
      picked = sel;
      pickedLost = false;
      anchor = rect ?? null;
      hideCard();
      menuAt = place(menu, at, true);
    },
    mapped(doc, changes, list) {
      setComments(list);
      commit();
      menu.hidden = true;
      if (picked && !pickedLost) {
        const [next] = mapComments(doc, changes, [{ id: 0, ...picked, note: '', lost: false }]);
        if (next.lost) pickedLost = true;
        else {
          picked = {
            from: next.from,
            to: next.to,
            quote: next.quote,
            fromLine: next.fromLine,
            toLine: next.toLine,
          };
        }
      }
      reportLost();
    },
    hover(hit) {
      if (!box.hidden) return;
      if (!hit) {
        hideCardSoon();
        return;
      }
      const c = comments().find((x) => x.id === hit.id);
      if (!c) return;
      clearTimeout(hideTimer);
      setHovered(c);
      hoverRect = hit.rect;
      // After the card's note text lays out, so place() measures it.
      queueMicrotask(() => place(card, hit.rect, false));
    },
    scrolled() {
      menu.hidden = true;
      hideCard();
    },
    send() {
      const noted = files().filter((f) => f.comments.length);
      if (!noted.length) return;
      const result = host.paste(projectMessage(noted.map((f) => ({ path: f.label, comments: f.comments }))));
      if (result === 'pasted') {
        setFiles([]);
        setComments([]);
        push();
        hideAll();
        picked = null;
        host.status('');
        lostText = '';
      } else {
        host.status(
          result === 'closed'
            ? "Not sent: this tab's terminal is closed"
            : "Not sent: the terminal isn't at a prompt that takes a paste safely",
        );
      }
    },
    clear() {
      setFiles([]);
      setComments([]);
      jumpId = null;
      picked = null;
      pickedLost = false;
      push();
      hideAll();
      reportLost();
    },
    dispose() {
      stop();
      document.removeEventListener('mousedown', outside);
      clearTimeout(hideTimer);
    },
  };
}
