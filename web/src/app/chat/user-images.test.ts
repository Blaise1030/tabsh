import assert from 'node:assert/strict';
import { test } from 'node:test';
import { splitAttachedImages, userMessageRows } from './user-images.ts';

test('splitAttachedImages pulls trailing image paths after the prompt', () => {
  const { body, images } = splitAttachedImages('look\n\n/Users/me/.tabsh/uploads/a.png\n/tmp/b.jpg');
  assert.equal(body, 'look');
  assert.deepEqual(images, ['/Users/me/.tabsh/uploads/a.png', '/tmp/b.jpg']);
});

test('splitAttachedImages leaves non-image paths in the body', () => {
  const { body, images } = splitAttachedImages('see /Users/me/src/main.rs');
  assert.equal(body, 'see /Users/me/src/main.rs');
  assert.deepEqual(images, []);
});

test('splitAttachedImages handles image-only messages', () => {
  const { body, images } = splitAttachedImages('/Users/me/.tabsh/uploads/shot.png');
  assert.equal(body, '');
  assert.deepEqual(images, ['/Users/me/.tabsh/uploads/shot.png']);
});

// Each attached image is its own chat-list row after the text body.
test('userMessageRows puts text then one row per image', () => {
  assert.deepEqual(userMessageRows('fix this\n\n/a.png\n/b.jpg'), [
    { kind: 'text', text: 'fix this' },
    { kind: 'image', path: '/a.png' },
    { kind: 'image', path: '/b.jpg' },
  ]);
  assert.deepEqual(userMessageRows('/only.png'), [{ kind: 'image', path: '/only.png' }]);
  assert.deepEqual(userMessageRows('just text'), [{ kind: 'text', text: 'just text' }]);
});
