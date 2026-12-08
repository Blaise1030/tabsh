// Pure transcript shaping: coalesce streamed text, fold tool updates into
// one row per toolCallId, then group into rows so the panel can show one
// agent icon per agent turn.
import type { ChatChunk } from './client.ts';
import { mergeToolCall, toolCallId } from './tool.ts';
import { emptyTurn, stepTurn, type TurnState } from './turn.ts';

export interface ChatLine {
  chunk: ChatChunk;
  text: string;
}

export type ChatRole = 'user' | 'agent' | 'error';

export interface ChatBlock {
  role: ChatRole;
  lines: ChatLine[];
  /** The turn it belongs to: how many user lines come before it. Set when appended. */
  turn: number;
  /** Waiting in the send queue (not on the wire yet). */
  queued?: boolean;
}

export function chatLines(chunks: ChatChunk[]): ChatLine[] {
  // Answered permissions stay in the JSONL as `permission_answered` so a
  // reload can omit the matching request cards.
  const answered = new Set(
    chunks.filter((c) => c.type === 'permission_answered' && c.request_id).map((c) => c.request_id as string),
  );
  const lines: ChatLine[] = [];
  for (const chunk of chunks) {
    if (chunk.type === 'permission_answered') continue;
    if (chunk.type === 'permission' && chunk.request_id && answered.has(chunk.request_id)) continue;
    if (isTool(chunk.type)) {
      const id = toolCallId(chunk.tool_call);
      if (id) {
        const prior = lines.findLast((line) => isTool(line.chunk.type) && toolCallId(line.chunk.tool_call) === id);
        if (prior) {
          prior.chunk = {
            ...prior.chunk,
            type: 'tool_call',
            tool_call: mergeToolCall(prior.chunk.tool_call, chunk.tool_call),
          };
          continue;
        }
      }
      lines.push({ chunk: { ...chunk, type: 'tool_call' }, text: '' });
      continue;
    }
    // Thinking is kept out of the transcript UI (still on the wire / JSONL).
    if (chunk.type === 'thought_delta') continue;
    const last = lines[lines.length - 1];
    if (chunk.type === 'text_delta' && last?.chunk.type === chunk.type) {
      last.text += chunk.text ?? '';
      continue;
    }
    lines.push({ chunk, text: chunk.text ?? chunk.message ?? '' });
  }
  return lines;
}

function isTool(type: string): boolean {
  return type === 'tool_call' || type === 'tool_call_update';
}

function roleOf(line: ChatLine): ChatRole {
  const t = line.chunk.type;
  if (t === 'error') return 'error';
  if (t === 'user_text') return 'user';
  return 'agent';
}

/** Group lines into blocks, numbering each block's turn from `turn` (the user lines before them). */
export function chatBlocks(lines: ChatLine[], turn = 0): ChatBlock[] {
  const blocks: ChatBlock[] = [];
  for (const line of lines) {
    const role = roleOf(line);
    const queued = !!line.chunk.queued;
    const last = blocks[blocks.length - 1];
    if (last && last.role === role && role !== 'error' && !!last.queued === queued) {
      last.lines.push(line);
    } else {
      blocks.push({ role, lines: [line], turn, queued: queued || undefined });
    }
    if (line.chunk.type === 'user_text') turn++;
  }
  return blocks;
}

/**
 * Incremental transcript: lines and blocks for the list, and the latest
 * turn's state folded from every chunk, so a delta costs only the tip.
 */
export interface Transcript {
  lines: ChatLine[];
  blocks: ChatBlock[];
  answered: ReadonlySet<string>;
  turn: TurnState;
  /** The last stream id these chunks reach, `<epoch>:<n>`: where a reconnect resumes. */
  cursor: string | null;
}

export function emptyTranscript(): Transcript {
  return { lines: [], blocks: [], answered: new Set(), turn: emptyTurn(), cursor: null };
}

/** Full rebuild (a stream `reset`), up to `cursor`. */
export function replaceTranscript(chunks: ChatChunk[], cursor: string | null = null): Transcript {
  const answered = new Set(
    chunks.filter((c) => c.type === 'permission_answered' && c.request_id).map((c) => c.request_id as string),
  );
  const lines = chatLines(chunks);
  return { lines, blocks: chatBlocks(lines), answered, turn: chunks.reduce(stepTurn, emptyTurn()), cursor };
}

/** Appends `chunks`; `cursor` is their last id, or null to keep the one the transcript has. */
export function applyChunks(state: Transcript, chunks: ChatChunk[], cursor: string | null = null): Transcript {
  let next = state;
  for (const chunk of chunks) next = applyChunk(next, chunk);
  return cursor === null || next.cursor === cursor ? next : { ...next, cursor };
}

/**
 * Append one chunk, updating only the tip of lines/blocks when possible so
 * earlier row identities stay stable for Solid `<For>`.
 */
export function applyChunk(state: Transcript, chunk: ChatChunk): Transcript {
  const turn = stepTurn(state.turn, chunk);

  if (chunk.type === 'permission_answered') {
    const answered = new Set(state.answered);
    if (chunk.request_id) answered.add(chunk.request_id);
    const lines = state.lines.filter(
      (line) => !(line.chunk.type === 'permission' && line.chunk.request_id === chunk.request_id),
    );
    if (lines.length === state.lines.length) {
      return { lines: state.lines, blocks: state.blocks, answered, turn, cursor: state.cursor };
    }
    return { lines, blocks: chatBlocks(lines), answered, turn, cursor: state.cursor };
  }

  if (chunk.type === 'permission' && chunk.request_id && state.answered.has(chunk.request_id)) {
    return { ...state, turn };
  }

  // Thinking stays on the wire / JSONL only (same as chatLines).
  if (chunk.type === 'thought_delta') {
    return { ...state, turn };
  }

  if (isTool(chunk.type)) {
    return applyToolChunk(state, turn, chunk);
  }

  const last = state.lines[state.lines.length - 1];
  if (chunk.type === 'text_delta' && last?.chunk.type === 'text_delta') {
    const line: ChatLine = { chunk: last.chunk, text: last.text + (chunk.text ?? '') };
    return replaceLineAt(state, turn, state.lines.length - 1, line);
  }

  const line: ChatLine = { chunk, text: chunk.text ?? chunk.message ?? '' };
  return appendLine(state, turn, line);
}

function applyToolChunk(state: Transcript, turn: TurnState, chunk: ChatChunk): Transcript {
  const id = toolCallId(chunk.tool_call);
  if (id) {
    const idx = state.lines.findLastIndex((line) => isTool(line.chunk.type) && toolCallId(line.chunk.tool_call) === id);
    if (idx >= 0) {
      const prior = state.lines[idx]!;
      const line: ChatLine = {
        chunk: {
          ...prior.chunk,
          type: 'tool_call',
          tool_call: mergeToolCall(prior.chunk.tool_call, chunk.tool_call),
        },
        text: '',
      };
      return replaceLineAt(state, turn, idx, line);
    }
  }
  return appendLine(state, turn, { chunk: { ...chunk, type: 'tool_call' }, text: '' });
}

function appendLine(state: Transcript, turn: TurnState, line: ChatLine): Transcript {
  const lines = state.lines.concat(line);
  const role = roleOf(line);
  const queued = !!line.chunk.queued;
  const last = state.blocks[state.blocks.length - 1];
  if (last && last.role === role && role !== 'error' && !!last.queued === queued) {
    const block: ChatBlock = { ...last, lines: last.lines.concat(line) };
    return {
      lines,
      blocks: state.blocks.slice(0, -1).concat(block),
      answered: state.answered,
      turn,
      cursor: state.cursor,
    };
  }
  // The new block's turn: the user lines before it, which the turn state
  // counts as one thoughts entry each after the first.
  const block: ChatBlock = { role, lines: [line], turn: state.turn.thoughts.length - 1, queued: queued || undefined };
  return { lines, blocks: state.blocks.concat(block), answered: state.answered, turn, cursor: state.cursor };
}

function replaceLineAt(state: Transcript, turn: TurnState, index: number, line: ChatLine): Transcript {
  const lines = state.lines.slice();
  lines[index] = line;
  // The streaming line is the last line of the last block: no search.
  let blockIndex = state.lines.length - 1 === index ? state.blocks.length - 1 : -1;
  let lineInBlock = blockIndex >= 0 ? state.blocks[blockIndex]!.lines.length - 1 : -1;
  // Otherwise (a tool update further back), find the block that owns it.
  for (let b = 0, at = 0; blockIndex < 0 && b < state.blocks.length; b++) {
    const block = state.blocks[b]!;
    if (index < at + block.lines.length) {
      blockIndex = b;
      lineInBlock = index - at;
    }
    at += block.lines.length;
  }
  if (blockIndex < 0) {
    return { lines, blocks: chatBlocks(lines), answered: state.answered, turn, cursor: state.cursor };
  }
  const prev = state.blocks[blockIndex]!;
  const blockLines = prev.lines.slice();
  blockLines[lineInBlock] = line;
  const blocks = state.blocks.slice();
  blocks[blockIndex] = { ...prev, lines: blockLines };
  return { lines, blocks, answered: state.answered, turn, cursor: state.cursor };
}

/** Consecutive tool rows vs everything else, so the UI can fold tools into one "N operations" group. */
export type LineSegment = { kind: 'tools' | 'rest'; lines: ChatLine[] };

export function lineSegments(lines: ChatLine[]): LineSegment[] {
  const out: LineSegment[] = [];
  for (const line of lines) {
    const kind = isTool(line.chunk.type) ? 'tools' : 'rest';
    const last = out[out.length - 1];
    if (last?.kind === kind) {
      last.lines.push(line);
      continue;
    }
    out.push({ kind, lines: [line] });
  }
  return out;
}

/** The label of a folded run of tool calls: "1 operation", "3 operations". */
export function operationsLabel(count: number): string {
  return count === 1 ? '1 operation' : `${count} operations`;
}
