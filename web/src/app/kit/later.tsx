// A component whose code loads on first use, out of the first page load.
// `later(load)` returns a component that renders nothing until its code is
// in, then renders it with its props. `ready()` loads the code and resolves
// once the component is on the page, so a caller can open what it shows.
// With `onMount`, rendering the component starts the load; else only
// `ready()` does (a dialog loads when it is first opened).
import type { JSX } from '@solidjs/web';
import { type Component, createComponent, flush, Show } from 'solid-js';
import { syncSignal } from './sync-signal.ts';

export type Later<P> = ((props: P) => JSX.Element) & { ready: () => Promise<void> };

// biome-ignore lint/complexity/noBannedTypes: P is a component's props
export function later<P extends object = {}>(
  load: () => Promise<Component<P>>,
  options: { onMount?: boolean } = {},
): Later<P> {
  const [comp, setComp] = syncSignal<Component<P> | null>(null);
  let loading: Promise<void> | null = null;
  const ready = (): Promise<void> => {
    loading ??= load().then(
      (c) => {
        setComp(() => c);
        // Drawn now, so the caller's next step finds it on the page.
        flush();
      },
      (err) => {
        loading = null; // a later use tries again
        throw err;
      },
    );
    return loading;
  };
  const view = (props: P): JSX.Element => {
    if (options.onMount) ready().catch(console.error);
    // Keyed: the component is set once, and handed over as a value.
    return (
      <Show when={comp()} keyed>
        {(c) => createComponent(c, props)}
      </Show>
    );
  };
  return Object.assign(view, { ready });
}
