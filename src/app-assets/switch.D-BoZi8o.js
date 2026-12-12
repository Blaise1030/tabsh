import { O as merge, c as createComponent, k as omit } from "./solid.dev.0vK90Kku.js";
import { E as template, d as getNextElement, h as memo, w as spread, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { B as createChange, Bt as hiddenInputStyle, E as cn, Ft as bindHiddenInput, Gt as submitImplicitly, It as bindInternals, L as usePart, P as rootScope, R as usePrimitive, Rt as dispatchChange, Vt as isDisabled, X as definePrimitive, Zt as keepsValueOnReset, k as createParts, qt as valueMissingMessage, zt as formInternals } from "./icons.DKeXDLar.js";
import { gt as checkedAttrs } from "./links.DCAV-IYA.js";
import { d as useFieldControl, u as joinField } from "./mic-button.CbJX7H70.js";
// node_modules/@ui-sdk/core/dist/foundation/forms/toggle-control.js
function toggleState(options) {
	const checked = options.checked ?? options.defaultChecked ?? false;
	return {
		checked,
		initial: checked,
		disabled: !!options.disabled,
		readOnly: !!options.readOnly,
		required: !!options.required,
		name: options.name,
		value: options.value ?? "on",
		form: options.form,
		formDisabled: false
	};
}
function syncToggle(options) {
	return {
		disabled: !!options.disabled,
		readOnly: !!options.readOnly,
		required: !!options.required,
		name: options.name,
		value: options.value ?? "on",
		form: options.form,
		...options.defaultChecked === void 0 ? {} : { initial: options.defaultChecked },
		...options.checked === void 0 ? {} : { checked: options.checked }
	};
}
function toggleControl({ store, element, options }, change, group) {
	const formElement = () => {
		const root = element("root");
		return formInternals(root) ? root : element("input");
	};
	const formOwner = () => {
		const root = element("root");
		return formInternals(root)?.form ?? element("input")?.form ?? group?.owner()?.formOwner();
	};
	function write(checked, details) {
		const owner = group?.owner();
		return group && owner ? group.write(owner, checked, details) : change("checked", checked, details);
	}
	function setState(checked, { reason = "imperative", event } = {}) {
		const state = store.get();
		if (isDisabled(state) || state.readOnly) return false;
		return commit(checked, {
			reason,
			event
		});
	}
	function commit(checked, details) {
		const done = write(checked, details);
		if (done && details.reason !== "restore") dispatchChange(formElement());
		return done;
	}
	return {
		getChecked: () => store.get().checked,
		setChecked: (checked, details) => setState(checked, details),
		toggle(details = {}) {
			return setState(store.get().checked !== true, details);
		},
		focus: () => element("root")?.focus(),
		form: formOwner,
		internal: {
			write: (checked) => commit(checked, { reason: "imperative" }),
			restore(saved) {
				write(saved === "indeterminate" ? "indeterminate" : saved === "true", { reason: "restore" });
			},
			reset() {
				if (group?.owner() || keepsValueOnReset(options().checked, options().defaultChecked)) return;
				change("checked", store.get().initial, { reason: "reset" });
			},
			setFormDisabled(formDisabled) {
				store.set({ formDisabled });
			},
			root: () => element("root")
		}
	};
}
var isNativeButton = (el) => el instanceof HTMLButtonElement;
var switchState = (state) => ({
	checked: state.checked === true,
	disabled: isDisabled(state),
	readOnly: state.readOnly,
	required: state.required
});
var toggleDataAttrs = (state) => ({
	...checkedAttrs(state.checked),
	"data-disabled": isDisabled(state) ? "" : void 0,
	"data-readonly": state.readOnly ? "" : void 0,
	"data-required": state.required ? "" : void 0
});
function toggleSlots(role, slot, publicState) {
	return {
		root: slot({
			...role === "checkbox" ? { role: "checkbox" } : { role: "switch" },
			focus: "tab-stop",
			state: publicState,
			attrs: (state) => ({
				type: "button",
				"aria-checked": state.checked === "indeterminate" ? "mixed" : String(state.checked),
				"aria-readonly": state.readOnly ? "true" : void 0,
				"aria-required": state.required ? "true" : void 0,
				"aria-disabled": isDisabled(state) ? "true" : void 0,
				disabled: state.disabled ? "" : void 0,
				tabindex: isDisabled(state) ? void 0 : "0",
				...toggleDataAttrs(state)
			}),
			press: ({ api }, event) => {
				event?.preventDefault();
				api.toggle({
					reason: "press",
					event
				});
			},
			on: {
				keydown: (event, { api, el }) => {
					if (event.key === "Enter") {
						event.preventDefault();
						if (!event.repeat) submitImplicitly(api.form());
					} else if (event.key === " " && !isNativeButton(el)) event.preventDefault();
				},
				keyup: (event, { api, el }) => {
					if (event.key === " " && !isNativeButton(el)) api.toggle({
						reason: "press",
						event
					});
				}
			},
			bind: (el, { api, store }) => bindInternals(el, {
				value: () => store.get().checked === true && store.get().name !== void 0 ? store.get().value : null,
				state: () => String(store.get().checked),
				restore: api.internal.restore,
				valueMissing: () => store.get().required && store.get().checked !== true,
				message: () => valueMissingMessage("checkbox"),
				reset: api.internal.reset,
				disabled: api.internal.setFormDisabled,
				subscribe: store.subscribe
			})
		}),
		input: slot({
			attrs: (state) => ({
				type: "checkbox",
				name: state.name,
				value: state.value,
				form: state.form,
				checked: state.initial === true ? "" : void 0,
				required: state.required ? "" : void 0,
				disabled: state.disabled ? "" : void 0,
				"aria-hidden": "true",
				tabindex: "-1",
				style: hiddenInputStyle
			}),
			bind: (el, { api, store }) => bindHiddenInput(el, {
				checked: () => store.get().checked === true,
				indeterminate: () => store.get().checked === "indeterminate",
				subscribe: store.subscribe,
				focus: api.focus,
				control: api.internal.root,
				activate: (event) => api.toggle({
					reason: "press",
					event
				}),
				reset: api.internal.reset,
				disabled: api.internal.setFormDisabled
			})
		})
	};
}
// node_modules/@ui-sdk/core/dist/components/switch/switch.js
var switchPrimitive = /* @__PURE__ */ definePrimitive({
	name: "switch",
	options: {
		checked: "boolean",
		defaultChecked: "boolean",
		onCheckedChange: "callback",
		disabled: "boolean",
		readOnly: "boolean",
		required: "boolean",
		name: "string",
		value: "string",
		form: "string",
		controller: "value"
	},
	state: (options) => toggleState(options),
	controlled: ["checked"],
	sync: syncToggle,
	api: (context) => toggleControl(context, createChange(context)),
	slots: (slot) => ({
		...toggleSlots("switch", slot, switchState),
		thumb: slot({
			state: switchState,
			attrs: (state) => toggleDataAttrs(state)
		})
	}),
	agent: { actions: ["setChecked"] }
});
// node_modules/@ui-sdk/solid/dist/solid/switch.jsx
var _tmpl$ = /* @__PURE__ */ template(`<input>`);
var parts = createParts(switchPrimitive, { thumb: "span" });
var Switch$1 = /* @__PURE__ */ rootScope(function Switch2(props) {
	const field = useFieldControl();
	const control = usePrimitive(switchPrimitive, () => ({
		checked: props.checked,
		defaultChecked: props.defaultChecked,
		onCheckedChange: props.onCheckedChange,
		disabled: props.disabled || field?.disabled(),
		readOnly: props.readOnly,
		required: props.required,
		name: props.name ?? field?.name(),
		value: props.value,
		form: props.form,
		controller: props.controller,
		debug: props.debug
	}));
	const rest = omit(props, "checked", "defaultChecked", "onCheckedChange", "disabled", "readOnly", "required", "name", "value", "form", "controller", "debug");
	const input = control.slot("input");
	return [memo(() => {
		return usePart(control, "root", void 0, joinField(field, rest, "button"), "button");
	}), (() => {
		var _el$ = getNextElement(_tmpl$);
		spread(_el$, input, false);
		runHydrationEvents();
		return _el$;
	})()];
});
var SwitchThumb = parts.Thumb;
// src/app/kit/switch.tsx
var Switch = (props) => {
	const rest = omit(props, "class", "children", "size");
	return createComponent(Switch$1, merge(rest, {
		get "data-size"() {
			return props.size ?? "default";
		},
		get "class"() {
			return cn("shrink-0 rounded-full border border-transparent in-[[data-slot=field-label]:has(:focus-visible)]:border-transparent in-[[data-slot=field-label]:has(:focus-visible)]:ring-0 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 peer group/switch relative inline-flex items-center justify-start p-0 transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50", props.class);
		},
		get children() {
			return createComponent(SwitchThumb, { get "class"() {
				return cn("rounded-full bg-background group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:ltr:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:ltr:translate-x-[calc(100%-2px)] group-data-[size=default]/switch:data-checked:rtl:-translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:rtl:-translate-x-[calc(100%-2px)] dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:ltr:translate-x-0 group-data-[size=sm]/switch:data-unchecked:ltr:translate-x-0 group-data-[size=default]/switch:data-unchecked:rtl:-translate-x-0 group-data-[size=sm]/switch:data-unchecked:rtl:-translate-x-0 dark:data-unchecked:bg-foreground pointer-events-none block rounded-[inherit] ring-0 transition-transform");
			} });
		}
	}));
};
export { Switch as t };
