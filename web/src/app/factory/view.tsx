// The Factory view: one lane for each open feature, a rail on the left of what
// needs you first, and when the loop last polled. It shows the factory's cards
// only (the page is in factory mode while it is open) and writes nothing.
import type { JSX } from '@solidjs/web';
import { createMemo, For, Show } from 'solid-js';
import { shown as boardShown } from '../board/view.tsx';
import { cn } from '../kit/utils.ts';
import { go } from '../nav/router.ts';
import { mode, sessionList } from '../sessions/store.ts';
import { buildLanes, type CardRef, type Lane, pollState, railOrder, waitingCount } from './model.ts';
import { envelope } from './state.ts';

const lanes = createMemo((): Lane[] => {
  const snapshot = envelope()?.snapshot;
  if (!snapshot) return [];
  const cards: CardRef[] = sessionList().flatMap((s) => {
    const issue = s.card().factoryIssue;
    return issue === null ? [] : [{ id: s.id, name: s.name(), status: s.card().status, issue }];
  });
  return buildLanes(snapshot, cards);
});

/** What the toggle beside the board counts: the gates and cards waiting on you. */
export const factoryWaiting = createMemo(() => {
  const snapshot = envelope()?.snapshot;
  return snapshot ? waitingCount(buildLanes(snapshot, [])) : 0;
});

const poll = createMemo(() => {
  const env = envelope();
  return pollState(env?.snapshot ?? null, env?.now ?? 0);
});

const WAITING: Record<string, string> = {
  you: 'Waits on you',
  'a card': 'Waits on a card',
  'a slice': 'Waits on a slice',
  blocked: 'Blocked',
};

const NODE =
  'rounded-md border border-border px-2 py-1 text-xs data-[state=done]:text-muted-foreground data-[state=current]:border-foreground data-[state=current]:font-medium';

function Rail(): JSX.Element {
  const ordered = createMemo(() => railOrder(lanes()));
  return (
    <nav
      id="factory-rail"
      aria-label="Needs you first"
      class="w-64 shrink-0 overflow-y-auto border-r border-border p-3"
    >
      <h2 class="mb-2 text-xs font-medium text-muted-foreground">Needs you first</h2>
      <Show when={ordered().length} fallback={<p class="text-xs text-muted-foreground">Nothing here.</p>}>
        <ul class="flex flex-col gap-1">
          <For each={ordered()}>
            {(lane) => (
              <li>
                <button
                  type="button"
                  class="factory-rail-row w-full rounded-md px-2 py-1 text-left text-sm hover:bg-muted"
                  data-issue={lane.issue}
                  data-waiting={lane.waitingOn}
                  onClick={() => document.getElementById(`factory-lane-${lane.issue}`)?.scrollIntoView()}
                >
                  <span class="block truncate">
                    #{lane.issue} {lane.title}
                  </span>
                  <span class="block text-xs text-muted-foreground">{WAITING[lane.waitingOn] ?? lane.waitingOn}</span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </nav>
  );
}

function LaneView(props: { lane: Lane }): JSX.Element {
  const lane = () => props.lane;
  return (
    <article
      id={`factory-lane-${lane().issue}`}
      class="factory-lane rounded-lg border border-border p-3"
      data-issue={lane().issue}
      data-stage={lane().stage}
      data-waiting={lane().waitingOn}
    >
      <header class="mb-2 flex items-baseline justify-between gap-3">
        <h3 class="truncate text-sm font-medium">
          #{lane().issue} {lane().title}
        </h3>
        <span class="factory-waiting text-xs text-muted-foreground">
          {WAITING[lane().waitingOn] ?? lane().waitingOn}
        </span>
      </header>
      <ol class="mb-2 flex flex-wrap gap-2" aria-label="Stages">
        <For each={lane().nodes}>
          {(n) => (
            <li class={cn(NODE, 'factory-node')} data-state={n.state} data-gate={n.gate ? '' : undefined}>
              {n.label}
            </li>
          )}
        </For>
      </ol>
      <Show when={lane().cards.length}>
        <ul class="flex flex-wrap gap-2" aria-label="Cards">
          <For each={lane().cards}>
            {(c) => (
              <li>
                <button
                  type="button"
                  class="factory-card rounded-md bg-muted px-2 py-1 text-xs hover:bg-secondary"
                  data-status={c.status}
                  onClick={() => go({ tab: c.id, drawer: true })}
                >
                  {c.name}
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </article>
  );
}

function PolledLine(): JSX.Element {
  return (
    <p id="factory-polled" class="text-xs text-muted-foreground" data-state={poll().kind}>
      {(() => {
        const p = poll();
        if (p.kind === 'none') return 'No factory has run yet.';
        const when = new Date(p.polledAt).toLocaleTimeString();
        return p.kind === 'stale' ? `last polled ${when} (stale: the factory may have stopped)` : `last polled ${when}`;
      })()}
    </p>
  );
}

export function FactoryView(): JSX.Element {
  return (
    <section
      id="factory"
      aria-label="Factory"
      hidden={mode() !== 'factory' || !boardShown()}
      class="flex min-h-0 min-w-0 flex-1 flex-col drawer-full:hidden drawer-expanded:hidden split:col-start-1 split:row-start-2"
    >
      <header class="flex items-baseline gap-3 border-b border-border px-4 py-2">
        <h1 class="text-sm font-medium">Factory</h1>
        <PolledLine />
      </header>
      <div class="flex min-h-0 flex-1">
        <Rail />
        <div id="factory-lanes" class="flex min-w-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <Show
            when={lanes().length}
            fallback={<p class="text-sm text-muted-foreground">No feature issues are open.</p>}
          >
            <For each={lanes()}>{(lane) => <LaneView lane={lane} />}</For>
          </Show>
        </div>
      </div>
    </section>
  );
}
