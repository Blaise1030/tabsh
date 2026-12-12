// The factory's slice 12 (#472): the Factory is a page of its own at /app/factory/, not a mode of
// the board page. It loads directly with the pairing token, links to the board and back in the
// same tab without putting the token in either URL, survives a hard reload, and the board page
// has no Factory toggle and never shows a factory card. The palette's row goes between them.
import { startDaemon } from './daemon.ts';
import { expect, setOnboarded, test } from './fixture.ts';

const TITLE = 'Dark mode for the board';
const NEW_CARD_KEY = process.platform === 'darwin' ? 'Meta+Shift+KeyC' : 'Alt+Shift+KeyN';
const BOARD_KEY = process.platform === 'darwin' ? 'Meta+KeyB' : 'Control+Shift+KeyB';
// The board's own palette rows: what's typed, and the row (not the "Toggle board…" shortcut setting).
const BOARD_ROWS: [string, RegExp][] = [
  ['Toggle board', /^Toggle board(?!…)/],
  ['Board layout', /^Board layout: /],
  ['View:', /^View: /],
];

test('the Factory is a page of its own: direct load, links both ways, palette row, hard reload, no factory card on the board', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const daemon = await startDaemon({});
  const auth = { Authorization: `Bearer ${daemon.token}` };
  try {
    await setOnboarded(page, daemon, true);
    // The tour seen, as openApp() leaves it: this spec loads its pages itself.
    const settings = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: auth })).json();
    const saved = await page.request.put(`${daemon.baseUrl}/api/settings`, {
      headers: auth,
      data: { ...settings, welcomeSeen: true },
    });
    expect(saved.status()).toBe(204);
    const factory = page.locator('#factory');
    const sessions = async (scope = '') =>
      (await (await page.request.get(`${daemon.baseUrl}/api/sessions${scope}`, { headers: auth })).json()) as unknown[];

    // F14.1: without a token the Factory page shows the board's pairing gate.
    await page.goto(`${daemon.baseUrl}/app/factory/`);
    await expect(page.getByRole('textbox', { name: 'Pairing link or token' })).toBeVisible();

    // F14.1: the page loads directly with the pairing link's token, and clears it from the address bar.
    await page.goto('about:blank'); // a fresh load, not a fragment change of the page above
    const res = await page.goto(`${daemon.baseUrl}/app/factory/#token=${daemon.token}`);
    expect(res?.headers()['referrer-policy']).toBe('no-referrer');
    expect(res?.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
    await expect(factory).toBeVisible();
    await expect(page.locator('#factory-polled')).toHaveText('No factory has run yet.');
    await expect.poll(() => new URL(page.url()).hash).toBe('');
    expect(new URL(page.url()).pathname).toBe('/app/factory/');
    await expect(page.getByRole('textbox', { name: 'Pairing link or token' })).toBeHidden();
    // F14.2: the link was drawn while the token was still in the address: it never carries it here.
    await expect(page.getByRole('link', { name: 'Board' })).toHaveAttribute('href', '/app/');
    // Its own HTML and title. With no factory card it opens none, and makes no manual card of its
    // own, as the board page does when it has none (F14.3).
    await expect(page).toHaveTitle('Factory · tabsh');
    await page.waitForTimeout(1500); // the page's startup is done
    expect(await sessions('?scope=all')).toHaveLength(0);
    await expect(page).toHaveTitle('Factory · tabsh');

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

    // F14.1: /app/factory redirects to the page, which loads again on the token the browser holds.
    const bare = await page.request.get(`${daemon.baseUrl}/app/factory`, { maxRedirects: 0 });
    expect(bare.status()).toBe(308);
    expect(bare.headers().location).toBe('/app/factory/');
    await page.goto(`${daemon.baseUrl}/app/factory`);
    expect(new URL(page.url()).pathname).toBe('/app/factory/');
    await expect(factory).toBeVisible();
    const lane = page.locator('.factory-lane[data-issue="7"]');
    await expect(lane).toContainText(TITLE);
    // F14.3: the Factory page lists the factory's card, and never the manual one.
    await expect(lane.locator('.factory-card', { hasText: 'Spec for seven' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Manual one');

    // F14.5: a card on the page still opens in the drawer, with its terminal.
    await lane.locator('.factory-card', { hasText: 'Spec for seven' }).click();
    await expect(page.locator('#frame')).toBeVisible();
    await expect(page.locator('.drawer-title')).toHaveText('Spec for seven');
    await expect(page.locator('#frame.in-drawer #terms .term.active .xterm-screen')).toBeVisible();
    // F14.3: the page makes no card of its own: no New terminal beside its tabs, and the board's
    // New card and layout shortcuts do nothing here.
    await expect(page.locator('[data-new-session]')).toHaveCount(0);
    await page.locator('#drawer-close').click();
    await expect(page.locator('#frame')).toBeHidden();
    const boardClass = await page.locator('#board').getAttribute('class');
    await page.keyboard.press(NEW_CARD_KEY);
    await page.keyboard.press(BOARD_KEY);
    await page.waitForTimeout(500); // a shortcut that did act has opened its dialog by now
    await expect(page.locator('#new-card')).toBeHidden();
    expect(await page.locator('#board').getAttribute('class')).toBe(boardClass);
    await expect(factory).toBeVisible();

    // F14.5: a hard reload keeps the developer on the Factory page.
    await page.reload();
    expect(new URL(page.url()).pathname).toBe('/app/factory/');
    await expect(factory).toBeVisible();
    await expect(lane).toContainText(TITLE);

    // F14.3: while the Factory page is open, a new factory card shows up live and a new manual one
    // never does. The manual one is made first: once the factory one shows, its event was seen.
    await made({ name: 'Manual two' });
    await made({ name: 'Spec two', factory_repo: 'acme/app', factory_issue: 7, factory_stage: 'spec' });
    await expect(lane.locator('.factory-card', { hasText: 'Spec two' })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Manual two');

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
    // And live: a new factory card never shows on the board, a new manual one does (made second,
    // so once it shows, the factory card's event was seen).
    await made({ name: 'Spec three', factory_repo: 'acme/app', factory_issue: 7, factory_stage: 'spec' });
    await made({ name: 'Manual three' });
    await expect(page.locator('#board')).toContainText('Manual three');
    await expect(page.locator('body')).not.toContainText('Spec three');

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
    // The board's own rows (its layout, views, toggle) act on the board page, so they're not here.
    for (const [typed, row] of BOARD_ROWS) {
      await page.locator('#palette-input').fill(typed);
      await expect(palette.getByRole('option', { name: row })).toHaveCount(0);
    }
    await page.keyboard.press('Escape');
    await expect(palette).toBeHidden();
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Back to the board');
    await expect(palette.getByRole('option', { name: 'Back to the board' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`${daemon.baseUrl}/app/`);
    await expect(page.locator('#board')).toBeVisible();
    await page.locator('#settings-btn').click();
    // On the board they are there (a view row only once a view is saved).
    for (const [typed, row] of BOARD_ROWS.slice(0, 2)) {
      await page.locator('#palette-input').fill(typed);
      await expect(palette.getByRole('option', { name: row }).first()).toBeVisible();
    }
    await page.keyboard.press('Escape');
    await expect(palette).toBeHidden();
    await page.locator('#settings-btn').click();
    await page.locator('#palette-input').fill('Open Factory');
    await expect(palette.getByRole('option', { name: 'Open Factory' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`${daemon.baseUrl}/app/factory/`);
    await expect(factory).toBeVisible();
    // Back from there lands on the board where the palette was opened, with the palette closed.
    await page.goBack();
    await expect(page.locator('#board')).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/app/');
    expect(new URL(page.url()).searchParams.get('palette')).toBeNull();
    await expect(palette).toBeHidden();

    // F14.3: only the manual cards this spec made: neither page made another.
    expect(await sessions()).toHaveLength(3);
  } finally {
    await daemon.cleanup();
  }
});

test('on a phone, the Factory page opens on its lanes, not on a factory card in the drawer (F14.5)', async ({
  browser,
}) => {
  test.setTimeout(60_000);
  const daemon = await startDaemon({});
  const auth = { Authorization: `Bearer ${daemon.token}` };
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await phone.newPage();
  try {
    await setOnboarded(page, daemon, true);
    const settings = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers: auth })).json();
    await page.request.put(`${daemon.baseUrl}/api/settings`, { headers: auth, data: { ...settings, welcomeSeen: true } });
    const res = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: auth,
      data: { name: 'Spec for seven', factory_repo: 'acme/app', factory_issue: 7, factory_stage: 'spec' },
    });
    expect(res.ok()).toBe(true);

    for (const load of ['token', 'reload']) {
      if (load === 'token') await page.goto(`${daemon.baseUrl}/app/factory/#token=${daemon.token}`);
      else await page.reload();
      await expect(page.locator('#factory')).toBeVisible();
      await page.waitForTimeout(1000); // the page's startup is done
      await expect(page.locator('#frame')).toBeHidden();
      await expect(page.locator('#factory')).toBeVisible();
      expect(new URL(page.url()).searchParams.get('drawer')).toBeNull();
    }
  } finally {
    await phone.close();
    await daemon.cleanup();
  }
});
