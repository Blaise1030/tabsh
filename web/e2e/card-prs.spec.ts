// Pull requests on any card (#367). Slice 1: an agent in a plain card's
// terminal attaches the PR it opened with `tabsh pr add <url>`, and the board
// shows that PR's badge without a reload. `gh` is faked through TABSH_GH.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { startDaemon } from './daemon.ts';
import { expect, openApp, setOnboarded, test } from './fixture.ts';
import { runCli } from './helpers/cli.ts';

const PR_URL = 'https://github.com/example/repo/pull/7';
const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });

// A `gh` that views PR_URL (typed with or without a trailing `/`) as an open PR
// titled "Fix it" from `fix/it`, and fails like gh for anything else.
function fakeGh(dir: string): string {
  const gh = path.join(dir, 'fake-gh');
  writeFileSync(
    gh,
    `#!/bin/sh
for last; do :; done
if [ "$1" = pr ] && [ "$2" = view ] && { [ "$last" = '${PR_URL}' ] || [ "$last" = '${PR_URL}/' ]; }; then
  echo '{"state":"OPEN","url":"${PR_URL}","number":7,"title":"Fix it","headRefName":"fix/it","baseRefName":"main","headRefOid":"abc"}'
  exit 0
fi
echo 'GraphQL: Could not resolve to a PullRequest' >&2
exit 1
`,
  );
  execFileSync('chmod', ['+x', gh]);
  return gh;
}

async function boardAlone(page: Page): Promise<void> {
  if (await page.locator('#frame').isVisible()) {
    await page.locator('#board-btn').click();
  }
  const close = page.locator('#drawer-close');
  if (await close.isVisible()) await close.click();
  await expect(page.locator('#frame')).toBeHidden();
}

test('an agent attaches its PR to a plain card', async ({ page }) => {
  test.setTimeout(60_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGh(ghDir) } });
  try {
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: 'Plain card with a PR', cwd: folder },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    await openApp(page, daemon);
    await boardAlone(page);
    const target = card(page, 'Plain card with a PR');
    await expect(target).toBeVisible();
    await expect(target.locator('a.pr-badge')).toHaveCount(0);

    // Typed with a trailing `/`: the card holds the URL gh reports.
    const added = await runCli(daemon, ['pr', 'add', `${PR_URL}/`], id);
    expect(added.code, added.stderr).toBe(0);
    const badge = target.locator('a.pr-badge');
    await expect(badge).toHaveCount(1);
    await expect(badge).toHaveAttribute('href', PR_URL);
    await expect(badge).toHaveAttribute('data-state', 'open');
    await expect(badge).toContainText('Open');

    const refused = await runCli(daemon, ['pr', 'add', 'not-a-url'], id);
    expect(refused.code).toBe(1);
    expect(refused.stderr).toContain('not a pull request URL');
    await expect(badge).toHaveCount(1);
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});
