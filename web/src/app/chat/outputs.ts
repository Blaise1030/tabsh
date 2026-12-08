// The tool output a page has fetched, kept by the `at` of the stand-in it
// replaced: the text of each answer (`keepText`), asked for once, with no size
// cap (the text of a 54 MB chat is about 1.1 MB), and dropped when the
// history is replaced. A row renders from it, so one that is closed and opened
// again, or whose "N operations" group is, sends no second request. Pure: the
// map lives in the `store` it is given.
import { type KeptText, keepText } from './tool.ts';

export type KeptTexts = Record<string, KeptText>;

export interface ToolOutputs {
  /** Asks for the output at `at` unless it is kept or already asked for. */
  ask(at: string): void;
  /** Forgets everything kept, and anything still on its way. */
  clear(): void;
}

export function createToolOutputs(
  load: (at: string) => Promise<Record<string, unknown>>,
  store: { get(): KeptTexts; set(next: KeptTexts): void },
): ToolOutputs {
  const asked = new Set<string>();
  // Bumped by `clear`: an answer asked for before it is not this history's.
  let generation = 0;
  return {
    ask(at) {
      if (asked.has(at) || at in store.get()) return;
      asked.add(at);
      const mine = generation;
      load(at).then(
        (fields) => {
          if (mine === generation) store.set({ ...store.get(), [at]: keepText(fields) });
        },
        // Nothing is kept for a failure, so the next ask sends a request again.
        () => {
          if (mine === generation) asked.delete(at);
        },
      );
    },
    clear() {
      generation += 1;
      asked.clear();
      store.set({});
    },
  };
}
