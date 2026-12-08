// SSE frames from GET /api/sessions/{id}/chat/stream: one UiChunk per data
// line with its `<epoch>:<n>` id, comments for keep-alives, and `event: reset`
// before a full replay. These fail if a frame is dropped, an id or a reset
// is lost, or an error stays silent.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type ChatChunk, errorNotice, failureText, feedSse, postFailure, settingFailure } from './client.ts';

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
