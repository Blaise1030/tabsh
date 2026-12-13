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

test('a free lock is taken at once, owned by this run, and released', { timeout: 5_000 }, async () => {
  const lock = freshPath();
  const release = await acquireE2eLock({ path: lock, pid: 4242, log: () => {} });
  assert.equal(JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')).pid, 4242);
  release();
  assert.equal(existsSync(lock), false);
});

test('a run waits while another live run holds the lock, says who, and starts once it is released', { timeout: 5_000 }, async () => {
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

test('a lock left by a run that died is taken over', { timeout: 5_000 }, async () => {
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

test('a lock with no owner yet is waited on while fresh and taken over once old', { timeout: 5_000 }, async () => {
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

test('release leaves a lock that another run has since taken', { timeout: 5_000 }, async () => {
  const lock = freshPath();
  const release = await acquireE2eLock({ path: lock, pid: 555, log: () => {} });
  writeFileSync(path.join(lock, 'owner.json'), JSON.stringify({ pid: 666, cwd: '/other', started: Date.now() }));
  release();
  assert.equal(existsSync(lock), true);
});

test('the lock is on by default at one machine-wide path, can move, and can be turned off', { timeout: 5_000 }, () => {
  assert.equal(lockPathFromEnv({}), '/tmp/tabsh-e2e.lock');
  assert.equal(lockPathFromEnv({ TABSH_E2E_LOCK: '/x/y.lock' }), '/x/y.lock');
  assert.equal(lockPathFromEnv({ TABSH_E2E_LOCK: 'off' }), null);
  assert.equal(lockPathFromEnv({ TABSH_E2E_LOCK: '0' }), null);
});

test('two runs that find the same dead lock never both take it', { timeout: 5_000 }, async () => {
  const lock = freshPath();
  holdAs(lock, 999_999);
  let releaseA: (() => void) | undefined;
  let bAcquired = false;
  // B sees the dead owner; at that moment A also finds it dead and takes over
  // first (its acquire runs synchronously inside B's check).
  const pendingB = acquireE2eLock({
    path: lock,
    pid: 2,
    pollMs: 5,
    log: () => {},
    isAlive: (pid) => {
      if (pid === 999_999 && !releaseA) {
        acquireE2eLock({ path: lock, pid: 1, isAlive: (p) => p !== 999_999, log: () => {} }).then((r) => {
          releaseA = r;
        });
      }
      return pid !== 999_999;
    },
  }).then((release) => {
    bAcquired = true;
    return release;
  });
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')).pid, 1, 'A holds the lock');
  assert.equal(bAcquired, false, 'B must wait for A, not delete its fresh lock');
  releaseA?.();
  const releaseB = await pendingB;
  assert.equal(JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')).pid, 2);
  releaseB();
});

test('a lock held for hours is taken over even if its pid is alive (reused pid)', { timeout: 5_000 }, async () => {
  const lock = freshPath();
  mkdirSync(lock);
  writeFileSync(
    path.join(lock, 'owner.json'),
    JSON.stringify({ pid: 777, cwd: '/old', started: Date.now() - 4 * 60 * 60 * 1000 }),
  );
  const logs: string[] = [];
  const release = await acquireE2eLock({ path: lock, pid: 888, isAlive: () => true, log: (m) => logs.push(m) });
  assert.equal(JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')).pid, 888);
  assert.match(logs.join('\n'), /too long to be live/);
  release();
});
