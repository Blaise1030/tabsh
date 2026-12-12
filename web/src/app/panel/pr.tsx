// The Pull requests tab's body, for any card: the PRs the card holds (attached by
// `tabsh pr add` or Create PR only), each with its state, number, title, a link that
// opens it and a trash button that detaches it (detach-pr.ts). Then a worktree card's branch;
// while the card holds no open or merged PR from its branch, Create PR / Create draft
// PR, which are the card menu's own action (board/create-pr.ts). Below, the files the
// branch changed since it left the default branch (the daemon's `/changes`), each a
// row that opens its File tab. A card with no branch instead shows its PRs' own
// changes (the daemon's `/prs/changes`, from `gh pr diff`): one PR's under its row,
// or, for several, a list to pick one from (#388). One element for every card: it
// shows the active card's. A card whose worktree merge cleanup has cleared keeps its
// PRs here, and has no files of its own to list.

import { Dynamic, type JSX } from '@solidjs/web';
import { createEffect, createMemo, For, Match, onCleanup, Show, Switch } from 'solid-js';
import { createPr, creatingPr } from '../board/create-pr.ts';
import { canCreatePr, PR_BADGE, prBadge } from '../board/worktree.ts';
import { ApiError, api } from '../daemon/client.ts';
import { openInPane } from '../files/open.tsx';
import { Button, buttonVariants } from '../kit/button.tsx';
import { SegmentedControl, SegmentedControlItem } from '../kit/segmented-control.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { active, type CardPr, type Session } from '../sessions/store.ts';
import type { DiffLayout } from '../settings/schema.ts';
import { current, onSaved, saveSetting } from '../settings/settings.ts';
import { icons } from '../ui/icons.tsx';
import { detachError, detaching, detachPr } from './detach-pr.ts';
import type { Section } from './diffs.tsx';
import { clickMerge, disarmMerge, mergeArmed, mergeError, mergingPr } from './merge-pr.ts';
import {
  allOpen,
  BACK_LABEL,
  BRANCH_LIST,
  type ChangedFile,
  type Changes,
  canMerge,
  changeFile,
  changeNote,
  detachLabel,
  diffPrint,
  diffStyleFor,
  diffToggleLabel,
  fileOpen,
  isViewed,
  mergeStep,
  NO_PRS_HINT,
  openLabel,
  type PrChanges,
  partialNote,
  plainPrView,
  prChangesPath,
  previewsPrs,
  prFilesLabel,
  type SkipReason,
  SPLIT_NARROW_HINT,
  skippedNote,
  statusLabel,
  toggleAllLabel,
  unlisted,
  viewedCount,
} from './model.ts';
import { CardDescriptions, PrDescription, PrTabs, prTab } from './pr-description.tsx';
import { setTick, tickOf } from './viewed.ts';

// Whether the tab is on screen (selected, in a panel that shows), set by the panel.
const [shown, setShown] = syncSignal(false);
export const showPr = (on: boolean): void => {
  setShown(on);
};

// The changed files of the card the tab is on: loading (nothing to show yet), the
// list, or the daemon's message when it could not make one.
type View = { id: string; loading: boolean; data: Changes | null; error: string | null };
const [view, setView] = syncSignal<View | null>(null);
let ticket = 0;

// Asks for the list again; the answer of an older ask, or of another card, is dropped.
async function load(id: string): Promise<void> {
  const mine = ++ticket;
  const now = view();
  setView({ id, loading: true, data: now?.id === id ? now.data : null, error: null });
  try {
    const data = await api<Changes>('GET', `/${id}/changes`);
    if (mine === ticket) setView({ id, loading: false, data, error: null });
  } catch (err) {
    if (mine !== ticket) return;
    const error = err instanceof ApiError ? err.message : "Couldn't list the changed files";
    setView({ id, loading: false, data: null, error });
  }
}

const LABEL = 'text-muted-foreground text-xs';
// A file's status letter; in a dark theme the light tints the PR badges use (#412).
const STATUS =
  'inline-block w-4 shrink-0 text-center font-mono text-xs font-semibold data-[status=A]:text-[#166534] data-[status=D]:text-[#9f1239] data-[status=M]:text-[#92400e] data-[status=R]:text-[#5b21b6] dark:data-[status=A]:text-[#bbf7d0] dark:data-[status=D]:text-[#fecdd3] dark:data-[status=M]:text-[#fde68a] dark:data-[status=R]:text-[#ddd6fe]';

// A file's header row (#412): a muted fill with rounded corners, so each file's start
// stands out from the diff lines under it. Its muted text is mixed stronger, as the
// board's current row does, to read at 4.5:1 on that fill.
const HEAD =
  'change-head flex items-center gap-1 rounded-md bg-muted [--muted-foreground:color-mix(in_srgb,var(--foreground)_75%,var(--background))]';
// A ghost button's hover on a file's header row (#412), which is already `bg-muted`:
// a tint of the text colour, so the hover shows on top of it.
const ON_HEAD = 'hover:bg-foreground/10 aria-expanded:hover:bg-foreground/10 dark:hover:bg-foreground/10';

// The diff view's code, loaded when a card's changes first have a patch: it holds the
// library, which the page doesn't carry (F4.4).
type Diffs = typeof import('./diffs.tsx');
const [diffs, setDiffs] = syncSignal<Diffs | null>(null);
let diffsRequested = false;
function loadDiffs(): void {
  if (diffsRequested) return;
  diffsRequested = true;
  import('./diffs.tsx').then(
    (m) => {
      setDiffs(m);
    },
    (err) => {
      console.error(err);
      diffsRequested = false; // tried again the next time a card's list goes from no patch to one
    },
  );
}

// The Split / Stacked choice, the `diffLayout` setting: the same on every card and browser.
const [layout, setLayout] = syncSignal<DiffLayout>(current.saved.diffLayout);
onSaved((s) => setLayout(s.diffLayout));

// One changed file: its chevron (which hides and shows its diff), status, path (and a
// rename's old one) and Viewed tick, then the reason it has no lines and its diff, drawn in
// `diffStyle`, while it is open: a closed file draws nothing. With a `root` (a worktree
// card's own changes) its name opens the file in a File tab, but for a deleted file; with
// none (a PR's, whose repo may not be on this disk) it opens nothing.
function ChangeRow(props: {
  session: Session;
  root: string | null;
  file: ChangedFile;
  section: Section | undefined;
  skipped: SkipReason | undefined;
  diffStyle: DiffLayout;
  open: boolean;
  onToggle: () => void;
  viewed: boolean;
  // Null while the file's print is not known yet: the tick can't be set then.
  onViewed: ((on: boolean) => void) | null;
}): JSX.Element {
  const path = () => (props.root === null ? null : changeFile(props.root, props.file));
  const struck = () => props.file.status === 'D';
  let box!: HTMLInputElement;
  const body = (
    <>
      <span role="img" aria-label={statusLabel(props.file.status)} class={STATUS} data-status={props.file.status}>
        {props.file.status}
      </span>
      <span class="change-path min-w-0 break-all text-left">{props.file.path}</span>
      <Show when={changeNote(props.file)}>{(note) => <span class={`${LABEL} shrink-0`}>{note()}</span>}</Show>
    </>
  );
  return (
    <li data-status={props.file.status} class="change-row flex flex-col">
      <div class={HEAD}>
        <Button
          variant="ghost"
          size="icon-xs"
          // Not the kit's open-menu fill: an open file is not an open menu.
          class={cn(
            'change-toggle shrink-0 text-muted-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground aria-expanded:hover:text-foreground',
            ON_HEAD,
          )}
          aria-label={diffToggleLabel(props.file.path)}
          title={diffToggleLabel(props.file.path)}
          aria-expanded={props.open ? 'true' : 'false'}
          onClick={() => props.onToggle()}
        >
          <span class={cn('flex transition-transform', props.open && 'rotate-90')}>{icons.chevronRight()}</span>
        </Button>
        <div class="min-w-0 flex-1">
          <Show
            when={path()}
            fallback={
              <div
                class={`flex items-baseline gap-2 px-2 py-1 text-muted-foreground${struck() ? ' line-through' : ''}`}
              >
                {body}
              </div>
            }
          >
            {(abs) => (
              <Button
                variant="ghost"
                size="sm"
                class={cn('h-auto w-full justify-start gap-2 whitespace-normal px-2 py-1 font-normal', ON_HEAD)}
                onClick={() => openInPane(props.session, { text: abs() })}
              >
                {body}
              </Button>
            )}
          </Show>
        </div>
        <label class={`${LABEL} change-viewed flex shrink-0 cursor-default items-center gap-1.5 px-1`}>
          <input
            ref={box}
            type="checkbox"
            class="m-0 size-3.5 accent-primary"
            checked={props.viewed}
            disabled={!props.onViewed}
            onChange={() => props.onViewed?.(box.checked)}
          />
          Viewed
        </label>
      </div>
      <Show when={props.open}>
        <Show when={props.skipped}>
          {(reason) => (
            <p class="change-skipped m-0 px-2 pb-1 text-muted-foreground text-xs">{skippedNote(reason())}</p>
          )}
        </Show>
        <Show when={props.section}>
          {(section) => (
            <Show when={diffs()}>
              {(m) => <Dynamic component={m().DiffBody} section={section()} diffStyle={props.diffStyle} />}
            </Show>
          )}
        </Show>
      </Show>
    </li>
  );
}

// A list of changed files, each with its diff from `patch` and the reason it has none,
// under the Split / Stacked control and the count of files viewed, then how many more the
// daemon did not list. Shared by a worktree card's own changes (`list` BRANCH_LIST) and a
// PR's preview (`list` its URL): the Viewed ticks are kept per card, list and file.
function FileList(props: {
  session: Session;
  label: string;
  list: string;
  root: string | null;
  data: Pick<Changes, 'files' | 'truncated' | 'patch' | 'skipped'>;
}): JSX.Element {
  // The patch's sections, by path, once the diff view's code is here.
  const sections = createMemo(() => {
    const m = diffs();
    const patch = props.data.patch;
    return m && patch ? m.sectionsOf(patch) : new Map<string, Section>();
  });
  // The files the patch has no lines for, by path, with the reason.
  const skippedBy = createMemo(() => new Map(props.data.skipped.map((s) => [s.path, s.reason])));
  // Each file's diff print, by path; null until the sections can be read (a patch with
  // the diff view's code still loading), when a tick can be neither set nor checked.
  const prints = createMemo(() => {
    if (props.data.patch && !diffs()) return null;
    const by = sections();
    const skipped = skippedBy();
    return new Map(props.data.files.map((f) => [f.path, diffPrint(f, by.get(f.path), skipped.get(f.path))]));
  });
  const card = props.session.id;
  const printOf = (path: string) => prints()?.get(path) ?? null;
  const viewedOf = (path: string) => isViewed(tickOf(card, props.list, path), printOf(path));
  const viewedN = () => props.data.files.filter((f) => viewedOf(f.path)).length;
  // A chevron's choice (or Expand / Collapse all's), by list and path, while the page
  // lives; with none a file is closed, viewed or not (`fileOpen`). A tick, an untick or a
  // stale tick clears the choice, so each leaves the file closed.
  const [chosen, setChosen] = syncSignal<ReadonlyMap<string, boolean>>(new Map());
  const choiceKey = (path: string) => `${props.list}\n${path}`;
  const choose = (path: string, open: boolean | null, list = props.list) => {
    const key = `${list}\n${path}`;
    const next = new Map(chosen());
    if (open === null) next.delete(key);
    else next.set(key, open);
    setChosen(next);
  };
  const openOf = (path: string) => fileOpen(chosen().get(choiceKey(path)));
  // Every file open: the bar's button collapses them all; otherwise it expands them all.
  const everyOpen = () => allOpen(props.data.files.map((f) => openOf(f.path)));
  const setAll = (open: boolean) => {
    const next = new Map(chosen());
    for (const f of props.data.files) next.set(choiceKey(f.path), open);
    setChosen(next);
  };
  // A tick whose print no longer matches its file's (the diff changed) is cleared, and the
  // file stays closed until it is opened.
  createEffect(
    () => {
      const p = prints();
      const list = props.list;
      if (!p) return { list, stale: [] };
      const stale = props.data.files.flatMap((f) => {
        const tick = tickOf(card, list, f.path);
        return tick !== null && tick !== p.get(f.path) ? [f.path] : [];
      });
      return { list, stale };
    },
    ({ list, stale }) => {
      for (const path of stale) {
        setTick(card, list, path, null);
        choose(path, null, list);
      }
    },
  );
  // The list's width, so a narrow panel draws Stacked whatever was chosen.
  const [width, setWidth] = syncSignal(0);
  const sized = new ResizeObserver((entries) => {
    for (const e of entries) setWidth(e.contentRect.width);
  });
  onCleanup(() => sized.disconnect());
  const diffStyle = createMemo(() => diffStyleFor(layout(), width()));
  const fits = () => diffStyleFor('split', width()) === 'split';
  createEffect(
    () => !!props.data.patch,
    (has) => {
      if (has) loadDiffs();
    },
  );
  return (
    <div ref={(el: HTMLDivElement) => sized.observe(el)} class="flex flex-col gap-2">
      <Show when={props.data.files.length} fallback={<p class={`${LABEL} m-0`}>No changes yet</p>}>
        <div class="flex flex-wrap items-center gap-2">
          <SegmentedControl
            aria-label="Diff layout"
            class="text-xs"
            title={fits() ? undefined : SPLIT_NARROW_HINT}
            value={diffStyle()}
            onValueChange={(value: string | null) => {
              if (value === 'split' || value === 'unified') saveSetting('diffLayout', value);
            }}
          >
            <SegmentedControlItem
              value="split"
              class="gap-1 px-2 py-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0"
              disabled={!fits()}
            >
              {icons.splitView()}
              Split
            </SegmentedControlItem>
            <SegmentedControlItem value="unified" class="gap-1 px-2 py-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0">
              {icons.stackedView()}
              Stacked
            </SegmentedControlItem>
          </SegmentedControl>
          <Show when={layout() === 'split' && !fits()}>
            <span class={`${LABEL} diff-layout-hint`}>{SPLIT_NARROW_HINT}</span>
          </Show>
          <Button
            variant="ghost"
            size="icon-xs"
            class="ml-auto text-muted-foreground"
            aria-label={toggleAllLabel(everyOpen())}
            title={toggleAllLabel(everyOpen())}
            onClick={() => setAll(!everyOpen())}
          >
            {everyOpen() ? icons.shrink() : icons.expand()}
          </Button>
          <span class={`${LABEL} viewed-count`}>{viewedCount(viewedN(), props.data.files.length)}</span>
        </div>
        <ul aria-label={props.label} class="m-0 flex list-none flex-col gap-1 p-0">
          <For each={props.data.files}>
            {(file) => {
              // The row's print, tick and open state in one memo: a list of hundreds then
              // reads each shared signal once per row.
              const row = createMemo(() => {
                const print = printOf(file.path);
                const viewed = isViewed(tickOf(card, props.list, file.path), print);
                return { print, viewed, open: openOf(file.path) };
              });
              return (
                <ChangeRow
                  session={props.session}
                  root={props.root}
                  file={file}
                  section={sections().get(file.path)}
                  skipped={skippedBy().get(file.path)}
                  diffStyle={diffStyle()}
                  open={row().open}
                  onToggle={() => choose(file.path, !row().open)}
                  viewed={row().viewed}
                  onViewed={
                    row().print === null
                      ? null
                      : (on: boolean) => {
                          setTick(card, props.list, file.path, on ? row().print : null);
                          choose(file.path, null);
                        }
                  }
                />
              );
            }}
          </For>
        </ul>
      </Show>
      <Show when={unlisted(props.data.truncated)}>{(text) => <p class={`${LABEL} m-0`}>{text()}</p>}</Show>
    </div>
  );
}

function ChangedFiles(props: { session: Session }): JSX.Element {
  const mine = () => {
    const v = view();
    return v && v.id === props.session.id ? v : null;
  };
  return (
    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between gap-2">
        <span class={LABEL}>
          Changed files
          <Show when={mine()?.data}>{(data) => <>{` since ${data().base}`}</>}</Show>
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="Refresh"
          title="Refresh"
          disabled={mine()?.loading ?? true}
          onClick={() => void load(props.session.id)}
        >
          {icons.refresh()}
        </Button>
      </div>
      <Show when={mine()?.error}>
        {(err) => (
          <p role="alert" class="change-error m-0 wrap-anywhere text-destructive text-xs">
            {err()}
          </p>
        )}
      </Show>
      <Show when={mine()?.data}>
        {(data) => (
          <FileList session={props.session} label="Changed files" list={BRANCH_LIST} root={data().root} data={data()} />
        )}
      </Show>
      <Show when={mine()?.loading && !mine()?.data}>
        <p class={`${LABEL} m-0`}>Loading</p>
      </Show>
    </div>
  );
}

// The PR changes of cards with no branch (#388), by card and URL: what each last
// fetched (loading, the changes, or the daemon's reason). Kept while the page lives,
// so a trip to another card and back finds them as they were while they load again.
type Preview = { loading: boolean; data: PrChanges | null; error: string | null };
const previewKey = (id: string, url: string) => `${id} ${url}`;
const [previews, setPreviews] = syncSignal<ReadonlyMap<string, Preview>>(new Map());
const previewTickets = new Map<string, number>();

function setPreview(key: string, p: Preview): void {
  setPreviews(new Map(previews()).set(key, p));
}

// Asks the daemon for the PR's changes (`gh pr diff`); an older ask's answer is dropped.
async function loadPreview(id: string, url: string): Promise<void> {
  const key = previewKey(id, url);
  const mine = (previewTickets.get(key) ?? 0) + 1;
  previewTickets.set(key, mine);
  setPreview(key, { loading: true, data: previews().get(key)?.data ?? null, error: null });
  try {
    const data = await api<PrChanges>('GET', prChangesPath(id, url));
    if (previewTickets.get(key) === mine) setPreview(key, { loading: false, data, error: null });
  } catch (err) {
    if (previewTickets.get(key) !== mine) return;
    const error = err instanceof ApiError ? err.message : "Couldn't get the pull request's changes";
    setPreview(key, { loading: false, data: null, error });
  }
}

// The PR a card with several has open (its URL), by card, while the page lives; none
// is the list. `focusNext` names what takes focus as the view changes ('back', or a
// PR's URL for its item), set only by Back and a pick, so a switch of card or a reload
// never takes the keyboard from the agent.
const [picked, setPicked] = syncSignal<ReadonlyMap<string, string>>(new Map());
let focusNext: string | null = null;
function pick(id: string, url: string | null, focus: string): void {
  const next = new Map(picked());
  if (url) next.set(id, url);
  else next.delete(id);
  focusNext = focus;
  setPicked(next);
}
// A ref that focuses its element when `focusNext` names it, once.
const focusWhen = (name: string) => (el: HTMLElement) => {
  if (focusNext !== name) return;
  focusNext = null;
  queueMicrotask(() => el.focus());
};

// A PR's changed files and their diffs, as a worktree card's own are shown, but a row
// opens nothing (the repo may not be on this disk); gh's reason in their place, and a
// note when the diff was over 2 MB.
function PrPreview(props: { session: Session; pr: CardPr }): JSX.Element {
  const mine = () => previews().get(previewKey(props.session.id, props.pr.url));
  return (
    <div class="pr-preview flex flex-col gap-2">
      <Show when={mine()?.error}>
        {(err) => (
          <p role="alert" class="change-error m-0 wrap-anywhere text-destructive text-xs">
            {err()}
          </p>
        )}
      </Show>
      <Show when={mine()?.data}>
        {(data) => (
          <>
            <FileList
              session={props.session}
              label={prFilesLabel(props.pr)}
              list={props.pr.url}
              root={null}
              data={data()}
            />
            <Show when={partialNote(data().partial)}>{(text) => <p class={`${LABEL} m-0`}>{text()}</p>}</Show>
          </>
        )}
      </Show>
      <Show when={mine()?.loading && !mine()?.data}>
        <p class={`${LABEL} m-0`}>Loading</p>
      </Show>
    </div>
  );
}

// A PR's state badge and number: a row's line 1.
function PrState(props: { pr: CardPr }): JSX.Element {
  return (
    <>
      <Show when={prBadge(props.pr.state)}>
        {(badge) => (
          <span class={PR_BADGE} data-state={badge().state}>
            {badge().label}
          </span>
        )}
      </Show>
      <span class="pr-number font-mono">#{props.pr.number}</span>
    </>
  );
}

// A PR's title, none when empty: a row's line 2, wrapping onto as many lines as it needs.
function PrTitle(props: { pr: CardPr; class?: string }): JSX.Element {
  return (
    <Show when={props.pr.title}>
      {(title) => <span class={cn('pr-title min-w-0 break-words', props.class)}>{title()}</span>}
    </Show>
  );
}

// A PR's state, number and title on one line: a description's header.
function PrSummary(props: { pr: CardPr }): JSX.Element {
  return (
    <>
      <PrState pr={props.pr} />
      <PrTitle pr={props.pr} />
    </>
  );
}

// A primary Merge button for an open PR (it asks first: "Confirm ?"), a link showing GitHub's mark (an outline icon button, named by `openLabel`) that opens the PR in a new tab, and its trash button ("Detach pull request #<number>"),
// which takes it off the card only.
function PrActions(props: { session: Session; pr: CardPr }): JSX.Element {
  return (
    <>
      <Show when={canMerge(props.pr)}>
        {(_) => {
          const step = () => mergeStep(mergeArmed(props.session.id, props.pr.url), props.pr);
          return (
            <Button
              size="xs"
              class="pr-merge"
              aria-label={step().label}
              title={step().label}
              disabled={mergingPr(props.session.id, props.pr.url)}
              onClick={() => clickMerge(props.session, props.pr.url, props.pr.number)}
              onBlur={() => disarmMerge(props.session.id, props.pr.url)}
            >
              {step().text}
            </Button>
          );
        }}
      </Show>
      <a
        class={cn(buttonVariants({ variant: 'outline', size: 'icon-xs' }), 'pr-link')}
        aria-label={openLabel(props.pr)}
        title={openLabel(props.pr)}
        href={props.pr.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {icons.github()}
      </a>
      <Button
        variant="outline"
        size="icon-xs"
        class="pr-detach"
        aria-label={detachLabel(props.pr)}
        title={detachLabel(props.pr)}
        disabled={detaching(props.session.id, props.pr.url)}
        onClick={() => void detachPr(props.session, props.pr.url)}
      >
        {icons.trash()}
      </Button>
    </>
  );
}

// The two lines of a PR row (#411), on a grid: line 1 the state and number; line 2
// the title, then the link and the trash on the right of its first line (the title is
// padded to their height).
const LINES = 'grid items-start gap-x-2 gap-y-1';
const LINE_1 = 'row-start-1 flex flex-wrap items-center gap-2';
const TITLE = 'row-start-2 py-0.5';
const ACTIONS = 'pr-actions row-start-2 flex items-center gap-2';

// One PR the card holds, in two lines. With `onPick` (a card with no branch and several
// PRs) a button under both lines (the state, number, title and a chevron) opens its
// changes. The link and the trash sit beside the title but outside that button, so
// neither opens them: the button spans the row's grid as a subgrid, and they lie over it.
function PrRow(props: { session: Session; pr: CardPr; onPick?: () => void }): JSX.Element {
  return (
    <Show
      when={props.onPick}
      fallback={
        <li class={cn('pr-row grid-cols-[minmax(0,1fr)_auto]', LINES)}>
          <span class={cn('col-start-1', LINE_1)}>
            <PrState pr={props.pr} />
          </span>
          <PrTitle pr={props.pr} class={cn('col-start-1', TITLE)} />
          <div class={cn('col-start-2', ACTIONS)}>
            <PrActions session={props.session} pr={props.pr} />
          </div>
        </li>
      }
    >
      {(onPick) => (
        <li class={cn('pr-row grid-cols-[minmax(0,1fr)_auto_auto]', LINES)}>
          <Button
            ref={(el: HTMLElement) => focusWhen(props.pr.url)(el)}
            variant="ghost"
            size="sm"
            class={cn(
              'pr-pick col-span-full col-start-1 row-span-2 row-start-1 grid h-auto grid-cols-subgrid grid-rows-subgrid whitespace-normal px-1.5 py-1 text-left font-normal',
              LINES,
            )}
            onClick={() => onPick()()}
          >
            <span class={cn('col-start-1', LINE_1)}>
              <PrState pr={props.pr} />
            </span>
            <PrTitle pr={props.pr} class={cn('col-start-1', TITLE)} />
            <span class="pr-chevron col-start-3 row-start-2 flex h-6 items-center text-muted-foreground">
              {icons.chevronRight()}
            </span>
          </Button>
          <div class={cn('relative col-start-2', ACTIONS)}>
            <PrActions session={props.session} pr={props.pr} />
          </div>
        </li>
      )}
    </Show>
  );
}

// Rows are kept by URL, so a refreshed PR (the poll, another attach) updates its row
// in place rather than making a new one, and focus on an item stays where it is.
const byUrl = (pr: CardPr) => pr.url;

// A card with no branch (#388): no PR, a hint; one, its row and its changes under it;
// several, a list to pick one from, then that PR's changes under a head naming it,
// with Back to the list.
function PlainPrs(props: { session: Session }): JSX.Element {
  const id = props.session.id;
  const prs = () => props.session.card().prs;
  const view = createMemo(() => plainPrView(prs(), picked().get(id) ?? null));
  const prOf = (url: string) => prs().find((p) => p.url === url);
  return (
    <Switch>
      <Match when={view().kind === 'none'}>
        <p class={`${LABEL} pr-empty m-0`}>{NO_PRS_HINT}</p>
      </Match>
      <Match when={view().kind === 'list'}>
        <ul aria-label="Pull requests" class="m-0 flex list-none flex-col gap-1 p-0">
          <For each={prs()} keyed={byUrl}>
            {(pr) => <PrRow session={props.session} pr={pr()} onPick={() => pick(id, pr().url, 'back')} />}
          </For>
        </ul>
      </Match>
      <Match when={view().kind === 'one' && prOf((view() as { url: string }).url)}>
        {(pr) => (
          <>
            <ul aria-label="Pull requests" class="m-0 flex list-none flex-col gap-2 p-0">
              <PrRow session={props.session} pr={pr()} />
            </ul>
            <PrViews session={props.session} pr={pr()} />
          </>
        )}
      </Match>
      <Match when={view().kind === 'diff' && prOf((view() as { url: string }).url)}>
        {(pr) => (
          <>
            <div class="pr-head flex items-start gap-2">
              <Button
                ref={focusWhen('back')}
                variant="outline"
                size="icon-xs"
                aria-label={BACK_LABEL}
                title={BACK_LABEL}
                onClick={() => pick(id, null, pr().url)}
              >
                {icons.chevronLeft()}
              </Button>
              <span class="flex h-6 shrink-0 items-center gap-2">
                <PrState pr={pr()} />
              </span>
              <PrTitle pr={pr()} class="flex-1 py-0.5" />
              <div class="pr-actions ml-auto flex shrink-0 items-center gap-2">
                <PrActions session={props.session} pr={pr()} />
              </div>
            </div>
            <PrViews session={props.session} pr={pr()} />
          </>
        )}
      </Match>
    </Switch>
  );
}

// A plain card's PR view under its head (#403): Description | Files changed, its
// body or its changes.
function PrViews(props: { session: Session; pr: CardPr }): JSX.Element {
  return (
    <PrTabs
      session={props.session}
      files={() => <PrPreview session={props.session} pr={props.pr} />}
      description={() => <PrDescription session={props.session} pr={props.pr} on={shown()} />}
    />
  );
}

// A worktree card's tab (#403): Description | Files changed above it; Files changed is
// the tab as it was (`CardContent`), Description each PR's body under its summary.
function PrCard(props: { session: Session }): JSX.Element {
  return (
    <Show when={props.session.card().branch} fallback={<CardContent session={props.session} />}>
      <PrTabs
        session={props.session}
        class="gap-0 pt-3"
        listClass="mx-4"
        files={() => <CardContent session={props.session} />}
        description={() => (
          <div class="p-4">
            <CardDescriptions
              session={props.session}
              prs={props.session.card().prs}
              on={shown()}
              header={(pr) => <PrSummary pr={pr} />}
            />
          </div>
        )}
      />
    </Show>
  );
}

function CardContent(props: { session: Session }): JSX.Element {
  const card = () => props.session.card();
  return (
    <div class="flex flex-col gap-4 p-4 text-[.8125rem]">
      <div class="flex flex-col gap-2">
        <Show when={card().branch} fallback={<PlainPrs session={props.session} />}>
          <Show when={card().prs.length}>
            <ul aria-label="Pull requests" class="m-0 flex list-none flex-col gap-2 p-0">
              <For each={card().prs} keyed={byUrl}>
                {(pr) => <PrRow session={props.session} pr={pr()} />}
              </For>
            </ul>
          </Show>
        </Show>
        <For each={card().prs} keyed={byUrl}>
          {(pr) => (
            <Show when={mergeError(props.session.id, pr().url)}>
              {(err) => (
                <p role="alert" class="pr-merge-error m-0 wrap-anywhere text-destructive text-xs">
                  {err()}
                </p>
              )}
            </Show>
          )}
        </For>
        <Show when={detachError(props.session.id)}>
          {(err) => (
            <p role="alert" class="pr-detach-error m-0 wrap-anywhere text-destructive text-xs">
              {err()}
            </p>
          )}
        </Show>
      </div>
      <Show when={card().branch}>
        {(branch) => (
          <div class="flex flex-col gap-1">
            <span class={LABEL}>Branch</span>
            <code class="pr-branch break-all font-mono">{branch()}</code>
          </div>
        )}
      </Show>
      <Show when={canCreatePr(card())}>
        <div class="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={creatingPr(props.session.id)}
            onClick={() => createPr(props.session, false)}
          >
            {icons.arrowUpRight()}
            Create PR
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={creatingPr(props.session.id)}
            onClick={() => createPr(props.session, true)}
          >
            {icons.arrowUpRight()}
            Create draft PR
          </Button>
        </div>
      </Show>
      <Show when={card().prError}>
        {(err) => <p class="pr-error m-0 wrap-anywhere text-destructive text-xs">{err()}</p>}
      </Show>
      <Show when={card().branch} fallback={<p class={`${LABEL} m-0`}>No worktree</p>}>
        <ChangedFiles session={props.session} />
      </Show>
    </div>
  );
}

export function PrBody(): JSX.Element {
  // The list is asked for as the tab is selected (and again for another card, or a
  // branch that comes back), never while it is out of sight, and not again when only
  // the card's note, status or PR changes: the memo passes on a changed card id alone.
  const listed = createMemo(() => {
    const s = active();
    return shown() && s?.card().branch ? s.id : null;
  });
  createEffect(listed, (id) => {
    if (id) void load(id);
    else {
      ticket++;
      setView(null);
    }
  });
  // On a card with no branch, the changes of the PR it shows (its one, or the one
  // picked from several) are asked for as the tab is selected or another PR is picked,
  // and not again while the same one stays on screen, nor while its Description is.
  const previewed = createMemo(() => {
    const s = active();
    if (!shown() || !s || !previewsPrs(s.card().branch) || prTab(s.id) !== 'files') return null;
    const v = plainPrView(s.card().prs, picked().get(s.id) ?? null);
    return v.kind === 'one' || v.kind === 'diff' ? previewKey(s.id, v.url) : null;
  });
  createEffect(previewed, (key) => {
    if (!key) return;
    const at = key.indexOf(' ');
    void loadPreview(key.slice(0, at), key.slice(at + 1));
  });
  return (
    <section id="pr" aria-label="Pull requests" hidden={!shown()} class="absolute inset-0 overflow-auto bg-background">
      <Show when={active()} keyed>
        {(s) => <PrCard session={s} />}
      </Show>
    </section>
  );
}
