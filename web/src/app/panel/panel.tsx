// The panel: a column of tabs beside the agent, which it never replaces on a
// wide screen. Under 800px there is room for one: the agent, until a panel tab
// is opened, then the panel in its place, with a Back control to the agent. A
// card's side terminals are its terminal tabs (the daemon's `sides`, so another
// browser's show too); each file it has open is a File tab (kept in this
// browser, tabs.ts); the Explorer is one tab per card, the file tree of
// `explorer/`, and so are the Pull requests (any card's, pr.tsx). The tab
// bodies live in a registry by kind, so a kind's feature registers its own.
//
// Which tab is selected is part of the place (`panel`, with `term` or `file`);
// the panel step below applies it, and `go()` moves it. Opening a terminal makes
// a side terminal on the daemon, then selects it; opening a file, the Explorer or
// the Pull request (the router step) adds its tab to the card as it selects it.

import type { JSX } from '@solidjs/web';
import { createEffect, createMemo, For, Show, untrack } from 'solid-js';
import { api, daemonFetch } from '../daemon/client.ts';
import { searchFiles as searchTree, showExplorer } from '../explorer/explorer.ts';
import { opensSearch } from '../explorer/listing.ts';
import { DIVIDER, ExplorerBody } from '../explorer/sidebar.tsx';
import { fileVersion } from '../files/api.ts';
import { confirmClose, dirtyFiles, forgetFile, onFileEvents } from '../files/open.tsx';
import { Button } from '../kit/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../kit/dropdown-menu.tsx';
import { listen } from '../kit/listen.ts';
import { modalOpen } from '../kit/modal.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { Tabs, TabsList, TabsTrigger } from '../kit/tabs.tsx';
import { cn } from '../kit/utils.ts';
import type { PanelKind, Place } from '../nav/place.ts';
import { go, here, navigationType, onPlace } from '../nav/router.ts';
import { clearBell } from '../sessions/bell.ts';
import { KeyBar } from '../sessions/keybar.tsx';
import {
  active,
  closeSession,
  findTerm,
  looked,
  onScreen,
  panelCovers,
  panelOpen,
  panelTerm,
  type Session,
  type SessionInfo,
  sessionList,
  setPanelCovers,
  setPanelFocused,
  setPanelOpenSignal,
  setPanelTerm,
  setPanelTurn,
  setShownTurn,
  store,
} from '../sessions/store.ts';
import { openSession, sideSessions, syncTerminalVisibility, TermHost } from '../sessions/terminal.tsx';
import { matchesKey } from '../settings/keys.ts';
import { current, onApply, saveSetting } from '../settings/settings.ts';
import { narrow } from '../ui/dom.ts';
import { icons } from '../ui/icons.tsx';
import { FileIcon } from './file-icon.tsx';
import {
  createRegistry,
  isResolved,
  isSingleton,
  itemKey,
  menuEntries,
  type PanelItem,
  panelItems,
  prLabel,
  reconcile,
  tabLabels,
} from './model.ts';
import { PrBody, showPr } from './pr.tsx';
import {
  addFile,
  dropFile,
  explorerOf,
  filesOf,
  lastPick,
  prOf,
  pruneFiles,
  renameFile,
  setExplorerOf,
  setLastPick,
  setPrOf,
} from './tabs.ts';
import { pruneViewedCards } from './viewed.ts';

type Body = (props: { item: PanelItem }) => JSX.Element;
const bodies = createRegistry<Body>();

// A terminal tab's body: the side terminal's own element, never a new one.
function TerminalBody(props: { item: PanelItem }): JSX.Element {
  const s = props.item.kind === 'term' ? findTerm(props.item.id) : undefined;
  return s ? <TermHost session={s} /> : null;
}

// The Explorer's body is one element for every card, drawn once (its tree is the
// active card's, explorer/explorer.ts), so its kind is registered with the module.
bodies.register('explorer', ExplorerBody);
// So is the Pull request's: it shows the active card's.
bodies.register('pr', PrBody);

const [isNarrow, setIsNarrow] = syncSignal(narrow.matches);

// Whether the Explorer tab is the selected one, set by the panel step.
const [panelExplorer, setPanelExplorer] = syncSignal(false);

// Whether the Pull request tab is the selected one, set by the panel step.
const [panelPr, setPanelPr] = syncSignal(false);

// The File tab selected (its path), set by the panel step: the strip follows it.
const [panelFile, setPanelFile] = syncSignal<string | null>(null);

// How many tabs the card has open: the Explorer, terminals, files and the Pull request.
const tabCount = (card: string | null): number => {
  const sides = card === null ? 0 : (store.sessions.find((c) => c.id === card)?.sides().length ?? 0);
  return (explorerOf(card) ? 1 : 0) + (prOf(card) ? 1 : 0) + sides + filesOf(card).length;
};

// Paths the daemon just resolved to another name, until the place follows: the tab is
// already under the new name, so a place still on the old one is not a tab that is gone,
// and the file step's own fix moves it (the tab-list effect must not "correct" it first).
const renamed = new Set<string>();

// Whether the page was loaded by a reload (not a link or a typed address).
const reloaded = (): boolean =>
  (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'reload';

// The card the Panel button opened the panel for while it had no tab: its panel lists
// what it can open. Cleared once a tab opens, or another card comes forward.
const [openedEmpty, setOpenedEmpty] = syncSignal<string | null>(null);

// 800px and wider, the panel shows while it is open (the Panel button toggles it) and the
// card has tabs, or the button opened it on this card with none. Under 800px it shows
// while the card has tabs and it has the screen: a phone shows the agent until a tab is opened.
const shown = () => {
  const card = active()?.id ?? null;
  if (isNarrow()) return tabCount(card) > 0 && panelCovers();
  return panelOpen() && (tabCount(card) > 0 || (card !== null && openedEmpty() === card));
};

// The Panel button (800px and wider): hides the panel on screen, or shows it.
function togglePanel(): void {
  if (shown()) {
    setOpenedEmpty(null);
    setOpen(false);
    return;
  }
  const card = active()?.id ?? null;
  if (tabCount(card) === 0) setOpenedEmpty(card);
  setOpen(true);
  syncPanel();
}

// Opens or closes the panel (800px and wider), and saves it. The terminal under it
// attaches or parks as it comes and goes, and the Explorer and Pull request follow.
function setOpen(on: boolean): void {
  if (panelOpen() === on) return;
  setPanelOpenSignal(on);
  if (current.saved.panelOpen !== on) saveSetting('panelOpen', on);
  syncPanel();
}

// What hangs on the panel being on screen: the terminal under it attaches or parks,
// and the Explorer and Pull request follow.
function syncPanel(): void {
  syncTerminalVisibility();
  lookAtScreen();
  showExplorer(panelExplorer() && shown());
  showPr(panelPr() && shown());
}

// Under 800px, whether the panel is on screen in the agent's place.
export const coversAgent = () => isNarrow() && shown();

// What was off screen and is now in view, a terminal swapped in, is looked at:
// its unread and bell marks clear, as a selection's do.
function lookAtScreen(): void {
  for (const s of onScreen()) {
    if (!looked(s)) continue;
    s.setUnread(false);
    clearBell(s);
  }
}

// Gives the screen back to the agent (under 800px). Terminals attach where they
// are on screen, and the agent fits its view again and takes the keyboard.
function showAgent(): void {
  if (!panelCovers()) return;
  setPanelCovers(false);
  syncTerminalVisibility();
  lookAtScreen();
  setShownTurn({});
}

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
  if (!card) return;
  const info = (await api<SessionInfo>('POST', '', { parent: card.id })) as SessionInfo | null;
  if (!info) return;
  openSession(info);
  // Another card came to the front while the shell started: it stays a tab of its own card.
  if (store.active !== card) return;
  // Under 800px the new tab has the screen, as it does beside the agent on a wide one.
  if (narrow.matches) setPanelCovers(true);
  go({ panel: 'term', term: info.id });
}

// A tab that is already open, from the Panel menu under 800px: it has the screen.
function show(side: Session): void {
  const was = panelTerm() === side;
  setPanelCovers(true);
  if (was) {
    syncTerminalVisibility();
    lookAtScreen();
    setPanelTurn({});
  } else {
    go({ panel: 'term', term: side.id });
  }
}

// A File tab that is already open, from the Panel menu under 800px: it has the
// screen. Picking the one selected only brings the panel back.
function showFile(path: string): void {
  const was = panelFile() === path;
  setPanelCovers(true);
  if (was) {
    syncTerminalVisibility();
    lookAtScreen();
  } else {
    go({ panel: 'file', file: path });
  }
}

// Selects the Explorer or Pull request tab, opening it if it is not: one tab per
// card, so picking it again selects the one that is open. Under 800px it has the
// screen, even when it was already the selected tab and the agent had it back.
function openOne(kind: 'explorer' | 'pr'): void {
  const was = kind === 'explorer' ? panelExplorer() : panelPr();
  if (narrow.matches) setPanelCovers(true);
  // Already the selected tab, the place does not move, so the step won't open the panel.
  else if (was) setOpen(true);
  // Already the selected tab, the place does not move: the terminals follow the screen here.
  if (narrow.matches && was) {
    syncTerminalVisibility();
    lookAtScreen();
  }
  go({ panel: kind });
}
const openExplorer = (): void => openOne('explorer');

// Set by openPrTab to the card whose Pull requests tab the next panel step shows;
// any panel step clears it, so one that was overtaken shows nothing later.
let reveal: string | null = null;

// A card's Pull requests tab, opened from outside the panel (a PR badge in a row's
// hovercard): the card comes forward, with `place` (the board's drawer, say), its
// Pull requests tab opens and is selected, and the panel shows it: opened at 800px
// and wider, given the screen under it. The place alone doesn't: the panel step
// opens the panel only for a pick on the card already in front.
export function openPrTab(card: string, place: Partial<Place> = {}): void {
  const at = here();
  if (at.tab === card && at.panel === 'pr') {
    // The card and its tab are already the place: the step won't run for them.
    if (narrow.matches) {
      setPanelCovers(true);
      syncTerminalVisibility();
      lookAtScreen();
    } else setOpen(true);
  } else reveal = card;
  go({ ...place, tab: card, panel: 'pr' });
}

function open(kind: PanelKind): void {
  if (kind === 'term') void addTerminal();
  else if (isSingleton(kind)) openOne(kind);
}

// The palette's and the shortcut's Toggle file explorer: closes the Explorer tab
// while it is on screen, else opens it (or selects it, when it is open behind
// another tab).
export function toggleExplorer(): void {
  const card = active()?.id ?? null;
  if (card && explorerOf(card) && panelExplorer() && shown()) {
    closeExplorerTab(card);
  } else openExplorer();
}

// Search files (its shortcut, the palette's row, `/` on the tab strip): the
// Explorer tab is selected and its search field takes focus, as soon as the
// tree is there.
export function searchFiles(): void {
  searchTree();
  openExplorer();
}

// The dot a tab (or the Panel button) wears for output or a bell it hasn't shown.
const DOT =
  "[&:is(.unread,.bell)]:before:size-[.4rem] [&:is(.unread,.bell)]:before:flex-none [&:is(.unread,.bell)]:before:rounded-full [&:is(.unread,.bell)]:before:bg-muted-foreground [&:is(.unread,.bell)]:before:content-[''] [&.bell]:before:bg-bell";
// The same dot, as a corner mark on the Panel button.
const DOT_ON_BUTTON =
  "after:absolute after:top-1 after:right-1 after:size-1.5 after:rounded-full after:bg-muted-foreground after:content-[''] [&.bell]:after:bg-bell";

const entryIcon = (kind: PanelKind): JSX.Element =>
  kind === 'explorer' ? icons.explorer() : kind === 'pr' ? icons.gitPullRequest() : icons.terminal();

// What a card's panel can open: the same for every card.
const entriesFor = () => menuEntries();

// `tabs`: under 800px the strip is behind the agent, so the Panel button's menu
// lists the open tabs too.
function Entries(props: { tabs?: boolean }): JSX.Element {
  const sides = () => active()?.sides() ?? [];
  const files = () => filesOf(active()?.id ?? null);
  const labels = createMemo(() => tabLabels(files()));
  return (
    <>
      <Show when={props.tabs && isNarrow() && sides().length + files().length > 0}>
        <For each={sides()}>
          {(side) => (
            <DropdownMenuItem onSelect={() => show(side)}>
              {icons.terminal()}
              <span>{side.name()}</span>
            </DropdownMenuItem>
          )}
        </For>
        <For each={files()}>
          {(path, i) => (
            <DropdownMenuItem onSelect={() => showFile(path)}>
              {icons.edit()}
              <span>{labels()[i()] ?? path}</span>
            </DropdownMenuItem>
          )}
        </For>
        <DropdownMenuSeparator />
      </Show>
      {/* Under 800px this menu is how an open tab is reached, the Pull requests too. */}
      <For each={entriesFor()}>
        {(entry) => (
          <DropdownMenuItem onSelect={() => open(entry.kind)}>
            {entryIcon(entry.kind)}
            <span>{entry.label}</span>
          </DropdownMenuItem>
        )}
      </For>
    </>
  );
}

// The Panel button of the tab bar and the drawer bar: 800px and wider it shows and
// hides the panel; under 800px, where the panel takes the agent's place, it is a menu
// of what to open. While the panel is out of sight it wears the dot of a terminal in it.
export function PanelButton(): JSX.Element {
  const dot = () => (shown() ? null : mark());
  return (
    <Show
      when={isNarrow()}
      fallback={
        <Button
          variant="ghost"
          size="icon-sm"
          class={cn('panel-btn relative aria-pressed:bg-muted', dot(), dot() && DOT_ON_BUTTON)}
          aria-label="Panel"
          aria-pressed={shown() ? 'true' : 'false'}
          title={shown() ? 'Hide panel' : 'Show panel'}
          onClick={togglePanel}
        >
          {icons.panel()}
        </Button>
      }
    >
      <PanelMenu dot={dot} />
    </Show>
  );
}

function PanelMenu(props: { dot: () => 'bell' | 'unread' | null }): JSX.Element {
  const dot = props.dot;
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
        <Entries tabs />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// A panel tab, drawn like the terminal strip's (the pill variant): its close button
// in front (shown while hovered or selected), then its icon and name.
const PANEL_TAB = "h-7 max-w-48 flex-none rounded-md pr-2.5 pl-6.5 [&_svg:not([class*='size-'])]:size-3.5";
const TAB_CLOSE =
  'absolute left-1 z-1 size-5 p-0 opacity-0 group-hover/panel-tab:opacity-100 focus-visible:opacity-100 group-[.selected]/panel-tab:opacity-100';

// A terminal's tab: its name, and a close that kills its shell without asking.
function TerminalTab(props: { side: Session }): JSX.Element {
  const side = props.side;
  const selected = () => panelTerm() === side;
  return (
    <div
      class={cn('panel-tab group/panel-tab relative flex flex-none items-center', { selected: selected() })}
      onAuxClick={(e) => e.button === 1 && void closeSession(side)}
    >
      <Button
        variant="ghost"
        size="icon-xs"
        class={TAB_CLOSE}
        aria-label={`Close ${side.name()}`}
        onClick={() => void closeSession(side)}
      >
        {icons.close()}
      </Button>
      <TabsTrigger
        value={itemKey({ kind: 'term', id: side.id })}
        class={cn(PANEL_TAB, { unread: side.unread(), bell: side.bell() }, DOT)}
        // Picking the tab that is already selected gives its terminal the keyboard
        // (a pick of another one does, through the place). Native: it runs before the
        // tab's own focus handling, so the terminal has the last word.
        ref={listen('click', () => selected() && requestAnimationFrame(() => side.term.focus()))}
      >
        {icons.terminal()}
        <span class="overflow-hidden text-ellipsis">{side.name()}</span>
      </TabsTrigger>
    </div>
  );
}

// The Explorer's or the Pull request's tab: one per card, closed without a question (it
// holds no edits).
function OneTab(props: {
  kind: 'explorer' | 'pr';
  label: string;
  // What a screen reader calls it, when the label is not its name (a pull request's number).
  name?: string;
  selected: () => boolean;
  close: () => void;
}): JSX.Element {
  return (
    <div
      class={cn('panel-tab group/panel-tab relative flex flex-none items-center', { selected: props.selected() })}
      onAuxClick={(e) => e.button === 1 && props.close()}
    >
      <Button
        variant="ghost"
        size="icon-xs"
        class={TAB_CLOSE}
        aria-label={`Close ${props.name ?? props.label}`}
        onClick={props.close}
      >
        {icons.close()}
      </Button>
      <TabsTrigger value={itemKey({ kind: props.kind })} aria-label={props.name} class={PANEL_TAB}>
        {props.kind === 'explorer' ? icons.explorer() : icons.gitPullRequest()}
        <span class="overflow-hidden text-ellipsis">{props.label}</span>
      </TabsTrigger>
    </div>
  );
}

// A File tab: the file's name, a dot while it has unsaved edits, and a close
// that asks about those edits first.
function FileTab(props: { card: () => string | null; path: string; label: string }): JSX.Element {
  const key = itemKey({ kind: 'file', path: props.path });
  const selected = () => panelFile() === props.path;
  const dirty = () => dirtyFiles().has(`${props.card()}\0${props.path}`);
  const close = () => {
    const card = props.card();
    if (card) closeFileTab(card, props.path);
  };
  return (
    <div
      class={cn('panel-tab group/panel-tab relative flex flex-none items-center', { selected: selected() })}
      onAuxClick={(e) => e.button === 1 && close()}
    >
      <Button variant="ghost" size="icon-xs" class={TAB_CLOSE} aria-label={`Close ${props.label}`} onClick={close}>
        {icons.close()}
      </Button>
      <TabsTrigger value={key} title={props.path} class={PANEL_TAB}>
        <FileIcon path={props.path} />
        <span class="overflow-hidden text-ellipsis">{props.label}</span>
        <span class="tab-dot text-primary" aria-hidden="true" hidden={!dirty()}>
          ●
        </span>
      </TabsTrigger>
    </div>
  );
}

const sideIdsOf = (card: string): string[] =>
  (
    sessionList()
      .find((c) => c.id === card)
      ?.sides() ?? []
  ).map((s) => s.id);

// The tab to select when the tab keyed `key` closes, if it is the selected one:
// its neighbour, to the right first.
function neighbour(card: string, key: string): PanelItem | null {
  const items = panelItems(explorerOf(card), sideIdsOf(card), filesOf(card), prOf(card));
  const at = items.findIndex((i) => itemKey(i) === key);
  return items[at + 1] ?? items[at - 1] ?? null;
}

// Closes the Explorer tab (no question: it holds no edits). When it was the
// selected tab, the selection moves to a neighbour; its socket closes with it.
export function closeExplorerTab(card: string): void {
  const place = here();
  if (place.tab === card && place.panel === 'explorer') {
    setLastPick(card, neighbour(card, itemKey({ kind: 'explorer' })));
  }
  setExplorerOf(card, false);
}

// Closes the Pull request tab, as the Explorer's: no question, and a neighbour takes the selection.
export function closePrTab(card: string): void {
  const place = here();
  if (place.tab === card && place.panel === 'pr') setLastPick(card, neighbour(card, itemKey({ kind: 'pr' })));
  setPrOf(card, false);
}

// Closes a File tab: asks about its unsaved edits (declining keeps it), drops
// its view and takes it off the card's list. Its comments stay on the card's
// list. When it was the selected tab, the selection moves to a neighbour.
export function closeFileTab(card: string, path: string): void {
  if (!confirmClose(card, path)) return;
  const place = here();
  if (place.tab === card && place.panel === 'file' && place.file === path) {
    setLastPick(card, neighbour(card, itemKey({ kind: 'file', path })));
  }
  forgetFile(card, path);
  dropFile(card, path);
}

// The palette's Close file: the selected File tab.
export function closeSelectedFile(): void {
  const { tab, panel, file } = here();
  if (tab && panel === 'file' && file) closeFileTab(tab, file);
}

export function Panel(): JSX.Element {
  const sides = createMemo<Session[]>(() => active()?.sides() ?? []);
  const all = createMemo<Session[]>((prev) => sideSessions(prev ?? []));
  const files = createMemo<readonly string[]>(() => filesOf(active()?.id ?? null));
  const labels = createMemo(() => tabLabels(files()));
  const card = () => active()?.id ?? null;
  const selected = () => {
    if (panelExplorer()) return itemKey({ kind: 'explorer' });
    if (panelPr()) return itemKey({ kind: 'pr' });
    const s = panelTerm();
    if (s) return itemKey({ kind: 'term', id: s.id });
    const f = panelFile();
    return f ? itemKey({ kind: 'file', path: f }) : null;
  };
  return (
    <>
      <div id="panel-divider" class={cn(DIVIDER, 'max-[799px]:hidden')} hidden={!shown()} title="Drag to resize" />
      {/* The share the divider sets (panelWidth) of the workspace; past what leaves the
          agent 20rem (and the divider's pixel) it gives way, so the agent never goes under.
          It also shrinks: the agent's min width (ui/app.tsx) holds, and the panel is what yields. */}
      <aside
        id="panel"
        aria-label="Panel"
        hidden={!shown()}
        class="flex min-w-0 flex-[0_1_min(calc(var(--panel-width,.45)*100%),max(0px,calc(100%_-_20rem_-_1px)))] flex-col bg-background max-[799px]:flex-[1_1_100%] pointer-coarse:[body:has(.term_.xterm-helper-textarea:focus)_&]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))]"
      >
        <div class="panel-bar flex h-[2.625rem] flex-none items-center gap-1 px-1.5 pointer-coarse:h-11">
          {/* Under 800px the panel has the screen: this returns to the agent. */}
          <Button
            variant="ghost"
            size="icon-sm"
            class="flex-none min-[800px]:hidden pointer-coarse:size-11"
            aria-label="Back to agent"
            title="Back to agent"
            onClick={showAgent}
          >
            {icons.back()}
          </Button>
          <Tabs
            value={selected()}
            // An arrow moves focus along the strip; Enter or Space picks. Picking a
            // terminal takes the keyboard into it, so picking on arrival would end the walk.
            activation="manual"
            onValueChange={(value) => {
              if (value === itemKey({ kind: 'explorer' })) return go({ panel: 'explorer' });
              if (value === itemKey({ kind: 'pr' })) return go({ panel: 'pr' });
              const id = sides().find((s) => itemKey({ kind: 'term', id: s.id }) === value)?.id;
              if (id) return go({ panel: 'term', term: id });
              const path = files().find((p) => itemKey({ kind: 'file', path: p }) === value);
              if (path) go({ panel: 'file', file: path });
            }}
            class="min-w-0 flex-1 gap-0"
          >
            {/* Many tabs scroll the strip sideways: each keeps its width, and the arrow
              keys bring the focused one into view. */}
            <TabsList
              variant="pill"
              aria-label="Panel tabs"
              // A mouse wheel, which turns up and down, walks the strip sideways.
              ref={listen('wheel', (e) => {
                const strip = e.currentTarget as HTMLElement;
                if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || strip.scrollWidth <= strip.clientWidth) return;
                e.preventDefault();
                strip.scrollLeft += e.deltaY;
              })}
              class="h-8 w-full justify-start gap-1 overflow-x-auto overflow-y-hidden p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <Show when={explorerOf(card())}>
                <OneTab
                  kind="explorer"
                  label="Explorer"
                  selected={panelExplorer}
                  close={() => {
                    const id = card();
                    if (id) closeExplorerTab(id);
                  }}
                />
              </Show>
              <For each={sides()}>{(side) => <TerminalTab side={side} />}</For>
              <For each={files()}>{(path, i) => <FileTab card={card} path={path} label={labels()[i()] ?? path} />}</For>
              <Show when={prOf(card())}>
                <OneTab
                  kind="pr"
                  label={prLabel(active()?.card().prs ?? [])}
                  name={prLabel(active()?.card().prs ?? []).replace(/^#/, 'Pull request #')}
                  selected={panelPr}
                  close={() => {
                    const id = card();
                    if (id) closePrTab(id);
                  }}
                />
              </Show>
            </TabsList>
          </Tabs>
          {/* With no tab open, the panel body offers the same entries. */}
          <Show when={tabCount(card()) > 0}>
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
          </Show>
        </div>
        {/* Every card's terminals stay here, hidden but for the selected one, so
          xterm and its scrollback outlive a switch of tab or card. The Explorer's
          tree is one, the active card's, and the files' views (files/pane.tsx)
          are drawn into #files, one shown. */}
        <div id="panel-body" class="relative min-h-0 flex-1 overflow-hidden">
          {/* Open with no tab: what it can open, one under another. */}
          <Show when={tabCount(card()) === 0}>
            <nav
              aria-label="Open in panel"
              class="panel-empty absolute inset-0 flex flex-col items-center justify-center gap-2 p-2"
            >
              <For each={entriesFor()}>
                {(entry) => (
                  <Button
                    variant="outline"
                    size="sm"
                    class="h-8 w-44 justify-start gap-2 px-3 font-normal"
                    onClick={() => open(entry.kind)}
                  >
                    {entryIcon(entry.kind)}
                    {entry.label}
                  </Button>
                )}
              </For>
            </nav>
          </Show>
          {(() => {
            const Explorer = bodies.get('explorer');
            return Explorer ? <Explorer item={{ kind: 'explorer' }} /> : null;
          })()}
          {(() => {
            const Pr = bodies.get('pr');
            return Pr ? <Pr item={{ kind: 'pr' }} /> : null;
          })()}
          <For each={all()}>
            {(s) => {
              const Tab = bodies.get('term');
              return Tab ? <Tab item={{ kind: 'term', id: s.id }} /> : null;
            }}
          </For>
          <section
            id="files"
            aria-label="File"
            tabindex="-1"
            class="absolute inset-0 flex flex-col bg-background focus:outline-none"
            hidden={panelFile() === null}
          />
        </div>
        <KeyBar under="panel" />
      </aside>
    </>
  );
}

// Once the sessions are listed: the files of cards that are gone are forgotten.
const [known, setKnown] = syncSignal(false);
export function restorePanel(): void {
  setKnown(true);
}

// The cards whose remembered files have been looked for on disk (once, as the card
// first comes to the front after a load).
const checked = new Set<string>();

// A reload brings back a card's files, and one of them may be gone from disk since: it
// is dropped (the daemon answers 404; any other answer keeps it). The selected file is
// the file step's to find out (it loads it), and one the user has selected since the
// question was asked stays for the same reason. A daemon that can't be asked is asked
// again at the card's next panel step.
function dropMissingFiles(card: string, selected: string | null): void {
  if (checked.has(card)) return;
  checked.add(card);
  for (const path of filesOf(card)) {
    if (path === selected || !isResolved(path)) continue;
    fileVersion(daemonFetch, card, path)
      .then((version) => {
        if (version === null && here().file !== path) dropFile(card, path);
      })
      .catch(() => checked.delete(card));
  }
}

// The panel step: the place's selected tab becomes the panel's. A place that
// names no open tab is corrected (an unknown terminal or file, or tabs open and
// none selected, gives way to the card's last selection, else the first tab; no
// tabs closes the panel). A file, the Explorer, or the Pull requests (any
// card's) the place names is opened for the card first: opening it and
// selecting it are one step. A terminal the user picked,
// a new tab or a click, takes the keyboard; one the panel chose for itself, or
// one a switch of card brings, does not.
export function initPanel(): void {
  bodies.register('term', TerminalBody);
  onApply((s) => setOpen(s.panelOpen));
  narrow.addEventListener('change', () => setIsNarrow(narrow.matches));
  // The touch key bar, a drop and a paste go to the terminal with the keyboard.
  document.addEventListener('focusin', (e) =>
    setPanelFocused(e.target instanceof Element && !!e.target.closest('#panel')),
  );
  // What the file step learns: a link's path resolved (its tab keeps its place),
  // or a file that can't be shown (no tab).
  // A page on its way out (a reload) has its file requests cut off: that is no word on the
  // file, and the card's tabs, kept for the page that comes next, stay as they were.
  let leaving = false;
  addEventListener('pagehide', () => {
    leaving = true;
  });
  addEventListener('pageshow', () => {
    leaving = false;
  });
  onFileEvents({
    resolved: (card, from, to) => {
      renamed.add(from);
      renameFile(card, from, to);
    },
    dropped: (card, path) => {
      if (!leaving) dropFile(card, path);
    },
  });
  // `/` on the tab strip (a tab has focus, say after a click) is Search files, as it is in the tree.
  document.addEventListener('keydown', (e) => {
    if (!opensSearch(e, false) || !(e.target instanceof Element) || !e.target.closest('[aria-label="Panel tabs"]'))
      return;
    e.preventDefault();
    searchFiles();
  });
  // The Explorer's shortcuts. Capture phase: keep them away from the terminal.
  window.addEventListener(
    'keydown',
    (e) => {
      const toggle = matchesKey(e, current.saved.keyToggleExplorer);
      if ((!toggle && !matchesKey(e, current.saved.keySearchFiles)) || modalOpen()) return;
      e.preventDefault();
      e.stopPropagation();
      if (toggle) toggleExplorer();
      else searchFiles();
    },
    true,
  );

  onPlace('panel', (to, from, _signal, initial) => {
    for (const old of renamed) if (to.file !== old) renamed.delete(old);
    const card = store.sessions.find((c) => c.id === to.tab) ?? null;
    const sides = card?.sides() ?? [];
    // A relative path is a tab once the daemon resolves it (renameFile); until then it
    // counts as open here.
    const pending = to.panel === 'file' && to.file && !isResolved(to.file) ? to.file : null;
    if (card) dropMissingFiles(card.id, to.panel === 'file' ? to.file : null);
    if (card && to.panel === 'file' && to.file && !pending) addFile(card.id, to.file);
    if (card && to.panel === 'explorer') setExplorerOf(card.id, true);
    if (card && to.panel === 'pr') setPrOf(card.id, true);
    const files = card ? [...filesOf(card.id)] : [];
    if (pending && !files.includes(pending)) files.push(pending);
    const items = panelItems(
      card ? explorerOf(card.id) : false,
      sides.map((s) => s.id),
      files,
      card ? prOf(card.id) : false,
    );
    const fix = reconcile(items, to, card ? lastPick(card.id) : null);
    const want = { ...to, ...fix };
    const side = want.panel === 'term' ? (sides.find((s) => s.id === want.term) ?? null) : null;
    const picked = side !== null && side !== panelTerm() && !fix && !initial && from.tab === to.tab;
    // Under 800px the panel gives the screen back to the agent when it has no
    // tab to show, and when another card comes forward.
    if (want.panel === null || from.tab !== to.tab) showAgent();
    const file = want.panel === 'file' ? want.file : null;
    // A file opened under 800px (a clicked path, the explorer) has the screen, as
    // a new terminal does.
    if (file && narrow.matches && !initial && !fix && from.tab === to.tab && from.file !== file) setPanelCovers(true);
    // The Explorer or the Pull request opened under 800px (the palette, the shortcut) has the screen too.
    if (
      (want.panel === 'explorer' || want.panel === 'pr') &&
      narrow.matches &&
      !initial &&
      !fix &&
      from.tab === to.tab &&
      from.panel !== want.panel
    ) {
      setPanelCovers(true);
    }
    setPanelTerm(side);
    setPanelFile(file);
    setPanelExplorer(want.panel === 'explorer');
    setPanelPr(want.panel === 'pr');
    // 800px and wider, a tab the user picks or opens on the card in front opens the panel
    // (a push: not a correction, a switch of card or Back). So does a link that names one,
    // as the page loads; a reload keeps the panel as it was saved. After the selection
    // above, so only what comes on screen counts as looked at.
    const userPick =
      !initial &&
      navigationType() === 'push' &&
      from.tab === to.tab &&
      (from.panel !== want.panel || from.term !== want.term || from.file !== want.file);
    const linked = initial && to.panel !== null && !reloaded();
    if (!narrow.matches && !fix && want.panel !== null && (userPick || linked)) setOpen(true);
    // openPrTab asked for the tab on screen, whichever card was in front.
    if (reveal !== null) {
      const asked = reveal;
      reveal = null;
      if (to.tab === asked && want.panel === 'pr' && !fix && !initial) {
        if (narrow.matches) setPanelCovers(true);
        else setOpen(true);
      }
    }
    showExplorer(want.panel === 'explorer' && shown());
    showPr(want.panel === 'pr' && shown());
    if (card) {
      const pick: PanelItem | null = side
        ? { kind: 'term', id: side.id }
        : file
          ? { kind: 'file', path: file }
          : want.panel === 'explorer' || want.panel === 'pr'
            ? { kind: want.panel }
            : null;
      setLastPick(card.id, pick);
    }
    if (side && looked(side)) {
      side.setUnread(false);
      clearBell(side);
    }
    // The socket follows the terminal on screen.
    syncTerminalVisibility();
    if (picked) setPanelTurn({});
    return fix;
  });

  // The card's side terminals or files change (made, closed or exited here, or
  // made in another browser): the selection follows. A switch of card is the step's.
  let lastCard: string | null = null;
  let lastCount = 0;
  createEffect(
    () => ({
      card: active()?.id ?? null,
      ids: (active()?.sides() ?? []).map((s) => s.id),
      files: filesOf(active()?.id ?? null),
      explorer: explorerOf(active()?.id ?? null),
      pr: prOf(active()?.id ?? null),
    }),
    ({ card, ids, files, explorer, pr }) =>
      untrack(() => {
        const sameCard = card !== null && card === lastCard;
        lastCard = card;
        const count = tabCount(card);
        // A tab opened: the panel is no longer the empty one the button opened, so the
        // last tab closing hides it again. Another card forward: the same.
        if (count > 0 || !sameCard) setOpenedEmpty(null);
        // 800px and wider, the card's last tab closing hides the panel (shown() follows):
        // the terminals under it park.
        if (sameCard && lastCount > 0 && count === 0) syncPanel();
        lastCount = count;
        const place = here();
        if (!sameCard || place.tab !== card) return;
        // A link's path the daemon has not resolved yet is the step's to settle.
        if (place.panel === 'file' && place.file && !isResolved(place.file)) return;
        if (place.panel === 'file' && place.file && renamed.has(place.file)) return;
        const fix = reconcile(panelItems(explorer, ids, files, pr), place, lastPick(card));
        if (fix) go(fix, 'replace');
      }),
  );

  // The Explorer's tree is on screen while its tab is selected in a panel that shows: the panel
  // gives the screen back to the agent (under 800px), or its last tab closes, without a step.
  createEffect(
    () => panelExplorer() && shown(),
    (on) => showExplorer(on),
  );

  // The Pull request's body is on screen while its tab is selected in a panel that shows.
  createEffect(
    () => panelPr() && shown(),
    (on) => showPr(on),
  );

  // Cards that are closed take their files and Viewed ticks with them, once the sessions are known.
  createEffect(
    () => (known() ? sessionList().map((s) => s.id) : null),
    (ids) => {
      if (!ids) return;
      pruneFiles(ids);
      pruneViewedCards(ids);
    },
  );
}
