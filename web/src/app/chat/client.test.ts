// SSE frames from GET /api/sessions/{id}/chat/stream: one UiChunk per data
// line with its `<epoch>:<n>` id, comments for keep-alives, and `event: reset`
// before a full replay. These fail if a frame is dropped, an id or a reset
// is lost, or an error stays silent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  type ChatChunk,
  errorNotice,
  failureText,
  feedSse,
  postFailure,
  settingFailure,
  toolOutputFields,
  toolOutputPath,
} from './client.ts';
import { applyChunks, emptyTranscript } from './thread.ts';
import { outputText, standInAts } from './tool.ts';

const chunks = (fed: ReturnType<typeof feedSse>): ChatChunk[] =>
  fed.events.flatMap((e) => (e.kind === 'chunk' ? [e.chunk] : []));

test('feedSse reads a text_delta, skips a keep-alive, and holds a split frame', () => {
  const head = ': keep-alive\n\ndata: {"type":"text_delta","session_id":"s1","text":"h';
  const first = feedSse('', head);
  assert.deepEqual(first.events, []);
  assert.match(first.rest, /text_delta/);

  const second = feedSse(first.rest, 'i"}\n\n');
  assert.deepEqual(chunks(second), [{ type: 'text_delta', session_id: 's1', text: 'hi' }]);
  assert.equal(second.rest, '');
});

test('feedSse skips a data line that is not JSON and keeps the next chunk', () => {
  const fed = feedSse('', 'data: not-json\n\ndata: {"type":"text_delta","session_id":"s","text":"ok"}\n\n');
  assert.deepEqual(chunks(fed), [{ type: 'text_delta', session_id: 's', text: 'ok' }]);
});

test('errorNotice reads an ACP JSON-RPC error as its message', () => {
  const raw = 'ACP error: {"code":-32000,"data":"no auth method id provided","message":"Authentication required"}';
  const note = errorNotice(raw);
  assert.equal(note.text, 'Authentication required');
  assert.match(note.hint ?? '', /CLI/);
  assert.equal(errorNotice('ACP error: not json').text, 'ACP error: not json');
  assert.equal(errorNotice('not logged in').text, 'not logged in');
});

test('feedSse turns spawn and auth stream events into inline errors', () => {
  const spawn = feedSse(
    '',
    'event: error\ndata: {"message":"failed to spawn ACP agent `cursor-agent`: No such file or directory"}\n\n',
  );
  assert.equal(chunks(spawn).length, 1);
  assert.equal(chunks(spawn)[0]?.type, 'error');
  assert.equal(chunks(spawn)[0]?.message, 'failed to spawn ACP agent `cursor-agent`: No such file or directory');
  assert.match(errorNotice(chunks(spawn)[0]?.message ?? '').hint ?? '', /TUI/);

  const auth = feedSse('', 'data: {"type":"error","session_id":"s","message":"not logged in"}\n\n');
  assert.equal(chunks(auth)[0]?.type, 'error');
  assert.equal(chunks(auth)[0]?.message, 'not logged in');
  assert.match(errorNotice(chunks(auth)[0]?.message ?? '').hint ?? '', /CLI/);
});

test('feedSse returns each chunk with its id, and null for the launch failure', () => {
  const fed = feedSse(
    '',
    'id: b1-0:7\ndata: {"type":"text_delta","session_id":"s","text":"yo"}\n\n' +
      'data: {"type":"error","message":"failed to spawn"}\n\n',
  );
  assert.deepEqual(fed.events, [
    { kind: 'chunk', id: 'b1-0:7', chunk: { type: 'text_delta', session_id: 's', text: 'yo' } },
    { kind: 'chunk', id: null, chunk: { type: 'error', message: 'failed to spawn' } },
  ]);
});

test('feedSse reads event: reset with the history length it announces', () => {
  const fed = feedSse('', 'event: reset\ndata: {"n":3}\n\nid: b1-0:1\ndata: {"type":"turn_end"}\n\n');
  assert.deepEqual(fed.events, [
    { kind: 'reset', n: 3 },
    { kind: 'chunk', id: 'b1-0:1', chunk: { type: 'turn_end' } },
  ]);
  // A reset without a count is still a reset: it replaces at once.
  assert.deepEqual(feedSse('', 'event: reset\ndata: {}\n\n').events, [{ kind: 'reset', n: 0 }]);
});

test('feedSse keeps the id of a history chunk it cannot read', () => {
  const fed = feedSse(
    '',
    'id: b1-0:2\ndata: {"type":"from_a_newer_daemon"}\n\n' +
      'id: b1-0:3\ndata: not-json\n\n' +
      'data: {"type":"from_a_newer_daemon"}\n\n',
  );
  assert.deepEqual(fed.events, [
    { kind: 'skip', id: 'b1-0:2' },
    { kind: 'skip', id: 'b1-0:3' },
  ]);
});

test('postFailure tells the user when the agent failed to start', () => {
  assert.match(postFailure(502), /TUI/);
  assert.match(postFailure(409), /terminal/i);
});

test('failureText keeps the daemon spawn string and the 409 copy', () => {
  const raw = 'failed to spawn ACP agent `cursor-agent`: No such file or directory';
  assert.equal(failureText(502, JSON.stringify({ message: raw })), raw);
  assert.match(errorNotice(failureText(502, JSON.stringify({ message: raw }))).hint ?? '', /TUI/);
  assert.match(failureText(409, JSON.stringify({ message: 'a PTY is live for session x' })), /terminal/i);
  assert.match(failureText(502, ''), /TUI/);
});

// A setting refused because a turn is open is a 409 that says so; any other
// 409 on a chat route is the terminal claim, whose copy the page owns.
test('settingFailure shows the daemon reason for a turn-open 409, and the usual copy otherwise', () => {
  const reason = 'Wait for the current turn to finish before changing the setting.';
  assert.equal(settingFailure(409, JSON.stringify({ message: reason })), reason);
  assert.equal(settingFailure(409, ''), postFailure(409));
  assert.equal(settingFailure(409, '{"message":"  "}'), postFailure(409));
  assert.equal(settingFailure(400, JSON.stringify({ message: 'Unknown setting: x' })), 'Unknown setting: x');
  assert.equal(settingFailure(502, ''), failureText(502, ''));
});

// X2.1: one request per `at`, for the card in the path; the id and `at` are encoded.
test('toolOutputPath asks the card for one position', () => {
  assert.equal(toolOutputPath('card-1', '7f3a-2:1042'), '/api/sessions/card-1/chat/output?at=7f3a-2%3A1042');
  assert.equal(toolOutputPath('a/b', 'x&y=1'), '/api/sessions/a%2Fb/chat/output?at=x%26y%3D1');
});

// X2.6: the answer holds only `content` and `rawOutput`, whichever were recorded.
test('toolOutputFields keeps only the output fields of an answer', () => {
  assert.deepEqual(toolOutputFields({ content: [1], rawOutput: 'r', extra: 'x' }), { content: [1], rawOutput: 'r' });
  assert.deepEqual(toolOutputFields({ rawOutput: 'r' }), { rawOutput: 'r' });
  assert.deepEqual(toolOutputFields({}), {});
  assert.deepEqual(toolOutputFields({ content: null }), {});
  assert.throws(() => toolOutputFields(null));
  assert.throws(() => toolOutputFields([]));
  assert.throws(() => toolOutputFields('text'));
});

// X3.3: a stream that dropped and came back is sent what it missed as a
// replay. The row held that field inline, so the stand-in replaces it: the row
// has output to fetch, and holds no old text beside it.
test('a resumed stream whose missed chunks are stand-ins replaces the inline field of an open row', () => {
  const live = feedSse(
    '',
    'id: e-1:2\ndata: {"type":"tool_call","session_id":"s","tool_call":{"toolCallId":"t","title":"Run","status":"in_progress","content":[{"type":"content","content":{"type":"text","text":"first text"}}]}}\n\n',
  );
  const before = applyChunks(emptyTranscript(), chunks(live), 'e-1:2');
  assert.equal(outputText(before.lines[0]!.chunk.tool_call), 'first text');
  assert.deepEqual(standInAts(before.lines[0]!.chunk.tool_call), []);

  const resumed = feedSse(
    '',
    'id: e-1:3\ndata: {"type":"tool_call_update","session_id":"s","tool_call":{"toolCallId":"t","status":"completed","content":{"tabsh_elided":{"at":"e-1:3"}}}}\n\n',
  );
  const after = applyChunks(before, chunks(resumed), 'e-1:3');
  const row = after.lines[0]!.chunk.tool_call;
  assert.deepEqual(standInAts(row), ['e-1:3']);
  assert.equal(outputText(row), null, 'the first text is gone, not shown beside the new');
  assert.equal(after.lines.length, 1, 'one row, merged');
});
