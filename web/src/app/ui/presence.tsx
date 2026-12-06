import type { JSX } from '@solidjs/web';
import { createEffect, createSignal, For } from 'solid-js';
import { mergePresence } from './presence.ts';

// Renders `each` by key; an item that leaves stays where it was until its
// `exit` settles. A key back before then stays, and that exit is ignored.
export function Presence<T>(props: {
  each: T[];
  by: (t: T) => string;
  exit: (item: T) => Promise<void>;
  children: (item: T) => JSX.Element;
}): JSX.Element {
  // Derived from `each`, so the rows match it whenever they are read; a
  // finished exit writes the list too, dropping its key.
  const [items, setItems] = createSignal<T[]>((prev) => mergePresence(prev ?? [], props.each, props.by));
  // Each leaving key's current exit, so a stale one can't drop a key that left again.
  const leaving = new Map<string, object>();
  createEffect(
    () => ({ next: props.each, merged: items(), by: props.by, exit: props.exit }),
    ({ next, merged, by, exit }) => {
      const live = new Set(next.map(by));
      for (const k of leaving.keys()) if (live.has(k)) leaving.delete(k);
      for (const item of merged) {
        const k = by(item);
        if (live.has(k) || leaving.has(k)) continue;
        const token = {};
        leaving.set(k, token);
        exit(item).then(() => {
          if (leaving.get(k) !== token) return;
          leaving.delete(k);
          setItems((list) => list.filter((t) => by(t) !== k));
        });
      }
    },
  );
  return <For each={items()}>{(item) => props.children(item)}</For>;
}
