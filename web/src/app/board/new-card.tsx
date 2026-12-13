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
import { createEffect, For, flush, onCleanup, Show } from 'solid-js';
import { PromptBox } from '../chat/composer.tsx';
import { ModelPicker, type PickerChoice } from '../chat/model-picker.tsx';
import { searchChoices } from '../chat/model-search.ts';
import { ApiError, api, daemonFetch, uploadFile } from '../daemon/client.ts';
import { Button } from '../kit/button.tsx';
import { Dialog, DialogContent, DialogTitle } from '../kit/dialog.tsx';
import { listen } from '../kit/listen.ts';
import { Popover, PopoverContent, PopoverTrigger } from '../kit/popover.tsx';
import { SegmentedControl, SegmentedControlItem } from '../kit/segmented-control.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger } from '../kit/select.tsx';
import { Switch } from '../kit/switch.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { newTabGroup } from '../sessions/groups.tsx';
import { openTab, type Session, type SessionInfo, store } from '../sessions/store.ts';
import { setName } from '../sessions/tabs.ts';
import { setTags, tagBadge } from '../sessions/tags.tsx';
import { modelIn, modelsFor, reportedAgo, takesModel, withModel } from '../settings/agent-models.ts';
import type { AgentMode, Project } from '../settings/schema.ts';
import { current, saveSetting, saveSettings } from '../settings/settings.ts';
import { isMac, narrow, phone } from '../ui/dom.ts';
import { glyph, icons, providerIcon } from '../ui/icons.tsx';
import { setEditCard } from './card-menu.ts';
import { type FolderPicker, initFolderPicker } from './folder-picker.ts';
import { STATUS_NAMES } from './glyph.ts';
import { recentFolders, type Status, withImages } from './model.ts';
import { canUseUi, openTabCreateBody } from './new-card-mode.ts';
import { FIRST_ROW, highlightFor, ProjectBadge, ProjectPicker } from './project-picker.tsx';
import { addProject, removeProject, seedProjects } from './projects.ts';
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
// Built once: the field's props are rebuilt when Expand toggles, and a new ref would stack another listener.
const promptRef = [
  (el: HTMLTextAreaElement) => {
    promptEl = el;
  },
  listen('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.isComposing && (isMac ? e.metaKey : e.ctrlKey)) {
      e.preventDefault();
      formEl.requestSubmit();
    }
  }),
];
let cwdEl: HTMLInputElement;
let folder: FolderPicker;
let tagsPanel: TagsPanel;

// The providers offered (by name) and the one picked, and what the last try
// said (null: nothing).
const [providers, setProviders] = syncSignal<string[]>([]);
const [provider, setProvider] = syncSignal('');
const [agentMode, setAgentMode] = syncSignal<AgentMode>('tui');
// The model picked for the provider (null: Default, the agent's own choice).
const [model, setModel] = syncSignal<string | null>(null);

const providerNamed = (name: string) => current.saved.providers.find((p) => p.name === name);

// The model last picked for `name`, if it is still offered in `mode`.
function rememberedModel(name: string, mode: AgentMode): string | null {
  const id = current.saved.agentModel[name];
  return id && modelsFor(providerNamed(name), mode, current.saved.agentModels).some((m) => m.id === id) ? id : null;
}

function pickProvider(name: string): void {
  setProvider(name);
  // An edited card keeps the mode it was made with.
  const mode = !editing() && agentMode() === 'ui' && !canUseUi(providerNamed(name)) ? 'tui' : agentMode();
  setAgentMode(mode);
  // Back on an edited card's own agent: its own model. A GUI card's is the chat's.
  if (editing()) setModel(name === editedProvider ? editedModel : mode === 'ui' ? null : rememberedModel(name, mode));
  else setModel(rememberedModel(name, mode));
}

// A model the new mode doesn't offer (TUI without `{model}`) falls back to Default.
function pickMode(mode: AgentMode): void {
  if (mode === 'ui' && !canUseUi(providerNamed(provider()))) return;
  setAgentMode(mode);
  const picked = model();
  if (picked && !modelsFor(providerNamed(provider()), mode, current.saved.agentModels).some((m) => m.id === picked))
    setModel(null);
}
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
// The card being edited (null: a new one), and the agent and model it had.
const [editing, setEditing] = syncSignal<Session | null>(null);
let editedProvider = '';
let editedModel: string | null = null;
// New card steps: project list → optional folder search → compose.
const [step, setStep] = syncSignal<Step>('compose');
const [folderMode, setFolderMode] = syncSignal<FolderMode>('use');
const [projects, setProjects] = syncSignal<Project[]>([]);
const [chosenProject, setChosenProject] = syncSignal<Project | null>(null);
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

function enterCompose(cwd: string, project: Project | null): void {
  cwdEl.value = cwd;
  setFolderText(cwd);
  setChosenProject(project);
  setStep('compose');
  flush();
  requestAnimationFrame(() => promptEl.focus());
}

function backToPicker(): void {
  setProjectQuery('');
  setProjectHighlight(FIRST_ROW);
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
  enterCompose(project.path, project);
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
  enterCompose(path, null);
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
  const recent = recentFolders(store.sessions.map((s) => ({ card: s.card() })));
  folder.reset(recent, cardsHome());
  cwdEl.value = '';
  setFolderText('');
  ensureProjects();
  setProjectQuery('');
  setProjectHighlight(FIRST_ROW);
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
  setModel(rememberedModel(picked, agentMode()));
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
  formEl.reset();
  setError(null);
  setBusy(false);
  clearImages();
  setFolderText(s.card().cwd ?? '~');
  setProviders(current.saved.providers.map((p) => p.name));
  // Its agent, when it's still one of the providers, and the model its
  // command was made with (a GUI card's is the chat's business).
  const command = s.card().command ?? '';
  const made = current.saved.providers.find((p) => modelIn(p.command, command) !== undefined);
  editedProvider = made?.name ?? '';
  editedModel = made && s.mode !== 'ui' ? (modelIn(made.command, command) ?? null) : null;
  setProvider(editedProvider);
  setAgentMode(s.mode === 'ui' ? 'ui' : 'tui');
  setModel(editedModel);
  setPickedTags([...s.tags()]);
  tagsPanel.field.value = '';
  promptEl.value = s.card().prompt ?? '';
  setOpen(true);
}

async function save(s: Session): Promise<void> {
  const picked = tagsPanel.withTyped(pickedTags());
  // The agent changes when another provider or model is picked; else the card keeps its command.
  const chosen =
    provider() === editedProvider && model() === editedModel
      ? null
      : current.saved.providers.find((p) => p.name === provider());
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
        ...(chosen && {
          command: withModel(chosen.command, agentMode() === 'tui' ? model() : null),
          resume: chosen.resume,
        }),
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
        ...openTabCreateBody(
          { ...(cwd && { cwd }), prompt, command, resume: resume ?? '' },
          chosen,
          agentMode(),
          model(),
        ),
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
  // The next card offers it first, with the model last picked for this
  // provider (Default forgets it). One save: each is a whole-settings PUT,
  // and separate ones can land out of order.
  const models = { ...current.saved.agentModel };
  const pickedModel = model();
  if (pickedModel) models[chosen.name] = pickedModel;
  else delete models[chosen.name];
  saveSettings({ agentProvider: chosen.name, agentMode: agentMode(), agentModel: models });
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

// The agent control sits in the composer's toolbar, drawn like the chat's model button.
const AGENT_BUTTON =
  'inline-flex h-7 min-w-0 max-w-64 items-center gap-1.5 rounded-md border-0 bg-transparent px-2 text-xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-open:bg-accent [&_svg]:size-3.5 [&_svg]:shrink-0';

const named = (icon: () => SVGSVGElement, text: string): JSX.Element => [icon(), <span class="truncate">{text}</span>];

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

// Agent button: the provider, its model and TUI | GUI in one popover, on the
// chat's model picker frame (`chat/model-picker.tsx`): the providers in a rail,
// the chosen one's models in a searchable list (Default first: the agent's own
// choice), and the mode in the bottom bar. The models are the ones its agent
// last reported in a chat (`agent-models.ts`); a TUI card needs `{model}` in
// the provider's command to take one. An edited card keeps its mode.
const DEFAULT_MODEL = '__default__';

function AgentPicker(): JSX.Element {
  const [open, setOpen] = syncSignal(false);
  const [query, setQuery] = syncSignal('');
  const isNarrow = matches(narrow);
  const isPhone = matches(phone);
  const prov = () => providerNamed(provider());
  const offered = () => modelsFor(prov(), agentMode(), current.saved.agentModels);
  const iconOf = (name: string) => providerIcon(providerNamed(name)?.command ?? '');
  // An edited card's model may no longer be in its agent's list: show its id.
  const modelName = () => offered().find((m) => m.id === model())?.name ?? model() ?? 'Default';
  const choices = (): PickerChoice[] => searchChoices([{ id: DEFAULT_MODEL, name: 'Default' }, ...offered()], query());
  const footer = (): string | undefined => {
    const p = prov();
    if (!p) return undefined;
    if (agentMode() === 'tui' && !takesModel(p.command))
      return `${p.name}'s command has no {model}, so it runs its default. Add {model} to it in the palette's agent settings to pick one.`;
    if (!offered().length)
      return canUseUi(p)
        ? `No models yet. Run a GUI card with ${p.name} once and its models show up here.`
        : `${p.name} has no GUI (ACP) command, so its models can't be listed.`;
    return undefined;
  };
  const caption = () => {
    const known = current.saved.agentModels[provider()];
    return known && offered().length
      ? `Models as ${provider()} reported them ${reportedAgo(known.at, Date.now())}`
      : '';
  };
  return (
    <ModelPicker
      open={open()}
      onOpenChange={(next) => {
        if (next) setQuery('');
        setOpen(next);
      }}
      label="Agent and model"
      narrow={isNarrow()}
      phone={isPhone()}
      trigger={(trigger) => (
        <button {...trigger} type="button" aria-label="Agent" title="Agent and model" class={AGENT_BUTTON}>
          {iconOf(provider())()}
          <span class="truncate">{provider() || 'Agent'}</span>
          <span class="shrink-0 text-muted-foreground/60">·</span>
          <span class="truncate">{modelName()}</span>
          <span class="ml-0.5 shrink-0 rounded bg-foreground/8 px-1.5 text-[.6875rem] font-medium text-muted-foreground">
            {agentMode() === 'ui' ? 'GUI' : 'TUI'}
          </span>
          {icons.chevronDown()}
        </button>
      )}
      list={{
        choices: choices(),
        current: model() ?? DEFAULT_MODEL,
        query: query(),
        onQueryChange: setQuery,
        onPick: (id) => {
          setModel(id === DEFAULT_MODEL ? null : id);
          setOpen(false);
        },
        mark: () => iconOf(provider())(),
        note: (c) => (c.id === DEFAULT_MODEL ? "agent's choice" : undefined),
        // A GUI card's model goes to its agent when it starts; once made, it's the chat's to change.
        disabled: !!editing() && agentMode() === 'ui',
        title: editing() && agentMode() === 'ui' ? "Change a GUI card's model in its chat" : undefined,
        placeholder: 'Search models',
        footer: footer(),
        width: 'w-72',
      }}
      rail={
        <div class="flex w-44 min-w-0 shrink-0 flex-col gap-1 border-r p-2">
          <span class="px-1.5 pb-0.5 text-xs text-muted-foreground">Agent</span>
          <SegmentedControl
            aria-label="Agent"
            orientation="vertical"
            value={provider()}
            onValueChange={(v: string | null) => {
              if (v) pickProvider(v);
            }}
          >
            <For each={providers()}>
              {(name) => (
                <SegmentedControlItem
                  value={name}
                  class="justify-start gap-2 text-left [&_svg]:size-3.5 [&_svg]:shrink-0"
                >
                  {named(iconOf(name), name)}
                </SegmentedControlItem>
              )}
            </For>
          </SegmentedControl>
        </div>
      }
      bar={
        <>
          <SegmentedControl
            aria-label="Mode"
            disabled={!!editing()}
            title={editing() ? 'A card keeps the mode it was made with' : undefined}
            value={agentMode()}
            onValueChange={(v: string | null) => {
              if (v === 'tui' || v === 'ui') pickMode(v);
            }}
          >
            <SegmentedControlItem value="tui" class="px-4">
              TUI
            </SegmentedControlItem>
            <SegmentedControlItem
              value="ui"
              class="px-4"
              disabled={!canUseUi(prov())}
              title={canUseUi(prov()) ? undefined : `${provider()} has no GUI (ACP) command`}
            >
              GUI
            </SegmentedControlItem>
          </SegmentedControl>
          <Show when={caption()}>
            <span class="text-xs text-muted-foreground">{caption()}</span>
          </Show>
        </>
      }
    />
  );
}

/** Whether a media query matches, kept current while the component lives. */
function matches(query: MediaQueryList): () => boolean {
  const [on, setOn] = syncSignal(query.matches);
  const sync = () => setOn(query.matches);
  query.addEventListener('change', sync);
  onCleanup(() => query.removeEventListener('change', sync));
  return on;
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
          // Compose has none: the composer's box is the card.
          step() === 'compose' || editing() ? 'gap-0 p-0' : 'gap-1 p-1.5',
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
              if (projectHighlight() === `project:${path}`) setProjectHighlight(highlightFor(next, projectQuery()));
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
          <section>
            <PromptBox
              // A disabled chip (Worktree outside a repo) must not dim the whole box, as InputGroup does by default.
              // No focus ring: the composer is the whole card, so the ring drew a box round the dialog; the
              // caret is the focus indicator.
              class="h-auto rounded-[inherit] border-0 bg-transparent has-[[data-ui=input-group-control]:focus-visible]:ring-0 has-disabled:bg-transparent has-disabled:opacity-100 dark:bg-transparent dark:has-disabled:bg-transparent"
              images={images()}
              onAddImages={addImages}
              onRemoveImage={removeImage}
              toolbarClass="flex-wrap"
              header={
                <>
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
                    {/* An edited card stays in Backlog. */}
                    <Show when={!editing()}>
                      <ColumnChip />
                    </Show>
                    <TagsChip />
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
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      value="cancel"
                      aria-label="Close"
                      ref={listen('click', close)}
                    >
                      {icons.close()}
                    </Button>
                  </div>
                </>
              }
              field={{
                ref: promptRef,
                class: cn(
                  'max-h-[50vh] min-h-[calc(2lh+.5rem)] px-3 text-[1.0625rem] leading-normal md:text-[1.0625rem] [field-sizing:content]',
                  big() && 'min-h-64 max-h-[65vh] max-[799px]:min-h-[calc(2lh+.5rem)] max-[799px]:max-h-[50vh]',
                ),
                name: 'prompt',
                rows: 2,
                required: true,
                'aria-label': 'First prompt',
                placeholder: 'What should the agent do?',
              }}
            >
              <AgentPicker />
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
              {/* Together at the right, so a wrapped toolbar keeps Create card beside Create more. */}
              <span class="ml-auto flex items-center gap-3">
                <Show when={!editing()}>
                  <label class="inline-flex cursor-pointer items-center gap-2 text-[.8125rem] text-muted-foreground">
                    <Switch size="sm" name="more" />
                    Create more
                  </label>
                </Show>
                <Button type="submit" disabled={busy()}>
                  {editing() ? (busy() ? 'Saving…' : 'Save') : busy() ? 'Creating…' : 'Create card'}
                </Button>
              </span>
            </PromptBox>
          </section>
          <p class="new-card-error m-0 text-[.8125rem] text-destructive" role="alert" hidden={error() === null}>
            {error() ?? ''}
          </p>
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
