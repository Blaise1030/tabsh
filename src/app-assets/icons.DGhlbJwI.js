const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/announce.CkF3AYww.js","_astro/announce.B_Sop5rY.js","_astro/pane.Umm-eDvn.js","_astro/web.dev.Cycj7s1z.js","_astro/solid.dev.0vK90Kku.js","_astro/sync-signal.D-_mCEbV.js","_astro/api.BppvIBa4.js","_astro/dist.CiO0AQI-.js","_astro/dist.2opGZ206.js","_astro/preload-helper.ClfaHOv8.js","_astro/kbd.BcJhTCHq.js"])))=>i.map(i=>d[i]);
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
var setSelector = "fieldset, [data-slot=\"field-set\"]";
function nameFromLegend(el) {
	return labelledBy(el, () => {
		const labels = formInternals(el) ? labelsOf(el) : [];
		const set = el.parentElement?.closest(setSelector);
		if (labels.length || !set || el instanceof HTMLFieldSetElement) return labels;
		return [...set.querySelectorAll(":scope > legend, [data-slot=\"field-legend\"]")].filter((legend) => legend.closest(setSelector) === set && !legend.contains(el));
	});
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
var restoring = false;
var moving = false;
var windowLeft = false;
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
	windowLeft = false;
	const modifierOnly = event.metaKey || event.ctrlKey || event.altKey || /^(Meta|Control|Alt|Shift)$/.test(event.key);
	if (event.key === "Tab" || !modifierOnly) modality = "keyboard";
}
function notePress(event) {
	modality = "pointer";
	windowLeft = false;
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
		if (event.target === window) windowLeft = true;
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
function isFocusFromKeyboard() {
	install();
	return modality === "keyboard" && !restoring && !moving && !windowLeft;
}
function restoreFocus(el) {
	install();
	restoring = true;
	try {
		el.focus({ preventScroll: true });
	} finally {
		restoring = false;
	}
}
function moveFocus(el) {
	install();
	moving = true;
	try {
		el.focus({ preventScroll: true });
	} finally {
		moving = false;
	}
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
	panel: null,
	term: null,
	view: "board",
	drawer: false,
	file: null,
	line: null,
	palette: null
};
var STEPS = [
	"tab",
	"view",
	"drawer",
	"panel",
	"file",
	"palette"
];
var KEYS = [
	"tab",
	"panel",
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
	if (term && term.length <= MAX_VALUE) {
		out.term = term;
		out.panel = "term";
	}
	const panel = q.get("panel");
	if (panel === "term" || panel === "file" || panel === "explorer" || panel === "pr") out.panel = panel;
	const view = q.get("view");
	if (view === "terms" || view === "board") out.view = view;
	if (view === "board" && q.get("drawer") === "1") out.drawer = true;
	const file = q.get("file");
	if (file && file.length <= MAX_FILE) {
		out.file = file;
		if (panel !== "term") out.panel = "file";
		const raw = q.get("line");
		if (raw && raw.length <= MAX_VALUE && /^\d+$/.test(raw) && Number(raw) > 0) out.line = Number(raw);
	}
	if (q.get("explorer") === "1" && out.panel === void 0) out.panel = "explorer";
	const palette = q.get("palette");
	if (palette && /^[A-Za-z]{1,64}$/.test(palette)) out.palette = palette;
	return out;
}
function toQuery(p, keep) {
	const q = new URLSearchParams(keep);
	for (const k of KEYS) q.delete(k);
	if (p.tab) q.set("tab", p.tab);
	if (p.panel) q.set("panel", p.panel);
	if (p.term) q.set("term", p.term);
	if (p.view !== "board" || p.drawer) q.set("view", p.view);
	if (p.drawer) q.set("drawer", "1");
	if (p.file) {
		q.set("file", p.file);
		if (p.line) q.set("line", String(p.line));
	}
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
	if (patch.tab !== void 0 && patch.tab !== from.tab && patch.panel === void 0) to.panel = null;
	if (patch.term && patch.panel === void 0) to.panel = "term";
	if (patch.file && patch.panel === void 0) to.panel = "file";
	if (to.panel !== "term") to.term = null;
	if (to.panel !== "file") to.file = null;
	if (patch.file !== void 0 && patch.line === void 0) to.line = null;
	if (!to.file) to.line = null;
	return to;
}
function changed(from, to) {
	const out = [];
	if (from.tab !== to.tab) out.push("tab");
	if (from.view !== to.view) out.push("view");
	if (from.drawer !== to.drawer) out.push("drawer");
	if (from.panel !== to.panel || from.term !== to.term || from.file !== to.file) out.push("panel");
	if (from.file !== to.file || from.line !== to.line) out.push("file");
	if (from.palette !== to.palette) out.push("palette");
	return out;
}
// src/app/nav/router.ts
var current = HOME;
var applied = HOME;
var fileStale = false;
var navType = "push";
var navigationType = () => navType;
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
	if (step === "panel") return {
		...p,
		panel: to.panel,
		term: to.term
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
			navType = e.navigationType;
			if (e.navigationType === "push" && !before.palette && to.palette) paletteEntryKey = navigation.currentEntry?.key ?? null;
			const due = changed(applied, to);
			const run = STEPS.filter((s) => due.includes(s) || s === "tab" && initial || s === "view" && initial || s === "file" && (fileStale || initial || due.includes("tab")) || s === "panel" && (initial || due.includes("tab")));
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
// src/app/files/open.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<div class="pane-msg grid h-full place-content-center gap-3 p-4 text-center text-muted-foreground"><p>Couldn't load the editor</p><!$><!/>`);
var host;
var activeId = () => null;
var pane = null;
var paneLoad = null;
var loadFailed = false;
var clicked = null;
var errorDispose;
var events = {
	resolved() {},
	dropped() {}
};
function onFileEvents(e) {
	events = e;
}
var [dirtyFiles, setDirtyFiles] = syncSignal(/* @__PURE__ */ new Set());
function initFilePane(h, active) {
	host = h;
	activeId = active;
	onPlace("file", applyFile);
}
async function applyFile(to, _from, signal, initial) {
	const tab = activeId();
	const file = to.panel === "file" ? to.file : null;
	if (!file || !tab || tab !== to.tab) {
		pane?.select(null);
		return;
	}
	const clicked_ = !initial && clicked?.tab === tab && clicked.file === file;
	clicked = null;
	let p;
	try {
		p = await filePane();
	} catch (err) {
		console.error(err);
		paneLoadFailed(() => void reopen(tab, file, to.line), loadFailed);
		loadFailed = true;
		return;
	}
	const abs = await p.showFile(tab, file, to.line, {
		focus: !initial,
		signal,
		dirTab: clicked_
	});
	if (signal.aborted) return;
	if (abs === null) {
		events.dropped(tab, file);
		return {
			file: null,
			line: null
		};
	}
	if (abs !== file) {
		events.resolved(tab, file, abs);
		return {
			file: abs,
			line: to.line
		};
	}
}
function loadedPane() {
	return pane;
}
function filePane() {
	paneLoad ??= __vitePreload(() => import("./pane.Umm-eDvn.js").then((m) => {
		errorDispose?.();
		errorDispose = void 0;
		m.init(host);
		pane = m;
		return m;
	}, (err) => {
		paneLoad = null;
		throw err;
	}), __vite__mapDeps([2,3,4,5,6,7,8,9,10]));
	return paneLoad;
}
async function reopen(tab, file, line) {
	try {
		await (await filePane()).showFile(tab, file, line, {
			focus: true,
			signal: new AbortController().signal
		});
	} catch (err) {
		console.error(err);
	}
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
	const box = document.getElementById("files");
	errorDispose?.();
	errorDispose = render(() => (() => {
		var _el$ = getNextElement(_tmpl$$1);
		var _el$3 = _el$.firstChild.nextSibling;
		var [_el$4, _el$5] = getNextMarker(_el$3.nextSibling);
		insert(_el$, createComponent(Button, {
			onClick: () => {
				if (retried) return location.reload();
				pane = paneLoad = null;
				errorDispose?.();
				errorDispose = void 0;
				box.replaceChildren();
				retry();
			},
			children: "Retry"
		}), _el$4, _el$5);
		return _el$;
	})(), box);
}
function confirmClose(card, path) {
	return pane?.confirmDiscard(card, path) ?? true;
}
function forgetFile(card, path) {
	pane?.forgetFile(card, path);
}
// src/app/kit/hugeicons.ts
var hugeicons = {
	board: [["path", {
		d: "M11.9922 21C15.7419 21 17.6168 21 18.9311 20.0451C19.3556 19.7367 19.7289 19.3634 20.0373 18.9389C20.9922 17.6246 20.9922 15.7497 20.9922 12C20.9922 8.25027 20.9922 6.3754 20.0373 5.06107C19.7289 4.6366 19.3556 4.26331 18.9311 3.95491C17.6168 3 15.7419 3 11.9922 3C8.24246 3 6.36759 3 5.05326 3.95491C4.62879 4.26331 4.2555 4.6366 3.9471 5.06107C2.99219 6.3754 2.99219 8.25027 2.99219 12C2.99219 15.7497 2.99219 17.6246 3.9471 18.9389C4.2555 19.3634 4.62879 19.7367 5.05326 20.0451C6.36759 21 8.24246 21 11.9922 21Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M11.9922 7V11M16.9922 7V17M6.99219 7V14",
		stroke: "currentColor"
	}]],
	rows: [
		["path", {
			d: "M2.49219 15.5H21.4922",
			stroke: "currentColor"
		}],
		["path", {
			d: "M2.49219 8.5H21.4922",
			stroke: "currentColor"
		}],
		["path", {
			d: "M2.49219 12C2.49219 7.52166 2.49219 5.28249 3.88343 3.89124C5.27467 2.5 7.51384 2.5 11.9922 2.5C16.4705 2.5 18.7097 2.5 20.1009 3.89124C21.4922 5.28249 21.4922 7.52166 21.4922 12C21.4922 16.4783 21.4922 18.7175 20.1009 20.1088C18.7097 21.5 16.4705 21.5 11.9922 21.5C7.51384 21.5 5.27467 21.5 3.88343 20.1088C2.49219 18.7175 2.49219 16.4783 2.49219 12Z",
			stroke: "currentColor"
		}]
	],
	splitView: [["path", {
		d: "M11.9922 2.5V21.5",
		stroke: "currentColor"
	}], ["path", {
		d: "M2.49219 12C2.49219 7.52166 2.49219 5.28249 3.88343 3.89124C5.27467 2.5 7.51384 2.5 11.9922 2.5C16.4705 2.5 18.7097 2.5 20.1009 3.89124C21.4922 5.28249 21.4922 7.52166 21.4922 12C21.4922 16.4783 21.4922 18.7175 20.1009 20.1088C18.7097 21.5 16.4705 21.5 11.9922 21.5C7.51384 21.5 5.27467 21.5 3.88343 20.1088C2.49219 18.7175 2.49219 16.4783 2.49219 12Z",
		stroke: "currentColor"
	}]],
	stackedView: [["path", {
		d: "M2.49219 12H21.4922",
		stroke: "currentColor"
	}], ["path", {
		d: "M2.49219 12C2.49219 7.52166 2.49219 5.28249 3.88343 3.89124C5.27467 2.5 7.51384 2.5 11.9922 2.5C16.4705 2.5 18.7097 2.5 20.1009 3.89124C21.4922 5.28249 21.4922 7.52166 21.4922 12C21.4922 16.4783 21.4922 18.7175 20.1009 20.1088C18.7097 21.5 16.4705 21.5 11.9922 21.5C7.51384 21.5 5.27467 21.5 3.88343 20.1088C2.49219 18.7175 2.49219 16.4783 2.49219 12Z",
		stroke: "currentColor"
	}]],
	explorer: [
		["path", {
			d: "M2 12C2 8.31087 2 6.4663 2.81382 5.15877C3.1149 4.67502 3.48891 4.25427 3.91891 3.91554C5.08116 3 6.72077 3 10 3H14C17.2792 3 18.9188 3 20.0811 3.91554C20.5111 4.25427 20.8851 4.67502 21.1862 5.15877C22 6.4663 22 8.31087 22 12C22 15.6891 22 17.5337 21.1862 18.8412C20.8851 19.325 20.5111 19.7457 20.0811 20.0845C18.9188 21 17.2792 21 14 21H10C6.72077 21 5.08116 21 3.91891 20.0845C3.48891 19.7457 3.1149 19.325 2.81382 18.8412C2 17.5337 2 15.6891 2 12Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M9.5 3L9.5 21",
			stroke: "currentColor"
		}],
		["path", {
			d: "M5 7H6M5 10H6",
			stroke: "currentColor"
		}]
	],
	gitPullRequest: [
		["path", {
			d: "M6 8L6 16",
			stroke: "currentColor"
		}],
		["path", {
			d: "M18 16V12C18 9.17156 18 7.75735 17.1213 6.87867C16.2426 5.99999 14.8284 5.99999 12 5.99999L11 5.99999M11 5.99999C11 5.29976 12.9943 3.99152 13.5 3.49999M11 5.99999C11 6.70022 12.9943 8.00846 13.5 8.49999",
			stroke: "currentColor"
		}],
		["circle", {
			cx: "6",
			cy: "18",
			r: "2",
			stroke: "currentColor"
		}],
		["circle", {
			cx: "6",
			cy: "6",
			r: "2",
			stroke: "currentColor"
		}],
		["circle", {
			cx: "18",
			cy: "18",
			r: "2",
			stroke: "currentColor"
		}]
	],
	gitMerge: [
		["circle", {
			cx: "18",
			cy: "18",
			r: "2",
			stroke: "currentColor"
		}],
		["circle", {
			cx: "6",
			cy: "6",
			r: "2",
			stroke: "currentColor"
		}],
		["path", {
			d: "M6 8V21M6 8C6 14 10 18 16 18",
			stroke: "currentColor"
		}]
	],
	panel: [
		["path", {
			d: "M2 12C2 8.3109 2 6.46633 2.81382 5.1588C3.1149 4.67505 3.48891 4.2543 3.91891 3.91557C5.08116 3.00003 6.72077 3.00003 10 3.00003H14C17.2792 3.00003 18.9188 3.00003 20.0811 3.91557C20.5111 4.2543 20.8851 4.67505 21.1862 5.1588C22 6.46633 22 8.3109 22 12C22 15.6892 22 17.5337 21.1862 18.8413C20.8851 19.325 20.5111 19.7458 20.0811 20.0845C18.9188 21 17.2792 21 14 21H10C6.72077 21 5.08116 21 3.91891 20.0845C3.48891 19.7458 3.1149 19.325 2.81382 18.8413C2 17.5337 2 15.6892 2 12Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M14.5 3.00003L14.5 21",
			stroke: "currentColor"
		}],
		["path", {
			d: "M18 7.00006H19M18 10.0001H19",
			stroke: "currentColor"
		}]
	],
	terminal: [["path", {
		d: "M4.00004 17C4.00004 17 9.99999 12.5811 10 11C10 9.41884 4 5 4 5",
		stroke: "currentColor"
	}], ["path", {
		d: "M12 19H20",
		stroke: "currentColor"
	}]],
	arrowRightToLine: [["path", {
		d: "M21 6V18",
		stroke: "currentColor"
	}], ["path", {
		d: "M16 12.75C16.4142 12.75 16.75 12.4142 16.75 12C16.75 11.5858 16.4142 11.25 16 11.25V12V12.75ZM3 11.25C2.58579 11.25 2.25 11.5858 2.25 12C2.25 12.4142 2.58579 12.75 3 12.75V12V11.25ZM17 12L16.25 12V12L17 12ZM12.4448 6.39611C12.1113 6.15047 11.6418 6.22172 11.3961 6.55524C11.1505 6.88876 11.2218 7.35826 11.5553 7.60389L12 7L12.4448 6.39611ZM11.5552 16.3961C11.2217 16.6417 11.1505 17.1112 11.3961 17.4448C11.6417 17.7783 12.1112 17.8495 12.4448 17.6039L12 17L11.5552 16.3961ZM16 12V11.25H3V12V12.75H16V12ZM17 12L17.75 12C17.75 11.6265 17.5843 11.2799 17.4275 11.0197C17.2582 10.7389 17.0305 10.449 16.7808 10.1663C16.2798 9.5993 15.6261 8.9904 14.9917 8.4396C14.3536 7.88557 13.7177 7.37543 13.2427 7.00471C13.0048 6.81904 12.8063 6.66763 12.6669 6.56233C12.5972 6.50967 12.5422 6.46851 12.5044 6.44032C12.4855 6.42622 12.4708 6.41537 12.4608 6.40794C12.4558 6.40422 12.4519 6.40136 12.4492 6.39939C12.4479 6.3984 12.4469 6.39763 12.4461 6.39708C12.4457 6.39681 12.4455 6.39659 12.4452 6.39643C12.4451 6.39634 12.445 6.39627 12.445 6.39622C12.4449 6.39616 12.4448 6.39611 12 7C11.5553 7.60389 11.5552 7.60387 11.5552 7.60386C11.5553 7.60387 11.5553 7.60388 11.5553 7.60391C11.5554 7.60397 11.5555 7.60409 11.5558 7.60426C11.5563 7.60461 11.557 7.60518 11.5581 7.60596C11.5602 7.60753 11.5635 7.60998 11.568 7.61327C11.5769 7.61986 11.5903 7.62984 11.608 7.64304C11.6434 7.66943 11.6959 7.70867 11.7628 7.75927C11.8969 7.86051 12.089 8.00708 12.3199 8.18723C12.7823 8.54814 13.3964 9.04096 14.0083 9.57224C14.6239 10.1068 15.2202 10.6655 15.6567 11.1595C15.8757 11.4074 16.0387 11.6213 16.1428 11.7941C16.2594 11.9875 16.25 12.0442 16.25 12L17 12ZM12 17C12.4448 17.6039 12.4448 17.6038 12.4449 17.6038C12.445 17.6037 12.4451 17.6037 12.4452 17.6036C12.4454 17.6034 12.4457 17.6032 12.4461 17.6029C12.4468 17.6024 12.4479 17.6016 12.4492 17.6006C12.4519 17.5986 12.4557 17.5958 12.4608 17.5921C12.4708 17.5846 12.4854 17.5738 12.5043 17.5597C12.5422 17.5315 12.5971 17.4903 12.6669 17.4377C12.8063 17.3324 13.0048 17.181 13.2427 16.9953C13.7177 16.6246 14.3536 16.1145 14.9917 15.5604C15.6261 15.0097 16.2798 14.4008 16.7808 13.8337C17.0305 13.5511 17.2582 13.2612 17.4275 12.9804C17.5843 12.7202 17.75 12.3736 17.75 12L17 12L16.25 12C16.25 11.9559 16.2594 12.0126 16.1428 12.206C16.0387 12.3787 15.8757 12.5927 15.6567 12.8405C15.2202 13.3345 14.6239 13.8933 14.0083 14.4278C13.3964 14.9591 12.7823 15.4519 12.3198 15.8128C12.089 15.9929 11.8969 16.1395 11.7628 16.2407C11.6958 16.2913 11.6434 16.3306 11.608 16.357C11.5903 16.3702 11.5768 16.3801 11.5679 16.3867C11.5635 16.39 11.5602 16.3925 11.5581 16.394C11.557 16.3948 11.5562 16.3954 11.5558 16.3957C11.5555 16.3959 11.5554 16.396 11.5553 16.3961C11.5552 16.3961 11.5552 16.3961 11.5552 16.3961C11.5552 16.3961 11.5552 16.3961 12 17Z",
		fill: "currentColor"
	}]],
	plus: [["path", {
		d: "M12 4V20M20 12H4",
		stroke: "currentColor"
	}]],
	group: [
		["path", {
			d: "M15 18H13C12.0681 18 11.6022 18 11.2346 17.8478C10.7446 17.6448 10.3552 17.2554 10.1522 16.7654C10 16.3978 10 15.9319 10 15C10 14.0681 10 13.6022 10.1522 13.2346C10.3552 12.7446 10.7446 12.3552 11.2346 12.1522C11.6022 12 12.0681 12 13 12H15C15.9319 12 16.3978 12 16.7654 12.1522C17.2554 12.3552 17.6448 12.7446 17.8478 13.2346C18 13.6022 18 14.0681 18 15C18 15.9319 18 16.3978 17.8478 16.7654C17.6448 17.2554 17.2554 17.6448 16.7654 17.8478C16.3978 18 15.9319 18 15 18Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M10 13C9.06812 13 8.60218 13 8.23463 12.8478C7.74458 12.6448 7.35523 12.2554 7.15224 11.7654C7 11.3978 7 10.9319 7 10C7 9.06812 7 8.60218 7.15224 8.23463C7.35523 7.74458 7.74458 7.35523 8.23463 7.15224C8.60218 7 9.06812 7 10 7H12C12.9319 7 13.3978 7 13.7654 7.15224C14.2554 7.35523 14.6448 7.74458 14.8478 8.23463C15 8.60218 15 9.06812 15 10C15 10.9319 15 11.3978 14.8478 11.7654",
			stroke: "currentColor"
		}],
		["path", {
			d: "M16.5 21.5C17.4293 21.5 17.894 21.5 18.2804 21.4231C19.8671 21.1075 21.1075 19.8671 21.4231 18.2804C21.5 17.894 21.5 17.4293 21.5 16.5M7.5 2.5C6.57069 2.5 6.10603 2.5 5.71964 2.57686C4.13288 2.89249 2.89249 4.13288 2.57686 5.71964C2.5 6.10603 2.5 6.57069 2.5 7.5M7.5 21.5C6.57069 21.5 6.10603 21.5 5.71964 21.4231C4.13288 21.1075 2.89249 19.8671 2.57686 18.2804C2.5 17.894 2.5 17.4293 2.5 16.5M16.5 2.5C17.4293 2.5 17.894 2.5 18.2804 2.57686C19.8671 2.89249 21.1075 4.13288 21.4231 5.71964C21.5 6.10603 21.5 6.57069 21.5 7.5",
			stroke: "currentColor"
		}]
	],
	listFilter: [
		["path", {
			d: "M2.99609 5H20.9961",
			stroke: "currentColor"
		}],
		["path", {
			d: "M5.99609 12H17.9961",
			stroke: "currentColor"
		}],
		["path", {
			d: "M8.99609 19H14.9961",
			stroke: "currentColor"
		}]
	],
	settings: [["path", {
		d: "M3.95631 10.5829L3.03254 9.07084C2.74505 8.60024 2.7389 8.00978 3.01652 7.5333L3.63533 6.47124C3.90953 6.00064 4.41721 5.71571 4.96162 5.7269L6.69131 5.76245C6.92616 5.76728 7.15379 5.68727 7.34333 5.54846C7.79531 5.21745 8.28334 4.93276 8.80042 4.70139C9.01191 4.60675 9.19222 4.45165 9.30469 4.24903L10.1203 2.77965C10.3847 2.30328 10.8865 2.00781 11.4312 2.00781H12.6937C13.2384 2.00781 13.7403 2.30329 14.0047 2.77966L14.8202 4.24902C14.9327 4.45165 15.113 4.60675 15.3245 4.70139C15.8416 4.93274 16.3296 5.2174 16.7815 5.54838C16.9711 5.68718 17.1987 5.76718 17.4336 5.76235L19.1634 5.72676C19.7078 5.71557 20.2155 6.00049 20.4897 6.47111L21.1085 7.53314C21.3862 8.00963 21.38 8.60009 21.0925 9.07068L20.1687 10.5828C20.0481 10.7803 20.002 11.0134 20.0235 11.2439C20.0707 11.7486 20.0707 12.267 20.0235 12.7717C20.002 13.0022 20.0481 13.2353 20.1687 13.4329L21.0924 14.9448C21.3799 15.4154 21.3861 16.0058 21.1084 16.4823L20.4896 17.5444C20.2154 18.015 19.7077 18.2999 19.1633 18.2887L17.4338 18.2531C17.1989 18.2483 16.9713 18.3283 16.7817 18.4671C16.3297 18.7982 15.8416 19.0829 15.3245 19.3142C15.113 19.4089 14.9327 19.564 14.8202 19.7666L14.0047 21.236C13.7403 21.7123 13.2384 22.0078 12.6937 22.0078H11.4312C10.8866 22.0078 10.3847 21.7123 10.1203 21.236L9.30468 19.7665C9.19222 19.5639 9.01191 19.4088 8.80042 19.3142C8.28329 19.0828 7.79519 18.798 7.34316 18.467C7.15362 18.3282 6.92597 18.2482 6.69111 18.253L4.96175 18.2886C4.41733 18.2998 3.90963 18.0148 3.63543 17.5442L3.01663 16.4822C2.739 16.0057 2.74515 15.4152 3.03264 14.9446L3.95631 13.4327C4.07699 13.2351 4.12309 13.002 4.10154 12.7715C4.05437 12.267 4.05438 11.7486 4.10154 11.244C4.12308 11.0135 4.07699 10.7805 3.95631 10.5829Z",
		stroke: "currentColor"
	}], ["circle", {
		cx: "12.0625",
		cy: "12.0078",
		r: "3.5",
		stroke: "currentColor"
	}]],
	search: [["path", {
		d: "M17 17L21 21",
		stroke: "currentColor"
	}], ["path", {
		d: "M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z",
		stroke: "currentColor"
	}]],
	tag: [["path", {
		d: "M8 2H9.01472C10.241 2 10.8541 2 11.4054 2.22836C11.9567 2.45672 12.3903 2.89027 13.2574 3.75736L21.1262 11.6263C21.6841 12.1867 21.9982 12.9449 22 13.7357L22 13.75L22 13.7643C21.9982 14.5551 21.6841 15.3133 21.1262 15.8737L15.8737 21.1262C15.3133 21.6841 14.5551 21.9982 13.7643 22L13.75 22L13.7357 22C12.9449 21.9982 12.1867 21.6841 11.6263 21.1262L3.75736 13.2574C2.89027 12.3903 2.45672 11.9567 2.22836 11.4054C2 10.8541 2 10.241 2 9.01472V8C2 5.17157 2 3.75736 2.87868 2.87868C3.75736 2 5.17157 2 8 2Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M7.5 7.25V7.5M8 7.5C8 7.77614 7.77614 8 7.5 8C7.22386 8 7 7.77614 7 7.5C7 7.22386 7.22386 7 7.5 7C7.77614 7 8 7.22386 8 7.5Z",
		stroke: "currentColor"
	}]],
	chevronRight: [["path", {
		d: "M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18",
		stroke: "currentColor"
	}]],
	chevronLeft: [["path", {
		d: "M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18",
		stroke: "currentColor"
	}]],
	more: [["path", {
		d: "M6.00449 12.5V12M18.0045 12.5V12M12.0045 12.5V12M7.00449 12.5C7.00449 11.9477 6.55677 11.5 6.00449 11.5C5.4522 11.5 5.00449 11.9477 5.00449 12.5C5.00449 13.0523 5.4522 13.5 6.00449 13.5C6.55677 13.5 7.00449 13.0523 7.00449 12.5ZM19.0045 12.5C19.0045 11.9477 18.5568 11.5 18.0045 11.5C17.4522 11.5 17.0045 11.9477 17.0045 12.5C17.0045 13.0523 17.4522 13.5 18.0045 13.5C18.5568 13.5 19.0045 13.0523 19.0045 12.5ZM13.0045 12.5C13.0045 11.9477 12.5568 11.5 12.0045 11.5C11.4522 11.5 11.0045 11.9477 11.0045 12.5C11.0045 13.0523 11.4522 13.5 12.0045 13.5C12.5568 13.5 13.0045 13.0523 13.0045 12.5Z",
		stroke: "currentColor"
	}]],
	trash: [
		["path", {
			d: "M18.8516 16.3743L19.5 6H4.5L5.14839 16.3743C5.315 19.0401 5.39831 20.373 6.26426 21.1865C7.13021 22 8.46571 22 11.1367 22H12.8633C15.5343 22 16.8698 22 17.7357 21.1865C18.6017 20.373 18.685 19.0401 18.8516 16.3743Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M16 6H21M16 6L15.3778 4.34082C15.0007 3.33524 14.8122 2.83245 14.4402 2.50292C14.3213 2.39765 14.1904 2.3069 14.0501 2.2326C13.6109 2 13.074 2 12 2C10.926 2 10.3891 2 9.9499 2.2326C9.8096 2.3069 9.67865 2.39765 9.55982 2.50292C9.18783 2.83245 8.99928 3.33524 8.62219 4.34082L8 6M16 6H8M3 6H8",
			stroke: "currentColor"
		}],
		["path", {
			d: "M9.5 11V17M14.5 11V17",
			stroke: "currentColor"
		}]
	],
	chevronDown: [["path", {
		d: "M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9",
		stroke: "currentColor"
	}]],
	expand: [
		["path", {
			d: "M8.00001 3.09779C8.00001 3.09779 4.03375 2.74194 3.38784 3.38785C2.74192 4.03375 3.09784 8 3.09784 8",
			stroke: "currentColor"
		}],
		["path", {
			d: "M8.00001 20.9022C8.00001 20.9022 4.03375 21.2581 3.38784 20.6122C2.74192 19.9662 3.09784 16 3.09784 16",
			stroke: "currentColor"
		}],
		["path", {
			d: "M16 3.09779C16 3.09779 19.9663 2.74194 20.6122 3.38785C21.2581 4.03375 20.9022 8 20.9022 8",
			stroke: "currentColor"
		}],
		["path", {
			d: "M16 20.9022C16 20.9022 19.9663 21.2581 20.6122 20.6122C21.2581 19.9662 20.9022 16 20.9022 16",
			stroke: "currentColor"
		}],
		["path", {
			d: "M14.0107 9.99847L20.0625 3.94678",
			stroke: "currentColor"
		}],
		["path", {
			d: "M9.99696 14.0024L3.63966 20.3807",
			stroke: "currentColor"
		}],
		["path", {
			d: "M9.99732 10.0024L3.84571 3.85889",
			stroke: "currentColor"
		}],
		["path", {
			d: "M13.9795 14.0024L20.5279 20.4983",
			stroke: "currentColor"
		}]
	],
	shrink: [
		["path", {
			d: "M14.2297 17.9947C14.2192 17.2447 13.704 14.7612 14.2305 14.2347C14.7571 13.7083 17.2398 14.2247 17.9895 14.2355M20.9995 20.9981L14.6147 14.6146",
			stroke: "currentColor"
		}],
		["path", {
			d: "M9.76961 17.9944C9.78011 17.2445 10.2953 14.761 9.76881 14.2344C9.24228 13.708 6.75956 14.2245 6.00985 14.2352M2.99981 20.9978L9.38459 14.6144",
			stroke: "currentColor"
		}],
		["path", {
			d: "M6.00746 9.76133C6.7572 9.7709 9.24073 10.2832 9.76644 9.75585C10.2921 9.22853 9.77265 6.74581 9.76097 5.99592M9.37696 9.36743L3.00176 3.00244",
			stroke: "currentColor"
		}],
		["path", {
			d: "M17.9916 9.76133C17.2419 9.7709 14.7584 10.2832 14.2326 9.75585C13.707 9.22853 14.2264 6.74581 14.2381 5.99592M14.6221 9.36743L20.9973 3.00244",
			stroke: "currentColor"
		}]
	],
	paperclip: [["path", {
		d: "M9.5 8V14.5C9.5 15.8807 10.6193 17 12 17C13.3807 17 14.5 15.8807 14.5 14.5V6.5C14.5 4.01472 12.4853 2 10 2C7.51472 2 5.5 4.01472 5.5 6.5V15.5C5.5 19.0899 8.41015 22 12 22C15.5899 22 18.5 19.0899 18.5 15.5V6",
		stroke: "currentColor"
	}]],
	mic: [["path", {
		d: "M7 6.5C7 4.01472 9.01472 2 11.5 2C13.9853 2 16 4.01472 16 6.5V11.5C16 13.9853 13.9853 16 11.5 16C9.01472 16 7 13.9853 7 11.5V6.5Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M11.5 19H11.0828C7.57267 19 4.57706 16.4623 4 13M11.5 19H11.9172C15.4273 19 18.4229 16.4623 19 13M11.5 19V22",
		stroke: "currentColor"
	}]],
	stop: [["path", {
		d: "M4 12C4 8.72077 4 7.08116 4.81382 5.91891C5.1149 5.48891 5.48891 5.1149 5.91891 4.81382C7.08116 4 8.72077 4 12 4C15.2792 4 16.9188 4 18.0811 4.81382C18.5111 5.1149 18.8851 5.48891 19.1862 5.91891C20 7.08116 20 8.72077 20 12C20 15.2792 20 16.9188 19.1862 18.0811C18.8851 18.5111 18.5111 18.8851 18.0811 19.1862C16.9188 20 15.2792 20 12 20C8.72077 20 7.08116 20 5.91891 19.1862C5.48891 18.8851 5.1149 18.5111 4.81382 18.0811C4 16.9188 4 15.2792 4 12Z",
		stroke: "currentColor"
	}]],
	copy: [["path", {
		d: "M7.5 14.5C7.5 11.2002 7.5 9.55025 8.52513 8.52513C9.55025 7.5 11.2002 7.5 14.5 7.5C17.7998 7.5 19.4497 7.5 20.4749 8.52513C21.5 9.55025 21.5 11.2002 21.5 14.5C21.5 17.7998 21.5 19.4497 20.4749 20.4749C19.4497 21.5 17.7998 21.5 14.5 21.5C11.2002 21.5 9.55025 21.5 8.52513 20.4749C7.5 19.4497 7.5 17.7998 7.5 14.5Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M7.5 16.5C6.10355 16.5 5.40533 16.5 4.84402 16.3036C3.83866 15.9518 3.0482 15.1613 2.69641 14.156C2.5 13.5947 2.5 12.8964 2.5 11.5V9.5C2.5 6.20017 2.5 4.55025 3.52513 3.52513C4.55025 2.5 6.20017 2.5 9.5 2.5H11.5C12.8964 2.5 13.5947 2.5 14.156 2.69641C15.1613 3.0482 15.9518 3.83866 16.3036 4.84402C16.5 5.40533 16.5 6.10355 16.5 7.5",
		stroke: "currentColor"
	}]],
	clipboardPaste: [
		["path", {
			d: "M19.502 13.0005H10.502",
			stroke: "currentColor"
		}],
		["path", {
			d: "M17.502 10.0005C17.502 10.0005 20.5019 12.21 20.502 13.0005C20.502 13.7911 17.502 16.0005 17.502 16.0005",
			stroke: "currentColor"
		}],
		["path", {
			d: "M13.998 2.00049H8.99805C8.16962 2.00049 7.49805 2.67206 7.49805 3.50049C7.49805 4.32892 8.16962 5.00049 8.99805 5.00049H13.998C14.8265 5.00049 15.498 4.32892 15.498 3.50049C15.498 2.67206 14.8265 2.00049 13.998 2.00049Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M15.4981 3.50049C17.0515 3.5473 17.9781 3.72056 18.6194 4.36185C19.1913 4.93377 19.391 5.73255 19.4607 7.00049M7.49795 3.50049C5.94456 3.5473 5.01802 3.72056 4.37673 4.36184C3.49805 5.24053 3.49805 6.65474 3.49806 9.48318L3.49805 16C3.49805 18.8284 3.49806 20.2426 4.37674 21.1213C5.25541 22 6.66963 22 9.49805 22L13.498 22C16.3265 22 17.7407 22 18.6194 21.1213C19.1092 20.6315 19.3259 19.9753 19.4219 19.0005",
			stroke: "currentColor"
		}]
	],
	close: [["path", {
		d: "M18.9991 19L5 5.00098",
		stroke: "currentColor"
	}], ["path", {
		d: "M19 5L5.00092 18.999",
		stroke: "currentColor"
	}]],
	check: [["path", {
		d: "M5 14L8.5 17.5L19 6.5",
		stroke: "currentColor"
	}]],
	circleCheck: [["path", {
		d: "M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M8 12.5L10.5 15L16 9",
		stroke: "currentColor"
	}]],
	circleX: [["path", {
		d: "M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M14.9994 15L12 12.0003M12 12.0003L9 9M12 12.0003L9.00064 15M12 12.0003L15 9",
		stroke: "currentColor"
	}]],
	theme: [
		["path", {
			d: "M21.8205 10.4127C22.062 11.8519 22.1827 12.5715 21.2423 13.9326C21.1459 14.0722 20.8966 14.3713 20.777 14.4911C19.6103 15.6586 18.4308 15.6586 16.0716 15.6586H14.1392C13.5085 15.6586 13.1931 15.6586 12.9639 15.7142C11.9586 15.9581 11.3031 16.9391 11.453 17.9755C11.4872 18.2118 11.6043 18.5085 11.8386 19.102C11.9345 19.3449 11.9824 19.4664 12.0136 19.7304C12.1292 20.7084 11.0869 21.9508 10.1158 21.9926C9.85358 22.0039 9.83681 22.0002 9.80326 21.9926C7.66174 21.51 5.66204 20.3123 4.18389 18.4421C0.736789 14.0808 1.43146 7.71364 5.73548 4.22064C10.0395 0.727643 16.323 1.43156 19.7701 5.79289C20.868 7.1819 21.5457 8.77438 21.8205 10.4127Z",
			stroke: "currentColor",
			"fill-rule": "evenodd",
			"clip-rule": "evenodd"
		}],
		["path", {
			d: "M7.36719 7.74976H7.24219M7.49219 7.74976C7.49219 7.88783 7.38026 7.99976 7.24219 7.99976C7.10412 7.99976 6.99219 7.88783 6.99219 7.74976C6.99219 7.61169 7.10412 7.49976 7.24219 7.49976C7.38026 7.49976 7.49219 7.61169 7.49219 7.74976Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M7.36719 15.7498H7.24219M7.49219 15.7498C7.49219 15.8878 7.38026 15.9998 7.24219 15.9998C7.10412 15.9998 6.99219 15.8878 6.99219 15.7498C6.99219 15.6117 7.10412 15.4998 7.24219 15.4998C7.38026 15.4998 7.49219 15.6117 7.49219 15.7498Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M11.8672 5.74976H11.7422M11.9922 5.74976C11.9922 5.88783 11.8803 5.99976 11.7422 5.99976C11.6041 5.99976 11.4922 5.88783 11.4922 5.74976C11.4922 5.61169 11.6041 5.49976 11.7422 5.49976C11.8803 5.49976 11.9922 5.61169 11.9922 5.74976Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M16.3672 7.74976H16.2422M16.4922 7.74976C16.4922 7.88783 16.3803 7.99976 16.2422 7.99976C16.1041 7.99976 15.9922 7.88783 15.9922 7.74976C15.9922 7.61169 16.1041 7.49976 16.2422 7.49976C16.3803 7.49976 16.4922 7.61169 16.4922 7.74976Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M18.3672 11.7498H18.2422M18.4922 11.7498C18.4922 11.8878 18.3803 11.9998 18.2422 11.9998C18.1041 11.9998 17.9922 11.8878 17.9922 11.7498C17.9922 11.6117 18.1041 11.4998 18.2422 11.4998C18.3803 11.4998 18.4922 11.6117 18.4922 11.7498Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M5.86719 11.7498H5.74219M5.99219 11.7498C5.99219 11.8878 5.88026 11.9998 5.74219 11.9998C5.60412 11.9998 5.49219 11.8878 5.49219 11.7498C5.49219 11.6117 5.60412 11.4998 5.74219 11.4998C5.88026 11.4998 5.99219 11.6117 5.99219 11.7498Z",
			stroke: "currentColor"
		}]
	],
	font: [["path", {
		d: "M15 21.001H9",
		stroke: "currentColor"
	}], ["path", {
		d: "M12 3.00001V21.0008M12 3.00001C13.3874 3.00001 15.1695 3.03055 16.5884 3.17649C17.1885 3.2382 17.4886 3.26906 17.7541 3.37791C18.3066 3.60429 18.7518 4.10063 18.9194 4.67681C19 4.95382 19 5.26992 19 5.90215M12 3.00001C10.6126 3.00001 8.83047 3.03055 7.41161 3.17649C6.8115 3.2382 6.51144 3.26906 6.24586 3.37791C5.69344 3.60429 5.24816 4.10063 5.08057 4.67681C5 4.95382 5 5.26992 5 5.90215",
		stroke: "currentColor"
	}]],
	size: [["path", {
		d: "M14 19L11.1069 10.7479C9.76348 6.91597 9.09177 5 8 5C6.90823 5 6.23652 6.91597 4.89309 10.7479L2 19M4.5 12H11.5",
		stroke: "currentColor"
	}], ["path", {
		d: "M21.9692 13.9392V18.4392M21.9692 13.9392C22.0164 13.1161 22.0182 12.4891 21.9194 11.9773C21.6864 10.7709 20.4258 10.0439 19.206 9.89599C18.0385 9.75447 17.1015 10.055 16.1535 11.4363M21.9692 13.9392L19.1256 13.9392C18.6887 13.9392 18.2481 13.9603 17.8272 14.0773C15.2545 14.7925 15.4431 18.4003 18.0233 18.845C18.3099 18.8944 18.6025 18.9156 18.8927 18.9026C19.5703 18.8724 20.1955 18.545 20.7321 18.1301C21.3605 17.644 21.9692 16.9655 21.9692 15.9392V13.9392Z",
		stroke: "currentColor"
	}]],
	sound: [
		["path", {
			d: "M14 14.8135V9.18646C14 6.04126 14 4.46866 13.0747 4.0773C12.1494 3.68593 11.0603 4.79793 8.88232 7.02192C7.75439 8.17365 7.11085 8.42869 5.50604 8.42869C4.10257 8.42869 3.40084 8.42869 2.89675 8.77262C1.85035 9.48655 2.00852 10.882 2.00852 12C2.00852 13.118 1.85035 14.5134 2.89675 15.2274C3.40084 15.5713 4.10257 15.5713 5.50604 15.5713C7.11085 15.5713 7.75439 15.8264 8.88232 16.9781C11.0603 19.2021 12.1494 20.3141 13.0747 19.9227C14 19.5313 14 17.9587 14 14.8135Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M17 9C17.6254 9.81968 18 10.8634 18 12C18 13.1366 17.6254 14.1803 17 15",
			stroke: "currentColor"
		}],
		["path", {
			d: "M20 7C21.2508 8.36613 22 10.1057 22 12C22 13.8943 21.2508 15.6339 20 17",
			stroke: "currentColor"
		}]
	],
	keybinding: [
		["path", {
			d: "M15 9V15H9V9H15Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M15 15H18C19.6569 15 21 16.3431 21 18C21 19.6569 19.6569 21 18 21C16.3431 21 15 19.6569 15 18V15Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M9 15.002H6C4.34315 15.002 3 16.3451 3 18.002C3 19.6588 4.34315 21.002 6 21.002C7.65685 21.002 9 19.6588 9 18.002V15.002Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M15 9L15 6C15 4.34315 16.3431 3 18 3C19.6569 3 21 4.34315 21 6C21 7.65685 19.6569 9 18 9H15Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M9 9V6C9 4.34315 7.65685 3 6 3C4.34315 3 3 4.34315 3 6C3 7.65685 4.34315 9 6 9H9Z",
			stroke: "currentColor"
		}]
	],
	boardPage: [["path", {
		d: "M3 12C3 15.7497 3 17.6246 3.95491 18.9389C4.26331 19.3634 4.6366 19.7367 5.06107 20.0451C6.3754 21 8.25027 21 12 21C15.7497 21 17.6246 21 18.9389 20.0451C19.3634 19.7367 19.7367 19.3634 20.0451 18.9389C21 17.6246 21 15.7497 21 12C21 8.25027 21 6.3754 20.0451 5.06107C19.7367 4.6366 19.3634 4.26331 18.9389 3.95491C17.6246 3 15.7497 3 12 3C8.25027 3 6.3754 3 5.06107 3.95491C4.6366 4.26331 4.26331 4.6366 3.95491 5.06107C3 6.3754 3 8.25027 3 12Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M12 7V11M17 7V17M7 7V14",
		stroke: "currentColor"
	}]],
	back: [["path", {
		d: "M5.5 12.002H19",
		stroke: "currentColor"
	}], ["path", {
		d: "M10.9999 18.002C10.9999 18.002 4.99998 13.583 4.99997 12.0019C4.99996 10.4208 11 6.00195 11 6.00195",
		stroke: "currentColor"
	}]],
	forward: [["path", {
		d: "M18.5 12L4.99997 12",
		stroke: "currentColor"
	}], ["path", {
		d: "M13 18C13 18 19 13.5811 19 12C19 10.4188 13 6 13 6",
		stroke: "currentColor"
	}]],
	agent: [["path", {
		d: "M4.00004 17C4.00004 17 9.99999 12.5811 10 11C10 9.41884 4 5 4 5",
		stroke: "currentColor"
	}], ["path", {
		d: "M12 19H20",
		stroke: "currentColor"
	}]],
	shield: [["path", {
		d: "M18.7088 3.49534C16.8165 2.55382 14.5009 2 12 2C9.4991 2 7.1835 2.55382 5.29116 3.49534C4.36318 3.95706 3.89919 4.18792 3.4496 4.91378C3 5.63965 3 6.34248 3 7.74814V11.2371C3 16.9205 7.54236 20.0804 10.173 21.4338C10.9067 21.8113 11.2735 22 12 22C12.7265 22 13.0933 21.8113 13.8269 21.4338C16.4576 20.0804 21 16.9205 21 11.2371L21 7.74814C21 6.34249 21 5.63966 20.5504 4.91378C20.1008 4.18791 19.6368 3.95706 18.7088 3.49534Z",
		stroke: "currentColor"
	}]],
	shieldOff: [
		["path", {
			d: "M20.5455 14C20.8286 13.133 20.9922 12.1945 20.9922 11.1833V8.28029C20.9922 6.64029 20.9922 5.82028 20.5881 5.28529C20.184 4.75029 19.2703 4.49056 17.4429 3.9711C16.1944 3.6162 15.0938 3.18863 14.2145 2.79829C13.0156 2.2661 12.4161 2 11.9922 2C11.5682 2 10.9688 2.2661 9.7699 2.79829C9.52703 2.9061 9.26727 3.01676 8.99219 3.12793",
			stroke: "currentColor"
		}],
		["path", {
			d: "M17.9922 18.1221C16.4419 19.7483 14.6235 20.8728 13.3982 21.5194C12.7911 21.8398 12.4876 22 11.9922 22C11.4968 22 11.1932 21.8398 10.5861 21.5194C8.05496 20.1836 2.99219 16.8085 2.99219 11.1834V8.28033C2.99219 6.64032 2.99219 5.82032 3.3963 5.28533C3.60583 5.00794 3.95235 4.80455 4.49219 4.60059",
			stroke: "currentColor"
		}],
		["path", {
			d: "M1.99219 2L21.9922 22",
			stroke: "currentColor"
		}]
	],
	map: [["path", {
		d: "M7.99609 3.34375C7.99609 9.09164 7.99609 12.3143 7.99609 18.0621M14.9961 20.0923V5.88141",
		stroke: "currentColor"
	}], ["path", {
		d: "M1.99609 15.8671V8.39062C1.99609 7.16968 1.99609 6.55922 2.29479 6.06863C2.59349 5.57805 3.13141 5.30504 4.20724 4.75902L4.67742 4.52039C6.30984 3.69189 7.12605 3.27764 8.00812 3.25133C8.89019 3.22502 9.72895 3.5899 11.4065 4.31967L13.4204 5.19579C14.1972 5.5337 14.5856 5.70266 14.9961 5.70266C15.4066 5.70266 15.795 5.5337 16.5718 5.19579L17.8143 4.65524C19.7032 3.83355 20.6476 3.42271 21.3218 3.87401C21.9961 4.32531 21.9961 5.36828 21.9961 7.4542V15.3847C21.9961 16.6832 21.9961 17.3324 21.6658 17.8409C21.3355 18.3494 20.7476 18.6051 19.5718 19.1166L18.1474 19.7362C16.5939 20.4121 15.8171 20.75 14.9961 20.75C14.1751 20.75 13.3983 20.4121 11.8447 19.7362L9.39393 18.6701C8.70287 18.3695 8.35734 18.2191 7.99029 18.2036C7.62324 18.1881 7.2666 18.3088 6.55334 18.5501L5.94478 18.7561C4.14291 19.3657 3.24196 19.6706 2.61903 19.2148C1.99609 18.7591 1.99609 17.7951 1.99609 15.8671Z",
		stroke: "currentColor"
	}]],
	circleDashed: [
		["path", {
			d: "M9.50293 21.6846C10.302 21.8902 11.1397 21.9996 12.0029 21.9996C12.8662 21.9996 13.7039 21.8902 14.5029 21.6846",
			stroke: "currentColor"
		}],
		["path", {
			d: "M14.5029 2.31504C13.7039 2.10938 12.8662 2 12.0029 2C11.1397 2 10.302 2.10938 9.50293 2.31504",
			stroke: "currentColor"
		}],
		["path", {
			d: "M2.37109 14.6777C2.59251 15.4726 2.91663 16.2527 3.34826 17.0003C3.77988 17.7479 4.29346 18.4187 4.87109 19.0079",
			stroke: "currentColor"
		}],
		["path", {
			d: "M21.6451 9.32261C21.4237 8.52778 21.0996 7.74762 20.668 7.00002C20.2363 6.25243 19.7228 5.58165 19.1451 4.99248",
			stroke: "currentColor"
		}],
		["path", {
			d: "M21.6436 14.6777C21.4221 15.4726 21.098 16.2527 20.6664 17.0003C20.2348 17.7479 19.7212 18.4187 19.1436 19.0079",
			stroke: "currentColor"
		}],
		["path", {
			d: "M2.36952 9.32261C2.59093 8.52778 2.91506 7.74762 3.34668 7.00002C3.7783 6.25243 4.29188 5.58165 4.86952 4.99248",
			stroke: "currentColor"
		}]
	],
	bot: [
		["path", {
			d: "M13 7H11C8.19108 7 6.78661 7 5.77772 7.67412C5.34096 7.96596 4.96596 8.34096 4.67412 8.77772C4 9.78661 4 11.1911 4 14C4 16.8089 4 18.2134 4.67412 19.2223C4.96596 19.659 5.34096 20.034 5.77772 20.3259C6.78661 21 8.19108 21 11 21H13C15.8089 21 17.2134 21 18.2223 20.3259C18.659 20.034 19.034 19.659 19.3259 19.2223C20 18.2134 20 16.8089 20 14C20 11.1911 20 9.78661 19.3259 8.77772C19.034 8.34096 18.659 7.96596 18.2223 7.67412C17.2134 7 15.8089 7 13 7Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M4 14H2",
			stroke: "currentColor"
		}],
		["path", {
			d: "M10 17H14",
			stroke: "currentColor"
		}],
		["path", {
			d: "M22 14H20",
			stroke: "currentColor"
		}],
		["path", {
			d: "M15 11V13",
			stroke: "currentColor"
		}],
		["path", {
			d: "M9 11V13",
			stroke: "currentColor"
		}],
		["path", {
			d: "M12 7C12 5.11438 12 4.17157 11.4142 3.58579C10.8284 3 9.88562 3 8 3",
			stroke: "currentColor"
		}]
	],
	info: [
		["circle", {
			cx: "12",
			cy: "12",
			r: "10",
			stroke: "currentColor"
		}],
		["path", {
			d: "M12 16V12",
			stroke: "currentColor"
		}],
		["path", {
			d: "M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z",
			stroke: "currentColor"
		}]
	],
	activity: [["path", {
		d: "M2 12H6L7.5 8L9.5 15L13 6L15.5 18L18 12H22",
		stroke: "currentColor"
	}]],
	send: [["path", {
		d: "M8.87038 6.13264L14.7327 4.19538C18.033 3.10476 19.6831 2.55945 20.5579 3.43426C21.4327 4.30907 20.8874 5.95922 19.7968 9.25953L17.8595 15.1218C16.6236 18.8619 16.0056 20.7319 14.8796 20.9603C14.6411 21.0087 14.3955 21.0129 14.1549 20.9727C13.019 20.7832 12.3132 18.9359 10.9016 15.2413C10.6328 14.5376 10.4983 14.1858 10.2574 13.9127C10.2018 13.8497 10.1424 13.7903 10.0795 13.7348C9.80638 13.4938 9.45455 13.3594 8.75089 13.0906C5.05627 11.679 3.20896 10.9732 3.01945 9.83727C2.97931 9.59669 2.98353 9.35108 3.03189 9.11259C3.26025 7.98657 5.13029 7.36859 8.87038 6.13264Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M12.8008 11.1865L15.498 8.48926",
		stroke: "currentColor"
	}]],
	messageSquarePlus: [
		["path", {
			d: "M21.9598 10.9722C22.0134 11.8024 22.0134 12.6621 21.9598 13.4923C21.6856 17.7347 18.3536 21.1139 14.1706 21.392C13.4574 21.4394 12.7285 21.5015 12 21.5015C10.4054 21.5015 8.95127 21.3642 7.44544 20.7907C7.44544 20.7907 5.56108 22.2593 3.69962 21.9592H3.69961C3.31008 21.8963 3.11532 21.8649 3.00091 21.6348C2.8865 21.4047 3.00788 21.1761 3.25063 20.719C3.65964 19.9488 3.92248 19.1741 3.80076 18.3311C3.73703 17.8897 3.50433 17.4978 3.27644 17.1141L3.26529 17.0953C2.62637 16.0193 2.12462 14.798 2.04024 13.4923C1.98659 12.6621 1.98659 11.8024 2.04024 10.9722C2.31441 6.72984 5.64639 3.3506 9.8294 3.07254C10.9664 2.99696 12.1453 2.9816 13.3007 3.02674M21.9598 10.9722C21.9546 10.8916 21.9482 10.8114 21.9409 10.7315M21.9598 10.9722L21.9409 10.7315M21.9409 10.7315C21.918 10.4846 21.8848 10.2408 21.8416 10.0005",
			stroke: "currentColor"
		}],
		["path", {
			d: "M8.75 15.0005H15.25M8.75 10.0005H12.25",
			stroke: "currentColor"
		}],
		["path", {
			d: "M15 5.50049H18.5M18.5 5.50049H22M18.5 5.50049V2.00049M18.5 5.50049L18.5 9.00049",
			stroke: "currentColor"
		}]
	],
	edit: [
		["path", {
			d: "M14.0737 3.88545C14.8189 3.07808 15.1915 2.6744 15.5874 2.43893C16.5427 1.87076 17.7191 1.85309 18.6904 2.39232C19.0929 2.6158 19.4769 3.00812 20.245 3.79276C21.0131 4.5774 21.3972 4.96972 21.6159 5.38093C22.1438 6.37312 22.1265 7.57479 21.5703 8.5507C21.3398 8.95516 20.9446 9.33578 20.1543 10.097L10.7506 19.1543C9.25288 20.5969 8.504 21.3182 7.56806 21.6837C6.63212 22.0493 5.6032 22.0224 3.54536 21.9686L3.26538 21.9613C2.63891 21.9449 2.32567 21.9367 2.14359 21.73C1.9615 21.5234 1.98636 21.2043 2.03608 20.5662L2.06308 20.2197C2.20301 18.4235 2.27297 17.5255 2.62371 16.7182C2.97444 15.9109 3.57944 15.2555 4.78943 13.9445L14.0737 3.88545Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M13 4L20 11",
			stroke: "currentColor"
		}],
		["path", {
			d: "M14 22L22 22",
			stroke: "currentColor"
		}]
	],
	preview: [["path", {
		d: "M21.544 11.045C21.848 11.4713 22 11.6845 22 12C22 12.3155 21.848 12.5287 21.544 12.955C20.1779 14.8706 16.6892 19 12 19C7.31078 19 3.8221 14.8706 2.45604 12.955C2.15201 12.5287 2 12.3155 2 12C2 11.6845 2.15201 11.4713 2.45604 11.045C3.8221 9.12944 7.31078 5 12 5C16.6892 5 20.1779 9.12944 21.544 11.045Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15C13.6569 15 15 13.6569 15 12Z",
		stroke: "currentColor"
	}]],
	collapse: [
		["path", {
			d: "M3 11C3 7.22876 3 5.34315 4.17157 4.17157C5.34315 3 7.22876 3 11 3H13C16.7712 3 18.6569 3 19.8284 4.17157C21 5.34315 21 7.22876 21 11V13C21 16.7712 21 18.6569 19.8284 19.8284C18.6569 21 16.7712 21 13 21H11C7.22876 21 5.34315 21 4.17157 19.8284C3 18.6569 3 16.7712 3 13V11Z",
			stroke: "currentColor"
		}],
		["path", {
			d: "M15 3V21",
			stroke: "currentColor"
		}],
		["path", {
			d: "M8 9L9.10819 9.87868C10.3694 10.8787 11 11.3787 11 12C11 12.6213 10.3694 13.1213 9.10819 14.1213L8 15",
			stroke: "currentColor"
		}]
	],
	folder: [["path", {
		d: "M13.6656 6.49446H16C18.8284 6.49446 20.2426 6.49446 21.1213 7.37314C22 8.25182 22 9.66603 22 12.4945V14.5C22 17.3284 22 18.7426 21.1213 19.6213C20.2426 20.5 18.8284 20.5 16 20.5H8C5.17157 20.5 3.75736 20.5 2.87868 19.6213C2 18.7426 2 17.3284 2 14.5V8.99183C2 6.65409 2 5.48521 2.61604 4.67881C2.7778 4.46706 2.96706 4.2778 3.17881 4.11604C3.98521 3.5 5.15409 3.5 7.49183 3.5C8.16633 3.5 8.50358 3.5 8.81392 3.60442C8.8976 3.63257 8.97932 3.66623 9.05854 3.70518C9.35239 3.84965 9.59179 4.08719 10.0706 4.56227L10.8483 5.33389C11.4254 5.9066 11.714 6.19295 12.08 6.3437C12.446 6.49446 12.8525 6.49446 13.6656 6.49446Z",
		stroke: "currentColor"
	}]],
	boardOnboarding: [["path", {
		d: "M11.9922 21C15.7419 21 17.6168 21 18.9311 20.0451C19.3556 19.7367 19.7289 19.3634 20.0373 18.9389C20.9922 17.6246 20.9922 15.7497 20.9922 12C20.9922 8.25027 20.9922 6.3754 20.0373 5.06107C19.7289 4.6366 19.3556 4.26331 18.9311 3.95491C17.6168 3 15.7419 3 11.9922 3C8.24246 3 6.36759 3 5.05326 3.95491C4.62879 4.26331 4.2555 4.6366 3.9471 5.06107C2.99219 6.3754 2.99219 8.25027 2.99219 12C2.99219 15.7497 2.99219 17.6246 3.9471 18.9389C4.2555 19.3634 4.62879 19.7367 5.05326 20.0451C6.36759 21 8.24246 21 11.9922 21Z",
		stroke: "currentColor"
	}], ["path", {
		d: "M11.9922 7V11M16.9922 7V17M6.99219 7V14",
		stroke: "currentColor"
	}]],
	arrowUpRight: [["path", {
		d: "M9 6.65032C9 6.65032 15.9383 6.10759 16.9154 7.08463C17.8924 8.06167 17.3496 15 17.3496 15M16.5 7.5L6.5 17.5",
		stroke: "currentColor"
	}]],
	arrowDown: [["path", {
		d: "M12 18.502V5.00195",
		stroke: "currentColor"
	}], ["path", {
		d: "M18 13.002C18 13.002 13.5811 19.0019 12 19.002C10.4188 19.002 6 13.002 6 13.002",
		stroke: "currentColor"
	}]],
	file: [
		["path", {
			d: "M8 17H16",
			stroke: "currentColor"
		}],
		["path", {
			d: "M8 13H12",
			stroke: "currentColor"
		}],
		["path", {
			d: "M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z",
			stroke: "currentColor"
		}]
	],
	fileText: [
		["path", {
			d: "M8 18H16",
			stroke: "currentColor"
		}],
		["path", {
			d: "M8 14H16",
			stroke: "currentColor"
		}],
		["path", {
			d: "M8 10H10",
			stroke: "currentColor"
		}],
		["path", {
			d: "M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z",
			stroke: "currentColor"
		}]
	],
	fileCode: [
		["path", {
			d: "M10 18C10 18 7.50004 16.1588 7.50003 15.5C7.50003 14.8412 10 13 10 13",
			stroke: "currentColor"
		}],
		["path", {
			d: "M14 18C14 18 16.5 16.1588 16.5 15.5C16.5 14.8412 14 13 14 13",
			stroke: "currentColor"
		}],
		["path", {
			d: "M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z",
			stroke: "currentColor"
		}]
	],
	fileBraces: [["path", {
		d: "M14 12C14.5523 12 15 12.4477 15 13V14C15 14.5523 15.4477 15 16 15C15.4477 15 15 15.4477 15 16V17C15 17.5523 14.5523 18 14 18M10 12C9.44772 12 9 12.4477 9 13V14C9 14.5523 8.55228 15 8 15C8.55228 15 9 15.4477 9 16V17C9 17.5523 9.44772 18 10 18",
		stroke: "currentColor"
	}], ["path", {
		d: "M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z",
		stroke: "currentColor"
	}]],
	fileImage: [
		["circle", {
			cx: "9.5",
			cy: "12.5",
			r: "1.5",
			stroke: "currentColor"
		}],
		["path", {
			d: "M7.5 21.5L14.2929 14.7071C14.7456 14.2544 15.3597 14 16 14C16.6403 14 17.2544 14.2544 17.7071 14.7071L19.8138 16.8138",
			stroke: "currentColor"
		}],
		["path", {
			d: "M13 2.5V3C13 5.82843 13 7.24264 13.8787 8.12132C14.7574 9 16.1716 9 19 9H19.5M20 10.6569V14C20 17.7712 20 19.6569 18.8284 20.8284C17.6569 22 15.7712 22 12 22C8.22876 22 6.34315 22 5.17157 20.8284C4 19.6569 4 17.7712 4 14V9.45584C4 6.21082 4 4.58831 4.88607 3.48933C5.06508 3.26731 5.26731 3.06508 5.48933 2.88607C6.58831 2 8.21082 2 11.4558 2C12.1614 2 12.5141 2 12.8372 2.11401C12.9044 2.13772 12.9702 2.165 13.0345 2.19575C13.3436 2.34355 13.593 2.593 14.0919 3.09188L18.8284 7.82843C19.4065 8.40649 19.6955 8.69552 19.8478 9.06306C20 9.4306 20 9.83935 20 10.6569Z",
			stroke: "currentColor"
		}]
	],
	refresh: [["path", {
		d: "M20.0092 2V5.13219C20.0092 5.42605 19.6418 5.55908 19.4537 5.33333C17.6226 3.2875 14.9617 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12",
		stroke: "currentColor"
	}]]
};
var STROKE_WIDTH = "1.75";
var SVG_NS = "http://www.w3.org/2000/svg";
function buildSvg(parts, { size = "24", hidden = false, class: cls } = {}) {
	const svg = document.createElementNS(SVG_NS, "svg");
	const attrs = {
		width: size,
		height: size,
		viewBox: "0 0 24 24",
		fill: "none",
		"stroke-width": STROKE_WIDTH,
		"stroke-linecap": "round",
		"stroke-linejoin": "round"
	};
	if (hidden) attrs["aria-hidden"] = "true";
	if (cls) attrs.class = cls;
	for (const [name, value] of Object.entries(attrs)) svg.setAttribute(name, value);
	for (const [tag, partAttrs] of parts) {
		const part = document.createElementNS(SVG_NS, tag);
		for (const [name, value] of Object.entries(partAttrs)) part.setAttribute(name, value);
		svg.append(part);
	}
	return svg;
}
// src/app/ui/icons.tsx
var _tmpl$ = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"><path>`);
var _tmpl$2 = /* @__PURE__ */ template(`<svg><circle cx=7 cy=7 r=5.5 fill=none stroke=currentColor stroke-width=1.5></svg>`, 2);
var _tmpl$3 = /* @__PURE__ */ template(`<svg viewBox="0 0 14 14"width=14 height=14 aria-hidden=true>`);
var _tmpl$4 = /* @__PURE__ */ template(`<svg viewBox="0 0 14 14"width=14 height=14 aria-hidden=true><!$><!/><path d="M7 3.5a3.5 3.5 0 0 1 0 7z"fill=currentColor>`);
var _tmpl$5 = /* @__PURE__ */ template(`<svg viewBox="0 0 24 24"width=14 height=14 aria-hidden=true fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round><circle cx=12 cy=12 r=10></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><path d="M12 17h.01">`);
var _tmpl$6 = /* @__PURE__ */ template(`<svg viewBox="0 0 14 14"width=14 height=14 aria-hidden=true><circle cx=7 cy=7 r=6 fill=currentColor></circle><path d="M4.4 7.2l1.8 1.8 3.4-3.7"fill=none stroke=var(--background) stroke-width=1.5 stroke-linecap=round stroke-linejoin=round>`);
var _tmpl$7 = /* @__PURE__ */ template(`<svg viewBox="0 0 14 14"width=14 height=14 aria-hidden=true><!$><!/><path d="M4.5 7h5"stroke=currentColor stroke-width=1.5 stroke-linecap=round>`);
var hugeicon = (key) => () => buildSvg(hugeicons[key], options[key]);
var options = {
	send: { hidden: true },
	messageSquarePlus: { hidden: true },
	edit: { hidden: true },
	preview: { hidden: true },
	collapse: { hidden: true },
	folder: {
		size: "12",
		hidden: true
	},
	boardOnboarding: {
		size: "16",
		hidden: true
	},
	arrowUpRight: {
		size: "14",
		hidden: true
	}
};
var brand = (d, fill = "currentColor") => () => {
	var _el$ = getNextElement(_tmpl$);
	var _el$2 = _el$.firstChild;
	setAttribute(_el$, "fill", fill);
	setAttribute(_el$2, "d", d);
	return _el$;
};
var icons = {
	...Object.fromEntries(Object.keys(hugeicons).map((key) => [key, hugeicon(key)])),
	claude: brand("m4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z", "#D97757"),
	openai: brand("M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z"),
	gemini: brand("M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81", "#4796E3"),
	github: brand("M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"),
	cursor: brand("M11.503.131 1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23")
};
var ring = (dash) => (() => {
	var _el$3 = getNextElement(_tmpl$2);
	setAttribute(_el$3, "stroke-dasharray", dash);
	return _el$3;
})();
var glyph = (status) => drawGlyph(status);
function drawGlyph(status) {
	switch (status) {
		case "backlog": {
			const dashed = ring("2.2 2");
			var _el$4 = getNextElement(_tmpl$3);
			insert(_el$4, dashed);
			return _el$4;
		}
		case "in_progress": {
			const solid = ring();
			var _el$5 = getNextElement(_tmpl$4);
			var _el$6 = _el$5.firstChild;
			var [_el$7, _el$8] = getNextMarker(_el$6.nextSibling);
			insert(_el$5, solid, _el$7, _el$8);
			return _el$5;
		}
		case "needs_input": return getNextElement(_tmpl$5);
		case "completed": return getNextElement(_tmpl$6);
		case "archived": {
			const solid = ring();
			var _el$12 = getNextElement(_tmpl$7);
			var _el$13 = _el$12.firstChild;
			var [_el$14, _el$15] = getNextMarker(_el$13.nextSibling);
			insert(_el$12, solid, _el$14, _el$15);
			return _el$12;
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
export { authorOwned as $, watchValue as $t, mayHaveProp as A, emit as At, createChange as B, hiddenInputStyle as Bt, startRouter as C, isPromise as Ct, cva as D, isDismissal as Dt, cn as E, createDetails as Et, useAround as F, bindHiddenInput as Ft, restoreFocus as G, submitImplicitly as Gt, isFocusFromKeyboard as H, labelsOf as Ht, useNearest as I, bindInternals as It, trackModality as J, watchFieldsets as Jt, sourceOf as K, takeTypedText as Kt, usePart as L, bindValueInput as Lt, providePrimitive as M, measured as Mt, renderStatic as N, warn as Nt, createChildFlag as O, resolveSource as Ot, rootScope as P, callbackName as Pt, attrs as Q, pageDocument as Qt, usePrimitive as R, dispatchChange as Rt, onPlace as S, announcePending as St, buttonVariants as T, runAction as Tt, modalityOf as U, nameFromLabels as Ut, inputSource as V, isDisabled as Vt, moveFocus as W, nameFromLegend as Wt, definePrimitive as X, afterReset as Xt, log as Y, watchFormDisabled as Yt, watchers as Z, keepsValueOnReset as Zt, go as _, whenKept as _t, hugeicons as a, nextAsleep as at, isPaletteEntry as b, buttonElementAttrs as bt, forgetFile as c, propsAsleep as ct, onFileEvents as d, selects as dt, writeValue as en, awake as et, openInPane as f, sameValue as ft, forward as g, createController as gt, backPastPalette as h, deriveState as ht, buildSvg as i, isAfter as in, madeLabel as it, ownChildren as j, exposeShortcuts as jt, createParts as k, withSource as kt, initFilePane as l, references as lt, back as m, deriveFromOptions as mt, icons as n, createOrder as nn, isAsleep as nt, confirmClose as o, onProps as ot, setDirtyFiles as p, afterBind as pt, trackInput as q, valueMissingMessage as qt, providerIcon as r, inDocumentOrder as rn, liveAttrs as rt, dirtyFiles as s, partsOf as st, glyph as t, trusted as tn, firstAsleep as tt, loadedPane as u, subscribe as ut, here as v, itemKey as vt, Button as w, popupResult as wt, navigationType as x, opensElsewhere as xt, isLeavingPalette as y, buttonElement as yt, changeSource as z, formInternals as zt };
