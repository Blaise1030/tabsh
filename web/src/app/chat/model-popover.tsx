// The composer's one control for the agent's settings. Its button says what
// the agent runs ("Opus 5.5 High"); clicking it opens a dialog with the model
// list: the kit's Command in a popover, which opens on its search field, which
// narrows the models by name or id; arrows and Enter pick, Esc closes. When the
// models span two or more vendors, a rail beside the list narrows them to one
// vendor too. Only what
// the agent advertises is drawn, and the button is disabled while a turn runs.
// An older daemon with no `…/chat/config` gets its model and mode lists from the
// routes it has.

import type { JSX } from '@solidjs/web';
import { createEffect, For, Show } from 'solid-js';
import { ApiError } from '../daemon/client.ts';
import { Button } from '../kit/button.tsx';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '../kit/command.tsx';
import { InputGroupButton } from '../kit/input-group.tsx';
import { listen } from '../kit/listen.ts';
import { Popover, PopoverContent, PopoverTrigger } from '../kit/popover.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { icons, providerIcon } from '../ui/icons.tsx';
import {
  type ChatConfigOption,
  type ChatSelectChoice,
  ensureChat,
  fetchConfig,
  fetchModels,
  fetchModes,
  legacyOptions,
  postConfig,
  postModel,
} from './client.ts';
import { configRoles, providers, triggerLabel } from './config-roles.ts';
import { type ModelBrand, modelBrand } from './model-brand.ts';
import { searchChoices } from './model-search.ts';

type Props = {
  sessionId: string;
  busy: boolean;
  /** The card is on screen. A hidden panel never wakes its agent. */
  active: boolean;
  agentCommand?: string | null;
  onError: (message: string | null) => void;
};

/** The agent's options for the card, once it is live, and the way to change one. */
function agentOptions(props: Props) {
  const [options, setOptions] = syncSignal<ChatConfigOption[]>([]);
  const [pending, setPending] = syncSignal(false);
  // The daemon answered 404 to `…/chat/config`: it is older than this app.
  let legacy = false;

  const load = async (id: string): Promise<boolean> => {
    try {
      let next: ChatConfigOption[];
      try {
        next = await fetchConfig(id);
        legacy = false;
      } catch (e) {
        if (!(e instanceof ApiError) || e.status !== 404) throw e;
        legacy = true;
        const [models, modes] = await Promise.all([
          fetchModels(id).catch(() => null),
          fetchModes(id).catch(() => null),
        ]);
        next = legacyOptions(models, modes);
      }
      if (!next.length) return false;
      setOptions(next);
      return true;
    } catch {
      return false;
    }
  };

  // The options only exist once the ACP agent is live. Wake it (no prompt),
  // then poll until they appear; start answers 204 once one is up. Only the
  // card on screen does: every UI card keeps a hidden panel, and waking them
  // all on load spawns an agent per card.
  createEffect(
    () => ({ id: props.sessionId, active: props.active }),
    ({ id, active }) => {
      if (!active || options().length) return;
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

  // A finished turn can change what the agent reports.
  createEffect(
    () => ({ busy: props.busy, id: props.sessionId }),
    ({ id }) => void load(id),
  );

  const choose = async (option: ChatConfigOption, value: string) => {
    if (props.busy || pending() || value === option.current) return;
    setPending(true);
    try {
      if (legacy) {
        // The old route answers with that one list: swap it in.
        const next = await postModel(props.sessionId, value);
        setOptions((all) => [...legacyOptions(next, null), ...all.filter((o) => o.role !== 'model')]);
      } else {
        setOptions(await postConfig(props.sessionId, option.id, value));
      }
      props.onError(null);
    } catch (e) {
      props.onError(e instanceof ApiError ? e.message : `Could not change the ${option.name.toLowerCase()}.`);
    } finally {
      setPending(false);
    }
  };

  return { options, pending, choose };
}

/** The composer's settings button, and the dialog behind it. */
export function ModelPopover(props: Props): JSX.Element {
  const agent = agentOptions(props);
  const [open, setOpen] = syncSignal(false);
  const [query, setQuery] = syncSignal('');
  // The rail's selected entry; "All" whenever the dialog opens.
  const [vendor, setVendor] = syncSignal('all');
  const roles = () => configRoles(agent.options());
  const agentMark = () => providerIcon(props.agentCommand?.trim() || 'agent');
  // A vendor's mark; the card agent's when there is none.
  const brandMark = (brand: ModelBrand | null) => {
    switch (brand) {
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
  const mark = (choice: ChatSelectChoice | null) => brandMark(choice && modelBrand(choice.id, choice.name));
  const pick = (id: string) => {
    const model = roles().model;
    setOpen(false);
    if (model) void agent.choose(model, id);
  };
  return (
    <Show when={triggerLabel(roles())}>
      {(label) => (
        // An agent with no model list has nothing to open yet: it shows its mode.
        <Show
          when={roles().model}
          fallback={
            <InputGroupButton size="sm" variant="ghost" aria-label="Permissions" title="Permissions" disabled>
              {agentMark()()}
              <span class="truncate">{label()}</span>
            </InputGroupButton>
          }
        >
          {(model) => {
            const current = () => model().options.find((o) => o.id === model().current) ?? null;
            const rail = () => providers(model().options);
            // The models the rail shows; every one if its entry is gone (the agent sent another list).
            const active = () => rail().find((p) => p.id === vendor()) ?? rail()[0];
            const shown = () => active()?.choices ?? model().options;
            return (
              <Popover
                open={open()}
                onOpenChange={(next: boolean) => {
                  if (next) {
                    setQuery('');
                    setVendor('all');
                  }
                  setOpen(next);
                }}
              >
                <PopoverTrigger
                  disabled={props.busy || agent.pending()}
                  render={(trigger) => (
                    <InputGroupButton
                      {...trigger}
                      size="sm"
                      variant="ghost"
                      class="rounded-md"
                      aria-label="Model"
                      title={props.busy ? 'Wait for the current turn to finish' : 'Model'}
                    >
                      {mark(current())}
                      <span class="truncate">{label()}</span>
                      {icons.chevronDown()}
                    </InputGroupButton>
                  )}
                />
                <PopoverContent
                  aria-label="Model"
                  side="top"
                  align="start"
                  initialFocus="input"
                  class={rail().length ? 'w-72 gap-0 p-0' : 'w-64 gap-0 p-0'}
                >
                  {/* The rail comes after the list in the DOM (the tab order) and before it on screen. */}
                  <div class="flex flex-row-reverse">
                    <Command
                      class="min-w-0 flex-1"
                      filter={false}
                      query={query()}
                      onQueryChange={(next: string) => setQuery(next)}
                      defaultValue={model().current}
                      onAction={(id: string) => pick(id)}
                      // Esc closes the dialog at once, rather than first clearing the search.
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
                        <For each={searchChoices(shown(), query())}>
                          {(opt) => (
                            <CommandItem
                              value={opt.id}
                              label={opt.name}
                              aria-current={opt.id === model().current ? 'true' : undefined}
                            >
                              {mark(opt)}
                              <span class="flex min-w-0 flex-1 flex-col">
                                <span class="truncate">{opt.name}</span>
                                <Show when={opt.description}>
                                  <span class="truncate text-xs text-muted-foreground">{opt.description}</span>
                                </Show>
                              </span>
                              <Show when={opt.id === model().current}>{icons.check()}</Show>
                            </CommandItem>
                          )}
                        </For>
                      </CommandList>
                    </Command>
                    <Show when={rail().length}>
                      <div
                        role="group"
                        aria-label="Vendor"
                        class="flex w-11 shrink-0 flex-col items-center gap-1 p-1.5 pt-2.5"
                      >
                        <For each={rail()}>
                          {(entry) => (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={entry.label}
                              title={entry.label}
                              aria-pressed={entry.id === active()?.id ? 'true' : 'false'}
                              class="aria-pressed:bg-foreground/10 aria-pressed:text-foreground"
                              // A mouse click leaves focus in the search field, so the keys still move and pick.
                              onMouseDown={(e: MouseEvent) => e.preventDefault()}
                              onClick={() => {
                                setVendor(entry.id);
                              }}
                            >
                              <Show when={entry.id !== 'all'} fallback={<span class="text-xs">All</span>}>
                                {brandMark(entry.brand)}
                              </Show>
                            </Button>
                          )}
                        </For>
                      </div>
                    </Show>
                  </div>
                </PopoverContent>
              </Popover>
            );
          }}
        </Show>
      )}
    </Show>
  );
}
