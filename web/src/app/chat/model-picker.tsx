// The model picker's frame, shared by the chat's Model button and New card's
// agent button: a popover with a searchable list (the kit's Command: it opens
// on its search field, arrows and Enter pick, Esc closes at once), an
// optional rail beside the list, an optional column after it, and a bottom
// bar. What fills them is the caller's: the chat passes the agent's models,
// vendors and reasoning; New card its providers, their models and TUI | GUI.

import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '../kit/command.tsx';
import { listen } from '../kit/listen.ts';
import { Popover, PopoverContent, PopoverTrigger } from '../kit/popover.tsx';
import { icons } from '../ui/icons.tsx';

/** One row of the list. */
export type PickerChoice = { id: string; name: string; description?: string };

export type ModelPickerProps = {
  open: boolean;
  onOpenChange: (next: boolean) => void;
  /** The button that opens it, given the trigger's props to spread. */
  trigger: (props: Record<string, unknown>) => JSX.Element;
  /** The popover's accessible name. */
  label: string;
  /** Under 800px the popover spans the screen and the column goes under the list. */
  narrow: boolean;
  /** On a touch phone it opens on itself, so no on-screen keyboard covers the list. */
  phone: boolean;
  /** The list, its search and the pick; none draws the bar alone. */
  list?: {
    choices: PickerChoice[];
    current: string | null | undefined;
    query: string;
    onQueryChange: (q: string) => void;
    onPick: (id: string) => void;
    mark?: (choice: PickerChoice) => JSX.Element;
    /** Each row's trailing note (e.g. "agent's choice"). */
    note?: (choice: PickerChoice) => JSX.Element | undefined;
    disabled?: boolean;
    title?: string;
    placeholder: string;
    /** Under the rows, e.g. why the list is short. */
    footer?: JSX.Element;
    /** The list's width beside the rail (the chat's is `w-64`). */
    width?: string;
  };
  /** Beside the list, before it on screen and after it in the tab order. */
  rail?: JSX.Element;
  /** After the list (the chat's Reasoning). */
  side?: JSX.Element;
  /** The bottom bar's contents. */
  bar: JSX.Element;
};

export function ModelPicker(props: ModelPickerProps): JSX.Element {
  return (
    <Popover open={props.open} onOpenChange={(next: boolean) => props.onOpenChange(next)}>
      <PopoverTrigger render={(trigger) => props.trigger(trigger)} />
      <PopoverContent
        aria-label={props.label}
        side="top"
        align="start"
        initialFocus={props.phone ? 'content' : props.list ? 'input' : 'auto'}
        class={`max-w-[calc(100vw-1rem)] gap-0 p-0 ${props.narrow ? 'w-[calc(100vw-1rem)]' : 'w-auto'}`}
      >
        <Show when={props.list}>
          {(list) => (
            <div class={`flex min-h-0 ${props.narrow ? 'flex-col' : ''}`}>
              {/* The rail comes after the list in the DOM (the tab order) and before it on screen. */}
              <div class="flex min-w-0 flex-row-reverse">
                <Command
                  class={`min-w-0 shrink ${props.narrow ? 'flex-1' : (list().width ?? 'w-64')}`}
                  filter={false}
                  query={list().query}
                  onQueryChange={(next: string) => list().onQueryChange(next)}
                  defaultValue={list().current ?? undefined}
                  onAction={(id: string) => list().onPick(id)}
                  // Esc closes the dialog at once, rather than first clearing the search.
                  ref={listen(
                    'keydown',
                    (e) => {
                      if (e.key !== 'Escape' || e.isComposing) return;
                      e.preventDefault();
                      e.stopPropagation();
                      props.onOpenChange(false);
                    },
                    { capture: true },
                  )}
                >
                  <CommandInput
                    aria-label={list().placeholder}
                    placeholder={list().placeholder}
                    autocomplete="off"
                    spellcheck="false"
                  />
                  <CommandEmpty class="py-4">No matches</CommandEmpty>
                  <CommandList class="max-h-64 p-1">
                    <For each={list().choices}>
                      {(opt) => (
                        <CommandItem
                          value={opt.id}
                          label={opt.name}
                          disabled={list().disabled}
                          title={list().title}
                          aria-current={opt.id === list().current ? 'true' : undefined}
                        >
                          {list().mark?.(opt)}
                          <span class="flex min-w-0 flex-1 flex-col">
                            <span class="truncate">{opt.name}</span>
                            <Show when={opt.description}>
                              <span class="truncate text-xs text-muted-foreground">{opt.description}</span>
                            </Show>
                          </span>
                          <Show when={list().note?.(opt)}>
                            {(note) => <span class="shrink-0 text-xs text-muted-foreground">{note()}</span>}
                          </Show>
                          <Show when={opt.id === list().current}>{icons.check()}</Show>
                        </CommandItem>
                      )}
                    </For>
                  </CommandList>
                  <Show when={list().footer}>
                    <div class="px-3 pb-2 text-xs text-muted-foreground">{list().footer}</div>
                  </Show>
                </Command>
                {props.rail}
              </div>
              {props.side}
            </div>
          )}
        </Show>
        <div class={`flex flex-wrap items-center gap-x-4 gap-y-2 p-2 ${props.list ? 'border-t' : ''}`}>{props.bar}</div>
      </PopoverContent>
    </Popover>
  );
}
