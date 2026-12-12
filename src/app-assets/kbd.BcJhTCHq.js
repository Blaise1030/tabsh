import { E as template, d as getNextElement, w as spread, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { E as cn } from "./icons.DGhlbJwI.js";
// src/app/kit/kbd.tsx
var _tmpl$ = /* @__PURE__ */ template(`<kbd>`);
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
export { Kbd as t };
