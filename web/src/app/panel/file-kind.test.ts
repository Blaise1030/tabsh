import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileKind } from './file-kind.ts';

test('fileKind reads the extension of the name, not of a folder', () => {
  assert.equal(fileKind('README.md'), 'text');
  assert.equal(fileKind('src/app/panel/panel.tsx'), 'code');
  assert.equal(fileKind('Cargo.lock'), 'data');
  assert.equal(fileKind('docs/shot.PNG'), 'image');
  assert.equal(fileKind('v1.2/LICENSE'), 'file');
  assert.equal(fileKind('.gitattributes'), 'file');
  assert.equal(fileKind('Dockerfile'), 'code');
  assert.equal(fileKind('notes.unknownext'), 'file');
});
