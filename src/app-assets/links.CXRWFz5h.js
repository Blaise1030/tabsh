import { D as isStatic, O as merge, c as createComponent, k as omit } from "./solid.dev.0vK90Kku.js";
import { u as dynamic } from "./web.dev.CAipSST6.js";
import { _ as cva, g as cn } from "./hugeicons.ChDgbBeh.js";
// src/app/kit/badge.tsx
var badgeVariants = cva("group/badge h-5 gap-1 rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium transition-all has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&>svg]:size-3! inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none", {
	variants: { variant: {
		default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
		secondary: "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
		destructive: "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
		outline: "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
		ghost: "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
		link: "text-primary underline-offset-4 hover:underline"
	} },
	defaultVariants: { variant: "default" }
});
var Badge = (props) => {
	const others = omit(props, "class", "as", "variant");
	const Comp = dynamic(() => props.as ?? "span", { static: isStatic(props, "as") });
	return createComponent(Comp, merge({
		get "class"() {
			return cn(badgeVariants({ variant: props.variant }), props.class);
		},
		"data-slot": "badge",
		get "data-variant"() {
			return props.variant;
		}
	}, others));
};
// src/app/links/links.ts
var URL_RE = /https?:\/\/[^\s<>"'`]+/g;
var PATH_RE = /([\w.~@+/-]+)((?::(\d+)(?::(\d+))?)?)/g;
var CLOSERS = {
	")": "(",
	"]": "[",
	"}": "{"
};
var OPENERS = {
	"(": ")",
	"[": "]",
	"{": "}"
};
function trimUrl(url) {
	const balance = {
		")": 0,
		"]": 0,
		"}": 0
	};
	for (const ch of url) if (ch in CLOSERS) balance[ch]++;
	else if (ch in OPENERS) balance[OPENERS[ch]]--;
	let end = url.length;
	while (end > 0) {
		const last = url[end - 1];
		if (".,;:!?".includes(last)) {
			end--;
			continue;
		}
		if (last in CLOSERS && balance[last] > 0) {
			balance[last]--;
			end--;
			continue;
		}
		break;
	}
	return url.slice(0, end);
}
function acceptPath(base) {
	if (base.startsWith("//")) return false;
	if (base.includes("/")) return !/^\/+$/.test(base) && /[A-Za-z]/.test(base);
	const m = /^([A-Za-z][\w.-]*)\.([\w-]{1,8})$/.exec(base);
	if (!m || !/[A-Za-z]/.test(m[2])) return false;
	return !base.split(".").every((seg) => seg.length === 1);
}
function findLinks(text) {
	const out = [];
	for (const m of text.matchAll(URL_RE)) {
		const url = trimUrl(m[0]);
		if (/^https?:\/\/./.test(url)) out.push({
			kind: "url",
			start: m.index,
			end: m.index + url.length,
			text: url
		});
	}
	const urlSpans = [...text.matchAll(URL_RE)].map((m) => [m.index, m.index + m[0].length]);
	for (const m of text.matchAll(PATH_RE)) {
		const start = m.index;
		const suffix = m[2];
		let base = m[1];
		if (!suffix) base = base.replace(/\.+$/, "");
		const end = start + base.length + suffix.length;
		if (urlSpans.some(([a, b]) => start < b && end > a)) continue;
		if (!acceptPath(base)) continue;
		const f = {
			kind: "path",
			start,
			end,
			text: base
		};
		if (m[3] !== void 0) f.line = Number(m[3]);
		if (m[4] !== void 0) f.col = Number(m[4]);
		out.push(f);
	}
	return out.sort((a, b) => a.start - b.start);
}
export { Badge as n, badgeVariants as r, findLinks as t };
