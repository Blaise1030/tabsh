// A card's side terminals: another shell in the card, not another card. They
// open as tabs in the panel beside the agent (panel.spec.ts has the panel's
// own criteria); this spec follows one through the page: its output, a reload,
// the board, and the card's close.
import { dropSessions, expect, leaveBoard, openApp, setOnboarded, termText, test } from './fixture.ts';

test.beforeEach(async ({ page, daemon }) => {
  await dropSessions(page, daemon);
  await setOnboarded(page, daemon, true);
});

test('a side terminal stays with its card', async ({ page, daemon }) => {
  await openApp(page, daemon);
  const panel = page.locator('#panel');
  await expect(panel).toBeHidden();
  // The agent has no session bar over it.
  await expect(page.locator('#session-bar')).toHaveCount(0);

  await page.getByRole('button', { name: 'Panel', exact: true }).locator('visible=true').click();
  await page.getByRole('menuitem', { name: 'Terminal', exact: true }).click();
  const side = panel.getByRole('tab', { name: 'Terminal 1', exact: true });
  await expect(side).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => new URL(page.url()).searchParams.get('term')).not.toBeNull();

  const sideRows = page.locator('#panel .term.active .xterm-rows');
  await expect(sideRows).not.toHaveText(/^\s*$/, { timeout: 10_000 });
  await page.locator('#panel .term.active').click();
  await page.keyboard.type('echo side-marker');
  await page.keyboard.press('Enter');
  await expect(sideRows).toContainText('side-marker');
  // The agent beside it did not get it.
  expect(await termText(page, 'agent')).not.toContain('side-marker');

  await page.reload();
  await expect(side).toBeVisible();
  await expect(side).toHaveAttribute('aria-selected', 'true');
  await expect(sideRows).toContainText('side-marker');

  await page.locator('#board-btn').click();
  await expect(page.locator('#board .board-card')).toHaveCount(1);

  await leaveBoard(page);
  await page.locator('#tabs .tab:not(.mirror)').first().hover();
  await page.locator('#tabs .tab:not(.mirror)').first().getByRole('button', { name: 'Close terminal' }).click();
  await expect
    .poll(async () => {
      const res = await page.request.get(`${daemon.baseUrl}/api/sessions`, {
        headers: { Authorization: `Bearer ${daemon.token}` },
      });
      const rows = (await res.json()) as { parent: string | null }[];
      return rows.length;
    })
    .toBe(0);
});
