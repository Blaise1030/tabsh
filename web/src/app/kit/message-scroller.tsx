import type { ComponentProps } from '@solidjs/web';
import {
  ScrollArea as SdkScrollArea,
  ScrollAreaContent as SdkScrollAreaContent,
  ScrollAreaScrollToEnd as SdkScrollAreaScrollToEnd,
  ScrollAreaViewport as SdkScrollAreaViewport,
} from '@ui-sdk/solid/scroll-area';
import { omit } from 'solid-js';
import { Button } from '~/app/kit/button';
import { cn } from '~/app/kit/utils';
import { buildSvg, hugeicons } from './hugeicons.ts';

export { createScrollAreaController as createMessageScrollerController } from '@ui-sdk/solid/scroll-area';
export function MessageScroller(
  props: Omit<ComponentProps<typeof SdkScrollArea>, 'class'> & {
    class?: string;
  },
) {
  return <SdkScrollArea stickToEnd {...props} class={cn('relative min-h-0 min-w-0 overflow-hidden', props.class)} />;
}
export function MessageScrollerViewport(
  props: Omit<ComponentProps<typeof SdkScrollAreaViewport>, 'class'> & {
    class?: string;
  },
) {
  return (
    <SdkScrollAreaViewport
      {...props}
      class={cn('size-full overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring', props.class)}
    />
  );
}
export function MessageScrollerContent(
  props: Omit<ComponentProps<typeof SdkScrollAreaContent>, 'class'> & {
    class?: string;
  },
) {
  return <SdkScrollAreaContent {...props} class={cn('gap-6 flex min-w-0 flex-col', props.class)} />;
}
export function MessageScrollerItem(props: ComponentProps<'div'>) {
  return <div {...props} data-slot="message-scroller-item" class={cn('min-w-0', props.class)} />;
}
export function MessageScrollerButton(
  props: Omit<ComponentProps<typeof SdkScrollAreaScrollToEnd>, 'class'> & {
    class?: string;
  },
) {
  const rest = omit(props, 'class', 'children');
  return (
    <SdkScrollAreaScrollToEnd
      aria-label="Scroll to end"
      render={(p) => <Button {...p} variant="outline" size="icon-sm" />}
      {...rest}
      class={cn(
        'absolute start-1/2 bottom-4 -translate-x-1/2 not-data-visible:pointer-events-none not-data-visible:opacity-0 rtl:translate-x-1/2',
        props.class,
      )}
    >
      {props.children ?? buildSvg(hugeicons.arrowDown, { hidden: true })}
    </SdkScrollAreaScrollToEnd>
  );
}
