import { defineConfig } from '@playwright/test';

// The e2e specs drive a real daemon (see e2e/daemon.ts) and the daemon's own
// copy of the app page, so they run in chromium only. Each worker gets its own
// daemon, port and state dir (e2e/fixture.ts), so two workers run spec files in
// parallel (about 40% faster); tests within a file still run in order. Debug a
// flaky spec with `--workers=1`.
export default defineConfig({
  testDir: 'e2e',
  globalSetup: './e2e/global-setup.ts',
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  fullyParallel: false,
  workers: 2,
  reporter: [['list']],
  use: {
    browserName: 'chromium',
  },
});
