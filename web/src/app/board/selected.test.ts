import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isOpenCard } from './selected.ts';

const a = { id: 'a' };

test('the card shown in the open drawer is the open one', () => {
  assert.equal(isOpenCard('a', a, true), true);
});

test('another card is not the open one', () => {
  assert.equal(isOpenCard('b', a, true), false);
});

test('with the drawer closed no card is the open one, even the last active', () => {
  assert.equal(isOpenCard('a', a, false), false);
});

test('with no active card none is the open one', () => {
  assert.equal(isOpenCard('a', null, true), false);
});
