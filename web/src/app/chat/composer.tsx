// The Prompt Input of a UI card: pending images as Attachments above the
// field, the field itself, and a toolbar along the bottom (the paperclip, the
// mic, whatever pickers the panel passes, then Stop while a turn runs, else Send).
// Enter sends (or queues while busy), except while an IME composes; ⌘Enter
// steers. Stop cancels an open turn so a hung agent does not queue forever.

import type { ComponentProps, JSX } from '@solidjs/web';
import { children, createEffect, Show } from 'solid-js';
import { ApiError } from '../daemon/client.ts';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '../kit/input-group.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { cn } from '../kit/utils.ts';
import { icons } from '../ui/icons.tsx';
import { MicButton } from '../voice/mic-button.tsx';
import { AttachButton, Attachments, isImageFile, type PendingImage } from './attach.tsx';
import { postStop } from './client.ts';
import { composerKey } from './composer-keys.ts';
import { insertIntoComposer, registerComposer } from './deliver.ts';

/**
 * The Prompt Input's frame, shared by the chat and the New card dialog:
 * an optional `header` row, pending images as Attachments above the field, the
 * field (a textarea the caller configures), and a toolbar below it that starts
 * with the paperclip, then the caller's `children`. A pasted image is attached, not typed.
 */
export function PromptBox(props: {
  images: PendingImage[];
  onAddImages: (files: FileList | File[]) => void;
  onRemoveImage: (image: PendingImage) => void;
  /** Passed to the textarea (a ref, name, placeholder, key and input handlers). */
  field: ComponentProps<'textarea'>;
  class?: string;
  /** A row above the attachments and the field, inside the box. */
  header?: JSX.Element;
  /** Classes for the toolbar row (the New card dialog lets it wrap). */
  toolbarClass?: string;
  /** The toolbar after the paperclip. */
  children?: JSX.Element;
}): JSX.Element {
  // Resolved once: reading `props.header` twice would build its components twice.
  const header = children(() => props.header);
  return (
    <InputGroup class={props.class}>
      <Show when={header()}>
        <InputGroupAddon align="block-start" class="items-start gap-2 pb-0">
          {header()}
        </InputGroupAddon>
      </Show>
      <Show when={props.images.length}>
        <InputGroupAddon align="block-start" class="flex-wrap gap-1.5">
          <Attachments images={props.images} onRemove={props.onRemoveImage} />
        </InputGroupAddon>
      </Show>
      <InputGroupTextarea
        {...props.field}
        onPaste={(e) => {
          const pasted = [...(e.clipboardData?.files ?? [])].filter(isImageFile);
          if (!pasted.length) return;
          e.preventDefault();
          props.onAddImages(pasted);
        }}
      />
      <InputGroupAddon align="block-end" class={cn('gap-1', props.toolbarClass)}>
        <AttachButton onAdd={props.onAddImages} />
        {props.children}
      </InputGroupAddon>
    </InputGroup>
  );
}

export function Composer(props: {
  sessionId: string;
  busy: boolean;
  images: PendingImage[];
  onAddImages: (files: FileList | File[]) => void;
  onRemoveImage: (image: PendingImage) => void;
  onError: (message: string | null) => void;
  /** Idle send, or queue while a turn is open. */
  onSend: (text: string) => void;
  /** Stop the turn, then send this text next (skip the queue front). */
  onSteer: (text: string) => void;
  /** The pickers in the toolbar, between the paperclip and Send. */
  children?: JSX.Element;
}): JSX.Element {
  const [text, setText] = syncSignal('');
  let field: HTMLTextAreaElement | undefined;
  const fitField = () => {
    const el = field;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  };
  createEffect(
    () => ({ id: props.sessionId, attachImages: props.onAddImages }),
    ({ id, attachImages }) =>
      registerComposer(id, {
        insert: (incoming) => setText((cur) => insertIntoComposer(cur, incoming)),
        focus: () => field?.focus(),
        attachImages,
      }),
  );
  createEffect(text, () => queueMicrotask(fitField));

  const take = (): string | null => {
    const value = text().trim();
    if (!value && !props.images.length) return null;
    setText('');
    return value;
  };

  const send = () => {
    const value = take();
    if (value !== null) props.onSend(value);
  };

  const steer = () => {
    const value = take();
    if (value !== null) props.onSteer(value);
  };

  const stop = async () => {
    try {
      await postStop(props.sessionId);
      props.onError(null);
    } catch (e) {
      props.onError(e instanceof ApiError ? e.message : 'Could not stop the agent.');
    }
  };

  return (
    <PromptBox
      class="h-auto rounded-xl bg-background dark:bg-background"
      images={props.images}
      onAddImages={props.onAddImages}
      onRemoveImage={props.onRemoveImage}
      field={{
        ref: (el: HTMLTextAreaElement) => {
          field = el;
        },
        rows: 1,
        class: 'max-h-48 min-h-10 px-3 text-[length:inherit]',
        placeholder: props.busy ? 'Queue a follow-up, or ⌘Enter to steer' : 'Message',
        'aria-label': 'Message',
        value: text(),
        onInput: (e) => {
          setText(e.currentTarget.value);
          fitField();
        },
        onKeyDown: (e) => {
          const action = composerKey(e, props.busy);
          if (!action) return;
          e.preventDefault();
          if (action === 'steer') steer();
          else send();
        },
      }}
    >
      <MicButton cardId={props.sessionId} onError={props.onError} />
      {props.children}
      <span class="ml-auto" />
      <Show
        when={props.busy}
        fallback={
          <InputGroupButton
            size="icon-sm"
            variant="default"
            class="size-7 rounded-md"
            aria-label="Send"
            title="Send"
            onClick={send}
          >
            {icons.send()}
          </InputGroupButton>
        }
      >
        <InputGroupButton
          size="icon-sm"
          variant="default"
          class="size-7 rounded-md"
          aria-label="Stop"
          title="Stop"
          onClick={() => void stop()}
        >
          {icons.stop()}
        </InputGroupButton>
      </Show>
    </PromptBox>
  );
}
