import { A as onCleanup, J as untrack, O as merge, S as useContext, _ as createUniqueId, a as Show, c as createComponent, h as createSignal, k as omit, l as createContext, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { u as dynamic } from "./web.dev.CAipSST6.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { E as cn, L as usePart, M as providePrimitive, N as renderStatic, Nt as warn, P as rootScope, R as usePrimitive, X as definePrimitive, a as hugeicons, at as nextAsleep, et as awake, i as buildSvg, it as madeLabel, k as createParts, nt as isAsleep, ot as onProps, q as trackInput, tt as firstAsleep, w as Button } from "./icons.BdpmmxFN.js";
import { A as checkName, D as shortcutOf, E as bindPartShortcut, G as preparePosition, K as createPopup, O as shortcutSlot, P as popoverPreset, Tt as ariaKeyshortcuts, U as styleReset, _ as popupDescription, b as popupViewport, c as usePopupContainer, g as popupContent, h as popupClose, kt as initialApple, l as useControllerEntry, m as popupArrow, p as bindTrigger, q as popupState, r as popupPart, rt as disabledTriggerAttrs, s as sheetViewport, st as popupTriggerAttrs, tt as createPopupController, u as useControllerTarget, v as popupTitle, x as modalAttribute, y as popupTrigger } from "./links.B9ZCdFKU.js";
// src/app/board/glyph.ts
var STATUS_NAMES = {
	backlog: "Backlog",
	in_progress: "In progress",
	needs_input: "Needs input",
	completed: "Completed",
	archived: "Archived"
};
// src/app/board/worktree.ts
function worktreeToggle(answer) {
	if (!answer || "repo" in answer) return {
		enabled: false,
		branchLabel: null
	};
	return {
		enabled: true,
		branchLabel: "tabsh/<new card>"
	};
}
function worktreeBody(on) {
	return on ? { worktree: true } : {};
}
function prBadge(state) {
	if (state === "open") return {
		state: "open",
		label: "Open"
	};
	if (state === "merged") return {
		state: "merged",
		label: "Merged"
	};
	if (state === "closed") return {
		state: "closed",
		label: "Closed"
	};
	return null;
}
function canCreatePr(card) {
	if (!card.branch) return false;
	return !card.prs.some((p) => p.head === card.branch && (p.state === "open" || p.state === "merged"));
}
function createdPr(card) {
	const own = card.prs.filter((p) => p.head === card.branch);
	return own.find((p) => p.state === "open") ?? own.at(-1);
}
var PR_BADGE = "pr-badge inline-flex w-fit items-center rounded-sm px-[.45rem] py-[.2rem] text-[.6875rem] leading-none font-medium no-underline data-[state=closed]:bg-[color-mix(in_srgb,#f43f5e_18%,transparent)] data-[state=closed]:text-[#9f1239] dark:data-[state=closed]:text-[#fecdd3] data-[state=merged]:bg-[color-mix(in_srgb,#8b5cf6_18%,transparent)] data-[state=merged]:text-[#5b21b6] dark:data-[state=merged]:text-[#ddd6fe] data-[state=open]:bg-[color-mix(in_srgb,#22c55e_18%,transparent)] data-[state=open]:text-[#166534] dark:data-[state=open]:text-[#bbf7d0]";
// src/app/board/model.ts
var STATUSES = [
	"backlog",
	"in_progress",
	"needs_input",
	"completed",
	"archived"
];
var COLUMNS = [
	{
		status: "backlog",
		name: "Backlog"
	},
	{
		status: "in_progress",
		name: "In progress"
	},
	{
		status: "needs_input",
		name: "Needs input"
	},
	{
		status: "completed",
		name: "Completed"
	}
];
function prsOf(info) {
	if (Array.isArray(info.prs)) return info.prs;
	if (!info.pr_url) return [];
	const number = Number(info.pr_url.match(/\/pull\/(\d+)\/?$/)?.[1] ?? 0);
	const state = info.pr_state === "merged" || info.pr_state === "closed" ? info.pr_state : "open";
	return [{
		url: info.pr_url,
		number,
		title: "",
		head: info.branch ?? "",
		state
	}];
}
var SHOWN_PR_BADGES = 3;
function boardPrBadges(prs, opts = {}) {
	const shown = opts.all ? prs.length : SHOWN_PR_BADGES;
	const badges = prs.slice(0, shown).flatMap((p) => {
		const badge = prBadge(p.state);
		return badge ? [{
			...badge,
			label: `#${p.number} ${badge.label}`,
			number: p.number,
			url: p.url
		}] : [];
	});
	const rest = prs.slice(shown);
	return {
		badges,
		more: rest.length ? {
			label: `+${rest.length}`,
			title: rest.map((p) => `#${p.number}`).join(", ")
		} : null
	};
}
function projectOf(card) {
	if (card.repo) return card.repo;
	return (card.cwd ?? "").split(/[\\/]/).filter(Boolean).at(-1) ?? "~";
}
function projectInitials(name) {
	const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
	if (words.length === 0) return "~";
	const [a, b] = words;
	return (b ? a[0] + b[0] : a.length > 1 ? a[0] + a[a.length - 1] : a[0]).toUpperCase();
}
/** Whether an event is about the cards this page lists in `mode` (an older daemon sends no scope). */
var inScope = (ev, mode) => ev.scope === void 0 || ev.scope === "all" || ev.scope === mode;
var asStatus = (v) => STATUSES.includes(v) ? v : "backlog";
function group(items) {
	const out = Object.fromEntries(STATUSES.map((s) => [s, []]));
	for (const x of items) out[x.card.status].push(x);
	return out;
}
function focusRegions(items) {
	const g = group(items);
	const newest = (list) => list.map((x, i) => ({
		x,
		i
	})).sort((a, b) => b.x.card.statusAt - a.x.card.statusAt || b.i - a.i).map(({ x }) => x);
	return {
		top: [...newest(g.needs_input), ...newest(g.completed)],
		backlog: g.backlog,
		working: g.in_progress,
		settled: g.archived
	};
}
function since(statusAt, nowSec) {
	const s = Math.max(0, nowSec - statusAt);
	if (s < 60) return "now";
	if (s < 3600) return `${Math.floor(s / 60)}m`;
	if (s < 86400) return `${Math.floor(s / 3600)}h`;
	return `${Math.floor(s / 86400)}d`;
}
function shortPath(p) {
	if (!p) return "";
	return p.replace(/^\/(Users|home)\/[^/]+(?=\/|$)/, "~");
}
function folderName(p) {
	const short = shortPath(p);
	if (!short) return "";
	return short.split("/").filter(Boolean).at(-1) ?? short;
}
function foldersOf(items) {
	const sorted = [...items].sort((a, b) => b.card.statusAt - a.card.statusAt);
	return [...new Set(sorted.map((x) => x.card.cwd).filter((c) => !!c))];
}
function recentFolders(items, limit = 8) {
	return foldersOf(items).slice(0, limit);
}
function tagsInUse(items) {
	const seen = /* @__PURE__ */ new Set();
	const out = [];
	for (const { tags } of items) for (const tag of tags) {
		if (seen.has(tag)) continue;
		seen.add(tag);
		out.push(tag);
	}
	return out;
}
function dropOrder(items, movedId, status, beforeId) {
	const rest = items.filter((x) => x.id !== movedId);
	let at = beforeId ? rest.findIndex((x) => x.id === beforeId) : -1;
	if (at < 0) {
		const last = rest.map((x) => x.card.status).lastIndexOf(status);
		at = last < 0 ? rest.length : last + 1;
	}
	const ids = rest.map((x) => x.id);
	ids.splice(at, 0, movedId);
	return ids;
}
var DEFAULT_COMMAND = "claude {prompt}";
var SETUP_PROMPT = "Run `tabsh setup` and follow the guide it prints, so your hooks keep your card on the tabsh board current.";
function withImages(prompt, paths) {
	return paths.length ? `${prompt}\n\n${paths.join("\n")}` : prompt;
}
function displayTitle(name) {
	return name.replace(/^[✳✶✻✽✢⠀-⣿] /u, "");
}
var ECHO_NOTES = /* @__PURE__ */ new Set(["Claude is waiting for your input", "Agent finished its turn"]);
function rowLine2(card) {
	if (card.prError) return {
		kind: "pr-error",
		text: card.prError
	};
	const echo = card.status === "needs_input" && ECHO_NOTES.has(card.note ?? "");
	if (card.note && !echo) return {
		kind: "note",
		text: card.note
	};
	if (card.cleanupNote) return {
		kind: "cleanup",
		text: card.cleanupNote
	};
	return {
		kind: "status",
		text: STATUS_NAMES[card.status]
	};
}
function prMark(prs) {
	if (prs.length === 0) return null;
	const label = prs.length === 1 ? `#${prs[0].number}` : String(prs.length);
	const has = (state) => prs.some((p) => p.state === state);
	return {
		label,
		state: has("open") ? "open" : has("merged") ? "merged" : "closed"
	};
}
function showAgentIcons(agents) {
	const kinds = /* @__PURE__ */ new Set();
	for (const a of agents) if (a) kinds.add(a);
	return kinds.size > 1;
}
var FOCUS_FOLDS = [
	"in_progress",
	"backlog",
	"archived"
];
function foldedStatuses(layout, collapsed) {
	const foldable = (s) => layout === "list" || (layout === "focus" ? FOCUS_FOLDS.includes(s) : s === "archived");
	return new Set(collapsed.filter(foldable));
}
// src/app/chat/deliver.ts
var composers = /* @__PURE__ */ new Map();
var pending = /* @__PURE__ */ new Map();
var pendingImages = /* @__PURE__ */ new Map();
var wantFocus = /* @__PURE__ */ new Set();
function isImageFile(f) {
	return f.type.startsWith("image/");
}
function insertIntoComposer(current, incoming) {
	if (!incoming) return current;
	if (!current) return incoming;
	if (/\s$/.test(current) || /^\s/.test(incoming)) return current + incoming;
	return `${current} ${incoming}`;
}
function registerComposer(id, sink) {
	composers.set(id, sink);
	const queued = pending.get(id);
	if (queued) {
		pending.delete(id);
		sink.insert(queued);
	}
	const queuedImages = pendingImages.get(id);
	const tookImages = !!(queuedImages?.length && sink.attachImages);
	if (tookImages) {
		pendingImages.delete(id);
		sink.attachImages(queuedImages);
	}
	if (queued || tookImages || wantFocus.has(id)) {
		wantFocus.delete(id);
		sink.focus();
	}
	return () => {
		if (composers.get(id) === sink) composers.delete(id);
	};
}
function deliverAgentText(isChat, id, text, term) {
	if (!text) return;
	if (!isChat) {
		term.paste(text);
		term.focus();
		return;
	}
	const sink = composers.get(id);
	if (sink) {
		sink.insert(text);
		sink.focus();
		return;
	}
	pending.set(id, insertIntoComposer(pending.get(id) ?? "", text));
	wantFocus.add(id);
}
/** Attach image files on a chat card's composer (badges). No-op without a sink. */
function deliverAgentImages(id, files) {
	if (!files.length) return;
	const sink = composers.get(id);
	if (sink?.attachImages) {
		sink.attachImages(files);
		sink.focus();
		return;
	}
	pendingImages.set(id, [...pendingImages.get(id) ?? [], ...files]);
	wantFocus.add(id);
}
function focusAgentSurface(isChat, id, term) {
	if (!isChat) {
		term.focus();
		return;
	}
	const sink = composers.get(id);
	if (sink) sink.focus();
	else wantFocus.add(id);
}
// node_modules/@ui-sdk/solid/dist/solid/field-context.js
var FieldContext = createContext(null);
function useFieldControl(own) {
	const field = useContext(FieldContext);
	if (!field) return null;
	return {
		name: field.name,
		disabled: field.disabled,
		props: (props) => {
			const merged = field.slot("control", () => ({
				id: untrack(() => (own ?? props).id),
				describedBy: props["aria-describedby"]
			}), merge(omit(props, "id", "aria-labelledby"), { get "aria-labelledby"() {
				return madeLabel(props["aria-labelledby"]) ? void 0 : props["aria-labelledby"];
			} }));
			return merge(merged, {
				get "aria-labelledby"() {
					return merged["aria-labelledby"] ?? props["aria-labelledby"];
				},
				get "data-slot"() {
					return props["data-slot"];
				}
			});
		}
	};
}
function joinField(field, props, tag) {
	if (!field) return props;
	let last;
	let joined;
	return merge(props, { get render() {
		const render = props.render;
		if (!joined || render !== last) {
			last = render;
			joined = (merged, state) => {
				const element = field.props(merged);
				if (typeof render === "function") return render(element, state);
				return createComponent(dynamic(() => tag), element);
			};
		}
		return joined;
	} });
}
// node_modules/@ui-sdk/core/dist/components/popover/popover.js
function createPopoverController() {
	return createPopupController();
}
function popoverApiBody(context) {
	const popup = createPopup(context, { preset: popoverPreset });
	return {
		...popup,
		internal: Object.assign(popup.internal, { shortcutOf: (el) => shortcutOf(context, "trigger", el, { beside: true }) })
	};
}
var popover = /* @__PURE__ */ definePrimitive({
	name: "popover",
	options: {
		container: "value",
		open: "boolean",
		defaultOpen: "boolean",
		onOpenChange: "callback",
		onOpenChangeComplete: "callback",
		onPayloadChange: "callback",
		modal: modalAttribute,
		openOnHover: "boolean",
		delay: "number",
		closeDelay: "number",
		presentation: "string",
		controller: "value",
		dismissible: "boolean",
		onDismissAttempt: "callback"
	},
	state: (options) => ({
		...popupState(options),
		modal: options.modal ?? false,
		apple: initialApple()
	}),
	asleep: (options) => options.open === void 0 && !options.defaultOpen && !options.controller && !options.presentation && !options.openOnHover,
	sync: (options) => options.open === void 0 ? {} : { open: options.open },
	api: popoverApiBody,
	slots: (slot) => {
		const trigger = popupTrigger(slot);
		const content = popupContent(slot);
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
					"aria-keyshortcuts": part.props.shortcut ? ariaKeyshortcuts(part.props.shortcut, state.apple) : void 0
				}),
				on: {
					keydown: trigger.on.keydown,
					pointerenter(event, context) {
						if (!isAsleep(context)) trigger.on.pointerenter(event, context);
					},
					pointerleave(event, context) {
						if (!isAsleep(context)) trigger.on.pointerleave(event, context);
					}
				},
				press: trigger.press,
				asleep(el, part) {
					const { key, id, store } = part;
					checkName(el, "The trigger", {
						component: "popover",
						id
					});
					styleReset.prepareClient("popover", "content");
					preparePosition();
					trackInput();
					const unbind = bindTrigger(store, key, (leaving) => nextAsleep(part, "trigger", leaving));
					if (store.get().trigger === key && !el.hasAttribute("id")) el.id = `${id}-trigger`;
					const offShortcut = bindPartShortcut(() => part.props.shortcut, (event) => {
						if (part.props.disabled) return;
						const api = awake(part);
						if (api.isOpen()) api.internal.control.hide({
							reason: "shortcut",
							event
						});
						else api.internal.control.show({
							event,
							by: "keyboard",
							reason: "shortcut",
							trigger: key,
							payload: part.props.payload
						});
					}, { layer: el }, (listener) => onProps(part, listener), store);
					return () => {
						offShortcut();
						unbind();
					};
				}
			}),
			content: slot({
				...content,
				role: "dialog",
				present: (state, { props }) => state.mounted || !!props.keepMounted,
				props: {
					...content.props,
					inline: "boolean"
				},
				bind(el, part) {
					if (el.querySelector("form") && el.parentElement?.closest("form")) warn("The content renders inside a form, which nests forms. Pass `container` to render it elsewhere.", {
						component: "popover",
						id: part.id
					});
					return content.bind(el, part);
				},
				state: (state) => ({
					open: state.open,
					modal: state.modal,
					presentation: state.presentation,
					payload: state.payload
				})
			}),
			viewport: popupViewport(slot),
			title: popupTitle(slot),
			description: popupDescription(slot),
			close: popupClose(slot),
			arrow: popupArrow(slot),
			shortcut: shortcutSlot(slot, (_state, el, part) => el && part && shortcutOf(part, "trigger", el, { beside: true }))
		};
	},
	agent: { actions: ["setOpen"] }
});
// node_modules/@ui-sdk/solid/dist/solid/popover.jsx
var parts = createParts(popover, {
	title: "h2",
	description: "p",
	close: "button",
	arrow: "div"
});
var PopoverContext = createContext(null);
var ContainerContext = createContext(() => void 0);
var TriggerContext = createContext(null);
function usePopover() {
	const context = useContext(PopoverContext);
	if (!context) throw new Error("Popover parts must be used inside <Popover>.");
	return context;
}
var Popover$1 = /* @__PURE__ */ rootScope(function Popover2(props) {
	const options = omit(props, "children", "container");
	const popover$1 = usePrimitive(popover, () => ({ ...options }));
	useControllerEntry(() => props.controller, popover$1);
	return providePrimitive(popover$1, () => createComponent(PopoverContext, {
		value: popover$1,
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
function PopoverTrigger$1(props) {
	const popover = useControllerTarget(() => props.controller, useContext(PopoverContext));
	const rest = omit(props, "disabled", "focusableWhenDisabled", "payload", "shortcut", "controller");
	return createComponent(TriggerContext, {
		value: {
			shortcut: () => props.shortcut,
			popover
		},
		get children() {
			return createComponent(Show, {
				get when() {
					return popover();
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
				children: (popover2) => {
					const id = createUniqueId();
					const trigger = () => ({
						id,
						disabled: props.disabled,
						focusableWhenDisabled: props.focusableWhenDisabled,
						payload: props.payload,
						shortcut: props.shortcut
					});
					return usePart(popover2, "trigger", trigger, rest, "button");
				}
			});
		}
	});
}
function PopoverContent$1(props) {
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
		initialFocus: props.initialFocus,
		finalFocus: props.finalFocus,
		keepMounted: props.keepMounted,
		inline: props.inline
	});
	const rest = omit(props, "side", "align", "sideOffset", "alignOffset", "collisionPadding", "arrowPadding", "anchor", "initialFocus", "finalFocus", "keepMounted", "inline", "container");
	return popupPart(usePopover(), "content", content, rest, target, sheetViewport, () => props.inline);
}
var PopoverTitle$1 = parts.Title;
parts.Description;
parts.Close;
parts.Arrow;
// src/app/kit/popover.tsx
var Popover = (props) => createComponent(Popover$1, props);
var PopoverTrigger = (props) => createComponent(PopoverTrigger$1, props);
var PopoverContent = (props) => {
	const others = omit(props, "class", "children");
	return createComponent(PopoverContent$1, merge({ get "class"() {
		return cn("flex flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-ending-style:animate-out data-ending-style:fade-out-0 data-ending-style:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 z-50 w-72 origin-(--transform-origin) outline-hidden", props.class);
	} }, others, { get children() {
		return props.children;
	} }));
};
var PopoverTitle = (props) => createComponent(PopoverTitle$1, merge(props, { get "class"() {
	return cn("font-medium", props.class);
} }));
// src/app/kit/modal.ts
function modalOpen(besides = "") {
	const kit = `[data-slot="dialog-content"][data-open]:not([data-open="false"])${besides ? `:not(${besides})` : ""}`;
	return !!document.querySelector(`dialog[open], ${kit}`);
}
// src/app/voice/model.ts
function voiceSupport(page) {
	if (!page.secure) return "insecure";
	if (!page.recognizer) return "unsupported";
	return "ok";
}
var IDLE_TITLE = "Dictate: audio goes to your browser's speech service";
var BLOCKED = "Microphone access was blocked";
/** The mic button's tooltip: why it is disabled, or what pressing it does, with the voice shortcut. */
function micTitle(support, listening, shortcut) {
	if (support === "insecure") return "Voice input needs localhost or HTTPS";
	if (support === "unsupported") return "Voice input isn't supported in this browser";
	if (listening) return "Stop dictation";
	return shortcut ? `${IDLE_TITLE} (${shortcut})` : IDLE_TITLE;
}
var MODIFIER_CODES = {
	ctrl: "Control",
	alt: "Alt",
	shift: "Shift",
	meta: "Meta"
};
/** Whether `code` is one of the keys of `combo` (`modifier+…+code`). */
function inCombo(code, combo) {
	const parts = combo.split("+");
	if (code === parts.pop()) return true;
	return parts.some((m) => code === `${MODIFIER_CODES[m]}Left` || code === `${MODIFIER_CODES[m]}Right`);
}
/**
* Push to talk: pressing the combination starts a recording (or stops one
* that runs, F1.6); letting go of any of its keys, or the window losing focus,
* stops the one it started. Key repeat never starts a second one.
*/
function shortcutAction(e, combo, state) {
	if (e.type === "blur") return state.held ? "stop" : "ignore";
	if (e.type === "keyup") return state.held && inCombo(e.code, combo) ? "stop" : "ignore";
	if (state.support !== "ok" || !e.bound || e.repeat) return "ignore";
	if (state.voice === "idle") return "start";
	return state.voice === "listening" ? "stop" : "ignore";
}
/** The final results of one recording, as one text. */
function joinResults(segments) {
	return segments.map((s) => s.trim()).filter(Boolean).join(" ");
}
/** What to tell the user about a recognizer error code, or null for one that isn't a failure. */
function errorMessage(code) {
	switch (code) {
		case "no-speech":
		case "aborted": return null;
		case "not-allowed":
		case "service-not-allowed": return BLOCKED;
		case "audio-capture": return "No microphone was found";
		case "network": return "Voice input couldn't reach the speech service";
		default: return `Voice input stopped (${code})`;
	}
}
/**
* Dictated text for a shell prompt: each line break, and every other control
* character (C0, DEL, C1: Ctrl-O, ESC, a bracketed paste's end), becomes a
* space, so pasting it never runs a command or acts as a key.
*/
function forTerminal(text) {
	return text.replace(/\r\n/g, " ").replace(/[\u0000-\u001f\u007f-\u009f]/g, " ");
}
// src/app/voice/controller.ts
var STOP_GUARD_MS = 3e3;
function createVoiceController(deps) {
	let state = "idle";
	let card = null;
	let rec = null;
	let segments = [];
	let guard = null;
	let shown = null;
	const listeners = /* @__PURE__ */ new Set();
	const changed = () => {
		for (const fn of listeners) fn();
	};
	const finish = () => {
		if (state === "idle") return;
		if (guard !== null) deps.timer.clear(guard);
		guard = null;
		const r = rec;
		const to = card;
		const text = joinResults(segments);
		if (r) {
			r.onresult = r.onerror = r.onend = null;
			if (state === "stopping") r.abort();
		}
		rec = null;
		card = null;
		segments = [];
		state = "idle";
		changed();
		if (to && text) deps.deliver(to, text);
	};
	const start = (cardId, sink) => {
		if (deps.support !== "ok" || state !== "idle") return;
		const onError = (message) => {
			shown = sink;
			sink(message);
		};
		const r = deps.recognizer();
		r.continuous = true;
		r.interimResults = false;
		r.onresult = (e) => {
			for (let i = e.resultIndex; i < e.results.length; i++) {
				const result = e.results[i];
				if (result.isFinal) segments[i] = result[0]?.transcript ?? "";
			}
		};
		r.onerror = (e) => {
			const message = errorMessage(e.error);
			if (message) onError(message);
			finish();
		};
		r.onend = finish;
		rec = r;
		card = cardId;
		segments = [];
		state = "listening";
		try {
			r.start();
		} catch (e) {
			onError(`Voice input couldn't start${e instanceof Error ? `: ${e.message}` : ""}`);
			state = "stopping";
			finish();
			return;
		}
		changed();
	};
	const stop = () => {
		if (state !== "listening" || !rec) return;
		state = "stopping";
		guard = deps.timer.set(finish, STOP_GUARD_MS);
		changed();
		rec.stop();
	};
	return {
		state: () => state,
		/** The card the recording is for, or null while idle. */
		card: () => card,
		start,
		stop,
		/**
		* A mic button's click: clear the error the last recording showed, then
		* stop the recording if one runs, else start one for this card.
		*/
		toggle(cardId, onError) {
			if (shown) {
				const sink = shown;
				shown = null;
				sink(null);
			}
			if (state === "idle") start(cardId, onError);
			else stop();
		},
		/** Called after every state change. Returns the unsubscribe. */
		subscribe(fn) {
			listeners.add(fn);
			return () => listeners.delete(fn);
		}
	};
}
/**
* The controller's `deliver`: finds the card (gone, closed: nothing) and sends
* it the text, flattened to one line for a terminal. main.ts passes `find`
* and `deliverAgentText`, so voice imports neither sessions nor chat.
*/
function cardDelivery(deps) {
	return (cardId, text) => {
		const card = deps.find(cardId);
		if (card) deps.send(card.chat, cardId, card.chat ? text : forTerminal(text), card.term);
	};
}
/**
* Push to talk over the one controller: a press of the voice shortcut records
* into the focused card until any key of it is let go or the window loses
* focus (`shortcutAction` decides). main.ts passes the binding, its matcher,
* the focused card and each card's error line, so voice imports no settings
* or sessions.
*/
function voiceShortcut(c, deps) {
	let held = false;
	c.subscribe(() => {
		if (c.state() !== "listening") held = false;
	});
	const act = (action) => {
		if (action === "stop") {
			held = false;
			if (c.state() === "listening") c.stop();
		} else if (action === "start") {
			const card = deps.target();
			if (!card) return;
			c.toggle(card, deps.sink(card));
			held = c.state() === "listening";
		}
	};
	return {
		/** A keydown or keyup. True when it is the shortcut's and must go no further: not to a terminal or a text box. */
		key(e) {
			const combo = deps.combo();
			const bound = e.type === "keydown" && !deps.paused() && deps.matches(e, combo);
			const state = {
				support: deps.support,
				voice: c.state(),
				held
			};
			act(shortcutAction(e.type === "keydown" ? {
				type: "keydown",
				code: e.code,
				repeat: e.repeat,
				bound
			} : {
				type: "keyup",
				code: e.code
			}, combo, state));
			return bound && deps.support === "ok";
		},
		blur() {
			act(shortcutAction({ type: "blur" }, deps.combo(), {
				support: deps.support,
				voice: c.state(),
				held
			}));
		}
	};
}
// src/app/voice/init.ts
var [support, setSupport] = syncSignal("unsupported");
var [state, setState] = syncSignal("idle");
var [card, setCard] = syncSignal(null);
var controller = null;
var shortcutLabel = () => "";
var sinks = /* @__PURE__ */ new Map();
function initVoice(deps) {
	const w = window;
	const Recognition = w.SpeechRecognition ?? w.webkitSpeechRecognition;
	const found = voiceSupport({
		secure: window.isSecureContext,
		recognizer: typeof Recognition === "function"
	});
	const c = createVoiceController({
		support: found,
		recognizer: () => new Recognition(),
		timer: {
			set: (fn, ms) => window.setTimeout(fn, ms),
			clear: (h) => window.clearTimeout(h)
		},
		deliver: deps.deliver
	});
	c.subscribe(() => {
		setState(c.state());
		setCard(c.card());
	});
	controller = c;
	shortcutLabel = deps.shortcut.label;
	setSupport(found);
	const shortcut = voiceShortcut(c, {
		support: found,
		combo: deps.shortcut.combo,
		matches: deps.shortcut.matches,
		target: deps.shortcut.target,
		paused: () => modalOpen(),
		sink: (cardId) => sinks.get(cardId) ?? (() => {})
	});
	const onKey = (e) => {
		if (!shortcut.key(e)) return;
		e.preventDefault();
		e.stopPropagation();
	};
	window.addEventListener("keydown", onKey, true);
	window.addEventListener("keyup", onKey, true);
	window.addEventListener("blur", () => shortcut.blur());
}
/** What the mic buttons read and do. Before initVoice() the mic is unsupported. */
var voice = {
	support,
	state,
	card,
	/** The voice shortcut as the idle tooltip names it, read when shown: it follows the setting. */
	shortcut: () => shortcutLabel(),
	toggle: (cardId, onError) => controller?.toggle(cardId, onError),
	stop: () => controller?.stop(),
	/** A card's error line, for a recording the shortcut starts there. Returns the unregister. */
	register(cardId, onError) {
		sinks.set(cardId, onError);
		return () => {
			if (sinks.get(cardId) === onError) sinks.delete(cardId);
		};
	}
};
// src/app/voice/mic-button.tsx
function MicButton(props) {
	const listening = () => voice.state() === "listening" && voice.card() === props.cardId;
	const [shortcut, setShortcut] = createSignal(voice.shortcut());
	createEffect(() => ({
		id: props.cardId,
		onError: props.onError
	}), ({ id, onError }) => voice.register(id, onError));
	onCleanup(() => {
		if (voice.card() === props.cardId) voice.stop();
	});
	return createComponent(Button, {
		size: "icon-sm",
		variant: "ghost",
		get "class"() {
			return cn("size-7 rounded-md aria-pressed:text-destructive disabled:pointer-events-auto disabled:cursor-not-allowed", props.class);
		},
		get "aria-label"() {
			return listening() ? "Stop dictation" : "Dictate";
		},
		get "aria-pressed"() {
			return listening() ? "true" : "false";
		},
		get title() {
			return micTitle(voice.support(), listening(), shortcut());
		},
		get disabled() {
			return voice.support() !== "ok";
		},
		onPointerEnter: () => setShortcut(voice.shortcut()),
		onClick: () => voice.toggle(props.cardId, props.onError),
		get children() {
			return buildSvg(hugeicons.mic, { hidden: true });
		}
	});
}
export { group as A, since as B, boardPrBadges as C, foldedStatuses as D, focusRegions as E, prsOf as F, createdPr as G, withImages as H, recentFolders as I, worktreeToggle as J, prBadge as K, rowLine2 as L, prMark as M, projectInitials as N, folderName as O, projectOf as P, shortPath as R, asStatus as S, dropOrder as T, PR_BADGE as U, tagsInUse as V, canCreatePr as W, STATUS_NAMES as Y, registerComposer as _, Popover as a, SETUP_PROMPT as b, PopoverTrigger as c, useFieldControl as d, deliverAgentImages as f, isImageFile as g, insertIntoComposer as h, modalOpen as i, inScope as j, foldersOf as k, createPopoverController as l, focusAgentSurface as m, initVoice as n, PopoverContent as o, deliverAgentText as p, worktreeBody as q, cardDelivery as r, PopoverTitle as s, MicButton as t, joinField as u, COLUMNS as v, displayTitle as w, STATUSES as x, DEFAULT_COMMAND as y, showAgentIcons as z };
