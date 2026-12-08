// Pure helpers for a tool call row: merge streamed updates, and pick a
// short summary plus the expandable body (command and output). An update's
// fields replace the call's, `content` included: ACP's `tool_call_update`
// resends the whole content array rather than appending to it.

export function toolCallId(tool: unknown): string | null {
  const id = field(tool, 'toolCallId') ?? field(tool, 'tool_call_id');
  return id?.trim() ? id : null;
}

export function mergeToolCall(base: unknown, patch: unknown): unknown {
  if (!isRecord(base)) return patch ?? base;
  if (!isRecord(patch)) return base;
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined || value === null) continue;
    if (key === 'title' && typeof value === 'string' && !value.trim()) continue;
    out[key] = value;
  }
  return out;
}

/** A call's status for its row, `in_progress` read as `in progress`; null when it has none. */
export function toolStatus(tool: unknown): string | null {
  const status = field(tool, 'status')?.trim();
  return status ? status.replace('_', ' ') : null;
}

/**
 * A folded run of calls: running while any call is pending or in progress,
 * so a collapsed group still shows work happening; once none is, error if
 * one failed.
 */
export function toolGroupStatus(tools: unknown[]): 'running' | 'error' | undefined {
  const statuses = tools.map(toolStatus);
  if (statuses.some((s) => s === 'pending' || s === 'in progress')) return 'running';
  return statuses.includes('failed') ? 'error' : undefined;
}

// Collapsed label only: keep the long command/path out of the row; that
// belongs in the expanded body.
export function toolSummary(tool: unknown): string {
  const name = field(tool, 'name')?.trim();
  if (name) return name;
  const title = field(tool, 'title')?.trim();
  const command = toolCommand(tool);
  if (title && title !== command && !title.includes(' ')) return title;
  if (title && !command) return title;
  const kind = field(tool, 'kind')?.trim();
  if (kind) return kind;
  return 'Tool';
}

/** The row's body: command, cwd, then the output text; `note` ("Loading output…") goes last. */
export function toolDetail(tool: unknown, note?: string): string {
  const parts: string[] = [];
  const command = toolCommand(tool);
  if (command) parts.push(command);
  const cwd = toolCwd(tool);
  if (cwd) parts.push(`cwd: ${cwd}`);
  const output = outputText(tool);
  if (output) parts.push(output);
  if (note) parts.push(note);
  return parts.join('\n\n');
}

/** Whether the row opens: it has something to show, or output still to fetch. */
export function toolOpenable(tool: unknown): boolean {
  return !!toolDetail(tool) || standInAts(tool).length > 0;
}

const OUTPUT_KEYS = ['content', 'rawOutput'] as const;

/**
 * What the daemon puts in place of a tool output field it did not send:
 * `{"tabsh_elided": {"at": "<epoch>:<n>"}}`. Returns its `at`, or null for
 * anything else (an object with other keys, or an `at` that isn't text).
 */
export function elidedAt(value: unknown): string | null {
  if (!isRecord(value)) return null;
  const keys = Object.keys(value);
  if (keys.length !== 1 || keys[0] !== 'tabsh_elided') return null;
  const inner = value.tabsh_elided;
  if (!isRecord(inner) || Object.keys(inner).length !== 1) return null;
  return typeof inner.at === 'string' && inner.at ? inner.at : null;
}

/** Each distinct `at` among the row's stand-ins, in field order. */
export function standInAts(tool: unknown): string[] {
  if (!isRecord(tool)) return [];
  const ats = OUTPUT_KEYS.map((key) => elidedAt(tool[key])).filter((at): at is string => at !== null);
  return [...new Set(ats)];
}

/** The text of the output fields an answer held, by field; a field with no text is left out. */
export interface KeptText {
  content?: string;
  rawOutput?: string;
}

/**
 * What the page keeps of an answer from the daemon: the text each field shows,
 * by the row's own output rule. Anything with no text (a diff, an object)
 * is not kept.
 */
export function keepText(fields: Record<string, unknown>): KeptText {
  const kept: KeptText = {};
  const content = outputText({ content: fields.content });
  if (content) kept.content = content;
  const rawOutput = field(fields, 'rawOutput');
  if (rawOutput) kept.rawOutput = rawOutput;
  return kept;
}

/**
 * The row with each stand-in replaced by the text kept for its `at`: the field
 * it recorded, or none. A stand-in with nothing kept yet stays. A field that is
 * already inline is left alone.
 */
export function fillStandIns(tool: unknown, kept: Record<string, KeptText>): unknown {
  if (!isRecord(tool)) return tool;
  const out: Record<string, unknown> = { ...tool };
  for (const key of OUTPUT_KEYS) {
    const at = elidedAt(tool[key]);
    if (at === null || !(at in kept)) continue;
    const text = kept[at]![key];
    if (text === undefined) delete out[key];
    else out[key] = key === 'content' ? [{ type: 'content', content: { type: 'text', text } }] : text;
  }
  return out;
}

export function toolCommand(tool: unknown): string | null {
  const raw = fieldObj(tool, 'rawInput') ?? fieldObj(tool, 'input');
  const command = field(raw, 'command') ?? field(raw, 'cmd');
  return command?.trim() || null;
}

function toolCwd(tool: unknown): string | null {
  const raw = fieldObj(tool, 'rawInput') ?? fieldObj(tool, 'input');
  return field(raw, 'cwd')?.trim() || null;
}

/**
 * The text a row shows as its output: `rawOutput` if it is a non-empty
 * string, else the text items of `content` joined by newlines. A stand-in is
 * neither a string nor an array, so it reads as no output.
 */
export function outputText(tool: unknown): string | null {
  const rawOut = field(tool, 'rawOutput');
  if (rawOut) return rawOut;
  const content = isRecord(tool) ? tool.content : null;
  if (!Array.isArray(content)) return null;
  const texts: string[] = [];
  for (const item of content) {
    if (!isRecord(item)) continue;
    const inner = isRecord(item.content) ? item.content : item;
    const text = field(inner, 'text');
    if (text) texts.push(text);
  }
  return texts.length ? texts.join('\n') : null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function field(value: unknown, key: string): string | null {
  if (!isRecord(value)) return null;
  const v = value[key];
  return typeof v === 'string' ? v : null;
}

function fieldObj(value: unknown, key: string): Record<string, unknown> | null {
  if (!isRecord(value)) return null;
  const v = value[key];
  return isRecord(v) ? v : null;
}

/** How a fetch of an elided output failed: `gone` is not worth asking for again. */
export type OutputFailure = 'failed' | 'gone';

/**
 * 404 and 410 mean the card, the position or the epoch is gone, so asking again
 * would only fail again. Anything else (the network, the daemon, 401, a 5xx) may
 * pass, so the user may retry.
 */
export function outputFailure(error: unknown): OutputFailure {
  const status = isRecord(error) ? error.status : undefined;
  return status === 404 || status === 410 ? 'gone' : 'failed';
}

export const OUTPUT_FAILED = "Couldn't load output.";
export const OUTPUT_GONE = 'This output is no longer available.';

/**
 * What an open row says about the stand-ins it still holds: a failure to retry
 * (and which positions Retry asks for), else a gone output with nothing to
 * retry, else null.
 */
export function failureNote(
  ats: string[],
  failures: Record<string, OutputFailure>,
): { note: string; retry: string[] } | null {
  const own = (at: string) => (Object.hasOwn(failures, at) ? failures[at] : undefined);
  const retry = ats.filter((at) => own(at) === 'failed');
  if (retry.length > 0) return { note: OUTPUT_FAILED, retry };
  if (ats.some((at) => own(at) === 'gone')) return { note: OUTPUT_GONE, retry: [] };
  return null;
}
