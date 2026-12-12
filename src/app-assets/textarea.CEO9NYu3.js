import { k as omit } from "./solid.dev.0vK90Kku.js";
import { E as template, d as getNextElement, w as spread, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { E as cn } from "./icons.DKeXDLar.js";
import { d as writeStyle } from "./events.Dp1GUFqR.js";
import { A as checkName } from "./links.DCAV-IYA.js";
// node_modules/@ui-sdk/core/dist/foundation/lists/item-icon.js
var marks = /* @__PURE__ */ new WeakMap();
function mark(el, attribute) {
	let counts = marks.get(el);
	if (!counts) marks.set(el, counts = {});
	counts[attribute] = (counts[attribute] ?? 0) + 1;
	if (counts[attribute] === 1) el.setAttribute(attribute, "");
	return () => {
		counts[attribute]--;
		if (counts[attribute] === 0) el.removeAttribute(attribute);
	};
}
var mirrorRule = "@layer ui-sdk{:where([data-mirror][aria-hidden]){display:inline-block}:where([data-mirror][aria-hidden]:dir(rtl)){scale:-1 1}}";
function addMirrorRule(doc) {
	writeStyle(doc, "ui-sdk-mirror", mirrorRule);
}
function placeIcon(el, placement, subscribe, found) {
	let unmarkItem;
	let unmarkList;
	let unsubscribe;
	let active = true;
	const place = () => {
		const item = el.parentElement?.closest(placement.item);
		if (!item) return false;
		if (!unmarkItem) {
			unmarkItem = mark(item, "data-has-icon");
			found(item);
		}
		if (!placement.list) return true;
		const list = item.parentElement?.closest(placement.list);
		if (list) unmarkList = mark(list, "data-has-icons");
		return !!list;
	};
	const placeOnChange = () => {
		if (!place()) return;
		unsubscribe?.();
		unsubscribe = void 0;
	};
	if (!place()) queueMicrotask(() => {
		if (active && !place()) unsubscribe = subscribe(placeOnChange);
	});
	return () => {
		active = false;
		unsubscribe?.();
		unmarkItem?.();
		unmarkList?.();
	};
}
function itemIconPart(placement) {
	return {
		props: {
			mirror: "boolean",
			id: "id",
			item: {
				kind: "string",
				from: "item.value"
			}
		},
		state: (state, { props }) => ({ mirror: !!props.mirror }),
		attrs: (state, { props }) => ({
			"aria-hidden": "true",
			"data-mirror": props.mirror ? "" : void 0
		}),
		bind(el, { api, props, id, store }) {
			addMirrorRule(el.ownerDocument);
			const found = (item) => queueMicrotask(() => {
				if (item.isConnected) checkName(item, "An item with only an icon", {
					component: placement.component,
					id
				});
			});
			const other = placement.subscribe?.(api);
			const subscribe = (listener) => {
				const offs = [store.subscribe(listener), other?.(listener)];
				return () => offs.forEach((off) => off?.());
			};
			const unplace = placeIcon(el, placement, subscribe, found);
			const unregister = placement.register?.(el, {
				api,
				props
			});
			return () => {
				unplace();
				unregister?.();
			};
		}
	};
}
var optionIcon = {
	item: "[role=\"option\"]",
	list: "[role=\"listbox\"]"
};
// src/app/kit/textarea.tsx
var _tmpl$ = /* @__PURE__ */ template(`<textarea>`);
var Textarea = (props) => {
	const others = omit(props, "class", "rows");
	var _el$ = getNextElement(_tmpl$);
	spread(_el$, [{
		"data-slot": "textarea",
		get "class"() {
			return cn("rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-input/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 flex min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50", props.rows == null && "field-sizing-content", props.class);
		},
		get rows() {
			return props.rows;
		}
	}, others], false);
	runHydrationEvents();
	return _el$;
};
export { itemIconPart as n, optionIcon as r, Textarea as t };
