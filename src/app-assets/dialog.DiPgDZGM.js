import { D as isStatic, O as merge, S as useContext, _ as createUniqueId, a as Show, c as createComponent, k as omit, l as createContext } from "./solid.dev.0vK90Kku.js";
import { E as template, d as getNextElement, h as memo, l as dynamic, w as spread, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { A as shortcutSlot, Et as initialApple, K as elements, M as checkName, N as alertDialogPreset, O as bindPartShortcut, P as dialogPreset, Q as settleFlag, St as ariaKeyshortcuts, V as styleReset, W as createPopup, _ as popupDescription, at as popupTriggerAttrs, b as popupViewport, c as usePopupContainer, ct as animateOut, f as bindPopupContent, ft as registerPopupElement, gt as openAttrs, i as providesContainer, it as popupContentAttrs, k as shortcutOf, l as useControllerEntry, n as noContainer, o as resolvePopupContainer, p as bindTrigger, pt as measureScrollerEarly, r as popupPart, s as sheetViewport, st as animateIn, tt as disabledTriggerAttrs, u as useControllerTarget, ut as isTabbable, v as popupTitle, x as modalAttribute, xt as activeElement, y as popupTrigger } from "./links.sQY2NVnm.js";
import { $ as trackInput, B as renderStatic, G as usePrimitive, I as createParts, K as changeSource, L as mayHaveProp, N as cn, Nt as isDismissal, Ot as announcePending, P as cva, V as rootScope, W as usePart, at as authorOwned, bt as deriveFromOptions, dt as nextAsleep, en as watchFormDisabled, ft as onProps, gt as subscribe, ht as references, it as attrs, j as Button, jt as runAction, lt as liveAttrs, mt as propsAsleep, nt as definePrimitive, ot as awake, q as createChange, qt as isDisabled, st as firstAsleep, tt as log, ut as madeLabel, z as providePrimitive, zt as warn } from "./api.DK9Bnme3.js";
import { a as isBrowser } from "./sides.rBkmav1O.js";
import { n as trackKeyboard, t as measureViewportEarly } from "./keyboard.X5ed_1sM.js";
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
var _tmpl$$1 = /* @__PURE__ */ template(`<div>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<p>`);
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
var itemMediaVariants = cva("gap-2 group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start flex shrink-0 items-center justify-center [&_svg]:pointer-events-none", {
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
	var _el$2 = getNextElement(_tmpl$$1);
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
	var _el$3 = getNextElement(_tmpl$$1);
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
	var _el$4 = getNextElement(_tmpl$$1);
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
	var _el$5 = getNextElement(_tmpl$2$1);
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
	var _el$6 = getNextElement(_tmpl$$1);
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
dialogParts.Description;
var DialogClose = dialogParts.Close;
dialogParts.Shortcut;
// src/app/kit/dialog.tsx
var _tmpl$ = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true><path d="M18 6 6 18"></path><path d="m6 6 12 12">`);
var _tmpl$2 = /* @__PURE__ */ template(`<span class=sr-only>Close`);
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
							return [getNextElement(_tmpl$), getNextElement(_tmpl$2)];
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
export { ItemActions as a, ItemMedia as c, CollapsibleContent as d, CollapsibleTrigger as f, live as g, direct as h, Item as i, ItemTitle as l, hiddenAttrs as m, DialogContent as n, ItemContent as o, bindFindable as p, DialogTitle as r, ItemDescription as s, Dialog as t, Collapsible as u };
