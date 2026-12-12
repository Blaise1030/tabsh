import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addPath,
  allOpen,
  BACK_LABEL,
  BRANCH_LIST,
  canMerge,
  changeFile,
  changeNote,
  createRegistry,
  type DiffShape,
  detachLabel,
  detachPath,
  diffPrint,
  diffStyleFor,
  diffToggleLabel,
  dropPath,
  explorerItems,
  fileItems,
  fileOpen,
  isResolved,
  isViewed,
  isWorktree,
  itemKey,
  menuEntries,
  mergeNotice,
  mergePath,
  mergeStep,
  NO_PRS_HINT,
  openLabel,
  panelItems,
  partialNote,
  plainPrView,
  prChangesPath,
  previewsPrs,
  prFilesLabel,
  prItems,
  prLabel,
  pruneViewed,
  readStored,
  readViewed,
  reconcile,
  renamePath,
  SPLIT_MIN_WIDTH,
  SPLIT_NARROW_HINT,
  skippedNote,
  statusLabel,
  tabLabels,
  termItems,
  toggleAllLabel,
  unlisted,
  viewedCount,
  viewedPrint,
  withOpen,
  withViewed,
  writeStored,
  writeViewed,
} from './model.ts';

test('Split draws two columns only where the diff area is 640px or wider; elsewhere, and for Stacked, one', () => {
  assert.equal(SPLIT_MIN_WIDTH, 640);
  assert.equal(diffStyleFor('split', 640), 'split');
  assert.equal(diffStyleFor('split', 1200), 'split');
  assert.equal(diffStyleFor('split', 639), 'unified');
  assert.equal(diffStyleFor('split', 0), 'unified'); // a hidden tab measures 0
  assert.equal(diffStyleFor('unified', 1200), 'unified');
  assert.equal(diffStyleFor('unified', 300), 'unified');
  assert.match(SPLIT_NARROW_HINT, /wider/);
});

test('the side terminals of a card are its terminal tabs, in order, keyed by id', () => {
  const items = termItems(['b', 'a']);
  assert.deepEqual(items, [
    { kind: 'term', id: 'b' },
    { kind: 'term', id: 'a' },
  ]);
  assert.deepEqual(items.map(itemKey), ['term:b', 'term:a']);
  assert.deepEqual(termItems([]), []);
});

test('F2.1: the Panel menu of every card, plain or worktree, lists Explorer, Terminal, then Pull requests', () => {
  assert.deepEqual(menuEntries(), [
    { kind: 'explorer', label: 'Explorer' },
    { kind: 'term', label: 'Terminal' },
    { kind: 'pr', label: 'Pull requests' },
  ]);
});

test('F2.4: a card is a worktree card when it has a branch', () => {
  assert.equal(isWorktree('tabsh/abc'), true);
  assert.equal(isWorktree(''), false);
  assert.equal(isWorktree(null), false);
  assert.equal(isWorktree(undefined), false);
});

test('the Pull request is one tab when it is open, and none when it is not', () => {
  assert.deepEqual(prItems(true), [{ kind: 'pr' }]);
  assert.deepEqual(prItems(false), []);
  assert.equal(itemKey({ kind: 'pr' }), 'pr');
});

test("a card's tabs end with the Pull request, after the files", () => {
  assert.deepEqual(panelItems(true, ['t'], ['/r/a.ts'], true).map(itemKey), [
    'explorer',
    'term:t',
    'file:/r/a.ts',
    'pr',
  ]);
  assert.deepEqual(panelItems(false, [], [], true).map(itemKey), ['pr']);
  assert.deepEqual(panelItems(true, [], [], false).map(itemKey), ['explorer']);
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

// F8.1: what a card has open, kept in this browser (`tabsh.panel`).

const card = (files: string[] = [], explorer = false, pr = false) => ({ files, explorer, pr });

test('F8.1: the stored list of a card holds its files, and whether its Explorer and Pull request are open', () => {
  const cards = { c1: card(['/r/a.ts', '/r/b.ts'], true, true), c2: card(['/r/c.ts']), c3: card([], false, true) };
  const raw = writeStored(cards);
  assert.deepEqual(JSON.parse(raw), {
    c1: { files: ['/r/a.ts', '/r/b.ts'], explorer: true, pr: true },
    c2: { files: ['/r/c.ts'] },
    c3: { files: [], pr: true },
  });
  assert.deepEqual(readStored(raw, null), cards);
});

test('F8.1: a card with nothing open is not stored', () => {
  assert.deepEqual(JSON.parse(writeStored({ c1: card(), c2: card([], true) })), { c2: { files: [], explorer: true } });
  assert.deepEqual(readStored(writeStored({ c1: card() }), null), {});
});

test('F8.1: a list written before the Explorer and the Pull request were kept reads them as closed', () => {
  assert.deepEqual(readStored(JSON.stringify({ c1: { files: ['/r/a.ts'] } }), null), { c1: card(['/r/a.ts']) });
});

test('storage migration: with no tabsh.panel, the one file a card kept in tabsh.files becomes its list', () => {
  assert.deepEqual(readStored(null, JSON.stringify({ c1: '/r/a.ts', c2: '/r/b.ts' })), {
    c1: card(['/r/a.ts']),
    c2: card(['/r/b.ts']),
  });
});

test('storage migration: tabsh.panel wins over tabsh.files once it exists', () => {
  const panel = writeStored({ c1: card(['/r/new.ts']) });
  assert.deepEqual(readStored(panel, JSON.stringify({ c1: '/r/old.ts' })), { c1: card(['/r/new.ts']) });
  assert.deepEqual(readStored(writeStored({}), JSON.stringify({ c1: '/r/old.ts' })), {});
});

test('stored lists that are damaged read as none; a flag counts only when it is true', () => {
  assert.deepEqual(readStored('{not json', null), {});
  assert.deepEqual(
    readStored(
      JSON.stringify({
        c1: { files: 'x' },
        c2: { files: [1, '', '/ok'] },
        c3: 5,
        c4: { explorer: 'yes', pr: 1, files: ['/a'] },
        c5: { explorer: true },
        c6: { pr: true, files: 7 },
      }),
      null,
    ),
    { c2: card(['/ok']), c4: card(['/a']), c5: card([], true), c6: card([], false, true) },
  );
  assert.deepEqual(readStored(null, JSON.stringify({ c1: 7, c2: ['a'] })), {});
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

const withBoth = panelItems(true, ['t'], [], true);
const sel = (panel: 'explorer' | 'pr') => ({ panel, term: null, file: null });

test('F2.3: picking the Explorer or the Pull request while it is open selects that tab; the place needs no correction', () => {
  assert.equal(reconcile(withBoth, sel('explorer')), undefined);
  assert.equal(reconcile(withBoth, sel('pr')), undefined);
});

test('F2.3: opening a singleton tab that is open leaves the very same set, so no second tab can appear', () => {
  const open = new Set(['a']);
  assert.equal(withOpen(open, 'a', true), open);
  assert.deepEqual([...withOpen(open, 'b', true)], ['a', 'b']);
  // The set that was read is never changed: each write is a new value.
  assert.deepEqual([...open], ['a']);
});

test('F2.3: closing a singleton tab that is not open leaves the same set, and closing one that is open drops only it', () => {
  const open = new Set(['a', 'b']);
  assert.equal(withOpen(open, 'c', false), open);
  assert.deepEqual([...withOpen(open, 'a', false)], ['b']);
});

test('a Pull request that is not open (a link on a card with no branch) gives way to the first tab, or closes the panel', () => {
  assert.deepEqual(reconcile(withExplorer, sel('pr')), { panel: 'explorer' });
  assert.deepEqual(reconcile([], sel('pr')), { panel: null, term: null });
});

test("with tabs open and none selected, the card's last selection, the Pull request, comes back", () => {
  const none = { panel: null, term: null, file: null };
  assert.deepEqual(reconcile(withBoth, none, { kind: 'pr' }), { panel: 'pr' });
  assert.deepEqual(reconcile(prItems(true), none), { panel: 'pr' });
});

test('the Pull request stays open when a file is selected, and the file needs no correction', () => {
  const items = panelItems(false, [], ['/r/a.ts'], true);
  assert.equal(reconcile(items, { panel: 'file', term: null, file: '/r/a.ts' }), undefined);
});

test('F6.4: a changed file opens by its path under the worktree root, and a deleted one is not openable', () => {
  const root = '/data/worktrees/abc';
  assert.equal(changeFile(root, { path: 'src/a.rs', status: 'M' }), '/data/worktrees/abc/src/a.rs');
  assert.equal(changeFile(root, { path: 'moved.txt', status: 'R', from: 'old.txt' }), '/data/worktrees/abc/moved.txt');
  assert.equal(changeFile(root, { path: 'new.txt', status: 'A' }), '/data/worktrees/abc/new.txt');
  assert.equal(changeFile(root, { path: 'gone.txt', status: 'D' }), null);
});

test('F6.5: the tab says how many changed files it does not list, and nothing when it lists them all', () => {
  assert.equal(unlisted(0), null);
  assert.equal(unlisted(1), '1 more file not shown');
  assert.equal(unlisted(12), '12 more files not shown');
});

test('F6.3: a status reads as added, modified, deleted or renamed, and a rename names the old path', () => {
  assert.deepEqual((['A', 'M', 'D', 'R'] as const).map(statusLabel), ['Added', 'Modified', 'Deleted', 'Renamed']);
  assert.equal(changeNote({ path: 'b', status: 'R', from: 'a' }), 'from a');
  assert.equal(changeNote({ path: 'b', status: 'M' }), null);
});

test('skippedNote says in a few words why a changed file has no lines, for each reason', () => {
  assert.equal(skippedNote('binary'), 'Binary file');
  assert.equal(skippedNote('too-large'), 'Too large to show');
  assert.equal(skippedNote('budget'), 'Not shown: too many changes');
  assert.equal(skippedNote('not-a-file'), 'Not a regular file');
});

test('F3.4: the Pull requests tab is labelled #<number> for one PR, <count> PRs for more, and its name for none', () => {
  const pr = (number: number) => ({
    url: `https://github.com/o/r/pull/${number}`,
    number,
    title: '',
    head: '',
    state: 'open' as const,
  });
  assert.equal(prLabel([]), 'Pull requests');
  assert.equal(prLabel([pr(304)]), '#304');
  assert.equal(prLabel([pr(304), pr(7)]), '2 PRs');
  assert.equal(prLabel([pr(1), pr(2), pr(3), pr(4), pr(5)]), '5 PRs');
});

test("F4.1: a PR row's × is named for its number, so a screen reader tells the rows apart", () => {
  assert.equal(detachLabel({ number: 7 }), 'Detach pull request #7');
  assert.equal(detachLabel({ number: 304 }), 'Detach pull request #304');
});

test("a PR row's GitHub link is named for its number, since it shows only GitHub's mark", () => {
  assert.equal(openLabel({ number: 7 }), 'Open pull request #7 on GitHub');
  assert.equal(openLabel({ number: 304 }), 'Open pull request #304 on GitHub');
});

test('F4.1: the × asks the daemon to detach the URL the row holds, encoded whole into one query value', () => {
  assert.equal(
    detachPath('abc-1', 'https://github.com/o/r/pull/7'),
    '/abc-1/prs?url=https%3A%2F%2Fgithub.com%2Fo%2Fr%2Fpull%2F7',
  );
  // An `&`, `#` or `?` in a URL stays inside the one value, never a second parameter.
  assert.equal(
    detachPath('x', 'https://h/o/r/pull/1&url=2#a?b'),
    '/x/prs?url=https%3A%2F%2Fh%2Fo%2Fr%2Fpull%2F1%26url%3D2%23a%3Fb',
  );
});

test('#388: a PR preview asks for the URL the row holds, encoded whole into one query value', () => {
  assert.equal(
    prChangesPath('abc-1', 'https://github.com/o/r/pull/7'),
    '/abc-1/prs/changes?url=https%3A%2F%2Fgithub.com%2Fo%2Fr%2Fpull%2F7',
  );
  assert.equal(
    prChangesPath('x', 'https://h/o/r/pull/1&url=2#a?b'),
    '/x/prs/changes?url=https%3A%2F%2Fh%2Fo%2Fr%2Fpull%2F1%26url%3D2%23a%3Fb',
  );
});

test('#388: only a card with no branch previews its PRs; a worktree card lists its own changes', () => {
  assert.equal(previewsPrs(null), true);
  assert.equal(previewsPrs(undefined), true);
  assert.equal(previewsPrs(''), true);
  assert.equal(previewsPrs('tabsh/abc'), false);
});

test("#388: a PR's list of changed files is named for its PR, and Back says where it goes", () => {
  assert.equal(prFilesLabel({ number: 7 }), 'Changed files in #7');
  assert.equal(BACK_LABEL, 'Back to pull requests');
});

test('#388: a plain card with no PR shows a hint naming the two ways one is attached', () => {
  assert.equal(plainPrView([], null).kind, 'none');
  assert.equal(plainPrView([], 'https://h/o/r/pull/1').kind, 'none');
  assert.match(NO_PRS_HINT, /tabsh pr add <url>/);
  assert.match(NO_PRS_HINT, /Create PR/);
});

test("#388: a plain card with one PR shows that PR's changes, whatever was picked before", () => {
  const one = [{ url: 'https://h/o/r/pull/7' }];
  assert.deepEqual(plainPrView(one, null), { kind: 'one', url: 'https://h/o/r/pull/7' });
  assert.deepEqual(plainPrView(one, 'https://h/o/r/pull/8'), { kind: 'one', url: 'https://h/o/r/pull/7' });
  assert.deepEqual(plainPrView(one, 'https://h/o/r/pull/7'), { kind: 'one', url: 'https://h/o/r/pull/7' });
});

test('#388: a plain card with several PRs lists them until one is picked, then shows that one', () => {
  const two = [{ url: 'https://h/o/r/pull/7' }, { url: 'https://h/o/r/pull/8' }];
  assert.deepEqual(plainPrView(two, null), { kind: 'list' });
  assert.deepEqual(plainPrView(two, 'https://h/o/r/pull/8'), { kind: 'diff', url: 'https://h/o/r/pull/8' });
  // A picked PR the card no longer holds (detached) falls back to the list.
  assert.deepEqual(plainPrView(two, 'https://h/o/r/pull/9'), { kind: 'list' });
});

test('#388: a PR diff cut at 2 MB says later files are not listed; a whole one says nothing', () => {
  assert.equal(partialNote(false), null);
  assert.equal(partialNote(true), 'The diff is over 2 MB: later files are not listed');
});

// Viewed: what a file's tick is keyed on, and how the ticks are kept.
const section = (over: Partial<DiffShape> = {}): DiffShape => ({
  name: 'f.txt',
  type: 'change',
  hunks: [{ additionStart: 1, additionCount: 2, deletionStart: 1, deletionCount: 1 }],
  deletionLines: ['hi'],
  additionLines: ['hi', 'edited'],
  ...over,
});
const modified = { path: 'f.txt', status: 'M' as const };

test("a file's diff print is the same for the same diff, and differs for any change to its lines, hunks or name", () => {
  const print = diffPrint(modified, section(), undefined);
  assert.equal(diffPrint(modified, section(), undefined), print);
  assert.notEqual(diffPrint(modified, section({ additionLines: ['hi', 'edited again'] }), undefined), print);
  assert.notEqual(diffPrint(modified, section({ deletionLines: ['ho'] }), undefined), print);
  assert.notEqual(
    diffPrint(
      modified,
      section({ hunks: [{ additionStart: 2, additionCount: 2, deletionStart: 2, deletionCount: 1 }] }),
      undefined,
    ),
    print,
  );
  assert.notEqual(diffPrint(modified, section({ prevName: 'e.txt' }), undefined), print);
  // Lines are not run together: ['ab', 'c'] is not ['a', 'bc'].
  assert.notEqual(
    diffPrint(modified, section({ additionLines: ['ab', 'c'] }), undefined),
    diffPrint(modified, section({ additionLines: ['a', 'bc'] }), undefined),
  );
});

test('a file with no lines in the patch is printed from its status and reason', () => {
  const bin = { path: 'img.png', status: 'A' as const };
  assert.equal(diffPrint(bin, undefined, 'binary'), diffPrint(bin, undefined, 'binary'));
  assert.notEqual(diffPrint(bin, undefined, 'binary'), diffPrint(bin, undefined, 'too-large'));
  assert.notEqual(diffPrint(bin, undefined, 'binary'), diffPrint({ ...bin, status: 'M' }, undefined, 'binary'));
});

test('a tick is set, replaced and cleared per card, list and file, and an empty list or card is dropped', () => {
  const pr = 'https://h/o/r/pull/7';
  let v = withViewed({}, 'c1', BRANCH_LIST, 'f.txt', 'p1');
  assert.deepEqual(v, { c1: { [BRANCH_LIST]: { 'f.txt': 'p1' } } });
  v = withViewed(v, 'c1', pr, 'f.txt', 'p2');
  assert.equal(viewedPrint(v, 'c1', pr, 'f.txt'), 'p2');
  assert.equal(viewedPrint(v, 'c1', BRANCH_LIST, 'f.txt'), 'p1');
  assert.equal(viewedPrint(v, 'c2', BRANCH_LIST, 'f.txt'), null);
  assert.equal(withViewed(v, 'c1', pr, 'f.txt', 'p2'), v, 'the same tick gives the same object back');
  v = withViewed(v, 'c1', pr, 'f.txt', null);
  assert.deepEqual(v, { c1: { [BRANCH_LIST]: { 'f.txt': 'p1' } } });
  v = withViewed(v, 'c1', BRANCH_LIST, 'f.txt', null);
  assert.deepEqual(v, {});
  assert.equal(withViewed(v, 'c1', BRANCH_LIST, 'g.txt', null), v);
});

test('a file, list or card named like an object property (constructor, __proto__) has no tick until ticked', () => {
  const v = withViewed({}, 'c1', BRANCH_LIST, 'a', 'p');
  for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    assert.equal(viewedPrint(v, 'c1', BRANCH_LIST, name), null);
    assert.equal(viewedPrint(v, name, BRANCH_LIST, 'a'), null);
    assert.equal(viewedPrint(v, 'c1', name, 'a'), null);
    // Clearing a tick that isn't there gives the same object back (no endless re-render).
    assert.equal(withViewed(v, 'c1', BRANCH_LIST, name, null), v);
  }
  const ticked = withViewed(v, 'c1', BRANCH_LIST, 'constructor', 'q');
  assert.equal(viewedPrint(ticked, 'c1', BRANCH_LIST, 'constructor'), 'q');
  // Stored text can't write onto Object.prototype.
  readViewed('{"__proto__":{"":{"polluted":"x"}},"c1":{"__proto__":{"a":"p"}}}');
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal(({} as Record<string, unknown>).a, undefined);
});

test('ticks of cards that are gone are dropped', () => {
  const v = withViewed(withViewed({}, 'c1', BRANCH_LIST, 'a', 'p'), 'c2', BRANCH_LIST, 'b', 'q');
  assert.deepEqual(pruneViewed(v, ['c2']), { c2: { [BRANCH_LIST]: { b: 'q' } } });
  assert.equal(pruneViewed(v, ['c1', 'c2']), v);
});

test('stored ticks read back what was written, and bad entries are left out', () => {
  const v = withViewed(withViewed({}, 'c1', BRANCH_LIST, 'a', 'p'), 'c1', 'https://h/o/r/pull/7', 'b', 'q');
  assert.deepEqual(readViewed(writeViewed(v)), v);
  assert.deepEqual(readViewed(null), {});
  assert.deepEqual(readViewed('not json'), {});
  assert.deepEqual(readViewed('[1]'), {});
  assert.deepEqual(readViewed(JSON.stringify({ c1: { '': { a: 'p', b: 3 }, x: 'no' }, c2: 5, c3: { '': {} } })), {
    c1: { '': { a: 'p' } },
  });
});

test("a tick counts as viewed while its print matches the file's, or while the file's is not known yet", () => {
  assert.equal(isViewed(null, 'p'), false);
  assert.equal(isViewed('p', 'p'), true);
  assert.equal(isViewed('p', 'q'), false);
  assert.equal(isViewed('p', null), true);
});

test("the count says how many of the list's files are viewed, and the chevron names its file", () => {
  assert.equal(viewedCount(0, 2), '0 / 2 viewed');
  assert.equal(viewedCount(1, 5), '1 / 5 viewed');
  assert.equal(diffToggleLabel('src/a.ts'), 'Diff of src/a.ts');
});

test('a file is open only when its chevron chose so: with no choice it is closed, viewed or not', () => {
  assert.equal(fileOpen(undefined), false);
  assert.equal(fileOpen(true), true);
  assert.equal(fileOpen(false), false);
});

test('the list is all open only when every file is; the button then collapses, else it expands', () => {
  assert.equal(allOpen([true, true]), true);
  assert.equal(allOpen([true, false]), false);
  assert.equal(allOpen([false, false]), false);
  assert.equal(allOpen([]), false);
  assert.equal(toggleAllLabel(true), 'Collapse all files');
  assert.equal(toggleAllLabel(false), 'Expand all files');
});

test('#446: only an open PR can be merged, and the button and path are named for it', () => {
  assert.equal(canMerge({ state: 'open' }), true);
  assert.equal(canMerge({ state: 'merged' }), false);
  assert.equal(canMerge({ state: 'closed' }), false);
  assert.equal(
    mergePath('c1', 'https://github.com/o/r/pull/7'),
    '/c1/prs/merge?url=https%3A%2F%2Fgithub.com%2Fo%2Fr%2Fpull%2F7',
  );
});

test('#446: a merge that leaves the PR open says so; a merged or detached one says nothing', () => {
  const pr = (n: number, state: 'open' | 'merged' | 'closed') =>
    ({ url: `https://github.com/o/r/pull/${n}`, number: n, title: '', head: '', state }) as const;
  const url = 'https://github.com/o/r/pull/7';
  assert.equal(mergeNotice([pr(7, 'merged')], url), null);
  assert.equal(mergeNotice([pr(8, 'open')], url), null, 'detached meanwhile');
  assert.match(mergeNotice([pr(7, 'open')], url) ?? '', /^#7: /);
  assert.match(mergeNotice([pr(7, 'open')], url) ?? '', /GitHub hasn't reported it merged/);
});

test('#446: Merge asks first: the first click arms it as "Confirm ?", the second merges', () => {
  assert.deepEqual(mergeStep(false, { number: 7 }), {
    text: 'Merge',
    label: 'Merge pull request #7',
    click: 'arm',
  });
  assert.deepEqual(mergeStep(true, { number: 7 }), {
    text: 'Confirm ?',
    label: 'Confirm merging pull request #7',
    click: 'merge',
  });
});
