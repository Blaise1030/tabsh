import { D as template, T as spread, b as runHydrationEvents, f as getNextElement } from "./web.dev.CAipSST6.js";
import { g as cn } from "./hugeicons.ChDgbBeh.js";
// src/app/kit/kbd.tsx
var _tmpl$ = /* @__PURE__ */ template(`<kbd>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span>`);
var Kbd = (props) => (() => {
	var _el$ = getNextElement(_tmpl$);
	spread(_el$, [
		{ "data-slot": "kbd" },
		props,
		{ get "class"() {
			return cn("h-5 w-fit min-w-5 gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background in-data-[slot=tooltip-content]:dark:bg-background/10 [&_svg:not([class*='size-'])]:size-3 pointer-events-none inline-flex items-center justify-center select-none", props.class);
		} }
	], false);
	runHydrationEvents();
	return _el$;
})();
var KbdGroup = (props) => (() => {
	var _el$2 = getNextElement(_tmpl$2);
	spread(_el$2, [
		{ "data-slot": "kbd-group" },
		props,
		{ get "class"() {
			return cn("gap-1 inline-flex items-center", props.class);
		} }
	], false);
	runHydrationEvents();
	return _el$2;
})();
export { KbdGroup as n, Kbd as t };
