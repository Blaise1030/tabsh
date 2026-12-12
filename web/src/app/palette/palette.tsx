// The command palette, Solid UI's Command in a Solid UI Dialog: settings with
// live preview, recording a keybinding, editing a text (agent providers). The
// palette filters its own rows (palette/search.ts), for the `>` prefix.
// `init.ts` loads this the first time the palette opens, and holds the
// keybindings that open it and switch tabs, and the settings button.
import type { JSX } from '@solidjs/web';
import { createMemo, For, flush, Show } from 'solid-js';
import { activeViewId, applyView, boardViews } from '../board/filter-menu.tsx';
import { setBoardLayout, toggleBoard } from '../board/view.tsx';
import { focusAgentSurface } from '../chat/deliver.ts';
import { daemonFetch } from '../daemon/client.ts';
import { closeFactory, openFactory } from '../factory/state.ts';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from '../kit/command.tsx';
import { Dialog, DialogContent, DialogTitle } from '../kit/dialog.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { back, backPastPalette, go, here, isLeavingPalette, isPaletteEntry } from '../nav/router.ts';
import { closeSelectedFile, searchFiles, toggleExplorer } from '../panel/panel.tsx';
import { tailscaleDownloadLink } from '../remote/model.ts';
import {
  addRemoteDevice,
  forgetRemote,
  loadRemote,
  onRemoteChange,
  remoteView,
  revokeRemoteDevice,
  toggleSharing,
} from '../remote/share.ts';
import { isChatCard, mode, store } from '../sessions/store.ts';
import { renameSession } from '../sessions/tabs.ts';
import { comboFromEvent, comboProblem, type KeyId } from '../settings/keys.ts';
import type { Settings } from '../settings/schema.ts';
import { applySettings, current, saveSetting, setPreviewing } from '../settings/settings.ts';
import { previewChime } from '../sound/chime.ts';
import { previewSound } from '../sound/packs.ts';
import { aboutRows, loadAbout } from '../ui/about.ts';
import { isMac } from '../ui/dom.ts';
import { icons } from '../ui/icons.tsx';
import { type Performance, performanceRows } from '../ui/performance.ts';
import { showWelcome } from '../welcome/welcome.ts';
import { visits } from './init.ts';
import { type PaletteItem, type PaletteSession, pages, type TextEdit } from './pages.ts';
import { itemMatches, parseQuery, recentFirst, sessionMatches } from './search.ts';

const paletteInput = () => document.getElementById('palette-input') as HTMLInputElement;
// The page shown, or null while closed. Only the palette step assigns it.
export const [page, setPage] = syncSignal<string | null>(null);
// Whether the dialog is open: `opened` at once, `isOpen` for the dialog.
let opened = false;
const [isOpen, setIsOpen] = syncSignal(false);
let recording: KeyId | null = null; // the keybinding the next key press sets
let editing: TextEdit | null = null; // the text the input holds instead of a search
// While a text is edited the rows are out of the way.
const [listHidden, setListHidden] = syncSignal(false);
const [query, setQuery] = syncSignal('');
const [placeholder, setPlaceholder] = syncSignal('');
// The highlighted row's id: Enter runs it, and a setting there is previewed.
const [highlight, setHighlight] = syncSignal<string | null>(null);
let performanceView: [string, string][] | null = null;

async function loadPerformance(): Promise<void> {
  const info: Performance | null = await daemonFetch('/api/performance')
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
  performanceView = info ? performanceRows(info) : [];
}

// The cards the root page lists, most recent first; archived ones last.
function paletteSessions(): PaletteSession[] {
  const cards = store.sessions
    .filter((s) => !s.leaving())
    .map((s) => ({ s, id: s.id, statusAt: s.card().statusAt, archived: s.card().status === 'archived' }));
  return recentFirst(cards, visits(), store.active?.id ?? null).map(({ s }, rank) => ({
    id: s.id,
    title: s.name(),
    status: s.card().status,
    cwd: s.card().cwd,
    note: s.card().note,
    rank,
  }));
}

function palettePages(): ReturnType<typeof pages> {
  const active = store.active;
  return pages({
    hasFile: !!active && here().panel === 'file',
    closeFile: closeSelectedFile,
    about: aboutRows,
    performance: performanceView,
    toggleExplorer,
    toggleBoard: () => toggleBoard(),
    toggleFactory: () => (mode() === 'factory' ? closeFactory() : openFactory()),
    factoryOpen: mode() === 'factory',
    setBoardLayout,
    views: boardViews(),
    activeView: activeViewId(),
    applyView,
    // The tour is a modal of its own: the palette closes first.
    showWelcome: () => {
      closePalette();
      showWelcome();
    },
    remote: remoteView(),
    toggleSharing: () => void toggleSharing(),
    addDevice: (name) => void addRemoteDevice(name),
    revokeDevice: (id) => void revokeRemoteDevice(id),
    searchFiles,
    canGoBack: navigation.canGoBack,
    goBack: backPastPalette,
    sessions: paletteSessions(),
    // Its tab; on the board, its card in the drawer (the terminals view has none).
    goToSession: (id) => go({ tab: id, drawer: true }),
    activeId: active?.id ?? null,
    renameSession: (id, name) => {
      const s = store.sessions.find((x) => x.id === id);
      if (s) renameSession(s, name);
    },
  });
}

// A shown page's groups, each row with its id, the Command item's value.
// Every render is new objects, so a page shown again is built afresh, its
// checks and hints current.
interface Row {
  id: string;
  item: PaletteItem;
  checked: boolean;
}
interface MenuGroup {
  heading: string;
  rows: Row[];
}
const [menu, setMenu] = syncSignal<MenuGroup[]>([]);
let rowsById = new Map<string, Row>();

function showPage(name: string): void {
  setPage(name);
  recording = null;
  editing = null;
  setListHidden(false);
  const { placeholder: hint, groups, edit } = palettePages()[name]();

  const next = groups.map((g) => ({
    heading: g.heading,
    rows: g.items.map((item) => ({
      id: `pi-${rowSeq++}`,
      item,
      checked: !!((item.key && current.saved[item.key] === item.value) || item.checked),
    })),
  }));
  rowsById = new Map(next.flatMap((g) => g.rows.map((r) => [r.id, r])));
  setMenu(next);
  setQuery('');
  setPlaceholder(name === 'root' ? hint : `${hint}  (Esc to go back)`);
  // The page starts on the current choice rather than the first entry.
  const rows = next.flatMap((g) => g.rows).filter((r) => selectable(r.item));
  setHighlight((rows.find((r) => r.checked) ?? rows[0])?.id ?? null);
  if (name === 'root') applySettings(current.saved);
  flush();
  if (edit) startEditing(edit);
  else paletteInput().focus();
}

const selectable = (item: PaletteItem) => !item.figure && !item.disabled;

// Row ids, never reused: a row of the page before is never mistaken for one of this page.
let rowSeq = 0;

// The first row the search shows that can run, from the text in the field.
function firstShown(): string | null {
  const raw = paletteInput().value;
  for (const g of menu()) for (const r of g.rows) if (selectable(r.item) && matches(r, raw, page())) return r.id;
  return null;
}

// Whether a row matches the search: a leading `>` on the root page narrows
// it to sessions.
function matches(r: Row, raw: string, at: string | null): boolean {
  const q = parseQuery(raw, at === 'root');
  return r.item.session
    ? sessionMatches(r.item.session, q)
    : itemMatches({ label: r.item.label, keywords: r.item.keywords ?? '' }, q);
}

// A group's heading and the rows of it the search matches; gone when none do.
function PaletteGroup(props: { group: MenuGroup }): JSX.Element {
  const rows = createMemo(() => props.group.rows.filter((r) => matches(r, query(), page())));
  return (
    <Show when={rows().length}>
      <CommandGroup>
        <CommandGroupLabel>{props.group.heading}</CommandGroupLabel>
        <For each={rows()}>{(row) => <PaletteRow row={row} />}</For>
      </CommandGroup>
    </Show>
  );
}

const SWATCH = ['red', 'green', 'yellow', 'blue', 'magenta'] as const;

// A row that opens a page, records, edits or copies keeps the palette open;
// the others close it once they ran.
const keepsOpen = (item: PaletteItem) => !!(item.go || item.record || item.edit || item.copy !== undefined);

function pick(item: PaletteItem): void {
  if (item.go) {
    item.run?.();
    go({ palette: item.go }, 'replace');
  } else if (item.record) startRecording(item.record);
  else if (item.edit) startEditing(item.edit);
  else if (item.copy !== undefined)
    navigator.clipboard.writeText(item.copy).then(
      () => setPlaceholder(`Copied ${item.label}  (Esc to go back)`),
      () => {},
    );
  else if (item.key) saveSetting(item.key, item.value as never);
  else item.run?.();
}

function run(value: string): void {
  const row = rowsById.get(value);
  if (!row || !selectable(row.item)) return;
  pick(row.item);
  if (!keepsOpen(row.item)) closePalette();
}

// Live preview: whatever setting is highlighted (keyboard or pointer) is
// shown, or for typing sounds and card chimes, heard once per highlight.
let previewed: PaletteItem | undefined;
function highlighted(proposed: string | null): void {
  // Nothing highlighted (the search changed the rows): the first row shown
  // is, so Enter runs it.
  const value = proposed ?? firstShown();
  setHighlight(value);
  const item = value ? rowsById.get(value)?.item : undefined;
  if (opened && item?.key) applySettings({ ...current.saved, [item.key]: item.value } as Settings);
  if (opened && item?.key === 'typingSound' && item !== previewed) previewSound(String(item.value));
  if (opened && (item?.key === 'needsInputSound' || item?.key === 'completedSound') && item !== previewed)
    previewChime(String(item.value));
  if (opened && item?.preview) item.preview();
  previewed = item;
}

function PaletteRow(props: { row: Row }): JSX.Element {
  const item = props.row.item;
  const download = item.href ? tailscaleDownloadLink(item.label) : null;
  // A disabled command row swallows clicks, so the download link is its own note.
  if (download) {
    return (
      <p data-filter={item.label} class="px-2 py-1.5 text-sm whitespace-normal text-muted-foreground">
        {download.before}
        <a
          href={download.href}
          target="_blank"
          rel="noopener noreferrer"
          class="text-foreground underline underline-offset-2"
        >
          {download.label}
        </a>
        {download.after}
      </p>
    );
  }
  if (item.figure) {
    return (
      <div
        data-filter={item.label}
        class="palette-figure flex justify-center py-2 [&_svg]:size-48 [&_svg]:max-w-full [&_svg]:rounded-lg"
      >
        {item.figure}
      </div>
    );
  }
  const { swatch } = item;
  return (
    <CommandItem
      value={props.row.id}
      label={item.label}
      disabled={item.disabled}
      data-filter={item.label}
      data-keywords={item.keywords ?? ''}
      data-session={item.session?.id}
      data-checked={props.row.checked ? 'true' : undefined}
      class="gap-2"
    >
      {item.icon?.() ??
        (swatch && (
          <span class="flex gap-0.5 rounded border border-border p-[3px]" style={{ background: swatch.background }}>
            {SWATCH.map((c) => (
              <i class="h-2.5 w-1.5 rounded-[1px]" style={{ background: swatch[c] }} />
            ))}
          </span>
        ))}
      <span class={['min-w-0 flex-1 truncate', { 'whitespace-normal': !!item.disabled }]}>{item.label}</span>
      {item.hint && <span class="ml-auto min-w-0 truncate text-xs text-muted-foreground">{item.hint}</span>}
      {(item.key || item.checked) && (
        <span class={['ml-1 shrink-0', { invisible: !props.row.checked }]}>{icons.check()}</span>
      )}
    </CommandItem>
  );
}

// The palette: a modal dialog holding the Command, kept on the page while
// closed so its input and list are always there to drive.
export function Palette(): JSX.Element {
  return (
    <Dialog
      open={isOpen()}
      onOpenChange={(next) => {
        if (!next) closePalette();
      }}
    >
      <DialogContent
        id="palette"
        keepMounted
        finalFocus="none"
        showCloseButton={false}
        class="top-[10%] flex max-h-[min(75%,44rem)] max-w-[min(36rem,calc(100%-2rem))] translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(36rem,calc(100%-2rem))] max-[799px]:top-auto max-[799px]:bottom-[var(--keyboard,0px)] max-[799px]:left-0 max-[799px]:w-full max-[799px]:max-w-none max-[799px]:translate-x-0 max-[799px]:rounded-b-none max-[799px]:max-h-[calc(85dvh-var(--keyboard,0px))] max-[799px]:sm:max-w-none"
      >
        <DialogTitle class="sr-only">Command menu</DialogTitle>
        <Command
          class="min-h-0 flex-1"
          filter={false}
          query={query()}
          onQueryChange={(next) => setQuery(next)}
          value={highlight()}
          onValueChange={(next) => highlighted(next)}
          onAction={(value) => run(value)}
        >
          <CommandInput
            id="palette-input"
            aria-label="Search"
            autocomplete="off"
            autocorrect="off"
            spellcheck="false"
            placeholder={placeholder()}
          />
          <Show when={!listHidden()}>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandList id="palette-menu" class="scroll-fade-y max-h-none min-h-0 flex-1">
              <For each={menu()}>{(g) => <PaletteGroup group={g} />}</For>
            </CommandList>
          </Show>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function startRecording(id: KeyId): void {
  recording = id;
  setQuery('');
  setPlaceholder('Press the new shortcut…  (Esc to cancel)');
  flush();
  paletteInput().focus();
}

// The input holds the text being edited, the rows out of the way.
function startEditing(edit: TextEdit): void {
  editing = edit;
  setListHidden(true);
  setQuery(edit.value);
  setPlaceholder(edit.placeholder);
  flush();
  paletteInput().focus();
  paletteInput().select();
}

// While editing, Enter saves and Esc goes back to the page.
export function editKey(e: KeyboardEvent): void {
  if (!editing || !opened || e.target !== paletteInput()) return;
  if (e.key !== 'Enter' && e.key !== 'Escape') return;
  e.preventDefault();
  e.stopImmediatePropagation(); // capture phase: keep Enter from running a row, Esc from closing
  const at = page() ?? 'root';
  if (e.key === 'Escape') {
    // A page that is only its field (or one gone, like a card deleted
    // meanwhile) has nothing to go back to.
    const shown = palettePages()[at];
    if (!shown || shown().edit) closePalette();
    else showPage(at);
    return;
  }
  const result = editing.save(paletteInput().value);
  if ('problem' in result) {
    setPlaceholder(`${result.problem}  (Esc to cancel)`);
    if (!paletteInput().value.trim()) setQuery('');
    return;
  }
  // The same page again is redrawn in place, with the saved value.
  if (result.next === null) closePalette();
  else if (result.next === at) showPage(at);
  else go({ palette: result.next }, 'replace');
}

// While recording, every key press is the palette's: Esc cancels, a lone
// modifier waits for the rest, and anything else is saved or explained.
export function recordKey(e: KeyboardEvent): void {
  if (!recording || !opened) return;
  e.preventDefault();
  e.stopImmediatePropagation(); // capture phase: keep it from the palette's own keys and the terminal
  if (e.key === 'Escape' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
    showPage(recording);
    return;
  }
  const combo = comboFromEvent(e);
  if (!combo) return;
  const problem = comboProblem(combo, recording, current.saved, isMac);
  if (problem) {
    setPlaceholder(`${problem}. Try another  (Esc to cancel)`);
    return;
  }
  const id = recording;
  saveSetting(id, combo);
  showPage(id);
}

// Esc, or Backspace in an empty field, returns to the page that opened this
// one (a provider's page to the providers list). On the root page Esc closes
// the palette, whatever is typed.
export function backKey(e: KeyboardEvent): void {
  if (!opened || editing || recording || e.target !== paletteInput()) return;
  const isBack = e.key === 'Escape' || (e.key === 'Backspace' && !paletteInput().value);
  if (!isBack) return;
  const at = page();
  if (at && at !== 'root') {
    e.preventDefault();
    e.stopImmediatePropagation();
    const up = at.startsWith('provider:') ? 'providers' : at.startsWith('remote:') ? 'remote' : 'root';
    go({ palette: up }, 'replace');
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopImmediatePropagation();
    closePalette();
  }
}

// The palette step's half: open on `at`, or closed. It never navigates.
function showPalette(at: string | null): void {
  const wasRemote = isRemotePage(page());
  if (!isRemotePage(at)) forgetRemote();
  if (!at) {
    setPage(null);
    closePalette();
    return;
  }
  if (!opened) {
    opened = true;
    setIsOpen(true);
    setPreviewing(true);
  } else if (page() === at) return;
  // About and Performance are fetched afresh each time they open, and drawn once they land.
  if (at === 'about')
    loadAbout().then(() => {
      if (page() === 'about') showPage('about');
    });
  if (at === 'performance')
    loadPerformance().then(() => {
      if (page() === 'performance') showPage('performance');
    });
  // Read afresh on the way in; redrawn by `onRemoteChange` once it lands.
  if (isRemotePage(at) && !wasRemote) void loadRemote();
  showPage(at);
}

const isRemotePage = (name: string | null) => name === 'remote' || !!name?.startsWith('remote:');

// Closing without picking reverts any preview. A close the place didn't ask
// for (Esc, the backdrop, a row) takes the palette out of it: Back over the
// entry that opened it, else a replace, so no step reopens it.
export function closePalette(): void {
  if (!opened) return;
  opened = false;
  setIsOpen(false);
  // The dialog lets go of the page (no longer inert) before focus moves back.
  flush();
  forgetRemote();
  recording = null;
  editing = null;
  setPreviewing(false);
  applySettings(current.saved);
  const shown = store.active;
  if (shown) focusAgentSurface(isChatCard(shown), shown.id, shown.term);
  if (!here().palette || isLeavingPalette()) return;
  if (isPaletteEntry()) back();
  else go({ palette: null }, 'replace');
}

// Whether the palette is open, at once.
export const isOpened = (): boolean => opened;

// The palette step, once this has loaded: open on the place's page (an
// unknown one opens the root page, and the URL is set to say so), or closed.
export function step(to: { palette: string | null }): { palette: string } | undefined {
  const known = !to.palette || Object.hasOwn(palettePages(), to.palette);
  showPalette(known ? to.palette : 'root');
  return known ? undefined : { palette: 'root' };
}

// Run once, as `init.ts` loads this.
export function init(): void {
  // A sharing change that lands redraws the page showing it, unless a name is
  // being typed there.
  onRemoteChange(() => {
    if (opened && isRemotePage(page()) && !editing) showPage(page() as string);
  });
}
