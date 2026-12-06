// A signal that imperative code can read back at once.
// Solid 2 applies a write on the next microtask, so with `createSignal`,
// `setX(1); x()` reads the old value. The app's state is written and read
// back by imperative code (event handlers, router steps, socket and fetch
// callbacks), as on Solid 1. So this signal keeps the last value written:
// an untracked read (a handler, an effect's second function, `untrack`)
// gets it at once; a tracked read (JSX, a memo, an effect's first function)
// reads the signal, which Solid updates on its next flush.
import { type Accessor, createSignal, getObserver, type Setter, type SignalOptions } from 'solid-js';

// biome-ignore lint/complexity/noBannedTypes: as createSignal: a function would be a derived signal
export function syncSignal<T>(value: Exclude<T, Function>, options?: SignalOptions<T>): [Accessor<T>, Setter<T>] {
  const [read, write] = createSignal<T>(value, options);
  let now = value as T;
  const get: Accessor<T> = () => (getObserver() ? read() : now);
  const set = ((next: T | ((prev: T) => T)) => {
    now = typeof next === 'function' ? (next as (prev: T) => T)(now) : next;
    const written = now;
    write(() => written);
    return written;
  }) as Setter<T>;
  return [get, set];
}
