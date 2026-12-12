// The board: the terminals as cards in status columns. Clicking a card goes
// to its terminal; dragging one sets its status and its place in the tab
// order. Its columns, cards and setup screen follow the sessions' states.
// Names and notes are user text: child strings only.

import { Dynamic, type JSX } from '@solidjs/web';
import { createEffect, createMemo, For, flush, onCleanup, Show, untrack } from 'solid-js';
import { DOCS_URL } from '../../site.ts';
import { focusAgentSurface } from '../chat/deliver.ts';
import { api } from '../daemon/client.ts';
import { PAGE } from '../daemon/page.ts';
import { Button } from '../kit/button.tsx';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../kit/collapsible.tsx';
import { HoverCardTrigger } from '../kit/hover-card.tsx';
import { Item } from '../kit/item.tsx';
import { listen } from '../kit/listen.ts';
import { modalOpen } from '../kit/modal.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { go, here, onPlace } from '../nav/router.ts';
import { tagColor } from '../sessions/labels.ts';
import {
  isChatCard,
  newSession,
  onScreen,
  openTab,
  type Session,
  sendSize,
  sessionList,
  store,
} from '../sessions/store.ts';
import { orderTabs } from '../sessions/tabs.ts';
import { tagBadge } from '../sessions/tags.tsx';
import { syncTerminalVisibility } from '../sessions/terminal.tsx';
import { matchesKey } from '../settings/keys.ts';
import { type BoardLayout, nextLayout } from '../settings/schema.ts';
import { current, keyHint, onSaved, saveSetting } from '../settings/settings.ts';
import { phone } from '../ui/dom.ts';
import { glyph, icons, providerIcon } from '../ui/icons.tsx';
import { openCardMenu, STATUS_GLYPH } from './card-menu.ts';
import { closeFilterMenu, FilterControls, filterNode, initFilter } from './filter-menu.tsx';
import { STATUS_NAMES } from './glyph.ts';
import {
  asStatus,
  type Card as BoardCard,
  boardPrBadges,
  type CardPr,
  COLUMNS,
  DEFAULT_COMMAND,
  displayTitle,
  dropOrder,
  focusRegions,
  foldedStatuses,
  group,
  prMark,
  projectInitials,
  projectOf,
  rowLine2,
  SETUP_PROMPT,
  type Status,
  shortPath,
  showAgentIcons,
  since,
} from './model.ts';
import { MotionLayer } from './motion-layer.tsx';
import { matches } from './query.ts';
import { openRowHovercard, rowHover } from './row-hovercard.tsx';
import { isOpenCard } from './selected.ts';
import { setStatus } from './status.ts';
import { PR_BADGE } from './worktree.ts';

// Whether the board is shown (else the terminals are): set only by the
// router's view step.
export const [shown, setShown] = syncSignal(false);
// Whether the active tab's terminal shows in a drawer beside the board: set
// only by the router's drawer step.
export const [drawer, setDrawer] = syncSignal(false);
// The drawer takes the whole page: the board and list step out of its way,
// and the drawer bar stays for the way back. It is not a workspace mode, so
// it does not change the place.
export const [drawerExpanded, setDrawerExpanded] = syncSignal(false);
export function toggleDrawerExpanded(): void {
  if (!drawer()) return;
  setDrawerExpanded(!drawerExpanded());
}
// Whether the drawer was expanded when its close button last shut it, so the
// next card opened brings it back expanded.
let reopenExpanded = false;
export function closeDrawer(): void {
  reopenExpanded = drawerExpanded();
  go({ drawer: false });
}
// A new value each time the view or drawer step brings the terminal into
// view: the board then fits and focuses it. Written by the last of those
// steps to run, after `shown` and `drawer`, so observers see those (and the
// page shows them) before this is heard.
const [viewTurn, setViewTurn] = syncSignal({});
// Unix seconds, ticking every 30 s: keeps "time in status" fresh.
export const [now, setNow] = syncSignal(Math.floor(Date.now() / 1000));
// Until the board is onboarded it shows its setup screen.
const [onboarded, setOnboarded] = syncSignal(current.saved.boardOnboarded);
// Columns side by side, one list of rows under each status's heading, or
// Focus: the cards that need you on top, the rest in groups at the bottom.
export const [layout, setLayout] = syncSignal<BoardLayout>(current.saved.boardLayout);
// The folded statuses, kept in this browser: any heading in the list layout
// or Focus, and Archived in the columns layout too. Archived starts folded, so done
// work stays out of the way until it's opened.
const COLLAPSED_KEY = 'tabsh.boardCollapsed';
function loadCollapsed(): Status[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '["archived"]');
    return Array.isArray(raw) ? raw.map(asStatus) : [];
  } catch {
    return [];
  }
}
const [collapsed, setCollapsed] = syncSignal<Status[]>(loadCollapsed());
function toggleCollapsed(status: Status): void {
  const rest = collapsed().filter((x) => x !== status);
  const next = rest.length < collapsed().length ? rest : [...rest, status];
  setCollapsed(next);
  try {
    localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
  } catch {}
}

const board = () => document.getElementById('board') as HTMLElement;
// A dragged card's data type: its own, so the page's file drop
// (`ui/drop.ts`) neither glows for it nor pastes it into a terminal.
export const CARD_DRAG = 'application/x-tabsh-card';
// Set by Task 9; until then a column's + opens a plain new terminal.
let newCard: (status: Status) => void = () => void newSession();
export function setNewCard(fn: (status: Status) => void): void {
  newCard = fn;
}

export const boardOpen = (): boolean => shown();

// Beside Settings: the active view's chip and the Filter button, shown only
// while the board is open and past its setup screen.
export function FilterButton(): JSX.Element {
  const board = shown;
  const ready = onboarded;
  return <FilterControls visible={board() && ready()} />;
}

// The palette's Board layout rows: show this layout.
export function setBoardLayout(next: BoardLayout): void {
  saveSetting('boardLayout', next);
}

// The Board button and its shortcut switch the board's layout. From an
// expanded terminal they return to the board; the board is home, so they
// never leave for a terminals-only workspace.
export function cycleBoard(): void {
  if (drawerExpanded()) {
    setDrawerExpanded(false);
  } else if (!boardOpen()) {
    go({ view: 'board', drawer: !!store.active });
  } else {
    setBoardLayout(nextLayout(layout()));
  }
}

// The palette's Toggle board: show or hide the board. Hiding it gives the
// drawer the page rather than opening the old terminals workspace.
export function toggleBoard(): void {
  if (drawerExpanded()) {
    setDrawerExpanded(false);
  } else if (!boardOpen()) {
    go({ view: 'board', drawer: !!store.active });
  } else if (drawer()) {
    setDrawerExpanded(true);
  } else if (store.active) {
    go({ drawer: true });
  }
}

function showBoard(open: boolean): void {
  if (open) {
    setShown(true);
    return;
  }
  closeFilterMenu();
  // With the drawer open, the drawer step follows to close it, and turns then.
  setShown(false);
  setDrawerExpanded(false);
  if (!drawer()) setViewTurn({});
}

export const StatusGlyph = (props: { status: Status; class?: string }): JSX.Element => (
  <i class={cn(STATUS_GLYPH, props.class)} data-status={props.status}>
    {glyph(props.status)}
  </i>
);

// A status's name in its colour (by `data-status`): Needs input's amber,
// darker on a light theme so small text keeps its contrast; the rest muted.
export const STATUS_TEXT =
  'text-muted-foreground data-[status^=needs]:text-[#b45309] dark:data-[status^=needs]:text-needs-input';

// Each card's check for a cut-off title or note, run again whenever the
// board's size changes (shown, hidden, the window resized).
const measures = new WeakMap<Element, () => void>();

// Fade whichever edge has columns hidden beyond it, as the tab strip does;
// in the list layout, the top or bottom with rows hidden beyond it. (Focus's
// two lists fade on their own.)
function updateBoardFades(): void {
  const el = board();
  if (!el) return;
  const end = el.scrollWidth - el.clientWidth;
  el.classList.toggle('fade-left', el.scrollLeft > 1);
  el.classList.toggle('fade-right', el.scrollLeft < end - 1);
  const bottom = el.scrollHeight - el.clientHeight;
  el.classList.toggle('fade-top', el.scrollTop > 1);
  el.classList.toggle('fade-bottom', el.scrollTop < bottom - 1);
}

// Fade a column's top or bottom while cards are scrolled out past it.
function updateListFades(list: Element): void {
  const end = list.scrollHeight - list.clientHeight;
  list.classList.toggle('fade-top', list.scrollTop > 1);
  list.classList.toggle('fade-bottom', list.scrollTop < end - 1);
}

// A list or one of its cards changing size (the window, Show more) moves
// what's out of view.
const listSized = new ResizeObserver((entries) => {
  for (const e of entries) {
    const list = e.target.closest('.board-cards');
    if (list) updateListFades(list);
  }
});

const resized = new ResizeObserver(() => {
  updateBoardFades();
  for (const c of board().querySelectorAll('.board-card')) measures.get(c)?.();
});

// What a card and a row share: a click or Enter opens its terminal in the
// drawer, it drags to a new status or place, and right-clicking (or
// long-pressing on a phone) opens its menu at the pointer. Shift+F10 opens it
// for the keyboard. Its own click is delegated; its menu lives outside every
// card (move-menu.tsx), so its clicks never reach one.
const LONG_PRESS_MS = 500;
// Until then, the next click (a long press's lift) reaches nothing: it would
// open the card, and UI SDK's outside-press check (on the window, capturing)
// would close the menu the press just opened when another popup was open.
// initBoard listens first, before any popup does.
let swallowClickUntil = 0;
const PRESS_SLOP_PX = 8;

// What a card and a row look like where they're the same: a drop line in
// the gap above while a drag hovers it, faded while dragged, on a phone a
// long press opens the menu, not the system's callout, and the card open in
// the drawer is the current one: a fill of its own and a solid border in the
// ring colour (a row has no border, so it draws an inset ring in its place,
// and no shadow: one under its bottom edge would make it heavier than the top
// and left), and darker note-grey text, so the small text stays at 4.5:1 or
// more. A card's fill is stronger than its hover's; a row's (see Row) is
// lighter than the status headings', since its border marks it.
const FRAME =
  "cursor-pointer text-[.8125rem] outline-none aria-[current=true]:bg-background aria-[current=true]:border-border aria-[current=true]:shadow-xs aria-[current=true]:[--muted-foreground:color-mix(in_srgb,var(--foreground)_75%,var(--background))] [&.dragging]:opacity-40 pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none] [&.drop-before]:relative [&.drop-before]:before:pointer-events-none [&.drop-before]:before:absolute [&.drop-before]:before:h-0.5 [&.drop-before]:before:rounded-[1px] [&.drop-before]:before:bg-muted-foreground [&.drop-before]:before:content-['']";

// What a row takes from the hovercard's trigger: only its hover. Its focus
// handlers would open the hovercard on focus, and its keydown would send Tab
// into it; the row keeps its own keys, click and menu.
type RowHoverProps = {
  ref: (el: HTMLElement) => void;
  onPointerEnter: (e: PointerEvent) => void;
  onPointerLeave: (e: PointerEvent) => void;
};

function CardFrame(props: {
  session: Session;
  class: string;
  // A list row: the kit's Item, as an article, and a trigger for the rows'
  // hovercard (row-hovercard.tsx), named by its title.
  item?: boolean;
  // No drag and drop (Focus): the card is moved through its menu.
  still?: boolean;
  ref?: (el: HTMLElement) => void;
  children: JSX.Element;
}): JSX.Element {
  const s = props.session;
  let el!: HTMLElement;
  const openMenu = (x: number, y: number) => openCardMenu(s, el, x, y);
  // A long press opens the menu; the click that follows lifting is swallowed
  // (swallowClickUntil).
  let press: { id: number; x: number; y: number; timer: number } | null = null;
  const cancelPress = () => {
    if (press) window.clearTimeout(press.timer);
    press = null;
  };
  onCleanup(cancelPress);
  const frame = (hover?: RowHoverProps) => (
    <Dynamic
      component={props.item ? ItemArticle : 'article'}
      ref={[
        (node: HTMLElement) => {
          el = node;
          props.ref?.(node);
        },
        ...(hover ? [hover.ref] : []),
      ]}
      onPointerEnter={hover?.onPointerEnter}
      onPointerLeave={hover?.onPointerLeave}
      aria-labelledby={props.item ? rowTitleId(s.id) : undefined}
      class={cn(FRAME, props.class)}
      draggable={props.still ? undefined : 'true'}
      tabindex="0"
      aria-haspopup="menu"
      aria-keyshortcuts="Shift+F10 ContextMenu"
      aria-current={isOpenCard(s.id, store.active, drawer()) ? 'true' : undefined}
      data-id={s.id}
      onContextMenu={(e) => {
        e.preventDefault();
        openMenu(e.clientX, e.clientY);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== 'touch' || !e.isPrimary) return;
        if ((e.target as Element).closest('button, a, input')) return;
        cancelPress();
        const { pointerId: id, clientX: x, clientY: y } = e;
        const timer = window.setTimeout(() => {
          press = null;
          swallowClickUntil = performance.now() + 800;
          openMenu(x, y);
        }, LONG_PRESS_MS);
        press = { id, x, y, timer };
      }}
      onPointerMove={(e) => {
        if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > PRESS_SLOP_PX)
          cancelPress();
      }}
      onPointerUp={(e) => {
        if (press && e.pointerId === press.id) cancelPress();
      }}
      onPointerCancel={cancelPress}
      onClick={() => go({ tab: s.id, drawer: true })}
      onKeyDown={(e) => {
        if (e.target !== el) return;
        if (e.key === 'Enter') {
          el.click();
          return;
        }
        // Space on a row opens its hovercard, focus in it (row-hovercard.tsx).
        if (props.item && e.key === ' ' && !(e.shiftKey || e.altKey || e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          openRowHovercard(s, el);
          return;
        }
        if (e.key !== 'ContextMenu' && !(e.shiftKey && e.key === 'F10')) return;
        e.preventDefault();
        const r = el.getBoundingClientRect();
        openMenu(r.right - 8, r.top + 8);
      }}
      onDragStart={(e) => {
        e.dataTransfer?.setData(CARD_DRAG, s.id);
        el.classList.add('dragging');
      }}
      onDragEnd={() => {
        el.classList.remove('dragging');
        clearDropMarks();
      }}
    >
      {props.children}
    </Dynamic>
  );
  if (!props.item) return frame();
  return (
    <HoverCardTrigger
      controller={rowHover}
      payload={s}
      render={(trigger) => frame(trigger as unknown as RowHoverProps)}
    />
  );
}

const rowTitleId = (id: string) => `row-title-${id}`;

// CardFrame's class is always a string (cn), as the Item takes it.
const ItemArticle = (p: JSX.HTMLAttributes<HTMLElement> & { class?: string }) => (
  <Item as="article" size="sm" {...(p as Omit<typeof p, 'class'>)} class={p.class} />
);

function AgentIcon(props: { session: Session }): JSX.Element {
  const card = props.session.card;
  const agent = createMemo(() => card().agent);
  return (
    <Show when={agent()} keyed>
      {(name) => (
        <span class="card-agent inline-flex flex-none [&_svg]:size-3" title={name}>
          {providerIcon(name)()}
        </span>
      )}
    </Show>
  );
}

// The badges of a column card's tags. Called in a binding, so a change of
// tags rebuilds it whole.
function tagBox(tags: string[]): JSX.Element {
  if (!tags.length) return null;
  return <div class="card-tags flex flex-wrap gap-1">{tags.map((t) => tagBadge(t))}</div>;
}

// A card's PR badges, in added order, each a link to its PR in its state's
// colour; past three, a "+N" mark whose title lists the rest (boardPrBadges).
// With `onOpen` (a row's hovercard) every PR has a badge, a plain click on
// one calls `onOpen` instead of following the link (⌘-, Ctrl-, Shift- and
// middle-click still open GitHub), and each badge ends in a ↗ that always
// opens GitHub.
export function PrBadges(props: { prs: readonly CardPr[]; onOpen?: () => void }): JSX.Element {
  const shown = createMemo(() => boardPrBadges(props.prs, { all: !!props.onOpen }));
  const onClick = (e: MouseEvent) => {
    e.stopPropagation();
    const open = props.onOpen;
    if (!open || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open();
  };
  return (
    <>
      <For each={shown().badges}>
        {(badge) => {
          const label = () => (
            <a
              class={cn(PR_BADGE, props.onOpen && 'rounded-r-none')}
              href={badge.url}
              data-state={badge.state}
              target="_blank"
              rel="noopener noreferrer"
              ref={listen('click', onClick)}
            >
              {badge.label}
            </a>
          );
          return (
            <Show when={props.onOpen} fallback={label()}>
              <span class="pr-badge-pair inline-flex flex-none">
                {label()}
                <a
                  class={PR_GITHUB}
                  href={badge.url}
                  data-state={badge.state}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open #${badge.number} on GitHub`}
                  title="Open on GitHub"
                  ref={listen('click', (e) => e.stopPropagation())}
                >
                  ↗
                </a>
              </span>
            </Show>
          );
        }}
      </For>
      <Show when={shown().more}>
        {(more) => (
          <span class={cn(META, 'pr-more flex-none tabular-nums')} title={more().title}>
            {more().label}
          </span>
        )}
      </Show>
    </>
  );
}

// Whether rows show their agent's icon: set by the Board, from the cards it
// shows (showAgentIcons).
let agentIcons: () => boolean = () => false;

// A PR mark's colour, by `data-state`: the PR states' hues (as PR_BADGE's),
// a step brighter, since the mark has no tint behind it.
export const PR_MARK =
  'row-pr-mark inline-flex flex-none items-center gap-0.5 tabular-nums [&_svg]:size-3 data-[state=closed]:text-[#be123c] dark:data-[state=closed]:text-[#fda4af] data-[state=merged]:text-[#6d28d9] dark:data-[state=merged]:text-[#c4b5fd] data-[state=open]:text-[#15803d] dark:data-[state=open]:text-[#86efac]';

// A badge's ↗ in a row's hovercard: the badge's own tint and colour (PR_BADGE
// without its marker class), joined to its right side by a hairline.
const PR_GITHUB = cn(
  PR_BADGE.replace(/^pr-badge /, ''),
  'pr-github rounded-l-none border-l border-current/25 px-[.3rem] hover:underline',
);

// A card in the list layout and Focus: two lines that never wrap. First its
// status glyph, project badge, title and age (and its agent, when the board
// holds more than one); then what's happening (rowLine2), its PR mark and a
// dot per tag. Resting the pointer on it shows the rest (row-hovercard.tsx).
function Row(props: { session: Session; still?: boolean }): JSX.Element {
  const s = props.session;
  const card = s.card;
  const name = s.name;
  const tags = s.tags;
  const time = now;
  const status = createMemo(() => card().status);
  const project = createMemo(() => projectOf(card()));
  const line2 = createMemo(() => rowLine2(card()));
  const mark = createMemo(() => prMark(card().prs));
  return (
    <CardFrame
      session={s}
      item
      still={props.still}
      class="board-card board-row min-h-10 flex-col flex-nowrap items-stretch justify-center gap-0 rounded-md border-0 bg-transparent aria-[current=true]:bg-[color-mix(in_srgb,var(--foreground)_6%,var(--background))] aria-[current=true]:inset-ring-1 aria-[current=true]:inset-ring-ring aria-[current=true]:shadow-none px-2 py-1 text-[.8125rem] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] [&.drop-before]:before:inset-x-0 [&.drop-before]:before:top-[calc(-.125rem-1px)]"
    >
      <div class="row-line1 flex min-w-0 items-center gap-2 leading-5">
        <StatusGlyph status={status()} />
        <ProjectBadge name={project()} />
        <span id={rowTitleId(s.id)} class="card-title min-w-0 flex-1 truncate font-medium">
          {displayTitle(name())}
        </span>
        <span class="row-since flex-none text-[.75rem] text-muted-foreground tabular-nums">
          {since(card().statusAt, time())}
        </span>
        <Show when={agentIcons()}>
          <span class="flex flex-none items-center text-muted-foreground">
            <AgentIcon session={s} />
          </span>
        </Show>
      </div>
      {/* Under the badge: the glyph's width and the gap before it. */}
      <div class="row-line2 flex min-w-0 items-center gap-2 pl-[1.375rem] text-[.75rem] leading-4 text-muted-foreground">
        <span
          class={cn('row-line2-text min-w-0 flex-1 truncate', {
            [STATUS_TEXT]: line2().kind === 'status',
            'text-destructive': line2().kind === 'pr-error',
          })}
          data-kind={line2().kind}
          data-status={status()}
        >
          {line2().text}
        </span>
        <Show when={mark()}>
          {(m) => (
            <span class={PR_MARK} data-state={m().state}>
              {icons.gitPullRequest()}
              {m().label}
            </span>
          )}
        </Show>
        <Show when={tags().length}>
          <span class="row-tag-dots inline-flex flex-none items-center gap-[.1875rem]" title={tags().join(', ')}>
            <For each={tags()}>
              {(tag) => (
                <i class="size-2 rounded-full bg-(--tag)" style={{ '--tag': tagColor(tag) }} aria-hidden="true" />
              )}
            </For>
          </span>
        </Show>
      </div>
    </CardFrame>
  );
}

const META = 'card-meta flex min-w-0 items-center gap-1.5 text-[.75rem] text-muted-foreground [&_span]:truncate';
const NOTE = 'card-note line-clamp-2 text-[.75rem] wrap-anywhere text-muted-foreground in-[.expanded]:line-clamp-none';

// A card's project badge: its initials on a tint of the project's color, which
// follows its name (as a tag's does).
export function ProjectBadge(props: { name: string }): JSX.Element {
  const color = () => tagColor(props.name);
  return (
    <span
      class="card-project-badge inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-sm px-0.5 font-semibold text-[.5625rem] leading-none tracking-wide"
      style={{ color: color(), 'background-color': `color-mix(in srgb, ${color()} 15%, transparent)` }}
      aria-hidden="true"
    >
      {projectInitials(props.name)}
    </span>
  );
}

// A card: its project and time in status, its session's name, folder and agent,
// then its branch, pull request, tags and notes. Its
// title and note are clamped to two lines, with Show more when either is cut
// off.
function Card(props: { session: Session }): JSX.Element {
  const s = props.session;
  const card = s.card;
  const name = s.name;
  const tags = s.tags;
  const time = now;
  // Only a change of status redraws the glyph (a new note doesn't).
  const status = createMemo(() => card().status);
  const note = createMemo(() => card().note);
  const project = createMemo(() => projectOf(card()));
  const [open, setOpen] = syncSignal(false);
  const [cut, setCut] = syncSignal(false);
  let el!: HTMLElement;
  // A clamped box reports no overflow in scrollHeight, so this compares its
  // text's height with the clamp lifted. Hidden (height 0), nothing is cut.
  const measure = () => {
    const texts = [...el.querySelectorAll<HTMLElement>('.card-title, .card-note')];
    const heights = () => texts.map((t) => t.clientHeight);
    el.classList.remove('expanded');
    const clamped = heights();
    el.classList.add('expanded');
    const full = heights();
    el.classList.toggle('expanded', open());
    setCut(full.some((h, j) => h > clamped[j] + 1));
  };
  createEffect(open, (o) => {
    el.classList.toggle('expanded', o);
  });
  createEffect(
    () => [name(), note()],
    () => {
      requestAnimationFrame(measure); // once the new text is laid out
    },
  );
  return (
    <CardFrame
      session={s}
      class="board-card flex flex-col gap-1.5 rounded-md border border-border bg-card px-3 py-2.5 [contain:inline-size] text-card-foreground hover:bg-accent focus-visible:bg-accent [&.drop-before]:before:-inset-x-px [&.drop-before]:before:top-[calc(-.25rem-2px)] [&.drop-before]:first:before:top-[calc(-.125rem-1px)]"
      ref={(node) => {
        el = node;
        measures.set(node, measure);
      }}
    >
      <div class="card-head flex min-w-0 items-center gap-2 text-[.75rem] text-muted-foreground">
        <ProjectBadge name={project()} />
        <span class="card-project min-w-0 flex-1 truncate">{project()}</span>
        <span class="card-status flex shrink-0 items-center gap-1.5">
          <StatusGlyph status={status()} />
          <span class="card-status-name">{STATUS_NAMES[status()]}</span>
          <span class="card-since tabular-nums">{since(card().statusAt, time())}</span>
        </span>
      </div>
      <span class="card-title line-clamp-2 min-w-0 wrap-anywhere in-[.expanded]:line-clamp-none">{name()}</span>
      <div class={META}>
        {icons.folder()}
        <span class="min-w-0 flex-1">{shortPath(card().cwd) || '~'}</span>
        <AgentIcon session={s} />
      </div>
      <Show when={card().branch}>{(branch) => <div class={cn(META, 'card-branch')}>{branch()}</div>}</Show>
      <Show when={card().prs.length}>
        <div class="card-prs flex flex-wrap items-center gap-1">
          <PrBadges prs={card().prs} />
        </div>
      </Show>
      {tagBox(tags())}
      <Show when={note()}>{(text) => <div class={NOTE}>{text()}</div>}</Show>
      <Show when={card().cleanupNote}>{(text) => <div class={cn(NOTE, 'card-cleanup-note')}>{text()}</div>}</Show>
      <Show when={card().prError}>
        {(err) => <div class={cn(NOTE, 'card-pr-error text-destructive')}>{err()}</div>}
      </Show>
      <Show when={cut() || open()}>
        <Button
          variant="link"
          size="xs"
          class="card-more h-auto self-start p-0 text-xs font-normal text-muted-foreground underline underline-offset-2 hover:text-foreground focus-visible:text-foreground focus-visible:ring-0"
          // Native and stopped: the card's own click must not open it.
          ref={[
            listen('click', (e) => {
              e.stopPropagation();
              setOpen(!open());
            }),
            listen('keydown', (e) => e.stopPropagation()),
          ]}
          // Enter/Space on the button must not open the card
        >
          {open() ? 'Show less' : 'Show more'}
        </Button>
      </Show>
    </CardFrame>
  );
}

// The card the pointer is above the middle of, in `list`: the drop goes
// before it (null: at the end).
function cardBefore(list: HTMLElement, y: number): HTMLElement | null {
  for (const c of list.querySelectorAll<HTMLElement>('.board-card:not(.dragging)')) {
    const r = c.getBoundingClientRect();
    if (y < r.top + r.height / 2) return c;
  }
  return null;
}

function clearDropMarks(): void {
  for (const x of board().querySelectorAll('.drop-before, .drop-end, .drop-into')) {
    x.classList.remove('drop-before', 'drop-end', 'drop-into');
  }
}

// A drop ends the drag here, not at dragend: the drop may move the dragged
// card's node (a new order), and some browsers then never fire its dragend.
function endDrag(): void {
  clearDropMarks();
  for (const x of board().querySelectorAll('.dragging')) x.classList.remove('dragging');
}

// The tabs as the board's model takes them: each with its card.
const cards = () => store.sessions.map((s) => ({ s, id: s.id, card: s.card() }));

async function move(id: string, status: Status, beforeId: string | null): Promise<void> {
  const s = store.sessions.find((x) => x.id === id);
  if (!s) return;
  const ids = dropOrder(cards(), id, status, beforeId);
  orderTabs(ids);
  api('PUT', '/order', { ids }).catch(() => {});
  if (s.card().status !== status) await setStatus(s, status).catch(console.error);
}

// Puts a card first in `status`'s column (a new card, so it's seen without
// scrolling): in the tab order, before that column's first card.
export function moveToTop(s: Session, status: Status): Promise<void> {
  const first = cards().find((x) => x.id !== s.id && x.card.status === status);
  return move(s.id, status, first?.id ?? null);
}

// The sessions in each column, in tab order.
type Columns = Record<Status, Session[]>;

const ADDABLE: Status[] = ['backlog', 'in_progress'];

function NewCardButton(props: { status: Status; name: string }): JSX.Element {
  const { status, name } = props;
  return (
    <Button
      ref={(btn: HTMLButtonElement) => {
        // The shortcut opens Backlog's dialog; In progress is only its own button.
        if (status === 'backlog') keyHint(btn, `New card in ${name}`, 'keyNewCard');
      }}
      variant="ghost"
      size="icon-xs"
      class="ml-auto text-muted-foreground"
      title={`New card in ${name}`}
      aria-label={`New card in ${name}`}
      onClick={() => newCard(status)}
    >
      {icons.plus()}
    </Button>
  );
}

// A status's glyph, name and count: what a heading shows.
function GroupName(props: { status: Status; name: string; count: string; strip?: boolean }): JSX.Element {
  return (
    <>
      <StatusGlyph status={props.status} />
      <span class={cn('col-name', props.strip && '[writing-mode:vertical-rl]')}>{props.name}</span>
      <span class="col-count font-normal text-muted-foreground">{props.count}</span>
    </>
  );
}

// A foldable group's heading, in the list and in Focus: the kit's
// Collapsible trigger (click, Enter or Space; `aria-expanded`) holding the
// glyph, name and count, then the + of Backlog and In progress. It sits in a
// Collapsible, whose panel its click folds.
function GroupHeading(props: {
  status: Status;
  name: string;
  count: string;
  // The header's and the trigger's own classes, which each layout sets.
  class: string;
  toggleClass?: string;
  strip?: boolean;
}): JSX.Element {
  return (
    <header class={props.class}>
      <CollapsibleTrigger
        render={(trigger) => (
          <Button
            {...trigger}
            variant="ghost"
            class={cn(
              'col-toggle h-auto min-w-0 flex-1 cursor-pointer justify-start gap-2 self-stretch rounded-[inherit] py-0 pr-0 pl-2 text-[.8125rem] font-medium hover:bg-transparent focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid aria-expanded:bg-transparent dark:hover:bg-transparent [&>svg:first-child]:size-3.5! [&>svg:first-child]:text-muted-foreground [&>svg:first-child]:transition-transform aria-[expanded=false]:[&>svg:first-child]:-rotate-90',
              props.toggleClass,
            )}
          >
            {icons.chevronDown()}
            <GroupName status={props.status} name={props.name} count={props.count} strip={props.strip} />
          </Button>
        )}
      />
      {ADDABLE.includes(props.status) && <NewCardButton status={props.status} name={props.name} />}
    </header>
  );
}

// A scrolling list of cards (a column, Focus's top or its stack of groups):
// fades its edges as cards scroll out, and follows rows coming, going and
// resizing. Returns what undoes it.
function bindScroller(list: HTMLElement): () => void {
  list.addEventListener('scroll', () => updateListFades(list), { passive: true });
  listSized.observe(list);
  // Cards coming and going change the list's height without resizing it.
  const cardsMoved = new MutationObserver((changes) => {
    for (const c of changes) {
      for (const n of c.addedNodes) if (n instanceof Element) listSized.observe(n);
      for (const n of c.removedNodes) if (n instanceof Element) listSized.unobserve(n);
    }
    updateListFades(list);
  });
  cardsMoved.observe(list, { childList: true });
  for (const c of list.children) listSized.observe(c);
  return () => {
    cardsMoved.disconnect();
    listSized.unobserve(list);
    for (const c of list.children) listSized.unobserve(c);
  };
}

// A status's cards: a column of cards, or in the list layout a heading over
// its rows, which the heading folds away.
function Column(props: { status: Status; name: string; columns: () => Columns; asList: boolean }): JSX.Element {
  const { status, name, columns, asList } = props;
  const folds = collapsed;
  // Every heading folds in the list layout; in columns only Archived does, to
  // a strip.
  const foldable = asList || status === 'archived';
  const folded = () => foldable && folds().includes(status);
  const count = () => String(columns()[status].length);
  let list!: HTMLDivElement;
  let col!: HTMLElement;
  // Its cards' box: the column's scroller, or the list's rows (a collapsible
  // panel, kept mounted while folded so a drop still finds it).
  const bindList = (el: HTMLDivElement) => {
    list = el;
    unbindList = bindScroller(el);
  };
  // A ref can't register a cleanup; the column's body does, for both.
  let unbindList = () => {};
  onCleanup(() => {
    unbindList();
    resized.unobserve(col);
  });
  const cardsClass = cn(
    "board-cards flex flex-col [&.drop-end]:after:block [&.drop-end]:after:h-0.5 [&.drop-end]:after:rounded-[1px] [&.drop-end]:after:bg-muted-foreground [&.drop-end]:after:content-['']",
    asList
      ? 'min-h-0 flex-none gap-1 p-0'
      : 'fade-y min-h-12 flex-1 gap-2 overflow-y-auto rounded-lg p-0.5 [&.fade-bottom]:[--fade-b:4rem] [&.fade-top]:[--fade-t:4rem]',
  );
  const items = () => (
    <For each={columns()[status]}>{(s) => (asList ? <Row session={s} /> : <Card session={s} />)}</For>
  );
  // Folded in the columns layout, Archived is a narrow strip, its name
  // running down it, docked at the board's right edge.
  const strip = () => !asList && folded();
  const headerClass = () =>
    cn(
      'flex min-h-9 items-center gap-2 text-[.8125rem] font-medium',
      asList
        ? 'sticky top-0 z-1 mb-0.5 rounded-md bg-muted pr-1 in-[.drop-into]:shadow-[inset_0_0_0_1px_var(--muted-foreground)]'
        : strip()
          ? 'flex-1 p-0 in-[.drop-into]:rounded-lg in-[.drop-into]:shadow-[inset_0_0_0_2px_var(--muted-foreground)]'
          : 'px-1 pt-1 pb-2',
    );
  // A foldable status is the kit's Collapsible: its heading is the trigger,
  // its cards the panel.
  const Foldable = () => (
    <Collapsible class="contents" open={!folded()} onOpenChange={() => toggleCollapsed(status)}>
      <GroupHeading
        status={status}
        name={name}
        count={count()}
        strip={strip()}
        class={headerClass()}
        toggleClass={cn(
          !asList && !strip() && 'pl-1',
          strip() && 'flex-col justify-start gap-2.5 px-0 py-2 hover:bg-muted dark:hover:bg-muted',
        )}
      />
      <CollapsibleContent keepMounted ref={bindList} class={cardsClass}>
        {items()}
      </CollapsibleContent>
    </Collapsible>
  );
  const node = (
    // biome-ignore lint/a11y/noStaticElementInteractions: a drop target for dragged cards; the keyboard moves cards through their menu
    <section
      ref={col}
      class={cn(
        'board-col flex min-h-0 flex-col',
        asList ? 'flex-none' : strip() ? 'ml-auto flex-[0_0_3rem] border-l border-border pl-2' : 'flex-[0_0_18rem]',
        folded() && 'folded',
      )}
      data-status={status}
      onDragOver={(e) => {
        e.preventDefault();
        clearDropMarks();
        if (folded()) return void col.classList.add('drop-into');
        const before = cardBefore(list, e.clientY);
        if (before) before.classList.add('drop-before');
        else list.classList.add('drop-end');
      }}
      onDragLeave={(e) => !col.contains(e.relatedTarget as Node) && clearDropMarks()}
      onDrop={(e) => {
        e.preventDefault();
        const before = folded() ? null : (cardBefore(list, e.clientY)?.dataset.id ?? null); // while the dragged card is still marked
        endDrag();
        const id = e.dataTransfer?.getData(CARD_DRAG);
        if (id) void move(id, status, before);
      }}
    >
      {foldable ? (
        <Foldable />
      ) : (
        <>
          <header class={headerClass()}>
            <GroupName status={status} name={name} count={count()} strip={strip()} />
            {/* New cards start in Backlog or In progress; the others are reached by moving a card. */}
            {ADDABLE.includes(status) && <NewCardButton status={status} name={name} />}
          </header>
          <div ref={bindList} class={cardsClass}>
            {items()}
          </div>
        </>
      )}
    </section>
  );
  // In the list layout, rows coming, going or folding move the board's own
  // scroll end.
  if (asList) resized.observe(col);
  return node;
}

// Focus's bottom groups, in order, and the places `focusRegions` gives them.
// Working and Settled are Focus's own names for In progress and Archived.
const FOCUS_GROUPS = [
  { status: 'in_progress', name: 'Working', place: 'working' },
  { status: 'backlog', name: 'Backlog', place: 'backlog' },
  { status: 'archived', name: 'Settled', place: 'settled' },
] as const;
type FocusPlaces = ReturnType<typeof focusRegions<{ card: BoardCard; s: Session }>>;

// One of Focus's bottom groups: the list's heading (the fold is the list's,
// one per status) over its rows, which never drag.
function FocusGroup(props: { status: Status; name: string; rows: () => Session[] }): JSX.Element {
  const { status, name, rows } = props;
  const folded = () => collapsed().includes(status);
  let section!: HTMLElement;
  let unbindList = () => {};
  onCleanup(() => {
    unbindList();
    resized.unobserve(section);
  });
  // Opening or closing the group resizes it: its rows are measured then.
  const node = (
    <section ref={section} class={cn('board-col flex flex-none flex-col', folded() && 'folded')} data-status={status}>
      <Collapsible class="contents" open={!folded()} onOpenChange={() => toggleCollapsed(status)}>
        <GroupHeading
          status={status}
          name={name}
          count={String(rows().length)}
          class="flex min-h-9 items-center gap-2 mb-0.5 rounded-md bg-muted pr-1 text-[.8125rem] font-medium"
        />
        <CollapsibleContent
          keepMounted
          ref={(el: HTMLDivElement) => {
            unbindList = bindScroller(el);
          }}
          class="board-cards flex min-h-0 flex-none flex-col gap-1 p-0"
        >
          <For each={rows()}>{(s) => <Row session={s} still />}</For>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
  resized.observe(section);
  return node;
}

// The Focus layout: the cards that need you (Needs input, then Completed) as
// rows with no heading, scrolling above the groups pinned to the bottom. Each
// is a scroller carrying `.board-cards`, so a card's menu pins to it.
function FocusBoard(props: { places: () => FocusPlaces }): JSX.Element {
  const { places } = props;
  let top!: HTMLDivElement;
  let bottom!: HTMLDivElement;
  const unbind: (() => void)[] = [];
  onCleanup(() => {
    for (const u of unbind) u();
    resized.unobserve(top);
    resized.unobserve(bottom);
  });
  const node = (
    <>
      <div
        ref={(el: HTMLDivElement) => {
          top = el;
          unbind.push(bindScroller(el));
        }}
        class="focus-top board-cards fade-y flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [&.fade-bottom]:[--fade-b:4rem] [&.fade-top]:[--fade-t:2.5rem]"
      >
        <For
          each={places().top.map((x) => x.s)}
          fallback={
            <p class="focus-empty m-0 px-3 py-6 text-center text-[.8125rem] text-muted-foreground">Nothing needs you</p>
          }
        >
          {(s) => <Row session={s} still />}
        </For>
      </div>
      <div
        ref={(el: HTMLDivElement) => {
          bottom = el;
          unbind.push(bindScroller(el));
        }}
        class="focus-bottom board-cards fade-y flex max-h-1/2 min-h-0 flex-none flex-col gap-1 overflow-y-auto [&.fade-bottom]:[--fade-b:3rem] [&.fade-top]:[--fade-t:2rem]"
      >
        <For each={FOCUS_GROUPS}>
          {(g) => <FocusGroup status={g.status} name={g.name} rows={() => places()[g.place].map((x) => x.s)} />}
        </For>
      </div>
    </>
  );
  resized.observe(top);
  resized.observe(bottom);
  return node;
}

// Until the board is onboarded (the `boardOnboarded` setting), it shows this
// instead of its columns: one button opens a Claude Code card that wires its
// own hooks through `tabsh setup`, the other skips it. Either one marks the
// board onboarded.
const BOARD_DOCS = DOCS_URL;

// Opens the setup card: a session whose agent wires tabsh's own hooks by
// following `tabsh setup`'s guide. The board's setup screen and the welcome's
// agents screen both use it. It writes no settings and moves no card — its
// callers do that — and returns null when the card didn't open.
export async function openSetupCard(opts: {
  command: string;
  resume?: string;
  focus: boolean;
}): Promise<Session | null> {
  try {
    return await openTab(
      {
        name: 'Set up tabsh hooks',
        prompt: SETUP_PROMPT,
        command: opts.command,
        ...(opts.resume !== undefined && { resume: opts.resume }),
      },
      opts.focus,
    );
  } catch (err) {
    console.error(err);
    return null;
  }
}

function Onboarding(): JSX.Element {
  const [busy, setBusy] = syncSignal(false);
  async function setUp(): Promise<void> {
    setBusy(true);
    const s = await openSetupCard({ command: DEFAULT_COMMAND, focus: false });
    if (!s) {
      setBusy(false);
      return;
    }
    saveSetting('boardOnboarded', true);
    await setStatus(s, 'in_progress').catch(console.error); // starts its agent; the board stays open
  }
  // The shape of shadcn's Empty: header (icon, title, description), content, link.
  return (
    <div class="board-onboarding flex min-w-0 flex-1 flex-col items-center justify-center gap-4 p-6 text-center text-balance">
      <div class="flex max-w-96 flex-col items-center gap-2">
        <div class="mb-2 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
          {icons.boardOnboarding()}
        </div>
        <h2 class="m-0 text-sm font-medium tracking-tight">Connect your agents</h2>
        <p class="m-0 text-sm/relaxed text-muted-foreground">
          Cards move on their own when your coding agent reports what it is doing. Let Claude Code wire up its own hooks
          to get started.
        </p>
      </div>
      <div class="flex w-full max-w-96 justify-center gap-2">
        <Button size="sm" disabled={busy()} onClick={() => void setUp()}>
          Set up with Claude Code
        </Button>
        <Button variant="outline" size="sm" onClick={() => saveSetting('boardOnboarded', true)}>
          Skip
        </Button>
      </div>
      {/* biome-ignore lint/a11y/noAmbiguousAnchorText: the setup screen's link to the board's docs, under its description */}
      <a
        class="inline-flex h-7 items-center gap-1 px-2.5 text-[.8rem] font-medium text-muted-foreground no-underline underline-offset-4 hover:underline"
        href={BOARD_DOCS}
        target="_blank"
        rel="noopener noreferrer"
      >
        Learn more
        {icons.arrowUpRight()}
      </a>
    </div>
  );
}

// The board's columns: the stages, then Archived (reached from a card's menu
// or by a drop, never by a new card).
const BOARD_COLUMNS: typeof COLUMNS = [...COLUMNS, { status: 'archived', name: 'Archived' }];

export function Board(): JSX.Element {
  const isShown = shown;
  const inDrawer = drawer;
  const ready = onboarded;
  const shape = layout;
  const filter = filterNode;
  const list = sessionList;
  // The cards the filter keeps, each with its card.
  const kept = createMemo(() => {
    const node = filter();
    return list()
      .filter((s) => matches(node, { status: s.card().status, cwd: s.card().cwd, tags: s.tags() }))
      .map((s) => ({ s, card: s.card() }));
  });
  const sessions = createMemo((): Columns => {
    const g = group(kept());
    return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.map((x) => x.s)])) as Columns;
  });
  const places = createMemo(() => focusRegions(kept()));
  // Agent icons count only the cards on show: not those in a folded group.
  agentIcons = createMemo(() => {
    const folded = foldedStatuses(shape(), collapsed());
    return showAgentIcons(kept().flatMap((x) => (folded.has(x.card.status) ? [] : [x.card.agent ?? undefined])));
  });
  // Its parts: the setup screen, Focus, or its columns (keyed by layout too,
  // so switching layouts redraws them).
  const parts = () =>
    ready() ? (shape() === 'focus' ? ['focus'] : BOARD_COLUMNS.map((c) => `${shape()}:${c.status}`)) : ['onboarding'];
  let el!: HTMLElement;
  // Columns replacing the setup screen change the scroll width without resizing the board.
  createEffect(
    () => [ready(), isShown(), shape()],
    () => {
      requestAnimationFrame(updateBoardFades);
    },
  );
  // Each view turn, once the board's and the drawer's changes are on the
  // page: the terminal now in view gets its size and the keyboard. A memo,
  // so a mirror that fires again without a new turn doesn't take the
  // keyboard back.
  const turn = createMemo(viewTurn);
  createEffect(
    turn,
    () =>
      untrack(() => {
        const term = store.active;
        if (!term || (isShown() && !inDrawer())) return;
        for (const shown of onScreen()) sendSize(shown);
        focusAgentSurface(isChatCard(term), term.id, term.term);
      }),
    { defer: true },
  );
  onCleanup(() => resized.unobserve(el));
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: a click on empty space closes the drawer; its own button does from the keyboard
    <section
      ref={(node) => {
        el = node;
        resized.observe(node);
        node.addEventListener('scroll', updateBoardFades, { passive: true });
      }}
      id="board"
      aria-label="Board"
      hidden={!isShown()}
      class={cn(
        'flex min-h-0 min-w-0 flex-1 gap-3 bg-background p-3',
        shape() === 'list'
          ? // Only the board scrolls, vertically; rows fade into the pinned heading.
            'list fade-y flex-col gap-1 overflow-x-hidden overflow-y-auto [--fade-head:3rem] [&.fade-bottom]:[--fade-b:4rem] [&.fade-top]:[--fade-t:2.5rem]'
          : shape() === 'focus'
            ? // The board holds still: its top list and bottom stack scroll.
              'focus flex-col gap-2 overflow-hidden'
            : 'fade-x overflow-x-auto [&.fade-left]:[--fade-l:3rem] [&.fade-right]:[--fade-r:3rem]',
      )}
      // A click on the board's empty space closes the drawer; one on a card
      // opens that card in it instead, and controls keep their own clicks.
      onClick={(e) => {
        if (inDrawer() && !(e.target as Element).closest('.board-card, button, a, input')) {
          go({ drawer: false });
        }
      }}
    >
      <MotionLayer visible={() => isShown() && !drawerExpanded()} layout={shape} filter={filter} list={list} />
      <For each={parts()}>
        {(part) => {
          if (part === 'onboarding') return <Onboarding />;
          if (part === 'focus') return <FocusBoard places={places} />;
          const [kind, status] = part.split(':');
          const c = BOARD_COLUMNS.find((x) => x.status === status) as (typeof COLUMNS)[number];
          return <Column status={c.status} name={c.name} columns={sessions} asList={kind === 'list'} />;
        }}
      </For>
    </section>
  );
}

// On a phone, the board keeps the active terminal in its drawer: a legacy
// terminals link and a board that started without one both get the drawer.
const PHONE_FIX = { view: 'board', drawer: true } as const;

// Once the router has started, and on a turn into phone size, open the active
// terminal's drawer. A board the person closed by hand is left alone after
// startup. The Factory page (F14) opens on its lanes: a factory card opens
// only when the developer picks one.
export function openTerminalOnPhone(): void {
  if (PAGE !== 'board' || !phone.matches) return;
  if (here().view === 'terms' || (!here().drawer && store.active)) go(PHONE_FIX, 'replace');
}

export function initBoard(): void {
  addEventListener(
    'click',
    (e) => {
      if (performance.now() >= swallowClickUntil) return;
      swallowClickUntil = 0;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  onPlace('view', (to) => {
    const fix = to.view === 'terms' && phone.matches ? PHONE_FIX : undefined;
    const board = to.view === 'board' || !!fix;
    if (!board) setDrawerExpanded(false);
    showBoard(board);
    flush(); // the terminals read the board as now shown
    // Board alone parks terminals so a drag that launches an agent does not
    // flood xterm while the cards are on screen.
    syncTerminalVisibility();
    return fix;
  });
  phone.addEventListener('change', openTerminalOnPhone);
  onPlace('drawer', (to) => {
    setDrawer(to.drawer);
    if (!to.drawer) setDrawerExpanded(false);
    else if (reopenExpanded && shown()) setDrawerExpanded(true);
    if (to.drawer || !shown()) setViewTurn({});
    flush(); // the terminals read the drawer as now open or shut
    syncTerminalVisibility();
    return undefined;
  });
  const boardButton = document.getElementById('board-btn') as HTMLButtonElement;
  keyHint(boardButton, 'Board', 'keyToggleBoard');
  boardButton.onclick = () => cycleBoard(); // as its shortcut: columns, list, focus, back from expanded
  initFilter();
  window.addEventListener(
    'keydown',
    (e) => {
      if (PAGE !== 'board' || !matchesKey(e, current.saved.keyToggleBoard) || modalOpen()) return;
      e.preventDefault();
      e.stopPropagation(); // capture phase: keep it away from the terminal
      cycleBoard();
    },
    true,
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (PAGE !== 'board' || !matchesKey(e, current.saved.keyNewCard) || modalOpen()) return;
      e.preventDefault();
      e.stopPropagation(); // capture phase: keep it away from the terminal
      newCard('backlog');
    },
    true,
  );
  onSaved((s) => {
    setOnboarded(s.boardOnboarded); // e.g. the setup screen, once it's dealt with
    setLayout(s.boardLayout);
    if (!s.boardOnboarded) closeFilterMenu();
  });
  setInterval(() => setNow(Math.floor(Date.now() / 1000)), 30_000);
}
