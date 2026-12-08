// What Copy on an agent reply puts on the clipboard.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChatChunk } from './client.ts';
import { replyText } from './copy.ts';
import { chatLines } from './thread.ts';

const reply = (...chunks: ChatChunk[]) => replyText(chatLines(chunks));

test("a reply's copy is its text, without tools, plans or permissions", () => {
  assert.equal(
    reply(
      { type: 'text_delta', text: 'First part.' },
      { type: 'tool_call', tool_call: { toolCallId: 't1', title: 'Read' } },
      { type: 'text_delta', text: '```js\nlet x = 1;\n```' },
      { type: 'permission', request_id: '1', tool_call: { title: 'Fake tool' } },
      { type: 'plan', entries: [] },
    ),
    'First part.\n\n```js\nlet x = 1;\n```',
  );
});

test('streamed pieces of one text run copy as one, with no break between them', () => {
  assert.equal(reply({ type: 'text_delta', text: 'Hel' }, { type: 'text_delta', text: 'lo' }), 'Hello');
});

test('a reply with no text has nothing to copy', () => {
  assert.equal(reply({ type: 'tool_call', tool_call: { title: 'Read' } }, { type: 'text_delta', text: '  ' }), '');
  assert.equal(reply(), '');
});

test('a text run that starts with an indented code block keeps its indent', () => {
  assert.equal(
    reply(
      { type: 'tool_call', tool_call: { toolCallId: 't1', title: 'Read' } },
      { type: 'text_delta', text: '\n    let x = 1;\n' },
    ),
    '    let x = 1;',
  );
});
