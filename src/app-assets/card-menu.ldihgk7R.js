const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/move-menu.BjeTIavF.js","_astro/web.dev.Cycj7s1z.js","_astro/solid.dev.0vK90Kku.js","_astro/api.DK9Bnme3.js","_astro/sync-signal.D-_mCEbV.js","_astro/preload-helper.ClfaHOv8.js","_astro/events.Dp1GUFqR.js","_astro/tags-submenu.BFnTy-i6.js","_astro/listing.B5BUw87T.js","_astro/dropdown-menu.CdXy8ABY.js","_astro/links.sQY2NVnm.js","_astro/sides.rBkmav1O.js","_astro/listen.FyvB8rK1.js","_astro/create-pr.2bFOJxvx.js","_astro/client.Bp2RwSXm.js"])))=>i.map(i=>d[i]);
import { A as onCleanup, J as untrack, O as merge, S as useContext, V as flush, _ as createUniqueId, a as Show, c as createComponent, d as createMemo, h as createSignal, k as omit, l as createContext, n as For, p as createRenderEffect, s as children, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { D as heldRead, E as template, S as setProperty, T as style, _ as ref, a as applyRef, b as scope, c as delegateEvents, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, m as insert, s as className, u as effect, v as render, x as setAttribute, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { c as socketUrl, i as daemonFetch, n as api } from "./client.Bp2RwSXm.js";
import { $ as createPopupController, A as shortcutSlot, C as joinField, E as badgeVariants, Et as initialApple, G as popupState, I as popoverPreset, M as checkName, O as bindPartShortcut, St as ariaKeyshortcuts, U as preparePosition, V as styleReset, W as createPopup, _ as popupDescription, at as popupTriggerAttrs, b as popupViewport, c as usePopupContainer, g as popupContent, h as popupClose, jt as focusAgentSurface, k as shortcutOf, l as useControllerEntry, m as popupArrow, p as bindTrigger, r as popupPart, s as sheetViewport, t as findLinks, tt as disabledTriggerAttrs, u as useControllerTarget, v as popupTitle, w as useFieldControl, x as modalAttribute, y as popupTrigger, zt as asStatus } from "./links.sQY2NVnm.js";
import { $ as trackInput, $t as watchFieldsets, B as renderStatic, E as here, G as usePrimitive, I as createParts, J as inputSource, N as cn, T as go, V as rootScope, W as usePart, an as writeValue, b as openInPane, ct as isAsleep, d as glyph, dt as nextAsleep, f as icons, ft as onProps, in as watchValue, j as Button, k as onPlace, nt as definePrimitive, ot as awake, q as createChange, r as exists, rn as pageDocument, st as firstAsleep, tn as afterReset, v as loadedPane, z as providePrimitive, zt as warn } from "./api.DK9Bnme3.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { r as on, t as isComposing } from "./events.Dp1GUFqR.js";
import { n as narrow, t as isMac } from "./dom.zJtoOL51.js";
import { t as listen } from "./listen.FyvB8rK1.js";
// src/app/sessions/activity.ts
/** Socket delivery lag allowed between the daemon's output and a park. */
var SLACK_MS = 100;
function activityEffect(target, kind, ageMs) {
	const none = {
		unread: false,
		ring: false
	};
	if (!target || target.closed || target.parkedMs === null) return none;
	if (kind === "bell") return {
		unread: !target.active,
		ring: true
	};
	if (kind === "output" && ageMs <= target.parkedMs + SLACK_MS) return {
		unread: !target.active,
		ring: false
	};
	return none;
}
/**
* Whether the user is looking at a terminal: it is one of the two on screen
* (the agent, and the panel's selected terminal) in a focused, visible window.
* Such a terminal gets no unread mark, bell mark or notification.
*/
function lookedAt(id, onScreenIds, window) {
	return window.windowFocused && !window.documentHidden && onScreenIds.includes(id);
}
// src/app/board/motion.ts
var NOTHING = {
	top: 0,
	left: 0,
	width: 0,
	height: 0
};
function clipBox(boxes) {
	if (!boxes.length) return NOTHING;
	let top = -1e400;
	let left = -1e400;
	let bottom = 1e400;
	let right = 1e400;
	for (const b of boxes) {
		top = Math.max(top, b.top);
		left = Math.max(left, b.left);
		bottom = Math.min(bottom, b.top + b.height);
		right = Math.min(right, b.left + b.width);
	}
	return right > left && bottom > top ? {
		top,
		left,
		width: right - left,
		height: bottom - top
	} : NOTHING;
}
function seen(box, clip) {
	if (!box || box.width <= 0 || box.height <= 0 || clip.width <= 0 || clip.height <= 0) return false;
	const w = Math.min(box.left + box.width, clip.left + clip.width) - Math.max(box.left, clip.left);
	const h = Math.min(box.top + box.height, clip.top + clip.height) - Math.max(box.top, clip.top);
	return w >= box.width / 2 && h >= box.height / 2;
}
var same = (a, b) => a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
function planMove(from, to, clip, clipTo = clip) {
	const was = from !== null && seen(from, clip);
	const is = to !== null && seen(to, clipTo);
	if (was && is) return same(from, to) ? { kind: "none" } : {
		kind: "slide",
		from,
		to
	};
	if (was) return {
		kind: "fade-out",
		at: from
	};
	if (is) return { kind: "fade-in" };
	return { kind: "none" };
}
var canStart = (running, limit = 8) => running < limit;
var MARK_MS = 3e3;
function expectMove(marks, id, status, now) {
	marks.set(id, {
		status,
		at: now
	});
}
function takeMark(marks, id, status, now) {
	const mark = marks.get(id);
	if (!mark || mark.status !== status) return false;
	marks.delete(id);
	return now - mark.at < MARK_MS;
}
function dropMark(marks, id) {
	marks.delete(id);
}
// src/app/board/status.ts
var cardOf = (info) => ({
	status: asStatus(info.status),
	statusAt: info.status_at ?? 0,
	note: info.note ?? null,
	cwd: info.cwd ?? null,
	prompt: info.pending_prompt ?? null,
	command: info.pending_command ?? null,
	agent: info.agent_command ?? null,
	branch: info.branch ?? null,
	prUrl: info.pr_url ?? null,
	prState: info.pr_state ?? null,
	prError: null,
	cleanupNote: info.cleanup_note ?? null
});
var mover = null;
function setMotion(fn) {
	mover = fn;
}
var marks = /* @__PURE__ */ new Map();
var markMove = (id, status) => expectMove(marks, id, status, Date.now());
var unmarkMove = (id) => dropMark(marks, id);
function applyCard(s, card, opts) {
	const before = s.card().status;
	const apply = () => {
		opts?.also?.();
		s.setCard(card);
		if (before !== "needs_input" && card.status === "needs_input") ring(s);
	};
	if (before === card.status || !mover) {
		apply();
		return;
	}
	const marked = takeMark(marks, s.id, card.status, Date.now());
	mover(s.id, apply, marked || !!opts?.animate);
}
async function setStatus(s, status) {
	const info = await api("PATCH", `/${s.id}/status`, {
		status,
		source: "user"
	});
	if (info) applyCard(s, cardOf(info));
}
// src/app/settings/catalog.ts
var ANSI_NAMES = [
	"black",
	"red",
	"green",
	"yellow",
	"blue",
	"magenta",
	"cyan",
	"white",
	"brightBlack",
	"brightRed",
	"brightGreen",
	"brightYellow",
	"brightBlue",
	"brightMagenta",
	"brightCyan",
	"brightWhite"
];
var ansi = (...colors) => Object.fromEntries(ANSI_NAMES.map((name, i) => [name, colors[i]]));
var solarizedAnsi = ansi("#073642", "#dc322f", "#859900", "#b58900", "#268bd2", "#d33682", "#2aa198", "#eee8d5", "#002b36", "#cb4b16", "#586e75", "#657b83", "#839496", "#6c71c4", "#93a1a1", "#fdf6e3");
var TABSH_COLORS = {
	dark: {
		background: "#141414",
		foreground: "#e6e6e6",
		cursor: "#e6e6e6",
		selectionBackground: "#3a3a3a",
		...ansi("#2e3436", "#cc0000", "#4e9a06", "#c4a000", "#3465a4", "#75507b", "#06989a", "#d3d7cf", "#555753", "#ef2929", "#8ae234", "#fce94f", "#729fcf", "#ad7fa8", "#34e2e2", "#eeeeec")
	},
	light: {
		background: "#f7f7f7",
		foreground: "#1a1a1a",
		cursor: "#1a1a1a",
		selectionBackground: "#d6d6d6",
		...ansi("#24292f", "#cf222e", "#116329", "#4d2d00", "#0969da", "#8250df", "#1b7c83", "#6e7781", "#57606a", "#a40e26", "#1a7f37", "#633c01", "#218bff", "#a475f9", "#3192aa", "#8c959f")
	}
};
var prefersLight = globalThis.matchMedia?.("(prefers-color-scheme: light)") ?? null;
var THEMES = {
	tabsh: {
		name: "tabsh (match system)",
		system: true,
		get light() {
			return prefersLight?.matches ?? false;
		},
		get colors() {
			return TABSH_COLORS[prefersLight?.matches ? "light" : "dark"];
		}
	},
	"default-dark": {
		name: "Default Dark",
		colors: {
			background: "#0a0a0a",
			foreground: "#e5e5e5",
			cursor: "#e5e5e5",
			selectionBackground: "#3a3a3a",
			...ansi("#2e3436", "#cc0000", "#4e9a06", "#c4a000", "#3465a4", "#75507b", "#06989a", "#d3d7cf", "#555753", "#ef2929", "#8ae234", "#fce94f", "#729fcf", "#ad7fa8", "#34e2e2", "#eeeeec")
		}
	},
	"one-dark": {
		name: "One Dark",
		colors: {
			background: "#282c34",
			foreground: "#abb2bf",
			cursor: "#528bff",
			selectionBackground: "#3e4451",
			...ansi("#282c34", "#e06c75", "#98c379", "#e5c07b", "#61afef", "#c678dd", "#56b6c2", "#abb2bf", "#5c6370", "#e06c75", "#98c379", "#e5c07b", "#61afef", "#c678dd", "#56b6c2", "#ffffff")
		}
	},
	dracula: {
		name: "Dracula",
		colors: {
			background: "#282a36",
			foreground: "#f8f8f2",
			cursor: "#f8f8f2",
			selectionBackground: "#44475a",
			...ansi("#21222c", "#ff5555", "#50fa7b", "#f1fa8c", "#bd93f9", "#ff79c6", "#8be9fd", "#f8f8f2", "#6272a4", "#ff6e6e", "#69ff94", "#ffffa5", "#d6acff", "#ff92df", "#a4ffff", "#ffffff")
		}
	},
	nord: {
		name: "Nord",
		colors: {
			background: "#2e3440",
			foreground: "#d8dee9",
			cursor: "#d8dee9",
			selectionBackground: "#434c5e",
			...ansi("#3b4252", "#bf616a", "#a3be8c", "#ebcb8b", "#81a1c1", "#b48ead", "#88c0d0", "#e5e9f0", "#4c566a", "#bf616a", "#a3be8c", "#ebcb8b", "#81a1c1", "#b48ead", "#8fbcbb", "#eceff4")
		}
	},
	"tokyo-night": {
		name: "Tokyo Night",
		colors: {
			background: "#1a1b26",
			foreground: "#c0caf5",
			cursor: "#c0caf5",
			selectionBackground: "#33467c",
			...ansi("#15161e", "#f7768e", "#9ece6a", "#e0af68", "#7aa2f7", "#bb9af7", "#7dcfff", "#a9b1d6", "#414868", "#f7768e", "#9ece6a", "#e0af68", "#7aa2f7", "#bb9af7", "#7dcfff", "#c0caf5")
		}
	},
	"catppuccin-mocha": {
		name: "Catppuccin Mocha",
		colors: {
			background: "#1e1e2e",
			foreground: "#cdd6f4",
			cursor: "#f5e0dc",
			selectionBackground: "#585b70",
			...ansi("#45475a", "#f38ba8", "#a6e3a1", "#f9e2af", "#89b4fa", "#f5c2e7", "#94e2d5", "#bac2de", "#585b70", "#f38ba8", "#a6e3a1", "#f9e2af", "#89b4fa", "#f5c2e7", "#94e2d5", "#a6adc8")
		}
	},
	"gruvbox-dark": {
		name: "Gruvbox Dark",
		colors: {
			background: "#282828",
			foreground: "#ebdbb2",
			cursor: "#ebdbb2",
			selectionBackground: "#504945",
			...ansi("#282828", "#cc241d", "#98971a", "#d79921", "#458588", "#b16286", "#689d6a", "#a89984", "#928374", "#fb4934", "#b8bb26", "#fabd2f", "#83a598", "#d3869b", "#8ec07c", "#ebdbb2")
		}
	},
	monokai: {
		name: "Monokai",
		colors: {
			background: "#272822",
			foreground: "#f8f8f2",
			cursor: "#f8f8f0",
			selectionBackground: "#49483e",
			...ansi("#333333", "#c4265e", "#86b42b", "#b3b42b", "#6a7ec8", "#8c6bc8", "#56adbc", "#e3e3dd", "#666666", "#f92672", "#a6e22e", "#e2e22e", "#819aff", "#ae81ff", "#66d9ef", "#f8f8f2")
		}
	},
	"solarized-dark": {
		name: "Solarized Dark",
		colors: {
			background: "#002b36",
			foreground: "#839496",
			cursor: "#93a1a1",
			selectionBackground: "#073642",
			...solarizedAnsi
		}
	},
	"solarized-light": {
		name: "Solarized Light",
		light: true,
		colors: {
			background: "#fdf6e3",
			foreground: "#657b83",
			cursor: "#586e75",
			selectionBackground: "#eee8d5",
			...solarizedAnsi
		}
	},
	"github-light": {
		name: "GitHub Light",
		light: true,
		colors: {
			background: "#ffffff",
			foreground: "#1f2328",
			cursor: "#0969da",
			selectionBackground: "#b6e3ff",
			...ansi("#24292f", "#cf222e", "#116329", "#4d2d00", "#0969da", "#8250df", "#1b7c83", "#6e7781", "#57606a", "#a40e26", "#1a7f37", "#633c01", "#218bff", "#a475f9", "#3192aa", "#8c959f")
		}
	}
};
var FONTS = {
	menlo: {
		name: "Menlo",
		stack: "Menlo, Monaco, \"Courier New\", monospace"
	},
	monaco: {
		name: "Monaco",
		stack: "Monaco, Menlo, \"Courier New\", monospace"
	},
	"geist-mono": {
		name: "Geist Mono",
		google: "Geist+Mono"
	},
	"jetbrains-mono": {
		name: "JetBrains Mono",
		google: "JetBrains+Mono"
	},
	"fira-code": {
		name: "Fira Code",
		google: "Fira+Code"
	},
	"source-code-pro": {
		name: "Source Code Pro",
		google: "Source+Code+Pro"
	},
	"ibm-plex-mono": {
		name: "IBM Plex Mono",
		google: "IBM+Plex+Mono"
	},
	"roboto-mono": {
		name: "Roboto Mono",
		google: "Roboto+Mono"
	},
	"courier-new": {
		name: "Courier New",
		stack: "\"Courier New\", Courier, monospace"
	}
};
var FONT_SIZES = [
	10,
	11,
	12,
	13,
	14,
	15,
	16,
	18,
	20,
	24
];
var TYPING_SOUNDS = {
	"mx-black-pbt": "Cherry MX Black (PBT)",
	"mx-blue": "Cherry MX Blue",
	"holy-panda": "Holy Panda",
	"gateron-black-ink": "Gateron Black Ink",
	off: "Off"
};
var CARD_SOUNDS = {
	ping: "Ping",
	arpeggio: "Arpeggio",
	ding: "Ding",
	pop: "Pop",
	marimba: "Marimba",
	blip: "Blip",
	off: "Off"
};
var fontStack = (f) => f.stack ?? `"${f.name}", Menlo, monospace`;
// src/app/settings/keys.ts
function keybindings(isMac) {
	return {
		keyPalette: {
			name: "Open settings",
			keywords: "command palette menu",
			presets: isMac ? [
				"meta+KeyK",
				"meta+shift+KeyK",
				"ctrl+shift+Space"
			] : [
				"ctrl+shift+KeyK",
				"ctrl+shift+Space",
				"ctrl+shift+Semicolon"
			]
		},
		keyNextTab: {
			name: "Next tab",
			keywords: "switch cycle right forward",
			presets: [
				"ctrl+shift+BracketRight",
				"ctrl+shift+ArrowRight",
				"ctrl+shift+Period",
				...isMac ? ["meta+shift+ArrowRight"] : []
			]
		},
		keyPrevTab: {
			name: "Previous tab",
			keywords: "switch cycle left back",
			presets: [
				"ctrl+shift+BracketLeft",
				"ctrl+shift+ArrowLeft",
				"ctrl+shift+Comma",
				...isMac ? ["meta+shift+ArrowLeft"] : []
			]
		},
		keyToggleExplorer: {
			name: "Toggle file explorer",
			keywords: "files sidebar tree folders project",
			presets: isMac ? ["meta+shift+KeyE", "ctrl+shift+KeyE"] : ["ctrl+shift+KeyE", "alt+shift+KeyE"]
		},
		keySearchFiles: {
			name: "Search files",
			keywords: "find filter name tree explorer sidebar",
			presets: isMac ? ["meta+shift+KeyF", "ctrl+shift+KeyF"] : ["ctrl+shift+KeyF", "alt+shift+KeyF"]
		},
		keyGroupTabs: {
			name: "Group tabs",
			keywords: "group filter tags repos projects collapse",
			presets: isMac ? ["meta+shift+KeyY", "ctrl+shift+KeyY"] : ["ctrl+shift+KeyY", "alt+shift+KeyY"]
		},
		keyToggleBoard: {
			name: "Toggle board",
			keywords: "kanban cards tasks overview status list layout",
			presets: isMac ? ["meta+KeyB", "meta+shift+KeyB"] : ["ctrl+shift+KeyB", "alt+shift+KeyB"]
		},
		keyNewCard: {
			name: "New card",
			keywords: "create add kanban board issue prompt",
			presets: isMac ? ["meta+shift+KeyC", "ctrl+shift+KeyN"] : ["alt+shift+KeyN", "ctrl+shift+KeyO"]
		},
		keyBack: {
			name: "Go back",
			keywords: "history previous last navigate",
			presets: isMac ? ["ctrl+shift+Minus", "meta+BracketLeft"] : ["alt+shift+ArrowLeft", "ctrl+alt+shift+ArrowLeft"]
		},
		keyForward: {
			name: "Go forward",
			keywords: "history next navigate",
			presets: isMac ? ["ctrl+shift+Equal", "meta+BracketRight"] : ["alt+shift+ArrowRight", "ctrl+alt+shift+ArrowRight"]
		}
	};
}
var KEY_NAMES = {
	Space: "Space",
	Semicolon: ";",
	Quote: "'",
	BracketLeft: "[",
	BracketRight: "]",
	Backslash: "\\",
	Backquote: "`",
	Minus: "-",
	Equal: "=",
	Comma: ",",
	Period: ".",
	Slash: "/",
	ArrowLeft: "←",
	ArrowRight: "→",
	ArrowUp: "↑",
	ArrowDown: "↓"
};
var MODS = [
	"ctrl",
	"alt",
	"shift",
	"meta"
];
var MAC_MODS = {
	ctrl: "⌃",
	alt: "⌥",
	shift: "⇧",
	meta: "⌘"
};
var COMBO_ORDER = [
	"ctrl",
	"meta",
	"alt",
	"shift"
];
function keyName(code) {
	if (/^Key[A-Z]$|^Digit[0-9]$/.test(code)) return code.slice(-1);
	if (/^F([1-9]|1[0-2])$/.test(code)) return code;
	return KEY_NAMES[code];
}
function keyLabel(combo, isMac, words = !isMac) {
	const parts = combo.split("+");
	const key = keyName(parts.pop() ?? "") ?? "?";
	const mods = MODS.filter((m) => parts.includes(m));
	const wordMods = {
		ctrl: "Ctrl",
		alt: "Alt",
		shift: "Shift",
		meta: isMac ? "Cmd" : "Meta"
	};
	return words ? [...mods.map((m) => wordMods[m]), key].join("+") : mods.map((m) => MAC_MODS[m]).join("") + key;
}
function matchesKey(e, combo) {
	const parts = combo.split("+");
	return e.code === parts.at(-1) && e.ctrlKey === parts.includes("ctrl") && e.shiftKey === parts.includes("shift") && e.altKey === parts.includes("alt") && e.metaKey === parts.includes("meta");
}
function comboFromEvent(e) {
	if (/^(Control|Shift|Alt|Meta|OS)(Left|Right)?$/.test(e.code)) return null;
	return [...COMBO_ORDER.filter((m) => e[`${m}Key`]), e.code].join("+");
}
var RESERVED_MAC = /* @__PURE__ */ new Set([
	..."ACVXZQWTNHMRLFPS".split("").map((k) => `meta+Key${k}`),
	"meta+shift+KeyZ",
	"meta+shift+KeyT",
	"meta+shift+KeyN",
	"meta+shift+KeyW",
	"meta+alt+KeyI",
	"meta+alt+KeyJ",
	..."123456789".split("").map((d) => `meta+Digit${d}`)
]);
var RESERVED_OTHER = new Set("CVITNWJRPQ".split("").map((k) => `ctrl+shift+Key${k}`));
function comboProblem(combo, id, saved, isMac) {
	const parts = combo.split("+");
	if (!keyName(parts.pop() ?? "")) return "That key can't be used in a shortcut";
	if (parts.some((p) => !MODS.includes(p))) return "That key can't be used in a shortcut";
	const has = (m) => parts.includes(m);
	if (has("meta") && !isMac) return "The Windows key belongs to the system";
	if (!has("meta") && !(has("shift") && (has("ctrl") || has("alt")))) return isMac ? "Add ⌘, or Shift with ⌃ or ⌥" : "Add Shift with Ctrl or Alt";
	if ((isMac ? RESERVED_MAC : RESERVED_OTHER).has(combo)) return "Your browser or terminal already uses that";
	const names = keybindings(isMac);
	for (const other of Object.keys(names)) if (other !== id && saved[other] === combo) return `Already used by ${names[other].name}`;
	return null;
}
// src/app/settings/schema.ts
var PANEL_WIDTH = {
	min: .2,
	max: .8,
	default: .45
};
var TAB_GROUPINGS = [
	"none",
	"repo",
	"tag"
];
var BOARD_LAYOUTS = [
	"columns",
	"list",
	"focus"
];
function nextLayout(layout) {
	return BOARD_LAYOUTS[(BOARD_LAYOUTS.indexOf(layout) + 1) % BOARD_LAYOUTS.length];
}
var DEFAULT_PROVIDERS = [
	{
		name: "Claude Code",
		command: "claude {prompt}",
		resume: "claude --resume {session}",
		acp: "npx --yes @agentclientprotocol/claude-agent-acp"
	},
	{
		name: "Codex",
		command: "codex {prompt}",
		resume: "codex resume {session}",
		acp: "npx --yes @agentclientprotocol/codex-acp"
	},
	{
		name: "Cursor CLI",
		command: "agent {prompt}",
		resume: "agent --resume={session}",
		acp: "cursor-agent acp"
	},
	{
		name: "OpenCode",
		command: "opencode --session ses_{session} --prompt {prompt}",
		resume: "opencode --session ses_{session}",
		acp: "opencode acp"
	}
];
var PREVIOUS_PROVIDERS = [
	{
		name: "Claude Code",
		command: "claude {prompt}",
		resume: "claude --resume {session}"
	},
	{
		name: "Codex",
		command: "codex {prompt}",
		resume: "codex resume {session}"
	},
	{
		name: "Gemini CLI",
		command: "gemini -i {prompt}",
		resume: "gemini --resume {session}"
	},
	{
		name: "OpenCode",
		command: "opencode --session ses_{session} --prompt {prompt}",
		resume: "opencode --session ses_{session}"
	}
];
var PRE_ACP_PROVIDERS = [
	{
		name: "Claude Code",
		command: "claude {prompt}",
		resume: "claude --resume {session}"
	},
	{
		name: "Codex",
		command: "codex {prompt}",
		resume: "codex resume {session}"
	},
	{
		name: "Cursor CLI",
		command: "agent {prompt}",
		resume: "agent --resume={session}"
	}
];
var AGENT_MODES = ["tui", "ui"];
function cleanProviders(stored) {
	const text = (v) => typeof v === "string" ? v.trim() : "";
	if (!Array.isArray(stored.providers)) {
		const old = Array.isArray(stored.agentCommands) ? stored.agentCommands.map(text) : [];
		const extra = [...new Set(old)].filter((c) => c && !DEFAULT_PROVIDERS.some((p) => p.command === c)).map((c) => ({
			name: c,
			command: c,
			resume: ""
		}));
		return [...DEFAULT_PROVIDERS, ...extra].slice(0, 12);
	}
	const list = [];
	for (const p of stored.providers) {
		const [name, command] = [text(p?.name), text(p?.command)];
		if (!name || !command || list.some((q) => q.name === name)) continue;
		const provider = {
			name,
			command,
			resume: text(p.resume)
		};
		const acp = text(p.acp);
		if (acp) provider.acp = acp;
		list.push(provider);
	}
	if (!list.length) return DEFAULT_PROVIDERS;
	const isStock = (stock) => list.length === stock.length && list.every((p, i) => p.name === stock[i].name && p.command === stock[i].command && p.resume === stock[i].resume && (p.acp ?? "") === (stock[i].acp ?? ""));
	if (isStock(PREVIOUS_PROVIDERS) || isStock(PRE_ACP_PROVIDERS)) return DEFAULT_PROVIDERS;
	return list.slice(0, 12).map((p) => {
		if (p.acp) return p;
		const acp = DEFAULT_PROVIDERS.find((d) => d.name.toLowerCase() === p.name.toLowerCase())?.acp;
		return acp ? {
			...p,
			acp
		} : p;
	});
}
function providerNameProblem(list, index, name) {
	if (!name.trim()) return "A provider needs a name";
	if (list.some((p, i) => i !== index && p.name === name.trim())) return "Another provider has that name";
	return null;
}
function defaults(isMac) {
	const keys = keybindings(isMac);
	return {
		theme: "tabsh",
		font: "menlo",
		fontSize: 13,
		typingSound: "mx-black-pbt",
		needsInputSound: "ping",
		completedSound: "arpeggio",
		panelWidth: PANEL_WIDTH.default,
		drawerWidth: .5,
		tabGrouping: "none",
		keyPalette: keys.keyPalette.presets[0],
		keyNextTab: keys.keyNextTab.presets[0],
		keyPrevTab: keys.keyPrevTab.presets[0],
		keyToggleExplorer: keys.keyToggleExplorer.presets[0],
		keySearchFiles: keys.keySearchFiles.presets[0],
		keyGroupTabs: keys.keyGroupTabs.presets[0],
		keyToggleBoard: keys.keyToggleBoard.presets[0],
		keyNewCard: keys.keyNewCard.presets[0],
		keyBack: keys.keyBack.presets[0],
		keyForward: keys.keyForward.presets[0],
		providers: DEFAULT_PROVIDERS,
		agentProvider: DEFAULT_PROVIDERS[0].name,
		agentMode: "tui",
		boardOnboarded: false,
		boardLayout: "list",
		welcomeSeen: false
	};
}
function cleanSettings(stored, isMac) {
	const d = defaults(isMac);
	const str = (v) => typeof v === "string" ? v : "";
	const theme = str(stored.theme);
	const keys = keybindings(isMac);
	const chosen = {
		keyPalette: "",
		keyNextTab: "",
		keyPrevTab: "",
		keyToggleExplorer: "",
		keySearchFiles: "",
		keyGroupTabs: "",
		keyToggleBoard: "",
		keyNewCard: "",
		keyBack: "",
		keyForward: ""
	};
	const key = (id) => {
		const want = str(stored[id]);
		const free = (c) => comboProblem(c, id, chosen, isMac) === null;
		chosen[id] = free(want) ? want : free(d[id]) ? d[id] : keys[id].presets.find(free) ?? d[id];
		return chosen[id];
	};
	return {
		theme: THEMES[theme] ? theme : theme === "webterm" ? "tabsh" : d.theme,
		font: FONTS[str(stored.font)] ? str(stored.font) : d.font,
		fontSize: typeof stored.fontSize === "number" && FONT_SIZES.includes(stored.fontSize) ? stored.fontSize : d.fontSize,
		typingSound: TYPING_SOUNDS[str(stored.typingSound)] ? str(stored.typingSound) : d.typingSound,
		needsInputSound: CARD_SOUNDS[str(stored.needsInputSound)] ? str(stored.needsInputSound) : d.needsInputSound,
		completedSound: CARD_SOUNDS[str(stored.completedSound)] ? str(stored.completedSound) : d.completedSound,
		panelWidth: typeof stored.panelWidth === "number" && Number.isFinite(stored.panelWidth) ? Math.min(PANEL_WIDTH.max, Math.max(PANEL_WIDTH.min, stored.panelWidth)) : d.panelWidth,
		drawerWidth: typeof stored.drawerWidth === "number" && stored.drawerWidth >= .25 && stored.drawerWidth <= .85 ? stored.drawerWidth : d.drawerWidth,
		tabGrouping: TAB_GROUPINGS.find((g) => g === stored.tabGrouping) ?? d.tabGrouping,
		keyPalette: key("keyPalette"),
		keyNextTab: key("keyNextTab"),
		keyPrevTab: key("keyPrevTab"),
		keyToggleExplorer: key("keyToggleExplorer"),
		keySearchFiles: key("keySearchFiles"),
		keyGroupTabs: key("keyGroupTabs"),
		keyToggleBoard: key("keyToggleBoard"),
		keyNewCard: key("keyNewCard"),
		keyBack: key("keyBack"),
		keyForward: key("keyForward"),
		...(() => {
			const providers = cleanProviders(stored);
			const chosen = providers.find((p) => p.name === stored.agentProvider) ?? providers[0];
			const agentMode = AGENT_MODES.find((m) => m === stored.agentMode) ?? d.agentMode;
			return {
				providers,
				agentProvider: chosen.name,
				agentMode
			};
		})(),
		boardOnboarded: stored.boardOnboarded === true,
		boardLayout: BOARD_LAYOUTS.find((l) => l === stored.boardLayout) ?? d.boardLayout,
		welcomeSeen: stored.welcomeSeen === true
	};
}
// src/app/settings/settings.ts
var KEYBINDINGS = keybindings(isMac);
var current = {
	saved: defaults(isMac),
	applied: defaults(isMac)
};
var applyListeners = [];
var savedListeners = [];
function onApply(fn) {
	applyListeners.push(fn);
}
function onSaved(fn) {
	savedListeners.push(fn);
}
var previewing = false;
function setPreviewing(on) {
	previewing = on;
}
var DEVICE_FONT = "tabsh.fontSize.device";
var deviceFont = null;
try {
	deviceFont = Number(localStorage.getItem(DEVICE_FONT)) || null;
} catch {}
function storeDeviceFont(size) {
	deviceFont = size;
	try {
		if (size === null) localStorage.removeItem(DEVICE_FONT);
		else localStorage.setItem(DEVICE_FONT, String(size));
	} catch {}
}
function setDeviceFontSize(size) {
	storeDeviceFont(size);
	applySettings(current.applied);
}
var terminalOptions = (s) => ({
	theme: THEMES[s.theme].colors,
	fontFamily: fontStack(FONTS[s.font]),
	fontSize: deviceFont ?? s.fontSize
});
var fontLoads = {};
function loadFont(f) {
	const family = f.google;
	if (!family) return Promise.resolve();
	fontLoads[f.name] ??= new Promise((resolve) => {
		const done = () => resolve();
		const link = document.createElement("link");
		link.rel = "stylesheet";
		link.href = `https://fonts.googleapis.com/css2?family=${family}:wght@400;700&display=block`;
		link.onload = () => Promise.all([document.fonts.load(`400 16px "${f.name}"`), document.fonts.load(`700 16px "${f.name}"`)]).then(done, done);
		link.onerror = done;
		document.head.append(link);
	});
	return fontLoads[f.name];
}
var applySeq = 0;
async function applySettings(s) {
	const seq = ++applySeq;
	await loadFont(FONTS[s.font]);
	if (seq !== applySeq) return;
	current.applied = { ...s };
	const theme = THEMES[s.theme];
	const root = document.documentElement;
	const fontPx = deviceFont ?? s.fontSize;
	const bg = theme.colors.background;
	root.style.setProperty("--term-bg", bg);
	root.style.setProperty("--term-fg", theme.colors.foreground);
	root.style.setProperty("--chat-font-size", `${fontPx}px`);
	const themeMeta = document.querySelector("meta[name=\"theme-color\"]");
	if (themeMeta) themeMeta.setAttribute("content", bg);
	root.classList.add("themed");
	root.classList.toggle("dark", !theme.light);
	for (const fn of applyListeners) fn(s);
}
async function loadSettings() {
	const res = await daemonFetch("/api/settings");
	if (!res.ok) return;
	current.saved = cleanSettings(await res.json(), isMac);
	for (const fn of savedListeners) fn(current.saved);
	if (!previewing) await applySettings(current.saved);
}
function saveSettings(patch) {
	if (patch.fontSize !== void 0) storeDeviceFont(null);
	current.saved = {
		...current.saved,
		...patch
	};
	for (const fn of savedListeners) fn(current.saved);
	applySettings(current.saved);
	daemonFetch("/api/settings", {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(current.saved)
	}).catch(() => {});
}
function saveSetting(key, value) {
	const patch = {};
	patch[key] = value;
	saveSettings(patch);
}
function keyHint(button, label, key) {
	button.addEventListener("pointerenter", () => {
		button.title = `${label} (${keyLabel(current.saved[key], isMac)})`;
	});
}
// src/app/ui/presence.ts
function mergePresence(prev, next, by) {
	const merged = [...next];
	const keys = new Set(next.map(by));
	prev.forEach((item, i) => {
		if (!keys.has(by(item))) merged.splice(Math.min(i, merged.length), 0, item);
	});
	return merged;
}
// src/app/ui/presence.tsx
function Presence(props) {
	const [items, setItems] = createSignal((prev) => mergePresence(prev ?? [], props.each, props.by));
	const leaving = /* @__PURE__ */ new Map();
	createEffect(() => ({
		next: props.each,
		merged: items(),
		by: props.by,
		exit: props.exit
	}), ({ next, merged, by, exit }) => {
		const live = new Set(next.map(by));
		for (const k of leaving.keys()) if (live.has(k)) leaving.delete(k);
		for (const item of merged) {
			const k = by(item);
			if (live.has(k) || leaving.has(k)) continue;
			const token = {};
			leaving.set(k, token);
			exit(item).then(() => {
				if (leaving.get(k) !== token) return;
				leaving.delete(k);
				setItems((list) => list.filter((t) => by(t) !== k));
			});
		}
	});
	return createComponent(For, {
		get each() {
			return items();
		},
		children: (item) => props.children(item)
	});
}
// src/app/sessions/labels.ts
var TAG_COLORS = [
	"#3b82f6",
	"#22c55e",
	"#f59e0b",
	"#ec4899",
	"#a855f7",
	"#14b8a6"
];
function repoName(root) {
	return root.split(/[\\/]/).filter(Boolean).at(-1) ?? root;
}
function tagColor(tag) {
	let h = 0;
	for (const c of tag) h = h * 31 + (c.codePointAt(0) ?? 0) >>> 0;
	return TAG_COLORS[h % TAG_COLORS.length];
}
function cleanTag(raw) {
	return raw.trim().slice(0, 24) || null;
}
function parseTagList(raw) {
	return [...new Set(raw.split(",").map(cleanTag))].filter((t) => !!t);
}
function addTag(picked, raw) {
	return [.../* @__PURE__ */ new Set([...picked, ...parseTagList(raw)])];
}
function searchTags(tags, raw) {
	const q = raw.trim().toLowerCase();
	return q ? tags.filter((t) => t.toLowerCase().includes(q)) : tags;
}
function exactTag(tags, raw) {
	const t = cleanTag(raw)?.toLowerCase();
	return t && tags.find((x) => x.toLowerCase() === t) || null;
}
function pickTyped(picked, known, raw) {
	return addTag(picked, exactTag(known, raw) ?? raw);
}
function pickLeftover(picked, known, raw) {
	return !exactTag(known, raw) && raw.trim() !== "" && searchTags(known, raw).length > 0 ? picked : pickTyped(picked, known, raw);
}
function parseTags(raw) {
	const out = {};
	if (!raw || typeof raw !== "object") return out;
	for (const [id, value] of Object.entries(raw)) {
		const tags = [...new Set((Array.isArray(value) ? value : [value]).map((t) => typeof t === "string" ? cleanTag(t) : null))].filter((t) => !!t);
		if (tags.length) out[id] = tags;
	}
	return out;
}
var sameTags = (a, b) => a.length === b.length && a.every((t, i) => t === b[i]);
function toggleTag(tags, tag, on) {
	const rest = tags.filter((t) => t !== tag);
	return on ? [...rest, tag] : rest;
}
function tagBar(tags) {
	if (tags.length === 1) return tagColor(tags[0]);
	const step = 100 / tags.length;
	return `linear-gradient(to bottom, ${tags.map((t, i) => `${tagColor(t)} ${i * step}% ${(i + 1) * step}%`).join(", ")})`;
}
var groupKey = (kind, value) => `${kind}:${value ?? ""}`;
function groupTabs(tabs, by) {
	if (by === "none") return [];
	const groups = /* @__PURE__ */ new Map();
	const rest = {
		key: groupKey(by, null),
		kind: by,
		value: null,
		ids: []
	};
	for (const { id, labels } of tabs) {
		const values = by === "repo" ? labels.repo ? [labels.repo] : [] : labels.tags;
		if (!values.length) rest.ids.push(id);
		for (const value of values) {
			const key = groupKey(by, value);
			const g = groups.get(key) ?? {
				key,
				kind: by,
				value,
				ids: []
			};
			g.ids.push(id);
			groups.set(key, g);
		}
	}
	return [...groups.values(), ...rest.ids.length ? [rest] : []];
}
function parseCollapsed(raw) {
	if (!Array.isArray(raw)) return /* @__PURE__ */ new Set();
	return new Set(raw.filter((k) => typeof k === "string" && /^(repo|tag):/.test(k)));
}
function joinGroup(key) {
	const m = key?.match(/^(repo|tag):(.+)$/);
	return {
		tag: m?.[1] === "tag" ? m[2] : null,
		repo: m?.[1] === "repo" ? m[2] : null
	};
}
function moveTag(tags, from, to) {
	const swapped = from && tags.includes(from) ? tags.map((t) => t === from ? to : t) : [...tags, to];
	return [...new Set(swapped.filter((t) => !!t))];
}
// src/app/board/glyph.ts
var STATUS_NAMES = {
	backlog: "Backlog",
	in_progress: "In progress",
	needs_input: "Needs input",
	completed: "Completed",
	archived: "Archived"
};
// node_modules/@ui-sdk/core/dist/foundation/forms/text-field.js
var textFields = /* @__PURE__ */ new WeakMap();
var initialText = (options) => {
	const value = options.value ?? options.defaultValue ?? "";
	return {
		value,
		filled: value !== ""
	};
};
var syncText = (options) => options.value === void 0 ? {} : {
	value: options.value,
	filled: options.value !== ""
};
function textFieldApi({ store, options, element }, change, slot) {
	const control = () => element(slot);
	const isControlled = () => options().value !== void 0;
	let writing = false;
	const read = (value) => store.set({
		value,
		filled: value !== ""
	});
	function write(value, reason, event) {
		const el = control();
		if (el?.type === "file" && value !== "") return false;
		if (!change("value", value, {
			reason,
			event
		})) return false;
		if (!isControlled()) read(value);
		if (!el || el.value === value) return true;
		writing = true;
		writeValue(el, value, { asUser: true });
		writing = false;
		return true;
	}
	function typed(el, event) {
		if (writing) return;
		const previous = store.get().value;
		const next = el.value;
		if (next === previous) return;
		if (change("value", next, {
			reason: "input-change",
			event
		})) {
			if (!isControlled()) read(next);
			return;
		}
		if (event.isComposing) return;
		const { selectionStart } = el;
		el.value = previous;
		if (selectionStart !== null) {
			const caret = Math.max(0, selectionStart - (next.length - previous.length));
			el.setSelectionRange(caret, caret);
		}
	}
	const api = {
		getValue: () => store.get().value,
		setValue: (value, { reason = "imperative", event } = {}) => write(value, reason, event),
		clear: ({ reason = "imperative", event } = {}) => write("", reason, event),
		focus: () => control()?.focus(),
		internal: {
			control,
			clearPress: (event) => write("", "clear-press", event),
			bind(el) {
				textFields.set(el, api);
				if (!isControlled()) {
					if (el.value === "" && el.defaultValue === "") writeValue(el, store.get().value);
					read(el.value);
				}
				const cleanups = [
					watchValue(el, (source) => {
						if (source === "write" && !isControlled()) read(el.value);
					}),
					on(el, "input", (event) => typed(el, event)),
					on(el, "compositionend", (event) => typed(el, event)),
					on(pageDocument(el), "reset", (event) => {
						if (event.target !== el.form) return;
						afterReset(event, () => {
							const target = options().defaultValue ?? el.value;
							const show = (value) => {
								if (el.value !== value) el.value = value;
							};
							if (target === store.get().value) {
								show(target);
								return;
							}
							if (!change("value", target, { reason: "reset" })) show(store.get().value);
							else if (!isControlled()) {
								show(target);
								read(target);
							}
						});
					}, { capture: true })
				];
				return () => {
					textFields.delete(el);
					cleanups.forEach((cleanup) => cleanup());
				};
			}
		}
	};
	return api;
}
function focusFromSurroundings(event, container, field) {
	const target = event?.target;
	if (!(target instanceof Element) || !target.isConnected || !container || !field) return;
	const interactive = target.closest("button, a[href], input, textarea, select, label, [tabindex]");
	if (interactive && container.contains(interactive)) return;
	field.focus();
}
// node_modules/@ui-sdk/core/dist/components/input/input.js
function textState(state, props) {
	return {
		filled: state.filled,
		disabled: !!props.disabled,
		readOnly: !!props.readOnly,
		required: !!props.required
	};
}
function textAttrs(state, props) {
	return {
		"data-filled": state.filled ? "" : void 0,
		"data-disabled": props.disabled ? "" : void 0,
		"data-readonly": props.readOnly ? "" : void 0,
		"data-required": props.required ? "" : void 0
	};
}
var input = /* @__PURE__ */ definePrimitive({
	name: "input",
	options: {
		value: "string",
		defaultValue: "string",
		onValueChange: "callback",
		controller: "value"
	},
	state: (options) => initialText(options),
	live: ["value"],
	sync: syncText,
	api: (context) => textFieldApi(context, createChange(context), "root"),
	slots: (slot) => ({ root: slot({
		props: {
			disabled: "boolean",
			readOnly: "boolean",
			required: "boolean"
		},
		state: (state, { props }) => textState(state, props),
		attrs: (state, { props }) => textAttrs(state, props),
		bind: (el, { api }) => api.internal.bind(el)
	}) }),
	agent: { actions: ["setValue", "clear"] }
});
var fieldSelector = "input:not([type=\"hidden\"]), textarea";
function groupAttrs(state) {
	return {
		"data-filled": state.filled ? "" : void 0,
		"data-disabled": state.disabled ? "" : void 0,
		"data-readonly": state.readOnly ? "" : void 0
	};
}
var inputGroup = /* @__PURE__ */ definePrimitive({
	name: "input",
	state: (_options) => ({
		filled: false,
		disabled: false,
		readOnly: false
	}),
	api: ({ store, element }) => {
		inputSource();
		const control = () => element("group")?.querySelector(fieldSelector) ?? void 0;
		function clear(event) {
			const el = control();
			if (!el || store.get().disabled || store.get().readOnly) return;
			const field = textFields.get(el);
			if (field) field.internal.clearPress(event);
			else writeValue(el, "", { asUser: true });
			el.focus();
		}
		return {
			control,
			clear,
			internal: {
				update: (state) => store.set(state),
				escapeKey(event) {
					const { filled, disabled, readOnly } = store.get();
					if (event.key !== "Escape" || event.defaultPrevented || isComposing(event) || event.target !== control() || !element("clear") || !filled || disabled || readOnly) return;
					event.preventDefault();
					clear(event);
				}
			}
		};
	},
	slots: (slot) => ({
		group: slot({
			state: (state) => state,
			attrs: (state) => groupAttrs(state),
			press: ({ api, el }, event) => focusFromSurroundings(event, el, api.control()),
			on: { keydown: (event, { api }) => api.internal.escapeKey(event) },
			bind: (el, { store, api }) => {
				let field;
				let fieldsetDisabled = false;
				let cleanups = [];
				let active = true;
				const update = () => {
					if (!field) return;
					store.set({
						filled: field.value !== "",
						disabled: field.disabled || fieldsetDisabled,
						readOnly: field.readOnly
					});
				};
				const find = () => {
					if (!active) return;
					const next = api.control();
					if (next === field) return;
					cleanups.forEach((cleanup) => cleanup());
					cleanups = [];
					field = next;
					if (!field) return;
					const observer = new MutationObserver(update);
					observer.observe(field, { attributeFilter: ["disabled", "readonly"] });
					cleanups = [
						watchValue(field, update),
						watchFieldsets(field, (disabled) => {
							fieldsetDisabled = disabled;
							update();
						}),
						() => observer.disconnect()
					];
					update();
				};
				find();
				queueMicrotask(find);
				const children = new MutationObserver(find);
				children.observe(el, {
					childList: true,
					subtree: true
				});
				return () => {
					active = false;
					children.disconnect();
					cleanups.forEach((cleanup) => cleanup());
				};
			}
		}),
		clear: slot({
			present: (state) => state.filled && !state.disabled && !state.readOnly,
			state: (state) => state,
			attrs: (state) => ({
				type: "button",
				...groupAttrs(state)
			}),
			press: ({ api }, event) => api.clear(event)
		})
	}),
	agent: { shown: () => false }
});
// node_modules/@ui-sdk/solid/dist/solid/text-control.jsx
var isSet = (value) => value !== void 0 && value !== null && value !== false;
function controlProps(props, field) {
	return () => ({
		disabled: isSet(props.disabled) || !!field?.disabled(),
		readOnly: isSet(props.readonly),
		required: isSet(props.required)
	});
}
function valueProps(value, defaultValue) {
	return () => {
		return value() === void 0 ? { defaultValue: defaultValue() } : { value: value() };
	};
}
function keepControlled(value, control, onValueChange) {
	return (next, details) => {
		onValueChange()?.(next, details);
		if (details.canceled || details.event?.isComposing) return;
		queueMicrotask(() => {
			const el = control();
			const kept = untrack(value);
			if (el && kept !== void 0 && el.value !== kept) el.value = kept;
		});
	};
}
function elementProps(props, field, value, defaultValue) {
	return merge(props, { get name() {
		return props.name ?? field?.name();
	} }, valueProps(value, defaultValue));
}
// node_modules/@ui-sdk/solid/dist/solid/input.jsx
var groupParts = createParts(inputGroup, { clear: "button" });
var Input$1 = /* @__PURE__ */ rootScope(function Input2(props) {
	const field = useFieldControl();
	const keep = keepControlled(() => props.value, () => input$1.api.internal.control(), () => props.onValueChange);
	const input$1 = usePrimitive(input, () => ({
		value: props.value,
		defaultValue: props.defaultValue,
		onValueChange: keep,
		controller: props.controller,
		debug: props.debug
	}));
	const element = elementProps(omit(props, "value", "defaultValue", "onValueChange", "controller", "debug"), field, () => props.value, () => props.defaultValue);
	return usePart(input$1, "root", controlProps(props, field), joinField(field, element, "input"), "input");
});
groupParts.Clear;
// src/app/kit/input.tsx
var inputClass = "h-8 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors file:h-6 file:text-sm file:font-medium focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:bg-input/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50";
var Input = (props) => createComponent(Input$1, merge(props, { get "class"() {
	return cn(inputClass, props.class);
} }));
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
parts.Title;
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
// src/app/sessions/tags.tsx
var _tmpl$$3 = /* @__PURE__ */ template(`<span data-slot=badge><i></i><span></span><!$><!/>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<label class="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent"><input type=checkbox class="m-0 size-4 shrink-0 accent-primary"><i class="size-2 shrink-0 rounded-full"></i><span class="min-w-0 flex-1 truncate">`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<span>Create “<!$><!/>”`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<div class="flex flex-col"><!$><!/><!$><!/>`);
var TAGS_KEY = "tabsh.tags";
var roots = /* @__PURE__ */ new Map();
function storedTags() {
	try {
		return parseTags(JSON.parse(localStorage.getItem(TAGS_KEY) ?? "{}"));
	} catch {
		return {};
	}
}
var tagListeners = [];
function setTags(s, list) {
	const tags = storedTags();
	if (list.length) tags[s.id] = list;
	else delete tags[s.id];
	try {
		localStorage.setItem(TAGS_KEY, JSON.stringify(tags));
	} catch {}
	applyTags(s);
	for (const fn of tagListeners) fn();
}
var usedTags = () => [...new Set(Object.values(storedTags()).flat())].sort();
function tagBadge(tag, ...kids) {
	const style$1 = `--tag: ${tagColor(tag)}`;
	return (() => {
		var _el$ = getNextElement(_tmpl$$3);
		var _el$3 = _el$.firstChild.nextSibling;
		var _el$4 = _el$3.nextSibling;
		var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
		insert(_el$3, tag);
		insert(_el$, kids, _el$5, _el$6);
		effect(() => {
			return {
				e: readShallow(cn(badgeVariants({ variant: "secondary" }), "tag-badge gap-1.5 bg-[color-mix(in_srgb,var(--tag)_22%,transparent)] text-foreground [&>i]:size-2 [&>i]:rounded-full [&>i]:bg-(--tag)")),
				t: readShallow(style$1)
			};
		}, ({ e, t }, _p$) => {
			className(_el$, e, _p$?.e);
			style(_el$, t, _p$?.t);
		});
		return _el$;
	})();
}
var labelsOf = (s) => ({
	repo: s.repo(),
	tags: s.tags()
});
function applyTags(s, all = storedTags()) {
	const tags = all[s.id] ?? [];
	if (!sameTags(tags, s.tags())) s.setTags(tags);
}
var rootOf = (s) => roots.get(s.id) ?? null;
async function refreshRepo(s) {
	try {
		const res = await daemonFetch(`/api/files/root?session=${encodeURIComponent(s.id)}`);
		if (!res.ok) return;
		const { root } = await res.json();
		const name = repoName(root);
		roots.set(s.id, root);
		if (s.repo() === name) return;
		s.setRepo(name);
	} catch {}
}
function CheckRow(props) {
	const dot = `background:${tagColor(props.value)}`;
	let box;
	var _el$7 = getNextElement(_tmpl$2$1);
	var _el$8 = _el$7.firstChild;
	var _el$9 = _el$8.nextSibling;
	var _el$10 = _el$9.nextSibling;
	_el$8.addEventListener("change", () => props.change(box.checked));
	var _ref$ = box;
	typeof _ref$ === "function" || Array.isArray(_ref$) ? ref(() => {
		return _ref$;
	}, _el$8) : box = _el$8;
	insert(_el$10, scope(() => {
		return props.value;
	}));
	effect(() => {
		return {
			e: props.on,
			t: readShallow(dot),
			a: heldRead()
		};
	}, ({ e, t, a }, _p$) => {
		(e !== _p$?.e || !a) && setProperty(_el$8, "checked", e);
		style(_el$9, t, _p$?.t);
	});
	return _el$7;
}
var SEARCH_TAGS = "Search or create tag…";
function CreateTagRow(props) {
	return createComponent(Button, {
		variant: "ghost",
		class: "tags-create h-auto justify-start gap-2 overflow-hidden rounded-md px-2 py-1.5 font-normal focus-visible:bg-accent focus-visible:ring-0 [&>span]:min-w-0 [&>span]:truncate [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
		tabindex: "-1",
		ref: [listen("mousedown", (e) => e.preventDefault()), listen("click", () => props.make())],
		get children() {
			return [memo(() => {
				return icons.plus();
			}), (() => {
				var _el$11 = getNextElement(_tmpl$3$1);
				var _el$13 = _el$11.firstChild.nextSibling;
				var [_el$14, _el$15] = getNextMarker(_el$13.nextSibling);
				insert(_el$11, scope(() => {
					return props.typed.trim();
				}), _el$14, _el$15);
				return _el$11;
			})()];
		}
	});
}
function TagMenu(props) {
	const s = props.session;
	const [read, reread] = syncSignal(0);
	const [typed, setTyped] = syncSignal("");
	const tags = () => {
		read();
		return usedTags();
	};
	const mine = () => {
		read();
		return storedTags()[s.id] ?? [];
	};
	let field;
	const pick = () => {
		if (!field.value.trim()) return;
		setTags(s, pickTyped(storedTags()[s.id] ?? [], usedTags(), field.value));
		field.value = "";
		setTyped("");
		reread((n) => n + 1);
		field.focus();
	};
	return [createComponent(Input, {
		ref: [
			(el) => field = el,
			listen("input", () => setTyped(field.value)),
			listen("keydown", (e) => {
				if (e.key !== "Enter" || e.isComposing) return;
				e.preventDefault();
				pick();
			})
		],
		type: "text",
		class: "mb-1",
		placeholder: SEARCH_TAGS,
		maxlength: 24,
		autocomplete: "off",
		"aria-label": "Search or create tag"
	}), (() => {
		var _el$17 = getNextElement(_tmpl$4$1);
		var _el$18 = _el$17.firstChild;
		var [_el$19, _el$20] = getNextMarker(_el$18.nextSibling);
		var _el$21 = _el$19.nextSibling;
		var [_el$22, _el$23] = getNextMarker(_el$21.nextSibling);
		insert(_el$17, createComponent(For, {
			get each() {
				return searchTags(tags(), typed());
			},
			children: (tag) => createComponent(CheckRow, {
				value: tag,
				get on() {
					return mine().includes(tag);
				},
				change: (on) => setTags(s, toggleTag(storedTags()[s.id] ?? [], tag, on))
			})
		}), _el$19, _el$20);
		insert(_el$17, scope((() => {
			var _c$ = memo(() => {
				return !!(typed().trim() && !exactTag(tags(), typed()));
			});
			return () => {
				return _c$() ? createComponent(CreateTagRow, {
					get typed() {
						return typed();
					},
					make: pick
				}) : void 0;
			};
		})()), _el$22, _el$23);
		return _el$17;
	})()];
}
function adoptTag(id, tag) {
	const all = storedTags();
	all[id] = [.../* @__PURE__ */ new Set([...all[id] ?? [], tag])];
	try {
		localStorage.setItem(TAGS_KEY, JSON.stringify(all));
	} catch {}
	const open = store.sessions.find((s) => s.id === id);
	if (open) applyTags(open);
}
var tagMenu = createPopoverController();
var [tagged, setTagged] = syncSignal(null);
function openTagMenu(s, tab, x, y) {
	setTagged({
		s,
		tab
	});
	flush();
	tagMenu.open({
		payload: s,
		anchor: {
			x,
			y
		}
	});
}
function TagMenuHost() {
	return createComponent(Popover, {
		controller: tagMenu,
		get children() {
			return createComponent(PopoverContent, {
				"aria-label": "Tab tags",
				side: "bottom",
				align: "start",
				class: "w-64 gap-0 p-1",
				finalFocus: () => {
					const t = tagged();
					if (!t || t.tab.isConnected) return t?.tab;
					return document.querySelector(`#tabs .tab:not(.mirror)[data-id="${CSS.escape(t.s.id)}"]`);
				},
				get children() {
					return createComponent(Show, {
						get when() {
							return tagged();
						},
						keyed: true,
						children: (t) => createComponent(TagMenu, { get session() {
							return t.s;
						} })
					});
				}
			});
		}
	});
}
function labelTab(s) {
	applyTags(s);
	refreshRepo(s);
}
function initTabLabels() {
	addEventListener("storage", (e) => {
		if (e.key !== TAGS_KEY && e.key !== null) return;
		const all = storedTags();
		for (const s of store.sessions) applyTags(s, all);
	});
	onActivate(() => {
		if (store.active) refreshRepo(store.active);
	});
	setInterval(() => store.active && !document.hidden && refreshRepo(store.active), 3e3);
}
// src/app/sessions/tab.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<div role=tab tabindex=-1><i class="tab-status mr-1.5 inline-flex shrink-0 text-muted-foreground data-[status=in\\_progress]:[&amp;_svg]:animate-status-pulse data-[status=needs\\_input]:text-needs-input motion-reduce:[&amp;_svg]:animate-none!"aria-hidden=true></i><span class="tab-name min-w-0 flex-1 overflow-hidden text-ellipsis"></span><!$><!/>`);
var statusTitle = (card) => card.note ? `${STATUS_NAMES[card.status]}: ${card.note}` : STATUS_NAMES[card.status];
var tabSessions = /* @__PURE__ */ new WeakMap();
var TAB_CLOSE = "shrink-0 opacity-0 focus-visible:opacity-100 [.tab:hover_&]:opacity-100 [.tab[aria-selected=true]_&]:opacity-100";
var TAB = [
	"relative flex h-7 w-(--tab-max) max-w-(--tab-max) min-w-(--tab-min) flex-[0_1_auto] cursor-pointer select-none items-center gap-2 overflow-hidden whitespace-nowrap rounded-md bg-transparent pr-1 pl-2.5 text-muted-foreground text-sm",
	"[transition:max-width_.2s_ease,min-width_.2s_ease,padding_.2s_ease,opacity_.15s_ease,background-color_.15s_ease,color_.15s_ease] motion-reduce:transition-none",
	"hover:not-aria-selected:bg-[color-mix(in_srgb,transparent_50%,var(--muted))] hover:text-foreground aria-selected:bg-muted aria-selected:font-medium aria-selected:text-foreground",
	"[&.entering]:min-w-0 [&.entering]:max-w-0 [&.entering]:px-0 [&.entering]:opacity-0",
	"[&.leaving]:pointer-events-none [&.leaving]:min-w-0 [&.leaving]:max-w-0 [&.leaving]:px-0 [&.leaving]:opacity-0",
	"[&.dragging]:z-1 [&.dragging]:cursor-grabbing [&.dragging]:bg-muted [&.dragging]:shadow-[0_2px_8px_rgb(0_0_0/.25)] [&.dragging.over-label]:opacity-55 [&.dragging.no-drop]:cursor-not-allowed",
	"[&.tagged]:pl-[1.125rem] [&.tagged]:after:absolute [&.tagged]:after:top-1/2 [&.tagged]:after:left-[.4375rem] [&.tagged]:after:h-4 [&.tagged]:after:w-[3px] [&.tagged]:after:-translate-y-1/2 [&.tagged]:after:rounded-[2px] [&.tagged]:after:bg-(--tag) [&.tagged]:after:content-['']",
	"[&:is(.unread,.bell)]:before:-mr-0.5 [&:is(.unread,.bell)]:before:size-[7px] [&:is(.unread,.bell)]:before:shrink-0 [&:is(.unread,.bell)]:before:rounded-full [&:is(.unread,.bell)]:before:bg-primary [&:is(.unread,.bell)]:before:content-['']",
	"[&.bell]:before:animate-bell-pulse [&.bell]:before:bg-bell motion-reduce:[&.bell]:before:animate-none",
	"[&.archived:not([aria-selected=true])]:hidden"
].join(" ");
function Tab(props) {
	const s = props.session;
	const group = props.group;
	const grow = !props.copy && props.grow !== false;
	const base = props.copy ? "tab mirror" : grow ? "tab entering" : "tab";
	const card = s.card;
	const name = s.name;
	const tags = s.tags;
	const status = createMemo(() => card().status);
	const selected = () => active() === s;
	var _el$ = getNextElement(_tmpl$$2);
	var _el$2 = _el$.firstChild;
	var _el$3 = _el$2.nextSibling;
	var _el$4 = _el$3.nextSibling;
	var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
	_el$._$$contextmenu = (e) => {
		e.preventDefault();
		openTagMenu(s, e.currentTarget, e.clientX, e.clientY);
	};
	_el$.addEventListener("auxclick", (e) => e.button === 1 && closeSession(s));
	_el$._$$click = () => pick(s);
	setAttribute(_el$, "data-group", group);
	insert(_el$2, scope(() => {
		return glyph(status());
	}));
	insert(_el$3, scope(() => {
		return name();
	}));
	insert(_el$, (() => {
		var _ref$ = listen("click", (e) => {
			e.stopPropagation();
			closeSession(s);
		});
		return createComponent(Button, {
			variant: "ghost",
			size: "icon-xs",
			class: TAB_CLOSE,
			"aria-label": "Close terminal",
			ref(r$) {
				(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
			},
			get children() {
				return icons.close();
			}
		});
	})(), _el$5, _el$6);
	effect(() => {
		return {
			e: readShallow([
				base,
				TAB,
				{
					active: selected(),
					bell: s.bell(),
					unread: s.unread(),
					archived: status() === "archived",
					tagged: tags().length > 0,
					leaving: s.leaving()
				}
			]),
			t: s.id,
			a: selected() ? "true" : "false",
			o: name(),
			i: status(),
			n: statusTitle(card())
		};
	}, ({ e, t, a, o, i, n }, _p$) => {
		className(_el$, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$, "data-id", t);
		a !== _p$?.a && setAttribute(_el$, "aria-selected", a);
		o !== _p$?.o && setAttribute(_el$, "title", o);
		i !== _p$?.i && setAttribute(_el$2, "data-status", i);
		n !== _p$?.n && setAttribute(_el$2, "title", n);
	});
	runHydrationEvents();
	const t = _el$;
	createRenderEffect(tags, (list) => {
		if (list.length) t.style.setProperty("--tag", tagBar(list));
	});
	tabSessions.set(t, s);
	if (!grow) return t;
	requestAnimationFrame(() => {
		t.offsetWidth;
		t.classList.remove("entering");
	});
	t.addEventListener("transitionend", function grown(e) {
		if (e.propertyName !== "max-width") return;
		t.removeEventListener("transitionend", grown);
		if (active() === s) t.scrollIntoView({
			block: "nearest",
			inline: "nearest"
		});
	});
	return t;
}
var sessionOfTab = (t) => tabSessions.get(t);
delegateEvents(["click", "contextmenu"]);
// src/app/sessions/order.ts
function dropIndex(centers, x) {
	let i = 0;
	while (i < centers.length && centers[i] < x) i++;
	return i;
}
function inOrder(items, order) {
	const at = (id) => {
		const i = order.indexOf(id);
		return i < 0 ? order.length : i;
	};
	return [...items].sort((a, b) => at(a.id) - at(b.id));
}
// src/app/sessions/tabs.ts
var strip$1 = () => document.getElementById("tabs");
function setName(s, name, save = true) {
	if (s.name() === name) return;
	s.setName(name);
	if (s === store.active) updateBadge();
	if (save) api("PATCH", `/${s.id}`, {
		name,
		auto: true
	}).catch(() => {});
}
function updateFades() {
	const el = strip$1();
	const end = el.scrollWidth - el.clientWidth;
	el.classList.toggle("fade-left", el.scrollLeft > 1);
	el.classList.toggle("fade-right", el.scrollLeft < end - 1);
}
function orderTabs(ids) {
	const sorted = inOrder(store.sessions, ids);
	if (sorted.every((s, i) => s === store.sessions[i])) return;
	setSessions(sorted);
}
function slide(tabs, before) {
	for (const t of tabs) {
		const dx = (before.get(t) ?? 0) - t.getBoundingClientRect().left;
		if (dx) t.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], {
			duration: 150,
			easing: "ease"
		});
	}
}
var labelAt = (x, y) => document.elementsFromPoint(x, y).find((e) => e.matches(".tab-group"));
function dropGroup(tab, x, y) {
	return (labelAt(x, y) ?? tab).closest(".tab-group-box")?.dataset.group ?? null;
}
function initDrag(el) {
	el.addEventListener("pointerdown", (down) => {
		const target = down.target;
		const tab = target.closest(".tab");
		if (down.button !== 0 || !tab || target.closest("button")) return;
		const from = tab.dataset.group ?? null;
		const grab = down.clientX - tab.getBoundingClientRect().left;
		let dragging = false;
		let over;
		const move = (e) => {
			if (!dragging) {
				if (Math.abs(e.clientX - down.clientX) < 5) return;
				dragging = true;
				tab.setPointerCapture(down.pointerId);
				tab.classList.add("dragging");
			}
			const others = [...el.querySelectorAll(".tab:not([hidden]):not(.leaving)")].filter((t) => t !== tab);
			const i = dropIndex(others.map((t) => {
				const r = t.getBoundingClientRect();
				return r.left + r.width / 2;
			}), e.clientX - grab + tab.offsetWidth / 2);
			const ref = i < others.length ? others[i] : others.at(-1)?.nextSibling ?? null;
			if (ref !== tab && tab.nextSibling !== ref) {
				const before = new Map(others.map((t) => [t, t.getBoundingClientRect().left]));
				(ref?.parentElement ?? others.at(-1)?.parentElement ?? el).insertBefore(tab, ref);
				slide(others, before);
			}
			tab.style.transform = "none";
			tab.style.transform = `translateX(${e.clientX - grab - tab.getBoundingClientRect().left}px)`;
			const label = labelAt(e.clientX, e.clientY);
			if (label !== over) {
				over?.classList.remove("drop-target");
				over = label;
			}
			const ok = canMove(from, dropGroup(tab, e.clientX, e.clientY));
			over?.classList.toggle("drop-target", ok);
			tab.classList.toggle("over-label", !!over && ok);
			tab.classList.toggle("no-drop", !ok);
		};
		const up = (e) => {
			removeEventListener("pointermove", move);
			removeEventListener("pointerup", up);
			removeEventListener("pointercancel", up);
			if (!dragging) return;
			over?.classList.remove("drop-target");
			const to = e.type === "pointerup" ? dropGroup(tab, e.clientX, e.clientY) : from;
			const left = tab.getBoundingClientRect().left;
			tab.style.transform = "";
			tab.classList.remove("dragging", "no-drop", "over-label");
			slide([tab], /* @__PURE__ */ new Map([[tab, left]]));
			if (!tab.classList.contains("mirror")) {
				const ids = [...el.querySelectorAll(".tab:not(.mirror)")].map((t) => sessionOf(t)?.id).filter((id) => !!id);
				setSessions(inOrder(store.sessions, ids));
				api("PUT", "/order", { ids }).catch(() => {});
			}
			const s = sessionOf(tab);
			if (s && to !== from) moveToGroup(s, from, to);
			settleTabs();
		};
		addEventListener("pointermove", move);
		addEventListener("pointerup", up);
		addEventListener("pointercancel", up);
	});
}
var collapse = (node) => new Promise((done) => {
	node.addEventListener("transitionend", (e) => e.propertyName === "max-width" && done());
	setTimeout(done, 300);
}).then(() => void setTimeout(updateFades));
function initTabStrip() {
	const el = strip$1();
	el.addEventListener("wheel", (e) => {
		if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
			el.scrollLeft += e.deltaY;
			e.preventDefault();
		}
	}, { passive: false });
	el.addEventListener("scroll", updateFades, { passive: true });
	el.addEventListener("transitionend", updateFades);
	new ResizeObserver(updateFades).observe(el);
	initDrag(el);
}
// src/app/sessions/groups.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<i>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span class=tab-group-name>`);
var _tmpl$3 = /* @__PURE__ */ template(`<small>`);
var _tmpl$4 = /* @__PURE__ */ template(`<div role=presentation><!$><!/><!$><!/>`);
var _tmpl$5 = /* @__PURE__ */ template(`<div id=tabs role=tablist aria-label=Terminals class="no-scrollbar fade-x flex min-w-0 items-center gap-1.5 overflow-x-auto scroll-px-[3px] px-[3px] py-[5px] [--tab-max:13rem] [--tab-min:6.5rem] [&amp;.fade-left]:[--fade-l:2.5rem] [&amp;.fade-right]:[--fade-r:2.5rem]">`);
var COLLAPSED_KEY = "tabsh.collapsed";
function loadCollapsed() {
	try {
		return parseCollapsed(JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? "[]"));
	} catch {
		return /* @__PURE__ */ new Set();
	}
}
var [collapsed, setCollapsed] = syncSignal(loadCollapsed());
var [grouping, setGrouping] = syncSignal(current.applied.tabGrouping);
var activeGroup = null;
var strip = () => document.getElementById("tabs");
function toggleCollapsed(key) {
	const next = new Set(collapsed());
	if (!next.delete(key)) next.add(key);
	setCollapsed(next);
	try {
		localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...next]));
	} catch {}
}
var now = (acc) => acc();
var followed = (acc) => acc();
var onStrip = (s, read = now) => read(s.card).status !== "archived" || s === read(active);
var groups = (read = now) => groupTabs(read(sessionList).filter((s) => onStrip(s, read)).map((s) => ({
	id: s.id,
	labels: {
		repo: read(s.repo),
		tags: read(s.tags)
	}
})), read(grouping));
function kept(map, key, make) {
	const had = map.get(key);
	if (had !== void 0) return had;
	const made = make();
	map.set(key, made);
	return made;
}
var serials = /* @__PURE__ */ new WeakMap();
var serial = 0;
var serialOf = (s) => kept(serials, s, () => ++serial);
var placeCache = /* @__PURE__ */ new WeakMap();
function placeOf(group, s, copy) {
	const key = `${group}/${serialOf(s)}${copy ? "/copy" : ""}`;
	return kept(kept(placeCache, s, () => /* @__PURE__ */ new Map()), key, () => ({
		key,
		s,
		copy
	}));
}
function layoutOf(read = now) {
	const sessions = read(sessionList);
	const all = groups(read);
	if (!all.length) return {
		boxes: [],
		rest: sessions
	};
	const byId = new Map(sessions.map((s) => [s.id, s]));
	const seen = /* @__PURE__ */ new Set();
	return {
		boxes: all.map((group) => ({
			group,
			places: group.ids.map((id) => {
				const copy = seen.has(id);
				seen.add(id);
				return placeOf(group.key, byId.get(id), copy);
			})
		})),
		rest: sessions.filter((s) => !onStrip(s, read))
	};
}
var sessionsOf = (l) => [...l.boxes.flatMap((b) => b.places.map((p) => p.s)), ...l.rest];
var sameLayout = (a, b) => {
	const [x, y] = [sessionsOf(a), sessionsOf(b)];
	return x.length === y.length && x.every((s, i) => s === y[i]) && JSON.stringify(a.boxes.map((box) => box.group)) === JSON.stringify(b.boxes.map((box) => box.group));
};
var lists = /* @__PURE__ */ new Set();
function restore() {
	for (const list of lists) {
		const { parent, rows } = list();
		let at = parent.firstElementChild;
		for (const row of rows) if (row === at) at = at.nextElementSibling;
		else parent.insertBefore(row, at);
	}
}
function createLayout() {
	return createMemo((last) => {
		const next = layoutOf(followed);
		if (last && sameLayout(last, next)) return last;
		untrack(restore);
		return next;
	});
}
var drawn = /* @__PURE__ */ new WeakSet();
function PlacedTab(props) {
	const s = props.session;
	const grow = !drawn.has(s);
	drawn.add(s);
	return createComponent(Tab, {
		session: s,
		get group() {
			return props.group;
		},
		get copy() {
			return props.copy;
		},
		grow
	});
}
function exitBox(box) {
	const inside = [...box.querySelectorAll(":scope > .tab")];
	if (!inside.length || !inside.every((t) => sessionOfTab(t)?.closed)) return Promise.resolve();
	return Promise.all(inside.map(collapse)).then(() => {});
}
var exitTab = (node) => sessionOfTab(node)?.closed ? collapse(node) : Promise.resolve();
function LoneTab(props) {
	const s = props.session;
	const t = createComponent(PlacedTab, { session: s });
	createRenderEffect(() => !onStrip(s, followed), (hidden) => {
		t.hidden = hidden;
	});
	return t;
}
function listed(parent, rows) {
	const list = () => ({
		parent: parent(),
		rows: rows.toArray()
	});
	lists.add(list);
	onCleanup(() => lists.delete(list));
}
function GroupBox(props) {
	const g = props.group;
	const key = g.key;
	const name = g.value ?? (g.kind === "repo" ? "No repo" : "Untagged");
	const shut = () => collapsed().has(key);
	const mine = () => props.layout().boxes.find((b) => b.group.key === key);
	const shown = active;
	const nodes = /* @__PURE__ */ new WeakMap();
	const rows = children(() => createComponent(Presence, {
		get each() {
			return mine()?.places ?? [];
		},
		by: (p) => p.key,
		exit: (p) => {
			const node = nodes.get(p);
			return node ? exitTab(node) : Promise.resolve();
		},
		children: (p) => {
			const t = createComponent(PlacedTab, {
				get session() {
					return p.s;
				},
				group: key,
				get copy() {
					return p.copy;
				}
			});
			createRenderEffect(() => shut() && shown() !== p.s, (hidden) => {
				t.hidden = hidden;
			});
			nodes.set(p, t);
			return t;
		}
	}));
	let label;
	const box = (() => {
		var _el$ = getNextElement(_tmpl$4);
		var _el$5 = _el$.firstChild;
		var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
		var _el$8 = _el$6.nextSibling;
		var [_el$9, _el$10] = getNextMarker(_el$8.nextSibling);
		setAttribute(_el$, "data-group", key);
		insert(_el$, createComponent(Button, {
			ref(r$) {
				var _ref$ = label;
				typeof _ref$ === "function" || Array.isArray(_ref$) ? applyRef(_ref$, r$) : label = r$;
			},
			variant: "secondary",
			class: "tab-group h-6 rounded-md bg-[color-mix(in_srgb,var(--group)_22%,transparent)] px-2.5 text-sm text-foreground hover:bg-[color-mix(in_srgb,var(--group)_34%,transparent)] aria-expanded:bg-[color-mix(in_srgb,var(--group)_22%,transparent)] aria-expanded:text-foreground aria-expanded:hover:bg-[color-mix(in_srgb,var(--group)_34%,transparent)] dark:hover:bg-[color-mix(in_srgb,var(--group)_34%,transparent)] [&.drop-target]:shadow-[0_0_0_2px_var(--group)] [&>i]:size-2 [&>i]:rounded-full [&>i]:bg-(--group) [&>small]:text-[length:inherit] [&>small]:font-normal [&>small]:text-muted-foreground [&>small:empty]:hidden",
			get title() {
				return `${shut() ? "Expand" : "Collapse"} ${name}`;
			},
			get "aria-expanded"() {
				return !shut() ? "true" : "false";
			},
			onClick: () => toggleCollapsed(key),
			get children() {
				return [
					getNextElement(_tmpl$$1),
					(() => {
						var _el$3 = getNextElement(_tmpl$2);
						insert(_el$3, name);
						return _el$3;
					})(),
					(() => {
						var _el$4 = getNextElement(_tmpl$3);
						insert(_el$4, scope((() => {
							var _c$ = memo(() => {
								return !!shut();
							});
							return () => {
								return _c$() ? String(mine()?.group.ids.length ?? 0) : "";
							};
						})()));
						return _el$4;
					})()
				];
			}
		}), _el$6, _el$7);
		insert(_el$, scope(() => {
			return rows();
		}), _el$9, _el$10);
		effect(() => ["tab-group-box relative ml-2.5 flex min-w-[calc(var(--label,0px)+var(--tabs,0)*(var(--tab-min)+.375rem))] flex-[0_1_auto] items-center gap-1.5 first:ml-0 after:absolute after:right-1 after:-bottom-[5px] after:left-1 after:h-0.5 after:rounded-[1px] after:bg-(--group) after:content-['']", { "collapsed after:hidden": shut() }], (_v$, _$p) => {
			className(_el$, _v$, _$p);
		});
		return _el$;
	})();
	box.style.setProperty("--group", g.value ? tagColor(g.value) : "var(--muted-foreground)");
	listed(() => box, { toArray: () => [label, ...rows.toArray()] });
	createEffect(() => [
		mine(),
		shut(),
		shown()
	], () => {
		requestAnimationFrame(() => {
			box.style.setProperty("--label", `${label.offsetWidth}px`);
			box.style.setProperty("--tabs", String(box.querySelectorAll(":scope > .tab:not([hidden]):not(.leaving)").length));
		});
	});
	return box;
}
var boxItems = /* @__PURE__ */ new Map();
var tabItems = /* @__PURE__ */ new WeakMap();
var boxItem = (group) => kept(boxItems, group.key, () => ({ box: group }));
var tabItem = (s) => kept(tabItems, s, () => ({ tab: s }));
function TabStrip() {
	const layout = createLayout();
	const items = createMemo(() => {
		const { boxes, rest } = layout();
		return [...boxes.map((b) => boxItem(b.group)), ...rest.map(tabItem)];
	});
	const nodes = /* @__PURE__ */ new WeakMap();
	const rows = children(() => createComponent(Presence, {
		get each() {
			return items();
		},
		by: (it) => "box" in it ? `group:${it.box.key}` : `tab:${serialOf(it.tab)}`,
		exit: (it) => {
			const node = nodes.get(it);
			if (!node) return Promise.resolve();
			return "box" in it ? exitBox(node) : exitTab(node);
		},
		children: (it) => {
			const node = "box" in it ? createComponent(GroupBox, {
				get group() {
					return it.box;
				},
				layout
			}) : createComponent(LoneTab, { get session() {
				return it.tab;
			} });
			nodes.set(it, node);
			return node;
		}
	}));
	const el = (() => {
		var _el$11 = getNextElement(_tmpl$5);
		insert(_el$11, scope(() => {
			return rows();
		}));
		return _el$11;
	})();
	listed(() => el, rows);
	createEffect(layout, () => {
		requestAnimationFrame(updateFades);
	});
	return el;
}
function settleTabs() {
	restore();
}
function sessionOf(t) {
	const s = sessionOfTab(t);
	return s && store.sessions.includes(s) ? s : void 0;
}
function scrollToTab(s) {
	const places = [...strip().querySelectorAll(".tab")].filter((t) => sessionOfTab(t) === s);
	(places.find((t) => (t.dataset.group ?? null) === activeGroup) ?? places.find((t) => !t.classList.contains("mirror")))?.scrollIntoView({
		block: "nearest",
		inline: "nearest"
	});
}
var canMove = (from, to) => from === to || current.applied.tabGrouping === "tag";
function moveToGroup(s, from, to) {
	if (from === to || !canMove(from, to)) return;
	if (s === store.active) activeGroup = to;
	setTags(s, moveTag(labelsOf(s).tags, joinGroup(from).tag, joinGroup(to).tag));
}
function currentGroup(all) {
	const id = store.active?.id;
	if (!id) return null;
	if (all.some((g) => g.key === activeGroup && g.ids.includes(id))) return activeGroup;
	return all.find((g) => g.ids.includes(id))?.key ?? null;
}
function shownPlaces() {
	const { boxes, rest } = layoutOf();
	if (!boxes.length) return rest.filter((s) => onStrip(s)).map((s) => ({
		s,
		group: null
	}));
	return boxes.flatMap(({ group, places }) => places.filter((p) => !collapsed().has(group.key) || p.s === store.active).map((p) => ({
		s: p.s,
		group: group.key
	})));
}
function shownSessions() {
	return [...new Set(shownPlaces().map((p) => p.s))];
}
function stepTab(step) {
	const from = currentGroup(groups());
	const places = shownPlaces();
	const n = places.length;
	let i = places.findIndex((p) => p.s === store.active && p.group === from);
	if (i < 0) i = places.findIndex((p) => p.s === store.active);
	for (let k = 1; k <= n; k++) {
		const p = places[((i + step * k) % n + n) % n];
		if (p.s !== store.active) {
			activeGroup = p.group;
			return p.s;
		}
	}
	return null;
}
function newTabGroup() {
	const key = currentGroup(groups());
	const { tag, repo } = joinGroup(key);
	const same = repo ? [store.active, ...store.sessions].find((s) => s && labelsOf(s).repo === repo) : void 0;
	activeGroup = key;
	return {
		cwd: same ? rootOf(same) : null,
		tag
	};
}
function initTabGroups() {
	strip().addEventListener("click", (e) => {
		const t = e.target.closest(".tab");
		if (t) activeGroup = t.dataset.group ?? null;
	}, true);
	onApply((s) => {
		setGrouping(s.tabGrouping);
	});
}
// src/app/sessions/reconnect.ts
/** Share one in-flight run; if another call arrives mid-flight, run once more. */
function coalesceAsync(run) {
	let inflight = null;
	let again = false;
	return () => {
		if (inflight) {
			again = true;
			return inflight;
		}
		inflight = (async () => {
			do {
				again = false;
				await run();
			} while (again);
		})().finally(() => {
			inflight = null;
		});
		return inflight;
	};
}
/** Queue `id` once. */
function enqueueReconnect(queue, id) {
	return queue.includes(id) ? queue : [...queue, id];
}
/** Next id to reconnect: the active tab if queued, otherwise FIFO. */
function nextReconnect(queue, activeId) {
	if (!queue.length) return {
		next: null,
		rest: []
	};
	const i = activeId != null ? queue.indexOf(activeId) : -1;
	if (i >= 0) return {
		next: queue[i],
		rest: [...queue.slice(0, i), ...queue.slice(i + 1)]
	};
	return {
		next: queue[0],
		rest: queue.slice(1)
	};
}
var FIRST_RETRY_MS = 1e3;
var LAST_RETRY_MS = 15e3;
/** Backoff between reconnect attempts for one tab, capped like the explorer. */
function retryDelay(attempt, firstMs = FIRST_RETRY_MS, maxMs = LAST_RETRY_MS) {
	return Math.min(firstMs * 2 ** Math.max(0, attempt), maxMs);
}
/** Don't open sockets while the page is hidden (laptop lid, other browser tab). */
function shouldDrainReconnects(documentHidden) {
	return !documentHidden;
}
/** Whether this terminal is on screen (and should hold a socket): the agent's,
* or the selected panel terminal's, so at most two sockets are live. */
function terminalInView(opts) {
	if (opts.documentHidden) return false;
	if (!opts.screenIds.includes(opts.sessionId)) return false;
	if (opts.view === "board" && !opts.drawer) return false;
	return true;
}
// src/app/sessions/split.ts
function splitSessions(list) {
	const byId = new Map(list.map((row) => [row.id, row]));
	const cards = list.filter((row) => !row.parent);
	const sides = /* @__PURE__ */ new Map();
	for (const row of list) {
		if (!row.parent) continue;
		const parent = byId.get(row.parent);
		if (!parent || parent.parent) continue;
		const group = sides.get(row.parent);
		if (group) group.push(row);
		else sides.set(row.parent, [row]);
	}
	return {
		cards,
		sides
	};
}
// src/app/links/provider.ts
var existsCache = /* @__PURE__ */ new Map();
function pathExists(s, path) {
	const key = `${s.id}\0${path}`;
	const now = Date.now();
	const hit = existsCache.get(key);
	if (hit && now - hit.at < 5e3) return hit.ok;
	if (existsCache.size > 500) {
		for (const [k, v] of existsCache) if (now - v.at >= 5e3) existsCache.delete(k);
	}
	const ok = exists(daemonFetch, s.id, path).catch(() => false);
	existsCache.set(key, {
		at: now,
		ok
	});
	return ok;
}
function linkProvider(session, term, el) {
	return { provideLinks(y, cb) {
		const buf = term.buffer.active;
		let top = y - 1;
		while (top > 0 && buf.getLine(top)?.isWrapped) top--;
		let text = "";
		const cells = [];
		for (let row = top;; row++) {
			const line = buf.getLine(row);
			if (!line || row > top && !line.isWrapped) break;
			for (let x = 0; x < line.length; x++) {
				const cell = line.getCell(x);
				if (!cell || cell.getWidth() === 0) continue;
				const chars = cell.getChars() || " ";
				for (let i = 0; i < chars.length; i++) cells.push({
					x: x + 1,
					y: row + 1,
					w: cell.getWidth()
				});
				text += chars;
			}
		}
		const s = session();
		Promise.all(findLinks(text).map(async (f) => {
			const a = cells[f.start];
			const b = cells[f.end - 1];
			if (!a || !b || y < a.y || y > b.y) return null;
			if (f.kind === "path" && !await pathExists(s, f.text)) return null;
			return {
				range: {
					start: {
						x: a.x,
						y: a.y
					},
					end: {
						x: b.x + b.w - 1,
						y: b.y
					}
				},
				text: f.text,
				decorations: {
					underline: true,
					pointerCursor: true
				},
				hover: () => {
					el.title = isMac ? "⌘-click to open" : "Ctrl-click to open";
				},
				leave: () => {
					el.title = "";
				},
				activate(e) {
					if (!(isMac ? e.metaKey : e.ctrlKey)) return;
					if (f.kind === "url") window.open(f.text, "_blank", "noopener,noreferrer");
					else openInPane(s, f);
				}
			};
		})).then((links) => cb(links.filter((l) => l !== null)), () => cb(void 0));
	} };
}
// src/app/sessions/coalesce.ts
function coalescer(write, schedule, cancel) {
	let pending = [];
	let size = 0;
	let handle = null;
	const take = () => {
		if (!pending.length) return null;
		const chunks = pending;
		const total = size;
		pending = [];
		size = 0;
		if (chunks.length === 1) return chunks[0];
		const joined = new Uint8Array(total);
		let at = 0;
		for (const c of chunks) {
			joined.set(c, at);
			at += c.length;
		}
		return joined;
	};
	const drop = () => {
		if (handle !== null) cancel(handle);
		handle = null;
		pending = [];
		size = 0;
	};
	return {
		push(bytes) {
			pending.push(bytes);
			size += bytes.length;
			if (handle !== null) return;
			handle = schedule(() => {
				handle = null;
				const bytes = take();
				if (bytes) write(bytes);
			});
		},
		replay(bytes, parsed) {
			drop();
			write(bytes, parsed);
		},
		drop,
		flush() {
			const bytes = take();
			drop();
			if (bytes) write(bytes);
		}
	};
}
// src/app/sessions/extra-keys.ts
var ARROWS = {
	up: "A",
	down: "B",
	right: "C",
	left: "D"
};
function keyInput(key, appCursor) {
	if (key.length === 1) return key;
	if (key === "esc") return "\x1B";
	if (key === "tab") return "	";
	if (key === "shift-tab") return "\x1B[Z";
	if (key === "ctrl-c") return "";
	if (key === "enter") return "\r";
	if (key === "space") return " ";
	return `${appCursor ? "\x1BO" : "\x1B["}${ARROWS[key]}`;
}
function withCtrl(data) {
	if (data.length !== 1) return data;
	if (data === " ") return "\0";
	if (data === "?") return "";
	const code = data.toUpperCase().charCodeAt(0);
	return code >= 64 && code <= 95 ? String.fromCharCode(code - 64) : data;
}
// src/app/sessions/heartbeat.ts
function heartbeat(send, dead, t, every = 15e3, wait = 4e3) {
	let n = 0;
	let waiting = null;
	let tick = 0;
	let stopped = false;
	const stop = () => {
		stopped = true;
		t.clear(tick);
		if (waiting !== null) t.clear(waiting);
		waiting = null;
	};
	const probe = () => {
		if (stopped || waiting !== null) return;
		n += 1;
		send(n);
		waiting = t.set(() => {
			stop();
			dead();
		}, wait);
	};
	const schedule = () => {
		tick = t.set(() => {
			probe();
			if (!stopped) schedule();
		}, every);
	};
	schedule();
	return {
		probe,
		pong(m) {
			if (m !== n || waiting === null) return;
			t.clear(waiting);
			waiting = null;
		},
		stop
	};
}
// src/app/sessions/keys.ts
function wordJumpSequence(key, mods, isMac) {
	if (!isMac || !mods.altKey || mods.ctrlKey || mods.metaKey) return null;
	if (key === "ArrowLeft") return "\x1B[1;5D";
	if (key === "ArrowRight") return "\x1B[1;5C";
	return null;
}
function pinchFont(start, startGap, gap) {
	const size = Math.round(start * gap / Math.max(1, startGap));
	return Math.min(28, Math.max(11, size));
}
function linesFor(travel, lineHeight) {
	const n = Math.trunc(travel / lineHeight);
	return [n, travel - n * lineHeight];
}
function wordAt(text, col) {
	if (col < 0 || col >= text.length || text[col] === " ") return null;
	let start = col;
	while (start > 0 && text[start - 1] !== " ") start -= 1;
	let end = col + 1;
	while (end < text.length && text[end] !== " ") end += 1;
	return [start, end - start];
}
function spanBetween(a, b, cols) {
	const [from, to] = a.row < b.row || a.row === b.row && a.col <= b.col ? [a, b] : [b, a];
	return [
		from.col,
		from.row,
		(to.row - from.row) * cols + to.col - from.col + 1
	];
}
// src/app/sessions/touch.ts
var LONG_PRESS_MS = 450;
var SLOP_PX = 8;
var gap = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
function watchTouch(term, el) {
	let mode = "idle";
	let startX = 0;
	let startY = 0;
	let lastY = 0;
	let carry = 0;
	let pressTimer = 0;
	let anchor = null;
	let startGap = 0;
	let startFont = 0;
	const cellAt = (x, y) => {
		const screen = el.querySelector(".xterm-screen");
		if (!screen) return null;
		const r = screen.getBoundingClientRect();
		const col = Math.floor((x - r.left) / r.width * term.cols);
		const row = Math.floor((y - r.top) / r.height * term.rows);
		return {
			col: Math.min(term.cols - 1, Math.max(0, col)),
			row: Math.min(term.rows - 1, Math.max(0, row)) + term.buffer.active.viewportY
		};
	};
	const lineHeight = () => (el.querySelector(".xterm-screen")?.getBoundingClientRect().height ?? 0) / term.rows;
	const ownsScroll = () => term.buffer.active.type === "normal";
	el.addEventListener("touchstart", (e) => {
		window.clearTimeout(pressTimer);
		if (e.touches.length === 2) {
			mode = "pinch";
			startGap = gap(e.touches);
			startFont = term.options.fontSize ?? 14;
			return;
		}
		if (e.touches.length !== 1) return;
		mode = "idle";
		({clientX: startX, clientY: startY} = e.touches[0]);
		lastY = startY;
		carry = 0;
		pressTimer = window.setTimeout(() => {
			const cell = cellAt(startX, startY);
			const text = cell && term.buffer.active.getLine(cell.row)?.translateToString();
			const word = cell && text ? wordAt(text, cell.col) : null;
			if (!cell || !word) return;
			mode = "select";
			anchor = {
				col: word[0],
				row: cell.row
			};
			term.select(word[0], cell.row, word[1]);
		}, LONG_PRESS_MS);
	}, {
		capture: true,
		passive: true
	});
	el.addEventListener("touchmove", (e) => {
		if (mode === "pinch") {
			if (e.touches.length !== 2) return;
			e.preventDefault();
			e.stopPropagation();
			const size = pinchFont(startFont, startGap, gap(e.touches));
			if (size !== term.options.fontSize) term.options.fontSize = size;
			return;
		}
		const t = e.touches[0];
		if (mode === "select") {
			e.preventDefault();
			e.stopPropagation();
			const cell = cellAt(t.clientX, t.clientY);
			if (anchor && cell) term.select(...spanBetween(anchor, cell, term.cols));
			return;
		}
		if (mode === "idle") {
			if (Math.hypot(t.clientX - startX, t.clientY - startY) < SLOP_PX) return;
			window.clearTimeout(pressTimer);
			if (!ownsScroll()) return;
			mode = "scroll";
		}
		if (mode !== "scroll") return;
		e.preventDefault();
		e.stopPropagation();
		const [lines, rest] = linesFor(lastY - t.clientY + carry, lineHeight() || 16);
		carry = rest;
		lastY = t.clientY;
		if (lines) term.scrollLines(lines);
	}, {
		capture: true,
		passive: false
	});
	const end = (e) => {
		window.clearTimeout(pressTimer);
		if (mode === "pinch" && e.touches.length < 2) {
			if (term.options.fontSize !== startFont) setDeviceFontSize(term.options.fontSize ?? startFont);
			mode = "idle";
		} else if (mode === "select" && e.touches.length === 0) {
			if (term.hasSelection()) navigator.clipboard?.writeText(term.getSelection()).catch(() => {});
			mode = "idle";
		} else if (e.touches.length === 0) mode = "idle";
	};
	el.addEventListener("touchend", end, {
		capture: true,
		passive: true
	});
	el.addEventListener("touchcancel", end, {
		capture: true,
		passive: true
	});
}
// src/app/sessions/webgl.ts
var software = /swiftshader|software|llvmpipe|basic render/i;
function softwareRenderer(renderer) {
	return renderer === null || software.test(renderer);
}
// src/app/sessions/terminal.tsx
var enc = new TextEncoder();
var gpuAllowed;
function webglAllowed() {
	if (gpuAllowed !== void 0) return gpuAllowed;
	gpuAllowed = false;
	try {
		const canvas = document.createElement("canvas");
		const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
		if (gl) {
			const ext = gl.getExtension("WEBGL_debug_renderer_info");
			gpuAllowed = !softwareRenderer(ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "");
			gl.getExtension("WEBGL_lose_context")?.loseContext();
		}
	} catch {}
	return gpuAllowed;
}
var reconnectQueue = [];
var reconnectAttempts = /* @__PURE__ */ new Map();
var draining = false;
var wakeWatched = false;
function inView(s) {
	const place = here();
	return terminalInView({
		sessionId: s.id,
		screenIds: onScreen().map((t) => t.id),
		view: place.view,
		drawer: place.drawer,
		documentHidden: document.hidden
	});
}
var [ctrlHeld, setCtrlHeld] = syncSignal(false);
function typeKey(key) {
	const s = focusedTerm();
	if (!s) return;
	s.term.input(keyInput(key, s.term.modes.applicationCursorKeysMode), true);
	s.term.scrollToBottom();
}
var beats = /* @__PURE__ */ new WeakMap();
var timers = {
	set: (fn, ms) => window.setTimeout(fn, ms),
	clear: (id) => window.clearTimeout(id)
};
function probeActive() {
	for (const s of onScreen()) if (s.ws) beats.get(s.ws)?.probe();
}
function watchWake() {
	if (wakeWatched) return;
	wakeWatched = true;
	document.addEventListener("visibilitychange", () => {
		syncTerminalVisibility();
		if (!document.hidden) probeActive();
	});
	window.addEventListener("online", probeActive);
	window.addEventListener("pageshow", probeActive);
	onActivate(() => syncTerminalVisibility());
	narrow.addEventListener("change", syncTerminalVisibility);
}
var parkedAt = /* @__PURE__ */ new WeakMap();
function parkedMs(s) {
	if (s.ws && s.ws.readyState < WebSocket.CLOSING) return null;
	const at = parkedAt.get(s);
	return at === void 0 ? Number.POSITIVE_INFINITY : performance.now() - at;
}
function park(s) {
	reconnectQueue = reconnectQueue.filter((id) => id !== s.id);
	reconnectAttempts.delete(s.id);
	s.out.flush();
	const ws = s.ws;
	if (!ws) return;
	parkedAt.set(s, performance.now());
	s.ws = null;
	ws.close();
}
function scheduleReconnect(s) {
	if (s.closed || !inView(s)) return;
	watchWake();
	reconnectQueue = enqueueReconnect(reconnectQueue, s.id);
	kickDrain();
}
function kickDrain() {
	if (draining || !shouldDrainReconnects(document.hidden)) return;
	drainReconnects();
}
function sleep(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
async function drainReconnects() {
	if (draining) return;
	draining = true;
	try {
		while (reconnectQueue.length && shouldDrainReconnects(document.hidden)) {
			const { next, rest } = nextReconnect(reconnectQueue, store.active?.id ?? null);
			reconnectQueue = rest;
			if (!next) break;
			const s = findTerm(next);
			if (!s || s.closed || !inView(s)) {
				reconnectAttempts.delete(next);
				continue;
			}
			if (s.ws?.readyState === WebSocket.OPEN || s.ws?.readyState === WebSocket.CONNECTING) {
				reconnectAttempts.delete(next);
				continue;
			}
			const attempt = reconnectAttempts.get(next) ?? 0;
			if (attempt > 0) await sleep(retryDelay(attempt - 1));
			await sync().catch(() => {});
			if (s.closed || !inView(s) || s.ws?.readyState === WebSocket.OPEN) {
				reconnectAttempts.delete(next);
				continue;
			}
			if (await connect(s)) reconnectAttempts.delete(next);
			else if (!s.closed && inView(s)) reconnectAttempts.set(next, attempt + 1);
		}
	} finally {
		draining = false;
		if (reconnectQueue.length && shouldDrainReconnects(document.hidden)) kickDrain();
	}
}
function syncTerminalVisibility() {
	watchWake();
	for (const s of allTerms()) {
		if (s.closed) continue;
		if (inView(s) && !isChatCard(s)) {
			const state = s.ws?.readyState;
			if (state !== WebSocket.OPEN && state !== WebSocket.CONNECTING) connect(s);
		} else park(s);
	}
}
function openSession(info) {
	const known = findTerm(info.id);
	if (known) return known;
	const { id, name } = info;
	const parent = info.parent ?? null;
	const el = document.createElement("div");
	el.className = "term absolute inset-0 hidden [&.active]:block pointer-coarse:select-none pointer-coarse:[-webkit-touch-callout:none]";
	const term = new Terminal({
		cursorBlink: true,
		rightClickSelectsWord: false,
		...terminalOptions(current.applied)
	});
	const fit = new FitAddon.FitAddon();
	term.loadAddon(fit);
	term.open(el);
	if (webglAllowed()) try {
		const webgl = new WebglAddon.WebglAddon();
		webgl.onContextLoss(() => webgl.dispose());
		term.loadAddon(webgl);
	} catch {}
	for (const [k, v] of [
		["autocorrect", "off"],
		["autocapitalize", "off"],
		["autocomplete", "off"],
		["spellcheck", "false"]
	]) term.textarea?.setAttribute(k, v);
	term.registerLinkProvider(linkProvider(() => s, term, el));
	term.attachCustomKeyEventHandler((event) => {
		if (event.type !== "keydown") return true;
		const sequence = wordJumpSequence(event.key, event, isMac);
		if (!sequence) return true;
		term.input(sequence);
		return false;
	});
	let bottomBtn;
	const bottomHost = document.createElement("div");
	bottomHost.className = "contents";
	const disposeBottom = render(() => createComponent(Button, {
		ref(r$) {
			var _ref$ = bottomBtn;
			typeof _ref$ === "function" || Array.isArray(_ref$) ? applyRef(_ref$, r$) : bottomBtn = r$;
		},
		variant: "secondary",
		size: "icon-sm",
		class: "term-bottom absolute right-4 bottom-3 z-5 rounded-full shadow-[0_2px_8px_rgb(0_0_0/.25)]",
		"aria-label": "Scroll to bottom",
		title: "Scroll to bottom",
		hidden: true,
		onClick: () => {
			term.scrollToBottom();
			syncScrolled();
			term.focus();
		},
		get children() {
			return icons.chevronDown();
		}
	}), bottomHost);
	term.loadAddon({
		activate() {},
		dispose: disposeBottom
	});
	const syncScrolled = () => {
		const buf = term.buffer.active;
		bottomBtn.hidden = !(buf.viewportY < buf.baseY);
	};
	term.onScroll(syncScrolled);
	term.onWriteParsed(syncScrolled);
	term.buffer.onBufferChange(syncScrolled);
	el.addEventListener("wheel", () => requestAnimationFrame(syncScrolled), { passive: true });
	el.append(bottomHost);
	el.addEventListener("contextmenu", (e) => {
		e.preventDefault();
		if (term.modes.mouseTrackingMode !== "none") return;
		if (term.hasSelection()) {
			navigator.clipboard?.writeText(term.getSelection()).catch(() => {});
			term.clearSelection();
		} else navigator.clipboard?.readText().then((text) => text && term.paste(text)).catch(() => {});
		term.focus();
	});
	const [readName, writeName] = syncSignal(name);
	const [readBell, writeBell] = syncSignal(false);
	const [readUnread, writeUnread] = syncSignal(false);
	const [readCard, writeCard] = syncSignal(cardOf(info));
	const [readTags, writeTags] = syncSignal([]);
	const [readRepo, writeRepo] = syncSignal(null);
	const [readLeaving, writeLeaving] = syncSignal(false);
	const [readSides, writeSides] = syncSignal([]);
	const s = {
		id,
		name: readName,
		setName: writeName,
		term,
		fit,
		el,
		ws: null,
		out: coalescer((bytes, parsed) => term.write(bytes, parsed), (fn) => requestAnimationFrame(fn), (handle) => cancelAnimationFrame(handle)),
		closed: false,
		stream: null,
		replaying: false,
		parsingReplay: false,
		bell: readBell,
		setBell: writeBell,
		unread: readUnread,
		setUnread: writeUnread,
		card: readCard,
		setCard: writeCard,
		tags: readTags,
		setTags: writeTags,
		repo: readRepo,
		setRepo: writeRepo,
		leaving: readLeaving,
		setLeaving: writeLeaving,
		closing: false,
		pinned: info.pinned,
		parent,
		mode: info.mode === "ui" ? "ui" : "tui",
		sides: readSides,
		setSides: writeSides
	};
	if (parent) {
		const card = store.sessions.find((c) => c.id === parent);
		if (!card) {
			s.closed = true;
			s.term.dispose();
			return s;
		}
		card.setSides([...card.sides(), s]);
	} else {
		setSessions([...store.sessions, s]);
		labelTab(s);
	}
	term.onData((d) => {
		if (s.parsingReplay || s.ws?.readyState !== WebSocket.OPEN) return;
		if (ctrlHeld()) {
			setCtrlHeld(false);
			d = withCtrl(d);
		}
		s.ws.send(enc.encode(d));
	});
	watchTouch(term, el);
	term.onTitleChange((t) => t && !s.pinned && setName(s, t));
	watchWake();
	syncTerminalVisibility();
	return s;
}
function termSessions(prev) {
	const live = sessionList().flatMap((s) => [s, ...s.sides()]);
	const kept = new Set(live);
	const known = new Set(prev);
	return [...prev.filter((s) => kept.has(s)), ...live.filter((s) => !known.has(s))];
}
function sideSessions(prev) {
	return termSessions(prev).filter((s) => s.parent !== null);
}
function TermHost(props) {
	const s = props.session;
	const side = s.parent !== null;
	const shown = () => (side ? panelTerm() : active()) === s;
	createRenderEffect(shown, (on) => {
		s.el.classList.toggle("active", on);
	});
	const turn = createMemo(side ? panelTurn : shownTurn);
	createEffect(turn, () => untrack(() => {
		const card = active();
		if (!shown() || !card) return;
		if (!side) scrollToTab(card);
		sendSize(s);
		s.term.focus();
	}));
	return s.el;
}
function connect(s) {
	return new Promise((resolve) => {
		const seen = s.stream;
		const ws = new WebSocket(socketUrl(s.id) + (seen ? `&resume=${seen.epoch}:${seen.at}` : ""));
		ws.binaryType = "arraybuffer";
		s.ws = ws;
		let settled = false;
		const finish = (ok) => {
			if (settled) return;
			settled = true;
			resolve(ok);
		};
		let resumed = false;
		ws.onopen = () => {
			s.stream = null;
			s.replaying = true;
			s.parsingReplay = false;
			sendSize(s);
		};
		ws.onmessage = (e) => {
			if (s.ws !== ws) return;
			if (typeof e.data === "string") {
				const msg = JSON.parse(e.data);
				if (typeof msg.pong === "number") beats.get(ws)?.pong(msg.pong);
				else if (msg.stream) {
					s.stream = {
						epoch: msg.stream.epoch,
						at: msg.stream.at
					};
					resumed = msg.stream.resumed === true && seen?.epoch === msg.stream.epoch;
				} else if (msg.bell) ring(s);
				else if (msg.exit) {
					if (s.card().status === "archived" || s.closing) {
						s.ws?.close();
						s.ws = null;
						finish(false);
						return;
					}
					removeSession(s);
					finish(false);
				}
				return;
			}
			const bytes = new Uint8Array(e.data);
			if (s.replaying) {
				s.replaying = false;
				s.parsingReplay = true;
				const hb = heartbeat((n) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ ping: n })), () => dropped(), timers);
				beats.set(ws, hb);
				hb.probe();
				if (resumed) s.out.flush();
				else {
					s.out.drop();
					s.term.reset();
				}
				s.out.replay(bytes, () => {
					if (s.ws === ws) s.parsingReplay = false;
					finish(true);
				});
				return;
			}
			if (s.stream) s.stream.at += bytes.length;
			s.out.push(bytes);
			if (!looked(s)) s.setUnread(true);
		};
		const dropped = () => {
			beats.get(ws)?.stop();
			ws.onclose = null;
			if (ws.readyState < WebSocket.CLOSING) ws.close();
			if (s.ws !== ws) {
				finish(false);
				return;
			}
			if (s.closed) {
				finish(false);
				return;
			}
			parkedAt.set(s, performance.now());
			finish(false);
			if (inView(s)) scheduleReconnect(s);
		};
		ws.onclose = dropped;
	});
}
// src/app/sessions/store.ts
var activateListeners = [];
function onActivate(fn) {
	activateListeners.push(fn);
}
var [sessionList, setSessionList] = syncSignal([]);
var [active, setActive] = syncSignal(null);
var [panelTerm, setPanelTerm] = syncSignal(null);
var [panelFocused, setPanelFocused] = syncSignal(false);
var [panelCovers, setPanelCovers] = syncSignal(false);
var [shownTurn, setShownTurn] = syncSignal({});
var [panelTurn, setPanelTurn] = syncSignal({});
function onScreen() {
	const out = [];
	const covered = narrow.matches && panelCovers();
	const agent = active();
	if (agent && !covered) out.push(agent);
	const side = panelTerm();
	if (side && (!narrow.matches || covered)) out.push(side);
	return out;
}
function isOnScreen(s) {
	return onScreen().includes(s);
}
function focusedTerm() {
	const side = panelTerm();
	const covered = panelCovers();
	if (narrow.matches) return covered && side ? side : active();
	const inPanel = !!document.activeElement?.closest("#panel");
	return panelFocused() && inPanel && side ? side : active();
}
function looked(s) {
	return lookedAt(s.id, onScreen().map((t) => t.id), {
		windowFocused: document.hasFocus(),
		documentHidden: document.hidden
	});
}
function isChatCard(s) {
	return s.mode === "ui" && s.parent === null;
}
function findTerm(id) {
	for (const card of sessionList()) {
		if (card.id === id) return card;
		const side = card.sides().find((s) => s.id === id);
		if (side) return side;
	}
}
function allTerms() {
	return sessionList().flatMap((card) => [card, ...card.sides()]);
}
var store = {
	get sessions() {
		return sessionList();
	},
	get active() {
		return active();
	}
};
var [noTab, setNoTab] = syncSignal(false);
function setSessions(next) {
	setSessionList(next);
}
var ACTIVE_KEY = "tabsh.active";
var rememberActive = () => {
	try {
		localStorage.setItem(ACTIVE_KEY, store.active?.id ?? "");
	} catch {}
};
var savedActive = () => {
	try {
		return localStorage.getItem(ACTIVE_KEY);
	} catch {
		return null;
	}
};
async function openTab(body, focus = true) {
	const { tag } = newTabGroup();
	const info = await api("POST", "", body);
	if (tag) adoptTag(info.id, tag);
	const s = openSession(info);
	if (focus) go({ tab: s.id });
	return s;
}
async function newSession() {
	const { cwd } = newTabGroup();
	await (cwd ? openTab({ cwd }).catch(() => openTab()) : openTab());
}
async function newTabAt(cwd) {
	await openTab({ cwd }).catch(console.error);
}
var sync = coalesceAsync(async () => {
	const askedCards = new Set(store.sessions);
	const askedSides = new Set(store.sessions.flatMap((s) => s.sides()));
	const { cards, sides } = splitSessions(await api("GET", "") ?? []);
	const cardIds = new Set(cards.map((s) => s.id));
	for (const s of store.sessions.filter((s) => askedCards.has(s) && !cardIds.has(s.id))) removeSession(s);
	for (const info of cards) {
		const s = store.sessions.find((s) => s.id === info.id);
		if (s) {
			s.pinned = info.pinned;
			setName(s, info.name, false);
			applyCard(s, cardOf(info));
		} else openSession(info);
	}
	for (const card of store.sessions) {
		const want = sides.get(card.id) ?? [];
		const wantIds = new Set(want.map((s) => s.id));
		for (const side of card.sides().filter((s) => askedSides.has(s) && !wantIds.has(s.id))) removeSession(side);
		for (const info of want) {
			const s = card.sides().find((x) => x.id === info.id);
			if (s) {
				s.pinned = info.pinned;
				setName(s, info.name, false);
			} else openSession(info);
		}
	}
	orderTabs(cards.map((s) => s.id));
	if (!store.active && store.sessions.length) go({ tab: (shownSessions()[0] ?? store.sessions[0]).id }, "replace");
});
var sentSize = /* @__PURE__ */ new WeakMap();
function sendSize(s) {
	if (!isOnScreen(s)) return;
	s.fit.fit();
	const ws = s.ws;
	if (ws?.readyState !== WebSocket.OPEN) return;
	const { cols, rows } = s.term;
	if (sentSize.get(ws) === `${cols}x${rows}`) return;
	sentSize.set(ws, `${cols}x${rows}`);
	ws.send(JSON.stringify({
		cols,
		rows
	}));
}
function activate(s) {
	setActive(s);
	setNoTab(!s);
	setPanelTerm(null);
	if (s) {
		s.setUnread(false);
		setShownTurn({});
	}
	flush();
	loadedPane()?.select(null);
	updateBadge();
	if (s && !document.hidden) clearBell(s);
	rememberActive();
	for (const fn of activateListeners) fn();
}
function pick(s) {
	if (s === store.active) focusAgentSurface(isChatCard(s), s.id, s.term);
	else go({ tab: s.id });
}
function cycleTab(step) {
	const next = stepTab(step);
	if (next) go({ tab: next.id });
}
async function closeSession(s) {
	if (!s.parent && !(loadedPane()?.confirmDiscard(s.id) ?? true)) return;
	s.closing = true;
	const res = await api("DELETE", `/${s.id}`).catch(() => null);
	if (res?.cleanup_note) {
		applyCard(s, {
			...s.card(),
			cleanupNote: res.cleanup_note
		});
		await new Promise((r) => setTimeout(r, 1200));
	}
	removeSession(s);
}
function dropTerm(s) {
	s.closed = true;
	loadedPane()?.forget(s.id);
	s.ws?.close();
	s.out.drop();
	s.term.dispose();
}
function removeSession(s) {
	if (s.closed) return;
	if (s.parent) {
		dropTerm(s);
		const card = store.sessions.find((c) => c.id === s.parent);
		if (card) card.setSides(card.sides().filter((t) => t !== s));
		if (panelTerm() === s) setPanelTerm(null);
		return;
	}
	for (const side of [...s.sides()]) if (!side.closed) dropTerm(side);
	s.setSides([]);
	dropTerm(s);
	s.setLeaving(true);
	const i = store.sessions.indexOf(s);
	const sessions = store.sessions.filter((t) => t !== s);
	setSessions(sessions);
	if (store.active === s) {
		setActive(null);
		setPanelTerm(null);
		const rest = shownSessions();
		const next = rest.find((t) => sessions.indexOf(t) >= i) ?? rest.at(-1);
		go({ tab: (next ?? sessions[Math.min(i, sessions.length - 1)])?.id ?? null }, "replace");
	} else updateBadge();
}
function initTabRouting() {
	onPlace("tab", (to) => {
		const s = store.sessions.find((s) => s.id === to.tab);
		if (s) {
			if (s !== store.active) activate(s);
			return;
		}
		const first = shownSessions()[0] ?? store.sessions[0] ?? null;
		activate(first);
		if ((first?.id ?? null) !== to.tab) return { tab: first?.id ?? null };
	});
}
// src/app/sessions/bell.ts
var faviconSvg = (badge) => "data:image/svg+xml," + encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 32 32\"><rect width=\"32\" height=\"32\" rx=\"7\" fill=\"#18181b\"/><path d=\"M8 11l5 5-5 5M15 22h9\" fill=\"none\" stroke=\"#e4e4e7\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>" + (badge ? "<circle cx=\"25\" cy=\"7\" r=\"6.5\" fill=\"#f97316\" stroke=\"#18181b\" stroke-width=\"2\"/>" : "") + "</svg>");
var FAVICON = faviconSvg(false);
var FAVICON_BELL = faviconSvg(true);
var favicon = () => document.getElementById("favicon");
var rings = /* @__PURE__ */ new WeakMap();
function ring(s) {
	if (looked(s)) return;
	markBell(s);
	if (s.parent) {
		const card = store.sessions.find((c) => c.id === s.parent);
		if (card) markBell(card);
	}
}
function markBell(s) {
	const n = (rings.get(s) ?? 0) + 1;
	rings.set(s, n);
	if (s.bell() && !document.hidden) {
		s.setBell(false);
		requestAnimationFrame(() => requestAnimationFrame(() => {
			if (rings.get(s) !== n) return;
			s.setBell(true);
			updateBadge();
		}));
		return;
	}
	s.setBell(true);
	updateBadge();
}
function clearBell(s) {
	if (!s) return;
	rings.set(s, (rings.get(s) ?? 0) + 1);
	if (!s.bell()) return;
	s.setBell(false);
	updateBadge();
}
function updateBadge() {
	const ringing = store.sessions.filter((x) => x.bell()).length;
	favicon().href = ringing ? FAVICON_BELL : FAVICON;
	const name = store.active?.name() ?? "tabsh";
	document.title = ringing ? `🔔 ${name}` : name;
}
function initBell() {
	const seen = () => {
		if (document.hidden) return;
		for (const s of onScreen()) {
			s.setUnread(false);
			clearBell(s);
		}
	};
	document.addEventListener("visibilitychange", seen);
	addEventListener("focus", seen);
	favicon().href = FAVICON;
}
// src/app/kit/later.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div class="fixed inset-x-0 bottom-4 z-50 mx-auto flex w-fit items-center gap-3 rounded-md border bg-popover px-4 py-2 text-popover-foreground shadow-md"role=alert><span>Couldn't load part of tabsh. It may have been updated, or you're offline.</span><!$><!/>`);
var banner = null;
function loadFailed() {
	if (banner) return;
	banner = document.createElement("div");
	banner.id = "load-failed";
	document.body.append(banner);
	render(() => (() => {
		var _el$ = getNextElement(_tmpl$);
		var _el$3 = _el$.firstChild.nextSibling;
		var [_el$4, _el$5] = getNextMarker(_el$3.nextSibling);
		insert(_el$, createComponent(Button, {
			size: "sm",
			onClick: () => location.reload(),
			children: "Reload"
		}), _el$4, _el$5);
		return _el$;
	})(), banner);
}
function later(load, options = {}) {
	const [comp, setComp] = syncSignal(null);
	let loading = null;
	const ready = () => {
		loading ??= load().then((c) => {
			setComp(() => c);
			flush();
		}, (err) => {
			loading = null;
			loadFailed();
			throw err;
		});
		return loading;
	};
	const view = (props) => {
		if (options.onMount) ready().catch(console.error);
		return createComponent(Show, {
			get when() {
				return comp();
			},
			keyed: true,
			children: (c) => createComponent(c, props)
		});
	};
	return Object.assign(view, { ready });
}
// src/app/board/card-menu.ts
var loaded = null;
var mounted = false;
var menus = () => __vitePreload(() => import("./move-menu.BjeTIavF.js").then((m) => {
	loaded = m;
	return m;
}), __vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]));
var STATUS_GLYPH = "status-glyph inline-flex shrink-0 text-muted-foreground data-[status^=needs]:text-needs-input";
var edit = () => {};
var editCard = (s) => edit(s);
function setEditCard(fn) {
	edit = fn;
}
var CardMenuHost = later(() => menus().then((m) => m.CardMenuHost));
var DrawerMoveButton = later(() => menus().then((m) => m.DrawerMoveButton), { onMount: true });
function openCardMenu(s, el, x, y) {
	if (loaded && mounted) {
		loaded.openCardMenu(s, el, x, y);
		return;
	}
	CardMenuHost.ready().then(() => {
		mounted = true;
	}).then(menus).then((m) => m.openCardMenu(s, el, x, y), console.error);
}
export { orderTabs as $, planMove as $t, sendSize as A, terminalOptions as At, ctrlHeld as B, FONT_SIZES as Bt, noTab as C, keyHint as Ct, panelCovers as D, saveSetting as Dt, openTab as E, onSaved as Et, setPanelTurn as F, comboProblem as Ft, syncTerminalVisibility as G, applyCard as Gt, parkedMs as H, TYPING_SOUNDS as Ht, setShownTurn as I, keyLabel as It, TabStrip as J, setMotion as Jt, termSessions as K, cardOf as Kt, store as L, matchesKey as Lt, setPanelCovers as M, nextLayout as Mt, setPanelFocused as N, providerNameProblem as Nt, panelTerm as O, saveSettings as Ot, setPanelTerm as P, comboFromEvent as Pt, initTabStrip as Q, clipBox as Qt, sync as R, CARD_SOUNDS as Rt, newTabAt as S, current as St, onScreen as T, onApply as Tt, setCtrlHeld as U, fontStack as Ut, openSession as V, THEMES as Vt, sideSessions as W, prefersLight as Wt, initTabGroups as X, unmarkMove as Xt, grouping as Y, setStatus as Yt, newTabGroup as Z, canStart as Zt, initTabRouting as _, searchTags as _t, openCardMenu as a, setTags as at, looked as b, KEYBINDINGS as bt, clearBell as c, Popover as ct, active as d, Input as dt, seen as en, setName as et, allTerms as f, inputClass as ft, focusedTerm as g, pickTyped as gt, findTerm as h, pickLeftover as ht, editCard as i, initTabLabels as it, sessionList as j, PANEL_WIDTH as jt, savedActive as k, setPreviewing as kt, initBell as l, PopoverContent as lt, cycleTab as m, exactTag as mt, DrawerMoveButton as n, SEARCH_TAGS as nt, setEditCard as o, tagBadge as ot, closeSession as p, STATUS_NAMES as pt, typeKey as q, markMove as qt, STATUS_GLYPH as r, TagMenuHost as rt, later as s, usedTags as st, CardMenuHost as t, activityEffect as tn, CreateTagRow as tt, ring as u, PopoverTrigger as ut, isChatCard as v, tagColor as vt, onActivate as w, loadSettings as wt, newSession as x, applySettings as xt, isOnScreen as y, toggleTag as yt, TermHost as z, FONTS as zt };
