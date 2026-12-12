// The Factory view's pure core: lanes from a snapshot, the stage vocabulary,
// the rail's order, the stale rule. No DOM.

export interface Feature {
  issue: number;
  title: string;
  stage: string;
  waiting_on: string;
  gate: { stage: string; pr: string | null } | null;
  slices: { issue: number; title: string }[];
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
  snapshot: Snapshot | null;
}
export interface CardRef {
  id: string;
  name: string;
  status: string;
  issue: number;
}
export interface Node {
  stage: string;
  label: string;
  gate: boolean;
  state: 'done' | 'current' | 'todo';
}
export interface Lane {
  issue: number;
  title: string;
  stage: string;
  waitingOn: string;
  nodes: Node[];
  cards: CardRef[];
  pr: string | null;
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
  }));
};

/** One lane for each feature: its cards are those of the feature or of one of its slices. */
export const buildLanes = (s: Snapshot, cards: CardRef[]): Lane[] =>
  s.features.map((f) => {
    const issues = new Set([f.issue, ...f.slices.map((x) => x.issue)]);
    return {
      issue: f.issue,
      title: f.title,
      stage: f.stage,
      waitingOn: f.waiting_on,
      nodes: nodesFor(f.stage),
      cards: cards.filter((c) => issues.has(c.issue)),
      pr: f.gate?.pr ?? null,
    };
  });

const RAIL = ['you', 'blocked', 'a card', 'a slice'];
/** What needs the developer first: waiting on you, then blocked, then the rest, each by issue. */
export const railOrder = (lanes: Lane[]): Lane[] =>
  [...lanes].sort((a, b) => RAIL.indexOf(a.waitingOn) - RAIL.indexOf(b.waitingOn) || a.issue - b.issue);

/** A snapshot is stale once it is older than 3 poll intervals. */
export const pollState = (s: Snapshot | null, now: number): PollState =>
  !s
    ? { kind: 'none' }
    : { kind: now - s.polled_at > 3 * s.interval_secs * 1000 ? 'stale' : 'fresh', polledAt: s.polled_at };

/** The count on the board's toggle: the features waiting on the developer. */
export const waitingCount = (lanes: Lane[]): number => lanes.filter((l) => l.waitingOn === 'you').length;

/** The factory's cards among a page's cards: those that serve an issue. A manual card serves none. */
export const factoryCards = (
  cards: { id: string; name: string; status: string; factoryIssue: number | null }[],
): CardRef[] =>
  cards.flatMap((c) =>
    c.factoryIssue === null ? [] : [{ id: c.id, name: c.name, status: c.status, issue: c.factoryIssue }],
  );
