// Enter in the composer: what it does, and that an IME composition keeps it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { composerKey } from './composer-keys.ts';

const enter = { key: 'Enter', shiftKey: false, metaKey: false, ctrlKey: false, isComposing: false, keyCode: 13 };

test('Enter sends, Shift+Enter is a newline, other keys do nothing', () => {
  assert.equal(composerKey(enter, false), 'send');
  assert.equal(composerKey({ ...enter, shiftKey: true }, false), null);
  assert.equal(composerKey({ ...enter, key: 'a', keyCode: 65 }, false), null);
});

test('while busy, ⌘Enter or Ctrl+Enter steers and plain Enter queues', () => {
  assert.equal(composerKey({ ...enter, metaKey: true }, true), 'steer');
  assert.equal(composerKey({ ...enter, ctrlKey: true }, true), 'steer');
  assert.equal(composerKey(enter, true), 'send');
});

test('Enter during an IME composition neither sends nor steers', () => {
  assert.equal(composerKey({ ...enter, isComposing: true }, false), null);
  assert.equal(composerKey({ ...enter, isComposing: true, metaKey: true }, true), null);
  // Safari reports the composition's Enter as keyCode 229, isComposing false.
  assert.equal(composerKey({ ...enter, keyCode: 229 }, false), null);
});
