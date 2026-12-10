import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TABSH_COLORS, THEMES } from '../settings/catalog.ts';
import { contrastRatio, hexRgb, mixSrgb, type Rgb } from '../ui/contrast.ts';
import type { CardPr } from './model.ts';
import { canCreatePr, createdPr, PR_BADGE, type PrState, prBadge, worktreeBody, worktreeToggle } from './worktree.ts';

test('a repo answer enables the toggle and names the branch it will create', () => {
  assert.deepEqual(worktreeToggle({ root: '/repo', default_branch: 'main' }), {
    enabled: true,
    branchLabel: 'tabsh/<new card>',
  });
});

test('no repo, or no answer yet, disables the toggle', () => {
  assert.deepEqual(worktreeToggle({ repo: false }), { enabled: false, branchLabel: null });
  assert.deepEqual(worktreeToggle(null), { enabled: false, branchLabel: null });
});

test('an off toggle adds nothing to the create payload', () => {
  assert.deepEqual(worktreeBody(false), {});
  assert.deepEqual(worktreeBody(true), { worktree: true });
});

test('PR badge maps open, merged and closed; unknown is no badge', () => {
  // A wrong mapping would show the wrong state on the card after Create PR.
  assert.deepEqual(prBadge('open'), { state: 'open', label: 'Open' });
  assert.deepEqual(prBadge('merged'), { state: 'merged', label: 'Merged' });
  assert.deepEqual(prBadge('closed'), { state: 'closed', label: 'Closed' });
  assert.equal(prBadge('OPEN'), null);
  assert.equal(prBadge(null), null);
  assert.equal(prBadge(undefined), null);
});

const pr = (url: string, state: string, head = 'fix/it'): CardPr =>
  ({ url, number: Number(url.split('/').pop()), title: '', head, state }) as CardPr;

test('F6.2: Create PR is offered until the card holds an open or merged PR from its branch', () => {
  const branch = 'tabsh/abc';
  const offer = (prs: CardPr[], b: string | null = branch) => canCreatePr({ branch: b, prs });
  assert.equal(offer([]), true);
  assert.equal(offer([pr('https://github.com/o/r/pull/1', 'open', branch)]), false);
  assert.equal(offer([pr('https://github.com/o/r/pull/1', 'merged', branch)]), false);
  // A closed one from the branch, or only other PRs, does not hide it.
  assert.equal(offer([pr('https://github.com/o/r/pull/1', 'closed', branch)]), true);
  assert.equal(offer([pr('https://github.com/o/r/pull/1', 'open', 'fix/it')]), true);
  // A plain card has no branch to push.
  assert.equal(offer([], null), false);
});

test('Create PR opens the PR it made: the open branch PR, not a later closed one', () => {
  const branch = 'tabsh/abc';
  const made = (prs: CardPr[]) => createdPr({ branch, prs })?.url;
  // Held first: a closed #2 attached later must not be what the popup opens.
  assert.equal(
    made([
      pr('https://github.com/o/r/pull/9', 'open', 'fix/it'),
      pr('https://github.com/o/r/pull/1', 'open', branch),
      pr('https://github.com/o/r/pull/2', 'closed', branch),
    ]),
    'https://github.com/o/r/pull/1',
  );
  // gh linked a merged or closed one: the branch's last.
  assert.equal(
    made([
      pr('https://github.com/o/r/pull/1', 'closed', branch),
      pr('https://github.com/o/r/pull/3', 'merged', branch),
    ]),
    'https://github.com/o/r/pull/3',
  );
  assert.equal(made([pr('https://github.com/o/r/pull/9', 'open', 'fix/it')]), undefined);
});

// #381: the colours PR_BADGE gives a state's text and tint, in a dark theme
// (its `dark:` classes, else the plain ones) or a light one (the plain ones).
// This reads the class text, so it covers every theme but not whether Tailwind
// built the rules or the surfaces below still match tokens.css: the e2e in
// e2e/card-prs.spec.ts measures the rendered colours and guards those.
function badgeColours(state: PrState, dark: boolean): { text: Rgb; tint: Rgb; share: number } {
  const pick = (re: RegExp): RegExpMatchArray => {
    const all = PR_BADGE.split(' ').map((c) => c.match(re));
    const plain = all.find((m) => m && !m[1]);
    const themed = all.find((m) => m?.[1]);
    const m = dark ? (themed ?? plain) : plain;
    assert.ok(m, `no ${re} in PR_BADGE`);
    return m;
  };
  const text = pick(new RegExp(`^(dark:)?data-\\[state=${state}\\]:text-\\[(#[0-9a-f]{6})\\]$`));
  const bg = pick(
    new RegExp(
      `^(dark:)?data-\\[state=${state}\\]:bg-\\[color-mix\\(in_srgb,(#[0-9a-f]{6})_(\\d+)%,transparent\\)\\]$`,
    ),
  );
  return { text: hexRgb(text[2]), tint: hexRgb(bg[2]), share: Number(bg[3]) / 100 };
}

// Every background a badge sits on, as tokens.css derives them from a theme:
// the page and the current card (0%), a list row's hover and a card (4%), the
// current list row (6%) and a card's hover (8% of the foreground).
const SURFACES = [0, 0.04, 0.06, 0.08];
const STATES: PrState[] = ['open', 'merged', 'closed'];
const ALL_THEMES = [
  ...Object.entries(THEMES)
    .filter(([, t]) => !t.system)
    .map(([key, t]) => ({ key, light: !!t.light, colors: t.colors })),
  { key: 'tabsh (dark)', light: false, colors: TABSH_COLORS.dark },
  { key: 'tabsh (light)', light: true, colors: TABSH_COLORS.light },
];

function worstContrast(theme: (typeof ALL_THEMES)[number], state: PrState): number {
  const { text, tint, share } = badgeColours(state, !theme.light);
  const fg = hexRgb(theme.colors.foreground);
  const bg = hexRgb(theme.colors.background);
  return Math.min(...SURFACES.map((s) => contrastRatio(text, mixSrgb(tint, mixSrgb(fg, bg, s), share))));
}

test('F1: in every dark theme, PR badge text reads at 4.5:1 or more on every surface it sits on', () => {
  const dark = ALL_THEMES.filter((t) => !t.light);
  assert.ok(dark.some((t) => t.key === 'nord'));
  assert.ok(dark.some((t) => t.key === 'default-dark'));
  for (const theme of dark) {
    for (const state of STATES) {
      const ratio = worstContrast(theme, state);
      assert.ok(ratio >= 4.5, `${theme.key} ${state}: ${ratio.toFixed(2)}:1`);
    }
  }
});

test('F2: in every light theme, PR badge text keeps its colours and still reads at 4.5:1 or more', () => {
  const before: Record<PrState, string> = { open: '#166534', merged: '#5b21b6', closed: '#9f1239' };
  const light = ALL_THEMES.filter((t) => t.light);
  assert.ok(light.length >= 3);
  for (const theme of light) {
    for (const state of STATES) {
      assert.deepEqual(badgeColours(state, false).text, hexRgb(before[state]), state);
      const ratio = worstContrast(theme, state);
      assert.ok(ratio >= 4.5, `${theme.key} ${state}: ${ratio.toFixed(2)}:1`);
    }
  }
});
