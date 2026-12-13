// New request (F12), in the kit's Dialog: a repo a factory polls, a title and a
// description. Create asks the daemon to file the issue with the request label;
// the loop does the rest. Loaded on first use (view.tsx's `later`), out of the
// first page load. The text goes to GitHub only, as a child string or a field's value.
// Images picked with Attach images wait under the description, each with its thumbnail
// and a Remove action; Create sends them with the text (images F1.1, F1.4, F1.6). Images
// pasted or dropped anywhere on the dialog join them; other files are left out
// with a hint, and a passed image limit disables Create (F1.2, F1.3, F1.5).
import type { JSX } from '@solidjs/web';
import { createMemo, For, Show } from 'solid-js';
import { AttachButton, Attachments, type PendingImage, revokeImages } from '../chat/attach.tsx';
import { Button } from '../kit/button.tsx';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../kit/dialog.tsx';
import { Input } from '../kit/input.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger } from '../kit/select.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { Textarea } from '../kit/textarea.tsx';
import { imageProblem, pollState, REQUEST_IMAGE_TYPES, requestHint, requestImages, requestProblem } from './model.ts';
import { envelope, requestOpen, requestPick, sendRequest, setRequestOpen, setRequestPick, snapshots } from './state.ts';

const [title, setTitle] = syncSignal('');
const [body, setBody] = syncSignal('');
/** The images to send, in the order added; each thumbnail's URL is revoked once it goes. */
const [images, setImages] = syncSignal<PendingImage[]>([]);
/** The last paste or drop left out a file that is not one of the four image types (F1.3). */
const [leftOut, setLeftOut] = syncSignal(false);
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
  /** Repos whose factory has stopped polling: a request there waits until it runs again. */
  const stale = createMemo(
    () =>
      new Set(
        snapshots()
          .filter((s) => pollState(s, envelope()?.now ?? 0).kind === 'stale')
          .map((s) => s.repo),
      ),
  );
  const problem = createMemo(() => requestProblem(title(), body()));
  // A blank field is plain from the disabled button; a limit gets words even while the other is blank.
  const imagesProblem = createMemo(() => imageProblem(images().map((x) => x.file)));
  const hints = () =>
    [
      leftOut() ? 'Only PNG, JPEG, GIF and WebP images can be attached.' : null,
      imagesProblem(),
      requestHint(title(), body()),
    ].filter((h) => h !== null);
  const label = (r: string) => (stale().has(r) ? `${r} (not polling)` : r);
  let titleEl: HTMLInputElement | undefined;

  const addImages = (files: FileList | File[]) => {
    const { kept, left } = requestImages([...files]);
    setLeftOut(left.length > 0);
    setImages([...images(), ...kept.map((file) => ({ file, url: URL.createObjectURL(file) }))]);
  };
  const removeImage = (image: PendingImage) => {
    revokeImages([image]);
    setImages(images().filter((x) => x !== image));
  };
  // Cancel or a filed request: the next open starts with no images (the text stays until filed).
  const close = () => {
    setRequestOpen(false);
    setFailure(null);
    setLeftOut(false);
    revokeImages(images());
    setImages([]);
  };
  const submit = async (e: SubmitEvent) => {
    e.preventDefault();
    const repo = requestPick();
    if (!repo || problem() || imagesProblem() || sending()) return;
    setSending(true);
    setFailure(null);
    const refused = await sendRequest(
      repo,
      title(),
      body(),
      images().map((x) => x.file),
    );
    setSending(false);
    if (refused) {
      // Cancelled while it was sending: the refusal is not kept for a later, unrelated open.
      if (requestOpen()) setFailure(refused);
      return;
    }
    setTitle('');
    setBody('');
    close();
  };

  return (
    <Dialog open={requestOpen()} onOpenChange={(next) => (next ? setRequestOpen(true) : close())}>
      <DialogContent
        id="factory-request"
        initialFocus={() => titleEl}
        class="sm:max-w-md"
        // Files dropped anywhere on the dialog are its own, never the terminal's behind it (ui/drop.ts);
        // while sending, they are taken and dropped.
        onDragOver={(e: DragEvent) => {
          if (!e.dataTransfer?.types.includes('Files')) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }}
        onPaste={(e: ClipboardEvent) => {
          // Pasted files are attached, never typed. Text goes in as the browser types it, even with
          // the picture of itself Excel, Word or Docs put beside it on the clipboard.
          const files = e.clipboardData?.files;
          if (!files?.length || e.clipboardData?.types.includes('text/plain') || sending()) return;
          e.preventDefault();
          addImages(files);
        }}
        onDrop={(e: DragEvent) => {
          if (!e.dataTransfer?.types.includes('Files')) return;
          e.preventDefault();
          if (!sending()) addImages(e.dataTransfer.files);
        }}
      >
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
                {requestPick() ? label(requestPick() as string) : 'No factory is running'}
              </SelectTrigger>
              <SelectContent aria-label="Repo" align="start">
                <For each={repos()}>
                  {(r) => (
                    <SelectItem value={r} label={r}>
                      {label(r)}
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
            <div class="flex flex-wrap items-center gap-1.5">
              <Show when={images().length}>
                <Attachments images={images()} onRemove={removeImage} />
              </Show>
              <AttachButton accept={REQUEST_IMAGE_TYPES.join(',')} disabled={sending()} onAdd={addImages} />
            </div>
          </div>
          <p class="factory-request-problem min-h-4 text-[.75rem] text-muted-foreground empty:hidden" role="status">
            <For each={hints()}>{(h) => <span class="block">{h}</span>}</For>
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
              disabled={!requestPick() || problem() !== null || imagesProblem() !== null || sending()}
            >
              {sending() ? 'Creating…' : 'Create'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
