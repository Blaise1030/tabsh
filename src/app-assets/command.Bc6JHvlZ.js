import { D as template, T as spread, b as runHydrationEvents, f as getNextElement, g as memo, h as insert } from "./web.dev.CAipSST6.js";
import { A as createChange, B as definePrimitive, D as usePart, It as takeTypedText, O as usePrimitive, T as useAround, X as onProps, _ as cva, ft as announcePending, g as cn, it as deriveFromOptions, m as Button, n as hugeicons, pt as isPromise, rt as afterBind, t as buildSvg, tt as selects, v as createChildFlag, w as rootScope, y as createParts } from "./hugeicons.ChDgbBeh.js";
import { A as listStep, C as registerItem, D as warnIfUnnamed, M as filterAttribute, O as keepListing, S as positionAttrs, T as statusPart, a as announceResults, b as optionGroupPart, c as matchMode, f as emptyPart, i as endComposition, j as createFilteredListbox, k as noListing, m as groupLabelPart, n as pressKeepsFocus, o as createLoadMore, r as composingInput, s as itemTextPart, v as listStepKeys, x as optionSeparatorPart } from "./press-keeps-focus.Bzt9orew.js";
import { C as bindPartShortcut, Dt as isApple, E as shortcuts, Et as initialApple, G as elements, J as flagWhileBound, S as adoptPlatform, St as ariaKeyshortcuts, Tt as formatShortcut, X as later, Z as settleFlag, c as useControllerEntry, mt as idPart, q as labelElements, w as shortcutOf } from "./popup.ir6iz_ki.js";
import { i as normalize, l as matchVersion, u as startsWord } from "./typeahead.Bl39W1wq.js";
import { n as live, t as direct } from "./live.DGPNQxvB.js";
import { i as selectEvent, t as isComposing } from "./events.Dp1GUFqR.js";
import { n as optionIcon, t as itemIconPart } from "./item-icon.DptK0Xso.js";
import { A as onCleanup, O as merge, S as useContext, _ as createUniqueId, c as createComponent, k as omit, l as createContext, n as For } from "./solid.dev.0vK90Kku.js";
import "./dialog.c0466MUx.js";
import { t as Textarea } from "./textarea.DiD7_Bm4.js";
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
// src/app/kit/input-group.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<div>`);
var InputGroup = (props) => (() => {
	var _el$ = getNextElement(_tmpl$$1);
	spread(_el$, [
		{
			"data-slot": "input-group",
			role: "group"
		},
		props,
		{ get "class"() {
			return cn("h-8 rounded-lg border border-input transition-colors in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:bg-input/50 has-disabled:opacity-50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[[data-ui=input-group-control]:focus-visible]:border-ring has-[[data-ui=input-group-control]:focus-visible]:ring-3 has-[[data-ui=input-group-control]:focus-visible]:ring-ring/50 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col dark:bg-input/30 dark:has-disabled:bg-input/80 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5 group/input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto", props.class);
		} }
	], false);
	runHydrationEvents();
	return _el$;
})();
var inputGroupAddonVariants = cva("h-auto gap-2 py-1.5 text-sm font-medium text-muted-foreground group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4 flex cursor-text items-center justify-center select-none", {
	variants: { align: {
		"inline-start": "pl-2 has-[>button]:ml-[-0.3rem] has-[>kbd]:ml-[-0.15rem] order-first",
		"inline-end": "pr-2 has-[>button]:mr-[-0.3rem] has-[>kbd]:mr-[-0.15rem] order-last",
		"block-start": "px-2.5 pt-2 in-[[data-slot=input-group]:has(>input)]:pt-2 [.border-b]:pb-2 order-first w-full justify-start",
		"block-end": "px-2.5 pb-2 in-[[data-slot=input-group]:has(>input)]:pb-2 [.border-t]:pt-2 order-last w-full justify-start"
	} },
	defaultVariants: { align: "inline-start" }
});
var handleInputGroupAddonClick = (event) => {
	const target = event.target;
	if (!event.currentTarget.contains(target)) return;
	const hit = target.closest("button, input, textarea, label, a, [role=menu], [role=dialog], [role=listbox]");
	if (hit && event.currentTarget.contains(hit)) return;
	const group = event.currentTarget.parentElement;
	(group?.querySelector("[data-ui=input-group-control]") ?? group?.querySelector("input"))?.focus();
};
var InputGroupAddon = (props) => {
	const others = omit(props, "class", "align");
	const align = () => props.align ?? "inline-start";
	var _el$2 = getNextElement(_tmpl$$1);
	spread(_el$2, [{
		role: "group",
		"data-slot": "input-group-addon",
		get "data-align"() {
			return align();
		},
		get "class"() {
			return cn(inputGroupAddonVariants({ align: align() }), props.class);
		},
		onClick: handleInputGroupAddonClick
	}, others], false);
	runHydrationEvents();
	return _el$2;
};
var inputGroupButtonVariants = cva("gap-2 text-sm flex items-center shadow-none", {
	variants: { size: {
		xs: "h-6 gap-1 rounded-[calc(var(--radius)-3px)] px-1.5 [&>svg:not([class*='size-'])]:size-3.5",
		sm: "",
		"icon-xs": "size-6 rounded-[calc(var(--radius)-3px)] p-0 has-[>svg]:p-0",
		"icon-sm": "size-8 p-0 has-[>svg]:p-0"
	} },
	defaultVariants: { size: "xs" }
});
var InputGroupButton = (props) => {
	const others = omit(props, "class", "type", "variant", "size");
	const size = () => props.size ?? "xs";
	const variant = () => props.variant ?? "ghost";
	const type = () => props.type ?? "button";
	return createComponent(Button, merge({
		get type() {
			return type();
		},
		get "data-size"() {
			return size();
		},
		get variant() {
			return variant();
		},
		get "class"() {
			return cn(inputGroupButtonVariants({ size: size() }), props.class);
		}
	}, others));
};
var InputGroupTextarea = (props) => createComponent(Textarea, merge({
	"data-slot": "input-group-control",
	"data-ui": "input-group-control"
}, props, { get "class"() {
	return cn("rounded-none border-0 bg-transparent py-2 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent flex-1 resize-none", props.class);
} }));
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
var CommandSeparator$1 = parts.Separator;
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
					if ("type" in entry && entry.type === "separator") return createComponent(CommandSeparator$1, {});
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
var _tmpl$ = /* @__PURE__ */ template(`<div data-ui=command-input-wrapper class="p-1 pb-0">`);
var Command = (props) => createComponent(Command$1, merge(props, { get "class"() {
	return cn("rounded-xl! bg-popover p-1 text-popover-foreground flex size-full flex-col overflow-hidden", props.class);
} }));
var CommandInput = (props) => (() => {
	var _el$ = getNextElement(_tmpl$);
	insert(_el$, createComponent(InputGroup, {
		class: "h-8! rounded-lg! border-input/30 bg-input/30 shadow-none! *:data-[slot=input-group-addon]:pl-2!",
		get children() {
			return [createComponent(CommandInput$1, merge({
				"aria-label": "Search commands",
				"data-ui": "input-group-control"
			}, props, { get "class"() {
				return cn("w-full text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50", props.class);
			} })), createComponent(InputGroupAddon, { get children() {
				return buildSvg(hugeicons.search, {
					hidden: true,
					class: "size-4 shrink-0 opacity-50"
				});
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
var CommandSeparator = (props) => createComponent(CommandSeparator$1, merge(props, { get "class"() {
	return cn("-mx-1 h-px bg-border", props.class);
} }));
var CommandItem = (props) => createComponent(CommandItem$1, merge(props, { get "class"() {
	return cn("relative flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden select-none in-data-[slot=dialog-content]:rounded-lg! data-highlighted:bg-muted data-highlighted:text-foreground [&_svg:not([class*='size-'])]:size-4 data-highlighted:*:[svg]:text-foreground group/command-item relative flex cursor-default items-center outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50", props.class);
} }));
export { CommandInput as a, CommandSeparator as c, InputGroupButton as d, InputGroupTextarea as f, CommandGroupLabel as i, InputGroup as l, CommandEmpty as n, CommandItem as o, CommandGroup as r, CommandList as s, Command as t, InputGroupAddon as u };
