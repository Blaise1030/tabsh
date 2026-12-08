// Pending user lines shown before the SSE transcript catches up, and what
// Loading means while they wait. Queued lines (not sent yet) wait in the
// Queue and are not a turn.
import type { TurnState } from './turn.ts';

// Loading: a line is sent and not echoed yet (it opens a turn), or the open
// turn has no visible agent output yet.
export function loading(turn: TurnState, pending: string[]): boolean {
  return pending.length > 0 || (turn.open && !turn.sawAgent);
}

// Drop the first pending line that matches the server's user_text (or a
// failed send), so the optimistic row does not double up.
export function takePending(pending: string[], text: string): string[] {
  const i = pending.indexOf(text);
  if (i < 0) return pending;
  return pending.filter((_, j) => j !== i);
}
