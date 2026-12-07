const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/sheet-presentation.CWiSJWKH.js","_astro/events.Dp1GUFqR.js","_astro/keyboard.X5ed_1sM.js","_astro/sides.rBkmav1O.js","_astro/pointer.MFpm0yfG.js"])))=>i.map(i=>d[i]);
import { D as isStatic, J as untrack, O as merge, S as useContext, a as Show, b as isHydrating, c as createComponent, d as createMemo, h as createSignal, k as omit, l as createContext, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { E as template, b as scope, d as getNextElement, h as memo, l as dynamic, m as insert, r as Portal, w as spread, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { $ as trackInput, At as popupResult, Ct as whenKept, It as emit, K as changeSource, L as mayHaveProp, Lt as exposeShortcuts, N as cn, Nt as isDismissal, P as cva, Q as sourceOf, Rt as measured, St as createController, W as usePart, X as moveFocus, Z as restoreFocus, bt as deriveFromOptions, cn as inDocumentOrder, ft as onProps, ln as isAfter, pt as partsOf, q as createChange, sn as createOrder, ut as madeLabel, yt as afterBind, zt as warn } from "./api.DK9Bnme3.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { a as afterPaint, c as entering, d as writeStyle, l as registerUninherited, o as ahead, r as on, s as enforceHidden, t as isComposing, u as setStyle } from "./events.Dp1GUFqR.js";
import { a as isBrowser, n as opposite, o as isIOS, r as physicalSide, s as isRTL } from "./sides.rBkmav1O.js";
// src/app/board/model.ts
var STATUSES = [
	"backlog",
	"in_progress",
	"needs_input",
	"completed",
	"archived"
];
var COLUMNS = [
	{
		status: "backlog",
		name: "Backlog"
	},
	{
		status: "in_progress",
		name: "In progress"
	},
	{
		status: "needs_input",
		name: "Needs input"
	},
	{
		status: "completed",
		name: "Completed"
	}
];
var asStatus = (v) => STATUSES.includes(v) ? v : "backlog";
function group(items) {
	const out = Object.fromEntries(STATUSES.map((s) => [s, []]));
	for (const x of items) out[x.card.status].push(x);
	return out;
}
function focusRegions(items) {
	const g = group(items);
	const newest = (list) => list.map((x, i) => ({
		x,
		i
	})).sort((a, b) => b.x.card.statusAt - a.x.card.statusAt || b.i - a.i).map(({ x }) => x);
	return {
		top: [...newest(g.needs_input), ...newest(g.completed)],
		backlog: g.backlog,
		working: g.in_progress,
		settled: g.archived
	};
}
function since(statusAt, nowSec) {
	const s = Math.max(0, nowSec - statusAt);
	if (s < 60) return "now";
	if (s < 3600) return `${Math.floor(s / 60)}m`;
	if (s < 86400) return `${Math.floor(s / 3600)}h`;
	return `${Math.floor(s / 86400)}d`;
}
function shortPath(p) {
	if (!p) return "";
	return p.replace(/^\/(Users|home)\/[^/]+(?=\/|$)/, "~");
}
function folderName(p) {
	const short = shortPath(p);
	if (!short) return "";
	return short.split("/").filter(Boolean).at(-1) ?? short;
}
function clippedTooltip(text, scrollWidth, clientWidth) {
	if (!text || scrollWidth <= clientWidth + 1) return "";
	return text;
}
function fittingCount(widths, gap, available, more) {
	if (widths.reduce((sum, w, i) => sum + w + (i > 0 ? gap : 0), 0) <= available) return widths.length;
	let used = more;
	let count = 0;
	for (const w of widths) {
		const next = used + (count > 0 ? gap : 0) + w;
		if (next > available) break;
		used = next;
		count++;
	}
	return count;
}
function foldersOf(items) {
	const sorted = [...items].sort((a, b) => b.card.statusAt - a.card.statusAt);
	return [...new Set(sorted.map((x) => x.card.cwd).filter((c) => !!c))];
}
function recentFolders(items, limit = 8) {
	return foldersOf(items).slice(0, limit);
}
function tagsInUse(items) {
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	for (const { tags } of items) for (const tag of tags) {
		if (seen.has(tag)) continue;
		seen.add(tag);
		out.push(tag);
	}
	return out;
}
function dropOrder(items, movedId, status, beforeId) {
	const rest = items.filter((x) => x.id !== movedId);
	let at = beforeId ? rest.findIndex((x) => x.id === beforeId) : -1;
	if (at < 0) {
		const last = rest.map((x) => x.card.status).lastIndexOf(status);
		at = last < 0 ? rest.length : last + 1;
	}
	const ids = rest.map((x) => x.id);
	ids.splice(at, 0, movedId);
	return ids;
}
var DEFAULT_COMMAND = "claude {prompt}";
var SETUP_PROMPT = "Run `tabsh setup` and follow the guide it prints, so your hooks keep your card on the tabsh board current.";
function withImages(prompt, paths) {
	return paths.length ? `${prompt}\n\n${paths.join("\n")}` : prompt;
}
// src/app/chat/deliver.ts
var composers = /* @__PURE__ */ new Map();
var pending = /* @__PURE__ */ new Map();
var pendingImages = /* @__PURE__ */ new Map();
var wantFocus = /* @__PURE__ */ new Set();
function isImageFile(f) {
	return f.type.startsWith("image/");
}
function insertIntoComposer(current, incoming) {
	if (!incoming) return current;
	if (!current) return incoming;
	if (/\s$/.test(current) || /^\s/.test(incoming)) return current + incoming;
	return `${current} ${incoming}`;
}
function registerComposer(id, sink) {
	composers.set(id, sink);
	const queued = pending.get(id);
	if (queued) {
		pending.delete(id);
		sink.insert(queued);
	}
	const queuedImages = pendingImages.get(id);
	const tookImages = !!(queuedImages?.length && sink.attachImages);
	if (tookImages) {
		pendingImages.delete(id);
		sink.attachImages(queuedImages);
	}
	if (queued || tookImages || wantFocus.has(id)) {
		wantFocus.delete(id);
		sink.focus();
	}
	return () => {
		if (composers.get(id) === sink) composers.delete(id);
	};
}
function deliverAgentText(isChat, id, text, term) {
	if (!text) return;
	if (!isChat) {
		term.paste(text);
		term.focus();
		return;
	}
	const sink = composers.get(id);
	if (sink) {
		sink.insert(text);
		sink.focus();
		return;
	}
	pending.set(id, insertIntoComposer(pending.get(id) ?? "", text));
	wantFocus.add(id);
}
/** Attach image files on a chat card's composer (badges). No-op without a sink. */
function deliverAgentImages(id, files) {
	if (!files.length) return;
	const sink = composers.get(id);
	if (sink?.attachImages) {
		sink.attachImages(files);
		sink.focus();
		return;
	}
	pendingImages.set(id, [...pendingImages.get(id) ?? [], ...files]);
	wantFocus.add(id);
}
function focusAgentSurface(isChat, id, term) {
	if (!isChat) {
		term.focus();
		return;
	}
	const sink = composers.get(id);
	if (sink) sink.focus();
	else wantFocus.add(id);
}
// node_modules/@ui-sdk/core/dist/foundation/platform/platform.js
function supportsTopLayer() {
	return isBrowser && typeof HTMLElement.prototype.showPopover === "function";
}
function portalTarget(container) {
	if (container) return container;
	if (isBrowser && !supportsTopLayer()) return document.body;
	return null;
}
function activeElement(doc = document) {
	let active = doc.activeElement;
	while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
	return active;
}
function composedHops(node) {
	const hops = [node];
	let at = node;
	while (at) {
		const next = at.assignedSlot ?? at.parentNode ?? at.host;
		if (next && next !== at.parentNode) hops.push(next);
		at = next;
	}
	return hops;
}
function composedContains(container, node) {
	return composedHops(node).some((hop) => container.contains(hop));
}
function composedClosest(node, selector) {
	for (const hop of composedHops(node)) {
		const found = hop.closest?.(selector);
		if (found) return found;
	}
	return null;
}
function prefersReducedMotion() {
	return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
var apple;
function isApple() {
	return apple ??= isBrowser && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
}
function initialApple() {
	return false;
}
var keyNames = {
	alt: "Alt",
	option: "Alt",
	opt: "Alt",
	shift: "Shift",
	ctrl: "Control",
	control: "Control",
	cmd: "Meta",
	command: "Meta",
	meta: "Meta",
	backspace: "Backspace",
	delete: "Delete",
	del: "Delete",
	enter: "Enter",
	return: "Enter",
	escape: "Escape",
	esc: "Escape",
	tab: "Tab",
	space: "Space",
	up: "ArrowUp",
	down: "ArrowDown",
	left: "ArrowLeft",
	right: "ArrowRight",
	arrowup: "ArrowUp",
	arrowdown: "ArrowDown",
	arrowleft: "ArrowLeft",
	arrowright: "ArrowRight",
	home: "Home",
	end: "End",
	pageup: "PageUp",
	pagedown: "PageDown"
};
function ariaKeys(shortcut, apple2) {
	return shortcut.split("+").map((key) => {
		const lower = key.toLowerCase();
		if (lower === "mod") return apple2 ? "Meta" : "Control";
		if (keyNames[lower]) return keyNames[lower];
		return key.length > 1 ? key[0].toUpperCase() + key.slice(1) : key.toUpperCase();
	}).join("+");
}
function ariaKeyshortcuts(shortcut, apple2 = isApple()) {
	return eachShortcut(shortcut).map((one) => ariaKeys(one, apple2)).join(" ");
}
var appleGlyphs = {
	Meta: "⌘",
	Control: "⌃",
	Alt: "⌥",
	Shift: "⇧",
	Backspace: "⌫",
	Delete: "⌦",
	Enter: "↩",
	Escape: "⎋",
	Tab: "⇥",
	Space: "␣",
	ArrowUp: "↑",
	ArrowDown: "↓",
	ArrowLeft: "←",
	ArrowRight: "→",
	PageUp: "⇞",
	PageDown: "⇟",
	Home: "↖",
	End: "↘"
};
var appleModifiers = [
	"Control",
	"Alt",
	"Shift",
	"Meta"
];
var appleRank = (key) => {
	const rank = appleModifiers.indexOf(key);
	return rank === -1 ? appleModifiers.length : rank;
};
var names$1 = {
	Control: "Ctrl",
	Delete: "Del",
	Escape: "Esc",
	ArrowUp: "Up",
	ArrowDown: "Down",
	ArrowLeft: "Left",
	ArrowRight: "Right"
};
function formatShortcut(shortcut, apple2 = isApple()) {
	const aria = ariaKeys(eachShortcut(shortcut)[0] ?? "", apple2);
	if (!aria) return "";
	const keys = aria.split("+");
	return `\u2066${apple2 ? keys.sort((a, b) => appleRank(a) - appleRank(b)).map((key) => appleGlyphs[key] ?? key).join("") : keys.map((key) => names$1[key] ?? key).join("+")}\u2069`;
}
function matchesKey(event, key) {
	const typed = event.key.length === 1 ? event.key.toLowerCase() : event.key;
	if (key === "Space") return typed === " ";
	if (!/^[A-Z0-9]$/.test(key)) return typed.toLowerCase() === key.toLowerCase();
	if (typed === key.toLowerCase()) return true;
	if (/^[a-z0-9]$/.test(typed)) return false;
	return event.code === (/\d/.test(key) ? `Digit${key}` : `Key${key}`);
}
var parsed = [/* @__PURE__ */ new Map(), /* @__PURE__ */ new Map()];
var alternatives = /* @__PURE__ */ new Map();
function eachShortcut(shortcut) {
	return shortcut.split(/\s+/).filter(Boolean);
}
function matchesKeys(event, shortcut, apple2) {
	const cache = parsed[+apple2];
	let keys = cache.get(shortcut);
	if (!keys) cache.set(shortcut, keys = ariaKeys(shortcut, apple2).split("+"));
	const key = keys.at(-1);
	const shift = keys.includes("Shift");
	const symbol = !shift && key.length === 1 && !/\d/.test(key) && key.toLowerCase() === key.toUpperCase();
	return matchesKey(event, key) && event.metaKey === keys.includes("Meta") && event.ctrlKey === keys.includes("Control") && event.altKey === keys.includes("Alt") && (symbol || event.shiftKey === shift);
}
function matchedShortcut(event, shortcut, apple2 = isApple()) {
	if (typeof event.key !== "string") return;
	let all = alternatives.get(shortcut);
	if (!all) alternatives.set(shortcut, all = eachShortcut(shortcut));
	return all.find((one) => matchesKeys(event, one, apple2));
}
function hasCommandModifier(keys) {
	return /(^|\+)(Meta|Control|Alt)(\+|$)/.test(ariaKeys(keys, true));
}
// node_modules/@ui-sdk/core/dist/foundation/focus/collection.js
var orientationOf = (value, fallback) => value === "horizontal" || value === "vertical" ? value : fallback;
function stepFor(key, orientation, rtl) {
	if (orientation === "both") return radioStep(key, rtl) ?? (key === "Home" ? "first" : key === "End" ? "last" : void 0);
	const forward = orientation === "vertical" ? "ArrowDown" : rtl ? "ArrowLeft" : "ArrowRight";
	const backward = orientation === "vertical" ? "ArrowUp" : rtl ? "ArrowRight" : "ArrowLeft";
	if (key === forward) return 1;
	if (key === backward) return -1;
	if (key === "Home") return "first";
	if (key === "End") return "last";
}
function radioStep(key, rtl) {
	if (key === "ArrowDown" || key === (rtl ? "ArrowLeft" : "ArrowRight")) return 1;
	if (key === "ArrowUp" || key === (rtl ? "ArrowRight" : "ArrowLeft")) return -1;
}
function rovingStop(items, remembered = null) {
	let firstFocusable = null;
	let firstEnabled = null;
	let firstPreferred = null;
	for (let index = 0; index < items.length; index++) {
		const item = items[index];
		if (!item.focusable) continue;
		if (remembered !== null && item.key === remembered) return remembered;
		if (firstFocusable === null) firstFocusable = item.key;
		if (!item.disabled) {
			if (firstEnabled === null) firstEnabled = item.key;
			if (firstPreferred === null && item.preferred) firstPreferred = item.key;
		}
	}
	return firstPreferred ?? firstEnabled ?? firstFocusable;
}
function moveIndex(index, step, count, loop) {
	if (step === "first") return 0;
	if (step === "last") return count - 1;
	const next = index + step;
	if (loop) return (next % count + count) % count;
	return Math.max(0, Math.min(count - 1, next));
}
function scrollToShow(scroll, viewport, start, size, before = 0, after = 0) {
	if (start - before < scroll) return Math.max(0, start - before);
	if (start + size + after > scroll + viewport) return Math.max(0, start + size + after - viewport);
	return scroll;
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/attrs.js
function openAttrs(open) {
	return {
		"data-open": open ? "" : void 0,
		"data-closed": open ? void 0 : ""
	};
}
function checkedAttrs(checked) {
	return {
		"data-checked": checked === true ? "" : void 0,
		"data-unchecked": checked === false ? "" : void 0,
		"data-indeterminate": checked === "indeterminate" ? "" : void 0
	};
}
var unsafeIdPart = /[\s%]/;
function idPart(value) {
	return unsafeIdPart.test(value) ? value.replace(/[\s%]/g, encodeURIComponent) : value;
}
// node_modules/@ui-sdk/core/dist/foundation/platform/scrollbar.js
function onScrollbar(point, box) {
	const { x, y } = point;
	const { borders } = box;
	const inBorders = x >= borders.left && x < box.width - borders.right && y >= borders.top && y < box.height - borders.bottom;
	const inPadding = x >= box.clientLeft && x < box.clientLeft + box.clientWidth && y >= box.clientTop && y < box.clientTop + box.clientHeight;
	return inBorders && !inPadding;
}
function pressedScrollbar(event, target) {
	if (!(target instanceof Element)) return false;
	if (target === target.ownerDocument.documentElement) return event.clientX >= target.clientWidth || event.clientY >= target.clientHeight;
	if (target.clientWidth === 0 && target.clientHeight === 0) return false;
	const rect = target.getBoundingClientRect();
	const style = getComputedStyle(target);
	return onScrollbar({
		x: event.clientX - rect.left,
		y: event.clientY - rect.top
	}, {
		width: rect.width,
		height: rect.height,
		clientLeft: target.clientLeft,
		clientTop: target.clientTop,
		clientWidth: target.clientWidth,
		clientHeight: target.clientHeight,
		borders: {
			top: parseFloat(style.borderTopWidth) || 0,
			right: parseFloat(style.borderRightWidth) || 0,
			bottom: parseFloat(style.borderBottomWidth) || 0,
			left: parseFloat(style.borderLeftWidth) || 0
		}
	});
}
// node_modules/@ui-sdk/core/dist/foundation/platform/layers.js
var realm = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.layers@2")] ??= {
	stack: [],
	listening: /* @__PURE__ */ new Map()
};
function persistent() {
	return realm.persistent ??= /* @__PURE__ */ new Set();
}
function inPersistentLayer(target) {
	for (const el of persistent()) if (composedContains(el, target)) return true;
	return false;
}
function persistentLayers() {
	return [...persistent()].filter((el) => el.isConnected);
}
function layerCount() {
	return realm.pushed ?? 0;
}
function openedSince(order) {
	return active().some((layer) => (layer.order ?? 0) > order);
}
function active() {
	return realm.stack.filter((layer) => layer.active());
}
function activeLayers() {
	return active();
}
function lastEscape() {
	return realm.escapeAt ?? -1e400;
}
function insideTree(layer, target, event) {
	return insideTreeAt(layer, composedHops(target), event);
}
function insideTreeAt(layer, hops, event) {
	if (hops.some((hop) => layer.contains(hop, event))) return true;
	return active().some((other) => other.parent === layer && (hops.some((hop) => other.covers?.(hop)) || insideTreeAt(other, hops, event)));
}
function listen$1(doc, win) {
	let swallowClick = false;
	let touch;
	let pending;
	function plan(event, target, point) {
		const dismissed = [];
		let consume = false;
		if (inPersistentLayer(target)) return {
			dismissed,
			consume
		};
		for (const layer of [...realm.stack].reverse()) if (layer.active()) {
			if (insideTree(layer, target, event)) break;
			if (layer.modal !== false) consume = true;
			dismissed.push(layer);
			if (layer.shield) break;
		} else if (layer.exiting?.()) {
			if (insideTree(layer, target, event)) break;
			if (layer.modal === false) continue;
			if (layer.overBackdrop?.(point.x, point.y)) consume = true;
			break;
		}
		return {
			dismissed,
			consume
		};
	}
	function dismiss(event, target, point) {
		const { dismissed, consume } = plan(event, target, point);
		for (const layer of dismissed) layer.onOutsidePress?.(event);
		return consume;
	}
	const offPointerDown = on(win, "pointerdown", (event) => {
		swallowClick = false;
		const target = event.composedPath()[0];
		if (event.pointerType === "touch") {
			touch = {
				x: event.clientX,
				y: event.clientY,
				target
			};
			return;
		}
		touch = void 0;
		pending = void 0;
		if (pressedScrollbar(event, target)) return;
		const point = {
			x: event.clientX,
			y: event.clientY
		};
		const { dismissed, consume } = plan(event, target, point);
		if (dismissed[0]?.outsidePress === "click") {
			if (event.button !== 0) return;
			pending = {
				layer: dismissed[0],
				target,
				point
			};
			if (consume) {
				event.preventDefault();
				swallowClick = true;
			}
			return;
		}
		if (consume) {
			event.preventDefault();
			swallowClick = true;
		}
		for (const layer of dismissed) layer.onOutsidePress?.(event);
	}, { capture: true });
	const offPointerUp = on(win, "pointerup", (event) => {
		const press = pending;
		pending = void 0;
		if (!press || !press.layer.active()) return;
		if (insideTree(press.layer, event.composedPath()[0], event)) return;
		dismiss(event, press.target, press.point);
	}, { capture: true });
	const offClick = on(win, "click", (event) => {
		if (swallowClick && event.detail) {
			swallowClick = false;
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		swallowClick = false;
		if (!touch) return;
		const press = touch;
		touch = void 0;
		if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) return;
		if (dismiss(event, press.target, {
			x: press.x,
			y: press.y
		})) {
			event.preventDefault();
			event.stopPropagation();
		}
	}, { capture: true });
	const offKey = on(doc, "keydown", (event) => escapeTop(doc, event));
	const offBlur = on(win, "blur", (event) => {
		for (const layer of active().reverse()) layer.onBlur?.(event);
	});
	return () => {
		offPointerDown();
		offPointerUp();
		offKey();
		offBlur();
		if (!swallowClick) return offClick();
		const off = () => (offClick(), offNext(), offSwallowed());
		const offNext = on(win, "pointerdown", off, { capture: true });
		const offSwallowed = on(win, "click", off, { capture: true });
	};
}
function layerContains(layer, target) {
	return insideTree(layer, target);
}
function findLayer(target) {
	const hops = composedHops(target);
	return active().reverse().find((layer) => hops.some((hop) => layer.contains(hop)));
}
function markClosed(target) {
	realm.closed = target;
	setTimeout(() => {
		if (realm.closed === target) realm.closed = void 0;
	});
}
function lastClosed() {
	return realm.closed;
}
function report() {
	emit({
		type: "layers",
		stack: realm.stack.map((layer) => ({
			component: layer.component ?? "popup",
			id: layer.id ?? "",
			modal: layer.modal,
			blocking: !!layer.blocking,
			el: layer.el
		}))
	});
}
function listenIn$1(doc) {
	const win = doc.defaultView;
	if (!win) return () => {};
	let entry = realm.listening.get(doc);
	if (!entry) realm.listening.set(doc, entry = {
		layers: 0,
		stop: listen$1(doc, win)
	});
	const current = entry;
	current.layers++;
	return () => {
		if (--current.layers > 0) return;
		realm.listening.delete(doc);
		current.stop();
	};
}
function documentOf(layer) {
	return layer.el?.ownerDocument ?? document;
}
function escapeTop(doc, event, from) {
	if (event.key !== "Escape" || event.defaultPrevented || isComposing(event)) return;
	const top = active().filter((layer) => documentOf(layer) === doc).at(-1);
	if (!top?.onEscape || top.takesEscape?.() === false || from && top !== from) return;
	realm.escapeAt = performance.now();
	top.onEscape(event);
}
function escapeLayer(layer, event) {
	escapeTop(documentOf(layer), event, layer);
}
function pushLayer(layer) {
	realm.pushed = (realm.pushed ?? 0) + 1;
	layer.order = realm.pushed;
	realm.stack.push(layer);
	const stopListening = listenIn$1(documentOf(layer));
	report();
	let popped = false;
	return () => {
		if (popped) return;
		popped = true;
		const index = realm.stack.indexOf(layer);
		if (index !== -1) realm.stack.splice(index, 1);
		stopListening();
		report();
	};
}
// node_modules/@ui-sdk/core/dist/foundation/popups/modal.js
var shared = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.modal@2")] ??= {
	holders: /* @__PURE__ */ new WeakMap(),
	thaw: /* @__PURE__ */ new WeakMap(),
	inert: /* @__PURE__ */ new WeakMap()
};
var watches = shared.watches ??= /* @__PURE__ */ new WeakMap();
function lockScroll(doc = document, modal) {
	const token = {};
	let tokens = shared.holders.get(doc);
	if (!tokens) shared.holders.set(doc, tokens = /* @__PURE__ */ new Set());
	if (!tokens.size) shared.thaw.set(doc, freezeScroller(doc));
	tokens.add(token);
	const unguard = modal && isIOS() ? guardTouch(modal) : void 0;
	return () => {
		if (!tokens.delete(token)) return;
		unguard?.();
		if (tokens.size) return;
		shared.thaw.get(doc)?.();
		shared.thaw.delete(doc);
	};
}
function scrollLockStyles({ scrollbar, gutter, padding }) {
	const styles = {
		overflow: "hidden",
		"scroll-behavior": "auto"
	};
	if (scrollbar > 0) {
		if (gutter) styles["scrollbar-gutter"] = "stable";
		else styles["padding-right"] = `${padding + scrollbar}px`;
	}
	return styles;
}
function freezeScroller(doc) {
	const { scroller, gutter, padding } = early.get(doc) ?? measureScroller(doc);
	const styles = scrollLockStyles({
		scrollbar: gutter,
		gutter: typeof CSS !== "undefined" && CSS.supports("scrollbar-gutter", "stable"),
		padding
	});
	const restores = Object.entries(styles).map(([name, value]) => setStyle(scroller, name, value));
	if (gutter > 0) restores.push(setStyle(doc.documentElement, "--scrollbar-width", `${gutter}px`));
	return () => restores.forEach((restore) => restore());
}
var early = /* @__PURE__ */ new WeakMap();
function measureScrollerEarly(doc) {
	if (early.has(doc)) return;
	early.set(doc, measureScroller(doc));
	setTimeout(() => early.delete(doc));
}
function measureScroller(doc) {
	const view = doc.defaultView ?? window;
	const scroller = documentScroller(doc, view);
	const computed = view.getComputedStyle(scroller);
	return {
		scroller,
		gutter: gutterWidth(scroller, doc, view, computed),
		padding: parseFloat(computed.paddingRight) || 0
	};
}
function documentScroller(doc, view) {
	const { body, documentElement: root } = doc;
	if (!body || view.getComputedStyle(root).overflowY === "visible") return root;
	return /auto|scroll/.test(view.getComputedStyle(body).overflowY) ? body : root;
}
function gutterWidth(scroller, doc, view, computed) {
	if (scroller === doc.documentElement) return view.innerWidth - scroller.clientWidth;
	const borders = (parseFloat(computed.borderLeftWidth) || 0) + (parseFloat(computed.borderRightWidth) || 0);
	return scroller.offsetWidth - scroller.clientWidth - borders;
}
function canScroll(el, view) {
	const style = view.getComputedStyle(el);
	const vertical = /auto|scroll/.test(style.overflowY) && el.scrollHeight > el.clientHeight;
	const horizontal = /auto|scroll/.test(style.overflowX) && el.scrollWidth > el.clientWidth;
	return vertical || horizontal;
}
function insideScroller(el, view) {
	const { body, documentElement } = el.ownerDocument;
	for (let node = el; node && node !== body && node !== documentElement; node = node.parentElement) if (canScroll(node, view)) return true;
	return false;
}
function touchOwner(start) {
	if (start.fingers > 1 || start.zoomed) return "browser";
	if (start.scroller || start.slider || start.selecting) return "element";
	return "page";
}
var guardRule = "@layer ui-sdk { [data-scroll-guard], [data-scroll-guard] * { overscroll-behavior: contain } }";
var tapSlop = 8;
function guardTouch(modal) {
	const doc = modal.ownerDocument;
	const view = doc.defaultView ?? window;
	writeStyle(doc, "ui-sdk-scroll-guard", guardRule);
	const marked = !modal.hasAttribute("data-scroll-guard");
	if (marked) modal.setAttribute("data-scroll-guard", "");
	let owner = "browser";
	let start = {
		x: 0,
		y: 0
	};
	let stopped = false;
	let tap = true;
	const offStart = on(doc, "touchstart", (event) => {
		const target = event.target instanceof Element ? event.target : null;
		const touch = event.touches[0];
		start = {
			x: touch?.clientX ?? 0,
			y: touch?.clientY ?? 0
		};
		stopped = false;
		tap = true;
		owner = touchOwner({
			fingers: event.touches.length,
			zoomed: (view.visualViewport?.scale ?? 1) !== 1,
			scroller: !!target && insideScroller(target, view),
			slider: !!target?.closest("input[type=\"range\"]"),
			selecting: doc.getSelection()?.type === "Range"
		});
	}, {
		capture: true,
		passive: true
	});
	const offMove = on(doc, "touchmove", (event) => {
		const touch = event.touches[0];
		if (!touch || Math.hypot(touch.clientX - start.x, touch.clientY - start.y) > tapSlop) tap = false;
		if (owner === "page" && event.cancelable) {
			event.preventDefault();
			stopped = true;
		}
	}, { passive: false });
	const offEnd = on(doc, "touchend", (event) => {
		const target = event.target;
		if (event.defaultPrevented || !stopped || !tap || !event.cancelable || !(target instanceof view.Element)) return;
		event.preventDefault();
		target.closest("input, textarea, select, [contenteditable]")?.focus();
		if (target instanceof view.HTMLElement) target.click();
		else target.dispatchEvent(new view.MouseEvent("click", {
			bubbles: true,
			cancelable: true,
			composed: true
		}));
	}, { passive: false });
	return () => {
		offStart();
		offMove();
		offEnd();
		if (marked) modal.removeAttribute("data-scroll-guard");
	};
}
var liveRegions = "[aria-live]:not([aria-live=\"off\"]):not([data-slot=\"carousel-content\"]),[role=\"status\"],[role=\"alert\"],[role=\"log\"],output";
function parentOf(node) {
	const parent = node.parentNode;
	return parent instanceof ShadowRoot ? parent.host : parent;
}
function applyInert(keep) {
	const doc = keep[0]?.ownerDocument ?? document;
	const all = [
		...keep,
		...Array.from(doc.querySelectorAll(liveRegions)),
		...persistentLayers()
	];
	const targets = all.filter((el) => !all.some((other) => other !== el && other.contains(el)));
	const keepSet = /* @__PURE__ */ new Set();
	for (const el of targets) for (let node = el; node; node = parentOf(node)) keepSet.add(node);
	const changed = [];
	for (const el of targets) for (let node = el; node && node !== doc.body; node = parentOf(node)) for (const sibling of Array.from(node.parentNode?.children ?? [])) {
		if (keepSet.has(sibling) || !(sibling instanceof HTMLElement)) continue;
		const count = shared.inert.get(sibling) ?? (sibling.inert ? 1e400 : 0);
		if (count === 1e400) continue;
		if (count === 0) {
			watches.get(sibling)?.();
			watches.delete(sibling);
			sibling.inert = true;
		}
		if (!watches.has(sibling)) watchInert(sibling);
		shared.inert.set(sibling, count + 1);
		changed.push(sibling);
	}
	return () => {
		for (const el of changed) {
			const count = shared.inert.get(el);
			if (count === void 0) continue;
			if (count <= 1) {
				const wrote = watches.get(el)?.();
				watches.delete(el);
				if (!wrote) el.inert = false;
				shared.inert.delete(el);
			} else shared.inert.set(el, count - 1);
		}
	};
}
function watchInert(el) {
	const Observer = el.ownerDocument.defaultView?.MutationObserver;
	if (!Observer) return;
	let wrote = false;
	let removed = false;
	const note = (records) => {
		wrote ||= records.length > 0;
		removed ||= records.some((record) => record.oldValue === null);
	};
	const observer = new Observer(note);
	observer.observe(el, {
		attributeFilter: ["inert"],
		attributeOldValue: true
	});
	watches.set(el, () => {
		note(observer.takeRecords());
		observer.disconnect();
		return wrote && !removed && el.hasAttribute("inert");
	});
}
function inertOutside(keep) {
	let current = keep;
	let release = applyInert(current);
	let done = false;
	const swap = (next) => {
		const previous = release;
		current = next;
		release = applyInert(next);
		previous();
	};
	return Object.assign(() => {
		if (done) return;
		done = true;
		release();
	}, { keep(el) {
		if (done) return () => {};
		swap([...current, el]);
		return () => {
			if (!done) swap(current.filter((node) => node !== el));
		};
	} });
}
// node_modules/@ui-sdk/core/dist/foundation/popups/popup-behavior.js
var plain = {
	tab: "close",
	blur: "always",
	outsidePress: "pointerdown",
	shield: false,
	keepTrigger: true,
	focusOnMount: false,
	dismissOnFocusLoss: true,
	closeWatcher: false,
	blocking: false,
	movesFocus: true
};
var trapOrFlow = (modal) => modal.trapFocus ? "trap" : "flow";
var popupPresets = {
	menu: plain,
	select: plain,
	combobox: {
		...plain,
		tab: "native"
	},
	popover: {
		...plain,
		tab: trapOrFlow,
		blur: "iframe"
	},
	dialog: {
		...plain,
		tab: trapOrFlow,
		blur: "never",
		outsidePress: "click",
		shield: true,
		keepTrigger: false,
		focusOnMount: true,
		dismissOnFocusLoss: false,
		closeWatcher: true,
		blocking: (modal) => modal.inertAndLock
	},
	tooltip: {
		...plain,
		tab: "native",
		movesFocus: false
	},
	hoverCard: {
		...plain,
		tab: "flow"
	},
	navigationMenu: {
		...plain,
		tab: "flow",
		blur: "never"
	}
};
function resolveBehavior(preset, overrides) {
	const behavior = { ...popupPresets[preset] };
	for (const key of Object.keys(plain)) {
		const value = overrides[key];
		if (value !== void 0) Object.assign(behavior, { [key]: value });
	}
	return behavior;
}
// node_modules/@ui-sdk/core/dist/foundation/popups/popup-elements.js
var registry = () => globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.popup-elements@1")] ??= /* @__PURE__ */ new WeakMap();
function registerPopupElement(el) {
	const elements = registry();
	elements.set(el, (elements.get(el) ?? 0) + 1);
	let done = false;
	return () => {
		if (done) return;
		done = true;
		const count = (elements.get(el) ?? 1) - 1;
		if (count > 0) elements.set(el, count);
		else elements.delete(el);
	};
}
function inPopupElement(target) {
	const elements = registry();
	for (let node = target; node; node = node.parentNode ?? node.host ?? null) if (elements.has(node)) return true;
	return false;
}
function ownsEvent(el, event, same = `[data-slot="${el.getAttribute("data-slot")}"]`) {
	return event.target.closest(same) === el;
}
// node_modules/@ui-sdk/core/dist/foundation/focus/tabbable.js
var candidates = [
	"a[href]",
	"area[href]",
	"button",
	"input:not([type='hidden'])",
	"select",
	"textarea",
	"iframe",
	"summary",
	"audio[controls]",
	"video[controls]",
	"[contenteditable]:not([contenteditable='false'])",
	"[tabindex]"
].join(",");
function isTabbable(el) {
	if (!(el instanceof HTMLElement) || el.tabIndex < 0) return false;
	if (el.matches(":disabled") || el.closest("[inert]")) return false;
	if ((el.checked ? [] : radioGroup(el)).some((radio) => radio.checked && isTabbable(radio))) return false;
	if (typeof el.checkVisibility === "function") return el.checkVisibility({ visibilityProperty: true });
	return el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
}
function radioGroup(el) {
	if (!(el instanceof HTMLInputElement) || el.type !== "radio" || !el.name) return [];
	return (el.form ? Array.from(el.form.elements) : Array.from(el.getRootNode().querySelectorAll(`input[name="${CSS.escape(el.name)}"]`))).filter((radio) => radio instanceof HTMLInputElement && radio.type === "radio" && radio.name === el.name && radio.form === el.form);
}
function tabbables(root) {
	return Array.from(root.querySelectorAll(candidates)).filter(isTabbable);
}
function composedTabbables(root) {
	const ordered = (scope) => [...scope.filter((entry) => entry.index > 0).sort((a, b) => a.index - b.index), ...scope.filter((entry) => entry.index <= 0)].flatMap((entry) => entry.stops);
	const walk = (nodes, scope) => {
		for (const el of nodes) {
			const index = el.hasAttribute("tabindex") ? el.tabIndex : 0;
			if (el.hasAttribute("inert") || el.shadowRoot && index < 0) continue;
			const stops = el.matches(candidates) && !el.shadowRoot?.delegatesFocus && isTabbable(el) ? [el] : [];
			const slotted = el instanceof HTMLSlotElement ? el.assignedElements() : [];
			if (el.shadowRoot || slotted.length) {
				const inner = [];
				walk(el.shadowRoot?.children ?? slotted, inner);
				scope.push({
					index,
					stops: [...stops, ...ordered(inner)]
				});
			} else {
				scope.push({
					index,
					stops
				});
				walk(el.children, scope);
			}
		}
	};
	const top = [];
	walk(root.children, top);
	return top.flatMap((entry) => entry.stops);
}
function positiveTabStops(stops, root) {
	const slotted = (el) => {
		for (let node = el; node && node !== root; node = node.parentElement) if (node.assignedSlot) return true;
		return false;
	};
	return stops.filter((el) => el.tabIndex > 0 && !slotted(el)).sort((a, b) => a.tabIndex - b.tabIndex);
}
function nextTabbable(node, skip) {
	return tabbables((node.ownerDocument ?? document).body).find((el) => !el.contains(node) && !skip?.contains(el) && isAfter(node, el));
}
var focusables = "a[href],button,input:not([type=\"hidden\"]),select,textarea,iframe,summary,[contenteditable]:not([contenteditable=\"false\"]),[tabindex]";
var ownTabStops = /* @__PURE__ */ new WeakSet();
function takesFocus(node, root) {
	const inert = node.closest("[inert]");
	return node.tabIndex >= 0 && !node.matches(":disabled") && !(inert !== root && root.contains(inert));
}
function holdsFocusableNode(node, root) {
	if (!(node instanceof Element)) return false;
	return node.matches("a[href],button,input:not([type=\"hidden\"]),select,textarea,iframe,summary,[contenteditable]:not([contenteditable=\"false\"]),[tabindex]") && takesFocus(node, root) || holdsFocusable(node, root);
}
function holdsFocusable(el, root = el) {
	return Array.from(el.querySelectorAll(focusables)).some((node) => takesFocus(node, root));
}
function bindTabStop(el, wanted, { skipWhenHolding = false, skipWhenUnwanted = false } = {}) {
	const authored = el.hasAttribute("tabindex") && !ownTabStops.has(el);
	let holds = holdsFocusable(el);
	const check = () => {
		if (authored) return;
		const want = wanted();
		const stop = want && !holds ? "0" : skipWhenHolding || skipWhenUnwanted && !want ? "-1" : null;
		if (el.getAttribute("tabindex") === stop) return;
		if (stop === null) {
			el.removeAttribute("tabindex");
			ownTabStops.delete(el);
		} else {
			el.setAttribute("tabindex", stop);
			ownTabStops.add(el);
		}
	};
	check();
	if (typeof MutationObserver === "undefined") return {
		check,
		stop: () => {}
	};
	const observer = new MutationObserver((records) => {
		for (const record of records) {
			if (record.target === el && record.type === "attributes") continue;
			if (record.type === "attributes" || holds && record.removedNodes.length) {
				holds = holdsFocusable(el);
				break;
			}
			if (!holds) holds = Array.from(record.addedNodes).some((node) => holdsFocusableNode(node, el));
		}
		check();
	});
	observer.observe(el, {
		childList: true,
		subtree: true,
		attributes: true,
		attributeFilter: [
			"tabindex",
			"disabled",
			"href",
			"contenteditable",
			"inert"
		]
	});
	return {
		check,
		stop: () => observer.disconnect()
	};
}
// node_modules/@ui-sdk/core/dist/foundation/popups/frame-guards.js
var hidden = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;outline:none";
function guardFrames(popup, trapping) {
	const doc = popup.ownerDocument;
	let frame;
	let guards = [];
	const remove = () => {
		guards.forEach((guard2) => guard2.remove());
		guards = [];
		frame = void 0;
	};
	const guard = () => {
		const el = doc.createElement("span");
		el.tabIndex = 0;
		el.setAttribute("aria-hidden", "true");
		el.style.cssText = hidden;
		return el;
	};
	const watch = () => {
		const active = doc.activeElement;
		if (guards.length || !trapping() || !(active instanceof HTMLIFrameElement) || !popup.contains(active)) return;
		frame = active;
		guards = [guard(), guard()];
		active.before(guards[0]);
		active.after(guards[1]);
	};
	const later = () => {
		watch();
		setTimeout(watch);
	};
	const offBlur = on(doc.defaultView ?? window, "blur", later);
	const offFocusOut = on(doc, "focusout", later);
	const offFocus = on(doc, "focusin", (event) => {
		const side = guards.indexOf(event.target);
		const from = frame;
		remove();
		if (side < 0 || !from) return;
		const stops = tabbables(popup);
		const step = side === 0 ? -1 : 1;
		(stops.at((stops.indexOf(from) + step) % stops.length) ?? popup).focus({ preventScroll: true });
	});
	return () => {
		offBlur();
		offFocusOut();
		offFocus();
		remove();
	};
}
// node_modules/@ui-sdk/core/dist/foundation/motion/presence.js
var pendingResets = /* @__PURE__ */ new WeakMap();
function animateIn(el, done) {
	pendingResets.get(el)?.();
	const running = entering.delete(el) ? [] : el.getAnimations?.({ subtree: true }).filter(isTransition);
	const settled = running?.every((animation) => targetOf(animation) !== el);
	el.setAttribute("data-starting-style", "");
	if (running && settled) {
		for (const animation of el.getAnimations?.({ subtree: true }) ?? []) if (isTransition(animation) && !running.some((moving) => continues(animation, moving))) animation.finish();
	}
	let stopWaiting;
	let timer;
	const frame = requestAnimationFrame(() => timer = setTimeout(() => {
		el.removeAttribute("data-starting-style");
		if (done) stopWaiting = whenFinished(el, done);
	}));
	return () => {
		cancelAnimationFrame(frame);
		clearTimeout(timer);
		stopWaiting?.();
		el.removeAttribute("data-starting-style");
	};
}
function animateEntering(el, done) {
	entering.add(el);
	return animateIn(el, done);
}
var isTransition = (animation) => "transitionProperty" in animation;
var targetOf = (animation) => animation.effect?.target;
var continues = (animation, moving) => targetOf(animation) === targetOf(moving) && animation.transitionProperty === moving.transitionProperty;
function seconds(value) {
	return value.split(",").map((part) => {
		const number = parseFloat(part) || 0;
		return part.trim().endsWith("ms") ? number / 1e3 : number;
	});
}
function longest(el) {
	return Math.max(durationOf(getComputedStyle(el)), durationOf(getComputedStyle(el, "::backdrop")));
}
function durationOf(style) {
	const pairs = (durations, delays, iterations = "1") => {
		const d = seconds(durations);
		const l = seconds(delays);
		const n = iterations.split(",").map((part) => part.trim() === "infinite" ? 1 : parseFloat(part) || 1);
		return d.map((duration, index) => (duration * (n[index % n.length] ?? 1) + (l[index % l.length] ?? 0)) * 1e3);
	};
	return Math.max(0, ...pairs(style.transitionDuration, style.transitionDelay), ...pairs(style.animationDuration, style.animationDelay, style.animationIterationCount));
}
function remaining(animations) {
	let longestLeft = 0;
	for (const animation of animations) {
		const timing = animation.effect?.getComputedTiming();
		const end = Number(timing?.endTime);
		if (!timing || !Number.isFinite(end)) continue;
		longestLeft = Math.max(longestLeft, end - (Number(timing.localTime) || 0));
	}
	return longestLeft;
}
var onClock = (animation) => !animation.timeline || !("source" in animation.timeline);
function whenFinished(el, done) {
	let finished = false;
	const animations = el.getAnimations({ subtree: true }).filter(onClock);
	const finish = () => {
		if (finished) return;
		finished = true;
		clearTimeout(timer);
		done();
	};
	const timer = animations.length ? setTimeout(finish, Math.max(longest(el), remaining(animations)) + 50) : void 0;
	if (!animations.length) measured(finish);
	else Promise.allSettled(animations.map((animation) => animation.finished)).then(finish);
	return () => {
		finished = true;
		clearTimeout(timer);
	};
}
function writeOpen(el, open) {
	el.toggleAttribute("data-open", open);
	el.toggleAttribute("data-closed", !open);
}
function animateOut(el, done) {
	return exit(el, (settle, animated) => {
		settle(animated);
		done();
	});
}
function animateOutTogether(els, done) {
	let left = els.length;
	let animated = false;
	const settles = [];
	const stops = els.map((el) => exit(el, (settle, moved) => {
		settles.push(settle);
		animated ||= moved;
		if (--left > 0) return;
		settles.forEach((settle2) => settle2(animated));
		done();
	}));
	return () => stops.forEach((stop) => stop());
}
function exit(el, finished) {
	pendingResets.get(el)?.();
	el.removeAttribute("data-starting-style");
	el.setAttribute("data-ending-style", "");
	const wasInert = el.hasAttribute("inert");
	if (!wasInert) el.setAttribute("inert", "");
	const Observer = el.ownerDocument?.defaultView?.MutationObserver;
	let written = false;
	const owner = Observer && new Observer(() => written = true);
	owner?.observe(el, { attributeFilter: ["inert"] });
	let frame = 0;
	const reset = () => {
		cancelAnimationFrame(frame);
		pendingResets.delete(el);
		el.removeAttribute("data-ending-style");
		written ||= !!owner?.takeRecords().length;
		owner?.disconnect();
		if (!written) el.toggleAttribute("inert", wasInert);
	};
	const settle = (animated) => {
		if (!animated) return reset();
		pendingResets.set(el, reset);
		frame = requestAnimationFrame(() => {
			frame = requestAnimationFrame(reset);
		});
	};
	let isAnimating = false;
	const stop = whenFinished(el, () => finished(settle, isAnimating));
	isAnimating = true;
	return () => {
		stop();
		reset();
	};
}
// node_modules/@ui-sdk/core/dist/foundation/popups/popup.js
function modalTriple(modal) {
	return {
		consumeOutsidePress: modal === true || modal === "pointer",
		trapFocus: modal === true || modal === "trap-focus",
		inertAndLock: modal === true
	};
}
var openerBySource = {
	mouse: "pointer",
	pen: "pointer",
	touch: "touch",
	keyboard: "keyboard",
	virtual: "keyboard",
	programmatic: "imperative",
	agent: "imperative"
};
var openerOf = (event) => event ? openerBySource[sourceOf(event)] : "imperative";
var looking = /* @__PURE__ */ new Set();
function initialFocusPlan(opener) {
	if (opener === "initial" || opener === "hover") return "none";
	if (opener === "touch") return "popup";
	return "auto";
}
function outsidePressFocus(press) {
	if (press.focusable && !press.consumed) return false;
	return press.type === "pointerdown" ? "later" : true;
}
var selectableTypes = /* @__PURE__ */ new Set([
	"text",
	"search",
	"url",
	"tel",
	"email",
	"password"
]);
function selectFilled(el) {
	if (el.localName === "input" && selectableTypes.has(el.type) && el.value && el.getAttribute("aria-expanded") !== "true") el.select();
}
function firstUsable(candidates, usable2) {
	for (const candidate of candidates) {
		const value = candidate();
		if (value && usable2(value)) return value;
	}
}
function createPopupController() {
	return createController();
}
function deriveOpen(context, keys, derive) {
	deriveFromOptions(context, keys, (synced, state) => "open" in synced && synced.open !== state.open ? derive(!!synced.open, state) : void 0);
}
function popupTriggerAttrs(state, id, haspopup, key = "", first) {
	const active = state.trigger == null || state.trigger === key;
	const open = state.open && active;
	return {
		id: (state.trigger ?? first ?? key) === key ? `${id}-trigger` : void 0,
		"aria-haspopup": haspopup,
		"aria-expanded": String(open),
		"aria-controls": active && state.mounted ? `${id}-content` : void 0,
		...openAttrs(open)
	};
}
function disabledTriggerAttrs(props) {
	const focusable = props.disabled && props.focusableWhenDisabled;
	return {
		disabled: props.disabled && !focusable ? "" : void 0,
		"aria-disabled": focusable ? "true" : void 0,
		"data-disabled": props.disabled ? "" : void 0
	};
}
function popupContentAttrs(state, id) {
	return {
		id: `${id}-content`,
		tabindex: "-1",
		hidden: state.mounted ? void 0 : "",
		...openAttrs(state.open)
	};
}
var focusableSelector = "a[href],button,input,select,textarea,summary,[tabindex],[contenteditable]";
function resolveTarget(target, root) {
	if (typeof target === "function") return target() ?? void 0;
	if (typeof target === "string") return root.querySelector(target) ?? void 0;
	return target;
}
function usable(el) {
	return el.isConnected && !el.closest("[inert]");
}
function readCaret(selection) {
	const range = selection.getRangeAt(0).cloneRange();
	return {
		range,
		backward: !range.collapsed && selection.anchorNode === range.endContainer && selection.anchorOffset === range.endOffset
	};
}
function focusIsLost() {
	const active = activeElement();
	return !active || active === active.ownerDocument.body || !usable(active) || active.checkVisibility?.() === false;
}
function outsideBox(point, rect) {
	return point.x < rect.left || point.x > rect.right || point.y < rect.top || point.y > rect.bottom;
}
function focusedFrom(el) {
	return el.getRootNode().activeElement;
}
var resets = () => globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.popover-reset@2")] ??= /* @__PURE__ */ new WeakMap();
function resetPopoverStyles(doc, selectors) {
	let reset = resets().get(doc);
	if (!reset) resets().set(doc, reset = {
		selectors: /* @__PURE__ */ new Set(),
		css: ""
	});
	const known = reset.selectors;
	if (!selectors.every((selector) => known.has(selector))) {
		selectors.forEach((selector) => known.add(selector));
		const list = (all) => all.map((selector) => `${selector}[popover]`).join(", ");
		const backdrops = [...known].filter((selector) => selector.endsWith("-backdrop\"]"));
		const cover = backdrops.length ? ` :where(${list(backdrops)}) { inset: 0 }` : "";
		reset.css = `@layer ui-sdk { :where(${list([...known])}) { inset: auto; width: auto; height: auto; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: visible; color: inherit; background: none }${cover} }`;
	}
	if (reset.css) writeStyle(doc, "ui-sdk-popover-reset", reset.css);
}
var prepared = /* @__PURE__ */ new WeakSet();
function prepareReset(selectors) {
	if (!isBrowser || prepared.has(selectors)) return;
	prepared.add(selectors);
	ahead(() => {
		resetPopoverStyles(document, selectors);
		enforceHidden(document);
	});
}
function watchClose(close) {
	const Watcher = globalThis.CloseWatcher;
	if (!Watcher || !/Android/.test(navigator.userAgent)) return;
	let watcher;
	try {
		watcher = new Watcher();
	} catch {
		return;
	}
	watcher.addEventListener("close", (event) => {
		if (performance.now() - lastEscape() < 100) return;
		close(event);
	});
	return () => watcher?.destroy();
}
var layerParts = /* @__PURE__ */ new WeakMap();
var freezing = /* @__PURE__ */ new WeakSet();
var showsAgain = /* @__PURE__ */ new WeakMap();
function above(layer, modal) {
	for (let up = layer; up; up = up.parent) if (up === modal || freezing.has(up) && (up.order ?? 0) > (modal.order ?? 0)) return true;
	return false;
}
function createPopupLayer(options) {
	const behavior = resolveBehavior(options.preset, options);
	const tabMode = () => typeof behavior.tab === "function" ? behavior.tab(options.modal()) : behavior.tab;
	const { store } = options;
	let bound;
	let shown;
	let layer;
	let closedByPress = false;
	let stopExit;
	let releaseInert;
	let releaseWatcher;
	let opener = store.get().open ? "initial" : "imperative";
	let focusPending = behavior.focusOnMount && store.get().open;
	let enterPending = false;
	let openedOnPress = false;
	let openedByKey = false;
	let returnMode = true;
	let quiet = false;
	let before;
	let tabbing = false;
	let caret;
	let openedWithoutTrigger = store.get().open;
	let upstream = () => void 0;
	let path = [];
	const returnTrigger = options.returnTrigger ?? options.trigger;
	let place;
	let checkPlacement;
	let remodal;
	let observer;
	const complete = (open, closed) => options.onOpenChangeComplete?.(open, closed);
	const mountedAs = (open) => open || !!shown?.el && isBrowser;
	deriveOpen({ store }, ["mounted"], (open) => mountedAs(open) === open ? { mounted: open } : void 0);
	function openedFrom(focused) {
		before = focused;
		const selection = focused?.isContentEditable ? focused.ownerDocument.getSelection() : null;
		caret = selection?.rangeCount && focused.contains(selection.anchorNode) ? readCaret(selection) : void 0;
		const openerLayer = before && findLayer(before);
		const openerTarget = openerLayer ? void 0 : lastClosed();
		upstream = openerLayer?.returnTarget ?? (() => openerTarget);
	}
	let wasOpen = store.get().open;
	store.subscribe(() => {
		const { open } = store.get();
		if (open === wasOpen) return;
		wasOpen = open;
		if (open) {
			observer?.(true);
			options.onOpenChange?.(true);
			stopExit?.();
			stopExit = void 0;
			if (shown) {
				for (const part of [shown.el, shown.backdrop]) if (part) writeOpen(part, true);
			}
			const from2 = options.trigger();
			quiet = opener === "imperative" && !!from2 && looking.has(from2);
			focusPending = !quiet;
			enterPending = true;
			returnMode = true;
			const active2 = isBrowser ? activeElement() : null;
			openedFrom(active2 && active2 !== active2.ownerDocument.body ? active2 : void 0);
			const trigger2 = returnTrigger();
			openedWithoutTrigger = opener === "imperative" || openedByKey && !!before && !findLayer(before) && !lastClosed() && !(trigger2 && composedContains(trigger2, before));
			const exiting2 = !!shown;
			store.set({ mounted: true });
			if (bound) {
				if (exiting2) hide();
				show();
			} else if (!isBrowser) {
				enterPending = false;
				complete(true);
			}
			return;
		}
		const mode = behavior.movesFocus && !quiet && returnMode;
		returnMode = true;
		focusPending = false;
		enterPending = false;
		opener = "imperative";
		openedByKey = false;
		const closed = observer?.(false);
		closedByPress = closed?.reason === "outside-press";
		const el = shown?.el;
		if (layer) markClosed(returnTarget());
		const from = upstream;
		const range = caret;
		caret = void 0;
		if (!el || !isBrowser) {
			options.onOpenChange?.(false, closed);
			store.set({ mounted: false });
			complete(false, closed);
			return;
		}
		const active = activeElement();
		const trigger = options.trigger();
		const hadFocus = !active || active === el.ownerDocument.body || composedContains(el, active) || !!layer && layerContains(layer, active) && !(trigger && composedContains(trigger, active));
		options.onOpenChange?.(false, closed);
		bound?.config.onClose?.();
		const order = layerCount();
		const setting = options.finalFocus?.() ?? "trigger";
		const exiting = [el, ...shown?.backdrop ? [shown.backdrop] : []];
		exiting.forEach((target) => writeOpen(target, false));
		let ended = false;
		const stop = animateOutTogether(exiting, () => {
			ended = true;
			stopExit = void 0;
			store.set({ mounted: false });
			hide();
			complete(false, closed);
		});
		if (!ended) stopExit = stop;
		releaseInert?.();
		releaseInert = void 0;
		releaseWatcher?.();
		releaseWatcher = void 0;
		if (!mode || !hadFocus) return;
		if (mode === true) {
			returnFocus(el, from, false, range, setting);
			const target = activeElement();
			setTimeout(() => {
				if (target && !target.isConnected && focusIsLost() && !openedSince(order)) returnFocus(el, from, false, void 0, setting);
			});
			return;
		}
		if (mode === "unless-moved") {
			queueMicrotask(() => {
				const now = activeElement();
				if (!(!!now && now !== el.ownerDocument.body && !composedContains(el, now)) && !openedSince(order)) returnFocus(el, from, false, range, setting);
			});
			return;
		}
		const settle = () => {
			off();
			clearTimeout(fallback);
			setTimeout(() => {
				const active2 = activeElement();
				if (!active2 || active2 === el.ownerDocument.body) returnFocus(el, from, false, range, setting);
			});
		};
		const off = on(window, "pointerup", settle, { capture: true });
		const fallback = setTimeout(settle, 1e3);
	});
	function returnChain(el, take, from = upstream, strict = false) {
		const inherited = () => from(take, strict);
		const nearby = () => neighbour(el, strict);
		return openedWithoutTrigger ? [
			() => before,
			inherited,
			returnTrigger,
			nearby,
			options.trigger
		] : [
			returnTrigger,
			() => before,
			inherited,
			nearby,
			options.trigger
		];
	}
	let resolving = false;
	function returnTarget(take = usable, strict = false) {
		if (resolving) return;
		resolving = true;
		try {
			return firstUsable(returnChain(shown?.el, take, upstream, strict), take);
		} finally {
			resolving = false;
		}
	}
	function neighbour(el, strict = false) {
		const trigger = path[0]?.node;
		if (trigger?.isConnected && !el?.contains(trigger)) {
			for (const node of [...path.slice(1).map((step2) => step2.node), trigger.ownerDocument.body]) {
				const list = tabbables(node).filter((candidate) => !el?.contains(candidate));
				const found = list.find((candidate) => isAfter(trigger, candidate) && !trigger.contains(candidate)) ?? list.filter((candidate) => isAfter(candidate, trigger)).pop();
				if (found) return found;
			}
			return;
		}
		const index = path.findIndex((step2, i) => !step2.node.isConnected && path[i + 1]?.node.isConnected);
		if (index === -1) return;
		const step = path[index];
		const next = step.next?.deref();
		const previous = step.previous?.deref();
		const parent = path[index + 1].node;
		const inPlace = (sibling) => !!sibling?.isConnected && sibling.parentNode === parent;
		const closed = inPlace(next) ? next.previousElementSibling === (step.previous ? previous : null) : !step.next && (step.previous ? inPlace(previous) && !previous.nextElementSibling : !parent.firstElementChild);
		if (strict && !closed) return;
		const from = (node, candidate) => node.contains(candidate) || isAfter(node, candidate);
		const after = inPlace(next) ? (candidate) => from(next, candidate) : inPlace(previous) ? (candidate) => isAfter(previous, candidate) && !previous.contains(candidate) : (candidate) => from(parent, candidate);
		for (const { node } of path.slice(index + 1)) {
			const list = tabbables(node).filter((candidate) => !el?.contains(candidate));
			const prior = inPlace(previous) ? list.filter((candidate) => !from(previous, candidate) || previous.contains(candidate)).pop() : void 0;
			const found = list.find(after) ?? prior ?? list[0];
			if (found) return found;
		}
	}
	function returnFocus(el, from, strict = false, range, setting = options.finalFocus?.() ?? "trigger") {
		if (setting === "none") return;
		const take = (target) => {
			if (!usable(target) || el.contains(target)) return false;
			const selection = target.ownerDocument.getSelection();
			const kept = range && target === before ? selection?.rangeCount && target.contains(selection.anchorNode) ? readCaret(selection) : range : void 0;
			restoreFocus(target);
			if (activeElement() !== target) return false;
			if (kept && target.contains(kept.range.startContainer)) {
				const { startContainer, startOffset, endContainer, endOffset } = kept.range;
				if (kept.backward) selection?.setBaseAndExtent(endContainer, endOffset, startContainer, startOffset);
				else selection?.setBaseAndExtent(startContainer, startOffset, endContainer, endOffset);
			}
			return true;
		};
		const chain = returnChain(el, take, from, strict);
		if (setting !== "trigger") chain.unshift(() => resolveTarget(setting, el.ownerDocument));
		firstUsable(chain, take);
	}
	function initialFocus(resolve, chosen) {
		if (!focusPending || !shown || !store.get().open || !behavior.movesFocus) return;
		focusPending = false;
		const planned = initialFocusPlan(opener);
		const plan = opener === "initial" && behavior.focusOnMount || planned === "popup" && chosen?.() ? "auto" : planned;
		if (plan === "none") return;
		const run = () => {
			if (!shown || !store.get().open) return;
			const target = plan === "popup" ? shown.el : resolve?.();
			if (!target) return;
			moveFocus(target);
			if (!shown || !store.get().open) return;
			const active = activeElement();
			if (!active || !composedContains(target, active) && !composedContains(shown.el, active)) {
				moveFocus(shown.el);
				return;
			}
			selectFilled(target);
		};
		if (openedOnPress) requestAnimationFrame(() => {
			const active = activeElement();
			if (!shown || !active || !composedContains(shown.el, active)) run();
		});
		else run();
	}
	function attach(el, config, binding) {
		const cleanups = [];
		const trigger = options.trigger();
		const host = config.host?.() ?? el;
		if (opener === "initial" && !before) {
			const active = activeElement();
			openedFrom(active && active !== active.ownerDocument.body && !composedContains(el, active) ? active : void 0);
		}
		const wasHidden = el.hasAttribute("hidden");
		el.removeAttribute("hidden");
		host.removeAttribute("hidden");
		const backdrop = shown?.backdrop;
		if (backdrop) {
			const stop = showBackdrop(backdrop, config.inline);
			cleanups.push(() => {
				stop();
				hideBackdrop(backdrop);
			});
		}
		if (!config.inline) {
			host.setAttribute("popover", "manual");
			try {
				host.showPopover();
			} catch {}
		}
		if (binding || wasHidden) entering.add(el);
		if (config.position && options.position) {
			const placement = options.position(() => config.anchor?.() ?? options.trigger(), el, config.position, () => options.close("anchor-hidden", { focus: false }));
			place = placement.place;
			checkPlacement = placement.follow;
			cleanups.push(placement, () => place = checkPlacement = void 0);
			if (config.rendered) cleanups.push(config.rendered(placement.follow));
		}
		if (!config.inline && !supportsTopLayer() && !host.style.zIndex) host.style.zIndex = "2147483000";
		cleanups.push(animateIn(el, enterPending ? () => {
			enterPending = false;
			complete(true);
		} : void 0));
		trackInput();
		let modal = quiet ? modalTriple(false) : options.modal();
		const blur = behavior.blur;
		const persistent = options.persistent?.() ?? [];
		const pressedBackdrop = (target, event) => target === el && !!event && "clientX" in event && outsideBox({
			x: event.clientX,
			y: event.clientY
		}, el.getBoundingClientRect());
		const returnsTo = returnTrigger() ?? (!trigger && before?.isConnected ? before : void 0);
		if (returnsTo || !trigger) path = [];
		for (let node = returnsTo ?? null; node && node !== el.ownerDocument.body; node = node.parentElement) {
			const { nextElementSibling: next, previousElementSibling: previous } = node;
			path.push({
				node,
				next: next && new WeakRef(next),
				previous: previous && new WeakRef(previous)
			});
		}
		const own = {
			parent: options.parent?.() ?? (trigger && findLayer(trigger)),
			active: () => store.get().open,
			exiting: () => !store.get().open && store.get().mounted,
			modal: modal.consumeOutsidePress,
			blocking: typeof behavior.blocking === "function" ? behavior.blocking(modal) : behavior.blocking,
			outsidePress: behavior.outsidePress,
			shield: behavior.shield,
			component: options.owner?.component,
			id: options.owner?.id,
			el,
			covers: (target) => host.contains(target),
			contains: (target, event) => el.contains(target) && !pressedBackdrop(target, event) || persistent.some((node) => node.contains(target)) || (options.contains ? options.contains(target, event) : !!options.trigger()?.contains(target)),
			overBackdrop: (x, y) => closedByPress && !!shown?.backdrop && !outsideBox({
				x,
				y
			}, shown.backdrop.getBoundingClientRect()) && outsideBox({
				x,
				y
			}, el.getBoundingClientRect()),
			returnTarget,
			onOutsidePress: (event) => {
				const target = event.composedPath()[0];
				options.close("outside-press", {
					event,
					focus: outsidePressFocus({
						type: event.type,
						focusable: !!target?.closest?.(focusableSelector),
						consumed: modal.consumeOutsidePress
					})
				});
			},
			takesEscape: options.takesEscape,
			onEscape: (event) => {
				event.preventDefault();
				if (options.onEscape) options.onEscape(event);
				else options.close("escape-key", {
					event,
					focus: true
				});
			},
			onBlur: blur === "never" ? void 0 : blur === "always" ? (event) => options.close("window-blur", {
				event,
				focus: false
			}) : ((event) => setTimeout(() => {
				const active = focusedFrom(el) ?? el.ownerDocument.activeElement;
				if (active?.tagName === "IFRAME" && !el.contains(active)) options.close("focus-out", {
					event,
					focus: false
				});
			}))
		};
		layer = own;
		layerParts.set(own, [el, ...backdrop ? [backdrop] : []]);
		cleanups.push(pushLayer(own));
		showsAgain.set(own, {
			inside: (outer) => outer.contains(el) || !!trigger && outer.contains(trigger),
			again: () => {
				const focused = activeElement();
				hide();
				for (const part of [host, backdrop]) try {
					part?.hidePopover();
				} catch {}
				show();
				if (focused && focused !== activeElement()) focused.focus({ preventScroll: true });
			}
		});
		if (modal.inertAndLock) freezing.add(own);
		for (const onShow of [options.onShow, config.onShow]) {
			const cleanup = onShow?.(own);
			if (cleanup) cleanups.push(cleanup);
		}
		let releaseLock;
		let releaseOwnInert;
		let pendingFreeze;
		const freezePage = () => {
			const keep = [
				el,
				...shown?.backdrop ? [shown.backdrop] : [],
				...persistent
			];
			if (trigger && behavior.keepTrigger) keep.push(trigger);
			for (const layer2 of activeLayers()) if (layer2 !== own && above(layer2, own)) keep.push(...layerParts.get(layer2) ?? []);
			releaseLock = lockScroll(el.ownerDocument, el);
			const inert = inertOutside(keep);
			own.keep = inert.keep;
			releaseInert = releaseOwnInert = inert;
		};
		const thawPage = () => {
			pendingFreeze?.();
			releaseOwnInert?.();
			releaseLock?.();
			if (releaseInert === releaseOwnInert) releaseInert = void 0;
			releaseOwnInert = releaseLock = own.keep = void 0;
		};
		if (modal.inertAndLock) pendingFreeze = afterPaint(() => {
			pendingFreeze = void 0;
			if (!store.get().open) return;
			const focused = activeElement();
			freezePage();
			if (tabMode() === "trap" && focused && !usable(focused)) {
				focusPending = true;
				initialFocus(config.initialFocus, config.chosenFocus);
			}
		});
		remodal = () => {
			const next = quiet ? modalTriple(false) : options.modal();
			own.modal = next.consumeOutsidePress;
			own.blocking = typeof behavior.blocking === "function" ? behavior.blocking(next) : behavior.blocking;
			if (next.inertAndLock) freezing.add(own);
			else freezing.delete(own);
			if (next.inertAndLock && !modal.inertAndLock && store.get().open) freezePage();
			else if (!next.inertAndLock && modal.inertAndLock) thawPage();
			modal = next;
		};
		cleanups.push(thawPage, () => remodal = void 0);
		const beneath = new Set(activeLayers());
		for (let up = own.parent; up; up = up.parent) beneath.add(up);
		beneath.delete(own);
		for (const layer2 of beneath) if (layer2.keep && above(own, layer2)) for (const part of [el, ...backdrop ? [backdrop] : []]) cleanups.push(layer2.keep(part));
		if (tabMode() === "flow" && behavior.dismissOnFocusLoss) {
			let press;
			cleanups.push(on(el.ownerDocument, "mousedown", (event) => {
				press = event;
				tabbing = false;
				setTimeout(() => {
					if (press === event) press = void 0;
				});
			}, { capture: true }), on(el.ownerDocument, "focusin", (event) => {
				tabbing = false;
				const target = focusedFrom(el) ?? event.target;
				if (!store.get().open || layerContains(own, target)) return;
				if (press && own.contains(target, press)) return;
				options.close("focus-out", {
					event,
					focus: false
				});
			}), on(el, "focusout", (event) => {
				if (!tabbing || event.relatedTarget) return;
				setTimeout(() => {
					const now = activeElement(el.ownerDocument);
					if (store.get().open && !(now && layerContains(own, now))) options.close("focus-out", {
						event,
						focus: false
					});
				});
			}));
		}
		cleanups.push(guardFrames(el, () => tabMode() === "trap"));
		if (behavior.closeWatcher) {
			const stop = watchClose((event) => options.close("back", {
				event,
				focus: true
			}));
			if (stop) {
				releaseWatcher = stop;
				cleanups.push(() => {
					stop();
					if (releaseWatcher === stop) releaseWatcher = void 0;
				});
			}
		}
		const onSubmit = (event) => {
			const form = event.target;
			const submitter = event.submitter;
			if ((submitter?.getAttribute("formmethod") ?? form.getAttribute("method"))?.toLowerCase() !== "dialog" || findLayer(form) !== own) return;
			event.preventDefault();
			options.close("close-press", {
				event,
				focus: true,
				returnValue: submitter?.value || void 0
			});
		};
		el.addEventListener("submit", onSubmit);
		cleanups.push(() => el.removeEventListener("submit", onSubmit));
		if (store.get().open && !focusPending && tabMode() === "trap" && focusIsLost()) focusPending = true;
		const inside = activeLayers().filter((other) => other !== own && showsAgain.get(other)?.inside(el));
		for (const other of inside) {
			const shows = showsAgain.get(other);
			if (!inside.some((mid) => mid !== other && mid.el instanceof HTMLElement && shows.inside(mid.el))) shows.again();
		}
		queueMicrotask(() => initialFocus(config.initialFocus, config.chosenFocus));
		return () => {
			cleanups.forEach((cleanup) => cleanup());
			if (layer === own) layer = void 0;
			if (!store.get().mounted && !config.inline) try {
				host.hidePopover();
			} catch {}
		};
	}
	function show(binding = false) {
		if (!bound || shown) return;
		const { el, config } = bound;
		shown = {
			el,
			cleanup: () => {},
			backdrop: config.backdrop?.()
		};
		shown.cleanup = attach(el, config, binding);
	}
	function showBackdrop(backdrop, inline = false) {
		backdrop.removeAttribute("hidden");
		if (inline) return animateIn(backdrop);
		backdrop.setAttribute("popover", "manual");
		try {
			backdrop.showPopover();
		} catch {}
		if (!supportsTopLayer() && !backdrop.style.zIndex) backdrop.style.zIndex = "2147483000";
		return animateIn(backdrop);
	}
	function hideBackdrop(backdrop) {
		if (!store.get().mounted) try {
			backdrop.hidePopover();
		} catch {}
	}
	function hide() {
		if (!shown) return;
		const { cleanup } = shown;
		shown = void 0;
		cleanup();
	}
	function keydown(event) {
		tabbing = event.key === "Tab";
		if (event.key === "Escape" && layer) return escapeLayer(layer, event);
		const popup = shown?.el;
		if (event.key !== "Tab" || !popup) return;
		const mode = tabMode();
		if (mode === "native") return;
		if (mode === "close") return options.close("focus-out", {
			event,
			focus: false
		});
		const list = tabbables(popup);
		const stops = composedTabbables(popup);
		const first = stops[0];
		const last = stops.at(-1);
		const active = activeElement();
		const atStart = !first || active === first || active === popup;
		const atEnd = !last || active === last;
		const ahead2 = mode === "trap" ? positiveTabStops(list, popup) : [];
		if (ahead2.length) {
			const order = [...ahead2, ...list.filter((el) => !ahead2.includes(el))];
			const index = order.indexOf(active);
			const next = active === popup ? order.at(event.shiftKey ? -1 : 0) : order.at((index + (event.shiftKey ? -1 : 1)) % order.length);
			const crossing = ahead2.includes(active) || !!next && ahead2.includes(next);
			const shadow = active?.shadowRoot;
			const entersShadow = !event.shiftKey && !!shadow && tabbables(shadow).length > 0;
			if (active !== popup && (index < 0 || !crossing || entersShadow)) return;
			event.preventDefault();
			next?.focus({ preventScroll: true });
			return;
		}
		if (mode === "trap") {
			if (event.shiftKey ? atStart : atEnd) {
				event.preventDefault();
				((event.shiftKey ? last : first) ?? popup).focus({ preventScroll: true });
				return;
			}
			const index = list.indexOf(active);
			const next = index < 0 ? void 0 : list[index + (event.shiftKey ? -1 : 1)];
			const group = next && !next.checked ? radioGroup(next) : [];
			if (group.some((radio) => radio.checked) && !group.includes(active)) {
				event.preventDefault();
				next?.focus({ preventScroll: true });
				return;
			}
			setTimeout(() => {
				const now = activeElement(popup.ownerDocument);
				if (shown?.el === popup && !(now && (composedContains(popup, now) || !!layer && layerContains(layer, now)))) ((event.shiftKey ? last : first) ?? popup).focus({ preventScroll: true });
			});
			return;
		}
		const trigger = options.trigger() ?? (before?.isConnected ? before : void 0);
		if (!trigger) return;
		if (event.shiftKey && atStart) {
			event.preventDefault();
			trigger.focus({ preventScroll: true });
		} else if (!event.shiftKey && atEnd) {
			const next = nextTabbable(trigger, popup);
			if (!next) return;
			event.preventDefault();
			next.focus();
		}
	}
	return {
		bind(el, config = {}) {
			let cancelled = false;
			const unregister = registerPopupElement(el);
			const start = () => {
				bound = {
					el,
					config
				};
				if (store.get().mounted) {
					if (shown && shown.el !== el) hide();
					show(true);
				}
			};
			if (el.isConnected) start();
			else queueMicrotask(() => {
				if (!cancelled && el.isConnected) start();
			});
			return () => {
				cancelled = true;
				const setting = options.finalFocus?.() ?? "trigger";
				unregister();
				if (bound?.el !== el) return;
				bound = void 0;
				if (shown?.el === el) {
					const active = activeElement();
					const held = store.get().open && behavior.movesFocus && !quiet && (!active || active === el.ownerDocument.body || composedContains(el, active));
					const from = upstream;
					hide();
					if (held) {
						const range = caret;
						caret = void 0;
						queueMicrotask(() => {
							if (!bound && !el.isConnected && focusIsLost()) returnFocus(el, from, true, range, setting);
						});
					}
				}
			};
		},
		keydown,
		triggerKeydown(event) {
			const popup = shown?.el;
			if (event.key !== "Tab" || event.shiftKey || !popup || !store.get().open) return;
			if (tabMode() !== "flow") return;
			event.preventDefault();
			(composedTabbables(popup)[0] ?? popup).focus({ preventScroll: true });
		},
		opening(by, event) {
			opener = by;
			openedOnPress = event?.type === "pointerdown";
			openedByKey = event?.type === "keydown";
		},
		opener: () => opener,
		observe(listener) {
			observer = listener;
		},
		requestClose: (reason, event) => options.close(reason, {
			event,
			focus: true
		}),
		returnFocus(mode) {
			returnMode = mode;
		},
		initialFocus,
		place: () => place?.(),
		checkPlacement: () => checkPlacement?.(),
		updateModal: () => remodal?.(),
		layer: () => layer,
		element: () => shown?.el,
		mountedAs,
		backdrop(backdrop) {
			if (!shown || shown.backdrop === backdrop) return () => {};
			const { el } = shown;
			const host = bound?.config.host?.() ?? el;
			const inline = !!bound?.config.inline;
			shown.backdrop = backdrop;
			const stop = showBackdrop(backdrop, inline);
			const active = activeElement();
			if (!inline) try {
				host.hidePopover();
				host.showPopover();
			} catch {}
			if (active && active !== activeElement()) active.focus({ preventScroll: true });
			const release = layer?.keep?.(backdrop);
			return () => {
				release?.();
				stop();
				if (shown?.backdrop === backdrop) shown.backdrop = void 0;
				hideBackdrop(backdrop);
			};
		}
	};
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/bound-keys.js
var queued = /* @__PURE__ */ new WeakMap();
function later(store, edit) {
	const waiting = queued.get(store);
	if (waiting) {
		waiting.push(edit);
		return;
	}
	const edits = [edit];
	queued.set(store, edits);
	afterBind(() => {
		queued.delete(store);
		const draft = {};
		for (const run of edits) run(draft);
		store.set(draft);
	});
}
function keyWhileBound(store, field, key) {
	const edit = (change) => later(store, (draft) => {
		draft[field] = change(draft[field] ?? store.get()[field]);
	});
	let bound = true;
	let added = false;
	edit((keys) => {
		if (!bound) return keys;
		added = true;
		return [...keys, key];
	});
	return () => {
		bound = false;
		edit((keys) => {
			if (!added) return keys;
			const index = keys.indexOf(key);
			return index === -1 ? keys : keys.filter((_, at) => at !== index);
		});
	};
}
function flagWhileBound(store, key, { now = false } = {}) {
	const flag = (value) => now ? store.set({ [key]: value }) : later(store, (draft) => draft[key] = value);
	flag(true);
	return () => flag(false);
}
function settleFlag(store, key) {
	later(store, (draft) => {
		if (draft[key] === void 0 && store.get()[key] === null) draft[key] = false;
	});
}
// node_modules/@ui-sdk/core/dist/foundation/text/accessible-name.js
var implicitRoles = [
	["button", "button"],
	["a[href]", "link"],
	["input[type=checkbox][switch]", "switch"],
	["input[type=checkbox]", "checkbox"],
	["input[type=radio]", "radio"],
	["input[type=range]", "slider"],
	["dialog", "dialog"],
	["h1, h2, h3, h4, h5, h6", "heading"]
];
var namedByContent = /* @__PURE__ */ new Set([
	"button",
	"cell",
	"checkbox",
	"columnheader",
	"gridcell",
	"heading",
	"link",
	"menuitem",
	"menuitemcheckbox",
	"menuitemradio",
	"option",
	"radio",
	"row",
	"rowheader",
	"switch",
	"tab",
	"treeitem"
]);
function roleOf(el) {
	const explicit = el.getAttribute("role")?.trim().split(/\s+/)[0];
	if (explicit) return explicit;
	return implicitRoles.find(([selector]) => el.matches(selector))?.[1] ?? "";
}
function isHidden(el) {
	if (el.hasAttribute("hidden") || el.getAttribute("aria-hidden") === "true") return true;
	const style = el.ownerDocument.defaultView?.getComputedStyle(el);
	return style?.display === "none" || style?.visibility === "hidden";
}
function byId(el, id) {
	return el.getRootNode().getElementById?.(id) ?? null;
}
function labelledByOf(el) {
	return (el.getAttribute("aria-labelledby") ?? "").split(/\s+/).map((id) => id && byId(el, id)).filter((label) => !!label).map((label) => label.getAttribute("aria-label") ?? contentOf(label, true)).join(" ");
}
function embeddedName(el) {
	if (el.localName === "img") return el.getAttribute("alt") ?? "";
	if (el.localName === "fieldset") {
		const legend = [...el.children].find((child) => child.localName === "legend");
		return legend ? contentOf(legend) : "";
	}
	if (el.localName !== "svg") return "";
	return [...el.children].find((child) => child.localName === "title")?.textContent ?? "";
}
function nameWithin(el, labelling, hidden) {
	if (el.matches("input, select, textarea")) return "";
	const own = !labelling && labelledByOf(el) || el.getAttribute("aria-label")?.trim() || embeddedName(el);
	if (own) return ` ${own} `;
	if (el.localName === "svg") return "";
	const content = contentOf(el, labelling, hidden);
	const title = el.getAttribute("title");
	return content || (title ? ` ${title} ` : "");
}
function contentOf(el, labelling = false, hidden) {
	let text = "";
	for (const node of el.childNodes) if (node.nodeType === Node.TEXT_NODE) text += node.nodeValue;
	else if (node.nodeType === Node.ELEMENT_NODE) {
		hidden ??= isHidden(el);
		if (!hidden && isHidden(node)) continue;
		const name = nameWithin(node, labelling, hidden);
		text += apart(node, name) ? ` ${name} ` : name;
	}
	return text;
}
function apart(el, name) {
	const display = el.ownerDocument.defaultView?.getComputedStyle(el).display;
	return !!display && display !== "inline" && (!display.startsWith("inline") || !!name.trim());
}
var collapse = (text) => text.replace(/\s+/g, " ").trim();
function labelElements(el) {
	const labels = el.labels;
	return labels && typeof labels.item === "function" ? [...labels] : [];
}
var labelsOf = (el) => labelElements(el).map((label) => contentOf(label)).join(" ");
var nameSources = [
	labelledByOf,
	(el) => el.getAttribute("aria-label") ?? "",
	labelsOf,
	embeddedName,
	(el) => namedByContent.has(roleOf(el)) ? contentOf(el) : "",
	(el) => el.getAttribute("title") ?? ""
];
var labelsLast = [...nameSources.filter((source) => source !== labelsOf), labelsOf];
function firstName(el, sources) {
	for (const source of sources) {
		const name = collapse(source(el));
		if (name) return name;
	}
	return "";
}
function accessibleName(el) {
	return firstName(el, nameSources);
}
function hasAccessibleName(el) {
	return firstName(el, labelsLast) !== "";
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/elements.js
function elements(context, slot) {
	const bound = [...context.parts()].filter((part) => part.slot === slot && !!part.el?.isConnected);
	return inDocumentOrder(bound).map(({ el, key, props }) => ({
		el,
		key,
		props
	}));
}
// node_modules/@ui-sdk/core/dist/foundation/popups/popup-steps.js
function unopened(reason, event) {
	return popupResult(Promise.resolve({
		reason,
		source: changeSource(reason, event)
	}));
}
function createOpenSteps(config) {
	const { popup, store, rules = {} } = config;
	const imperative = "imperative";
	const triggerPress = "trigger-press";
	let pending;
	let requested;
	let openAnchor;
	popup.observe((open) => {
		const closed = open ? void 0 : requested ?? {
			reason: imperative,
			source: "programmatic"
		};
		requested = void 0;
		if (!closed) return;
		pending?.resolve(closed);
		pending = void 0;
		return closed;
	});
	config.onDestroy(() => {
		pending?.resolve({
			reason: "unmount",
			source: "programmatic"
		});
		pending = void 0;
	});
	function result(signal) {
		if (!pending) {
			let resolve;
			pending = {
				promise: popupResult(new Promise((done) => resolve = done)),
				resolve
			};
		}
		if (signal && !signal.aborted) {
			const abort = () => popup.requestClose("imperative");
			signal.addEventListener("abort", abort, { once: true });
			pending.promise.then(() => signal.removeEventListener("abort", abort));
		}
		return pending.promise;
	}
	let changingTo;
	const change = (open, details) => {
		const before = changingTo;
		changingTo = open;
		try {
			return config.change(open, details);
		} finally {
			changingTo = before;
		}
	};
	function show(request = {}, openReason) {
		return attempt(request, openReason).result;
	}
	function attempt(request, openReason) {
		const { event, signal } = request;
		if (signal?.aborted) return {
			opened: false,
			result: unopened(imperative)
		};
		const payloadReason = request.reason ?? (event ? triggerPress : imperative);
		const reason = openReason ?? payloadReason;
		const settled = {
			...request,
			reason,
			payloadReason
		};
		let opened = false;
		const open = (by = request.by ?? "imperative") => {
			openAnchor = request.anchor;
			const restorePayload = config.payload?.opening(request.trigger, request.payload, {
				reason: payloadReason,
				event
			});
			popup.opening(by, event);
			opened = change(true, {
				reason,
				event
			});
			if (!opened) restorePayload?.();
			return opened;
		};
		if (store.get().open) {
			if (popup.opener() === "hover" && request.by !== "hover") popup.opening(request.by ?? "imperative", event);
			if (request.trigger === void 0 && config.payload?.reopening(request, { reason: payloadReason }) && request.anchor) openAnchor = request.anchor;
			rules.reopen?.(settled, open);
			return {
				opened,
				result: result(signal)
			};
		}
		if (rules.open) rules.open(settled, open);
		else open();
		return {
			opened,
			result: opened ? result(signal) : unopened(reason, event)
		};
	}
	function hide(request = {}) {
		if (!store.get().open) return false;
		const { event, returnValue } = request;
		const reason = request.reason ?? imperative;
		if (config.dismissal && !config.dismissal.allows(reason, event)) return false;
		let closed = false;
		const close = () => {
			requested = {
				reason,
				source: changeSource(reason, event),
				returnValue
			};
			popup.returnFocus(request.focus ?? config.returnFocus ?? true);
			const changed = change(false, {
				reason,
				event,
				...returnValue !== void 0 && { returnValue }
			});
			if (!changed) {
				popup.returnFocus(true);
				requested = void 0;
			}
			closed = changed;
			return changed;
		};
		if (rules.close) rules.close({
			...request,
			reason
		}, close);
		else close();
		return closed;
	}
	function takeOver({ trigger, payload, anchor, reason, event }) {
		openAnchor = anchor;
		config.payload?.handOver(trigger, payload, {
			reason,
			event
		});
	}
	const showFor = (reason, event) => attempt({
		reason: imperative,
		event
	}, reason).opened;
	return {
		api: {
			isOpen: () => store.get().open,
			setOpen: (open, { reason, event } = {}) => open !== (changingTo ?? store.get().open) && (open ? showFor(reason, event) : hide({
				reason,
				event
			})),
			open: (options = {}) => show({
				...options,
				reason: options.reason ?? imperative
			}),
			close: ({ reason, event, returnValue } = {}) => hide({
				reason,
				event,
				returnValue
			}),
			toggle: ({ reason, event } = {}) => store.get().open ? hide({
				reason,
				event
			}) : showFor(reason, event)
		},
		show,
		attempt,
		hide,
		takeOver,
		result,
		anchor: () => openAnchor
	};
}
// node_modules/@ui-sdk/core/dist/foundation/popups/create-popup.js
function createPopup(primitiveContext, config) {
	const context = primitiveContext;
	const { store, element, options } = context;
	const { preset } = config;
	const contentSlot = config.slot ?? "content";
	const triggerSlot = config.trigger ?? "trigger";
	const change = createChange(context);
	const contentProps = (key) => key !== void 0 && context.props(contentSlot, key) || elements(context, contentSlot)[0]?.props || context.props(contentSlot) || {};
	const triggerElement = () => {
		if (rules?.trigger) return rules.trigger();
		const key = store.get().trigger;
		return key !== null && element(triggerSlot, key) || element(triggerSlot);
	};
	let goneAtOpen = null;
	let onlyTrigger;
	const openedFrom = () => {
		const key = store.get().trigger;
		if (rules?.trigger || key === null || key === goneAtOpen) return triggerElement();
		const only = onlyTrigger ?? elements(context, triggerSlot).length <= 1;
		return element(triggerSlot, key) ?? (only ? element(triggerSlot) : void 0);
	};
	let wasOpen = store.get().open;
	store.subscribe(() => {
		const { open, trigger } = store.get();
		if (open === wasOpen) return;
		wasOpen = open;
		if (!open) return;
		goneAtOpen = trigger !== null && !element(triggerSlot, trigger) ? trigger : null;
		onlyTrigger = elements(context, triggerSlot).length <= 1;
	});
	function nextTrigger(except) {
		for (const part of context.parts()) if (part.slot === triggerSlot && part.key !== except && part.el?.isConnected) return part.key;
	}
	const core = {
		label: context.label,
		role: config.role ?? preset.role,
		store,
		options,
		onOptions: context.onOptions,
		onDestroy: context.onDestroy,
		element,
		parts: context.parts,
		preset,
		get popup() {
			return popup;
		},
		get control() {
			return control;
		},
		triggerElement,
		triggerSlot,
		nextTrigger,
		firstTrigger() {
			for (const part of context.parts()) if (part.slot === triggerSlot) return nextTrigger() ?? part.key;
		},
		triggerDisabled: (key) => !!context.props(triggerSlot, key)?.disabled,
		contentProps
	};
	const rules = core.rules = config.rules?.(core);
	const dismissal = preset.dismissal?.(options, rules);
	const presentation = preset.presentation?.(core, dismissal);
	const press = preset.press?.(core);
	const group = preset.group?.(core);
	const hover = preset.hover?.(core, group);
	const focus = preset.focus?.(core);
	const triggerName = preset.triggerName?.(core);
	preset.resetStyles?.prepare(context.label, contentSlot);
	preset.placement?.prepare();
	function modalOf(arriving, state) {
		if (preset.modal === void 0) return;
		return { modal: arriving.modal ?? (state.presentation === "sheet" ? true : preset.modal) };
	}
	function updateModal() {
		const patch = modalOf(options(), store.get());
		if (patch) store.set(patch);
	}
	function dismiss(reason, details) {
		if (rules?.dismiss) rules.dismiss(reason, details);
		else control.hide({
			reason,
			...details
		});
	}
	const popup = createPopupLayer({
		...config.behavior,
		preset: preset.behavior,
		position: preset.placement?.position,
		owner: {
			component: context.label,
			id: context.id
		},
		store,
		trigger: triggerElement,
		returnTrigger: openedFrom,
		contains: (target, event) => rules?.contains ? rules.contains(target, event) : !!triggerElement()?.contains(target) || !!press?.contains(target, event),
		close: dismiss,
		modal: () => rules?.modal?.() ?? modalTriple(store.get().modal),
		parent: () => rules?.parent?.(),
		persistent: () => rules?.persistent?.() ?? [],
		finalFocus: () => contentProps().finalFocus,
		takesEscape: rules?.takesEscape,
		onEscape: (event) => rules?.onEscape ? rules.onEscape(event) : dismiss("escape-key", {
			event,
			focus: true
		}),
		onShow: (layer) => rules?.onShow?.(layer),
		onOpenChange(open, closed) {
			rules?.onOpenChange?.(open, closed);
			group?.change(open);
			if (open) {
				presentation?.open();
				updateModal();
				return;
			}
			hover?.clear();
			focus?.clear();
		},
		onOpenChangeComplete(open, closed) {
			rules?.onOpenChangeComplete?.(open, closed);
			options().onOpenChangeComplete?.(open);
		}
	});
	const control = createOpenSteps({
		dismissal,
		popup,
		store,
		payload: preset.payload?.(store, (payload, details) => change("payload", payload, details)),
		change: (open, details) => change("open", open, {
			...details,
			...rules?.details?.()
		}),
		onDestroy: context.onDestroy,
		get returnFocus() {
			return rules?.returnFocus;
		},
		rules: {
			open(request, open) {
				hover?.clear();
				group?.opening(request.event);
				if (rules?.open) rules.open(request, open);
				else open();
			},
			reopen(request) {
				hover?.clear();
				if (rules?.reopen) return rules.reopen(request);
				const { trigger, payload, payloadReason, event } = request;
				if (trigger !== void 0 && trigger !== store.get().trigger) control.takeOver({
					trigger,
					payload,
					reason: payloadReason,
					event
				});
			},
			close: (request, close) => rules?.close ? rules.close(request, close) : close()
		}
	});
	updateModal();
	deriveFromOptions(context, ["modal"], (synced, state, arriving) => modalOf(arriving, {
		...state,
		...synced
	}));
	let modalShown = store.get().modal;
	store.subscribe(() => {
		const { modal } = store.get();
		if (modal === modalShown) return;
		modalShown = modal;
		popup.updateModal();
	});
	const features = {
		dismissal,
		presentation,
		press,
		group,
		hover,
		focus,
		triggerName,
		rules
	};
	return {
		...control.api,
		getPayload: () => store.get().payload,
		focus: () => triggerElement()?.focus(),
		internal: Object.assign(core, features)
	};
}
function popupState(options) {
	const open = options.open ?? options.defaultOpen ?? false;
	return {
		open,
		mounted: open,
		trigger: null,
		payload: void 0,
		titled: null,
		described: false,
		modal: false,
		presentation: "popover"
	};
}
// node_modules/@ui-sdk/core/dist/foundation/popups/dismissal.js
function createDismissal(options, rules = {}) {
	const dismissible = () => options().dismissible !== false;
	const attempt = (reason, event) => options().onDismissAttempt?.({
		reason,
		event
	});
	return {
		allows(reason, event) {
			const refused = rules.refusal?.(reason) ?? (isDismissal(reason) && !dismissible() ? "attempt" : void 0);
			if (!refused) return true;
			if (refused === "attempt" && reason !== "focus-out" && reason !== "window-blur") {
				attempt(reason, event);
				rules.refused?.(reason);
			}
			return false;
		},
		sheet: {
			dismissible,
			onDismissAttempt: (event) => attempt("swipe", event)
		}
	};
}
// node_modules/@ui-sdk/core/dist/foundation/platform/anchoring.js
var supported;
function supportsAnchoring() {
	supported ??= typeof CSS !== "undefined" && typeof CSS.supports === "function" && [
		"position-anchor: --a",
		"position-try-fallbacks: flip-y",
		"position-visibility: always"
	].every((declaration) => CSS.supports(declaration));
	return supported;
}
var fillsLayoutViewport = (viewport) => {
	const root = document.documentElement;
	return !viewport.x && !viewport.y && Math.abs(viewport.width - root.clientWidth) < 1 && Math.abs(viewport.height - root.clientHeight) < 1;
};
function anchorable(anchor, shown, el, style, viewport) {
	if (!supportsAnchoring() || anchor.getRootNode() !== el.getRootNode() || !(shown.width || shown.height) || !fillsLayoutViewport(viewport)) return false;
	const moves = (durations) => durations.split(",").some((duration) => parseFloat(duration) > 0);
	return !moves(style.transitionDuration) && (style.animationName === "none" || !moves(style.animationDuration));
}
function anchorStyles(name, side, align, options, size) {
	const { sideOffset, alignOffset, collisionPadding: padding } = options;
	const vertical = side === "top" || side === "bottom";
	const [start, end] = vertical ? ["left", "right"] : ["top", "bottom"];
	const length = vertical ? size.width : size.height;
	const ideal = align === "start" ? `anchor(${start}) + ${alignOffset}px` : align === "end" ? `anchor(${end}) - ${length + alignOffset}px` : `anchor(center) - ${length / 2 - alignOffset}px`;
	const facing = opposite[side];
	return {
		[facing]: `round(anchor(${side}), 1px)`,
		[side]: "auto",
		[`margin-${facing}`]: `${sideOffset}px`,
		[`margin-${side}`]: `${padding}px`,
		[start]: `round(min(max(${ideal}, min(${padding}px, anchor(${end}))), max(100% - ${length + padding}px, anchor(${start}) - ${length}px)), 1px)`,
		"position-anchor": name,
		"position-try-fallbacks": vertical ? "flip-y" : "flip-x",
		"position-visibility": "always"
	};
}
var names = /* @__PURE__ */ new WeakMap();
var named = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.anchor-names@1")] ??= { count: 0 };
function nameAnchor(anchor) {
	let name = names.get(anchor);
	if (!name) {
		name = `--ui-anchor-${++named.count}`;
		names.set(anchor, name);
	}
	if (!anchor.style.getPropertyValue("anchor-name").split(",").some((part) => part.trim() === name)) {
		const current = getComputedStyle(anchor).getPropertyValue("anchor-name");
		anchor.style.setProperty("anchor-name", current && current !== "none" ? `${current}, ${name}` : name);
	}
	return name;
}
function unnameAnchor(anchor) {
	const name = names.get(anchor);
	const rest = anchor.style.getPropertyValue("anchor-name").split(",").map((part) => part.trim()).filter((part) => part && part !== name);
	if (rest.length) anchor.style.setProperty("anchor-name", rest.join(", "));
	else anchor.style.removeProperty("anchor-name");
	if (!anchor.getAttribute("style")) anchor.removeAttribute("style");
}
// node_modules/@ui-sdk/core/dist/foundation/platform/moves.js
var wakers = /* @__PURE__ */ new Map();
var idle = () => {};
var unlisten = idle;
var wakeOutside = (event) => wakers.forEach((popup, wake) => event.target instanceof Node && popup?.contains(event.target) || wake());
var wakeOnChanges = (records) => wakers.forEach((popup, wake) => records.some((record) => record.attributeName != "aria-activedescendant" && !popup?.contains(record.target)) && wake());
function listen() {
	const listening = new AbortController();
	const options = {
		capture: true,
		passive: true,
		signal: listening.signal
	};
	const targets = [
		[document, [
			"scroll",
			"load",
			"input",
			"pointermove",
			"focusin",
			"transitionstart",
			"animationstart"
		]],
		[window, ["resize"]],
		[window.visualViewport, ["resize", "scroll"]],
		[document.fonts, ["loadingdone"]]
	];
	for (const [target, types] of targets) for (const type of types) target?.addEventListener(type, wakeOutside, options);
	const changes = new MutationObserver(wakeOnChanges);
	changes.observe(document, {
		subtree: true,
		childList: true,
		attributes: true,
		characterData: true
	});
	return () => {
		listening.abort();
		changes.disconnect();
	};
}
var roots = /* @__PURE__ */ new Map();
function listenIn(root) {
	const listening = new AbortController();
	const options = {
		capture: true,
		passive: true,
		signal: listening.signal
	};
	for (const type of [
		"scroll",
		"load",
		"transitionstart",
		"animationstart"
	]) root.addEventListener(type, wakeOutside, options);
	const changes = new MutationObserver(wakeOnChanges);
	changes.observe(root, {
		subtree: true,
		childList: true,
		attributes: true,
		characterData: true
	});
	return () => {
		listening.abort();
		changes.disconnect();
	};
}
function shadowRootsAround(node) {
	const found = [];
	for (let at = node; at;) if (at.nodeType === 11 && "host" in at) {
		found.push(at);
		at = at.host;
	} else at = at.assignedSlot ?? at.parentNode;
	return found;
}
function watchShadowRoots(shadowRoots) {
	const watched = [...shadowRoots];
	for (const root of watched) {
		const entry = roots.get(root) ?? {
			count: 0,
			stop: listenIn(root)
		};
		entry.count++;
		roots.set(root, entry);
	}
	return () => {
		for (const root of watched.splice(0)) {
			const entry = roots.get(root);
			if (--entry.count) continue;
			entry.stop();
			roots.delete(root);
		}
	};
}
function watchMoves(wake, popup) {
	if (!wakers.size) unlisten = listen();
	const sizes = typeof ResizeObserver == "function" ? new ResizeObserver(wake) : void 0;
	if (popup) sizes?.observe(popup);
	wakers.set(wake, sizes && popup);
	return () => {
		sizes?.disconnect();
		wakers.delete(wake);
		if (wakers.size) return;
		unlisten();
		unlisten = idle;
	};
}
// node_modules/@ui-sdk/core/dist/foundation/platform/position.js
function renderedRect(el) {
	let rendered = el;
	if (!el.getClientRects().length) {
		if (getComputedStyle(el).display !== "contents") return;
		rendered = el.ownerDocument.createRange();
		rendered.selectNodeContents(el);
		if (!rendered.getClientRects().length) return;
	}
	const { x, y, width, height } = rendered.getBoundingClientRect();
	return {
		x,
		y,
		width,
		height
	};
}
function anchorRect(anchor) {
	const rect = "getBoundingClientRect" in anchor ? anchor.getBoundingClientRect() : {
		width: 0,
		height: 0,
		...anchor
	};
	return {
		x: rect.x,
		y: rect.y,
		width: rect.width,
		height: rect.height,
		left: rect.x,
		top: rect.y,
		right: rect.x + rect.width,
		bottom: rect.y + rect.height
	};
}
var isVertical = (side) => side === "top" || side === "bottom";
function place(anchor, size, side, align, options) {
	const { sideOffset, alignOffset } = options;
	const vertical = side === "top" || side === "bottom";
	let x = 0;
	let y = 0;
	if (side === "bottom") y = anchor.y + anchor.height + sideOffset;
	if (side === "top") y = anchor.y - size.height - sideOffset;
	if (side === "right") x = anchor.x + anchor.width + sideOffset;
	if (side === "left") x = anchor.x - size.width - sideOffset;
	if (vertical) {
		if (align === "start") x = anchor.x + alignOffset;
		if (align === "center") x = anchor.x + anchor.width / 2 - size.width / 2 + alignOffset;
		if (align === "end") x = anchor.x + anchor.width - size.width - alignOffset;
	} else {
		if (align === "start") y = anchor.y + alignOffset;
		if (align === "center") y = anchor.y + anchor.height / 2 - size.height / 2 + alignOffset;
		if (align === "end") y = anchor.y + anchor.height - size.height - alignOffset;
	}
	return {
		x,
		y
	};
}
function overflow(side, point, size, viewport, padding) {
	if (side === "bottom") return point.y + size.height - (viewport.y + viewport.height - padding);
	if (side === "top") return viewport.y + padding - point.y;
	if (side === "right") return point.x + size.width - (viewport.x + viewport.width - padding);
	return viewport.x + padding - point.x;
}
function available(side, anchor, viewport, options) {
	const { sideOffset, collisionPadding: padding } = options;
	const height = side === "bottom" ? viewport.y + viewport.height - padding - (anchor.y + anchor.height + sideOffset) : side === "top" ? anchor.y - sideOffset - padding - viewport.y : viewport.height - padding * 2;
	const width = side === "right" ? viewport.x + viewport.width - padding - (anchor.x + anchor.width + sideOffset) : side === "left" ? anchor.x - sideOffset - padding - viewport.x : viewport.width - padding * 2;
	return {
		width: Math.max(0, width),
		height: Math.max(0, height)
	};
}
var physicalAlign = (side, align, rtl = false) => rtl && isVertical(side) && align !== "center" ? align === "start" ? "end" : "start" : align;
var clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
function computePlacement(anchor, size, visible, placement) {
	const viewport = {
		x: 0,
		y: 0,
		...visible
	};
	const options = {
		...placement,
		side: physicalSide(placement.side, placement.rtl)
	};
	const align = physicalAlign(options.side, options.align, options.rtl);
	let side = options.side;
	let point = place(anchor, size, side, align, options);
	const over = overflow(side, point, size, viewport, options.collisionPadding);
	if (over > 0) {
		const other = opposite[side];
		const otherPoint = place(anchor, size, other, align, options);
		if (overflow(other, otherPoint, size, viewport, options.collisionPadding) < over) {
			side = other;
			point = otherPoint;
		}
	}
	const padding = options.collisionPadding;
	const room = available(side, anchor, viewport, options);
	let inside = false;
	if (overflow(side, point, size, viewport, padding) > 0) {
		if ((side === "top" || side === "bottom") && size.height && (anchor.height >= size.height || options.inside)) {
			inside = true;
			point.y = clamp(clamp(point.y, viewport.y + padding, viewport.y + viewport.height - size.height - padding), anchor.y, anchor.y + anchor.height - size.height);
			room.height = Math.max(0, viewport.height - padding * 2);
		} else if ((side === "left" || side === "right") && size.width && (anchor.width >= size.width || options.inside)) {
			inside = true;
			point.x = clamp(clamp(point.x, viewport.x + padding, viewport.x + viewport.width - size.width - padding), anchor.x, anchor.x + anchor.width - size.width);
			room.width = Math.max(0, viewport.width - padding * 2);
		}
	}
	if (side === "top" || side === "bottom") {
		const x = clamp(point.x, viewport.x + padding, viewport.x + viewport.width - size.width - padding);
		point.x = x === point.x ? x : clamp(x, anchor.x - size.width, anchor.x + anchor.width);
	} else {
		const y = clamp(point.y, viewport.y + padding, viewport.y + viewport.height - size.height - padding);
		point.y = y === point.y ? y : clamp(y, anchor.y - size.height, anchor.y + anchor.height);
	}
	return {
		...point,
		side,
		align: options.align,
		available: room,
		inside
	};
}
var stillFrames = 3;
var slowCheck = 500;
var roomVariables = ["--available-height", "--available-width"];
var roomRegistered = false;
function preparePosition() {
	if (roomRegistered) return;
	roomRegistered = true;
	ahead(() => registerUninherited(roomVariables));
}
function createWriter(el) {
	const written = /* @__PURE__ */ new Map();
	const changed = (name, value) => {
		if (written.get(name) === value) return false;
		written.set(name, value);
		return true;
	};
	return {
		style(name, value) {
			if (changed(`style:${name}`, value)) el.style.setProperty(name, value);
		},
		attribute(name, value) {
			if (!changed(name, value)) return;
			if (value === null) el.removeAttribute(name);
			else el.setAttribute(name, value);
		},
		reset: () => written.clear()
	};
}
function visibleViewport() {
	const visual = window.visualViewport;
	return {
		x: visual?.offsetLeft ?? 0,
		y: visual?.offsetTop ?? 0,
		width: visual?.width ?? document.documentElement.clientWidth,
		height: visual?.height ?? document.documentElement.clientHeight
	};
}
function position(anchorOrGetter, el, optionsOrGetter = {}, onAnchorHidden) {
	const read = () => typeof optionsOrGetter === "function" ? optionsOrGetter() : optionsOrGetter;
	const anchorOf = () => typeof anchorOrGetter === "function" ? anchorOrGetter() : anchorOrGetter;
	const resolve = (options) => ({
		side: options.side ?? "bottom",
		align: options.align ?? "start",
		sideOffset: Number(options.sideOffset ?? 4),
		alignOffset: Number(options.alignOffset ?? 0),
		collisionPadding: Number(options.collisionPadding ?? 8)
	});
	registerUninherited(roomVariables);
	Object.assign(el.style, {
		position: "fixed",
		inset: "auto",
		margin: "0",
		left: "0",
		top: "0"
	});
	const popup = createWriter(el);
	const style = getComputedStyle(el);
	let arrowWriter;
	let last = "";
	let insideAt = "";
	let placed = false;
	let renderedAnchor;
	let unwatched = false;
	let stopped = false;
	let watchedRoots = [];
	let unwatchRoots = () => {};
	let decided = false;
	let anchoring;
	let anchoredAt = {
		left: "0",
		top: "0"
	};
	let lastAnchorBox;
	const anchoredStyles = /* @__PURE__ */ new Set();
	function unanchor(at = {
		left: "0",
		top: "0"
	}) {
		if (anchoring) unnameAnchor(anchoring.anchor);
		anchoring = void 0;
		for (const name of anchoredStyles) popup.style(name, "");
		anchoredStyles.clear();
		last = "";
		popup.style("inset", "auto");
		popup.style("margin", "0");
		popup.style("left", at.left);
		popup.style("top", at.top);
	}
	function update() {
		if (stopped) return false;
		const options = read();
		const resolved = resolve(options);
		const arrowPadding = Number(options.arrowPadding ?? 6);
		const anchor = anchorOf();
		if (!anchor) return false;
		const node = "nodeType" in anchor ? anchor : void 0;
		const shown = node && renderedRect(node);
		if (node && placed && (!node.isConnected || !shown)) {
			if (anchoring) unanchor(anchoredAt);
			if (node.isConnected && renderedAnchor === node) {
				renderedAnchor = void 0;
				onAnchorHidden?.();
			}
			return false;
		}
		renderedAnchor = shown ? node : void 0;
		const around = node ? shadowRootsAround(node) : [];
		if (around.length !== watchedRoots.length || around.some((root, index) => root !== watchedRoots[index])) {
			unwatchRoots();
			watchedRoots = around;
			unwatchRoots = watchShadowRoots(around);
		}
		unwatched = !node && "getBoundingClientRect" in anchor;
		const viewport = visibleViewport();
		if (anchoring && (node !== anchoring.anchor || !fillsLayoutViewport(viewport))) unanchor();
		if (!decided) {
			decided = true;
			if (node && shown && anchorable(node, shown, el, style, viewport)) anchoring = {
				anchor: node,
				name: nameAnchor(node)
			};
			else for (const name of leftoverStyles) if (el.style.getPropertyValue(name)) el.style.removeProperty(name);
		} else if (anchoring) nameAnchor(anchoring.anchor);
		const first = !placed;
		const settles = first && entering.has(el);
		const transition = el.style.transition;
		if (first && !settles) el.style.transition = "none";
		const a = anchorRect(shown ?? anchor);
		const offsets = {
			width: el.offsetWidth,
			height: el.offsetHeight
		};
		const arrow = arrowOf(options);
		const arrowSize = arrow ? {
			width: arrow.offsetWidth,
			height: arrow.offsetHeight
		} : void 0;
		const surroundings = `${a.x},${a.y},${a.width},${a.height},${viewport.x},${viewport.y},${viewport.width},${viewport.height},${resolved.side},${resolved.align},${resolved.sideOffset},${resolved.alignOffset},${resolved.collisionPadding}`;
		const key = `${surroundings},${offsets.width},${offsets.height},${arrowSize?.width ?? ""},${arrowSize?.height ?? ""},${arrowPadding}`;
		if (key === last && (!arrow || arrow === arrowWriter?.el)) return false;
		last = key;
		const inner = {
			left: el.clientLeft,
			top: el.clientTop,
			width: el.clientWidth,
			height: el.clientHeight
		};
		const rtl = style.direction === "rtl";
		const exact = exactSize(style, offsets);
		if (anchoring) {
			const side = physicalSide(resolved.side, rtl);
			const styles = anchorStyles(anchoring.name, side, physicalAlign(side, resolved.align, rtl), resolved, exact);
			for (const [name, value] of Object.entries(styles)) {
				anchoredStyles.add(name);
				popup.style(name, value);
			}
		}
		const box = untransformed(el.getBoundingClientRect(), exact, style);
		const { scale } = box;
		const size = {
			width: exact.width * scale.x,
			height: exact.height * scale.y
		};
		const placement = {
			...resolved,
			inside: insideAt === surroundings,
			sideOffset: resolved.sideOffset * (isVertical(resolved.side) ? scale.y : scale.x),
			alignOffset: resolved.alignOffset * (isVertical(resolved.side) ? scale.x : scale.y),
			rtl
		};
		const anchorBox = {
			x: a.x,
			y: a.y,
			width: a.width,
			height: a.height
		};
		const result = computePlacement(anchorBox, size, viewport, placement);
		insideAt = result.inside ? surroundings : "";
		const previous = lastAnchorBox;
		lastAnchorBox = anchorBox;
		const near = (point) => Math.abs(box.x - point.x) <= 1 && Math.abs(box.y - point.y) <= 1;
		if (anchoring) {
			const caughtUp = near(result);
			const behind = !caughtUp && !!previous && near(computePlacement(previous, size, viewport, placement));
			if (!caughtUp && !behind) {
				unanchor();
				if (!settles) el.style.transition = transition;
				return update();
			}
			if (behind) last = "";
			anchoredAt = {
				left: `${parseFloat(style.left) + parseFloat(style.marginLeft)}px`,
				top: `${parseFloat(style.top) + parseFloat(style.marginTop)}px`
			};
		} else {
			const origin = {
				x: box.x - (parseFloat(style.left) || 0) * scale.x,
				y: box.y - (parseFloat(style.top) || 0) * scale.y
			};
			const ratio = el.ownerDocument.defaultView?.devicePixelRatio || 1;
			const snap = (value) => Math.round(value * ratio) / ratio;
			popup.style("left", `${snap((result.x - origin.x) / scale.x)}px`);
			popup.style("top", `${snap((result.y - origin.y) / scale.y)}px`);
		}
		const across = isVertical(result.side) ? scale.x : scale.y;
		if (first) {
			placed = true;
			if (!settles) {
				style.left;
				el.style.transition = transition;
			}
		}
		popup.attribute("data-side", result.side);
		popup.attribute("data-align", result.align);
		popup.style("--available-height", `${result.available.height / scale.y}px`);
		popup.style("--available-width", `${result.available.width / scale.x}px`);
		popup.style("--anchor-width", `${a.width / scale.x}px`);
		popup.style("--anchor-height", `${a.height / scale.y}px`);
		const [originX, originY] = transformOrigin(result.side, result.align, rtl, a, size, result);
		popup.style("--transform-origin", `${Math.round(originX / scale.x)}px ${Math.round(originY / scale.y)}px`);
		const paddingBox = {
			x: result.x + inner.left * scale.x,
			y: result.y + inner.top * scale.y,
			width: inner.width * scale.x,
			height: inner.height * scale.y
		};
		const edge = arrowOffset(a, paddingBox, result.side, arrowPadding * across);
		popup.style("--arrow-offset", `${Math.round(edge / across)}px`);
		if (arrow && arrowSize) {
			const placed2 = computeArrow(a, {
				...paddingBox,
				...size
			}, {
				width: arrowSize.width * scale.x,
				height: arrowSize.height * scale.y
			}, result.side, arrowPadding * across);
			const offset = Math.round(placed2.offset / across);
			if (arrowWriter?.el !== arrow) arrowWriter = {
				el: arrow,
				write: createWriter(arrow)
			};
			const { write } = arrowWriter;
			write.style("position", "absolute");
			write.style("left", isVertical(result.side) ? `${offset}px` : "");
			write.style("top", isVertical(result.side) ? "" : `${offset}px`);
			write.attribute("data-side", result.side);
			write.attribute("data-align", result.align);
			write.attribute("data-arrow-clamped", placed2.clamped ? "" : null);
		}
		return true;
	}
	let frame = 0;
	let still = 0;
	function loop() {
		frame = 0;
		still = update() ? 0 : still + 1;
		if (still < stillFrames || unwatched) frame = requestAnimationFrame(loop);
	}
	function wake() {
		still = 0;
		frame ||= requestAnimationFrame(loop);
	}
	const unwatch = watchMoves(wake, el);
	const slow = setInterval(() => frame || update() && wake(), slowCheck);
	update();
	wake();
	const stop = () => {
		cancelAnimationFrame(frame);
		clearInterval(slow);
		unwatch();
		unwatchRoots();
		watchedRoots = [];
		stopped = true;
	};
	const initial = read();
	let asked = optionsKey(initial);
	let askedArrow = arrowOf(initial);
	function follow() {
		const options = read();
		const next = optionsKey(options);
		const arrow = arrowOf(options);
		if (next === asked && arrow === askedArrow) return;
		asked = next;
		askedArrow = arrow;
		wake();
	}
	return Object.assign(stop, {
		follow,
		place() {
			placed = false;
			last = "";
			popup.reset();
			arrowWriter?.write.reset();
			update();
		}
	});
}
var leftoverStyles = [
	"position-anchor",
	"position-try-fallbacks",
	"position-visibility"
];
var arrowOf = (options) => typeof options.arrow === "function" ? options.arrow() : options.arrow;
var optionsKey = (options) => [
	options.side,
	options.align,
	options.sideOffset,
	options.alignOffset,
	options.collisionPadding,
	options.arrowPadding
].join();
function exactSize(style, offsets) {
	const px = (name) => parseFloat(style.getPropertyValue(name)) || 0;
	const edges = (start, end) => style.boxSizing === "border-box" ? 0 : px(`padding-${start}`) + px(`padding-${end}`) + px(`border-${start}-width`) + px(`border-${end}-width`);
	const width = parseFloat(style.width) + edges("left", "right");
	const height = parseFloat(style.height) + edges("top", "bottom");
	const exact = {
		width: Math.abs(width - offsets.width) < 1,
		height: Math.abs(height - offsets.height) < 1
	};
	return {
		width: exact.width ? width : offsets.width,
		height: exact.height ? height : offsets.height,
		exact
	};
}
var angle = (value) => {
	const number = parseFloat(value) || 0;
	if (value.endsWith("turn")) return number * 2 * Math.PI;
	if (value.endsWith("grad")) return number * Math.PI / 200;
	if (value.endsWith("rad")) return number;
	return number * Math.PI / 180;
};
var remainingScale = (shown, whole, exact = false) => whole > .01 && Math.abs(shown - whole) >= (exact ? .05 : 1) ? shown / whole : 1;
function untransformed(rect, size, style) {
	const hasTranslate = !!style.translate && style.translate !== "none";
	const hasRotate = !!style.rotate && style.rotate !== "none";
	const hasScale = !!style.scale && style.scale !== "none";
	const hasTransform = !!style.transform && style.transform !== "none";
	if (!hasTranslate && !hasRotate && !hasScale && !hasTransform) return {
		x: rect.x,
		y: rect.y,
		scale: {
			x: remainingScale(rect.width, size.width, size.exact?.width),
			y: remainingScale(rect.height, size.height, size.exact?.height)
		}
	};
	const [originX = 0, originY = 0] = style.transformOrigin.split(" ").map((part) => parseFloat(part) || 0);
	const length = (part, whole) => !part ? 0 : part.endsWith("%") ? parseFloat(part) / 100 * whole : parseFloat(part) || 0;
	const moves = hasTranslate ? style.translate.split(" ") : [];
	const moveX = length(moves[0], size.width);
	const moveY = length(moves[1], size.height);
	const turn = hasRotate ? style.rotate.split(" ") : [];
	const [kx, ky, kz] = {
		x: [
			1,
			0,
			0
		],
		y: [
			0,
			1,
			0
		],
		z: [
			0,
			0,
			1
		]
	}[turn[0]] ?? (turn.length === 4 ? turn.slice(0, 3).map(parseFloat) : [
		0,
		0,
		1
	]);
	const axis = Math.hypot(kx, ky, kz) || 1;
	const [ux, uy, uz] = [
		kx / axis,
		ky / axis,
		kz / axis
	];
	const radians = turn.length ? angle(turn[turn.length - 1]) : 0;
	const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
	const r = [
		cos + (1 - cos) * ux * ux,
		(1 - cos) * ux * uy - sin * uz,
		(1 - cos) * ux * uy + sin * uz,
		cos + (1 - cos) * uy * uy
	];
	const [scaleX = 1, scaleY = scaleX] = hasScale ? style.scale.split(" ").map(parseFloat) : [];
	const matrix = hasTransform ? /^matrix(3d)?\((.*)\)$/.exec(style.transform) : null;
	const m = matrix?.[2].split(",").map(parseFloat) ?? [];
	const [a, b, c, d, e, f, p, q, w] = !matrix ? [
		1,
		0,
		0,
		1,
		0,
		0,
		0,
		0,
		1
	] : matrix[1] ? [
		m[0],
		m[1],
		m[4],
		m[5],
		m[12],
		m[13],
		m[3],
		m[7],
		m[15]
	] : [
		...m,
		0,
		0,
		1
	];
	const corner = (x, y) => {
		const [dx, dy] = [x - originX, y - originY];
		const depth = p * dx + q * dy + w || 1;
		const tx = scaleX * (a * dx + c * dy + e) / depth;
		const ty = scaleY * (b * dx + d * dy + f) / depth;
		return [originX + moveX + r[0] * tx + r[1] * ty, originY + moveY + r[2] * tx + r[3] * ty];
	};
	const corners = [
		corner(0, 0),
		corner(size.width, 0),
		corner(0, size.height),
		corner(size.width, size.height)
	];
	const xs = corners.map(([x]) => x);
	const ys = corners.map(([, y]) => y);
	const left = Math.min(...xs);
	const top = Math.min(...ys);
	const scale = {
		x: remainingScale(rect.width, Math.max(...xs) - left, size.exact?.width),
		y: remainingScale(rect.height, Math.max(...ys) - top, size.exact?.height)
	};
	return {
		x: rect.x - scale.x * left,
		y: rect.y - scale.y * top,
		scale
	};
}
function computeArrow(anchor, popup, arrow, side, padding) {
	const vertical = side === "top" || side === "bottom";
	const length = vertical ? arrow.width : arrow.height;
	const ideal = (vertical ? anchor.x + anchor.width / 2 - popup.x : anchor.y + anchor.height / 2 - popup.y) - length / 2;
	const max = (vertical ? popup.width : popup.height) - length - padding;
	const offset = Math.max(padding, Math.min(ideal, max));
	return {
		offset: Math.round(offset),
		clamped: Math.abs(offset - ideal) > .5
	};
}
function arrowOffset(anchor, box, side, padding) {
	const vertical = side === "top" || side === "bottom";
	const center = vertical ? anchor.x + anchor.width / 2 - box.x : anchor.y + anchor.height / 2 - box.y;
	const length = vertical ? box.width : box.height;
	return Math.round(Math.min(Math.max(center, padding), Math.max(padding, length - padding)));
}
function transformOrigin(side, align, rtl, a, size, point) {
	if (side === "top" || side === "bottom") {
		const start = rtl ? a.right - point.x : a.left - point.x;
		const end = rtl ? a.left - point.x : a.right - point.x;
		return [align === "center" ? a.left + a.width / 2 - point.x : align === "start" ? start : end, side === "bottom" ? 0 : size.height];
	}
	const y = align === "center" ? a.top + a.height / 2 - point.y : align === "start" ? a.top - point.y : a.bottom - point.y;
	return [side === "right" ? 0 : size.width, y];
}
// node_modules/@ui-sdk/core/dist/foundation/focus/roving-focus.js
var stops = /* @__PURE__ */ new WeakMap();
function rovingStopOf(el) {
	return stops.get(el)?.();
}
function createClaim() {
	let claimed;
	return (key, eligible) => {
		if (claimed === void 0 && eligible) claimed = key;
		return claimed === key;
	};
}
function createRovingFocus(context, options) {
	const { store } = context;
	const key = options.key;
	const remember = options.remember ?? true;
	const order = createOrder();
	const claim = createClaim();
	let remembered = null;
	let moving = false;
	const setStop = (itemKey) => {
		moving = true;
		store.set({ [key]: itemKey });
		moving = false;
	};
	let pending = null;
	let holder = null;
	const orientation = () => options.orientation?.() ?? "vertical";
	const isDisabled = (item) => options.disabled?.(item) ?? false;
	const isFocusable = (item) => options.focusable?.(item) ?? true;
	const isPreferred = (item) => options.preferred?.(item) ?? false;
	function stopFor(preferred = isPreferred) {
		const list = order.list();
		if (!list.length) return;
		if (pending && !list.some(({ part }) => part.key === pending.key && isFocusable(part))) return;
		return rovingStop(list.map(({ part }) => ({
			key: part.key,
			disabled: isDisabled(part),
			focusable: isFocusable(part),
			preferred: preferred(part)
		})), remember ? remembered : list.find(({ el }) => el === holder)?.part.key ?? null);
	}
	function check() {
		const stop2 = stopFor();
		if (stop2 !== void 0) setStop(stop2);
	}
	let queued = false;
	let joined = false;
	function queue(joinedOrLeft) {
		joined ||= joinedOrLeft;
		if (queued) return;
		queued = true;
		afterBind(() => {
			queued = false;
			check();
			focusPending();
			if (joined) options.onItemsChange?.();
			joined = false;
		});
	}
	function moveTo(itemKey, from) {
		const move = pending = {
			key: itemKey,
			from
		};
		const before = remembered;
		if (remember) remembered = itemKey;
		setStop(itemKey);
		setTimeout(() => {
			focusPending();
			if (pending !== move) return;
			pending = null;
			if (remembered === itemKey) remembered = before;
			queue(false);
		});
	}
	const focusOn = (el) => {
		el.focus();
		return el.ownerDocument.activeElement === el;
	};
	function focusPending() {
		if (!pending) return;
		const item = order.list().find(({ part }) => part.key === pending.key);
		if (!item || !isFocusable(item.part)) return;
		const active = item.el.ownerDocument.activeElement;
		if (!(active === pending.from || active === null || active === item.el.ownerDocument.body) || focusOn(item.el)) pending = null;
	}
	let stop = store.get()[key];
	context.onDestroy(store.subscribe(() => {
		const was = stop;
		stop = store.get()[key];
		if (stop === null && was !== null && !moving) remembered = null;
		if (stop === was && order.size()) queue(false);
	}));
	function focusables() {
		return order.list().filter(({ part }) => isFocusable(part)).map(({ part, el }) => ({
			key: part.key,
			props: part.props,
			el
		}));
	}
	const roving = {
		/** Joins a bound part to the group. Call it from the item slot's `bind` and return its cleanup. */
		bind(el, part) {
			const leave = order.add({
				key: part.key,
				el,
				part
			});
			if (pending?.left && pending.from === el) {
				const was = pending.key;
				pending.key = part.key;
				if (remembered === was) remembered = part.key;
				if (store.get()[key] === was) setStop(part.key);
				if (el.ownerDocument.activeElement === el) holder = el;
			}
			const focused = () => {
				holder = el;
				if (remember) roving.remember(part.key);
			};
			const blurred = () => {
				if (holder === el) {
					holder = null;
					if (!remember) queue(false);
				}
			};
			el.addEventListener("focus", focused);
			el.addEventListener("blur", blurred);
			stops.set(el, () => {
				const stop2 = stopFor() ?? store.get()[key];
				return order.list().find((item) => item.part.key === stop2)?.el;
			});
			let unwatch;
			if (options.disabled || options.preferred) {
				let wasDisabled = isDisabled(part);
				let wasPreferred = isPreferred(part);
				unwatch = onProps(part, () => {
					const nextDisabled = isDisabled(part);
					const nextPreferred = isPreferred(part);
					if (nextDisabled === wasDisabled && nextPreferred === wasPreferred) return;
					wasDisabled = nextDisabled;
					wasPreferred = nextPreferred;
					queue(false);
				});
			}
			queue(true);
			return () => {
				unwatch?.();
				el.removeEventListener("focus", focused);
				el.removeEventListener("blur", blurred);
				stops.delete(el);
				const doc = el.ownerDocument;
				const had = !!doc && (doc.activeElement === el || holder === el && doc.activeElement === doc.body);
				if (holder === el) holder = null;
				leave();
				if (had && !pending && store.get()[key] === part.key) {
					const wait = pending = {
						key: part.key,
						from: el,
						left: true
					};
					setTimeout(() => {
						if (pending !== wait) return;
						pending = null;
						queue(false);
					});
				}
				queue(true);
			};
		},
		/** The item's `tabindex`: `"0"` for the item with the stop, `"-1"` for the rest. Pure, so `attrs` can call it. */
		tabIndex(state, part) {
			const stop2 = state[key] ?? null;
			if (stop2 !== null) return stop2 === part.key ? "0" : "-1";
			const eligible = options.claims ? options.claims(state, part) : !isDisabled(part) && isFocusable(part);
			return claim(part.key, eligible) ? "0" : "-1";
		},
		/**
		* Moves focus for a key pressed on an item's element. Returns the key it
		* moved to, the key it moved from and whether Shift was held, so the
		* caller can extend a selection, or `undefined` when the key isn't the
		* group's. At either end without `loop`, `key` is `from`.
		*/
		keydown(event, el) {
			if (event.defaultPrevented || event.altKey) return;
			if (!options.move) {
				if (event.ctrlKey || event.metaKey) return;
				const eventKey = event.key;
				const dir = orientation();
				let step;
				if (eventKey === "Home") step = "first";
				else if (eventKey === "End") step = "last";
				else if (eventKey === "ArrowDown") {
					if (dir !== "horizontal") step = 1;
				} else if (eventKey === "ArrowUp") {
					if (dir !== "horizontal") step = -1;
				} else if (eventKey === "ArrowLeft" || eventKey === "ArrowRight") {
					if (dir !== "vertical") step = stepFor(eventKey, dir, isRTL(el));
				}
				if (step === void 0) return;
				const list2 = options.focusable ? focusables() : order.list();
				let fromIndex = -1;
				for (let index = 0; index < list2.length; index++) if (list2[index].el === el) {
					fromIndex = index;
					break;
				}
				if (fromIndex === -1) return;
				const from2 = list2[fromIndex];
				const next2 = list2[moveIndex(fromIndex, step, list2.length, options.loop?.() ?? false)];
				if (!next2) return;
				event.preventDefault();
				if (next2 !== from2 && !focusOn(next2.el)) moveTo(next2.key, el);
				return {
					key: next2.key,
					from: from2.key,
					shift: event.shiftKey
				};
			}
			const list = focusables();
			const from = list.find((item) => item.el === el);
			if (!from) return;
			const to = options.move(event, {
				from,
				items: list,
				rtl: isRTL(el)
			});
			if (to === void 0) return;
			event.preventDefault();
			const next = list.find((item) => item.key === to);
			if (!next || next !== from && !focusOn(next.el)) moveTo(to, el);
			return {
				key: to,
				from: from.key,
				shift: event.shiftKey
			};
		},
		/** The items that can take focus now, in document order, with their elements. */
		items: focusables,
		/**
		* Focuses an item, or the one with the stop, or the first. An item that
		* isn't rendered or focusable yet takes the stop now and focus once it can.
		*/
		focus(itemKey) {
			if (itemKey !== void 0) {
				const item = order.list().find(({ part }) => part.key === itemKey);
				if (item && isFocusable(item.part) && focusOn(item.el)) return;
				moveTo(itemKey, typeof document === "undefined" ? null : document.activeElement);
				return;
			}
			const list = order.list();
			(list.find((item) => item.key === stop) ?? list[0])?.el.focus();
		},
		/**
		* Moves the stop to an item as if focus had landed on it, for an item
		* whose focus went elsewhere, like a menubar trigger whose menu took it.
		* A group that doesn't `remember` ignores it, since its stop follows the
		* preferred item.
		*/
		remember(itemKey) {
			if (!remember) return;
			remembered = itemKey;
			setStop(itemKey);
		},
		/** Moves the stop to where the group's rules put it now. It also runs on its own after items join or leave and after state changes. */
		check,
		/**
		* Where the group's rules would put the stop if `preferred` said which
		* items are preferred, like the tab a value from options selects, without
		* moving it. Undefined while the bound items can't decide it, like when
		* none is preferred yet: the item may be about to bind, as when its value
		* changed, and the group decides once it has.
		*/
		stopFor: (preferred) => order.list().some(({ part }) => preferred(part)) ? stopFor(preferred) : void 0
	};
	return roving;
}
// node_modules/@ui-sdk/core/dist/foundation/popups/bridge.js
function bridgeBetween(trigger, popup, padding = 4) {
	const hull = convexHull([trigger, popup].flatMap((box) => [
		{
			x: box.left - padding,
			y: box.top - padding
		},
		{
			x: box.right + padding,
			y: box.top - padding
		},
		{
			x: box.right + padding,
			y: box.bottom + padding
		},
		{
			x: box.left - padding,
			y: box.bottom + padding
		}
	]));
	return (x, y) => {
		for (let index = 0; index < hull.length; index++) {
			const from = hull[index];
			const to = hull[(index + 1) % hull.length];
			if ((to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x) < 0) return false;
		}
		return true;
	};
}
function cross(a, b, c) {
	return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
function convexHull(points) {
	const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
	const half = (list) => {
		const chain = [];
		for (const point of list) {
			while (chain.length >= 2 && cross(chain[chain.length - 2], chain[chain.length - 1], point) <= 0) chain.pop();
			chain.push(point);
		}
		chain.pop();
		return chain;
	};
	return [...half(sorted), ...half(sorted.reverse())];
}
// node_modules/@ui-sdk/core/dist/foundation/popups/hover.js
function createHoverIntent(options) {
	let openTimer;
	let closeTimer;
	let stopBridge;
	function stopWatching() {
		stopBridge?.();
		stopBridge = void 0;
	}
	function clear() {
		clearTimeout(openTimer);
		clearTimeout(closeTimer);
		stopWatching();
	}
	function scheduleClose(event) {
		stopWatching();
		clearTimeout(closeTimer);
		closeTimer = setTimeout(() => options.close(event), options.closeDelay());
	}
	return {
		clear,
		enter(event, open, delay = 0) {
			if (event.pointerType === "touch") return;
			clearTimeout(closeTimer);
			stopWatching();
			if (!open) return;
			clearTimeout(openTimer);
			if (delay > 0) openTimer = setTimeout(open, delay);
			else open();
		},
		leave(event) {
			if (event.pointerType === "touch") return;
			clearTimeout(openTimer);
			if (!options.closesOnLeave()) return;
			const trigger = options.trigger();
			const popup = options.popup();
			if (!trigger || !popup) return scheduleClose(event);
			const inside = bridgeBetween(trigger.getBoundingClientRect(), popup.getBoundingClientRect());
			if (!inside(event.clientX, event.clientY)) return scheduleClose(event);
			stopWatching();
			stopBridge = on(popup.ownerDocument, "pointermove", (move) => {
				if (!inside(move.clientX, move.clientY)) scheduleClose(move);
			});
		}
	};
}
// node_modules/@ui-sdk/core/dist/foundation/popups/popup-features.js
function contentAnchor(el, setting, fallback) {
	if (typeof setting !== "string") return setting ?? fallback();
	const root = el.getRootNode();
	return (root === el.ownerDocument ? null : root.querySelector(setting)) ?? el.ownerDocument.querySelector(setting);
}
function placementOptions(props, defaults, arrow) {
	return {
		side: props.side ?? defaults.side ?? "bottom",
		align: props.align ?? defaults.align,
		sideOffset: props.sideOffset ?? defaults.sideOffset ?? 4,
		alignOffset: props.alignOffset ?? defaults.alignOffset ?? 0,
		collisionPadding: props.collisionPadding,
		arrow,
		arrowPadding: props.arrowPadding
	};
}
var placement = {
	position,
	prepare: () => whenKept(preparePosition),
	anchor: contentAnchor,
	options: placementOptions
};
function pressOpening(core) {
	const { store, preset } = core;
	function press(key, props, event) {
		if (props.disabled) return;
		const by = openerOf(event);
		if (!store.get().open) return core.control.show({
			event,
			by,
			reason: "trigger-press",
			trigger: key,
			payload: props.payload
		});
		const active = store.get().trigger;
		if (active !== null && active !== key) return core.control.takeOver({
			trigger: key,
			payload: props.payload,
			reason: "trigger-press",
			event
		});
		if (core.popup.opener() === "hover") return core.control.show({
			event,
			by
		});
		core.control.hide({
			reason: "trigger-press",
			event
		});
	}
	return {
		press,
		keydown(event, el, key, props) {
			if (el.tagName === "BUTTON" || event.key !== "Enter" && event.key !== " ") return false;
			event.preventDefault();
			press(key, props, event);
			return true;
		},
		contains: (target, event) => !!event && elements(core, core.triggerSlot).some(({ el, props }) => el.contains(target) && !props.disabled),
		initialFocus(content, setting = "auto", preferred) {
			if (setting === "none") return;
			if (setting === "content") return content;
			if (setting === "auto") {
				const first = composedTabbables(content)[0];
				const stop = first && rovingStopOf(first);
				return preferred?.() ?? (stop && composedContains(content, stop) ? stop : first) ?? content;
			}
			if (typeof setting === "function") return setting() ?? content;
			if (typeof setting === "string") return content.querySelector(setting) ?? content;
			return isBrowser && setting instanceof HTMLElement ? setting : content;
		},
		contentAttrs: (state, id, role) => ({
			"aria-labelledby": role ? state.titled ? `${id}-title` : state.named ? void 0 : `${id}-trigger` : void 0,
			"aria-describedby": state.described ? `${id}-description` : void 0,
			"aria-modal": (role === "dialog" || role === "alertdialog") && state.modal === true ? "true" : void 0,
			"data-presentation": preset.presentation && state.presentation
		}),
		triggerAttrs(state, id, key, props, role) {
			const haspopup = role === "menu" || role === "listbox" ? role : role && "dialog";
			return {
				...popupTriggerAttrs(state, id, haspopup ?? "", key, core.firstTrigger()),
				"aria-haspopup": haspopup,
				type: "button",
				...disabledTriggerAttrs(props)
			};
		}
	};
}
var hoverOpened = /* @__PURE__ */ new Set();
function closeOtherHovered(core, trigger, event) {
	for (const other of hoverOpened) {
		const popup = other.popup.element();
		if (!other.store.get().open || other.popup.opener() !== "hover") hoverOpened.delete(other);
		else if (other !== core && !popup?.contains(trigger ?? null) && !popup?.contains(document.activeElement)) other.control.hide({
			reason: "trigger-hover",
			event,
			focus: false
		});
	}
}
function hoverOpening(core, group) {
	const { store, options, preset } = core;
	core.onDestroy(() => hoverOpened.delete(core));
	const intent = createHoverIntent({
		trigger: core.triggerElement,
		popup: () => core.popup.element(),
		closesOnLeave: () => store.get().open && core.popup.opener() === "hover",
		closeDelay: () => options().closeDelay ?? preset.closeDelay ?? 0,
		close(event) {
			if (core.popup.element()?.contains(document.activeElement)) return;
			core.control.hide({
				reason: "trigger-hover",
				event,
				focus: false
			});
		}
	});
	core.onDestroy(intent.clear);
	const opens = () => (!preset.press || !!options().openOnHover) && !options().disabled;
	const leave = (event) => opens() && intent.leave(event);
	return {
		clear: intent.clear,
		enter(event, key, payload) {
			if (!opens()) return;
			if (key === void 0) return intent.enter(event);
			const open = () => {
				if (!opens() || core.triggerDisabled(key)) return;
				if (!group) {
					closeOtherHovered(core, core.element(core.triggerSlot, key), event);
					hoverOpened.add(core);
				}
				core.control.show({
					by: "hover",
					event,
					reason: "trigger-hover",
					trigger: key,
					payload
				});
			};
			if (store.get().open) {
				intent.enter(event);
				if (store.get().trigger !== key) open();
				return;
			}
			const delay = options().delay ?? preset.delay ?? 300;
			intent.enter(event, open, group ? group.delay(delay) : delay);
		},
		leave,
		leaveContent(event) {
			const target = event.relatedTarget;
			if (!target || !core.triggerElement()?.contains(target)) leave(event);
		}
	};
}
var nameOf = (el) => el && accessibleName(el) || void 0;
function triggerName(core) {
	return { contentAttrs: (state, id) => ({
		"aria-labelledby": state.titled !== false ? `${id}-title` : void 0,
		"aria-label": state.titled === false ? nameOf(core.triggerElement()) : void 0,
		"aria-modal": state.modal === true ? "true" : void 0
	}) };
}
var resetSelectors = /* @__PURE__ */ new Map();
function selectorsFor(name, contentSlot) {
	const key = `${name}-${contentSlot}`;
	let known = resetSelectors.get(key);
	if (!known) {
		known = [`[data-slot="${key}"]`, `[data-slot="${name}-backdrop"]`];
		resetSelectors.set(key, known);
	}
	return known;
}
var styleReset = {
	prepare(name, contentSlot) {
		const known = selectorsFor(name, contentSlot);
		whenKept(() => prepareReset(known));
	},
	prepareClient(name, contentSlot) {
		prepareReset(selectorsFor(name, contentSlot));
	},
	bind(el) {
		resetPopoverStyles(el.ownerDocument, [`[data-slot="${el.getAttribute("data-slot")}"]`]);
	}
};
// node_modules/@ui-sdk/core/dist/foundation/popups/popup-payload.js
function createPopupPayload(store, change) {
	return {
		opening(trigger, payload, details) {
			const previous = {
				trigger: store.get().trigger,
				payload: store.get().payload
			};
			if (trigger !== void 0) store.set({ trigger });
			change(payload, details);
			return () => store.set(previous);
		},
		handOver(trigger, payload, details) {
			store.set({ trigger });
			change(payload, details);
		},
		reopening(openOptions, details) {
			return "payload" in openOptions && change(openOptions.payload, details);
		}
	};
}
// node_modules/@ui-sdk/core/dist/foundation/popups/presentation.js
var loading;
var load = () => loading ??= __vitePreload(() => import("./sheet-presentation.CWiSJWKH.js"), __vite__mapDeps([0,1,2,3,4]));
var matches = (query) => isBrowser && typeof matchMedia === "function" && matchMedia(query).matches;
function matchesSheet() {
	return matches("(max-width: 640px) and (pointer: coarse)");
}
function createPresentation(store, layer, setting, fallback, dismissal) {
	const resolve = () => {
		const value2 = setting();
		return value2 === "sheet" || value2 === "auto" && matchesSheet() ? "sheet" : fallback;
	};
	const open = () => store.set({ presentation: resolve() });
	const value = setting();
	if (value === "sheet") open();
	if (isBrowser && !loading && (value === "sheet" || value === "auto" && matches("(pointer: coarse)"))) (window.requestIdleCallback ?? setTimeout)(() => load().then((sheet) => sheet.prepareVariables()));
	return {
		open,
		/** How it would present if it opened now. */
		resolve,
		bind(el, config) {
			const popup = layer();
			if (setting() === "auto" && popup.opener() === "initial" && store.get().open) queueMicrotask(open);
			if (store.get().presentation !== "sheet") return popup.bind(el, config);
			let cleanup;
			let cancelled = false;
			const hide = () => el.hidden || (el.hidden = true);
			const hidden = new MutationObserver(hide);
			const show = (present) => {
				hidden.disconnect();
				if (!cancelled) cleanup = present();
			};
			load().then(({ presentSheet }) => show(() => presentSheet(el, popup, {
				...dismissal?.sheet,
				...config
			})), () => show(() => popup.bind(el, config)));
			hide();
			hidden.observe(el, { attributeFilter: ["hidden"] });
			const unregister = registerPopupElement(el);
			return () => {
				cancelled = true;
				hidden.disconnect();
				unregister();
				cleanup?.();
			};
		}
	};
}
var sheetModal = (presentation, setting, fallback) => setting ?? (presentation === "sheet" ? true : fallback);
// node_modules/@ui-sdk/core/dist/foundation/popups/popup-presets.js
function sheetPresentation(core, dismissal) {
	const dialog = core.preset.behavior === "dialog";
	if (dialog) core.store.set({ presentation: "dialog" });
	return createPresentation(core.store, () => core.popup, () => core.rules?.presentation ? core.rules.presentation() : core.options().presentation, dialog ? "dialog" : "popover", dismissal);
}
var popoverPreset = {
	payload: createPopupPayload,
	behavior: "popover",
	role: "dialog",
	dismissal: createDismissal,
	modal: false,
	placement,
	presentation: sheetPresentation,
	press: pressOpening,
	hover: hoverOpening,
	resetStyles: styleReset
};
var dialogPreset = {
	payload: createPopupPayload,
	behavior: "dialog",
	role: "dialog",
	dismissal: createDismissal,
	modal: true,
	presentation: sheetPresentation,
	press: pressOpening,
	triggerName,
	resetStyles: styleReset
};
var alertDialogPreset = {
	payload: createPopupPayload,
	behavior: "dialog",
	role: "alertdialog",
	dismissal: createDismissal,
	press: pressOpening,
	triggerName,
	resetStyles: styleReset
};
var menuPreset = {
	payload: createPopupPayload,
	behavior: "menu",
	role: "menu",
	dismissal: createDismissal,
	placement,
	presentation: sheetPresentation
};
var selectPreset = {
	behavior: "select",
	modal: "pointer",
	dismissal: createDismissal,
	placement,
	presentation: sheetPresentation
};
// node_modules/@ui-sdk/core/dist/foundation/text/name-check.js
var namers = /* @__PURE__ */ new WeakMap();
function checkName(el, part, from) {
	if (typeof document === "undefined") return;
	setTimeout(() => {
		if (el.isConnected && !el.closest("[aria-hidden=\"true\"]") && !hasAccessibleName(el) && !namers.get(el)?.()) warn(`${part} has no accessible name. Add text or an aria-label.`, from);
	});
}
// node_modules/@ui-sdk/core/dist/foundation/shortcuts/shortcut-order.js
function shortcutOrder(layer, find, persistent = () => false, inPopup = () => false) {
	if (!layer) return 0;
	const el = typeof layer === "function" ? layer() : layer;
	if (!el || !el.isConnected) return null;
	if (persistent(el)) return 1e400;
	const open = find(el);
	if (open) return open.order ?? 0;
	return inPopup(el) ? null : 0;
}
function isShortcutAllowed(order, blocking) {
	if (order === null) return false;
	return blocking === void 0 || order >= blocking;
}
function isTypingIn(target) {
	if (!target || !target.tagName) return false;
	const el = target;
	if (el.isContentEditable) return true;
	if (el.tagName === "TEXTAREA" || el.tagName === "SELECT") return true;
	if (el.tagName !== "INPUT") return false;
	const type = el.type;
	return !/^(button|checkbox|radio|submit|reset|range|color|file|image)$/.test(type);
}
// node_modules/@ui-sdk/core/dist/foundation/shortcuts/create-shortcuts.js
var keysOf = (entry) => (typeof entry.keys === "function" ? entry.keys() : entry.keys) || void 0;
function escapesLayerAbove(order) {
	const top = activeLayers().filter((layer) => (layer.el?.ownerDocument ?? document) === document).at(-1);
	return !!top?.onEscape && top.takesEscape?.() !== false && (top.order ?? 0) > order;
}
function normalize(keys) {
	return ariaKeyshortcuts(keys, true).split(" ").map((one) => one.split("+").sort().join("+"));
}
function createShortcuts() {
	const entries = [];
	const scopes = /* @__PURE__ */ new Set();
	let next = 0;
	let off;
	function topBlocking() {
		return activeLayers().filter((layer) => layer.blocking).at(-1)?.order;
	}
	function runnable(entry, blocking) {
		const { scope, when, layer } = entry.options;
		if (scope !== void 0 && !scopes.has(scope)) return null;
		if (when && !when()) return null;
		const order = shortcutOrder(layer, findLayer, inPersistentLayer, inPopupElement);
		return isShortcutAllowed(order, blocking) ? order : null;
	}
	function onKeydown(event) {
		if (event.defaultPrevented || isComposing(event)) return;
		let context;
		let best;
		const apple = isApple();
		for (const entry of entries) {
			const keys = keysOf(entry);
			const matched = keys && matchedShortcut(event, keys, apple);
			if (!matched) continue;
			context ??= {
				typing: isTypingIn(event.composedPath()[0]),
				blocking: topBlocking()
			};
			const allow = entry.options.allowInInput ?? "modifier";
			if (context.typing && !(allow === "modifier" ? hasCommandModifier(matched) : allow)) continue;
			const order = runnable(entry, context.blocking);
			if (order === null) continue;
			if (!best || order > best.order || order === best.order && entry.id > best.entry.id) best = {
				entry,
				order
			};
		}
		if (!best || event.repeat && !best.entry.options.repeat || event.key === "Escape" && escapesLayerAbove(best.order)) return;
		event.preventDefault();
		best.entry.handler(event);
	}
	function listen() {
		if (off || !isBrowser) return;
		off = on(document, "keydown", onKeydown);
	}
	return {
		/**
		* Registers a shortcut, like `register("mod+k", openSearch)`. Keys are
		* `+`-separated: `mod` is Command on Apple platforms and Control elsewhere.
		* Returns a function that unregisters it.
		*/
		register(keys, handler, options = {}) {
			if (typeof keys === "string" && !options.when ? normalize(keys).find((key) => entries.some((entry2) => typeof entry2.keys === "string" && normalize(entry2.keys).includes(key) && entry2.options.scope === options.scope && entry2.options.layer === options.layer && !entry2.options.when)) : void 0) warn(`The shortcut "${keys}" is registered twice in the same scope. The newest one wins.`);
			const entry = {
				keys,
				handler,
				options,
				id: next++
			};
			entries.push(entry);
			listen();
			return () => {
				const index = entries.indexOf(entry);
				if (index !== -1) entries.splice(index, 1);
				if (!entries.length) {
					off?.();
					off = void 0;
				}
			};
		},
		/** The shortcuts that would run now, oldest first, formatted for this platform. For a help screen. */
		list() {
			const blocking = isBrowser ? topBlocking() : void 0;
			const apple = isApple();
			return entries.filter((entry) => !!keysOf(entry) && runnable(entry, blocking) !== null).map((entry) => ({
				keys: keysOf(entry),
				hint: formatShortcut(keysOf(entry), apple),
				ariaKeyshortcuts: ariaKeyshortcuts(keysOf(entry), apple),
				description: entry.options.description,
				scope: entry.options.scope
			}));
		},
		/** Turns a named scope on or off. Shortcuts registered with that `scope` run only while it's on. */
		setScope(name, active) {
			if (active) scopes.add(name);
			else scopes.delete(name);
		},
		/** Whether a named scope is on. */
		isScopeActive: (name) => scopes.has(name),
		/** Unregisters every shortcut and stops listening. */
		destroy() {
			entries.length = 0;
			scopes.clear();
			off?.();
			off = void 0;
		}
	};
}
// node_modules/@ui-sdk/core/dist/foundation/shortcuts/shortcuts.js
var shortcuts = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.shortcuts@1")] ??= createShortcuts();
exposeShortcuts(() => shortcuts.list());
// node_modules/@ui-sdk/core/dist/foundation/shortcuts/shortcut-slot.js
function shortcutText(shortcut, apple) {
	return shortcut ? formatShortcut(shortcut, apple) : "";
}
function adoptPlatform(store) {
	queueMicrotask(() => store.get().apple !== isApple() && store.set({ apple: isApple() }));
}
function bindPartShortcut(keys, handler, options, onProps, store) {
	let current;
	let off;
	const update = () => {
		const next = keys() || void 0;
		if (next === current) return;
		off?.();
		current = next;
		if (next) {
			if (store) adoptPlatform(store);
			off = shortcuts.register(next, handler, options);
		} else off = void 0;
	};
	update();
	const unwatch = onProps(update);
	return () => {
		unwatch();
		off?.();
	};
}
function shortcutOf(context, slot, el, { beside = false } = {}) {
	return elements("parts" in context ? context : { parts: () => partsOf(context) }, slot).find((entry) => entry.el.contains(el) || beside && !!el.parentElement?.contains(entry.el))?.props?.shortcut;
}
function shortcutSlot(slot, inherited) {
	return slot({
		props: { shortcut: "string" },
		state: (state, part) => ({ text: shortcutText(part.props.shortcut ?? inherited(state), state.apple) }),
		attrs: () => ({
			"aria-hidden": "true",
			translate: "no"
		}),
		asleep(el, part) {
			const { store, props } = part;
			adoptPlatform(store);
			if (el.childNodes.length) return;
			const write = () => {
				const state = store.get();
				el.textContent = shortcutText(props.shortcut ?? inherited(state, el, part), state.apple);
			};
			write();
			const off = store.subscribe(write);
			return () => {
				off();
				el.textContent = "";
			};
		}
	});
}
// src/app/kit/badge.tsx
var badgeVariants = cva("group/badge h-5 gap-1 rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium transition-all has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:size-3! inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none", {
	variants: { variant: {
		default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
		secondary: "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
		destructive: "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
		outline: "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
		ghost: "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
		link: "text-primary underline-offset-4 hover:underline"
	} },
	defaultVariants: { variant: "default" }
});
var Badge = (props) => {
	const others = omit(props, "class", "as", "variant");
	const Comp = dynamic(() => props.as ?? "span", { static: isStatic(props, "as") });
	return createComponent(Comp, merge({
		get "class"() {
			return cn(badgeVariants({ variant: props.variant }), props.class);
		},
		"data-slot": "badge",
		get "data-variant"() {
			return props.variant;
		}
	}, others));
};
// node_modules/@ui-sdk/solid/dist/solid/field-context.js
var FieldContext = createContext(null);
function useFieldControl(own) {
	const field = useContext(FieldContext);
	if (!field) return null;
	return {
		name: field.name,
		disabled: field.disabled,
		props: (props) => {
			const merged = field.slot("control", () => ({
				id: untrack(() => (own ?? props).id),
				describedBy: props["aria-describedby"]
			}), merge(omit(props, "id", "aria-labelledby"), { get "aria-labelledby"() {
				return madeLabel(props["aria-labelledby"]) ? void 0 : props["aria-labelledby"];
			} }));
			return merge(merged, {
				get "aria-labelledby"() {
					return merged["aria-labelledby"] ?? props["aria-labelledby"];
				},
				get "data-slot"() {
					return props["data-slot"];
				}
			});
		}
	};
}
function joinField(field, props, tag) {
	if (!field) return props;
	let last;
	let joined;
	return merge(props, { get render() {
		const render = props.render;
		if (!joined || render !== last) {
			last = render;
			joined = (merged, state) => {
				const element = field.props(merged);
				if (typeof render === "function") return render(element, state);
				return createComponent(dynamic(() => tag), element);
			};
		}
		return joined;
	} });
}
// node_modules/@ui-sdk/core/dist/foundation/popups/modal-attribute.js
function modalAttribute(attribute) {
	if (attribute === null) return;
	if (attribute === "false") return false;
	if (attribute === "pointer" || attribute === "trap-focus") return attribute;
	return true;
}
function pointerModalAttribute(attribute) {
	if (attribute === null) return;
	if (attribute === "false") return false;
	if (attribute === "pointer") return "pointer";
	return true;
}
// node_modules/@ui-sdk/core/dist/foundation/popups/popup-slots.js
function triggerKeydown(internal, event, el, key, props) {
	if (internal.press?.keydown(event, el, key, props) || internal.focus?.keydown(event)) return;
	internal.popup.triggerKeydown(event);
}
function contentKeydown(internal, event, el) {
	if (ownsEvent(el, event)) internal.popup.keydown(event);
}
function bindPopupContent(el, internal, key, part) {
	const { preset, control, contentProps, triggerElement, element, popup, press, rules, presentation } = internal;
	const { placement } = preset;
	preset.resetStyles?.bind(el);
	const inline = !!contentProps(key).inline;
	return (presentation ?? popup).bind(el, {
		inline,
		anchor: () => control.anchor() ?? placement?.anchor(el, contentProps().anchor, triggerElement),
		position: placement && !inline ? () => placement.options(contentProps(key), {
			side: preset.side,
			align: "center"
		}, element("arrow")) : void 0,
		rendered: part && ((listener) => onProps(part, listener)),
		initialFocus: press && (() => press.initialFocus(popup.element(), contentProps().initialFocus, rules?.preferredFocus)),
		chosenFocus: press && (() => (contentProps().initialFocus ?? "auto") !== "auto"),
		backdrop: () => element("backdrop"),
		...rules?.bind?.()
	});
}
function bindTrigger(store, key, next) {
	if (store.get().trigger === null) store.set({ trigger: key });
	return () => {
		if (store.get().trigger === key && !store.get().open) store.set({ trigger: next?.(key) ?? null });
	};
}
function popupTrigger(slot) {
	return slot({
		props: {
			id: "id",
			disabled: "boolean",
			focusableWhenDisabled: "boolean",
			payload: "value"
		},
		state: (state, { key, props }) => ({
			open: state.open && (state.trigger === null || state.trigger === key),
			disabled: !!props.disabled
		}),
		attrs: (state, { id, key, props, api }) => {
			const { press, focus, role } = api.internal;
			return (press ?? focus)?.triggerAttrs(state, id, key, props, role) ?? {};
		},
		on: {
			pointerenter: (event, { api, key, props }) => !props.disabled && api.internal.hover?.enter(event, key, props.payload),
			pointerleave: (event, { api }) => api.internal.hover?.leave(event),
			focusin: (event, { api, key, props }) => !props.disabled && api.internal.focus?.enter(key, props.payload, event),
			focusout: (event, { api }) => api.internal.focus?.leave(event),
			keydown: (event, { api, el, key, props }) => el && triggerKeydown(api.internal, event, el, key, props)
		},
		press: ({ api, key, props }, event) => api.internal.press?.press(key, props, event),
		bind(el, { api, key, id, store }) {
			checkName(el, "The trigger", {
				component: api.internal.label,
				id
			});
			const unbind = bindTrigger(store, key, api.internal.nextTrigger);
			if (store.get().trigger === key && !el.hasAttribute("id")) el.id = `${id}-trigger`;
			return unbind;
		}
	});
}
function popupContent(slot) {
	return slot({
		props: {
			side: "string",
			align: "string",
			sideOffset: "number",
			alignOffset: "number",
			collisionPadding: "number",
			container: "value",
			arrowPadding: "number",
			anchor: "string",
			initialFocus: "string",
			finalFocus: "string",
			keepMounted: "boolean"
		},
		connect: registerPopupElement,
		role: (state, { api }) => api.internal.role,
		roles: [
			"dialog",
			"alertdialog",
			"menu",
			"tooltip"
		],
		keys: ["Tab"],
		state: (state) => ({
			open: state.open,
			modal: state.modal,
			presentation: state.presentation,
			payload: state.payload
		}),
		present: (state, { props, api }) => state.mounted || !!props.keepMounted || api.internal.role === "tooltip",
		attrs: (state, { id, api }) => {
			const { role, press, triggerName } = api.internal;
			return {
				...popupContentAttrs(state, id),
				tabindex: role === "tooltip" ? void 0 : "-1",
				...press?.contentAttrs(state, id, role),
				...triggerName?.contentAttrs(state, id)
			};
		},
		on: {
			keydown: (event, { api, el }) => el && contentKeydown(api.internal, event, el),
			pointerenter: (event, { api }) => api.internal.hover?.enter(event),
			pointerleave: (event, { api }) => api.internal.hover?.leaveContent(event)
		},
		bind(el, part) {
			settleFlag(part.store, "titled");
			const name = () => {
				const named = el.hasAttribute("aria-label");
				if (named !== !!part.store.get().named) later(part.store, (draft) => {
					draft.named = named;
				});
			};
			name();
			const observer = new MutationObserver(name);
			observer.observe(el, { attributeFilter: ["aria-label"] });
			const unbind = bindPopupContent(el, part.api.internal, part.key, part);
			return () => {
				observer.disconnect();
				unbind?.();
			};
		}
	});
}
function popupViewport(slot) {
	return slot({ present: (state) => state.presentation === "sheet" });
}
function popupTitle(slot) {
	return slot({
		attrs: (state, { id }) => ({ id: `${id}-title` }),
		bind: (el, { store }) => flagWhileBound(store, "titled", { now: true })
	});
}
function popupDescription(slot) {
	return slot({
		attrs: (state, { id }) => ({ id: `${id}-description` }),
		bind: (el, { store }) => flagWhileBound(store, "described", { now: true })
	});
}
function popupClose(slot) {
	return slot({
		attrs: () => ({ type: "button" }),
		press: ({ api }, event) => api.internal.control.hide({
			reason: "close-press",
			event
		})
	});
}
function popupArrow(slot) {
	return slot({
		state: (state) => ({ open: state.open }),
		attrs: (state) => ({
			"aria-hidden": "true",
			...openAttrs(state.open)
		}),
		bind(_, { api }) {
			api.internal.popup.checkPlacement();
		}
	});
}
// node_modules/@ui-sdk/solid/dist/solid/controller-target.js
var controlled = /* @__PURE__ */ new WeakMap();
function controlledSignal(controller) {
	let current = controlled.get(controller);
	if (!current) controlled.set(controller, current = createSignal(void 0, { ownedWrite: true }));
	return current;
}
function useControllerTarget(controller, nearest) {
	return () => {
		const current = controller();
		return (current && controlledSignal(current)[0]()) ?? nearest ?? void 0;
	};
}
function useControllerEntry(controller, value) {
	createEffect(controller, (current) => {
		if (!current) return;
		const [get, set] = controlledSignal(current);
		let registered = false;
		queueMicrotask(() => {
			if (registered) return;
			registered = true;
			set(() => value);
		});
		return () => {
			registered = true;
			if (untrack(get) === value) set(void 0);
		};
	});
}
function withTarget(target, render, fallback) {
	const current = createMemo(target, { transparent: true });
	return createMemo(() => {
		const value = current();
		return untrack(() => value ? render(value) : fallback());
	}, { transparent: true });
}
// node_modules/@ui-sdk/solid/dist/solid/popup.jsx
var _tmpl$ = /* @__PURE__ */ template(`<div>`);
var noContainer = () => void 0;
var InheritedContainer = createContext(noContainer);
function usePopupContainer(own) {
	const inherited = useContext(InheritedContainer);
	if (own === noContainer) return inherited;
	return () => own() ?? inherited();
}
function resolvePopupContainer(props, fromRoot) {
	return usePopupContainer(mayHaveProp(props, "container", true) ? () => props.container ?? fromRoot() : fromRoot);
}
function providesContainer(props, context) {
	return mayHaveProp(props, "container", true) || useContext(context) !== noContainer;
}
function renderPopup(element, container, inline) {
	if (!isHydrating() && container === noContainer && !inline && portalTarget(void 0) == null) return element();
	const target = createMemo(() => inline?.() ? null : portalTarget(container()));
	const content = () => createComponent(InheritedContainer, {
		value: container,
		get children() {
			return element();
		}
	});
	return memo(() => {
		return memo(() => {
			return !!target();
		})() ? createComponent(Portal, {
			get mount() {
				return target();
			},
			get children() {
				return content();
			}
		}) : content();
	});
}
function popupPart(popup, slot, part, props, container, viewport, inline) {
	const element = () => usePart(popup, slot, part, props, "div");
	return createComponent(Show, {
		get when() {
			return popup.present(slot, part);
		},
		get children() {
			return renderPopup(viewport ? () => viewport(popup, element) : element, container, inline);
		}
	});
}
function sheetViewport(popup, element) {
	return memo(() => {
		return memo(() => {
			return !!popup.present("viewport");
		})() ? (() => {
			var _el$ = getNextElement(_tmpl$);
			spread(_el$, () => {
				return popup.slot("viewport");
			}, true);
			insert(_el$, scope(() => {
				return element();
			}));
			runHydrationEvents();
			return _el$;
		})() : element();
	});
}
// src/app/links/links.ts
var URL_RE = /https?:\/\/[^\s<>"'`]+/g;
var PATH_RE = /([\w.~@+/-]+)((?::(\d+)(?::(\d+))?)?)/g;
var CLOSERS = {
	")": "(",
	"]": "[",
	"}": "{"
};
var OPENERS = {
	"(": ")",
	"[": "]",
	"{": "}"
};
function trimUrl(url) {
	const balance = {
		")": 0,
		"]": 0,
		"}": 0
	};
	for (const ch of url) if (ch in CLOSERS) balance[ch]++;
	else if (ch in OPENERS) balance[OPENERS[ch]]--;
	let end = url.length;
	while (end > 0) {
		const last = url[end - 1];
		if (".,;:!?".includes(last)) {
			end--;
			continue;
		}
		if (last in CLOSERS && balance[last] > 0) {
			balance[last]--;
			end--;
			continue;
		}
		break;
	}
	return url.slice(0, end);
}
function acceptPath(base) {
	if (base.startsWith("//")) return false;
	if (base.includes("/")) return !/^\/+$/.test(base) && /[A-Za-z]/.test(base);
	const m = /^([A-Za-z][\w.-]*)\.([\w-]{1,8})$/.exec(base);
	if (!m || !/[A-Za-z]/.test(m[2])) return false;
	return !base.split(".").every((seg) => seg.length === 1);
}
function findLinks(text) {
	const out = [];
	for (const m of text.matchAll(URL_RE)) {
		const url = trimUrl(m[0]);
		if (/^https?:\/\/./.test(url)) out.push({
			kind: "url",
			start: m.index,
			end: m.index + url.length,
			text: url
		});
	}
	const urlSpans = [...text.matchAll(URL_RE)].map((m) => [m.index, m.index + m[0].length]);
	for (const m of text.matchAll(PATH_RE)) {
		const start = m.index;
		const suffix = m[2];
		let base = m[1];
		if (!suffix) base = base.replace(/\.+$/, "");
		const end = start + base.length + suffix.length;
		if (urlSpans.some(([a, b]) => start < b && end > a)) continue;
		if (!acceptPath(base)) continue;
		const f = {
			kind: "path",
			start,
			end,
			text: base
		};
		if (m[3] !== void 0) f.line = Number(m[3]);
		if (m[4] !== void 0) f.col = Number(m[4]);
		out.push(f);
	}
	return out.sort((a, b) => a.start - b.start);
}
export { createPopupController as $, shortcutSlot as A, deliverAgentText as At, placementOptions as B, clippedTooltip as Bt, joinField as C, composedClosest as Ct, adoptPlatform as D, isApple as Dt, badgeVariants as E, initialApple as Et, menuPreset as F, COLUMNS as Ft, popupState as G, foldersOf as Gt, createRovingFocus as H, fittingCount as Ht, popoverPreset as I, DEFAULT_COMMAND as It, labelElements as J, shortPath as Jt, elements as K, group as Kt, selectPreset as L, SETUP_PROMPT as Lt, checkName as M, insertIntoComposer as Mt, alertDialogPreset as N, isImageFile as Nt, bindPartShortcut as O, prefersReducedMotion as Ot, dialogPreset as P, registerComposer as Pt, settleFlag as Q, sheetModal as R, STATUSES as Rt, pointerModalAttribute as S, ariaKeyshortcuts as St, Badge as T, formatShortcut as Tt, preparePosition as U, focusRegions as Ut, styleReset as V, dropOrder as Vt, createPopup as W, folderName as Wt, keyWhileBound as X, tagsInUse as Xt, flagWhileBound as Y, since as Yt, later as Z, withImages as Zt, popupDescription as _, moveIndex as _t, renderPopup as a, popupTriggerAttrs as at, popupViewport as b, stepFor as bt, usePopupContainer as c, animateOut as ct, withTarget as d, ownsEvent as dt, deriveOpen as et, bindPopupContent as f, registerPopupElement as ft, popupContent as g, openAttrs as gt, popupClose as h, idPart as ht, providesContainer as i, popupContentAttrs as it, shortcuts as j, focusAgentSurface as jt, shortcutOf as k, deliverAgentImages as kt, useControllerEntry as l, bindTabStop as lt, popupArrow as m, checkedAttrs as mt, noContainer as n, modalTriple as nt, resolvePopupContainer as o, animateEntering as ot, bindTrigger as p, measureScrollerEarly as pt, accessibleName as q, recentFolders as qt, popupPart as r, openerOf as rt, sheetViewport as s, animateIn as st, findLinks as t, disabledTriggerAttrs as tt, useControllerTarget as u, isTabbable as ut, popupTitle as v, orientationOf as vt, useFieldControl as w, composedContains as wt, modalAttribute as x, activeElement as xt, popupTrigger as y, scrollToShow as yt, contentAnchor as z, asStatus as zt };
