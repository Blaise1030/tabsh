// The board's filter: a query (`tag:bug -tag:wip`), the saved views it can
// come from, and the menu that edits both. The query and the views are kept
// in this browser; the views are shared by its open pages, the query isn't.
// Names and tags are user text: child strings and attribute values only.

import { type JSX, Portal } from '@solidjs/web';
import { For, flush, Show } from 'solid-js';
import { Button, buttonVariants } from '../kit/button.tsx';
import { listen } from '../kit/listen.ts';
import { Popover, PopoverContent, PopoverTrigger } from '../kit/popover.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { tagColor } from '../sessions/labels.ts';
import { sessionList } from '../sessions/store.ts';
import { icons } from '../ui/icons.tsx';
import { STATUS_NAMES } from './glyph.ts';
import { folderName, foldersOf, STATUSES, shortPath, tagsInUse } from './model.ts';
import {
  addTerm,
  completionAt,
  dropTerm,
  formatTerm,
  type Known,
  liveText,
  mentions,
  migrateFilter,
  parseQuery,
  type QueryNode,
  suggestionsFor,
} from './query.ts';
import {
  addView,
  deleteView,
  nameTaken,
  newViewId,
  parseCurrent,
  parseViews,
  renameView,
  updateView,
  type View,
} from './views.ts';

// The menu's look, as Tailwind classes. `fm-heading`, `fm-row`, `fm-name` and
// `fm-toast` stay as names the e2e specs find them by.
const HEADING = 'fm-heading px-2 pt-2 pb-[.1875rem] text-[.6875rem] text-muted-foreground first:pt-1';
const EMPTY = 'px-2 pt-1 pb-1.5 text-xs text-muted-foreground';
const ROW =
  'fm-row flex h-auto w-full cursor-default justify-start font-normal focus-visible:ring-0 items-center gap-2 rounded-md px-2 py-[.3125rem] text-left outline-none hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent focus-visible:bg-accent focus-visible:text-accent-foreground aria-selected:bg-accent aria-selected:text-accent-foreground';
const ROW_NAME = 'fm-name min-w-0 flex-1 truncate';
const VIEW_NAME = 'fm-name min-w-0 max-w-[70%] shrink truncate';
const BOX =
  'inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border border-border bg-background data-checked:border-foreground data-checked:bg-foreground data-checked:text-background [&_svg]:size-2.5 [&_svg]:stroke-3';
const DOT = 'size-2 shrink-0 rounded-full';
const LIST = 'flex max-h-56 flex-col overflow-y-auto';
const LINK =
  'inline-flex h-auto cursor-default font-normal focus-visible:ring-0 items-center gap-1.5 rounded-md p-1 text-xs outline-none hover:bg-accent dark:hover:bg-accent focus-visible:bg-accent [&_svg]:size-3.5';
const FOOT = '-mx-1 -mb-1 mt-1 flex items-center gap-1 border-t border-border px-2 py-1';
const VIEW_ROW = 'group/row flex items-center rounded-md hover:bg-accent';
const VIEW =
  'group/view box-border flex h-auto min-w-0 flex-1 shrink justify-start border-0 font-normal hover:bg-transparent focus-visible:ring-0 dark:hover:bg-transparent cursor-default items-center gap-2 rounded-[inherit] px-2 py-1.5 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring';
const CHECK = 'inline-flex flex-[0_0_.875rem] text-foreground [&_svg]:size-3.5';
// A view's query shows only while its row is hovered or focused.
const VIEW_QUERY =
  'min-w-0 flex-1 truncate text-right font-mono text-[.6875rem] text-muted-foreground opacity-0 transition-opacity duration-[120ms] group-hover/row:opacity-100 group-focus-visible/view:opacity-100';
const ROW_ICON =
  'text-muted-foreground opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 [&_svg]:size-3.5';
const FIELD =
  'box-border w-full min-w-0 rounded-md px-2 py-1.5 text-foreground outline-none placeholder:text-muted-foreground aria-invalid:shadow-[inset_0_0_0_1px_var(--destructive)]';
// The operators and fields as small outlined buttons; a field's stays filled
// while the list shows only its values.
const OP =
  'box-border h-6 min-w-6 font-normal focus-visible:ring-0 cursor-pointer rounded-md border border-border bg-background px-1.5 text-center font-mono text-xs leading-[calc(1.5rem-2px)] text-foreground shadow-[0_1px_1px_rgb(0_0_0/.04)] outline-none transition-[background-color,border-color] duration-100 hover:border-ring hover:bg-accent dark:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring active:translate-y-[.5px] aria-pressed:border-foreground! aria-pressed:bg-foreground! aria-pressed:text-background!';

const STATUS_LIST = STATUSES.map((st) => STATUS_NAMES[st]);
// The list's section names, one over each kind of row.
const HEADINGS: Record<string, string> = { field: 'Fields', tag: 'Tags', folder: 'Folders', status: 'Status' };
const VIEWS_KEY = 'tabsh.boardViews';
const FILTER_KEY = 'tabsh.boardFilter';
// How long typing pauses before the board follows the query.
const TYPING_PAUSE_MS = 300;

function load<T>(key: string, parse: (raw: unknown) => T): T {
  try {
    return parse(JSON.parse(localStorage.getItem(key) ?? 'null'));
  } catch {
    return parse(null);
  }
}
function keep(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

const [views, setViews] = syncSignal<View[]>(load(VIEWS_KEY, parseViews));
const initial = load(FILTER_KEY, parseCurrent);
// The applied query: always one that parses.
const [query, setQuery] = syncSignal(parseQuery(initial.query).ok ? initial.query : '');
const [viewId, setViewId] = syncSignal<string | null>(
  views().some((v) => v.id === initial.viewId) ? initial.viewId : null,
);
// The tags and folders ticked (folders as `shortPath` shows them): a quick
// filter of its own, on top of any view, never written into its query.
const [tickTags, setTickTags] = syncSignal<string[]>(initial.tags);
const [tickFolders, setTickFolders] = syncSignal<string[]>(initial.folders.map((f) => shortPath(f) || f));
// The ticks as the query that means the same: any ticked tag, any ticked folder.
const tickQuery = (): string => migrateFilter({ tags: tickTags(), folders: tickFolders() });
const ticked = (): number => tickTags().length + tickFolders().length;
// The query field's text, which may be half typed or wrong.
const [draft, setDraft] = syncSignal(query());
const [error, setError] = syncSignal('');
const [open, setOpen] = syncSignal(false);

function saveCurrent(): void {
  flush(); // what was just set, not the value before
  keep(FILTER_KEY, { query: query(), viewId: viewId(), tags: tickTags(), folders: tickFolders() });
}
function saveViews(next: View[]): void {
  setViews(next);
  keep(VIEWS_KEY, next);
}

const activeView = (): View | null => views().find((v) => v.id === viewId()) ?? null;
// The chip: the view's name (or Custom filter, for an unsaved query), then
// what's ticked.
const chipLabel = (): string => {
  const head = activeView()?.name ?? (query().trim() ? 'Custom filter' : '');
  const ticks = [...tickTags(), ...tickFolders().map((f) => folderName(f) || f)];
  const tail = ticks.length > 2 ? `${ticks.length} filters` : ticks.join(', ');
  return [head, tail].filter(Boolean).join(' · ');
};
// The active view's query has been edited since it was picked.
const modified = (): boolean => {
  const v = activeView();
  return !!v && v.query !== query();
};

// What the board is narrowed to: null shows every card.
// A card must match both the view's query and the ticks.
export function filterNode(): QueryNode | null {
  const parts = [query(), tickQuery()].filter((q) => q.trim());
  const p = parseQuery(parts.map((q) => `(${q})`).join(' and '));
  return p.ok ? p.node : null;
}
// Whether any filter is on.
export const filterOn = (): boolean => query().trim() !== '' || viewId() !== null || ticked() > 0;
function setTicks(tags: string[], folders: string[]): void {
  setTickTags(tags);
  setTickFolders(folders);
  saveCurrent();
}
// Clears the view, its query and the ticks.
function clearAll(): void {
  applyView(null);
  setTicks([], []);
}
export const boardViews = (): View[] => views();
export const activeViewId = (): string | null => viewId();

// Picks a view, or with null clears the filter.
export function applyView(id: string | null): void {
  const v = views().find((x) => x.id === id);
  const next = v && parseQuery(v.query).ok ? v.query : '';
  setQuery(next);
  setViewId(v ? v.id : null);
  setDraft(next);

  setError('');
  saveCurrent();
}

// The tags and folders on the board now, for autocomplete and the checkboxes.
function inUse(): { tags: string[]; folders: string[] } {
  const items = sessionList().map((s) => ({ card: s.card(), tags: s.tags() }));
  return { tags: tagsInUse(items), folders: foldersOf(items) };
}
const known = (): Known => {
  const { tags, folders } = inUse();
  return { tags, folders: folders.map((f) => shortPath(f) || f) };
};

// A short message at the bottom of the page: what's wrong with the query or
// the name, when Enter or Save meets it.
const [toastText, setToastText] = syncSignal('');
let toastTimer = 0;
function showToast(text: string): void {
  window.clearTimeout(toastTimer);
  setToastText(text);
  toastTimer = window.setTimeout(() => setToastText(''), 3500);
}

let pause = 0;
// Applies `text` if it parses; else marks the field and leaves the board as
// it was, saying why in a toast when `loud` (Enter, Save).
function apply(text: string, loud = false): void {
  window.clearTimeout(pause);
  const p = parseQuery(text);
  if (!p.ok) {
    setError(p.error.message);
    if (loud) showToast(p.error.message);
    return;
  }
  setError('');
  setQuery(text.trim());
  saveCurrent();
}

// The menu shows the saved views; the query editor opens only for New view or
// a view's Edit. `editing` is the view being edited (null: a new one).
const [mode, setMode] = syncSignal<'views' | 'edit'>('views');
const [editing, setEditing] = syncSignal<string | null>(null);
// The filter as it was when the editor opened, for Cancel; and whether the
// editor is turning the ticks into a view (they're cleared once it's saved).
let before = { query: '', viewId: null as string | null, tags: [] as string[], folders: [] as string[] };
let fromTicks = false;

export function closeFilterMenu(): void {
  window.clearTimeout(pause);
  setOpen(false);
}
function openFilterMenu(): void {
  setDraft(query());
  setError('');
  setMode('views');
  setOpen(true);
}

// Opens the editor on a view (applied, so the board shows it), or on a new
// one starting from the unsaved filter, if any.
// With `ticks`, a new view starts from the ticked tags and folders. While the
// editor is open the ticks step aside, so the board shows the view alone.
function startEdit(id: string | null, ticks = false): void {
  before = { query: query(), viewId: viewId(), tags: tickTags(), folders: tickFolders() };
  fromTicks = ticks && !id;
  if (id) applyView(id);
  else if (fromTicks) {
    setViewId(null);
    // Ticks of one kind need no brackets: `tag:a or tag:b`.
    const one = !tickTags().length || !tickFolders().length;
    setQuery(one ? tickQuery().replace(/^\((.*)\)$/, '$1') : tickQuery());
  } else if (viewId()) applyView(null);
  setTickTags([]);
  setTickFolders([]);
  setEditing(id);
  setDraft(query());
  setError('');
  setMode('edit');
}
function cancelEdit(): void {
  window.clearTimeout(pause);
  setQuery(before.query);
  setViewId(before.viewId);
  setTicks(before.tags, before.folders);
  setError('');
  setMode('views');
}
// After Save: ticks that became the view stay cleared; others come back.
function finishEdit(): void {
  if (!fromTicks) setTicks(before.tags, before.folders);
  else saveCurrent();
  setMode('views');
}

// One row of the editor's list: a value to add, or a tag or folder to tick.
interface Item {
  key: string;
  label: string;
  kind: string;
  title?: string;
  color?: string;
  checked?: boolean;
  run: () => void;
}

// A folder as the list shows it: its own name; the path is its tooltip.
const folderLabel = (f: string): string => folderName(f) || f;

// The tags and folders on the board, each a tick box that adds or drops its
// term in the applied filter at once (a picked view then shows as edited).
// A search narrows them once there are more than a few.
function QuickTicks(): JSX.Element {
  const k = known;
  const [typed, setTyped] = syncSignal('');
  const match = (x: string): boolean => x.toLowerCase().includes(typed().trim().toLowerCase());
  const flip = (list: string[], value: string): string[] =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
  const tags = () => k().tags.filter(match);
  const folders = () => k().folders.filter((f) => match(f));
  return (
    <>
      <div class="-mx-1 my-1 h-px bg-border" />
      <Show when={k().tags.length + k().folders.length > 8}>
        <input
          type="text"
          class="box-border w-full bg-transparent px-2 py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground"
          placeholder="Search tags and folders…"
          aria-label="Search tags and folders"
          autocomplete="off"
          spellcheck="false"
          ref={listen('input', (e) => setTyped((e.currentTarget as HTMLInputElement).value))}
        />
      </Show>
      <div class={LIST}>
        <div class={HEADING}>Tags</div>
        <Show
          when={tags().length}
          fallback={
            <div class={EMPTY}>
              {k().tags.length ? 'No matching tags' : "No tags yet. Add them from a card's menu (right-click it)."}
            </div>
          }
        >
          <For each={tags()}>
            {(t) => (
              <TickRow
                label={t}
                color={tagColor(t)}
                checked={tickTags().includes(t)}
                pick={() => setTicks(flip(tickTags(), t), tickFolders())}
              />
            )}
          </For>
        </Show>
        <div class={HEADING}>Folders</div>
        <Show
          when={folders().length}
          fallback={<div class={EMPTY}>{k().folders.length ? 'No matching folders' : 'No folders yet'}</div>}
        >
          <For each={folders()}>
            {(f) => (
              <TickRow
                label={folderLabel(f)}
                title={f}
                checked={tickFolders().includes(f)}
                pick={() => setTicks(tickTags(), flip(tickFolders(), f))}
              />
            )}
          </For>
        </Show>
      </div>
      <Show when={ticked()}>
        <Button
          variant="ghost"
          class={`${LINK} mx-1 mt-0.5 mb-1 text-muted-foreground hover:text-foreground`}
          onClick={() => startEdit(null, true)}
        >
          {icons.plus()}
          <span>Save these as a view</span>
        </Button>
      </Show>
    </>
  );
}

function TickRow(props: { label: string; title?: string; color?: string; checked: boolean; pick: () => void }) {
  return (
    <Button
      variant="ghost"
      class={ROW}
      aria-pressed={props.checked ? 'true' : 'false'}
      title={props.title}
      onClick={props.pick}
    >
      <span class={BOX} data-checked={props.checked ? '' : undefined}>
        {props.checked ? icons.check() : null}
      </span>
      <Show when={props.color}>
        <i class={DOT} style={`background:${props.color}`} />
      </Show>
      <span class={ROW_NAME}>{props.label}</span>
    </Button>
  );
}

function ViewsPane(): JSX.Element {
  return (
    <>
      <div class={HEADING}>Views</div>
      <Show when={views().length} fallback={<div class={EMPTY}>No saved views yet</div>}>
        <div class="flex max-h-64 flex-col overflow-y-auto" role="menu" aria-label="Saved views">
          <For each={views()}>
            {(v) => (
              <div class={VIEW_ROW}>
                <Button
                  variant="ghost"
                  role="menuitemradio"
                  class={VIEW}
                  aria-checked={viewId() === v.id ? 'true' : 'false'}
                  onClick={() => applyView(viewId() === v.id ? null : v.id)}
                >
                  <span class={CHECK}>{viewId() === v.id ? icons.check() : null}</span>
                  <span class={VIEW_NAME}>{v.name}</span>
                  <span class={VIEW_QUERY}>{v.query}</span>
                </Button>
                <Button
                  variant="ghost"
                  class={ROW_ICON}
                  size="icon-sm"
                  aria-label={`Edit ${v.name}`}
                  title="Edit"
                  onClick={() => startEdit(v.id)}
                >
                  {icons.edit()}
                </Button>
              </div>
            )}
          </For>
        </div>
      </Show>
      <Show when={query() && !viewId()}>
        <div class={VIEW_ROW}>
          <div class={VIEW}>
            <span class={CHECK}>{icons.check()}</span>
            <span class={`${VIEW_NAME} text-muted-foreground`}>Custom filter</span>
            <span class={VIEW_QUERY}>{query()}</span>
          </div>
          <Button
            variant="ghost"
            class={ROW_ICON}
            size="icon-sm"
            aria-label="Save as a view"
            title="Save as a view"
            onClick={() => startEdit(null)}
          >
            {icons.edit()}
          </Button>
        </div>
      </Show>
      <QuickTicks />
      <div class={FOOT}>
        <Button variant="ghost" class={`${LINK} text-foreground`} onClick={() => startEdit(null)}>
          {icons.plus()}
          <span>New view</span>
        </Button>
        <Show when={filterOn()}>
          <Button variant="ghost" class={`${LINK} ml-auto text-muted-foreground`} onClick={clearAll}>
            Clear filter
          </Button>
        </Show>
      </div>
    </>
  );
}

function EditPane(): JSX.Element {
  const view = views().find((v) => v.id === editing()) ?? null;
  const [caret, setCaret] = syncSignal(draft().length);
  // The highlighted row: none (-1) until an arrow key, so Enter applies.
  const [pick, setPick] = syncSignal(-1);
  const [nameBad, setNameBad] = syncSignal(false);
  // Which values the list offers to tick: all, or one field's (its button).
  const [scope, setScope] = syncSignal<'all' | 'tag' | 'folder' | 'status'>('all');
  let field!: HTMLInputElement;
  let nameField!: HTMLInputElement;
  queueMicrotask(() => (view ? field : nameField).focus());

  const edit = (text: string, at: number, now = false): void => {
    field.value = text;
    field.setSelectionRange(at, at);
    setDraft(text);
    setCaret(at);
    setPick(-1);
    window.clearTimeout(pause);
    if (now) apply(text);
    else pause = window.setTimeout(() => apply(liveText(text, at, known())), TYPING_PAUSE_MS);
  };
  // Puts `text` at the caret (over a selection), spaced from its neighbours.
  const insert = (text: string, opts: { space?: boolean } = {}): void => {
    const from = field.selectionStart ?? draft().length;
    const to = field.selectionEnd ?? from;
    const before = draft().slice(0, from);
    const gap = before && !/[\s(-]$/.test(before) ? ' ' : '';
    const head = before + gap + text + (opts.space ? ' ' : '');
    edit(head + draft().slice(to), head.length);
    field.focus();
  };
  const choose = (replacement: string, done: boolean): void => {
    const c = completionAt(draft(), caret());
    if (!c) return;
    const head = draft().slice(0, c.start) + replacement + (done ? ' ' : '');
    const tail = draft()
      .slice(c.end)
      .replace(/^ /, done ? '' : ' ');
    edit(head + tail, head.length, done);
    field.focus();
  };
  const toggle = (kind: 'tag' | 'folder' | 'status', value: string, on: boolean): void => {
    const next = on ? addTerm(draft(), kind, value) : dropTerm(draft(), kind, value);
    edit(next, next.length, true);
    field.focus();
  };

  // What the list offers at the caret: values for the field being typed;
  // fields, tags and folders for a bare word; else every tag and folder to
  // tick, and the statuses.
  const items = (): Item[] => {
    const k = known();
    const c = completionAt(draft(), caret());
    const offered = c ? suggestionsFor(c, k) : [];
    if (c?.field && offered.length) {
      const kind = c.field;
      return offered.map((x) => ({
        key: `${kind}:${x.label}`,
        label: x.label,
        kind,
        color: kind === 'tag' ? tagColor(x.label) : undefined,
        checked: false,
        run: () => choose(x.insert, true),
      }));
    }
    if (c && !c.field) {
      const typed = c.partial.toLowerCase();
      const fields = offered.map((x) => ({
        key: `field:${x.label}`,
        label: x.label,
        kind: 'field',
        run: () => choose(x.insert, false),
      }));
      const tags = k.tags
        .filter((t) => t.toLowerCase().includes(typed))
        .map((t) => ({
          key: `tag:${t}`,
          label: t,
          kind: 'tag',
          color: tagColor(t),
          run: () => choose(formatTerm('tag', t), true),
        }));
      const folders = k.folders
        .filter((f) => f.toLowerCase().includes(typed))
        .map((f) => ({
          key: `folder:${f}`,
          label: f,
          kind: 'folder',
          run: () => choose(formatTerm('folder', f), true),
        }));
      const found = [...fields, ...tags, ...folders].slice(0, 12);
      if (found.length) return found;
    }
    // A finished value, or nothing at the caret: the values to tick, all or
    // the chosen field's.
    const box = (kind: 'tag' | 'folder' | 'status', value: string, color?: string): Item => {
      const checked = mentions(draft(), kind, value);
      const label = kind === 'folder' ? folderLabel(value) : value;
      return {
        key: `${kind}:${value}`,
        label,
        title: value,
        kind,
        color,
        checked,
        run: () => toggle(kind, value, !checked),
      };
    };
    const sc = scope();
    return [
      ...(sc === 'all' || sc === 'tag' ? k.tags.map((t) => box('tag', t, tagColor(t))) : []),
      ...(sc === 'all' || sc === 'folder' ? k.folders.map((f) => box('folder', f)) : []),
      ...(sc === 'all' || sc === 'status' ? STATUS_LIST.map((st) => box('status', st)) : []),
    ];
  };

  const save = (): void => {
    apply(draft(), true);
    if (error()) return;
    const name = nameField.value.trim();
    const id = editing();
    const problem = !name
      ? 'Give the view a name'
      : nameTaken(views(), name, id ?? undefined)
        ? 'A view already has that name'
        : '';
    if (problem) {
      setNameBad(true);
      showToast(problem);
      nameField.focus();
      return;
    }
    if (id) {
      saveViews(updateView(renameView(views(), id, name), id, query()));
      setViewId(id);
    } else {
      const v = { id: newViewId(), name, query: query() };
      saveViews(addView(views(), v));
      setViewId(v.id);
    }
    finishEdit();
  };
  const remove = (): void => {
    const id = editing();
    if (!id) return;
    saveViews(deleteView(views(), id));
    setViewId(null); // its query stays on the board, unsaved
    finishEdit();
  };

  return (
    <>
      <div class="flex items-center gap-1 pb-0.5">
        <Button
          variant="ghost"
          class="text-muted-foreground [&_svg]:size-3.5"
          size="icon-sm"
          aria-label="Back to views"
          title="Back"
          onClick={cancelEdit}
        >
          {icons.back()}
        </Button>
        <input
          ref={[
            (el) => {
              nameField = el as HTMLInputElement;
              // Set once, not bound: a bound value is written again whenever
              // another attribute here changes, erasing what was typed.
              nameField.value = view?.name ?? '';
            },
            listen('input', () => setNameBad(false)),
            listen('keydown', (e) => {
              if (e.key === 'Enter') save();
            }),
          ]}
          type="text"
          class={`${FIELD} bg-transparent font-medium`}
          placeholder="View name"
          aria-label="View name"
          aria-invalid={nameBad() ? 'true' : 'false'}
          autocomplete="off"
        />
      </div>
      <input
        ref={[
          (el) => (field = el as HTMLInputElement),
          listen('input', () => edit(field.value, field.selectionStart ?? field.value.length)),
          listen('click', () => setCaret(field.selectionStart ?? 0)),
          listen('keyup', (e) => {
            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) setCaret(field.selectionStart ?? 0);
          }),
          listen('keydown', (e) => {
            const list = items();
            if (e.isComposing) return;
            if (list.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
              e.preventDefault();
              const from = pick() < 0 ? (e.key === 'ArrowDown' ? -1 : 0) : pick();
              setPick((from + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length);
            } else if (list.length && e.key === 'Enter' && pick() >= 0) {
              e.preventDefault();
              list[Math.min(pick(), list.length - 1)].run();
            } else if (e.key === 'Tab' && completionAt(draft(), caret()) && list.length) {
              e.preventDefault();
              list[Math.max(pick(), 0)].run();
            } else if (e.key === 'Enter') {
              if (e.metaKey || e.ctrlKey) save();
              else apply(field.value, true);
            }
          }),
        ]}
        type="text"
        role="combobox"
        aria-controls="fm-list"
        aria-expanded={items().length > 0 ? 'true' : 'false'}
        aria-autocomplete="list"
        class={`${FIELD} bg-muted font-mono text-xs`}
        placeholder="tag:bug and -tag:wip"
        autocomplete="off"
        spellcheck="false"
        aria-label="Filter query"
        aria-invalid={error() ? 'true' : 'false'}
        value={draft()}
        onSelect={() => setCaret(field.selectionStart ?? 0)}
      />
      <div
        class="flex flex-wrap items-center gap-[.1875rem] pt-2 pb-1.5"
        role="toolbar"
        aria-label="Insert into the query"
      >
        <Button variant="ghost" class={OP} title="Both must match" onClick={() => insert('and', { space: true })}>
          and
        </Button>
        <Button variant="ghost" class={OP} title="Either can match" onClick={() => insert('or', { space: true })}>
          or
        </Button>
        <Button variant="ghost" class={OP} title="Not" onClick={() => insert('-')}>
          not
        </Button>
        <span class="mx-0.5 h-3.5 w-px bg-border" />
        <Button
          variant="ghost"
          class={OP}
          aria-pressed={scope() === 'tag' ? 'true' : 'false'}
          title="Show only tags to tick"
          onClick={() => {
            setScope(scope() === 'tag' ? 'all' : 'tag');
            field.focus();
          }}
        >
          tag
        </Button>
        <Button
          variant="ghost"
          class={OP}
          aria-pressed={scope() === 'folder' ? 'true' : 'false'}
          title="Show only folders to tick"
          onClick={() => {
            setScope(scope() === 'folder' ? 'all' : 'folder');
            field.focus();
          }}
        >
          folder
        </Button>
        <Button
          variant="ghost"
          class={OP}
          aria-pressed={scope() === 'status' ? 'true' : 'false'}
          title="Show only statuss to tick"
          onClick={() => {
            setScope(scope() === 'status' ? 'all' : 'status');
            field.focus();
          }}
        >
          status
        </Button>
      </div>
      <div class={LIST} id="fm-list" role="listbox" aria-label="Suggestions">
        <For each={items()} fallback={<div class={EMPTY}>Nothing matches</div>}>
          {(it, i) => (
            <>
              <Show when={i() === 0 || items()[i() - 1]?.kind !== it.kind}>
                <div class={HEADING}>{HEADINGS[it.kind] ?? it.kind}</div>
              </Show>
              {/* biome-ignore lint/a11y/useFocusableInteractive: tabindex=-1 makes it focusable; the rule reads only tabIndex */}
              <div
                role="option"
                tabindex={-1}
                class={ROW}
                title={it.title}
                aria-selected={i() === pick() ? 'true' : 'false'}
                ref={listen('pointerdown', (e) => {
                  e.preventDefault(); // keep the field's focus
                  it.run();
                })}
              >
                <Show when={it.kind !== 'field'}>
                  <span class={BOX} data-checked={it.checked ? '' : undefined}>
                    {it.checked ? icons.check() : null}
                  </span>
                </Show>
                <Show when={it.color}>
                  <i class={DOT} style={`background:${it.color}`} />
                </Show>
                <span class={ROW_NAME}>{it.label}</span>
              </div>
            </>
          )}
        </For>
      </div>
      <div class={FOOT}>
        <Show when={view}>
          <Button
            variant="ghost"
            class="gap-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/10 [&_svg]:size-3.5"
            size="sm"
            title="Delete this view"
            onClick={remove}
          >
            {icons.trash()}
            <span>Delete</span>
          </Button>
        </Show>
        <span class="flex-1" />
        <Button variant="ghost" size="sm" onClick={cancelEdit}>
          Cancel
        </Button>
        <Button size="sm" onClick={save}>
          {view ? 'Save' : 'Save view'}
        </Button>
      </div>
    </>
  );
}

// The active view's name (or "Custom filter") while a filter is on, then the
// Filter button. Both open the menu, the kit's popover under the Filter
// button: a press outside or Esc closes it, and focus goes back to the button
// that opened it. Shown only when `visible` says so.
export function FilterControls(props: { visible: boolean }): JSX.Element {
  return (
    <>
      <Popover open={open() && props.visible} onOpenChange={(next) => (next ? openFilterMenu() : closeFilterMenu())}>
        <PopoverTrigger
          class={cn(
            buttonVariants({ variant: 'ghost', size: 'sm' }),
            'view-chip max-w-48 gap-1.5 bg-muted text-foreground',
          )}
          id="board-view-chip"
          title={query()}
          hidden={!(props.visible && filterOn())}
        >
          {chipLabel()}
          <Show when={modified()}>
            <i class="modified size-1.5 shrink-0 rounded-full bg-primary" title="Edited since it was saved" />
          </Show>
        </PopoverTrigger>
        <PopoverTrigger
          class={cn(
            buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
            'aria-pressed:bg-muted aria-pressed:text-foreground [&[hidden]]:hidden',
          )}
          aria-label="Filter"
          title="Filter"
          id="board-filter-btn"
          aria-pressed={filterOn() ? 'true' : 'false'}
          hidden={!props.visible}
        >
          {icons.listFilter()}
        </PopoverTrigger>
        <PopoverContent
          anchor="#board-filter-btn"
          side="bottom"
          align="end"
          sideOffset={6}
          aria-label="Filter cards"
          class="board-filter-menu w-72 max-w-[calc(100vw-16px)] gap-0 p-1"
        >
          <Show when={mode() === 'edit'} fallback={<ViewsPane />}>
            <EditPane />
          </Show>
        </PopoverContent>
      </Popover>
      <Show when={toastText()}>
        <Portal>
          <div
            class="fm-toast fixed bottom-5 left-1/2 z-60 flex max-w-[min(28rem,calc(100vw-32px))] -translate-x-1/2 items-center gap-2 rounded-lg border border-border bg-popover px-3 py-2 text-[.8125rem] text-popover-foreground shadow-[0_6px_24px_rgb(0_0_0/.18)] duration-150 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-destructive"
            role="status"
          >
            {icons.circleX()}
            <span>{toastText()}</span>
          </div>
        </Portal>
      </Show>
    </>
  );
}

// Views saved in another page show up here.
export function initFilter(): void {
  addEventListener('storage', (e) => {
    if (e.key !== VIEWS_KEY && e.key !== null) return;
    setViews(load(VIEWS_KEY, parseViews));
    if (viewId() && !activeView()) {
      setViewId(null); // its view was deleted elsewhere: the query stays
      saveCurrent();
    }
  });
}
