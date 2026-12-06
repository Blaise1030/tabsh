const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/view.MIIEKs5_.js","_astro/web.dev.Cycj7s1z.js","_astro/solid.dev.0vK90Kku.js","_astro/listen.FyvB8rK1.js","_astro/listing.B5BUw87T.js","_astro/palette.CLGanTCa.js","_astro/view.CfVTJxlM.js","_astro/links.DhVNBAGc.js","_astro/api.CQ14844t.js","_astro/sync-signal.D-_mCEbV.js","_astro/preload-helper.ClfaHOv8.js","_astro/events.Dp1GUFqR.js","_astro/sides.rBkmav1O.js","_astro/client.Bp2RwSXm.js","_astro/dialog.BN7ooMLi.js","_astro/keyboard.X5ed_1sM.js","_astro/card-menu.Dagk2K11.js","_astro/dom.EYV9LJ-C.js","_astro/press-keeps-focus.BX5OO_S7.js","_astro/typeahead.Bl39W1wq.js","_astro/announce.B_Sop5rY.js","_astro/input-group.BllBjY8S.js","_astro/textarea.C40i51yi.js","_astro/steps.DKh19ao3.js","_astro/view.CMQ4BjZR.js"])))=>i.map(i=>d[i]);
import { V as flush } from "./solid.dev.0vK90Kku.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { a as gateMode, d as watchUrl, i as daemonFetch } from "./client.Bp2RwSXm.js";
import { Et as matchesKey, O as store, S as onScreen, _ as isChatCard, _t as saveSetting, dt as applySettings, ft as current, ht as onApply, p as cycleTab, pt as keyHint, s as later, x as onActivate, xt as EXPLORER_WIDTH, y as newTabAt } from "./card-menu.Dagk2K11.js";
import { Et as focusAgentSurface, Tt as deliverAgentText } from "./links.DhVNBAGc.js";
import { E as here, S as back, T as go, g as openInPane, k as onPlace, w as forward } from "./api.CQ14844t.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { x as modalOpen } from "./view.CfVTJxlM.js";
import { c as rootName, i as folderOf, n as cdCommand, o as opensSearch, s as pastedPath, t as absolutePath, u as shown } from "./listing.B5BUw87T.js";
import { u as welcomeFromQuery } from "./steps.DKh19ao3.js";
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
var [open, setOpen] = syncSignal(false);
var [root, setRoot] = syncSignal(null);
var [note, setNote] = syncSignal(false);
var [message, setMessage] = syncSignal("");
var [width, setWidth] = syncSignal(null);
var [toDraw, setToDraw] = syncSignal(null);
var treeToDraw = toDraw;
var drawn = null;
var view$2 = null;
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
var isOpen$1 = () => open();
var treeShown = () => !!ready && message() === null;
function toggleExplorer() {
	go({ explorer: !here().explorer });
}
function searchFiles() {
	wantSearch = true;
	if (!here().explorer) go({ explorer: true });
	else if (treeShown()) openSearchSoon();
}
function openSearchSoon() {
	wantSearch = false;
	setTimeout(() => ready?.openSearch(), 0);
}
function initExplorer() {
	const mount = document.getElementById("explorer-tree");
	const divider = document.getElementById("explorer-divider");
	const button = document.getElementById("explorer-btn");
	button.onclick = toggleExplorer;
	keyHint(button, "Toggle file explorer", "keyToggleExplorer");
	mount.addEventListener("keydown", (e) => {
		if (!ready || !opensSearch(e, ready.isSearchOpen())) return;
		e.preventDefault();
		e.stopPropagation();
		ready.openSearch();
	}, true);
	window.addEventListener("keydown", (e) => {
		if (!matchesKey(e, current.saved.keyToggleExplorer) || modalOpen()) return;
		e.preventDefault();
		e.stopPropagation();
		toggleExplorer();
	}, true);
	window.addEventListener("keydown", (e) => {
		if (!matchesKey(e, current.saved.keySearchFiles) || modalOpen()) return;
		e.preventDefault();
		e.stopPropagation();
		searchFiles();
	}, true);
	onPlace("explorer", (to) => {
		const wasOpen = open();
		const heldFocus = wasOpen && !to.explorer && !!document.getElementById("explorer")?.contains(document.activeElement);
		setOpen(to.explorer);
		flush();
		if (to.explorer && !wasOpen) refresh();
		watch();
		const shownTerm = onScreen();
		if (heldFocus && shownTerm) focusAgentSurface(isChatCard(shownTerm), shownTerm.id, shownTerm.term);
		if (to.explorer !== current.saved.explorerOpen) saveSetting("explorerOpen", to.explorer);
	});
	onApply((s) => {
		setWidth(s.explorerWidth);
	});
	onActivate(() => {
		refresh();
		watch();
	});
	initResize(divider);
}
function initResize(divider) {
	const aside = document.getElementById("explorer");
	const ws = document.getElementById("workspace");
	let dragged = null;
	const widthAt = (x) => Math.round(Math.min(EXPLORER_WIDTH.max, Math.max(EXPLORER_WIDTH.min, aside.getBoundingClientRect().right - x)));
	divider.addEventListener("pointerdown", (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		divider.setPointerCapture(e.pointerId);
		ws.classList.add("dragging");
		dragged = widthAt(e.clientX);
	});
	divider.addEventListener("pointermove", (e) => {
		if (dragged === null) return;
		dragged = widthAt(e.clientX);
		setWidth(dragged);
	});
	const end = (e) => {
		if (dragged === null) return;
		const w = dragged;
		dragged = null;
		ws.classList.remove("dragging");
		if (e.type === "pointerup") saveSetting("explorerWidth", w);
		else applySettings(current.saved);
	};
	divider.addEventListener("pointerup", end);
	divider.addEventListener("pointercancel", end);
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
	await load(mine);
	if (mine === seq) live.settling = false;
}
async function load(mine) {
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
	const s = shown(l);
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
	view$2 ??= __vitePreload(() => import("./view.MIIEKs5_.js"), __vite__mapDeps([0,1,2,3,4])).catch((err) => {
		view$2 = null;
		throw err;
	});
	let v;
	try {
		v = await view$2;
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
	if (isChatCard(t) && onScreen() !== t) go({ term: null });
}
function say(text) {
	wantSearch = false;
	setNote(false);
	setMessage(text);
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
var view$1 = null;
var Palette = later(() => __vitePreload(() => import("./palette.CLGanTCa.js").then((m) => {
	view$1 = m;
	m.init();
	return m.Palette;
}), __vite__mapDeps([5,1,2,6,7,8,9,10,11,12,13,14,15,3,16,17,18,19,20,21,22,23])));
var seen = [];
var visits = () => seen;
var isOpen = () => !!view$1?.isOpened();
function openPalette(at = "root") {
	if (view$1 && isOpen()) view$1.closePalette();
	else go({ palette: at });
}
function openGroupPalette() {
	if (view$1 && isOpen()) {
		if (view$1.page() === "tabGrouping") view$1.closePalette();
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
		if (view$1) return view$1.step(to);
		if (!to.palette) return void 0;
		Palette.ready().then(() => {
			const fix = view$1?.step(here());
			if (fix) go(fix, "replace");
		}, console.error);
	});
	window.addEventListener("keydown", (e) => view$1?.recordKey(e), true);
	window.addEventListener("keydown", (e) => view$1?.editKey(e), true);
	window.addEventListener("keydown", (e) => view$1?.backKey(e), true);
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
// src/app/welcome/welcome.ts
var view = () => __vitePreload(() => import("./view.CMQ4BjZR.js"), __vite__mapDeps([24,1,2,7,8,9,10,11,12,16,13,17,3,6,14,15,23]));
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
export { previewChime as C, playChime as S, searchFiles as _, initPalette as a, width as b, parseQuery as c, drawTree as d, initExplorer as f, root as g, open as h, Palette as i, recentFirst as l, note as m, initWelcome as n, visits as o, message as p, showWelcome as r, itemMatches as s, Welcome as t, sessionMatches as u, toggleExplorer as v, initChime as x, treeToDraw as y };
