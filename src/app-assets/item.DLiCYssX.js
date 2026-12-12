import { D as isStatic, O as merge, c as createComponent, k as omit } from "./solid.dev.0vK90Kku.js";
import { D as template, T as spread, b as runHydrationEvents, f as getNextElement, u as dynamic } from "./web.dev.CAipSST6.js";
import { A as createChange, B as definePrimitive, L as trackInput, W as awake, X as onProps, _ as cva, g as cn, it as deriveFromOptions, jt as isDisabled, y as createParts, zt as watchFormDisabled } from "./hugeicons.ChDgbBeh.js";
import { Z as settleFlag, ht as openAttrs, ot as animateIn, st as animateOut } from "./popup.ir6iz_ki.js";
import { t as direct } from "./live.DGPNQxvB.js";
// node_modules/@ui-sdk/core/dist/foundation/motion/panel.js
function hiddenAttrs(shown, findable) {
	return { hidden: shown ? void 0 : findable ? "until-found" : "" };
}
function bindFindable(el, panel) {
	const keep = () => {
		if (panel.shown()) return;
		const hidden = el.getAttribute("hidden");
		if (panel.findable()) {
			if (hidden !== "until-found") el.setAttribute("hidden", "until-found");
		} else if (hidden === "until-found") el.setAttribute("hidden", "");
	};
	keep();
	const observer = typeof MutationObserver === "undefined" ? void 0 : new MutationObserver(keep);
	observer?.observe(el, {
		attributes: true,
		attributeFilter: ["hidden"]
	});
	el.addEventListener("beforematch", panel.reveal);
	return Object.assign(() => {
		observer?.disconnect();
		el.removeEventListener("beforematch", panel.reveal);
	}, { check: keep });
}
function bindPanel(el, panel) {
	const cleanups = [];
	const size = (height, width = height) => panel.size(el, height, width);
	const shown = () => panel.isOpen() || panel.isExiting();
	const findable = bindFindable(el, {
		shown,
		findable: panel.isFindable,
		reveal: panel.reveal
	});
	cleanups.push(findable);
	let stop;
	const halt = () => {
		stop?.();
		stop = void 0;
	};
	const opening = () => {
		halt();
		const how = panel.opening();
		if (how !== "animate") {
			const finish = () => {
				for (const animation of el.getAnimations()) animation.finish();
			};
			if (how === "mount") {
				const frame = requestAnimationFrame(finish);
				stop = () => cancelAnimationFrame(frame);
			} else finish();
			size("auto");
			if (how === "instant") panel.settled(true);
			return;
		}
		el.removeAttribute("hidden");
		el.removeAttribute("data-closed");
		el.setAttribute("data-open", "");
		stop = animateIn(el, () => {
			stop = void 0;
			size("auto");
			panel.settled(true);
		});
		size(`${el.scrollHeight}px`, `${el.scrollWidth}px`);
	};
	const closing = () => {
		halt();
		if (el.contains(document.activeElement)) panel.trigger()?.focus({ preventScroll: true });
		if (!panel.isExiting()) {
			size("0px");
			panel.settled(false);
			return;
		}
		el.removeAttribute("data-open");
		el.setAttribute("data-closed", "");
		let left = false;
		const leave = () => {
			const style = getComputedStyle(el);
			size(style.height, style.width);
			el.offsetHeight;
			stop = animateOut(el, () => {
				left = true;
				size("0px");
				panel.exited();
				panel.settled(false);
			});
			return stop;
		};
		const exit = leave();
		if (left) return;
		const content = el.scrollHeight;
		queueMicrotask(() => {
			if (stop !== exit || el.scrollHeight === content) return;
			exit();
			size("auto");
			leave();
		});
	};
	let open = panel.isOpen();
	if (open) opening();
	else size("0px");
	cleanups.push(panel.subscribe(() => {
		findable.check();
		if (panel.isOpen() === open) return;
		open = !open;
		if (open) opening();
		else closing();
	}));
	cleanups.push(halt);
	return () => cleanups.forEach((cleanup) => cleanup());
}
function stateAndRenders(store, part) {
	return (listener) => {
		const offState = store.subscribe(listener);
		const offProps = onProps(part, listener);
		return () => {
			offState();
			offProps();
		};
	};
}
// node_modules/@ui-sdk/core/dist/foundation/disclosure/disclosure.js
function createPendingReason(none) {
	let reason = none;
	let askedAt = 0;
	return {
		set(next) {
			reason = next;
			askedAt = Date.now();
		},
		take() {
			const taken = Date.now() - askedAt < 100 ? reason : none;
			reason = none;
			return taken;
		}
	};
}
function bindTriggerElement(el) {
	if (el.tagName === "BUTTON") return;
	if (!el.hasAttribute("role")) el.setAttribute("role", "button");
	if (!el.matches("a[href]") && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
}
function triggerKeydown(event, el) {
	if (!el || el.tagName === "BUTTON" || event.target !== el) return;
	if (el.matches("a[href]") && (event.key !== " " || el.getAttribute("role") !== "button")) return;
	if (event.key !== "Enter" && event.key !== " ") return;
	event.preventDefault();
	el.click();
}
function focusPressedTrigger(el) {
	if (el && typeof document !== "undefined" && document.activeElement !== el) el.focus({ preventScroll: true });
}
// node_modules/@ui-sdk/solid/dist/solid/collapsible.jsx
var parts = createParts(/* @__PURE__ */ definePrimitive({
	name: "collapsible",
	options: {
		open: "boolean",
		defaultOpen: "boolean",
		onOpenChange: "callback",
		onOpenChangeComplete: "callback",
		disabled: "boolean",
		controller: "value"
	},
	state: (options) => ({
		open: options.defaultOpen ?? false,
		disabled: false,
		formDisabled: false,
		exiting: false,
		panel: null
	}),
	asleep: (options) => options.open === void 0 && !options.defaultOpen && !options.controller,
	sync: (options) => ({
		disabled: options.disabled ?? false,
		...options.open === void 0 ? {} : { open: options.open }
	}),
	api(context) {
		const { id, store, options, element } = context;
		const change = createChange(context);
		let openedBy;
		const reason = createPendingReason("imperative");
		deriveFromOptions(context, ["exiting"], (synced, state) => "open" in synced && synced.open !== state.open ? { exiting: !synced.open && state.panel === true } : void 0);
		let previous = store.get().open;
		store.subscribe(() => {
			const { open } = store.get();
			if (open === previous) return;
			previous = open;
			const why = reason.take();
			openedBy = open ? why : void 0;
			store.set({ exiting: !open && store.get().panel === true });
		});
		function setOpen(open, { reason: why = "imperative", event } = {}) {
			if (store.get().open === open) return false;
			reason.set(why);
			const changed = change("open", open, {
				reason: why,
				event
			});
			if (!changed) reason.take();
			return changed;
		}
		return {
			id,
			options,
			isOpen: () => store.get().open,
			setOpen,
			open: (cause) => setOpen(true, cause),
			close: (cause) => setOpen(false, cause),
			toggle: (cause) => setOpen(!store.get().open, cause),
			focus: () => element("trigger")?.focus(),
			internal: {
				triggerElement: () => element("trigger"),
				opening: () => openedBy === void 0 ? "mount" : openedBy === "find-in-page" ? "instant" : "animate",
				registerPanel() {
					store.set({ panel: true });
					return () => store.set({
						panel: false,
						exiting: false
					});
				},
				exited: () => store.set({ exiting: false }),
				settled(open) {
					openedBy = void 0;
					options().onOpenChangeComplete?.(open);
				}
			}
		};
	},
	slots: (slot) => ({
		root: slot({
			state: (state) => ({
				open: state.open,
				disabled: isDisabled(state)
			}),
			attrs: (state) => ({
				...openAttrs(state.open),
				"data-disabled": isDisabled(state) ? "" : void 0
			}),
			asleep(el, { store }) {
				trackInput();
				return watchFormDisabled(el, store);
			}
		}),
		trigger: slot({
			state: (state) => ({
				open: state.open,
				disabled: isDisabled(state)
			}),
			attrs: (state, { id }) => ({
				id: `${id}-trigger`,
				type: "button",
				"aria-expanded": String(state.open),
				"aria-controls": state.panel ?? state.open ? `${id}-panel` : void 0,
				"aria-disabled": isDisabled(state) ? "true" : void 0,
				...openAttrs(state.open),
				"data-disabled": isDisabled(state) ? "" : void 0
			}),
			direct: direct(["aria-controls"]),
			press({ api, el, store }, event) {
				if (isDisabled(store.get())) {
					event?.preventDefault();
					return;
				}
				focusPressedTrigger(el);
				api.toggle({
					reason: "trigger-press",
					event
				});
			},
			on: { keydown: (event, { el }) => triggerKeydown(event, el) },
			asleep(el) {
				trackInput();
				return bindTriggerElement(el);
			},
			bind(_el, { store }) {
				settleFlag(store, "panel");
			}
		}),
		panel: slot({
			props: {
				keepMounted: "boolean",
				hiddenUntilFound: "boolean"
			},
			present: (state, { props }) => state.open || state.exiting || !!props.keepMounted || !!props.hiddenUntilFound,
			state: (state) => ({
				open: state.open,
				disabled: isDisabled(state)
			}),
			attrs: (state, { id, props }) => ({
				id: `${id}-panel`,
				...hiddenAttrs(state.open || state.exiting, !!props.hiddenUntilFound),
				...openAttrs(state.open),
				"data-disabled": isDisabled(state) ? "" : void 0
			}),
			asleep(_el, part) {
				awake(part);
			},
			bind(el, part) {
				const { api, store } = part;
				const unregister = api.internal.registerPanel();
				const unbind = bindPanel(el, {
					size(el2, height, width) {
						el2.style.setProperty("--collapsible-panel-height", height);
						el2.style.setProperty("--collapsible-panel-width", width);
					},
					isOpen: () => store.get().open,
					isExiting: () => store.get().exiting,
					isFindable: () => !!part.props.hiddenUntilFound,
					opening: api.internal.opening,
					reveal: (event) => api.open({
						reason: "find-in-page",
						event
					}),
					trigger: api.internal.triggerElement,
					subscribe: stateAndRenders(store, part),
					settled: api.internal.settled,
					exited: api.internal.exited
				});
				return () => {
					unbind();
					unregister();
				};
			}
		})
	}),
	agent: {
		actions: ["setOpen"],
		reveals: true
	}
}), {
	root: "div",
	trigger: "button",
	panel: "div"
});
var Collapsible$1 = parts.Root;
var CollapsibleTrigger$1 = parts.Trigger;
var CollapsiblePanel = parts.Panel;
// src/app/kit/collapsible.tsx
var Collapsible = (props) => createComponent(Collapsible$1, merge(props, { get "class"() {
	return props.class;
} }));
var CollapsibleTrigger = (props) => {
	const others = omit(props, "class", "children");
	return createComponent(CollapsibleTrigger$1, merge({ get "class"() {
		return props.class;
	} }, others, { get children() {
		return props.children;
	} }));
};
var CollapsibleContent = (props) => {
	const others = omit(props, "class", "children");
	return createComponent(CollapsiblePanel, merge({ get "class"() {
		return props.class;
	} }, others, { get children() {
		return props.children;
	} }));
};
// src/app/kit/item.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div>`);
var _tmpl$2 = /* @__PURE__ */ template(`<p>`);
var itemVariants = cva("group/item rounded-lg border text-sm [a]:hover:bg-muted flex w-full flex-wrap items-center transition-colors duration-100 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [a]:transition-colors", {
	variants: {
		variant: {
			default: "border-transparent",
			outline: "border-border",
			muted: "border-transparent bg-muted/50"
		},
		size: {
			default: "gap-2.5 px-3 py-2.5",
			sm: "gap-2.5 px-3 py-2.5",
			xs: "gap-2 px-2.5 py-2 in-data-[slot=menu-content]:p-0"
		}
	},
	defaultVariants: {
		variant: "default",
		size: "default"
	}
});
var Item = (rawProps) => {
	const local = merge({
		as: "div",
		variant: "default",
		size: "default"
	}, rawProps);
	const others = omit(rawProps, "as", "class", "variant", "size");
	const Comp = dynamic(() => local.as ?? "div", { static: isStatic(rawProps, "as") });
	return createComponent(Comp, merge({
		get "class"() {
			return cn(itemVariants({
				variant: local.variant,
				size: local.size
			}), local.class);
		},
		get "data-size"() {
			return local.size;
		},
		"data-slot": "item",
		get "data-variant"() {
			return local.variant;
		}
	}, others));
};
var itemMediaVariants = cva("gap-2 in-[[data-slot=item]:has([data-slot=item-description])]:translate-y-0.5 in-[[data-slot=item]:has([data-slot=item-description])]:self-start flex shrink-0 items-center justify-center [&_svg]:pointer-events-none", {
	variants: { variant: {
		default: "bg-transparent",
		icon: "[&_svg:not([class*='size-'])]:size-4",
		image: "size-10 overflow-hidden rounded-sm group-data-[size=sm]/item:size-8 group-data-[size=xs]/item:size-6 [&_img]:size-full [&_img]:object-cover"
	} },
	defaultVariants: { variant: "default" }
});
var ItemMedia = (rawProps) => {
	const local = merge({ variant: "default" }, rawProps);
	const others = omit(rawProps, "class", "variant");
	var _el$2 = getNextElement(_tmpl$);
	spread(_el$2, [{
		get "class"() {
			return cn(itemMediaVariants({ variant: local.variant }), local.class);
		},
		"data-slot": "item-media",
		get "data-variant"() {
			return local.variant;
		}
	}, others], false);
	runHydrationEvents();
	return _el$2;
};
var ItemContent = (props) => (() => {
	var _el$3 = getNextElement(_tmpl$);
	spread(_el$3, [
		{ "data-slot": "item-content" },
		props,
		{ get "class"() {
			return cn("gap-1 group-data-[size=xs]/item:gap-0 flex flex-1 flex-col [&+[data-slot=item-content]]:flex-none", props.class);
		} }
	], false);
	runHydrationEvents();
	return _el$3;
})();
var ItemTitle = (props) => (() => {
	var _el$4 = getNextElement(_tmpl$);
	spread(_el$4, [
		{ "data-slot": "item-title" },
		props,
		{ get "class"() {
			return cn("gap-2 text-sm leading-snug font-medium underline-offset-4 line-clamp-1 flex w-fit items-center", props.class);
		} }
	], false);
	runHydrationEvents();
	return _el$4;
})();
var ItemDescription = (props) => (() => {
	var _el$5 = getNextElement(_tmpl$2);
	spread(_el$5, [
		{ "data-slot": "item-description" },
		props,
		{ get "class"() {
			return cn("text-left text-sm leading-normal text-muted-foreground group-data-[size=xs]/item:text-xs line-clamp-2 font-normal [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary", props.class);
		} }
	], false);
	runHydrationEvents();
	return _el$5;
})();
var ItemActions = (props) => (() => {
	var _el$6 = getNextElement(_tmpl$);
	spread(_el$6, [
		{ "data-slot": "item-actions" },
		props,
		{ get "class"() {
			return cn("gap-2 flex items-center", props.class);
		} }
	], false);
	runHydrationEvents();
	return _el$6;
})();
export { ItemMedia as a, CollapsibleContent as c, hiddenAttrs as d, ItemDescription as i, CollapsibleTrigger as l, ItemActions as n, ItemTitle as o, ItemContent as r, Collapsible as s, Item as t, bindFindable as u };
