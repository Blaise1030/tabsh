// The latest turn's state, folded one chunk at a time so a streamed delta
// never rescans the thread. A turn opens on the user's message and closes on
// `turn_end` or `error`, which is when Stop leaves and the composer accepts
// another message. Also the label and options on a permission row.
import { stepThoughts } from './reasoning.ts';

export interface TurnState {
  /** A user_text opened a turn that no turn_end or error has closed. */
  open: boolean;
  /** This turn has visible agent output (text, tool, plan, permission), so Loading goes. */
  sawAgent: boolean;
  /** Thought text per turn; [0] is before the first user message (reasoning.ts). */
  thoughts: string[];
  /** How many turn_end or error chunks came in. A fast turn opens and closes in one flush, so `open` never shows it; this does. */
  ended: number;
}

export function emptyTurn(): TurnState {
  return { open: false, sawAgent: false, thoughts: [''], ended: 0 };
}

const VISIBLE = new Set(['text_delta', 'tool_call', 'tool_call_update', 'plan', 'permission']);

/** The state after one more chunk. Client-only queued lines are not a new turn. */
export function stepTurn(state: TurnState, chunk: { type: string; text?: string; queued?: boolean }): TurnState {
  if (chunk.queued) return state;
  const thoughts = stepThoughts(state.thoughts, chunk);
  if (chunk.type === 'user_text') return { open: true, sawAgent: false, thoughts, ended: state.ended };
  if (chunk.type === 'turn_end' || chunk.type === 'error')
    return { open: false, sawAgent: false, thoughts, ended: state.ended + 1 };
  const sawAgent = state.sawAgent || (state.open && VISIBLE.has(chunk.type));
  if (sawAgent === state.sawAgent && thoughts === state.thoughts) return state;
  return { open: state.open, sawAgent, thoughts, ended: state.ended };
}

export function permissionLabel(tool: unknown): string {
  if (tool && typeof tool === 'object') {
    const record = tool as { title?: unknown; name?: unknown };
    const title = record.title ?? record.name;
    if (typeof title === 'string' && title.trim()) return title;
  }
  return 'Permission requested';
}

export interface PermissionChoice {
  id: string;
  name: string;
  /** The ACP kind (`allow_once`, `allow_always`, `reject_once`…), or ''. */
  kind: string;
  /** An `allow_*` kind; the rest reject. */
  allow: boolean;
}

/**
 * The agent's own options for a permission request, in its order: each one's
 * `optionId`, its `name` (the id when it has none), and whether it allows.
 * Options with no id can't be answered, so they are left out.
 */
export function permissionChoices(options: unknown): PermissionChoice[] {
  if (!Array.isArray(options)) return [];
  const choices: PermissionChoice[] = [];
  for (const option of options) {
    if (!option || typeof option !== 'object') continue;
    const { optionId, name, kind } = option as { optionId?: unknown; name?: unknown; kind?: unknown };
    if (typeof optionId !== 'string' || !optionId) continue;
    choices.push({
      id: optionId,
      name: typeof name === 'string' && name.trim() ? name : optionId,
      kind: typeof kind === 'string' ? kind : '',
      allow: typeof kind === 'string' && kind.startsWith('allow'),
    });
  }
  return choices;
}

/**
 * The button to emphasise: the first `allow_once`, else the first allowing
 * option. Like the daemon's own pick, a once-option wins whatever order the
 * agent listed them, so a permanent grant is never the default-looking one
 * just because it came first.
 */
export function primaryChoice(choices: PermissionChoice[]): PermissionChoice | undefined {
  return choices.find((choice) => choice.kind === 'allow_once') ?? choices.find((choice) => choice.allow);
}
