// Click-to-zoom for chat images: the kit's Dialog as a lightbox, the image
// over a dark page; Esc, the close button or a press beside it closes it.

import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
import { Button } from '../kit/button.tsx';
import { Dialog, DialogContent, DialogTitle } from '../kit/dialog.tsx';
import { syncSignal } from '../kit/sync-signal.ts';

/** A message's image: framed, at most a thumbnail's size. */
export const USER_IMAGE =
  'chat-user-image pointer-events-none block max-h-56 rounded-md border border-border bg-muted object-contain max-w-[min(100%,20rem)]';

export function ZoomableImage(props: { src: string; alt?: string; title?: string; class?: string }): JSX.Element {
  const [open, setOpen] = syncSignal(false);
  return (
    <>
      <Button
        variant="ghost"
        class="h-auto max-w-full cursor-zoom-in rounded-md p-0 leading-none hover:bg-transparent dark:hover:bg-transparent"
        aria-label="View image larger"
        title={props.title ?? 'View image'}
        onClick={() => setOpen(true)}
      >
        <img class={props.class ?? USER_IMAGE} src={props.src} alt={props.alt ?? ''} title={props.title} />
      </Button>
      <Dialog open={open()} onOpenChange={(next) => setOpen(next)}>
        <DialogContent class="grid size-fit max-w-[96vw] place-items-center bg-transparent p-0 ring-0 sm:max-w-[96vw]">
          <DialogTitle class="sr-only">{props.alt || props.title || 'Image'}</DialogTitle>
          <img
            class="max-h-[92vh] max-w-full rounded-md object-contain shadow-[0_8px_40px_rgb(0_0_0/.45)]"
            src={props.src}
            alt={props.alt ?? ''}
            title={props.title}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Markdown `<img>` → zoomable when it has a src. */
export function MarkdownImage(props: { src?: string; alt?: string; title?: string }): JSX.Element {
  return (
    <Show when={props.src} fallback={<img src={props.src} alt={props.alt ?? ''} title={props.title} />}>
      {(src) => (
        <ZoomableImage
          src={src()}
          alt={props.alt}
          title={props.title}
          class="chat-md-image pointer-events-none block max-h-56 rounded-md border border-border bg-muted object-contain max-w-[min(100%,24rem)]"
        />
      )}
    </Show>
  );
}
