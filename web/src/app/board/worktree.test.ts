import assert from 'node:assert/strict';
import { test } from 'node:test';
import { worktreeBody, worktreeToggle } from './worktree.ts';

test('a repo answer enables the toggle and names the branch it will create', () => {
  assert.deepEqual(worktreeToggle({ root: '/repo', default_branch: 'main' }), {
    enabled: true,
    branchLabel: 'tabsh/<new card>',
  });
});

test('no repo, or no answer yet, disables the toggle', () => {
  assert.deepEqual(worktreeToggle({ repo: false }), { enabled: false, branchLabel: null });
  assert.deepEqual(worktreeToggle(null), { enabled: false, branchLabel: null });
});

test('an off toggle adds nothing to the create payload', () => {
  assert.deepEqual(worktreeBody(false), {});
  assert.deepEqual(worktreeBody(true), { worktree: true });
});
