// The tags panel: a field searching the tags in use, or making a new one, over
// those it finds, checked when picked; toggling keeps it open. New card's Tags
// chip shows it for the card being made (`TagsPanel`); a card's menu has the
// same rows as a kit submenu (`TagsSubmenu`).
// The panel's handlers are native: its chip's popover would otherwise see
// clicks and keys first.
// biome-ignore-all lint/a11y/useFocusableInteractive: TagsPanel's rows (New card's popover): the panel keeps focus and marks the active row
import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import { menuStep } from '../explorer/listing.ts';
import {
  ContextMenuCheckboxItem,
  ContextMenuItem,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from '../kit/context-menu.tsx';
import { inputClass } from '../kit/input.tsx';
import { listen } from '../kit/listen.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { exactTag, pickLeftover, pickTyped, searchTags, tagColor, toggleTag } from '../sessions/labels.ts';
import type { Session } from '../sessions/store.ts';
import { CreateTagRow, SEARCH_TAGS, setTags, usedTags } from '../sessions/tags.tsx';
import { icons } from '../ui/icons.tsx';

export interface TagsPanel {
  panel: HTMLElement;
  field: HTMLInputElement; // searching the tags, or making a new one
  // The picked tags with what's left in the field, when its form is sent.
  withTyped(picked: string[]): string[];
  open(focus: boolean): void;
  close(): void;
}

// The panel for the tags `get` reads and `set` writes; `back` hears Escape
// (and ←, with `left`), for its opener to close it and take focus back.
export function TagsPanel(
  get: () => string[],
  set: (tags: string[]) => void,
  back: () => void,
  left = false,
): TagsPanel {
  const [shown, setShown] = syncSignal(false);
  // The tags offered: those in use when it opened, and any made since.
  const [offered, setOffered] = syncSignal<string[]>([]);
  const has = (tag: string) => get().includes(tag);
  // What's typed in the field: the list shows the tags holding it.
  const [typed, setTyped] = syncSignal('');

  const items = (): HTMLElement[] => [...panel.querySelectorAll<HTMLElement>('input, .tags-create')];
  // Ticks the tag typed, making it when it's new.
  const pick = () => {
    if (!field.value.trim()) return;
    const next = pickTyped(get(), offered(), field.value);
    set(next);
    setOffered([...new Set([...offered(), ...next])].sort());
    field.value = '';
    setTyped('');
    field.focus();
  };
  const field = (
    <input
      class={inputClass}
      placeholder={SEARCH_TAGS}
      maxlength={24}
      autocomplete="off"
      spellcheck="false"
      aria-label="Search or create tag"
      ref={[
        listen('input', () => setTyped(field.value)),
        listen('keydown', (e) => {
          if (e.key !== 'Enter' || e.isComposing) return;
          e.preventDefault();
          pick();
        }),
      ]}
    />
  ) as HTMLInputElement;
  const panel = (
    <div
      class="tags-submenu fixed z-51 flex min-w-48 max-w-64 flex-col gap-1 rounded-lg border border-border bg-popover p-1 text-sm text-popover-foreground shadow-[0_4px_12px_rgb(0_0_0/.08)]"
      role="menu"
      aria-label="Tags"
      hidden={!shown()}
      // Arrows, Home and End move; Escape or ← goes back to the menu.
      ref={listen('keydown', (e) => {
        e.stopPropagation(); // the chip's popover would take these keys
        const all = items();
        const at = all.indexOf(document.activeElement as HTMLElement);
        if (e.key === 'Escape' || (left && e.key === 'ArrowLeft' && document.activeElement !== field)) {
          e.preventDefault();
          back();
          return;
        }
        if (document.activeElement === field && e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        const to = menuStep(at, all.length, e.key);
        if (to === null) return;
        e.preventDefault();
        all[to]?.focus();
      })}
    >
      {field}
      <div class="flex max-h-56 flex-col overflow-y-auto">
        <Show when={!offered().length && !typed().trim()}>
          <div class="tags-submenu-empty px-2 py-1.5 text-muted-foreground">No tags yet</div>
        </Show>
        <For each={searchTags(offered(), typed())}>
          {(tag) => {
            const dot = `background:${tagColor(tag)}`;
            let box!: HTMLInputElement;
            return (
              <label
                class="menu-check flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent [&>i]:size-2 [&>i]:shrink-0 [&>i]:rounded-full [&>span]:min-w-0 [&>span]:flex-1 [&>span]:truncate"
                // WebKit focuses the dialog when the label, not its box, is
                // pressed: a focusout the chip's popover takes for leaving it.
                // Keep that press from moving focus; its click still ticks the
                // box (and focuses it).
                ref={listen('mousedown', (e) => e.preventDefault())}
              >
                <input
                  ref={box}
                  type="checkbox"
                  class="m-0 size-4 shrink-0 accent-primary"
                  tabindex="-1"
                  checked={has(tag)}
                  onChange={() => set(toggleTag(get(), tag, box.checked))}
                />
                <i style={dot} />
                <span>{tag}</span>
              </label>
            );
          }}
        </For>
        <Show when={typed().trim() && !exactTag(offered(), typed())}>
          <CreateTagRow typed={typed()} make={pick} />
        </Show>
      </div>
    </div>
  ) as HTMLElement;

  function open(focus: boolean) {
    if (!shown()) {
      setOffered([...new Set([...usedTags(), ...get()])].sort());
      field.value = '';
      setTyped('');
    }
    setShown(true);
    // Once it's laid out; not when focus is already in it (its popover's
    // own first focus): keys pressed since would be undone.
    if (focus)
      requestAnimationFrame(() => {
        if (!panel.contains(document.activeElement)) items()[0]?.focus();
      });
  }
  function close() {
    setShown(false);
  }
  const withTyped = (picked: string[]) => pickLeftover(picked, offered(), field.value);
  return { panel, field, withTyped, open, close };
}

// A card menu's Tags submenu (move-menu.tsx), as the kit's: a field searching
// the tags in use, or making a new one (Enter, or its Create row), over a
// checkbox row per tag it finds; ticking keeps it open. The field keeps its
// own keys from the menu's typeahead; ↓ goes on to the rows.
export function TagsSubmenu(props: { session: Session }): JSX.Element {
  const s = props.session;
  // The tags offered: those in use when it opened, and any made since.
  const [offered, setOffered] = syncSignal<string[]>([]);
  const [typed, setTyped] = syncSignal('');
  let field!: HTMLInputElement;
  let content!: HTMLElement;
  // Opened from the keyboard: the menu's own first focus (the first tag row,
  // or nothing with no tags yet) goes to the field instead, so it can type.
  let fromKeys = false;
  const toField = () => {
    fromKeys = false;
    field.focus({ preventScroll: true });
  };
  const rows = () => [...content.querySelectorAll<HTMLElement>('[role^="menuitem"]')];
  const pick = () => {
    if (!field.value.trim()) return;
    const next = pickTyped(s.tags(), offered(), field.value);
    setTags(s, next);
    setOffered([...new Set([...offered(), ...next])].sort());
    field.value = '';
    setTyped('');
    field.focus();
  };
  return (
    <ContextMenuSub
      onOpenChange={(open) => {
        if (!open) {
          fromKeys = false;
          return;
        }
        setOffered([...new Set([...usedTags(), ...s.tags()])].sort());
        setTyped('');
        // With no rows, the menu focuses nothing in it: once it's shown.
        if (fromKeys) requestAnimationFrame(() => fromKeys && toField());
      }}
    >
      <ContextMenuSubTrigger
        class="gap-2"
        ref={listen('keydown', (e) => {
          fromKeys = ['ArrowRight', 'Enter', ' '].includes(e.key);
        })}
      >
        {icons.tag()}
        <span>Tags</span>
      </ContextMenuSubTrigger>
      <ContextMenuSubContent
        aria-label="Tags"
        class="w-56"
        ref={[
          (el: HTMLElement) => (content = el),
          listen('focusin', (e) => {
            if (fromKeys && e.target !== field) toField();
          }),
          // ↑ from the first row goes back up to the field.
          listen(
            'keydown',
            (e) => {
              if (e.key !== 'ArrowUp' || document.activeElement !== rows()[0]) return;
              e.preventDefault();
              e.stopPropagation();
              field.focus();
            },
            { capture: true },
          ),
        ]}
      >
        <input
          ref={[
            (el) => (field = el as HTMLInputElement),
            listen('input', () => setTyped(field.value)),
            listen('keydown', (e) => {
              if (e.key === 'Enter' && !e.isComposing) {
                e.preventDefault();
                e.stopPropagation();
                pick();
                return;
              }
              // Other keys type, rather than the menu's type-to-select taking
              // them. Escape, Tab, ↑ and ↓ still move through the menu, and ←
              // from the start of the text goes back to it.
              const atStart = field.selectionStart === 0 && field.selectionEnd === 0;
              const menuKey = ['Escape', 'Tab', 'ArrowDown', 'ArrowUp'].includes(e.key);
              if (!menuKey && !(e.key === 'ArrowLeft' && atStart)) e.stopPropagation();
            }),
          ]}
          class="mb-1 h-8 w-full rounded-md border border-input bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring"
          placeholder={SEARCH_TAGS}
          maxlength={24}
          autocomplete="off"
          spellcheck="false"
          aria-label="Search or create tag"
        />
        <div class="max-h-56 overflow-y-auto">
          <Show when={!offered().length && !typed().trim()}>
            <div class="px-1.5 py-1 text-muted-foreground">No tags yet</div>
          </Show>
          <For each={searchTags(offered(), typed())}>
            {(tag) => (
              <ContextMenuCheckboxItem
                class="gap-2"
                checked={s.tags().includes(tag)}
                onCheckedChange={(on) => setTags(s, toggleTag(s.tags(), tag, on))}
              >
                <i class="size-2 shrink-0 rounded-full" style={`background:${tagColor(tag)}`} />
                <span class="min-w-0 flex-1 truncate">{tag}</span>
              </ContextMenuCheckboxItem>
            )}
          </For>
          <Show when={typed().trim() && !exactTag(offered(), typed())}>
            <ContextMenuItem class="gap-2" closeOnSelect={false} onSelect={pick}>
              {icons.plus()}
              <span class="min-w-0 truncate">Create “{typed().trim()}”</span>
            </ContextMenuItem>
          </Show>
        </div>
      </ContextMenuSubContent>
    </ContextMenuSub>
  );
}
