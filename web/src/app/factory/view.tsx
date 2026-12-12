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
// A stage of a feature, as a node on the canvas: it lifts off the ground with the board
// card's surface and a soft shadow; the current one takes the board's current-card ring.
const NODE =
  'factory-node flex w-[6.25rem] shrink-0 flex-col rounded-lg bg-card px-2 py-1.5 text-[.8125rem] text-card-foreground shadow-sm data-[state=current]:inset-ring-1 data-[state=current]:inset-ring-ring data-[state=todo]:text-muted-foreground';
const NODE_STATE = { done: 'Done', current: 'Current', todo: 'To come' } as const;
const NODE_GLYPH = { done: 'completed', todo: 'backlog' } as const;

const HOVER_NODE = 'cursor-pointer hover:bg-accent';

// An arrow from one node to the next: a line and a head, in the colour of what it points at
// (to come fades), so the lane reads as a flow with its progress marked.
function Edge(props: { state: 'done' | 'current' | 'todo'; class?: string; as?: 'li' }): JSX.Element {
  const inner = (
    <>
      <span class="factory-edge-line h-px flex-1 bg-current" />
      {icons.chevronRight()}
    </>
  );
  const cls = cn(
    'flex w-4 shrink-0 items-center text-muted-foreground data-[state=todo]:text-muted-foreground/40 [&_svg]:-ml-1.5 [&_svg]:size-3.5',
    props.class,
  );
  return props.as === 'li' ? (
    <li class={cls} data-state={props.state} aria-hidden="true">
      {inner}
    </li>
  ) : (
    <div class={cls} data-state={props.state} aria-hidden="true">
      {inner}
    </div>
  );
}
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
      class="sticky top-0 left-0 z-10 max-h-full w-44 shrink-0 self-start overflow-y-auto rounded-lg bg-card p-2 text-card-foreground shadow-md"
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

// A feature on the canvas: its own node first (the board's card: glyph, repo badge, title,
// age, what it waits on, its gate's PR, its cards as chips), then an arrow to each stage.
function LaneView(props: { lane: Lane }): JSX.Element {
  const lane = () => props.lane;
  const first = () => lane().nodes[0]?.state ?? 'todo';
  return (
    <article
      id={`factory-lane-${lane().issue}`}
      class="factory-lane flex items-center text-[.8125rem]"
      data-issue={lane().issue}
      data-stage={lane().stage}
      data-waiting={lane().waitingOn}
    >
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: a pointer shortcut; the keyboard opens the same cards through the stage buttons and card chips */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a pointer shortcut; the keyboard opens the same cards through the stage buttons and card chips */}
      <div
        class={cn(
          'factory-feature flex w-52 shrink-0 flex-col rounded-lg bg-card p-2.5 text-card-foreground shadow-sm',
          lane().openId && HOVER_NODE,
        )}
        onClick={() => {
          const id = lane().openId;
          if (id) open(id);
        }}
      >
        <div class="row-line1 flex min-w-0 items-center gap-2 leading-5">
          <StatusGlyph status={lane().status} />
          <ProjectBadge name={lane().repo} />
          <h3 class="card-title min-w-0 flex-1 truncate font-medium" title={`#${lane().issue} ${lane().title}`}>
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
        <Show when={lane().cards.length}>
          <ul class="mt-1.5 flex flex-wrap gap-1 pl-[1.375rem]" aria-label="Cards">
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
      </div>
      <Edge class="factory-link" state={first()} />
      <ol class="factory-stages flex items-center" aria-label="Stages">
        <For each={lane().nodes}>
          {(n, i) => (
            <>
              <Show when={i() > 0}>
                <Edge as="li" class="factory-arrow" state={n.state} />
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
      <div
        id="factory-canvas"
        class="mx-2 mb-2 flex min-h-0 flex-1 gap-3 overflow-auto rounded-lg bg-[color-mix(in_srgb,var(--foreground)_3%,transparent)] p-3 [background-attachment:local] [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:18px_18px]"
      >
        <Rail />
        <div id="factory-lanes" class="flex min-w-max flex-1 flex-col gap-6 py-1">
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
