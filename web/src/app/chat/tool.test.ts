import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  elidedAt,
  fillStandIns,
  mergeToolCall,
  outputText,
  standInAts,
  toolCallId,
  toolDetail,
  toolGroupStatus,
  toolOpenable,
  toolSummary,
} from './tool.ts';

test('toolCallId reads ACP camelCase', () => {
  assert.equal(toolCallId({ toolCallId: 'tc-1' }), 'tc-1');
  assert.equal(toolCallId({ title: 'shell' }), null);
});

test('mergeToolCall takes the update title, status and content', () => {
  const merged = mergeToolCall(
    { toolCallId: 'tc-1', title: 'shell', status: 'pending' },
    {
      toolCallId: 'tc-1',
      title: 'ls -la',
      status: 'completed',
      content: [{ content: { text: 'out' } }],
    },
  ) as Record<string, unknown>;
  assert.equal(merged.title, 'ls -la');
  assert.equal(merged.status, 'completed');
  assert.deepEqual(merged.content, [{ content: { text: 'out' } }]);
});

// ACP: `content` on `tool_call_update` replaces the whole array.
test('mergeToolCall replaces content, so resent output shows once', () => {
  const merged = mergeToolCall(
    { toolCallId: 'tc-1', content: [{ content: { text: 'line 1' } }] },
    { toolCallId: 'tc-1', content: [{ content: { text: 'line 1' } }, { content: { text: 'line 2' } }] },
  );
  assert.equal(toolDetail(merged), 'line 1\nline 2');
});

test('mergeToolCall keeps content when the update carries none', () => {
  const merged = mergeToolCall(
    { toolCallId: 'tc-1', content: [{ content: { text: 'kept' } }] },
    { toolCallId: 'tc-1', status: 'completed' },
  );
  assert.equal(toolDetail(merged), 'kept');
});

test('mergeToolCall ignores empty title patches', () => {
  const merged = mergeToolCall({ title: 'shell' }, { title: '' }) as Record<string, unknown>;
  assert.equal(merged.title, 'shell');
});

test('toolSummary stays short; command is for the body', () => {
  assert.equal(toolSummary({ name: 'shell', title: 'ls -la /tmp', rawInput: { command: 'ls -la /tmp' } }), 'shell');
  assert.equal(toolSummary({ title: 'Read', name: 'Read' }), 'Read');
  assert.equal(toolSummary({ title: 'ls -la /tmp', rawInput: { command: 'ls -la /tmp' } }), 'Tool');
});

test('toolDetail shows command, cwd, and output', () => {
  assert.equal(
    toolDetail({
      title: 'shell',
      rawInput: { command: 'ls', cwd: '/tmp' },
      content: [{ content: { text: 'a\nb' } }],
    }),
    'ls\n\ncwd: /tmp\n\na\nb',
  );
});

test('toolGroupStatus: running while any call runs, then error if one failed', () => {
  const done = { status: 'completed' };
  const failed = { status: 'failed' };
  assert.equal(toolGroupStatus([done, done]), undefined);
  assert.equal(toolGroupStatus([done, { status: 'in_progress' }]), 'running');
  assert.equal(toolGroupStatus([{ status: 'pending' }]), 'running');
  assert.equal(toolGroupStatus([failed, { status: 'in_progress' }]), 'running');
  assert.equal(toolGroupStatus([done, failed]), 'error');
  assert.equal(toolGroupStatus([{ title: 'no status' }]), undefined);
});

const standIn = (at: string) => ({ tabsh_elided: { at } });

test('elidedAt reads a stand-in and nothing that merely looks like one', () => {
  assert.equal(elidedAt(standIn('e-1:7')), 'e-1:7');
  assert.equal(elidedAt({ tabsh_elided: { at: 'e-1:7' }, other: 1 }), null);
  assert.equal(elidedAt({ tabsh_elided: { at: 7 } }), null);
  assert.equal(elidedAt({ tabsh_elided: { at: '' } }), null);
  assert.equal(elidedAt({ tabsh_elided: 'e-1:7' }), null);
  assert.equal(elidedAt({ tabsh_elided: { at: 'e-1:7', extra: true } }), null);
  assert.equal(elidedAt([standIn('e-1:7')]), null);
  assert.equal(elidedAt('e-1:7'), null);
  assert.equal(elidedAt(null), null);
});

// X1.5: a stand-in is a field that is not output, and merges by key as any field.
test('a stand-in is not output, and merges like any other field', () => {
  const tool = { toolCallId: 't', rawInput: { command: 'ls' }, content: standIn('e-1:2'), rawOutput: standIn('e-1:2') };
  assert.equal(toolDetail(tool), 'ls');
  assert.equal(outputText(tool), null);
  const merged = mergeToolCall(tool, { toolCallId: 't', content: standIn('e-1:9') }) as Record<string, unknown>;
  assert.deepEqual(merged.content, standIn('e-1:9'));
  assert.deepEqual(merged.rawOutput, standIn('e-1:2'));
  assert.deepEqual(mergeToolCall(tool, { toolCallId: 't', content: [{ content: { text: 'x' } }] }), {
    ...tool,
    content: [{ content: { text: 'x' } }],
  });
});

// X2.2: the output rule as it was.
test('outputText: rawOutput text, else the text items of content, joined by newlines', () => {
  assert.equal(outputText({ rawOutput: 'raw', content: [{ content: { text: 'c' } }] }), 'raw');
  assert.equal(outputText({ rawOutput: '', content: [{ content: { text: 'c' } }] }), 'c');
  assert.equal(outputText({ rawOutput: { code: 1 }, content: [{ content: { text: 'c' } }] }), 'c');
  assert.equal(
    outputText({ content: [{ content: { text: 'a' } }, { text: 'b' }, { type: 'image', data: 'xx' }] }),
    'a\nb',
  );
  assert.equal(outputText({ content: [{ type: 'diff', path: 'a', newText: 'n' }] }), null);
  assert.equal(outputText({ content: 'not an array' }), null);
  assert.equal(outputText({}), null);
  assert.equal(outputText(null), null);
});

test('standInAts: each distinct position once, content and rawOutput alike', () => {
  assert.deepEqual(standInAts({ content: standIn('e-1:2') }), ['e-1:2']);
  assert.deepEqual(standInAts({ content: standIn('e-1:2'), rawOutput: standIn('e-1:2') }), ['e-1:2']);
  assert.deepEqual(standInAts({ content: standIn('e-1:2'), rawOutput: standIn('e-1:5') }), ['e-1:2', 'e-1:5']);
  assert.deepEqual(standInAts({ content: standIn('e-1:2'), rawOutput: 'inline' }), ['e-1:2']);
  assert.deepEqual(standInAts({ content: [{ content: { text: 'x' } }] }), []);
  assert.deepEqual(standInAts(undefined), []);
});

// X2.1: the answers go back into the row's fields, and the output rule runs.
test('fillStandIns puts each answer back into the field that named it', () => {
  const tool = { title: 'Read', content: standIn('e-1:2'), rawOutput: standIn('e-1:5') };
  const filled = fillStandIns(tool, {
    'e-1:2': { content: [{ content: { text: 'from two' } }], rawOutput: 'older raw' },
    'e-1:5': { rawOutput: 'from five' },
  }) as Record<string, unknown>;
  assert.deepEqual(filled.content, [{ content: { text: 'from two' } }]);
  assert.equal(filled.rawOutput, 'from five', 'a field takes the answer of its own stand-in');
  assert.equal(filled.title, 'Read');
  // An answer not here yet leaves its stand-in; one that lacks the field clears it.
  const part = fillStandIns(tool, { 'e-1:5': {} }) as Record<string, unknown>;
  assert.deepEqual(part.content, standIn('e-1:2'));
  assert.equal(part.rawOutput, undefined);
  // A field that is already inline is never overwritten by an answer's older one.
  const mixed = { content: [{ content: { text: 'newer inline' } }], rawOutput: standIn('e-1:5') };
  const kept = fillStandIns(mixed, {
    'e-1:5': { content: [{ content: { text: 'older' } }], rawOutput: 'raw' },
  }) as Record<string, unknown>;
  assert.deepEqual(kept.content, [{ content: { text: 'newer inline' } }]);
  assert.equal(kept.rawOutput, 'raw');
  assert.deepEqual(fillStandIns({ title: 'x' }, {}), { title: 'x' });
  assert.equal(fillStandIns(null, { 'e-1:2': {} }), null);
});

// X2.3: a row with a stand-in opens even when its output has no text.
test('toolOpenable: a command, an output, or a stand-in', () => {
  assert.equal(toolOpenable({ title: 'x' }), false);
  assert.equal(toolOpenable({ content: [{ type: 'diff' }] }), false);
  assert.equal(toolOpenable({ content: standIn('e-1:2') }), true);
  assert.equal(toolOpenable({ rawOutput: standIn('e-1:2') }), true);
  assert.equal(toolOpenable({ rawInput: { command: 'ls' } }), true);
  assert.equal(toolOpenable({ content: [{ content: { text: 'out' } }] }), true);
});

// X2.1: while it waits, or with nothing to show, the body keeps the command and cwd.
test('toolDetail appends a note after the command and cwd', () => {
  const tool = { rawInput: { command: 'ls', cwd: '/tmp' }, content: standIn('e-1:2') };
  assert.equal(toolDetail(tool, 'Loading output…'), 'ls\n\ncwd: /tmp\n\nLoading output…');
  assert.equal(toolDetail({ content: standIn('e-1:2') }, 'No output.'), 'No output.');
});
