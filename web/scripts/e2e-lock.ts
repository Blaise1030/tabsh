// One e2e run at a time per machine. Several agent sessions running the suite
// at once overload the machine (swap, load average in the hundreds), and specs
// that pass alone then fail on timing. A run takes the lock in Playwright's
// global setup, before any daemon or browser starts, and frees it at teardown.
//
// The lock is a directory: mkdir either creates it or fails, so two runs can't
// both take it. Inside, owner.json names the run that holds it. A lock whose
// owner process is gone (a killed run) is taken over.
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

interface Owner {
  pid: number;
  cwd: string;
  started: number;
}

export interface LockOptions {
  path: string;
  pid?: number;
  cwd?: string;
  isAlive?: (pid: number) => boolean;
  pollMs?: number;
  // How long a lock with no owner.json yet counts as being written by its
  // creator, rather than left behind half-made.
  staleNoOwnerMs?: number;
  // A lock held longer than this is taken over even if its pid is alive: the
  // run died and an unrelated process reused its pid.
  maxAgeMs?: number;
  log?: (message: string) => void;
}

// Machine-wide, not os.tmpdir(): sessions can run with different TMPDIRs.
const defaultPath = '/tmp/tabsh-e2e.lock';

// TABSH_E2E_LOCK=off (or 0) turns the lock off; any other value is its path.
export function lockPathFromEnv(env: Record<string, string | undefined>): string | null {
  const value = env.TABSH_E2E_LOCK?.trim();
  if (!value) return defaultPath;
  if (value === 'off' || value === '0') return null;
  return value;
}

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: the process exists but belongs to someone else.
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
}

function readOwner(lock: string): Owner | null {
  try {
    return JSON.parse(readFileSync(path.join(lock, 'owner.json'), 'utf8')) as Owner;
  } catch {
    return null;
  }
}

function ageMs(lock: string): number {
  try {
    return Date.now() - statSync(lock).mtimeMs;
  } catch {
    return 0;
  }
}

function describe(owner: Owner): string {
  const since = new Date(owner.started).toLocaleTimeString();
  return `pid ${owner.pid} in ${owner.cwd}, since ${since}`;
}

// Resolves once this run holds the lock, with the function that frees it.
export async function acquireE2eLock(options: LockOptions): Promise<() => void> {
  const lock = options.path;
  const me: Owner = { pid: options.pid ?? process.pid, cwd: options.cwd ?? process.cwd(), started: Date.now() };
  const isAlive = options.isAlive ?? processAlive;
  const pollMs = options.pollMs ?? 1_000;
  const staleNoOwnerMs = options.staleNoOwnerMs ?? 30_000;
  const log = options.log ?? ((message: string) => console.log(message));
  const waitStarted = Date.now();
  let lastNotice = 0;

  const maxAgeMs = options.maxAgeMs ?? 3 * 60 * 60 * 1000;
  const guard = `${lock}.takeover`;

  const take = (): boolean => {
    try {
      mkdirSync(lock);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
      throw error;
    }
    writeFileSync(path.join(lock, 'owner.json'), JSON.stringify(me));
    return true;
  };

  // Why the current lock can be taken over, or null while its holder counts as live.
  const staleReason = (): string | null => {
    const owner = readOwner(lock);
    if (!owner) {
      return ageMs(lock) > staleNoOwnerMs
        ? `${lock} has no owner and is older than ${staleNoOwnerMs / 1000} s`
        : null;
    }
    if (!isAlive(owner.pid)) return `the run that held it (pid ${owner.pid}) is no longer running`;
    // A pid can be reused by an unrelated process once its run has died.
    if (Date.now() - owner.started > maxAgeMs) return `it has been held since ${describe(owner)}, too long to be live`;
    return null;
  };

  // Takes over a stale lock. Two waiting runs can both see it stale, so the
  // removal happens under a second lock, `<lock>.takeover`, and only after
  // checking again that the lock is still the stale one: otherwise the slower
  // run would delete the lock the faster one had just taken.
  const takeOver = (): boolean => {
    try {
      mkdirSync(guard);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      // A guard is held for microseconds; an old one was left by a run that died holding it.
      if (ageMs(guard) > 10_000) rmSync(guard, { recursive: true, force: true });
      return false;
    }
    try {
      const reason = staleReason();
      if (!reason) return false;
      log(`e2e lock: ${reason}; taking it over.`);
      rmSync(lock, { recursive: true, force: true });
      return take();
    } finally {
      rmSync(guard, { recursive: true, force: true });
    }
  };

  for (;;) {
    if (take() || (staleReason() && takeOver())) {
      if (lastNotice) log(`e2e lock: taken after waiting ${Math.round((Date.now() - waitStarted) / 1000)} s.`);
      break;
    }
    if (Date.now() - lastNotice >= 60_000) {
      const owner = readOwner(lock);
      const who = owner ? describe(owner) : 'a run that is starting';
      log(`e2e lock: waiting for another e2e run on this machine (${who}). Set TABSH_E2E_LOCK=off to skip.`);
      lastNotice = Date.now();
    }
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }

  return () => {
    // Only free a lock this run still holds.
    if (readOwner(lock)?.pid === me.pid) rmSync(lock, { recursive: true, force: true });
  };
}
