import { C as setProperty, D as template, E as style, O as heldRead, S as setAttribute, _ as readShallow, b as runHydrationEvents, c as className, d as effect, f as getNextElement, g as memo, h as insert, l as delegateEvents, p as getNextMarker, r as Portal, s as claimElement, t as Dynamic, v as ref, w as setStyleProperty, x as scope } from "./web.dev.CAipSST6.js";
import { A as onCleanup, J as untrack, O as merge, S as useContext, U as getOwner, V as flush, _ as createUniqueId, a as Show, c as createComponent, d as createMemo, j as onSettled, k as omit, l as createContext, n as For, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { A as prMark, C as dropOrder, D as foldersOf, E as folderName, F as rowLine2, I as shortPath, L as showAgentIcons, M as projectOf, O as group, R as since, S as displayTitle, T as foldedStatuses, V as PR_BADGE, _ as DEFAULT_COMMAND, a as Popover, b as asStatus, c as PopoverTrigger, f as focusAgentSurface, g as COLUMNS, i as modalOpen, j as projectInitials, o as PopoverContent, q as STATUS_NAMES, v as SETUP_PROMPT, w as focusRegions, x as boardPrBadges, y as STATUSES, z as tagsInUse } from "./mic-button.BIbYRuUm.js";
import { n as api } from "./client.Cm1aOBo6.js";
import { A as openTab, Bt as PAGE, Dt as nextLayout, F as sendSize, Gt as setMotion, I as sessionList, Jt as clipBox, Kt as setStatus, Mt as matchesKey, S as isChatCard, St as saveSetting, T as newSession, U as store, Wt as moveCard, Xt as seen, Yt as planMove, Z as syncTerminalVisibility, _t as current, a as cardMenuOpen, at as orderTabs, c as refocus, i as cardEl, k as onScreen, pt as tagBadge, qt as canStart, r as STATUS_GLYPH, s as openCardMenu, tn as tagColor, vt as keyHint, xt as onSaved } from "./card-menu.DrtW5Ol5.js";
import { B as definePrimitive, C as renderStatic, D as usePart, L as trackInput, O as usePrimitive, S as providePrimitive, Y as nextAsleep, f as onPlace, g as cn, h as buttonVariants, m as Button, o as go, s as here, w as rootScope, y as createParts } from "./hugeicons.ChDgbBeh.js";
import { c as CollapsibleContent, l as CollapsibleTrigger, s as Collapsible, t as Item } from "./item.DLiCYssX.js";
import { B as styleReset, D as checkName, H as preparePosition, I as focusOpening, L as hoverOpening, P as createPopupPayload, Q as createPopupController, R as placement, U as createPopup, W as popupState, c as useControllerEntry, f as bindTrigger, h as popupContent, ht as openAttrs, l as useControllerTarget, n as popupPart, p as popupArrow, s as usePopupContainer, v as popupTrigger } from "./popup.ir6iz_ki.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { p as phone } from "./api.BppvIBa4.js";
import { n as icons, r as providerIcon, t as glyph } from "./icons.DlYY-y4F.js";
import { t as Kbd } from "./kbd.DuojEXch.js";
var DOCS_URL = `https://tabsh.cc/docs/`;
// node_modules/@ui-sdk/core/dist/foundation/popups/popup-hover-presets.js
var hoverCardPreset = {
	payload: createPopupPayload,
	behavior: "hoverCard",
	delay: 600,
	closeDelay: 300,
	placement,
	hover: hoverOpening,
	focus: focusOpening,
	resetStyles: styleReset
};
// node_modules/@ui-sdk/core/dist/components/hover-card/hover-card.js
function createHoverCardController() {
	return createPopupController();
}
function hoverCardApiBody(context) {
	return createPopup(context, { preset: hoverCardPreset });
}
var hoverCard = /* @__PURE__ */ definePrimitive({
	name: "hover-card",
	options: {
		container: "value",
		open: "boolean",
		defaultOpen: "boolean",
		onOpenChange: "callback",
		onOpenChangeComplete: "callback",
		onPayloadChange: "callback",
		delay: "number",
		closeDelay: "number",
		disabled: "boolean",
		controller: "value"
	},
	state: (options) => popupState(options),
	asleep: (options) => options.open === void 0 && !options.defaultOpen && !options.controller,
	sync: (options) => options.open === void 0 ? {} : { open: options.open },
	api: hoverCardApiBody,
	slots: (slot) => {
		const trigger = popupTrigger(slot);
		const content = popupContent(slot);
		return {
			trigger: slot({
				...trigger,
				props: {
					id: "id",
					payload: "value"
				},
				state: (state, { key }) => ({ open: state.open && (state.trigger === null || state.trigger === key) }),
				attrs: (state, { key }) => openAttrs(state.open && (state.trigger === null || state.trigger === key)),
				bind: void 0,
				asleep(el, part) {
					const { key, id, store } = part;
					checkName(el, "The trigger", {
						component: "hover-card",
						id
					});
					styleReset.prepareClient("hover-card", "content");
					preparePosition();
					trackInput();
					const unbind = bindTrigger(store, key, (leaving) => nextAsleep(part, "trigger", leaving));
					if (store.get().trigger === key && !el.hasAttribute("id")) el.id = `${id}-trigger`;
					return unbind;
				}
			}),
			content: slot({
				...content,
				role: void 0,
				present: (state, { props }) => state.mounted || !!props.keepMounted,
				props: {
					side: "string",
					align: "string",
					sideOffset: "number",
					alignOffset: "number",
					collisionPadding: "number",
					container: "value",
					arrowPadding: "number",
					anchor: "string",
					keepMounted: "boolean"
				},
				state: (state) => ({
					open: state.open,
					payload: state.payload
				})
			}),
			arrow: popupArrow(slot)
		};
	},
	agent: { actions: ["setOpen"] }
});
// node_modules/@ui-sdk/solid/dist/solid/hover-card.jsx
var parts = createParts(hoverCard, { arrow: "div" });
var HoverCardContext = createContext(null);
var ContainerContext = createContext(() => void 0);
function useHoverCard() {
	const context = useContext(HoverCardContext);
	if (!context) throw new Error("HoverCard parts must be used inside <HoverCard>.");
	return context;
}
var HoverCard$1 = /* @__PURE__ */ rootScope(function HoverCard2(props) {
	const options = omit(props, "children", "container");
	const hoverCard$1 = usePrimitive(hoverCard, () => ({ ...options }));
	useControllerEntry(() => props.controller, hoverCard$1);
	return providePrimitive(hoverCard$1, () => createComponent(HoverCardContext, {
		value: hoverCard$1,
		get children() {
			return createComponent(ContainerContext, {
				value: () => props.container,
				get children() {
					return props.children;
				}
			});
		}
	}));
});
function HoverCardTrigger$1(props) {
	const hoverCard = useControllerTarget(() => props.controller, useContext(HoverCardContext));
	const rest = omit(props, "payload", "controller");
	return createComponent(Show, {
		get when() {
			return hoverCard();
		},
		keyed: true,
		get fallback() {
			return renderStatic("a", () => ({
				attrs: {},
				state: { open: false }
			}), rest);
		},
		children: (hoverCard2) => {
			const id = createUniqueId();
			return usePart(hoverCard2, "trigger", () => ({
				id,
				payload: props.payload
			}), rest, "a");
		}
	});
}
function HoverCardContent$1(props) {
	const fromRoot = useContext(ContainerContext);
	const target = usePopupContainer(() => props.container ?? fromRoot());
	const content = () => ({
		side: props.side,
		align: props.align,
		sideOffset: props.sideOffset,
		alignOffset: props.alignOffset,
		collisionPadding: props.collisionPadding,
		arrowPadding: props.arrowPadding,
		anchor: props.anchor,
		keepMounted: props.keepMounted
	});
	const rest = omit(props, "side", "align", "sideOffset", "alignOffset", "collisionPadding", "arrowPadding", "anchor", "keepMounted", "container");
	return popupPart(useHoverCard(), "content", content, rest, target);
}
parts.Arrow;
// src/app/kit/hover-card.tsx
var HoverCard = (props) => createComponent(HoverCard$1, props);
var HoverCardTrigger = (props) => createComponent(HoverCardTrigger$1, props);
var HoverCardContent = (props) => {
	const others = omit(props, "class", "children");
	return createComponent(HoverCardContent$1, merge({ get "class"() {
		return cn("z-50 flex w-72 origin-(--transform-origin) flex-col gap-2.5 rounded-lg bg-popover p-3 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2", props.class);
	} }, others, { get children() {
		return props.children;
	} }));
};
// src/app/board/query.ts
var FIELDS = [
	"tag",
	"folder",
	"status"
];
var Fail = class extends Error {
	error;
	constructor(error) {
		super(error.message);
		this.error = error;
	}
};
var fail = (message, start, end) => {
	throw new Fail({
		message,
		start,
		end
	});
};
var isSpace = (c) => /\s/.test(c);
var stops = (c) => isSpace(c) || "()&|".includes(c);
function statusOf(value) {
	const v = value.trim().toLowerCase();
	const id = v.replace(/\s+/g, "_");
	if (STATUSES.includes(id)) return id;
	return STATUSES.find((s) => STATUS_NAMES[s].toLowerCase() === v) ?? null;
}
function readQuoted(text, i) {
	let value = "";
	let j = i + 1;
	while (j < text.length) {
		const c = text[j];
		if (c === "\\" && j + 1 < text.length) {
			value += text[j + 1];
			j += 2;
		} else if (c === "\"") return {
			value,
			end: j + 1
		};
		else {
			value += c;
			j++;
		}
	}
	return fail("Unclosed quote", i, text.length);
}
function tokenize(text) {
	const out = [];
	let i = 0;
	while (i < text.length) {
		const c = text[i];
		if (isSpace(c)) i++;
		else if (c === "(" || c === ")") {
			out.push({
				type: c,
				start: i,
				end: i + 1
			});
			i++;
		} else if (c === "&" || c === "|") {
			const end = text[i + 1] === c ? i + 2 : i + 1;
			out.push({
				type: c === "&" ? "and" : "or",
				start: i,
				end
			});
			i = end;
		} else if (c === "-" && i + 1 < text.length && !isSpace(text[i + 1]) && !")-".includes(text[i + 1])) {
			out.push({
				type: "not",
				start: i,
				end: i + 1
			});
			i++;
		} else {
			const start = i;
			while (i < text.length && !stops(text[i]) && text[i] !== ":") i++;
			const word = text.slice(start, i);
			if (text[i] !== ":") {
				const kw = word.toLowerCase();
				if (kw === "and" || kw === "or" || kw === "not") out.push({
					type: kw,
					start,
					end: i
				});
				else out.push({
					type: "bare",
					word,
					start,
					end: i
				});
				continue;
			}
			const name = word.toLowerCase();
			const field = FIELDS.find((f) => f === name);
			i++;
			let value;
			if (text[i] === "\"") {
				const q = readQuoted(text, i);
				value = q.value;
				i = q.end;
			} else {
				const from = i;
				while (i < text.length && !stops(text[i])) i++;
				value = text.slice(from, i);
			}
			if (!field) fail(`Unknown field "${word}". Use tag:, folder: or status:`, start, i);
			if (!value) fail(`Missing a value after "${word}:"`, start, i);
			if (field === "status" && !statusOf(value)) fail(`Unknown status "${value}"`, start, i);
			out.push({
				type: "term",
				field,
				value,
				start,
				end: i
			});
		}
	}
	return out;
}
var Parser = class {
	i = 0;
	tokens;
	length;
	constructor(tokens, length) {
		this.tokens = tokens;
		this.length = length;
	}
	peek() {
		return this.tokens[this.i];
	}
	or() {
		const children = [this.and()];
		while (this.peek()?.type === "or") {
			const op = this.tokens[this.i++];
			const next = this.peek();
			if (!next || next.type === ")" || next.type === "or") fail("Nothing after \"or\"", op.start, op.end);
			children.push(this.and());
		}
		return children.length === 1 ? children[0] : {
			kind: "or",
			children
		};
	}
	and() {
		const children = [this.unary()];
		for (;;) {
			const t = this.peek();
			if (!t || t.type === ")" || t.type === "or") break;
			if (t.type === "and") {
				this.i++;
				const next = this.peek();
				if (!next || next.type === ")" || next.type === "or" || next.type === "and") fail("Nothing after \"and\"", t.start, t.end);
			}
			children.push(this.unary());
		}
		return children.length === 1 ? children[0] : {
			kind: "and",
			children
		};
	}
	unary() {
		const t = this.peek();
		if (t?.type === "not") {
			this.i++;
			if (!this.peek() || [
				"or",
				"and",
				")"
			].includes(this.peek()?.type ?? "")) fail("Nothing after \"not\"", t.start, t.end);
			return {
				kind: "not",
				child: this.unary()
			};
		}
		return this.atom();
	}
	atom() {
		const t = this.peek();
		if (!t) return fail("Unexpected end of query", this.length, this.length);
		this.i++;
		switch (t.type) {
			case "term": return {
				kind: "term",
				field: t.field,
				value: t.value,
				start: t.start,
				end: t.end
			};
			case "bare": return fail(`Unknown term "${t.word}". Did you mean ${formatTerm("tag", t.word)}?`, t.start, t.end);
			case "(": {
				if (this.peek()?.type === ")") fail("Empty brackets", t.start, this.peek().end);
				const inner = this.or();
				if (this.peek()?.type !== ")") fail("Missing \")\"", t.start, t.end);
				this.i++;
				return inner;
			}
			case ")": return fail("Unmatched \")\"", t.start, t.end);
			default: return fail(`Nothing before "${t.type}"`, t.start, t.end);
		}
	}
};
function parseQuery(text) {
	try {
		const tokens = tokenize(text);
		if (tokens.length === 0) return {
			ok: true,
			node: null
		};
		const p = new Parser(tokens, text.length);
		const node = p.or();
		const rest = p.peek();
		if (rest) fail(rest.type === ")" ? "Unmatched \")\"" : "Unexpected text", rest.start, rest.end);
		return {
			ok: true,
			node
		};
	} catch (e) {
		if (e instanceof Fail) return {
			ok: false,
			error: e.error
		};
		throw e;
	}
}
function folderMatches(value, cwd) {
	if (!cwd) return false;
	const v = value.length > 1 ? value.replace(/\/+$/, "") : value;
	return [cwd, shortPath(cwd)].some((c) => c === v || c.startsWith(v.endsWith("/") ? v : `${v}/`));
}
function matches(node, s) {
	if (!node) return true;
	switch (node.kind) {
		case "term":
			if (node.field === "tag") {
				const v = node.value.toLowerCase();
				return s.tags.some((t) => t.toLowerCase() === v);
			}
			if (node.field === "folder") return folderMatches(node.value, s.cwd);
			return statusOf(node.value) === s.status;
		case "not": return !matches(node.child, s);
		case "and": return node.children.every((c) => matches(c, s));
		case "or": return node.children.some((c) => matches(c, s));
	}
}
function formatTerm(field, value) {
	if (value && !/[\s()"\\&|]/.test(value)) return `${field}:${value}`;
	return `${field}:"${value.replace(/[\\"]/g, (c) => `\\${c}`)}"`;
}
var sameValue = (field, a, b) => {
	if (field === "folder") return a.replace(/(.)\/+$/, "$1") === b.replace(/(.)\/+$/, "$1");
	if (field === "status") return statusOf(a) !== null && statusOf(a) === statusOf(b);
	return a.toLowerCase() === b.toLowerCase();
};
function cut(text, spans) {
	let out = text;
	for (const { start, end } of [...spans].sort((a, b) => b.start - a.start)) {
		let a = start;
		let b = end;
		while (b < out.length && isSpace(out[b])) b++;
		if (b === out.length) while (a > 0 && isSpace(out[a - 1])) a--;
		out = out.slice(0, a) + out.slice(b);
	}
	return out.replace(/(^|\s)(and|&&?)\s+(?=(and\b|&))/gi, "$1").replace(/^\s*(and\b|&&?)\s*/i, "").replace(/(\s+(and|or|not)|\s*(&&?|\|\|?)|\s*-|\s*\()+\s*$/i, "").trim();
}
function completionAt(text, caret) {
	const before = text.slice(0, caret);
	if ((before.replace(/\\./g, "").split("\"").length - 1) % 2 === 1) {
		const q = before.lastIndexOf("\"");
		const m = /([A-Za-z]+):$/.exec(before.slice(0, q));
		const field = FIELDS.find((f) => f === m?.[1].toLowerCase());
		return field ? {
			field,
			partial: before.slice(q + 1).replace(/\\(.)/g, "$1"),
			start: q,
			end: caret
		} : null;
	}
	let start = caret;
	while (start > 0 && !stops(text[start - 1]) && text[start - 1] !== "\"") start--;
	if (text[start] === "-") start++;
	let end = caret;
	while (end < text.length && !stops(text[end])) end++;
	const word = text.slice(start, caret);
	if (!word) return null;
	const colon = word.indexOf(":");
	if (colon < 0) {
		if ([
			"and",
			"or",
			"not"
		].includes(word.toLowerCase())) return null;
		return {
			field: null,
			partial: word,
			start,
			end
		};
	}
	const field = FIELDS.find((f) => f === word.slice(0, colon).toLowerCase());
	if (!field || word[colon + 1] === "\"") return null;
	return {
		field,
		partial: word.slice(colon + 1),
		start: start + colon + 1,
		end
	};
}
function candidates(field, known) {
	if (field === "tag") return known.tags;
	if (field === "folder") return known.folders;
	return STATUSES.flatMap((s) => [s, STATUS_NAMES[s]]);
}
function liveText(text, caret, known) {
	const c = completionAt(text, caret);
	if (!c?.field || c.end !== caret || text.slice(caret).trim()) return text;
	const v = c.partial.toLowerCase();
	if (candidates(c.field, known).map((x) => x.toLowerCase()).includes(v)) return text;
	const rest = cut(text, [{
		start: c.start - c.field.length - 1,
		end: caret
	}]);
	return parseQuery(rest).ok ? rest : text;
}
function suggestionsFor(c, known) {
	const typed = c.partial.toLowerCase();
	if (!c.field) return FIELDS.map((f) => `${f}:`).filter((f) => f.startsWith(typed)).map((f) => ({
		label: f,
		insert: f
	}));
	const field = c.field;
	return (field === "status" ? STATUSES.map((s) => STATUS_NAMES[s]) : candidates(field, known)).filter((v) => v.toLowerCase().includes(typed) && v.toLowerCase() !== typed).slice(0, 8).map((v) => ({
		label: v,
		insert: formatTerm(field, v).slice(field.length + 1)
	}));
}
function migrateFilter(raw) {
	const o = raw && typeof raw === "object" ? raw : {};
	const strings = (v) => Array.isArray(v) ? v.filter((x) => typeof x === "string" && x !== "") : [];
	const group = (terms) => terms.length > 1 ? `(${terms.join(" or ")})` : terms[0] ?? "";
	return [group(strings(o.tags).map((t) => formatTerm("tag", t))), group(strings(o.folders).map((f) => formatTerm("folder", shortPath(f))))].filter(Boolean).join(" ");
}
function positiveTerms(node) {
	if (!node || node.kind === "not") return [];
	if (node.kind === "term") return [node];
	return node.children.flatMap(positiveTerms);
}
var TRAILING_OP = /(\s*(\|\|?|&&?|\band|\bor|\bnot|-|\())+\s*$/i;
function findPositive(text, field, value) {
	const p = parseQuery(text).ok ? parseQuery(text) : parseQuery(text.replace(TRAILING_OP, ""));
	if (!p.ok) return null;
	return positiveTerms(p.node).filter((t) => t.field === field && sameValue(field, t.value, value));
}
function mentions(text, field, value) {
	return (findPositive(text, field, value) ?? []).length > 0;
}
function addTerm(text, field, value) {
	const term = formatTerm(field, value);
	const rest = text.replace(/\s+$/, "");
	if (!rest) return term;
	if (/[-(]$/.test(rest)) return rest + term;
	if (/(\||&|\band|\bor|\bnot)$/i.test(rest)) return `${rest} ${term}`;
	if (mentions(rest, field, value)) return text;
	const p = parseQuery(rest);
	return p.ok && p.node?.kind === "or" ? `(${rest}) and ${term}` : `${rest} and ${term}`;
}
var OP_BEFORE = /\s*(?:\|\|?|&&?|\band\b|\bor\b)\s*$/i;
var OP_AFTER = /^\s*(?:\|\|?|&&?|\band\b|\bor\b)\s*/i;
function dropTerm(text, field, value) {
	const found = findPositive(text, field, value);
	if (!found?.length) return text;
	let out = text;
	for (const t of [...found].sort((a, b) => b.start - a.start)) {
		let a = t.start;
		let b = t.end;
		const before = OP_BEFORE.exec(out.slice(0, a));
		const after = OP_AFTER.exec(out.slice(b));
		if (before) a -= before[0].length;
		else if (after) b += after[0].length;
		else while (b < out.length && isSpace(out[b])) b++;
		out = out.slice(0, a) + out.slice(b);
	}
	return out.trim();
}
// src/app/board/views.ts
var record = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : null;
function parseViews(raw) {
	if (!Array.isArray(raw)) return [];
	return raw.flatMap((x) => {
		const o = record(x);
		if (!o || typeof o.id !== "string" || typeof o.name !== "string" || typeof o.query !== "string") return [];
		return [{
			id: o.id,
			name: o.name,
			query: o.query
		}];
	});
}
var strings = (v) => Array.isArray(v) ? v.filter((x) => typeof x === "string" && x !== "") : [];
function parseCurrent(raw) {
	const o = record(raw);
	if (!o) return {
		query: "",
		viewId: null,
		tags: [],
		folders: []
	};
	return {
		query: typeof o.query === "string" ? o.query : "",
		viewId: typeof o.viewId === "string" ? o.viewId : null,
		tags: strings(o.tags),
		folders: strings(o.folders)
	};
}
function nameTaken(views, name, exceptId) {
	const n = name.trim().toLowerCase();
	return views.some((v) => v.id !== exceptId && v.name.trim().toLowerCase() === n);
}
var usable = (views, name, exceptId) => name.trim() !== "" && !nameTaken(views, name, exceptId);
function addView(views, view) {
	if (!usable(views, view.name)) return views;
	return [...views, {
		...view,
		name: view.name.trim()
	}];
}
function renameView(views, id, name) {
	if (!usable(views, name, id)) return views;
	return views.map((v) => v.id === id ? {
		...v,
		name: name.trim()
	} : v);
}
function updateView(views, id, query) {
	return views.map((v) => v.id === id ? {
		...v,
		query
	} : v);
}
function deleteView(views, id) {
	return views.filter((v) => v.id !== id);
}
function newViewId() {
	const bytes = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(16));
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
// src/app/board/filter-menu.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<div class="-mx-1 my-1 h-px bg-border">`);
var _tmpl$2$2 = /* @__PURE__ */ template(`<div class="flex max-h-56 flex-col overflow-y-auto"><div class="fm-heading px-2 pt-2 pb-[.1875rem] text-[.6875rem] text-muted-foreground first:pt-1">Tags</div><!$><!/><div class="fm-heading px-2 pt-2 pb-[.1875rem] text-[.6875rem] text-muted-foreground first:pt-1">Folders</div><!$><!/>`);
var _tmpl$3$2 = /* @__PURE__ */ template(`<input type=text class="box-border w-full bg-transparent px-2 py-1.5 text-xs text-foreground outline-none placeholder:text-muted-foreground"placeholder="Search tags and folders…"aria-label="Search tags and folders"autocomplete=off spellcheck=false>`);
var _tmpl$4$2 = /* @__PURE__ */ template(`<div class="px-2 pt-1 pb-1.5 text-xs text-muted-foreground">`);
var _tmpl$5$2 = /* @__PURE__ */ template(`<span>Save these as a view`);
var _tmpl$6$2 = /* @__PURE__ */ template(`<span class="inline-flex size-3.5 shrink-0 items-center justify-center rounded-[3px] border border-border bg-background data-checked:border-foreground data-checked:bg-foreground data-checked:text-background [&amp;_svg]:size-2.5 [&amp;_svg]:stroke-3">`);
var _tmpl$7$2 = /* @__PURE__ */ template(`<i class="size-2 shrink-0 rounded-full">`);
var _tmpl$8$2 = /* @__PURE__ */ template(`<span class="fm-name min-w-0 flex-1 truncate">`);
var _tmpl$9$2 = /* @__PURE__ */ template(`<div class="fm-heading px-2 pt-2 pb-[.1875rem] text-[.6875rem] text-muted-foreground first:pt-1">Views`);
var _tmpl$10$2 = /* @__PURE__ */ template(`<span>New view`);
var _tmpl$11$1 = /* @__PURE__ */ template(`<div class="-mx-1 -mb-1 mt-1 flex items-center gap-1 border-t border-border px-2 py-1"><!$><!/><!$><!/>`);
var _tmpl$12$1 = /* @__PURE__ */ template(`<div class="flex max-h-64 flex-col overflow-y-auto"role=menu aria-label="Saved views">`);
var _tmpl$13$1 = /* @__PURE__ */ template(`<div class="px-2 pt-1 pb-1.5 text-xs text-muted-foreground">No saved views yet`);
var _tmpl$14$1 = /* @__PURE__ */ template(`<span class="inline-flex flex-[0_0_.875rem] text-foreground [&amp;_svg]:size-3.5">`);
var _tmpl$15$1 = /* @__PURE__ */ template(`<span class="fm-name min-w-0 max-w-[70%] shrink truncate">`);
var _tmpl$16$1 = /* @__PURE__ */ template(`<span class="min-w-0 flex-1 truncate text-right font-mono text-[.6875rem] text-muted-foreground opacity-0 transition-opacity duration-[120ms] group-hover/row:opacity-100 group-focus-visible/view:opacity-100">`);
var _tmpl$17$1 = /* @__PURE__ */ template(`<div class="group/row flex items-center rounded-md hover:bg-accent"><!$><!/><!$><!/>`);
var _tmpl$18$1 = /* @__PURE__ */ template(`<div class="group/row flex items-center rounded-md hover:bg-accent"><div class="group/view box-border flex h-auto min-w-0 flex-1 shrink justify-start border-0 font-normal hover:bg-transparent focus-visible:ring-0 dark:hover:bg-transparent cursor-default items-center gap-2 rounded-[inherit] px-2 py-1.5 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"><span class="inline-flex flex-[0_0_.875rem] text-foreground [&amp;_svg]:size-3.5"></span><span class="fm-name min-w-0 max-w-[70%] shrink truncate text-muted-foreground">Custom filter</span><span class="min-w-0 flex-1 truncate text-right font-mono text-[.6875rem] text-muted-foreground opacity-0 transition-opacity duration-[120ms] group-hover/row:opacity-100 group-focus-visible/view:opacity-100"></span></div><!$><!/>`);
var _tmpl$19$1 = /* @__PURE__ */ template(`<div class="flex items-center gap-1 pb-0.5"><!$><!/><input type=text class="box-border w-full min-w-0 rounded-md px-2 py-1.5 text-foreground outline-none placeholder:text-muted-foreground aria-invalid:shadow-[inset_0_0_0_1px_var(--destructive)] bg-transparent font-medium"placeholder="View name"aria-label="View name"autocomplete=off>`);
var _tmpl$20$1 = /* @__PURE__ */ template(`<input type=text role=combobox aria-controls=fm-list aria-autocomplete=list class="box-border w-full min-w-0 rounded-md px-2 py-1.5 text-foreground outline-none placeholder:text-muted-foreground aria-invalid:shadow-[inset_0_0_0_1px_var(--destructive)] bg-muted font-mono text-xs"placeholder="tag:bug and -tag:wip"autocomplete=off spellcheck=false aria-label="Filter query">`);
var _tmpl$21$1 = /* @__PURE__ */ template(`<div class="flex flex-wrap items-center gap-[.1875rem] pt-2 pb-1.5"role=toolbar aria-label="Insert into the query"><!$><!/><!$><!/><!$><!/><span class="mx-0.5 h-3.5 w-px bg-border"></span><!$><!/><!$><!/><!$><!/>`);
var _tmpl$22$1 = /* @__PURE__ */ template(`<div class="flex max-h-56 flex-col overflow-y-auto"id=fm-list role=listbox aria-label=Suggestions>`);
var _tmpl$23$1 = /* @__PURE__ */ template(`<div class="-mx-1 -mb-1 mt-1 flex items-center gap-1 border-t border-border px-2 py-1"><!$><!/><span class=flex-1></span><!$><!/><!$><!/>`);
var _tmpl$24$1 = /* @__PURE__ */ template(`<div class="px-2 pt-1 pb-1.5 text-xs text-muted-foreground">Nothing matches`);
var _tmpl$25$1 = /* @__PURE__ */ template(`<div role=option tabindex=-1 class="fm-row flex h-auto w-full cursor-default justify-start font-normal focus-visible:ring-0 items-center gap-2 rounded-md px-2 py-[.3125rem] text-left outline-none hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent focus-visible:bg-accent focus-visible:text-accent-foreground aria-selected:bg-accent aria-selected:text-accent-foreground"><!$><!/><!$><!/><span class="fm-name min-w-0 flex-1 truncate">`);
var _tmpl$26$1 = /* @__PURE__ */ template(`<div class="fm-heading px-2 pt-2 pb-[.1875rem] text-[.6875rem] text-muted-foreground first:pt-1">`);
var _tmpl$27$1 = /* @__PURE__ */ template(`<span>Delete`);
var _tmpl$28 = /* @__PURE__ */ template(`<i class="modified size-1.5 shrink-0 rounded-full bg-primary"title="Edited since it was saved">`);
var _tmpl$29 = /* @__PURE__ */ template(`<div class="fm-toast fixed bottom-5 left-1/2 z-60 flex max-w-[min(28rem,calc(100vw-32px))] -translate-x-1/2 items-center gap-2 rounded-lg border border-border bg-popover px-3 py-2 text-[.8125rem] text-popover-foreground shadow-[0_6px_24px_rgb(0_0_0/.18)] duration-150 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1.5 [&amp;_svg]:size-4 [&amp;_svg]:shrink-0 [&amp;_svg]:text-destructive"role=status><!$><!/><span>`);
var ROW = "fm-row flex h-auto w-full cursor-default justify-start font-normal focus-visible:ring-0 items-center gap-2 rounded-md px-2 py-[.3125rem] text-left outline-none hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent focus-visible:bg-accent focus-visible:text-accent-foreground aria-selected:bg-accent aria-selected:text-accent-foreground";
var LINK = "inline-flex h-auto cursor-default font-normal focus-visible:ring-0 items-center gap-1.5 rounded-md p-1 text-xs outline-none hover:bg-accent dark:hover:bg-accent focus-visible:bg-accent [&_svg]:size-3.5";
var VIEW = "group/view box-border flex h-auto min-w-0 flex-1 shrink justify-start border-0 font-normal hover:bg-transparent focus-visible:ring-0 dark:hover:bg-transparent cursor-default items-center gap-2 rounded-[inherit] px-2 py-1.5 text-left outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring";
var ROW_ICON = "text-muted-foreground opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 [&_svg]:size-3.5";
var OP = "box-border h-6 min-w-6 font-normal focus-visible:ring-0 cursor-pointer rounded-md border border-border bg-background px-1.5 text-center font-mono text-xs leading-[calc(1.5rem-2px)] text-foreground shadow-[0_1px_1px_rgb(0_0_0/.04)] outline-none transition-[background-color,border-color] duration-100 hover:border-ring hover:bg-accent dark:hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring active:translate-y-[.5px] aria-pressed:border-foreground! aria-pressed:bg-foreground! aria-pressed:text-background!";
var STATUS_LIST = STATUSES.map((st) => STATUS_NAMES[st]);
var HEADINGS = {
	field: "Fields",
	tag: "Tags",
	folder: "Folders",
	status: "Status"
};
var VIEWS_KEY = "tabsh.boardViews";
var FILTER_KEY = "tabsh.boardFilter";
var TYPING_PAUSE_MS = 300;
function load(key, parse) {
	try {
		return parse(JSON.parse(localStorage.getItem(key) ?? "null"));
	} catch {
		return parse(null);
	}
}
function keep(key, value) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {}
}
var [views, setViews] = syncSignal(load(VIEWS_KEY, parseViews));
var initial = load(FILTER_KEY, parseCurrent);
var [query, setQuery] = syncSignal(parseQuery(initial.query).ok ? initial.query : "");
var [viewId, setViewId] = syncSignal(views().some((v) => v.id === initial.viewId) ? initial.viewId : null);
var [tickTags, setTickTags] = syncSignal(initial.tags);
var [tickFolders, setTickFolders] = syncSignal(initial.folders.map((f) => shortPath(f) || f));
var tickQuery = () => migrateFilter({
	tags: tickTags(),
	folders: tickFolders()
});
var ticked = () => tickTags().length + tickFolders().length;
var [draft, setDraft] = syncSignal(query());
var [error, setError] = syncSignal("");
var [open, setOpen] = syncSignal(false);
function saveCurrent() {
	flush();
	keep(FILTER_KEY, {
		query: query(),
		viewId: viewId(),
		tags: tickTags(),
		folders: tickFolders()
	});
}
function saveViews(next) {
	setViews(next);
	keep(VIEWS_KEY, next);
}
var activeView = () => views().find((v) => v.id === viewId()) ?? null;
var chipLabel = () => {
	const head = activeView()?.name ?? (query().trim() ? "Custom filter" : "");
	const ticks = [...tickTags(), ...tickFolders().map((f) => folderName(f) || f)];
	return [head, ticks.length > 2 ? `${ticks.length} filters` : ticks.join(", ")].filter(Boolean).join(" · ");
};
var modified = () => {
	const v = activeView();
	return !!v && v.query !== query();
};
function filterNode() {
	const p = parseQuery([query(), tickQuery()].filter((q) => q.trim()).map((q) => `(${q})`).join(" and "));
	return p.ok ? p.node : null;
}
var filterOn = () => query().trim() !== "" || viewId() !== null || ticked() > 0;
function setTicks(tags, folders) {
	setTickTags(tags);
	setTickFolders(folders);
	saveCurrent();
}
function clearAll() {
	applyView(null);
	setTicks([], []);
}
var boardViews = () => views();
var activeViewId = () => viewId();
function applyView(id) {
	const v = views().find((x) => x.id === id);
	const next = v && parseQuery(v.query).ok ? v.query : "";
	setQuery(next);
	setViewId(v ? v.id : null);
	setDraft(next);
	setError("");
	saveCurrent();
}
function inUse() {
	const items = sessionList().map((s) => ({
		card: s.card(),
		tags: s.tags()
	}));
	return {
		tags: tagsInUse(items),
		folders: foldersOf(items)
	};
}
var known = () => {
	const { tags, folders } = inUse();
	return {
		tags,
		folders: folders.map((f) => shortPath(f) || f)
	};
};
var [toastText, setToastText] = syncSignal("");
var toastTimer = 0;
function showToast(text) {
	window.clearTimeout(toastTimer);
	setToastText(text);
	toastTimer = window.setTimeout(() => setToastText(""), 3500);
}
var pause = 0;
function apply(text, loud = false) {
	window.clearTimeout(pause);
	const p = parseQuery(text);
	if (!p.ok) {
		setError(p.error.message);
		if (loud) showToast(p.error.message);
		return;
	}
	setError("");
	setQuery(text.trim());
	saveCurrent();
}
var [mode, setMode] = syncSignal("views");
var [editing, setEditing] = syncSignal(null);
var before = {
	query: "",
	viewId: null,
	tags: [],
	folders: []
};
var fromTicks = false;
function closeFilterMenu() {
	window.clearTimeout(pause);
	setOpen(false);
}
function openFilterMenu() {
	setDraft(query());
	setError("");
	setMode("views");
	setOpen(true);
}
function startEdit(id, ticks = false) {
	before = {
		query: query(),
		viewId: viewId(),
		tags: tickTags(),
		folders: tickFolders()
	};
	fromTicks = ticks && !id;
	if (id) applyView(id);
	else if (fromTicks) {
		setViewId(null);
		setQuery(!tickTags().length || !tickFolders().length ? tickQuery().replace(/^\((.*)\)$/, "$1") : tickQuery());
	} else if (viewId()) applyView(null);
	setTickTags([]);
	setTickFolders([]);
	setEditing(id);
	setDraft(query());
	setError("");
	setMode("edit");
}
function cancelEdit() {
	window.clearTimeout(pause);
	setQuery(before.query);
	setViewId(before.viewId);
	setTicks(before.tags, before.folders);
	setError("");
	setMode("views");
}
function finishEdit() {
	if (!fromTicks) setTicks(before.tags, before.folders);
	else saveCurrent();
	setMode("views");
}
var folderLabel = (f) => folderName(f) || f;
function QuickTicks() {
	const k = known;
	const [typed, setTyped] = syncSignal("");
	const match = (x) => x.toLowerCase().includes(typed().trim().toLowerCase());
	const flip = (list, value) => list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
	const tags = () => k().tags.filter(match);
	const folders = () => k().folders.filter((f) => match(f));
	return [
		getNextElement(_tmpl$$2),
		memo(() => {
			return memo(() => {
				return k().tags.length + k().folders.length > 8;
			})() ? (() => {
				var _el$11 = getNextElement(_tmpl$3$2);
				var _ref$ = listen("input", (e) => setTyped(e.currentTarget.value));
				(typeof _ref$ === "function" || Array.isArray(_ref$)) && ref(() => {
					return _ref$;
				}, _el$11);
				return _el$11;
			})() : void 0;
		}),
		(() => {
			var _el$2 = getNextElement(_tmpl$2$2);
			var _el$4 = _el$2.firstChild.nextSibling;
			var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
			var _el$8 = _el$5.nextSibling.nextSibling;
			var [_el$9, _el$10] = getNextMarker(_el$8.nextSibling);
			insert(_el$2, scope((() => {
				var _c$ = memo(() => {
					return !!tags().length;
				});
				return () => {
					return _c$() ? createComponent(For, {
						get each() {
							return tags();
						},
						children: (t) => createComponent(TickRow, {
							label: t,
							get color() {
								return tagColor(t);
							},
							get checked() {
								return tickTags().includes(t);
							},
							pick: () => setTicks(flip(tickTags(), t), tickFolders())
						})
					}) : (() => {
						var _el$12 = getNextElement(_tmpl$4$2);
						insert(_el$12, () => {
							return k().tags.length ? "No matching tags" : "No tags yet. Add them from a card's menu (right-click it).";
						});
						return _el$12;
					})();
				};
			})()), _el$5, _el$6);
			insert(_el$2, scope((() => {
				var _c$2 = memo(() => {
					return !!folders().length;
				});
				return () => {
					return _c$2() ? createComponent(For, {
						get each() {
							return folders();
						},
						children: (f) => createComponent(TickRow, {
							get label() {
								return folderLabel(f);
							},
							title: f,
							get checked() {
								return tickFolders().includes(f);
							},
							pick: () => setTicks(tickTags(), flip(tickFolders(), f))
						})
					}) : (() => {
						var _el$13 = getNextElement(_tmpl$4$2);
						insert(_el$13, () => {
							return k().folders.length ? "No matching folders" : "No folders yet";
						});
						return _el$13;
					})();
				};
			})()), _el$9, _el$10);
			return _el$2;
		})(),
		memo(() => {
			return memo(() => {
				return !!ticked();
			})() ? createComponent(Button, {
				variant: "ghost",
				class: `${LINK} mx-1 mt-0.5 mb-1 text-muted-foreground hover:text-foreground`,
				onClick: () => startEdit(null, true),
				get children() {
					return [memo(() => {
						return icons.plus();
					}), getNextElement(_tmpl$5$2)];
				}
			}) : void 0;
		})
	];
}
function TickRow(props) {
	return createComponent(Button, {
		variant: "ghost",
		class: ROW,
		get "aria-pressed"() {
			return props.checked ? "true" : "false";
		},
		get title() {
			return props.title;
		},
		get onClick() {
			return props.pick;
		},
		get children() {
			return [
				(() => {
					var _el$15 = getNextElement(_tmpl$6$2);
					insert(_el$15, scope((() => {
						var _c$3 = memo(() => {
							return !!props.checked;
						});
						return () => {
							return _c$3() ? icons.check() : null;
						};
					})()));
					effect(() => props.checked ? "" : void 0, (_v$) => {
						setAttribute(_el$15, "data-checked", _v$);
					});
					return _el$15;
				})(),
				createComponent(Show, {
					get when() {
						return props.color;
					},
					get children() {
						var _el$16 = getNextElement(_tmpl$7$2);
						effect(() => `background:${props.color}`, (_v$, _$p) => {
							style(_el$16, _v$, _$p);
						});
						return _el$16;
					}
				}),
				(() => {
					var _el$17 = getNextElement(_tmpl$8$2);
					insert(_el$17, scope(() => {
						return props.label;
					}));
					return _el$17;
				})()
			];
		}
	});
}
function ViewsPane() {
	return [
		getNextElement(_tmpl$9$2),
		memo(() => {
			return memo(() => {
				return !!views().length;
			})() ? (() => {
				var _el$27 = getNextElement(_tmpl$12$1);
				insert(_el$27, createComponent(For, {
					get each() {
						return views();
					},
					children: (v) => (() => {
						var _el$29 = getNextElement(_tmpl$17$1);
						var _el$33 = _el$29.firstChild;
						var [_el$34, _el$35] = getNextMarker(_el$33.nextSibling);
						var _el$36 = _el$34.nextSibling;
						var [_el$37, _el$38] = getNextMarker(_el$36.nextSibling);
						insert(_el$29, createComponent(Button, {
							variant: "ghost",
							role: "menuitemradio",
							class: VIEW,
							get "aria-checked"() {
								return viewId() === v.id ? "true" : "false";
							},
							onClick: () => applyView(viewId() === v.id ? null : v.id),
							get children() {
								return [
									(() => {
										var _el$30 = getNextElement(_tmpl$14$1);
										insert(_el$30, scope((() => {
											var _c$5 = memo(() => {
												return viewId() === v.id;
											});
											return () => {
												return _c$5() ? icons.check() : null;
											};
										})()));
										return _el$30;
									})(),
									(() => {
										var _el$31 = getNextElement(_tmpl$15$1);
										insert(_el$31, scope(() => {
											return v.name;
										}));
										return _el$31;
									})(),
									(() => {
										var _el$32 = getNextElement(_tmpl$16$1);
										insert(_el$32, scope(() => {
											return v.query;
										}));
										return _el$32;
									})()
								];
							}
						}), _el$34, _el$35);
						insert(_el$29, createComponent(Button, {
							variant: "ghost",
							class: ROW_ICON,
							size: "icon-sm",
							get "aria-label"() {
								return `Edit ${v.name}`;
							},
							title: "Edit",
							onClick: () => startEdit(v.id),
							get children() {
								return icons.edit();
							}
						}), _el$37, _el$38);
						return _el$29;
					})()
				}));
				return _el$27;
			})() : getNextElement(_tmpl$13$1);
		}),
		memo(() => {
			return memo(() => {
				return !!(query() && !viewId());
			})() ? (() => {
				var _el$39 = getNextElement(_tmpl$18$1);
				var _el$40 = _el$39.firstChild;
				var _el$41 = _el$40.firstChild;
				var _el$43 = _el$41.nextSibling.nextSibling;
				var _el$44 = _el$40.nextSibling;
				var [_el$45, _el$46] = getNextMarker(_el$44.nextSibling);
				insert(_el$41, scope(() => {
					return icons.check();
				}));
				insert(_el$43, scope(() => {
					return query();
				}));
				insert(_el$39, createComponent(Button, {
					variant: "ghost",
					class: ROW_ICON,
					size: "icon-sm",
					"aria-label": "Save as a view",
					title: "Save as a view",
					onClick: () => startEdit(null),
					get children() {
						return icons.edit();
					}
				}), _el$45, _el$46);
				return _el$39;
			})() : void 0;
		}),
		createComponent(QuickTicks, {}),
		(() => {
			var _el$19 = getNextElement(_tmpl$11$1);
			var _el$21 = _el$19.firstChild;
			var [_el$22, _el$23] = getNextMarker(_el$21.nextSibling);
			var _el$24 = _el$22.nextSibling;
			var [_el$25, _el$26] = getNextMarker(_el$24.nextSibling);
			insert(_el$19, createComponent(Button, {
				variant: "ghost",
				class: `${LINK} text-foreground`,
				onClick: () => startEdit(null),
				get children() {
					return [memo(() => {
						return icons.plus();
					}), getNextElement(_tmpl$10$2)];
				}
			}), _el$22, _el$23);
			insert(_el$19, scope((() => {
				var _c$4 = memo(() => {
					return !!filterOn();
				});
				return () => {
					return _c$4() ? createComponent(Button, {
						variant: "ghost",
						class: `${LINK} ml-auto text-muted-foreground`,
						onClick: clearAll,
						children: "Clear filter"
					}) : void 0;
				};
			})()), _el$25, _el$26);
			return _el$19;
		})()
	];
}
function EditPane() {
	const view = views().find((v) => v.id === editing()) ?? null;
	const [caret, setCaret] = syncSignal(draft().length);
	const [pick, setPick] = syncSignal(-1);
	const [nameBad, setNameBad] = syncSignal(false);
	const [scope$1, setScope] = syncSignal("all");
	let field;
	let nameField;
	queueMicrotask(() => (view ? field : nameField).focus());
	const edit = (text, at, now = false) => {
		field.value = text;
		field.setSelectionRange(at, at);
		setDraft(text);
		setCaret(at);
		setPick(-1);
		window.clearTimeout(pause);
		if (now) apply(text);
		else pause = window.setTimeout(() => apply(liveText(text, at, known())), TYPING_PAUSE_MS);
	};
	const insert$1 = (text, opts = {}) => {
		const from = field.selectionStart ?? draft().length;
		const to = field.selectionEnd ?? from;
		const before = draft().slice(0, from);
		const head = before + (before && !/[\s(-]$/.test(before) ? " " : "") + text + (opts.space ? " " : "");
		edit(head + draft().slice(to), head.length);
		field.focus();
	};
	const choose = (replacement, done) => {
		const c = completionAt(draft(), caret());
		if (!c) return;
		const head = draft().slice(0, c.start) + replacement + (done ? " " : "");
		const tail = draft().slice(c.end).replace(/^ /, done ? "" : " ");
		edit(head + tail, head.length, done);
		field.focus();
	};
	const toggle = (kind, value, on) => {
		const next = on ? addTerm(draft(), kind, value) : dropTerm(draft(), kind, value);
		edit(next, next.length, true);
		field.focus();
	};
	const items = () => {
		const k = known();
		const c = completionAt(draft(), caret());
		const offered = c ? suggestionsFor(c, k) : [];
		if (c?.field && offered.length) {
			const kind = c.field;
			return offered.map((x) => ({
				key: `${kind}:${x.label}`,
				label: x.label,
				kind,
				color: kind === "tag" ? tagColor(x.label) : void 0,
				checked: false,
				run: () => choose(x.insert, true)
			}));
		}
		if (c && !c.field) {
			const typed = c.partial.toLowerCase();
			const fields = offered.map((x) => ({
				key: `field:${x.label}`,
				label: x.label,
				kind: "field",
				run: () => choose(x.insert, false)
			}));
			const tags = k.tags.filter((t) => t.toLowerCase().includes(typed)).map((t) => ({
				key: `tag:${t}`,
				label: t,
				kind: "tag",
				color: tagColor(t),
				run: () => choose(formatTerm("tag", t), true)
			}));
			const folders = k.folders.filter((f) => f.toLowerCase().includes(typed)).map((f) => ({
				key: `folder:${f}`,
				label: f,
				kind: "folder",
				run: () => choose(formatTerm("folder", f), true)
			}));
			const found = [
				...fields,
				...tags,
				...folders
			].slice(0, 12);
			if (found.length) return found;
		}
		const box = (kind, value, color) => {
			const checked = mentions(draft(), kind, value);
			const label = kind === "folder" ? folderLabel(value) : value;
			return {
				key: `${kind}:${value}`,
				label,
				title: value,
				kind,
				color,
				checked,
				run: () => toggle(kind, value, !checked)
			};
		};
		const sc = scope$1();
		return [
			...sc === "all" || sc === "tag" ? k.tags.map((t) => box("tag", t, tagColor(t))) : [],
			...sc === "all" || sc === "folder" ? k.folders.map((f) => box("folder", f)) : [],
			...sc === "all" || sc === "status" ? STATUS_LIST.map((st) => box("status", st)) : []
		];
	};
	const save = () => {
		apply(draft(), true);
		if (error()) return;
		const name = nameField.value.trim();
		const id = editing();
		const problem = !name ? "Give the view a name" : nameTaken(views(), name, id ?? void 0) ? "A view already has that name" : "";
		if (problem) {
			setNameBad(true);
			showToast(problem);
			nameField.focus();
			return;
		}
		if (id) {
			saveViews(updateView(renameView(views(), id, name), id, query()));
			setViewId(id);
		} else {
			const v = {
				id: newViewId(),
				name,
				query: query()
			};
			saveViews(addView(views(), v));
			setViewId(v.id);
		}
		finishEdit();
	};
	const remove = () => {
		const id = editing();
		if (!id) return;
		saveViews(deleteView(views(), id));
		setViewId(null);
		finishEdit();
	};
	return [
		(() => {
			var _el$47 = getNextElement(_tmpl$19$1);
			var _el$48 = _el$47.firstChild;
			var [_el$49, _el$50] = getNextMarker(_el$48.nextSibling);
			var _el$51 = _el$49.nextSibling;
			insert(_el$47, createComponent(Button, {
				variant: "ghost",
				class: "text-muted-foreground [&_svg]:size-3.5",
				size: "icon-sm",
				"aria-label": "Back to views",
				title: "Back",
				onClick: cancelEdit,
				get children() {
					return icons.back();
				}
			}), _el$49, _el$50);
			ref(() => {
				return [
					(el) => {
						nameField = el;
						nameField.value = view?.name ?? "";
					},
					listen("input", () => setNameBad(false)),
					listen("keydown", (e) => {
						if (e.key === "Enter") save();
					})
				];
			}, _el$51);
			effect(() => nameBad() ? "true" : "false", (_v$) => {
				setAttribute(_el$51, "aria-invalid", _v$);
			});
			return _el$47;
		})(),
		(() => {
			var _el$52 = getNextElement(_tmpl$20$1);
			_el$52.addEventListener("select", () => setCaret(field.selectionStart ?? 0));
			ref(() => {
				return [
					(el) => field = el,
					listen("input", () => edit(field.value, field.selectionStart ?? field.value.length)),
					listen("click", () => setCaret(field.selectionStart ?? 0)),
					listen("keyup", (e) => {
						if ([
							"ArrowLeft",
							"ArrowRight",
							"Home",
							"End"
						].includes(e.key)) setCaret(field.selectionStart ?? 0);
					}),
					listen("keydown", (e) => {
						const list = items();
						if (e.isComposing) return;
						if (list.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
							e.preventDefault();
							const from = pick() < 0 ? e.key === "ArrowDown" ? -1 : 0 : pick();
							setPick((from + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length);
						} else if (list.length && e.key === "Enter" && pick() >= 0) {
							e.preventDefault();
							list[Math.min(pick(), list.length - 1)].run();
						} else if (e.key === "Tab" && completionAt(draft(), caret()) && list.length) {
							e.preventDefault();
							list[Math.max(pick(), 0)].run();
						} else if (e.key === "Enter") {
							if (e.metaKey || e.ctrlKey) save();
							else apply(field.value, true);
						}
					})
				];
			}, _el$52);
			effect(() => {
				return {
					e: items().length > 0 ? "true" : "false",
					t: error() ? "true" : "false",
					a: draft(),
					o: heldRead()
				};
			}, ({ e, t, a, o }, _p$) => {
				e !== _p$?.e && setAttribute(_el$52, "aria-expanded", e);
				t !== _p$?.t && setAttribute(_el$52, "aria-invalid", t);
				(a !== _p$?.a || !o) && setProperty(_el$52, "value", a);
			});
			return _el$52;
		})(),
		(() => {
			var _el$53 = getNextElement(_tmpl$21$1);
			var _el$54 = _el$53.firstChild;
			var [_el$55, _el$56] = getNextMarker(_el$54.nextSibling);
			var _el$57 = _el$55.nextSibling;
			var [_el$58, _el$59] = getNextMarker(_el$57.nextSibling);
			var _el$60 = _el$58.nextSibling;
			var [_el$61, _el$62] = getNextMarker(_el$60.nextSibling);
			var _el$64 = _el$61.nextSibling.nextSibling;
			var [_el$65, _el$66] = getNextMarker(_el$64.nextSibling);
			var _el$67 = _el$65.nextSibling;
			var [_el$68, _el$69] = getNextMarker(_el$67.nextSibling);
			var _el$70 = _el$68.nextSibling;
			var [_el$71, _el$72] = getNextMarker(_el$70.nextSibling);
			insert(_el$53, createComponent(Button, {
				variant: "ghost",
				class: OP,
				title: "Both must match",
				onClick: () => insert$1("and", { space: true }),
				children: "and"
			}), _el$55, _el$56);
			insert(_el$53, createComponent(Button, {
				variant: "ghost",
				class: OP,
				title: "Either can match",
				onClick: () => insert$1("or", { space: true }),
				children: "or"
			}), _el$58, _el$59);
			insert(_el$53, createComponent(Button, {
				variant: "ghost",
				class: OP,
				title: "Not",
				onClick: () => insert$1("-"),
				children: "not"
			}), _el$61, _el$62);
			insert(_el$53, createComponent(Button, {
				variant: "ghost",
				class: OP,
				get "aria-pressed"() {
					return scope$1() === "tag" ? "true" : "false";
				},
				title: "Show only tags to tick",
				onClick: () => {
					setScope(scope$1() === "tag" ? "all" : "tag");
					field.focus();
				},
				children: "tag"
			}), _el$65, _el$66);
			insert(_el$53, createComponent(Button, {
				variant: "ghost",
				class: OP,
				get "aria-pressed"() {
					return scope$1() === "folder" ? "true" : "false";
				},
				title: "Show only folders to tick",
				onClick: () => {
					setScope(scope$1() === "folder" ? "all" : "folder");
					field.focus();
				},
				children: "folder"
			}), _el$68, _el$69);
			insert(_el$53, createComponent(Button, {
				variant: "ghost",
				class: OP,
				get "aria-pressed"() {
					return scope$1() === "status" ? "true" : "false";
				},
				title: "Show only statuss to tick",
				onClick: () => {
					setScope(scope$1() === "status" ? "all" : "status");
					field.focus();
				},
				children: "status"
			}), _el$71, _el$72);
			return _el$53;
		})(),
		(() => {
			var _el$73 = getNextElement(_tmpl$22$1);
			insert(_el$73, createComponent(For, {
				get each() {
					return items();
				},
				get fallback() {
					return getNextElement(_tmpl$24$1);
				},
				children: (it, i) => [memo(() => {
					return memo(() => {
						return !!(i() === 0 || items()[i() - 1]?.kind !== it.kind);
					})() ? (() => {
						var _el$94 = getNextElement(_tmpl$26$1);
						insert(_el$94, scope(() => {
							return HEADINGS[it.kind] ?? it.kind;
						}));
						return _el$94;
					})() : void 0;
				}), (() => {
					var _el$86 = getNextElement(_tmpl$25$1);
					var _el$87 = _el$86.firstChild;
					var [_el$88, _el$89] = getNextMarker(_el$87.nextSibling);
					var _el$90 = _el$88.nextSibling;
					var [_el$91, _el$92] = getNextMarker(_el$90.nextSibling);
					var _el$93 = _el$91.nextSibling;
					var _ref$2 = listen("pointerdown", (e) => {
						e.preventDefault();
						it.run();
					});
					(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && ref(() => {
						return _ref$2;
					}, _el$86);
					insert(_el$86, scope((() => {
						var _c$6 = memo(() => {
							return it.kind !== "field";
						});
						return () => {
							return _c$6() ? (() => {
								var _el$95 = getNextElement(_tmpl$6$2);
								insert(_el$95, scope((() => {
									var _c$8 = memo(() => {
										return !!it.checked;
									});
									return () => {
										return _c$8() ? icons.check() : null;
									};
								})()));
								effect(() => it.checked ? "" : void 0, (_v$) => {
									setAttribute(_el$95, "data-checked", _v$);
								});
								return _el$95;
							})() : void 0;
						};
					})()), _el$88, _el$89);
					insert(_el$86, scope((() => {
						var _c$7 = memo(() => {
							return !!it.color;
						});
						return () => {
							return _c$7() ? (() => {
								var _el$96 = getNextElement(_tmpl$7$2);
								effect(() => `background:${it.color}`, (_v$, _$p) => {
									style(_el$96, _v$, _$p);
								});
								return _el$96;
							})() : void 0;
						};
					})()), _el$91, _el$92);
					insert(_el$93, scope(() => {
						return it.label;
					}));
					effect(() => {
						return {
							e: it.title,
							t: i() === pick() ? "true" : "false"
						};
					}, ({ e, t }, _p$) => {
						e !== _p$?.e && setAttribute(_el$86, "title", e);
						t !== _p$?.t && setAttribute(_el$86, "aria-selected", t);
					});
					return _el$86;
				})()]
			}));
			return _el$73;
		})(),
		(() => {
			var _el$74 = getNextElement(_tmpl$23$1);
			var _el$75 = _el$74.firstChild;
			var [_el$76, _el$77] = getNextMarker(_el$75.nextSibling);
			var _el$79 = _el$76.nextSibling.nextSibling;
			var [_el$80, _el$81] = getNextMarker(_el$79.nextSibling);
			var _el$82 = _el$80.nextSibling;
			var [_el$83, _el$84] = getNextMarker(_el$82.nextSibling);
			insert(_el$74, view ? createComponent(Button, {
				variant: "ghost",
				class: "gap-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/10 [&_svg]:size-3.5",
				size: "sm",
				title: "Delete this view",
				onClick: remove,
				get children() {
					return [memo(() => {
						return icons.trash();
					}), getNextElement(_tmpl$27$1)];
				}
			}) : void 0, _el$76, _el$77);
			insert(_el$74, createComponent(Button, {
				variant: "ghost",
				size: "sm",
				onClick: cancelEdit,
				children: "Cancel"
			}), _el$80, _el$81);
			insert(_el$74, createComponent(Button, {
				size: "sm",
				onClick: save,
				children: view ? "Save" : "Save view"
			}), _el$83, _el$84);
			return _el$74;
		})()
	];
}
function FilterControls(props) {
	return [createComponent(Popover, {
		get open() {
			return memo(() => {
				return !!open();
			})() ? props.visible : open();
		},
		onOpenChange: (next) => next ? openFilterMenu() : closeFilterMenu(),
		get children() {
			return [
				createComponent(PopoverTrigger, {
					get "class"() {
						return cn(buttonVariants({
							variant: "ghost",
							size: "sm"
						}), "view-chip max-w-48 gap-1.5 bg-muted text-foreground");
					},
					id: "board-view-chip",
					get title() {
						return query();
					},
					get hidden() {
						return !(props.visible && filterOn());
					},
					get children() {
						return [memo(() => {
							return chipLabel();
						}), createComponent(Show, {
							get when() {
								return modified();
							},
							get children() {
								return getNextElement(_tmpl$28);
							}
						})];
					}
				}),
				createComponent(PopoverTrigger, {
					get "class"() {
						return cn(buttonVariants({
							variant: "ghost",
							size: "icon-sm"
						}), "aria-pressed:bg-muted aria-pressed:text-foreground [&[hidden]]:hidden");
					},
					"aria-label": "Filter",
					title: "Filter",
					id: "board-filter-btn",
					get "aria-pressed"() {
						return filterOn() ? "true" : "false";
					},
					get hidden() {
						return !props.visible;
					},
					get children() {
						return icons.listFilter();
					}
				}),
				createComponent(PopoverContent, {
					anchor: "#board-filter-btn",
					side: "bottom",
					align: "end",
					sideOffset: 6,
					"aria-label": "Filter cards",
					class: "board-filter-menu w-72 max-w-[calc(100vw-16px)] gap-0 p-1",
					get children() {
						return memo(() => {
							return memo(() => {
								return mode() === "edit";
							})() ? createComponent(EditPane, {}) : createComponent(ViewsPane, {});
						});
					}
				})
			];
		}
	}), memo(() => {
		return memo(() => {
			return !!toastText();
		})() ? createComponent(Portal, { get children() {
			var _el$99 = getNextElement(_tmpl$29);
			var _el$100 = _el$99.firstChild;
			var [_el$101, _el$102] = getNextMarker(_el$100.nextSibling);
			var _el$103 = _el$101.nextSibling;
			insert(_el$99, scope(() => {
				return icons.circleX();
			}), _el$101, _el$102);
			insert(_el$103, scope(() => {
				return toastText();
			}));
			return _el$99;
		} }) : void 0;
	})];
}
function initFilter() {
	addEventListener("storage", (e) => {
		if (e.key !== VIEWS_KEY && e.key !== null) return;
		setViews(load(VIEWS_KEY, parseViews));
		if (viewId() && !activeView()) {
			setViewId(null);
			saveCurrent();
		}
	});
}
// src/app/board/motion-layer.tsx
var SLIDE_MS = 250;
var FADE_MS = 150;
var boardEl = () => document.getElementById("board");
var rowOf = (id) => document.querySelector(`#board .board-card[data-id="${CSS.escape(id)}"]`);
var boxOf = (r) => ({
	top: r.top,
	left: r.left,
	width: r.width,
	height: r.height
});
function clipOf(row) {
	const board = boardEl();
	if (!board) return clipBox([]);
	const boxes = [boxOf(board.getBoundingClientRect())];
	for (let e = row.parentElement; e && e !== board; e = e.parentElement) {
		const { overflowX, overflowY } = getComputedStyle(e);
		if ([overflowX, overflowY].some((o) => o === "auto" || o === "scroll" || o === "hidden")) boxes.push(boxOf(e.getBoundingClientRect()));
	}
	return clipBox(boxes);
}
function ghostOf(row) {
	const ghost = row.cloneNode(true);
	for (const e of [ghost, ...ghost.querySelectorAll("*")]) for (const a of [...e.attributes]) if (a.name === "id" || a.name === "data-id" || a.name === "tabindex" || a.name === "draggable" || a.name.startsWith("aria-") && a.name !== "aria-current") e.removeAttribute(a.name);
	ghost.classList.remove("dragging", "drop-before", "drop-end", "drop-into");
	if (getComputedStyle(row).backgroundColor === "rgba(0, 0, 0, 0)") ghost.style.backgroundColor = "var(--background)";
	ghost.classList.add("absolute", "m-0", "shadow-lg", "pointer-events-none");
	ghost.setAttribute("aria-hidden", "true");
	ghost.setAttribute("inert", "");
	ghost.setAttribute("data-board-ghost", "");
	return ghost;
}
function MotionLayer(props) {
	const running = /* @__PURE__ */ new Map();
	let layer = null;
	let follow = null;
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const fit = () => {
		const board = boardEl();
		if (!layer || !board) return;
		const r = board.getBoundingClientRect();
		layer.style.left = `${r.left}px`;
		layer.style.top = `${r.top}px`;
		layer.style.width = `${r.width}px`;
		layer.style.height = `${r.height}px`;
	};
	const layerEl = () => {
		if (!layer) {
			layer = document.createElement("div");
			layer.className = "pointer-events-none fixed z-50 overflow-hidden";
			layer.setAttribute("data-board-motion", "");
			document.body.append(layer);
			follow = new ResizeObserver(fit);
			const board = boardEl();
			if (board) follow.observe(board);
		}
		fit();
		return layer;
	};
	const end = (id, keep = false) => {
		const entry = running.get(id);
		if (!entry) return;
		running.delete(id);
		entry.anim.cancel();
		if (!keep) entry.ghost?.remove();
		entry.release();
	};
	const endAll = () => {
		for (const id of [...running.keys()]) end(id);
	};
	const track = (id, entry) => {
		running.set(id, entry);
		const done = () => {
			if (running.get(id) === entry) end(id);
		};
		entry.anim.addEventListener("finish", done);
	};
	const place = (ghost, at) => {
		const l = layerEl().getBoundingClientRect();
		ghost.style.left = `${at.left - l.left}px`;
		ghost.style.top = `${at.top - l.top}px`;
		ghost.style.width = `${at.width}px`;
		ghost.style.height = `${at.height}px`;
		if (ghost.parentElement !== layer) layer?.append(ghost);
	};
	const move = (id, apply, animate) => {
		const prior = running.get(id);
		if (!(animate && props.visible() && !document.hidden && !reduced.matches && (prior !== void 0 || canStart(running.size)))) {
			end(id);
			apply();
			return;
		}
		let from = null;
		let clipFrom = clipBox([]);
		let ghost = null;
		if (prior?.ghost) {
			from = boxOf(prior.ghost.getBoundingClientRect());
			clipFrom = boxOf(layerEl().getBoundingClientRect());
			ghost = prior.ghost;
		} else {
			const row = rowOf(id);
			if (row) {
				from = boxOf(row.getBoundingClientRect());
				clipFrom = clipOf(row);
				if (seen(from, clipFrom)) ghost = ghostOf(row);
			}
		}
		end(id, true);
		apply();
		flush();
		const row = rowOf(id);
		const to = row ? boxOf(row.getBoundingClientRect()) : null;
		const plan = planMove(from, to, clipFrom, row ? clipOf(row) : clipBox([]));
		if (plan.kind === "slide" && ghost && row) {
			place(ghost, plan.from);
			const anim = ghost.animate([{
				transform: "translate(0, 0)",
				width: `${plan.from.width}px`,
				height: `${plan.from.height}px`
			}, {
				transform: `translate(${plan.to.left - plan.from.left}px, ${plan.to.top - plan.from.top}px)`,
				width: `${plan.to.width}px`,
				height: `${plan.to.height}px`
			}], {
				duration: SLIDE_MS,
				easing: "ease-out",
				fill: "both"
			});
			row.style.opacity = "0";
			track(id, {
				ghost,
				anim,
				release: () => row.style.removeProperty("opacity")
			});
		} else if (plan.kind === "fade-out" && ghost) {
			place(ghost, plan.at);
			const anim = ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
				duration: FADE_MS,
				easing: "ease-out",
				fill: "both"
			});
			track(id, {
				ghost,
				anim,
				release: () => {}
			});
		} else if (plan.kind === "fade-in" && row) {
			ghost?.remove();
			const anim = row.animate([{ opacity: 0 }, { opacity: 1 }], {
				duration: FADE_MS,
				easing: "ease-out"
			});
			track(id, {
				ghost: null,
				anim,
				release: () => {}
			});
		} else ghost?.remove();
	};
	setMotion(move);
	createEffect(props.layout, endAll, { defer: true });
	createEffect(props.filter, endAll, { defer: true });
	createEffect(props.visible, endAll, { defer: true });
	createEffect(() => props.list().map((s) => s.id), (ids) => {
		for (const id of [...running.keys()]) if (!ids.includes(id)) end(id);
	}, { defer: true });
	onSettled(() => {
		const hidden = () => {
			if (document.hidden) endAll();
		};
		const wish = () => {
			if (reduced.matches) endAll();
		};
		document.addEventListener("visibilitychange", hidden);
		reduced.addEventListener("change", wish);
		return () => {
			document.removeEventListener("visibilitychange", hidden);
			reduced.removeEventListener("change", wish);
		};
	});
	onCleanup(() => {
		setMotion(null);
		endAll();
		follow?.disconnect();
		layer?.remove();
	});
	return null;
}
// src/app/board/row-hovercard.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<dt class=text-muted-foreground>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<dd class="m-0 flex min-w-0 flex-wrap items-center gap-1 wrap-anywhere">`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<div class="hc-head flex min-w-0 items-center gap-1.5 text-[.75rem]"><!$><!/><span></span><span class="hc-since text-muted-foreground tabular-nums">· <!$><!/></span><span class="ml-auto flex min-w-0 items-center gap-1.5 text-muted-foreground"><!$><!/><span class="hc-project truncate">`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<p class="hc-title m-0 text-[.8125rem] leading-snug font-semibold wrap-anywhere">`);
var _tmpl$5$1 = /* @__PURE__ */ template(`<dl class="m-0 grid grid-cols-[4rem_minmax(0,1fr)] gap-x-2.5 gap-y-1.5 text-[.75rem]"><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$6$1 = /* @__PURE__ */ template(`<p>`);
var _tmpl$7$1 = /* @__PURE__ */ template(`<code class=font-mono>`);
var _tmpl$8$1 = /* @__PURE__ */ template(`<span class="inline-flex flex-none [&amp;_svg]:size-3">`);
var _tmpl$9$1 = /* @__PURE__ */ template(`<span>`);
var _tmpl$10$1 = /* @__PURE__ */ template(`<div class="hc-actions flex items-center gap-1 border-t pt-2"><!$><!/><!$><!/><!$><!/>`);
var rowHover = createHoverCardController();
var [shown$1, setShown$1] = syncSignal(void 0);
var tabbables = (el) => [...el.querySelectorAll("a[href], button:not([disabled]), [tabindex]:not([tabindex=\"-1\"])")].filter((c) => c.getClientRects().length > 0);
function openRowHovercard(s, row) {
	rowHover.open({
		payload: s,
		anchor: row
	});
	let frames = 0;
	const focusFirst = () => {
		const content = document.querySelector(".row-hovercard[data-open]");
		const first = content && shown$1() === s ? tabbables(content)[0] : void 0;
		if (first) first.focus({ preventScroll: true });
		else if (rowHover.isOpen() && ++frames < 30) requestAnimationFrame(focusFirst);
	};
	requestAnimationFrame(focusFirst);
}
function onTab(e) {
	const s = shown$1();
	if (e.key !== "Tab" || e.altKey || e.ctrlKey || e.metaKey || !s) return;
	const all = tabbables(e.currentTarget);
	const edge = e.shiftKey ? all[0] : all[all.length - 1];
	if (edge && document.activeElement !== edge) return;
	e.preventDefault();
	rowHover.close();
	cardEl(s.id)?.focus({ preventScroll: true });
}
var NOTE$1 = "m-0 text-[.75rem] wrap-anywhere whitespace-pre-wrap";
var openPrTab = (card, place) => go({
	...place,
	tab: card,
	panel: "pr"
});
function setOpenPrTab(open) {
	openPrTab = open;
}
function openPrs(id) {
	rowHover.close();
	openPrTab(id, { drawer: true });
}
function Field(props) {
	return [(() => {
		var _el$ = getNextElement(_tmpl$$1);
		insert(_el$, scope(() => {
			return props.name;
		}));
		return _el$;
	})(), (() => {
		var _el$2 = getNextElement(_tmpl$2$1);
		insert(_el$2, scope(() => {
			return props.children;
		}));
		return _el$2;
	})()];
}
function RowDetails(props) {
	const s = props.session;
	const card = s.card;
	const status = createMemo(() => card().status);
	const project = createMemo(() => projectOf(card()));
	return [
		(() => {
			var _el$3 = getNextElement(_tmpl$3$1);
			var _el$4 = _el$3.firstChild;
			var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
			var _el$7 = _el$5.nextSibling;
			var _el$8 = _el$7.nextSibling;
			var _el$10 = _el$8.firstChild.nextSibling;
			var [_el$11, _el$12] = getNextMarker(_el$10.nextSibling);
			var _el$13 = _el$8.nextSibling;
			var _el$14 = _el$13.firstChild;
			var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
			var _el$17 = _el$15.nextSibling;
			insert(_el$3, createComponent(StatusGlyph, { get status() {
				return status();
			} }), _el$5, _el$6);
			insert(_el$7, scope(() => {
				return STATUS_NAMES[status()];
			}));
			insert(_el$8, scope(() => {
				return since(card().statusAt, now());
			}), _el$11, _el$12);
			insert(_el$13, createComponent(ProjectBadge, { get name() {
				return project();
			} }), _el$15, _el$16);
			insert(_el$17, scope(() => {
				return project();
			}));
			effect(() => {
				return {
					e: readShallow(cn("hc-status-name", STATUS_TEXT)),
					t: status()
				};
			}, ({ e, t }, _p$) => {
				className(_el$7, e, _p$?.e);
				t !== _p$?.t && setAttribute(_el$7, "data-status", t);
			});
			return _el$3;
		})(),
		(() => {
			var _el$18 = getNextElement(_tmpl$4$1);
			insert(_el$18, scope(() => {
				return displayTitle(s.name());
			}));
			return _el$18;
		})(),
		createComponent(Show, {
			get when() {
				return card().note;
			},
			children: (note) => (() => {
				var _el$35 = getNextElement(_tmpl$6$1);
				insert(_el$35, scope(() => {
					return note();
				}));
				effect(() => readShallow(cn(NOTE$1, "hc-note text-muted-foreground")), (_v$, _$p) => {
					className(_el$35, _v$, _$p);
				});
				return _el$35;
			})()
		}),
		createComponent(Show, {
			get when() {
				return card().cleanupNote;
			},
			children: (text) => (() => {
				var _el$36 = getNextElement(_tmpl$6$1);
				insert(_el$36, scope(() => {
					return text();
				}));
				effect(() => readShallow(cn(NOTE$1, "hc-cleanup-note text-muted-foreground")), (_v$, _$p) => {
					className(_el$36, _v$, _$p);
				});
				return _el$36;
			})()
		}),
		createComponent(Show, {
			get when() {
				return card().prError;
			},
			children: (err) => (() => {
				var _el$37 = getNextElement(_tmpl$6$1);
				insert(_el$37, scope(() => {
					return err();
				}));
				effect(() => readShallow(cn(NOTE$1, "hc-pr-error text-destructive")), (_v$, _$p) => {
					className(_el$37, _v$, _$p);
				});
				return _el$37;
			})()
		}),
		(() => {
			var _el$19 = getNextElement(_tmpl$5$1);
			var _el$20 = _el$19.firstChild;
			var [_el$21, _el$22] = getNextMarker(_el$20.nextSibling);
			var _el$23 = _el$21.nextSibling;
			var [_el$24, _el$25] = getNextMarker(_el$23.nextSibling);
			var _el$26 = _el$24.nextSibling;
			var [_el$27, _el$28] = getNextMarker(_el$26.nextSibling);
			var _el$29 = _el$27.nextSibling;
			var [_el$30, _el$31] = getNextMarker(_el$29.nextSibling);
			var _el$32 = _el$30.nextSibling;
			var [_el$33, _el$34] = getNextMarker(_el$32.nextSibling);
			insert(_el$19, createComponent(Field, {
				name: "Folder",
				get children() {
					return shortPath(card().cwd) || "~";
				}
			}), _el$21, _el$22);
			insert(_el$19, createComponent(Show, {
				get when() {
					return card().branch;
				},
				children: (branch) => createComponent(Field, {
					name: "Branch",
					get children() {
						var _el$38 = getNextElement(_tmpl$7$1);
						insert(_el$38, scope(() => {
							return branch();
						}));
						return _el$38;
					}
				})
			}), _el$24, _el$25);
			insert(_el$19, createComponent(Show, {
				get when() {
					return card().agent;
				},
				keyed: true,
				children: (agent) => createComponent(Field, {
					name: "Agent",
					get children() {
						return [(() => {
							var _el$39 = getNextElement(_tmpl$8$1);
							insert(_el$39, scope(() => {
								return providerIcon(agent)();
							}));
							return _el$39;
						})(), (() => {
							var _el$40 = getNextElement(_tmpl$9$1);
							insert(_el$40, agent);
							return _el$40;
						})()];
					}
				})
			}), _el$27, _el$28);
			insert(_el$19, scope((() => {
				var _c$ = memo(() => {
					return !!card().prs.length;
				});
				return () => {
					return _c$() ? createComponent(Field, {
						name: "PRs",
						get children() {
							return createComponent(PrBadges, {
								get prs() {
									return card().prs;
								},
								onOpen: () => openPrs(s.id)
							});
						}
					}) : void 0;
				};
			})()), _el$30, _el$31);
			insert(_el$19, scope((() => {
				var _c$2 = memo(() => {
					return !!s.tags().length;
				});
				return () => {
					return _c$2() ? createComponent(Field, {
						name: "Tags",
						get children() {
							return createComponent(For, {
								get each() {
									return s.tags();
								},
								children: (tag) => tagBadge(tag)
							});
						}
					}) : void 0;
				};
			})()), _el$33, _el$34);
			return _el$19;
		})()
	];
}
var hidden = (svg) => {
	svg.setAttribute("aria-hidden", "true");
	return svg;
};
function RowActions(props) {
	const s = props.session;
	const archived = () => s.card().status === "archived";
	const act = (fn) => () => {
		rowHover.close();
		fn();
	};
	const moveTo = (status) => {
		cardEl(s.id)?.focus({ preventScroll: true });
		const moving = moveCard(s, status);
		refocus(s.id);
		moving.then((moved) => moved && refocus(s.id));
	};
	var _el$41 = getNextElement(_tmpl$10$1);
	var _el$42 = _el$41.firstChild;
	var [_el$43, _el$44] = getNextMarker(_el$42.nextSibling);
	var _el$45 = _el$43.nextSibling;
	var [_el$46, _el$47] = getNextMarker(_el$45.nextSibling);
	var _el$48 = _el$46.nextSibling;
	var [_el$49, _el$50] = getNextMarker(_el$48.nextSibling);
	insert(_el$41, createComponent(Button, {
		variant: "ghost",
		size: "sm",
		"aria-label": "Open",
		get onClick() {
			return act(() => go({
				tab: s.id,
				drawer: true
			}));
		},
		get children() {
			return [
				memo(() => {
					return hidden(icons.terminal());
				}),
				"Open",
				createComponent(Kbd, {
					"aria-hidden": "true",
					children: "↵"
				})
			];
		}
	}), _el$43, _el$44);
	insert(_el$41, createComponent(Button, {
		variant: "ghost",
		size: "sm",
		get onClick() {
			return act(() => go({ palette: `rename:${s.id}` }));
		},
		get children() {
			return [memo(() => {
				return icons.edit();
			}), "Rename"];
		}
	}), _el$46, _el$47);
	insert(_el$41, createComponent(Button, {
		variant: "ghost",
		size: "sm",
		class: "ml-auto",
		get onClick() {
			return act(() => moveTo(archived() ? "backlog" : "archived"));
		},
		get children() {
			return [createComponent(StatusGlyph, { get status() {
				return archived() ? "backlog" : "archived";
			} }), memo(() => {
				return archived() ? "Restore" : "Archive";
			})];
		}
	}), _el$49, _el$50);
	return _el$41;
}
function RowHovercardHost() {
	const onScroll = (e) => {
		const board = document.getElementById("board");
		if (rowHover.isOpen() && e.target instanceof Node && board?.contains(e.target)) rowHover.close();
	};
	const onDrag = () => rowHover.isOpen() && rowHover.close();
	addEventListener("scroll", onScroll, true);
	addEventListener("dragstart", onDrag, true);
	onCleanup(() => {
		removeEventListener("scroll", onScroll, true);
		removeEventListener("dragstart", onDrag, true);
	});
	createEffect(cardMenuOpen, (open) => {
		if (open && rowHover.isOpen()) rowHover.close();
	});
	return createComponent(HoverCard, {
		controller: rowHover,
		delay: 400,
		closeDelay: 120,
		get disabled() {
			return cardMenuOpen();
		},
		onOpenChange: (open, details) => open && details.reason === "trigger-focus" && details.cancel(),
		onPayloadChange: (payload) => setShown$1(payload),
		get children() {
			return createComponent(HoverCardContent, {
				class: "row-hovercard w-90 max-w-[calc(100vw-1rem)]",
				side: "bottom",
				align: "start",
				role: "dialog",
				get "aria-label"() {
					return memo(() => {
						return !!shown$1();
					})() ? displayTitle(shown$1().name()) : void 0;
				},
				onKeyDown: onTab,
				children: (state) => createComponent(Show, {
					get when() {
						return state.payload;
					},
					keyed: true,
					children: (s) => [createComponent(RowDetails, { session: s }), createComponent(RowActions, { session: s })]
				})
			});
		}
	});
}
// src/app/board/selected.ts
function isOpenCard(id, active, drawer) {
	return drawer && active?.id === id;
}
// src/app/board/view.tsx
var _tmpl$ = /* @__PURE__ */ template(`<i>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span class="card-agent inline-flex flex-none [&amp;_svg]:size-3">`);
var _tmpl$3 = /* @__PURE__ */ template(`<div class="card-tags flex flex-wrap gap-1">`);
var _tmpl$4 = /* @__PURE__ */ template(`<a target=_blank rel="noopener noreferrer">`);
var _tmpl$5 = /* @__PURE__ */ template(`<span class="pr-badge-pair inline-flex flex-none"><!$><!/><a target=_blank rel="noopener noreferrer"title="Open on GitHub">↗`);
var _tmpl$6 = /* @__PURE__ */ template(`<span>`);
var _tmpl$7 = /* @__PURE__ */ template(`<div class="row-line1 flex min-w-0 items-center gap-2 leading-5"><!$><!/><!$><!/><span class="card-title min-w-0 flex-1 truncate font-medium"></span><span class="row-since flex-none text-[.75rem] text-muted-foreground tabular-nums"></span><!$><!/>`);
var _tmpl$8 = /* @__PURE__ */ template(`<div class="row-line2 flex min-w-0 items-center gap-2 pl-[1.375rem] text-[.75rem] leading-4 text-muted-foreground"><span></span><!$><!/><!$><!/>`);
var _tmpl$9 = /* @__PURE__ */ template(`<span class="flex flex-none items-center text-muted-foreground">`);
var _tmpl$10 = /* @__PURE__ */ template(`<span class="row-pr-mark inline-flex flex-none items-center gap-0.5 tabular-nums [&amp;_svg]:size-3 data-[state=closed]:text-[#be123c] dark:data-[state=closed]:text-[#fda4af] data-[state=merged]:text-[#6d28d9] dark:data-[state=merged]:text-[#c4b5fd] data-[state=open]:text-[#15803d] dark:data-[state=open]:text-[#86efac]"><!$><!/><!$><!/>`);
var _tmpl$11 = /* @__PURE__ */ template(`<span class="row-tag-dots inline-flex flex-none items-center gap-[.1875rem]">`);
var _tmpl$12 = /* @__PURE__ */ template(`<i class="size-2 rounded-full bg-(--tag)"aria-hidden=true>`);
var _tmpl$13 = /* @__PURE__ */ template(`<span class="card-project-badge inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-sm px-0.5 font-semibold text-[.5625rem] leading-none tracking-wide"aria-hidden=true>`);
var _tmpl$14 = /* @__PURE__ */ template(`<div class="card-head flex min-w-0 items-center gap-2 text-[.75rem] text-muted-foreground"><!$><!/><span class="card-project min-w-0 flex-1 truncate"></span><span class="card-status flex shrink-0 items-center gap-1.5"><!$><!/><span class=card-status-name></span><span class="card-since tabular-nums">`);
var _tmpl$15 = /* @__PURE__ */ template(`<span class="card-title line-clamp-2 min-w-0 wrap-anywhere in-[.expanded]:line-clamp-none">`);
var _tmpl$16 = /* @__PURE__ */ template(`<div class="card-meta flex min-w-0 items-center gap-1.5 text-[.75rem] text-muted-foreground [&amp;_span]:truncate"><!$><!/><span class="min-w-0 flex-1"></span><!$><!/>`);
var _tmpl$17 = /* @__PURE__ */ template(`<div class="card-prs flex flex-wrap items-center gap-1">`);
var _tmpl$18 = /* @__PURE__ */ template(`<div>`);
var _tmpl$19 = /* @__PURE__ */ template(`<div class="card-note line-clamp-2 text-[.75rem] wrap-anywhere text-muted-foreground in-[.expanded]:line-clamp-none">`);
var _tmpl$20 = /* @__PURE__ */ template(`<span class="col-count font-normal text-muted-foreground">`);
var _tmpl$21 = /* @__PURE__ */ template(`<header><!$><!/><!$><!/>`);
var _tmpl$22 = /* @__PURE__ */ template(`<section>`);
var _tmpl$23 = /* @__PURE__ */ template(`<div class="focus-top board-cards fade-y flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [&amp;.fade-bottom]:[--fade-b:4rem] [&amp;.fade-top]:[--fade-t:2.5rem]">`);
var _tmpl$24 = /* @__PURE__ */ template(`<div class="focus-bottom board-cards fade-y flex max-h-1/2 min-h-0 flex-none flex-col gap-1 overflow-y-auto [&amp;.fade-bottom]:[--fade-b:3rem] [&amp;.fade-top]:[--fade-t:2rem]">`);
var _tmpl$25 = /* @__PURE__ */ template(`<p class="focus-empty m-0 px-3 py-6 text-center text-[.8125rem] text-muted-foreground">Nothing needs you`);
var _tmpl$26 = /* @__PURE__ */ template(`<div class="board-onboarding flex min-w-0 flex-1 flex-col items-center justify-center gap-4 p-6 text-center text-balance"><div class="flex max-w-96 flex-col items-center gap-2"><div class="mb-2 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"></div><h2 class="m-0 text-sm font-medium tracking-tight">Connect your agents</h2><p class="m-0 text-sm/relaxed text-muted-foreground">Cards move on their own when your coding agent reports what it is doing. Let Claude Code wire up its own hooks to get started.</p></div><div class="flex w-full max-w-96 justify-center gap-2"><!$><!/><!$><!/></div><a class="inline-flex h-7 items-center gap-1 px-2.5 text-[.8rem] font-medium text-muted-foreground no-underline underline-offset-4 hover:underline"target=_blank rel="noopener noreferrer">Learn more<!$><!/>`);
var _tmpl$27 = /* @__PURE__ */ template(`<section id=board aria-label=Board><!$><!/><!$><!/>`);
var [shown, setShown] = syncSignal(false);
var [drawer, setDrawer] = syncSignal(false);
var [drawerExpanded, setDrawerExpanded] = syncSignal(false);
function toggleDrawerExpanded() {
	if (!drawer()) return;
	setDrawerExpanded(!drawerExpanded());
}
var reopenExpanded = false;
function closeDrawer() {
	reopenExpanded = drawerExpanded();
	go({ drawer: false });
}
var [viewTurn, setViewTurn] = syncSignal({});
var [now, setNow] = syncSignal(Math.floor(Date.now() / 1e3));
var [onboarded, setOnboarded] = syncSignal(current.saved.boardOnboarded);
var [layout, setLayout] = syncSignal(current.saved.boardLayout);
var COLLAPSED_KEY = "tabsh.boardCollapsed";
function loadCollapsed() {
	try {
		const raw = JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? "[\"archived\"]");
		return Array.isArray(raw) ? raw.map(asStatus) : [];
	} catch {
		return [];
	}
}
var [collapsed, setCollapsed] = syncSignal(loadCollapsed());
function toggleCollapsed(status) {
	const rest = collapsed().filter((x) => x !== status);
	const next = rest.length < collapsed().length ? rest : [...rest, status];
	setCollapsed(next);
	try {
		localStorage.setItem(COLLAPSED_KEY, JSON.stringify(next));
	} catch {}
}
var board = () => document.getElementById("board");
var CARD_DRAG = "application/x-tabsh-card";
var newCard = () => void newSession();
function setNewCard(fn) {
	newCard = fn;
}
var boardOpen = () => shown();
function FilterButton() {
	const board = shown;
	const ready = onboarded;
	return createComponent(FilterControls, { get visible() {
		return memo(() => {
			return !!board();
		})() ? ready() : board();
	} });
}
function setBoardLayout(next) {
	saveSetting("boardLayout", next);
}
function cycleBoard() {
	if (drawerExpanded()) setDrawerExpanded(false);
	else if (!boardOpen()) go({
		view: "board",
		drawer: !!store.active
	});
	else setBoardLayout(nextLayout(layout()));
}
function toggleBoard() {
	if (drawerExpanded()) setDrawerExpanded(false);
	else if (!boardOpen()) go({
		view: "board",
		drawer: !!store.active
	});
	else if (drawer()) setDrawerExpanded(true);
	else if (store.active) go({ drawer: true });
}
function showBoard(open) {
	if (open) {
		setShown(true);
		return;
	}
	closeFilterMenu();
	setShown(false);
	setDrawerExpanded(false);
	if (!drawer()) setViewTurn({});
}
var StatusGlyph = (props) => (() => {
	var _el$ = getNextElement(_tmpl$);
	insert(_el$, scope(() => {
		return glyph(props.status);
	}));
	effect(() => {
		return {
			e: readShallow(cn(STATUS_GLYPH, props.class)),
			t: props.status
		};
	}, ({ e, t }, _p$) => {
		className(_el$, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$, "data-status", t);
	});
	return _el$;
})();
var STATUS_TEXT = "text-muted-foreground data-[status^=needs]:text-[#b45309] dark:data-[status^=needs]:text-needs-input";
var measures = /* @__PURE__ */ new WeakMap();
function updateBoardFades() {
	const el = board();
	if (!el) return;
	const end = el.scrollWidth - el.clientWidth;
	el.classList.toggle("fade-left", el.scrollLeft > 1);
	el.classList.toggle("fade-right", el.scrollLeft < end - 1);
	const bottom = el.scrollHeight - el.clientHeight;
	el.classList.toggle("fade-top", el.scrollTop > 1);
	el.classList.toggle("fade-bottom", el.scrollTop < bottom - 1);
}
function updateListFades(list) {
	const end = list.scrollHeight - list.clientHeight;
	list.classList.toggle("fade-top", list.scrollTop > 1);
	list.classList.toggle("fade-bottom", list.scrollTop < end - 1);
}
var listSized = new ResizeObserver((entries) => {
	for (const e of entries) {
		const list = e.target.closest(".board-cards");
		if (list) updateListFades(list);
	}
});
var resized = new ResizeObserver(() => {
	updateBoardFades();
	for (const c of board().querySelectorAll(".board-card")) measures.get(c)?.();
});
var LONG_PRESS_MS = 500;
var swallowClickUntil = 0;
var PRESS_SLOP_PX = 8;
var FRAME = "cursor-pointer text-[.8125rem] outline-none aria-[current=true]:bg-background aria-[current=true]:border-border aria-[current=true]:shadow-xs aria-[current=true]:[--muted-foreground:color-mix(in_srgb,var(--foreground)_75%,var(--background))] [&.dragging]:opacity-40 pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none] [&.drop-before]:relative [&.drop-before]:before:pointer-events-none [&.drop-before]:before:absolute [&.drop-before]:before:h-0.5 [&.drop-before]:before:rounded-[1px] [&.drop-before]:before:bg-muted-foreground [&.drop-before]:before:content-['']";
function CardFrame(props) {
	const s = props.session;
	let el;
	const openMenu = (x, y) => openCardMenu(s, el, x, y);
	let press = null;
	const cancelPress = () => {
		if (press) window.clearTimeout(press.timer);
		press = null;
	};
	onCleanup(cancelPress);
	const frame = (hover) => createComponent(Dynamic, {
		get component() {
			return props.item ? ItemArticle : "article";
		},
		ref: [(node) => {
			el = node;
			props.ref?.(node);
		}, ...hover ? [hover.ref] : []],
		get onPointerEnter() {
			return hover?.onPointerEnter;
		},
		get onPointerLeave() {
			return hover?.onPointerLeave;
		},
		get "aria-labelledby"() {
			return memo(() => {
				return !!props.item;
			})() ? rowTitleId(s.id) : void 0;
		},
		get "class"() {
			return cn(FRAME, props.class);
		},
		get draggable() {
			return props.still ? void 0 : "true";
		},
		tabindex: "0",
		"aria-haspopup": "menu",
		"aria-keyshortcuts": "Shift+F10 ContextMenu",
		get "aria-current"() {
			return isOpenCard(s.id, store.active, drawer()) ? "true" : void 0;
		},
		get "data-id"() {
			return s.id;
		},
		onContextMenu: (e) => {
			e.preventDefault();
			openMenu(e.clientX, e.clientY);
		},
		onPointerDown: (e) => {
			if (e.pointerType !== "touch" || !e.isPrimary) return;
			if (e.target.closest("button, a, input")) return;
			cancelPress();
			const { pointerId: id, clientX: x, clientY: y } = e;
			press = {
				id,
				x,
				y,
				timer: window.setTimeout(() => {
					press = null;
					swallowClickUntil = performance.now() + 800;
					openMenu(x, y);
				}, LONG_PRESS_MS)
			};
		},
		onPointerMove: (e) => {
			if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > PRESS_SLOP_PX) cancelPress();
		},
		onPointerUp: (e) => {
			if (press && e.pointerId === press.id) cancelPress();
		},
		onPointerCancel: cancelPress,
		onClick: () => go({
			tab: s.id,
			drawer: true
		}),
		onKeyDown: (e) => {
			if (e.target !== el) return;
			if (e.key === "Enter") {
				el.click();
				return;
			}
			if (props.item && e.key === " " && !(e.shiftKey || e.altKey || e.ctrlKey || e.metaKey)) {
				e.preventDefault();
				openRowHovercard(s, el);
				return;
			}
			if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return;
			e.preventDefault();
			const r = el.getBoundingClientRect();
			openMenu(r.right - 8, r.top + 8);
		},
		onDragStart: (e) => {
			e.dataTransfer?.setData(CARD_DRAG, s.id);
			el.classList.add("dragging");
		},
		onDragEnd: () => {
			el.classList.remove("dragging");
			clearDropMarks();
		},
		get children() {
			return props.children;
		}
	});
	if (!props.item) return frame();
	return createComponent(HoverCardTrigger, {
		controller: rowHover,
		payload: s,
		render: (trigger) => frame(trigger)
	});
}
var rowTitleId = (id) => `row-title-${id}`;
var ItemArticle = (p) => createComponent(Item, merge({
	as: "article",
	size: "sm"
}, p, { get "class"() {
	return p.class;
} }));
function AgentIcon(props) {
	const card = props.session.card;
	const agent = createMemo(() => card().agent);
	return createComponent(Show, {
		get when() {
			return agent();
		},
		keyed: true,
		children: (name) => (() => {
			var _el$2 = getNextElement(_tmpl$2);
			setAttribute(_el$2, "title", name);
			insert(_el$2, scope(() => {
				return providerIcon(name)();
			}));
			return _el$2;
		})()
	});
}
function tagBox(tags) {
	if (!tags.length) return null;
	var _el$3 = getNextElement(_tmpl$3);
	insert(_el$3, scope(() => {
		return tags.map((t) => tagBadge(t));
	}));
	return _el$3;
}
function PrBadges(props) {
	const shown = createMemo(() => boardPrBadges(props.prs, { all: !!props.onOpen }));
	const onClick = (e) => {
		e.stopPropagation();
		const open = props.onOpen;
		if (!open || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
		e.preventDefault();
		open();
	};
	return [createComponent(For, {
		get each() {
			return shown().badges;
		},
		children: (badge) => {
			const label = () => (() => {
				var _el$4 = getNextElement(_tmpl$4);
				var _o$ = getOwner();
				var _ref$ = listen("click", onClick);
				(typeof _ref$ === "function" || Array.isArray(_ref$)) && ref(() => {
					return _ref$;
				}, _el$4);
				insert(_el$4, scope(() => {
					return badge.label;
				}));
				effect(() => {
					return {
						e: readShallow(cn(PR_BADGE, props.onOpen && "rounded-r-none")),
						t: badge.url,
						a: badge.state
					};
				}, ({ e, t, a }, _p$) => {
					className(_el$4, e, _p$?.e);
					t !== _p$?.t && setAttribute(_el$4, "href", t);
					a !== _p$?.a && setAttribute(_el$4, "data-state", a);
					claimElement(_el$4, _o$);
				});
				return _el$4;
			})();
			return memo(() => {
				return memo(() => {
					return !!props.onOpen;
				})() ? (() => {
					var _el$5 = getNextElement(_tmpl$5);
					var _el$6 = _el$5.firstChild;
					var [_el$7, _el$8] = getNextMarker(_el$6.nextSibling);
					var _el$9 = _el$7.nextSibling;
					var _o$2 = getOwner();
					insert(_el$5, scope(() => {
						return label();
					}), _el$7, _el$8);
					var _ref$2 = listen("click", (e) => e.stopPropagation());
					(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && ref(() => {
						return _ref$2;
					}, _el$9);
					effect(() => {
						return {
							e: readShallow(PR_GITHUB),
							t: badge.url,
							a: badge.state,
							o: `Open #${badge.number} on GitHub`
						};
					}, ({ e, t, a, o }, _p$) => {
						className(_el$9, e, _p$?.e);
						t !== _p$?.t && setAttribute(_el$9, "href", t);
						a !== _p$?.a && setAttribute(_el$9, "data-state", a);
						o !== _p$?.o && setAttribute(_el$9, "aria-label", o);
						claimElement(_el$9, _o$2);
					});
					return _el$5;
				})() : label();
			});
		}
	}), createComponent(Show, {
		get when() {
			return shown().more;
		},
		children: (more) => (() => {
			var _el$10 = getNextElement(_tmpl$6);
			insert(_el$10, scope(() => {
				return more().label;
			}));
			effect(() => {
				return {
					e: readShallow(cn(META, "pr-more flex-none tabular-nums")),
					t: more().title
				};
			}, ({ e, t }, _p$) => {
				className(_el$10, e, _p$?.e);
				t !== _p$?.t && setAttribute(_el$10, "title", t);
			});
			return _el$10;
		})()
	})];
}
var agentIcons = () => false;
var PR_MARK = "row-pr-mark inline-flex flex-none items-center gap-0.5 tabular-nums [&_svg]:size-3 data-[state=closed]:text-[#be123c] dark:data-[state=closed]:text-[#fda4af] data-[state=merged]:text-[#6d28d9] dark:data-[state=merged]:text-[#c4b5fd] data-[state=open]:text-[#15803d] dark:data-[state=open]:text-[#86efac]";
var PR_GITHUB = cn(PR_BADGE.replace(/^pr-badge /, ""), "pr-github rounded-l-none border-l border-current/25 px-[.3rem] hover:underline");
function Row(props) {
	const s = props.session;
	const card = s.card;
	const name = s.name;
	const tags = s.tags;
	const time = now;
	const status = createMemo(() => card().status);
	const project = createMemo(() => projectOf(card()));
	const line2 = createMemo(() => rowLine2(card()));
	const mark = createMemo(() => prMark(card().prs));
	return createComponent(CardFrame, {
		session: s,
		item: true,
		get still() {
			return props.still;
		},
		class: "board-card board-row min-h-10 flex-col flex-nowrap items-stretch justify-center gap-0 rounded-md border-0 bg-transparent aria-[current=true]:bg-[color-mix(in_srgb,var(--foreground)_6%,var(--background))] aria-[current=true]:inset-ring-1 aria-[current=true]:inset-ring-ring aria-[current=true]:shadow-none px-2 py-1 text-[.8125rem] hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] focus-visible:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] [&.drop-before]:before:inset-x-0 [&.drop-before]:before:top-[calc(-.125rem-1px)]",
		get children() {
			return [(() => {
				var _el$11 = getNextElement(_tmpl$7);
				var _el$12 = _el$11.firstChild;
				var [_el$13, _el$14] = getNextMarker(_el$12.nextSibling);
				var _el$15 = _el$13.nextSibling;
				var [_el$16, _el$17] = getNextMarker(_el$15.nextSibling);
				var _el$18 = _el$16.nextSibling;
				var _el$19 = _el$18.nextSibling;
				var _el$20 = _el$19.nextSibling;
				var [_el$21, _el$22] = getNextMarker(_el$20.nextSibling);
				insert(_el$11, createComponent(StatusGlyph, { get status() {
					return status();
				} }), _el$13, _el$14);
				insert(_el$11, createComponent(ProjectBadge, { get name() {
					return project();
				} }), _el$16, _el$17);
				insert(_el$18, scope(() => {
					return displayTitle(name());
				}));
				insert(_el$19, scope(() => {
					return since(card().statusAt, time());
				}));
				insert(_el$11, scope((() => {
					var _c$ = memo(() => {
						return !!agentIcons();
					});
					return () => {
						return _c$() ? (() => {
							var _el$31 = getNextElement(_tmpl$9);
							insert(_el$31, createComponent(AgentIcon, { session: s }));
							return _el$31;
						})() : void 0;
					};
				})()), _el$21, _el$22);
				effect(() => rowTitleId(s.id), (_v$) => {
					setAttribute(_el$18, "id", _v$);
				});
				return _el$11;
			})(), (() => {
				var _el$23 = getNextElement(_tmpl$8);
				var _el$24 = _el$23.firstChild;
				var _el$25 = _el$24.nextSibling;
				var [_el$26, _el$27] = getNextMarker(_el$25.nextSibling);
				var _el$28 = _el$26.nextSibling;
				var [_el$29, _el$30] = getNextMarker(_el$28.nextSibling);
				insert(_el$24, scope(() => {
					return line2().text;
				}));
				insert(_el$23, scope((() => {
					var _c$2 = memo(() => {
						return !!mark();
					});
					return () => {
						return _c$2() ? (() => {
							var _el$32 = getNextElement(_tmpl$10);
							var _el$33 = _el$32.firstChild;
							var [_el$34, _el$35] = getNextMarker(_el$33.nextSibling);
							var _el$36 = _el$34.nextSibling;
							var [_el$37, _el$38] = getNextMarker(_el$36.nextSibling);
							insert(_el$32, scope(() => {
								return icons.gitPullRequest();
							}), _el$34, _el$35);
							insert(_el$32, scope(() => {
								return mark().label;
							}), _el$37, _el$38);
							effect(() => mark().state, (_v$) => {
								setAttribute(_el$32, "data-state", _v$);
							});
							return _el$32;
						})() : void 0;
					};
				})()), _el$26, _el$27);
				insert(_el$23, scope((() => {
					var _c$3 = memo(() => {
						return !!tags().length;
					});
					return () => {
						return _c$3() ? (() => {
							var _el$39 = getNextElement(_tmpl$11);
							insert(_el$39, createComponent(For, {
								get each() {
									return tags();
								},
								children: (tag) => (() => {
									var _el$40 = getNextElement(_tmpl$12);
									effect(() => tagColor(tag), (_v$) => {
										setStyleProperty(_el$40, "--tag", _v$);
									});
									return _el$40;
								})()
							}));
							effect(() => tags().join(", "), (_v$) => {
								setAttribute(_el$39, "title", _v$);
							});
							return _el$39;
						})() : void 0;
					};
				})()), _el$29, _el$30);
				effect(() => {
					return {
						e: readShallow(cn("row-line2-text min-w-0 flex-1 truncate", {
							[STATUS_TEXT]: line2().kind === "status",
							"text-destructive": line2().kind === "pr-error"
						})),
						t: line2().kind,
						a: status()
					};
				}, ({ e, t, a }, _p$) => {
					className(_el$24, e, _p$?.e);
					t !== _p$?.t && setAttribute(_el$24, "data-kind", t);
					a !== _p$?.a && setAttribute(_el$24, "data-status", a);
				});
				return _el$23;
			})()];
		}
	});
}
var META = "card-meta flex min-w-0 items-center gap-1.5 text-[.75rem] text-muted-foreground [&_span]:truncate";
var NOTE = "card-note line-clamp-2 text-[.75rem] wrap-anywhere text-muted-foreground in-[.expanded]:line-clamp-none";
function ProjectBadge(props) {
	const color = () => tagColor(props.name);
	var _el$41 = getNextElement(_tmpl$13);
	insert(_el$41, scope(() => {
		return projectInitials(props.name);
	}));
	effect(() => {
		return {
			e: color(),
			t: `color-mix(in srgb, ${color()} 15%, transparent)`
		};
	}, ({ e, t }, _p$) => {
		e !== _p$?.e && setStyleProperty(_el$41, "color", e);
		t !== _p$?.t && setStyleProperty(_el$41, "background-color", t);
	});
	return _el$41;
}
function Card(props) {
	const s = props.session;
	const card = s.card;
	const name = s.name;
	const tags = s.tags;
	const time = now;
	const status = createMemo(() => card().status);
	const note = createMemo(() => card().note);
	const project = createMemo(() => projectOf(card()));
	const [open, setOpen] = syncSignal(false);
	const [cut, setCut] = syncSignal(false);
	let el;
	const measure = () => {
		const texts = [...el.querySelectorAll(".card-title, .card-note")];
		const heights = () => texts.map((t) => t.clientHeight);
		el.classList.remove("expanded");
		const clamped = heights();
		el.classList.add("expanded");
		const full = heights();
		el.classList.toggle("expanded", open());
		setCut(full.some((h, j) => h > clamped[j] + 1));
	};
	createEffect(open, (o) => {
		el.classList.toggle("expanded", o);
	});
	createEffect(() => [name(), note()], () => {
		requestAnimationFrame(measure);
	});
	return createComponent(CardFrame, {
		session: s,
		class: "board-card flex flex-col gap-1.5 rounded-md border border-border bg-card px-3 py-2.5 [contain:inline-size] text-card-foreground hover:bg-accent focus-visible:bg-accent [&.drop-before]:before:-inset-x-px [&.drop-before]:before:top-[calc(-.25rem-2px)] [&.drop-before]:first:before:top-[calc(-.125rem-1px)]",
		ref: (node) => {
			el = node;
			measures.set(node, measure);
		},
		get children() {
			return [
				(() => {
					var _el$42 = getNextElement(_tmpl$14);
					var _el$43 = _el$42.firstChild;
					var [_el$44, _el$45] = getNextMarker(_el$43.nextSibling);
					var _el$46 = _el$44.nextSibling;
					var _el$47 = _el$46.nextSibling;
					var _el$48 = _el$47.firstChild;
					var [_el$49, _el$50] = getNextMarker(_el$48.nextSibling);
					var _el$51 = _el$49.nextSibling;
					var _el$52 = _el$51.nextSibling;
					insert(_el$42, createComponent(ProjectBadge, { get name() {
						return project();
					} }), _el$44, _el$45);
					insert(_el$46, scope(() => {
						return project();
					}));
					insert(_el$47, createComponent(StatusGlyph, { get status() {
						return status();
					} }), _el$49, _el$50);
					insert(_el$51, scope(() => {
						return STATUS_NAMES[status()];
					}));
					insert(_el$52, scope(() => {
						return since(card().statusAt, time());
					}));
					return _el$42;
				})(),
				(() => {
					var _el$53 = getNextElement(_tmpl$15);
					insert(_el$53, scope(() => {
						return name();
					}));
					return _el$53;
				})(),
				(() => {
					var _el$54 = getNextElement(_tmpl$16);
					var _el$55 = _el$54.firstChild;
					var [_el$56, _el$57] = getNextMarker(_el$55.nextSibling);
					var _el$58 = _el$56.nextSibling;
					var _el$59 = _el$58.nextSibling;
					var [_el$60, _el$61] = getNextMarker(_el$59.nextSibling);
					insert(_el$54, scope(() => {
						return icons.folder();
					}), _el$56, _el$57);
					insert(_el$58, scope(() => {
						return shortPath(card().cwd) || "~";
					}));
					insert(_el$54, createComponent(AgentIcon, { session: s }), _el$60, _el$61);
					return _el$54;
				})(),
				createComponent(Show, {
					get when() {
						return card().branch;
					},
					children: (branch) => (() => {
						var _el$63 = getNextElement(_tmpl$18);
						insert(_el$63, scope(() => {
							return branch();
						}));
						effect(() => readShallow(cn(META, "card-branch")), (_v$, _$p) => {
							className(_el$63, _v$, _$p);
						});
						return _el$63;
					})()
				}),
				createComponent(Show, {
					get when() {
						return card().prs.length;
					},
					get children() {
						var _el$62 = getNextElement(_tmpl$17);
						insert(_el$62, createComponent(PrBadges, { get prs() {
							return card().prs;
						} }));
						return _el$62;
					}
				}),
				memo(() => {
					return tagBox(tags());
				}),
				createComponent(Show, {
					get when() {
						return note();
					},
					children: (text) => (() => {
						var _el$64 = getNextElement(_tmpl$19);
						insert(_el$64, scope(() => {
							return text();
						}));
						return _el$64;
					})()
				}),
				createComponent(Show, {
					get when() {
						return card().cleanupNote;
					},
					children: (text) => (() => {
						var _el$65 = getNextElement(_tmpl$18);
						insert(_el$65, scope(() => {
							return text();
						}));
						effect(() => readShallow(cn(NOTE, "card-cleanup-note")), (_v$, _$p) => {
							className(_el$65, _v$, _$p);
						});
						return _el$65;
					})()
				}),
				createComponent(Show, {
					get when() {
						return card().prError;
					},
					children: (err) => (() => {
						var _el$66 = getNextElement(_tmpl$18);
						insert(_el$66, scope(() => {
							return err();
						}));
						effect(() => readShallow(cn(NOTE, "card-pr-error text-destructive")), (_v$, _$p) => {
							className(_el$66, _v$, _$p);
						});
						return _el$66;
					})()
				}),
				createComponent(Show, {
					get when() {
						return cut() || open();
					},
					get children() {
						return createComponent(Button, {
							variant: "link",
							size: "xs",
							class: "card-more h-auto self-start p-0 text-xs font-normal text-muted-foreground underline underline-offset-2 hover:text-foreground focus-visible:text-foreground focus-visible:ring-0",
							ref: [listen("click", (e) => {
								e.stopPropagation();
								setOpen(!open());
							}), listen("keydown", (e) => e.stopPropagation())],
							get children() {
								return open() ? "Show less" : "Show more";
							}
						});
					}
				})
			];
		}
	});
}
function cardBefore(list, y) {
	for (const c of list.querySelectorAll(".board-card:not(.dragging)")) {
		const r = c.getBoundingClientRect();
		if (y < r.top + r.height / 2) return c;
	}
	return null;
}
function clearDropMarks() {
	for (const x of board().querySelectorAll(".drop-before, .drop-end, .drop-into")) x.classList.remove("drop-before", "drop-end", "drop-into");
}
function endDrag() {
	clearDropMarks();
	for (const x of board().querySelectorAll(".dragging")) x.classList.remove("dragging");
}
var cards = () => store.sessions.map((s) => ({
	s,
	id: s.id,
	card: s.card()
}));
async function move(id, status, beforeId) {
	const s = store.sessions.find((x) => x.id === id);
	if (!s) return;
	const ids = dropOrder(cards(), id, status, beforeId);
	orderTabs(ids);
	api("PUT", "/order", { ids }).catch(() => {});
	if (s.card().status !== status) await setStatus(s, status).catch(console.error);
}
function moveToTop(s, status) {
	const first = cards().find((x) => x.id !== s.id && x.card.status === status);
	return move(s.id, status, first?.id ?? null);
}
var ADDABLE = ["backlog", "in_progress"];
function NewCardButton(props) {
	const { status, name } = props;
	return createComponent(Button, {
		ref: (btn) => {
			if (status === "backlog") keyHint(btn, `New card in ${name}`, "keyNewCard");
		},
		variant: "ghost",
		size: "icon-xs",
		class: "ml-auto text-muted-foreground",
		title: `New card in ${name}`,
		"aria-label": `New card in ${name}`,
		onClick: () => newCard(status),
		get children() {
			return icons.plus();
		}
	});
}
function GroupName(props) {
	return [
		createComponent(StatusGlyph, { get status() {
			return props.status;
		} }),
		(() => {
			var _el$67 = getNextElement(_tmpl$6);
			insert(_el$67, scope(() => {
				return props.name;
			}));
			effect(() => readShallow(cn("col-name", props.strip && "[writing-mode:vertical-rl]")), (_v$, _$p) => {
				className(_el$67, _v$, _$p);
			});
			return _el$67;
		})(),
		(() => {
			var _el$68 = getNextElement(_tmpl$20);
			insert(_el$68, scope(() => {
				return props.count;
			}));
			return _el$68;
		})()
	];
}
function GroupHeading(props) {
	var _el$69 = getNextElement(_tmpl$21);
	var _el$70 = _el$69.firstChild;
	var [_el$71, _el$72] = getNextMarker(_el$70.nextSibling);
	var _el$73 = _el$71.nextSibling;
	var [_el$74, _el$75] = getNextMarker(_el$73.nextSibling);
	insert(_el$69, createComponent(CollapsibleTrigger, { render: (trigger) => createComponent(Button, merge(trigger, {
		variant: "ghost",
		get "class"() {
			return cn("col-toggle h-auto min-w-0 flex-1 cursor-pointer justify-start gap-2 self-stretch rounded-[inherit] py-0 pr-0 pl-2 text-[.8125rem] font-medium hover:bg-transparent focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid aria-expanded:bg-transparent dark:hover:bg-transparent [&>svg:first-child]:size-3.5! [&>svg:first-child]:text-muted-foreground [&>svg:first-child]:transition-transform aria-[expanded=false]:[&>svg:first-child]:-rotate-90", props.toggleClass);
		},
		get children() {
			return [memo(() => {
				return icons.chevronDown();
			}), createComponent(GroupName, {
				get status() {
					return props.status;
				},
				get name() {
					return props.name;
				},
				get count() {
					return props.count;
				},
				get strip() {
					return props.strip;
				}
			})];
		}
	})) }), _el$71, _el$72);
	insert(_el$69, scope((() => {
		var _c$4 = memo(() => {
			return !!ADDABLE.includes(props.status);
		});
		return () => {
			return _c$4() ? createComponent(NewCardButton, {
				get status() {
					return props.status;
				},
				get name() {
					return props.name;
				}
			}) : ADDABLE.includes(props.status);
		};
	})()), _el$74, _el$75);
	effect(() => readShallow(props.class), (_v$, _$p) => {
		className(_el$69, _v$, _$p);
	});
	return _el$69;
}
function bindScroller(list) {
	list.addEventListener("scroll", () => updateListFades(list), { passive: true });
	listSized.observe(list);
	const cardsMoved = new MutationObserver((changes) => {
		for (const c of changes) {
			for (const n of c.addedNodes) if (n instanceof Element) listSized.observe(n);
			for (const n of c.removedNodes) if (n instanceof Element) listSized.unobserve(n);
		}
		updateListFades(list);
	});
	cardsMoved.observe(list, { childList: true });
	for (const c of list.children) listSized.observe(c);
	return () => {
		cardsMoved.disconnect();
		listSized.unobserve(list);
		for (const c of list.children) listSized.unobserve(c);
	};
}
function Column(props) {
	const { status, name, columns, asList } = props;
	const folds = collapsed;
	const foldable = asList || status === "archived";
	const folded = () => foldable && folds().includes(status);
	const count = () => String(columns()[status].length);
	let list;
	let col;
	const bindList = (el) => {
		list = el;
		unbindList = bindScroller(el);
	};
	let unbindList = () => {};
	onCleanup(() => {
		unbindList();
		resized.unobserve(col);
	});
	const cardsClass = cn("board-cards flex flex-col [&.drop-end]:after:block [&.drop-end]:after:h-0.5 [&.drop-end]:after:rounded-[1px] [&.drop-end]:after:bg-muted-foreground [&.drop-end]:after:content-['']", asList ? "min-h-0 flex-none gap-1 p-0" : "fade-y min-h-12 flex-1 gap-2 overflow-y-auto rounded-lg p-0.5 [&.fade-bottom]:[--fade-b:4rem] [&.fade-top]:[--fade-t:4rem]");
	const items = () => createComponent(For, {
		get each() {
			return columns()[status];
		},
		children: (s) => asList ? createComponent(Row, { session: s }) : createComponent(Card, { session: s })
	});
	const strip = () => !asList && folded();
	const headerClass = () => cn("flex min-h-9 items-center gap-2 text-[.8125rem] font-medium", asList ? "sticky top-0 z-1 mb-0.5 rounded-md bg-muted pr-1 in-[.drop-into]:shadow-[inset_0_0_0_1px_var(--muted-foreground)]" : strip() ? "flex-1 p-0 in-[.drop-into]:rounded-lg in-[.drop-into]:shadow-[inset_0_0_0_2px_var(--muted-foreground)]" : "px-1 pt-1 pb-2");
	const Foldable = () => createComponent(Collapsible, {
		class: "contents",
		get open() {
			return !folded();
		},
		onOpenChange: () => toggleCollapsed(status),
		get children() {
			return [createComponent(GroupHeading, {
				status,
				name,
				get count() {
					return count();
				},
				get strip() {
					return strip();
				},
				get "class"() {
					return headerClass();
				},
				get toggleClass() {
					return cn(!asList && !strip() && "pl-1", strip() && "flex-col justify-start gap-2.5 px-0 py-2 hover:bg-muted dark:hover:bg-muted");
				}
			}), createComponent(CollapsibleContent, {
				keepMounted: true,
				ref: bindList,
				class: cardsClass,
				get children() {
					return items();
				}
			})];
		}
	});
	var _el$76 = getNextElement(_tmpl$22);
	_el$76.addEventListener("drop", (e) => {
		e.preventDefault();
		const before = folded() ? null : cardBefore(list, e.clientY)?.dataset.id ?? null;
		endDrag();
		const id = e.dataTransfer?.getData(CARD_DRAG);
		if (id) move(id, status, before);
	});
	_el$76.addEventListener("dragleave", (e) => !col.contains(e.relatedTarget) && clearDropMarks());
	_el$76.addEventListener("dragover", (e) => {
		e.preventDefault();
		clearDropMarks();
		if (folded()) return void col.classList.add("drop-into");
		const before = cardBefore(list, e.clientY);
		if (before) before.classList.add("drop-before");
		else list.classList.add("drop-end");
	});
	setAttribute(_el$76, "data-status", status);
	var _ref$3 = col;
	typeof _ref$3 === "function" || Array.isArray(_ref$3) ? ref(() => {
		return _ref$3;
	}, _el$76) : col = _el$76;
	insert(_el$76, foldable ? createComponent(Foldable, {}) : [(() => {
		var _el$77 = getNextElement(_tmpl$21);
		var _el$78 = _el$77.firstChild;
		var [_el$79, _el$80] = getNextMarker(_el$78.nextSibling);
		var _el$81 = _el$79.nextSibling;
		var [_el$82, _el$83] = getNextMarker(_el$81.nextSibling);
		insert(_el$77, createComponent(GroupName, {
			status,
			name,
			get count() {
				return count();
			},
			get strip() {
				return strip();
			}
		}), _el$79, _el$80);
		insert(_el$77, scope((() => {
			var _c$5 = memo(() => {
				return !!ADDABLE.includes(status);
			});
			return () => {
				return _c$5() ? createComponent(NewCardButton, {
					status,
					name
				}) : ADDABLE.includes(status);
			};
		})()), _el$82, _el$83);
		effect(() => readShallow(headerClass()), (_v$, _$p) => {
			className(_el$77, _v$, _$p);
		});
		return _el$77;
	})(), (() => {
		var _el$84 = getNextElement(_tmpl$18);
		ref(() => {
			return bindList;
		}, _el$84);
		insert(_el$84, scope(() => {
			return items();
		}));
		effect(() => readShallow(cardsClass), (_v$, _$p) => {
			className(_el$84, _v$, _$p);
		});
		return _el$84;
	})()]);
	effect(() => readShallow(cn("board-col flex min-h-0 flex-col", asList ? "flex-none" : strip() ? "ml-auto flex-[0_0_3rem] border-l border-border pl-2" : "flex-[0_0_18rem]", folded() && "folded")), (_v$, _$p) => {
		className(_el$76, _v$, _$p);
	});
	const node = _el$76;
	if (asList) resized.observe(col);
	return node;
}
var FOCUS_GROUPS = [
	{
		status: "in_progress",
		name: "Working",
		place: "working"
	},
	{
		status: "backlog",
		name: "Backlog",
		place: "backlog"
	},
	{
		status: "archived",
		name: "Settled",
		place: "settled"
	}
];
function FocusGroup(props) {
	const { status, name, rows } = props;
	const folded = () => collapsed().includes(status);
	let section;
	let unbindList = () => {};
	onCleanup(() => {
		unbindList();
		resized.unobserve(section);
	});
	var _el$85 = getNextElement(_tmpl$22);
	setAttribute(_el$85, "data-status", status);
	var _ref$4 = section;
	typeof _ref$4 === "function" || Array.isArray(_ref$4) ? ref(() => {
		return _ref$4;
	}, _el$85) : section = _el$85;
	insert(_el$85, createComponent(Collapsible, {
		class: "contents",
		get open() {
			return !folded();
		},
		onOpenChange: () => toggleCollapsed(status),
		get children() {
			return [createComponent(GroupHeading, {
				status,
				name,
				get count() {
					return String(rows().length);
				},
				class: "flex min-h-9 items-center gap-2 mb-0.5 rounded-md bg-muted pr-1 text-[.8125rem] font-medium"
			}), createComponent(CollapsibleContent, {
				keepMounted: true,
				ref: (el) => {
					unbindList = bindScroller(el);
				},
				class: "board-cards flex min-h-0 flex-none flex-col gap-1 p-0",
				get children() {
					return createComponent(For, {
						get each() {
							return rows();
						},
						children: (s) => createComponent(Row, {
							session: s,
							still: true
						})
					});
				}
			})];
		}
	}));
	effect(() => readShallow(cn("board-col flex flex-none flex-col", folded() && "folded")), (_v$, _$p) => {
		className(_el$85, _v$, _$p);
	});
	const node = _el$85;
	resized.observe(section);
	return node;
}
function FocusBoard(props) {
	const { places } = props;
	let top;
	let bottom;
	const unbind = [];
	onCleanup(() => {
		for (const u of unbind) u();
		resized.unobserve(top);
		resized.unobserve(bottom);
	});
	const node = [(() => {
		var _el$86 = getNextElement(_tmpl$23);
		ref(() => {
			return (el) => {
				top = el;
				unbind.push(bindScroller(el));
			};
		}, _el$86);
		insert(_el$86, createComponent(For, {
			get each() {
				return places().top.map((x) => x.s);
			},
			get fallback() {
				return getNextElement(_tmpl$25);
			},
			children: (s) => createComponent(Row, {
				session: s,
				still: true
			})
		}));
		return _el$86;
	})(), (() => {
		var _el$87 = getNextElement(_tmpl$24);
		ref(() => {
			return (el) => {
				bottom = el;
				unbind.push(bindScroller(el));
			};
		}, _el$87);
		insert(_el$87, createComponent(For, {
			each: FOCUS_GROUPS,
			children: (g) => createComponent(FocusGroup, {
				get status() {
					return g.status;
				},
				get name() {
					return g.name;
				},
				rows: () => places()[g.place].map((x) => x.s)
			})
		}));
		return _el$87;
	})()];
	resized.observe(top);
	resized.observe(bottom);
	return node;
}
var BOARD_DOCS = DOCS_URL;
async function openSetupCard(opts) {
	try {
		return await openTab({
			name: "Set up tabsh hooks",
			prompt: SETUP_PROMPT,
			command: opts.command,
			...opts.resume !== void 0 && { resume: opts.resume }
		}, opts.focus);
	} catch (err) {
		console.error(err);
		return null;
	}
}
function Onboarding() {
	const [busy, setBusy] = syncSignal(false);
	async function setUp() {
		setBusy(true);
		const s = await openSetupCard({
			command: DEFAULT_COMMAND,
			focus: false
		});
		if (!s) {
			setBusy(false);
			return;
		}
		saveSetting("boardOnboarded", true);
		await setStatus(s, "in_progress").catch(console.error);
	}
	var _el$89 = getNextElement(_tmpl$26);
	var _el$90 = _el$89.firstChild;
	var _el$91 = _el$90.firstChild;
	var _el$92 = _el$90.nextSibling;
	var _el$93 = _el$92.firstChild;
	var [_el$94, _el$95] = getNextMarker(_el$93.nextSibling);
	var _el$96 = _el$94.nextSibling;
	var [_el$97, _el$98] = getNextMarker(_el$96.nextSibling);
	var _el$99 = _el$92.nextSibling;
	var _el$101 = _el$99.firstChild.nextSibling;
	var [_el$102, _el$103] = getNextMarker(_el$101.nextSibling);
	insert(_el$91, scope(() => {
		return icons.boardOnboarding();
	}));
	insert(_el$92, createComponent(Button, {
		size: "sm",
		get disabled() {
			return busy();
		},
		onClick: () => void setUp(),
		children: "Set up with Claude Code"
	}), _el$94, _el$95);
	insert(_el$92, createComponent(Button, {
		variant: "outline",
		size: "sm",
		onClick: () => saveSetting("boardOnboarded", true),
		children: "Skip"
	}), _el$97, _el$98);
	setAttribute(_el$99, "href", BOARD_DOCS);
	claimElement(_el$99);
	insert(_el$99, scope(() => {
		return icons.arrowUpRight();
	}), _el$102, _el$103);
	return _el$89;
}
var BOARD_COLUMNS = [...COLUMNS, {
	status: "archived",
	name: "Archived"
}];
function Board() {
	const isShown = shown;
	const inDrawer = drawer;
	const ready = onboarded;
	const shape = layout;
	const filter = filterNode;
	const list = sessionList;
	const kept = createMemo(() => {
		const node = filter();
		return list().filter((s) => matches(node, {
			status: s.card().status,
			cwd: s.card().cwd,
			tags: s.tags()
		})).map((s) => ({
			s,
			card: s.card()
		}));
	});
	const sessions = createMemo(() => {
		const g = group(kept());
		return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.map((x) => x.s)]));
	});
	const places = createMemo(() => focusRegions(kept()));
	agentIcons = createMemo(() => {
		const folded = foldedStatuses(shape(), collapsed());
		return showAgentIcons(kept().flatMap((x) => folded.has(x.card.status) ? [] : [x.card.agent ?? void 0]));
	});
	const parts = () => ready() ? shape() === "focus" ? ["focus"] : BOARD_COLUMNS.map((c) => `${shape()}:${c.status}`) : ["onboarding"];
	let el;
	createEffect(() => [
		ready(),
		isShown(),
		shape()
	], () => {
		requestAnimationFrame(updateBoardFades);
	});
	const turn = createMemo(viewTurn);
	createEffect(turn, () => untrack(() => {
		const term = store.active;
		if (!term || isShown() && !inDrawer()) return;
		for (const shown of onScreen()) sendSize(shown);
		focusAgentSurface(isChatCard(term), term.id, term.term);
	}), { defer: true });
	onCleanup(() => resized.unobserve(el));
	var _el$104 = getNextElement(_tmpl$27);
	var _el$105 = _el$104.firstChild;
	var [_el$106, _el$107] = getNextMarker(_el$105.nextSibling);
	var _el$108 = _el$106.nextSibling;
	var [_el$109, _el$110] = getNextMarker(_el$108.nextSibling);
	_el$104._$$click = (e) => {
		if (inDrawer() && !e.target.closest(".board-card, button, a, input")) go({ drawer: false });
	};
	ref(() => {
		return (node) => {
			el = node;
			resized.observe(node);
			node.addEventListener("scroll", updateBoardFades, { passive: true });
		};
	}, _el$104);
	insert(_el$104, createComponent(MotionLayer, {
		visible: () => isShown() && !drawerExpanded(),
		layout: shape,
		filter,
		list
	}), _el$106, _el$107);
	insert(_el$104, createComponent(For, {
		get each() {
			return parts();
		},
		children: (part) => {
			if (part === "onboarding") return createComponent(Onboarding, {});
			if (part === "focus") return createComponent(FocusBoard, { places });
			const [kind, status] = part.split(":");
			const c = BOARD_COLUMNS.find((x) => x.status === status);
			return createComponent(Column, {
				get status() {
					return c.status;
				},
				get name() {
					return c.name;
				},
				columns: sessions,
				asList: kind === "list"
			});
		}
	}), _el$109, _el$110);
	effect(() => {
		return {
			e: !isShown(),
			t: readShallow(cn("flex min-h-0 min-w-0 flex-1 gap-3 bg-background p-3", shape() === "list" ? "list fade-y flex-col gap-1 overflow-x-hidden overflow-y-auto [--fade-head:3rem] [&.fade-bottom]:[--fade-b:4rem] [&.fade-top]:[--fade-t:2.5rem]" : shape() === "focus" ? "focus flex-col gap-2 overflow-hidden" : "fade-x overflow-x-auto [&.fade-left]:[--fade-l:3rem] [&.fade-right]:[--fade-r:3rem]"))
		};
	}, ({ e, t }, _p$) => {
		e !== _p$?.e && setAttribute(_el$104, "hidden", e);
		className(_el$104, t, _p$?.t);
	});
	runHydrationEvents();
	return _el$104;
}
var PHONE_FIX = {
	view: "board",
	drawer: true
};
function openTerminalOnPhone() {
	if (PAGE !== "board" || !phone.matches) return;
	if (here().view === "terms" || !here().drawer && store.active) go(PHONE_FIX, "replace");
}
function initBoard() {
	addEventListener("click", (e) => {
		if (performance.now() >= swallowClickUntil) return;
		swallowClickUntil = 0;
		e.preventDefault();
		e.stopImmediatePropagation();
	}, true);
	onPlace("view", (to) => {
		const fix = to.view === "terms" && phone.matches ? PHONE_FIX : void 0;
		const board = to.view === "board" || !!fix;
		if (!board) setDrawerExpanded(false);
		showBoard(board);
		flush();
		syncTerminalVisibility();
		return fix;
	});
	phone.addEventListener("change", openTerminalOnPhone);
	onPlace("drawer", (to) => {
		setDrawer(to.drawer);
		if (!to.drawer) setDrawerExpanded(false);
		else if (reopenExpanded && shown()) setDrawerExpanded(true);
		if (to.drawer || !shown()) setViewTurn({});
		flush();
		syncTerminalVisibility();
	});
	const boardButton = document.getElementById("board-btn");
	keyHint(boardButton, "Board", "keyToggleBoard");
	boardButton.onclick = () => cycleBoard();
	initFilter();
	window.addEventListener("keydown", (e) => {
		if (PAGE !== "board" || !matchesKey(e, current.saved.keyToggleBoard) || modalOpen()) return;
		e.preventDefault();
		e.stopPropagation();
		cycleBoard();
	}, true);
	window.addEventListener("keydown", (e) => {
		if (PAGE !== "board" || !matchesKey(e, current.saved.keyNewCard) || modalOpen()) return;
		e.preventDefault();
		e.stopPropagation();
		newCard("backlog");
	}, true);
	onSaved((s) => {
		setOnboarded(s.boardOnboarded);
		setLayout(s.boardLayout);
		if (!s.boardOnboarded) closeFilterMenu();
	});
	setInterval(() => setNow(Math.floor(Date.now() / 1e3)), 3e4);
}
delegateEvents(["click"]);
export { setOpenPrTab as C, boardViews as E, RowHovercardHost as S, applyView as T, setBoardLayout as _, ProjectBadge as a, toggleBoard as b, closeDrawer as c, initBoard as d, layout as f, openTerminalOnPhone as g, openSetupCard as h, PR_MARK as i, drawer as l, now as m, CARD_DRAG as n, STATUS_TEXT as o, moveToTop as p, FilterButton as r, StatusGlyph as s, Board as t, drawerExpanded as u, setNewCard as v, activeViewId as w, toggleDrawerExpanded as x, shown as y };
