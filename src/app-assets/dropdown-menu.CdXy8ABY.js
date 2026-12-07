import { E as template, d as getNextElement, h as memo, m as insert } from "./web.dev.Cycj7s1z.js";
import { $ as createPopupController, B as placementOptions, Ct as composedClosest, D as adoptPlatform, Et as initialApple, F as menuPreset, K as elements, M as checkName, O as bindPartShortcut, R as sheetModal, S as pointerModalAttribute, St as ariaKeyshortcuts, Tt as formatShortcut, W as createPopup, X as keyWhileBound, Z as later, a as renderPopup, at as popupTriggerAttrs, d as withTarget, et as deriveOpen, ft as registerPopupElement, ht as idPart, it as popupContentAttrs, j as shortcuts, l as useControllerEntry, mt as checkedAttrs, n as noContainer, nt as modalTriple, o as resolvePopupContainer, ot as animateEntering, rt as openerOf, s as sheetViewport, u as useControllerTarget, wt as composedContains, xt as activeElement, z as contentAnchor } from "./links.sQY2NVnm.js";
import { $ as trackInput, B as renderStatic, Dt as opensElsewhere, Et as buttonElementAttrs, F as createChildFlag, Ft as withSource, G as usePrimitive, I as createParts, K as changeSource, L as mayHaveProp, Mt as createDetails, N as cn, Ot as announcePending, Q as sourceOf, Tt as buttonElement, U as useNearest, V as rootScope, W as usePart, _t as selects, ct as isAsleep, ft as onProps, it as attrs, kt as isPromise, nt as definePrimitive, ot as awake, sn as createOrder, st as firstAsleep, z as providePrimitive, zt as warn } from "./api.DK9Bnme3.js";
import { s as isRTL } from "./sides.rBkmav1O.js";
import { i as selectEvent, r as on } from "./events.Dp1GUFqR.js";
import { A as onCleanup, D as isStatic, J as untrack, O as merge, S as useContext, U as getOwner, _ as createUniqueId, a as Show, c as createComponent, d as createMemo, h as createSignal, k as omit, l as createContext, n as For, q as runWithOwner } from "./solid.dev.0vK90Kku.js";
// node_modules/@ui-sdk/core/dist/foundation/text/locale.js
function toLocale(tag) {
	try {
		return Intl.getCanonicalLocales(tag ? tag.split(/[.@]/)[0].replaceAll("_", "-") : [])[0];
	} catch {}
}
function userLocale() {
	if (typeof navigator === "undefined") return;
	return toLocale(navigator.languages?.[0] ?? navigator.language);
}
function pageLocale(el) {
	if (typeof document === "undefined") return;
	return toLocale((el ?? document.documentElement).closest("[lang]")?.getAttribute("lang")) ?? userLocale();
}
function bindPageLocale(el, set) {
	const read = () => set(pageLocale(el) ?? null);
	if (el.isConnected) read();
	else queueMicrotask(read);
}
var localeOf = (state) => state.locale ?? state.pageLocale ?? "en-US";
// node_modules/@ui-sdk/core/dist/foundation/text/match.js
var latinLetters = "abcdefghijklmnopqrstuvwxyz";
var diacritics = /\p{Diacritic}/gu;
var latin = /\p{Script=Latin}/u;
var ascii = /^[\u0000-\u007f]*$/;
var specialCase = /^(tr|az|lt)\b/i;
function createFolder(locale) {
	const collator = new Intl.Collator(locale, {
		sensitivity: "base",
		usage: "search"
	});
	const lower = specialCase.test(locale ?? "") ? (text) => text.toLocaleLowerCase(locale) : (text) => text.toLowerCase();
	const chars = /* @__PURE__ */ new Map();
	const texts = /* @__PURE__ */ new Map();
	function foldChar(char) {
		let folded = chars.get(char);
		if (folded !== void 0) return folded;
		const lowered = lower(char);
		if (char < "") {
			chars.set(char, lowered);
			return lowered;
		}
		const stripped = lower(char.normalize("NFD").replace(diacritics, ""));
		if (stripped.length === char.length && stripped !== lowered && collator.compare(char, stripped) === 0) folded = stripped;
		else if (latin.test(char)) folded = [...latinLetters].find((letter) => collator.compare(char, letter) === 0);
		folded ??= lowered.length === char.length ? lowered : char;
		chars.set(char, folded);
		return folded;
	}
	function fold(text) {
		let folded = texts.get(text);
		if (folded !== void 0) return folded;
		if (ascii.test(text)) folded = lower(text);
		else {
			folded = "";
			for (const char of text) folded += foldChar(char);
		}
		if (texts.size > 5e4) texts.clear();
		texts.set(text, folded);
		return folded;
	}
	return {
		locale,
		fold
	};
}
var folder;
var folderVersion = 0;
var watching = false;
function userFolder() {
	if (folder) return folder;
	if (!watching && typeof window !== "undefined" && typeof window.addEventListener === "function") {
		watching = true;
		window.addEventListener("languagechange", () => {
			folderVersion++;
			folder = void 0;
		});
	}
	folderVersion++;
	return folder = createFolder(userLocale());
}
var matchVersion = () => folderVersion;
var foldText = (text) => (folder ?? userFolder()).fold(text);
function leadingSpaces(text) {
	let index = 0;
	while (index < text.length && text.charCodeAt(index) <= 32) index++;
	return index;
}
var separatorTable = /* @__PURE__ */ (() => {
	const table = /* @__PURE__ */ new Uint8Array(128);
	for (const char of " -_/.:,()[]@#") table[char.charCodeAt(0)] = 1;
	return table;
})();
var startsWord = (text, index) => index === 0 || separatorTable[text.charCodeAt(index - 1)] === 1;
function matchRanges(text, query, mode) {
	const needle = foldText(query.trim());
	if (!needle) return [];
	const haystack = foldText(text);
	const index = haystack.indexOf(needle);
	if (mode === "startsWith") {
		const start = leadingSpaces(haystack);
		return haystack.startsWith(needle, start) ? [{
			start,
			end: start + needle.length
		}] : [];
	}
	if (index !== -1) {
		const start = mode === "fuzzy" ? wordStart(haystack, needle, index) : index;
		return [{
			start,
			end: start + needle.length
		}];
	}
	return mode === "fuzzy" ? letterRanges(haystack, needle) : [];
}
function wordStart(haystack, needle, first) {
	for (let index = first; index !== -1; index = haystack.indexOf(needle, index + 1)) if (startsWord(haystack, index)) return index;
	return first;
}
function letterRanges(haystack, needle) {
	const ranges = [];
	let position = 0;
	for (const char of needle) {
		if (char === " ") continue;
		const found = haystack.indexOf(char, position);
		if (found === -1) return [];
		const last = ranges.at(-1);
		if (last && last.end === found) last.end = found + 1;
		else ranges.push({
			start: found,
			end: found + 1
		});
		position = found + 1;
	}
	return ranges;
}
function matchSegments(text, ranges) {
	if (!ranges.length) return [{
		text,
		match: false
	}];
	const segments = [];
	let position = 0;
	for (const { start, end } of ranges) {
		if (start > position) segments.push({
			text: text.slice(position, start),
			match: false
		});
		segments.push({
			text: text.slice(start, end),
			match: true
		});
		position = end;
	}
	if (position < text.length) segments.push({
		text: text.slice(position),
		match: false
	});
	return segments;
}
// node_modules/@ui-sdk/core/dist/foundation/text/typeahead.js
function normalize(text) {
	const folded = foldText(text);
	const length = folded.length;
	if (!length) return folded;
	const first = folded.charCodeAt(0);
	const last = folded.charCodeAt(length - 1);
	if (first > 32 && first < 127 && last > 32 && last < 127) return folded;
	return folded.trim();
}
function isTypeaheadKey(event) {
	return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}
function collectText(node) {
	let text = "";
	for (let child = node.firstChild; child; child = child.nextSibling) if (child.nodeType === 3) text += child.nodeValue;
	else if (child.nodeType === 1) {
		const element = child;
		if (element.hasAttribute("hidden") || element.hasAttribute("aria-hidden") && element.getAttribute("aria-hidden") === "true") continue;
		text += element.firstElementChild ? collectText(element) : element.textContent ?? "";
	}
	return text;
}
function textOf(el) {
	if (el.hasAttribute("aria-hidden") && el.getAttribute("aria-hidden") === "true") return "";
	if (!el.firstElementChild) return el.textContent ?? "";
	return collectText(el);
}
function labelOf(el) {
	return textOf(el).replace(/\s+/g, " ").trim() || (el.getAttribute("aria-label") ?? "");
}
function searchStart(current, query) {
	return query.length === 1 ? current + 1 : Math.max(current, 0);
}
function createTypeahead(timeout = 500) {
	let query = "";
	let lastKey = "";
	let stepping = false;
	let timer;
	function reset() {
		query = "";
		lastKey = "";
		stepping = false;
		clearTimeout(timer);
	}
	function scan(labels, prefix, start) {
		const count = labels.length;
		for (let step = 0; step < count; step++) {
			const index = ((start + step) % count + count) % count;
			if (normalize(labels[index]).startsWith(prefix)) return index;
		}
		return -1;
	}
	function search(key, labels, current) {
		if (key.length !== 1 || key === " " && !query) return -1;
		clearTimeout(timer);
		timer = setTimeout(reset, timeout);
		const char = normalize(key) || key;
		stepping = char === lastKey && (stepping || query.length === 1);
		lastKey = char;
		query += char;
		if (stepping) {
			const whole = scan(labels, query, Math.max(current, 0));
			return whole !== -1 ? whole : scan(labels, char, searchStart(current, char));
		}
		return scan(labels, query, searchStart(current, query));
	}
	return Object.assign(search, {
		reset,
		active: () => query.length > 0
	});
}
// node_modules/@ui-sdk/core/dist/foundation/popups/safe-area.js
function createSafeArea({ restTimeout = 300 } = {}) {
	let apex;
	let popup;
	let axis = "x";
	let last;
	let restTimer;
	let expired = false;
	return {
		start(point, target, along = "x") {
			apex = point;
			last = point;
			popup = target;
			axis = along;
			expired = false;
		},
		stop() {
			apex = popup = last = void 0;
			clearTimeout(restTimer);
		},
		active: () => !!apex && !expired,
		contains(point, onRest) {
			if (!apex || !popup || expired) return false;
			const rect = popup.getBoundingClientRect();
			const near = axis === "x" ? rect.left >= apex.x ? rect.left : rect.right : rect.top >= apex.y ? rect.top : rect.bottom;
			const inside = axis === "x" ? inTriangle(point, apex, {
				x: near,
				y: rect.top - 8
			}, {
				x: near,
				y: rect.bottom + 8
			}) : inTriangle(point, apex, {
				x: rect.left - 8,
				y: near
			}, {
				x: rect.right + 8,
				y: near
			});
			const progressing = !last || Math.abs(near - point[axis]) <= Math.abs(near - last[axis]) + 1;
			last = point;
			clearTimeout(restTimer);
			if (!inside || !progressing) return false;
			restTimer = setTimeout(() => {
				expired = true;
				onRest();
			}, restTimeout);
			return true;
		}
	};
}
function inTriangle(p, a, b, c) {
	const sign = (p1, p2, p3) => (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
	const d1 = sign(p, a, b);
	const d2 = sign(p, b, c);
	const d3 = sign(p, c, a);
	return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
// node_modules/@ui-sdk/core/dist/components/menu/menu-api.js
var itemSelector = "[role=\"menuitem\"],[role=\"menuitemcheckbox\"],[role=\"menuitemradio\"]";
function eachShortcut(items, run) {
	for (const item of items) {
		if (typeof item === "string") continue;
		if ((item.type ?? "item") === "item" && "shortcut" in item && item.shortcut && !item.disabled) run(item.value, item.shortcut);
		if (item.type === "group" || item.type === "submenu" && !item.disabled) eachShortcut(item.items, run);
	}
}
function wait(store, key, pending, done) {
	store.set({ pending: [...store.get().pending, key] });
	const settled = () => store.get().pending.filter((other) => other !== key);
	pending.then(() => {
		store.set({ pending: settled() });
		done();
	}, (reason) => store.set({
		pending: settled(),
		error: {
			key,
			reason
		}
	}));
}
function bindItemShortcuts(store, layer, run) {
	let bound;
	let offs;
	const sync = () => {
		const { shortcutItems } = store.get();
		if (shortcutItems === bound) return;
		bound = shortcutItems;
		if (offs) {
			offs.forEach((off) => off());
			offs = void 0;
		}
		if (!shortcutItems) return;
		const runShortcut = (value) => {
			const key = `shortcut:${value}`;
			if (store.get().pending.includes(key)) return;
			if (store.get().error?.key === key) store.set({ error: null });
			const result = run(value);
			if (isPromise(result)) wait(store, key, result, () => {});
		};
		const registered = [];
		eachShortcut(shortcutItems, (value, shortcut) => registered.push(shortcuts.register(shortcut, () => runShortcut(value), { layer })));
		if (registered.length) offs = registered;
	};
	sync();
	const unsubscribe = store.subscribe(sync);
	return () => {
		unsubscribe();
		offs?.forEach((off) => off());
	};
}
function menuApiBody(context) {
	const { id, store, options, element, props } = context;
	deriveOpen(context, ["highlighted"], (open) => open ? void 0 : { highlighted: null });
	const parent = options().parent;
	const entries = createOrder();
	const byElement = /* @__PURE__ */ new WeakMap();
	const children = /* @__PURE__ */ new Set();
	const typeahead = createTypeahead();
	const safeArea = createSafeArea();
	let pendingFocus = "none";
	announcePending({
		...context,
		options: () => root().options()
	}, () => store.get().pending.length > 0);
	let hoverTimer;
	let session = 0;
	let pointerX = NaN;
	let pointerY = NaN;
	const menubarOf = parent ? void 0 : options().menubar;
	const bar = () => menubarOf?.();
	function activeTrigger() {
		const key = store.get().trigger;
		if (key === null) return {
			el: element("trigger") ?? element("context-trigger"),
			context: false
		};
		const button = element("trigger", key);
		if (button) return {
			el: button,
			context: false
		};
		return {
			el: element("context-trigger", key),
			context: true
		};
	}
	const triggerElement = () => activeTrigger().el;
	const pressesTrigger = (target) => elements(context, "trigger").some(({ el, props: props2 }) => el.contains(target) && !triggerDisabled(store.get(), props2));
	const kit = createPopup(context, {
		preset: menuPreset,
		behavior: { blur: parent ? "never" : "always" },
		rules: () => ({
			trigger: triggerElement,
			dismiss(reason, { event, focus, returnValue }) {
				if (reason === "focus-out") {
					root().focusTrigger();
					return root().hide({
						reason,
						event,
						focus: false
					});
				}
				hide({
					reason,
					event,
					focus: reason === "outside-press" ? false : focus === true,
					returnValue
				});
			},
			contains(target, event) {
				if ([...children].some((child) => child.treeContains(target))) return true;
				if (bar()?.internal.onTrigger(target)) return true;
				if (event && pressesTrigger(target)) return true;
				const { el, context: context2 } = activeTrigger();
				if (!el?.contains(target)) return false;
				return !context2 || event?.button === 2;
			},
			modal: () => ({
				...modalTriple(root().modalSetting()),
				...parent && { inertAndLock: false }
			}),
			persistent: () => {
				const barElement = bar()?.internal.element();
				return barElement && root().modalSetting() === true ? [barElement] : [];
			},
			parent: parent && (() => parent.internal.layer()),
			presentation: () => parent ? parent.presentation() : bar() || activeTrigger().context ? "popover" : options().presentation,
			onOpenChange(open) {
				parent?.internal.childOpenChanged(id, open);
				bar()?.internal.openChanged(id, open);
				if (open) return;
				session++;
				clearTimeout(hoverTimer);
				safeArea.stop();
				typeahead.reset();
				children.forEach((child) => child.hide({
					reason: "parent-close",
					focus: false
				}));
				store.set({ highlighted: null });
			},
			onEscape: parent ? (event) => {
				hide({
					reason: "escape-key",
					event,
					focus: false
				});
				focusTriggerItem();
			} : void 0,
			open(request, open) {
				const { event } = request;
				if (!(parent ? [...parent.internal.children] : []).every((sibling) => sibling === api || closes(sibling, "submenu-switch"))) return;
				if (bar()?.internal.opening(id, event) === false) return;
				pendingFocus = request.focus ?? "first";
				openedByHover = request.reason === "trigger-hover";
				open(request.by ?? openerOf(event));
			},
			reopen(request) {
				pendingFocus = request.focus ?? "first";
				runPendingFocus()?.focus({ preventScroll: true });
			},
			close({ reason, event }, close) {
				const child = openChild();
				if (child && !withSource(changeSource(reason, event), () => closes(child, "parent-close"))) return;
				const el = popup.element();
				const active = el && activeElement(el.ownerDocument);
				const held = reason === "parent-close" && !!active && composedContains(el, active);
				if (close() && held) focusTriggerItem();
			}
		})
	});
	const popup = kit.internal.popup;
	const presentation = kit.internal.presentation;
	const control = kit.internal.control;
	const { show, hide } = control;
	function root() {
		return parent ? parent.root() : api;
	}
	function entryFor(key) {
		const entry = key === null ? void 0 : entries.get(key);
		return entry?.el.isConnected ? entry : void 0;
	}
	const entryOf = (el) => byElement.get(el);
	function highlight(key, { focus = true, scroll = false } = {}) {
		const found = entryFor(key);
		const child = openChild();
		if (child && found?.el !== child.triggerElement() && key !== null && !closes(child, "submenu-switch")) return;
		store.set({ highlighted: key });
		if (!focus) return;
		if (found) {
			found.el.focus({ preventScroll: true });
			if (scroll) found.el.scrollIntoView({ block: "nearest" });
		} else popup.element()?.focus({ preventScroll: true });
	}
	function openChild() {
		return [...children].find((child) => child.isOpen());
	}
	function closes(menu, reason, event) {
		return !menu.isOpen() || menu.hide({
			reason,
			event,
			focus: false
		});
	}
	function focusTrigger() {
		triggerElement()?.focus({ preventScroll: true });
	}
	let lastHighlighted;
	store.subscribe(() => {
		const next = entryFor(store.get().highlighted)?.el;
		if (next === lastHighlighted) return;
		lastHighlighted?.removeAttribute("data-highlighted");
		next?.setAttribute("data-highlighted", "");
		lastHighlighted = next;
	});
	function focusTriggerItem() {
		const trigger = element("trigger");
		const key = trigger && parent?.internal.entryOf(trigger)?.key;
		if (key !== void 0 && parent) parent.internal.highlight(key);
	}
	function checkboxValue(itemProps) {
		return itemProps.checked ?? store.get().values[itemProps.value] ?? itemProps.defaultChecked ?? false;
	}
	const places = /* @__PURE__ */ new Map();
	store.subscribe(() => {
		const content = props("content");
		if (places.size && !store.get().mounted && !content?.keepMounted) places.clear();
	});
	function placeKey(group, groupProps) {
		if (!groupProps?.unnamed || !store.get().mounted) return;
		let place = places.get(group);
		if (place === void 0) {
			place = places.size;
			places.set(group, place);
		}
		return `radio@${place}`;
	}
	function forgetOtherPlace(group) {
		const place = placeKey(group, props("radio-group", group));
		const { values } = store.get();
		const kept = place && values[place];
		if (place && kept !== void 0 && values[`radio:${group}`] === void 0 && !entries.get(`${group}:${kept}`)) {
			const { [place]: _, ...rest } = values;
			store.set({ values: rest });
		}
	}
	function radioValue(group) {
		const groupProps = props("radio-group", group);
		const place = placeKey(group, groupProps);
		if (groupProps?.value !== void 0) return groupProps.value;
		const { values } = store.get();
		return values[`radio:${group}`] ?? (place && values[place]) ?? groupProps?.defaultValue ?? null;
	}
	function setCheckbox(itemProps, event, reason = "item-press") {
		const next = !checkboxValue(itemProps);
		const details = createDetails({
			reason,
			event
		}, changeSource(reason, event));
		itemProps.onCheckedChange?.(next, details);
		if (details.canceled) return false;
		const shared = createDetails({
			reason,
			event,
			value: itemProps.value
		}, changeSource(reason, event));
		root().options().onCheckedChange?.(next, shared);
		if (shared.canceled) return false;
		if (itemProps.checked === void 0) store.set({ values: {
			...store.get().values,
			[itemProps.value]: next
		} });
		return true;
	}
	function setRadio(group, value, event, reason = "item-press") {
		const groupProps = props("radio-group", group);
		if (radioValue(group) === value) return false;
		const details = createDetails({
			reason,
			event
		}, changeSource(reason, event));
		groupProps?.onValueChange?.(value, details);
		if (details.canceled) return false;
		const shared = createDetails({
			reason,
			event,
			group
		}, changeSource(reason, event));
		root().options().onValueChange?.(value, shared);
		if (shared.canceled) return false;
		if (groupProps?.value === void 0) {
			const place = placeKey(group, groupProps);
			store.set({ values: {
				...store.get().values,
				[`radio:${group}`]: value,
				...place && { [place]: value }
			} });
		}
		return true;
	}
	const api = {
		...control.api,
		id,
		options,
		getPayload: () => store.get().payload,
		focus: () => focusTrigger(),
		show,
		hide,
		parentMenu: () => parent,
		popupElement: () => popup.element(),
		itemProps: (slot, key) => props(slot, key),
		triggerElement,
		focusTriggerItem,
		checkboxValue,
		radioValue,
		forgetOtherPlace,
		setCheckbox,
		setRadio,
		root,
		treeContains,
		isMounted: () => store.get().mounted,
		modalSetting: () => sheetModal(store.get().presentation, options().modal ?? bar()?.internal.modal(), "pointer"),
		menubar: bar,
		presentation: () => store.get().presentation,
		anchor: (el, setting) => control.anchor() ?? (el ? contentAnchor(el, setting, triggerElement) : triggerElement()),
		action(value, event) {
			const top = root();
			if (value !== void 0) top.runAction(value, event);
			top.hide({
				reason: "item-press",
				event,
				focus: "unless-moved"
			});
		},
		runAction: (value, event) => options().onAction?.(value, { event }),
		wait(key, pending, done) {
			const started = session;
			wait(store, key, pending, () => started === session && done());
		},
		isPending: (key) => store.get().pending.includes(key),
		clearError(key) {
			if (store.get().error?.key === key) store.set({ error: null });
		},
		focusTrigger,
		internal: {
			findEntry,
			entryOf,
			children,
			safeArea,
			subscribe: store.subscribe,
			register(el, item) {
				const entry = {
					...item,
					el
				};
				const remove = entries.add(entry);
				byElement.set(el, entry);
				return () => {
					remove();
					if (byElement.get(el) === entry) byElement.delete(el);
				};
			},
			highlight,
			childOpenChanged(childId, open) {
				if (open) {
					clearTimeout(hoverTimer);
					store.set({ openChild: childId });
				} else if (store.get().openChild === childId) store.set({ openChild: null });
			},
			hoverItem(el, event) {
				if (event.pointerType === "touch") return;
				const moved = pointerX !== event.clientX || pointerY !== event.clientY;
				pointerX = event.clientX;
				pointerY = event.clientY;
				if (!moved && store.get().highlighted !== null) return;
				hover(el, event);
			},
			cancelHoverOpen: () => clearTimeout(hoverTimer),
			trackPointer(event) {
				if (event.pointerType === "touch") return;
				pointerX = event.clientX;
				pointerY = event.clientY;
			},
			popup,
			presentation,
			firstTrigger: kit.internal.firstTrigger,
			layer: () => popup.layer(),
			barArrow,
			barKeydown,
			runPendingFocus,
			onKeyDown,
			pointerPress,
			takeOver: control.takeOver,
			contextOpen,
			consumePressClick() {
				const pressed = pressClick;
				pressClick = false;
				return pressed;
			}
		}
	};
	function hover(el, event) {
		const entry = entryOf(el);
		if (!entry) return;
		const child = openChild();
		if (child && child.triggerElement() !== el) {
			if (safeArea.contains({
				x: event.clientX,
				y: event.clientY
			}, () => hover(el, event))) return;
			safeArea.stop();
			if (!closes(child, "submenu-switch", event)) return;
		}
		if (store.get().highlighted !== entry.key || document.activeElement !== el) highlight(entry.key);
		clearTimeout(hoverTimer);
		if (entry.openSubmenu && !entry.disabled() && store.get().presentation !== "sheet") hoverTimer = setTimeout(() => !entry.disabled() && entry.openSubmenu("none", "trigger-hover", event), options().delay ?? 100);
	}
	let pressClick = false;
	let openedByHover = false;
	function barArrow(by, event) {
		const result = bar()?.internal.menuArrow(id, by, event);
		if (result === "close") hide({
			reason: "escape-key",
			event
		});
		return !!result;
	}
	function barKeydown(event, el, key, props2) {
		const focus = bar().internal.triggerKeydown(event, id, el, triggerDisabled(store.get(), props2));
		if (focus) show({
			focus,
			event,
			trigger: key,
			payload: props2.payload
		});
	}
	function pointerPress(trigger, event, key, payload) {
		pressClick = true;
		const { open, trigger: active } = store.get();
		const opening = !open || active !== null && active !== key;
		if (!open) show({
			focus: "popup",
			event,
			trigger: key,
			payload
		});
		else if (opening) control.takeOver({
			trigger: key,
			payload,
			reason: "trigger-press",
			event
		});
		else if (!openedByHover) hide({
			reason: "trigger-press",
			event
		});
		else requestAnimationFrame(() => {
			const active2 = activeElement(trigger.ownerDocument);
			if (store.get().open && active2 && composedContains(trigger, active2)) highlight(store.get().highlighted);
		});
		openedByHover = false;
		const start = {
			x: event.clientX,
			y: event.clientY
		};
		const off = on(window, "pointerup", (up) => {
			off();
			const target = up.composedPath()[0];
			if (!composedContains(trigger, target)) pressClick = false;
			if (!opening) return;
			const held = up.timeStamp - event.timeStamp >= 200;
			const moved = Math.hypot(up.clientX - start.x, up.clientY - start.y) > 4;
			if (!held || !moved && composedContains(trigger, target)) return;
			const item = composedClosest(target, itemSelector);
			const entry = item && findEntry(item);
			if (entry && !entry.entry.disabled() && !entry.entry.openSubmenu) entry.entry.activate(up);
			else if (!item && !composedContains(trigger, target) && !root().treeContains(target)) hide({
				reason: "trigger-release",
				event: up,
				focus: false
			});
		});
	}
	function contextOpen(at, { event, by, key, payload }) {
		if (store.get().open) {
			control.takeOver({
				trigger: key,
				payload,
				anchor: at,
				reason: "trigger-press",
				event
			});
			if (by === "keyboard") show({
				focus: "first",
				event
			});
			return;
		}
		show({
			focus: by === "keyboard" ? "first" : "popup",
			event,
			by,
			anchor: at,
			trigger: key,
			payload
		});
	}
	function findEntry(el) {
		const entry = entryOf(el);
		if (entry) return { entry };
		for (const child of children) {
			const found = child.internal.findEntry(el);
			if (found) return found;
		}
	}
	function treeContains(target) {
		const el = popup.element() ?? element("content");
		if (el && composedContains(el, target)) return true;
		return [...children].some((child) => child.treeContains(target));
	}
	function shownEntries() {
		const list = entries.list();
		const el = popup.element();
		return el && rendered(el) ? list.filter((entry) => rendered(entry.el)) : list;
	}
	function runPendingFocus() {
		const focus = pendingFocus;
		pendingFocus = "none";
		const list = shownEntries();
		if (focus === "first" && list.length) highlight(list[0].key, { scroll: true });
		else if (focus === "last" && list.length) highlight(list.at(-1).key, { scroll: true });
		else if (focus === "popup") return popup.element();
	}
	function onKeyDown(event) {
		if (event.target.closest("[role=\"menu\"]") !== popup.element()) return;
		const list = shownEntries();
		const currentKey = entryOf(document.activeElement)?.key ?? store.get().highlighted;
		const index = list.findIndex((entry) => entry.key === currentKey);
		const current = list[index];
		const loop = options().loop ?? true;
		const move = (next) => {
			event.preventDefault();
			if (!list.length) return;
			const clamped = loop ? (next + list.length) % list.length : Math.max(0, Math.min(list.length - 1, next));
			highlight(list[clamped].key, { scroll: true });
		};
		const rtl = isRTL(popup.element());
		switch (rtl && event.key === "ArrowRight" ? "ArrowLeft" : rtl && event.key === "ArrowLeft" ? "ArrowRight" : event.key) {
			case "ArrowDown": return move(index === -1 ? 0 : index + 1);
			case "ArrowUp": return move(index === -1 ? list.length - 1 : index - 1);
			case "Home":
			case "PageUp": return move(0);
			case "End":
			case "PageDown": return move(list.length - 1);
			case "ArrowRight":
				if (current?.openSubmenu && !current.disabled()) {
					event.preventDefault();
					current.openSubmenu("first", "trigger-press", event);
				} else if (root().internal.barArrow(1, event)) event.preventDefault();
				return;
			case "ArrowLeft":
				if (parent) {
					event.preventDefault();
					hide({
						reason: "escape-key",
						event,
						focus: false
					});
					focusTriggerItem();
				} else if (barArrow(-1, event)) event.preventDefault();
				return;
			case "Escape": {
				event.preventDefault();
				const child = openChild();
				if (child) {
					child.hide({
						reason: "escape-key",
						event,
						focus: false
					});
					return;
				}
				if (parent) {
					hide({
						reason: "escape-key",
						event,
						focus: false
					});
					focusTriggerItem();
				} else hide({
					reason: "escape-key",
					event
				});
				return;
			}
			case "Tab": return popup.keydown(event);
			case "Enter":
			case " ":
				if (event.key === " " && typeahead.active()) {
					const found = typeahead(" ", list.map((entry) => entry.label()), index);
					if (found !== -1) {
						event.preventDefault();
						highlight(list[found].key, { scroll: true });
						return;
					}
					typeahead.reset();
				}
				if (!current || current.disabled() || current.openSubmenu || current.el.matches("a[href]")) {
					event.preventDefault();
					if (!current || current.disabled()) return;
					const el = current.el;
					if (current.openSubmenu) current.openSubmenu("first", "trigger-press", event);
					else withSource(sourceOf(event), () => el.click());
					return;
				}
				current.activate(event);
				event.preventDefault();
				return;
		}
		if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
			const found = typeahead(event.key, list.map((entry) => entry.label()), index);
			if (found !== -1) {
				event.preventDefault();
				highlight(list[found].key, { scroll: true });
			}
		}
	}
	return api;
}
var rendered = (el) => !el.closest("[inert]") && (el.checkVisibility?.({ visibilityProperty: true }) ?? !el.closest("[hidden]"));
var menuApi = menuApiBody;
var triggerDisabled = (state, props) => !!props.disabled || state.barDisabled;
// node_modules/@ui-sdk/core/dist/components/menu/menu-parts.js
var menuGroupLabelledBy = (state, id, group) => state.groupLabels.includes(group) ? `${id}-label-${idPart(group)}` : void 0;
var inMenubar = (state, part) => state.barred ? part.api.menubar() : void 0;
var firstTrigger = (state, part) => state.trigger === null ? firstAsleep(part, "trigger") ?? part.api.internal.firstTrigger() : void 0;
var namedByTrigger = (state, nested) => !state.named && (nested || (state.trigger === null ? state.triggers.length > 0 : state.triggers.includes(state.trigger)));
var triggerElement = (state, key) => state.triggerElements[key] ?? "button";
var unreadByItems = {
	open: [],
	mounted: [],
	presentation: [],
	openChild: [],
	trigger: [],
	payload: [],
	barStop: [],
	barDisabled: [],
	groupLabels: [],
	triggers: [],
	triggerElements: [],
	shortcutItems: [],
	named: []
};
var menuKeys = Object.keys({
	nested: 0,
	barred: 0,
	open: 0,
	mounted: 0,
	highlighted: 0,
	values: 0,
	presentation: 0,
	openChild: 0,
	apple: 0,
	trigger: 0,
	payload: 0,
	barStop: 0,
	barDisabled: 0,
	groupLabels: 0,
	triggers: 0,
	triggerElements: 0,
	shortcutItems: 0,
	pending: 0,
	error: 0,
	named: 0
});
var unreadBesides = (...read) => Object.fromEntries(menuKeys.filter((key) => !read.includes(key)).map((key) => [key, []]));
var menuSlots = (slot) => ({
	trigger: slot({
		props: {
			id: "id",
			disabled: "boolean",
			focusableWhenDisabled: "boolean",
			payload: "value",
			shortcut: "string"
		},
		selects: selects({
			values: [],
			presentation: [],
			openChild: [],
			payload: [],
			groupLabels: [],
			triggers: [],
			shortcutItems: [],
			apple: ({ props }) => props.shortcut ? [true, false] : [],
			triggerElements: ({ key }) => [key]
		}),
		role: (state, part) => {
			if (state.nested || inMenubar(state, part)) return "menuitem";
			return triggerElement(state, part.key) === "other" ? "button" : void 0;
		},
		roles: ["menuitem", "button"],
		focus: "roving",
		state: (state, { key, props }) => ({
			open: state.open && (state.nested || state.trigger === null || state.trigger === key),
			disabled: triggerDisabled(state, props)
		}),
		attrs: (state, part) => {
			const { id, key, props } = part;
			if (state.nested) return {
				...popupTriggerAttrs({
					...state,
					trigger: null
				}, id, "menu"),
				tabindex: "-1",
				"aria-disabled": props.disabled ? "true" : void 0,
				"data-disabled": props.disabled ? "" : void 0
			};
			const menubar = inMenubar(state, part);
			if (menubar) {
				const disabled = triggerDisabled(state, props);
				const stop = state.barStop ?? menubar.internal.isStop(id, !disabled);
				return {
					...popupTriggerAttrs(state, id, "menu", key, firstTrigger(state, part)),
					type: "button",
					tabindex: stop ? "0" : "-1",
					"aria-disabled": disabled ? "true" : void 0,
					"data-disabled": disabled ? "" : void 0,
					"aria-keyshortcuts": props.shortcut ? ariaKeyshortcuts(props.shortcut, state.apple) : void 0
				};
			}
			return {
				...popupTriggerAttrs(state, id, "menu", key, firstTrigger(state, part)),
				...buttonElementAttrs(triggerElement(state, key), {
					type: "button",
					disabled: !!props.disabled,
					focusable: !!props.focusableWhenDisabled
				}),
				"data-disabled": props.disabled ? "" : void 0,
				"aria-keyshortcuts": props.shortcut ? ariaKeyshortcuts(props.shortcut, state.apple) : void 0
			};
		},
		on: {
			keydown(event, { api, el, key, props }) {
				if (api.root() !== api) return;
				if (api.menubar()) return api.internal.barKeydown(event, el, key, props);
				if (props.disabled) return;
				const native = el.tagName === "BUTTON";
				const payload = props.payload;
				if (event.key === "ArrowDown" || !native && (event.key === "Enter" || event.key === " ")) {
					event.preventDefault();
					api.show({
						focus: "first",
						event,
						trigger: key,
						payload
					});
				} else if (event.key === "ArrowUp") {
					event.preventDefault();
					api.show({
						focus: "last",
						event,
						trigger: key,
						payload
					});
				}
			},
			pointerdown(event, { api, el, key, props, store }) {
				if (api.root() !== api || event.button !== 0 || event.pointerType === "touch") return;
				if (triggerDisabled(store.get(), props)) return;
				api.internal.pointerPress(el, event, key, props.payload);
			},
			pointermove(event, context) {
				if (isAsleep(context)) return;
				const { api, el, id } = context;
				api.parentMenu()?.internal.hoverItem(el, event);
				api.menubar()?.internal.hoverMove(id, event);
			},
			pointerenter(event, context) {
				if (isAsleep(context)) return;
				context.api.menubar()?.internal.hover(context.id, event);
			},
			pointerleave(event, context) {
				if (isAsleep(context) || event.pointerType === "touch") return;
				const { api, id } = context;
				const popup = api.popupElement();
				api.menubar()?.internal.leave(id, event, popup);
				if (api.isOpen() && popup) api.parentMenu()?.internal.safeArea.start({
					x: event.clientX,
					y: event.clientY
				}, popup);
				else api.parentMenu()?.internal.cancelHoverOpen();
			}
		},
		press({ api, key, props, el, store }, event) {
			if (api.root() !== api) {
				if (props.disabled || el?.getAttribute("aria-disabled") === "true") return;
				if (!api.isOpen()) {
					api.show({
						focus: event?.detail === 0 ? "first" : "none",
						event,
						reason: "trigger-press"
					});
					return;
				}
				if (api.presentation() !== "sheet") return;
				api.hide({
					reason: "trigger-press",
					event,
					focus: false
				});
				api.focusTriggerItem();
				return;
			}
			if (triggerDisabled(store.get(), props) || api.internal.consumePressClick()) return;
			const active = store.get().trigger;
			if (api.isOpen() && active !== null && active !== key) return api.internal.takeOver({
				trigger: key,
				payload: props.payload,
				reason: "trigger-press",
				event
			});
			if (api.isOpen()) api.hide({
				reason: "trigger-press",
				event
			});
			else api.show({
				focus: "first",
				event,
				reason: "trigger-press",
				trigger: key,
				payload: props.payload
			});
		},
		asleep(el, part) {
			const { store, key, id } = part;
			checkName(el, "The trigger", {
				component: "menu",
				id
			});
			trackInput();
			const state = store.get();
			if (state.nested) return;
			const change = {};
			if (state.trigger === null) change.trigger = key;
			const element = buttonElement(el);
			if (!inMenubar(state, part) && triggerElement(state, key) !== element) change.triggerElements = {
				...state.triggerElements,
				[key]: element
			};
			if (change.trigger !== void 0 || change.triggerElements) store.set(change);
			if (store.get().trigger === key && !el.hasAttribute("id")) el.id = `${id}-trigger`;
			const cleanups = [
				keyWhileBound(store, "triggers", key),
				bindPartShortcut(() => part.props.shortcut, (event) => {
					if (triggerDisabled(store.get(), part.props)) return;
					const api = awake(part);
					if (api.isOpen()) api.hide({
						reason: "shortcut",
						event
					});
					else api.show({
						focus: "first",
						event,
						trigger: key,
						payload: part.props.payload,
						reason: "shortcut"
					});
				}, { layer: el }, (listener) => onProps(part, listener), store),
				bindItemShortcuts(store, el, (value, event) => awake(part).runAction(value, event)),
				() => {
					if (store.get().trigger === key && !store.get().open) store.set({ trigger: null });
					setTimeout(() => {
						const api = part.api;
						if (store.get().trigger === key && api?.isOpen() && api.popupElement() && !api.triggerElement()) api.hide({ reason: "imperative" });
					});
				}
			];
			return () => cleanups.forEach((cleanup) => cleanup());
		},
		bind(el, { api, store, key, id }) {
			const parentMenu = api.parentMenu();
			if (parentMenu) return parentMenu.internal.register(el, {
				key: el.id,
				kind: "submenu",
				label: () => labelOf(el),
				disabled: () => !!api.itemProps("trigger", key)?.disabled || el.getAttribute("aria-disabled") === "true",
				activate: (event) => api.show({
					focus: "first",
					event,
					reason: "trigger-press"
				}),
				openSubmenu: (focus, reason, event) => api.show({
					focus,
					reason,
					event
				})
			});
			const menubar = api.menubar();
			if (!menubar) return;
			const latest = () => api.itemProps("trigger", key) ?? {};
			const follow = () => {
				const stop = menubar.internal.stop();
				store.set({
					barStop: stop === null ? store.get().barStop : stop === id,
					barDisabled: menubar.internal.disabled()
				});
			};
			const cleanups = [menubar.internal.join(id, el, {
				isOpen: api.isOpen,
				disabled: () => triggerDisabled(store.get(), latest()),
				open: (options) => api.show({
					...options,
					trigger: key,
					payload: latest().payload
				}),
				close: (options) => api.hide(options)
			}), menubar.internal.subscribe(follow)];
			follow();
			return () => cleanups.forEach((cleanup) => cleanup());
		}
	}),
	content: slot({
		props: {
			side: "string",
			align: "string",
			sideOffset: "number",
			alignOffset: "number",
			collisionPadding: "number",
			arrowPadding: "number",
			container: "value",
			anchor: "string",
			finalFocus: "string",
			keepMounted: "boolean"
		},
		selects: selects(unreadBesides("open", "mounted", "nested", "presentation", "payload", "trigger", "triggers", "named")),
		connect: registerPopupElement,
		role: "menu",
		keys: [
			"ArrowDown",
			"ArrowUp",
			"ArrowRight",
			"ArrowLeft",
			"Home",
			"End",
			"PageUp",
			"PageDown",
			"Enter",
			" ",
			"Escape",
			"Tab",
			"typeahead"
		],
		state: (state, part) => ({
			open: state.open,
			nested: state.nested,
			presentation: state.presentation,
			payload: state.nested ? part.api.root().getPayload() : state.payload
		}),
		present: (state, { props }) => state.mounted || !!props.keepMounted,
		attrs: (state, { id }) => ({
			...popupContentAttrs(state, id),
			"aria-labelledby": namedByTrigger(state, state.nested) ? `${id}-trigger` : void 0,
			"data-presentation": state.presentation,
			"data-nested": state.nested ? "" : void 0
		}),
		on: {
			keydown: (event, { api }) => api.internal.onKeyDown(event),
			focusin(event, { api, store }) {
				const entry = api.internal.entryOf(event.target);
				if (entry && store.get().highlighted !== entry.key) store.set({ highlighted: entry.key });
			},
			pointermove: (event, { api }) => api.internal.trackPointer(event),
			pointerenter(event, { api }) {
				api.parentMenu()?.internal.safeArea.stop();
				api.menubar()?.internal.enterMenu();
			},
			pointerleave(event, { api, store, el }) {
				if (event.pointerType === "touch") return;
				const target = event.relatedTarget;
				if (target && el.contains(target)) return;
				if (api.internal.children.size && [...api.internal.children].some((child) => child.isOpen())) return;
				if (store.get().highlighted !== null) api.internal.highlight(null);
			}
		},
		bind(el, part) {
			const { api, key, props: initial, store } = part;
			adoptPlatform(store);
			const parentMenu = api.parentMenu();
			const props = () => api.itemProps("content", key) ?? initial;
			let firstItem;
			const name = () => {
				const named = el.hasAttribute("aria-label");
				if (named !== !!store.get().named) later(store, (draft) => {
					draft.named = named;
				});
			};
			name();
			const observer = new MutationObserver(name);
			observer.observe(el, { attributeFilter: ["aria-label"] });
			const unbind = api.internal.presentation.bind(el, {
				anchor: () => api.anchor(el, props().anchor),
				position: () => {
					const trigger = api.triggerElement();
					firstItem ??= parentMenu ? firstItemOffset(el) : 0;
					const latest = props();
					return placementOptions(latest, {
						side: latest.side ?? (parentMenu || api.menubar()?.internal.orientation() === "vertical" ? isRTL(trigger) ? "left" : "right" : "bottom"),
						align: "start",
						sideOffset: parentMenu ? 0 : 4,
						alignOffset: -firstItem
					});
				},
				rendered: (listener) => onProps(part, listener),
				initialFocus: api.internal.runPendingFocus,
				drillIn: parentMenu && (() => [parentMenu.popupElement(), api.triggerElement()])
			});
			return () => {
				observer.disconnect();
				unbind?.();
			};
		}
	}),
	viewport: slot({
		selects: selects(unreadBesides("presentation", "nested")),
		present: (state) => state.presentation === "sheet" && !state.nested
	}),
	item: slot({
		props: {
			id: "id",
			value: "string",
			label: "string",
			disabled: "boolean",
			destructive: "boolean",
			shortcut: "string",
			closeOnSelect: "boolean",
			onSelect: "action"
		},
		selects: selects({
			...unreadByItems,
			highlighted: ({ key }) => [key],
			pending: ({ key }) => [key],
			values: []
		}),
		role: "menuitem",
		focus: "roving",
		state: (state, { key, props }) => ({
			highlighted: state.highlighted === key,
			disabled: !!props.disabled,
			pending: state.pending.includes(key),
			error: state.error?.key === key ? state.error.reason : void 0
		}),
		attrs: (state, { id, key, props }) => ({
			id: `${id}-item-${idPart(key)}`,
			tabindex: "-1",
			"aria-disabled": props.disabled || state.pending.includes(key) ? "true" : void 0,
			"aria-busy": state.pending.includes(key) ? "true" : void 0,
			"data-disabled": props.disabled ? "" : void 0,
			"data-pending": state.pending.includes(key) ? "" : void 0,
			"data-destructive": props.destructive ? "" : void 0,
			"aria-keyshortcuts": props.shortcut ? ariaKeyshortcuts(props.shortcut, state.apple) : void 0
		}),
		on: { pointermove: (event, { api, el }) => api.internal.hoverItem(el, event) },
		press: ({ api, key, props }, event) => activateItem(api, key, props, event),
		bind(el, { api, key, props, id }) {
			if (!props.label && !labelOf(el).trim()) warn("An item has no text. Pass a label so typeahead can find it.", {
				component: "menu",
				id
			});
			const current = () => api.itemProps("item", key) ?? props;
			const cleanups = [on(el, "click", (event) => linkClick(api, key, current, el, event)), api.internal.register(el, {
				key,
				kind: "item",
				label: () => current().label ?? labelOf(el),
				disabled: () => el.getAttribute("aria-disabled") === "true",
				activate: (event) => activateItem(api, key, current(), event)
			})];
			return () => cleanups.forEach((cleanup) => cleanup());
		}
	}),
	group: slot({
		props: { id: "id" },
		selects: selects(unreadBesides("groupLabels")),
		role: "group",
		attrs: (state, { id, key }) => ({ "aria-labelledby": menuGroupLabelledBy(state, id, key) })
	}),
	"group-label": slot({
		props: { group: "string" },
		selects: selects(unreadBesides()),
		attrs: (state, { id, props }) => ({ id: `${id}-label-${idPart(props.group ?? "")}` }),
		bind: (el, { store, props }) => keyWhileBound(store, "groupLabels", props.group)
	}),
	separator: slot({
		selects: selects(unreadBesides()),
		role: "separator",
		attrs: () => ({ "aria-orientation": "horizontal" })
	}),
	shortcut: slot({
		selects: selects({ values: [] }),
		attrs: () => ({
			"aria-hidden": "true",
			translate: "no"
		})
	})
});
var menuSlot = (definition) => definition;
var menuCheckable = /* @__PURE__ */ (() => ({ slots: {
	"checkbox-item": menuSlot({
		props: {
			value: "string",
			label: "string",
			disabled: "boolean",
			checked: "boolean",
			defaultChecked: "boolean",
			onCheckedChange: "callback",
			closeOnSelect: "boolean"
		},
		selects: selects({
			...unreadByItems,
			highlighted: ({ key }) => [key],
			values: ({ props }) => [props.value]
		}),
		role: "menuitemcheckbox",
		focus: "roving",
		state: (state, { key, props, api }) => ({
			highlighted: state.highlighted === key,
			disabled: !!props.disabled,
			checked: api.checkboxValue(props)
		}),
		attrs: (state, { id, key, props, api }) => {
			const checked = api.checkboxValue(props);
			return {
				id: `${id}-item-${idPart(key)}`,
				tabindex: "-1",
				"aria-checked": String(checked),
				"aria-disabled": props.disabled ? "true" : void 0,
				"data-disabled": props.disabled ? "" : void 0,
				...checkedAttrs(checked)
			};
		},
		on: { pointermove: (event, { api, el }) => api.internal.hoverItem(el, event) },
		press: ({ api, props }, event) => toggleCheckbox(api, props, event),
		bind(el, { api, key, props }) {
			return api.internal.register(el, {
				key,
				kind: "checkbox",
				label: () => (api.itemProps("checkbox-item", key) ?? props).label ?? labelOf(el),
				disabled: () => el.getAttribute("aria-disabled") === "true",
				activate: (event) => toggleCheckbox(api, api.itemProps("checkbox-item", key) ?? props, event)
			});
		}
	}),
	"radio-group": menuSlot({
		props: {
			name: "id",
			unnamed: "boolean",
			value: "string",
			defaultValue: "string",
			onValueChange: "callback"
		},
		selects: selects({
			...unreadBesides("groupLabels"),
			values: ({ props }) => [`radio:${props.name}`]
		}),
		role: "group",
		state: (state, { props, api }) => ({ value: api.radioValue(props.name) }),
		attrs: (state, { id, props }) => ({ "aria-labelledby": menuGroupLabelledBy(state, id, props.name) }),
		bind(el, { api, props }) {
			queueMicrotask(() => api.forgetOtherPlace(props.name));
		}
	}),
	"radio-item": menuSlot({
		props: {
			group: {
				kind: "string",
				from: "radio-group.name"
			},
			value: "string",
			label: "string",
			disabled: "boolean",
			closeOnSelect: "boolean"
		},
		selects: selects({
			...unreadByItems,
			highlighted: ({ key, props }) => [`${props.group}:${key}`],
			values: ({ props }) => [`radio:${props.group}`]
		}),
		role: "menuitemradio",
		focus: "roving",
		state: (state, { key, props, api }) => ({
			highlighted: state.highlighted === `${props.group}:${key}`,
			disabled: !!props.disabled,
			checked: api.radioValue(props.group) === props.value
		}),
		attrs: (state, { id, key, props, api }) => {
			const checked = api.radioValue(props.group) === props.value;
			return {
				id: `${id}-item-${idPart(props.group ?? "")}-${idPart(key)}`,
				tabindex: "-1",
				"aria-checked": String(checked),
				"aria-disabled": props.disabled ? "true" : void 0,
				"data-disabled": props.disabled ? "" : void 0,
				...checkedAttrs(checked)
			};
		},
		on: { pointermove: (event, { api, el }) => api.internal.hoverItem(el, event) },
		press: ({ api, props }, event) => selectRadio(api, props, event),
		bind(el, { api, key, props }) {
			return api.internal.register(el, {
				key: `${props.group}:${key}`,
				kind: "radio",
				label: () => (api.itemProps("radio-item", key) ?? props).label ?? labelOf(el),
				disabled: () => el.getAttribute("aria-disabled") === "true",
				activate: (event) => selectRadio(api, api.itemProps("radio-item", key) ?? props, event)
			});
		}
	}),
	"item-indicator": menuSlot({
		props: {
			id: "id",
			item: "string",
			itemKey: "string",
			group: "string",
			keepMounted: "boolean"
		},
		selects: selects({
			...unreadBesides(),
			values: ({ props, api }) => [indicatorEntry(api, props)]
		}),
		present: (state, { props, api }) => !!props.keepMounted || indicatorState(api, props).checked,
		state: (state, { props, api }) => indicatorState(api, props),
		attrs: (state, { props, api }) => {
			const { checked, disabled } = indicatorState(api, props);
			return {
				"aria-hidden": "true",
				...checkedAttrs(checked),
				"data-disabled": disabled ? "" : void 0
			};
		},
		bind: (el, { api, props }) => indicatorState(api, props).checked ? animateEntering(el) : void 0
	})
} }))();
function indicatorEntry(api, props) {
	if (props.item === "checkbox-item") return props.itemKey;
	const item = api.itemProps(props.item, props.itemKey);
	return `radio:${props.group ?? item?.group}`;
}
function indicatorState(api, props) {
	const item = api.itemProps(props.item, props.itemKey);
	if (!item) return {
		checked: false,
		disabled: false
	};
	return {
		checked: props.item === "checkbox-item" ? api.checkboxValue(item) : api.radioValue(props.group ?? item.group) === item.value,
		disabled: !!item.disabled
	};
}
function firstItemOffset(el) {
	const style = getComputedStyle(el);
	return (parseFloat(style.paddingTop) || 0) + (parseFloat(style.borderTopWidth) || 0);
}
var taken = /* @__PURE__ */ new WeakSet();
function activateItem(api, key, props, event, selection = event ?? selectEvent()) {
	if (props.disabled || api.isPending(key)) return;
	if (event) taken.add(event);
	api.clearError(key);
	const results = [props.onSelect?.(selection)];
	const prevented = selection.defaultPrevented;
	if (!prevented && props.value !== void 0) results.push(api.root().runAction(props.value, event));
	const closes = !prevented && props.closeOnSelect !== false;
	const pending = results.filter(isPromise);
	if (pending.length) api.wait(key, Promise.all(pending), () => closes && api.action(void 0, event));
	else if (closes) api.action(void 0, event);
}
function linkClick(api, key, props, el, event) {
	if (!el.matches("a[href]") || opensElsewhere(event, el)) return;
	const done = (last) => {
		if (last === event && event.defaultPrevented && !taken.has(event)) activateItem(api, key, props(), event, selectEvent());
	};
	el.ownerDocument.defaultView?.addEventListener("click", done, { once: true });
}
function toggleCheckbox(api, props, event) {
	if (props.disabled) return;
	if (api.setCheckbox(props, event) && props.closeOnSelect) api.action(void 0, event);
}
function selectRadio(api, props, event) {
	if (props.disabled) return;
	const group = props.group;
	if ((api.radioValue(group) === props.value || api.setRadio(group, props.value, event)) && props.closeOnSelect) api.action(void 0, event);
}
// node_modules/@ui-sdk/core/dist/components/menu/menu.js
function createMenuController() {
	return createPopupController();
}
var menu = /* @__PURE__ */ definePrimitive({
	name: "menu",
	options: {
		container: "value",
		open: "boolean",
		defaultOpen: "boolean",
		onOpenChange: "callback",
		onOpenChangeComplete: "callback",
		onPayloadChange: "callback",
		onAction: "action",
		pendingAnnouncement: "string",
		onCheckedChange: "callback",
		onValueChange: "callback",
		items: "value",
		itemShortcuts: "boolean",
		loop: "boolean",
		delay: "number",
		presentation: "string",
		controller: "value",
		modal: pointerModalAttribute,
		dismissible: "boolean",
		onDismissAttempt: "callback",
		parent: "value",
		menubar: "value"
	},
	state: (options) => ({
		nested: !!options.parent,
		barred: !options.parent && !!options.menubar,
		open: options.defaultOpen ?? false,
		mounted: options.open ?? options.defaultOpen ?? false,
		highlighted: null,
		values: {},
		presentation: "popover",
		openChild: null,
		apple: initialApple(),
		trigger: null,
		payload: void 0,
		barStop: null,
		barDisabled: !options.parent && !!options.menubar?.()?.internal.disabled(),
		groupLabels: [],
		triggers: [],
		triggerElements: {},
		shortcutItems: void 0,
		pending: [],
		error: null
	}),
	live: ["highlighted", "shortcutItems"],
	asleep: (options) => options.open === void 0 && !options.defaultOpen && !options.controller && !options.parent && !options.menubar,
	sync: (options) => ({
		shortcutItems: options.itemShortcuts === false ? void 0 : options.items,
		...options.open === void 0 ? {} : { open: options.open }
	}),
	api: (context) => {
		const api = menuApi(context);
		const parent = context.options().parent;
		parent?.internal.children.add(api);
		context.onDestroy(() => parent?.internal.children.delete(api));
		return api;
	},
	slots: menuSlots,
	agent: { actions: ["setOpen"] }
});
// node_modules/@ui-sdk/solid/dist/solid/menubar-context.js
var MenubarContext = createContext(null);
// node_modules/@ui-sdk/solid/dist/solid/menu.jsx
var parts = createParts(menu, {
	separator: "div",
	shortcut: "span"
});
var menuMeta = /* @__PURE__ */ new WeakMap();
var GroupContext = createContext(null);
var RadioGroupContext = createContext(null);
var ItemContext = createContext(null);
function useMenu() {
	const context = useNearest(menu);
	if (!context) throw new Error("Menu parts must be used inside <Menu>.");
	return context;
}
var Menu = /* @__PURE__ */ rootScope(function Menu2(props) {
	const menubar = useContext(MenubarContext);
	const options = omit(props, "children", "container");
	const menu$1 = usePrimitive(menu, menubar ? () => ({
		...options,
		menubar: () => menubar.api
	}) : () => options);
	if (untrack(() => !isStatic(props, "controller") || props.controller != null)) useControllerEntry(() => props.controller, menu$1);
	const ownContent = mayHaveProp(props, "items") ? createChildFlag() : void 0;
	const hasContainer = mayHaveProp(props, "container", true);
	menuMeta.set(menu$1, {
		container: hasContainer ? () => props.container : noContainer,
		apple: appleSignal(menu$1),
		setOwnContent: ownContent?.[1]
	});
	const children = () => menubar ? createComponent(MenubarContext, {
		value: null,
		get children() {
			return props.children;
		}
	}) : props.children;
	if (!ownContent) return providePrimitive(menu$1, children);
	const [hasContent] = ownContent;
	return providePrimitive(menu$1, () => [memo(children), memo(() => {
		return memo(() => {
			return !!(props.items && !hasContent());
		})() ? createComponent(MenuDataContent, { get items() {
			return props.items ?? [];
		} }) : void 0;
	})]);
});
function MenuDataContent(props) {
	return renderMenuContent({ get children() {
		return createComponent(MenuItems, { get items() {
			return props.items;
		} });
	} }, false);
}
var withState = (children, state) => typeof children === "function" ? children(state) : children;
function appleSignal(menu) {
	const owner = getOwner();
	let apple;
	return () => {
		if (!apple) {
			const [read, write] = createSignal(menu.state.apple, { ownedWrite: true });
			apple = read;
			{
				const unsubscribe = menu.instance.subscribe(() => write(menu.state.apple));
				runWithOwner(owner, () => onCleanup(unsubscribe));
			}
		}
		return apple();
	};
}
function MenuTrigger(props) {
	const nearest = useNearest(menu) ?? null;
	const rest = omit(props, "disabled", "focusableWhenDisabled", "payload", "shortcut", "controller");
	const trigger = () => ({
		disabled: props.disabled,
		focusableWhenDisabled: props.focusableWhenDisabled,
		payload: props.payload,
		shortcut: props.shortcut
	});
	if (nearest && untrack(() => isStatic(props, "controller") && props.controller == null)) return triggerPart(nearest, "trigger", "button", trigger, rest);
	return withTarget(useControllerTarget(() => props.controller, nearest), (menu) => triggerPart(menu, "trigger", "button", trigger, rest), () => renderStatic("button", () => ({
		attrs: {},
		state: {
			open: false,
			disabled: !!props.disabled
		}
	}), merge(rest, {
		type: "button",
		get disabled() {
			return props.disabled && !props.focusableWhenDisabled;
		},
		get "aria-disabled"() {
			return props.disabled && props.focusableWhenDisabled || void 0;
		}
	})));
}
function triggerPart(menu, slot, tag, trigger, props) {
	const id = createUniqueId();
	return usePart(menu, slot, () => ({
		id,
		...trigger()
	}), props, tag);
}
function renderMenuContent(props, registerOwn) {
	const menu = useMenu();
	const content = () => ({
		side: props.side,
		align: props.align,
		sideOffset: props.sideOffset,
		alignOffset: props.alignOffset,
		collisionPadding: props.collisionPadding,
		arrowPadding: props.arrowPadding,
		anchor: props.anchor,
		finalFocus: props.finalFocus,
		keepMounted: props.keepMounted
	});
	const nested = menu.state.nested;
	const meta = menuMeta.get(menu);
	if (registerOwn && !nested && meta?.setOwnContent) {
		meta.setOwnContent(true);
		onCleanup(() => meta.setOwnContent(false));
	}
	return createComponent(Show, {
		get when() {
			return menu.present("content", content);
		},
		get children() {
			return (() => {
				const rest = omit(props, "side", "align", "sideOffset", "alignOffset", "collisionPadding", "arrowPadding", "anchor", "finalFocus", "keepMounted", "container");
				const element = () => usePart(menu, "content", content, rest, "div");
				if (nested) return element();
				const target = resolvePopupContainer(props, meta?.container ?? noContainer);
				return renderPopup(() => sheetViewport(menu, element), target);
			})();
		}
	});
}
function MenuContent(props) {
	return renderMenuContent(props, true);
}
function MenuItem(props) {
	const menu = useMenu();
	const id = createUniqueId();
	const item = () => ({
		id,
		value: props.value,
		label: props.label,
		disabled: props.disabled,
		shortcut: props.shortcut,
		closeOnSelect: props.closeOnSelect,
		destructive: props.destructive,
		onSelect: props.onSelect
	});
	const rest = omit(props, "value", "label", "disabled", "shortcut", "closeOnSelect", "destructive", "onSelect");
	if (untrack(() => isStatic(props, "shortcut") && !props.shortcut)) return usePart(menu, "item", item, rest, "div");
	const apple = menuMeta.get(menu)?.apple ?? (() => false);
	const withShortcut = merge(rest, { get children() {
		return (state) => [memo(() => {
			return withState(rest.children, state);
		}), createComponent(Show, {
			get when() {
				return props.shortcut;
			},
			children: (shortcut) => createComponent(MenuShortcut, { get children() {
				return formatShortcut(shortcut(), apple());
			} })
		})];
	} });
	return usePart(menu, "item", item, withShortcut, "div");
}
var MenuShortcut = parts.Shortcut;
function MenuCheckboxItem(props) {
	const menu = useMenu();
	menu.instance.use(menuCheckable);
	const item = () => ({
		value: props.value,
		label: props.label,
		disabled: props.disabled,
		checked: props.checked,
		defaultChecked: props.defaultChecked,
		onCheckedChange: props.onCheckedChange,
		closeOnSelect: props.closeOnSelect
	});
	const rest = omit(props, "value", "label", "disabled", "checked", "defaultChecked", "onCheckedChange", "closeOnSelect");
	return createComponent(ItemContext, {
		value: {
			item: "checkbox-item",
			itemKey: () => props.value,
			checked: () => props.checked
		},
		get children() {
			return usePart(menu, "checkbox-item", item, rest, "div");
		}
	});
}
function MenuRadioGroup(props) {
	const menu = useMenu();
	menu.instance.use(menuCheckable);
	const generated = createUniqueId();
	const group = () => props.name ?? generated;
	const part = () => ({
		id: group(),
		name: group(),
		unnamed: props.name === void 0,
		value: props.value,
		defaultValue: props.defaultValue,
		onValueChange: props.onValueChange
	});
	const rest = omit(props, "name", "value", "defaultValue", "onValueChange");
	const recorded = createMemo(() => {
		const current = part();
		attrs(menu.instance.part("radio-group", current));
		return current.value;
	});
	const withContext = merge(rest, { get children() {
		return (state) => createComponent(RadioGroupContext, {
			value: {
				name: group,
				value: () => (recorded(), state.value)
			},
			get children() {
				return withState(rest.children, state);
			}
		});
	} });
	return usePart(menu, "radio-group", part, withContext, "div");
}
function MenuRadioItem(props) {
	const menu = useMenu();
	menu.instance.use(menuCheckable);
	const radioGroup = useContext(RadioGroupContext);
	if (!radioGroup) throw new Error("<MenuRadioItem> must be used inside <MenuRadioGroup>.");
	const group = () => (radioGroup.value(), radioGroup.name());
	const item = () => ({
		group: group(),
		value: props.value,
		label: props.label,
		disabled: props.disabled,
		closeOnSelect: props.closeOnSelect
	});
	const rest = omit(props, "value", "label", "disabled", "closeOnSelect");
	return createComponent(ItemContext, {
		value: {
			item: "radio-item",
			itemKey: () => props.value,
			group
		},
		get children() {
			return usePart(menu, "radio-item", item, rest, "div");
		}
	});
}
function MenuItemIndicator(props) {
	const menu = useMenu();
	menu.instance.use(menuCheckable);
	const id = createUniqueId();
	const item = useContext(ItemContext);
	if (!item) throw new Error("<MenuItemIndicator> must be used inside a checkbox or radio item.");
	const indicator = () => (item.checked?.(), {
		id,
		item: item.item,
		itemKey: item.itemKey(),
		group: item.group?.(),
		keepMounted: props.keepMounted
	});
	return usePart(menu, "item-indicator", indicator, omit(props, "keepMounted"), "span");
}
function MenuGroup(props) {
	const menu = useMenu();
	const id = createUniqueId();
	return createComponent(GroupContext, {
		value: id,
		get children() {
			return usePart(menu, "group", () => ({ id }), props, "div");
		}
	});
}
function MenuGroupLabel(props) {
	const menu = useMenu();
	const radioGroup = useContext(RadioGroupContext);
	const plainGroup = useContext(GroupContext);
	if (!radioGroup && !plainGroup) throw new Error("<MenuGroupLabel> must be used inside <MenuGroup> or <MenuRadioGroup>.");
	const group = () => radioGroup?.name() ?? plainGroup ?? "";
	return usePart(menu, "group-label", () => ({
		id: group(),
		group: group()
	}), props, "div");
}
var MenuSeparator = parts.Separator;
var MenuSub = /* @__PURE__ */ rootScope(function MenuSub2(props) {
	const parent = useMenu();
	const options = omit(props, "children");
	const menu$2 = usePrimitive(menu, () => ({
		...options,
		parent: parent.api
	}));
	menuMeta.set(menu$2, { apple: menuMeta.get(parent)?.apple ?? (() => false) });
	return providePrimitive(menu$2, () => props.children);
});
function MenuSubTrigger(props) {
	const menu = useMenu();
	return usePart(menu, "trigger", () => ({ disabled: props.disabled }), omit(props, "disabled"), "div");
}
var MenuSubContent = MenuContent;
function MenuItems(props) {
	const entries = createMemo(() => props.items.map((entry, index) => {
		const item = typeof entry === "string" ? {
			value: entry,
			label: entry
		} : entry;
		return {
			key: entryKey(item, index),
			item
		};
	}));
	return createComponent(For, {
		get each() {
			return entries();
		},
		keyed: (entry) => entry.key,
		children: (entry) => createComponent(MenuEntry, { get item() {
			return entry().item;
		} })
	});
}
function entryKey(item, index) {
	switch (item.type) {
		case void 0:
		case "item":
		case "checkbox": return `${item.type ?? "item"}:${item.value}`;
		case "radio-group": return `radio-group:${item.name}`;
		default: return `${item.type}:${index}`;
	}
}
function MenuEntry(props) {
	const entry = () => props.item;
	switch (untrack(() => props.item.type)) {
		case void 0:
		case "item": {
			const item = entry;
			return createComponent(MenuItem, {
				get value() {
					return item().value;
				},
				get disabled() {
					return item().disabled;
				},
				get shortcut() {
					return item().shortcut;
				},
				get closeOnSelect() {
					return item().closeOnSelect;
				},
				get destructive() {
					return item().destructive;
				},
				get children() {
					return item().label;
				}
			});
		}
		case "separator": return createComponent(MenuSeparator, {});
		case "group": {
			const group = entry;
			return createComponent(MenuGroup, { get children() {
				return [createComponent(Show, {
					get when() {
						return group().label;
					},
					get children() {
						return createComponent(MenuGroupLabel, { get children() {
							return group().label;
						} });
					}
				}), createComponent(MenuItems, { get items() {
					return group().items;
				} })];
			} });
		}
		case "checkbox": {
			const item = entry;
			return createComponent(MenuCheckboxItem, {
				get value() {
					return item().value;
				},
				get disabled() {
					return item().disabled;
				},
				get checked() {
					return item().checked;
				},
				get defaultChecked() {
					return item().defaultChecked;
				},
				get closeOnSelect() {
					return item().closeOnSelect;
				},
				get children() {
					return item().label;
				}
			});
		}
		case "radio-group": {
			const group = entry;
			return createComponent(MenuRadioGroup, {
				get name() {
					return group().name;
				},
				get value() {
					return group().value;
				},
				get defaultValue() {
					return group().defaultValue;
				},
				get children() {
					return [createComponent(Show, {
						get when() {
							return group().label;
						},
						get children() {
							return createComponent(MenuGroupLabel, { get children() {
								return group().label;
							} });
						}
					}), createComponent(For, {
						get each() {
							return group().items;
						},
						keyed: (radio) => radio.value,
						children: (radio) => createComponent(MenuRadioItem, {
							get value() {
								return radio().value;
							},
							get disabled() {
								return radio().disabled;
							},
							get children() {
								return radio().label;
							}
						})
					})];
				}
			});
		}
		case "submenu": {
			const submenu = entry;
			return createComponent(MenuSub, { get children() {
				return [createComponent(MenuSubTrigger, {
					get disabled() {
						return submenu().disabled;
					},
					get children() {
						return submenu().label;
					}
				}), createComponent(MenuSubContent, { get children() {
					return createComponent(MenuItems, { get items() {
						return submenu().items;
					} });
				} })];
			} });
		}
	}
}
// src/app/kit/dropdown-menu.tsx
var _tmpl$2 = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true><path d="M20 6 9 17l-5-5">`);
var _tmpl$3 = /* @__PURE__ */ template(`<span class="absolute right-2 flex items-center justify-center pointer-events-none">`);
var DropdownMenu = (props) => createComponent(Menu, props);
var DropdownMenuTrigger = (props) => createComponent(MenuTrigger, merge(props, { get "class"() {
	return props.class;
} }));
var DropdownMenuContent = (props) => createComponent(MenuContent, merge(props, { get "class"() {
	return cn("min-w-32 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-ending-style:animate-out data-ending-style:fade-out-0 data-ending-style:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 z-50 max-h-(--available-height) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none data-closed:overflow-hidden", props.class);
} }));
var DropdownMenuItem = (rawProps) => {
	const local = merge({ variant: "default" }, rawProps);
	const others = omit(rawProps, "class", "inset", "variant");
	return createComponent(MenuItem, merge({
		get "data-inset"() {
			return local.inset;
		},
		get "data-variant"() {
			return local.variant;
		},
		get "class"() {
			return cn("gap-1.5 rounded-md px-1.5 py-1 text-sm focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive group/dropdown-menu-item relative flex cursor-default items-center outline-hidden select-none data-inset:pl-8 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", local.class);
		}
	}, others));
};
var DropdownMenuRadioGroup = (props) => createComponent(MenuRadioGroup, merge(props, { get "class"() {
	return props.class;
} }));
var DropdownMenuRadioItem = (props) => {
	const others = omit(props, "class", "children");
	return createComponent(MenuRadioItem, merge({ get "class"() {
		return cn("gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 [&_svg:not([class*='size-'])]:size-4 relative flex cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", props.class);
	} }, others, { get children() {
		return [(() => {
			var _el$4 = getNextElement(_tmpl$3);
			insert(_el$4, createComponent(MenuItemIndicator, { get children() {
				return getNextElement(_tmpl$2);
			} }));
			return _el$4;
		})(), memo(() => {
			return props.children;
		})];
	} }));
};
var DropdownMenuSeparator = (props) => createComponent(MenuSeparator, merge(props, { get "class"() {
	return cn("-mx-1 my-1 h-px bg-border", props.class);
} }));
export { matchVersion as A, isTypeaheadKey as C, leadingSpaces as D, foldText as E, bindPageLocale as M, localeOf as N, matchRanges as O, createTypeahead as S, normalize as T, MenuSeparator as _, DropdownMenuRadioItem as a, MenuSubTrigger as b, Menu as c, MenuGroup as d, MenuGroupLabel as f, MenuRadioItem as g, MenuRadioGroup as h, DropdownMenuRadioGroup as i, startsWord as j, matchSegments as k, MenuCheckboxItem as l, MenuItemIndicator as m, DropdownMenuContent as n, DropdownMenuSeparator as o, MenuItem as p, DropdownMenuItem as r, DropdownMenuTrigger as s, DropdownMenu as t, MenuContent as u, MenuSub as v, labelOf as w, createMenuController as x, MenuSubContent as y };
