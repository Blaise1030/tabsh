// The footer of a UI card: Enter sends (or queues while busy); ⌘Enter steers.
// Stop cancels an open turn so a hung agent does not queue forever.

import type { JSX } from '@solidjs/web';
import { createEffect, Show } from 'solid-js';
import { ApiError } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { icons } from '../ui/icons.tsx';
import { isImageFile } from './attach.tsx';
import { postStop } from './client.ts';
import { insertIntoComposer, registerComposer } from './deliver.ts';

export function Composer(props: {
  sessionId: string;
  busy: boolean;
  /** True when pending image thumbs mean Enter may send with empty text. */
  hasAttachments?: boolean;
  onError: (message: string | null) => void;
  onPasteImages?: (files: File[]) => void;
  /** Idle send, or queue while a turn is open. */
  onSend: (text: string) => void;
  /** Stop the turn, then send this text next (skip the queue front). */
  onSteer: (text: string) => void;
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
    () => ({ id: props.sessionId, attachImages: props.onPasteImages }),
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
    if (!value && !props.hasAttachments) return null;
    setText('');
    return value;
  };

  const send = () => {
    const value = take();
    if (value === null) return;
    props.onSend(value);
  };

  const steer = () => {
    const value = take();
    if (value === null) return;
    props.onSteer(value);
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
    <div class="chat-composer">
      <span class="chat-avatar chat-avatar-user" aria-hidden="true">
        {icons.messageSquarePlus()}
      </span>
      <textarea
        ref={field}
        rows={1}
        placeholder={props.busy ? 'Queue a follow-up, or ⌘Enter to steer' : 'Message'}
        aria-label="Message"
        value={text()}
        onInput={(e) => {
          setText(e.currentTarget.value);
          fitField();
        }}
        onPaste={(e) => {
          const pasted = [...(e.clipboardData?.files ?? [])].filter(isImageFile);
          if (!pasted.length || !props.onPasteImages) return;
          e.preventDefault();
          props.onPasteImages(pasted);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.shiftKey) return;
          e.preventDefault();
          if (props.busy && (e.metaKey || e.ctrlKey)) {
            steer();
            return;
          }
          send();
        }}
      />
      <Show when={props.busy}>
        <span class="chat-composer-actions">
          <button
            type="button"
            class="btn"
            data-size="icon-sm"
            aria-label="Stop"
            title="Stop"
            onClick={() => void stop()}
          >
            {icons.stop()}
          </button>
        </span>
      </Show>
    </div>
  );
}
