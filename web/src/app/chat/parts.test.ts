import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChatChunk } from './client.ts';
import {
  applyChunk,
  applyChunks,
  chatBlocks,
  chatLines,
  emptyTranscript,
  lineSegments,
  operationsLabel,
  replaceTranscript,
  type Transcript,
} from './thread.ts';

function lines(...chunks: ChatChunk[]) {
  return chatLines(chunks);
}

test('chatBlocks groups agent lines under one block, user alone', () => {
  const grouped = chatBlocks(
    lines(
      { type: 'user_text', text: 'hi' },
      { type: 'thought_delta', text: 'think' },
      { type: 'text_delta', text: 'hello' },
      { type: 'tool_call', tool_call: { title: 'Read' } },
      { type: 'user_text', text: 'more' },
    ),
  );
  assert.equal(grouped.length, 3);
  assert.equal(grouped[0]?.role, 'user');
  assert.equal(grouped[0]?.lines.length, 1);
  assert.equal(grouped[1]?.role, 'agent');
  // thought_delta is dropped from the transcript
  assert.equal(grouped[1]?.lines.length, 2);
  assert.equal(grouped[2]?.role, 'user');
});

test('thought_delta lines are omitted', () => {
  const out = chatLines([
    { type: 'thought_delta', text: 'secret' },
    { type: 'text_delta', text: 'hello' },
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0]?.chunk.type, 'text_delta');
});

test('answered permissions are omitted across reload', () => {
  const out = chatLines([
    {
      type: 'permission',
      request_id: '1',
      tool_call: { title: 'Delete a' },
    },
    {
      type: 'permission',
      request_id: '2',
      tool_call: { title: 'Delete b' },
    },
    { type: 'permission_answered', request_id: '1', allow: true },
    { type: 'text_delta', text: 'ok' },
  ]);
  assert.deepEqual(
    out.map((l) => [l.chunk.type, l.chunk.request_id ?? l.text]),
    [
      ['permission', '2'],
      ['text_delta', 'ok'],
    ],
  );
});

test('queued user lines stay in their own block', () => {
  const grouped = chatBlocks(
    chatLines([
      { type: 'user_text', text: 'sent' },
      { type: 'user_text', text: 'later', queued: true },
    ]),
  );
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0]?.queued, undefined);
  assert.equal(grouped[1]?.queued, true);
});

test('errors are their own block', () => {
  const grouped = chatBlocks(lines({ type: 'error', message: 'boom' }, { type: 'text_delta', text: 'ok' }));
  assert.equal(grouped[0]?.role, 'error');
  assert.equal(grouped[1]?.role, 'agent');
});

test('tool_call updates with the same id fold into one line', () => {
  const grouped = chatLines([
    { type: 'tool_call', tool_call: { toolCallId: 'tc-1', title: 'shell' } },
    { type: 'tool_call_update', tool_call: { toolCallId: 'tc-1', title: 'ls -la', status: 'completed' } },
    { type: 'tool_call', tool_call: { toolCallId: 'tc-2', title: 'Read' } },
  ]);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0]?.chunk.type, 'tool_call');
  const first = grouped[0]!.chunk.tool_call as { title?: string };
  const second = grouped[1]!.chunk.tool_call as { title?: string };
  assert.equal(first.title, 'ls -la');
  assert.equal(second.title, 'Read');
});

test('lineSegments folds consecutive tools and splits on text', () => {
  const segs = lineSegments(
    lines(
      { type: 'text_delta', text: 'hi' },
      { type: 'tool_call', tool_call: { title: 'Read' } },
      { type: 'tool_call', tool_call: { title: 'grep' } },
      { type: 'text_delta', text: 'done' },
      { type: 'tool_call', tool_call: { title: 'Write' } },
    ),
  );
  assert.deepEqual(
    segs.map((s) => [s.kind, s.lines.length]),
    [
      ['rest', 1],
      ['tools', 2],
      ['rest', 1],
      ['tools', 1],
    ],
  );
});

test('lineSegments gives each run of tool calls between text its own group', () => {
  const segs = lineSegments(
    lines(
      { type: 'tool_call', tool_call: { toolCallId: 'a', title: 'Read' } },
      { type: 'tool_call', tool_call: { toolCallId: 'b', title: 'grep' } },
      { type: 'tool_call', tool_call: { toolCallId: 'c', title: 'ls' } },
      { type: 'text_delta', text: 'between' },
      { type: 'tool_call', tool_call: { toolCallId: 'd', title: 'Write' } },
    ),
  );
  const groups = segs.filter((s) => s.kind === 'tools').map((s) => operationsLabel(s.lines.length));
  assert.deepEqual(groups, ['3 operations', '1 operation']);
});

test('lineSegments keeps a call and its update as one operation', () => {
  const segs = lineSegments(
    lines(
      { type: 'tool_call', tool_call: { toolCallId: 'a', title: 'Read', status: 'in_progress' } },
      { type: 'tool_call_update', tool_call: { toolCallId: 'a', status: 'completed' } },
    ),
  );
  assert.deepEqual(
    segs.map((s) => [s.kind, s.lines.length]),
    [['tools', 1]],
  );
});

test('operationsLabel counts calls, singular for one', () => {
  assert.equal(operationsLabel(1), '1 operation');
  assert.equal(operationsLabel(2), '2 operations');
  assert.equal(operationsLabel(3), '3 operations');
});

test('applyChunk matches a full rebuild across a mixed stream', () => {
  const chunks: ChatChunk[] = [
    { type: 'user_text', text: 'hi' },
    { type: 'thought_delta', text: 'secret' },
    { type: 'text_delta', text: 'Hel' },
    { type: 'text_delta', text: 'lo' },
    { type: 'tool_call', tool_call: { toolCallId: 't1', title: 'Read' } },
    { type: 'tool_call_update', tool_call: { toolCallId: 't1', status: 'completed' } },
    { type: 'turn_end' },
  ];
  let state = emptyTranscript();
  for (const chunk of chunks) state = applyChunk(state, chunk);
  const full = replaceTranscript(chunks);
  assert.deepEqual(
    state.blocks.map((b) => [b.role, b.lines.map((l) => [l.chunk.type, l.text])]),
    full.blocks.map((b) => [b.role, b.lines.map((l) => [l.chunk.type, l.text])]),
  );
  assert.deepEqual(state.turn, full.turn);
});

test('applyChunk keeps earlier block identity while text grows', () => {
  let state = applyChunks(emptyTranscript(), [
    { type: 'user_text', text: 'hi' },
    { type: 'text_delta', text: 'Hel' },
  ]);
  const user = state.blocks[0];
  const agent = state.blocks[1];
  state = applyChunk(state, { type: 'text_delta', text: 'lo' });
  assert.equal(state.blocks[0], user);
  assert.notEqual(state.blocks[1], agent);
  assert.equal(state.blocks[1]?.lines[0]?.text, 'Hello');
});

test('applyChunk removes a permission row once it is answered', () => {
  const chunks: ChatChunk[] = [
    { type: 'permission', request_id: '1', tool_call: { title: 'Delete' } },
    { type: 'text_delta', text: 'ok' },
  ];
  let state = applyChunks(emptyTranscript(), chunks);
  assert.equal(
    state.blocks.some((b) => b.lines.some((l) => l.chunk.type === 'permission')),
    true,
  );
  const answer: ChatChunk = { type: 'permission_answered', request_id: '1', allow: true };
  state = applyChunk(state, answer);
  assert.equal(
    state.blocks.some((b) => b.lines.some((l) => l.chunk.type === 'permission')),
    false,
  );
  assert.equal(replaceTranscript([...chunks, answer]).blocks.length, state.blocks.length);
});

// F3.5: the panel used to number each block's turn by counting user lines
// over every block on each flush (`turnStarts`); the reference.
function turnStarts(state: Transcript): number[] {
  let n = 0;
  return state.blocks.map((b) => {
    const at = n;
    n += b.lines.filter((l) => l.chunk.type === 'user_text').length;
    return at;
  });
}

// Turn state as a full rescan of every chunk, the way the panel computed it
// before the fold: the independent reference.
function scanTurn(chunks: ChatChunk[]) {
  let open = false;
  let sawAgent = false;
  let ended = 0;
  const thoughts = [''];
  for (const c of chunks) {
    if (c.type === 'user_text') {
      [open, sawAgent] = [true, false];
      thoughts.push('');
    } else if (c.type === 'turn_end' || c.type === 'error') {
      [open, sawAgent] = [false, false];
      ended++;
    } else if (c.type === 'thought_delta') thoughts[thoughts.length - 1] += c.text ?? '';
    else if (open && ['text_delta', 'tool_call', 'tool_call_update', 'plan', 'permission'].includes(c.type)) {
      sawAgent = true;
    }
  }
  return { open, sawAgent, thoughts, ended };
}

// Every chunk kind: turns that end, fail, use tools, ask permission, think.
const MIXED: ChatChunk[] = [
  { type: 'thought_delta', text: 'launch' },
  { type: 'text_delta', text: 'ready' },
  { type: 'user_text', text: 'one' },
  { type: 'thought_delta', text: 'hm' },
  { type: 'text_delta', text: 'Hel' },
  { type: 'text_delta', text: 'lo' },
  { type: 'tool_call', tool_call: { toolCallId: 't1', title: 'Read' } },
  { type: 'tool_call', tool_call: { toolCallId: 't2', title: 'Grep' } },
  { type: 'tool_call_update', tool_call: { toolCallId: 't1', status: 'completed' } },
  { type: 'plan', entries: [] },
  { type: 'permission', request_id: 'p1', tool_call: { title: 'Delete' } },
  { type: 'permission_answered', request_id: 'p1', allow: true },
  { type: 'text_delta', text: 'done' },
  { type: 'turn_end' },
  { type: 'user_text', text: 'two' },
  { type: 'user_text', text: 'three' },
  { type: 'error', message: 'boom' },
  { type: 'text_delta', text: 'after' },
  { type: 'user_text', text: 'four' },
  { type: 'permission', request_id: 'p2', tool_call: { title: 'Write' } },
  { type: 'text_delta', text: 'waiting' },
];

test('block turns and turn state match a full rescan at every prefix', () => {
  let state = emptyTranscript();
  for (let n = 1; n <= MIXED.length; n++) {
    state = applyChunk(state, MIXED[n - 1]!);
    const prefix = MIXED.slice(0, n);
    assert.deepEqual(
      state.blocks.map((b) => b.turn),
      turnStarts(state),
      `turns after ${n}`,
    );
    assert.deepEqual(state.turn, scanTurn(prefix), `turn state after ${n}`);
    const full = replaceTranscript(prefix);
    assert.deepEqual(
      full.blocks.map((b) => b.turn),
      turnStarts(full),
      `full turns after ${n}`,
    );
    assert.deepEqual(
      state.blocks.map((b) => [b.role, b.turn, b.lines.map((l) => [l.chunk.type, l.text])]),
      full.blocks.map((b) => [b.role, b.turn, b.lines.map((l) => [l.chunk.type, l.text])]),
      `blocks after ${n}`,
    );
  }
});

function longThread(turns: number): ChatChunk[] {
  const chunks: ChatChunk[] = [];
  for (let n = 1; n <= turns; n++) {
    chunks.push({ type: 'user_text', text: `prompt ${n}` });
    chunks.push({ type: 'thought_delta', text: `thinking ${n}` });
    chunks.push({ type: 'tool_call', tool_call: { toolCallId: `t${n}`, title: 'Read' } });
    chunks.push({ type: 'text_delta', text: `reply ${n}` });
    chunks.push({ type: 'turn_end' });
  }
  return chunks;
}

test('a delta at the end of a 500-turn thread leaves every block but the tip as it was', () => {
  const before = applyChunks(replaceTranscript(longThread(500)), [
    { type: 'user_text', text: 'last' },
    { type: 'text_delta', text: 'Hel' },
  ]);
  const after = applyChunk(before, { type: 'text_delta', text: 'lo' });
  assert.equal(after.blocks.length, before.blocks.length);
  for (let i = 0; i < before.blocks.length - 1; i++) assert.equal(after.blocks[i], before.blocks[i], `block ${i}`);
  assert.notEqual(after.blocks.at(-1), before.blocks.at(-1));
  assert.equal(after.blocks.at(-1)?.lines.at(-1)?.text, 'Hello');
  assert.equal(after.blocks.at(-1)?.turn, 501);
  assert.equal(after.turn.thoughts, before.turn.thoughts);
  assert.equal(after.turn, before.turn);
});

test('a tool update earlier in the tip block replaces only the tip block', () => {
  const before = applyChunks(replaceTranscript(longThread(3)), [
    { type: 'user_text', text: 'last' },
    { type: 'tool_call', tool_call: { toolCallId: 'x', title: 'Read' } },
    { type: 'text_delta', text: 'between' },
  ]);
  const after = applyChunk(before, { type: 'tool_call_update', tool_call: { toolCallId: 'x', status: 'completed' } });
  const changed = after.blocks.flatMap((b, i) => (b === before.blocks[i] ? [] : [i]));
  assert.deepEqual(changed, [after.blocks.length - 1]);
  const tool = after.blocks.at(-1)?.lines[0]?.chunk.tool_call as { status?: string } | undefined;
  assert.equal(tool?.status, 'completed');
});
