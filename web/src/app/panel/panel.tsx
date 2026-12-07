// The panel: a column of tabs beside the agent, which it never replaces. A
// card's side terminals are its terminal tabs (the daemon's `sides`, so another
// browser's show too). The tab bodies live in a registry by kind, so the files,
// explorer and pull request tabs add an entry rather than edit this one.
//
// Which tab is selected is part of the place (`panel`, with `term`); the panel
// step below applies it, and `go()` moves it. Opening a terminal makes a side
// terminal on the daemon, then selects it.

import type { JSX } from '@solidjs/web';
import { createEffect, createMemo, For, untrack } from 'solid-js';
import { api } from '../daemon/client.ts';
import { DIVIDER } from '../explorer/sidebar.tsx';
import { Button } from '../kit/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../kit/dropdown-menu.tsx';
import { listen } from '../kit/listen.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { Tabs, TabsList, TabsTrigger } from '../kit/tabs.tsx';
import { cn } from '../kit/utils.ts';
import type { PanelKind } from '../nav/place.ts';
import { go, here, onPlace } from '../nav/router.ts';
import { clearBell } from '../sessions/bell.ts';
import {
  active,
  closeSession,
  findTerm,
  looked,
  panelTerm,
  type Session,
  type SessionInfo,
  setPanelFocused,
  setPanelTerm,
  setPanelTurn,
  store,
} from '../sessions/store.ts';
import { openSession, sideSessions, syncTerminalVisibility, TermHost } from '../sessions/terminal.tsx';
import { narrow } from '../ui/dom.ts';
import { icons } from '../ui/icons.tsx';
import { createRegistry, itemKey, menuEntries, type PanelItem, reconcile, termItems } from './model.ts';

type Body = (props: { item: PanelItem }) => JSX.Element;
const bodies = createRegistry<Body>();

// A terminal tab's body: the side terminal's own element, never a new one.
function TerminalBody(props: { item: PanelItem }): JSX.Element {
  const s = findTerm(props.item.id);
  return s ? <TermHost session={s} /> : null;
}

// Under 800px the panel is hidden (until phones get a layout of their own).
const [isNarrow, setIsNarrow] = syncSignal(narrow.matches);

// The panel shows while the active card has tabs, and the window is wide.
const shown = () => !isNarrow() && (active()?.sides().length ?? 0) > 0;

// A bell or unread output on a terminal tab of the active card, for the Panel
// button to wear while the panel is out of sight.
function mark(): 'bell' | 'unread' | null {
  const sides = active()?.sides() ?? [];
  if (sides.some((s) => s.bell())) return 'bell';
  return sides.some((s) => s.unread()) ? 'unread' : null;
}

// A new terminal in the active card's folder, then its tab, selected.
async function addTerminal(): Promise<void> {
  const card = store.active;
  // Under 800px the panel is hidden: a shell nobody can see is not started.
  if (!card || narrow.matches) return;
  const info = (await api<SessionInfo>('POST', '', { parent: card.id })) as SessionInfo | null;
  if (!info) return;
  openSession(info);
  // Another card came to the front while the shell started: it stays a tab of its own card.
  if (store.active === card) go({ panel: 'term', term: info.id });
}

function open(kind: PanelKind): void {
  if (kind === 'term') void addTerminal();
}

// The dot a tab (or the Panel button) wears for output or a bell it hasn't shown.
const DOT =
  "[&:is(.unread,.bell)]:before:size-[.4rem] [&:is(.unread,.bell)]:before:flex-none [&:is(.unread,.bell)]:before:rounded-full [&:is(.unread,.bell)]:before:bg-muted-foreground [&:is(.unread,.bell)]:before:content-[''] [&.bell]:before:bg-bell";
// The same dot, as a corner mark on the Panel button.
const DOT_ON_BUTTON =
  "after:absolute after:top-1 after:right-1 after:size-1.5 after:rounded-full after:bg-muted-foreground after:content-[''] [&.bell]:after:bg-bell";

function Entries(): JSX.Element {
  return (
    <For each={menuEntries()}>
      {(entry) => (
        <DropdownMenuItem onSelect={() => open(entry.kind)}>
          {icons.terminal()}
          <span>{entry.label}</span>
        </DropdownMenuItem>
      )}
    </For>
  );
}

// The Panel button of the tab bar and the drawer bar: a menu of what to open.
// While the panel is out of sight it wears the dot of a terminal in it.
export function PanelButton(): JSX.Element {
  const dot = () => (shown() ? null : mark());
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={(trigger) => (
          <Button
            {...trigger}
            variant="ghost"
            size="icon-sm"
            class={cn('panel-btn relative', dot(), dot() && DOT_ON_BUTTON)}
            aria-label="Panel"
            title="Panel"
          >
            {icons.panel()}
          </Button>
        )}
      />
      <DropdownMenuContent aria-label="Panel" side="bottom" align="end" class="min-w-40">
        <Entries />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// A terminal's tab: its name, and a close that kills its shell without asking.
function TerminalTab(props: { side: Session }): JSX.Element {
  const side = props.side;
  const selected = () => panelTerm() === side;
  return (
    <div
      class={cn('panel-tab group/panel-tab relative flex flex-none items-center', { selected: selected() })}
      onAuxClick={(e) => e.button === 1 && void closeSession(side)}
    >
      <TabsTrigger
        value={itemKey({ kind: 'term', id: side.id })}
        // The selected mark sits on the tab's own edge: the strip scrolls, so it would be cut off below.
        class={cn(
          'h-7 max-w-48 flex-none pr-6 group-data-[orientation=horizontal]/tabs:after:bottom-0',
          { unread: side.unread(), bell: side.bell() },
          DOT,
        )}
        // Picking the tab that is already selected gives its terminal the keyboard
        // (a pick of another one does, through the place). Native: it runs before the
        // tab's own focus handling, so the terminal has the last word.
        ref={listen('click', () => selected() && requestAnimationFrame(() => side.term.focus()))}
      >
        <span class="overflow-hidden text-ellipsis">{side.name()}</span>
      </TabsTrigger>
      <Button
        variant="ghost"
        size="icon-xs"
        class="absolute right-0.5 size-5 p-0 opacity-0 group-hover/panel-tab:opacity-100 focus-visible:opacity-100 group-[.selected]/panel-tab:opacity-100"
        aria-label={`Close ${side.name()}`}
        onClick={() => void closeSession(side)}
      >
        {icons.close()}
      </Button>
    </div>
  );
}

export function Panel(): JSX.Element {
  const sides = createMemo<Session[]>(() => active()?.sides() ?? []);
  const all = createMemo<Session[]>((prev) => sideSessions(prev ?? []));
  const selected = () => {
    const s = panelTerm();
    return s ? itemKey({ kind: 'term', id: s.id }) : null;
  };
  return (
    <>
      <div
        id="panel-divider"
        class={cn(DIVIDER, 'bg-foreground/10 max-[799px]:hidden')}
        hidden={!shown()}
        title="Drag to resize"
      />
      {/* The share the divider sets (panelWidth) of the workspace; past what leaves the
          agent 20rem (and the divider's pixel) it gives way, so the agent never goes under.
          It also shrinks, for when the file pane or the explorer sit beside it too:
          the agent's min width (ui/app.tsx) holds, and the panel is what yields. */}
      <aside
        id="panel"
        aria-label="Panel"
        hidden={!shown()}
        class="flex min-w-0 flex-[0_1_min(calc(var(--panel-width,.45)*100%),max(0px,calc(100%_-_20rem_-_1px)))] flex-col bg-background max-[799px]:hidden"
      >
        <div class="panel-bar flex h-9 flex-none items-center gap-1 px-1.5">
          <Tabs
            value={selected()}
            // An arrow moves focus along the strip; Enter or Space picks. Picking a
            // terminal takes the keyboard into it, so picking on arrival would end the walk.
            activation="manual"
            onValueChange={(value) => {
              const id = sides().find((s) => itemKey({ kind: 'term', id: s.id }) === value)?.id;
              if (id) go({ panel: 'term', term: id });
            }}
            class="min-w-0 flex-1 gap-0"
          >
            {/* Many tabs scroll the strip sideways: each keeps its width, and the arrow
              keys bring the focused one into view. */}
            <TabsList
              variant="line"
              aria-label="Panel tabs"
              // A mouse wheel, which turns up and down, walks the strip sideways.
              ref={listen('wheel', (e) => {
                const strip = e.currentTarget as HTMLElement;
                if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || strip.scrollWidth <= strip.clientWidth) return;
                e.preventDefault();
                strip.scrollLeft += e.deltaY;
              })}
              class="h-8 w-full justify-start gap-0.5 overflow-x-auto overflow-y-hidden p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <For each={sides()}>{(side) => <TerminalTab side={side} />}</For>
            </TabsList>
          </Tabs>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={(trigger) => (
                <Button
                  {...trigger}
                  variant="ghost"
                  size="icon-xs"
                  class="flex-none"
                  aria-label="Add panel tab"
                  title="Add panel tab"
                >
                  {icons.plus()}
                </Button>
              )}
            />
            <DropdownMenuContent aria-label="Panel" side="bottom" align="end" class="min-w-40">
              <Entries />
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {/* Every card's terminals stay here, hidden but for the selected one, so
          xterm and its scrollback outlive a switch of tab or card. */}
        <div id="panel-body" class="relative min-h-0 flex-1 overflow-hidden">
          <For each={all()}>
            {(s) => {
              const Tab = bodies.get('term');
              return Tab ? <Tab item={{ kind: 'term', id: s.id }} /> : null;
            }}
          </For>
        </div>
      </aside>
    </>
  );
}

// The panel step: the place's selected tab becomes the panel's terminal. A
// place that names no open tab is corrected (an unknown id, or tabs open and
// none selected, gives way to the first; no tabs closes the panel). A terminal
// the user picked, a new tab or a click, takes the keyboard; one the panel
// chose for itself, or one a switch of card brings, does not.
export function initPanel(): void {
  bodies.register('term', TerminalBody);
  narrow.addEventListener('change', () => setIsNarrow(narrow.matches));
  // The touch key bar, a drop and a paste go to the terminal with the keyboard.
  document.addEventListener('focusin', (e) =>
    setPanelFocused(e.target instanceof Element && !!e.target.closest('#panel')),
  );

  onPlace('panel', (to, from, _signal, initial) => {
    const card = store.sessions.find((c) => c.id === to.tab) ?? null;
    const sides = card?.sides() ?? [];
    const fix = reconcile(termItems(sides.map((s) => s.id)), to);
    const want = fix ?? to;
    const side = want.panel === 'term' ? (sides.find((s) => s.id === want.term) ?? null) : null;
    const picked = side !== null && side !== panelTerm() && !fix && !initial && from.tab === to.tab;
    setPanelTerm(side);
    if (side && looked(side)) {
      side.setUnread(false);
      clearBell(side);
    }
    // The socket follows the terminal on screen.
    syncTerminalVisibility();
    if (picked) setPanelTurn({});
    return fix;
  });

  // The card's side terminals change (made, closed or exited here, or made in
  // another browser): the selection follows. A switch of card is the step's.
  let lastCard: string | null = null;
  createEffect(
    () => ({ card: active()?.id ?? null, ids: (active()?.sides() ?? []).map((s) => s.id) }),
    ({ card, ids }) =>
      untrack(() => {
        const sameCard = card !== null && card === lastCard;
        lastCard = card;
        const place = here();
        if (!sameCard || place.tab !== card) return;
        const fix = reconcile(termItems(ids), place);
        if (fix) go(fix, 'replace');
      }),
  );
}
