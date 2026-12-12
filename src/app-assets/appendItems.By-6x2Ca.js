const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/core.DXR22lY_.js","_astro/core.QYBpRn50.js","_astro/lib.D6eivFBK.js","_astro/rolldown-runtime.nwr4M8im.js","_astro/ccount.Dkq8ZATN.js"])))=>i.map(i=>d[i]);
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { a as zwitch, c as find, i as stringifyEntities, l as htmlVoidElements, n as stringify$1, o as html$2, r as stringify, s as svg, t as whitespace } from "./lib.D6eivFBK.js";
import { t as ccount } from "./ccount.Dkq8ZATN.js";
// node_modules/@pierre/diffs/dist/highlighter/languages/constants.js
var ResolvedLanguages = /* @__PURE__ */ new Map();
var ResolvingLanguages = /* @__PURE__ */ new Map();
var RegisteredCustomLanguages = /* @__PURE__ */ new Map();
var RegisteredHighlightsLanguages = /* @__PURE__ */ new Map();
var ResolvedHighlightsLanguages = /* @__PURE__ */ new Map();
var AttachedLanguages = /* @__PURE__ */ new Set();
// node_modules/@pierre/diffs/dist/utils/isWorkerContext.js
function isWorkerContext() {
	return typeof WorkerGlobalScope !== "undefined" && typeof self !== "undefined" && self instanceof WorkerGlobalScope;
}
// node_modules/@pierre/diffs/dist/highlighter/themes/createCachedLoader.js
function createCachedLoader(loader) {
	let cached;
	return () => cached ??= loader().then((loaded) => {
		cached = loaded;
		return loaded;
	}, (error) => {
		cached = void 0;
		throw error;
	});
}
// node_modules/@pierre/diffs/node_modules/@pierre/theming/dist/modules/unwrapDefault.js
function unwrapDefault(value) {
	return value !== null && typeof value === "object" && "default" in value ? value.default : value;
}
// node_modules/@pierre/diffs/node_modules/@pierre/theming/dist/modules/createThemeResolver.js
var DuplicateThemeError = class extends Error {
	constructor(name) {
		super(`Theme "${name}" is already registered`);
		this.name = "DuplicateThemeError";
	}
};
var UnregisteredThemeError = class extends Error {
	constructor(name) {
		super(`No loader registered for theme "${name}"`);
		this.name = "UnregisteredThemeError";
	}
};
var UnresolvedThemeError = class extends Error {
	constructor(name) {
		super(`Theme "${name}" has not been resolved`);
		this.name = "UnresolvedThemeError";
	}
};
function createThemeResolver(options = {}) {
	const loaders = /* @__PURE__ */ new Map();
	const resolved = /* @__PURE__ */ new Map();
	const inflight = /* @__PURE__ */ new Map();
	let cacheGeneration = 0;
	function registerTheme(name, loader) {
		if (loaders.has(name)) throw new DuplicateThemeError(name);
		loaders.set(name, loader);
	}
	function registerThemeIfAbsent(name, loader) {
		if (loaders.has(name)) return false;
		loaders.set(name, loader);
		return true;
	}
	function hasRegisteredTheme(name) {
		return loaders.has(name);
	}
	function resolveTheme(name) {
		const cached = resolved.get(name);
		if (cached !== void 0) return Promise.resolve(cached);
		const existing = inflight.get(name);
		if (existing !== void 0) return existing;
		const loader = loaders.get(name);
		if (loader === void 0 && options.fallbackLoader === void 0) return Promise.reject(new UnregisteredThemeError(name));
		const generation = cacheGeneration;
		const promise = Promise.resolve().then(() => loader !== void 0 ? loader() : options.fallbackLoader?.(name)).then(async (result) => {
			if (result === void 0) throw new UnregisteredThemeError(name);
			const loaded = unwrapDefault(result);
			const theme = options.normalizeTheme === void 0 ? loaded : await options.normalizeTheme(loaded, name);
			if (generation === cacheGeneration) resolved.set(name, theme);
			if (inflight.get(name) === promise) inflight.delete(name);
			return theme;
		}).catch((err) => {
			if (inflight.get(name) === promise) inflight.delete(name);
			throw err;
		});
		inflight.set(name, promise);
		return promise;
	}
	function resolveThemes(names) {
		return Promise.all(names.map((name) => resolveTheme(name)));
	}
	function seedResolvedTheme(name, theme) {
		resolved.set(name, theme);
	}
	function seedResolvedThemes(entries) {
		for (const [name, theme] of entries) seedResolvedTheme(name, theme);
	}
	function getResolvedTheme(name) {
		return resolved.get(name);
	}
	function getResolvedThemes(names) {
		const themes = [];
		for (const name of names) {
			const theme = resolved.get(name);
			if (theme === void 0) throw new UnresolvedThemeError(name);
			themes.push(theme);
		}
		return themes;
	}
	function hasResolvedTheme(name) {
		return resolved.has(name);
	}
	function hasResolvedThemes(names) {
		for (const name of names) if (!resolved.has(name)) return false;
		return true;
	}
	function getResolvedOrResolveTheme(name) {
		const cached = resolved.get(name);
		if (cached !== void 0) return cached;
		return resolveTheme(name);
	}
	function clearResolvedThemes() {
		cacheGeneration++;
		resolved.clear();
		inflight.clear();
	}
	return {
		clearResolvedThemes,
		getResolvedOrResolveTheme,
		getResolvedTheme,
		getResolvedThemes,
		hasRegisteredTheme,
		hasResolvedTheme,
		hasResolvedThemes,
		registerTheme,
		registerThemeIfAbsent,
		resolveTheme,
		resolveThemes,
		seedResolvedTheme,
		seedResolvedThemes
	};
}
// node_modules/@pierre/diffs/dist/highlighter/themes/themeResolver.js
var customThemes = /* @__PURE__ */ new Map();
var resolvers = /* @__PURE__ */ new Map();
var loadHighlightsThemeCatalog = createCachedLoader(() => __vitePreload(() => import("./theme-catalog.mccpv6zv.js"), []));
var loadPierreThemeCatalog = createCachedLoader(() => __vitePreload(() => import("./theme-catalog.mccpv6zv.js"), []));
var loadShikiCore = createCachedLoader(() => __vitePreload(() => import("./core.DXR22lY_.js"), __vite__mapDeps([0,1,2,3,4])));
var ZED_COLOR_ALIASES = [
	["editor.lineHighlightBackground", "editor.active_line.background"],
	["editor.selectionBackground", "element.selected"],
	["editor.findMatchHighlightBackground", "search.match_background"],
	["editorBracketMatch.background", "editor.document_highlight.bracket_background"],
	["editorError.foreground", "error"],
	["editorWarning.foreground", "warning"],
	["editorInfo.foreground", "info"],
	["editorHint.foreground", "hint"],
	[
		"gitDecoration.addedResourceForeground",
		"created",
		"terminal.ansi.green"
	],
	[
		"gitDecoration.deletedResourceForeground",
		"deleted",
		"terminal.ansi.red"
	],
	[
		"gitDecoration.modifiedResourceForeground",
		"modified",
		"terminal.ansi.blue"
	]
];
function createHighlightsTheme(name, raw) {
	const theme = "themes" in raw ? raw.themes[0] : raw;
	if (theme == null) throw new Error(`Theme "${name}" is an empty Zed theme family.`);
	const zed = {
		...theme,
		name
	};
	const colors = {};
	for (const [key, value] of Object.entries(zed.style)) if (typeof value === "string") colors[key] = value;
	const player = zed.style.players?.[0];
	if (player?.cursor != null) colors["editorCursor.foreground"] ??= player.cursor;
	if (player?.selection != null) colors["editor.selectionBackground"] ??= player.selection;
	for (const [target, ...sources] of ZED_COLOR_ALIASES) {
		if (colors[target] != null) continue;
		const source = sources.find((key) => colors[key] != null);
		if (source != null) colors[target] = colors[source];
	}
	if (zed.cssVariables === true) {
		colors["editor.foreground"] = "var(--hls-foreground)";
		colors["editor.background"] = "var(--hls-background)";
	} else if (typeof zed.cssVariables === "object") {
		colors["editor.foreground"] ??= colors.text ?? colors.foreground ?? "foreground";
		colors["editor.background"] ??= colors.background ?? "background";
		const { prefix = "--hls-", defaults } = zed.cssVariables;
		for (const [key, value] of Object.entries(colors)) {
			const fallback = defaults?.[value];
			colors[key] = `var(${prefix}${value}${fallback ? `, ${fallback}` : ""})`;
		}
	}
	const type = zed.appearance === "light" ? "light" : "dark";
	return {
		name,
		type,
		colors,
		zed,
		fg: colors["editor.foreground"] ?? colors.text ?? colors.foreground ?? (type === "light" ? "#333333" : "#bbbbbb"),
		bg: colors["editor.background"] ?? colors.background ?? (type === "light" ? "#ffffff" : "#1e1e1e")
	};
}
/** Keep caches separate because the same name can have TextMate and Zed palettes. */
function createDiffsThemeResolver(backend) {
	let resolver = resolvers.get(backend);
	if (resolver != null) return resolver;
	resolver = createThemeResolver({
		fallbackLoader: async (name) => {
			if (typeof __DIFFS_WORKER__ !== "undefined" ? __DIFFS_WORKER__ : isWorkerContext()) throw new Error(`Theme "${name}" cannot be resolved from a worker context. Themes must be pre-resolved on the main thread and passed to the worker via the resolvedThemes parameter.`);
			const custom = customThemes.get(name);
			if (backend === "highlights") {
				const loader = custom?.zed ?? custom?.diffs;
				if (loader != null) {
					const loaded = await loader();
					const theme = "default" in loaded ? loaded.default : loaded;
					if ("zed" in theme && theme.zed != null) return theme;
					if ("style" in theme || "themes" in theme) return createHighlightsTheme(name, theme);
					throw new Error(`Theme "${name}" is a TextMate theme; register a Zed theme with registerCustomTheme(name, loader, 'zed') for Highlights.`);
				}
				const catalog = loadHighlightsThemeCatalog();
				const { themes } = catalog instanceof Promise ? await catalog : catalog;
				const bundledLoader = themes[name];
				if (bundledLoader != null) return createHighlightsTheme(name, (await bundledLoader()).default);
				if (custom?.textmate != null) throw new Error(`Theme "${name}" is only registered for TextMate; use registerCustomTheme(name, loader, 'zed') for Highlights.`);
			} else {
				const loader = custom?.textmate ?? custom?.diffs;
				let loaded;
				if (loader != null) {
					const result = await loader();
					loaded = "default" in result ? result.default : result;
				} else {
					const catalog = loadPierreThemeCatalog();
					const { themes } = catalog instanceof Promise ? await catalog : catalog;
					const descriptor = themes.getTheme(name);
					if (descriptor == null && custom?.zed != null) throw new Error(`Theme "${name}" is only registered for Zed; use registerCustomTheme(name, loader, 'textmate') for Shiki.`);
					if (descriptor == null) throw new Error(`No valid theme loader registered for "${name}"`);
					const result = await descriptor.load();
					loaded = "default" in result ? result.default : result;
				}
				if ("style" in loaded || "themes" in loaded) throw new Error(`Theme "${name}" is a Zed theme; use preferredHighlighter: 'highlights' or register a TextMate theme for Shiki.`);
				const core = loadShikiCore();
				const { normalizeTheme, createCssVariablesTheme } = core instanceof Promise ? await core : core;
				if ("cssVariables" in loaded && loaded.cssVariables != null) return {
					...loaded,
					textmate: normalizeTheme(createCssVariablesTheme(loaded.cssVariables))
				};
				if ("textmate" in loaded && loaded.textmate != null) return {
					...loaded,
					textmate: normalizeTheme(loaded.textmate)
				};
				const textmate = normalizeTheme(loaded);
				return {
					name: textmate.name,
					type: textmate.type,
					fg: textmate.fg,
					bg: textmate.bg,
					colors: textmate.colors,
					textmate
				};
			}
			throw new Error(`No valid theme loader registered for "${name}"`);
		},
		normalizeTheme: (theme, name) => {
			if (theme.name !== name) throw new Error(`resolvedTheme: themeName: ${name} does not match theme.name: ${theme.name}`);
			return theme;
		}
	});
	resolvers.set(backend, resolver);
	return resolver;
}
// node_modules/@pierre/diffs/dist/utils/lineChanges.js
/**
* The line changes of a document change. A change made of edits always
* carries them; a change with no edits moves no lines.
*/
function lineChangesOf(change) {
	const { changes, changedLineChanges } = change;
	if (changedLineChanges != null) return changedLineChanges;
	if (changes.length > 0) throw new Error("lineChangesOf: a change with edits has no line changes");
	return [];
}
/**
* Moves one-entry-per-line data through an edit's line changes so every
* entry stays with its line, in one pass over the list. The changes come in
* document order, each numbered as if the changes before it were already
* applied. Within a change the lines that remain keep their entries, first
* for first; a line the edit added gets `blank()`; the entries of lines the
* edit removed are returned. A list may stop short of the document's last
* line; lines added past its end are not added to it.
*/
function moveLineEntries(entries, lineChanges, blank) {
	const removed = [];
	if (lineChanges.every(([, , lineDelta]) => lineDelta === 0)) return {
		entries,
		removed
	};
	const moved = [];
	let read = 0;
	let shift = 0;
	for (const [, end, lineDelta] of lineChanges) {
		if (lineDelta === 0) continue;
		const at = (lineDelta > 0 ? end - lineDelta + 1 : end + 1) - shift;
		if (at < read) throw new Error("moveLineEntries: line changes are out of order");
		for (; read < at && read < entries.length; read++) moved.push(entries[read]);
		if (lineDelta > 0) {
			if (at <= entries.length) for (let count = 0; count < lineDelta; count++) moved.push(blank());
		} else {
			const stop = Math.min(at - lineDelta, entries.length);
			for (; read < stop; read++) removed.push(entries[read]);
		}
		shift += lineDelta;
	}
	for (; read < entries.length; read++) moved.push(entries[read]);
	return {
		entries: moved,
		removed
	};
}
// node_modules/@pierre/diffs/dist/highlighter/highlighterType.js
var activeType;
var holds = 0;
var HighlighterDisposedError = class extends Error {
	constructor() {
		super("Highlighter is disposed");
		this.name = "HighlighterDisposedError";
	}
};
function getHighlighterType() {
	return activeType;
}
function resolveHighlighterType(type) {
	return type ?? activeType ?? "shiki-js";
}
function assertHighlighterType(type) {
	if (activeType != null && activeType !== type) throw new Error(`Cannot load the "${type}" highlighter while "${activeType}" is in use. Only one highlighter type can be active at a time; dispose every "${activeType}" instance (disposeHighlighter() disposes the shared one) before switching.`);
}
function acquireHighlighterType(type) {
	assertHighlighterType(type);
	activeType = type;
	holds++;
}
function releaseHighlighterType() {
	holds--;
	if (holds === 0) activeType = void 0;
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/handle/comment.js
/**
* @import {Comment, Parents} from 'hast'
* @import {State} from '../index.js'
*/
var htmlCommentRegex = /^>|^->|<!--|-->|--!>|<!-$/g;
var bogusCommentEntitySubset = [">"];
var commentEntitySubset = ["<", ">"];
/**
* Serialize a comment.
*
* @param {Comment} node
*   Node to handle.
* @param {number | undefined} _1
*   Index of `node` in `parent.
* @param {Parents | undefined} _2
*   Parent of `node`.
* @param {State} state
*   Info passed around about the current state.
* @returns {string}
*   Serialized node.
*/
function comment(node, _1, _2, state) {
	return state.settings.bogusComments ? "<?" + stringifyEntities(node.value, Object.assign({}, state.settings.characterReferences, { subset: bogusCommentEntitySubset })) + ">" : "<!--" + node.value.replace(htmlCommentRegex, encode) + "-->";
	/**
	* @param {string} $0
	*/
	function encode($0) {
		return stringifyEntities($0, Object.assign({}, state.settings.characterReferences, { subset: commentEntitySubset }));
	}
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/handle/doctype.js
/**
* @import {Doctype, Parents} from 'hast'
* @import {State} from '../index.js'
*/
/**
* Serialize a doctype.
*
* @param {Doctype} _1
*   Node to handle.
* @param {number | undefined} _2
*   Index of `node` in `parent.
* @param {Parents | undefined} _3
*   Parent of `node`.
* @param {State} state
*   Info passed around about the current state.
* @returns {string}
*   Serialized node.
*/
function doctype(_1, _2, _3, state) {
	return "<!" + (state.settings.upperDoctype ? "DOCTYPE" : "doctype") + (state.settings.tightDoctype ? "" : " ") + "html>";
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/omission/util/siblings.js
/**
* @import {Parents, RootContent} from 'hast'
*/
var siblingAfter = siblings(1);
var siblingBefore = siblings(-1);
/** @type {Array<RootContent>} */
var emptyChildren$1 = [];
/**
* Factory to check siblings in a direction.
*
* @param {number} increment
*/
function siblings(increment) {
	return sibling;
	/**
	* Find applicable siblings in a direction.
	*
	* @template {Parents} Parent
	*   Parent type.
	* @param {Parent | undefined} parent
	*   Parent.
	* @param {number | undefined} index
	*   Index of child in `parent`.
	* @param {boolean | undefined} [includeWhitespace=false]
	*   Whether to include whitespace (default: `false`).
	* @returns {Parent extends {children: Array<infer Child>} ? Child | undefined : never}
	*   Child of parent.
	*/
	function sibling(parent, index, includeWhitespace) {
		const siblings = parent ? parent.children : emptyChildren$1;
		let offset = (index || 0) + increment;
		let next = siblings[offset];
		if (!includeWhitespace) while (next && whitespace(next)) {
			offset += increment;
			next = siblings[offset];
		}
		return next;
	}
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/omission/omission.js
/**
* @import {Element, Parents} from 'hast'
*/
/**
* @callback OmitHandle
*   Check if a tag can be omitted.
* @param {Element} element
*   Element to check.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether to omit a tag.
*
*/
var own = {}.hasOwnProperty;
/**
* Factory to check if a given node can have a tag omitted.
*
* @param {Record<string, OmitHandle>} handlers
*   Omission handlers, where each key is a tag name, and each value is the
*   corresponding handler.
* @returns {OmitHandle}
*   Whether to omit a tag of an element.
*/
function omission(handlers) {
	return omit;
	/**
	* Check if a given node can have a tag omitted.
	*
	* @type {OmitHandle}
	*/
	function omit(node, index, parent) {
		return own.call(handlers, node.tagName) && handlers[node.tagName](node, index, parent);
	}
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/omission/closing.js
/**
* @import {Element, Parents} from 'hast'
*/
var closing = omission({
	body: body$1,
	caption: headOrColgroupOrCaption,
	colgroup: headOrColgroupOrCaption,
	dd,
	dt,
	head: headOrColgroupOrCaption,
	html: html$1,
	li,
	optgroup,
	option,
	p,
	rp: rubyElement,
	rt: rubyElement,
	tbody: tbody$1,
	td: cells,
	tfoot,
	th: cells,
	thead,
	tr
});
/**
* Macro for `</head>`, `</colgroup>`, and `</caption>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function headOrColgroupOrCaption(_, index, parent) {
	const next = siblingAfter(parent, index, true);
	return !next || next.type !== "comment" && !(next.type === "text" && whitespace(next.value.charAt(0)));
}
/**
* Whether to omit `</html>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function html$1(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type !== "comment";
}
/**
* Whether to omit `</body>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function body$1(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type !== "comment";
}
/**
* Whether to omit `</p>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function p(_, index, parent) {
	const next = siblingAfter(parent, index);
	return next ? next.type === "element" && (next.tagName === "address" || next.tagName === "article" || next.tagName === "aside" || next.tagName === "blockquote" || next.tagName === "details" || next.tagName === "div" || next.tagName === "dl" || next.tagName === "fieldset" || next.tagName === "figcaption" || next.tagName === "figure" || next.tagName === "footer" || next.tagName === "form" || next.tagName === "h1" || next.tagName === "h2" || next.tagName === "h3" || next.tagName === "h4" || next.tagName === "h5" || next.tagName === "h6" || next.tagName === "header" || next.tagName === "hgroup" || next.tagName === "hr" || next.tagName === "main" || next.tagName === "menu" || next.tagName === "nav" || next.tagName === "ol" || next.tagName === "p" || next.tagName === "pre" || next.tagName === "section" || next.tagName === "table" || next.tagName === "ul") : !parent || !(parent.type === "element" && (parent.tagName === "a" || parent.tagName === "audio" || parent.tagName === "del" || parent.tagName === "ins" || parent.tagName === "map" || parent.tagName === "noscript" || parent.tagName === "video"));
}
/**
* Whether to omit `</li>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function li(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type === "element" && next.tagName === "li";
}
/**
* Whether to omit `</dt>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function dt(_, index, parent) {
	const next = siblingAfter(parent, index);
	return Boolean(next && next.type === "element" && (next.tagName === "dt" || next.tagName === "dd"));
}
/**
* Whether to omit `</dd>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function dd(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type === "element" && (next.tagName === "dt" || next.tagName === "dd");
}
/**
* Whether to omit `</rt>` or `</rp>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function rubyElement(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type === "element" && (next.tagName === "rp" || next.tagName === "rt");
}
/**
* Whether to omit `</optgroup>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function optgroup(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type === "element" && next.tagName === "optgroup";
}
/**
* Whether to omit `</option>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function option(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type === "element" && (next.tagName === "option" || next.tagName === "optgroup");
}
/**
* Whether to omit `</thead>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function thead(_, index, parent) {
	const next = siblingAfter(parent, index);
	return Boolean(next && next.type === "element" && (next.tagName === "tbody" || next.tagName === "tfoot"));
}
/**
* Whether to omit `</tbody>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function tbody$1(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type === "element" && (next.tagName === "tbody" || next.tagName === "tfoot");
}
/**
* Whether to omit `</tfoot>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function tfoot(_, index, parent) {
	return !siblingAfter(parent, index);
}
/**
* Whether to omit `</tr>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function tr(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type === "element" && next.tagName === "tr";
}
/**
* Whether to omit `</td>` or `</th>`.
*
* @param {Element} _
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the closing tag can be omitted.
*/
function cells(_, index, parent) {
	const next = siblingAfter(parent, index);
	return !next || next.type === "element" && (next.tagName === "td" || next.tagName === "th");
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/omission/opening.js
/**
* @import {Element, Parents} from 'hast'
*/
var opening = omission({
	body,
	colgroup,
	head,
	html,
	tbody
});
/**
* Whether to omit `<html>`.
*
* @param {Element} node
*   Element.
* @returns {boolean}
*   Whether the opening tag can be omitted.
*/
function html(node) {
	const head = siblingAfter(node, -1);
	return !head || head.type !== "comment";
}
/**
* Whether to omit `<head>`.
*
* @param {Element} node
*   Element.
* @returns {boolean}
*   Whether the opening tag can be omitted.
*/
function head(node) {
	/** @type {Set<string>} */
	const seen = /* @__PURE__ */ new Set();
	for (const child of node.children) if (child.type === "element" && (child.tagName === "base" || child.tagName === "title")) {
		if (seen.has(child.tagName)) return false;
		seen.add(child.tagName);
	}
	const child = node.children[0];
	return !child || child.type === "element";
}
/**
* Whether to omit `<body>`.
*
* @param {Element} node
*   Element.
* @returns {boolean}
*   Whether the opening tag can be omitted.
*/
function body(node) {
	const head = siblingAfter(node, -1, true);
	return !head || head.type !== "comment" && !(head.type === "text" && whitespace(head.value.charAt(0))) && !(head.type === "element" && (head.tagName === "meta" || head.tagName === "link" || head.tagName === "script" || head.tagName === "style" || head.tagName === "template"));
}
/**
* Whether to omit `<colgroup>`.
* The spec describes some logic for the opening tag, but it’s easier to
* implement in the closing tag, to the same effect, so we handle it there
* instead.
*
* @param {Element} node
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the opening tag can be omitted.
*/
function colgroup(node, index, parent) {
	const previous = siblingBefore(parent, index);
	const head = siblingAfter(node, -1, true);
	if (parent && previous && previous.type === "element" && previous.tagName === "colgroup" && closing(previous, parent.children.indexOf(previous), parent)) return false;
	return Boolean(head && head.type === "element" && head.tagName === "col");
}
/**
* Whether to omit `<tbody>`.
*
* @param {Element} node
*   Element.
* @param {number | undefined} index
*   Index of element in parent.
* @param {Parents | undefined} parent
*   Parent of element.
* @returns {boolean}
*   Whether the opening tag can be omitted.
*/
function tbody(node, index, parent) {
	const previous = siblingBefore(parent, index);
	const head = siblingAfter(node, -1);
	if (parent && previous && previous.type === "element" && (previous.tagName === "thead" || previous.tagName === "tbody") && closing(previous, parent.children.indexOf(previous), parent)) return false;
	return Boolean(head && head.type === "element" && head.tagName === "tr");
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/handle/element.js
/**
* @import {Element, Parents, Properties} from 'hast'
* @import {State} from '../index.js'
*/
/**
* Maps of subsets.
*
* Each value is a matrix of tuples.
* The value at `0` causes parse errors, the value at `1` is valid.
* Of both, the value at `0` is unsafe, and the value at `1` is safe.
*
* @type {Record<'double' | 'name' | 'single' | 'unquoted', Array<[Array<string>, Array<string>]>>}
*/
var constants = {
	name: [["	\n\f\r &/=>".split(""), "	\n\f\r \"&'/=>`".split("")], ["\0	\n\f\r \"&'/<=>".split(""), "\0	\n\f\r \"&'/<=>`".split("")]],
	unquoted: [["	\n\f\r &>".split(""), "\0	\n\f\r \"&'<=>`".split("")], ["\0	\n\f\r \"&'<=>`".split(""), "\0	\n\f\r \"&'<=>`".split("")]],
	single: [["&'".split(""), "\"&'`".split("")], ["\0&'".split(""), "\0\"&'`".split("")]],
	double: [["\"&".split(""), "\"&'`".split("")], ["\0\"&".split(""), "\0\"&'`".split("")]]
};
/**
* Serialize an element node.
*
* @param {Element} node
*   Node to handle.
* @param {number | undefined} index
*   Index of `node` in `parent.
* @param {Parents | undefined} parent
*   Parent of `node`.
* @param {State} state
*   Info passed around about the current state.
* @returns {string}
*   Serialized node.
*/
function element(node, index, parent, state) {
	const schema = state.schema;
	const omit = schema.space === "svg" ? false : state.settings.omitOptionalTags;
	let selfClosing = schema.space === "svg" ? state.settings.closeEmptyElements : state.settings.voids.includes(node.tagName.toLowerCase());
	/** @type {Array<string>} */
	const parts = [];
	/** @type {string} */
	let last;
	if (schema.space === "html" && node.tagName === "svg") state.schema = svg;
	const attributes = serializeAttributes$1(state, node.properties);
	const content = state.all(schema.space === "html" && node.tagName === "template" ? node.content : node);
	state.schema = schema;
	if (content) selfClosing = false;
	if (attributes || !omit || !opening(node, index, parent)) {
		parts.push("<", node.tagName, attributes ? " " + attributes : "");
		if (selfClosing && (schema.space === "svg" || state.settings.closeSelfClosing)) {
			last = attributes.charAt(attributes.length - 1);
			if (!state.settings.tightSelfClosing || last === "/" || last && last !== "\"" && last !== "'") parts.push(" ");
			parts.push("/");
		}
		parts.push(">");
	}
	parts.push(content);
	if (!selfClosing && (!omit || !closing(node, index, parent))) parts.push("</" + node.tagName + ">");
	return parts.join("");
}
/**
* @param {State} state
* @param {Properties | null | undefined} properties
* @returns {string}
*/
function serializeAttributes$1(state, properties) {
	/** @type {Array<string>} */
	const values = [];
	let index = -1;
	/** @type {string} */
	let key;
	if (properties) {
		for (key in properties) if (properties[key] !== null && properties[key] !== void 0) {
			const value = serializeAttribute(state, key, properties[key]);
			if (value) values.push(value);
		}
	}
	while (++index < values.length) {
		const last = state.settings.tightAttributes ? values[index].charAt(values[index].length - 1) : void 0;
		if (index !== values.length - 1 && last !== "\"" && last !== "'") values[index] += " ";
	}
	return values.join("");
}
/**
* @param {State} state
* @param {string} key
* @param {Properties[keyof Properties]} value
* @returns {string}
*/
function serializeAttribute(state, key, value) {
	const info = find(state.schema, key);
	const x = state.settings.allowParseErrors && state.schema.space === "html" ? 0 : 1;
	const y = state.settings.allowDangerousCharacters ? 0 : 1;
	let quote = state.quote;
	/** @type {string | undefined} */
	let result;
	if (info.overloadedBoolean && (value === info.attribute || value === "")) value = true;
	else if ((info.boolean || info.overloadedBoolean) && (typeof value !== "string" || value === info.attribute || value === "")) value = Boolean(value);
	if (value === null || value === void 0 || value === false || typeof value === "number" && Number.isNaN(value)) return "";
	const name = stringifyEntities(info.attribute, Object.assign({}, state.settings.characterReferences, { subset: constants.name[x][y] }));
	if (value === true) return name;
	value = Array.isArray(value) ? (info.commaSeparated ? stringify : stringify$1)(value, { padLeft: !state.settings.tightCommaSeparatedLists }) : String(value);
	if (state.settings.collapseEmptyAttributes && !value) return name;
	if (state.settings.preferUnquoted) result = stringifyEntities(value, Object.assign({}, state.settings.characterReferences, {
		attribute: true,
		subset: constants.unquoted[x][y]
	}));
	if (result !== value) {
		if (state.settings.quoteSmart && ccount(value, quote) > ccount(value, state.alternative)) quote = state.alternative;
		result = quote + stringifyEntities(value, Object.assign({}, state.settings.characterReferences, {
			subset: (quote === "'" ? constants.single : constants.double)[x][y],
			attribute: true
		})) + quote;
	}
	return name + (result ? "=" + result : result);
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/handle/text.js
/**
* @import {Parents, Text} from 'hast'
* @import {Raw} from 'mdast-util-to-hast'
* @import {State} from '../index.js'
*/
var textEntitySubset = ["<", "&"];
/**
* Serialize a text node.
*
* @param {Raw | Text} node
*   Node to handle.
* @param {number | undefined} _
*   Index of `node` in `parent.
* @param {Parents | undefined} parent
*   Parent of `node`.
* @param {State} state
*   Info passed around about the current state.
* @returns {string}
*   Serialized node.
*/
function text(node, _, parent, state) {
	return parent && parent.type === "element" && (parent.tagName === "script" || parent.tagName === "style") ? node.value : stringifyEntities(node.value, Object.assign({}, state.settings.characterReferences, { subset: textEntitySubset }));
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/handle/raw.js
/**
* @import {Parents} from 'hast'
* @import {Raw} from 'mdast-util-to-hast'
* @import {State} from '../index.js'
*/
/**
* Serialize a raw node.
*
* @param {Raw} node
*   Node to handle.
* @param {number | undefined} index
*   Index of `node` in `parent.
* @param {Parents | undefined} parent
*   Parent of `node`.
* @param {State} state
*   Info passed around about the current state.
* @returns {string}
*   Serialized node.
*/
function raw(node, index, parent, state) {
	return state.settings.allowDangerousHtml ? node.value : text(node, index, parent, state);
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/handle/root.js
/**
* @import {Parents, Root} from 'hast'
* @import {State} from '../index.js'
*/
/**
* Serialize a root.
*
* @param {Root} node
*   Node to handle.
* @param {number | undefined} _1
*   Index of `node` in `parent.
* @param {Parents | undefined} _2
*   Parent of `node`.
* @param {State} state
*   Info passed around about the current state.
* @returns {string}
*   Serialized node.
*/
function root(node, _1, _2, state) {
	return state.all(node);
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/handle/index.js
/**
* @import {Nodes, Parents} from 'hast'
* @import {State} from '../index.js'
*/
/**
* @type {(node: Nodes, index: number | undefined, parent: Parents | undefined, state: State) => string}
*/
var handle = zwitch("type", {
	invalid,
	unknown,
	handlers: {
		comment,
		doctype,
		element,
		raw,
		root,
		text
	}
});
/**
* Fail when a non-node is found in the tree.
*
* @param {unknown} node
*   Unknown value.
* @returns {never}
*   Never.
*/
function invalid(node) {
	throw new Error("Expected node, not `" + node + "`");
}
/**
* Fail when a node with an unknown type is found in the tree.
*
* @param {unknown} node_
*  Unknown node.
* @returns {never}
*   Never.
*/
function unknown(node_) {
	throw new Error("Cannot compile unknown node `" + node_.type + "`");
}
// node_modules/@pierre/diffs/node_modules/hast-util-to-html/lib/index.js
/**
* @import {Nodes, Parents, RootContent} from 'hast'
* @import {Schema} from 'property-information'
* @import {Options as StringifyEntitiesOptions} from 'stringify-entities'
*/
/**
* @typedef {Omit<StringifyEntitiesOptions, 'attribute' | 'escapeOnly' | 'subset'>} CharacterReferences
*
* @typedef Options
*   Configuration.
* @property {boolean | null | undefined} [allowDangerousCharacters=false]
*   Do not encode some characters which cause XSS vulnerabilities in older
*   browsers (default: `false`).
*
*   > ⚠️ **Danger**: only set this if you completely trust the content.
* @property {boolean | null | undefined} [allowDangerousHtml=false]
*   Allow `raw` nodes and insert them as raw HTML (default: `false`).
*
*   When `false`, `Raw` nodes are encoded.
*
*   > ⚠️ **Danger**: only set this if you completely trust the content.
* @property {boolean | null | undefined} [allowParseErrors=false]
*   Do not encode characters which cause parse errors (even though they work),
*   to save bytes (default: `false`).
*
*   Not used in the SVG space.
*
*   > 👉 **Note**: intentionally creates parse errors in markup (how parse
*   > errors are handled is well defined, so this works but isn’t pretty).
* @property {boolean | null | undefined} [bogusComments=false]
*   Use “bogus comments” instead of comments to save byes: `<?charlie>`
*   instead of `<!--charlie-->` (default: `false`).
*
*   > 👉 **Note**: intentionally creates parse errors in markup (how parse
*   > errors are handled is well defined, so this works but isn’t pretty).
* @property {CharacterReferences | null | undefined} [characterReferences]
*   Configure how to serialize character references (optional).
* @property {boolean | null | undefined} [closeEmptyElements=false]
*   Close SVG elements without any content with slash (`/`) on the opening tag
*   instead of an end tag: `<circle />` instead of `<circle></circle>`
*   (default: `false`).
*
*   See `tightSelfClosing` to control whether a space is used before the
*   slash.
*
*   Not used in the HTML space.
* @property {boolean | null | undefined} [closeSelfClosing=false]
*   Close self-closing nodes with an extra slash (`/`): `<img />` instead of
*   `<img>` (default: `false`).
*
*   See `tightSelfClosing` to control whether a space is used before the
*   slash.
*
*   Not used in the SVG space.
* @property {boolean | null | undefined} [collapseEmptyAttributes=false]
*   Collapse empty attributes: get `class` instead of `class=""` (default:
*   `false`).
*
*   Not used in the SVG space.
*
*   > 👉 **Note**: boolean attributes (such as `hidden`) are always collapsed.
* @property {boolean | null | undefined} [omitOptionalTags=false]
*   Omit optional opening and closing tags (default: `false`).
*
*   For example, in `<ol><li>one</li><li>two</li></ol>`, both `</li>` closing
*   tags can be omitted.
*   The first because it’s followed by another `li`, the last because it’s
*   followed by nothing.
*
*   Not used in the SVG space.
* @property {boolean | null | undefined} [preferUnquoted=false]
*   Leave attributes unquoted if that results in less bytes (default: `false`).
*
*   Not used in the SVG space.
* @property {boolean | null | undefined} [quoteSmart=false]
*   Use the other quote if that results in less bytes (default: `false`).
* @property {Quote | null | undefined} [quote='"']
*   Preferred quote to use (default: `'"'`).
* @property {Space | null | undefined} [space='html']
*   When an `<svg>` element is found in the HTML space, this package already
*   automatically switches to and from the SVG space when entering and exiting
*   it (default: `'html'`).
*
*   > 👉 **Note**: hast is not XML.
*   > It supports SVG as embedded in HTML.
*   > It does not support the features available in XML.
*   > Passing SVG might break but fragments of modern SVG should be fine.
*   > Use [`xast`][xast] if you need to support SVG as XML.
* @property {boolean | null | undefined} [tightAttributes=false]
*   Join attributes together, without whitespace, if possible: get
*   `class="a b"title="c d"` instead of `class="a b" title="c d"` to save
*   bytes (default: `false`).
*
*   Not used in the SVG space.
*
*   > 👉 **Note**: intentionally creates parse errors in markup (how parse
*   > errors are handled is well defined, so this works but isn’t pretty).
* @property {boolean | null | undefined} [tightCommaSeparatedLists=false]
*   Join known comma-separated attribute values with just a comma (`,`),
*   instead of padding them on the right as well (`,␠`, where `␠` represents a
*   space) (default: `false`).
* @property {boolean | null | undefined} [tightDoctype=false]
*   Drop unneeded spaces in doctypes: `<!doctypehtml>` instead of
*   `<!doctype html>` to save bytes (default: `false`).
*
*   > 👉 **Note**: intentionally creates parse errors in markup (how parse
*   > errors are handled is well defined, so this works but isn’t pretty).
* @property {boolean | null | undefined} [tightSelfClosing=false]
*   Do not use an extra space when closing self-closing elements: `<img/>`
*   instead of `<img />` (default: `false`).
*
*   > 👉 **Note**: only used if `closeSelfClosing: true` or
*   > `closeEmptyElements: true`.
* @property {boolean | null | undefined} [upperDoctype=false]
*   Use a `<!DOCTYPE…` instead of `<!doctype…` (default: `false`).
*
*   Useless except for XHTML.
* @property {ReadonlyArray<string> | null | undefined} [voids]
*   Tag names of elements to serialize without closing tag (default: `html-void-elements`).
*
*   Not used in the SVG space.
*
*   > 👉 **Note**: It’s highly unlikely that you want to pass this, because
*   > hast is not for XML, and HTML will not add more void elements.
*
* @typedef {'"' | "'"} Quote
*   HTML quotes for attribute values.
*
* @typedef {Omit<Required<{[key in keyof Options]: Exclude<Options[key], null | undefined>}>, 'space' | 'quote'>} Settings
*
* @typedef {'html' | 'svg'} Space
*   Namespace.
*
* @typedef State
*   Info passed around about the current state.
* @property {(node: Parents | undefined) => string} all
*   Serialize the children of a parent node.
* @property {Quote} alternative
*   Alternative quote.
* @property {(node: Nodes, index: number | undefined, parent: Parents | undefined) => string} one
*   Serialize one node.
* @property {Quote} quote
*   Preferred quote.
* @property {Schema} schema
*   Current schema.
* @property {Settings} settings
*   User configuration.
*/
/** @type {Options} */
var emptyOptions = {};
/** @type {CharacterReferences} */
var emptyCharacterReferences = {};
/** @type {Array<never>} */
var emptyChildren = [];
/**
* Serialize hast as HTML.
*
* @param {Array<RootContent> | Nodes} tree
*   Tree to serialize.
* @param {Options | null | undefined} [options]
*   Configuration (optional).
* @returns {string}
*   Serialized HTML.
*/
function toHtml(tree, options) {
	const options_ = options || emptyOptions;
	const quote = options_.quote || "\"";
	const alternative = quote === "\"" ? "'" : "\"";
	if (quote !== "\"" && quote !== "'") throw new Error("Invalid quote `" + quote + "`, expected `'` or `\"`");
	return {
		one,
		all,
		settings: {
			omitOptionalTags: options_.omitOptionalTags || false,
			allowParseErrors: options_.allowParseErrors || false,
			allowDangerousCharacters: options_.allowDangerousCharacters || false,
			quoteSmart: options_.quoteSmart || false,
			preferUnquoted: options_.preferUnquoted || false,
			tightAttributes: options_.tightAttributes || false,
			upperDoctype: options_.upperDoctype || false,
			tightDoctype: options_.tightDoctype || false,
			bogusComments: options_.bogusComments || false,
			tightCommaSeparatedLists: options_.tightCommaSeparatedLists || false,
			tightSelfClosing: options_.tightSelfClosing || false,
			collapseEmptyAttributes: options_.collapseEmptyAttributes || false,
			allowDangerousHtml: options_.allowDangerousHtml || false,
			voids: options_.voids || htmlVoidElements,
			characterReferences: options_.characterReferences || emptyCharacterReferences,
			closeSelfClosing: options_.closeSelfClosing || false,
			closeEmptyElements: options_.closeEmptyElements || false
		},
		schema: options_.space === "svg" ? svg : html$2,
		quote,
		alternative
	}.one(Array.isArray(tree) ? {
		type: "root",
		children: tree
	} : tree, void 0, void 0);
}
/**
* Serialize a node.
*
* @this {State}
*   Info passed around about the current state.
* @param {Nodes} node
*   Node to handle.
* @param {number | undefined} index
*   Index of `node` in `parent.
* @param {Parents | undefined} parent
*   Parent of `node`.
* @returns {string}
*   Serialized node.
*/
function one(node, index, parent) {
	return handle(node, index, parent, this);
}
/**
* Serialize all children of `parent`.
*
* @this {State}
*   Info passed around about the current state.
* @param {Parents | undefined} parent
*   Parent whose children to serialize.
* @returns {string}
*/
function all(parent) {
	/** @type {Array<string>} */
	const results = [];
	const children = parent && parent.children || emptyChildren;
	let index = -1;
	while (++index < children.length) results[index] = this.one(children[index], index, parent);
	return results.join("");
}
// node_modules/@pierre/diffs/dist/utils/hastToHtml.js
var VOID_ELEMENTS = /* @__PURE__ */ new Set([
	"area",
	"base",
	"basefont",
	"bgsound",
	"br",
	"col",
	"command",
	"embed",
	"frame",
	"hr",
	"image",
	"img",
	"input",
	"keygen",
	"link",
	"meta",
	"param",
	"source",
	"track",
	"wbr"
]);
var DELEGATED_TAGS = /* @__PURE__ */ new Set([
	"svg",
	"template",
	"script",
	"style"
]);
var ATTRIBUTE_NAMES = {
	class: "class",
	className: "class",
	contenteditable: "contenteditable",
	contentEditable: "contenteditable",
	id: "id",
	role: "role",
	style: "style",
	tabIndex: "tabindex",
	tabindex: "tabindex",
	title: "title"
};
var DATA_ATTRIBUTE = /^data-[\w.:-]+$/;
var TEXT_ESCAPE = /[<&]/g;
var ATTRIBUTE_ESCAPE = /[\0"&'`]/g;
var CHARACTER_REFERENCES = {
	"<": "&#x3C;",
	"&": "&#x26;",
	"\"": "&#x22;",
	"'": "&#x27;",
	"`": "&#x60;",
	"\0": "&#x0;"
};
var MAX_CACHED_STYLES = 256;
/**
* Serializes a HAST node or node array to HTML. Common token spans use a fast
* path; other nodes and attributes use hast-util-to-html's default serialization.
*/
function hastToHtml(tree) {
	const styles = /* @__PURE__ */ new Map();
	return Array.isArray(tree) ? serializeChildren(tree, styles) : serializeNode(tree, styles);
}
function serializeChildren(children, styles) {
	let html = "";
	for (const child of children) html += serializeNode(child, styles);
	return html;
}
function serializeNode(node, styles) {
	switch (node.type) {
		case "text": return escapeText(node.value);
		case "element": return serializeElement(node, styles);
		case "root": return serializeChildren(node.children, styles);
		default: return toHtml(node);
	}
}
function serializeElement(node, styles) {
	const { tagName } = node;
	if (tagName === "span" && node.children.length === 1 && node.children[0].type === "text" && typeof node.properties?.style === "string") {
		let styleOnly = true;
		for (const key in node.properties) if (key !== "style" && node.properties[key] != null) {
			styleOnly = false;
			break;
		}
		if (styleOnly) return `<span ${serializeStyle(node.properties.style, styles)}>${escapeText(node.children[0].value)}</span>`;
	}
	if (DELEGATED_TAGS.has(tagName)) return toHtml(node);
	const attributes = serializeAttributes(node.properties, styles);
	if (attributes == null) return toHtml(node);
	const open = attributes === "" ? `<${tagName}>` : `<${tagName} ${attributes}>`;
	const content = serializeChildren(node.children, styles);
	if (content === "" && VOID_ELEMENTS.has(tagName.toLowerCase())) return open;
	return `${open}${content}</${tagName}>`;
}
function serializeStyle(value, styles) {
	let attribute = styles.get(value);
	if (attribute == null) {
		attribute = `style="${escapeAttribute(value)}"`;
		if (styles.size < MAX_CACHED_STYLES) styles.set(value, attribute);
	}
	return attribute;
}
/**
* The attribute a HAST property serializes to: its name and value as the
* markup carries them. `null` when the property writes nothing (unset,
* false or NaN), undefined when it needs the full HTML schema.
*/
function attributeFor(key, value) {
	if (value == null) return null;
	const name = ATTRIBUTE_NAMES[key] ?? (DATA_ATTRIBUTE.test(key) ? key : void 0);
	if (name == null) return;
	if (value === false || typeof value === "number" && Number.isNaN(value)) return null;
	return {
		name,
		value: value === true ? "" : Array.isArray(value) ? value.join(" ").trim() : String(value)
	};
}
function serializeAttributes(properties, styles) {
	let attributes = "";
	for (const key in properties) {
		const value = properties[key];
		if (value == null) continue;
		const name = ATTRIBUTE_NAMES[key] ?? (DATA_ATTRIBUTE.test(key) ? key : void 0);
		if (name == null) return;
		if (value === false || typeof value === "number" && Number.isNaN(value)) continue;
		const attribute = key === "style" && typeof value === "string" ? serializeStyle(value, styles) : value === true ? name : `${name}="${escapeAttribute(Array.isArray(value) ? value.join(" ").trim() : String(value))}"`;
		attributes += attributes === "" ? attribute : ` ${attribute}`;
	}
	return attributes;
}
function escapeText(value) {
	return value.indexOf("<") < 0 && value.indexOf("&") < 0 ? value : value.replace(TEXT_ESCAPE, toCharacterReference);
}
function escapeAttribute(value) {
	return value.replace(ATTRIBUTE_ESCAPE, toCharacterReference);
}
function toCharacterReference(character) {
	return CHARACTER_REFERENCES[character];
}
// node_modules/@pierre/diffs/dist/utils/tokenStyle.js
var htmlStyleCache = /* @__PURE__ */ new WeakMap();
/**
* Returns CSS declarations for a highlighted token. Enable caching only when
* htmlStyle objects are immutable and reused across tokens.
*/
function tokenStyle(token, cacheHtmlStyle = false) {
	const { htmlStyle } = token;
	if (htmlStyle != null) {
		let style = cacheHtmlStyle ? htmlStyleCache.get(htmlStyle) : void 0;
		if (style == null) {
			style = "";
			for (const name in htmlStyle) style += `${style === "" ? "" : ";"}${name}:${htmlStyle[name]}`;
			if (cacheHtmlStyle) htmlStyleCache.set(htmlStyle, style);
		}
		return style;
	}
	let style = token.color != null ? `color:${token.color}` : "";
	if (token.bgColor != null) style += `;background-color:${token.bgColor}`;
	if (token.fontStyle != null) {
		if ((token.fontStyle & 1) !== 0) style += ";font-style:italic";
		if ((token.fontStyle & 2) !== 0) style += ";font-weight:bold";
		const underline = (token.fontStyle & 4) !== 0;
		const strikethrough = (token.fontStyle & 8) !== 0;
		if (underline || strikethrough) style += `;text-decoration:${underline ? "underline" : ""}${underline && strikethrough ? " " : ""}${strikethrough ? "line-through" : ""}`;
	}
	return style.replace(/^;/, "");
}
// node_modules/@pierre/diffs/dist/utils/DecoratedLineBuilder.js
/**
* Builds the children of one line element and wraps each decorated range in
* a <span> with that decoration's attributes.
*
* Add the line's text from left to right. Before adding text at a column,
* call `moveTo(column)`, then add the text to `parent`. Text must be split at
* `nextEdge`. After the last text, call `moveTo` with the line length.
*/
var DecoratedLineBuilder = class {
	/** The element that text at the current column should be added to. */
	parent;
	/**
	* The column where the next decoration starts or ends, or the line length
	* when there are no more. It is never Infinity, because that makes the
	* callers' text loops noticeably slower.
	*/
	nextEdge;
	#line;
	#lineLength;
	#boundaries = [];
	#boundaryIndex = 0;
	#active = [];
	#stack = [];
	constructor(line, spans, lineIndex, lineLength) {
		this.parent = this.#line = line;
		this.#lineLength = lineLength;
		if (spans.length > 1) spans.sort((a, b) => {
			if (a.start.line !== b.start.line) return a.start.line - b.start.line;
			if (a.start.character !== b.start.character) return a.start.character - b.start.character;
			if (a.end.line !== b.end.line) return b.end.line - a.end.line;
			return b.end.character - a.end.character;
		});
		const boundaries = this.#boundaries;
		for (let order = 0; order < spans.length; order++) {
			const decoration = spans[order];
			const range = {
				decoration,
				order,
				from: decoration.start.line === lineIndex ? decoration.start.character : 0,
				to: decoration.end.line === lineIndex ? decoration.end.character : lineLength
			};
			boundaries.push({
				position: Math.max(0, Math.min(range.from, lineLength)),
				range,
				start: true
			}, {
				position: Math.max(0, Math.min(range.to, lineLength)),
				range,
				start: false
			});
		}
		boundaries.sort((a, b) => a.position - b.position);
		this.nextEdge = boundaries[0]?.position ?? lineLength;
	}
	/** Opens and closes decorations for text that starts at `column`. */
	moveTo(column) {
		if (this.nextEdge === column && this.#boundaryIndex < this.#boundaries.length) this.#advance(column);
	}
	#advance(position) {
		const boundaries = this.#boundaries;
		const lineLength = this.#lineLength;
		const first = this.#boundaryIndex;
		let boundaryIndex = first;
		while (boundaries[boundaryIndex]?.position === position) boundaryIndex++;
		this.#boundaryIndex = boundaryIndex;
		this.nextEdge = boundaries[boundaryIndex]?.position ?? this.#lineLength;
		let hasMarker = false;
		for (let i = first; i < boundaryIndex; i++) {
			const { range, start } = boundaries[i];
			if (!start && range.from !== range.to && position < lineLength) this.#updateActive(range, false);
		}
		for (let i = first; i < boundaryIndex; i++) {
			const { range, start } = boundaries[i];
			if (start && range.from <= position && range.to >= position && (range.to > position || range.from === position || position === lineLength)) {
				this.#updateActive(range, true);
				if (range.from === range.to) hasMarker = true;
			}
		}
		if (hasMarker) {
			this.#getParent();
			for (let i = first; i < boundaryIndex; i++) {
				const { range, start } = boundaries[i];
				if (start && range.from === range.to) this.#updateActive(range, false);
			}
		}
		if (position < lineLength) this.parent = this.#getParent();
	}
	#updateActive(range, add) {
		const active = this.#active;
		let low = 0;
		let high = active.length;
		while (low < high) {
			const middle = low + high >>> 1;
			if (active[middle].order < range.order) low = middle + 1;
			else high = middle;
		}
		if (add) active.splice(low, 0, range);
		else if (active[low] === range) active.splice(low, 1);
	}
	#getParent() {
		const stack = this.#stack;
		let parent = this.#line;
		let depth = 0;
		for (const range of this.#active) {
			if (stack[depth]?.range !== range) {
				stack.length = depth;
				const wrapper = {
					type: "element",
					tagName: "span",
					properties: { ...range.decoration.properties },
					children: []
				};
				parent.children.push(wrapper);
				stack.push({
					range,
					node: wrapper
				});
			}
			parent = stack[depth++].node;
		}
		stack.length = depth;
		return parent;
	}
};
// node_modules/@pierre/diffs/dist/utils/hast_utils.js
function createTextNodeElement(value) {
	return {
		type: "text",
		value
	};
}
function createHastElement({ tagName, children = [], properties = {} }) {
	return {
		type: "element",
		tagName,
		properties,
		children
	};
}
function createIconElement({ name, width = 16, height = 16, properties }) {
	return createHastElement({
		tagName: "svg",
		properties: {
			width,
			height,
			viewBox: "0 0 16 16",
			...properties
		},
		children: [createHastElement({
			tagName: "use",
			properties: { href: `#${name.replace(/^#/, "")}` }
		})]
	});
}
function createGutterWrapper(children) {
	return createHastElement({
		tagName: "div",
		properties: { "data-gutter": "" },
		children
	});
}
function createGutterItem(lineType, lineNumber, lineIndex, properties = {}) {
	return createHastElement({
		tagName: "div",
		properties: {
			"data-line-type": lineType,
			"data-column-number": lineNumber,
			"data-line-index": lineIndex,
			...properties
		},
		children: lineNumber != null ? [createHastElement({
			tagName: "span",
			properties: { "data-line-number-content": "" },
			children: [createTextNodeElement(`${lineNumber}`)]
		})] : void 0
	});
}
function createGutterGap(type, bufferType, size) {
	return createHastElement({
		tagName: "div",
		properties: {
			"data-gutter-buffer": bufferType,
			"data-buffer-size": size,
			"data-line-type": bufferType === "annotation" ? void 0 : type,
			style: bufferType === "annotation" ? `grid-row: span ${size};` : `grid-row: span ${size};min-height:calc(${size} * 1lh);`
		}
	});
}
function createTokenRow(tokens) {
	return createHastElement({
		tagName: "div",
		children: tokens.map(([char, color, text, fontStyle = 0]) => {
			if (char === 0 && color === "" && fontStyle === 0) return text === "" ? createHastElement({ tagName: "br" }) : createTextNodeElement(text);
			return createHastElement({
				tagName: "span",
				properties: {
					"data-char": char,
					style: fontStyle === 0 ? `color:${color};` : tokenStyle({
						color: color === "" ? void 0 : color,
						fontStyle
					})
				},
				children: [createTextNodeElement(text)]
			});
		})
	});
}
function createPlainRow(lineText) {
	return createHastElement({
		tagName: "div",
		children: lineText === "" ? [createHastElement({ tagName: "br" })] : [createHastElement({
			tagName: "span",
			properties: { "data-char": 0 },
			children: [createTextNodeElement(lineText)]
		})]
	});
}
// node_modules/@pierre/diffs/dist/utils/processLine.js
function processLine(node, line, state) {
	const lineInfo = typeof state.lineInfo === "function" ? state.lineInfo(line) : state.lineInfo[line - 1];
	if (lineInfo == null) {
		const errorMessage = `processLine: line ${line}, contains no state.lineInfo`;
		console.error(errorMessage, {
			node,
			line,
			state
		});
		throw new Error(errorMessage);
	}
	node.tagName = "div";
	node.properties["data-line"] = lineInfo.lineNumber;
	node.properties["data-alt-line"] = lineInfo.altLineNumber;
	node.properties["data-line-type"] = lineInfo.type;
	node.properties["data-line-index"] = lineInfo.lineIndex;
	if (node.children.length === 0) node.children.push(createTextNodeElement("\n"));
	return node;
}
// node_modules/@pierre/diffs/dist/utils/setDeferredArrayItem.js
function setDeferredArrayItem(array, index, create, { retain = true } = {}) {
	let initialized = false;
	let cached;
	Object.defineProperty(array, index, {
		configurable: true,
		enumerable: true,
		get() {
			if (initialized) return cached;
			const value = create();
			if (!retain) return value;
			cached = value;
			initialized = true;
			if (Object.getOwnPropertyDescriptor(array, index)?.configurable === true) Object.defineProperty(array, index, {
				configurable: true,
				enumerable: true,
				writable: true,
				value: cached
			});
			return cached;
		},
		set(value) {
			if (Object.getOwnPropertyDescriptor(array, index)?.configurable === true) Object.defineProperty(array, index, {
				configurable: true,
				enumerable: true,
				writable: true,
				value
			});
			else if (Object.isFrozen(array)) throw new TypeError(`Cannot assign to read only array index '${index}'`);
			else {
				cached = value;
				initialized = true;
			}
		}
	});
}
// node_modules/@pierre/diffs/dist/utils/wrapTokenFragments.js
var NO_TOKEN = Symbol("no-token");
var MULTIPLE_TOKENS = Symbol("multiple-tokens");
function wrapTokenFragments(container) {
	const ownTokenChar = getTokenChar(container);
	if (ownTokenChar != null) return ownTokenChar;
	let containerTokenState = NO_TOKEN;
	const wrappedChildren = [];
	let currentTokenChildren = [];
	let currentTokenChar;
	const flushTokenChildren = () => {
		if (currentTokenChildren.length === 0 || currentTokenChar == null) {
			currentTokenChildren = [];
			currentTokenChar = void 0;
			return;
		}
		if (currentTokenChildren.length === 1) {
			const child = currentTokenChildren[0];
			if (child?.type === "element") {
				setTokenChar(child, currentTokenChar);
				for (const grandChild of child.children) stripTokenChar(grandChild);
			} else stripTokenChar(child);
			wrappedChildren.push(child);
			currentTokenChildren = [];
			currentTokenChar = void 0;
			return;
		}
		for (const child of currentTokenChildren) stripTokenChar(child);
		wrappedChildren.push(createHastElement({
			tagName: "span",
			properties: { "data-char": currentTokenChar },
			children: currentTokenChildren
		}));
		currentTokenChildren = [];
		currentTokenChar = void 0;
	};
	const mergeContainerTokenState = (childTokenState) => {
		if (childTokenState === NO_TOKEN) return;
		if (childTokenState === MULTIPLE_TOKENS) {
			containerTokenState = MULTIPLE_TOKENS;
			return;
		}
		if (containerTokenState === NO_TOKEN) {
			containerTokenState = childTokenState;
			return;
		}
		if (containerTokenState !== childTokenState) containerTokenState = MULTIPLE_TOKENS;
	};
	for (const child of container.children) {
		const childTokenState = child.type === "element" ? wrapTokenFragments(child) : NO_TOKEN;
		mergeContainerTokenState(childTokenState);
		if (typeof childTokenState !== "number") {
			flushTokenChildren();
			wrappedChildren.push(child);
			continue;
		}
		if (currentTokenChar != null && currentTokenChar !== childTokenState) flushTokenChildren();
		currentTokenChar ??= childTokenState;
		currentTokenChildren.push(child);
	}
	flushTokenChildren();
	container.children = wrappedChildren;
	return containerTokenState;
}
function getTokenChar(node) {
	const value = node.properties["data-char"];
	if (typeof value === "number") return value;
}
function stripTokenChar(node) {
	if (node.type !== "element") return;
	node.properties["data-char"] = void 0;
	for (const child of node.children) stripTokenChar(child);
}
function setTokenChar(node, char) {
	node.properties["data-char"] = char;
}
// node_modules/@pierre/diffs/dist/utils/renderTokenLines.js
/**
* Converts highlighted tokens to one HAST element per line for custom renderers.
* Callers provide any line separators and enclosing pre/code elements.
*/
function renderTokenLines(lines, { state, lazyLineAST = false, cacheHtmlStyles = false, useTokenTransformer = false, mergeWhitespaces = "always", decorations = [], lineOffsets = [] }) {
	let decorationsByLine;
	for (const decoration of decorations) {
		const byLine = decorationsByLine ??= /* @__PURE__ */ new Map();
		const normalized = {
			...decoration,
			start: getDecorationPosition(decoration.start, lineOffsets),
			end: getDecorationPosition(decoration.end, lineOffsets)
		};
		const lastLine = Math.min(normalized.end.line, lines.length - 1);
		for (let line = normalized.start.line; line <= lastLine; line++) {
			let spans = byLine.get(line);
			if (spans == null) byLine.set(line, spans = []);
			spans.push(normalized);
		}
	}
	const renderLine = (tokens, lineIndex) => {
		let normalized;
		if (useTokenTransformer || mergeWhitespaces !== "never") {
			let pendingWhitespace = "";
			let whitespaceOffset = 0;
			for (let i = 0; i < tokens.length; i++) {
				let token = tokens[i];
				if (useTokenTransformer) {
					const content = token.content.trim();
					if (content !== "" && content !== token.content) {
						normalized ??= tokens.slice(0, i);
						const start = token.content.indexOf(content);
						if (start > 0) normalized.push({
							content: token.content.slice(0, start),
							offset: token.offset
						});
						normalized.push({
							...token,
							content,
							offset: token.offset + start
						});
						const end = start + content.length;
						if (end < token.content.length) normalized.push({
							content: token.content.slice(end),
							offset: token.offset + end
						});
						continue;
					}
				} else {
					const decoratedWhitespace = ((token.fontStyle ?? 0) & 12) !== 0;
					if (!decoratedWhitespace && /^\s+$/.test(token.content) && i < tokens.length - 1) {
						normalized ??= tokens.slice(0, i);
						if (pendingWhitespace === "") whitespaceOffset = token.offset;
						pendingWhitespace += token.content;
						continue;
					}
					if (pendingWhitespace !== "" && normalized != null) {
						if (decoratedWhitespace) normalized.push({
							content: pendingWhitespace,
							offset: whitespaceOffset
						});
						else token = {
							...token,
							content: pendingWhitespace + token.content,
							offset: whitespaceOffset
						};
						pendingWhitespace = "";
					}
				}
				normalized?.push(token);
			}
		}
		normalized ??= tokens;
		const line = {
			type: "element",
			tagName: state == null ? "span" : "div",
			properties: state == null ? { class: "line" } : {},
			children: []
		};
		const spans = decorationsByLine?.get(lineIndex);
		const column = spans == null ? appendTokens(line, normalized, useTokenTransformer, cacheHtmlStyles) : appendDecoratedTokens(line, normalized, spans, lineIndex, useTokenTransformer, cacheHtmlStyles);
		if (useTokenTransformer && column === 0) line.children.push({
			type: "element",
			tagName: "br",
			properties: {},
			children: []
		});
		if (useTokenTransformer && spans != null) wrapTokenFragments(line);
		return state == null ? line : processLine(line, lineIndex + 1, state);
	};
	if (!lazyLineAST) return lines.map(renderLine);
	const rows = new Array(lines.length);
	for (let index = 0; index < lines.length; index++) {
		const tokens = lines[index];
		setDeferredArrayItem(rows, index, () => renderLine(tokens, index));
	}
	return rows;
}
function appendTokens(line, tokens, useTokenTransformer, cacheHtmlStyles) {
	let column = 0;
	for (const token of tokens) {
		if (token.content === "") continue;
		line.children.push(createTokenSpan(token, tokenStyle(token, cacheHtmlStyles), token.content, column, useTokenTransformer));
		column += token.content.length;
	}
	return column;
}
function appendDecoratedTokens(line, tokens, spans, lineIndex, useTokenTransformer, cacheHtmlStyles) {
	let lineLength = 0;
	for (const token of tokens) lineLength += token.content.length;
	const builder = new DecoratedLineBuilder(line, spans, lineIndex, lineLength);
	let column = 0;
	for (const token of tokens) {
		const { content } = token;
		if (content === "") continue;
		const start = column;
		const end = start + content.length;
		const style = tokenStyle(token, cacheHtmlStyles);
		while (column < end) {
			builder.moveTo(column);
			const to = Math.min(end, builder.nextEdge);
			builder.parent.children.push(createTokenSpan(token, style, column === start && to === end ? content : content.slice(column - start, to - start), start, useTokenTransformer));
			column = to;
		}
	}
	builder.moveTo(column);
	return column;
}
function createTokenSpan(token, style, text, start, useTokenTransformer) {
	const properties = token.htmlAttrs != null ? { ...token.htmlAttrs } : {};
	if (style !== "") properties.style = style;
	if (useTokenTransformer) properties["data-char"] = start;
	return {
		type: "element",
		tagName: "span",
		properties,
		children: [{
			type: "text",
			value: text
		}]
	};
}
function getDecorationPosition(position, lineOffsets) {
	if (typeof position !== "number") return position;
	let low = 0;
	let high = lineOffsets.length;
	while (low + 1 < high) {
		const middle = low + high >>> 1;
		if (lineOffsets[middle] <= position) low = middle;
		else high = middle;
	}
	return {
		line: low,
		character: position - (lineOffsets[low] ?? 0)
	};
}
// node_modules/@pierre/diffs/dist/utils/appendItems.js
function appendItems(target, items) {
	for (const item of items) target.push(item);
}
export { ResolvedLanguages as A, createDiffsThemeResolver as C, RegisteredCustomLanguages as D, AttachedLanguages as E, RegisteredHighlightsLanguages as O, moveLineEntries as S, isWorkerContext as T, acquireHighlighterType as _, createGutterGap as a, resolveHighlighterType as b, createHastElement as c, createTextNodeElement as d, createTokenRow as f, HighlighterDisposedError as g, hastToHtml as h, setDeferredArrayItem as i, ResolvingLanguages as j, ResolvedHighlightsLanguages as k, createIconElement as l, attributeFor as m, renderTokenLines as n, createGutterItem as o, DecoratedLineBuilder as p, wrapTokenFragments as r, createGutterWrapper as s, appendItems as t, createPlainRow as u, getHighlighterType as v, customThemes as w, lineChangesOf as x, releaseHighlighterType as y };
