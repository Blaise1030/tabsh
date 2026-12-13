// The dialogs, end to end: New card's error is gone when it opens again, the
// palette's About page says so when the daemon doesn't answer, and slice 3's
// dialogs (New card, Welcome, the key bar's Paste, a chat image's lightbox)
// are the kit's, with New card's chips the kit's menu, select and popovers.
import type { Locator, Page } from '@playwright/test';
import { dropSessions, expect, openApp, setOnboarded, test } from './fixture.ts';
import { openCompose } from './helpers/new-card.ts';

// A 1×1 PNG.
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const PALETTE = process.platform === 'darwin' ? 'Meta+KeyK' : 'Control+Shift+KeyK';

test('New card: a folder that is not there shows the error, and reopening clears it', async ({ page, daemon }) => {
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const put = await page.request.put(`${daemon.baseUrl}/api/settings`, {
    headers,
    data: { ...now, boardOnboarded: true },
  });
  expect(put.status()).toBe(204);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await openCompose(page, '/no/such/folder/here');
  const dialog = page.locator('#new-card');
  const error = dialog.locator('.new-card-error');
  await expect(error).toBeHidden();
  await dialog.locator('textarea[name="prompt"]').fill('Go');
  await dialog.locator('button[type="submit"]').click();
  await expect(error).toHaveText('No folder at /no/such/folder/here');
  await dialog.getByRole('button', { name: 'Close' }).filter({ visible: true }).click();
  await expect(dialog).toBeHidden();
  await page.locator('[aria-label="New card in Backlog"]').click();
  await expect(error).toBeHidden();
  await expect(dialog.getByRole('option', { name: 'Use a folder…' })).toBeVisible();
});

const newCardKey = process.platform === 'darwin' ? 'Meta+Shift+KeyC' : 'Alt+Shift+KeyN';

test('the New card shortcut opens the dialog on Backlog', async ({ page, daemon, project }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.keyboard.press(newCardKey);
  const dialog = page.locator('#new-card');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('combobox', { name: 'Search projects' })).toBeFocused();
  await dialog.getByRole('option', { name: 'Use a folder…' }).click();
  await dialog.locator('input[name="cwd"]').fill(project);
  await dialog.locator('input[name="cwd"]').press('Enter');
  await expect(dialog.getByRole('combobox', { name: 'Column' })).toContainText('Backlog');
});

test('New card closes when its backdrop is clicked', async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await openCompose(page, '/tmp');
  const dialog = page.locator('#new-card');
  await expect(dialog).toBeVisible();
  await dialog.locator('textarea[name="prompt"]').click();
  await expect(dialog).toBeVisible();
  // The dialog element is only the overlay; its panel is positioned out of
  // that box, so the click goes to the backdrop at the corner of the page.
  await page.mouse.click(8, 8);
  await expect(dialog).toBeHidden();
});

test('New card stays open when a text selection is dragged out onto its backdrop', async ({
  page,
  daemon,
}) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await openCompose(page, '/tmp');
  const dialog = page.locator('#new-card');
  const prompt = dialog.locator('textarea[name="prompt"]');
  await prompt.fill('select me past the edge');
  const box = await prompt.boundingBox();
  if (!box) throw new Error('no prompt box');
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(8, 8, { steps: 5 });
  await page.mouse.up();
  await expect(dialog).toBeVisible();
});
test('About is a palette page: it says so when the daemon does not answer, and lists the rows when it does', async ({
  page,
  daemon,
}) => {
  await openApp(page, daemon);
  await page.route('**/api/about', (route) => route.abort());
  await page.keyboard.press(PALETTE);
  await page.locator('#palette-input').fill('About');
  await page.locator('#palette [data-slot="command-item"][data-filter="About tabsh…"]').click();
  const rows = page.locator('#palette-menu [data-slot="command-item"]');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveText(/Could not reach the tabsh daemon\./);
  await page.unroute('**/api/about');
  await page.keyboard.press('Escape');
  await page.locator('#palette-input').fill('About');
  await page.locator('#palette [data-slot="command-item"][data-filter="About tabsh…"]').click();
  await expect(rows.first()).toContainText('Version');
  await expect(rows).toHaveCount(6);
});

// F4.1: each of slice 3's dialogs is the kit's (Solid UI) Dialog: a
// `role="dialog"` that keeps Tab inside, and closes on Esc and on a press
// on its backdrop. `open` opens it afresh and returns it.
async function expectKitDialog(page: Page, open: () => Promise<Locator>, closes = true): Promise<void> {
  let dialog = await open();
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('role', 'dialog');
  await expect(dialog).toHaveAttribute('data-slot', 'dialog-content');
  // Tab goes round the dialog's controls and back to where it started,
  // never leaving it; so does Shift+Tab.
  const focused = () =>
    dialog.evaluate((el) => (el.contains(document.activeElement) ? document.activeElement?.outerHTML : null));
  for (const key of ['Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    const first = await focused();
    expect(first).not.toBeNull();
    let back = false;
    for (let i = 0; i < 40 && !back; i++) {
      await page.keyboard.press(key);
      const now = await focused();
      expect(now).not.toBeNull();
      back = now === first;
    }
    expect(back).toBe(true);
  }
  await page.keyboard.press('Escape');
  if (!closes) {
    await expect(dialog).toBeVisible();
    // Nor does a press at the page's corner close it.
    await page.mouse.click(4, 4);
    await expect(dialog).toBeVisible();
    return;
  }
  await expect(dialog).toBeHidden();
  dialog = await open();
  await expect(dialog).toBeVisible();
  // The corner of the page is the backdrop, outside the dialog's panel.
  await page.mouse.click(4, 4);
  await expect(dialog).toBeHidden();
}

test('New card is a kit dialog: focus stays inside, Esc and the backdrop close it', async ({ page, daemon }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await expectKitDialog(page, async () => {
    await page.locator('[aria-label="New card in Backlog"]').click();
    return page.getByRole('dialog', { name: 'New card' });
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("the key bar's Paste sheet is a kit dialog: focus stays inside, Esc and the backdrop close it", async ({
    page,
    daemon,
  }) => {
    await dropSessions(page, daemon);
    // Without the clipboard API (plain HTTP), Paste opens its sheet.
    await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => undefined }));
    await openApp(page, daemon, { phone: true });
    const paste = page.getByRole('toolbar', { name: 'Terminal keys' }).getByRole('button', { name: 'Paste' });
    await expectKitDialog(page, async () => {
      await paste.tap();
      return page.getByRole('dialog', { name: 'Paste' });
    });
  });
});

test("a chat image's lightbox is a kit dialog: focus stays inside, Esc and the backdrop close it", async ({
  page,
  daemon,
  project,
}) => {
  await setOnboarded(page, daemon, true);
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
  const providers = [...now.providers, { name: 'Fake ACP', command: 'true', resume: '', acp: 'npx --yes @agentclientprotocol/claude-agent-acp' }];
  await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, providers } });
  try {
    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('#drawer-close').click();
    await openCompose(page, project, 'In progress');
    const dialog = page.getByRole('dialog', { name: 'New card' });
    await dialog.locator('textarea[name="prompt"]').fill('Show a picture');
    await dialog.getByRole('button', { name: 'Agent' }).click();
    await page.getByRole('menuitemradio', { name: 'Fake ACP', exact: true }).click();
    await dialog.getByRole('button', { name: 'Agent' }).click();
    await page.getByRole('switch', { name: 'UI mode' }).check();
    await page.keyboard.press('Escape');
    await dialog.getByRole('button', { name: 'Create card' }).click();
    await page.locator('#board .board-card').filter({ hasText: 'Show a picture' }).click();
    const field = page.getByRole('region', { name: 'Chat' }).getByRole('textbox', { name: 'Message' });
    await field.fill('image please');
    await field.press('Enter');
    const zoom = page.getByRole('button', { name: 'View image larger' });
    await expectKitDialog(page, async () => {
      await zoom.click();
      return page.getByRole('dialog', { name: 'A tabsh icon' });
    });
  } finally {
    await dropSessions(page, daemon);
  }
});

test('Welcome is a kit dialog that keeps focus inside and, as today, stays up on Esc', async ({ page, daemon }) => {
  await openApp(page, daemon);
  await expectKitDialog(
    page,
    async () => {
      await page.keyboard.press(PALETTE);
      await page.locator('#palette-input').fill('Show welcome');
      await page.locator('#palette [data-slot="command-item"][data-filter="Show welcome"]').click();
      return page.getByRole('dialog', { name: 'Welcome' });
    },
    false,
  );
  await page.getByRole('dialog', { name: 'Welcome' }).getByRole('button', { name: 'Skip' }).click();
});

// F4.2: with Create more on, Create makes the card and leaves the dialog open
// and empty for the next one.
test('New card with Create more stays open and empty after Create', async ({ page, daemon, project }) => {
  await setOnboarded(page, daemon, true);
  try {
    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('#drawer-close').click();
    await openCompose(page, project, 'Backlog');
    const dialog = page.getByRole('dialog', { name: 'New card' });
    await dialog.locator('textarea[name="prompt"]').fill('First of many');
    await dialog.locator('input[type="file"]').setInputFiles([
      { name: 'shot.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') },
    ]);
    await expect(dialog.getByText('shot.png')).toBeVisible();
    await dialog.getByRole('switch', { name: 'Create more' }).check();
    await dialog.getByRole('button', { name: 'Create card' }).click();
    await expect(page.locator('#board .board-card').filter({ hasText: 'First of many' })).toBeVisible();
    // Open and empty for the next card: a fresh prompt, no images; the same
    // folder, column and Create more.
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('textarea[name="prompt"]')).toHaveValue('');
    await expect(dialog.locator('textarea[name="prompt"]')).toBeFocused();
    await expect(dialog.getByText('shot.png')).toHaveCount(0);
    await expect(dialog.getByRole('button', { name: 'Folder' })).toHaveText(project);
    await expect(dialog.getByRole('combobox', { name: 'Column' })).toHaveText('Backlog');
    await expect(dialog.getByRole('switch', { name: 'Create more' })).toBeChecked();
    await dialog.locator('textarea[name="prompt"]').fill('Second of many');
    await dialog.getByRole('button', { name: 'Create card' }).click();
    await expect(page.locator('#board .board-card').filter({ hasText: 'Second of many' })).toBeVisible();
    await expect(dialog).toBeVisible();
  } finally {
    await dropSessions(page, daemon);
  }
});

// The prompt is the chat Composer: one bordered group holding the field, its
// attachments and the paperclip, with no Send (Create card is the submit).
test("New card's prompt is the chat Composer: field, attachments and paperclip in one group", async ({
  page,
  daemon,
  project,
}) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await openCompose(page, project, 'Backlog');
  const dialog = page.getByRole('dialog', { name: 'New card' });
  const composer = dialog.locator('[data-slot="input-group"]').filter({ has: page.locator('textarea[name="prompt"]') });
  const paperclip = composer.getByRole('button', { name: 'Attach images' });
  await expect(paperclip).toBeVisible();
  // In the toolbar along the bottom, under the field.
  const [field, clip] = [await composer.locator('textarea[name="prompt"]').boundingBox(), await paperclip.boundingBox()];
  expect(clip!.y).toBeGreaterThanOrEqual(field!.y + field!.height - 1);
  await composer.locator('input[type="file"]').setInputFiles([
    { name: 'shot.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') },
  ]);
  await expect(composer.getByText('shot.png')).toBeVisible();
  await expect(composer.locator('img')).toHaveAttribute('src', /^blob:/);
  await composer.getByRole('button', { name: 'Remove shot.png' }).click();
  await expect(composer.getByText('shot.png')).toHaveCount(0);
  // The prompt keeps its larger type on a desktop-wide window (the field's own md: size would shrink it).
  await expect(composer.locator('textarea[name="prompt"]')).toHaveCSS('font-size', '17px');
  await expect(dialog.getByRole('button', { name: 'Send' })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Stop' })).toHaveCount(0);
  // The composer is the card: no focus ring round it, or round the prompt,
  // while the prompt is focused. Tailwind's ring is a box-shadow (ring-0
  // leaves it at 0px spread); polled so a transition can't hide it.
  const prompt = composer.locator('textarea[name="prompt"]');
  await prompt.focus();
  await expect(prompt).toBeFocused();
  const rings = (el: Element) => {
    const css = getComputedStyle(el);
    const spread = (css.boxShadow.match(/\S+px/g) ?? []).filter((v) => v !== '0px');
    const outline = css.outlineStyle !== 'none' && css.outlineWidth !== '0px' ? [css.outlineWidth] : [];
    return [...spread, ...outline];
  };
  await expect.poll(async () => [await composer.evaluate(rings), await prompt.evaluate(rings)]).toEqual([[], []]);
});

// The composer is composable: the project and agent chips (and Expand, Close)
// fill its header slot, and every other control sits in its toolbar, all
// inside the one bordered box.
test("New card's controls sit in the composer: project, status and tags above the field, the rest in its toolbar", async ({
  page,
  daemon,
  project,
}) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await openCompose(page, project, 'Backlog');
  const dialog = page.getByRole('dialog', { name: 'New card' });
  const box = dialog.locator('[data-slot="input-group"]').filter({ has: page.locator('textarea[name="prompt"]') });
  // Measure once the dialog has finished opening (it scales in).
  await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  const fieldBox = (await box.locator('textarea[name="prompt"]').boundingBox())!;
  // The composer is the card: no padding (at most the dialog's own 1px ring) between its edge and the box.
  const edge = (await dialog.boundingBox())!;
  const inner = (await box.boundingBox())!;
  expect(inner.x - edge.x).toBeLessThanOrEqual(2);
  expect(inner.y - edge.y).toBeLessThanOrEqual(2);
  expect(edge.x + edge.width - (inner.x + inner.width)).toBeLessThanOrEqual(2);
  for (const header of [
    box.getByRole('button', { name: 'Folder' }),
    box.getByRole('combobox', { name: 'Column' }),
    box.getByRole('button', { name: 'Tags' }),
    box.getByRole('button', { name: 'Close' }),
  ]) {
    await expect(header).toBeVisible();
    expect((await header.boundingBox())!.y + (await header.boundingBox())!.height).toBeLessThanOrEqual(fieldBox.y + 1);
  }
  const toolbar = [
    box.getByRole('button', { name: 'Attach images' }),
    box.getByRole('button', { name: 'Agent' }),
    box.getByRole('switch', { name: 'Worktree' }),
    box.getByRole('switch', { name: 'Create more' }),
    box.getByRole('button', { name: 'Create card' }),
  ];
  for (const control of toolbar) {
    await expect(control).toBeVisible();
    expect((await control.boundingBox())!.y).toBeGreaterThanOrEqual(fieldBox.y + fieldBox.height - 1);
  }
  // A disabled control in the toolbar (Worktree, outside a repo) must not dim the whole box.
  await expect(box.getByRole('switch', { name: 'Worktree' })).toBeDisabled();
  await expect(box).toHaveCSS('opacity', '1');
  // The paperclip leads the toolbar.
  expect((await toolbar[0].boundingBox())!.x).toBeLessThan((await toolbar[1].boundingBox())!.x);
});

// A press on the box's empty toolbar space puts the cursor in the field.
test("New card: a press on the toolbar's empty edge focuses the prompt", async ({ page, daemon, project }) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await openCompose(page, project, 'Backlog');
  const dialog = page.getByRole('dialog', { name: 'New card' });
  const box = dialog.locator('[data-slot="input-group"]').filter({ has: page.locator('textarea[name="prompt"]') });
  await dialog.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
  await box.getByRole('button', { name: 'Create card' }).focus();
  await box.locator('[data-align="block-end"]').click({ position: { x: 2, y: 2 } });
  await expect(box.locator('textarea[name="prompt"]')).toBeFocused();
});

// Enter is a newline here (the chat's Enter sends); ⌘/Ctrl+Enter creates.
test('New card: Enter adds a line, Ctrl or ⌘ + Enter creates the card', async ({ page, daemon, project }) => {
  await setOnboarded(page, daemon, true);
  try {
    await openApp(page, daemon);
    await page.locator('#board-btn').click();
    await page.locator('#drawer-close').click();
    await openCompose(page, project, 'Backlog');
    const dialog = page.getByRole('dialog', { name: 'New card' });
    const prompt = dialog.locator('textarea[name="prompt"]');
    await prompt.fill('first line');
    await prompt.press('Enter');
    await prompt.pressSequentially('second line');
    await expect(prompt).toHaveValue('first line\nsecond line');
    await expect(dialog).toBeVisible();
    await expect(page.locator('#board .board-card').filter({ hasText: 'first line' })).toHaveCount(0);
    await dialog.locator('input[type="file"]').setInputFiles([
      { name: 'shot.png', mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') },
    ]);
    await prompt.press('ControlOrMeta+Enter');
    await expect(page.locator('#board .board-card').filter({ hasText: 'first line' })).toBeVisible();
    await expect(dialog).toBeHidden();
    // The card keeps the whole prompt, then the uploaded image's path.
    const headers = { Authorization: `Bearer ${daemon.token}` };
    await expect
      .poll(async () => {
        const list: { pending_prompt?: string | null }[] = await (
          await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers })
        ).json();
        return list.map((x) => x.pending_prompt ?? '').find((x) => x.startsWith('first line'));
      })
      .toMatch(/^first line\nsecond line\n\n.*shot\.png$/);
  } finally {
    await dropSessions(page, daemon);
  }
});

// F3.4: New card's chips are the kit's: the agent chip a Dropdown Menu, the
// column chip a Select, the tags and folder chips Popovers, each with today's
// choices.
test("New card's chips open the kit's menu, select and popovers with today's choices", async ({
  page,
  daemon,
  project,
}) => {
  await setOnboarded(page, daemon, true);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await openCompose(page, project, 'Backlog');
  const dialog = page.getByRole('dialog', { name: 'New card' });

  await dialog.getByRole('button', { name: 'Agent' }).click();
  const agents = page.getByRole('menu', { name: 'Agent' });
  await expect(agents).toHaveAttribute('data-slot', 'menu-content');
  await expect(agents.getByRole('menuitemradio')).toHaveText(['true', 'touch launched', 'touch dragged']);
  await expect(agents.getByRole('switch', { name: 'UI mode' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(agents).toBeHidden();
  await expect(dialog).toBeVisible();

  await dialog.getByRole('combobox', { name: 'Column' }).click();
  const columns = page.getByRole('listbox', { name: 'Column' });
  await expect(columns).toHaveAttribute('data-slot', 'select-list');
  await expect(columns.getByRole('option')).toHaveText(['Backlog', 'In progress']);
  await columns.getByRole('option', { name: 'In progress' }).click();
  await expect(dialog.getByRole('combobox', { name: 'Column' })).toHaveText('In progress');

  await dialog.getByRole('button', { name: 'Tags' }).click();
  const tags = page.getByRole('dialog', { name: 'Tags' });
  await expect(tags).toHaveAttribute('data-slot', 'popover-content');
  const field = tags.getByRole('textbox', { name: 'Search or create tag' });
  await expect(field).toBeFocused();
  await field.fill('bug');
  await field.press('Enter'); // a new tag, ticked
  await expect(tags.getByRole('checkbox', { name: 'bug' })).toBeChecked();
  await expect(dialog.getByRole('button', { name: 'Tags' })).toHaveText('bug');
  await page.keyboard.press('Escape');
  await expect(tags).toBeHidden();
  await expect(dialog).toBeVisible();

  // Folder chip returns to the project picker (F2.4); folder search lives there.
  await dialog.getByRole('button', { name: 'Folder' }).click();
  await expect(dialog.getByRole('combobox', { name: 'Search projects' })).toBeFocused();
  await expect(dialog.getByRole('option', { name: 'Use a folder…' })).toBeVisible();
});
