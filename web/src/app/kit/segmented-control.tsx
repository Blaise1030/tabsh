import type { ComponentProps } from '@solidjs/web';
import {
  SegmentedControl as SdkSegmentedControl,
  SegmentedControlIndicator as SdkSegmentedControlIndicator,
  SegmentedControlItem as SdkSegmentedControlItem,
} from '@ui-sdk/solid/segmented-control';
import { omit } from 'solid-js';

import { cn } from '~/app/kit/utils';

// A radio group drawn as a row (or, with `orientation="vertical"`, a column) of
// buttons: UI SDK gives it the single tab stop, the arrow keys that move and
// check, and the `data-slot`s `segmented-control`, `segmented-control-item` and
// `segmented-control-indicator`. The indicator slides behind the checked item.
type SegmentedControlProps = Omit<ComponentProps<typeof SdkSegmentedControl>, 'class'> & {
  class?: string;
};
const SegmentedControl = (props: SegmentedControlProps) => {
  const rest = omit(props, 'class', 'children');
  return (
    <SdkSegmentedControl
      {...rest}
      class={cn(
        'relative isolate flex gap-0.5 rounded-lg bg-muted/50 p-0.5 text-sm data-[orientation=vertical]:flex-col data-disabled:opacity-50',
        props.class,
      )}
    >
      <SdkSegmentedControlIndicator class="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-md bg-background shadow-sm ring-1 ring-foreground/10 transition-[top,left,width,height] duration-150 not-data-visible:hidden data-[activation-direction=none]:transition-none" />
      {props.children}
    </SdkSegmentedControl>
  );
};

type SegmentedControlItemProps = Omit<ComponentProps<typeof SdkSegmentedControlItem>, 'class'> & {
  class?: string;
};
const SegmentedControlItem = (props: SegmentedControlItemProps) => (
  <SdkSegmentedControlItem
    {...omit(props, 'class')}
    class={cn(
      'flex min-w-0 flex-1 cursor-default items-center justify-center rounded-md px-2.5 py-1.5 text-center text-muted-foreground outline-none transition-colors select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50',
      props.class,
    )}
  />
);

export { SegmentedControl, SegmentedControlItem, type SegmentedControlItemProps, type SegmentedControlProps };
