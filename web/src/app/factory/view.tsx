// The Factory view: one lane for each open feature, a sidebar on the left (New
// request, the running factories, what needs you first), and when the loop last
// polled. It is the Factory page's (`/app/factory/`, F14), which lists the factory's
// cards only; its writes to GitHub are Approve and New request.
import type { JSX } from '@solidjs/web';
import { createMemo, For, onCleanup, Show } from 'solid-js';
import { STATUS_NAMES } from '../board/glyph.ts';
import { since } from '../board/model.ts';
import { shown as boardShown, now, PR_MARK, ProjectBadge, STATUS_TEXT, StatusGlyph } from '../board/view.tsx';
import { Button } from '../kit/button.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../kit/collapsible.tsx';
import { later } from '../kit/later.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { go } from '../nav/router.ts';
import { sessionList } from '../sessions/store.ts';
import { icons } from '../ui/icons.tsx';
import {
  approveOffer,
  approveQuestion,
  approveVersion,
  buildAllLanes,
  changedSince,
  EMPTY_FACTORIES,
  factoryCards,
  factoryRows,
  gateNoun,
  type Lane,
  laneId,
  newestSnapshot,
  nextPoll,
  otherCards,
  pollState,
  type RepoGroup,
  railFor,
  readState,
  removeQuestion,
  repoGroups,
  reportLink,
  SLICE_NAMES,
  SLICE_STATES,
  type SliceRow,
  type SliceState,
  toggleFocus,
  waitingCount,
} from './model.ts';
import {
  addedRepos,
  approveGate,
  approveNotes,
  envelope,
  gateKey,
  openRequest,
  readDocument,
  readReport,
  receivedAt,
  removeRepo,
  removing,
  repoFilter,
  requestDone,
  retrying,
  retryNotes,
  retryRepo,
  setRepoFilter,
  setSidebarOpen,
  shownVersions,
  sidebarOpen,
  snapshots,
} from './state.ts';

const cards = createMemo(() =>
  factoryCards(
    sessionList().map((s) => ({
      id: s.id,
      name: s.name(),
      status: s.card().status,
      statusAt: s.card().statusAt,
      factoryStage: s.card().factoryStage,
      factoryIssue: s.card().factoryIssue,
      factoryRepo: s.card().factoryRepo,
    })),
  ),
);

/** The cards the factory's cards made with `tabsh new`: they serve no issue, so no lane holds them. */
const others = createMemo(() =>
  otherCards(
    sessionList().map((s) => ({
      id: s.id,
      name: s.name(),
      status: s.card().status,
      statusAt: s.card().statusAt,
      factoryRepo: s.card().factoryRepo,
      factoryIssue: s.card().factoryIssue,
    })),
  ),
);

/** The server's clock when it answered: stale is judged by it, not this page's. */
const serverNow = () => envelope()?.now ?? 0;

/** One group for each repo the daemon holds a snapshot of, narrowed by the top bar's filter. */
const groups = createMemo((): RepoGroup[] => repoGroups(snapshots(), cards(), serverNow(), repoFilter()));
/** The lanes of the repos shown. */
const lanes = createMemo((): Lane[] => groups().flatMap((g) => g.lanes));

/** What the board page's Factory link counts: the gates and cards waiting on you, in every repo (F10.4). */
export const factoryWaiting = createMemo(() => waitingCount(buildAllLanes(snapshots(), [])));

/** The top bar's poll state follows the newest snapshot: one stopped factory marks only its own repo. */
const poll = createMemo(() => pollState(newestSnapshot(snapshots()), serverNow()));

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
  'factory-node flex w-56 shrink-0 flex-col gap-1.5 rounded-lg bg-card px-3 py-2.5 text-card-foreground shadow-sm data-[state=current]:inset-ring-1 data-[state=current]:inset-ring-ring data-[state=todo]:text-muted-foreground';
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
    'flex w-8 shrink-0 items-center self-center text-muted-foreground data-[state=todo]:text-muted-foreground/40 [&_svg]:-ml-2 [&_svg]:size-3.5',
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

// A stage's face, laid out as the board's card: repo badge and name, glyph, status name and
// time on the head; the stage as the title; its card's name; the gate's PR at the bottom right.
// With a card behind it, it is a button that opens that card.
function NodeBody(props: {
  node: Lane['nodes'][number];
  status: Lane['status'];
  repo: string;
  pr: number | null;
  class: string;
  as?: 'button';
  onClick?: (e: MouseEvent) => void;
}): JSX.Element {
  const n = props.node;
  const status = n.state === 'current' ? props.status : NODE_GLYPH[n.state];
  const body = (
    <>
      <div class="card-head flex min-w-0 items-center gap-2 text-[.75rem] text-muted-foreground">
        <ProjectBadge name={props.repo} />
        <span class="card-project min-w-0 flex-1 truncate">{props.repo}</span>
        <span class="card-status flex shrink-0 items-center gap-1.5">
          <StatusGlyph status={status} />
          <span class="card-status-name">{STATUS_NAMES[status]}</span>
          <Show when={n.cardAt}>{(t) => <span class="card-since tabular-nums">{since(t(), now())}</span>}</Show>
        </span>
      </div>
      <span
        class="factory-node-label card-title line-clamp-2 wrap-anywhere data-[state=current]:font-medium"
        data-state={n.state}
      >
        {n.label}
      </span>
      <Show when={n.cardName}>
        {(name) => <span class="card-meta min-w-0 truncate text-[.75rem] text-muted-foreground">{name()}</span>}
      </Show>
      <Show when={props.pr}>
        {(num) => (
          <span class="mt-auto flex justify-end text-[.75rem]">
            <span class={PR_MARK} data-state="open">
              {icons.gitPullRequest()}#{num()}
            </span>
          </span>
        )}
      </Show>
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

// The board's glyph for a slice: the one its card would wear.
const SLICE_GLYPH: Record<SliceState, 'completed' | 'in_progress' | 'backlog'> = {
  merged: 'completed',
  in_review: 'in_progress',
  building: 'in_progress',
  ready: 'backlog',
  waiting: 'backlog',
  blocked: 'backlog',
};

// A slice fanned out of the build: the board's card with its issue, its state and its PR.
// With a build card behind it, it is a button that opens that card.
function SliceNode(props: { slice: SliceRow }): JSX.Element {
  const x = () => props.slice;
  const body = (
    <>
      <div class="card-head flex min-w-0 items-center gap-2 text-[.75rem] text-muted-foreground">
        <span class="card-status flex min-w-0 flex-1 items-center gap-1.5">
          <StatusGlyph status={SLICE_GLYPH[x().state]} />
          <span class="factory-slice-state card-status-name">{SLICE_NAMES[x().state]}</span>
        </span>
      </div>
      <span class="card-title line-clamp-2 wrap-anywhere" title={`#${x().issue} ${x().title}`}>
        #{x().issue} {x().title}
      </span>
      <Show when={x().pr && x().prNumber}>
        {(num) => (
          <span class="mt-auto flex justify-end text-[.75rem]">
            <a
              class={cn(PR_MARK, 'hover:underline')}
              data-state="open"
              href={x().pr ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
            >
              {icons.gitPullRequest()}#{num()}
            </a>
          </span>
        )}
      </Show>
    </>
  );
  return (
    <li class="factory-slice" data-state={x().state} data-issue={x().issue}>
      <Show when={x().cardId} fallback={<div class={cn(NODE, 'factory-slice-node')}>{body}</div>}>
        {(id) => (
          // The PR link inside is a sibling-level link, so the card opens through its own surface.
          // biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard reaches the same card through the card chips
          // biome-ignore lint/a11y/noStaticElementInteractions: the keyboard reaches the same card through the card chips
          <div class={cn(NODE, 'factory-slice-node', HOVER_NODE)} onClick={() => open(id())}>
            {body}
          </div>
        )}
      </Show>
    </li>
  );
}

// The sidebar (F13): a panel floating on the canvas, on its own tone, holding top to bottom
// New request, the Factories list and "Needs you first". On a narrow window it folds behind
// the header's toggle.
function Sidebar(): JSX.Element {
  return (
    <aside
      id="factory-sidebar"
      aria-label="Factory sidebar"
      data-open={sidebarOpen() ? '' : undefined}
      class={cn(
        // Its width (w-60) and the canvas padding make up a lane's scroll margin (scroll-ml-64).
        'sticky top-0 left-0 z-10 flex max-h-full w-60 shrink-0 flex-col gap-2 self-start overflow-y-auto rounded-lg bg-secondary p-1 text-secondary-foreground shadow-md',
        !sidebarOpen() && 'max-[800px]:hidden',
      )}
    >
      <NewRequest />
      <Factories />
      <Rail />
    </aside>
  );
}

// New request's code loads the first time it opens (F12).
const RequestDialog = later(() => import('./request.tsx').then((m) => m.RequestDialog));

// New request, first in the sidebar: disabled, and says why, while no factory runs (F13.4).
function NewRequest(): JSX.Element {
  const none = () => snapshots().length === 0;
  return (
    <div class="flex flex-col gap-1 px-1 pt-1">
      <Button
        id="factory-new-request"
        type="button"
        size="sm"
        class="w-full cursor-pointer justify-start gap-2"
        disabled={none()}
        aria-describedby={none() ? 'factory-new-request-why' : undefined}
        onClick={() => {
          openRequest();
          void RequestDialog.ready();
        }}
      >
        {icons.plus()}
        New request
      </Button>
      <Show when={none()}>
        <p id="factory-new-request-why" class="px-1 text-[.75rem] text-muted-foreground">
          New request needs a running factory.
        </p>
      </Show>
      {/* Always on the page, so a screen reader announces the text when it changes. */}
      <p class="factory-request-done px-1 text-[.75rem] text-muted-foreground empty:hidden" role="status">
        {requestDone() ?? ''}
      </p>
    </div>
  );
}

// Add repo's code loads the first time it opens (autostart F1).
const AddRepoDialog = later(() => import('./addrepo.tsx').then((m) => m.AddRepoDialog));

// One row per added repo or factory the daemon holds a snapshot of, as the board's list rows: its
// badge and name, the glyph and count of what waits on you, an added repo's state, when it last
// polled. A click focuses it (F13.2); an added repo whose clone failed offers Retry (autostart F1.8),
// and every added repo Remove, which asks first (F3.1, F4.3).
function Factories(): JSX.Element {
  const rows = createMemo(() => factoryRows(snapshots(), serverNow(), addedRepos()));
  const focused = (repo: string) =>
    repoFilter() === repo && snapshots().some((s) => s.repo === repo) ? 'true' : 'false';
  return (
    <section id="factory-list" aria-labelledby="factory-list-heading" class="flex flex-col gap-0.5">
      <div class="flex items-center justify-between gap-2 px-2 py-1">
        <h2 id="factory-list-heading" class="text-[.75rem] font-medium text-muted-foreground">
          Factories
        </h2>
        <Button
          id="factory-add-repo-open"
          type="button"
          size="xs"
          variant="ghost"
          class="cursor-pointer"
          onClick={() => {
            void AddRepoDialog.ready();
            void import('./addrepo.tsx').then((m) => m.openAddRepo());
          }}
        >
          {icons.plus()}
          Add repo
        </Button>
      </div>
      <Show
        when={rows().length}
        fallback={<p class="factory-list-empty px-2 pb-1 text-[.75rem] text-muted-foreground">{EMPTY_FACTORIES}</p>}
      >
        <ul class="flex flex-col gap-0.5">
          <For each={rows()} keyed={(r) => r.repo}>
            {(row) => (
              <li class="factory-item flex flex-col" data-repo={row().repo}>
                <button
                  type="button"
                  class={cn(
                    'factory-row flex w-full flex-col gap-0.5 rounded-md px-2 py-1 text-left text-[.8125rem] leading-5 aria-pressed:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] aria-pressed:inset-ring-1 aria-pressed:inset-ring-ring',
                    HOVER,
                    FOCUS,
                  )}
                  aria-pressed={focused(row().repo)}
                  data-repo={row().repo}
                  data-state={row().poll.kind}
                  onClick={() => void setRepoFilter(toggleFocus(repoFilter(), row().repo))}
                >
                  <span class="flex min-w-0 items-center gap-2">
                    <ProjectBadge name={row().repo} />
                    <span class="factory-row-repo min-w-0 flex-1 truncate font-medium">{row().repo}</span>
                    <span
                      class="factory-row-waiting flex shrink-0 items-center gap-1 text-[.75rem] text-muted-foreground"
                      title="Waiting on you"
                    >
                      <StatusGlyph status={row().status} />
                      <span class="tabular-nums">{row().waiting}</span>
                      <span class="sr-only"> waiting on you</span>
                    </span>
                  </span>
                  <Show when={row().state}>
                    <span
                      class="factory-row-state block truncate text-[.75rem] leading-4 text-muted-foreground data-[retry]:text-destructive"
                      data-retry={row().retry ? '' : undefined}
                      title={row().state ?? undefined}
                    >
                      {row().state}
                    </span>
                  </Show>
                  <Show when={row().retryAt !== null}>
                    <span class="factory-row-retry-at block truncate text-[.75rem] leading-4 text-muted-foreground">
                      {retryText(row().retryAt ?? 0)}
                    </span>
                  </Show>
                  <Show when={row().poll.kind !== 'none'}>
                    <span
                      class="factory-row-polled block truncate text-[.75rem] leading-4 text-muted-foreground data-[state=stale]:text-destructive"
                      data-state={row().poll.kind}
                    >
                      {polledText(row().poll)}
                    </span>
                  </Show>
                </button>
                <Show when={row().retry || row().remove}>
                  <div class="flex items-center gap-2 px-2 pb-1">
                    <Show when={row().retry}>
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        class="factory-row-retry cursor-pointer"
                        disabled={retrying()[row().repo] === true}
                        onClick={() => void retryRepo(row().repo)}
                      >
                        Retry
                      </Button>
                    </Show>
                    <Show when={row().remove}>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        class="factory-row-remove cursor-pointer"
                        disabled={removing()[row().repo] === true}
                        onClick={() => {
                          if (removing()[row().repo]) return;
                          if (!confirm(removeQuestion(row().repo, row().path ?? ''))) return;
                          void removeRepo(row().repo);
                        }}
                      >
                        Remove
                      </Button>
                    </Show>
                    <span class="truncate text-[.75rem] text-destructive empty:hidden" role="status">
                      {retryNotes()[row().repo] ?? ''}
                    </span>
                  </div>
                </Show>
              </li>
            )}
          </For>
        </ul>
      </Show>
    </section>
  );
}

// "Needs you first": the focused factory's features, or every repo's, folding to its heading
// (the kit's Collapsible, as the board's groups do). An item brings its lane into view.
function Rail(): JSX.Element {
  const ordered = createMemo(() => railFor(groups()));
  return (
    <nav id="factory-rail" aria-label="Needs you first">
      <Collapsible defaultOpen>
        <CollapsibleTrigger
          render={(trigger) => (
            <Button
              {...trigger}
              variant="ghost"
              class="h-auto w-full cursor-pointer justify-start gap-2 rounded-md px-2 py-1 text-[.75rem] font-medium text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] aria-expanded:bg-transparent [&>svg:first-child]:size-3.5 [&>svg:first-child]:transition-transform aria-[expanded=false]:[&>svg:first-child]:-rotate-90"
            >
              {icons.chevronDown()}
              <span class="flex-1 text-left">Needs you first</span>
              <span class="tabular-nums">{ordered().length}</span>
            </Button>
          )}
        />
        <CollapsibleContent>
          <Show
            when={ordered().length}
            fallback={<p class="px-2 py-1 text-[.75rem] text-muted-foreground">Nothing here.</p>}
          >
            <ul class="flex flex-col gap-0.5 pt-0.5">
              <For each={ordered()} keyed={(l) => `${l.repo}#${l.issue}`}>
                {(lane) => (
                  <li>
                    <button
                      type="button"
                      class={cn(
                        'factory-rail-row w-full rounded-md px-2 py-1 text-left text-[.8125rem] leading-5',
                        HOVER,
                        FOCUS,
                      )}
                      data-issue={lane().issue}
                      data-repo={lane().repo}
                      data-waiting={lane().waitingOn}
                      onClick={() => {
                        // On a narrow window the sidebar folds away: focus goes to its toggle, not the page.
                        setSidebarOpen(false);
                        if (window.matchMedia('(width < 800px)').matches) {
                          document.getElementById('factory-sidebar-toggle')?.focus();
                        }
                        // Its start, clear of this sidebar floating over the canvas (the lane's scroll margin).
                        document
                          .getElementById(laneId(lane().repo, lane().issue))
                          ?.scrollIntoView({ block: 'nearest', inline: 'start' });
                      }}
                    >
                      <span class="block truncate font-medium">
                        #{lane().issue} {lane().title}
                      </span>
                      <span class="block truncate text-[.75rem] leading-4 text-muted-foreground">
                        {WAITING[lane().waitingOn] ?? lane().waitingOn}
                        {' · '}
                        <span class="factory-rail-repo">{lane().repo}</span>
                      </span>
                    </button>{' '}
                  </li>
                )}
              </For>
            </ul>
          </Show>
        </CollapsibleContent>
      </Collapsible>
    </nav>
  );
}

// A feature on the canvas: its own node first (the board's card: glyph, repo badge, title,
// age, what it waits on, its gate's PR, its cards as chips), then an arrow to each stage.
// What the gate row offers for the document: Read, or why not. Read only opens the file in
// its card; it never approves, comments or labels (F7.4). The PR link is always the card's.
function GateRead(props: { lane: Lane }): JSX.Element {
  const gate = () => props.lane.gate;
  const read = createMemo(() => {
    const g = gate();
    return g ? readState(g) : null;
  });
  const key = () => gateKey(props.lane.repo, props.lane.issue, gate()?.stage ?? '');
  const changed = () => changedSince(shownVersions()[key()], gate());
  const noun = () => {
    const g = gate();
    return g ? gateNoun(g) : 'document';
  };
  const report = () => {
    const g = gate();
    return g ? reportLink(g, props.lane.repo, props.lane.issue) : null;
  };
  const note = 'min-w-0 text-[.75rem] text-muted-foreground';
  return (
    <Show when={gate()}>
      {(g) => (
        <div class="factory-gate flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1" data-read={read()?.kind}>
          <Show when={read()?.kind === 'read' || read()?.kind === 'missing'}>
            <Button
              type="button"
              size="xs"
              variant="secondary"
              class="factory-read cursor-pointer"
              disabled={read()?.kind !== 'read'}
              onClick={(e: MouseEvent) => {
                e.stopPropagation();
                const r = read();
                if (r?.kind === 'read') readDocument(key(), g().version, r);
              }}
            >
              Read {noun()}
            </Button>
          </Show>
          <Show when={report()}>
            {(url) => (
              // The report is a comment, not a file: GitHub renders it (F4a.3).
              <a
                class="factory-read-report text-[.75rem] font-medium underline-offset-2 hover:underline"
                href={url()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  readReport(key(), g().version);
                }}
              >
                Read report
              </a>
            )}
          </Show>
          <Show when={read()?.kind === 'missing'}>
            <span class={cn(note, 'factory-read-note')}>document not on this machine</span>
          </Show>
          <Show when={read()?.kind === 'behind'}>
            <span class={cn(note, 'factory-read-note')}>worktree is behind the PR</span>
          </Show>
          <Show when={approveOffer(g()) === 'ready'}>
            <Button
              type="button"
              size="xs"
              class="factory-approve cursor-pointer"
              onClick={(e: MouseEvent) => {
                e.stopPropagation();
                if (!confirm(approveQuestion(g(), props.lane.issue))) return;
                void approveGate(key(), props.lane.repo, props.lane.issue, approveVersion(shownVersions()[key()], g()));
              }}
            >
              Approve {noun()}
            </Button>
          </Show>
          <Show when={approveOffer(g()) === 'approved'}>
            <span class={cn(note, 'factory-approved')} role="status">
              approved: next stage starts within a minute
            </span>
          </Show>
          <Show when={approveOffer(g()) === 'ready' && approveNotes()[key()]}>
            {(msg) => (
              <span class={cn(note, 'factory-approve-note')} role="status">
                {msg()}
              </span>
            )}
          </Show>
          <Show when={changed()}>
            <span class={cn(note, 'factory-changed text-destructive')} role="status">
              changed since the gate opened: re-read before approving
            </span>
          </Show>
        </div>
      )}
    </Show>
  );
}

function LaneView(props: { lane: Lane }): JSX.Element {
  const lane = () => props.lane;
  const first = () => lane().nodes[0]?.state ?? 'todo';
  // The gate the feature stands at carries its PR.
  const pr = (n: Lane['nodes'][number]) => (n.gate && n.state === 'current' ? lane().prNumber : null);
  return (
    <article
      id={laneId(lane().repo, lane().issue)}
      // scroll-ml-64: the sidebar (w-60) and the canvas padding, so the rail scrolls a lane clear of it.
      class="factory-lane flex scroll-ml-64 items-center"
      data-repo={lane().repo}
      data-issue={lane().issue}
      data-stage={lane().stage}
      data-waiting={lane().waitingOn}
    >
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: a pointer shortcut; the keyboard opens the same cards through the stage buttons and card chips */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: a pointer shortcut; the keyboard opens the same cards through the stage buttons and card chips */}
      <div
        class={cn(
          'factory-feature flex w-72 shrink-0 flex-col gap-1.5 rounded-lg bg-card px-3 py-2.5 text-card-foreground shadow-sm',
          lane().openId && HOVER_NODE,
        )}
        onClick={() => {
          const id = lane().openId;
          if (id) open(id);
        }}
      >
        <div class="card-head flex min-w-0 items-center gap-2 text-[.75rem] text-muted-foreground">
          <ProjectBadge name={lane().repo} />
          <span class="card-project min-w-0 flex-1 truncate">{lane().repo}</span>
          <span class="card-status flex shrink-0 items-center gap-1.5">
            <StatusGlyph status={lane().status} />
            <span class="card-status-name">{STATUS_NAMES[lane().status]}</span>
            <span class="card-since tabular-nums">{since(lane().updatedAt, now())}</span>
          </span>
        </div>
        <h3 class="card-title line-clamp-2 wrap-anywhere font-medium" title={`#${lane().issue} ${lane().title}`}>
          #{lane().issue} {lane().title}
        </h3>
        <span
          class={cn('row-line2-text factory-waiting min-w-0 truncate text-[.75rem]', STATUS_TEXT)}
          data-kind="status"
          data-status={lane().status}
        >
          {WAITING[lane().waitingOn] ?? lane().waitingOn}
        </span>
        <GateRead lane={lane()} />
        <Show when={lane().buildStage}>
          <ul class="factory-counts flex flex-wrap gap-x-2 text-[.75rem] text-muted-foreground" aria-label="Slices">
            <For each={SLICE_STATES}>
              {(s) => (
                <li data-state={s}>
                  <span class="tabular-nums">{lane().counts[s]}</span> {SLICE_NAMES[s]}
                </li>
              )}
            </For>
          </ul>
        </Show>
        <div class="mt-auto flex min-w-0 items-end gap-2">
          <Show when={lane().cards.length}>
            <ul class="flex min-w-0 flex-1 flex-wrap gap-1" aria-label="Cards">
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
          <Show when={lane().pr && lane().prNumber}>
            {(n) => (
              <a
                class={cn(PR_MARK, 'ml-auto text-[.75rem] hover:underline')}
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
                <Show
                  when={n.cardId}
                  fallback={<NodeBody node={n} status={lane().status} repo={lane().repo} pr={pr(n)} class={NODE} />}
                >
                  {(id) => (
                    <NodeBody
                      node={n}
                      status={lane().status}
                      repo={lane().repo}
                      pr={pr(n)}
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
      <Show when={lane().buildStage}>
        {(stage) => (
          <>
            <Edge class="factory-link" state="current" />
            <section class="factory-build flex flex-col gap-2" aria-label="Build" data-stage={stage()}>
              <h4 class="factory-build-stage text-[.75rem] font-medium text-muted-foreground">{stage()}</h4>
              <ul class="flex flex-col gap-2" aria-label="Slices fanned out">
                <For each={lane().slices}>{(x) => <SliceNode slice={x} />}</For>
              </ul>
            </section>
          </>
        )}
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
    return nextPoll(newestSnapshot(snapshots()), (env?.now ?? 0) + Math.max(0, tick() - receivedAt()));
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

const polledText = (p: ReturnType<typeof poll>): string => {
  if (p.kind === 'none') return 'No factory has run yet.';
  const when = new Date(p.polledAt).toLocaleTimeString();
  return p.kind === 'stale' ? `last polled ${when} (stale: the factory may have stopped)` : `last polled ${when}`;
};

/** When a stopped loop starts again (autostart F2.4). */
const retryText = (at: number): string => `retries at ${new Date(at).toLocaleTimeString()}`;

function PolledLine(): JSX.Element {
  return (
    <p id="factory-polled" class="text-xs text-muted-foreground" data-state={poll().kind}>
      {polledText(poll())}
    </p>
  );
}

// The top bar's repo filter: All, then each repo. Only worth showing once there is a choice.
function RepoFilter(): JSX.Element {
  const repos = createMemo(() =>
    snapshots()
      .map((s) => s.repo)
      .sort((a, b) => a.localeCompare(b)),
  );
  const current = () => (repoFilter() !== null && repos().includes(repoFilter() as string) ? repoFilter() : null);
  const chip = (label: string, value: string | null) => (
    <Button
      type="button"
      variant="ghost"
      class="factory-repo-filter-option h-auto cursor-pointer rounded-md px-2 py-0.5 text-[.75rem] text-muted-foreground aria-pressed:bg-secondary aria-pressed:text-secondary-foreground"
      aria-pressed={current() === value ? 'true' : 'false'}
      data-repo={value ?? undefined}
      onClick={() => void setRepoFilter(value)}
    >
      {label}
    </Button>
  );
  return (
    <Show when={repos().length > 1}>
      <fieldset
        id="factory-repo-filter"
        aria-label="Repo"
        class="m-0 flex min-w-0 flex-wrap items-center gap-1 border-0 p-0"
      >
        {chip('All', null)}
        <For each={repos()}>{(r) => chip(r, r)}</For>
      </fieldset>
    </Show>
  );
}

// A repo's header over its lanes: its own name and its own last poll, with its own stale mark.
function GroupHeader(props: { group: RepoGroup }): JSX.Element {
  return (
    <h2 class="factory-repo-header flex min-w-0 items-center gap-2 text-[.8125rem] font-medium">
      <ProjectBadge name={props.group.repo} />
      <span class="min-w-0 truncate">{props.group.repo}</span>
      <span
        class="factory-repo-polled text-[.75rem] font-normal text-muted-foreground data-[state=stale]:text-destructive"
        data-state={props.group.poll.kind}
      >
        {polledText(props.group.poll)}
      </span>
    </h2>
  );
}

export function FactoryView(): JSX.Element {
  return (
    <section
      id="factory"
      aria-label="Factory"
      hidden={!boardShown()}
      class="flex min-h-0 min-w-0 flex-1 flex-col drawer-full:hidden drawer-expanded:hidden split:col-start-1 split:row-start-2"
    >
      <header class="flex items-baseline gap-3 px-4 py-2">
        <Button
          id="factory-sidebar-toggle"
          type="button"
          variant="ghost"
          size="icon-sm"
          class="self-center min-[800px]:hidden"
          aria-label="Sidebar"
          aria-controls="factory-sidebar"
          aria-expanded={sidebarOpen() ? 'true' : 'false'}
          onClick={() => setSidebarOpen(!sidebarOpen())}
        >
          {icons.panel()}
        </Button>
        <h1 class="text-sm font-medium">Factory</h1>
        <PolledLine />
        <RepoFilter />
        <Countdown />
      </header>
      <div
        id="factory-canvas"
        class="mx-2 mb-2 flex min-h-0 flex-1 gap-3 overflow-auto rounded-lg bg-white p-3 dark:bg-black [background-attachment:local] [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:18px_18px]"
      >
        <Sidebar />
        <div id="factory-lanes" class="flex min-w-max flex-1 flex-col gap-6 py-1">
          <Show
            when={lanes().length}
            fallback={<p class="text-sm text-muted-foreground">No feature issues are open.</p>}
          >
            <For each={groups()}>
              {(g) => (
                <section class="factory-repo flex flex-col gap-3" data-repo={g.repo} aria-label={g.repo}>
                  <GroupHeader group={g} />
                  <For each={g.lanes}>{(lane) => <LaneView lane={lane} />}</For>
                </section>
              )}
            </For>
          </Show>
          <Show when={others().length}>
            <section aria-label="Other cards" class="flex flex-col gap-1.5">
              <h2 class="text-[.6875rem] font-medium text-muted-foreground">Other cards</h2>
              <ul class="flex flex-wrap gap-1">
                <For each={others()}>
                  {(c) => (
                    <li>
                      <button
                        type="button"
                        class={cn(
                          'factory-card rounded-sm bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] px-1.5 py-0.5 text-[.6875rem] text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)] hover:text-foreground',
                          FOCUS,
                        )}
                        data-status={c.status}
                        onClick={() => open(c.id)}
                      >
                        {c.name}
                      </button>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          </Show>
        </div>
      </div>
      <RequestDialog />
      <AddRepoDialog />
    </section>
  );
}
