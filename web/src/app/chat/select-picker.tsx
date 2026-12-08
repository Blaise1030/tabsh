// The Prompt Input's picker for the agent's session modes (how it asks
// permission), as a Select with each mode's icon. It is hidden while the agent
// advertises none, and disabled while a turn runs. The model has its own
// control, the model popover.

import type { JSX } from '@solidjs/web';
import { createEffect, For, Show } from 'solid-js';
import { ApiError } from '../daemon/client.ts';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../kit/select.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { icons } from '../ui/icons.tsx';
import { type ChatSelect, type ChatSelectChoice, ensureChat, fetchModes, postMode } from './client.ts';
import { modeIcon } from './mode-icon.ts';

type PickerProps = {
  sessionId: string;
  busy: boolean;
  /** The card is on screen. A hidden panel never wakes its agent. */
  active: boolean;
  onError: (message: string | null) => void;
};

/** The agent's mode list, loaded once the agent is live, and a way to pick from it. */
function chatSelect(props: PickerProps) {
  const [select, setSelect] = syncSignal<ChatSelect | null>(null);
  const [pending, setPending] = syncSignal(false);

  const load = async (id: string): Promise<boolean> => {
    try {
      const next = await fetchModes(id);
      if (!next.options.length) return false;
      setSelect(next);
      return true;
    } catch {
      return false;
    }
  };

  // The list only exists after the ACP agent is live. Wake it (no prompt),
  // then poll until the list appears. The model popover does the same; start answers
  // 204 once one is up. Only the card on screen does: every UI card keeps a hidden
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
      const next = await postMode(props.sessionId, id);
      setSelect(next.options.length ? next : null);
      props.onError(null);
    } catch (e) {
      props.onError(e instanceof ApiError ? e.message : 'Could not change the mode.');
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

/** A mode's icon, named in `data-icon`; no current mode wears the neutral one. */
function modeMark(choice: ChatSelectChoice | null): SVGSVGElement {
  const name = choice ? modeIcon(choice.id, choice.name) : 'neutral';
  const svg = (name === 'neutral' ? icons.circleDashed : icons[name])();
  svg.dataset.icon = name;
  return svg;
}

/** The agent's session modes, as a Select, each wearing its icon. */
export function ModeSelect(props: PickerProps): JSX.Element {
  const modes = chatSelect(props);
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
