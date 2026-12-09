// Runs the daemon's binary as a subcommand (`tabsh pr add …`), the way an agent
// in a card's terminal does: with that card's TABSH_SESSION_ID, the daemon's
// TABSH_URL, and TABSH_DB beside the daemon's token so the CLI reads it.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Daemon } from '../daemon.ts';

// The binary `daemon.ts` starts; TABSH_BIN overrides it.
const defaultBin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../target/debug/tabsh');

export interface CliResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

export function runCli(daemon: Daemon, args: string[], sessionId: string | null): Promise<CliResult> {
  const bin = process.env.TABSH_BIN ?? defaultBin;
  const env: Record<string, string | undefined> = {
    ...process.env,
    TABSH_URL: daemon.baseUrl,
    TABSH_DB: path.join(daemon.dir, 'state.db'),
  };
  if (sessionId) env.TABSH_SESSION_ID = sessionId;
  else delete env.TABSH_SESSION_ID;
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => (stdout += chunk));
    child.stderr.on('data', (chunk) => (stderr += chunk));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}
