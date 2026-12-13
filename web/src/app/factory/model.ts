// The Factory view's pure core: lanes from a snapshot, the stage vocabulary,
// the rail's order, the stale rule. No DOM.

export interface Feature {
  issue: number;
  title: string;
  stage: string;
  waiting_on: string;
  gate: Gate | null;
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
export interface Gate {
  stage: string;
  pr: string | null;
  /** The PR's head commit: the page compares it to the one it showed when it opened the document. */
  version: string;
  /** Repo-relative path of the gate's one document, when the PR has exactly one. */
  doc_path: string | null;
  /** The card whose worktree holds it. */
  card: string | null;
  worktree: 'ok' | 'missing' | 'behind';
  /** The `approved` label is on the issue: Approve is spent. */
  approved: boolean;
  /** At the verify gate: the report comment on GitHub (F4a.3). */
  report?: string | null;
}
/** What the gate row offers for the document (F7.2, F7.3, F7.6). */
export type Read =
  | { kind: 'read'; card: string; path: string }
  | { kind: 'none' }
  | { kind: 'missing' }
  | { kind: 'behind' };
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
  /** The repos added on the page, by name (autostart F4.1). */
  repos?: AddedRepo[];
}
/** An added repo's state (autostart F4.1). */
export interface AddedRepo {
  repo: string;
  path: string;
  state: 'cloning' | 'clone_failed' | 'running' | 'stopped';
  reason?: string;
  /** When a stopped loop starts again, in unix ms (F2.4): a stopped row shows it. */
  retry_at?: number;
}
/** The added repos an answer holds; none from a daemon from before Add repo. */
export const addedOf = (e: Envelope | null): AddedRepo[] => e?.repos ?? [];
/** An added repo's state as its row reads it: the state's name, then its reason. */
const STATE_NAMES: Record<AddedRepo['state'], string> = {
  cloning: 'cloning',
  clone_failed: 'clone failed',
  running: 'running',
  stopped: 'stopped',
};
const stateText = (r: AddedRepo): string => STATE_NAMES[r.state] + (r.reason ? `: ${r.reason}` : '');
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
  /** The gate the feature stands at, with what Read needs. */
  gate: Gate | null;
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
/** Whether the row offers Read, and why not when it does not. */
export const readState = (g: Gate): Read => {
  if (!g.doc_path) return { kind: 'none' };
  if (g.worktree === 'behind') return { kind: 'behind' };
  if (g.worktree === 'missing' || !g.card) return { kind: 'missing' };
  return { kind: 'read', card: g.card, path: g.doc_path };
};

/** The document changed after the page opened it (F7.5): the snapshot's version is not the one shown. */
export const changedSince = (shown: string | undefined, g: Gate | null): boolean =>
  shown !== undefined && g !== null && g.version !== '' && g.version !== shown;

export type PollState = { kind: 'none' } | { kind: 'fresh' | 'stale'; polledAt: number };

/** The stages a lane draws as nodes: the ones up to the plan gate, and once verifying, the verify stops (F6.6). */
const SHOWN = ['request', 'spec', 'spec_gate', 'plan', 'plan_gate'];
const VERIFY = ['verify', 'verify_gate'];
const LABELS: Record<string, string> = {
  request: 'request',
  spec: 'spec',
  spec_gate: 'spec gate',
  plan: 'plan',
  plan_gate: 'plan gate',
  build: 'build',
  verify: 'verify',
  verify_gate: 'verify gate',
};
/** A stage as the view names it; the gates are stops of their own. */
export const stageLabel = (stage: string): string => LABELS[stage] ?? stage;

const nodesFor = (stage: string): Node[] => {
  const shown = VERIFY.includes(stage) ? [...SHOWN, ...VERIFY] : SHOWN;
  const at = shown.indexOf(stage);
  return shown.map((s, i) => ({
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
      gate: f.gate,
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
export const laneId = (repo: string, issue: number): string =>
  `factory-lane-${repo.indexOf('/')}-${repo.replace('/', '-')}-${issue}`;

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

/** The cards a factory card made (`tabsh new` from its terminal): the factory's, serving no issue. */
export const otherCards = (
  cards: {
    id: string;
    name: string;
    status: string;
    statusAt: number;
    factoryRepo: string | null;
    factoryIssue: number | null;
  }[],
): { id: string; name: string; status: string; statusAt: number }[] =>
  cards
    .filter((c) => c.factoryRepo !== null && c.factoryIssue === null)
    .map(({ id, name, status, statusAt }) => ({ id, name, status, statusAt }));

/** What the gate row offers for Approve (F8.2): the button on a gate not yet approved. */
export const approveOffer = (g: Gate): 'ready' | 'approved' | 'none' =>
  g.approved ? 'approved' : g.version === '' ? 'none' : 'ready';

/** The confirm question (F8.1). */
export const approveQuestion = (g: Gate, issue: number): string =>
  `Approve the ${g.stage === 'verify' ? 'verify report' : g.stage} for #${issue}?`;

/** What a gate's buttons call its document: the verify gate's is the report. */
export const gateNoun = (g: Gate): string => (g.stage === 'verify' ? 'report' : g.stage);

/** Read report's link (F4a.3): the verify gate's report comment, rendered by GitHub. Nothing else is a link. */
export const reportLink = (g: Gate, repo: string, issue: number): string | null => {
  // GitHub may spell the repo in another case than the clone's origin.
  const prefix = `https://github.com/${repo}/issues/${issue}#issuecomment-`.toLowerCase();
  const url = g.report ?? '';
  const ok = url.slice(0, prefix.length).toLowerCase() === prefix && /^\d{1,20}$/.test(url.slice(prefix.length));
  return g.stage === 'verify' && ok ? url : null;
};

/** What the row says after the daemon answered (F8.1, F8.3, F8.4): the daemon's or gh's own words on a refusal. */
export const approveNote = (status: number, text: string): string => {
  if (status >= 200 && status < 300) return 'approved: next stage starts within a minute';
  return text.trim() || `approve failed (${status})`;
};

/** The version Approve sends (F8.3): the one the page showed when it opened the document, else the gate's own. */
export const approveVersion = (shown: string | undefined, g: Gate): string => shown ?? g.version;

/** A row of the sidebar's Factories list: one repo the daemon holds a snapshot for (F13.1). */
export interface FactoryRow {
  repo: string;
  poll: PollState;
  /** Its features waiting on you. */
  waiting: number;
  /** The board's glyph: waiting on you is Needs input, a stale factory is parked, else running. */
  status: 'needs_input' | 'in_progress' | 'backlog';
  /** An added repo's state and reason, as the row reads it; null for a hand-run repo. */
  state?: string | null;
  /** Its clone failed: the row offers Retry. */
  retry?: boolean;
  /** Its loop stopped: when the daemon starts it again (unix ms, F2.4); null otherwise. */
  retryAt: number | null;
  /** An added repo, in any state: the row offers Remove (autostart F4.3). */
  remove?: boolean;
  /** An added repo's clone, which Remove keeps; null for a hand-run repo. */
  path?: string | null;
}

/** Remove's question (autostart F3.1): it stops the factory and keeps the clone. */
export const removeQuestion = (repo: string, path: string): string =>
  `Stop the factory for ${repo}? Its clone at ${path} stays on disk.`;
/**
 * One row per added repo or snapshot, by repo name (F13.1, autostart F4.1, F4.2): a snapshot gives
 * the poll and what waits on you, whichever loop sent it; an added repo, its state, Retry and Remove.
 */
export const factoryRows = (all: Snapshot[], now: number, added: AddedRepo[] = []): FactoryRow[] => {
  const repos = [...new Set([...all.map((s) => s.repo), ...added.map((a) => a.repo)])];
  return repos
    .sort((a, b) => a.localeCompare(b))
    .map((repo) => {
      const s = all.find((x) => x.repo === repo) ?? null;
      const a = added.find((x) => x.repo === repo) ?? null;
      const poll = pollState(s, now);
      const waiting = s ? s.features.filter((f) => f.waiting_on === 'you').length : 0;
      const parked = s ? poll.kind === 'stale' : a?.state === 'clone_failed' || a?.state === 'stopped';
      return {
        repo,
        poll,
        waiting,
        status: waiting > 0 ? 'needs_input' : parked ? 'backlog' : 'in_progress',
        state: a ? stateText(a) : null,
        retry: a?.state === 'clone_failed',
        retryAt: a?.state === 'stopped' ? (a.retry_at ?? null) : null,
        remove: a !== null,
        path: a?.path ?? null,
      };
    });
};

/** A Factories row's click (F13.2): it focuses its repo, or, already focused, shows all (null). */
export const toggleFocus = (focus: string | null, repo: string): string | null => (focus === repo ? null : repo);

/** What "Needs you first" lists (F13.3): the lanes of the groups on show, waiting on you first. */
export const railFor = (groups: RepoGroup[]): Lane[] => railOrder(groups.flatMap((g) => g.lanes));

/** The repo New request starts on (F12.1): the focused factory, else the first by name; null with none. */
export const requestRepo = (repos: string[], focus: string | null): string | null =>
  focus !== null && repos.includes(focus) ? focus : ([...repos].sort((a, b) => a.localeCompare(b))[0] ?? null);

/** The daemon's limits on a request (F12.3): characters for the title, bytes for the body. */
export const REQUEST_TITLE_LIMIT = 256;
export const REQUEST_BODY_LIMIT = 16 * 1024;

/** The image types New request takes: the daemon refuses any other bytes (images F3.1). */
export const REQUEST_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

/** F1.3: the files New request takes, in order, and the ones it leaves out. */
export const requestImages = <F extends { type: string }>(files: F[]): { kept: F[]; left: F[] } => ({
  kept: files.filter((f) => REQUEST_IMAGE_TYPES.includes(f.type)),
  left: files.filter((f) => !REQUEST_IMAGE_TYPES.includes(f.type)),
});

const MB = 1024 * 1024;

/** F1.5: the limit the attached images pass, in the hint's words, or null (the daemon's limits, images F3.1). */
export const imageProblem = (images: { name: string; size: number }[]): string | null => {
  if (images.length > 5) return 'at most 5 images';
  const big = images.find((x) => x.size > 5 * MB);
  if (big) return `${big.name} is over 5 MB`;
  if (images.reduce((sum, x) => sum + x.size, 0) > 10 * MB) return 'the images are over 10 MB in total';
  return null;
};

/** Why Create is not offered yet, in the daemon's words (F12.1, F12.3); null when the form may be sent. */
export const requestProblem = (title: string, body: string): string | null => {
  if (!title.trim()) return 'a title is required';
  if ([...title].length > REQUEST_TITLE_LIMIT) return 'the title is over 256 characters';
  // Control characters, Unicode line and paragraph separators, bidi controls: as the daemon.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are what it refuses
  if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(title))
    return 'the title must be one line of text';
  if (!body.trim()) return 'a description is required';
  if (new TextEncoder().encode(body).length > REQUEST_BODY_LIMIT) return 'the description is over 16 KB';
  return null;
};

/** What the form names under its fields: a passed limit, never a field still blank (Create says that). */
export const requestHint = (title: string, body: string): string | null => {
  // A blank field stands in as filled, so the other field's limit is still named.
  return requestProblem(title.trim() ? title : 'x', body.trim() ? body : 'x');
};

/**
 * What the sidebar says once the issue exists (F12.2); a stopped factory (a stale snapshot) takes it
 * later. For an added repo, a stale snapshot names the row's state, not `tabsh factory` (F4.5).
 * `partial`: filed, but some images may not have uploaded (images F2.5).
 */
export const requestNote = (
  url: string,
  repo: string,
  stale = false,
  added: AddedRepo | null = null,
  partial = false,
): string => {
  const n = url.match(/\/issues\/(\d+)$/)?.[1];
  const what = `Requested ${n ? `#${n} ` : ''}in ${repo}`;
  // Images F2.5: gh filed it but some images may not have uploaded; the issue is what to check.
  if (partial) return `${what}. Some images may not have uploaded: check the issue.`;
  if (!stale) return `${what}: the factory starts it on its next poll`;
  return added
    ? `${what}: its factory is ${stateText(added)}`
    : `${what}: its factory is not polling; it starts once \`tabsh factory\` runs there again`;
};

/** What the form says on a refusal: the daemon's or `gh`'s own words (F12.2). */
export const requestFailure = (status: number, text: string): string => text.trim() || `request failed (${status})`;

/** What the Factories list says with no repo added and no snapshot (F4.4). */
export const EMPTY_FACTORIES = 'No factory yet. Add a repo to start one.';

/**
 * Only the newest of several calls holds (F1.1): each call to the returned function gives a check that
 * stays true until the next call, so a slow answer to an earlier open of a dialog is dropped.
 */
export const latestOnly = (): (() => () => boolean) => {
  let n = 0;
  return () => {
    const mine = ++n;
    return () => mine === n;
  };
};

/** A repo the account can push to, as `POST /api/factory/github-repos` lists it. */
export interface GithubRepo {
  repo: string;
  private: boolean;
}
/** A row of Add repo's list: already added ones can't be picked. */
export interface PickRow extends GithubRepo {
  added: boolean;
}
/** Add repo's rows (F1.1): those whose name holds the filter, without regard to case, each marked if added. */
export const pickRows = (list: GithubRepo[], added: string[], filter: string): PickRow[] => {
  const want = filter.trim().toLowerCase();
  return list.filter((r) => r.repo.toLowerCase().includes(want)).map((r) => ({ ...r, added: added.includes(r.repo) }));
};
/** What the dialog says under a list cut at 1000 (F1.1). */
export const listNote = (cut: boolean): string | null => (cut ? 'Showing the first 1000 repos.' : null);
/**
 * What the dialog says when the repos could not be listed (F1.2): the words it got, and, when `gh`
 * itself failed (the route's 502: signed out, or no `gh`), how to sign in. `status` is null when
 * the daemon gave no answer.
 */
export const listFailure = (text: string, status: number | null): { message: string; hint: string | null } => ({
  message: text.trim() || 'gh could not list your repos.',
  hint: status === 502 ? 'Run gh auth login in a terminal, then open Add repo again.' : null,
});
/** What the dialog says of a picked repo's labels: all there (F1.3), or that tabsh creates the rest (F1.4). */
export const labelsText = (repo: string, missing: string[]): string =>
  missing.length === 0 ? `All labels exist on ${repo}.` : `tabsh will create these on ${repo}.`;
/**
 * A picked repo, once its labels are read (F1.3, F1.4): the labels it lacks, what the dialog says,
 * the button's words, and whether the add asks the daemon to create the labels (`create_labels`).
 */
export interface AddTarget {
  missing: string[];
  text: string;
  button: string;
  create: boolean;
}
export const addTarget = (repo: string, missing: string[]): AddTarget => ({
  missing,
  text: labelsText(repo, missing),
  button: missing.length === 0 ? 'Add' : 'Create labels and add',
  create: missing.length > 0,
});
