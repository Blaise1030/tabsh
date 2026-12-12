import { J as untrack, O as merge, c as createComponent, k as omit } from "./solid.dev.0vK90Kku.js";
import { A as createChange, B as definePrimitive, Bt as afterReset, D as usePart, Ht as pageDocument, O as usePrimitive, Rt as watchFieldsets, Ut as watchValue, Wt as writeValue, g as cn, j as inputSource, w as rootScope, y as createParts } from "./hugeicons.ChDgbBeh.js";
import { r as on, t as isComposing } from "./events.Dp1GUFqR.js";
import { n as useFieldControl, t as joinField } from "./field-context.DOyDIkcu.js";
// node_modules/@ui-sdk/core/dist/foundation/forms/text-field.js
var textFields = /* @__PURE__ */ new WeakMap();
var initialText = (options) => {
	const value = options.value ?? options.defaultValue ?? "";
	return {
		value,
		filled: value !== ""
	};
};
var syncText = (options) => options.value === void 0 ? {} : {
	value: options.value,
	filled: options.value !== ""
};
function textFieldApi({ store, options, element }, change, slot) {
	const control = () => element(slot);
	const isControlled = () => options().value !== void 0;
	let writing = false;
	const read = (value) => store.set({
		value,
		filled: value !== ""
	});
	function write(value, reason, event) {
		const el = control();
		if (el?.type === "file" && value !== "") return false;
		if (!change("value", value, {
			reason,
			event
		})) return false;
		if (!isControlled()) read(value);
		if (!el || el.value === value) return true;
		writing = true;
		writeValue(el, value, { asUser: true });
		writing = false;
		return true;
	}
	function typed(el, event) {
		if (writing) return;
		const previous = store.get().value;
		const next = el.value;
		if (next === previous) return;
		if (change("value", next, {
			reason: "input-change",
			event
		})) {
			if (!isControlled()) read(next);
			return;
		}
		if (event.isComposing) return;
		const { selectionStart } = el;
		el.value = previous;
		if (selectionStart !== null) {
			const caret = Math.max(0, selectionStart - (next.length - previous.length));
			el.setSelectionRange(caret, caret);
		}
	}
	const api = {
		getValue: () => store.get().value,
		setValue: (value, { reason = "imperative", event } = {}) => write(value, reason, event),
		clear: ({ reason = "imperative", event } = {}) => write("", reason, event),
		focus: () => control()?.focus(),
		internal: {
			control,
			clearPress: (event) => write("", "clear-press", event),
			bind(el) {
				textFields.set(el, api);
				if (!isControlled()) {
					if (el.value === "" && el.defaultValue === "") writeValue(el, store.get().value);
					read(el.value);
				}
				const cleanups = [
					watchValue(el, (source) => {
						if (source === "write" && !isControlled()) read(el.value);
					}),
					on(el, "input", (event) => typed(el, event)),
					on(el, "compositionend", (event) => typed(el, event)),
					on(pageDocument(el), "reset", (event) => {
						if (event.target !== el.form) return;
						afterReset(event, () => {
							const target = options().defaultValue ?? el.value;
							const show = (value) => {
								if (el.value !== value) el.value = value;
							};
							if (target === store.get().value) {
								show(target);
								return;
							}
							if (!change("value", target, { reason: "reset" })) show(store.get().value);
							else if (!isControlled()) {
								show(target);
								read(target);
							}
						});
					}, { capture: true })
				];
				return () => {
					textFields.delete(el);
					cleanups.forEach((cleanup) => cleanup());
				};
			}
		}
	};
	return api;
}
function focusFromSurroundings(event, container, field) {
	const target = event?.target;
	if (!(target instanceof Element) || !target.isConnected || !container || !field) return;
	const interactive = target.closest("button, a[href], input, textarea, select, label, [tabindex]");
	if (interactive && container.contains(interactive)) return;
	field.focus();
}
// node_modules/@ui-sdk/core/dist/components/input/input.js
function textState(state, props) {
	return {
		filled: state.filled,
		disabled: !!props.disabled,
		readOnly: !!props.readOnly,
		required: !!props.required
	};
}
function textAttrs(state, props) {
	return {
		"data-filled": state.filled ? "" : void 0,
		"data-disabled": props.disabled ? "" : void 0,
		"data-readonly": props.readOnly ? "" : void 0,
		"data-required": props.required ? "" : void 0
	};
}
var input = /* @__PURE__ */ definePrimitive({
	name: "input",
	options: {
		value: "string",
		defaultValue: "string",
		onValueChange: "callback",
		controller: "value"
	},
	state: (options) => initialText(options),
	live: ["value"],
	sync: syncText,
	api: (context) => textFieldApi(context, createChange(context), "root"),
	slots: (slot) => ({ root: slot({
		props: {
			disabled: "boolean",
			readOnly: "boolean",
			required: "boolean"
		},
		state: (state, { props }) => textState(state, props),
		attrs: (state, { props }) => textAttrs(state, props),
		bind: (el, { api }) => api.internal.bind(el)
	}) }),
	agent: { actions: ["setValue", "clear"] }
});
var fieldSelector = "input:not([type=\"hidden\"]), textarea";
function groupAttrs(state) {
	return {
		"data-filled": state.filled ? "" : void 0,
		"data-disabled": state.disabled ? "" : void 0,
		"data-readonly": state.readOnly ? "" : void 0
	};
}
var inputGroup = /* @__PURE__ */ definePrimitive({
	name: "input",
	state: (_options) => ({
		filled: false,
		disabled: false,
		readOnly: false
	}),
	api: ({ store, element }) => {
		inputSource();
		const control = () => element("group")?.querySelector(fieldSelector) ?? void 0;
		function clear(event) {
			const el = control();
			if (!el || store.get().disabled || store.get().readOnly) return;
			const field = textFields.get(el);
			if (field) field.internal.clearPress(event);
			else writeValue(el, "", { asUser: true });
			el.focus();
		}
		return {
			control,
			clear,
			internal: {
				update: (state) => store.set(state),
				escapeKey(event) {
					const { filled, disabled, readOnly } = store.get();
					if (event.key !== "Escape" || event.defaultPrevented || isComposing(event) || event.target !== control() || !element("clear") || !filled || disabled || readOnly) return;
					event.preventDefault();
					clear(event);
				}
			}
		};
	},
	slots: (slot) => ({
		group: slot({
			state: (state) => state,
			attrs: (state) => groupAttrs(state),
			press: ({ api, el }, event) => focusFromSurroundings(event, el, api.control()),
			on: { keydown: (event, { api }) => api.internal.escapeKey(event) },
			bind: (el, { store, api }) => {
				let field;
				let fieldsetDisabled = false;
				let cleanups = [];
				let active = true;
				const update = () => {
					if (!field) return;
					store.set({
						filled: field.value !== "",
						disabled: field.disabled || fieldsetDisabled,
						readOnly: field.readOnly
					});
				};
				const find = () => {
					if (!active) return;
					const next = api.control();
					if (next === field) return;
					cleanups.forEach((cleanup) => cleanup());
					cleanups = [];
					field = next;
					if (!field) return;
					const observer = new MutationObserver(update);
					observer.observe(field, { attributeFilter: ["disabled", "readonly"] });
					cleanups = [
						watchValue(field, update),
						watchFieldsets(field, (disabled) => {
							fieldsetDisabled = disabled;
							update();
						}),
						() => observer.disconnect()
					];
					update();
				};
				find();
				queueMicrotask(find);
				const children = new MutationObserver(find);
				children.observe(el, {
					childList: true,
					subtree: true
				});
				return () => {
					active = false;
					children.disconnect();
					cleanups.forEach((cleanup) => cleanup());
				};
			}
		}),
		clear: slot({
			present: (state) => state.filled && !state.disabled && !state.readOnly,
			state: (state) => state,
			attrs: (state) => ({
				type: "button",
				...groupAttrs(state)
			}),
			press: ({ api }, event) => api.clear(event)
		})
	}),
	agent: { shown: () => false }
});
// node_modules/@ui-sdk/solid/dist/solid/text-control.jsx
var isSet = (value) => value !== void 0 && value !== null && value !== false;
function controlProps(props, field) {
	return () => ({
		disabled: isSet(props.disabled) || !!field?.disabled(),
		readOnly: isSet(props.readonly),
		required: isSet(props.required)
	});
}
function valueProps(value, defaultValue) {
	return () => {
		return value() === void 0 ? { defaultValue: defaultValue() } : { value: value() };
	};
}
function keepControlled(value, control, onValueChange) {
	return (next, details) => {
		onValueChange()?.(next, details);
		if (details.canceled || details.event?.isComposing) return;
		queueMicrotask(() => {
			const el = control();
			const kept = untrack(value);
			if (el && kept !== void 0 && el.value !== kept) el.value = kept;
		});
	};
}
function elementProps(props, field, value, defaultValue) {
	return merge(props, { get name() {
		return props.name ?? field?.name();
	} }, valueProps(value, defaultValue));
}
// node_modules/@ui-sdk/solid/dist/solid/input.jsx
var groupParts = createParts(inputGroup, { clear: "button" });
var Input$1 = /* @__PURE__ */ rootScope(function Input2(props) {
	const field = useFieldControl();
	const keep = keepControlled(() => props.value, () => input$1.api.internal.control(), () => props.onValueChange);
	const input$1 = usePrimitive(input, () => ({
		value: props.value,
		defaultValue: props.defaultValue,
		onValueChange: keep,
		controller: props.controller,
		debug: props.debug
	}));
	const element = elementProps(omit(props, "value", "defaultValue", "onValueChange", "controller", "debug"), field, () => props.value, () => props.defaultValue);
	return usePart(input$1, "root", controlProps(props, field), joinField(field, element, "input"), "input");
});
groupParts.Clear;
// src/app/kit/input.tsx
var inputClass = "h-8 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors file:h-6 file:text-sm file:font-medium focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-input/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50";
var Input = (props) => createComponent(Input$1, merge(props, { get "class"() {
	return cn(inputClass, props.class);
} }));
export { inputClass as n, Input as t };
