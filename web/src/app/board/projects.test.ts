import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addProject,
  filterProjects,
  initialProject,
  nextLastProject,
  type Project,
  removeProject,
  seedProjects,
} from './projects.ts';

const p = (name: string, path: string): Project => ({ name, path });

test('filterProjects keeps projects whose name or path match, case-insensitive; order stays', () => {
  const list = [p('Tabsh', '/Users/a/code/tabsh'), p('Notes', '/tmp/notes'), p('Other', '/Users/a/code/other')];
  assert.deepEqual(filterProjects(list, 'TAB'), [list[0]]);
  assert.deepEqual(filterProjects(list, '/tmp'), [list[1]]);
  assert.deepEqual(filterProjects(list, ''), list);
  assert.deepEqual(filterProjects(list, 'nope'), []);
});

test('seedProjects fills from recent card folders, newest first, skips worktrees, caps at 8', () => {
  const cards = [
    { card: { cwd: '/a/one', repo: null, statusAt: 10 } },
    { card: { cwd: '/b/two', repo: 'two', statusAt: 30 } }, // worktree: skipped
    { card: { cwd: '/c/three', repo: null, statusAt: 20 } },
    { card: { cwd: '/a/one', repo: null, statusAt: 5 } }, // duplicate path
    { card: { cwd: null, repo: null, statusAt: 40 } },
  ];
  assert.deepEqual(seedProjects(cards), [p('three', '/c/three'), p('one', '/a/one')]);

  const many = Array.from({ length: 10 }, (_, i) => ({
    card: { cwd: `/p/proj${i}`, repo: null, statusAt: i },
  }));
  assert.equal(seedProjects(many).length, 8);
  assert.equal(seedProjects(many)[0].name, 'proj9');
});

test('seedProjects names a project by the folder last segment', () => {
  assert.deepEqual(seedProjects([{ card: { cwd: '/Users/a/code/my-app', repo: null, statusAt: 1 } }]), [
    p('my-app', '/Users/a/code/my-app'),
  ]);
});

test('initialProject prefers lastProject when it is still in the list', () => {
  const list = [p('A', '/a'), p('B', '/b')];
  assert.equal(initialProject(list, '/b'), list[1]);
  assert.equal(initialProject(list, '/gone'), list[0]);
  assert.equal(initialProject(list, ''), list[0]);
  assert.equal(initialProject([], '/a'), undefined);
});

test('nextLastProject updates only for a saved project, not a one-off folder', () => {
  assert.equal(nextLastProject('/old', '/new', false), '/new');
  assert.equal(nextLastProject('/old', '/tmp/once', true), '/old');
});

test('addProject appends a new project named by basename, or returns the existing one', () => {
  const list = [p('one', '/a/one')];
  assert.deepEqual(addProject(list, '/b/two'), {
    list: [p('one', '/a/one'), p('two', '/b/two')],
    chosen: p('two', '/b/two'),
  });
  assert.deepEqual(addProject(list, '/a/one'), { list, chosen: list[0] });
});

test('removeProject drops the path and leaves the rest', () => {
  const list = [p('A', '/a'), p('B', '/b'), p('C', '/c')];
  assert.deepEqual(removeProject(list, '/b'), [p('A', '/a'), p('C', '/c')]);
  assert.deepEqual(removeProject(list, '/gone'), list);
});
