import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keepsTokenInAddress, localAppUrl, parseToken } from './parse.ts';

test('keepsTokenInAddress only on another device reaching the daemon by IP', () => {
  for (const host of ['100.86.117.9', '192.168.1.2', '[fd7a:115c:a1e0::1]']) {
    assert.equal(keepsTokenInAddress(host), true, host);
  }
  for (const host of [
    'tabsh.cc',
    'localhost',
    'tabsh.localhost',
    '127.0.0.1',
    '127.1.2.3',
    '[::1]',
    '[::ffff:127.0.0.1]',
  ]) {
    assert.equal(keepsTokenInAddress(host), false, host);
  }
});

test('parseToken accepts a pairing link, a fragment or a bare token', () => {
  const t = 'a'.repeat(32);
  assert.equal(parseToken(`https://tabsh.cc/app/#token=${t}`), t);
  assert.equal(parseToken(`#token=${t}`), t);
  assert.equal(parseToken(`  ${t.toUpperCase()}  `), t.toUpperCase());
  assert.equal(parseToken('a'.repeat(31)), null);
  assert.equal(parseToken('hello'), null);
});

// F2.3, F3.1: the daemon's own page, never through /open.
test("localAppUrl is the daemon's /app/, with the token in the fragment only when given", () => {
  const t = 'a'.repeat(32);
  assert.equal(localAppUrl('http://192.168.1.2:7681', t), `http://192.168.1.2:7681/app/#token=${t}`);
  assert.equal(localAppUrl('http://192.168.1.2:7681', null), 'http://192.168.1.2:7681/app/');
  assert.equal(localAppUrl('http://192.168.1.2:7681/', null), 'http://192.168.1.2:7681/app/');
  assert.ok(!localAppUrl('http://192.168.1.2:7681', t).includes('/open'));
});

test('localAppUrl swaps 127.0.0.1 and localhost for tabsh.localhost', () => {
  assert.equal(localAppUrl('http://127.0.0.1:7681', null), 'http://tabsh.localhost:7681/app/');
  assert.equal(localAppUrl('http://localhost:9000', 'ab'), 'http://tabsh.localhost:9000/app/#token=ab');
});
