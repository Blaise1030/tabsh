import { g as memo } from "./web.dev.CAipSST6.js";
import { G as elements, V as createRovingFocus, _t as orientationOf, gt as moveIndex, vt as radioStep } from "./popup.ir6iz_ki.js";
import { A as createChange, At as hiddenInputStyle, B as definePrimitive, D as usePart, Et as bindInternals, Ft as submitImplicitly, Lt as valueMissingMessage, Nt as nameFromLabels, Ot as dispatchChange, Pt as nameFromLegend, Tt as bindHiddenInput, Vt as keepsValueOnReset, g as cn, it as deriveFromOptions, jt as isDisabled, kt as formInternals, tt as selects, y as createParts } from "./hugeicons.ChDgbBeh.js";
import { O as merge, c as createComponent, k as omit } from "./solid.dev.0vK90Kku.js";
import { n as useFieldControl, t as joinField } from "./field-context.DOyDIkcu.js";
// node_modules/@ui-sdk/core/dist/foundation/platform/layout.js
var isTransformed = (style) => style.transform !== "none" || style.translate !== "none" || style.scale !== "none" || style.rotate !== "none";
function movesRects(node, parent) {
	for (let el = node; el && el !== parent;) {
		if (el !== node && (el.scrollLeft || el.scrollTop) || isTransformed(getComputedStyle(el))) return true;
		el = el.parentElement;
	}
	return false;
}
function offsetIn(node, parent) {
	const offset = {
		x: node.offsetLeft + parent.clientLeft,
		y: node.offsetTop + parent.clientTop
	};
	if (parent === node.ownerDocument.body || movesRects(node, parent)) return offset;
	const rect = node.getBoundingClientRect();
	const parentRect = parent.getBoundingClientRect();
	const size = layoutSize(parent);
	const x = (rect.left - parentRect.left) * size.width / parentRect.width + parent.scrollLeft;
	const y = (rect.top - parentRect.top) * size.height / parentRect.height + parent.scrollTop;
	return {
		x: Math.abs(x - offset.x) < 1 ? x : offset.x,
		y: Math.abs(y - offset.y) < 1 ? y : offset.y
	};
}
function layoutOrigin(el) {
	let x = 0;
	let y = 0;
	for (let node = el; node; node = node.offsetParent) {
		const parent = node.offsetParent;
		if (!parent) {
			x += node.offsetLeft;
			y += node.offsetTop;
			continue;
		}
		const offset = offsetIn(node, parent);
		x += offset.x;
		y += offset.y;
	}
	return {
		x,
		y
	};
}
function layoutSize(el) {
	const style = getComputedStyle(el);
	const total = (...names) => names.reduce((sum, name) => sum + (parseFloat(style.getPropertyValue(name)) || 0), 0);
	const contentBox = style.boxSizing !== "border-box";
	const width = parseFloat(style.width) + (contentBox ? total("padding-left", "padding-right", "border-left-width", "border-right-width") : 0);
	const height = parseFloat(style.height) + (contentBox ? total("padding-top", "padding-bottom", "border-top-width", "border-bottom-width") : 0);
	return {
		width: Number.isFinite(width) ? width : el.offsetWidth,
		height: Number.isFinite(height) ? height : el.offsetHeight
	};
}
function scrollArea(container) {
	const style = getComputedStyle(container);
	const size = layoutSize(container);
	const edge = (start, end) => (parseFloat(style.getPropertyValue(start)) || 0) + (parseFloat(style.getPropertyValue(end)) || 0);
	const padding = (outer, border, offset, client) => {
		const inner = outer - border;
		return Math.abs(inner - client) < 1 ? inner : inner - Math.max(0, offset - client - Math.round(border));
	};
	return {
		width: container.scrollWidth > container.clientWidth ? container.scrollWidth : padding(size.width, edge("border-left-width", "border-right-width"), container.offsetWidth, container.clientWidth),
		height: container.scrollHeight > container.clientHeight ? container.scrollHeight : padding(size.height, edge("border-top-width", "border-bottom-width"), container.offsetHeight, container.clientHeight)
	};
}
function layoutBox(el, container) {
	const at = layoutOrigin(el);
	const origin = layoutOrigin(container);
	const left = at.x - origin.x - container.clientLeft;
	const top = at.y - origin.y - container.clientTop;
	const { width, height } = layoutSize(el);
	const area = scrollArea(container);
	return {
		left,
		top,
		width,
		height,
		right: area.width - (left + width),
		bottom: area.height - (top + height)
	};
}
// node_modules/@ui-sdk/core/dist/foundation/selection/indicator.js
function trackHover(options) {
	let hovered;
	let listened;
	const set = (item) => {
		if (item !== hovered) {
			hovered = item;
			options.onChange();
		}
	};
	const over = (event) => {
		if (event.pointerType === "touch" || !options.enabled()) return;
		const item = options.itemOf(event.target);
		if (item && !item.matches("[disabled], [aria-disabled=\"true\"]")) set(item);
	};
	const leave = () => set(void 0);
	const stop = () => {
		listened?.removeEventListener("pointerover", over);
		listened?.removeEventListener("pointerleave", leave);
		listened = void 0;
	};
	return {
		hovered: () => options.enabled() && hovered && listened?.contains(hovered) ? hovered : void 0,
		listen() {
			const list = options.list() ?? void 0;
			if (list === listened) return;
			stop();
			hovered = void 0;
			list?.addEventListener("pointerover", over);
			list?.addEventListener("pointerleave", leave);
			listened = list;
		},
		stop
	};
}
function bindIndicator(options) {
	const update = () => {
		const list2 = options.list();
		if (list2?.checkVisibility?.() === false) return;
		const item = hover.hovered() ?? options.active();
		options.write(item && list2 ? layoutBox(item, list2) : void 0);
	};
	const hover = trackHover({
		list: options.list,
		itemOf: (target) => {
			const item = target.closest(options.itemSelector);
			return item && options.list()?.contains(item) ? item : void 0;
		},
		enabled: options.followHover,
		onChange: update
	});
	const observer = typeof ResizeObserver === "undefined" ? void 0 : new ResizeObserver(update);
	const observed = /* @__PURE__ */ new Set();
	const remeasure = () => {
		const list2 = options.list();
		const targets = new Set(list2 ? [list2, ...list2.querySelectorAll(options.itemSelector)] : []);
		for (const target of observed) if (!targets.has(target)) {
			observed.delete(target);
			observer?.unobserve(target);
		}
		for (const target of targets) {
			if (observed.has(target)) continue;
			observed.add(target);
			observer?.observe(target);
		}
		hover.listen();
		update();
	};
	const unsubscribe = options.subscribe(remeasure);
	const flips = typeof MutationObserver === "undefined" ? void 0 : new MutationObserver(update);
	const list = options.list();
	const root = list && (list.ownerDocument.documentElement ?? globalThis.document?.documentElement);
	if (root) flips?.observe(root, {
		attributeFilter: ["dir"],
		subtree: true
	});
	queueMicrotask(remeasure);
	return () => {
		unsubscribe();
		observer?.disconnect();
		flips?.disconnect();
		hover.stop();
	};
}
function directionBetween(from, to, orientation) {
	if (!from || !to) return "none";
	const [a, b] = orientation === "vertical" ? [from.top, to.top] : [from.left, to.left];
	if (b === a) return "none";
	if (orientation === "vertical") return b > a ? "down" : "up";
	return b > a ? "right" : "left";
}
// node_modules/@ui-sdk/core/dist/components/radio/radio-api.js
function radioGroupState(options, extra = {}) {
	const value = options.value !== void 0 ? options.value : options.defaultValue ?? null;
	return {
		value,
		initial: value,
		disabled: !!options.disabled,
		readOnly: !!options.readOnly,
		required: !!options.required,
		name: options.name,
		form: options.form,
		formDisabled: false,
		stop: null,
		exiting: [],
		...extra
	};
}
function syncRadioGroup(options) {
	return {
		disabled: !!options.disabled,
		readOnly: !!options.readOnly,
		required: !!options.required,
		name: options.name,
		form: options.form,
		...options.defaultValue === void 0 ? {} : { initial: options.defaultValue },
		...options.value === void 0 ? {} : { value: options.value }
	};
}
var isNativeButton = (el) => el instanceof HTMLButtonElement;
function radioGroupApiBody(context, slots = {
	group: "group",
	item: "root"
}) {
	const { id, store, options, element, props } = context;
	const change = createChange(context);
	let changed = false;
	const enabled = (item) => !item.props?.disabled && !isDisabled(store.get());
	const roving = createRovingFocus(context, {
		slot: slots.item,
		key: "stop",
		remember: false,
		disabled: (item) => !enabled(item),
		focusable: enabled,
		preferred: (item) => store.get().value === item.key,
		claims: (state, item) => (state.value ?? item.key) === item.key,
		move(event, { from, items, rtl }) {
			if (event.shiftKey) return;
			const step = radioStep(event.key, rtl);
			if (step === void 0) return;
			return items[moveIndex(items.indexOf(from), step, items.length, options().loop ?? true)].key;
		}
	});
	const exitingAfter = (from, value, exiting) => [...exiting.filter((key) => key !== value), ...from !== null && hasIndicator(from) && !exiting.includes(from) ? [from] : []];
	deriveFromOptions(context, ["exiting", "stop"], (synced, state) => {
		if (!("value" in synced) || synced.value === state.value) return;
		const value = synced.value ?? null;
		const stop = roving.stopFor((item) => item.key === value);
		return {
			exiting: exitingAfter(state.value, value, state.exiting),
			...stop !== void 0 && { stop }
		};
	});
	let previous = store.get().value;
	store.subscribe(() => {
		const { value, exiting } = store.get();
		if (value === previous) return;
		const from = previous;
		previous = value;
		changed = true;
		store.set({ exiting: exitingAfter(from, value, exiting) });
		roving.check();
	});
	const hasIndicator = (value) => !!element("indicator", value)?.isConnected;
	const formElement = () => {
		const root = element(slots.group);
		if (formInternals(root)) return root;
		const { value } = store.get();
		return value === null ? void 0 : element("input", value);
	};
	const api = {
		id,
		getValue: () => store.get().value,
		isChanged: () => changed,
		setValue(value, { reason = "imperative", event } = {}) {
			const details = {
				reason,
				event
			};
			const state = store.get();
			if (isDisabled(state) || state.readOnly) return false;
			if (value !== null && props(slots.item, value)?.disabled) return false;
			const done = change("value", value, details);
			if (done && reason !== "restore") dispatchChange(formElement());
			return done;
		},
		focus: () => roving.focus(),
		form: () => formInternals(element(slots.group))?.form ?? elements(context, "input")[0]?.el?.form ?? null,
		internal: {
			check: (key, details) => api.setValue(key, details),
			reset() {
				if (keepsValueOnReset(options().value, options().defaultValue)) return;
				change("value", store.get().initial, { reason: "reset" });
			},
			restore(saved) {
				change("value", saved || null, { reason: "restore" });
			},
			setFormDisabled(formDisabled) {
				store.set({ formDisabled });
			},
			finishExit(key) {
				store.set({ exiting: store.get().exiting.filter((value) => value !== key) });
			},
			roving,
			group: () => element(slots.group),
			radio: (key) => element(slots.item, key),
			itemProps: (key) => props(slots.item, key) ?? {},
			anchor: () => (roving.items()[0] ?? elements(context, slots.item)[0])?.el,
			onKeyDown(event, el) {
				if (event.altKey || event.ctrlKey || event.metaKey) return;
				if (event.key === "Enter") {
					event.preventDefault();
					if (!event.repeat) submitImplicitly(api.form());
					return;
				}
				if (event.key === " ") {
					if (!isNativeButton(el)) event.preventDefault();
					return;
				}
				const moved = roving.keydown(event, el);
				if (moved && moved.key !== moved.from && !store.get().readOnly) api.setValue(moved.key, {
					reason: "list-navigation",
					event
				});
			}
		}
	};
	return api;
}
var radioGroupApi = radioGroupApiBody;
function itemState(state, key, props) {
	return {
		checked: state.value === key,
		disabled: !!props.disabled || isDisabled(state),
		readOnly: state.readOnly,
		required: state.required
	};
}
function itemData(state, key, props) {
	const { checked, disabled } = itemState(state, key, props);
	return {
		"data-checked": checked ? "" : void 0,
		"data-unchecked": checked ? void 0 : "",
		"data-disabled": disabled ? "" : void 0,
		"data-readonly": state.readOnly ? "" : void 0,
		"data-required": state.required ? "" : void 0
	};
}
// node_modules/@ui-sdk/core/dist/components/radio/radio-parts.js
function bindRadioGroup(el, api, store) {
	const unbind = bindInternals(el, {
		value: () => store.get().value,
		state: () => store.get().value ?? "",
		restore: api.internal.restore,
		valueMissing: () => store.get().required && store.get().value === null,
		message: () => valueMissingMessage("radio"),
		anchor: api.internal.anchor,
		focus: api.focus,
		reset: api.internal.reset,
		disabled: api.internal.setFormDisabled,
		subscribe: store.subscribe
	});
	const onClick = (event) => {
		if (event.target === el) api.focus();
	};
	let pressedLabel = null;
	const onPointerDown = (event) => {
		pressedLabel = isDisabled(store.get()) ? event.target?.closest?.("label") ?? null : null;
	};
	const onFocusIn = (event) => {
		const label = pressedLabel;
		pressedLabel = null;
		const target = event.target;
		if (label?.control === target && target !== el) target.blur();
	};
	const doc = el.ownerDocument;
	el.addEventListener("click", onClick);
	el.addEventListener("focusin", onFocusIn);
	doc.addEventListener("pointerdown", onPointerDown, true);
	const unname = nameFromLegend(el);
	return () => {
		unname();
		unbind();
		el.removeEventListener("click", onClick);
		el.removeEventListener("focusin", onFocusIn);
		doc.removeEventListener("pointerdown", onPointerDown, true);
	};
}
var radioGroupAttrs = (state) => ({
	"aria-orientation": state.orientation,
	"data-orientation": state.orientation,
	"aria-required": state.required ? "true" : void 0,
	"aria-readonly": state.readOnly ? "true" : void 0,
	"aria-disabled": isDisabled(state) ? "true" : void 0,
	"data-disabled": isDisabled(state) ? "" : void 0,
	"data-readonly": state.readOnly ? "" : void 0,
	"data-required": state.required ? "" : void 0
});
function radioSlots(slot, groupState, radioAttrs = () => ({})) {
	return {
		group: slot({
			role: "radiogroup",
			keys: { none: "Focus stays on a radio, whose keydown handles them." },
			state: groupState,
			attrs: radioGroupAttrs,
			bind: (el, { api, store }) => bindRadioGroup(el, api, store)
		}),
		item: slot({
			role: "radio",
			focus: "roving",
			keys: [
				"ArrowUp",
				"ArrowDown",
				"ArrowLeft",
				"ArrowRight",
				"Enter",
				" "
			],
			props: {
				value: "string",
				disabled: "boolean"
			},
			selects: selects({
				value: ({ key }) => [key, null],
				stop: ({ key }) => [key, null],
				exiting: []
			}),
			state: (state, { key, props }) => itemState(state, key, props),
			attrs: (state, { key, props, api }) => {
				const { checked, disabled } = itemState(state, key, props);
				return {
					type: "button",
					"aria-checked": String(checked),
					disabled: props.disabled ? "" : void 0,
					"aria-disabled": disabled ? "true" : void 0,
					tabindex: disabled ? props.disabled ? void 0 : "-1" : api.internal.roving.tabIndex(state, {
						key,
						props
					}),
					...itemData(state, key, props),
					...radioAttrs(state, key, api)
				};
			},
			press({ api, key, props }, event) {
				event?.preventDefault();
				if (props.disabled) return;
				api.internal.check(key, {
					reason: "item-press",
					event
				});
			},
			on: {
				mousedown: (event, { store, key, props }) => {
					if (itemState(store.get(), key, props).disabled) event.preventDefault();
				},
				keydown: (event, { api, el }) => api.internal.onKeyDown(event, el),
				keyup: (event, { api, el, key, props }) => {
					if (event.key === " " && !isNativeButton(el) && !props.disabled) api.internal.check(key, {
						reason: "item-press",
						event
					});
				}
			},
			bind(el, part) {
				const unregister = part.api.internal.roving.bind(el, part);
				const unname = nameFromLabels(el);
				return () => {
					unname();
					unregister();
				};
			}
		}),
		input: slot({
			props: {
				value: "string",
				disabled: "boolean"
			},
			attrs: (state, { id, key, props }) => ({
				type: "radio",
				name: state.name ?? (state.required ? id : void 0),
				value: key,
				form: state.form,
				checked: state.initial === key ? "" : void 0,
				required: state.required ? "" : void 0,
				disabled: state.disabled || props.disabled ? "" : void 0,
				"aria-hidden": "true",
				tabindex: "-1",
				style: hiddenInputStyle
			}),
			bind: (el, { api, store, key }) => bindHiddenInput(el, {
				checked: () => store.get().value === key,
				subscribe: store.subscribe,
				focus: api.focus,
				control: () => api.internal.radio(key),
				activate: (event) => {
					if (!api.internal.itemProps(key).disabled) api.internal.check(key, {
						reason: "item-press",
						event
					});
				},
				reset: api.internal.reset,
				disabled: api.internal.setFormDisabled
			})
		})
	};
}
// node_modules/@ui-sdk/core/dist/components/segmented-control/segmented-control.js
var slotNames = {
	group: "root",
	item: "item"
};
var indicatorVariables = [
	"left",
	"right",
	"top",
	"bottom",
	"width",
	"height"
];
var orientation = (options) => orientationOf(options.orientation, "horizontal");
var segmentedControl = /* @__PURE__ */ definePrimitive({
	name: "segmented-control",
	options: {
		value: "string",
		defaultValue: "string",
		onValueChange: "callback",
		disabled: "boolean",
		readOnly: "boolean",
		required: "boolean",
		name: "string",
		form: "string",
		loop: "boolean",
		orientation: "string",
		controller: "value"
	},
	state: (options) => radioGroupState(options, {
		orientation: orientation(options),
		direction: "none"
	}),
	sync: (options) => ({
		...syncRadioGroup(options),
		orientation: orientation(options)
	}),
	api: (context) => radioGroupApi(context, slotNames),
	slots: (slot) => {
		const { group, item, input } = radioSlots(slot, (state) => ({
			value: state.value,
			disabled: isDisabled(state),
			readOnly: state.readOnly,
			required: state.required,
			orientation: state.orientation ?? "horizontal"
		}));
		return {
			root: group,
			item,
			input,
			indicator: slot({
				role: "presentation",
				props: { followHover: "boolean" },
				state: (state) => ({
					value: state.value,
					orientation: state.orientation ?? "horizontal",
					direction: state.direction ?? "none"
				}),
				attrs: (state) => ({
					"data-orientation": state.orientation,
					"data-activation-direction": state.direction ?? "none"
				}),
				bind(el, part) {
					const { api, store } = part;
					let value = store.get().value;
					const rect = (key) => key === null ? void 0 : api.internal.radio(key)?.getBoundingClientRect();
					return bindIndicator({
						followHover: () => !!part.props.followHover,
						list: () => api.internal.group() ?? el.parentElement,
						active: () => {
							const { value: value2 } = store.get();
							return value2 === null ? void 0 : api.internal.radio(value2);
						},
						itemSelector: "[role=\"radio\"]",
						subscribe: (remeasure) => store.subscribe(() => {
							if (store.get().value === value) return;
							const direction = directionBetween(rect(value), rect(store.get().value), store.get().orientation ?? "horizontal");
							value = store.get().value;
							el.setAttribute("data-activation-direction", direction);
							store.set({ direction });
							remeasure();
						}),
						write(box) {
							for (const name of indicatorVariables) if (box) el.style.setProperty(`--segmented-control-indicator-${name}`, `${box[name]}px`);
							else el.style.removeProperty(`--segmented-control-indicator-${name}`);
							el.toggleAttribute("data-visible", box !== void 0);
						}
					});
				}
			})
		};
	},
	agent: {
		actions: ["setValue"],
		closed: true
	}
});
// node_modules/@ui-sdk/solid/dist/solid/segmented-control.jsx
var parts = createParts(segmentedControl, { indicator: "span" });
function SegmentedControl$1(props) {
	const field = useFieldControl();
	const rest = omit(props, "value", "defaultValue", "onValueChange", "disabled", "readOnly", "required", "name", "form", "loop", "orientation", "controller", "debug");
	return createComponent(parts.Root, merge(props, {
		get disabled() {
			return props.disabled || field?.disabled();
		},
		get name() {
			return props.name ?? field?.name();
		},
		get children() {
			return usePart(segmentedControl, "root", void 0, joinField(field, rest, "div"), "div");
		}
	}));
}
function SegmentedControlItem$1(props) {
	const item = () => ({
		value: props.value,
		disabled: props.disabled
	});
	const rest = omit(props, "value", "disabled");
	return [memo(() => {
		return usePart(segmentedControl, "item", item, rest, "button");
	}), memo(() => {
		return usePart(segmentedControl, "input", item, {}, "input");
	})];
}
var SegmentedControlIndicator = parts.Indicator;
// src/app/kit/segmented-control.tsx
var SegmentedControl = (props) => {
	const rest = omit(props, "class", "children");
	return createComponent(SegmentedControl$1, merge(rest, {
		get "class"() {
			return cn("relative isolate flex gap-0.5 rounded-lg bg-muted/50 p-0.5 text-sm data-[orientation=vertical]:flex-col data-disabled:opacity-50", props.class);
		},
		get children() {
			return [createComponent(SegmentedControlIndicator, { class: "absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) -z-10 h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-md bg-background shadow-sm ring-1 ring-foreground/10 transition-[top,left,width,height] duration-150 not-data-visible:hidden data-[activation-direction=none]:transition-none" }), memo(() => {
				return props.children;
			})];
		}
	}));
};
var SegmentedControlItem = (props) => createComponent(SegmentedControlItem$1, merge(() => {
	return omit(props, "class");
}, { get "class"() {
	return cn("flex min-w-0 flex-1 cursor-default items-center justify-center rounded-md px-2.5 py-1.5 text-center text-muted-foreground outline-none transition-colors select-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50", props.class);
} }));
export { layoutBox as a, directionBetween as i, SegmentedControlItem as n, bindIndicator as r, SegmentedControl as t };
