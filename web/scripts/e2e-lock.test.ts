import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { acquireE2eLock, lockPathFromEnv } from './e2e-lock.ts';

function freshPath(): string {
  return path.join(mkdtempSync(path.join(tmpdir(), 'tabsh-lock-test-')), 'e2e.lock');
}

function holdAs(lock: string, pid: number): void {
  mkdirSync(lock);
  writeFileSync(path.join(lock, 'owner.json'), JSON.stringify({ pid, cwd: '/elsewhere', started: Date.now() }));
}

test('a free lock is taken at once, owned by this run, and released', async () => {
  const lock = freshPath();
  const release = await acquireE2eLock({ path: lock, pid: 4242, log: () => {} });
  assert.equal(JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')).pid, 4242);
  release();
  assert.equal(existsSync(lock), false);
});

test('a run waits while another live run holds the lock, says who, and starts once it is released', async () => {
  const lock = freshPath();
  holdAs(lock, 111);
  const logs: string[] = [];
  let acquired = false;
  const pending = acquireE2eLock({
    path: lock,
    pid: 222,
    isAlive: () => true,
    pollMs: 5,
    log: (m) => logs.push(m),
  }).then((release) => {
    acquired = true;
    return release;
  });
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(acquired, false, 'must not start while the other run holds the lock');
  assert.match(logs.join('\n'), /pid 111/);
  assert.match(logs.join('\n'), /\/elsewhere/);

  // The other run finishes.
  const { rmSync } = await import('node:fs');
  rmSync(lock, { recursive: true });
  const release = await pending;
  assert.equal(JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')).pid, 222);
  release();
});

test('a lock left by a run that died is taken over', async () => {
  const lock = freshPath();
  holdAs(lock, 999_999);
  const logs: string[] = [];
  const release = await acquireE2eLock({
    path: lock,
    pid: 333,
    isAlive: (pid) => pid !== 999_999,
    pollMs: 5,
    log: (m) => logs.push(m),
  });
  assert.equal(JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')).pid, 333);
  assert.match(logs.join('\n'), /999999.*(no longer running|died)/);
  release();
});

test('a lock with no owner yet is waited on while fresh and taken over once old', async () => {
  const lock = freshPath();
  mkdirSync(lock); // another run is between creating the lock and writing its owner
  let acquired = false;
  const pending = acquireE2eLock({ path: lock, pid: 444, pollMs: 5, staleNoOwnerMs: 60_000, log: () => {} }).then(
    (release) => {
      acquired = true;
      return release;
    },
  );
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(acquired, false);
  const old = new Date(Date.now() - 120_000);
  utimesSync(lock, old, old);
  const release = await pending;
  assert.equal(JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')).pid, 444);
  release();
});

test('release leaves a lock that another run has since taken', async () => {
  const lock = freshPath();
  const release = await acquireE2eLock({ path: lock, pid: 555, log: () => {} });
  writeFileSync(path.join(lock, 'owner.json'), JSON.stringify({ pid: 666, cwd: '/other', started: Date.now() }));
  release();
  assert.equal(existsSync(lock), true);
});

test('the lock is on by default at one machine-wide path, can move, and can be turned off', () => {
  assert.equal(lockPathFromEnv({}), '/tmp/tabsh-e2e.lock');
  assert.equal(lockPathFromEnv({ TABSH_E2E_LOCK: '/x/y.lock' }), '/x/y.lock');
  assert.equal(lockPathFromEnv({ TABSH_E2E_LOCK: 'off' }), null);
  assert.equal(lockPathFromEnv({ TABSH_E2E_LOCK: '0' }), null);
});
