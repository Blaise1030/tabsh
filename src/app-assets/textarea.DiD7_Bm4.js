import { D as template, T as spread, b as runHydrationEvents, f as getNextElement } from "./web.dev.CAipSST6.js";
import { k as omit } from "./solid.dev.0vK90Kku.js";
import { g as cn } from "./hugeicons.ChDgbBeh.js";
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
export { Textarea as t };
