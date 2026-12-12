import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PAGE_PATHS, pageHref, pageKindOf, pageRow } from './page.ts';

test('F14.1: a page names itself in its meta tag; anything else is the board', () => {
  assert.equal(pageKindOf('factory'), 'factory');
  assert.equal(pageKindOf('board'), 'board');
  assert.equal(pageKindOf(''), 'board');
  assert.equal(pageKindOf(undefined), 'board');
  assert.equal(pageKindOf('Factory'), 'board');
  assert.deepEqual(PAGE_PATHS, { board: '/app/', factory: '/app/factory/' });
});

test('F14.2: a link to the other page is its path alone on this machine: no token, no place', () => {
  assert.equal(pageHref('factory', { search: '', hash: '', keepsToken: false }), '/app/factory/');
  // The place (tab, view, file) belongs to the page it was on.
  assert.equal(pageHref('board', { search: '?tab=x&view=terms&file=%2Fa', hash: '', keepsToken: false }), '/app/');
  // The page draws its links before it clears the pairing link's fragment: on this machine it is never carried.
  assert.equal(
    pageHref('factory', { search: '', hash: `#token=${'a'.repeat(32)}`, keepsToken: false }),
    '/app/factory/',
  );
});

test('F14.2: a ?daemon= override is kept, so the other page talks to the same daemon', () => {
  assert.equal(
    pageHref('factory', { search: '?daemon=http%3A%2F%2F127.0.0.1%3A9000&tab=x', hash: '', keepsToken: false }),
    '/app/factory/?daemon=http%3A%2F%2F127.0.0.1%3A9000',
  );
});

test("F14.2: another device keeps the token in the link's fragment, as it keeps it in its own address", () => {
  const t = 'b'.repeat(32);
  assert.equal(pageHref('board', { search: '', hash: `#token=${t}`, keepsToken: true }), `/app/#token=${t}`);
  // Only the token's fragment is carried.
  assert.equal(pageHref('board', { search: '', hash: '#other', keepsToken: true }), '/app/');
  assert.equal(pageHref('board', { search: '', hash: '', keepsToken: true }), '/app/');
});

test("F14.4: the palette's page row goes to the other page: Open Factory on the board, Back to the board on the Factory", () => {
  assert.deepEqual(pageRow('board'), { to: 'factory', label: 'Open Factory' });
  assert.deepEqual(pageRow('factory'), { to: 'board', label: 'Back to the board' });
});
