import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CardPr } from './model.ts';
import { canCreatePr, createdPr, firstPrBadge, prBadge, worktreeBody, worktreeToggle } from './worktree.ts';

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

test('PR badge maps open, merged and closed; unknown is no badge', () => {
  // A wrong mapping would show the wrong state on the card after Create PR.
  assert.deepEqual(prBadge('open'), { state: 'open', label: 'Open' });
  assert.deepEqual(prBadge('merged'), { state: 'merged', label: 'Merged' });
  assert.deepEqual(prBadge('closed'), { state: 'closed', label: 'Closed' });
  assert.equal(prBadge('OPEN'), null);
  assert.equal(prBadge(null), null);
  assert.equal(prBadge(undefined), null);
});

const pr = (url: string, state: string, head = 'fix/it'): CardPr =>
  ({ url, number: Number(url.split('/').pop()), title: '', head, state }) as CardPr;

test("the board's badge is the first PR the card holds, linking to it", () => {
  // A badge read from anything but prs[0] would show another PR's state or link.
  assert.deepEqual(
    firstPrBadge([pr('https://github.com/o/r/pull/7', 'merged'), pr('https://github.com/o/r/pull/8', 'open')]),
    { state: 'merged', label: 'Merged', url: 'https://github.com/o/r/pull/7' },
  );
  assert.equal(firstPrBadge([]), null);
  assert.equal(firstPrBadge([pr('https://github.com/o/r/pull/7', 'draft')]), null);
});

test('F6.2: Create PR is offered until the card holds an open or merged PR from its branch', () => {
  const branch = 'tabsh/abc';
  const offer = (prs: CardPr[], b: string | null = branch) => canCreatePr({ branch: b, prs });
  assert.equal(offer([]), true);
  assert.equal(offer([pr('https://github.com/o/r/pull/1', 'open', branch)]), false);
  assert.equal(offer([pr('https://github.com/o/r/pull/1', 'merged', branch)]), false);
  // A closed one from the branch, or only other PRs, does not hide it.
  assert.equal(offer([pr('https://github.com/o/r/pull/1', 'closed', branch)]), true);
  assert.equal(offer([pr('https://github.com/o/r/pull/1', 'open', 'fix/it')]), true);
  // A plain card has no branch to push.
  assert.equal(offer([], null), false);
});

test('Create PR opens the PR it made: the open branch PR, not a later closed one', () => {
  const branch = 'tabsh/abc';
  const made = (prs: CardPr[]) => createdPr({ branch, prs })?.url;
  // Held first: a closed #2 attached later must not be what the popup opens.
  assert.equal(
    made([
      pr('https://github.com/o/r/pull/9', 'open', 'fix/it'),
      pr('https://github.com/o/r/pull/1', 'open', branch),
      pr('https://github.com/o/r/pull/2', 'closed', branch),
    ]),
    'https://github.com/o/r/pull/1',
  );
  // gh linked a merged or closed one: the branch's last.
  assert.equal(
    made([
      pr('https://github.com/o/r/pull/1', 'closed', branch),
      pr('https://github.com/o/r/pull/3', 'merged', branch),
    ]),
    'https://github.com/o/r/pull/3',
  );
  assert.equal(made([pr('https://github.com/o/r/pull/9', 'open', 'fix/it')]), undefined);
});
