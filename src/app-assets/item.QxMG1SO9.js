import { D as isStatic, O as merge, c as createComponent, k as omit } from "./solid.dev.0vK90Kku.js";
import { E as template, d as getNextElement, l as dynamic, w as spread, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { $ as authorOwned, B as createChange, D as cva, E as cn, Q as attrs, Vt as isDisabled, X as definePrimitive, Yt as watchFormDisabled, et as awake, it as madeLabel, k as createParts, lt as references, mt as deriveFromOptions, ot as onProps, q as trackInput, rt as liveAttrs, ut as subscribe } from "./icons.DKeXDLar.js";
import { et as settleFlag, lt as animateIn, ut as animateOut, vt as openAttrs } from "./links.DCAV-IYA.js";
// node_modules/@ui-sdk/core/dist/foundation/kernel/live.js
function live(read) {
	return {
		read,
		/**
		* Writes the attributes to `el` now and on every change the part hears.
		* Returns the cleanup, which removes them again.
		*/
		attach(part, el) {
			const channel = `live:${part.id}`;
			const write = () => applyAttrs(el, liveAttrs(part), channel);
			write();
			const unsubscribe = subscribe(part, write);
			return () => {
				unsubscribe();
				applyAttrs(el, {}, channel);
			};
		}
	};
}
function direct(names) {
	const written = /* @__PURE__ */ new WeakMap();
	return {
		names,
		/** Keeps the attributes current on `el` on every change the part hears. Returns the cleanup. */
		attach: (part, el) => {
			let last = attrs(part);
			let own = written.get(el);
			if (own) {
				for (const [name, value] of own) if (last[name] === void 0 && el.getAttribute(name) === value) el.removeAttribute(name);
				own.clear();
			}
			const sync = (values) => {
				for (let index = 0; index < names.length; index++) {
					const name = names[index];
					const value = values[name];
					if (value === void 0) {
						if (last[name] !== void 0 && el.getAttribute(name) === last[name]) el.removeAttribute(name);
						continue;
					}
					const current = el.getAttribute(name);
					if (current === value) continue;
					if (authorOwned.has(name) && current !== null && current !== last[name]) continue;
					el.setAttribute(name, value);
					if (!own) written.set(el, own = /* @__PURE__ */ new Map());
					own.set(name, value);
				}
				last = values;
			};
			sync(last);
			return subscribe(part, () => sync(attrs(part)));
		}
	};
}
var applied = /* @__PURE__ */ new WeakMap();
var found = /* @__PURE__ */ new WeakMap();
var writing;
function applyAttrs(el, attrs2, channel = "render") {
	writeAttrs(el, attrs2, channel, false);
}
function writeAttrs(el, attrs2, channel, release) {
	const outer = writing;
	writing = el;
	try {
		writeChannel(el, attrs2, channel, release);
	} finally {
		writing = outer;
	}
}
function writeChannel(el, attrs2, channel, release) {
	const channels = applied.get(el);
	if (!channels && !release) {
		writeFirst(el, attrs2, channel);
		return;
	}
	writeAgain(el, attrs2, channel, release, channels);
}
function writeFirst(el, attrs2, channel) {
	const written = /* @__PURE__ */ new Map();
	if (attrs2.style !== void 0) for (const [property, value] of styleDeclarations(attrs2.style)) {
		written.set(`style:${property}`, value);
		if (el.style.getPropertyValue(property) !== value) el.style.setProperty(property, value);
	}
	for (const [name, value] of Object.entries(attrs2)) {
		if (value === void 0 || name === "style") continue;
		const current = el.getAttribute(name);
		if (name === "id" && keepsId(current, {}, channel)) continue;
		if (current !== null && current !== value && authorOwned.has(name) && !(name === "aria-labelledby" && madeLabel(current))) continue;
		written.set(name, value);
		if (current !== null) keepFound(el, channel, name, current);
		if (current === value) continue;
		if (name === "value" && isTextField(el) && el.value !== value) el.value = value;
		el.setAttribute(name, value);
	}
	applied.set(el, { [channel]: written });
}
function writeAgain(el, attrs2, channel, release, channels) {
	const previous = channels?.[channel];
	let hasDefined = false;
	let hasAuthorOwned = false;
	for (const name in attrs2) if (attrs2[name] !== void 0) {
		hasDefined = true;
		if (authorOwned.has(name)) hasAuthorOwned = true;
	}
	if (!previous && !hasDefined) {
		if (release) delete found.get(el)?.[channel];
		return;
	}
	if (!channels) applied.set(el, channels = {});
	const written = /* @__PURE__ */ new Map();
	const styles = attrs2.style === void 0 ? void 0 : styleDeclarations(attrs2.style);
	if (styles) for (let index = 0; index < styles.length; index++) written.set(`style:${styles[index][0]}`, styles[index][1]);
	for (const name in attrs2) {
		const value = attrs2[name];
		if (value !== void 0 && name !== "style") written.set(name, value);
	}
	const id = written.has("id") || previous?.has("id") ? el.getAttribute("id") : null;
	const keeps = keepsId(id, channels, channel);
	if (keeps) written.delete("id");
	if (!hasAuthorOwned && previous) {
		for (const name of previous.keys()) if (authorOwned.has(name)) {
			hasAuthorOwned = true;
			break;
		}
	}
	let authors;
	let read;
	if (hasAuthorOwned) {
		authors = /* @__PURE__ */ new Set();
		read = /* @__PURE__ */ new Map();
		const checkAuthor = (name) => {
			if (!authorOwned.has(name) || read.has(name)) return;
			const current = el.getAttribute(name);
			read.set(name, current);
			if (current === null || current === written.get(name) || name === "aria-labelledby" && madeLabel(current)) return;
			for (const key in channels) if (channels[key].get(name) === current) return;
			authors.add(name);
		};
		for (const name of written.keys()) checkAuthor(name);
		if (previous) for (const name of previous.keys()) checkAuthor(name);
		for (const name of authors) written.delete(name);
	}
	if (previous) for (const name of previous.keys()) {
		if (written.has(name) || authors?.has(name) || name === "id" && keeps) continue;
		if (name.startsWith("style:")) {
			el.style.removeProperty(name.slice(6));
			continue;
		}
		if (!release) {
			el.removeAttribute(name);
			keepFound(el, channel, name, null);
			continue;
		}
		const current = el.getAttribute(name);
		if (current !== previous.get(name)) continue;
		const original = found.get(el)?.[channel]?.get(name);
		if (original === void 0) el.removeAttribute(name);
		else if (current !== original) el.setAttribute(name, original);
	}
	if (styles) for (let index = 0; index < styles.length; index++) {
		const [property, value] = styles[index];
		if (el.style.getPropertyValue(property) !== value) el.style.setProperty(property, value);
	}
	for (const name in attrs2) {
		const value = attrs2[name];
		if (value === void 0 || !written.has(name)) continue;
		const current = name === "id" ? id : read?.has(name) ? read.get(name) : el.getAttribute(name);
		if (current !== (previous?.get(name) ?? null)) keepFound(el, channel, name, current);
		if (current === value) continue;
		if (name === "value" && isTextField(el) && el.value !== value) el.value = value;
		el.setAttribute(name, value);
	}
	if (written.size) channels[channel] = written;
	else delete channels[channel];
	if (release) delete found.get(el)?.[channel];
}
function keepFound(el, channel, name, value) {
	const kept = value == null || name === "id" ? void 0 : references.includes(name) ? authoredIds(value) : value;
	if (kept === void 0) {
		found.get(el)?.[channel]?.delete(name);
		return;
	}
	let channels = found.get(el);
	if (!channels) found.set(el, channels = {});
	(channels[channel] ??= /* @__PURE__ */ new Map()).set(name, kept);
}
var authoredIds = (ids) => ids.split(/\s+/).filter((id) => id && !id.startsWith("ui-sdk-")).join(" ") || void 0;
function keepsId(id, channels, channel) {
	if (id === null || id === channels[channel]?.get("id")) return false;
	if (!id.startsWith("ui-sdk-")) return true;
	for (const key in channels) if (channels[key].get("id") === id) return true;
	return false;
}
var isTextField = (el) => el.localName === "textarea" || el.localName === "input" && el.type !== "file";
function styleDeclarations(css) {
	const declarations = [];
	for (const declaration of css.split(";")) {
		const index = declaration.indexOf(":");
		if (index > 0) declarations.push([declaration.slice(0, index).trim(), declaration.slice(index + 1).trim()]);
	}
	return declarations;
}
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
export { ItemMedia as a, CollapsibleContent as c, hiddenAttrs as d, direct as f, ItemDescription as i, CollapsibleTrigger as l, ItemActions as n, ItemTitle as o, live as p, ItemContent as r, Collapsible as s, Item as t, bindFindable as u };
