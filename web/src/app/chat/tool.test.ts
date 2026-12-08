import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeToolCall, toolCallId, toolDetail, toolGroupStatus, toolSummary } from './tool.ts';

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
