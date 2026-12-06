// When a chat stream's replay is painted. A connection's first chunks are its
// history, sent over a few reads; they replace the transcript in one paint
// once the stream goes quiet. A live reply that streams faster than that
// never goes quiet, so the first paint also comes by a fixed deadline.

/** Quiet gap that ends a replay, in ms. */
export const REPLAY_IDLE_MS = 48;
/** Latest first paint after a connection's first chunk, in ms. */
export const REPLAY_MAX_WAIT_MS = 200;

/** How long to wait, at `now`, before painting a replay whose first chunk came at `firstAt`. */
export function replayFlushDelay(
  firstAt: number,
  now: number,
  idle = REPLAY_IDLE_MS,
  maxWait = REPLAY_MAX_WAIT_MS,
): number {
  return Math.max(0, Math.min(idle, firstAt + maxWait - now));
}
