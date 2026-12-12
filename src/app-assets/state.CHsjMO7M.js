import { i as daemonFetch } from "./client.Cm1aOBo6.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { o as go } from "./hugeicons.ChDgbBeh.js";
// src/app/factory/model.ts
/** A slice's states, in the order the counts name them. */
var SLICE_STATES = [
	"merged",
	"in_review",
	"building",
	"ready",
	"waiting",
	"blocked"
];
/** A slice state as the view names it. */
var SLICE_NAMES = {
	merged: "merged",
	in_review: "in review",
	building: "building",
	ready: "ready",
	waiting: "waiting",
	blocked: "blocked"
};
/** The snapshots an answer holds: its list, else the one older daemons sent, else none. */
var snapshotsOf = (e) => e?.snapshots ?? (e?.snapshot ? [e.snapshot] : []);
/** Whether the row offers Read, and why not when it does not. */
var readState = (g) => {
	if (!g.doc_path) return { kind: "none" };
	if (g.worktree === "behind") return { kind: "behind" };
	if (g.worktree === "missing" || !g.card) return { kind: "missing" };
	return {
		kind: "read",
		card: g.card,
		path: g.doc_path
	};
};
/** The document changed after the page opened it (F7.5): the snapshot's version is not the one shown. */
var changedSince = (shown, g) => shown !== void 0 && g !== null && g.version !== "" && g.version !== shown;
/** The stages a lane draws as nodes: the ones up to the plan gate, and once verifying, the verify stops (F6.6). */
var SHOWN = [
	"request",
	"spec",
	"spec_gate",
	"plan",
	"plan_gate"
];
var VERIFY = ["verify", "verify_gate"];
var LABELS = {
	request: "request",
	spec: "spec",
	spec_gate: "spec gate",
	plan: "plan",
	plan_gate: "plan gate",
	build: "build",
	verify: "verify",
	verify_gate: "verify gate"
};
/** A stage as the view names it; the gates are stops of their own. */
var stageLabel = (stage) => LABELS[stage] ?? stage;
var nodesFor = (stage) => {
	const shown = VERIFY.includes(stage) ? [...SHOWN, ...VERIFY] : SHOWN;
	const at = shown.indexOf(stage);
	return shown.map((s, i) => ({
		stage: s,
		label: stageLabel(s),
		gate: s.endsWith("_gate"),
		state: at < 0 || i < at ? "done" : i === at ? "current" : "todo",
		cardId: null,
		cardName: null,
		cardAt: null
	}));
};
/** The card stage a lane stage opens: a gate stands on its stage's PR, so it opens that stage's card. */
var cardStage = (stage) => stage === "request" ? null : stage.replace(/_gate$/, "");
var newest = (cards) => cards.reduce((a, c) => !a || c.statusAt >= a.statusAt ? c : a, void 0);
var sliceRows = (f, cards) => [...f.slices].sort((a, b) => a.issue - b.issue).map((x) => ({
	...x,
	prNumber: prNumber(x.pr),
	cardId: newest(cards.filter((c) => c.issue === x.issue && c.stage === "build"))?.id ?? null
}));
var sliceCounts = (rows) => Object.fromEntries(SLICE_STATES.map((s) => [s, rows.filter((r) => r.state === s).length]));
/** The build's stage: `in review` when every open slice is in review (and one is open), else `build`. */
var buildStage = (f, rows) => {
	if (f.stage !== "build") return null;
	const open = rows.filter((r) => r.state !== "merged");
	return open.length > 0 && open.every((r) => r.state === "in_review") ? "in review" : "build";
};
/** One lane for each feature: its cards are those of this repo's feature or of one of its slices. */
var buildLanes = (s, cards) => s.features.map((f) => {
	const issues = /* @__PURE__ */ new Set([f.issue, ...f.slices.map((x) => x.issue)]);
	const mine = cards.filter((c) => c.repo === s.repo && issues.has(c.issue));
	const nodes = nodesFor(f.stage).map((n) => {
		const want = cardStage(n.stage);
		const c = want ? newest(mine.filter((x) => x.stage === want)) : void 0;
		return {
			...n,
			cardId: c?.id ?? null,
			cardName: c?.name ?? null,
			cardAt: c?.statusAt ?? null
		};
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
		openId: (nodes.find((n) => n.state === "current")?.cardId ?? newest(mine)?.id) || null,
		cards: mine,
		pr: f.gate?.pr ?? null,
		gate: f.gate,
		repo: s.repo,
		status: f.waiting_on === "you" ? "needs_input" : f.waiting_on === "blocked" ? "backlog" : "in_progress",
		updatedAt: mine.reduce((t, c) => Math.max(t, c.statusAt), 0) || Math.floor(s.polled_at / 1e3),
		prNumber: prNumber(f.gate?.pr ?? null)
	};
});
/** The lanes of every repo's snapshot, in the order given. */
var buildAllLanes = (all, cards) => all.flatMap((s) => buildLanes(s, cards));
/**
* One group for each repo, by repo name; `only` (a repo, or null for All) keeps one. A repo
* the snapshots no longer hold reads as All, so a filter never strands an empty view.
*/
var repoGroups = (all, cards, now, only) => {
	const keep = only !== null && all.some((s) => s.repo === only) ? only : null;
	return all.filter((s) => keep === null || s.repo === keep).sort((a, b) => a.repo.localeCompare(b.repo)).map((s) => ({
		repo: s.repo,
		lanes: buildLanes(s, cards),
		poll: pollState(s, now)
	}));
};
/** The snapshot polled last: the top bar follows it, so one stopped factory marks only its own repo. */
var newestSnapshot = (all) => all.reduce((a, s) => !a || s.polled_at > a.polled_at ? s : a, null);
/** A lane's anchor on the page: repo and issue, since an issue number is only one repo's. */
var laneId = (repo, issue) => `factory-lane-${repo.indexOf("/")}-${repo.replace("/", "-")}-${issue}`;
var RAIL = [
	"you",
	"blocked",
	"a card",
	"a slice"
];
/** What needs the developer first: waiting on you, then blocked, then the rest, each by issue. */
var railOrder = (lanes) => [...lanes].sort((a, b) => RAIL.indexOf(a.waitingOn) - RAIL.indexOf(b.waitingOn) || a.issue - b.issue || a.repo.localeCompare(b.repo));
/** A snapshot is stale once it is older than 3 poll intervals. */
var pollState = (s, now) => !s ? { kind: "none" } : {
	kind: now - s.polled_at > 3 * s.interval_secs * 1e3 ? "stale" : "fresh",
	polledAt: s.polled_at
};
/** The count on the board's toggle: the features waiting on the developer. */
var waitingCount = (lanes) => lanes.filter((l) => l.waitingOn === "you").length;
/** The factory's cards among a page's cards: those that serve an issue. A manual card serves none. */
var factoryCards = (cards) => cards.flatMap((c) => c.factoryIssue === null || c.factoryRepo === null ? [] : [{
	id: c.id,
	name: c.name,
	status: c.status,
	statusAt: c.statusAt,
	issue: c.factoryIssue,
	stage: c.factoryStage,
	repo: c.factoryRepo
}]);
/** Seconds until the loop's next poll; once past, how long it is overdue (never negative). */
var nextPoll = (s, nowMs) => {
	if (!s) return null;
	const left = s.polled_at + s.interval_secs * 1e3 - nowMs;
	return left >= 0 ? {
		kind: "counting",
		secs: Math.ceil(left / 1e3)
	} : {
		kind: "overdue",
		secs: Math.floor(-left / 1e3)
	};
};
/** The number of a PR URL (`.../pull/<n>`), or null. */
var prNumber = (url) => {
	const m = url?.match(/\/pull\/(\d+)$/);
	return m ? Number(m[1]) : null;
};
/** The cards a factory card made (`tabsh new` from its terminal): the factory's, serving no issue. */
var otherCards = (cards) => cards.filter((c) => c.factoryRepo !== null && c.factoryIssue === null).map(({ id, name, status, statusAt }) => ({
	id,
	name,
	status,
	statusAt
}));
/** What the gate row offers for Approve (F8.2): the button on a gate not yet approved. */
var approveOffer = (g) => g.approved ? "approved" : g.version === "" ? "none" : "ready";
/** The confirm question (F8.1). */
var approveQuestion = (g, issue) => `Approve the ${g.stage === "verify" ? "verify report" : g.stage} for #${issue}?`;
/** What a gate's buttons call its document: the verify gate's is the report. */
var gateNoun = (g) => g.stage === "verify" ? "report" : g.stage;
/** Read report's link (F4a.3): the verify gate's report comment, rendered by GitHub. Nothing else is a link. */
var reportLink = (g, repo, issue) => {
	const prefix = `https://github.com/${repo}/issues/${issue}#issuecomment-`.toLowerCase();
	const url = g.report ?? "";
	const ok = url.slice(0, prefix.length).toLowerCase() === prefix && /^\d{1,20}$/.test(url.slice(prefix.length));
	return g.stage === "verify" && ok ? url : null;
};
/** What the row says after the daemon answered (F8.1, F8.3, F8.4): the daemon's or gh's own words on a refusal. */
var approveNote = (status, text) => {
	if (status >= 200 && status < 300) return "approved: next stage starts within a minute";
	return text.trim() || `approve failed (${status})`;
};
/** The version Approve sends (F8.3): the one the page showed when it opened the document, else the gate's own. */
var approveVersion = (shown, g) => shown ?? g.version;
/** One row per snapshot, by repo name. */
var factoryRows = (all, now) => [...all].sort((a, b) => a.repo.localeCompare(b.repo)).map((s) => {
	const poll = pollState(s, now);
	const waiting = s.features.filter((f) => f.waiting_on === "you").length;
	return {
		repo: s.repo,
		poll,
		waiting,
		status: waiting > 0 ? "needs_input" : poll.kind === "stale" ? "backlog" : "in_progress"
	};
});
/** A Factories row's click (F13.2): it focuses its repo, or, already focused, shows all (null). */
var toggleFocus = (focus, repo) => focus === repo ? null : repo;
/** What "Needs you first" lists (F13.3): the lanes of the groups on show, waiting on you first. */
var railFor = (groups) => railOrder(groups.flatMap((g) => g.lanes));
/** The repo New request starts on (F12.1): the focused factory, else the first by name; null with none. */
var requestRepo = (repos, focus) => focus !== null && repos.includes(focus) ? focus : [...repos].sort((a, b) => a.localeCompare(b))[0] ?? null;
/** Why Create is not offered yet, in the daemon's words (F12.1, F12.3); null when the form may be sent. */
var requestProblem = (title, body) => {
	if (!title.trim()) return "a title is required";
	if ([...title].length > 256) return "the title is over 256 characters";
	if (/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069]/.test(title)) return "the title must be one line of text";
	if (!body.trim()) return "a description is required";
	if (new TextEncoder().encode(body).length > 16384) return "the description is over 16 KB";
	return null;
};
/** What the form names under its fields: a passed limit, never a field still blank (Create says that). */
var requestHint = (title, body) => {
	return requestProblem(title.trim() ? title : "x", body.trim() ? body : "x");
};
/** What the sidebar says once the issue exists (F12.2); a stopped factory (a stale snapshot) takes it later. */
var requestNote = (url, repo, stale = false) => {
	const n = url.match(/\/issues\/(\d+)$/)?.[1];
	const what = `Requested ${n ? `#${n} ` : ""}in ${repo}`;
	return stale ? `${what}: its factory is not polling; it starts once \`tabsh factory\` runs there again` : `${what}: the factory starts it on its next poll`;
};
/** What the form says on a refusal: the daemon's or `gh`'s own words (F12.2). */
var requestFailure = (status, text) => text.trim() || `request failed (${status})`;
// src/app/factory/state.ts
var [envelope, setEnvelope] = syncSignal(null);
/** The repo the top bar shows, or null for All. */
var [repoFilter, setRepoFilter] = syncSignal(null);
/** Every repo's snapshot, in the daemon's order. */
var snapshots = () => snapshotsOf(envelope());
/** When this page (its own clock) received the envelope: the countdown runs on from the daemon's `now`. */
var [receivedAt, setReceivedAt] = syncSignal(0);
/** Reads the snapshot. A daemon that doesn't know the route, or can't be reached, leaves the last one. */
async function refreshFactory() {
	const res = await daemonFetch("/api/factory").catch(() => null);
	if (!res?.ok) return;
	const body = await res.json().catch(() => null);
	if (body && typeof body.now === "number") {
		setReceivedAt(Date.now());
		setEnvelope(body);
	}
}
var REFRESH_MS = 5e3;
function initFactory() {
	refreshFactory();
	setInterval(() => void refreshFactory(), REFRESH_MS);
}
/** The version of each gate's document the page last opened, by `repo#issue:stage` (F7.5). */
var [shownVersions, setShownVersions] = syncSignal({});
var gateKey = (repo, issue, stage) => `${repo}#${issue}:${stage}`;
/** Opens a gate's document in its card's file pane, and remembers the version it showed. Writes nothing to GitHub (F7.4). */
function readDocument(key, version, read) {
	setShownVersions({
		...shownVersions(),
		[key]: version
	});
	go({
		tab: read.card,
		drawer: true,
		file: read.path
	});
}
/** Remembers the report version the page sent the developer to read on GitHub, so Approve is of that one (F4a.4, F8.3). */
function readReport(key, version) {
	setShownVersions({
		...shownVersions(),
		[key]: version
	});
}
/** What each gate's Approve last said, by `repo#issue:stage`. */
var [approveNotes, setApproveNotes] = syncSignal({});
/** Asks the daemon to add the approved label (F8.1). `version` is the one the page showed; the daemon refuses a changed one (F8.3). */
async function approveGate(key, repo, issue, version) {
	const res = await daemonFetch("/api/factory/approve", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			repo,
			issue,
			version
		})
	}).catch(() => null);
	const note = res ? approveNote(res.status, await res.text().catch(() => "")) : "could not reach the daemon";
	setApproveNotes({
		...approveNotes(),
		[key]: note
	});
	if (res?.ok) refreshFactory();
}
/** Whether the sidebar is shown on a narrow window, where it folds behind its toggle (F13.5). */
var [sidebarOpen, setSidebarOpen] = syncSignal(false);
/** New request's dialog (F12): open or not, and the repo it starts on. */
var [requestOpen, setRequestOpen] = syncSignal(false);
var [requestPick, setRequestPick] = syncSignal(null);
/** What the sidebar says after the last request was filed. */
var [requestDone, setRequestDone] = syncSignal(null);
/** Opens New request on the focused factory, else the first (F12.1). */
function openRequest() {
	setRequestPick(requestRepo(snapshots().map((s) => s.repo), repoFilter()));
	setRequestDone(null);
	setRequestOpen(true);
}
/**
* Asks the daemon to file the request issue (F12.2). Answers null once it exists (the sidebar
* then names it), else the daemon's or `gh`'s own words for the form to show.
*/
async function sendRequest(repo, title, body) {
	const res = await daemonFetch("/api/factory/request", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			repo,
			title,
			body
		})
	}).catch(() => null);
	if (!res) return "could not reach the daemon";
	const text = await res.text().catch(() => "");
	if (!res.ok) return requestFailure(res.status, text);
	let url = "";
	try {
		url = String(JSON.parse(text).url ?? "");
	} catch {}
	const env = envelope();
	const stale = pollState(snapshots().find((s) => s.repo === repo) ?? null, env?.now ?? 0).kind === "stale";
	setRequestDone(requestNote(url, repo, stale));
	refreshFactory();
	return null;
}
export { factoryRows as A, reportLink as B, SLICE_STATES as C, buildAllLanes as D, approveVersion as E, otherCards as F, requestProblem as H, pollState as I, railFor as L, laneId as M, newestSnapshot as N, changedSince as O, nextPoll as P, readState as R, SLICE_NAMES as S, approveQuestion as T, toggleFocus as U, requestHint as V, waitingCount as W, setRequestPick as _, initFactory as a, sidebarOpen as b, readReport as c, requestDone as d, requestOpen as f, setRequestOpen as g, setRepoFilter as h, gateKey as i, gateNoun as j, factoryCards as k, receivedAt as l, sendRequest as m, approveNotes as n, openRequest as o, requestPick as p, envelope as r, readDocument as s, approveGate as t, repoFilter as u, setSidebarOpen as v, approveOffer as w, snapshots as x, shownVersions as y, repoGroups as z };
