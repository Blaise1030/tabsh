// The Prompt Input's pickers for a UI card: the Model Selector (a search over
// the agent's models, each wearing its vendor's mark) and the agent's session
// modes (how it asks permission) as a Select, each with its icon. Each is
// hidden while the agent advertises none, and disabled while a turn runs.

import type { JSX } from '@solidjs/web';
import { createEffect, For, Show } from 'solid-js';
import { ApiError } from '../daemon/client.ts';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '../kit/command.tsx';
import { InputGroupButton } from '../kit/input-group.tsx';
import { listen } from '../kit/listen.ts';
import { Popover, PopoverContent, PopoverTrigger } from '../kit/popover.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../kit/select.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { icons, providerIcon } from '../ui/icons.tsx';
import {
  type ChatSelect,
  type ChatSelectChoice,
  ensureChat,
  fetchModels,
  fetchModes,
  postMode,
  postModel,
} from './client.ts';
import { modeIcon } from './mode-icon.ts';
import { modelBrand } from './model-brand.ts';
import { searchChoices } from './model-search.ts';

export type SelectKind = 'model' | 'mode';

type PickerProps = {
  sessionId: string;
  busy: boolean;
  /** The card is on screen. A hidden panel never wakes its agent. */
  active: boolean;
  onError: (message: string | null) => void;
};

/** The agent's list for one kind, loaded once the agent is live, and a way to pick from it. */
function chatSelect(kind: SelectKind, props: PickerProps) {
  const [select, setSelect] = syncSignal<ChatSelect | null>(null);
  const [pending, setPending] = syncSignal(false);

  const load = async (id: string): Promise<boolean> => {
    try {
      const next = kind === 'model' ? await fetchModels(id) : await fetchModes(id);
      if (!next.options.length) return false;
      setSelect(next);
      return true;
    } catch {
      return false;
    }
  };

  // The list only exists after the ACP agent is live. Wake it (no prompt),
  // then poll until the list appears. Both pickers do this; start answers 204
  // once one is up. Only the card on screen does: every UI card keeps a hidden
  // panel, and waking them all on load spawns an agent per card.
  createEffect(
    () => ({ id: props.sessionId, active: props.active }),
    ({ id, active }) => {
      if (!active || select()) return;
      let tries = 0;
      let done = false;
      let cancelled = false;
      const tick = () => {
        if (done || cancelled) return;
        void load(id).then((ok) => {
          if (ok) done = true;
        });
      };
      void ensureChat(id)
        .catch(() => {
          /* backlog / conflict — still poll in case it is already live */
        })
        .finally(() => {
          if (!cancelled) tick();
        });
      const iv = window.setInterval(() => {
        tries += 1;
        if (done || cancelled || tries > 40) {
          window.clearInterval(iv);
          return;
        }
        tick();
      }, 500);
      return () => {
        cancelled = true;
        done = true;
        window.clearInterval(iv);
      };
    },
  );

  // A finished turn can change the agent's current choice.
  createEffect(
    () => ({ busy: props.busy, id: props.sessionId }),
    ({ id }) => void load(id),
  );

  const choose = async (id: string) => {
    if (props.busy || pending() || id === select()?.current) return;
    setPending(true);
    try {
      const next = kind === 'model' ? await postModel(props.sessionId, id) : await postMode(props.sessionId, id);
      setSelect(next.options.length ? next : null);
      props.onError(null);
    } catch (e) {
      props.onError(e instanceof ApiError ? e.message : `Could not change the ${kind}.`);
    } finally {
      setPending(false);
    }
  };

  const current = () => {
    const m = select();
    return m?.options.find((o) => o.id === m.current) ?? null;
  };

  return { select, pending, choose, current };
}

/**
 * The Model Selector: the kit's Command in a popover. It opens on its search,
 * which narrows the models by name or id; arrows and Enter pick, Esc closes.
 */
export function ModelSelector(props: PickerProps & { agentCommand?: string | null }): JSX.Element {
  const models = chatSelect('model', props);
  const [open, setOpen] = syncSignal(false);
  const [query, setQuery] = syncSignal('');
  const agentMark = () => providerIcon(props.agentCommand?.trim() || 'agent');
  const mark = (choice: ChatSelectChoice | null) => {
    switch (choice && modelBrand(choice.id, choice.name)) {
      case 'claude':
        return icons.claude();
      case 'openai':
        return icons.openai();
      case 'gemini':
        return icons.gemini();
      case 'cursor':
        return icons.cursor();
      default:
        return agentMark()();
    }
  };
  const pick = (id: string) => {
    setOpen(false);
    void models.choose(id);
  };
  return (
    <Show when={models.select()}>
      {(m) => (
        <Popover
          open={open()}
          onOpenChange={(next: boolean) => {
            if (next) setQuery('');
            setOpen(next);
          }}
        >
          <PopoverTrigger
            disabled={props.busy || models.pending()}
            render={(trigger) => (
              <InputGroupButton
                {...trigger}
                size="sm"
                variant="ghost"
                class="rounded-md"
                aria-label="Model"
                title={props.busy ? 'Wait for the current turn to finish' : 'Model'}
              >
                {mark(models.current())}
                <span class="truncate">{models.current()?.name ?? m().current ?? 'Model'}</span>
                {icons.chevronDown()}
              </InputGroupButton>
            )}
          />
          <PopoverContent aria-label="Model" side="top" align="start" initialFocus="input" class="w-64 gap-0 p-0">
            <Command
              filter={false}
              query={query()}
              onQueryChange={(next: string) => setQuery(next)}
              defaultValue={m().current}
              onAction={(id: string) => pick(id)}
              // Esc closes the picker at once, rather than first clearing the search.
              ref={listen(
                'keydown',
                (e) => {
                  if (e.key !== 'Escape' || e.isComposing) return;
                  e.preventDefault();
                  e.stopPropagation();
                  setOpen(false);
                },
                { capture: true },
              )}
            >
              <CommandInput
                aria-label="Search models"
                placeholder="Search models"
                autocomplete="off"
                spellcheck="false"
              />
              <CommandEmpty class="py-4">No matches</CommandEmpty>
              <CommandList class="max-h-64 p-1">
                <For each={searchChoices(m().options, query())}>
                  {(opt) => (
                    <CommandItem
                      value={opt.id}
                      label={opt.name}
                      aria-current={opt.id === m().current ? 'true' : undefined}
                    >
                      {mark(opt)}
                      <span class="flex min-w-0 flex-1 flex-col">
                        <span class="truncate">{opt.name}</span>
                        <Show when={opt.description}>
                          <span class="truncate text-xs text-muted-foreground">{opt.description}</span>
                        </Show>
                      </span>
                      <Show when={opt.id === m().current}>{icons.check()}</Show>
                    </CommandItem>
                  )}
                </For>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      )}
    </Show>
  );
}

/** A mode's icon, named in `data-icon`; no current mode wears the neutral one. */
function modeMark(choice: ChatSelectChoice | null): SVGSVGElement {
  const name = choice ? modeIcon(choice.id, choice.name) : 'neutral';
  const svg = (name === 'neutral' ? icons.circleDashed : icons[name])();
  svg.dataset.icon = name;
  return svg;
}

/** The agent's session modes, as a Select, each wearing its icon. */
export function ModeSelect(props: PickerProps): JSX.Element {
  const modes = chatSelect('mode', props);
  return (
    <Show when={modes.select()}>
      {(m) => (
        <Select
          value={m().current}
          items={m().options.map((o) => ({ value: o.id, label: o.name }))}
          disabled={props.busy || modes.pending()}
          onValueChange={(id: unknown) => {
            if (typeof id === 'string') void modes.choose(id);
          }}
        >
          <SelectTrigger
            size="sm"
            aria-label="Agent mode"
            title={props.busy ? 'Wait for the current turn to finish' : 'Agent mode'}
            class="rounded-md border-transparent bg-transparent shadow-none hover:bg-muted data-[size=sm]:rounded-md dark:bg-transparent"
          >
            {modeMark(modes.current())}
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start" class="w-auto min-w-36">
            <For each={m().options}>
              {(opt) => (
                <SelectItem value={opt.id} icon={modeMark(opt)}>
                  {opt.name}
                </SelectItem>
              )}
            </For>
          </SelectContent>
        </Select>
      )}
    </Show>
  );
}
