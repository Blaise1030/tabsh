// The smoke test: the whole loop — page → daemon → PTY → page — with the
// real daemon, the daemon's own copy of the app page, and a real browser.
import { expect, newTab, openApp, test, typeInTerminal, watchSolidDiagnostics } from './fixture.ts';

test('a tab appears and is renamed by a command typed into it', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await newTab(page);

  // Rename the tab from inside the shell: the OSC 0 title escape is the one
  // observable DOM effect of shell output (xterm paints to canvas, which
  // cannot be asserted). The retry covers a keystroke landing before the
  // tab's socket is open; ^C first keeps any retry on a fresh prompt line.
  await expect(async () => {
    await typeInTerminal(page, '\u0003');
    await typeInTerminal(page, "printf '\\033]0;smoke-test\\007'");
    await page.keyboard.press('Enter');
    // The tab we typed into is the selected one in the strip.
    await expect(page.locator('#tabs .tab[aria-selected="true"] span')).toHaveText('smoke-test');
  }).toPass({ timeout: 10_000 });
});

// The fixture's guard (F1.3): what it collects from a page, which fails the
// spec. A second page of the same app, so this one's warnings stay off the
// spec's own page. A real diagnostic's shape, as Solid's dev build prints it,
// a page error carrying one, and an unrelated warning that must not count.
test('the Solid diagnostics guard collects dev warnings and errors, and nothing else', async ({ page, daemon }) => {
  await openApp(page, daemon);
  const other = await page.context().newPage();
  const found = watchSolidDiagnostics(other);
  await other.goto(page.url());
  await other.evaluate(() => {
    console.warn('unrelated warning');
    console.warn('[STRICT_READ_UNTRACKED] Reactive value read directly in <Tab> will not update.');
    setTimeout(() => {
      throw new Error('[REACTIVE_WRITE_IN_OWNED_SCOPE] Signal written inside an owned scope');
    });
  });
  await expect
    .poll(() => found)
    .toEqual([
      '[STRICT_READ_UNTRACKED] Reactive value read directly in <Tab> will not update.',
      '[REACTIVE_WRITE_IN_OWNED_SCOPE] Signal written inside an owned scope',
    ]);
  await other.close();
});
