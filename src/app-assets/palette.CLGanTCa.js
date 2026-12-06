import { C as setStyleProperty, E as template, b as scope, d as getNextElement, h as memo, m as insert, u as effect, x as setAttribute } from "./web.dev.Cycj7s1z.js";
import { A as onCleanup, O as merge, S as useContext, V as flush, _ as createUniqueId, a as Show, c as createComponent, d as createMemo, k as omit, l as createContext, n as For } from "./solid.dev.0vK90Kku.js";
import { b as boardViews, m as toggleBoardLayout, p as toggleBoard, v as activeViewId, y as applyView } from "./view.CfVTJxlM.js";
import { D as adoptPlatform, Et as focusAgentSurface, G as elements, J as flagWhileBound, M as checkName, O as bindPartShortcut, St as isApple, X as later, Z as settleFlag, _t as ariaKeyshortcuts, bt as formatShortcut, j as shortcuts, k as shortcutOf, l as useControllerEntry, mt as idPart, q as labelElements, xt as initialApple } from "./links.DhVNBAGc.js";
import { i as daemonFetch, t as ApiError } from "./client.Bp2RwSXm.js";
import { C as previewChime, _ as searchFiles, c as parseQuery, l as recentFirst, o as visits, r as showWelcome, s as itemMatches, u as sessionMatches, v as toggleExplorer } from "./welcome.DQMT9Hni.js";
import { C as backPastPalette, D as isLeavingPalette, E as here, F as createChildFlag, G as usePrimitive, H as useAround, I as createParts, N as cn, O as isPaletteEntry, Ot as announcePending, S as back, T as go, V as rootScope, W as usePart, Xt as takeTypedText, _t as selects, bt as deriveFromOptions, d as glyph, f as icons, ft as onProps, h as loadedPane, kt as isPromise, nt as definePrimitive, p as providerIcon, q as createChange, yt as afterBind } from "./api.CQ14844t.js";
import { A as listStep, C as registerItem, D as warnIfUnnamed, M as filterAttribute, O as keepListing, S as positionAttrs, T as statusPart, a as announceResults, b as optionGroupPart, c as matchMode, f as emptyPart, i as endComposition, j as createFilteredListbox, k as noListing, m as groupLabelPart, n as pressKeepsFocus, o as createLoadMore, r as composingInput, s as itemTextPart, v as listStepKeys, x as optionSeparatorPart } from "./press-keeps-focus.BX5OO_S7.js";
import { i as normalize, l as matchVersion, u as startsWord } from "./typeahead.Bl39W1wq.js";
import { m as live, n as DialogContent, p as direct, r as DialogTitle, t as Dialog } from "./dialog.BN7ooMLi.js";
import { d as writeStyle, i as selectEvent, t as isComposing } from "./events.Dp1GUFqR.js";
import { n as InputGroupAddon, t as InputGroup } from "./input-group.BllBjY8S.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { At as THEMES, Ct as comboFromEvent, Dt as CARD_SOUNDS, O as store, Ot as FONTS, S as onScreen, St as providerNameProblem, Tt as keyLabel, _ as isChatCard, _t as saveSetting, dt as applySettings, ft as current, jt as TYPING_SOUNDS, kt as FONT_SIZES, rt as STATUS_NAMES, ut as KEYBINDINGS, wt as comboProblem, yt as setPreviewing } from "./card-menu.Dagk2K11.js";
import { h as previewSound } from "./steps.DKh19ao3.js";
import { t as isMac } from "./dom.EYV9LJ-C.js";
// node_modules/@ui-sdk/core/dist/components/command/command-data.js
var asCommand = (entry) => typeof entry === "string" ? {
	value: entry,
	label: entry
} : entry;
function* commandsAt(items) {
	for (const entry of items) if (typeof entry === "string" || !("type" in entry)) yield asCommand(entry);
	else if (entry.type === "group") for (const child of entry.items) yield asCommand(child);
}
function pageItems(items, pages) {
	let level = items;
	for (const page of pages) {
		if (!level) return;
		let next;
		for (const command of commandsAt(level)) if (command.value === page) next = command.items;
		level = next;
	}
	return level;
}
function findCommand(items, value) {
	if (!items) return;
	for (const command of commandsAt(items)) {
		if (command.value === value) return command;
		const nested = findCommand(command.items, value);
		if (nested) return nested;
	}
}
function commandShortcuts(items) {
	const found = [];
	const visit = (level) => {
		for (const command of commandsAt(level)) {
			if (command.shortcut && !command.disabled) found.push({
				value: command.value,
				shortcut: command.shortcut
			});
			if (command.items) visit(command.items);
		}
	};
	if (items) visit(items);
	return found;
}
// node_modules/@ui-sdk/core/dist/foundation/lists/field-name.js
function fieldNameOf(el, id) {
	const labelledBy = el.getAttribute("aria-labelledby");
	if (labelledBy && labelledBy !== `${id}-label`) return { labelledBy };
	const labels = labelElements(el).map((label2) => label2.id).filter(Boolean);
	if (labels.length) return { labelledBy: labels.join(" ") };
	const label = el.getAttribute("aria-label");
	return label ? { label } : null;
}
function bindFieldName(el, store, id) {
	later(store, (draft) => {
		const next = fieldNameOf(el, id);
		if (JSON.stringify(next) !== JSON.stringify(store.get().fieldName)) draft.fieldName = next;
	});
}
function listName(state, id) {
	const named = state.labeled ? null : state.fieldName;
	return {
		"aria-labelledby": state.labeled ? `${id}-label` : named && "label" in named ? void 0 : named?.labelledBy ?? `${id}-input`,
		"aria-label": named && "label" in named ? named.label : void 0
	};
}
// node_modules/@ui-sdk/core/dist/foundation/lists/item-icon.js
var marks = /* @__PURE__ */ new WeakMap();
function mark(el, attribute) {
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
			unmarkItem = mark(item, "data-has-icon");
			found(item);
		}
		if (!placement.list) return true;
		const list = item.parentElement?.closest(placement.list);
		if (list) unmarkList = mark(list, "data-has-icons");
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
// node_modules/@ui-sdk/core/dist/foundation/text/fuzzy.js
var coverage = (needle, haystack) => .09 * needle.length / haystack.length;
function wordStartIndex(haystack, needle, from) {
	for (let index = from; index !== -1; index = haystack.indexOf(needle, index + 1)) if (startsWord(haystack, index)) return index;
	return -1;
}
function subsequenceScore(haystack, needle) {
	let position = 0;
	let previous = -2;
	let bonus = 0;
	let letters = 0;
	for (let index = 0; index < needle.length; index++) {
		const code = needle.charCodeAt(index);
		if (code === 32) continue;
		const char = code >= 55296 && code <= 56319 && index + 1 < needle.length ? needle.slice(index, ++index + 1) : needle[index];
		const found = haystack.indexOf(char, position);
		if (found === -1) return 0;
		letters++;
		if (startsWord(haystack, found)) bonus += 1;
		if (found === previous + 1) bonus += 1;
		previous = found;
		position = found + 1;
	}
	if (!letters) return 0;
	return .1 + .4 * bonus / (2 * letters);
}
function scoreFolded(haystack, needle) {
	if (haystack === needle) return 1;
	const index = haystack.indexOf(needle);
	if (index === 0) return .9 + coverage(needle, haystack);
	if (index > 0) return (wordStartIndex(haystack, needle, index) !== -1 ? .75 : .6) + coverage(needle, haystack);
	return subsequenceScore(haystack, needle);
}
var cachedQuery;
var cachedVersion = -1;
var cachedNeedle = "";
function normalizedQuery(query) {
	const version = matchVersion();
	if (query !== cachedQuery || version !== cachedVersion) {
		cachedQuery = query;
		cachedVersion = version;
		cachedNeedle = normalize(query);
	}
	return cachedNeedle;
}
function fuzzyFilter(item, query) {
	const needle = normalizedQuery(query);
	if (!needle) return 1;
	let best = scoreFolded(normalize(item.label), needle);
	const keywords = item.keywords;
	if (keywords) for (let index = 0; index < keywords.length; index++) {
		const score = scoreFolded(normalize(keywords[index]), needle) * .95;
		if (score > best) best = score;
	}
	return best;
}
// node_modules/@ui-sdk/core/dist/foundation/lists/autocomplete-core.js
var engineFilter = (filter) => filter === "fuzzy" ? fuzzyFilter : filter;
function createAutocompleteCore(context, config) {
	const { id, store, options } = context;
	let mountsQueued = false;
	let cause = null;
	let asked;
	const query = () => asked ?? config.query();
	let heldQuery;
	const loadMore = createLoadMore({
		count: () => listbox.count(),
		status: () => store.get().status,
		onLoadMore: () => options().onLoadMore
	});
	const listbox = createFilteredListbox({
		store,
		focus: () => store.get().focusInList ? "real" : "virtual",
		items: config.items,
		emptyItems: config.emptyItems,
		toKey: (value) => String(value ?? ""),
		filter: () => engineFilter(config.filter()),
		rank: () => config.filter() === "fuzzy" || typeof config.filter() === "function",
		query,
		loop: () => options().loop ?? true,
		skipDisabled: true,
		active: () => store.get().open,
		onHighlight: config.onHighlight,
		onLastReached: loadMore.reached,
		container: config.container,
		scrollRoot: config.scrollRoot,
		onRegister() {
			if (mountsQueued) return;
			mountsQueued = true;
			afterBind(() => {
				mountsQueued = false;
				store.set({ mounts: store.get().mounts + 1 });
			});
		}
	});
	keepListing(store, listbox);
	const itemProps = (key) => context.props("item", key);
	function settledHighlight(fresh) {
		const { highlighted, settled } = store.get();
		if (!config.items() && !settled) return highlighted;
		const mode = config.autoHighlight();
		const auto = mode === "always" || mode === "typing" && query() !== "";
		const kept = highlighted !== null && listbox.entries().some((entry) => entry.key === highlighted);
		const best = auto ? config.preferred?.(listbox) ?? listbox.firstEnabled() ?? null : null;
		return fresh && auto ? best : kept ? highlighted : best;
	}
	function settle(fresh, why) {
		const target = settledHighlight(fresh);
		if (target !== store.get().highlighted) config.highlight(target, why);
	}
	function navigate(event) {
		const step = listStep(event, { apple: isApple() });
		if (step === void 0 || event.altKey && event.key === "ArrowUp") return false;
		if (!store.get().open) {
			if (!config.open || step !== 1 && step !== -1) return false;
			event.preventDefault();
			config.open(event, step === -1 ? "last" : "first");
			return true;
		}
		event.preventDefault();
		const key = listbox.stepKey(step);
		if (key !== void 0) config.highlight(key, {
			reason: "list-navigation",
			event
		});
		return true;
	}
	let previousQuery = config.query();
	let previous = store.get();
	store.subscribe(() => {
		const state = store.get();
		const before = previous;
		previous = state;
		const query2 = config.query();
		if (query2 !== previousQuery) {
			previousQuery = query2;
			const why = cause ?? { reason: "imperative" };
			cause = null;
			settle(true, why);
		} else if (state.mounts !== before.mounts && !config.settlesMount?.() || state.items !== before.items || state.settled !== before.settled) {
			const why = before.highlighted === null ? null : { reason: "item-removed" };
			if (state.highlighted !== before.highlighted) config.highlight(state.highlighted, why);
			else settle(false, why);
		}
	});
	context.onOptions(() => {
		if (heldQuery === void 0) return;
		const held = heldQuery;
		const why = cause;
		heldQuery = void 0;
		queueMicrotask(() => {
			if (config.query() === held) settle(true, why);
		});
	});
	let autoMode = config.autoHighlight();
	context.onOptions(() => {
		const mode = config.autoHighlight();
		if (mode === autoMode) return;
		autoMode = mode;
		queueMicrotask(() => settle(false, { reason: "imperative" }));
	});
	announceResults({
		store,
		query: config.query,
		count: () => listbox.count(),
		loading: () => store.get().status === "loading",
		shown: () => store.get().open,
		silent: () => elements(context, "status").length > 0,
		empty: () => elements(context, "empty").length > 0,
		announcement: () => options().announcement
	});
	return {
		listbox,
		itemProps,
		settledHighlight,
		settle,
		navigate,
		loadMore,
		matchQuery: config.query,
		matchMode: () => matchMode(config.filter()),
		cause(reason, event) {
			cause = {
				reason,
				event
			};
		},
		settleFor(next) {
			heldQuery = config.query();
			asked = next;
			try {
				settle(true, cause);
			} finally {
				asked = void 0;
			}
		},
		hover(key, event) {
			if (event.pointerType === "touch" || !store.get().open || itemProps(key)?.disabled) return;
			if (store.get().highlighted !== key) config.highlight(key, {
				reason: "item-hover",
				event
			});
		},
		isEmpty: (state) => (!!config.items() || state.settled) && listbox.count() === 0,
		itemCount: () => listbox.count(),
		filterQuery: config.query,
		activeDescendant(state) {
			const { highlighted } = state;
			if (!state.open || state.focusInList || highlighted === null) return;
			if (!listbox.element(highlighted)?.isConnected) return;
			return `${id}-option-${idPart(highlighted)}`;
		}
	};
}
function fieldPart() {
	const text = (api, state) => api.internal.text(state);
	return {
		role: "combobox",
		focus: "native",
		keys: listStepKeys,
		attrs: (state, { id, api }) => ({
			id: `${id}-input`,
			value: text(api, state),
			autocomplete: "off",
			autocapitalize: "none",
			spellcheck: "false",
			"aria-expanded": String(state.open)
		}),
		live: live((state, { api }) => ({ "aria-activedescendant": api.internal.activeDescendant(state) })),
		on: {
			input: (event, { api, el }) => api.internal.typed(el, event),
			compositionend: (event, { api, el }) => api.internal.onCompositionEnd(el, event),
			keydown: (event, { api }) => api.internal.onInputKeyDown(event)
		},
		bind(el, { api, id, store }) {
			bindFieldName(el, store, id);
			const input = el;
			let shown;
			const write = () => {
				const value = text(api, store.get());
				if (value === shown) return;
				shown = value;
				if (input.value !== value) input.value = value;
			};
			takeTypedText(input, () => [text(api, store.get())], () => api.internal.typed(input));
			write();
			return store.subscribe(write);
		}
	};
}
function optionPart() {
	return {
		props: {
			value: "string",
			label: "string",
			keywords: "list",
			disabled: "boolean",
			index: "number",
			group: {
				kind: "string",
				from: "group.id"
			}
		},
		role: "option",
		focus: "active-descendant",
		attrs: (state, { id, key, props, api }) => ({
			id: `${id}-option-${idPart(key)}`,
			tabindex: state.focusInList ? "-1" : void 0,
			"aria-disabled": props.disabled ? "true" : void 0,
			"aria-selected": void 0,
			...positionAttrs(props.index, api.internal.listbox),
			hidden: api.internal.listbox.matches(key, props) ? void 0 : "",
			"data-disabled": props.disabled ? "" : void 0
		}),
		direct: direct(["hidden"]),
		live: live((state, { key }) => ({
			"aria-selected": state.highlighted === key ? "true" : "false",
			"data-highlighted": state.highlighted === key ? "" : void 0
		})),
		on: {
			...pressKeepsFocus,
			pointermove: (event, { api, key }) => api.internal.hover(key, event)
		},
		press: ({ api, key }, event) => api.internal.press(key, event),
		bind(el, { api, key, props }) {
			const unregister = registerItem(el, {
				api,
				key,
				props
			});
			return () => {
				unregister();
				el.removeAttribute("data-highlighted");
				el.setAttribute("aria-selected", "false");
			};
		}
	};
}
// node_modules/@ui-sdk/core/dist/components/command/command-api.js
function initialCommandState(options) {
	return {
		open: true,
		value: options.value !== void 0 ? options.value : options.defaultValue ?? null,
		highlighted: null,
		query: options.query ?? options.defaultQuery ?? "",
		composingFrom: null,
		pages: options.pages ?? options.defaultPages ?? [],
		queries: [],
		items: options.items,
		status: options.status ?? "idle",
		pending: [],
		error: null,
		apple: initialApple(),
		mounts: 0,
		settled: false,
		listed: null,
		focusInList: false,
		groupLabels: [],
		fieldName: null,
		listing: noListing
	};
}
function syncCommandState(options) {
	return {
		items: options.items,
		status: options.status ?? "idle",
		...options.value === void 0 ? {} : { value: options.value },
		...options.query === void 0 ? {} : { query: options.query },
		...options.pages === void 0 ? {} : { pages: options.pages }
	};
}
var currentPage = (state) => state.pages.at(-1) ?? null;
function commandApiBody(context) {
	const { id, store, options, element } = context;
	announcePending(context, () => store.get().pending.length > 0);
	const change = createChange(context);
	const itemProps = (key) => context.props("item", key);
	const items = () => pageItems(store.get().items, store.get().pages);
	const indexOf = (key) => key === null ? -1 : core.listbox.entries().findIndex((entry) => entry.key === key);
	function highlight(key, why) {
		if (key === store.get().value) return false;
		if (why) return change("value", key, {
			reason: why.reason,
			event: why.event,
			index: indexOf(key)
		});
		if (options().value === void 0) store.set({ value: key });
		return false;
	}
	let awaiting = null;
	const emptyItems = () => store.get().pages.length ? void 0 : options().emptyItems;
	const core = createAutocompleteCore(context, {
		query: () => store.get().composingFrom ?? store.get().query,
		items,
		emptyItems,
		filter: () => options().filter ?? "fuzzy",
		autoHighlight: () => options().autoHighlight === false ? false : "always",
		highlight,
		container: () => element("list"),
		scrollRoot: () => element("root"),
		settlesMount: () => awaiting !== null
	});
	function setQuery(query, reason, event, composing = false) {
		core.cause(reason, event);
		return change("query", query, {
			reason,
			event,
			composing
		});
	}
	function search(query, reason, event, composing = false) {
		const changed = setQuery(query, reason, event, composing);
		if (changed && !composing && options().query !== void 0 && options().value !== void 0 && options().filter !== false) core.settleFor(query);
		return changed;
	}
	let pageCause = null;
	function push(page, reason, event) {
		const { pages, query, queries } = store.get();
		pageCause = {
			reason,
			event
		};
		if (!change("pages", [...pages, page], {
			reason,
			event
		})) return false;
		store.set({ queries: [...queries.slice(0, pages.length), query] });
		setQuery("", reason, event);
		return true;
	}
	function pop(reason, event) {
		const { pages, queries } = store.get();
		if (!pages.length) return false;
		pageCause = {
			reason,
			event
		};
		if (!change("pages", pages.slice(0, -1), {
			reason,
			event
		})) return false;
		store.set({ queries: queries.slice(0, pages.length - 1) });
		setQuery(queries[pages.length - 1] ?? "", reason, event);
		return true;
	}
	function run(key, { event, reason = "item-press" }) {
		const props = itemProps(key);
		const data = findCommand(store.get().items, key) ?? findCommand(options().emptyItems, key);
		if (!props && !data) return;
		if (props?.disabled || data?.disabled || store.get().pending.includes(key)) {
			if (event?.type === "click") event.preventDefault();
			return;
		}
		if (store.get().error?.key === key) store.set({ error: null });
		const selection = event && !event.defaultPrevented ? event : selectEvent();
		const results = [props?.onSelect?.(selection)];
		const page = props?.page ?? (data?.items ? data.value : void 0);
		if (!selection.defaultPrevented) {
			if (page !== void 0) push(page, reason, event);
			else results.push(options().onAction?.(key, { event }));
		}
		const pending = results.filter(isPromise);
		if (!pending.length) return;
		store.set({ pending: [...store.get().pending, key] });
		const settled = () => store.get().pending.filter((other) => other !== key);
		Promise.all(pending).then(() => store.set({ pending: settled() }), (failure) => store.set({
			pending: settled(),
			error: {
				key,
				reason: failure
			}
		}));
	}
	function onInputKeyDown(event) {
		if (core.navigate(event)) return;
		const { value, query, pages } = store.get();
		switch (event.key) {
			case "Enter": {
				if (value === null) {
					if (!isComposing(event)) event.preventDefault();
					return;
				}
				const el = core.listbox.element(value);
				if (el?.matches("a[href]")) el.click();
				else run(value, { event });
				event.preventDefault();
				return;
			}
			case "Escape":
				if (!query && !pages.length) return;
				event.preventDefault();
				if (query) search("", "escape-key", event);
				else pop("escape-key", event);
				return;
			case "Backspace": if (!event.target.value && pages.length) {
				event.preventDefault();
				pop("back", event);
			}
		}
	}
	deriveFromOptions(context, ["highlighted"], (synced, state) => "value" in synced && synced.value !== state.highlighted ? { highlighted: synced.value } : void 0);
	let previousValue = store.get().value;
	let previousPages = store.get().pages;
	let previousMounts = store.get().mounts;
	store.subscribe(() => {
		const state = store.get();
		if (state.value !== state.highlighted || state.value !== previousValue) {
			previousValue = state.value;
			core.listbox.highlight(state.value);
		}
		if (state.pages !== previousPages) {
			previousPages = state.pages;
			const why = pageCause ?? { reason: "imperative" };
			pageCause = null;
			if (items()) core.settle(true, why);
			else awaiting = why;
		} else if (awaiting && state.mounts !== previousMounts) {
			const why = awaiting;
			awaiting = null;
			core.settle(true, why);
		}
		previousMounts = state.mounts;
	});
	function bindDataShortcuts(el) {
		let bound;
		let offs = [];
		const sync = () => {
			const { items: items2 } = store.get();
			if (items2 === bound) return;
			bound = items2;
			offs.forEach((off) => off());
			offs = commandShortcuts(items2).map(({ value, shortcut }) => shortcuts.register(shortcut, (event) => run(value, {
				event,
				reason: "shortcut"
			}), { layer: el }));
		};
		sync();
		const unsubscribe = store.subscribe(sync);
		return () => {
			unsubscribe();
			offs.forEach((off) => off());
		};
	}
	function bindItemShortcut(el, key, onProps) {
		return bindPartShortcut(() => {
			const props = itemProps(key);
			return props?.data || findCommand(store.get().items, key)?.shortcut ? void 0 : props?.shortcut;
		}, (event) => run(key, {
			event,
			reason: "shortcut"
		}), { layer: el }, onProps);
	}
	const api = {
		id,
		getValue: () => store.get().value,
		setValue: (value, { reason = "imperative", event } = {}) => highlight(value, {
			reason,
			event
		}),
		getQuery: () => store.get().query,
		setQuery: (query, { reason = "imperative", event } = {}) => search(query, reason, event),
		getPages: () => store.get().pages,
		setPages(pages, { reason = "imperative", event } = {}) {
			pageCause = {
				reason,
				event
			};
			return change("pages", pages, {
				reason,
				event
			});
		},
		push: (page, { reason = "imperative", event } = {}) => push(page, reason, event),
		pop: ({ reason = "imperative", event } = {}) => pop(reason, event),
		run(value) {
			const key = value ?? store.get().value;
			if (key !== null) run(key, {});
		},
		focus: () => element("input")?.focus(),
		internal: {
			...core,
			options,
			itemProps,
			run,
			press: (key, event) => run(key, { event }),
			text: (state) => state.query,
			typed: (el, event) => search(el.value, "input-change", event, composingInput(store, event, () => store.get().query)),
			onCompositionEnd: (el, event) => {
				if (el.value === store.get().query) {
					core.cause("input-change", event);
					endComposition(context, store, "query", el.value, event);
				} else search(el.value, "input-change", event);
			},
			onInputKeyDown,
			onCurrentPage: (state, page) => page === void 0 || page === currentPage(state),
			shortcutOf: (el) => shortcutOf(context, "item", el),
			bindDataShortcuts,
			bindItemShortcut,
			syncPlatform: () => adoptPlatform(store)
		}
	};
	if (store.get().value !== null) core.listbox.highlight(store.get().value);
	core.settle(false, null);
	return api;
}
var commandApi = commandApiBody;
// node_modules/@ui-sdk/core/dist/components/command/command-parts.js
var noCommands = [];
function itemState(state, key, props) {
	return {
		highlighted: state.highlighted === key,
		disabled: !!props.disabled,
		pending: state.pending.includes(key),
		error: state.error?.key === key ? state.error.reason : void 0
	};
}
var unreadByItems = {
	open: [],
	value: [],
	query: [],
	composingFrom: [],
	queries: [],
	items: [],
	status: [],
	mounts: [],
	settled: [],
	listed: [],
	groupLabels: [],
	fieldName: []
};
var field = fieldPart();
var option = optionPart();
var commandSlots = (slot) => ({
	root: slot({
		state: (state) => ({
			page: currentPage(state),
			loading: state.status === "loading"
		}),
		attrs: (state) => ({ "data-loading": state.status === "loading" ? "" : void 0 }),
		bind(el, { api }) {
			api.internal.syncPlatform();
			return api.internal.bindDataShortcuts(el);
		}
	}),
	input: slot({
		...field,
		keys: [
			...field.keys,
			"Enter",
			"Escape",
			"Backspace"
		],
		state: (state) => ({ page: currentPage(state) }),
		attrs: (state, context) => ({
			...field.attrs(state, context),
			type: "text",
			"aria-autocomplete": "list",
			"aria-controls": state.listed === false ? void 0 : `${context.id}-list`
		}),
		direct: direct(["aria-controls"]),
		bind(el, context) {
			settleFlag(context.store, "listed");
			warnIfUnnamed(el, "The search field has no accessible name. Add an aria-label or a label.", {
				component: "command",
				id: context.id
			});
			return field.bind(el, context);
		}
	}),
	list: slot({
		role: "listbox",
		keys: { none: "The search field handles them, and keeps focus while they move the highlight." },
		state: (state, { api }) => ({
			status: state.status,
			items: api.internal.listbox.visibleData()?.list ?? noCommands
		}),
		attrs: (state, { id }) => ({
			id: `${id}-list`,
			...listName(state, id),
			"aria-busy": state.status === "loading" ? "true" : void 0
		}),
		on: pressKeepsFocus,
		bind(el, { api, store }) {
			let active = true;
			queueMicrotask(() => active && store.set({ settled: true }));
			api.internal.syncPlatform();
			const unloading = api.internal.loadMore.bind(el);
			const unlisting = flagWhileBound(store, "listed");
			return () => {
				active = false;
				unloading();
				unlisting();
				store.set({ settled: false });
			};
		}
	}),
	item: slot({
		...option,
		props: {
			value: "id",
			label: "string",
			keywords: "list",
			disabled: "boolean",
			shortcut: "string",
			page: "string",
			index: "number",
			onSelect: "action",
			group: {
				kind: "string",
				from: "group.id"
			},
			inPage: {
				kind: "string",
				from: "page.value"
			},
			data: "boolean"
		},
		selects: selects({
			highlighted: ({ key }) => [key],
			listing: ({ key }) => [key],
			pending: ({ key }) => [key],
			...unreadByItems
		}),
		present: (state, { props, api }) => api.internal.onCurrentPage(state, props.inPage),
		state: (state, { key, props }) => itemState(state, key, props),
		attrs: (state, context) => {
			const { key, props } = context;
			const pending = state.pending.includes(key);
			const attrs = option.attrs(state, context);
			return {
				...attrs,
				"aria-disabled": pending ? "true" : attrs["aria-disabled"],
				"aria-busy": pending ? "true" : void 0,
				"aria-keyshortcuts": props.shortcut ? ariaKeyshortcuts(props.shortcut, state.apple) : void 0,
				"data-pending": pending ? "" : void 0
			};
		},
		bind(el, context) {
			const unregister = option.bind(el, context);
			const unbindShortcut = context.api.internal.bindItemShortcut(el, context.key, (listener) => onProps(context, listener));
			return () => {
				unregister();
				unbindShortcut();
			};
		}
	}),
	"item-text": slot(itemTextPart()),
	"item-icon": slot(itemIconPart({
		component: "command",
		...optionIcon
	})),
	group: slot(optionGroupPart()),
	"group-label": slot(groupLabelPart()),
	separator: slot(optionSeparatorPart()),
	empty: slot(emptyPart()),
	status: slot(statusPart()),
	page: slot({
		props: { value: "string" },
		present: (state, { props }) => (props.value ?? null) === currentPage(state),
		role: "none"
	}),
	shortcut: slot({
		props: { shortcut: {
			kind: "string",
			from: "item"
		} },
		state: (state, { props }) => ({ text: props.shortcut ? formatShortcut(props.shortcut, state.apple) : "" }),
		attrs: () => ({
			"aria-hidden": "true",
			translate: "no"
		}),
		bind(el, { store, api, props }) {
			if (el.childNodes.length) return;
			const write = () => {
				const shortcut = props.shortcut ?? api.internal.shortcutOf(el);
				el.textContent = shortcut ? formatShortcut(shortcut, store.get().apple) : "";
			};
			write();
			const off = store.subscribe(write);
			return () => {
				off();
				el.textContent = "";
			};
		}
	})
});
// node_modules/@ui-sdk/core/dist/components/command/command.js
var command = /* @__PURE__ */ definePrimitive({
	name: "command",
	options: {
		value: "string",
		defaultValue: "string",
		onValueChange: "callback",
		query: "string",
		defaultQuery: "string",
		onQueryChange: "callback",
		pages: "list",
		defaultPages: "list",
		onPagesChange: "callback",
		onAction: "action",
		pendingAnnouncement: "string",
		items: "value",
		emptyItems: "value",
		filter: filterAttribute([
			"contains",
			"startsWith",
			"fuzzy"
		], "fuzzy"),
		autoHighlight: "boolean",
		loop: "boolean",
		status: "string",
		onLoadMore: "callback",
		announcement: "value",
		controller: "value"
	},
	state: initialCommandState,
	live: ["value", "highlighted"],
	controlled: [
		"value",
		"query",
		"pages"
	],
	sync: syncCommandState,
	api: commandApi,
	slots: (slot) => commandSlots(slot),
	agent: { actions: [
		"run",
		"setValue",
		"setQuery",
		"setPages"
	] }
});
// node_modules/@ui-sdk/solid/dist/solid/command.jsx
var parts = createParts(command, {
	input: "input",
	"item-icon": "span",
	shortcut: "span",
	group: "div",
	"group-label": "div",
	separator: "div",
	empty: "div",
	status: "div"
});
var CommandContext = createContext(null);
var PageContext = createContext(null);
var DataContext = createContext(false);
var OwnListContext = createContext(null);
function useCommand() {
	const context = useContext(CommandContext);
	if (!context) throw new Error("Command parts must be used inside <Command>.");
	return context;
}
var optionKeys = [
	"value",
	"defaultValue",
	"onValueChange",
	"query",
	"defaultQuery",
	"onQueryChange",
	"pages",
	"defaultPages",
	"onPagesChange",
	"onAction",
	"pendingAnnouncement",
	"items",
	"emptyItems",
	"filter",
	"autoHighlight",
	"loop",
	"status",
	"onLoadMore",
	"announcement",
	"controller",
	"debug"
];
var Command$1 = /* @__PURE__ */ rootScope(function Command2(props) {
	const command$1 = usePrimitive(command, () => ({
		value: props.value,
		defaultValue: props.defaultValue,
		onValueChange: props.onValueChange,
		query: props.query,
		defaultQuery: props.defaultQuery,
		onQueryChange: props.onQueryChange,
		pages: props.pages,
		defaultPages: props.defaultPages,
		onPagesChange: props.onPagesChange,
		onAction: props.onAction,
		pendingAnnouncement: props.pendingAnnouncement,
		items: props.items,
		emptyItems: props.emptyItems,
		filter: props.filter,
		autoHighlight: props.autoHighlight,
		loop: props.loop,
		status: props.status,
		onLoadMore: props.onLoadMore,
		announcement: props.announcement,
		controller: props.controller,
		debug: props.debug
	}));
	useControllerEntry(() => props.controller, command$1);
	const [hasList, setHasList] = createChildFlag();
	const rest = merge(omit(props, ...optionKeys), { get children() {
		return (state) => createComponent(OwnListContext, {
			value: setHasList,
			get children() {
				return (() => {
					const children = props.children;
					if (typeof children === "function" && children.length > 0) return children(state);
					return [children, memo(() => {
						return memo(() => {
							return !!(props.items && !hasList());
						})() ? createComponent(OwnListContext, {
							value: null,
							get children() {
								return createComponent(CommandList$1, {});
							}
						}) : void 0;
					})];
				})();
			}
		});
	} });
	return createComponent(CommandContext, {
		value: command$1,
		get children() {
			return usePart(command$1, "root", void 0, rest, "div");
		}
	});
});
var CommandInput$1 = parts.Input;
function CommandList$1(props) {
	const command = useCommand();
	const register = useContext(OwnListContext);
	register?.(true);
	onCleanup(() => register?.(false));
	const rest = merge(props, { get children() {
		return props.children ?? ((state) => command.state.items ? createComponent(CommandItems, { get items() {
			return state.items;
		} }) : null);
	} });
	return usePart(command, "list", void 0, rest, "div");
}
function CommandItem$1(props) {
	const generated = createUniqueId();
	const group = useAround(command, "group");
	const inPage = useContext(PageContext);
	const data = useContext(DataContext);
	const key = () => props.value ?? generated;
	const item = () => ({
		value: key(),
		label: props.label,
		keywords: props.keywords,
		disabled: props.disabled,
		shortcut: props.shortcut,
		page: props.page,
		index: props.index,
		onSelect: props.onSelect,
		group: group?.().id,
		inPage: inPage?.page,
		data
	});
	const rest = omit(props, "value", "label", "keywords", "disabled", "shortcut", "page", "index", "onSelect");
	return usePart(useCommand(), "item", item, rest, "div");
}
parts.ItemIcon;
var CommandGroup$1 = parts.Group;
var CommandGroupLabel$1 = parts.GroupLabel;
var CommandSeparator = parts.Separator;
function CommandEmpty$1(props) {
	const rest = merge(props, { get children() {
		const children = props.children;
		return typeof children === "function" ? children : (state) => state.empty ? children : null;
	} });
	return createComponent(parts.Empty, rest);
}
parts.Status;
function CommandItems(props) {
	return createComponent(DataContext, {
		value: true,
		get children() {
			return createComponent(For, {
				get each() {
					return props.items;
				},
				children: (entry) => {
					if (typeof entry === "string") return createComponent(CommandItem$1, {
						value: entry,
						children: entry
					});
					if ("type" in entry && entry.type === "separator") return createComponent(CommandSeparator, {});
					if ("type" in entry && entry.type === "group") return createComponent(CommandGroup$1, { get children() {
						return [memo(() => {
							return memo(() => {
								return !!entry.label;
							})() ? createComponent(CommandGroupLabel$1, { get children() {
								return entry.label;
							} }) : entry.label;
						}), createComponent(CommandItems, { get items() {
							return entry.items;
						} })];
					} });
					return createComponent(CommandItem$1, {
						get value() {
							return entry.value;
						},
						get label() {
							return entry.label;
						},
						get keywords() {
							return entry.keywords;
						},
						get disabled() {
							return entry.disabled;
						},
						get shortcut() {
							return entry.shortcut;
						},
						get children() {
							return entry.label;
						}
					});
				}
			});
		}
	});
}
// src/app/kit/command.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true data-ui=command-input-icon class="size-4 shrink-0 opacity-50"><path d="m21 21-4.34-4.34"></path><circle cx=11 cy=11 r=8>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<div data-ui=command-input-wrapper class="p-1 pb-0">`);
var Command = (props) => createComponent(Command$1, merge(props, { get "class"() {
	return cn("rounded-xl! bg-popover p-1 text-popover-foreground flex size-full flex-col overflow-hidden", props.class);
} }));
var CommandInput = (props) => (() => {
	var _el$ = getNextElement(_tmpl$2$1);
	insert(_el$, createComponent(InputGroup, {
		class: "h-8! rounded-lg! border-input/30 bg-input/30 shadow-none! *:data-[slot=input-group-addon]:pl-2!",
		get children() {
			return [createComponent(CommandInput$1, merge({
				"aria-label": "Search commands",
				"data-ui": "input-group-control"
			}, props, { get "class"() {
				return cn("w-full text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50", props.class);
			} })), createComponent(InputGroupAddon, { get children() {
				return getNextElement(_tmpl$$1);
			} })];
		}
	}));
	return _el$;
})();
var CommandList = (props) => createComponent(CommandList$1, merge(props, { get "class"() {
	return cn("no-scrollbar max-h-72 scroll-py-1 outline-none overflow-x-hidden overflow-y-auto", props.class);
} }));
var CommandEmpty = (props) => createComponent(CommandEmpty$1, merge(props, { get "class"() {
	return cn("py-6 text-center text-sm empty:hidden", props.class);
} }));
var CommandGroup = (props) => createComponent(CommandGroup$1, merge(props, { get "class"() {
	return cn("overflow-hidden p-1 text-foreground **:data-[slot=command-group-label]:px-2 **:data-[slot=command-group-label]:py-1.5 **:data-[slot=command-group-label]:text-xs **:data-[slot=command-group-label]:font-medium **:data-[slot=command-group-label]:text-muted-foreground", props.class);
} }));
var CommandGroupLabel = CommandGroupLabel$1;
var CommandItem = (props) => createComponent(CommandItem$1, merge(props, { get "class"() {
	return cn("relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none in-data-[slot=dialog-content]:rounded-lg! data-highlighted:bg-muted data-highlighted:text-foreground [&_svg:not([class*='size-'])]:size-4 data-highlighted:*:[svg]:text-foreground group/command-item relative flex cursor-default items-center outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50", props.class);
} }));
// src/app/remote/api.ts
async function call(method, path, body) {
	const res = await daemonFetch(`/api/remote${path}`, {
		method,
		headers: body === void 0 ? {} : { "Content-Type": "application/json" },
		body: body === void 0 ? void 0 : JSON.stringify(body)
	});
	if (!res.ok) throw new ApiError(`${method} /api/remote${path}: ${res.status}`, res.status);
	return res;
}
async function getRemote() {
	try {
		return await (await call("GET", "")).json();
	} catch (e) {
		if (e instanceof ApiError && e.status === 403) return "forbidden";
		throw e;
	}
}
async function setSharing(enabled) {
	return (await call("PUT", "", { enabled })).json();
}
async function addDevice(name) {
	return (await call("POST", "/devices", { name })).json();
}
async function revokeDevice(id) {
	await call("DELETE", `/devices/${encodeURIComponent(id)}`);
}
// src/app/remote/qr.ts
var NS = "http://www.w3.org/2000/svg";
var QUIET = 4;
async function qrSvg(text) {
	const { encode } = await __vitePreload(async () => {
		const { encode } = await import("./dist.CYvTPit2.js");
		return { encode };
	}, []);
	const { size, data } = encode(text, { border: 0 });
	const full = size + 8;
	const svg = document.createElementNS(NS, "svg");
	svg.setAttribute("viewBox", `0 0 ${full} ${full}`);
	svg.setAttribute("shape-rendering", "crispEdges");
	svg.setAttribute("role", "img");
	svg.setAttribute("aria-label", "QR code for the device link");
	const ground = document.createElementNS(NS, "rect");
	ground.setAttribute("width", String(full));
	ground.setAttribute("height", String(full));
	ground.setAttribute("fill", "#fff");
	svg.append(ground);
	data.forEach((row, y) => {
		row.forEach((dark, x) => {
			if (!dark) return;
			const rect = document.createElementNS(NS, "rect");
			rect.setAttribute("x", String(x + QUIET));
			rect.setAttribute("y", String(y + QUIET));
			rect.setAttribute("width", "1");
			rect.setAttribute("height", "1");
			rect.setAttribute("fill", "#000");
			svg.append(rect);
		});
	});
	return svg;
}
// src/app/remote/share.ts
var EMPTY = {
	info: null,
	problem: null,
	busy: false,
	added: null
};
var view = EMPTY;
var session = 0;
var changed = () => {};
var remoteView = () => view;
function onRemoteChange(fn) {
	changed = fn;
}
function set(next) {
	view = {
		...view,
		...next
	};
	changed();
}
function failure(e) {
	return e instanceof ApiError ? `That did not work (${e.status}).` : "Could not reach tabsh.";
}
function forgetRemote() {
	session++;
	view = EMPTY;
}
async function loadRemote() {
	const at = session;
	try {
		const info = await getRemote();
		if (at === session) set({ info });
	} catch (e) {
		if (at === session) set({ problem: failure(e) });
	}
}
async function change(work) {
	if (view.busy) return;
	const at = session;
	set({
		busy: true,
		problem: null
	});
	let problem = null;
	try {
		await work(at);
	} catch (e) {
		problem = failure(e);
	}
	if (at !== session) return;
	await loadRemote();
	if (at !== session) return;
	set({
		busy: false,
		problem: problem ?? view.problem
	});
}
var toggleSharing = () => change(async (at) => {
	const on = view.info !== null && view.info !== "forbidden" && view.info.enabled;
	const info = await setSharing(!on);
	if (at === session) set({
		info,
		added: on ? null : view.added
	});
});
var addRemoteDevice = (name) => change(async (at) => {
	set({ added: null });
	const device = await addDevice(name);
	if (at !== session) return;
	set({ added: {
		id: device.id,
		url: device.url,
		qr: null
	} });
	try {
		const qr = await qrSvg(device.url);
		if (at === session && view.added?.id === device.id) set({ added: {
			...view.added,
			qr
		} });
	} catch {
		if (at === session) set({ problem: "Could not draw the QR code. Use the link instead." });
	}
});
var revokeRemoteDevice = (id) => change(async (at) => {
	await revokeDevice(id);
	if (at === session && view.added?.id === id) set({ added: null });
});
// src/app/ui/about.ts
var aboutRows = null;
function uptime(up) {
	return up < 60 ? `${up}s` : up < 3600 ? `${Math.floor(up / 60)}m` : `${Math.floor(up / 3600)}h ${Math.floor(up % 3600 / 60)}m`;
}
async function loadAbout() {
	const info = await daemonFetch("/api/about").then((r) => r.json()).catch(() => null);
	aboutRows = info ? [
		["Version", info.version],
		["Shell", info.shell],
		["State", info.state_path],
		["Uptime", uptime(info.uptime_secs)],
		["Sessions", `${info.sessions_running} running, ${info.sessions_total} total`],
		["Built with", "Rust · axum · xterm.js · Solid UI"]
	] : [];
}
// src/app/ui/performance.ts
var UNITS = [
	[1024 ** 3, "GB"],
	[1024 ** 2, "MB"],
	[1024, "KB"],
	[1, "B"]
];
function formatAmount(n) {
	const rounded = n >= 10 || Number.isInteger(n) ? Math.round(n) : Math.round(n * 10) / 10;
	return Number.isInteger(rounded) ? String(Math.round(rounded)) : String(rounded);
}
function formatMemory(bytes) {
	const [unit, label] = UNITS.find(([size]) => bytes >= size) ?? [1, "B"];
	return `${formatAmount(bytes / unit)} ${label}`;
}
function formatCpu(percent) {
	const rounded = percent >= 10 ? Math.round(percent) : Math.round(percent * 10) / 10;
	return `${Number.isInteger(rounded) ? String(Math.round(rounded)) : String(rounded)}%`;
}
function performanceRows(info) {
	return [["RAM", formatMemory(info.total.memory_bytes)], ["CPU", formatCpu(info.total.cpu_percent)]];
}
// src/app/remote/model.ts
function remoteScreen(info) {
	if (info === "forbidden") return "forbidden";
	if (info.host !== null) return "host";
	if (info.address === null) return "no-tailscale";
	return info.enabled ? "on" : "off";
}
function remoteMessage(info) {
	switch (remoteScreen(info)) {
		case "forbidden": return "Open this on the Mac running tabsh.";
		case "host": return `tabsh already listens on ${info.host}. Sharing is set by HOST.`;
		case "no-tailscale": return "Install Tailscale on this Mac and the other device, sign both in to the same account, then reopen this.";
		default: return null;
	}
}
function lastSeen(device, now) {
	if (device.last_seen === null) return "Not used yet";
	const seconds = Math.max(0, now - device.last_seen);
	if (seconds < 60) return "Just now";
	if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
	if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`;
	return `${Math.floor(seconds / 86400)} d ago`;
}
// src/app/palette/pages.ts
var keyIds = Object.keys(KEYBINDINGS);
var GROUPINGS = {
	none: "No grouping",
	repo: "By repo",
	tag: "By tag"
};
function pages(ctx) {
	const { saved } = current;
	return {
		root: () => ({
			placeholder: `Search sessions and settings…  (> for sessions only)`,
			groups: [
				...ctx.sessions.length ? [{
					heading: "Sessions",
					items: ctx.sessions.map((s) => ({
						label: s.title,
						icon: () => glyph(s.status),
						hint: STATUS_NAMES[s.status],
						session: s,
						run: () => ctx.goToSession(s.id)
					}))
				}] : [],
				{
					heading: "Appearance",
					items: [
						{
							label: "Theme…",
							icon: icons.theme,
							hint: THEMES[saved.theme].name,
							keywords: "color colour scheme dark light",
							go: "theme"
						},
						{
							label: "Font…",
							icon: icons.font,
							hint: FONTS[saved.font].name,
							keywords: "typeface family",
							go: "font"
						},
						{
							label: "Font size…",
							icon: icons.size,
							hint: `${saved.fontSize}px`,
							keywords: "zoom text bigger smaller",
							go: "fontSize"
						}
					]
				},
				{
					heading: "Sound",
					items: [
						{
							label: "Typing sound…",
							icon: icons.sound,
							hint: TYPING_SOUNDS[saved.typingSound],
							keywords: "keyboard click clack audio mute",
							go: "typingSound"
						},
						{
							label: "Needs input sound…",
							icon: icons.sound,
							hint: CARD_SOUNDS[saved.needsInputSound],
							keywords: "notification alert chime board card waiting audio mute",
							go: "needsInputSound"
						},
						{
							label: "Completed sound…",
							icon: icons.sound,
							hint: CARD_SOUNDS[saved.completedSound],
							keywords: "notification alert chime board card done finished audio mute",
							go: "completedSound"
						}
					]
				},
				{
					heading: "Tabs",
					items: [
						{
							label: "Toggle board",
							icon: icons.boardPage,
							hint: keyLabel(saved.keyToggleBoard, isMac),
							keywords: "kanban cards tasks status overview",
							run: ctx.toggleBoard
						},
						{
							label: "Board layout",
							icon: icons.boardPage,
							hint: saved.boardLayout === "list" ? "List" : "Columns",
							keywords: "kanban list rows columns vertical view",
							run: ctx.toggleBoardLayout
						},
						...ctx.views.map((v) => ({
							label: `View: ${v.name}`,
							icon: icons.listFilter,
							hint: v.id === ctx.activeView ? "Active" : void 0,
							keywords: "board filter saved query view",
							run: () => ctx.applyView(v.id)
						})),
						...ctx.activeView ? [{
							label: "Clear view",
							icon: icons.listFilter,
							keywords: "board filter saved query view reset all cards",
							run: () => ctx.applyView(null)
						}] : [],
						{
							label: "Group tabs…",
							icon: icons.group,
							hint: GROUPINGS[saved.tabGrouping],
							keywords: "tags repos projects collapse filter",
							go: "tabGrouping"
						}
					]
				},
				{
					heading: "Navigate",
					items: [{
						label: "Go back",
						icon: icons.back,
						hint: keyLabel(saved.keyBack, isMac),
						keywords: KEYBINDINGS.keyBack.keywords,
						disabled: !ctx.canGoBack,
						run: ctx.canGoBack ? ctx.goBack : void 0
					}]
				},
				{
					heading: "Agents",
					items: [{
						label: "Agent providers…",
						icon: icons.agent,
						hint: saved.providers.map((p) => p.name).join(", "),
						keywords: "agent provider command resume acp startup launch claude codex gemini opencode new card",
						go: "providers"
					}]
				},
				{
					heading: "Files",
					items: [
						{
							label: "Toggle file explorer",
							icon: icons.explorer,
							hint: keyLabel(saved.keyToggleExplorer, isMac),
							keywords: "files sidebar tree folders project",
							run: ctx.toggleExplorer
						},
						{
							label: "Search files",
							icon: icons.explorer,
							hint: keyLabel(saved.keySearchFiles, isMac),
							keywords: "find filter name tree explorer",
							run: ctx.searchFiles
						},
						...ctx.hasFile ? [{
							label: "Close file",
							icon: icons.info,
							keywords: "pane editor hide",
							run: ctx.closeFile
						}] : []
					]
				},
				{
					heading: "Keybindings",
					items: keyIds.map((id) => ({
						label: `${KEYBINDINGS[id].name}…`,
						icon: icons.keybinding,
						hint: keyLabel(saved[id], isMac),
						keywords: `shortcut hotkey keybinding keyboard ${KEYBINDINGS[id].keywords} ${keyLabel(saved[id], isMac, true)}`,
						go: id
					}))
				},
				{
					heading: "Help",
					items: [
						{
							label: "Show welcome",
							icon: icons.preview,
							keywords: "onboarding tour intro",
							run: ctx.showWelcome
						},
						{
							label: "Open on another device…",
							icon: icons.info,
							keywords: "phone tablet tailscale remote qr share pair",
							go: "remote"
						},
						{
							label: "Performance…",
							icon: icons.activity,
							keywords: "cpu ram memory usage stats",
							go: "performance"
						},
						{
							label: "About tabsh…",
							icon: icons.info,
							keywords: "version info uptime shell",
							go: "about"
						}
					]
				}
			]
		}),
		providers: () => ({
			placeholder: "Search providers…",
			groups: [{
				heading: "Agent providers",
				items: saved.providers.map((p, i) => ({
					label: p.name,
					icon: providerIcon(p.command),
					hint: p.command,
					keywords: `${p.command} ${p.resume}`,
					go: `provider:${i}`
				}))
			}, ...saved.providers.length < 12 ? [{
				heading: "New",
				items: [{
					label: "Add provider…",
					icon: icons.plus,
					keywords: "new create custom agent",
					edit: {
						value: "",
						placeholder: "Name the provider, then Enter  (Esc to cancel)",
						save: (name) => {
							const problem = providerNameProblem(saved.providers, -1, name);
							if (problem) return { problem };
							const n = name.trim();
							const p = {
								name: n,
								command: `${n.toLowerCase()} {prompt}`,
								resume: ""
							};
							saveSetting("providers", [...saved.providers, p]);
							return { next: `provider:${saved.providers.length}` };
						}
					}
				}]
			}] : []]
		}),
		performance: () => ({
			placeholder: "Search performance…",
			groups: [{
				heading: "Performance",
				items: ctx.performance === null ? [{
					label: "Loading…",
					disabled: true
				}] : ctx.performance.length ? ctx.performance.map(([label, value]) => ({
					label,
					hint: value,
					keywords: value,
					copy: value
				})) : [{
					label: "Could not reach the tabsh daemon.",
					disabled: true
				}]
			}]
		}),
		about: () => ({
			placeholder: "Search about tabsh…",
			groups: [{
				heading: "About tabsh",
				items: ctx.about === null ? [{
					label: "Loading…",
					disabled: true
				}] : ctx.about.length ? ctx.about.map(([label, value]) => ({
					label,
					hint: value,
					keywords: value,
					copy: value
				})) : [{
					label: "Could not reach the tabsh daemon.",
					disabled: true
				}]
			}]
		}),
		remote: () => remotePage(ctx),
		...Object.fromEntries(remoteDevices(ctx.remote).map((d) => [`remote:${d.id}`, () => ({
			placeholder: `${d.name}…`,
			groups: [{
				heading: d.name,
				items: [{
					label: "Revoke",
					icon: icons.trash,
					hint: lastSeen(d, Date.now() / 1e3),
					keywords: "remove delete forget unpair",
					run: () => ctx.revokeDevice(d.id),
					go: "remote"
				}]
			}]
		})])),
		...Object.fromEntries(saved.providers.map((_, i) => [`provider:${i}`, () => providerPage(saved.providers, i)])),
		theme: () => {
			const entries = Object.entries(THEMES);
			const item = ([id, t]) => ({
				label: t.name,
				key: "theme",
				value: id,
				swatch: t.colors
			});
			return {
				placeholder: "Search themes…",
				groups: [
					{
						heading: "System",
						items: entries.filter(([, t]) => t.system).map(item)
					},
					{
						heading: "Dark",
						items: entries.filter(([, t]) => !t.system && !t.light).map(item)
					},
					{
						heading: "Light",
						items: entries.filter(([, t]) => !t.system && t.light).map(item)
					}
				]
			};
		},
		font: () => ({
			placeholder: "Search fonts…",
			groups: [{
				heading: "Font",
				items: Object.entries(FONTS).map(([id, f]) => ({
					label: f.name,
					key: "font",
					value: id,
					hint: f.google ? "Google Fonts" : "System"
				}))
			}]
		}),
		typingSound: () => ({
			placeholder: "Search…",
			groups: [{
				heading: "Typing sound",
				items: Object.entries(TYPING_SOUNDS).map(([id, name]) => ({
					label: name,
					key: "typingSound",
					value: id
				}))
			}]
		}),
		...Object.fromEntries(["needsInputSound", "completedSound"].map((key) => [key, () => ({
			placeholder: "Search…",
			groups: [{
				heading: key === "needsInputSound" ? "Needs input sound" : "Completed sound",
				items: Object.entries(CARD_SOUNDS).map(([id, name]) => ({
					label: name,
					key,
					value: id
				}))
			}]
		})])),
		fontSize: () => ({
			placeholder: "Search sizes…",
			groups: [{
				heading: "Font size",
				items: FONT_SIZES.map((n) => ({
					label: `${n}px`,
					key: "fontSize",
					value: n
				}))
			}]
		}),
		tabGrouping: () => ({
			placeholder: "Group tabs…",
			groups: [{
				heading: "Group tabs",
				items: Object.entries(GROUPINGS).map(([value, label]) => ({
					label,
					key: "tabGrouping",
					value
				}))
			}]
		}),
		...Object.fromEntries(keyIds.map((id) => [id, () => {
			const { presets } = KEYBINDINGS[id];
			const combos = presets.includes(saved[id]) ? presets : [...presets, saved[id]];
			return {
				placeholder: "Search shortcuts…",
				groups: [{
					heading: KEYBINDINGS[id].name,
					items: combos.map((combo) => ({
						label: keyLabel(combo, isMac),
						key: id,
						value: combo,
						keywords: keyLabel(combo, isMac, true)
					}))
				}, {
					heading: "Custom",
					items: [{
						label: "Record shortcut…",
						icon: icons.keybinding,
						keywords: "custom record press new other",
						record: id
					}]
				}]
			};
		}]))
	};
}
function providerPage(list, i) {
	const p = list[i];
	const self = `provider:${i}`;
	const put = (changes) => saveSetting("providers", list.map((q, j) => {
		if (j !== i) return q;
		const next = {
			...q,
			...changes
		};
		if (changes.acp !== void 0 && !changes.acp) delete next.acp;
		return next;
	}));
	const command = (field, placeholder) => ({
		value: p[field] ?? "",
		placeholder,
		save: (value) => {
			const v = value.trim();
			if (field === "command" && !v) return { problem: "The startup command can’t be empty" };
			put({ [field]: v });
			return { next: self };
		}
	});
	return {
		placeholder: `${p.name}…`,
		groups: [{
			heading: p.name,
			items: [
				{
					label: "Name…",
					icon: icons.edit,
					hint: p.name,
					keywords: "rename title",
					edit: {
						value: p.name,
						placeholder: "Name, then Enter  (Esc to cancel)",
						save: (name) => {
							const problem = providerNameProblem(list, i, name);
							if (problem) return { problem };
							put({ name: name.trim() });
							if (current.saved.agentProvider === p.name) saveSetting("agentProvider", name.trim());
							return { next: self };
						}
					}
				},
				{
					label: "Startup command…",
					icon: icons.edit,
					hint: p.command,
					keywords: "launch start run command prompt",
					edit: command("command", "{prompt} is the card’s first prompt, {session} a conversation id tabsh picks; Enter saves  (Esc to cancel)")
				},
				{
					label: "Resume command…",
					icon: icons.edit,
					hint: p.resume || "None",
					keywords: "resume restart continue session restore",
					edit: command("resume", "{session} is the conversation (tabsh’s, or what its hooks report); empty for none  (Esc to cancel)")
				},
				{
					label: "ACP command…",
					icon: icons.edit,
					hint: p.acp || "None — UI mode stays off",
					keywords: "acp ui mode chat agent client protocol",
					edit: command("acp", "Command that speaks ACP for UI-mode cards (e.g. opencode acp); empty keeps UI mode off  (Esc to cancel)")
				}
			]
		}, ...list.length > 1 ? [{
			heading: "Remove",
			items: [{
				label: "Delete provider",
				icon: icons.trash,
				keywords: "remove delete",
				run: () => saveSetting("providers", list.filter((_, j) => j !== i)),
				go: "providers"
			}]
		}] : []]
	};
}
function remoteDevices(remote) {
	return remote.info && remote.info !== "forbidden" ? remote.info.devices : [];
}
function remotePage(ctx) {
	const { info, problem, busy, added } = ctx.remote;
	const notes = [];
	if (problem) notes.push({
		label: problem,
		disabled: true
	});
	if (info === null) notes.push({
		label: "Loading…",
		disabled: true
	});
	const screen = info === null ? null : remoteScreen(info);
	const message = info === null ? null : remoteMessage(info);
	if (message) notes.push({
		label: message,
		disabled: true
	});
	const groups = [];
	if (notes.length) groups.push({
		heading: "Open on another device",
		items: notes
	});
	if (info === null || info === "forbidden" || screen !== "on" && screen !== "off") return {
		placeholder: "Search devices…",
		groups
	};
	groups.push({
		heading: "Sharing",
		items: [{
			label: "Share over Tailscale",
			icon: icons.activity,
			hint: info.enabled ? `On · ${info.address}:${info.port}` : "Off",
			keywords: "tailscale share remote on off enable disable",
			checked: info.enabled,
			disabled: busy,
			run: ctx.toggleSharing,
			go: "remote"
		}, ...info.error ? [{
			label: info.error,
			disabled: true
		}] : []]
	});
	if (!info.enabled) return {
		placeholder: "Search devices…",
		groups
	};
	if (added) groups.push({
		heading: "New device · shown once",
		items: [...added.qr ? [{
			label: "Scan with the other device",
			figure: added.qr
		}] : [], {
			label: "Copy link",
			icon: icons.send,
			hint: "or open it on the other device",
			keywords: "link url copy clipboard",
			copy: added.url
		}]
	});
	groups.push({
		heading: "Devices",
		items: [{
			label: "Add device…",
			icon: icons.plus,
			keywords: "new pair phone tablet qr",
			disabled: busy,
			edit: {
				value: "iPhone",
				placeholder: "Name the device, then Enter  (Esc to cancel)",
				save: (name) => {
					ctx.addDevice(name.trim());
					return { next: "remote" };
				}
			}
		}, ...info.devices.map((d) => ({
			label: d.name,
			icon: icons.info,
			hint: lastSeen(d, Date.now() / 1e3),
			keywords: "device revoke",
			go: `remote:${d.id}`
		}))]
	});
	return {
		placeholder: "Search devices…",
		groups
	};
}
// src/app/palette/palette.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div class="palette-figure flex justify-center py-2 [&amp;_svg]:size-48 [&amp;_svg]:max-w-full [&amp;_svg]:rounded-lg">`);
var _tmpl$2 = /* @__PURE__ */ template(`<span class="min-w-0 flex-1 truncate">`);
var _tmpl$3 = /* @__PURE__ */ template(`<span class="flex gap-0.5 rounded border border-border p-[3px]">`);
var _tmpl$4 = /* @__PURE__ */ template(`<i class="h-2.5 w-1.5 rounded-[1px]">`);
var _tmpl$5 = /* @__PURE__ */ template(`<span class="ml-auto min-w-0 truncate text-xs text-muted-foreground">`);
var _tmpl$6 = /* @__PURE__ */ template(`<span class="ml-1 shrink-0">`);
var paletteInput = () => document.getElementById("palette-input");
var [page, setPage] = syncSignal(null);
var opened = false;
var [isOpen, setIsOpen] = syncSignal(false);
var recording = null;
var editing = null;
var [listHidden, setListHidden] = syncSignal(false);
var [query, setQuery] = syncSignal("");
var [placeholder, setPlaceholder] = syncSignal("");
var [highlight, setHighlight] = syncSignal(null);
var performanceView = null;
async function loadPerformance() {
	const info = await daemonFetch("/api/performance").then((r) => r.ok ? r.json() : null).catch(() => null);
	performanceView = info ? performanceRows(info) : [];
}
function paletteSessions() {
	const cards = store.sessions.filter((s) => !s.leaving()).map((s) => ({
		s,
		id: s.id,
		statusAt: s.card().statusAt,
		archived: s.card().status === "archived"
	}));
	return recentFirst(cards, visits(), store.active?.id ?? null).map(({ s }, rank) => ({
		id: s.id,
		title: s.name(),
		status: s.card().status,
		cwd: s.card().cwd,
		note: s.card().note,
		rank
	}));
}
function palettePages() {
	const active = store.active;
	return pages({
		hasFile: !!active && !!loadedPane()?.hasFile(active.id),
		closeFile: () => go({ file: null }),
		about: aboutRows,
		performance: performanceView,
		toggleExplorer,
		toggleBoard: () => toggleBoard(),
		toggleBoardLayout,
		views: boardViews(),
		activeView: activeViewId(),
		applyView,
		showWelcome: () => {
			closePalette();
			showWelcome();
		},
		remote: remoteView(),
		toggleSharing: () => void toggleSharing(),
		addDevice: (name) => void addRemoteDevice(name),
		revokeDevice: (id) => void revokeRemoteDevice(id),
		searchFiles,
		canGoBack: navigation.canGoBack,
		goBack: backPastPalette,
		sessions: paletteSessions(),
		goToSession: (id) => go({
			tab: id,
			drawer: true
		})
	});
}
var [menu, setMenu] = syncSignal([]);
var rowsById = /* @__PURE__ */ new Map();
function showPage(name) {
	setPage(name);
	recording = null;
	editing = null;
	setListHidden(false);
	const { placeholder: hint, groups } = palettePages()[name]();
	const next = groups.map((g) => ({
		heading: g.heading,
		rows: g.items.map((item) => ({
			id: `pi-${rowSeq++}`,
			item,
			checked: !!(item.key && current.saved[item.key] === item.value || item.checked)
		}))
	}));
	rowsById = new Map(next.flatMap((g) => g.rows.map((r) => [r.id, r])));
	setMenu(next);
	setQuery("");
	setPlaceholder(name === "root" ? hint : `${hint}  (Esc to go back)`);
	const rows = next.flatMap((g) => g.rows).filter((r) => selectable(r.item));
	setHighlight((rows.find((r) => r.checked) ?? rows[0])?.id ?? null);
	if (name === "root") applySettings(current.saved);
	flush();
	paletteInput().focus();
}
var selectable = (item) => !item.figure && !item.disabled;
var rowSeq = 0;
function firstShown() {
	const raw = paletteInput().value;
	for (const g of menu()) for (const r of g.rows) if (selectable(r.item) && matches(r, raw, page())) return r.id;
	return null;
}
function matches(r, raw, at) {
	const q = parseQuery(raw, at === "root");
	return r.item.session ? sessionMatches(r.item.session, q) : itemMatches({
		label: r.item.label,
		keywords: r.item.keywords ?? ""
	}, q);
}
function PaletteGroup(props) {
	const rows = createMemo(() => props.group.rows.filter((r) => matches(r, query(), page())));
	return memo(() => {
		return memo(() => {
			return !!rows().length;
		})() ? createComponent(CommandGroup, { get children() {
			return [createComponent(CommandGroupLabel, { get children() {
				return props.group.heading;
			} }), createComponent(For, {
				get each() {
					return rows();
				},
				children: (row) => createComponent(PaletteRow, { row })
			})];
		} }) : void 0;
	});
}
var SWATCH = [
	"red",
	"green",
	"yellow",
	"blue",
	"magenta"
];
var keepsOpen = (item) => !!(item.go || item.record || item.edit || item.copy !== void 0);
function pick(item) {
	if (item.go) {
		item.run?.();
		go({ palette: item.go }, "replace");
	} else if (item.record) startRecording(item.record);
	else if (item.edit) startEditing(item.edit);
	else if (item.copy !== void 0) navigator.clipboard.writeText(item.copy).then(() => setPlaceholder(`Copied ${item.label}  (Esc to go back)`), () => {});
	else if (item.key) saveSetting(item.key, item.value);
	else item.run?.();
}
function run(value) {
	const row = rowsById.get(value);
	if (!row || !selectable(row.item)) return;
	pick(row.item);
	if (!keepsOpen(row.item)) closePalette();
}
var previewed;
function highlighted(proposed) {
	const value = proposed ?? firstShown();
	setHighlight(value);
	const item = value ? rowsById.get(value)?.item : void 0;
	if (opened && item?.key) applySettings({
		...current.saved,
		[item.key]: item.value
	});
	if (opened && item?.key === "typingSound" && item !== previewed) previewSound(String(item.value));
	if (opened && (item?.key === "needsInputSound" || item?.key === "completedSound") && item !== previewed) previewChime(String(item.value));
	if (opened && item?.preview) item.preview();
	previewed = item;
}
function PaletteRow(props) {
	const item = props.row.item;
	if (item.figure) {
		var _el$ = getNextElement(_tmpl$);
		insert(_el$, scope(() => {
			return item.figure;
		}));
		effect(() => item.label, (_v$) => {
			setAttribute(_el$, "data-filter", _v$);
		});
		return _el$;
	}
	const { swatch } = item;
	return createComponent(CommandItem, {
		get value() {
			return props.row.id;
		},
		get label() {
			return item.label;
		},
		get disabled() {
			return item.disabled;
		},
		get "data-filter"() {
			return item.label;
		},
		get "data-keywords"() {
			return item.keywords ?? "";
		},
		get "data-session"() {
			return item.session?.id;
		},
		get "data-checked"() {
			return props.row.checked ? "true" : void 0;
		},
		class: "gap-2",
		get children() {
			return [
				memo(() => {
					return item.icon?.() ?? (swatch && (() => {
						var _el$3 = getNextElement(_tmpl$3);
						insert(_el$3, scope(() => {
							return SWATCH.map((c) => (() => {
								var _el$4 = getNextElement(_tmpl$4);
								effect(() => swatch[c], (_v$) => {
									setStyleProperty(_el$4, "background", _v$);
								});
								return _el$4;
							})());
						}));
						effect(() => swatch.background, (_v$) => {
							setStyleProperty(_el$3, "background", _v$);
						});
						return _el$3;
					})());
				}),
				(() => {
					var _el$2 = getNextElement(_tmpl$2);
					insert(_el$2, scope(() => {
						return item.label;
					}));
					effect(() => !!item.disabled, (_v$) => {
						_el$2.classList.toggle("whitespace-normal", _v$);
					});
					return _el$2;
				})(),
				memo(() => {
					return memo(() => {
						return !!item.hint;
					})() ? (() => {
						var _el$5 = getNextElement(_tmpl$5);
						insert(_el$5, scope(() => {
							return item.hint;
						}));
						return _el$5;
					})() : item.hint;
				}),
				memo(() => {
					return memo(() => {
						return !!(item.key || item.checked);
					})() ? (() => {
						var _el$6 = getNextElement(_tmpl$6);
						insert(_el$6, scope(() => {
							return icons.check();
						}));
						effect(() => !props.row.checked, (_v$) => {
							_el$6.classList.toggle("invisible", _v$);
						});
						return _el$6;
					})() : item.key || item.checked;
				})
			];
		}
	});
}
function Palette() {
	return createComponent(Dialog, {
		get open() {
			return isOpen();
		},
		onOpenChange: (next) => {
			if (!next) closePalette();
		},
		get children() {
			return createComponent(DialogContent, {
				id: "palette",
				keepMounted: true,
				finalFocus: "none",
				showCloseButton: false,
				class: "top-[10%] flex max-h-[min(75%,44rem)] max-w-[min(36rem,calc(100%-2rem))] translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(36rem,calc(100%-2rem))] max-[799px]:top-auto max-[799px]:bottom-[var(--keyboard,0px)] max-[799px]:left-0 max-[799px]:w-full max-[799px]:max-w-none max-[799px]:translate-x-0 max-[799px]:rounded-b-none max-[799px]:max-h-[calc(85dvh-var(--keyboard,0px))] max-[799px]:sm:max-w-none",
				get children() {
					return [createComponent(DialogTitle, {
						class: "sr-only",
						children: "Command menu"
					}), createComponent(Command, {
						class: "min-h-0 flex-1",
						filter: false,
						get query() {
							return query();
						},
						onQueryChange: (next) => setQuery(next),
						get value() {
							return highlight();
						},
						onValueChange: (next) => highlighted(next),
						onAction: (value) => run(value),
						get children() {
							return [createComponent(CommandInput, {
								id: "palette-input",
								"aria-label": "Search",
								autocomplete: "off",
								autocorrect: "off",
								spellcheck: "false",
								get placeholder() {
									return placeholder();
								}
							}), createComponent(Show, {
								get when() {
									return !listHidden();
								},
								get children() {
									return [createComponent(CommandEmpty, { children: "No results found." }), createComponent(CommandList, {
										id: "palette-menu",
										class: "scroll-fade-y max-h-none min-h-0 flex-1",
										get children() {
											return createComponent(For, {
												get each() {
													return menu();
												},
												children: (g) => createComponent(PaletteGroup, { group: g })
											});
										}
									})];
								}
							})];
						}
					})];
				}
			});
		}
	});
}
function startRecording(id) {
	recording = id;
	setQuery("");
	setPlaceholder("Press the new shortcut…  (Esc to cancel)");
	flush();
	paletteInput().focus();
}
function startEditing(edit) {
	editing = edit;
	setListHidden(true);
	setQuery(edit.value);
	setPlaceholder(edit.placeholder);
	flush();
	paletteInput().focus();
	paletteInput().select();
}
function editKey(e) {
	if (!editing || !opened || e.target !== paletteInput()) return;
	if (e.key !== "Enter" && e.key !== "Escape") return;
	e.preventDefault();
	e.stopImmediatePropagation();
	const at = page() ?? "root";
	if (e.key === "Escape") {
		showPage(at);
		return;
	}
	const result = editing.save(paletteInput().value);
	if ("problem" in result) {
		setPlaceholder(`${result.problem}  (Esc to cancel)`);
		if (!paletteInput().value.trim()) setQuery("");
		return;
	}
	if (result.next === at) showPage(at);
	else go({ palette: result.next }, "replace");
}
function recordKey(e) {
	if (!recording || !opened) return;
	e.preventDefault();
	e.stopImmediatePropagation();
	if (e.key === "Escape" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
		showPage(recording);
		return;
	}
	const combo = comboFromEvent(e);
	if (!combo) return;
	const problem = comboProblem(combo, recording, current.saved, isMac);
	if (problem) {
		setPlaceholder(`${problem}. Try another  (Esc to cancel)`);
		return;
	}
	const id = recording;
	saveSetting(id, combo);
	showPage(id);
}
function backKey(e) {
	if (!opened || editing || recording || e.target !== paletteInput()) return;
	if (!(e.key === "Escape" || e.key === "Backspace" && !paletteInput().value)) return;
	const at = page();
	if (at && at !== "root") {
		e.preventDefault();
		e.stopImmediatePropagation();
		const up = at.startsWith("provider:") ? "providers" : at.startsWith("remote:") ? "remote" : "root";
		go({ palette: up }, "replace");
	} else if (e.key === "Escape") {
		e.preventDefault();
		e.stopImmediatePropagation();
		closePalette();
	}
}
function showPalette(at) {
	const wasRemote = isRemotePage(page());
	if (!isRemotePage(at)) forgetRemote();
	if (!at) {
		setPage(null);
		closePalette();
		return;
	}
	if (!opened) {
		opened = true;
		setIsOpen(true);
		setPreviewing(true);
	} else if (page() === at) return;
	if (at === "about") loadAbout().then(() => {
		if (page() === "about") showPage("about");
	});
	if (at === "performance") loadPerformance().then(() => {
		if (page() === "performance") showPage("performance");
	});
	if (isRemotePage(at) && !wasRemote) loadRemote();
	showPage(at);
}
var isRemotePage = (name) => name === "remote" || !!name?.startsWith("remote:");
function closePalette() {
	if (!opened) return;
	opened = false;
	setIsOpen(false);
	flush();
	forgetRemote();
	recording = null;
	editing = null;
	setPreviewing(false);
	applySettings(current.saved);
	const shown = onScreen();
	if (shown) focusAgentSurface(isChatCard(shown), shown.id, shown.term);
	if (!here().palette || isLeavingPalette()) return;
	if (isPaletteEntry()) back();
	else go({ palette: null }, "replace");
}
var isOpened = () => opened;
function step(to) {
	const known = !to.palette || Object.hasOwn(palettePages(), to.palette);
	showPalette(known ? to.palette : "root");
	return known ? void 0 : { palette: "root" };
}
function init() {
	onRemoteChange(() => {
		if (opened && isRemotePage(page()) && !editing) showPage(page());
	});
}
export { Palette, backKey, closePalette, editKey, init, isOpened, page, recordKey, setPage, step };
