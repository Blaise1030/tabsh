import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contrastRatio, hexRgb, mixSrgb } from './contrast.ts';

test('hexRgb reads a #rrggbb colour as 8-bit sRGB', () => {
  assert.deepEqual(hexRgb('#166534'), [0x16, 0x65, 0x34]);
  assert.deepEqual(hexRgb('#FFFFFF'), [255, 255, 255]);
  assert.throws(() => hexRgb('#fff'), /not a #rrggbb colour/);
  assert.throws(() => hexRgb('red'), /not a #rrggbb colour/);
});

test('mixSrgb mixes like CSS color-mix(in srgb, a p%, b)', () => {
  assert.deepEqual(mixSrgb([255, 255, 255], [0, 0, 0], 0.5), [127.5, 127.5, 127.5]);
  assert.deepEqual(mixSrgb([200, 100, 0], [0, 100, 200], 0), [0, 100, 200]);
  assert.deepEqual(mixSrgb([200, 100, 0], [0, 100, 200], 1), [200, 100, 0]);
  assert.deepEqual(mixSrgb([100, 0, 0], [0, 0, 100], 0.18), [18, 0, 82]);
});

test('contrastRatio is the WCAG 2 ratio, the same either way round', () => {
  assert.equal(contrastRatio([0, 0, 0], [255, 255, 255]), 21);
  assert.equal(contrastRatio([255, 255, 255], [0, 0, 0]), 21);
  assert.equal(contrastRatio([90, 90, 90], [90, 90, 90]), 1);
  // Known pairs: #767676 on white is the AA threshold, #777777 just under it.
  assert.equal(contrastRatio(hexRgb('#767676'), [255, 255, 255]).toFixed(2), '4.54');
  assert.equal(contrastRatio(hexRgb('#777777'), [255, 255, 255]).toFixed(2), '4.48');
});
