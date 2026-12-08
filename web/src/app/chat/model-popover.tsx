// The composer's one control for the agent's settings. Its button says what
// the agent runs ("Opus 5.5 High"); clicking it opens a dialog with the model
// list: the kit's Command in a popover, which opens on its search field, which
// narrows the models by name or id; arrows and Enter pick, Esc closes. When the
// models span two or more vendors, a rail beside the list narrows them to one
// vendor too. Only what the agent advertises is drawn. During a turn the dialog still opens: what
// needs the agent is disabled with the reason, and Allow all, which is the
// daemon's own flag, is not.
// Beside the list, the agent's reasoning levels for that model are a radio
// group; picking one changes the button's label and keeps the dialog open.
// Under both, a bottom bar holds what an agent advertises for speed (Standard |
// Fast, a radio group), Ultracode (a switch) and its modes: a Permissions button
// that opens a nested popover of the modes and the Allow all switch. An agent
// with no mode has that switch in the bar itself; one that advertises nothing
// has a dialog of the bar alone, so Allow all is reachable for every agent.
// An older daemon with no `…/chat/config` gets its model and mode lists from the
// routes it has.

import type { JSX } from '@solidjs/web';
import { createEffect, For, onCleanup, Show } from 'solid-js';
import { ApiError } from '../daemon/client.ts';
import { Button } from '../kit/button.tsx';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '../kit/command.tsx';
import { InputGroupButton } from '../kit/input-group.tsx';
import { listen } from '../kit/listen.ts';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '../kit/popover.tsx';
import { SegmentedControl, SegmentedControlItem } from '../kit/segmented-control.tsx';
import { Switch } from '../kit/switch.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { narrow, phone } from '../ui/dom.ts';
import { icons, providerIcon } from '../ui/icons.tsx';
import {
  type ChatConfigOption,
  type ChatSelectChoice,
  ensureChat,
  fetchApprovals,
  fetchConfig,
  fetchModels,
  fetchModes,
  legacyOptions,
  postApprovals,
  postConfig,
  postMode,
  postModel,
} from './client.ts';
import { configRoles, providers, triggerLabel } from './config-roles.ts';
import { modeIcon } from './mode-icon.ts';
import { type ModelBrand, modelBrand } from './model-brand.ts';
import { searchChoices } from './model-search.ts';

type Props = {
  sessionId: string;
  busy: boolean;
  /** How many turns have ended. A turn that opens and ends in one flush never shows in `busy`. */
  ended: number;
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

  // A finished turn can change what the agent reports (it may have switched its own mode).
  createEffect(
    () => ({ busy: props.busy, ended: props.ended, id: props.sessionId }),
    ({ id }) => void load(id),
  );

  // What the user last asked for, shown as checked until the agent answers, so
  // arrow keys pressed faster than the agent replies keep the checked radio
  // under the focused one. A pick made while a write is open waits its turn:
  // only the last one is sent.
  const [target, setTarget] = syncSignal<{ id: string; value: string } | null>(null);
  let queued: { id: string; value: string } | null = null;

  const choose = async (option: ChatConfigOption, value: string) => {
    if (props.busy || value === option.current) return;
    if (pending()) {
      queued = { id: option.id, value };
      setTarget(queued);
      return;
    }
    setPending(true);
    setTarget({ id: option.id, value });
    try {
      if (legacy && option.role === 'mode') {
        // The old mode route answers with the mode list alone: swap it in.
        const next = await postMode(props.sessionId, value);
        setOptions((all) => [...all.filter((o) => o.role !== 'mode'), ...legacyOptions(null, next)]);
      } else if (legacy) {
        // The old route answers with that one list: swap it in.
        const next = await postModel(props.sessionId, value);
        setOptions((all) => [...legacyOptions(next, null), ...all.filter((o) => o.role !== 'model')]);
      } else {
        setOptions(await postConfig(props.sessionId, option.id, value));
      }
      props.onError(null);
    } catch (e) {
      queued = null;
      props.onError(e instanceof ApiError ? e.message : `Could not change the ${option.name.toLowerCase()}.`);
    } finally {
      setPending(false);
      const next = queued;
      queued = null;
      setTarget(null);
      const again = next && options().find((o) => o.id === next.id);
      if (next && again) void choose(again, next.value);
    }
  };

  return { options, pending, target, choose };
}

/** Allow all: the card's flag that answers permission requests as allow. It is the daemon's, not the agent's, so a turn does not lock it. */
function allowAll(props: Props) {
  const [auto, setAuto] = syncSignal(false);
  const [pending, setPending] = syncSignal(false);

  // A read answers late: one sent before a write must not overwrite what the write left.
  let latest = 0;
  const load = (id: string) => {
    const mine = ++latest;
    void fetchApprovals(id)
      .then((next) => {
        if (mine === latest && id === props.sessionId) setAuto(next.auto);
      })
      .catch(() => {
        /* no chat yet: Ask is the safe default */
      });
  };

  const set = async (on: boolean) => {
    if (pending() || on === auto()) return;
    setPending(true);
    latest += 1;
    try {
      const next = await postApprovals(props.sessionId, on);
      latest += 1;
      setAuto(next.auto);
      props.onError(null);
    } catch (e) {
      props.onError(e instanceof ApiError ? e.message : 'Could not change the Allow all setting.');
    } finally {
      setPending(false);
    }
  };

  return { auto, pending, load, set };
}

const WAIT = 'Wait for the current turn to finish';

/** A mode's icon, named in `data-icon`; no current mode wears the neutral one. */
function modeMark(choice: ChatSelectChoice | null): SVGSVGElement {
  const name = choice ? modeIcon(choice.id, choice.name) : 'neutral';
  const svg = (name === 'neutral' ? icons.circleDashed : icons[name])();
  svg.dataset.icon = name;
  return svg;
}

/** Whether a media query matches, kept current while the component lives. */
function matches(query: MediaQueryList): () => boolean {
  const [on, setOn] = syncSignal(query.matches);
  const sync = () => setOn(query.matches);
  query.addEventListener('change', sync);
  onCleanup(() => query.removeEventListener('change', sync));
  return on;
}

/** The composer's settings button, and the dialog behind it. */
export function ModelPopover(props: Props): JSX.Element {
  // Under 800px the dialog spans the screen and Reasoning sits under the list as a row.
  const isNarrow = matches(narrow);
  // On a touch phone the dialog opens on itself, so no on-screen keyboard covers the models.
  const isPhone = matches(phone);
  const agent = agentOptions(props);
  const approvals = allowAll(props);
  const [open, setOpen] = syncSignal(false);
  const [permissionsOpen, setPermissionsOpen] = syncSignal(false);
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
  // The agent's own settings wait for an open turn; Allow all does not.
  const wait = () => (props.busy ? WAIT : undefined);

  // Allow all resets when the agent restarts: ask the daemon again as a turn starts or ends.
  createEffect(
    () => ({ id: props.sessionId, busy: props.busy }),
    ({ id }) => approvals.load(id),
  );

  // Only read where `roles().model` is known to be there: inside its `Show`.
  const model = () => roles().model as ChatConfigOption;
  const rail = () => (roles().model ? providers(model().options) : []);
  // The models the rail shows; every one if its entry is gone (the agent sent another list).
  const active = () => rail().find((p) => p.id === vendor()) ?? rail()[0];
  const shown = () => active()?.choices ?? model().options;
  const current = () => {
    const m = roles().model;
    return m?.options.find((o) => o.id === m.current) ?? null;
  };

  /** The switch for Allow all, in the Permissions popover or, with no mode, in the bar. */
  const allowAllSwitch = () => (
    <label
      class="flex cursor-pointer items-center justify-between gap-3 text-xs"
      title={
        approvals.auto()
          ? 'Permission requests are approved automatically'
          : 'Permission requests wait for you in the chat'
      }
    >
      <span>Allow all permission requests</span>
      <Switch
        size="sm"
        aria-label="Allow all permission requests"
        disabled={approvals.pending()}
        checked={approvals.auto()}
        onCheckedChange={(on: boolean) => void approvals.set(on)}
      />
    </label>
  );

  /** The Permissions button, and the popover of the modes and Allow all behind it. */
  const permissions = (mode: () => ChatConfigOption) => {
    const currentMode = () => mode().options.find((o) => o.id === mode().current) ?? null;
    const shown = () => (agent.target()?.id === mode().id ? agent.target()?.value : mode().current);
    const caption = () => mode().options.find((o) => o.id === shown())?.description;
    const captionId = () => `permissions-caption-${props.sessionId}`;
    return (
      <Popover open={permissionsOpen()} onOpenChange={(next: boolean) => setPermissionsOpen(next)}>
        <PopoverTrigger
          render={(trigger) => (
            <InputGroupButton
              {...trigger}
              size="sm"
              variant="ghost"
              class="ml-auto rounded-md"
              aria-label="Permissions"
            >
              {modeMark(currentMode())}
              <span class="truncate">{currentMode()?.name ?? mode().current}</span>
            </InputGroupButton>
          )}
        />
        <PopoverContent aria-label="Permissions" side="top" align="end" class="w-80 gap-3">
          <PopoverTitle class="text-sm">Permissions</PopoverTitle>
          <SegmentedControl
            aria-label="Mode"
            aria-describedby={caption() ? captionId() : undefined}
            orientation="vertical"
            title={wait()}
            disabled={props.busy}
            value={shown()}
            onValueChange={(value: string | null) => {
              if (value) void agent.choose(mode(), value);
            }}
          >
            <For each={mode().options} keyed={(choice) => choice.id}>
              {(choice) => (
                <SegmentedControlItem value={choice().id} class="justify-start gap-1.5 text-left">
                  {modeMark(choice())}
                  <span class="truncate">{choice().name}</span>
                </SegmentedControlItem>
              )}
            </For>
          </SegmentedControl>
          <Show when={caption()}>
            <p id={captionId()} class="text-xs text-muted-foreground">
              {caption()}
            </p>
          </Show>
          {allowAllSwitch()}
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <Popover
      open={open()}
      onOpenChange={(next: boolean) => {
        if (next) {
          setQuery('');
          setVendor('all');
        } else setPermissionsOpen(false);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={(trigger) => (
          <InputGroupButton
            {...trigger}
            size="sm"
            variant="ghost"
            class="rounded-md"
            aria-label={roles().model ? 'Model' : 'Permissions'}
            title={roles().model ? 'Model' : 'Permissions'}
            data-auto={approvals.auto() ? 'true' : undefined}
          >
            {roles().model ? mark(current()) : agentMark()()}
            <span class="truncate">{triggerLabel(roles()) ?? 'Permissions'}</span>
            <Show when={approvals.auto()}>
              {(() => {
                // Allow all shows in the toolbar without opening anything.
                const svg = icons.shieldOff();
                svg.dataset.icon = 'shieldOff';
                return svg;
              })()}
            </Show>
            {icons.chevronDown()}
          </InputGroupButton>
        )}
      />
      <PopoverContent
        aria-label={roles().model ? 'Model' : 'Settings'}
        side="top"
        align="start"
        initialFocus={isPhone() ? 'content' : roles().model ? 'input' : 'auto'}
        class={`max-w-[calc(100vw-1rem)] gap-0 p-0 ${isNarrow() ? 'w-[calc(100vw-1rem)]' : 'w-auto'}`}
      >
        <Show when={roles().model}>
          <div class={`flex min-h-0 ${isNarrow() ? 'flex-col' : ''}`}>
            {/* The rail comes after the list in the DOM (the tab order) and before it on screen. */}
            <div class="flex min-w-0 flex-row-reverse">
              <Command
                class={`min-w-0 shrink ${isNarrow() ? 'flex-1' : 'w-64'}`}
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
                        disabled={props.busy}
                        title={wait()}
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
                <fieldset
                  aria-label="Vendor"
                  class="m-0 flex w-11 min-w-0 shrink-0 flex-col items-center gap-1 border-0 p-1.5 pt-2.5"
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
                </fieldset>
              </Show>
            </div>
            <Show when={roles().effort}>
              {(effort) => (
                <div class={`flex shrink-0 flex-col gap-2 p-2 ${isNarrow() ? 'border-t' : 'w-40 border-l'}`}>
                  <h3 class="flex items-baseline justify-between gap-2 px-1 text-xs">
                    <span class="font-medium">Reasoning</span>
                    <span class="truncate text-muted-foreground">{current()?.name ?? model().current}</span>
                  </h3>
                  <SegmentedControl
                    aria-label="Reasoning"
                    orientation={isNarrow() ? 'horizontal' : 'vertical'}
                    title={wait()}
                    disabled={props.busy}
                    value={agent.target()?.id === effort().id ? agent.target()?.value : effort().current}
                    onValueChange={(value: string | null) => {
                      if (value) void agent.choose(effort(), value);
                    }}
                  >
                    <For each={effort().options} keyed={(level) => level.id}>
                      {(level) => (
                        <SegmentedControlItem
                          value={level().id}
                          class={isNarrow() ? 'min-w-0 flex-1' : 'justify-start text-left'}
                        >
                          <span class="truncate">{level().name}</span>
                        </SegmentedControlItem>
                      )}
                    </For>
                  </SegmentedControl>
                </div>
              )}
            </Show>
          </div>
        </Show>
        <div class={`flex flex-wrap items-center gap-x-4 gap-y-2 p-2 ${roles().model ? 'border-t' : ''}`}>
          <Show when={roles().speed}>
            {(speed) => (
              <SegmentedControl
                aria-label="Speed"
                title={wait() ?? speed().description}
                disabled={props.busy}
                value={agent.target()?.id === speed().id ? agent.target()?.value : speed().current}
                onValueChange={(value: string | null) => {
                  if (value) void agent.choose(speed(), value);
                }}
              >
                <SegmentedControlItem value="off" class="px-4">
                  Standard
                </SegmentedControlItem>
                <SegmentedControlItem value="on" class="px-4">
                  Fast
                </SegmentedControlItem>
              </SegmentedControl>
            )}
          </Show>
          <Show when={roles().ultracode}>
            {(ultracode) => (
              <label
                class="inline-flex cursor-pointer items-center gap-2 text-xs"
                title={wait() ?? ultracode().description}
              >
                <Switch
                  size="sm"
                  aria-label={ultracode().name}
                  title={wait() ?? ultracode().description}
                  disabled={props.busy}
                  checked={
                    (agent.target()?.id === ultracode().id ? agent.target()?.value : ultracode().current) === 'on'
                  }
                  onCheckedChange={(on: boolean) => void agent.choose(ultracode(), on ? 'on' : 'off')}
                />
                <span>{ultracode().name}</span>
              </label>
            )}
          </Show>
          <Show when={roles().mode} fallback={allowAllSwitch()}>
            {(mode) => permissions(mode)}
          </Show>
        </div>
      </PopoverContent>
    </Popover>
  );
}
