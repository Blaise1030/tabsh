// The tool output a page has fetched, kept by the `at` of the stand-in it
// replaced: the text of each answer (`keepText`), asked for once, with no size
// cap (the text of a 54 MB chat is about 1.1 MB), and dropped when the
// history is replaced. A row renders from it, so one that is closed and opened
// again, or whose "N operations" group is, sends no second request. A request
// that fails is recorded beside it, by how it failed (`outputFailure`), and is
// asked again only by `retry`: the page never retries by itself. Pure: the maps
// live in the stores it is given.
import { type KeptText, keepText, type OutputFailure, outputFailure } from './tool.ts';

export type KeptTexts = Record<string, KeptText>;
export type OutputFailures = Record<string, OutputFailure>;

export interface ToolOutputs {
  /** Asks for the output at `at` unless it is kept, on its way, or failed. */
  ask(at: string): void;
  /** Asks again for an `at` whose request failed; nothing for one that is gone. */
  retry(at: string): void;
  /** The row that wanted `at` is gone: aborts the request and drops its answer. */
  release(at: string): void;
  /** Forgets everything kept or failed, and aborts anything still on its way. */
  clear(): void;
  /** How each request that failed failed. */
  failed(): OutputFailures;
}

export function createToolOutputs(
  load: (at: string, signal: AbortSignal) => Promise<Record<string, unknown>>,
  store: { get(): KeptTexts; set(next: KeptTexts): void },
  failures: { get(): OutputFailures; set(next: OutputFailures): void },
): ToolOutputs {
  // The requests on their way. An answer whose controller is no longer here
  // (released, or cleared with its history) is not this page's any more.
  const inflight = new Map<string, AbortController>();
  const has = (map: object, at: string) => Object.hasOwn(map, at);
  function send(at: string) {
    const controller = new AbortController();
    inflight.set(at, controller);
    const mine = () => inflight.get(at) === controller;
    load(at, controller.signal).then(
      (fields) => {
        if (!mine()) return;
        inflight.delete(at);
        store.set({ ...store.get(), [at]: keepText(fields) });
      },
      (error) => {
        if (!mine()) return;
        inflight.delete(at);
        // Nothing is kept for a failure; only `retry` asks again.
        failures.set({ ...failures.get(), [at]: outputFailure(error) });
      },
    );
  }
  return {
    ask(at) {
      if (inflight.has(at) || has(store.get(), at) || has(failures.get(), at)) return;
      send(at);
    },
    retry(at) {
      if (inflight.has(at) || failures.get()[at] !== 'failed') return;
      const { [at]: _, ...rest } = failures.get();
      failures.set(rest);
      send(at);
    },
    release(at) {
      inflight.get(at)?.abort();
      inflight.delete(at);
    },
    clear() {
      for (const controller of inflight.values()) controller.abort();
      inflight.clear();
      store.set({});
      failures.set({});
    },
    failed: () => failures.get(),
  };
}
