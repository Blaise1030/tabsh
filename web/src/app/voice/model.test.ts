// The pure rules of voice input: whether the page can dictate at all, what the
// mic button's tooltip says, how the recognizer's results become one text, and
// which recognizer errors the user is told about.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { errorMessage, joinResults, micTitle, voiceSupport } from './model.ts';

test('F1.7 a browser without speech recognition is unsupported, and the mic says so', () => {
  assert.equal(voiceSupport({ secure: true, recognizer: false }), 'unsupported');
  assert.equal(micTitle('unsupported', false), "Voice input isn't supported in this browser");
});

test('F1.8 a page that is not a secure context is insecure, even with a recognizer, and the mic says so', () => {
  assert.equal(voiceSupport({ secure: false, recognizer: true }), 'insecure');
  assert.equal(voiceSupport({ secure: false, recognizer: false }), 'insecure');
  assert.equal(micTitle('insecure', false), 'Voice input needs localhost or HTTPS');
});

test('a secure page with a recognizer can dictate; the idle tooltip names where audio goes', () => {
  assert.equal(voiceSupport({ secure: true, recognizer: true }), 'ok');
  assert.equal(micTitle('ok', false), "Dictate: audio goes to your browser's speech service");
  assert.equal(micTitle('ok', true), 'Stop dictation');
});

test('F1.9 a refused microphone is reported; no speech and an abort are not', () => {
  assert.equal(errorMessage('not-allowed'), 'Microphone access was blocked');
  assert.equal(errorMessage('service-not-allowed'), 'Microphone access was blocked');
  assert.equal(errorMessage('no-speech'), null);
  assert.equal(errorMessage('aborted'), null);
});

test('any other recognizer error is reported, not swallowed', () => {
  assert.match(errorMessage('network') ?? '', /speech service/);
  assert.match(errorMessage('audio-capture') ?? '', /microphone/i);
  assert.match(errorMessage('something-new') ?? '', /something-new/);
});

test('the final segments join into one trimmed text', () => {
  assert.equal(joinResults(['run the', ' tests ']), 'run the tests');
  assert.equal(joinResults([' hello']), 'hello');
  assert.equal(joinResults([]), '');
  assert.equal(joinResults(['', '  ']), '');
});
