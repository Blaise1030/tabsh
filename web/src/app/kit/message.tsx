import type { ComponentProps } from '@solidjs/web';
import { omit } from 'solid-js';

import { cn } from '~/app/kit/utils';

export function MessageGroup(props: Omit<ComponentProps<'div'>, 'class'> & { class?: string }) {
  return <div {...props} data-slot="message-group" class={cn('gap-2 flex min-w-0 flex-col', props.class)} />;
}

// `:has()` rules here style the element that has them, never a descendant
// (`group-has-*`): Chromium restyles a whole subtree for those on each DOM
// insertion under them, which made a streamed delta cost the whole thread.
export function Message(
  props: Omit<ComponentProps<'div'>, 'class'> & {
    class?: string;
    align?: 'start' | 'end';
  },
) {
  const rest = omit(props, 'class', 'align');
  return (
    <div
      {...rest}
      data-slot="message"
      data-align={props.align ?? 'start'}
      class={cn(
        'gap-2 text-sm group/message relative flex w-full min-w-0 data-[align=end]:flex-row-reverse has-data-[slot=message-footer]:[--message-avatar-y:calc(var(--spacing)*-8)] has-data-[variant=ghost]:[--message-meta-px:0]',
        props.class,
      )}
    />
  );
}

// A footer lifts the avatar: the Message sets the offset, the avatar reads it.
export function MessageAvatar(props: Omit<ComponentProps<'div'>, 'class'> & { class?: string }) {
  return (
    <div
      {...props}
      data-slot="message-avatar"
      class={cn(
        'min-w-8 translate-y-[var(--message-avatar-y,0)] flex w-fit shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted',
        props.class,
      )}
    />
  );
}

export function MessageContent(props: Omit<ComponentProps<'div'>, 'class'> & { class?: string }) {
  return (
    <div
      {...props}
      data-slot="message-content"
      class={cn(
        'gap-2.5 group-data-[align=end]/message:*:data-slot:self-end flex w-full min-w-0 flex-col wrap-break-word',
        props.class,
      )}
    />
  );
}

export function MessageHeader(props: Omit<ComponentProps<'div'>, 'class'> & { class?: string }) {
  return (
    <div
      {...props}
      data-slot="message-header"
      class={cn(
        'px-[var(--message-meta-px,calc(var(--spacing)*3))] text-xs font-medium text-muted-foreground flex max-w-full min-w-0 items-center',
        props.class,
      )}
    />
  );
}

export function MessageFooter(props: Omit<ComponentProps<'div'>, 'class'> & { class?: string }) {
  return (
    <div
      {...props}
      data-slot="message-footer"
      class={cn(
        'px-[var(--message-meta-px,calc(var(--spacing)*3))] text-xs font-medium text-muted-foreground flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end',
        props.class,
      )}
    />
  );
}
