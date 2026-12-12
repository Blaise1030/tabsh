// Pairing without a token handoff (#442): the daemon never puts its token in
// a redirect, and a browser pairs by pasting the link the daemon printed.
import { expect, test } from './fixture.ts';

test('the page routes redirect without the token', async ({ request, daemon }) => {
  for (const route of ['/', '/open']) {
    const res = await request.get(`${daemon.baseUrl}${route}`, { maxRedirects: 0 });
    expect(res.status(), route).toBe(307);
    const location = res.headers().location;
    expect(location, route).toBeTruthy();
    expect(location, route).not.toContain('token');
    expect(location, route).not.toContain(daemon.token);
  }
});

test('an unpaired browser sees the pair form, and a pasted link pairs it', async ({ page, daemon }) => {
  await page.goto(`${daemon.baseUrl}/app/`);
  await expect(page.locator('#pair-form')).toBeVisible();

  await page.locator('#pair-input').fill(`${daemon.baseUrl}/app/#token=${daemon.token}`);
  await page.locator('#pair-form button[type="submit"]').click();

  await expect(page.locator('#gate')).toBeHidden();
  await expect(page.locator('#pair-form')).toBeHidden();
});

test('a wrong token leaves the pair form showing', async ({ page, daemon }) => {
  await page.goto(`${daemon.baseUrl}/app/`);
  await expect(page.locator('#pair-form')).toBeVisible();

  await page.locator('#pair-input').fill(`${daemon.baseUrl}/app/#token=${'0'.repeat(32)}`);
  await page.locator('#pair-form button[type="submit"]').click();

  // The retry runs every two seconds at most; give it a moment, then check it held.
  await page.waitForTimeout(2500);
  await expect(page.locator('#pair-form')).toBeVisible();
  await expect(page.locator('#gate')).toBeVisible();
});
