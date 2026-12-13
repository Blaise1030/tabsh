// Add repo (autostart F1), in the kit's Dialog: the repos the signed-in `gh` account can push to,
// a filter, and the picked repo's labels. Add asks the daemon to save the repo, clone it and run
// its factory. Loaded on first use (view.tsx's `later`), out of the first page load. Repo names and
// `gh`'s words are shown as child strings only.
import type { JSX } from '@solidjs/web';
import { createMemo, For, Show } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../kit/dialog.tsx';
import { Input } from '../kit/input.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { addTarget, type GithubRepo, latestOnly, listFailure, listNote, pickRows } from './model.ts';
import { addedRepos, addOpen, addRepo, listGithubRepos, repoLabels, setAddOpen } from './state.ts';

/** The account's list: not asked yet, loading, the repos, or `gh`'s words. */
type Listing =
  | { kind: 'loading' }
  | { kind: 'repos'; repos: GithubRepo[]; cut: boolean }
  | { kind: 'error'; text: string; status: number | null };
const [listing, setListing] = syncSignal<Listing>({ kind: 'loading' });
const [filter, setFilter] = syncSignal('');
const [picked, setPicked] = syncSignal<string | null>(null);
/** The picked repo's labels: reading, what it lacks, or why they could not be read. */
type Labels = { kind: 'reading' } | { kind: 'read'; missing: string[] } | { kind: 'error'; text: string };
const [labels, setLabels] = syncSignal<Labels | null>(null);
const [sending, setSending] = syncSignal(false);
const [failure, setFailure] = syncSignal<string | null>(null);

/** Each open of the dialog: an earlier open's slower answer is dropped. */
const opening = latestOnly();
/** Opens the dialog and reads the account's repos afresh. */
export async function openAddRepo(): Promise<void> {
  const current = opening();
  setFilter('');
  setPicked(null);
  setLabels(null);
  setFailure(null);
  setListing({ kind: 'loading' });
  setAddOpen(true);
  const r = await listGithubRepos();
  if (!current()) return;
  setListing(
    r.ok
      ? { kind: 'repos', repos: r.value.repos, cut: r.value.cut }
      : { kind: 'error', text: r.error, status: r.status },
  );
}

async function pick(repo: string): Promise<void> {
  setPicked(repo);
  setFailure(null);
  await readLabels(repo);
}

/** Reads `repo`'s labels: on a pick, and again after a refused add, since a create may have made some. */
async function readLabels(repo: string): Promise<void> {
  setLabels({ kind: 'reading' });
  const r = await repoLabels(repo);
  // Another repo was picked meanwhile: its own answer is the one shown.
  if (picked() !== repo) return;
  setLabels(r.ok ? { kind: 'read', missing: r.value.missing } : { kind: 'error', text: r.error });
}

export function AddRepoDialog(): JSX.Element {
  const rows = createMemo(() => {
    const l = listing();
    if (l.kind !== 'repos') return [];
    return pickRows(
      l.repos,
      addedRepos().map((a) => a.repo),
      filter(),
    );
  });
  const target = createMemo(() => {
    const repo = picked();
    const l = labels();
    return repo && l?.kind === 'read' ? addTarget(repo, l.missing) : null;
  });
  /** The list's failure as the dialog says it (F1.2), or null. */
  const listFailed = createMemo(() => {
    const l = listing();
    return l.kind === 'error' ? listFailure(l.text, l.status) : null;
  });
  // While an add runs it may be writing labels to GitHub: the dialog stays until the daemon answers (F1.4).
  const close = () => {
    if (!sending()) setAddOpen(false);
  };
  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    const repo = picked();
    const t = target();
    if (!repo || !t || sending()) return;
    setSending(true);
    setFailure(null);
    const refused = await addRepo(repo, t.create);
    setSending(false);
    if (refused) {
      if (addOpen()) {
        setFailure(refused);
        void readLabels(repo);
      }
      return;
    }
    close();
  };

  return (
    <Dialog open={addOpen()} onOpenChange={(next) => (next ? setAddOpen(true) : close())}>
      <DialogContent id="factory-add-repo" class="sm:max-w-md">
        <DialogTitle>Add repo</DialogTitle>
        <DialogDescription class="text-[.8125rem] text-muted-foreground">
          tabsh clones the repo and keeps its factory running. Repos your GitHub account can push to:
        </DialogDescription>
        <form id="factory-add-repo-form" class="flex flex-col gap-3" onSubmit={submit}>
          <Input
            id="factory-add-repo-filter"
            aria-label="Filter"
            placeholder="Filter"
            autocomplete="off"
            value={filter()}
            onValueChange={(v: string) => setFilter(v)}
          />
          <Show when={listing().kind === 'loading'}>
            <p class="text-[.75rem] text-muted-foreground" role="status">
              Reading your repos…
            </p>
          </Show>
          <Show when={listFailed()}>
            {(f) => (
              <>
                <p class="factory-add-repo-error text-[.75rem] whitespace-pre-line text-destructive" role="alert">
                  {f().message}
                </p>
                <Show when={f().hint}>
                  <p class="factory-add-repo-signin text-[.75rem] text-muted-foreground">{f().hint}</p>
                </Show>
              </>
            )}
          </Show>
          <Show when={listing().kind === 'repos'}>
            <div
              id="factory-add-repo-list"
              role="listbox"
              aria-label="Repos"
              class="flex max-h-64 flex-col gap-0.5 overflow-y-auto rounded-md border p-1"
            >
              <For each={rows()} keyed={(r) => r.repo}>
                {(r) => (
                  <button
                    type="button"
                    role="option"
                    aria-selected={picked() === r().repo ? 'true' : 'false'}
                    disabled={r().added}
                    data-repo={r().repo}
                    class={cn(
                      'flex w-full items-center gap-2 rounded-sm px-2 py-1 text-left text-[.8125rem] hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] disabled:cursor-default disabled:opacity-60 aria-selected:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)]',
                    )}
                    onClick={() => void pick(r().repo)}
                  >
                    <span class="min-w-0 flex-1 truncate font-mono">{r().repo}</span>
                    <Show when={r().private}>
                      <span class="text-[.6875rem] text-muted-foreground">private</span>
                    </Show>
                    <Show when={r().added}>
                      <span class="text-[.6875rem] text-muted-foreground">added</span>
                    </Show>
                  </button>
                )}
              </For>
            </div>
            <p class="text-[.75rem] text-muted-foreground empty:hidden">
              {listNote((listing() as Extract<Listing, { kind: 'repos' }>).cut) ?? ''}
            </p>
          </Show>
          <Show when={(target()?.missing.length ?? 0) > 0}>
            <ul id="factory-add-repo-missing" aria-label="Missing labels" class="flex flex-col gap-0.5 pl-1">
              <For each={target()?.missing ?? []}>{(name) => <li class="font-mono text-[.75rem]">{name}</li>}</For>
            </ul>
          </Show>
          <p
            id="factory-add-repo-labels"
            class="min-h-4 text-[.75rem] text-muted-foreground empty:hidden"
            role="status"
          >
            {labels()?.kind === 'reading'
              ? 'Reading its labels…'
              : labels()?.kind === 'error'
                ? (labels() as Extract<Labels, { kind: 'error' }>).text
                : (target()?.text ?? '')}
          </p>
          <p class="text-[.75rem] text-destructive empty:hidden" role="alert" hidden={!failure()}>
            {failure() ?? ''}
          </p>
          <div class="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close} disabled={sending()}>
              Cancel
            </Button>
            <Button type="submit" id="factory-add-repo-add" disabled={!target() || sending()}>
              {sending() ? 'Adding…' : (target()?.button ?? 'Add')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
