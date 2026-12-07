// The panel: a column of tabs beside the agent, which it never replaces. A
// card's side terminals are its terminal tabs (the daemon's `sides`, so another
// browser's show too); each file it has open is a File tab (kept in this
// browser, tabs.ts). The tab bodies live in a registry by kind, so the
// explorer and pull request tabs add an entry rather than edit this one.
//
// Which tab is selected is part of the place (`panel`, with `term` or `file`);
// the panel step below applies it, and `go()` moves it. Opening a terminal makes
// a side terminal on the daemon, then selects it; opening a file (the router
// step) adds its tab to the card's list as it selects it.

import type { JSX } from '@solidjs/web';
import { createEffect, createMemo, For, untrack } from 'solid-js';
import { api } from '../daemon/client.ts';
import { confirmClose, dirtyFiles, forgetFile, onFileEvents } from '../files/open.tsx';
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
  sessionList,
  setPanelFocused,
  setPanelTerm,
  setPanelTurn,
  store,
} from '../sessions/store.ts';
import { openSession, sideSessions, syncTerminalVisibility, TermHost } from '../sessions/terminal.tsx';
import { narrow } from '../ui/dom.ts';
import { icons } from '../ui/icons.tsx';
import {
  createRegistry,
  fileItems,
  isResolved,
  itemKey,
  menuEntries,
  type PanelItem,
  reconcile,
  tabLabels,
  termItems,
} from './model.ts';
import { addFile, dropFile, filesOf, lastPick, pruneFiles, renameFile, setLastPick } from './tabs.ts';

type Body = (props: { item: PanelItem }) => JSX.Element;
const bodies = createRegistry<Body>();

// A terminal tab's body: the side terminal's own element, never a new one.
function TerminalBody(props: { item: PanelItem }): JSX.Element {
  const s = props.item.kind === 'term' ? findTerm(props.item.id) : undefined;
  return s ? <TermHost session={s} /> : null;
}

// Under 800px the panel is hidden (until phones get a layout of their own).
const [isNarrow, setIsNarrow] = syncSignal(narrow.matches);

// The File tab selected (its path), set by the panel step: the strip follows it.
const [panelFile, setPanelFile] = syncSignal<string | null>(null);

// The panel shows while the active card has tabs, and the window is wide.
const shown = () => !isNarrow() && (active()?.sides().length ?? 0) + filesOf(active()?.id ?? null).length > 0;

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
        class={cn('h-7 max-w-48 flex-none pr-6', { unread: side.unread(), bell: side.bell() }, DOT)}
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
      <TabsTrigger value={key} title={props.path} class="h-7 max-w-48 flex-none pr-6">
        <span class="overflow-hidden text-ellipsis">{props.label}</span>
        <span class="tab-dot text-primary" aria-hidden="true" hidden={!dirty()}>
          ●
        </span>
      </TabsTrigger>
      <Button
        variant="ghost"
        size="icon-xs"
        class="absolute right-0.5 size-5 p-0 opacity-0 group-hover/panel-tab:opacity-100 focus-visible:opacity-100 group-[.selected]/panel-tab:opacity-100"
        aria-label={`Close ${props.label}`}
        onClick={close}
      >
        {icons.close()}
      </Button>
    </div>
  );
}

// The tab to select when `path`'s closes, if it is the selected one: its
// neighbour, to the right first.
function neighbour(card: string, sideIds: readonly string[], path: string): PanelItem | null {
  const items = [...termItems(sideIds), ...fileItems(filesOf(card))];
  const at = items.findIndex((i) => i.kind === 'file' && i.path === path);
  return items[at + 1] ?? items[at - 1] ?? null;
}

// Closes a File tab: asks about its unsaved edits (declining keeps it), drops
// its view and takes it off the card's list. Its comments stay on the card's
// list. When it was the selected tab, the selection moves to a neighbour.
export function closeFileTab(card: string, path: string): void {
  if (!confirmClose(card, path)) return;
  const place = here();
  if (place.tab === card && place.panel === 'file' && place.file === path) {
    const sides =
      sessionList()
        .find((c) => c.id === card)
        ?.sides() ?? [];
    setLastPick(
      card,
      neighbour(
        card,
        sides.map((s) => s.id),
        path,
      ),
    );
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
    const s = panelTerm();
    if (s) return itemKey({ kind: 'term', id: s.id });
    const f = panelFile();
    return f ? itemKey({ kind: 'file', path: f }) : null;
  };
  return (
    <aside
      id="panel"
      aria-label="Panel"
      hidden={!shown()}
      class="flex min-w-0 flex-[0_0_calc(var(--panel-width,.45)*100%)] flex-col border-l border-foreground/10 bg-background max-[799px]:hidden"
    >
      <div class="panel-bar flex h-9 flex-none items-center gap-1 px-1.5">
        <Tabs
          value={selected()}
          // An arrow moves focus along the strip; Enter or Space picks. Picking a
          // terminal takes the keyboard into it, so picking on arrival would end the walk.
          activation="manual"
          onValueChange={(value) => {
            const id = sides().find((s) => itemKey({ kind: 'term', id: s.id }) === value)?.id;
            if (id) return go({ panel: 'term', term: id });
            const path = files().find((p) => itemKey({ kind: 'file', path: p }) === value);
            if (path) go({ panel: 'file', file: path });
          }}
          class="min-w-0 flex-1 gap-0"
        >
          <TabsList variant="line" aria-label="Panel tabs" class="h-8 w-full justify-start gap-0.5 p-0">
            <For each={sides()}>{(side) => <TerminalTab side={side} />}</For>
            <For each={files()}>{(path, i) => <FileTab card={card} path={path} label={labels()[i()] ?? path} />}</For>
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
          xterm and its scrollback outlive a switch of tab or card. The files'
          views (files/pane.tsx) are drawn into #files, one shown. */}
      <div id="panel-body" class="relative min-h-0 flex-1 overflow-hidden">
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
    </aside>
  );
}

// Once the sessions are listed: the files of cards that are gone are forgotten.
const [known, setKnown] = syncSignal(false);
export function restorePanel(): void {
  setKnown(true);
}

// The panel step: the place's selected tab becomes the panel's. A place that
// names no open tab is corrected (an unknown terminal or file, or tabs open and
// none selected, gives way to the card's last selection, else the first tab; no
// tabs closes the panel). A file the place names is added to the card's list
// first: opening it and selecting it are one step. A terminal the user picked,
// a new tab or a click, takes the keyboard; one the panel chose for itself, or
// one a switch of card brings, does not.
export function initPanel(): void {
  bodies.register('term', TerminalBody);
  narrow.addEventListener('change', () => setIsNarrow(narrow.matches));
  // The touch key bar, a drop and a paste go to the terminal with the keyboard.
  document.addEventListener('focusin', (e) =>
    setPanelFocused(e.target instanceof Element && !!e.target.closest('#panel')),
  );
  // What the file step learns: a link's path resolved (its tab keeps its place),
  // or a file that can't be shown (no tab).
  onFileEvents({ resolved: renameFile, dropped: dropFile });

  onPlace('panel', (to, from, _signal, initial) => {
    const card = store.sessions.find((c) => c.id === to.tab) ?? null;
    const sides = card?.sides() ?? [];
    // A relative path is a tab once the daemon resolves it (renameFile); until then it
    // counts as open here.
    const pending = to.panel === 'file' && to.file && !isResolved(to.file) ? to.file : null;
    if (card && to.panel === 'file' && to.file && !pending) addFile(card.id, to.file);
    const files = card ? [...filesOf(card.id)] : [];
    if (pending && !files.includes(pending)) files.push(pending);
    const items = [...termItems(sides.map((s) => s.id)), ...fileItems(files)];
    const fix = reconcile(items, to, card ? lastPick(card.id) : null);
    const want = { ...to, ...fix };
    const side = want.panel === 'term' ? (sides.find((s) => s.id === want.term) ?? null) : null;
    const picked = side !== null && side !== panelTerm() && !fix && !initial && from.tab === to.tab;
    setPanelTerm(side);
    const file = want.panel === 'file' ? want.file : null;
    setPanelFile(file);
    if (card) setLastPick(card.id, side ? { kind: 'term', id: side.id } : file ? { kind: 'file', path: file } : null);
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
  createEffect(
    () => ({
      card: active()?.id ?? null,
      ids: (active()?.sides() ?? []).map((s) => s.id),
      files: filesOf(active()?.id ?? null),
    }),
    ({ card, ids, files }) =>
      untrack(() => {
        const sameCard = card !== null && card === lastCard;
        lastCard = card;
        const place = here();
        if (!sameCard || place.tab !== card) return;
        // A link's path the daemon has not resolved yet is the step's to settle.
        if (place.panel === 'file' && place.file && !isResolved(place.file)) return;
        const fix = reconcile([...termItems(ids), ...fileItems(files)], place, lastPick(card));
        if (fix) go(fix, 'replace');
      }),
  );

  // Cards that are closed take their files with them, once the sessions are known.
  createEffect(
    () => (known() ? sessionList().map((s) => s.id) : null),
    (ids) => {
      if (ids) pruneFiles(ids);
    },
  );
}
