// A card slides to its new status: a hook's move, or the card menu's, draws a
// copy (the ghost) travelling over the board while the real card, already at
// its new place, waits. The page's Element.animate is wrapped so every
// animation on a card or a ghost starts paused: a test finishes them
// itself (`finish`), or reads the ghost at a chosen point (`at`), so no
// assertion races the 250 ms.
import type { Locator, Page } from '@playwright/test';
import type { Daemon } from './daemon.ts';
import { expect, openApp, setOnboarded, test } from './fixture.ts';

type Layout = 'columns' | 'list' | 'focus';

const headers = (daemon: Daemon) => ({ Authorization: `Bearer ${daemon.token}` });

const ghosts = (page: Page) => page.locator('[data-board-ghost]');
const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });
const col = (page: Page, status: string) => page.locator(`#board .board-col[data-status="${status}"]`);
const topList = (page: Page) => page.locator('#board.focus .focus-top');
const group = (page: Page, status: string) => page.locator(`#board.focus .focus-bottom .board-col[data-status="${status}"]`);
const visibleMenu = (page: Page) => page.getByRole('menu', { name: 'Card' });

// Where a status's cards are drawn in a layout.
const place = (page: Page, layout: Layout, status: string): Locator =>
  layout === 'focus' ? (['needs_input', 'completed'].includes(status) ? topList(page) : group(page, status)) : col(page, status);
const at = (page: Page, layout: Layout, status: string, name: string | RegExp) =>
  place(page, layout, status).locator('.board-card').filter({ hasText: name });

type Box = { x: number; y: number; width: number; height: number };
const boxOf = async (l: Locator): Promise<Box> => {
  const b = await l.boundingBox();
  if (!b) throw new Error('no box');
  return b;
};
const near = (a: Box, b: Box, px = 2) => {
  expect(Math.abs(a.x - b.x)).toBeLessThanOrEqual(px);
  expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(px);
};

// Every animation on a card or a ghost starts paused (the kit's menus and the
// tabs' own slides run as usual).
test.beforeEach(async ({ page, daemon }) => {
  await page.addInitScript(() => {
    const real = Element.prototype.animate;
    Element.prototype.animate = function (this: Element, ...args: Parameters<Element['animate']>) {
      const a = real.apply(this, args);
      if (this.closest('[data-board-ghost], .board-card')) a.pause();
      return a;
    };
    // The page's own visibility, as a test sets it.
    (window as unknown as { hideTab: (on: boolean) => void }).hideTab = (on) => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => on });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    // The board events socket, so a test can drop it.
    const sockets: WebSocket[] = [];
    const Real = window.WebSocket;
    window.WebSocket = class extends Real {
      constructor(...a: ConstructorParameters<typeof WebSocket>) {
        super(...a);
        sockets.push(this);
      }
    } as typeof WebSocket;
    const events = () => sockets.filter((s) => s.url.includes('/api/board/events') && s.readyState === WebSocket.OPEN);
    (window as unknown as { dropEvents: () => void }).dropEvents = () => {
      for (const s of events()) s.close();
    };
    (window as unknown as { eventsOpen: () => number }).eventsOpen = () => events().length;
  });
  await setOnboarded(page, daemon, true);
});

test.afterEach(async ({ page, daemon }) => {
  const list = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers: headers(daemon) });
  for (const s of (await list.json()) as { id: string }[]) {
    await page.request.delete(`${daemon.baseUrl}/api/sessions/${s.id}`, { headers: headers(daemon) });
  }
});

// Cards made on the daemon in the status they should start in, before the
// page opens.
async function seed(
  page: Page,
  daemon: Daemon,
  cwd: string,
  cards: [name: string, status: string][],
): Promise<Record<string, string>> {
  const ids: Record<string, string> = {};
  for (const [name, status] of cards) {
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: headers(daemon),
      data: { prompt: name, command: 'true', cwd },
    });
    expect(made.status()).toBe(200);
    ids[name] = ((await made.json()) as { id: string }).id;
    await patch(page, daemon, ids[name], { status });
  }
  return ids;
}

// A hook's move (no source: the daemon's default), or another's.
async function patch(page: Page, daemon: Daemon, id: string, data: object): Promise<void> {
  const res = await page.request.patch(`${daemon.baseUrl}/api/sessions/${id}/status`, {
    headers: headers(daemon),
    data,
  });
  expect(res.status()).toBe(200);
}
const hook = (page: Page, daemon: Daemon, id: string, status: string, note?: string) =>
  patch(page, daemon, id, { status, ...(note ? { note } : {}) });

// The board alone, in a layout (the Board button steps columns, list, Focus).
async function openBoard(page: Page, daemon: Daemon, layout: Layout, size = { width: 1700, height: 900 }) {
  await page.setViewportSize(size);
  await openApp(page, daemon);
  await page.locator('#board-btn').click();
  await page.locator('#drawer-close').click();
  await expect(page.locator('#frame')).toBeHidden();
  for (let i = layout === 'columns' ? 0 : layout === 'list' ? 1 : 2; i > 0; i--) await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toContainClass(layout === 'columns' ? 'fade-x' : layout);
}

// Where the ghost is `fraction` of the way (0 to 1) through its animation.
async function ghostAt(page: Page, fraction: number): Promise<Box> {
  await page.evaluate((f) => {
    const a = document.getAnimations().find((x) => (x.effect as KeyframeEffect).target?.matches('[data-board-ghost]'));
    if (!a) throw new Error('no ghost animation');
    a.currentTime = f * 250;
  }, fraction);
  return boxOf(ghosts(page));
}

// Lets every card and ghost animation end.
const finish = (page: Page) =>
  page.evaluate(() => {
    for (const a of document.getAnimations()) {
      const t = (a.effect as KeyframeEffect | null)?.target as Element | null;
      if (t?.closest('[data-board-ghost], .board-card')) a.finish();
    }
  });

// Two frames on: what a move draws after measuring in a frame would be there by now.
const frames = (page: Page) =>
  page.evaluate(() => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))));

// How many animations cards and ghosts have.
const motions = (page: Page) =>
  page.evaluate(
    () =>
      document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest('[data-board-ghost], .board-card'))
        .length,
  );

// What the ghost's animation changes, and for how long, and how.
const ghostMotion = (page: Page) =>
  ghosts(page).evaluate((el) => {
    const a = el.getAnimations()[0];
    const effect = a.effect as KeyframeEffect;
    const props = new Set(effect.getKeyframes().flatMap((k) => Object.keys(k)));
    for (const k of ['offset', 'easing', 'composite', 'computedOffset']) props.delete(k);
    return { props: [...props].sort(), duration: effect.getTiming().duration, easing: effect.getTiming().easing };
  });

// A fade's opacity at its start and end.
const fadeOf = (l: Locator) =>
  l.evaluate((el) => {
    const frames = (el.getAnimations()[0].effect as KeyframeEffect).getKeyframes();
    return [Number(frames[0].opacity), Number(frames[frames.length - 1].opacity)];
  });

const opacity = (l: Locator) => l.evaluate((el) => getComputedStyle(el).opacity);

// The card open in the drawer keeps its selected look while its ghost slides:
// the same fill and border as the real card, so a list row's ghost is not
// see-through over the rows it passes (#313).
for (const layout of ['list', 'columns'] as const) {
  test(`the open card's ghost keeps its selected look: ${layout}`, async ({ page, daemon, project }) => {
    const ids = await seed(page, daemon, project, [
      ['Mover', 'in_progress'],
      ['Stay A', 'needs_input'],
    ]);
    await openBoard(page, daemon, layout);
    // Rows fade between fills; without the fade each read is the settled one.
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
    await at(page, layout, 'in_progress', 'Mover').click();
    await expect(page.locator('#frame .drawer-title')).toHaveText('Mover');
    await expect(at(page, layout, 'in_progress', 'Mover')).toHaveAttribute('aria-current', 'true');
    await page.mouse.move(0, 0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    const look = (l: Locator) =>
      l.evaluate((el) => {
        const s = getComputedStyle(el);
        // The inset ring's colour only: the ghost floats with a drop shadow too.
        const ring = /(color\([^)]*\)|rgba?\([^)]*\)) 0px 0px 0px 1px inset/.exec(s.boxShadow)?.[1] ?? null;
        return { fill: s.backgroundColor, border: s.borderTopColor, ring };
      });
    const selected = await look(at(page, layout, 'in_progress', 'Mover'));

    await hook(page, daemon, ids.Mover, 'needs_input');
    await expect(ghosts(page)).toHaveCount(1);
    // A list row draws its border as an inset ring: both copies must have one.
    if (layout === 'list') expect(selected.ring).not.toBeNull();
    expect(await look(ghosts(page))).toEqual(selected);
  });
}

// F1.1, F1.2, F1.3: a hook's move draws a ghost from the old box to the new,
// over the real card, which is at its new place and hidden until it lands.
const MOVES: { layout: Layout; name: string; from: string; to: string }[] = [
  { layout: 'columns', name: 'column move', from: 'in_progress', to: 'needs_input' },
  { layout: 'list', name: 'list move', from: 'in_progress', to: 'needs_input' },
  { layout: 'focus', name: 'inside the top list', from: 'needs_input', to: 'completed' },
  { layout: 'focus', name: 'top list to the stack', from: 'needs_input', to: 'in_progress' },
  { layout: 'focus', name: 'between groups', from: 'backlog', to: 'in_progress' },
];

for (const m of MOVES) {
  test(`a hook move slides a ghost: ${m.layout}, ${m.name}`, async ({ page, daemon, project }) => {
    // Focus's top list puts the newest first: there Mover is made last, so it
    // is first, and moves to a place it isn't in. Elsewhere it is made first,
    // so the tab order has it before the cards it moves behind.
    const topMove = m.layout === 'focus' && m.from === 'needs_input' && m.to === 'completed';
    const stay: [string, string][] = [
      ['Stay A', m.to],
      ['Stay B', m.to],
      ['Stay C', m.from],
    ];
    const ids = await seed(page, daemon, project, topMove ? [...stay, ['Mover', m.from]] : [['Mover', m.from], ...stay]);
    await openBoard(page, daemon, m.layout);
    const old = await boxOf(at(page, m.layout, m.from, 'Mover'));
    await expect(ghosts(page)).toHaveCount(0);

    await hook(page, daemon, ids.Mover, m.to);
    const real = at(page, m.layout, m.to, 'Mover');
    await expect(real).toBeVisible();
    await expect(ghosts(page)).toHaveCount(1);

    // A copy over the board, not inside it: no one can click, read or focus it.
    const ghost = ghosts(page);
    const facts = await ghost.evaluate((el) => ({
      ariaHidden: el.getAttribute('aria-hidden'),
      inert: el.hasAttribute('inert'),
      inBoard: !!el.closest('#board'),
      events: getComputedStyle(el).pointerEvents,
      idents: [el, ...el.querySelectorAll('*')].filter((e) => e.id || e.hasAttribute('data-id')).length,
      text: el.textContent,
    }));
    expect(facts).toMatchObject({ ariaHidden: 'true', inert: true, inBoard: false, events: 'none', idents: 0 });
    expect(facts.text).toContain('Mover');
    // The real card is at its new place, last in its status, and hidden.
    // Last in its status (Focus's top list orders by time instead).
    if (!(m.layout === 'focus' && ['needs_input', 'completed'].includes(m.to)))
      await expect(place(page, m.layout, m.to).locator('.board-card').last()).toContainText('Mover');
    expect(await opacity(real)).toBe('0');

    // It travels for 250 ms, easing out, in a layer the size of the board that
    // clips to it, above the scrollers (on the page, not in one).
    expect(await ghostMotion(page)).toMatchObject({ duration: 250, easing: 'ease-out' });
    expect((await ghostMotion(page)).props).toContain('transform');
    const layer = await ghost.evaluate((el) => {
      const l = el.parentElement as HTMLElement;
      const r = l.getBoundingClientRect();
      const b = (document.getElementById('board') as HTMLElement).getBoundingClientRect();
      return {
        parent: l.parentElement === document.body,
        overflow: getComputedStyle(l).overflow,
        position: getComputedStyle(l).position,
        same: [r.x - b.x, r.y - b.y, r.width - b.width, r.height - b.height].every((d) => Math.abs(d) < 1),
        events: getComputedStyle(l).pointerEvents,
      };
    });
    expect(layer).toEqual({ parent: true, overflow: 'hidden', position: 'fixed', same: true, events: 'none' });

    // It starts at the old box and ends at the new, a way apart, and between
    // the two on the way.
    const target = await boxOf(real);
    expect(Math.hypot(target.x - old.x, target.y - old.y)).toBeGreaterThan(20);
    near(await ghostAt(page, 0), old, 8); // the board may settle a few pixels as it opens
    const middle = await ghostAt(page, 0.5);
    expect(middle.x).toBeGreaterThanOrEqual(Math.min(old.x, target.x) - 1);
    expect(middle.x).toBeLessThanOrEqual(Math.max(old.x, target.x) + 1);
    expect(middle.y).toBeGreaterThanOrEqual(Math.min(old.y, target.y) - 1);
    expect(middle.y).toBeLessThanOrEqual(Math.max(old.y, target.y) + 1);
    near(await ghostAt(page, 0.9999), target);

    await finish(page);
    await expect(ghosts(page)).toHaveCount(0);
    expect(await opacity(real)).toBe('1');
  });
}

// F1.3: while its ghost flies the real card is a card like any other.
test('the real card works while its ghost flies', async ({ page, daemon, project }) => {
  const ids = await seed(page, daemon, project, [['Mover', 'in_progress']]);
  await openBoard(page, daemon, 'columns');
  await hook(page, daemon, ids.Mover, 'needs_input');
  await expect(ghosts(page)).toHaveCount(1);
  const real = at(page, 'columns', 'needs_input', 'Mover');

  await real.click({ button: 'right' });
  await expect(visibleMenu(page)).toBeVisible();
  await expect(ghosts(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(visibleMenu(page)).toHaveCount(0);

  await real.focus();
  await expect(real).toBeFocused();
  await expect(ghosts(page)).toHaveCount(1);
  await page.keyboard.press('Enter');
  await expect(page.locator('#frame .drawer-title')).toHaveText('Mover');
  await page.locator('#drawer-close').click();
  await expect(page.locator('#frame')).toBeHidden();

  await hook(page, daemon, ids.Mover, 'completed');
  await expect(at(page, 'columns', 'completed', 'Mover')).toBeVisible();
  await expect(ghosts(page)).toHaveCount(1);
  await at(page, 'columns', 'completed', 'Mover').click();
  await expect(page.locator('#frame .drawer-title')).toHaveText('Mover');
});

// F1.4: whatever changes the card, or the board around it, ends its ghost and
// shows the real card.
test('a ghost is cancelled', async ({ page, daemon, project, twins }) => {
  const ids = await seed(page, daemon, project, [
    ['Mover', 'in_progress'],
    ['Pal', 'in_progress'],
  ]);
  const other = await seed(page, daemon, twins.alpha, [['Alpha one', 'backlog']]);
  await openBoard(page, daemon, 'columns');
  const real = (status: string) => at(page, 'columns', status, 'Mover');
  const start = async (to: string) => {
    await hook(page, daemon, ids.Mover, to);
    await expect(real(to)).toBeVisible();
    await expect(ghosts(page)).toHaveCount(1);
    expect(await opacity(real(to))).toBe('0');
  };
  const cancelled = async (status: string) => {
    await expect(ghosts(page)).toHaveCount(0);
    expect(await opacity(real(status))).toBe('1');
  };

  // A second hook move: the first ghost is replaced, the new one starting
  // from where the first was drawn.
  await start('needs_input');
  const drawn = await ghostAt(page, 0.5);
  await hook(page, daemon, ids.Mover, 'completed');
  await expect(real('completed')).toBeVisible();
  await expect(ghosts(page)).toHaveCount(1);
  near(await ghostAt(page, 0), drawn);
  expect(await opacity(real('completed'))).toBe('0');
  await expect(real('needs_input')).toHaveCount(0);

  // A drop.
  await real('completed').dragTo(col(page, 'in_progress').locator('.board-cards'));
  await expect(real('in_progress')).toBeVisible();
  await cancelled('in_progress');

  // A menu move goes on from where the ghost was, as a hook's does.
  await start('needs_input');
  const flying = await ghostAt(page, 0.5);
  await real('needs_input').click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitemradio', { name: 'Completed' }).click();
  await expect(real('completed')).toBeVisible();
  await expect(real('needs_input')).toHaveCount(0);
  await expect(ghosts(page)).toHaveCount(1);
  near(await ghostAt(page, 0), flying);
  await finish(page);
  await cancelled('completed');

  // The Archive rollback: a PATCH that fails, held until the ghost is seen.
  await start('in_progress');
  let release!: () => void;
  const held = new Promise<void>((r) => {
    release = r;
  });
  await page.route('**/api/sessions/*/status', async (route) => {
    if (route.request().method() !== 'PATCH') return route.fallback();
    await held;
    return route.fulfill({ status: 500, body: 'no' });
  });
  await real('in_progress').click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Archive' }).click();
  await expect(col(page, 'archived').locator('.col-count')).toHaveText('1');
  await expect(ghosts(page)).toHaveCount(1); // the optimistic Archive: a fade where it was
  expect(await ghostMotion(page)).toEqual({ props: ['opacity'], duration: 150, easing: 'ease-out' });
  release();
  await expect(real('in_progress')).toBeVisible();
  await cancelled('in_progress');
  await page.unroute('**/api/sessions/*/status');

  // A delete.
  await start('needs_input');
  await real('needs_input').click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Delete session' }).click();
  await expect(card(page, 'Mover')).toHaveCount(0);
  await frames(page);
  await expect(ghosts(page)).toHaveCount(0);

  // A filter change.
  await hook(page, daemon, other['Alpha one'], 'needs_input');
  await expect(at(page, 'columns', 'needs_input', 'Alpha one')).toBeVisible();
  await expect(ghosts(page)).toHaveCount(1);
  await page.locator('#board-filter-btn').click();
  await page.locator('.board-filter-menu button.fm-row', { hasText: 'alpha' }).click();
  await page.keyboard.press('Escape');
  await expect(ghosts(page)).toHaveCount(0);
  expect(await opacity(at(page, 'columns', 'needs_input', 'Alpha one'))).toBe('1');
  await page.locator('#board-filter-btn').click();
  await page.locator('.board-filter-menu button.fm-row', { hasText: 'alpha' }).click();
  await page.keyboard.press('Escape');

  // A layout switch.
  await hook(page, daemon, other['Alpha one'], 'completed');
  await expect(ghosts(page)).toHaveCount(1);
  await page.locator('#board-btn').click();
  await expect(page.locator('#board')).toContainClass('list');
  await expect(ghosts(page)).toHaveCount(0);
  expect(await opacity(at(page, 'list', 'completed', 'Alpha one'))).toBe('1');

  // The board hidden (the terminals' workspace shown), and the page hidden.
  await hook(page, daemon, other['Alpha one'], 'in_progress');
  await expect(ghosts(page)).toHaveCount(1);
  await page.evaluate(() => navigation.navigate('?view=terms').finished);
  await expect(page.locator('#board')).toBeHidden();
  await expect(ghosts(page)).toHaveCount(0);
  await page.evaluate(() => navigation.navigate('?view=board').finished);
  await expect(page.locator('#board')).toBeVisible();
  await hook(page, daemon, other['Alpha one'], 'needs_input');
  await expect(ghosts(page)).toHaveCount(1);
  await page.evaluate(() => (window as unknown as { hideTab: (on: boolean) => void }).hideTab(true));
  await expect(ghosts(page)).toHaveCount(0);
  expect(await opacity(at(page, 'list', 'needs_input', 'Alpha one'))).toBe('1');
  await page.evaluate(() => (window as unknown as { hideTab: (on: boolean) => void }).hideTab(false));
});

// F2: a card that moves where you can't see.
test('seen and unseen', async ({ page, daemon, project, twins }) => {
  const ids = await seed(page, daemon, project, [
    ['Fold in', 'in_progress'],
    ['Fold out', 'archived'],
  ]);
  await openBoard(page, daemon, 'list');
  // Into the folded Archived group: the ghost fades where the card was.
  const old = await boxOf(at(page, 'list', 'in_progress', 'Fold in'));
  await hook(page, daemon, ids['Fold in'], 'archived');
  await expect(page.locator('#board .board-col[data-status="archived"] .col-count')).toHaveText('2');
  await expect(ghosts(page)).toHaveCount(1);
  expect(await ghostMotion(page)).toEqual({ props: ['opacity'], duration: 150, easing: 'ease-out' });
  expect(await fadeOf(ghosts(page))).toEqual([1, 0]);
  near(await ghostAt(page, 0), old);
  near(await ghostAt(page, 0.99), old);
  await finish(page);
  await expect(ghosts(page)).toHaveCount(0);

  // Out of it (a hook leaves an archived card alone; the drawer's Move to
  // reaches it): no ghost, the real card fades in.
  await page.evaluate((id) => navigation.navigate(`?view=board&tab=${id}&drawer=1`).finished, ids['Fold out']);
  await page.locator('#frame .drawer-move').click();
  await visibleMenu(page).getByRole('menuitemradio', { name: 'In progress' }).click();
  const real = at(page, 'list', 'in_progress', 'Fold out');
  await expect(real).toBeVisible();
  await frames(page);
  await expect(ghosts(page)).toHaveCount(0);
  const fadeIn = await real.evaluate((el) => {
    const a = el.getAnimations()[0];
    return { duration: a?.effect?.getTiming().duration, props: a ? Object.keys((a.effect as KeyframeEffect).getKeyframes()[0]) : [] };
  });
  expect(fadeIn.duration).toBe(150);
  expect(fadeIn.props).toContain('opacity');
  expect(await fadeOf(real)).toEqual([0, 1]);
  await finish(page);

  // The drawer shut again, the columns have the whole width.
  await page.locator('#drawer-close').click();
  await expect(page.locator('#frame')).toBeHidden();
  // A card scrolled out of its column, moving to the end of another that is
  // scrolled out too: nothing.
  const names: [string, string][] = [];
  for (let i = 1; i <= 12; i++) names.push([`Back ${i}`, 'backlog'], [`Work ${i}`, 'in_progress']);
  const more = await seed(page, daemon, project, names);
  await page.locator('#board-btn').click(); // Focus
  await page.locator('#board-btn').click(); // columns
  await expect(page.locator('#board')).toContainClass('fade-x');
  await page.setViewportSize({ width: 1700, height: 500 });
  await expect(at(page, 'columns', 'backlog', 'Back 12')).toBeAttached();
  // Both ends are below the fold: scrolled out of their columns.
  const below = async (name: string, status: string) =>
    (await boxOf(at(page, 'columns', status, name))).y > (await boxOf(page.locator('#board'))).y + (await boxOf(page.locator('#board'))).height;
  expect(await below('Back 12', 'backlog')).toBe(true);
  expect(await below('Work 12', 'in_progress')).toBe(true);
  await hook(page, daemon, more['Back 12'], 'in_progress');
  await expect(at(page, 'columns', 'in_progress', 'Back 12')).toBeAttached();
  await frames(page);
  await expect(ghosts(page)).toHaveCount(0);
  expect(await motions(page)).toBe(0);
  // A card in view moving to the end of that column, out of view: a fade where it was.
  await hook(page, daemon, more['Back 2'], 'in_progress');
  await expect(at(page, 'columns', 'in_progress', 'Back 2')).toBeAttached();
  await expect(ghosts(page)).toHaveCount(1);
  expect(await ghostMotion(page)).toEqual({ props: ['opacity'], duration: 150, easing: 'ease-out' });
  await finish(page);

  // A card the filter removes, moving: nothing either.
  await seed(page, daemon, twins.alpha, [['Keep me', 'backlog']]);
  const beta = await seed(page, daemon, twins.beta, [['Hide me', 'in_progress']]);
  await page.locator('#board-filter-btn').click();
  await page.locator('.board-filter-menu button.fm-row', { hasText: 'alpha' }).click();
  await page.keyboard.press('Escape');
  await expect(card(page, 'Hide me')).toHaveCount(0);
  await hook(page, daemon, beta['Hide me'], 'needs_input');
  await expect(card(page, 'Hide me')).toHaveCount(0);
  await frames(page);
  await expect(ghosts(page)).toHaveCount(0);

  // A page the browser has hidden starts none.
  await page.locator('#board-filter-btn').click();
  await page.locator('.board-filter-menu button.fm-row', { hasText: 'alpha' }).click();
  await page.keyboard.press('Escape');
  await page.evaluate(() => (window as unknown as { hideTab: (on: boolean) => void }).hideTab(true));
  await hook(page, daemon, beta['Hide me'], 'completed');
  await expect(at(page, 'columns', 'completed', 'Hide me')).toBeVisible();
  await frames(page);
  await expect(ghosts(page)).toHaveCount(0);
  expect(await motions(page)).toBe(0);
  // The same move, the page shown again, does animate: the state could.
  await page.evaluate(() => (window as unknown as { hideTab: (on: boolean) => void }).hideTab(false));
  await hook(page, daemon, beta['Hide me'], 'needs_input');
  await expect(at(page, 'columns', 'needs_input', 'Hide me')).toBeVisible();
  await expect(ghosts(page)).toHaveCount(1);
});

// F3: only a hook's move and the card menu's animate.
test('what does not animate, and what does', async ({ page, daemon, project }) => {
  const ids = await seed(page, daemon, project, [
    ['Subject', 'in_progress'],
    ['Pal', 'backlog'],
  ]);
  await openBoard(page, daemon, 'columns');
  const none = async () => {
    await frames(page);
    await expect(ghosts(page)).toHaveCount(0);
    expect(await motions(page)).toBe(0);
  };

  // A drop.
  await card(page, 'Subject').dragTo(col(page, 'completed').locator('.board-cards'));
  await expect(at(page, 'columns', 'completed', 'Subject')).toBeVisible();
  await none();
  // A note only: the card stays, no ghost.
  await hook(page, daemon, ids.Subject, 'completed', 'a new note');
  await expect(at(page, 'columns', 'completed', 'Subject')).toContainText('a new note');
  await none();
  // A user's change from another browser.
  await patch(page, daemon, ids.Subject, { status: 'needs_input', source: 'user' });
  await expect(at(page, 'columns', 'needs_input', 'Subject')).toBeVisible();
  await none();
  // A new card.
  await seed(page, daemon, project, [['Newcomer', 'backlog']]);
  await expect(card(page, 'Newcomer')).toBeVisible();
  await none();
  // A reconnect's re-read: the socket drops, a hook's change is missed (no
  // page hears it), the socket opens again and the list is read.
  const open = () => page.evaluate(() => (window as unknown as { eventsOpen: () => number }).eventsOpen());
  await page.evaluate(() => (window as unknown as { dropEvents: () => void }).dropEvents());
  await expect.poll(open).toBe(0);
  await hook(page, daemon, ids.Subject, 'in_progress');
  await expect.poll(open, { timeout: 10_000 }).toBe(1);
  await expect(at(page, 'columns', 'in_progress', 'Subject')).toBeVisible({ timeout: 10_000 });
  await none();
  // Only reordered within its status: a drop onto its neighbour. Shown
  // again: the board hidden and back.
  await seed(page, daemon, project, [['Neighbour', 'backlog']]);
  await card(page, 'Neighbour').dragTo(col(page, 'in_progress').locator('.board-cards'));
  await expect(at(page, 'columns', 'in_progress', 'Neighbour')).toBeVisible();
  await none();
  await card(page, 'Neighbour').dragTo(card(page, 'Subject'), { targetPosition: { x: 10, y: 2 } });
  await none();
  await page.evaluate(() => navigation.navigate('?view=terms').finished);
  await expect(page.locator('#board')).toBeHidden();
  await page.evaluate(() => navigation.navigate('?view=board').finished);
  await expect(card(page, 'Subject')).toBeVisible();
  await none();
  // A reload draws the board first.
  await page.reload();
  await expect(card(page, 'Subject')).toBeVisible();
  await none();

  // What does: the menu's stage pick, Archive and Restore.
  const subject = () => card(page, 'Subject');
  const settled = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().includes('/status'));
  await subject().click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitemradio', { name: 'Completed' }).click();
  await expect(at(page, 'columns', 'completed', 'Subject')).toBeVisible();
  await expect(ghosts(page)).toHaveCount(1);
  expect((await ghostMotion(page)).props).toContain('transform');
  // Its response and its echo on the socket find the mark spent: the ghost
  // goes on, not drawn again from the start.
  await ghostAt(page, 0.4);
  await settled;
  await frames(page);
  expect(
    await page.evaluate(
      () => document.getAnimations().find((a) => (a.effect as KeyframeEffect).target?.matches('[data-board-ghost]'))?.currentTime,
    ),
  ).toBe(100);
  await finish(page);
  await subject().click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Archive' }).click();
  await expect(col(page, 'archived').locator('.col-count')).toHaveText('1');
  await expect(ghosts(page)).toHaveCount(1); // fades where it was
  expect((await ghostMotion(page)).props).toEqual(['opacity']);
  await finish(page);
  await expect(ghosts(page)).toHaveCount(0);
  await col(page, 'archived').locator('.col-toggle').click();
  await subject().click({ button: 'right' });
  await visibleMenu(page).getByRole('menuitem', { name: 'Restore' }).click();
  await expect(at(page, 'columns', 'backlog', 'Subject')).toBeVisible();
  await expect(ghosts(page)).toHaveCount(1); // Archived was open: a slide out of it
  expect((await ghostMotion(page)).props).toContain('transform');
  await finish(page);
});

// F4: reduced motion and the cap.
test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no card animates until the preference is off', async ({ page, daemon, project }) => {
    const ids = await seed(page, daemon, project, [['Subject', 'in_progress']]);
    await openBoard(page, daemon, 'columns');
    await hook(page, daemon, ids.Subject, 'needs_input');
    await expect(at(page, 'columns', 'needs_input', 'Subject')).toBeVisible();
    await frames(page);
    await expect(ghosts(page)).toHaveCount(0);
    expect(await motions(page)).toBe(0);
    expect(await opacity(at(page, 'columns', 'needs_input', 'Subject'))).toBe('1');

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await hook(page, daemon, ids.Subject, 'completed');
    await expect(at(page, 'columns', 'completed', 'Subject')).toBeVisible();
    await expect(ghosts(page)).toHaveCount(1);

    // And back on: the ghost in flight ends, a new move shows at once.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(ghosts(page)).toHaveCount(0);
    await hook(page, daemon, ids.Subject, 'needs_input');
    await expect(at(page, 'columns', 'needs_input', 'Subject')).toBeVisible();
    await frames(page);
    await expect(ghosts(page)).toHaveCount(0);
  });
});

test('at most 8 animations run at once', async ({ page, daemon, project }) => {
  const names: [string, string][] = [];
  for (let i = 1; i <= 10; i++) names.push([`Card ${i}`, 'in_progress']);
  const ids = await seed(page, daemon, project, names);
  await openBoard(page, daemon, 'list', { width: 1400, height: 1300 });
  for (const id of Object.values(ids)) await hook(page, daemon, id, 'needs_input');
  await expect(col(page, 'needs_input').locator('.board-card')).toHaveCount(10);
  await expect(ghosts(page)).toHaveCount(8);
  await frames(page);
  await expect(ghosts(page)).toHaveCount(8);
  // The first 8 hide their real cards until they land; the other 2 show at once.
  const hidden = await page.evaluate(
    () => [...document.querySelectorAll('#board .board-card')].filter((c) => getComputedStyle(c).opacity === '0').length,
  );
  expect(hidden).toBe(8);
  // The first 8 started are the ones that keep running.
  const flying = await ghosts(page).evaluateAll((g) => g.map((x) => x.textContent ?? ''));
  // A row reads its title then its age: "Card 1" is not "Card 10".
  const flew = (i: number) => flying.some((t) => new RegExp(`Card ${i}(?!\\d)`).test(t));
  for (let i = 1; i <= 8; i++) expect(flew(i)).toBe(true);
  for (const i of [9, 10]) expect(flew(i)).toBe(false);
  await finish(page);
  await expect(ghosts(page)).toHaveCount(0);
});

// F3.2: the setup screen's button makes a card and starts it; it is not a move to draw.
test('the setup screen starting its card does not animate', async ({ page, daemon }) => {
  await setOnboarded(page, daemon, false);
  await openBoard(page, daemon, 'columns');
  await page.locator('.board-onboarding').getByRole('button', { name: 'Set up with Claude Code' }).click();
  await expect(col(page, 'in_progress').locator('.board-card')).toHaveCount(1, { timeout: 15_000 });
  await frames(page);
  await expect(ghosts(page)).toHaveCount(0);
  expect(await motions(page)).toBe(0);
});

// F2: a card scrolled out of its own list is unseen even where it lies inside the board: Focus's
// bottom stack scrolls on its own, and a row scrolled up out of it sits over the top list.
test('a row scrolled out of its stack is unseen though it is inside the board', async ({ page, daemon, project }) => {
  const names: [string, string][] = [['Waiting', 'needs_input']];
  for (let i = 1; i <= 12; i++) names.push([`Idle ${i}`, 'backlog']);
  const ids = await seed(page, daemon, project, names);
  await openBoard(page, daemon, 'focus', { width: 1200, height: 700 });
  const stack = page.locator('#board.focus .focus-bottom');
  await stack.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const row = at(page, 'focus', 'backlog', /Idle 1(?!\d)/);
  const where = await boxOf(row);
  const board = await boxOf(page.locator('#board'));
  const gap = await boxOf(stack);
  // Inside the board, above the stack that scrolled it out.
  expect(where.y).toBeGreaterThan(board.y);
  expect(where.y + where.height).toBeLessThanOrEqual(gap.y + 1);
  await hook(page, daemon, ids['Idle 1'], 'completed');
  const real = at(page, 'focus', 'completed', /Idle 1(?!\d)/);
  await expect(real).toBeVisible();
  await expect(ghosts(page)).toHaveCount(0); // not a slide from a seen box
  expect(await fadeOf(real)).toEqual([0, 1]); // the real card fades in
  await finish(page);

  // Control: a row in view of the stack slides.
  await stack.evaluate((el) => {
    el.scrollTop = 0;
  });
  await hook(page, daemon, ids['Idle 2'], 'completed');
  await expect(at(page, 'focus', 'completed', /Idle 2(?!\d)/)).toBeVisible();
  await expect(ghosts(page)).toHaveCount(1);
});
