import { E as template, b as scope, d as getNextElement, h as memo, m as insert, w as spread, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { B as placementOptions, C as joinField, Ct as composedClosest, Dt as isApple, K as elements, L as selectPreset, Q as settleFlag, S as pointerModalAttribute, W as createPopup, Y as flagWhileBound, a as renderPopup, d as withTarget, dt as ownsEvent, et as deriveOpen, ft as registerPopupElement, gt as openAttrs, ht as idPart, i as providesContainer, it as popupContentAttrs, l as useControllerEntry, n as noContainer, o as resolvePopupContainer, q as accessibleName, rt as openerOf, s as sheetViewport, u as useControllerTarget, w as useFieldControl, wt as composedContains, z as contentAnchor } from "./links.sQY2NVnm.js";
import { A as listStep, D as warnIfUnnamed, E as valueInputPart, M as filterAttribute, N as revealInList, O as keepListing, S as positionAttrs, T as statusPart, _ as itemIndicatorPart, a as announceResults, b as optionGroupPart, c as matchMode, d as bindItem, f as emptyPart, g as isLocked, h as hiddenInputPart, i as endComposition, j as createFilteredListbox, k as noListing, l as opensIntoList, m as groupLabelPart, o as createLoadMore, p as formAttrs, r as composingInput, s as itemTextPart, t as holdFocus, u as arrowPart, v as listStepKeys, w as rootPart, x as optionSeparatorPart, y as noItems } from "./press-keeps-focus.Cocy474r.js";
import { B as renderStatic, G as usePrimitive, Gt as formInternals, H as useAround, I as createParts, L as mayHaveProp, N as cn, R as ownChildren, V as rootScope, W as usePart, Wt as dispatchChange, Y as modalityOf, _t as selects, bt as deriveFromOptions, et as trackModality, ft as onProps, nn as keepsValueOnReset, nt as definePrimitive, q as createChange, qt as isDisabled, vt as sameValue, wt as itemKey, yt as afterBind, z as providePrimitive } from "./api.DK9Bnme3.js";
import { C as isTypeaheadKey, M as bindPageLocale, N as localeOf } from "./dropdown-menu.CdXy8ABY.js";
import { r as on, t as isComposing } from "./events.Dp1GUFqR.js";
import { g as live, h as direct } from "./dialog.DiPgDZGM.js";
import { A as onCleanup, D as isStatic, J as untrack, O as merge, S as useContext, a as Show, c as createComponent, d as createMemo, k as omit, l as createContext, n as For, u as createEffect } from "./solid.dev.0vK90Kku.js";
// node_modules/@ui-sdk/core/dist/foundation/lists/listbox-value.js
var listFormats = /* @__PURE__ */ new Map();
function formatLabels(labels, { maxLabels, getMoreLabel } = {}, locale = "en-US") {
	if (maxLabels === void 0) return labels.join(", ");
	const shown = labels.length > maxLabels ? [...labels.slice(0, maxLabels), (getMoreLabel ?? ((count) => `${count} more`))(labels.length - maxLabels)] : labels;
	if (typeof Intl.ListFormat !== "function") return shown.join(", ");
	const joined = getMoreLabel ? locale : "en-US";
	let format = listFormats.get(joined);
	if (!format) listFormats.set(joined, format = new Intl.ListFormat(joined, { type: "conjunction" }));
	return format.format(shown);
}
function listOf(value) {
	return Array.isArray(value) ? value : value === null || value === void 0 ? [] : [value];
}
var holds = (memo, value) => Array.isArray(value) ? sameValue(memo.values, value) : memo.value === value;
function createValueSelection(config) {
	const { store, options, listbox, toKey, onDestroy } = config;
	let keysMemo;
	let labelsQueued = false;
	let learned = false;
	let lastLabels = [];
	let restoring;
	let stopWaiting;
	let filling = false;
	onDestroy(stopRestoring);
	deriveFromOptions({ store }, ["value", "initial"], (synced, state, next) => {
		if (synced.multiple === void 0 || synced.multiple === state.multiple) return;
		const shaped = (value) => synced.multiple ? listOf(value) : Array.isArray(value) ? value[0] ?? null : value;
		return {
			initial: shaped(state.initial),
			...next.value === void 0 && { value: shaped(state.value) }
		};
	});
	function memoFor(value) {
		const given = options();
		const { itemToValue } = given;
		const waiting = restoring?.value === value ? restoring : void 0;
		const memo = keysMemo?.restoring === waiting ? keysMemo : void 0;
		if (memo && memo.value === value && memo.options === given) return memo;
		if (memo && memo.itemToValue === itemToValue && holds(memo, value)) {
			memo.value = value;
			memo.options = given;
			return memo;
		}
		const values2 = [...listOf(value)];
		const keys2 = values2.map((item, index) => waiting?.keys.get(index) ?? toKey(item));
		return keysMemo = {
			value,
			options: given,
			itemToValue,
			values: values2,
			keys: keys2,
			set: new Set(keys2),
			restoring: waiting
		};
	}
	function stopRestoring() {
		stopWaiting?.();
		stopWaiting = restoring = void 0;
	}
	function fillArrived() {
		const current = restoring;
		if (!current) return;
		if (store.get().value !== current.value) return stopRestoring();
		const values2 = [...listOf(current.value)];
		const keys2 = new Map(current.keys);
		for (const [index, key] of current.keys) {
			const value2 = listbox.valueOf(key);
			if (value2 === void 0) continue;
			values2[index] = value2;
			keys2.delete(index);
		}
		if (keys2.size === current.keys.size) return;
		const value = Array.isArray(current.value) ? values2 : values2[0];
		if (keys2.size) restoring = {
			value,
			keys: keys2
		};
		else stopRestoring();
		filling = true;
		try {
			store.set({ value });
		} finally {
			filling = false;
		}
	}
	const values = () => memoFor(store.get().value).values;
	const keys = () => memoFor(store.get().value).keys;
	function isSelected(key, itemValue) {
		const equal = options().isItemEqualToValue;
		if (equal && itemValue !== void 0) return values().some((value) => equal(itemValue, value));
		return memoFor(store.get().value).set.has(key);
	}
	function labelOf(value) {
		const itemToLabel = options().itemToLabel;
		if (itemToLabel) return itemToLabel(value);
		const label = listbox.labelOf(toKey(value));
		if (label !== void 0) return label;
		return typeof value === "string" ? value : toKey(value);
	}
	function queueLabels() {
		if (labelsQueued) return;
		labelsQueued = true;
		queueMicrotask(() => {
			labelsQueued = false;
			store.set({ labels: listbox.labelsVersion() });
		});
	}
	const unlabeled = () => keys().filter((key) => listbox.labelOf(key) === void 0);
	return {
		values,
		keys,
		keysOf: (value) => memoFor(value).keys,
		isSelected,
		labelOf,
		labels() {
			const next = values().map(labelOf);
			if (next.length !== lastLabels.length || next.some((label, index) => label !== lastLabels[index])) lastLabels = next;
			return lastLabels;
		},
		queueLabels,
		learn(find) {
			if (options().itemToLabel) return false;
			const unmounted = new Set(keys().filter((key) => !listbox.element(key)));
			if (!unmounted.size) return false;
			const version = listbox.labelsVersion();
			for (const { value, label } of find(unmounted)) listbox.remember(toKey(value), label, value);
			const changed = listbox.labelsVersion() !== version;
			if (changed && learned) queueLabels();
			learned = true;
			return changed;
		},
		needsItems: (hasValueIcon) => unlabeled().length > 0 || hasValueIcon && keys().length > 0,
		toggled(key, itemValue) {
			if (!isSelected(key, itemValue)) return [...values(), itemValue];
			return values().filter((value) => toKey(value) !== key);
		},
		without: (key) => values().filter((value) => toKey(value) !== key),
		empty: () => store.get().multiple ? [] : null,
		restore(saved, write) {
			stopRestoring();
			let keys2 = [];
			try {
				const parsed = JSON.parse(saved);
				if (Array.isArray(parsed)) keys2 = parsed;
			} catch {}
			const { multiple } = store.get();
			if (!multiple) keys2 = keys2.slice(0, 1);
			const waiting = /* @__PURE__ */ new Map();
			const found = keys2.map((key, index) => {
				const value2 = listbox.valueOf(key);
				if (value2 === void 0) waiting.set(index, key);
				return value2 ?? key;
			});
			const value = multiple ? found : found[0] ?? null;
			if (!waiting.size) return write(value);
			const request = {
				value,
				keys: waiting
			};
			restoring = request;
			write(value);
			if (restoring !== request) return;
			const held = store.get().value;
			if (!sameValue(held, value)) return stopRestoring();
			restoring = {
				value: held,
				keys: waiting
			};
			stopWaiting = store.subscribe(fillArrived);
		},
		stopRestoring,
		isFilling: () => filling
	};
}
// node_modules/@ui-sdk/core/dist/foundation/lists/listbox-keys.js
var SELECT_ALL = "\0select-all";
var isSelectAll = (key) => key.startsWith(SELECT_ALL);
function optionId(id, key) {
	if (!key.startsWith("\0")) return `${id}-option-${idPart(key)}`;
	return `${id}-${key.slice(1).replace(/[^\w-]/g, "-")}`;
}
// node_modules/@ui-sdk/core/dist/foundation/lists/listbox-popup.js
function bindListContent(el, key, flags, internal, config) {
	const { aligned } = config;
	let active = true;
	afterBind(() => active && flags.set({ settled: true }));
	const unloading = internal.loadMore.bind(el);
	const unbind = internal.presentation.bind(el, {
		snapPoints: config.snapPoints,
		anchor: () => contentAnchor(el, internal.contentProps(key).anchor, () => aligned?.() || config.anchor()),
		position: () => {
			const props = internal.contentProps(key);
			const over = aligned?.() ? {
				...props,
				side: "bottom",
				align: "start",
				sideOffset: 0
			} : props;
			return placementOptions(over, { align: "start" }, internal.arrowElement());
		},
		rendered: (listener) => onProps(config.part, listener),
		initialFocus: internal.initialFocus
	});
	return () => {
		active = false;
		unloading();
		unbind();
		flags.set({ settled: false });
	};
}
// node_modules/@ui-sdk/core/dist/components/select/select-keyboard.js
var HOLD_MS = 200;
var DRAG_PX = 4;
function createSelectKeyboard({ store, listbox, selection, show, hide, choose, setValue, prepare, searchElement, popupKeyDown }) {
	let pressClick = false;
	function triggerTypeahead(event) {
		const state = store.get();
		if (state.multiple || state.readOnly || isDisabled(state)) return false;
		const found = listbox.search(event.key, selection.keys()[0] ?? null);
		if (!found) return event.key !== " ";
		const entry = listbox.find(found.key) ?? found;
		listbox.remember(entry.key, entry.label, entry.value);
		setValue(entry.value, {
			reason: "list-navigation",
			event
		});
		return true;
	}
	function onTriggerKeyDown(event, trigger) {
		const { open, virtualFocus, searchable, focusInList } = store.get();
		if (open) {
			if (virtualFocus && !searchable && !focusInList) onListKeyDown(event, trigger);
			return;
		}
		if (event.key === " " && listbox.typing()) {
			event.preventDefault();
			if (triggerTypeahead(event)) return;
		}
		const focus = initialHighlightFor(event.key);
		if (focus) {
			event.preventDefault();
			show({
				event,
				by: "keyboard",
				focus
			});
			return;
		}
		if (!(trigger?.tagName === "BUTTON") && (event.key === "Enter" || event.key === " ")) {
			event.preventDefault();
			show({
				event,
				by: "keyboard"
			});
			return;
		}
		if (isTypeaheadKey(event) && event.key !== " ") {
			prepare();
			if (triggerTypeahead(event)) event.preventDefault();
		}
	}
	function onContentKeyDown(event) {
		if (event.target === searchElement()) return onSearchKeyDown(event);
		onListKeyDown(event);
	}
	function onListKeyDown(event, trigger) {
		const { highlighted } = store.get();
		if (event.altKey && event.key === "ArrowDown") return;
		if (event.altKey && event.key === "ArrowUp") return chooseAndClose(event);
		const step = selectStep(event, { field: false });
		if (step !== void 0) return moveHighlight(event, step);
		switch (event.key) {
			case "Tab":
				if (trigger) return hide({
					reason: "focus-out",
					event,
					focus: false
				});
				return popupKeyDown(event);
			case "Escape": return popupKeyDown(event);
			case "Enter":
			case " ": return activate(event, highlighted);
		}
		if (isTypeaheadKey(event)) highlightTyped(event, highlighted);
	}
	function onSearchKeyDown(event) {
		if (isComposing(event)) return;
		const { highlighted } = store.get();
		if (event.altKey && event.key === "ArrowUp") return chooseAndClose(event);
		const step = selectStep(event, { field: true });
		if (step !== void 0) return moveHighlight(event, step);
		switch (event.key) {
			case "Tab":
			case "Escape": return popupKeyDown(event);
			case "Enter":
				event.preventDefault();
				if (highlighted === null) return;
				if (listbox.element(highlighted)?.matches("a[href]")) return listbox.element(highlighted)?.click();
				return choose(highlighted, event);
		}
	}
	function moveHighlight(event, step) {
		event.preventDefault();
		listbox.move(step, event);
	}
	function chooseAndClose(event) {
		const { highlighted, multiple } = store.get();
		event.preventDefault();
		if (highlighted !== null && !multiple) choose(highlighted, event);
		else hide({
			reason: "item-press",
			event
		});
	}
	function activate(event, highlighted) {
		if (event.key === " " && listbox.typing()) {
			if (highlightTyped(event, highlighted)) return;
			listbox.resetTyping();
		}
		event.preventDefault();
		if (highlighted === null) return;
		const el = listbox.element(highlighted);
		if (el?.matches("a[href]")) return el.click();
		choose(highlighted, event);
	}
	function highlightTyped(event, highlighted) {
		const found = listbox.search(event.key, highlighted);
		if (!found) return false;
		event.preventDefault();
		listbox.highlight(found.key, { event });
		return true;
	}
	function pointerPress(trigger, event) {
		pressClick = true;
		const opening = !store.get().open;
		if (opening) show({
			event,
			by: "pointer"
		});
		else hide({
			reason: "trigger-press",
			event
		});
		const start = {
			x: event.clientX,
			y: event.clientY
		};
		const off = on(window, "pointerup", (up) => {
			off();
			const target = up.composedPath()[0];
			if (!composedContains(trigger, target)) pressClick = false;
			if (!opening) return;
			const held = up.timeStamp - event.timeStamp >= HOLD_MS;
			const moved = Math.hypot(up.clientX - start.x, up.clientY - start.y) > DRAG_PX;
			if (!held && !moved || composedContains(trigger, target)) return;
			const option = composedClosest(target, "[role=\"option\"]");
			const entry = option && listbox.entries().find((entry2) => listbox.element(entry2.key) === option);
			if (entry) choose(entry.key, up);
		});
	}
	return {
		onTriggerKeyDown,
		onContentKeyDown,
		pointerPress,
		consumePressClick() {
			const pressed = pressClick;
			pressClick = false;
			return pressed;
		}
	};
}
function selectStep(event, { field }) {
	if (event.key === "PageUp" || !field && event.key === "Home") return "first";
	if (event.key === "PageDown" || !field && event.key === "End") return "last";
	return listStep(event, { apple: isApple() });
}
function initialHighlightFor(key) {
	if (key === "ArrowDown" || key === "ArrowUp") return "selected";
	if (key === "Home") return "first";
	if (key === "End") return "last";
}
// node_modules/@ui-sdk/core/dist/components/select/select-api.js
var virtual = (state) => (state.searchable || state.virtualFocus) && !state.focusInList;
function initialSelectState(options) {
	const empty = () => options.multiple ? [] : null;
	return {
		open: options.defaultOpen ?? false,
		mounted: options.open ?? options.defaultOpen ?? false,
		payload: void 0,
		titled: false,
		described: false,
		modal: false,
		value: options.value !== void 0 ? options.value : options.defaultValue ?? empty(),
		initial: options.defaultValue ?? empty(),
		highlighted: null,
		trigger: null,
		prepared: false,
		listed: false,
		labeled: null,
		multiple: !!options.multiple,
		disabled: !!options.disabled,
		readOnly: !!options.readOnly,
		required: !!options.required,
		name: options.name,
		form: options.form,
		autoComplete: options.autoComplete,
		formDisabled: false,
		placeholder: options.placeholder,
		items: options.items,
		labels: 0,
		icons: 0,
		pageLocale: null,
		query: options.query ?? options.defaultQuery ?? "",
		composingFrom: null,
		searchable: false,
		focusInList: false,
		virtualFocus: !!options.virtualFocus,
		status: options.status ?? "idle",
		mounts: 0,
		settled: false,
		presentation: "popover",
		groupLabels: [],
		listing: noListing
	};
}
function syncSelectState(options) {
	return {
		multiple: !!options.multiple,
		disabled: !!options.disabled,
		readOnly: !!options.readOnly,
		required: !!options.required,
		virtualFocus: !!options.virtualFocus,
		name: options.name,
		form: options.form,
		autoComplete: options.autoComplete,
		placeholder: options.placeholder,
		items: options.items,
		status: options.status ?? "idle",
		...options.defaultValue === void 0 ? {} : { initial: options.defaultValue },
		...options.open === void 0 ? {} : { open: options.open },
		...options.value === void 0 ? {} : { value: options.value },
		...options.query === void 0 ? {} : { query: options.query }
	};
}
function selectApiBody(context) {
	const { id, store, options, element } = context;
	deriveOpen(context, ["highlighted", "prepared"], (open) => open ? void 0 : {
		highlighted: null,
		prepared: true
	});
	const change = createChange(context);
	let pendingFocus = "selected";
	let alignOffset;
	let openedBy = "imperative";
	let mountsQueued = false;
	const toKey = (value) => itemKey(value, options().itemToValue);
	const triggerElement = () => element("trigger");
	const focusTrigger = (options2) => triggerElement()?.focus(options2);
	const contentElement = () => popup.element() ?? element("content");
	const searchElement = () => element("input");
	const searching = () => virtual(store.get());
	const filterQuery = () => {
		const { searchable, mounted, query, composingFrom } = store.get();
		return searchable && mounted ? composingFrom ?? query : "";
	};
	const loadMore = createLoadMore({
		count: () => listbox.count(),
		status: () => store.get().status,
		onLoadMore: () => options().onLoadMore
	});
	let pointerX = NaN;
	let pointerY = NaN;
	const listbox = createFilteredListbox({
		store,
		focus: () => searching() ? "virtual" : "real",
		items: () => store.get().items,
		emptyItems: () => options().emptyItems,
		showEmpty: () => store.get().searchable && store.get().mounted && !(store.get().composingFrom ?? store.get().query).trim(),
		toKey,
		filter: () => store.get().searchable ? options().filter ?? "contains" : void 0,
		rank: () => typeof options().filter === "function",
		query: filterQuery,
		loop: () => options().loop ?? true,
		skipDisabled: true,
		active: () => store.get().open,
		onHighlight: (key, index, event) => options().onHighlight?.(key === null || isSelectAll(key) ? null : listbox.valueOf(key) ?? null, {
			index,
			event
		}),
		onLastReached: loadMore.reached,
		container: () => element("list") ?? contentElement(),
		scrollRoot: contentElement,
		onRegister() {
			if (mountsQueued) return;
			mountsQueued = true;
			afterBind(() => {
				mountsQueued = false;
				store.set({ mounts: store.get().mounts + 1 });
			});
		}
	});
	const selection = createValueSelection({
		store,
		options,
		listbox,
		toKey,
		onDestroy: context.onDestroy
	});
	keepListing(store, listbox, {
		entry: (key, value) => selection.isSelected(key, value) ? "s" : "",
		selectedKeys: () => options().isItemEqualToValue ? void 0 : selection.keys(),
		inputs: () => [store.get().value]
	});
	const hooks = {};
	const kit = createPopup(context, {
		preset: selectPreset,
		rules: () => ({
			dismiss(reason, { event, focus }) {
				if (reason === "focus-out") {
					triggerElement()?.focus({ preventScroll: true });
					return hide({
						reason,
						event,
						focus: false
					});
				}
				hide({
					reason,
					event,
					focus
				});
			},
			onOpenChange(open) {
				if (open) return;
				alignOffset = void 0;
				listbox.resetTyping();
				store.set({ highlighted: null });
			},
			onOpenChangeComplete(open, closed) {
				if (!closed) return;
				store.set({ focusInList: false });
				if (store.get().query) setQuery("", closed.reason);
			},
			onShow() {
				if (store.get().presentation === "sheet") queueMicrotask(revealSelected);
				const el = element("content");
				if (el) return trackModality(el, modalityOf(openedBy), () => store.get().virtualFocus ? [triggerElement()] : []);
			},
			open(request, open) {
				const { event, by } = request;
				if (isDisabled(store.get())) return;
				pendingFocus = request.focus ?? "selected";
				const intoList = opensIntoList(event);
				store.set({ focusInList: intoList });
				openedBy = intoList ? "keyboard" : by ?? openerOf(event);
				open(openedBy);
			}
		})
	});
	const { control, popup } = kit.internal;
	const presentation = kit.internal.presentation;
	const { show, hide } = control;
	function revealSelected() {
		const selected = listbox.entries().find((entry) => selection.isSelected(entry.key, entry.value));
		const el = selected && listbox.element(selected.key);
		if (el) revealInList(el, contentElement());
	}
	function initialFocus() {
		const list = listbox.entries().filter((entry) => !entry.pinned && !listbox.disabled(entry));
		const selected = list.find((entry) => selection.isSelected(entry.key, entry.value));
		const target = pendingFocus === "last" ? list.at(-1) : pendingFocus === "first" ? list[0] : selected ?? list[0];
		pendingFocus = "selected";
		if (target) listbox.highlight(target.key, { focus: false });
		if (searching()) return searchElement() ?? (store.get().virtualFocus ? triggerElement() : void 0) ?? contentElement();
		if (!target) return contentElement();
		return listbox.element(target.key) ?? contentElement();
	}
	function setQuery(query, reason, event, composing = false) {
		if (!change("query", query, {
			reason,
			event,
			composing
		})) return false;
		highlightFirst(event);
		return true;
	}
	function highlightFirst(event) {
		if (!store.get().open) return;
		const first = listbox.firstEnabled() ?? null;
		settling = true;
		try {
			if (store.get().highlighted !== first) listbox.highlight(first, {
				focus: false,
				event
			});
		} finally {
			settling = false;
		}
		placed = first;
	}
	let placed;
	let settling = false;
	let highlighted = store.get().highlighted;
	let listed = {
		items: store.get().items,
		mounts: store.get().mounts
	};
	store.subscribe(() => {
		const state = store.get();
		if (!state.open || state.highlighted !== highlighted && state.highlighted && !settling) placed = void 0;
		highlighted = state.highlighted;
		if (state.items === listed.items && state.mounts === listed.mounts) return;
		listed = {
			items: state.items,
			mounts: state.mounts
		};
		queueMicrotask(() => {
			const { open, searchable, highlighted: highlighted2 } = store.get();
			if (!open || !searchable) return;
			const kept = highlighted2 !== null && listbox.entries().some((entry) => entry.key === highlighted2);
			if (highlighted2 === null ? placed !== void 0 : !kept || highlighted2 === placed) highlightFirst();
		});
	});
	const formElement = () => {
		const root = element("root");
		if (formInternals(root)) return root;
		return element("form-input");
	};
	function setValue(value, { reason = "imperative", event } = {}) {
		const state = store.get();
		if (reason !== "reset" && (isDisabled(state) || state.readOnly)) return false;
		selection.stopRestoring();
		const done = change("value", value, {
			reason,
			event
		});
		if (done && reason !== "reset" && reason !== "restore") dispatchChange(formElement());
		return done;
	}
	function choose(key, event) {
		const state = store.get();
		if (isSelectAll(key)) {
			if (!isDisabled(state) && !state.readOnly) hooks.choose?.(key, event);
			return;
		}
		const entry = listbox.find(key);
		if (!entry || listbox.disabled(entry) || isDisabled(state) || state.readOnly) return;
		listbox.remember(key, entry.label, entry.value);
		if (state.multiple) {
			setValue(selection.toggled(key, entry.value), {
				reason: "item-press",
				event
			});
			return;
		}
		setValue(entry.value, {
			reason: "item-press",
			event
		});
		hide({
			reason: "item-press",
			event
		});
	}
	function prepare() {
		if (!store.get().prepared) store.set({ prepared: true });
	}
	const keyboard = createSelectKeyboard({
		store,
		listbox,
		selection,
		show,
		hide,
		choose,
		setValue,
		prepare,
		searchElement,
		popupKeyDown: (event) => popup.keydown(event)
	});
	announceResults({
		store,
		query: filterQuery,
		count: () => listbox.count(),
		loading: () => store.get().status === "loading",
		shown: () => store.get().open && store.get().searchable,
		silent: () => elements(context, "status").length > 0,
		empty: () => elements(context, "empty").length > 0,
		announcement: () => options().announcement
	});
	function alignedAnchor(content) {
		const trigger = triggerElement();
		if (!trigger || popup.opener() === "touch") return null;
		const selected = listbox.entries().find((entry) => selection.isSelected(entry.key, entry.value));
		const item = selected && listbox.element(selected.key);
		if (!item) return null;
		const triggerRect = trigger.getBoundingClientRect();
		const contentRect = content.getBoundingClientRect();
		const itemRect = item.getBoundingClientRect();
		alignOffset ??= itemRect.top - contentRect.top + itemRect.height / 2;
		const top = triggerRect.top + triggerRect.height / 2 - alignOffset;
		const view = content.ownerDocument.documentElement;
		if (top < 8 || top + contentRect.height > view.clientHeight - 8) return null;
		return { getBoundingClientRect: () => ({
			x: triggerRect.x,
			y: top,
			width: triggerRect.width,
			height: 0
		}) };
	}
	const hasValueIcon = () => context.props("value-icon") !== void 0;
	const needsList = () => store.get().items || options().itemToLabel ? hasValueIcon() && selection.keys().length > 0 : selection.needsItems(hasValueIcon());
	let previousValue = store.get().value;
	store.subscribe(() => {
		const { value, prepared } = store.get();
		if (value === previousValue) return;
		previousValue = value;
		if (!prepared && needsList()) store.set({ prepared: true });
	});
	return {
		id,
		...kit,
		getValue: () => store.get().value,
		setValue: (value, { reason, event } = {}) => setValue(value, {
			reason,
			event
		}),
		clear: ({ reason, event } = {}) => setValue(selection.empty(), {
			reason,
			event
		}),
		getQuery: () => store.get().query,
		setQuery: (query, { reason = "imperative", event } = {}) => setQuery(query, reason, event),
		focus: () => focusTrigger(),
		internal: {
			focusTrigger,
			options,
			listbox,
			selection,
			hooks,
			store,
			get icons() {
				return hooks.icons;
			},
			changeValue: setValue,
			popup,
			presentation,
			show,
			hide,
			choose,
			hasValueIcon,
			needsList,
			prepare,
			initialFocus,
			loadMore,
			searchElement,
			filterQuery,
			matchQuery: filterQuery,
			matchMode: () => matchMode(options().filter ?? "contains"),
			typed: (event) => setQuery(event.target.value, "input-change", event, composingInput(store, event, filterQuery)),
			onCompositionEnd: (event) => {
				const text = event.target.value;
				if (text === store.get().query) {
					endComposition(context, store, "query", text, event);
					highlightFirst(event);
				} else setQuery(text, "input-change", event);
			},
			hover(key, event) {
				const { open, highlighted: highlighted2 } = store.get();
				if (event.pointerType === "touch") return;
				const moved = pointerX !== event.clientX || pointerY !== event.clientY;
				pointerX = event.clientX;
				pointerY = event.clientY;
				if (!open || listbox.isItemDisabled(key) || !moved && highlighted2 !== null) return;
				const el = listbox.element(key);
				const focused = searching() || el?.ownerDocument.activeElement === el;
				if (highlighted2 !== key || !focused) listbox.highlight(key, { event });
			},
			isEmpty: (state) => (!!state.items || state.settled) && listbox.count() === 0,
			itemCount: () => listbox.count(),
			activeDescendant(state) {
				const { highlighted: highlighted2 } = state;
				if (!state.open || state.focusInList || highlighted2 === null) return;
				if (!listbox.element(highlighted2)?.isConnected) return;
				return optionId(id, highlighted2);
			},
			alignedAnchor,
			triggerElement,
			controlElement: triggerElement,
			formElement,
			onContentKeyDown: keyboard.onContentKeyDown,
			onTriggerKeyDown: keyboard.onTriggerKeyDown,
			pointerPress: keyboard.pointerPress,
			consumePressClick: keyboard.consumePressClick,
			keyOf: toKey,
			isSelected: selection.isSelected,
			labels: selection.labels,
			queueLabels: selection.queueLabels,
			learnLabels: selection.learn,
			serialized: selection.keys,
			arrowElement: () => element("arrow"),
			scrollElement: () => element("list") ?? contentElement(),
			itemProps: (key) => context.props("item", key),
			contentProps: (key) => kit.internal.contentProps(key),
			adoptValue: (value) => store.set({ value }),
			reset() {
				if (keepsValueOnReset(options().value, options().defaultValue)) return;
				setValue(store.get().initial, { reason: "reset" });
			},
			setFormDisabled(formDisabled) {
				store.set({ formDisabled });
			},
			autofill(text) {
				const lower = text.toLowerCase();
				const entry = listbox.entries().find((entry2) => entry2.key.toLowerCase() === lower || entry2.label.toLowerCase() === lower);
				if (entry && !store.get().multiple) setValue(entry.value, { reason: "item-press" });
			},
			restore(saved) {
				selection.restore(saved, (value) => change("value", value, { reason: "restore" }));
			}
		}
	};
}
var selectApi = selectApiBody;
// node_modules/@ui-sdk/core/dist/components/select/select-scroll-arrow.js
var speed = .5;
function bindScrollArrow(el, by, scroller) {
	const win = el.ownerDocument.defaultView;
	let frame = 0;
	let last = 0;
	const stop = () => {
		win.cancelAnimationFrame(frame);
		frame = 0;
	};
	const update = () => {
		const hidden = (by < 0 ? scroller.scrollTop : scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop) < 1;
		if (el.hidden !== hidden) el.hidden = hidden;
		if (hidden) stop();
	};
	const step = (time) => {
		scroller.scrollTop += by * speed * (last ? time - last : 16);
		last = time;
		frame = win.requestAnimationFrame(step);
	};
	const start = (event) => {
		if (event.pointerType !== "touch" && !frame) {
			last = 0;
			frame = win.requestAnimationFrame(step);
		}
	};
	update();
	const resized = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(update);
	resized?.observe(scroller);
	const changed = new MutationObserver(update);
	changed.observe(scroller, {
		childList: true,
		subtree: true,
		attributeFilter: ["hidden"]
	});
	scroller.addEventListener("scroll", update, { passive: true });
	el.addEventListener("pointerenter", start);
	el.addEventListener("pointerleave", stop);
	return () => {
		stop();
		resized?.disconnect();
		changed.disconnect();
		scroller.removeEventListener("scroll", update);
		el.removeEventListener("pointerenter", start);
		el.removeEventListener("pointerleave", stop);
	};
}
function scrollArrowPart(by) {
	return {
		attrs: () => ({ "aria-hidden": "true" }),
		bind(el, { api }) {
			let stop;
			let bound = true;
			queueMicrotask(() => {
				const scroller = api.internal.scrollElement();
				if (bound && scroller) stop = bindScrollArrow(el, by, scroller);
			});
			return () => {
				bound = false;
				stop?.();
			};
		}
	};
}
// node_modules/@ui-sdk/core/dist/components/select/select-parts.js
var hasValue = (state) => listOf(state.value).length > 0;
function triggerState(state, props) {
	return {
		open: state.open,
		disabled: isDisabled(state) || !!props.disabled,
		readOnly: state.readOnly,
		required: state.required,
		placeholder: !hasValue(state)
	};
}
function itemState(state, key, props, api) {
	return {
		highlighted: state.highlighted === key,
		selected: api.internal.selection.isSelected(key, props.value),
		disabled: !!props.disabled
	};
}
function contentState(state, { api }) {
	return {
		open: state.open,
		presentation: state.presentation,
		multiple: state.multiple,
		items: api.internal.listbox.visibleData()?.list ?? noItems,
		status: state.status
	};
}
function listName(state, id, api) {
	if (state.labeled) return { "aria-labelledby": `${id}-label` };
	const trigger = state.open && state.labeled === false ? api.internal.triggerElement() : void 0;
	const name = trigger && accessibleName(trigger) || void 0;
	return {
		"aria-labelledby": name ? void 0 : `${id}-trigger`,
		"aria-label": name
	};
}
var unreadByItems = {
	open: [],
	mounted: [],
	value: [],
	initial: [],
	trigger: [],
	prepared: [],
	listed: [],
	labeled: [],
	multiple: [],
	disabled: [],
	readOnly: [],
	required: [],
	name: [],
	form: [],
	autoComplete: [],
	formDisabled: [],
	placeholder: [],
	items: [],
	labels: [],
	icons: [],
	pageLocale: [],
	query: [],
	composingFrom: [],
	searchable: [],
	focusInList: [],
	virtualFocus: [],
	status: [],
	mounts: [],
	settled: [],
	presentation: [],
	groupLabels: [],
	payload: [],
	titled: [],
	named: [],
	described: [],
	modal: []
};
var searching = (state) => state.searchable && !state.focusInList;
var selectSlots = (slot) => ({
	root: slot(rootPart({ focusOnSelfClick: true })),
	label: slot({
		attrs: (state, { id }) => ({
			id: `${id}-label`,
			...formAttrs(state)
		}),
		press: ({ api }) => api.focus(),
		bind: (el, { store }) => flagWhileBound(store, "labeled")
	}),
	trigger: slot({
		role: "combobox",
		focus: "native",
		keys: (state) => state.virtualFocus ? [
			...listStepKeys,
			"Home",
			"End",
			"Enter",
			" ",
			"Tab",
			"typeahead"
		] : [
			"ArrowDown",
			"ArrowUp",
			"Home",
			"End",
			"Enter",
			" ",
			"typeahead"
		],
		props: {
			disabled: "boolean",
			named: {
				kind: "boolean",
				from: "field"
			}
		},
		state: (state, { props }) => triggerState(state, props),
		attrs: (state, { id, props }) => {
			const { disabled, placeholder } = triggerState(state, props);
			return {
				id: `${id}-trigger`,
				type: "button",
				"aria-haspopup": "listbox",
				"aria-expanded": String(state.open),
				"aria-controls": state.mounted ? `${id}-${state.listed ? "list" : "content"}` : void 0,
				"aria-labelledby": state.labeled || state.labeled === null && !props.named ? `${id}-label` : void 0,
				"aria-readonly": state.readOnly ? "true" : void 0,
				"aria-required": state.required ? "true" : void 0,
				disabled: disabled ? "" : void 0,
				"data-placeholder": placeholder ? "" : void 0,
				...openAttrs(state.open),
				...formAttrs(state),
				"data-disabled": disabled ? "" : void 0
			};
		},
		direct: direct(["aria-labelledby"]),
		live: live((state, { api }) => ({ "aria-activedescendant": state.virtualFocus && !state.searchable ? api.internal.activeDescendant(state) : void 0 })),
		on: {
			keydown: (event, { api, el }) => api.internal.onTriggerKeyDown(event, el),
			pointerdown(event, { api, el, props, store }) {
				if (event.button !== 0 || event.pointerType === "touch" || props.disabled) return;
				if (isDisabled(store.get())) return;
				api.internal.pointerPress(el, event);
			},
			pointerenter: (event, { api }) => api.internal.prepare(),
			focusin: (event, { api }) => api.internal.prepare()
		},
		press({ api, props, store }, event) {
			if (props.disabled || api.internal.consumePressClick()) return;
			if (store.get().open) api.internal.hide({
				reason: "trigger-press",
				event
			});
			else api.internal.show({
				event,
				reason: "trigger-press"
			});
		},
		bind(el, { api, id, store }) {
			settleFlag(store, "labeled");
			bindPageLocale(el, (pageLocale) => store.set({ pageLocale }));
			queueMicrotask(() => api.internal.needsList() && api.internal.prepare());
			warnIfUnnamed(el, "The trigger has no accessible name. Add a SelectLabel, a Field label or an aria-label.", {
				component: "select",
				id
			}, () => !!store.get().labeled);
		}
	}),
	value: slot({
		props: {
			placeholder: "string",
			maxLabels: "number",
			getMoreLabel: "value",
			text: "boolean"
		},
		state: (state, { api, props }) => {
			const labels = api.internal.selection.labels();
			return {
				value: state.value,
				label: formatLabels(labels, props, localeOf(state)),
				labels,
				placeholder: labels.length === 0
			};
		},
		attrs: (state, { id }) => ({
			id: `${id}-value`,
			"data-placeholder": hasValue(state) ? void 0 : ""
		}),
		bind(el, { api, store, props }) {
			if (!props.text) return;
			const write = () => {
				const labels = api.internal.selection.labels();
				const text = labels.length ? formatLabels(labels, props, localeOf(store.get())) : props.placeholder ?? store.get().placeholder ?? "";
				if (el.textContent !== text) el.textContent = text;
			};
			write();
			return store.subscribe(write);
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
			alignItemWithTrigger: "boolean",
			keepMounted: "boolean"
		},
		connect: registerPopupElement,
		state: contentState,
		present: (state, { props }) => state.mounted || !!props.keepMounted || state.prepared,
		role: (state) => state.listed ? void 0 : "listbox",
		roles: ["listbox"],
		keys: (state) => searching(state) ? [
			...listStepKeys,
			"Enter",
			"Tab"
		] : [
			...listStepKeys,
			"Home",
			"End",
			"Enter",
			" ",
			"Tab",
			"typeahead"
		],
		attrs: (state, { id, api }) => ({
			...popupContentAttrs(state, id),
			"aria-multiselectable": !state.listed && state.multiple ? "true" : void 0,
			...state.listed ? void 0 : listName(state, id, api),
			"aria-busy": !state.listed && state.status === "loading" ? "true" : void 0,
			"data-presentation": state.presentation
		}),
		on: { keydown(event, { api, el }) {
			if (ownsEvent(el, event)) api.internal.onContentKeyDown(event);
		} },
		bind(el, part) {
			const { internal } = part.api;
			return bindListContent(el, part.key, part.store, internal, {
				part,
				anchor: internal.triggerElement,
				aligned: () => !!internal.contentProps(part.key).alignItemWithTrigger && internal.alignedAnchor(el)
			});
		}
	}),
	viewport: slot({ present: (state) => state.presentation === "sheet" }),
	list: slot({
		role: "listbox",
		keys: { none: "The content around it handles them." },
		state: contentState,
		attrs: (state, { id, api }) => ({
			id: `${id}-list`,
			"aria-multiselectable": state.multiple ? "true" : void 0,
			...listName(state, id, api),
			"aria-busy": state.status === "loading" ? "true" : void 0
		}),
		bind: (el, { store }) => flagWhileBound(store, "listed")
	}),
	input: slot({
		role: "combobox",
		focus: "native",
		keys: { none: "The content around it handles them as they bubble from the field." },
		state: (state) => ({
			open: state.open,
			disabled: isDisabled(state)
		}),
		attrs: (state, { id }) => ({
			id: `${id}-input`,
			type: "text",
			value: state.query,
			autocomplete: "off",
			autocapitalize: "none",
			spellcheck: "false",
			"aria-autocomplete": "list",
			"aria-expanded": String(state.open),
			"aria-controls": `${id}-list`,
			disabled: isDisabled(state) ? "" : void 0
		}),
		live: live((state, { api }) => ({ "aria-activedescendant": api.internal.activeDescendant(state) })),
		on: {
			input: (event, { api }) => api.internal.typed(event),
			compositionend: (event, { api }) => api.internal.onCompositionEnd(event)
		},
		bind(el, { api, id, store }) {
			store.set({ searchable: true });
			const input = el;
			let typing = false;
			const write = () => {
				if (!typing && input.value !== store.get().query) input.value = store.get().query;
			};
			const onInput = () => {
				typing = true;
				setTimeout(() => {
					typing = false;
				});
			};
			input.addEventListener("input", onInput, { capture: true });
			write();
			warnIfUnnamed(el, "The search field has no accessible name. Add an aria-label.", {
				component: "select",
				id
			});
			const unsubscribe = store.subscribe(write);
			return () => {
				unsubscribe();
				input.removeEventListener("input", onInput, { capture: true });
				queueMicrotask(() => !api.internal.searchElement() && store.set({ searchable: false }));
			};
		}
	}),
	item: slot({
		role: "option",
		focus: (state) => virtual(state) ? "active-descendant" : "roving",
		props: {
			label: "string",
			disabled: "boolean",
			index: "number",
			value: "key",
			group: {
				kind: "string",
				from: "group.id"
			}
		},
		selects: selects({
			highlighted: ({ key }) => [key],
			listing: ({ key }) => [key],
			...unreadByItems
		}),
		state: (state, { key, props, api }) => itemState(state, key, props, api),
		attrs: (state, { id, key, props, api }) => {
			const { selected, disabled } = itemState(state, key, props, api);
			return {
				id: `${id}-option-${idPart(key)}`,
				tabindex: "-1",
				"aria-selected": String(selected),
				"aria-disabled": disabled ? "true" : void 0,
				...positionAttrs(props.index, api.internal.listbox),
				hidden: api.internal.listbox.matches(key, props) ? void 0 : "",
				"data-selected": selected ? "" : void 0,
				"data-disabled": disabled ? "" : void 0
			};
		},
		direct: direct(["hidden"]),
		live: live((state, { key }) => ({ "data-highlighted": state.highlighted === key ? "" : void 0 })),
		on: {
			pointermove: (event, { api, key }) => api.internal.hover(key, event),
			pointerdown: (event, context) => virtual(context.store.get()) && holdFocus(event, context),
			mousedown: (event, context) => virtual(context.store.get()) && holdFocus(event, context)
		},
		press: ({ api, key }, event) => api.internal.choose(key, event),
		bind(el, context) {
			return bindItem(el, context);
		}
	}),
	"item-text": slot(itemTextPart()),
	"item-indicator": slot(itemIndicatorPart()),
	group: slot(optionGroupPart()),
	"group-label": slot(groupLabelPart()),
	separator: slot(optionSeparatorPart()),
	empty: slot(emptyPart()),
	status: slot(statusPart()),
	clear: slot({
		props: { keepMounted: "boolean" },
		present: (state, { props }) => !!props.keepMounted || hasValue(state) && !isLocked(state),
		state: (state) => ({ disabled: isLocked(state) }),
		attrs: (state) => ({
			type: "button",
			disabled: isDisabled(state) ? "" : void 0,
			"data-disabled": isLocked(state) ? "" : void 0
		}),
		press({ api }) {
			api.internal.focusTrigger({ preventScroll: true });
			api.clear({ reason: "clear-press" });
		}
	}),
	arrow: slot(arrowPart()),
	"scroll-up-arrow": slot(scrollArrowPart(-1)),
	"scroll-down-arrow": slot(scrollArrowPart(1)),
	"form-input": slot(hiddenInputPart("form-input")),
	"value-input": slot(valueInputPart())
});
// node_modules/@ui-sdk/core/dist/components/select/select.js
var select = /* @__PURE__ */ definePrimitive({
	name: "select",
	options: {
		container: "value",
		value: "string",
		defaultValue: "string",
		onValueChange: "callback",
		open: "boolean",
		defaultOpen: "boolean",
		onOpenChange: "callback",
		onOpenChangeComplete: "callback",
		multiple: "boolean",
		items: "value",
		emptyItems: "value",
		query: "string",
		defaultQuery: "string",
		onQueryChange: "callback",
		filter: filterAttribute(["contains", "startsWith"], "contains"),
		status: "string",
		onLoadMore: "callback",
		announcement: "value",
		placeholder: "string",
		itemToValue: "value",
		itemToLabel: "value",
		isItemEqualToValue: "value",
		onHighlight: "callback",
		loop: "boolean",
		virtualFocus: "boolean",
		modal: pointerModalAttribute,
		presentation: "string",
		disabled: "boolean",
		readOnly: "boolean",
		required: "boolean",
		name: "string",
		form: "string",
		autoComplete: "string",
		controller: "value",
		dismissible: "boolean",
		onDismissAttempt: "callback"
	},
	state: initialSelectState,
	live: ["highlighted", "labels"],
	controlled: [
		"open",
		"value",
		"query"
	],
	sync: syncSelectState,
	api: selectApi,
	slots: (slot) => selectSlots(slot),
	agent: {
		actions: [
			"setOpen",
			"setValue",
			"clear",
			"setQuery"
		],
		closed: true
	}
});
// node_modules/@ui-sdk/solid/dist/solid/form-inputs.jsx
var _tmpl$$2 = /* @__PURE__ */ template(`<textarea>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<input>`);
function formInputs(handle, props) {
	const input = handle.slot("form-input");
	if (untrack(() => isStatic(props, "multiple") && !props.multiple)) {
		var _el$ = getNextElement(_tmpl$$2);
		spread(_el$, input, false);
		runHydrationEvents();
		return _el$;
	}
	const serialized = createMemo(() => (input.value, handle.api.internal.serialized()));
	return [(() => {
		var _el$2 = getNextElement(_tmpl$$2);
		spread(_el$2, input, false);
		runHydrationEvents();
		return _el$2;
	})(), memo(() => {
		return memo(() => {
			return !!props.multiple;
		})() ? createComponent(For, {
			get each() {
				return serialized();
			},
			children: (key) => {
				const hidden = handle.slot("value-input", () => ({
					id: key,
					value: key
				}));
				var _el$3 = getNextElement(_tmpl$2$1);
				spread(_el$3, hidden, false);
				runHydrationEvents();
				return _el$3;
			}
		}) : void 0;
	})];
}
// node_modules/@ui-sdk/solid/dist/solid/list-items.jsx
function ListItems(props) {
	const { Item, Group, GroupLabel, Separator } = props.parts;
	return createComponent(For, {
		get each() {
			return props.items;
		},
		children: (entry) => {
			if (typeof entry === "string") return createComponent(Item, {
				value: entry,
				children: entry
			});
			const kind = untrack(() => "type" in entry ? entry.type : void 0);
			if (kind === "separator") return createComponent(Separator, {});
			if (kind === "group") {
				const group = entry;
				return createComponent(Group, { get children() {
					return [memo(() => {
						return memo(() => {
							return !!group.label;
						})() ? createComponent(GroupLabel, { get children() {
							return group.label;
						} }) : group.label;
					}), createComponent(ListItems, {
						get items() {
							return group.items;
						},
						get parts() {
							return props.parts;
						}
					})];
				} });
			}
			const item = entry;
			return createComponent(Item, {
				get value() {
					return item.value;
				},
				get label() {
					return item.label;
				},
				get disabled() {
					return item.disabled;
				},
				get keywords() {
					return item.keywords;
				},
				get children() {
					return item.label;
				}
			});
		}
	});
}
// node_modules/@ui-sdk/solid/dist/solid/list-text.jsx
var _tmpl$$1 = /* @__PURE__ */ template(`<mark>`);
function markSegments(segments) {
	return createComponent(For, {
		each: segments,
		children: (segment) => segment.match ? (() => {
			var _el$ = getNextElement(_tmpl$$1);
			insert(_el$, scope(() => {
				return segment.text;
			}));
			return _el$;
		})() : segment.text
	});
}
function textToMark(children, label) {
	return typeof children === "string" ? children : label ?? "";
}
// node_modules/@ui-sdk/solid/dist/solid/select.jsx
var parts = createParts(select, {
	label: "div",
	list: "div",
	input: "input",
	item: "div",
	"item-indicator": "span",
	group: "div",
	"group-label": "div",
	separator: "div",
	empty: "div",
	status: "div",
	clear: "button",
	arrow: "div",
	"scroll-up-arrow": "div",
	"scroll-down-arrow": "div"
});
var SelectContext = createContext(null);
var ContainerContext = createContext(noContainer);
var OwnContentContext = createContext(null);
var placeholders = /* @__PURE__ */ new WeakMap();
function useSelect() {
	const context = useContext(SelectContext);
	if (!context) throw new Error("Select parts must be used inside <Select>.");
	return context;
}
var Select$1 = /* @__PURE__ */ rootScope(function Select2(props) {
	const field = useFieldControl();
	const options = omit(props, "children", "container");
	const select$1 = usePrimitive(select, field ? () => ({
		...options,
		name: props.name ?? field.name(),
		disabled: props.disabled || field.disabled()
	}) : () => options);
	if (mayHaveProp(props, "controller")) useControllerEntry(() => props.controller, select$1);
	placeholders.set(select$1, () => props.placeholder);
	if (untrack(() => !isStatic(props, "itemToLabel") || props.itemToLabel == null)) createEffect(() => !props.itemToLabel, (prepare) => {
		const { internal } = select$1.api;
		if (prepare && internal.selection.needsItems(internal.hasValueIcon())) internal.prepare();
	});
	const hasData = mayHaveProp(props, "items");
	const hasContainer = providesContainer(props, ContainerContext);
	const outerContent = useContext(OwnContentContext);
	const body = () => providePrimitive(select$1, () => {
		if (!hasData) return [memo(() => {
			return outerContent ? createComponent(OwnContentContext, {
				value: null,
				get children() {
					return props.children;
				}
			}) : props.children;
		}), memo(() => {
			return formInputs(select$1, props);
		})];
		const [own, hasContent] = ownChildren((register) => createComponent(OwnContentContext, {
			value: register,
			get children() {
				return props.children;
			}
		}));
		return [
			memo(own),
			memo(() => {
				return memo(() => {
					return !!(props.items && !hasContent());
				})() ? createComponent(SelectContent$1, {}) : void 0;
			}),
			memo(() => {
				return formInputs(select$1, props);
			})
		];
	});
	return createComponent(SelectContext, {
		value: select$1,
		get children() {
			return hasContainer ? createComponent(ContainerContext, {
				value: () => props.container,
				get children() {
					return body();
				}
			}) : body();
		}
	});
});
parts.Label;
function SelectTrigger$1(props) {
	const nearest = useContext(SelectContext);
	const rest = omit(props, "disabled", "controller");
	const field = useFieldControl(rest);
	const part = (select) => triggerPart(select, () => ({ disabled: props.disabled }), rest, field);
	if (nearest && !mayHaveProp(props, "controller")) return part(nearest);
	return withTarget(useControllerTarget(() => props.controller, nearest), (select) => select === nearest ? part(select) : createComponent(SelectContext, {
		value: select,
		get children() {
			return part(select);
		}
	}), () => renderStatic("button", () => ({
		attrs: {
			type: "button",
			disabled: props.disabled ? "" : void 0
		},
		state: {
			open: false,
			disabled: !!props.disabled,
			readOnly: false,
			required: false,
			placeholder: true
		}
	}), joinField(field, rest, "button")));
}
function triggerPart(select, trigger, props, field) {
	const user = merge(props, { get children() {
		return props.children ?? createComponent(SelectValue$1, {});
	} });
	const own = () => ({
		...trigger(),
		named: !!field || props["aria-labelledby"] != null
	});
	return usePart(select, "trigger", own, joinField(field, user, "button"), "button");
}
var unselected = {
	value: null,
	label: "",
	labels: [],
	placeholder: true
};
function SelectValue$1(props) {
	const context = useContext(SelectContext);
	const rest = omit(props, "placeholder", "maxLabels", "getMoreLabel");
	if (!context) return renderStatic("span", () => ({
		attrs: {},
		state: unselected
	}), merge(rest, { get children() {
		return props.children ?? props.placeholder ?? null;
	} }));
	const placeholder = () => placeholders.get(context)?.() ?? context.state.placeholder;
	const part = () => ({
		placeholder: props.placeholder,
		maxLabels: props.maxLabels,
		getMoreLabel: props.getMoreLabel
	});
	const user = merge(rest, { get children() {
		return props.children ?? ((state) => state.placeholder ? props.placeholder ?? placeholder() ?? null : state.label);
	} });
	return usePart(context, "value", part, user, "span");
}
function SelectContent$1(props) {
	const select = useSelect();
	const target = resolvePopupContainer(props, useContext(ContainerContext));
	const register = useContext(OwnContentContext);
	if (register) {
		register(true);
		onCleanup(() => register(false));
	}
	const content = () => ({
		side: props.side,
		align: props.align,
		sideOffset: props.sideOffset,
		alignOffset: props.alignOffset,
		collisionPadding: props.collisionPadding,
		arrowPadding: props.arrowPadding,
		anchor: props.anchor,
		alignItemWithTrigger: props.alignItemWithTrigger,
		keepMounted: props.keepMounted
	});
	const rest = merge(omit(props, "side", "align", "sideOffset", "alignOffset", "collisionPadding", "arrowPadding", "anchor", "alignItemWithTrigger", "keepMounted", "container"), { get children() {
		return props.children ?? ((state) => memo(() => {
			return memo(() => {
				return !!state.items;
			})() ? createComponent(SelectItems, { get items() {
				return state.items;
			} }) : void 0;
		}));
	} });
	return createComponent(Show, {
		get when() {
			return select.present("content", content);
		},
		get children() {
			return renderPopup(() => sheetViewport(select, () => usePart(select, "content", content, rest, "div")), target);
		}
	});
}
function SelectList(props) {
	return createComponent(parts.List, merge(props, { get children() {
		return props.children ?? ((state) => createComponent(SelectItems, { get items() {
			return state.items;
		} }));
	} }));
}
parts.Input;
parts.Status;
var SelectItem$1 = parts.Item;
function SelectItemText(props) {
	const item = useAround(select, "item");
	if (!item) throw new Error("<SelectItemText> must be used inside <SelectItem>.");
	const key = () => item().value;
	const part = () => ({
		id: key(),
		text: textToMark(props.children, item().label ?? key())
	});
	const rest = merge(props, { get children() {
		const children = props.children;
		return typeof children === "function" ? children : (state) => markSegments(state.segments);
	} });
	return usePart(useSelect(), "item-text", part, rest, "span");
}
var SelectItemIndicator = parts.ItemIndicator;
var SelectGroup = parts.Group;
var SelectGroupLabel = parts.GroupLabel;
var SelectSeparator = parts.Separator;
parts.Clear;
parts.Arrow;
parts.ScrollUpArrow;
parts.ScrollDownArrow;
function SelectItems(props) {
	return createComponent(ListItems, {
		get items() {
			return props.items;
		},
		parts: listParts
	});
}
var listParts = {
	Item: SelectItem$1,
	Group: SelectGroup,
	GroupLabel: SelectGroupLabel,
	Separator: SelectSeparator
};
// src/app/kit/select.tsx
var _tmpl$ = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true class="size-4 text-muted-foreground pointer-events-none"><path d="m6 9 6 6 6-6">`);
var _tmpl$2 = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true class=pointer-events-none><path d="M20 6 9 17l-5-5">`);
var Select = Select$1;
var SelectValue = (props) => createComponent(SelectValue$1, merge(props, { get "class"() {
	return cn("flex flex-1 text-left", props.class);
} }));
var SelectTrigger = (props) => {
	const rest = omit(props, "class", "size", "children");
	return createComponent(SelectTrigger$1, merge(rest, {
		get "data-size"() {
			return props.size ?? "default";
		},
		get "class"() {
			return cn("gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm transition-colors select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:flex *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg:not([class*='size-'])]:size-4 flex w-fit items-center justify-between whitespace-nowrap outline-none disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center [&_svg]:pointer-events-none [&_svg]:shrink-0", props.class);
		},
		get children() {
			return [memo(() => {
				return props.children;
			}), getNextElement(_tmpl$)];
		}
	}));
};
var SelectContent = (props) => {
	const rest = omit(props, "class", "children");
	return createComponent(SelectContent$1, merge({
		sideOffset: 4,
		align: "center"
	}, rest, {
		get "class"() {
			return cn("min-w-36 rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-ending-style:animate-out data-ending-style:fade-out-0 data-ending-style:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 relative z-50 max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto", props.class);
		},
		get children() {
			return createComponent(SelectList, {
				class: "has-[>[data-slot=select-item]]:p-1",
				get children() {
					return props.children;
				}
			});
		}
	}));
};
var SelectItem = (props) => {
	const rest = omit(props, "class", "children");
	return createComponent(SelectItem$1, merge(rest, {
		get "class"() {
			return cn("gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2 relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", props.class);
		},
		get children() {
			return [createComponent(SelectItemText, {
				class: "flex flex-1 gap-2 shrink-0 whitespace-nowrap",
				get children() {
					return props.children;
				}
			}), createComponent(SelectItemIndicator, {
				class: "pointer-events-none absolute right-2 flex size-4 items-center justify-center",
				get children() {
					return getNextElement(_tmpl$2);
				}
			})];
		}
	}));
};
export { SelectValue as a, SelectTrigger as i, SelectContent as n, SelectItem as r, Select as t };
