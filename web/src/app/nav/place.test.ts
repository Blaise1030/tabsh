import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changed, fileAction, fromQuery, HOME, merge, type Place, toQuery } from './place.ts';

const q = (s: string) => fromQuery(new URLSearchParams(s));
const pick = (p: Place) => ({ panel: p.panel, term: p.term });

test('round-trips a full place', () => {
  const p: Place = {
    tab: '7f3a',
    view: 'board',
    drawer: true,
    file: '/r/src/main.rs',
    line: 42,
    term: 'side',
    panel: 'term',
    explorer: true,
    palette: 'root',
  };
  assert.deepEqual({ ...HOME, ...fromQuery(new URLSearchParams(toQuery(p, new URLSearchParams()))) }, p);
});

test('the board is home and the terminals are an explicit link', () => {
  assert.equal(HOME.view, 'board');
  assert.equal(toQuery(HOME, new URLSearchParams()), '');
  assert.equal(toQuery({ ...HOME, view: 'terms' }, new URLSearchParams()), '?view=terms');
  assert.equal(fromQuery(new URLSearchParams('view=terms')).view, 'terms');
});

test('leaves defaults out', () => {
  assert.equal(toQuery({ ...HOME, tab: '7f3a' }, new URLSearchParams()), '?tab=7f3a');
  assert.equal(toQuery(HOME, new URLSearchParams()), '');
});

test('keeps other keys', () => {
  const keep = new URLSearchParams('daemon=http%3A%2F%2F127.0.0.1%3A9&view=board');
  assert.equal(toQuery({ ...HOME, tab: 'a' }, keep), '?daemon=http%3A%2F%2F127.0.0.1%3A9&tab=a');
});

test('drops bad values', () => {
  assert.deepEqual(q('view=grid'), {});
  assert.deepEqual(q('palette=../x'), {});
  assert.deepEqual(q('line=0'), {});
  assert.deepEqual(q('line=-3'), {});
  assert.deepEqual(q('line=abc'), {});
  assert.deepEqual(q('line=4'), {});
  assert.deepEqual(q(`tab=${'a'.repeat(129)}`), {});
  assert.deepEqual(q(`file=${'a'.repeat(4097)}`), {});
  assert.deepEqual(q('file=/x&line=4'), { file: '/x', line: 4 });
});

test('merge: a push closes the palette', () => {
  const from = { ...HOME, tab: 'a', palette: 'root' };
  assert.equal(merge(from, { view: 'board' }, 'push').palette, null);
  assert.equal(merge(from, { view: 'board' }, 'replace').palette, 'root');
  assert.equal(merge(from, { palette: 'theme' }, 'push').palette, 'theme');
});

test('merge: a new tab drops the file', () => {
  const from = { ...HOME, tab: 'a', file: '/x', line: 3 };
  const moved = merge(from, { tab: 'b' }, 'push');
  assert.equal(moved.file, null);
  assert.equal(moved.line, null);
  assert.equal(merge(from, { tab: 'a' }, 'push').file, '/x');
});

test('term is read as the panel terminal, written with it, and a new tab clears both', () => {
  // `term=<id>` alone keeps selecting a side terminal, as `panel=term&term=<id>` does.
  assert.deepEqual(
    { panel: q('tab=a&term=side').panel, term: q('tab=a&term=side').term },
    { panel: 'term', term: 'side' },
  );
  assert.deepEqual(q('tab=a&panel=term&term=side'), { tab: 'a', panel: 'term', term: 'side' });
  assert.equal(
    toQuery({ ...HOME, tab: 'a', panel: 'term', term: 'side' }, new URLSearchParams()),
    '?tab=a&panel=term&term=side',
  );
  assert.equal(q(`term=${'a'.repeat(129)}`).term, undefined);
  assert.equal(q('panel=sideways').panel, undefined);
  // `panel=term` alone opens the panel on its first tab (the panel step picks it).
  assert.deepEqual(q('tab=a&panel=term'), { tab: 'a', panel: 'term' });
  const from = { ...HOME, tab: 'a', panel: 'term' as const, term: 'side' };
  assert.deepEqual(pick(merge(from, { tab: 'b' }, 'push')), { panel: null, term: null });
  assert.deepEqual(pick(merge(from, { tab: 'a' }, 'push')), { panel: 'term', term: 'side' });
  assert.deepEqual(pick(merge(from, { tab: 'b', panel: 'term', term: 'other' }, 'push')), {
    panel: 'term',
    term: 'other',
  });
});

test('merge: naming a terminal selects the panel terminal; closing the panel clears it', () => {
  assert.deepEqual(pick(merge({ ...HOME, tab: 'a' }, { term: 'side' }, 'push')), { panel: 'term', term: 'side' });
  const open = { ...HOME, tab: 'a', panel: 'term' as const, term: 'side' };
  assert.deepEqual(pick(merge(open, { panel: null, term: null }, 'replace')), { panel: null, term: null });
  assert.equal(merge(open, { panel: null }, 'replace').term, null);
});

test('changed lists steps in order', () => {
  assert.deepEqual(changed(HOME, { ...HOME, palette: 'root', tab: 'a' }), ['tab', 'palette']);
  assert.deepEqual(changed({ ...HOME, file: '/x', line: 1 }, { ...HOME, file: '/x', line: 2 }), ['file']);
  assert.deepEqual(changed(HOME, HOME), []);
});

test('selecting a panel tab, or closing the panel, is the panel step', () => {
  const on = { ...HOME, tab: 'a', panel: 'term' as const, term: 'x' };
  assert.deepEqual(changed(HOME, { ...HOME, panel: 'term', term: 'x' }), ['panel']);
  assert.deepEqual(changed(on, { ...on, term: 'y' }), ['panel']);
  assert.deepEqual(changed(on, { ...on, panel: null, term: null }), ['panel']);
});

test('selecting a panel tab is a step; closing the selected one is a correction, not a step', () => {
  // go() navigates, so Back has an entry, exactly when the query differs.
  const url = (p: Place) => toQuery(p, new URLSearchParams());
  let at: Place = { ...HOME, tab: 'a' };
  const seen = [url(at)];
  for (const term of ['t1', 't2', 't3']) {
    const next = merge(at, { term }, 'push');
    assert.deepEqual(changed(at, next), ['panel']);
    assert.notEqual(url(next), url(at));
    at = next;
    seen.push(url(at));
  }
  // Every selection is its own entry, so Back can walk all three.
  assert.equal(new Set(seen).size, 4);
  // Picking the tab that is already selected moves nowhere.
  assert.equal(url(merge(at, { term: 't3' }, 'push')), url(at));
  // The selected tab closes: the panel corrects the place to an open tab (model.test.ts) and
  // applies it as a replace, so no entry is added (e2e/panel.spec.ts counts the entries). Here:
  // the corrected place no longer names the closed tab.
  const fixed = merge(at, { panel: 'term', term: 't1' }, 'replace');
  assert.equal(url(fixed).includes('t3'), false);
  assert.equal(merge(at, { panel: null, term: null }, 'replace').term, null);
});

test('fileAction', () => {
  const a = { ...HOME, tab: 'a', file: '/x', line: 3 };
  assert.equal(fileAction(a, { ...a }), 'keep');
  assert.equal(fileAction(a, { ...a, tab: 'b', file: null, line: null }), 'adopt');
  assert.equal(fileAction(a, { ...a, file: null, line: null }), 'close');
  assert.equal(fileAction({ ...a, file: null, line: null }, { ...a, file: null, line: null }), 'keep');
  assert.equal(fileAction(a, { ...a, file: '/y' }), 'open');
  assert.equal(fileAction(a, { ...a, line: 4 }), 'open');
});

test('the drawer is only on the board', () => {
  assert.equal(merge({ ...HOME, view: 'board', drawer: true }, { view: 'terms' }, 'push').drawer, false);
  assert.equal(q('drawer=1').drawer, undefined);
  assert.equal(q('view=board&drawer=1').drawer, true);
  assert.deepEqual(changed({ ...HOME, view: 'board' }, { ...HOME, view: 'board', drawer: true }), ['drawer']);
});
