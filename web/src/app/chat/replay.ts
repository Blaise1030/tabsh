// When a chat stream's chunks are painted. A resumed connection sends only
// what the transcript lacks: those chunks are appended as they come. A full
// replay starts with `event: reset` and the number of chunks it holds; it
// replaces the transcript once all of them are in, never in part, so a long
// history over a slow link does not paint half a thread first. Pure.
import type { ChatChunk } from './client.ts';

/** What to paint: the chunks, replacing the transcript or after it, and the last id among them. */
export interface Paint {
  replace: boolean;
  chunks: ChatChunk[];
  /** The last id in `chunks`; null when none had one. */
  cursor: string | null;
}

export interface Replay {
  /** `event: reset`: the next `n` chunks with ids are the whole history. */
  reset(n: number): void;
  chunk(id: string | null, chunk: ChatChunk): void;
  /** What to paint now, or null while there is nothing, or a replay is still coming in. */
  take(): Paint | null;
}

export function createReplay(): Replay {
  let replacing = false;
  let owed = 0;
  let held: ChatChunk[] = [];
  let cursor: string | null = null;
  return {
    reset(n) {
      replacing = true;
      owed = n;
      held = [];
      cursor = null;
    },
    chunk(id, chunk) {
      held.push(chunk);
      if (id === null) return;
      cursor = id;
      if (replacing && owed > 0) owed -= 1;
    },
    take() {
      if (replacing && owed > 0) return null;
      if (!replacing && !held.length) return null;
      const paint = { replace: replacing, chunks: held, cursor };
      replacing = false;
      held = [];
      cursor = null;
      return paint;
    },
  };
}
