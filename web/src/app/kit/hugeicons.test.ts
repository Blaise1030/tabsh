// The Hugeicons table is plain data the renderer turns into an <svg>, so its shape is checked here:
// a part with a camelCase attribute name or a stroke width of its own would draw wrong without any error.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { hugeicons, type Part } from './hugeicons.ts';

const parts: [string, Part][] = Object.entries(hugeicons).flatMap(([key, ps]) =>
  (ps as readonly Part[]).map((p): [string, Part] => [key, p]),
);

test('F1.1 every part is a shape the renderer draws', () => {
  const bad = parts.filter(([, [tag]]) => !['path', 'circle', 'ellipse', 'rect'].includes(tag)).map(([k]) => k);
  assert.deepEqual(bad, []);
});

test('F1.2 attribute names are SVG names, not React names', () => {
  const bad = parts.filter(([, [, attrs]]) => Object.keys(attrs).some((n) => /[A-Z]/.test(n))).map(([k]) => k);
  assert.deepEqual(bad, []);
});

test('F1.3 stroke width, cap and join are not on a part (they sit on the <svg>)', () => {
  const own = ['stroke-width', 'stroke-linecap', 'stroke-linejoin'];
  const bad = parts.filter(([, [, attrs]]) => own.some((n) => n in attrs)).map(([k]) => k);
  assert.deepEqual(bad, []);
});

test('F1.4 every part is drawn in the current colour', () => {
  const bad = parts.filter(([, [, a]]) => a.stroke !== 'currentColor' && a.fill !== 'currentColor').map(([k]) => k);
  assert.deepEqual(bad, []);
});

test('F2.1 the kit draws no inline <svg>', () => {
  const dir = new URL('.', import.meta.url).pathname;
  const bad = readdirSync(dir)
    .filter((f) => /\.tsx$/.test(f))
    .filter((f) => readFileSync(`${dir}${f}`, 'utf8').includes('<svg'));
  assert.deepEqual(bad, []);
});

test('C4 the licence notice ships with the drawings', () => {
  const notice = readFileSync(new URL('../../../../THIRD_PARTY_NOTICES.md', import.meta.url), 'utf8');
  assert.match(notice, /Copyright \(c\) 2025 Hugeicons/);
  assert.match(notice, /Permission is hereby granted, free of charge/);
});

test('the file icons share one page outline (a sibling copied from a different drawing is flipped)', () => {
  const outline = (parts: readonly Part[]) => parts[parts.length - 1]?.[1].d;
  for (const key of ['fileText', 'fileCode', 'fileBraces', 'fileImage'] as const) {
    assert.equal(outline(hugeicons[key]), outline(hugeicons.file), key);
  }
});
