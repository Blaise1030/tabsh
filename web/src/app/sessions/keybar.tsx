// The touch key bar under the terminal: a paperclip to attach files, Paste,
// the keys a phone keyboard lacks (Esc, Ctrl, Tab, arrows), Space and Enter
// in reach, and symbols it hides a page away. Shown on touch screens
// only (CSS). Its buttons never take focus, so the keyboard stays up.
import type { JSX } from '@solidjs/web';
import { uploadFile } from '../daemon/client.ts';
import { Button } from '../kit/button.tsx';
import { Dialog, DialogContent, DialogTitle } from '../kit/dialog.tsx';
import { listen } from '../kit/listen.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { Textarea } from '../kit/textarea.tsx';
import { shellQuote } from '../ui/drop-paths.ts';
import { icons } from '../ui/icons.tsx';
import type { ExtraKey } from './extra-keys.ts';
import { focusedTerm, isChatCard, type Session } from './store.ts';
import { ctrlHeld, setCtrlHeld, typeKey } from './terminal.tsx';

const KEYS: [ExtraKey, string, string][] = [
  ['esc', 'Esc', 'Escape'],
  ['ctrl-c', '^C', 'Control C'],
  ['tab', 'Tab', 'Tab'],
  ['shift-tab', '⇧Tab', 'Shift Tab'],
  ['space', 'Space', 'Space'],
  ['enter', '⏎', 'Enter'],
  ['up', '↑', 'Up'],
  ['down', '↓', 'Down'],
  ['left', '←', 'Left'],
  ['right', '→', 'Right'],
  ['|', '|', 'Pipe'],
  ['~', '~', 'Tilde'],
  ['/', '/', 'Slash'],
  ['-', '-', 'Dash'],
];

// A key: a thumb-sized target; a held modifier is filled.
const KEY =
  'h-11 min-w-11 flex-none touch-manipulation rounded-md bg-muted px-2.5 text-sm font-medium text-foreground select-none hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background [&_svg]:mx-auto [&_svg]:size-4';

// On each button's own pointerdown, natively, so focus never moves.
const keep = (e: Event) => e.preventDefault();

// The bar, and its paste sheet (outside it: the bar is display: none off
// touch screens, and a hidden ancestor would hide the open sheet too).
// One sits under the agent and one under the panel, and only the one under the
// terminal with the keyboard shows (`under`).
export function KeyBar(props: { under: 'agent' | 'panel' }): JSX.Element {
  const [esc, ...rest] = KEYS;
  const ctrl = ctrlHeld;
  const [pasteButton, sheet] = Paste();
  let bar!: HTMLDivElement;
  // The chat composer takes this row on a UI card. A side terminal keeps the keys.
  // The keys type into the terminal with the keyboard, the agent's or the panel's.
  const pty = () => {
    const s = focusedTerm();
    return s !== null && !isChatCard(s) && (s.parent !== null) === (props.under === 'panel');
  };
  const view = (
    <>
      <div
        ref={bar}
        // Touch screens only; an edge fades while keys are scrolled past it.
        class="keybar no-scrollbar fade-x hidden flex-none gap-1.5 overflow-x-auto px-2 pt-1.5 pb-[calc(.375rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] pointer-coarse:flex [&.fade-left]:[--fade-l:2.5rem] [&.fade-right]:[--fade-r:2.5rem]"
        role="toolbar"
        aria-label="Terminal keys"
        hidden={!pty()}
      >
        <Attach />
        {pasteButton}
        {key(...esc)}
        <Button
          variant="secondary"
          class={KEY}
          aria-label="Control"
          aria-pressed={ctrl() ? 'true' : 'false'}
          ref={listen('pointerdown', keep)}
          onClick={() => {
            setCtrlHeld(!ctrlHeld());
          }}
        >
          Ctrl
        </Button>
        {rest.map((k) => key(...k))}
      </div>
      {sheet}
    </>
  );
  // An edge fades while keys are scrolled past it, as the tab strip's does.
  const fades = () => {
    const end = bar.scrollWidth - bar.clientWidth;
    bar.classList.toggle('fade-left', bar.scrollLeft > 1);
    bar.classList.toggle('fade-right', bar.scrollLeft < end - 1);
  };
  bar.addEventListener('scroll', fades, { passive: true });
  new ResizeObserver(fades).observe(bar);
  return view;
}

function key(id: ExtraKey, label: string, name: string): JSX.Element {
  return (
    <Button
      variant="secondary"
      class={KEY}
      aria-label={name}
      ref={listen('pointerdown', keep)}
      onClick={() => {
        typeKey(id);
      }}
    >
      {label}
    </Button>
  );
}

// Picked files are uploaded and their saved copies' paths typed at the
// prompt, as a dropped file's are (ui/drop.ts).
function Attach(): JSX.Element {
  let picker!: HTMLInputElement;
  return (
    <>
      <Button
        variant="secondary"
        class={KEY}
        aria-label="Attach files"
        ref={listen('pointerdown', keep)}
        onClick={() => picker.click()}
      >
        {icons.paperclip()}
      </Button>
      <input
        ref={picker}
        type="file"
        multiple
        hidden
        onChange={async () => {
          const files = [...(picker.files ?? [])];
          picker.value = '';
          const target = focusedTerm();
          if (!target || !files.length) return;
          try {
            const paths = await Promise.all(files.map(uploadFile));
            if (target.closed) return;
            target.term.paste(`${paths.map(shellQuote).join(' ')} `);
            target.term.focus();
          } catch (err) {
            console.error(err);
          }
        }}
      />
    </>
  );
}

// Paste reads the clipboard where the page may (HTTPS, localhost). Over plain
// HTTP there is no clipboard API, and the terminal's long press selects
// rather than offering the system's Paste, so a sheet (the kit's Dialog on
// the screen's bottom edge, above the keyboard) opens with a real text box:
// the phone's own Paste works there and goes straight to the terminal. A
// keyboard's clipboard chip types instead of pasting, so Send takes that.
function Paste(): [JSX.Element, JSX.Element] {
  let target: Session | null = null;
  let box!: HTMLTextAreaElement;
  const [open, setOpen] = syncSignal(false);
  const close = () => setOpen(false);
  // Once it has closed and the page is live again, the terminal takes focus.
  const closed = () => {
    box.value = '';
    target?.term.focus();
    target = null;
  };
  const deliver = (text: string) => {
    if (text && target && !target.closed) target.term.paste(text);
    close();
  };
  const dialog = (
    <Dialog
      open={open()}
      onOpenChange={(next) => setOpen(next)}
      onOpenChangeComplete={(next) => {
        if (!next) closed();
      }}
    >
      <DialogContent
        showCloseButton={false}
        initialFocus={() => box}
        finalFocus="none"
        class="top-auto bottom-(--keyboard,0px) left-0 w-full max-w-none translate-x-0 translate-y-0 gap-2 rounded-b-none p-3 pb-[calc(.75rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] sm:max-w-none"
      >
        <DialogTitle class="sr-only">Paste</DialogTitle>
        <Textarea
          ref={box}
          aria-label="Paste text"
          placeholder="Long-press here and Paste"
          rows={4}
          spellcheck="false"
          autocapitalize="off"
          autocorrect="off"
          class="resize-none bg-background font-mono text-base"
          onPaste={(e) => {
            const text = e.clipboardData?.getData('text/plain') ?? '';
            if (!text) return;
            e.preventDefault();
            deliver(text);
          }}
        />
        <div class="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button onClick={() => deliver(box.value)}>Send</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
  const ask = async () => {
    const s = focusedTerm();
    if (!s) return;
    if (navigator.clipboard?.readText) {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          s.term.paste(text);
          s.term.focus();
          return;
        }
      } catch {
        // Refused: the sheet still works.
      }
    }
    target = s;
    setOpen(true);
  };
  const pasteButton = (
    <Button
      variant="secondary"
      class={KEY}
      aria-label="Paste"
      ref={listen('pointerdown', keep)}
      onClick={() => void ask()}
    >
      {icons.clipboardPaste()}
    </Button>
  );
  return [pasteButton, dialog];
}
