// Tab labels: the repo a tab's shell is in, read from the daemon, and the tags
// checked in the tab's right-click menu (kept by the daemon, so `tabsh tag`,
// other browsers and the phone see them too; a daemon before 1.21, which
// tabsh.cc's page may talk to, keeps none, and then this browser keeps them,
// as it did). A tagged tab shows its tags' colors, and the strip groups tabs
// by either (groups.tsx).

import type { JSX } from '@solidjs/web';
import { For, flush, Show, untrack } from 'solid-js';
import { daemonFetch } from '../daemon/client.ts';
import { badgeVariants } from '../kit/badge.tsx';
import { Button } from '../kit/button.tsx';
import { Input } from '../kit/input.tsx';
import { listen } from '../kit/listen.ts';
import { createPopoverController, Popover, PopoverContent } from '../kit/popover.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { icons } from '../ui/icons.tsx';
import {
  daemonKeepsTags,
  exactTag,
  type Labels,
  parseTags,
  pickTyped,
  repoName,
  sameTags,
  searchTags,
  tagColor,
  tagsToMove,
  toggleTag,
} from './labels.ts';
import { onActivate, type Session, type SessionInfo, store } from './store.ts';

// Where this browser kept tags before the daemon held them: moved up once,
// and still used while the daemon is one that keeps none.
const TAGS_KEY = 'tabsh.tags';
// The daemon lists cards without tags (before 1.21): tags stay in this browser.
let browserKeeps = false;

function storedTags(): Record<string, string[]> {
  try {
    return parseTags(JSON.parse(localStorage.getItem(TAGS_KEY) ?? '{}'));
  } catch {
    return {};
  }
}

// A card's tags: the daemon's, or this browser's when the daemon keeps none.
export function tagsOf(info: SessionInfo): string[] {
  if (Array.isArray(info.tags)) return info.tags;
  browserKeeps = true;
  return storedTags()[info.id] ?? [];
}
const roots = new Map<string, string>(); // session id → project root

const tagListeners: (() => void)[] = [];
export function onTagsChange(fn: () => void): void {
  tagListeners.push(fn);
}

// The tags the daemon holds for a card reach its tab (and its groups), when
// they changed: its list, a sync, or another page's or `tabsh tag`'s change.
export function applyTags(s: Session, tags: string[] = []): void {
  if (sameTags(tags, s.tags())) return;
  s.setTags(tags);
  for (const fn of tagListeners) fn();
}

async function putTags(id: string, list: string[]): Promise<string[] | null> {
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(id)}/tags`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tags: list }),
  });
  if (!res.ok) return null;
  return ((await res.json()) as { tags: string[] }).tags;
}

// Shown at once, then saved; the daemon's cleaned list wins, and a refused
// save puts the tags back.
export function setTags(s: Session, list: string[]): void {
  if (browserKeeps) {
    const all = storedTags();
    if (list.length) all[s.id] = list;
    else delete all[s.id];
    try {
      localStorage.setItem(TAGS_KEY, JSON.stringify(all));
    } catch {}
    applyTags(s, list);
    return;
  }
  const before = s.tags();
  applyTags(s, list);
  // A later change made meanwhile is the one that stands.
  const settle = (tags: string[]) => sameTags(s.tags(), list) && applyTags(s, tags);
  putTags(s.id, list)
    .then((saved) => settle(saved ?? before))
    .catch(() => settle(before));
}

// Every tag some card has, sorted.
export const usedTags = (): string[] => [...new Set(store.sessions.flatMap((s) => s.tags()))].sort();

// A tag as a badge tinted in its color, after a dot of it. Static: it holds
// no reactive parts, so VanJS views may build it too.
export function tagBadge(tag: string, ...kids: (Node | string)[]): HTMLElement {
  const style = `--tag: ${tagColor(tag)}`;
  return (
    <span
      data-slot="badge"
      class={cn(
        badgeVariants({ variant: 'secondary' }),
        'tag-badge gap-1.5 bg-[color-mix(in_srgb,var(--tag)_22%,transparent)] text-foreground [&>i]:size-2 [&>i]:rounded-full [&>i]:bg-(--tag)',
      )}
      style={style}
    >
      <i />
      <span>{tag}</span>
      {kids}
    </span>
  ) as HTMLElement;
}

export const labelsOf = (s: Session): Labels => ({ repo: s.repo(), tags: s.tags() });

// The project root of a tab's shell, once read.
export const rootOf = (s: Session): string | null => roots.get(s.id) ?? null;

async function refreshRepo(s: Session): Promise<void> {
  try {
    const res = await daemonFetch(`/api/files/root?session=${encodeURIComponent(s.id)}`);
    if (!res.ok) return;
    const { root } = (await res.json()) as { root: string };
    const name = repoName(root);
    roots.set(s.id, root);
    if (s.repo() === name) return;
    s.setRepo(name);
  } catch {}
}

// A checkbox row: a tag gets its color's dot.
function CheckRow(props: { value: string; on: boolean; change: (on: boolean) => void }): JSX.Element {
  const dot = `background:${tagColor(props.value)}`;
  let box!: HTMLInputElement;
  return (
    <label class="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent">
      <input
        ref={box}
        type="checkbox"
        class="m-0 size-4 shrink-0 accent-primary"
        checked={props.on}
        onChange={() => props.change(box.checked)}
      />
      <i class="size-2 shrink-0 rounded-full" style={dot} />
      <span class="min-w-0 flex-1 truncate">{props.value}</span>
    </label>
  );
}

// A tag search's field and its last row, which makes the tag typed while it
// names none in use. A tags panel and a tab's menu share them.
export const SEARCH_TAGS = 'Search or create tag…';
export function CreateTagRow(props: { typed: string; make: () => void }): JSX.Element {
  return (
    <Button
      variant="ghost"
      class="tags-create h-auto justify-start gap-2 overflow-hidden rounded-md px-2 py-1.5 font-normal focus-visible:bg-accent focus-visible:ring-0 [&>span]:min-w-0 [&>span]:truncate [&>svg]:size-3.5 [&>svg]:text-muted-foreground"
      tabindex="-1"
      // As a tag row: a press mustn't move focus, which a chip's popover
      // would take for leaving it.
      ref={[listen('mousedown', (e) => e.preventDefault()), listen('click', () => props.make())]}
    >
      {icons.plus()}
      <span>Create “{props.typed.trim()}”</span>
    </Button>
  );
}

// The tab's right-click menu: a box to search the tags in use or type a new
// one, then a checkbox per tag it finds, checked for the tab's own. Enter
// ticks the tag typed, making it when it's new, and the menu stays open.
function TagMenu(props: { session: Session }): JSX.Element {
  const s = props.session;
  const [typed, setTyped] = syncSignal('');
  // The tags in use as the menu opened, and those made in it: unticking the
  // last tab's tag keeps its row, so it can be ticked again.
  const [tags, setOffered] = syncSignal(untrack(usedTags));
  const mine = () => s.tags();
  let field!: HTMLInputElement;
  const pick = () => {
    if (!field.value.trim()) return;
    setTags(s, pickTyped(s.tags(), usedTags(), field.value));
    setOffered([...new Set([...tags(), ...s.tags()])].sort());
    field.value = '';
    setTyped('');
    field.focus();
  };
  return (
    <>
      <Input
        ref={[
          (el) => (field = el as HTMLInputElement),
          listen('input', () => setTyped(field.value)),
          listen('keydown', (e) => {
            if (e.key !== 'Enter' || e.isComposing) return;
            e.preventDefault();
            pick();
          }),
        ]}
        type="text"
        class="mb-1"
        placeholder={SEARCH_TAGS}
        maxlength={24}
        autocomplete="off"
        aria-label="Search or create tag"
      />
      <div class="flex flex-col">
        <For each={searchTags(tags(), typed())}>
          {(tag) => (
            <CheckRow value={tag} on={mine().includes(tag)} change={(on) => setTags(s, toggleTag(s.tags(), tag, on))} />
          )}
        </For>
        <Show when={typed().trim() && !exactTag(tags(), typed())}>
          <CreateTagRow typed={typed()} make={pick} />
        </Show>
      </div>
    </>
  );
}

// A tab's right-click menu: the kit's popover, one for every tab, at the
// pointer (kept inside the window). Its field takes focus; Esc or a press
// outside closes it, handing focus back to the tab.
const tagMenu = createPopoverController<Session>();
const [tagged, setTagged] = syncSignal<{ s: Session; tab: HTMLElement } | null>(null);

export function openTagMenu(s: Session, tab: HTMLElement, x: number, y: number): void {
  setTagged({ s, tab });
  flush();
  void tagMenu.open({ payload: s, anchor: { x, y } });
}

// Mounted once by App(), outside the tab strip.
export function TagMenuHost(): JSX.Element {
  return (
    <Popover controller={tagMenu}>
      <PopoverContent
        aria-label="Tab tags"
        side="bottom"
        align="start"
        class="w-64 gap-0 p-1"
        // The tab, drawn again if a tag moved it to another group.
        finalFocus={() => {
          const t = tagged();
          if (!t || t.tab.isConnected) return t?.tab;
          return document.querySelector<HTMLElement>(`#tabs .tab:not(.mirror)[data-id="${CSS.escape(t.s.id)}"]`);
        }}
      >
        <Show when={tagged()} keyed>
          {(t) => <TagMenu session={t.s} />}
        </Show>
      </PopoverContent>
    </Popover>
  );
}

// Gives a new tab its labels.
export function labelTab(s: Session, info: SessionInfo): void {
  applyTags(s, tagsOf(info));
  void refreshRepo(s);
}

// Tags this browser kept before the daemon held them go up once: each card
// still there and untagged gets them (another browser's, moved first, stay).
// Every scope's cards, so the Factory page's go too. The browser forgets its
// own only once every one is saved: never while the daemon keeps no tags
// (before 1.21), lists no cards, or refuses one.
async function moveLocalTags(): Promise<void> {
  const raw = localStorage.getItem(TAGS_KEY);
  if (raw === null) return;
  let local: Record<string, string[]>;
  try {
    local = parseTags(JSON.parse(raw));
  } catch {
    return;
  }
  try {
    const res = await daemonFetch('/api/sessions?scope=all');
    if (!res.ok) return;
    const cards = (await res.json()) as SessionInfo[];
    if (!daemonKeepsTags(cards)) return;
    let saved = true;
    for (const [id, list] of Object.entries(tagsToMove(local, cards))) {
      const kept = await putTags(id, list).catch(() => null);
      if (!kept) saved = false;
      const open = store.sessions.find((s) => s.id === id);
      if (open && kept) applyTags(open, kept);
    }
    if (saved) localStorage.removeItem(TAGS_KEY);
  } catch {}
}

export function initTabLabels(): void {
  void moveLocalTags();
  // While this browser keeps them, tags changed in another of its windows
  // reach these tabs.
  addEventListener('storage', (e) => {
    if (!browserKeeps || (e.key !== TAGS_KEY && e.key !== null)) return;
    const all = storedTags();
    for (const s of store.sessions) applyTags(s, all[s.id] ?? []);
  });
  // The active tab's shell may `cd` into another repo: check it on a switch
  // and every few seconds.
  onActivate(() => {
    if (store.active) void refreshRepo(store.active);
  });
  setInterval(() => store.active && !document.hidden && refreshRepo(store.active), 3000);
}
