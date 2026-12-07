import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changed, fromQuery, HOME, merge, type Place, toQuery } from './place.ts';

const q = (s: string) => fromQuery(new URLSearchParams(s));
const pick = (p: Place) => ({ panel: p.panel, term: p.term });

test('round-trips a full place', () => {
  const p: Place = {
    tab: '7f3a',
    view: 'board',
    drawer: true,
    file: '/r/src/main.rs',
    line: 42,
    term: null,
    panel: 'file',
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
  assert.deepEqual(q('file=/x&line=4'), { panel: 'file', file: '/x', line: 4 });
});

test('merge: a push closes the palette', () => {
  const from = { ...HOME, tab: 'a', palette: 'root' };
  assert.equal(merge(from, { view: 'board' }, 'push').palette, null);
  assert.equal(merge(from, { view: 'board' }, 'replace').palette, 'root');
  assert.equal(merge(from, { palette: 'theme' }, 'push').palette, 'theme');
});

test('merge: a new tab drops the file', () => {
  const from = { ...HOME, tab: 'a', panel: 'file' as const, file: '/x', line: 3 };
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

test('file is read as the panel file, written with it, and a terminal or a new tab clears it', () => {
  // `file=<path>` alone keeps selecting a File tab, as `panel=file&file=<path>` does.
  assert.deepEqual(q('tab=a&file=/r/x&line=4'), { tab: 'a', panel: 'file', file: '/r/x', line: 4 });
  assert.deepEqual(q('tab=a&panel=file&file=/r/x'), { tab: 'a', panel: 'file', file: '/r/x' });
  // `panel=file` alone selects the card's last file (the panel step picks it).
  assert.deepEqual(q('tab=a&panel=file'), { tab: 'a', panel: 'file' });
  assert.equal(
    toQuery({ ...HOME, tab: 'a', panel: 'file', file: '/r/x', line: 4 }, new URLSearchParams()),
    '?tab=a&panel=file&file=%2Fr%2Fx&line=4',
  );
  // A file and a terminal named together: the file wins.
  assert.equal(q('term=side&file=/r/x').panel, 'file');
  const from = { ...HOME, tab: 'a', panel: 'file' as const, file: '/r/x', line: 4 };
  assert.deepEqual(merge(from, { tab: 'b' }, 'push'), { ...HOME, tab: 'b' });
  const terminal = merge(from, { panel: 'term', term: 'side' }, 'push');
  assert.deepEqual([terminal.panel, terminal.term, terminal.file, terminal.line], ['term', 'side', null, null]);
});

test('merge: naming a file selects its File tab, and a second file moves the selection', () => {
  const a = merge({ ...HOME, tab: 'a' }, { file: '/r/a', line: 3 }, 'push');
  assert.deepEqual([a.panel, a.file, a.line], ['file', '/r/a', 3]);
  const b = merge(a, { file: '/r/b' }, 'push');
  assert.deepEqual([b.panel, b.file, b.line], ['file', '/r/b', null]);
  // Closing the panel clears the file; a line alone stays on the file.
  assert.equal(merge(b, { panel: null }, 'replace').file, null);
  assert.deepEqual([merge(b, { line: 9 }, 'replace').file, merge(b, { line: 9 }, 'replace').line], ['/r/b', 9]);
});

test('selecting a file, or another file, is the panel step as well as the file step', () => {
  const on = { ...HOME, tab: 'a', panel: 'file' as const, file: '/r/a' };
  assert.deepEqual(changed(HOME, { ...HOME, panel: 'file', file: '/r/a' }), ['panel', 'file']);
  assert.deepEqual(changed(on, { ...on, file: '/r/b' }), ['panel', 'file']);
  assert.deepEqual(changed(on, { ...on, line: 4 }), ['file']);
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

test('the drawer is only on the board', () => {
  assert.equal(merge({ ...HOME, view: 'board', drawer: true }, { view: 'terms' }, 'push').drawer, false);
  assert.equal(q('drawer=1').drawer, undefined);
  assert.equal(q('view=board&drawer=1').drawer, true);
  assert.deepEqual(changed({ ...HOME, view: 'board' }, { ...HOME, view: 'board', drawer: true }), ['drawer']);
});

// Regression guard: `Place.explorer` is gone, but its link still selects the Explorer tab.
test('explorer=1 still selects the Explorer tab, as panel=explorer does', () => {
  assert.deepEqual(q('tab=a&explorer=1'), { tab: 'a', panel: 'explorer' });
  assert.deepEqual(q('tab=a&panel=explorer'), { tab: 'a', panel: 'explorer' });
  assert.equal(q('explorer=0').panel, undefined);
});

test('the Explorer is written as panel=explorer, and a file named with it wins', () => {
  assert.equal(
    toQuery({ ...HOME, tab: 'a', panel: 'explorer' }, new URLSearchParams('explorer=1')),
    '?tab=a&panel=explorer',
  );
  assert.equal(q('file=/r/x&explorer=1').panel, 'file');
  assert.equal(q('term=side&explorer=1').panel, 'term');
  assert.deepEqual({ ...HOME, ...q('tab=a&panel=explorer') }, { ...HOME, tab: 'a', panel: 'explorer' });
});

test('selecting the Explorer is the panel step, and it replaces a terminal or file selection', () => {
  assert.deepEqual(changed(HOME, { ...HOME, tab: 'a', panel: 'explorer' }), ['tab', 'panel']);
  const on = { ...HOME, tab: 'a', panel: 'file' as const, file: '/r/x', line: 3 };
  const explorer = merge(on, { panel: 'explorer' }, 'push');
  assert.deepEqual([explorer.panel, explorer.term, explorer.file, explorer.line], ['explorer', null, null, null]);
  assert.deepEqual(changed(on, explorer), ['panel', 'file']);
  const term = merge({ ...HOME, tab: 'a', panel: 'term' as const, term: 's' }, { panel: 'explorer' }, 'push');
  assert.deepEqual([term.panel, term.term], ['explorer', null]);
});

test('panel=pr selects the Pull request tab, is written back as it was, and a file named with it wins', () => {
  assert.deepEqual(q('tab=a&panel=pr'), { tab: 'a', panel: 'pr' });
  assert.equal(toQuery({ ...HOME, tab: 'a', panel: 'pr' }, new URLSearchParams()), '?tab=a&panel=pr');
  assert.equal(q('file=/r/x&panel=pr').panel, 'file');
  assert.deepEqual(changed(HOME, { ...HOME, tab: 'a', panel: 'pr' }), ['tab', 'panel']);
  const on = { ...HOME, tab: 'a', panel: 'file' as const, file: '/r/x', line: 3 };
  const pr = merge(on, { panel: 'pr' }, 'push');
  assert.deepEqual([pr.panel, pr.term, pr.file, pr.line], ['pr', null, null, null]);
});

// F8.3: a link selects what exists. What each row of the link table reads as; the panel step
// then selects it only if it exists (an unknown terminal, or the Pull request of a card with no
// branch, gives way: panel/model.ts `reconcile`).
test('F8.3: every row of the link table reads as the panel it names', () => {
  const table: [string, Partial<Place>][] = [
    ['panel=term&term=side', { panel: 'term', term: 'side' }],
    ['term=side', { panel: 'term', term: 'side' }],
    ['term=nope', { panel: 'term', term: 'nope' }],
    ['panel=file&file=/r/x', { panel: 'file', file: '/r/x' }],
    ['file=/r/x', { panel: 'file', file: '/r/x' }],
    ['file=src/a.rs', { panel: 'file', file: 'src/a.rs' }],
    ['panel=file', { panel: 'file' }],
    ['panel=explorer', { panel: 'explorer' }],
    ['explorer=1', { panel: 'explorer' }],
    ['panel=pr', { panel: 'pr' }],
  ];
  for (const [link, want] of table) assert.deepEqual(q(link), want, link);
  // Only `explorer=1` is the old link; any other value is not.
  assert.deepEqual(q('explorer=0'), {});
  assert.deepEqual(q('explorer=true'), {});
});

test('F8.3: several of term, file and explorer without panel: file, then term, then explorer wins', () => {
  assert.equal(q('term=side&file=/r/x&explorer=1').panel, 'file');
  assert.equal(q('explorer=1&file=/r/x&term=side').panel, 'file');
  assert.equal(q('term=side&explorer=1').panel, 'term');
  assert.equal(q('explorer=1&term=side').panel, 'term');
  assert.equal(q('file=/r/x&explorer=1').panel, 'file');
  // The one that wins is the whole place: the others are not selected with it.
  const place = (s: string) => merge(HOME, q(s), 'replace');
  assert.deepEqual(pick(place('term=side&file=/r/x&explorer=1')), { panel: 'file', term: null });
  assert.equal(place('term=side&file=/r/x&explorer=1').file, '/r/x');
  assert.deepEqual(pick(place('term=side&explorer=1')), { panel: 'term', term: 'side' });
  assert.deepEqual(pick(place('explorer=1')), { panel: 'explorer', term: null });
});

test('F8.3: a link written back is the same link, and the old explorer=1 is dropped from it', () => {
  const url = (s: string) => toQuery(merge(HOME, q(s), 'replace'), new URLSearchParams(s));
  assert.equal(url('explorer=1'), '?panel=explorer');
  assert.equal(url('term=side'), '?panel=term&term=side');
  assert.equal(url('file=/r/x'), '?panel=file&file=%2Fr%2Fx');
  assert.equal(url('term=side&file=/r/x&explorer=1'), '?panel=file&file=%2Fr%2Fx');
  assert.equal(url('panel=pr'), '?panel=pr');
});
