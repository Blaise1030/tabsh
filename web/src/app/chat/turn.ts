// The latest turn's state, folded one chunk at a time so a streamed delta
// never rescans the thread. A turn opens on the user's message and closes on
// `turn_end` or `error`, which is when Stop leaves and the composer accepts
// another message.
import { stepThoughts } from './reasoning.ts';

export interface TurnState {
  /** A user_text opened a turn that no turn_end or error has closed. */
  open: boolean;
  /** This turn has visible agent output (text, tool, plan, permission), so Loading goes. */
  sawAgent: boolean;
  /** Thought text per turn; [0] is before the first user message (reasoning.ts). */
  thoughts: string[];
}

export function emptyTurn(): TurnState {
  return { open: false, sawAgent: false, thoughts: [''] };
}

const VISIBLE = new Set(['text_delta', 'tool_call', 'tool_call_update', 'plan', 'permission']);

/** The state after one more chunk. Client-only queued lines are not a new turn. */
export function stepTurn(state: TurnState, chunk: { type: string; text?: string; queued?: boolean }): TurnState {
  if (chunk.queued) return state;
  const thoughts = stepThoughts(state.thoughts, chunk);
  if (chunk.type === 'user_text') return { open: true, sawAgent: false, thoughts };
  if (chunk.type === 'turn_end' || chunk.type === 'error') return { open: false, sawAgent: false, thoughts };
  const sawAgent = state.sawAgent || (state.open && VISIBLE.has(chunk.type));
  if (sawAgent === state.sawAgent && thoughts === state.thoughts) return state;
  return { open: state.open, sawAgent, thoughts };
}

export function permissionLabel(tool: unknown): string {
  if (tool && typeof tool === 'object') {
    const record = tool as { title?: unknown; name?: unknown };
    const title = record.title ?? record.name;
    if (typeof title === 'string' && title.trim()) return title;
  }
  return 'Permission requested';
}
