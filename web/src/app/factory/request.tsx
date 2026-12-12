// New request (F12), in the kit's Dialog: a repo a factory polls, a title and a
// description. Create asks the daemon to file the issue with the request label;
// the loop does the rest. Loaded on first use (view.tsx's `later`), out of the
// first page load. The text goes to GitHub only, as a child string or a field's value.
import type { JSX } from '@solidjs/web';
import { createMemo, For } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../kit/dialog.tsx';
import { Input } from '../kit/input.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger } from '../kit/select.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { Textarea } from '../kit/textarea.tsx';
import { requestProblem } from './model.ts';
import { requestOpen, requestPick, sendRequest, setRequestOpen, setRequestPick, snapshots } from './state.ts';

const [title, setTitle] = syncSignal('');
const [body, setBody] = syncSignal('');
const [sending, setSending] = syncSignal(false);
/** The daemon's or `gh`'s refusal, shown until the next try; the fields keep their text. */
const [failure, setFailure] = syncSignal<string | null>(null);

const LABEL = 'flex flex-col gap-1.5 text-[.8125rem] font-medium';

export function RequestDialog(): JSX.Element {
  const repos = createMemo(() =>
    snapshots()
      .map((s) => s.repo)
      .sort((a, b) => a.localeCompare(b)),
  );
  const problem = createMemo(() => requestProblem(title(), body()));
  // A blank field is plain from the disabled button; only a limit gets words.
  const shownProblem = () => (title().trim() && body().trim() ? problem() : null);
  let titleEl: HTMLInputElement | undefined;

  const close = () => {
    setRequestOpen(false);
    setFailure(null);
  };
  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    const repo = requestPick();
    if (!repo || problem() || sending()) return;
    setSending(true);
    setFailure(null);
    const refused = await sendRequest(repo, title(), body());
    setSending(false);
    if (refused) {
      setFailure(refused);
      return;
    }
    setTitle('');
    setBody('');
    close();
  };

  return (
    <Dialog open={requestOpen()} onOpenChange={(next) => (next ? setRequestOpen(true) : close())}>
      <DialogContent id="factory-request" initialFocus={() => titleEl} class="sm:max-w-md">
        <DialogTitle>New request</DialogTitle>
        <DialogDescription class="text-[.8125rem] text-muted-foreground">
          Files a GitHub issue labelled for the factory. It starts on the next poll.
        </DialogDescription>
        <form id="factory-request-form" class="flex flex-col gap-3" onSubmit={submit}>
          <div class={LABEL}>
            <span id="factory-request-repo-label">Repo</span>
            <Select value={requestPick() ?? undefined} onValueChange={(v) => v && setRequestPick(v as string)}>
              <SelectTrigger
                id="factory-request-repo"
                aria-labelledby="factory-request-repo-label"
                class="w-full justify-between font-normal"
              >
                {requestPick() ?? 'No factory is running'}
              </SelectTrigger>
              <SelectContent aria-label="Repo" align="start">
                <For each={repos()}>
                  {(r) => (
                    <SelectItem value={r} label={r}>
                      {r}
                    </SelectItem>
                  )}
                </For>
              </SelectContent>
            </Select>
          </div>
          <div class={LABEL}>
            <label for="factory-request-title">Title</label>
            <Input
              ref={(el: HTMLInputElement) => {
                titleEl = el;
              }}
              id="factory-request-title"
              name="title"
              required
              autocomplete="off"
              value={title()}
              onValueChange={(v: string) => setTitle(v)}
            />
          </div>
          <div class={LABEL}>
            <label for="factory-request-body">Description</label>
            <Textarea
              id="factory-request-body"
              name="body"
              required
              rows={6}
              class="resize-y font-normal"
              value={body()}
              onInput={(e) => setBody(e.currentTarget.value)}
            />
          </div>
          <p class="factory-request-problem min-h-4 text-[.75rem] text-muted-foreground empty:hidden" role="status">
            {shownProblem() ?? ''}
          </p>
          <p
            class="factory-request-failure text-[.75rem] text-destructive empty:hidden"
            role="alert"
            hidden={!failure()}
          >
            {failure() ?? ''}
          </p>
          <div class="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button
              type="submit"
              id="factory-request-create"
              disabled={!requestPick() || problem() !== null || sending()}
            >
              {sending() ? 'Creating…' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
