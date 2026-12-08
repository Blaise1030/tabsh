// The icons, end to end: every drawn icon draws something, the weight is the
// one constant (`STROKE_WIDTH`), a kit menu's check shows, and the filter
// menu's CSS stroke rule still reaches the parts of a Hugeicons check.
import { STROKE_WIDTH } from '../src/app/kit/hugeicons.ts';
import { expect, openApp, setOnboarded, test } from './fixture.ts';

test.beforeEach(async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
});

// An svg that lost its path data draws nothing: its parts have no size.
test('F1.5 every icon on the page draws something', async ({ page }) => {
  const empty = await page.evaluate(() => {
    const drawn = (svg: SVGSVGElement) =>
      [...svg.querySelectorAll<SVGGraphicsElement>('path,circle,ellipse,rect')].some((part) => {
        const b = part.getBBox();
        return b.width > 0 || b.height > 0;
      });
    const shown = [...document.querySelectorAll('svg')].filter((svg) => svg.getBoundingClientRect().width > 0);
    return { count: shown.length, empty: shown.filter((svg) => !drawn(svg)).map((svg) => svg.parentElement?.id) };
  });
  expect(empty.count).toBeGreaterThan(3);
  expect(empty.empty).toEqual([]);
});

test('F1.6 the Board button is drawn at the chosen weight', async ({ page }) => {
  const width = await page.locator('#board-btn svg').evaluate((svg) => getComputedStyle(svg).strokeWidth);
  expect(Number.parseFloat(width)).toBe(Number(STROKE_WIDTH));
});

test('F1.7 an icon made hidden is hidden from a screen reader (the folder icon)', async ({ page }) => {
  await page.locator('#board .board-col[data-status="backlog"] header [aria-label^="New card"]').click();
  await expect(page.locator('#new-card button[aria-label="Folder"] svg').first()).toHaveAttribute('aria-hidden', 'true');
});

test('F2.2 a checked menu item shows its check', async ({ page }) => {
  await page.locator('#board .board-col[data-status="backlog"] header [aria-label^="New card"]').click();
  await page.locator('#new-card button[aria-label="Agent"]').click();
  const check = page.locator('[role="menu"][aria-label="Agent"] [role="menuitemradio"][aria-checked="true"] svg').last();
  await expect(check).toBeVisible();
  const drawn = await check.evaluate((svg) => svg.querySelector('path')?.getBBox().width ?? 0);
  expect(drawn).toBeGreaterThan(0);
});

test('F2.3 the filter menu check is drawn at the CSS weight, not the attribute', async ({ page }) => {
  await page.locator('#board-filter-btn').click();
  const row = page.locator('.board-filter-menu button.fm-row').first();
  await row.click();
  const part = page.locator('.board-filter-menu button.fm-row[aria-pressed="true"] svg path').first();
  await expect(part).toBeAttached();
  const width = await part.evaluate((p) => getComputedStyle(p).strokeWidth);
  expect(Number.parseFloat(width)).toBe(3);
});
