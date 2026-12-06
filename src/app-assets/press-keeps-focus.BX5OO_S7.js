import { Y as keyWhileBound, at as animateEntering, ht as openAttrs, mt as idPart } from "./links.DhVNBAGc.js";
import { Gt as hiddenInputStyle, Ht as bindValueInput, Jt as nameFromLabels, K as changeSource, Kt as isDisabled, Mt as createDetails, Q as sourceOf, Rt as warn, Vt as bindInternals, Zt as valueMissingMessage, an as trusted, cn as isAfter, on as createOrder, qt as labelsOf, rt as watchers, tt as log, vt as sameValue, xt as deriveState, zt as callbackName } from "./api.CQ14844t.js";
import { t as isComposing } from "./events.Dp1GUFqR.js";
import { a as isBrowser, i as isAndroid } from "./sides.rBkmav1O.js";
import { a as foldText, c as matchSegments, o as leadingSpaces, r as labelOf, s as matchRanges, t as createTypeahead } from "./typeahead.Bl39W1wq.js";
import { t as announce } from "./announce.B_Sop5rY.js";
// node_modules/@ui-sdk/core/dist/foundation/focus/collection.js
var orientationOf = (value, fallback) => value === "horizontal" || value === "vertical" ? value : fallback;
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
// node_modules/@ui-sdk/core/dist/foundation/lists/listbox-engine.js
function toListItem(entry) {
	return typeof entry === "string" ? {
		value: entry,
		label: entry
	} : entry;
}
var isGroup = (entry) => typeof entry === "object" && "type" in entry && entry.type === "group";
var isSeparator = (entry) => typeof entry === "object" && "type" in entry && entry.type === "separator";
function revealInList(el, stop) {
	for (let node = el.parentElement; node; node = node.parentElement) {
		const style = getComputedStyle(node);
		if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) {
			const box = node.getBoundingClientRect();
			const layout = node.offsetHeight;
			const scale = layout > 0 && box.height > 0 && Math.abs(layout - box.height) > .5 ? layout / box.height : 1;
			const top = (el.getBoundingClientRect().top - box.top) * scale - node.clientTop + node.scrollTop;
			const before = parseFloat(style.scrollPaddingTop) || 0;
			const after = parseFloat(style.scrollPaddingBottom) || 0;
			const shown = scrollToShow(node.scrollTop, node.clientHeight, top, el.offsetHeight, before, after);
			const scrollTop = Math.min(shown, node.scrollHeight - node.clientHeight);
			if (scrollTop !== node.scrollTop) node.scrollTop = scrollTop;
			return;
		}
		if (node === stop) return;
	}
}
function createListboxEngine(config, filtering) {
	const { store } = config;
	const focusMode = typeof config.focus === "function" ? config.focus : () => config.focus;
	const registry = createOrder();
	const known = /* @__PURE__ */ new Map();
	const typeahead = createTypeahead();
	const pinned = /* @__PURE__ */ new Set();
	let dataMemo;
	let emptyMemo;
	let visibleMemo;
	let composedMemo;
	let labelsVersion = 0;
	let mountsVersion = 0;
	const toLiveEntry = (item, group) => {
		const key = config.toKey(item.value);
		const baseDisabled = !!item.disabled;
		return {
			key,
			value: item.value,
			label: item.label,
			keywords: item.keywords,
			get disabled() {
				return baseDisabled || !!registry.get(key)?.meta().disabled;
			},
			group
		};
	};
	function flatten(items) {
		const flat = [];
		for (let index = 0; index < items.length; index++) {
			const entry = items[index];
			if (isSeparator(entry)) continue;
			if (isGroup(entry)) {
				const group = `group-${index}`;
				for (let childIndex = 0; childIndex < entry.items.length; childIndex++) flat.push(toLiveEntry(toListItem(entry.items[childIndex]), group));
				continue;
			}
			flat.push(toLiveEntry(toListItem(entry)));
		}
		return flat;
	}
	const memoOf = (items, memo) => {
		if (memo?.data === items) return memo;
		const flat = flatten(items);
		const byKey = /* @__PURE__ */ new Map();
		for (let index = 0; index < flat.length; index++) byKey.set(flat[index].key, flat[index]);
		return {
			data: items,
			flat,
			byKey
		};
	};
	let indexedList;
	let indexedKeys;
	function indexOf(list, key) {
		if (indexedList !== list) {
			indexedList = list;
			indexedKeys = /* @__PURE__ */ new Map();
			for (let index = 0; index < list.length; index++) {
				const itemKey2 = list[index].key;
				if (!indexedKeys.has(itemKey2)) indexedKeys.set(itemKey2, index);
			}
		}
		return indexedKeys.get(key) ?? -1;
	}
	function data() {
		const items = config.items();
		if (!items) return;
		return dataMemo = memoOf(items, dataMemo);
	}
	function emptySource() {
		const items = config.emptyItems?.();
		return items && (emptyMemo = memoOf(items, emptyMemo));
	}
	function emptyData() {
		if (!config.items() || !(config.showEmpty?.() ?? !config.query().trim())) return;
		return emptySource();
	}
	function dataEntry(key) {
		return data()?.byKey.get(key) ?? emptySource()?.byKey.get(key);
	}
	function visibleData() {
		const source = emptyData() ?? data();
		if (!source) return;
		const query = config.query();
		const filter = config.filter();
		const rank = config.rank?.() ?? false;
		if (visibleMemo?.data !== source.data || visibleMemo.query !== query || visibleMemo.filter !== filter || visibleMemo.rank !== rank) {
			const list = filtering.data(source.data, query, filter, { rank });
			visibleMemo = {
				data: source.data,
				query,
				filter,
				rank,
				list,
				flat: list === source.data ? source.flat : flatten(list)
			};
		}
		return visibleMemo;
	}
	function matchingKeys() {
		const visible = config.query().trim() ? visibleData() : void 0;
		return visible && (visible.keys ??= new Set(visible.flat.map(({ key }) => key)));
	}
	const dataShows = (key, keys = matchingKeys()) => !keys || keys.has(key) || !dataEntry(key);
	function warnIfShared(key, el) {
		const other = registry.get(key)?.el;
		if (!other || other === el || !other.isConnected) return;
		const slot = el.getAttribute("data-slot") ?? "";
		warn(`Two items have the value "${key}". Give each item its own value, or arrow keys skip one and choosing it picks the other.`, { component: slot.replace(/-item$/, "") || "listbox" });
	}
	function liveLabel(key, registered) {
		const meta = registered.meta();
		const label = meta.label ?? labelOf(registered.el);
		if (meta.pinned) return label;
		const previous = known.get(key);
		if (previous?.label !== label) {
			known.set(key, {
				...previous,
				label,
				value: meta.value
			});
			labelsVersion++;
		}
		return label;
	}
	function registeredEntry(key, registered) {
		const meta = registered.meta();
		return {
			key,
			value: meta.value,
			label: liveLabel(key, registered),
			keywords: meta.keywords,
			get disabled() {
				return !!registered.meta().disabled;
			},
			group: meta.group,
			pinned: meta.pinned
		};
	}
	const asked = /* @__PURE__ */ new Map();
	const indexed = /* @__PURE__ */ new Set();
	const hid = /* @__PURE__ */ new Set();
	const shows = (key, meta) => data() ? dataShows(key) : composedMatches(key, meta);
	function matches(key, meta) {
		asked.set(key, meta);
		if (meta.index !== void 0) indexed.add(key);
		else if (indexed.size) indexed.delete(key);
		const shown2 = shows(key, meta);
		if (!shown2) hid.add(key);
		else if (hid.size) hid.delete(key);
		return shown2;
	}
	function composedMatches(key, meta) {
		const registered = registry.get(key);
		const label = meta.label ?? (registered ? liveLabel(key, registered) : known.get(key)?.label) ?? (typeof meta.value === "string" ? meta.value : "");
		return filtering.matches({
			value: meta.value,
			label,
			keywords: meta.keywords
		}, config.query(), config.filter());
	}
	function dataEntries(flat) {
		if (!pinned.size) return flat;
		const first = flat.length ? registry.get(flat[0].key)?.el : void 0;
		const before = [];
		const after = [];
		for (const key of pinned) {
			const registered = registry.get(key);
			if (!registered?.el.isConnected) continue;
			(!!first?.isConnected && isAfter(registered.el, first) ? before : after).push(registeredEntry(key, registered));
		}
		return before.length || after.length ? [
			...before,
			...flat,
			...after
		] : flat;
	}
	function composedEntries() {
		const list = registry.list();
		const query = config.query();
		const filter = config.filter();
		if (composedMemo?.order === list && composedMemo.query === query && composedMemo.filter === filter && composedMemo.version === labelsVersion) return composedMemo.list;
		const activeFilter = filter !== false && filter !== void 0 && !!query.trim();
		const result = [];
		for (let index = 0; index < list.length; index++) {
			const registered = list[index];
			const entry = registeredEntry(registered.key, registered);
			if (!activeFilter || entry.pinned || filtering.matches({
				value: entry.value,
				label: entry.label,
				keywords: entry.keywords
			}, query, filter)) result.push(entry);
		}
		composedMemo = {
			order: list,
			query,
			filter,
			version: labelsVersion,
			list: result
		};
		return result;
	}
	function entries() {
		const visible = visibleData();
		if (visible) return dataEntries(visible.flat);
		return composedEntries();
	}
	const disabled = (entry) => entry.disabled || !!config.blocked?.(entry);
	function find(key) {
		if (key === null) return;
		const fromData = dataEntry(key);
		if (fromData) return fromData;
		const registered = registry.get(key);
		if (registered) return registeredEntry(key, registered);
		const remembered = known.get(key);
		if (remembered) return {
			key,
			value: remembered.value,
			label: remembered.label,
			disabled: false
		};
	}
	function reveal(el, focus) {
		if (focusMode() === "real" && focus && config.active()) el.focus({ preventScroll: true });
		if (config.keepInView?.() !== false) revealInList(el, (config.scrollRoot ?? config.container)?.());
	}
	let shown = null;
	function highlight(key, { focus = true, event } = {}) {
		store.set({ highlighted: key });
		if (config.onHighlight || config.onLastReached) {
			const list = entries();
			const index = key === null ? -1 : indexOf(list, key);
			config.onHighlight?.(key, index, event);
			if (config.onLastReached && index !== -1) {
				let last = list.length - 1;
				if (config.skipDisabled) while (last > 0 && list[last].disabled) last--;
				if (index === last) config.onLastReached();
			}
		}
		if (key === null) return;
		const el = registry.get(key)?.el;
		if (el?.isConnected) {
			shown = key;
			reveal(el, focus);
		}
	}
	function stepKey(step, { loop = config.loop() && Math.abs(Number(step)) === 1 } = {}) {
		const all = entries();
		const count = all.length;
		if (!count) return;
		const current = store.get().highlighted;
		if (!config.skipDisabled) {
			const index2 = current === null ? -1 : indexOf(all, current);
			if (index2 !== -1 || typeof step !== "number") return all[moveIndex(index2, step, count, loop)].key;
			return all[step > 0 ? 0 : count - 1].key;
		}
		if (step === "first") {
			for (let index2 = 0; index2 < count; index2++) if (!all[index2].disabled) return all[index2].key;
			return;
		}
		if (step === "last") {
			for (let index2 = count - 1; index2 >= 0; index2--) if (!all[index2].disabled) return all[index2].key;
			return;
		}
		const currentIndex = current === null ? -1 : indexOf(all, current);
		if (currentIndex === -1) {
			if (step > 0) {
				for (let index2 = 0; index2 < count; index2++) if (!all[index2].disabled) return all[index2].key;
			} else for (let index2 = count - 1; index2 >= 0; index2--) if (!all[index2].disabled) return all[index2].key;
			return;
		}
		if (step === 1) {
			for (let index2 = currentIndex + 1; index2 < count; index2++) if (!all[index2].disabled) return all[index2].key;
			if (loop) {
				for (let index2 = 0; index2 <= currentIndex; index2++) if (!all[index2].disabled) return all[index2].key;
				return;
			}
			if (!all[currentIndex].disabled) return all[currentIndex].key;
			for (let index2 = 0; index2 < currentIndex; index2++) if (!all[index2].disabled) return all[currentIndex].key;
			return;
		}
		if (step === -1) {
			for (let index2 = currentIndex - 1; index2 >= 0; index2--) if (!all[index2].disabled) return all[index2].key;
			if (loop) {
				for (let index2 = count - 1; index2 >= currentIndex; index2--) if (!all[index2].disabled) return all[index2].key;
				return;
			}
			if (!all[currentIndex].disabled) return all[currentIndex].key;
			for (let index2 = currentIndex + 1; index2 < count; index2++) if (!all[index2].disabled) return all[currentIndex].key;
			return;
		}
		const list = [];
		let index = -1;
		let before = 0;
		for (let i = 0; i < count; i++) if (!all[i].disabled) {
			if (i === currentIndex) index = list.length;
			else if (i < currentIndex) before++;
			list.push(all[i]);
		}
		if (!list.length) return;
		if (index !== -1) return list[moveIndex(index, step, list.length, loop)].key;
		if (!loop && before === (step > 0 ? list.length : 0)) return all[currentIndex].key;
		return list[moveIndex(step > 0 ? before - 1 : before, step, list.length, loop)].key;
	}
	function move(step, event) {
		const key = stepKey(step);
		if (key !== void 0) highlight(key, { event });
	}
	function search(char, from) {
		const list = entries().filter((entry) => !entry.pinned);
		const found = typeahead(char, list.map((entry) => disabled(entry) ? "" : entry.label), list.findIndex((entry) => entry.key === from));
		return found === -1 ? void 0 : list[found];
	}
	function focusLost(el) {
		const doc = el.ownerDocument;
		return !doc.activeElement || doc.activeElement === doc.body;
	}
	let moves;
	let observedParents;
	function observeParent(parent) {
		if (typeof MutationObserver === "undefined") return;
		if (!moves) moves = new MutationObserver(moved);
		if (!observedParents) observedParents = /* @__PURE__ */ new WeakSet();
		if (!observedParents.has(parent)) {
			observedParents.add(parent);
			moves.observe(parent, { childList: true });
		}
	}
	function moved() {
		const key = store.get().highlighted;
		const el = key === null ? void 0 : registry.get(key)?.el;
		if (el?.isConnected && focusLost(el)) reveal(el, true);
	}
	let pendingMounts;
	let pendingLeaves;
	function flushMounts() {
		const batch = pendingMounts;
		pendingMounts = void 0;
		if (!batch) return;
		for (let index = 0; index < batch.length; index++) {
			const entry = batch[index];
			if (registry.get(entry.key) !== entry || !entry.el.isConnected) continue;
			liveLabel(entry.key, entry);
			if (store.get().highlighted === entry.key && shown !== entry.key) {
				shown = entry.key;
				reveal(entry.el, false);
			}
			if (entry.el.parentNode) observeParent(entry.el.parentNode);
		}
	}
	function flushLeaves() {
		const batch = pendingLeaves;
		pendingLeaves = void 0;
		if (!batch) return;
		for (let index = 0; index < batch.length; index++) left(batch[index][0], batch[index][1]);
	}
	function focusWhenMounted(key, el) {
		const shouldFocus = () => store.get().highlighted === key && config.active();
		if (focusMode() !== "real" || !shouldFocus() || el.ownerDocument.activeElement === el) return;
		queueMicrotask(() => {
			if (shouldFocus() && el.isConnected) reveal(el, true);
		});
	}
	function register(key, el, meta) {
		mountsVersion++;
		warnIfShared(key, el);
		const entry = {
			key,
			el,
			meta
		};
		const remove = registry.add(entry);
		const current = meta();
		if (current.index !== void 0) indexed.add(key);
		if (current.pinned) pinned.add(key);
		else {
			const previous = known.get(key);
			if (current.label !== void 0 && previous?.label !== current.label) labelsVersion++;
			known.set(key, {
				...previous,
				label: current.label ?? previous?.label ?? "",
				value: current.value,
				keywords: current.keywords,
				group: current.group
			});
		}
		if (!pendingMounts) {
			pendingMounts = [entry];
			queueMicrotask(flushMounts);
		} else pendingMounts.push(entry);
		config.onRegister?.(key);
		focusWhenMounted(key, el);
		return () => {
			if (registry.get(key) !== entry) return;
			remove();
			mountsVersion++;
			pinned.delete(key);
			if (!registry.size()) {
				moves?.disconnect();
				observedParents = void 0;
			}
			config.onRegister?.(key);
			if (!pendingLeaves) {
				pendingLeaves = [[key, el]];
				queueMicrotask(flushLeaves);
			} else pendingLeaves.push([key, el]);
		};
	}
	function left(key, el) {
		if (registry.get(key) || dataEntry(key) || store.get().highlighted !== key) return;
		store.set({ highlighted: null });
		config.onHighlight?.(null, -1);
		if (focusMode() === "real" && config.active() && focusLost(el)) config.container?.()?.focus({ preventScroll: true });
	}
	return {
		entries,
		visibleData,
		dataItems: () => data()?.flat,
		find,
		disabled,
		isItemDisabled: (key) => !!find(key)?.disabled,
		highlight,
		move,
		stepKey,
		firstEnabled: () => entries().find((entry) => !entry.pinned && !disabled(entry))?.key,
		search,
		register,
		typing: () => typeahead.active(),
		resetTyping: () => typeahead.reset(),
		labelOf(key) {
			const fromData = dataEntry(key);
			if (fromData) return fromData.label;
			const registered = registry.get(key);
			if (registered) return liveLabel(key, registered);
			return known.get(key)?.label;
		},
		valueOf(key) {
			const fromData = dataEntry(key);
			if (fromData) return fromData.value;
			return registry.get(key)?.meta().value ?? known.get(key)?.value;
		},
		matches,
		listing(more, selectedKeys, previous) {
			const keys = data() ? matchingKeys() : void 0;
			const filtering2 = !!keys || !data() && !!config.query().trim();
			if (!filtering2 && (!more || selectedKeys !== void 0)) {
				if (!indexed.size && (!selectedKeys || !selectedKeys.length)) return emptyListing;
				const listing2 = {};
				if (indexed.size) {
					const size2 = String(entries().length);
					const selected = selectedKeys?.length ? new Set(selectedKeys) : void 0;
					for (const key of indexed) if ((asked.get(key) ?? registry.get(key)?.meta())?.index !== void 0) listing2[key] = selected?.has(key) ? `${size2}s` : size2;
					else indexed.delete(key);
				}
				if (selectedKeys) for (let index = 0; index < selectedKeys.length; index++) {
					const key = selectedKeys[index];
					if (typeof listing2[key] !== "string") listing2[key] = "s";
				}
				return listing2;
			}
			const listing = {};
			const seen = /* @__PURE__ */ new Set();
			let size;
			const shown2 = filtering2 && !keys ? new Set(composedEntries().map((entry) => entry.key)) : void 0;
			const add = (key, item, latest) => {
				if (seen.has(key)) return;
				seen.add(key);
				const registered = registry.get(key);
				const meta = latest ? item : registered?.meta() ?? item;
				let entry = (keys ? dataShows(key, keys) : !shown2 || shown2.has(key) || !registered?.el.isConnected && composedMatches(key, meta)) ? "" : "-";
				if (meta.index !== void 0) entry += size ??= entries().length;
				if (more) entry += more(key, meta.value);
				if (entry || hid.size && hid.delete(key) && typeof previous?.[key] !== "string") listing[key] = entry;
			};
			for (const [key, item] of asked) add(key, item, true);
			for (const [key, item] of known) add(key, item, false);
			const items = data()?.flat;
			if (items) for (let index = 0; index < items.length; index++) {
				const entry = items[index];
				add(entry.key, entry, false);
			}
			const emptyItems = emptySource()?.flat;
			if (emptyItems) for (let index = 0; index < emptyItems.length; index++) {
				const entry = emptyItems[index];
				add(entry.key, entry, false);
			}
			return listing;
		},
		listingInputs: () => [
			config.items() ? pinned.size : mountsVersion,
			config.items() ? 0 : labelsVersion,
			config.query(),
			config.filter(),
			config.items(),
			config.emptyItems?.(),
			config.showEmpty?.(),
			config.rank?.()
		],
		selectable(group) {
			const keys = [];
			for (const entry of entries()) {
				if (entry.pinned || entry.disabled) continue;
				if (group !== void 0 && (registry.get(entry.key)?.meta().group ?? entry.group) !== group) continue;
				keys.push(entry.key);
			}
			return keys;
		},
		count() {
			let count = 0;
			for (const entry of entries()) if (!entry.pinned) count++;
			return count;
		},
		groupMatches(group) {
			if (data() || !config.query().trim()) return true;
			return registry.list().some((registered) => registered.meta().group === group && composedMatches(registered.key, registered.meta()));
		},
		element: (key) => registry.get(key)?.el,
		labelsVersion: () => labelsVersion,
		remember(key, label, value, keywords) {
			const current = known.get(key);
			const words = current?.keywords;
			const sameText = current?.label === label && (!keywords || words?.length === keywords.length && keywords.every((word, index) => word === words[index]));
			if (current && sameText) {
				if (current.value !== value) known.set(key, {
					...current,
					value
				});
				return;
			}
			known.set(key, {
				...current,
				label,
				value,
				...keywords && { keywords }
			});
			labelsVersion++;
		}
	};
}
var emptyListing = Object.freeze({});
// node_modules/@ui-sdk/core/dist/foundation/lists/listbox.js
function textMatchesNeedle(text, needle, mode) {
	const haystack = foldText(text);
	return mode === "startsWith" ? haystack.startsWith(needle, leadingSpaces(haystack)) : haystack.includes(needle);
}
function itemMatchesNeedle(item, needle, mode) {
	if (textMatchesNeedle(item.label, needle, mode)) return true;
	const keywords = item.keywords;
	if (keywords) {
		for (let index = 0; index < keywords.length; index++) if (textMatchesNeedle(keywords[index], needle, mode)) return true;
	}
	return false;
}
function itemScore(item, query, filter) {
	if (filter === false || filter === void 0 || !query.trim()) return 1;
	if (typeof filter === "function") {
		const result = filter(item, query);
		return typeof result === "number" ? Math.max(0, result) : result ? 1 : 0;
	}
	const needle = foldText(query.trim());
	return !needle || itemMatchesNeedle(item, needle, filter) ? 1 : 0;
}
function itemMatches(item, query, filter) {
	return itemScore(item, query, filter) > 0;
}
function filterData(data, query, filter, { rank = false } = {}) {
	if (filter === false || filter === void 0) return data;
	const trimmed = query.trim();
	if (!trimmed) return data;
	if (rank) return rankData(data, query, trimmed, filter);
	const needle = typeof filter === "function" ? "" : foldText(trimmed);
	if (typeof filter !== "function" && !needle) return data;
	const matchesEntry = (entry) => {
		if (typeof filter === "function") {
			const result2 = filter(toListItem(entry), query);
			return typeof result2 === "number" ? result2 > 0 : !!result2;
		}
		return typeof entry === "string" ? textMatchesNeedle(entry, needle, filter) : itemMatchesNeedle(entry, needle, filter);
	};
	const result = [];
	let separator;
	const keep = (entry) => {
		if (separator && result.length) result.push(separator);
		separator = void 0;
		result.push(entry);
	};
	for (let index = 0; index < data.length; index++) {
		const entry = data[index];
		if (isSeparator(entry)) {
			separator = entry;
			continue;
		}
		if (isGroup(entry)) {
			const items = [];
			for (let childIndex = 0; childIndex < entry.items.length; childIndex++) {
				const child = entry.items[childIndex];
				if (matchesEntry(child)) items.push(child);
			}
			if (items.length) keep({
				...entry,
				items
			});
			continue;
		}
		if (matchesEntry(entry)) keep(entry);
	}
	return result;
}
var byScore = (a, b) => b.score - a.score;
function rankData(data, query, trimmed, filter) {
	const needle = typeof filter === "function" ? "" : foldText(trimmed);
	const scoreEntry = (entry) => {
		if (typeof filter === "function") {
			const result2 = filter(toListItem(entry), query);
			return typeof result2 === "number" ? Math.max(0, result2) : result2 ? 1 : 0;
		}
		if (!needle) return 1;
		return (typeof entry === "string" ? textMatchesNeedle(entry, needle, filter) : itemMatchesNeedle(entry, needle, filter)) ? 1 : 0;
	};
	const ranked = [];
	let ordered = true;
	let previousScore = 1e400;
	let separator;
	const keep = (entry, score) => {
		if (score > previousScore) ordered = false;
		previousScore = score;
		ranked.push({
			entry,
			score,
			separator: ranked.length ? separator : void 0
		});
		separator = void 0;
	};
	for (let index = 0; index < data.length; index++) {
		const entry = data[index];
		if (isSeparator(entry)) {
			separator = entry;
			continue;
		}
		if (isGroup(entry)) {
			const items = [];
			let groupOrdered = true;
			let groupPrevious = 1e400;
			for (let childIndex = 0; childIndex < entry.items.length; childIndex++) {
				const child = entry.items[childIndex];
				const score2 = scoreEntry(child);
				if (score2 > 0) {
					if (score2 > groupPrevious) groupOrdered = false;
					groupPrevious = score2;
					items.push({
						entry: child,
						score: score2
					});
				}
			}
			if (!items.length) continue;
			if (!groupOrdered) items.sort(byScore);
			const entries = [];
			for (let itemIndex = 0; itemIndex < items.length; itemIndex++) entries.push(items[itemIndex].entry);
			keep({
				...entry,
				items: entries
			}, items[0].score);
			continue;
		}
		const score = scoreEntry(entry);
		if (score > 0) keep(entry, score);
	}
	if (!ordered) {
		ranked.sort(byScore);
		const result2 = [];
		for (let index = 0; index < ranked.length; index++) result2.push(ranked[index].entry);
		return result2;
	}
	const result = [];
	for (let index = 0; index < ranked.length; index++) {
		const item = ranked[index];
		if (item.separator) result.push(item.separator);
		result.push(item.entry);
	}
	return result;
}
var filtering = {
	data: filterData,
	matches: itemMatches
};
function createFilteredListbox(config) {
	return createListboxEngine(config, filtering);
}
function filterAttribute(modes, fallback) {
	return (attribute) => {
		if (attribute === null) return;
		if (attribute === "false") return false;
		return modes.includes(attribute) ? attribute : fallback;
	};
}
function listStep(event, { apple }) {
	const { key } = event;
	if (key === "ArrowDown") return event.metaKey ? "last" : 1;
	if (key === "ArrowUp") return event.metaKey ? "first" : -1;
	if (key === "PageDown") return 10;
	if (key === "PageUp") return -10;
	const emacs = apple && event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
	if (emacs && key === "n") return 1;
	if (emacs && key === "p") return -1;
}
// node_modules/@ui-sdk/core/dist/foundation/lists/listbox-listing.js
var noListing = {};
function keepListing(store, listbox, selection) {
	let last;
	deriveState({ store }, ["listing"], (state) => {
		const inputs = [...listbox.listingInputs(), ...selection?.inputs() ?? []];
		if (!last || !sameValue(inputs, last.inputs)) {
			const next = listbox.listing(selection?.entry, selection?.selectedKeys?.(), state.listing);
			last = {
				inputs,
				listing: sameEntries(state.listing, next) ? state.listing : next
			};
		}
		return { listing: last.listing };
	}, { live: false });
}
function sameEntries(a, b) {
	for (const key in a) if (a[key] !== b[key]) return false;
	for (const key in b) if (typeof a[key] !== "string") return false;
	return true;
}
// node_modules/@ui-sdk/core/dist/foundation/lists/listbox-parts.js
var noItems = [];
var listStepKeys = [
	"ArrowDown",
	"ArrowUp",
	"PageDown",
	"PageUp",
	"ctrl+n",
	"ctrl+p"
];
var isLocked = (state) => isDisabled(state) || state.readOnly;
var formAttrs = (state) => ({
	"data-disabled": isDisabled(state) ? "" : void 0,
	"data-readonly": state.readOnly ? "" : void 0,
	"data-required": state.required ? "" : void 0
});
function stashContent(el, shown, subscribe) {
	const stash = el.ownerDocument.createDocumentFragment();
	const write = () => {
		if (shown() && stash.childNodes.length) el.append(stash);
		else if (!shown() && el.childNodes.length) stash.append(...Array.from(el.childNodes));
	};
	write();
	const unsubscribe = subscribe(write);
	return () => {
		unsubscribe();
		if (stash.childNodes.length) el.append(stash);
	};
}
function warnIfUnnamed(el, message, from, named = () => false) {
	if (!isBrowser) return;
	setTimeout(() => {
		if (!el.isConnected || named() || el.getAttribute("aria-labelledby") || el.getAttribute("aria-label") || labelsOf(el).length) return;
		warn(message, from);
	}, 300);
}
function positionAttrs(index, listbox) {
	if (index === void 0) return {};
	return {
		"aria-posinset": String(index + 1),
		"aria-setsize": String(listbox.entries().length)
	};
}
function registerItem(el, { api, key, props }) {
	return api.internal.listbox.register(key, el, () => {
		const latest = api.internal.itemProps(key) ?? props;
		return {
			value: latest.value,
			label: latest.label,
			keywords: latest.keywords,
			disabled: latest.disabled,
			group: latest.group,
			index: latest.index
		};
	});
}
function bindItem(el, { api, key, props }) {
	const unregister = registerItem(el, {
		api,
		key,
		props
	});
	if (api.internal.selection.isSelected(key, props.value)) api.internal.selection.queueLabels();
	return unregister;
}
function optionGroupPart() {
	return {
		props: { id: "id" },
		role: "group",
		attrs: (state, { id, key, api }) => ({
			"aria-labelledby": groupLabelledBy(state, id, key),
			hidden: api.internal.listbox.groupMatches(key) ? void 0 : ""
		})
	};
}
var groupLabelledBy = (state, id, group) => state.groupLabels.includes(group) ? `${id}-group-${idPart(group)}` : void 0;
function optionSeparatorPart() {
	return {
		role: "none",
		attrs: (state, { api }) => ({
			"aria-hidden": "true",
			hidden: api.internal.filterQuery() && !state.items ? "" : void 0
		})
	};
}
function emptyPart() {
	const isEmpty = (state, api) => api.internal.isEmpty(state);
	return {
		props: { stash: "boolean" },
		state: (state, { api }) => ({
			loading: state.status === "loading",
			empty: isEmpty(state, api),
			query: state.query
		}),
		role: "status",
		attrs: (state, { api }) => ({
			"aria-live": "polite",
			"aria-atomic": "true",
			"data-empty": isEmpty(state, api) ? "" : void 0,
			"data-loading": state.status === "loading" ? "" : void 0
		}),
		bind(el, { api, store, props }) {
			if (props.stash) return stashContent(el, () => isEmpty(store.get(), api), store.subscribe);
		}
	};
}
function statusPart() {
	return {
		state: (state, { api }) => ({
			status: state.status,
			loading: state.status === "loading",
			count: api.internal.itemCount()
		}),
		role: "status",
		attrs: (state) => ({
			"aria-live": "polite",
			"aria-atomic": "true",
			"data-loading": state.status === "loading" ? "" : void 0
		})
	};
}
function rootPart({ focusOnSelfClick }) {
	return {
		attrs: (state) => ({
			...formAttrs(state),
			...openAttrs(state.open)
		}),
		bind: (el, context) => bindFormRoot(el, context, { focusOnSelfClick })
	};
}
function bindFormRoot(el, { api, store }, { focusOnSelfClick }) {
	const { selection } = api.internal;
	const unbind = bindInternals(el, {
		value: () => {
			const keys = selection.keys();
			return store.get().multiple ? keys : keys[0] ?? null;
		},
		name: () => store.get().name,
		state: () => JSON.stringify(selection.keys()),
		restore: api.internal.restore,
		valueMissing: () => store.get().required && selection.keys().length === 0,
		message: () => valueMissingMessage("select"),
		anchor: api.internal.controlElement,
		focus: api.focus,
		reset: api.internal.reset,
		disabled: api.internal.setFormDisabled,
		subscribe: store.subscribe
	});
	let unname = () => {};
	queueMicrotask(() => {
		const control = api.internal.controlElement();
		if (control) unname = nameFromLabels(el, control);
	});
	const onClick = (event) => {
		if (event.target === el) api.focus();
	};
	if (focusOnSelfClick) el.addEventListener("click", onClick);
	return () => {
		unbind();
		unname();
		el.removeEventListener("click", onClick);
	};
}
function hiddenInputPart(slot) {
	return {
		attrs: (state, { id, api }) => {
			const keys = api.internal.selection.keysOf(state.value);
			return {
				id: `${id}-${slot}`,
				name: state.multiple ? void 0 : state.name,
				value: state.multiple ? keys.join(",") : keys[0] ?? "",
				form: state.form,
				autocomplete: state.autoComplete,
				required: state.required ? "" : void 0,
				disabled: state.disabled ? "" : void 0,
				"aria-hidden": "true",
				tabindex: "-1",
				style: hiddenInputStyle
			};
		},
		bind: (el, { api, store }) => bindValueInput(el, {
			value: () => {
				const keys = api.internal.selection.keys();
				return store.get().multiple ? keys.join(",") : keys[0] ?? "";
			},
			subscribe: store.subscribe,
			focus: api.focus,
			autofill: api.internal.autofill,
			reset: api.internal.reset,
			disabled: api.internal.setFormDisabled
		})
	};
}
function valueInputPart() {
	return {
		props: { value: "string" },
		attrs: (state, { props }) => ({
			type: "hidden",
			name: state.name,
			value: props.value,
			form: state.form,
			disabled: isDisabled(state) ? "" : void 0
		})
	};
}
function itemIndicatorPart() {
	return {
		props: {
			item: {
				kind: "string",
				from: "item.value",
				required: true
			},
			keepMounted: "boolean",
			id: "id"
		},
		present: (state, { props, api }) => !!props.keepMounted || api.internal.selection.isSelected(props.item),
		state: (state, { props, api }) => ({ selected: api.internal.selection.isSelected(props.item) }),
		attrs: (state, { props, api }) => ({
			"aria-hidden": "true",
			"data-selected": api.internal.selection.isSelected(props.item) ? "" : void 0
		}),
		bind: (el, { api, props }) => api.internal.selection.isSelected(props.item) ? animateEntering(el) : void 0
	};
}
function groupLabelPart() {
	return {
		props: {
			id: {
				kind: "string",
				from: "group.id",
				required: true
			},
			group: {
				kind: "string",
				from: "group.id",
				required: true
			}
		},
		attrs: (state, { id, props }) => ({ id: `${id}-group-${idPart(props.group)}` }),
		bind: (el, { store, props }) => keyWhileBound(store, "groupLabels", props.group)
	};
}
function arrowPart() {
	return {
		state: (state) => ({ open: state.open }),
		attrs: (state) => ({
			"aria-hidden": "true",
			...openAttrs(state.open)
		}),
		bind(_, { api }) {
			api.internal.popup.checkPlacement();
		}
	};
}
// node_modules/@ui-sdk/core/dist/foundation/lists/listbox-search.js
function describeList(change) {
	if (change.type === "removed") return `${change.label} removed`;
	if (change.loading) return "Loading";
	if (!change.count) return "No results";
	return change.count === 1 ? "1 result" : `${change.count} results`;
}
function matchMode(filter) {
	return filter === "contains" || filter === "startsWith" || filter === "fuzzy" ? filter : void 0;
}
var unmatched = (text) => ({
	segments: [{
		text,
		match: false
	}],
	matched: false
});
function itemTextPart() {
	const memo = /* @__PURE__ */ new WeakMap();
	const stateOf = (api, key, text) => {
		const { matchQuery, matchMode: mode } = api.internal;
		const query = mode() ? matchQuery() : "";
		let cache = memo.get(api);
		if (!cache) memo.set(api, cache = /* @__PURE__ */ new Map());
		const last = cache.get(key);
		if (last && last.text === text && last.query === query) return last.state;
		const ranges = query.trim() ? matchRanges(text, query, mode()) : [];
		const state = ranges.length ? {
			segments: matchSegments(text, ranges),
			matched: true
		} : last && !last.state.matched && last.text === text ? last.state : unmatched(text);
		cache.set(key, {
			text,
			query,
			state
		});
		return state;
	};
	return {
		props: {
			text: "string",
			write: "boolean",
			id: "id"
		},
		state: (state, { api, key, props }) => stateOf(api, key, props.text),
		attrs: (state, { api, key, props }) => ({ "data-matched": stateOf(api, key, props.text).matched ? "" : void 0 }),
		bind(el, { api, key, props, store }) {
			if (!props.write) return;
			let written;
			const write = () => {
				const next = stateOf(api, key, props.text);
				if (next === written) return;
				written = next;
				el.replaceChildren(...next.segments.map(({ text, match }) => {
					if (!match) return text;
					const mark = el.ownerDocument.createElement("mark");
					mark.textContent = text;
					return mark;
				}));
			};
			write();
			const unsubscribe = store.subscribe(write);
			return () => {
				unsubscribe();
				el.textContent = props.text;
			};
		}
	};
}
var opensIntoList = (event) => !!event && trusted(event) && sourceOf(event) === "virtual";
var ANNOUNCE_DELAY = 500;
function announceResults({ store, query, count, loading, shown, silent, empty, announcement }) {
	let timer;
	let previousQuery = query();
	let previousLoading = loading();
	let waiting = false;
	const say = () => {
		timer = void 0;
		if (!shown() || silent() || !query().trim()) return;
		const change = {
			type: "results",
			count: count(),
			query: query(),
			loading: loading()
		};
		if (!change.count && !change.loading && empty()) {
			waiting = false;
			return;
		}
		const message = (announcement() ?? describeList)(change);
		if (message) announce(message);
		waiting = change.loading;
	};
	store.subscribe(() => {
		const next = query();
		const nowLoading = loading();
		const typed = next !== previousQuery;
		const arrived = previousLoading && !nowLoading && waiting;
		previousQuery = next;
		previousLoading = nowLoading;
		if (!typed && !arrived) return;
		clearTimeout(timer);
		timer = setTimeout(say, ANNOUNCE_DELAY);
	});
}
function createLoadMore({ count, status, onLoadMore }) {
	let requestedAt = -1;
	function reached() {
		const load = onLoadMore();
		const current = status();
		if (!load || current === "loading") return;
		if (count() === requestedAt && current !== "error") return;
		requestedAt = count();
		load();
	}
	function bind(el) {
		const onScroll = (event) => {
			const target = event.target;
			if (!(target instanceof HTMLElement)) return;
			if (target.scrollTop + target.clientHeight >= target.scrollHeight - 40) reached();
		};
		el.addEventListener("scroll", onScroll, {
			capture: true,
			passive: true
		});
		return () => el.removeEventListener("scroll", onScroll, { capture: true });
	}
	return {
		reached,
		bind
	};
}
// node_modules/@ui-sdk/core/dist/foundation/lists/composition.js
var hangul = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/;
function composingInput(store, event, filterText) {
	const composing = !!event && isComposing(event) && !isAndroid() && !hangul.test(event.data ?? "");
	const held = store.get().composingFrom !== null;
	if (composing && !held) store.set({ composingFrom: filterText() });
	else if (!composing && held) store.set({ composingFrom: null });
	return composing;
}
function endComposition(context, store, key, value, event) {
	if (store.get().composingFrom === null) return;
	store.set({ composingFrom: null });
	const details = createDetails({
		reason: "input-change",
		event,
		composing: false
	}, changeSource("input-change", event));
	log(context, key, value, details);
	const callback = context.options()[callbackName(key, "Change")];
	if (typeof callback === "function") callback(value, details);
	watchers.change?.(context.id, key, value, details, value);
}
// node_modules/@ui-sdk/core/dist/foundation/focus/press-keeps-focus.js
var fields = "input, textarea, select, [contenteditable]:not([contenteditable=\"false\"])";
function holdFocus(event, { el }) {
	const field = event.target.closest(fields);
	if (field && !field.contains(el ?? null)) return;
	event.preventDefault();
}
var pressKeepsFocus = {
	pointerdown: holdFocus,
	mousedown: holdFocus
};
export { listStep as A, registerItem as C, warnIfUnnamed as D, valueInputPart as E, filterAttribute as M, revealInList as N, keepListing as O, orientationOf as P, positionAttrs as S, statusPart as T, itemIndicatorPart as _, announceResults as a, optionGroupPart as b, matchMode as c, bindItem as d, emptyPart as f, isLocked as g, hiddenInputPart as h, endComposition as i, createFilteredListbox as j, noListing as k, opensIntoList as l, groupLabelPart as m, pressKeepsFocus as n, createLoadMore as o, formAttrs as p, composingInput as r, itemTextPart as s, holdFocus as t, arrowPart as u, listStepKeys as v, rootPart as w, optionSeparatorPart as x, noItems as y };
