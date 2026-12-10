// Pull requests on any card (#367). Slice 1: an agent in a plain card's
// terminal attaches the PR it opened with `tabsh pr add <url>`, and the board
// shows that PR's badge without a reload. Slice 2: the user attaches one in the
// card's Pull requests tab. Slice 4: a PR is detached by its row's × or
// `tabsh pr remove <url>`. `gh` is faked through TABSH_GH.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Locator, Page } from '@playwright/test';
import type { PrState } from '../src/app/board/worktree.ts';
import { contrastRatio, hexRgb, type Rgb } from '../src/app/ui/contrast.ts';
import { startDaemon } from './daemon.ts';
import { expect, openApp, openInPanel, setOnboarded, test } from './fixture.ts';
import { runCli } from './helpers/cli.ts';

const PR_URL = 'https://github.com/example/repo/pull/7';
// A second PR gh views: merged, with no title. A third, closed, with a lower number.
const PR_URL_2 = 'https://github.com/example/repo/pull/8';
const PR_URL_3 = 'https://github.com/example/repo/pull/3';
const card = (page: Page, name: string) => page.locator('#board .board-card').filter({ hasText: name });

// A `gh` logged in to github.com only, that views PR_URL (typed with or without
// a trailing `/`) as a PR titled "Fix it" from `fix/it`, open until a test writes
// another state (`MERGED`, `CLOSED`) to `<dir>/state`; PR_URL_2 as a merged PR
// with no title, PR_URL_3 as a closed one; and fails like gh for anything else.
function fakeGh(dir: string): string {
  const gh = path.join(dir, 'fake-gh');
  const stateFile = path.join(dir, 'state');
  writeFileSync(
    gh,
    `#!/bin/sh
for last; do :; done
if [ "$1" = auth ] && [ "$2" = status ]; then
  [ "$last" = github.com ] && exit 0
  echo "not logged in to $last" >&2
  exit 1
fi
if [ "$1" = pr ] && [ "$2" = view ] && { [ "$last" = '${PR_URL}' ] || [ "$last" = '${PR_URL}/' ]; }; then
  state=OPEN
  [ -f '${stateFile}' ] && state=$(cat '${stateFile}')
  echo '{"state":"'"$state"'","url":"${PR_URL}","number":7,"title":"Fix it","headRefName":"fix/it","baseRefName":"main","headRefOid":"abc"}'
  exit 0
fi
if [ "$1" = pr ] && [ "$2" = view ] && [ "$last" = '${PR_URL_2}' ]; then
  echo '{"state":"MERGED","url":"${PR_URL_2}","number":8,"title":"","headRefName":"docs/it","baseRefName":"main","headRefOid":"def"}'
  exit 0
fi
if [ "$1" = pr ] && [ "$2" = view ] && [ "$last" = '${PR_URL_3}' ]; then
  echo '{"state":"CLOSED","url":"${PR_URL_3}","number":3,"title":"Docs","headRefName":"docs/old","baseRefName":"main","headRefOid":"0ab"}'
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
    // #379: a card holding one PR shows its number too.
    await expect(badge).toHaveText('#7 Open');

    const refused = await runCli(daemon, ['pr', 'add', 'not-a-url'], id);
    expect(refused.code).toBe(1);
    expect(refused.stderr).toContain('not a pull request URL');
    await expect(badge).toHaveCount(1);

    // A host gh is not logged in to is refused before gh views anything.
    const foreign = await runCli(daemon, ['pr', 'add', 'https://attacker.example/o/r/pull/1'], id);
    expect(foreign.code).toBe(1);
    expect(foreign.stderr).toContain('not a GitHub host gh is logged in to');
    await expect(badge).toHaveCount(1);

    // Outside a tabsh terminal there is no card to attach to.
    const outside = await runCli(daemon, ['pr', 'add', PR_URL], null);
    expect(outside.code).toBe(1);
    expect(outside.stderr).toContain('not inside a tabsh terminal (TABSH_SESSION_ID is not set)');

    // F6.7: an older daemon sends no `prs`, only `pr_url` and `pr_state`; the
    // page still shows the card's PR.
    let stripped = 0;
    await page.route('**/api/sessions', async (route) => {
      if (route.request().method() !== 'GET') return route.fallback();
      const res = await route.fetch();
      const sessions = (await res.json()) as Record<string, unknown>[];
      for (const s of sessions) delete s.prs;
      stripped += 1;
      await route.fulfill({ response: res, json: sessions });
    });
    await page.reload();
    await boardAlone(page);
    await expect(target.locator('a.pr-badge')).toHaveAttribute('href', PR_URL);
    await expect(target.locator('a.pr-badge')).toHaveAttribute('data-state', 'open');
    // The list the page loaded really was the stripped one.
    expect(stripped).toBeGreaterThanOrEqual(1);
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

test('the user attaches a PR in the tab', async ({ page }) => {
  test.setTimeout(60_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGh(ghDir) } });
  try {
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: 'Plain card in the tab', cwd: folder },
    });
    expect(made.status()).toBe(200);
    const other = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: 'Another plain card', cwd: folder },
    });
    expect(other.status()).toBe(200);
    await openApp(page, daemon);
    await boardAlone(page);
    const target = card(page, 'Plain card in the tab');
    await target.click();

    // F2.1, F2.2: a plain card's Panel menu offers Pull requests; its tab has the field and Attach.
    await openInPanel(page, 'Pull requests');
    const panel = page.locator('#panel');
    const tab = panel.getByRole('tab', { name: 'Pull requests', exact: true });
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    const body = page.locator('#pr');
    const field = body.getByRole('textbox', { name: 'Pull request link', exact: true });
    const attach = body.getByRole('button', { name: 'Attach', exact: true });
    await expect(field).toBeVisible();
    await expect(attach).toBeVisible();
    const rows = body.getByRole('list', { name: 'Pull requests', exact: true }).getByRole('listitem');
    await expect(rows).toHaveCount(0);

    // F2.3, F3.1: Enter attaches; the row shows the badge, number, title and link; the field clears.
    await field.fill(PR_URL);
    await field.press('Enter');
    await expect(rows).toHaveCount(1);
    const row = rows.first();
    await expect(row.locator('.pr-badge')).toHaveAttribute('data-state', 'open');
    await expect(row.locator('.pr-badge')).toHaveText('Open');
    await expect(row).toContainText('#7');
    await expect(row).toContainText('Fix it');
    const link = row.getByRole('link', { name: 'Open pull request', exact: true });
    await expect(link).toHaveAttribute('href', PR_URL);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(field).toHaveValue('');
    // F3.4: one PR labels the tab with its number.
    const one = panel.getByRole('tab', { name: 'Pull request #7', exact: true });
    await expect(one).toHaveText('#7');
    await expect(one).toHaveAttribute('aria-selected', 'true');
    // F1.2: the board card shows it too.
    await expect(target.locator('a.pr-badge')).toHaveAttribute('href', PR_URL);

    // F2.4: gh refuses the URL; its reason shows under the field, the text stays, nothing is added.
    const missing = 'https://github.com/example/repo/pull/404';
    await field.fill(missing);
    await attach.click();
    await expect(body.getByRole('alert')).toContainText('Could not resolve to a PullRequest');
    await expect(field).toHaveValue(missing);
    await expect(rows).toHaveCount(1);
    // F2.4 as F1.6: not a PR URL is refused before gh runs.
    await field.fill('not-a-url');
    await attach.click();
    await expect(body.getByRole('alert')).toHaveText('not a pull request URL');
    await expect(field).toHaveValue('not-a-url');
    await expect(rows).toHaveCount(1);

    // F2.5: while the daemon has not answered, Attach is disabled.
    let release: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/api/sessions/*/prs', async (route) => {
      await held;
      await route.fallback();
    });
    await field.fill(PR_URL_2);
    await attach.click();
    await expect(attach).toBeDisabled();
    // Still disabled after a trip to another card and back.
    await card(page, 'Another plain card').click();
    await expect(page.locator('#frame')).toContainText('Another plain card');
    await target.click();
    await expect(field).toBeVisible();
    await expect(attach).toBeDisabled();
    release();
    // F3.1: rows in added order; a PR with no title shows none. F3.4: two PRs, "2 PRs".
    await expect(rows).toHaveCount(2);
    await expect(attach).toBeEnabled();
    await expect(body.getByRole('alert')).toHaveCount(0);
    await expect(rows.nth(0)).toContainText('#7');
    await expect(rows.nth(1)).toContainText('#8');
    await expect(rows.nth(1).locator('.pr-badge')).toHaveAttribute('data-state', 'merged');
    await expect(field).toHaveValue('');
    // The row holds the badge, the number and the link, and nothing in place of a title;
    // on this plain card, its preview toggle too (#388).
    await expect(rows.nth(1)).toHaveText(/^\s*Merged\s*#8\s*Open pull request\s*Show changes\s*$/);
    const second = rows.nth(1).getByRole('link', { name: 'Open pull request', exact: true });
    await expect(second).toHaveAttribute('href', PR_URL_2);
    await expect(second).toHaveAttribute('target', '_blank');
    await expect(panel.getByRole('tab', { name: '2 PRs', exact: true })).toHaveAttribute('aria-selected', 'true');

    // Added order, not number order: #3, attached last, is the last row.
    await page.unrouteAll();
    await field.fill(PR_URL_3);
    await attach.click();
    await expect(rows).toHaveCount(3);
    await expect(field).toHaveValue('');
    await expect(rows.nth(0)).toContainText('#7');
    await expect(rows.nth(1)).toContainText('#8');
    await expect(rows.nth(2)).toContainText('#3');
    await expect(rows.nth(2)).toContainText('Docs');
    await expect(panel.getByRole('tab', { name: '3 PRs', exact: true })).toHaveAttribute('aria-selected', 'true');
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});


// A `gh` logged in to github.com that views PRs 7–11 of example/repo (with or
// without a trailing `/`), each titled from `<dir>/title-<n>` and in the state
// in `<dir>/state-<n>` when those exist, else "PR <n>" and open; anything else
// fails like gh. `gh pr diff` of one of them prints `<dir>/diff-<n>`, or fails
// like gh when there is none. Each call's arguments go to `<dir>/gh.log`, one
// line per call.
function fakeGhOfMany(dir: string): string {
  const gh = path.join(dir, 'fake-gh');
  writeFileSync(
    gh,
    `#!/bin/sh
echo "$*" >> '${dir}/gh.log'
for last; do :; done
if [ "$1" = auth ] && [ "$2" = status ]; then
  [ "$last" = github.com ] && exit 0
  exit 1
fi
n=\${last#https://github.com/example/repo/pull/}
n=\${n%/}
case "$1 $2 $n" in
  'pr view 7'|'pr view 8'|'pr view 9'|'pr view 10'|'pr view 11')
    title="PR $n"
    [ -f '${dir}/title-'"$n" ] && title=$(cat '${dir}/title-'"$n")
    state=OPEN
    [ -f '${dir}/state-'"$n" ] && state=$(cat '${dir}/state-'"$n")
    echo '{"state":"'"$state"'","url":"https://github.com/example/repo/pull/'"$n"'","number":'"$n"',"title":"'"$title"'","headRefName":"b'"$n"'","baseRefName":"main","headRefOid":"abc"}'
    exit 0;;
  'pr diff 7'|'pr diff 8'|'pr diff 9'|'pr diff 10'|'pr diff 11')
    [ -f '${dir}/diff-'"$n" ] && { cat '${dir}/diff-'"$n"; exit 0; }
    echo "could not find pull request diff: HTTP 406" >&2
    exit 1;;
esac
echo 'GraphQL: Could not resolve to a PullRequest' >&2
exit 1
`,
  );
  execFileSync('chmod', ['+x', gh]);
  return gh;
}

test('a card holds several PRs', async ({ page }) => {
  test.setTimeout(60_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  const auth = { Authorization: `Bearer ${daemon.token}` };
  try {
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: auth,
      data: { name: 'Card with several PRs', cwd: folder },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    const side = await page.request.post(`${daemon.baseUrl}/api/sessions`, { headers: auth, data: { parent: id } });
    expect(side.status()).toBe(200);
    const sideId = ((await side.json()) as { id: string }).id;
    await openApp(page, daemon);
    await boardAlone(page);
    const target = card(page, 'Card with several PRs');
    await expect(target).toBeVisible();
    const badges = target.locator('a.pr-badge');
    const more = target.locator('.pr-more');

    // F1.4, F1.8: 7 from the card, then 8 from its side terminal: both on the
    // card, in the order they were added (F3.2).
    const first = await runCli(daemon, ['pr', 'add', pr(7)], id);
    expect(first.code, first.stderr).toBe(0);
    const fromSide = await runCli(daemon, ['pr', 'add', pr(8)], sideId);
    expect(fromSide.code, fromSide.stderr).toBe(0);
    await expect(badges).toHaveCount(2);
    await expect(badges.nth(0)).toHaveAttribute('href', pr(7));
    await expect(badges.nth(1)).toHaveAttribute('href', pr(8));
    // #379: each badge reads "#<number> <State>", number first.
    await expect(badges).toHaveText(['#7 Open', '#8 Open']);
    await expect(more).toHaveCount(0);

    // F3.3: past three, the first three badges and "+N" naming the rest.
    for (const n of [9, 10, 11]) {
      const added = await runCli(daemon, ['pr', 'add', pr(n)], id);
      expect(added.code, added.stderr).toBe(0);
    }
    await expect(badges).toHaveCount(3);
    for (const [i, n] of [7, 8, 9].entries()) await expect(badges.nth(i)).toHaveAttribute('href', pr(n));
    await expect(badges).toHaveText(['#7 Open', '#8 Open', '#9 Open']);
    await expect(more).toHaveText('+2');
    await expect(more).toHaveAttribute('title', '#10, #11');

    // F1.3: 7 again, typed with a trailing `/`, after its title changed and it
    // merged: still five PRs, 7 first, refreshed, and its badge says so.
    await expect(badges.nth(0)).toHaveAttribute('data-state', 'open');
    writeFileSync(path.join(ghDir, 'title-7'), 'Renamed');
    writeFileSync(path.join(ghDir, 'state-7'), 'MERGED');
    const again = await runCli(daemon, ['pr', 'add', `${pr(7)}/`], id);
    expect(again.code, again.stderr).toBe(0);
    await expect(badges.nth(0)).toHaveAttribute('data-state', 'merged');
    await expect(badges.nth(0)).toHaveText('#7 Merged');
    await expect(badges.nth(0)).toHaveAttribute('href', pr(7));
    await expect(badges).toHaveCount(3);
    await expect(more).toHaveText('+2');
    const res = await page.request.get(`${daemon.baseUrl}/api/sessions`, { headers: auth });
    const row = ((await res.json()) as { id: string; prs: { number: number; title: string }[] }[]).find(
      (s) => s.id === id,
    );
    expect(row?.prs.map((p) => p.number)).toEqual([7, 8, 9, 10, 11]);
    expect(row?.prs[0].title).toBe('Renamed');
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

// Slice 5 (#371): a PR merged on GitHub shows as merged without the user doing
// anything. The page's sync before the attach finds nothing to view, so it
// doesn't hold off the poll the reload makes (the throttle rule).
test("a merged PR's badge updates", async ({ page }) => {
  test.setTimeout(60_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-poll-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGh(ghDir) } });
  try {
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: 'Plain card whose PR merges', cwd: folder },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    await openApp(page, daemon);
    await boardAlone(page);
    const target = card(page, 'Plain card whose PR merges');
    await expect(target).toBeVisible();

    const added = await runCli(daemon, ['pr', 'add', PR_URL], id);
    expect(added.code, added.stderr).toBe(0);
    await expect(target.locator('a.pr-badge')).toHaveAttribute('data-state', 'open');

    // Merged on GitHub; the reload is a session sync, which polls the card.
    writeFileSync(path.join(ghDir, 'state'), 'MERGED');
    await page.reload();
    await boardAlone(page);
    const badge = target.locator('a.pr-badge');
    await expect(badge).toHaveAttribute('data-state', 'merged');
    await expect(badge).toContainText('Merged');
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

test('detach a PR', async ({ page }) => {
  test.setTimeout(60_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  try {
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: 'Card that lets go of a PR', cwd: folder },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    for (const n of [7, 8]) {
      const added = await runCli(daemon, ['pr', 'add', pr(n)], id);
      expect(added.code, added.stderr).toBe(0);
    }
    await openApp(page, daemon);
    await boardAlone(page);
    const target = card(page, 'Card that lets go of a PR');
    const badges = target.locator('a.pr-badge');
    await expect(badges).toHaveCount(2);
    await target.click();
    await openInPanel(page, 'Pull requests');
    const body = page.locator('#pr');
    const rows = body.getByRole('list', { name: 'Pull requests', exact: true }).getByRole('listitem');
    await expect(rows).toHaveCount(2);

    // F4.1: the row's × detaches it; the other row and its board badge stay.
    await body.getByRole('button', { name: 'Detach pull request #7', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('#8');
    await expect(badges).toHaveCount(1);
    await expect(badges.first()).toHaveAttribute('href', pr(8));
    // The PR on GitHub is untouched: gh was only asked who it is logged in as and to view.
    const ghCalls = () => readFileSync(path.join(ghDir, 'gh.log'), 'utf8').trim().split('\n');
    const attachCalls = ghCalls();
    for (const call of attachCalls) expect(call).toMatch(/^(auth status --hostname github\.com|pr view .*)$/);

    // F4.3 while 8 is held: a URL never attached is refused and 8 stays.
    const never = await runCli(daemon, ['pr', 'remove', pr(9)], id);
    expect(never.code).toBe(1);
    expect(never.stderr).toContain('not attached to this card');
    await expect(rows).toHaveCount(1);
    await expect(badges).toHaveCount(1);

    // F4.2: `tabsh pr remove` from the card's terminal does the same and exits 0.
    const removed = await runCli(daemon, ['pr', 'remove', pr(8)], id);
    expect(removed.code, removed.stderr).toBe(0);
    await expect(rows).toHaveCount(0);
    await expect(badges).toHaveCount(0);

    // F4.3: a URL the card does not hold: 404 "not attached to this card", exit 1.
    const again = await runCli(daemon, ['pr', 'remove', pr(8)], id);
    expect(again.code).toBe(1);
    expect(again.stderr).toContain('not attached to this card');
    await expect(badges).toHaveCount(0);
    // Neither the × nor `pr remove` ran gh at all.
    expect(ghCalls()).toEqual(attachCalls);
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

// #381: what the eye sees of a PR badge, read in the page: its text colour,
// and the badge's tint composited down through every ancestor's background to
// the first opaque one. Both come back as 8-bit sRGB from a 1×1 canvas, which
// parses any colour the page computes (`oklab(…)` and `color(srgb …)` too).
async function badgeColours(badge: Locator): Promise<{ text: Rgb; background: Rgb }> {
  return badge.evaluate(async (el) => {
    const chain: Element[] = [];
    for (let n: Element | null = el; n; n = n.parentElement) chain.push(n);
    // A colour read mid-transition is the in-between one: wait for the
    // finite animations on the badge and its ancestors (hover, theme change).
    const running = chain.flatMap((n) => n.getAnimations()).filter((a) => a.effect?.getTiming().iterations !== Infinity);
    await Promise.all(running.map((a) => a.finished.catch(() => undefined)));
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) throw new Error('no 2d context');
    const paint = (colour: string) => {
      g.fillStyle = '#010203';
      g.fillStyle = colour;
      if (g.fillStyle === '#010203') throw new Error(`the canvas cannot parse ${colour}`);
      g.fillRect(0, 0, 1, 1);
    };
    const pixel = (): [number, number, number] => {
      const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
      return [r, gr, b];
    };
    paint('#ffffff');
    for (const n of chain.reverse()) paint(getComputedStyle(n).backgroundColor);
    const background = pixel();
    paint(getComputedStyle(el).color);
    return { background, text: pixel() };
  });
}

// The badges' light-theme text colours before #381, which F2 keeps.
const LIGHT_TEXT: Record<PrState, Rgb> = {
  open: hexRgb('#166534'),
  merged: hexRgb('#5b21b6'),
  closed: hexRgb('#9f1239'),
};

// #381 F1, F2: in the built-in dark themes and Nord, every badge's text reads at
// 4.5:1 or more on the background it is drawn on; in a light theme too, and in
// the colour it had before.
test('PR badges read at 4.5:1 in dark and light themes, on the card and in the Pull requests tab', async ({ page }) => {
  test.setTimeout(180_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const repo = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-badge-repo-')));
  const git = (args: string[]) => execFileSync('git', args, { cwd: repo });
  git(['init', '-q', '-b', 'main']);
  git(['-c', 'user.email=t@t.t', '-c', 'user.name=T', 'commit', '-q', '--allow-empty', '-m', 'init']);
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const setState = async (n: number, state: PrState, id: string) => {
    writeFileSync(path.join(ghDir, `state-${n}`), state.toUpperCase());
    const added = await runCli(daemon, ['pr', 'add', pr(n)], id);
    expect(added.code, added.stderr).toBe(0);
  };
  try {
    await setOnboarded(page, daemon, true);
    // A worktree card holding PR 7 open, 8
    // merged and 9 closed.
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { name: 'Badges', cwd: repo, worktree: true },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    await setState(7, 'open', id);
    await setState(8, 'merged', id);
    await setState(9, 'closed', id);

    // `tabsh` follows the system's scheme; the others ignore it.
    const themes = [
      { theme: 'tabsh', scheme: 'dark', dark: true },
      { theme: 'default-dark', scheme: 'light', dark: true },
      { theme: 'nord', scheme: 'light', dark: true },
      { theme: 'tabsh', scheme: 'light', dark: false },
      { theme: 'github-light', scheme: 'dark', dark: false },
    ] as const;
    const states: PrState[] = ['open', 'merged', 'closed'];
    const seen: string[] = [];
    const check = async (where: string, badge: Locator, t: (typeof themes)[number]) => {
      const state = (await badge.getAttribute('data-state')) as PrState;
      const { text, background } = await badgeColours(badge);
      const ratio = contrastRatio(text, background);
      seen.push(`${t.theme} (${t.scheme}) ${where} ${state}: ${ratio.toFixed(2)}:1`);
      expect(ratio, `${t.theme} (${t.scheme}) ${where} ${state}: ${text} on ${background}`).toBeGreaterThanOrEqual(4.5);
      if (!t.dark) expect(text, `${t.theme} ${where} ${state}`).toEqual(LIGHT_TEXT[state]);
    };

    for (const t of themes) {
      const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
      const saved = await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, theme: t.theme } });
      expect(saved.ok()).toBe(true);
      await page.emulateMedia({ colorScheme: t.scheme });

      // The board card shows all three, at rest and hovered (its strongest fill).
      await openApp(page, daemon);
      await boardAlone(page);
      const html = page.locator('html');
      if (t.dark) await expect(html).toContainClass('dark');
      else await expect(html).not.toContainClass('dark');
      const target = card(page, 'Badges');
      const badges = target.locator('a.pr-badge');
      await expect(badges).toHaveCount(3);
      await page.mouse.move(0, 0);
      for (const [i, state] of states.entries()) {
        await expect(badges.nth(i)).toHaveAttribute('data-state', state);
        await check('card', badges.nth(i), t);
      }
      await target.locator('.card-head').hover();
      for (const i of states.keys()) await check('hovered card', badges.nth(i), t);
      await page.mouse.move(0, 0);

      // The Pull requests tab lists all three, each with its badge.
      await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${id}&panel=pr#token=${daemon.token}`);
      const listed = page.getByRole('list', { name: 'Pull requests' }).locator('.pr-badge');
      await expect(listed).toHaveCount(3);
      for (const [i, state] of states.entries()) {
        await expect(listed.nth(i)).toHaveAttribute('data-state', state);
        await check('tab', listed.nth(i), t);
      }
    }
    expect(seen).toHaveLength(themes.length * 9);
    console.log(seen.join('\n'));
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(repo, { recursive: true, force: true });
  }
});

// #388: a plain card has no branch to diff, so each PR it holds previews its own
// changes from `gh pr diff`, under its row: status and diff only, no File tab.
const DIFF_7 = `diff --git a/a.txt b/b.txt
similarity index 100%
rename from a.txt
rename to b.txt
diff --git a/img.png b/img.png
new file mode 100644
index 0000000..1111111
Binary files /dev/null and b/img.png differ
diff --git a/new.txt b/new.txt
new file mode 100644
index 0000000..2222222
--- /dev/null
+++ b/new.txt
@@ -0,0 +1 @@
+brand new
diff --git a/old.txt b/old.txt
deleted file mode 100644
index 3333333..0000000
--- a/old.txt
+++ /dev/null
@@ -1 +0,0 @@
-goes away
diff --git a/src/app.ts b/src/app.ts
index 4444444..5555555 100644
--- a/src/app.ts
+++ b/src/app.ts
@@ -1 +1,2 @@
-const hi = 1;
+const hello = 1;
+export { hello };
`;
const DIFF_8 = `diff --git a/docs.md b/docs.md
new file mode 100644
index 0000000..6666666
--- /dev/null
+++ b/docs.md
@@ -0,0 +1 @@
+# Docs
`;

test("a plain card previews each attached PR's changes", async ({ page }) => {
  test.setTimeout(60_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  try {
    writeFileSync(path.join(ghDir, 'diff-7'), DIFF_7);
    writeFileSync(path.join(ghDir, 'diff-8'), DIFF_8);
    // Over the daemon's 2 MB: a small file, then one gh is still printing when the cap cuts it.
    writeFileSync(
      path.join(ghDir, 'diff-10'),
      `${DIFF_8}diff --git a/huge.txt b/huge.txt\n--- a/huge.txt\n+++ b/huge.txt\n@@ -1 +1,70000 @@\n${'+0123456789012345678901234567890\n'.repeat(70_000)}`,
    );
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: 'Plain card with PRs to preview', cwd: folder },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    for (const n of [7, 8, 9, 10]) {
      const added = await runCli(daemon, ['pr', 'add', pr(n)], id);
      expect(added.code, added.stderr).toBe(0);
    }
    await openApp(page, daemon);
    await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${id}&panel=pr#token=${daemon.token}`);
    const body = page.locator('#pr');
    const rows = body.getByRole('list', { name: 'Pull requests', exact: true }).locator(':scope > li');
    await expect(rows).toHaveCount(4);
    const toggle = (i: number) => rows.nth(i).getByRole('button', { name: /^(Show|Hide) changes$/ });
    const files = (n: number) => body.getByRole('list', { name: `Changed files in #${n}`, exact: true });
    const fileRow = (n: number, file: string) =>
      files(n)
        .getByRole('listitem')
        .filter({ has: page.getByText(file, { exact: true }) });
    const diffLine = (row: Locator, type: 'change-addition' | 'change-deletion') =>
      row.locator(`[data-line][data-line-type="${type}"]`);

    // Nothing is fetched until asked.
    await expect(toggle(0)).toHaveText('Show changes');
    await expect(toggle(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(files(7)).toHaveCount(0);
    expect(readFileSync(path.join(ghDir, 'gh.log'), 'utf8')).not.toContain('pr diff');

    // AC1: Show changes lists #7's files, each with its status, and draws their diff under the row.
    await toggle(0).click();
    await expect(toggle(0)).toHaveText('Hide changes');
    await expect(toggle(0)).toHaveAttribute('aria-expanded', 'true');
    await expect(diffLine(fileRow(7, 'src/app.ts'), 'change-deletion')).toHaveText('const hi = 1;', {
      timeout: 20_000,
    });
    await expect(diffLine(fileRow(7, 'src/app.ts'), 'change-addition')).toHaveText([
      'const hello = 1;',
      'export { hello };',
    ]);
    await expect(files(7).getByRole('listitem')).toHaveCount(5);
    const want: [string, string, string][] = [
      ['b.txt', 'R', 'Renamed'],
      ['img.png', 'A', 'Added'],
      ['new.txt', 'A', 'Added'],
      ['old.txt', 'D', 'Deleted'],
      ['src/app.ts', 'M', 'Modified'],
    ];
    for (const [file, status, label] of want) {
      await expect(fileRow(7, file)).toHaveAttribute('data-status', status);
      await expect(fileRow(7, file).getByLabel(label)).toBeVisible();
    }
    await expect(fileRow(7, 'b.txt')).toContainText('from a.txt');
    await expect(fileRow(7, 'img.png')).toContainText('Binary file');
    await expect(diffLine(fileRow(7, 'new.txt'), 'change-addition')).toHaveText('brand new');
    await expect(diffLine(fileRow(7, 'old.txt'), 'change-deletion')).toHaveText('goes away');
    // The repo may not be on this disk: a file row opens nothing.
    await expect(files(7).getByRole('button')).toHaveCount(0);
    await fileRow(7, 'new.txt').click();
    await expect(page.locator('#panel').getByRole('tab', { name: 'new.txt', exact: true })).toHaveCount(0);
    // A plain card still has no branch of its own to list.
    await expect(body.getByRole('list', { name: 'Changed files', exact: true })).toHaveCount(0);
    await expect(body).toContainText('No worktree');

    // Several PRs: #8 opens beside #7, with its own files; gh is asked for each by its URL.
    await toggle(1).click();
    await expect(diffLine(fileRow(8, 'docs.md'), 'change-addition')).toHaveText('# Docs');
    await expect(files(8).getByRole('listitem')).toHaveCount(1);
    await expect(files(7).getByRole('listitem')).toHaveCount(5);
    const log = readFileSync(path.join(ghDir, 'gh.log'), 'utf8');
    expect(log).toContain(`pr diff --color=never -- ${pr(7)}`);
    expect(log).toContain(`pr diff --color=never -- ${pr(8)}`);

    expect(problems).toEqual([]);

    // gh's own reason shows under a PR whose diff it could not get.
    await toggle(2).click();
    await expect(rows.nth(2).getByRole('alert')).toContainText('could not find pull request diff');

    // A diff over 2 MB: what was read is listed, the cut file says why it has no lines,
    // and the preview says later files are not listed.
    await toggle(3).click();
    await expect(diffLine(fileRow(10, 'docs.md'), 'change-addition')).toHaveText('# Docs');
    await expect(fileRow(10, 'huge.txt')).toContainText('Too large to show');
    await expect(rows.nth(3)).toContainText('The diff is over 2 MB: later files are not listed');
    await expect(rows.nth(1)).not.toContainText('later files are not listed');

    // Clicking again hides #7's changes; #8's stay.
    await toggle(0).click();
    await expect(toggle(0)).toHaveText('Show changes');
    await expect(toggle(0)).toHaveAttribute('aria-expanded', 'false');
    await expect(files(7)).toHaveCount(0);
    await expect(files(8)).toBeVisible();
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});
