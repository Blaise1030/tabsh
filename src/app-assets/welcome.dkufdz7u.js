const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/view.MIIEKs5_.js","_astro/web.dev.Cycj7s1z.js","_astro/solid.dev.0vK90Kku.js","_astro/listen.FyvB8rK1.js","_astro/listing.B5BUw87T.js","_astro/palette._lp1hrJ5.js","_astro/view.BdquyKPo.js","_astro/links.sQY2NVnm.js","_astro/api.DK9Bnme3.js","_astro/sync-signal.D-_mCEbV.js","_astro/preload-helper.ClfaHOv8.js","_astro/events.Dp1GUFqR.js","_astro/sides.rBkmav1O.js","_astro/client.Bp2RwSXm.js","_astro/dialog.DiPgDZGM.js","_astro/keyboard.X5ed_1sM.js","_astro/card-menu.ldihgk7R.js","_astro/dom.zJtoOL51.js","_astro/press-keeps-focus.Cocy474r.js","_astro/dropdown-menu.CdXy8ABY.js","_astro/announce.B_Sop5rY.js","_astro/input-group.BDE3BDBA.js","_astro/textarea.Br6dhKlO.js","_astro/steps.COG1mOoM.js","_astro/view.Cis8ppsH.js"])))=>i.map(i=>d[i]);
import { J as untrack, O as merge, U as getOwner, a as Show, c as createComponent, d as createMemo, k as omit, n as For, p as createRenderEffect, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { E as template, _ as ref, a as applyRef, b as scope, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, m as insert, o as claimElement, s as className, u as effect, x as setAttribute } from "./web.dev.Cycj7s1z.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { a as gateMode, d as watchUrl, i as daemonFetch, l as uploadFile, n as api, t as ApiError } from "./client.Bp2RwSXm.js";
import { B as ctrlHeld, Ct as keyHint, D as panelCovers, F as setPanelTurn, G as syncTerminalVisibility, I as setShownTurn, L as store, Lt as matchesKey, M as setPanelCovers, N as setPanelFocused, O as panelTerm, P as setPanelTerm, S as newTabAt, St as current, T as onScreen, U as setCtrlHeld, V as openSession, W as sideSessions, b as looked, c as clearBell, d as active, g as focusedTerm, h as findTerm, j as sessionList, m as cycleTab, p as closeSession, q as typeKey, s as later, v as isChatCard, w as onActivate, z as TermHost } from "./card-menu.ldihgk7R.js";
import { At as deliverAgentText, H as createRovingFocus, M as checkName, _t as moveIndex, bt as stepFor, ct as animateOut, ht as idPart, jt as focusAgentSurface, lt as bindTabStop, st as animateIn, vt as orientationOf, yt as scrollToShow } from "./links.sQY2NVnm.js";
import { Dt as opensElsewhere, E as here, I as createParts, N as cn, P as cva, Pt as resolveSource, S as back, T as go, Tt as buttonElement, _t as selects, b as openInPane, bt as deriveFromOptions, f as icons, ft as onProps, g as forgetFile, gt as subscribe, h as dirtyFiles, j as Button, k as onPlace, m as confirmClose, nt as definePrimitive, q as createChange, w as forward, y as onFileEvents } from "./api.DK9Bnme3.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { d as writeStyle } from "./events.Dp1GUFqR.js";
import { s as isRTL } from "./sides.rBkmav1O.js";
import { n as DropdownMenuContent, o as DropdownMenuSeparator, r as DropdownMenuItem, s as DropdownMenuTrigger, t as DropdownMenu } from "./dropdown-menu.CdXy8ABY.js";
import { g as live$1, m as hiddenAttrs, n as DialogContent, p as bindFindable, r as DialogTitle, t as Dialog } from "./dialog.DiPgDZGM.js";
import { n as narrow } from "./dom.zJtoOL51.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { C as modalOpen, _ as prBadge, g as PR_BADGE } from "./view.BdquyKPo.js";
import { c as rootName, f as shellQuote, i as folderOf, n as cdCommand, o as opensSearch, s as pastedPath, t as absolutePath, u as shown$2 } from "./listing.B5BUw87T.js";
import { t as Textarea } from "./textarea.Br6dhKlO.js";
import { n as creatingPr, t as createPr } from "./create-pr.2bFOJxvx.js";
import { u as welcomeFromQuery } from "./steps.COG1mOoM.js";
// node_modules/@ui-sdk/core/dist/foundation/lists/item-icon.js
var marks = /* @__PURE__ */ new WeakMap();
function mark$1(el, attribute) {
	let counts = marks.get(el);
	if (!counts) marks.set(el, counts = {});
	counts[attribute] = (counts[attribute] ?? 0) + 1;
	if (counts[attribute] === 1) el.setAttribute(attribute, "");
	return () => {
		counts[attribute]--;
		if (counts[attribute] === 0) el.removeAttribute(attribute);
	};
}
var mirrorRule = "@layer ui-sdk{:where([data-mirror][aria-hidden]){display:inline-block}:where([data-mirror][aria-hidden]:dir(rtl)){scale:-1 1}}";
function addMirrorRule(doc) {
	writeStyle(doc, "ui-sdk-mirror", mirrorRule);
}
function placeIcon(el, placement, subscribe, found) {
	let unmarkItem;
	let unmarkList;
	let unsubscribe;
	let active = true;
	const place = () => {
		const item = el.parentElement?.closest(placement.item);
		if (!item) return false;
		if (!unmarkItem) {
			unmarkItem = mark$1(item, "data-has-icon");
			found(item);
		}
		if (!placement.list) return true;
		const list = item.parentElement?.closest(placement.list);
		if (list) unmarkList = mark$1(list, "data-has-icons");
		return !!list;
	};
	const placeOnChange = () => {
		if (!place()) return;
		unsubscribe?.();
		unsubscribe = void 0;
	};
	if (!place()) queueMicrotask(() => {
		if (active && !place()) unsubscribe = subscribe(placeOnChange);
	});
	return () => {
		active = false;
		unsubscribe?.();
		unmarkItem?.();
		unmarkList?.();
	};
}
function itemIconPart(placement) {
	return {
		props: {
			mirror: "boolean",
			id: "id",
			item: {
				kind: "string",
				from: "item.value"
			}
		},
		state: (state, { props }) => ({ mirror: !!props.mirror }),
		attrs: (state, { props }) => ({
			"aria-hidden": "true",
			"data-mirror": props.mirror ? "" : void 0
		}),
		bind(el, { api, props, id, store }) {
			addMirrorRule(el.ownerDocument);
			const found = (item) => queueMicrotask(() => {
				if (item.isConnected) checkName(item, "An item with only an icon", {
					component: placement.component,
					id
				});
			});
			const other = placement.subscribe?.(api);
			const subscribe = (listener) => {
				const offs = [store.subscribe(listener), other?.(listener)];
				return () => offs.forEach((off) => off?.());
			};
			const unplace = placeIcon(el, placement, subscribe, found);
			const unregister = placement.register?.(el, {
				api,
				props
			});
			return () => {
				unplace();
				unregister?.();
			};
		}
	};
}
var optionIcon = {
	item: "[role=\"option\"]",
	list: "[role=\"listbox\"]"
};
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
var [open$1, setOpen] = syncSignal(false);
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
	setOpen(on);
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
	await load$1(mine);
	if (mine === seq) live.settling = false;
}
async function load$1(mine) {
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
	view$3 ??= __vitePreload(() => import("./view.MIIEKs5_.js"), __vite__mapDeps([0,1,2,3,4])).catch((err) => {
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
var Palette = later(() => __vitePreload(() => import("./palette._lp1hrJ5.js").then((m) => {
	view$2 = m;
	m.init();
	return m.Palette;
}), __vite__mapDeps([5,1,2,6,7,8,9,10,11,12,13,14,15,3,16,17,18,19,20,21,22,23])));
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
var _tmpl$$3 = /* @__PURE__ */ template(`<div id=explorer-tree class="box-border min-h-0 flex-1 pt-1">`);
var _tmpl$2$3 = /* @__PURE__ */ template(`<section id=explorer aria-label=Files class="absolute inset-0 flex min-w-0 flex-col bg-background"><p id=explorer-root class="m-0 truncate px-3 pt-2 font-semibold text-muted-foreground text-xs"></p><p id=explorer-note class="m-0 px-3 pt-1 text-muted-foreground text-xs">Too many files to list, so only folders are shown.</p><!$><!/><p id=explorer-msg class="m-0 p-3 text-[.8125rem] text-muted-foreground">`);
var DIVIDER = "relative flex-[0_0_1px] touch-none before:absolute before:inset-y-0 before:-inset-x-[3px] before:z-6 before:cursor-col-resize before:content-[''] after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:z-6 after:h-8 after:w-1 after:-translate-1/2 after:rounded-[2px] after:bg-border after:transition-colors after:duration-150 after:content-[''] hover:after:bg-muted-foreground active:after:bg-muted-foreground";
function ExplorerBody() {
	const shown = open$1;
	const dir = root;
	const folders = note;
	const msg = message;
	const host = getNextElement(_tmpl$$3);
	createRenderEffect(() => ({
		treeShown: msg() === null,
		tree: treeToDraw(),
		on: shown()
	}), ({ treeShown, tree, on }) => {
		host.hidden = !treeShown;
		if (tree && treeShown && on) untrack(() => drawTree(host, tree));
	});
	var _el$2 = getNextElement(_tmpl$2$3);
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
// node_modules/@ui-sdk/core/dist/foundation/platform/layout.js
var isTransformed = (style) => style.transform !== "none" || style.translate !== "none" || style.scale !== "none" || style.rotate !== "none";
function movesRects(node, parent) {
	for (let el = node; el && el !== parent;) {
		if (el !== node && (el.scrollLeft || el.scrollTop) || isTransformed(getComputedStyle(el))) return true;
		el = el.parentElement;
	}
	return false;
}
function offsetIn(node, parent) {
	const offset = {
		x: node.offsetLeft + parent.clientLeft,
		y: node.offsetTop + parent.clientTop
	};
	if (parent === node.ownerDocument.body || movesRects(node, parent)) return offset;
	const rect = node.getBoundingClientRect();
	const parentRect = parent.getBoundingClientRect();
	const size = layoutSize(parent);
	const x = (rect.left - parentRect.left) * size.width / parentRect.width + parent.scrollLeft;
	const y = (rect.top - parentRect.top) * size.height / parentRect.height + parent.scrollTop;
	return {
		x: Math.abs(x - offset.x) < 1 ? x : offset.x,
		y: Math.abs(y - offset.y) < 1 ? y : offset.y
	};
}
function layoutOrigin(el) {
	let x = 0;
	let y = 0;
	for (let node = el; node; node = node.offsetParent) {
		const parent = node.offsetParent;
		if (!parent) {
			x += node.offsetLeft;
			y += node.offsetTop;
			continue;
		}
		const offset = offsetIn(node, parent);
		x += offset.x;
		y += offset.y;
	}
	return {
		x,
		y
	};
}
function layoutSize(el) {
	const style = getComputedStyle(el);
	const total = (...names) => names.reduce((sum, name) => sum + (parseFloat(style.getPropertyValue(name)) || 0), 0);
	const contentBox = style.boxSizing !== "border-box";
	const width = parseFloat(style.width) + (contentBox ? total("padding-left", "padding-right", "border-left-width", "border-right-width") : 0);
	const height = parseFloat(style.height) + (contentBox ? total("padding-top", "padding-bottom", "border-top-width", "border-bottom-width") : 0);
	return {
		width: Number.isFinite(width) ? width : el.offsetWidth,
		height: Number.isFinite(height) ? height : el.offsetHeight
	};
}
function scrollArea(container) {
	const style = getComputedStyle(container);
	const size = layoutSize(container);
	const edge = (start, end) => (parseFloat(style.getPropertyValue(start)) || 0) + (parseFloat(style.getPropertyValue(end)) || 0);
	const padding = (outer, border, offset, client) => {
		const inner = outer - border;
		return Math.abs(inner - client) < 1 ? inner : inner - Math.max(0, offset - client - Math.round(border));
	};
	return {
		width: container.scrollWidth > container.clientWidth ? container.scrollWidth : padding(size.width, edge("border-left-width", "border-right-width"), container.offsetWidth, container.clientWidth),
		height: container.scrollHeight > container.clientHeight ? container.scrollHeight : padding(size.height, edge("border-top-width", "border-bottom-width"), container.offsetHeight, container.clientHeight)
	};
}
function layoutBox(el, container) {
	const at = layoutOrigin(el);
	const origin = layoutOrigin(container);
	const left = at.x - origin.x - container.clientLeft;
	const top = at.y - origin.y - container.clientTop;
	const { width, height } = layoutSize(el);
	const area = scrollArea(container);
	return {
		left,
		top,
		width,
		height,
		right: area.width - (left + width),
		bottom: area.height - (top + height)
	};
}
// node_modules/@ui-sdk/core/dist/foundation/selection/indicator.js
function trackHover(options) {
	let hovered;
	let listened;
	const set = (item) => {
		if (item !== hovered) {
			hovered = item;
			options.onChange();
		}
	};
	const over = (event) => {
		if (event.pointerType === "touch" || !options.enabled()) return;
		const item = options.itemOf(event.target);
		if (item && !item.matches("[disabled], [aria-disabled=\"true\"]")) set(item);
	};
	const leave = () => set(void 0);
	const stop = () => {
		listened?.removeEventListener("pointerover", over);
		listened?.removeEventListener("pointerleave", leave);
		listened = void 0;
	};
	return {
		hovered: () => options.enabled() && hovered && listened?.contains(hovered) ? hovered : void 0,
		listen() {
			const list = options.list() ?? void 0;
			if (list === listened) return;
			stop();
			hovered = void 0;
			list?.addEventListener("pointerover", over);
			list?.addEventListener("pointerleave", leave);
			listened = list;
		},
		stop
	};
}
function bindIndicator(options) {
	const update = () => {
		const list2 = options.list();
		if (list2?.checkVisibility?.() === false) return;
		const item = hover.hovered() ?? options.active();
		options.write(item && list2 ? layoutBox(item, list2) : void 0);
	};
	const hover = trackHover({
		list: options.list,
		itemOf: (target) => {
			const item = target.closest(options.itemSelector);
			return item && options.list()?.contains(item) ? item : void 0;
		},
		enabled: options.followHover,
		onChange: update
	});
	const observer = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(update);
	const observed = /* @__PURE__ */ new Set();
	const remeasure = () => {
		const list2 = options.list();
		const targets = new Set(list2 ? [list2, ...list2.querySelectorAll(options.itemSelector)] : []);
		for (const target of observed) if (!targets.has(target)) {
			observed.delete(target);
			observer?.unobserve(target);
		}
		for (const target of targets) {
			if (observed.has(target)) continue;
			observed.add(target);
			observer?.observe(target);
		}
		hover.listen();
		update();
	};
	const unsubscribe = options.subscribe(remeasure);
	const flips = typeof MutationObserver === "undefined" ? void 0 : new MutationObserver(update);
	const list = options.list();
	const root = list && (list.ownerDocument.documentElement ?? globalThis.document?.documentElement);
	if (root) flips?.observe(root, {
		attributeFilter: ["dir"],
		subtree: true
	});
	queueMicrotask(remeasure);
	return () => {
		unsubscribe();
		observer?.disconnect();
		flips?.disconnect();
		hover.stop();
	};
}
function directionBetween(from, to, orientation) {
	if (!from || !to) return "none";
	const [a, b] = orientation === "vertical" ? [from.top, to.top] : [from.left, to.left];
	if (b === a) return "none";
	if (orientation === "vertical") return b > a ? "down" : "up";
	return b > a ? "right" : "left";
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
parts.Panel;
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
		line: "gap-1 bg-transparent"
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
	return cn("gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 group-data-[variant=default]/tabs-list:data-[selected]:shadow-sm group-data-[variant=line]/tabs-list:data-[selected]:shadow-none [&_svg:not([class*='size-'])]:size-4 relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 transition-all group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0", "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[selected]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[selected]:bg-transparent", "data-[selected]:bg-background data-[selected]:text-foreground dark:data-[selected]:border-input dark:data-[selected]:bg-input/30 dark:data-[selected]:text-foreground", "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:-bottom-1.25 group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[selected]:after:opacity-100", props.class);
} }));
// src/app/sessions/keybar.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<div class="keybar no-scrollbar fade-x hidden flex-none gap-1.5 overflow-x-auto px-2 py-1.5 pointer-coarse:flex [&amp;.fade-left]:[--fade-l:2.5rem] [&amp;.fade-right]:[--fade-r:2.5rem]"role=toolbar aria-label="Terminal keys"><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$2$2 = /* @__PURE__ */ template(`<input type=file multiple hidden>`);
var _tmpl$3$2 = /* @__PURE__ */ template(`<div class="flex justify-end gap-2"><!$><!/><!$><!/>`);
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
var KEY = "h-11 min-w-11 flex-none touch-manipulation rounded-md bg-muted px-2.5 text-sm font-medium text-foreground select-none hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background [&_svg]:mx-auto [&_svg]:size-4";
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
		var _el$ = getNextElement(_tmpl$$2);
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
			return key(...esc);
		}), _el$9, _el$10);
		insert(_el$, (() => {
			var _ref$2 = listen("pointerdown", keep);
			return createComponent(Button, {
				variant: "secondary",
				class: KEY,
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
			return rest.map((k) => key(...k));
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
function key(id, label, name) {
	var _ref$3 = listen("pointerdown", keep);
	return createComponent(Button, {
		variant: "secondary",
		class: KEY,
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
			class: KEY,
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
		var _el$17 = getNextElement(_tmpl$2$2);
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
							var _el$18 = getNextElement(_tmpl$3$2);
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
		class: KEY,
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
var changeNote = (f) => f.status === "R" && f.from ? `from ${f.from}` : null;
function changeFile(root, f) {
	return f.status === "D" ? null : `${root}/${f.path}`;
}
function unlisted(truncated) {
	if (truncated <= 0) return null;
	return `${truncated} more ${truncated === 1 ? "file" : "files"} not shown`;
}
var ENTRIES = [{
	kind: "explorer",
	label: "Explorer"
}, {
	kind: "term",
	label: "Terminal"
}];
var WORKTREE_ENTRIES = [...ENTRIES, {
	kind: "pr",
	label: "Pull request"
}];
function menuEntries(worktree = false) {
	return worktree ? WORKTREE_ENTRIES : ENTRIES;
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
function readStoredFiles(panel, legacy) {
	const out = {};
	const now = parseJson(panel);
	if (isRecord(now)) {
		for (const [card, entry] of Object.entries(now)) {
			const files = isRecord(entry) ? cleanPaths(entry.files) : [];
			if (files.length) out[card] = files;
		}
		return out;
	}
	const old = parseJson(legacy);
	if (isRecord(old)) for (const [card, path] of Object.entries(old)) {
		const files = cleanPaths([path]);
		if (files.length) out[card] = files;
	}
	return out;
}
function writeStoredFiles(lists) {
	const out = {};
	for (const [card, files] of Object.entries(lists)) if (files.length) out[card] = { files };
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
// src/app/panel/pr.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<span role=img class="inline-block w-4 shrink-0 text-center font-mono text-xs font-semibold data-[status=A]:text-[#166534] data-[status=D]:text-[#9f1239] data-[status=M]:text-[#92400e] data-[status=R]:text-[#5b21b6]">`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<span class="min-w-0 break-all text-left">`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<span class="text-muted-foreground text-xs shrink-0">`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<li class=change-row>`);
var _tmpl$5$1 = /* @__PURE__ */ template(`<div class="flex items-baseline gap-2 px-2 py-1 text-muted-foreground line-through">`);
var _tmpl$6$1 = /* @__PURE__ */ template(`<div class="flex flex-col gap-2"><div class="flex items-center justify-between gap-2"><span class="text-muted-foreground text-xs">Changed files<!$><!/></span><!$><!/></div><!$><!/><!$><!/><!$><!/>`);
var _tmpl$7 = /* @__PURE__ */ template(`<p role=alert class="change-error m-0 wrap-anywhere text-destructive text-xs">`);
var _tmpl$8 = /* @__PURE__ */ template(`<ul aria-label="Changed files"class="m-0 flex list-none flex-col p-0">`);
var _tmpl$9 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">No changes yet`);
var _tmpl$10 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">`);
var _tmpl$11 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">Loading`);
var _tmpl$12 = /* @__PURE__ */ template(`<div class="flex flex-col gap-4 p-4 text-[.8125rem]"><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$13 = /* @__PURE__ */ template(`<div class="flex flex-col gap-1"><span class="text-muted-foreground text-xs">Branch</span><code class="pr-branch break-all font-mono">`);
var _tmpl$14 = /* @__PURE__ */ template(`<div class="flex flex-wrap gap-2"><!$><!/><!$><!/>`);
var _tmpl$15 = /* @__PURE__ */ template(`<div class="flex flex-col gap-1"><span class="text-muted-foreground text-xs">Pull request</span><div class="flex flex-wrap items-center gap-2"><!$><!/><a class="pr-link inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline [&amp;>svg]:size-3.5"target=_blank rel="noopener noreferrer">Open pull request<!$><!/>`);
var _tmpl$16 = /* @__PURE__ */ template(`<span>`);
var _tmpl$17 = /* @__PURE__ */ template(`<p class="pr-error m-0 wrap-anywhere text-destructive text-xs">`);
var _tmpl$18 = /* @__PURE__ */ template(`<p class="text-muted-foreground text-xs m-0">No worktree`);
var _tmpl$19 = /* @__PURE__ */ template(`<section id=pr aria-label="Pull request"class="absolute inset-0 overflow-auto bg-background">`);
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
function ChangeRow(props) {
	const path = () => changeFile(props.root, props.file);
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
	var _el$4 = getNextElement(_tmpl$4$1);
	insert(_el$4, createComponent(Show, {
		get when() {
			return path();
		},
		get fallback() {
			var _el$5 = getNextElement(_tmpl$5$1);
			insert(_el$5, body);
			return _el$5;
		},
		children: (abs) => createComponent(Button, {
			variant: "ghost",
			size: "sm",
			class: "h-auto w-full justify-start gap-2 whitespace-normal px-2 py-1 font-normal",
			onClick: () => openInPane(props.session, { text: abs() }),
			children: body
		})
	}));
	effect(() => props.file.status, (_v$) => {
		setAttribute(_el$4, "data-status", _v$);
	});
	return _el$4;
}
function ChangedFiles(props) {
	const mine = () => {
		const v = view$1();
		return v && v.id === props.session.id ? v : null;
	};
	var _el$6 = getNextElement(_tmpl$6$1);
	var _el$7 = _el$6.firstChild;
	var _el$8 = _el$7.firstChild;
	var _el$10 = _el$8.firstChild.nextSibling;
	var [_el$11, _el$12] = getNextMarker(_el$10.nextSibling);
	var _el$13 = _el$8.nextSibling;
	var [_el$14, _el$15] = getNextMarker(_el$13.nextSibling);
	var _el$16 = _el$7.nextSibling;
	var [_el$17, _el$18] = getNextMarker(_el$16.nextSibling);
	var _el$19 = _el$17.nextSibling;
	var [_el$20, _el$21] = getNextMarker(_el$19.nextSibling);
	var _el$22 = _el$20.nextSibling;
	var [_el$23, _el$24] = getNextMarker(_el$22.nextSibling);
	insert(_el$8, createComponent(Show, {
		get when() {
			return mine()?.data;
		},
		children: (data) => memo(() => {
			return ` since ${data().base}`;
		})
	}), _el$11, _el$12);
	insert(_el$7, createComponent(Button, {
		variant: "outline",
		size: "xs",
		get disabled() {
			return mine()?.loading ?? true;
		},
		onClick: () => void load(props.session.id),
		children: "Refresh"
	}), _el$14, _el$15);
	insert(_el$6, createComponent(Show, {
		get when() {
			return mine()?.error;
		},
		children: (err) => (() => {
			var _el$25 = getNextElement(_tmpl$7);
			insert(_el$25, scope(() => {
				return err();
			}));
			return _el$25;
		})()
	}), _el$17, _el$18);
	insert(_el$6, createComponent(Show, {
		get when() {
			return mine()?.data;
		},
		children: (data) => [memo(() => {
			return memo(() => {
				return !!data().files.length;
			})() ? (() => {
				var _el$26 = getNextElement(_tmpl$8);
				insert(_el$26, createComponent(For, {
					get each() {
						return data().files;
					},
					children: (file) => createComponent(ChangeRow, {
						get session() {
							return props.session;
						},
						get root() {
							return data().root;
						},
						file
					})
				}));
				return _el$26;
			})() : getNextElement(_tmpl$9);
		}), createComponent(Show, {
			get when() {
				return unlisted(data().truncated);
			},
			children: (text) => (() => {
				var _el$28 = getNextElement(_tmpl$10);
				insert(_el$28, scope(() => {
					return text();
				}));
				return _el$28;
			})()
		})]
	}), _el$20, _el$21);
	insert(_el$6, scope((() => {
		var _c$ = memo(() => {
			return !!(mine()?.loading && !mine()?.data);
		});
		return () => {
			return _c$() ? getNextElement(_tmpl$11) : void 0;
		};
	})()), _el$23, _el$24);
	return _el$6;
}
function PrCard(props) {
	const card = () => props.session.card();
	var _el$30 = getNextElement(_tmpl$12);
	var _el$31 = _el$30.firstChild;
	var [_el$32, _el$33] = getNextMarker(_el$31.nextSibling);
	var _el$34 = _el$32.nextSibling;
	var [_el$35, _el$36] = getNextMarker(_el$34.nextSibling);
	var _el$37 = _el$35.nextSibling;
	var [_el$38, _el$39] = getNextMarker(_el$37.nextSibling);
	var _el$40 = _el$38.nextSibling;
	var [_el$41, _el$42] = getNextMarker(_el$40.nextSibling);
	insert(_el$30, createComponent(Show, {
		get when() {
			return card().branch;
		},
		children: (branch) => (() => {
			var _el$43 = getNextElement(_tmpl$13);
			var _el$45 = _el$43.firstChild.nextSibling;
			insert(_el$45, scope(() => {
				return branch();
			}));
			return _el$43;
		})()
	}), _el$32, _el$33);
	insert(_el$30, createComponent(Show, {
		get when() {
			return card().prUrl;
		},
		get fallback() {
			return createComponent(Show, {
				get when() {
					return card().branch;
				},
				get children() {
					var _el$46 = getNextElement(_tmpl$14);
					var _el$47 = _el$46.firstChild;
					var [_el$48, _el$49] = getNextMarker(_el$47.nextSibling);
					var _el$50 = _el$48.nextSibling;
					var [_el$51, _el$52] = getNextMarker(_el$50.nextSibling);
					insert(_el$46, createComponent(Button, {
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
					}), _el$48, _el$49);
					insert(_el$46, createComponent(Button, {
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
					}), _el$51, _el$52);
					return _el$46;
				}
			});
		},
		children: (url) => (() => {
			var _el$53 = getNextElement(_tmpl$15);
			var _el$55 = _el$53.firstChild.nextSibling;
			var _el$56 = _el$55.firstChild;
			var [_el$57, _el$58] = getNextMarker(_el$56.nextSibling);
			var _el$59 = _el$57.nextSibling;
			var _el$61 = _el$59.firstChild.nextSibling;
			var [_el$62, _el$63] = getNextMarker(_el$61.nextSibling);
			var _o$ = getOwner();
			insert(_el$55, createComponent(Show, {
				get when() {
					return prBadge(card().prState);
				},
				children: (badge) => (() => {
					var _el$64 = getNextElement(_tmpl$16);
					insert(_el$64, scope(() => {
						return badge().label;
					}));
					effect(() => {
						return {
							e: readShallow(PR_BADGE),
							t: badge().state
						};
					}, ({ e, t }, _p$) => {
						className(_el$64, e, _p$?.e);
						t !== _p$?.t && setAttribute(_el$64, "data-state", t);
					});
					return _el$64;
				})()
			}), _el$57, _el$58);
			insert(_el$59, scope(() => {
				return icons.arrowUpRight();
			}), _el$62, _el$63);
			effect(() => url(), (_v$) => {
				setAttribute(_el$59, "href", _v$);
				claimElement(_el$59, _o$);
			});
			return _el$53;
		})()
	}), _el$35, _el$36);
	insert(_el$30, createComponent(Show, {
		get when() {
			return card().prError;
		},
		children: (err) => (() => {
			var _el$65 = getNextElement(_tmpl$17);
			insert(_el$65, scope(() => {
				return err();
			}));
			return _el$65;
		})()
	}), _el$38, _el$39);
	insert(_el$30, scope((() => {
		var _c$2 = memo(() => {
			return !!card().branch;
		});
		return () => {
			return _c$2() ? createComponent(ChangedFiles, { get session() {
				return props.session;
			} }) : getNextElement(_tmpl$18);
		};
	})()), _el$41, _el$42);
	return _el$30;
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
	var _el$67 = getNextElement(_tmpl$19);
	insert(_el$67, createComponent(Show, {
		get when() {
			return active();
		},
		keyed: true,
		children: (s) => createComponent(PrCard, { session: s })
	}));
	effect(() => !shown$1(), (_v$) => {
		setAttribute(_el$67, "hidden", _v$);
	});
	return _el$67;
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
var [lists, setLists] = syncSignal((() => {
	const { panel, legacy } = readRemembered();
	const read = readStoredFiles(panel, legacy);
	if (legacy !== null) writeRemembered(writeStoredFiles(read));
	return read;
})());
var filesOf = (card) => card ? lists()[card] ?? NONE : NONE;
function persist(change) {
	const { panel, legacy } = readRemembered();
	const stored = readStoredFiles(panel, legacy);
	change(stored);
	writeRemembered(writeStoredFiles(stored));
}
function set(card, paths) {
	const now = lists();
	if ((now[card] ?? NONE) === paths) return;
	const next = { ...now };
	if (paths.length) next[card] = paths;
	else delete next[card];
	setLists(next);
	persist((stored) => {
		if (paths.length) stored[card] = paths;
		else delete stored[card];
	});
}
var addFile = (card, path) => set(card, addPath(filesOf(card), path));
var dropFile = (card, path) => set(card, dropPath(filesOf(card), path));
var renameFile = (card, from, to) => set(card, renamePath(filesOf(card), from, to));
function lastFileOf(card) {
	const files = filesOf(card);
	return files[files.length - 1] ?? null;
}
function openSet() {
	const [cards, setCards] = syncSignal(/* @__PURE__ */ new Set());
	return {
		has: (card) => !!card && cards().has(card),
		ids: () => cards(),
		set(card, open) {
			const now = cards();
			const next = withOpen(now, card, open);
			if (next !== now) setCards(next);
		}
	};
}
var explorers = openSet();
var prs = openSet();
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
	persist((stored) => {
		for (const id of Object.keys(stored)) if (!cardIds.includes(id)) delete stored[id];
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
var _tmpl$6 = /* @__PURE__ */ template(`<aside id=panel aria-label=Panel class="flex min-w-0 flex-[0_1_min(calc(var(--panel-width,.45)*100%),max(0px,calc(100%_-_20rem_-_1px)))] flex-col bg-background max-[799px]:flex-[1_1_100%] pointer-coarse:[body:has(.term_.xterm-helper-textarea:focus)_&amp;]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))]"><div class="panel-bar flex h-9 flex-none items-center gap-1 px-1.5 pointer-coarse:h-11"><!$><!/><!$><!/><!$><!/></div><div id=panel-body class="relative min-h-0 flex-1 overflow-hidden"><!$><!/><!$><!/><!$><!/><section id=files aria-label=File tabindex=-1 class="absolute inset-0 flex flex-col bg-background focus:outline-none"></section></div><!$><!/>`);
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
var shown = () => {
	const card = active()?.id ?? null;
	return (explorerOf(card) ? 1 : 0) + (prOf(card) ? 1 : 0) + (active()?.sides().length ?? 0) + filesOf(card).length > 0 && (!isNarrow() || panelCovers());
};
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
	if (narrow.matches && was) {
		syncTerminalVisibility();
		lookAtScreen();
	}
	go({ panel: kind });
}
var openExplorer = () => openOne("explorer");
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
			return menuEntries(isWorktree(active()?.card().branch));
		},
		children: (entry) => createComponent(DropdownMenuItem, {
			onSelect: () => open(entry.kind),
			get children() {
				return [memo(() => {
					return memo(() => {
						return entry.kind === "explorer";
					})() ? icons.explorer() : memo(() => {
						return entry.kind === "pr";
					})() ? icons.gitPullRequest() : icons.terminal();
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
function TerminalTab(props) {
	const side = props.side;
	const selected = () => panelTerm() === side;
	var _el$4 = getNextElement(_tmpl$3);
	var _el$6 = _el$4.firstChild;
	var [_el$7, _el$8] = getNextMarker(_el$6.nextSibling);
	var _el$9 = _el$7.nextSibling;
	var [_el$10, _el$11] = getNextMarker(_el$9.nextSibling);
	_el$4.addEventListener("auxclick", (e) => e.button === 1 && void closeSession(side));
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
				return cn("h-7 max-w-48 flex-none pr-6 group-data-[orientation=horizontal]/tabs:after:bottom-0", {
					unread: side.unread(),
					bell: side.bell()
				}, DOT);
			},
			ref(r$) {
				(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
			},
			get children() {
				var _el$5 = getNextElement(_tmpl$2);
				insert(_el$5, scope(() => {
					return side.name();
				}));
				return _el$5;
			}
		});
	})(), _el$7, _el$8);
	insert(_el$4, createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		class: "absolute right-0.5 size-5 p-0 opacity-0 group-hover/panel-tab:opacity-100 focus-visible:opacity-100 group-[.selected]/panel-tab:opacity-100",
		get "aria-label"() {
			return `Close ${side.name()}`;
		},
		onClick: () => void closeSession(side),
		get children() {
			return icons.close();
		}
	}), _el$10, _el$11);
	effect(() => readShallow(cn("panel-tab group/panel-tab relative flex flex-none items-center", { selected: selected() })), (_v$, _$p) => {
		className(_el$4, _v$, _$p);
	});
	return _el$4;
}
function OneTab(props) {
	var _el$12 = getNextElement(_tmpl$3);
	var _el$14 = _el$12.firstChild;
	var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
	var _el$17 = _el$15.nextSibling;
	var [_el$18, _el$19] = getNextMarker(_el$17.nextSibling);
	_el$12.addEventListener("auxclick", (e) => e.button === 1 && props.close());
	insert(_el$12, createComponent(TabsTrigger, {
		get value() {
			return itemKey({ kind: props.kind });
		},
		class: "h-7 max-w-48 flex-none pr-6",
		get children() {
			var _el$13 = getNextElement(_tmpl$2);
			insert(_el$13, scope(() => {
				return props.label;
			}));
			return _el$13;
		}
	}), _el$15, _el$16);
	insert(_el$12, createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		class: "absolute right-0.5 size-5 p-0 opacity-0 group-hover/panel-tab:opacity-100 focus-visible:opacity-100 group-[.selected]/panel-tab:opacity-100",
		get "aria-label"() {
			return `Close ${props.label}`;
		},
		get onClick() {
			return props.close;
		},
		get children() {
			return icons.close();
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
	var _el$23 = _el$20.firstChild;
	var [_el$24, _el$25] = getNextMarker(_el$23.nextSibling);
	var _el$26 = _el$24.nextSibling;
	var [_el$27, _el$28] = getNextMarker(_el$26.nextSibling);
	_el$20.addEventListener("auxclick", (e) => e.button === 1 && close());
	insert(_el$20, createComponent(TabsTrigger, {
		value: key,
		get title() {
			return props.path;
		},
		class: "h-7 max-w-48 flex-none pr-6",
		get children() {
			return [(() => {
				var _el$21 = getNextElement(_tmpl$2);
				insert(_el$21, scope(() => {
					return props.label;
				}));
				return _el$21;
			})(), (() => {
				var _el$22 = getNextElement(_tmpl$4);
				effect(() => !dirty(), (_v$) => {
					setAttribute(_el$22, "hidden", _v$);
				});
				return _el$22;
			})()];
		}
	}), _el$24, _el$25);
	insert(_el$20, createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		class: "absolute right-0.5 size-5 p-0 opacity-0 group-hover/panel-tab:opacity-100 focus-visible:opacity-100 group-[.selected]/panel-tab:opacity-100",
		get "aria-label"() {
			return `Close ${props.label}`;
		},
		onClick: close,
		get children() {
			return icons.close();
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
				e: readShallow(cn(DIVIDER, "bg-foreground/10 max-[799px]:hidden")),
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
		var _el$52 = _el$41.nextSibling;
		var [_el$53, _el$54] = getNextMarker(_el$52.nextSibling);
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
					variant: "line",
					"aria-label": "Panel tabs",
					ref(r$) {
						(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && applyRef(_ref$2, r$);
					},
					class: "h-8 w-full justify-start gap-0.5 overflow-x-auto overflow-y-hidden p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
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
										label: "Pull request",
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
		insert(_el$31, createComponent(DropdownMenu, { get children() {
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
		} }), _el$39, _el$40);
		insert(_el$41, scope((() => {
			const Explorer = bodies.get("explorer");
			return Explorer ? createComponent(Explorer, { item: { kind: "explorer" } }) : null;
		})), _el$43, _el$44);
		insert(_el$41, scope((() => {
			const Pr = bodies.get("pr");
			return Pr ? createComponent(Pr, { item: { kind: "pr" } }) : null;
		})), _el$46, _el$47);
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
		}), _el$49, _el$50);
		insert(_el$30, createComponent(KeyBar, { under: "panel" }), _el$53, _el$54);
		effect(() => {
			return {
				e: !shown(),
				t: panelFile() === null
			};
		}, ({ e, t }, _p$) => {
			e !== _p$?.e && setAttribute(_el$30, "hidden", e);
			t !== _p$?.t && setAttribute(_el$51, "hidden", t);
		});
		return _el$30;
	})()];
}
var [known, setKnown] = syncSignal(false);
function restorePanel() {
	setKnown(true);
}
function initPanel() {
	bodies.register("term", TerminalBody);
	narrow.addEventListener("change", () => setIsNarrow(narrow.matches));
	document.addEventListener("focusin", (e) => setPanelFocused(e.target instanceof Element && !!e.target.closest("#panel")));
	onFileEvents({
		resolved: renameFile,
		dropped: dropFile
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
		const card = store.sessions.find((c) => c.id === to.tab) ?? null;
		const sides = card?.sides() ?? [];
		const pending = to.panel === "file" && to.file && !isResolved(to.file) ? to.file : null;
		if (card && to.panel === "file" && to.file && !pending) addFile(card.id, to.file);
		if (card && to.panel === "explorer") setExplorerOf(card.id, true);
		if (card && to.panel === "pr" && isWorktree(card.card().branch)) setPrOf(card.id, true);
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
	createEffect(() => ({
		card: active()?.id ?? null,
		ids: (active()?.sides() ?? []).map((s) => s.id),
		files: filesOf(active()?.id ?? null),
		explorer: explorerOf(active()?.id ?? null),
		pr: prOf(active()?.id ?? null)
	}), ({ card, ids, files, explorer, pr }) => untrack(() => {
		const sameCard = card !== null && card === lastCard;
		lastCard = card;
		const place = here();
		if (!sameCard || place.tab !== card) return;
		if (place.panel === "file" && place.file && !isResolved(place.file)) return;
		const fix = reconcile(panelItems(explorer, ids, files, pr), place, lastPick(card));
		if (fix) go(fix, "replace");
	}));
	createEffect(() => panelExplorer() && shown(), (on) => showExplorer(on));
	createEffect(() => panelPr() && shown(), (on) => showPr(on));
	createEffect(() => known() ? sessionList().map((s) => s.id) : null, (ids) => {
		if (ids) pruneFiles(ids);
	});
}
// src/app/welcome/welcome.ts
var view = () => __vitePreload(() => import("./view.Cis8ppsH.js"), __vite__mapDeps([24,1,2,7,8,9,10,11,12,16,13,17,3,6,14,15,23]));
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
export { initChime as C, optionIcon as D, itemIconPart as E, initExplorer as S, previewChime as T, visits as _, PanelButton as a, recentFirst as b, initPanel as c, toggleExplorer as d, lastFileOf as f, initPalette as g, Palette as h, Panel as i, restorePanel as l, DIVIDER as m, initWelcome as n, closeSelectedFile as o, KeyBar as p, showWelcome as r, coversAgent as s, Welcome as t, searchFiles as u, itemMatches as v, playChime as w, sessionMatches as x, parseQuery as y };
