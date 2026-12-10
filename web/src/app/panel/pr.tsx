// The Pull requests tab's body, for any card: the PRs the card holds, one row each
// in added order (state, number, title, a link that opens it, a × that detaches it), and a field to
// attach another by its link (attach-pr.ts). Then a worktree card's branch; while
// the card holds no open or merged PR from its branch, Create PR / Create draft PR,
// which are the card menu's own action (board/create-pr.ts). Below, the files the
// branch changed since it left the default branch (the daemon's `/changes`), each
// a row that opens its File tab. A card with no branch instead previews each PR's
// own changes (the daemon's `/prs/changes`, from `gh pr diff`) under its row, on a
// "Show changes" toggle (#388). One element for every card: it shows the active
// card's. A card whose worktree merge cleanup has cleared keeps its PRs here, and
// has no files to list.

import { Dynamic, type JSX } from '@solidjs/web';
import { createEffect, createMemo, For, Show } from 'solid-js';
import { createPr, creatingPr } from '../board/create-pr.ts';
import { canCreatePr, PR_BADGE, prBadge } from '../board/worktree.ts';
import { ApiError, api } from '../daemon/client.ts';
import { openInPane } from '../files/open.tsx';
import { Button } from '../kit/button.tsx';
import { Input } from '../kit/input.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { active, type CardPr, type Session } from '../sessions/store.ts';
import { icons } from '../ui/icons.tsx';
import { attachError, attaching, attachPr, detaching, detachPr } from './attach-pr.ts';
import type { Section } from './diffs.tsx';
import {
  type ChangedFile,
  type Changes,
  changeFile,
  changeNote,
  detachLabel,
  type PrChanges,
  partialNote,
  prChangesPath,
  previewLabel,
  previewsPrs,
  prFilesLabel,
  type SkipReason,
  skippedNote,
  statusLabel,
  unlisted,
} from './model.ts';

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
const STATUS =
  'inline-block w-4 shrink-0 text-center font-mono text-xs font-semibold data-[status=A]:text-[#166534] data-[status=D]:text-[#9f1239] data-[status=M]:text-[#92400e] data-[status=R]:text-[#5b21b6]';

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

// One changed file: its status, path (and a rename's old one), the reason it has no lines,
// and its diff. With a `root` (a worktree card's own changes) it opens the file in a File
// tab, but for a deleted file; with none (a PR's, whose repo may not be on this disk) it
// opens nothing.
function ChangeRow(props: {
  session: Session;
  root: string | null;
  file: ChangedFile;
  section: Section | undefined;
  skipped: SkipReason | undefined;
}): JSX.Element {
  const path = () => (props.root === null ? null : changeFile(props.root, props.file));
  const struck = () => props.file.status === 'D';
  const body = (
    <>
      <span role="img" aria-label={statusLabel(props.file.status)} class={STATUS} data-status={props.file.status}>
        {props.file.status}
      </span>
      <span class="min-w-0 break-all text-left">{props.file.path}</span>
      <Show when={changeNote(props.file)}>{(note) => <span class={`${LABEL} shrink-0`}>{note()}</span>}</Show>
    </>
  );
  return (
    <li data-status={props.file.status} class="change-row flex flex-col">
      <Show
        when={path()}
        fallback={
          <div class={`flex items-baseline gap-2 px-2 py-1 text-muted-foreground${struck() ? ' line-through' : ''}`}>
            {body}
          </div>
        }
      >
        {(abs) => (
          <Button
            variant="ghost"
            size="sm"
            class="h-auto w-full justify-start gap-2 whitespace-normal px-2 py-1 font-normal"
            onClick={() => openInPane(props.session, { text: abs() })}
          >
            {body}
          </Button>
        )}
      </Show>
      <Show when={props.skipped}>
        {(reason) => <p class="change-skipped m-0 px-2 pb-1 text-muted-foreground text-xs">{skippedNote(reason())}</p>}
      </Show>
      <Show when={props.section}>
        {(section) => <Show when={diffs()}>{(m) => <Dynamic component={m().DiffBody} section={section()} />}</Show>}
      </Show>
    </li>
  );
}

// A list of changed files, each with its diff from `patch` and the reason it has none,
// then how many more the daemon did not list. Shared by a worktree card's own changes
// and a PR's preview.
function FileList(props: {
  session: Session;
  label: string;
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
  createEffect(
    () => !!props.data.patch,
    (has) => {
      if (has) loadDiffs();
    },
  );
  return (
    <>
      <Show when={props.data.files.length} fallback={<p class={`${LABEL} m-0`}>No changes yet</p>}>
        <ul aria-label={props.label} class="m-0 flex list-none flex-col p-0">
          <For each={props.data.files}>
            {(file) => (
              <ChangeRow
                session={props.session}
                root={props.root}
                file={file}
                section={sections().get(file.path)}
                skipped={skippedBy().get(file.path)}
              />
            )}
          </For>
        </ul>
      </Show>
      <Show when={unlisted(props.data.truncated)}>{(text) => <p class={`${LABEL} m-0`}>{text()}</p>}</Show>
    </>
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
        {(data) => <FileList session={props.session} label="Changed files" root={data().root} data={data()} />}
      </Show>
      <Show when={mine()?.loading && !mine()?.data}>
        <p class={`${LABEL} m-0`}>Loading</p>
      </Show>
    </div>
  );
}

// The PR previews of cards with no branch (#388), by card and URL: which are open, and
// what each last fetched (loading, the changes, or the daemon's reason). Kept while the
// page lives, so a trip to another card and back finds them as they were.
type Preview = { loading: boolean; data: PrChanges | null; error: string | null };
const previewKey = (id: string, url: string) => `${id} ${url}`;
const [openPreviews, setOpenPreviews] = syncSignal<ReadonlySet<string>>(new Set());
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

// The toggle: opening asks for the changes again, closing hides them.
function togglePreview(id: string, url: string): void {
  const key = previewKey(id, url);
  const next = new Set(openPreviews());
  if (next.delete(key)) {
    setOpenPreviews(next);
    return;
  }
  next.add(key);
  setOpenPreviews(next);
  void loadPreview(id, url);
}

// An open PR preview: its changed files and their diffs, as a worktree card's own are
// shown, but a row opens nothing (the repo may not be on this disk).
function PrPreview(props: { session: Session; pr: CardPr; id: string }): JSX.Element {
  const mine = () => previews().get(previewKey(props.session.id, props.pr.url));
  return (
    <div id={props.id} class="pr-preview flex basis-full flex-col gap-2 pt-1">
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
            <FileList session={props.session} label={prFilesLabel(props.pr)} root={null} data={data()} />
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

// One PR the card holds: its state, number, title (none when empty), a link to it,
// and its × ("Detach pull request #<number>"), which takes it off the card only. On a
// card with no branch, a "Show changes" toggle opens the PR's changes under the row.
let previewIds = 0;
function PrRow(props: { session: Session; pr: CardPr }): JSX.Element {
  const previewId = `pr-preview-${++previewIds}`;
  const canPreview = () => previewsPrs(props.session.card().branch);
  const open = () => canPreview() && openPreviews().has(previewKey(props.session.id, props.pr.url));
  return (
    <li class="pr-row flex flex-wrap items-center gap-2">
      <Show when={prBadge(props.pr.state)}>
        {(badge) => (
          <span class={PR_BADGE} data-state={badge().state}>
            {badge().label}
          </span>
        )}
      </Show>
      <span class="pr-number font-mono">#{props.pr.number}</span>
      <Show when={props.pr.title}>{(title) => <span class="pr-title min-w-0 break-words">{title()}</span>}</Show>
      <a
        class="pr-link inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline [&>svg]:size-3.5"
        href={props.pr.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        Open pull request
        {icons.arrowUpRight()}
      </a>
      <Show when={canPreview()}>
        <Button
          variant="ghost"
          size="sm"
          class="pr-preview-toggle h-6 px-1.5"
          aria-expanded={open() ? 'true' : 'false'}
          aria-controls={open() ? previewId : undefined}
          onClick={() => togglePreview(props.session.id, props.pr.url)}
        >
          {open() ? icons.chevronDown() : icons.chevronRight()}
          {previewLabel(open())}
        </Button>
      </Show>
      <Button
        variant="ghost"
        size="icon-xs"
        class="pr-detach ml-auto"
        aria-label={detachLabel(props.pr)}
        title={detachLabel(props.pr)}
        disabled={detaching(props.session.id, props.pr.url)}
        onClick={() => void detachPr(props.session, props.pr.url)}
      >
        {icons.close()}
      </Button>
      <Show when={open()}>
        <PrPreview session={props.session} pr={props.pr} id={previewId} />
      </Show>
    </li>
  );
}

// The field that attaches a PR by its link. Attach (or Enter) asks the daemon; on
// success the field clears, else the daemon's reason shows under it and the text stays.
function AttachPr(props: { session: Session }): JSX.Element {
  let input!: HTMLInputElement;
  const busy = () => attaching(props.session.id);
  const error = () => attachError(props.session.id);
  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    const url = input.value.trim();
    if (busy() || !url) return;
    if (await attachPr(props.session, url)) input.value = '';
  };
  return (
    <form class="flex flex-col gap-1" onSubmit={(e) => void submit(e)}>
      <div class="flex gap-2">
        <Input
          ref={input}
          class="flex-1"
          inputmode="url"
          placeholder="https://github.com/owner/repo/pull/1"
          autocomplete="off"
          spellcheck="false"
          aria-label="Pull request link"
          aria-invalid={error() ? 'true' : undefined}
        />
        <Button type="submit" variant="outline" size="sm" class="h-8" disabled={busy()}>
          Attach
        </Button>
      </div>
      <Show when={error()}>
        {(err) => (
          <p role="alert" class="pr-attach-error m-0 wrap-anywhere text-destructive text-xs">
            {err()}
          </p>
        )}
      </Show>
    </form>
  );
}

function PrCard(props: { session: Session }): JSX.Element {
  const card = () => props.session.card();
  return (
    <div class="flex flex-col gap-4 p-4 text-[.8125rem]">
      <div class="flex flex-col gap-2">
        <Show when={card().prs.length}>
          <ul aria-label="Pull requests" class="m-0 flex list-none flex-col gap-2 p-0">
            <For each={card().prs}>{(pr) => <PrRow session={props.session} pr={pr} />}</For>
          </ul>
        </Show>
        <AttachPr session={props.session} />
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
  return (
    <section id="pr" aria-label="Pull requests" hidden={!shown()} class="absolute inset-0 overflow-auto bg-background">
      <Show when={active()} keyed>
        {(s) => <PrCard session={s} />}
      </Show>
    </section>
  );
}
