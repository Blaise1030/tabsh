import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_PR_TAB,
  descriptionLabel,
  NO_DESCRIPTION,
  NO_PR_YET,
  PR_TABS,
  prDescriptionPath,
} from './description.ts';

test("a PR's description is asked for by its URL, encoded", () => {
  assert.equal(
    prDescriptionPath('s1', 'https://github.com/o/r/pull/7'),
    '/s1/prs/description?url=https%3A%2F%2Fgithub.com%2Fo%2Fr%2Fpull%2F7',
  );
});

test('the tabs are Description then Files changed, and Files changed is the default', () => {
  assert.deepEqual(
    PR_TABS.map((t) => t.label),
    ['Description', 'Files changed'],
  );
  assert.equal(DEFAULT_PR_TAB, 'files');
});

test('what the description view says', () => {
  assert.equal(NO_DESCRIPTION, 'No description provided.');
  assert.equal(NO_PR_YET, 'No pull request yet');
  assert.equal(descriptionLabel({ number: 7 }), 'Description of #7');
});
