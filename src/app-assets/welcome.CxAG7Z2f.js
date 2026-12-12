const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/view.ONjmSkgQ.js","_astro/web.dev.CAipSST6.js","_astro/solid.dev.0vK90Kku.js","_astro/listen.FyvB8rK1.js","_astro/listing.B5BUw87T.js","_astro/palette.DI32o78E.js","_astro/view.Cw6D_xa6.js","_astro/mic-button.DtENptzq.js","_astro/sync-signal.D-_mCEbV.js","_astro/icons.BdpmmxFN.js","_astro/preload-helper.ClfaHOv8.js","_astro/events.Dp1GUFqR.js","_astro/links.B9ZCdFKU.js","_astro/sides.rBkmav1O.js","_astro/client.xvWkeTBF.js","_astro/item.DhPrhSB0.js","_astro/card-menu.yengjMcu.js","_astro/api.BppvIBa4.js","_astro/kbd.Bva3uNBf.js","_astro/command.BGZSIqT4.js","_astro/typeahead.Bl39W1wq.js","_astro/announce.B_Sop5rY.js","_astro/textarea.Cf8Ytsbr.js","_astro/dialog.DL8MwLfP.js","_astro/keyboard.X5ed_1sM.js","_astro/steps.COG1mOoM.js","_astro/description-md.9rEkHvTF.js","_astro/markdown.Ch7__fop.js","_astro/rolldown-runtime.nwr4M8im.js","_astro/ccount.Dkq8ZATN.js","_astro/diffs.DdPn_CId.js","_astro/appendItems.By-6x2Ca.js","_astro/lib.D6eivFBK.js","_astro/view.BYjGGPj8.js"])))=>i.map(i=>d[i]);
import { A as onCleanup, J as untrack, O as merge, U as getOwner, a as Show, c as createComponent, d as createMemo, k as omit, n as For, o as Switch, p as createRenderEffect, r as Match, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { C as setProperty, D as template, O as heldRead, S as setAttribute, _ as readShallow, c as className, d as effect, f as getNextElement, g as memo, h as insert, o as applyRef, p as getNextMarker, s as claimElement, t as Dynamic, v as ref, x as scope } from "./web.dev.CAipSST6.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { a as gateMode, d as watchUrl, i as daemonFetch, l as uploadFile, n as api, t as ApiError } from "./client.xvWkeTBF.js";
import { B as setPanelTerm, C as looked, Ct as onApply, E as newTabAt, Ft as matchesKey, H as setShownTurn, I as sessionList, J as openSession, K as TermHost, L as setPanelCovers, M as panelOpen, N as panelTerm, O as onActivate, Q as syncTerminalVisibility, R as setPanelFocused, Tt as saveSetting, U as store, Ut as applyCard, V as setPanelTurn, W as switchMode, X as setCtrlHeld, Z as sideSessions, _ as cycleTab, bt as current, d as clearBell, et as typeKey, g as closeSession, j as panelCovers, k as onScreen, m as active, q as ctrlHeld, u as later, v as findTerm, wt as onSaved, x as isChatCard, xt as keyHint, y as focusedTerm, z as setPanelOpenSignal } from "./card-menu.yengjMcu.js";
import { F as prsOf, K as prBadge, U as PR_BADGE, W as canCreatePr, i as modalOpen, m as focusAgentSurface, p as deliverAgentText } from "./mic-button.DtENptzq.js";
import { B as createChange, D as cva, E as cn, Ot as resolveSource, S as onPlace, T as buttonVariants, X as definePrimitive, _ as go, c as forgetFile, d as onFileEvents, dt as selects, f as openInPane, g as forward, k as createParts, m as back, mt as deriveFromOptions, n as icons, o as confirmClose, ot as onProps, s as dirtyFiles, ut as subscribe, v as here, w as Button, x as navigationType, xt as opensElsewhere, yt as buttonElement } from "./icons.BdpmmxFN.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { s as isRTL } from "./sides.rBkmav1O.js";
import { Ct as stepFor, St as scrollToShow, W as createRovingFocus, _t as idPart, bt as orientationOf, dt as bindTabStop, lt as animateIn, ut as animateOut, yt as moveIndex } from "./links.B9ZCdFKU.js";
import { n as itemIconPart, t as Textarea } from "./textarea.Cf8Ytsbr.js";
import { d as hiddenAttrs, p as live$1, u as bindFindable } from "./item.DhPrhSB0.js";
import { n as DropdownMenuContent, o as DropdownMenuSeparator, r as DropdownMenuItem, s as DropdownMenuTrigger, t as DropdownMenu } from "./dropdown-menu.BBteAC3g.js";
import { f as narrow, i as fileVersion } from "./api.BppvIBa4.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { c as rootName, f as shellQuote, i as folderOf, n as cdCommand, o as opensSearch, s as pastedPath, t as absolutePath, u as shown$2 } from "./listing.B5BUw87T.js";
import { a as layoutBox, i as directionBetween, n as SegmentedControlItem, r as bindIndicator, t as SegmentedControl } from "./segmented-control.Bm_oi1PC.js";
import { n as DialogContent, r as DialogTitle, t as Dialog } from "./dialog.DL8MwLfP.js";
import { n as creatingPr, t as createPr } from "./create-pr.BAb80sWL.js";
import { u as welcomeFromQuery } from "./steps.COG1mOoM.js";
// src/app/sound/chime.ts
var CHIMES = {
	ping: { notes: [[659.25, 0], [987.77, .14]] },
	arpeggio: { notes: [
		[523.25, 0],
		[659.25, .1],
		[783.99, .2],
		[1046.5, .3]
	] },
	ding: {
		notes: [[1567.98, 0]],
		fade: 1.4
	},
	pop: {
		notes: [[620, 0]],
		wave: "triangle",
		fade: .09
	},
	marimba: {
		notes: [
			[523.25, 0],
			[659.25, .1],
			[783.99, .2]
		],
		wave: "triangle",
		fade: .4
	},
	blip: {
		notes: [[990, 0], [990, .11]],
		wave: "square",
		fade: .07
	}
};
var audio = null;
function unlock() {
	audio ??= new AudioContext();
	if (audio.state !== "running") audio.resume().catch(() => {});
}
function note$1(ctx, out, chime, freq, at) {
	const fade = chime.fade ?? .9;
	const voices = chime.wave ? [[1, chime.wave === "square" ? .05 : .22]] : [[1, .22], [2, .06]];
	for (const [mult, level] of voices) {
		const osc = ctx.createOscillator();
		const gain = ctx.createGain();
		osc.type = chime.wave ?? "sine";
		osc.frequency.value = freq * mult;
		gain.gain.setValueAtTime(0, at);
		gain.gain.linearRampToValueAtTime(level, at + .008);
		gain.gain.exponentialRampToValueAtTime(1e-4, at + fade);
		osc.connect(gain).connect(out);
		osc.start(at);
		osc.stop(at + fade + .05);
	}
}
function previewChime(id) {
	const chime = CHIMES[id];
	if (!chime || !audio) return;
	if (audio.state !== "running") audio.resume().catch(() => {});
	const out = audio.createGain();
	out.gain.value = .8;
	out.connect(audio.destination);
	const t = audio.currentTime + .02;
	for (const [freq, after] of chime.notes) note$1(audio, out, chime, freq, t + after);
}
function playChime(status) {
	if (status === "needs_input") previewChime(current.saved.needsInputSound);
	else if (status === "completed") previewChime(current.saved.completedSound);
}
function initChime() {
	for (const type of ["pointerdown", "keydown"]) addEventListener(type, unlock, { capture: true });
}
// src/app/explorer/api.ts
async function fetchTree(f, session) {
	const res = await f(`/api/files/tree?session=${encodeURIComponent(session)}`);
	if (!res.ok) throw new Error(`GET /api/files/tree: ${res.status}`);
	return res.json();
}
// src/app/explorer/changes.ts
var isStrings = (v) => Array.isArray(v) && v.every((p) => typeof p === "string");
function parseChange(text) {
	let v;
	try {
		v = JSON.parse(text);
	} catch {
		return null;
	}
	if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
	const m = v;
	if (m.reset === true) return { reset: true };
	if (typeof m.root === "string" && m.root) return { root: m.root };
	if (m.add === void 0 && m.remove === void 0) return null;
	const add = m.add ?? [];
	const remove = m.remove ?? [];
	return isStrings(add) && isStrings(remove) ? {
		add,
		remove
	} : null;
}
var depth = (path) => path.split("/").length;
function applyChange(known, change) {
	if ("reset" in change || "root" in change) return { kind: "reset" };
	const ops = [];
	for (const path of [...change.remove].sort((a, b) => depth(a) - depth(b))) {
		const dir = `${path}/`;
		if (known.has(dir)) {
			for (const p of known) if (p.startsWith(dir)) known.delete(p);
			known.delete(dir);
			ops.push({
				type: "remove",
				path: dir,
				recursive: true
			});
		} else if (known.delete(path)) ops.push({
			type: "remove",
			path
		});
	}
	const add = (path) => {
		if (known.has(path)) return;
		known.add(path);
		ops.push({
			type: "add",
			path
		});
	};
	for (const path of [...change.add].sort()) {
		const parts = path.split("/");
		for (let i = 1; i < parts.length; i++) add(`${parts.slice(0, i).join("/")}/`);
		add(path);
	}
	return {
		kind: "ops",
		ops
	};
}
function onMessage(live, change) {
	if ("root" in change) {
		live.known = null;
		live.settling = true;
		return { kind: "reset" };
	}
	if (live.settling) return { kind: "ignore" };
	if (!live.known) return { kind: "reset" };
	return applyChange(live.known, change);
}
// src/app/explorer/socket.ts
var FIRST_RETRY_MS = 1e3;
var LAST_RETRY_MS = 15e3;
function watchFiles(session, onOpen, onChange) {
	let ws = null;
	let timer;
	let delay = FIRST_RETRY_MS;
	let stopped = false;
	const connect = () => {
		const socket = new WebSocket(watchUrl(session));
		ws = socket;
		socket.onopen = () => {
			delay = FIRST_RETRY_MS;
			onOpen();
		};
		socket.onmessage = (e) => {
			const change = typeof e.data === "string" ? parseChange(e.data) : null;
			if (change) onChange(change);
		};
		socket.onclose = () => {
			if (stopped || ws !== socket) return;
			timer = setTimeout(connect, delay);
			delay = Math.min(delay * 2, LAST_RETRY_MS);
		};
	};
	connect();
	return () => {
		stopped = true;
		clearTimeout(timer);
		ws?.close();
	};
}
// src/app/explorer/explorer.ts
var [open$1, setOpen$1] = syncSignal(false);
var [root, setRoot] = syncSignal(null);
var [note, setNote] = syncSignal(false);
var [message, setMessage] = syncSignal("");
var [toDraw, setToDraw] = syncSignal(null);
var treeToDraw = toDraw;
var drawn = null;
var view$3 = null;
var ready = null;
var listing = null;
var live = {
	known: null,
	settling: false
};
var unwatch = null;
var watched = null;
var wantSearch = false;
var seq = 0;
var isOpen$1 = () => open$1();
var treeShown = () => !!ready && message() === null;
function searchFiles$1() {
	wantSearch = true;
	if (isOpen$1() && treeShown()) openSearchSoon();
}
function openSearchSoon() {
	wantSearch = false;
	setTimeout(() => ready?.openSearch(), 0);
}
function showExplorer(on) {
	const was = open$1();
	if (on === was) return;
	const heldFocus = was && !!document.getElementById("explorer")?.contains(document.activeElement);
	setOpen$1(on);
	if (on) refresh();
	watch();
	const agent = store.active;
	if (heldFocus && agent) focusAgentSurface(isChatCard(agent), agent.id, agent.term);
}
function initExplorer() {
	document.getElementById("explorer-tree").addEventListener("keydown", (e) => {
		if (!ready || !opensSearch(e, ready.isSearchOpen())) return;
		e.preventDefault();
		e.stopPropagation();
		ready.openSearch();
	}, true);
	onActivate(() => {
		refresh();
		watch();
	});
}
function watch() {
	const want = isOpen$1() ? store.active?.id ?? null : null;
	if (want === watched) return;
	unwatch?.();
	unwatch = null;
	watched = want;
	if (want) unwatch = watchFiles(want, () => void refresh(), onChange);
}
function onChange(change) {
	if (!treeShown()) live.known = null;
	const action = onMessage(live, change);
	if (action.kind === "reset") refresh();
	else if (action.kind === "ops") ready?.applyOps(action.ops);
}
async function refresh() {
	const mine = ++seq;
	await load$2(mine);
	if (mine === seq) live.settling = false;
}
async function load$2(mine) {
	const tab = store.active;
	if (!isOpen$1() || !tab) return;
	let l;
	try {
		l = await fetchTree(daemonFetch, tab.id);
	} catch (err) {
		console.error(err);
		if (mine === seq) say("Couldn't list the files here");
		return;
	}
	if (mine !== seq) return;
	const s = shown$2(l);
	live.known = null;
	setRoot({
		name: rootName(l.root),
		path: l.root
	});
	setNote(s.kind === "folders");
	if (s.kind === "too-many") return say("Too many files to show here. cd into a project.");
	if (s.kind === "empty") return say("This folder is empty");
	if (listing && listing.root !== l.root) ready?.closeSearch();
	listing = l;
	view$3 ??= __vitePreload(() => import("./view.ONjmSkgQ.js"), __vite__mapDeps([0,1,2,3,4])).catch((err) => {
		view$3 = null;
		throw err;
	});
	let v;
	try {
		v = await view$3;
	} catch (err) {
		console.error(err);
		if (mine === seq) say("Couldn't load the file tree");
		return;
	}
	if (mine !== seq) return;
	ready = v;
	live.known = new Set(s.paths);
	setMessage(null);
	setToDraw({
		mine,
		view: v,
		paths: s.paths
	});
}
function drawTree(host, tree) {
	if (tree === drawn || tree.mine !== seq) return;
	drawn = tree;
	tree.view.showTree(host, tree.paths, (path) => {
		const t = store.active;
		if (t && listing) openInPane(t, { text: absolutePath(listing.root, path) });
	}, act);
	if (wantSearch) openSearchSoon();
}
function act(action, path) {
	const t = store.active;
	if (!t || t.closed || !listing) return;
	if (action === "tab") {
		newTabAt(folderOf(listing.root, path));
		return;
	}
	const text = action === "cd" ? cdCommand(listing.root, path) : pastedPath(listing.root, path);
	deliverAgentText(isChatCard(t), t.id, text, t.term);
}
function say(text) {
	wantSearch = false;
	setNote(false);
	setMessage(text);
}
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
/** The stages a lane draws as nodes: the ones up to the plan gate. */
var SHOWN = [
	"request",
	"spec",
	"spec_gate",
	"plan",
	"plan_gate"
];
var LABELS = {
	request: "request",
	spec: "spec",
	spec_gate: "spec gate",
	plan: "plan",
	plan_gate: "plan gate",
	build: "build",
	verify: "verify"
};
/** A stage as the view names it; the gates are stops of their own. */
var stageLabel = (stage) => LABELS[stage] ?? stage;
var nodesFor = (stage) => {
	const at = SHOWN.indexOf(stage);
	return SHOWN.map((s, i) => ({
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
var approveOffer = (g) => g.approved ? "approved" : "ready";
/** The confirm question (F8.1). */
var approveQuestion = (g, issue) => `Approve the ${g.stage === "verify" ? "verify report" : g.stage} for #${issue}?`;
/** What the row says after the daemon answered (F8.1, F8.3, F8.4): the daemon's or gh's own words on a refusal. */
var approveNote = (status, text) => {
	if (status >= 200 && status < 300) return "approved: next stage starts within a minute";
	return text.trim() || `approve failed (${status})`;
};
/** The version Approve sends (F8.3): the one the page showed when it opened the document, else the gate's own. */
var approveVersion = (shown, g) => shown ?? g.version;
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
/** Shows the Factory view: the board's place, with the factory's cards. */
function openFactory() {
	switchMode("factory");
	go({
		view: "board",
		drawer: false
	});
	refreshFactory();
}
/** Back to the board and its own cards. */
function closeFactory() {
	switchMode("manual");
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
var MAX_VISITS = 100;
function parseQuery(raw, prefix = true) {
	const s = raw.trim().toLowerCase();
	if (prefix && s.startsWith(">")) return {
		sessionsOnly: true,
		term: s.slice(1).trim()
	};
	return {
		sessionsOnly: false,
		term: s
	};
}
function itemMatches(item, q) {
	if (q.sessionsOnly) return false;
	if (item.label.toLowerCase().includes(q.term)) return true;
	return item.keywords.toLowerCase().split(/[\s,]+/).filter(Boolean).some((k) => k.includes(q.term));
}
function sessionMatches(s, q) {
	if (!q.term) return q.sessionsOnly || s.rank < 5;
	if (s.title.toLowerCase().includes(q.term)) return true;
	if (q.sessionsOnly) return false;
	return (s.cwd?.split("/").filter(Boolean).pop() ?? "").toLowerCase().includes(q.term) || !!s.note?.toLowerCase().includes(q.term);
}
function recentFirst(cards, visits, activeId) {
	const seen = new Map(visits.map((id, i) => [id, i]));
	const key = (c) => {
		const tier = c.archived ? 3 : c.id === activeId ? 2 : seen.has(c.id) ? 0 : 1;
		return [tier, tier === 0 ? seen.get(c.id) : -c.statusAt];
	};
	return [...cards].sort((a, b) => {
		const [ta, va] = key(a);
		const [tb, vb] = key(b);
		return ta - tb || va - vb;
	});
}
function visit(visits, id) {
	return [id, ...visits.filter((v) => v !== id)].slice(0, MAX_VISITS);
}
// src/app/palette/init.ts
var view$2 = null;
var Palette = later(() => __vitePreload(() => import("./palette.DI32o78E.js").then((m) => {
	view$2 = m;
	m.init();
	return m.Palette;
}), __vite__mapDeps([5,1,2,6,7,8,9,10,11,12,13,14,15,3,16,17,18,19,20,21,22,23,24,25])));
var seen = [];
var visits = () => seen;
var isOpen = () => !!view$2?.isOpened();
function openPalette(at = "root") {
	if (view$2 && isOpen()) view$2.closePalette();
	else go({ palette: at });
}
function openGroupPalette() {
	if (view$2 && isOpen()) {
		if (view$2.page() === "tabGrouping") view$2.closePalette();
		else go({ palette: "tabGrouping" }, "replace");
		return;
	}
	openPalette("tabGrouping");
}
function initPalette() {
	onActivate(() => {
		if (store.active) seen = visit(seen, store.active.id);
	});
	onPlace("palette", (to) => {
		if (view$2) return view$2.step(to);
		if (!to.palette) return void 0;
		Palette.ready().then(() => {
			const fix = view$2?.step(here());
			if (fix) go(fix, "replace");
		}, console.error);
	});
	window.addEventListener("keydown", (e) => view$2?.recordKey(e), true);
	window.addEventListener("keydown", (e) => view$2?.editKey(e), true);
	window.addEventListener("keydown", (e) => view$2?.backKey(e), true);
	window.addEventListener("keydown", (e) => {
		if (!matchesKey(e, current.saved.keyPalette)) return;
		e.preventDefault();
		e.stopPropagation();
		openPalette();
	}, true);
	window.addEventListener("keydown", (e) => {
		if (isOpen()) return;
		const step = matchesKey(e, current.saved.keyNextTab) ? 1 : matchesKey(e, current.saved.keyPrevTab) ? -1 : 0;
		if (!step) return;
		e.preventDefault();
		e.stopPropagation();
		cycleTab(step);
	}, true);
	window.addEventListener("keydown", (e) => {
		if (isOpen()) return;
		if (!matchesKey(e, current.saved.keyGroupTabs)) return;
		e.preventDefault();
		e.stopPropagation();
		openGroupPalette();
	}, true);
	window.addEventListener("keydown", (e) => {
		const step = matchesKey(e, current.saved.keyBack) ? "back" : matchesKey(e, current.saved.keyForward) ? "forward" : "";
		if (!step || modalOpen("#palette")) return;
		e.preventDefault();
		e.stopPropagation();
		if (step === "back") back();
		else forward();
	}, true);
	const settingsBtn = document.getElementById("settings-btn");
	keyHint(settingsBtn, "Settings", "keyPalette");
	settingsBtn.onclick = () => openPalette();
	const groupBtn = document.getElementById("tab-group-btn");
	keyHint(groupBtn, "Group tabs", "keyGroupTabs");
	groupBtn.onclick = openGroupPalette;
}
// src/app/explorer/sidebar.tsx
var _tmpl$$4 = /* @__PURE__ */ template(`<div id=explorer-tree class="box-border min-h-0 flex-1 pt-1">`);
var _tmpl$2$4 = /* @__PURE__ */ template(`<section id=explorer aria-label=Files class="absolute inset-0 flex min-w-0 flex-col bg-background"><p id=explorer-root class="m-0 truncate px-3 pt-2 font-semibold text-muted-foreground text-xs"></p><p id=explorer-note class="m-0 px-3 pt-1 text-muted-foreground text-xs">Too many files to list, so only folders are shown.</p><!$><!/><p id=explorer-msg class="m-0 p-3 text-[.8125rem] text-muted-foreground">`);
var DIVIDER = "relative flex-[0_0_1px] touch-none before:absolute before:inset-y-0 before:-inset-x-[3px] before:z-6 before:cursor-col-resize before:content-[''] after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:z-6 after:h-8 after:w-1 after:-translate-1/2 after:rounded-[2px] after:bg-border after:transition-colors after:duration-150 after:content-[''] hover:after:bg-muted-foreground active:after:bg-muted-foreground";
function ExplorerBody() {
	const shown = open$1;
	const dir = root;
	const folders = note;
	const msg = message;
	const host = getNextElement(_tmpl$$4);
	createRenderEffect(() => ({
		treeShown: msg() === null,
		tree: treeToDraw(),
		on: shown()
	}), ({ treeShown, tree, on }) => {
		host.hidden = !treeShown;
		if (tree && treeShown && on) untrack(() => drawTree(host, tree));
	});
	var _el$2 = getNextElement(_tmpl$2$4);
	var _el$3 = _el$2.firstChild;
	var _el$4 = _el$3.nextSibling;
	var _el$5 = _el$4.nextSibling;
	var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
	var _el$8 = _el$6.nextSibling;
	insert(_el$3, scope(() => {
		return dir()?.name ?? "";
	}));
	insert(_el$2, host, _el$6, _el$7);
	insert(_el$8, scope(() => {
		return msg() ?? "";
	}));
	effect(() => {
		return {
			e: !shown(),
			t: !dir(),
			a: dir()?.path ?? "",
			o: !folders(),
			i: !msg()
		};
	}, ({ e, t, a, o, i }, _p$) => {
		e !== _p$?.e && setAttribute(_el$2, "hidden", e);
		t !== _p$?.t && setAttribute(_el$3, "hidden", t);
		a !== _p$?.a && setAttribute(_el$3, "title", a);
		o !== _p$?.o && setAttribute(_el$4, "hidden", o);
		i !== _p$?.i && setAttribute(_el$8, "hidden", i);
	});
	return _el$2;
}
// node_modules/@ui-sdk/core/dist/components/tabs/tabs.js
var indicatorVariables = [
	"left",
	"right",
	"top",
	"bottom",
	"width",
	"height"
];
function writeIndicator(el, rect) {
	for (const name of indicatorVariables) if (rect) el.style.setProperty(`--active-tab-${name}`, `${rect[name]}px`);
	else el.style.removeProperty(`--active-tab-${name}`);
	el.toggleAttribute("data-visible", rect !== void 0);
}
function tabsApiBody(context) {
	const { id, store, options, element, props } = context;
	const change = createChange(context);
	const panels = /* @__PURE__ */ new Set();
	let changed = false;
	let checked = false;
	let awaited = options().defaultValue ?? null;
	let standIn = null;
	let agentOn = null;
	const tabsChanged = /* @__PURE__ */ new Set();
	const orientation = () => store.get().orientation;
	const controlled = () => options().value !== void 0;
	const enabled = (tab) => !tab.props?.disabled;
	const roving = createRovingFocus(context, {
		slot: "tab",
		key: "stop",
		orientation,
		loop: () => options().loop ?? true,
		remember: false,
		disabled: (tab) => !enabled(tab),
		preferred: (tab) => store.get().value === tab.key,
		claims: (state, tab) => state.value === null ? enabled(tab) : state.value === tab.key,
		move: (event, { from, items, rtl }) => {
			const step = stepFor(event.key, orientation(), rtl);
			if (step === void 0) return;
			const shown = items.filter((tab) => tab === from || rendered(tab.el));
			return shown[moveIndex(shown.indexOf(from), step, shown.length, options().loop ?? true)]?.key;
		},
		onItemsChange: check
	});
	let navigation;
	const tabs2 = roving.items;
	function check() {
		const list = tabs2();
		if (list.length) {
			const initial = !checked;
			checked = true;
			const has = (key) => list.some((tab) => tab.key === key);
			let { value } = store.get();
			if (controlled()) awaited = null;
			if (awaited !== null && has(awaited)) {
				const from = value;
				value = awaited;
				awaited = standIn = null;
				if (from !== value) store.set({ value });
			}
			const streamed = awaited !== null && value === awaited && !!list[0].el.ownerDocument.getElementById(`${id}-tab-${idPart(awaited)}`);
			if (!controlled() && !has(value) && !streamed) {
				const first = list.find(enabled);
				if (first && initial) {
					standIn = awaited === null ? null : first.key;
					store.set({ value: first.key });
				} else if (first) change("value", first.key, { reason: "item-removed" });
			}
		}
		for (const listener of tabsChanged) listener();
	}
	function shows(state, key) {
		if (checked || state.value !== null || controlled()) return state.value === key;
		const tab = props("tab", key);
		return !!tab && roving.tabIndex(state, {
			key,
			props: tab
		}) === "0";
	}
	function reveal(value) {
		const list = element("list");
		const tab = value === null ? void 0 : element("tab", value);
		if (!list || !tab) return;
		if (list.scrollWidth <= list.clientWidth && list.scrollHeight <= list.clientHeight) return;
		const rect = layoutBox(tab, list);
		const rtl = isRTL(list);
		const scrolled = scrollToShow(rtl ? -list.scrollLeft : list.scrollLeft, list.clientWidth, rtl ? list.clientWidth - rect.left - rect.width : rect.left, rect.width);
		list.scrollLeft = rtl ? -scrolled : scrolled;
		list.scrollTop = scrollToShow(list.scrollTop, list.clientHeight, rect.top, rect.height);
	}
	let arriving;
	function arrived(key, el) {
		if (arriving?.value !== key || store.get().value !== key) return;
		const { from } = arriving;
		arriving = void 0;
		const to = el.getBoundingClientRect();
		store.set({ direction: directionBetween(from, to, store.get().orientation) });
		reveal(key);
	}
	function selecting(state, value) {
		const from = state.value;
		const rect = (key) => key === null ? void 0 : element("tab", key)?.getBoundingClientRect();
		const start = rect(from);
		arriving = value !== null && start && !element("tab", value) ? {
			value,
			from: start
		} : void 0;
		return {
			direction: directionBetween(start, rect(value), state.orientation),
			exiting: [...state.exiting.filter((key) => key !== value), ...from !== null && panels.has(from) && !state.exiting.includes(from) ? [from] : []]
		};
	}
	deriveFromOptions(context, [
		"direction",
		"exiting",
		"kept",
		"stop"
	], (synced, state) => {
		if (!("value" in synced) || synced.value === state.value) return;
		const value = synced.value ?? null;
		const stop = roving.stopFor((tab) => tab.key === value);
		const left = value === agentOn ? null : state.value;
		agentOn = value === agentOn ? agentOn : null;
		return {
			...selecting(state, value),
			...stop !== void 0 && { stop },
			...left !== null && state.kept.includes(left) && { kept: state.kept.filter((key) => key !== left) }
		};
	});
	let previous = store.get().value;
	store.subscribe(() => {
		const state = store.get();
		if (state.value === previous) return;
		const from = previous;
		previous = state.value;
		if (state.value !== standIn) awaited = null;
		changed = true;
		store.set(selecting({
			...state,
			value: from
		}, state.value));
		roving.check();
		reveal(state.value);
	});
	const release = (key) => {
		const { kept } = store.get();
		if (kept.includes(key)) store.set({ kept: kept.filter((value) => value !== key) });
	};
	function select(value, { reason = "imperative", event } = {}) {
		if (value !== null && props("tab", value)?.disabled) return false;
		const { value: from, kept } = store.get();
		const leaves = from !== null && from !== value;
		const agent = resolveSource(reason) === "agent";
		const was = agentOn;
		const keeps = leaves && agent && from !== was && !kept.includes(from);
		if (keeps) store.set({ kept: [...kept, from] });
		agentOn = agent ? value : null;
		if (!change("value", value, {
			reason,
			event
		})) {
			agentOn = was;
			if (keeps) release(from);
			return false;
		}
		if (leaves && !agent) release(from);
		return true;
	}
	return {
		getValue: () => store.get().value,
		setValue: select,
		select,
		focus: () => roving.focus(),
		internal: {
			id,
			options,
			orientation,
			shows,
			isChanged: () => changed,
			listElement: () => element("list"),
			tabElement: (value) => element("tab", value),
			onTabsChange(listener) {
				tabsChanged.add(listener);
				return () => tabsChanged.delete(listener);
			},
			roving,
			registerPanel(key) {
				panels.add(key);
				store.set({ panels: [...panels] });
				return () => {
					panels.delete(key);
					const { exiting } = store.get();
					store.set({
						panels: [...panels],
						exiting: exiting.filter((value) => value !== key)
					});
				};
			},
			arrived,
			setElement(key, el) {
				const element2 = buttonElement(el);
				const { elements } = store.get();
				if ((elements[key] ?? "button") !== element2) store.set({ elements: {
					...elements,
					[key]: element2
				} });
			},
			finishExit(key) {
				store.set({ exiting: store.get().exiting.filter((value) => value !== key) });
			},
			pressDetails: (event) => navigation ? {
				reason: "list-navigation",
				event: navigation
			} : {
				reason: "item-press",
				event
			},
			onKeyDown(event) {
				if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
				const current = tabs2().find((tab) => tab.el === event.target);
				if (!current) return;
				const el = current.el;
				if (event.key === "Enter" || event.key === " ") {
					if (el.tagName === "BUTTON" || event.key === "Enter" && el.matches("a[href]")) return;
					event.preventDefault();
					if (el.matches("a[href]")) el.click();
					else if (enabled(current)) select(current.key, {
						reason: "item-press",
						event
					});
					return;
				}
				const moved = roving.keydown(event, el);
				const next = moved && moved.key !== moved.from ? tabs2().find((tab) => tab.key === moved.key) : void 0;
				if (!next || options().activation === "manual" || !enabled(next)) return;
				if (next.el.matches("a[href]")) {
					navigation = event;
					try {
						next.el.click();
					} finally {
						navigation = void 0;
					}
				} else select(next.key, {
					reason: "list-navigation",
					event
				});
			}
		}
	};
}
var tabsApi = tabsApiBody;
var rendered = (el) => !el.closest("[inert]") && (el.checkVisibility?.({ visibilityProperty: true }) ?? !el.closest("[hidden]"));
var findable = (state, props) => props.hiddenUntilFound ?? state.hiddenUntilFound;
// node_modules/@ui-sdk/solid/dist/solid/tabs.jsx
var parts = createParts(/* @__PURE__ */ definePrimitive({
	name: "tabs",
	options: {
		value: "string",
		defaultValue: "string",
		onValueChange: "callback",
		orientation: "string",
		activation: "string",
		loop: "boolean",
		hiddenUntilFound: "boolean",
		controller: "value"
	},
	state: (options) => ({
		value: options.defaultValue ?? null,
		orientation: orientationOf(options.orientation, "horizontal"),
		hiddenUntilFound: options.hiddenUntilFound ?? false,
		direction: "none",
		exiting: [],
		kept: [],
		stop: null,
		panels: [],
		elements: {}
	}),
	live: ["panels"],
	sync: (options) => ({
		orientation: orientationOf(options.orientation, "horizontal"),
		hiddenUntilFound: options.hiddenUntilFound ?? false,
		...options.value === void 0 ? {} : { value: options.value }
	}),
	api: tabsApi,
	slots: (slot) => ({
		root: slot({
			state: (state, { api }) => ({
				value: state.value,
				orientation: api.internal.orientation(),
				direction: state.direction
			}),
			attrs: (state, { api }) => ({
				"data-orientation": api.internal.orientation(),
				"data-activation-direction": state.direction
			})
		}),
		list: slot({
			role: "tablist",
			keys: (state) => [
				...state.orientation === "vertical" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"],
				"Home",
				"End",
				"Enter",
				" "
			],
			state: (state, { api }) => ({ orientation: api.internal.orientation() }),
			attrs: (state, { api }) => ({
				"aria-orientation": api.internal.orientation() === "vertical" ? "vertical" : void 0,
				"data-orientation": api.internal.orientation(),
				"data-activation-direction": state.direction
			}),
			on: { keydown: (event, { api }) => api.internal.onKeyDown(event) }
		}),
		tab: slot({
			role: "tab",
			focus: "roving",
			props: {
				value: "string",
				disabled: "boolean"
			},
			selects: selects({
				value: ({ key }) => [key, null],
				stop: ({ key }) => [key, null],
				exiting: [],
				kept: [],
				panels: ({ key }) => [key],
				elements: ({ key }) => [key]
			}),
			state: (state, { key, props, api }) => ({
				selected: api.internal.shows(state, key),
				disabled: !!props.disabled
			}),
			attrs: (state, part) => {
				const { id, key, props, api } = part;
				const selected = api.internal.shows(state, key);
				return {
					id: `${id}-tab-${idPart(key)}`,
					type: (state.elements[key] ?? "button") === "button" ? "button" : void 0,
					tabindex: api.internal.roving.tabIndex(state, part),
					"aria-selected": String(selected),
					"aria-disabled": props.disabled ? "true" : void 0,
					"data-selected": selected ? "" : void 0,
					"data-disabled": props.disabled ? "" : void 0,
					"data-orientation": api.internal.orientation(),
					"data-activation-direction": state.direction
				};
			},
			live: live$1((state, { id, key }) => ({ "aria-controls": state.panels.includes(key) ? `${id}-panel-${idPart(key)}` : void 0 })),
			press({ api, el, key, props }, event) {
				if (props.disabled) {
					event?.preventDefault();
					return;
				}
				if (opensElsewhere(event, el)) return;
				if (el && document.activeElement !== el) el.focus({ preventScroll: true });
				api.select(key, api.internal.pressDetails(event));
			},
			bind(el, part) {
				part.api.internal.setElement(part.key, el);
				part.api.internal.arrived(part.key, el);
				return part.api.internal.roving.bind(el, part);
			}
		}),
		"tab-icon": slot(itemIconPart({
			component: "tabs",
			item: "[role=\"tab\"]",
			list: "[role=\"tablist\"]"
		})),
		indicator: slot({
			role: "presentation",
			props: { followHover: "boolean" },
			state: (state, { api }) => ({
				orientation: api.internal.orientation(),
				direction: state.direction
			}),
			attrs: (state, { api }) => ({
				"data-orientation": api.internal.orientation(),
				"data-activation-direction": state.direction
			}),
			bind(el, part) {
				const { api, store } = part;
				let value = store.get().value;
				return bindIndicator({
					followHover: () => !!part.props.followHover,
					list: () => api.internal.listElement() ?? el.parentElement,
					active: () => {
						const { value: value2 } = store.get();
						return value2 === null ? void 0 : api.internal.tabElement(value2);
					},
					itemSelector: "[role=\"tab\"]",
					subscribe(remeasure) {
						const unsubscribe = store.subscribe(() => {
							if (store.get().value === value) return;
							value = store.get().value;
							el.setAttribute("data-activation-direction", store.get().direction);
							remeasure();
						});
						const offTabsChange = api.internal.onTabsChange(remeasure);
						return () => {
							unsubscribe();
							offTabsChange();
						};
					},
					write: (box) => writeIndicator(el, box)
				});
			}
		}),
		panel: slot({
			role: "tabpanel",
			props: {
				value: "string",
				keepMounted: "boolean",
				hiddenUntilFound: "boolean"
			},
			selects: selects({
				value: ({ key }) => [key, null],
				stop: [],
				exiting: ({ key }) => [key],
				kept: ({ key }) => [key],
				panels: [],
				elements: []
			}),
			present: (state, { key, props, api }) => !!props.keepMounted || findable(state, props) || api.internal.shows(state, key) || state.exiting.includes(key) || state.kept.includes(key),
			state: (state, { key, api }) => ({ selected: api.internal.shows(state, key) }),
			attrs: (state, { id, key, props, api }) => ({
				id: `${id}-panel-${idPart(key)}`,
				"aria-labelledby": `${id}-tab-${idPart(key)}`,
				...hiddenAttrs(api.internal.shows(state, key) || state.exiting.includes(key), findable(state, props)),
				"data-selected": api.internal.shows(state, key) ? "" : void 0,
				"data-orientation": api.internal.orientation(),
				"data-activation-direction": state.direction
			}),
			bind(el, part) {
				const { api, key, store } = part;
				const cleanups = [api.internal.registerPanel(key)];
				const found = bindFindable(el, {
					shown: () => api.internal.shows(store.get(), key) || store.get().exiting.includes(key),
					findable: () => findable(store.get(), part.props),
					reveal: (event) => api.select(key, {
						reason: "find-in-page",
						event
					})
				});
				cleanups.push(found, subscribe(part, found.check), onProps(part, found.check));
				const tabStop = bindTabStop(el, () => true);
				cleanups.push(tabStop.stop);
				let stop;
				let selected = api.internal.shows(store.get(), key);
				if (selected && api.internal.isChanged()) stop = animateIn(el);
				cleanups.push(subscribe(part, () => {
					const { exiting } = store.get();
					if (api.internal.shows(store.get(), key) === selected) return;
					selected = !selected;
					stop?.();
					stop = void 0;
					el.toggleAttribute("data-selected", selected);
					if (selected) stop = animateIn(el);
					else if (exiting.includes(key)) stop = animateOut(el, () => {
						stop = void 0;
						api.internal.finishExit(key);
					});
				}));
				cleanups.push(() => stop?.());
				return () => cleanups.forEach((cleanup) => cleanup());
			}
		})
	}),
	agent: {
		actions: ["setValue"],
		closed: true,
		reveals: true
	}
}), {
	root: "div",
	list: "div",
	tab: "button",
	"tab-icon": "span",
	indicator: "span",
	panel: "div"
});
var Tabs$1 = parts.Root;
var TabsList$1 = parts.List;
var TabsTab = parts.Tab;
parts.TabIcon;
parts.Indicator;
var TabsPanel = parts.Panel;
// src/app/kit/tabs.tsx
var Tabs = (props) => {
	const others = omit(props, "class", "orientation");
	return createComponent(Tabs$1, merge({
		get "data-orientation"() {
			return props.orientation ?? "horizontal";
		},
		get orientation() {
			return props.orientation ?? "horizontal";
		},
		get "class"() {
			return cn("group/tabs gap-2 flex data-[orientation=horizontal]:flex-col", props.class);
		}
	}, others));
};
var tabsListVariants = cva("group/tabs-list rounded-lg p-[3px] group-data-horizontal/tabs:h-8 data-[variant=line]:rounded-none inline-flex w-fit items-center justify-center text-muted-foreground group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col", {
	variants: { variant: {
		default: "bg-muted",
		line: "gap-1 bg-transparent",
		pill: "gap-1 bg-transparent"
	} },
	defaultVariants: { variant: "default" }
});
var TabsList = (props) => {
	const others = omit(props, "variant", "class");
	const variant = () => props.variant ?? "default";
	return createComponent(TabsList$1, merge({
		get "class"() {
			return cn(tabsListVariants({ variant: variant() }), props.class);
		},
		get "data-variant"() {
			return variant();
		}
	}, others));
};
var TabsTrigger = (props) => createComponent(TabsTab, merge(props, { get "class"() {
	return cn("gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 group-data-[variant=default]/tabs-list:data-[selected]:shadow-sm group-data-[variant=line]/tabs-list:data-[selected]:shadow-none [&_svg:not([class*='size-'])]:size-4 relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0", "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[selected]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent", "data-[selected]:bg-background data-[selected]:text-foreground dark:data-[selected]:border-input dark:data-[selected]:bg-input/30 dark:data-[selected]:text-foreground", "group-data-[variant=pill]/tabs-list:hover:not-data-[selected]:bg-[color-mix(in_srgb,transparent_50%,var(--muted))] group-data-[variant=pill]/tabs-list:data-[selected]:bg-muted group-data-[variant=pill]/tabs-list:data-[selected]:shadow-none dark:group-data-[variant=pill]/tabs-list:data-[selected]:border-transparent dark:group-data-[variant=pill]/tabs-list:data-[selected]:bg-muted", "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:-bottom-1.25 group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[selected]:after:opacity-100", props.class);
} }));
var TabsContent = (props) => createComponent(TabsPanel, merge(props, { get "class"() {
	return cn("text-sm flex-1 outline-none", props.class);
} }));
// src/app/sessions/keybar.tsx
var _tmpl$$3 = /* @__PURE__ */ template(`<div class="keybar no-scrollbar fade-x hidden flex-none gap-1.5 overflow-x-auto px-2 pt-1.5 pb-[calc(.375rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] pointer-coarse:flex [&amp;.fade-left]:[--fade-l:2.5rem] [&amp;.fade-right]:[--fade-r:2.5rem]"role=toolbar aria-label="Terminal keys"><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$2$3 = /* @__PURE__ */ template(`<input type=file multiple hidden>`);
var _tmpl$3$3 = /* @__PURE__ */ template(`<div class="flex justify-end gap-2"><!$><!/><!$><!/>`);
var KEYS = [
	[
		"esc",
		"Esc",
		"Escape"
	],
	[
		"ctrl-c",
		"^C",
		"Control C"
	],
	[
		"tab",
		"Tab",
		"Tab"
	],
	[
		"shift-tab",
		"⇧Tab",
		"Shift Tab"
	],
	[
		"space",
		"Space",
		"Space"
	],
	[
		"enter",
		"⏎",
		"Enter"
	],
	[
		"up",
		"↑",
		"Up"
	],
	[
		"down",
		"↓",
		"Down"
	],
	[
		"left",
		"←",
		"Left"
	],
	[
		"right",
		"→",
		"Right"
	],
	[
		"|",
		"|",
		"Pipe"
	],
	[
		"~",
		"~",
		"Tilde"
	],
	[
		"/",
		"/",
		"Slash"
	],
	[
		"-",
		"-",
		"Dash"
	]
];
var KEY$1 = "h-11 min-w-11 flex-none touch-manipulation rounded-md bg-muted px-2.5 text-sm font-medium text-foreground select-none hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background [&_svg]:mx-auto [&_svg]:size-4";
var keep = (e) => e.preventDefault();
function KeyBar(props) {
	const [esc, ...rest] = KEYS;
	const ctrl = ctrlHeld;
	const [pasteButton, sheet] = Paste();
	let bar;
	const pty = () => {
		const s = focusedTerm();
		return s !== null && !isChatCard(s) && s.parent !== null === (props.under === "panel");
	};
	const view = [(() => {
		var _el$ = getNextElement(_tmpl$$3);
		var _el$2 = _el$.firstChild;
		var [_el$3, _el$4] = getNextMarker(_el$2.nextSibling);
		var _el$5 = _el$3.nextSibling;
		var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
		var _el$8 = _el$6.nextSibling;
		var [_el$9, _el$10] = getNextMarker(_el$8.nextSibling);
		var _el$11 = _el$9.nextSibling;
		var [_el$12, _el$13] = getNextMarker(_el$11.nextSibling);
		var _el$14 = _el$12.nextSibling;
		var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
		var _ref$ = bar;
		typeof _ref$ === "function" || Array.isArray(_ref$) ? ref(() => {
			return _ref$;
		}, _el$) : bar = _el$;
		insert(_el$, createComponent(Attach, {}), _el$3, _el$4);
		insert(_el$, pasteButton, _el$6, _el$7);
		insert(_el$, scope(() => {
			return key$1(...esc);
		}), _el$9, _el$10);
		insert(_el$, (() => {
			var _ref$2 = listen("pointerdown", keep);
			return createComponent(Button, {
				variant: "secondary",
				class: KEY$1,
				"aria-label": "Control",
				get "aria-pressed"() {
					return ctrl() ? "true" : "false";
				},
				ref(r$) {
					(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && applyRef(_ref$2, r$);
				},
				onClick: () => {
					setCtrlHeld(!ctrlHeld());
				},
				children: "Ctrl"
			});
		})(), _el$12, _el$13);
		insert(_el$, scope(() => {
			return rest.map((k) => key$1(...k));
		}), _el$15, _el$16);
		effect(() => !pty(), (_v$) => {
			setAttribute(_el$, "hidden", _v$);
		});
		return _el$;
	})(), sheet];
	const fades = () => {
		const end = bar.scrollWidth - bar.clientWidth;
		bar.classList.toggle("fade-left", bar.scrollLeft > 1);
		bar.classList.toggle("fade-right", bar.scrollLeft < end - 1);
	};
	bar.addEventListener("scroll", fades, { passive: true });
	new ResizeObserver(fades).observe(bar);
	return view;
}
function key$1(id, label, name) {
	var _ref$3 = listen("pointerdown", keep);
	return createComponent(Button, {
		variant: "secondary",
		class: KEY$1,
		"aria-label": name,
		ref(r$) {
			(typeof _ref$3 === "function" || Array.isArray(_ref$3)) && applyRef(_ref$3, r$);
		},
		onClick: () => {
			typeKey(id);
		},
		children: label
	});
}
function Attach() {
	let picker;
	return [(() => {
		var _ref$4 = listen("pointerdown", keep);
		return createComponent(Button, {
			variant: "secondary",
			class: KEY$1,
			"aria-label": "Attach files",
			ref(r$) {
				(typeof _ref$4 === "function" || Array.isArray(_ref$4)) && applyRef(_ref$4, r$);
			},
			onClick: () => picker.click(),
			get children() {
				return icons.paperclip();
			}
		});
	})(), (() => {
		var _el$17 = getNextElement(_tmpl$2$3);
		_el$17.addEventListener("change", async () => {
			const files = [...picker.files ?? []];
			picker.value = "";
			const target = focusedTerm();
			if (!target || !files.length) return;
			try {
				const paths = await Promise.all(files.map(uploadFile));
				if (target.closed) return;
				target.term.paste(`${paths.map(shellQuote).join(" ")} `);
				target.term.focus();
			} catch (err) {
				console.error(err);
			}
		});
		var _ref$5 = picker;
		typeof _ref$5 === "function" || Array.isArray(_ref$5) ? ref(() => {
			return _ref$5;
		}, _el$17) : picker = _el$17;
		return _el$17;
	})()];
}
function Paste() {
	let target = null;
	let box;
	const [open, setOpen] = syncSignal(false);
	const close = () => setOpen(false);
	const closed = () => {
		box.value = "";
		target?.term.focus();
		target = null;
	};
	const deliver = (text) => {
		if (text && target && !target.closed) target.term.paste(text);
		close();
	};
	const dialog = createComponent(Dialog, {
		get open() {
			return open();
		},
		onOpenChange: (next) => setOpen(next),
		onOpenChangeComplete: (next) => {
			if (!next) closed();
		},
		get children() {
			return createComponent(DialogContent, {
				showCloseButton: false,
				initialFocus: () => box,
				finalFocus: "none",
				class: "top-auto bottom-(--keyboard,0px) left-0 w-full max-w-none translate-x-0 translate-y-0 gap-2 rounded-b-none p-3 pb-[calc(.75rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] sm:max-w-none",
				get children() {
					return [
						createComponent(DialogTitle, {
							class: "sr-only",
							children: "Paste"
						}),
						createComponent(Textarea, {
							ref(r$) {
								var _ref$6 = box;
								typeof _ref$6 === "function" || Array.isArray(_ref$6) ? applyRef(_ref$6, r$) : box = r$;
							},
							"aria-label": "Paste text",
							placeholder: "Long-press here and Paste",
							rows: 4,
							spellcheck: "false",
							autocapitalize: "off",
							autocorrect: "off",
							class: "resize-none bg-background font-mono text-base",
							onPaste: (e) => {
								const text = e.clipboardData?.getData("text/plain") ?? "";
								if (!text) return;
								e.preventDefault();
								deliver(text);
							}
						}),
						(() => {
							var _el$18 = getNextElement(_tmpl$3$3);
							var _el$19 = _el$18.firstChild;
							var [_el$20, _el$21] = getNextMarker(_el$19.nextSibling);
							var _el$22 = _el$20.nextSibling;
							var [_el$23, _el$24] = getNextMarker(_el$22.nextSibling);
							insert(_el$18, createComponent(Button, {
								variant: "ghost",
								onClick: close,
								children: "Cancel"
							}), _el$20, _el$21);
							insert(_el$18, createComponent(Button, {
								onClick: () => deliver(box.value),
								children: "Send"
							}), _el$23, _el$24);
							return _el$18;
						})()
					];
				}
			});
		}
	});
	const ask = async () => {
		const s = focusedTerm();
		if (!s) return;
		if (navigator.clipboard?.readText) try {
			const text = await navigator.clipboard.readText();
			if (text) {
				s.term.paste(text);
				s.term.focus();
				return;
			}
		} catch {}
		target = s;
		setOpen(true);
	};
	var _ref$7 = listen("pointerdown", keep);
	return [createComponent(Button, {
		variant: "secondary",
		class: KEY$1,
		"aria-label": "Paste",
		ref(r$) {
			(typeof _ref$7 === "function" || Array.isArray(_ref$7)) && applyRef(_ref$7, r$);
		},
		onClick: () => void ask(),
		get children() {
			return icons.clipboardPaste();
		}
	}), dialog];
}
// src/app/panel/file-kind.ts
var KINDS = {};
var add = (kind, exts) => {
	for (const ext of exts.split(" ")) KINDS[ext] = kind;
};
add("text", "md mdx markdown txt rst adoc org log");
add("code", "ts tsx js jsx mjs cjs rs go py rb java kt swift c h cc cpp hpp cs php sh bash zsh fish lua zig vue svelte astro html css scss sass less sql");
add("data", "json jsonc json5 yaml yml toml xml csv tsv ini env lock");
add("image", "png jpg jpeg gif webp svg ico bmp avif");
function fileKind(path) {
	const name = path.slice(path.lastIndexOf("/") + 1).toLowerCase();
	const dot = name.lastIndexOf(".");
	if (dot <= 0) return name === "dockerfile" || name === "makefile" ? "code" : "file";
	return KINDS[name.slice(dot + 1)] ?? "file";
}
// src/app/panel/file-icon.tsx
var GLYPH = {
	text: icons.fileText,
	code: icons.fileCode,
	data: icons.fileBraces,
	image: icons.fileImage,
	file: icons.file
};
function FileIcon(props) {
	return memo(() => {
		return GLYPH[fileKind(props.path)]();
	});
}
// src/app/panel/model.ts
function itemKey(item) {
	if (item.kind === "explorer" || item.kind === "pr") return item.kind;
	return item.kind === "term" ? `term:${item.id}` : `file:${item.path}`;
}
function explorerItems(open) {
	return open ? [{ kind: "explorer" }] : [];
}
function prItems(open) {
	return open ? [{ kind: "pr" }] : [];
}
function prLabel(prs) {
	if (prs.length === 0) return "Pull requests";
	return prs.length === 1 ? `#${prs[0].number}` : `${prs.length} PRs`;
}
var detachLabel = (pr) => `Detach pull request #${pr.number}`;
var openLabel = (pr) => `Open pull request #${pr.number} on GitHub`;
var detachPath = (id, url) => `/${id}/prs?url=${encodeURIComponent(url)}`;
var canMerge = (pr) => pr.state === "open";
function mergeNotice(prs, url) {
	const pr = prs.find((p) => p.url === url);
	if (!pr) return null;
	if (pr.state !== "open") return null;
	return `#${pr.number}: merge requested, but GitHub hasn't reported it merged yet`;
}
function mergeStep(armed, pr) {
	return armed ? {
		text: "Confirm ?",
		label: `Confirm merging pull request #${pr.number}`,
		click: "merge"
	} : {
		text: "Merge",
		label: `Merge pull request #${pr.number}`,
		click: "arm"
	};
}
var mergePath = (id, url) => `/${id}/prs/merge?url=${encodeURIComponent(url)}`;
var previewsPrs = (branch) => !isWorktree(branch);
var prChangesPath = (id, url) => `/${id}/prs/changes?url=${encodeURIComponent(url)}`;
function plainPrView(prs, picked) {
	if (prs.length === 0) return { kind: "none" };
	if (prs.length === 1) return {
		kind: "one",
		url: prs[0].url
	};
	return picked && prs.some((p) => p.url === picked) ? {
		kind: "diff",
		url: picked
	} : { kind: "list" };
}
var NO_PRS_HINT = "No pull requests yet. They show here when an agent runs tabsh pr add <url> or Create PR is used.";
var BACK_LABEL = "Back to pull requests";
var SPLIT_NARROW_HINT = "Split needs a wider panel";
var diffStyleFor = (layout, width) => layout === "split" && width >= 640 ? "split" : "unified";
var prFilesLabel = (pr) => `Changed files in #${pr.number}`;
var partialNote = (partial) => partial ? "The diff is over 2 MB: later files are not listed" : null;
function isSingleton(kind) {
	return kind === "explorer" || kind === "pr";
}
function withOpen(cards, card, open) {
	if (cards.has(card) === open) return cards;
	const next = new Set(cards);
	if (open) next.add(card);
	else next.delete(card);
	return next;
}
function isWorktree(branch) {
	return !!branch;
}
function termItems(sideIds) {
	return sideIds.map((id) => ({
		kind: "term",
		id
	}));
}
function fileItems(paths) {
	return paths.map((path) => ({
		kind: "file",
		path
	}));
}
function panelItems(explorer, sideIds, paths, pr = false) {
	return [
		...explorerItems(explorer),
		...termItems(sideIds),
		...fileItems(paths),
		...prItems(pr)
	];
}
var STATUS_LABELS = {
	A: "Added",
	M: "Modified",
	D: "Deleted",
	R: "Renamed"
};
var statusLabel = (status) => STATUS_LABELS[status];
var SKIP_NOTES = {
	binary: "Binary file",
	"too-large": "Too large to show",
	budget: "Not shown: too many changes",
	"not-a-file": "Not a regular file"
};
var skippedNote = (reason) => SKIP_NOTES[reason];
var changeNote = (f) => f.status === "R" && f.from ? `from ${f.from}` : null;
function changeFile(root, f) {
	return f.status === "D" ? null : `${root}/${f.path}`;
}
function unlisted(truncated) {
	if (truncated <= 0) return null;
	return `${truncated} more ${truncated === 1 ? "file" : "files"} not shown`;
}
function hash53(text) {
	let h1 = 0xdeadbeef;
	let h2 = 0x41c6ce57;
	for (let i = 0; i < text.length; i++) {
		const c = text.charCodeAt(i);
		h1 = Math.imul(h1 ^ c, 0x9e3779b1);
		h2 = Math.imul(h2 ^ c, 0x5f356495);
	}
	h1 = Math.imul(h1 ^ h1 >>> 16, 0x85ebca6b) ^ Math.imul(h2 ^ h2 >>> 13, 0xc2b2ae35);
	h2 = Math.imul(h2 ^ h2 >>> 16, 0x85ebca6b) ^ Math.imul(h1 ^ h1 >>> 13, 0xc2b2ae35);
	return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}
function diffPrint(file, section, skipped) {
	const parts = section ? [
		section.name,
		section.prevName ?? "",
		section.type,
		section.mode ?? "",
		section.prevMode ?? "",
		JSON.stringify(section.hunks.map((h) => [
			h.deletionStart,
			h.deletionCount,
			h.additionStart,
			h.additionCount
		])),
		JSON.stringify(section.deletionLines),
		JSON.stringify(section.additionLines)
	] : [
		file.path,
		file.status,
		file.from ?? "",
		skipped ?? ""
	];
	return hash53(JSON.stringify(parts));
}
var isViewed = (stored, print) => stored !== null && (print === null || stored === print);
var own = (o, key) => o && Object.hasOwn(o, key) ? o[key] : void 0;
var viewedPrint = (v, card, list, path) => own(own(own(v, card), list), path) ?? null;
function withKey(o, key, value) {
	const rest = Object.entries(o ?? {}).filter(([k]) => k !== key);
	return Object.fromEntries(value === void 0 ? rest : [...rest, [key, value]]);
}
var isEmptyRecord = (o) => Object.keys(o).length === 0;
function withViewed(v, card, list, path, print) {
	if (viewedPrint(v, card, list, path) === print) return v;
	const lists = own(v, card);
	const files = withKey(own(lists, list), path, print ?? void 0);
	const nextLists = withKey(lists, list, isEmptyRecord(files) ? void 0 : files);
	return withKey(v, card, isEmptyRecord(nextLists) ? void 0 : nextLists);
}
function pruneViewed(v, cardIds) {
	const kept = Object.entries(v).filter(([card]) => cardIds.includes(card));
	return kept.length === Object.keys(v).length ? v : Object.fromEntries(kept);
}
function readViewed(text) {
	const all = parseJson(text);
	if (!isRecord(all)) return {};
	const cards = [];
	for (const [card, lists] of Object.entries(all)) {
		if (!isRecord(lists)) continue;
		const kept = [];
		for (const [list, files] of Object.entries(lists)) {
			if (!isRecord(files)) continue;
			const ok = Object.entries(files).filter((e) => typeof e[1] === "string" && !!e[0] && e[0].length <= MAX_PATH);
			if (ok.length) kept.push([list, Object.fromEntries(ok)]);
		}
		if (kept.length) cards.push([card, Object.fromEntries(kept)]);
	}
	return Object.fromEntries(cards);
}
var writeViewed = (v) => JSON.stringify(v);
var viewedCount = (viewed, files) => `${viewed} / ${files} viewed`;
var diffToggleLabel = (path) => `Diff of ${path}`;
var fileOpen = (choice) => choice ?? false;
var allOpen = (opens) => opens.length > 0 && opens.every(Boolean);
var toggleAllLabel = (all) => all ? "Collapse all files" : "Expand all files";
var ENTRIES = [
	{
		kind: "explorer",
		label: "Explorer"
	},
	{
		kind: "term",
		label: "Terminal"
	},
	{
		kind: "pr",
		label: "Pull requests"
	}
];
function menuEntries() {
	return ENTRIES;
}
function createRegistry() {
	const bodies = /* @__PURE__ */ new Map();
	return {
		register(kind, body) {
			if (!bodies.has(kind)) bodies.set(kind, body);
		},
		get: (kind) => bodies.get(kind),
		kinds: () => [...bodies.keys()]
	};
}
function addPath(paths, path) {
	return paths.includes(path) ? paths : [...paths, path];
}
function dropPath(paths, path) {
	return paths.includes(path) ? paths.filter((p) => p !== path) : paths;
}
function renamePath(paths, from, to) {
	if (from === to) return paths;
	if (!paths.includes(from)) return addPath(paths, to);
	if (paths.includes(to)) return dropPath(paths, from);
	return paths.map((p) => p === from ? to : p);
}
var isResolved = (path) => path.startsWith("/");
function tabLabels(paths) {
	const parts = paths.map((p) => p.split("/").filter(Boolean));
	const name = (p) => p[p.length - 1] ?? "";
	const taken = /* @__PURE__ */ new Map();
	for (const p of parts) taken.set(name(p), (taken.get(name(p)) ?? 0) + 1);
	return parts.map((p, i) => {
		if ((taken.get(name(p)) ?? 0) < 2) return name(p) || paths[i];
		return p.length > 1 ? `${p[p.length - 2]}/${name(p)}` : name(p);
	});
}
var MAX_FILES = 100;
var MAX_PATH = 4096;
function parseJson(raw) {
	if (raw === null) return null;
	try {
		return JSON.parse(raw);
	} catch {
		return null;
	}
}
var isRecord = (v) => !!v && typeof v === "object" && !Array.isArray(v);
function cleanPaths(v) {
	if (!Array.isArray(v)) return [];
	const out = [];
	for (const p of v) if (typeof p === "string" && p && p.length <= MAX_PATH && !out.includes(p)) out.push(p);
	return out.slice(0, MAX_FILES);
}
var isEmpty = (c) => !c.files.length && !c.explorer && !c.pr;
function readStored(panel, legacy) {
	const out = {};
	const now = parseJson(panel);
	if (isRecord(now)) {
		for (const [card, entry] of Object.entries(now)) {
			if (!isRecord(entry)) continue;
			const stored = {
				files: cleanPaths(entry.files),
				explorer: entry.explorer === true,
				pr: entry.pr === true
			};
			if (!isEmpty(stored)) out[card] = stored;
		}
		return out;
	}
	const old = parseJson(legacy);
	if (isRecord(old)) for (const [card, path] of Object.entries(old)) {
		const files = cleanPaths([path]);
		if (files.length) out[card] = {
			files,
			explorer: false,
			pr: false
		};
	}
	return out;
}
function writeStored(cards) {
	const out = {};
	for (const [card, c] of Object.entries(cards)) {
		if (isEmpty(c)) continue;
		out[card] = {
			files: c.files,
			...c.explorer ? { explorer: true } : {},
			...c.pr ? { pr: true } : {}
		};
	}
	return JSON.stringify(out);
}
var sameItem = (a, b) => itemKey(a) === itemKey(b);
function select(item) {
	if (item.kind === "explorer" || item.kind === "pr") return { panel: item.kind };
	return item.kind === "term" ? {
		panel: "term",
		term: item.id
	} : {
		panel: "file",
		file: item.path
	};
}
function reconcile(items, place, last) {
	if (place.panel === "term" && items.some((i) => i.kind === "term" && i.id === place.term)) return void 0;
	if (place.panel === "file" && place.file !== null && items.some((i) => i.kind === "file" && i.path === place.file)) return;
	if (place.panel === "explorer" && items.some((i) => i.kind === "explorer")) return void 0;
	if (place.panel === "pr" && items.some((i) => i.kind === "pr")) return void 0;
	if (place.panel === "file" && place.file === null) {
		const files = items.filter((i) => i.kind === "file");
		const lastFile = files[files.length - 1];
		if (lastFile) return select(lastFile);
	}
	const pick = last && items.find((i) => sameItem(i, last)) || items[0];
	if (pick) return select(pick);
	return place.panel === null ? void 0 : {
		panel: null,
		term: null
	};
}
// src/app/panel/detach-pr.ts
var [errors, setErrors] = syncSignal(/* @__PURE__ */ new Map());
var detachError = (id) => errors().get(id) ?? null;
function setError(id, reason) {
	const next = new Map(errors());
	if (reason) next.set(id, reason);
	else next.delete(id);
	setErrors(next);
}
var [leaving, setLeaving] = syncSignal(/* @__PURE__ */ new Set());
var leaveKey = (id, url) => `${id} ${url}`;
var detaching = (id, url) => leaving().has(leaveKey(id, url));
async function detachPr(session, url) {
	const key = leaveKey(session.id, url);
	if (leaving().has(key)) return;
	setLeaving(/* @__PURE__ */ new Set([...leaving(), key]));
	try {
		const info = await api("DELETE", detachPath(session.id, url));
		if (info) applyCard(session, {
			...session.card(),
			prs: prsOf(info)
		});
		setError(session.id, null);
	} catch (err) {
		setError(session.id, err instanceof ApiError ? err.message : "Couldn't detach the pull request");
	} finally {
		const next = new Set(leaving());
		next.delete(key);
		setLeaving(next);
	}
}
// src/app/panel/merge-pr.ts
var key = (id, url) => `${id} ${url}`;
var [pending, setPending] = syncSignal(/* @__PURE__ */ new Set());
var [armed, setArmed] = syncSignal(/* @__PURE__ */ new Set());
var ARM_MS = 5e3;
var timers = /* @__PURE__ */ new Map();
var mergeArmed = (id, url) => armed().has(key(id, url));
function disarmMerge(id, url) {
	const k = key(id, url);
	clearTimeout(timers.get(k));
	timers.delete(k);
	if (!armed().has(k)) return;
	const next = new Set(armed());
	next.delete(k);
	setArmed(next);
}
function clickMerge(session, url, prNumber) {
	const k = key(session.id, url);
	if (mergeStep(armed().has(k), { number: prNumber }).click === "merge") {
		disarmMerge(session.id, url);
		mergePr(session, url, prNumber);
		return;
	}
	setArmed(/* @__PURE__ */ new Set([...armed(), k]));
	timers.set(k, setTimeout(() => disarmMerge(session.id, url), ARM_MS));
}
var [problems, setProblems] = syncSignal(/* @__PURE__ */ new Map());
var mergingPr = (id, url) => pending().has(key(id, url));
var mergeError = (id, url) => problems().get(key(id, url)) ?? null;
function setProblem(k, text) {
	const next = new Map(problems());
	if (text) next.set(k, text);
	else next.delete(k);
	setProblems(next);
}
async function mergePr(session, url, prNumber) {
	const k = key(session.id, url);
	if (pending().has(k)) return;
	setPending(/* @__PURE__ */ new Set([...pending(), k]));
	setProblem(k, null);
	try {
		const info = await api("POST", mergePath(session.id, url));
		if (info) {
			const prs = prsOf(info);
			applyCard(session, {
				...session.card(),
				prs
			});
			setProblem(k, mergeNotice(prs, url));
		}
	} catch (err) {
		setProblem(k, `#${prNumber}: ${err instanceof ApiError ? err.message : "Couldn't merge the pull request"}`);
	} finally {
		const next = new Set(pending());
		next.delete(k);
		setPending(next);
	}
}
// src/app/panel/description.ts
var PR_TABS = [{
	value: "description",
	label: "Description"
}, {
	value: "files",
	label: "Files changed"
}];
/** `GET /api/sessions/{id}/prs/description?url=<url>`, under the API client's `/api/sessions`. */
var prDescriptionPath = (id, url) => `/${id}/prs/description?url=${encodeURIComponent(url)}`;
var NO_DESCRIPTION = "No description provided.";
/** A worktree card's Description tab when it holds no PR. */
var NO_PR_YET = "No pull request yet";
/** What a screen reader calls one PR's description. */
var descriptionLabel = (pr) => `Description of #${pr.number}`;
// src/app/panel/pr-description.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<section class="pr-description flex min-w-0 flex-col gap-2"><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$2$2 = /* @__PURE__ */ template(`<p role=alert class="pr-description-error m-0 wrap-anywhere text-destructive text-xs">`);
var _tmpl$3$2 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">`);
var _tmpl$4$2 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">Loading`);
var _tmpl$5$2 = /* @__PURE__ */ template(`<div class="flex flex-col gap-6">`);
var _tmpl$6$2 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs pr-empty m-0">`);
var _tmpl$7$2 = /* @__PURE__ */ template(`<h3 class="m-0 flex flex-wrap items-center gap-2 font-normal">`);
var [tabs, setTabs] = syncSignal(/* @__PURE__ */ new Map());
/** The tab card `id`'s PR views show. */
var prTab = (id) => tabs().get(id) ?? "files";
/** Description | Files changed, and under them the one picked (`files` or `description`). */
function PrTabs(props) {
	const id = props.session.id;
	return createComponent(Tabs, {
		get value() {
			return prTab(id);
		},
		onValueChange: (value) => {
			if (value === "description" || value === "files") setTabs(new Map(tabs()).set(id, value));
		},
		get "class"() {
			return cn("pr-tabs gap-3", props.class);
		},
		get children() {
			return [
				createComponent(TabsList, {
					variant: "line",
					"aria-label": "Pull request view",
					get "class"() {
						return cn("h-8 gap-3", props.listClass);
					},
					get children() {
						return createComponent(For, {
							each: PR_TABS,
							children: (tab) => createComponent(TabsTrigger, {
								get value() {
									return tab.value;
								},
								class: "flex-none px-0.5 text-[.8125rem]",
								get children() {
									return tab.label;
								}
							})
						});
					}
				}),
				createComponent(TabsContent, {
					value: "description",
					class: "text-[.8125rem]",
					get children() {
						return createComponent(Show, {
							get when() {
								return prTab(id) === "description";
							},
							get children() {
								return props.description();
							}
						});
					}
				}),
				createComponent(TabsContent, {
					value: "files",
					class: "text-[.8125rem]",
					get children() {
						return createComponent(Show, {
							get when() {
								return prTab(id) === "files";
							},
							get children() {
								return props.files();
							}
						});
					}
				})
			];
		}
	});
}
var [loaded, setLoaded] = syncSignal(/* @__PURE__ */ new Map());
var tickets = /* @__PURE__ */ new Map();
var keyOf = (id, url) => `${id} ${url}`;
function put(key, value) {
	setLoaded(new Map(loaded()).set(key, value));
}
async function load$1(id, url) {
	const key = keyOf(id, url);
	const mine = (tickets.get(key) ?? 0) + 1;
	tickets.set(key, mine);
	put(key, {
		loading: true,
		data: loaded().get(key)?.data ?? null,
		error: null
	});
	try {
		const data = await api("GET", prDescriptionPath(id, url));
		if (tickets.get(key) === mine) put(key, {
			loading: false,
			data,
			error: null
		});
	} catch (err) {
		if (tickets.get(key) !== mine) return;
		put(key, {
			loading: false,
			data: null,
			error: err instanceof ApiError ? err.message : "Couldn't get the pull request's description"
		});
	}
}
var [md, setMd] = syncSignal(null);
var mdRequested = false;
function loadMd() {
	if (mdRequested) return;
	mdRequested = true;
	__vitePreload(() => import("./description-md.9rEkHvTF.js").then((m) => {
		setMd(m);
	}, (err) => {
		console.error(err);
		mdRequested = false;
	}), __vite__mapDeps([26,2,27,28,1,9,8,10,11,12,13,23,24,29]));
}
/** One PR's description, under `header` when given: asked for as it comes on screen
* (`on`: the Pull requests tab is shown), not again while it stays. */
function PrDescription(props) {
	const key = () => keyOf(props.session.id, props.pr.url);
	const mine = () => loaded().get(key());
	createEffect(() => props.on ? key() : null, (k) => {
		if (!k) return;
		const at = k.indexOf(" ");
		load$1(k.slice(0, at), k.slice(at + 1));
	});
	createEffect(() => !!mine()?.data?.body, (has) => {
		if (has) loadMd();
	});
	var _el$ = getNextElement(_tmpl$$2);
	var _el$2 = _el$.firstChild;
	var [_el$3, _el$4] = getNextMarker(_el$2.nextSibling);
	var _el$5 = _el$3.nextSibling;
	var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
	var _el$8 = _el$6.nextSibling;
	var [_el$9, _el$10] = getNextMarker(_el$8.nextSibling);
	var _el$11 = _el$9.nextSibling;
	var [_el$12, _el$13] = getNextMarker(_el$11.nextSibling);
	insert(_el$, scope(() => {
		return props.header;
	}), _el$3, _el$4);
	insert(_el$, createComponent(Show, {
		get when() {
			return mine()?.error;
		},
		children: (err) => (() => {
			var _el$14 = getNextElement(_tmpl$2$2);
			insert(_el$14, scope(() => {
				return err();
			}));
			return _el$14;
		})()
	}), _el$6, _el$7);
	insert(_el$, createComponent(Show, {
		get when() {
			return mine()?.data;
		},
		children: (data) => createComponent(Show, {
			get when() {
				return data().body;
			},
			get fallback() {
				var _el$15 = getNextElement(_tmpl$3$2);
				insert(_el$15, NO_DESCRIPTION);
				return _el$15;
			},
			children: (text) => createComponent(Show, {
				get when() {
					return md();
				},
				get fallback() {
					return getNextElement(_tmpl$4$2);
				},
				children: (m) => createComponent(Dynamic, {
					get component() {
						return m().DescriptionMarkdown;
					},
					get text() {
						return text();
					}
				})
			})
		})
	}), _el$9, _el$10);
	insert(_el$, scope((() => {
		var _c$ = memo(() => {
			return !!(mine()?.loading && !mine()?.data);
		});
		return () => {
			return _c$() ? getNextElement(_tmpl$4$2) : void 0;
		};
	})()), _el$12, _el$13);
	effect(() => descriptionLabel(props.pr), (_v$) => {
		setAttribute(_el$, "aria-label", _v$);
	});
	return _el$;
}
/** A worktree card's Description: each PR it holds, in added order, under `header`
* (its state, number and title); none, `NO_PR_YET`. */
function CardDescriptions(props) {
	return memo(() => {
		return memo(() => {
			return !!props.prs.length;
		})() ? (() => {
			var _el$18 = getNextElement(_tmpl$5$2);
			insert(_el$18, createComponent(For, {
				get each() {
					return props.prs;
				},
				keyed: (pr) => pr.url,
				children: (pr) => createComponent(PrDescription, {
					get session() {
						return props.session;
					},
					get pr() {
						return pr();
					},
					get on() {
						return props.on;
					},
					get header() {
						var _el$20 = getNextElement(_tmpl$7$2);
						insert(_el$20, scope(() => {
							return props.header(pr());
						}));
						return _el$20;
					}
				})
			}));
			return _el$18;
		})() : (() => {
			var _el$19 = getNextElement(_tmpl$6$2);
			insert(_el$19, NO_PR_YET);
			return _el$19;
		})();
	});
}
// src/app/panel/viewed.ts
var KEY = "tabsh.viewed";
function readText() {
	try {
		return localStorage.getItem(KEY);
	} catch {
		return null;
	}
}
var [ticks, setTicks] = syncSignal(readViewed(readText()));
function persist$1(change) {
	setTicks(change(ticks()));
	try {
		const now = readViewed(readText());
		const next = change(now);
		if (next === now) return;
		if (Object.keys(next).length) localStorage.setItem(KEY, writeViewed(next));
		else localStorage.removeItem(KEY);
	} catch {}
}
var tickOf = (card, list, path) => viewedPrint(ticks(), card, list, path);
function setTick(card, list, path, print) {
	if (tickOf(card, list, path) === print) return;
	persist$1((v) => withViewed(v, card, list, path, print));
}
function pruneViewedCards(cardIds) {
	persist$1((v) => pruneViewed(v, cardIds));
}
// src/app/panel/pr.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<span role=img class="inline-block w-4 shrink-0 text-center font-mono text-xs font-semibold data-[status=A]:text-[#166534] data-[status=D]:text-[#9f1239] data-[status=M]:text-[#92400e] data-[status=R]:text-[#5b21b6] dark:data-[status=A]:text-[#bbf7d0] dark:data-[status=D]:text-[#fecdd3] dark:data-[status=M]:text-[#fde68a] dark:data-[status=R]:text-[#ddd6fe]">`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<span class="change-path min-w-0 break-all text-left">`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<span class="text-muted-foreground text-xs shrink-0">`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<span>`);
var _tmpl$5$1 = /* @__PURE__ */ template(`<li class="change-row flex flex-col"><div class="change-head flex items-center gap-1 rounded-md bg-muted [--muted-foreground:color-mix(in_srgb,var(--foreground)_75%,var(--background))]"><!$><!/><div class="min-w-0 flex-1"></div><label class="text-muted-foreground text-xs change-viewed flex shrink-0 cursor-default items-center gap-1.5 px-1"><input type=checkbox class="m-0 size-3.5 accent-primary">Viewed</label></div><!$><!/>`);
var _tmpl$6$1 = /* @__PURE__ */ template(`<div>`);
var _tmpl$7$1 = /* @__PURE__ */ template(`<p class="change-skipped m-0 px-2 pb-1 text-muted-foreground text-xs">`);
var _tmpl$8 = /* @__PURE__ */ template(`<div class="flex flex-col gap-2"><!$><!/><!$><!/>`);
var _tmpl$9 = /* @__PURE__ */ template(`<div class="flex flex-wrap items-center gap-2"><!$><!/><!$><!/><!$><!/><span class="text-muted-foreground text-xs viewed-count">`);
var _tmpl$10 = /* @__PURE__ */ template(`<ul class="m-0 flex list-none flex-col gap-1 p-0">`);
var _tmpl$11 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">No changes yet`);
var _tmpl$12 = /* @__PURE__ */ template(`<span class="text-muted-foreground text-xs diff-layout-hint">`);
var _tmpl$13 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">`);
var _tmpl$14 = /* @__PURE__ */ template(`<div class="flex flex-col gap-2"><div class="flex items-center justify-between gap-2"><span class="text-muted-foreground text-xs">Changed files<!$><!/></span><!$><!/></div><!$><!/><!$><!/><!$><!/>`);
var _tmpl$15 = /* @__PURE__ */ template(`<p role=alert class="change-error m-0 wrap-anywhere text-destructive text-xs">`);
var _tmpl$16 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">Loading`);
var _tmpl$17 = /* @__PURE__ */ template(`<div class="pr-preview flex flex-col gap-2"><!$><!/><!$><!/><!$><!/>`);
var _tmpl$18 = /* @__PURE__ */ template(`<span class="pr-number font-mono">#<!$><!/>`);
var _tmpl$19 = /* @__PURE__ */ template(`<a target=_blank rel="noopener noreferrer">`);
var _tmpl$20 = /* @__PURE__ */ template(`<li><span></span><!$><!/><div>`);
var _tmpl$21 = /* @__PURE__ */ template(`<span class="pr-chevron col-start-3 row-start-2 flex h-6 items-center text-muted-foreground">`);
var _tmpl$22 = /* @__PURE__ */ template(`<li><!$><!/><div>`);
var _tmpl$23 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs pr-empty m-0">`);
var _tmpl$24 = /* @__PURE__ */ template(`<ul aria-label="Pull requests"class="m-0 flex list-none flex-col gap-1 p-0">`);
var _tmpl$25 = /* @__PURE__ */ template(`<ul aria-label="Pull requests"class="m-0 flex list-none flex-col gap-2 p-0">`);
var _tmpl$26 = /* @__PURE__ */ template(`<div class="pr-head flex items-start gap-2"><!$><!/><span class="flex h-6 shrink-0 items-center gap-2"></span><!$><!/><div class="pr-actions ml-auto flex shrink-0 items-center gap-2">`);
var _tmpl$27 = /* @__PURE__ */ template(`<div class=p-4>`);
var _tmpl$28 = /* @__PURE__ */ template(`<div class="flex flex-col gap-4 p-4 text-[.8125rem]"><div class="flex flex-col gap-2"><!$><!/><!$><!/><!$><!/></div><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$29 = /* @__PURE__ */ template(`<p role=alert class="pr-merge-error m-0 wrap-anywhere text-destructive text-xs">`);
var _tmpl$30 = /* @__PURE__ */ template(`<p role=alert class="pr-detach-error m-0 wrap-anywhere text-destructive text-xs">`);
var _tmpl$31 = /* @__PURE__ */ template(`<div class="flex flex-col gap-1"><span class="text-muted-foreground text-xs">Branch</span><code class="pr-branch break-all font-mono">`);
var _tmpl$32 = /* @__PURE__ */ template(`<div class="flex flex-wrap gap-2"><!$><!/><!$><!/>`);
var _tmpl$33 = /* @__PURE__ */ template(`<p class="pr-error m-0 wrap-anywhere text-destructive text-xs">`);
var _tmpl$34 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">No worktree`);
var _tmpl$35 = /* @__PURE__ */ template(`<section id=pr aria-label="Pull requests"class="absolute inset-0 overflow-auto bg-background">`);
var [shown$1, setShown] = syncSignal(false);
var showPr = (on) => {
	setShown(on);
};
var [view$1, setView] = syncSignal(null);
var ticket = 0;
async function load(id) {
	const mine = ++ticket;
	const now = view$1();
	setView({
		id,
		loading: true,
		data: now?.id === id ? now.data : null,
		error: null
	});
	try {
		const data = await api("GET", `/${id}/changes`);
		if (mine === ticket) setView({
			id,
			loading: false,
			data,
			error: null
		});
	} catch (err) {
		if (mine !== ticket) return;
		setView({
			id,
			loading: false,
			data: null,
			error: err instanceof ApiError ? err.message : "Couldn't list the changed files"
		});
	}
}
var ON_HEAD = "hover:bg-foreground/10 aria-expanded:hover:bg-foreground/10 dark:hover:bg-foreground/10";
var [diffs, setDiffs] = syncSignal(null);
var diffsRequested = false;
function loadDiffs() {
	if (diffsRequested) return;
	diffsRequested = true;
	__vitePreload(() => import("./diffs.DdPn_CId.js").then((m) => {
		setDiffs(m);
	}, (err) => {
		console.error(err);
		diffsRequested = false;
	}), __vite__mapDeps([30,1,2,31,10,32,28,29]));
}
var [layout, setLayout] = syncSignal(current.saved.diffLayout);
onSaved((s) => setLayout(s.diffLayout));
function ChangeRow(props) {
	const path = () => props.root === null ? null : changeFile(props.root, props.file);
	const struck = () => props.file.status === "D";
	let box;
	const body = [
		(() => {
			var _el$ = getNextElement(_tmpl$$1);
			insert(_el$, scope(() => {
				return props.file.status;
			}));
			effect(() => {
				return {
					e: statusLabel(props.file.status),
					t: props.file.status
				};
			}, ({ e, t }, _p$) => {
				e !== _p$?.e && setAttribute(_el$, "aria-label", e);
				t !== _p$?.t && setAttribute(_el$, "data-status", t);
			});
			return _el$;
		})(),
		(() => {
			var _el$2 = getNextElement(_tmpl$2$1);
			insert(_el$2, scope(() => {
				return props.file.path;
			}));
			return _el$2;
		})(),
		createComponent(Show, {
			get when() {
				return changeNote(props.file);
			},
			children: (note) => (() => {
				var _el$3 = getNextElement(_tmpl$3$1);
				insert(_el$3, scope(() => {
					return note();
				}));
				return _el$3;
			})()
		})
	];
	var _el$4 = getNextElement(_tmpl$5$1);
	var _el$5 = _el$4.firstChild;
	var _el$7 = _el$5.firstChild;
	var [_el$8, _el$9] = getNextMarker(_el$7.nextSibling);
	var _el$10 = _el$8.nextSibling;
	var _el$12 = _el$10.nextSibling.firstChild;
	var _el$13 = _el$5.nextSibling;
	var [_el$14, _el$15] = getNextMarker(_el$13.nextSibling);
	insert(_el$5, createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		get "class"() {
			return cn("change-toggle shrink-0 text-muted-foreground aria-expanded:bg-transparent aria-expanded:text-muted-foreground aria-expanded:hover:text-foreground", ON_HEAD);
		},
		get "aria-label"() {
			return diffToggleLabel(props.file.path);
		},
		get title() {
			return diffToggleLabel(props.file.path);
		},
		get "aria-expanded"() {
			return props.open ? "true" : "false";
		},
		onClick: () => props.onToggle(),
		get children() {
			var _el$6 = getNextElement(_tmpl$4$1);
			insert(_el$6, scope(() => {
				return icons.chevronRight();
			}));
			effect(() => readShallow(cn("flex transition-transform", props.open && "rotate-90")), (_v$, _$p) => {
				className(_el$6, _v$, _$p);
			});
			return _el$6;
		}
	}), _el$8, _el$9);
	insert(_el$10, createComponent(Show, {
		get when() {
			return path();
		},
		get fallback() {
			var _el$16 = getNextElement(_tmpl$6$1);
			insert(_el$16, body);
			effect(() => `flex items-baseline gap-2 px-2 py-1 text-muted-foreground${struck() ? " line-through" : ""}`, (_v$, _$p) => {
				className(_el$16, _v$, _$p);
			});
			return _el$16;
		},
		children: (abs) => createComponent(Button, {
			variant: "ghost",
			size: "sm",
			get "class"() {
				return cn("h-auto w-full justify-start gap-2 whitespace-normal px-2 py-1 font-normal", ON_HEAD);
			},
			onClick: () => openInPane(props.session, { text: abs() }),
			children: body
		})
	}));
	_el$12.addEventListener("change", () => props.onViewed?.(box.checked));
	var _ref$ = box;
	typeof _ref$ === "function" || Array.isArray(_ref$) ? ref(() => {
		return _ref$;
	}, _el$12) : box = _el$12;
	insert(_el$4, scope((() => {
		var _c$ = memo(() => {
			return !!props.open;
		});
		return () => {
			return _c$() ? [createComponent(Show, {
				get when() {
					return props.skipped;
				},
				children: (reason) => (() => {
					var _el$17 = getNextElement(_tmpl$7$1);
					insert(_el$17, scope(() => {
						return skippedNote(reason());
					}));
					return _el$17;
				})()
			}), createComponent(Show, {
				get when() {
					return props.section;
				},
				children: (section) => createComponent(Show, {
					get when() {
						return diffs();
					},
					children: (m) => createComponent(Dynamic, {
						get component() {
							return m().DiffBody;
						},
						get section() {
							return section();
						},
						get diffStyle() {
							return props.diffStyle;
						}
					})
				})
			})] : void 0;
		};
	})()), _el$14, _el$15);
	effect(() => {
		return {
			e: props.file.status,
			t: props.viewed,
			a: !props.onViewed,
			o: heldRead()
		};
	}, ({ e, t, a, o }, _p$) => {
		e !== _p$?.e && setAttribute(_el$4, "data-status", e);
		(t !== _p$?.t || !o) && setProperty(_el$12, "checked", t);
		a !== _p$?.a && setAttribute(_el$12, "disabled", a);
	});
	return _el$4;
}
function FileList(props) {
	const sections = createMemo(() => {
		const m = diffs();
		const patch = props.data.patch;
		return m && patch ? m.sectionsOf(patch) : /* @__PURE__ */ new Map();
	});
	const skippedBy = createMemo(() => new Map(props.data.skipped.map((s) => [s.path, s.reason])));
	const prints = createMemo(() => {
		if (props.data.patch && !diffs()) return null;
		const by = sections();
		const skipped = skippedBy();
		return new Map(props.data.files.map((f) => [f.path, diffPrint(f, by.get(f.path), skipped.get(f.path))]));
	});
	const card = props.session.id;
	const printOf = (path) => prints()?.get(path) ?? null;
	const viewedOf = (path) => isViewed(tickOf(card, props.list, path), printOf(path));
	const viewedN = () => props.data.files.filter((f) => viewedOf(f.path)).length;
	const [chosen, setChosen] = syncSignal(/* @__PURE__ */ new Map());
	const choiceKey = (path) => `${props.list}\n${path}`;
	const choose = (path, open, list = props.list) => {
		const key = `${list}\n${path}`;
		const next = new Map(chosen());
		if (open === null) next.delete(key);
		else next.set(key, open);
		setChosen(next);
	};
	const openOf = (path) => fileOpen(chosen().get(choiceKey(path)));
	const everyOpen = () => allOpen(props.data.files.map((f) => openOf(f.path)));
	const setAll = (open) => {
		const next = new Map(chosen());
		for (const f of props.data.files) next.set(choiceKey(f.path), open);
		setChosen(next);
	};
	createEffect(() => {
		const p = prints();
		const list = props.list;
		if (!p) return {
			list,
			stale: []
		};
		return {
			list,
			stale: props.data.files.flatMap((f) => {
				const tick = tickOf(card, list, f.path);
				return tick !== null && tick !== p.get(f.path) ? [f.path] : [];
			})
		};
	}, ({ list, stale }) => {
		for (const path of stale) {
			setTick(card, list, path, null);
			choose(path, null, list);
		}
	});
	const [width, setWidth] = syncSignal(0);
	const sized = new ResizeObserver((entries) => {
		for (const e of entries) setWidth(e.contentRect.width);
	});
	onCleanup(() => sized.disconnect());
	const diffStyle = createMemo(() => diffStyleFor(layout(), width()));
	const fits = () => diffStyleFor("split", width()) === "split";
	createEffect(() => !!props.data.patch, (has) => {
		if (has) loadDiffs();
	});
	var _el$18 = getNextElement(_tmpl$8);
	var _el$19 = _el$18.firstChild;
	var [_el$20, _el$21] = getNextMarker(_el$19.nextSibling);
	var _el$22 = _el$20.nextSibling;
	var [_el$23, _el$24] = getNextMarker(_el$22.nextSibling);
	ref(() => {
		return (el) => sized.observe(el);
	}, _el$18);
	insert(_el$18, scope((() => {
		var _c$2 = memo(() => {
			return !!props.data.files.length;
		});
		return () => {
			return _c$2() ? [(() => {
				var _el$25 = getNextElement(_tmpl$9);
				var _el$26 = _el$25.firstChild;
				var [_el$27, _el$28] = getNextMarker(_el$26.nextSibling);
				var _el$29 = _el$27.nextSibling;
				var [_el$30, _el$31] = getNextMarker(_el$29.nextSibling);
				var _el$32 = _el$30.nextSibling;
				var [_el$33, _el$34] = getNextMarker(_el$32.nextSibling);
				var _el$35 = _el$33.nextSibling;
				insert(_el$25, createComponent(SegmentedControl, {
					"aria-label": "Diff layout",
					class: "text-xs",
					get title() {
						return fits() ? void 0 : SPLIT_NARROW_HINT;
					},
					get value() {
						return diffStyle();
					},
					onValueChange: (value) => {
						if (value === "split" || value === "unified") saveSetting("diffLayout", value);
					},
					get children() {
						return [createComponent(SegmentedControlItem, {
							value: "split",
							class: "gap-1 px-2 py-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0",
							get disabled() {
								return !fits();
							},
							get children() {
								return [memo(() => {
									return icons.splitView();
								}), "Split"];
							}
						}), createComponent(SegmentedControlItem, {
							value: "unified",
							class: "gap-1 px-2 py-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0",
							get children() {
								return [memo(() => {
									return icons.stackedView();
								}), "Stacked"];
							}
						})];
					}
				}), _el$27, _el$28);
				insert(_el$25, scope((() => {
					var _c$3 = memo(() => {
						return !!(layout() === "split" && !fits());
					});
					return () => {
						return _c$3() ? (() => {
							var _el$38 = getNextElement(_tmpl$12);
							insert(_el$38, SPLIT_NARROW_HINT);
							return _el$38;
						})() : void 0;
					};
				})()), _el$30, _el$31);
				insert(_el$25, createComponent(Button, {
					variant: "ghost",
					size: "icon-xs",
					class: "ml-auto text-muted-foreground",
					get "aria-label"() {
						return toggleAllLabel(everyOpen());
					},
					get title() {
						return toggleAllLabel(everyOpen());
					},
					onClick: () => setAll(!everyOpen()),
					get children() {
						return memo(() => {
							return !!everyOpen();
						})() ? icons.shrink() : icons.expand();
					}
				}), _el$33, _el$34);
				insert(_el$35, scope(() => {
					return viewedCount(viewedN(), props.data.files.length);
				}));
				return _el$25;
			})(), (() => {
				var _el$36 = getNextElement(_tmpl$10);
				insert(_el$36, createComponent(For, {
					get each() {
						return props.data.files;
					},
					children: (file) => {
						const row = createMemo(() => {
							const print = printOf(file.path);
							return {
								print,
								viewed: isViewed(tickOf(card, props.list, file.path), print),
								open: openOf(file.path)
							};
						});
						return createComponent(ChangeRow, {
							get session() {
								return props.session;
							},
							get root() {
								return props.root;
							},
							file,
							get section() {
								return sections().get(file.path);
							},
							get skipped() {
								return skippedBy().get(file.path);
							},
							get diffStyle() {
								return diffStyle();
							},
							get open() {
								return row().open;
							},
							onToggle: () => choose(file.path, !row().open),
							get viewed() {
								return row().viewed;
							},
							get onViewed() {
								return row().print === null ? null : (on) => {
									setTick(card, props.list, file.path, on ? row().print : null);
									choose(file.path, null);
								};
							}
						});
					}
				}));
				effect(() => props.label, (_v$) => {
					setAttribute(_el$36, "aria-label", _v$);
				});
				return _el$36;
			})()] : getNextElement(_tmpl$11);
		};
	})()), _el$20, _el$21);
	insert(_el$18, createComponent(Show, {
		get when() {
			return unlisted(props.data.truncated);
		},
		children: (text) => (() => {
			var _el$39 = getNextElement(_tmpl$13);
			insert(_el$39, scope(() => {
				return text();
			}));
			return _el$39;
		})()
	}), _el$23, _el$24);
	return _el$18;
}
function ChangedFiles(props) {
	const mine = () => {
		const v = view$1();
		return v && v.id === props.session.id ? v : null;
	};
	var _el$40 = getNextElement(_tmpl$14);
	var _el$41 = _el$40.firstChild;
	var _el$42 = _el$41.firstChild;
	var _el$44 = _el$42.firstChild.nextSibling;
	var [_el$45, _el$46] = getNextMarker(_el$44.nextSibling);
	var _el$47 = _el$42.nextSibling;
	var [_el$48, _el$49] = getNextMarker(_el$47.nextSibling);
	var _el$50 = _el$41.nextSibling;
	var [_el$51, _el$52] = getNextMarker(_el$50.nextSibling);
	var _el$53 = _el$51.nextSibling;
	var [_el$54, _el$55] = getNextMarker(_el$53.nextSibling);
	var _el$56 = _el$54.nextSibling;
	var [_el$57, _el$58] = getNextMarker(_el$56.nextSibling);
	insert(_el$42, createComponent(Show, {
		get when() {
			return mine()?.data;
		},
		children: (data) => memo(() => {
			return ` since ${data().base}`;
		})
	}), _el$45, _el$46);
	insert(_el$41, createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		"aria-label": "Refresh",
		title: "Refresh",
		get disabled() {
			return mine()?.loading ?? true;
		},
		onClick: () => void load(props.session.id),
		get children() {
			return icons.refresh();
		}
	}), _el$48, _el$49);
	insert(_el$40, createComponent(Show, {
		get when() {
			return mine()?.error;
		},
		children: (err) => (() => {
			var _el$59 = getNextElement(_tmpl$15);
			insert(_el$59, scope(() => {
				return err();
			}));
			return _el$59;
		})()
	}), _el$51, _el$52);
	insert(_el$40, createComponent(Show, {
		get when() {
			return mine()?.data;
		},
		children: (data) => createComponent(FileList, {
			get session() {
				return props.session;
			},
			label: "Changed files",
			list: "",
			get root() {
				return data().root;
			},
			get data() {
				return data();
			}
		})
	}), _el$54, _el$55);
	insert(_el$40, scope((() => {
		var _c$4 = memo(() => {
			return !!(mine()?.loading && !mine()?.data);
		});
		return () => {
			return _c$4() ? getNextElement(_tmpl$16) : void 0;
		};
	})()), _el$57, _el$58);
	return _el$40;
}
var previewKey = (id, url) => `${id} ${url}`;
var [previews, setPreviews] = syncSignal(/* @__PURE__ */ new Map());
var previewTickets = /* @__PURE__ */ new Map();
function setPreview(key, p) {
	setPreviews(new Map(previews()).set(key, p));
}
async function loadPreview(id, url) {
	const key = previewKey(id, url);
	const mine = (previewTickets.get(key) ?? 0) + 1;
	previewTickets.set(key, mine);
	setPreview(key, {
		loading: true,
		data: previews().get(key)?.data ?? null,
		error: null
	});
	try {
		const data = await api("GET", prChangesPath(id, url));
		if (previewTickets.get(key) === mine) setPreview(key, {
			loading: false,
			data,
			error: null
		});
	} catch (err) {
		if (previewTickets.get(key) !== mine) return;
		setPreview(key, {
			loading: false,
			data: null,
			error: err instanceof ApiError ? err.message : "Couldn't get the pull request's changes"
		});
	}
}
var [picked, setPicked] = syncSignal(/* @__PURE__ */ new Map());
var focusNext = null;
function pick(id, url, focus) {
	const next = new Map(picked());
	if (url) next.set(id, url);
	else next.delete(id);
	focusNext = focus;
	setPicked(next);
}
var focusWhen = (name) => (el) => {
	if (focusNext !== name) return;
	focusNext = null;
	queueMicrotask(() => el.focus());
};
function PrPreview(props) {
	const mine = () => previews().get(previewKey(props.session.id, props.pr.url));
	var _el$61 = getNextElement(_tmpl$17);
	var _el$62 = _el$61.firstChild;
	var [_el$63, _el$64] = getNextMarker(_el$62.nextSibling);
	var _el$65 = _el$63.nextSibling;
	var [_el$66, _el$67] = getNextMarker(_el$65.nextSibling);
	var _el$68 = _el$66.nextSibling;
	var [_el$69, _el$70] = getNextMarker(_el$68.nextSibling);
	insert(_el$61, createComponent(Show, {
		get when() {
			return mine()?.error;
		},
		children: (err) => (() => {
			var _el$71 = getNextElement(_tmpl$15);
			insert(_el$71, scope(() => {
				return err();
			}));
			return _el$71;
		})()
	}), _el$63, _el$64);
	insert(_el$61, createComponent(Show, {
		get when() {
			return mine()?.data;
		},
		children: (data) => [createComponent(FileList, {
			get session() {
				return props.session;
			},
			get label() {
				return prFilesLabel(props.pr);
			},
			get list() {
				return props.pr.url;
			},
			root: null,
			get data() {
				return data();
			}
		}), createComponent(Show, {
			get when() {
				return partialNote(data().partial);
			},
			children: (text) => (() => {
				var _el$72 = getNextElement(_tmpl$13);
				insert(_el$72, scope(() => {
					return text();
				}));
				return _el$72;
			})()
		})]
	}), _el$66, _el$67);
	insert(_el$61, scope((() => {
		var _c$5 = memo(() => {
			return !!(mine()?.loading && !mine()?.data);
		});
		return () => {
			return _c$5() ? getNextElement(_tmpl$16) : void 0;
		};
	})()), _el$69, _el$70);
	return _el$61;
}
function PrState(props) {
	return [createComponent(Show, {
		get when() {
			return prBadge(props.pr.state);
		},
		children: (badge) => (() => {
			var _el$79 = getNextElement(_tmpl$4$1);
			insert(_el$79, scope(() => {
				return badge().label;
			}));
			effect(() => {
				return {
					e: readShallow(PR_BADGE),
					t: badge().state
				};
			}, ({ e, t }, _p$) => {
				className(_el$79, e, _p$?.e);
				t !== _p$?.t && setAttribute(_el$79, "data-state", t);
			});
			return _el$79;
		})()
	}), (() => {
		var _el$74 = getNextElement(_tmpl$18);
		var _el$76 = _el$74.firstChild.nextSibling;
		var [_el$77, _el$78] = getNextMarker(_el$76.nextSibling);
		insert(_el$74, scope(() => {
			return props.pr.number;
		}), _el$77, _el$78);
		return _el$74;
	})()];
}
function PrTitle(props) {
	return createComponent(Show, {
		get when() {
			return props.pr.title;
		},
		children: (title) => (() => {
			var _el$80 = getNextElement(_tmpl$4$1);
			insert(_el$80, scope(() => {
				return title();
			}));
			effect(() => readShallow(cn("pr-title min-w-0 break-words", props.class)), (_v$, _$p) => {
				className(_el$80, _v$, _$p);
			});
			return _el$80;
		})()
	});
}
function PrSummary(props) {
	return [createComponent(PrState, { get pr() {
		return props.pr;
	} }), createComponent(PrTitle, { get pr() {
		return props.pr;
	} })];
}
function PrActions(props) {
	return [
		createComponent(Show, {
			get when() {
				return canMerge(props.pr);
			},
			children: (_) => {
				const step = () => mergeStep(mergeArmed(props.session.id, props.pr.url), props.pr);
				return createComponent(Button, {
					size: "xs",
					class: "pr-merge",
					get "aria-label"() {
						return step().label;
					},
					get title() {
						return step().label;
					},
					get disabled() {
						return mergingPr(props.session.id, props.pr.url);
					},
					onClick: () => clickMerge(props.session, props.pr.url, props.pr.number),
					onBlur: () => disarmMerge(props.session.id, props.pr.url),
					get children() {
						return step().text;
					}
				});
			}
		}),
		(() => {
			var _el$81 = getNextElement(_tmpl$19);
			var _o$ = getOwner();
			insert(_el$81, scope(() => {
				return icons.github();
			}));
			effect(() => {
				return {
					e: readShallow(cn(buttonVariants({
						variant: "outline",
						size: "icon-xs"
					}), "pr-link")),
					t: openLabel(props.pr),
					a: openLabel(props.pr),
					o: props.pr.url
				};
			}, ({ e, t, a, o }, _p$) => {
				className(_el$81, e, _p$?.e);
				t !== _p$?.t && setAttribute(_el$81, "aria-label", t);
				a !== _p$?.a && setAttribute(_el$81, "title", a);
				o !== _p$?.o && setAttribute(_el$81, "href", o);
				claimElement(_el$81, _o$);
			});
			return _el$81;
		})(),
		createComponent(Button, {
			variant: "outline",
			size: "icon-xs",
			class: "pr-detach",
			get "aria-label"() {
				return detachLabel(props.pr);
			},
			get title() {
				return detachLabel(props.pr);
			},
			get disabled() {
				return detaching(props.session.id, props.pr.url);
			},
			onClick: () => void detachPr(props.session, props.pr.url),
			get children() {
				return icons.trash();
			}
		})
	];
}
var LINES = "grid items-start gap-x-2 gap-y-1";
var LINE_1 = "row-start-1 flex flex-wrap items-center gap-2";
var TITLE = "row-start-2 py-0.5";
var ACTIONS = "pr-actions row-start-2 flex items-center gap-2";
function PrRow(props) {
	return createComponent(Show, {
		get when() {
			return props.onPick;
		},
		get fallback() {
			var _el$82 = getNextElement(_tmpl$20);
			var _el$83 = _el$82.firstChild;
			var _el$84 = _el$83.nextSibling;
			var [_el$85, _el$86] = getNextMarker(_el$84.nextSibling);
			var _el$87 = _el$85.nextSibling;
			insert(_el$83, createComponent(PrState, { get pr() {
				return props.pr;
			} }));
			insert(_el$82, createComponent(PrTitle, {
				get pr() {
					return props.pr;
				},
				get "class"() {
					return cn("col-start-1", TITLE);
				}
			}), _el$85, _el$86);
			insert(_el$87, createComponent(PrActions, {
				get session() {
					return props.session;
				},
				get pr() {
					return props.pr;
				}
			}));
			effect(() => {
				return {
					e: readShallow(cn("pr-row grid-cols-[minmax(0,1fr)_auto]", LINES)),
					t: readShallow(cn("col-start-1", LINE_1)),
					a: readShallow(cn("col-start-2", ACTIONS))
				};
			}, ({ e, t, a }, _p$) => {
				className(_el$82, e, _p$?.e);
				className(_el$83, t, _p$?.t);
				className(_el$87, a, _p$?.a);
			});
			return _el$82;
		},
		children: (onPick) => (() => {
			var _el$88 = getNextElement(_tmpl$22);
			var _el$91 = _el$88.firstChild;
			var [_el$92, _el$93] = getNextMarker(_el$91.nextSibling);
			var _el$94 = _el$92.nextSibling;
			insert(_el$88, createComponent(Button, {
				ref: (el) => focusWhen(props.pr.url)(el),
				variant: "ghost",
				size: "sm",
				get "class"() {
					return cn("pr-pick col-span-full col-start-1 row-span-2 row-start-1 grid h-auto grid-cols-subgrid grid-rows-subgrid whitespace-normal px-1.5 py-1 text-left font-normal", LINES);
				},
				onClick: () => onPick()(),
				get children() {
					return [
						(() => {
							var _el$89 = getNextElement(_tmpl$4$1);
							insert(_el$89, createComponent(PrState, { get pr() {
								return props.pr;
							} }));
							effect(() => readShallow(cn("col-start-1", LINE_1)), (_v$, _$p) => {
								className(_el$89, _v$, _$p);
							});
							return _el$89;
						})(),
						createComponent(PrTitle, {
							get pr() {
								return props.pr;
							},
							get "class"() {
								return cn("col-start-1", TITLE);
							}
						}),
						(() => {
							var _el$90 = getNextElement(_tmpl$21);
							insert(_el$90, scope(() => {
								return icons.chevronRight();
							}));
							return _el$90;
						})()
					];
				}
			}), _el$92, _el$93);
			insert(_el$94, createComponent(PrActions, {
				get session() {
					return props.session;
				},
				get pr() {
					return props.pr;
				}
			}));
			effect(() => {
				return {
					e: readShallow(cn("pr-row grid-cols-[minmax(0,1fr)_auto_auto]", LINES)),
					t: readShallow(cn("relative col-start-2", ACTIONS))
				};
			}, ({ e, t }, _p$) => {
				className(_el$88, e, _p$?.e);
				className(_el$94, t, _p$?.t);
			});
			return _el$88;
		})()
	});
}
var byUrl = (pr) => pr.url;
function PlainPrs(props) {
	const id = props.session.id;
	const prs = () => props.session.card().prs;
	const view = createMemo(() => plainPrView(prs(), picked().get(id) ?? null));
	const prOf = (url) => prs().find((p) => p.url === url);
	return createComponent(Switch, { get children() {
		return [
			createComponent(Match, {
				get when() {
					return view().kind === "none";
				},
				get children() {
					var _el$95 = getNextElement(_tmpl$23);
					insert(_el$95, NO_PRS_HINT);
					return _el$95;
				}
			}),
			createComponent(Match, {
				get when() {
					return view().kind === "list";
				},
				get children() {
					var _el$96 = getNextElement(_tmpl$24);
					insert(_el$96, createComponent(For, {
						get each() {
							return prs();
						},
						keyed: byUrl,
						children: (pr) => createComponent(PrRow, {
							get session() {
								return props.session;
							},
							get pr() {
								return pr();
							},
							onPick: () => pick(id, pr().url, "back")
						})
					}));
					return _el$96;
				}
			}),
			createComponent(Match, {
				get when() {
					return memo(() => {
						return view().kind === "one";
					})() && prOf(view().url);
				},
				children: (pr) => [(() => {
					var _el$97 = getNextElement(_tmpl$25);
					insert(_el$97, createComponent(PrRow, {
						get session() {
							return props.session;
						},
						get pr() {
							return pr();
						}
					}));
					return _el$97;
				})(), createComponent(PrViews, {
					get session() {
						return props.session;
					},
					get pr() {
						return pr();
					}
				})]
			}),
			createComponent(Match, {
				get when() {
					return memo(() => {
						return view().kind === "diff";
					})() && prOf(view().url);
				},
				children: (pr) => [(() => {
					var _el$98 = getNextElement(_tmpl$26);
					var _el$99 = _el$98.firstChild;
					var [_el$100, _el$101] = getNextMarker(_el$99.nextSibling);
					var _el$102 = _el$100.nextSibling;
					var _el$103 = _el$102.nextSibling;
					var [_el$104, _el$105] = getNextMarker(_el$103.nextSibling);
					var _el$106 = _el$104.nextSibling;
					insert(_el$98, (() => {
						var _ref$2 = focusWhen("back");
						return createComponent(Button, {
							ref(r$) {
								(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && applyRef(_ref$2, r$);
							},
							variant: "outline",
							size: "icon-xs",
							"aria-label": BACK_LABEL,
							title: BACK_LABEL,
							onClick: () => pick(id, null, pr().url),
							get children() {
								return icons.chevronLeft();
							}
						});
					})(), _el$100, _el$101);
					insert(_el$102, createComponent(PrState, { get pr() {
						return pr();
					} }));
					insert(_el$98, createComponent(PrTitle, {
						get pr() {
							return pr();
						},
						class: "flex-1 py-0.5"
					}), _el$104, _el$105);
					insert(_el$106, createComponent(PrActions, {
						get session() {
							return props.session;
						},
						get pr() {
							return pr();
						}
					}));
					return _el$98;
				})(), createComponent(PrViews, {
					get session() {
						return props.session;
					},
					get pr() {
						return pr();
					}
				})]
			})
		];
	} });
}
function PrViews(props) {
	return createComponent(PrTabs, {
		get session() {
			return props.session;
		},
		files: () => createComponent(PrPreview, {
			get session() {
				return props.session;
			},
			get pr() {
				return props.pr;
			}
		}),
		description: () => createComponent(PrDescription, {
			get session() {
				return props.session;
			},
			get pr() {
				return props.pr;
			},
			get on() {
				return shown$1();
			}
		})
	});
}
function PrCard(props) {
	return memo(() => {
		return memo(() => {
			return !!props.session.card().branch;
		})() ? createComponent(PrTabs, {
			get session() {
				return props.session;
			},
			class: "gap-0 pt-3",
			listClass: "mx-4",
			files: () => createComponent(CardContent, { get session() {
				return props.session;
			} }),
			description: () => (() => {
				var _el$107 = getNextElement(_tmpl$27);
				insert(_el$107, createComponent(CardDescriptions, {
					get session() {
						return props.session;
					},
					get prs() {
						return props.session.card().prs;
					},
					get on() {
						return shown$1();
					},
					header: (pr) => createComponent(PrSummary, { pr })
				}));
				return _el$107;
			})()
		}) : createComponent(CardContent, { get session() {
			return props.session;
		} });
	});
}
function CardContent(props) {
	const card = () => props.session.card();
	var _el$108 = getNextElement(_tmpl$28);
	var _el$109 = _el$108.firstChild;
	var _el$110 = _el$109.firstChild;
	var [_el$111, _el$112] = getNextMarker(_el$110.nextSibling);
	var _el$113 = _el$111.nextSibling;
	var [_el$114, _el$115] = getNextMarker(_el$113.nextSibling);
	var _el$116 = _el$114.nextSibling;
	var [_el$117, _el$118] = getNextMarker(_el$116.nextSibling);
	var _el$119 = _el$109.nextSibling;
	var [_el$120, _el$121] = getNextMarker(_el$119.nextSibling);
	var _el$122 = _el$120.nextSibling;
	var [_el$123, _el$124] = getNextMarker(_el$122.nextSibling);
	var _el$125 = _el$123.nextSibling;
	var [_el$126, _el$127] = getNextMarker(_el$125.nextSibling);
	var _el$128 = _el$126.nextSibling;
	var [_el$129, _el$130] = getNextMarker(_el$128.nextSibling);
	insert(_el$109, scope((() => {
		var _c$6 = memo(() => {
			return !!card().branch;
		});
		return () => {
			return _c$6() ? memo(() => {
				return memo(() => {
					return !!card().prs.length;
				})() ? (() => {
					var _el$131 = getNextElement(_tmpl$25);
					insert(_el$131, createComponent(For, {
						get each() {
							return card().prs;
						},
						keyed: byUrl,
						children: (pr) => createComponent(PrRow, {
							get session() {
								return props.session;
							},
							get pr() {
								return pr();
							}
						})
					}));
					return _el$131;
				})() : void 0;
			}) : createComponent(PlainPrs, { get session() {
				return props.session;
			} });
		};
	})()), _el$111, _el$112);
	insert(_el$109, createComponent(For, {
		get each() {
			return card().prs;
		},
		keyed: byUrl,
		children: (pr) => createComponent(Show, {
			get when() {
				return mergeError(props.session.id, pr().url);
			},
			children: (err) => (() => {
				var _el$132 = getNextElement(_tmpl$29);
				insert(_el$132, scope(() => {
					return err();
				}));
				return _el$132;
			})()
		})
	}), _el$114, _el$115);
	insert(_el$109, createComponent(Show, {
		get when() {
			return detachError(props.session.id);
		},
		children: (err) => (() => {
			var _el$133 = getNextElement(_tmpl$30);
			insert(_el$133, scope(() => {
				return err();
			}));
			return _el$133;
		})()
	}), _el$117, _el$118);
	insert(_el$108, createComponent(Show, {
		get when() {
			return card().branch;
		},
		children: (branch) => (() => {
			var _el$134 = getNextElement(_tmpl$31);
			var _el$136 = _el$134.firstChild.nextSibling;
			insert(_el$136, scope(() => {
				return branch();
			}));
			return _el$134;
		})()
	}), _el$120, _el$121);
	insert(_el$108, scope((() => {
		var _c$7 = memo(() => {
			return !!canCreatePr(card());
		});
		return () => {
			return _c$7() ? (() => {
				var _el$137 = getNextElement(_tmpl$32);
				var _el$138 = _el$137.firstChild;
				var [_el$139, _el$140] = getNextMarker(_el$138.nextSibling);
				var _el$141 = _el$139.nextSibling;
				var [_el$142, _el$143] = getNextMarker(_el$141.nextSibling);
				insert(_el$137, createComponent(Button, {
					variant: "outline",
					size: "sm",
					get disabled() {
						return creatingPr(props.session.id);
					},
					onClick: () => createPr(props.session, false),
					get children() {
						return [memo(() => {
							return icons.arrowUpRight();
						}), "Create PR"];
					}
				}), _el$139, _el$140);
				insert(_el$137, createComponent(Button, {
					variant: "outline",
					size: "sm",
					get disabled() {
						return creatingPr(props.session.id);
					},
					onClick: () => createPr(props.session, true),
					get children() {
						return [memo(() => {
							return icons.arrowUpRight();
						}), "Create draft PR"];
					}
				}), _el$142, _el$143);
				return _el$137;
			})() : void 0;
		};
	})()), _el$123, _el$124);
	insert(_el$108, createComponent(Show, {
		get when() {
			return card().prError;
		},
		children: (err) => (() => {
			var _el$144 = getNextElement(_tmpl$33);
			insert(_el$144, scope(() => {
				return err();
			}));
			return _el$144;
		})()
	}), _el$126, _el$127);
	insert(_el$108, scope((() => {
		var _c$8 = memo(() => {
			return !!card().branch;
		});
		return () => {
			return _c$8() ? createComponent(ChangedFiles, { get session() {
				return props.session;
			} }) : getNextElement(_tmpl$34);
		};
	})()), _el$129, _el$130);
	return _el$108;
}
function PrBody() {
	const listed = createMemo(() => {
		const s = active();
		return shown$1() && s?.card().branch ? s.id : null;
	});
	createEffect(listed, (id) => {
		if (id) load(id);
		else {
			ticket++;
			setView(null);
		}
	});
	const previewed = createMemo(() => {
		const s = active();
		if (!shown$1() || !s || !previewsPrs(s.card().branch) || prTab(s.id) !== "files") return null;
		const v = plainPrView(s.card().prs, picked().get(s.id) ?? null);
		return v.kind === "one" || v.kind === "diff" ? previewKey(s.id, v.url) : null;
	});
	createEffect(previewed, (key) => {
		if (!key) return;
		const at = key.indexOf(" ");
		loadPreview(key.slice(0, at), key.slice(at + 1));
	});
	var _el$146 = getNextElement(_tmpl$35);
	insert(_el$146, createComponent(Show, {
		get when() {
			return active();
		},
		keyed: true,
		children: (s) => createComponent(PrCard, { session: s })
	}));
	effect(() => !shown$1(), (_v$) => {
		setAttribute(_el$146, "hidden", _v$);
	});
	return _el$146;
}
// src/app/files/remember.ts
var PANEL_KEY = "tabsh.panel";
var LEGACY_KEY = "tabsh.files";
function readRemembered() {
	try {
		return {
			panel: localStorage.getItem(PANEL_KEY),
			legacy: localStorage.getItem(LEGACY_KEY)
		};
	} catch {
		return {
			panel: null,
			legacy: null
		};
	}
}
function writeRemembered(text) {
	try {
		localStorage.setItem(PANEL_KEY, text);
		localStorage.removeItem(LEGACY_KEY);
	} catch {}
}
// src/app/panel/tabs.ts
var NONE = [];
var stored = (() => {
	const { panel, legacy } = readRemembered();
	const read = readStored(panel, legacy);
	if (legacy !== null) writeRemembered(writeStored(read));
	return read;
})();
var [lists, setLists] = syncSignal(Object.fromEntries(Object.entries(stored).map(([card, c]) => [card, c.files])));
var filesOf = (card) => card ? lists()[card] ?? NONE : NONE;
function persist(change) {
	const { panel, legacy } = readRemembered();
	const cards = readStored(panel, legacy);
	change(cards);
	writeRemembered(writeStored(cards));
}
var cardOf = (cards, card) => cards[card] ?? {
	files: NONE,
	explorer: false,
	pr: false
};
function set(card, paths) {
	const now = lists();
	if ((now[card] ?? NONE) === paths) return;
	const next = { ...now };
	if (paths.length) next[card] = paths;
	else delete next[card];
	setLists(next);
	persist((cards) => {
		cards[card] = {
			...cardOf(cards, card),
			files: paths
		};
	});
}
var addFile = (card, path) => set(card, addPath(filesOf(card), path));
var dropFile = (card, path) => set(card, dropPath(filesOf(card), path));
var renameFile = (card, from, to) => set(card, renamePath(filesOf(card), from, to));
function lastFileOf(card) {
	const files = filesOf(card);
	return files[files.length - 1] ?? null;
}
function openSet(key) {
	const [cards, setCards] = syncSignal(new Set(Object.entries(stored).flatMap(([card, c]) => c[key] ? [card] : [])));
	return {
		has: (card) => !!card && cards().has(card),
		ids: () => cards(),
		set(card, open) {
			const now = cards();
			const next = withOpen(now, card, open);
			if (next === now) return;
			setCards(next);
			persist((all) => {
				all[card] = {
					...cardOf(all, card),
					[key]: open
				};
			});
		}
	};
}
var explorers = openSet("explorer");
var prs = openSet("pr");
var explorerOf = explorers.has;
var setExplorerOf = explorers.set;
var prOf = prs.has;
var setPrOf = prs.set;
function pruneFiles(cardIds) {
	for (const card of explorers.ids()) if (!cardIds.includes(card)) explorers.set(card, false);
	for (const card of prs.ids()) if (!cardIds.includes(card)) prs.set(card, false);
	const now = lists();
	const gone = Object.keys(now).filter((id) => !cardIds.includes(id));
	if (!gone.length) return;
	const next = { ...now };
	for (const id of gone) delete next[id];
	setLists(next);
	persist((cards) => {
		for (const id of Object.keys(cards)) if (!cardIds.includes(id)) delete cards[id];
	});
}
var picks = /* @__PURE__ */ new Map();
var lastPick = (card) => picks.get(card) ?? null;
function setLastPick(card, item) {
	if (item) picks.set(card, item);
	else picks.delete(card);
}
// src/app/panel/panel.tsx
var _tmpl$ = /* @__PURE__ */ template(`<span>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span class="overflow-hidden text-ellipsis">`);
var _tmpl$3 = /* @__PURE__ */ template(`<div><!$><!/><!$><!/>`);
var _tmpl$4 = /* @__PURE__ */ template(`<span class="tab-dot text-primary"aria-hidden=true>●`);
var _tmpl$5 = /* @__PURE__ */ template(`<div id=panel-divider title="Drag to resize">`);
var _tmpl$6 = /* @__PURE__ */ template(`<aside id=panel aria-label=Panel class="flex min-w-0 flex-[0_1_min(calc(var(--panel-width,.45)*100%),max(0px,calc(100%_-_20rem_-_1px)))] flex-col bg-background max-[799px]:flex-[1_1_100%] pointer-coarse:[body:has(.term_.xterm-helper-textarea:focus)_&amp;]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))]"><div class="panel-bar flex h-[2.625rem] flex-none items-center gap-1 px-1.5 pointer-coarse:h-11"><!$><!/><!$><!/><!$><!/></div><div id=panel-body class="relative min-h-0 flex-1 overflow-hidden"><!$><!/><!$><!/><!$><!/><!$><!/><section id=files aria-label=File tabindex=-1 class="absolute inset-0 flex flex-col bg-background focus:outline-none"></section></div><!$><!/>`);
var _tmpl$7 = /* @__PURE__ */ template(`<nav aria-label="Open in panel"class="panel-empty absolute inset-0 flex flex-col items-center justify-center gap-2 p-2">`);
var bodies = createRegistry();
function TerminalBody(props) {
	const s = props.item.kind === "term" ? findTerm(props.item.id) : void 0;
	return s ? createComponent(TermHost, { session: s }) : null;
}
bodies.register("explorer", ExplorerBody);
bodies.register("pr", PrBody);
var [isNarrow, setIsNarrow] = syncSignal(narrow.matches);
var [panelExplorer, setPanelExplorer] = syncSignal(false);
var [panelPr, setPanelPr] = syncSignal(false);
var [panelFile, setPanelFile] = syncSignal(null);
var tabCount = (card) => {
	const sides = card === null ? 0 : store.sessions.find((c) => c.id === card)?.sides().length ?? 0;
	return (explorerOf(card) ? 1 : 0) + (prOf(card) ? 1 : 0) + sides + filesOf(card).length;
};
var renamed = /* @__PURE__ */ new Set();
var reloaded = () => performance.getEntriesByType("navigation")[0]?.type === "reload";
var [openedEmpty, setOpenedEmpty] = syncSignal(null);
var shown = () => {
	const card = active()?.id ?? null;
	if (isNarrow()) return tabCount(card) > 0 && panelCovers();
	return panelOpen() && (tabCount(card) > 0 || card !== null && openedEmpty() === card);
};
function togglePanel() {
	if (shown()) {
		setOpenedEmpty(null);
		setOpen(false);
		return;
	}
	const card = active()?.id ?? null;
	if (tabCount(card) === 0) setOpenedEmpty(card);
	setOpen(true);
	syncPanel();
}
function setOpen(on) {
	if (panelOpen() === on) return;
	setPanelOpenSignal(on);
	if (current.saved.panelOpen !== on) saveSetting("panelOpen", on);
	syncPanel();
}
function syncPanel() {
	syncTerminalVisibility();
	lookAtScreen();
	showExplorer(panelExplorer() && shown());
	showPr(panelPr() && shown());
}
var coversAgent = () => isNarrow() && shown();
function lookAtScreen() {
	for (const s of onScreen()) {
		if (!looked(s)) continue;
		s.setUnread(false);
		clearBell(s);
	}
}
function showAgent() {
	if (!panelCovers()) return;
	setPanelCovers(false);
	syncTerminalVisibility();
	lookAtScreen();
	setShownTurn({});
}
function mark() {
	const sides = active()?.sides() ?? [];
	if (sides.some((s) => s.bell())) return "bell";
	return sides.some((s) => s.unread()) ? "unread" : null;
}
async function addTerminal() {
	const card = store.active;
	if (!card) return;
	const info = await api("POST", "", { parent: card.id });
	if (!info) return;
	openSession(info);
	if (store.active !== card) return;
	if (narrow.matches) setPanelCovers(true);
	go({
		panel: "term",
		term: info.id
	});
}
function show(side) {
	const was = panelTerm() === side;
	setPanelCovers(true);
	if (was) {
		syncTerminalVisibility();
		lookAtScreen();
		setPanelTurn({});
	} else go({
		panel: "term",
		term: side.id
	});
}
function showFile(path) {
	const was = panelFile() === path;
	setPanelCovers(true);
	if (was) {
		syncTerminalVisibility();
		lookAtScreen();
	} else go({
		panel: "file",
		file: path
	});
}
function openOne(kind) {
	const was = kind === "explorer" ? panelExplorer() : panelPr();
	if (narrow.matches) setPanelCovers(true);
	else if (was) setOpen(true);
	if (narrow.matches && was) {
		syncTerminalVisibility();
		lookAtScreen();
	}
	go({ panel: kind });
}
var openExplorer = () => openOne("explorer");
var reveal = null;
function openPrTab(card, place = {}) {
	const at = here();
	if (at.tab === card && at.panel === "pr") {
		if (narrow.matches) {
			setPanelCovers(true);
			syncTerminalVisibility();
			lookAtScreen();
		} else setOpen(true);
	} else reveal = card;
	go({
		...place,
		tab: card,
		panel: "pr"
	});
}
function open(kind) {
	if (kind === "term") addTerminal();
	else if (isSingleton(kind)) openOne(kind);
}
function toggleExplorer() {
	const card = active()?.id ?? null;
	if (card && explorerOf(card) && panelExplorer() && shown()) closeExplorerTab(card);
	else openExplorer();
}
function searchFiles() {
	searchFiles$1();
	openExplorer();
}
var DOT = "[&:is(.unread,.bell)]:before:size-[.4rem] [&:is(.unread,.bell)]:before:flex-none [&:is(.unread,.bell)]:before:rounded-full [&:is(.unread,.bell)]:before:bg-muted-foreground [&:is(.unread,.bell)]:before:content-[''] [&.bell]:before:bg-bell";
var DOT_ON_BUTTON = "after:absolute after:top-1 after:right-1 after:size-1.5 after:rounded-full after:bg-muted-foreground after:content-[''] [&.bell]:after:bg-bell";
var entryIcon = (kind) => kind === "explorer" ? icons.explorer() : kind === "pr" ? icons.gitPullRequest() : icons.terminal();
var entriesFor = () => menuEntries();
function Entries(props) {
	const sides = () => active()?.sides() ?? [];
	const files = () => filesOf(active()?.id ?? null);
	const labels = createMemo(() => tabLabels(files()));
	return [memo(() => {
		return memo(() => {
			return !!(props.tabs && isNarrow() && sides().length + files().length > 0);
		})() ? [
			createComponent(For, {
				get each() {
					return sides();
				},
				children: (side) => createComponent(DropdownMenuItem, {
					onSelect: () => show(side),
					get children() {
						return [memo(() => {
							return icons.terminal();
						}), (() => {
							var _el$ = getNextElement(_tmpl$);
							insert(_el$, scope(() => {
								return side.name();
							}));
							return _el$;
						})()];
					}
				})
			}),
			createComponent(For, {
				get each() {
					return files();
				},
				children: (path, i) => createComponent(DropdownMenuItem, {
					onSelect: () => showFile(path),
					get children() {
						return [memo(() => {
							return icons.edit();
						}), (() => {
							var _el$2 = getNextElement(_tmpl$);
							insert(_el$2, scope(() => {
								return labels()[i()] ?? path;
							}));
							return _el$2;
						})()];
					}
				})
			}),
			createComponent(DropdownMenuSeparator, {})
		] : void 0;
	}), createComponent(For, {
		get each() {
			return entriesFor();
		},
		children: (entry) => createComponent(DropdownMenuItem, {
			onSelect: () => open(entry.kind),
			get children() {
				return [memo(() => {
					return entryIcon(entry.kind);
				}), (() => {
					var _el$3 = getNextElement(_tmpl$);
					insert(_el$3, scope(() => {
						return entry.label;
					}));
					return _el$3;
				})()];
			}
		})
	})];
}
function PanelButton() {
	const dot = () => shown() ? null : mark();
	return memo(() => {
		return memo(() => {
			return !!isNarrow();
		})() ? createComponent(PanelMenu, { dot }) : createComponent(Button, {
			variant: "ghost",
			size: "icon-sm",
			get "class"() {
				return cn("panel-btn relative aria-pressed:bg-muted", dot(), dot() && DOT_ON_BUTTON);
			},
			"aria-label": "Panel",
			get "aria-pressed"() {
				return shown() ? "true" : "false";
			},
			get title() {
				return shown() ? "Hide panel" : "Show panel";
			},
			onClick: togglePanel,
			get children() {
				return icons.panel();
			}
		});
	});
}
function PanelMenu(props) {
	const dot = props.dot;
	return createComponent(DropdownMenu, { get children() {
		return [createComponent(DropdownMenuTrigger, { render: (trigger) => createComponent(Button, merge(trigger, {
			variant: "ghost",
			size: "icon-sm",
			get "class"() {
				return cn("panel-btn relative", dot(), dot() && DOT_ON_BUTTON);
			},
			"aria-label": "Panel",
			title: "Panel",
			get children() {
				return icons.panel();
			}
		})) }), createComponent(DropdownMenuContent, {
			"aria-label": "Panel",
			side: "bottom",
			align: "end",
			class: "min-w-40",
			get children() {
				return createComponent(Entries, { tabs: true });
			}
		})];
	} });
}
var PANEL_TAB = "h-7 max-w-48 flex-none rounded-md pr-2.5 pl-6.5 [&_svg:not([class*='size-'])]:size-3.5";
var TAB_CLOSE = "absolute left-1 z-1 size-5 p-0 opacity-0 group-hover/panel-tab:opacity-100 focus-visible:opacity-100 group-[.selected]/panel-tab:opacity-100";
function TerminalTab(props) {
	const side = props.side;
	const selected = () => panelTerm() === side;
	var _el$4 = getNextElement(_tmpl$3);
	var _el$5 = _el$4.firstChild;
	var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
	var _el$9 = _el$6.nextSibling;
	var [_el$10, _el$11] = getNextMarker(_el$9.nextSibling);
	_el$4.addEventListener("auxclick", (e) => e.button === 1 && void closeSession(side));
	insert(_el$4, createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		class: TAB_CLOSE,
		get "aria-label"() {
			return `Close ${side.name()}`;
		},
		onClick: () => void closeSession(side),
		get children() {
			return icons.close();
		}
	}), _el$6, _el$7);
	insert(_el$4, (() => {
		var _ref$ = listen("click", () => selected() && requestAnimationFrame(() => side.term.focus()));
		return createComponent(TabsTrigger, {
			get value() {
				return itemKey({
					kind: "term",
					id: side.id
				});
			},
			get "class"() {
				return cn(PANEL_TAB, {
					unread: side.unread(),
					bell: side.bell()
				}, DOT);
			},
			ref(r$) {
				(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
			},
			get children() {
				return [memo(() => {
					return icons.terminal();
				}), (() => {
					var _el$8 = getNextElement(_tmpl$2);
					insert(_el$8, scope(() => {
						return side.name();
					}));
					return _el$8;
				})()];
			}
		});
	})(), _el$10, _el$11);
	effect(() => readShallow(cn("panel-tab group/panel-tab relative flex flex-none items-center", { selected: selected() })), (_v$, _$p) => {
		className(_el$4, _v$, _$p);
	});
	return _el$4;
}
function OneTab(props) {
	var _el$12 = getNextElement(_tmpl$3);
	var _el$13 = _el$12.firstChild;
	var [_el$14, _el$15] = getNextMarker(_el$13.nextSibling);
	var _el$17 = _el$14.nextSibling;
	var [_el$18, _el$19] = getNextMarker(_el$17.nextSibling);
	_el$12.addEventListener("auxclick", (e) => e.button === 1 && props.close());
	insert(_el$12, createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		class: TAB_CLOSE,
		get "aria-label"() {
			return `Close ${props.name ?? props.label}`;
		},
		get onClick() {
			return props.close;
		},
		get children() {
			return icons.close();
		}
	}), _el$14, _el$15);
	insert(_el$12, createComponent(TabsTrigger, {
		get value() {
			return itemKey({ kind: props.kind });
		},
		get "aria-label"() {
			return props.name;
		},
		class: PANEL_TAB,
		get children() {
			return [memo(() => {
				return memo(() => {
					return props.kind === "explorer";
				})() ? icons.explorer() : icons.gitPullRequest();
			}), (() => {
				var _el$16 = getNextElement(_tmpl$2);
				insert(_el$16, scope(() => {
					return props.label;
				}));
				return _el$16;
			})()];
		}
	}), _el$18, _el$19);
	effect(() => readShallow(cn("panel-tab group/panel-tab relative flex flex-none items-center", { selected: props.selected() })), (_v$, _$p) => {
		className(_el$12, _v$, _$p);
	});
	return _el$12;
}
function FileTab(props) {
	const key = itemKey({
		kind: "file",
		path: props.path
	});
	const selected = () => panelFile() === props.path;
	const dirty = () => dirtyFiles().has(`${props.card()}\0${props.path}`);
	const close = () => {
		const card = props.card();
		if (card) closeFileTab(card, props.path);
	};
	var _el$20 = getNextElement(_tmpl$3);
	var _el$21 = _el$20.firstChild;
	var [_el$22, _el$23] = getNextMarker(_el$21.nextSibling);
	var _el$26 = _el$22.nextSibling;
	var [_el$27, _el$28] = getNextMarker(_el$26.nextSibling);
	_el$20.addEventListener("auxclick", (e) => e.button === 1 && close());
	insert(_el$20, createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		class: TAB_CLOSE,
		get "aria-label"() {
			return `Close ${props.label}`;
		},
		onClick: close,
		get children() {
			return icons.close();
		}
	}), _el$22, _el$23);
	insert(_el$20, createComponent(TabsTrigger, {
		value: key,
		get title() {
			return props.path;
		},
		class: PANEL_TAB,
		get children() {
			return [
				createComponent(FileIcon, { get path() {
					return props.path;
				} }),
				(() => {
					var _el$24 = getNextElement(_tmpl$2);
					insert(_el$24, scope(() => {
						return props.label;
					}));
					return _el$24;
				})(),
				(() => {
					var _el$25 = getNextElement(_tmpl$4);
					effect(() => !dirty(), (_v$) => {
						setAttribute(_el$25, "hidden", _v$);
					});
					return _el$25;
				})()
			];
		}
	}), _el$27, _el$28);
	effect(() => readShallow(cn("panel-tab group/panel-tab relative flex flex-none items-center", { selected: selected() })), (_v$, _$p) => {
		className(_el$20, _v$, _$p);
	});
	return _el$20;
}
var sideIdsOf = (card) => (sessionList().find((c) => c.id === card)?.sides() ?? []).map((s) => s.id);
function neighbour(card, key) {
	const items = panelItems(explorerOf(card), sideIdsOf(card), filesOf(card), prOf(card));
	const at = items.findIndex((i) => itemKey(i) === key);
	return items[at + 1] ?? items[at - 1] ?? null;
}
function closeExplorerTab(card) {
	const place = here();
	if (place.tab === card && place.panel === "explorer") setLastPick(card, neighbour(card, itemKey({ kind: "explorer" })));
	setExplorerOf(card, false);
}
function closePrTab(card) {
	const place = here();
	if (place.tab === card && place.panel === "pr") setLastPick(card, neighbour(card, itemKey({ kind: "pr" })));
	setPrOf(card, false);
}
function closeFileTab(card, path) {
	if (!confirmClose(card, path)) return;
	const place = here();
	if (place.tab === card && place.panel === "file" && place.file === path) setLastPick(card, neighbour(card, itemKey({
		kind: "file",
		path
	})));
	forgetFile(card, path);
	dropFile(card, path);
}
function closeSelectedFile() {
	const { tab, panel, file } = here();
	if (tab && panel === "file" && file) closeFileTab(tab, file);
}
function Panel() {
	const sides = createMemo(() => active()?.sides() ?? []);
	const all = createMemo((prev) => sideSessions(prev ?? []));
	const files = createMemo(() => filesOf(active()?.id ?? null));
	const labels = createMemo(() => tabLabels(files()));
	const card = () => active()?.id ?? null;
	const selected = () => {
		if (panelExplorer()) return itemKey({ kind: "explorer" });
		if (panelPr()) return itemKey({ kind: "pr" });
		const s = panelTerm();
		if (s) return itemKey({
			kind: "term",
			id: s.id
		});
		const f = panelFile();
		return f ? itemKey({
			kind: "file",
			path: f
		}) : null;
	};
	return [(() => {
		var _el$29 = getNextElement(_tmpl$5);
		effect(() => {
			return {
				e: readShallow(cn(DIVIDER, "max-[799px]:hidden")),
				t: !shown()
			};
		}, ({ e, t }, _p$) => {
			className(_el$29, e, _p$?.e);
			t !== _p$?.t && setAttribute(_el$29, "hidden", t);
		});
		return _el$29;
	})(), (() => {
		var _el$30 = getNextElement(_tmpl$6);
		var _el$31 = _el$30.firstChild;
		var _el$32 = _el$31.firstChild;
		var [_el$33, _el$34] = getNextMarker(_el$32.nextSibling);
		var _el$35 = _el$33.nextSibling;
		var [_el$36, _el$37] = getNextMarker(_el$35.nextSibling);
		var _el$38 = _el$36.nextSibling;
		var [_el$39, _el$40] = getNextMarker(_el$38.nextSibling);
		var _el$41 = _el$31.nextSibling;
		var _el$42 = _el$41.firstChild;
		var [_el$43, _el$44] = getNextMarker(_el$42.nextSibling);
		var _el$45 = _el$43.nextSibling;
		var [_el$46, _el$47] = getNextMarker(_el$45.nextSibling);
		var _el$48 = _el$46.nextSibling;
		var [_el$49, _el$50] = getNextMarker(_el$48.nextSibling);
		var _el$51 = _el$49.nextSibling;
		var [_el$52, _el$53] = getNextMarker(_el$51.nextSibling);
		var _el$54 = _el$52.nextSibling;
		var _el$55 = _el$41.nextSibling;
		var [_el$56, _el$57] = getNextMarker(_el$55.nextSibling);
		insert(_el$31, createComponent(Button, {
			variant: "ghost",
			size: "icon-sm",
			class: "flex-none min-[800px]:hidden pointer-coarse:size-11",
			"aria-label": "Back to agent",
			title: "Back to agent",
			onClick: showAgent,
			get children() {
				return icons.back();
			}
		}), _el$33, _el$34);
		insert(_el$31, createComponent(Tabs, {
			get value() {
				return selected();
			},
			activation: "manual",
			onValueChange: (value) => {
				if (value === itemKey({ kind: "explorer" })) return go({ panel: "explorer" });
				if (value === itemKey({ kind: "pr" })) return go({ panel: "pr" });
				const id = sides().find((s) => itemKey({
					kind: "term",
					id: s.id
				}) === value)?.id;
				if (id) return go({
					panel: "term",
					term: id
				});
				const path = files().find((p) => itemKey({
					kind: "file",
					path: p
				}) === value);
				if (path) go({
					panel: "file",
					file: path
				});
			},
			class: "min-w-0 flex-1 gap-0",
			get children() {
				var _ref$2 = listen("wheel", (e) => {
					const strip = e.currentTarget;
					if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || strip.scrollWidth <= strip.clientWidth) return;
					e.preventDefault();
					strip.scrollLeft += e.deltaY;
				});
				return createComponent(TabsList, {
					variant: "pill",
					"aria-label": "Panel tabs",
					ref(r$) {
						(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && applyRef(_ref$2, r$);
					},
					class: "h-8 w-full justify-start gap-1 overflow-x-auto overflow-y-hidden p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
					get children() {
						return [
							createComponent(Show, {
								get when() {
									return explorerOf(card());
								},
								get children() {
									return createComponent(OneTab, {
										kind: "explorer",
										label: "Explorer",
										selected: panelExplorer,
										close: () => {
											const id = card();
											if (id) closeExplorerTab(id);
										}
									});
								}
							}),
							createComponent(For, {
								get each() {
									return sides();
								},
								children: (side) => createComponent(TerminalTab, { side })
							}),
							createComponent(For, {
								get each() {
									return files();
								},
								children: (path, i) => createComponent(FileTab, {
									card,
									path,
									get label() {
										return labels()[i()] ?? path;
									}
								})
							}),
							createComponent(Show, {
								get when() {
									return prOf(card());
								},
								get children() {
									return createComponent(OneTab, {
										kind: "pr",
										get label() {
											return prLabel(active()?.card().prs ?? []);
										},
										get name() {
											return prLabel(active()?.card().prs ?? []).replace(/^#/, "Pull request #");
										},
										selected: panelPr,
										close: () => {
											const id = card();
											if (id) closePrTab(id);
										}
									});
								}
							})
						];
					}
				});
			}
		}), _el$36, _el$37);
		insert(_el$31, scope((() => {
			var _c$ = memo(() => {
				return tabCount(card()) > 0;
			});
			return () => {
				return _c$() ? createComponent(DropdownMenu, { get children() {
					return [createComponent(DropdownMenuTrigger, { render: (trigger) => createComponent(Button, merge(trigger, {
						variant: "ghost",
						size: "icon-xs",
						class: "flex-none",
						"aria-label": "Add panel tab",
						title: "Add panel tab",
						get children() {
							return icons.plus();
						}
					})) }), createComponent(DropdownMenuContent, {
						"aria-label": "Panel",
						side: "bottom",
						align: "end",
						class: "min-w-40",
						get children() {
							return createComponent(Entries, {});
						}
					})];
				} }) : void 0;
			};
		})()), _el$39, _el$40);
		insert(_el$41, scope((() => {
			var _c$2 = memo(() => {
				return tabCount(card()) === 0;
			});
			return () => {
				return _c$2() ? (() => {
					var _el$58 = getNextElement(_tmpl$7);
					insert(_el$58, createComponent(For, {
						get each() {
							return entriesFor();
						},
						children: (entry) => createComponent(Button, {
							variant: "outline",
							size: "sm",
							class: "h-8 w-44 justify-start gap-2 px-3 font-normal",
							onClick: () => open(entry.kind),
							get children() {
								return [memo(() => {
									return entryIcon(entry.kind);
								}), memo(() => {
									return entry.label;
								})];
							}
						})
					}));
					return _el$58;
				})() : void 0;
			};
		})()), _el$43, _el$44);
		insert(_el$41, scope((() => {
			const Explorer = bodies.get("explorer");
			return Explorer ? createComponent(Explorer, { item: { kind: "explorer" } }) : null;
		})), _el$46, _el$47);
		insert(_el$41, scope((() => {
			const Pr = bodies.get("pr");
			return Pr ? createComponent(Pr, { item: { kind: "pr" } }) : null;
		})), _el$49, _el$50);
		insert(_el$41, createComponent(For, {
			get each() {
				return all();
			},
			children: (s) => {
				const Tab = bodies.get("term");
				return Tab ? createComponent(Tab, { get item() {
					return {
						kind: "term",
						id: s.id
					};
				} }) : null;
			}
		}), _el$52, _el$53);
		insert(_el$30, createComponent(KeyBar, { under: "panel" }), _el$56, _el$57);
		effect(() => {
			return {
				e: !shown(),
				t: panelFile() === null
			};
		}, ({ e, t }, _p$) => {
			e !== _p$?.e && setAttribute(_el$30, "hidden", e);
			t !== _p$?.t && setAttribute(_el$54, "hidden", t);
		});
		return _el$30;
	})()];
}
var [known, setKnown] = syncSignal(false);
function restorePanel() {
	setKnown(true);
}
var checked = /* @__PURE__ */ new Set();
function dropMissingFiles(card, selected) {
	if (checked.has(card)) return;
	checked.add(card);
	for (const path of filesOf(card)) {
		if (path === selected || !isResolved(path)) continue;
		fileVersion(daemonFetch, card, path).then((version) => {
			if (version === null && here().file !== path) dropFile(card, path);
		}).catch(() => checked.delete(card));
	}
}
function initPanel() {
	bodies.register("term", TerminalBody);
	onApply((s) => setOpen(s.panelOpen));
	narrow.addEventListener("change", () => setIsNarrow(narrow.matches));
	document.addEventListener("focusin", (e) => setPanelFocused(e.target instanceof Element && !!e.target.closest("#panel")));
	let leaving = false;
	addEventListener("pagehide", () => {
		leaving = true;
	});
	addEventListener("pageshow", () => {
		leaving = false;
	});
	onFileEvents({
		resolved: (card, from, to) => {
			renamed.add(from);
			renameFile(card, from, to);
		},
		dropped: (card, path) => {
			if (!leaving) dropFile(card, path);
		}
	});
	document.addEventListener("keydown", (e) => {
		if (!opensSearch(e, false) || !(e.target instanceof Element) || !e.target.closest("[aria-label=\"Panel tabs\"]")) return;
		e.preventDefault();
		searchFiles();
	});
	window.addEventListener("keydown", (e) => {
		const toggle = matchesKey(e, current.saved.keyToggleExplorer);
		if (!toggle && !matchesKey(e, current.saved.keySearchFiles) || modalOpen()) return;
		e.preventDefault();
		e.stopPropagation();
		if (toggle) toggleExplorer();
		else searchFiles();
	}, true);
	onPlace("panel", (to, from, _signal, initial) => {
		for (const old of renamed) if (to.file !== old) renamed.delete(old);
		const card = store.sessions.find((c) => c.id === to.tab) ?? null;
		const sides = card?.sides() ?? [];
		const pending = to.panel === "file" && to.file && !isResolved(to.file) ? to.file : null;
		if (card) dropMissingFiles(card.id, to.panel === "file" ? to.file : null);
		if (card && to.panel === "file" && to.file && !pending) addFile(card.id, to.file);
		if (card && to.panel === "explorer") setExplorerOf(card.id, true);
		if (card && to.panel === "pr") setPrOf(card.id, true);
		const files = card ? [...filesOf(card.id)] : [];
		if (pending && !files.includes(pending)) files.push(pending);
		const fix = reconcile(panelItems(card ? explorerOf(card.id) : false, sides.map((s) => s.id), files, card ? prOf(card.id) : false), to, card ? lastPick(card.id) : null);
		const want = {
			...to,
			...fix
		};
		const side = want.panel === "term" ? sides.find((s) => s.id === want.term) ?? null : null;
		const picked = side !== null && side !== panelTerm() && !fix && !initial && from.tab === to.tab;
		if (want.panel === null || from.tab !== to.tab) showAgent();
		const file = want.panel === "file" ? want.file : null;
		if (file && narrow.matches && !initial && !fix && from.tab === to.tab && from.file !== file) setPanelCovers(true);
		if ((want.panel === "explorer" || want.panel === "pr") && narrow.matches && !initial && !fix && from.tab === to.tab && from.panel !== want.panel) setPanelCovers(true);
		setPanelTerm(side);
		setPanelFile(file);
		setPanelExplorer(want.panel === "explorer");
		setPanelPr(want.panel === "pr");
		const userPick = !initial && navigationType() === "push" && from.tab === to.tab && (from.panel !== want.panel || from.term !== want.term || from.file !== want.file);
		const linked = initial && to.panel !== null && !reloaded();
		if (!narrow.matches && !fix && want.panel !== null && (userPick || linked)) setOpen(true);
		if (reveal !== null) {
			const asked = reveal;
			reveal = null;
			if (to.tab === asked && want.panel === "pr" && !fix && !initial) {
				if (narrow.matches) setPanelCovers(true);
				else setOpen(true);
			}
		}
		showExplorer(want.panel === "explorer" && shown());
		showPr(want.panel === "pr" && shown());
		if (card) {
			const pick = side ? {
				kind: "term",
				id: side.id
			} : file ? {
				kind: "file",
				path: file
			} : want.panel === "explorer" || want.panel === "pr" ? { kind: want.panel } : null;
			setLastPick(card.id, pick);
		}
		if (side && looked(side)) {
			side.setUnread(false);
			clearBell(side);
		}
		syncTerminalVisibility();
		if (picked) setPanelTurn({});
		return fix;
	});
	let lastCard = null;
	let lastCount = 0;
	createEffect(() => ({
		card: active()?.id ?? null,
		ids: (active()?.sides() ?? []).map((s) => s.id),
		files: filesOf(active()?.id ?? null),
		explorer: explorerOf(active()?.id ?? null),
		pr: prOf(active()?.id ?? null)
	}), ({ card, ids, files, explorer, pr }) => untrack(() => {
		const sameCard = card !== null && card === lastCard;
		lastCard = card;
		const count = tabCount(card);
		if (count > 0 || !sameCard) setOpenedEmpty(null);
		if (sameCard && lastCount > 0 && count === 0) syncPanel();
		lastCount = count;
		const place = here();
		if (!sameCard || place.tab !== card) return;
		if (place.panel === "file" && place.file && !isResolved(place.file)) return;
		if (place.panel === "file" && place.file && renamed.has(place.file)) return;
		const fix = reconcile(panelItems(explorer, ids, files, pr), place, lastPick(card));
		if (fix) go(fix, "replace");
	}));
	createEffect(() => panelExplorer() && shown(), (on) => showExplorer(on));
	createEffect(() => panelPr() && shown(), (on) => showPr(on));
	createEffect(() => known() ? sessionList().map((s) => s.id) : null, (ids) => {
		if (!ids) return;
		pruneFiles(ids);
		pruneViewedCards(ids);
	});
}
// src/app/welcome/welcome.ts
var view = () => __vitePreload(() => import("./view.BYjGGPj8.js"), __vite__mapDeps([33,1,2,7,8,9,10,11,12,13,16,14,17,3,6,15,18,23,24,25]));
var Welcome = later(() => view().then((m) => m.Welcome));
function showWelcome() {
	if (gateMode() !== null) return;
	Welcome.ready().then(view).then((m) => m.showWelcome(), console.error);
}
function takeWelcomeQuery() {
	const params = new URLSearchParams(location.search);
	if (!welcomeFromQuery(params)) return false;
	params.delete("welcome");
	const search = params.toString();
	history.replaceState(null, "", location.pathname + (search ? `?${search}` : "") + location.hash);
	return true;
}
function initWelcome() {
	if (takeWelcomeQuery() || !current.saved.welcomeSeen) showWelcome();
}
export { initExplorer as $, readDocument as A, approveVersion as B, approveGate as C, gateKey as D, envelope as E, snapshots as F, newestSnapshot as G, changedSince as H, SLICE_NAMES as I, pollState as J, nextPoll as K, SLICE_STATES as L, repoFilter as M, setRepoFilter as N, initFactory as O, shownVersions as P, waitingCount as Q, approveOffer as R, sessionMatches as S, closeFactory as T, factoryCards as U, buildAllLanes as V, laneId as W, readState as X, railOrder as Y, repoGroups as Z, initPalette as _, PanelButton as a, parseQuery as b, initPanel as c, searchFiles as d, initChime as et, toggleExplorer as f, Palette as g, DIVIDER as h, Panel as i, receivedAt as j, openFactory as k, openPrTab as l, KeyBar as m, initWelcome as n, previewChime as nt, closeSelectedFile as o, lastFileOf as p, otherCards as q, showWelcome as r, coversAgent as s, Welcome as t, playChime as tt, restorePanel as u, visits as v, approveNotes as w, recentFirst as x, itemMatches as y, approveQuestion as z };
