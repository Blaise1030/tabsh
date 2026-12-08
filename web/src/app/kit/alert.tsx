import type { ComponentProps } from '@solidjs/web';
import { cva, type VariantProps } from 'class-variance-authority';
import { omit } from 'solid-js';

import { cn } from '~/app/kit/utils';

const alertVariants = cva(
  'relative grid w-full min-w-0 grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-3.5 py-3 text-sm has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-2.5 [&>svg]:pointer-events-none [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current',
  {
    variants: {
      variant: {
        default: 'border-border bg-card text-card-foreground',
        destructive:
          'border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/15 *:data-[slot=alert-description]:text-muted-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export function Alert(
  props: Omit<ComponentProps<'div'>, 'class'> & { class?: string } & VariantProps<typeof alertVariants>,
) {
  const rest = omit(props, 'class', 'variant');
  return (
    <div {...rest} data-slot="alert" role="alert" class={cn(alertVariants({ variant: props.variant }), props.class)} />
  );
}

export function AlertTitle(props: Omit<ComponentProps<'div'>, 'class'> & { class?: string }) {
  const rest = omit(props, 'class');
  return (
    <div {...rest} data-slot="alert-title" class={cn('col-start-2 min-h-4 font-medium wrap-anywhere', props.class)} />
  );
}

export function AlertDescription(props: Omit<ComponentProps<'div'>, 'class'> & { class?: string }) {
  const rest = omit(props, 'class');
  return (
    <div
      {...rest}
      data-slot="alert-description"
      class={cn('col-start-2 text-sm text-muted-foreground wrap-anywhere [&_p]:leading-relaxed', props.class)}
    />
  );
}
