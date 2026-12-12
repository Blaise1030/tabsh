import { D as template, f as getNextElement, g as memo } from "./web.dev.CAipSST6.js";
import { O as merge, S as useContext, _ as createUniqueId, a as Show, c as createComponent, k as omit, l as createContext } from "./solid.dev.0vK90Kku.js";
import { B as styleReset, C as bindPartShortcut, D as checkName, Et as initialApple, G as elements, O as alertDialogPreset, St as ariaKeyshortcuts, T as shortcutSlot, U as createPopup, Z as settleFlag, _ as popupTitle, a as resolvePopupContainer, b as modalAttribute, c as useControllerEntry, d as bindPopupContent, dt as registerPopupElement, et as disabledTriggerAttrs, f as bindTrigger, ft as measureScrollerEarly, g as popupDescription, ht as openAttrs, it as popupTriggerAttrs, k as dialogPreset, l as useControllerTarget, lt as isTabbable, n as popupPart, o as sheetViewport, r as providesContainer, rt as popupContentAttrs, s as usePopupContainer, t as noContainer, v as popupTrigger, w as shortcutOf, xt as activeElement, y as popupViewport } from "./popup.ir6iz_ki.js";
import { B as definePrimitive, C as renderStatic, Ct as warn, D as usePart, G as firstAsleep, L as trackInput, O as usePrimitive, Q as propsAsleep, S as providePrimitive, W as awake, X as onProps, Y as nextAsleep, _t as isDismissal, b as mayHaveProp, ft as announcePending, g as cn, ht as runAction, k as changeSource, m as Button, n as hugeicons, t as buildSvg, w as rootScope, y as createParts, z as log } from "./hugeicons.ChDgbBeh.js";
import { n as trackKeyboard, t as measureViewportEarly } from "./keyboard.X5ed_1sM.js";
import { a as isBrowser } from "./sides.rBkmav1O.js";
// node_modules/@ui-sdk/core/dist/components/dialog/dialog-api.js
var dialogLayers = /* @__PURE__ */ new WeakMap();
var contents = /* @__PURE__ */ new WeakSet();
function ownsKey(el, event) {
	for (let node = event.target; node; node = node.parentElement) if (contents.has(node)) return node === el;
	return false;
}
var closesWhilePending = [
	"imperative",
	"action",
	"parent-close"
];
function dialogRefusal(reason, policy) {
	const dismissal = isDismissal(reason);
	if (!(policy.pending && !closesWhilePending.includes(reason) || dismissal && (!policy.dismissible || reason === "outside-press" && !policy.outsidePress))) return;
	return dismissal && !(reason === "outside-press" && policy.beside) ? "attempt" : "silent";
}
function resolveElements(list) {
	if (!list || !isBrowser) return [];
	if (typeof list === "function") return list();
	return list.flatMap((item) => typeof item === "string" ? Array.from(document.querySelectorAll(item)) : [item]);
}
function dialogApiBody(context, alert, extra = {}) {
	const { store, element } = context;
	const options = context.options;
	announcePending(context, () => store.get().pending !== null);
	const modal = () => store.get().modal;
	let session = 0;
	const closesOnOutsidePress = () => !alert && (options().closeOnOutsidePress ?? modal() !== false);
	let parent;
	const children = /* @__PURE__ */ new Set();
	function restack() {
		const stack = children.size ? Math.max(...[...children].map((child) => child.stack() + 1)) : 0;
		if (stack === store.get().stack) return;
		store.set({ stack });
		parent?.add(nesting);
	}
	const nesting = {
		close: (reason) => control.hide({ reason }),
		stack: () => store.get().stack,
		add(child) {
			children.add(child);
			restack();
		},
		remove(child) {
			children.delete(child);
			restack();
		}
	};
	const popup = createPopup(context, {
		preset: extra.preset ?? alertDialogPreset,
		role: alert ? "alertdialog" : "dialog",
		rules: (core) => ({
			persistent: () => resolveElements(options().persistentElements),
			takesEscape: () => modal() !== false || !!core.popup.element()?.contains(activeElement()),
			onEscape(event) {
				core.control.hide({
					reason: "escape-key",
					event
				});
			},
			onShow(layer) {
				dialogLayers.set(layer, nesting);
				parent = void 0;
				for (let up = layer.parent; up && !parent; up = up.parent) parent = dialogLayers.get(up);
				parent?.add(nesting);
				store.set({ nested: !!parent });
				const cleanup = extra.onShow?.(layer);
				return () => {
					cleanup?.();
					dialogLayers.delete(layer);
				};
			},
			onOpenChange(open) {
				extra.onOpenChange?.(open);
				if (open) {
					if (isBrowser) {
						const doc = core.triggerElement()?.ownerDocument ?? document;
						if (modal() === true) measureScrollerEarly(doc);
						measureViewportEarly(doc.defaultView);
					}
					return;
				}
				session++;
				store.set({ pending: null });
				for (const child of [...children]) child.close("parent-close");
				parent?.remove(nesting);
				parent = void 0;
			},
			open(_, open) {
				store.set({ errors: {} });
				open();
			},
			refusal: (reason) => dialogRefusal(reason, {
				dismissible: options().dismissible !== false,
				outsidePress: closesOnOutsidePress(),
				pending: store.get().pending !== null,
				beside: modal() !== true && !alert
			}),
			refused: (reason) => extra.onRefuse?.(reason),
			dismiss(reason, details) {
				if (!extra.intercept?.(reason, details.event)) core.control.hide({
					reason,
					...details
				});
			},
			preferredFocus() {
				const auto = core.popup.element()?.querySelector("[autofocus], [data-autofocus]");
				if (auto && isTabbable(auto)) return auto;
				if (alert) return elements(context, "close").find(({ el }) => isTabbable(el))?.el;
			},
			bind: extra.bind
		})
	});
	const { control } = popup.internal;
	function closePress(key, props, event) {
		if (!store.get().open || store.get().pending !== null) return;
		const action = props.action;
		if (!action) return control.hide({
			reason: "close-press",
			event,
			returnValue: props.value
		});
		const { [key]: _, ...errors } = store.get().errors;
		store.set({ errors });
		const source = changeSource("action", event);
		let waited = false;
		const started = session;
		runAction((details) => action(event, details), source, {
			pending(pending) {
				if (started !== session) return;
				waited = true;
				store.set({ pending: pending ? key : null });
				log(context, "pending", pending, {
					reason: "action",
					source
				});
			},
			done() {
				if (started !== session) return;
				control.hide({
					reason: "action",
					event: waited ? void 0 : event,
					returnValue: props.value
				});
			},
			failed: (error) => {
				if (started !== session) return;
				store.set({ errors: {
					...store.get().errors,
					[key]: error
				} });
				log(context, "error", error, {
					reason: "action",
					source
				});
			}
		});
	}
	function shortcutPress(key, event) {
		const props = context.props("trigger", key) ?? {};
		if (props.disabled) return;
		if (store.get().open) return control.hide({
			reason: "shortcut",
			event
		});
		control.show({
			event,
			by: "keyboard",
			reason: "shortcut",
			trigger: key,
			payload: props.payload
		});
	}
	return {
		...popup,
		internal: Object.assign(popup.internal, {
			options,
			show: control.show,
			hide: control.hide,
			takeOver: control.takeOver,
			alert,
			initialFocus: () => {
				const { press, popup: layer, contentProps, rules } = popup.internal;
				return press.initialFocus(layer.element(), contentProps().initialFocus, rules?.preferredFocus);
			},
			chosenFocus: () => (popup.internal.contentProps().initialFocus ?? "auto") !== "auto",
			closePress,
			shortcutPress,
			shortcutOf: (el) => shortcutOf(context, "trigger", el, { beside: true }),
			backdropElement: () => element("backdrop")
		})
	};
}
var dialogApi = dialogApiBody;
// node_modules/@ui-sdk/core/dist/components/dialog/dialog-parts.js
function dialogSlots(slot, { name, alert = false }) {
	const trigger = popupTrigger(slot);
	return {
		trigger: slot({
			props: {
				id: "id",
				disabled: "boolean",
				focusableWhenDisabled: "boolean",
				payload: "value",
				shortcut: "string"
			},
			state: trigger.state,
			attrs: (state, part) => ({
				...popupTriggerAttrs(state, part.id, "dialog", part.key, state.trigger === null ? firstAsleep(part, "trigger") ?? part.api.internal.firstTrigger() : void 0),
				"aria-haspopup": "dialog",
				type: "button",
				...disabledTriggerAttrs(part.props),
				...state.modal === true && { "aria-expanded": void 0 },
				"aria-keyshortcuts": part.props.shortcut ? ariaKeyshortcuts(part.props.shortcut, state.apple) : void 0
			}),
			on: { keydown: trigger.on.keydown },
			press: trigger.press,
			asleep(el, part) {
				const { key, id, store } = part;
				checkName(el, "The trigger", {
					component: name,
					id
				});
				styleReset.prepareClient(name, "content");
				trackInput();
				const unbind = bindTrigger(store, key, (leaving) => nextAsleep(part, "trigger", leaving));
				if (store.get().trigger === key && !el.hasAttribute("id")) el.id = `${id}-trigger`;
				const offShortcut = bindPartShortcut(() => part.props.shortcut, (event) => awake(part).internal.shortcutPress(key, event), { layer: el }, (listener) => onProps(part, listener), store);
				return () => {
					offShortcut();
					unbind();
				};
			}
		}),
		backdrop: slot({
			state: (state) => ({
				open: state.open,
				nested: state.nested,
				nestedOpen: state.stack > 0
			}),
			present: (state, part) => state.mounted || !!(propsAsleep(part, "content") ?? part.api.internal.contentProps()).keepMounted,
			role: "presentation",
			attrs: (state) => ({
				hidden: state.mounted ? void 0 : "",
				...openAttrs(state.open),
				"data-nested": state.nested ? "" : void 0,
				"data-nested-open": state.stack > 0 ? "" : void 0
			}),
			bind(el, { api }) {
				api.internal.preset.resetStyles?.bind(el);
				return api.internal.popup.backdrop(el);
			}
		}),
		content: slot({
			props: {
				container: "value",
				initialFocus: "string",
				finalFocus: "string",
				keepMounted: "boolean",
				inline: "boolean"
			},
			connect: registerPopupElement,
			role: alert ? "alertdialog" : "dialog",
			state: (state) => ({
				open: state.open,
				modal: state.modal,
				nested: state.nested,
				nestedOpen: state.stack > 0,
				stack: state.stack,
				payload: state.payload,
				pending: state.pending !== null,
				presentation: state.presentation
			}),
			present: (state, { props }) => state.mounted || !!props.keepMounted,
			attrs: (state, { id, api }) => ({
				...popupContentAttrs(state, id),
				...api.internal.triggerName?.contentAttrs(state, id),
				"aria-describedby": state.described ? `${id}-description` : void 0,
				"data-nested": state.nested ? "" : void 0,
				"data-nested-open": state.stack > 0 ? "" : void 0,
				"data-presentation": api.internal.presentation && state.presentation
			}),
			on: { keydown(event, { api, el }) {
				if (ownsKey(el, event)) api.internal.popup.keydown(event);
			} },
			bind(el, { api, store, id, key }) {
				const stack = () => el.style.setProperty("--dialog-stack", String(store.get().stack));
				stack();
				const offStack = store.subscribe(stack);
				if (el.parentElement?.closest("form")) warn("The content renders inside a form, so its fields belong to that form and Enter in one can submit it. Pass `container` to render it elsewhere.", {
					component: name,
					id
				});
				contents.add(el);
				const unbind = bindPopupContent(el, api.internal, key);
				settleFlag(store, "titled");
				const offKeyboard = store.get().presentation === "sheet" ? void 0 : trackKeyboard(el);
				return () => {
					offStack();
					offKeyboard?.();
					unbind();
					contents.delete(el);
					el.style.removeProperty("--dialog-stack");
				};
			}
		}),
		title: popupTitle(slot),
		description: popupDescription(slot),
		close: slot({
			props: {
				id: "id",
				value: "string",
				action: "action"
			},
			state: (state, { key }) => ({
				pending: state.pending === key,
				error: state.errors[key]
			}),
			attrs: (state, { key }) => {
				const blocked = state.pending !== null && state.pending !== key;
				return {
					type: "button",
					"data-pending": state.pending === key ? "" : void 0,
					"aria-busy": state.pending === key ? "true" : void 0,
					"aria-disabled": state.pending !== null ? "true" : void 0,
					"data-disabled": blocked ? "" : void 0
				};
			},
			press: ({ api, key, props }, event) => api.internal.closePress(key, props, event)
		}),
		shortcut: shortcutSlot(slot, (_state, el, part) => el && part && shortcutOf(part, "trigger", el, { beside: true }))
	};
}
// node_modules/@ui-sdk/core/dist/components/dialog/dialog-primitive.js
function defineDialog(name, alert, options, extension) {
	return definePrimitive({
		name,
		options: {
			container: "value",
			open: "boolean",
			defaultOpen: "boolean",
			onOpenChangeComplete: "callback",
			dismissible: "boolean",
			onDismissAttempt: "callback",
			persistentElements: "list",
			pendingAnnouncement: "string",
			...options
		},
		state: (options2) => ({
			open: options2.defaultOpen ?? false,
			mounted: options2.open ?? options2.defaultOpen ?? false,
			titled: null,
			described: false,
			trigger: null,
			payload: void 0,
			modal: true,
			nested: false,
			stack: 0,
			pending: null,
			errors: {},
			apple: initialApple(),
			presentation: "dialog"
		}),
		asleep: (options2) => options2.open === void 0 && !options2.defaultOpen && !options2.controller && !options2.presentation,
		sync: (options2) => ({
			...options2.open !== void 0 && { open: options2.open },
			modal: alert ? true : options2.modal ?? true
		}),
		api: (context) => dialogApi(context, alert, extension?.rules(context.store, context.options)),
		slots: (slot) => ({
			...dialogSlots(slot, {
				name,
				alert
			}),
			...extension?.slots(slot)
		}),
		agent: { actions: ["setOpen"] }
	});
}
// node_modules/@ui-sdk/core/dist/components/dialog/dialog.js
var dialog = /* @__PURE__ */ defineDialog("dialog", false, {
	onOpenChange: "callback",
	onPayloadChange: "callback",
	modal: modalAttribute,
	closeOnOutsidePress: "boolean",
	presentation: "string",
	controller: "value"
}, {
	rules() {
		let sheet;
		return {
			preset: dialogPreset,
			bind: () => ({ onSheet: (next) => sheet = next }),
			onRefuse: () => sheet?.nudge()
		};
	},
	slots: (slot) => ({ viewport: popupViewport(slot) })
});
// node_modules/@ui-sdk/solid/dist/solid/dialog-parts.jsx
var TriggerContext = createContext(null);
function createDialogParts(primitive, name, viewport) {
	const parts = createParts(primitive, {
		title: "h2",
		description: "p",
		close: "button"
	});
	const Context = createContext(null);
	const ContainerContext = createContext(noContainer);
	function useDialog() {
		const context = useContext(Context);
		if (!context) throw new Error(`${name} parts must be used inside <${name}>.`);
		return context;
	}
	const Root = rootScope(function Root2(props) {
		const options = omit(props, "children", "container");
		const dialog = usePrimitive(primitive, () => options);
		if (mayHaveProp(props, "controller")) useControllerEntry(() => props.controller, dialog);
		const hasContainer = providesContainer(props, ContainerContext);
		return providePrimitive(dialog, () => createComponent(Context, {
			value: dialog,
			get children() {
				return hasContainer ? createComponent(ContainerContext, {
					value: () => props.container,
					get children() {
						return props.children;
					}
				}) : props.children;
			}
		}));
	});
	function Trigger(props) {
		const nearest = useContext(Context);
		const rest = omit(props, "disabled", "focusableWhenDisabled", "payload", "shortcut", "controller");
		const triggerProps = (id) => () => ({
			id,
			disabled: props.disabled,
			focusableWhenDisabled: props.focusableWhenDisabled,
			payload: props.payload,
			shortcut: props.shortcut
		});
		if (nearest && !mayHaveProp(props, "controller") && !mayHaveProp(props, "shortcut")) return usePart(nearest, "trigger", triggerProps(createUniqueId()), rest, "button");
		const dialog = useControllerTarget(() => props.controller, nearest);
		return createComponent(TriggerContext, {
			value: {
				shortcut: () => props.shortcut,
				dialog
			},
			get children() {
				return createComponent(Show, {
					get when() {
						return dialog();
					},
					keyed: true,
					get fallback() {
						return renderStatic("button", () => ({
							attrs: {},
							state: {
								open: false,
								disabled: !!props.disabled
							}
						}), merge(rest, {
							type: "button",
							get disabled() {
								return props.disabled && !props.focusableWhenDisabled;
							},
							get "aria-disabled"() {
								return props.disabled && props.focusableWhenDisabled || void 0;
							}
						}));
					},
					children: (dialog2) => usePart(dialog2, "trigger", triggerProps(createUniqueId()), rest, "button")
				});
			}
		});
	}
	function Backdrop(props) {
		const target = usePopupContainer(useContext(ContainerContext));
		return popupPart(useDialog(), "backdrop", () => ({}), props, target);
	}
	function Content(props) {
		const target = resolvePopupContainer(props, useContext(ContainerContext));
		const content = () => ({
			initialFocus: props.initialFocus,
			finalFocus: props.finalFocus,
			keepMounted: props.keepMounted,
			inline: props.inline
		});
		const rest = omit(props, "initialFocus", "finalFocus", "keepMounted", "inline", "container");
		return popupPart(useDialog(), "content", content, rest, target, viewport, () => props.inline);
	}
	function Shortcut(props) {
		const trigger = useContext(TriggerContext);
		const context = useContext(Context);
		if (!context && !trigger) throw new Error(`${name} parts must be used inside <${name}>.`);
		const dialog = () => context ?? trigger?.dialog();
		const shortcut = () => ({ shortcut: props.shortcut ?? trigger?.shortcut() });
		const rest = merge(omit(props, "shortcut"), { get children() {
			return props.children ?? ((state) => state.text);
		} });
		return createComponent(Show, {
			get when() {
				return dialog();
			},
			keyed: true,
			children: (dialog2) => usePart(dialog2, "shortcut", shortcut, rest, "span")
		});
	}
	return {
		Root,
		Trigger,
		Backdrop,
		Content,
		Title: parts.Title,
		Description: parts.Description,
		Close: parts.Close,
		Shortcut
	};
}
// node_modules/@ui-sdk/solid/dist/solid/dialog.jsx
var dialogParts = createDialogParts(dialog, "Dialog", sheetViewport);
function Dialog$1(props) {
	return createComponent(dialogParts.Root, props);
}
var DialogBackdrop = dialogParts.Backdrop;
var DialogContent$1 = dialogParts.Content;
var DialogTitle$1 = dialogParts.Title;
var DialogDescription$1 = dialogParts.Description;
var DialogClose = dialogParts.Close;
dialogParts.Shortcut;
// src/app/kit/dialog.tsx
var _tmpl$ = /* @__PURE__ */ template(`<span class=sr-only>Close`);
var Dialog = (props) => createComponent(Dialog$1, props);
var DialogOverlay = (props) => createComponent(DialogBackdrop, merge(props, { get "class"() {
	return cn("bg-black/10 duration-100 data-ending-style:animate-out data-ending-style:fade-out-0 data-ending-style:fill-mode-forwards supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 fixed inset-0 isolate z-50", props.class);
} }));
var DialogContent = (props) => {
	const others = omit(props, "children", "showCloseButton");
	return [createComponent(DialogOverlay, {}), createComponent(DialogContent$1, merge(others, {
		get "class"() {
			return cn("grid max-w-[calc(100%-2rem)] gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 data-ending-style:animate-out data-ending-style:fade-out-0 data-ending-style:fill-mode-forwards data-ending-style:zoom-out-95 sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 fixed top-1/2 left-1/2 z-50 w-full -translate-x-1/2 -translate-y-1/2 outline-none", props.class);
		},
		get children() {
			return [memo(() => {
				return props.children;
			}), createComponent(Show, {
				get when() {
					return props.showCloseButton !== false;
				},
				get children() {
					return createComponent(DialogClose, {
						render: (partProps) => createComponent(Button, merge(partProps, {
							variant: "ghost",
							size: "icon-sm"
						})),
						class: "absolute top-2 right-2",
						get children() {
							return [memo(() => {
								return buildSvg(hugeicons.close, { hidden: true });
							}), getNextElement(_tmpl$)];
						}
					});
				}
			})];
		}
	}))];
};
var DialogTitle = (props) => createComponent(DialogTitle$1, merge(props, { get "class"() {
	return cn("text-base leading-none font-medium", props.class);
} }));
var DialogDescription = (props) => createComponent(DialogDescription$1, merge(props, { get "class"() {
	return cn("text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground", props.class);
} }));
export { DialogTitle as i, DialogContent as n, DialogDescription as r, Dialog as t };
