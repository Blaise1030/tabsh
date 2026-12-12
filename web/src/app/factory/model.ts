// The Factory view's pure core: lanes from a snapshot, the stage vocabulary,
// the rail's order, the stale rule. No DOM.

export interface Feature {
  issue: number;
  title: string;
  stage: string;
  waiting_on: string;
  gate: { stage: string; pr: string | null } | null;
  slices: FeatureSlice[];
}
/** A slice's states, in the order the counts name them. */
export const SLICE_STATES = ['merged', 'in_review', 'building', 'ready', 'waiting', 'blocked'] as const;
export type SliceState = (typeof SLICE_STATES)[number];
/** A slice state as the view names it. */
export const SLICE_NAMES: Record<SliceState, string> = {
  merged: 'merged',
  in_review: 'in review',
  building: 'building',
  ready: 'ready',
  waiting: 'waiting',
  blocked: 'blocked',
};
/** A slice issue of a feature, as the loop saw it. */
export interface FeatureSlice {
  issue: number;
  title: string;
  state: SliceState;
  /** The PR of its build card, a github.com pull request URL. */
  pr: string | null;
}
/** A slice as its lane draws it. */
export interface SliceRow extends FeatureSlice {
  prNumber: number | null;
  /** The slice's build card, if one has started. */
  cardId: string | null;
}
export interface Snapshot {
  repo: string;
  polled_at: number;
  interval_secs: number;
  features: Feature[];
}
/** What `GET /api/factory` answers. */
export interface Envelope {
  now: number;
  /** Every repo's latest snapshot, by repo. */
  snapshots?: Snapshot[];
  /** The answer of a daemon from before several repos shared the view: one snapshot. */
  snapshot?: Snapshot | null;
}
/** The snapshots an answer holds: its list, else the one older daemons sent, else none. */
export const snapshotsOf = (e: Envelope | null): Snapshot[] => e?.snapshots ?? (e?.snapshot ? [e.snapshot] : []);
export interface CardRef {
  id: string;
  name: string;
  status: string;
  /** Unix seconds the card entered its status. */
  statusAt: number;
  issue: number;
  /** The stage the card serves (`spec`, `plan`, …), when it names one. */
  stage: string | null;
  /** The repo (`owner/name`) of the issue: an issue number alone names nothing. */
  repo: string;
}
export interface Node {
  stage: string;
  label: string;
  gate: boolean;
  state: 'done' | 'current' | 'todo';
  /** The card this stage opens, if it has one. */
  cardId: string | null;
  /** That card's name, and when it entered its status (unix seconds). */
  cardName: string | null;
  cardAt: number | null;
}
export interface Lane {
  issue: number;
  title: string;
  stage: string;
  waitingOn: string;
  nodes: Node[];
  cards: CardRef[];
  pr: string | null;
  repo: string;
  status: 'needs_input' | 'in_progress' | 'backlog';
  updatedAt: number;
  prNumber: number | null;
  /** The card the feature opens: its current stage's, else its newest. */
  openId: string | null;
  /** The slices fanned out, by issue number (none before the plan is approved). */
  slices: SliceRow[];
  /** How many slices are in each state. */
  counts: Record<SliceState, number>;
  /** `in review` once every open slice is in review, else `build`; null before the build. */
  buildStage: string | null;
}
export type PollState = { kind: 'none' } | { kind: 'fresh' | 'stale'; polledAt: number };

/** The stages a lane draws as nodes: the ones up to the plan gate. */
const SHOWN = ['request', 'spec', 'spec_gate', 'plan', 'plan_gate'];
const LABELS: Record<string, string> = {
  request: 'request',
  spec: 'spec',
  spec_gate: 'spec gate',
  plan: 'plan',
  plan_gate: 'plan gate',
  build: 'build',
  verify: 'verify',
};
/** A stage as the view names it; the gates are stops of their own. */
export const stageLabel = (stage: string): string => LABELS[stage] ?? stage;

const nodesFor = (stage: string): Node[] => {
  const at = SHOWN.indexOf(stage);
  return SHOWN.map((s, i) => ({
    stage: s,
    label: stageLabel(s),
    gate: s.endsWith('_gate'),
    // Past the plan gate (not shown) every shown node is done.
    state: at < 0 || i < at ? 'done' : i === at ? 'current' : 'todo',
    cardId: null,
    cardName: null,
    cardAt: null,
  }));
};

/** The card stage a lane stage opens: a gate stands on its stage's PR, so it opens that stage's card. */
const cardStage = (stage: string): string | null => (stage === 'request' ? null : stage.replace(/_gate$/, ''));
const newest = (cards: CardRef[]): CardRef | undefined =>
  cards.reduce<CardRef | undefined>((a, c) => (!a || c.statusAt >= a.statusAt ? c : a), undefined);

const sliceRows = (f: Feature, cards: CardRef[]): SliceRow[] =>
  [...f.slices]
    .sort((a, b) => a.issue - b.issue)
    .map((x) => ({
      ...x,
      prNumber: prNumber(x.pr),
      cardId: newest(cards.filter((c) => c.issue === x.issue && c.stage === 'build'))?.id ?? null,
    }));

const sliceCounts = (rows: SliceRow[]): Record<SliceState, number> =>
  Object.fromEntries(SLICE_STATES.map((s) => [s, rows.filter((r) => r.state === s).length])) as Record<
    SliceState,
    number
  >;

/** The build's stage: `in review` when every open slice is in review (and one is open), else `build`. */
const buildStage = (f: Feature, rows: SliceRow[]): string | null => {
  if (f.stage !== 'build') return null;
  const open = rows.filter((r) => r.state !== 'merged');
  return open.length > 0 && open.every((r) => r.state === 'in_review') ? 'in review' : 'build';
};

/** One lane for each feature: its cards are those of this repo's feature or of one of its slices. */
export const buildLanes = (s: Snapshot, cards: CardRef[]): Lane[] =>
  s.features.map((f) => {
    const issues = new Set([f.issue, ...f.slices.map((x) => x.issue)]);
    const mine = cards.filter((c) => c.repo === s.repo && issues.has(c.issue));
    const nodes = nodesFor(f.stage).map((n) => {
      const want = cardStage(n.stage);
      const c = want ? newest(mine.filter((x) => x.stage === want)) : undefined;
      return { ...n, cardId: c?.id ?? null, cardName: c?.name ?? null, cardAt: c?.statusAt ?? null };
    });
    const slices = sliceRows(f, mine);
    return {
      slices,
      counts: sliceCounts(slices),
      buildStage: buildStage(f, slices),
      issue: f.issue,
      title: f.title,
      stage: f.stage,
      waitingOn: f.waiting_on,
      nodes,
      openId: (nodes.find((n) => n.state === 'current')?.cardId ?? newest(mine)?.id) || null,
      cards: mine,
      pr: f.gate?.pr ?? null,
      repo: s.repo,
      // The board's glyphs: a question or a gate is Needs input; blocked is parked.
      status: f.waiting_on === 'you' ? 'needs_input' : f.waiting_on === 'blocked' ? 'backlog' : 'in_progress',
      updatedAt: mine.reduce((t, c) => Math.max(t, c.statusAt), 0) || Math.floor(s.polled_at / 1000),
      prNumber: prNumber(f.gate?.pr ?? null),
    };
  });

/** The lanes of every repo's snapshot, in the order given. */
export const buildAllLanes = (all: Snapshot[], cards: CardRef[]): Lane[] => all.flatMap((s) => buildLanes(s, cards));

/** A repo's lanes under its header, with its own poll state. */
export interface RepoGroup {
  repo: string;
  lanes: Lane[];
  poll: PollState;
}
/**
 * One group for each repo, by repo name; `only` (a repo, or null for All) keeps one. A repo
 * the snapshots no longer hold reads as All, so a filter never strands an empty view.
 */
export const repoGroups = (all: Snapshot[], cards: CardRef[], now: number, only: string | null): RepoGroup[] => {
  const keep = only !== null && all.some((s) => s.repo === only) ? only : null;
  return all
    .filter((s) => keep === null || s.repo === keep)
    .sort((a, b) => a.repo.localeCompare(b.repo))
    .map((s) => ({ repo: s.repo, lanes: buildLanes(s, cards), poll: pollState(s, now) }));
};

/** The snapshot polled last: the top bar follows it, so one stopped factory marks only its own repo. */
export const newestSnapshot = (all: Snapshot[]): Snapshot | null =>
  all.reduce<Snapshot | null>((a, s) => (!a || s.polled_at > a.polled_at ? s : a), null);

/** A lane's anchor on the page: repo and issue, since an issue number is only one repo's. */
export const laneId = (repo: string, issue: number): string => `factory-lane-${repo.replace('/', '--')}-${issue}`;

const RAIL = ['you', 'blocked', 'a card', 'a slice'];
/** What needs the developer first: waiting on you, then blocked, then the rest, each by issue. */
export const railOrder = (lanes: Lane[]): Lane[] =>
  [...lanes].sort(
    (a, b) =>
      RAIL.indexOf(a.waitingOn) - RAIL.indexOf(b.waitingOn) || a.issue - b.issue || a.repo.localeCompare(b.repo),
  );

/** A snapshot is stale once it is older than 3 poll intervals. */
export const pollState = (s: Snapshot | null, now: number): PollState =>
  !s
    ? { kind: 'none' }
    : { kind: now - s.polled_at > 3 * s.interval_secs * 1000 ? 'stale' : 'fresh', polledAt: s.polled_at };

/** The count on the board's toggle: the features waiting on the developer. */
export const waitingCount = (lanes: Lane[]): number => lanes.filter((l) => l.waitingOn === 'you').length;

/** The factory's cards among a page's cards: those that serve an issue. A manual card serves none. */
export const factoryCards = (
  cards: {
    id: string;
    name: string;
    status: string;
    statusAt: number;
    factoryIssue: number | null;
    factoryStage: string | null;
    factoryRepo: string | null;
  }[],
): CardRef[] =>
  cards.flatMap((c) =>
    c.factoryIssue === null || c.factoryRepo === null
      ? []
      : [
          {
            id: c.id,
            name: c.name,
            status: c.status,
            statusAt: c.statusAt,
            issue: c.factoryIssue,
            stage: c.factoryStage,
            repo: c.factoryRepo,
          },
        ],
  );

export type NextPoll = { kind: 'counting' | 'overdue'; secs: number };
/** Seconds until the loop's next poll; once past, how long it is overdue (never negative). */
export const nextPoll = (s: Snapshot | null, nowMs: number): NextPoll | null => {
  if (!s) return null;
  const left = s.polled_at + s.interval_secs * 1000 - nowMs;
  return left >= 0
    ? { kind: 'counting', secs: Math.ceil(left / 1000) }
    : { kind: 'overdue', secs: Math.floor(-left / 1000) };
};

/** The number of a PR URL (`.../pull/<n>`), or null. */
export const prNumber = (url: string | null): number | null => {
  const m = url?.match(/\/pull\/(\d+)$/);
  return m ? Number(m[1]) : null;
};
