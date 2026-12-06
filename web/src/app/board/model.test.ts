import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  asStatus,
  type Card,
  clippedTooltip,
  dropOrder,
  fittingCount,
  folderName,
  foldersOf,
  group,
  recentFolders,
  shortPath,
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
  prUrl: null,
  prState: null,
  prError: null,
  cleanupNote: null,
});
const item = (id: string, status: Card['status'], cwd: string | null = null, statusAt = 0) => ({
  id,
  card: card(status, cwd, statusAt),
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

test('a clipped label keeps its full text for the tooltip', () => {
  assert.equal(clippedTooltip('~/code/shop/src/app', 180, 80), '~/code/shop/src/app');
  assert.equal(clippedTooltip('~/code/shop', 80, 80), '');
  assert.equal(clippedTooltip('~/code/shop', 81, 80), '');
  assert.equal(clippedTooltip('', 180, 80), '');
});

test('tags that fit stay visible, and the overflow chip takes a slot once any are hidden', () => {
  assert.equal(fittingCount([20, 20, 20], 4, 100, 16), 3);
  assert.equal(fittingCount([20, 20, 20, 20], 4, 70, 16), 2);
  assert.equal(fittingCount([40, 40], 4, 30, 16), 0);
  assert.equal(fittingCount([10, 10], 4, 24, 16), 2);
});

test('attached images follow the prompt, one path a line', () => {
  assert.equal(withImages('Fix the header', []), 'Fix the header');
  assert.equal(withImages('Fix the header', ['/u/a.png', '/u/b.png']), 'Fix the header\n\n/u/a.png\n/u/b.png');
});
