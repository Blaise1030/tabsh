import type { ComponentProps } from '@solidjs/web';
import {
  HoverCard as SdkHoverCard,
  HoverCardContent as SdkHoverCardContent,
  HoverCardTrigger as SdkHoverCardTrigger,
} from '@ui-sdk/solid/hover-card';
import { omit } from 'solid-js';

import { cn } from '~/app/kit/utils';

type HoverCardProps = ComponentProps<typeof SdkHoverCard>;
const HoverCard = (props: HoverCardProps) => <SdkHoverCard {...props} />;
type HoverCardTriggerProps = Omit<ComponentProps<typeof SdkHoverCardTrigger>, 'class'> & {
  class?: string;
};
const HoverCardTrigger = (props: HoverCardTriggerProps) => <SdkHoverCardTrigger {...props} />;
type HoverCardContentProps = Omit<ComponentProps<typeof SdkHoverCardContent>, 'class'> & {
  class?: string;
};
// Fades in; closes at once, so nothing lingers once it's dismissed.
const HoverCardContent = (props: HoverCardContentProps) => {
  const others = omit(props, 'class', 'children');
  return (
    <SdkHoverCardContent
      class={cn(
        'z-50 flex w-72 origin-(--transform-origin) flex-col gap-2.5 rounded-lg bg-popover p-3 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2',
        props.class,
      )}
      {...others}
    >
      {props.children}
    </SdkHoverCardContent>
  );
};

export type { HoverCardOpenChangeReason } from '@ui-sdk/solid/hover-card';
export { createHoverCardController } from '@ui-sdk/solid/hover-card';
export { HoverCard, HoverCardContent, HoverCardTrigger };
