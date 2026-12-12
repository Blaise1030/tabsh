// The Factory view: one lane for each open feature, a rail on the left of what
// needs you first, and when the loop last polled. It shows the factory's cards
// only (the page is in factory mode while it is open) and writes nothing.
import type { JSX } from '@solidjs/web';
import { createMemo, For, onCleanup, Show } from 'solid-js';
import { since } from '../board/model.ts';
import { shown as boardShown, now, PR_MARK, ProjectBadge, STATUS_TEXT, StatusGlyph } from '../board/view.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { go } from '../nav/router.ts';
import { mode, sessionList } from '../sessions/store.ts';
import { icons } from '../ui/icons.tsx';
import { buildLanes, factoryCards, type Lane, nextPoll, pollState, railOrder, waitingCount } from './model.ts';
import { envelope, receivedAt } from './state.ts';

const lanes = createMemo((): Lane[] => {
  const snapshot = envelope()?.snapshot;
  if (!snapshot) return [];
  const cards = factoryCards(
    sessionList().map((s) => ({
      id: s.id,
      name: s.name(),
      status: s.card().status,
      statusAt: s.card().statusAt,
      factoryStage: s.card().factoryStage,
      factoryIssue: s.card().factoryIssue,
    })),
  );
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

const HOVER = 'hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]';
const FOCUS =
  'outline-none focus-visible:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] focus-visible:inset-ring-1 focus-visible:inset-ring-ring';
// A stage of a feature, as a small card of its own: glyph, name, where it stands. The tone
// behind it is the board's; the current one takes the board's current-card ring.
const NODE =
  'factory-node flex min-w-24 flex-col rounded-md bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] px-2 py-1 text-[.8125rem] data-[state=current]:bg-[color-mix(in_srgb,var(--foreground)_6%,var(--background))] data-[state=current]:inset-ring-1 data-[state=current]:inset-ring-ring data-[state=todo]:text-muted-foreground';
const NODE_STATE = { done: 'Done', current: 'Current', todo: 'To come' } as const;
const NODE_GLYPH = { done: 'completed', todo: 'backlog' } as const;

const HOVER_NODE = 'cursor-pointer hover:bg-[color-mix(in_srgb,var(--foreground)_8%,transparent)]';
const open = (id: string) => go({ tab: id, drawer: true });

// A stage card's face. With a card behind it, it is a button that opens that card.
function NodeBody(props: {
  node: Lane['nodes'][number];
  status: Lane['status'];
  class: string;
  as?: 'button';
  onClick?: (e: MouseEvent) => void;
}): JSX.Element {
  const n = props.node;
  const body = (
    <>
      <span class="flex items-center gap-1.5 leading-5">
        <StatusGlyph status={n.state === 'current' ? props.status : NODE_GLYPH[n.state]} />
        <span class="factory-node-label font-medium data-[state=todo]:font-normal" data-state={n.state}>
          {n.label}
        </span>
      </span>
      <span class="pl-[1.375rem] text-[.75rem] leading-4 text-muted-foreground">{NODE_STATE[n.state]}</span>
    </>
  );
  return props.as === 'button' ? (
    <button
      type="button"
      class={props.class}
      data-state={n.state}
      data-gate={n.gate ? '' : undefined}
      onClick={props.onClick}
    >
      {body}
    </button>
  ) : (
    <div class={props.class} data-state={n.state} data-gate={n.gate ? '' : undefined}>
      {body}
    </div>
  );
}

function Rail(): JSX.Element {
  const ordered = createMemo(() => railOrder(lanes()));
  return (
    <nav
      id="factory-rail"
      aria-label="Needs you first"
      class="w-64 shrink-0 self-start overflow-y-auto rounded-md bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-2"
    >
      <h2 class="mb-1 px-2 text-[.75rem] font-medium text-muted-foreground">Needs you first</h2>
      <Show when={ordered().length} fallback={<p class="px-2 text-[.75rem] text-muted-foreground">Nothing here.</p>}>
        <ul class="flex flex-col gap-0.5">
          <For each={ordered()}>
            {(lane) => (
              <li>
                <button
                  type="button"
                  class={cn(
                    'factory-rail-row w-full rounded-md px-2 py-1 text-left text-[.8125rem] leading-5',
                    HOVER,
                    FOCUS,
                  )}
                  data-issue={lane.issue}
                  data-waiting={lane.waitingOn}
                  onClick={() => document.getElementById(`factory-lane-${lane.issue}`)?.scrollIntoView()}
                >
                  <span class="block truncate font-medium">
                    #{lane.issue} {lane.title}
                  </span>
                  <span class="block text-[.75rem] leading-4 text-muted-foreground">
                    {WAITING[lane.waitingOn] ?? lane.waitingOn}
                  </span>
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </nav>
  );
}

// A feature, drawn as the board's row: status glyph, repo badge, title and age, then
// what it waits on and its gate's PR. Its stages are one line under that, its cards
// small chips.
function LaneView(props: { lane: Lane }): JSX.Element {
  const lane = () => props.lane;
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a pointer shortcut; the keyboard opens the same cards through the stage buttons and card chips below
    <article
      id={`factory-lane-${lane().issue}`}
      class={cn(
        'factory-lane flex flex-col rounded-md px-2 py-1.5 text-[.8125rem]',
        HOVER,
        lane().openId && 'cursor-pointer',
      )}
      onClick={() => {
        const id = lane().openId;
        if (id) open(id);
      }}
      data-issue={lane().issue}
      data-stage={lane().stage}
      data-waiting={lane().waitingOn}
    >
      <div class="row-line1 flex min-w-0 items-center gap-2 leading-5">
        <StatusGlyph status={lane().status} />
        <ProjectBadge name={lane().repo} />
        <h3 class="card-title min-w-0 flex-1 truncate font-medium">
          #{lane().issue} {lane().title}
        </h3>
        <span class="row-since flex-none text-[.75rem] text-muted-foreground tabular-nums">
          {since(lane().updatedAt, now())}
        </span>
      </div>
      <div class="flex min-w-0 items-center gap-2 pl-[1.375rem] text-[.75rem] leading-4">
        <span
          class={cn('row-line2-text factory-waiting min-w-0 flex-1 truncate', STATUS_TEXT)}
          data-kind="status"
          data-status={lane().status}
        >
          {WAITING[lane().waitingOn] ?? lane().waitingOn}
        </span>
        <Show when={lane().pr && lane().prNumber}>
          {(n) => (
            <a
              class={cn(PR_MARK, 'hover:underline')}
              data-state="open"
              href={lane().pr ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              {icons.gitPullRequest()}#{n()}
            </a>
          )}
        </Show>
      </div>
      <ol class="factory-stages mt-1.5 flex flex-wrap items-center gap-1.5 pl-[1.375rem]" aria-label="Stages">
        <For each={lane().nodes}>
          {(n, i) => (
            <>
              <Show when={i() > 0}>
                <li class="factory-arrow flex text-muted-foreground/60 [&_svg]:size-3.5" aria-hidden="true">
                  {icons.forward()}
                </li>
              </Show>
              <li>
                <Show when={n.cardId} fallback={<NodeBody node={n} status={lane().status} class={NODE} />}>
                  {(id) => (
                    <NodeBody
                      node={n}
                      status={lane().status}
                      as="button"
                      class={cn(NODE, 'text-left', HOVER_NODE, FOCUS)}
                      onClick={(e) => {
                        e.stopPropagation();
                        open(id());
                      }}
                    />
                  )}
                </Show>
              </li>
            </>
          )}
        </For>
      </ol>
      <Show when={lane().cards.length}>
        <ul class="mt-1 flex flex-wrap gap-1 pl-[1.375rem]" aria-label="Cards">
          <For each={lane().cards}>
            {(c) => (
              <li>
                <button
                  type="button"
                  class={cn(
                    'factory-card rounded-sm bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] px-1.5 py-0.5 text-[.6875rem] text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)] hover:text-foreground',
                    FOCUS,
                  )}
                  data-status={c.status}
                  onClick={(e) => {
                    e.stopPropagation();
                    open(c.id);
                  }}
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

// Seconds to the loop's next poll, top right; past zero it says overdue and counts the
// lateness up, so it is never negative and never a frozen number.
const [tick, setTick] = syncSignal(Date.now());
function Countdown(): JSX.Element {
  const timer = setInterval(() => setTick(Date.now()), 1000);
  onCleanup(() => clearInterval(timer));
  const next = createMemo(() => {
    const env = envelope();
    // The daemon's clock, carried on by this page's own since the envelope arrived.
    return nextPoll(env?.snapshot ?? null, (env?.now ?? 0) + Math.max(0, tick() - receivedAt()));
  });
  return (
    <Show when={next()}>
      {(n) => (
        <p
          id="factory-countdown"
          class="ml-auto text-[.75rem] text-muted-foreground tabular-nums data-[state=overdue]:text-destructive"
          data-state={n().kind}
        >
          {n().kind === 'counting' ? `Next poll in ${n().secs}s` : `Poll overdue ${n().secs}s`}
        </p>
      )}
    </Show>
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
      <header class="flex items-baseline gap-3 px-4 py-2">
        <h1 class="text-sm font-medium">Factory</h1>
        <PolledLine />
        <Countdown />
      </header>
      <div class="flex min-h-0 flex-1 gap-2 px-2 pb-2">
        <Rail />
        <div id="factory-lanes" class="flex min-w-0 flex-1 flex-col gap-1 overflow-y-auto">
          <Show
            when={lanes().length}
            fallback={<p class="px-2 text-sm text-muted-foreground">No feature issues are open.</p>}
          >
            <For each={lanes()}>{(lane) => <LaneView lane={lane} />}</For>
          </Show>
        </div>
      </div>
    </section>
  );
}
