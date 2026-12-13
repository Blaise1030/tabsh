// Runs once per Playwright run, before any worker starts.
//
// First it waits for the machine-wide e2e lock (scripts/e2e-lock.ts), so only
// one e2e run uses this machine at a time: parallel agent sessions running the
// suite together overload it and make specs fail on timing.
//
// Then it makes the `crowd` directory (see fixture.ts). Creating and deleting
// its 20,001 files floods macOS's file event service, which every process
// shares, so a worker doing it mid-run left the other worker's daemon hearing
// its files change seconds late (#263).
//
// Returns the teardown that removes the crowd and frees the lock once every
// spec is done.
import { closeSync, mkdtempSync, openSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { acquireE2eLock, lockPathFromEnv } from '../scripts/e2e-lock.ts';

export default async function globalSetup(): Promise<() => void> {
  const lockPath = lockPathFromEnv(process.env);
  const releaseLock = lockPath ? await acquireE2eLock({ path: lockPath }) : () => {};
  // Teardown doesn't run if the process is killed; free the lock on any exit.
  process.on('exit', releaseLock);

  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-crowd-')));
  for (let i = 0; i <= 20_000; i++) closeSync(openSync(path.join(dir, `f${i}`), 'w'));
  process.env.TABSH_E2E_CROWD = dir; // the workers inherit it
  return () => {
    rmSync(dir, { recursive: true, force: true });
    releaseLock();
  };
}
