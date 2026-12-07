import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addPath,
  createRegistry,
  dropPath,
  explorerItems,
  fileItems,
  isResolved,
  itemKey,
  menuEntries,
  panelItems,
  readStoredFiles,
  reconcile,
  renamePath,
  tabLabels,
  termItems,
  writeStoredFiles,
} from './model.ts';

test('the side terminals of a card are its terminal tabs, in order, keyed by id', () => {
  const items = termItems(['b', 'a']);
  assert.deepEqual(items, [
    { kind: 'term', id: 'b' },
    { kind: 'term', id: 'a' },
  ]);
  assert.deepEqual(items.map(itemKey), ['term:b', 'term:a']);
  assert.deepEqual(termItems([]), []);
});

test('the Panel menu lists Explorer, then Terminal', () => {
  assert.deepEqual(menuEntries(), [
    { kind: 'explorer', label: 'Explorer' },
    { kind: 'term', label: 'Terminal' },
  ]);
});

test('the Explorer is one tab when it is open, and none when it is not', () => {
  assert.deepEqual(explorerItems(true), [{ kind: 'explorer' }]);
  assert.deepEqual(explorerItems(false), []);
  assert.equal(itemKey({ kind: 'explorer' }), 'explorer');
});

test("a card's tabs run Explorer, then terminals, then files", () => {
  assert.deepEqual(panelItems(true, ['t'], ['/r/a.ts']).map(itemKey), ['explorer', 'term:t', 'file:/r/a.ts']);
  assert.deepEqual(panelItems(false, ['t'], ['/r/a.ts']).map(itemKey), ['term:t', 'file:/r/a.ts']);
  assert.deepEqual(panelItems(false, [], []), []);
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
  assert.equal(reconcile(items, { panel: 'term', term: 'b', file: null }), undefined);
});

test('with tabs open and none selected, the first is selected', () => {
  assert.deepEqual(reconcile(items, { panel: null, term: null, file: null }), { panel: 'term', term: 'a' });
  assert.deepEqual(reconcile(items, { panel: 'term', term: null, file: null }), { panel: 'term', term: 'a' });
});

test('a terminal that is not open (closed, or never was) gives way to the first tab', () => {
  assert.deepEqual(reconcile(items, { panel: 'term', term: 'gone', file: null }), { panel: 'term', term: 'a' });
});

test('a stray term with no panel selected does not count as a selection', () => {
  assert.deepEqual(reconcile(items, { panel: null, term: 'b', file: null }), { panel: 'term', term: 'a' });
  assert.equal(reconcile([], { panel: null, term: 'b', file: null }), undefined);
});

test('with no tabs open, a selected terminal is cleared and the panel closes', () => {
  assert.deepEqual(reconcile([], { panel: 'term', term: 'gone', file: null }), { panel: null, term: null });
  assert.equal(reconcile([], { panel: null, term: null, file: null }), undefined);
});

// F5.1, F5.2: opening a file adds its tab or selects the one that is open.

test('F5.1: a file that is not open is added after the others, and the first stays', () => {
  const once = addPath([], '/r/a.ts');
  assert.deepEqual(once, ['/r/a.ts']);
  assert.deepEqual(addPath(once, '/r/b.ts'), ['/r/a.ts', '/r/b.ts']);
});

test('F5.2: a file that is open is not added again: the list is the same one', () => {
  const open = ['/r/a.ts', '/r/b.ts'];
  assert.equal(addPath(open, '/r/a.ts'), open);
});

test('a File tab is an item keyed by its path, after the terminals', () => {
  const files = fileItems(['/r/a.ts']);
  assert.deepEqual(files, [{ kind: 'file', path: '/r/a.ts' }]);
  assert.deepEqual(files.map(itemKey), ['file:/r/a.ts']);
});

test('closing a file drops only its path', () => {
  assert.deepEqual(dropPath(['/r/a.ts', '/r/b.ts'], '/r/a.ts'), ['/r/b.ts']);
  const open = ['/r/a.ts'];
  assert.equal(dropPath(open, '/r/zzz'), open);
});

test('a path the daemon resolved takes the place of the link text, or joins the tab already open', () => {
  assert.deepEqual(renamePath(['x', 'src/a.rs', 'y'], 'src/a.rs', '/r/src/a.rs'), ['x', '/r/src/a.rs', 'y']);
  assert.deepEqual(renamePath(['/r/src/a.rs', 'src/a.rs'], 'src/a.rs', '/r/src/a.rs'), ['/r/src/a.rs']);
  assert.deepEqual(renamePath(['/r/b.ts'], 'src/a.rs', '/r/src/a.rs'), ['/r/b.ts', '/r/src/a.rs']);
});

test('only an absolute path is a tab of its own before the daemon resolves it', () => {
  assert.equal(isResolved('/r/a.ts'), true);
  assert.equal(isResolved('src/a.ts'), false);
  assert.equal(isResolved('~/a.ts'), false);
});

test('tabs are named by file, with the folder when two files share a name', () => {
  assert.deepEqual(tabLabels(['/r/src/main.rs', '/r/README.md']), ['main.rs', 'README.md']);
  assert.deepEqual(tabLabels(['/r/a/index.ts', '/r/b/index.ts', '/r/c.ts']), ['a/index.ts', 'b/index.ts', 'c.ts']);
});

// F5.1 and the interim reload: the files kept in this browser, per card.

test('the stored files read back as written', () => {
  const lists = { c1: ['/r/a.ts', '/r/b.ts'], c2: ['/r/c.ts'] };
  const raw = writeStoredFiles(lists);
  assert.deepEqual(JSON.parse(raw), { c1: { files: ['/r/a.ts', '/r/b.ts'] }, c2: { files: ['/r/c.ts'] } });
  assert.deepEqual(readStoredFiles(raw, null), lists);
});

test('storage migration: with no tabsh.panel, the one file a card kept in tabsh.files becomes its list', () => {
  assert.deepEqual(readStoredFiles(null, JSON.stringify({ c1: '/r/a.ts', c2: '/r/b.ts' })), {
    c1: ['/r/a.ts'],
    c2: ['/r/b.ts'],
  });
});

test('storage migration: tabsh.panel wins over tabsh.files once it exists', () => {
  const panel = writeStoredFiles({ c1: ['/r/new.ts'] });
  assert.deepEqual(readStoredFiles(panel, JSON.stringify({ c1: '/r/old.ts' })), { c1: ['/r/new.ts'] });
  assert.deepEqual(readStoredFiles(writeStoredFiles({}), JSON.stringify({ c1: '/r/old.ts' })), {});
});

test('stored files that are damaged read as none', () => {
  assert.deepEqual(readStoredFiles('{not json', null), {});
  assert.deepEqual(
    readStoredFiles(JSON.stringify({ c1: { files: 'x' }, c2: { files: [1, '', '/ok'] }, c3: 5 }), null),
    {
      c2: ['/ok'],
    },
  );
  assert.deepEqual(readStoredFiles(null, JSON.stringify({ c1: 7, c2: ['a'] })), {});
});

test('a selected file that is open needs no correction', () => {
  const mixed = [...termItems(['t']), ...fileItems(['/r/a.ts', '/r/b.ts'])];
  assert.equal(reconcile(mixed, { panel: 'file', term: null, file: '/r/b.ts' }), undefined);
});

test("a file that is not open gives way to the card's last selection, else the first tab", () => {
  const mixed = [...termItems(['t']), ...fileItems(['/r/a.ts', '/r/b.ts'])];
  const gone = { panel: 'file' as const, term: null, file: '/r/zzz' };
  assert.deepEqual(reconcile(mixed, gone), { panel: 'term', term: 't' });
  assert.deepEqual(reconcile(mixed, gone, { kind: 'file', path: '/r/b.ts' }), { panel: 'file', file: '/r/b.ts' });
  assert.deepEqual(reconcile(mixed, gone, { kind: 'file', path: '/r/closed.ts' }), { panel: 'term', term: 't' });
});

test('panel=file without a file selects the last file, else the first tab', () => {
  const mixed = [...termItems(['t']), ...fileItems(['/r/a.ts', '/r/b.ts'])];
  const none = { panel: 'file' as const, term: null, file: null };
  assert.deepEqual(reconcile(mixed, none), { panel: 'file', file: '/r/b.ts' });
  assert.deepEqual(reconcile(termItems(['t']), none), { panel: 'term', term: 't' });
  assert.deepEqual(reconcile([], none), { panel: null, term: null });
});

test("with tabs open and none selected, the card's last selection comes back", () => {
  const mixed = [...termItems(['t']), ...fileItems(['/r/a.ts'])];
  assert.deepEqual(reconcile(mixed, { panel: null, term: null, file: null }, { kind: 'file', path: '/r/a.ts' }), {
    panel: 'file',
    file: '/r/a.ts',
  });
});

// F2.7, F4.1, F4.2: the Explorer is a tab the place can name.

const withExplorer = panelItems(true, ['t'], ['/r/a.ts']);

test('a selected Explorer that is open needs no correction', () => {
  assert.equal(reconcile(withExplorer, { panel: 'explorer', term: null, file: null }), undefined);
});

test('F4.2: the Explorer stays open when a file is selected, and the file needs no correction', () => {
  assert.equal(reconcile(withExplorer, { panel: 'file', term: null, file: '/r/a.ts' }), undefined);
});

test('an Explorer that is not open gives way to the first tab, or closes the panel when there is none', () => {
  const closed = { panel: 'explorer' as const, term: null, file: null };
  assert.deepEqual(reconcile(termItems(['t']), closed), { panel: 'term', term: 't' });
  assert.deepEqual(reconcile(termItems(['t']), closed, { kind: 'term', id: 't' }), { panel: 'term', term: 't' });
  assert.deepEqual(reconcile([], closed), { panel: null, term: null });
});

test('with tabs open and none selected, the Explorer, first in the strip, is selected', () => {
  assert.deepEqual(reconcile(withExplorer, { panel: null, term: null, file: null }), { panel: 'explorer' });
  assert.deepEqual(reconcile(withExplorer, { panel: null, term: null, file: null }, { kind: 'explorer' }), {
    panel: 'explorer',
  });
  assert.deepEqual(reconcile(withExplorer, { panel: null, term: null, file: null }, { kind: 'term', id: 't' }), {
    panel: 'term',
    term: 't',
  });
});
