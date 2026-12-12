import assert from 'node:assert/strict';
import { test } from 'node:test';
import { keepsTokenInAddress, localAppUrl, pageLink, parseToken } from './parse.ts';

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

test("F14.1: localAppUrl names the page it came from: the Factory's copy for the Factory page", () => {
  const t = 'a'.repeat(32);
  assert.equal(
    localAppUrl('http://127.0.0.1:7681', t, '/app/factory/'),
    `http://tabsh.localhost:7681/app/factory/#token=${t}`,
  );
  assert.equal(localAppUrl('http://127.0.0.1:7681', null, '/app/'), 'http://tabsh.localhost:7681/app/');
});

test('localAppUrl swaps 127.0.0.1 and localhost for tabsh.localhost', () => {
  assert.equal(localAppUrl('http://127.0.0.1:7681', null), 'http://tabsh.localhost:7681/app/');
  assert.equal(localAppUrl('http://localhost:9000', 'ab'), 'http://tabsh.localhost:9000/app/#token=ab');
});

test('F14.2: a page link keeps the token in its fragment only when this page is on another device', () => {
  const t = 'c'.repeat(32);
  const at = (hostname: string) => ({ hostname, search: '', hash: `#token=${t}` });
  // Another device reaches the daemon by its IP: the link keeps the token, as the address does.
  assert.equal(pageLink('factory', at('100.86.117.9')), `/app/factory/#token=${t}`);
  assert.equal(pageLink('board', at('192.168.1.2')), `/app/#token=${t}`);
  // This machine: never, even before the page has cleared the pairing link's fragment.
  for (const host of ['127.0.0.1', 'localhost', 'tabsh.localhost', 'tabsh.cc', '[::1]']) {
    assert.equal(pageLink('factory', at(host)), '/app/factory/', host);
  }
});
