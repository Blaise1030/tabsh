// New card, laid out like Linear's New issue, in the kit's Dialog: Esc or a
// press on the backdrop closes it. The folder (searched as it's typed, recent
// ones offered first; see folder-picker.ts) and the agent provider (set up in
// the palette; the last one used first) as chips at the top, the first prompt
// as the body, then the column it goes in and optional tags. The agent chip
// is the kit's Dropdown Menu, the column chip its Select, and the folder and
// tags chips its Popovers, the tags ticked in the same panel as a card's Tags
// submenu (tags-submenu.tsx; the group it opens in gives its tag, which can
// be taken off). Images dropped anywhere on the dialog, pasted into the
// prompt or picked with the paperclip are uploaded on Create and their paths
// follow the prompt. The board stays open and the card goes on top of its
// column. In Backlog it waits, and its agent starts when it's dragged to In
// progress; in In progress, its agent starts at once. With Create more on,
// the dialog stays open for the next card. The card is titled by its prompt
// until its terminal gives it a title. A Backlog card still waiting on its
// prompt opens here too, to edit (its card menu's Edit): its prompt, agent
// and tags, in the folder and column it has.
// biome-ignore-all lint/a11y/noNoninteractiveElementToInteractiveRole: the folder field's listbox, filled by folder-picker.ts
import type { JSX } from '@solidjs/web';
import { createEffect, For, flush, Show } from 'solid-js';
import { ApiError, api, daemonFetch, uploadFile } from '../daemon/client.ts';
import { Button } from '../kit/button.tsx';
import { Dialog, DialogContent, DialogTitle } from '../kit/dialog.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../kit/dropdown-menu.tsx';
import { listen } from '../kit/listen.ts';
import { Popover, PopoverContent, PopoverTrigger } from '../kit/popover.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger } from '../kit/select.tsx';
import { Switch } from '../kit/switch.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { newTabGroup } from '../sessions/groups.tsx';
import { openTab, type Session, type SessionInfo, store } from '../sessions/store.ts';
import { setName } from '../sessions/tabs.ts';
import { setTags, tagBadge } from '../sessions/tags.tsx';
import type { AgentMode, Project } from '../settings/schema.ts';
import { current, saveSetting, saveSettings } from '../settings/settings.ts';
import { isMac } from '../ui/dom.ts';
import { glyph, icons, providerIcon } from '../ui/icons.tsx';
import { setEditCard } from './card-menu.ts';
import { type FolderPicker, initFolderPicker } from './folder-picker.ts';
import { STATUS_NAMES } from './glyph.ts';
import { recentFolders, type Status, withImages } from './model.ts';
import { canUseUi, openTabCreateBody } from './new-card-mode.ts';
import { ProjectBadge, ProjectPicker } from './project-picker.tsx';
import { addProject, initialProject, nextLastProject, removeProject, seedProjects } from './projects.ts';
import { applyCard, cardOf } from './status.ts';
import { TagsPanel } from './tags-submenu.tsx';
import { moveToTop, setNewCard } from './view.tsx';
import { type RepoAnswer, worktreeBody, worktreeToggle } from './worktree.ts';

type Step = 'pick' | 'folder' | 'compose';
type FolderMode = 'add' | 'use';

// The columns a new card can go in.
type Start = 'backlog' | 'in_progress';
// An image waiting to be uploaded on Create, shown by its blob: URL.
type Image = { file: File; url: string };

let content: HTMLElement;
let formEl: HTMLFormElement;
let promptEl: HTMLTextAreaElement;
let cwdEl: HTMLInputElement;
let folder: FolderPicker;
let tagsPanel: TagsPanel;

// The providers offered (by name) and the one picked, and what the last try
// said (null: nothing).
const [providers, setProviders] = syncSignal<string[]>([]);
const [provider, setProvider] = syncSignal('');
const [agentMode, setAgentMode] = syncSignal<AgentMode>('tui');
const [error, setError] = syncSignal<string | null>(null);
const [open, setOpen] = syncSignal(false); // the dialog
const [tagsOpen, setTagsOpen] = syncSignal(false);
const [start, setStart] = syncSignal<Start>('backlog');
const [images, setImages] = syncSignal<Image[]>([]);
const [big, setBig] = syncSignal(false); // the expanded dialog
const [dragging, setDragging] = syncSignal(false); // files over the dialog
const [busy, setBusy] = syncSignal(false); // creating: uploads and the card
// What the Folder and Tags chips show.
const [folderText, setFolderText] = syncSignal('');
const [repoAnswer, setRepoAnswer] = syncSignal<RepoAnswer>(null);
const [worktreeOn, setWorktreeOn] = syncSignal(false);
const [pickedTags, setPickedTags] = syncSignal<string[]>([]);
// The card being edited (null: a new one), and the agent it had.
const [editing, setEditing] = syncSignal<Session | null>(null);
let editedProvider = '';
// New card steps: project list → optional folder search → compose.
const [step, setStep] = syncSignal<Step>('compose');
const [folderMode, setFolderMode] = syncSignal<FolderMode>('use');
const [projects, setProjects] = syncSignal<Project[]>([]);
const [chosenProject, setChosenProject] = syncSignal<Project | null>(null);
const [oneOff, setOneOff] = syncSignal(false);
const [projectQuery, setProjectQuery] = syncSignal('');
const [projectHighlight, setProjectHighlight] = syncSignal('');
let searchEl: HTMLInputElement | null = null;

// The home folder as seen in other cards' paths, until the folder search
// hears the daemon's.
const cardsHome = () =>
  store.sessions.map((s) => s.card().cwd?.match(/^\/(Users|home)\/[^/]+/)?.[0]).find(Boolean) ?? null;

const isImage = (f: File) => f.type.startsWith('image/');
const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');

function addImages(files: Iterable<File>): void {
  const added = [...files].filter(isImage).map((file) => ({ file, url: URL.createObjectURL(file) }));
  if (added.length) setImages([...images(), ...added]);
}

function removeImage(gone: Image): void {
  URL.revokeObjectURL(gone.url);
  setImages(images().filter((x) => x !== gone));
}

function clearImages(): void {
  for (const x of images()) URL.revokeObjectURL(x.url);
  setImages([]);
}

function close(): void {
  setOpen(false);
  setTagsOpen(false);
  setDragging(false);
  clearImages();
  setStep('compose');
}

function ensureProjects(): Project[] {
  const saved = current.saved.projects;
  if (saved !== null) {
    setProjects(saved);
    return saved;
  }
  const seeded = seedProjects(store.sessions.map((s) => ({ card: s.card() })));
  setProjects(seeded);
  saveSettings({ projects: seeded });
  return seeded;
}

function highlightFor(list: Project[]): string {
  const initial = initialProject(list, current.saved.lastProject);
  return initial ? `project:${initial.path}` : 'action:use';
}

function enterCompose(cwd: string, project: Project | null, asOneOff: boolean): void {
  cwdEl.value = cwd;
  setFolderText(cwd);
  setChosenProject(project);
  setOneOff(asOneOff);
  setStep('compose');
  flush();
  requestAnimationFrame(() => promptEl.focus());
}

function backToPicker(): void {
  setProjectQuery('');
  setProjectHighlight(highlightFor(projects()));
  setStep('pick');
  flush();
  requestAnimationFrame(() => searchEl?.focus());
}

function openFolderStep(mode: FolderMode): void {
  setFolderMode(mode);
  const recent = recentFolders(store.sessions.map((s) => ({ card: s.card() })));
  folder.reset(recent, cardsHome());
  cwdEl.value = '';
  setFolderText('');
  setStep('folder');
  flush();
  requestAnimationFrame(() => {
    cwdEl.focus();
    folder.open();
  });
}

function pickProject(project: Project): void {
  enterCompose(project.path, project, false);
}

function onFolderPicked(): void {
  const path = folder.value();
  setFolderText(cwdEl.value);
  if (!path) return;
  if (folderMode() === 'add') {
    const { list, chosen } = addProject(projects(), path);
    setProjects(list);
    saveSettings({ projects: list });
    pickProject(chosen);
    return;
  }
  enterCompose(path, null, true);
}

export function openNewCard(status: Status): void {
  setEditing(null);
  setWorktreeOn(false);
  setRepoAnswer(null);
  setStart(status === 'backlog' ? 'backlog' : 'in_progress');
  formEl.reset();
  setError(null);
  setBusy(false);
  clearImages();
  setChosenProject(null);
  setOneOff(false);
  const recent = recentFolders(store.sessions.map((s) => ({ card: s.card() })));
  folder.reset(recent, cardsHome());
  cwdEl.value = '';
  setFolderText('');
  const list = ensureProjects();
  setProjectQuery('');
  setProjectHighlight(highlightFor(list));
  setStep('pick');
  // Flush before open: JSX still reads the deferred Solid signal, so opening
  // in the same turn as setStep('pick') would paint the compose step first.
  flush();
  const names = current.saved.providers.map((p) => p.name);
  setProviders(names);
  const last = current.saved.agentProvider;
  const picked = names.includes(last) ? last : (names[0] ?? '');
  setProvider(picked);
  const prov = current.saved.providers.find((p) => p.name === picked);
  const mode = current.saved.agentMode;
  setAgentMode(mode === 'ui' && canUseUi(prov) ? 'ui' : 'tui');
  const { tag } = newTabGroup();
  setPickedTags(tag ? [tag] : []);
  tagsPanel.field.value = '';
  setOpen(true);
  flush();
  requestAnimationFrame(() => searchEl?.focus());
}

// A Backlog card that hasn't started: its prompt, agent and tags.
export function openEditCard(s: Session): void {
  setEditing(s);
  setStep('compose');
  setChosenProject(null);
  setOneOff(false);
  formEl.reset();
  setError(null);
  setBusy(false);
  clearImages();
  setFolderText(s.card().cwd ?? '~');
  setProviders(current.saved.providers.map((p) => p.name));
  // Its agent, when it's still one of the providers.
  editedProvider = current.saved.providers.find((p) => p.command === s.card().command)?.name ?? '';
  setProvider(editedProvider);
  setPickedTags([...s.tags()]);
  tagsPanel.field.value = '';
  promptEl.value = s.card().prompt ?? '';
  setOpen(true);
}

async function save(s: Session): Promise<void> {
  const picked = tagsPanel.withTyped(pickedTags());
  const chosen = provider() === editedProvider ? null : current.saved.providers.find((p) => p.name === provider());
  setBusy(true);
  setError(null);
  let info: SessionInfo | null;
  try {
    let paths: string[];
    try {
      paths = await Promise.all(images().map((x) => uploadFile(x.file)));
    } catch {
      setError("Couldn't attach the images");
      return;
    }
    const prompt = withImages(promptEl.value.trim(), paths);
    try {
      // Without a command, the card keeps its agent.
      info = await api<SessionInfo>('PATCH', `/${s.id}/prompt`, {
        prompt,
        ...(chosen && { command: chosen.command, resume: chosen.resume }),
      });
    } catch (err) {
      // 409: it left Backlog, so its agent already has the prompt.
      const started = err instanceof ApiError && err.status === 409;
      setError(started ? 'This card has already started' : "Couldn't save the card");
      return;
    }
  } finally {
    setBusy(false);
  }
  if (info) {
    setName(s, info.name, false);
    applyCard(s, cardOf(info));
  }
  setTags(s, picked);
  if (chosen) saveSetting('agentProvider', chosen.name);
  close();
}

async function submit(e: Event): Promise<void> {
  e.preventDefault();
  if (busy()) return;
  const edited = editing();
  if (edited) return save(edited);
  const data = new FormData(formEl);
  const cwd = folder.value();
  const saved = current.saved.providers;
  const chosen = saved.find((p) => p.name === provider()) ?? saved[0];
  const { command, resume } = chosen;
  const picked = tagsPanel.withTyped(pickedTags()); // a new tag typed but not entered still counts; a search doesn't
  const more = data.get('more') === 'on';
  setBusy(true);
  setError(null);
  let s: Session;
  try {
    let paths: string[];
    try {
      paths = await Promise.all(images().map((x) => uploadFile(x.file)));
    } catch {
      setError("Couldn't attach the images");
      return;
    }
    const prompt = withImages(String(data.get('prompt') ?? '').trim(), paths);
    try {
      const body = {
        ...openTabCreateBody({ ...(cwd && { cwd }), prompt, command, resume: resume ?? '' }, chosen, agentMode()),
        ...worktreeBody(worktreeOn() && worktreeToggle(repoAnswer()).enabled),
      };
      s = await openTab(body, false);
    } catch (err) {
      // The daemon's typed error (a missing folder, a git failure) is shown as-is.
      setError(err instanceof ApiError ? err.message : "Couldn't create the card");
      return;
    }
  } finally {
    setBusy(false);
  }
  // Exactly the chips: the group's tag, given on opening, goes if taken off.
  setTags(s, picked);
  // The next card offers it first.
  saveSetting('agentProvider', chosen.name);
  saveSetting('agentMode', agentMode());
  const nextLast = nextLastProject(current.saved.lastProject, cwd, oneOff());
  if (nextLast !== current.saved.lastProject) saveSetting('lastProject', nextLast);
  if (more) {
    // Same project, agent, column and tags; a fresh prompt (F1.8).
    promptEl.value = '';
    clearImages();
    promptEl.focus();
  } else close();
  await moveToTop(s, start()); // sets its status too
}

// A chip: a rounded box, an icon then its value; the triggers among them are
// highlighted while their menu or popover is open.
const CHIP =
  'inline-flex h-7.5 min-w-0 max-w-96 items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 text-[.8125rem] text-foreground outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-open:bg-accent [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&_.tag-badge]:text-xs';

const named = (icon: () => SVGSVGElement, text: string): JSX.Element => [icon(), <span class="truncate">{text}</span>];

function Thumb(props: { image: Image }): JSX.Element {
  const x = props.image;
  return (
    <span class="group relative size-18 overflow-hidden rounded-lg border border-border bg-muted">
      <img class="block size-full object-cover" src={x.url} alt={x.file.name} title={x.file.name} />
      <Button
        variant="ghost"
        size="icon-xs"
        class="absolute top-1 right-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 hover:bg-black/60 hover:text-white focus-visible:opacity-100"
        aria-label={`Remove ${x.file.name}`}
        ref={listen('click', () => removeImage(x))}
      >
        {icons.close()}
      </Button>
    </span>
  );
}

// Compose's first chip: a saved project (badge + name) or a one-off folder.
// Clicking it goes back to the picker (F1.5, F2.4).
function ProjectOrFolderChip(): JSX.Element {
  const project = () => chosenProject();
  return (
    <Button
      variant="ghost"
      aria-label={project() ? 'Project' : 'Folder'}
      class={cn(CHIP, 'hover:bg-accent')}
      title={folderText()}
      ref={listen('click', backToPicker)}
    >
      <Show when={project()} fallback={icons.folder()}>
        {(p) => <ProjectBadge name={p().name} />}
      </Show>
      <span class="truncate">{project()?.name ?? (folderText() || 'Folder')}</span>
    </Button>
  );
}

// The tags chip: a Popover holding the tags panel.
function TagsChip(): JSX.Element {
  return (
    <Popover
      open={tagsOpen()}
      onOpenChange={(next) => {
        setTagsOpen(next);
        tagsPanel.close(); // so it lists the tags in use now
        if (next) tagsPanel.open(true);
      }}
    >
      <PopoverTrigger aria-label="Tags" class={CHIP}>
        {icons.tag()}
        {pickedTags().length ? pickedTags().map((t) => tagBadge(t)) : <span class="truncate">Tags</span>}
      </PopoverTrigger>
      <PopoverContent
        aria-label="Tags"
        align="start"
        keepMounted
        class="w-auto bg-transparent p-0 shadow-none ring-0 [&>.tags-submenu]:static [&>.tags-submenu]:min-w-56 [&>.tags-submenu]:shadow-lg"
      >
        {tagsPanel.panel}
      </PopoverContent>
    </Popover>
  );
}

// The column chip: a Select of the columns a new card can go in.
function ColumnChip(): JSX.Element {
  return (
    <Select value={start()} onValueChange={(v) => v && setStart(v as Start)}>
      <SelectTrigger aria-label="Column" size="sm" class={cn(CHIP, 'h-7.5 border-border pr-1.5 dark:bg-transparent')}>
        {named(() => glyph(start()), STATUS_NAMES[start()])}
      </SelectTrigger>
      <SelectContent aria-label="Column" align="start" class="w-auto min-w-40">
        <For each={COLUMNS}>
          {(v) => (
            <SelectItem value={v} label={STATUS_NAMES[v]}>
              {glyph(v)}
              {STATUS_NAMES[v]}
            </SelectItem>
          )}
        </For>
      </SelectContent>
    </Select>
  );
}
const COLUMNS: Start[] = ['backlog', 'in_progress'];

// Agent chip: provider plus TUI/UI in one menu. The face shows the mode so
// the separate mode crumb is not needed.
function AgentMenu(): JSX.Element {
  const prov = () => current.saved.providers.find((p) => p.name === provider());
  const iconOf = (name: string) => providerIcon(current.saved.providers.find((p) => p.name === name)?.command ?? '');
  return (
    // Not modal, as before: a press outside closes it and reaches what it hit.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger aria-label="Agent" class={CHIP}>
        {providerIcon(prov()?.command ?? '')()}
        <span class="truncate">{provider() || 'Agent'}</span>
        <span class="ml-0.5 shrink-0 rounded bg-foreground/8 px-1.5 text-[.6875rem] font-medium text-muted-foreground">
          {agentMode() === 'ui' ? 'UI' : 'TUI'}
        </span>
        {icons.chevronDown()}
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label="Agent" align="start" class="min-w-48">
        <DropdownMenuRadioGroup
          value={provider()}
          onValueChange={(v) => {
            setProvider(v);
            const next = current.saved.providers.find((p) => p.name === v);
            if (agentMode() === 'ui' && !canUseUi(next)) setAgentMode('tui');
          }}
        >
          <For each={providers()}>
            {(v) => (
              <DropdownMenuRadioItem value={v} label={v} closeOnSelect>
                {named(iconOf(v), v || 'Agent')}
              </DropdownMenuRadioItem>
            )}
          </For>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <label class="flex cursor-default items-center justify-between gap-3 px-1.5 py-1 text-[.8125rem] has-disabled:opacity-55">
          <span>Mode</span>
          <span class="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span class={agentMode() === 'tui' ? 'font-medium text-foreground' : ''}>TUI</span>
            <Switch
              size="sm"
              aria-label="UI mode"
              checked={agentMode() === 'ui'}
              disabled={!canUseUi(prov())}
              onCheckedChange={(on) => setAgentMode(on && canUseUi(prov()) ? 'ui' : 'tui')}
            />
            <span class={agentMode() === 'ui' ? 'font-medium text-foreground' : ''}>UI</span>
          </span>
        </label>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// The New card dialog lives as long as the page.
export function NewCard(): JSX.Element {
  const cwd = (
    <input
      class="w-full border-0 border-b border-border bg-transparent px-2 py-1.5 text-[.8125rem] text-inherit outline-none"
      name="cwd"
      placeholder="Search folders or type a path…"
      aria-label="Folder"
      autocomplete="off"
      spellcheck="false"
      ref={listen('input', () => setFolderText(cwd.value))}
    />
  ) as HTMLInputElement;
  cwdEl = cwd;
  const folderList = (
    <ul
      id="new-card-folders"
      class="m-0 max-h-64 list-none overflow-y-auto p-0 text-[.8125rem] [&>[role=option]]:cursor-default [&>[role=option]]:truncate [&>[role=option]]:rounded-md [&>[role=option]]:px-2 [&>[role=option]]:py-1.5 [&>[role=option]]:hover:bg-accent [&>[role=option][aria-selected=true]]:bg-accent [&>[role=option][aria-selected=true]]:text-accent-foreground"
      role="listbox"
      aria-label="Folders"
      hidden
    />
  ) as HTMLUListElement;

  tagsPanel = TagsPanel(
    () => pickedTags(),
    (next) => setPickedTags(next),
    () => setTagsOpen(false),
  );
  let files!: HTMLInputElement;
  const dialog = (
    <Dialog open={open()} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      <DialogContent
        ref={(el: HTMLElement) => {
          content = el;
        }}
        id="new-card"
        // Kept on the page while closed: its fields are filled before it opens.
        keepMounted
        showCloseButton={false}
        initialFocus={() => (step() === 'compose' || editing() ? promptEl : step() === 'folder' ? cwdEl : searchEl)}
        class={cn(
          'w-[min(44rem,100%-2rem)] max-w-none rounded-[calc(var(--radius)+6px)] sm:max-w-none',
          // Picker clips long rows; folder/compose keep overflow-visible for the
          // folder listbox and any non-portaled popovers.
          step() === 'pick' && !editing() ? 'overflow-hidden' : 'overflow-visible',
          // Picker/folder: tighter inset so the list isn't floating in empty space.
          // Compose keeps the roomier Linear-style padding.
          step() === 'compose' || editing() ? 'gap-3 px-4 pt-3.5 pb-4' : 'gap-1.5 px-3 pt-2.5 pb-2.5',
          big() && step() === 'compose' && 'w-[min(64rem,100%-2rem)]',
          // On a phone it rises from the bottom as a sheet, in thumb reach,
          // with a grab bar on top, clear of the home indicator unless the
          // keyboard is up and covers it.
          "max-[799px]:top-auto max-[799px]:bottom-(--keyboard,0px) max-[799px]:left-0 max-[799px]:max-h-[calc(92dvh-var(--keyboard,0px))] max-[799px]:w-full max-[799px]:translate-0 max-[799px]:rounded-b-none max-[799px]:pt-5.5 max-[799px]:pb-[calc(1rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] max-[799px]:before:absolute max-[799px]:before:top-1.5 max-[799px]:before:left-1/2 max-[799px]:before:h-1 max-[799px]:before:w-9 max-[799px]:before:-translate-x-1/2 max-[799px]:before:rounded-sm max-[799px]:before:bg-border max-[799px]:before:content-['']",
        )}
        // Files dropped anywhere on the dialog are its own: they never reach
        // the terminal behind it (ui/drop.ts).
        onDragEnter={(e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.stopPropagation();
          setDragging(true);
        }}
        onDragOver={(e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.stopPropagation();
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
          setDragging(true);
        }}
        onDragLeave={(e: DragEvent) => {
          e.stopPropagation();
          if (!content.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(e: DragEvent) => {
          if (!hasFiles(e)) return;
          e.stopPropagation();
          e.preventDefault();
          setDragging(false);
          addImages(e.dataTransfer?.files ?? []);
        }}
      >
        <DialogTitle class="sr-only">{editing() ? 'Edit card' : 'New card'}</DialogTitle>
        <span class="sr-only" data-testid="new-card-step">
          {editing() ? 'compose' : step()}
        </span>
        <div class={cn('flex min-w-0 flex-col gap-1.5', (step() !== 'pick' || editing()) && 'hidden')}>
          <header class="flex items-center justify-between gap-2">
            <h2 class="m-0 text-sm font-medium">New card</h2>
            <Button variant="ghost" size="icon-sm" value="cancel" aria-label="Close" ref={listen('click', close)}>
              {icons.close()}
            </Button>
          </header>
          <ProjectPicker
            projects={projects()}
            query={projectQuery()}
            onQueryChange={setProjectQuery}
            highlight={projectHighlight()}
            onHighlightChange={setProjectHighlight}
            onPickProject={pickProject}
            onUseFolder={() => openFolderStep('use')}
            onAddProject={() => openFolderStep('add')}
            searchRef={(el) => {
              searchEl = el;
            }}
            onRemove={(path) => {
              const next = removeProject(projects(), path);
              setProjects(next);
              saveSettings({ projects: next });
              if (projectHighlight() === `project:${path}`) setProjectHighlight(highlightFor(next));
            }}
          />
        </div>
        <div class={cn('flex flex-col gap-1.5', (step() !== 'folder' || editing()) && 'hidden')}>
          <header class="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label="Back" ref={listen('click', backToPicker)}>
              {icons.back()}
            </Button>
            <h2 class="m-0 flex-1 text-sm font-medium">{folderMode() === 'add' ? 'Add project' : 'Use a folder'}</h2>
            <Button variant="ghost" size="icon-sm" value="cancel" aria-label="Close" ref={listen('click', close)}>
              {icons.close()}
            </Button>
          </header>
          <div
            class="flex flex-col gap-1"
            ref={listen('keydown', (e) => {
              if (e.key === 'Backspace' && !e.isComposing && cwdEl.value === '') {
                e.preventDefault();
                backToPicker();
                return;
              }
              // Enter with the list closed confirms the typed path (e2e and
              // a full path the user already knows).
              if (
                e.key === 'Enter' &&
                !e.isComposing &&
                folderList.hidden &&
                cwdEl.value.trim() &&
                document.activeElement === cwdEl
              ) {
                e.preventDefault();
                onFolderPicked();
              }
            })}
          >
            {cwd}
            {folderList}
          </div>
        </div>
        <form
          ref={(el) => {
            formEl = el;
          }}
          id="new-card-form"
          class={cn('flex flex-col gap-3', step() !== 'compose' && !editing() && 'hidden')}
          onSubmit={submit}
        >
          <header class="flex items-start gap-2">
            <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
              {/* An edited card stays in its folder. */}
              <Show
                when={!editing()}
                fallback={
                  <span
                    class={cn(CHIP, 'cursor-default text-muted-foreground hover:bg-transparent')}
                    title={folderText()}
                  >
                    {icons.folder()}
                    <span class="truncate">{folderText()}</span>
                  </span>
                }
              >
                <ProjectOrFolderChip />
              </Show>
              <span class="inline-flex text-muted-foreground [&_svg]:size-3.5" aria-hidden="true">
                {icons.chevronRight()}
              </span>
              <AgentMenu />
            </div>
            <div class="-mt-1 -mr-1.5 flex gap-0.5">
              {/* A phone's sheet is already full width: no room to grow into. */}
              <Button
                variant="ghost"
                size="icon-sm"
                class="max-[799px]:hidden"
                aria-label={big() ? 'Collapse' : 'Expand'}
                aria-pressed={big() ? 'true' : 'false'}
                ref={listen('click', () => setBig(!big()))}
              >
                {big() ? icons.shrink() : icons.expand()}
              </Button>
              <Button variant="ghost" size="icon-sm" value="cancel" aria-label="Close" ref={listen('click', close)}>
                {icons.close()}
              </Button>
            </div>
          </header>
          <section class="flex flex-col gap-3">
            <textarea
              ref={[
                (el) => {
                  promptEl = el;
                },
                listen('keydown', (e) => {
                  if (e.key === 'Enter' && (isMac ? e.metaKey : e.ctrlKey)) {
                    e.preventDefault();
                    formEl.requestSubmit();
                  }
                }),
              ]}
              class={cn(
                'max-h-[50vh] min-h-[calc(2lh+.5rem)] w-full resize-none border-0 bg-transparent py-1 text-[1.0625rem] leading-normal text-inherit outline-none [field-sizing:content] placeholder:text-muted-foreground',
                big() && 'min-h-64 max-h-[65vh] max-[799px]:min-h-[calc(2lh+.5rem)] max-[799px]:max-h-[50vh]',
              )}
              name="prompt"
              rows={2}
              required
              aria-label="First prompt"
              placeholder="What should the agent do?"
              onPaste={(e) => {
                const pasted = [...(e.clipboardData?.files ?? [])].filter(isImage);
                if (!pasted.length) return;
                e.preventDefault(); // the image, not its file name as text
                addImages(pasted);
              }}
            />
            <Show when={images().length}>
              <div class="flex flex-wrap gap-2">
                <For each={images()}>{(x) => <Thumb image={x} />}</For>
              </div>
            </Show>
          </section>
          <div class="flex flex-wrap items-center gap-1.5">
            {/* An edited card stays in Backlog. */}
            <Show when={!editing()}>
              <ColumnChip />
            </Show>
            <TagsChip />
            <Show when={!editing()}>
              <label class={cn(CHIP, 'cursor-text')}>
                <Switch
                  size="sm"
                  aria-label="Worktree"
                  disabled={!worktreeToggle(repoAnswer()).enabled}
                  checked={worktreeOn()}
                  onCheckedChange={(on) => setWorktreeOn(on)}
                />
                <span>Worktree</span>
                <Show when={worktreeToggle(repoAnswer()).branchLabel}>
                  {(label) => <span class="truncate">{label()}</span>}
                </Show>
              </label>
            </Show>
          </div>
          <p class="new-card-error m-0 text-[.8125rem] text-destructive" role="alert" hidden={error() === null}>
            {error() ?? ''}
          </p>
          <footer class="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              aria-label="Attach images"
              title="Attach images (or drop them here)"
              ref={listen('click', () => files.click())}
            >
              {icons.paperclip()}
            </Button>
            <input
              ref={files}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={() => {
                addImages(files.files ?? []);
                files.value = '';
              }}
            />
            <Show when={!editing()}>
              <label class="ml-auto inline-flex cursor-pointer items-center gap-2 text-[.8125rem] text-muted-foreground">
                <Switch size="sm" name="more" />
                Create more
              </label>
            </Show>
            {/* Editing a card: no Create more, so Save keeps to the right. */}
            <Button type="submit" class={editing() ? 'ml-auto' : ''} disabled={busy()}>
              {editing() ? (busy() ? 'Saving…' : 'Save') : busy() ? 'Creating…' : 'Create card'}
            </Button>
          </footer>
          {/* Files dragged over the dialog: a dashed outline and a hint over it all. */}
          <div
            class={cn(
              'pointer-events-none absolute inset-1.5 z-20 hidden flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ring bg-background/88 text-sm font-medium text-foreground [&_svg]:size-5',
              dragging() && 'flex',
            )}
            aria-hidden="true"
          >
            {icons.paperclip()}
            <span>Drop images to attach</span>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
  // Ask the daemon about the picked folder: a repo enables the Worktree toggle.
  // Use folder.value() so `~/…` is expanded the same way Create sends cwd —
  // the chip shows a tildified path and a literal tilde fails git.
  let repoTimer: ReturnType<typeof setTimeout> | undefined;
  createEffect(folderText, (path) => {
    clearTimeout(repoTimer);
    if (!path) {
      setRepoAnswer(null);
      return;
    }
    repoTimer = setTimeout(async () => {
      const absolute = folder.value();
      try {
        const res = await daemonFetch(`/api/git/repo?path=${encodeURIComponent(absolute)}`);
        const answer = res.ok ? ((await res.json()) as RepoAnswer) : null;
        if (folderText() !== path) return; // a newer folder's answer is on its way
        setRepoAnswer(answer);
      } catch {
        if (folderText() === path) setRepoAnswer(null);
      }
      if (!worktreeToggle(repoAnswer()).enabled) setWorktreeOn(false);
    }, 250);
  });
  folder = initFolderPicker(cwd, folderList, onFolderPicked);
  setNewCard(openNewCard);
  setEditCard(openEditCard);
  return dialog;
}
