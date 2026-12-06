import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRegistry, itemKey, menuEntries, reconcile, termItems } from './model.ts';

test('the side terminals of a card are its terminal tabs, in order, keyed by id', () => {
  const items = termItems(['b', 'a']);
  assert.deepEqual(items, [
    { kind: 'term', id: 'b' },
    { kind: 'term', id: 'a' },
  ]);
  assert.deepEqual(items.map(itemKey), ['term:b', 'term:a']);
  assert.deepEqual(termItems([]), []);
});

test('the Panel menu lists Terminal, which makes a terminal tab', () => {
  assert.deepEqual(menuEntries(), [{ kind: 'term', label: 'Terminal' }]);
});

test('a tab body is found by the kind of its tab, and an unregistered kind has none', () => {
  const bodies = createRegistry<string>();
  bodies.register('term', 'a terminal body');
  assert.equal(bodies.get('term'), 'a terminal body');
  assert.equal(bodies.get('file'), undefined);
  assert.deepEqual(bodies.kinds(), ['term']);
});

test('registering a kind twice keeps the first body: an entry is added, never replaced', () => {
  const bodies = createRegistry<string>();
  bodies.register('term', 'first');
  bodies.register('term', 'second');
  assert.equal(bodies.get('term'), 'first');
});

const items = termItems(['a', 'b']);

test('a selected terminal that is open needs no correction', () => {
  assert.equal(reconcile(items, { panel: 'term', term: 'b' }), undefined);
});

test('with tabs open and none selected, the first is selected', () => {
  assert.deepEqual(reconcile(items, { panel: null, term: null }), { panel: 'term', term: 'a' });
  assert.deepEqual(reconcile(items, { panel: 'term', term: null }), { panel: 'term', term: 'a' });
});

test('a terminal that is not open (closed, or never was) gives way to the first tab', () => {
  assert.deepEqual(reconcile(items, { panel: 'term', term: 'gone' }), { panel: 'term', term: 'a' });
});

test('a stray term with no panel selected does not count as a selection', () => {
  assert.deepEqual(reconcile(items, { panel: null, term: 'b' }), { panel: 'term', term: 'a' });
  assert.equal(reconcile([], { panel: null, term: 'b' }), undefined);
});

test('with no tabs open, a selected terminal is cleared and the panel closes', () => {
  assert.deepEqual(reconcile([], { panel: 'term', term: 'gone' }), { panel: null, term: null });
  assert.equal(reconcile([], { panel: null, term: null }), undefined);
});
