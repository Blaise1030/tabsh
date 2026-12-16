import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  type AddedRepo,
  addedOf,
  addTarget,
  approveNote,
  approveOffer,
  approveQuestion,
  approveVersion,
  buildAllLanes,
  buildLanes,
  type CardRef,
  changedSince,
  EMPTY_FACTORIES,
  type Feature,
  type FeatureSlice,
  factoryCards,
  factoryRows,
  type Gate,
  gateNoun,
  imageProblem,
  labelsText,
  laneId,
  latestOnly,
  listFailure,
  listNote,
  newestSnapshot,
  nextPoll,
  otherCards,
  pickRows,
  pollState,
  REQUEST_BODY_LIMIT,
  REQUEST_TITLE_LIMIT,
  railFor,
  railOrder,
  readState,
  removeQuestion,
  repoGroups,
  reportLink,
  requestFailure,
  requestHint,
  requestImages,
  requestNote,
  requestProblem,
  requestRepo,
  type Snapshot,
  snapshotsOf,
  stageLabel,
  toggleFocus,
  waitingCount,
} from './model.ts';

const feature = (over: Partial<Feature> = {}): Feature => ({
  issue: 7,
  title: 'Add a thing',
  stage: 'spec',
  waiting_on: 'a card',
  gate: null,
  slices: [],
  ...over,
});
const snap = (features: Feature[], over: Partial<Snapshot> = {}): Snapshot => ({
  repo: 'acme/app',
  polled_at: 100_000,
  interval_secs: 60,
  features,
  ...over,
});
const card = (id: string, issue: number, status = 'in_progress'): CardRef => ({
  id,
  name: id,
  status,
  issue,
  statusAt: 0,
  stage: 'spec',
  repo: 'acme/app',
});

test('F6.1: each feature is one lane with its title, stage, what it waits on and its cards', () => {
  const lanes = buildLanes(snap([feature(), feature({ issue: 9, title: 'Other' })]), [card('a', 7), card('b', 9)]);
  assert.equal(lanes.length, 2);
  assert.deepEqual(
    [lanes[0].issue, lanes[0].title, lanes[0].stage, lanes[0].waitingOn],
    [7, 'Add a thing', 'spec', 'a card'],
  );
  assert.deepEqual(
    lanes[0].cards.map((c) => c.id),
    ['a'],
  );
});

test('F6.1: a lane carries the cards of its slices too, and no other', () => {
  const f = feature({ slices: [{ issue: 12, title: 's', state: 'building', pr: null }] });
  const lanes = buildLanes(snap([f]), [card('own', 7), card('slice', 12), card('other', 99)]);
  assert.deepEqual(lanes[0].cards.map((c) => c.id).sort(), ['own', 'slice']);
});

test('F6.1: the stage vocabulary names the gates as stops of their own', () => {
  assert.equal(stageLabel('spec'), 'spec');
  assert.equal(stageLabel('spec_gate'), 'spec gate');
  assert.equal(stageLabel('plan_gate'), 'plan gate');
  assert.equal(stageLabel('request'), 'request');
});

test('F6.1: the lane shows its stages up to the plan gate as nodes, done, current, then to come', () => {
  const [lane] = buildLanes(snap([feature({ stage: 'spec_gate', waiting_on: 'you' })]), []);
  assert.deepEqual(
    lane.nodes.map((n) => [n.label, n.state]),
    [
      ['request', 'done'],
      ['spec', 'done'],
      ['spec gate', 'current'],
      ['plan', 'todo'],
      ['plan gate', 'todo'],
    ],
  );
  assert.equal(lane.nodes[2].gate, true);
  assert.equal(lane.nodes[1].gate, false);
});

test('F6.1: a feature past the plan gate has every shown node done', () => {
  const [lane] = buildLanes(snap([feature({ stage: 'build', waiting_on: 'a slice' })]), []);
  assert.ok(lane.nodes.every((n) => n.state === 'done'));
});

test('F6.1: the rail lists what waits on you first, then blocked, then the rest, by issue', () => {
  const lanes = buildLanes(
    snap([
      feature({ issue: 1, waiting_on: 'a card' }),
      feature({ issue: 2, waiting_on: 'blocked' }),
      feature({ issue: 3, waiting_on: 'you' }),
      feature({ issue: 4, waiting_on: 'a slice' }),
      feature({ issue: 5, waiting_on: 'you' }),
    ]),
    [],
  );
  assert.deepEqual(
    railOrder(lanes).map((l) => l.issue),
    [3, 5, 2, 1, 4],
  );
});

test('F6.3: with no snapshot the view says no factory has run', () => {
  assert.deepEqual(pollState(null, 0), { kind: 'none' });
});

test('F6.3: a snapshot is fresh until it is older than 3 intervals, then stale', () => {
  const s = snap([], { polled_at: 1_000_000, interval_secs: 60 });
  assert.deepEqual(pollState(s, 1_000_000 + 180_000), { kind: 'fresh', polledAt: 1_000_000 });
  assert.deepEqual(pollState(s, 1_000_000 + 180_001), { kind: 'stale', polledAt: 1_000_000 });
});

test('F10.4: the count is the features waiting on you, so a gate is not missed', () => {
  const lanes = buildLanes(snap([feature({ waiting_on: 'you' }), feature({ issue: 8, waiting_on: 'a card' })]), []);
  assert.equal(waitingCount(lanes), 1);
  assert.equal(waitingCount([]), 0);
});

test('F10.2: a lane is built only from the cards it is given, none of another feature', () => {
  const [lane] = buildLanes(snap([feature()]), [card('x', 8)]);
  assert.deepEqual(lane.cards, []);
});

test('F10.2: a manual card, which serves no issue, is never a factory card', () => {
  const cards = factoryCards([
    {
      id: 'm',
      name: 'my own card',
      status: 'in_progress',
      statusAt: 5,
      factoryIssue: null,
      factoryStage: null,
      factoryRepo: null,
    },
    {
      id: 'f',
      name: 'acme/app#7 spec',
      status: 'completed',
      statusAt: 8,
      factoryIssue: 7,
      factoryStage: 'spec',
      factoryRepo: 'acme/app',
    },
  ]);
  assert.deepEqual(cards, [
    { id: 'f', name: 'acme/app#7 spec', status: 'completed', statusAt: 8, issue: 7, stage: 'spec', repo: 'acme/app' },
  ]);
});

test('F10.4: only features waiting on you count: not blocked ones, not those waiting on a card', () => {
  const lanes = buildLanes(
    snap([
      feature({ issue: 1, waiting_on: 'blocked' }),
      feature({ issue: 2, waiting_on: 'a slice' }),
      feature({ issue: 3, waiting_on: 'you' }),
      feature({ issue: 4, waiting_on: 'you' }),
    ]),
    [],
  );
  assert.equal(waitingCount(lanes), 2);
});

test('the rail leaves the lanes it is given in their order', () => {
  const lanes = buildLanes(snap([feature({ issue: 1 }), feature({ issue: 2, waiting_on: 'you' })]), []);
  railOrder(lanes);
  assert.deepEqual(
    lanes.map((l) => l.issue),
    [1, 2],
  );
});

test('F6.3: the countdown runs down to the next poll, then reads overdue and keeps growing, never negative', () => {
  const s = snap([], { polled_at: 100_000, interval_secs: 60 });
  assert.deepEqual(nextPoll(s, 100_000), { kind: 'counting', secs: 60 });
  assert.deepEqual(nextPoll(s, 130_500), { kind: 'counting', secs: 30 });
  assert.deepEqual(nextPoll(s, 159_999), { kind: 'counting', secs: 1 });
  assert.deepEqual(nextPoll(s, 160_000), { kind: 'counting', secs: 0 });
  assert.deepEqual(nextPoll(s, 161_000), { kind: 'overdue', secs: 1 });
  assert.deepEqual(nextPoll(s, 190_000), { kind: 'overdue', secs: 30 });
  assert.equal(nextPoll(null, 1), null);
});

test('F6.1: a lane reads as a board card: status, repo, newest card time, and its gate PR number', () => {
  const f = feature({
    waiting_on: 'you',
    stage: 'spec_gate',
    gate: {
      stage: 'spec',
      pr: 'https://github.com/acme/app/pull/123',
      version: '',
      doc_path: null,
      card: null,
      worktree: 'ok',
      approved: false,
    },
  });
  const [lane] = buildLanes(snap([f]), [
    { ...card('a', 7), statusAt: 500 },
    { ...card('b', 7), statusAt: 900 },
  ]);
  assert.equal(lane.status, 'needs_input');
  assert.equal(lane.repo, 'acme/app');
  assert.equal(lane.updatedAt, 900);
  assert.equal(lane.prNumber, 123);
  const [idle] = buildLanes(snap([feature()]), []);
  assert.deepEqual([idle.status, idle.updatedAt, idle.prNumber], ['in_progress', 100, null]);
  assert.equal(buildLanes(snap([feature({ waiting_on: 'blocked' })]), [])[0].status, 'backlog');
});

test('click-through: a stage card opens the newest card of its stage; a gate opens its stage card; request has none', () => {
  const f = feature({ stage: 'plan', waiting_on: 'a card' });
  const [lane] = buildLanes(snap([f]), [
    { ...card('old-spec', 7), stage: 'spec', statusAt: 1 },
    { ...card('new-spec', 7), stage: 'spec', statusAt: 2 },
    { ...card('plan', 7), stage: 'plan', statusAt: 3 },
    { ...card('other', 99), stage: 'plan', statusAt: 9 },
  ]);
  assert.deepEqual(
    lane.nodes.map((n) => [n.stage, n.cardId]),
    [
      ['request', null],
      ['spec', 'new-spec'],
      ['spec_gate', 'new-spec'],
      ['plan', 'plan'],
      ['plan_gate', 'plan'],
    ],
  );
  // A stage card names its card and says when it entered its status; a stage with none has neither.
  assert.deepEqual(
    lane.nodes.map((n) => [n.cardName, n.cardAt]),
    [
      [null, null],
      ['new-spec', 2],
      ['new-spec', 2],
      ['plan', 3],
      ['plan', 3],
    ],
  );
  // The feature card opens its current stage's card; with none there, the newest card it has.
  assert.equal(lane.openId, 'plan');
  const [gate] = buildLanes(snap([feature({ stage: 'spec_gate' })]), [{ ...card('s', 7), stage: 'spec' }]);
  assert.equal(gate.openId, 's');
  assert.equal(buildLanes(snap([feature({ stage: 'request' })]), [{ ...card('s', 7), stage: 'spec' }])[0].openId, 's');
  assert.equal(buildLanes(snap([feature()]), [])[0].openId, null);
});

const gate = (over: Partial<Gate> = {}): Gate => ({
  stage: 'spec',
  pr: 'https://github.com/acme/app/pull/9',
  version: 'abc',
  doc_path: 'docs/specs/d.md',
  card: 'c1',
  worktree: 'ok',
  approved: false,
  ...over,
});

// F7.1: a known document in a worktree that is here opens in the card's file pane.
test('F7.1 Read opens the gate document in its card', () => {
  assert.deepEqual(readState(gate()), { kind: 'read', card: 'c1', path: 'docs/specs/d.md' });
});

// F7.2: no single document, no Read: the row keeps the PR link.
test('F7.2 a gate with no single document offers no Read', () => {
  assert.deepEqual(readState(gate({ doc_path: null })), { kind: 'none' });
});

// F7.3: the worktree is gone: Read is disabled, the PR link stays.
test('F7.3 a card whose worktree is gone cannot be read here', () => {
  assert.deepEqual(readState(gate({ worktree: 'missing' })), { kind: 'missing' });
  assert.deepEqual(readState(gate({ card: null })), { kind: 'missing' });
});

// F7.6: a worktree behind the PR offers the PR link instead of Read.
test('F7.6 a worktree behind the PR offers no Read', () => {
  assert.deepEqual(readState(gate({ worktree: 'behind' })), { kind: 'behind' });
});

// F7.5: a new head after the page opened the document warns, until it opens it again.
test('F7.5 a version other than the one shown is a change; nothing shown is not', () => {
  assert.equal(changedSince('abc', gate({ version: 'def' })), true);
  assert.equal(changedSince('abc', gate({ version: 'abc' })), false);
  assert.equal(changedSince(undefined, gate({ version: 'def' })), false);
  assert.equal(changedSince('abc', null), false);
});

test('F7.4 the lane carries its gate, so the row shows the PR link beside Read', () => {
  const g = gate();
  const lane = buildLanes(snap([feature({ stage: 'spec_gate', gate: g })]), [])[0];
  assert.deepEqual(lane.gate, g);
  assert.equal(lane.pr, g.pr);
});

const slice = (issue: number, state: FeatureSlice['state'], pr: string | null = null): FeatureSlice => ({
  issue,
  title: `Slice ${issue}`,
  state,
  pr,
});
const PR = 'https://github.com/acme/app/pull/20';
const building = (slices: FeatureSlice[]) => feature({ stage: 'build', waiting_on: 'a slice', slices });

test('F6.2: a building lane counts its slices by state, in the order merged, in review, building, ready, waiting, blocked', () => {
  const f = building([
    slice(8, 'merged'),
    slice(9, 'in_review', PR),
    slice(10, 'in_review'),
    slice(11, 'building'),
    slice(12, 'waiting'),
    slice(13, 'blocked'),
  ]);
  const [lane] = buildLanes(snap([f]), []);
  assert.deepEqual(lane.counts, { merged: 1, in_review: 2, building: 1, ready: 0, waiting: 1, blocked: 1 });
});

test('F6.2: a slice row links its PR by number and opens its build card', () => {
  const f = building([slice(9, 'in_review', PR), slice(10, 'ready')]);
  const cards: CardRef[] = [
    { ...card('old', 9), stage: 'build', statusAt: 1 },
    { ...card('new', 9), stage: 'build', statusAt: 5 },
    { ...card('plan', 9), stage: 'plan', statusAt: 9 },
  ];
  const [lane] = buildLanes(snap([f]), cards);
  assert.deepEqual(
    lane.slices.map((s) => [s.issue, s.prNumber, s.cardId]),
    [
      [9, 20, 'new'],
      [10, null, null],
    ],
  );
});

test('F6.5: the slices are fanned out in issue order, each with its state', () => {
  const [lane] = buildLanes(snap([building([slice(11, 'ready'), slice(9, 'building')])]), []);
  assert.deepEqual(
    lane.slices.map((s) => [s.issue, s.state]),
    [
      [9, 'building'],
      [11, 'ready'],
    ],
  );
});

test('F6.5: the stage reads in review when every open slice is in review, else build', () => {
  const stage = (slices: FeatureSlice[]) => buildLanes(snap([building(slices)]), [])[0].buildStage;
  assert.equal(stage([slice(8, 'merged'), slice(9, 'in_review'), slice(10, 'in_review')]), 'in review');
  assert.equal(stage([slice(9, 'in_review'), slice(10, 'building')]), 'build');
  assert.equal(stage([slice(9, 'in_review'), slice(10, 'waiting')]), 'build');
  assert.equal(stage([]), 'build', 'no open slice yet');
  assert.equal(stage([slice(8, 'merged')]), 'build', 'every slice merged is not in review');
  assert.equal(buildLanes(snap([feature()]), [])[0].buildStage, null, 'a feature not building has none');
});

test('F6.2: only a pull request URL gets a number, so the lane links nothing else', () => {
  const f = building([slice(9, 'in_review', 'https://github.com/acme/app/issues/20'), slice(10, 'in_review', PR)]);
  const [lane] = buildLanes(snap([f]), []);
  assert.deepEqual(
    lane.slices.map((s) => s.prNumber),
    [null, 20],
  );
});

test('F10.7: a card a factory card made is an other card: it has the factory repo and serves no issue', () => {
  const raw = (id: string, factoryRepo: string | null, factoryIssue: number | null) => ({
    id,
    name: id,
    status: 'in_progress',
    statusAt: 3,
    factoryRepo,
    factoryIssue,
    factoryStage: factoryIssue === null ? null : 'build',
  });
  const cards = [raw('sub', 'acme/app', null), raw('stage', 'acme/app', 7), raw('manual', null, null)];
  assert.deepEqual(
    otherCards(cards).map((c) => c.id),
    ['sub'],
  );
  // It is in no lane: lanes hold the cards of an issue.
  const inLanes = buildLanes(snap([feature()]), factoryCards(cards)).flatMap((l) => l.cards.map((c) => c.id));
  assert.deepEqual(inLanes, ['stage']);
});

// F8.2: the button appears only on a gate not yet approved.
test('F8.2 a gate offers Approve until the approved label is on the issue', () => {
  assert.equal(approveOffer(gate({ approved: false })), 'ready');
  assert.equal(approveOffer(gate({ approved: true })), 'approved');
  // A gate whose version the loop could not read has nothing to approve yet (F8.3).
  assert.equal(approveOffer(gate({ version: '' })), 'none');
});

// F8.1: the question names the document and the issue.
test('F8.1 the confirm question names the document and the issue', () => {
  assert.equal(approveQuestion(gate({ stage: 'spec' }), 7), 'Approve the spec for #7?');
  assert.equal(approveQuestion(gate({ stage: 'plan' }), 12), 'Approve the plan for #12?');
  assert.equal(approveQuestion(gate({ stage: 'verify' }), 3), 'Approve the verify report for #3?');
});

// F8.1, F8.3, F8.4: the row says what happened, with the daemon's or gh's own words.
test('F8.1 success says the next stage starts within a minute', () => {
  assert.equal(approveNote(204, ''), 'approved: next stage starts within a minute');
});
test('F8.3 a changed version says to reload, in the daemon words', () => {
  assert.equal(approveNote(409, 'changed since you opened it: reload'), 'changed since you opened it: reload');
});
test("F8.4 a gh failure is shown with gh's own message", () => {
  assert.equal(approveNote(502, 'HTTP 403: Resource not accessible'), 'HTTP 403: Resource not accessible');
  assert.equal(approveNote(502, ''), 'approve failed (502)');
});

// F8.3: the version sent is the one the page showed, so a spec that changed after it was read is refused.
test('F8.3 Approve sends the version the page showed, else the gate version', () => {
  assert.equal(approveVersion('abc', gate({ version: 'def' })), 'abc');
  assert.equal(approveVersion(undefined, gate({ version: 'def' })), 'def');
});

const web = (over: Partial<Snapshot> = {}) => snap([feature({ issue: 7 })], { repo: 'acme/web', ...over });
const api = (over: Partial<Snapshot> = {}) =>
  snap([feature({ issue: 7 }), feature({ issue: 9 })], { repo: 'acme/api', ...over });

test('F9.1: lanes are grouped under a header per repo, in repo order, each with its own lanes', () => {
  const groups = repoGroups([web(), api()], [], 100_000, null);
  assert.deepEqual(
    groups.map((g) => [g.repo, g.lanes.map((l) => l.issue)]),
    [
      ['acme/api', [7, 9]],
      ['acme/web', [7]],
    ],
  );
});

test('F9.1: the filter shows one repo, All shows every repo, and a repo that is gone reads as All', () => {
  const all = [web(), api()];
  assert.deepEqual(
    repoGroups(all, [], 0, 'acme/web').map((g) => g.repo),
    ['acme/web'],
  );
  assert.deepEqual(
    repoGroups(all, [], 0, null).map((g) => g.repo),
    ['acme/api', 'acme/web'],
  );
  assert.deepEqual(
    repoGroups(all, [], 0, 'acme/gone').map((g) => g.repo),
    ['acme/api', 'acme/web'],
  );
});

test('F9.1: every lane names its repo, so the rail can too', () => {
  const lanes = buildAllLanes([web(), api()], []);
  assert.deepEqual(
    lanes.map((l) => `${l.repo}#${l.issue}`),
    ['acme/web#7', 'acme/api#7', 'acme/api#9'],
  );
});

test('F9.2: each repo has its own poll state: a stopped factory is stale and the others are not', () => {
  const stopped = web({ polled_at: 1_000, interval_secs: 60 });
  const live = api({ polled_at: 900_000, interval_secs: 60 });
  const groups = repoGroups([stopped, live], [], 1_000_000, null);
  const by = Object.fromEntries(groups.map((g) => [g.repo, g.poll.kind]));
  assert.deepEqual(by, { 'acme/web': 'stale', 'acme/api': 'fresh' });
});

test('F9.2: the top bar follows the newest snapshot, so one stopped factory does not mark the rest stale', () => {
  const picked = newestSnapshot([web({ polled_at: 1_000 }), api({ polled_at: 5_000 })]);
  assert.equal(picked?.repo, 'acme/api');
  assert.equal(newestSnapshot([]), null);
});

test("F9.2: the daemon's answer is its snapshots; an older single snapshot reads as a list of one", () => {
  assert.deepEqual(
    snapshotsOf({ now: 1, snapshots: [web(), api()] }).map((s) => s.repo),
    ['acme/web', 'acme/api'],
  );
  assert.deepEqual(
    snapshotsOf({ now: 1, snapshot: web() }).map((s) => s.repo),
    ['acme/web'],
  );
  assert.deepEqual(snapshotsOf({ now: 1, snapshot: null }), []);
  assert.deepEqual(snapshotsOf(null), []);
});

test('F9.4: a card belongs to a lane by repo and issue, never by issue alone', () => {
  const mine = { ...card('mine', 7), repo: 'acme/web' };
  const theirs = { ...card('theirs', 7), repo: 'acme/api' };
  const [lane] = buildLanes(web(), [mine, theirs]);
  assert.deepEqual(
    lane.cards.map((c) => c.id),
    ['mine'],
  );
  const slices = feature({ slices: [{ issue: 12, title: 's', state: 'building', pr: null }] });
  const [bl] = buildLanes(snap([slices], { repo: 'acme/web' }), [
    { ...card('b1', 12), repo: 'acme/web', stage: 'build' },
    { ...card('b2', 12), repo: 'acme/api', stage: 'build' },
  ]);
  assert.equal(bl.slices[0].cardId, 'b1');
});

test('F9.4: factory cards carry their repo, and a card with an issue but no repo is not one', () => {
  const cards = factoryCards([
    { id: 'a', name: 'n', status: 's', statusAt: 1, factoryIssue: 7, factoryStage: 'spec', factoryRepo: 'acme/web' },
    { id: 'b', name: 'n', status: 's', statusAt: 1, factoryIssue: 7, factoryStage: 'spec', factoryRepo: null },
  ]);
  assert.deepEqual(
    cards.map((c) => [c.id, c.repo]),
    [['a', 'acme/web']],
  );
});

test("F9.1: the rail keeps one repo's items together when two repos have the same issue number", () => {
  const lanes = buildAllLanes([web(), api({ features: [feature({ issue: 7 })] })], []);
  assert.deepEqual(
    railOrder(lanes).map((l) => l.repo),
    ['acme/api', 'acme/web'],
  );
});

test('F9.1: lane anchors differ for repos that differ only where the slash falls', () => {
  assert.notEqual(laneId('a/b--c', 1), laneId('a--b/c', 1));
});

const verifyGate = (over: Partial<Gate> = {}): Gate => ({
  stage: 'verify',
  pr: null,
  version: '41@2026-12-12T10:00:00Z',
  doc_path: null,
  card: 'v1',
  worktree: 'ok',
  approved: false,
  report: 'https://github.com/acme/app/issues/7#issuecomment-41',
  ...over,
});

test('F6.6: a verifying lane shows the verify node after the plan gate, current', () => {
  const [lane] = buildLanes(snap([feature({ stage: 'verify', waiting_on: 'a card' })]), []);
  assert.deepEqual(
    lane.nodes.map((n) => [n.label, n.state]),
    [
      ['request', 'done'],
      ['spec', 'done'],
      ['spec gate', 'done'],
      ['plan', 'done'],
      ['plan gate', 'done'],
      ['verify', 'current'],
      ['verify gate', 'todo'],
    ],
  );
});

test('F6.6: at the report the lane stands at the verify gate, a stop of its own that opens the verify card', () => {
  const verify: CardRef = { ...card('v1', 7, 'completed'), stage: 'verify' };
  const [lane] = buildLanes(snap([feature({ stage: 'verify_gate', waiting_on: 'you', gate: verifyGate() })]), [verify]);
  const gate = lane.nodes.at(-1);
  assert.deepEqual([gate?.label, gate?.state, gate?.gate, gate?.cardId], ['verify gate', 'current', true, 'v1']);
  assert.equal(lane.nodes.at(-2)?.state, 'done');
  assert.equal(stageLabel('verify_gate'), 'verify gate');
  assert.equal(lane.waitingOn, 'you');
});

test('F6.6: before verification the lane draws no verify node', () => {
  const [lane] = buildLanes(snap([feature({ stage: 'build', waiting_on: 'a slice' })]), []);
  assert.ok(!lane.nodes.some((n) => n.stage.startsWith('verify')));
});

test('F4a.3: Read report opens the report comment on GitHub, never a file', () => {
  assert.equal(reportLink(verifyGate(), 'acme/app', 7), 'https://github.com/acme/app/issues/7#issuecomment-41');
  assert.equal(readState(verifyGate()).kind, 'none');
  // Only a comment on this feature's issue, of this repo, is a link.
  assert.equal(
    reportLink(verifyGate({ report: 'https://github.com/acme/app/issues/8#issuecomment-41' }), 'acme/app', 7),
    null,
  );
  assert.equal(reportLink(verifyGate({ report: 'javascript:alert(1)' }), 'acme/app', 7), null);
  // GitHub may spell the repo in another case than the clone's origin.
  const other = 'https://github.com/Acme/App/issues/7#issuecomment-41';
  assert.equal(reportLink(verifyGate({ report: other }), 'acme/app', 7), other);
  assert.equal(reportLink(verifyGate({ report: null }), 'acme/app', 7), null);
  assert.equal(reportLink(gate({ stage: 'spec' }), 'acme/app', 7), null);
});

test('F4a.3: the verify gate approves the report', () => {
  assert.equal(gateNoun(verifyGate()), 'report');
  assert.equal(gateNoun(gate({ stage: 'spec' })), 'spec');
  assert.equal(gateNoun(gate({ stage: 'plan' })), 'plan');
});

// Slice 11: the sidebar and New request.
const at = (repo: string, polled_at: number, features: Feature[] = []): Snapshot => ({
  repo,
  polled_at,
  interval_secs: 60,
  features,
});

test('F13.1: one Factories row per snapshot, by repo name, with its poll state and what waits on you', () => {
  const rows = factoryRows(
    [
      at('acme/web', 100_000, [feature({ issue: 1, waiting_on: 'you' }), feature({ issue: 2, waiting_on: 'you' })]),
      at('acme/api', 100_000 - 4 * 60_000, [feature({ issue: 3, waiting_on: 'a card' })]),
    ],
    100_000,
  );
  assert.deepEqual(
    rows.map((r) => [r.repo, r.poll.kind, r.waiting, r.status]),
    [
      ['acme/api', 'stale', 0, 'backlog'],
      ['acme/web', 'fresh', 2, 'needs_input'],
    ],
  );
  assert.deepEqual(factoryRows([at('acme/app', 1, [feature()])], 1)[0].status, 'in_progress');
  assert.deepEqual(factoryRows([], 1), []);
});

test('F13.2: clicking a row focuses its factory; clicking the focused one again shows all', () => {
  assert.equal(toggleFocus(null, 'acme/web'), 'acme/web');
  assert.equal(toggleFocus('acme/api', 'acme/web'), 'acme/web');
  assert.equal(toggleFocus('acme/web', 'acme/web'), null);
});

test('F13.3: with a factory focused, Needs you first lists only its features, waiting on you first', () => {
  const all = [
    at('acme/web', 1, [feature({ issue: 4, waiting_on: 'a card' }), feature({ issue: 9, waiting_on: 'you' })]),
    at('acme/api', 1, [feature({ issue: 1, waiting_on: 'you' })]),
  ];
  const focused = railFor(repoGroups(all, [], 1, 'acme/web'));
  assert.deepEqual(
    focused.map((l) => `${l.repo}#${l.issue}`),
    ['acme/web#9', 'acme/web#4'],
  );
  const every = railFor(repoGroups(all, [], 1, null));
  assert.deepEqual(
    every.map((l) => `${l.repo}#${l.issue}`),
    ['acme/api#1', 'acme/web#9', 'acme/web#4'],
  );
});

test('F12.1: the form picks the focused factory, else the first by name; none without a snapshot', () => {
  assert.equal(requestRepo(['acme/api', 'acme/web'], 'acme/web'), 'acme/web');
  assert.equal(requestRepo(['acme/web', 'acme/api'], null), 'acme/api');
  assert.equal(requestRepo(['acme/api'], 'gone/repo'), 'acme/api');
  assert.equal(requestRepo([], null), null);
});

test('F12.1, F12.3: Create waits for a title and a description, within the daemon’s limits', () => {
  assert.equal(requestProblem('Dark mode', 'Please'), null);
  assert.equal(requestProblem('  ', 'Please'), 'a title is required');
  assert.equal(requestProblem('Dark mode', ' \n'), 'a description is required');
  // The daemon's limits, as the spec states them: 256 characters, 16 KB of bytes.
  assert.equal(REQUEST_TITLE_LIMIT, 256);
  assert.equal(REQUEST_BODY_LIMIT, 16384);
  assert.equal(requestProblem('é'.repeat(256), 'x'), null);
  assert.equal(requestProblem('t'.repeat(257), 'x'), 'the title is over 256 characters');
  assert.equal(requestProblem('Dark\nmode', 'x'), 'the title must be one line of text');
  assert.equal(requestProblem('x', 'b'.repeat(16384)), null);
  assert.equal(requestProblem('x', 'b'.repeat(16385)), 'the description is over 16 KB');
  // 16 KB of bytes, not characters: a multi-byte description runs out sooner.
  assert.equal(requestProblem('x', 'é'.repeat(8193)), 'the description is over 16 KB');
  for (const c of ['\t', '\r', '\u007f', '\u0085', '\u2028', '\u2029', '\u202e', '\u2066', '\u200f']) {
    assert.equal(requestProblem(`Dark${c}mode`, 'x'), 'the title must be one line of text', JSON.stringify(c));
  }
});

test('F12.2: the sidebar names the new issue; a refusal is the daemon’s or gh’s own words', () => {
  assert.equal(
    requestNote('https://github.com/acme/app/issues/12', 'acme/app'),
    'Requested #12 in acme/app: the factory starts it on its next poll',
  );
  assert.equal(requestNote('not a url', 'acme/app'), 'Requested in acme/app: the factory starts it on its next poll');
  assert.equal(requestFailure(502, 'HTTP 403: Resource not accessible\n'), 'HTTP 403: Resource not accessible');
  assert.equal(requestFailure(400, ''), 'request failed (400)');
});

test('F12.1: a limit is named as soon as it is passed, even while the other field is blank; a blank field is not', () => {
  assert.equal(requestHint('t'.repeat(257), ''), 'the title is over 256 characters');
  assert.equal(requestHint('', 'b'.repeat(16385)), 'the description is over 16 KB');
  assert.equal(requestHint('', ''), null);
  assert.equal(requestHint('Dark mode', ''), null);
  assert.equal(requestHint('Dark mode', 'Please'), null);
});

test('F12.2: a request to a factory that has stopped polling says it waits for the loop', () => {
  assert.equal(
    requestNote('https://github.com/acme/app/issues/12', 'acme/app', true),
    'Requested #12 in acme/app: its factory is not polling; it starts once `tabsh factory` runs there again',
  );
});

test('images F2.5: an issue filed with some images not uploaded says to check the issue', () => {
  const url = 'https://github.com/acme/app/issues/12';
  const want = 'Requested #12 in acme/app. Some images may not have uploaded: check the issue.';
  assert.equal(requestNote(url, 'acme/app', false, null, true), want);
  // Whatever the factory's state: the issue is what to check.
  assert.equal(requestNote(url, 'acme/app', true, null, true), want);
  assert.equal(
    requestNote('not a url', 'acme/app', false, null, true),
    'Requested in acme/app. Some images may not have uploaded: check the issue.',
  );
});

// Autostart slice 1 (#482): Add repo and the repo rows.
const added = (repo: string, state: AddedRepo['state'], reason?: string): AddedRepo => ({
  repo,
  path: `/data/repos/${repo}`,
  state,
  ...(reason ? { reason } : {}),
});

test('F1.1: the dialog filters by name, marks added repos, and says when the list was cut', () => {
  const list = [
    { repo: 'acme/app', private: false },
    { repo: 'acme/lib', private: true },
    { repo: 'other/App-Two', private: false },
  ];
  assert.deepEqual(pickRows(list, ['acme/lib'], ''), [
    { repo: 'acme/app', private: false, added: false },
    { repo: 'acme/lib', private: true, added: true },
    { repo: 'other/App-Two', private: false, added: false },
  ]);
  assert.deepEqual(
    pickRows(list, [], '  app ').map((r) => r.repo),
    ['acme/app', 'other/App-Two'],
    'any part of the name, without regard to case',
  );
  assert.deepEqual(pickRows(list, [], 'zzz'), []);
  assert.equal(listNote(true), 'Showing the first 1000 repos.');
  assert.equal(listNote(false), null);
});

test('F1.3: all ten labels found says so and enables Add, creating none', () => {
  assert.deepEqual(addTarget('acme/app', []), {
    missing: [],
    text: 'All labels exist on acme/app.',
    button: 'Add',
    create: false,
  });
  assert.equal(labelsText('acme/app', []), 'All labels exist on acme/app.');
});

test('F1.4: missing labels are named, tabsh says it will create them, and the button says so', () => {
  const lacks = addTarget('acme/app', ['tabsh:factory:ready', 'tabsh:factory:blocked']);
  assert.deepEqual(lacks, {
    missing: ['tabsh:factory:ready', 'tabsh:factory:blocked'],
    text: 'tabsh will create these on acme/app.',
    button: 'Create labels and add',
    create: true,
  });
});

test('F1.2: a list gh could not read shows its words and says to run gh auth login', () => {
  const said = 'To get started with GitHub CLI, please run:  gh auth login\n';
  assert.deepEqual(listFailure(said, 502), {
    message: 'To get started with GitHub CLI, please run:  gh auth login',
    hint: 'Run gh auth login in a terminal, then open Add repo again.',
  });
  // No `gh` at all, or no words from it: still a message, and the same way out.
  assert.deepEqual(listFailure('  ', 502), {
    message: 'gh could not list your repos.',
    hint: 'Run gh auth login in a terminal, then open Add repo again.',
  });
});

test("F1.2: a failure that is not gh's (no daemon, a refusal) shows its words and no sign-in hint", () => {
  assert.deepEqual(listFailure('could not reach the daemon', null), {
    message: 'could not reach the daemon',
    hint: null,
  });
  assert.equal(listFailure('a browser Origin is required', 403).hint, null);
});

test("F4.1: the envelope's repos, or none from a daemon without them", () => {
  assert.deepEqual(addedOf({ now: 1, snapshots: [], repos: [added('acme/app', 'running')] }), [
    added('acme/app', 'running'),
  ]);
  assert.deepEqual(addedOf({ now: 1, snapshots: [] }), []);
  assert.deepEqual(addedOf(null), []);
});

test('F4.2: one row per added repo or snapshot, by name, with its state, reason and poll', () => {
  const now = 100_000;
  const rows = factoryRows(
    [
      at('acme/both', now, [feature({ waiting_on: 'you' })]),
      at('acme/hand', now - 4 * 60_000),
      at('acme/held', now),
      at('acme/old', now - 4 * 60_000),
    ],
    now,
    [
      added('acme/old', 'running'),
      added('acme/cloning', 'cloning'),
      added('acme/both', 'running'),
      added('acme/held', 'stopped', 'another tabsh factory already runs for acme/held (pid 7)'),
      added('acme/failed', 'clone_failed', 'GraphQL: Could not resolve'),
    ],
  );
  assert.deepEqual(
    rows.map((r) => [r.repo, r.state, r.poll.kind, r.retry]),
    [
      ['acme/both', 'running', 'fresh', false],
      ['acme/cloning', 'cloning', 'none', false],
      ['acme/failed', 'clone failed: GraphQL: Could not resolve', 'none', true],
      ['acme/hand', null, 'stale', false],
      ['acme/held', 'stopped: another tabsh factory already runs for acme/held (pid 7)', 'fresh', false],
      ['acme/old', 'running', 'stale', false],
    ],
  );
  // A hand-run repo that isn't added shows as before: its snapshot's poll and waiting count, no state.
  const hand = rows.find((r) => r.repo === 'acme/hand');
  assert.equal(hand?.status, 'backlog');
  assert.equal(rows.find((r) => r.repo === 'acme/both')?.waiting, 1);
  assert.deepEqual(factoryRows([], now, []), []);
});

test('F4.4: with no repo added and no snapshot, the list says to add one', () => {
  assert.equal(EMPTY_FACTORIES, 'No factory yet. Add a repo to start one.');
});

test('F1.1: only the newest open of the dialog may show its list', () => {
  const open = latestOnly();
  const first = open();
  assert.equal(first(), true);
  const second = open();
  assert.equal(first(), false, 'an earlier open is dropped');
  assert.equal(second(), true);
  const other = latestOnly()();
  assert.equal(second(), true, 'another sequence is its own');
  assert.equal(other(), true);
});

// Slice 2 (#483): a stopped loop's row and the request note.
test('F2.4: a stopped row says when its loop tries again; any other state has no retry time', () => {
  const now = 100_000;
  const stopped: AddedRepo = { ...added('acme/app', 'stopped', 'killed by signal 9'), retry_at: now + 10_000 };
  const rows = factoryRows([], now, [stopped, { ...added('acme/web', 'running'), retry_at: now + 5_000 }]);
  assert.deepEqual(
    rows.map((r) => [r.repo, r.state, r.retryAt]),
    [
      ['acme/app', 'stopped: killed by signal 9', now + 10_000],
      ['acme/web', 'running', null],
    ],
  );
  assert.equal(factoryRows([at('acme/hand', now)], now)[0].retryAt, null);
});

test('F4.5: a request to an added repo whose snapshot is stale names the row’s state', () => {
  const url = 'https://github.com/acme/app/issues/12';
  const held = 'another tabsh factory already runs for acme/app (pid 7)';
  assert.equal(
    requestNote(url, 'acme/app', true, added('acme/app', 'stopped', held)),
    `Requested #12 in acme/app: its factory is stopped: ${held}`,
  );
  assert.equal(
    requestNote(url, 'acme/app', true, added('acme/app', 'clone_failed', 'no clone at /data/repos/acme/app')),
    'Requested #12 in acme/app: its factory is clone failed: no clone at /data/repos/acme/app',
  );
  assert.equal(
    requestNote(url, 'acme/app', true, added('acme/app', 'cloning')),
    'Requested #12 in acme/app: its factory is cloning',
  );
  assert.equal(
    requestNote(url, 'acme/app', true, added('acme/app', 'running')),
    'Requested #12 in acme/app: its factory is running',
  );
  // A fresh snapshot: the factory takes it on its next poll, whatever the row says.
  assert.equal(
    requestNote(url, 'acme/app', false, added('acme/app', 'stopped', held)),
    'Requested #12 in acme/app: the factory starts it on its next poll',
  );
  // A hand-run repo that isn't added keeps today's note.
  assert.equal(
    requestNote(url, 'acme/app', true, null),
    'Requested #12 in acme/app: its factory is not polling; it starts once `tabsh factory` runs there again',
  );
});

// Autostart slice 4 (#485): Remove.
test("F4.3: buttons only on an added repo's row: Retry when its clone failed, Remove in every state", () => {
  const now = 100_000;
  const rows = factoryRows([at('acme/hand', now), at('acme/run', now)], now, [
    added('acme/cln', 'cloning'),
    added('acme/fail', 'clone_failed', 'boom'),
    added('acme/run', 'running'),
    added('acme/stop', 'stopped', 'gh not found'),
  ]);
  assert.deepEqual(
    rows.map((r) => [r.repo, r.retry, r.remove]),
    [
      ['acme/cln', false, true],
      ['acme/fail', true, true],
      ['acme/hand', false, false],
      ['acme/run', false, true],
      ['acme/stop', false, true],
    ],
  );
  // Remove's question names the clone it keeps.
  assert.equal(rows.find((r) => r.repo === 'acme/run')?.path, '/data/repos/acme/run');
  assert.equal(rows.find((r) => r.repo === 'acme/hand')?.path, null);
});

test('F3.1: Remove asks first, naming the repo and the clone that stays', () => {
  assert.equal(
    removeQuestion('acme/app', '/Users/me/.tabsh/repos/acme/app'),
    'Stop the factory for acme/app? Its clone at /Users/me/.tabsh/repos/acme/app stays on disk.',
  );
});

test('F1.3: pasted or dropped files keep PNG, JPEG, GIF and WebP, in order, and leave out the rest', () => {
  const f = (name: string, type: string) => ({ name, type });
  const files = [
    f('a.png', 'image/png'),
    f('logo.svg', 'image/svg+xml'),
    f('b.jpg', 'image/jpeg'),
    f('spec.pdf', 'application/pdf'),
    f('c.gif', 'image/gif'),
    f('phone.heic', 'image/heic'),
    f('d.webp', 'image/webp'),
    // By type, not by name.
    f('renamed.png', 'image/svg+xml'),
  ];
  const { kept, left } = requestImages(files);
  assert.deepEqual(
    kept.map((x) => x.name),
    ['a.png', 'b.jpg', 'c.gif', 'd.webp'],
  );
  assert.deepEqual(
    left.map((x) => x.name),
    ['logo.svg', 'spec.pdf', 'phone.heic', 'renamed.png'],
  );
});

test('F1.5: each image limit is named one past it, and null at it', () => {
  const MB = 1024 * 1024;
  const img = (name: string, size: number) => ({ name, size });
  const small = (n: number) => Array.from({ length: n }, (_, i) => img(`s${i}.png`, 1));
  assert.equal(imageProblem([]), null);
  assert.equal(imageProblem(small(5)), null);
  assert.equal(imageProblem(small(6)), 'at most 5 images');
  assert.equal(imageProblem([img('a.png', 5 * MB)]), null);
  assert.equal(imageProblem([img('a.png', 1), img('big shot.png', 5 * MB + 1)]), 'big shot.png is over 5 MB');
  assert.equal(imageProblem([img('a.png', 5 * MB), img('b.png', 5 * MB)]), null);
  assert.equal(
    imageProblem([img('a.png', 5 * MB), img('b.png', 5 * MB), img('c.png', 1)]),
    'the images are over 10 MB in total',
  );
});
