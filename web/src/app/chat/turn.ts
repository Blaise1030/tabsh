// Whether the latest turn is still running, and the label and options on a
// permission row.
// A turn opens on the user's message and closes on `turn_end` or `error`,
// which is when Stop leaves and the composer accepts another message.

export function turnOpen(chunks: { type: string }[]): boolean {
  let open = false;
  for (const chunk of chunks) {
    if (chunk.type === 'user_text') open = true;
    else if (chunk.type === 'turn_end' || chunk.type === 'error') open = false;
  }
  return open;
}

// True only until the agent has produced something visible in this turn
// (text, tool, plan, or permission) — so Loading does not sit under a reply.
// Client-only queued lines are ignored; they are not a new turn.
export function turnWaiting(chunks: { type: string; queued?: boolean }[]): boolean {
  let open = false;
  let sawAgent = false;
  for (const chunk of chunks) {
    if (chunk.queued) continue;
    if (chunk.type === 'user_text') {
      open = true;
      sawAgent = false;
    } else if (chunk.type === 'turn_end' || chunk.type === 'error') {
      open = false;
      sawAgent = false;
    } else if (
      open &&
      (chunk.type === 'text_delta' ||
        chunk.type === 'tool_call' ||
        chunk.type === 'tool_call_update' ||
        chunk.type === 'plan' ||
        chunk.type === 'permission')
    ) {
      sawAgent = true;
    }
  }
  return open && !sawAgent;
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
