// The whole app follows the terminal theme (F7.2): pick a dark theme, then a
// light one, and the page's background, foreground, muted, border and accent
// colours, and a Button's, a menu's and a dialog's, are the ones derived from
// that theme's background and foreground (tokens.css's `html.themed`).
import type { Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { expect, openApp, setOnboarded, test } from './fixture.ts';

const palette = (page: Page) => page.getByRole('dialog', { name: 'Command menu' });
const active = (page: Page) => palette(page).locator('[data-slot="command-item"][data-highlighted]');

// The theme's own colours (settings/catalog.ts).
// Nord's colours differ from the kit's own dark defaults, so a bridge that
// ignored the theme couldn't pass.
const DARK = { name: 'Nord', bg: '#2e3440', fg: '#d8dee9', dark: true };
const LIGHT = { name: 'GitHub Light', bg: '#ffffff', fg: '#1f2328', dark: false };

// Picks a theme on the palette's Theme page.
async function pickTheme(page: Page, name: string): Promise<void> {
  await page.locator('#settings-btn').click();
  await expect(palette(page)).toBeVisible();
  await page.locator('#palette-input').fill('theme');
  await expect(active(page)).toHaveAttribute('data-filter', 'Theme…');
  await page.keyboard.press('Enter');
  await expect(page.locator('#palette-input')).toHaveAttribute('placeholder', /Search themes/);
  await page.locator('#palette-input').fill(name);
  await expect(active(page)).toHaveAttribute('data-filter', name);
  await page.keyboard.press('Enter');
  if (await palette(page).isVisible()) await page.keyboard.press('Escape');
  await expect(palette(page)).toBeHidden();
}

type Colours = Record<'background' | 'foreground' | 'muted' | 'mutedForeground' | 'border' | 'accent' | 'popover', string>;

// What the browser makes of the theme's colours mixed as tokens.css derives
// them, computed apart from the page's own variables.
function derive(page: Page, bg: string, fg: string): Promise<Colours> {
  return page.evaluate(
    ([bg, fg]) => {
      const probe = document.createElement('i');
      document.body.append(probe);
      const resolve = (c: string) => {
        probe.style.color = c;
        return getComputedStyle(probe).color;
      };
      const mix = (n: number) => resolve(`color-mix(in srgb, ${fg} ${n}%, ${bg})`);
      const out = {
        background: resolve(bg),
        foreground: resolve(fg),
        // Muted and accent are the same mix by design (tokens.css).
        muted: mix(8),
        mutedForeground: mix(60),
        border: mix(14),
        accent: mix(8),
        popover: mix(4),
      };
      probe.remove();
      return out;
    },
    [bg, fg],
  );
}

// The colours the page's Tailwind classes resolve to, through the theme bridge.
function used(page: Page): Promise<Colours> {
  return page.evaluate(() => {
    const probe = (cls: string, prop: 'color' | 'backgroundColor' | 'borderTopColor') => {
      const el = document.createElement('div');
      el.className = cls;
      document.body.append(el);
      const v = getComputedStyle(el)[prop];
      el.remove();
      return v;
    };
    return {
      background: getComputedStyle(document.body).backgroundColor,
      foreground: getComputedStyle(document.body).color,
      muted: probe('bg-muted', 'backgroundColor'),
      mutedForeground: probe('text-muted-foreground', 'color'),
      border: probe('border border-border', 'borderTopColor'),
      accent: probe('bg-accent', 'backgroundColor'),
      popover: probe('bg-popover', 'backgroundColor'),
    };
  });
}

async function expectThemed(page: Page, theme: typeof DARK): Promise<void> {
  const want = await derive(page, theme.bg, theme.fg);
  if (theme.dark) await expect(page.locator('html')).toContainClass('dark');
  else await expect(page.locator('html')).not.toContainClass('dark');
  await expect.poll(() => used(page)).toEqual(want);

  // A Button: the board's + is a ghost button in the muted foreground.
  const plus = page.locator('#board .board-col[data-status="backlog"] header [aria-label^="New card"]');
  await expect(plus).toHaveAttribute('data-slot', 'button');
  // Poll: the button eases its colour (transition-colors), so a read straight
  // after the theme switch can catch it mid-transition, in oklab.
  await expect
    .poll(() => plus.evaluate((el) => getComputedStyle(el).color))
    .toBe(want.mutedForeground);

  // A menu: a card's, on the popover surface.
  // A board card sits on the card surface inside the border colour.
  const boardCard = page.locator('#board .board-card').first();
  expect(await boardCard.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(want.border);
  await boardCard.click({ button: 'right' });
  const menu = page.getByRole('menu', { name: 'Card' });
  await expect(menu).toBeVisible();
  const menuColours = await menu.evaluate((el) => [getComputedStyle(el).backgroundColor, getComputedStyle(el).color]);
  expect(menuColours).toEqual([want.popover, want.foreground]);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  // A dialog: New card, on the popover surface too.
  await plus.click();
  const dialog = page.locator('#new-card');
  await expect(dialog).toBeVisible();
  const dialogColours = await dialog.evaluate((el) => [
    getComputedStyle(el).backgroundColor,
    getComputedStyle(el).color,
  ]);
  expect(dialogColours).toEqual([want.popover, want.foreground]);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

async function savedTheme(page: Page, daemon: Daemon): Promise<{ headers: Record<string, string>; now: object }> {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  return { headers, now };
}

test('every surface follows the terminal theme, dark and light', async ({ page, daemon }) => {
  const { headers, now } = await savedTheme(page, daemon);
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toBeVisible();
  try {
    // From a third theme, so each pick is a change.
    await pickTheme(page, 'Default Dark');
    await pickTheme(page, DARK.name);
    await expectThemed(page, DARK);
    await pickTheme(page, LIGHT.name);
    await expectThemed(page, LIGHT);
  } finally {
    // The daemon outlives this spec: put its theme back.
    await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: now });
  }
});
