const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/client.Di0TLGK2.js","_astro/client.Bp2RwSXm.js","_astro/sync-signal.D-_mCEbV.js","_astro/solid.dev.0vK90Kku.js"])))=>i.map(i=>d[i]);
import { E as template, _ as ref, a as applyRef, b as scope, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, l as dynamic, m as insert, s as className, u as effect, w as spread, x as setAttribute, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { A as onCleanup, D as isStatic, J as untrack, O as merge, a as Show, c as createComponent, d as createMemo, k as omit, l as createContext, n as For, o as Switch, r as Match, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { V as withImages, _ as registerComposer, a as Popover, c as PopoverTrigger, g as isImageFile, h as insertIntoComposer, o as PopoverContent, s as PopoverTitle, t as MicButton } from "./mic-button.0GaYyVXs.js";
import { i as daemonFetch, l as uploadFile, t as ApiError } from "./client.Bp2RwSXm.js";
import { D as cva, E as cn, X as definePrimitive, a as hugeicons, gt as createController, i as buildSvg, k as createParts, mt as deriveFromOptions, n as icons, ot as onProps, r as providerIcon, w as Button } from "./icons.DGhlbJwI.js";
import { s as isRTL } from "./sides.rBkmav1O.js";
import { bt as orientationOf, dt as bindTabStop, jt as prefersReducedMotion } from "./links.C0TOdko_.js";
import { l as registerUninherited, n as isEditing, o as ahead, r as on } from "./events.Dp1GUFqR.js";
import { r as repeatWhileHeld, t as createDragSession } from "./pointer.MFpm0yfG.js";
import { a as ItemMedia, c as CollapsibleContent, i as ItemDescription, l as CollapsibleTrigger, n as ItemActions, o as ItemTitle, p as live, r as ItemContent, s as Collapsible, t as Item } from "./item.xxp92fTv.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { a as CommandInput, d as InputGroupButton, f as InputGroupTextarea, l as InputGroup, n as CommandEmpty, o as CommandItem, s as CommandList, t as Command, u as InputGroupAddon } from "./command.Di1Yk-ni.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { n as SegmentedControlItem, t as SegmentedControl } from "./segmented-control.lByqEbB0.js";
import { t as Switch$1 } from "./switch.vNB9bq3f.js";
import { f as narrow, p as phone, s as rawBlobUrl } from "./api.BppvIBa4.js";
import { a as ZoomableImage, i as USER_IMAGE, o as CopyButton, t as Markdown } from "./markdown.Bk_YW8oH.js";
// node_modules/@ui-sdk/core/dist/foundation/kernel/inline-style.js
function css(declarations) {
	let text = "";
	for (const property in declarations) {
		const value = declarations[property];
		if (value !== void 0) text += `${text ? ";" : ""}${property}:${value}`;
	}
	return text;
}
var pageFraction = .875;
function mainAxis({ overflowX, overflowY }) {
	return overflowX && !overflowY ? "x" : "y";
}
function maxScroll({ client, scroll }) {
	return Math.max(0, scroll - client);
}
function overflows(metrics) {
	return maxScroll(metrics) >= 1;
}
function clampedPosition(metrics) {
	return Math.min(Math.max(metrics.position, 0), maxScroll(metrics));
}
function edgesOf(metrics) {
	const max = maxScroll(metrics);
	const position = clampedPosition(metrics);
	const before = max < 1 ? 0 : position;
	const after = max < 1 ? 0 : max - position;
	return {
		before,
		after,
		atStart: before < 1,
		atEnd: after < 1,
		progress: max < 1 ? 0 : position / max
	};
}
function thumbGeometry(metrics, track) {
	if (track <= 0 || metrics.scroll <= 0) return {
		size: 0,
		offset: 0
	};
	const size = Math.min(track, Math.max(16, track * metrics.client / metrics.scroll));
	const max = maxScroll(metrics);
	return {
		size,
		offset: max <= 0 ? 0 : (track - size) * clampedPosition(metrics) / max
	};
}
function draggedPosition(start, delta, metrics, track) {
	const { size } = thumbGeometry(metrics, track);
	const travel = track - size;
	if (travel <= 0) return start;
	const max = maxScroll(metrics);
	return Math.min(Math.max(start + delta / travel * max, 0), max);
}
function positionAt(point, metrics, track) {
	const { size } = thumbGeometry(metrics, track);
	const travel = track - size;
	if (travel <= 0) return 0;
	return Math.min(Math.max((point - size / 2) / travel, 0), 1) * maxScroll(metrics);
}
function pageDirection(point, thumb) {
	if (point < thumb.offset) return -1;
	if (point > thumb.offset + thumb.size) return 1;
	return 0;
}
function pageLength(client) {
	return Math.max(1, Math.round(client * pageFraction));
}
function wheelPixels(delta, mode, lineHeight, page) {
	if (mode === 1) return delta * lineHeight;
	if (mode === 2) return delta * page;
	return delta;
}
function scrollbarShown(type, signals) {
	if (type === "always") return true;
	if (!signals.overflow) return false;
	if (type === "auto" || signals.dragging || signals.scrolling) return true;
	return type === "hover" && signals.hovering;
}
function followsEnd(following, scroll) {
	const atEnd = scroll.after < 1;
	if (following) return atEnd || scroll.delta >= 0;
	return atEnd && scroll.delta > 0;
}
var startwardKeys = /* @__PURE__ */ new Set([
	"ArrowUp",
	"PageUp",
	"Home"
]);
function scrollsTowardStart(key, shiftKey, editing) {
	if (editing) return false;
	return startwardKeys.has(key) || key === " " && shiftKey;
}
// node_modules/@ui-sdk/core/dist/components/scroll-area/scroll-area-pointer.js
var lineHeight = 16;
function createScrollbarInput(host) {
	const thumbs = /* @__PURE__ */ new Map();
	const drags = createDragSession();
	let holder;
	const endPress = (el) => {
		if (holder !== el) return;
		holder = void 0;
		drags.cancel();
	};
	function forwardWheel(event) {
		if (!host.viewport() || event.ctrlKey) return;
		if (event.deltaX !== 0) host.readDirection();
		host.measure();
		const dx = wheelPixels(event.deltaX, event.deltaMode, lineHeight, host.metrics.x.client);
		const dy = wheelPixels(event.deltaY, event.deltaMode, lineHeight, host.metrics.y.client);
		const canScroll = (delta, axis) => {
			const toward = axis === "x" && host.rtl() ? -delta : delta;
			if (toward < 0) return host.metrics[axis].position > 0;
			return toward > 0 && maxScroll(host.metrics[axis]) - host.metrics[axis].position >= 1;
		};
		if (!canScroll(dx, "x") && !canScroll(dy, "y")) return;
		event.preventDefault();
		if (dy < 0) host.release();
		else host.stopEasing();
		host.viewport().scrollBy({
			left: dx,
			top: dy,
			behavior: "instant"
		});
	}
	function bindThumb(el, axis) {
		thumbs.set(axis, el);
		const off = on(el, "pointerdown", (event) => {
			if (!host.viewport() || !drags.accepts(event)) return;
			event.stopPropagation();
			event.preventDefault();
			if (axis === "x") host.readDirection();
			host.measure();
			drag(el, event, axis, host.metrics[axis].position);
		});
		return () => {
			off();
			endPress(el);
			if (thumbs.get(axis) === el) thumbs.delete(axis);
		};
	}
	function drag(el, down, axis, start) {
		const from = axis === "y" ? down.clientY : down.clientX;
		const scale = scaleOf(el, axis);
		const restoreSnap = suspendSnap(host.viewport());
		host.stopEasing();
		host.setDragging(axis);
		holder = el;
		drags.start(el, down, {
			cancelOnEscape: true,
			onMove: (sample) => {
				const distance = ((axis === "y" ? sample.y : sample.x) - from) / scale;
				const delta = axis === "x" && host.rtl() ? -distance : distance;
				host.scrollTo(axis, draggedPosition(start, delta, host.metrics[axis], host.track[axis]));
			},
			onEnd: (end, canceled) => {
				if (canceled && holder === el && end.type === "pointermove") host.scrollTo(axis, start);
				holder = void 0;
				restoreSnap();
				host.setDragging(null);
			}
		});
	}
	function pressTrack(event, el, axis) {
		if (!host.viewport() || !drags.accepts(event)) return;
		event.preventDefault();
		if (axis === "x") host.readDirection();
		host.measure();
		let point = trackPoint(el, axis, event);
		if (event.altKey) {
			const position = positionAt(point, host.metrics[axis], host.track[axis]);
			host.scrollTo(axis, position);
			const thumb = thumbs.get(axis);
			if (thumb) drag(thumb, event, axis, position);
			return;
		}
		const direction = pageDirection(point, thumbGeometry(host.metrics[axis], host.track[axis]));
		if (direction === 0) return;
		if (axis === "y" && direction < 0) host.release();
		const page = pageLength(host.metrics[axis].client);
		const max = maxScroll(host.metrics[axis]);
		let target = host.metrics[axis].position;
		const stopRepeat = repeatWhileHeld(() => {
			const thumb = thumbGeometry({
				...host.metrics[axis],
				position: target
			}, host.track[axis]);
			if (pageDirection(point, thumb) !== direction) return false;
			target = Math.min(Math.max(target + direction * page, 0), max);
			host.scrollTo(axis, target, "auto");
			return target > 0 && target < max;
		});
		holder = el;
		drags.start(el, event, {
			onMove: (sample) => point = trackPoint(el, axis, sample.event),
			onEnd: () => {
				holder = void 0;
				stopRepeat();
			}
		});
	}
	return {
		forwardWheel,
		bindThumb,
		pressTrack,
		endPress
	};
}
function suspendSnap(el) {
	const saved = el.style.scrollSnapType;
	el.style.scrollSnapType = "none";
	return () => {
		el.style.scrollSnapType = saved;
	};
}
function trackPoint(el, axis, event) {
	const rect = el.getBoundingClientRect();
	const style = getComputedStyle(el);
	const px = (value) => Number.parseFloat(value) || 0;
	const scale = scaleOf(el, axis);
	if (axis === "y") return (event.clientY - rect.top) / scale - px(style.borderTopWidth) - px(style.paddingTop);
	if (style.direction === "rtl") return (rect.right - event.clientX) / scale - px(style.borderRightWidth) - px(style.paddingRight);
	return (event.clientX - rect.left) / scale - px(style.borderLeftWidth) - px(style.paddingLeft);
}
function scaleOf(el, axis) {
	const rect = el.getBoundingClientRect();
	const layout = axis === "y" ? el.offsetHeight : el.offsetWidth;
	const screen = axis === "y" ? rect.height : rect.width;
	return layout > 0 && screen > 0 ? screen / layout : 1;
}
// node_modules/@ui-sdk/core/dist/components/scroll-area/scroll-area-view.js
var liveKeys = [
	"atXStart",
	"atXEnd",
	"atYStart",
	"atYEnd",
	"scrollingX",
	"scrollingY",
	"hovering",
	"visibleX",
	"visibleY",
	"dragging",
	"sticking"
];
var scrollEndDelay = 150;
var axes = ["x", "y"];
var names = {
	x: {
		overflow: "overflowX",
		atStart: "atXStart",
		atEnd: "atXEnd",
		scrolling: "scrollingX",
		visible: "visibleX",
		thumbSize: "--scroll-area-thumb-width",
		before: "--scroll-area-overflow-x-start",
		after: "--scroll-area-overflow-x-end",
		progress: "--scroll-area-progress-x"
	},
	y: {
		overflow: "overflowY",
		atStart: "atYStart",
		atEnd: "atYEnd",
		scrolling: "scrollingY",
		visible: "visibleY",
		thumbSize: "--scroll-area-thumb-height",
		before: "--scroll-area-overflow-y-start",
		after: "--scroll-area-overflow-y-end",
		progress: "--scroll-area-progress-y"
	}
};
var frameVariables = axes.flatMap((axis) => [
	names[axis].before,
	names[axis].after,
	names[axis].progress
]);
function createScrollView(store) {
	let root;
	let viewport;
	const host = () => viewport?.ownerDocument.defaultView ?? window;
	const scrollbars = /* @__PURE__ */ new Set();
	const track = {
		x: 0,
		y: 0
	};
	const thickness = {
		x: 0,
		y: 0
	};
	let rtl = false;
	const metrics = {
		x: {
			position: 0,
			client: 0,
			scroll: 0
		},
		y: {
			position: 0,
			client: 0,
			scroll: 0
		}
	};
	const previous = {
		x: NaN,
		y: NaN
	};
	const written = /* @__PURE__ */ new WeakMap();
	let frame = 0;
	let stuckTo = NaN;
	let touchY = null;
	let pressed = false;
	let easing = 0;
	const scrollEnds = {
		x: 0,
		y: 0
	};
	const lastScroll = {
		x: 0,
		y: 0
	};
	const hideTimers = {
		x: 0,
		y: 0
	};
	function measure() {
		const el = viewport;
		metrics.y.position = el.scrollTop;
		metrics.y.client = el.clientHeight;
		metrics.y.scroll = el.scrollHeight;
		const left = el.scrollLeft;
		if (left !== 0 && left < 0 !== rtl) rtl = isRTL(el);
		metrics.x.position = rtl ? -left : left;
		metrics.x.client = el.clientWidth;
		metrics.x.scroll = el.scrollWidth;
	}
	function write(el, property, value, unit = "px") {
		let values = written.get(el);
		if (!values) written.set(el, values = {});
		const rounded = Math.round(value * 100) / 100;
		if (values[property] === rounded) return;
		values[property] = rounded;
		el.style.setProperty(property, `${rounded}${unit}`);
	}
	function setFlag(key, value) {
		if (store.get()[key] !== value) store.set({ [key]: value });
	}
	function update({ resized = false } = {}) {
		frame = 0;
		if (!viewport) return;
		measure();
		if (resized) follow();
		const state = store.get();
		let patch;
		const set = (key, value) => {
			if (state[key] !== value) (patch ??= {})[key] = value;
		};
		for (const axis of axes) {
			const axisMetrics = metrics[axis];
			const name = names[axis];
			const delta = Number.isNaN(previous[axis]) ? 0 : axisMetrics.position - previous[axis];
			previous[axis] = axisMetrics.position;
			const edges = edgesOf(axisMetrics);
			set(name.overflow, overflows(axisMetrics));
			set(name.atStart, edges.atStart);
			set(name.atEnd, edges.atEnd);
			if (root) {
				registerUninherited(frameVariables);
				write(root, name.before, edges.before);
				write(root, name.after, edges.after);
				write(root, name.progress, edges.progress, "");
			}
			writeThumb(axis);
			if (delta === 0) continue;
			if (!(axis === "y" && Math.abs(axisMetrics.position - stuckTo) < 1)) {
				lastScroll[axis] = performance.now();
				set(name.scrolling, true);
				scrollEnds[axis] ||= host().setTimeout(() => endScroll(axis), scrollEndDelay);
			}
			if (axis === "y" && state.stickToEnd) set("sticking", followsEnd(state.sticking, {
				delta,
				after: edges.after
			}));
		}
		writeCorner(patch?.overflowX ?? state.overflowX, patch?.overflowY ?? state.overflowY);
		if (patch) store.set(patch);
		if (patch || resized) refreshVisibility();
	}
	function writeThumb(axis) {
		const geometry = thumbGeometry(metrics[axis], track[axis]);
		for (const scrollbar of scrollbars) {
			if (scrollbar.axis !== axis) continue;
			write(scrollbar.el, names[axis].thumbSize, geometry.size);
			write(scrollbar.el, "--scroll-area-thumb-offset", axis === "x" && rtl ? -geometry.offset : geometry.offset);
		}
	}
	function writeCorner(overflowX, overflowY) {
		if (!root) return;
		const state = store.get();
		const both = overflowX && overflowY && state.scrollbarsX > 0 && state.scrollbarsY > 0;
		write(root, "--scroll-area-corner-width", both ? thickness.y : 0);
		write(root, "--scroll-area-corner-height", both ? thickness.x : 0);
	}
	function schedule() {
		if (frame || !viewport) return;
		frame = host().requestAnimationFrame(() => update());
	}
	function endScroll(axis) {
		const elapsed = performance.now() - lastScroll[axis];
		if (elapsed < scrollEndDelay) {
			scrollEnds[axis] = host().setTimeout(() => endScroll(axis), scrollEndDelay - elapsed);
			return;
		}
		scrollEnds[axis] = 0;
		setFlag(names[axis].scrolling, false);
		refreshVisibility();
	}
	function refreshVisibility() {
		const state = store.get();
		for (const axis of axes) {
			const name = names[axis];
			if (scrollbarShown(state.type, {
				overflow: state[name.overflow],
				hovering: state.hovering,
				scrolling: state[name.scrolling],
				dragging: state.dragging === axis
			})) {
				host().clearTimeout(hideTimers[axis]);
				hideTimers[axis] = 0;
				setFlag(name.visible, true);
				continue;
			}
			if (!state[name.visible] || hideTimers[axis]) continue;
			const delay = state.type === "scroll" || state.type === "hover" ? state.scrollHideDelay : 0;
			if (delay <= 0) setFlag(name.visible, false);
			else hideTimers[axis] = host().setTimeout(() => {
				hideTimers[axis] = 0;
				setFlag(name.visible, false);
				refreshVisibility();
			}, delay);
		}
	}
	function follow() {
		const state = store.get();
		if (!state.stickToEnd || !state.sticking || state.dragging || pressed || touchY !== null || easing) return;
		const max = maxScroll(metrics.y);
		if (max - metrics.y.position < 1) return;
		stuckTo = max;
		viewport.scrollTo({
			top: max,
			behavior: "instant"
		});
		metrics.y.position = viewport.scrollTop;
	}
	function scrollTo(axis, position, behavior = "instant") {
		if (!viewport) return;
		if (axis === "y") viewport.scrollTo({
			top: position,
			behavior
		});
		else viewport.scrollTo({
			left: rtl ? -position : position,
			behavior
		});
	}
	function release() {
		stopEasing();
		if (store.get().sticking && metrics.y.position > 0) store.set({ sticking: false });
	}
	function stopEasing() {
		if (!easing) return;
		host().cancelAnimationFrame(easing);
		easing = 0;
	}
	function easeToEnd() {
		const step = () => {
			easing = 0;
			if (!viewport) return;
			measure();
			const gap = maxScroll(metrics.y) - metrics.y.position;
			if (gap < 1) return update();
			scrollTo("y", metrics.y.position + Math.max(1, gap * .2));
			easing = host().requestAnimationFrame(step);
		};
		easing = host().requestAnimationFrame(step);
	}
	function scrollToEdge(edge, { behavior = "smooth" } = {}) {
		if (!viewport) return;
		const axis = mainAxis(store.get());
		if (axis === "x") rtl = isRTL(viewport);
		measure();
		const smooth = behavior === "smooth" && !prefersReducedMotion();
		stopEasing();
		if (edge === "end" && axis === "y" && store.get().stickToEnd) setFlag("sticking", true);
		if (edge === "end" && axis === "y" && smooth) return easeToEnd();
		scrollTo(axis, edge === "start" ? 0 : maxScroll(metrics[axis]), smooth ? "smooth" : "instant");
	}
	function bindViewport(el) {
		viewport = el;
		const view = el.ownerDocument.defaultView ?? window;
		let counted = false;
		const resize = new ResizeObserver(() => {
			rtl = isRTL(el);
			if (!counted && viewport === el) {
				counted = true;
				update({ resized: true });
				store.set({ counted: true });
			}
			measure();
			follow();
			schedule();
		});
		const observeChildren = () => {
			resize.observe(el);
			for (const child of Array.from(el.children)) resize.observe(child);
		};
		observeChildren();
		const children = new MutationObserver(() => {
			observeChildren();
			update({ resized: true });
		});
		children.observe(el, { childList: true });
		const scrollable = () => store.get().overflowX || store.get().overflowY;
		const tabStop = bindTabStop(el, scrollable, { skipWhenUnwanted: true });
		let wasScrollable = scrollable();
		const unsubscribe = store.subscribe(() => {
			if (scrollable() === wasScrollable) return;
			wasScrollable = scrollable();
			tabStop.check();
		});
		const lift = () => {
			pressed = false;
			view.removeEventListener("pointerup", lift, true);
			view.removeEventListener("pointercancel", lift, true);
			update({ resized: true });
		};
		const endTouch = () => {
			touchY = null;
			update({ resized: true });
		};
		const cleanups = [
			() => resize.disconnect(),
			() => children.disconnect(),
			tabStop.stop,
			unsubscribe,
			on(el, "scroll", schedule, { passive: true }),
			on(el, "wheel", (event) => {
				if (event.deltaY >= 0) stopEasing();
				else if (!scrollsInside(event.target, el)) release();
			}, { passive: true }),
			on(el, "keydown", (event) => {
				if (event.defaultPrevented || !scrollsTowardStart(event.key, event.shiftKey, isEditing(event.target))) return;
				if (!scrollsInside(event.target, el)) release();
			}),
			on(el, "touchstart", (event) => touchY = event.touches[0]?.clientY ?? null, { passive: true }),
			on(el, "touchmove", (event) => {
				const y = event.touches[0]?.clientY;
				if (y === void 0) return;
				if (touchY !== null && y > touchY && !scrollsInside(event.target, el)) release();
				touchY = y;
			}, { passive: true }),
			on(el, "touchend", endTouch, { passive: true }),
			on(el, "touchcancel", endTouch, { passive: true }),
			on(el, "pointerdown", (event) => {
				if (event.pointerType === "touch" || event.button !== 0) return;
				pressed = true;
				stopEasing();
				view.addEventListener("pointerup", lift, true);
				view.addEventListener("pointercancel", lift, true);
			})
		];
		return () => {
			cleanups.forEach((cleanup) => cleanup());
			view.removeEventListener("pointerup", lift, true);
			view.removeEventListener("pointercancel", lift, true);
			if (frame) view.cancelAnimationFrame(frame);
			frame = 0;
			stopEasing();
			for (const axis of axes) {
				view.clearTimeout(scrollEnds[axis]);
				view.clearTimeout(hideTimers[axis]);
				scrollEnds[axis] = hideTimers[axis] = 0;
			}
			if (viewport === el) viewport = void 0;
		};
	}
	function bindRoot(el) {
		ahead(() => registerUninherited(frameVariables));
		root = el;
		queueMicrotask(() => {
			if (root === el && el.isConnected && el.matches(":hover")) setFlag("hovering", true);
		});
		const hover = (hovering) => (event) => {
			if (event.pointerType === "touch") return;
			setFlag("hovering", hovering);
			refreshVisibility();
		};
		const cleanups = [on(el, "pointerenter", hover(true)), on(el, "pointerleave", hover(false))];
		return () => {
			cleanups.forEach((cleanup) => cleanup());
			if (root === el) root = void 0;
		};
	}
	const input = createScrollbarInput({
		viewport: () => viewport,
		metrics,
		track,
		rtl: () => rtl,
		measure,
		readDirection: () => {
			rtl = isRTL(viewport);
		},
		scrollTo,
		release,
		stopEasing,
		setDragging
	});
	function bindScrollbar(el, axis) {
		const part = {
			el,
			axis
		};
		scrollbars.add(part);
		queueMicrotask(countScrollbars);
		const resize = new ResizeObserver(([entry]) => {
			const box = entry.borderBoxSize?.[0];
			const length = axis === "y" ? entry.contentRect.height : entry.contentRect.width;
			const appeared = track[axis] === 0 && length > 0;
			track[axis] = length;
			thickness[axis] = (axis === "y" ? box?.inlineSize : box?.blockSize) ?? 0;
			if (appeared && viewport) {
				measure();
				writeThumb(axis);
			}
			schedule();
		});
		resize.observe(el);
		schedule();
		const cleanups = [
			() => resize.disconnect(),
			on(el, "wheel", input.forwardWheel, { passive: false }),
			on(el, "mousedown", (event) => event.preventDefault()),
			on(el, "pointerdown", (event) => input.pressTrack(event, el, axis))
		];
		return () => {
			cleanups.forEach((cleanup) => cleanup());
			input.endPress(el);
			scrollbars.delete(part);
			countScrollbars();
			for (const property in written.get(el)) el.style.removeProperty(property);
			written.delete(el);
		};
	}
	function countScrollbars() {
		let x = 0;
		let y = 0;
		for (const part of scrollbars) if (part.axis === "x") x++;
		else y++;
		store.set({
			scrollbarsX: x,
			scrollbarsY: y
		});
	}
	function setDragging(dragging) {
		store.set({ dragging });
		refreshVisibility();
	}
	return {
		bindRoot,
		bindViewport,
		bindScrollbar,
		bindThumb: input.bindThumb,
		scrollToEdge,
		isAt(edge) {
			if (!viewport?.isConnected) return;
			measure();
			const axis = mainAxis({
				overflowX: overflows(metrics.x),
				overflowY: overflows(metrics.y)
			});
			const edges = edgesOf(metrics[axis]);
			return edge === "start" ? edges.atStart : edges.atEnd;
		},
		focusViewport() {
			const el = viewport;
			if (!el) return;
			if (!el.hasAttribute("tabindex")) {
				el.setAttribute("tabindex", "-1");
				const restore = () => el.getAttribute("tabindex") === "-1" && el.removeAttribute("tabindex");
				el.addEventListener("blur", restore, { once: true });
			}
			el.focus({ preventScroll: true });
		},
		refresh() {
			if (viewport?.isConnected) update({ resized: true });
			refreshVisibility();
		}
	};
}
function scrollsInside(target, viewport) {
	for (let el = target instanceof Element ? target : null; el && el !== viewport; el = el.parentElement) {
		if (el.scrollTop <= 0 || el.scrollHeight <= el.clientHeight) continue;
		const { overflowY } = getComputedStyle(el);
		if (overflowY === "auto" || overflowY === "scroll") return true;
	}
	return false;
}
// node_modules/@ui-sdk/core/dist/components/scroll-area/scroll-area.js
function createScrollAreaController() {
	return createController();
}
var axisOf = (orientation) => orientation === "horizontal" ? "x" : "y";
function alongAxis(part, bindAxis) {
	let axis = axisOf(part.props.orientation);
	let unbind = bindAxis(axis);
	const unwatch = onProps(part, () => {
		if (axisOf(part.props.orientation) === axis) return;
		unbind();
		axis = axisOf(part.props.orientation);
		unbind = bindAxis(axis);
	});
	return () => {
		unwatch();
		unbind();
	};
}
var atStart = (state) => mainAxis(state) === "x" ? state.atXStart : state.atYStart;
var atEnd = (state) => mainAxis(state) === "x" ? state.atXEnd : state.atYEnd;
var hasScrollbars = (state) => state.scrollbarsX + state.scrollbarsY > 0;
var endButtonShown = (state) => !atEnd(state) && !(state.stickToEnd && state.sticking);
var flag = (value) => value ? "" : void 0;
var areaState = (state) => ({
	overflowX: state.overflowX,
	overflowY: state.overflowY,
	atStart: atStart(state),
	atEnd: atEnd(state),
	scrolling: state.scrollingX || state.scrollingY,
	hovering: state.hovering,
	sticking: state.stickToEnd && state.sticking
});
var overflowAttrs = (state) => ({
	"data-overflow-x": flag(state.overflowX),
	"data-overflow-y": flag(state.overflowY)
});
var scrollAttrs = (state) => ({
	"data-at-start": flag(atStart(state)),
	"data-at-end": flag(atEnd(state)),
	"data-at-x-start": flag(state.atXStart),
	"data-at-x-end": flag(state.atXEnd),
	"data-at-y-start": flag(state.atYStart),
	"data-at-y-end": flag(state.atYEnd),
	"data-scrolling": flag(state.scrollingX || state.scrollingY),
	"data-hovering": flag(state.hovering),
	"data-sticking": flag(state.stickToEnd && state.sticking)
});
var contentShield = Object.fromEntries(["x", "y"].flatMap((axis) => [
	"overflow-" + axis + "-start",
	"overflow-" + axis + "-end",
	"progress-" + axis
].map((name) => [`--scroll-area-${name}`, "initial"])));
var settings = (options) => ({
	type: options.type ?? "hover",
	scrollHideDelay: options.scrollHideDelay ?? 600,
	stickToEnd: options.stickToEnd ?? false
});
// node_modules/@ui-sdk/solid/dist/solid/scroll-area.jsx
var parts = createParts(/* @__PURE__ */ definePrimitive({
	name: "scroll-area",
	options: {
		type: "string",
		scrollHideDelay: "number",
		stickToEnd: "boolean",
		controller: "value"
	},
	state: (options) => ({
		...settings(options),
		scrollbarsX: 0,
		scrollbarsY: 0,
		counted: false,
		overflowX: false,
		overflowY: false,
		atXStart: true,
		atXEnd: true,
		atYStart: true,
		atYEnd: true,
		scrollingX: false,
		scrollingY: false,
		hovering: false,
		visibleX: false,
		visibleY: false,
		dragging: null,
		sticking: !!options.stickToEnd
	}),
	live: liveKeys,
	sync: settings,
	controlled: [],
	api: (context) => {
		const { store, onDestroy } = context;
		const view = createScrollView(store);
		deriveFromOptions(context, ["sticking"], (synced, state) => synced.stickToEnd === void 0 || synced.stickToEnd === state.stickToEnd ? void 0 : { sticking: synced.stickToEnd });
		let { stickToEnd, type, scrollHideDelay } = store.get();
		let destroyed = false;
		onDestroy(() => destroyed = true);
		onDestroy(store.subscribe(() => {
			const state = store.get();
			if (state.stickToEnd === stickToEnd && state.type === type && state.scrollHideDelay === scrollHideDelay) return;
			({stickToEnd, type, scrollHideDelay} = state);
			queueMicrotask(() => destroyed || view.refresh());
		}));
		return {
			scrollToEnd: (options) => view.scrollToEdge("end", options),
			scrollToStart: (options) => view.scrollToEdge("start", options),
			isAtEnd: () => view.isAt("end") ?? atEnd(store.get()),
			isAtStart: () => view.isAt("start") ?? atStart(store.get()),
			isSticking: () => store.get().stickToEnd && store.get().sticking,
			internal: view
		};
	},
	slots: (slot) => ({
		root: slot({
			state: areaState,
			attrs: (state) => ({
				...overflowAttrs(state),
				style: "position:relative"
			}),
			live: live(scrollAttrs),
			bind: (el, { api }) => api.internal.bindRoot(el)
		}),
		viewport: slot({
			state: areaState,
			attrs: (state) => ({
				...overflowAttrs(state),
				style: css({
					overflow: "auto",
					"scrollbar-width": !state.counted || hasScrollbars(state) ? "none" : void 0
				})
			}),
			live: live(scrollAttrs),
			bind: (el, { api }) => api.internal.bindViewport(el)
		}),
		content: slot({
			state: areaState,
			attrs: (state) => ({
				...overflowAttrs(state),
				style: css({
					"min-width": state.scrollbarsX > 0 ? "fit-content" : void 0,
					...contentShield
				})
			}),
			live: live(scrollAttrs)
		}),
		scrollbar: slot({
			props: { orientation: "string" },
			state: (state, { props }) => {
				const axis = axisOf(props.orientation);
				return {
					orientation: orientationOf(props.orientation, "vertical"),
					visible: axis === "x" ? state.visibleX : state.visibleY,
					scrolling: axis === "x" ? state.scrollingX : state.scrollingY,
					hovering: state.hovering,
					dragging: state.dragging === axis
				};
			},
			attrs: (state, { props }) => {
				const axis = axisOf(props.orientation);
				const overflow = axis === "x" ? state.overflowX : state.overflowY;
				return {
					"aria-hidden": "true",
					"data-orientation": orientationOf(props.orientation, "vertical"),
					...overflowAttrs(state),
					style: css({
						position: "absolute",
						"touch-action": "none",
						"user-select": "none",
						"-webkit-user-select": "none",
						...axis === "y" ? {
							top: 0,
							bottom: "var(--scroll-area-corner-height,0px)",
							"inset-inline-end": 0
						} : {
							bottom: 0,
							"inset-inline-start": 0,
							"inset-inline-end": "var(--scroll-area-corner-width,0px)"
						},
						display: overflow || state.type === "always" ? void 0 : "none"
					})
				};
			},
			live: live((state, { props }) => {
				const axis = axisOf(props.orientation);
				const visible = axis === "x" ? state.visibleX : state.visibleY;
				return {
					"data-visible": flag(visible),
					"data-scrolling": flag(axis === "x" ? state.scrollingX : state.scrollingY),
					"data-hovering": flag(state.hovering),
					"data-dragging": flag(state.dragging === axis),
					style: visible ? void 0 : "pointer-events:none"
				};
			}),
			bind: (el, part) => alongAxis(part, (axis) => part.api.internal.bindScrollbar(el, axis))
		}),
		thumb: slot({
			props: { orientation: {
				kind: "string",
				from: "scrollbar"
			} },
			state: (state, { props }) => ({
				orientation: orientationOf(props.orientation, "vertical"),
				dragging: state.dragging === axisOf(props.orientation)
			}),
			attrs: (state, { props }) => {
				const axis = axisOf(props.orientation);
				const overflow = axis === "x" ? state.overflowX : state.overflowY;
				return {
					"data-orientation": orientationOf(props.orientation, "vertical"),
					style: css(axis === "y" ? {
						height: "var(--scroll-area-thumb-height)",
						transform: "translate3d(0,var(--scroll-area-thumb-offset,0px),0)",
						display: overflow ? void 0 : "none"
					} : {
						width: "var(--scroll-area-thumb-width)",
						transform: "translate3d(var(--scroll-area-thumb-offset,0px),0,0)",
						display: overflow ? void 0 : "none"
					})
				};
			},
			live: live((state, { props }) => ({ "data-dragging": flag(state.dragging === axisOf(props.orientation)) })),
			bind: (el, part) => alongAxis(part, (axis) => part.api.internal.bindThumb(el, axis))
		}),
		corner: slot({ attrs: (state) => ({
			"aria-hidden": "true",
			style: css({
				position: "absolute",
				bottom: 0,
				"inset-inline-end": 0,
				width: "var(--scroll-area-corner-width)",
				height: "var(--scroll-area-corner-height)",
				display: state.overflowX && state.overflowY && state.scrollbarsX > 0 && state.scrollbarsY > 0 ? void 0 : "none"
			})
		}) }),
		"scroll-to-end": slot({
			state: (state) => ({ visible: endButtonShown(state) }),
			attrs: () => ({ type: "button" }),
			live: live((state) => ({
				"data-visible": flag(endButtonShown(state)),
				inert: flag(!endButtonShown(state))
			})),
			press: ({ api, el }, event) => {
				if (el && el.ownerDocument.activeElement === el) api.internal.focusViewport();
				api.scrollToEnd();
				event?.preventDefault();
			}
		})
	})
}), {
	root: "div",
	viewport: "div",
	content: "div",
	corner: "div",
	"scroll-to-end": "button"
});
createContext(() => "vertical");
var ScrollArea = parts.Root;
var ScrollAreaViewport = parts.Viewport;
var ScrollAreaContent = parts.Content;
parts.Corner;
var ScrollAreaScrollToEnd = parts.ScrollToEnd;
// src/app/kit/message-scroller.tsx
var _tmpl$$10 = /* @__PURE__ */ template(`<div>`);
function MessageScroller(props) {
	return createComponent(ScrollArea, merge({ stickToEnd: true }, props, { get "class"() {
		return cn("relative min-h-0 min-w-0 overflow-hidden", props.class);
	} }));
}
function MessageScrollerViewport(props) {
	return createComponent(ScrollAreaViewport, merge(props, { get "class"() {
		return cn("size-full overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring", props.class);
	} }));
}
function MessageScrollerContent(props) {
	return createComponent(ScrollAreaContent, merge(props, { get "class"() {
		return cn("gap-6 flex min-w-0 flex-col", props.class);
	} }));
}
function MessageScrollerItem(props) {
	var _el$ = getNextElement(_tmpl$$10);
	spread(_el$, [props, {
		"data-slot": "message-scroller-item",
		get "class"() {
			return cn("min-w-0", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$;
}
function MessageScrollerButton(props) {
	const rest = omit(props, "class", "children");
	return createComponent(ScrollAreaScrollToEnd, merge({
		"aria-label": "Scroll to end",
		render: (p) => createComponent(Button, merge(p, {
			variant: "outline",
			size: "icon-sm"
		}))
	}, rest, {
		get "class"() {
			return cn("absolute start-1/2 bottom-4 -translate-x-1/2 not-data-visible:pointer-events-none not-data-visible:opacity-0 rtl:translate-x-1/2", props.class);
		},
		get children() {
			return props.children ?? buildSvg(hugeicons.arrowDown, { hidden: true });
		}
	}));
}
// src/app/kit/trace.tsx
var _tmpl$$9 = /* @__PURE__ */ template(`<div>`);
var _tmpl$2$5 = /* @__PURE__ */ template(`<span>`);
var _tmpl$3$2 = /* @__PURE__ */ template(`<button>`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<div data-slot=trace-collapsible-content-inner>`);
function Trace(props) {
	var _el$ = getNextElement(_tmpl$$9);
	spread(_el$, [props, {
		"data-slot": "trace",
		get "class"() {
			return cn("gap-2 *:has-[>[data-slot=trace-line]]:rounded-md *:has-[>[data-slot=trace-line]]:focus-visible:ring-3 *:has-[>[data-slot=trace-line]]:focus-visible:ring-ring/50 flex w-full min-w-0 flex-col *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:text-left *:has-[>[data-slot=trace-line]]:outline-none", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$;
}
function TraceLine(props) {
	const rest = omit(props, "class", "status");
	var _el$2 = getNextElement(_tmpl$2$5);
	spread(_el$2, [rest, {
		"data-slot": "trace-line",
		get "data-status"() {
			return props.status ?? void 0;
		},
		get "class"() {
			return cn("gap-2 text-sm flex w-fit max-w-full min-w-0 items-center text-muted-foreground transition-colors in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:opacity-60 data-[status=running]:*:data-[slot=trace-title]:shimmer", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$2;
}
function TraceIcon(props) {
	var _el$3 = getNextElement(_tmpl$2$5);
	spread(_el$3, [props, {
		"data-slot": "trace-icon",
		get "class"() {
			return cn("size-4 [&_svg:not([class*='size-'])]:size-4 [[data-slot=trace-title]~&]:-ml-1 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$3;
}
function TraceTitle(props) {
	var _el$4 = getNextElement(_tmpl$2$5);
	spread(_el$4, [props, {
		"data-slot": "trace-title",
		get "class"() {
			return cn("min-w-0 truncate motion-reduce:shimmer-none", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$4;
}
function TraceDescription(props) {
	var _el$5 = getNextElement(_tmpl$2$5);
	spread(_el$5, [props, {
		"data-slot": "trace-description",
		get "class"() {
			return cn("shrink-0 text-muted-foreground/70 tabular-nums", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$5;
}
function TraceCollapsible(props) {
	const rest = omit(props, "class", "render");
	return createComponent(Collapsible, merge(rest, {
		get "class"() {
			return cn("flex w-full min-w-0 flex-col", props.class);
		},
		render: (part, state) => {
			const forwarded = merge(part, { "data-slot": "trace-collapsible" });
			return props.render ? props.render(forwarded, state) : (() => {
				var _el$6 = getNextElement(_tmpl$$9);
				spread(_el$6, forwarded, false);
				runHydrationEvents();
				return _el$6;
			})();
		}
	}));
}
function TraceCollapsibleTrigger(props) {
	const rest = omit(props, "class", "children", "render");
	return createComponent(CollapsibleTrigger, merge(rest, {
		get "class"() {
			return cn("gap-1 rounded-md focus-visible:ring-3 focus-visible:ring-ring/50 group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center text-left text-muted-foreground transition-colors outline-none hover:text-foreground has-[[data-slot=trace-line][data-status=error]]:text-destructive", props.class);
		},
		render: (part, state) => {
			const forwarded = merge(part, { "data-slot": "trace-collapsible-trigger" });
			return props.render ? props.render(forwarded, state) : (() => {
				var _el$7 = getNextElement(_tmpl$3$2);
				spread(_el$7, forwarded, false);
				runHydrationEvents();
				return _el$7;
			})();
		},
		get children() {
			return [memo(() => {
				return props.children;
			}), createComponent(TraceIcon, {
				class: "transition-transform group-aria-expanded/trace-collapsible-trigger:rotate-90",
				get children() {
					return buildSvg(hugeicons.chevronRight, {
						hidden: true,
						class: "size-4"
					});
				}
			})];
		}
	}));
}
function TraceCollapsibleContent(props) {
	const rest = omit(props, "class", "children", "render");
	return createComponent(CollapsibleContent, merge(rest, {
		class: "duration-200 h-(--collapsible-panel-height) min-w-0 overflow-hidden transition-[height] data-ending-style:h-0 data-starting-style:h-0",
		render: (part, state) => {
			const forwarded = merge(part, { "data-slot": "trace-collapsible-content" });
			return props.render ? props.render(forwarded, state) : (() => {
				var _el$9 = getNextElement(_tmpl$$9);
				spread(_el$9, forwarded, false);
				runHydrationEvents();
				return _el$9;
			})();
		},
		get children() {
			var _el$8 = getNextElement(_tmpl$4$1);
			insert(_el$8, scope(() => {
				return props.children;
			}));
			effect(() => readShallow(cn("mt-2 mb-1 ml-[calc(--spacing(2)-1px)] border-l pr-1 pl-4 leading-relaxed min-w-0 wrap-break-word text-muted-foreground", props.class)), (_v$, _$p) => {
				className(_el$8, _v$, _$p);
			});
			return _el$8;
		}
	}));
}
// src/app/kit/attachment.tsx
var _tmpl$$8 = /* @__PURE__ */ template(`<div>`);
var _tmpl$2$4 = /* @__PURE__ */ template(`<span>`);
var attachmentVariants = cva("w-fit rounded-xl focus-within:ring-1 focus-within:ring-ring/50 group/attachment relative flex max-w-full min-w-0 shrink-0 flex-wrap border bg-card text-card-foreground transition-colors has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed", { variants: {
	size: {
		default: "gap-2 text-sm has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2 has-data-[slot=attachment-media]:p-2",
		sm: "gap-2.5 text-xs has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5 has-data-[slot=attachment-media]:p-1.5",
		xs: "gap-1.5 rounded-lg text-xs has-data-[slot=attachment-content]:px-1.5 has-data-[slot=attachment-content]:py-1 has-data-[slot=attachment-media]:p-1"
	},
	orientation: {
		horizontal: "min-w-40 items-center",
		vertical: "w-24 has-data-[slot=attachment-content]:w-30 flex-col"
	}
} });
var attachmentMediaVariants = cva("w-10 rounded-lg bg-muted text-foreground group-data-[orientation=vertical]/attachment:w-full group-data-[size=sm]/attachment:w-8 group-data-[size=xs]/attachment:w-7 group-data-[size=xs]/attachment:rounded-md group-data-[orientation=vertical]/attachment:*:data-[slot=spinner]:size-6! [&_svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&_svg:not([class*='size-'])]:size-6 group-data-[size=xs]/attachment:[&_svg:not([class*='size-'])]:size-3.5 relative flex aspect-square shrink-0 items-center justify-center overflow-hidden group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-destructive [&_svg]:pointer-events-none", {
	variants: { variant: {
		icon: "",
		image: "opacity-60 group-data-[state=done]/attachment:opacity-100 group-data-[state=idle]/attachment:opacity-100 *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover"
	} },
	defaultVariants: { variant: "icon" }
});
function Attachment(props) {
	const rest = omit(props, "class", "state", "size", "orientation");
	var _el$ = getNextElement(_tmpl$$8);
	spread(_el$, [rest, {
		"data-slot": "attachment",
		get "data-state"() {
			return props.state ?? "done";
		},
		get "data-size"() {
			return props.size ?? "default";
		},
		get "data-orientation"() {
			return props.orientation ?? "horizontal";
		},
		get "class"() {
			return cn(attachmentVariants({
				size: props.size ?? "default",
				orientation: props.orientation ?? "horizontal"
			}), props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$;
}
function AttachmentMedia(props) {
	const rest = omit(props, "class", "variant");
	var _el$2 = getNextElement(_tmpl$$8);
	spread(_el$2, [rest, {
		"data-slot": "attachment-media",
		get "data-variant"() {
			return props.variant ?? "icon";
		},
		get "class"() {
			return cn(attachmentMediaVariants({ variant: props.variant ?? "icon" }), props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$2;
}
function AttachmentContent(props) {
	var _el$3 = getNextElement(_tmpl$$8);
	spread(_el$3, [props, {
		"data-slot": "attachment-content",
		get "class"() {
			return cn("leading-tight group-data-[orientation=vertical]/attachment:px-1 max-w-full min-w-0 flex-1", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$3;
}
function AttachmentTitle(props) {
	var _el$4 = getNextElement(_tmpl$2$4);
	spread(_el$4, [props, {
		"data-slot": "attachment-title",
		get "class"() {
			return cn("font-medium block max-w-full min-w-0 truncate group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$4;
}
function AttachmentActions(props) {
	var _el$6 = getNextElement(_tmpl$$8);
	spread(_el$6, [props, {
		"data-slot": "attachment-actions",
		get "class"() {
			return cn("relative z-20 group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-3 group-data-[orientation=vertical]/attachment:right-3 group-data-[orientation=vertical]/attachment:gap-1 flex shrink-0 items-center", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$6;
}
function AttachmentAction(props) {
	return createComponent(Button, merge({
		variant: "ghost",
		size: "icon-xs"
	}, props, {
		"data-slot": "attachment-action",
		get "class"() {
			return cn("", props.class);
		}
	}));
}
// src/app/chat/attach.tsx
var _tmpl$$7 = /* @__PURE__ */ template(`<img alt>`);
var _tmpl$2$3 = /* @__PURE__ */ template(`<input type=file accept=image/* multiple hidden>`);
function revokeImages(list) {
	for (const x of list) URL.revokeObjectURL(x.url);
}
function Attachments(props) {
	return createComponent(For, {
		get each() {
			return props.images;
		},
		children: (x) => createComponent(Attachment, {
			size: "xs",
			get title() {
				return x.file.name;
			},
			get children() {
				return [
					createComponent(AttachmentMedia, {
						variant: "image",
						get children() {
							var _el$ = getNextElement(_tmpl$$7);
							effect(() => x.url, (_v$) => {
								setAttribute(_el$, "src", _v$);
							});
							return _el$;
						}
					}),
					createComponent(AttachmentContent, { get children() {
						return createComponent(AttachmentTitle, { get children() {
							return x.file.name;
						} });
					} }),
					createComponent(AttachmentActions, { get children() {
						return createComponent(AttachmentAction, {
							get "aria-label"() {
								return `Remove ${x.file.name}`;
							},
							onClick: () => props.onRemove(x),
							get children() {
								return icons.close();
							}
						});
					} })
				];
			}
		})
	});
}
function AttachButton(props) {
	let input;
	return [createComponent(InputGroupButton, {
		size: "icon-sm",
		variant: "ghost",
		class: "size-7 rounded-md",
		"aria-label": "Attach images",
		title: "Attach images",
		onClick: () => input?.click(),
		get children() {
			return icons.paperclip();
		}
	}), (() => {
		var _el$2 = getNextElement(_tmpl$2$3);
		_el$2.addEventListener("change", () => {
			if (input?.files?.length) props.onAdd(input.files);
			if (input) input.value = "";
		});
		var _ref$ = input;
		typeof _ref$ === "function" || Array.isArray(_ref$) ? ref(() => {
			return _ref$;
		}, _el$2) : input = _el$2;
		return _el$2;
	})()];
}
// src/app/chat/client.ts
var CHUNK_TYPES = /* @__PURE__ */ new Set([
	"text_delta",
	"thought_delta",
	"user_text",
	"tool_call",
	"tool_call_update",
	"plan",
	"permission",
	"permission_answered",
	"turn_end",
	"unknown",
	"error"
]);
function feedSse(buffer, incoming) {
	const parts = (buffer + incoming).split("\n\n");
	const rest = parts.pop() ?? "";
	const events = [];
	for (const frame of parts) {
		const event = eventFromFrame(frame);
		if (event) events.push(event);
	}
	return {
		events,
		rest
	};
}
function readableError(message) {
	const body = message.replace(/^ACP error:\s*/, "");
	if (!body.startsWith("{")) return message;
	try {
		const parsed = JSON.parse(body);
		if (parsed && typeof parsed === "object" && "message" in parsed) {
			const text = parsed.message;
			if (typeof text === "string" && text.trim()) return text.trim();
		}
	} catch {}
	return message;
}
function errorNotice(message) {
	const text = readableError(message);
	const lower = message.toLowerCase();
	if (/auth|not logged|login|unauthor/.test(lower)) return {
		text,
		hint: "Log in with that agent's own CLI, then try again."
	};
	if (/spawn|not found|no such file|enoent/.test(lower)) return {
		text,
		hint: "Install the agent, or switch this card to TUI."
	};
	return {
		text,
		hint: null
	};
}
function postFailure(status) {
	if (status === 502) return "The agent failed to start. Install it, or switch this card to TUI.";
	if (status === 409) return "This card already has a terminal running.";
	if (status === 400) return "That message could not be sent.";
	return `The chat request failed (${status}).`;
}
function failureText(status, body) {
	if (status === 409) return postFailure(409);
	const trimmed = body.trim();
	if (trimmed.startsWith("{")) try {
		const parsed = JSON.parse(trimmed);
		if (typeof parsed.message === "string" && parsed.message.trim()) return parsed.message;
	} catch {}
	if (trimmed) return trimmed;
	return postFailure(status);
}
function settingFailure(status, body) {
	if (status === 409) try {
		const message = JSON.parse(body).message;
		if (typeof message === "string" && message.trim()) return message;
	} catch {}
	return failureText(status, body);
}
async function postMessage(sessionId, text) {
	await postChat(sessionId, "message", { text });
}
async function postStop(sessionId) {
	await postChat(sessionId, "stop");
}
async function postApprove(sessionId, requestId, allow, optionId) {
	await postChat(sessionId, "approve", optionId ? {
		requestId,
		allow,
		optionId
	} : {
		requestId,
		allow
	});
}
async function fetchModels(sessionId) {
	return fetchSelect(sessionId, "models");
}
/** The live agent's session modes (how it asks permission). */
async function fetchModes(sessionId) {
	return fetchSelect(sessionId, "modes");
}
async function fetchSelect(sessionId, action) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`);
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return await res.json();
}
/** Every select the live agent advertises, in its order. Empty until the agent is live. */
async function fetchConfig(sessionId) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/config`);
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return (await res.json()).options;
}
/** Set one option on the live agent; answers the refreshed list. */
async function postConfig(sessionId, configId, value) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/config`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			configId,
			value
		})
	});
	if (!res.ok) throw new ApiError(settingFailure(res.status, await res.text()), res.status);
	return (await res.json()).options;
}
/**
* What an older daemon, which has no `…/chat/config`, can tell: its model and
* mode lists, as the two options they are. Nothing else is known.
*/
function legacyOptions(models, modes) {
	const list = [];
	if (models?.options.length) list.push({
		id: "model",
		name: "Model",
		role: "model",
		current: models.current ?? "",
		options: models.options
	});
	if (modes?.options.length) list.push({
		id: "mode",
		name: "Mode",
		role: "mode",
		current: modes.current ?? "",
		options: modes.options
	});
	return list;
}
/** Start the ACP agent with no prompt so models become available. */
async function ensureChat(sessionId) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/start`, { method: "POST" });
	if (!res.ok && res.status !== 204) throw new ApiError(failureText(res.status, await res.text()), res.status);
}
async function postModel(sessionId, id) {
	return postSelect(sessionId, "model", id);
}
/** Choose a session mode on the live agent. */
async function postMode(sessionId, id) {
	return postSelect(sessionId, "mode", id);
}
async function postSelect(sessionId, action, id) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ id })
	});
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return await res.json();
}
async function fetchApprovals(sessionId) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/approvals`);
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return await res.json();
}
async function postApprovals(sessionId, auto) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/approvals`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ auto })
	});
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return await res.json();
}
async function postChat(sessionId, action, body) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`, {
		method: "POST",
		headers: body === void 0 ? void 0 : { "Content-Type": "application/json" },
		body: body === void 0 ? void 0 : JSON.stringify(body)
	});
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
}
function openChatStream(sessionId, resume, on) {
	const ac = new AbortController();
	let cursor = resume;
	(async () => {
		while (!ac.signal.aborted) {
			try {
				await readChatStream(sessionId, cursor, ac.signal, (event) => {
					if (ac.signal.aborted) return;
					if (event.kind === "reset") {
						cursor = null;
						on.reset(event.n);
						return;
					}
					if (event.kind === "skip") {
						cursor = event.id;
						on.skip?.(event.id);
						return;
					}
					if (event.id) cursor = event.id;
					on.chunk(event.id, event.chunk);
				});
			} catch (e) {
				if (ac.signal.aborted) return;
				const { ApiError } = await __vitePreload(async () => {
					const { ApiError } = await import("./client.Di0TLGK2.js");
					return { ApiError };
				}, __vite__mapDeps([0,1,2,3]));
				on.error?.(e instanceof ApiError ? e.message : "The chat stream stopped.");
			}
			if (ac.signal.aborted) return;
			await wait(1e3, ac.signal);
		}
	})();
	return () => ac.abort();
}
async function readChatStream(sessionId, resume, signal, onEvent) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const query = resume ? `?resume=${encodeURIComponent(resume)}` : "";
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/stream${query}`, {
		headers: { Accept: "text/event-stream" },
		signal
	});
	if (!res.ok) throw new ApiError(postFailure(res.status), res.status);
	if (!res.body) return;
	const reader = res.body.getReader();
	const decoder = new TextDecoder();
	let rest = "";
	try {
		for (;;) {
			const { value, done } = await reader.read();
			if (done) break;
			const fed = feedSse(rest, decoder.decode(value, { stream: true }));
			rest = fed.rest;
			for (const event of fed.events) onEvent(event);
		}
	} finally {
		reader.releaseLock();
	}
}
function wait(ms, signal) {
	return new Promise((resolve) => {
		const timer = setTimeout(resolve, ms);
		signal.addEventListener("abort", () => {
			clearTimeout(timer);
			resolve();
		}, { once: true });
	});
}
function eventFromFrame(frame) {
	let event = "message";
	let id = null;
	for (const line of frame.split("\n")) if (line.startsWith("event:")) event = line.slice(6).trim();
	else if (line.startsWith("id:")) id = line.slice(3).trim() || null;
	if (event === "reset") {
		const n = parseData(frame)?.n;
		return {
			kind: "reset",
			n: typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : 0
		};
	}
	const chunk = chunkFromFrame(frame);
	if (chunk) return {
		kind: "chunk",
		id,
		chunk
	};
	return id ? {
		kind: "skip",
		id
	} : null;
}
function parseData(frame) {
	const data = frame.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).replace(/^ /, ""));
	if (!data.length) return null;
	try {
		return JSON.parse(data.join("\n"));
	} catch {
		return null;
	}
}
function chunkFromFrame(frame) {
	let event = "message";
	const data = [];
	for (const line of frame.split("\n")) {
		if (!line || line.startsWith(":")) continue;
		const colon = line.indexOf(":");
		const field = colon === -1 ? line : line.slice(0, colon);
		const raw = colon === -1 ? "" : line.slice(colon + 1);
		const value = raw.startsWith(" ") ? raw.slice(1) : raw;
		if (field === "event") event = value;
		else if (field === "data") data.push(value);
	}
	if (data.length === 0) return null;
	const raw = data.join("\n");
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return null;
	}
	if (event === "error") {
		const message = messageOf(parsed);
		return message ? {
			type: "error",
			message
		} : null;
	}
	if (!parsed || typeof parsed !== "object") return null;
	const chunk = parsed;
	if (typeof chunk.type !== "string" || !CHUNK_TYPES.has(chunk.type)) return null;
	if (chunk.type === "error") {
		const message = messageOf(parsed);
		return message ? {
			type: "error",
			message
		} : null;
	}
	return chunk;
}
function messageOf(value) {
	if (typeof value === "string" && value.trim()) return value;
	if (!value || typeof value !== "object" || !("message" in value)) return null;
	const message = value.message;
	return typeof message === "string" && message.trim() ? message : null;
}
/** The daemon's path for one elided tool output: the card, and the stand-in's `at`. */
function toolOutputPath(sessionId, at) {
	return `/api/sessions/${encodeURIComponent(sessionId)}/chat/output?at=${encodeURIComponent(at)}`;
}
/** The output fields of an answer: `content` and `rawOutput`, whichever the chunk recorded. */
function toolOutputFields(body) {
	if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("The output answer was not an object.");
	const answer = body;
	const out = {};
	for (const key of ["content", "rawOutput"]) if (answer[key] !== void 0 && answer[key] !== null) out[key] = answer[key];
	return out;
}
/**
* Fetches the output fields a replay left out, by the `at` of a stand-in.
* A failed request throws an `ApiError` carrying the status.
*/
async function fetchToolOutput(sessionId, at, signal) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Di0TLGK2.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(toolOutputPath(sessionId, at), { signal });
	if (!res.ok) throw new ApiError(`The tool output request failed (${res.status}).`, res.status);
	return toolOutputFields(await res.json());
}
// src/app/chat/composer-keys.ts
/**
* Enter sends (or queues while busy); ⌘/Ctrl+Enter steers a busy turn;
* Shift+Enter is a newline. Null leaves the key to the textarea, as for the
* Enter that commits an IME composition (keyCode 229 is how Safari reports it).
*/
function composerKey(e, busy) {
	if (e.key !== "Enter" || e.shiftKey) return null;
	if (e.isComposing || e.keyCode === 229) return null;
	if (busy && (e.metaKey || e.ctrlKey)) return "steer";
	return "send";
}
// src/app/chat/composer.tsx
var _tmpl$$6 = /* @__PURE__ */ template(`<span class=ml-auto>`);
function Composer(props) {
	const [text, setText] = syncSignal("");
	let field;
	const fitField = () => {
		const el = field;
		if (!el) return;
		el.style.height = "auto";
		el.style.height = `${el.scrollHeight}px`;
	};
	createEffect(() => ({
		id: props.sessionId,
		attachImages: props.onAddImages
	}), ({ id, attachImages }) => registerComposer(id, {
		insert: (incoming) => setText((cur) => insertIntoComposer(cur, incoming)),
		focus: () => field?.focus(),
		attachImages
	}));
	createEffect(text, () => queueMicrotask(fitField));
	const take = () => {
		const value = text().trim();
		if (!value && !props.images.length) return null;
		setText("");
		return value;
	};
	const send = () => {
		const value = take();
		if (value !== null) props.onSend(value);
	};
	const steer = () => {
		const value = take();
		if (value !== null) props.onSteer(value);
	};
	const stop = async () => {
		try {
			await postStop(props.sessionId);
			props.onError(null);
		} catch (e) {
			props.onError(e instanceof ApiError ? e.message : "Could not stop the agent.");
		}
	};
	return createComponent(InputGroup, {
		class: "h-auto rounded-xl bg-background dark:bg-background",
		get children() {
			return [
				createComponent(Show, {
					get when() {
						return props.images.length;
					},
					get children() {
						return createComponent(InputGroupAddon, {
							align: "block-start",
							class: "flex-wrap gap-1.5",
							get children() {
								return createComponent(Attachments, {
									get images() {
										return props.images;
									},
									get onRemove() {
										return props.onRemoveImage;
									}
								});
							}
						});
					}
				}),
				createComponent(InputGroupTextarea, {
					ref(r$) {
						var _ref$ = field;
						typeof _ref$ === "function" || Array.isArray(_ref$) ? applyRef(_ref$, r$) : field = r$;
					},
					rows: 1,
					class: "max-h-48 min-h-10 px-3 text-[length:inherit]",
					get placeholder() {
						return props.busy ? "Queue a follow-up, or ⌘Enter to steer" : "Message";
					},
					"aria-label": "Message",
					get value() {
						return text();
					},
					onInput: (e) => {
						setText(e.currentTarget.value);
						fitField();
					},
					onPaste: (e) => {
						const pasted = [...e.clipboardData?.files ?? []].filter(isImageFile);
						if (!pasted.length) return;
						e.preventDefault();
						props.onAddImages(pasted);
					},
					onKeyDown: (e) => {
						const action = composerKey(e, props.busy);
						if (!action) return;
						e.preventDefault();
						if (action === "steer") steer();
						else send();
					}
				}),
				createComponent(InputGroupAddon, {
					align: "block-end",
					class: "gap-1",
					get children() {
						return [
							createComponent(AttachButton, { get onAdd() {
								return props.onAddImages;
							} }),
							createComponent(MicButton, {
								get cardId() {
									return props.sessionId;
								},
								get onError() {
									return props.onError;
								}
							}),
							memo(() => {
								return props.children;
							}),
							getNextElement(_tmpl$$6),
							createComponent(Show, {
								get when() {
									return props.busy;
								},
								get fallback() {
									return createComponent(InputGroupButton, {
										size: "icon-sm",
										variant: "default",
										class: "size-7 rounded-md",
										"aria-label": "Send",
										title: "Send",
										onClick: send,
										get children() {
											return icons.send();
										}
									});
								},
								get children() {
									return createComponent(InputGroupButton, {
										size: "icon-sm",
										variant: "default",
										class: "size-7 rounded-md",
										"aria-label": "Stop",
										title: "Stop",
										onClick: () => void stop(),
										get children() {
											return icons.stop();
										}
									});
								}
							})
						];
					}
				})
			];
		}
	});
}
// src/app/chat/model-brand.ts
var brands = [
	["claude", /claude|sonnet|opus|haiku/],
	["openai", /\b(gpt|openai|codex|o[134]|davinci)\b/],
	["gemini", /\b(gemini|palm)\b/],
	["cursor", /\b(cursor|composer)\b/]
];
function modelBrand(id, name) {
	const text = `${id} ${name}`.toLowerCase();
	for (const [brand, pattern] of brands) if (pattern.test(text)) return brand;
	return null;
}
// src/app/chat/config-roles.ts
/** Each role's option. The daemon tags the role (one option per role), so this only reads it. */
function configRoles(options) {
	const by = (role) => options.find((o) => o.role === role) ?? null;
	return {
		model: by("model"),
		effort: by("effort"),
		speed: by("speed"),
		ultracode: by("ultracode"),
		mode: by("mode")
	};
}
/** The name of an option's current choice; its id when the agent lists no such choice. */
function currentName(option) {
	return option.options.find((c) => c.id === option.current)?.name ?? option.current;
}
/**
* The button's text: the model and its reasoning level ("Opus 5.5 High"). The
* level is left out when it is Claude's `default` sentinel or the agent has
* none. An agent with no model option shows its current mode; one with
* neither has no label.
*/
function triggerLabel(roles) {
	const { model, effort, mode } = roles;
	if (model) {
		const name = currentName(model) || "Model";
		if (!effort || effort.current === "default") return name;
		const level = currentName(effort);
		return level ? `${name} ${level}` : name;
	}
	return mode ? currentName(mode) || null : null;
}
var vendorLabels = {
	claude: "Claude",
	openai: "OpenAI",
	gemini: "Gemini",
	cursor: "Cursor"
};
/**
* The vendor rail: "All", then each vendor `modelBrand` finds in the order the
* models first show it, then "Other" for the models no rule matched. An agent
* whose models span fewer than two vendors has no rail (an empty list); a
* model nothing matched is not a vendor of its own.
*/
function providers(choices) {
	const byBrand = /* @__PURE__ */ new Map();
	const other = [];
	for (const choice of choices) {
		const brand = modelBrand(choice.id, choice.name);
		if (!brand) {
			other.push(choice);
			continue;
		}
		const held = byBrand.get(brand);
		if (held) held.push(choice);
		else byBrand.set(brand, [choice]);
	}
	if (byBrand.size < 2) return [];
	return [
		{
			id: "all",
			label: "All",
			brand: null,
			choices
		},
		...[...byBrand].map(([brand, held]) => ({
			id: brand,
			label: vendorLabels[brand],
			brand,
			choices: held
		})),
		...other.length ? [{
			id: "other",
			label: "Other",
			brand: null,
			choices: other
		}] : []
	];
}
// src/app/chat/mode-icon.ts
var kinds = [
	["shieldOff", /\b(bypass|full|yolo)\b/],
	["bot", /\b(allow|auto|agent|build|code|accept)\b/],
	["map", /\b(plan|read.only|review)\b/],
	["shield", /\b(ask|default|permissions?|confirm)\b/]
];
function modeIcon(id, name) {
	const text = `${id} ${name}`.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
	for (const [icon, pattern] of kinds) if (pattern.test(text)) return icon;
	return "neutral";
}
// src/app/chat/model-search.ts
function searchChoices(options, query) {
	const q = query.trim().toLowerCase();
	if (!q) return options;
	return options.filter((o) => o.name.toLowerCase().includes(q) || o.id.toLowerCase().includes(q));
}
// src/app/chat/model-popover.tsx
var _tmpl$$5 = /* @__PURE__ */ template(`<label class="flex cursor-pointer items-center justify-between gap-3 text-xs"><span>Allow all permission requests</span><!$><!/>`);
var _tmpl$2$2 = /* @__PURE__ */ template(`<p class="text-xs text-muted-foreground">`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<span class=truncate>`);
var _tmpl$4 = /* @__PURE__ */ template(`<div><div class="flex min-w-0 flex-row-reverse"><!$><!/><!$><!/></div><!$><!/>`);
var _tmpl$5 = /* @__PURE__ */ template(`<div><!$><!/><!$><!/><!$><!/>`);
var _tmpl$6 = /* @__PURE__ */ template(`<span class="flex min-w-0 flex-1 flex-col"><span class=truncate></span><!$><!/>`);
var _tmpl$7 = /* @__PURE__ */ template(`<span class="truncate text-xs text-muted-foreground">`);
var _tmpl$8 = /* @__PURE__ */ template(`<fieldset aria-label=Vendor class="m-0 flex w-11 min-w-0 shrink-0 flex-col items-center gap-1 border-0 p-1.5 pt-2.5">`);
var _tmpl$9 = /* @__PURE__ */ template(`<span class=text-xs>All`);
var _tmpl$10 = /* @__PURE__ */ template(`<div><h3 class="flex items-baseline justify-between gap-2 px-1 text-xs"><span class=font-medium>Reasoning</span><span class="truncate text-muted-foreground"></span></h3><!$><!/>`);
var _tmpl$11 = /* @__PURE__ */ template(`<label class="inline-flex cursor-pointer items-center gap-2 text-xs"><!$><!/><span>`);
/** The agent's options for the card, once it is live, and the way to change one. */
function agentOptions(props) {
	const [options, setOptions] = syncSignal([]);
	const [pending, setPending] = syncSignal(false);
	let legacy = false;
	const load = async (id) => {
		try {
			let next;
			try {
				next = await fetchConfig(id);
				legacy = false;
			} catch (e) {
				if (!(e instanceof ApiError) || e.status !== 404) throw e;
				legacy = true;
				const [models, modes] = await Promise.all([fetchModels(id).catch(() => null), fetchModes(id).catch(() => null)]);
				next = legacyOptions(models, modes);
			}
			if (!next.length) return false;
			setOptions(next);
			return true;
		} catch {
			return false;
		}
	};
	createEffect(() => ({
		id: props.sessionId,
		active: props.active
	}), ({ id, active }) => {
		if (!active || options().length) return;
		let tries = 0;
		let done = false;
		let cancelled = false;
		const tick = () => {
			if (done || cancelled) return;
			load(id).then((ok) => {
				if (ok) done = true;
			});
		};
		ensureChat(id).catch(() => {}).finally(() => {
			if (!cancelled) tick();
		});
		const iv = window.setInterval(() => {
			tries += 1;
			if (done || cancelled || tries > 40) {
				window.clearInterval(iv);
				return;
			}
			tick();
		}, 500);
		return () => {
			cancelled = true;
			done = true;
			window.clearInterval(iv);
		};
	});
	createEffect(() => ({
		busy: props.busy,
		ended: props.ended,
		id: props.sessionId
	}), ({ id }) => void load(id));
	const [target, setTarget] = syncSignal(null);
	let queued = null;
	const choose = async (option, value) => {
		if (props.busy || value === option.current) return;
		if (pending()) {
			queued = {
				id: option.id,
				value
			};
			setTarget(queued);
			return;
		}
		setPending(true);
		setTarget({
			id: option.id,
			value
		});
		try {
			if (legacy && option.role === "mode") {
				const next = await postMode(props.sessionId, value);
				setOptions((all) => [...all.filter((o) => o.role !== "mode"), ...legacyOptions(null, next)]);
			} else if (legacy) {
				const next = await postModel(props.sessionId, value);
				setOptions((all) => [...legacyOptions(next, null), ...all.filter((o) => o.role !== "model")]);
			} else setOptions(await postConfig(props.sessionId, option.id, value));
			props.onError(null);
		} catch (e) {
			queued = null;
			props.onError(e instanceof ApiError ? e.message : `Could not change the ${option.name.toLowerCase()}.`);
		} finally {
			setPending(false);
			const next = queued;
			queued = null;
			setTarget(null);
			const again = next && options().find((o) => o.id === next.id);
			if (next && again) choose(again, next.value);
		}
	};
	return {
		options,
		pending,
		target,
		choose
	};
}
/** Allow all: the card's flag that answers permission requests as allow. It is the daemon's, not the agent's, so a turn does not lock it. */
function allowAll(props) {
	const [auto, setAuto] = syncSignal(false);
	const [pending, setPending] = syncSignal(false);
	let latest = 0;
	const load = (id) => {
		const mine = ++latest;
		fetchApprovals(id).then((next) => {
			if (mine === latest && id === props.sessionId) setAuto(next.auto);
		}).catch(() => {});
	};
	const set = async (on) => {
		if (pending() || on === auto()) return;
		setPending(true);
		latest += 1;
		try {
			const next = await postApprovals(props.sessionId, on);
			latest += 1;
			setAuto(next.auto);
			props.onError(null);
		} catch (e) {
			props.onError(e instanceof ApiError ? e.message : "Could not change the Allow all setting.");
		} finally {
			setPending(false);
		}
	};
	return {
		auto,
		pending,
		load,
		set
	};
}
var WAIT = "Wait for the current turn to finish";
/** A mode's icon, named in `data-icon`; no current mode wears the neutral one. */
function modeMark(choice) {
	const name = choice ? modeIcon(choice.id, choice.name) : "neutral";
	const svg = (name === "neutral" ? icons.circleDashed : icons[name])();
	svg.dataset.icon = name;
	return svg;
}
/** Whether a media query matches, kept current while the component lives. */
function matches(query) {
	const [on, setOn] = syncSignal(query.matches);
	const sync = () => setOn(query.matches);
	query.addEventListener("change", sync);
	onCleanup(() => query.removeEventListener("change", sync));
	return on;
}
/** The composer's settings button, and the dialog behind it. */
function ModelPopover(props) {
	const isNarrow = matches(narrow);
	const isPhone = matches(phone);
	const agent = agentOptions(props);
	const approvals = allowAll(props);
	const [open, setOpen] = syncSignal(false);
	const [permissionsOpen, setPermissionsOpen] = syncSignal(false);
	const [query, setQuery] = syncSignal("");
	const [vendor, setVendor] = syncSignal("all");
	const roles = () => configRoles(agent.options());
	const agentMark = () => providerIcon(props.agentCommand?.trim() || "agent");
	const brandMark = (brand) => {
		switch (brand) {
			case "claude": return icons.claude();
			case "openai": return icons.openai();
			case "gemini": return icons.gemini();
			case "cursor": return icons.cursor();
			default: return agentMark()();
		}
	};
	const mark = (choice) => brandMark(choice && modelBrand(choice.id, choice.name));
	const pick = (id) => {
		const model = roles().model;
		setOpen(false);
		if (model) agent.choose(model, id);
	};
	const wait = () => props.busy ? WAIT : void 0;
	createEffect(() => ({
		id: props.sessionId,
		busy: props.busy
	}), ({ id }) => approvals.load(id));
	const model = () => roles().model;
	const rail = () => roles().model ? providers(model().options) : [];
	const active = () => rail().find((p) => p.id === vendor()) ?? rail()[0];
	const shown = () => active()?.choices ?? model().options;
	const current = () => {
		const m = roles().model;
		return m?.options.find((o) => o.id === m.current) ?? null;
	};
	/** The switch for Allow all, in the Permissions popover or, with no mode, in the bar. */
	const allowAllSwitch = () => (() => {
		var _el$ = getNextElement(_tmpl$$5);
		var _el$3 = _el$.firstChild.nextSibling;
		var [_el$4, _el$5] = getNextMarker(_el$3.nextSibling);
		insert(_el$, createComponent(Switch$1, {
			size: "sm",
			"aria-label": "Allow all permission requests",
			get disabled() {
				return approvals.pending();
			},
			get checked() {
				return approvals.auto();
			},
			onCheckedChange: (on) => void approvals.set(on)
		}), _el$4, _el$5);
		effect(() => approvals.auto() ? "Permission requests are approved automatically" : "Permission requests wait for you in the chat", (_v$) => {
			setAttribute(_el$, "title", _v$);
		});
		return _el$;
	})();
	/** The Permissions button, and the popover of the modes and Allow all behind it. */
	const permissions = (mode) => {
		const currentMode = () => mode().options.find((o) => o.id === mode().current) ?? null;
		const shown = () => agent.target()?.id === mode().id ? agent.target()?.value : mode().current;
		const caption = () => mode().options.find((o) => o.id === shown())?.description;
		const captionId = () => `permissions-caption-${props.sessionId}`;
		return createComponent(Popover, {
			get open() {
				return permissionsOpen();
			},
			onOpenChange: (next) => setPermissionsOpen(next),
			get children() {
				return [createComponent(PopoverTrigger, { render: (trigger) => createComponent(InputGroupButton, merge(trigger, {
					size: "sm",
					variant: "ghost",
					class: "ml-auto rounded-md",
					"aria-label": "Permissions",
					get children() {
						return [memo(() => {
							return modeMark(currentMode());
						}), (() => {
							var _el$7 = getNextElement(_tmpl$3$1);
							insert(_el$7, scope(() => {
								return currentMode()?.name ?? mode().current;
							}));
							return _el$7;
						})()];
					}
				})) }), createComponent(PopoverContent, {
					"aria-label": "Permissions",
					side: "top",
					align: "end",
					class: "w-80 gap-3",
					get children() {
						return [
							createComponent(PopoverTitle, {
								class: "text-sm",
								children: "Permissions"
							}),
							createComponent(SegmentedControl, {
								"aria-label": "Mode",
								get "aria-describedby"() {
									return memo(() => {
										return !!caption();
									})() ? captionId() : void 0;
								},
								orientation: "vertical",
								get title() {
									return wait();
								},
								get disabled() {
									return props.busy;
								},
								get value() {
									return shown();
								},
								onValueChange: (value) => {
									if (value) agent.choose(mode(), value);
								},
								get children() {
									return createComponent(For, {
										get each() {
											return mode().options;
										},
										keyed: (choice) => choice.id,
										children: (choice) => createComponent(SegmentedControlItem, {
											get value() {
												return choice().id;
											},
											class: "justify-start gap-1.5 text-left",
											get children() {
												return [memo(() => {
													return modeMark(choice());
												}), (() => {
													var _el$8 = getNextElement(_tmpl$3$1);
													insert(_el$8, scope(() => {
														return choice().name;
													}));
													return _el$8;
												})()];
											}
										})
									});
								}
							}),
							createComponent(Show, {
								get when() {
									return caption();
								},
								get children() {
									var _el$6 = getNextElement(_tmpl$2$2);
									insert(_el$6, scope(() => {
										return caption();
									}));
									effect(() => captionId(), (_v$) => {
										setAttribute(_el$6, "id", _v$);
									});
									return _el$6;
								}
							}),
							memo(() => {
								return allowAllSwitch();
							})
						];
					}
				})];
			}
		});
	};
	return createComponent(Popover, {
		get open() {
			return open();
		},
		onOpenChange: (next) => {
			if (next) {
				setQuery("");
				setVendor("all");
			} else setPermissionsOpen(false);
			setOpen(next);
		},
		get children() {
			return [createComponent(PopoverTrigger, { render: (trigger) => createComponent(InputGroupButton, merge(trigger, {
				size: "sm",
				variant: "ghost",
				class: "rounded-md",
				get "aria-label"() {
					return roles().model ? "Model" : "Permissions";
				},
				get title() {
					return roles().model ? "Model" : "Permissions";
				},
				get "data-auto"() {
					return approvals.auto() ? "true" : void 0;
				},
				get children() {
					return [
						memo(() => {
							return memo(() => {
								return !!roles().model;
							})() ? mark(current()) : agentMark()();
						}),
						(() => {
							var _el$30 = getNextElement(_tmpl$3$1);
							insert(_el$30, scope(() => {
								return triggerLabel(roles()) ?? "Permissions";
							}));
							return _el$30;
						})(),
						createComponent(Show, {
							get when() {
								return approvals.auto();
							},
							get children() {
								return (() => {
									const svg = icons.shieldOff();
									svg.dataset.icon = "shieldOff";
									return svg;
								})();
							}
						}),
						memo(() => {
							return icons.chevronDown();
						})
					];
				}
			})) }), createComponent(PopoverContent, {
				get "aria-label"() {
					return roles().model ? "Model" : "Settings";
				},
				side: "top",
				align: "start",
				get initialFocus() {
					return memo(() => {
						return !!isPhone();
					})() ? "content" : roles().model ? "input" : "auto";
				},
				get "class"() {
					return `max-w-[calc(100vw-1rem)] gap-0 p-0 ${isNarrow() ? "w-[calc(100vw-1rem)]" : "w-auto"}`;
				},
				get children() {
					return [createComponent(Show, {
						get when() {
							return roles().model;
						},
						get children() {
							var _el$9 = getNextElement(_tmpl$4);
							var _el$10 = _el$9.firstChild;
							var _el$11 = _el$10.firstChild;
							var [_el$12, _el$13] = getNextMarker(_el$11.nextSibling);
							var _el$14 = _el$12.nextSibling;
							var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
							var _el$17 = _el$10.nextSibling;
							var [_el$18, _el$19] = getNextMarker(_el$17.nextSibling);
							insert(_el$10, (() => {
								var _ref$ = listen("keydown", (e) => {
									if (e.key !== "Escape" || e.isComposing) return;
									e.preventDefault();
									e.stopPropagation();
									setOpen(false);
								}, { capture: true });
								return createComponent(Command, {
									get "class"() {
										return `min-w-0 shrink ${isNarrow() ? "flex-1" : "w-64"}`;
									},
									filter: false,
									get query() {
										return query();
									},
									onQueryChange: (next) => setQuery(next),
									get defaultValue() {
										return model().current;
									},
									onAction: (id) => pick(id),
									ref(r$) {
										(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
									},
									get children() {
										return [
											createComponent(CommandInput, {
												"aria-label": "Search models",
												placeholder: "Search models",
												autocomplete: "off",
												spellcheck: "false"
											}),
											createComponent(CommandEmpty, {
												class: "py-4",
												children: "No matches"
											}),
											createComponent(CommandList, {
												class: "max-h-64 p-1",
												get children() {
													return createComponent(For, {
														get each() {
															return searchChoices(shown(), query());
														},
														children: (opt) => createComponent(CommandItem, {
															get value() {
																return opt.id;
															},
															get label() {
																return opt.name;
															},
															get disabled() {
																return props.busy;
															},
															get title() {
																return wait();
															},
															get "aria-current"() {
																return opt.id === model().current ? "true" : void 0;
															},
															get children() {
																return [
																	memo(() => {
																		return mark(opt);
																	}),
																	(() => {
																		var _el$31 = getNextElement(_tmpl$6);
																		var _el$32 = _el$31.firstChild;
																		var _el$33 = _el$32.nextSibling;
																		var [_el$34, _el$35] = getNextMarker(_el$33.nextSibling);
																		insert(_el$32, scope(() => {
																			return opt.name;
																		}));
																		insert(_el$31, scope((() => {
																			var _c$2 = memo(() => {
																				return !!opt.description;
																			});
																			return () => {
																				return _c$2() ? (() => {
																					var _el$36 = getNextElement(_tmpl$7);
																					insert(_el$36, scope(() => {
																						return opt.description;
																					}));
																					return _el$36;
																				})() : void 0;
																			};
																		})()), _el$34, _el$35);
																		return _el$31;
																	})(),
																	createComponent(Show, {
																		get when() {
																			return opt.id === model().current;
																		},
																		get children() {
																			return icons.check();
																		}
																	})
																];
															}
														})
													});
												}
											})
										];
									}
								});
							})(), _el$12, _el$13);
							insert(_el$10, scope((() => {
								var _c$ = memo(() => {
									return !!rail().length;
								});
								return () => {
									return _c$() ? (() => {
										var _el$37 = getNextElement(_tmpl$8);
										insert(_el$37, createComponent(For, {
											get each() {
												return rail();
											},
											children: (entry) => createComponent(Button, {
												type: "button",
												variant: "ghost",
												size: "icon-sm",
												get "aria-label"() {
													return entry.label;
												},
												get title() {
													return entry.label;
												},
												get "aria-pressed"() {
													return entry.id === active()?.id ? "true" : "false";
												},
												class: "aria-pressed:bg-foreground/10 aria-pressed:text-foreground",
												onMouseDown: (e) => e.preventDefault(),
												onClick: () => {
													setVendor(entry.id);
												},
												get children() {
													return createComponent(Show, {
														get when() {
															return entry.id !== "all";
														},
														get fallback() {
															return getNextElement(_tmpl$9);
														},
														get children() {
															return brandMark(entry.brand);
														}
													});
												}
											})
										}));
										return _el$37;
									})() : void 0;
								};
							})()), _el$15, _el$16);
							insert(_el$9, createComponent(Show, {
								get when() {
									return roles().effort;
								},
								children: (effort) => (() => {
									var _el$39 = getNextElement(_tmpl$10);
									var _el$40 = _el$39.firstChild;
									var _el$42 = _el$40.firstChild.nextSibling;
									var _el$43 = _el$40.nextSibling;
									var [_el$44, _el$45] = getNextMarker(_el$43.nextSibling);
									insert(_el$42, scope(() => {
										return current()?.name ?? model().current;
									}));
									insert(_el$39, createComponent(SegmentedControl, {
										"aria-label": "Reasoning",
										get orientation() {
											return isNarrow() ? "horizontal" : "vertical";
										},
										get title() {
											return wait();
										},
										get disabled() {
											return props.busy;
										},
										get value() {
											return memo(() => {
												return agent.target()?.id === effort().id;
											})() ? agent.target()?.value : effort().current;
										},
										onValueChange: (value) => {
											if (value) agent.choose(effort(), value);
										},
										get children() {
											return createComponent(For, {
												get each() {
													return effort().options;
												},
												keyed: (level) => level.id,
												children: (level) => createComponent(SegmentedControlItem, {
													get value() {
														return level().id;
													},
													get "class"() {
														return isNarrow() ? "min-w-0 flex-1" : "justify-start text-left";
													},
													get children() {
														var _el$46 = getNextElement(_tmpl$3$1);
														insert(_el$46, scope(() => {
															return level().name;
														}));
														return _el$46;
													}
												})
											});
										}
									}), _el$44, _el$45);
									effect(() => `flex shrink-0 flex-col gap-2 p-2 ${isNarrow() ? "border-t" : "w-40 border-l"}`, (_v$, _$p) => {
										className(_el$39, _v$, _$p);
									});
									return _el$39;
								})()
							}), _el$18, _el$19);
							effect(() => `flex min-h-0 ${isNarrow() ? "flex-col" : ""}`, (_v$, _$p) => {
								className(_el$9, _v$, _$p);
							});
							return _el$9;
						}
					}), (() => {
						var _el$20 = getNextElement(_tmpl$5);
						var _el$21 = _el$20.firstChild;
						var [_el$22, _el$23] = getNextMarker(_el$21.nextSibling);
						var _el$24 = _el$22.nextSibling;
						var [_el$25, _el$26] = getNextMarker(_el$24.nextSibling);
						var _el$27 = _el$25.nextSibling;
						var [_el$28, _el$29] = getNextMarker(_el$27.nextSibling);
						insert(_el$20, createComponent(Show, {
							get when() {
								return roles().speed;
							},
							children: (speed) => createComponent(SegmentedControl, {
								"aria-label": "Speed",
								get title() {
									return wait() ?? speed().description;
								},
								get disabled() {
									return props.busy;
								},
								get value() {
									return memo(() => {
										return agent.target()?.id === speed().id;
									})() ? agent.target()?.value : speed().current;
								},
								onValueChange: (value) => {
									if (value) agent.choose(speed(), value);
								},
								get children() {
									return [createComponent(SegmentedControlItem, {
										value: "off",
										class: "px-4",
										children: "Standard"
									}), createComponent(SegmentedControlItem, {
										value: "on",
										class: "px-4",
										children: "Fast"
									})];
								}
							})
						}), _el$22, _el$23);
						insert(_el$20, createComponent(Show, {
							get when() {
								return roles().ultracode;
							},
							children: (ultracode) => (() => {
								var _el$47 = getNextElement(_tmpl$11);
								var _el$48 = _el$47.firstChild;
								var [_el$49, _el$50] = getNextMarker(_el$48.nextSibling);
								var _el$51 = _el$49.nextSibling;
								insert(_el$47, createComponent(Switch$1, {
									size: "sm",
									get "aria-label"() {
										return ultracode().name;
									},
									get title() {
										return wait() ?? ultracode().description;
									},
									get disabled() {
										return props.busy;
									},
									get checked() {
										return (agent.target()?.id === ultracode().id ? agent.target()?.value : ultracode().current) === "on";
									},
									onCheckedChange: (on) => void agent.choose(ultracode(), on ? "on" : "off")
								}), _el$49, _el$50);
								insert(_el$51, scope(() => {
									return ultracode().name;
								}));
								effect(() => wait() ?? ultracode().description, (_v$) => {
									setAttribute(_el$47, "title", _v$);
								});
								return _el$47;
							})()
						}), _el$25, _el$26);
						insert(_el$20, createComponent(Show, {
							get when() {
								return roles().mode;
							},
							get fallback() {
								return allowAllSwitch();
							},
							children: (mode) => permissions(mode)
						}), _el$28, _el$29);
						effect(() => `flex flex-wrap items-center gap-x-4 gap-y-2 p-2 ${roles().model ? "border-t" : ""}`, (_v$, _$p) => {
							className(_el$20, _v$, _$p);
						});
						return _el$20;
					})()];
				}
			})];
		}
	});
}
// src/app/chat/optimistic.ts
function loading(turn, pending) {
	return pending.length > 0 || turn.open && !turn.sawAgent;
}
function takePending(pending, text) {
	const i = pending.indexOf(text);
	if (i < 0) return pending;
	return pending.filter((_, j) => j !== i);
}
// src/app/chat/tool.ts
function toolCallId(tool) {
	const id = field(tool, "toolCallId") ?? field(tool, "tool_call_id");
	return id?.trim() ? id : null;
}
function mergeToolCall(base, patch) {
	if (!isRecord(base)) return patch ?? base;
	if (!isRecord(patch)) return base;
	const out = { ...base };
	for (const [key, value] of Object.entries(patch)) {
		if (value === void 0 || value === null) continue;
		if (key === "title" && typeof value === "string" && !value.trim()) continue;
		out[key] = value;
	}
	return out;
}
/** A call's status for its row, `in_progress` read as `in progress`; null when it has none. */
function toolStatus(tool) {
	const status = field(tool, "status")?.trim();
	return status ? status.replace("_", " ") : null;
}
/**
* A folded run of calls: running while any call is pending or in progress,
* so a collapsed group still shows work happening; once none is, error if
* one failed.
*/
function toolGroupStatus(tools) {
	const statuses = tools.map(toolStatus);
	if (statuses.some((s) => s === "pending" || s === "in progress")) return "running";
	return statuses.includes("failed") ? "error" : void 0;
}
function toolSummary(tool) {
	const name = field(tool, "name")?.trim();
	if (name) return name;
	const title = field(tool, "title")?.trim();
	const command = toolCommand(tool);
	if (title && title !== command && !title.includes(" ")) return title;
	if (title && !command) return title;
	const kind = field(tool, "kind")?.trim();
	if (kind) return kind;
	return "Tool";
}
/** The row's body: command, cwd, then the output text; `note` ("Loading output…") goes last. */
function toolDetail(tool, note) {
	const parts = [];
	const command = toolCommand(tool);
	if (command) parts.push(command);
	const cwd = toolCwd(tool);
	if (cwd) parts.push(`cwd: ${cwd}`);
	const output = outputText(tool);
	if (output) parts.push(output);
	if (note) parts.push(note);
	return parts.join("\n\n");
}
/** Whether the row opens: it has something to show, or output still to fetch. */
function toolOpenable(tool) {
	return !!toolDetail(tool) || standInAts(tool).length > 0;
}
var OUTPUT_KEYS = ["content", "rawOutput"];
/**
* What the daemon puts in place of a tool output field it did not send:
* `{"tabsh_elided": {"at": "<epoch>:<n>"}}`. Returns its `at`, or null for
* anything else (an object with other keys, or an `at` that isn't text).
*/
function elidedAt(value) {
	if (!isRecord(value)) return null;
	const keys = Object.keys(value);
	if (keys.length !== 1 || keys[0] !== "tabsh_elided") return null;
	const inner = value.tabsh_elided;
	if (!isRecord(inner) || Object.keys(inner).length !== 1) return null;
	return typeof inner.at === "string" && inner.at ? inner.at : null;
}
/** Each distinct `at` among the row's stand-ins, in field order. */
function standInAts(tool) {
	if (!isRecord(tool)) return [];
	const ats = OUTPUT_KEYS.map((key) => elidedAt(tool[key])).filter((at) => at !== null);
	return [...new Set(ats)];
}
/**
* What the page keeps of an answer from the daemon: the text each field shows,
* by the row's own output rule. Anything with no text (a diff, an object)
* is not kept.
*/
function keepText(fields) {
	const kept = {};
	const content = outputText({ content: fields.content });
	if (content) kept.content = content;
	const rawOutput = field(fields, "rawOutput");
	if (rawOutput) kept.rawOutput = rawOutput;
	return kept;
}
/**
* The row with each stand-in replaced by the text kept for its `at`: the field
* it recorded, or none. A stand-in with nothing kept yet stays. A field that is
* already inline is left alone.
*/
function fillStandIns(tool, kept) {
	if (!isRecord(tool)) return tool;
	const out = { ...tool };
	for (const key of OUTPUT_KEYS) {
		const at = elidedAt(tool[key]);
		if (at === null || !(at in kept)) continue;
		const text = kept[at][key];
		if (text === void 0) delete out[key];
		else out[key] = key === "content" ? [{
			type: "content",
			content: {
				type: "text",
				text
			}
		}] : text;
	}
	return out;
}
function toolCommand(tool) {
	const raw = fieldObj(tool, "rawInput") ?? fieldObj(tool, "input");
	return (field(raw, "command") ?? field(raw, "cmd"))?.trim() || null;
}
function toolCwd(tool) {
	return field(fieldObj(tool, "rawInput") ?? fieldObj(tool, "input"), "cwd")?.trim() || null;
}
/**
* The text a row shows as its output: `rawOutput` if it is a non-empty
* string, else the text items of `content` joined by newlines. A stand-in is
* neither a string nor an array, so it reads as no output.
*/
function outputText(tool) {
	const rawOut = field(tool, "rawOutput");
	if (rawOut) return rawOut;
	const content = isRecord(tool) ? tool.content : null;
	if (!Array.isArray(content)) return null;
	const texts = [];
	for (const item of content) {
		if (!isRecord(item)) continue;
		const text = field(isRecord(item.content) ? item.content : item, "text");
		if (text) texts.push(text);
	}
	return texts.length ? texts.join("\n") : null;
}
function isRecord(value) {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
function field(value, key) {
	if (!isRecord(value)) return null;
	const v = value[key];
	return typeof v === "string" ? v : null;
}
function fieldObj(value, key) {
	if (!isRecord(value)) return null;
	const v = value[key];
	return isRecord(v) ? v : null;
}
/**
* 404 and 410 mean the card, the position or the epoch is gone, so asking again
* would only fail again. Anything else (the network, the daemon, 401, a 5xx) may
* pass, so the user may retry.
*/
function outputFailure(error) {
	const status = isRecord(error) ? error.status : void 0;
	return status === 404 || status === 410 ? "gone" : "failed";
}
var OUTPUT_FAILED = "Couldn't load output.";
var OUTPUT_GONE = "This output is no longer available.";
/**
* What an open row says about the stand-ins it still holds: a failure to retry
* (and which positions Retry asks for), else a gone output with nothing to
* retry, else null.
*/
function failureNote(ats, failures) {
	const own = (at) => Object.hasOwn(failures, at) ? failures[at] : void 0;
	const retry = ats.filter((at) => own(at) === "failed");
	if (retry.length > 0) return {
		note: OUTPUT_FAILED,
		retry
	};
	if (ats.some((at) => own(at) === "gone")) return {
		note: OUTPUT_GONE,
		retry: []
	};
	return null;
}
// src/app/chat/outputs.ts
function createToolOutputs(load, store, failures) {
	const inflight = /* @__PURE__ */ new Map();
	const has = (map, at) => Object.hasOwn(map, at);
	function send(at) {
		const controller = new AbortController();
		inflight.set(at, controller);
		const mine = () => inflight.get(at) === controller;
		load(at, controller.signal).then((fields) => {
			if (!mine()) return;
			inflight.delete(at);
			store.set({
				...store.get(),
				[at]: keepText(fields)
			});
		}, (error) => {
			if (!mine()) return;
			inflight.delete(at);
			failures.set({
				...failures.get(),
				[at]: outputFailure(error)
			});
		});
	}
	return {
		ask(at) {
			if (inflight.has(at) || has(store.get(), at) || has(failures.get(), at)) return;
			send(at);
		},
		retry(at) {
			if (inflight.has(at) || failures.get()[at] !== "failed") return;
			const { [at]: _, ...rest } = failures.get();
			failures.set(rest);
			send(at);
		},
		release(at) {
			inflight.get(at)?.abort();
			inflight.delete(at);
		},
		clear() {
			for (const controller of inflight.values()) controller.abort();
			inflight.clear();
			store.set({});
			failures.set({});
		},
		failed: () => failures.get()
	};
}
// src/app/kit/alert.tsx
var _tmpl$$4 = /* @__PURE__ */ template(`<div>`);
var alertVariants = cva("relative grid w-full min-w-0 grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-3.5 py-3 text-sm has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-2.5 [&>svg]:pointer-events-none [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current", {
	variants: { variant: {
		default: "border-border bg-card text-card-foreground",
		destructive: "border-destructive/30 bg-destructive/10 text-destructive dark:bg-destructive/15 *:data-[slot=alert-description]:text-muted-foreground"
	} },
	defaultVariants: { variant: "default" }
});
function Alert(props) {
	const rest = omit(props, "class", "variant");
	var _el$ = getNextElement(_tmpl$$4);
	spread(_el$, [rest, {
		"data-slot": "alert",
		role: "alert",
		get "class"() {
			return cn(alertVariants({ variant: props.variant }), props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$;
}
function AlertTitle(props) {
	const rest = omit(props, "class");
	var _el$2 = getNextElement(_tmpl$$4);
	spread(_el$2, [rest, {
		"data-slot": "alert-title",
		get "class"() {
			return cn("col-start-2 min-h-4 font-medium wrap-anywhere", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$2;
}
function AlertDescription(props) {
	const rest = omit(props, "class");
	var _el$3 = getNextElement(_tmpl$$4);
	spread(_el$3, [rest, {
		"data-slot": "alert-description",
		get "class"() {
			return cn("col-start-2 text-sm text-muted-foreground wrap-anywhere [&_p]:leading-relaxed", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$3;
}
// src/app/kit/bubble.tsx
var _tmpl$$3 = /* @__PURE__ */ template(`<div>`);
var bubbleVariants = cva("max-w-[80%] gap-1 group-data-[align=end]/message:self-end data-[align=end]:self-end data-[variant=ghost]:max-w-full group/bubble relative flex w-fit min-w-0 flex-col", {
	variants: { variant: {
		default: "*:data-[slot=bubble-content]:bg-primary *:data-[slot=bubble-content]:text-primary-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-primary/80",
		secondary: "*:data-[slot=bubble-content]:bg-secondary *:data-[slot=bubble-content]:text-secondary-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]",
		muted: "*:data-[slot=bubble-content]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)]",
		tinted: "*:data-[slot=bubble-content]:bg-[oklch(from_var(--primary)_0.93_calc(c*0.4)_h)] *:data-[slot=bubble-content]:text-foreground dark:*:data-[slot=bubble-content]:bg-[oklch(from_var(--primary)_0.3_calc(c*0.4)_h)] [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[oklch(from_var(--primary)_0.88_calc(c*0.5)_h)] dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-[oklch(from_var(--primary)_0.35_calc(c*0.5)_h)]",
		outline: "*:data-[slot=bubble-content]:border-border *:data-[slot=bubble-content]:bg-background [&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:text-foreground dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-input/30",
		ghost: "border-none *:data-[slot=bubble-content]:rounded-none *:data-[slot=bubble-content]:bg-transparent *:data-[slot=bubble-content]:p-0 [&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:text-foreground dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted/50",
		destructive: "*:data-[slot=bubble-content]:bg-destructive/10 *:data-[slot=bubble-content]:text-destructive dark:*:data-[slot=bubble-content]:bg-destructive/20 [&>[data-slot=bubble-content]:is(button,a):hover]:bg-destructive/20 dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-destructive/30"
	} },
	defaultVariants: { variant: "default" }
});
cva("shrink-0 gap-1 rounded-full bg-muted px-1.5 py-0.5 text-sm ring-3 ring-card has-[button]:p-0 absolute z-10 flex w-fit items-center justify-center", {
	variants: {
		side: {
			top: "top-0 -translate-y-3/4",
			bottom: "bottom-0 translate-y-3/4"
		},
		align: {
			start: "left-3",
			end: "right-3"
		}
	},
	defaultVariants: {
		side: "bottom",
		align: "end"
	}
});
function Bubble(props) {
	const rest = omit(props, "class", "align", "variant");
	var _el$2 = getNextElement(_tmpl$$3);
	spread(_el$2, [rest, {
		"data-slot": "bubble",
		get "data-align"() {
			return props.align ?? "start";
		},
		get "data-variant"() {
			return props.variant ?? "default";
		},
		get "class"() {
			return cn(bubbleVariants({ variant: props.variant ?? "default" }), props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$2;
}
function BubbleContent(props) {
	const Comp = dynamic(() => props.render ?? "div", { static: isStatic(props, "render") });
	const rest = omit(props, "class", "render");
	return createComponent(Comp, merge({
		"data-slot": "bubble-content",
		get "class"() {
			return cn("rounded-xl border border-transparent px-3 py-2 text-sm leading-relaxed group-data-[align=end]/bubble:self-end [button,a]:outline-none [button,a]:focus-visible:border-ring [button,a]:focus-visible:ring-3 [button,a]:focus-visible:ring-ring/50 w-fit max-w-full min-w-0 overflow-hidden wrap-break-word", props.class);
		}
	}, rest));
}
// src/app/kit/message.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<div>`);
function Message(props) {
	const rest = omit(props, "class", "align");
	var _el$2 = getNextElement(_tmpl$$2);
	spread(_el$2, [rest, {
		"data-slot": "message",
		get "data-align"() {
			return props.align ?? "start";
		},
		get "class"() {
			return cn("gap-2 text-sm group/message relative flex w-full min-w-0 data-[align=end]:flex-row-reverse has-data-[slot=message-footer]:[--message-avatar-y:calc(var(--spacing)*-8)] has-data-[variant=ghost]:[--message-meta-px:0]", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$2;
}
function MessageContent(props) {
	var _el$4 = getNextElement(_tmpl$$2);
	spread(_el$4, [props, {
		"data-slot": "message-content",
		get "class"() {
			return cn("gap-2.5 group-data-[align=end]/message:*:data-slot:self-end flex w-full min-w-0 flex-col wrap-break-word", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$4;
}
function MessageFooter(props) {
	var _el$6 = getNextElement(_tmpl$$2);
	spread(_el$6, [props, {
		"data-slot": "message-footer",
		get "class"() {
			return cn("px-[var(--message-meta-px,calc(var(--spacing)*3))] text-xs font-medium text-muted-foreground flex max-w-full min-w-0 items-center group-data-[align=end]/message:justify-end", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$6;
}
// src/app/chat/copy.ts
function replyText(lines) {
	return lines.filter((line) => line.chunk.type === "text_delta" && line.text.trim()).map((line) => line.text.replace(/^(\s*\n)+/, "").trimEnd()).join("\n\n");
}
// src/app/chat/reasoning.ts
function stepThoughts(thoughts, chunk) {
	if (chunk.type === "user_text") return thoughts.concat("");
	if (chunk.type !== "thought_delta" || !chunk.text) return thoughts;
	const next = thoughts.slice();
	next[next.length - 1] += chunk.text;
	return next;
}
// src/app/chat/turn.ts
function emptyTurn() {
	return {
		open: false,
		sawAgent: false,
		thoughts: [""],
		ended: 0
	};
}
var VISIBLE = /* @__PURE__ */ new Set([
	"text_delta",
	"tool_call",
	"tool_call_update",
	"plan",
	"permission"
]);
/** The state after one more chunk. Client-only queued lines are not a new turn. */
function stepTurn(state, chunk) {
	if (chunk.queued) return state;
	const thoughts = stepThoughts(state.thoughts, chunk);
	if (chunk.type === "user_text") return {
		open: true,
		sawAgent: false,
		thoughts,
		ended: state.ended
	};
	if (chunk.type === "turn_end" || chunk.type === "error") return {
		open: false,
		sawAgent: false,
		thoughts,
		ended: state.ended + 1
	};
	const sawAgent = state.sawAgent || state.open && VISIBLE.has(chunk.type);
	if (sawAgent === state.sawAgent && thoughts === state.thoughts) return state;
	return {
		open: state.open,
		sawAgent,
		thoughts,
		ended: state.ended
	};
}
function permissionLabel(tool) {
	if (tool && typeof tool === "object") {
		const record = tool;
		const title = record.title ?? record.name;
		if (typeof title === "string" && title.trim()) return title;
	}
	return "Permission requested";
}
/**
* The agent's own options for a permission request, in its order: each one's
* `optionId`, its `name` (the id when it has none), and whether it allows.
* Options with no id can't be answered, so they are left out.
*/
function permissionChoices(options) {
	if (!Array.isArray(options)) return [];
	const choices = [];
	for (const option of options) {
		if (!option || typeof option !== "object") continue;
		const { optionId, name, kind } = option;
		if (typeof optionId !== "string" || !optionId) continue;
		choices.push({
			id: optionId,
			name: typeof name === "string" && name.trim() ? name : optionId,
			kind: typeof kind === "string" ? kind : "",
			allow: typeof kind === "string" && kind.startsWith("allow")
		});
	}
	return choices;
}
/**
* The button to emphasise: the first `allow_once`, else the first allowing
* option. Like the daemon's own pick, a once-option wins whatever order the
* agent listed them, so a permanent grant is never the default-looking one
* just because it came first.
*/
function primaryChoice(choices) {
	return choices.find((choice) => choice.kind === "allow_once") ?? choices.find((choice) => choice.allow);
}
// src/app/chat/thread.ts
function chatLines(chunks) {
	const answered = new Set(chunks.filter((c) => c.type === "permission_answered" && c.request_id).map((c) => c.request_id));
	const lines = [];
	for (const chunk of chunks) {
		if (chunk.type === "permission_answered") continue;
		if (chunk.type === "permission" && chunk.request_id && answered.has(chunk.request_id)) continue;
		if (isTool(chunk.type)) {
			const id = toolCallId(chunk.tool_call);
			if (id) {
				const prior = lines.findLast((line) => isTool(line.chunk.type) && toolCallId(line.chunk.tool_call) === id);
				if (prior) {
					prior.chunk = {
						...prior.chunk,
						type: "tool_call",
						tool_call: mergeToolCall(prior.chunk.tool_call, chunk.tool_call)
					};
					continue;
				}
			}
			lines.push({
				chunk: {
					...chunk,
					type: "tool_call"
				},
				text: ""
			});
			continue;
		}
		if (chunk.type === "thought_delta") continue;
		const last = lines[lines.length - 1];
		if (chunk.type === "text_delta" && last?.chunk.type === chunk.type) {
			last.text += chunk.text ?? "";
			continue;
		}
		lines.push({
			chunk,
			text: chunk.text ?? chunk.message ?? ""
		});
	}
	return lines;
}
function isTool(type) {
	return type === "tool_call" || type === "tool_call_update";
}
function roleOf(line) {
	const t = line.chunk.type;
	if (t === "error") return "error";
	if (t === "user_text") return "user";
	return "agent";
}
/** Group lines into blocks, numbering each block's turn from `turn` (the user lines before them). */
function chatBlocks(lines, turn = 0) {
	const blocks = [];
	for (const line of lines) {
		const role = roleOf(line);
		const queued = !!line.chunk.queued;
		const last = blocks[blocks.length - 1];
		if (last && last.role === role && role !== "error" && !!last.queued === queued) last.lines.push(line);
		else blocks.push({
			role,
			lines: [line],
			turn,
			queued: queued || void 0
		});
		if (line.chunk.type === "user_text") turn++;
	}
	return blocks;
}
function emptyTranscript() {
	return {
		lines: [],
		blocks: [],
		answered: /* @__PURE__ */ new Set(),
		turn: emptyTurn(),
		cursor: null
	};
}
/** Full rebuild (a stream `reset`), up to `cursor`. */
function replaceTranscript(chunks, cursor = null) {
	const answered = new Set(chunks.filter((c) => c.type === "permission_answered" && c.request_id).map((c) => c.request_id));
	const lines = chatLines(chunks);
	return {
		lines,
		blocks: chatBlocks(lines),
		answered,
		turn: chunks.reduce(stepTurn, emptyTurn()),
		cursor
	};
}
/** Appends `chunks`; `cursor` is their last id, or null to keep the one the transcript has. */
function applyChunks(state, chunks, cursor = null) {
	let next = state;
	for (const chunk of chunks) next = applyChunk(next, chunk);
	return cursor === null || next.cursor === cursor ? next : {
		...next,
		cursor
	};
}
/**
* Append one chunk, updating only the tip of lines/blocks when possible so
* earlier row identities stay stable for Solid `<For>`.
*/
function applyChunk(state, chunk) {
	const turn = stepTurn(state.turn, chunk);
	if (chunk.type === "permission_answered") {
		const answered = new Set(state.answered);
		if (chunk.request_id) answered.add(chunk.request_id);
		const lines = state.lines.filter((line) => !(line.chunk.type === "permission" && line.chunk.request_id === chunk.request_id));
		if (lines.length === state.lines.length) return {
			lines: state.lines,
			blocks: state.blocks,
			answered,
			turn,
			cursor: state.cursor
		};
		return {
			lines,
			blocks: chatBlocks(lines),
			answered,
			turn,
			cursor: state.cursor
		};
	}
	if (chunk.type === "permission" && chunk.request_id && state.answered.has(chunk.request_id)) return {
		...state,
		turn
	};
	if (chunk.type === "thought_delta") return {
		...state,
		turn
	};
	if (isTool(chunk.type)) return applyToolChunk(state, turn, chunk);
	const last = state.lines[state.lines.length - 1];
	if (chunk.type === "text_delta" && last?.chunk.type === "text_delta") {
		const line = {
			chunk: last.chunk,
			text: last.text + (chunk.text ?? "")
		};
		return replaceLineAt(state, turn, state.lines.length - 1, line);
	}
	return appendLine(state, turn, {
		chunk,
		text: chunk.text ?? chunk.message ?? ""
	});
}
function applyToolChunk(state, turn, chunk) {
	const id = toolCallId(chunk.tool_call);
	if (id) {
		const idx = state.lines.findLastIndex((line) => isTool(line.chunk.type) && toolCallId(line.chunk.tool_call) === id);
		if (idx >= 0) {
			const prior = state.lines[idx];
			return replaceLineAt(state, turn, idx, {
				chunk: {
					...prior.chunk,
					type: "tool_call",
					tool_call: mergeToolCall(prior.chunk.tool_call, chunk.tool_call)
				},
				text: ""
			});
		}
	}
	return appendLine(state, turn, {
		chunk: {
			...chunk,
			type: "tool_call"
		},
		text: ""
	});
}
function appendLine(state, turn, line) {
	const lines = state.lines.concat(line);
	const role = roleOf(line);
	const queued = !!line.chunk.queued;
	const last = state.blocks[state.blocks.length - 1];
	if (last && last.role === role && role !== "error" && !!last.queued === queued) {
		const block = {
			...last,
			lines: last.lines.concat(line)
		};
		return {
			lines,
			blocks: state.blocks.slice(0, -1).concat(block),
			answered: state.answered,
			turn,
			cursor: state.cursor
		};
	}
	const block = {
		role,
		lines: [line],
		turn: state.turn.thoughts.length - 1,
		queued: queued || void 0
	};
	return {
		lines,
		blocks: state.blocks.concat(block),
		answered: state.answered,
		turn,
		cursor: state.cursor
	};
}
function replaceLineAt(state, turn, index, line) {
	const lines = state.lines.slice();
	lines[index] = line;
	let blockIndex = state.lines.length - 1 === index ? state.blocks.length - 1 : -1;
	let lineInBlock = blockIndex >= 0 ? state.blocks[blockIndex].lines.length - 1 : -1;
	for (let b = 0, at = 0; blockIndex < 0 && b < state.blocks.length; b++) {
		const block = state.blocks[b];
		if (index < at + block.lines.length) {
			blockIndex = b;
			lineInBlock = index - at;
		}
		at += block.lines.length;
	}
	if (blockIndex < 0) return {
		lines,
		blocks: chatBlocks(lines),
		answered: state.answered,
		turn,
		cursor: state.cursor
	};
	const prev = state.blocks[blockIndex];
	const blockLines = prev.lines.slice();
	blockLines[lineInBlock] = line;
	const blocks = state.blocks.slice();
	blocks[blockIndex] = {
		...prev,
		lines: blockLines
	};
	return {
		lines,
		blocks,
		answered: state.answered,
		turn,
		cursor: state.cursor
	};
}
function lineSegments(lines) {
	const out = [];
	for (const line of lines) {
		const kind = isTool(line.chunk.type) ? "tools" : "rest";
		const last = out[out.length - 1];
		if (last?.kind === kind) {
			last.lines.push(line);
			continue;
		}
		out.push({
			kind,
			lines: [line]
		});
	}
	return out;
}
/** The label of a folded run of tool calls: "1 operation", "3 operations". */
function operationsLabel(count) {
	return count === 1 ? "1 operation" : `${count} operations`;
}
// src/app/chat/user-images.ts
var IMAGE_PATH = /^(?:~|\/|\.\/|\.\.\/).+\.(?:png|jpe?g|gif|webp|svg|bmp|heic)$/i;
function splitAttachedImages(text) {
	const lines = text.split("\n");
	const images = [];
	while (lines.length) {
		const last = lines[lines.length - 1].trim();
		if (!last) {
			lines.pop();
			continue;
		}
		if (IMAGE_PATH.test(last)) {
			images.unshift(last);
			lines.pop();
			continue;
		}
		break;
	}
	while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
	return {
		body: lines.join("\n"),
		images
	};
}
function userMessageRows(text) {
	const { body, images } = splitAttachedImages(text);
	const rows = [];
	if (body) rows.push({
		kind: "text",
		text: body
	});
	for (const path of images) rows.push({
		kind: "image",
		path
	});
	return rows;
}
// src/app/chat/parts.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<div class="flex w-full min-w-0 flex-col gap-4">`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<code class="chat-md-codespan max-w-full self-end rounded-sm bg-muted px-[.35em] py-[.1em] font-mono text-[.875em] break-all text-foreground">`);
var _tmpl$3 = /* @__PURE__ */ template(`<pre class="m-0 max-h-64 overflow-auto font-mono text-xs whitespace-pre-wrap">`);
/** Shared across remounts so streaming list churn does not flash screenshots. */
var imageUrlCache = /* @__PURE__ */ new Map();
var imageUrlReady = /* @__PURE__ */ new Map();
function cachedImageUrl(path) {
	const ready = imageUrlReady.get(path);
	if (ready) return Promise.resolve(ready);
	let pending = imageUrlCache.get(path);
	if (!pending) {
		pending = rawBlobUrl(daemonFetch, path).then((url) => {
			imageUrlReady.set(path, url);
			return url;
		}, (err) => {
			imageUrlCache.delete(path);
			throw err;
		});
		imageUrlCache.set(path, pending);
	}
	return pending;
}
function Part(props) {
	const chunk = () => props.line.chunk;
	const text = () => props.line.text;
	return createComponent(Switch, { get children() {
		return [
			createComponent(Match, {
				get when() {
					return chunk().type === "error";
				},
				get children() {
					return createComponent(ErrorLine, { get message() {
						return text();
					} });
				}
			}),
			createComponent(Match, {
				get when() {
					return chunk().type === "user_text";
				},
				get children() {
					return createComponent(Markdown, {
						get text() {
							return splitAttachedImages(text()).body;
						},
						get sessionId() {
							return props.sessionId;
						}
					});
				}
			}),
			createComponent(Match, {
				get when() {
					return chunk().type === "text_delta";
				},
				get children() {
					return createComponent(Markdown, {
						get text() {
							return text();
						},
						get sessionId() {
							return props.sessionId;
						}
					});
				}
			}),
			createComponent(Match, {
				get when() {
					return chunk().type === "thought_delta";
				},
				children: null
			}),
			createComponent(Match, {
				get when() {
					return chunk().type === "tool_call" || chunk().type === "tool_call_update";
				},
				get children() {
					return createComponent(Trace, { get children() {
						return createComponent(ToolRow, {
							get tool() {
								return chunk().tool_call;
							},
							get outputs() {
								return props.outputs;
							},
							get kept() {
								return props.kept;
							}
						});
					} });
				}
			}),
			createComponent(Match, {
				get when() {
					return chunk().type === "plan";
				},
				get children() {
					return createComponent(PlanRow, { get entries() {
						return chunk().entries;
					} });
				}
			}),
			createComponent(Match, {
				get when() {
					return chunk().type === "permission";
				},
				get children() {
					return createComponent(Confirmation, {
						get sessionId() {
							return props.sessionId ?? "";
						},
						get requestId() {
							return chunk().request_id ?? "";
						},
						get tool() {
							return chunk().tool_call;
						},
						get options() {
							return chunk().options;
						},
						get onError() {
							return props.onError;
						}
					});
				}
			})
		];
	} });
}
function Block(props) {
	const segments = () => lineSegments(props.block.lines);
	return memo(() => {
		return memo(() => {
			return props.block.role !== "user";
		})() ? createComponent(Message, { get children() {
			return createComponent(MessageContent, {
				class: "gap-3",
				get children() {
					return [
						createComponent(Show, {
							get when() {
								return props.reasoning;
							},
							children: (text) => createComponent(Reasoning, {
								get text() {
									return text();
								},
								get running() {
									return !!props.running;
								}
							})
						}),
						createComponent(For, {
							get each() {
								return segments();
							},
							keyed: false,
							children: (seg) => memo(() => {
								return memo(() => {
									return seg().kind === "tools";
								})() ? createComponent(ToolGroup, {
									get lines() {
										return seg().lines;
									},
									get outputs() {
										return props.outputs;
									},
									get kept() {
										return props.kept;
									}
								}) : createComponent(For, {
									get each() {
										return seg().lines;
									},
									keyed: false,
									children: (line) => createComponent(Part, {
										get line() {
											return line();
										},
										get sessionId() {
											return props.sessionId;
										},
										get outputs() {
											return props.outputs;
										},
										get kept() {
											return props.kept;
										},
										get onError() {
											return props.onError;
										}
									})
								});
							})
						}),
						createComponent(Show, {
							get when() {
								return props.thinking;
							},
							get children() {
								return createComponent(LoadingLine, {});
							}
						}),
						createComponent(Show, {
							get when() {
								return replyText(props.block.lines);
							},
							children: (text) => createComponent(MessageFooter, {
								class: "px-0",
								get children() {
									return createComponent(CopyButton, {
										label: "Copy message",
										text,
										class: "-ml-1 text-muted-foreground"
									});
								}
							})
						})
					];
				}
			});
		} }) : (() => {
			var _el$ = getNextElement(_tmpl$$1);
			insert(_el$, createComponent(For, {
				get each() {
					return props.block.lines;
				},
				keyed: false,
				children: (line) => createComponent(For, {
					get each() {
						return userMessageRows(line().text);
					},
					keyed: false,
					children: (row) => createComponent(UserRow, {
						get row() {
							return row();
						},
						get sessionId() {
							return props.sessionId;
						}
					})
				})
			}));
			return _el$;
		})();
	});
}
/** Loading when the turn is waiting and no agent block yet. */
function ThinkingRow(props) {
	return createComponent(Message, {
		role: "status",
		"aria-busy": "true",
		"aria-label": "Loading",
		get children() {
			return createComponent(MessageContent, { get children() {
				return createComponent(Show, {
					get when() {
						return props.thought;
					},
					get fallback() {
						return createComponent(LoadingLine, {});
					},
					children: (text) => createComponent(Reasoning, {
						get text() {
							return text();
						},
						running: true
					})
				});
			} });
		}
	});
}
function LoadingLine() {
	return createComponent(TraceLine, {
		status: "running",
		get children() {
			return createComponent(TraceTitle, { children: "Loading…" });
		}
	});
}
/** Reasoning: folded by default; "Thinking" while the turn runs, then "Thought". */
function Reasoning(props) {
	const [open, setOpen] = syncSignal(false);
	return createComponent(Trace, { get children() {
		return createComponent(TraceCollapsible, {
			get open() {
				return open();
			},
			onOpenChange: (next) => setOpen(next),
			get children() {
				return [createComponent(TraceCollapsibleTrigger, { get children() {
					return createComponent(TraceLine, {
						get status() {
							return props.running ? "running" : void 0;
						},
						get children() {
							return [createComponent(TraceIcon, { get children() {
								return icons.activity();
							} }), createComponent(TraceTitle, { get children() {
								return props.running ? "Thinking" : "Thought";
							} })];
						}
					});
				} }), createComponent(TraceCollapsibleContent, {
					class: "whitespace-pre-wrap",
					get children() {
						return props.text;
					}
				})];
			}
		});
	} });
}
function planEntries(entries) {
	if (!Array.isArray(entries)) return [];
	return entries.flatMap((e) => {
		if (!e || typeof e !== "object") return [];
		const { content, status } = e;
		return typeof content === "string" ? [{
			content,
			status: typeof status === "string" ? status : "pending"
		}] : [];
	});
}
/** The agent's plan: its steps, how many are done, each with its state. */
function PlanRow(props) {
	const steps = () => planEntries(props.entries);
	const done = () => steps().filter((s) => s.status === "completed").length;
	return createComponent(Trace, { get children() {
		return createComponent(TraceCollapsible, {
			defaultOpen: true,
			get children() {
				return [createComponent(TraceCollapsibleTrigger, { get children() {
					return createComponent(TraceLine, { get children() {
						return [
							createComponent(TraceIcon, { get children() {
								return icons.map();
							} }),
							createComponent(TraceTitle, { children: "Plan" }),
							createComponent(TraceDescription, { get children() {
								return [
									memo(() => {
										return done();
									}),
									" of ",
									memo(() => {
										return steps().length;
									}),
									" done"
								];
							} })
						];
					} });
				} }), createComponent(TraceCollapsibleContent, { get children() {
					return createComponent(Trace, { get children() {
						return createComponent(For, {
							get each() {
								return steps();
							},
							children: (step) => createComponent(TraceLine, {
								get status() {
									return memo(() => {
										return step.status === "in_progress";
									})() ? "running" : step.status === "pending" ? "pending" : void 0;
								},
								get children() {
									return [createComponent(TraceIcon, { get children() {
										return memo(() => {
											return step.status === "completed";
										})() ? icons.circleCheck() : icons.chevronRight();
									} }), createComponent(TraceTitle, { get children() {
										return step.content;
									} })];
								}
							})
						});
					} });
				} })];
			}
		});
	} });
}
function UserRow(props) {
	return createComponent(Switch, { get children() {
		return [createComponent(Match, {
			get when() {
				return memo(() => {
					return props.row.kind === "text";
				})() ? props.row : null;
			},
			children: (row) => createComponent(Message, {
				align: "end",
				get children() {
					return createComponent(MessageContent, { get children() {
						return createComponent(Bubble, {
							align: "end",
							variant: "muted",
							get children() {
								return createComponent(BubbleContent, { get children() {
									return createComponent(Markdown, {
										get text() {
											return row().text;
										},
										get sessionId() {
											return props.sessionId;
										}
									});
								} });
							}
						});
					} });
				}
			})
		}), createComponent(Match, {
			get when() {
				return memo(() => {
					return props.row.kind === "image";
				})() ? props.row : null;
			},
			children: (row) => createComponent(Message, {
				align: "end",
				get children() {
					return createComponent(MessageContent, {
						class: "items-end",
						get children() {
							return createComponent(ChatImage, { get path() {
								return row().path;
							} });
						}
					});
				}
			})
		})];
	} });
}
function ChatImage(props) {
	const [url, setUrl] = syncSignal(null);
	createEffect(() => props.path, (path) => {
		const hit = imageUrlReady.get(path);
		if (hit) {
			setUrl(hit);
			return;
		}
		let cancelled = false;
		setUrl(null);
		cachedImageUrl(path).then((u) => {
			if (!cancelled) setUrl(u);
		}, () => {
			if (!cancelled) setUrl(null);
		});
		return () => {
			cancelled = true;
		};
	});
	return createComponent(Show, {
		get when() {
			return url();
		},
		get fallback() {
			var _el$2 = getNextElement(_tmpl$2$1);
			insert(_el$2, scope(() => {
				return props.path;
			}));
			effect(() => props.path, (_v$) => {
				setAttribute(_el$2, "title", _v$);
			});
			return _el$2;
		},
		children: (src) => createComponent(ZoomableImage, {
			class: USER_IMAGE,
			get src() {
				return src();
			},
			alt: "",
			get title() {
				return props.path;
			}
		})
	});
}
/** Allow and Deny, for a request that carries no options of its own. */
var FALLBACK_CHOICES = [{
	id: "",
	name: "Allow",
	kind: "allow_once",
	allow: true
}, {
	id: "",
	name: "Deny",
	kind: "reject_once",
	allow: false
}];
/**
* Confirmation: the agent asks to run a tool; one of the agent's own options
* (Allow once, Allow always, Reject…) answers it, or Allow or Deny when it
* sent none. The primary button is the first allow-once option, else the
* first allowing one.
*/
function Confirmation(props) {
	const [answered, setAnswered] = syncSignal(null);
	const done = () => answered() === props.requestId;
	const choices = createMemo(() => {
		const offered = permissionChoices(props.options);
		return offered.length ? offered : FALLBACK_CHOICES;
	});
	const primary = () => primaryChoice(choices());
	const answer = async (choice) => {
		if (done() || !props.sessionId || !props.requestId) return;
		const requestId = props.requestId;
		setAnswered(requestId);
		try {
			await postApprove(props.sessionId, requestId, choice.allow, choice.id || void 0);
			props.onError?.(null);
		} catch (e) {
			setAnswered((id) => id === requestId ? null : id);
			const { ApiError } = await __vitePreload(async () => {
				const { ApiError } = await import("./client.Di0TLGK2.js");
				return { ApiError };
			}, __vite__mapDeps([0,1,2,3]));
			props.onError?.(e instanceof ApiError ? e.message : "Could not answer that permission.");
		}
	};
	return memo(() => {
		return memo(() => {
			return !done();
		})() ? createComponent(Item, {
			variant: "outline",
			size: "sm",
			role: "group",
			"aria-label": "Permission request",
			class: "flex-wrap",
			get children() {
				return [
					createComponent(ItemMedia, {
						variant: "icon",
						get children() {
							return icons.shield();
						}
					}),
					createComponent(ItemContent, {
						class: "min-w-0",
						get children() {
							return [createComponent(ItemTitle, {
								class: "break-all whitespace-normal",
								get children() {
									return permissionLabel(props.tool);
								}
							}), createComponent(ItemDescription, { children: "Needs your approval." })];
						}
					}),
					createComponent(Show, {
						get when() {
							return props.requestId;
						},
						get children() {
							return createComponent(ItemActions, {
								class: "flex-wrap",
								get children() {
									return createComponent(For, {
										get each() {
											return choices();
										},
										children: (choice) => createComponent(Button, {
											size: "sm",
											get variant() {
												return choice === primary() ? "default" : "outline";
											},
											onClick: () => void answer(choice),
											get children() {
												return choice.name;
											}
										})
									});
								}
							});
						}
					})
				];
			}
		}) : void 0;
	});
}
function errorIcon() {
	const icon = icons.circleX();
	icon.setAttribute("aria-hidden", "true");
	return icon;
}
function ErrorLine(props) {
	const note = () => errorNotice(props.message);
	return createComponent(Alert, {
		variant: "destructive",
		get children() {
			return [
				memo(() => {
					return errorIcon();
				}),
				createComponent(AlertTitle, { get children() {
					return note().text;
				} }),
				createComponent(Show, {
					get when() {
						return note().hint;
					},
					children: (hint) => createComponent(AlertDescription, { get children() {
						return hint();
					} })
				})
			];
		}
	});
}
/**
* A run of consecutive tool calls, folded to one "N operations" row; each
* call keeps its own collapsed Tool row inside. Matched by position, so the
* group stays open while its calls stream in.
*/
function ToolGroup(props) {
	const status = () => toolGroupStatus(props.lines.map((line) => line.chunk.tool_call));
	return createComponent(Trace, { get children() {
		return createComponent(TraceCollapsible, { get children() {
			return [createComponent(TraceCollapsibleTrigger, { get children() {
				return createComponent(TraceLine, {
					get status() {
						return status();
					},
					get children() {
						return [createComponent(TraceIcon, { get children() {
							return icons.group();
						} }), createComponent(TraceTitle, { get children() {
							return operationsLabel(props.lines.length);
						} })];
					}
				});
			} }), createComponent(TraceCollapsibleContent, { get children() {
				return createComponent(Trace, { get children() {
					return createComponent(For, {
						get each() {
							return props.lines;
						},
						keyed: false,
						children: (line) => createComponent(ToolRow, {
							get tool() {
								return line().chunk.tool_call;
							},
							get outputs() {
								return props.outputs;
							},
							get kept() {
								return props.kept;
							}
						})
					});
				} });
			} })];
		} });
	} });
}
/**
* Tool: the call's name and status, collapsed; its command and output inside.
* A replay leaves out output over 2 KiB (a stand-in). While the row is open it
* asks for each stand-in it holds, once (`outputs.ts` keeps what comes back, so
* closing and opening it again, or its group, asks for nothing); the body shows
* its command and "Loading output…" until the text is kept. The row is drawn from
* what it holds now, so a replay that swaps its inline field for a stand-in
* while it is open shows "Loading output…" and asks, never the old text.
*/
function ToolRow(props) {
	const [open, setOpen] = syncSignal(false);
	const filled = () => fillStandIns(props.tool, props.kept());
	const waiting = () => standInAts(filled()).length > 0;
	const summary = () => toolSummary(props.tool);
	const status = () => toolStatus(props.tool);
	const failure = () => failureNote(standInAts(filled()), props.outputs.failed());
	const detail = () => {
		const failed = failure();
		if (failed) return toolDetail(filled(), failed.note);
		if (waiting()) return toolDetail(filled(), "Loading output…");
		const hadStandIn = standInAts(props.tool).length > 0;
		return toolDetail(filled(), hadStandIn && !outputText(filled()) ? "No output." : void 0);
	};
	const asked = /* @__PURE__ */ new Set();
	onCleanup(() => {
		for (const at of asked) props.outputs.release(at);
	});
	createEffect(() => open() ? standInAts(filled()) : [], (ats) => {
		for (const at of ats) {
			asked.add(at);
			props.outputs.ask(at);
		}
	});
	const line = () => createComponent(TraceLine, {
		get status() {
			return memo(() => {
				return status() === "failed";
			})() ? "error" : status() === "pending" || status() === "in progress" ? "running" : void 0;
		},
		get children() {
			return [
				createComponent(TraceIcon, { get children() {
					return icons.bot();
				} }),
				createComponent(TraceTitle, { get children() {
					return summary();
				} }),
				createComponent(Show, {
					get when() {
						return status();
					},
					children: (s) => createComponent(TraceDescription, { get children() {
						return s();
					} })
				})
			];
		}
	});
	return memo(() => {
		return memo(() => {
			return !!toolOpenable(props.tool);
		})() ? createComponent(TraceCollapsible, {
			onOpenChange: setOpen,
			get children() {
				return [createComponent(TraceCollapsibleTrigger, { get children() {
					return line();
				} }), createComponent(TraceCollapsibleContent, { get children() {
					return [(() => {
						var _el$3 = getNextElement(_tmpl$3);
						insert(_el$3, scope(() => {
							return detail();
						}));
						return _el$3;
					})(), createComponent(Show, {
						get when() {
							return failure()?.retry.length;
						},
						get children() {
							return createComponent(Button, {
								variant: "outline",
								size: "sm",
								class: "mt-2",
								onClick: () => {
									for (const at of failure()?.retry ?? []) props.outputs.retry(at);
								},
								children: "Retry"
							});
						}
					})];
				} })];
			}
		}) : line();
	});
}
// src/app/chat/queue.ts
var QUEUE_KEY = "tabsh.chat.queue";
/** Pure: only string entries from a stored value. */
function parseQueued(raw) {
	if (!Array.isArray(raw)) return [];
	return raw.filter((x) => typeof x === "string");
}
function loadQueue(sessionId) {
	try {
		const v = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? "{}");
		if (!v || typeof v !== "object") return [];
		return parseQueued(v[sessionId]);
	} catch {
		return [];
	}
}
function saveQueue(sessionId, queue) {
	try {
		const v = JSON.parse(localStorage.getItem(QUEUE_KEY) ?? "{}");
		const all = v && typeof v === "object" ? { ...v } : {};
		if (!queue.length) delete all[sessionId];
		else all[sessionId] = queue;
		if (!Object.keys(all).length) localStorage.removeItem(QUEUE_KEY);
		else localStorage.setItem(QUEUE_KEY, JSON.stringify(all));
	} catch {}
}
// src/app/chat/replay.ts
function createReplay() {
	let replacing = false;
	let owed = 0;
	let held = [];
	let cursor = null;
	const counted = (id) => {
		cursor = id;
		if (replacing && owed > 0) owed -= 1;
	};
	return {
		reset(n) {
			replacing = true;
			owed = n;
			held = [];
			cursor = null;
		},
		chunk(id, chunk) {
			held.push(chunk);
			if (id !== null) counted(id);
		},
		skip(id) {
			counted(id);
		},
		take() {
			if (replacing && owed > 0) return null;
			if (!replacing && !held.length && cursor === null) return null;
			const paint = {
				replace: replacing,
				chunks: held,
				cursor
			};
			replacing = false;
			held = [];
			cursor = null;
			return paint;
		}
	};
}
// src/app/chat/panel.tsx
var _tmpl$ = /* @__PURE__ */ template(`<section class="chat absolute inset-0 flex min-h-0 min-w-0 flex-col overflow-x-hidden bg-background text-[length:var(--chat-font-size,13px)] text-foreground"aria-label=Chat><!$><!/><div class="mx-auto flex w-full max-w-4xl flex-col gap-2 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))]"><!$><!/><!$><!/>`);
var _tmpl$2 = /* @__PURE__ */ template(`<section aria-label=Queue class="rounded-xl border px-3 py-2">`);
var flushCounter = globalThis;
flushCounter.__tabshChatFlushes ??= 0;
function ChatPanel(props) {
	const [transcript, setTranscript] = syncSignal(emptyTranscript());
	const [pendingUser, setPendingUser] = syncSignal([]);
	const [queue, setQueue] = syncSignal(untrack(() => loadQueue(props.sessionId)));
	const [notice, setNotice] = syncSignal(null);
	const [kept, setKept] = syncSignal({});
	const [failedOutputs, setFailedOutputs] = syncSignal({});
	const outputs = createToolOutputs((at, signal) => fetchToolOutput(props.sessionId, at, signal), {
		get: kept,
		set: setKept
	}, {
		get: failedOutputs,
		set: setFailedOutputs
	});
	onCleanup(() => outputs.clear());
	const [images, setImages] = syncSignal([]);
	const scroller = createScrollAreaController();
	let posting = false;
	const isActive = () => props.active !== false;
	const turn = createMemo(() => transcript().turn);
	const busy = createMemo(() => turn().open);
	const turnsEnded = createMemo(() => turn().ended);
	const waiting = createMemo(() => loading(turn(), pendingUser()));
	const blockList = createMemo(() => {
		const base = transcript().blocks;
		const pending = pendingUser();
		if (!pending.length) return base;
		const lines = pending.map((text) => ({
			chunk: {
				type: "user_text",
				text
			},
			text
		}));
		return base.concat(chatBlocks(lines, turn().thoughts.length - 1));
	});
	const lastIsAgent = createMemo(() => blockList().at(-1)?.role === "agent");
	const thoughts = createMemo(() => turn().thoughts);
	const lastIndex = createMemo(() => blockList().length - 1);
	const scrollToBottom = () => requestAnimationFrame(() => scroller.scrollToEnd({ behavior: "instant" }));
	const clearImages = () => {
		setImages((list) => {
			revokeImages(list);
			return [];
		});
	};
	const addImages = (files) => {
		const added = [...files].filter(isImageFile).map((file) => ({
			file,
			url: URL.createObjectURL(file)
		}));
		if (added.length) setImages((list) => [...list, ...added]);
	};
	const removeImage = (gone) => {
		URL.revokeObjectURL(gone.url);
		setImages((list) => list.filter((x) => x !== gone));
	};
	/** Upload pending thumbs (if any) and return the text to send, or null on failure. */
	const withUploads = async (text) => {
		const pending = images();
		if (!pending.length) return text.trim() ? text.trim() : null;
		try {
			const paths = await Promise.all(pending.map((x) => uploadFile(x.file)));
			clearImages();
			setNotice(null);
			return withImages(text.trim(), paths);
		} catch {
			setNotice("Couldn't attach the images");
			return null;
		}
	};
	createEffect(() => ({
		id: props.sessionId,
		list: queue()
	}), ({ id, list }) => saveQueue(id, list));
	let streamedFor = untrack(() => props.sessionId);
	createEffect(() => ({
		id: props.sessionId,
		active: isActive()
	}), ({ id, active }) => {
		if (!active) {
			setPendingUser([]);
			posting = false;
			return;
		}
		setPendingUser([]);
		setNotice(null);
		scrollToBottom();
		clearImages();
		posting = false;
		if (streamedFor !== id) {
			streamedFor = id;
			outputs.clear();
			setTranscript(emptyTranscript());
		}
		let gone = false;
		let streamError = false;
		const replay = createReplay();
		let scheduled = false;
		const flush = () => {
			scheduled = false;
			const paint = replay.take();
			if (gone || !paint) return;
			flushCounter.__tabshChatFlushes += 1;
			if (paint.replace) {
				outputs.clear();
				setTranscript(replaceTranscript(paint.chunks, paint.cursor));
			} else setTranscript((t) => applyChunks(t, paint.chunks, paint.cursor));
		};
		const delivered = () => {
			if (streamError) {
				streamError = false;
				setNotice(null);
			}
			if (!scheduled) {
				scheduled = true;
				queueMicrotask(flush);
			}
		};
		const close = openChatStream(id, untrack(() => transcript().cursor), {
			reset(n) {
				replay.reset(n);
				delivered();
			},
			chunk(chunkId, chunk) {
				if (chunk.type === "user_text" && typeof chunk.text === "string") setPendingUser((list) => takePending(list, chunk.text ?? ""));
				replay.chunk(chunkId, chunk);
				delivered();
			},
			skip(chunkId) {
				replay.skip(chunkId);
				delivered();
			},
			error(message) {
				streamError = true;
				setNotice(message);
			}
		});
		return () => {
			gone = true;
			close();
		};
	});
	const postOne = async (text, id) => {
		setPendingUser((list) => [...list, text]);
		scrollToBottom();
		posting = true;
		try {
			await postMessage(id, text);
			setNotice(null);
		} catch (e) {
			setPendingUser((list) => takePending(list, text));
			setQueue((list) => [text, ...list]);
			setNotice(e instanceof ApiError ? e.message : "Could not send that message.");
		} finally {
			posting = false;
		}
	};
	createEffect(() => ({
		id: props.sessionId,
		open: busy(),
		next: queue()[0]
	}), ({ id, open, next }) => {
		if (open || posting || !next) return;
		setQueue((list) => list.slice(1));
		postOne(next, id);
	});
	var _el$ = getNextElement(_tmpl$);
	var _el$2 = _el$.firstChild;
	var [_el$3, _el$4] = getNextMarker(_el$2.nextSibling);
	var _el$5 = _el$3.nextSibling;
	var _el$6 = _el$5.firstChild;
	var [_el$7, _el$8] = getNextMarker(_el$6.nextSibling);
	var _el$9 = _el$7.nextSibling;
	var [_el$10, _el$11] = getNextMarker(_el$9.nextSibling);
	insert(_el$, createComponent(MessageScroller, {
		controller: scroller,
		class: "min-h-0 flex-1",
		get children() {
			return [createComponent(MessageScrollerViewport, {
				class: "scroll-fade-y",
				get children() {
					return createComponent(MessageScrollerContent, {
						class: "mx-auto w-full max-w-3xl gap-4 px-4 pt-6 pb-4",
						get children() {
							return [
								createComponent(For, {
									get each() {
										return blockList();
									},
									keyed: false,
									children: (block, i) => {
										const last = () => i === lastIndex();
										return createComponent(MessageScrollerItem, { get children() {
											return createComponent(Block, {
												get block() {
													return block();
												},
												get sessionId() {
													return props.sessionId;
												},
												outputs,
												kept,
												get thinking() {
													return memo(() => {
														return !!(waiting() && block().role === "agent");
													})() ? last() : waiting() && block().role === "agent";
												},
												get reasoning() {
													return memo(() => {
														return block().role === "agent";
													})() ? thoughts()[block().turn] : void 0;
												},
												get running() {
													return memo(() => {
														return !!busy();
													})() ? last() : busy();
												},
												onError: setNotice
											});
										} });
									}
								}),
								createComponent(Show, {
									get when() {
										return notice();
									},
									children: (message) => createComponent(MessageScrollerItem, { get children() {
										return createComponent(Block, {
											get block() {
												return {
													role: "error",
													lines: [{
														chunk: {
															type: "error",
															message: message()
														},
														text: message()
													}],
													turn: 0
												};
											},
											get sessionId() {
												return props.sessionId;
											},
											outputs,
											kept,
											onError: setNotice
										});
									} })
								}),
								createComponent(Show, {
									get when() {
										return memo(() => {
											return !!waiting();
										})() ? !lastIsAgent() : waiting();
									},
									get children() {
										return createComponent(MessageScrollerItem, { get children() {
											return createComponent(ThinkingRow, { get thought() {
												return thoughts().at(-1);
											} });
										} });
									}
								})
							];
						}
					});
				}
			}), createComponent(MessageScrollerButton, {})];
		}
	}), _el$3, _el$4);
	insert(_el$5, scope((() => {
		var _c$ = memo(() => {
			return !!queue().length;
		});
		return () => {
			return _c$() ? createComponent(Queue, { get items() {
				return queue();
			} }) : void 0;
		};
	})()), _el$7, _el$8);
	insert(_el$5, createComponent(Composer, {
		get sessionId() {
			return props.sessionId;
		},
		get busy() {
			return busy();
		},
		get images() {
			return images();
		},
		onAddImages: addImages,
		onRemoveImage: removeImage,
		onError: setNotice,
		onSend: (text) => {
			withUploads(text).then((body) => {
				if (body === null) return;
				if (busy()) {
					setQueue((list) => [...list, body]);
					return;
				}
				postOne(body, props.sessionId);
			});
		},
		onSteer: (text) => {
			withUploads(text).then((body) => {
				if (body === null) return;
				setQueue((list) => [body, ...list]);
				postStop(props.sessionId).then(() => setNotice(null), (e) => setNotice(e instanceof ApiError ? e.message : "Could not stop the agent."));
			});
		},
		get children() {
			return createComponent(ModelPopover, {
				get sessionId() {
					return props.sessionId;
				},
				get agentCommand() {
					return props.agentCommand;
				},
				get busy() {
					return busy();
				},
				get ended() {
					return turnsEnded();
				},
				get active() {
					return isActive();
				},
				onError: setNotice
			});
		}
	}), _el$10, _el$11);
	return _el$;
}
/** Queue: the messages sent while a turn runs, in the order they will go. */
function Queue(props) {
	var _el$12 = getNextElement(_tmpl$2);
	insert(_el$12, createComponent(Trace, { get children() {
		return createComponent(TraceCollapsible, {
			defaultOpen: true,
			get children() {
				return [createComponent(TraceCollapsibleTrigger, { get children() {
					return createComponent(TraceLine, { get children() {
						return [createComponent(TraceIcon, { get children() {
							return icons.messageSquarePlus();
						} }), createComponent(TraceTitle, { get children() {
							return [memo(() => {
								return props.items.length;
							}), " queued"];
						} })];
					} });
				} }), createComponent(TraceCollapsibleContent, { get children() {
					return createComponent(Trace, { get children() {
						return createComponent(For, {
							get each() {
								return props.items;
							},
							children: (text) => createComponent(TraceLine, {
								status: "pending",
								get children() {
									return createComponent(TraceTitle, { children: text });
								}
							})
						});
					} });
				} })];
			}
		});
	} }));
	return _el$12;
}
export { ChatPanel };
