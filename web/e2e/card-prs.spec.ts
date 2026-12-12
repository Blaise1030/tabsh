// Pull requests on any card (#367). Slice 1: an agent in a plain card's
// terminal attaches the PR it opened with `tabsh pr add <url>`, and the board
// shows that PR's badge without a reload. Slice 2: the card's Pull requests tab
// lists them (#388 took out its attach field: only the CLI and Create PR attach). Slice 4: a PR is detached by its row's trash button or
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
// another state (`MERGED`, `CLOSED`) to `<dir>/state` (`pr merge` writes `MERGED`, or
// fails "not mergeable" while `<dir>/refuse` exists); PR_URL_2 as a merged PR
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
if [ "$1" = pr ] && [ "$2" = merge ] && [ "$last" = '${PR_URL}' ]; then
  if [ -f '${path.join(dir, 'refuse')}' ]; then echo 'Pull request is not mergeable' >&2; exit 1; fi
  echo MERGED > '${stateFile}'
  exit 0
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

// Shows the board without the drawer. The Board button only opens the board
// when it isn't showing: on a board already shown it steps the layout
// (columns, list, Focus), so it is never pressed then.
async function boardAlone(page: Page): Promise<void> {
  const button = page.locator('#board-btn');
  await expect(button).toBeVisible();
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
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
    // The board comes back as it was, in columns (#392: a list row shows only a
    // PR mark). Not boardAlone: its Board click would switch the layout.
    await expect(target).toBeVisible();
    await expect(page.locator('#board')).not.toContainClass('list');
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

test("a plain card's tab lists the PRs the CLI attached, and has no field to attach one", async ({ page }) => {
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
    const { id } = (await made.json()) as { id: string };
    await openApp(page, daemon);
    await boardAlone(page);
    const target = card(page, 'Plain card in the tab');
    await target.click();

    // F2.1: a plain card's Panel menu offers Pull requests. #388: the tab has no field
    // or Attach; with no PR it says how one gets there.
    await openInPanel(page, 'Pull requests');
    const panel = page.locator('#panel');
    const tab = panel.getByRole('tab', { name: 'Pull requests', exact: true });
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    const body = page.locator('#pr');
    await expect(body.getByRole('textbox')).toHaveCount(0);
    await expect(body.getByRole('button', { name: 'Attach', exact: true })).toHaveCount(0);
    await expect(body).toContainText('No pull requests yet');
    await expect(body).toContainText('tabsh pr add <url>');
    await expect(body).toContainText('Create PR');
    const rows = body.getByRole('list', { name: 'Pull requests', exact: true }).locator(':scope > li');
    await expect(rows).toHaveCount(0);

    // F3.1: `tabsh pr add` brings a row with the badge, number, title and link; the hint goes.
    const added = await runCli(daemon, ['pr', 'add', PR_URL], id);
    expect(added.code, added.stderr).toBe(0);
    await expect(rows).toHaveCount(1);
    await expect(body).not.toContainText('No pull requests yet');
    const row = rows.first();
    await expect(row.locator('.pr-badge')).toHaveAttribute('data-state', 'open');
    await expect(row.locator('.pr-badge')).toHaveText('Open');
    await expect(row).toContainText('#7');
    await expect(row).toContainText('Fix it');
    const link = row.getByRole('link', { name: 'Open pull request #7 on GitHub', exact: true });
    // The link is an icon: GitHub's mark, no words.
    await expect(link).toHaveText('');
    await expect(link.locator('svg')).toHaveCount(1);
    await expect(link).toHaveAttribute('href', PR_URL);
    await expect(link).toHaveAttribute('target', '_blank');
    // F3.4: one PR labels the tab with its number.
    const one = panel.getByRole('tab', { name: 'Pull request #7', exact: true });
    await expect(one).toHaveText('#7');
    await expect(one).toHaveAttribute('aria-selected', 'true');
    // F1.2: the board card shows it too.
    await expect(target.locator('a.pr-badge')).toHaveAttribute('href', PR_URL);

    // F3.1: rows in added order; a PR with no title shows none. F3.4: two PRs, "2 PRs".
    for (const url of [PR_URL_2, PR_URL_3]) {
      const more = await runCli(daemon, ['pr', 'add', url], id);
      expect(more.code, more.stderr).toBe(0);
    }
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText('#7');
    await expect(rows.nth(1)).toContainText('#8');
    await expect(rows.nth(1).locator('.pr-badge')).toHaveAttribute('data-state', 'merged');
    // The row holds the badge, the number and the link, and nothing in place of a title.
    await expect(rows.nth(1)).toHaveText(/^\s*Merged\s*#8\s*$/);
    const second = rows.nth(1).getByRole('link', { name: 'Open pull request #8 on GitHub', exact: true });
    await expect(second).toHaveAttribute('href', PR_URL_2);
    // Added order, not number order: #3, attached last, is the last row.
    await expect(rows.nth(2)).toContainText('#3');
    await expect(rows.nth(2)).toContainText('Docs');
    await expect(panel.getByRole('tab', { name: '3 PRs', exact: true })).toHaveAttribute('aria-selected', 'true');
    // #411: the link and the trash sit beside the title on line 2, under the badge and
    // number, side by side (was: on a line of their own under the summary).
    for (const i of [0, 1, 2]) {
      await expectTwoLines(`row ${i}`, rows.nth(i), { chevron: true, title: i !== 1 });
    }
    await expect(body.getByRole('textbox')).toHaveCount(0);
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
# #403: a PR's description, from <dir>/body-<n> (the JSON gh prints), else gh's error.
if [ "$1 $2 $3 $4" = 'pr view --json body' ]; then
  [ -f '${dir}/body-'"$n" ] && { cat '${dir}/body-'"$n"; exit 0; }
  echo "HTTP 502: could not read the description of $n" >&2
  exit 1
fi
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
    // The board comes back as it was, in columns (#392: a list row shows only a
    // PR mark). Not boardAlone: its Board click would switch the layout.
    await expect(target).toBeVisible();
    await expect(page.locator('#board')).not.toContainClass('list');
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

    // F4.1: the row's trash button detaches it; the other row and its board badge stay.
    await body.getByRole('button', { name: 'Detach pull request #7', exact: true }).click();
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('#8');
    await expect(badges).toHaveCount(1);
    await expect(badges.first()).toHaveAttribute('href', pr(8));
    // The PR on GitHub is untouched: gh was only asked who it is logged in as and to view.
    // The tab reads the one PR left's diff on its own (#388): a read, left out here, so
    // the checks below would not see a diff fetch the trash button or `pr remove` made.
    const ghCalls = () =>
      readFileSync(path.join(ghDir, 'gh.log'), 'utf8')
        .trim()
        .split('\n')
        .filter((l) => !l.startsWith('pr diff'));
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
    // Neither the trash button nor `pr remove` ran gh at all.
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
    // Up through shadow roots too (a diff line sits in one, #412).
    for (let n: Element | null = el; n; n = n.parentElement ?? ((n.getRootNode() as ShadowRoot).host || null))
      chain.push(n);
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
test("an open PR's Merge button asks to confirm, then merges it, shows gh's refusal, and is gone once merged (#446)", async ({ page }) => {
  test.setTimeout(60_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGh(ghDir) } });
  try {
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: 'Card that merges a PR', cwd: folder },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    const added = await runCli(daemon, ['pr', 'add', PR_URL], id);
    expect(added.code, added.stderr).toBe(0);
    await openApp(page, daemon);
    await boardAlone(page);
    const target = card(page, 'Card that merges a PR');
    await target.click();
    await openInPanel(page, 'Pull requests');
    const body = page.locator('#pr');
    const merge = body.locator('.pr-merge');
    await expect(merge).toHaveText('Merge');
    // It sits on the title's row, as a text button.
    const title = await boxOf(body.locator('.pr-title'));
    const button = await boxOf(merge);
    expect(button.y, 'Merge on the title row').toBeLessThan(bottom(title));
    expect(bottom(button), 'Merge on the title row').toBeGreaterThan(title.y);

    // The first click only asks: the button reads "Confirm ?" and gh is not asked to merge.
    writeFileSync(path.join(ghDir, 'refuse'), '');
    await merge.click();
    await expect(merge).toHaveText('Confirm ?');
    await expect(body.locator('.pr-merge-error')).toHaveCount(0);

    // Leaving the button disarms it: a later click asks again rather than merging.
    await body.locator('.pr-branch, .pr-title').first().click();
    await expect(merge).toHaveText('Merge');
    await expect(body.locator('.pr-merge-error')).toHaveCount(0);

    // Confirmed while gh refuses: its message shows and the PR stays open, Merge still there.
    await merge.click();
    await merge.click();
    await expect(body.locator('.pr-merge-error')).toContainText('#7: Pull request is not mergeable');
    await expect(merge).toHaveText('Merge');
    await expect(target.locator('a.pr-badge')).toHaveAttribute('data-state', 'open');

    // Confirmed once gh agrees: the row and the board badge turn merged, and Merge goes.
    rmSync(path.join(ghDir, 'refuse'));
    await merge.click();
    await merge.click();
    await expect(target.locator('a.pr-badge')).toHaveAttribute('data-state', 'merged');
    await expect(merge).toHaveCount(0);
    await expect(body.locator('.pr-merge-error')).toHaveCount(0);
    // The fake gh writes MERGED only when `pr merge -- <url>` ran for the held URL.
    expect(readFileSync(path.join(ghDir, 'state'), 'utf8').trim()).toBe('MERGED');
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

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

// #388: a plain card has no branch to diff, so it shows the changes of the PRs it
// holds, from `gh pr diff`: one PR's under its row, or a list of several to pick
// one from, with Back. Status and diff only, no File tab.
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

test("a plain card shows its attached PRs' changes", async ({ page }) => {
  test.setTimeout(90_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  const problems: string[] = [];
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(String(e)));
  const ghLog = () => readFileSync(path.join(ghDir, 'gh.log'), 'utf8');
  const diffAsks = () => ghLog().split('\n').filter((l) => l.startsWith('pr diff')).length;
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
    const added = await runCli(daemon, ['pr', 'add', pr(7)], id);
    expect(added.code, added.stderr).toBe(0);
    await openApp(page, daemon);
    // Nothing is fetched while the tab is not on screen.
    expect(ghLog()).not.toContain('pr diff');

    await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${id}&panel=pr#token=${daemon.token}`);
    const body = page.locator('#pr');
    const rows = body.getByRole('list', { name: 'Pull requests', exact: true }).locator(':scope > li');
    const files = (n: number) => body.getByRole('list', { name: `Changed files in #${n}`, exact: true });
    const fileRow = (n: number, file: string) =>
      files(n)
        .getByRole('listitem')
        .filter({ has: page.getByText(file, { exact: true }) });
    const diffLine = (row: Locator, type: 'change-addition' | 'change-deletion') =>
      row.locator(`[data-line][data-line-type="${type}"]`);
    const back = body.getByRole('button', { name: 'Back to pull requests', exact: true });
    const item = (n: number) => rows.getByRole('button', { name: new RegExp(`^Open #${n}\\b`) });
    // Files start closed (#416): open them all to read their diffs.
    const expandAll = body.getByRole('button', { name: 'Expand all files', exact: true });

    // One PR: its row, and right under it its files, with no click; their diffs once opened.
    await expect(rows).toHaveCount(1);
    await expandAll.click({ timeout: 20_000 });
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
    // The files sit under the PR's row, which keeps its trash button.
    const after = (el: Element, first: Element | SVGElement) =>
      !!(first.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(await files(7).evaluate(after, await rows.first().elementHandle())).toBe(true);
    await expect(rows.first().getByRole('button', { name: 'Detach pull request #7', exact: true })).toBeVisible();
    // No toggle, no list to pick from, no way back: the one PR is all there is.
    await expect(body.getByRole('button', { name: /changes/i })).toHaveCount(0);
    await expect(back).toHaveCount(0);
    // The repo may not be on this disk: a file row opens nothing.
    // (Its only buttons are the chevrons that hide a diff.)
    await expect(files(7).getByRole('button', { name: /^(?!Diff of )/ })).toHaveCount(0);
    await fileRow(7, 'new.txt').click();
    await expect(page.locator('#panel').getByRole('tab', { name: 'new.txt', exact: true })).toHaveCount(0);
    // A plain card still has no branch of its own to list.
    await expect(body.getByRole('list', { name: 'Changed files', exact: true })).toHaveCount(0);
    expect(ghLog()).toContain(`pr diff --color=never -- ${pr(7)}`);

    // Several PRs: a list of items, and no PR's changes until one is picked.
    for (const n of [8, 9, 10]) {
      const more = await runCli(daemon, ['pr', 'add', pr(n)], id);
      expect(more.code, more.stderr).toBe(0);
    }
    await expect(rows).toHaveCount(4);
    await expect(files(7)).toHaveCount(0);
    for (const n of [7, 8, 9, 10]) await expect(item(n)).toBeVisible();
    await expect(back).toHaveCount(0);

    // An item's link and trash button sit beside its title but outside it, so neither opens its changes.
    await expect(item(7).locator('a, button')).toHaveCount(0);
    await page.context().route('https://github.com/**', (route) => route.fulfill({ body: 'PR page' }));
    const popup = page.waitForEvent('popup');
    await rows.nth(0).getByRole('link', { name: /^Open pull request #\d+ on GitHub$/ }).click();
    await (await popup).close();
    await expect(rows).toHaveCount(4);
    await expect(back).toHaveCount(0);

    // Clicking #8 opens a view of its changes, headed by the PR, with Back focused.
    await item(8).click();
    await expect(back).toBeFocused();
    // Back is an outline icon button: a chevron, no word.
    await expect(back).toHaveAttribute('data-variant', 'outline');
    await expect(back).toHaveText('');
    await expect(back.locator('svg')).toHaveCount(1);
    await expect(rows).toHaveCount(0);
    const head = body.locator('.pr-head');
    await expect(head).toContainText('#8');
    await expect(head).toContainText('PR 8');
    await expect(head.getByRole('link', { name: 'Open pull request #8 on GitHub', exact: true })).toHaveAttribute('href', pr(8));
    // Expand all on #7 opened #7's files only: #8's start closed.
    await expect(fileRow(8, 'docs.md').getByRole('button', { name: 'Diff of docs.md', exact: true })).toHaveAttribute(
      'aria-expanded',
      'false',
      { timeout: 20_000 },
    );
    await expect(files(8).locator('diffs-container')).toHaveCount(0);
    await expandAll.click();
    await expect(diffLine(fileRow(8, 'docs.md'), 'change-addition')).toHaveText('# Docs', { timeout: 20_000 });
    await expect(files(8).getByRole('listitem')).toHaveCount(1);
    await expect(files(7)).toHaveCount(0);
    expect(ghLog()).toContain(`pr diff --color=never -- ${pr(8)}`);

    // Back (Enter on it) returns to the list, with #8's item focused.
    await back.press('Enter');
    await expect(rows).toHaveCount(4);
    await expect(files(8)).toHaveCount(0);
    await expect(item(8)).toBeFocused();

    // No error so far; the next step's 400 is the one gh's failure makes.
    expect(problems).toEqual([]);

    // The keyboard opens an item too; gh's own reason shows in place of a PR's files.
    await item(9).focus();
    await item(9).press('Enter');
    await expect(back).toBeFocused();
    await expect(body.getByRole('alert')).toContainText('could not find pull request diff');
    await expect(files(9)).toHaveCount(0);
    await back.click();

    // A diff over 2 MB: what was read is listed, the cut file says why it has no lines,
    // and the view says later files are not listed.
    await item(10).click();
    await expandAll.click({ timeout: 20_000 });
    await expect(diffLine(fileRow(10, 'docs.md'), 'change-addition')).toHaveText('# Docs', { timeout: 20_000 });
    await expect(fileRow(10, 'huge.txt')).toContainText('Too large to show');
    await expect(body).toContainText('The diff is over 2 MB: later files are not listed');

    // Detaching the PR on view goes back to the list of the others.
    await head.getByRole('button', { name: 'Detach pull request #10', exact: true }).click();
    await expect(rows).toHaveCount(3);
    await expect(back).toHaveCount(0);
    await expect(body).not.toContainText('later files are not listed');
    // A list item's trash button detaches it and stays on the list.
    const asked = diffAsks();
    await rows.nth(2).getByRole('button', { name: 'Detach pull request #9', exact: true }).click();
    await expect(rows).toHaveCount(2);
    await expect(back).toHaveCount(0);
    expect(diffAsks()).toBe(asked);
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

// #403: a PR's description, under Description | Files changed tabs: on a plain card
// in its one-PR view and the view of a PR picked from several, and on a worktree
// card above the tab's content, one section per PR. Files changed is the default
// and the choice is kept per card.
const BODY_7 = `# Why

- adds a thing
- removes another

See [the docs](https://docs.example.com/guide) and ![screen shot](https://images.example.com/shot.png).

<img src="https://images.example.com/raw.png" alt="raw html">`;

function writeBody(dir: string, n: number, body: string): void {
  writeFileSync(path.join(dir, `body-${n}`), JSON.stringify({ body }));
}

test("a plain card's PR shows its description under Description, and its diff under Files changed", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  const ghLog = () => readFileSync(path.join(ghDir, 'gh.log'), 'utf8');
  // Nothing in a description is fetched from another host: no image, no link.
  const remote: string[] = [];
  page.on('request', (r) => {
    if (/example\.com$/.test(new URL(r.url()).hostname)) remote.push(r.url());
  });
  try {
    writeFileSync(path.join(ghDir, 'diff-7'), DIFF_8);
    writeFileSync(path.join(ghDir, 'diff-8'), DIFF_8);
    writeBody(ghDir, 7, BODY_7);
    writeBody(ghDir, 8, '');
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers: { Authorization: `Bearer ${daemon.token}` },
      data: { name: 'Plain card with a described PR', cwd: folder },
    });
    expect(made.status()).toBe(200);
    const { id } = (await made.json()) as { id: string };
    const added = await runCli(daemon, ['pr', 'add', pr(7)], id);
    expect(added.code, added.stderr).toBe(0);
    await openApp(page, daemon);
    await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${id}&panel=pr#token=${daemon.token}`);

    const body = page.locator('#pr');
    const views = body.getByRole('tablist', { name: 'Pull request view', exact: true });
    const tab = (name: string) => views.getByRole('tab', { name, exact: true });
    const description = (n: number) => body.getByRole('region', { name: `Description of #${n}`, exact: true });
    const files = (n: number) => body.getByRole('list', { name: `Changed files in #${n}`, exact: true });
    const rows = body.getByRole('list', { name: 'Pull requests', exact: true }).locator(':scope > li');

    // One PR: its row, then the tabs, Files changed selected, showing the diff as before.
    await expect(tab('Files changed')).toHaveAttribute('aria-selected', 'true');
    await expect(tab('Description')).toHaveAttribute('aria-selected', 'false');
    await expect(files(7).getByRole('listitem')).toHaveCount(1, { timeout: 20_000 });
    const after = (el: Element, first: Element | SVGElement) =>
      !!(first.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(await views.evaluate(after, await rows.first().elementHandle())).toBe(true);
    expect(ghLog()).not.toContain('pr view --json body');

    // Description: the body as markdown, its heading, list and link; the diff is gone.
    await tab('Description').click();
    await expect(tab('Description')).toHaveAttribute('aria-selected', 'true');
    const d7 = description(7);
    await expect(d7.getByRole('heading', { name: 'Why', exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(d7.getByRole('listitem')).toHaveText(['adds a thing', 'removes another']);
    const docs = d7.getByRole('link', { name: 'the docs', exact: true });
    await expect(docs).toHaveAttribute('href', 'https://docs.example.com/guide');
    await expect(docs).toHaveAttribute('target', '_blank');
    await expect(docs).toHaveAttribute('rel', /noopener/);
    // An image is a link named by its alt text, never loaded; raw HTML is dropped.
    await expect(d7.getByRole('link', { name: 'screen shot', exact: true })).toHaveAttribute(
      'href',
      'https://images.example.com/shot.png',
    );
    await expect(d7.locator('img')).toHaveCount(0);
    await expect(d7).not.toContainText('raw html');
    await expect(files(7)).toHaveCount(0);
    expect(ghLog()).toContain(`pr view --json body -- ${pr(7)}`);

    // Back to Files changed: the diff as before.
    await tab('Files changed').click();
    await expect(files(7).getByRole('listitem')).toHaveCount(1);
    await expect(description(7)).toHaveCount(0);

    // Several PRs: the list has no tabs; a picked PR has them under its head, and the
    // card's last choice holds.
    await tab('Description').click();
    await expect(d7.getByRole('heading', { name: 'Why' })).toBeVisible();
    for (const n of [8, 9]) {
      const more = await runCli(daemon, ['pr', 'add', pr(n)], id);
      expect(more.code, more.stderr).toBe(0);
    }
    await expect(rows).toHaveCount(3);
    await expect(views).toHaveCount(0);
    await rows.nth(1).getByRole('button', { name: /^Open #8\b/ }).click();
    await expect(tab('Description')).toHaveAttribute('aria-selected', 'true');
    expect(await views.evaluate(after, await body.locator('.pr-head').elementHandle())).toBe(true);
    // An empty body says so.
    await expect(description(8)).toContainText('No description provided.', { timeout: 20_000 });
    await expect(files(8)).toHaveCount(0);
    await tab('Files changed').click();
    await expect(files(8).getByRole('listitem')).toHaveCount(1, { timeout: 20_000 });
    await tab('Description').click();

    // gh's own reason shows in place of the body.
    await body.getByRole('button', { name: 'Back to pull requests', exact: true }).click();
    await rows.nth(2).getByRole('button', { name: /^Open #9\b/ }).click();
    await expect(description(9).getByRole('alert')).toContainText('HTTP 502: could not read the description of 9', {
      timeout: 20_000,
    });
    expect(remote).toEqual([]);
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

// The Split / Stacked control is over a PR's files too, and is the same setting.
test("a plain card's PR preview draws Split and Stacked", async ({ page }) => {
  test.setTimeout(60_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-split-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = 'https://github.com/example/repo/pull/7';
  const headers = { Authorization: `Bearer ${daemon.token}` };
  try {
    writeFileSync(path.join(ghDir, 'diff-7'), DIFF_7);
    await setOnboarded(page, daemon, true);
    // A panel wide enough for Split (its diff area over 640px at 1280px).
    const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
    await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, panelWidth: 0.8 } });
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { name: 'Plain card split', cwd: folder },
    });
    const { id } = (await made.json()) as { id: string };
    const added = await runCli(daemon, ['pr', 'add', pr], id);
    expect(added.code, added.stderr).toBe(0);
    await openApp(page, daemon);
    await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${id}&panel=pr#token=${daemon.token}`);
    const body = page.locator('#pr');
    const fileRow = (file: string) =>
      body
        .getByRole('list', { name: 'Changed files in #7', exact: true })
        .getByRole('listitem')
        .filter({ has: page.getByText(file, { exact: true }) });
    const layout = body.getByRole('radiogroup', { name: 'Diff layout', exact: true });
    const styleOf = fileRow('src/app.ts').locator('[data-diff-type]');
    // Files start closed (#416): open the one whose diff this reads.
    await fileRow('src/app.ts')
      .getByRole('button', { name: 'Diff of src/app.ts', exact: true })
      .click({ timeout: 20_000 });
    await expect(styleOf).toHaveAttribute('data-diff-type', 'single', { timeout: 20_000 });
    // Each choice shows its icon beside its name: two columns, two rows.
    for (const name of ['Split', 'Stacked']) {
      const icon = layout.getByRole('radio', { name, exact: true }).locator('svg');
      await expect(icon).toHaveCount(1);
      // Drawn at its size, not squeezed by the label beside it.
      expect((await icon.boundingBox())?.width).toBeGreaterThanOrEqual(12);
    }
    await layout.getByRole('radio', { name: 'Split', exact: true }).click();
    await expect(styleOf).toHaveAttribute('data-diff-type', 'split');
    await layout.getByRole('radio', { name: 'Stacked', exact: true }).click();
    await expect(styleOf).toHaveAttribute('data-diff-type', 'single');
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

// Viewed on a PR's preview is kept per card, PR and file: a reload keeps it, another PR
// of the card has its own, and a new diff of the file (gh's answer changed) clears it.
test("a plain card's PR preview remembers Viewed per PR and clears it when the file's diff changes", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-viewed-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  const headers = { Authorization: `Bearer ${daemon.token}` };
  try {
    writeFileSync(path.join(ghDir, 'diff-7'), DIFF_7);
    writeFileSync(path.join(ghDir, 'diff-8'), DIFF_7);
    await setOnboarded(page, daemon, true);
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { name: 'Plain card viewed', cwd: folder },
    });
    const { id } = (await made.json()) as { id: string };
    const added = await runCli(daemon, ['pr', 'add', pr(7)], id);
    expect(added.code, added.stderr).toBe(0);
    await openApp(page, daemon);
    await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${id}&panel=pr#token=${daemon.token}`);
    const body = page.locator('#pr');
    const fileRow = (n: number, file: string) =>
      body
        .getByRole('list', { name: `Changed files in #${n}`, exact: true })
        .getByRole('listitem')
        .filter({ has: page.getByText(file, { exact: true }) });
    const viewed = (n: number, file: string) =>
      fileRow(n, file).getByRole('checkbox', { name: 'Viewed', exact: true });
    const chevron = (n: number, file: string) =>
      fileRow(n, file).getByRole('button', { name: `Diff of ${file}`, exact: true });
    const count = body.getByText(/^\d+ \/ \d+ viewed$/);
    await expect(count).toHaveText('0 / 5 viewed', { timeout: 20_000 });

    // A PR's files start closed (#416); the chevron shows a PR file's diff and hides it.
    const drawn = (file: string) => fileRow(7, file).locator('diffs-container');
    await expect(chevron(7, 'src/app.ts')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('src/app.ts')).toHaveCount(0);
    await chevron(7, 'src/app.ts').click();
    await expect(chevron(7, 'src/app.ts')).toHaveAttribute('aria-expanded', 'true');
    await expect(fileRow(7, 'src/app.ts').locator('[data-line]').first()).toBeVisible({ timeout: 20_000 });
    await expect(drawn('src/app.ts')).toHaveCount(1);
    await chevron(7, 'src/app.ts').click();
    await expect(chevron(7, 'src/app.ts')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('src/app.ts')).toHaveCount(0);
    await chevron(7, 'src/app.ts').click();
    await expect(chevron(7, 'src/app.ts')).toHaveAttribute('aria-expanded', 'true');
    await expect(drawn('src/app.ts')).toHaveCount(1);

    await viewed(7, 'src/app.ts').check();
    await viewed(7, 'new.txt').check();
    await expect(count).toHaveText('2 / 5 viewed');
    await expect(chevron(7, 'src/app.ts')).toHaveAttribute('aria-expanded', 'false');
    await expect(drawn('src/app.ts')).toHaveCount(0);
    await expect(drawn('new.txt')).toHaveCount(0);

    // A reload keeps them ticked and collapsed.
    await page.reload();
    await expect(viewed(7, 'src/app.ts')).toBeChecked({ timeout: 20_000 });
    await expect(viewed(7, 'new.txt')).toBeChecked();
    await expect(count).toHaveText('2 / 5 viewed');
    await expect(chevron(7, 'src/app.ts')).toHaveAttribute('aria-expanded', 'false');
    // Once an opened unticked file's diff is drawn, the ticked one has had its chance to draw too.
    await chevron(7, 'old.txt').click();
    await expect(fileRow(7, 'old.txt').locator('[data-line]').first()).toBeVisible({ timeout: 20_000 });
    await expect(fileRow(7, 'src/app.ts').locator('diffs-container')).toHaveCount(0);

    // Another PR of the card, with the same files, has its own ticks.
    const more = await runCli(daemon, ['pr', 'add', pr(8)], id);
    expect(more.code, more.stderr).toBe(0);
    await body.getByRole('button', { name: /^Open #8\b/ }).click();
    await expect(chevron(8, 'src/app.ts')).toHaveAttribute('aria-expanded', 'false', { timeout: 20_000 });
    await chevron(8, 'src/app.ts').click();
    await expect(fileRow(8, 'src/app.ts').locator('[data-line]').first()).toBeVisible({ timeout: 20_000 });
    await expect(viewed(8, 'src/app.ts')).not.toBeChecked();
    await expect(count).toHaveText('0 / 5 viewed');

    // gh now answers #7 with another change to src/app.ts: its tick clears, new.txt's stays.
    writeFileSync(path.join(ghDir, 'diff-7'), DIFF_7.replace('+export { hello };', '+export { hello as hi };'));
    await body.getByRole('button', { name: 'Back to pull requests', exact: true }).click();
    await body.getByRole('button', { name: /^Open #7\b/ }).click();
    await expect(viewed(7, 'new.txt')).toBeChecked({ timeout: 20_000 });
    await expect(viewed(7, 'src/app.ts')).not.toBeChecked();
    // Its stale tick is cleared and it stays closed (#416); opened, it shows the new diff.
    await expect(chevron(7, 'src/app.ts')).toHaveAttribute('aria-expanded', 'false');
    await chevron(7, 'src/app.ts').click();
    await expect(fileRow(7, 'src/app.ts').locator('[data-line-type="change-addition"]')).toContainText([
      'export { hello as hi };',
    ]);
    await expect(count).toHaveText('1 / 5 viewed');

    // Closing the card drops its ticks from this browser.
    const stored = () => page.evaluate(() => localStorage.getItem('tabsh.viewed') ?? '');
    expect(await stored()).toContain(id);
    const gone = await page.request.delete(`${daemon.baseUrl}/api/sessions/${id}`, { headers });
    expect(gone.ok()).toBe(true);
    await expect.poll(stored).not.toContain(id);
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
  }
});

test("a worktree card's Description shows each PR's body under its header; Files changed is the tab as before", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const repo = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-desc-repo-')));
  const git = (args: string[]) => execFileSync('git', args, { cwd: repo });
  git(['init', '-q', '-b', 'main']);
  git(['-c', 'user.email=t@t.t', '-c', 'user.name=T', 'commit', '-q', '--allow-empty', '-m', 'init']);
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const newCard = async (name: string) => {
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, {
      headers,
      data: { name, cwd: repo, worktree: true },
    });
    expect(made.status()).toBe(200);
    return ((await made.json()) as { id: string }).id;
  };
  try {
    writeBody(ghDir, 7, BODY_7);
    writeBody(ghDir, 8, 'Second **change**.');
    await setOnboarded(page, daemon, true);
    const id = await newCard('Worktree with PRs');
    const none = await newCard('Worktree with none');
    writeFileSync(path.join(daemon.dir, 'worktrees', id, 'work.txt'), 'work\n');
    for (const n of [7, 8]) {
      const added = await runCli(daemon, ['pr', 'add', pr(n)], id);
      expect(added.code, added.stderr).toBe(0);
    }
    await openApp(page, daemon);
    await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${id}&panel=pr#token=${daemon.token}`);

    const body = page.locator('#pr');
    const views = body.getByRole('tablist', { name: 'Pull request view', exact: true });
    const tab = (name: string) => views.getByRole('tab', { name, exact: true });
    const description = (n: number) => body.getByRole('region', { name: `Description of #${n}`, exact: true });
    const changed = body.getByRole('list', { name: 'Changed files', exact: true });
    const rows = body.getByRole('list', { name: 'Pull requests', exact: true });

    // Files changed, the default: the tab as before, its PR rows, branch and local changes.
    await expect(tab('Files changed')).toHaveAttribute('aria-selected', 'true');
    await expect(rows.getByRole('listitem')).toHaveCount(2);
    await expect(body.locator('.pr-branch')).toHaveText(`tabsh/${id}`);
    await expect(changed.getByRole('listitem')).toContainText('work.txt');
    const below = (el: Element, first: Element | SVGElement) =>
      !!(first.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(await rows.evaluate(below, await views.elementHandle())).toBe(true);

    // Description: one section per PR in added order, each under its state, number and title.
    await tab('Description').click();
    await expect(changed).toHaveCount(0);
    await expect(description(7).getByRole('heading', { name: 'Why' })).toBeVisible({ timeout: 20_000 });
    await expect(description(8)).toContainText('Second change.', { timeout: 20_000 });
    await expect(description(8).locator('strong')).toHaveText('change');
    await expect(description(7).locator('.pr-number')).toHaveText('#7');
    await expect(description(7)).toContainText('PR 7');
    await expect(description(7).locator('.pr-badge')).toHaveAttribute('data-state', 'open');
    await expect(description(8).locator('.pr-number')).toHaveText('#8');
    expect(await description(8).evaluate(below, await description(7).elementHandle())).toBe(true);

    // The choice is the card's: another card opens on Files changed, and on coming
    // back (no reload) this one is still on Description.
    const go = (to: string) =>
      page.evaluate((tab) => navigation.navigate(`?view=terms&tab=${tab}&panel=pr`).finished, to);
    await go(none);
    await expect(tab('Files changed')).toHaveAttribute('aria-selected', 'true');
    await tab('Description').click();
    // A worktree card with no PR: Description says so.
    await expect(body).toContainText('No pull request yet');
    await tab('Files changed').click();
    await go(id);
    await expect(tab('Description')).toHaveAttribute('aria-selected', 'true');
    await expect(description(8)).toContainText('Second change.');

    // Back to Files changed: the local list as before.
    await tab('Files changed').click();
    await expect(changed.getByRole('listitem')).toContainText('work.txt');
    await expect(description(7)).toHaveCount(0);
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(repo, { recursive: true, force: true });
  }
});

// #411: a PR row is two lines. Line 1 is the state badge and `#<number>`; line 2 is
// the title, then the GitHub link and the Detach button on its right, then (on a row
// that opens the PR's changes) the chevron. The link and Detach sit outside the row's
// button, so each does only its own thing.
type Box = { x: number; y: number; width: number; height: number };
const mid = (b: Box) => b.y + b.height / 2;
const right = (b: Box) => b.x + b.width;
const bottom = (b: Box) => b.y + b.height;

async function boxOf(l: Locator): Promise<Box> {
  const b = await l.boundingBox({ timeout: 5_000 });
  if (!b) throw new Error(`${l} is not laid out`);
  return b;
}

// The box of the first line of `title`'s text.
async function firstLine(title: Locator): Promise<Box> {
  return title.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getClientRects()[0];
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  });
}

// Checks a PR row is laid out in the two
// lines above; `chevron` whether it ends in one.
async function expectTwoLines(
  where: string,
  row: Locator,
  opts: { chevron: boolean; title: boolean },
): Promise<void> {
  const badge = await boxOf(row.locator('.pr-badge'));
  const number = await boxOf(row.locator('.pr-number'));
  const link = await boxOf(row.locator('a.pr-link'));
  const trash = await boxOf(row.locator('.pr-detach'));
  // Line 1: the badge, then the number beside it.
  expect(Math.abs(mid(number) - mid(badge)), `${where}: number beside badge`).toBeLessThan(3);
  expect(number.x, `${where}: number after badge`).toBeGreaterThan(right(badge));
  // Line 2: the link and the trash side by side, under line 1, at the right.
  expect(link.y, `${where}: GitHub under line 1`).toBeGreaterThanOrEqual(bottom(badge) - 1);
  expect(Math.abs(mid(trash) - mid(link)), `${where}: Detach beside GitHub`).toBeLessThan(2);
  expect(trash.x, `${where}: Detach after GitHub`).toBeGreaterThan(right(link));
  const rowBox = await boxOf(row);
  expect(link.x, `${where}: the buttons sit on the right`).toBeGreaterThan(rowBox.x + rowBox.width / 2);
  if (opts.title) {
    const title = row.locator('.pr-title');
    const box = await boxOf(title);
    const first = await firstLine(title);
    expect(box.y, `${where}: title under line 1`).toBeGreaterThanOrEqual(bottom(badge) - 1);
    expect(Math.abs(first.x - badge.x), `${where}: title starts under the badge`).toBeLessThan(3);
    expect(link.x, `${where}: GitHub right of the title`).toBeGreaterThanOrEqual(right(box) - 1);
    // The buttons share the title's first line.
    expect(link.y, `${where}: GitHub on the title's first line`).toBeLessThan(bottom(first));
    expect(bottom(link), `${where}: GitHub on the title's first line`).toBeGreaterThan(first.y);
  }
  const chevron = row.locator('.pr-chevron');
  // The row draws no icon but GitHub's, the trash's and, when it has one, the chevron. An open
  // PR's Merge (#446) is a text button on the title's line, before the link.
  await expect(row.locator('svg'), `${where}: icons`).toHaveCount(opts.chevron ? 3 : 2);
  for (const merge of await row.locator('.pr-merge').all()) {
    const m = await boxOf(merge);
    expect(m.x + m.width, `${where}: Merge before GitHub`).toBeLessThanOrEqual(link.x);
    expect(Math.abs(mid(m) - mid(link)), `${where}: Merge on the buttons' line`).toBeLessThan(2);
  }
  if (opts.chevron) {
    const c = await boxOf(chevron);
    expect(c.x, `${where}: chevron after Detach`).toBeGreaterThanOrEqual(right(trash));
    expect(Math.abs(mid(c) - mid(trash)), `${where}: chevron on line 2`).toBeLessThan(3);
    // Only the row button's own padding past the chevron.
    expect(right(rowBox) - right(c), `${where}: chevron ends the row`).toBeLessThan(10);
  } else {
    await expect(chevron, `${where}: no chevron`).toHaveCount(0);
    expect(right(rowBox) - right(trash), `${where}: Detach ends the row`).toBeLessThan(2);
  }
}

// Checks the head above a picked PR's changes is one line: Back, the badge, the number
// and the title's first line, then GitHub and Detach at its end.
async function expectOneLine(where: string, head: Locator, back: Locator): Promise<void> {
  const b = await boxOf(back);
  const badge = await boxOf(head.locator('.pr-badge'));
  const number = await boxOf(head.locator('.pr-number'));
  const title = head.locator('.pr-title');
  const box = await boxOf(title);
  const first = await firstLine(title);
  const link = await boxOf(head.locator('a.pr-link'));
  const trash = await boxOf(head.locator('.pr-detach'));
  const line = mid(b);
  for (const [name, m] of [
    ['badge', mid(badge)],
    ['number', mid(number)],
    ["title's first line", mid(first)],
    ['GitHub', mid(link)],
    ['Detach', mid(trash)],
  ] as const) {
    expect(Math.abs(m - line), `${where}: ${name} on Back's line`).toBeLessThan(3);
  }
  expect(badge.x, `${where}: badge after Back`).toBeGreaterThan(right(b));
  expect(number.x, `${where}: number after badge`).toBeGreaterThan(right(badge));
  expect(box.x, `${where}: title after number`).toBeGreaterThan(right(number));
  expect(link.x, `${where}: GitHub after the title`).toBeGreaterThanOrEqual(right(box) - 1);
  expect(trash.x, `${where}: Detach after GitHub`).toBeGreaterThan(right(link));
  const headBox = await boxOf(head);
  expect(right(headBox) - right(trash), `${where}: the buttons end the line`).toBeLessThan(2);
}

test('a PR row: state and number on line 1, the title with GitHub and Detach beside it on line 2', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const repo = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-rows-repo-')));
  const git = (args: string[]) => execFileSync('git', args, { cwd: repo });
  git(['init', '-q', '-b', 'main']);
  git(['-c', 'user.email=t@t.t', '-c', 'user.name=T', 'commit', '-q', '--allow-empty', '-m', 'init']);
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const pr = (n: number) => `https://github.com/example/repo/pull/${n}`;
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const newCard = async (data: Record<string, unknown>) => {
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, { headers, data });
    expect(made.status()).toBe(200);
    return ((await made.json()) as { id: string }).id;
  };
  const attach = async (id: string, ns: number[]) => {
    for (const n of ns) {
      const added = await runCli(daemon, ['pr', 'add', pr(n)], id);
      expect(added.code, added.stderr).toBe(0);
    }
  };
  try {
    writeFileSync(path.join(ghDir, 'title-8'), '');
    writeFileSync(path.join(ghDir, 'title-9'), `A long title that wraps ${'onto more lines '.repeat(20)}`);
    writeFileSync(path.join(ghDir, 'state-10'), 'MERGED');
    await setOnboarded(page, daemon, true);
    const several = await newCard({ name: 'Plain card with several PRs', cwd: folder });
    const one = await newCard({ name: 'Plain card with one PR', cwd: folder });
    const tree = await newCard({ name: 'Worktree card with PRs', cwd: repo, worktree: true });
    await attach(several, [7, 8, 9, 10, 11]);
    await attach(one, [7]);
    await attach(tree, [7, 9]);
    await openApp(page, daemon);
    const go = (id: string) => page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${id}&panel=pr#token=${daemon.token}`);

    await go(several);
    const body = page.locator('#pr');
    const rows = body.getByRole('list', { name: 'Pull requests', exact: true }).locator(':scope > li');
    const back = body.getByRole('button', { name: 'Back to pull requests', exact: true });
    const named = (n: number) => page.getByRole('button', { name: new RegExp(`^(Open|Merged) #${n}\\b`) });
    const item = (n: number) => rows.locator(named(n));
    const row = (n: number) => rows.filter({ has: named(n) });
    await expect(rows).toHaveCount(5);

    // C1, C4, C5: every row, including #8 (no title) and #9 (a title longer than the panel).
    for (const n of [7, 8, 9, 10, 11]) {
      await expectTwoLines(`several, #${n}`, row(n), { chevron: true, title: n !== 8 });
    }
    // C4: #8's line 2 holds only the two buttons (and the chevron): no text but line 1's.
    await expect(row(8).locator('.pr-title')).toHaveCount(0);
    await expect(row(8)).toHaveText(/^\s*Open\s*#8\s*(Merge)?\s*$/);
    // C2: every row's link and trash are outside its button.
    for (const n of [7, 8, 9, 10, 11]) await expect(item(n).locator('a, button')).toHaveCount(0);
    // C5: #9's title wraps, and stays left of the buttons.
    const long = await boxOf(row(9).locator('.pr-title'));
    expect(long.height).toBeGreaterThan(2 * (await firstLine(row(9).locator('.pr-title'))).height);

    // C2: the badge, the number and the title each open that PR's changes.
    for (const part of ['.pr-badge', '.pr-number', '.pr-title']) {
      await row(7).locator(part).click();
      await expect(back, `${part} opens the changes`).toBeVisible();
      const head = body.locator('.pr-head');
      await expect(head).toContainText('#7');
      // C6: the head is one line, Back first, the buttons at its end.
      await expectOneLine(`head from ${part}`, head, back);
      await back.click();
      await expect(rows).toHaveCount(5);
    }
    // C6: a long title in the head wraps, and the buttons stay at the end of its first line.
    await item(9).click();
    await expectOneLine('head of #9', body.locator('.pr-head'), back);
    const wrapped = body.locator('.pr-head .pr-title');
    expect((await boxOf(wrapped)).height).toBeGreaterThan(2 * (await firstLine(wrapped)).height);
    await back.click();
    await expect(rows).toHaveCount(5);
    // C2: GitHub opens a new tab and nothing else.
    await page.context().route('https://github.com/**', (route) => route.fulfill({ body: 'PR page' }));
    const popup = page.waitForEvent('popup');
    await row(9).getByRole('link', { name: 'Open pull request #9 on GitHub', exact: true }).click();
    expect((await popup).url()).toBe(pr(9));
    await expect(rows).toHaveCount(5);
    await expect(back).toHaveCount(0);
    // C2: Detach detaches the PR and nothing else.
    await row(11).getByRole('button', { name: 'Detach pull request #11', exact: true }).click();
    await expect(rows).toHaveCount(4);
    await expect(back).toHaveCount(0);
    await expect(row(11)).toHaveCount(0);
    for (const n of [7, 8, 9, 10]) await expect(row(n)).toHaveCount(1);

    // C3: a plain card with one PR, and a worktree card's PRs: the same two lines, no chevron.
    await go(one);
    await expect(rows).toHaveCount(1);
    await expectTwoLines('one PR', rows.first(), { chevron: false, title: true });
    await go(tree);
    await expect(rows).toHaveCount(2);
    for (const i of [0, 1]) {
      await expectTwoLines(`worktree, row ${i}`, rows.nth(i), { chevron: false, title: true });
    }
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
    rmSync(repo, { recursive: true, force: true });
  }
});

// #412: in Files changed, each file's header row (chevron, status letter, path,
// Viewed) has a muted background with rounded corners, its text reads at 4.5:1 on it
// in dark and light themes, and hovering or focusing the path still shows.
test("a changed file's header row has a muted background its text reads on", async ({ page }) => {
  test.setTimeout(180_000);
  const ghDir = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-gh-prs-')));
  const folder = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-plain-')));
  const repo = realpathSync(mkdtempSync(path.join(tmpdir(), 'tabsh-head-repo-')));
  const git = (args: string[]) => execFileSync('git', args, { cwd: repo });
  git(['init', '-q', '-b', 'main']);
  git(['-c', 'user.email=t@t.t', '-c', 'user.name=T', 'commit', '-q', '--allow-empty', '-m', 'init']);
  const daemon = await startDaemon({ env: { TABSH_GH: fakeGhOfMany(ghDir) } });
  const headers = { Authorization: `Bearer ${daemon.token}` };
  const newCard = async (data: Record<string, unknown>) => {
    const made = await page.request.post(`${daemon.baseUrl}/api/sessions`, { headers, data });
    expect(made.status()).toBe(200);
    return ((await made.json()) as { id: string }).id;
  };
  // Whether two colours differ enough to see: one channel by 6 or more of 255.
  const differs = (a: Rgb, b: Rgb) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))) >= 6;
  try {
    writeFileSync(path.join(ghDir, 'diff-7'), DIFF_7);
    await setOnboarded(page, daemon, true);
    // A plain card's PR (every status letter: R, A, D, M), and a worktree card's own
    // change, whose path is a button that opens the file.
    const plain = await newCard({ name: 'Plain card with a PR', cwd: folder });
    const added = await runCli(daemon, ['pr', 'add', 'https://github.com/example/repo/pull/7'], plain);
    expect(added.code, added.stderr).toBe(0);
    const tree = await newCard({ name: 'Worktree with a change', cwd: repo, worktree: true });
    writeFileSync(path.join(daemon.dir, 'worktrees', tree, 'work.txt'), 'work\n');

    const themes = [
      { theme: 'tabsh', scheme: 'dark', dark: true },
      { theme: 'default-dark', scheme: 'light', dark: true },
      { theme: 'tabsh', scheme: 'light', dark: false },
      { theme: 'github-light', scheme: 'dark', dark: false },
    ] as const;
    for (const t of themes) {
      const now = await (await page.request.get(`${daemon.baseUrl}/api/settings`, { headers })).json();
      const saved = await page.request.put(`${daemon.baseUrl}/api/settings`, { headers, data: { ...now, theme: t.theme } });
      expect(saved.ok()).toBe(true);
      await page.emulateMedia({ colorScheme: t.scheme });
      const html = page.locator('html');
      const body = page.locator('#pr');
      const where = `${t.theme} (${t.scheme})`;
      await openApp(page, daemon);

      // The plain card's PR: every file's header.
      await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${plain}&panel=pr#token=${daemon.token}`);
      if (t.dark) await expect(html).toContainClass('dark');
      else await expect(html).not.toContainClass('dark');
      const files = body.getByRole('list', { name: 'Changed files in #7', exact: true }).locator(':scope > li');
      await expect(files).toHaveCount(5, { timeout: 20_000 });
      // Files start closed (#416): open them all, so each diff is drawn under its header.
      await body.getByRole('button', { name: 'Expand all files', exact: true }).click();
      const panelBg = (await badgeColours(body)).background;
      let withLines = 0;
      for (let i = 0; i < 5; i++) {
        const file = files.nth(i);
        const head = file.locator('.change-head');
        const status = await file.getAttribute('data-status');
        // C1: the theme's muted background, unlike the panel's, with rounded corners;
        // the diff under it is outside the header and not drawn on that background.
        const { background } = await badgeColours(head);
        expect(differs(background, panelBg), `${where} ${status}: header ${background} on panel ${panelBg}`).toBe(true);
        const muted = await head.evaluate((el) => {
          const probe = document.createElement('div');
          probe.className = 'bg-muted';
          el.parentElement?.append(probe);
          const want = getComputedStyle(probe).backgroundColor;
          probe.remove();
          return { want, got: getComputedStyle(el).backgroundColor };
        });
        expect(muted.got, `${where} ${status}: header is bg-muted`).toBe(muted.want);
        const radii = await head.evaluate((el) => {
          const s = getComputedStyle(el);
          return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomLeftRadius, s.borderBottomRightRadius];
        });
        for (const r of radii) expect(parseFloat(r), `${where} ${status}: rounded corners`).toBeGreaterThan(0);
        // The files with lines (not the binary image or the pure rename): their diff and
        // its first line are drawn on their own colours, not the header's.
        const shown = await head.locator('.change-path').textContent();
        if (shown && ['new.txt', 'old.txt', 'src/app.ts'].includes(shown)) {
          withLines++;
          const diff = file.locator('diffs-container');
          await expect(file.locator('[data-line]').first()).toBeVisible({ timeout: 20_000 });
          for (const part of [diff, file.locator('[data-line]').first()]) {
            const under = (await badgeColours(part)).background;
            expect(differs(under, background), `${where} ${shown}: diff ${under} on header ${background}`).toBe(true);
          }
        }
        // C2: the status letter, the path and Viewed read at 4.5:1 on it.
        for (const [name, part] of [
          ['status', head.locator('[data-status]')],
          ['path', head.locator('.change-path')],
          ['Viewed', head.locator('.change-viewed')],
        ] as const) {
          const c = await badgeColours(part);
          const ratio = contrastRatio(c.text, c.background);
          expect(ratio, `${where} ${status} ${name}: ${c.text} on ${c.background}`).toBeGreaterThanOrEqual(4.5);
        }
      }
      expect(withLines, `${where}: files with diff lines checked`).toBe(3);

      // The worktree card's change: its path is a button.
      await page.goto(`${daemon.baseUrl}/app/?view=terms&tab=${tree}&panel=pr#token=${daemon.token}`);
      const change = body.getByRole('list', { name: 'Changed files', exact: true }).locator(':scope > li');
      await expect(change).toHaveCount(1, { timeout: 20_000 });
      const head = change.locator('.change-head');
      const open = head.getByRole('button', { name: /^(?!Diff of ).*work\.txt/ });
      await page.mouse.move(0, 0);
      const rest = (await badgeColours(open)).background;
      expect(differs(rest, panelBg), `${where} worktree header`).toBe(true);
      for (const part of [head.locator('[data-status]'), head.locator('.change-path'), head.locator('.change-viewed')]) {
        const c = await badgeColours(part);
        expect(contrastRatio(c.text, c.background), `${where} worktree: ${c.text} on ${c.background}`).toBeGreaterThanOrEqual(4.5);
      }
      // C3: hovering the path shows on top of the header's background, and its text still reads.
      await open.hover({ timeout: 10_000 });
      const hovered = await badgeColours(open);
      expect(differs(hovered.background, rest), `${where}: hover ${hovered.background} on ${rest}`).toBe(true);
      const path_ = await badgeColours(head.locator('.change-path'));
      expect(contrastRatio(path_.text, path_.background), `${where}: hovered path`).toBeGreaterThanOrEqual(4.5);
      await page.mouse.move(0, 0);
      // C3: so does focusing it from the keyboard: a ring it has not at rest.
      const ring = () => open.evaluate((el) => `${getComputedStyle(el).boxShadow} | ${getComputedStyle(el).outline}`);
      const unfocused = await ring();
      await head.getByRole('button', { name: /^Diff of / }).focus();
      await page.keyboard.press('Tab');
      await expect(open).toBeFocused();
      expect(await ring(), `${where}: focus ring`).not.toBe(unfocused);
    }
  } finally {
    await daemon.cleanup();
    rmSync(ghDir, { recursive: true, force: true });
    rmSync(folder, { recursive: true, force: true });
    rmSync(repo, { recursive: true, force: true });
  }
});
