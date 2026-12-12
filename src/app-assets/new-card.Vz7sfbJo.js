import { C as setStyleProperty, E as template, _ as ref, a as applyRef, b as scope, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, m as insert, s as className, u as effect, w as spread, x as setAttribute, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { A as onCleanup, D as isStatic, J as untrack, O as merge, S as useContext, V as flush, a as Show, c as createComponent, d as createMemo, k as omit, l as createContext, n as For, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { i as daemonFetch, l as uploadFile, n as api, t as ApiError } from "./client.Bp2RwSXm.js";
import { A as mayHaveProp, B as createChange, E as cn, F as useAround, J as trackModality, L as usePart, M as providePrimitive, N as renderStatic, P as rootScope, R as usePrimitive, Rt as dispatchChange, U as modalityOf, Vt as isDisabled, X as definePrimitive, Zt as keepsValueOnReset, a as hugeicons, dt as selects, ft as sameValue, i as buildSvg, j as ownChildren, k as createParts, mt as deriveFromOptions, n as icons, ot as onProps, pt as afterBind, r as providerIcon, t as glyph, vt as itemKey, w as Button, zt as formInternals } from "./icons.DGhlbJwI.js";
import { n as DialogContent, r as DialogTitle, t as Dialog } from "./dialog.DLcBzGwk.js";
import { a as DropdownMenuRadioItem, i as DropdownMenuRadioGroup, n as DropdownMenuContent, o as DropdownMenuSeparator, s as DropdownMenuTrigger, t as DropdownMenu } from "./dropdown-menu.CNGLeSOE.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { F as recentFolders, J as STATUS_NAMES, K as worktreeBody, L as shortPath, M as projectInitials, O as folderName, V as withImages, a as Popover, c as PopoverTrigger, d as useFieldControl, o as PopoverContent, q as worktreeToggle, u as joinField } from "./mic-button.0GaYyVXs.js";
import { At as isApple, Dt as composedContains, Et as composedClosest, F as selectPreset, H as placementOptions, J as elements, K as createPopup, R as contentAnchor, S as pointerModalAttribute, Y as accessibleName, Z as flagWhileBound, _t as idPart, a as renderPopup, at as openerOf, d as withTarget, et as settleFlag, i as providesContainer, l as useControllerEntry, mt as registerPopupElement, n as noContainer, nt as deriveOpen, o as resolvePopupContainer, ot as popupContentAttrs, pt as ownsEvent, s as sheetViewport, u as useControllerTarget, vt as openAttrs } from "./links.C0TOdko_.js";
import { A as noItems, B as listStep, C as emptyPart, D as isLocked, E as hiddenInputPart, F as statusPart, H as filterAttribute, I as valueInputPart, L as warnIfUnnamed, M as optionSeparatorPart, N as positionAttrs, O as itemIndicatorPart, P as rootPart, R as keepListing, S as bindItem, T as groupLabelPart, U as revealInList, V as createFilteredListbox, _ as createLoadMore, a as CommandInput, b as opensIntoList, c as CommandSeparator, g as announceResults, h as endComposition, i as CommandGroupLabel, j as optionGroupPart, k as listStepKeys, m as composingInput, n as CommandEmpty, o as CommandItem, p as holdFocus, r as CommandGroup, s as CommandList, t as Command, v as itemTextPart, w as formAttrs, x as arrowPart, y as matchMode, z as noListing } from "./command.Di1Yk-ni.js";
import { d as bindPageLocale, f as localeOf, n as isTypeaheadKey } from "./typeahead.Bl39W1wq.js";
import { r as on, t as isComposing } from "./events.Dp1GUFqR.js";
import { f as direct, p as live } from "./item.xxp92fTv.js";
import { t as Switch } from "./switch.vNB9bq3f.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { Ct as saveSetting, H as store, Ht as cardOf, Vt as applyCard, dt as setTags, en as tagColor, ft as tagBadge, k as openTab, l as setEditCard, nt as newTabGroup, ot as setName, vt as current, wt as saveSettings } from "./card-menu.hl3w_kRp.js";
import { d as isMac } from "./api.BppvIBa4.js";
import { t as TagsPanel } from "./tags-submenu.BMQX6IIC.js";
import { l as moveToTop, p as setNewCard } from "./view.CneLj6oI.js";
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
var _tmpl$$3 = /* @__PURE__ */ template(`<textarea>`);
var _tmpl$2$2 = /* @__PURE__ */ template(`<input>`);
function formInputs(handle, props) {
	const input = handle.slot("form-input");
	if (untrack(() => isStatic(props, "multiple") && !props.multiple)) {
		var _el$ = getNextElement(_tmpl$$3);
		spread(_el$, input, false);
		runHydrationEvents();
		return _el$;
	}
	const serialized = createMemo(() => (input.value, handle.api.internal.serialized()));
	return [(() => {
		var _el$2 = getNextElement(_tmpl$$3);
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
				var _el$3 = getNextElement(_tmpl$2$2);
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
var _tmpl$$2 = /* @__PURE__ */ template(`<mark>`);
function markSegments(segments) {
	return createComponent(For, {
		each: segments,
		children: (segment) => segment.match ? (() => {
			var _el$ = getNextElement(_tmpl$$2);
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
		return props.children ?? createComponent(SelectValue, {});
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
function SelectValue(props) {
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
var Select = Select$1;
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
			}), memo(() => {
				return buildSvg(hugeicons.chevronDown, {
					hidden: true,
					class: "size-4 text-muted-foreground pointer-events-none"
				});
			})];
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
	const rest = omit(props, "class", "children", "icon");
	return createComponent(SelectItem$1, merge(rest, {
		get "class"() {
			return cn("gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2 relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", props.class);
		},
		get children() {
			return [
				memo(() => {
					return props.icon;
				}),
				createComponent(SelectItemText, {
					class: "flex flex-1 gap-2 shrink-0 whitespace-nowrap",
					get children() {
						return props.children;
					}
				}),
				createComponent(SelectItemIndicator, {
					class: "pointer-events-none absolute right-2 flex size-4 items-center justify-center",
					get children() {
						return buildSvg(hugeicons.check, {
							hidden: true,
							class: "pointer-events-none"
						});
					}
				})
			];
		}
	}));
};
// src/app/board/folders.ts
function tildify(path, home) {
	if (!home) return path;
	if (path === home) return "~";
	return path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path;
}
function expandHome(input, home) {
	if (!home || !(input === "~" || input.startsWith("~/"))) return input;
	return home + input.slice(1);
}
function moveActive(active, delta, count) {
	if (count === 0) return -1;
	if (active < 0) return delta === 1 ? 0 : count - 1;
	return (active + delta + count) % count;
}
function foldersUrl(input) {
	return `/api/files/folders?path=${encodeURIComponent(input)}`;
}
// src/app/board/folder-picker.ts
var SEARCH_DELAY_MS = 120;
function initFolderPicker(input, list, onPick = () => {}) {
	let home = null;
	let recent = [];
	let edited = false;
	let options = [];
	let active = -1;
	let stale = false;
	let timer;
	let latest = 0;
	const close = () => {
		clearTimeout(timer);
		latest++;
		options = [];
		active = -1;
		list.hidden = true;
		list.replaceChildren();
		input.setAttribute("aria-expanded", "false");
		input.removeAttribute("aria-activedescendant");
	};
	const highlight = (i) => {
		active = i;
		list.querySelectorAll("[role=\"option\"]").forEach((li, n) => {
			li.setAttribute("aria-selected", String(n === i));
			if (n === i) li.scrollIntoView({ block: "nearest" });
		});
		if (i >= 0) input.setAttribute("aria-activedescendant", `${list.id}-${i}`);
		else input.removeAttribute("aria-activedescendant");
	};
	const show = (folders) => {
		if (!folders.length) return close();
		options = folders;
		stale = false;
		list.replaceChildren(...folders.map((f, i) => {
			const row = document.createElement("li");
			row.id = `${list.id}-${i}`;
			row.title = f;
			row.setAttribute("role", "option");
			row.onmousedown = (e) => e.preventDefault();
			row.onclick = () => pick(i, false);
			row.textContent = tildify(f, home);
			return row;
		}));
		list.hidden = false;
		input.setAttribute("aria-expanded", "true");
		highlight(0);
	};
	const search = async () => {
		clearTimeout(timer);
		const typed = input.value.trim();
		if (!edited || !typed) return show(recent);
		const mine = ++latest;
		try {
			const res = await daemonFetch(foldersUrl(typed));
			if (!res.ok) return;
			const body = await res.json();
			home = body.home;
			if (mine === latest && document.activeElement === input) show(body.folders);
		} catch {}
	};
	function pick(i, descend) {
		const path = tildify(options[i], home);
		input.value = descend ? `${path}/` : path;
		edited = true;
		if (descend) search();
		else {
			close();
			onPick();
		}
	}
	input.setAttribute("role", "combobox");
	input.setAttribute("aria-autocomplete", "list");
	input.setAttribute("aria-controls", list.id);
	input.setAttribute("aria-expanded", "false");
	input.addEventListener("input", () => {
		edited = true;
		stale = true;
		clearTimeout(timer);
		timer = setTimeout(search, SEARCH_DELAY_MS);
	});
	input.addEventListener("blur", close);
	input.addEventListener("keydown", (e) => {
		const open = !list.hidden;
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			if (!open) return void search();
			highlight(moveActive(active, e.key === "ArrowDown" ? 1 : -1, options.length));
		} else if (open && stale && e.key === "Enter") {
			e.preventDefault();
			close();
			onPick();
		} else if (open && stale && e.key === "Tab" && !e.shiftKey) {
			e.preventDefault();
			search();
		} else if (open && active >= 0 && (e.key === "Enter" || e.key === "Tab" && !e.shiftKey)) {
			e.preventDefault();
			pick(active, e.key === "Tab");
		} else if (open && e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			close();
		}
	});
	return {
		reset(folders, guess) {
			recent = folders;
			home ??= guess;
			edited = false;
			close();
		},
		value: () => expandHome(input.value.trim(), home),
		open: () => void search()
	};
}
// src/app/board/new-card-mode.ts
function canUseUi(provider) {
	return !!provider?.acp?.trim();
}
function openTabCreateBody(base, provider, mode) {
	const body = {
		...base,
		mode
	};
	if (mode === "ui") {
		const acp = provider?.acp?.trim();
		if (acp) return {
			...body,
			acp_command: acp
		};
	}
	return body;
}
// src/app/board/projects.ts
function filterProjects(list, query) {
	const q = query.trim().toLowerCase();
	if (!q) return list;
	return list.filter((p) => p.name.toLowerCase().includes(q) || p.path.toLowerCase().includes(q));
}
function seedProjects(cards, limit = 8) {
	const sorted = [...cards].sort((a, b) => b.card.statusAt - a.card.statusAt);
	const out = [];
	const seen = /* @__PURE__ */ new Set();
	for (const { card } of sorted) {
		if (card.repo || !card.cwd || seen.has(card.cwd)) continue;
		seen.add(card.cwd);
		out.push({
			name: folderName(card.cwd) || card.cwd,
			path: card.cwd
		});
		if (out.length >= limit) break;
	}
	return out;
}
function initialProject(list, lastPath) {
	if (!list.length) return void 0;
	return list.find((p) => p.path === lastPath) ?? list[0];
}
function nextLastProject(current, chosenPath, oneOff) {
	return oneOff ? current : chosenPath;
}
function addProject(list, path) {
	const existing = list.find((p) => p.path === path);
	if (existing) return {
		list,
		chosen: existing
	};
	const chosen = {
		name: folderName(path) || path,
		path
	};
	return {
		list: [...list, chosen],
		chosen
	};
}
function removeProject(list, path) {
	return list.filter((p) => p.path !== path);
}
// src/app/board/project-picker.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<span class="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm px-0.5 font-semibold text-[.625rem] leading-none tracking-wide"aria-hidden=true>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<span>Use a folder…`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<span>Add project…`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<div class="flex min-h-0 min-w-0 flex-col gap-1 overflow-hidden"><!$><!/><p class="m-0 px-0.5 text-[.75rem] text-muted-foreground">↑↓ Navigate · Enter Select · Esc Close`);
var _tmpl$5$1 = /* @__PURE__ */ template(`<span class="min-w-0 flex-1 truncate">`);
var _tmpl$6$1 = /* @__PURE__ */ template(`<span class="min-w-0 max-w-[40%] shrink truncate text-xs text-muted-foreground">`);
function ProjectBadge(props) {
	const color = () => tagColor(props.name);
	var _el$ = getNextElement(_tmpl$$1);
	insert(_el$, scope(() => {
		return projectInitials(props.name);
	}));
	effect(() => {
		return {
			e: color(),
			t: `color-mix(in srgb, ${color()} 15%, transparent)`
		};
	}, ({ e, t }, _p$) => {
		e !== _p$?.e && setStyleProperty(_el$, "color", e);
		t !== _p$?.t && setStyleProperty(_el$, "background-color", t);
	});
	return _el$;
}
function ProjectPicker(props) {
	const filtered = () => filterProjects(props.projects, props.query);
	const run = (value) => {
		if (value === "action:use") return props.onUseFolder();
		if (value === "action:add") return props.onAddProject();
		if (value.startsWith("project:")) {
			const path = value.slice(8);
			const project = props.projects.find((p) => p.path === path);
			if (project) props.onPickProject(project);
		}
	};
	var _el$2 = getNextElement(_tmpl$4$1);
	var _el$5 = _el$2.firstChild;
	var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
	insert(_el$2, createComponent(Command, {
		class: "min-h-0 min-w-0 flex-1 overflow-hidden bg-transparent p-0",
		filter: false,
		get query() {
			return props.query;
		},
		get onQueryChange() {
			return props.onQueryChange;
		},
		get value() {
			return props.highlight;
		},
		onValueChange: (value) => {
			if (value != null) props.onHighlightChange(value);
		},
		onAction: run,
		get children() {
			return [
				createComponent(CommandInput, {
					"aria-label": "Search projects",
					placeholder: "Search projects…",
					autocomplete: "off",
					spellcheck: "false",
					ref: (el) => props.searchRef?.(el)
				}),
				createComponent(CommandEmpty, {
					class: "py-2.5 text-sm text-muted-foreground",
					children: "No matching projects"
				}),
				createComponent(CommandList, {
					class: "max-h-[min(20rem,50vh)]",
					get children() {
						return [createComponent(Show, {
							get when() {
								return filtered().length;
							},
							get children() {
								return [createComponent(CommandGroup, {
									class: "p-0.5 **:data-[slot=command-group-label]:px-1.5 **:data-[slot=command-group-label]:py-1",
									get children() {
										return [createComponent(CommandGroupLabel, { children: "Projects" }), createComponent(For, {
											get each() {
												return filtered();
											},
											children: (project) => createComponent(CommandItem, {
												get value() {
													return `project:${project.path}`;
												},
												get label() {
													return project.name;
												},
												class: "group min-w-0 gap-2 overflow-hidden py-1",
												get children() {
													return [
														createComponent(ProjectBadge, { get name() {
															return project.name;
														} }),
														(() => {
															var _el$9 = getNextElement(_tmpl$5$1);
															insert(_el$9, scope(() => {
																return project.name;
															}));
															return _el$9;
														})(),
														(() => {
															var _el$10 = getNextElement(_tmpl$6$1);
															insert(_el$10, scope(() => {
																return shortPath(project.path);
															}));
															effect(() => project.path, (_v$) => {
																setAttribute(_el$10, "title", _v$);
															});
															return _el$10;
														})(),
														(() => {
															var _ref$ = listen("click", (e) => {
																e.preventDefault();
																e.stopPropagation();
																props.onRemove(project.path);
															});
															return createComponent(Button, {
																variant: "ghost",
																size: "icon-xs",
																class: "shrink-0 opacity-0 group-hover:opacity-100 group-data-highlighted/command-item:opacity-100",
																get "aria-label"() {
																	return `Remove ${project.name}`;
																},
																ref(r$) {
																	(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
																},
																get children() {
																	return icons.trash();
																}
															});
														})()
													];
												}
											})
										})];
									}
								}), createComponent(CommandSeparator, { class: "my-0.5" })];
							}
						}), createComponent(CommandGroup, {
							class: "p-0.5",
							get children() {
								return [createComponent(CommandItem, {
									value: "action:use",
									label: "Use a folder…",
									class: "gap-2 py-1",
									get children() {
										return [memo(() => {
											return icons.folder();
										}), getNextElement(_tmpl$2$1)];
									}
								}), createComponent(CommandItem, {
									value: "action:add",
									label: "Add project…",
									class: "gap-2 py-1",
									get children() {
										return [memo(() => {
											return icons.plus();
										}), getNextElement(_tmpl$3$1)];
									}
								})];
							}
						})];
					}
				})
			];
		}
	}), _el$6, _el$7);
	return _el$2;
}
// src/app/board/new-card.tsx
var _tmpl$ = /* @__PURE__ */ template(`<span class=truncate>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span class="group relative size-18 overflow-hidden rounded-lg border border-border bg-muted"><img class="block size-full object-cover"><!$><!/>`);
var _tmpl$3 = /* @__PURE__ */ template(`<span class=truncate>Tags`);
var _tmpl$4 = /* @__PURE__ */ template(`<span class="ml-0.5 shrink-0 rounded bg-foreground/8 px-1.5 text-[.6875rem] font-medium text-muted-foreground">`);
var _tmpl$5 = /* @__PURE__ */ template(`<label class="flex cursor-default items-center justify-between gap-3 px-1.5 py-1 text-[.8125rem] has-disabled:opacity-55"><span>Mode</span><span class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span>TUI</span><!$><!/><span>UI`);
var _tmpl$6 = /* @__PURE__ */ template(`<input class="w-full border-0 border-b border-border bg-transparent px-2 py-1.5 text-[.8125rem] text-inherit outline-none"name=cwd placeholder="Search folders or type a path…"aria-label=Folder autocomplete=off spellcheck=false>`);
var _tmpl$7 = /* @__PURE__ */ template(`<ul id=new-card-folders class="m-0 max-h-64 list-none overflow-y-auto p-0 text-[.8125rem] [&amp;>[role=option]]:cursor-default [&amp;>[role=option]]:truncate [&amp;>[role=option]]:rounded-md [&amp;>[role=option]]:px-2 [&amp;>[role=option]]:py-1.5 [&amp;>[role=option]]:hover:bg-accent [&amp;>[role=option][aria-selected=true]]:bg-accent [&amp;>[role=option][aria-selected=true]]:text-accent-foreground"role=listbox aria-label=Folders hidden>`);
var _tmpl$8 = /* @__PURE__ */ template(`<span class=sr-only data-testid=new-card-step>`);
var _tmpl$9 = /* @__PURE__ */ template(`<div><header class="flex items-center justify-end"></header><!$><!/>`);
var _tmpl$10 = /* @__PURE__ */ template(`<div><header class="flex items-center gap-1"><!$><!/><h2 class="m-0 flex-1 text-sm font-medium"></h2><!$><!/></header><div class="flex flex-col gap-1"><!$><!/><!$><!/>`);
var _tmpl$11 = /* @__PURE__ */ template(`<form id=new-card-form><header class="flex items-start gap-2"><div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"><!$><!/><span class="inline-flex text-muted-foreground [&amp;_svg]:size-3.5"aria-hidden=true></span><!$><!/></div><div class="-mt-1 -mr-1.5 flex gap-0.5"><!$><!/><!$><!/></div></header><section class="flex flex-col gap-3"><textarea name=prompt rows=2 required aria-label="First prompt"placeholder="What should the agent do?"></textarea><!$><!/></section><div class="flex flex-wrap items-center gap-1.5"><!$><!/><!$><!/><!$><!/></div><p class="new-card-error m-0 text-[.8125rem] text-destructive"role=alert></p><footer class="flex items-center gap-3"><!$><!/><input type=file accept=image/* multiple hidden><!$><!/><!$><!/></footer><div aria-hidden=true><!$><!/><span>Drop images to attach`);
var _tmpl$12 = /* @__PURE__ */ template(`<span><!$><!/><span class=truncate>`);
var _tmpl$13 = /* @__PURE__ */ template(`<div class="flex flex-wrap gap-2">`);
var _tmpl$14 = /* @__PURE__ */ template(`<label><!$><!/><span>Worktree</span><!$><!/>`);
var _tmpl$15 = /* @__PURE__ */ template(`<label class="ml-auto inline-flex cursor-pointer items-center gap-2 text-[.8125rem] text-muted-foreground"><!$><!/>Create more`);
var content;
var formEl;
var promptEl;
var cwdEl;
var folder;
var tagsPanel;
var [providers, setProviders] = syncSignal([]);
var [provider, setProvider] = syncSignal("");
var [agentMode, setAgentMode] = syncSignal("tui");
var [error, setError] = syncSignal(null);
var [open, setOpen] = syncSignal(false);
var [tagsOpen, setTagsOpen] = syncSignal(false);
var [start, setStart] = syncSignal("backlog");
var [images, setImages] = syncSignal([]);
var [big, setBig] = syncSignal(false);
var [dragging, setDragging] = syncSignal(false);
var [busy, setBusy] = syncSignal(false);
var [folderText, setFolderText] = syncSignal("");
var [repoAnswer, setRepoAnswer] = syncSignal(null);
var [worktreeOn, setWorktreeOn] = syncSignal(false);
var [pickedTags, setPickedTags] = syncSignal([]);
var [editing, setEditing] = syncSignal(null);
var editedProvider = "";
var [step, setStep] = syncSignal("compose");
var [folderMode, setFolderMode] = syncSignal("use");
var [projects, setProjects] = syncSignal([]);
var [chosenProject, setChosenProject] = syncSignal(null);
var [oneOff, setOneOff] = syncSignal(false);
var [projectQuery, setProjectQuery] = syncSignal("");
var [projectHighlight, setProjectHighlight] = syncSignal("");
var searchEl = null;
var cardsHome = () => store.sessions.map((s) => s.card().cwd?.match(/^\/(Users|home)\/[^/]+/)?.[0]).find(Boolean) ?? null;
var isImage = (f) => f.type.startsWith("image/");
var hasFiles = (e) => !!e.dataTransfer?.types.includes("Files");
function addImages(files) {
	const added = [...files].filter(isImage).map((file) => ({
		file,
		url: URL.createObjectURL(file)
	}));
	if (added.length) setImages([...images(), ...added]);
}
function removeImage(gone) {
	URL.revokeObjectURL(gone.url);
	setImages(images().filter((x) => x !== gone));
}
function clearImages() {
	for (const x of images()) URL.revokeObjectURL(x.url);
	setImages([]);
}
function close() {
	setOpen(false);
	setTagsOpen(false);
	setDragging(false);
	clearImages();
	setStep("compose");
}
function ensureProjects() {
	const saved = current.saved.projects;
	if (saved !== null) {
		setProjects(saved);
		return saved;
	}
	const seeded = seedProjects(store.sessions.map((s) => ({ card: s.card() })));
	setProjects(seeded);
	saveSettings({ projects: seeded });
	return seeded;
}
function highlightFor(list) {
	const initial = initialProject(list, current.saved.lastProject);
	return initial ? `project:${initial.path}` : "action:use";
}
function enterCompose(cwd, project, asOneOff) {
	cwdEl.value = cwd;
	setFolderText(cwd);
	setChosenProject(project);
	setOneOff(asOneOff);
	setStep("compose");
	flush();
	requestAnimationFrame(() => promptEl.focus());
}
function backToPicker() {
	setProjectQuery("");
	setProjectHighlight(highlightFor(projects()));
	setStep("pick");
	flush();
	requestAnimationFrame(() => searchEl?.focus());
}
function openFolderStep(mode) {
	setFolderMode(mode);
	const recent = recentFolders(store.sessions.map((s) => ({ card: s.card() })));
	folder.reset(recent, cardsHome());
	cwdEl.value = "";
	setFolderText("");
	setStep("folder");
	flush();
	requestAnimationFrame(() => {
		cwdEl.focus();
		folder.open();
	});
}
function pickProject(project) {
	enterCompose(project.path, project, false);
}
function onFolderPicked() {
	const path = folder.value();
	setFolderText(cwdEl.value);
	if (!path) return;
	if (folderMode() === "add") {
		const { list, chosen } = addProject(projects(), path);
		setProjects(list);
		saveSettings({ projects: list });
		pickProject(chosen);
		return;
	}
	enterCompose(path, null, true);
}
function openNewCard(status) {
	setEditing(null);
	setWorktreeOn(false);
	setRepoAnswer(null);
	setStart(status === "backlog" ? "backlog" : "in_progress");
	formEl.reset();
	setError(null);
	setBusy(false);
	clearImages();
	setChosenProject(null);
	setOneOff(false);
	const recent = recentFolders(store.sessions.map((s) => ({ card: s.card() })));
	folder.reset(recent, cardsHome());
	cwdEl.value = "";
	setFolderText("");
	const list = ensureProjects();
	setProjectQuery("");
	setProjectHighlight(highlightFor(list));
	setStep("pick");
	flush();
	const names = current.saved.providers.map((p) => p.name);
	setProviders(names);
	const last = current.saved.agentProvider;
	const picked = names.includes(last) ? last : names[0] ?? "";
	setProvider(picked);
	const prov = current.saved.providers.find((p) => p.name === picked);
	setAgentMode(current.saved.agentMode === "ui" && canUseUi(prov) ? "ui" : "tui");
	const { tag } = newTabGroup();
	setPickedTags(tag ? [tag] : []);
	tagsPanel.field.value = "";
	setOpen(true);
	flush();
	requestAnimationFrame(() => searchEl?.focus());
}
function openEditCard(s) {
	setEditing(s);
	setStep("compose");
	setChosenProject(null);
	setOneOff(false);
	formEl.reset();
	setError(null);
	setBusy(false);
	clearImages();
	setFolderText(s.card().cwd ?? "~");
	setProviders(current.saved.providers.map((p) => p.name));
	editedProvider = current.saved.providers.find((p) => p.command === s.card().command)?.name ?? "";
	setProvider(editedProvider);
	setPickedTags([...s.tags()]);
	tagsPanel.field.value = "";
	promptEl.value = s.card().prompt ?? "";
	setOpen(true);
}
async function save(s) {
	const picked = tagsPanel.withTyped(pickedTags());
	const chosen = provider() === editedProvider ? null : current.saved.providers.find((p) => p.name === provider());
	setBusy(true);
	setError(null);
	let info;
	try {
		let paths;
		try {
			paths = await Promise.all(images().map((x) => uploadFile(x.file)));
		} catch {
			setError("Couldn't attach the images");
			return;
		}
		const prompt = withImages(promptEl.value.trim(), paths);
		try {
			info = await api("PATCH", `/${s.id}/prompt`, {
				prompt,
				...chosen && {
					command: chosen.command,
					resume: chosen.resume
				}
			});
		} catch (err) {
			setError(err instanceof ApiError && err.status === 409 ? "This card has already started" : "Couldn't save the card");
			return;
		}
	} finally {
		setBusy(false);
	}
	if (info) {
		setName(s, info.name, false);
		applyCard(s, cardOf(info));
	}
	setTags(s, picked);
	if (chosen) saveSetting("agentProvider", chosen.name);
	close();
}
async function submit(e) {
	e.preventDefault();
	if (busy()) return;
	const edited = editing();
	if (edited) return save(edited);
	const data = new FormData(formEl);
	const cwd = folder.value();
	const saved = current.saved.providers;
	const chosen = saved.find((p) => p.name === provider()) ?? saved[0];
	const { command, resume } = chosen;
	const picked = tagsPanel.withTyped(pickedTags());
	const more = data.get("more") === "on";
	setBusy(true);
	setError(null);
	let s;
	try {
		let paths;
		try {
			paths = await Promise.all(images().map((x) => uploadFile(x.file)));
		} catch {
			setError("Couldn't attach the images");
			return;
		}
		const prompt = withImages(String(data.get("prompt") ?? "").trim(), paths);
		try {
			const body = {
				...openTabCreateBody({
					...cwd && { cwd },
					prompt,
					command,
					resume: resume ?? ""
				}, chosen, agentMode()),
				...worktreeBody(worktreeOn() && worktreeToggle(repoAnswer()).enabled)
			};
			s = await openTab(body, false);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : "Couldn't create the card");
			return;
		}
	} finally {
		setBusy(false);
	}
	setTags(s, picked);
	saveSetting("agentProvider", chosen.name);
	saveSetting("agentMode", agentMode());
	const nextLast = nextLastProject(current.saved.lastProject, cwd, oneOff());
	if (nextLast !== current.saved.lastProject) saveSetting("lastProject", nextLast);
	if (more) {
		promptEl.value = "";
		clearImages();
		promptEl.focus();
	} else close();
	await moveToTop(s, start());
}
var CHIP = "inline-flex h-7.5 min-w-0 max-w-96 items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 text-[.8125rem] text-foreground outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-open:bg-accent [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&_.tag-badge]:text-xs";
var named = (icon, text) => [icon(), (() => {
	var _el$ = getNextElement(_tmpl$);
	insert(_el$, text);
	return _el$;
})()];
function Thumb(props) {
	const x = props.image;
	var _el$2 = getNextElement(_tmpl$2);
	var _el$3 = _el$2.firstChild;
	var _el$4 = _el$3.nextSibling;
	var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
	insert(_el$2, (() => {
		var _ref$ = listen("click", () => removeImage(x));
		return createComponent(Button, {
			variant: "ghost",
			size: "icon-xs",
			class: "absolute top-1 right-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 hover:bg-black/60 hover:text-white focus-visible:opacity-100",
			get "aria-label"() {
				return `Remove ${x.file.name}`;
			},
			ref(r$) {
				(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
			},
			get children() {
				return icons.close();
			}
		});
	})(), _el$5, _el$6);
	effect(() => {
		return {
			e: x.url,
			t: x.file.name,
			a: x.file.name
		};
	}, ({ e, t, a }, _p$) => {
		e !== _p$?.e && setAttribute(_el$3, "src", e);
		t !== _p$?.t && setAttribute(_el$3, "alt", t);
		a !== _p$?.a && setAttribute(_el$3, "title", a);
	});
	return _el$2;
}
function ProjectOrFolderChip() {
	const project = () => chosenProject();
	var _ref$2 = listen("click", backToPicker);
	return createComponent(Button, {
		variant: "ghost",
		get "aria-label"() {
			return project() ? "Project" : "Folder";
		},
		get "class"() {
			return cn(CHIP, "hover:bg-accent");
		},
		get title() {
			return folderText();
		},
		ref(r$) {
			(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && applyRef(_ref$2, r$);
		},
		get children() {
			return [createComponent(Show, {
				get when() {
					return project();
				},
				get fallback() {
					return icons.folder();
				},
				children: (p) => createComponent(ProjectBadge, { get name() {
					return p().name;
				} })
			}), (() => {
				var _el$7 = getNextElement(_tmpl$);
				insert(_el$7, scope(() => {
					return project()?.name ?? (folderText() || "Folder");
				}));
				return _el$7;
			})()];
		}
	});
}
function TagsChip() {
	return createComponent(Popover, {
		get open() {
			return tagsOpen();
		},
		onOpenChange: (next) => {
			setTagsOpen(next);
			tagsPanel.close();
			if (next) tagsPanel.open(true);
		},
		get children() {
			return [createComponent(PopoverTrigger, {
				"aria-label": "Tags",
				class: CHIP,
				get children() {
					return [memo(() => {
						return icons.tag();
					}), memo(() => {
						return memo(() => {
							return !!pickedTags().length;
						})() ? pickedTags().map((t) => tagBadge(t)) : getNextElement(_tmpl$3);
					})];
				}
			}), createComponent(PopoverContent, {
				"aria-label": "Tags",
				align: "start",
				keepMounted: true,
				class: "w-auto bg-transparent p-0 shadow-none ring-0 [&>.tags-submenu]:static [&>.tags-submenu]:min-w-56 [&>.tags-submenu]:shadow-lg",
				get children() {
					return tagsPanel.panel;
				}
			})];
		}
	});
}
function ColumnChip() {
	return createComponent(Select, {
		get value() {
			return start();
		},
		onValueChange: (v) => v && setStart(v),
		get children() {
			return [createComponent(SelectTrigger, {
				"aria-label": "Column",
				size: "sm",
				get "class"() {
					return cn(CHIP, "h-7.5 border-border pr-1.5 dark:bg-transparent");
				},
				get children() {
					return named(() => glyph(start()), STATUS_NAMES[start()]);
				}
			}), createComponent(SelectContent, {
				"aria-label": "Column",
				align: "start",
				class: "w-auto min-w-40",
				get children() {
					return createComponent(For, {
						each: COLUMNS,
						children: (v) => createComponent(SelectItem, {
							value: v,
							get label() {
								return STATUS_NAMES[v];
							},
							get children() {
								return [memo(() => {
									return glyph(v);
								}), memo(() => {
									return STATUS_NAMES[v];
								})];
							}
						})
					});
				}
			})];
		}
	});
}
var COLUMNS = ["backlog", "in_progress"];
function AgentMenu() {
	const prov = () => current.saved.providers.find((p) => p.name === provider());
	const iconOf = (name) => providerIcon(current.saved.providers.find((p) => p.name === name)?.command ?? "");
	return createComponent(DropdownMenu, {
		modal: false,
		get children() {
			return [createComponent(DropdownMenuTrigger, {
				"aria-label": "Agent",
				class: CHIP,
				get children() {
					return [
						memo(() => {
							return providerIcon(prov()?.command ?? "")();
						}),
						(() => {
							var _el$9 = getNextElement(_tmpl$);
							insert(_el$9, scope(() => {
								return provider() || "Agent";
							}));
							return _el$9;
						})(),
						(() => {
							var _el$10 = getNextElement(_tmpl$4);
							insert(_el$10, () => {
								return agentMode() === "ui" ? "UI" : "TUI";
							});
							return _el$10;
						})(),
						memo(() => {
							return icons.chevronDown();
						})
					];
				}
			}), createComponent(DropdownMenuContent, {
				"aria-label": "Agent",
				align: "start",
				class: "min-w-48",
				get children() {
					return [
						createComponent(DropdownMenuRadioGroup, {
							get value() {
								return provider();
							},
							onValueChange: (v) => {
								setProvider(v);
								const next = current.saved.providers.find((p) => p.name === v);
								if (agentMode() === "ui" && !canUseUi(next)) setAgentMode("tui");
							},
							get children() {
								return createComponent(For, {
									get each() {
										return providers();
									},
									children: (v) => createComponent(DropdownMenuRadioItem, {
										value: v,
										label: v,
										closeOnSelect: true,
										get children() {
											return named(iconOf(v), v || "Agent");
										}
									})
								});
							}
						}),
						createComponent(DropdownMenuSeparator, {}),
						(() => {
							var _el$11 = getNextElement(_tmpl$5);
							var _el$13 = _el$11.firstChild.nextSibling;
							var _el$14 = _el$13.firstChild;
							var _el$15 = _el$14.nextSibling;
							var [_el$16, _el$17] = getNextMarker(_el$15.nextSibling);
							var _el$18 = _el$16.nextSibling;
							insert(_el$13, createComponent(Switch, {
								size: "sm",
								"aria-label": "UI mode",
								get checked() {
									return agentMode() === "ui";
								},
								get disabled() {
									return !canUseUi(prov());
								},
								onCheckedChange: (on) => setAgentMode(on && canUseUi(prov()) ? "ui" : "tui")
							}), _el$16, _el$17);
							effect(() => {
								return {
									e: readShallow(agentMode() === "tui" ? "font-medium text-foreground" : ""),
									t: readShallow(agentMode() === "ui" ? "font-medium text-foreground" : "")
								};
							}, ({ e, t }, _p$) => {
								className(_el$14, e, _p$?.e);
								className(_el$18, t, _p$?.t);
							});
							return _el$11;
						})()
					];
				}
			})];
		}
	});
}
function NewCard() {
	const cwd = (() => {
		var _el$19 = getNextElement(_tmpl$6);
		var _ref$3 = listen("input", () => setFolderText(cwd.value));
		(typeof _ref$3 === "function" || Array.isArray(_ref$3)) && ref(() => {
			return _ref$3;
		}, _el$19);
		return _el$19;
	})();
	cwdEl = cwd;
	const folderList = getNextElement(_tmpl$7);
	tagsPanel = TagsPanel(() => pickedTags(), (next) => setPickedTags(next), () => setTagsOpen(false));
	let files;
	const dialog = createComponent(Dialog, {
		get open() {
			return open();
		},
		onOpenChange: (next) => next ? setOpen(true) : close(),
		get children() {
			return createComponent(DialogContent, {
				ref: (el) => {
					content = el;
				},
				id: "new-card",
				keepMounted: true,
				showCloseButton: false,
				initialFocus: () => step() === "compose" || editing() ? promptEl : step() === "folder" ? cwdEl : searchEl,
				get "class"() {
					return cn("w-[min(44rem,100%-2rem)] max-w-none rounded-[calc(var(--radius)+6px)] sm:max-w-none", step() === "pick" && !editing() ? "overflow-hidden" : "overflow-visible", step() === "compose" || editing() ? "gap-3 px-4 pt-3.5 pb-4" : "gap-1.5 px-3 pt-2.5 pb-2.5", big() && step() === "compose" && "w-[min(64rem,100%-2rem)]", "max-[799px]:top-auto max-[799px]:bottom-(--keyboard,0px) max-[799px]:left-0 max-[799px]:max-h-[calc(92dvh-var(--keyboard,0px))] max-[799px]:w-full max-[799px]:translate-0 max-[799px]:rounded-b-none max-[799px]:pt-5.5 max-[799px]:pb-[calc(1rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] max-[799px]:before:absolute max-[799px]:before:top-1.5 max-[799px]:before:left-1/2 max-[799px]:before:h-1 max-[799px]:before:w-9 max-[799px]:before:-translate-x-1/2 max-[799px]:before:rounded-sm max-[799px]:before:bg-border max-[799px]:before:content-['']");
				},
				onDragEnter: (e) => {
					if (!hasFiles(e)) return;
					e.stopPropagation();
					setDragging(true);
				},
				onDragOver: (e) => {
					if (!hasFiles(e)) return;
					e.stopPropagation();
					e.preventDefault();
					if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
					setDragging(true);
				},
				onDragLeave: (e) => {
					e.stopPropagation();
					if (!content.contains(e.relatedTarget)) setDragging(false);
				},
				onDrop: (e) => {
					if (!hasFiles(e)) return;
					e.stopPropagation();
					e.preventDefault();
					setDragging(false);
					addImages(e.dataTransfer?.files ?? []);
				},
				get children() {
					return [
						createComponent(DialogTitle, {
							class: "sr-only",
							get children() {
								return editing() ? "Edit card" : "New card";
							}
						}),
						(() => {
							var _el$21 = getNextElement(_tmpl$8);
							insert(_el$21, scope((() => {
								var _c$ = memo(() => {
									return !!editing();
								});
								return () => {
									return _c$() ? "compose" : step();
								};
							})()));
							return _el$21;
						})(),
						(() => {
							var _el$22 = getNextElement(_tmpl$9);
							var _el$23 = _el$22.firstChild;
							var _el$24 = _el$23.nextSibling;
							var [_el$25, _el$26] = getNextMarker(_el$24.nextSibling);
							insert(_el$23, (() => {
								var _ref$4 = listen("click", close);
								return createComponent(Button, {
									variant: "ghost",
									size: "icon-sm",
									value: "cancel",
									"aria-label": "Close",
									ref(r$) {
										(typeof _ref$4 === "function" || Array.isArray(_ref$4)) && applyRef(_ref$4, r$);
									},
									get children() {
										return icons.close();
									}
								});
							})());
							insert(_el$22, createComponent(ProjectPicker, {
								get projects() {
									return projects();
								},
								get query() {
									return projectQuery();
								},
								onQueryChange: setProjectQuery,
								get highlight() {
									return projectHighlight();
								},
								onHighlightChange: setProjectHighlight,
								onPickProject: pickProject,
								onUseFolder: () => openFolderStep("use"),
								onAddProject: () => openFolderStep("add"),
								searchRef: (el) => {
									searchEl = el;
								},
								onRemove: (path) => {
									const next = removeProject(projects(), path);
									setProjects(next);
									saveSettings({ projects: next });
									if (projectHighlight() === `project:${path}`) setProjectHighlight(highlightFor(next));
								}
							}), _el$25, _el$26);
							effect(() => readShallow(cn("flex min-w-0 flex-col gap-1.5", (step() !== "pick" || editing()) && "hidden")), (_v$, _$p) => {
								className(_el$22, _v$, _$p);
							});
							return _el$22;
						})(),
						(() => {
							var _el$27 = getNextElement(_tmpl$10);
							var _el$28 = _el$27.firstChild;
							var _el$29 = _el$28.firstChild;
							var [_el$30, _el$31] = getNextMarker(_el$29.nextSibling);
							var _el$32 = _el$30.nextSibling;
							var _el$33 = _el$32.nextSibling;
							var [_el$34, _el$35] = getNextMarker(_el$33.nextSibling);
							var _el$36 = _el$28.nextSibling;
							var _el$37 = _el$36.firstChild;
							var [_el$38, _el$39] = getNextMarker(_el$37.nextSibling);
							var _el$40 = _el$38.nextSibling;
							var [_el$41, _el$42] = getNextMarker(_el$40.nextSibling);
							insert(_el$28, (() => {
								var _ref$5 = listen("click", backToPicker);
								return createComponent(Button, {
									variant: "ghost",
									size: "icon-sm",
									"aria-label": "Back",
									ref(r$) {
										(typeof _ref$5 === "function" || Array.isArray(_ref$5)) && applyRef(_ref$5, r$);
									},
									get children() {
										return icons.back();
									}
								});
							})(), _el$30, _el$31);
							insert(_el$32, () => {
								return folderMode() === "add" ? "Add project" : "Use a folder";
							});
							insert(_el$28, (() => {
								var _ref$6 = listen("click", close);
								return createComponent(Button, {
									variant: "ghost",
									size: "icon-sm",
									value: "cancel",
									"aria-label": "Close",
									ref(r$) {
										(typeof _ref$6 === "function" || Array.isArray(_ref$6)) && applyRef(_ref$6, r$);
									},
									get children() {
										return icons.close();
									}
								});
							})(), _el$34, _el$35);
							var _ref$7 = listen("keydown", (e) => {
								if (e.key === "Backspace" && !e.isComposing && cwdEl.value === "") {
									e.preventDefault();
									backToPicker();
									return;
								}
								if (e.key === "Enter" && !e.isComposing && folderList.hidden && cwdEl.value.trim() && document.activeElement === cwdEl) {
									e.preventDefault();
									onFolderPicked();
								}
							});
							(typeof _ref$7 === "function" || Array.isArray(_ref$7)) && ref(() => {
								return _ref$7;
							}, _el$36);
							insert(_el$36, cwd, _el$38, _el$39);
							insert(_el$36, folderList, _el$41, _el$42);
							effect(() => readShallow(cn("flex flex-col gap-1.5", (step() !== "folder" || editing()) && "hidden")), (_v$, _$p) => {
								className(_el$27, _v$, _$p);
							});
							return _el$27;
						})(),
						(() => {
							var _el$43 = getNextElement(_tmpl$11);
							var _el$44 = _el$43.firstChild;
							var _el$45 = _el$44.firstChild;
							var _el$46 = _el$45.firstChild;
							var [_el$47, _el$48] = getNextMarker(_el$46.nextSibling);
							var _el$49 = _el$47.nextSibling;
							var _el$50 = _el$49.nextSibling;
							var [_el$51, _el$52] = getNextMarker(_el$50.nextSibling);
							var _el$53 = _el$45.nextSibling;
							var _el$54 = _el$53.firstChild;
							var [_el$55, _el$56] = getNextMarker(_el$54.nextSibling);
							var _el$57 = _el$55.nextSibling;
							var [_el$58, _el$59] = getNextMarker(_el$57.nextSibling);
							var _el$60 = _el$44.nextSibling;
							var _el$61 = _el$60.firstChild;
							var _el$62 = _el$61.nextSibling;
							var [_el$63, _el$64] = getNextMarker(_el$62.nextSibling);
							var _el$65 = _el$60.nextSibling;
							var _el$66 = _el$65.firstChild;
							var [_el$67, _el$68] = getNextMarker(_el$66.nextSibling);
							var _el$69 = _el$67.nextSibling;
							var [_el$70, _el$71] = getNextMarker(_el$69.nextSibling);
							var _el$72 = _el$70.nextSibling;
							var [_el$73, _el$74] = getNextMarker(_el$72.nextSibling);
							var _el$75 = _el$65.nextSibling;
							var _el$76 = _el$75.nextSibling;
							var _el$77 = _el$76.firstChild;
							var [_el$78, _el$79] = getNextMarker(_el$77.nextSibling);
							var _el$80 = _el$78.nextSibling;
							var _el$81 = _el$80.nextSibling;
							var [_el$82, _el$83] = getNextMarker(_el$81.nextSibling);
							var _el$84 = _el$82.nextSibling;
							var [_el$85, _el$86] = getNextMarker(_el$84.nextSibling);
							var _el$87 = _el$76.nextSibling;
							var _el$88 = _el$87.firstChild;
							var [_el$89, _el$90] = getNextMarker(_el$88.nextSibling);
							_el$43.addEventListener("submit", submit);
							ref(() => {
								return (el) => {
									formEl = el;
								};
							}, _el$43);
							insert(_el$45, scope((() => {
								var _c$2 = memo(() => {
									return !editing();
								});
								return () => {
									return _c$2() ? createComponent(ProjectOrFolderChip, {}) : (() => {
										var _el$92 = getNextElement(_tmpl$12);
										var _el$93 = _el$92.firstChild;
										var [_el$94, _el$95] = getNextMarker(_el$93.nextSibling);
										var _el$96 = _el$94.nextSibling;
										insert(_el$92, scope(() => {
											return icons.folder();
										}), _el$94, _el$95);
										insert(_el$96, scope(() => {
											return folderText();
										}));
										effect(() => {
											return {
												e: readShallow(cn(CHIP, "cursor-default text-muted-foreground hover:bg-transparent")),
												t: folderText()
											};
										}, ({ e, t }, _p$) => {
											className(_el$92, e, _p$?.e);
											t !== _p$?.t && setAttribute(_el$92, "title", t);
										});
										return _el$92;
									})();
								};
							})()), _el$47, _el$48);
							insert(_el$49, scope(() => {
								return icons.chevronRight();
							}));
							insert(_el$45, createComponent(AgentMenu, {}), _el$51, _el$52);
							insert(_el$53, (() => {
								var _ref$8 = listen("click", () => setBig(!big()));
								return createComponent(Button, {
									variant: "ghost",
									size: "icon-sm",
									class: "max-[799px]:hidden",
									get "aria-label"() {
										return big() ? "Collapse" : "Expand";
									},
									get "aria-pressed"() {
										return big() ? "true" : "false";
									},
									ref(r$) {
										(typeof _ref$8 === "function" || Array.isArray(_ref$8)) && applyRef(_ref$8, r$);
									},
									get children() {
										return memo(() => {
											return !!big();
										})() ? icons.shrink() : icons.expand();
									}
								});
							})(), _el$55, _el$56);
							insert(_el$53, (() => {
								var _ref$9 = listen("click", close);
								return createComponent(Button, {
									variant: "ghost",
									size: "icon-sm",
									value: "cancel",
									"aria-label": "Close",
									ref(r$) {
										(typeof _ref$9 === "function" || Array.isArray(_ref$9)) && applyRef(_ref$9, r$);
									},
									get children() {
										return icons.close();
									}
								});
							})(), _el$58, _el$59);
							_el$61.addEventListener("paste", (e) => {
								const pasted = [...e.clipboardData?.files ?? []].filter(isImage);
								if (!pasted.length) return;
								e.preventDefault();
								addImages(pasted);
							});
							ref(() => {
								return [(el) => {
									promptEl = el;
								}, listen("keydown", (e) => {
									if (e.key === "Enter" && (isMac ? e.metaKey : e.ctrlKey)) {
										e.preventDefault();
										formEl.requestSubmit();
									}
								})];
							}, _el$61);
							insert(_el$60, scope((() => {
								var _c$3 = memo(() => {
									return !!images().length;
								});
								return () => {
									return _c$3() ? (() => {
										var _el$97 = getNextElement(_tmpl$13);
										insert(_el$97, createComponent(For, {
											get each() {
												return images();
											},
											children: (x) => createComponent(Thumb, { image: x })
										}));
										return _el$97;
									})() : void 0;
								};
							})()), _el$63, _el$64);
							insert(_el$65, scope((() => {
								var _c$4 = memo(() => {
									return !editing();
								});
								return () => {
									return _c$4() ? createComponent(ColumnChip, {}) : void 0;
								};
							})()), _el$67, _el$68);
							insert(_el$65, createComponent(TagsChip, {}), _el$70, _el$71);
							insert(_el$65, scope((() => {
								var _c$5 = memo(() => {
									return !editing();
								});
								return () => {
									return _c$5() ? (() => {
										var _el$98 = getNextElement(_tmpl$14);
										var _el$99 = _el$98.firstChild;
										var [_el$100, _el$101] = getNextMarker(_el$99.nextSibling);
										var _el$103 = _el$100.nextSibling.nextSibling;
										var [_el$104, _el$105] = getNextMarker(_el$103.nextSibling);
										insert(_el$98, createComponent(Switch, {
											size: "sm",
											"aria-label": "Worktree",
											get disabled() {
												return !worktreeToggle(repoAnswer()).enabled;
											},
											get checked() {
												return worktreeOn();
											},
											onCheckedChange: (on) => setWorktreeOn(on)
										}), _el$100, _el$101);
										insert(_el$98, createComponent(Show, {
											get when() {
												return worktreeToggle(repoAnswer()).branchLabel;
											},
											children: (label) => (() => {
												var _el$106 = getNextElement(_tmpl$);
												insert(_el$106, scope(() => {
													return label();
												}));
												return _el$106;
											})()
										}), _el$104, _el$105);
										effect(() => readShallow(cn(CHIP, "cursor-text")), (_v$, _$p) => {
											className(_el$98, _v$, _$p);
										});
										return _el$98;
									})() : void 0;
								};
							})()), _el$73, _el$74);
							insert(_el$75, scope(() => {
								return error() ?? "";
							}));
							insert(_el$76, (() => {
								var _ref$10 = listen("click", () => files.click());
								return createComponent(Button, {
									variant: "outline",
									size: "icon",
									"aria-label": "Attach images",
									title: "Attach images (or drop them here)",
									ref(r$) {
										(typeof _ref$10 === "function" || Array.isArray(_ref$10)) && applyRef(_ref$10, r$);
									},
									get children() {
										return icons.paperclip();
									}
								});
							})(), _el$78, _el$79);
							_el$80.addEventListener("change", () => {
								addImages(files.files ?? []);
								files.value = "";
							});
							var _ref$11 = files;
							typeof _ref$11 === "function" || Array.isArray(_ref$11) ? ref(() => {
								return _ref$11;
							}, _el$80) : files = _el$80;
							insert(_el$76, scope((() => {
								var _c$6 = memo(() => {
									return !editing();
								});
								return () => {
									return _c$6() ? (() => {
										var _el$107 = getNextElement(_tmpl$15);
										var _el$108 = _el$107.firstChild;
										var [_el$109, _el$110] = getNextMarker(_el$108.nextSibling);
										insert(_el$107, createComponent(Switch, {
											size: "sm",
											name: "more"
										}), _el$109, _el$110);
										return _el$107;
									})() : void 0;
								};
							})()), _el$82, _el$83);
							insert(_el$76, createComponent(Button, {
								type: "submit",
								get "class"() {
									return editing() ? "ml-auto" : "";
								},
								get disabled() {
									return busy();
								},
								get children() {
									return memo(() => {
										return !!editing();
									})() ? busy() ? "Saving…" : "Save" : busy() ? "Creating…" : "Create card";
								}
							}), _el$85, _el$86);
							insert(_el$87, scope(() => {
								return icons.paperclip();
							}), _el$89, _el$90);
							effect(() => {
								return {
									e: readShallow(cn("flex flex-col gap-3", step() !== "compose" && !editing() && "hidden")),
									t: readShallow(cn("max-h-[50vh] min-h-[calc(2lh+.5rem)] w-full resize-none border-0 bg-transparent py-1 text-[1.0625rem] leading-normal text-inherit outline-none [field-sizing:content] placeholder:text-muted-foreground", big() && "min-h-64 max-h-[65vh] max-[799px]:min-h-[calc(2lh+.5rem)] max-[799px]:max-h-[50vh]")),
									a: error() === null,
									o: readShallow(cn("pointer-events-none absolute inset-1.5 z-20 hidden flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ring bg-background/88 text-sm font-medium text-foreground [&_svg]:size-5", dragging() && "flex"))
								};
							}, ({ e, t, a, o }, _p$) => {
								className(_el$43, e, _p$?.e);
								className(_el$61, t, _p$?.t);
								a !== _p$?.a && setAttribute(_el$75, "hidden", a);
								className(_el$87, o, _p$?.o);
							});
							return _el$43;
						})()
					];
				}
			});
		}
	});
	let repoTimer;
	createEffect(folderText, (path) => {
		clearTimeout(repoTimer);
		if (!path) {
			setRepoAnswer(null);
			return;
		}
		repoTimer = setTimeout(async () => {
			const absolute = folder.value();
			try {
				const res = await daemonFetch(`/api/git/repo?path=${encodeURIComponent(absolute)}`);
				const answer = res.ok ? await res.json() : null;
				if (folderText() !== path) return;
				setRepoAnswer(answer);
			} catch {
				if (folderText() === path) setRepoAnswer(null);
			}
			if (!worktreeToggle(repoAnswer()).enabled) setWorktreeOn(false);
		}, 250);
	});
	folder = initFolderPicker(cwd, folderList, onFolderPicked);
	setNewCard(openNewCard);
	setEditCard(openEditCard);
	return dialog;
}
export { NewCard, openEditCard, openNewCard };
