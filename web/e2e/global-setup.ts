// Made once per run, before any worker starts: the `crowd` directory (see
// fixture.ts). Creating and deleting its 20,001 files floods macOS's file
// event service, which every process shares, so a worker doing it mid-run
// left the other worker's daemon hearing its files change seconds late
// (#263). Returns the teardown that removes it once every spec is done.
import { closeSync, mkdtempSync, openSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export default function globalSetup(): () => void {
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-crowd-')));
  for (let i = 0; i <= 20_000; i++) closeSync(openSync(path.join(dir, `f${i}`), 'w'));
  process.env.TABSH_E2E_CROWD = dir; // the workers inherit it
  return () => rmSync(dir, { recursive: true, force: true });
}
