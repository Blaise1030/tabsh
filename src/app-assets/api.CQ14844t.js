const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/announce.CkF3AYww.js","_astro/announce.B_Sop5rY.js","_astro/pane.DIvIRIYG.js","_astro/web.dev.Cycj7s1z.js","_astro/solid.dev.0vK90Kku.js","_astro/sync-signal.D-_mCEbV.js","_astro/dom.EYV9LJ-C.js","_astro/dist.CiO0AQI-.js","_astro/dist.2opGZ206.js","_astro/preload-helper.ClfaHOv8.js"])))=>i.map(i=>d[i]);
import { A as onCleanup, C as $PROXY, D as isStatic, J as untrack, O as merge$2, S as useContext, U as getOwner, V as flush, _ as createUniqueId, a as Show, b as isHydrating, c as createComponent, d as createMemo, f as createProjection, h as createSignal, j as onSettled, k as omit, l as createContext, m as createRoot, q as runWithOwner, s as children, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { E as template, d as getNextElement, f as getNextMarker, i as SVGElements, l as dynamic, m as insert, n as MathMLElements, v as render, w as spread, x as setAttribute, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { r as on, s as enforceHidden, t as isComposing } from "./events.Dp1GUFqR.js";
// node_modules/@ui-sdk/core/dist/foundation/kernel/order.js
var following = 4;
var isAfter = (node, later) => !!(node.compareDocumentPosition(later) & following);
var documentOrder = (a, b) => isAfter(a, b) ? -1 : 1;
var walkFrom = 16;
var walkPerEntry = 32;
function inDocumentOrder(entries) {
	const count = entries.length;
	if (count <= 1) return entries;
	const firstParent = entries[0].el.parentNode;
	if (firstParent) {
		let sameParent = true;
		let contiguous = true;
		for (let index = 1; index < count; index++) {
			const el = entries[index].el;
			if (el.parentNode !== firstParent) {
				sameParent = false;
				break;
			}
			if (contiguous && entries[index - 1].el.nextElementSibling !== el) contiguous = false;
		}
		if (sameParent) {
			if (contiguous) return entries;
			if ("firstElementChild" in firstParent) {
				const byElement = /* @__PURE__ */ new Map();
				for (let index = 0; index < count; index++) byElement.set(entries[index].el, entries[index]);
				const sorted = [];
				let budget = count * walkPerEntry;
				for (let child = firstParent.firstElementChild; child && budget--; child = child.nextElementSibling) {
					const entry = byElement.get(child);
					if (entry && sorted.push(entry) === count) return sorted;
				}
			}
		}
	}
	let container = count < walkFrom ? null : firstParent;
	while (container) {
		let containsAll = true;
		for (let index = 0; index < count; index++) if (!container.contains(entries[index].el)) {
			containsAll = false;
			break;
		}
		if (containsAll) break;
		container = container.parentNode;
	}
	if (container) {
		const byElement = /* @__PURE__ */ new Map();
		for (let index = 0; index < count; index++) byElement.set(entries[index].el, entries[index]);
		const sorted = [];
		const walker = entries[0].el.ownerDocument.createTreeWalker(container, 1);
		let budget = count * walkPerEntry;
		for (let node = container; node && budget--; node = walker.nextNode()) {
			const entry = byElement.get(node);
			if (entry && sorted.push(entry) === count) return sorted;
		}
	}
	return entries.sort((a, b) => documentOrder(a.el, b.el));
}
function createOrder() {
	const entries = /* @__PURE__ */ new Map();
	let order;
	let joined = [];
	let left = false;
	let moves;
	const watched = /* @__PURE__ */ new Set();
	const current = (entry) => entries.get(entry.key) === entry;
	function watch(added, list) {
		moves ??= new MutationObserver(() => order = void 0);
		const last = list[list.length - 1]?.el;
		for (const { el } of added) for (let node = el.parentNode; node && !watched.has(node); node = node.parentNode) {
			watched.add(node);
			moves.observe(node, { childList: true });
			if (node.contains(last)) break;
		}
	}
	function sorted() {
		const connected = [];
		for (const entry of entries.values()) if (entry.el.isConnected) connected.push(entry);
		const list = inDocumentOrder(connected);
		if (list.length < entries.size) return list;
		if (typeof MutationObserver !== "undefined") {
			moves?.disconnect();
			watched.clear();
			watch(list, list);
		}
		return order = list;
	}
	function updated(kept) {
		const added = joined.filter(current);
		if (added.some((entry) => !entry.el.isConnected)) return;
		const list = kept.filter(current);
		if (added.length * Math.log2(list.length + 2) > list.length) return;
		for (const entry of added) {
			let low = 0;
			let high = list.length;
			while (low < high) {
				const middle = low + high >> 1;
				if (isAfter(list[middle].el, entry.el)) low = middle + 1;
				else high = middle;
			}
			list.splice(low, 0, entry);
		}
		if (moves) watch(added, list);
		return list;
	}
	return {
		/** The entries in the page, in document order. Shared until one is added, removed or moved. */
		list() {
			if (moves?.takeRecords().length) order = void 0;
			if (order && (joined.length || left)) order = updated(order);
			joined = [];
			left = false;
			return order ?? sorted();
		},
		/** Adds an entry, or replaces the one with its key. Returns its removal. */
		add(entry) {
			if (order && entries.has(entry.key)) left = true;
			entries.set(entry.key, entry);
			if (order) joined.push(entry);
			return () => {
				if (!current(entry)) return;
				entries.delete(entry.key);
				left = true;
				if (!entries.size) {
					moves?.disconnect();
					watched.clear();
					order = void 0;
				}
			};
		},
		get: (key) => entries.get(key),
		size: () => entries.size
	};
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/trusted.js
var trusted = (event) => event.isTrusted;
// node_modules/@ui-sdk/core/dist/foundation/forms/value.js
var watchers$1 = /* @__PURE__ */ new WeakMap();
function prototypeValue(el) {
	return Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value");
}
function pageDocument(el) {
	const doc = el.ownerDocument;
	return doc.defaultView ? doc : globalThis.document ?? doc;
}
function afterReset(event, run) {
	setTimeout(() => {
		if (!event.defaultPrevented) run();
	});
}
var scriptWrites = /* @__PURE__ */ new Set();
function writingFromScript(el) {
	for (let node = el; node; node = node.parentElement) if (scriptWrites.has(node)) return true;
	return false;
}
function writeValue(el, value, options) {
	if (options?.asUser && !writingFromScript(el)) {
		prototypeValue(el).set.call(el, value);
		el.dispatchEvent(new Event("input", {
			bubbles: true,
			composed: true
		}));
	} else if (el.value !== value) el.value = value;
}
function notify(el, source) {
	watchers$1.get(el)?.forEach((listener) => listener(source));
}
function watchValue(el, listener) {
	let listeners = watchers$1.get(el);
	if (!listeners) {
		listeners = /* @__PURE__ */ new Set();
		watchers$1.set(el, listeners);
		intercept(el);
	}
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
		if (listeners.size) return;
		watchers$1.delete(el);
		release$3(el);
	};
}
var restores = /* @__PURE__ */ new WeakMap();
var wrapped = /* @__PURE__ */ new WeakMap();
function intercept(el) {
	let layer = wrapped.get(el);
	if (!layer || !Object.getOwnPropertyDescriptor(el, "value")) {
		const own = Object.getOwnPropertyDescriptor(el, "value");
		const base = own ?? prototypeValue(el);
		const wrapper2 = {
			configurable: true,
			enumerable: base.enumerable,
			get() {
				return base.get.call(el);
			},
			set(value) {
				base.set.call(el, value);
				notify(el, "write");
			}
		};
		Object.defineProperty(el, "value", wrapper2);
		layer = {
			wrapper: wrapper2,
			unwrap: () => {
				if (own) Object.defineProperty(el, "value", own);
				else delete el.value;
			}
		};
		wrapped.set(el, layer);
	}
	const { wrapper, unwrap } = layer;
	const onInput = () => notify(el, "input");
	const onReset = (event) => {
		if (event.target === el.form) afterReset(event, () => notify(el, "reset"));
	};
	const doc = pageDocument(el);
	el.addEventListener("input", onInput);
	doc.addEventListener("reset", onReset, true);
	restores.set(el, () => {
		el.removeEventListener("input", onInput);
		doc.removeEventListener("reset", onReset, true);
		if (Object.getOwnPropertyDescriptor(el, "value")?.set === wrapper.set) {
			unwrap();
			wrapped.delete(el);
		}
	});
}
function release$3(el) {
	restores.get(el)?.();
	restores.delete(el);
}
function keepsValueOnReset(value, defaultValue) {
	return value !== void 0 && defaultValue === void 0;
}
// node_modules/@ui-sdk/core/dist/foundation/forms/form.js
var internalsOf = /* @__PURE__ */ new WeakMap();
function formInternals(el) {
	return el ? internalsOf.get(el)?.internals : void 0;
}
var messages = /* @__PURE__ */ new Map();
function valueMissingMessage(type) {
	if (typeof document === "undefined") return "";
	if (!messages.has(type)) {
		const control = type === "select" ? document.createElement("select") : Object.assign(document.createElement("input"), { type });
		control.name = "message";
		control.required = true;
		messages.set(type, control.validationMessage);
	}
	return messages.get(type);
}
var blocksImplicitSubmission = /* @__PURE__ */ new Set([
	"text",
	"search",
	"url",
	"tel",
	"email",
	"password",
	"date",
	"month",
	"week",
	"time",
	"datetime-local",
	"number"
]);
var segments = /* @__PURE__ */ new WeakSet();
var defaultButton = (form) => Array.from(form.getRootNode().querySelectorAll("button, input[type=submit], input[type=image]")).find((el) => el.form === form && (el.type === "submit" || el.type === "image"));
var blocking = (elements) => elements.filter((el) => el instanceof HTMLInputElement && blocksImplicitSubmission.has(el.type));
function submitImplicitly(form) {
	if (!form) return;
	const button = defaultButton(form);
	if (button) {
		if (!button.disabled) button.click();
		return;
	}
	if (blocking(Array.from(form.elements)).filter((el) => !segments.has(el)).length <= 1) form.requestSubmit();
}
function dispatchChange(el, types = ["input", "change"]) {
	if (!el || writingFromScript(el)) return;
	queueMicrotask(() => {
		if (!el.isConnected) return;
		if (types.includes("input")) el.dispatchEvent(new Event("input", {
			bubbles: true,
			composed: true
		}));
		if (types.includes("change")) el.dispatchEvent(new Event("change", { bubbles: true }));
	});
}
var hiddenInputStyle = "position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;opacity:0;pointer-events:none";
var documentResets = /* @__PURE__ */ new WeakMap();
function watchDocumentReset(input, run) {
	const doc = pageDocument(input);
	let watcher = documentResets.get(doc);
	if (!watcher) {
		const entries = /* @__PURE__ */ new Set();
		const listen = (event) => {
			for (const entry2 of entries) if (event.target === entry2.input.form) afterReset(event, entry2.run);
		};
		doc.addEventListener("reset", listen, true);
		watcher = {
			entries,
			listen
		};
		documentResets.set(doc, watcher);
	}
	const entry = {
		input,
		run
	};
	watcher.entries.add(entry);
	return () => {
		watcher.entries.delete(entry);
		if (!watcher.entries.size) {
			doc.removeEventListener("reset", watcher.listen, true);
			documentResets.delete(doc);
		}
	};
}
function associate(input, options) {
	const unwatchReset = watchDocumentReset(input, () => {
		options.reset();
		options.write();
	});
	const onFocus = () => options.focus();
	input.addEventListener("focus", onFocus);
	const unwatchFieldsets = watchFieldsets(input, options.disabled);
	return () => {
		unwatchReset();
		input.removeEventListener("focus", onFocus);
		unwatchFieldsets();
	};
}
var moves = /* @__PURE__ */ new WeakMap();
function watchFieldsets(el, onChange) {
	let disabled;
	let observer;
	let active = true;
	const check = () => {
		let lastFieldset = null;
		let now = false;
		for (let node = el.parentElement; node; node = node.parentElement) if (node instanceof HTMLFieldSetElement) {
			lastFieldset = node;
			if (!now && node.disabled) {
				if (!node.querySelector(":scope > legend")?.contains(el)) now = true;
			}
		}
		if (lastFieldset && typeof MutationObserver !== "undefined") {
			observer ??= new MutationObserver(check);
			observer.disconnect();
			for (let node = el.parentElement; node; node = node.parentElement) {
				observer.observe(node, {
					childList: true,
					attributeFilter: ["disabled"]
				});
				if (node === lastFieldset) break;
			}
		} else observer?.disconnect();
		if (now !== disabled) onChange(disabled = now);
	};
	const watch = () => {
		if (!active) return;
		check();
		moves.set(el, check);
	};
	if (el.isConnected) watch();
	else queueMicrotask(watch);
	return () => {
		active = false;
		observer?.disconnect();
		moves.delete(el);
	};
}
var isDisabled = (state) => state.disabled || state.formDisabled;
var watchFormDisabled = (el, store) => watchFieldsets(el, (formDisabled) => store.set({ formDisabled }));
function bindHiddenInput(input, options) {
	const write = () => {
		const checked = options.checked();
		if (input.checked !== checked) input.checked = checked;
		const indeterminate = options.indeterminate?.() ?? false;
		if (input.indeterminate !== indeterminate) input.indeterminate = indeterminate;
	};
	write();
	const cleanups = [options.subscribe(write), associate(input, {
		...options,
		write
	})];
	const onClick = (event) => {
		const control = options.control?.();
		if (!control || isLabelable(control)) return;
		event.preventDefault();
		options.focus();
		options.activate?.(event);
	};
	input.addEventListener("click", onClick);
	cleanups.push(() => input.removeEventListener("click", onClick));
	queueMicrotask(() => {
		const control = options.control?.();
		if (control && !isLabelable(control)) cleanups.push(labelledBy(control, () => labelsOf(input)));
	});
	return () => cleanups.forEach((cleanup) => cleanup());
}
function bindValueInput(input, options) {
	const write = () => writeValue(input, options.value());
	write();
	const onChange = (event) => {
		if (!trusted(event) || input.value === options.value()) return;
		options.autofill?.(input.value);
		write();
	};
	input.addEventListener("change", onChange);
	const cleanups = [
		options.subscribe(write),
		associate(input, {
			...options,
			write
		}),
		() => input.removeEventListener("change", onChange)
	];
	return () => cleanups.forEach((cleanup) => cleanup());
}
function bindInternals(el, options) {
	const attached = internalsOf.get(el);
	return attached ? attached.bind(el, attached.internals, options) : () => {};
}
var labelCount = globalThis[/* @__PURE__ */ Symbol.for("ui-sdk.label-ids@1")] ??= { count: 0 };
function isLabelable(el) {
	return el instanceof HTMLButtonElement || el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement || el instanceof HTMLMeterElement || el instanceof HTMLOutputElement || el instanceof HTMLProgressElement || internalsOf.has(el);
}
function nameFromLabels(el, target = el) {
	return formInternals(el) ? labelledBy(target, () => labelsOf(el), el) : () => {};
}
function labelsOf(el) {
	const labels = [];
	const around = el.closest("label");
	if (around?.control === el) labels.push(around);
	if (el.id) el.getRootNode().querySelectorAll(`label[for="${CSS.escape(el.id)}"]`).forEach((label) => {
		if (label !== around && label.control === el) labels.push(label);
	});
	return labels.sort(documentOrder);
}
function labelledBy(el, findLabels, watch = el) {
	let written;
	const update = () => {
		const current = el.getAttribute("aria-labelledby");
		if (current !== null && current !== written) return;
		if (el.hasAttribute("aria-label")) {
			if (written !== void 0) el.removeAttribute("aria-labelledby");
			written = void 0;
			return;
		}
		const labels = findLabels();
		for (const label of labels) if (!label.id) label.id = `ui-sdk-native-label-${++labelCount.count}`;
		const ids = labels.map((label) => label.id).join(" ");
		if (!ids) {
			if (written !== void 0) el.removeAttribute("aria-labelledby");
			written = void 0;
			return;
		}
		written = ids;
		if (current !== ids) el.setAttribute("aria-labelledby", ids);
	};
	queueMicrotask(update);
	watch.addEventListener("focusin", update);
	return () => watch.removeEventListener("focusin", update);
}
function takeTypedText(input, shown, take) {
	const typed = () => input.value !== input.defaultValue && !shown().includes(input.value);
	if (typed()) {
		take();
		return;
	}
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/option-names.js
var capitalized = (key) => `${key[0].toUpperCase()}${key.slice(1)}`;
var callbackName = (key, kind) => `on${capitalized(key)}${kind}`;
var defaultName = (key) => `default${capitalized(key)}`;
// node_modules/@ui-sdk/core/dist/foundation/kernel/roles.js
var roles = [
	"alert",
	"alertdialog",
	"application",
	"article",
	"banner",
	"blockquote",
	"button",
	"caption",
	"cell",
	"checkbox",
	"code",
	"columnheader",
	"combobox",
	"complementary",
	"contentinfo",
	"definition",
	"deletion",
	"dialog",
	"document",
	"emphasis",
	"feed",
	"figure",
	"form",
	"generic",
	"grid",
	"gridcell",
	"group",
	"heading",
	"img",
	"insertion",
	"link",
	"list",
	"listbox",
	"listitem",
	"log",
	"main",
	"marquee",
	"math",
	"menu",
	"menubar",
	"menuitem",
	"menuitemcheckbox",
	"menuitemradio",
	"meter",
	"navigation",
	"none",
	"note",
	"option",
	"paragraph",
	"presentation",
	"progressbar",
	"radio",
	"radiogroup",
	"region",
	"row",
	"rowgroup",
	"rowheader",
	"scrollbar",
	"search",
	"searchbox",
	"separator",
	"slider",
	"spinbutton",
	"status",
	"strong",
	"subscript",
	"superscript",
	"switch",
	"tab",
	"table",
	"tablist",
	"tabpanel",
	"term",
	"textbox",
	"time",
	"timer",
	"toolbar",
	"tooltip",
	"tree",
	"treegrid",
	"treeitem"
];
var focusableRoles = [
	"button",
	"checkbox",
	"combobox",
	"gridcell",
	"link",
	"menuitem",
	"menuitemcheckbox",
	"menuitemradio",
	"option",
	"radio",
	"searchbox",
	"slider",
	"spinbutton",
	"switch",
	"tab",
	"textbox",
	"treeitem"
];
var pressableRoles = [
	"button",
	"checkbox",
	"link",
	"menuitem",
	"menuitemcheckbox",
	"menuitemradio",
	"option",
	"radio",
	"switch",
	"tab",
	"treeitem"
];
var keyedRoles = [
	"combobox",
	"grid",
	"listbox",
	"menu",
	"menubar",
	"radiogroup",
	"slider",
	"spinbutton",
	"tablist",
	"toolbar",
	"tree",
	"treegrid"
];
var ariaSupport = {
	"aria-activedescendant": [
		"application",
		"combobox",
		"grid",
		"group",
		"listbox",
		"menu",
		"menubar",
		"radiogroup",
		"row",
		"searchbox",
		"spinbutton",
		"tablist",
		"textbox",
		"toolbar",
		"tree",
		"treegrid"
	],
	"aria-autocomplete": [
		"combobox",
		"searchbox",
		"textbox"
	],
	"aria-checked": [
		"checkbox",
		"menuitemcheckbox",
		"menuitemradio",
		"option",
		"radio",
		"switch",
		"treeitem"
	],
	"aria-colcount": [
		"grid",
		"table",
		"treegrid"
	],
	"aria-colindex": [
		"cell",
		"columnheader",
		"gridcell",
		"row",
		"rowheader"
	],
	"aria-colspan": [
		"cell",
		"columnheader",
		"gridcell",
		"rowheader"
	],
	"aria-expanded": [
		"application",
		"button",
		"checkbox",
		"columnheader",
		"combobox",
		"gridcell",
		"link",
		"listbox",
		"menuitem",
		"menuitemcheckbox",
		"menuitemradio",
		"row",
		"rowheader",
		"switch",
		"tab",
		"treeitem"
	],
	"aria-level": [
		"heading",
		"listitem",
		"row",
		"treeitem"
	],
	"aria-modal": ["alertdialog", "dialog"],
	"aria-multiline": ["searchbox", "textbox"],
	"aria-multiselectable": [
		"grid",
		"listbox",
		"tablist",
		"tree",
		"treegrid"
	],
	"aria-orientation": [
		"listbox",
		"menu",
		"menubar",
		"radiogroup",
		"scrollbar",
		"separator",
		"slider",
		"tablist",
		"toolbar",
		"tree",
		"treegrid"
	],
	"aria-placeholder": ["searchbox", "textbox"],
	"aria-posinset": [
		"article",
		"listitem",
		"menuitem",
		"menuitemcheckbox",
		"menuitemradio",
		"option",
		"radio",
		"row",
		"tab",
		"treeitem"
	],
	"aria-pressed": ["button"],
	"aria-readonly": [
		"checkbox",
		"columnheader",
		"combobox",
		"grid",
		"gridcell",
		"listbox",
		"menuitemcheckbox",
		"menuitemradio",
		"radiogroup",
		"rowheader",
		"searchbox",
		"slider",
		"spinbutton",
		"switch",
		"textbox"
	],
	"aria-required": [
		"checkbox",
		"columnheader",
		"combobox",
		"gridcell",
		"listbox",
		"radiogroup",
		"rowheader",
		"searchbox",
		"spinbutton",
		"switch",
		"textbox",
		"tree",
		"treegrid"
	],
	"aria-rowcount": [
		"grid",
		"table",
		"treegrid"
	],
	"aria-rowindex": [
		"cell",
		"columnheader",
		"gridcell",
		"row",
		"rowheader"
	],
	"aria-rowspan": [
		"cell",
		"columnheader",
		"gridcell",
		"rowheader"
	],
	"aria-selected": [
		"columnheader",
		"gridcell",
		"option",
		"row",
		"rowheader",
		"tab",
		"treeitem"
	],
	"aria-setsize": [
		"article",
		"listitem",
		"menuitem",
		"menuitemcheckbox",
		"menuitemradio",
		"option",
		"radio",
		"row",
		"tab",
		"treeitem"
	],
	"aria-sort": ["columnheader", "rowheader"],
	"aria-valuemax": [
		"meter",
		"progressbar",
		"scrollbar",
		"separator",
		"slider",
		"spinbutton"
	],
	"aria-valuemin": [
		"meter",
		"progressbar",
		"scrollbar",
		"separator",
		"slider",
		"spinbutton"
	],
	"aria-valuenow": [
		"meter",
		"progressbar",
		"scrollbar",
		"separator",
		"slider",
		"spinbutton"
	],
	"aria-valuetext": [
		"meter",
		"progressbar",
		"scrollbar",
		"separator",
		"slider",
		"spinbutton"
	]
};
var namelessRoles = [
	"caption",
	"code",
	"deletion",
	"emphasis",
	"generic",
	"insertion",
	"none",
	"paragraph",
	"presentation",
	"strong",
	"subscript",
	"superscript"
];
var requiredStates = {
	checkbox: ["aria-checked"],
	combobox: ["aria-expanded"],
	menuitemcheckbox: ["aria-checked"],
	menuitemradio: ["aria-checked"],
	meter: ["aria-valuenow"],
	option: ["aria-selected"],
	radio: ["aria-checked"],
	slider: ["aria-valuenow"],
	switch: ["aria-checked"],
	tab: ["aria-selected"]
};
var focusable = new Set(focusableRoles);
var pressable = new Set(pressableRoles);
var keyed = new Set(keyedRoles);
function unmetNeeds(role, slot) {
	const unmet = [];
	if (focusable.has(role) && !slot.focus) unmet.push("focus");
	if (pressable.has(role) && !slot.press) unmet.push("press");
	if (keyed.has(role) && !slot.keys) unmet.push("keys");
	if ((Array.isArray(slot.keys) || typeof slot.keys === "function") && !slot.on?.keydown) unmet.push("keydown");
	return unmet;
}
var knownRoles = new Set(roles);
var naming = ["aria-label", "aria-labelledby"];
var nativeStates = {
	checkbox: ["aria-checked"],
	number: ["aria-valuenow"],
	radio: ["aria-checked"],
	range: ["aria-valuenow"]
};
function ariaProblems(role, attrs) {
	const notAllowed = [];
	for (const [name, value] of Object.entries(attrs)) {
		if (value === void 0) continue;
		const supported = ariaSupport[name];
		if (supported && !supported.includes(role)) notAllowed.push(name);
		if (naming.includes(name) && namelessRoles.includes(role)) notAllowed.push(name);
	}
	const required = requiredStates[role] ?? [];
	const native = nativeStates[attrs.type] ?? [];
	return {
		notAllowed,
		missing: required.filter((name) => attrs[name] === void 0 && !native.includes(name))
	};
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/dev.js
var hookKey = /* @__PURE__ */ Symbol.for("ui-sdk.devtools@1");
var historyKey = /* @__PURE__ */ Symbol.for("ui-sdk.devtools.history@1");
var limit = 500;
var history = globalThis[historyKey] ??= {
	changes: [],
	warnings: [],
	layers: [],
	relays: [],
	shortcuts: void 0
};
function keep$1(list, item) {
	list.push(item);
	if (list.length > limit) list.splice(0, list.length - limit);
}
function emit(event) {
	if (!installed$1) install$1();
	if (event.type === "change") keep$1(history.changes, event);
	else if (event.type === "warn") keep$1(history.warnings, event);
	else if (event.type === "relay") keep$1(history.relays ??= [], event);
	else if (event.type === "layers") history.layers = event.stack;
	globalThis[hookKey]?.emit?.(event);
}
function warn(message, from, detail) {
	say(message, from, detail, true);
}
function note(message, from, detail) {
	say(message, from, detail, false);
}
function say(message, from, detail, strict) {
	const flags = globalThis;
	if (flags.__UI_SDK_DEV__ === false) return;
	const name = from ? `${from.component}${from.id ? `#${from.id}` : ""}: ` : "";
	emit({
		type: "warn",
		message,
		component: from?.component,
		id: from?.id
	});
	if (strict && flags.__UI_SDK_STRICT__) throw new Error(`[ui-sdk] ${name}${message}`, { cause: detail });
	if (detail === void 0) console.warn(`[ui-sdk] ${name}${message}`);
	else console.warn(`[ui-sdk] ${name}${message}`, detail);
}
var needMessages = {
	focus: "takes focus, so its slot needs `focus`: \"roving\", \"tab-stop\", \"active-descendant\" or \"native\", or `{ none: \"why\" }` when another element takes it",
	press: "activates, so its slot needs `press`",
	keys: "moves with keys, so its slot needs `keys`, the keys its `on.keydown` handles, or `{ none: \"why\" }` when another element handles them",
	keydown: "lists `keys`, so its slot needs an `on.keydown` that handles them"
};
function checkRoles(slots, from) {
	for (const [slot, definition] of Object.entries(slots)) {
		const { role, roles } = definition;
		if (role === void 0) continue;
		if (typeof role === "function" && !roles?.length) warn(`the "${slot}" part picks its role from state, so its slot lists every role it can pick in \`roles\`.`, from);
		for (const each of typeof role === "string" ? [role] : roles ?? []) {
			if (!knownRoles.has(each)) warn(`the "${slot}" part's role "${each}" isn't a WAI-ARIA role.`, from);
			for (const need of unmetNeeds(each, definition)) warn(`the "${slot}" part is ${/^[aeiou]/.test(each) ? "an" : "a"} ${each}, which ${needMessages[need]}.`, from);
		}
	}
}
var warnedRole = /* @__PURE__ */ new WeakSet();
var warnedAria = /* @__PURE__ */ new WeakMap();
function checkRole(definition, slot, own, role, from, live) {
	if (typeof role === "string") checkAria(definition, slot, role, {
		...own,
		...live
	}, from);
	if (warnedRole.has(definition)) return;
	if (own?.role !== void 0 && definition.role !== void 0) {
		warnedRole.add(definition);
		warn(`the "${slot}" part declares its role, and its \`attrs\` writes one too. Leave \`role\` out of \`attrs\`.`, from);
	} else if (typeof definition.role === "function" && role !== void 0 && !definition.roles?.includes(role)) {
		warnedRole.add(definition);
		warn(`the "${slot}" part picked the role "${String(role)}", which its slot's \`roles\` doesn't list.`, from);
	}
}
function checkAria(definition, slot, role, written, from) {
	const { notAllowed, missing } = ariaProblems(role, written);
	if (!notAllowed.length && !missing.length) return;
	let warned = warnedAria.get(definition);
	if (!warned) warnedAria.set(definition, warned = /* @__PURE__ */ new Set());
	const a = /^[aeiou]/.test(role) ? "an" : "a";
	for (const name of notAllowed) {
		if (warned.has(name)) continue;
		warned.add(name);
		warn(`the "${slot}" part is ${a} ${role}, which doesn't take \`${name}\`, so assistive technology ignores it.`, from);
	}
	for (const name of missing) {
		if (warned.has(name)) continue;
		warned.add(name);
		warn(`the "${slot}" part is ${a} ${role}, which needs \`${name}\`, and neither its \`attrs\` nor its \`live\` writes it.`, from);
	}
}
var focusesOnItsOwn = "button, input, select, textarea, a[href], summary, iframe, [contenteditable]:not([contenteditable=\"false\"])";
function checkFocus(focus, slot, el, from) {
	if (typeof focus !== "string" || typeof Element === "undefined" || !(el instanceof Element)) return;
	setTimeout(() => {
		if (!el.isConnected || el.closest("[aria-disabled=\"true\"], [disabled], [inert], [hidden]")) return;
		const tag = `<${el.localName}>`;
		if (focus === "native" && !el.matches(focusesOnItsOwn)) warn(`the "${slot}" part's focus is "native", but a ${tag} doesn't take focus on its own. Render a native control, or use "roving" or "tab-stop" with a tabindex.`, from);
		else if ((focus === "roving" || focus === "tab-stop") && !el.hasAttribute("tabindex") && !el.matches(focusesOnItsOwn)) warn(`the "${slot}" part's focus is "${focus}", but its ${tag} has no tabindex, so it can't take focus.`, from);
		else if (focus === "active-descendant" && !el.id) warn(`the "${slot}" part's focus is "active-descendant", but it has no id for \`aria-activedescendant\` to point at.`, from);
	});
}
var warnedMissing = /* @__PURE__ */ new WeakMap();
function warnMissing(slots, from) {
	const warned = warnedMissing.get(slots) ?? /* @__PURE__ */ new Set();
	warnedMissing.set(slots, warned);
	return new Proxy(slots, { get(target, slot) {
		if (typeof slot != "string" || slot in target) return target[slot];
		if (!warned.has(slot)) {
			warned.add(slot);
			warn(`the "${slot}" part isn't defined. A part that ships with a feature registers it with \`use\` before it renders.`, from);
		}
		return {};
	} });
}
var reasonEvents = {
	"trigger-press": [
		"MouseEvent",
		"KeyboardEvent",
		"TouchEvent"
	],
	"trigger-hover": ["PointerEvent"],
	"trigger-focus": ["FocusEvent"],
	"item-press": ["MouseEvent", "KeyboardEvent"],
	"close-press": [
		"MouseEvent",
		"KeyboardEvent",
		"SubmitEvent"
	],
	press: ["MouseEvent", "KeyboardEvent"],
	"list-navigation": ["KeyboardEvent"],
	"link-press": ["MouseEvent", "KeyboardEvent"],
	"item-hover": ["PointerEvent"],
	"outside-press": ["MouseEvent"],
	"escape-key": ["KeyboardEvent"],
	"focus-out": ["FocusEvent", "KeyboardEvent"],
	"window-blur": ["Event"],
	"submenu-switch": ["PointerEvent", "KeyboardEvent"],
	"parent-close": [],
	"anchor-hidden": [],
	"trigger-release": ["PointerEvent"],
	"find-in-page": ["Event"],
	"item-removed": [],
	reset: [],
	restore: [],
	"storage-sync": ["StorageEvent"],
	swipe: ["PointerEvent", "TouchEvent"],
	scroll: ["Event"],
	"focus-in": ["FocusEvent"],
	"handle-press": ["MouseEvent", "KeyboardEvent"],
	"handle-key": ["KeyboardEvent"],
	"content-resize": [],
	back: ["Event"],
	imperative: [],
	shortcut: ["KeyboardEvent"],
	timeout: [],
	action: ["MouseEvent", "KeyboardEvent"],
	unmount: [],
	"clear-press": ["MouseEvent", "KeyboardEvent"],
	"input-change": ["Event"],
	"history-key": ["KeyboardEvent"],
	"remove-press": ["MouseEvent", "KeyboardEvent"],
	"input-commit": ["FocusEvent", "KeyboardEvent"],
	"step-key": ["KeyboardEvent"],
	"track-press": ["PointerEvent"],
	drag: ["PointerEvent"],
	"move-key": ["KeyboardEvent"],
	collapse: ["KeyboardEvent", "MouseEvent"],
	resize: [],
	"increment-press": ["PointerEvent", "MouseEvent"],
	"decrement-press": ["PointerEvent", "MouseEvent"],
	wheel: ["WheelEvent"],
	scrub: ["PointerEvent"],
	"accessibility-adjust": ["Event"],
	drop: ["DragEvent"],
	paste: ["ClipboardEvent"],
	picker: ["Event"],
	"caret-move": ["Event"],
	cut: ["ClipboardEvent"],
	undo: ["KeyboardEvent", "InputEvent"],
	redo: ["KeyboardEvent", "InputEvent"],
	"image-load": ["Event"],
	"image-error": ["Event"],
	"src-change": [],
	"toggle-press": ["MouseEvent", "KeyboardEvent"],
	"form-submit": ["SubmitEvent"],
	"page-hide": ["PageTransitionEvent"],
	"previous-press": ["MouseEvent", "KeyboardEvent"],
	"next-press": ["MouseEvent", "KeyboardEvent"],
	"first-press": ["MouseEvent", "KeyboardEvent"],
	"last-press": ["MouseEvent", "KeyboardEvent"]
};
var checked = /* @__PURE__ */ new Set();
function checkEvent(reason, event, from) {
	if (!event || typeof window === "undefined") return;
	const allowed = reasonEvents[reason];
	if (!allowed) return;
	const constructors = window;
	if (allowed.some((name) => {
		const constructor = constructors[name];
		return !!constructor && event instanceof constructor;
	})) return;
	const key = `${reason}:${event.constructor.name}`;
	if (checked.has(key)) return;
	checked.add(key);
	warn(`reported \`${reason}\` with a ${event.constructor.name} (\`${event.type}\`), which the vocabulary doesn't list.`, from);
}
var preventedOnce = /* @__PURE__ */ new Set();
function checkPrevented(name, prevented, details, from) {
	if (prevented || !details.event?.defaultPrevented || details.canceled) return;
	const key = `${from.component}:${name}`;
	if (preventedOnce.has(key)) return;
	preventedOnce.add(key);
	warn(`\`details.event.preventDefault()\` in \`${name}\` stopped the browser's default, not the change. Call \`details.cancel()\` to stop the change.`, from);
}
function exposeShortcuts(list) {
	history.shortcuts = list;
}
var controls = /* @__PURE__ */ new WeakMap();
function checkControlled(from, keys, options, paired) {
	const values = options;
	let control = controls.get(from);
	if (!control) controls.set(from, control = {
		was: /* @__PURE__ */ new Map(),
		warned: /* @__PURE__ */ new Set()
	});
	const { was, warned } = control;
	const once = (key, message) => {
		if (warned.has(key)) return;
		warned.add(key);
		warn(message, from);
	};
	for (const key of keys) {
		const fallback = defaultName(key);
		const isControlled = values[key] !== void 0;
		if (isControlled && !was.has(key) && values[fallback] !== void 0 && !paired.includes(key)) once(`${key}+`, `got \`${key}\` and \`${fallback}\`. Pass one.`);
		if (was.get(key) && !isControlled) once(key, `stopped controlling \`${key}\`: it was passed and is now undefined, so the component keeps its last value.`);
		was.set(key, isControlled);
	}
}
var pending$1 = /* @__PURE__ */ new WeakMap();
function expectControlled(instance, info, current) {
	let waiting = pending$1.get(instance);
	if (!waiting) pending$1.set(instance, waiting = /* @__PURE__ */ new Map());
	clearTimeout(waiting.get(info.key)?.timer);
	const before = current();
	const timer = setTimeout(() => {
		waiting.delete(info.key);
		if (!Object.is(current(), before) || Object.is(before, info.value)) return;
		const asked = info.key === "open" ? info.value ? "to open" : "to close" : `for \`${info.key}\` ${JSON.stringify(info.value)}`;
		const callback = callbackName(info.key, "Change");
		warn(`asked ${asked} (\`${info.reason}\`, \`${info.source}\`), and \`${info.key}\` stayed ${JSON.stringify(before)}. Update it in \`${callback}\`, right away even when a save or navigation follows, or call \`details.cancel()\` there to refuse.`, info);
	}, 1e3);
	waiting.set(info.key, {
		timer,
		before
	});
}
function heardControlled(instance, options) {
	const waiting = pending$1.get(instance);
	if (!waiting) return;
	const values = options;
	for (const [key, { timer, before }] of waiting) if (!Object.is(values[key], before)) {
		clearTimeout(timer);
		waiting.delete(key);
	}
}
function forgetControlled(instance) {
	pending$1.get(instance)?.forEach(({ timer }) => clearTimeout(timer));
	pending$1.delete(instance);
}
var installed$1 = false;
function install$1() {
	installed$1 = true;
	const realm = globalThis;
	realm.__UI_SDK__ ??= {
		changes: (filter = {}) => history.changes.filter((change) => (!filter.component || change.component === filter.component) && (!filter.id || change.id === filter.id) && (!filter.key || change.key === filter.key)),
		layers: () => history.layers,
		shortcuts: () => history.shortcuts?.() ?? [],
		warnings: () => history.warnings
	};
}
var measuring = 0;
function measured(read) {
	measuring++;
	try {
		read();
	} finally {
		measuring--;
	}
}
var isMeasuring = () => measuring > 0;
// node_modules/@ui-sdk/core/dist/foundation/kernel/details.js
var dismissReasons = [
	"escape-key",
	"outside-press",
	"focus-out",
	"window-blur",
	"back",
	"swipe"
];
function isDismissal(reason) {
	return dismissReasons.includes(reason);
}
var programmaticReasons = /* @__PURE__ */ new Set([
	"image-load",
	"image-error",
	"imperative",
	"item-removed",
	"unmount",
	"reset",
	"restore",
	"timeout",
	"resize",
	"page-hide"
]);
var cause;
function resolveSource(reason, eventSource) {
	if (cause === "agent") return cause;
	if (programmaticReasons.has(reason)) return "programmatic";
	if (eventSource) {
		const source = eventSource();
		return source === "programmatic" && cause ? cause : source;
	}
	return cause ?? "programmatic";
}
function withSource(source, run) {
	const outer = cause;
	cause = source;
	try {
		return run();
	} finally {
		cause = outer;
	}
}
function createDetails(given, source, cancelable = true) {
	if (!cancelable) return {
		...given,
		source
	};
	let canceled = false;
	return {
		...given,
		source,
		cancel: () => {
			canceled = true;
		},
		get canceled() {
			return canceled;
		}
	};
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/action.js
var DEFAULT_PENDING_ANNOUNCEMENT = "Loading";
var PENDING_ANNOUNCE_DELAY = 1e3;
var popupResults = /* @__PURE__ */ new WeakSet();
var popupResult = (promise) => (popupResults.add(promise), promise);
var isPromise = (value) => !!value && typeof value.then === "function" && !popupResults.has(value);
var canceledAction = /* @__PURE__ */ Symbol("canceled action");
function runAction(action, source, handlers) {
	const failed = (error) => {
		note("an action failed. The error is in its part's `error` state.", void 0, error);
		handlers.failed(error);
	};
	const done = () => withSource(source, handlers.done);
	let result;
	try {
		result = action({ source });
	} catch (error) {
		return failed(error);
	}
	if (result === canceledAction) return;
	if (!isPromise(result)) return done();
	handlers.pending(true);
	result.then(() => {
		handlers.pending(false);
		done();
	}, (error) => {
		handlers.pending(false);
		failed(error);
	});
}
function announcePending(context, isPending) {
	const say = () => {
		const text = context.options().pendingAnnouncement ?? DEFAULT_PENDING_ANNOUNCEMENT;
		__vitePreload(async () => {
			const { announce } = await import("./announce.CkF3AYww.js");
			return { announce };
		}, __vite__mapDeps([0,1])).then(({ announce }) => wasPending && announce(text), () => {});
	};
	let timer;
	let wasPending = false;
	const unsubscribe = context.store.subscribe(() => {
		const pending = isPending();
		if (pending === wasPending) return;
		wasPending = pending;
		clearTimeout(timer);
		if (pending) timer = setTimeout(say, PENDING_ANNOUNCE_DELAY);
	});
	context.onDestroy(() => {
		wasPending = false;
		clearTimeout(timer);
		unsubscribe();
	});
}
// node_modules/@ui-sdk/core/dist/foundation/platform/button.js
function buttonElement(el) {
	if (el.tagName === "BUTTON") return "button";
	if (el.matches("a[href]")) return "link";
	return "other";
}
function buttonRole(elementOf) {
	return {
		role: (state, context) => elementOf(state, context) === "other" ? "button" : void 0,
		roles: ["button"]
	};
}
function buttonElementAttrs(element, options) {
	const native = element === "button";
	const unknown = element === "unknown";
	const mayBeNative = native || unknown;
	const unfocusable = options.disabled && !options.focusable;
	const defaultTabindex = unfocusable && !mayBeNative ? "-1" : element === "other" ? "0" : void 0;
	return {
		type: mayBeNative ? options.type : void 0,
		disabled: mayBeNative && unfocusable ? "" : void 0,
		"aria-disabled": options.disabled && (unknown || !(native && unfocusable)) ? "true" : void 0,
		tabindex: options.tabindex ?? defaultTabindex
	};
}
function keyClick(event, el) {
	const click = () => typeof el.click === "function" ? el.click() : el.dispatchEvent(new MouseEvent("click", {
		bubbles: true,
		cancelable: true
	}));
	if (trusted(event)) withSource("keyboard", click);
	else click();
}
function buttonKeydown(event, el) {
	if (event.target !== el || buttonElement(el) !== "other") return;
	if (event.key === "Enter") {
		event.preventDefault();
		if (!event.repeat) keyClick(event, el);
	} else if (event.key === " ") event.preventDefault();
}
function buttonKeyup(event, el) {
	if (event.target === el && event.key === " " && buttonElement(el) === "other") keyClick(event, el);
}
function opensElsewhere(event, el) {
	if (!event || !el || !(event instanceof MouseEvent) || !el.matches("a[href]")) return false;
	const target = el.getAttribute("target");
	return event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 || el.hasAttribute("download") || !!target && target !== "_self";
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/item-key.js
function itemKey(value, itemToValue) {
	if (value === null || value === void 0) return "";
	if (itemToValue) return itemToValue(value);
	if (typeof value === "string") return value;
	if (typeof value === "object") {
		const own = value.value ?? value.id;
		if (own !== void 0 && own !== null && typeof own !== "object") return String(own);
	}
	return String(value);
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/keep.js
var lifecycles = /* @__PURE__ */ new WeakMap();
var making;
var deferring = false;
var destroying = 0;
function whileDestroying(run) {
	destroying++;
	try {
		run();
	} finally {
		destroying--;
	}
}
function withLifecycle(make) {
	const outer = making;
	const lifecycle = { starts: [] };
	making = lifecycle;
	let instance;
	try {
		instance = make();
	} finally {
		making = outer;
	}
	lifecycles.set(instance, lifecycle);
	if (outer) outer.starts.push(() => {
		keep(instance);
		return () => release$2(instance);
	});
	else if (!deferring && typeof document !== "undefined") keep(instance);
	return instance;
}
function whenKept(start) {
	if (making) making.starts.push(start);
	else warn("`whenKept` runs only while an instance is made, so this work never starts.");
}
function extendLifecycle(instance, run) {
	const outer = making;
	const added = { starts: [] };
	making = added;
	try {
		run();
	} finally {
		making = outer;
	}
	const lifecycle = lifecycles.get(instance);
	if (!lifecycle) return;
	lifecycle.starts.push(...added.starts);
	for (const start of lifecycle.stops ? added.starts : []) {
		const stop = start();
		if (stop) lifecycle.stops.push(stop);
	}
}
function keep(instance) {
	const lifecycle = lifecycles.get(instance);
	if (!lifecycle || lifecycle.stops) return;
	const stops = lifecycle.stops = [];
	for (const start of lifecycle.starts) {
		const stop = start();
		if (stop) stops.push(stop);
	}
}
function release$2(instance) {
	const lifecycle = lifecycles.get(instance);
	const stops = lifecycle?.stops;
	if (!stops) return;
	lifecycle.stops = void 0;
	stops.forEach((stop) => stop());
}
function discard(instance) {
	release$2(instance);
	lifecycles.delete(instance);
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/controller.js
var attach = /* @__PURE__ */ Symbol.for("ui-sdk.controller.attach");
var detach = /* @__PURE__ */ Symbol.for("ui-sdk.controller.detach");
var attached = /* @__PURE__ */ Symbol.for("ui-sdk.controller.attached");
function attachController(controller, api) {
	controller?.[attach]?.(api);
}
function detachController(controller, api) {
	controller?.[detach]?.(api);
}
var methodName = (key) => typeof key === "string" && /^[a-z]/.test(key) && !/^(internal|then|toJSON)$/.test(key) && !(key in {});
var isRead = (key) => typeof key === "string" && /^(is|get|has|can)[A-Z]/.test(key);
function createController() {
	let current;
	let hasAttached = false;
	const methods = /* @__PURE__ */ new Map();
	const read = (key) => key === "internal" ? void 0 : current?.[key];
	const forward = (key) => {
		let method = methods.get(key);
		if (method) return method;
		let warned = false;
		method = (...args) => {
			const value = read(key);
			if (typeof value === "function") return value.apply(current, args);
			if (!hasAttached && !warned && !isRead(key)) {
				warned = true;
				warn(`${String(key)}() was called before its component attached and did nothing.`);
			}
		};
		methods.set(key, method);
		return method;
	};
	const valueOf = (key) => {
		if (!current) return methodName(key) ? forward(key) : void 0;
		const value = read(key);
		return typeof value === "function" ? forward(key) : value;
	};
	const isMember = (key) => key !== "internal" && !!current && Object.hasOwn(current, key);
	const listeners = /* @__PURE__ */ new Map();
	const listen = (listener) => current?.subscribe?.(listener);
	const relisten = () => listeners.forEach((stop, listener) => {
		stop?.();
		listeners.set(listener, listen(listener));
		listener();
	});
	function subscribe(listener) {
		if (!listeners.has(listener)) listeners.set(listener, listen(listener));
		return () => {
			listeners.get(listener)?.();
			listeners.delete(listener);
		};
	}
	return new Proxy(/* @__PURE__ */ Object.create(null), {
		get(_, key) {
			if (key === attach) return (api) => {
				current = api;
				hasAttached = true;
				relisten();
			};
			if (key === attached) return current !== void 0;
			if (key === detach) return (api) => {
				if (current === api) {
					current = void 0;
					relisten();
				}
			};
			if (key === "subscribe") return subscribe;
			return valueOf(key);
		},
		has: (_, key) => isMember(key),
		ownKeys: () => current ? Reflect.ownKeys(current).filter(isMember) : [],
		getOwnPropertyDescriptor: (_, key) => isMember(key) ? {
			value: valueOf(key),
			enumerable: true,
			configurable: true
		} : void 0
	});
}
function connectController(context, api) {
	let current = context.options().controller;
	let kept = false;
	whenKept(() => {
		kept = true;
		attachController(current, api);
		return () => {
			kept = false;
			detachController(current, api);
		};
	});
	context.onOptions(({ controller }) => {
		if (controller === current) return;
		detachController(current, api);
		current = controller;
		if (kept) attachController(controller, api);
	});
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/derive.js
var derivations = /* @__PURE__ */ new WeakMap();
function register(store, derivation) {
	let list = derivations.get(store);
	if (!list) derivations.set(store, list = []);
	list.push(derivation);
}
function deriveFromOptions(context, keys, derive) {
	register(context.store, {
		from: "options",
		keys,
		derive
	});
}
function deriveState(context, keys, derive, { live = true } = {}) {
	const { store } = context;
	register(store, {
		from: "state",
		keys,
		derive
	});
	store.subscribe((liveOnly) => {
		if (liveOnly && !live) return;
		const patch = derive(store.get());
		if (patch) store.set(patch);
	});
}
function withDerived(store, options, synced, state) {
	const list = derivations.get(store);
	if (!list) return synced;
	let result = synced ?? {};
	let copied = !synced;
	let hasKeys = !!synced;
	for (let index = 0; index < list.length; index++) {
		const derivation = list[index];
		if (!synced && derivation.from === "state") continue;
		const next = hasKeys ? {
			...state,
			...result
		} : state;
		const derived = derivation.from === "state" ? store.view(next, () => derivation.derive(next)) : derivation.derive(result, state, options);
		if (!derived && derivation.from === "options") continue;
		if (!copied) {
			result = { ...result };
			copied = true;
		}
		for (let keyIndex = 0; keyIndex < derivation.keys.length; keyIndex++) {
			const key = derivation.keys[keyIndex];
			if (derived && key in derived) {
				result[key] = derived[key];
				hasKeys = true;
			} else if (derivation.from === "state") {
				result[key] = next[key];
				hasKeys = true;
			}
		}
	}
	return hasKeys ? result : void 0;
}
var derives = (store) => derivations.has(store);
// node_modules/@ui-sdk/core/dist/foundation/kernel/after-bind.js
var pending = /* @__PURE__ */ new Set();
var scheduled$1 = false;
function afterBind(write) {
	pending.add(write);
	if (!scheduled$1) {
		scheduled$1 = true;
		queueMicrotask(runBindWrites);
	}
}
function runBindWrites() {
	scheduled$1 = false;
	try {
		for (const write of pending) {
			pending.delete(write);
			write();
		}
	} finally {
		if (pending.size && !scheduled$1) {
			scheduled$1 = true;
			queueMicrotask(runBindWrites);
		}
	}
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/store.js
var changedInPlace = /* @__PURE__ */ new WeakSet();
function markChangedInPlace(list) {
	changedInPlace.add(list);
	return list;
}
function sameValue(a, b) {
	if (Object.is(a, b)) return true;
	if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
	if (changedInPlace.has(a) || changedInPlace.has(b)) return false;
	return a.every((item, index) => Object.is(item, b[index]));
}
var isPlainObject = (value) => {
	if (typeof value !== "object" || value === null) return false;
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
};
function sameSlotState(a, b) {
	return sameWithin(a, b, void 0);
}
function sameWithin(a, b, open) {
	if (Object.is(a, b)) return true;
	const arrays = Array.isArray(a) && Array.isArray(b);
	if (!arrays && !(isPlainObject(a) && isPlainObject(b))) return false;
	if (open) {
		for (let index = 0; index < open.length; index += 2) if (open[index] === a && open[index + 1] === b) return true;
	}
	const within = open ?? [];
	within.push(a, b);
	try {
		if (arrays) {
			const left2 = a;
			const right2 = b;
			if (left2.length !== right2.length || changedInPlace.has(left2) || changedInPlace.has(right2)) return false;
			for (let index = 0; index < left2.length; index++) if (!sameWithin(left2[index], right2[index], within)) return false;
			return true;
		}
		const left = a;
		const right = b;
		const keys = Object.keys(left);
		if (keys.length !== Object.keys(right).length) return false;
		for (const key of keys) if (!(key in right) || !sameWithin(left[key], right[key], within)) return false;
		return true;
	} finally {
		within.length -= 2;
	}
}
function createStore(initial, live) {
	let state = initial;
	let followed;
	let merged;
	let reading = false;
	let viewed;
	const listeners = /* @__PURE__ */ new Set();
	const skipping = /* @__PURE__ */ new Map();
	let fanout;
	const meta = {
		state: initial,
		renders: 0,
		writes: 0,
		touch: () => notify([], state, false, false),
		skipping
	};
	const store = {
		get() {
			return viewed ?? withFollowed();
		},
		set(patch, delivered = false) {
			if (followed && !delivered && !reading) {
				const over = withFollowed();
				if (over !== state) {
					const rest = { ...over };
					for (const key in patch) delete rest[key];
					store.set(rest, true);
				}
			}
			let changed;
			for (const key in patch) if (!sameValue(state[key], patch[key])) (changed ??= []).push(key);
			if (!changed) return;
			const previous = state;
			state = {
				...state,
				...patch
			};
			meta.state = state;
			let liveOnly = live.length > 0;
			if (liveOnly) {
				for (let index = 0; index < changed.length; index++) if (!live.includes(changed[index])) {
					liveOnly = false;
					break;
				}
			}
			notify(changed, previous, liveOnly, delivered);
		},
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
		setFanout(next) {
			fanout = next;
		},
		follow(read) {
			followed = read;
		},
		view(next, read) {
			const before = viewed;
			viewed = next;
			try {
				return read();
			} finally {
				viewed = before;
			}
		}
	};
	function withFollowed() {
		if (!followed || reading) return state;
		reading = true;
		let over;
		try {
			over = followed(state);
		} finally {
			reading = false;
		}
		if (!over) return state;
		if (merged?.state === state && merged.over === over) return merged.result;
		let result = state;
		for (const key in over) if (!sameValue(state[key], over[key])) {
			result = {
				...state,
				...over
			};
			break;
		}
		merged = {
			state,
			over,
			result
		};
		return result;
	}
	function notify(changed, previous, liveOnly, delivered) {
		if (!liveOnly) meta.renders++;
		if (!delivered) meta.writes++;
		for (const listener of listeners) listener(liveOnly, delivered, changed);
		for (const [skip, group] of skipping) {
			let notifyGroup = !changed.length;
			if (!notifyGroup) {
				for (let index = 0; index < changed.length; index++) if (!Object.hasOwn(skip, changed[index])) {
					notifyGroup = true;
					break;
				}
			}
			if (notifyGroup) for (const listener of group) listener(liveOnly, delivered, changed);
		}
		fanout?.(changed, previous, liveOnly, delivered);
	}
	held.set(store, meta);
	return store;
}
var held = /* @__PURE__ */ new WeakMap();
function subscribeSkipping(store, skip, listener) {
	return join(held.get(store).skipping, skip, listener);
}
function join(groups, group, listener) {
	let members = groups.get(group);
	if (!members) groups.set(group, members = /* @__PURE__ */ new Set());
	members.add(listener);
	return () => {
		members.delete(listener);
		if (!members.size && groups.get(group) === members) groups.delete(group);
	};
}
var heldState = (store) => held.get(store).state;
var writes = (store) => held.get(store).writes;
var renders = (store) => held.get(store).renders;
var standFor = (owner, store) => {
	held.set(owner, held.get(store));
};
var touch = (store) => held.get(store).touch();
// node_modules/@ui-sdk/core/dist/foundation/kernel/selects.js
var isReader = (values) => typeof values === "object" && values !== null && !Array.isArray(values);
var narrowedStores = /* @__PURE__ */ new WeakMap();
function narrowedOf(store) {
	const found = narrowedStores.get(store);
	if (found) return found;
	const narrowed = {
		selectors: /* @__PURE__ */ new Map(),
		selecting: /* @__PURE__ */ new Map()
	};
	narrowedStores.set(store, narrowed);
	store.setFanout((changed, previous, liveOnly, delivered) => {
		const state = store.get();
		const keys = changed;
		let activeSelectors;
		const notify = (value) => {
			const selector = activeSelectors?.get(String(value));
			if (typeof selector === "function") selector(liveOnly, delivered, keys);
			else if (selector) for (const listener of selector) listener(liveOnly, delivered, keys);
		};
		for (let index = 0; index < changed.length; index++) {
			const key = changed[index];
			const movers = narrowed.selecting.get(key);
			if (!movers) continue;
			activeSelectors = narrowed.selectors.get(key);
			const before = previous[key];
			for (const [moved, { naming }] of movers) if (moved(before, state[key], notify) === true) for (const listener of naming) listener(liveOnly, delivered, keys);
		}
	});
	return narrowed;
}
function encodeSelected(value) {
	if (typeof value === "string") return `s${value.length}:${value}`;
	if (typeof value === "number") return `n:${value}`;
	if (typeof value === "boolean") return value ? "t" : "f";
	if (value === null) return "0";
	if (value === void 0) return "u";
	return `o:${String(value)}`;
}
function selects(reads) {
	const narrowing = Object.entries(reads).filter(([, values]) => isReader(values) || typeof values === "function" || values.length > 0);
	const valuesOf = (values, partView) => isReader(values) ? values.values(partView) : typeof values === "function" ? values(partView) : values;
	const moverOf = (key) => {
		const reader = reads[key];
		return isReader(reader) ? reader.moved : eachMoved;
	};
	const formatValues = (values) => {
		let out = `${values.length}:`;
		for (let index = 0; index < values.length; index++) {
			if (index) out += ",";
			out += encodeSelected(values[index]);
		}
		return out;
	};
	const staticKey = !narrowing.length ? "" : narrowing.every(([, values]) => Array.isArray(values)) ? narrowing.map(([key, values]) => `${String(key)}=${formatValues(values)}`).join("|") : void 0;
	return {
		/**
		* The values a part reads `key` by, an empty list for a key it never
		* reads, or nothing for a key it reads whole: one it doesn't list, or one
		* read by name, since only its reader knows what a change reaches.
		*/
		reading(part, props, key) {
			const values = Object.hasOwn(reads, key) ? reads[key] : void 0;
			if (values === void 0 || isReader(values)) return;
			return typeof values === "function" ? values(view(part, props)) : values;
		},
		/** The values a part selects on, which it subscribes again for when they change. */
		selection(part, props) {
			if (staticKey !== void 0) return staticKey;
			const partView = view(part, props);
			let out = "";
			for (let index = 0; index < narrowing.length; index++) {
				const [key, source] = narrowing[index];
				if (index) out += "|";
				out += `${String(key)}=${formatValues(valuesOf(source, partView))}`;
			}
			return out;
		},
		/**
		* Runs `listener` when a change can affect the part: a key it selects on
		* took or left one of its values, or any other key changed. Every part of
		* the slot skips the listed keys as one group.
		*/
		subscribe(part, listener, props) {
			const { store } = part;
			const leaveSkipping = subscribeSkipping(store, reads, listener);
			if (!narrowing.length) return leaveSkipping;
			const narrowed = narrowedOf(store);
			const partView = view(part, props);
			const joined = [];
			for (let index = 0; index < narrowing.length; index++) {
				const [key, source] = narrowing[index];
				const values = valuesOf(source, partView);
				const moved = moverOf(key);
				joined.push([
					key,
					values,
					moved
				]);
				for (let i = 0; i < values.length; i++) enter(narrowed, key, values[i], listener, moved);
				if (moved !== eachMoved) hold(narrowed, key, moved, listener);
			}
			let subscribed = true;
			return () => {
				if (!subscribed) return;
				subscribed = false;
				leaveSkipping();
				for (let index = 0; index < joined.length; index++) {
					const [key, values, moved] = joined[index];
					for (let i = 0; i < values.length; i++) leave(narrowed, key, values[i], listener, moved);
					if (moved !== eachMoved) release$1(narrowed, key, moved, listener);
				}
			};
		}
	};
}
function enter(narrowed, key, value, listener, moved) {
	hold(narrowed, key, moved);
	let selectors = narrowed.selectors.get(key);
	if (!selectors) narrowed.selectors.set(key, selectors = /* @__PURE__ */ new Map());
	const name = String(value);
	const selector = selectors.get(name);
	if (!selector) selectors.set(name, listener);
	else if (typeof selector === "function") {
		if (selector !== listener) selectors.set(name, /* @__PURE__ */ new Set([selector, listener]));
	} else selector.add(listener);
}
function leave(narrowed, key, value, listener, moved) {
	const selectors = narrowed.selectors.get(key);
	const name = String(value);
	const selector = selectors?.get(name);
	if (selector === listener) selectors.delete(name);
	else if (typeof selector === "object") {
		selector.delete(listener);
		if (!selector.size) selectors.delete(name);
	}
	if (selectors && !selectors.size) narrowed.selectors.delete(key);
	release$1(narrowed, key, moved);
}
function hold({ selecting }, key, moved, reader) {
	let movers = selecting.get(key);
	if (!movers) selecting.set(key, movers = /* @__PURE__ */ new Map());
	let mover = movers.get(moved);
	if (!mover) movers.set(moved, mover = {
		held: 0,
		naming: /* @__PURE__ */ new Set()
	});
	mover.held++;
	if (reader) mover.naming.add(reader);
}
function release$1({ selecting }, key, moved, reader) {
	const movers = selecting.get(key);
	const mover = movers?.get(moved);
	if (!movers || !mover) return;
	if (reader) mover.naming.delete(reader);
	if (--mover.held) return;
	movers.delete(moved);
	if (!movers.size) selecting.delete(key);
}
function eachMoved(before, after, notify) {
	if (before == null) before = emptyLike(after, before);
	else if (after == null) after = emptyLike(before, after);
	if (isRecord(before) && isRecord(after)) {
		for (const name in before) if (!Object.hasOwn(after, name) || !Object.is(before[name], after[name])) notify(name);
		for (const name in after) if (!Object.hasOwn(before, name)) notify(name);
		return;
	}
	if (!Array.isArray(before) || !Array.isArray(after)) {
		notify(before);
		notify(after);
		return;
	}
	let start = 0;
	let end = 0;
	while (start < before.length && before[start] === after[start]) start++;
	while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;
	for (let index = start; index < before.length - end; index++) notify(before[index]);
	for (let index = start; index < after.length - end; index++) notify(after[index]);
}
var isRecord = (value) => !!value && Object.getPrototypeOf(value) === Object.prototype;
var noItems = [];
var noEntries = {};
var emptyLike = (other, missing) => Array.isArray(other) ? noItems : isRecord(other) ? noEntries : missing;
// node_modules/@ui-sdk/core/dist/foundation/kernel/part.js
var emptyState = Object.freeze({});
var emptyAttrs = Object.freeze({});
var emptyHandlers = Object.freeze({});
var viewed = /* @__PURE__ */ Symbol();
var ownerOf = (part) => part.owner;
var definitionOf = (part) => ownerOf(part).slots[part.slot];
var AsleepPart = class {
	slot;
	key;
	mapKey;
	id;
	store;
	props;
	el = void 0;
	owner;
	leases = 0;
	constructor(slot, key, mapKey, id, store, props, owner) {
		this.slot = slot;
		this.key = key;
		this.mapKey = mapKey;
		this.id = id;
		this.store = store;
		this.props = props;
		this.owner = owner;
	}
	get api() {
		return this.owner.api;
	}
};
var AsleepView = class {
	id;
	key;
	props;
	[viewed];
	constructor(part, props) {
		this.id = part.id;
		this.key = part.key;
		this.props = props;
		this[viewed] = part;
	}
	get api() {
		return awake(this[viewed]);
	}
};
var AsleepContext = class {
	el;
	id;
	key;
	props;
	store;
	#part;
	constructor(part, props) {
		this.el = part.el;
		this.id = part.id;
		this.key = part.key;
		this.props = props;
		this.store = part.store;
		this.#part = part;
	}
	get api() {
		return awake(this.#part);
	}
};
var isAsleep = (value) => value instanceof AsleepContext;
function view(part, props) {
	const kept = part;
	if (kept.owner.sleeping) return new AsleepView(kept, props);
	const cached = kept.view;
	if (cached && cached.props === props && cached.api === part.api) return cached;
	const next = {
		id: part.id,
		key: part.key,
		props,
		api: part.api
	};
	if (props === part.props) kept.view = next;
	return next;
}
var context = (part, props = part.props) => ownerOf(part).sleeping ? new AsleepContext(part, props) : {
	el: part.el,
	id: part.id,
	key: part.key,
	props,
	store: part.store,
	api: part.api
};
function lease(part) {
	if (part.dropped && !part.owner.parts.has(part.mapKey)) {
		enlist(part);
		part.dropped = false;
	}
	part.leases++;
	let held2 = true;
	return () => {
		if (!held2) return;
		held2 = false;
		if (--part.leases) return;
		const { owner } = part;
		if (!owner.released) {
			owner.released = [part];
			queueMicrotask(() => sweep(owner));
		} else owner.released.push(part);
	};
}
function provisional(part) {
	const { owner } = part;
	if (!owner.released) {
		owner.released = [part];
		queueMicrotask(() => sweep(owner));
	} else owner.released.push(part);
}
function sweep(owner) {
	const released = owner.released;
	if (!released) return;
	owner.released = void 0;
	for (let index = 0; index < released.length; index++) {
		const part = released[index];
		if (!part.leases && owner.parts.get(part.mapKey) === part) {
			owner.parts.delete(part.mapKey);
			const slot = owner.keyed.get(part.slot);
			if (slot === part) owner.keyed.delete(part.slot);
			else if (slot instanceof Map && slot.get(part.key) === part) slot.delete(part.key);
			part.dropped = true;
		}
	}
}
function ordered(owner) {
	const { parts } = owner;
	if (owner.unordered) {
		owner.unordered = false;
		let last = 0;
		let sorted = true;
		for (const part of parts.values()) {
			if (part.rank < last) {
				sorted = false;
				break;
			}
			last = part.rank;
		}
		if (!sorted) {
			const all = [...parts.values()].sort((a, b) => a.rank - b.rank);
			parts.clear();
			for (const part of all) parts.set(part.mapKey, part);
		}
	}
	return parts;
}
function enlist(part) {
	const { owner } = part;
	const { parts, keyed } = owner;
	part.rank = ++owner.rank;
	parts.set(part.mapKey, part);
	const slot = keyed.get(part.slot);
	if (!slot) keyed.set(part.slot, part);
	else if (slot instanceof Map) slot.set(part.key, part);
	else if (slot.key === part.key) keyed.set(part.slot, part);
	else {
		const map = /* @__PURE__ */ new Map();
		map.set(slot.key, slot);
		map.set(part.key, part);
		keyed.set(part.slot, map);
	}
}
function attrs(part, props = part.props, state = part.store.get()) {
	const owner = ownerOf(part);
	const definition = owner.slots[part.slot];
	const declared = definition.role;
	const context2 = definition.attrs || typeof declared === "function" || definition.live ? view(part, props) : void 0;
	const own = definition.attrs?.(state, context2);
	const role = typeof declared === "function" ? declared(state, context2) : declared;
	checkRole(definition, part.slot, own, role, {
		component: owner.label,
		id: part.id
	}, definition.live?.read(state, context2));
	if (own) {
		const known = slotFlags.get(definition);
		if (known === void 0) slotFlags.set(definition, ("hidden" in own ? canHide : 0) | ("id" in own ? canMakeId : 0));
		else if (!(known & canMakeId) && "id" in own) slotFlags.set(definition, known | canMakeId);
	}
	const authored = props.id;
	part.made = authored === void 0 || own?.id !== authored ? own?.id ?? null : void 0;
	const dataSlot = owner.slotNames[part.slot] ?? (owner.slotNames[part.slot] = part.slot === "root" ? owner.name : `${owner.name}-${part.slot}`);
	const result = declared === void 0 ? {
		"data-slot": dataSlot,
		...own
	} : {
		"data-slot": dataSlot,
		role,
		...own
	};
	if (declared !== void 0) result.role = role;
	return aliased(part, result);
}
var authorOwned = /* @__PURE__ */ new Set([
	"aria-label",
	"aria-labelledby",
	"aria-description",
	"title",
	"autocomplete",
	"autocapitalize",
	"autocorrect",
	"spellcheck",
	"inputmode",
	"enterkeyhint"
]);
function yieldToAuthor(attrs2, given) {
	let result;
	for (const name in attrs2) if (attrs2[name] !== void 0 && authorOwned.has(name) && given(name)) (result ??= { ...attrs2 })[name] = void 0;
	return result ?? attrs2;
}
var madeLabel = (value) => typeof value === "string" && value.split(/\s+/).every((id) => id.startsWith("ui-sdk-"));
function partState(part, props = part.props, state = part.store.get()) {
	const read = definitionOf(part).state;
	return read ? read(state, view(part, props)) : emptyState;
}
function present(part, props = part.props, state = part.store.get()) {
	const read = definitionOf(part).present;
	return read ? read(state, view(part, props)) : true;
}
function liveAttrs(part, props = part.props) {
	const read = definitionOf(part).live;
	return read ? aliased(part, read.read(part.store.get(), view(part, props))) : emptyAttrs;
}
var selectedKeys = (part, props = part.props) => definitionOf(part).selects?.selection(part, props) ?? "";
var onlyKeys = ["#keys"];
function followed(part, synced, props = part.props) {
	if (!synced) return onlyKeys;
	let names;
	const narrowed = definitionOf(part).selects;
	for (const key in synced) {
		const values = narrowed?.reading(part, props, key);
		if (!values) (names ??= ["#keys"]).push(key);
		else if (values.length) {
			names ??= ["#keys"];
			for (const value of values) names.push(`${key}:${value}`);
		}
	}
	return names ?? onlyKeys;
}
function touched(previous = {}, next = {}, notify) {
	let keys = false;
	for (const key in previous) if (!(key in next)) keys = true;
	for (const key in next) {
		if (!(key in previous)) keys = true;
		else if (sameValue(previous[key], next[key])) continue;
		notify(key);
		eachMoved(previous[key], next[key], (value) => notify(`${key}:${value}`));
	}
	if (keys) notify("#keys");
}
var skipNone = {};
function subscribe(part, listener, props = part.props) {
	const narrowed = definitionOf(part).selects;
	const unlease = lease(part);
	const unsubscribe = narrowed ? narrowed.subscribe(part, listener, props) : subscribeSkipping(part.store, skipNone, listener);
	return () => {
		unlease();
		unsubscribe();
	};
}
function handlers(part) {
	const kept = part;
	const definition = definitionOf(part);
	if (kept.handlersFor === definition && kept.handlers) return kept.handlers;
	const { on: events, press: activate } = definition;
	if (!events && typeof activate !== "function") {
		kept.handlersFor = definition;
		return kept.handlers = emptyHandlers;
	}
	const result = {};
	for (const type in events) {
		const handler = events[type];
		result[type] = (event) => {
			if (event.defaultPrevented || ignoredKey(event)) return;
			handler(event, context(part));
		};
	}
	if (typeof activate === "function" && !result.click) result.click = (event) => {
		if (!event.defaultPrevented) {
			kept.owner.sleeping?.wake();
			activate(context(part), event);
		}
	};
	kept.handlersFor = definition;
	return kept.handlers = result;
}
function firstAsleep(view2, slot) {
	const part = view2[viewed];
	if (!part) return;
	let first;
	for (const other of ordered(part.owner).values()) if (other.slot === slot) {
		if (other.el?.isConnected) return other.key;
		first ??= other.key;
	}
	return first;
}
var partsOf = (part) => ordered(ownerOf(part)).values();
function nextAsleep(part, slot, except) {
	for (const other of ordered(ownerOf(part)).values()) if (other.slot === slot && other.key !== except && other.el?.isConnected) return other.key;
}
function propsAsleep(view2, slot) {
	const part = view2[viewed];
	if (!part) return;
	let first;
	for (const other of ordered(part.owner).values()) if (other.slot === slot) {
		if (other.el?.isConnected) return other.props;
		first ??= other.props;
	}
	return first ?? {};
}
function propsRendered(part) {
	part.propsListeners?.forEach((listener) => listener());
}
function awake(part) {
	ownerOf(part).sleeping?.wake();
	return part.api;
}
function onProps(part, listener) {
	const listeners = part.propsListeners ??= /* @__PURE__ */ new Set();
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}
var canHide = 1;
var canMakeId = 2;
var slotFlags = /* @__PURE__ */ new WeakMap();
var attachedSets = /* @__PURE__ */ new WeakMap();
function attachedSet(list) {
	let set = attachedSets.get(list);
	if (!set) {
		set = new Set(list);
		attachedSets.set(list, set);
	}
	return set;
}
function flagsOf(part) {
	const definition = definitionOf(part);
	let flags = slotFlags.get(definition);
	if (flags === void 0) {
		const own = definition.attrs?.(part.store.get(), view(part, part.props));
		flags = own ? ("hidden" in own ? canHide : 0) | ("id" in own ? canMakeId : 0) : 0;
		slotFlags.set(definition, flags);
	}
	return flags;
}
function bind(part, el, host = { by: "core" }) {
	const kept = part;
	const { owner } = kept;
	const listed = part.el ? kept : owner.parts.get(kept.mapKey);
	if (!listed) enlist(kept);
	else if (!part.el && listed === kept && kept.rank !== owner.rank) {
		kept.rank = ++owner.rank;
		owner.unordered = true;
	}
	const definition = definitionOf(part);
	{
		checkShared(part, part.el, el);
		const { focus } = definition;
		checkFocus(typeof focus === "function" ? focus(part.store.get(), view(part, part.props)) : focus, part.slot, el, {
			component: owner.label,
			id: part.id
		});
	}
	const binding = {};
	part.el = el;
	kept.binding = binding;
	const cleanups = [lease(kept)];
	const flags = flagsOf(part);
	if (flags & canHide) enforceHidden(el.ownerDocument);
	if ((host.by === "core" || host.attaches !== "all") && (definition.on || typeof definition.press === "function")) {
		const attached = host.by === "framework" && host.attaches !== "all" ? attachedSet(host.attaches) : void 0;
		let needsAttach = host.by === "core";
		if (attached) {
			for (const type in definition.on) if (!attached.has(type)) {
				needsAttach = true;
				break;
			}
			if (!needsAttach && typeof definition.press === "function" && !attached.has("click")) needsAttach = true;
		}
		if (needsAttach) {
			const boundHandlers = handlers(part);
			for (const type in boundHandlers) if (!attached || !attached.has(type)) cleanups.push(on(el, type, boundHandlers[type]));
		}
	}
	if (definition.live) cleanups.push(definition.live.attach(part, el));
	if (host.by === "framework" && definition.direct) cleanups.push(definition.direct.attach(part, el));
	const early = definition.asleep?.(el, part);
	if (early) cleanups.push(early);
	const { sleeping } = owner;
	if (sleeping && definition.bind) {
		const late = () => {
			const cleanup = definition.bind?.(el, part);
			if (cleanup) cleanups.push(cleanup);
		};
		sleeping.binds.add(late);
		cleanups.push(() => sleeping.binds.delete(late));
	} else if (definition.bind) {
		const cleanup = definition.bind(el, part);
		if (cleanup) cleanups.push(cleanup);
	}
	if (flags & canMakeId && typeof MutationObserver !== "undefined") cleanups.push(followId(kept, el));
	return () => {
		for (let index = 0; index < cleanups.length; index++) cleanups[index]();
		if (kept.binding !== binding) return;
		part.el = kept.binding = void 0;
		if (kept.own !== void 0) readIdLater(kept);
	};
}
function checkShared(part, bound, el) {
	if (!part.key || !bound || bound === el) return;
	queueMicrotask(() => {
		if (part.el !== el || !bound.isConnected || !el.isConnected) return;
		const { parts, label } = ownerOf(part);
		for (const other of parts.values()) if (other.el === bound) return;
		warn(`two "${part.slot}" parts share the key "${part.key}". Give each an id or a unique value.`, {
			component: label,
			id: part.id
		});
	});
}
function ref(part, host) {
	const kept = part;
	if (kept.ref) return kept.ref;
	let current = null;
	let unbind = () => {};
	return kept.ref = (el) => {
		if (el === current) return;
		if (el) checkShared(part, current, el);
		unbind();
		current = el;
		unbind = el ? bind(part, el, host) : () => {};
	};
}
var references = [
	"aria-activedescendant",
	"aria-controls",
	"aria-describedby",
	"aria-details",
	"aria-errormessage",
	"aria-flowto",
	"aria-labelledby",
	"aria-owns",
	"for",
	"headers"
];
var madeId = (part) => definitionOf(part).attrs?.(part.store.get(), view(part, {
	...part.props,
	id: void 0
})).id;
function aliased(part, attrs2) {
	const { owner } = part;
	if (!owner.named?.size || !references.some((name) => attrs2[name])) return attrs2;
	const aliases = aliasesOf(owner, part.store);
	if (!aliases.size) return attrs2;
	const result = { ...attrs2 };
	for (const name of references) {
		const ids = result[name];
		if (ids) result[name] = ids.split(" ").map((id) => aliases.get(id) ?? id).join(" ");
	}
	return result;
}
function aliasesOf(owner, store) {
	const version = renders(store);
	if (owner.aliases?.version === version) return owner.aliases.map;
	const map = /* @__PURE__ */ new Map();
	for (const part of owner.named) {
		const made = madeId(part);
		if (made !== void 0 && made !== part.own) map.set(made, part.own);
	}
	owner.aliases = {
		version,
		map
	};
	return map;
}
function followId(part, el) {
	const id = idOf(el);
	if (part.own !== void 0 || id && id !== part.made) readIdLater(part);
	const existing = idParts.get(el);
	if (!existing) {
		idParts.set(el, part);
		watchIds().observe(el, idWatchOptions);
	} else if (existing instanceof Set) existing.add(part);
	else if (existing !== part) idParts.set(el, /* @__PURE__ */ new Set([existing, part]));
	idBound++;
	let active = true;
	return () => {
		if (!active) return;
		active = false;
		const current = idParts.get(el);
		if (current === part) idParts.delete(el);
		else if (current instanceof Set) {
			current.delete(part);
			if (!current.size) idParts.delete(el);
		}
		if (!--idBound && idWatcher) {
			idWatcher.disconnect();
			idWatcher = void 0;
		}
	};
}
var idWatchOptions = { attributeFilter: ["id"] };
var idParts = /* @__PURE__ */ new WeakMap();
var idWatcher;
var idBound = 0;
function watchIds() {
	if (!idWatcher) idWatcher = new MutationObserver((records) => {
		for (const { target } of records) {
			const entry = idParts.get(target);
			if (entry instanceof Set) for (const part of entry) readIdLater(part);
			else if (entry) readIdLater(entry);
		}
	});
	return idWatcher;
}
function readIdLater(part) {
	const { owner } = part;
	if (!owner.unread) {
		owner.unread = /* @__PURE__ */ new Set();
		afterBind(() => readIds(owner, part.store));
	}
	owner.unread.add(part);
}
function readIds(owner, store) {
	const parts = owner.unread;
	owner.unread = void 0;
	let renamed = owner.renamed === true;
	owner.renamed = void 0;
	for (const part of parts) renamed = rename(part, part.el && idOf(part.el)) || renamed;
	if (renamed) touch(store);
}
function idOf(el) {
	const id = el.id;
	return id && typeof id === "object" ? el.getAttribute("id") : id;
}
function takeOwnId(part, id) {
	if (part.el || typeof id !== "string" || !definitionOf(part).attrs) return;
	if (rename(part, id)) ownerOf(part).renamed = true;
}
function rename(part, id) {
	const made = madeId(part);
	const own = id && id !== made ? id : void 0;
	if (own === part.own) return false;
	const { owner } = part;
	part.own = own;
	owner.named ??= /* @__PURE__ */ new Set();
	if (own === void 0) owner.named.delete(part);
	else owner.named.add(part);
	owner.aliases = void 0;
	return made !== void 0;
}
function ignoredKey(event) {
	return (event.type === "keydown" || event.type === "keyup") && (typeof event.key !== "string" || isComposing(event));
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/watchers.js
var watchers = {};
var earlier = /* @__PURE__ */ new Set();
var watchLater = /* @__PURE__ */ new WeakMap();
function watchWhileKept(instance, parts, definition, options) {
	whenKept(() => {
		let unwatch;
		let waiting;
		let entry;
		if (watchers.add) unwatch = watchers.add(instance, parts, definition, options);
		else if (typeof document !== "undefined") {
			earlier.add(waiting = new WeakRef(instance));
			entry = {
				parts,
				definition,
				options
			};
			watchLater.set(instance, entry);
			if (earlier.size % 1e3 === 0) {
				for (const old of earlier) if (!old.deref()) earlier.delete(old);
			}
		}
		return () => {
			(unwatch ?? entry?.unwatch)?.();
			unwatch = void 0;
			if (entry) entry.unwatch = void 0;
			if (waiting) {
				earlier.delete(waiting);
				waiting = void 0;
			}
		};
	});
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/primitive.js
function definePrimitive(definition) {
	const slots = definition.slots((slot) => slot);
	const keyed = Object.values(slots).some((slot) => Object.values(slot.props ?? {}).some((spec) => (typeof spec === "object" ? spec.kind : spec) === "key"));
	const name = definition.name;
	const label = definition.label ?? name;
	const slotNames = {};
	for (const slot in slots) slotNames[slot] = slot === "root" ? name : `${name}-${slot}`;
	checkRoles(slots, { component: label });
	const make = (initialOptions) => {
		let options = initialOptions;
		const id = initialOptions.id;
		const base = definition.state(options);
		const initialSynced = definition.sync?.(options);
		const store = createStore(initialSynced ? {
			...base,
			...initialSynced
		} : base, definition.live ?? noLive);
		let destroys;
		let optionsListeners;
		const from = {
			component: label,
			id
		};
		const controlled = (definition.controlled ?? [
			"open",
			"value",
			"checked"
		]).filter((key) => key in store.get());
		const paired = definition.options && "form" in definition.options ? controlled.filter((key) => key === "value" || key === "checked") : noControlled;
		checkControlled(from, controlled, options, paired);
		const baseSlots = warnMissing(slots, from);
		let used;
		function use(feature) {
			if (used?.has(feature)) return;
			if (!used) {
				used = /* @__PURE__ */ new Set();
				owner.slots = Object.create(baseSlots);
			}
			used.add(feature);
			Object.assign(owner.slots, feature.slots);
			wake();
			feature.extend?.(api);
		}
		const owner = {
			name,
			label,
			slots: baseSlots,
			slotNames,
			parts: /* @__PURE__ */ new Map(),
			keyed: /* @__PURE__ */ new Map(),
			rank: 0
		};
		const { parts } = owner;
		function keyOf(props = {}) {
			return props.id ?? (props.value == null ? "" : String(props.value));
		}
		let viewedParts;
		function part(slot, props = {}, rendering = false) {
			const key = keyOf(props);
			const entry = owner.keyed.get(slot);
			let found = entry instanceof Map ? entry.get(key) : entry?.key === key ? entry : void 0;
			if (!found) {
				const mapKey = `${slot}:${key}`;
				found = owner.sleeping ? new AsleepPart(slot, key, mapKey, id, store, props, owner) : {
					slot,
					key,
					mapKey,
					id,
					api,
					store,
					props,
					el: void 0,
					owner,
					leases: 0
				};
				enlist(found);
				if (rendering) provisional(found);
			} else if (rendering) return found;
			found.props = props;
			propsRendered(found);
			return found;
		}
		function element(slot, key) {
			if (key === void 0) {
				for (const part2 of ordered(owner).values()) if (part2.slot === slot && part2.el?.isConnected) return part2.el;
				return;
			}
			const el = parts.get(`${slot}:${key}`)?.el;
			return el?.isConnected ? el : void 0;
		}
		const context = {
			id,
			label,
			store,
			options: () => options,
			onOptions: (listener) => {
				(optionsListeners ??= []).push(listener);
			},
			onDestroy: (cleanup) => {
				(destroys ??= []).push(cleanup);
			},
			parts: () => ordered(owner).values(),
			element,
			props: (slot, key = "") => {
				const shown = viewedParts?.[slot];
				return shown && keyOf(shown) === key ? shown : parts.get(`${slot}:${key}`)?.props;
			}
		};
		let api = void 0;
		function build() {
			api = definition.api(context);
			if (keyed) {
				const internal = api.internal ??= {};
				internal.keyOf ??= (value) => itemKey(value);
			}
			owner.api = api;
			connectController(context, api);
			for (const action of definition.agent?.actions ?? []) if (typeof api[action] !== "function") warn(`lists \`${action}\` in \`agent.actions\`, but its api has no such method.`, from);
		}
		let waking = false;
		function wake() {
			const { sleeping } = owner;
			if (!sleeping || waking) return;
			waking = true;
			extendLifecycle(instance, build);
			owner.sleeping = void 0;
			for (const bind of [...sleeping.binds]) bind();
		}
		if (definition.asleep?.(options)) owner.sleeping = {
			wake,
			binds: /* @__PURE__ */ new Set()
		};
		else build();
		let handing = false;
		let following = false;
		let destroyed = false;
		const syncFrom = (options2, state) => withDerived(store, options2, definition.sync?.(options2), state);
		const instance = {
			types: void 0,
			name,
			id,
			get: store.get,
			subscribe: store.subscribe,
			get api() {
				wake();
				return api;
			},
			part,
			use,
			preview(next) {
				const synced = syncFrom({
					...next,
					id
				}, store.get());
				const current = store.get();
				for (const key in synced) if (!sameValue(current[key], synced[key])) return {
					...current,
					...synced
				};
			},
			get derives() {
				return derives(store);
			},
			view(state, read, around) {
				const outer = viewedParts;
				viewedParts = around;
				try {
					return store.view(state, read);
				} finally {
					viewedParts = outer;
				}
			},
			setOptions(next) {
				const held = heldState(store);
				const arriving = next.id === id ? next : {
					...next,
					id
				};
				const shown = following ? syncFrom(arriving, held) : void 0;
				options = arriving;
				checkControlled(from, controlled, options, paired);
				if (owner.sleeping && !definition.asleep(options)) wake();
				const synced = syncFrom(options, held);
				if (shown) {
					const torn = tornKeys(shown, synced, held);
					if (torn.length) emit({
						type: "relay",
						...from,
						keys: torn
					});
				}
				let source;
				handing = true;
				try {
					if (optionsListeners) for (const listener of optionsListeners) source = listener(options, synced) ?? source;
					const landing = heldState(store) === held ? synced : syncFrom(options, heldState(store));
					if (landing) withSource(source, () => store.set(landing, true));
				} finally {
					handing = false;
				}
			},
			startState: (next) => definition.state({
				...next,
				id
			}),
			follow(current) {
				following = true;
				let last;
				let synced;
				const read = (state = heldState(store), before) => {
					if (before) return syncFrom({
						...before,
						id
					}, state);
					if (destroyed) return synced;
					const options2 = current();
					if (last?.options !== options2 || last.state !== state) {
						last = {
							options: options2,
							state
						};
						synced = syncFrom({
							...options2,
							id
						}, state);
					}
					return synced;
				};
				store.follow(read);
				store.subscribe((_, delivered, keys) => {
					if (handing && !delivered && !isMeasuring()) emit({
						type: "relay",
						...from,
						keys: [...keys]
					});
				});
				return read;
			},
			destroy() {
				if (destroyed) return;
				destroyed = true;
				discard(instance);
				if (destroys) whileDestroying(() => {
					for (let index = 0; index < destroys.length; index++) destroys[index]();
				});
				emit({
					type: "instance",
					action: "destroy",
					...from,
					controlled
				});
			}
		};
		standFor(instance, store);
		watchWhileKept(instance, parts, definition, context.options);
		emit({
			type: "instance",
			action: "create",
			...from,
			controlled
		});
		return instance;
	};
	const create = (initialOptions) => withLifecycle(() => make(initialOptions));
	Object.defineProperty(create, "name", { value: name });
	return Object.assign(create, {
		options: definition.options,
		slots
	});
}
function tornKeys(shown, landed, held) {
	const before = shown;
	const after = landed ?? {};
	const base = held;
	return [.../* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(after)])].filter((key) => !sameValue(key in before ? before[key] : base[key], key in after ? after[key] : base[key]));
}
var noLive = [];
var noControlled = [];
var schemas = /* @__PURE__ */ new WeakMap();
function schemaOf(primitive) {
	let schema = schemas.get(primitive);
	if (!schema) {
		const { options, slots = {} } = primitive;
		schema = {
			options: {
				debug: "boolean",
				...options
			},
			slots: Object.fromEntries(Object.entries(slots).map(([slot, def]) => [slot, def.props ?? {}]))
		};
		schemas.set(primitive, schema);
	}
	return schema;
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/change.js
function debug(context, key, value, reason, source) {
	if (context.options().debug) console.debug(`[ui-sdk] ${context.label}#${context.id} ${key}: ${String(value)} (${reason}, ${source})`);
}
function changeFrom(context, source) {
	const { store, options } = context;
	const requested = /* @__PURE__ */ new Map();
	const asked = /* @__PURE__ */ new Map();
	const changing = /* @__PURE__ */ new Map();
	context.onOptions((next, synced) => {
		heardControlled(requested, next);
		if (!synced) return;
		let source2;
		for (const [key, entry] of requested) {
			if (!(key in synced)) continue;
			if (sameValue(synced[key], entry.value)) source2 = entry.source;
			requested.delete(key);
		}
		return source2;
	});
	context.onDestroy(() => forgetControlled(requested));
	return (key, value, details) => {
		if (changing.has(key) && sameValue(changing.get(key), value)) return false;
		const ask = (asked.get(key) ?? 0) + 1;
		asked.set(key, ask);
		const previous = store.get()[key];
		if (sameValue(previous, value)) return false;
		const { reason, event } = details;
		const callbackDetails = createDetails(details, details.source ?? source(reason, event));
		checkEvent(reason, event, {
			component: context.label,
			id: context.id
		});
		debug(context, key, value, reason, callbackDetails.source);
		const current = options();
		const isControlled = current[key] !== void 0;
		const outer = changing.has(key);
		const outerValue = changing.get(key);
		changing.set(key, value);
		try {
			withSource(callbackDetails.source, () => {
				const name = callbackName(key, "Change");
				const callback = current[name];
				if (typeof callback === "function") {
					const prevented = !!event?.defaultPrevented;
					callback(value, callbackDetails);
					checkPrevented(name, prevented, callbackDetails, {
						component: context.label,
						id: context.id
					});
				}
				const askedInside = asked.get(key) !== ask;
				if (!callbackDetails.canceled && !isControlled && !askedInside) store.set({ [key]: value });
			});
		} finally {
			if (outer) changing.set(key, outerValue);
			else changing.delete(key);
		}
		emit({
			type: "change",
			component: context.label,
			id: context.id,
			key,
			value,
			reason,
			source: callbackDetails.source,
			canceled: callbackDetails.canceled,
			controlled: isControlled
		});
		if (callbackDetails.canceled) {
			watchers.cancel?.(context.id, key, callbackDetails.source);
			return false;
		}
		watchers.change?.(context.id, key, value, callbackDetails, previous);
		if (isControlled) {
			requested.set(key, {
				value,
				source: callbackDetails.source
			});
			expectControlled(requested, {
				component: context.label,
				id: context.id,
				key,
				value,
				reason,
				source: callbackDetails.source
			}, () => options()[key]);
		}
		return true;
	};
}
function log(context, key, value, details) {
	const source = details.source ?? resolveSource(details.reason);
	emit({
		type: "change",
		component: context.label,
		id: context.id,
		key,
		value,
		reason: details.reason,
		source,
		canceled: false,
		controlled: false
	});
	debug(context, key, value, details.reason, source);
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/modality.js
var modality = "pointer";
var installed = false;
var scheduled = false;
var lastPointer = "mouse";
var pointerPressed = false;
var forgetPointerPress = () => pointerPressed = false;
var keyTarget = null;
var forgetKeyTarget = () => keyTarget = null;
function noteKey(event) {
	if (event.key !== "Enter" && event.key !== " ") return;
	keyTarget = event.target;
	setTimeout(forgetKeyTarget);
}
function noteKeydown(event) {
	noteKey(event);
	const modifierOnly = event.metaKey || event.ctrlKey || event.altKey || /^(Meta|Control|Alt|Shift)$/.test(event.key);
	if (event.key === "Tab" || !modifierOnly) modality = "keyboard";
}
function notePress(event) {
	modality = "pointer";
	if (!("pointerType" in event)) {
		if (!pointerPressed) lastPointer = "touch";
		return;
	}
	pointerPressed = true;
	setTimeout(forgetPointerPress);
	const type = event.pointerType;
	lastPointer = isSyntheticPointer(event) ? "virtual" : type === "touch" || type === "pen" ? type : "mouse";
}
function install() {
	if (installed || typeof document === "undefined") return;
	installed = true;
	document.addEventListener("keydown", noteKeydown, true);
	document.addEventListener("keyup", noteKey, true);
	document.addEventListener("pointerdown", notePress, true);
	document.addEventListener("touchstart", notePress, {
		capture: true,
		passive: true
	});
	window.addEventListener("blur", (event) => {
		if (event.target === window);
	});
}
function trackInput() {
	if (installed || scheduled) return;
	scheduled = true;
	queueMicrotask(install);
}
function isSyntheticPointer(event) {
	if (event.type === "pointermove") return false;
	if (event.width === 0 && event.height === 0 && event.pressure === 0) return true;
	return event.pointerType === "mouse" && event.width === 1 && event.height === 1 && event.pressure === 0 && event.detail === 0;
}
function clickSource(event) {
	if (event.detail > 0) return lastPointer;
	return !!keyTarget && keyTarget.contains(event.target) ? "keyboard" : "virtual";
}
var currentSource = () => modality === "keyboard" ? "keyboard" : lastPointer;
function sourceOf(event) {
	install();
	if (!event) return currentSource();
	if (!trusted(event)) return "programmatic";
	if (event.type.startsWith("key")) return "keyboard";
	if (event.type.startsWith("touch")) return "touch";
	if (event.type === "click") return clickSource(event);
	const pointerType = event.pointerType;
	if (pointerType === "mouse" || pointerType === "touch" || pointerType === "pen") return isSyntheticPointer(event) ? "virtual" : pointerType;
	if ("button" in event) return lastPointer;
	return currentSource();
}
function restoreFocus(el) {
	install();
	try {
		el.focus({ preventScroll: true });
	} finally {}
}
function moveFocus(el) {
	install();
	try {
		el.focus({ preventScroll: true });
	} finally {}
}
var modalityOf = (opener) => opener === "pointer" || opener === "touch" ? "pointer" : "keyboard";
function trackModality(el, initial, keys = () => []) {
	let current = initial;
	let last;
	const write = (next) => {
		current = next;
		if (el.getAttribute("data-modality") !== next) el.setAttribute("data-modality", next);
	};
	write(initial);
	const onKey = (event) => {
		if (event.metaKey || event.ctrlKey || /^(Meta|Control|Alt|Shift)$/.test(event.key)) return;
		write("keyboard");
	};
	const onDown = () => write("pointer");
	const onMove = (event) => {
		const point = {
			x: event.clientX,
			y: event.clientY
		};
		const moved = last && Math.hypot(point.x - last.x, point.y - last.y) > 2;
		last = point;
		if (moved && current !== "pointer") write("pointer");
	};
	const targets = [el, ...keys().filter((target) => !!target)];
	for (const target of targets) target.addEventListener("keydown", onKey, true);
	el.addEventListener("pointerdown", onDown, true);
	el.addEventListener("pointermove", onMove, true);
	return () => {
		for (const target of targets) target.removeEventListener("keydown", onKey, true);
		el.removeEventListener("pointerdown", onDown, true);
		el.removeEventListener("pointermove", onMove, true);
		el.removeAttribute("data-modality");
	};
}
// node_modules/@ui-sdk/core/dist/foundation/kernel/input-source.js
var changeSource = (reason, event) => resolveSource(reason, event && (() => sourceOf(event)));
function inputSource() {
	trackInput();
	return changeSource;
}
function createChange(context, source = inputSource()) {
	return changeFrom(context, source);
}
// node_modules/@ui-sdk/core/dist/components/button/button.js
function buttonApiBody(context) {
	const { store, options } = context;
	const changeSource = inputSource();
	const write = (key, value, source) => {
		if (sameValue(store.get()[key], value)) return;
		store.set({ [key]: value });
		log(context, key, value, {
			reason: "action",
			source
		});
	};
	announcePending(context, () => store.get().pending);
	return { internal: { press(event, action = (details) => options().action?.(event, details)) {
		const state = store.get();
		if (isDisabled(state) || state.pending) return event?.preventDefault();
		const source = changeSource("action", event);
		write("error", void 0, source);
		runAction(action, source, {
			pending: (pending) => write("pending", pending, source),
			done: () => {},
			failed: (error) => write("error", error, source)
		});
	} } };
}
var buttonApi = buttonApiBody;
var button = /* @__PURE__ */ definePrimitive({
	name: "button",
	options: {
		disabled: "boolean",
		focusableWhenDisabled: "boolean",
		type: "string",
		pendingAnnouncement: "string",
		action: "action"
	},
	state: (options) => ({
		disabled: !!options.disabled,
		formDisabled: false,
		focusableWhenDisabled: !!options.focusableWhenDisabled,
		type: options.type ?? "button",
		element: "unknown",
		pending: false,
		error: void 0
	}),
	sync: (options) => ({
		disabled: !!options.disabled,
		focusableWhenDisabled: !!options.focusableWhenDisabled,
		type: options.type ?? "button"
	}),
	api: (context) => buttonApi(context),
	slots: (slot) => ({ root: slot({
		...buttonRole((state) => state.element),
		focus: "tab-stop",
		state: (state) => ({
			disabled: isDisabled(state),
			pending: state.pending,
			error: state.error
		}),
		attrs: (state) => ({
			...buttonElementAttrs(state.element, {
				type: state.type,
				disabled: isDisabled(state),
				focusable: state.focusableWhenDisabled
			}),
			...state.pending && !isDisabled(state) && { "aria-disabled": "true" },
			"aria-busy": state.pending ? "true" : void 0,
			"data-disabled": isDisabled(state) ? "" : void 0,
			"data-pending": state.pending ? "" : void 0
		}),
		press: ({ api }, event) => api.internal.press(event),
		on: {
			keydown: (event, { el }) => buttonKeydown(event, el),
			keyup: (event, { el }) => buttonKeyup(event, el)
		},
		bind(el, { store }) {
			store.set({ element: buttonElement(el) });
			return watchFormDisabled(el, store);
		}
	}) })
});
// node_modules/@ui-sdk/core/dist/foundation/kernel/controlled-lists.js
var keysByPrimitive = /* @__PURE__ */ new WeakMap();
function keysOf(primitive) {
	let keys = keysByPrimitive.get(primitive);
	if (keys) return keys;
	const options = schemaOf(primitive).options;
	const controlled = Object.keys(options).filter((key) => defaultName(key) in options || callbackName(key, "Change") in options);
	const defaults = new Set(controlled.map(defaultName));
	keys = {
		controlled,
		data: Object.keys(options).filter((key) => {
			const spec = options[key];
			const kind = typeof spec === "object" ? spec.kind : spec;
			return (kind === "value" || kind === "list") && !controlled.includes(key) && !defaults.has(key);
		})
	};
	keysByPrimitive.set(primitive, keys);
	return keys;
}
function readAll(value, path) {
	if (typeof value !== "object" || value === null || path.includes(value)) return;
	path.push(value);
	if (Array.isArray(value)) for (let index = 0; index < value.length; index++) readAll(value[index], path);
	else if (isPlainObject(value)) for (const key in value) readAll(value[key], path);
	path.pop();
}
function trackList(list, memo) {
	let read = false;
	return memo(() => {
		readAll(list, []);
		if (!read) {
			read = true;
			return list;
		}
		return markChangedInPlace([...list]);
	});
}
function createListSnapshots(primitive, memo) {
	const keys = keysOf(primitive);
	if (!keys.controlled.length && !keys.data.length) return (options) => options;
	let snapshots;
	let trackers;
	return (options) => {
		const given = options;
		let swapped;
		for (const key of keys.controlled) {
			const list = given[key];
			if (!Array.isArray(list)) continue;
			const items = [...list];
			snapshots ??= {};
			let snapshot = snapshots[key];
			if (!snapshot || !sameValue(snapshot, items)) snapshots[key] = snapshot = items;
			swapped ??= { ...given };
			swapped[key] = snapshot;
		}
		for (const key of keys.data) {
			const list = given[key];
			if (!Array.isArray(list)) {
				if (trackers && key in trackers) delete trackers[key];
				continue;
			}
			trackers ??= {};
			let tracker = trackers[key];
			if (tracker?.list !== list) trackers[key] = tracker = {
				list,
				handed: trackList(list, memo)
			};
			const handed = tracker.handed();
			if (handed === list) continue;
			swapped ??= { ...given };
			swapped[key] = handed;
		}
		return swapped ?? options;
	};
}
// node_modules/@ui-sdk/solid/dist/solid/use-primitive.jsx
var eventProps = {
	beforeinput: "onBeforeInput",
	beforematch: "onBeforeMatch",
	blur: "onBlur",
	change: "onChange",
	click: "onClick",
	contextmenu: "onContextMenu",
	copy: "onCopy",
	cut: "onCut",
	dblclick: "onDblClick",
	drop: "onDrop",
	error: "onError",
	focus: "onFocus",
	focusin: "onFocusIn",
	focusout: "onFocusOut",
	input: "onInput",
	invalid: "onInvalid",
	keydown: "onKeyDown",
	keyup: "onKeyUp",
	load: "onLoad",
	mousedown: "onMouseDown",
	paste: "onPaste",
	pointerdown: "onPointerDown",
	pointerenter: "onPointerEnter",
	pointerleave: "onPointerLeave",
	pointermove: "onPointerMove",
	pointerup: "onPointerUp",
	reset: "onReset",
	scroll: "onScroll",
	select: "onSelect",
	submit: "onSubmit",
	toggle: "onToggle",
	wheel: "onWheel"
};
var propOf = (type) => eventProps[type] ?? `on${type[0].toUpperCase()}${type.slice(1)}`;
function callHandler(handler, event, ...extra) {
	if (Array.isArray(handler)) return handler[0](handler[1], event, ...extra);
	if (typeof handler === "function") return handler(event, ...extra);
}
var booleans = /* @__PURE__ */ new Set([
	"hidden",
	"disabled",
	"readonly",
	"required",
	"inert",
	"multiple"
]);
function toSolidProps(attrs) {
	let needsCopy = false;
	for (const name in attrs) if (attrs[name] === void 0 || name === "checked" || name === "style") {
		needsCopy = true;
		break;
	}
	if (!needsCopy) return attrs;
	const props = {};
	for (const name in attrs) {
		const value = attrs[name];
		if (value === void 0) continue;
		if (name === "checked") props["defaultChecked"] = true;
		else if (name === "style") props.style = styleObject(value);
		else props[name] = value;
	}
	return props;
}
function styleObject(css) {
	const style = {};
	for (const declaration of css.split(";")) {
		const index = declaration.indexOf(":");
		if (index > 0) style[declaration.slice(0, index).trim()] = declaration.slice(index + 1).trim();
	}
	return style;
}
function mergeStyles(user, part) {
	const combine = (style) => ({
		...typeof style === "string" ? styleObject(style) : style,
		...part
	});
	return typeof user === "function" ? (state) => combine(user(state)) : combine(user);
}
var trackers = /* @__PURE__ */ new WeakMap();
var deliveries = /* @__PURE__ */ new WeakMap();
function readPart(instance, part, defines, read) {
	const delivery = deliveries.get(instance);
	const slot = delivery?.slots?.[part.slot];
	if (!slot || slot[defines]) delivery?.track(part);
	return read();
}
function createStoreObjects() {
	const seen = {};
	return (options) => {
		let swapped;
		for (const key in options) {
			const value = options[key];
			if (typeof value !== "object" || value === null || Array.isArray(value) || !value[$PROXY]) continue;
			const fields = Object.entries(value).flat();
			const last = seen[key];
			if (!last || last.from !== value) {
				seen[key] = {
					from: value,
					fields,
					handed: value
				};
				continue;
			}
			if (!sameValue(last.fields, fields)) {
				last.fields = fields;
				last.handed = { ...value };
			}
			if (last.handed !== value) (swapped ??= { ...options })[key] = last.handed;
		}
		return swapped ?? options;
	};
}
function sameRecord(a, b) {
	if (a === b) return true;
	let count = 0;
	for (const key in a) {
		if (!(key in b) || !sameValue(a[key], b[key])) return false;
		count++;
	}
	for (const _ in b) count--;
	return count === 0;
}
function sameProps(a, b) {
	const one = a;
	const other = b;
	if (one === other) return true;
	for (const key in one) if (!Object.is(one[key], other[key])) return false;
	for (const key in other) if (!(key in one)) return false;
	return true;
}
function claim(entry, props) {
	if (props === entry.props) entry.primaryUsers++;
	else (entry.others ??= []).push(props);
	return () => {
		if (props === entry.props) {
			if (--entry.primaryUsers > 0) return false;
			const next = entry.others?.shift();
			if (!next) return true;
			entry.props = next;
			entry.primaryUsers = 1;
			for (let index2 = entry.others.length - 1; index2 >= 0; index2--) if (entry.others[index2] === next) {
				entry.others.splice(index2, 1);
				entry.primaryUsers++;
			}
			return false;
		}
		const index = entry.others?.indexOf(props) ?? -1;
		if (index >= 0) entry.others.splice(index, 1);
		return entry.primaryUsers === 0 && !entry.others?.length;
	};
}
function createTracker(instance, owner) {
	const entries = /* @__PURE__ */ new Map();
	return (name, props) => {
		const part = untrack(() => instance.part(name, props()));
		let entry = entries.get(part);
		if (!entry) entries.set(part, entry = createTracked(instance, owner, part, name, props));
		const current = entry;
		const release2 = claim(current, props);
		if (getOwner()) onCleanup(() => {
			if (!release2() || entries.get(part) !== current) return;
			current.dispose();
			entries.delete(part);
		});
		return entry;
	};
}
function lazyCounter(name) {
	let read;
	let write;
	return [() => {
		if (!read) {
			const [get, set] = runWithOwner(null, () => createSignal(0, {
				ownedWrite: true,
				name
			}));
			read = get;
			write = set;
		}
		return read();
	}, () => {
		write?.((count) => count + 1);
	}];
}
function createTracked(instance, owner, part, name, props) {
	const [tick, bumpTick] = lazyCounter(`${name} tick`);
	const [attrsTick, bumpAttrsTick] = lazyCounter(`${name} attrs tick`);
	const [presence, bumpPresence] = lazyCounter(`${name} present`);
	let answers;
	const notify = (liveOnly, delivered) => {
		if (delivered) return;
		if (answers && answers.size > 0) {
			for (const [props2, shown] of answers.values()) if (present(subscribed, props2) !== shown) {
				answers.clear();
				bumpPresence();
				break;
			}
		}
		bumpTick();
		if (!liveOnly) bumpAttrsTick();
	};
	let rebinds;
	let subscribed = part;
	let unsubscribe = subscribe(part, notify);
	let selected;
	let seen = part.props;
	let next;
	let disposed = false;
	const follow = (part2, from) => {
		if (from !== entry.props) return;
		const target = next?.part ?? subscribed;
		if (part2 === target && sameProps(part2.props, seen)) return;
		selected ??= selectedKeys(subscribed, seen);
		const values = selectedKeys(part2);
		if (part2 === target && values === (next?.selected ?? selected)) {
			seen = part2.props;
			return;
		}
		seen = part2.props;
		const waiting = next !== void 0;
		next = {
			part: part2,
			selected: values,
			writes: writes(part2.store)
		};
		if (waiting) return;
		whenSettled(() => {
			const taken = next;
			next = void 0;
			if (disposed || !taken || taken.part === subscribed && taken.selected === selected) return;
			if (taken.part !== subscribed && rebinds) for (const rebind of rebinds) rebind(taken.part);
			subscribed = taken.part;
			selected = taken.selected;
			unsubscribe();
			unsubscribe = subscribe(taken.part, notify);
			if (writes(taken.part.store) !== taken.writes) notify(false, false);
		});
	};
	let scope = null;
	let disposeScope;
	const scopeOwner = () => {
		if (!disposeScope) disposeScope = runWithOwner(owner(), () => createRoot((dispose) => {
			scope = getOwner();
			return dispose;
		}));
		return scope;
	};
	let stateReader;
	const entry = {
		part,
		props,
		primaryUsers: 0,
		owner: scopeOwner,
		tick,
		attrsTick,
		present(part2, from) {
			presence();
			const props2 = from === noProps ? part2.props : { ...part2.props };
			const shown = present(part2, props2);
			(answers ??= /* @__PURE__ */ new Map()).set(from, [props2, shown]);
			return shown;
		},
		state(key) {
			stateReader ??= stateMemos(instance, name, () => entry.props, tick, scopeOwner, follow);
			return stateReader(key);
		},
		follow,
		onRebind(rebind) {
			(rebinds ??= /* @__PURE__ */ new Set()).add(rebind);
			return () => rebinds?.delete(rebind);
		},
		dispose() {
			disposed = true;
			unsubscribe();
			disposeScope?.();
		}
	};
	return entry;
}
function stateMemos(instance, name, propsOf, tick, owner, follow) {
	let all;
	let keys;
	return (key) => {
		keys ??= /* @__PURE__ */ new Map();
		let memo = keys.get(key);
		if (!memo) {
			memo = runWithOwner(owner(), () => {
				const read = all ??= createMemo(() => {
					tick();
					const props = propsOf();
					const part = instance.part(name, props());
					follow?.(part, props);
					return readPart(instance, part, "state", () => partState(part, part.props));
				}, {
					equals: sameSlotState,
					name: `${name} state`
				});
				return createMemo(() => read()[key], {
					equals: sameSlotState,
					name: `${name} state.${key}`
				});
			});
			keys.set(key, memo);
		}
		return memo();
	};
}
function slotProps(user, own, attrs, state, render = false) {
	const element = state !== void 0;
	const has = (key) => !(element && key === "render") && (key in own || key in untrack(attrs) || key in user);
	const read = (key) => {
		if (key in own) return own[key];
		if (key === "id" && user.id != null) return user.id;
		if (key === "style" && key in untrack(attrs) && user.style != null) return mergeStyles(user.style, attrs().style);
		if (key in untrack(attrs)) {
			const value = attrs()[key];
			return render && value === "" && booleans.has(key) ? true : value;
		}
		return key in user || key === "children" || key === "render" ? user[key] : attrs()[key];
	};
	const get = element ? (key) => key === "class" || key === "style" ? resolve(read(key), state) : key === "children" ? resolveChildren(read(key), state) : key === "render" ? void 0 : read(key) : read;
	const proxy = new Proxy({}, {
		get: (_, key) => typeof key === "string" ? get(key) : key === $PROXY ? proxy : void 0,
		has: (_, key) => typeof key === "string" ? has(key) : key === $PROXY,
		ownKeys() {
			const keys = new Set(Object.keys(attrs()));
			for (const key in own) keys.add(key);
			for (const key of Reflect.ownKeys(user)) if (typeof key === "string" && !(element && key === "render")) keys.add(key);
			return [...keys];
		},
		getOwnPropertyDescriptor(_, key) {
			if (typeof key !== "string" || !has(key)) return;
			return {
				enumerable: true,
				configurable: true,
				get: () => get(key)
			};
		}
	});
	return proxy;
}
var resolve = (value, state) => typeof value === "function" ? value(state) : value;
var resolveChildren = (value, state) => typeof value === "function" && value.length > 0 ? value(state) : value;
var settling;
function whenSettled(bind) {
	if (settling) {
		settling.push(bind);
		return;
	}
	const binds = settling = [bind];
	runWithOwner(null, () => onSettled(() => {
		settling = void 0;
		let failed;
		for (const bind2 of binds) try {
			bind2();
		} catch (error) {
			failed ??= { error };
		}
		if (failed) throw failed.error;
	}));
}
function slotParts(instance, tracked, name, props, user, memoize = true) {
	const partOf = () => instance.part(name, props());
	const first = tracked.part;
	const own = {};
	for (const type in handlers(first)) {
		const prop = propOf(type);
		own[prop] = (event) => untrack(() => {
			callHandler(user[prop], event);
			if (!event.defaultPrevented) handlers(partOf())[type]?.(event);
		});
	}
	let element = null;
	let attached = null;
	let bound = ref(first, {
		by: "framework",
		attaches: "all"
	});
	const attach = (el) => {
		attached = el;
		hand(bound, el);
	};
	const settled = (el) => el.isConnected && !isHydrating();
	const bind = (el) => {
		element = el;
		if (settled(el)) return attach(el);
		whenSettled(() => {
			if (element !== el || attached === el) return;
			if (settled(el)) return attach(el);
			queueMicrotask(() => {
				if (element === el && attached !== el) attach(el);
			});
		});
	};
	const rebind = (part) => {
		if (untrack(partOf).key !== part.key) return;
		const next = ref(part, {
			by: "framework",
			attaches: "all"
		});
		if (next === bound) return;
		release(bound, attached);
		bound = next;
		if (attached) hand(bound, attached);
	};
	const offRebind = tracked.onRebind(rebind);
	onCleanup(() => {
		offRebind();
		if (attached) release(bound, attached);
		element = attached = null;
	});
	const userRef = untrack(() => user.ref);
	own.ref = userRef ? [userRef, bind] : bind;
	const computeAttrs = () => {
		tracked.attrsTick();
		const part = partOf();
		tracked.follow(part, props);
		takeOwnId(part, user.id);
		return toSolidProps(yieldToAuthor(readPart(instance, part, "attrs", () => attrs(part, part.props)), (name2) => user[name2] != null));
	};
	return [own, memoize ? createMemo(computeAttrs, {
		lazy: false,
		equals: sameRecord,
		name: `${name} attrs`
	}) : computeAttrs];
}
var noProps = () => ({});
var holders = /* @__PURE__ */ new WeakMap();
var hand = (bound, el) => {
	holders.set(bound, el);
	bound(el);
};
var release = (bound, el) => {
	if (holders.get(bound) === el) {
		holders.delete(bound);
		bound(null);
	}
};
function usePrimitive(primitive, options) {
	const id = `ui-sdk-${createUniqueId()}`;
	const snapshot = createListSnapshots(primitive, (compute) => runWithOwner(null, () => createMemo(compute)));
	const storeObjects = createStoreObjects();
	let initial = untrack(() => storeObjects(snapshot({
		...options(),
		id
	})));
	const instance = untrack(() => primitive(initial));
	onCleanup(() => instance.destroy());
	const current = createMemo(() => storeObjects(snapshot({
		...options(),
		id
	})), {
		equals: sameRecord,
		name: "options"
	});
	const delivered = instance.follow(() => untrack(current));
	const rootOwner = getOwner();
	let lazyOwner = isHydrating() ? createRoot(() => getOwner()) : void 0;
	const getLazyOwner = () => {
		if (lazyOwner === void 0) lazyOwner = runWithOwner(rootOwner, () => createRoot(() => getOwner()));
		return lazyOwner;
	};
	const syncedKeys = createMemo(() => {
		current();
		const synced = delivered();
		if (!synced) return "";
		let keys = "";
		for (const key in synced) keys += `${key}\0`;
		return keys;
	}, { name: "synced keys" });
	let marks;
	const getMarks = () => {
		if (marks) return marks;
		const created = untrack(() => runWithOwner(getLazyOwner(), () => {
			let before;
			return createProjection((draft) => {
				const next = current();
				if (before) touched(delivered(void 0, before), delivered(), (name) => {
					draft[name] = (draft[name] ?? 0) + 1;
				});
				before = next;
			}, {});
		}));
		marks = created;
		return created;
	};
	deliveries.set(instance, {
		track(part) {
			if (!untrack(syncedKeys)) {
				syncedKeys();
				return;
			}
			const names = followed(part, untrack(delivered), part.props);
			if (names.length === 1) {
				syncedKeys();
				return;
			}
			const active = getMarks();
			for (const name of names) active[name];
		},
		slots: primitive.slots
	});
	createEffect(current, (next) => {
		const made = initial;
		initial = void 0;
		if (!made || !sameRecord(made, next)) untrack(() => instance.setOptions(next));
	}, { name: "options" });
	const track = createTracker(instance, getLazyOwner);
	trackers.set(instance, track);
	return {
		primitive,
		instance,
		get api() {
			return instance.api;
		},
		get state() {
			return instance.get();
		},
		present(name, props = noProps) {
			const tracked = track(name, props);
			const part = instance.part(name, props());
			tracked.follow(part, props);
			return readPart(instance, part, "present", () => tracked.present(part, props));
		},
		slot(name, props = noProps, user = {}) {
			const [own, attrs] = slotParts(instance, track(name, props), name, props, user);
			return slotProps(user, own, attrs);
		}
	};
}
function rootScope(root) {
	const render = root;
	const label = `<${root.name || "Root"}>`;
	const scoped = (props) => createMemo(() => untrack(() => render(props), label), { name: root.name });
	Object.defineProperty(scoped, "name", { value: root.name });
	return scoped;
}
function slotState(instance, tracked, name, props) {
	let read = tracked.state;
	if (props !== tracked.props) {
		let owner = null;
		const dispose = runWithOwner(tracked.owner(), () => createRoot((dispose2) => {
			owner = getOwner();
			return dispose2;
		}));
		if (getOwner()) onCleanup(dispose);
		read = stateMemos(instance, name, () => props, tracked.tick, () => owner);
	}
	return new Proxy({}, { get: (_, key) => typeof key === "string" ? read(key) : void 0 });
}
var elements = /* @__PURE__ */ new Map();
function elementOf(tag) {
	let element = elements.get(tag);
	if (!element) {
		element = dynamic(() => tag, { static: true });
		elements.set(tag, element);
	}
	return element;
}
var namespaces = {
	svg: "http://www.w3.org/2000/svg",
	mathml: "http://www.w3.org/1998/Math/MathML"
};
var skipRender = (key) => key === "render";
function createElement(tag, user, own, attrs, state) {
	const el = SVGElements.has(tag) ? document.createElementNS(namespaces.svg, tag) : MathMLElements.has(tag) ? document.createElementNS(namespaces.mathml, tag) : document.createElement(tag);
	const staticClass = untrack(() => isStatic(user, "class") && typeof user.class !== "function");
	const staticStyle = untrack(() => isStatic(user, "style") && typeof user.style !== "function");
	const noId = untrack(() => isStatic(user, "id") && user.id == null);
	const noStyle = staticStyle && untrack(() => user.style == null);
	const part = noId && noStyle ? attrs : () => {
		const current = attrs();
		const id = user.id;
		const style = "style" in current ? resolve(user.style, state) : void 0;
		if (id == null && style == null) return current;
		const merged = { ...current };
		if (id != null) merged.id = id;
		if (style != null) merged.style = mergeStyles(style, current.style);
		return merged;
	};
	if (staticClass && staticStyle) spread(el, [
		user,
		part,
		own
	], true, skipRender);
	else {
		const resolved = () => {
			const { class: classes, style } = user;
			const hasClass = typeof classes === "function";
			const hasStyle = typeof style === "function" && !("style" in attrs());
			if (!hasClass && !hasStyle) return;
			return hasClass && hasStyle ? {
				class: classes(state),
				style: style(state)
			} : hasClass ? { class: classes(state) } : { style: style(state) };
		};
		spread(el, [
			user,
			resolved,
			part,
			own
		], true, skipRender);
	}
	const content = untrack(() => isStatic(user, "children") ? user.children : () => user.children);
	if (typeof content === "function") insert(el, () => resolveChildren(user.children, state));
	else if (content != null) insert(el, content);
	return el;
}
function renderElement(tag, user, own, attrs, state) {
	const make = (render2) => {
		if (typeof render2 === "function") {
			const props = slotProps(user, own, attrs, state, true);
			return createMemo(() => render2(props, state), { lazy: false });
		}
		if (isHydrating() || untrack(() => user.is ?? user.xmlns) != null) {
			const Tag = elementOf(tag);
			return createComponent(Tag, merge$2(() => {
				return slotProps(user, own, attrs, state);
			}));
		}
		return createElement(tag, user, own, attrs, state);
	};
	if (untrack(() => isStatic(user, "render"))) return make(untrack(() => user.render));
	const render = createMemo(() => user.render, { transparent: true });
	return createMemo(() => {
		const current = render();
		return untrack(() => make(current));
	}, { transparent: true });
}
function renderStatic(tag, view, user) {
	const current = createMemo(view);
	return renderElement(tag, user, {}, createMemo(() => toSolidProps(current().attrs)), new Proxy({}, { get: (_, key) => current().state[key] }));
}
function provided(element) {
	return element;
}
var scopes = /* @__PURE__ */ new WeakMap();
function scopeOf(primitive) {
	let context = scopes.get(primitive);
	if (!context) scopes.set(primitive, context = createContext(null));
	return context;
}
var kindOf = (spec) => typeof spec === "string" ? spec : typeof spec === "object" ? spec.kind : "value";
var fromOf = (spec, key) => {
	if (typeof spec !== "object") return;
	const [slot, prop = key] = spec.from.split(".");
	return {
		slot,
		prop
	};
};
var providers = /* @__PURE__ */ new WeakMap();
function providersOf(primitive) {
	let slots = providers.get(primitive);
	if (!slots) {
		const schema = schemaOf(primitive);
		slots = new Set(Object.values(schema.slots).flatMap((props) => Object.entries(props).flatMap(([key, spec]) => fromOf(spec, key)?.slot ?? [])));
		providers.set(primitive, slots);
	}
	return slots;
}
var keyedSlots = /* @__PURE__ */ new WeakMap();
function keyedOf(primitive) {
	let slots = keyedSlots.get(primitive);
	if (!slots) {
		const schema = schemaOf(primitive);
		slots = new Set(Object.entries(schema.slots).flatMap(([slot, props]) => Object.values(props).some((spec) => kindOf(spec) === "key") ? [slot] : []));
		keyedSlots.set(primitive, slots);
	}
	return slots;
}
var pascal = (name) => name.replace(/(^|-)(\w)/g, (_, _dash, char) => char.toUpperCase());
function pick(props, schema) {
	const named = {};
	for (const key in schema) {
		const value = props[key];
		if (value !== void 0) named[key] = value;
	}
	return named;
}
function needsState(user) {
	return untrack(() => !isStatic(user, "render") || typeof user.render === "function" || !isStatic(user, "class") || typeof user.class === "function" || !isStatic(user, "style") || typeof user.style === "function" || !isStatic(user, "children") || typeof user.children === "function");
}
function renderSlot(owner, slot, part, props, tag) {
	const { instance } = owner;
	const tracked = trackers.get(instance)(slot, part);
	const element = () => {
		const stateful = isHydrating() || needsState(props);
		const direct = !stateful && untrack(() => props.is == null && props.xmlns == null);
		const [own, attrs] = slotParts(instance, tracked, slot, part, props, !direct);
		return renderElement(tag, props, own, attrs, stateful ? slotState(instance, tracked, slot, part) : void 0);
	};
	const definition = owner.primitive.slots?.[slot];
	if (definition && !definition.present) return element();
	const present = () => {
		const current = instance.part(slot, part());
		tracked.follow(current, part);
		return readPart(instance, current, "present", () => tracked.present(current, part));
	};
	return createComponent(Show, {
		get when() {
			return present();
		},
		get children() {
			return element();
		}
	});
}
function usePart(handle, slot, part = noProps, props = {}, tag = "div") {
	const primitive = typeof handle === "function" ? handle : handle.primitive;
	const Scope = scopeOf(primitive);
	const scope = useContext(Scope);
	const owner = typeof handle === "function" ? scope?.handle : handle;
	if (!owner) throw new Error(`The ${slot} part must be used inside its primitive's root.`);
	const slotProps2 = part;
	const provides = providersOf(primitive).has(slot);
	if (owner === scope?.handle && !provides) return renderSlot(owner, slot, slotProps2, props, tag);
	const inherited = owner === scope?.handle ? scope.around : {};
	const aroundProps = keyedOf(primitive).has(slot) ? () => ({
		...slotProps2(),
		value: slotProps2().id
	}) : slotProps2;
	const around = provides ? {
		...inherited,
		[slot]: aroundProps
	} : inherited;
	return provided(createComponent(Scope, {
		value: {
			handle: owner,
			around
		},
		get children() {
			return renderSlot(owner, slot, slotProps2, props, tag);
		}
	}));
}
function useAround(primitive, slot) {
	return useContext(scopeOf(primitive))?.around[slot];
}
function useNearest(primitive) {
	return useContext(scopeOf(primitive))?.handle;
}
function providePrimitive(handle, children2) {
	const Scope = scopeOf(handle.primitive);
	return provided(createComponent(Scope, {
		value: {
			handle,
			around: {}
		},
		get children() {
			return children2();
		}
	}));
}
function createParts(primitive, tags) {
	const schema = schemaOf(primitive);
	const Scope = scopeOf(primitive);
	const name = pascal(primitive.name);
	const parts = {};
	const rootTag = tags.root;
	const rootProps = schema.slots.root ?? {};
	const hasRootProps = Object.keys(rootProps).length > 0;
	const rootOmit = /* @__PURE__ */ new Set([...Object.keys(schema.options), ...Object.keys(rootProps)]);
	parts.Root = rootScope((props) => {
		const handle = usePrimitive(primitive, () => pick(props, schema.options));
		if (rootTag) {
			const rest = omit(props, (key) => rootOmit.has(key));
			return usePart(handle, "root", hasRootProps ? () => pick(props, rootProps) : noProps, rest, rootTag);
		}
		return providePrimitive(handle, () => props.children);
	});
	for (const [slot, tag] of Object.entries(tags)) {
		if (slot === "root") continue;
		const propsSchema = schema.slots[slot] ?? {};
		const schemaKeys = Object.keys(propsSchema);
		const hasProps = schemaKeys.length > 0;
		const hasOmit = schemaKeys.some((key) => key !== "id");
		const ids = schemaKeys.filter((key) => kindOf(propsSchema[key]) === "id");
		const keyProp = schemaKeys.find((key) => kindOf(propsSchema[key]) === "key");
		const froms = [];
		for (const key of schemaKeys) {
			const from = fromOf(propsSchema[key], key);
			if (from) froms.push([key, from]);
		}
		const required = Object.entries(propsSchema).flatMap(([key, spec]) => typeof spec === "object" && spec.required ? fromOf(spec, key)?.slot ?? [] : []);
		parts[pascal(slot)] = (props) => {
			const scope = useContext(Scope);
			if (!scope) throw new Error(`<${name}${pascal(slot)}> must be used inside <${name}>.`);
			for (const parent of required) if (!scope.around[parent]) throw new Error(`<${name}${pascal(slot)}> must be used inside <${name}${pascal(parent)}>.`);
			if (!hasProps) return usePart(scope.handle, slot, noProps, props, tag);
			let made;
			if (ids.length > 0) {
				made = {};
				for (const key of ids) made[key] = createUniqueId();
			}
			const part = () => {
				const named = pick(props, propsSchema);
				if (made) {
					for (const key of ids) if (named[key] === void 0) named[key] = made[key];
				}
				for (const [key, from] of froms) if (named[key] === void 0) {
					const value = scope.around[from.slot]?.()[from.prop];
					if (value !== void 0) named[key] = value;
				}
				if (keyProp) named.id = scope.handle.api.internal.keyOf(named[keyProp]);
				return named;
			};
			const element = hasOmit ? omit(props, (key) => key !== "id" && key in propsSchema) : props;
			return usePart(scope.handle, slot, part, element, tag);
		};
	}
	return parts;
}
function createChildFlag() {
	let present = false;
	const [version, setVersion] = createSignal(0, { ownedWrite: true });
	return [() => {
		version();
		return present;
	}, (next) => {
		present = next;
		setVersion((count) => count + 1);
	}];
}
function ownChildren(render) {
	const [present, register] = createChildFlag();
	const resolved = children(() => render(register));
	return [resolved, () => (resolved(), present())];
}
function mayHaveProp(props, key, allowNull = false) {
	return untrack(() => !isStatic(props, key) || (allowNull ? props[key] !== void 0 : props[key] != null));
}
// node_modules/@ui-sdk/solid/dist/solid/button.jsx
var Button$1 = /* @__PURE__ */ rootScope(function Button2(props) {
	return usePart(usePrimitive(button, () => ({
		disabled: props.disabled,
		focusableWhenDisabled: props.focusableWhenDisabled,
		type: props.type,
		pendingAnnouncement: props.pendingAnnouncement,
		debug: props.debug,
		action: (event, details) => callHandler(props.onClick, event, details)
	})), "root", void 0, omit(props, "disabled", "focusableWhenDisabled", "type", "pendingAnnouncement", "debug", "onClick"), "button");
});
// node_modules/clsx/dist/clsx.mjs
function r(e) {
	var t, f, n = "";
	if ("string" == typeof e || "number" == typeof e) n += e;
	else if ("object" == typeof e) if (Array.isArray(e)) {
		var o = e.length;
		for (t = 0; t < o; t++) e[t] && (f = r(e[t])) && (n && (n += " "), n += f);
	} else for (f in e) e[f] && (n && (n += " "), n += f);
	return n;
}
function clsx() {
	for (var e, t, f = 0, n = "", o = arguments.length; f < o; f++) (e = arguments[f]) && (t = r(e)) && (n && (n += " "), n += t);
	return n;
}
// node_modules/class-variance-authority/dist/index.mjs
/**
* Copyright 2022 Joe Bell. All rights reserved.
*
* This file is licensed to you under the Apache License, Version 2.0
* (the "License"); you may not use this file except in compliance with the
* License. You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
* WARRANTIES OR REPRESENTATIONS OF ANY KIND, either express or implied. See the
* License for the specific language governing permissions and limitations under
* the License.
*/ var falsyToString = (value) => typeof value === "boolean" ? `${value}` : value === 0 ? "0" : value;
var cx = clsx;
var cva = (base, config) => (props) => {
	var _config_compoundVariants;
	if ((config === null || config === void 0 ? void 0 : config.variants) == null) return cx(base, props === null || props === void 0 ? void 0 : props.class, props === null || props === void 0 ? void 0 : props.className);
	const { variants, defaultVariants } = config;
	const getVariantClassNames = Object.keys(variants).map((variant) => {
		const variantProp = props === null || props === void 0 ? void 0 : props[variant];
		const defaultVariantProp = defaultVariants === null || defaultVariants === void 0 ? void 0 : defaultVariants[variant];
		if (variantProp === null) return null;
		const variantKey = falsyToString(variantProp) || falsyToString(defaultVariantProp);
		return variants[variant][variantKey];
	});
	const propsWithoutUndefined = props && Object.entries(props).reduce((acc, param) => {
		let [key, value] = param;
		if (value === void 0) return acc;
		acc[key] = value;
		return acc;
	}, {});
	return cx(base, getVariantClassNames, config === null || config === void 0 ? void 0 : (_config_compoundVariants = config.compoundVariants) === null || _config_compoundVariants === void 0 ? void 0 : _config_compoundVariants.reduce((acc, param) => {
		let { class: cvClass, className: cvClassName, ...compoundVariantOptions } = param;
		return Object.entries(compoundVariantOptions).every((param) => {
			let [key, value] = param;
			return Array.isArray(value) ? value.includes({
				...defaultVariants,
				...propsWithoutUndefined
			}[key]) : {
				...defaultVariants,
				...propsWithoutUndefined
			}[key] === value;
		}) ? [
			...acc,
			cvClass,
			cvClassName
		] : acc;
	}, []), props === null || props === void 0 ? void 0 : props.class, props === null || props === void 0 ? void 0 : props.className);
};
// node_modules/tailwind-merge/dist/bundle-mjs.mjs
/**
* Concatenates two arrays faster than the array spread operator.
*/
var concatArrays = (array1, array2) => {
	const combinedArray = new Array(array1.length + array2.length);
	for (let i = 0; i < array1.length; i++) combinedArray[i] = array1[i];
	for (let i = 0; i < array2.length; i++) combinedArray[array1.length + i] = array2[i];
	return combinedArray;
};
var createClassValidatorObject = (classGroupId, validator) => ({
	classGroupId,
	validator
});
var createClassPartObject = (nextPart = /* @__PURE__ */ new Map(), validators = null, classGroupId) => ({
	nextPart,
	validators,
	classGroupId
});
var CLASS_PART_SEPARATOR = "-";
var EMPTY_CONFLICTS = [];
var ARBITRARY_PROPERTY_PREFIX = "arbitrary..";
var createClassGroupUtils = (config) => {
	const classMap = createClassMap(config);
	const { conflictingClassGroups, conflictingClassGroupModifiers } = config;
	const getClassGroupId = (className) => {
		if (className.startsWith("[") && className.endsWith("]")) return getGroupIdForArbitraryProperty(className);
		const classParts = className.split(CLASS_PART_SEPARATOR);
		return getGroupRecursive(classParts, classParts[0] === "" && classParts.length > 1 ? 1 : 0, classMap);
	};
	const getConflictingClassGroupIds = (classGroupId, hasPostfixModifier) => {
		if (hasPostfixModifier) {
			const modifierConflicts = conflictingClassGroupModifiers[classGroupId];
			const baseConflicts = conflictingClassGroups[classGroupId];
			if (modifierConflicts) {
				if (baseConflicts) return concatArrays(baseConflicts, modifierConflicts);
				return modifierConflicts;
			}
			return baseConflicts || EMPTY_CONFLICTS;
		}
		return conflictingClassGroups[classGroupId] || EMPTY_CONFLICTS;
	};
	return {
		getClassGroupId,
		getConflictingClassGroupIds
	};
};
var getGroupRecursive = (classParts, startIndex, classPartObject) => {
	if (classParts.length - startIndex === 0) return classPartObject.classGroupId;
	const currentClassPart = classParts[startIndex];
	const nextClassPartObject = classPartObject.nextPart.get(currentClassPart);
	if (nextClassPartObject) {
		const result = getGroupRecursive(classParts, startIndex + 1, nextClassPartObject);
		if (result) return result;
	}
	const validators = classPartObject.validators;
	if (validators === null) return;
	const classRest = startIndex === 0 ? classParts.join(CLASS_PART_SEPARATOR) : classParts.slice(startIndex).join(CLASS_PART_SEPARATOR);
	const validatorsLength = validators.length;
	for (let i = 0; i < validatorsLength; i++) {
		const validatorObj = validators[i];
		if (validatorObj.validator(classRest)) return validatorObj.classGroupId;
	}
};
/**
* Get the class group ID for an arbitrary property.
*
* @param className - The class name to get the group ID for. Is expected to be string starting with `[` and ending with `]`.
*/
var getGroupIdForArbitraryProperty = (className) => className.slice(1, -1).indexOf(":") === -1 ? void 0 : (() => {
	const content = className.slice(1, -1);
	const colonIndex = content.indexOf(":");
	const property = content.slice(0, colonIndex);
	return property ? ARBITRARY_PROPERTY_PREFIX + property : void 0;
})();
/**
* Exported for testing only
*/
var createClassMap = (config) => {
	const { theme, classGroups } = config;
	return processClassGroups(classGroups, theme);
};
var processClassGroups = (classGroups, theme) => {
	const classMap = createClassPartObject();
	for (const classGroupId in classGroups) processClassesRecursively(classGroups[classGroupId], classMap, classGroupId, theme);
	return classMap;
};
var processClassesRecursively = (classGroup, classPartObject, classGroupId, theme) => {
	const len = classGroup.length;
	for (let i = 0; i < len; i++) processClassDefinition(classGroup[i], classPartObject, classGroupId, theme);
};
var processClassDefinition = (classDefinition, classPartObject, classGroupId, theme) => {
	if (typeof classDefinition === "string") {
		processStringDefinition(classDefinition, classPartObject, classGroupId);
		return;
	}
	if (typeof classDefinition === "function") {
		processFunctionDefinition(classDefinition, classPartObject, classGroupId, theme);
		return;
	}
	processObjectDefinition(classDefinition, classPartObject, classGroupId, theme);
};
var processStringDefinition = (classDefinition, classPartObject, classGroupId) => {
	const classPartObjectToEdit = classDefinition === "" ? classPartObject : getPart(classPartObject, classDefinition);
	classPartObjectToEdit.classGroupId = classGroupId;
};
var processFunctionDefinition = (classDefinition, classPartObject, classGroupId, theme) => {
	if (isThemeGetter(classDefinition)) {
		processClassesRecursively(classDefinition(theme), classPartObject, classGroupId, theme);
		return;
	}
	if (classPartObject.validators === null) classPartObject.validators = [];
	classPartObject.validators.push(createClassValidatorObject(classGroupId, classDefinition));
};
var processObjectDefinition = (classDefinition, classPartObject, classGroupId, theme) => {
	const entries = Object.entries(classDefinition);
	const len = entries.length;
	for (let i = 0; i < len; i++) {
		const [key, value] = entries[i];
		processClassesRecursively(value, getPart(classPartObject, key), classGroupId, theme);
	}
};
var getPart = (classPartObject, path) => {
	let current = classPartObject;
	const parts = path.split(CLASS_PART_SEPARATOR);
	const len = parts.length;
	for (let i = 0; i < len; i++) {
		const part = parts[i];
		let next = current.nextPart.get(part);
		if (!next) {
			next = createClassPartObject();
			current.nextPart.set(part, next);
		}
		current = next;
	}
	return current;
};
var isThemeGetter = (func) => "isThemeGetter" in func && func.isThemeGetter === true;
var createLruCache = (maxCacheSize) => {
	if (maxCacheSize < 1) return {
		get: () => void 0,
		set: () => {}
	};
	let cacheSize = 0;
	let cache = Object.create(null);
	let previousCache = Object.create(null);
	const update = (key, value) => {
		cache[key] = value;
		cacheSize++;
		if (cacheSize > maxCacheSize) {
			cacheSize = 0;
			previousCache = cache;
			cache = Object.create(null);
		}
	};
	return {
		get(key) {
			let value = cache[key];
			if (value !== void 0) return value;
			if ((value = previousCache[key]) !== void 0) {
				update(key, value);
				return value;
			}
		},
		set(key, value) {
			if (key in cache) cache[key] = value;
			else update(key, value);
		}
	};
};
var IMPORTANT_MODIFIER = "!";
var MODIFIER_SEPARATOR = ":";
var EMPTY_MODIFIERS = [];
var createResultObject = (modifiers, hasImportantModifier, baseClassName, maybePostfixModifierPosition, isExternal) => ({
	modifiers,
	hasImportantModifier,
	baseClassName,
	maybePostfixModifierPosition,
	isExternal
});
var createParseClassName = (config) => {
	const { prefix, experimentalParseClassName } = config;
	/**
	* Parse class name into parts.
	*
	* Inspired by `splitAtTopLevelOnly` used in Tailwind CSS
	* @see https://github.com/tailwindlabs/tailwindcss/blob/v3.2.2/src/util/splitAtTopLevelOnly.js
	*/
	let parseClassName = (className) => {
		const modifiers = [];
		let bracketDepth = 0;
		let parenDepth = 0;
		let modifierStart = 0;
		let postfixModifierPosition;
		const len = className.length;
		for (let index = 0; index < len; index++) {
			const currentCharacter = className[index];
			if (bracketDepth === 0 && parenDepth === 0) {
				if (currentCharacter === MODIFIER_SEPARATOR) {
					modifiers.push(className.slice(modifierStart, index));
					modifierStart = index + 1;
					continue;
				}
				if (currentCharacter === "/") {
					postfixModifierPosition = index;
					continue;
				}
			}
			if (currentCharacter === "[") bracketDepth++;
			else if (currentCharacter === "]") bracketDepth--;
			else if (currentCharacter === "(") parenDepth++;
			else if (currentCharacter === ")") parenDepth--;
			else if (currentCharacter === "\\") index++;
			else if (currentCharacter === "\"" || currentCharacter === "'") while (++index < len) {
				const quotedCharacter = className[index];
				if (quotedCharacter === "\\") index++;
				else if (quotedCharacter === currentCharacter) break;
			}
		}
		const baseClassNameWithImportantModifier = modifiers.length === 0 ? className : className.slice(modifierStart);
		let baseClassName = baseClassNameWithImportantModifier;
		let hasImportantModifier = false;
		if (baseClassNameWithImportantModifier.endsWith(IMPORTANT_MODIFIER)) {
			baseClassName = baseClassNameWithImportantModifier.slice(0, -1);
			hasImportantModifier = true;
		} else if (baseClassNameWithImportantModifier.startsWith(IMPORTANT_MODIFIER)) {
			baseClassName = baseClassNameWithImportantModifier.slice(1);
			hasImportantModifier = true;
		}
		const importantModifierOffset = hasImportantModifier && baseClassNameWithImportantModifier.startsWith(IMPORTANT_MODIFIER) ? 1 : 0;
		const maybePostfixModifierPosition = postfixModifierPosition && postfixModifierPosition > modifierStart ? postfixModifierPosition - modifierStart - importantModifierOffset : void 0;
		return createResultObject(modifiers, hasImportantModifier, baseClassName, maybePostfixModifierPosition);
	};
	if (prefix) {
		const fullPrefix = prefix + MODIFIER_SEPARATOR;
		const parseClassNameOriginal = parseClassName;
		parseClassName = (className) => className.startsWith(fullPrefix) ? parseClassNameOriginal(className.slice(fullPrefix.length)) : createResultObject(EMPTY_MODIFIERS, false, className, void 0, true);
	}
	if (experimentalParseClassName) {
		const parseClassNameOriginal = parseClassName;
		parseClassName = (className) => experimentalParseClassName({
			className,
			parseClassName: parseClassNameOriginal
		});
	}
	return parseClassName;
};
/**
* Sorts modifiers according to following schema:
* - Predefined modifiers are sorted alphabetically
* - When an arbitrary variant appears, it must be preserved which modifiers are before and after it
*/
var createSortModifiers = (config) => {
	const modifierWeights = /* @__PURE__ */ new Map();
	config.orderSensitiveModifiers.forEach((mod, index) => {
		modifierWeights.set(mod, 1e6 + index);
	});
	return (modifiers) => {
		const result = [];
		let currentSegment = [];
		for (let i = 0; i < modifiers.length; i++) {
			const modifier = modifiers[i];
			const isArbitrary = modifier[0] === "[";
			const isOrderSensitive = modifierWeights.has(modifier);
			if (isArbitrary || isOrderSensitive) {
				if (currentSegment.length > 0) {
					currentSegment.sort();
					result.push(...currentSegment);
					currentSegment = [];
				}
				result.push(modifier);
			} else currentSegment.push(modifier);
		}
		if (currentSegment.length > 0) {
			currentSegment.sort();
			result.push(...currentSegment);
		}
		return result;
	};
};
var createConfigUtils = (config) => ({
	cache: createLruCache(config.cacheSize),
	parseClassName: createParseClassName(config),
	sortModifiers: createSortModifiers(config),
	postfixLookupClassGroupIds: createPostfixLookupClassGroupIds(config),
	...createClassGroupUtils(config)
});
var createPostfixLookupClassGroupIds = (config) => {
	const lookup = Object.create(null);
	const classGroupIds = config.postfixLookupClassGroups;
	if (classGroupIds) for (let i = 0; i < classGroupIds.length; i++) lookup[classGroupIds[i]] = true;
	return lookup;
};
var SPLIT_CLASSES_REGEX = /\s+/;
var mergeClassList = (classList, configUtils) => {
	const { parseClassName, getClassGroupId, getConflictingClassGroupIds, sortModifiers, postfixLookupClassGroupIds } = configUtils;
	/**
	* Set of classGroupIds in following format:
	* `{importantModifier}{variantModifiers}{classGroupId}`
	* @example 'float'
	* @example 'hover:focus:bg-color'
	* @example 'md:!pr'
	*/
	const classGroupsInConflict = [];
	const classNames = classList.trim().split(SPLIT_CLASSES_REGEX);
	let result = "";
	for (let index = classNames.length - 1; index >= 0; index -= 1) {
		const originalClassName = classNames[index];
		const { isExternal, modifiers, hasImportantModifier, baseClassName, maybePostfixModifierPosition } = parseClassName(originalClassName);
		if (isExternal) {
			result = originalClassName + (result.length > 0 ? " " + result : result);
			continue;
		}
		let hasPostfixModifier = !!maybePostfixModifierPosition;
		let classGroupId;
		if (hasPostfixModifier) {
			classGroupId = getClassGroupId(baseClassName.substring(0, maybePostfixModifierPosition));
			const classGroupIdWithPostfix = classGroupId && postfixLookupClassGroupIds[classGroupId] ? getClassGroupId(baseClassName) : void 0;
			if (classGroupIdWithPostfix && classGroupIdWithPostfix !== classGroupId) {
				classGroupId = classGroupIdWithPostfix;
				hasPostfixModifier = false;
			}
		} else classGroupId = getClassGroupId(baseClassName);
		if (!classGroupId) {
			if (!hasPostfixModifier) {
				result = originalClassName + (result.length > 0 ? " " + result : result);
				continue;
			}
			classGroupId = getClassGroupId(baseClassName);
			if (!classGroupId) {
				result = originalClassName + (result.length > 0 ? " " + result : result);
				continue;
			}
			hasPostfixModifier = false;
		}
		const variantModifier = modifiers.length === 0 ? "" : modifiers.length === 1 ? modifiers[0] : sortModifiers(modifiers).join(":");
		const modifierId = hasImportantModifier ? variantModifier + IMPORTANT_MODIFIER : variantModifier;
		const classId = modifierId + classGroupId;
		if (classGroupsInConflict.indexOf(classId) > -1) continue;
		classGroupsInConflict.push(classId);
		const conflictGroups = getConflictingClassGroupIds(classGroupId, hasPostfixModifier);
		for (let i = 0; i < conflictGroups.length; ++i) {
			const group = conflictGroups[i];
			classGroupsInConflict.push(modifierId + group);
		}
		result = originalClassName + (result.length > 0 ? " " + result : result);
	}
	return result;
};
/**
* The code in this file is copied from https://github.com/lukeed/clsx and modified to suit the needs of tailwind-merge better.
*
* Specifically:
* - Runtime code from https://github.com/lukeed/clsx/blob/v1.2.1/src/index.js
* - TypeScript types from https://github.com/lukeed/clsx/blob/v1.2.1/clsx.d.ts
*
* Original code has MIT license: Copyright (c) Luke Edwards <luke.edwards05@gmail.com> (lukeed.com)
*/
var twJoin = (...classLists) => {
	let index = 0;
	let argument;
	let resolvedValue;
	let string = "";
	while (index < classLists.length) if (argument = classLists[index++]) {
		if (resolvedValue = toValue(argument)) {
			string && (string += " ");
			string += resolvedValue;
		}
	}
	return string;
};
var toValue = (mix) => {
	if (typeof mix === "string") return mix;
	let resolvedValue;
	let string = "";
	for (let k = 0; k < mix.length; k++) if (mix[k]) {
		if (resolvedValue = toValue(mix[k])) {
			string && (string += " ");
			string += resolvedValue;
		}
	}
	return string;
};
var createTailwindMerge = (createConfigFirst, ...createConfigRest) => {
	let configUtils;
	let cacheGet;
	let cacheSet;
	let functionToCall;
	const initTailwindMerge = (classList) => {
		configUtils = createConfigUtils(createConfigRest.reduce((previousConfig, createConfigCurrent) => createConfigCurrent(previousConfig), createConfigFirst()));
		cacheGet = configUtils.cache.get;
		cacheSet = configUtils.cache.set;
		functionToCall = tailwindMerge;
		return tailwindMerge(classList);
	};
	const tailwindMerge = (classList) => {
		const cachedResult = cacheGet(classList);
		if (cachedResult) return cachedResult;
		const result = mergeClassList(classList, configUtils);
		cacheSet(classList, result);
		return result;
	};
	functionToCall = initTailwindMerge;
	return (...args) => functionToCall(twJoin(...args));
};
var fallbackThemeArr = [];
var fromTheme = (key) => {
	const themeGetter = (theme) => theme[key] || fallbackThemeArr;
	themeGetter.isThemeGetter = true;
	themeGetter.themeKey = key;
	return themeGetter;
};
var arbitraryValueRegex = /^\[(?:(\w[\w-]*):)?(.+)\]$/i;
var arbitraryVariableRegex = /^\((?:(\w[\w-]*):)?(.+)\)$/i;
var fractionRegex = /^\d+(?:\.\d+)?\/\d+(?:\.\d+)?$/;
var tshirtUnitRegex = /^(\d+(\.\d+)?)?(xs|sm|md|lg|xl)$/;
var lengthUnitRegex = /\d+(%|px|r?em|[sdl]?v([hwib]|min|max)|pt|pc|in|cm|mm|Q|cap|ch|ex|r?lh|cq(w|h|i|b|min|max))|\b(calc|min|max|clamp)\(.+\)|^--spacing\(.+\)|^0$/;
var fontRelativeLengthRegex = /^[+-]?(?:\d*\.)?\d+(?:[eE][+-]?\d+)?(?:r?ic|r(?:cap|ch|ex))$/;
var colorFunctionRegex = /^(rgba?|hsla?|hwb|(ok)?(lab|lch)|color-mix|color|light-dark|contrast-color|device-cmyk|--alpha)\(.+\)$/i;
var maskPositionRegex = /^(?:_*[+-]?(?:\d|\.\d)|[\w-]+\(|_*(?:inherit|initial|revert(?:-layer)?|unset)_*$)/i;
var shadowRegex = /^(inset_)?-?((\d+)?\.?(\d+)[a-z]+|0)_-?((\d+)?\.?(\d+)[a-z]+|0)/;
var imageRegex = /^(url|image|image-set|cross-fade|element|(repeating-)?(linear|radial|conic)-gradient)\(.+\)$/;
var isFraction = (value) => fractionRegex.test(value);
var isNumber = (value) => !!value && !Number.isNaN(Number(value));
var isInteger = (value) => !!value && Number.isInteger(Number(value));
var isPercent = (value) => value.endsWith("%") && isNumber(value.slice(0, -1));
var isTshirtSize = (value) => tshirtUnitRegex.test(value);
var isAny = () => true;
var isLengthOnly = (value) => (lengthUnitRegex.test(value) || fontRelativeLengthRegex.test(value)) && !colorFunctionRegex.test(value);
var isMaskPosition = (value) => maskPositionRegex.test(value) && !colorFunctionRegex.test(value);
var isNever = () => false;
var isShadow = (value) => shadowRegex.test(value);
var isImage = (value) => imageRegex.test(value);
var isAnyNonArbitrary = (value) => !isArbitraryValue(value) && !isArbitraryVariable(value);
var isNamedContainerQuery = (value) => value.startsWith("@container") && (value[10] === "/" && value[11] !== void 0 || value[11] === "s" && value[16] !== void 0 && value.startsWith("-size/", 10) || value[11] === "n" && value[18] !== void 0 && value.startsWith("-normal/", 10));
var isArbitrarySize = (value) => getIsArbitraryValue(value, isLabelSize, isNever);
var isArbitraryValue = (value) => arbitraryValueRegex.test(value);
var isArbitraryLength = (value) => getIsArbitraryValue(value, isLabelLength, isLengthOnly);
var isArbitraryMaskPosition = (value) => getIsArbitraryValue(value, isLabelMaskPosition, isMaskPosition);
var isArbitraryNumber = (value) => getIsArbitraryValue(value, isLabelNumber, isNumber);
var isArbitraryWeight = (value) => getIsArbitraryValue(value, isLabelWeight, isAny);
var isArbitraryFamilyName = (value) => getIsArbitraryValue(value, isLabelFamilyName, isNever);
var isArbitraryPosition = (value) => getIsArbitraryValue(value, isLabelPosition, isNever);
var isArbitraryImage = (value) => getIsArbitraryValue(value, isLabelImage, isImage);
var isArbitraryShadow = (value) => getIsArbitraryValue(value, isLabelShadow, isShadow);
var isArbitraryVariable = (value) => arbitraryVariableRegex.test(value);
var isArbitraryVariableLength = (value) => getIsArbitraryVariable(value, isLabelLength);
var isArbitraryVariableMaskPosition = (value) => getIsArbitraryVariable(value, isLabelMaskPosition, true);
var isArbitraryVariableFamilyName = (value) => getIsArbitraryVariable(value, isLabelFamilyName);
var isArbitraryVariablePosition = (value) => getIsArbitraryVariable(value, isLabelPosition);
var isArbitraryVariableSize = (value) => getIsArbitraryVariable(value, isLabelSize);
var isArbitraryVariableImage = (value) => getIsArbitraryVariable(value, isLabelImage);
var isArbitraryVariableShadow = (value) => getIsArbitraryVariable(value, isLabelShadow, true);
var isArbitraryVariableWeight = (value) => getIsArbitraryVariable(value, isLabelWeight, true);
var getIsArbitraryValue = (value, testLabel, testValue) => {
	const result = arbitraryValueRegex.exec(value);
	if (result) {
		if (result[1]) return testLabel(result[1]);
		return testValue(result[2]);
	}
	return false;
};
var getIsArbitraryVariable = (value, testLabel, shouldMatchNoLabel = false) => {
	const result = arbitraryVariableRegex.exec(value);
	if (result) {
		if (result[1]) return testLabel(result[1]);
		return shouldMatchNoLabel;
	}
	return false;
};
var isLabelPosition = (label) => label === "position" || label === "percentage";
var isLabelImage = (label) => label === "image" || label === "url";
var isLabelSize = (label) => label === "length" || label === "size" || label === "bg-size";
var isLabelLength = (label) => label === "length";
var isLabelMaskPosition = (label) => label !== "color";
var isLabelNumber = (label) => label === "number";
var isLabelFamilyName = (label) => label === "family-name";
var isLabelWeight = (label) => label === "number" || label === "weight";
var isLabelShadow = (label) => label === "shadow";
var getDefaultConfig = () => {
	/**
	* Theme getters for theme variable namespaces
	* @see https://tailwindcss.com/docs/theme#theme-variable-namespaces
	*/
	const themeColor = fromTheme("color");
	const themeFont = fromTheme("font");
	const themeText = fromTheme("text");
	const themeFontWeight = fromTheme("font-weight");
	const themeTracking = fromTheme("tracking");
	const themeLeading = fromTheme("leading");
	const themeBreakpoint = fromTheme("breakpoint");
	const themeContainer = fromTheme("container");
	const themeSpacing = fromTheme("spacing");
	const themeRadius = fromTheme("radius");
	const themeShadow = fromTheme("shadow");
	const themeInsetShadow = fromTheme("inset-shadow");
	const themeTextShadow = fromTheme("text-shadow");
	const themeDropShadow = fromTheme("drop-shadow");
	const themeBlur = fromTheme("blur");
	const themePerspective = fromTheme("perspective");
	const themeAspect = fromTheme("aspect");
	const themeEase = fromTheme("ease");
	const themeAnimate = fromTheme("animate");
	/**
	* Helpers to avoid repeating the same scales
	*
	* We use functions that create a new array every time they're called instead of static arrays.
	* This ensures that users who modify any scale by mutating the array (e.g. with `array.push(element)`) don't accidentally mutate arrays in other parts of the config.
	*/
	const scaleBreak = () => [
		"auto",
		"avoid",
		"all",
		"avoid-page",
		"page",
		"left",
		"right",
		"column"
	];
	const scalePosition = () => [
		"center",
		"top",
		"bottom",
		"left",
		"right",
		"top-left",
		"left-top",
		"top-right",
		"right-top",
		"bottom-right",
		"right-bottom",
		"bottom-left",
		"left-bottom"
	];
	const scalePositionWithArbitrary = () => [
		...scalePosition(),
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleOverflow = () => [
		"auto",
		"hidden",
		"clip",
		"visible",
		"scroll"
	];
	const scaleOverscroll = () => [
		"auto",
		"contain",
		"none"
	];
	const scaleUnambiguousSpacing = () => [
		isArbitraryVariable,
		isArbitraryValue,
		themeSpacing
	];
	const scaleInset = () => [
		isFraction,
		"full",
		"auto",
		...scaleUnambiguousSpacing()
	];
	const scaleGridTemplateColsRows = () => [
		isInteger,
		"none",
		"subgrid",
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleGridColRowStartAndEnd = () => [
		"auto",
		{ span: [
			"full",
			isInteger,
			isArbitraryVariable,
			isArbitraryValue
		] },
		isInteger,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleGridColRowStartOrEnd = () => [
		isInteger,
		"auto",
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleGridAutoColsRows = () => [
		"auto",
		"min",
		"max",
		"fr",
		isNumber,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleAlignPrimaryAxis = () => [
		"start",
		"end",
		"center",
		"between",
		"around",
		"evenly",
		"stretch",
		"baseline",
		"center-safe",
		"end-safe"
	];
	const scaleAlignSecondaryAxis = () => [
		"start",
		"end",
		"center",
		"stretch",
		"center-safe",
		"end-safe"
	];
	const scaleMargin = () => ["auto", ...scaleUnambiguousSpacing()];
	const scaleSizing = () => [
		isFraction,
		"auto",
		"full",
		"dvw",
		"dvh",
		"lvw",
		"lvh",
		"svw",
		"svh",
		"min",
		"max",
		"fit",
		...scaleUnambiguousSpacing()
	];
	const scaleSizingInline = () => [
		themeContainer,
		isFraction,
		"screen",
		"full",
		"dvw",
		"lvw",
		"svw",
		"min",
		"max",
		"fit",
		...scaleUnambiguousSpacing()
	];
	const scaleSizingBlock = () => [
		isFraction,
		"screen",
		"full",
		"lh",
		"dvh",
		"lvh",
		"svh",
		"min",
		"max",
		"fit",
		...scaleUnambiguousSpacing()
	];
	const scaleColor = () => [
		themeColor,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleBgPosition = () => [
		...scalePosition(),
		isArbitraryVariablePosition,
		isArbitraryPosition,
		{ position: [isArbitraryVariable, isArbitraryValue] }
	];
	const scaleBgRepeat = () => ["no-repeat", { repeat: [
		"",
		"x",
		"y",
		"space",
		"round"
	] }];
	const scaleBgSize = () => [
		"auto",
		"cover",
		"contain",
		isArbitraryVariableSize,
		isArbitrarySize,
		{ size: [isArbitraryVariable, isArbitraryValue] }
	];
	const scaleGradientStopPosition = () => [
		isPercent,
		isArbitraryVariableLength,
		isArbitraryLength
	];
	const scaleRadius = () => [
		"",
		"none",
		"full",
		themeRadius,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleBorderWidth = () => [
		"",
		isNumber,
		isArbitraryVariableLength,
		isArbitraryLength
	];
	const scaleLineStyle = () => [
		"solid",
		"dashed",
		"dotted",
		"double"
	];
	const scaleBlendMode = () => [
		"normal",
		"multiply",
		"screen",
		"overlay",
		"darken",
		"lighten",
		"color-dodge",
		"color-burn",
		"hard-light",
		"soft-light",
		"difference",
		"exclusion",
		"hue",
		"saturation",
		"color",
		"luminosity"
	];
	const scaleMaskImagePosition = () => [
		isNumber,
		isPercent,
		isArbitraryVariableMaskPosition,
		isArbitraryMaskPosition
	];
	const scaleBlur = () => [
		"",
		"none",
		themeBlur,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleRotate = () => [
		"none",
		isNumber,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleScale = () => [
		"none",
		isNumber,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleSkew = () => [
		isNumber,
		isArbitraryVariable,
		isArbitraryValue
	];
	const scaleTranslate = () => [
		isFraction,
		"full",
		...scaleUnambiguousSpacing()
	];
	return {
		cacheSize: 500,
		theme: {
			animate: [
				"spin",
				"ping",
				"pulse",
				"bounce"
			],
			aspect: ["video"],
			blur: [isTshirtSize],
			breakpoint: [isTshirtSize],
			color: [isAny],
			container: [isTshirtSize],
			"drop-shadow": [isTshirtSize],
			ease: [
				"in",
				"out",
				"in-out"
			],
			font: [isAnyNonArbitrary],
			"font-weight": [
				"thin",
				"extralight",
				"light",
				"normal",
				"medium",
				"semibold",
				"bold",
				"extrabold",
				"black"
			],
			"inset-shadow": [isTshirtSize],
			leading: [
				"none",
				"tight",
				"snug",
				"normal",
				"relaxed",
				"loose"
			],
			perspective: [
				"dramatic",
				"near",
				"normal",
				"midrange",
				"distant",
				"none"
			],
			radius: [isTshirtSize],
			shadow: [isTshirtSize],
			spacing: ["px", isNumber],
			text: [isTshirtSize],
			"text-shadow": [isTshirtSize],
			tracking: [
				"tighter",
				"tight",
				"normal",
				"wide",
				"wider",
				"widest"
			]
		},
		classGroups: {
			/**
			* Aspect Ratio
			* @see https://tailwindcss.com/docs/aspect-ratio
			*/
			aspect: [{ aspect: [
				"auto",
				"square",
				isFraction,
				isArbitraryValue,
				isArbitraryVariable,
				themeAspect
			] }],
			/**
			* Container
			* @see https://tailwindcss.com/docs/container
			* @deprecated since Tailwind CSS v4.0.0
			*/
			container: ["container"],
			/**
			* Container Type
			* @see https://tailwindcss.com/docs/responsive-design#container-queries
			*/
			"container-type": [{ "@container": [
				"",
				"normal",
				"size",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Container Name
			* @see https://tailwindcss.com/docs/responsive-design#named-containers
			*/
			"container-named": [isNamedContainerQuery],
			/**
			* Columns
			* @see https://tailwindcss.com/docs/columns
			*/
			columns: [{ columns: [
				isNumber,
				"auto",
				isArbitraryValue,
				isArbitraryVariable,
				themeContainer
			] }],
			/**
			* Break After
			* @see https://tailwindcss.com/docs/break-after
			*/
			"break-after": [{ "break-after": scaleBreak() }],
			/**
			* Break Before
			* @see https://tailwindcss.com/docs/break-before
			*/
			"break-before": [{ "break-before": scaleBreak() }],
			/**
			* Break Inside
			* @see https://tailwindcss.com/docs/break-inside
			*/
			"break-inside": [{ "break-inside": [
				"auto",
				"avoid",
				"avoid-page",
				"avoid-column"
			] }],
			/**
			* Box Decoration Break
			* @see https://tailwindcss.com/docs/box-decoration-break
			*/
			"box-decoration": [{ "box-decoration": ["slice", "clone"] }],
			/**
			* Box Sizing
			* @see https://tailwindcss.com/docs/box-sizing
			*/
			box: [{ box: ["border", "content"] }],
			/**
			* Display
			* @see https://tailwindcss.com/docs/display
			*/
			display: [
				"block",
				"inline-block",
				"inline",
				"flex",
				"inline-flex",
				"table",
				"inline-table",
				"table-caption",
				"table-cell",
				"table-column",
				"table-column-group",
				"table-footer-group",
				"table-header-group",
				"table-row-group",
				"table-row",
				"flow-root",
				"grid",
				"inline-grid",
				"contents",
				"list-item",
				"hidden"
			],
			/**
			* Screen Reader Only
			* @see https://tailwindcss.com/docs/display#screen-reader-only
			*/
			sr: ["sr-only"],
			/**
			* Not Screen Reader Only
			* @see https://tailwindcss.com/docs/display#screen-reader-only
			*/
			"not-sr": ["not-sr-only"],
			/**
			* Floats
			* @see https://tailwindcss.com/docs/float
			*/
			float: [{ float: [
				"right",
				"left",
				"none",
				"start",
				"end"
			] }],
			/**
			* Clear
			* @see https://tailwindcss.com/docs/clear
			*/
			clear: [{ clear: [
				"left",
				"right",
				"both",
				"none",
				"start",
				"end"
			] }],
			/**
			* Isolation
			* @see https://tailwindcss.com/docs/isolation
			*/
			isolation: ["isolate", "isolation-auto"],
			/**
			* Contain
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			contain: [{ contain: [
				"none",
				"content",
				"strict",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Contain Size
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			"contain-size": [{ contain: ["size", "inline-size"] }],
			/**
			* Contain Layout
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			"contain-layout": ["contain-layout"],
			/**
			* Contain Paint
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			"contain-paint": ["contain-paint"],
			/**
			* Contain Style
			* @see https://github.com/tailwindlabs/tailwindcss/pull/12993
			*/
			"contain-style": ["contain-style"],
			/**
			* Object Fit
			* @see https://tailwindcss.com/docs/object-fit
			*/
			"object-fit": [{ object: [
				"contain",
				"cover",
				"fill",
				"none",
				"scale-down"
			] }],
			/**
			* Object Position
			* @see https://tailwindcss.com/docs/object-position
			*/
			"object-position": [{ object: scalePositionWithArbitrary() }],
			/**
			* Overflow
			* @see https://tailwindcss.com/docs/overflow
			*/
			overflow: [{ overflow: scaleOverflow() }],
			/**
			* Overflow X
			* @see https://tailwindcss.com/docs/overflow
			*/
			"overflow-x": [{ "overflow-x": scaleOverflow() }],
			/**
			* Overflow Y
			* @see https://tailwindcss.com/docs/overflow
			*/
			"overflow-y": [{ "overflow-y": scaleOverflow() }],
			/**
			* Overscroll Behavior
			* @see https://tailwindcss.com/docs/overscroll-behavior
			*/
			overscroll: [{ overscroll: scaleOverscroll() }],
			/**
			* Overscroll Behavior X
			* @see https://tailwindcss.com/docs/overscroll-behavior
			*/
			"overscroll-x": [{ "overscroll-x": scaleOverscroll() }],
			/**
			* Overscroll Behavior Y
			* @see https://tailwindcss.com/docs/overscroll-behavior
			*/
			"overscroll-y": [{ "overscroll-y": scaleOverscroll() }],
			/**
			* Position
			* @see https://tailwindcss.com/docs/position
			*/
			position: [
				"static",
				"fixed",
				"absolute",
				"relative",
				"sticky"
			],
			/**
			* Inset
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			inset: [{ inset: scaleInset() }],
			/**
			* Inset Inline
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			"inset-x": [{ "inset-x": scaleInset() }],
			/**
			* Inset Block
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			"inset-y": [{ "inset-y": scaleInset() }],
			/**
			* Inset Inline Start
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			* @todo class group will be renamed to `inset-s` in next major release
			*/
			start: [{
				"inset-s": scaleInset(),
				/**
				* @deprecated since Tailwind CSS v4.2.0 in favor of `inset-s-*` utilities.
				* @see https://github.com/tailwindlabs/tailwindcss/pull/19613
				*/
				start: scaleInset()
			}],
			/**
			* Inset Inline End
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			* @todo class group will be renamed to `inset-e` in next major release
			*/
			end: [{
				"inset-e": scaleInset(),
				/**
				* @deprecated since Tailwind CSS v4.2.0 in favor of `inset-e-*` utilities.
				* @see https://github.com/tailwindlabs/tailwindcss/pull/19613
				*/
				end: scaleInset()
			}],
			/**
			* Inset Block Start
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			"inset-bs": [{ "inset-bs": scaleInset() }],
			/**
			* Inset Block End
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			"inset-be": [{ "inset-be": scaleInset() }],
			/**
			* Top
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			top: [{ top: scaleInset() }],
			/**
			* Right
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			right: [{ right: scaleInset() }],
			/**
			* Bottom
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			bottom: [{ bottom: scaleInset() }],
			/**
			* Left
			* @see https://tailwindcss.com/docs/top-right-bottom-left
			*/
			left: [{ left: scaleInset() }],
			/**
			* Visibility
			* @see https://tailwindcss.com/docs/visibility
			*/
			visibility: [
				"visible",
				"invisible",
				"collapse"
			],
			/**
			* Z-Index
			* @see https://tailwindcss.com/docs/z-index
			*/
			z: [{ z: [
				isInteger,
				"auto",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Flex Basis
			* @see https://tailwindcss.com/docs/flex-basis
			*/
			basis: [{ basis: [
				isFraction,
				"full",
				"auto",
				themeContainer,
				...scaleUnambiguousSpacing()
			] }],
			/**
			* Flex Direction
			* @see https://tailwindcss.com/docs/flex-direction
			*/
			"flex-direction": [{ flex: [
				"row",
				"row-reverse",
				"col",
				"col-reverse"
			] }],
			/**
			* Flex Wrap
			* @see https://tailwindcss.com/docs/flex-wrap
			*/
			"flex-wrap": [{ flex: [
				"nowrap",
				"wrap",
				"wrap-reverse"
			] }],
			/**
			* Flex
			* @see https://tailwindcss.com/docs/flex
			*/
			flex: [{ flex: [
				isNumber,
				isFraction,
				"auto",
				"initial",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Flex Grow
			* @see https://tailwindcss.com/docs/flex-grow
			*/
			grow: [{ grow: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Flex Shrink
			* @see https://tailwindcss.com/docs/flex-shrink
			*/
			shrink: [{ shrink: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Order
			* @see https://tailwindcss.com/docs/order
			*/
			order: [{ order: [
				isInteger,
				"first",
				"last",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Grid Template Columns
			* @see https://tailwindcss.com/docs/grid-template-columns
			*/
			"grid-cols": [{ "grid-cols": scaleGridTemplateColsRows() }],
			/**
			* Grid Column Start / End
			* @see https://tailwindcss.com/docs/grid-column
			*/
			"col-start-end": [{ col: scaleGridColRowStartAndEnd() }],
			/**
			* Grid Column Start
			* @see https://tailwindcss.com/docs/grid-column
			*/
			"col-start": [{ "col-start": scaleGridColRowStartOrEnd() }],
			/**
			* Grid Column End
			* @see https://tailwindcss.com/docs/grid-column
			*/
			"col-end": [{ "col-end": scaleGridColRowStartOrEnd() }],
			/**
			* Grid Template Rows
			* @see https://tailwindcss.com/docs/grid-template-rows
			*/
			"grid-rows": [{ "grid-rows": scaleGridTemplateColsRows() }],
			/**
			* Grid Row Start / End
			* @see https://tailwindcss.com/docs/grid-row
			*/
			"row-start-end": [{ row: scaleGridColRowStartAndEnd() }],
			/**
			* Grid Row Start
			* @see https://tailwindcss.com/docs/grid-row
			*/
			"row-start": [{ "row-start": scaleGridColRowStartOrEnd() }],
			/**
			* Grid Row End
			* @see https://tailwindcss.com/docs/grid-row
			*/
			"row-end": [{ "row-end": scaleGridColRowStartOrEnd() }],
			/**
			* Grid Auto Flow
			* @see https://tailwindcss.com/docs/grid-auto-flow
			*/
			"grid-flow": [{ "grid-flow": [
				"row",
				"col",
				"dense",
				"row-dense",
				"col-dense"
			] }],
			/**
			* Grid Auto Columns
			* @see https://tailwindcss.com/docs/grid-auto-columns
			*/
			"auto-cols": [{ "auto-cols": scaleGridAutoColsRows() }],
			/**
			* Grid Auto Rows
			* @see https://tailwindcss.com/docs/grid-auto-rows
			*/
			"auto-rows": [{ "auto-rows": scaleGridAutoColsRows() }],
			/**
			* Gap
			* @see https://tailwindcss.com/docs/gap
			*/
			gap: [{ gap: scaleUnambiguousSpacing() }],
			/**
			* Gap X
			* @see https://tailwindcss.com/docs/gap
			*/
			"gap-x": [{ "gap-x": scaleUnambiguousSpacing() }],
			/**
			* Gap Y
			* @see https://tailwindcss.com/docs/gap
			*/
			"gap-y": [{ "gap-y": scaleUnambiguousSpacing() }],
			/**
			* Justify Content
			* @see https://tailwindcss.com/docs/justify-content
			*/
			"justify-content": [{ justify: [...scaleAlignPrimaryAxis(), "normal"] }],
			/**
			* Justify Items
			* @see https://tailwindcss.com/docs/justify-items
			*/
			"justify-items": [{ "justify-items": [...scaleAlignSecondaryAxis(), "normal"] }],
			/**
			* Justify Self
			* @see https://tailwindcss.com/docs/justify-self
			*/
			"justify-self": [{ "justify-self": ["auto", ...scaleAlignSecondaryAxis()] }],
			/**
			* Align Content
			* @see https://tailwindcss.com/docs/align-content
			*/
			"align-content": [{ content: ["normal", ...scaleAlignPrimaryAxis()] }],
			/**
			* Align Items
			* @see https://tailwindcss.com/docs/align-items
			*/
			"align-items": [{ items: [...scaleAlignSecondaryAxis(), { baseline: ["", "last"] }] }],
			/**
			* Align Self
			* @see https://tailwindcss.com/docs/align-self
			*/
			"align-self": [{ self: [
				"auto",
				...scaleAlignSecondaryAxis(),
				{ baseline: ["", "last"] }
			] }],
			/**
			* Place Content
			* @see https://tailwindcss.com/docs/place-content
			*/
			"place-content": [{ "place-content": scaleAlignPrimaryAxis() }],
			/**
			* Place Items
			* @see https://tailwindcss.com/docs/place-items
			*/
			"place-items": [{ "place-items": [...scaleAlignSecondaryAxis(), "baseline"] }],
			/**
			* Place Self
			* @see https://tailwindcss.com/docs/place-self
			*/
			"place-self": [{ "place-self": ["auto", ...scaleAlignSecondaryAxis()] }],
			/**
			* Padding
			* @see https://tailwindcss.com/docs/padding
			*/
			p: [{ p: scaleUnambiguousSpacing() }],
			/**
			* Padding Inline
			* @see https://tailwindcss.com/docs/padding
			*/
			px: [{ px: scaleUnambiguousSpacing() }],
			/**
			* Padding Block
			* @see https://tailwindcss.com/docs/padding
			*/
			py: [{ py: scaleUnambiguousSpacing() }],
			/**
			* Padding Inline Start
			* @see https://tailwindcss.com/docs/padding
			*/
			ps: [{ ps: scaleUnambiguousSpacing() }],
			/**
			* Padding Inline End
			* @see https://tailwindcss.com/docs/padding
			*/
			pe: [{ pe: scaleUnambiguousSpacing() }],
			/**
			* Padding Block Start
			* @see https://tailwindcss.com/docs/padding
			*/
			pbs: [{ pbs: scaleUnambiguousSpacing() }],
			/**
			* Padding Block End
			* @see https://tailwindcss.com/docs/padding
			*/
			pbe: [{ pbe: scaleUnambiguousSpacing() }],
			/**
			* Padding Top
			* @see https://tailwindcss.com/docs/padding
			*/
			pt: [{ pt: scaleUnambiguousSpacing() }],
			/**
			* Padding Right
			* @see https://tailwindcss.com/docs/padding
			*/
			pr: [{ pr: scaleUnambiguousSpacing() }],
			/**
			* Padding Bottom
			* @see https://tailwindcss.com/docs/padding
			*/
			pb: [{ pb: scaleUnambiguousSpacing() }],
			/**
			* Padding Left
			* @see https://tailwindcss.com/docs/padding
			*/
			pl: [{ pl: scaleUnambiguousSpacing() }],
			/**
			* Margin
			* @see https://tailwindcss.com/docs/margin
			*/
			m: [{ m: scaleMargin() }],
			/**
			* Margin Inline
			* @see https://tailwindcss.com/docs/margin
			*/
			mx: [{ mx: scaleMargin() }],
			/**
			* Margin Block
			* @see https://tailwindcss.com/docs/margin
			*/
			my: [{ my: scaleMargin() }],
			/**
			* Margin Inline Start
			* @see https://tailwindcss.com/docs/margin
			*/
			ms: [{ ms: scaleMargin() }],
			/**
			* Margin Inline End
			* @see https://tailwindcss.com/docs/margin
			*/
			me: [{ me: scaleMargin() }],
			/**
			* Margin Block Start
			* @see https://tailwindcss.com/docs/margin
			*/
			mbs: [{ mbs: scaleMargin() }],
			/**
			* Margin Block End
			* @see https://tailwindcss.com/docs/margin
			*/
			mbe: [{ mbe: scaleMargin() }],
			/**
			* Margin Top
			* @see https://tailwindcss.com/docs/margin
			*/
			mt: [{ mt: scaleMargin() }],
			/**
			* Margin Right
			* @see https://tailwindcss.com/docs/margin
			*/
			mr: [{ mr: scaleMargin() }],
			/**
			* Margin Bottom
			* @see https://tailwindcss.com/docs/margin
			*/
			mb: [{ mb: scaleMargin() }],
			/**
			* Margin Left
			* @see https://tailwindcss.com/docs/margin
			*/
			ml: [{ ml: scaleMargin() }],
			/**
			* Space Between X
			* @see https://tailwindcss.com/docs/margin#adding-space-between-children
			*/
			"space-x": [{ "space-x": scaleUnambiguousSpacing() }],
			/**
			* Space Between X Reverse
			* @see https://tailwindcss.com/docs/margin#adding-space-between-children
			*/
			"space-x-reverse": ["space-x-reverse"],
			/**
			* Space Between Y
			* @see https://tailwindcss.com/docs/margin#adding-space-between-children
			*/
			"space-y": [{ "space-y": scaleUnambiguousSpacing() }],
			/**
			* Space Between Y Reverse
			* @see https://tailwindcss.com/docs/margin#adding-space-between-children
			*/
			"space-y-reverse": ["space-y-reverse"],
			/**
			* Size
			* @see https://tailwindcss.com/docs/width#setting-both-width-and-height
			*/
			size: [{ size: scaleSizing() }],
			/**
			* Inline Size
			* @see https://tailwindcss.com/docs/inline-size
			*/
			"inline-size": [{ inline: ["auto", ...scaleSizingInline()] }],
			/**
			* Min-Inline Size
			* @see https://tailwindcss.com/docs/min-inline-size
			*/
			"min-inline-size": [{ "min-inline": ["auto", ...scaleSizingInline()] }],
			/**
			* Max-Inline Size
			* @see https://tailwindcss.com/docs/max-inline-size
			*/
			"max-inline-size": [{ "max-inline": ["none", ...scaleSizingInline()] }],
			/**
			* Block Size
			* @see https://tailwindcss.com/docs/block-size
			*/
			"block-size": [{ block: ["auto", ...scaleSizingBlock()] }],
			/**
			* Min-Block Size
			* @see https://tailwindcss.com/docs/min-block-size
			*/
			"min-block-size": [{ "min-block": ["auto", ...scaleSizingBlock()] }],
			/**
			* Max-Block Size
			* @see https://tailwindcss.com/docs/max-block-size
			*/
			"max-block-size": [{ "max-block": ["none", ...scaleSizingBlock()] }],
			/**
			* Width
			* @see https://tailwindcss.com/docs/width
			*/
			w: [{ w: [
				themeContainer,
				"screen",
				...scaleSizing()
			] }],
			/**
			* Min-Width
			* @see https://tailwindcss.com/docs/min-width
			*/
			"min-w": [{ "min-w": [
				themeContainer,
				"screen",
				"none",
				...scaleSizing()
			] }],
			/**
			* Max-Width
			* @see https://tailwindcss.com/docs/max-width
			*/
			"max-w": [{ "max-w": [
				themeContainer,
				"screen",
				"none",
				"prose",
				{ screen: [themeBreakpoint] },
				...scaleSizing()
			] }],
			/**
			* Height
			* @see https://tailwindcss.com/docs/height
			*/
			h: [{ h: [
				"screen",
				"lh",
				...scaleSizing()
			] }],
			/**
			* Min-Height
			* @see https://tailwindcss.com/docs/min-height
			*/
			"min-h": [{ "min-h": [
				"screen",
				"lh",
				"none",
				...scaleSizing()
			] }],
			/**
			* Max-Height
			* @see https://tailwindcss.com/docs/max-height
			*/
			"max-h": [{ "max-h": [
				"screen",
				"lh",
				"none",
				...scaleSizing()
			] }],
			/**
			* Font Size
			* @see https://tailwindcss.com/docs/font-size
			*/
			"font-size": [{ text: [
				"base",
				themeText,
				isArbitraryVariableLength,
				isArbitraryLength
			] }],
			/**
			* Font Smoothing
			* @see https://tailwindcss.com/docs/font-smoothing
			*/
			"font-smoothing": ["antialiased", "subpixel-antialiased"],
			/**
			* Font Style
			* @see https://tailwindcss.com/docs/font-style
			*/
			"font-style": ["italic", "not-italic"],
			/**
			* Font Weight
			* @see https://tailwindcss.com/docs/font-weight
			*/
			"font-weight": [{ font: [
				themeFontWeight,
				isArbitraryVariableWeight,
				isArbitraryWeight
			] }],
			/**
			* Font Stretch
			* @see https://tailwindcss.com/docs/font-stretch
			*/
			"font-stretch": [{ "font-stretch": [
				"ultra-condensed",
				"extra-condensed",
				"condensed",
				"semi-condensed",
				"normal",
				"semi-expanded",
				"expanded",
				"extra-expanded",
				"ultra-expanded",
				isPercent,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Font Family
			* @see https://tailwindcss.com/docs/font-family
			*/
			"font-family": [{ font: [
				isArbitraryVariableFamilyName,
				isArbitraryFamilyName,
				themeFont
			] }],
			/**
			* Font Feature Settings
			* @see https://tailwindcss.com/docs/font-feature-settings
			*/
			"font-features": [{ "font-features": [isArbitraryVariable, isArbitraryValue] }],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-normal": ["normal-nums"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-ordinal": ["ordinal"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-slashed-zero": ["slashed-zero"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-figure": ["lining-nums", "oldstyle-nums"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-spacing": ["proportional-nums", "tabular-nums"],
			/**
			* Font Variant Numeric
			* @see https://tailwindcss.com/docs/font-variant-numeric
			*/
			"fvn-fraction": ["diagonal-fractions", "stacked-fractions"],
			/**
			* Letter Spacing
			* @see https://tailwindcss.com/docs/letter-spacing
			*/
			tracking: [{ tracking: [
				themeTracking,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Line Clamp
			* @see https://tailwindcss.com/docs/line-clamp
			*/
			"line-clamp": [{ "line-clamp": [
				isNumber,
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Line Height
			* @see https://tailwindcss.com/docs/line-height
			*/
			leading: [{ leading: [
				"none",
				themeLeading,
				...scaleUnambiguousSpacing()
			] }],
			/**
			* List Style Image
			* @see https://tailwindcss.com/docs/list-style-image
			*/
			"list-image": [{ "list-image": [
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* List Style Position
			* @see https://tailwindcss.com/docs/list-style-position
			*/
			"list-style-position": [{ list: ["inside", "outside"] }],
			/**
			* List Style Type
			* @see https://tailwindcss.com/docs/list-style-type
			*/
			"list-style-type": [{ list: [
				"disc",
				"decimal",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Text Alignment
			* @see https://tailwindcss.com/docs/text-align
			*/
			"text-alignment": [{ text: [
				"left",
				"center",
				"right",
				"justify",
				"start",
				"end"
			] }],
			/**
			* Placeholder Color
			* @deprecated since Tailwind CSS v3.0.0
			* @see https://v3.tailwindcss.com/docs/placeholder-color
			*/
			"placeholder-color": [{ placeholder: scaleColor() }],
			/**
			* Text Color
			* @see https://tailwindcss.com/docs/text-color
			*/
			"text-color": [{ text: scaleColor() }],
			/**
			* Text Decoration
			* @see https://tailwindcss.com/docs/text-decoration
			*/
			"text-decoration": [
				"underline",
				"overline",
				"line-through",
				"no-underline"
			],
			/**
			* Text Decoration Style
			* @see https://tailwindcss.com/docs/text-decoration-style
			*/
			"text-decoration-style": [{ decoration: [...scaleLineStyle(), "wavy"] }],
			/**
			* Text Decoration Thickness
			* @see https://tailwindcss.com/docs/text-decoration-thickness
			*/
			"text-decoration-thickness": [{ decoration: [
				isNumber,
				"from-font",
				"auto",
				isArbitraryVariableLength,
				isArbitraryVariablePosition,
				isArbitraryLength
			] }],
			/**
			* Text Decoration Color
			* @see https://tailwindcss.com/docs/text-decoration-color
			*/
			"text-decoration-color": [{ decoration: scaleColor() }],
			/**
			* Text Underline Offset
			* @see https://tailwindcss.com/docs/text-underline-offset
			*/
			"underline-offset": [{ "underline-offset": [
				isNumber,
				"auto",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Text Transform
			* @see https://tailwindcss.com/docs/text-transform
			*/
			"text-transform": [
				"uppercase",
				"lowercase",
				"capitalize",
				"normal-case"
			],
			/**
			* Text Overflow
			* @see https://tailwindcss.com/docs/text-overflow
			*/
			"text-overflow": ["text-ellipsis", "text-clip"],
			/**
			* Truncate
			* @see https://tailwindcss.com/docs/text-overflow
			*/
			truncate: ["truncate"],
			/**
			* Text Wrap
			* @see https://tailwindcss.com/docs/text-wrap
			*/
			"text-wrap": [{ text: [
				"wrap",
				"nowrap",
				"balance",
				"pretty"
			] }],
			/**
			* Text Indent
			* @see https://tailwindcss.com/docs/text-indent
			*/
			indent: [{ indent: scaleUnambiguousSpacing() }],
			/**
			* Tab Size
			* @see https://tailwindcss.com/docs/tab-size
			*/
			"tab-size": [{ tab: [
				isInteger,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Vertical Alignment
			* @see https://tailwindcss.com/docs/vertical-align
			*/
			"vertical-align": [{ align: [
				"baseline",
				"top",
				"middle",
				"bottom",
				"text-top",
				"text-bottom",
				"sub",
				"super",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Whitespace
			* @see https://tailwindcss.com/docs/whitespace
			*/
			whitespace: [{ whitespace: [
				"normal",
				"nowrap",
				"pre",
				"pre-line",
				"pre-wrap",
				"break-spaces"
			] }],
			/**
			* Word Break
			* @see https://tailwindcss.com/docs/word-break
			*/
			break: [{ break: [
				"normal",
				"words",
				"all",
				"keep"
			] }],
			/**
			* Overflow Wrap
			* @see https://tailwindcss.com/docs/overflow-wrap
			*/
			wrap: [{ wrap: [
				"break-word",
				"anywhere",
				"normal"
			] }],
			/**
			* Hyphens
			* @see https://tailwindcss.com/docs/hyphens
			*/
			hyphens: [{ hyphens: [
				"none",
				"manual",
				"auto"
			] }],
			/**
			* Content
			* @see https://tailwindcss.com/docs/content
			*/
			content: [{ content: [
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Background Attachment
			* @see https://tailwindcss.com/docs/background-attachment
			*/
			"bg-attachment": [{ bg: [
				"fixed",
				"local",
				"scroll"
			] }],
			/**
			* Background Clip
			* @see https://tailwindcss.com/docs/background-clip
			*/
			"bg-clip": [{ "bg-clip": [
				"border",
				"padding",
				"content",
				"text"
			] }],
			/**
			* Background Origin
			* @see https://tailwindcss.com/docs/background-origin
			*/
			"bg-origin": [{ "bg-origin": [
				"border",
				"padding",
				"content"
			] }],
			/**
			* Background Position
			* @see https://tailwindcss.com/docs/background-position
			*/
			"bg-position": [{ bg: scaleBgPosition() }],
			/**
			* Background Repeat
			* @see https://tailwindcss.com/docs/background-repeat
			*/
			"bg-repeat": [{ bg: scaleBgRepeat() }],
			/**
			* Background Size
			* @see https://tailwindcss.com/docs/background-size
			*/
			"bg-size": [{ bg: scaleBgSize() }],
			/**
			* Background Image
			* @see https://tailwindcss.com/docs/background-image
			*/
			"bg-image": [{ bg: [
				"none",
				{
					linear: [
						{ to: [
							"t",
							"tr",
							"r",
							"br",
							"b",
							"bl",
							"l",
							"tl"
						] },
						isInteger,
						isArbitraryVariable,
						isArbitraryValue
					],
					radial: [
						"",
						isArbitraryVariable,
						isArbitraryValue
					],
					conic: [
						"",
						isInteger,
						isArbitraryVariable,
						isArbitraryValue
					]
				},
				isArbitraryVariableImage,
				isArbitraryImage
			] }],
			/**
			* Background Color
			* @see https://tailwindcss.com/docs/background-color
			*/
			"bg-color": [{ bg: scaleColor() }],
			/**
			* Gradient Color Stops From Position
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-from-pos": [{ from: scaleGradientStopPosition() }],
			/**
			* Gradient Color Stops Via Position
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-via-pos": [{ via: scaleGradientStopPosition() }],
			/**
			* Gradient Color Stops To Position
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-to-pos": [{ to: scaleGradientStopPosition() }],
			/**
			* Gradient Color Stops From
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-from": [{ from: scaleColor() }],
			/**
			* Gradient Color Stops Via
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-via": [{ via: scaleColor() }],
			/**
			* Gradient Color Stops To
			* @see https://tailwindcss.com/docs/gradient-color-stops
			*/
			"gradient-to": [{ to: scaleColor() }],
			/**
			* Border Radius
			* @see https://tailwindcss.com/docs/border-radius
			*/
			rounded: [{ rounded: scaleRadius() }],
			/**
			* Border Radius Start
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-s": [{ "rounded-s": scaleRadius() }],
			/**
			* Border Radius End
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-e": [{ "rounded-e": scaleRadius() }],
			/**
			* Border Radius Top
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-t": [{ "rounded-t": scaleRadius() }],
			/**
			* Border Radius Right
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-r": [{ "rounded-r": scaleRadius() }],
			/**
			* Border Radius Bottom
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-b": [{ "rounded-b": scaleRadius() }],
			/**
			* Border Radius Left
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-l": [{ "rounded-l": scaleRadius() }],
			/**
			* Border Radius Start Start
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-ss": [{ "rounded-ss": scaleRadius() }],
			/**
			* Border Radius Start End
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-se": [{ "rounded-se": scaleRadius() }],
			/**
			* Border Radius End End
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-ee": [{ "rounded-ee": scaleRadius() }],
			/**
			* Border Radius End Start
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-es": [{ "rounded-es": scaleRadius() }],
			/**
			* Border Radius Top Left
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-tl": [{ "rounded-tl": scaleRadius() }],
			/**
			* Border Radius Top Right
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-tr": [{ "rounded-tr": scaleRadius() }],
			/**
			* Border Radius Bottom Right
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-br": [{ "rounded-br": scaleRadius() }],
			/**
			* Border Radius Bottom Left
			* @see https://tailwindcss.com/docs/border-radius
			*/
			"rounded-bl": [{ "rounded-bl": scaleRadius() }],
			/**
			* Border Width
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w": [{ border: scaleBorderWidth() }],
			/**
			* Border Width Inline
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-x": [{ "border-x": scaleBorderWidth() }],
			/**
			* Border Width Block
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-y": [{ "border-y": scaleBorderWidth() }],
			/**
			* Border Width Inline Start
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-s": [{ "border-s": scaleBorderWidth() }],
			/**
			* Border Width Inline End
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-e": [{ "border-e": scaleBorderWidth() }],
			/**
			* Border Width Block Start
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-bs": [{ "border-bs": scaleBorderWidth() }],
			/**
			* Border Width Block End
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-be": [{ "border-be": scaleBorderWidth() }],
			/**
			* Border Width Top
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-t": [{ "border-t": scaleBorderWidth() }],
			/**
			* Border Width Right
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-r": [{ "border-r": scaleBorderWidth() }],
			/**
			* Border Width Bottom
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-b": [{ "border-b": scaleBorderWidth() }],
			/**
			* Border Width Left
			* @see https://tailwindcss.com/docs/border-width
			*/
			"border-w-l": [{ "border-l": scaleBorderWidth() }],
			/**
			* Divide Width X
			* @see https://tailwindcss.com/docs/border-width#between-children
			*/
			"divide-x": [{ "divide-x": scaleBorderWidth() }],
			/**
			* Divide Width X Reverse
			* @see https://tailwindcss.com/docs/border-width#between-children
			*/
			"divide-x-reverse": ["divide-x-reverse"],
			/**
			* Divide Width Y
			* @see https://tailwindcss.com/docs/border-width#between-children
			*/
			"divide-y": [{ "divide-y": scaleBorderWidth() }],
			/**
			* Divide Width Y Reverse
			* @see https://tailwindcss.com/docs/border-width#between-children
			*/
			"divide-y-reverse": ["divide-y-reverse"],
			/**
			* Border Style
			* @see https://tailwindcss.com/docs/border-style
			*/
			"border-style": [{ border: [
				...scaleLineStyle(),
				"hidden",
				"none"
			] }],
			/**
			* Divide Style
			* @see https://tailwindcss.com/docs/border-style#setting-the-divider-style
			*/
			"divide-style": [{ divide: [
				...scaleLineStyle(),
				"hidden",
				"none"
			] }],
			/**
			* Border Color
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color": [{ border: scaleColor() }],
			/**
			* Border Color Inline
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-x": [{ "border-x": scaleColor() }],
			/**
			* Border Color Block
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-y": [{ "border-y": scaleColor() }],
			/**
			* Border Color Inline Start
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-s": [{ "border-s": scaleColor() }],
			/**
			* Border Color Inline End
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-e": [{ "border-e": scaleColor() }],
			/**
			* Border Color Block Start
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-bs": [{ "border-bs": scaleColor() }],
			/**
			* Border Color Block End
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-be": [{ "border-be": scaleColor() }],
			/**
			* Border Color Top
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-t": [{ "border-t": scaleColor() }],
			/**
			* Border Color Right
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-r": [{ "border-r": scaleColor() }],
			/**
			* Border Color Bottom
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-b": [{ "border-b": scaleColor() }],
			/**
			* Border Color Left
			* @see https://tailwindcss.com/docs/border-color
			*/
			"border-color-l": [{ "border-l": scaleColor() }],
			/**
			* Divide Color
			* @see https://tailwindcss.com/docs/divide-color
			*/
			"divide-color": [{ divide: scaleColor() }],
			/**
			* Outline Style
			* @see https://tailwindcss.com/docs/outline-style
			*/
			"outline-style": [{ outline: [
				...scaleLineStyle(),
				"none",
				"hidden"
			] }],
			/**
			* Outline Offset
			* @see https://tailwindcss.com/docs/outline-offset
			*/
			"outline-offset": [{ "outline-offset": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Outline Width
			* @see https://tailwindcss.com/docs/outline-width
			*/
			"outline-w": [{ outline: [
				"",
				isNumber,
				isArbitraryVariableLength,
				isArbitraryLength
			] }],
			/**
			* Outline Color
			* @see https://tailwindcss.com/docs/outline-color
			*/
			"outline-color": [{ outline: scaleColor() }],
			/**
			* Box Shadow
			* @see https://tailwindcss.com/docs/box-shadow
			*/
			shadow: [{ shadow: [
				"",
				"inner",
				"none",
				themeShadow,
				isArbitraryVariableShadow,
				isArbitraryShadow
			] }],
			/**
			* Box Shadow Color
			* @see https://tailwindcss.com/docs/box-shadow#setting-the-shadow-color
			*/
			"shadow-color": [{ shadow: scaleColor() }],
			/**
			* Inset Box Shadow
			* @see https://tailwindcss.com/docs/box-shadow#adding-an-inset-shadow
			*/
			"inset-shadow": [{ "inset-shadow": [
				"none",
				themeInsetShadow,
				isArbitraryVariableShadow,
				isArbitraryShadow
			] }],
			/**
			* Inset Box Shadow Color
			* @see https://tailwindcss.com/docs/box-shadow#setting-the-inset-shadow-color
			*/
			"inset-shadow-color": [{ "inset-shadow": scaleColor() }],
			/**
			* Ring Width
			* @see https://tailwindcss.com/docs/box-shadow#adding-a-ring
			*/
			"ring-w": [{ ring: scaleBorderWidth() }],
			/**
			* Ring Width Inset
			* @see https://v3.tailwindcss.com/docs/ring-width#inset-rings
			* @deprecated since Tailwind CSS v4.0.0
			* @see https://github.com/tailwindlabs/tailwindcss/blob/v4.0.0/packages/tailwindcss/src/utilities.ts#L4158
			*/
			"ring-w-inset": ["ring-inset"],
			/**
			* Ring Color
			* @see https://tailwindcss.com/docs/box-shadow#setting-the-ring-color
			*/
			"ring-color": [{ ring: scaleColor() }],
			/**
			* Ring Offset Width
			* @see https://v3.tailwindcss.com/docs/ring-offset-width
			* @deprecated since Tailwind CSS v4.0.0
			* @see https://github.com/tailwindlabs/tailwindcss/blob/v4.0.0/packages/tailwindcss/src/utilities.ts#L4158
			*/
			"ring-offset-w": [{ "ring-offset": [isNumber, isArbitraryLength] }],
			/**
			* Ring Offset Color
			* @see https://v3.tailwindcss.com/docs/ring-offset-color
			* @deprecated since Tailwind CSS v4.0.0
			* @see https://github.com/tailwindlabs/tailwindcss/blob/v4.0.0/packages/tailwindcss/src/utilities.ts#L4158
			*/
			"ring-offset-color": [{ "ring-offset": scaleColor() }],
			/**
			* Inset Ring Width
			* @see https://tailwindcss.com/docs/box-shadow#adding-an-inset-ring
			*/
			"inset-ring-w": [{ "inset-ring": scaleBorderWidth() }],
			/**
			* Inset Ring Color
			* @see https://tailwindcss.com/docs/box-shadow#setting-the-inset-ring-color
			*/
			"inset-ring-color": [{ "inset-ring": scaleColor() }],
			/**
			* Text Shadow
			* @see https://tailwindcss.com/docs/text-shadow
			*/
			"text-shadow": [{ "text-shadow": [
				"none",
				themeTextShadow,
				isArbitraryVariableShadow,
				isArbitraryShadow
			] }],
			/**
			* Text Shadow Color
			* @see https://tailwindcss.com/docs/text-shadow#setting-the-shadow-color
			*/
			"text-shadow-color": [{ "text-shadow": scaleColor() }],
			/**
			* Opacity
			* @see https://tailwindcss.com/docs/opacity
			*/
			opacity: [{ opacity: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Mix Blend Mode
			* @see https://tailwindcss.com/docs/mix-blend-mode
			*/
			"mix-blend": [{ "mix-blend": [
				...scaleBlendMode(),
				"plus-darker",
				"plus-lighter"
			] }],
			/**
			* Background Blend Mode
			* @see https://tailwindcss.com/docs/background-blend-mode
			*/
			"bg-blend": [{ "bg-blend": scaleBlendMode() }],
			/**
			* Mask Clip
			* @see https://tailwindcss.com/docs/mask-clip
			*/
			"mask-clip": [{ "mask-clip": [
				"border",
				"padding",
				"content",
				"fill",
				"stroke",
				"view"
			] }, "mask-no-clip"],
			/**
			* Mask Composite
			* @see https://tailwindcss.com/docs/mask-composite
			*/
			"mask-composite": [{ mask: [
				"add",
				"subtract",
				"intersect",
				"exclude"
			] }],
			/**
			* Mask Image
			* @see https://tailwindcss.com/docs/mask-image
			*/
			"mask-image-linear-pos": [{ "mask-linear": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			"mask-image-linear-from-pos": [{ "mask-linear-from": scaleMaskImagePosition() }],
			"mask-image-linear-to-pos": [{ "mask-linear-to": scaleMaskImagePosition() }],
			"mask-image-linear-from-color": [{ "mask-linear-from": scaleColor() }],
			"mask-image-linear-to-color": [{ "mask-linear-to": scaleColor() }],
			"mask-image-t-from-pos": [{ "mask-t-from": scaleMaskImagePosition() }],
			"mask-image-t-to-pos": [{ "mask-t-to": scaleMaskImagePosition() }],
			"mask-image-t-from-color": [{ "mask-t-from": scaleColor() }],
			"mask-image-t-to-color": [{ "mask-t-to": scaleColor() }],
			"mask-image-r-from-pos": [{ "mask-r-from": scaleMaskImagePosition() }],
			"mask-image-r-to-pos": [{ "mask-r-to": scaleMaskImagePosition() }],
			"mask-image-r-from-color": [{ "mask-r-from": scaleColor() }],
			"mask-image-r-to-color": [{ "mask-r-to": scaleColor() }],
			"mask-image-b-from-pos": [{ "mask-b-from": scaleMaskImagePosition() }],
			"mask-image-b-to-pos": [{ "mask-b-to": scaleMaskImagePosition() }],
			"mask-image-b-from-color": [{ "mask-b-from": scaleColor() }],
			"mask-image-b-to-color": [{ "mask-b-to": scaleColor() }],
			"mask-image-l-from-pos": [{ "mask-l-from": scaleMaskImagePosition() }],
			"mask-image-l-to-pos": [{ "mask-l-to": scaleMaskImagePosition() }],
			"mask-image-l-from-color": [{ "mask-l-from": scaleColor() }],
			"mask-image-l-to-color": [{ "mask-l-to": scaleColor() }],
			"mask-image-x-from-pos": [{ "mask-x-from": scaleMaskImagePosition() }],
			"mask-image-x-to-pos": [{ "mask-x-to": scaleMaskImagePosition() }],
			"mask-image-x-from-color": [{ "mask-x-from": scaleColor() }],
			"mask-image-x-to-color": [{ "mask-x-to": scaleColor() }],
			"mask-image-y-from-pos": [{ "mask-y-from": scaleMaskImagePosition() }],
			"mask-image-y-to-pos": [{ "mask-y-to": scaleMaskImagePosition() }],
			"mask-image-y-from-color": [{ "mask-y-from": scaleColor() }],
			"mask-image-y-to-color": [{ "mask-y-to": scaleColor() }],
			"mask-image-radial": [{ "mask-radial": [isArbitraryVariable, isArbitraryValue] }],
			"mask-image-radial-from-pos": [{ "mask-radial-from": scaleMaskImagePosition() }],
			"mask-image-radial-to-pos": [{ "mask-radial-to": scaleMaskImagePosition() }],
			"mask-image-radial-from-color": [{ "mask-radial-from": scaleColor() }],
			"mask-image-radial-to-color": [{ "mask-radial-to": scaleColor() }],
			"mask-image-radial-shape": [{ mask: ["circle", "ellipse"] }],
			"mask-image-radial-size": [{ "mask-radial": [{
				closest: ["side", "corner"],
				farthest: ["side", "corner"]
			}] }],
			"mask-image-radial-pos": [{ "mask-radial-at": scalePositionWithArbitrary() }],
			"mask-image-conic-pos": [{ "mask-conic": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			"mask-image-conic-from-pos": [{ "mask-conic-from": scaleMaskImagePosition() }],
			"mask-image-conic-to-pos": [{ "mask-conic-to": scaleMaskImagePosition() }],
			"mask-image-conic-from-color": [{ "mask-conic-from": scaleColor() }],
			"mask-image-conic-to-color": [{ "mask-conic-to": scaleColor() }],
			/**
			* Mask Mode
			* @see https://tailwindcss.com/docs/mask-mode
			*/
			"mask-mode": [{ mask: [
				"alpha",
				"luminance",
				"match"
			] }],
			/**
			* Mask Origin
			* @see https://tailwindcss.com/docs/mask-origin
			*/
			"mask-origin": [{ "mask-origin": [
				"border",
				"padding",
				"content",
				"fill",
				"stroke",
				"view"
			] }],
			/**
			* Mask Position
			* @see https://tailwindcss.com/docs/mask-position
			*/
			"mask-position": [{ mask: scaleBgPosition() }],
			/**
			* Mask Repeat
			* @see https://tailwindcss.com/docs/mask-repeat
			*/
			"mask-repeat": [{ mask: scaleBgRepeat() }],
			/**
			* Mask Size
			* @see https://tailwindcss.com/docs/mask-size
			*/
			"mask-size": [{ mask: scaleBgSize() }],
			/**
			* Mask Type
			* @see https://tailwindcss.com/docs/mask-type
			*/
			"mask-type": [{ "mask-type": ["alpha", "luminance"] }],
			/**
			* Mask Image
			* @see https://tailwindcss.com/docs/mask-image
			*/
			"mask-image": [{ mask: [
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Filter
			* @see https://tailwindcss.com/docs/filter
			*/
			filter: [{ filter: [
				"",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Blur
			* @see https://tailwindcss.com/docs/blur
			*/
			blur: [{ blur: scaleBlur() }],
			/**
			* Brightness
			* @see https://tailwindcss.com/docs/brightness
			*/
			brightness: [{ brightness: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Contrast
			* @see https://tailwindcss.com/docs/contrast
			*/
			contrast: [{ contrast: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Drop Shadow
			* @see https://tailwindcss.com/docs/drop-shadow
			*/
			"drop-shadow": [{ "drop-shadow": [
				"",
				"none",
				themeDropShadow,
				isArbitraryVariableShadow,
				isArbitraryShadow
			] }],
			/**
			* Drop Shadow Color
			* @see https://tailwindcss.com/docs/filter-drop-shadow#setting-the-shadow-color
			*/
			"drop-shadow-color": [{ "drop-shadow": scaleColor() }],
			/**
			* Grayscale
			* @see https://tailwindcss.com/docs/grayscale
			*/
			grayscale: [{ grayscale: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Hue Rotate
			* @see https://tailwindcss.com/docs/hue-rotate
			*/
			"hue-rotate": [{ "hue-rotate": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Invert
			* @see https://tailwindcss.com/docs/invert
			*/
			invert: [{ invert: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Saturate
			* @see https://tailwindcss.com/docs/saturate
			*/
			saturate: [{ saturate: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Sepia
			* @see https://tailwindcss.com/docs/sepia
			*/
			sepia: [{ sepia: [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Filter
			* @see https://tailwindcss.com/docs/backdrop-filter
			*/
			"backdrop-filter": [{ "backdrop-filter": [
				"",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Blur
			* @see https://tailwindcss.com/docs/backdrop-blur
			*/
			"backdrop-blur": [{ "backdrop-blur": scaleBlur() }],
			/**
			* Backdrop Brightness
			* @see https://tailwindcss.com/docs/backdrop-brightness
			*/
			"backdrop-brightness": [{ "backdrop-brightness": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Contrast
			* @see https://tailwindcss.com/docs/backdrop-contrast
			*/
			"backdrop-contrast": [{ "backdrop-contrast": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Grayscale
			* @see https://tailwindcss.com/docs/backdrop-grayscale
			*/
			"backdrop-grayscale": [{ "backdrop-grayscale": [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Hue Rotate
			* @see https://tailwindcss.com/docs/backdrop-hue-rotate
			*/
			"backdrop-hue-rotate": [{ "backdrop-hue-rotate": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Invert
			* @see https://tailwindcss.com/docs/backdrop-invert
			*/
			"backdrop-invert": [{ "backdrop-invert": [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Opacity
			* @see https://tailwindcss.com/docs/backdrop-opacity
			*/
			"backdrop-opacity": [{ "backdrop-opacity": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Saturate
			* @see https://tailwindcss.com/docs/backdrop-saturate
			*/
			"backdrop-saturate": [{ "backdrop-saturate": [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backdrop Sepia
			* @see https://tailwindcss.com/docs/backdrop-sepia
			*/
			"backdrop-sepia": [{ "backdrop-sepia": [
				"",
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Border Collapse
			* @see https://tailwindcss.com/docs/border-collapse
			*/
			"border-collapse": [{ border: ["collapse", "separate"] }],
			/**
			* Border Spacing
			* @see https://tailwindcss.com/docs/border-spacing
			*/
			"border-spacing": [{ "border-spacing": scaleUnambiguousSpacing() }],
			/**
			* Border Spacing X
			* @see https://tailwindcss.com/docs/border-spacing
			*/
			"border-spacing-x": [{ "border-spacing-x": scaleUnambiguousSpacing() }],
			/**
			* Border Spacing Y
			* @see https://tailwindcss.com/docs/border-spacing
			*/
			"border-spacing-y": [{ "border-spacing-y": scaleUnambiguousSpacing() }],
			/**
			* Table Layout
			* @see https://tailwindcss.com/docs/table-layout
			*/
			"table-layout": [{ table: ["auto", "fixed"] }],
			/**
			* Caption Side
			* @see https://tailwindcss.com/docs/caption-side
			*/
			caption: [{ caption: ["top", "bottom"] }],
			/**
			* Transition Property
			* @see https://tailwindcss.com/docs/transition-property
			*/
			transition: [{ transition: [
				"",
				"all",
				"colors",
				"opacity",
				"shadow",
				"transform",
				"none",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Transition Behavior
			* @see https://tailwindcss.com/docs/transition-behavior
			*/
			"transition-behavior": [{ transition: ["normal", "discrete"] }],
			/**
			* Transition Duration
			* @see https://tailwindcss.com/docs/transition-duration
			*/
			duration: [{ duration: [
				isNumber,
				"initial",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Transition Timing Function
			* @see https://tailwindcss.com/docs/transition-timing-function
			*/
			ease: [{ ease: [
				"linear",
				"initial",
				themeEase,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Transition Delay
			* @see https://tailwindcss.com/docs/transition-delay
			*/
			delay: [{ delay: [
				isNumber,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Animation
			* @see https://tailwindcss.com/docs/animation
			*/
			animate: [{ animate: [
				"none",
				themeAnimate,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Backface Visibility
			* @see https://tailwindcss.com/docs/backface-visibility
			*/
			backface: [{ backface: ["hidden", "visible"] }],
			/**
			* Perspective
			* @see https://tailwindcss.com/docs/perspective
			*/
			perspective: [{ perspective: [
				themePerspective,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Perspective Origin
			* @see https://tailwindcss.com/docs/perspective-origin
			*/
			"perspective-origin": [{ "perspective-origin": scalePositionWithArbitrary() }],
			/**
			* Rotate
			* @see https://tailwindcss.com/docs/rotate
			*/
			rotate: [{ rotate: scaleRotate() }],
			/**
			* Rotate X
			* @see https://tailwindcss.com/docs/rotate
			*/
			"rotate-x": [{ "rotate-x": scaleRotate() }],
			/**
			* Rotate Y
			* @see https://tailwindcss.com/docs/rotate
			*/
			"rotate-y": [{ "rotate-y": scaleRotate() }],
			/**
			* Rotate Z
			* @see https://tailwindcss.com/docs/rotate
			*/
			"rotate-z": [{ "rotate-z": scaleRotate() }],
			/**
			* Scale
			* @see https://tailwindcss.com/docs/scale
			*/
			scale: [{ scale: scaleScale() }],
			/**
			* Scale X
			* @see https://tailwindcss.com/docs/scale
			*/
			"scale-x": [{ "scale-x": scaleScale() }],
			/**
			* Scale Y
			* @see https://tailwindcss.com/docs/scale
			*/
			"scale-y": [{ "scale-y": scaleScale() }],
			/**
			* Scale Z
			* @see https://tailwindcss.com/docs/scale
			*/
			"scale-z": [{ "scale-z": scaleScale() }],
			/**
			* Scale 3D
			* @see https://tailwindcss.com/docs/scale
			*/
			"scale-3d": ["scale-3d"],
			/**
			* Skew
			* @see https://tailwindcss.com/docs/skew
			*/
			skew: [{ skew: scaleSkew() }],
			/**
			* Skew X
			* @see https://tailwindcss.com/docs/skew
			*/
			"skew-x": [{ "skew-x": scaleSkew() }],
			/**
			* Skew Y
			* @see https://tailwindcss.com/docs/skew
			*/
			"skew-y": [{ "skew-y": scaleSkew() }],
			/**
			* Transform
			* @see https://tailwindcss.com/docs/transform
			*/
			transform: [{ transform: [
				isArbitraryVariable,
				isArbitraryValue,
				"",
				"none",
				"gpu",
				"cpu"
			] }],
			/**
			* Transform Origin
			* @see https://tailwindcss.com/docs/transform-origin
			*/
			"transform-origin": [{ origin: scalePositionWithArbitrary() }],
			/**
			* Transform Style
			* @see https://tailwindcss.com/docs/transform-style
			*/
			"transform-style": [{ transform: ["3d", "flat"] }],
			/**
			* Transform Box
			* @see https://github.com/tailwindlabs/tailwindcss/pull/13248
			*/
			"transform-box": [{ transform: [
				"content",
				"border",
				"fill",
				"stroke",
				"view"
			] }],
			/**
			* Translate
			* @see https://tailwindcss.com/docs/translate
			*/
			translate: [{ translate: scaleTranslate() }],
			/**
			* Translate X
			* @see https://tailwindcss.com/docs/translate
			*/
			"translate-x": [{ "translate-x": scaleTranslate() }],
			/**
			* Translate Y
			* @see https://tailwindcss.com/docs/translate
			*/
			"translate-y": [{ "translate-y": scaleTranslate() }],
			/**
			* Translate Z
			* @see https://tailwindcss.com/docs/translate
			*/
			"translate-z": [{ "translate-z": scaleTranslate() }],
			/**
			* Translate None
			* @see https://tailwindcss.com/docs/translate
			*/
			"translate-none": ["translate-none"],
			/**
			* Translate 3D
			* @see https://github.com/tailwindlabs/tailwindcss/pull/13248
			*/
			"translate-3d": ["translate-3d"],
			/**
			* Zoom
			* @see https://tailwindcss.com/docs/zoom
			*/
			zoom: [{ zoom: [
				isInteger,
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Accent Color
			* @see https://tailwindcss.com/docs/accent-color
			*/
			accent: [{ accent: scaleColor() }],
			/**
			* Appearance
			* @see https://tailwindcss.com/docs/appearance
			*/
			appearance: [{ appearance: ["none", "auto"] }],
			/**
			* Caret Color
			* @see https://tailwindcss.com/docs/just-in-time-mode#caret-color-utilities
			*/
			"caret-color": [{ caret: scaleColor() }],
			/**
			* Color Scheme
			* @see https://tailwindcss.com/docs/color-scheme
			*/
			"color-scheme": [{ scheme: [
				"normal",
				"dark",
				"light",
				"light-dark",
				"only-dark",
				"only-light"
			] }],
			/**
			* Cursor
			* @see https://tailwindcss.com/docs/cursor
			*/
			cursor: [{ cursor: [
				"auto",
				"default",
				"pointer",
				"wait",
				"text",
				"move",
				"help",
				"not-allowed",
				"none",
				"context-menu",
				"progress",
				"cell",
				"crosshair",
				"vertical-text",
				"alias",
				"copy",
				"no-drop",
				"grab",
				"grabbing",
				"all-scroll",
				"col-resize",
				"row-resize",
				"n-resize",
				"e-resize",
				"s-resize",
				"w-resize",
				"ne-resize",
				"nw-resize",
				"se-resize",
				"sw-resize",
				"ew-resize",
				"ns-resize",
				"nesw-resize",
				"nwse-resize",
				"zoom-in",
				"zoom-out",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Field Sizing
			* @see https://tailwindcss.com/docs/field-sizing
			*/
			"field-sizing": [{ "field-sizing": ["fixed", "content"] }],
			/**
			* Pointer Events
			* @see https://tailwindcss.com/docs/pointer-events
			*/
			"pointer-events": [{ "pointer-events": ["auto", "none"] }],
			/**
			* Resize
			* @see https://tailwindcss.com/docs/resize
			*/
			resize: [{ resize: [
				"none",
				"",
				"y",
				"x"
			] }],
			/**
			* Scroll Behavior
			* @see https://tailwindcss.com/docs/scroll-behavior
			*/
			"scroll-behavior": [{ scroll: ["auto", "smooth"] }],
			/**
			* Scrollbar Thumb Color
			* @see https://tailwindcss.com/docs/scrollbar-color
			*/
			"scrollbar-thumb-color": [{ "scrollbar-thumb": scaleColor() }],
			/**
			* Scrollbar Track Color
			* @see https://tailwindcss.com/docs/scrollbar-color
			*/
			"scrollbar-track-color": [{ "scrollbar-track": scaleColor() }],
			/**
			* Scrollbar Gutter
			* @see https://tailwindcss.com/docs/scrollbar-gutter
			*/
			"scrollbar-gutter": [{ "scrollbar-gutter": [
				"auto",
				"stable",
				"both"
			] }],
			/**
			* Scrollbar Width
			* @see https://tailwindcss.com/docs/scrollbar-width
			*/
			"scrollbar-w": [{ scrollbar: [
				"auto",
				"thin",
				"none"
			] }],
			/**
			* Scroll Margin
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-m": [{ "scroll-m": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Inline
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mx": [{ "scroll-mx": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Block
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-my": [{ "scroll-my": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Inline Start
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-ms": [{ "scroll-ms": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Inline End
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-me": [{ "scroll-me": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Block Start
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mbs": [{ "scroll-mbs": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Block End
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mbe": [{ "scroll-mbe": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Top
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mt": [{ "scroll-mt": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Right
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mr": [{ "scroll-mr": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Bottom
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-mb": [{ "scroll-mb": scaleUnambiguousSpacing() }],
			/**
			* Scroll Margin Left
			* @see https://tailwindcss.com/docs/scroll-margin
			*/
			"scroll-ml": [{ "scroll-ml": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-p": [{ "scroll-p": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Inline
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-px": [{ "scroll-px": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Block
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-py": [{ "scroll-py": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Inline Start
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-ps": [{ "scroll-ps": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Inline End
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pe": [{ "scroll-pe": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Block Start
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pbs": [{ "scroll-pbs": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Block End
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pbe": [{ "scroll-pbe": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Top
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pt": [{ "scroll-pt": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Right
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pr": [{ "scroll-pr": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Bottom
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pb": [{ "scroll-pb": scaleUnambiguousSpacing() }],
			/**
			* Scroll Padding Left
			* @see https://tailwindcss.com/docs/scroll-padding
			*/
			"scroll-pl": [{ "scroll-pl": scaleUnambiguousSpacing() }],
			/**
			* Scroll Snap Align
			* @see https://tailwindcss.com/docs/scroll-snap-align
			*/
			"snap-align": [{ snap: [
				"start",
				"end",
				"center",
				"align-none"
			] }],
			/**
			* Scroll Snap Stop
			* @see https://tailwindcss.com/docs/scroll-snap-stop
			*/
			"snap-stop": [{ snap: ["normal", "always"] }],
			/**
			* Scroll Snap Type
			* @see https://tailwindcss.com/docs/scroll-snap-type
			*/
			"snap-type": [{ snap: [
				"none",
				"x",
				"y",
				"both"
			] }],
			/**
			* Scroll Snap Type Strictness
			* @see https://tailwindcss.com/docs/scroll-snap-type
			*/
			"snap-strictness": [{ snap: ["mandatory", "proximity"] }],
			/**
			* Touch Action
			* @see https://tailwindcss.com/docs/touch-action
			*/
			touch: [{ touch: [
				"auto",
				"none",
				"manipulation"
			] }],
			/**
			* Touch Action X
			* @see https://tailwindcss.com/docs/touch-action
			*/
			"touch-x": [{ "touch-pan": [
				"x",
				"left",
				"right"
			] }],
			/**
			* Touch Action Y
			* @see https://tailwindcss.com/docs/touch-action
			*/
			"touch-y": [{ "touch-pan": [
				"y",
				"up",
				"down"
			] }],
			/**
			* Touch Action Pinch Zoom
			* @see https://tailwindcss.com/docs/touch-action
			*/
			"touch-pz": ["touch-pinch-zoom"],
			/**
			* User Select
			* @see https://tailwindcss.com/docs/user-select
			*/
			select: [{ select: [
				"none",
				"text",
				"all",
				"auto"
			] }],
			/**
			* Will Change
			* @see https://tailwindcss.com/docs/will-change
			*/
			"will-change": [{ "will-change": [
				"auto",
				"scroll",
				"contents",
				"transform",
				isArbitraryVariable,
				isArbitraryValue
			] }],
			/**
			* Fill
			* @see https://tailwindcss.com/docs/fill
			*/
			fill: [{ fill: ["none", ...scaleColor()] }],
			/**
			* Stroke Width
			* @see https://tailwindcss.com/docs/stroke-width
			*/
			"stroke-w": [{ stroke: [
				isNumber,
				isArbitraryVariableLength,
				isArbitraryLength,
				isArbitraryNumber
			] }],
			/**
			* Stroke
			* @see https://tailwindcss.com/docs/stroke
			*/
			stroke: [{ stroke: ["none", ...scaleColor()] }],
			/**
			* Forced Color Adjust
			* @see https://tailwindcss.com/docs/forced-color-adjust
			*/
			"forced-color-adjust": [{ "forced-color-adjust": ["auto", "none"] }]
		},
		conflictingClassGroups: {
			"container-named": ["container-type"],
			overflow: ["overflow-x", "overflow-y"],
			overscroll: ["overscroll-x", "overscroll-y"],
			inset: [
				"inset-x",
				"inset-y",
				"inset-bs",
				"inset-be",
				"start",
				"end",
				"top",
				"right",
				"bottom",
				"left"
			],
			"inset-x": [
				"start",
				"end",
				"right",
				"left"
			],
			"inset-y": [
				"inset-bs",
				"inset-be",
				"top",
				"bottom"
			],
			flex: [
				"basis",
				"grow",
				"shrink"
			],
			gap: ["gap-x", "gap-y"],
			"place-content": ["align-content", "justify-content"],
			"place-items": ["align-items", "justify-items"],
			"place-self": ["align-self", "justify-self"],
			p: [
				"px",
				"py",
				"ps",
				"pe",
				"pbs",
				"pbe",
				"pt",
				"pr",
				"pb",
				"pl"
			],
			px: [
				"ps",
				"pe",
				"pr",
				"pl"
			],
			py: [
				"pbs",
				"pbe",
				"pt",
				"pb"
			],
			m: [
				"mx",
				"my",
				"ms",
				"me",
				"mbs",
				"mbe",
				"mt",
				"mr",
				"mb",
				"ml"
			],
			mx: [
				"ms",
				"me",
				"mr",
				"ml"
			],
			my: [
				"mbs",
				"mbe",
				"mt",
				"mb"
			],
			size: ["w", "h"],
			"font-size": ["leading"],
			"fvn-normal": [
				"fvn-ordinal",
				"fvn-slashed-zero",
				"fvn-figure",
				"fvn-spacing",
				"fvn-fraction"
			],
			"fvn-ordinal": ["fvn-normal"],
			"fvn-slashed-zero": ["fvn-normal"],
			"fvn-figure": ["fvn-normal"],
			"fvn-spacing": ["fvn-normal"],
			"fvn-fraction": ["fvn-normal"],
			"line-clamp": ["display", "overflow"],
			truncate: [
				"text-overflow",
				"overflow",
				"overflow-x",
				"overflow-y",
				"whitespace"
			],
			sr: [
				"not-sr",
				"position",
				"size",
				"w",
				"h",
				"p",
				"px",
				"py",
				"ps",
				"pe",
				"pbs",
				"pbe",
				"pt",
				"pr",
				"pb",
				"pl",
				"m",
				"mx",
				"my",
				"ms",
				"me",
				"mbs",
				"mbe",
				"mt",
				"mr",
				"mb",
				"ml",
				"overflow",
				"overflow-x",
				"overflow-y",
				"whitespace"
			],
			"not-sr": ["sr"],
			rounded: [
				"rounded-s",
				"rounded-e",
				"rounded-t",
				"rounded-r",
				"rounded-b",
				"rounded-l",
				"rounded-ss",
				"rounded-se",
				"rounded-ee",
				"rounded-es",
				"rounded-tl",
				"rounded-tr",
				"rounded-br",
				"rounded-bl"
			],
			"rounded-s": ["rounded-ss", "rounded-es"],
			"rounded-e": ["rounded-se", "rounded-ee"],
			"rounded-t": ["rounded-tl", "rounded-tr"],
			"rounded-r": ["rounded-tr", "rounded-br"],
			"rounded-b": ["rounded-br", "rounded-bl"],
			"rounded-l": ["rounded-tl", "rounded-bl"],
			"border-spacing": ["border-spacing-x", "border-spacing-y"],
			"border-w": [
				"border-w-x",
				"border-w-y",
				"border-w-s",
				"border-w-e",
				"border-w-bs",
				"border-w-be",
				"border-w-t",
				"border-w-r",
				"border-w-b",
				"border-w-l"
			],
			"border-w-x": [
				"border-w-s",
				"border-w-e",
				"border-w-r",
				"border-w-l"
			],
			"border-w-y": [
				"border-w-bs",
				"border-w-be",
				"border-w-t",
				"border-w-b"
			],
			"border-color": [
				"border-color-x",
				"border-color-y",
				"border-color-s",
				"border-color-e",
				"border-color-bs",
				"border-color-be",
				"border-color-t",
				"border-color-r",
				"border-color-b",
				"border-color-l"
			],
			"border-color-x": [
				"border-color-s",
				"border-color-e",
				"border-color-r",
				"border-color-l"
			],
			"border-color-y": [
				"border-color-bs",
				"border-color-be",
				"border-color-t",
				"border-color-b"
			],
			"mask-image-x-from-pos": ["mask-image-r-from-pos", "mask-image-l-from-pos"],
			"mask-image-x-to-pos": ["mask-image-r-to-pos", "mask-image-l-to-pos"],
			"mask-image-x-from-color": ["mask-image-r-from-color", "mask-image-l-from-color"],
			"mask-image-x-to-color": ["mask-image-r-to-color", "mask-image-l-to-color"],
			"mask-image-y-from-pos": ["mask-image-t-from-pos", "mask-image-b-from-pos"],
			"mask-image-y-to-pos": ["mask-image-t-to-pos", "mask-image-b-to-pos"],
			"mask-image-y-from-color": ["mask-image-t-from-color", "mask-image-b-from-color"],
			"mask-image-y-to-color": ["mask-image-t-to-color", "mask-image-b-to-color"],
			translate: [
				"translate-x",
				"translate-y",
				"translate-none"
			],
			"translate-none": [
				"translate",
				"translate-x",
				"translate-y",
				"translate-z",
				"translate-3d"
			],
			"translate-x": ["translate-none"],
			"translate-y": ["translate-none"],
			"translate-z": ["translate-none"],
			"translate-3d": ["translate-none"],
			"scroll-m": [
				"scroll-mx",
				"scroll-my",
				"scroll-ms",
				"scroll-me",
				"scroll-mbs",
				"scroll-mbe",
				"scroll-mt",
				"scroll-mr",
				"scroll-mb",
				"scroll-ml"
			],
			"scroll-mx": [
				"scroll-ms",
				"scroll-me",
				"scroll-mr",
				"scroll-ml"
			],
			"scroll-my": [
				"scroll-mbs",
				"scroll-mbe",
				"scroll-mt",
				"scroll-mb"
			],
			"scroll-p": [
				"scroll-px",
				"scroll-py",
				"scroll-ps",
				"scroll-pe",
				"scroll-pbs",
				"scroll-pbe",
				"scroll-pt",
				"scroll-pr",
				"scroll-pb",
				"scroll-pl"
			],
			"scroll-px": [
				"scroll-ps",
				"scroll-pe",
				"scroll-pr",
				"scroll-pl"
			],
			"scroll-py": [
				"scroll-pbs",
				"scroll-pbe",
				"scroll-pt",
				"scroll-pb"
			],
			contain: [
				"contain-size",
				"contain-layout",
				"contain-paint",
				"contain-style"
			],
			"contain-size": ["contain"],
			"contain-layout": ["contain"],
			"contain-paint": ["contain"],
			"contain-style": ["contain"],
			touch: [
				"touch-x",
				"touch-y",
				"touch-pz"
			],
			"touch-x": ["touch"],
			"touch-y": ["touch"],
			"touch-pz": ["touch"]
		},
		conflictingClassGroupModifiers: { "font-size": ["leading"] },
		postfixLookupClassGroups: ["container-type"],
		orderSensitiveModifiers: [
			"*",
			"**",
			"after",
			"backdrop",
			"before",
			"details-content",
			"file",
			"first-letter",
			"first-line",
			"marker",
			"placeholder",
			"selection"
		]
	};
};
var twMerge = /*#__PURE__*/ createTailwindMerge(getDefaultConfig);
// src/app/kit/utils.ts
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
// src/app/kit/button.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<button>`);
var buttonVariants = cva("group/button rounded-lg border border-transparent bg-clip-padding text-sm font-medium focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg:not([class*='size-'])]:size-4 inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-all outline-none select-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", {
	variants: {
		variant: {
			default: "bg-primary text-primary-foreground hover:bg-primary/80",
			outline: "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
			secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
			ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
			destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
			link: "text-primary underline-offset-4 hover:underline"
		},
		size: {
			default: "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
			xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
			sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
			lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
			icon: "size-8",
			"icon-xs": "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
			"icon-sm": "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
			"icon-lg": "size-9"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
var Button = (props) => {
	const rest = omit(props, "class", "variant", "size", "render");
	return createComponent(Button$1, merge$2({
		get "data-variant"() {
			return props.variant ?? "default";
		},
		get "data-size"() {
			return props.size ?? "default";
		}
	}, rest, {
		get "class"() {
			return cn(buttonVariants({
				variant: props.variant,
				size: props.size
			}), props.class);
		},
		render: (part, state) => {
			const slotted = merge$2(part, { get "data-slot"() {
				return props["data-slot"] ?? part["data-slot"];
			} });
			return props.render ? props.render(slotted, state) : (() => {
				var _el$ = getNextElement(_tmpl$$2);
				spread(_el$, slotted, false);
				runHydrationEvents();
				return _el$;
			})();
		}
	}));
};
// src/app/nav/place.ts
var HOME = {
	tab: null,
	term: null,
	view: "board",
	drawer: false,
	file: null,
	line: null,
	explorer: false,
	palette: null
};
var STEPS = [
	"tab",
	"term",
	"view",
	"drawer",
	"file",
	"explorer",
	"palette"
];
var KEYS = [
	"tab",
	"term",
	"view",
	"drawer",
	"file",
	"line",
	"explorer",
	"palette"
];
var MAX_FILE = 4096;
var MAX_VALUE = 128;
function fromQuery(q) {
	const out = {};
	const tab = q.get("tab");
	if (tab && tab.length <= MAX_VALUE) out.tab = tab;
	const term = q.get("term");
	if (term && term.length <= MAX_VALUE) out.term = term;
	const view = q.get("view");
	if (view === "terms" || view === "board") out.view = view;
	if (view === "board" && q.get("drawer") === "1") out.drawer = true;
	const file = q.get("file");
	if (file && file.length <= MAX_FILE) {
		out.file = file;
		const raw = q.get("line");
		if (raw && raw.length <= MAX_VALUE && /^\d+$/.test(raw) && Number(raw) > 0) out.line = Number(raw);
	}
	if (q.get("explorer") === "1") out.explorer = true;
	const palette = q.get("palette");
	if (palette && /^[A-Za-z]{1,64}$/.test(palette)) out.palette = palette;
	return out;
}
function toQuery(p, keep) {
	const q = new URLSearchParams(keep);
	for (const k of KEYS) q.delete(k);
	if (p.tab) q.set("tab", p.tab);
	if (p.term) q.set("term", p.term);
	if (p.view !== "board" || p.drawer) q.set("view", p.view);
	if (p.drawer) q.set("drawer", "1");
	if (p.file) {
		q.set("file", p.file);
		if (p.line) q.set("line", String(p.line));
	}
	if (p.explorer) q.set("explorer", "1");
	if (p.palette) q.set("palette", p.palette);
	const s = q.toString();
	return s ? `?${s}` : "";
}
function merge(from, patch, how) {
	const to = {
		...from,
		...patch
	};
	if (to.view !== "board") to.drawer = false;
	if (how === "push" && patch.palette === void 0) to.palette = null;
	if (patch.tab !== void 0 && patch.tab !== from.tab && patch.file === void 0) to.file = null;
	if (patch.tab !== void 0 && patch.tab !== from.tab && patch.term === void 0) to.term = null;
	if (patch.file !== void 0 && patch.line === void 0) to.line = null;
	if (!to.file) to.line = null;
	return to;
}
function changed(from, to) {
	const out = [];
	if (from.tab !== to.tab) out.push("tab");
	if (from.term !== to.term) out.push("term");
	if (from.view !== to.view) out.push("view");
	if (from.drawer !== to.drawer) out.push("drawer");
	if (from.file !== to.file || from.line !== to.line) out.push("file");
	if (from.explorer !== to.explorer) out.push("explorer");
	if (from.palette !== to.palette) out.push("palette");
	return out;
}
function fileAction(from, to) {
	if (!to.file) {
		if (from.tab !== to.tab) return "adopt";
		return from.file ? "close" : "keep";
	}
	if (from.tab === to.tab && from.file === to.file && from.line === to.line) return "keep";
	return "open";
}
// src/app/nav/router.ts
var current = HOME;
var applied = HOME;
var fileStale = false;
var steps = /* @__PURE__ */ new Map();
var guards = [];
var queue = [];
var started = false;
var paletteEntryKey = null;
var leaving = false;
var fixes = null;
var refusedKey = null;
function onPlace(step, apply) {
	steps.set(step, apply);
}
function onLeave(guard) {
	guards.push(guard);
}
function here() {
	return current;
}
function isPaletteEntry() {
	return paletteEntryKey !== null && navigation.currentEntry?.key === paletteEntryKey;
}
function quiet(r) {
	r.committed.catch(() => {});
	return r.finished.catch(() => {});
}
var urlFor = (p) => location.pathname + toQuery(p, new URLSearchParams(location.search)) + location.hash;
function go(patch, how = "push") {
	if (!started) {
		queue.push(patch);
		return;
	}
	const to = merge(current, patch, how);
	const history = how === "push" && current.palette && isPaletteEntry() ? "replace" : how;
	const url = urlFor(to);
	if (url === location.pathname + location.search + location.hash) return;
	quiet(navigation.navigate(url, {
		history,
		info: { to }
	}));
}
function back() {
	if (navigation.canGoBack) quiet(navigation.back());
}
function leavePalette(r) {
	leaving = true;
	r.committed.catch(() => {});
	r.finished.catch(() => {
		leaving = false;
		if (current.palette) go({ palette: null }, "replace");
	});
}
function backPastPalette() {
	const at = navigation.currentEntry?.index ?? -1;
	const before = at >= 2 && current.palette && isPaletteEntry() ? navigation.entries()[at - 2] : void 0;
	if (before) leavePalette(navigation.traverseTo(before.key));
	else if (navigation.canGoBack) leavePalette(navigation.back());
}
function isLeavingPalette() {
	return leaving;
}
function forward() {
	if (navigation.canGoForward) quiet(navigation.forward());
}
function placeOf(q) {
	return merge({
		...HOME,
		tab: current.tab
	}, fromQuery(q), "replace");
}
function withStep(p, to, step) {
	if (step === "file") return {
		...p,
		file: to.file,
		line: to.line
	};
	return {
		...p,
		[step]: to[step]
	};
}
function appliedFrom() {
	return fileStale ? {
		...applied,
		tab: null,
		file: null,
		line: null
	} : applied;
}
function onNavigate(e) {
	leaving = false;
	if (!e.canIntercept || e.hashChange || e.downloadRequest !== null || e.navigationType === "reload") return;
	const dest = new URL(e.destination.url);
	if (dest.origin !== location.origin || dest.pathname !== location.pathname) return;
	const info = e.info;
	const to = info?.to ?? placeOf(dest.searchParams);
	const initial = !!info?.initial;
	if (!initial && guards.some((guard) => !guard(to, appliedFrom()))) {
		if (e.cancelable) {
			e.preventDefault();
			return;
		}
		const key = navigation.currentEntry?.key ?? null;
		e.intercept({
			focusReset: "manual",
			handler: async () => {
				refusedKey = key;
			}
		});
		return;
	}
	e.intercept({
		focusReset: "manual",
		handler: async () => {
			const before = current;
			const from = appliedFrom();
			current = to;
			if (e.navigationType === "push" && !before.palette && to.palette) paletteEntryKey = navigation.currentEntry?.key ?? null;
			const due = changed(applied, to);
			const run = STEPS.filter((s) => due.includes(s) || s === "tab" && initial || s === "view" && initial || s === "file" && (fileStale || initial || due.includes("tab")));
			const patch = {};
			for (const step of run) {
				if (e.signal.aborted) break;
				const apply = steps.get(step);
				try {
					if (apply) Object.assign(patch, await apply(to, from, e.signal, initial) ?? {});
				} catch (err) {
					console.error(err);
				}
				flush();
				if (!e.signal.aborted) {
					applied = withStep(applied, to, step);
					if (step === "tab") fileStale = run.includes("file");
					if (step === "file") fileStale = false;
				}
			}
			if (!e.signal.aborted && Object.keys(patch).length) fixes = {
				patch,
				signal: e.signal
			};
		}
	});
}
function onSuccess() {
	if (refusedKey) {
		const key = refusedKey;
		refusedKey = null;
		quiet(navigation.traverseTo(key));
		return;
	}
	const f = fixes;
	fixes = null;
	if (f && !f.signal.aborted) go(f.patch, "replace");
}
async function startRouter(fallback) {
	let to = HOME;
	for (const patch of queue.splice(0)) to = merge(to, patch, "replace");
	to = merge(to, fallback, "replace");
	to = merge(to, fromQuery(new URLSearchParams(location.search)), "replace");
	started = true;
	navigation.addEventListener("navigate", onNavigate);
	navigation.addEventListener("navigatesuccess", onSuccess);
	await quiet(navigation.navigate(urlFor(to), {
		history: "replace",
		info: {
			to,
			initial: true
		}
	}));
}
// src/app/files/remember.ts
var FILES_KEY = "tabsh.files";
function rememberedFiles() {
	try {
		const v = JSON.parse(localStorage.getItem(FILES_KEY) ?? "{}");
		return v && typeof v === "object" ? v : {};
	} catch {
		return {};
	}
}
function rememberFile(sessionId, path) {
	const files = rememberedFiles();
	if (path === null) delete files[sessionId];
	else files[sessionId] = path;
	try {
		localStorage.setItem(FILES_KEY, JSON.stringify(files));
	} catch {}
}
// src/app/files/open.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<div class="pane-msg grid h-full place-content-center gap-3 p-4 text-center text-muted-foreground"><p>Couldn't load the editor</p><!$><!/>`);
var host;
var activeId = () => null;
var pane = null;
var paneLoad = null;
var loadFailed = false;
var clicked = null;
var never = new AbortController().signal;
var errorDispose;
var [paneShown, setPaneShown] = syncSignal(false);
function initFilePane(h, active) {
	host = h;
	activeId = active;
	onLeave((to, from) => {
		const action = fileAction(from, to);
		if (!pane || !to.tab || action !== "open" && action !== "close") return true;
		if (pane.fileOf(to.tab) === to.file) return true;
		if (action === "open") return pane.hasEdits(to.tab) ? pane.confirmDiscard(to.tab, "edits") : true;
		if (!pane.isDirty(to.tab)) return true;
		return pane.confirmDiscard(to.tab);
	});
	onPlace("file", applyFile);
	createRoot(() => {
		let shown = false;
		createEffect(paneShown, (v) => {
			if (v === shown) return;
			shown = v;
			untrack(() => host.layout());
		});
	});
}
async function applyFile(to, from, signal, initial) {
	const action = fileAction(from, to);
	if (action === "keep") return;
	const tab = activeId();
	if (action === "adopt" || !tab || tab !== to.tab) {
		const file = tab && pane?.fileOf(tab) || null;
		return file === to.file ? void 0 : {
			file,
			line: null
		};
	}
	if (action === "close") {
		pane?.showFile(tab, null, null, {
			focus: false,
			signal
		});
		if (!initial) host.focusTerminal();
		return;
	}
	const file = to.file;
	const clicked_ = !initial && clicked?.tab === tab && clicked.file === file;
	const dirTab = clicked_;
	clicked = null;
	let p;
	try {
		p = await filePane();
	} catch (err) {
		console.error(err);
		paneLoadFailed(() => go({
			tab,
			file,
			line: to.line
		}), loadFailed);
		loadFailed = true;
		return {
			file: null,
			line: null
		};
	}
	const quiet = initial || !clicked_;
	const abs = await p.showFile(tab, file, to.line, {
		focus: !initial,
		signal,
		dirTab,
		quiet
	});
	if (abs !== file) return {
		file: abs,
		line: abs ? to.line : null
	};
}
function loadedPane() {
	return pane;
}
function restoreFiles(sessionIds) {
	const saved = rememberedFiles();
	for (const id of Object.keys(saved)) if (!sessionIds.includes(id)) rememberFile(id, null);
	const { tab } = here();
	const ids = sessionIds.filter((id) => saved[id] && id !== tab);
	if (!ids.length) return;
	filePane().then((p) => {
		for (const id of ids) p.showFile(id, saved[id], null, {
			focus: false,
			signal: never
		});
	}, console.error);
}
function filePane() {
	paneLoad ??= __vitePreload(() => import("./pane.DIvIRIYG.js").then((m) => {
		errorDispose?.();
		errorDispose = void 0;
		m.init(host);
		pane = m;
		m.show(activeId());
		return m;
	}, (err) => {
		paneLoad = null;
		throw err;
	}), __vite__mapDeps([2,3,4,5,6,7,8,9]));
	return paneLoad;
}
function openInPane(s, f) {
	if (s.closed) return;
	clicked = {
		tab: s.id,
		file: f.text
	};
	go({
		tab: s.id,
		file: f.text,
		line: f.line ?? null
	});
}
function paneLoadFailed(retry, retried) {
	const box = document.getElementById("pane");
	errorDispose?.();
	errorDispose = render(() => (() => {
		var _el$ = getNextElement(_tmpl$$1);
		var _el$3 = _el$.firstChild.nextSibling;
		var [_el$4, _el$5] = getNextMarker(_el$3.nextSibling);
		insert(_el$, createComponent(Button, {
			onClick: () => {
				if (retried) return location.reload();
				pane = paneLoad = null;
				setPaneShown(false);
				errorDispose?.();
				errorDispose = void 0;
				box.replaceChildren();
				retry();
			},
			children: "Retry"
		}), _el$4, _el$5);
		return _el$;
	})(), box);
	setPaneShown(true);
}
// src/app/ui/icons.tsx
var _tmpl$ = /* @__PURE__ */ template(`<svg viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round>`);
var _tmpl$2 = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"><path>`);
var _tmpl$3 = /* @__PURE__ */ template(`<svg><rect width=18 height=18 x=3 y=3 rx=2></svg>`, 2);
var _tmpl$4 = /* @__PURE__ */ template(`<svg><path d="M9 3v12"></svg>`, 2);
var _tmpl$5 = /* @__PURE__ */ template(`<svg><path d="M15 3v7"></svg>`, 2);
var _tmpl$6 = /* @__PURE__ */ template(`<svg><path d="M21 9H3"></svg>`, 2);
var _tmpl$7 = /* @__PURE__ */ template(`<svg><path d="M21 15H3"></svg>`, 2);
var _tmpl$8 = /* @__PURE__ */ template(`<svg><path d="M9 3v18"></svg>`, 2);
var _tmpl$9 = /* @__PURE__ */ template(`<svg><path d="M17 12H3"></svg>`, 2);
var _tmpl$10 = /* @__PURE__ */ template(`<svg><path d="m11 18 6-6-6-6"></svg>`, 2);
var _tmpl$11 = /* @__PURE__ */ template(`<svg><path d="M21 5v14"></svg>`, 2);
var _tmpl$12 = /* @__PURE__ */ template(`<svg><path d="M5 12h14"></svg>`, 2);
var _tmpl$13 = /* @__PURE__ */ template(`<svg><path d="M12 5v14"></svg>`, 2);
var _tmpl$14 = /* @__PURE__ */ template(`<svg><path d="M3 7V5c0-1.1.9-2 2-2h2"></svg>`, 2);
var _tmpl$15 = /* @__PURE__ */ template(`<svg><path d="M17 3h2c1.1 0 2 .9 2 2v2"></svg>`, 2);
var _tmpl$16 = /* @__PURE__ */ template(`<svg><path d="M21 17v2c0 1.1-.9 2-2 2h-2"></svg>`, 2);
var _tmpl$17 = /* @__PURE__ */ template(`<svg><path d="M7 21H5c-1.1 0-2-.9-2-2v-2"></svg>`, 2);
var _tmpl$18 = /* @__PURE__ */ template(`<svg><rect width=7 height=5 x=7 y=7 rx=1></svg>`, 2);
var _tmpl$19 = /* @__PURE__ */ template(`<svg><rect width=7 height=5 x=10 y=12 rx=1></svg>`, 2);
var _tmpl$20 = /* @__PURE__ */ template(`<svg><path d="M2 5h20"></svg>`, 2);
var _tmpl$21 = /* @__PURE__ */ template(`<svg><path d="M6 12h12"></svg>`, 2);
var _tmpl$22 = /* @__PURE__ */ template(`<svg><path d="M9 19h6"></svg>`, 2);
var _tmpl$23 = /* @__PURE__ */ template(`<svg><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"></svg>`, 2);
var _tmpl$24 = /* @__PURE__ */ template(`<svg><circle cx=12 cy=12 r=3></svg>`, 2);
var _tmpl$25 = /* @__PURE__ */ template(`<svg><circle cx=11 cy=11 r=8></svg>`, 2);
var _tmpl$26 = /* @__PURE__ */ template(`<svg><path d="m21 21-4.3-4.3"></svg>`, 2);
var _tmpl$27 = /* @__PURE__ */ template(`<svg><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"></svg>`, 2);
var _tmpl$28 = /* @__PURE__ */ template(`<svg><circle cx=7.5 cy=7.5 r=.5 fill=currentColor></svg>`, 2);
var _tmpl$29 = /* @__PURE__ */ template(`<svg><path d="m9 18 6-6-6-6"></svg>`, 2);
var _tmpl$30 = /* @__PURE__ */ template(`<svg><circle cx=5 cy=12 r=1></svg>`, 2);
var _tmpl$31 = /* @__PURE__ */ template(`<svg><circle cx=12 cy=12 r=1></svg>`, 2);
var _tmpl$32 = /* @__PURE__ */ template(`<svg><circle cx=19 cy=12 r=1></svg>`, 2);
var _tmpl$33 = /* @__PURE__ */ template(`<svg><path d="M3 6h18"></svg>`, 2);
var _tmpl$34 = /* @__PURE__ */ template(`<svg><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></svg>`, 2);
var _tmpl$35 = /* @__PURE__ */ template(`<svg><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></svg>`, 2);
var _tmpl$36 = /* @__PURE__ */ template(`<svg><path d="m6 9 6 6 6-6"></svg>`, 2);
var _tmpl$37 = /* @__PURE__ */ template(`<svg><path d="M15 3h6v6"></svg>`, 2);
var _tmpl$38 = /* @__PURE__ */ template(`<svg><path d="M9 21H3v-6"></svg>`, 2);
var _tmpl$39 = /* @__PURE__ */ template(`<svg><path d="m21 3-7 7"></svg>`, 2);
var _tmpl$40 = /* @__PURE__ */ template(`<svg><path d="m3 21 7-7"></svg>`, 2);
var _tmpl$41 = /* @__PURE__ */ template(`<svg><path d="m14 10 7-7"></svg>`, 2);
var _tmpl$42 = /* @__PURE__ */ template(`<svg><path d="M20 10h-6V4"></svg>`, 2);
var _tmpl$43 = /* @__PURE__ */ template(`<svg><path d="M4 14h6v6"></svg>`, 2);
var _tmpl$44 = /* @__PURE__ */ template(`<svg><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"></svg>`, 2);
var _tmpl$45 = /* @__PURE__ */ template(`<svg><rect width=14 height=14 x=5 y=5 rx=2></svg>`, 2);
var _tmpl$46 = /* @__PURE__ */ template(`<svg><path d="M11 14h10"></svg>`, 2);
var _tmpl$47 = /* @__PURE__ */ template(`<svg><path d="M16 4h2a2 2 0 0 1 2 2v1.344"></svg>`, 2);
var _tmpl$48 = /* @__PURE__ */ template(`<svg><path d="m17 18 4-4-4-4"></svg>`, 2);
var _tmpl$49 = /* @__PURE__ */ template(`<svg><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 1.793-1.113"></svg>`, 2);
var _tmpl$50 = /* @__PURE__ */ template(`<svg><rect x=8 y=2 width=8 height=4 rx=1></svg>`, 2);
var _tmpl$51 = /* @__PURE__ */ template(`<svg><path d="M18 6 6 18"></svg>`, 2);
var _tmpl$52 = /* @__PURE__ */ template(`<svg><path d="m6 6 12 12"></svg>`, 2);
var _tmpl$53 = /* @__PURE__ */ template(`<svg><path d="M20 6 9 17l-5-5"></svg>`, 2);
var _tmpl$54 = /* @__PURE__ */ template(`<svg><circle cx=12 cy=12 r=10></svg>`, 2);
var _tmpl$55 = /* @__PURE__ */ template(`<svg><path d="m9 12 2 2 4-4"></svg>`, 2);
var _tmpl$56 = /* @__PURE__ */ template(`<svg><path d="m15 9-6 6"></svg>`, 2);
var _tmpl$57 = /* @__PURE__ */ template(`<svg><path d="m9 9 6 6"></svg>`, 2);
var _tmpl$58 = /* @__PURE__ */ template(`<svg><path d="M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z"></svg>`, 2);
var _tmpl$59 = /* @__PURE__ */ template(`<svg><circle cx=13.5 cy=6.5 r=.5 fill=currentColor></svg>`, 2);
var _tmpl$60 = /* @__PURE__ */ template(`<svg><circle cx=17.5 cy=10.5 r=.5 fill=currentColor></svg>`, 2);
var _tmpl$61 = /* @__PURE__ */ template(`<svg><circle cx=6.5 cy=12.5 r=.5 fill=currentColor></svg>`, 2);
var _tmpl$62 = /* @__PURE__ */ template(`<svg><circle cx=8.5 cy=7.5 r=.5 fill=currentColor></svg>`, 2);
var _tmpl$63 = /* @__PURE__ */ template(`<svg><path d="M12 4v16"></svg>`, 2);
var _tmpl$64 = /* @__PURE__ */ template(`<svg><path d="M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"></svg>`, 2);
var _tmpl$65 = /* @__PURE__ */ template(`<svg><path d="M9 20h6"></svg>`, 2);
var _tmpl$66 = /* @__PURE__ */ template(`<svg><path d="m15 16 2.536-7.328a1.02 1.02 1 0 1 1.928 0L22 16"></svg>`, 2);
var _tmpl$67 = /* @__PURE__ */ template(`<svg><path d="M15.697 14h5.606"></svg>`, 2);
var _tmpl$68 = /* @__PURE__ */ template(`<svg><path d="m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"></svg>`, 2);
var _tmpl$69 = /* @__PURE__ */ template(`<svg><path d="M3.304 13h6.392"></svg>`, 2);
var _tmpl$70 = /* @__PURE__ */ template(`<svg><path d="M10 8h.01"></svg>`, 2);
var _tmpl$71 = /* @__PURE__ */ template(`<svg><path d="M12 12h.01"></svg>`, 2);
var _tmpl$72 = /* @__PURE__ */ template(`<svg><path d="M14 8h.01"></svg>`, 2);
var _tmpl$73 = /* @__PURE__ */ template(`<svg><path d="M16 12h.01"></svg>`, 2);
var _tmpl$74 = /* @__PURE__ */ template(`<svg><path d="M18 8h.01"></svg>`, 2);
var _tmpl$75 = /* @__PURE__ */ template(`<svg><path d="M6 8h.01"></svg>`, 2);
var _tmpl$76 = /* @__PURE__ */ template(`<svg><path d="M7 16h10"></svg>`, 2);
var _tmpl$77 = /* @__PURE__ */ template(`<svg><path d="M8 12h.01"></svg>`, 2);
var _tmpl$78 = /* @__PURE__ */ template(`<svg><rect width=20 height=16 x=2 y=4 rx=2></svg>`, 2);
var _tmpl$79 = /* @__PURE__ */ template(`<svg><path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"></svg>`, 2);
var _tmpl$80 = /* @__PURE__ */ template(`<svg><path d="M8 7v7"></svg>`, 2);
var _tmpl$81 = /* @__PURE__ */ template(`<svg><path d="M12 7v4"></svg>`, 2);
var _tmpl$82 = /* @__PURE__ */ template(`<svg><path d="M16 7v9"></svg>`, 2);
var _tmpl$83 = /* @__PURE__ */ template(`<svg><path d="m12 19-7-7 7-7"></svg>`, 2);
var _tmpl$84 = /* @__PURE__ */ template(`<svg><path d="M19 12H5"></svg>`, 2);
var _tmpl$85 = /* @__PURE__ */ template(`<svg><path d="m12 5 7 7-7 7"></svg>`, 2);
var _tmpl$86 = /* @__PURE__ */ template(`<svg><path d="m4 17 6-6-6-6"></svg>`, 2);
var _tmpl$87 = /* @__PURE__ */ template(`<svg><path d="M12 19h8"></svg>`, 2);
var _tmpl$88 = /* @__PURE__ */ template(`<svg><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></svg>`, 2);
var _tmpl$89 = /* @__PURE__ */ template(`<svg><path d="m2 2 20 20"></svg>`, 2);
var _tmpl$90 = /* @__PURE__ */ template(`<svg><path d="M5 5v6c0 5 3.5 7.5 7.66 8.95a1 1 0 0 0 .67-.01c.98-.25 1.9-.62 2.73-1.1"></svg>`, 2);
var _tmpl$91 = /* @__PURE__ */ template(`<svg><path d="M9.24 2.72A1.17 1.17 0 0 1 10.76 2.72C12.49 4.19 15 5 19 5a1 1 0 0 1 1 1v5"></svg>`, 2);
var _tmpl$92 = /* @__PURE__ */ template(`<svg><path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"></svg>`, 2);
var _tmpl$93 = /* @__PURE__ */ template(`<svg><path d="M15 5.764v15"></svg>`, 2);
var _tmpl$94 = /* @__PURE__ */ template(`<svg><path d="M9 3.236v15"></svg>`, 2);
var _tmpl$95 = /* @__PURE__ */ template(`<svg><path d="M12 8V4H8"></svg>`, 2);
var _tmpl$96 = /* @__PURE__ */ template(`<svg><rect width=16 height=12 x=4 y=8 rx=2></svg>`, 2);
var _tmpl$97 = /* @__PURE__ */ template(`<svg><path d="M2 14h2"></svg>`, 2);
var _tmpl$98 = /* @__PURE__ */ template(`<svg><path d="M20 14h2"></svg>`, 2);
var _tmpl$99 = /* @__PURE__ */ template(`<svg><path d="M15 13v2"></svg>`, 2);
var _tmpl$100 = /* @__PURE__ */ template(`<svg><path d="M9 13v2"></svg>`, 2);
var _tmpl$101 = /* @__PURE__ */ template(`<svg><path d="M12 16v-4"></svg>`, 2);
var _tmpl$102 = /* @__PURE__ */ template(`<svg><path d="M12 8h.01"></svg>`, 2);
var _tmpl$103 = /* @__PURE__ */ template(`<svg><path d="M22 12h-4l-3 9L9 3l-3 9H2"></svg>`, 2);
var _tmpl$104 = /* @__PURE__ */ template(`<svg><path d="m22 2-7 20-4-9-9-4Z"></svg>`, 2);
var _tmpl$105 = /* @__PURE__ */ template(`<svg><path d="M22 2 11 13"></svg>`, 2);
var _tmpl$106 = /* @__PURE__ */ template(`<svg><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></svg>`, 2);
var _tmpl$107 = /* @__PURE__ */ template(`<svg><path d="M12 7v6"></svg>`, 2);
var _tmpl$108 = /* @__PURE__ */ template(`<svg><path d="M9 10h6"></svg>`, 2);
var _tmpl$109 = /* @__PURE__ */ template(`<svg><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"></svg>`, 2);
var _tmpl$110 = /* @__PURE__ */ template(`<svg><path d="m15 5 4 4"></svg>`, 2);
var _tmpl$111 = /* @__PURE__ */ template(`<svg><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"></svg>`, 2);
var _tmpl$112 = /* @__PURE__ */ template(`<svg><path d="M15 3v18"></svg>`, 2);
var _tmpl$113 = /* @__PURE__ */ template(`<svg><path d="m8 9 3 3-3 3"></svg>`, 2);
var _tmpl$114 = /* @__PURE__ */ template(`<svg><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></svg>`, 2);
var _tmpl$115 = /* @__PURE__ */ template(`<svg><path d="M7 7h10v10"></svg>`, 2);
var _tmpl$116 = /* @__PURE__ */ template(`<svg><path d="M7 17 17 7"></svg>`, 2);
var _tmpl$117 = /* @__PURE__ */ template(`<svg><circle cx=7 cy=7 r=5.5 fill=none stroke=currentColor stroke-width=1.5></svg>`, 2);
var _tmpl$118 = /* @__PURE__ */ template(`<svg viewBox="0 0 14 14"width=14 height=14 aria-hidden=true>`);
var _tmpl$119 = /* @__PURE__ */ template(`<svg viewBox="0 0 14 14"width=14 height=14 aria-hidden=true><!$><!/><path d="M7 3.5a3.5 3.5 0 0 1 0 7z"fill=currentColor>`);
var _tmpl$120 = /* @__PURE__ */ template(`<svg viewBox="0 0 24 24"width=14 height=14 aria-hidden=true fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round><circle cx=12 cy=12 r=10></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><path d="M12 17h.01">`);
var _tmpl$121 = /* @__PURE__ */ template(`<svg viewBox="0 0 14 14"width=14 height=14 aria-hidden=true><circle cx=7 cy=7 r=6 fill=currentColor></circle><path d="M4.4 7.2l1.8 1.8 3.4-3.7"fill=none stroke=var(--background) stroke-width=1.5 stroke-linecap=round stroke-linejoin=round>`);
var _tmpl$122 = /* @__PURE__ */ template(`<svg viewBox="0 0 14 14"width=14 height=14 aria-hidden=true><!$><!/><path d="M4.5 7h5"stroke=currentColor stroke-width=1.5 stroke-linecap=round>`);
var lucide = (draw, { size = "24", hidden = false } = {}) => () => {
	const parts = draw();
	var _el$ = getNextElement(_tmpl$);
	setAttribute(_el$, "width", size);
	setAttribute(_el$, "height", size);
	setAttribute(_el$, "aria-hidden", hidden ? "true" : void 0);
	insert(_el$, parts);
	return _el$;
};
var brand = (d, fill = "currentColor") => () => {
	var _el$2 = getNextElement(_tmpl$2);
	var _el$3 = _el$2.firstChild;
	setAttribute(_el$2, "fill", fill);
	setAttribute(_el$3, "d", d);
	return _el$2;
};
var icons = {
	board: lucide(() => [
		getNextElement(_tmpl$3),
		getNextElement(_tmpl$4),
		getNextElement(_tmpl$5)
	]),
	rows: lucide(() => [
		getNextElement(_tmpl$3),
		getNextElement(_tmpl$6),
		getNextElement(_tmpl$7)
	]),
	explorer: lucide(() => [getNextElement(_tmpl$3), getNextElement(_tmpl$8)]),
	arrowRightToLine: lucide(() => [
		getNextElement(_tmpl$9),
		getNextElement(_tmpl$10),
		getNextElement(_tmpl$11)
	]),
	plus: lucide(() => [getNextElement(_tmpl$12), getNextElement(_tmpl$13)]),
	group: lucide(() => [
		getNextElement(_tmpl$14),
		getNextElement(_tmpl$15),
		getNextElement(_tmpl$16),
		getNextElement(_tmpl$17),
		getNextElement(_tmpl$18),
		getNextElement(_tmpl$19)
	]),
	listFilter: lucide(() => [
		getNextElement(_tmpl$20),
		getNextElement(_tmpl$21),
		getNextElement(_tmpl$22)
	]),
	settings: lucide(() => [getNextElement(_tmpl$23), getNextElement(_tmpl$24)]),
	search: lucide(() => [getNextElement(_tmpl$25), getNextElement(_tmpl$26)]),
	tag: lucide(() => [getNextElement(_tmpl$27), getNextElement(_tmpl$28)]),
	chevronRight: lucide(() => getNextElement(_tmpl$29)),
	more: lucide(() => [
		getNextElement(_tmpl$30),
		getNextElement(_tmpl$31),
		getNextElement(_tmpl$32)
	]),
	trash: lucide(() => [
		getNextElement(_tmpl$33),
		getNextElement(_tmpl$34),
		getNextElement(_tmpl$35)
	]),
	chevronDown: lucide(() => getNextElement(_tmpl$36)),
	expand: lucide(() => [
		getNextElement(_tmpl$37),
		getNextElement(_tmpl$38),
		getNextElement(_tmpl$39),
		getNextElement(_tmpl$40)
	]),
	shrink: lucide(() => [
		getNextElement(_tmpl$41),
		getNextElement(_tmpl$42),
		getNextElement(_tmpl$40),
		getNextElement(_tmpl$43)
	]),
	paperclip: lucide(() => getNextElement(_tmpl$44)),
	stop: lucide(() => getNextElement(_tmpl$45)),
	clipboardPaste: lucide(() => [
		getNextElement(_tmpl$46),
		getNextElement(_tmpl$47),
		getNextElement(_tmpl$48),
		getNextElement(_tmpl$49),
		getNextElement(_tmpl$50)
	]),
	close: lucide(() => [getNextElement(_tmpl$51), getNextElement(_tmpl$52)]),
	check: lucide(() => getNextElement(_tmpl$53)),
	circleCheck: lucide(() => [getNextElement(_tmpl$54), getNextElement(_tmpl$55)]),
	circleX: lucide(() => [
		getNextElement(_tmpl$54),
		getNextElement(_tmpl$56),
		getNextElement(_tmpl$57)
	]),
	theme: lucide(() => [
		getNextElement(_tmpl$58),
		getNextElement(_tmpl$59),
		getNextElement(_tmpl$60),
		getNextElement(_tmpl$61),
		getNextElement(_tmpl$62)
	]),
	font: lucide(() => [
		getNextElement(_tmpl$63),
		getNextElement(_tmpl$64),
		getNextElement(_tmpl$65)
	]),
	size: lucide(() => [
		getNextElement(_tmpl$66),
		getNextElement(_tmpl$67),
		getNextElement(_tmpl$68),
		getNextElement(_tmpl$69)
	]),
	sound: lucide(() => [
		getNextElement(_tmpl$70),
		getNextElement(_tmpl$71),
		getNextElement(_tmpl$72),
		getNextElement(_tmpl$73),
		getNextElement(_tmpl$74),
		getNextElement(_tmpl$75),
		getNextElement(_tmpl$76),
		getNextElement(_tmpl$77),
		getNextElement(_tmpl$78)
	]),
	keybinding: lucide(() => getNextElement(_tmpl$79)),
	boardPage: lucide(() => [
		getNextElement(_tmpl$3),
		getNextElement(_tmpl$80),
		getNextElement(_tmpl$81),
		getNextElement(_tmpl$82)
	]),
	back: lucide(() => [getNextElement(_tmpl$83), getNextElement(_tmpl$84)]),
	forward: lucide(() => [getNextElement(_tmpl$12), getNextElement(_tmpl$85)]),
	claude: brand("m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z", "#D97757"),
	openai: brand("M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"),
	gemini: brand("M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81", "#4796E3"),
	cursor: brand("M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23"),
	agent: lucide(() => [getNextElement(_tmpl$86), getNextElement(_tmpl$87)]),
	shield: lucide(() => getNextElement(_tmpl$88)),
	shieldOff: lucide(() => [
		getNextElement(_tmpl$89),
		getNextElement(_tmpl$90),
		getNextElement(_tmpl$91)
	]),
	map: lucide(() => [
		getNextElement(_tmpl$92),
		getNextElement(_tmpl$93),
		getNextElement(_tmpl$94)
	]),
	bot: lucide(() => [
		getNextElement(_tmpl$95),
		getNextElement(_tmpl$96),
		getNextElement(_tmpl$97),
		getNextElement(_tmpl$98),
		getNextElement(_tmpl$99),
		getNextElement(_tmpl$100)
	]),
	info: lucide(() => [
		getNextElement(_tmpl$54),
		getNextElement(_tmpl$101),
		getNextElement(_tmpl$102)
	]),
	activity: lucide(() => getNextElement(_tmpl$103)),
	send: lucide(() => [getNextElement(_tmpl$104), getNextElement(_tmpl$105)], { hidden: true }),
	messageSquarePlus: lucide(() => [
		getNextElement(_tmpl$106),
		getNextElement(_tmpl$107),
		getNextElement(_tmpl$108)
	], { hidden: true }),
	edit: lucide(() => [getNextElement(_tmpl$109), getNextElement(_tmpl$110)], { hidden: true }),
	preview: lucide(() => [getNextElement(_tmpl$111), getNextElement(_tmpl$24)], { hidden: true }),
	collapse: lucide(() => [
		getNextElement(_tmpl$3),
		getNextElement(_tmpl$112),
		getNextElement(_tmpl$113)
	], { hidden: true }),
	folder: lucide(() => getNextElement(_tmpl$114), {
		size: "12",
		hidden: true
	}),
	boardOnboarding: lucide(() => [
		getNextElement(_tmpl$3),
		getNextElement(_tmpl$4),
		getNextElement(_tmpl$5)
	], {
		size: "16",
		hidden: true
	}),
	arrowUpRight: lucide(() => [getNextElement(_tmpl$115), getNextElement(_tmpl$116)], {
		size: "14",
		hidden: true
	})
};
var ring = (dash) => (() => {
	var _el$130 = getNextElement(_tmpl$117);
	setAttribute(_el$130, "stroke-dasharray", dash);
	return _el$130;
})();
var glyph = (status) => drawGlyph(status);
function drawGlyph(status) {
	switch (status) {
		case "backlog": {
			const dashed = ring("2.2 2");
			var _el$131 = getNextElement(_tmpl$118);
			insert(_el$131, dashed);
			return _el$131;
		}
		case "in_progress": {
			const solid = ring();
			var _el$132 = getNextElement(_tmpl$119);
			var _el$133 = _el$132.firstChild;
			var [_el$134, _el$135] = getNextMarker(_el$133.nextSibling);
			insert(_el$132, solid, _el$134, _el$135);
			return _el$132;
		}
		case "needs_input": return getNextElement(_tmpl$120);
		case "completed": return getNextElement(_tmpl$121);
		case "archived": {
			const solid = ring();
			var _el$139 = getNextElement(_tmpl$122);
			var _el$140 = _el$139.firstChild;
			var [_el$141, _el$142] = getNextMarker(_el$140.nextSibling);
			insert(_el$139, solid, _el$141, _el$142);
			return _el$139;
		}
	}
}
function providerIcon(command) {
	const program = command.trim().split(/\s+/)[0]?.split("/").pop() ?? "";
	return {
		claude: icons.claude,
		codex: icons.openai,
		gemini: icons.gemini,
		agent: icons.cursor,
		cursor: icons.cursor
	}[program] ?? icons.agent;
}
// src/app/files/api.ts
var FileError = class extends Error {
	status;
	constructor(status, message) {
		super(message);
		this.status = status;
	}
};
function fail(res) {
	const msg = res.status === 404 ? "Not found" : res.status === 403 ? "Permission denied" : res.status === 413 ? "Too large to open here" : `Request failed (${res.status})`;
	return new FileError(res.status, msg);
}
function filesUrl(session, path) {
	return `/api/files?session=${encodeURIComponent(session)}&path=${encodeURIComponent(path)}`;
}
async function exists(f, session, path) {
	return (await f(filesUrl(session, path), { method: "HEAD" })).status === 200;
}
async function fileVersion(f, session, path) {
	const res = await f(filesUrl(session, path), { method: "HEAD" });
	if (res.status === 404) return null;
	if (!res.ok) throw fail(res);
	return res.headers.get("x-tabsh-version");
}
async function readFile(f, session, path) {
	const res = await f(filesUrl(session, path));
	if (!res.ok) throw fail(res);
	return res.json();
}
async function rawBlobUrl(f, absPath) {
	const res = await f(`/api/files/raw?path=${encodeURIComponent(absPath)}`);
	if (!res.ok) throw fail(res);
	return URL.createObjectURL(await res.blob());
}
async function saveFile(f, path, content, version) {
	const res = await f("/api/files", {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			path,
			content,
			version
		})
	});
	if (res.status === 409) return { conflict: (await res.json()).version };
	if (!res.ok) throw fail(res);
	return { version: res.headers.get("x-tabsh-version") ?? "" };
}
function fromDisk(text) {
	return text.replace(/\r\n/g, "\n");
}
function toDisk(text, eol) {
	return eol === "crlf" ? text.replace(/\n/g, "\r\n") : text;
}
function displayPath(absPath, base) {
	if (!base) return absPath;
	const b = base.endsWith("/") ? base : base + "/";
	return absPath.startsWith(b) ? absPath.slice(b.length) : absPath;
}
function formatSize(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	let v = bytes / 1024;
	for (const u of [
		"KB",
		"MB",
		"GB"
	]) {
		if (v < 1024 || u === "GB") return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${u}`;
		v /= 1024;
	}
	return "";
}
export { trackInput as $, watchFormDisabled as $t, startRouter as A, popupResult as At, renderStatic as B, bindHiddenInput as Bt, backPastPalette as C, whenKept as Ct, isLeavingPalette as D, opensElsewhere as Dt, here as E, buttonElementAttrs as Et, createChildFlag as F, emit as Ft, usePrimitive as G, hiddenInputStyle as Gt, useAround as H, bindValueInput as Ht, createParts as I, exposeShortcuts as It, inputSource as J, nameFromLabels as Jt, changeSource as K, isDisabled as Kt, mayHaveProp as L, measured as Lt, buttonVariants as M, createDetails as Mt, cn as N, isDismissal as Nt, isPaletteEntry as O, announcePending as Ot, cva as P, withSource as Pt, sourceOf as Q, watchFieldsets as Qt, ownChildren as R, warn as Rt, back as S, createController as St, go as T, buttonElement as Tt, useNearest as U, dispatchChange as Ut, rootScope as V, bindInternals as Vt, usePart as W, formInternals as Wt, moveFocus as X, takeTypedText as Xt, modalityOf as Y, submitImplicitly as Yt, restoreFocus as Z, valueMissingMessage as Zt, paneShown as _, selects as _t, formatSize as a, trusted as an, authorOwned as at, rememberFile as b, deriveFromOptions as bt, readFile as c, isAfter as cn, isAsleep as ct, glyph as d, nextAsleep as dt, afterReset as en, trackModality as et, icons as f, onProps as ft, openInPane as g, subscribe as gt, loadedPane as h, references as ht, fileVersion as i, writeValue as in, attrs as it, Button as j, runAction as jt, onPlace as k, isPromise as kt, saveFile as l, liveAttrs as lt, initFilePane as m, propsAsleep as mt, displayPath as n, pageDocument as nn, definePrimitive as nt, fromDisk as o, createOrder as on, awake as ot, providerIcon as p, partsOf as pt, createChange as q, labelsOf as qt, exists as r, watchValue as rn, watchers as rt, rawBlobUrl as s, inDocumentOrder as sn, firstAsleep as st, FileError as t, keepsValueOnReset as tn, log as tt, toDisk as u, madeLabel as ut, restoreFiles as v, sameValue as vt, forward as w, itemKey as wt, rememberedFiles as x, deriveState as xt, setPaneShown as y, afterBind as yt, providePrimitive as z, callbackName as zt };
