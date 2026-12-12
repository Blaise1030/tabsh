// The factory's slice 12 (#472): the Factory is a page of its own at /app/factory/, not a mode of
// the board page. It loads directly with the pairing token, links to the board and back in the
// same tab without putting the token in either URL, survives a hard reload, and the board page
// has no Factory toggle and never shows a factory card. The palette's row goes between them.
import { startDaemon } from './daemon.ts';
import { expect, setOnboarded, test } from './fixture.ts';

const TITLE = 'Dark mode for the board';

test('the Factory is a page of its own: direct load, links both ways, palette row, hard reload, no factory card on the board', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const daemon = await startDaemon({});
  const auth = { Authorization: `Bearer ${daemon.token}` };
  try {
    await setOnboarded(page, daemon, true);
    // One manual card, one factory card serving issue 7, and a snapshot with that issue at its spec gate.
    const made = async (data: Record<string, unknown>) => {
      const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, { headers: auth, data });
      expect(res.ok()).toBe(true);
      return ((await res.json()) as { id: string }).id;
    };
    await made({ name: 'Manual one' });
    await made({ name: 'Spec for seven', factory_repo: 'acme/app', factory_issue: 7, factory_stage: 'spec' });
    const put = await page.request.put(`${daemon.baseUrl}/api/factory/snapshot`, {
      headers: auth,
      data: {
        repo: 'acme/app',
        polled_at: Date.now(),
        interval_secs: 60,
        features: [
          {
            issue: 7,
            title: TITLE,
            stage: 'spec_gate',
            waiting_on: 'you',
            gate: { stage: 'spec', pr: 'https://github.com/acme/app/pull/12', version: 'abc' },
            slices: [],
          },
        ],
      },
    });
    expect(put.status()).toBe(204);

    // F14.1: /app/factory redirects to the page, which loads directly with the pairing link's token.
    const bare = await page.request.get(`${daemon.baseUrl}/app/factory`, { maxRedirects: 0 });
    expect(bare.status()).toBe(308);
    expect(bare.headers().location).toBe('/app/factory/');
    const res = await page.goto(`${daemon.baseUrl}/app/factory/#token=${daemon.token}`);
    expect(res?.headers()['referrer-policy']).toBe('no-referrer');
    expect(res?.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
    const factory = page.locator('#factory');
    await expect(factory).toBeVisible();
    // The token is taken from the fragment and cleared from the address bar, as on the board.
    await expect.poll(() => new URL(page.url()).hash).toBe('');
    expect(new URL(page.url()).pathname).toBe('/app/factory/');
    const lane = page.locator('.factory-lane[data-issue="7"]');
    await expect(lane).toContainText(TITLE);
    // F14.3: the Factory page lists the factory's card, and never the manual one.
    await expect(lane.locator('.factory-card', { hasText: 'Spec for seven' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Manual one');

    // F14.5: a card on the page still opens in the drawer, with its terminal.
    await lane.locator('.factory-card', { hasText: 'Spec for seven' }).click();
    await expect(page.locator('#frame')).toBeVisible();
    await expect(page.locator('.drawer-title')).toHaveText('Spec for seven');
    await page.locator('#drawer-close').click();
    await expect(page.locator('#frame')).toBeHidden();

    // F14.5: a hard reload keeps the developer on the Factory page.
    await page.reload();
    expect(new URL(page.url()).pathname).toBe('/app/factory/');
    await expect(factory).toBeVisible();
    await expect(lane).toContainText(TITLE);

    // F14.2: the Factory page's Board link goes to the board in the same tab, with no token in it.
    const boardLink = page.getByRole('link', { name: 'Board' });
    await expect(boardLink).toHaveAttribute('href', '/app/');
    expect(await boardLink.getAttribute('target')).toBeNull();
    await boardLink.click();
    await expect(page).toHaveURL(`${daemon.baseUrl}/app/`);
    await expect(page.locator('#board')).toBeVisible();

    // F14.3: the board page has no Factory toggle and shows no factory card.
    await expect(page.locator('#factory-btn')).toHaveCount(0);
    await expect(page.locator('#factory')).toHaveCount(0);
    await expect(page.locator('#board')).toContainText('Manual one');
    await expect(page.locator('body')).not.toContainText('Spec for seven');

    // F14.2: the board's Factory link carries F10.4's count and no token, and goes back in the same tab.
    const factoryLink = page.getByRole('link', { name: /^Factory/ });
    await expect(factoryLink).toHaveText('Factory (1)');
    await expect(factoryLink).toHaveAttribute('href', '/app/factory/');
    expect(await factoryLink.getAttribute('target')).toBeNull();
    await factoryLink.click();
    await expect(page).toHaveURL(`${daemon.baseUrl}/app/factory/`);
    await expect(factory).toBeVisible();

    // F14.4: the palette's row goes from the Factory page to the board, and from the board back.
    const palette = page.getByRole('dialog', { name: 'Command menu' });
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Back to the board');
    await expect(palette.getByRole('option', { name: 'Back to the board' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`${daemon.baseUrl}/app/`);
    await expect(page.locator('#board')).toBeVisible();
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await expect(palette.getByRole('option', { name: 'Open Factory' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`${daemon.baseUrl}/app/factory/`);
    await expect(factory).toBeVisible();
  } finally {
    await daemon.cleanup();
  }
});
