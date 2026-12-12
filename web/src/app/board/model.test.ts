import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  asStatus,
  boardPrBadges,
  type Card,
  type CardPr,
  displayTitle,
  dropOrder,
  focusRegions,
  foldedStatuses,
  folderName,
  foldersOf,
  group,
  inScope,
  prMark,
  projectInitials,
  projectOf,
  prsOf,
  recentFolders,
  rowLine2,
  shortPath,
  showAgentIcons,
  since,
  tagsInUse,
  withImages,
} from './model.ts';

const card = (status: Card['status'], cwd: string | null = null, statusAt = 0): Card => ({
  status,
  statusAt,
  note: null,
  cwd,
  prompt: null,
  command: null,
  agent: null,
  branch: null,
  prs: [],
  prError: null,
  cleanupNote: null,
  repo: null,
  factoryRepo: null,
  factoryIssue: null,
  factoryStage: null,
});
const item = (id: string, status: Card['status'], cwd: string | null = null, statusAt = 0) => ({
  id,
  card: card(status, cwd, statusAt),
});

test('a card holds the prs the daemon sends', () => {
  const prs = [
    { url: 'https://github.com/o/r/pull/7', number: 7, title: 'Fix it', head: 'fix/it', state: 'open' as const },
  ];
  assert.deepEqual(prsOf({ prs, pr_url: 'https://github.com/o/r/pull/7', pr_state: 'open', branch: null }), prs);
  assert.deepEqual(prsOf({ prs: [], pr_url: null, pr_state: null }), []);
});

test("F6.7: an older daemon's pr_url, with no prs, is a one-PR list", () => {
  // An older daemon sends no `prs`: without this the card would show no badge.
  assert.deepEqual(prsOf({ pr_url: 'https://github.com/o/r/pull/42', pr_state: 'merged', branch: 'tabsh/x' }), [
    { url: 'https://github.com/o/r/pull/42', number: 42, title: '', head: 'tabsh/x', state: 'merged' },
  ]);
  assert.deepEqual(prsOf({ pr_url: 'https://github.com/o/r/pull/3', pr_state: 'open' }), [
    { url: 'https://github.com/o/r/pull/3', number: 3, title: '', head: '', state: 'open' },
  ]);
  assert.deepEqual(prsOf({ pr_url: null, pr_state: null }), []);
  assert.deepEqual(prsOf({ pr_url: '', pr_state: '' }), [], 'an older pr event with no PR');
});

const heldPr = (number: number, state: CardPr['state'] = 'open'): CardPr => ({
  url: `https://github.com/o/r/pull/${number}`,
  number,
  title: `PR ${number}`,
  head: `b${number}`,
  state,
});

test('F3.2: one to three PRs are one badge each, reading "#<number> <State>", linking to each, in added order', () => {
  const { badges, more } = boardPrBadges([heldPr(9, 'merged'), heldPr(7), heldPr(8, 'closed')]);
  assert.deepEqual(badges, [
    { state: 'merged', label: '#9 Merged', number: 9, url: 'https://github.com/o/r/pull/9' },
    { state: 'open', label: '#7 Open', number: 7, url: 'https://github.com/o/r/pull/7' },
    { state: 'closed', label: '#8 Closed', number: 8, url: 'https://github.com/o/r/pull/8' },
  ]);
  assert.equal(more, null);
  // A card holding one PR shows its number too.
  assert.deepEqual(boardPrBadges([heldPr(376)]).badges, [
    { state: 'open', label: '#376 Open', number: 376, url: 'https://github.com/o/r/pull/376' },
  ]);
  assert.deepEqual(boardPrBadges([]), { badges: [], more: null });
  // A state the board has no colour for shows no badge, as before.
  assert.deepEqual(boardPrBadges([{ ...heldPr(7), state: 'draft' as CardPr['state'] }]).badges, []);
});

test('F3.3: past three PRs, the first three badges and "+N" whose title lists the rest', () => {
  const { badges, more } = boardPrBadges([7, 8, 9, 10, 11].map((n) => heldPr(n)));
  assert.deepEqual(
    badges.map((b) => b.url),
    [7, 8, 9].map((n) => `https://github.com/o/r/pull/${n}`),
  );
  assert.deepEqual(more, { label: '+2', title: '#10, #11' });
  assert.deepEqual(boardPrBadges([7, 8, 9, 10].map((n) => heldPr(n))).more, { label: '+1', title: '#10' });
});

test('#394 F4.1: the hovercard folds no PR into "+N": one badge per PR, in added order', () => {
  const { badges, more } = boardPrBadges(
    [7, 8, 9, 10, 11].map((n) => heldPr(n)),
    { all: true },
  );
  assert.deepEqual(
    badges.map((b) => b.label),
    ['#7 Open', '#8 Open', '#9 Open', '#10 Open', '#11 Open'],
  );
  assert.equal(more, null);
});

test('unknown statuses read as backlog', () => {
  assert.equal(asStatus('needs_input'), 'needs_input');
  assert.equal(asStatus('doing'), 'backlog');
  assert.equal(asStatus(undefined), 'backlog');
});

test('group keeps tab order within each status', () => {
  const g = group([item('a', 'completed'), item('b', 'backlog'), item('c', 'completed')]);
  assert.deepEqual(
    g.completed.map((x) => x.id),
    ['a', 'c'],
  );
  assert.deepEqual(g.archived, []);
});

test('since is short', () => {
  assert.equal(since(1000, 1030), 'now');
  assert.equal(since(1000, 1000 + 5 * 60), '5m');
  assert.equal(since(1000, 1000 + 3 * 3600), '3h');
  assert.equal(since(1000, 1000 + 2 * 86400), '2d');
  assert.equal(since(2000, 1000), 'now'); // clock skew
});

test('shortPath shortens home', () => {
  assert.equal(shortPath('/Users/jo/code/app'), '~/code/app');
  assert.equal(shortPath('/home/jo'), '~');
  assert.equal(shortPath('/tmp/x'), '/tmp/x');
  assert.equal(shortPath(null), '');
});

test('folderName is the last segment', () => {
  assert.equal(folderName('/Users/jo/Developer/copilot-worktree'), 'copilot-worktree');
  assert.equal(folderName('/home/jo'), '~');
  assert.equal(folderName('/tmp/x'), 'x');
  assert.equal(folderName(null), '');
});

test('folders are unique, newest first, and recent ones are capped', () => {
  const items = [
    item('a', 'backlog', '/a', 1),
    item('b', 'backlog', '/b', 3),
    item('c', 'backlog', '/a', 5),
    item('d', 'backlog', null, 9),
  ];
  assert.deepEqual(foldersOf(items), ['/a', '/b']);
  assert.deepEqual(recentFolders(items, 1), ['/a']);
});

test('tags in use follow the order they first appear', () => {
  assert.deepEqual(tagsInUse([{ tags: ['bug', 'ui'] }, { tags: ['ui', 'api'] }]), ['bug', 'ui', 'api']);
});

test('dropOrder puts the card before the target, or at the end of its column', () => {
  const items = [item('a', 'backlog'), item('b', 'in_progress'), item('c', 'backlog'), item('d', 'completed')];
  assert.deepEqual(dropOrder(items, 'd', 'backlog', 'c'), ['a', 'b', 'd', 'c']);
  assert.deepEqual(dropOrder(items, 'a', 'backlog', null), ['b', 'c', 'a', 'd']);
  assert.deepEqual(dropOrder(items, 'a', 'needs_input', null), ['b', 'c', 'd', 'a']);
});

test('attached images follow the prompt, one path a line', () => {
  assert.equal(withImages('Fix the header', []), 'Fix the header');
  assert.equal(withImages('Fix the header', ['/u/a.png', '/u/b.png']), 'Fix the header\n\n/u/a.png\n/u/b.png');
});

const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

test('focusRegions puts each status in its place: Needs input then Completed on top', () => {
  const r = focusRegions([
    item('b', 'backlog'),
    item('w', 'in_progress'),
    item('c', 'completed', null, 5),
    item('n', 'needs_input', null, 1),
    item('s', 'archived'),
  ]);
  assert.deepEqual(ids(r.top), ['n', 'c']);
  assert.deepEqual(ids(r.backlog), ['b']);
  assert.deepEqual(ids(r.working), ['w']);
  assert.deepEqual(ids(r.settled), ['s']);
});

test('focusRegions orders each top status by statusAt, newest first', () => {
  const r = focusRegions([
    item('n-old', 'needs_input', null, 10),
    item('c-new', 'completed', null, 90),
    item('n-new', 'needs_input', null, 50),
    item('c-old', 'completed', null, 20),
  ]);
  assert.deepEqual(ids(r.top), ['n-new', 'n-old', 'c-new', 'c-old']);
});

test('focusRegions puts the later card in the tab order first when statusAt is equal', () => {
  const r = focusRegions([
    item('first', 'needs_input', null, 7),
    item('mid', 'needs_input', null, 7),
    item('last', 'needs_input', null, 7),
  ]);
  assert.deepEqual(ids(r.top), ['last', 'mid', 'first']);
});

test('focusRegions keeps the tab order in the bottom groups, whatever statusAt says', () => {
  const r = focusRegions([
    item('b1', 'backlog', null, 1),
    item('w1', 'in_progress', null, 1),
    item('b2', 'backlog', null, 99),
    item('w2', 'in_progress', null, 50),
    item('s1', 'archived', null, 5),
    item('s2', 'archived', null, 500),
  ]);
  assert.deepEqual(ids(r.backlog), ['b1', 'b2']);
  assert.deepEqual(ids(r.working), ['w1', 'w2']);
  assert.deepEqual(ids(r.settled), ['s1', 's2']);
});

test('focusRegions gives empty arrays for a place with no cards, and for no cards at all', () => {
  assert.deepEqual(focusRegions([item('b', 'backlog')]), {
    top: [],
    backlog: [item('b', 'backlog')],
    working: [],
    settled: [],
  });
  assert.deepEqual(focusRegions([]), { top: [], backlog: [], working: [], settled: [] });
});

test('focusRegions places only the cards it is given, so a filtered list counts as given', () => {
  const all = [item('n1', 'needs_input', null, 1), item('n2', 'needs_input', null, 2), item('w1', 'in_progress')];
  const filtered = all.filter((x) => x.id !== 'n2' && x.id !== 'w1');
  const r = focusRegions(filtered);
  assert.deepEqual(ids(r.top), ['n1']);
  assert.equal(r.working.length, 0);
});

test('a card names its project: a worktree card its repo, else its folder', () => {
  assert.equal(projectOf({ repo: 'tabsh', cwd: '/x/.tabsh/worktrees/18ef2a' }), 'tabsh');
  assert.equal(projectOf({ repo: null, cwd: '/Users/me/code/my-site/' }), 'my-site');
  assert.equal(projectOf({ repo: null, cwd: null }), '~');
});

test('a project badge takes two letters', () => {
  assert.equal(projectInitials('tabsh'), 'TH');
  assert.equal(projectInitials('my-site'), 'MS');
  assert.equal(projectInitials('x'), 'X');
  assert.equal(projectInitials('~'), '~');
});

// Board rows: two lines (#392).
test("F1.2: a title loses Claude Code's leading spinner glyph and its space, and nothing else", () => {
  for (const glyph of ['✳', '✶', '✻', '✽', '✢', '⠂', '⠐', '⣿', '⠀']) {
    assert.equal(displayTitle(`${glyph} Fix login`), 'Fix login', glyph);
  }
  assert.equal(displayTitle('Fix login'), 'Fix login');
  // Only a glyph followed by a space, only at the start, only once.
  assert.equal(displayTitle('✳Fix login'), '✳Fix login');
  assert.equal(displayTitle('Fix ✳ login'), 'Fix ✳ login');
  assert.equal(displayTitle('✳ ✳ twice'), '✳ twice');
  assert.equal(displayTitle('★ Star'), '★ Star');
  // Just outside the Braille block.
  assert.equal(displayTitle('\u27FF Arrow'), '\u27FF Arrow');
  assert.equal(displayTitle('\u2900 Arrow'), '\u2900 Arrow');
  assert.equal(displayTitle('✳ '), '');
});

const full = (over: Partial<Card>): Card => ({ ...card('in_progress'), ...over });

test('F1.3: line 2 shows the PR error, else the note, else the cleanup note, else the status name', () => {
  const all = { prError: 'push failed', note: 'Pick a branch', cleanupNote: 'Kept: dirty' };
  assert.deepEqual(rowLine2(full(all)), { kind: 'pr-error', text: 'push failed' });
  assert.deepEqual(rowLine2(full({ ...all, prError: null })), { kind: 'note', text: 'Pick a branch' });
  assert.deepEqual(rowLine2(full({ ...all, prError: null, note: null })), { kind: 'cleanup', text: 'Kept: dirty' });
  assert.deepEqual(rowLine2(full({})), { kind: 'status', text: 'In progress' });
  assert.deepEqual(rowLine2(full({ status: 'archived' })), { kind: 'status', text: 'Archived' });
  // An empty string is absent too.
  assert.deepEqual(rowLine2(full({ prError: '', note: '', cleanupNote: '' })), { kind: 'status', text: 'In progress' });
});

test("F1.4: a Needs input card's note that only repeats the status falls through", () => {
  for (const note of ['Claude is waiting for your input', 'Agent finished its turn']) {
    assert.deepEqual(rowLine2(full({ status: 'needs_input', note })), { kind: 'status', text: 'Needs input' });
    assert.deepEqual(rowLine2(full({ status: 'needs_input', note, cleanupNote: 'Kept' })), {
      kind: 'cleanup',
      text: 'Kept',
    });
    // Only on a Needs input card, and only the exact text.
    assert.deepEqual(rowLine2(full({ status: 'completed', note })), { kind: 'note', text: note });
    assert.deepEqual(rowLine2(full({ status: 'needs_input', note: `${note}.` })), { kind: 'note', text: `${note}.` });
  }
});

const pr = (number: number, state: CardPr['state']): CardPr => ({
  url: `https://github.com/o/r/pull/${number}`,
  number,
  title: '',
  head: '',
  state,
});

test('F1.5: the PR mark reads #<number> for one PR, the count for more, coloured open, else merged, else closed', () => {
  assert.equal(prMark([]), null);
  assert.deepEqual(prMark([pr(7, 'merged')]), { label: '#7', state: 'merged' });
  assert.deepEqual(prMark([pr(3, 'closed'), pr(8, 'merged'), pr(9, 'open')]), { label: '3', state: 'open' });
  assert.deepEqual(prMark([pr(3, 'closed'), pr(8, 'merged')]), { label: '2', state: 'merged' });
  assert.deepEqual(prMark([pr(3, 'closed'), pr(4, 'closed')]), { label: '2', state: 'closed' });
});

test('F1.7: agent icons show once the shown cards come from two or more agent types', () => {
  assert.equal(showAgentIcons([]), false);
  assert.equal(showAgentIcons(['claude', 'claude', undefined]), false);
  assert.equal(showAgentIcons([undefined, undefined]), false);
  assert.equal(showAgentIcons(['claude', 'codex']), true);
  assert.equal(showAgentIcons(new Set(['claude', 'codex', 'claude'])), true);
});

test('F1.7: a folded group hides its cards: any heading in the list, only Focus groups, only Archived in columns', () => {
  const folded: Card['status'][] = ['backlog', 'needs_input', 'archived'];
  assert.deepEqual([...foldedStatuses('list', folded)].sort(), ['archived', 'backlog', 'needs_input']);
  // Focus's top (Needs input, Completed) has no heading, so never folds.
  assert.deepEqual([...foldedStatuses('focus', folded)].sort(), ['archived', 'backlog']);
  assert.deepEqual([...foldedStatuses('columns', folded)], ['archived']);
  assert.deepEqual([...foldedStatuses('list', [])], []);
});

test('F10.5: the board page ignores an event of the factory scope, whatever it is about', () => {
  assert.equal(inScope({ scope: 'factory' }, 'manual'), false);
  assert.equal(inScope({ scope: 'manual' }, 'manual'), true);
  // A resync is for every page; an older daemon sends no scope at all.
  assert.equal(inScope({ scope: 'all' }, 'manual'), true);
  assert.equal(inScope({}, 'manual'), true);
});

test('F10.4, F14.3: the board page ignores a factory event, the Factory page a manual one', () => {
  assert.equal(inScope({ scope: 'factory' }, 'manual'), false);
  assert.equal(inScope({ scope: 'manual' }, 'factory'), false);
  assert.equal(inScope({ scope: 'factory' }, 'factory'), true);
  assert.equal(inScope({ scope: 'manual' }, 'manual'), true);
  // A resync is for every page; an older daemon sends no scope at all.
  assert.equal(inScope({ scope: 'all' }, 'factory'), true);
  assert.equal(inScope({}, 'manual'), true);
});
