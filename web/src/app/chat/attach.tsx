// Images for the Prompt Input: each pending file is an Attachment with a
// thumbnail and a Remove action; the paperclip opens the picker. Paths are
// uploaded on send (same as the New card flow).

import type { JSX } from '@solidjs/web';
import { For } from 'solid-js';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentMedia,
  AttachmentTitle,
} from '../kit/attachment.tsx';
import { InputGroupButton } from '../kit/input-group.tsx';
import { icons } from '../ui/icons.tsx';

export type PendingImage = { file: File; url: string };

// In deliver.ts, so the page's drop handler needn't load the chat.
export { isImageFile } from './deliver.ts';

export function revokeImages(list: PendingImage[]): void {
  for (const x of list) URL.revokeObjectURL(x.url);
}

export function Attachments(props: { images: PendingImage[]; onRemove: (image: PendingImage) => void }): JSX.Element {
  return (
    <For each={props.images}>
      {(x) => (
        <Attachment size="xs" title={x.file.name}>
          <AttachmentMedia variant="image">
            <img src={x.url} alt="" />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{x.file.name}</AttachmentTitle>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction aria-label={`Remove ${x.file.name}`} onClick={() => props.onRemove(x)}>
              {icons.close()}
            </AttachmentAction>
          </AttachmentActions>
        </Attachment>
      )}
    </For>
  );
}

/** The paperclip and its hidden picker; `accept` is the picker's file types, any image by default. */
export function AttachButton(props: {
  onAdd: (files: FileList | File[]) => void;
  accept?: string;
  disabled?: boolean;
}): JSX.Element {
  let input: HTMLInputElement | undefined;
  return (
    <>
      <InputGroupButton
        size="icon-sm"
        variant="ghost"
        class="size-7 rounded-md"
        aria-label="Attach images"
        title="Attach images"
        disabled={props.disabled}
        onClick={() => input?.click()}
      >
        {icons.paperclip()}
      </InputGroupButton>
      <input
        ref={input}
        type="file"
        accept={props.accept ?? 'image/*'}
        multiple
        hidden
        onChange={() => {
          if (input?.files?.length) props.onAdd(input.files);
          if (input) input.value = '';
        }}
      />
    </>
  );
}
