import { E as template, d as getNextElement, w as spread, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { N as cn, P as cva, j as Button } from "./api.DK9Bnme3.js";
import { O as merge, c as createComponent, k as omit } from "./solid.dev.0vK90Kku.js";
import { t as Textarea } from "./textarea.Br6dhKlO.js";
// src/app/kit/input-group.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div>`);
var InputGroup = (props) => (() => {
	var _el$ = getNextElement(_tmpl$);
	spread(_el$, [
		{
			"data-slot": "input-group",
			role: "group"
		},
		props,
		{ get "class"() {
			return cn("h-8 rounded-lg border border-input transition-colors in-data-[slot=combobox-content]:focus-within:border-inherit in-data-[slot=combobox-content]:focus-within:ring-0 has-disabled:bg-input/50 has-disabled:opacity-50 has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive/20 has-[[data-ui=input-group-control]:focus-visible]:border-ring has-[[data-ui=input-group-control]:focus-visible]:ring-3 has-[[data-ui=input-group-control]:focus-visible]:ring-ring/50 has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col dark:bg-input/30 dark:has-disabled:bg-input/80 dark:has-[[data-slot][aria-invalid=true]]:ring-destructive/40 has-[>[data-align=block-end]]:[&>input]:pt-3 has-[>[data-align=block-start]]:[&>input]:pb-3 has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5 group/input-group relative flex w-full min-w-0 items-center outline-none has-[>textarea]:h-auto", props.class);
		} }
	], false);
	runHydrationEvents();
	return _el$;
})();
var inputGroupAddonVariants = cva("h-auto gap-2 py-1.5 text-sm font-medium text-muted-foreground group-data-[disabled=true]/input-group:opacity-50 [&>kbd]:rounded-[calc(var(--radius)-5px)] [&>svg:not([class*='size-'])]:size-4 flex cursor-text items-center justify-center select-none", {
	variants: { align: {
		"inline-start": "pl-2 has-[>button]:ml-[-0.3rem] has-[>kbd]:ml-[-0.15rem] order-first",
		"inline-end": "pr-2 has-[>button]:mr-[-0.3rem] has-[>kbd]:mr-[-0.15rem] order-last",
		"block-start": "px-2.5 pt-2 group-has-[>input]/input-group:pt-2 [.border-b]:pb-2 order-first w-full justify-start",
		"block-end": "px-2.5 pb-2 group-has-[>input]/input-group:pb-2 [.border-t]:pt-2 order-last w-full justify-start"
	} },
	defaultVariants: { align: "inline-start" }
});
var handleInputGroupAddonClick = (event) => {
	if (event.target.closest("button")) return;
	event.currentTarget.parentElement?.querySelector("input")?.focus();
};
var InputGroupAddon = (props) => {
	const others = omit(props, "class", "align");
	const align = () => props.align ?? "inline-start";
	var _el$2 = getNextElement(_tmpl$);
	spread(_el$2, [{
		role: "group",
		"data-slot": "input-group-addon",
		get "data-align"() {
			return align();
		},
		get "class"() {
			return cn(inputGroupAddonVariants({ align: align() }), props.class);
		},
		onClick: handleInputGroupAddonClick
	}, others], false);
	runHydrationEvents();
	return _el$2;
};
var inputGroupButtonVariants = cva("gap-2 text-sm flex items-center shadow-none", {
	variants: { size: {
		xs: "h-6 gap-1 rounded-[calc(var(--radius)-3px)] px-1.5 [&>svg:not([class*='size-'])]:size-3.5",
		sm: "",
		"icon-xs": "size-6 rounded-[calc(var(--radius)-3px)] p-0 has-[>svg]:p-0",
		"icon-sm": "size-8 p-0 has-[>svg]:p-0"
	} },
	defaultVariants: { size: "xs" }
});
var InputGroupButton = (props) => {
	const others = omit(props, "class", "type", "variant", "size");
	const size = () => props.size ?? "xs";
	const variant = () => props.variant ?? "ghost";
	const type = () => props.type ?? "button";
	return createComponent(Button, merge({
		get type() {
			return type();
		},
		get "data-size"() {
			return size();
		},
		get variant() {
			return variant();
		},
		get "class"() {
			return cn(inputGroupButtonVariants({ size: size() }), props.class);
		}
	}, others));
};
var InputGroupTextarea = (props) => createComponent(Textarea, merge({
	"data-slot": "input-group-control",
	"data-ui": "input-group-control"
}, props, { get "class"() {
	return cn("rounded-none border-0 bg-transparent py-2 shadow-none ring-0 focus-visible:ring-0 disabled:bg-transparent aria-invalid:ring-0 dark:bg-transparent dark:disabled:bg-transparent flex-1 resize-none", props.class);
} }));
export { InputGroupTextarea as i, InputGroupAddon as n, InputGroupButton as r, InputGroup as t };
