const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/shiki.u-B3o-ux.js","_astro/appendItems.By-6x2Ca.js","_astro/preload-helper.ClfaHOv8.js","_astro/lib.D6eivFBK.js","_astro/rolldown-runtime.nwr4M8im.js","_astro/ccount.Dkq8ZATN.js","_astro/core.QYBpRn50.js"])))=>i.map(i=>d[i]);
import { D as template, f as getNextElement } from "./web.dev.CAipSST6.js";
import { C as createDiffsThemeResolver, E as AttachedLanguages, S as moveLineEntries, _ as acquireHighlighterType, a as createGutterGap, b as resolveHighlighterType, c as createHastElement, d as createTextNodeElement, f as createTokenRow, g as HighlighterDisposedError, h as hastToHtml, i as setDeferredArrayItem, l as createIconElement, m as attributeFor, n as renderTokenLines, o as createGutterItem, p as DecoratedLineBuilder, r as wrapTokenFragments, s as createGutterWrapper, t as appendItems, u as createPlainRow, v as getHighlighterType, w as customThemes, x as lineChangesOf, y as releaseHighlighterType } from "./appendItems.By-6x2Ca.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { A as onCleanup, h as createSignal, u as createEffect } from "./solid.dev.0vK90Kku.js";
// node_modules/@pierre/diffs/dist/constants.js
var DIFFS_TAG_NAME = "diffs-container";
var COMMIT_METADATA_SPLIT = /(?=^From [a-f0-9]+ .+$)/m;
var GIT_DIFF_FILE_BREAK_REGEX = /(?=^diff --git)/gm;
var FILENAME_HEADER_REGEX = /^(---|\+\+\+)\s+([^\t\r\n]+)/;
var INDEX_LINE_METADATA = /^index ([0-9a-f]+)\.\.([0-9a-f]+)(?: (\d+))?$/i;
var HEADER_PREFIX_SLOT_ID = "header-prefix";
var HEADER_FILENAME_SUFFIX_SLOT_ID = "header-filename-suffix";
var HEADER_METADATA_SLOT_ID = "header-metadata";
var CUSTOM_HEADER_SLOT_ID = "header-custom";
var DEFAULT_THEMES = {
	dark: "pierre-dark",
	light: "pierre-light"
};
var THEME_CSS_ATTRIBUTE = "data-theme-css";
var UNSAFE_CSS_ATTRIBUTE = "data-unsafe-css";
var DIFFS_SCROLLBAR_MEASURE_ATTRIBUTE = "data-diffs-scrollbar-measure";
var DIFFS_SCROLLBAR_GUTTER_MEASURED_PROPERTY = "--diffs-scrollbar-gutter-measured";
var DEFAULT_TOKENIZE_MAX_LENGTH = 1e5;
var DEFAULT_MESSAGES = {
	/**
	* Hunk separator text for a collapsed region with a known line count.
	* Receives `count`.
	*/
	unmodifiedLines: "{count, plural, one {# unmodified line} other {# unmodified lines}}",
	/**
	* Hunk separator text for a collapsed region whose size is unknown, which
	* happens for partial diffs parsed from patches.
	*/
	unknownUnmodifiedLines: "More unchanged context may be available",
	loadingUnchangedLines: "Loading lines…",
	failedToLoadUnchangedLines: "Failed to load lines",
	/** Button that expands an entire collapsed region at once. */
	expandAll: "Expand all",
	expandLine: "Show full line",
	/** Marker shown after a final line that has no trailing newline. */
	noNewlineAtEndOfFile: "No newline at end of file",
	/** Merge conflict button that keeps the current (ours) side. */
	acceptCurrentChange: "Accept current change",
	/** Merge conflict button that keeps the incoming (theirs) side. */
	acceptIncomingChange: "Accept incoming change",
	/** Merge conflict button that keeps both sides. */
	acceptBoth: "Accept both",
	/** Placeholder of the editor search input. */
	searchPlaceholder: "Search",
	/** Placeholder of the editor replace input. */
	replacePlaceholder: "Replace",
	/** Search panel status when the query is empty or matches nothing. */
	noSearchResults: "0/0",
	/** Search panel status while scanning without any completed matches yet. */
	searching: "Searching…",
	/** Search panel status when no match is selected. Receives `count`. */
	searchResultCount: "{count, plural, one {# result} other {# results}}",
	/**
	* Search panel status for the selected match. Receives the 1-based `index`
	* and the `count` of matches.
	*/
	searchResultPosition: "{index}/{count}",
	/** Search option toggle for case-sensitive matching. */
	matchCase: "Match Case",
	/** Search option toggle for whole-word matching. */
	wholeWord: "Whole Word",
	/** Search option toggle for regular-expression matching. */
	regularExpression: "Regexp",
	/** Button that replaces the selected match. */
	replaceMatch: "Replace",
	/** Button that replaces every match. */
	replaceAllMatches: "Replace All",
	/** Button that selects the previous match. */
	previousMatch: "Previous",
	/** Button that selects the next match. */
	nextMatch: "Next",
	/** Button that closes the search panel. */
	closeSearch: "Close",
	/** Button that shows or hides the replace row. */
	toggleReplace: "Toggle Replace"
};
var DEFAULT_EXPANDED_REGION = Object.freeze({
	fromStart: 0,
	fromEnd: 0
});
var DEFAULT_RENDER_RANGE = {
	startingLine: 0,
	totalLines: 1e400,
	bufferBefore: 0,
	bufferAfter: 0
};
var EMPTY_LINE_ANNOTATIONS = Object.freeze([]);
// node_modules/@pierre/diffs/dist/utils/lineAnnotationIdentity.js
var lineAnnotationSources = /* @__PURE__ */ new WeakMap();
/**
* Resolve a possibly-remapped annotation back to the original object it
* descends from. Annotations that were never cloned resolve to themselves.
*/
function getLineAnnotationSource(annotation) {
	const source = lineAnnotationSources.get(annotation);
	return source == null ? annotation : source;
}
// node_modules/@pierre/diffs/dist/utils/getThemes.js
function getThemes(theme = DEFAULT_THEMES) {
	const themesArr = [];
	if (typeof theme === "string") themesArr.push(theme);
	else {
		themesArr.push(theme.dark);
		themesArr.push(theme.light);
	}
	return themesArr;
}
// node_modules/@pierre/diffs/dist/highlighter/themes/areThemesAttached.js
function areThemesAttached(themes, highlighter = resolveHighlighterType()) {
	if (typeof highlighter !== "string" && highlighter.isDisposed) return false;
	return (typeof highlighter === "string" ? createDiffsThemeResolver(highlighter) : highlighter.themeResolver).hasResolvedThemes(getThemes(themes));
}
// node_modules/@pierre/diffs/dist/highlighter/shared_highlighter.js
var highlighter;
/**
* Creates an instance the caller must dispose. Defaults to the active type
* or DEFAULT_HIGHLIGHTER; rejects if a different type is already active.
*/
async function createHighlighter(type) {
	const resolvedType = resolveHighlighterType(type);
	acquireHighlighterType(resolvedType);
	try {
		if (resolvedType === "highlights") {
			const { HighlightsHighlighter } = await __vitePreload(async () => {
				const { HighlightsHighlighter } = await import("./highlights.BloluMco.js");
				return { HighlightsHighlighter };
			}, []);
			return new HighlightsHighlighter();
		}
		const { ShikiHighlighter } = await __vitePreload(async () => {
			const { ShikiHighlighter } = await import("./shiki.u-B3o-ux.js");
			return { ShikiHighlighter };
		}, __vite__mapDeps([0,1,2,3,4,5,6]));
		return await ShikiHighlighter.create(resolvedType);
	} finally {
		releaseHighlighterType();
	}
}
async function getSharedHighlighter({ themes, langs, preferredHighlighter }) {
	dropDisposedHighlighter();
	const cached = highlighter ??= createHighlighter(getHighlighterType() ?? preferredHighlighter);
	let instance;
	try {
		instance = await cached;
	} catch (error) {
		if (highlighter === cached) highlighter = void 0;
		throw error;
	}
	if (highlighter === cached) highlighter = instance;
	await Promise.all([instance.themeResolver.resolveThemes(themes), instance.loadLanguages(langs)]);
	if (instance.isDisposed) throw new HighlighterDisposedError();
	return instance;
}
function dropDisposedHighlighter() {
	if (highlighter != null && !("then" in highlighter) && highlighter.isDisposed) highlighter = void 0;
}
/**
* Returns undefined if the theme or language is not loaded.
*/
function getHighlighterIfLoaded({ theme, lang, langs } = {}) {
	dropDisposedHighlighter();
	const instance = highlighter;
	if (instance == null || "then" in instance || theme != null && !areThemesAttached(theme, instance) || (lang != null || langs != null) && !instance.hasLoadedLanguages([...lang != null ? [lang] : [], ...langs ?? []])) return;
	return instance;
}
// node_modules/@pierre/diffs/dist/managers/UniversalRenderingManager.js
var callbacks = /* @__PURE__ */ new Set();
var frameId = null;
function queueRender(callback) {
	callbacks.add(callback);
	frameId ??= requestAnimationFrame(render);
}
function dequeueRender(callback) {
	if (callbacks.delete(callback) && callbacks.size === 0 && frameId != null) {
		cancelAnimationFrame(frameId);
		frameId = null;
	}
}
function render(time) {
	const toIterate = new Set(callbacks);
	callbacks.clear();
	for (const callback of toIterate) try {
		callback(time);
	} catch (error) {
		console.error(error);
	}
	if (callbacks.size > 0) frameId = requestAnimationFrame(render);
	else frameId = null;
}
// node_modules/@pierre/diffs/dist/style.js
var style_default = "@layer base,theme,rendered,unsafe;@layer base{:host{--diffs-font-fallback:\"SF Mono\", Monaco, Consolas, \"Ubuntu Mono\", \"Liberation Mono\", \"Courier New\", monospace;--diffs-header-font-fallback:system-ui, -apple-system, \"Segoe UI\", Roboto, \"Helvetica Neue\", \"Noto Sans\", \"Liberation Sans\", Arial, sans-serif;--diffs-mixer:light-dark(#000,#fff);--diffs-gap-fallback:8px;--diffs-scrollbar-gutter-fallback:6px;--diffs-scrollbar-gutter:var(--diffs-scrollbar-gutter-override,var(--diffs-scrollbar-gutter-measured,var(--diffs-scrollbar-gutter-fallback)));--diffs-added-light:#0dbe4e;--diffs-added-dark:#5ecc71;--diffs-modified-light:#009fff;--diffs-modified-dark:#69b1ff;--diffs-deleted-light:#ff2e3f;--diffs-deleted-dark:#ff6762;--diffs-warning-light:#d5a910;--diffs-warning-dark:#ffd452;color-scheme:light dark;font-family:var(--diffs-header-font-family,var(--diffs-header-font-fallback));font-size:var(--diffs-font-size,13px);line-height:var(--diffs-line-height,20px);font-feature-settings:var(--diffs-font-features);--diffs-bg:light-dark(var(--diffs-light-bg,#fff),var(--diffs-dark-bg,#000));--diffs-bg-buffer:var(--diffs-bg-buffer-override,light-dark(color-mix(in lab, var(--diffs-bg) 92%, var(--diffs-mixer)),color-mix(in lab, var(--diffs-bg) 92%, var(--diffs-mixer))));--diffs-bg-context:var(--diffs-bg-context-override,light-dark(color-mix(in lab, var(--diffs-bg) 98.5%, var(--diffs-mixer)),color-mix(in lab, var(--diffs-bg) 92.5%, var(--diffs-mixer))));--diffs-bg-context-gutter:var(--diffs-bg-context-gutter-override,light-dark(color-mix(in lab, var(--diffs-bg-context) 90%, var(--diffs-bg)),color-mix(in lab, var(--diffs-bg-context) 45%, var(--diffs-bg))));--diffs-bg-separator:var(--diffs-bg-separator-override,light-dark(color-mix(in lab, var(--diffs-bg) 96%, var(--diffs-mixer)),color-mix(in lab, var(--diffs-bg) 85%, var(--diffs-mixer))));--diffs-fg:light-dark(var(--diffs-light,#000),var(--diffs-dark,#fff));--diffs-fg-number:var(--diffs-fg-number-override,light-dark(color-mix(in lab, var(--diffs-fg) 65%, var(--diffs-bg)),color-mix(in lab, var(--diffs-fg) 65%, var(--diffs-bg))));--diffs-fg-conflict-marker:var(--diffs-fg-conflict-marker-override,var(--diffs-fg-number));--diffs-deletion-base:var(--diffs-deletion-color-override,light-dark(var(--diffs-light-deletion-color,var(--diffs-deletion-color,var(--diffs-deleted-light))),var(--diffs-dark-deletion-color,var(--diffs-deletion-color,var(--diffs-deleted-dark)))));--diffs-addition-base:var(--diffs-addition-color-override,light-dark(var(--diffs-light-addition-color,var(--diffs-addition-color,var(--diffs-added-light))),var(--diffs-dark-addition-color,var(--diffs-addition-color,var(--diffs-added-dark)))));--diffs-modified-base:var(--diffs-modified-color-override,light-dark(var(--diffs-light-modified-color,var(--diffs-modified-color,var(--diffs-modified-light))),var(--diffs-dark-modified-color,var(--diffs-modified-color,var(--diffs-modified-dark)))));--diffs-bg-deletion:var(--diffs-bg-deletion-override,light-dark(color-mix(in lab, var(--diffs-bg) 88%, var(--diffs-deletion-base)),color-mix(in lab, var(--diffs-bg) 80%, var(--diffs-deletion-base))));--diffs-bg-deletion-emphasis:var(--diffs-bg-deletion-emphasis-override,light-dark(rgb(from var(--diffs-deletion-base) r g b / .15),rgb(from var(--diffs-deletion-base) r g b / .2)));--diffs-bg-addition:var(--diffs-bg-addition-override,light-dark(color-mix(in lab, var(--diffs-bg) 88%, var(--diffs-addition-base)),color-mix(in lab, var(--diffs-bg) 80%, var(--diffs-addition-base))));--diffs-bg-addition-emphasis:var(--diffs-bg-addition-emphasis-override,light-dark(rgb(from var(--diffs-addition-base) r g b / .15),rgb(from var(--diffs-addition-base) r g b / .2)));--diffs-selection-base:var(--diffs-modified-base);--diffs-selection-number-fg:light-dark(color-mix(in lab, var(--diffs-selection-base) 65%, var(--diffs-mixer)),color-mix(in lab, var(--diffs-selection-base) 75%, var(--diffs-mixer)));--diffs-search-text-color:var(--diffs-fg-search-match-override,light-dark(var(--diffs-light-fg-search-match-theme,var(--diffs-fg-search-match-theme,#000)),var(--diffs-dark-fg-search-match-theme,var(--diffs-fg-search-match-theme,#000))));--diffs-search-current-text-color:var(--diffs-fg-search-match-current-override,light-dark(var(--diffs-light-fg-search-match-current-theme,var(--diffs-fg-search-match-current-theme,#fff)),var(--diffs-dark-fg-search-match-current-theme,var(--diffs-fg-search-match-current-theme,#000))));--diffs-search-match-color:var(--diffs-bg-search-match-override,light-dark(var(--diffs-light-bg-search-match-theme,var(--diffs-bg-search-match-theme,#ffff54)),var(--diffs-dark-bg-search-match-theme,var(--diffs-bg-search-match-theme,#ffff54))));--diffs-search-current-color:var(--diffs-bg-search-match-current-override,light-dark(var(--diffs-light-bg-search-match-current-theme,var(--diffs-bg-search-match-current-theme,#0067b1)),var(--diffs-dark-bg-search-match-current-theme,var(--diffs-bg-search-match-current-theme,#009fff))));background-color:var(--diffs-bg);color:var(--diffs-fg);display:block}pre,code,[data-error-wrapper]{isolation:isolate;font-family:var(--diffs-font-family,var(--diffs-font-fallback));outline:none;margin:0;padding:0;display:block}pre,code{background-color:var(--diffs-bg)}code{contain:content}input,button{font-family:inherit;font-size:inherit;line-height:inherit}*,:before,:after{box-sizing:border-box}[data-icon-sprite]{display:none}[data-diffs-header],[data-separator]{font-family:var(--diffs-header-font-family,var(--diffs-header-font-fallback))}[data-diffs-header][data-sticky]{z-index:1;background-color:var(--diffs-bg);position:sticky;top:0}[data-file-info]{color:var(--fg);background-color:color-mix(in lab, var(--bg) 98%, var(--fg));border-block:1px solid color-mix(in lab, var(--bg) 95%, var(--fg));padding:10px;font-weight:700}[data-diff],[data-file]{--diffs-grid-number-column-width:minmax(min-content, max-content);--diffs-code-grid:var(--diffs-grid-number-column-width) 1fr;&[data-dehydrated]{--diffs-code-grid:var(--diffs-grid-number-column-width) minmax(0, 1fr)}&:hover [data-code]::-webkit-scrollbar-thumb{background-color:var(--diffs-bg-context)}}@supports (-webkit-touch-callout:none){:host{--diffs-scrollbar-gutter-fallback:0px}}[data-line] span,[data-edit-prediction-suffix] span{color:light-dark(var(--diffs-token-light,var(--diffs-light)),var(--diffs-token-dark,var(--diffs-dark)));background-color:light-dark(var(--diffs-token-light-bg,inherit),var(--diffs-token-dark-bg,inherit))}[data-line],[data-gutter-buffer],[data-column-number],[data-line-annotation],[data-no-newline],[data-merge-conflict],[data-merge-conflict-actions],[data-editor-overlay]{--diffs-computed-decoration-bg:var(--diffs-bg);--diffs-computed-diff-line-bg:var(--diffs-computed-decoration-bg);--diffs-computed-selected-line-bg:var(--diffs-computed-diff-line-bg);--diffs-computed-editor-active-line-bg:var(--diffs-computed-selected-line-bg);--diffs-computed-hovered-line-bg:var(--diffs-computed-editor-active-line-bg);--diffs-hover-mix-target:var(--diffs-bg-hover-override,var(--diffs-mixer));--diffs-line-bg:var(--diffs-computed-hovered-line-bg);color:var(--diffs-fg);background-color:var(--diffs-line-bg,var(--diffs-bg))}[data-line],[data-no-newline]{&[data-decoration-bg]{--mix-deco-light:92%;--mix-deco-dark:85%;&[data-decoration-bg-depth=\"2\"]{--mix-deco-light:88%;--mix-deco-dark:80%}&[data-decoration-bg-depth=\"3\"]{--mix-deco-light:85%;--mix-deco-dark:78%}--diffs-hover-mix-target:var(--diffs-decoration-bg);--diffs-computed-decoration-bg:light-dark(color-mix(in lab, var(--diffs-bg) var(--mix-deco-light), var(--diffs-decoration-bg)),color-mix(in lab, var(--diffs-bg) var(--mix-deco-dark), var(--diffs-decoration-bg)))}}[data-line-annotation],[data-gutter-buffer=annotation]{--diffs-annotation-bg:var(--diffs-bg-context);--diffs-computed-decoration-bg:var(--diffs-annotation-bg);--diffs-hover-mix-target:var(--diffs-computed-editor-active-line-bg)}[data-merge-conflict-actions],[data-gutter-buffer=merge-conflict-action],[data-gutter-buffer=merge-conflict-marker-base],[data-gutter-buffer=merge-conflict-marker-separator],[data-merge-conflict=marker-base],[data-merge-conflict=marker-separator]{--diffs-computed-decoration-bg:var(--diffs-bg-context);--diffs-hover-mix-target:var(--diffs-computed-editor-active-line-bg)}[data-gutter-buffer=merge-conflict-marker-start],[data-merge-conflict=marker-start]{--diffs-computed-decoration-bg:light-dark(color-mix(in lab, var(--diffs-bg) 78%, var(--conflict-bg-current-header-override,var(--diffs-addition-base))),color-mix(in lab, var(--diffs-bg) 68%, var(--conflict-bg-current-header-override,var(--diffs-addition-base))));--diffs-hover-mix-target:var(--diffs-computed-editor-active-line-bg)}[data-gutter-buffer=merge-conflict-marker-end],[data-merge-conflict=marker-end]{--diffs-computed-decoration-bg:light-dark(color-mix(in lab, var(--diffs-bg) 78%, var(--conflict-bg-incoming-header-override,var(--diffs-modified-base))),color-mix(in lab, var(--diffs-bg) 68%, var(--conflict-bg-incoming-header-override,var(--diffs-modified-base))));--diffs-hover-mix-target:var(--diffs-computed-editor-active-line-bg)}[data-has-merge-conflict] [data-line-annotation],[data-has-merge-conflict] [data-gutter-buffer=annotation]{--diffs-computed-decoration-bg:var(--diffs-bg);--diffs-hover-mix-target:var(--diffs-computed-editor-active-line-bg)}:where([data-background]){& [data-gutter-buffer],& [data-column-number]{--mix-light:91%;--mix-dark:85%}& [data-line],& [data-no-newline]{--mix-light:88%;--mix-dark:80%}& [data-gutter-buffer],& [data-column-number],& [data-line],& [data-no-newline]{--diffs-diff-line-mix-target:var(--diffs-bg);&[data-line-type=change-deletion]{--diffs-diff-line-mix-target:var(--diffs-bg-deletion-override,var(--diffs-deletion-base));--diffs-hover-mix-target:var(--diffs-diff-line-mix-target);--diffs-computed-diff-line-bg:light-dark(color-mix(in lab, var(--diffs-computed-decoration-bg) var(--mix-light), var(--diffs-diff-line-mix-target)),color-mix(in lab, var(--diffs-computed-decoration-bg) var(--mix-dark), var(--diffs-diff-line-mix-target)))}&[data-line-type=change-addition]{--diffs-diff-line-mix-target:var(--diffs-bg-addition-override,var(--diffs-addition-base));--diffs-hover-mix-target:var(--diffs-diff-line-mix-target);--diffs-computed-diff-line-bg:light-dark(color-mix(in lab, var(--diffs-computed-decoration-bg) var(--mix-light), var(--diffs-diff-line-mix-target)),color-mix(in lab, var(--diffs-computed-decoration-bg) var(--mix-dark), var(--diffs-diff-line-mix-target)))}&[data-merge-conflict=current]{--diffs-diff-line-mix-target:var(--conflict-bg-current-override,var(--diffs-addition-base));--diffs-hover-mix-target:var(--diffs-diff-line-mix-target);--diffs-computed-diff-line-bg:light-dark(color-mix(in lab, var(--diffs-computed-decoration-bg) var(--mix-light), var(--diffs-diff-line-mix-target)),color-mix(in lab, var(--diffs-computed-decoration-bg) var(--mix-dark), var(--diffs-diff-line-mix-target)))}&[data-merge-conflict=incoming]{--diffs-diff-line-mix-target:var(--conflict-bg-incoming-override,var(--diffs-modified-base));--diffs-hover-mix-target:var(--diffs-diff-line-mix-target);--diffs-computed-diff-line-bg:light-dark(color-mix(in lab, var(--diffs-computed-decoration-bg) var(--mix-light), var(--diffs-diff-line-mix-target)),color-mix(in lab, var(--diffs-computed-decoration-bg) var(--mix-dark), var(--diffs-diff-line-mix-target)))}}& [data-gutter-buffer][data-line-type=change-deletion],& [data-column-number][data-line-type=change-deletion]{color:var(--diffs-fg-number-deletion-override,var(--diffs-deletion-base));--diffs-diff-line-mix-target:var(--diffs-bg-deletion-number-override,var(--diffs-deletion-base))}& [data-gutter-buffer][data-line-type=change-addition],& [data-column-number][data-line-type=change-addition]{color:var(--diffs-fg-number-addition-override,var(--diffs-addition-base));--diffs-diff-line-mix-target:var(--diffs-bg-addition-number-override,var(--diffs-addition-base))}& [data-gutter-buffer][data-merge-conflict=current],& [data-column-number][data-merge-conflict=current]{color:var(--diffs-fg-number-addition-override,var(--diffs-addition-base));--diffs-diff-line-mix-target:var(--conflict-bg-current-number-override,var(--diffs-addition-base))}& [data-gutter-buffer][data-merge-conflict=incoming],& [data-column-number][data-merge-conflict=incoming]{color:var(--diffs-modified-base);--diffs-diff-line-mix-target:var(--conflict-bg-incoming-number-override,var(--diffs-modified-base))}}[data-gutter-buffer],[data-column-number],[data-line],[data-line-annotation],[data-merge-conflict],[data-merge-conflict-actions],[data-no-newline],[data-editor-overlay]{--diffs-selection-mix-target:var(--diffs-bg-selection-override,var(--diffs-selection-base));--diffs-selection-emphasis-mix-target:var(--diffs-selection-mix-target);&:where([data-editor-overlay]),&[data-selected-line]:where([data-line],[data-line-annotation],[data-merge-conflict],[data-merge-conflict-actions],[data-no-newline]){--mix-selection-light:82%;--mix-selection-dark:75%;--diffs-hover-mix-target:var(--diffs-selection-mix-target)}&[data-selected-line]:where([data-gutter-buffer],[data-column-number]),&[data-editor-active-line]:where([data-column-number]){--mix-selection-light:75%;--mix-selection-dark:60%;--diffs-selection-mix-target:var(--diffs-bg-selection-number-override,var(--diffs-selection-base));--diffs-hover-mix-target:var(--diffs-selection-mix-target)}&:where([data-line][data-selected-line]):is([data-line-type=change-addition],[data-line-type=change-deletion]){--diffs-selection-emphasis-mix-target:light-dark(color-mix(in lab, var(--diffs-diff-line-mix-target,var(--diffs-selection-mix-target)) var(--mix-selection-light), var(--diffs-selection-mix-target)),var(--diffs-selection-mix-target))}&:where([data-editor-overlay]),&[data-selected-line]{--diffs-computed-selected-line-bg:light-dark(color-mix(in lab, var(--diffs-computed-diff-line-bg) var(--mix-selection-light), var(--diffs-selection-mix-target)),color-mix(in lab, var(--diffs-computed-diff-line-bg) var(--mix-selection-dark), var(--diffs-selection-mix-target)))}}[data-line][data-editor-active-line],[data-column-number][data-editor-active-line]{--diffs-computed-editor-active-line-bg:color-mix(in lab, var(--diffs-computed-selected-line-bg) var(--diffs-editor-active-line-source-mix,100%), var(--diffs-selection-emphasis-mix-target))}@media (pointer:fine){[data-line][data-hovered],[data-gutter-buffer][data-hovered],[data-column-number][data-hovered],[data-line-annotation][data-hovered],[data-no-newline][data-hovered],[data-merge-conflict][data-hovered],[data-merge-conflict-actions][data-hovered],[data-editor-overlay][data-hovered]{--diffs-computed-hovered-line-bg:light-dark(color-mix(in lab, var(--diffs-computed-editor-active-line-bg) 97%, var(--diffs-hover-mix-target)),color-mix(in lab, var(--diffs-computed-editor-active-line-bg) 91%, var(--diffs-hover-mix-target)))}}[data-gutter-buffer][data-selected-line],[data-column-number]:is([data-selected-line],[data-editor-active-line]){color:var(--diffs-selection-number-fg)}[data-no-newline]{user-select:none;& span{opacity:.6}}[data-diff-type=split][data-overflow=scroll]{grid-template-columns:1fr 1fr;display:grid;& [data-additions]{border-left:1px solid var(--diffs-bg)}& [data-deletions]{border-right:1px solid var(--diffs-bg)}}[data-code]{grid-auto-flow:dense;grid-template-columns:var(--diffs-code-grid);overflow:var(--diffs-overflow-override,scroll) clip;overscroll-behavior-x:none;tab-size:var(--diffs-tab-size,2);padding-top:var(--diffs-gap-block,var(--diffs-gap-fallback));padding-bottom:max(0px, calc(var(--diffs-gap-block,var(--diffs-gap-fallback)) - var(--diffs-scrollbar-gutter)));scrollbar-gutter:stable;align-self:flex-start;display:grid}[data-diffs-scrollbar-measure]{opacity:0;pointer-events:none;scrollbar-gutter:auto;grid-template-columns:none;width:100px;height:100px;padding:0;position:absolute;top:-200px;left:-200px}[data-container-size]{container-type:inline-size}[data-code]::-webkit-scrollbar{width:0;height:var(--diffs-scrollbar-gutter)}[data-code]::-webkit-scrollbar-track{background:0 0}[data-code]::-webkit-scrollbar-thumb{background-color:#0000;background-clip:content-box;border:1px solid #0000;border-radius:3px}[data-code]::-webkit-scrollbar-corner{background-color:#0000}@supports ((-moz-appearance:none)){[data-code]{scrollbar-width:thin;scrollbar-color:var(--diffs-bg-context) transparent;padding-bottom:var(--diffs-gap-block,var(--diffs-gap-fallback))}}[data-diffs-header]~[data-diff],[data-diffs-header]~[data-file]{& [data-code],&[data-overflow=wrap],&[data-dehydrated][data-diff-type=split][data-overflow=scroll]{padding-top:0}}[data-gutter]{grid-template-rows:subgrid;grid-template-columns:subgrid;z-index:3;background-color:var(--diffs-bg);grid-column:1;display:grid;position:relative;& [data-gutter-buffer],& [data-column-number]{border-right:var(--diffs-gap-style,2px solid var(--diffs-bg))}}[data-content]{grid-template-rows:subgrid;grid-template-columns:subgrid;background-color:var(--diffs-bg);grid-column:2;min-width:0;display:grid}[data-overflow=scroll]:not([data-dehydrated],[data-custom-styles],:has(>[data-code]>[contenteditable],>[data-code]>*>:is([data-line-annotation],[data-separator],[data-merge-conflict],[data-merge-conflict-actions])))>[data-code]{display:flex;&>[data-gutter]{flex-shrink:0;display:block}&>[data-content]{flex:1 0 max-content;display:block}}[data-diff-type=split][data-overflow=wrap],[data-dehydrated][data-diff-type=split][data-overflow=scroll]{grid-auto-flow:dense;grid-template-columns:repeat(2, var(--diffs-code-grid));padding-block:var(--diffs-gap-block,var(--diffs-gap-fallback));display:grid;& [data-code]{display:contents}& [data-deletions]{& [data-gutter]{grid-column:1}& [data-content]{border-right:1px solid var(--diffs-bg);grid-column:2}}& [data-additions]{& [data-gutter]{border-left:1px solid var(--diffs-bg);grid-column:3}& [data-content]{grid-column:4}}}[data-dehydrated][data-diff-type=split][data-overflow=scroll] [data-content]{overflow:clip}[data-overflow=scroll] [data-gutter]{position:sticky;left:0}[data-interactive-lines] [data-line]{cursor:pointer}[data-interactive-line-numbers] [data-column-number]{cursor:pointer;touch-action:none}[data-content-buffer],[data-gutter-buffer]{user-select:none;min-height:1lh;position:relative}[data-gutter-buffer]{padding-left:2ch;padding-right:1ch;&:before{content:\"\";min-width:var(--diffs-min-number-column-width,var(--diffs-min-number-column-width-default,3ch));display:block}}[data-gutter-buffer=annotation]{--diffs-annotation-bg:var(--diffs-bg-context-gutter);min-height:0}[data-gutter-buffer=buffer]{--diffs-line-bg:var(--diffs-bg-context-gutter)}[data-content-buffer]{background-position:5px 0;background-size:8px 8px;background-origin:border-box;background-image:repeating-linear-gradient(-45deg, transparent, transparent calc(3px * 1.414), var(--diffs-bg-buffer) calc(3px * 1.414), var(--diffs-bg-buffer) calc(4px * 1.414));grid-column:1}[data-separator]{box-sizing:content-box;background-color:var(--diffs-bg)}[data-separator=simple]{min-height:4px}[data-separator=line-info],[data-separator=line-info-basic],[data-separator=metadata],[data-separator=simple]{background-color:var(--diffs-bg-separator)}[data-separator=line-info],[data-separator=line-info-basic],[data-separator=metadata]{height:32px;position:relative}[data-separator-wrapper]{user-select:none;fill:currentColor;background-color:var(--diffs-bg);align-items:center;height:100%;display:flex;position:absolute;inset-inline:0}[data-content] [data-separator-wrapper]{display:none}[data-separator=metadata] [data-separator-wrapper]{background-color:var(--diffs-bg-separator);height:100%;color:var(--diffs-fg-number);white-space:nowrap;text-overflow:ellipsis;min-width:min-content;padding-inline:1ch;inset-inline:100% auto;overflow:hidden}[data-separator=line-info]{margin-block:var(--diffs-gap-block,var(--diffs-gap-fallback));& [data-separator-wrapper]{min-width:16px}}[data-separator=line-info-basic],[data-separator=metadata]{margin-block:0}[data-separator=line-info][data-separator-first]{margin-top:0}[data-separator=line-info][data-separator-last]{margin-bottom:0}[data-expand-index] [data-separator-wrapper]{grid-template-columns:32px auto;display:grid}[data-expand-index] [data-separator-wrapper][data-separator-multi-button]{grid-template-columns:32px 32px auto}[data-expand-line]{vertical-align:-.1lh;width:1.1lh;height:.6lh;font:inherit;color:var(--diffs-bg);background-color:var(--diffs-fg);opacity:.75;cursor:pointer;-webkit-user-select:none;user-select:none;border:0;border-radius:6px;margin-inline:.5ch;padding:0;display:inline-block;&:hover{opacity:1}&[data-search-match]{color:var(--diffs-search-text-color);background-color:var(--diffs-search-match-color)}&[data-search-match=current]{color:var(--diffs-search-current-text-color);background-color:var(--diffs-search-current-color)}& svg{fill:currentColor;width:.8lh;height:.5lh;margin:auto;display:block}&:focus-visible{outline-offset:-1px;outline:1px solid}}[data-expand-button],[data-separator-content]{background-color:var(--diffs-bg-separator);flex:none;align-items:center;display:flex}[data-expand-index] [data-separator-content]:hover{cursor:pointer;text-decoration:underline}[data-expand-button]{cursor:pointer;min-width:32px;color:var(--diffs-fg-number);border-right:2px solid var(--diffs-bg);flex-shrink:0;justify-content:center;align-self:stretch;&:hover{color:var(--diffs-fg)}&[data-expand-all-button]{display:none}}[data-expand-down] [data-icon]{transform:scaleY(-1)}[data-separator-status]{clip-path:inset(50%);white-space:nowrap;width:1px;height:1px;position:absolute;inset:0 auto auto 0;overflow:hidden}@media (prefers-reduced-motion:no-preference) and (forced-colors:none){[data-separator-loading] [data-unmodified-lines]{color:#0000;background-image:linear-gradient(105deg, var(--diffs-fg-number) 35%, var(--diffs-fg) 50%, var(--diffs-fg-number) 65%);background-size:300% 100%;background-clip:text;animation:.7s linear -.5s infinite separator-shimmer}}@keyframes separator-shimmer{0%{background-position:100% 0}to{background-position:0 0}}[data-separator-error] [data-separator-content]{color:var(--diffs-editor-error-fg,var(--diffs-deletion-base))}[data-overflow=wrap] [data-additions]{& [data-content] [data-expand-index]{z-index:3}& [data-gutter]{z-index:4}}[data-separator-content]{height:100%;color:var(--diffs-fg-number);flex:auto;justify-content:flex-start;padding:0 1ch;overflow:hidden}[data-separator=line-info],[data-separator=line-info-basic]{& [data-separator-content]{user-select:none;height:100%;overflow:clip}}[data-unmodified-lines]{text-overflow:ellipsis;white-space:nowrap;flex:0 auto;min-width:0;display:block;overflow:hidden}@supports (width:1cqi){[data-unified]{& [data-separator=line-info] [data-separator-wrapper]{padding-inline:var(--diffs-gap-inline,var(--diffs-gap-fallback));width:100cqi;& [data-separator-content]{border-radius:6px}}& [data-separator=line-info][data-expand-index] [data-separator-wrapper] [data-separator-content]{border-top-left-radius:unset;border-bottom-left-radius:unset}}[data-gutter]{& [data-separator=line-info] [data-separator-wrapper]{padding-left:var(--diffs-gap-inline,var(--diffs-gap-fallback))}& [data-separator=line-info] [data-separator-content]{border-top-left-radius:6px;border-bottom-left-radius:6px}& [data-separator=line-info][data-expand-index] [data-separator-content]{border-top-left-radius:unset;border-bottom-left-radius:unset}}[data-additions]{& [data-content] [data-separator=line-info]{background-color:var(--diffs-bg);& [data-separator-wrapper]{display:none}}& [data-gutter] [data-separator=line-info] [data-separator-wrapper]{background-color:var(--diffs-bg-separator);border-top-right-radius:6px;border-bottom-right-radius:6px;height:100%;display:block;& [data-separator-content],& [data-expand-button]{display:none}}}[data-overflow=scroll] [data-additions] [data-gutter] [data-separator=line-info] [data-separator-wrapper]{width:calc(100cqi - var(--diffs-gap-inline,var(--diffs-gap-fallback)))}[data-overflow=wrap] [data-additions] [data-content] [data-separator=line-info] [data-separator-wrapper]{background-color:var(--diffs-bg-separator);height:100%;margin-right:var(--diffs-gap-inline,var(--diffs-gap-fallback));border-top-right-radius:6px;border-bottom-right-radius:6px;display:block;& [data-separator-content],& [data-expand-button]{display:none}}[data-separator=line-info] [data-separator-wrapper]{& [data-expand-both],& [data-expand-down],& [data-expand-up]{border-top-left-radius:6px;border-bottom-left-radius:6px}}@media (pointer:fine){[data-separator=line-info] [data-separator-wrapper]{&[data-separator-multi-button]{& [data-expand-up]{border-top-left-radius:6px;border-bottom-left-radius:unset}& [data-expand-down]{border-bottom-left-radius:6px;border-top-left-radius:unset}}}}}@media (pointer:coarse){[data-separator=line-info-basic] [data-separator-wrapper][data-separator-multi-button]{grid-template-columns:34px 34px auto;& [data-separator-content]{grid-column:unset;grid-row:unset}}@supports (width:1cqi){[data-separator=line-info] [data-separator-wrapper]{& [data-expand-both],& [data-expand-down],& [data-expand-up]{border-top-left-radius:6px;border-bottom-left-radius:6px}&[data-separator-multi-button]{& [data-expand-up]{border-top-left-radius:6px;border-bottom-left-radius:6px}& [data-expand-down]{border-bottom-left-radius:unset;border-top-left-radius:unset}}}}}@media (pointer:fine){[data-separator-wrapper][data-separator-multi-button]{grid-template-rows:50% 50%;display:grid;& [data-separator-content]{grid-area:1/2/-1;min-width:min-content}& [data-expand-button]{grid-column:1}}[data-separator=line-info] [data-separator-wrapper],[data-separator=line-info] [data-separator-wrapper][data-separator-multi-button]{grid-template-columns:34px auto}[data-separator=line-info-basic][data-expand-index] [data-separator-wrapper]{grid-template-columns:100% auto}[data-separator=line-info],[data-separator=line-info-basic]{& [data-separator-multi-button]{& [data-expand-up]{border-bottom:1px solid var(--diffs-bg);border-right:2px solid var(--diffs-bg)}& [data-expand-down]{border-top:1px solid var(--diffs-bg);border-right:2px solid var(--diffs-bg)}}}}[data-additions] [data-gutter] [data-separator-wrapper],[data-additions] [data-separator=line-info-basic] [data-separator-wrapper],[data-content] [data-separator-wrapper]{display:none}[data-line-annotation]{min-height:var(--diffs-annotation-min-height,0);z-index:2}[data-merge-conflict-actions]{z-index:2}[data-separator=custom]{grid-template-columns:subgrid;display:grid}[data-line],[data-column-number],[data-no-newline]{padding-inline:1ch;position:relative}[data-indicators=classic] [data-line]{padding-inline-start:2ch}[data-indicators=classic]{& [data-line][data-line-type=change-addition]:before,& [data-line][data-line-type=change-deletion]:before,& [data-no-newline][data-line-type=change-addition]:before,& [data-no-newline][data-line-type=change-deletion]:before{user-select:none;width:1ch;height:1lh;display:inline-block;position:absolute;top:0;left:0}& [data-line][data-line-type=change-addition]:before,& [data-no-newline][data-line-type=change-addition]:before{content:\"+\";color:var(--diffs-addition-base)}& [data-line][data-line-type=change-deletion]:before,& [data-no-newline][data-line-type=change-deletion]:before{content:\"-\";color:var(--diffs-deletion-base)}}[data-indicators=bars]{& [data-column-number][data-line-type=change-deletion]:before,& [data-column-number][data-line-type=change-addition]:before{content:\"\";user-select:none;contain:strict;width:4px;height:100%;display:block;position:absolute;top:0;left:0}& [data-column-number][data-line-type=change-deletion]:before{background-image:linear-gradient(0deg, var(--diffs-bg-deletion) 50%, var(--diffs-deletion-base) 50%);background-repeat:repeat;background-size:2px 2px;background-size:calc(1lh / round(1lh / 2px)) calc(1lh / round(1lh / 2px))}& [data-column-number][data-line-type=change-addition]:before{background-color:var(--diffs-addition-base)}}[data-overflow=wrap]{& [data-line]{white-space:pre-wrap;word-break:break-word}& [data-annotation-content]{word-break:break-word}}[data-overflow=scroll] [data-line]{white-space:pre;min-height:1lh}[data-overflow=scroll] [data-column-number]{min-height:1lh}[data-column-number]{box-sizing:content-box;text-align:right;user-select:none;color:var(--diffs-fg-number);padding-left:2ch}[data-line-number-content]{min-width:var(--diffs-min-number-column-width,var(--diffs-min-number-column-width-default,3ch));z-index:1;display:inline-block;position:relative}[data-disable-line-numbers]{& [data-gutter-buffer],& [data-column-number]{min-width:4px;padding:0;&:before{min-width:0}}& [data-line-number-content]{display:none}& [data-gutter-utility-slot]{right:unset;justify-content:flex-start;left:0}&[data-indicators=bars] [data-gutter-utility-slot]{left:6px}}[data-file][data-disable-line-numbers]{& [data-gutter-buffer],& [data-column-number]{border-right:0;min-width:0}}[data-diff-span]{box-decoration-break:clone;border-radius:3px}::highlight(diffs-search-match){color:var(--diffs-search-text-color);background-color:var(--diffs-search-match-color)}::highlight(diffs-search-current){color:var(--diffs-search-current-text-color);background-color:var(--diffs-search-current-color)}[data-line-type=change-addition] [data-diff-span]{background-color:var(--diffs-bg-addition-emphasis)}[data-line-type=change-deletion] [data-diff-span]{background-color:var(--diffs-bg-deletion-emphasis)}[data-merge-conflict=marker-start],[data-merge-conflict=marker-base],[data-merge-conflict=marker-separator],[data-merge-conflict=marker-end]{color:var(--diffs-fg);padding-left:1ch}[data-merge-conflict=marker-start],[data-merge-conflict=marker-end]{align-items:center;display:flex}[data-merge-conflict=marker-start]:after,[data-merge-conflict=marker-end]:after{color:var(--diffs-fg-conflict-marker);font-size:.75rem;font-style:normal;line-height:1.25rem;font-family:var(--diffs-header-font-family,var(--diffs-header-font-fallback));padding-left:1ch}[data-merge-conflict=marker-start]:after{content:\"(Current Change)\"}[data-merge-conflict=marker-end]:after{content:\"(Incoming Change)\"}[data-merge-conflict-actions-content]{min-height:1.75rem;font-family:var(--diffs-header-font-family,var(--diffs-header-font-fallback));color:var(--diffs-fg);align-items:center;gap:.25rem;padding-inline:.5rem;font-size:.75rem;line-height:1.2;display:flex}[data-merge-conflict-action]{appearance:none;color:var(--diffs-fg-number);font:inherit;cursor:pointer;background:0 0;border:0;padding:0;font-style:normal}[data-merge-conflict-action]:hover{color:var(--diffs-fg)}[data-merge-conflict-action=current]:hover{color:var(--diffs-addition-base)}[data-merge-conflict-action=incoming]:hover{color:var(--diffs-modified-base)}[data-merge-conflict-action-separator]{color:var(--diffs-fg-number);opacity:.6;user-select:none}[data-diffs-header=default]{background-color:var(--diffs-bg);justify-content:space-between;align-items:center;gap:var(--diffs-gap-inline,var(--diffs-gap-fallback));min-height:calc(1lh + (var(--diffs-gap-block,var(--diffs-gap-fallback)) * 3));z-index:2;flex-direction:row;padding-inline:16px;display:flex;position:relative;top:0}[data-header-content]{align-items:center;gap:var(--diffs-gap-inline,var(--diffs-gap-fallback));white-space:nowrap;flex-direction:row;min-width:0;display:flex}[data-header-content] [data-prev-name],[data-header-content] [data-title]{text-overflow:ellipsis;white-space:nowrap;direction:rtl;min-width:0;overflow:hidden}[data-prev-name]{opacity:.7}[data-rename-icon]{fill:currentColor;flex-grow:0;flex-shrink:0}[data-diffs-header=default] [data-metadata]{white-space:nowrap;align-items:center;gap:1ch;display:flex}[data-diffs-header=default] [data-additions-count]{font-family:var(--diffs-font-family,var(--diffs-font-fallback));color:var(--diffs-addition-base)}[data-diffs-header=default] [data-deletions-count]{font-family:var(--diffs-font-family,var(--diffs-font-fallback));color:var(--diffs-deletion-base)}[data-change-icon]{fill:currentColor;flex-shrink:0}[data-change-icon=change],[data-change-icon=rename-pure],[data-change-icon=rename-changed]{color:var(--diffs-modified-base)}[data-change-icon=new]{color:var(--diffs-addition-base)}[data-change-icon=deleted]{color:var(--diffs-deletion-base)}[data-change-icon=file]{opacity:.6}[data-annotation-content]{z-index:2;isolation:isolate;white-space:normal;align-self:flex-start;min-width:0;display:flow-root;position:relative}[data-overflow=scroll] [data-annotation-content],[data-overflow=scroll] [data-merge-conflict-actions-content]{width:var(--diffs-column-content-width,auto);left:var(--diffs-column-number-width,0);position:sticky}[data-annotation-slot]{text-wrap-mode:wrap;word-break:normal;white-space-collapse:collapse}[data-gutter-utility-slot]{touch-action:none;justify-content:flex-end;display:flex;position:absolute;top:0;bottom:0;right:0}[data-utility-button]{appearance:none;cursor:pointer;width:1lh;height:1lh;font-size:var(--diffs-font-size,13px);line-height:var(--diffs-line-height,20px);background-color:var(--diffs-modified-base);color:var(--diffs-bg);fill:currentColor;z-index:4;touch-action:none;border:none;border-radius:4px;justify-content:center;align-items:center;margin-right:calc(-1lh + 1ch);padding:0;display:flex;position:relative;&:before{content:\"\";display:block;position:absolute;inset:0 0 0 -4px}}[data-decoration-bar-stack]{pointer-events:none;isolation:isolate;z-index:1;background-color:var(--diffs-decoration-bar-color,transparent);box-sizing:content-box;border-left:2px solid var(--diffs-bg);border-right:2px solid var(--diffs-bg);width:6px;position:absolute;top:0;bottom:0;right:-2px;[data-decoration-bar-depth=\"1\"] &{background-color:color-mix(in lab, var(--diffs-bg) 20%, var(--diffs-decoration-bar-color,transparent))}[data-decoration-bar-depth=\"2\"] &{background-color:color-mix(in lab, var(--diffs-bg) 45%, var(--diffs-decoration-bar-color,transparent))}[data-decoration-bar-depth=\"3\"] &{background-color:color-mix(in lab, var(--diffs-bg) 65%, var(--diffs-decoration-bar-color,transparent))}[data-decoration-bar-start] &{border-top-left-radius:5px;border-top-right-radius:5px}[data-decoration-bar-end] &{z-index:3;border-bottom-right-radius:5px;border-bottom-left-radius:5px}}[data-placeholder]{contain:strict}[data-error-wrapper]{padding:var(--diffs-gap-block,var(--diffs-gap-fallback)) var(--diffs-gap-inline,var(--diffs-gap-fallback));scrollbar-width:none;max-height:400px;overflow:auto;& [data-error-message]{color:var(--diffs-deletion-base);font-size:18px;font-weight:700}& [data-error-stack]{color:var(--diffs-fg-number)}}}@layer theme,rendered,unsafe;\n";
// node_modules/@pierre/diffs/dist/utils/scrollbarGutter.js
var measuredScrollbarGutter;
function getMeasuredScrollbarGutter(shadowRoot) {
	if (measuredScrollbarGutter != null) return measuredScrollbarGutter;
	const host = shadowRoot.host;
	if (typeof HTMLElement !== "undefined" && host instanceof HTMLElement && !host.isConnected) return;
	const wrapper = document.createElement("div");
	wrapper.setAttribute("data-code", "");
	wrapper.setAttribute(DIFFS_SCROLLBAR_MEASURE_ATTRIBUTE, "true");
	const child = document.createElement("div");
	child.style.position = "relative";
	child.style.width = "200%";
	child.style.height = "200%";
	wrapper.appendChild(child);
	shadowRoot.appendChild(wrapper);
	measuredScrollbarGutter = Math.max(wrapper.offsetHeight - wrapper.clientHeight, 0);
	wrapper.remove();
	return measuredScrollbarGutter;
}
function createMeasuredScrollbarGutterDeclaration(scrollbarGutter) {
	return `${DIFFS_SCROLLBAR_GUTTER_MEASURED_PROPERTY}: ${scrollbarGutter == null ? "var(--diffs-scrollbar-gutter-fallback)" : `${scrollbarGutter}px`};`;
}
// node_modules/@pierre/diffs/dist/utils/cssWrappers.js
var LAYER_ORDER = `@layer base, theme, rendered, unsafe;`;
var SCROLLBAR_GUTTER_DECLARATION_PATTERN = new RegExp(`${escapeRegExp(DIFFS_SCROLLBAR_GUTTER_MEASURED_PROPERTY)}\\s*:\\s*[^;]+;`);
function wrapUnsafeCSS(unsafeCSS) {
	return `${LAYER_ORDER}
@layer unsafe {
  ${unsafeCSS}
}`;
}
function wrapThemeCSS(themeCSS, themeType = "system", scrollbarGutter) {
	const colorSchemeRule = themeType === "system" ? "" : `
  color-scheme: ${themeType};`;
	const scrollbarGutterVar = createMeasuredScrollbarGutterDeclaration(scrollbarGutter);
	return `${LAYER_ORDER}
@layer base {
  ${(themeType === "system" ? ["light", "dark"] : [themeType]).map((type) => {
		const styles = `
  [data-line] span, [data-edit-prediction-suffix] span {
    font-weight: var(--diffs-token-${type}-font-weight, inherit);
    font-style: var(--diffs-token-${type}-font-style, inherit);
    text-decoration: var(--diffs-token-${type}-text-decoration, inherit);
  }`;
		return themeType === "system" && type === "dark" ? `@media (prefers-color-scheme: dark) {${styles}\n}` : styles;
	}).join("\n")}
}
@layer rendered {
  :host {${colorSchemeRule}
  ${scrollbarGutterVar}
  ${themeCSS}
  }
}`;
}
function patchScrollbarGutterSize(themeCSS, scrollbarGutter) {
	const scrollbarGutterRule = createMeasuredScrollbarGutterDeclaration(scrollbarGutter);
	return themeCSS.replace(SCROLLBAR_GUTTER_DECLARATION_PATTERN, scrollbarGutterRule);
}
function escapeRegExp(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
// node_modules/@pierre/diffs/dist/utils/formatCSSVariablePrefix.js
function formatCSSVariablePrefix(type) {
	return `--${type === "token" ? "diffs-token" : "diffs"}-`;
}
// node_modules/@pierre/diffs/node_modules/@pierre/theming/dist/modules/color.js
var HEX_TRANSPARENT_RE = /^#(?:[0-9a-f]{3}0|[0-9a-f]{6}00)$/i;
var ALPHA_ZERO_RE = /^0(?:\.0+)?%?$/;
function getFunctionalAlpha(color) {
	const openParen = color.indexOf("(");
	if (openParen <= 0 || !color.endsWith(")")) return;
	const fn = color.slice(0, openParen).trim();
	if (!/^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)$/i.test(fn)) return;
	const inner = color.slice(openParen + 1, -1).trim();
	if (inner.length === 0) return;
	const slashIndex = inner.lastIndexOf("/");
	if (slashIndex !== -1) return inner.slice(slashIndex + 1).trim();
	if (/^(?:rgba|hsla)$/i.test(fn)) {
		const parts = inner.split(",");
		if (parts.length === 4) return parts[3]?.trim();
	}
}
function parseHexRgba(color) {
	const match = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})\b/i.exec(color.trim());
	if (match == null) return null;
	const hex = match[1];
	let expanded;
	let alpha = 1;
	if (hex.length === 3) expanded = hex.split("").map((c) => c + c).join("");
	else if (hex.length === 6) expanded = hex;
	else {
		expanded = hex.slice(0, 6);
		alpha = parseInt(hex.slice(6, 8), 16) / 255;
	}
	return [
		parseInt(expanded.slice(0, 2), 16),
		parseInt(expanded.slice(2, 4), 16),
		parseInt(expanded.slice(4, 6), 16),
		alpha
	];
}
function relativeLuminance(color) {
	if (color == null) return null;
	const rgba = parseHexRgba(color);
	if (rgba == null) return null;
	const r = rgba[0] / 255;
	const g = rgba[1] / 255;
	const b = rgba[2] / 255;
	const channel = (v) => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
	return .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b);
}
function isFullyTransparent(color) {
	if (color == null) return false;
	const normalized = color.trim().toLowerCase();
	if (normalized === "transparent") return true;
	if (HEX_TRANSPARENT_RE.test(normalized)) return true;
	const alpha = getFunctionalAlpha(normalized);
	return alpha != null && ALPHA_ZERO_RE.test(alpha);
}
function hoverWouldEraseText(hover, bg, fg) {
	if (bg == null || fg == null) return false;
	const hoverL = relativeLuminance(hover);
	const bgL = relativeLuminance(bg);
	const fgL = relativeLuminance(fg);
	if (hoverL == null || bgL == null || fgL == null) return false;
	return Math.abs(hoverL - fgL) < Math.abs(hoverL - bgL);
}
// node_modules/@pierre/diffs/node_modules/@pierre/theming/dist/modules/normalizeThemeColors.js
/**
* normalizeThemeColors is the public front door for reading the colors a
* Shiki/VS Code theme defines. It returns a SAME-SHAPE theme (same top-level
* fields, same `colors` key vocabulary) whose `colors` map has the standard
* fallback chains applied and a few universal repairs done, so every consumer
* reads one resolved set of workbench keys instead of re-deriving the chains.
*
* It does NOT touch syntax/editor token colors or the base fg/bg/type — those
* are owned by Shiki's normalizeTheme upstream, and this function assumes a
* theme that has already passed through it. Do not confuse the two:
* `normalizeTheme` (Shiki) normalizes the whole theme; `normalizeThemeColors`
* (here) only resolves the workbench `colors` map.
*
* What it fills (mechanical fallback, no opinion):
*   - surfaces: editor/sideBar background+foreground, input.background,
*     sideBarSectionHeader.foreground, list.activeSelectionForeground — via the
*     editor→base and sideBar→editor→base precedence.
*   - git status: gitDecoration.{added,modified,deleted}ResourceForeground via
*     the gitDecoration → terminal.ansi* → editorGutter.* chain.
*   - focus ring: list.focusOutline set to the first NON-transparent of
*     [list.focusOutline, focusBorder].
*
* What it repairs (universal correctness, the ceiling of what it adds):
*   - drops list.hoverBackground when it exactly equals the sidebar surface or
*     would land on top of the row text (hoverWouldEraseText) — a hover that
*     erases legibility is broken for any consumer.
*
* What it deliberately leaves alone (consumer presentation opinion):
*   - the selection lookup (list.activeSelectionBackground vs the same-surface
*     swap to list.focusBackground) stays a consumer recipe; the raw keys pass
*     through untouched so a consumer can apply its own choice.
*
* The result is pure, frozen, and WeakMap-memoized per input theme, and the
* function is idempotent: normalizeThemeColors(normalizeThemeColors(t)) yields
* an equal result. That idempotency is what lets it run lazily at read time
* (the default) OR be pre-applied at load time and seeded — without a consumer
* ever getting a different answer.
*
* The fallback chains are small and used only here, so they are inlined rather
* than split into a separate resolver module.
*/
var cache = /* @__PURE__ */ new WeakMap();
function normalizeThemeColors(theme) {
	const cached = cache.get(theme);
	if (cached != null) return cached;
	const originalColors = theme.colors ?? {};
	const colors = { ...originalColors };
	const editorBackground = originalColors["editor.background"] ?? theme.bg;
	const editorForeground = originalColors["editor.foreground"] ?? theme.fg;
	const sidebarBackground = originalColors["sideBar.background"] ?? editorBackground;
	const sidebarForeground = originalColors["sideBar.foreground"] ?? editorForeground;
	fill(colors, "editor.background", editorBackground);
	fill(colors, "editor.foreground", editorForeground);
	fill(colors, "sideBar.background", sidebarBackground);
	fill(colors, "sideBar.foreground", sidebarForeground);
	fill(colors, "input.background", originalColors["input.background"] ?? sidebarBackground);
	fill(colors, "sideBarSectionHeader.foreground", originalColors["sideBarSectionHeader.foreground"] ?? sidebarForeground);
	fill(colors, "list.activeSelectionForeground", originalColors["list.activeSelectionForeground"] ?? sidebarForeground);
	fill(colors, "gitDecoration.addedResourceForeground", firstColor(originalColors["gitDecoration.addedResourceForeground"], originalColors["terminal.ansiGreen"], originalColors["editorGutter.addedBackground"]));
	fill(colors, "gitDecoration.modifiedResourceForeground", firstColor(originalColors["gitDecoration.modifiedResourceForeground"], originalColors["terminal.ansiBlue"], originalColors["editorGutter.modifiedBackground"]));
	fill(colors, "gitDecoration.deletedResourceForeground", firstColor(originalColors["gitDecoration.deletedResourceForeground"], originalColors["terminal.ansiRed"], originalColors["editorGutter.deletedBackground"]));
	const focusRing = (isFullyTransparent(originalColors["list.focusOutline"]) ? void 0 : originalColors["list.focusOutline"]) ?? (isFullyTransparent(originalColors["focusBorder"]) ? void 0 : originalColors["focusBorder"]);
	if (focusRing != null) colors["list.focusOutline"] = focusRing;
	else delete colors["list.focusOutline"];
	const hover = originalColors["list.hoverBackground"];
	if (hover != null && (matchesSurface(hover, sidebarBackground) || hoverWouldEraseText(hover, sidebarBackground, sidebarForeground))) delete colors["list.hoverBackground"];
	const result = Object.freeze({
		...theme,
		colors: Object.freeze(colors)
	});
	cache.set(theme, result);
	return result;
}
function fill(colors, key, value) {
	if (value != null && value !== "") colors[key] = value;
}
function firstColor(...candidates) {
	for (const candidate of candidates) if (candidate != null && candidate !== "") return candidate;
}
function matchesSurface(color, surface) {
	return surface != null && color.toLowerCase() === surface.toLowerCase();
}
// node_modules/@pierre/diffs/dist/utils/getHighlighterThemeStyles.js
function getHighlighterThemeStyles({ theme = DEFAULT_THEMES, highlighter, prefix }) {
	let styles = "";
	if (typeof theme === "string") {
		const themeData = highlighter.getTheme(theme);
		const normalized = getThemeColors(themeData, highlighter);
		styles += `color:${normalized.fg};`;
		styles += `background-color:${normalized.bg};`;
		styles += `${formatCSSVariablePrefix("global")}fg:${normalized.fg};`;
		styles += `${formatCSSVariablePrefix("global")}bg:${normalized.bg};`;
		styles += getGitVariables(themeData, prefix);
		styles += getSearchVariables(themeData);
	} else {
		let themeData = highlighter.getTheme(theme.dark);
		let normalized = getThemeColors(themeData, highlighter);
		styles += `${formatCSSVariablePrefix("global")}dark:${normalized.fg};`;
		styles += `${formatCSSVariablePrefix("global")}dark-bg:${normalized.bg};`;
		styles += getGitVariables(themeData, "dark");
		styles += getSearchVariables(themeData, "dark");
		themeData = highlighter.getTheme(theme.light);
		normalized = getThemeColors(themeData, highlighter);
		styles += `${formatCSSVariablePrefix("global")}light:${normalized.fg};`;
		styles += `${formatCSSVariablePrefix("global")}light-bg:${normalized.bg};`;
		styles += getGitVariables(themeData, "light");
		styles += getSearchVariables(themeData, "light");
	}
	return styles;
}
function getThemeColors(theme, highlighter) {
	if (highlighter.name === "highlights" && theme.zed?.cssVariables === true) {
		const prefix = formatCSSVariablePrefix("token");
		return {
			fg: `var(${prefix}foreground)`,
			bg: `var(${prefix}background)`
		};
	}
	return normalizeThemeColors(theme);
}
function getGitVariables(themeData, modePrefix) {
	modePrefix = modePrefix != null ? `${modePrefix}-` : "";
	let styles = "";
	const additionGreen = themeData.colors?.["gitDecoration.addedResourceForeground"] ?? themeData.colors?.["terminal.ansiGreen"];
	if (additionGreen != null) styles += `${formatCSSVariablePrefix("global")}${modePrefix}addition-color:${additionGreen};`;
	const deletionRed = themeData.colors?.["gitDecoration.deletedResourceForeground"] ?? themeData.colors?.["terminal.ansiRed"];
	if (deletionRed != null) styles += `${formatCSSVariablePrefix("global")}${modePrefix}deletion-color:${deletionRed};`;
	const modifiedBlue = themeData.colors?.["gitDecoration.modifiedResourceForeground"] ?? themeData.colors?.["terminal.ansiBlue"];
	if (modifiedBlue != null) styles += `${formatCSSVariablePrefix("global")}${modePrefix}modified-color:${modifiedBlue};`;
	return styles;
}
function getSearchVariables(themeData, modePrefix) {
	modePrefix = modePrefix != null ? `${modePrefix}-` : "";
	const prefix = formatCSSVariablePrefix("global");
	const colors = themeData.colors;
	let styles = "";
	const matchBackground = colors?.["editor.findMatchHighlightBackground"];
	const matchForeground = colors?.["editor.findMatchHighlightForeground"];
	if (matchBackground != null && matchForeground != null) {
		styles += `${prefix}${modePrefix}bg-search-match-theme:${matchBackground};`;
		styles += `${prefix}${modePrefix}fg-search-match-theme:${matchForeground};`;
	}
	const currentBackground = colors?.["editor.findMatchBackground"];
	const currentForeground = colors?.["editor.findMatchForeground"];
	if (currentBackground != null && currentForeground != null) {
		styles += `${prefix}${modePrefix}bg-search-match-current-theme:${currentBackground};`;
		styles += `${prefix}${modePrefix}fg-search-match-current-theme:${currentForeground};`;
	}
	return styles;
}
// node_modules/@pierre/diffs/dist/utils/getHunkSideBoundaries.js
/** Converts a unified hunk side's start/count into its consumed-file range. */
function getHunkSideStartBoundary(start, count) {
	return start - (count === 0 ? 0 : 1);
}
function getHunkSideEndBoundary(start, count) {
	return getHunkSideStartBoundary(start, count) + count;
}
// node_modules/@pierre/diffs/dist/utils/getLineIndexForDiff.js
function getLineIndexForDiff(fileDiff, lineNumber, side) {
	if (fileDiff == null) return;
	const lastHunk = fileDiff.hunks.at(-1);
	let targetUnifiedIndex;
	let targetSplitIndex;
	hunkIterator: for (const hunk of fileDiff.hunks) {
		const hunkStart = side === "deletions" ? hunk.deletionStart : hunk.additionStart;
		const hunkCount = side === "deletions" ? hunk.deletionCount : hunk.additionCount;
		let currentLineNumber = getHunkSideStartBoundary(hunkStart, hunkCount) + 1;
		let splitIndex = hunk.splitLineStart;
		let unifiedIndex = hunk.unifiedLineStart;
		if (lineNumber < currentLineNumber) {
			const difference = currentLineNumber - lineNumber;
			targetUnifiedIndex = Math.max(unifiedIndex - difference, 0);
			targetSplitIndex = Math.max(splitIndex - difference, 0);
			break hunkIterator;
		}
		if (lineNumber >= currentLineNumber + hunkCount) {
			if (hunk === lastHunk) {
				const difference = lineNumber - (currentLineNumber + hunkCount);
				targetUnifiedIndex = unifiedIndex + hunk.unifiedLineCount + difference;
				targetSplitIndex = splitIndex + hunk.splitLineCount + difference;
				break hunkIterator;
			}
			continue;
		}
		for (const content of hunk.hunkContent) if (content.type === "context") {
			if (lineNumber < currentLineNumber + content.lines) {
				const difference = lineNumber - currentLineNumber;
				targetSplitIndex = splitIndex + difference;
				targetUnifiedIndex = unifiedIndex + difference;
				break hunkIterator;
			} else {
				currentLineNumber += content.lines;
				splitIndex += content.lines;
				unifiedIndex += content.lines;
			}
		} else {
			const sideCount = side === "deletions" ? content.deletions : content.additions;
			if (lineNumber < currentLineNumber + sideCount) {
				const indexDifference = lineNumber - currentLineNumber;
				targetUnifiedIndex = unifiedIndex + (side === "additions" ? content.deletions : 0) + indexDifference;
				targetSplitIndex = splitIndex + indexDifference;
				break hunkIterator;
			} else {
				currentLineNumber += sideCount;
				splitIndex += Math.max(content.deletions, content.additions);
				unifiedIndex += content.deletions + content.additions;
			}
		}
		break hunkIterator;
	}
	if (targetUnifiedIndex == null || targetSplitIndex == null) return;
	return [targetUnifiedIndex, targetSplitIndex];
}
// node_modules/@pierre/diffs/dist/utils/areObjectsEqual.js
function areObjectsEqual(objA, objB, omitKeys) {
	if (objA === objB || objA == null || objB == null) return objA === objB;
	const omitSet = new Set(omitKeys);
	const keysA = Object.keys(objA);
	const keysBSet = new Set(Object.keys(objB));
	for (const key of keysA) {
		keysBSet.delete(key);
		if (omitSet.has(key)) continue;
		if (!(key in objB) || objA[key] !== objB[key]) return false;
	}
	for (const key of Array.from(keysBSet)) if (!omitSet.has(key)) return false;
	return true;
}
// node_modules/@pierre/diffs/dist/i18n/compileMessage.js
var PLURAL_BLOCK = /\{(\w+)\s*,\s*plural\s*,((?:\s*\w+\s*\{[^{}]*\})+)\s*\}/;
var PLURAL_BRANCH = /(\w+)\s*\{([^{}]*)\}/g;
var ARGUMENT = /\{(\w+)\}/g;
var PLURAL_CATEGORIES = /* @__PURE__ */ new Set([
	"zero",
	"one",
	"two",
	"few",
	"many",
	"other"
]);
function isPluralCategory(value) {
	return PLURAL_CATEGORIES.has(value);
}
function readArgument(name, values) {
	const value = values?.[name];
	if (value == null) throw new Error(`i18n: message argument "${name}" was not provided`);
	return value;
}
function compileMessage(template, pluralRules, numberFormat) {
	const plural = PLURAL_BLOCK.exec(template);
	const before = plural == null ? template : template.slice(0, plural.index);
	const after = plural == null ? "" : template.slice(plural.index + plural[0].length);
	if (/[{}]/.test((before + after).replace(ARGUMENT, ""))) throw new Error(`i18n: unsupported syntax in "${template}"`);
	if (plural == null) return (values) => formatArguments(template, values, numberFormat);
	const [, name, branchSource] = plural;
	const branches = /* @__PURE__ */ new Map();
	for (const [, category, text] of branchSource.matchAll(PLURAL_BRANCH)) {
		if (!isPluralCategory(category)) throw new Error(`i18n: unknown plural category "${category}" in "${template}"`);
		if (branches.has(category)) throw new Error(`i18n: duplicate plural category "${category}" in "${template}"`);
		branches.set(category, text);
	}
	const other = branches.get("other");
	if (other == null) throw new Error(`i18n: plural block needs an "other" branch in "${template}"`);
	return (values) => {
		const count = readArgument(name, values);
		if (typeof count !== "number") throw new Error(`i18n: plural argument "${name}" must be a number`);
		const branch = branches.get(pluralRules.select(count)) ?? other;
		return formatArguments(before + branch.replaceAll("#", numberFormat.format(count)) + after, values, numberFormat);
	};
}
function formatArguments(text, values, numberFormat) {
	return text.replace(ARGUMENT, (_match, name) => {
		const value = readArgument(name, values);
		return typeof value === "number" ? numberFormat.format(value) : value;
	});
}
// node_modules/@pierre/diffs/dist/i18n/I18n.js
function isMessageKey(key) {
	return Object.hasOwn(DEFAULT_MESSAGES, key);
}
function resolveMessages(messages) {
	const resolved = { ...DEFAULT_MESSAGES };
	if (messages == null) return resolved;
	for (const [key, value] of Object.entries(messages)) {
		if (!isMessageKey(key)) throw new Error(`i18n: unknown message "${key}"`);
		if (value != null) resolved[key] = value;
	}
	return resolved;
}
function compileMessages(messages, locale, numberFormat) {
	const pluralRules = new Intl.PluralRules(locale);
	const compiledMessages = /* @__PURE__ */ new Map();
	for (const [key, template] of Object.entries(messages)) compiledMessages.set(key, compileMessage(template, pluralRules, numberFormat));
	return compiledMessages;
}
var I18n = class {
	#locale = "en";
	#messages = DEFAULT_MESSAGES;
	#numberFormat = new Intl.NumberFormat("en");
	#compiledMessages = compileMessages(DEFAULT_MESSAGES, "en", this.#numberFormat);
	#subscribers = /* @__PURE__ */ new Set();
	#version = 0;
	get version() {
		return this.#version;
	}
	set({ locale = "en", messages } = {}) {
		const resolved = resolveMessages(messages);
		if (locale === this.#locale && areObjectsEqual(resolved, this.#messages)) return;
		const numberFormat = new Intl.NumberFormat(locale);
		this.#compiledMessages = compileMessages(resolved, locale, numberFormat);
		this.#numberFormat = numberFormat;
		this.#locale = locale;
		this.#messages = resolved;
		this.#version++;
		for (const subscriber of this.#subscribers) subscriber.onMessagesChange();
	}
	t(key, values) {
		const message = this.#compiledMessages.get(key);
		if (message == null) throw new Error(`i18n: unknown message "${key}"`);
		return message(values);
	}
	formatNumber(value) {
		return this.#numberFormat.format(value);
	}
	subscribe(subscriber) {
		this.#subscribers.add(subscriber);
		return () => {
			this.unsubscribe(subscriber);
		};
	}
	unsubscribe(subscriber) {
		this.#subscribers.delete(subscriber);
	}
	/**
	* @internal Drops every subscriber. For test teardowns. Do not call this
	* normally
	*/
	__clearSubscribers() {
		this.#subscribers.clear();
	}
};
var i18n = new I18n();
// node_modules/@pierre/diffs/dist/rows/LineCuts.js
function cutLineLength(text, limit) {
	if (text.length <= limit) return;
	if (text.length - lineBreakLength(text) <= limit) return;
	const last = text.charCodeAt(limit - 1);
	return last >= 55296 && last <= 56319 ? limit - 1 : limit;
}
function lineBreakLength(text) {
	const end = text.length;
	if (text.charCodeAt(end - 1) !== 10) return 0;
	return text.charCodeAt(end - 2) === 13 ? 2 : 1;
}
function copyPrefix(row, target, remaining) {
	for (const child of row.children) {
		if (remaining === 0) break;
		if (child.type === "text") {
			if (child.value.length <= remaining) {
				target.children.push(child);
				remaining -= child.value.length;
			} else {
				target.children.push({
					type: "text",
					value: child.value.slice(0, remaining)
				});
				return 0;
			}
		} else if (child.type === "element") {
			const span = {
				...child,
				children: []
			};
			remaining = copyPrefix(child, span, remaining);
			target.children.push(span);
		}
	}
	return remaining;
}
var LineCuts = class {
	#limit = 1e400;
	#rows = /* @__PURE__ */ new WeakMap();
	#expanded = {
		additions: /* @__PURE__ */ new Set(),
		deletions: /* @__PURE__ */ new Set()
	};
	#hasCutRows = false;
	get expandedLines() {
		return this.#expanded;
	}
	get hasCutRows() {
		return this.#hasCutRows;
	}
	startLayout() {
		this.#hasCutRows = false;
	}
	setLimit(limit) {
		if (limit !== this.#limit) {
			this.#limit = limit;
			this.#rows = /* @__PURE__ */ new WeakMap();
		}
	}
	expand({ additionLineNumber, deletionLineNumber }) {
		const { additions, deletions } = this.#expanded;
		if (additionLineNumber != null) additions.add(additionLineNumber);
		if (deletionLineNumber != null) deletions.add(deletionLineNumber);
	}
	clear() {
		const { additions, deletions } = this.#expanded;
		additions.clear();
		deletions.clear();
	}
	additionRow(base, model, lineIndex, lineNumber, deletionLineNumber) {
		return this.#row(base, model.lineText(lineIndex), "additions", lineNumber, deletionLineNumber);
	}
	deletionRow(base, model, lineIndex, lineNumber, additionLineNumber) {
		return this.#row(base, model.diff.deletionLines[lineIndex] ?? "", "deletions", lineNumber, additionLineNumber);
	}
	#row(base, text, side, lineNumber, altLineNumber) {
		const length = cutLineLength(text, this.#limit);
		if (length == null || this.#expanded[side].has(lineNumber)) return base;
		this.#hasCutRows = true;
		const additionLineNumber = side === "additions" ? lineNumber : altLineNumber;
		const deletionLineNumber = side === "deletions" ? lineNumber : altLineNumber;
		const messagesVersion = i18n.version;
		const cached = this.#rows.get(base);
		if (cached != null && cached.messagesVersion === messagesVersion && cached.additionLineNumber === additionLineNumber && cached.deletionLineNumber === deletionLineNumber) return cached.row;
		const row = {
			...base,
			children: []
		};
		copyPrefix(base, row, length);
		row.children.push({
			type: "element",
			tagName: "button",
			children: [createIconElement({ name: "diffs-icon-ellipsis" })],
			properties: {
				type: "button",
				"data-expand-line": "",
				"data-addition-line-number": additionLineNumber,
				"data-deletion-line-number": deletionLineNumber,
				"aria-label": i18n.t("expandLine")
			}
		});
		this.#rows.set(base, {
			row,
			additionLineNumber,
			deletionLineNumber,
			messagesVersion
		});
		return row;
	}
};
// node_modules/@pierre/diffs/dist/utils/endsWithNewline.js
function endsWithNewline(diff, side) {
	const lines = side === "additions" ? diff.additionLines : diff.deletionLines;
	if (lines.length === 0) return false;
	if (diff.isPartial) {
		const lastHunk = diff.hunks.at(-1);
		return lastHunk != null && !(side === "additions" ? lastHunk.noEOFCRAdditions : lastHunk.noEOFCRDeletions);
	}
	return lines.at(-1)?.endsWith("\n") === true;
}
// node_modules/@pierre/diffs/dist/utils/virtualDiffLayout.js
/** One-based new-file line range covered by a hunk, as `[start, end)`. */
function getHunkAdditionLineRange(hunk) {
	return [getHunkSideStartBoundary(hunk.additionStart, hunk.additionCount) + 1, getHunkSideEndBoundary(hunk.additionStart, hunk.additionCount) + 1];
}
/** One-based old-file line range covered by a hunk, as `[start, end)`. */
function getHunkDeletionLineRange(hunk) {
	return [getHunkSideStartBoundary(hunk.deletionStart, hunk.deletionCount) + 1, getHunkSideEndBoundary(hunk.deletionStart, hunk.deletionCount) + 1];
}
/** One-based line range a hunk covers on one side, as `[start, end)`. */
function getHunkLineRange(hunk, side) {
	return side === "additions" ? getHunkAdditionLineRange(hunk) : getHunkDeletionLineRange(hunk);
}
function growExpandedRegion(region, direction, lineCount) {
	const grown = {
		fromStart: region?.fromStart ?? 0,
		fromEnd: region?.fromEnd ?? 0
	};
	if (direction === "up" || direction === "both") grown.fromStart += lineCount;
	if (direction === "down" || direction === "both") grown.fromEnd += lineCount;
	return grown;
}
function getExpandedRegion({ isPartial, rangeSize, expandedHunks, hunkIndex, collapsedContextThreshold }) {
	const normalizedRangeSize = Math.max(rangeSize, 0);
	if (normalizedRangeSize === 0 || isPartial) return {
		fromStart: 0,
		fromEnd: 0,
		rangeSize: normalizedRangeSize,
		collapsedLines: normalizedRangeSize,
		renderAll: false
	};
	if (expandedHunks === true || normalizedRangeSize <= collapsedContextThreshold) return {
		fromStart: normalizedRangeSize,
		fromEnd: 0,
		rangeSize: normalizedRangeSize,
		collapsedLines: 0,
		renderAll: true
	};
	const region = expandedHunks?.get(hunkIndex);
	const fromStart = Math.min(Math.max(region?.fromStart ?? 0, 0), normalizedRangeSize);
	const fromEnd = Math.min(Math.max(region?.fromEnd ?? 0, 0), normalizedRangeSize);
	const expandedCount = fromStart + fromEnd;
	const renderAll = expandedCount >= normalizedRangeSize;
	return {
		fromStart: renderAll ? normalizedRangeSize : fromStart,
		fromEnd: renderAll ? 0 : fromEnd,
		rangeSize: normalizedRangeSize,
		collapsedLines: Math.max(normalizedRangeSize - expandedCount, 0),
		renderAll
	};
}
function getTrailingContextRangeSize({ fileDiff, errorPrefix }) {
	const lastHunk = fileDiff.hunks[fileDiff.hunks.length - 1];
	if (lastHunk == null || fileDiff.isPartial || fileDiff.additionLines.length === 0 || fileDiff.deletionLines.length === 0) return 0;
	const additionRemaining = fileDiff.additionLines.length - getHunkSideEndBoundary(lastHunk.additionStart, lastHunk.additionCount);
	const deletionRemaining = fileDiff.deletionLines.length - getHunkSideEndBoundary(lastHunk.deletionStart, lastHunk.deletionCount);
	if (additionRemaining <= 0 && deletionRemaining <= 0) return 0;
	if (additionRemaining !== deletionRemaining) throw new Error(`${errorPrefix}: trailing context mismatch (additions=${additionRemaining}, deletions=${deletionRemaining}) for ${fileDiff.name}`);
	return Math.min(additionRemaining, deletionRemaining);
}
function getTrailingExpandedRegion({ fileDiff, hunkIndex, expandedHunks, collapsedContextThreshold, errorPrefix }) {
	if (hunkIndex !== fileDiff.hunks.length - 1) return;
	const trailingRangeSize = getTrailingContextRangeSize({
		fileDiff,
		errorPrefix
	});
	if (trailingRangeSize <= 0) return;
	if (expandedHunks === true || trailingRangeSize <= collapsedContextThreshold) return {
		fromStart: trailingRangeSize,
		fromEnd: 0,
		rangeSize: trailingRangeSize,
		collapsedLines: 0,
		renderAll: true
	};
	const region = expandedHunks?.get(fileDiff.hunks.length);
	const fromStart = Math.min(Math.max(region?.fromStart ?? 0, 0), trailingRangeSize);
	return {
		fromStart,
		fromEnd: 0,
		rangeSize: trailingRangeSize,
		collapsedLines: trailingRangeSize - fromStart,
		renderAll: fromStart >= trailingRangeSize
	};
}
/**
* Whether a one-based line of one side is hidden inside collapsed unchanged
* context under the given expansion state, so it has no row. False for every
* other line, including lines outside the diff's modeled range, which leaves
* callers their existing missing-row handling. Computed from the same inputs
* as `DiffRowCursor` so layout math and this check cannot diverge.
*/
function isDiffLineInCollapsedContext({ fileDiff, lineNumber, side, expandedHunks, collapsedContextThreshold }) {
	if (expandedHunks === true || fileDiff.isPartial) return false;
	for (const [hunkIndex, hunk] of fileDiff.hunks.entries()) {
		const [hunkStart, hunkEnd] = getHunkLineRange(hunk, side);
		if (lineNumber < hunkStart) {
			const region = getExpandedRegion({
				isPartial: fileDiff.isPartial,
				rangeSize: hunk.collapsedBefore,
				expandedHunks,
				hunkIndex,
				collapsedContextThreshold
			});
			const gapStart = hunkStart - region.rangeSize;
			return !region.renderAll && lineNumber >= gapStart + region.fromStart && lineNumber < hunkStart - region.fromEnd;
		}
		if (lineNumber < hunkEnd) return false;
	}
	const trailingRegion = getTrailingExpandedRegion({
		fileDiff,
		hunkIndex: fileDiff.hunks.length - 1,
		expandedHunks,
		collapsedContextThreshold,
		errorPrefix: "isDiffLineInCollapsedContext"
	});
	if (trailingRegion == null || trailingRegion.renderAll) return false;
	const [, trailingStart] = getHunkLineRange(fileDiff.hunks[fileDiff.hunks.length - 1], side);
	return lineNumber >= trailingStart + trailingRegion.fromStart && lineNumber < trailingStart + trailingRegion.rangeSize;
}
/**
* The nearest renderable new-file line at or beyond `lineNumber` in the
* given direction (one-based), or undefined when every line that way is
* hidden inside collapsed regions. Sequential caret motion uses this to skip
* over collapsed regions like code folds; it walks the hunk metadata once
* instead of probing line by line across a gap.
*/
function getNearestRenderableAdditionLine({ fileDiff, lineNumber, direction, expandedHunks, collapsedContextThreshold }) {
	if (expandedHunks === true || fileDiff.isPartial) return lineNumber;
	const ranges = [];
	let modeledEnd = 1;
	for (const [hunkIndex, hunk] of fileDiff.hunks.entries()) {
		const [hunkStart, hunkEnd] = getHunkAdditionLineRange(hunk);
		const region = getExpandedRegion({
			isPartial: fileDiff.isPartial,
			rangeSize: hunk.collapsedBefore,
			expandedHunks,
			hunkIndex,
			collapsedContextThreshold
		});
		const gapStart = hunkStart - region.rangeSize;
		if (region.renderAll) ranges.push([gapStart, hunkStart]);
		else {
			if (region.fromStart > 0) ranges.push([gapStart, gapStart + region.fromStart]);
			if (region.fromEnd > 0) ranges.push([hunkStart - region.fromEnd, hunkStart]);
		}
		ranges.push([hunkStart, hunkEnd]);
		modeledEnd = hunkEnd;
	}
	const trailingRegion = getTrailingExpandedRegion({
		fileDiff,
		hunkIndex: fileDiff.hunks.length - 1,
		expandedHunks,
		collapsedContextThreshold,
		errorPrefix: "getNearestRenderableAdditionLine"
	});
	if (trailingRegion != null) {
		const trailingStart = modeledEnd;
		modeledEnd = trailingStart + trailingRegion.rangeSize;
		if (trailingRegion.renderAll) ranges.push([trailingStart, modeledEnd]);
		else if (trailingRegion.fromStart > 0) ranges.push([trailingStart, trailingStart + trailingRegion.fromStart]);
	}
	if (lineNumber >= modeledEnd) return lineNumber;
	if (direction === "down") {
		for (const [start, end] of ranges) if (end > lineNumber) return Math.max(start, lineNumber);
		return;
	}
	for (let index = ranges.length - 1; index >= 0; index--) {
		const [start, end] = ranges[index];
		if (start <= lineNumber) return Math.min(end - 1, lineNumber);
	}
}
// node_modules/@pierre/diffs/dist/utils/DiffRowCursor.js
function throwMissingSide(side) {
	throw new Error(`DiffRowCursor: row has no ${side} line`);
}
var ENTER_HUNK = 0;
var LEADING_START = 1;
var LEADING_END = 2;
var CONTENT = 3;
var CHANGE_REST = 4;
var TRAILING = 5;
var TRAILING_NEWLINE = 6;
var DONE = 7;
var DiffRowCursor = class {
	diff;
	diffStyle;
	expandedHunks;
	collapsedContextThreshold;
	includeTrailingNewline;
	startingLine;
	windowEnd;
	unifiedCount = 0;
	splitCount = 0;
	rowType = "context";
	rowHunkIndex = 0;
	rowHunk = void 0;
	rowHasDeletion = false;
	rowHasAddition = false;
	index = -1;
	end = 0;
	secondStretchFirst = 0;
	secondStretchEnd = 0;
	deletionIndexStart = 0;
	deletionNumberStart = 0;
	deletionUnifiedStart = 0;
	additionIndexStart = 0;
	additionNumberStart = 0;
	additionUnifiedStart = 0;
	splitStart = 0;
	firstRowCollapsedBefore = 0;
	collapsedAfterValue = 0;
	collapsedAfterRow = -1;
	deletionNoEOFCRRow = -1;
	additionNoEOFCRRow = -1;
	part = ENTER_HUNK;
	walkHunkIndex = 0;
	walkHunk = void 0;
	contentIndex = 0;
	pendingCollapsed = 0;
	leadingStartRows = 0;
	leadingEndRows = 0;
	leadingRangeSize = 0;
	trailingRows = -1;
	trailingCollapsed = 0;
	unifiedAt = 0;
	splitAt = 0;
	deletionIndexAt = 0;
	additionIndexAt = 0;
	deletionNumberAt = 0;
	additionNumberAt = 0;
	collapsedAfterAt = -1;
	constructor({ diff, diffStyle, startingLine = 0, totalLines = 1e400, expandedHunks, collapsedContextThreshold = 1, includeTrailingNewline = false }) {
		this.diff = diff;
		this.diffStyle = diffStyle;
		this.startingLine = startingLine;
		this.windowEnd = startingLine + totalLines;
		this.expandedHunks = expandedHunks;
		this.collapsedContextThreshold = collapsedContextThreshold;
		this.includeTrailingNewline = includeTrailingNewline;
		if (totalLines === 0) this.part = DONE;
		else if (startingLine > 0) this.findStartingHunk();
	}
	next() {
		const { index, end } = this;
		const next = index + 1;
		if (next < end) {
			this.index = next;
			return true;
		}
		return this.nextRun();
	}
	get type() {
		return this.rowType;
	}
	get hunkIndex() {
		return this.rowHunkIndex;
	}
	get hunk() {
		return this.rowHunk;
	}
	get hasDeletion() {
		return this.rowHasDeletion;
	}
	get hasAddition() {
		return this.rowHasAddition;
	}
	get deletionLineIndex() {
		const { rowHasDeletion, deletionIndexStart, index } = this;
		if (!rowHasDeletion) throwMissingSide("deletion");
		return deletionIndexStart + index;
	}
	get deletionLineNumber() {
		const { rowHasDeletion, deletionNumberStart, index } = this;
		if (!rowHasDeletion) throwMissingSide("deletion");
		return deletionNumberStart + index;
	}
	get deletionUnifiedLineIndex() {
		const { rowHasDeletion, deletionUnifiedStart, index } = this;
		if (!rowHasDeletion) throwMissingSide("deletion");
		return deletionUnifiedStart + index;
	}
	get deletionNoEOFCR() {
		const { rowHasDeletion, deletionNoEOFCRRow, index } = this;
		if (!rowHasDeletion) throwMissingSide("deletion");
		return index === deletionNoEOFCRRow;
	}
	get additionLineIndex() {
		const { rowHasAddition, additionIndexStart, index } = this;
		if (!rowHasAddition) throwMissingSide("addition");
		return additionIndexStart + index;
	}
	get additionLineNumber() {
		const { rowHasAddition, additionNumberStart, index } = this;
		if (!rowHasAddition) throwMissingSide("addition");
		return additionNumberStart + index;
	}
	get additionUnifiedLineIndex() {
		const { rowHasAddition, additionUnifiedStart, index } = this;
		if (!rowHasAddition) throwMissingSide("addition");
		return additionUnifiedStart + index;
	}
	get additionNoEOFCR() {
		const { rowHasAddition, additionNoEOFCRRow, index } = this;
		if (!rowHasAddition) throwMissingSide("addition");
		return index === additionNoEOFCRRow;
	}
	get unifiedLineIndex() {
		const { rowHasAddition, additionUnifiedStart, deletionUnifiedStart, index } = this;
		return (rowHasAddition ? additionUnifiedStart : deletionUnifiedStart) + index;
	}
	get splitLineIndex() {
		const { splitStart, index } = this;
		return splitStart + index;
	}
	get collapsedBefore() {
		const { index, firstRowCollapsedBefore } = this;
		return index === 0 ? firstRowCollapsedBefore : 0;
	}
	get collapsedAfter() {
		const { index, collapsedAfterRow, collapsedAfterValue } = this;
		return index === collapsedAfterRow ? collapsedAfterValue : 0;
	}
	findStartingHunk() {
		const { diff, diffStyle, startingLine } = this;
		const lastHunkIndex = diff.hunks.length - 1;
		let hunkIndex = 0;
		for (const hunk of diff.hunks) {
			const leading = this.getLeadingRegion(hunk, hunkIndex);
			let contextRows = leading.fromStart + leading.fromEnd;
			if (hunkIndex === lastHunkIndex) {
				const trailing = this.getTrailingRegion();
				contextRows += (trailing?.fromStart ?? 0) + (trailing?.fromEnd ?? 0);
				if (this.hasTrailingNewlineRow(trailing?.collapsedLines ?? 0)) contextRows++;
			}
			const unifiedRows = contextRows + hunk.unifiedLineCount;
			const splitRows = contextRows + hunk.splitLineCount;
			const { unifiedCount, splitCount } = this;
			if ((diffStyle !== "split" ? unifiedCount + unifiedRows : splitCount + splitRows) > startingLine) break;
			this.unifiedCount += unifiedRows;
			this.splitCount += splitRows;
			hunkIndex++;
		}
		this.walkHunkIndex = hunkIndex;
	}
	getLeadingRegion(hunk, hunkIndex) {
		const { diff, expandedHunks, collapsedContextThreshold } = this;
		return getExpandedRegion({
			isPartial: diff.isPartial,
			rangeSize: hunk.collapsedBefore,
			expandedHunks,
			hunkIndex,
			collapsedContextThreshold
		});
	}
	getTrailingRegion() {
		const { diff, expandedHunks, collapsedContextThreshold } = this;
		return getTrailingExpandedRegion({
			fileDiff: diff,
			hunkIndex: diff.hunks.length - 1,
			expandedHunks,
			collapsedContextThreshold,
			errorPrefix: "DiffRowCursor"
		});
	}
	hasTrailingNewlineRow(trailingCollapsed) {
		const { diff, includeTrailingNewline } = this;
		return includeTrailingNewline && trailingCollapsed === 0 && endsWithNewline(diff, "additions");
	}
	clipRun(count, unifiedStart, splitStart, unifiedAdditionStart) {
		const { diffStyle, startingLine, windowEnd } = this;
		if (startingLine === 0 && windowEnd === 1e400) {
			this.index = 0;
			this.end = count;
			return count > 0;
		}
		if (diffStyle !== "both") {
			const start = diffStyle === "unified" ? unifiedStart : splitStart;
			this.index = Math.max(0, startingLine - start);
			this.end = Math.min(count, windowEnd - start);
			return this.index < this.end;
		}
		let first = Math.max(0, startingLine - unifiedStart);
		let end = Math.min(count, windowEnd - unifiedStart);
		const splitFirst = Math.max(0, startingLine - splitStart);
		const splitEnd = Math.min(count, windowEnd - splitStart);
		let secondFirst = 0;
		let secondEnd = 0;
		if (splitFirst < splitEnd) {
			if (first < end) {
				if (splitFirst <= end) end = Math.max(end, splitEnd);
				else {
					secondFirst = splitFirst;
					secondEnd = splitEnd;
				}
			} else {
				first = splitFirst;
				end = splitEnd;
			}
		}
		if (unifiedAdditionStart != null) {
			const additionFirst = Math.max(0, startingLine - unifiedAdditionStart);
			const additionEnd = Math.min(count, windowEnd - unifiedAdditionStart);
			if (additionFirst < additionEnd) {
				if (first < end) {
					if (additionEnd >= first) first = additionFirst;
					else {
						secondFirst = first;
						secondEnd = end;
						first = additionFirst;
						end = additionEnd;
					}
				} else {
					first = additionFirst;
					end = additionEnd;
				}
			}
		}
		if (first >= end) return false;
		this.index = first;
		this.end = end;
		if (secondFirst < secondEnd) {
			this.secondStretchFirst = secondFirst;
			this.secondStretchEnd = secondEnd;
		}
		return true;
	}
	isPastWindow() {
		const { diffStyle, unifiedCount, splitCount, windowEnd } = this;
		return diffStyle === "unified" ? unifiedCount >= windowEnd : diffStyle === "split" ? splitCount >= windowEnd : unifiedCount >= windowEnd && splitCount >= windowEnd;
	}
	nextRun() {
		const { diff, secondStretchFirst, secondStretchEnd } = this;
		if (secondStretchFirst < secondStretchEnd) {
			this.index = secondStretchFirst;
			this.end = secondStretchEnd;
			this.secondStretchFirst = 0;
			this.secondStretchEnd = 0;
			return true;
		}
		for (;;) {
			if (this.part === DONE || this.isPastWindow()) {
				this.part = DONE;
				return false;
			}
			switch (this.part) {
				case ENTER_HUNK: {
					const hunk = diff.hunks[this.walkHunkIndex];
					if (hunk == null) {
						this.part = DONE;
						return false;
					}
					this.enterHunk(hunk);
					this.part = LEADING_START;
					break;
				}
				case LEADING_START:
					this.part = LEADING_END;
					if (this.leadingStartRows > 0 && this.startExpandedRun(this.leadingStartRows, this.leadingRangeSize, 0)) return true;
					break;
				case LEADING_END:
					this.part = CONTENT;
					if (this.leadingEndRows > 0 && this.startExpandedRun(this.leadingEndRows, this.leadingEndRows, this.takePendingCollapsed())) return true;
					if (this.startingLine > 0) this.skipBlocksBeforeWindow();
					break;
				case CONTENT: {
					const { walkHunk: hunk } = this;
					if (hunk == null) throw new Error("DiffRowCursor: missing hunk");
					const content = hunk.hunkContent[this.contentIndex];
					if (content == null) {
						this.part = TRAILING;
						break;
					}
					const isLast = this.contentIndex === hunk.hunkContent.length - 1;
					if (content.type === "context") {
						this.contentIndex++;
						if (this.startContextRun(hunk, content, isLast)) return true;
						break;
					}
					this.part = CHANGE_REST;
					if (this.startChangeRun(hunk, content, isLast, false)) return true;
					break;
				}
				case CHANGE_REST: {
					const { walkHunk: hunk } = this;
					if (hunk == null) throw new Error("DiffRowCursor: missing hunk");
					const content = hunk.hunkContent[this.contentIndex];
					if (content == null || content.type !== "change") throw new Error("DiffRowCursor: missing change content");
					const isLast = this.contentIndex === hunk.hunkContent.length - 1;
					this.part = CONTENT;
					this.contentIndex++;
					const started = this.startChangeRun(hunk, content, isLast, true);
					const { deletions, additions } = content;
					this.unifiedCount += deletions + additions;
					this.splitCount += Math.max(deletions, additions);
					this.unifiedAt += deletions + additions;
					this.splitAt += Math.max(deletions, additions);
					this.deletionIndexAt += deletions;
					this.additionIndexAt += additions;
					this.deletionNumberAt += deletions;
					this.additionNumberAt += additions;
					if (started) return true;
					break;
				}
				case TRAILING:
					this.part = TRAILING_NEWLINE;
					if (this.trailingRows > 0 && this.startTrailingRun()) return true;
					break;
				case TRAILING_NEWLINE: {
					const isLastHunk = this.walkHunkIndex === diff.hunks.length - 1;
					this.walkHunkIndex++;
					this.part = ENTER_HUNK;
					if (isLastHunk && this.hasTrailingNewlineRow(this.trailingCollapsed) && this.startTrailingNewlineRun()) return true;
					break;
				}
			}
		}
	}
	skipBlocksBeforeWindow() {
		const { walkHunk, diffStyle, startingLine, unifiedCount } = this;
		if (walkHunk == null) throw new Error("DiffRowCursor: missing hunk");
		while (this.contentIndex < walkHunk.hunkContent.length) {
			const content = walkHunk.hunkContent[this.contentIndex];
			const deletions = content.type === "context" ? content.lines : content.deletions;
			const additions = content.type === "context" ? content.lines : content.additions;
			const unifiedRows = content.type === "context" ? content.lines : deletions + additions;
			const splitRows = Math.max(deletions, additions);
			const { unifiedCount, splitCount } = this;
			if ((diffStyle === "split" ? splitCount + splitRows : unifiedCount + unifiedRows) > startingLine) break;
			this.unifiedCount += unifiedRows;
			this.splitCount += splitRows;
			this.unifiedAt += unifiedRows;
			this.splitAt += splitRows;
			this.deletionIndexAt += deletions;
			this.additionIndexAt += additions;
			this.deletionNumberAt += deletions;
			this.additionNumberAt += additions;
			this.contentIndex++;
		}
		if (this.unifiedCount > unifiedCount) this.pendingCollapsed = 0;
	}
	enterHunk(hunk) {
		const { diff, diffStyle, walkHunkIndex } = this;
		const deletionBoundary = getHunkSideStartBoundary(hunk.deletionStart, hunk.deletionCount);
		const additionBoundary = getHunkSideStartBoundary(hunk.additionStart, hunk.additionCount);
		const leading = this.getLeadingRegion(hunk, walkHunkIndex);
		const trailing = walkHunkIndex === diff.hunks.length - 1 ? this.getTrailingRegion() : void 0;
		this.walkHunk = hunk;
		this.contentIndex = 0;
		this.leadingStartRows = leading.fromStart;
		this.leadingEndRows = leading.fromEnd;
		this.leadingRangeSize = leading.rangeSize;
		this.pendingCollapsed = leading.collapsedLines;
		this.trailingRows = trailing != null ? trailing.fromStart + trailing.fromEnd : -1;
		this.trailingCollapsed = trailing?.collapsedLines ?? 0;
		this.unifiedAt = hunk.unifiedLineStart;
		this.splitAt = hunk.splitLineStart;
		this.deletionIndexAt = !diff.isPartial && hunk.deletionCount === 0 ? deletionBoundary : hunk.deletionLineIndex;
		this.additionIndexAt = !diff.isPartial && hunk.additionCount === 0 ? additionBoundary : hunk.additionLineIndex;
		this.deletionNumberAt = deletionBoundary + 1;
		this.additionNumberAt = additionBoundary + 1;
		this.collapsedAfterAt = trailing != null && trailing.collapsedLines > 0 && trailing.fromStart + trailing.fromEnd === 0 ? diffStyle === "unified" ? hunk.unifiedLineStart + hunk.unifiedLineCount - 1 : hunk.splitLineStart + hunk.splitLineCount - 1 : -1;
	}
	takePendingCollapsed() {
		const { pendingCollapsed } = this;
		this.pendingCollapsed = 0;
		return pendingCollapsed;
	}
	startExpandedRun(count, back, collapsedBefore) {
		const { unifiedCount, splitCount, walkHunkIndex, walkHunk, deletionIndexAt, deletionNumberAt, additionIndexAt, additionNumberAt, unifiedAt, splitAt } = this;
		this.rowType = "context-expanded";
		this.rowHunkIndex = walkHunkIndex;
		this.rowHunk = walkHunk;
		this.rowHasDeletion = true;
		this.rowHasAddition = true;
		this.deletionIndexStart = deletionIndexAt - back;
		this.deletionNumberStart = deletionNumberAt - back;
		this.deletionUnifiedStart = unifiedAt - back;
		this.additionIndexStart = additionIndexAt - back;
		this.additionNumberStart = additionNumberAt - back;
		this.additionUnifiedStart = unifiedAt - back;
		this.splitStart = splitAt - back;
		this.firstRowCollapsedBefore = collapsedBefore;
		this.collapsedAfterRow = -1;
		this.deletionNoEOFCRRow = -1;
		this.additionNoEOFCRRow = -1;
		this.unifiedCount += count;
		this.splitCount += count;
		return this.clipRun(count, unifiedCount, splitCount);
	}
	startContextRun(hunk, content, isLast) {
		const { lines } = content;
		const { diffStyle, unifiedCount, splitCount, walkHunkIndex, deletionIndexAt, deletionNumberAt, additionIndexAt, additionNumberAt, unifiedAt, splitAt } = this;
		const started = lines > 0;
		if (started) {
			this.rowType = "context";
			this.rowHunkIndex = walkHunkIndex;
			this.rowHunk = hunk;
			this.rowHasDeletion = true;
			this.rowHasAddition = true;
			this.deletionIndexStart = deletionIndexAt;
			this.deletionNumberStart = deletionNumberAt;
			this.deletionUnifiedStart = unifiedAt;
			this.additionIndexStart = additionIndexAt;
			this.additionNumberStart = additionNumberAt;
			this.additionUnifiedStart = unifiedAt;
			this.splitStart = splitAt;
			this.firstRowCollapsedBefore = this.takePendingCollapsed();
			this.setCollapsedAfterRow(diffStyle === "unified" ? unifiedAt : splitAt);
			this.deletionNoEOFCRRow = isLast && hunk.noEOFCRDeletions ? lines - 1 : -1;
			this.additionNoEOFCRRow = isLast && hunk.noEOFCRAdditions ? lines - 1 : -1;
		}
		this.unifiedCount += lines;
		this.splitCount += lines;
		this.unifiedAt += lines;
		this.splitAt += lines;
		this.deletionIndexAt += lines;
		this.additionIndexAt += lines;
		this.deletionNumberAt += lines;
		this.additionNumberAt += lines;
		return started && this.clipRun(lines, unifiedCount, splitCount);
	}
	startChangeRun(hunk, content, isLast, rest) {
		const { deletions, additions } = content;
		const { diffStyle, unifiedCount, splitCount, walkHunkIndex, deletionIndexAt, deletionNumberAt, additionIndexAt, additionNumberAt, unifiedAt, splitAt } = this;
		const unified = diffStyle === "unified";
		const paired = Math.min(deletions, additions);
		const skipped = unified ? rest ? deletions : 0 : rest ? paired : 0;
		const count = unified ? rest ? additions : deletions : rest ? Math.max(deletions, additions) - paired : paired;
		if (count <= 0) return false;
		const hasDeletion = unified ? !rest : !rest || deletions > additions;
		const hasAddition = unified ? rest : !rest || additions > deletions;
		this.rowType = "change";
		this.rowHunkIndex = walkHunkIndex;
		this.rowHunk = hunk;
		this.rowHasDeletion = hasDeletion;
		this.rowHasAddition = hasAddition;
		const sideOffset = unified ? 0 : skipped;
		this.deletionIndexStart = deletionIndexAt + sideOffset;
		this.deletionNumberStart = deletionNumberAt + sideOffset;
		this.deletionUnifiedStart = unifiedAt + sideOffset;
		this.additionIndexStart = additionIndexAt + sideOffset;
		this.additionNumberStart = additionNumberAt + sideOffset;
		this.additionUnifiedStart = unifiedAt + deletions + sideOffset;
		this.splitStart = splitAt + sideOffset;
		this.firstRowCollapsedBefore = this.takePendingCollapsed();
		this.setCollapsedAfterRow(unified ? unifiedAt + skipped : splitAt + skipped);
		const endsBlock = unified || rest || deletions === additions;
		this.deletionNoEOFCRRow = isLast && hasDeletion && endsBlock && hunk.noEOFCRDeletions ? count - 1 : -1;
		this.additionNoEOFCRRow = isLast && hasAddition && endsBlock && hunk.noEOFCRAdditions ? count - 1 : -1;
		const unifiedDeletionStart = unifiedCount + skipped;
		const unifiedAdditionStart = unifiedCount + deletions + sideOffset;
		return this.clipRun(count, hasDeletion ? unifiedDeletionStart : unifiedAdditionStart, splitCount + skipped, hasDeletion && hasAddition ? unifiedAdditionStart : void 0);
	}
	startTrailingRun() {
		const { diff, trailingRows: count, trailingCollapsed, unifiedCount, splitCount, deletionIndexAt, deletionNumberAt, additionIndexAt, additionNumberAt, unifiedAt, splitAt } = this;
		this.rowType = "context-expanded";
		this.rowHunkIndex = diff.hunks.length;
		this.rowHunk = void 0;
		this.rowHasDeletion = true;
		this.rowHasAddition = true;
		this.deletionIndexStart = deletionIndexAt;
		this.deletionNumberStart = deletionNumberAt;
		this.deletionUnifiedStart = unifiedAt;
		this.additionIndexStart = additionIndexAt;
		this.additionNumberStart = additionNumberAt;
		this.additionUnifiedStart = unifiedAt;
		this.splitStart = splitAt;
		this.firstRowCollapsedBefore = 0;
		this.collapsedAfterValue = trailingCollapsed;
		this.collapsedAfterRow = count - 1;
		this.deletionNoEOFCRRow = -1;
		this.additionNoEOFCRRow = -1;
		this.unifiedCount += count;
		this.splitCount += count;
		return this.clipRun(count, unifiedCount, splitCount);
	}
	startTrailingNewlineRun() {
		const { diff, trailingRows, unifiedCount, splitCount, deletionIndexAt, deletionNumberAt, additionIndexAt, additionNumberAt, unifiedAt, splitAt } = this;
		const offset = Math.max(trailingRows, 0);
		const context = endsWithNewline(diff, "deletions");
		const additionLineIndex = additionIndexAt + offset;
		const deletionLineIndex = deletionIndexAt + offset;
		this.rowType = context ? "context" : "change";
		this.rowHunkIndex = diff.hunks.length;
		this.rowHunk = void 0;
		this.rowHasDeletion = context;
		this.rowHasAddition = true;
		this.deletionIndexStart = deletionLineIndex;
		this.deletionNumberStart = deletionNumberAt + offset;
		this.deletionUnifiedStart = unifiedAt + offset;
		this.additionIndexStart = additionLineIndex;
		this.additionNumberStart = additionNumberAt + offset;
		this.additionUnifiedStart = unifiedAt + offset;
		this.splitStart = splitAt + offset;
		this.firstRowCollapsedBefore = 0;
		this.collapsedAfterRow = -1;
		this.deletionNoEOFCRRow = -1;
		this.additionNoEOFCRRow = -1;
		this.unifiedCount++;
		this.splitCount++;
		return this.clipRun(1, unifiedCount, splitCount);
	}
	setCollapsedAfterRow(runStart) {
		const { collapsedAfterAt, trailingCollapsed } = this;
		if (collapsedAfterAt === -1) {
			this.collapsedAfterRow = -1;
			return;
		}
		this.collapsedAfterValue = trailingCollapsed;
		this.collapsedAfterRow = collapsedAfterAt - runStart;
	}
};
// node_modules/@pierre/diffs/dist/utils/createUnsafeCSSStyleNode.js
function createUnsafeCSSStyleNode() {
	const node = document.createElement("style");
	node.setAttribute(UNSAFE_CSS_ATTRIBUTE, "");
	return node;
}
// node_modules/@pierre/diffs/dist/utils/areThemesEqual.js
function areThemesEqual(themeA, themeB) {
	if (themeA == null || themeB == null || typeof themeA === "string" || typeof themeB === "string") return themeA === themeB;
	return themeA.dark === themeB.dark && themeA.light === themeB.light;
}
// node_modules/@pierre/diffs/dist/utils/areSelectionsEqual.js
function areSelectionsEqual(selectionA, selectionB) {
	return selectionA?.start === selectionB?.start && selectionA?.end === selectionB?.end && selectionA?.side === selectionB?.side && selectionA?.endSide === selectionB?.endSide;
}
// node_modules/@pierre/diffs/dist/utils/lineEndings.js
/** The line ending a file uses, read from its first line break. */
function lineEndingOf(text) {
	const first = /\r\n|\r|\n/.exec(text)?.[0];
	return first === "\r\n" || first === "\r" ? first : "\n";
}
/** `text` with every line break rewritten to the one its first line uses. */
function uniformLineEndings(text) {
	if (!text.includes("\r")) return text;
	const eol = lineEndingOf(text);
	return text.replace(/\r\n|\r|\n/g, eol);
}
// node_modules/@pierre/diffs/dist/dom/CodeColumns.js
/**
* The code columns a component renders, by role, and their horizontal scroll
* offsets. The offsets are kept from the columns' scroll events, so reading
* them never touches the DOM. The columns scroll together, but a narrower
* column clamps lower, so the widest one's offset is the component's.
*/
var CodeColumns = class {
	#elements = /* @__PURE__ */ new Map();
	#scrollLefts = /* @__PURE__ */ new Map();
	get(role) {
		return this.#elements.get(role);
	}
	/**
	* Installs a role's column, moving the scroll listener from the column it
	* replaces. A column already on screen is read once; a new one starts at
	* zero.
	*/
	set(role, column) {
		const previous = this.#elements.get(role);
		if (previous === column) return;
		if (previous != null) {
			previous.removeEventListener("scroll", this.#handleScroll);
			this.#scrollLefts.delete(previous);
			this.#elements.delete(role);
		}
		if (column != null) {
			column.addEventListener("scroll", this.#handleScroll, { passive: true });
			this.#scrollLefts.set(column, column.isConnected ? column.scrollLeft : 0);
			this.#elements.set(role, column);
		}
	}
	/** Forgets every column and stops listening to it. */
	cleanUp() {
		for (const role of [...this.#elements.keys()]) this.set(role, void 0);
	}
	/** The widest column's horizontal scroll offset. */
	get scrollLeft() {
		let scrollLeft = 0;
		for (const columnScrollLeft of this.#scrollLefts.values()) scrollLeft = Math.max(scrollLeft, columnScrollLeft);
		return scrollLeft;
	}
	/**
	* Scrolls every column to `position` and keeps where each one landed: a
	* column clamps a position past its content, and no scroll event follows
	* when it did not move.
	*/
	setScrollLeft(position) {
		for (const column of this.#scrollLefts.keys()) {
			column.scrollLeft = position;
			this.#scrollLefts.set(column, column.scrollLeft);
		}
	}
	#handleScroll = (event) => {
		const { currentTarget } = event;
		if (currentTarget instanceof HTMLElement) this.#scrollLefts.set(currentTarget, currentTarget.scrollLeft);
	};
};
// node_modules/@pierre/diffs/dist/dom/ColumnReconciler.js
/**
* Keeps a code column's gutter and content children in step with a list of
* row specs, by key. The first paint writes one string per column. After
* that, a reconcile walks the specs once against the children: rows whose
* key is gone are removed, missing rows are inserted (contiguous runs as one
* string), rows that moved are moved, and rows whose spec changed have their
* attributes and children rewritten. A row whose gutter and content cells
* are the same objects as last time is not touched, so the layout's
* memoization decides the cost. A change that moved no row skips the walk
* and patches the rows it touched by key.
*/
var ColumnReconciler = class {
	#gutter;
	#content;
	#rows = /* @__PURE__ */ new Map();
	#keys = /* @__PURE__ */ new WeakMap();
	#unindexed;
	#hasRows = false;
	constructor(gutter, content) {
		this.#gutter = gutter;
		this.#content = content;
	}
	/** Writes every row with one string per column. */
	replaceAll(specs) {
		this.#gutter.innerHTML = hastToHtml(specs.map((spec) => spec.gutter));
		this.#content.innerHTML = hastToHtml(specs.map((spec) => spec.content));
		this.#rows.clear();
		this.#unindexed = {
			specs,
			trusted: true
		};
		this.#hasRows = true;
	}
	/**
	* Takes the rows already in the columns, such as server-rendered markup,
	* as the rows for `specs`, matched by position. Their contents are not
	* trusted, so the next reconcile rewrites them. Returns false, and changes
	* nothing, when the row counts do not match.
	*/
	adopt(specs) {
		if (this.#content.childElementCount !== specs.length || this.#gutter.childElementCount !== specs.length) return false;
		this.#rows.clear();
		this.#unindexed = {
			specs,
			trusted: false
		};
		this.#hasRows = true;
		return true;
	}
	/** The elements of the row with this key, if it is on screen. */
	elementFor(key) {
		this.#index();
		return this.#rows.get(key);
	}
	/**
	* Removes the rows whose keys are not in `specs`, ahead of a reconcile with
	* the same specs. Called for every column before any column takes new rows,
	* so the columns of a split view shrink together and the tree is at its
	* smallest while the new rows parse.
	*/
	removeStale(specs) {
		if (!this.#hasRows) return;
		this.#index();
		const keep = /* @__PURE__ */ new Set();
		for (const spec of specs) keep.add(spec.key);
		for (const [key, row] of this.#rows) if (!keep.has(key)) {
			row.gutter.remove();
			row.content.remove();
			this.#rows.delete(key);
		}
	}
	/**
	* Brings the columns in step with `specs`. When `patched` is given, those
	* are the only rows that differ from the last reconcile: their cells are
	* rewritten by key and the columns are not walked. Columns without rows
	* yet are written whole either way.
	*/
	reconcile(specs, patched) {
		if (!this.#hasRows) {
			this.replaceAll(specs);
			return {
				changed: new Set(specs.map((spec) => spec.key)),
				attributesReset: true,
				gutterRewritten: true
			};
		}
		this.#index();
		return patched == null ? this.#walk(specs) : this.#patch(patched);
	}
	#patch(specs) {
		const result = {
			changed: /* @__PURE__ */ new Set(),
			attributesReset: false,
			gutterRewritten: false
		};
		for (const spec of specs) {
			const row = this.#rows.get(spec.key);
			if (row != null) this.#patchRow(row, spec, result);
		}
		return result;
	}
	#walk(specs) {
		const gutter = this.#gutter;
		const content = this.#content;
		const rows = this.#rows;
		const result = {
			changed: /* @__PURE__ */ new Set(),
			attributesReset: false,
			gutterRewritten: false
		};
		const { changed } = result;
		const nextKeys = /* @__PURE__ */ new Set();
		for (const spec of specs) {
			if (nextKeys.has(spec.key)) throw new Error(`ColumnReconciler: duplicate row key "${spec.key}"`);
			nextKeys.add(spec.key);
		}
		let cursor = content.firstElementChild;
		let gutterCursor = gutter.firstElementChild;
		const advance = () => {
			cursor = cursor?.nextElementSibling ?? null;
			gutterCursor = gutterCursor?.nextElementSibling ?? null;
		};
		const removeAtCursor = () => {
			const key = this.#keyOf(cursor);
			const next = cursor?.nextElementSibling ?? null;
			const nextGutter = gutterCursor?.nextElementSibling ?? null;
			cursor?.remove();
			gutterCursor?.remove();
			rows.delete(key);
			cursor = next;
			gutterCursor = nextGutter;
		};
		let pending = [];
		const flushPending = () => {
			if (pending.length === 0) return;
			const gutterCells = insertRun(gutter, gutterCursor, pending.map((spec) => spec.gutter));
			const contentCells = insertRun(content, cursor, pending.map((spec) => spec.content));
			for (let index = 0; index < pending.length; index++) {
				const spec = pending[index];
				const row = {
					gutter: gutterCells[index],
					content: contentCells[index],
					spec
				};
				rows.set(spec.key, row);
				this.#keys.set(row.content, spec.key);
				changed.add(spec.key);
			}
			result.attributesReset = true;
			pending = [];
		};
		for (const spec of specs) {
			while (cursor != null && !nextKeys.has(this.#keyOf(cursor))) removeAtCursor();
			const existing = rows.get(spec.key);
			if (existing == null) {
				pending.push(spec);
				continue;
			}
			flushPending();
			if (existing.content === cursor) advance();
			else {
				gutter.insertBefore(existing.gutter, gutterCursor);
				content.insertBefore(existing.content, cursor);
			}
			this.#patchRow(existing, spec, result);
		}
		flushPending();
		while (cursor != null) removeAtCursor();
		return result;
	}
	#patchRow(row, spec, result) {
		const previous = row.spec;
		if (previous?.content !== spec.content) {
			const patched = patchCell(row.content, previous?.content, spec.content);
			if (patched.element !== row.content) {
				row.content = patched.element;
				this.#keys.set(patched.element, spec.key);
			}
			result.attributesReset ||= patched.reset;
			result.changed.add(spec.key);
		}
		if (previous?.gutter !== spec.gutter) {
			const patched = patchCell(row.gutter, previous?.gutter, spec.gutter);
			row.gutter = patched.element;
			result.attributesReset ||= patched.reset;
			result.gutterRewritten = true;
			result.changed.add(spec.key);
		}
		row.spec = spec;
	}
	#index() {
		const unindexed = this.#unindexed;
		if (unindexed == null) return;
		this.#unindexed = void 0;
		const { specs, trusted } = unindexed;
		let gutterCell = this.#gutter.firstElementChild;
		let contentCell = this.#content.firstElementChild;
		for (const spec of specs) {
			if (!(gutterCell instanceof HTMLElement) || !(contentCell instanceof HTMLElement)) throw new Error("ColumnReconciler: the columns have fewer rows than their specs");
			this.#rows.set(spec.key, {
				gutter: gutterCell,
				content: contentCell,
				spec: trusted ? spec : void 0
			});
			this.#keys.set(contentCell, spec.key);
			gutterCell = gutterCell.nextElementSibling;
			contentCell = contentCell.nextElementSibling;
		}
		if (gutterCell != null || contentCell != null) throw new Error("ColumnReconciler: the columns have more rows than their specs");
	}
	#keyOf(element) {
		const key = element == null ? void 0 : this.#keys.get(element);
		if (key == null) throw new Error("ColumnReconciler: a row on screen has no key");
		return key;
	}
};
function insertRun(parent, cursor, cells) {
	const before = cursor == null ? parent.lastElementChild : cursor.previousElementSibling;
	const html = hastToHtml([...cells]);
	if (cursor == null) parent.insertAdjacentHTML("beforeend", html);
	else cursor.insertAdjacentHTML("beforebegin", html);
	const elements = new Array(cells.length);
	let node = cursor == null ? parent.lastElementChild : cursor.previousElementSibling;
	for (let index = cells.length - 1; index >= 0; index--) {
		if (!(node instanceof HTMLElement)) throw new Error("ColumnReconciler: a row cell did not parse to an element");
		elements[index] = node;
		node = node.previousElementSibling;
	}
	if (node !== before) throw new Error("ColumnReconciler: a row cell did not parse to one element");
	return elements;
}
function patchCell(element, previous, next) {
	if (element.tagName.toLowerCase() !== next.tagName.toLowerCase()) {
		element.insertAdjacentHTML("beforebegin", hastToHtml(next));
		const replacement = element.previousElementSibling;
		element.remove();
		if (!(replacement instanceof HTMLElement)) throw new Error("ColumnReconciler: a row cell did not parse to an element");
		return {
			element: replacement,
			reset: true
		};
	}
	let reset = false;
	if (previous == null || !patchAttributes(element, previous, next)) {
		syncAttributes(element, next);
		reset = true;
	}
	if (previous == null || previous.children !== next.children) element.innerHTML = hastToHtml(next.children);
	return {
		element,
		reset
	};
}
function patchAttributes(element, previous, next) {
	const nextNames = /* @__PURE__ */ new Set();
	for (const key in next.properties) {
		const attribute = attributeFor(key, next.properties[key]);
		if (attribute === void 0) return false;
		if (attribute === null) continue;
		nextNames.add(attribute.name);
		if (element.getAttribute(attribute.name) !== attribute.value) element.setAttribute(attribute.name, attribute.value);
	}
	for (const key in previous.properties) {
		const attribute = attributeFor(key, previous.properties[key]);
		if (attribute === void 0) return false;
		if (attribute != null && !nextNames.has(attribute.name)) element.removeAttribute(attribute.name);
	}
	return true;
}
function syncAttributes(element, next) {
	const template = document.createElement("template");
	template.innerHTML = hastToHtml({
		...next,
		children: []
	});
	const target = template.content.firstElementChild;
	if (target == null) throw new Error("ColumnReconciler: a row cell did not parse to an element");
	for (const name of element.getAttributeNames()) if (!target.hasAttribute(name)) element.removeAttribute(name);
	for (const name of target.getAttributeNames()) {
		const value = target.getAttribute(name) ?? "";
		if (element.getAttribute(name) !== value) element.setAttribute(name, value);
	}
}
// node_modules/@pierre/diffs/dist/layout/RowSpec.js
/** Whether a key is a line's: every other kind of row carries a `:` prefix. */
function isLineKey(key) {
	return !key.includes(":");
}
/** The gutter and content cells of a column's rows, in order. */
function columnCells(specs) {
	return {
		gutter: specs.map((spec) => spec.gutter),
		content: specs.map((spec) => spec.content)
	};
}
// node_modules/@pierre/diffs/dist/utils/createGutterUtilityElement.js
function createGutterUtilityElement() {
	return createHastElement({
		tagName: "button",
		properties: {
			"data-utility-button": "",
			type: "button"
		},
		children: [createIconElement({
			name: "diffs-icon-plus",
			properties: { "data-icon": "" }
		})]
	});
}
// node_modules/@pierre/diffs/dist/utils/areSelectionPointsEqual.js
function areSelectionPointsEqual(a, b) {
	return a.lineNumber === b.lineNumber && a.side === b.side;
}
// node_modules/@pierre/diffs/dist/utils/isGutterUtilityPath.js
function isGutterUtilityPath(path) {
	for (const element of path) {
		if (!(element instanceof HTMLElement)) continue;
		if (element.hasAttribute("data-utility-button") || element.hasAttribute("data-gutter-utility-slot") || element.getAttribute("slot") === "gutter-utility-slot" || element.getAttribute("name") === "gutter-utility-slot") return true;
	}
	return false;
}
// node_modules/@pierre/diffs/dist/managers/InteractionManager.js
var InteractionManager = class {
	mode;
	options;
	hoveredLine;
	hoveredToken;
	pre;
	gutterUtilityLine;
	gutterUtilityContainer;
	gutterUtilityButton;
	gutterUtilitySlot;
	interactiveLinesAttr = false;
	interactiveLineNumbersAttr = false;
	hasPointerListeners = false;
	hasDocumentPointerListeners = false;
	selectedRange = null;
	selectedRangeHighlightSide;
	selectedRangeLineNumberOnly = false;
	editorActiveLine = null;
	editorActiveLineSide;
	editorLineNumberOnly = false;
	proposedSelectedRange;
	renderedSelectedLinesState;
	renderedEditorActiveLineState;
	markedSelectedElements;
	markedEditorActiveElements;
	selectionAnchor;
	pointerSession = { mode: "idle" };
	constructor(mode, options) {
		this.mode = mode;
		this.options = options;
	}
	setOptions(options) {
		if (areObjectsEqual(this.options, options)) return;
		this.options = options;
		if (this.pre != null) this.setup(this.pre);
	}
	cleanUp() {
		this.pre?.removeEventListener("click", this.handlePointerClick);
		this.pre?.removeEventListener("pointerdown", this.handlePointerDown);
		this.pre?.removeEventListener("pointermove", this.handlePointerMove);
		this.pre?.removeEventListener("pointerleave", this.handlePointerLeave);
		this.pre?.removeAttribute("data-interactive-lines");
		this.pre?.removeAttribute("data-interactive-line-numbers");
		this.pre = void 0;
		this.gutterUtilityContainer?.remove();
		this.gutterUtilityLine = void 0;
		this.gutterUtilityContainer = void 0;
		this.gutterUtilityButton = void 0;
		this.gutterUtilitySlot = void 0;
		this.clearHoveredLine();
		this.clearHoveredToken();
		this.detachDocumentPointerListeners();
		this.clearPointerSession();
		dequeueRender(this.renderSelection);
		this.interactiveLinesAttr = false;
		this.interactiveLineNumbersAttr = false;
		this.hasPointerListeners = false;
		this.markedSelectedElements = void 0;
		this.markedEditorActiveElements = void 0;
		this.setSelectionDirty();
	}
	setup(pre) {
		const { usesCustomGutterUtility = false, enableGutterUtility = false } = this.options;
		if (this.pre !== pre) {
			this.cleanUp();
			this.pre = pre;
		}
		if (enableGutterUtility) this.ensureGutterUtilityNode(usesCustomGutterUtility);
		else if (this.gutterUtilityContainer != null) {
			this.gutterUtilityContainer.remove();
			this.gutterUtilityLine = void 0;
			this.gutterUtilityContainer = void 0;
			this.gutterUtilityButton = void 0;
			this.gutterUtilitySlot = void 0;
			if (this.pointerSession.mode === "gutterSelecting") {
				this.clearPointerSession();
				this.detachDocumentPointerListeners();
			}
		}
		this.syncPointerListeners(pre);
		this.updateInteractiveLineAttributes();
		this.renderSelection();
		this.placeUtility();
	}
	setSelectionDirty() {
		this.renderedSelectedLinesState = void 0;
		this.renderedEditorActiveLineState = void 0;
	}
	isSelectionDirty() {
		return this.renderedSelectedLinesState === void 0 || this.renderedEditorActiveLineState === void 0;
	}
	setSelection(range, options) {
		const isRangeChange = !(range === this.selectedRange || areSelectionsEqual(range ?? void 0, this.selectedRange ?? void 0));
		const lineNumberOnly = options?.lineNumberOnly ?? false;
		const isStyleChange = options?.activeLineSide !== this.selectedRangeHighlightSide || lineNumberOnly !== this.selectedRangeLineNumberOnly;
		if (!this.isSelectionDirty() && !isRangeChange && !isStyleChange) return;
		this.proposedSelectedRange = void 0;
		this.selectedRange = range;
		this.selectedRangeHighlightSide = options?.activeLineSide;
		this.selectedRangeLineNumberOnly = lineNumberOnly;
		this.renderSelection();
		this.placeUtility();
		if (isRangeChange && options?.notify !== false) this.notifySelectionCommitted(range);
	}
	setEditorActiveLine(lineNumber, { lineNumberOnly = false, side } = {}) {
		const isLineChange = lineNumber !== this.editorActiveLine;
		const isStyleChange = side !== this.editorActiveLineSide || lineNumberOnly !== this.editorLineNumberOnly;
		if (!this.isSelectionDirty() && !isLineChange && !isStyleChange) return;
		this.editorActiveLine = lineNumber;
		this.editorActiveLineSide = side;
		this.editorLineNumberOnly = lineNumberOnly;
		this.renderSelection();
	}
	getSelection() {
		return this.selectedRange;
	}
	getHoveredLine = () => {
		const gutterUtilityLine = this.gutterUtilityLine ?? this.hoveredLine;
		if (gutterUtilityLine != null) {
			if (this.mode === "diff" && gutterUtilityLine.type === "diff-line") return {
				lineNumber: gutterUtilityLine.lineNumber,
				side: gutterUtilityLine.annotationSide
			};
			if (this.mode === "file" && gutterUtilityLine.type === "line") return { lineNumber: gutterUtilityLine.lineNumber };
		}
	};
	handlePointerClick = (event) => {
		const { onLineExpand, onHunkExpand, onLineClick, onLineNumberClick, onTokenClick, onMergeConflictActionClick } = this.options;
		if (onLineExpand == null && onHunkExpand == null && onLineClick == null && onLineNumberClick == null && onMergeConflictActionClick == null && onTokenClick == null) return;
		if (this.options.onGutterUtilityClick != null && isGutterUtilityPath(event.composedPath())) return;
		if (typeof process !== "undefined" && true) debugLogIfEnabled(this.options.__debugPointerEvents, "click", "FileDiff.DEBUG.handlePointerClick:", event);
		this.handlePointerEvent({
			eventType: "click",
			event
		});
	};
	handlePointerMove = (event) => {
		if (event.pointerType !== "mouse") return;
		const { lineHoverHighlight = "disabled", onLineEnter, onLineLeave, onTokenEnter, onTokenLeave, enableGutterUtility = false } = this.options;
		if (lineHoverHighlight === "disabled" && !enableGutterUtility && onLineEnter == null && onLineLeave == null && onTokenEnter == null && onTokenLeave == null) return;
		if (typeof process !== "undefined" && true) debugLogIfEnabled(this.options.__debugPointerEvents, "move", "FileDiff.DEBUG.handlePointerMove:", event);
		if (event.buttons !== 0 && this.pointerSession.mode === "idle") {
			if (!isGutterUtilityPath(event.composedPath())) this.endHover(event);
			return;
		}
		this.handlePointerEvent({
			eventType: "move",
			event
		});
	};
	handlePointerLeave = (event) => {
		const { __debugPointerEvents } = this.options;
		if (typeof process !== "undefined" && true) debugLogIfEnabled(__debugPointerEvents, "move", "FileDiff.DEBUG.handlePointerLeave: no event");
		if (this.hoveredLine == null && this.hoveredToken == null) {
			if (typeof process !== "undefined" && true) debugLogIfEnabled(__debugPointerEvents, "move", "FileDiff.DEBUG.handlePointerLeave: returned early, no hovered line or token");
			return;
		}
		this.endHover(event);
	};
	endHover(event) {
		if (this.hoveredLine == null && this.hoveredToken == null) return;
		const { onTokenLeave, onLineLeave } = this.options;
		if (this.hoveredToken != null) {
			onTokenLeave?.(this.hoveredToken, event);
			this.clearHoveredToken();
		}
		if (this.hoveredLine != null) {
			onLineLeave?.({
				...this.hoveredLine,
				event
			});
			this.clearHoveredLine();
		}
		this.placeUtility();
	}
	handlePointerEvent({ eventType, event }) {
		const { __debugPointerEvents } = this.options;
		const composedPath = event.composedPath();
		if (typeof process !== "undefined" && true) debugLogIfEnabled(__debugPointerEvents, eventType, "FileDiff.DEBUG.handlePointerEvent:", {
			eventType,
			composedPath
		});
		const target = this.resolvePointerTarget(composedPath);
		if (typeof process !== "undefined" && true) debugLogIfEnabled(__debugPointerEvents, eventType, "FileDiff.DEBUG.handlePointerEvent: resolvePointerTarget result:", target);
		const { onLineClick, onLineNumberClick, onLineEnter, onLineLeave, onTokenClick, onTokenEnter, onTokenLeave, onLineExpand, onHunkExpand, onMergeConflictActionClick } = this.options;
		switch (eventType) {
			case "move": {
				const sameLine = isHoverableLinePointerTarget(target) && this.hoveredLine?.lineElement === target.lineElement;
				if (!(isTokenPointerTarget(target) && this.hoveredToken?.tokenElement === target.tokenElement)) {
					if (this.hoveredToken != null) {
						onTokenLeave?.(this.hoveredToken, event);
						this.clearHoveredToken();
					}
					if (isTokenPointerTarget(target)) {
						this.setHoveredToken(this.toTokenEventBaseProps(target));
						onTokenEnter?.(this.hoveredToken, event);
					}
				}
				if (!sameLine) {
					if (this.hoveredLine != null) {
						onLineLeave?.({
							...this.hoveredLine,
							event
						});
						this.clearHoveredLine();
					}
					if (isHoverableLinePointerTarget(target)) {
						this.setHoveredLine(this.toEventBaseProps(target));
						this.placeUtility();
						onLineEnter?.({
							...this.hoveredLine,
							event
						});
					} else this.placeUtility();
				}
				break;
			}
			case "click": {
				if (target == null) break;
				if (isMergeConflictActionPointerTarget(target) && onMergeConflictActionClick != null) {
					onMergeConflictActionClick(target);
					break;
				}
				if (isLineExpandPointerTarget(target)) {
					onLineExpand?.(target.expansion);
					break;
				}
				if (isExpandoPointerTarget(target) && onHunkExpand != null) {
					const all = target.all || event.shiftKey;
					onHunkExpand(target.hunkIndex, all ? "both" : target.direction, all ? Number.POSITIVE_INFINITY : void 0, target.side);
					break;
				}
				if (!isHoverableLinePointerTarget(target)) break;
				if (isTokenPointerTarget(target) && onTokenClick != null) onTokenClick(this.toTokenEventBaseProps(target), event);
				const eventBase = this.toEventBaseProps(target);
				if (onLineNumberClick != null && target.numberColumn) onLineNumberClick({
					...eventBase,
					event
				});
				else if (onLineClick != null) onLineClick({
					...eventBase,
					event
				});
				break;
			}
		}
	}
	syncPointerListeners(pre) {
		const { __debugPointerEvents, lineHoverHighlight = "disabled", onLineClick, onLineNumberClick, onLineEnter, onLineLeave, onTokenClick, onTokenEnter, onTokenLeave, onLineExpand, onHunkExpand, onMergeConflictActionClick, enableGutterUtility = false, enableLineSelection = false, onGutterUtilityClick } = this.options;
		const enableGutterSelection = onGutterUtilityClick != null;
		const shouldAttachPointerListeners = lineHoverHighlight !== "disabled" || onLineClick != null || onLineNumberClick != null || onLineEnter != null || onLineLeave != null || onTokenClick != null || onTokenEnter != null || onTokenLeave != null || onLineExpand != null || onHunkExpand != null || onMergeConflictActionClick != null || enableGutterUtility || enableLineSelection || enableGutterSelection;
		if (shouldAttachPointerListeners && !this.hasPointerListeners) {
			pre.addEventListener("click", this.handlePointerClick);
			pre.addEventListener("pointerdown", this.handlePointerDown);
			pre.addEventListener("pointermove", this.handlePointerMove);
			pre.addEventListener("pointerleave", this.handlePointerLeave);
			this.hasPointerListeners = true;
			if (typeof process !== "undefined" && true) {
				debugLogIfEnabled(__debugPointerEvents, "click", "FileDiff.DEBUG.attachEventListeners: Attaching click events for:", (() => {
					const reasons = [];
					if (__debugPointerEvents === "both" || __debugPointerEvents === "click") {
						if (onLineClick != null) reasons.push("onLineClick");
						if (onLineNumberClick != null) reasons.push("onLineNumberClick");
						if (onHunkExpand != null) reasons.push("expandable hunk separators");
						if (onMergeConflictActionClick != null) reasons.push("merge conflict actions");
					}
					return reasons;
				})());
				debugLogIfEnabled(__debugPointerEvents, "move", "FileDiff.DEBUG.attachEventListeners: Attaching pointer move event");
				debugLogIfEnabled(__debugPointerEvents, "move", "FileDiff.DEBUG.attachEventListeners: Attaching pointer leave event");
			}
		} else if (!shouldAttachPointerListeners && this.hasPointerListeners) {
			pre.removeEventListener("click", this.handlePointerClick);
			pre.removeEventListener("pointerdown", this.handlePointerDown);
			pre.removeEventListener("pointermove", this.handlePointerMove);
			pre.removeEventListener("pointerleave", this.handlePointerLeave);
			this.hasPointerListeners = false;
		}
		const hasActiveLineSelectionSession = this.pointerSession.mode === "selecting" || this.pointerSession.mode === "pendingSingleLineUnselect";
		const hasActiveGutterSelectionSession = this.pointerSession.mode === "gutterSelecting";
		if (!enableLineSelection && hasActiveLineSelectionSession || !enableGutterSelection && hasActiveGutterSelectionSession) {
			this.clearPointerSession();
			this.detachDocumentPointerListeners();
			this.selectionAnchor = void 0;
			this.clearPendingSingleLineState();
		}
	}
	updateInteractiveLineAttributes() {
		if (this.pre == null) return;
		const { onLineClick, onLineNumberClick, enableLineSelection = false } = this.options;
		const shouldHaveInteractiveLines = onLineClick != null;
		const shouldHaveInteractiveLineNumbers = onLineNumberClick != null || enableLineSelection;
		if (shouldHaveInteractiveLines && !this.interactiveLinesAttr) {
			this.pre.setAttribute("data-interactive-lines", "");
			this.interactiveLinesAttr = true;
		} else if (!shouldHaveInteractiveLines && this.interactiveLinesAttr) {
			this.pre.removeAttribute("data-interactive-lines");
			this.interactiveLinesAttr = false;
		}
		if (shouldHaveInteractiveLineNumbers && !this.interactiveLineNumbersAttr) {
			this.pre.setAttribute("data-interactive-line-numbers", "");
			this.interactiveLineNumbersAttr = true;
		} else if (!shouldHaveInteractiveLineNumbers && this.interactiveLineNumbersAttr) {
			this.pre.removeAttribute("data-interactive-line-numbers");
			this.interactiveLineNumbersAttr = false;
		}
	}
	handlePointerDown = (event) => {
		if (event.pointerType === "mouse" && event.button !== 0 || this.pre == null || this.pointerSession.mode !== "idle") return;
		const path = event.composedPath();
		if (isGutterUtilityPath(path) && this.options.onGutterUtilityClick != null) this.startGutterSelectionFromPointerDown(event);
		else {
			if (event.pointerType !== "mouse") this.revealUtilityFromGutterPath(path);
			this.startLineSelectionFromPointerDown(event);
		}
	};
	startLineSelectionFromPointerDown(event) {
		const { enableLineSelection = false } = this.options;
		if (!enableLineSelection) return;
		const pointerInfo = this.resolveSelectionInfo(event, {
			source: "event-path",
			requireNumberColumn: true
		});
		if (pointerInfo == null) return;
		const { pre } = this;
		if (pre == null) return;
		const { lineNumber, eventSide, lineIndex } = pointerInfo;
		if (event.shiftKey && this.selectedRange != null) {
			const rowRange = this.getIndexesFromSelection(this.selectedRange, pre.getAttribute("data-diff-type") === "split");
			if (rowRange == null) return;
			const useStart = rowRange.start <= rowRange.end ? lineIndex >= rowRange.start : lineIndex <= rowRange.end;
			this.selectionAnchor = {
				lineNumber: useStart ? this.selectedRange.start : this.selectedRange.end,
				side: useStart ? this.selectedRange.side : this.selectedRange.endSide ?? this.selectedRange.side
			};
			this.updateSelection(lineNumber, eventSide, false);
			this.notifySelectionStart(this.getCurrentSelectionRange());
			this.pointerSession = {
				mode: "selecting",
				pointerId: event.pointerId
			};
			this.attachDocumentPointerListeners();
			return;
		}
		if (this.selectedRange?.start === lineNumber && this.selectedRange?.end === lineNumber) {
			const point = {
				lineNumber,
				side: eventSide
			};
			this.selectionAnchor = point;
			this.pointerSession = {
				mode: "pendingSingleLineUnselect",
				pointerId: event.pointerId,
				anchor: point,
				pending: point
			};
			this.attachDocumentPointerListeners();
			return;
		}
		if (this.options.controlledSelection === true) this.proposedSelectedRange = null;
		else this.selectedRange = null;
		this.placeUtility();
		this.selectionAnchor = {
			lineNumber,
			side: eventSide
		};
		this.updateSelection(lineNumber, eventSide, false);
		this.notifySelectionStart(this.getCurrentSelectionRange());
		this.pointerSession = {
			mode: "selecting",
			pointerId: event.pointerId
		};
		this.attachDocumentPointerListeners();
	}
	startGutterSelectionFromPointerDown(event) {
		const { onGutterUtilityClick } = this.options;
		if (onGutterUtilityClick == null) return;
		const selectedEndpoints = this.currentSelectionEnds();
		const point = selectedEndpoints?.bottom ?? this.resolveSelectionPoint(event, {
			source: "event-path",
			excludeUtility: false
		});
		const anchor = selectedEndpoints?.top ?? point;
		if (point == null || anchor == null) return;
		event.preventDefault();
		event.stopPropagation();
		this.pointerSession = {
			mode: "gutterSelecting",
			pointerId: event.pointerId,
			anchor,
			current: point
		};
		this.selectionAnchor = {
			lineNumber: anchor.lineNumber,
			side: anchor.side
		};
		this.updateSelection(point.lineNumber, point.side, false);
		this.notifySelectionStart(this.getCurrentSelectionRange());
		this.attachDocumentPointerListeners();
	}
	handleDocumentPointerMove = (event) => {
		switch (this.pointerSession.mode) {
			case "idle": return;
			case "gutterSelecting": {
				if (event.pointerId !== this.pointerSession.pointerId) return;
				event.preventDefault();
				const point = this.resolveSelectionPoint(event, { source: "coordinates-first" });
				if (point == null) return;
				this.pointerSession.current = point;
				this.updateSelection(point.lineNumber, point.side);
				return;
			}
			case "selecting": {
				if (event.pointerId !== this.pointerSession.pointerId) return;
				event.preventDefault();
				const pointerInfo = this.resolveSelectionInfo(event, {
					source: "coordinates-first",
					requireNumberColumn: false
				});
				if (pointerInfo == null || this.selectionAnchor == null) return;
				this.updateSelection(pointerInfo.lineNumber, pointerInfo.eventSide);
				return;
			}
			case "pendingSingleLineUnselect": {
				if (event.pointerId !== this.pointerSession.pointerId) return;
				event.preventDefault();
				const pointerInfo = this.resolveSelectionInfo(event, {
					source: "coordinates-first",
					requireNumberColumn: false
				});
				if (pointerInfo == null || this.selectionAnchor == null) return;
				const point = {
					lineNumber: pointerInfo.lineNumber,
					side: pointerInfo.eventSide
				};
				if (areSelectionPointsEqual(this.pointerSession.pending, point)) return;
				this.updateSelection(pointerInfo.lineNumber, pointerInfo.eventSide, false);
				this.notifySelectionStart(this.getCurrentSelectionRange());
				this.notifySelectionChangeDelta();
				this.pointerSession = {
					mode: "selecting",
					pointerId: event.pointerId
				};
				return;
			}
		}
	};
	handleDocumentPointerUp = (event) => {
		const { onGutterUtilityClick } = this.options;
		switch (this.pointerSession.mode) {
			case "idle": return;
			case "gutterSelecting": {
				const { pointerSession: session } = this;
				if (event.pointerId !== session.pointerId) return;
				event.preventDefault();
				const point = this.resolveSelectionPoint(event, { source: "coordinates-first" });
				if (point != null) {
					session.current = point;
					this.updateSelection(point.lineNumber, point.side);
				}
				const completedRange = this.buildSelectedLineRange(session.anchor, session.current);
				onGutterUtilityClick?.({ ...completedRange });
				this.selectionAnchor = void 0;
				this.notifySelectionEnd(completedRange);
				this.notifySelectionCommitted(completedRange);
				this.clearProposedSelection();
				this.clearPointerSession();
				this.detachDocumentPointerListeners();
				return;
			}
			case "pendingSingleLineUnselect":
				if (event.pointerId !== this.pointerSession.pointerId) return;
				event.preventDefault();
				this.updateSelection(null, void 0, false);
				this.selectionAnchor = void 0;
				this.clearPendingSingleLineState();
				this.detachDocumentPointerListeners();
				this.notifySelectionEnd(this.getCurrentSelectionRange());
				this.notifySelectionCommitted(this.getCurrentSelectionRange());
				this.clearProposedSelection();
				return;
			case "selecting":
				if (event.pointerId !== this.pointerSession.pointerId) return;
				event.preventDefault();
				this.selectionAnchor = void 0;
				this.detachDocumentPointerListeners();
				this.clearPointerSession();
				this.notifySelectionEnd(this.getCurrentSelectionRange());
				this.notifySelectionCommitted(this.getCurrentSelectionRange());
				this.clearProposedSelection();
		}
	};
	handleDocumentPointerCancel = (event) => {
		switch (this.pointerSession.mode) {
			case "idle": return;
			case "gutterSelecting":
			case "selecting":
			case "pendingSingleLineUnselect":
				if ("pointerId" in this.pointerSession) {
					if (event.pointerId !== this.pointerSession.pointerId) return;
				}
				this.selectionAnchor = void 0;
				this.clearProposedSelection();
				this.clearPendingSingleLineState();
				this.clearPointerSession();
				this.detachDocumentPointerListeners();
		}
	};
	clearHoveredLine() {
		if (this.hoveredLine == null) return;
		this.hoveredLine.lineElement.removeAttribute("data-hovered");
		this.hoveredLine.numberElement.removeAttribute("data-hovered");
		this.hoveredLine = void 0;
	}
	setHoveredLine(hoveredLine) {
		const { lineHoverHighlight = "disabled" } = this.options;
		if (this.hoveredLine != null) this.clearHoveredLine();
		this.hoveredLine = hoveredLine;
		if (lineHoverHighlight !== "disabled") {
			if (lineHoverHighlight === "both" || lineHoverHighlight === "line") this.hoveredLine.lineElement.setAttribute("data-hovered", "");
			if (lineHoverHighlight === "both" || lineHoverHighlight === "number") this.hoveredLine.numberElement.setAttribute("data-hovered", "");
		}
	}
	clearHoveredToken() {
		if (this.hoveredToken == null) return;
		this.hoveredToken = void 0;
	}
	setHoveredToken(hoveredToken) {
		if (this.hoveredToken != null) this.clearHoveredToken();
		this.hoveredToken = hoveredToken;
	}
	ensureGutterUtilityNode(useCustomGutterUtility) {
		if (this.gutterUtilityContainer == null) {
			this.gutterUtilityContainer = document.createElement("div");
			this.gutterUtilityContainer.setAttribute("data-gutter-utility-slot", "");
		}
		if (useCustomGutterUtility) {
			if (this.gutterUtilityButton != null) {
				this.gutterUtilityButton.remove();
				this.gutterUtilityButton = void 0;
			}
			if (this.gutterUtilitySlot == null) {
				this.gutterUtilitySlot = document.createElement("slot");
				this.gutterUtilitySlot.name = "gutter-utility-slot";
			}
			if (this.gutterUtilitySlot.parentNode !== this.gutterUtilityContainer) this.gutterUtilityContainer.replaceChildren(this.gutterUtilitySlot);
		} else {
			this.gutterUtilitySlot?.remove();
			this.gutterUtilitySlot = void 0;
			if (this.gutterUtilityButton == null) {
				const tempDiv = document.createElement("div");
				tempDiv.innerHTML = hastToHtml(createGutterUtilityElement());
				const utilityButton = tempDiv.firstElementChild;
				if (!(utilityButton instanceof HTMLButtonElement)) throw new Error("InteractionManager.ensureGutterUtilityNode: Node element should be a button");
				utilityButton.remove();
				this.gutterUtilityButton = utilityButton;
			}
			if (this.gutterUtilityButton.parentNode !== this.gutterUtilityContainer) this.gutterUtilityContainer.replaceChildren(this.gutterUtilityButton);
		}
	}
	revealUtilityFromGutterPath(path) {
		if (this.placeUtilityFromSelection()) return;
		const target = this.resolvePointerTarget(path);
		if (isLinePointerTarget(target) && target.numberColumn) this.showUtilityOnLine(this.toEventBaseProps(target));
	}
	placeUtility() {
		if (this.placeUtilityFromSelection()) return;
		if (this.hoveredLine != null) {
			this.showUtilityOnLine(this.hoveredLine);
			return;
		}
		this.hideUtility();
	}
	placeUtilityFromSelection() {
		const endpoints = this.currentSelectionEnds();
		if (endpoints == null) return false;
		const target = this.targetForSelectionPoint(endpoints.bottom);
		if (target == null) this.hideUtility();
		else this.showUtilityOnLine(this.toEventBaseProps(target));
		return true;
	}
	showUtilityOnLine(line) {
		const { gutterUtilityContainer } = this;
		if (gutterUtilityContainer == null) return;
		this.gutterUtilityLine = line;
		gutterUtilityContainer.style.visibility = "";
		if (gutterUtilityContainer.parentNode !== line.numberElement) line.numberElement.appendChild(gutterUtilityContainer);
	}
	hideUtility() {
		const { gutterUtilityContainer } = this;
		if (gutterUtilityContainer != null) gutterUtilityContainer.style.visibility = "hidden";
		this.gutterUtilityLine = void 0;
	}
	currentSelectionEnds() {
		const range = this.getCurrentSelectionRange();
		return range == null ? void 0 : this.selectionEnds(range);
	}
	selectionEnds(range) {
		const start = {
			lineNumber: range.start,
			side: range.side
		};
		const end = {
			lineNumber: range.end,
			side: range.endSide ?? range.side
		};
		const startIndex = this.selectionPointRowIndex(start);
		const endIndex = this.selectionPointRowIndex(end);
		if (startIndex == null || endIndex == null) return;
		return startIndex > endIndex ? {
			top: end,
			bottom: start
		} : {
			top: start,
			bottom: end
		};
	}
	selectionPointRowIndex(point) {
		const indexes = this.getLineIndex(point.lineNumber, point.side);
		if (indexes == null) return;
		return this.isSplitDiff() ? indexes[1] : indexes[0];
	}
	targetForSelectionPoint(point) {
		if (this.pre == null) return;
		const indexes = this.getLineIndex(point.lineNumber, point.side);
		if (indexes == null) return;
		const lineIndex = this.mode === "diff" ? `${indexes[0]},${indexes[1]}` : `${indexes[0]}`;
		const candidates = this.pre.querySelectorAll(`[data-column-number="${point.lineNumber}"][data-line-index="${lineIndex}"]`);
		for (const element of candidates) {
			if (!(element instanceof HTMLElement)) continue;
			const target = this.resolvePointerTarget(getElementPath(element));
			if (!isLinePointerTarget(target)) continue;
			if (this.mode === "diff" && point.side != null && target.side !== point.side) continue;
			return target;
		}
	}
	attachDocumentPointerListeners() {
		if (this.hasDocumentPointerListeners) return;
		document.addEventListener("pointermove", this.handleDocumentPointerMove);
		document.addEventListener("pointerup", this.handleDocumentPointerUp);
		document.addEventListener("pointercancel", this.handleDocumentPointerCancel);
		this.hasDocumentPointerListeners = true;
	}
	detachDocumentPointerListeners() {
		if (!this.hasDocumentPointerListeners) return;
		document.removeEventListener("pointermove", this.handleDocumentPointerMove);
		document.removeEventListener("pointerup", this.handleDocumentPointerUp);
		document.removeEventListener("pointercancel", this.handleDocumentPointerCancel);
		this.hasDocumentPointerListeners = false;
	}
	clearPointerSession() {
		this.pointerSession = { mode: "idle" };
	}
	clearPendingSingleLineState() {
		if (this.pointerSession.mode === "pendingSingleLineUnselect") this.pointerSession = { mode: "idle" };
	}
	selectionInfoFromPath(path, requireNumberColumn) {
		const target = this.resolvePointerTarget(path);
		if (!isLinePointerTarget(target)) return;
		if (requireNumberColumn && !target.numberColumn) return;
		if (target.splitLineIndex == null) return;
		return {
			lineIndex: target.splitLineIndex,
			lineNumber: target.lineNumber,
			eventSide: this.mode === "diff" ? target.side : void 0
		};
	}
	resolveSelectionInfo(event, options) {
		const path = this.resolveSelectionPath(event, options);
		return path != null ? this.selectionInfoFromPath(path, options.requireNumberColumn) : void 0;
	}
	selectionPointFromPath(path) {
		const target = this.resolvePointerTarget(path);
		if (!isLinePointerTarget(target)) return;
		return {
			lineNumber: target.lineNumber,
			side: this.mode === "diff" ? target.side : void 0
		};
	}
	resolveSelectionPoint(event, options) {
		const path = this.resolveSelectionPath(event, options);
		return path != null ? this.selectionPointFromPath(path) : void 0;
	}
	resolveSelectionPath(event, options) {
		const excludeUtility = options.excludeUtility !== false;
		switch (options.source) {
			case "event-path": return this.pathFromEventPath(event.composedPath(), excludeUtility);
			case "coordinates-first": {
				const coordinatePath = this.pathFromCoordinates(event, excludeUtility);
				if (coordinatePath !== void 0) return coordinatePath ?? void 0;
				return this.pathFromEventPath(event.composedPath(), excludeUtility);
			}
		}
	}
	pathFromCoordinates(event, excludeUtility) {
		const coordinateTarget = this.hitTest(event);
		if (coordinateTarget === void 0) return;
		if (coordinateTarget === null) return null;
		return this.pathFromElement(coordinateTarget, excludeUtility) ?? null;
	}
	pathFromEventPath(path, excludeUtility) {
		if (excludeUtility && isGutterUtilityPath(path)) return;
		for (const element of path) if (element instanceof Element) return this.pathFromElement(element, excludeUtility);
	}
	pathFromElement(element, excludeUtility) {
		const path = getElementPath(element);
		if (excludeUtility && isGutterUtilityPath(path)) return;
		const row = closestSelectableRow(element);
		if (row != null) return getElementPath(row);
		return this.pathFromAnnotationSlot(element);
	}
	pathFromAnnotationSlot(element) {
		const annotatedLine = annotationRowFromSlot(element)?.previousElementSibling;
		if (annotatedLine instanceof HTMLElement && (annotatedLine.hasAttribute("data-line") || annotatedLine.hasAttribute("data-column-number"))) return getElementPath(annotatedLine);
		const point = selectionPointFromAnnotationSlotName(getAnnotationSlotName(element));
		if (point == null) return;
		const target = this.targetForSelectionPoint(point);
		return target != null ? getElementPath(target.lineElement) : void 0;
	}
	hitTest(event) {
		if (!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
		const root = this.pre?.getRootNode();
		const elementFromPointRoot = hasElementFromPoint(root) ? root : hasElementFromPoint(document) ? document : void 0;
		if (elementFromPointRoot == null) return;
		return elementFromPointRoot.elementFromPoint(event.clientX, event.clientY);
	}
	getLineIndex(lineNumber, side) {
		const { getLineIndex } = this.options;
		return getLineIndex != null ? getLineIndex(lineNumber, side) : [lineNumber - 1, lineNumber - 1];
	}
	getCurrentSelectionRange() {
		return this.proposedSelectedRange !== void 0 ? this.proposedSelectedRange : this.selectedRange;
	}
	clearProposedSelection() {
		this.proposedSelectedRange = void 0;
	}
	updateSelection(currentLine, side, emitChange = true) {
		const previousRange = this.getCurrentSelectionRange();
		let nextRange;
		if (currentLine == null) nextRange = null;
		else {
			const anchorSide = this.selectionAnchor?.side ?? side;
			const anchorLine = this.selectionAnchor?.lineNumber ?? currentLine;
			nextRange = this.buildSelectionRange(anchorLine, currentLine, anchorSide, side);
		}
		if (areSelectionsEqual(previousRange ?? void 0, nextRange ?? void 0)) return;
		this.selectedRangeHighlightSide = void 0;
		this.selectedRangeLineNumberOnly = false;
		if (this.options.controlledSelection === true) this.proposedSelectedRange = nextRange;
		else {
			this.selectedRange = nextRange;
			queueRender(this.renderSelection);
		}
		this.placeUtility();
		if (emitChange) this.notifySelectionChangeDelta();
	}
	getIndexesFromSelection(selectedRange, split) {
		if (this.pre == null) return;
		const startIndexes = this.getLineIndex(selectedRange.start, selectedRange.side);
		const finalIndexes = this.getLineIndex(selectedRange.end, selectedRange.endSide ?? selectedRange.side);
		return startIndexes != null && finalIndexes != null ? {
			start: split ? startIndexes[1] : startIndexes[0],
			end: split ? finalIndexes[1] : finalIndexes[0]
		} : void 0;
	}
	getSelectionRenderState() {
		return {
			selectedLines: {
				range: this.selectedRange,
				highlightSide: this.selectedRangeHighlightSide,
				lineNumberOnly: this.selectedRangeLineNumberOnly
			},
			editorActiveLine: {
				range: this.editorActiveLine == null ? null : {
					start: this.editorActiveLine,
					end: this.editorActiveLine,
					side: this.editorActiveLineSide
				},
				highlightSide: this.editorActiveLineSide,
				lineNumberOnly: this.editorLineNumberOnly
			}
		};
	}
	resolveLineRenderRange(state, split, source) {
		if (state.range == null) return;
		const rowRange = this.getIndexesFromSelection(state.range, split);
		if (rowRange == null) {
			console.error({
				rowRange,
				range: state.range
			});
			throw new Error(`InteractionManager.renderSelection: No valid ${source} rowRange`);
		}
		return rowRange;
	}
	getLineRenderColumns(selectedLines, selectedRowRange, editorActiveLine, editorRowRange) {
		if (this.pre == null || selectedRowRange == null && editorRowRange == null) return [];
		const { children: codeElements } = this.pre;
		if (codeElements.length > 2) {
			console.error(codeElements);
			throw new Error("InteractionManager.renderSelection: Somehow there are more than 2 code elements...");
		}
		const columns = [];
		for (const code of codeElements) {
			const side = code.hasAttribute("data-deletions") ? "deletions" : code.hasAttribute("data-additions") ? "additions" : void 0;
			const renderSelectedLines = selectedLines != null && selectedRowRange != null && (selectedLines.highlightSide == null || side == null || selectedLines.highlightSide === side);
			const renderEditorActiveLine = editorActiveLine != null && editorRowRange != null && (editorActiveLine.highlightSide == null || side == null || editorActiveLine.highlightSide === side);
			if (!renderSelectedLines && !renderEditorActiveLine) continue;
			const [gutter, content] = code.children;
			if (!(gutter instanceof HTMLElement) || !(content instanceof HTMLElement)) throw new Error("InteractionManager.renderSelection: missing gutter or content element");
			if (content.children.length !== gutter.children.length) throw new Error("InteractionManager.renderSelection: gutter and content children dont match, something is wrong");
			columns.push({
				content,
				gutter,
				renderEditorActiveLine,
				renderSelectedLines
			});
		}
		return columns;
	}
	renderSelection = () => {
		dequeueRender(this.renderSelection);
		const renderState = this.getSelectionRenderState();
		if (this.pre == null) return;
		const { editorActiveLine, selectedLines } = renderState;
		const selectedLinesChanged = !areLineRenderStatesEqual(this.renderedSelectedLinesState, selectedLines);
		const editorActiveLineChanged = !areLineRenderStatesEqual(this.renderedEditorActiveLineState, editorActiveLine);
		if (!selectedLinesChanged && !editorActiveLineChanged) return;
		if (selectedLinesChanged) this.renderedSelectedLinesState = void 0;
		if (editorActiveLineChanged) this.renderedEditorActiveLineState = void 0;
		const split = this.pre.getAttribute("data-diff-type") === "split";
		const selectedRowRange = !selectedLinesChanged ? void 0 : this.resolveLineRenderRange(selectedLines, split, "selected-lines");
		const editorRowRange = !editorActiveLineChanged ? void 0 : this.resolveLineRenderRange(editorActiveLine, split, "editor-active-line");
		const columns = this.getLineRenderColumns(selectedLinesChanged ? selectedLines : void 0, selectedRowRange, editorActiveLineChanged ? editorActiveLine : void 0, editorRowRange);
		const selectedLinesComplete = selectedLines.range == null || columns.some((column) => column.renderSelectedLines);
		const editorActiveLineComplete = editorActiveLine.range == null || columns.some((column) => column.renderEditorActiveLine);
		if (selectedLinesChanged) {
			this.clearMarks("data-selected-line", this.markedSelectedElements);
			this.markedSelectedElements = [];
		}
		if (editorActiveLineChanged) {
			this.clearMarks("data-editor-active-line", this.markedEditorActiveElements);
			this.markedEditorActiveElements = [];
		}
		const selectedFirst = selectedRowRange == null ? void 0 : Math.min(selectedRowRange.start, selectedRowRange.end);
		const selectedLast = selectedRowRange == null ? void 0 : Math.max(selectedRowRange.start, selectedRowRange.end);
		const selectedIsSingle = selectedFirst === selectedLast;
		const editorLineIndex = editorRowRange?.start;
		for (const column of columns) {
			const { content, gutter, renderEditorActiveLine, renderSelectedLines } = column;
			const finalLineIndex = Math.max(renderSelectedLines ? selectedLast ?? -1e400 : -1e400, renderEditorActiveLine ? editorLineIndex ?? -1e400 : -1e400);
			const len = content.children.length;
			for (let i = 0; i < len; i++) {
				const contentElement = content.children[i];
				const gutterElement = gutter.children[i];
				if (!(contentElement instanceof HTMLElement) || !(gutterElement instanceof HTMLElement)) continue;
				const lineIndex = this.parseLineIndex(contentElement, split);
				if ((lineIndex ?? 0) > finalLineIndex) break;
				if (lineIndex == null) continue;
				if (renderSelectedLines && selectedFirst != null && selectedLast != null && lineIndex >= selectedFirst && lineIndex <= selectedLast) {
					let attributeValue = selectedIsSingle ? "single" : lineIndex === selectedFirst ? "first" : lineIndex === selectedLast ? "last" : "";
					this.markSelected(gutterElement, attributeValue);
					if (!selectedLines.lineNumberOnly) {
						this.markSelected(contentElement, attributeValue);
						if (gutterElement.nextSibling instanceof HTMLElement && contentElement.nextSibling instanceof HTMLElement && (contentElement.nextSibling.hasAttribute("data-line-annotation") || contentElement.nextSibling.hasAttribute("data-merge-conflict-actions"))) {
							if (selectedIsSingle) {
								attributeValue = "last";
								this.markSelected(contentElement, "first");
							} else if (lineIndex === selectedFirst) attributeValue = "";
							else if (lineIndex === selectedLast) this.markSelected(contentElement, "");
							this.markSelected(contentElement.nextSibling, attributeValue);
							this.markSelected(gutterElement.nextSibling, attributeValue);
						}
					}
				}
				if (renderEditorActiveLine && lineIndex === editorLineIndex) {
					this.markEditorActive(gutterElement);
					if (!editorActiveLine.lineNumberOnly) this.markEditorActive(contentElement);
				}
			}
		}
		if (selectedLinesChanged && selectedLinesComplete) this.renderedSelectedLinesState = selectedLines;
		if (editorActiveLineChanged && editorActiveLineComplete) this.renderedEditorActiveLineState = editorActiveLine;
	};
	clearMarks(attribute, marked) {
		const elements = marked ?? this.pre?.querySelectorAll(`[${attribute}]`) ?? [];
		for (const element of elements) element.removeAttribute(attribute);
	}
	markSelected(element, value) {
		element.setAttribute("data-selected-line", value);
		this.markedSelectedElements?.push(element);
	}
	markEditorActive(element) {
		element.setAttribute("data-editor-active-line", "");
		this.markedEditorActiveElements?.push(element);
	}
	notifySelectionCommitted(range) {
		this.options.onLineSelected?.(range);
	}
	notifySelectionChangeDelta() {
		this.options.onLineSelectionChange?.(this.getCurrentSelectionRange() ?? null);
	}
	notifySelectionStart(range) {
		this.options.onLineSelectionStart?.(range);
	}
	notifySelectionEnd(range) {
		this.options.onLineSelectionEnd?.(range);
	}
	toEventBaseProps(target) {
		if (this.mode === "file") return {
			type: "line",
			lineElement: target.lineElement,
			lineNumber: target.lineNumber,
			numberColumn: target.numberColumn,
			numberElement: target.numberElement
		};
		return {
			type: "diff-line",
			annotationSide: target.side,
			lineType: target.lineType,
			lineElement: target.lineElement,
			numberElement: target.numberElement,
			lineNumber: target.lineNumber,
			numberColumn: target.numberColumn
		};
	}
	toTokenEventBaseProps({ lineCharEnd, lineCharStart, lineNumber, side, tokenElement, tokenText }) {
		if (this.mode === "file") return {
			type: "token",
			lineCharEnd,
			lineCharStart,
			lineNumber,
			tokenElement,
			tokenText
		};
		return {
			type: "token",
			lineCharEnd,
			lineCharStart,
			lineNumber,
			side,
			tokenElement,
			tokenText
		};
	}
	buildSelectedLineRange(anchor, current) {
		return this.buildSelectionRange(anchor.lineNumber, current.lineNumber, anchor.side, current.side);
	}
	buildSelectionRange(start, end, side, endSide) {
		return {
			start,
			end,
			...side != null ? { side } : {},
			...side !== endSide && endSide != null ? { endSide } : {}
		};
	}
	resolvePointerTarget(path) {
		let numberColumn = false;
		let lineType;
		let codeElement;
		let lineElement;
		let lineIndexValue;
		let numberElement;
		let tokenElement;
		let tokenInfo;
		let expandInfo;
		let lineExpansion;
		let lineNumber;
		let mergeConflictActionTarget;
		for (const element of path) {
			if (!(element instanceof HTMLElement)) continue;
			if (mergeConflictActionTarget == null && element.hasAttribute("data-merge-conflict-action")) {
				const resolutionValue = element.getAttribute("data-merge-conflict-action") ?? void 0;
				const conflictIndexValue = element.getAttribute("data-merge-conflict-conflict-index") ?? void 0;
				const conflictIndex = conflictIndexValue != null ? Number.parseInt(conflictIndexValue, 10) : NaN;
				if (isMergeConflictResolution(resolutionValue) && Number.isFinite(conflictIndex)) mergeConflictActionTarget = {
					kind: "merge-conflict-action",
					resolution: resolutionValue,
					conflictIndex
				};
			}
			if (tokenElement == null && element.hasAttribute("data-char")) {
				tokenElement = element;
				const startAttr = element.getAttribute("data-char");
				if (startAttr != null) {
					const lineCharStart = Number.parseInt(startAttr, 10);
					if (!Number.isNaN(lineCharStart)) {
						const tokenText = element.textContent ?? "";
						const lineCharEnd = lineCharStart + tokenText.length;
						if (tokenText.trim() !== "" || this.options.enableTokenInteractionsOnWhitespace === true) tokenInfo = {
							tokenElement,
							lineCharStart,
							lineCharEnd,
							tokenText
						};
						continue;
					}
				}
			}
			const columnNumber = numberElement == null ? element.getAttribute("data-column-number") ?? void 0 : void 0;
			if (columnNumber != null) {
				numberElement = element;
				lineNumber = Number.parseInt(columnNumber, 10);
				numberColumn = true;
				lineType = getLineTypeFromElement(element);
				lineIndexValue = element.getAttribute("data-line-index") ?? void 0;
				continue;
			}
			const lineAttr = lineElement == null ? element.getAttribute("data-line") ?? void 0 : void 0;
			if (lineAttr != null) {
				lineElement = element;
				lineNumber = Number.parseInt(lineAttr, 10);
				lineType = getLineTypeFromElement(element);
				lineIndexValue = element.getAttribute("data-line-index") ?? void 0;
				continue;
			}
			if (element.hasAttribute("data-expand-line")) {
				const { additionLineNumber, deletionLineNumber } = element.dataset;
				lineExpansion = {
					additionLineNumber: additionLineNumber != null ? Number(additionLineNumber) : void 0,
					deletionLineNumber: deletionLineNumber != null ? Number(deletionLineNumber) : void 0
				};
				continue;
			}
			if (expandInfo == null && (element.hasAttribute("data-expand-button") || element.hasAttribute("data-unmodified-lines"))) {
				expandInfo = {
					hunkIndex: void 0,
					direction: (() => {
						if (element.hasAttribute("data-expand-up")) return "up";
						if (element.hasAttribute("data-expand-down")) return "down";
						return "both";
					})(),
					all: element.hasAttribute("data-expand-all-button")
				};
				continue;
			}
			const expandIndexValue = expandInfo != null ? element.getAttribute("data-expand-index") ?? void 0 : void 0;
			if (expandInfo != null && expandIndexValue != null) {
				const expandIndex = Number.parseInt(expandIndexValue, 10);
				if (!Number.isNaN(expandIndex)) expandInfo.hunkIndex = expandIndex;
				continue;
			}
			if (codeElement == null && element.hasAttribute("data-code")) {
				codeElement = element;
				break;
			}
		}
		if (mergeConflictActionTarget != null) return mergeConflictActionTarget;
		if (expandInfo?.hunkIndex != null) return {
			type: "line-info",
			hunkIndex: expandInfo.hunkIndex,
			direction: expandInfo.direction,
			all: expandInfo.all,
			side: codeElement?.hasAttribute("data-additions") === true ? "additions" : "deletions"
		};
		lineElement ??= lineIndexValue != null ? queryHTMLElement(codeElement, `[data-line][data-line-index="${lineIndexValue}"]`) : void 0;
		numberElement ??= lineIndexValue != null ? queryHTMLElement(codeElement, `[data-column-number][data-line-index="${lineIndexValue}"]`) : void 0;
		if (codeElement == null || lineElement == null || numberElement == null || lineType == null || lineNumber == null || Number.isNaN(lineNumber)) return;
		const splitLineIndex = this.parseLineIndex(lineElement, this.isSplitDiff());
		if (lineExpansion != null) return {
			kind: "expand-line",
			lineType,
			lineElement,
			lineNumber,
			numberColumn,
			numberElement,
			side: this.mode === "file" ? void 0 : getAnnotationSide(lineType, codeElement),
			splitLineIndex,
			expansion: lineExpansion
		};
		if (tokenInfo != null) {
			if (this.mode === "file") return {
				kind: "token",
				lineType,
				lineElement,
				lineNumber,
				numberColumn,
				numberElement,
				side: void 0,
				splitLineIndex,
				...tokenInfo
			};
			return {
				kind: "token",
				lineType,
				lineElement,
				lineNumber,
				numberColumn,
				numberElement,
				side: getAnnotationSide(lineType, codeElement),
				splitLineIndex,
				...tokenInfo
			};
		}
		if (this.mode === "file") return {
			kind: "line",
			lineType,
			lineElement,
			lineNumber,
			numberColumn,
			numberElement,
			side: void 0,
			splitLineIndex
		};
		return {
			kind: "line",
			lineType,
			lineElement,
			lineNumber,
			numberColumn,
			numberElement,
			side: getAnnotationSide(lineType, codeElement),
			splitLineIndex
		};
	}
	isSplitDiff() {
		return this.pre?.getAttribute("data-diff-type") === "split";
	}
	parseLineIndex(element, split) {
		const lineIndexes = (element.getAttribute("data-line-index") ?? "").split(",").map((value) => Number.parseInt(value, 10)).filter((value) => !Number.isNaN(value));
		if (split && lineIndexes.length === 2) return lineIndexes[1];
		if (!split) return lineIndexes[0];
	}
};
function pluckInteractionOptions({ enableTokenInteractionsOnWhitespace, enableGutterUtility, lineHoverHighlight, onGutterUtilityClick, onLineClick, onLineEnter, onLineLeave, onLineNumberClick, onTokenClick, onTokenEnter, onTokenLeave, renderGutterUtility, __debugPointerEvents, enableLineSelection, controlledSelection, onLineSelected, onLineSelectionStart, onLineSelectionChange, onLineSelectionEnd }, onLineExpand, onHunkExpand, getLineIndex, onMergeConflictActionClick) {
	return {
		enableTokenInteractionsOnWhitespace,
		enableGutterUtility: resolveEnableGutterUtilityOption({
			enableGutterUtility,
			renderGutterUtility,
			onGutterUtilityClick
		}),
		usesCustomGutterUtility: renderGutterUtility != null,
		lineHoverHighlight,
		onGutterUtilityClick,
		onLineExpand,
		onHunkExpand,
		onMergeConflictActionClick,
		onLineClick,
		onLineEnter,
		onLineLeave,
		onLineNumberClick,
		onTokenClick,
		onTokenEnter,
		onTokenLeave,
		__debugPointerEvents,
		enableLineSelection,
		controlledSelection,
		onLineSelected,
		onLineSelectionStart,
		onLineSelectionChange,
		onLineSelectionEnd,
		getLineIndex
	};
}
function resolveEnableGutterUtilityOption({ enableGutterUtility, renderGutterUtility, onGutterUtilityClick }) {
	if (onGutterUtilityClick != null && renderGutterUtility != null) throw new Error("Cannot use both 'onGutterUtilityClick' and 'renderGutterUtility'. Use only one gutter utility API.");
	return enableGutterUtility ?? false;
}
function isLinePointerTarget(target) {
	return target != null && "kind" in target && target.kind === "line";
}
function isTokenPointerTarget(target) {
	return target != null && "kind" in target && target.kind === "token";
}
function isHoverableLinePointerTarget(target) {
	return isLinePointerTarget(target) || isTokenPointerTarget(target) || isLineExpandPointerTarget(target);
}
function isLineExpandPointerTarget(target) {
	return target != null && "kind" in target && target.kind === "expand-line";
}
function isExpandoPointerTarget(target) {
	return "type" in target && target.type === "line-info";
}
function isMergeConflictActionPointerTarget(target) {
	return "kind" in target && target.kind === "merge-conflict-action";
}
function isMergeConflictResolution(value) {
	return value === "current" || value === "incoming" || value === "both";
}
function queryHTMLElement(parent, query) {
	const element = parent?.querySelector(query);
	return element instanceof HTMLElement ? element : void 0;
}
function getElementPath(element) {
	const path = [];
	let current = element;
	while (current != null) {
		path.push(current);
		current = current.parentNode;
	}
	return path;
}
function closestSelectableRow(element) {
	const row = element.closest("[data-line], [data-column-number]");
	if (row instanceof HTMLElement) return row;
	const annotationRow = element.closest("[data-line-annotation], [data-gutter-buffer=\"annotation\"]");
	if (!(annotationRow instanceof HTMLElement)) return;
	const previousRow = annotationRow.previousElementSibling;
	return previousRow instanceof HTMLElement && (previousRow.hasAttribute("data-line") || previousRow.hasAttribute("data-column-number")) ? previousRow : void 0;
}
function annotationRowFromSlot(element) {
	const slotted = element.closest("[slot^=\"annotation-\"]");
	const row = (slotted instanceof HTMLElement && slotted.assignedSlot != null ? slotted.assignedSlot : element.tagName === "SLOT" ? element : void 0)?.closest("[data-line-annotation]");
	return row instanceof HTMLElement ? row : void 0;
}
function getAnnotationSlotName(element) {
	const slottedElement = element.closest("[slot^=\"annotation-\"]");
	if (slottedElement instanceof HTMLElement) return slottedElement.getAttribute("slot") ?? void 0;
	if (element instanceof HTMLElement) {
		const slotName = element.getAttribute("name") ?? void 0;
		return slotName != null && slotName.startsWith("annotation-") ? slotName : void 0;
	}
}
function selectionPointFromAnnotationSlotName(slotName) {
	if (slotName == null) return;
	const match = /^annotation-(?:(additions|deletions)-)?(\d+)$/.exec(slotName);
	if (match == null) return;
	const lineNumber = Number.parseInt(match[2], 10);
	if (!Number.isFinite(lineNumber) || lineNumber <= 0) return;
	return {
		lineNumber,
		side: match[1]
	};
}
function hasElementFromPoint(value) {
	return value != null && typeof value.elementFromPoint === "function";
}
function areSelectionRangesEqual(first, second) {
	return first === second || areSelectionsEqual(first ?? void 0, second ?? void 0);
}
function areLineRenderStatesEqual(first, second) {
	return first?.highlightSide === second.highlightSide && first?.lineNumberOnly === second.lineNumberOnly && areSelectionRangesEqual(first?.range ?? null, second.range);
}
function getAnnotationSide(lineType, codeElement) {
	switch (lineType) {
		case "change-deletion": return "deletions";
		case "change-addition": return "additions";
		default: return codeElement.hasAttribute("data-deletions") ? "deletions" : "additions";
	}
}
function getLineTypeFromElement(element) {
	const lineType = element.getAttribute("data-line-type");
	if (lineType == null) return;
	switch (lineType) {
		case "change-deletion":
		case "change-addition":
		case "context":
		case "context-expanded": return lineType;
		default: return;
	}
}
function debugLogIfEnabled(debugLogType = "none", logIfType, ...args) {
	switch (debugLogType) {
		case "none": return;
		case "both": break;
		case "click":
			if (logIfType !== "click") return;
			break;
		case "move": if (logIfType !== "move") return;
	}
	console.log(...args);
}
// node_modules/@pierre/diffs/dist/utils/platform.js
var _isSafari = void 0;
var _firefoxVersion = void 0;
function isSafari() {
	return _isSafari ??= "safari" in window && "pushNotification" in window.safari || /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
}
function getFirefoxVersion() {
	return _firefoxVersion ??= Number(/\bFirefox\/(\d+)/.exec(navigator.userAgent)?.[1] ?? 0);
}
// node_modules/@pierre/diffs/dist/utils/cssZoom.js
function getCSSZoom(element) {
	return element.currentCSSZoom ?? 1;
}
function observedLayoutSize(target, size) {
	const version = getFirefoxVersion();
	return version >= 126 && version < 141 ? size / getCSSZoom(target) : size;
}
function layoutHeight(element, zoom = getCSSZoom(element)) {
	const measured = element.getBoundingClientRect().height;
	if (zoom === 1) return measured;
	const height = measured / zoom;
	const rounded = Math.round(height);
	return Math.abs(height - rounded) < 1e-4 ? rounded : height;
}
// node_modules/@pierre/diffs/dist/managers/ResizeManager.js
var ResizeManager = class ResizeManager {
	static resizeObserver;
	static managersByElement = /* @__PURE__ */ new Map();
	static getResizeObserver() {
		const resizeObserver = ResizeManager.resizeObserver ?? new ResizeObserver(ResizeManager.handleSharedResizeEntries);
		ResizeManager.resizeObserver = resizeObserver;
		return resizeObserver;
	}
	static handleSharedResizeEntries(entries) {
		const entriesByManager = /* @__PURE__ */ new Map();
		for (const entry of entries) {
			const manager = ResizeManager.managersByElement.get(entry.target);
			if (manager == null) continue;
			const managerEntries = entriesByManager.get(manager);
			if (managerEntries == null) entriesByManager.set(manager, [entry]);
			else managerEntries.push(entry);
		}
		for (const [manager, managerEntries] of entriesByManager) manager.handleResizeEntries(managerEntries);
	}
	observedNodes = /* @__PURE__ */ new Map();
	setup(pre, { disableAnnotations, columnVariables = "apply" }) {
		const annotationUpdates = /* @__PURE__ */ new Set();
		const applyColumnVariables = columnVariables === "apply";
		let columnCount = 0;
		const observedNodes = new Map(this.observedNodes);
		this.observedNodes.clear();
		for (const element of pre.children) {
			if (columnCount === 2) break;
			const codeElement = (() => {
				if (element instanceof HTMLElement && element.tagName === "CODE") return element;
			})();
			if (codeElement == null) continue;
			columnCount++;
			let item = observedNodes.get(codeElement);
			if (item != null && item.type !== "code") throw new Error("ResizeManager.setup: somehow a code node is being used for an annotation, should be impossible");
			let numberElement = codeElement.firstElementChild;
			if (!(numberElement instanceof HTMLElement)) numberElement = null;
			if (item != null) {
				this.observedNodes.set(codeElement, item);
				observedNodes.delete(codeElement);
				if (item.numberElement !== numberElement) {
					if (item.numberElement != null) {
						this.unobserve(item.numberElement);
						observedNodes.delete(item.numberElement);
					}
					if (numberElement != null) {
						this.observe(numberElement);
						observedNodes.delete(numberElement);
						this.observedNodes.set(numberElement, item);
					}
					item.numberElement = numberElement;
					item.numberWidth = 0;
				} else if (item.numberElement != null) {
					observedNodes.delete(item.numberElement);
					this.observedNodes.set(item.numberElement, item);
				} else item.numberWidth = 0;
				syncColumnVariableMode(item, applyColumnVariables);
			} else {
				item = {
					type: "code",
					codeElement,
					numberElement,
					codeWidth: "auto",
					numberWidth: 0,
					applyColumnVariables
				};
				this.observedNodes.set(codeElement, item);
				this.observe(codeElement);
				if (numberElement != null) {
					this.observedNodes.set(numberElement, item);
					this.observe(numberElement);
				}
			}
		}
		if (columnCount > 1 && !disableAnnotations) {
			const annotationElements = pre.querySelectorAll("[data-line-annotation*=\",\"]");
			const elementMap = /* @__PURE__ */ new Map();
			for (const element of annotationElements) {
				if (!(element instanceof HTMLElement)) continue;
				const lineAnnotation = element.getAttribute("data-line-annotation") ?? "";
				if (!/^-?\d+,-?\d+$/.test(lineAnnotation)) {
					console.error("DiffFileRenderer.setupResizeObserver: Invalid element or annotation", {
						lineAnnotation,
						element
					});
					continue;
				}
				let pairs = elementMap.get(lineAnnotation);
				if (pairs == null) {
					pairs = [];
					elementMap.set(lineAnnotation, pairs);
				}
				pairs.push(element);
			}
			for (const [key, pair] of elementMap) {
				if (pair.length !== 2) {
					console.error("DiffFileRenderer.setupResizeObserver: Bad Pair", key, pair);
					continue;
				}
				const [container1, container2] = pair;
				const child1 = container1.firstElementChild;
				const child2 = container2.firstElementChild;
				if (!(container1 instanceof HTMLElement) || !(container2 instanceof HTMLElement) || !(child1 instanceof HTMLElement) || !(child2 instanceof HTMLElement)) continue;
				let item = observedNodes.get(child1);
				if (item != null) {
					if (item.type !== "annotations") throw new Error("ResizeManager.setup: an annotation child is observed as a code node");
					this.observedNodes.set(child1, item);
					this.observedNodes.set(child2, item);
					observedNodes.delete(child1);
					observedNodes.delete(child2);
					const child1Height = layoutHeight(child1);
					const child2Height = layoutHeight(child2);
					if (child1Height !== item.column1.childHeight || child2Height !== item.column2.childHeight) {
						item.column1.childHeight = child1Height;
						item.column2.childHeight = child2Height;
						annotationUpdates.add({
							child1,
							child2,
							item,
							newHeight: Math.max(child1Height, child2Height)
						});
					}
					continue;
				}
				const child1Height = layoutHeight(child1);
				const child2Height = layoutHeight(child2);
				item = {
					type: "annotations",
					column1: {
						container: container1,
						child: child1,
						childHeight: child1Height
					},
					column2: {
						container: container2,
						child: child2,
						childHeight: child2Height
					},
					currentHeight: "auto"
				};
				annotationUpdates.add({
					child1,
					child2,
					item,
					newHeight: Math.max(child1Height, child2Height)
				});
			}
			for (const pendingUpdate of annotationUpdates) {
				this.applyNewHeight(pendingUpdate.item, pendingUpdate.newHeight);
				this.observedNodes.set(pendingUpdate.child1, pendingUpdate.item);
				this.observedNodes.set(pendingUpdate.child2, pendingUpdate.item);
				this.observe(pendingUpdate.child1);
				this.observe(pendingUpdate.child2);
			}
			annotationUpdates.clear();
		}
		const pairedContainers = /* @__PURE__ */ new Set();
		for (const item of this.observedNodes.values()) if (item.type === "annotations") {
			pairedContainers.add(item.column1.container);
			pairedContainers.add(item.column2.container);
		}
		for (const [element, item] of observedNodes) {
			this.unobserve(element);
			if (item.type === "code") cleanupStaleCodeItem(item);
			else cleanupStaleAnnotationItem(item, pairedContainers);
		}
		observedNodes.clear();
	}
	cleanUp() {
		for (const element of this.observedNodes.keys()) this.unobserve(element);
		this.observedNodes.clear();
	}
	observe(element) {
		const { managersByElement } = ResizeManager;
		const owner = managersByElement.get(element);
		if (owner === this) return;
		else if (owner != null && owner !== this) throw new Error("ResizeManager.observe: element is already owned by another ResizeManager");
		managersByElement.set(element, this);
		ResizeManager.getResizeObserver().observe(element);
	}
	unobserve(element) {
		const { managersByElement, resizeObserver } = ResizeManager;
		const owner = managersByElement.get(element);
		if (owner == null) return;
		else if (owner !== this) throw new Error("ResizeManager.unobserve: element is owned by another ResizeManager");
		managersByElement.delete(element);
		resizeObserver?.unobserve(element);
		if (resizeObserver != null && managersByElement.size === 0) {
			resizeObserver.disconnect();
			ResizeManager.resizeObserver = void 0;
		}
	}
	handleResizeEntries(entries) {
		const codeUpdates = /* @__PURE__ */ new Map();
		const annotationUpdates = /* @__PURE__ */ new Set();
		for (const entry of entries) {
			const { target, borderBoxSize, contentBoxSize } = entry;
			if (!(target instanceof HTMLElement)) {
				console.error("ResizeManager.handleResizeEntries: Invalid element for ResizeObserver", entry);
				continue;
			}
			const item = this.observedNodes.get(target);
			if (item == null) {
				console.error("ResizeManager.handleResizeEntries: Not a valid observed node", entry);
				continue;
			}
			if (item.type === "annotations") {
				const column = (() => {
					if (target === item.column1.child) return item.column1;
					if (target === item.column2.child) return item.column2;
				})();
				if (column == null) {
					console.error(`ResizeManager.handleResizeEntries: Couldn't find a column for`, {
						item,
						target
					});
					continue;
				}
				column.childHeight = observedLayoutSize(target, borderBoxSize[0].blockSize);
				annotationUpdates.add(item);
			} else if (item.type === "code") {
				const update = codeUpdates.get(item) ?? {};
				const inlineSize = observedLayoutSize(target, contentBoxSize[0].inlineSize);
				if (target === item.codeElement) update.codeInlineSize = inlineSize;
				else if (target === item.numberElement) update.numberInlineSize = inlineSize;
				codeUpdates.set(item, update);
			}
		}
		this.applyAnnotationUpdates(annotationUpdates);
		annotationUpdates.clear();
		this.applyColumnUpdates(codeUpdates);
		codeUpdates.clear();
	}
	applyAnnotationUpdates(annotationUpdates) {
		for (const item of annotationUpdates) this.applyNewHeight(item, Math.max(item.column1.childHeight, item.column2.childHeight));
	}
	applyColumnUpdates = (queuedUpdates) => {
		for (const [item, update] of queuedUpdates) {
			const nextCodeWidth = update.codeInlineSize != null ? resolveCodeWidth(update.codeInlineSize) : item.codeWidth;
			const nextNumberWidth = update.numberInlineSize != null ? resolveNumberWidth(update.numberInlineSize) : item.numberWidth;
			const codeWidthChanged = nextCodeWidth !== item.codeWidth;
			const numberWidthChanged = nextNumberWidth !== item.numberWidth;
			if (!codeWidthChanged && !numberWidthChanged) continue;
			item.codeWidth = nextCodeWidth;
			item.numberWidth = nextNumberWidth;
			if (item.applyColumnVariables) applyCodeColumnVariables(item, {
				codeWidthChanged,
				numberWidthChanged
			});
		}
	};
	applyNewHeight(item, newHeight) {
		if (newHeight !== item.currentHeight) {
			item.currentHeight = Math.max(newHeight, 0);
			item.column1.container.style.setProperty("--diffs-annotation-min-height", `${item.currentHeight}px`);
			item.column2.container.style.setProperty("--diffs-annotation-min-height", `${item.currentHeight}px`);
		}
	}
};
function resolveCodeWidth(inlineSize) {
	const width = Math.max(Math.floor(inlineSize), 0);
	return width === 0 ? "auto" : width;
}
function resolveNumberWidth(inlineSize) {
	return Math.max(Math.ceil(inlineSize), 0);
}
function syncColumnVariableMode(item, applyColumnVariables) {
	if (item.applyColumnVariables === applyColumnVariables) return;
	item.applyColumnVariables = applyColumnVariables;
	if (applyColumnVariables) applyCodeColumnVariables(item, {
		codeWidthChanged: true,
		numberWidthChanged: true
	});
	else removeCodeColumnVariables(item);
}
function applyCodeColumnVariables(item, { codeWidthChanged, numberWidthChanged }) {
	const { codeElement, codeWidth, numberWidth } = item;
	if (codeWidthChanged) codeElement.style.setProperty("--diffs-column-width", `${typeof codeWidth === "number" ? `${codeWidth}px` : "auto"}`);
	if (numberWidthChanged) codeElement.style.setProperty("--diffs-column-number-width", `${numberWidth === 0 ? "auto" : `${numberWidth}px`}`);
	if (codeWidthChanged || numberWidthChanged && codeWidth !== "auto") {
		const targetWidth = typeof codeWidth === "number" ? Math.max(codeWidth - numberWidth, 0) : 0;
		codeElement.style.setProperty("--diffs-column-content-width", `${targetWidth > 0 ? `${targetWidth}px` : "auto"}`);
	}
}
function removeCodeColumnVariables(item) {
	item.codeElement.style.removeProperty("--diffs-column-content-width");
	item.codeElement.style.removeProperty("--diffs-column-number-width");
	item.codeElement.style.removeProperty("--diffs-column-width");
}
function cleanupStaleCodeItem(item) {
	if (item.codeElement.isConnected) removeCodeColumnVariables(item);
}
function cleanupStaleAnnotationItem(item, pairedContainers) {
	for (const { container } of [item.column1, item.column2]) if (container.isConnected && !pairedContainers.has(container)) container.style.removeProperty("--diffs-annotation-min-height");
}
// node_modules/@pierre/diffs/dist/highlighter/languages/areLanguagesAttached.js
function areLanguagesAttached(languages, highlighter) {
	const names = Array.isArray(languages) ? languages : [languages];
	if (highlighter != null) return highlighter.hasLoadedLanguages(names);
	return names.every((name) => name === "text" || name === "ansi" || AttachedLanguages.has(name));
}
// node_modules/@pierre/diffs/dist/utils/areRenderRangesEqual.js
function areRenderRangesEqual(renderRangeA, renderRangeB) {
	if (renderRangeA == null || renderRangeB == null) return renderRangeA === renderRangeB;
	return renderRangeA.startingLine === renderRangeB.startingLine && renderRangeA.totalLines === renderRangeB.totalLines && renderRangeA.bufferBefore === renderRangeB.bufferBefore && renderRangeA.bufferAfter === renderRangeB.bufferAfter;
}
// node_modules/@pierre/diffs/dist/utils/createAnnotationElement.js
function createAnnotationElement(span) {
	return createHastElement({
		tagName: "div",
		children: [createHastElement({
			tagName: "div",
			children: span.annotations?.map((slotId) => createHastElement({
				tagName: "slot",
				properties: { name: slotId }
			})),
			properties: { "data-annotation-content": "" }
		})],
		properties: { "data-line-annotation": `${span.hunkIndex},${span.lineIndex}` }
	});
}
// node_modules/@pierre/diffs/dist/layout/RowCells.js
/**
* Builds the gutter and content cells of rows, and caches them. A cell built
* from the same inputs as last render is returned as the same object, which
* is how the reconciler knows it can leave the row's DOM alone.
*/
var RowCells = class {
	#stamped = /* @__PURE__ */ new WeakMap();
	#gutters = /* @__PURE__ */ new Map();
	#fixedRows = /* @__PURE__ */ new Map();
	/**
	* The content cell of a line: `row` with its line attributes. Reuses the
	* last cell while the attributes match. `readOnly` marks a line the caret
	* must not enter.
	*/
	line(row, contentProperties, lineNumber, altLineNumber, lineIndexText, readOnly = false) {
		const cached = this.#stamped.get(row);
		if (cached != null && cached.lineNumber === lineNumber && cached.altLineNumber === altLineNumber && cached.lineIndexText === lineIndexText && cached.readOnly === readOnly && arePropertiesEqual(cached.contentProperties, contentProperties)) return cached.row;
		const properties = {
			...row.properties,
			"data-line": lineNumber,
			"data-alt-line": altLineNumber,
			"data-line-type": contentProperties?.["data-line-type"] ?? row.properties["data-line-type"],
			"data-line-index": lineIndexText,
			...contentProperties
		};
		if (readOnly) properties.contenteditable = "false";
		const stamped = {
			...row,
			properties
		};
		this.#stamped.set(row, {
			contentProperties,
			lineNumber,
			altLineNumber,
			lineIndexText,
			readOnly,
			row: stamped
		});
		return stamped;
	}
	/**
	* The gutter cell of the line with `key`, reused while its number, type
	* and properties match, whatever happened to the line's text.
	*/
	gutter(key, lineType, lineNumber, lineIndexText, properties = {}) {
		const cached = this.#gutters.get(key);
		if (cached != null && cached.lineType === lineType && cached.lineNumber === lineNumber && cached.lineIndexText === lineIndexText && arePropertiesEqual(cached.properties, properties)) return cached.cell;
		const cell = createGutterItem(lineType, lineNumber, lineIndexText, properties);
		if (cached != null && cached.lineNumber === lineNumber) cell.children = cached.cell.children;
		this.#gutters.set(key, {
			lineType,
			lineNumber,
			lineIndexText,
			properties,
			cell
		});
		return cell;
	}
	/** Pushes a row that is not built from a line, reusing it while its signature matches. */
	fixedRow(column, key, signature, create) {
		let fixed = this.#fixedRows.get(key);
		const messagesVersion = i18n.version;
		if (fixed == null || fixed.signature !== signature || fixed.messagesVersion !== messagesVersion) {
			fixed = {
				signature,
				messagesVersion,
				...create()
			};
			this.#fixedRows.set(key, fixed);
		}
		pushRow(column, {
			key,
			gutter: fixed.gutter,
			content: fixed.content
		});
	}
	/**
	* Drops the rows kept for lines an edit removed: their gutter cells, their
	* annotation rows and the buffers that followed them.
	*/
	forgetLines(ids) {
		for (const id of ids) {
			this.#gutters.delete(`a${id}`);
			this.#fixedRows.delete(`ann:a${id}`);
			this.#fixedRows.delete(`buf:a${id}`);
			this.#fixedRows.delete(`buf:ann:a${id}`);
		}
	}
};
function createColumn() {
	return {
		specs: [],
		lastKey: void 0
	};
}
function pushRow(column, spec) {
	column.specs.push(spec);
	column.lastKey = spec.key;
}
function readOnly(cell) {
	return {
		...cell,
		properties: {
			...cell.properties,
			contenteditable: "false"
		}
	};
}
function arePropertiesEqual(a, b) {
	if (a === b) return true;
	if (a == null || b == null) return false;
	let count = 0;
	for (const key in a) {
		if (a[key] !== b[key]) return false;
		count++;
	}
	for (const _key in b) count--;
	return count === 0;
}
// node_modules/@pierre/diffs/dist/utils/includesFileAnnotations.js
function getFileAnnotations(annotations) {
	const fileAnnotations = annotations[0];
	return fileAnnotations != null && fileAnnotations.length > 0 ? fileAnnotations : void 0;
}
function shouldRenderFileAnnotations(renderRange) {
	return renderRange.startingLine === 0 && renderRange.totalLines > 0;
}
// node_modules/@pierre/diffs/dist/utils/computeFileOffsets.js
var LINE_FEED = 10;
var CARRIAGE_RETURN = 13;
var DENSE_LINE_BREAK_BLOCK_SIZE = 4;
var DENSE_LINE_BREAK_BLOCK_SPAN = 40;
/**
* Computes line start offsets for a string.
*/
function computeLineOffsets(contents) {
	const offsets = [0];
	let carriageReturn = contents.indexOf("\r");
	let lineFeed = contents.indexOf("\n");
	let blockStart = 0;
	let blockBreaks = 0;
	while (carriageReturn !== -1 || lineFeed !== -1) {
		let nextOffset;
		if (carriageReturn !== -1 && (lineFeed === -1 || carriageReturn < lineFeed)) {
			if (lineFeed === carriageReturn + 1) {
				nextOffset = lineFeed + 1;
				carriageReturn = contents.indexOf("\r", nextOffset);
				lineFeed = contents.indexOf("\n", nextOffset);
			} else {
				nextOffset = carriageReturn + 1;
				carriageReturn = contents.indexOf("\r", nextOffset);
			}
		} else {
			nextOffset = lineFeed + 1;
			lineFeed = contents.indexOf("\n", nextOffset);
		}
		offsets.push(nextOffset);
		if (++blockBreaks === DENSE_LINE_BREAK_BLOCK_SIZE) {
			if (nextOffset - blockStart <= DENSE_LINE_BREAK_BLOCK_SPAN) {
				for (let i = nextOffset; i < contents.length; i++) {
					const char = contents.charCodeAt(i);
					if (char === LINE_FEED || char === CARRIAGE_RETURN) {
						if (char === CARRIAGE_RETURN && i + 1 < contents.length && contents.charCodeAt(i + 1) === LINE_FEED) i++;
						offsets.push(i + 1);
					}
				}
				return offsets;
			}
			blockStart = nextOffset;
			blockBreaks = 0;
		}
	}
	return offsets;
}
/**
* Counts line breaks in a string, treating `\n`, `\r`, and `\r\n` the same way
* {@link computeLineOffsets} does (a `\r\n` pair is one break). Mirrors that
* scan but counts in a single pass instead of building and discarding an
* offsets array, so sizing the changed-line range for large edits stays cheap.
* A unit test asserts it stays in lockstep with `computeLineOffsets`.
*/
function countLineBreaks(contents) {
	let count = 0;
	for (let i = 0; i < contents.length; i++) {
		const char = contents.charCodeAt(i);
		if (char === LINE_FEED || char === CARRIAGE_RETURN) {
			if (char === CARRIAGE_RETURN && i + 1 < contents.length && contents.charCodeAt(i + 1) === LINE_FEED) i++;
			count++;
		}
	}
	return count;
}
/**
* Splits file contents into lines aligned with {@link computeLineOffsets}.
* Unlike splitFileContents, a trailing newline produces a final empty line.
*/
function linesFromFileContents(contents) {
	const offsets = computeLineOffsets(contents);
	const lineCount = offsets.length;
	const lines = new Array(lineCount);
	for (let i = 0; i < lineCount; i++) {
		const end = i + 1 < lineCount ? offsets[i + 1] : contents.length;
		lines[i] = contents.slice(offsets[i], end);
	}
	return lines;
}
// node_modules/@pierre/diffs/dist/model/documentLines.js
function readChangedLines(document, change) {
	const ranges = change.changedLineChanges?.some(([, , lineDelta]) => lineDelta !== 0) === true ? [[change.startLine, change.endLine]] : change.changedLineRanges;
	const lines = /* @__PURE__ */ new Map();
	for (const [start, end] of ranges) {
		const last = Math.min(end, document.lineCount - 1);
		if (last < start) continue;
		if (last === start) {
			lines.set(start, document.getLineText(start, true));
			continue;
		}
		const endPosition = last + 1 < document.lineCount ? {
			line: last + 1,
			character: 0
		} : {
			line: last,
			character: document.getLineText(last).length
		};
		const rangeLines = linesFromFileContents(document.getText({
			start: {
				line: start,
				character: 0
			},
			end: endPosition
		}));
		for (let line = start; line <= last; line++) lines.set(line, rangeLines[line - start]);
	}
	return lines;
}
function readAllLines(document) {
	const lines = [];
	let characterCount = 0;
	for (let line = 0; line < document.lineCount; line++) {
		const text = document.getLineText(line, true);
		lines.push(text);
		characterCount += text.length;
	}
	return {
		lines,
		characterCount
	};
}
// node_modules/@pierre/diffs/dist/model/LineMap.js
/**
* Gives every line of an edited document a stable id.
*
* Ids are what rows are keyed by: inserting a line gives the new line a fresh
* id while every line below keeps its id, so the rows below only change their
* line numbers.
*/
var LineMap = class {
	#ids;
	#nextId;
	#linesById;
	constructor(lineCount) {
		if (lineCount < 1) throw new Error("LineMap: a document has at least one line");
		this.#ids = Array.from({ length: lineCount }, (_, index) => index);
		this.#nextId = lineCount;
	}
	get lineCount() {
		return this.#ids.length;
	}
	/** The id of every line, in line order. */
	ids() {
		return this.#ids.slice();
	}
	idAt(line) {
		const id = this.#ids[line];
		if (id == null) throw new Error(`LineMap.idAt: line ${line} is out of range`);
		return id;
	}
	/** The line that currently has this id, or undefined when it was deleted. */
	lineOf(id) {
		let linesById = this.#linesById;
		if (linesById == null) {
			linesById = /* @__PURE__ */ new Map();
			for (const [line, lineId] of this.#ids.entries()) linesById.set(lineId, line);
			this.#linesById = linesById;
		}
		return linesById.get(id);
	}
	/**
	* Moves the ids through one document change. A line that stays keeps its
	* id, a line the change added gets a fresh one. Returns the ids of the
	* lines the change removed.
	*/
	applyChange(change) {
		const lineChanges = lineChangesOf(change);
		if (lineChanges.some(([, , lineDelta]) => lineDelta !== 0)) this.#linesById = void 0;
		const moved = moveLineEntries(this.#ids, lineChanges, () => this.#nextId++);
		this.#ids = moved.entries;
		if (this.#ids.length !== change.lineCount) throw new Error(`LineMap.applyChange: the document has ${change.lineCount} lines but the map has ${this.#ids.length}`);
		return moved.removed;
	}
};
// node_modules/@pierre/diffs/dist/utils/cleanLastNewline.js
function cleanLastNewline(contents) {
	let end = contents.length;
	if (contents.charCodeAt(end - 1) === 10) {
		end--;
		if (contents.charCodeAt(end - 1) === 13) end--;
	}
	return contents.slice(0, end);
}
// node_modules/@pierre/diffs/dist/rows/RowSource.js
/**
* Base rows for the rows the layout places: token spans and text, with no
* marks and no line attributes. Deletion rows come from the highlight result.
* Addition rows come from the editor's tokens when it has sent some for the
* line, else from the highlight result while the line's text is unchanged,
* else as plain text until tokens arrive. Rows are memoized on their inputs,
* so an unchanged line gives the same object back.
*/
var RowSource = class {
	#deletionRows = [];
	#additionRows = [];
	#additionLines = [];
	#rowsById;
	#tokens = /* @__PURE__ */ new Map();
	#tokenRows = /* @__PURE__ */ new WeakMap();
	#plainRows = /* @__PURE__ */ new Map();
	#plainDeletionRows = /* @__PURE__ */ new Map();
	constructor(rows) {
		this.setHighlightRows(rows);
	}
	/** Binds the rows of a highlight result, keeping the editor's tokens. */
	setHighlightRows({ deletionRows, additionRows, additionLines, lineIds }) {
		this.#deletionRows = deletionRows;
		if (lineIds != null) {
			const rowsById = /* @__PURE__ */ new Map();
			for (let line = 0; line < additionLines.length; line++) {
				const row = additionRows[line];
				if (row?.type === "element") rowsById.set(lineIds[line], {
					row,
					text: additionLines[line]
				});
			}
			this.#rowsById = rowsById;
			this.#additionRows = [];
			this.#additionLines = [];
		} else {
			this.#rowsById = void 0;
			this.#additionRows = additionRows;
			this.#additionLines = additionLines;
		}
	}
	/**
	* Records the editor's tokens for a line. Returns false when they render
	* the same as the tokens already held, so callers can skip the row.
	*/
	setTokens(lineId, tokens) {
		const previous = this.#tokens.get(lineId);
		if (previous != null && areTokensEqual(previous.tokens, tokens)) return false;
		let text = "";
		for (const token of tokens) text += token[2];
		this.#tokens.set(lineId, {
			tokens,
			text
		});
		this.#plainRows.delete(lineId);
		return true;
	}
	/** Whether the editor has sent tokens for a line. */
	hasTokens(lineId) {
		return this.#tokens.has(lineId);
	}
	/** Drops the editor's tokens for every line. */
	forgetTokens() {
		this.#tokens.clear();
	}
	/** Drops what is held for lines an edit deleted. */
	forgetLines(lineIds) {
		for (const lineId of lineIds) {
			this.#tokens.delete(lineId);
			this.#plainRows.delete(lineId);
			this.#rowsById?.delete(lineId);
		}
	}
	/**
	* The row for an old line. A highlight result has rows only for lines in
	* hunks, so a diff with none (a pure rename) edited into one shows its old
	* lines as plain text until it is highlighted again.
	*/
	deletionRow(model, lineIndex) {
		const row = this.#deletionRows[lineIndex];
		if (row?.type === "element") return row;
		const text = cleanLastNewline(model.diff.deletionLines[lineIndex] ?? "");
		const plain = this.#plainDeletionRows.get(lineIndex);
		if (plain != null && plain.text === text) return plain.row;
		const created = createPlainRow(text);
		this.#plainDeletionRows.set(lineIndex, {
			text,
			row: created
		});
		return created;
	}
	additionRow(model, lineIndex) {
		const lineId = model.lineId(lineIndex);
		const text = model.lineText(lineIndex);
		const lineText = cleanLastNewline(text);
		const held = this.#tokens.get(lineId);
		if (held != null && held.text === lineText) {
			let row = this.#tokenRows.get(held.tokens);
			if (row == null) {
				row = createTokenRow(held.tokens);
				this.#tokenRows.set(held.tokens, row);
			}
			return row;
		}
		const rowsById = this.#rowsById;
		if (rowsById != null) {
			const original = rowsById.get(lineId);
			if (original != null && original.text === text) return original.row;
		} else {
			const row = this.#additionRows[lineIndex];
			if (row?.type === "element" && this.#additionLines[lineIndex] === text) return row;
		}
		const plain = this.#plainRows.get(lineId);
		if (plain != null && plain.text === lineText) return plain.row;
		const row = createPlainRow(lineText);
		this.#plainRows.set(lineId, {
			text: lineText,
			row
		});
		return row;
	}
};
function areTokensEqual(a, b) {
	if (a === b) return true;
	if (a.length !== b.length) return false;
	for (let index = 0; index < a.length; index++) {
		const [aChar, aColor, aText, aStyle = 0] = a[index];
		const [bChar, bColor, bText, bStyle = 0] = b[index];
		if (aChar !== bChar || aColor !== bColor || aText !== bText || aStyle !== bStyle) return false;
	}
	return true;
}
// node_modules/@pierre/diffs/dist/utils/getIconForType.js
function getIconForType(type) {
	switch (type) {
		case "file": return "diffs-icon-file-code";
		case "change": return "diffs-icon-symbol-modified";
		case "new": return "diffs-icon-symbol-added";
		case "deleted": return "diffs-icon-symbol-deleted";
		case "rename-pure":
		case "rename-changed": return "diffs-icon-symbol-moved";
	}
}
// node_modules/@pierre/diffs/dist/utils/createFileHeaderElement.js
function createFileHeaderElement({ fileOrDiff, mode, stickyHeader }) {
	const fileDiff = "type" in fileOrDiff ? fileOrDiff : void 0;
	const properties = {
		"data-diffs-header": mode,
		"data-change-type": fileDiff?.type,
		"data-sticky": stickyHeader ? "" : void 0
	};
	return createHastElement({
		tagName: "div",
		children: [mode === "custom" ? createHastElement({
			tagName: "slot",
			properties: { name: CUSTOM_HEADER_SLOT_ID }
		}) : createHeaderElement({
			name: fileOrDiff.name,
			prevName: "prevName" in fileOrDiff ? fileOrDiff.prevName : void 0,
			iconType: fileDiff?.type ?? "file"
		}), ...mode === "custom" ? [] : [createMetadataElement(fileDiff)]],
		properties
	});
}
function createHeaderElement({ name, prevName, iconType }) {
	const children = [createHastElement({
		tagName: "slot",
		properties: { name: HEADER_PREFIX_SLOT_ID }
	}), createIconElement({
		name: getIconForType(iconType),
		properties: { "data-change-icon": iconType }
	})];
	if (prevName != null) {
		children.push(createHastElement({
			tagName: "div",
			children: [createHastElement({
				tagName: "bdi",
				children: [createTextNodeElement(prevName)]
			})],
			properties: { "data-prev-name": "" }
		}));
		children.push(createIconElement({
			name: "diffs-icon-arrow-right-short",
			properties: { "data-rename-icon": "" }
		}));
	}
	children.push(createHastElement({
		tagName: "div",
		children: [createHastElement({
			tagName: "bdi",
			children: [createTextNodeElement(name)]
		})],
		properties: { "data-title": "" }
	}));
	children.push(createHastElement({
		tagName: "slot",
		properties: { name: HEADER_FILENAME_SUFFIX_SLOT_ID }
	}));
	return createHastElement({
		tagName: "div",
		children,
		properties: { "data-header-content": "" }
	});
}
function createMetadataElement(fileDiff) {
	const children = [];
	if (fileDiff != null && (fileDiff.type !== "new" || fileDiff.additionCharacterCount > 0)) {
		let additions = 0;
		let deletions = 0;
		for (const hunk of fileDiff.hunks) {
			additions += hunk.additionLines;
			deletions += hunk.deletionLines;
		}
		if (deletions > 0 || additions === 0) children.push(createHastElement({
			tagName: "span",
			children: [createTextNodeElement(`-${i18n.formatNumber(deletions)}`)],
			properties: { "data-deletions-count": "" }
		}));
		if (additions > 0 || deletions === 0) children.push(createHastElement({
			tagName: "span",
			children: [createTextNodeElement(`+${i18n.formatNumber(additions)}`)],
			properties: { "data-additions-count": "" }
		}));
	}
	children.push(createHastElement({
		tagName: "slot",
		properties: { name: HEADER_METADATA_SLOT_ID }
	}));
	return createHastElement({
		tagName: "div",
		children,
		properties: { "data-metadata": "" }
	});
}
// node_modules/@pierre/diffs/dist/utils/createPreElement.js
function createPreElement(options) {
	return createHastElement({
		tagName: "pre",
		properties: createPreWrapperProperties(options)
	});
}
function createPreWrapperProperties({ diffIndicators, disableBackground, disableLineNumbers, overflow, split, totalLines, type, customProperties }) {
	return {
		...customProperties,
		"data-diff": type === "diff" ? "" : void 0,
		"data-file": type === "file" ? "" : void 0,
		"data-diff-type": type === "diff" ? split ? "split" : "single" : void 0,
		"data-overflow": overflow,
		"data-disable-line-numbers": disableLineNumbers ? "" : void 0,
		"data-background": !disableBackground ? "" : void 0,
		"data-indicators": diffIndicators === "bars" || diffIndicators === "classic" ? diffIndicators : void 0,
		style: `--diffs-min-number-column-width-default:${`${totalLines}`.length}ch;`
	};
}
// node_modules/@pierre/diffs/dist/utils/getFiletypeFromFileName.js
var CUSTOM_EXTENSION_TO_FILE_FORMAT = /* @__PURE__ */ new Map();
var EXTENSION_TO_FILE_FORMAT = {
	"1c": "1c",
	abap: "abap",
	as: "actionscript-3",
	ada: "ada",
	adb: "ada",
	ads: "ada",
	adoc: "asciidoc",
	asciidoc: "asciidoc",
	"component.html": "angular-html",
	"component.ts": "angular-ts",
	conf: "nginx",
	htaccess: "apache",
	cls: "tex",
	trigger: "apex",
	apl: "apl",
	applescript: "applescript",
	scpt: "applescript",
	ara: "ara",
	asm: "asm",
	s: "riscv",
	astro: "astro",
	awk: "awk",
	bal: "ballerina",
	sh: "zsh",
	bash: "zsh",
	bat: "cmd",
	cmd: "cmd",
	be: "berry",
	beancount: "beancount",
	bib: "bibtex",
	bicep: "bicep",
	"blade.php": "blade",
	bsl: "bsl",
	c: "c",
	h: "objective-cpp",
	cs: "csharp",
	cpp: "cpp",
	cppm: "cpp",
	hpp: "cpp",
	cc: "cpp",
	cxx: "cpp",
	hh: "cpp",
	cdc: "cdc",
	cairo: "cairo",
	clar: "clarity",
	clj: "clojure",
	cljs: "clojure",
	cljc: "clojure",
	soy: "soy",
	cmake: "cmake",
	"CMakeLists.txt": "cmake",
	cob: "cobol",
	cbl: "cobol",
	cobol: "cobol",
	CODEOWNERS: "codeowners",
	ql: "ql",
	coffee: "coffeescript",
	lisp: "lisp",
	cl: "lisp",
	lsp: "lisp",
	log: "log",
	v: "verilog",
	cql: "cql",
	cr: "crystal",
	css: "css",
	csv: "csv",
	cue: "cue",
	cypher: "cypher",
	cyp: "cypher",
	d: "d",
	dart: "dart",
	dax: "dax",
	desktop: "desktop",
	diff: "diff",
	patch: "diff",
	Dockerfile: "dockerfile",
	dockerfile: "dockerfile",
	env: "dotenv",
	dm: "dream-maker",
	edge: "edge",
	el: "emacs-lisp",
	ex: "elixir",
	exs: "elixir",
	elm: "elm",
	erb: "erb",
	erl: "erlang",
	hrl: "erlang",
	f: "fortran-fixed-form",
	for: "fortran-fixed-form",
	fs: "fsharp",
	fsi: "fsharp",
	fsx: "fsharp",
	f03: "f03",
	f08: "f08",
	f18: "f18",
	f77: "f77",
	f90: "fortran-free-form",
	f95: "fortran-free-form",
	fnl: "fennel",
	fish: "fish",
	ftl: "ftl",
	tres: "gdresource",
	res: "gdresource",
	gd: "gdscript",
	gdshader: "gdshader",
	gs: "genie",
	feature: "gherkin",
	COMMIT_EDITMSG: "git-commit",
	"git-rebase-todo": "git-rebase",
	gjs: "glimmer-js",
	gleam: "gleam",
	gts: "glimmer-ts",
	glsl: "glsl",
	vert: "glsl",
	frag: "glsl",
	shader: "shaderlab",
	gp: "gnuplot",
	plt: "gnuplot",
	gnuplot: "gnuplot",
	go: "go",
	graphql: "graphql",
	gql: "graphql",
	groovy: "groovy",
	gvy: "groovy",
	hack: "hack",
	haml: "haml",
	hbs: "handlebars",
	handlebars: "handlebars",
	hs: "haskell",
	lhs: "haskell",
	hx: "haxe",
	hcl: "hcl",
	hjson: "hjson",
	hlsl: "hlsl",
	fx: "hlsl",
	html: "html",
	htm: "html",
	http: "http",
	rest: "http",
	hxml: "hxml",
	hy: "hy",
	imba: "imba",
	ini: "ini",
	cfg: "ini",
	jade: "pug",
	pug: "pug",
	java: "java",
	js: "javascript",
	mjs: "javascript",
	cjs: "javascript",
	jinja: "jinja",
	jinja2: "jinja",
	j2: "jinja",
	jison: "jison",
	jl: "julia",
	json: "json",
	json5: "json5",
	jsonc: "jsonc",
	jsonl: "jsonl",
	jsonnet: "jsonnet",
	libsonnet: "jsonnet",
	jssm: "jssm",
	jsx: "jsx",
	kt: "kotlin",
	kts: "kts",
	kql: "kusto",
	tex: "tex",
	ltx: "tex",
	lean: "lean4",
	less: "less",
	liquid: "liquid",
	lit: "lit",
	ll: "llvm",
	logo: "logo",
	lua: "lua",
	luau: "luau",
	Makefile: "makefile",
	mk: "makefile",
	makefile: "makefile",
	md: "markdown",
	markdown: "markdown",
	marko: "marko",
	m: "wolfram",
	mat: "matlab",
	mdc: "mdc",
	mdx: "mdx",
	wiki: "wikitext",
	mediawiki: "wikitext",
	mmd: "mermaid",
	mermaid: "mermaid",
	mips: "mipsasm",
	mojo: "mojo",
	"🔥": "mojo",
	move: "move",
	nar: "narrat",
	nf: "nextflow",
	nim: "nim",
	nims: "nim",
	nimble: "nim",
	nix: "nix",
	nu: "nushell",
	mm: "objective-cpp",
	ml: "ocaml",
	mli: "ocaml",
	mll: "ocaml",
	mly: "ocaml",
	odin: "odin",
	pas: "pascal",
	p: "pascal",
	pl: "prolog",
	pm: "perl",
	t: "perl",
	raku: "raku",
	p6: "raku",
	pl6: "raku",
	php: "php",
	phtml: "php",
	pls: "plsql",
	sql: "sql",
	po: "po",
	polar: "polar",
	pcss: "postcss",
	pot: "pot",
	potx: "potx",
	pq: "powerquery",
	pqm: "powerquery",
	ps1: "powershell",
	psm1: "powershell",
	psd1: "powershell",
	prisma: "prisma",
	pro: "prolog",
	P: "prolog",
	properties: "properties",
	proto: "protobuf",
	pp: "puppet",
	purs: "purescript",
	py: "python",
	pyw: "python",
	pyi: "python",
	BUCK: "python",
	BUILD: "python",
	PACKAGE: "python",
	WORKSPACE: "python",
	Tiltfile: "python",
	bazel: "python",
	bxl: "python",
	bzl: "python",
	bzlmod: "python",
	star: "python",
	sky: "python",
	qml: "qml",
	qmldir: "qmldir",
	qss: "qss",
	r: "r",
	R: "r",
	rkt: "racket",
	rktl: "racket",
	razor: "razor",
	cshtml: "razor",
	rb: "ruby",
	rbw: "ruby",
	reg: "reg",
	regex: "regexp",
	rel: "rel",
	rs: "rust",
	rst: "rst",
	rake: "ruby",
	gemspec: "ruby",
	jbuilder: "ruby",
	builder: "ruby",
	rabl: "ruby",
	arb: "ruby",
	ru: "ruby",
	podspec: "ruby",
	Gemfile: "ruby",
	Rakefile: "ruby",
	Guardfile: "ruby",
	Capfile: "ruby",
	Berksfile: "ruby",
	Brewfile: "ruby",
	Vagrantfile: "ruby",
	Thorfile: "ruby",
	Appraisals: "ruby",
	Dangerfile: "ruby",
	sas: "sas",
	sass: "sass",
	scala: "scala",
	sc: "scala",
	scm: "scheme",
	ss: "scheme",
	sld: "scheme",
	scss: "scss",
	sdbl: "sdbl",
	shadergraph: "shader",
	st: "smalltalk",
	sol: "solidity",
	sparql: "sparql",
	rq: "sparql",
	spl: "splunk",
	config: "ssh-config",
	do: "stata",
	ado: "stata",
	dta: "stata",
	styl: "stylus",
	stylus: "stylus",
	svelte: "svelte",
	swift: "swift",
	sv: "system-verilog",
	svh: "system-verilog",
	service: "systemd",
	socket: "systemd",
	device: "systemd",
	timer: "systemd",
	talon: "talonscript",
	tasl: "tasl",
	tcl: "tcl",
	templ: "templ",
	tf: "tf",
	tfvars: "tfvars",
	toml: "toml",
	ts: "typescript",
	mts: "typescript",
	cts: "typescript",
	tsp: "typespec",
	tsv: "tsv",
	tsx: "tsx",
	ttl: "turtle",
	twig: "twig",
	typ: "typst",
	vv: "v",
	vala: "vala",
	vapi: "vala",
	vb: "vb",
	vbs: "vb",
	bas: "vb",
	vh: "verilog",
	vhd: "vhdl",
	vhdl: "vhdl",
	vim: "vimscript",
	vue: "vue",
	"vine.ts": "vue-vine",
	vy: "vyper",
	wasm: "wasm",
	wat: "wasm",
	wy: "文言",
	wgsl: "wgsl",
	wit: "wit",
	wl: "wolfram",
	nb: "wolfram",
	xml: "xml",
	xsl: "xsl",
	xslt: "xsl",
	yaml: "yaml",
	yml: "yml",
	zs: "zenscript",
	zig: "zig",
	zsh: "zsh",
	sty: "tex"
};
function getFiletypeFromFileName(fileName) {
	const format = matchFiletypeFromName(fileName);
	if (format != null) return format;
	const baseName = fileName.split(/[/\\]/).pop() ?? fileName;
	return baseName === fileName ? "text" : matchFiletypeFromName(baseName) ?? "text";
}
function matchFiletypeFromName(fileName) {
	if (CUSTOM_EXTENSION_TO_FILE_FORMAT.has(fileName)) return CUSTOM_EXTENSION_TO_FILE_FORMAT.get(fileName) ?? "text";
	if (Object.hasOwn(EXTENSION_TO_FILE_FORMAT, fileName)) return EXTENSION_TO_FILE_FORMAT[fileName] ?? null;
	const compoundMatch = fileName.match(/\.([^/\\]+\.[^/\\]+)$/);
	if (compoundMatch != null) {
		if (CUSTOM_EXTENSION_TO_FILE_FORMAT.has(compoundMatch[1])) return CUSTOM_EXTENSION_TO_FILE_FORMAT.get(compoundMatch[1]) ?? "text";
		if (Object.hasOwn(EXTENSION_TO_FILE_FORMAT, compoundMatch[1])) return EXTENSION_TO_FILE_FORMAT[compoundMatch[1]] ?? "text";
	}
	const simpleMatch = fileName.match(/\.([^.]+)$/)?.[1] ?? "";
	if (CUSTOM_EXTENSION_TO_FILE_FORMAT.has(simpleMatch)) return CUSTOM_EXTENSION_TO_FILE_FORMAT.get(simpleMatch) ?? "text";
	return Object.hasOwn(EXTENSION_TO_FILE_FORMAT, simpleMatch) ? EXTENSION_TO_FILE_FORMAT[simpleMatch] ?? "text" : null;
}
// node_modules/@pierre/diffs/dist/utils/getHighlighterOptions.js
function getHighlighterOptions(lang, { theme, preferredHighlighter }) {
	return {
		langs: Array.isArray(lang) ? lang : [lang ?? "text"],
		themes: getThemes(theme),
		preferredHighlighter: resolveHighlighterType(preferredHighlighter)
	};
}
// node_modules/@pierre/diffs/dist/utils/getLineAnnotationName.js
function getLineAnnotationName(annotation) {
	return `annotation-${"side" in annotation ? `${annotation.side}-` : ""}${annotation.lineNumber}`;
}
// node_modules/@pierre/diffs/dist/utils/isDefaultRenderRange.js
function isDefaultRenderRange(renderRange) {
	return renderRange.startingLine === 0 && renderRange.totalLines === 1e400 && renderRange.bufferBefore === 0 && renderRange.bufferAfter === 0;
}
// node_modules/@pierre/diffs/dist/utils/getTokenOptions.js
function getTokenOptions(lang, theme, tokenizeMaxLineLength) {
	return {
		lang,
		...typeof theme === "string" ? { theme } : { themes: theme },
		defaultColor: false,
		cssVariablePrefix: formatCSSVariablePrefix("token"),
		tokenizeMaxLineLength,
		tokenizeTimeLimit: 0
	};
}
// node_modules/@pierre/diffs/dist/utils/resolvePreferredHighlighter.js
/**
* Undefined lets the caller use the active type or the default.
*/
function resolvePreferredHighlighter(workerManager, options) {
	return workerManager?.getPreferredHighlighter() ?? options.preferredHighlighter;
}
// node_modules/@pierre/diffs/dist/utils/addMissingRows.js
function addMissingRows(target, source) {
	for (const key of Object.keys(source)) {
		const index = Number(key);
		if (!(index in target)) target[index] = source[index];
	}
}
// node_modules/@pierre/diffs/dist/utils/createContentColumn.js
function createContentColumn(children, rowCount) {
	return createHastElement({
		tagName: "div",
		children,
		properties: {
			"data-content": "",
			style: `grid-row: span ${rowCount}`
		}
	});
}
// node_modules/@pierre/diffs/dist/utils/reportEditWithoutTokenTransformer.js
var TOKEN_TRANSFORMER_DOCS_URL = "https://diffs.com/docs#edit-mode-performance-and-loading-worker-pool";
/**
* Logs an error for a file or diff that enters edit mode from markup rendered
* without the token transformer, which is required for editing. The highlight
* cache and DOM cannot be re-used which can cause extra work when entering
* edit mode. Production builds stay silent.
*/
function reportEditWithoutTokenTransformer(fileName) {
	if (typeof process !== "undefined" && true) console.error(`[diffs] "${fileName}" was rendered without \`useTokenTransformer\`, so its DOM cannot be reused in edit mode and the whole file is re-highlighted and re-rendered. Set \`useTokenTransformer: true\` for files that can be edited. See ${TOKEN_TRANSFORMER_DOCS_URL}`);
}
// node_modules/@pierre/diffs/dist/renderers/LocalHighlight.js
var LocalHighlight = class {
	request;
	handlesRender(hasTheme) {
		const request = this.request;
		if (request == null || !request.isCurrent()) return false;
		if (request.highlighter?.isDisposed === true) {
			this.cancel();
			return false;
		}
		if (hasTheme) {
			if (request.state === "failed") this.cancel();
			else request.state = "painted";
		}
		return true;
	}
	cancel() {
		this.request = void 0;
	}
	start(options, view, isCurrent) {
		const ready = getSharedHighlighter(options);
		this.request = {
			ready,
			view,
			isCurrent,
			state: "loading"
		};
		this.notify(ready, options).catch(console.error);
	}
	async notify(ready, options) {
		const current = () => this.request?.ready === ready && this.request.isCurrent() ? this.request.view : void 0;
		const result = ready.catch((error) => {
			if (!(error instanceof HighlighterDisposedError)) current()?.onHighlightError(error);
		});
		const highlighter = await getSharedHighlighter({
			...options,
			langs: []
		}).catch(() => void 0);
		if (this.request?.ready !== ready) return;
		this.request.highlighter = highlighter;
		const canHighlight = highlighter?.hasLoadedLanguages(options.langs) === true;
		if (highlighter != null && !highlighter.isDisposed && !canHighlight && this.request.state !== "painted") current()?.onLocalFallback();
		const highlighted = canHighlight ? highlighter : await result;
		if (this.request?.ready !== ready) return;
		const target = current();
		if (target != null && highlighted == null && highlighter?.isDisposed === false && this.request.state !== "painted") {
			this.request.state = "failed";
			return;
		}
		this.cancel();
		if (highlighted != null && !highlighted.isDisposed) target?.onLocalFallback();
	}
};
// node_modules/@pierre/diffs/dist/utils/arePrePropertiesEqual.js
function arePrePropertiesEqual(propsA, propsB) {
	if (propsA == null || propsB == null) return propsA === propsB;
	return areCustomPropertiesEqual(propsA.customProperties, propsB.customProperties) && propsA.type === propsB.type && propsA.diffIndicators === propsB.diffIndicators && propsA.disableBackground === propsB.disableBackground && propsA.disableLineNumbers === propsB.disableLineNumbers && propsA.overflow === propsB.overflow && propsA.split === propsB.split && propsA.totalLines === propsB.totalLines;
}
var EMPTY_CUSTOM_PROPERTIES = {};
function areCustomPropertiesEqual(customPropertiesA = EMPTY_CUSTOM_PROPERTIES, customPropertiesB = EMPTY_CUSTOM_PROPERTIES) {
	if (customPropertiesA === customPropertiesB) return true;
	const keysA = Object.keys(customPropertiesA);
	const keysB = Object.keys(customPropertiesB);
	if (keysA.length !== keysB.length) return false;
	for (const key of keysA) if (customPropertiesA[key] !== customPropertiesB[key]) return false;
	return true;
}
// node_modules/@pierre/diffs/dist/utils/createAnnotationWrapperNode.js
function createAnnotationWrapperNode(slot) {
	const wrapper = document.createElement("div");
	wrapper.dataset.annotationSlot = "";
	wrapper.slot = slot;
	wrapper.style.whiteSpace = "normal";
	return wrapper;
}
// node_modules/@pierre/diffs/dist/utils/createGutterUtilityContentNode.js
function createGutterUtilityContentNode() {
	const gutterUtilityContent = document.createElement("div");
	gutterUtilityContent.slot = "gutter-utility-slot";
	gutterUtilityContent.style.position = "absolute";
	gutterUtilityContent.style.top = "0";
	gutterUtilityContent.style.bottom = "0";
	gutterUtilityContent.style.textAlign = "center";
	gutterUtilityContent.style.whiteSpace = "normal";
	gutterUtilityContent.style.touchAction = "none";
	return gutterUtilityContent;
}
// node_modules/@pierre/diffs/dist/sprite.js
var SVGSpriteSheet = `<svg data-icon-sprite aria-hidden="true" width="0" height="0">
  <symbol id="diffs-icon-arrow-right-short" viewBox="0 0 16 16">
    <path d="M8.47 4.22a.75.75 0 0 0 0 1.06l1.97 1.97H3.75a.75.75 0 0 0 0 1.5h6.69l-1.97 1.97a.75.75 0 1 0 1.06 1.06l3.25-3.25a.75.75 0 0 0 0-1.06L9.53 4.22a.75.75 0 0 0-1.06 0"/>
  </symbol>
  <symbol id="diffs-icon-brand-github" viewBox="0 0 16 16">
    <path d="M8 0c4.42 0 8 3.58 8 8a8.01 8.01 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27s-1.36.09-2 .27c-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8"/>
  </symbol>
  <symbol id="diffs-icon-chevron" viewBox="0 0 16 16">
    <path d="M1.47 4.47a.75.75 0 0 1 1.06 0L8 9.94l5.47-5.47a.75.75 0 1 1 1.06 1.06l-6 6a.75.75 0 0 1-1.06 0l-6-6a.75.75 0 0 1 0-1.06"/>
  </symbol>
  <symbol id="diffs-icon-chevrons-narrow" viewBox="0 0 10 16">
    <path d="M4.47 2.22a.75.75 0 0 1 1.06 0l3.25 3.25a.75.75 0 0 1-1.06 1.06L5 3.81 2.28 6.53a.75.75 0 0 1-1.06-1.06zM1.22 9.47a.75.75 0 0 1 1.06 0L5 12.19l2.72-2.72a.75.75 0 0 1 1.06 1.06l-3.25 3.25a.75.75 0 0 1-1.06 0l-3.25-3.25a.75.75 0 0 1 0-1.06"/>
  </symbol>
  <symbol id="diffs-icon-diff-split" viewBox="0 0 16 16">
    <path d="M14 0H8.5v16H14a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2m-1.5 6.5v1h1a.5.5 0 0 1 0 1h-1v1a.5.5 0 0 1-1 0v-1h-1a.5.5 0 0 1 0-1h1v-1a.5.5 0 0 1 1 0"/><path d="M2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5.5V0zm.5 7.5h3a.5.5 0 0 1 0 1h-3a.5.5 0 0 1 0-1" opacity=".3"/>
  </symbol>
  <symbol id="diffs-icon-diff-unified" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M16 14a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V8.5h16zm-8-4a.5.5 0 0 0-.5.5v1h-1a.5.5 0 0 0 0 1h1v1a.5.5 0 0 0 1 0v-1h1a.5.5 0 0 0 0-1h-1v-1A.5.5 0 0 0 8 10" clip-rule="evenodd"/><path fill-rule="evenodd" d="M14 0a2 2 0 0 1 2 2v5.5H0V2a2 2 0 0 1 2-2zM6.5 3.5a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1z" clip-rule="evenodd" opacity=".4"/>
  </symbol>
  <symbol id="diffs-icon-ellipsis" viewBox="0 0 16 16">
    <path d="M4 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0M16 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0"/>
  </symbol>
  <symbol id="diffs-icon-expand" viewBox="0 0 16 16">
    <path d="M3.47 5.47a.75.75 0 0 1 1.06 0L8 8.94l3.47-3.47a.75.75 0 1 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 0 1 0-1.06"/>
  </symbol>
  <symbol id="diffs-icon-expand-all" viewBox="0 0 16 16">
    <path d="M11.47 9.47a.75.75 0 1 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 1 1 1.06-1.06L8 12.94zM7.526 1.418a.75.75 0 0 1 1.004.052l4 4a.75.75 0 1 1-1.06 1.06L8 3.06 4.53 6.53a.75.75 0 1 1-1.06-1.06l4-4z"/>
  </symbol>
  <symbol id="diffs-icon-eye-slash" viewBox="0 0 16 16">
    <path d="m13.47 1.47-12 12 1.06 1.06 12-12zM8 14c-.92 0-1.802-.208-2.624-.547l1.173-1.174c.476.142.963.221 1.451.221 1.66 0 3.307-.949 4.626-2.196a10.4 10.4 0 0 0 1.494-1.751A5 5 0 0 0 14.443 8a5 5 0 0 0-.323-.553 10 10 0 0 0-1.238-1.5l1.061-1.062C15.222 6.173 16 7.511 16 8c0 1.05-3.582 6-8 6"/><path d="M8 11q-.084 0-.167-.005l3.162-3.162q.006.083.005.167a3 3 0 0 1-3 3M5.005 8.167l3.162-3.162a3 3 0 0 0-3.162 3.162"/><path d="M8 3.5c.485 0 .97.081 1.445.227l1.168-1.169C9.794 2.212 8.915 2 8 2 3.582 2 0 6.8 0 8c0 .555.766 1.88 2.027 3.144l1.06-1.06a9.5 9.5 0 0 1-1.203-1.461 4.3 4.3 0 0 1-.345-.617L1.536 8l.003-.006c.064-.149.176-.359.345-.617a9.8 9.8 0 0 1 1.482-1.73C4.675 4.427 6.326 3.5 8 3.5"/>
  </symbol>
  <symbol id="diffs-icon-file-code" viewBox="0 0 16 16">
    <path d="M10.75 0c.199 0 .39.08.53.22l3.5 3.5c.14.14.22.331.22.53v9A2.75 2.75 0 0 1 12.25 16h-8.5A2.75 2.75 0 0 1 1 13.25V2.75A2.75 2.75 0 0 1 3.75 0zm-7 1.5c-.69 0-1.25.56-1.25 1.25v10.5c0 .69.56 1.25 1.25 1.25h8.5c.69 0 1.25-.56 1.25-1.25V5h-1.25A2.25 2.25 0 0 1 10 2.75V1.5z"/><path d="M7.248 6.19a.75.75 0 0 1 .063 1.058L5.753 9l1.558 1.752a.75.75 0 0 1-1.122.996l-2-2.25a.75.75 0 0 1 0-.996l2-2.25a.75.75 0 0 1 1.06-.063M8.69 7.248a.75.75 0 1 1 1.12-.996l2 2.25a.75.75 0 0 1 0 .996l-2 2.25a.75.75 0 1 1-1.12-.996L10.245 9z"/>
  </symbol>
  <symbol id="diffs-icon-loader" viewBox="0 0 16 16">
    <path d="M7.25 4V1a.75.75 0 0 1 1.5 0v3a.75.75 0 0 1-1.5 0"/><path d="M4.641 5.702 2.521 3.58A.75.75 0 1 1 3.58 2.52l2.121 2.121a.75.75 0 0 1-1.06 1.06" opacity=".8"/><path d="M1 7.25h3a.75.75 0 0 1 0 1.5H1a.75.75 0 0 1 0-1.5" opacity=".6"/><path d="m2.52 12.42 2.121-2.122a.75.75 0 1 1 1.061 1.06L3.581 13.48a.75.75 0 0 1-1.061-1.06" opacity=".5"/><path d="M7.25 15v-3a.75.75 0 0 1 1.5 0v3a.75.75 0 0 1-1.5 0" opacity=".4"/><path d="m12.42 13.48-2.122-2.121a.75.75 0 0 1 1.06-1.061l2.122 2.121a.75.75 0 1 1-1.06 1.061" opacity=".3"/><path d="M12 7.25h3a.75.75 0 0 1 0 1.5h-3a.75.75 0 0 1 0-1.5" opacity=".2"/><path d="M10.298 4.641 12.42 2.52a.75.75 0 1 1 1.061 1.06l-2.121 2.122a.75.75 0 1 1-1.06-1.06" opacity=".1"/>
  </symbol>
  <symbol id="diffs-icon-plus" viewBox="0 0 16 16">
    <path d="M8 3a.75.75 0 0 1 .75.75v3.5h3.5a.75.75 0 0 1 0 1.5h-3.5v3.5a.75.75 0 0 1-1.5 0v-3.5h-3.5a.75.75 0 0 1 0-1.5h3.5v-3.5A.75.75 0 0 1 8 3"/>
  </symbol>
  <symbol id="diffs-icon-symbol-added" viewBox="0 0 16 16">
    <path d="M8 4a.75.75 0 0 1 .75.75v2.5h2.5a.75.75 0 0 1 0 1.5h-2.5v2.5a.75.75 0 0 1-1.5 0v-2.5h-2.5a.75.75 0 0 1 0-1.5h2.5v-2.5A.75.75 0 0 1 8 4"/><path d="M1.788 4.296c.196-.88.478-1.381.802-1.706s.826-.606 1.706-.802C5.194 1.588 6.387 1.5 8 1.5s2.806.088 3.704.288c.88.196 1.381.478 1.706.802s.607.826.802 1.706c.2.898.288 2.091.288 3.704s-.088 2.806-.288 3.704c-.195.88-.478 1.381-.802 1.706s-.826.607-1.706.802c-.898.2-2.091.288-3.704.288s-2.806-.088-3.704-.288c-.88-.195-1.381-.478-1.706-.802s-.606-.826-.802-1.706C1.588 10.806 1.5 9.613 1.5 8s.088-2.806.288-3.704M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8"/>
  </symbol>
  <symbol id="diffs-icon-symbol-added-duo" viewBox="0 0 16 16">
    <path d="M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8" opacity=".2"/><path d="M8 4a.75.75 0 0 1 .75.75v2.5h2.5a.75.75 0 0 1 0 1.5h-2.5v2.5a.75.75 0 0 1-1.5 0v-2.5h-2.5a.75.75 0 0 1 0-1.5h2.5v-2.5A.75.75 0 0 1 8 4"/>
  </symbol>
  <symbol id="diffs-icon-symbol-added-fill" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8m0 4a.75.75 0 0 0-.75.75v2.5h-2.5a.75.75 0 0 0 0 1.5h2.5v2.5a.75.75 0 0 0 1.5 0v-2.5h2.5a.75.75 0 0 0 0-1.5h-2.5v-2.5A.75.75 0 0 0 8 4" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-deleted" viewBox="0 0 16 16">
    <path d="M4 8a.75.75 0 0 1 .75-.75h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 4 8"/><path d="M1.788 4.296c.196-.88.478-1.381.802-1.706s.826-.606 1.706-.802C5.194 1.588 6.387 1.5 8 1.5s2.806.088 3.704.288c.88.196 1.381.478 1.706.802s.607.826.802 1.706c.2.898.288 2.091.288 3.704s-.088 2.806-.288 3.704c-.195.88-.478 1.381-.802 1.706s-.826.607-1.706.802c-.898.2-2.091.288-3.704.288s-2.806-.088-3.704-.288c-.88-.195-1.381-.478-1.706-.802s-.606-.826-.802-1.706C1.588 10.806 1.5 9.613 1.5 8s.088-2.806.288-3.704M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8"/>
  </symbol>
  <symbol id="diffs-icon-symbol-deleted-duo" viewBox="0 0 16 16">
    <path d="M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8" opacity=".2"/><path d="M4 8a.75.75 0 0 1 .75-.75h6.5a.75.75 0 0 1 0 1.5h-6.5A.75.75 0 0 1 4 8"/>
  </symbol>
  <symbol id="diffs-icon-symbol-deleted-fill" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8M4.75 7.25a.75.75 0 0 0 0 1.5h6.5a.75.75 0 0 0 0-1.5z" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-diffstat" viewBox="0 0 16 16">
    <path d="M1.788 4.296c.196-.88.478-1.381.802-1.706s.826-.606 1.706-.802C5.194 1.588 6.387 1.5 8 1.5s2.806.088 3.704.288c.88.196 1.381.478 1.706.802s.607.826.802 1.706c.2.898.288 2.091.288 3.704s-.088 2.806-.288 3.704c-.195.88-.478 1.381-.802 1.706s-.826.607-1.706.802c-.898.2-2.091.288-3.704.288s-2.806-.088-3.704-.288c-.88-.195-1.381-.478-1.706-.802s-.606-.826-.802-1.706C1.588 10.806 1.5 9.613 1.5 8s.088-2.806.288-3.704M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8"/><path d="M8.75 4.296a.75.75 0 0 0-1.5 0V6.25h-2a.75.75 0 0 0 0 1.5h2v1.5h1.5v-1.5h2a.75.75 0 0 0 0-1.5h-2zM5.25 10a.75.75 0 0 0 0 1.5h5.5a.75.75 0 0 0 0-1.5z"/>
  </symbol>
  <symbol id="diffs-icon-symbol-diffstat-duo" viewBox="0 0 16 16">
    <path d="M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8" opacity=".2"/><path d="M8.75 4.296a.75.75 0 0 0-1.5 0V6.25h-2a.75.75 0 0 0 0 1.5h2v1.5h1.5v-1.5h2a.75.75 0 0 0 0-1.5h-2zM5.25 10a.75.75 0 0 0 0 1.5h5.5a.75.75 0 0 0 0-1.5z"/>
  </symbol>
  <symbol id="diffs-icon-symbol-diffstat-fill" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8M5.25 10a.75.75 0 0 0 0 1.5h5.5a.75.75 0 0 0 0-1.5zM8 3.546a.75.75 0 0 0-.75.75V6.25h-2a.75.75 0 0 0 0 1.5h2v1.5h1.5v-1.5h2a.75.75 0 0 0 0-1.5h-2V4.296a.75.75 0 0 0-.75-.75" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-extracted" viewBox="0 0 16 16">
    <path d="M8.25 4.25a.75.75 0 0 1 0 1.5H6.81l3.302 3.302a1.5 1.5 0 1 1-1.06 1.06L5.75 6.811V8.25a.75.75 0 0 1-1.5 0V5A.75.75 0 0 1 5 4.25z"/><path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8m0 1.5c-1.613 0-2.807.089-3.704.288-.88.196-1.382.477-1.706.802-.325.324-.606.826-.802 1.706C1.588 5.193 1.5 6.387 1.5 8s.089 2.807.288 3.704c.196.88.477 1.382.802 1.706.324.325.826.606 1.706.802.897.2 2.091.288 3.704.288s2.807-.089 3.704-.288c.88-.196 1.382-.477 1.706-.802.325-.324.606-.826.802-1.706.2-.897.288-2.091.288-3.704s-.089-2.807-.288-3.704c-.196-.88-.477-1.382-.802-1.706-.324-.325-.826-.606-1.706-.802C10.807 1.588 9.613 1.5 8 1.5" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-extracted-duo" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8" clip-rule="evenodd" opacity=".2"/><path d="M8.25 4.25a.75.75 0 0 1 0 1.5H6.81l3.302 3.302a1.5 1.5 0 1 1-1.06 1.06L5.75 6.811V8.25a.75.75 0 0 1-1.5 0V5A.75.75 0 0 1 5 4.25z"/>
  </symbol>
  <symbol id="diffs-icon-symbol-extracted-fill" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8M5 4.25a.75.75 0 0 0-.75.75v3.25a.75.75 0 0 0 1.5 0V6.81l3.302 3.302a1.5 1.5 0 1 0 1.06-1.06L6.811 5.75H8.25a.75.75 0 0 0 0-1.5z" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-ignored" viewBox="0 0 16 16">
    <path d="M1.5 8c0 1.613.088 2.806.288 3.704.196.88.478 1.381.802 1.706s.826.607 1.706.802c.898.2 2.091.288 3.704.288s2.806-.088 3.704-.288c.88-.195 1.381-.478 1.706-.802s.607-.826.802-1.706c.2-.898.288-2.091.288-3.704s-.088-2.806-.288-3.704c-.195-.88-.478-1.381-.802-1.706s-.826-.606-1.706-.802C10.806 1.588 9.613 1.5 8 1.5s-2.806.088-3.704.288c-.88.196-1.381.478-1.706.802s-.606.826-.802 1.706C1.588 5.194 1.5 6.387 1.5 8M0 8c0-6.588 1.412-8 8-8s8 1.412 8 8-1.412 8-8 8-8-1.412-8-8m11.53-2.47a.75.75 0 0 0-1.06-1.06l-6 6a.75.75 0 1 0 1.06 1.06z"/>
  </symbol>
  <symbol id="diffs-icon-symbol-ignored-duo" viewBox="0 0 16 16">
    <path d="M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8" opacity=".2"/><path d="M11.53 4.47a.75.75 0 0 1 0 1.06l-6 6a.75.75 0 0 1-1.06-1.06l6-6a.75.75 0 0 1 1.06 0"/>
  </symbol>
  <symbol id="diffs-icon-symbol-ignored-fill" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8m3.53 4.47a.75.75 0 0 0-1.06 0l-6 6a.75.75 0 1 0 1.06 1.06l6-6a.75.75 0 0 0 0-1.06" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-inlined" viewBox="0 0 16 16">
    <path d="M7.75 11.75a.75.75 0 0 1 0-1.5h1.44L5.887 6.948a1.5 1.5 0 1 1 1.06-1.06l3.302 3.301V7.75a.75.75 0 0 1 1.5 0V11a.75.75 0 0 1-.75.75z"/><path fill-rule="evenodd" d="M8 16c-6.588 0-8-1.412-8-8s1.412-8 8-8 8 1.412 8 8-1.412 8-8 8m0-1.5c1.613 0 2.807-.089 3.704-.288.88-.196 1.382-.477 1.706-.802.325-.324.606-.826.802-1.706.2-.897.288-2.091.288-3.704s-.089-2.807-.288-3.704c-.196-.88-.477-1.382-.802-1.706-.324-.325-.826-.606-1.706-.802C10.807 1.588 9.613 1.5 8 1.5s-2.807.089-3.704.288c-.88.196-1.382.477-1.706.802-.325.324-.606.826-.802 1.706C1.588 5.193 1.5 6.387 1.5 8s.089 2.807.288 3.704c.196.88.477 1.382.802 1.706.324.325.826.606 1.706.802.897.2 2.091.288 3.704.288" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-inlined-duo" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 16c-6.588 0-8-1.412-8-8s1.412-8 8-8 8 1.412 8 8-1.412 8-8 8" clip-rule="evenodd" opacity=".2"/><path d="M7.75 11.75a.75.75 0 0 1 0-1.5h1.44L5.887 6.948a1.5 1.5 0 1 1 1.06-1.06l3.302 3.301V7.75a.75.75 0 0 1 1.5 0V11a.75.75 0 0 1-.75.75z"/>
  </symbol>
  <symbol id="diffs-icon-symbol-inlined-fill" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8M5.5 4a1.5 1.5 0 1 0 .388 2.948l3.301 3.302H7.75a.75.75 0 0 0 0 1.5H11a.75.75 0 0 0 .75-.75V7.75a.75.75 0 0 0-1.5 0v1.44L6.948 5.887A1.5 1.5 0 0 0 5.5 4" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-modified" viewBox="0 0 16 16">
    <path d="M1.5 8c0 1.613.088 2.806.288 3.704.196.88.478 1.381.802 1.706s.826.607 1.706.802c.898.2 2.091.288 3.704.288s2.806-.088 3.704-.288c.88-.195 1.381-.478 1.706-.802s.607-.826.802-1.706c.2-.898.288-2.091.288-3.704s-.088-2.806-.288-3.704c-.195-.88-.478-1.381-.802-1.706s-.826-.606-1.706-.802C10.806 1.588 9.613 1.5 8 1.5s-2.806.088-3.704.288c-.88.196-1.381.478-1.706.802s-.606.826-.802 1.706C1.588 5.194 1.5 6.387 1.5 8M0 8c0-6.588 1.412-8 8-8s8 1.412 8 8-1.412 8-8 8-8-1.412-8-8m8 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6"/>
  </symbol>
  <symbol id="diffs-icon-symbol-modified-duo" viewBox="0 0 16 16">
    <path d="M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8" opacity=".2"/><path d="M11 8a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/>
  </symbol>
  <symbol id="diffs-icon-symbol-modified-fill" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8m0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-moved" viewBox="0 0 16 16">
    <path d="M1.788 4.296c.196-.88.478-1.381.802-1.706s.826-.606 1.706-.802C5.194 1.588 6.387 1.5 8 1.5s2.806.088 3.704.288c.88.196 1.381.478 1.706.802s.607.826.802 1.706c.2.898.288 2.091.288 3.704s-.088 2.806-.288 3.704c-.195.88-.478 1.381-.802 1.706s-.826.607-1.706.802c-.898.2-2.091.288-3.704.288s-2.806-.088-3.704-.288c-.88-.195-1.381-.478-1.706-.802s-.606-.826-.802-1.706C1.588 10.806 1.5 9.613 1.5 8s.088-2.806.288-3.704M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8"/><path d="M8.495 4.695a.75.75 0 0 0-.05 1.06L10.486 8l-2.041 2.246a.75.75 0 0 0 1.11 1.008l2.5-2.75a.75.75 0 0 0 0-1.008l-2.5-2.75a.75.75 0 0 0-1.06-.051m-4 0a.75.75 0 0 0-.05 1.06l2.044 2.248-1.796 1.995a.75.75 0 0 0 1.114 1.004l2.25-2.5a.75.75 0 0 0-.002-1.007l-2.5-2.75a.75.75 0 0 0-1.06-.05"/>
  </symbol>
  <symbol id="diffs-icon-symbol-moved-duo" viewBox="0 0 16 16">
    <path d="M8 0C1.412 0 0 1.412 0 8s1.412 8 8 8 8-1.412 8-8-1.412-8-8-8" opacity=".2"/><path d="M8.496 4.695a.75.75 0 0 0-.051 1.06L10.486 8l-2.041 2.246a.75.75 0 0 0 1.11 1.008l2.5-2.75a.75.75 0 0 0 0-1.008l-2.5-2.75a.75.75 0 0 0-1.06-.051m-4 0a.75.75 0 0 0-.051 1.06L6.49 8.003 4.693 9.998a.75.75 0 0 0 1.114 1.004l2.25-2.5a.75.75 0 0 0-.002-1.007l-2.5-2.75a.75.75 0 0 0-1.06-.05"/>
  </symbol>
  <symbol id="diffs-icon-symbol-moved-fill" viewBox="0 0 16 16">
    <path fill-rule="evenodd" d="M8 0c6.588 0 8 1.412 8 8s-1.412 8-8 8-8-1.412-8-8 1.412-8 8-8m1.555 4.745a.75.75 0 0 0-1.11 1.01L10.486 8l-2.04 2.245a.75.75 0 0 0 1.109 1.01l2.5-2.75a.75.75 0 0 0 0-1.01zm-4 0a.75.75 0 0 0-1.11 1.01l2.043 2.248-1.796 1.995a.75.75 0 0 0 1.116 1.004l2.25-2.5a.75.75 0 0 0-.003-1.007z" clip-rule="evenodd"/>
  </symbol>
  <symbol id="diffs-icon-symbol-ref" viewBox="0 0 16 16">
    <path d="M1.5 8c0 1.613.088 2.806.288 3.704.196.88.478 1.381.802 1.706.286.286.71.54 1.41.73V1.86c-.7.19-1.124.444-1.41.73-.324.325-.606.826-.802 1.706C1.588 5.194 1.5 6.387 1.5 8m4 6.397c.697.07 1.522.103 2.5.103 1.613 0 2.806-.088 3.704-.288.88-.195 1.381-.478 1.706-.802s.607-.826.802-1.706c.2-.898.288-2.091.288-3.704s-.088-2.806-.288-3.704c-.195-.88-.478-1.381-.802-1.706s-.826-.606-1.706-.802C10.806 1.588 9.613 1.5 8 1.5c-.978 0-1.803.033-2.5.103zM0 8c0-6.588 1.412-8 8-8s8 1.412 8 8-1.412 8-8 8-8-1.412-8-8m7-2a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"/>
  </symbol>
</svg>`;
// node_modules/@pierre/diffs/dist/utils/getOrCreateCodeNode.js
function getOrCreateCodeNode({ code, pre, columnType, rowSpan, containerSize = false } = {}) {
	if (code == null) {
		code = document.createElement("code");
		code.setAttribute("data-code", "");
		if (columnType != null) code.setAttribute(`data-${columnType}`, "");
		pre?.appendChild(code);
	}
	if (rowSpan != null) code.style.setProperty("grid-row", `span ${rowSpan}`);
	else code.style.removeProperty("grid-row");
	if (containerSize) code.setAttribute("data-container-size", "");
	else code.removeAttribute("data-container-size");
	return code;
}
// node_modules/@pierre/diffs/dist/utils/prerenderHTMLIfNecessary.js
function prerenderHTMLIfNecessary(element, html) {
	if (html == null) return;
	const shadowRoot = element.shadowRoot ?? element.attachShadow({ mode: "open" });
	if (shadowRoot.innerHTML === "") shadowRoot.innerHTML = html;
}
// node_modules/@pierre/diffs/dist/utils/setWrapperNodeProps.js
function setPreNodeProperties(pre, { type, diffIndicators, disableBackground, disableLineNumbers, overflow, split, totalLines, customProperties }) {
	if (customProperties != null) for (const key in customProperties) {
		const value = customProperties[key];
		if (value != null) pre.setAttribute(key, `${value}`);
	}
	if (type === "diff") {
		pre.setAttribute("data-diff", "");
		pre.removeAttribute("data-file");
	} else {
		pre.setAttribute("data-file", "");
		pre.removeAttribute("data-diff");
	}
	switch (diffIndicators) {
		case "bars":
		case "classic":
			pre.setAttribute("data-indicators", diffIndicators);
			break;
		case "none": pre.removeAttribute("data-indicators");
	}
	if (disableLineNumbers) pre.setAttribute("data-disable-line-numbers", "");
	else pre.removeAttribute("data-disable-line-numbers");
	if (disableBackground) pre.removeAttribute("data-background");
	else pre.setAttribute("data-background", "");
	if (type === "diff") pre.setAttribute("data-diff-type", split ? "split" : "single");
	else pre.removeAttribute("data-diff-type");
	pre.setAttribute("data-overflow", overflow);
	pre.style.setProperty("--diffs-min-number-column-width-default", `${`${totalLines}`.length}ch`);
	return pre;
}
// node_modules/@pierre/diffs/dist/utils/isStyleNode.js
function isStyleNode(element) {
	if (typeof HTMLStyleElement !== "undefined" && element instanceof HTMLStyleElement) return true;
	const tagName = element.tagName ?? element.nodeName;
	return typeof tagName === "string" && tagName.toLowerCase() === "style";
}
// node_modules/@pierre/diffs/dist/utils/createSVGSpriteElement.js
var parsedSpriteSheets = /* @__PURE__ */ new WeakMap();
function createSVGSpriteElement() {
	let parsed = parsedSpriteSheets.get(document);
	if (parsed == null) {
		const container = document.createElement("div");
		container.innerHTML = SVGSpriteSheet;
		const firstChild = container.firstChild;
		if (!(firstChild instanceof SVGElement)) return;
		firstChild.remove();
		parsed = firstChild;
		parsedSpriteSheets.set(document, parsed);
	}
	return parsed.cloneNode(true);
}
/**
* Prerendered HTML carries only the icons its own markup uses (see
* ssr/renderHTML.ts). Hydration swaps such a partial sheet for the full one,
* so icons the component renders later (separators, gutter utility, header
* changes) still resolve.
*/
function hydrateSVGSpriteElement(element) {
	if (!element.hasAttribute("data-icon-sprite-partial")) return element;
	const full = createSVGSpriteElement();
	if (full == null) return element;
	element.replaceWith(full);
	return full;
}
// node_modules/@pierre/diffs/dist/utils/editSessionAnnotations.js
/**
* Creates session state when an editor attaches. The array is kept as-is for
* both `provided` and `current`, and we record each annotation's slot name
* before any edits can move it.
*
* `previousSession` covers a whole new file or diff arriving mid-edit. The
* annotations that come with it describe the new document, so we rebuild the
* session around them — but any annotation the outgoing session already
* named keeps that name, since the caller's content is already rendered into
* a slot with it. Names for annotations that didn't survive the swap are
* simply dropped.
*/
function adoptEditSessionAnnotations(annotations, getName, previousSession) {
	const slotNames = /* @__PURE__ */ new Map();
	for (const annotation of annotations) {
		const source = getLineAnnotationSource(annotation);
		slotNames.set(source, previousSession?.slotNames.get(source) ?? getName(annotation));
	}
	return {
		provided: annotations,
		current: annotations,
		slotNames
	};
}
/**
* Handles the caller passing a brand new annotations array while editing is
* active. We take it exactly as given — line numbers are read against the
* document as currently edited, and there's no merging with what the session
* had — so it replaces both `provided` and `current`. Annotations we've seen
* before keep their recorded slot names; new ones record a name for wherever
* they landed.
*/
function writeEditSessionAnnotations(session, annotations, getName) {
	for (const annotation of annotations) {
		const source = getLineAnnotationSource(annotation);
		if (!session.slotNames.has(source)) session.slotNames.set(source, getName(annotation));
	}
	session.provided = annotations;
	session.current = annotations;
}
/**
* Every slot name an editable component renders resolves through here. With
* no active session this is just the normal position-derived name. During a
* session we return the recorded name instead, and an annotation we've never
* seen records its name the first time anyone asks. That way everything that
* writes slot names — the renderers, the editor, the light-DOM wrappers —
* lands on the same name for the same annotation.
*/
function resolveEditSessionSlotName(session, annotation, getName) {
	if (session == null) return getName(annotation);
	const source = getLineAnnotationSource(annotation);
	let name = session.slotNames.get(source);
	if (name == null) {
		name = getName(annotation);
		session.slotNames.set(source, name);
	}
	return name;
}
// node_modules/@pierre/diffs/dist/utils/shouldUseTokenTransformer.js
function shouldUseTokenTransformer(options) {
	return options?.useTokenTransformer === true || options?.onTokenClick != null || options?.onTokenEnter != null || options?.onTokenLeave != null;
}
// node_modules/@pierre/diffs/dist/utils/guardWebKitScrollDuringRebuild.js
/**
* Runs a wholesale code-column rebuild with the pre element's height pinned,
* working around a WebKit bug (https://bugs.webkit.org/show_bug.cgi?id=308027):
* when the subtree of a `container-type: inline-size` element is rewritten in
* bulk (column innerHTML swaps, grid-row span rewrites), WebKit resolves the
* ancestor scroller's offset against a transiently collapsed interim layout
* and clamps scrollTop to 0 — the scroller visibly jumps to the top on every
* edit. Pinning `min-height` keeps that interim layout at full height so the
* scroll offset survives; the layout read before unpinning is required, since
* it materializes the interim layout while the pin is active.
*
* Both the pin height read and the pinned-layout read force a synchronous
* layout, so callers own the gating via shouldGuardRebuildScroll: Safari-only,
* edit-mode-only, and never inside CodeView's batched read/write render pass.
*/
function guardWebKitScrollDuringRebuild(pre, rebuild) {
	const height = pre?.offsetHeight ?? 0;
	if (pre == null || height === 0) {
		rebuild();
		return;
	}
	pre.style.minHeight = `${height}px`;
	try {
		rebuild();
		pre.offsetHeight;
	} finally {
		pre.style.minHeight = "";
	}
}
// node_modules/@pierre/diffs/dist/utils/hostTheme.js
function upsertHostThemeStyle({ shadowRoot, currentNode, themeCSS }) {
	if (themeCSS.trim() === "") {
		currentNode?.remove();
		return;
	}
	currentNode ??= createHostThemeStyleNode();
	currentNode.textContent = themeCSS;
	if (currentNode.parentNode !== shadowRoot) shadowRoot.appendChild(currentNode);
	return currentNode;
}
function createHostThemeStyleNode() {
	const node = document.createElement("style");
	node.setAttribute(THEME_CSS_ATTRIBUTE, "");
	return node;
}
// node_modules/@pierre/diffs/dist/worker/errors.js
/** The pool was terminated while the operation was pending. */
var WorkerPoolTerminatedError = class extends Error {
	constructor() {
		super("WorkerPoolManager: operation canceled because the pool terminated");
		this.name = "WorkerPoolTerminatedError";
	}
};
/** The task was replaced or removed before it completed. */
var WorkerPoolTaskCanceledError = class extends Error {
	constructor() {
		super("WorkerPoolManager: operation canceled before the task completed");
		this.name = "WorkerPoolTaskCanceledError";
	}
};
/**
* Worker setup failed and the pool has no usable workers. The pool rejects
* pending initialization and highlight requests with this error. Components
* highlight on the main thread.
*/
var WorkerPoolWorkerError = class extends Error {
	constructor(message, options) {
		super(message, options);
		this.name = "WorkerPoolWorkerError";
	}
};
var reportedWorkerErrors = /* @__PURE__ */ new WeakSet();
/**
* Returns true when an operation was canceled because the pool was terminated
* or the task was replaced or removed before completion.
*/
function isWorkerPoolCancellation(error) {
	return error instanceof WorkerPoolTerminatedError || error instanceof WorkerPoolTaskCanceledError;
}
/**
* Returns true for cancellations and worker errors passed to onWorkerError.
* Callers use this to skip cancellation logs and duplicate error reports.
*/
function isHandledWorkerPoolError(error) {
	return isWorkerPoolCancellation(error) || error instanceof WorkerPoolWorkerError && reportedWorkerErrors.has(error);
}
// node_modules/@pierre/diffs/dist/components/web-components.js
if (typeof HTMLElement !== "undefined" && customElements.get("diffs-container") == null) {
	let sheet;
	class FileDiffContainer extends HTMLElement {
		constructor() {
			super();
			if (this.shadowRoot != null) return;
			const shadowRoot = this.attachShadow({ mode: "open" });
			if (sheet == null) {
				sheet = new CSSStyleSheet();
				sheet.replaceSync(style_default);
			}
			shadowRoot.adoptedStyleSheets = [sheet];
		}
		connectedCallback() {
			getMeasuredScrollbarGutter(this.shadowRoot ?? this.attachShadow({ mode: "open" }));
		}
	}
	customElements.define(DIFFS_TAG_NAME, FileDiffContainer);
}
// node_modules/@pierre/diffs/dist/utils/areDiffTargetsEqual.js
function areDiffTargetsEqual(diffA, diffB) {
	return diffA?.cacheKey != null || diffB?.cacheKey != null ? diffA?.cacheKey === diffB?.cacheKey : diffA === diffB;
}
// node_modules/@pierre/diffs/dist/utils/areFilesEqual.js
function areFilesEqual(fileA, fileB) {
	return fileA?.cacheKey === fileB?.cacheKey && fileA?.contents === fileB?.contents && fileA?.name === fileB?.name && fileA?.lang === fileB?.lang;
}
// node_modules/@pierre/diffs/dist/utils/cloneFileDiffMetadata.js
function cloneHunks(hunks) {
	return hunks.map((hunk) => ({
		...hunk,
		hunkContent: hunk.hunkContent.map((content) => ({ ...content }))
	}));
}
function cloneFileDiffMetadata(fileDiff) {
	return {
		...fileDiff,
		hunks: cloneHunks(fileDiff.hunks),
		deletionLines: [...fileDiff.deletionLines],
		additionLines: [...fileDiff.additionLines]
	};
}
// node_modules/@pierre/diffs/dist/utils/splitWithNewlines.js
var LINES = /[^\n]*\n|[^\n]+/g;
/** Split after LF, preserving line endings and an empty string input. */
function splitWithNewlines$1(contents) {
	const firstLF = contents.indexOf("\n");
	if (firstLF === -1 || firstLF === contents.length - 1) return [contents];
	return contents.match(LINES) ?? [""];
}
// node_modules/@pierre/diffs/dist/utils/composeCacheKey.js
var CACHE_KEY_VERSION = 1;
/** Encodes caller-controlled segments without delimiter ambiguity. */
function composeCacheKey(scope, ...segments) {
	return `ck${CACHE_KEY_VERSION}:${JSON.stringify([scope, ...segments])}`;
}
// node_modules/@pierre/diffs/dist/utils/splitFileContents.js
/**
* Splits file contents into lines using the same logic as diff parsing.
* - Preserves trailing newlines on each line
*
* @param contents - The raw file contents string
* @returns Array of lines with newlines preserved
*/
function splitFileContents$1(contents) {
	return contents !== "" ? splitWithNewlines$1(contents) : [];
}
// node_modules/@pierre/diffs/dist/utils/hydratePartialDiff.js
/**
* Hydrates a partial diff with full file line arrays, preserving its hunks.
* Pass the options used to parse the patch so derived cache keys distinguish
* line-matching modes.
*/
function hydratePartialDiff(type, fileDiff, files, parseDiffOptions = {}) {
	const targetFileDiff = type === "clone" ? cloneFileDiffMetadata(fileDiff) : fileDiff;
	if (!targetFileDiff.isPartial) throw new Error("hydratePartialDiff: fileDiff must be partial");
	switch (targetFileDiff.type) {
		case "change":
		case "rename-changed": return hydrateTwoSidedFileDiff(targetFileDiff, requireOldFile(targetFileDiff, files), requireNewFile(targetFileDiff, files), parseDiffOptions);
		case "rename-pure": {
			const newFile = requireNewFile(targetFileDiff, files);
			requireMissingOldFile(targetFileDiff, files);
			const lines = splitFileContents$1(newFile.contents);
			targetFileDiff.isPartial = false;
			targetFileDiff.deletionLines = lines;
			targetFileDiff.additionLines = lines;
			targetFileDiff.deletionCharacterCount = newFile.contents.length;
			targetFileDiff.additionCharacterCount = newFile.contents.length;
			setHydratedCacheKey(targetFileDiff, null, newFile, parseDiffOptions);
			return targetFileDiff;
		}
	}
	throw new Error(`hydratePartialDiff: ${targetFileDiff.type} diffs cannot be hydrated from loaded files`);
}
function hydrateTwoSidedFileDiff(fileDiff, oldFile, newFile, parseDiffOptions) {
	const deletionLines = splitFileContents$1(oldFile.contents);
	const additionLines = splitFileContents$1(newFile.contents);
	const { hunks, splitLineCount, unifiedLineCount } = hydrateHunks(fileDiff.hunks, additionLines.length);
	fileDiff.hunks = hunks;
	fileDiff.splitLineCount = splitLineCount;
	fileDiff.unifiedLineCount = unifiedLineCount;
	fileDiff.isPartial = false;
	fileDiff.deletionLines = deletionLines;
	fileDiff.additionLines = additionLines;
	fileDiff.deletionCharacterCount = oldFile.contents.length;
	fileDiff.additionCharacterCount = newFile.contents.length;
	setHydratedCacheKey(fileDiff, oldFile, newFile, parseDiffOptions);
	return fileDiff;
}
function hydrateHunks(hunks, totalAdditionLines) {
	let splitLineCount = 0;
	let unifiedLineCount = 0;
	let lastHunkAdditionEnd = 0;
	const hydratedHunks = [];
	for (const hunk of hunks) {
		const additionLineIndex = Math.max(hunk.additionStart - 1, 0);
		const deletionLineIndex = Math.max(hunk.deletionStart - 1, 0);
		let contentAdditionLineIndex = additionLineIndex;
		let contentDeletionLineIndex = deletionLineIndex;
		let hunkAdditionLines = 0;
		let hunkDeletionLines = 0;
		let hunkSplitLineCount = 0;
		let hunkUnifiedLineCount = 0;
		const hunkContent = [];
		for (const content of hunk.hunkContent) {
			if (content.type === "context") {
				hunkContent.push({
					...content,
					additionLineIndex: contentAdditionLineIndex,
					deletionLineIndex: contentDeletionLineIndex
				});
				contentAdditionLineIndex += content.lines;
				contentDeletionLineIndex += content.lines;
				hunkSplitLineCount += content.lines;
				hunkUnifiedLineCount += content.lines;
				continue;
			}
			hunkContent.push({
				...content,
				additionLineIndex: contentAdditionLineIndex,
				deletionLineIndex: contentDeletionLineIndex
			});
			contentAdditionLineIndex += content.additions;
			contentDeletionLineIndex += content.deletions;
			hunkAdditionLines += content.additions;
			hunkDeletionLines += content.deletions;
			hunkSplitLineCount += Math.max(content.additions, content.deletions);
			hunkUnifiedLineCount += content.additions + content.deletions;
		}
		const collapsedBefore = Math.max(getHunkSideStartBoundary(hunk.additionStart, hunk.additionCount) - lastHunkAdditionEnd, 0);
		hydratedHunks.push({
			...hunk,
			collapsedBefore,
			additionLineIndex,
			deletionLineIndex,
			additionLines: hunkAdditionLines,
			deletionLines: hunkDeletionLines,
			hunkContent,
			splitLineStart: splitLineCount + collapsedBefore,
			unifiedLineStart: unifiedLineCount + collapsedBefore,
			splitLineCount: hunkSplitLineCount,
			unifiedLineCount: hunkUnifiedLineCount
		});
		splitLineCount += collapsedBefore + hunkSplitLineCount;
		unifiedLineCount += collapsedBefore + hunkUnifiedLineCount;
		lastHunkAdditionEnd = getHunkSideEndBoundary(hunk.additionStart, hunk.additionCount);
	}
	if (hydratedHunks.length > 0) {
		const lastHunk = hydratedHunks[hydratedHunks.length - 1];
		const lastHunkEnd = getHunkSideEndBoundary(lastHunk.additionStart, lastHunk.additionCount);
		const collapsedAfter = Math.max(totalAdditionLines - lastHunkEnd, 0);
		splitLineCount += collapsedAfter;
		unifiedLineCount += collapsedAfter;
	}
	return {
		hunks: hydratedHunks,
		splitLineCount,
		unifiedLineCount
	};
}
function requireOldFile(fileDiff, files) {
	if (files.oldFile == null) throw new Error(`hydratePartialDiff: ${fileDiff.type} diff for ${fileDiff.name} requires oldFile`);
	return files.oldFile;
}
function requireNewFile(fileDiff, files) {
	if (files.newFile == null) throw new Error(`hydratePartialDiff: ${fileDiff.type} diff for ${fileDiff.name} requires newFile`);
	return files.newFile;
}
function requireMissingOldFile(fileDiff, files) {
	if (files.oldFile !== null) throw new Error(`hydratePartialDiff: ${fileDiff.type} diff for ${fileDiff.name} requires oldFile to be null`);
}
function getHydratedCacheKey(fileDiff, oldFile, newFile, parseDiffOptions) {
	if (fileDiff.cacheKey != null) return `${fileDiff.cacheKey}:hydrated`;
	return getLoadedFileCacheKey(oldFile, newFile, parseDiffOptions);
}
function setHydratedCacheKey(fileDiff, oldFile, newFile, parseDiffOptions) {
	const cacheKey = getHydratedCacheKey(fileDiff, oldFile, newFile, parseDiffOptions);
	if (cacheKey == null) {
		delete fileDiff.cacheKey;
		return;
	}
	fileDiff.cacheKey = cacheKey;
}
function getLoadedFileCacheKey(oldFile, newFile, parseDiffOptions) {
	if (oldFile != null && newFile != null) return oldFile.cacheKey != null && newFile.cacheKey != null ? composeCacheKey(parseDiffOptions.disableLineMatching === true ? "hydrated-files-raw" : "hydrated-files", oldFile.cacheKey, newFile.cacheKey) : void 0;
	return oldFile?.cacheKey ?? newFile?.cacheKey;
}
// node_modules/@pierre/diffs/dist/utils/detachString.js
var stringDetachEncoder = new TextEncoder();
var stringDetachDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
var SURROGATE_CODE_UNIT_PATTERN = /[\uD800-\uDFFF]/;
var STRING_DETACH_INITIAL_BUFFER_SIZE = 1024;
var stringDetachBuffer = new Uint8Array(STRING_DETACH_INITIAL_BUFFER_SIZE);
function releaseStringDetachBuffer() {
	if (stringDetachBuffer.length !== STRING_DETACH_INITIAL_BUFFER_SIZE) stringDetachBuffer = new Uint8Array(STRING_DETACH_INITIAL_BUFFER_SIZE);
}
function detachString(value) {
	if (value.length === 0) return value;
	if (SURROGATE_CODE_UNIT_PATTERN.test(value)) return JSON.parse(JSON.stringify(value));
	const requiredByteLength = value.length * 3;
	if (stringDetachBuffer.length < requiredByteLength) stringDetachBuffer = new Uint8Array(requiredByteLength);
	const { written } = stringDetachEncoder.encodeInto(value, stringDetachBuffer);
	return stringDetachDecoder.decode(stringDetachBuffer.subarray(0, written));
}
// node_modules/@pierre/diffs/dist/utils/parseQuotedDiffFileName.js
var filenameDecoder = new TextDecoder("utf-8", { ignoreBOM: true });
var NAMED_ESCAPES = {
	"\"": "\"",
	"\\": "\\",
	a: "\x07",
	b: "\b",
	t: "	",
	n: "\n",
	v: "\v",
	f: "\f",
	r: "\r"
};
function parseQuotedDiffFileName(input) {
	if (input[0] !== "\"") return;
	let fileName = "";
	let index = 1;
	while (index < input.length) {
		const char = input[index];
		if (char === "\"") return {
			fileName,
			rawLength: index + 1
		};
		if (char !== "\\") {
			fileName += char;
			index++;
			continue;
		}
		const escaped = NAMED_ESCAPES[input[index + 1]];
		if (escaped != null) {
			fileName += escaped;
			index += 2;
			continue;
		}
		const bytes = [];
		do {
			const byte = readOctalByte(input, index + 1);
			if (byte == null) return;
			bytes.push(byte);
			index += 4;
		} while (input[index] === "\\" && input[index + 1] >= "0" && input[index + 1] <= "7");
		fileName += filenameDecoder.decode(new Uint8Array(bytes));
	}
}
function readOctalByte(input, index) {
	const first = input.charCodeAt(index) - 48;
	const second = input.charCodeAt(index + 1) - 48;
	const third = input.charCodeAt(index + 2) - 48;
	if (first >= 0 && first <= 3 && second >= 0 && second <= 7 && third >= 0 && third <= 7) return first * 64 + second * 8 + third;
}
// node_modules/@pierre/diffs/dist/utils/realignChangeContent.js
var MAX_ALIGNMENT_COMPARISONS = 4096;
var MIN_IMPROVEMENT_PER_PAIR = .5;
/**
* Re-split count-mismatched change blocks in every hunk so paired lines are
* chosen by content similarity instead of position. Mutates `hunks` in place
* without moving changes across context lines; rendered row counts are
* unchanged (a split block covers the same split/unified rows as the original).
*/
function realignChangeContentBySimilarity(diff) {
	for (const hunk of diff.hunks) for (let index = 0; index < hunk.hunkContent.length; index++) {
		const content = hunk.hunkContent[index];
		if (content.type !== "change") continue;
		const replacement = realignChangeBlock(diff, content);
		if (replacement != null) {
			hunk.hunkContent.splice(index, 1, ...replacement);
			index += replacement.length - 1;
		}
	}
}
/**
* During editing, slide pure insert/delete blocks made entirely of blank lines
* to the top of the blank run they sit in. Adding or removing a blank line next to
* existing blanks is ambiguous, and the diff library reports the change at
* the run's bottom — so pressing Enter at the end of a line marks a blank
* *below* the caret as inserted while the caret's own new line renders as
* context. Sliding up anchors the change to the content above it (the caret
* line after an Enter) instead.
*
* `resolveSlide` receives each block that qualifies along with the full
* distance to the run's top and returns how far to actually move it; 0 keeps
* the parsed position. Without it, every qualifying block slides to the top.
*
* The slide only applies when the block comes to rest directly beneath
* remaining in-hunk content. A slide that would consume the
* hunk's entire leading context was stopped by the hunk's edge — a context
* window cut, not the top of the blank run — and that landing spot is
* arbitrary, so the block keeps the library's bottom-of-run anchor (which
* sits against the content below the run). Non-blank blocks never slide, so
* code that merely ends like its neighbor (an added function before an
* identical `}`) keeps the library's canonical position.
*/
function slideBlankBoundaryBlocksUp(hunk, diff, resolveSlide) {
	const { hunkContent } = hunk;
	for (let index = 1; index < hunkContent.length; index++) {
		const block = hunkContent[index];
		const previous = hunkContent[index - 1];
		if (block.type !== "change" || block.additions > 0 && block.deletions > 0 || previous.type !== "context") continue;
		const isInsert = block.additions > 0;
		const lines = isInsert ? diff.additionLines : diff.deletionLines;
		const blockStart = isInsert ? block.additionLineIndex : block.deletionLineIndex;
		const blockLength = isInsert ? block.additions : block.deletions;
		const unit = lines[blockStart] ?? "";
		if (unit.trim() !== "") continue;
		let uniform = true;
		for (let offset = 1; offset < blockLength; offset++) if (lines[blockStart + offset] !== unit) {
			uniform = false;
			break;
		}
		if (!uniform) continue;
		let slide = 0;
		while (slide < previous.lines && diff.additionLines[previous.additionLineIndex + previous.lines - 1 - slide] === unit) slide++;
		if (slide === 0) continue;
		if (index === 1 && slide === previous.lines) continue;
		if (resolveSlide != null) {
			slide = resolveSlide(block, slide);
			if (slide === 0) continue;
		}
		block.additionLineIndex -= slide;
		block.deletionLineIndex -= slide;
		const blockAdditionEnd = block.additionLineIndex + block.additions;
		const blockDeletionEnd = block.deletionLineIndex + block.deletions;
		const next = hunkContent[index + 1];
		if (next?.type === "context") {
			next.lines += slide;
			next.additionLineIndex = blockAdditionEnd;
			next.deletionLineIndex = blockDeletionEnd;
		} else hunkContent.splice(index + 1, 0, {
			type: "context",
			lines: slide,
			additionLineIndex: blockAdditionEnd,
			deletionLineIndex: blockDeletionEnd
		});
		previous.lines -= slide;
		if (previous.lines === 0) {
			hunkContent.splice(index - 1, 1);
			index--;
		}
	}
}
function realignChangeBlock(diff, content) {
	const { deletions, additions, deletionLineIndex, additionLineIndex } = content;
	const pairCount = Math.min(deletions, additions);
	const surplus = Math.abs(additions - deletions);
	if (pairCount === 0 || surplus === 0 || pairCount * (surplus + 1) > MAX_ALIGNMENT_COMPARISONS) return null;
	const strippedDeletions = [];
	for (let line = 0; line < deletions; line++) strippedDeletions.push(stripWhitespace(diff.deletionLines[deletionLineIndex + line] ?? ""));
	const strippedAdditions = [];
	for (let line = 0; line < additions; line++) strippedAdditions.push(stripWhitespace(diff.additionLines[additionLineIndex + line] ?? ""));
	const additionsAreLonger = additions > deletions;
	let bestOffset = 0;
	let bestScore = -1;
	for (let offset = 0; offset <= surplus; offset++) {
		let score = 0;
		for (let pair = 0; pair < pairCount; pair++) score += lineSimilarity(strippedDeletions[pair + (additionsAreLonger ? 0 : offset)], strippedAdditions[pair + (additionsAreLonger ? offset : 0)]);
		if (offset === 0) bestScore = score + pairCount * MIN_IMPROVEMENT_PER_PAIR;
		else if (score > bestScore) {
			bestScore = score;
			bestOffset = offset;
		}
	}
	if (bestOffset === 0) return null;
	const blocks = [];
	const pushBlock = (blockDeletions, blockAdditions, blockDeletionIndex, blockAdditionIndex) => {
		if (blockDeletions > 0 || blockAdditions > 0) blocks.push({
			type: "change",
			deletions: blockDeletions,
			additions: blockAdditions,
			deletionLineIndex: blockDeletionIndex,
			additionLineIndex: blockAdditionIndex
		});
	};
	if (additionsAreLonger) {
		pushBlock(0, bestOffset, deletionLineIndex, additionLineIndex);
		pushBlock(pairCount, pairCount, deletionLineIndex, additionLineIndex + bestOffset);
		pushBlock(0, additions - pairCount - bestOffset, deletionLineIndex + pairCount, additionLineIndex + bestOffset + pairCount);
	} else {
		pushBlock(bestOffset, 0, deletionLineIndex, additionLineIndex);
		pushBlock(pairCount, pairCount, deletionLineIndex + bestOffset, additionLineIndex);
		pushBlock(deletions - pairCount - bestOffset, 0, deletionLineIndex + bestOffset + pairCount, additionLineIndex + pairCount);
	}
	return blocks;
}
var WHITESPACE = /\s+/g;
function stripWhitespace(line) {
	return line.replace(WHITESPACE, "");
}
function lineSimilarity(a, b) {
	if (a === b) return 1;
	const maxLength = Math.max(a.length, b.length);
	const minLength = Math.min(a.length, b.length);
	if (minLength === 0) return 0;
	let prefix = 0;
	while (prefix < minLength && a[prefix] === b[prefix]) prefix++;
	let suffix = 0;
	while (suffix < minLength - prefix && a[a.length - 1 - suffix] === b[b.length - 1 - suffix]) suffix++;
	return (prefix + suffix) / maxLength;
}
// node_modules/@pierre/diffs/dist/utils/parsePatchFiles.js
var GIT_DIFF_HEADER_FILENAMES = /^diff --git ("a\/(?:[^"\\]|\\.)*"|a\/.+?) ("b\/(?:[^"\\]|\\.)*"|b\/.+?)$/;
function _processPatch(data, { cacheKeyPrefix, disableLineMatching, throwOnError = false } = {}, patchIndex) {
	const isGitDiff = isGitDiffPatch(data);
	const rawFiles = isGitDiff ? splitGitDiffFiles(data) : splitUnifiedDiffFiles(data);
	const cacheKeyScope = disableLineMatching === true ? "patch-file-raw" : "patch-file";
	let patchMetadata;
	const files = [];
	for (const fileOrPatchMetadata of rawFiles) {
		if (isGitDiff && !GIT_DIFF_FILE_BREAK_REGEX.test(fileOrPatchMetadata)) {
			if (patchMetadata == null) patchMetadata = detachString(fileOrPatchMetadata);
			else if (throwOnError) throw Error("parsePatchContent: unknown file blob");
			else console.error("parsePatchContent: unknown file blob:", fileOrPatchMetadata);
			continue;
		} else if (!isGitDiff && !startsWithUnifiedDiffFileHeader(fileOrPatchMetadata)) {
			if (patchMetadata == null) patchMetadata = detachString(fileOrPatchMetadata);
			else if (throwOnError) throw Error("parsePatchContent: unknown file blob");
			else console.error("parsePatchContent: unknown file blob:", fileOrPatchMetadata);
			continue;
		}
		const currentFile = _processFile(fileOrPatchMetadata, {
			cacheKey: cacheKeyPrefix != null ? patchIndex == null ? composeCacheKey(cacheKeyScope, cacheKeyPrefix, String(files.length)) : composeCacheKey(cacheKeyScope, cacheKeyPrefix, String(patchIndex), String(files.length)) : void 0,
			isGitDiff,
			disableLineMatching,
			throwOnError
		});
		if (currentFile != null) files.push(currentFile);
	}
	return {
		patchMetadata,
		files
	};
}
function processFile(fileDiffString, options) {
	try {
		return _processFile(fileDiffString, options);
	} finally {
		releaseStringDetachBuffer();
	}
}
function _processFile(fileDiffString, { cacheKey, disableLineMatching = false, isGitDiff = GIT_DIFF_FILE_BREAK_REGEX.test(fileDiffString), oldFile, newFile, throwOnError = false } = {}) {
	let lastHunkEnd = 0;
	const hunks = splitAtLinePrefix(fileDiffString, "@@ ");
	let currentFile;
	const isPartial = oldFile == null || newFile == null;
	let deletionLineIndex = 0;
	let additionLineIndex = 0;
	for (const hunk of hunks) {
		const lines = splitWithNewlines(hunk);
		const firstLine = lines[0];
		if (firstLine == null) {
			if (throwOnError) throw Error("parsePatchContent: invalid hunk");
			else console.error("parsePatchContent: invalid hunk", hunk);
			continue;
		}
		const fileHeader = parseHunkHeader(firstLine);
		let additionLines = 0;
		let deletionLines = 0;
		if (fileHeader == null || currentFile == null) {
			if (currentFile != null) {
				if (throwOnError) throw Error("parsePatchContent: Invalid hunk");
				else console.error("parsePatchContent: Invalid hunk", hunk);
				continue;
			}
			currentFile = {
				name: "",
				type: "change",
				hunks: [],
				splitLineCount: 0,
				unifiedLineCount: 0,
				isPartial,
				additionLines: !isPartial && oldFile != null && newFile != null ? splitFileContents(newFile.contents) : [],
				deletionLines: !isPartial && oldFile != null && newFile != null ? splitFileContents(oldFile.contents) : [],
				additionCharacterCount: !isPartial && oldFile != null && newFile != null ? newFile.contents.length : 0,
				deletionCharacterCount: !isPartial && oldFile != null && newFile != null ? oldFile.contents.length : 0,
				cacheKey: maybeDetachOptionalString(cacheKey)
			};
			if (currentFile.additionLines.length === 1 && newFile?.contents === "") currentFile.additionLines.length = 0;
			if (currentFile.deletionLines.length === 1 && oldFile?.contents === "") currentFile.deletionLines.length = 0;
			for (const line of lines) {
				if (line.startsWith("diff --git")) {
					const filenameMatch = line.trim().match(GIT_DIFF_HEADER_FILENAMES);
					if (filenameMatch == null) {
						if (throwOnError) throw Error("parsePatchContent: invalid git diff header");
						else console.error("parsePatchContent: invalid git diff header", line);
						continue;
					}
					const prevName = decodeDiffFileName(filenameMatch[1], true);
					const name = decodeDiffFileName(filenameMatch[2], true);
					currentFile.name = detachString(name);
					if (prevName !== name) currentFile.prevName = detachString(prevName);
					continue;
				}
				const filenameMatch = line.startsWith("---") || line.startsWith("+++") ? line.match(FILENAME_HEADER_REGEX) : null;
				if (filenameMatch != null) {
					const [, type, rawFileName] = filenameMatch;
					const fileName = decodeDiffFileName(rawFileName, isGitDiff);
					if (type === "---" && fileName !== "/dev/null") {
						const detachedFileName = detachString(fileName);
						currentFile.prevName = detachedFileName;
						currentFile.name = detachedFileName;
					} else if (type === "+++" && fileName !== "/dev/null") currentFile.name = detachString(fileName);
				} else if (isGitDiff) {
					if (line.startsWith("new mode ")) currentFile.mode = detachString(line.slice(8).trim());
					if (line.startsWith("old mode ")) currentFile.prevMode = detachString(line.slice(8).trim());
					if (line.startsWith("new file mode")) {
						currentFile.type = "new";
						currentFile.mode = detachString(line.slice(13).trim());
					}
					if (line.startsWith("deleted file mode")) {
						currentFile.type = "deleted";
						currentFile.mode = detachString(line.slice(17).trim());
					}
					if (line.startsWith("similarity index")) {
						if (line.startsWith("similarity index 100%")) currentFile.type = "rename-pure";
						else currentFile.type = "rename-changed";
					}
					if (line.startsWith("index ")) {
						const [, prevObjectId, newObjectId, mode] = line.trim().match(INDEX_LINE_METADATA) ?? [];
						if (prevObjectId != null) currentFile.prevObjectId = detachString(prevObjectId);
						if (newObjectId != null) currentFile.newObjectId = detachString(newObjectId);
						if (mode != null) currentFile.mode = detachString(mode);
					}
					if (line.startsWith("rename from ") || line.startsWith("copy from ")) currentFile.prevName = detachString(decodeDiffFileName(line.slice(line.startsWith("rename") ? 12 : 10)));
					if (line.startsWith("rename to ") || line.startsWith("copy to ")) currentFile.name = detachString(decodeDiffFileName(line.slice(line.startsWith("rename") ? 10 : 8)));
				}
			}
			continue;
		}
		let currentContent;
		let lastLineType;
		while (lines.length > 0 && (lines[lines.length - 1] === "\n" || lines[lines.length - 1] === "\r" || lines[lines.length - 1] === "\r\n" || lines[lines.length - 1] === "")) lines.pop();
		const { additionStart, deletionStart } = fileHeader;
		deletionLineIndex = isPartial ? deletionLineIndex : deletionStart - 1;
		additionLineIndex = isPartial ? additionLineIndex : additionStart - 1;
		const hunkData = {
			collapsedBefore: 0,
			splitLineCount: 0,
			splitLineStart: 0,
			unifiedLineCount: 0,
			unifiedLineStart: 0,
			additionCount: fileHeader.additionCount,
			additionStart,
			additionLines,
			deletionCount: fileHeader.deletionCount,
			deletionStart,
			deletionLines,
			deletionLineIndex,
			additionLineIndex,
			hunkContent: [],
			hunkContext: maybeDetachOptionalString(fileHeader.hunkContext),
			hunkSpecs: detachString(firstLine),
			noEOFCRAdditions: false,
			noEOFCRDeletions: false
		};
		let parsedAdditionLines = 0;
		let parsedDeletionLines = 0;
		for (let lineIndex = 1; lineIndex < lines.length; lineIndex++) {
			const rawLine = lines[lineIndex];
			if (parsedAdditionLines >= hunkData.additionCount && parsedDeletionLines >= hunkData.deletionCount && !rawLine.startsWith("\\")) {
				if (!(isHunkBodyLine(rawLine) && !isFormatPatchVersionSeparator(rawLine))) break;
				if (throwOnError) throw Error("parsePatchContent: hunk has more lines than expected");
			}
			const firstChar = rawLine[0];
			if (firstChar !== "+" && firstChar !== "-" && firstChar !== " " && firstChar !== "\\") {
				if (throwOnError) throw Error("parsePatchContent: invalid hunk line");
				console.error(`parseLineType: Invalid firstChar: "${firstChar}", full line: "${rawLine}"`);
				console.error("processFile: invalid rawLine:", rawLine);
				continue;
			}
			const type = parseRawLineType(firstChar);
			if (type === "addition") {
				if (throwOnError && parsedAdditionLines >= hunkData.additionCount) throw Error("parsePatchContent: hunk has too many addition lines");
				const line = getParsedLineContent(rawLine);
				if (currentContent == null || currentContent.type !== "change") {
					currentContent = createContentGroup("change", deletionLineIndex, additionLineIndex);
					hunkData.hunkContent.push(currentContent);
				}
				additionLineIndex++;
				parsedAdditionLines++;
				if (isPartial) {
					currentFile.additionLines.push(line);
					currentFile.additionCharacterCount += line.length;
				}
				currentContent.additions++;
				additionLines++;
				lastLineType = "addition";
			} else if (type === "deletion") {
				if (throwOnError && parsedDeletionLines >= hunkData.deletionCount) throw Error("parsePatchContent: hunk has too many deletion lines");
				const line = getParsedLineContent(rawLine);
				if (currentContent == null || currentContent.type !== "change") {
					currentContent = createContentGroup("change", deletionLineIndex, additionLineIndex);
					hunkData.hunkContent.push(currentContent);
				}
				deletionLineIndex++;
				parsedDeletionLines++;
				if (isPartial) {
					currentFile.deletionLines.push(line);
					currentFile.deletionCharacterCount += line.length;
				}
				currentContent.deletions++;
				deletionLines++;
				lastLineType = "deletion";
			} else if (type === "context") {
				if (throwOnError && (parsedDeletionLines >= hunkData.deletionCount || parsedAdditionLines >= hunkData.additionCount)) throw Error("parsePatchContent: hunk has too many context lines");
				const line = getParsedLineContent(rawLine);
				if (currentContent == null || currentContent.type !== "context") {
					currentContent = createContentGroup("context", deletionLineIndex, additionLineIndex);
					hunkData.hunkContent.push(currentContent);
				}
				additionLineIndex++;
				deletionLineIndex++;
				parsedAdditionLines++;
				parsedDeletionLines++;
				if (isPartial) {
					currentFile.deletionLines.push(line);
					currentFile.additionLines.push(line);
					currentFile.deletionCharacterCount += line.length;
					currentFile.additionCharacterCount += line.length;
				}
				currentContent.lines++;
				lastLineType = "context";
			} else if (type === "metadata" && currentContent != null) {
				if (currentContent.type === "context") {
					hunkData.noEOFCRAdditions = true;
					hunkData.noEOFCRDeletions = true;
				} else if (lastLineType === "deletion") hunkData.noEOFCRDeletions = true;
				else if (lastLineType === "addition") hunkData.noEOFCRAdditions = true;
				if (isPartial && (lastLineType === "addition" || lastLineType === "context")) {
					const lastIndex = currentFile.additionLines.length - 1;
					if (lastIndex >= 0) {
						const line = currentFile.additionLines[lastIndex];
						const cleanedLine = cleanLastNewline(line);
						currentFile.additionLines[lastIndex] = cleanedLine;
						currentFile.additionCharacterCount += cleanedLine.length - line.length;
					}
				}
				if (isPartial && (lastLineType === "deletion" || lastLineType === "context")) {
					const lastIndex = currentFile.deletionLines.length - 1;
					if (lastIndex >= 0) {
						const line = currentFile.deletionLines[lastIndex];
						const cleanedLine = cleanLastNewline(line);
						currentFile.deletionLines[lastIndex] = cleanedLine;
						currentFile.deletionCharacterCount += cleanedLine.length - line.length;
					}
				}
			}
		}
		if (parsedAdditionLines !== hunkData.additionCount || parsedDeletionLines !== hunkData.deletionCount) {
			if (throwOnError) throw Error("parsePatchContent: hunk line count mismatch");
			console.error(`parsePatchContent: hunk line count mismatch: "${firstLine.trimEnd()}", declared old/new ${hunkData.deletionCount}/${hunkData.additionCount}, parsed old/new ${parsedDeletionLines}/${parsedAdditionLines}`);
			const repairedAdditionStart = getHunkSideStartBoundary(hunkData.additionStart, hunkData.additionCount) + (parsedAdditionLines === 0 ? 0 : 1);
			const repairedDeletionStart = getHunkSideStartBoundary(hunkData.deletionStart, hunkData.deletionCount) + (parsedDeletionLines === 0 ? 0 : 1);
			if (!isPartial) {
				const additionStartDelta = repairedAdditionStart - hunkData.additionStart;
				const deletionStartDelta = repairedDeletionStart - hunkData.deletionStart;
				hunkData.additionLineIndex += additionStartDelta;
				hunkData.deletionLineIndex += deletionStartDelta;
				for (const content of hunkData.hunkContent) {
					content.additionLineIndex += additionStartDelta;
					content.deletionLineIndex += deletionStartDelta;
				}
			}
			hunkData.additionStart = repairedAdditionStart;
			hunkData.deletionStart = repairedDeletionStart;
			hunkData.additionCount = parsedAdditionLines;
			hunkData.deletionCount = parsedDeletionLines;
		}
		hunkData.additionLines = additionLines;
		hunkData.deletionLines = deletionLines;
		hunkData.collapsedBefore = Math.max(getHunkSideStartBoundary(hunkData.additionStart, hunkData.additionCount) - lastHunkEnd, 0);
		currentFile.hunks.push(hunkData);
		lastHunkEnd = getHunkSideEndBoundary(hunkData.additionStart, hunkData.additionCount);
		for (const content of hunkData.hunkContent) if (content.type === "context") {
			hunkData.splitLineCount += content.lines;
			hunkData.unifiedLineCount += content.lines;
		} else {
			hunkData.splitLineCount += Math.max(content.additions, content.deletions);
			hunkData.unifiedLineCount += content.deletions + content.additions;
		}
		hunkData.splitLineStart = currentFile.splitLineCount + hunkData.collapsedBefore;
		hunkData.unifiedLineStart = currentFile.unifiedLineCount + hunkData.collapsedBefore;
		currentFile.splitLineCount += hunkData.collapsedBefore + hunkData.splitLineCount;
		currentFile.unifiedLineCount += hunkData.collapsedBefore + hunkData.unifiedLineCount;
	}
	if (currentFile == null) return;
	if (throwOnError && isPartial && !isGitDiff && currentFile.hunks.length === 0) throw Error("parsePatchContent: unified file has no hunks");
	if (currentFile.hunks.length > 0 && !isPartial && currentFile.additionLines.length > 0 && currentFile.deletionLines.length > 0) {
		const lastHunk = currentFile.hunks[currentFile.hunks.length - 1];
		const lastHunkEnd = getHunkSideEndBoundary(lastHunk.additionStart, lastHunk.additionCount);
		const totalFileLines = currentFile.additionLines.length;
		const collapsedAfter = Math.max(totalFileLines - lastHunkEnd, 0);
		currentFile.splitLineCount += collapsedAfter;
		currentFile.unifiedLineCount += collapsedAfter;
	}
	if (!isGitDiff) {
		if (currentFile.prevName != null && currentFile.name !== currentFile.prevName) {
			if (currentFile.hunks.length > 0) currentFile.type = "rename-changed";
			else currentFile.type = "rename-pure";
		} else if ((oldFile == null || oldFile.contents === "") && newFile != null && newFile.contents !== "") currentFile.type = "new";
		else if (oldFile != null && oldFile.contents !== "" && (newFile == null || newFile.contents === "")) currentFile.type = "deleted";
	}
	if (currentFile.type !== "rename-pure" && currentFile.type !== "rename-changed") currentFile.prevName = void 0;
	if (!disableLineMatching) realignChangeContentBySimilarity(currentFile);
	return currentFile;
}
/**
* Parses a patch file string into an array of parsed patches.
*
* @param data - The raw patch file content (supports multi-commit patches)
* @param options - Options for parsing patch text and generating cache keys.
*/
function parsePatchFiles(data, options = {}) {
	const { cacheKeyPrefix, throwOnError = false } = options;
	const patches = [];
	const rawPatches = hasCommitMetadataBoundary(data) ? data.split(COMMIT_METADATA_SPLIT) : [data];
	for (const patch of rawPatches) try {
		patches.push(_processPatch(patch, options, cacheKeyPrefix != null ? patches.length : void 0));
	} catch (error) {
		if (throwOnError) throw error;
		else console.error(error);
	} finally {
		releaseStringDetachBuffer();
	}
	return patches;
}
function decodeDiffFileName(value, stripGitPrefix = false) {
	const rawName = value.trim();
	const name = rawName.startsWith("\"") ? parseQuotedDiffFileName(rawName)?.fileName ?? rawName : rawName;
	return stripGitPrefix && (name.startsWith("a/") || name.startsWith("b/")) ? name.slice(2) : name;
}
function hasCommitMetadataBoundary(data) {
	return data.startsWith("From ") || data.includes("\nFrom ");
}
function splitFileContents(contents) {
	const lines = splitWithNewlines(contents);
	for (let index = 0; index < lines.length; index++) lines[index] = detachString(lines[index]);
	return lines;
}
function splitWithNewlines(contents) {
	if (contents.length === 0) return [""];
	const lines = [];
	let startIndex = 0;
	for (;;) {
		const newlineIndex = contents.indexOf("\n", startIndex);
		if (newlineIndex === -1) break;
		lines.push(contents.slice(startIndex, newlineIndex + 1));
		startIndex = newlineIndex + 1;
	}
	if (startIndex < contents.length) lines.push(contents.slice(startIndex));
	return lines;
}
function splitGitDiffFiles(contents) {
	return splitAtLinePrefix(contents, "diff --git");
}
function splitUnifiedDiffFiles(contents) {
	if (contents.length === 0) return [""];
	const parts = [];
	let partStartIndex = 0;
	let lineStartIndex = 0;
	let remainingDeletionLines = 0;
	let remainingAdditionLines = 0;
	let hasOpenedUnifiedFile = false;
	while (lineStartIndex < contents.length) {
		const nextLineStartIndex = getNextLineStartIndex(contents, lineStartIndex);
		if (remainingDeletionLines <= 0 && remainingAdditionLines <= 0) {
			if (isUnifiedDiffFileHeaderAt(contents, lineStartIndex)) {
				if (lineStartIndex > partStartIndex) parts.push(contents.slice(partStartIndex, lineStartIndex));
				partStartIndex = lineStartIndex;
				hasOpenedUnifiedFile = true;
				lineStartIndex = getNextLineStartIndex(contents, nextLineStartIndex);
				continue;
			}
			if (hasOpenedUnifiedFile && contents.startsWith("@@ -", lineStartIndex)) {
				const fileHeader = parseHunkHeader(contents.slice(lineStartIndex, nextLineStartIndex));
				if (fileHeader != null) {
					remainingDeletionLines = fileHeader.deletionCount;
					remainingAdditionLines = fileHeader.additionCount;
				}
			}
			lineStartIndex = nextLineStartIndex;
			continue;
		}
		const firstChar = contents[lineStartIndex];
		if (firstChar === "\\") {
			lineStartIndex = nextLineStartIndex;
			continue;
		}
		if (firstChar === " ") {
			remainingDeletionLines = Math.max(remainingDeletionLines - 1, 0);
			remainingAdditionLines = Math.max(remainingAdditionLines - 1, 0);
		} else if (firstChar === "-") remainingDeletionLines = Math.max(remainingDeletionLines - 1, 0);
		else if (firstChar === "+") remainingAdditionLines = Math.max(remainingAdditionLines - 1, 0);
		lineStartIndex = nextLineStartIndex;
	}
	parts.push(contents.slice(partStartIndex));
	return parts;
}
function startsWithUnifiedDiffFileHeader(contents) {
	return isUnifiedDiffFileHeaderAt(contents, 0);
}
function isUnifiedDiffFileHeaderAt(contents, lineStartIndex) {
	const nextLineStartIndex = getNextLineStartIndex(contents, lineStartIndex);
	return isUnifiedDiffHeaderLineAt(contents, lineStartIndex, "---") && isUnifiedDiffHeaderLineAt(contents, nextLineStartIndex, "+++");
}
function isUnifiedDiffHeaderLineAt(contents, lineStartIndex, prefix) {
	if (!contents.startsWith(prefix, lineStartIndex)) return false;
	const separator = contents[lineStartIndex + prefix.length];
	if (separator !== " " && separator !== "	") return false;
	for (let index = lineStartIndex + prefix.length + 1; index < contents.length; index++) {
		const char = contents[index];
		if (char === "\n" || char === "\r") break;
		if (char !== " " && char !== "	") return true;
	}
	return false;
}
function getNextLineStartIndex(contents, lineStartIndex) {
	const newlineIndex = contents.indexOf("\n", lineStartIndex);
	return newlineIndex === -1 ? contents.length : newlineIndex + 1;
}
function isHunkBodyLine(line) {
	const firstChar = line[0];
	return firstChar === "+" || firstChar === "-" || firstChar === " ";
}
function isFormatPatchVersionSeparator(line) {
	if (!line.startsWith("--")) return false;
	for (let index = 2; index < line.length; index++) {
		const char = line[index];
		if (char !== " " && char !== "	" && char !== "\n" && char !== "\r") return false;
	}
	return true;
}
function parseHunkHeader(line) {
	if (!line.startsWith("@@ -")) return;
	let index = 4;
	const deletionStartResult = readPositiveInteger(line, index);
	if (deletionStartResult == null) return;
	const deletionStart = deletionStartResult.value;
	index = deletionStartResult.endIndex;
	let deletionCount = 1;
	if (line[index] === ",") {
		const deletionCountResult = readPositiveInteger(line, index + 1);
		if (deletionCountResult == null) return;
		deletionCount = deletionCountResult.value;
		index = deletionCountResult.endIndex;
	}
	if (line[index] !== " " || line[index + 1] !== "+") return;
	index += 2;
	const additionStartResult = readPositiveInteger(line, index);
	if (additionStartResult == null) return;
	const additionStart = additionStartResult.value;
	index = additionStartResult.endIndex;
	let additionCount = 1;
	if (line[index] === ",") {
		const additionCountResult = readPositiveInteger(line, index + 1);
		if (additionCountResult == null) return;
		additionCount = additionCountResult.value;
		index = additionCountResult.endIndex;
	}
	if (line[index] !== " " || line[index + 1] !== "@" || line[index + 2] !== "@") return;
	let hunkContext;
	const contextStartIndex = index + 3;
	if (line[contextStartIndex] === " ") hunkContext = trimLineEnd(line.slice(contextStartIndex + 1));
	return {
		additionCount,
		additionStart,
		deletionCount,
		deletionStart,
		hunkContext
	};
}
function readPositiveInteger(value, startIndex) {
	let index = startIndex;
	let parsedValue = 0;
	for (; index < value.length; index++) {
		const digit = value.charCodeAt(index) - 48;
		if (digit < 0 || digit > 9) break;
		parsedValue = parsedValue * 10 + digit;
	}
	if (index === startIndex) return;
	return {
		value: parsedValue,
		endIndex: index
	};
}
function trimLineEnd(value) {
	if (value.endsWith("\r\n")) return value.slice(0, -2);
	if (value.endsWith("\n")) return value.slice(0, -1);
	return value;
}
function isGitDiffPatch(data) {
	return data.startsWith("diff --git") || data.includes("\ndiff --git");
}
function splitAtLinePrefix(contents, prefix) {
	if (contents.length === 0) return [""];
	const newlinePrefix = `\n${prefix}`;
	const firstBoundaryIndex = contents.startsWith(prefix) ? 0 : findLinePrefixIndex(contents, newlinePrefix, 0);
	if (firstBoundaryIndex === -1) return [contents];
	const parts = [];
	if (firstBoundaryIndex > 0) parts.push(contents.slice(0, firstBoundaryIndex));
	let startIndex = firstBoundaryIndex;
	for (;;) {
		const nextBoundaryIndex = findLinePrefixIndex(contents, newlinePrefix, startIndex + 1);
		if (nextBoundaryIndex === -1) break;
		parts.push(contents.slice(startIndex, nextBoundaryIndex));
		startIndex = nextBoundaryIndex;
	}
	parts.push(contents.slice(startIndex));
	return parts;
}
function findLinePrefixIndex(contents, newlinePrefix, fromIndex) {
	const index = contents.indexOf(newlinePrefix, fromIndex);
	return index === -1 ? -1 : index + 1;
}
function maybeDetachOptionalString(value) {
	return value == null ? value : detachString(value);
}
function parseRawLineType(firstChar) {
	return firstChar === " " ? "context" : firstChar === "\\" ? "metadata" : firstChar === "+" ? "addition" : "deletion";
}
function getParsedLineContent(rawLine) {
	const processedLine = rawLine.slice(1);
	return detachString(processedLine === "" ? "\n" : processedLine);
}
function createContentGroup(type, deletionLineIndex, additionLineIndex) {
	if (type === "change") return {
		type: "change",
		additions: 0,
		deletions: 0,
		additionLineIndex,
		deletionLineIndex
	};
	return {
		type: "context",
		lines: 0,
		additionLineIndex,
		deletionLineIndex
	};
}
// node_modules/@pierre/patches/dist/core.js
var enc = new TextEncoder();
var dec = new TextDecoder("utf-8", { ignoreBOM: true });
var patchKeys = [
	...["ignoreWhitespace", "stripTrailingCr"],
	"context",
	"headerOptions"
];
var load;
var wasm;
var memory;
var diffCall;
var u8;
var dv;
var maxBytes = 32 << 20;
var wtf8;
/**
* Set the function that returns the compiled wasm module (the index and
* workerd entries call it). The first diff call runs it, so importing the
* package works where WebAssembly is unavailable. A new call drops the current
* instance; the next diff call starts with empty wasm memory.
*/
function init(loadModule) {
	load = loadModule;
	wasm = void 0;
}
/** Create a wasm instance, compiling the module first if needed. */
function start() {
	const compiled = wasm ?? load();
	const { exports } = new WebAssembly.Instance(compiled, {});
	wasm = compiled;
	memory = exports.memory;
	diffCall = exports.diff;
	bind();
	try {
		crypto.getRandomValues(u8.subarray(1016, 1024));
		u8[1016] |= 1;
	} catch {}
}
/** Diff two texts, treating each Unicode code point as a token. */
function diffChars$1(oldStr, newStr, options) {
	check(options, "diffChars");
	return run(1, oldStr, newStr);
}
/**
* Diff two texts, treating each word, run of spaces, newline, and other
* character as a token.
*/
function diffWordsWithSpace$1(oldStr, newStr, options) {
	check(options, "diffWordsWithSpace");
	return run(2, oldStr, newStr);
}
/** Create a unified diff of two files, byte-identical to jsdiff. */
function createTwoFilesPatch$1(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options) {
	if (options?.newlineIsToken ?? false) throw new Error("newlineIsToken may not be used with patch-generation functions, only with diffing functions");
	check(options, "createTwoFilesPatch", patchKeys);
	const h = options?.headerOptions;
	const c = options?.context;
	const context = c === void 0 ? 4 : c === null || c === false ? 0 : c;
	if (!(Number.isInteger(context) && context >= 0) && context !== 1e400) throw new Error("options.context must be a non-negative integer");
	return run(3, oldStr, newStr, options, Math.min(context, 0xfffffff), (Boolean(h) === false ? 7 : (h.includeIndex ?? false ? 1 : 0) | (h.includeUnderline ?? false ? 2 : 0) | (h.includeFileHeaders ?? false ? 4 : 0)) | (oldFileName !== void 0 ? 8 : 0) | (newFileName !== void 0 ? 16 : 0), [
		oldFileName === void 0 ? "" : String(oldFileName),
		newFileName === void 0 ? "" : String(newFileName),
		oldHeader ? String(oldHeader) : "",
		newHeader ? String(newHeader) : ""
	]);
}
/**
* Throw for callbacks and for options outside `allowed` that would change the
* result. Like jsdiff, an option set to `undefined`, `null`, or `false` is off,
* so it is accepted.
*/
function check(options, api, allowed) {
	if (typeof options === "function") throw new Error("callbacks are not supported by @pierre/patches");
	if (options == null) return;
	for (const [key, value] of Object.entries(options)) if (value != null && value !== false && !(allowed?.includes(key) ?? false)) throw new Error(`options.${key} is not supported by @pierre/patches ${api}`);
}
/**
* Run op [0] (src/mem.wat) and read its result: the change objects, or the
* patch text for op 3. `headers` are the filenames and headers of op 3.
*/
function run(op, oldStr, newStr, options, context = 0, headerFlags = 0, headers) {
	if (typeof oldStr !== "string" || typeof newStr !== "string") throw new TypeError("expected the texts to diff to be strings");
	if (options?.stripTrailingCr ?? false) {
		oldStr = oldStr.replaceAll("\r\n", "\n");
		newStr = newStr.replaceAll("\r\n", "\n");
	}
	if (oldStr.length >= 268435456 || newStr.length >= 268435456) throw new Error("out of memory");
	if (wasm === void 0) start();
	let need = 65600 + (oldStr.length + newStr.length) * 3;
	if (headers !== void 0) for (const s of headers) need += s.length * 3;
	if (need > u8.length) {
		try {
			memory.grow(Math.ceil((need - u8.length) / 65536));
		} catch {
			throw new Error("out of memory");
		}
		bind();
	}
	wtf8 = false;
	const oldLen = encode(oldStr, 65536);
	const newLen = encode(newStr, 65536 + oldLen);
	if (headers !== void 0) {
		let p = 65536 + oldLen + newLen;
		for (let i = 0; i < 4; i++) {
			const n = encode(headers[i], p);
			dv.setUint32(28 + i * 4, n, true);
			p += n;
		}
	}
	dv.setUint32(0, op | headerFlags << 16 | (oldLen === oldStr.length ? 1 << 24 : 0) | (newLen === newStr.length ? 2 << 24 : 0) | (options?.ignoreWhitespace ?? false ? 4 << 24 : 0), true);
	dv.setUint32(4, oldLen, true);
	dv.setUint32(8, newLen, true);
	dv.setUint32(24, context, true);
	diffCall();
	if (u8.length === 0) bind();
	let ptr = dv.getUint32(16, true);
	if (u8[1] === 0) {
		const message = dec.decode(u8.subarray(ptr, ptr + dv.getUint32(12, true)));
		release();
		throw new Error(message);
	}
	let result;
	if (op === 3) {
		const bytes = u8.subarray(ptr, ptr + dv.getUint32(20, true));
		result = "";
		let from = 0;
		if (wtf8) for (let i = bytes.indexOf(237); i !== -1; i = bytes.indexOf(237, i + 1)) {
			if (bytes[i + 1] < 160) continue;
			result += dec.decode(bytes.subarray(from, i)) + String.fromCharCode(53248 | (bytes[i + 1] & 63) << 6 | bytes[i + 2] & 63);
			from = i + 3;
		}
		result += dec.decode(bytes.subarray(from));
	} else {
		const count = dv.getUint32(12, true);
		result = new Array(count);
		for (let i = 0; i < count; i++, ptr += 16) {
			const removed = u8[ptr] === 1;
			result[i] = {
				count: dv.getUint32(ptr + 4, true),
				added: u8[ptr] === 2,
				removed,
				value: (removed ? oldStr : newStr).slice(dv.getUint32(ptr + 8, true), dv.getUint32(ptr + 12, true))
			};
		}
	}
	release();
	return result;
}
/**
* Write `s` at `p` as WTF-8 and return the byte count. Short texts and texts
* with lone surrogates go through the JS encoder: encodeInto costs more per
* call, and it writes lone surrogates as U+FFFD.
*/
function encode(s, p) {
	if (s.length < 256) return encodeJS(s, p);
	const written = enc.encodeInto(s, u8.subarray(p)).written;
	return written === s.length || (s.isWellFormed?.() ?? false) ? written : encodeJS(s, p);
}
/** Write `s` at `p` as WTF-8 and return the byte count; lone surrogates set `wtf8`. */
function encodeJS(s, p) {
	let q = p;
	for (let i = 0; i < s.length; i++) {
		const c = s.codePointAt(i);
		if (c < 128) {
			u8[q++] = c;
			continue;
		}
		if (c < 2048) u8[q++] = 192 | c >> 6;
		else {
			if (c < 65536) {
				u8[q++] = 224 | c >> 12;
				if ((c & 63488) === 55296) wtf8 = true;
			} else {
				u8[q++] = 240 | c >> 18;
				u8[q++] = 128 | c >> 12 & 63;
				i++;
			}
			u8[q++] = 128 | c >> 6 & 63;
		}
		u8[q++] = 128 | c & 63;
	}
	return q - p;
}
/** Bind the views to the current wasm memory. */
function bind() {
	u8 = new Uint8Array(memory.buffer);
	dv = new DataView(memory.buffer);
}
/** Replace the instance when its memory passed the limit; the GC frees the old one. */
function release() {
	if (u8.length > maxBytes) try {
		start();
	} catch {}
}
// node_modules/@pierre/patches/dist/patch.wasm.mjs
var patch_wasm_default = "AGFzbQEAAAABRgtgA39/fwF/YAF/AX9gAABgAn9/AX9gBX9/f39/AX9gAn9/AGAEf39/fwF/YAV/f39/fwBgAAF/YAZ/f39/f38Bf2ABfwADFBMCAQEDAAUEAQMGAAAHBAgJAAoCBQMBAAIGWxJ/AUEAC38BQQALfwFBAAt/AUEAC38BQQALfwFBAAt/AUEAC38BQQALfwFBAAt/AUEAC38BQQALfwFBAAt/AUEAC38BQQALfwFBAAt/AUEAC38BQQALfwFBAAsHEQIGbWVtb3J5AgAEZGlmZgASDAEECvMpExUAQQEkAEEMQQ02AgBBEEGACDYCAAs+ACAAQQFrQRB2QQFqPwBrIgBBAEoEQCAAPwBBAnZqQABBf0YEQCAAQABBf0YEQEEADwsLCz8AQRB0JAJBAQs5AQF/IwFBB2pBeHEiASAAaiIAIwFJBEAQAEEADwsgACMCSwRAIAAQAUUEQBAAQQAPCwsgACQBIAELPAEBf0G7CCECA0AgAkEBayICIAFBCnBBMGo6AAAgAUEKbiIBDQALIAAgAkG7CCACayIB/AoAACAAIAFqC2YAIAJBCEkEQCAAKQMAIAEpAwCFQn9BCCACa0EDdK2Ig1APCyAAIAJqQQhrIQIDQCAAKQMAIAEpAwBRBEAgAUEIaiEBIAIgAEEIaiIASw0BIAIpAwAgASACIABraikDAFEPCwtBAAuDAQECfwJAIAAtAAAiAkHCAWtBMksNACABIAJBGHRBf3NnIgEgAGpJDQAgACgCACEDIAEkBCACQf8AIAF2cSECA0AgA0EIdiIDQcABcUGAAUcNASADQT9xIAJBBnRyIQIgAUEBayIBQQFLDQALIAIkAw8LIAAtAABBgIDEAGokA0EBJAQLxAECAn8BeyAAIAEgAkECdGooAgBqIQUgACABIAIgA2pBAnRqKAIAaiEAIAQEQCAAIAVrDwsDQCAAIAVLBEBB//8DIQEgACAFayICQRBJBEBBASACdEEBayEBCyAGIAX9AAQAIgf9DMDAwMDAwMDAwMDAwMDAwMD9Tv0MgICAgICAgICAgICAgICAgP0j/WRB//8DcyABcWkgB/0M8PDw8PDw8PDw8PDw8PDw8P0s/WQgAXFpamohBiAFQRBqIQUMAQsLIAYLQwEBfyAAQaABRiAAQYAtRnIgAEGAQGoiAUEKTSABQShrQQFNcnIgAUEvRiABQd8ARnIgAEGA4ABGIABB//0DRnJycgsvAQF/IAAtAAAiAkGAAUkEQEEBJAQgAkEgRiACQQlrQQRNcg8LIAAgARAFIwMQBwupAgIEfwJ7IAAhBANAAkADQAJAIARBEGogAUsNACAE/QAEACII/WQNACADIAZBAnQiB2oiBSAI/YkBIgn9qQH9CwQAIAUgCf2qAf0LBBAgBSAI/YoBIgj9qQH9CwQgIAUgCP2qAf0LBDAgAiAHaiIFQUBrIQcgBCAAa/0R/QwAAAAAAQAAAAIAAAADAAAA/a4BIQgDQCAFIAj9CwQAIAj9DAQAAAAEAAAABAAAAAQAAAD9rgEhCCAHIAVBEGoiBUsNAAsgBkEQaiEGIARBEGohBAwBCwsgAiAGQQJ0aiAEIABrNgIAIAEgBE0NACAELQAAIgVBgAFJBEAgBSQDQQEkBAUgBCABEAULIAMgBkECdGojAzYCACAGQQFqIQYgBCMEaiEEDAELCyAGC8kBAQZ/IAAhBCACIQVBAyEHA0AgASAESwRAIAUgBCAAazYCACAELQAAIgZBgAFJBH8gBEEBaiEEIAYtAEAFIAQgARAFIAQjBGohBCMDIgNBIHJB9wFHIANBwAFrQZcETXEgA0HHBUdxIANBrQFGciADQd4Fa0EhTSADQYA8a0H/AU1yciADEAdBAXRyCyEDIAUgAyAIIAZBCkZxckUgAyAHR3JBAnRqIQUgAyEHIAZBDUYhCAwBCwsgBSABIABrNgIAIAUgAmtBAnYL0QEBBH8gACEEIAIiBUEANgIAA0AgASAESwRAIAT9AAQA/QwKCgoKCgoKCgoKCgoKCgoK/SP9ZCAE/QAEEP0MCgoKCgoKCgoKCgoKCgoKCv0j/WRBEHRyIQMgASAEayIGQSBJBEAgA0EBIAZ0QQFrcSEDCwNAIAMEQCAFQQRqIgUgBCAAa0EgaiADQQAgA2txZ2s2AgAgAyADQQFrcSEDDAELCyAEQSBqIQQMAQsLIAEgAGsiACAFKAIARwRAIAVBBGoiBSAANgIACyAFIAJrQQJ2C4UEAgZ/BH4gASEJIAFBBGohCCAEBEAgAyEJIAJBAnQQAiIIRQRADwsDQCACIAdLBEAgACABIAdBAnRqIgQoAgBqIQYgACAEKAIEaiEEA0AgBCAGSwRAIAYgBBAIBEAgBiMEaiEGDAILCwsDQAJAIAQgBk0NACAEIQUDQCAFQQFrIgUtAABBwAFxQYABRg0ACyAFIAQQCEUNACAFIQQMAQsLIAdBAnQiBSADaiAGIABrNgIAIAUgCGogBCAAazYCACAHQQFqIQcMAQsLCyMFIQojBiEHA0AgAgRAIAJBAWshAiAAIAgoAgBqIAAgCSgCAGoiAWshBSADAn8gASgCAEEBIAVBA3R0QQFrcSAFQRh0ciAFQQRJDQAaQgAhCyAFrSEMQfgHKQMAIQ0gASIEIAVBAWtBeHFqIQYDQCAEIAZJBEAgDCAEKQMAhSANfkIgiiALIQwhCyAEQQhqIQQMAQsLIAcgDCAGKQMAQn9BACAFa0EHcUEDdK2Ig4UgDX4gC4UiC0IgiCALhaciBEEQdiAEc3EhBANAAkAgCiAEQQN0aiIGKAIARQRAIAYgATYCACAGIAU2AgQMAQsgBigCBCAFRgRAIAYoAgAgASAFEAQNAQsgBEEBaiAHcSEEDAELCyAEQYCAgIB4cgs2AgAgCUEEaiEJIAhBBGohCCADQQRqIQMMAQsLC98DAQd/IxAgACAEayABakkEQCAAJAFBCBACIglFBEBBAA8LIwIhCiAJIgAgBGshCwNAIAIgA00EQCACKAIAQYCBgoR4RwRAIAJBBGoiBigCACEFA0ACQCAFRQRAIAZBADYCAAwBCyAFQXxxIgcoAgAiCEEDcUEDRgRAIAYgCEF8cTYCAAwBCyAKIABrQQhJBEAgACQBQQgQAkUEQEEADwsjAiEKCyAGIAAgC2siBjYCACAHIAZBA3I2AgAgBUEedEEBciAHKAIEIAVBA3EbIQYgCCEFA0ACQCAFRQ0AIAVBHnRBAXIgBUF8cSIIKAIEIAVBA3EbIgcgBnNBHnYNACAIKAIAIgVBA3FBA0YEQCAAIAVBfHEgC2oiBSgCADYCACAAIAYgBSgCBEH/////A3FqNgIEIABBCGohAAwDBSAGIAdB/////wNxaiEGDAILAAsLIAAgBjYCBCAAIgZBCGohAAwBCwsLIAJBCGohAgwBCwsgBCAJIAAgCWsiAvwKAAAgAiAEaiEAQYCAgAIgAkEBdCICIAJBgICAAk0bJBALIAEjAiAAa0sEQCAAJAEgARACRQRAQQAPCwsjAiQRIAEgBCMQaiAAayICSSACIwIgAGtJcQRAIAAgAmokEQsgAAv7BQIVfwF7QYCAgIABJBAjDCIOIw0iD2oiDEH8////AEsEQBAAQQAPCyAMQQJqQQR0IgpBEGoQAiIERQRAQQAPCyAEIAxBA3RqIgYhByAEIApqIQIjAiEQIAZBgIGChHg2AgAgBkGAgYKEeDYCECMKQQRqIRIjC0EEaiETQYCAgIB8IQRBgICAgAQhCkF/IQMDQCASIANBAnRqIgAoAgAgEyADIAFrQQJ0aiIRKAIARgRAIAAhCyAAIA4gA2tBAWsiDSAPIANrIAFqQQFrIhRKBH8gFAUgDQtBAnRqIg0DfyAAIA1JBH8gAP0ABAAgEf0ABAD9NyIV/aMBBH8gAEEQaiEAIBFBEGohEQwCBSAAQfwAaiAV/aQBIgBBAWogAEF/c3FnQQJ0awsFIAALCyIAIAAgDUsbIAtrQQJ2IgAEfyAAIANqIQMgAiAINgIAIAIgADYCBCACIghBCGoFIAILIQILIAMgAWtBAWogD04hCyADQQFqIA5OBEAgCwRAIAIkASAIDwsgCUEARyABQQFrIgAgCkhxBH8gACIKBSAFCyEFCyAHIAM2AgggByAINgIMIAsEQCAJQQBHIAFBAWoiACAESnEEQCAAIQQLCyABQQJqIQEDQCABIAVKBEAgCUEBaiIJIAxKBEAACyAGIAlBA3QiBWtBgIGChHg2AgAgBSAGakGAgYKEeDYCECAEQQAgCWsiAUoEQCAEIQELIAogCSIFSARAIAohBQsgCUEBakEEdCIAIBAgAmtLBEAgAiAAIAYgAUEDdGogBiAFQQN0akEQaiAGIAxBA3RqQSBqEA0iAkUEQEEADwsjESEQCwwBCyAGIAFBA3RqIgcoAgAhACAHQYCBgoR4NgIAIAcoAhAiCCABayAPSSILIABBAWogDkkiA3JFBEAgB0GAgYKEeDYCCCABQQJqIQEMAQsLIAggAEEBaiADRSALIAAgCEhxciIAGyEDIAIgByAAQQR0aigCBDYCACACIABBAWpqIQggAkEEaiECDAALAAvtAgEDfyAAIAE2AgACfyAAQQRqIgdBAWohAEEBIQgDQCADIAZLBEACfwJAIAIgBmotAAAiAUEHa0EGTQRAIAFBowhqLQAAIQEMAQsgAUEiRiABQdwARnINACABQSBrQd4ATQRAIAAgAToAACAAQQFqDAILQQAhCCABQe0BRiACIAZqLQABQaABT3EEQCAAQtzm1LnDy8ybNzcDACAAQdzk3KkDNgIIIAZBAmohBiAAQQxqDAILIABB3AA6AAAgACABQQZ2QTBqOgABIAAgAUEDdkEHcUEwajoAAiAAIAFBB3FBMGo6AAMgAEEEagwBC0EAIQggACABQQh0QdwAcjsBACAAQQJqCyEAIAZBAWohBgwBCwsgCARAIAcgAiAD/AoAACADIAdqDAELIAdBIjoAACAAQSI6AAAgAEEBagshACAFBEAgAEEJOgAAIABBAWoiACAEIAX8CgAAIAAgBWohAAsgAEEKOgAAIABBAWoLHAAgACABIAJFaxADIgBBLDoAACAAQQFqIAIQAwvhBgEXfyMPIgtBBGpBBnQjDCMNakEFdGpBBCgCAEEIKAIAampBJCgCAEEoKAIAakEcKAIAQSAoAgBqQQVsamoQAiIMRQRADwsgDCEBQSAoAgAhBEEkKAIAIQdBKCgCACEKIwdBCCgCAGoiBUEcKAIAIgJqIQZBAi0AACIJQRlxQRlGBEAgBSAGIAIQBCACIARGcQRAIAFCydyRq4bPjpAgNwMAIAFBB2oiASAFIAL8CgAAIAEgAmoiAUEKOgAAIAFBAWohAQsLIAlBAnEEQCABQT1BwwD8CwAgAUEKOgBDIAFBxABqIQELIAlBHHFBHEYEfyABQa3atIECIAUgAiAEIAZqIgEgBxAPQavWrIECIAYgBCABIAdqIAoQDwUgAQshAkEBIQVBASEGA0AgCCALTARAQQAhBCAIIAtIBEAjDiAIQQJ0aigCACEECyAEQf////8DcSEBIARBHnYEQCANRQRAQQEhDSADIAAgAyAAIANIGyIDayEWIAUgA2shDiAGIANrIQ8gCEEBayESCyAEQQBIBEAgASAGaiEGBSABIAVqIQULBSANIAggC0EBa0ggASAAQQF0THFFcQRAQQAhDSACQcCAgekCNgIAIAJBBGogDiAAIAEgACABSBsiEyAFIA5rahAQIgNBoNYAOwEAIANBAmogDyAGIA9rIBNqEBAiA0GggIHSADYCACADQQRqIQIgEiEDIBYhBCAOQQFrIQkgD0EBayEKA0BBACEHIAMgC0kEQCMOIANBAnRqKAIAIQcLIBMgB0H/////A3EgAyAIRhshF0GAgAQjByAHQQF0QQBIIhAbIRQDQCAEIBdIBEAgAkEtQStBICAHQQBIGyAQGzoAACMIIAlBAnRqIwkgCkECdGogEBsiESgCBCARKAIAayEVIAJBAWoiAiAUIBEoAgBqIBX8CgAAIAIgFWohAiAUIBEoAgRqQQFrLQAAQQpHBEAgAkGNCEEd/AoAACACQR1qIQILIAkgB0EATmohCSAKIBBFaiEKIARBAWohBAwBCwsgAyAIRwRAQQAhBCADQQFqIQMMAQsLCyABIAVqIQUgASAGaiEGCyABIQMgCEEBaiEIDAELCyACIAxGBEAgAkEKOgAAIAJBAWohAgtBECAMNgIAQRQgAiAMazYCAAvhBgENf0EAJABBAC0AACIEQQNGBEBBHCgCAEEgKAIAakEkKAIAQSgoAgBqaiEFCyAFQQgoAgAiAEEEKAIAIgJBgIAEaiIBaiIDakEgaiQBIAEkBwJAIwEQAUUgACACciAFckGAgICAAU9yBEAQAAwBCyACQQJqQQJ0EAIkCCAAQQJqQQJ0EAIkCSAEQQFGBEAgAkEBakECdBACJAogAEEBakECdBACJAsjAA0BQYCABCABIwgjChAJJAwgASADIwkjCxAJJA0FIwANASAEQQJGBEBBgIAEIAEjCBAKJAwgASADIwkQCiQNBUGAgAQgASMIEAskDCABIAMjCRALJA0LAn8jDCMNaiIAQYCAgMAASwRAEABBAAwBC0EBQSAgAEEBdEEBa0EPcmdrdCIAQQN0IgIQAiQFQQAjBUUNABojBUEAIAL8CwAgAEEBayQGQQELRQ0BIwxBAnQQAiQKIw1BAnQQAiQLIwANAUGAgAQjCCMMIwpBAy0AAEEEcSIAEAwgASMJIw0jCyAAEAwjAA0BC0EAIQAQDiICIQEDQCABBEAgAEEBaiEAIAFBfHEoAgAhAQwBCwsgAEEBakECdBACIgEEQCABIABBAnRqIgMiAEF/NgIAIAIhAQNAIAEEQCABQR50QQFyIAFBfHEoAgQgAUEDcRsiAiAAKAIAc0EedgRAIABBBGsiACACNgIABSAAIAAoAgAgAkH/////A3FqNgIACyABQXxxKAIAIQEMAQsLIAAkDiADIABrQQJ2JA8LIwANACAEQQNGBEBBGCgCABARBQJAQQAhAkEAIQAjD0EEdBACIgVFDQBBAy0AACEIIAUhAwNAIw8gCUsEQCMOIAlBAnRqKAIAIgFB/////wNxIQYgAUEediIHIAhBBHFyRSEKIAIhASAAIQQgB0ECRwRAQYCABCMIIAsgBiAIQQNBASAKG3EQBiABaiEBIAYgC2ohCwsgB0EBRwRAIAAgASACayMHIwkgDCAGIAogCEECcXIQBiAKG2ohBCAGIAxqIQwLIAMgBzYCACADIAY2AgQgAyACIAAgB0EBRiIAGzYCCCADIAEgBCAAGzYCDCABIQIgBCEAIANBEGohAyAJQQFqIQkMAQsLQQwjDzYCAEEQIAU2AgALCwtBASMARToAAAsLogEEAEH4Bws5FXxKf7l5N55vdXQgb2YgbWVtb3J5ClwgTm8gbmV3bGluZSBhdCBlbmQgb2YgZmlsZQphYnRudmZyAEHJAAsEAgACAgBB4AALAQIAQfAAC0sBAQEBAQEBAQEBAAAAAAAAAAEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAAAAAAEAAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE=";
// node_modules/@pierre/patches/dist/index.js
init(() => {
	const s = atob(patch_wasm_default);
	const bytes = new Uint8Array(s.length);
	for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
	return new WebAssembly.Module(bytes);
});
// node_modules/diff/libesm/diff/base.js
var Diff = class {
	diff(oldStr, newStr, options = {}) {
		let callback;
		if (typeof options === "function") {
			callback = options;
			options = {};
		} else if ("callback" in options) callback = options.callback;
		const oldString = this.castInput(oldStr, options);
		const newString = this.castInput(newStr, options);
		const oldTokens = this.removeEmpty(this.tokenize(oldString, options));
		const newTokens = this.removeEmpty(this.tokenize(newString, options));
		return this.diffWithOptionsObj(oldTokens, newTokens, options, callback);
	}
	diffWithOptionsObj(oldTokens, newTokens, options, callback) {
		var _a;
		const done = (value) => {
			value = this.postProcess(value, options);
			if (callback) {
				setTimeout(function() {
					callback(value);
				}, 0);
				return;
			} else return value;
		};
		const newLen = newTokens.length, oldLen = oldTokens.length;
		let editLength = 1;
		let maxEditLength = newLen + oldLen;
		if (options.maxEditLength != null) maxEditLength = Math.min(maxEditLength, options.maxEditLength);
		const maxExecutionTime = (_a = options.timeout) !== null && _a !== void 0 ? _a : 1e400;
		const abortAfterTimestamp = Date.now() + maxExecutionTime;
		const bestPath = [{
			oldPos: -1,
			lastComponent: void 0
		}];
		let newPos = this.extractCommon(bestPath[0], newTokens, oldTokens, 0, options);
		if (bestPath[0].oldPos + 1 >= oldLen && newPos + 1 >= newLen) return done(this.buildValues(bestPath[0].lastComponent, newTokens, oldTokens));
		let minDiagonalToConsider = -1e400, maxDiagonalToConsider = 1e400;
		const execEditLength = () => {
			for (let diagonalPath = Math.max(minDiagonalToConsider, -editLength); diagonalPath <= Math.min(maxDiagonalToConsider, editLength); diagonalPath += 2) {
				let basePath;
				const removePath = bestPath[diagonalPath - 1], addPath = bestPath[diagonalPath + 1];
				if (removePath) bestPath[diagonalPath - 1] = void 0;
				let canAdd = false;
				if (addPath) {
					const addPathNewPos = addPath.oldPos - diagonalPath;
					canAdd = addPath && 0 <= addPathNewPos && addPathNewPos < newLen;
				}
				const canRemove = removePath && removePath.oldPos + 1 < oldLen;
				if (!canAdd && !canRemove) {
					bestPath[diagonalPath] = void 0;
					continue;
				}
				if (!canRemove || canAdd && removePath.oldPos < addPath.oldPos) basePath = this.addToPath(addPath, true, false, 0, options);
				else basePath = this.addToPath(removePath, false, true, 1, options);
				newPos = this.extractCommon(basePath, newTokens, oldTokens, diagonalPath, options);
				if (basePath.oldPos + 1 >= oldLen && newPos + 1 >= newLen) return done(this.buildValues(basePath.lastComponent, newTokens, oldTokens)) || true;
				else {
					bestPath[diagonalPath] = basePath;
					if (basePath.oldPos + 1 >= oldLen) maxDiagonalToConsider = Math.min(maxDiagonalToConsider, diagonalPath - 1);
					if (newPos + 1 >= newLen) minDiagonalToConsider = Math.max(minDiagonalToConsider, diagonalPath + 1);
				}
			}
			editLength++;
		};
		if (callback) (function exec() {
			setTimeout(function() {
				if (editLength > maxEditLength || Date.now() > abortAfterTimestamp) return callback(void 0);
				if (!execEditLength()) exec();
			}, 0);
		})();
		else while (editLength <= maxEditLength && Date.now() <= abortAfterTimestamp) {
			const ret = execEditLength();
			if (ret) return ret;
		}
	}
	addToPath(path, added, removed, oldPosInc, options) {
		const last = path.lastComponent;
		if (last && !options.oneChangePerToken && last.added === added && last.removed === removed) return {
			oldPos: path.oldPos + oldPosInc,
			lastComponent: {
				count: last.count + 1,
				added,
				removed,
				previousComponent: last.previousComponent
			}
		};
		else return {
			oldPos: path.oldPos + oldPosInc,
			lastComponent: {
				count: 1,
				added,
				removed,
				previousComponent: last
			}
		};
	}
	extractCommon(basePath, newTokens, oldTokens, diagonalPath, options) {
		const newLen = newTokens.length, oldLen = oldTokens.length;
		let oldPos = basePath.oldPos, newPos = oldPos - diagonalPath, commonCount = 0;
		while (newPos + 1 < newLen && oldPos + 1 < oldLen && this.equals(oldTokens[oldPos + 1], newTokens[newPos + 1], options)) {
			newPos++;
			oldPos++;
			commonCount++;
			if (options.oneChangePerToken) basePath.lastComponent = {
				count: 1,
				previousComponent: basePath.lastComponent,
				added: false,
				removed: false
			};
		}
		if (commonCount && !options.oneChangePerToken) basePath.lastComponent = {
			count: commonCount,
			previousComponent: basePath.lastComponent,
			added: false,
			removed: false
		};
		basePath.oldPos = oldPos;
		return newPos;
	}
	equals(left, right, options) {
		if (options.comparator) return options.comparator(left, right);
		else return left === right || !!options.ignoreCase && left.toLowerCase() === right.toLowerCase();
	}
	removeEmpty(array) {
		const ret = [];
		for (let i = 0; i < array.length; i++) if (array[i]) ret.push(array[i]);
		return ret;
	}
	castInput(value, options) {
		return value;
	}
	tokenize(value, options) {
		return Array.from(value);
	}
	join(chars) {
		return chars.join("");
	}
	postProcess(changeObjects, options) {
		return changeObjects;
	}
	get useLongestToken() {
		return false;
	}
	buildValues(lastComponent, newTokens, oldTokens) {
		const components = [];
		let nextComponent;
		while (lastComponent) {
			components.push(lastComponent);
			nextComponent = lastComponent.previousComponent;
			delete lastComponent.previousComponent;
			lastComponent = nextComponent;
		}
		components.reverse();
		const componentLen = components.length;
		let componentPos = 0, newPos = 0, oldPos = 0;
		for (; componentPos < componentLen; componentPos++) {
			const component = components[componentPos];
			if (!component.removed) {
				if (!component.added && this.useLongestToken) {
					let value = newTokens.slice(newPos, newPos + component.count);
					value = value.map(function(value, i) {
						const oldValue = oldTokens[oldPos + i];
						return oldValue.length > value.length ? oldValue : value;
					});
					component.value = this.join(value);
				} else component.value = this.join(newTokens.slice(newPos, newPos + component.count));
				newPos += component.count;
				if (!component.added) oldPos += component.count;
			} else {
				component.value = this.join(oldTokens.slice(oldPos, oldPos + component.count));
				oldPos += component.count;
			}
		}
		return components;
	}
};
// node_modules/diff/libesm/diff/character.js
var CharacterDiff = class extends Diff {};
var characterDiff = new CharacterDiff();
function diffChars(oldStr, newStr, options) {
	return characterDiff.diff(oldStr, newStr, options);
}
// node_modules/diff/libesm/util/string.js
function longestCommonPrefix(str1, str2) {
	let i = 0;
	for (; i < str1.length && i < str2.length; i++) if (str1[i] != str2[i]) return str1.slice(0, i);
	return str1.slice(0, i);
}
function longestCommonSuffix(str1, str2) {
	let i;
	if (!str1 || !str2 || str1[str1.length - 1] != str2[str2.length - 1]) return "";
	for (i = 0; i < str1.length && i < str2.length; i++) if (str1[str1.length - (i + 1)] != str2[str2.length - (i + 1)]) return str1.slice(-i);
	return str1.slice(-i);
}
function replacePrefix(string, oldPrefix, newPrefix) {
	if (string.slice(0, oldPrefix.length) != oldPrefix) throw Error(`string ${JSON.stringify(string)} doesn't start with prefix ${JSON.stringify(oldPrefix)}; this is a bug`);
	return newPrefix + string.slice(oldPrefix.length);
}
function replaceSuffix(string, oldSuffix, newSuffix) {
	if (!oldSuffix) return string + newSuffix;
	if (string.slice(-oldSuffix.length) != oldSuffix) throw Error(`string ${JSON.stringify(string)} doesn't end with suffix ${JSON.stringify(oldSuffix)}; this is a bug`);
	return string.slice(0, -oldSuffix.length) + newSuffix;
}
function removePrefix(string, oldPrefix) {
	return replacePrefix(string, oldPrefix, "");
}
function removeSuffix(string, oldSuffix) {
	return replaceSuffix(string, oldSuffix, "");
}
function maximumOverlap(string1, string2) {
	return string2.slice(0, overlapCount(string1, string2));
}
function overlapCount(a, b) {
	let startA = 0;
	if (a.length > b.length) startA = a.length - b.length;
	let endB = b.length;
	if (a.length < b.length) endB = a.length;
	const map = Array(endB);
	let k = 0;
	map[0] = 0;
	for (let j = 1; j < endB; j++) {
		if (b[j] == b[k]) map[j] = map[k];
		else map[j] = k;
		while (k > 0 && b[j] != b[k]) k = map[k];
		if (b[j] == b[k]) k++;
	}
	k = 0;
	for (let i = startA; i < a.length; i++) {
		while (k > 0 && a[i] != b[k]) k = map[k];
		if (a[i] == b[k]) k++;
	}
	return k;
}
/**
* Split a string into segments using a word segmenter, merging consecutive
* segments if they are both whitespace segments. Whitespace segments can
* appear adjacent to one another for two reasons:
* - newlines always get their own segment
* - where a diacritic is attached to a whitespace character in the text, the
*   segment ends after the diacritic, so e.g. " \u0300 " becomes two segments.
* This function therefore runs the segmenter's .segment() method and then
* merges consecutive segments of whitespace into a single part.
*/
function segment(string, segmenter) {
	const parts = [];
	for (const segmentObj of Array.from(segmenter.segment(string))) {
		const segment = segmentObj.segment;
		if (parts.length && /\s/.test(parts[parts.length - 1]) && /\s/.test(segment)) parts[parts.length - 1] += segment;
		else parts.push(segment);
	}
	return parts;
}
function trailingWs(string, segmenter) {
	if (segmenter) return leadingAndTrailingWs(string, segmenter)[1];
	let i;
	for (i = string.length - 1; i >= 0; i--) if (!string[i].match(/\s/)) break;
	return string.substring(i + 1);
}
function leadingWs(string, segmenter) {
	if (segmenter) return leadingAndTrailingWs(string, segmenter)[0];
	const match = string.match(/^\s*/);
	return match ? match[0] : "";
}
function leadingAndTrailingWs(string, segmenter) {
	if (!segmenter) return [leadingWs(string), trailingWs(string)];
	if (segmenter.resolvedOptions().granularity != "word") throw new Error("The segmenter passed must have a granularity of \"word\"");
	const segments = segment(string, segmenter);
	const firstSeg = segments[0];
	const lastSeg = segments[segments.length - 1];
	return [/\s/.test(firstSeg) ? firstSeg : "", /\s/.test(lastSeg) ? lastSeg : ""];
}
// node_modules/diff/libesm/diff/word.js
var extendedWordChars = "a-zA-Z0-9_\\u{AD}\\u{C0}-\\u{D6}\\u{D8}-\\u{F6}\\u{F8}-\\u{2C6}\\u{2C8}-\\u{2D7}\\u{2DE}-\\u{2FF}\\u{1E00}-\\u{1EFF}";
var tokenizeIncludingWhitespace = new RegExp(`[${extendedWordChars}]+|\\s+|[^${extendedWordChars}]`, "ug");
var WordDiff = class extends Diff {
	equals(left, right, options) {
		if (options.ignoreCase) {
			left = left.toLowerCase();
			right = right.toLowerCase();
		}
		return left.trim() === right.trim();
	}
	tokenize(value, options = {}) {
		let parts;
		if (options.intlSegmenter) {
			const segmenter = options.intlSegmenter;
			if (segmenter.resolvedOptions().granularity != "word") throw new Error("The segmenter passed must have a granularity of \"word\"");
			parts = segment(value, segmenter);
		} else parts = value.match(tokenizeIncludingWhitespace) || [];
		const tokens = [];
		let prevPart = null;
		parts.forEach((part) => {
			if (/\s/.test(part)) {
				if (prevPart == null) tokens.push(part);
				else tokens.push(tokens.pop() + part);
			} else if (prevPart != null && /\s/.test(prevPart)) {
				if (tokens[tokens.length - 1] == prevPart) tokens.push(tokens.pop() + part);
				else tokens.push(prevPart + part);
			} else tokens.push(part);
			prevPart = part;
		});
		return tokens;
	}
	join(tokens) {
		return tokens.map((token, i) => {
			if (i == 0) return token;
			else return token.replace(/^\s+/, "");
		}).join("");
	}
	postProcess(changes, options) {
		if (!changes || options.oneChangePerToken) return changes;
		let lastKeep = null;
		let insertion = null;
		let deletion = null;
		changes.forEach((change) => {
			if (change.added) insertion = change;
			else if (change.removed) deletion = change;
			else {
				if (insertion || deletion) dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, change, options.intlSegmenter);
				lastKeep = change;
				insertion = null;
				deletion = null;
			}
		});
		if (insertion || deletion) dedupeWhitespaceInChangeObjects(lastKeep, deletion, insertion, null, options.intlSegmenter);
		return changes;
	}
};
new WordDiff();
function dedupeWhitespaceInChangeObjects(startKeep, deletion, insertion, endKeep, segmenter) {
	if (deletion && insertion) {
		const [oldWsPrefix, oldWsSuffix] = leadingAndTrailingWs(deletion.value, segmenter);
		const [newWsPrefix, newWsSuffix] = leadingAndTrailingWs(insertion.value, segmenter);
		if (startKeep) {
			const commonWsPrefix = longestCommonPrefix(oldWsPrefix, newWsPrefix);
			startKeep.value = replaceSuffix(startKeep.value, newWsPrefix, commonWsPrefix);
			deletion.value = removePrefix(deletion.value, commonWsPrefix);
			insertion.value = removePrefix(insertion.value, commonWsPrefix);
		}
		if (endKeep) {
			const commonWsSuffix = longestCommonSuffix(oldWsSuffix, newWsSuffix);
			endKeep.value = replacePrefix(endKeep.value, newWsSuffix, commonWsSuffix);
			deletion.value = removeSuffix(deletion.value, commonWsSuffix);
			insertion.value = removeSuffix(insertion.value, commonWsSuffix);
		}
	} else if (insertion) {
		if (startKeep) {
			const ws = leadingWs(insertion.value, segmenter);
			insertion.value = insertion.value.substring(ws.length);
		}
		if (endKeep) {
			const ws = leadingWs(endKeep.value, segmenter);
			endKeep.value = endKeep.value.substring(ws.length);
		}
	} else if (startKeep && endKeep) {
		const newWsFull = leadingWs(endKeep.value, segmenter), [delWsStart, delWsEnd] = leadingAndTrailingWs(deletion.value, segmenter);
		const newWsStart = longestCommonPrefix(newWsFull, delWsStart);
		deletion.value = removePrefix(deletion.value, newWsStart);
		const newWsEnd = longestCommonSuffix(removePrefix(newWsFull, newWsStart), delWsEnd);
		deletion.value = removeSuffix(deletion.value, newWsEnd);
		endKeep.value = replacePrefix(endKeep.value, newWsFull, newWsEnd);
		startKeep.value = replaceSuffix(startKeep.value, newWsFull, newWsFull.slice(0, newWsFull.length - newWsEnd.length));
	} else if (endKeep) {
		const endKeepWsPrefix = leadingWs(endKeep.value, segmenter);
		const overlap = maximumOverlap(trailingWs(deletion.value, segmenter), endKeepWsPrefix);
		deletion.value = removeSuffix(deletion.value, overlap);
	} else if (startKeep) {
		const overlap = maximumOverlap(trailingWs(startKeep.value, segmenter), leadingWs(deletion.value, segmenter));
		deletion.value = removePrefix(deletion.value, overlap);
	}
}
var WordsWithSpaceDiff = class extends Diff {
	tokenize(value) {
		const regex = new RegExp(`(\\r?\\n)|[${extendedWordChars}]+|[^\\S\\n\\r]+|[^${extendedWordChars}]`, "ug");
		return value.match(regex) || [];
	}
};
var wordsWithSpaceDiff = new WordsWithSpaceDiff();
function diffWordsWithSpace(oldStr, newStr, options) {
	return wordsWithSpaceDiff.diff(oldStr, newStr, options);
}
// node_modules/diff/libesm/diff/line.js
var LineDiff = class extends Diff {
	constructor() {
		super(...arguments);
		this.tokenize = tokenize;
	}
	equals(left, right, options) {
		if (options.ignoreWhitespace) {
			if (!options.newlineIsToken || !left.includes("\n")) left = left.trim();
			if (!options.newlineIsToken || !right.includes("\n")) right = right.trim();
		} else if (options.ignoreNewlineAtEof && !options.newlineIsToken) {
			if (left.endsWith("\n")) left = left.slice(0, -1);
			if (right.endsWith("\n")) right = right.slice(0, -1);
		}
		return super.equals(left, right, options);
	}
};
var lineDiff = new LineDiff();
function diffLines(oldStr, newStr, options) {
	return lineDiff.diff(oldStr, newStr, options);
}
function tokenize(value, options) {
	if (options.stripTrailingCr) value = value.replace(/\r\n/g, "\n");
	const retLines = [], linesAndNewlines = value.split(/(\n|\r\n)/);
	if (!linesAndNewlines[linesAndNewlines.length - 1]) linesAndNewlines.pop();
	for (let i = 0; i < linesAndNewlines.length; i++) {
		const line = linesAndNewlines[i];
		if (i % 2 && !options.newlineIsToken) retLines[retLines.length - 1] += line;
		else retLines.push(line);
	}
	return retLines;
}
// node_modules/diff/libesm/diff/sentence.js
function isSentenceEndPunct(char) {
	return char == "." || char == "!" || char == "?";
}
var SentenceDiff = class extends Diff {
	tokenize(value) {
		var _a;
		const result = [];
		let tokenStartI = 0;
		for (let i = 0; i < value.length; i++) {
			if (i == value.length - 1) {
				result.push(value.slice(tokenStartI));
				break;
			}
			if (isSentenceEndPunct(value[i]) && value[i + 1].match(/\s/)) {
				result.push(value.slice(tokenStartI, i + 1));
				i = tokenStartI = i + 1;
				while ((_a = value[i + 1]) === null || _a === void 0 ? void 0 : _a.match(/\s/)) i++;
				result.push(value.slice(tokenStartI, i + 1));
				tokenStartI = i + 1;
			}
		}
		return result;
	}
};
new SentenceDiff();
// node_modules/diff/libesm/diff/css.js
var CssDiff = class extends Diff {
	tokenize(value) {
		return value.split(/([{}:;,]|\s+)/);
	}
};
new CssDiff();
// node_modules/diff/libesm/diff/json.js
var JsonDiff = class extends Diff {
	constructor() {
		super(...arguments);
		this.tokenize = tokenize;
	}
	get useLongestToken() {
		return true;
	}
	castInput(value, options) {
		const { undefinedReplacement, stringifyReplacer = (k, v) => typeof v === "undefined" ? undefinedReplacement : v } = options;
		return typeof value === "string" ? value : JSON.stringify(canonicalize(value, null, null, stringifyReplacer), null, "  ");
	}
	equals(left, right, options) {
		return super.equals(left.replace(/,([\r\n])/g, "$1"), right.replace(/,([\r\n])/g, "$1"), options);
	}
};
new JsonDiff();
function canonicalize(obj, stack, replacementStack, replacer, key) {
	stack = stack || [];
	replacementStack = replacementStack || [];
	if (replacer) obj = replacer(key === void 0 ? "" : key, obj);
	let i = 0;
	for (; i < stack.length; i += 1) if (stack[i] === obj) return replacementStack[i];
	let canonicalizedObj;
	if ("[object Array]" === Object.prototype.toString.call(obj)) {
		stack.push(obj);
		canonicalizedObj = new Array(obj.length);
		replacementStack.push(canonicalizedObj);
		for (i = 0; i < obj.length; i += 1) canonicalizedObj[i] = canonicalize(obj[i], stack, replacementStack, replacer, String(i));
		stack.pop();
		replacementStack.pop();
		return canonicalizedObj;
	}
	if (obj && obj.toJSON) obj = obj.toJSON();
	if (typeof obj === "object" && obj !== null) {
		stack.push(obj);
		canonicalizedObj = {};
		replacementStack.push(canonicalizedObj);
		const sortedKeys = [];
		let key;
		for (key in obj)
 /* istanbul ignore else */
		if (Object.prototype.hasOwnProperty.call(obj, key)) sortedKeys.push(key);
		sortedKeys.sort();
		for (i = 0; i < sortedKeys.length; i += 1) {
			key = sortedKeys[i];
			canonicalizedObj[key] = canonicalize(obj[key], stack, replacementStack, replacer, key);
		}
		stack.pop();
		replacementStack.pop();
	} else canonicalizedObj = obj;
	return canonicalizedObj;
}
// node_modules/diff/libesm/diff/array.js
var ArrayDiff = class extends Diff {
	tokenize(value) {
		return value.slice();
	}
	join(value) {
		return value;
	}
	removeEmpty(value) {
		return value;
	}
};
new ArrayDiff();
// node_modules/diff/libesm/patch/create.js
/**
* Returns true if the filename contains characters that require C-style
* quoting (as used by Git and GNU diffutils in diff output).
*/
function needsQuoting(s) {
	for (let i = 0; i < s.length; i++) if (s[i] < " " || s[i] > "~" || s[i] === "\"" || s[i] === "\\") return true;
	return false;
}
/**
* C-style quotes a filename, encoding special characters as escape sequences
* and non-ASCII bytes as octal escapes. This is the inverse of
* `parseQuotedFileName` in parse.ts.
*
* Non-ASCII bytes are encoded as UTF-8 before being emitted as octal escapes.
* This matches the behaviour of both Git and GNU diffutils, which always emit
* UTF-8 octal escapes regardless of the underlying filesystem encoding (e.g.
* Git for Windows converts from NTFS's UTF-16 to UTF-8 internally).
*
* If the filename doesn't need quoting, returns it as-is.
*/
function quoteFileNameIfNeeded(s) {
	if (!needsQuoting(s)) return s;
	let result = "\"";
	const bytes = new TextEncoder().encode(s);
	let i = 0;
	while (i < bytes.length) {
		const b = bytes[i];
		if (b === 7) result += "\\a";
		else if (b === 8) result += "\\b";
		else if (b === 9) result += "\\t";
		else if (b === 10) result += "\\n";
		else if (b === 11) result += "\\v";
		else if (b === 12) result += "\\f";
		else if (b === 13) result += "\\r";
		else if (b === 34) result += "\\\"";
		else if (b === 92) result += "\\\\";
		else if (b >= 32 && b <= 126) result += String.fromCharCode(b);
		else result += "\\" + b.toString(8).padStart(3, "0");
		i++;
	}
	result += "\"";
	return result;
}
var INCLUDE_HEADERS = {
	includeIndex: true,
	includeUnderline: true,
	includeFileHeaders: true
};
function structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options) {
	let optionsObj;
	if (!options) optionsObj = {};
	else if (typeof options === "function") optionsObj = { callback: options };
	else optionsObj = options;
	if (typeof optionsObj.context === "undefined") optionsObj.context = 4;
	const context = optionsObj.context;
	if (optionsObj.newlineIsToken) throw new Error("newlineIsToken may not be used with patch-generation functions, only with diffing functions");
	if (!optionsObj.callback) return diffLinesResultToPatch(diffLines(oldStr, newStr, optionsObj));
	else {
		const { callback } = optionsObj;
		diffLines(oldStr, newStr, Object.assign(Object.assign({}, optionsObj), { callback: (diff) => {
			const patch = diffLinesResultToPatch(diff);
			callback(patch);
		} }));
	}
	function diffLinesResultToPatch(diff) {
		if (!diff) return;
		diff.push({
			value: "",
			lines: []
		});
		function contextLines(lines) {
			return lines.map(function(entry) {
				return " " + entry;
			});
		}
		const hunks = [];
		let oldRangeStart = 0, newRangeStart = 0, curRange = [], oldLine = 1, newLine = 1;
		for (let i = 0; i < diff.length; i++) {
			const current = diff[i], lines = current.lines || splitLines(current.value);
			current.lines = lines;
			if (current.added || current.removed) {
				if (!oldRangeStart) {
					const prev = diff[i - 1];
					oldRangeStart = oldLine;
					newRangeStart = newLine;
					if (prev) {
						curRange = context > 0 ? contextLines(prev.lines.slice(-context)) : [];
						oldRangeStart -= curRange.length;
						newRangeStart -= curRange.length;
					}
				}
				for (const line of lines) curRange.push((current.added ? "+" : "-") + line);
				if (current.added) newLine += lines.length;
				else oldLine += lines.length;
			} else {
				if (oldRangeStart) {
					if (lines.length <= context * 2 && i < diff.length - 2) for (const line of contextLines(lines)) curRange.push(line);
					else {
						const contextSize = Math.min(lines.length, context);
						for (const line of contextLines(lines.slice(0, contextSize))) curRange.push(line);
						const hunk = {
							oldStart: oldRangeStart,
							oldLines: oldLine - oldRangeStart + contextSize,
							newStart: newRangeStart,
							newLines: newLine - newRangeStart + contextSize,
							lines: curRange
						};
						hunks.push(hunk);
						oldRangeStart = 0;
						newRangeStart = 0;
						curRange = [];
					}
				}
				oldLine += lines.length;
				newLine += lines.length;
			}
		}
		for (const hunk of hunks) for (let i = 0; i < hunk.lines.length; i++) if (hunk.lines[i].endsWith("\n")) hunk.lines[i] = hunk.lines[i].slice(0, -1);
		else {
			hunk.lines.splice(i + 1, 0, "\\ No newline at end of file");
			i++;
		}
		return {
			oldFileName,
			newFileName,
			oldHeader,
			newHeader,
			hunks
		};
	}
}
/**
* creates a unified diff patch.
*
* @param patch either a single structured patch object (as returned by `structuredPatch`) or an
*   array of them (as returned by `parsePatch`).
* @param headerOptions behaves the same as the `headerOptions` option of `createTwoFilesPatch`.
*   Ignored for patches where `isGit` is `true`.
*
* When a patch has `isGit: true`, `formatPatch` output is changed to more closely match Git's
* output: it emits a `diff --git` header, emits Git extended headers as appropriate based on
* properties like `isRename`, `isCreate`, `newMode`, etc, and will omit `---`/`+++` file
* headers for patches with no hunks (e.g. renames without content changes).
*/
function formatPatch(patch, headerOptions) {
	var _a, _b, _c, _d, _e, _f;
	if (!headerOptions) headerOptions = INCLUDE_HEADERS;
	if (Array.isArray(patch)) {
		if (patch.length > 1 && !headerOptions.includeFileHeaders && !patch.every((p) => p.isGit)) throw new Error("Cannot omit file headers on a multi-file patch. (The result would be unparseable; how would a tool trying to apply the patch know which changes are to which file?)");
		return patch.map((p) => formatPatch(p, headerOptions)).join("\n");
	}
	const ret = [];
	if (patch.isGit) {
		headerOptions = INCLUDE_HEADERS;
		if (!patch.oldFileName) throw new Error("oldFileName must be specified for Git patches");
		if (!patch.newFileName) throw new Error("newFileName must be specified for Git patches");
		let gitOldName = patch.oldFileName;
		let gitNewName = patch.newFileName;
		if (patch.isCreate && gitOldName === "/dev/null") gitOldName = gitNewName.replace(/^b\//, "a/");
		else if (patch.isDelete && gitNewName === "/dev/null") gitNewName = gitOldName.replace(/^a\//, "b/");
		ret.push("diff --git " + quoteFileNameIfNeeded(gitOldName) + " " + quoteFileNameIfNeeded(gitNewName));
		if (patch.isDelete) ret.push("deleted file mode " + ((_a = patch.oldMode) !== null && _a !== void 0 ? _a : "100644"));
		if (patch.isCreate) ret.push("new file mode " + ((_b = patch.newMode) !== null && _b !== void 0 ? _b : "100644"));
		if (patch.oldMode && patch.newMode && !patch.isDelete && !patch.isCreate) {
			ret.push("old mode " + patch.oldMode);
			ret.push("new mode " + patch.newMode);
		}
		if (patch.isRename) {
			ret.push("rename from " + quoteFileNameIfNeeded(((_c = patch.oldFileName) !== null && _c !== void 0 ? _c : "").replace(/^a\//, "")));
			ret.push("rename to " + quoteFileNameIfNeeded(((_d = patch.newFileName) !== null && _d !== void 0 ? _d : "").replace(/^b\//, "")));
		}
		if (patch.isCopy) {
			ret.push("copy from " + quoteFileNameIfNeeded(((_e = patch.oldFileName) !== null && _e !== void 0 ? _e : "").replace(/^a\//, "")));
			ret.push("copy to " + quoteFileNameIfNeeded(((_f = patch.newFileName) !== null && _f !== void 0 ? _f : "").replace(/^b\//, "")));
		}
	} else {
		if (headerOptions.includeIndex && patch.oldFileName == patch.newFileName && patch.oldFileName !== void 0) ret.push("Index: " + patch.oldFileName);
		if (headerOptions.includeUnderline) ret.push("===================================================================");
	}
	const hasHunks = patch.hunks.length > 0;
	if (headerOptions.includeFileHeaders && patch.oldFileName !== void 0 && patch.newFileName !== void 0 && (!patch.isGit || hasHunks)) {
		ret.push("--- " + quoteFileNameIfNeeded(patch.oldFileName) + (patch.oldHeader ? "	" + patch.oldHeader : ""));
		ret.push("+++ " + quoteFileNameIfNeeded(patch.newFileName) + (patch.newHeader ? "	" + patch.newHeader : ""));
	}
	for (let i = 0; i < patch.hunks.length; i++) {
		const hunk = patch.hunks[i];
		const oldStart = hunk.oldLines === 0 ? hunk.oldStart - 1 : hunk.oldStart;
		const newStart = hunk.newLines === 0 ? hunk.newStart - 1 : hunk.newStart;
		ret.push("@@ -" + oldStart + "," + hunk.oldLines + " +" + newStart + "," + hunk.newLines + " @@");
		for (const line of hunk.lines) ret.push(line);
	}
	return ret.join("\n") + "\n";
}
function createTwoFilesPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options) {
	if (typeof options === "function") options = { callback: options };
	if (!(options === null || options === void 0 ? void 0 : options.callback)) {
		const patchObj = structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, options);
		if (!patchObj) return;
		return formatPatch(patchObj, options === null || options === void 0 ? void 0 : options.headerOptions);
	} else {
		const { callback } = options;
		structuredPatch(oldFileName, newFileName, oldStr, newStr, oldHeader, newHeader, Object.assign(Object.assign({}, options), { callback: (patchObj) => {
			if (!patchObj) callback(void 0);
			else callback(formatPatch(patchObj, options.headerOptions));
		} }));
	}
}
/**
* Split `text` into an array of lines, including the trailing newline character (where present)
*/
function splitLines(text) {
	const hasTrailingNl = text.endsWith("\n");
	const result = text.split("\n").map((line) => line + "\n");
	if (hasTrailingNl) result.pop();
	else result.push(result.pop().slice(0, -1));
	return result;
}
// node_modules/@pierre/diffs/dist/utils/diffLibs.js
var diffLibs = {
	jsdiff: {
		createTwoFilesPatch,
		diffChars,
		diffWordsWithSpace
	},
	"@pierre/patches": {
		createTwoFilesPatch: createTwoFilesPatch$1,
		diffChars: diffChars$1,
		diffWordsWithSpace: diffWordsWithSpace$1
	}
};
var patchesWork;
/**
* Pick jsdiff when `@pierre/patches` cannot load, so a page that blocks
* WebAssembly fails and logs once, not on every diff.
* WARNING: do not use `canUseWASM` here. Cloudflare Workers block its runtime
* compile, but this package loads a precompiled module there and works.
*/
function resolveDiffLib(preferred) {
	if (preferred === "jsdiff") return preferred;
	if (patchesWork === void 0) try {
		diffChars$1("", "");
		patchesWork = true;
	} catch (error) {
		console.error(error);
		patchesWork = false;
	}
	return patchesWork ? preferred : "jsdiff";
}
// node_modules/@pierre/diffs/dist/utils/parseDiffFromFile.js
var MISSING_FILE_NAME = "/dev/null";
/**
* Parses a diff from two file contents objects.
*
* If both `oldFile` and `newFile` have a `cacheKey`, the resulting diff gets a
* collision-safe key derived from both values and the line-matching mode.
*/
function parseDiffFromFile(oldFile, newFile, { preferredDiffLib = "jsdiff", disableLineMatching, ...diffOptions } = {}, throwOnError = false) {
	if (oldFile === null && newFile === null) throw new Error("parseDiffFromFile: You must pass oldFile, newFile, or both");
	const resolvedOldFile = oldFile ?? createMissingFile();
	const resolvedNewFile = newFile ?? createMissingFile();
	const patchArgs = [
		resolvedOldFile.name,
		resolvedNewFile.name,
		resolvedOldFile.contents,
		resolvedNewFile.contents,
		resolvedOldFile.header,
		resolvedNewFile.header,
		diffOptions
	];
	const diffLib = throwOnError ? preferredDiffLib : resolveDiffLib(preferredDiffLib);
	let patch;
	try {
		patch = diffLibs[diffLib].createTwoFilesPatch(...patchArgs);
	} catch (error) {
		if (throwOnError || diffLib === "jsdiff") throw error;
		console.error(error);
		patch = diffLibs.jsdiff.createTwoFilesPatch(...patchArgs);
	}
	const fileData = processFile(patch, {
		cacheKey: (() => {
			const oldCacheKey = oldFile?.cacheKey;
			const newCacheKey = newFile?.cacheKey;
			return oldCacheKey != null && newCacheKey != null ? composeCacheKey(disableLineMatching === true ? "diff-raw" : "diff", oldCacheKey, newCacheKey) : void 0;
		})(),
		oldFile: resolvedOldFile,
		newFile: resolvedNewFile,
		disableLineMatching,
		throwOnError
	});
	if (fileData == null) throw new Error("parseDiffFrom: FileInvalid diff -- probably need to fix something -- if the files are the same maybe?");
	if (oldFile === null) {
		fileData.type = "new";
		fileData.prevName = void 0;
	} else if (newFile === null) {
		fileData.type = "deleted";
		fileData.prevName = void 0;
	}
	const language = newFile?.lang ?? (newFile === null ? oldFile?.lang : void 0);
	if (language != null) fileData.lang = language;
	return fileData;
}
function createMissingFile() {
	return {
		name: MISSING_FILE_NAME,
		contents: ""
	};
}
// node_modules/@pierre/diffs/dist/managers/ScrollSyncManager.js
var ScrollSyncManager = class {
	isDeletionsScrolling = false;
	isAdditionsScrolling = false;
	timeoutId = -1;
	codeDeletions;
	codeAdditions;
	enabled = false;
	cleanUp() {
		if (!this.enabled) return;
		this.codeDeletions?.removeEventListener("scroll", this.handleDeletionsScroll);
		this.codeAdditions?.removeEventListener("scroll", this.handleAdditionsScroll);
		clearTimeout(this.timeoutId);
		this.codeDeletions = void 0;
		this.codeAdditions = void 0;
		this.enabled = false;
	}
	setup(pre, codeDeletions, codeAdditions) {
		if (codeDeletions == null || codeAdditions == null) for (const element of pre.children ?? []) {
			if (!(element instanceof HTMLElement)) continue;
			if ("deletions" in element.dataset) codeDeletions = element;
			else if ("additions" in element.dataset) codeAdditions = element;
		}
		if (codeAdditions == null || codeDeletions == null) {
			this.cleanUp();
			return;
		}
		if (this.codeDeletions !== codeDeletions) {
			this.codeDeletions?.removeEventListener("scroll", this.handleDeletionsScroll);
			this.codeDeletions = codeDeletions;
			codeDeletions.addEventListener("scroll", this.handleDeletionsScroll, { passive: true });
		}
		if (this.codeAdditions !== codeAdditions) {
			this.codeAdditions?.removeEventListener("scroll", this.handleAdditionsScroll);
			this.codeAdditions = codeAdditions;
			codeAdditions.addEventListener("scroll", this.handleAdditionsScroll, { passive: true });
		}
		this.enabled = true;
	}
	handleDeletionsScroll = () => {
		if (this.isAdditionsScrolling) return;
		this.isDeletionsScrolling = true;
		clearTimeout(this.timeoutId);
		this.timeoutId = setTimeout(() => {
			this.isDeletionsScrolling = false;
		}, 300);
		this.codeAdditions?.scrollTo({
			left: this.codeDeletions?.scrollLeft,
			behavior: "instant"
		});
	};
	handleAdditionsScroll = () => {
		if (this.isDeletionsScrolling) return;
		this.isAdditionsScrolling = true;
		clearTimeout(this.timeoutId);
		this.timeoutId = setTimeout(() => {
			this.isAdditionsScrolling = false;
		}, 300);
		this.codeDeletions?.scrollTo({
			left: this.codeAdditions?.scrollLeft,
			behavior: "instant"
		});
	};
};
// node_modules/@pierre/diffs/dist/utils/parseDiffDecorations.js
function pushOrJoinSpan({ item, arr, enableJoin, isNeutral = false, isLastItem = false }) {
	const lastItem = arr[arr.length - 1];
	if (lastItem == null || isLastItem || !enableJoin) {
		arr.push([isNeutral ? 0 : 1, item.value]);
		return;
	}
	const isLastItemNeutral = lastItem[0] === 0;
	if (isNeutral === isLastItemNeutral || isNeutral && item.value.length === 1 && !isLastItemNeutral) {
		lastItem[1] += item.value;
		return;
	}
	arr.push([isNeutral ? 0 : 1, item.value]);
}
// node_modules/@pierre/diffs/dist/utils/computeLineDiffRanges.js
var NO_RANGES$1 = Object.freeze({
	deletion: Object.freeze([]),
	addition: Object.freeze([])
});
/**
* Compares an old line with its new version and returns which parts of each
* one changed, as column ranges. Returns no ranges when `lineDiffType` is
* 'none' or when either line is longer than `maxLineDiffLength`.
*/
function computeLineDiffRanges(deletionLine, additionLine, lineDiffType, maxLineDiffLength, preferredDiffLib = "jsdiff") {
	if (lineDiffType === "none") return NO_RANGES$1;
	deletionLine = cleanLastNewline(deletionLine);
	additionLine = cleanLastNewline(additionLine);
	if (deletionLine.length > maxLineDiffLength || additionLine.length > maxLineDiffLength) return NO_RANGES$1;
	const { diffChars, diffWordsWithSpace } = diffLibs[resolveDiffLib(preferredDiffLib)];
	const lineDiff = lineDiffType === "char" ? diffChars(deletionLine, additionLine) : diffWordsWithSpace(deletionLine, additionLine);
	if (lineDiffType === "word-line") return getWordLineRanges(lineDiff);
	const deletionSpans = [];
	const additionSpans = [];
	const enableJoin = lineDiffType === "word-alt";
	const lastItem = lineDiff.at(-1);
	for (const item of lineDiff) {
		const isLastItem = item === lastItem;
		if (!item.added && !item.removed) {
			pushOrJoinSpan({
				item,
				arr: deletionSpans,
				enableJoin,
				isNeutral: true,
				isLastItem
			});
			pushOrJoinSpan({
				item,
				arr: additionSpans,
				enableJoin,
				isNeutral: true,
				isLastItem
			});
		} else if (item.removed) pushOrJoinSpan({
			item,
			arr: deletionSpans,
			enableJoin,
			isLastItem
		});
		else pushOrJoinSpan({
			item,
			arr: additionSpans,
			enableJoin,
			isLastItem
		});
	}
	return {
		deletion: getSpanRanges(deletionSpans),
		addition: getSpanRanges(additionSpans)
	};
}
function getSpanRanges(spans) {
	const ranges = [];
	let spanIndex = 0;
	for (const [changed, value] of spans) {
		if (changed === 1) ranges.push([spanIndex, spanIndex + value.length]);
		spanIndex += value.length;
	}
	return ranges;
}
function getWordLineRanges(lineDiff) {
	let deletionOffset = 0;
	let additionOffset = 0;
	let deletionStart = -1;
	let deletionEnd = 0;
	let additionStart = -1;
	let additionEnd = 0;
	for (const { value, added, removed } of lineDiff) if (removed) {
		if (deletionStart === -1) deletionStart = deletionOffset;
		deletionOffset += value.length;
		deletionEnd = deletionOffset;
	} else if (added) {
		if (additionStart === -1) additionStart = additionOffset;
		additionOffset += value.length;
		additionEnd = additionOffset;
	} else {
		deletionOffset += value.length;
		additionOffset += value.length;
	}
	return {
		deletion: deletionStart !== -1 ? [[deletionStart, deletionEnd]] : [],
		addition: additionStart !== -1 ? [[additionStart, additionEnd]] : []
	};
}
// node_modules/@pierre/diffs/dist/rows/lineDiffRanges.js
var NO_SIDE_RANGES = Object.freeze([]);
/**
* Word diff ranges for each line pair, remembered by old line index. Old
* lines never change, so an entry stays valid while the new line's text does.
*/
var LineDiffRangeCache = class {
	lineDiffType;
	maxLineDiffLength;
	preferredDiffLib;
	#pairs = /* @__PURE__ */ new Map();
	constructor(lineDiffType, maxLineDiffLength, preferredDiffLib = "jsdiff") {
		this.lineDiffType = lineDiffType;
		this.maxLineDiffLength = maxLineDiffLength;
		this.preferredDiffLib = preferredDiffLib;
	}
	get(deletionIndex, deletionText, additionText) {
		const cached = this.#pairs.get(deletionIndex);
		if (cached != null && cached.deletionText === deletionText && cached.additionText === additionText) return cached.ranges;
		let ranges;
		try {
			ranges = computeLineDiffRanges(deletionText, additionText, this.lineDiffType, this.maxLineDiffLength, this.preferredDiffLib);
		} catch (error) {
			if (this.preferredDiffLib === "jsdiff") throw error;
			console.error(error);
			this.preferredDiffLib = "jsdiff";
			ranges = computeLineDiffRanges(deletionText, additionText, this.lineDiffType, this.maxLineDiffLength, this.preferredDiffLib);
		}
		this.#pairs.set(deletionIndex, {
			deletionText,
			additionText,
			ranges
		});
		return ranges;
	}
};
/**
* The word diff marks on one side of a changed line: the ranges of its text
* that differ from its partner's, or none when the line has no partner.
* `ranges` remembers each pair's answer, so asking again for a line costs
* nothing while its texts stand. `markRow` turns the ranges into spans.
*/
function lineDiffRangesFor(model, side, lineIndex, ranges) {
	const partner = model.pairFor(side, lineIndex);
	if (partner == null) return NO_SIDE_RANGES;
	const { deletionLines, additionLines } = model.diff;
	const pair = side === "deletions" ? ranges.get(lineIndex, deletionLines[lineIndex], additionLines[partner]) : ranges.get(partner, deletionLines[partner], additionLines[lineIndex]);
	return side === "deletions" ? pair.deletion : pair.addition;
}
// node_modules/@pierre/diffs/dist/rows/markRow.js
/**
* Returns a copy of a base row with the changed text in `ranges` wrapped in
* `data-diff-span` spans. The base row is never changed, and it is returned
* as is when there is nothing to mark.
*
* A base row has no marks yet: its children are token spans (optionally with
* `data-char`), plain text, or the single `<br>` or newline of an empty row.
* Anything else is a row this package did not build, and throws.
*/
function markRow(row, ranges) {
	if (ranges.length === 0) return row;
	const pieces = [];
	collectTextPieces(row.children, pieces);
	if (pieces.length === 0) throw new Error("markRow: an empty row has no text to mark");
	const line = {
		type: "element",
		tagName: row.tagName,
		properties: { ...row.properties },
		children: []
	};
	const spans = ranges.map(([start, end]) => ({
		start: {
			line: 0,
			character: start
		},
		end: {
			line: 0,
			character: end
		},
		properties: { "data-diff-span": "" },
		alwaysWrap: true
	}));
	let lineLength = 0;
	for (const piece of pieces) lineLength += piece.text.length;
	const builder = new DecoratedLineBuilder(line, spans, 0, lineLength);
	let column = 0;
	for (const piece of pieces) {
		const { text } = piece;
		const start = column;
		const end = start + text.length;
		while (column < end) {
			builder.moveTo(column);
			const to = Math.min(end, builder.nextEdge);
			builder.parent.children.push(createPieceNode(piece, column === start && to === end ? text : text.slice(column - start, to - start)));
			column = to;
		}
	}
	builder.moveTo(column);
	if (pieces.some((piece) => piece.char != null)) wrapTokenFragments(line);
	return line;
}
function createPieceNode(piece, text) {
	if (piece.properties == null) return {
		type: "text",
		value: text
	};
	const properties = { ...piece.properties };
	if (piece.char != null) properties["data-char"] = piece.char;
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
function collectTextPieces(children, pieces) {
	for (const child of children) {
		if (child.type === "text") {
			if (child.value === "\n" && children.length === 1) continue;
			pieces.push({
				text: child.value,
				properties: void 0,
				char: void 0
			});
			continue;
		}
		if (child.type !== "element") continue;
		if (child.tagName === "br") continue;
		if (child.tagName !== "span") throw new Error(`markRow: unexpected <${child.tagName}> in a base row`);
		if (child.properties["data-diff-span"] != null || child.children.some((node) => node.type !== "text")) throw new Error("markRow: a base row has no wrapper spans");
		const properties = { ...child.properties };
		const char = properties["data-char"];
		delete properties["data-char"];
		let text = "";
		for (const node of child.children) if (node.type === "text") text += node.value;
		pieces.push({
			text,
			properties,
			char: typeof char === "number" ? char : void 0
		});
	}
}
// node_modules/@pierre/diffs/dist/utils/createEmptyRowBuffer.js
function createEmptyRowBuffer(size) {
	return createHastElement({
		tagName: "div",
		properties: {
			"data-content-buffer": "",
			"data-buffer-size": size,
			style: `grid-row: span ${size};min-height:calc(${size} * 1lh)`
		}
	});
}
// node_modules/@pierre/diffs/dist/utils/createNoNewlineElement.js
function createNoNewlineElement(type) {
	return createHastElement({
		tagName: "div",
		children: [createHastElement({
			tagName: "span",
			children: [createTextNodeElement(i18n.t("noNewlineAtEndOfFile"))]
		})],
		properties: {
			"data-no-newline": "",
			"data-line-type": type,
			"data-column-content": ""
		}
	});
}
// node_modules/@pierre/diffs/dist/utils/createSeparator.js
function createExpandButton(type) {
	return createHastElement({
		tagName: "div",
		children: [createIconElement({
			name: type === "both" ? "diffs-icon-expand-all" : "diffs-icon-expand",
			properties: { "data-icon": "" }
		})],
		properties: {
			role: "button",
			"data-expand-button": "",
			"data-expand-both": type === "both" ? "" : void 0,
			"data-expand-up": type === "up" ? "" : void 0,
			"data-expand-down": type === "down" ? "" : void 0
		}
	});
}
function createSeparator({ type, content, expandIndex, chunked = false, slotName, isFirstHunk, isLastHunk }) {
	let buttonCount = 0;
	const children = [];
	if (type === "metadata" && content != null) children.push(createHastElement({
		tagName: "div",
		children: [createTextNodeElement(content)],
		properties: { "data-separator-wrapper": "" }
	}));
	if ((type === "line-info" || type === "line-info-basic") && content != null) {
		const contentChildren = [];
		if (expandIndex != null) {
			if (!chunked) {
				contentChildren.push(createExpandButton(!isFirstHunk && !isLastHunk ? "both" : isFirstHunk ? "down" : "up"));
				buttonCount++;
			} else {
				if (!isFirstHunk) {
					contentChildren.push(createExpandButton("up"));
					buttonCount++;
				}
				if (!isLastHunk) {
					contentChildren.push(createExpandButton("down"));
					buttonCount++;
				}
			}
		}
		contentChildren.push(createHastElement({
			tagName: "div",
			children: [createHastElement({
				tagName: "span",
				children: [createTextNodeElement(content)],
				properties: { "data-unmodified-lines": "" }
			})],
			properties: { "data-separator-content": "" }
		}));
		if (chunked && expandIndex != null) contentChildren.push(createHastElement({
			tagName: "div",
			children: [createTextNodeElement(i18n.t("expandAll"))],
			properties: {
				role: "button",
				"data-expand-button": "",
				"data-expand-all-button": ""
			}
		}));
		children.push(createHastElement({
			tagName: "div",
			children: contentChildren,
			properties: {
				"data-separator-wrapper": "",
				"data-separator-multi-button": buttonCount > 1 ? "" : void 0
			}
		}));
	}
	if (type === "custom" && slotName != null) children.push(createHastElement({
		tagName: "slot",
		properties: { name: slotName }
	}));
	return createHastElement({
		tagName: "div",
		children,
		properties: {
			"data-separator": children.length === 0 ? "simple" : type,
			"data-expand-index": expandIndex,
			"data-separator-first": isFirstHunk ? "" : void 0,
			"data-separator-last": isLastHunk ? "" : void 0
		}
	});
}
// node_modules/@pierre/diffs/dist/utils/getHunkSeparatorSlotName.js
function getHunkSeparatorSlotName(type, hunkIndex) {
	return `hunk-separator-${type}-${hunkIndex}`;
}
// node_modules/@pierre/diffs/dist/utils/getTotalLineCountFromHunks.js
function getTotalLineCountFromHunks(hunks) {
	const lastHunk = hunks.at(-1);
	if (lastHunk == null) return 0;
	return Math.max(getHunkSideEndBoundary(lastHunk.additionStart, lastHunk.additionCount), getHunkSideEndBoundary(lastHunk.deletionStart, lastHunk.deletionCount));
}
// node_modules/@pierre/diffs/dist/layout/DiffLayout.js
function readDiffRowLines(rows) {
	const { splitLineIndex } = rows;
	let deletionLine;
	let additionLine;
	if (rows.hasDeletion) {
		const { deletionLineIndex, deletionLineNumber, deletionUnifiedLineIndex, deletionNoEOFCR } = rows;
		deletionLine = {
			lineIndex: deletionLineIndex,
			lineNumber: deletionLineNumber,
			unifiedLineIndex: deletionUnifiedLineIndex,
			splitLineIndex,
			noEOFCR: deletionNoEOFCR
		};
	}
	if (rows.hasAddition) {
		const { additionLineIndex, additionLineNumber, additionUnifiedLineIndex, additionNoEOFCR } = rows;
		additionLine = {
			lineIndex: additionLineIndex,
			lineNumber: additionLineNumber,
			unifiedLineIndex: additionUnifiedLineIndex,
			splitLineIndex,
			noEOFCR: additionNoEOFCR
		};
	}
	if (deletionLine != null) return additionLine != null ? {
		deletionLine,
		additionLine
	} : { deletionLine };
	if (additionLine != null) return { additionLine };
	throw new Error("DiffLayout: row has no lines");
}
function sameInputs(last, next) {
	return last.host === next.host && last.model === next.model && last.rows === next.rows && last.expandedHunks === next.expandedHunks && last.deletionAnnotations === next.deletionAnnotations && last.additionAnnotations === next.additionAnnotations && last.annotationSlotName === next.annotationSlotName && last.includeTrailingNewline === next.includeTrailingNewline && last.showNoNewlineMarkers === next.showNoNewlineMarkers && areRenderRangesEqual(last.renderRange, next.renderRange);
}
var NO_RANGES = Object.freeze([]);
/**
* Places the rows of a diff for one render: which lines show, in which
* column, with which separators, annotation rows, filler rows and "no
* newline" markers between them. Each row's content is its base row from
* the row source with the word diff marks of its current pair, stamped with
* its line attributes. Rows are memoized on their inputs, so a row that did
* not change is the same object as last time. When an edit marked lines and
* nothing else changed since the last walk, the layout rebuilds those lines'
* rows and their pairs' into the last result instead of walking again.
*/
var DiffLayout = class {
	options;
	lineCuts;
	#ranges;
	#cells = new RowCells();
	#markedRows = /* @__PURE__ */ new WeakMap();
	#lineRows = /* @__PURE__ */ new Map();
	#positions = /* @__PURE__ */ new Map();
	#last;
	#marked;
	constructor(options, lineCuts) {
		this.options = options;
		this.lineCuts = lineCuts;
		this.#ranges = new LineDiffRangeCache(options.lineDiffType, options.maxLineDiffLength, options.preferredDiffLib);
	}
	setOptions(options) {
		const previous = this.options;
		if (options.lineDiffType !== previous.lineDiffType || options.maxLineDiffLength !== previous.maxLineDiffLength || options.preferredDiffLib !== previous.preferredDiffLib) this.#ranges = new LineDiffRangeCache(options.lineDiffType, options.maxLineDiffLength, options.preferredDiffLib);
		if (options.diffStyle !== previous.diffStyle || options.expandUnchanged !== previous.expandUnchanged || options.expansionLineCount !== previous.expansionLineCount || options.collapsedContextThreshold !== previous.collapsedContextThreshold || options.hunkSeparators !== previous.hunkSeparators || options.lineDiffType !== previous.lineDiffType || options.maxLineDiffLength !== previous.maxLineDiffLength || options.preferredDiffLib !== previous.preferredDiffLib || options.canHydrateContext !== previous.canHydrateContext) this.invalidateLines();
		this.options = options;
	}
	/** Lines whose text or tokens changed; the next layout rebuilds their rows. */
	markLines(lines) {
		const marked = this.#marked ??= /* @__PURE__ */ new Set();
		for (const line of lines) marked.add(line);
	}
	/** Drops the rows kept for lines an edit removed. */
	forgetLines(ids) {
		this.#cells.forgetLines(ids);
		for (const id of ids) this.#lineRows.delete(`a${id}`);
	}
	/**
	* After a change that moved rows: the rows of the last walk no longer
	* stand, so the next `layout` walks the window.
	*/
	invalidateLines() {
		this.#lineRows.clear();
		this.#positions.clear();
		this.#last = void 0;
		this.#marked = void 0;
	}
	/**
	* The first and last new-file line numbers with a row in the window of
	* `input`, or undefined when no row shows one. Read off the last walk while
	* a layout of `input` would patch it rather than walk again; otherwise
	* found the way the walk finds them, without building rows.
	*/
	newFileLines(input) {
		const last = this.#last;
		if (last != null && sameInputs(last.input, input)) return last.result.newFileLines;
		const { diffStyle, expandUnchanged, collapsedContextThreshold } = this.options;
		let first;
		let lastLine;
		const rows = new DiffRowCursor({
			diff: input.model.diff,
			diffStyle,
			startingLine: input.renderRange.startingLine,
			totalLines: input.renderRange.totalLines,
			expandedHunks: expandUnchanged ? true : input.expandedHunks,
			collapsedContextThreshold,
			includeTrailingNewline: input.includeTrailingNewline
		});
		while (rows.next()) if (rows.hasAddition) {
			const { additionLineNumber } = rows;
			first ??= additionLineNumber;
			lastLine = additionLineNumber;
		}
		return first == null || lastLine == null ? void 0 : {
			first,
			last: lastLine
		};
	}
	layout(input) {
		const marked = this.#marked;
		this.#marked = void 0;
		const last = this.#last;
		if (marked != null && last != null && sameInputs(last.input, input)) return this.#patch(last, marked, input);
		this.lineCuts.startLayout();
		const { host, model, renderRange, expandedHunks, includeTrailingNewline, showNoNewlineMarkers } = input;
		const { diff } = model;
		const { diffStyle, expandUnchanged, expansionLineCount, collapsedContextThreshold, hunkSeparators, canHydrateContext } = this.options;
		const unified = diffStyle === "unified";
		const isExpandableDiff = !diff.isPartial || canHydrateContext;
		const marks = this.options.lineDiffType !== "none";
		this.#lineRows.clear();
		this.#positions.clear();
		const columns = {
			unified: createColumn(),
			deletions: createColumn(),
			additions: createColumn()
		};
		const hunkData = [];
		let rowCount = 0;
		let firstNewFileLine;
		let lastNewFileLine;
		const pendingBuffer = {
			size: 0,
			side: void 0
		};
		const flushBuffer = () => {
			if (unified) return;
			const { size, side } = pendingBuffer;
			pendingBuffer.size = 0;
			pendingBuffer.side = void 0;
			if (size <= 0 || side == null) return;
			const column = columns[side];
			this.#cells.fixedRow(column, bufferKey(column), `${size}`, () => ({
				gutter: createGutterGap(void 0, "buffer", size),
				content: createEmptyRowBuffer(size)
			}));
		};
		const pushSeparators = (props) => {
			flushBuffer();
			const types = unified ? ["unified"] : ["deletions", "additions"];
			for (const type of types) if (this.#pushSeparator(columns[type], type, props, hunkSeparators, expansionLineCount, hunkData) && type !== "additions") rowCount++;
		};
		const pushAnnotationRow = (column, lineKey, span, lineType) => {
			this.#cells.fixedRow(column, `ann:${lineKey}`, `${lineType}|${span.hunkIndex},${span.lineIndex}|${span.annotations.join(",")}`, () => ({
				gutter: createGutterGap(lineType, "annotation", 1),
				content: readOnly(host.createAnnotationElement(span))
			}));
		};
		this.#pushFileAnnotations(input, columns, pushAnnotationRow, () => {
			rowCount++;
		});
		const trailingRangeSize = getTrailingContextRangeSize({
			fileDiff: diff,
			errorPrefix: "DiffLayout.layout"
		});
		const rows = new DiffRowCursor({
			diff,
			diffStyle,
			startingLine: renderRange.startingLine,
			totalLines: renderRange.totalLines,
			expandedHunks: expandUnchanged ? true : expandedHunks,
			collapsedContextThreshold,
			includeTrailingNewline
		});
		while (rows.next()) {
			const { deletionLine, additionLine } = readDiffRowLines(rows);
			const { hunkIndex, hunk, collapsedBefore, collapsedAfter, type, splitLineIndex, unifiedLineIndex } = rows;
			if (additionLine != null) {
				firstNewFileLine ??= additionLine.lineNumber;
				lastNewFileLine = additionLine.lineNumber;
			}
			if (!unified && type !== "change") flushBuffer();
			if (collapsedBefore > 0) pushSeparators({
				hunkIndex,
				collapsedLines: collapsedBefore,
				rangeSize: Math.max(hunk?.collapsedBefore ?? 0, 0),
				hunkSpecs: hunk?.hunkSpecs,
				isFirstHunk: hunkIndex === 0,
				isLastHunk: false,
				isExpandable: isExpandableDiff
			});
			const lineIndex = unified ? unifiedLineIndex : splitLineIndex;
			const lineContext = {
				type,
				hunkIndex,
				lineIndex,
				unifiedLineIndex,
				splitLineIndex,
				deletionLine,
				additionLine
			};
			const marked = marks && type === "change";
			const lineKey = additionLine != null ? `a${model.lineId(additionLine.lineIndex)}` : `d${deletionLine.lineIndex}`;
			const deletionsKey = deletionLine != null ? `d${deletionLine.lineIndex}` : lineKey;
			const additionsKey = lineKey;
			if (unified) {
				const injected = host.getUnifiedInjectedRowsForLine?.(lineContext);
				if (injected?.before != null) rowCount += pushUnifiedInjectedRows(columns.unified, injected.before, `${lineKey}:before`);
				const lineType = type === "change" ? additionLine != null ? "change-addition" : "change-deletion" : type;
				const decoration = host.getUnifiedLineDecoration({
					type,
					lineType,
					additionLineIndex: additionLine?.lineIndex,
					deletionLineIndex: deletionLine?.lineIndex
				});
				const lineIndexText = `${unifiedLineIndex},${splitLineIndex}`;
				this.#pushLineRow(input, columns.unified, additionLine != null ? {
					column: "unified",
					key: lineKey,
					side: "additions",
					lineIndex: additionLine.lineIndex,
					marked,
					contentProperties: decoration.contentProperties,
					lineNumber: additionLine.lineNumber,
					altLineNumber: type === "change" ? void 0 : deletionLine?.lineNumber,
					lineIndexText,
					gutterLineType: decoration.gutterLineType,
					gutterProperties: decoration.gutterProperties
				} : {
					column: "unified",
					key: lineKey,
					side: "deletions",
					lineIndex: deletionLine.lineIndex,
					marked,
					contentProperties: decoration.contentProperties,
					lineNumber: deletionLine.lineNumber,
					altLineNumber: void 0,
					lineIndexText,
					gutterLineType: decoration.gutterLineType,
					gutterProperties: decoration.gutterProperties
				});
				const span = getUnifiedAnnotationSpan(input, deletionLine?.lineNumber, additionLine?.lineNumber, hunkIndex, lineIndex);
				if (span != null) {
					pushAnnotationRow(columns.unified, lineKey, span, lineType);
					rowCount++;
				}
				if (injected?.after != null) rowCount += pushUnifiedInjectedRows(columns.unified, injected.after, `${lineKey}:after`);
			} else {
				const injected = host.getSplitInjectedRowsForLine?.(lineContext);
				if (injected?.before != null) rowCount += pushSplitInjectedRows(columns, injected.before, `${lineKey}:before`, pendingBuffer, flushBuffer);
				const deletionDecoration = host.getSplitLineDecoration({
					side: "deletions",
					type,
					lineIndex: deletionLine?.lineIndex
				});
				const additionDecoration = host.getSplitLineDecoration({
					side: "additions",
					type,
					lineIndex: additionLine?.lineIndex
				});
				const missingSide = type === "change" ? additionLine == null ? "additions" : deletionLine == null ? "deletions" : void 0 : void 0;
				if (missingSide != null) {
					if (pendingBuffer.side != null && pendingBuffer.side !== missingSide) flushBuffer();
					pendingBuffer.side = missingSide;
					pendingBuffer.size += 1;
				} else if (type === "change") flushBuffer();
				const spans = getSplitAnnotationSpans(input, deletionLine?.lineNumber, additionLine?.lineNumber, hunkIndex, lineIndex);
				if (spans != null && pendingBuffer.size > 0) flushBuffer();
				if (deletionLine != null) this.#pushLineRow(input, columns.deletions, {
					column: "deletions",
					key: deletionsKey,
					side: "deletions",
					lineIndex: deletionLine.lineIndex,
					marked,
					contentProperties: deletionDecoration.contentProperties,
					lineNumber: deletionLine.lineNumber,
					altLineNumber: type === "change" ? void 0 : additionLine?.lineNumber,
					lineIndexText: `${deletionLine.unifiedLineIndex},${splitLineIndex}`,
					gutterLineType: deletionDecoration.gutterLineType,
					gutterProperties: deletionDecoration.gutterProperties
				});
				if (additionLine != null) this.#pushLineRow(input, columns.additions, {
					column: "additions",
					key: additionsKey,
					side: "additions",
					lineIndex: additionLine.lineIndex,
					marked,
					contentProperties: additionDecoration.contentProperties,
					lineNumber: additionLine.lineNumber,
					altLineNumber: type === "change" ? void 0 : deletionLine?.lineNumber,
					lineIndexText: `${additionLine.unifiedLineIndex},${splitLineIndex}`,
					gutterLineType: additionDecoration.gutterLineType,
					gutterProperties: additionDecoration.gutterProperties
				});
				if (spans != null) {
					pushAnnotationRow(columns.deletions, deletionsKey, spans.deletionSpan, type === "change" ? deletionLine != null ? "change-deletion" : "context" : type);
					pushAnnotationRow(columns.additions, additionsKey, spans.additionSpan, type === "change" ? additionLine != null ? "change-addition" : "context" : type);
					rowCount++;
				}
				if (injected?.after != null) rowCount += pushSplitInjectedRows(columns, injected.after, `${lineKey}:after`, pendingBuffer, flushBuffer);
			}
			const isFinalSplitHunkRow = !unified && hunk != null && splitLineIndex === hunk.splitLineStart + hunk.splitLineCount - 1;
			const isFinalHunkRow = hunkIndex === diff.hunks.length - 1 && hunk != null && (unified ? unifiedLineIndex === hunk.unifiedLineStart + hunk.unifiedLineCount - 1 : splitLineIndex === hunk.splitLineStart + hunk.splitLineCount - 1);
			const noEOFCRDeletion = (deletionLine?.noEOFCR ?? false) || isFinalSplitHunkRow && hunk.noEOFCRDeletions;
			const noEOFCRAddition = (additionLine?.noEOFCR ?? false) || isFinalSplitHunkRow && hunk.noEOFCRAdditions;
			if (showNoNewlineMarkers && (noEOFCRAddition || noEOFCRDeletion)) {
				flushBuffer();
				if (noEOFCRDeletion) {
					const noEOFType = type === "context" || type === "context-expanded" ? type : "change-deletion";
					this.#cells.fixedRow(unified ? columns.unified : columns.deletions, "eof:d", noEOFType, () => {
						const marker = createNoNewlineElement(noEOFType);
						return {
							gutter: createGutterGap(noEOFType, "metadata", 1),
							content: noEOFType === "change-deletion" ? readOnly(marker) : marker
						};
					});
					if (!unified && !noEOFCRAddition) this.#cells.fixedRow(columns.additions, bufferKey(columns.additions), "1", () => ({
						gutter: createGutterGap(void 0, "buffer", 1),
						content: createEmptyRowBuffer(1)
					}));
				}
				if (noEOFCRAddition && !(unified && noEOFCRDeletion && type !== "change")) {
					const noEOFType = type === "context" || type === "context-expanded" ? type : "change-addition";
					this.#cells.fixedRow(unified ? columns.unified : columns.additions, "eof:a", noEOFType, () => ({
						gutter: createGutterGap(noEOFType, "metadata", 1),
						content: createNoNewlineElement(noEOFType)
					}));
					if (!unified && !noEOFCRDeletion) this.#cells.fixedRow(columns.deletions, bufferKey(columns.deletions), "1", () => ({
						gutter: createGutterGap(void 0, "buffer", 1),
						content: createEmptyRowBuffer(1)
					}));
				}
				rowCount++;
			}
			if (hunkSeparators !== "simple" && hunkSeparators !== "metadata" && (collapsedAfter > 0 || isFinalHunkRow && canHydrateContext)) pushSeparators({
				hunkIndex: type === "context-expanded" ? hunkIndex : hunkIndex + 1,
				collapsedLines: isFinalHunkRow && canHydrateContext ? "unknown" : collapsedAfter,
				rangeSize: trailingRangeSize,
				hunkSpecs: void 0,
				isFirstHunk: false,
				isLastHunk: true,
				isExpandable: isExpandableDiff
			});
			rowCount++;
		}
		flushBuffer();
		const totalLines = Math.max(getTotalLineCountFromHunks(diff.hunks), model.lineCount, diff.deletionLines.length);
		const hasBuffer = renderRange.bufferBefore > 0 || renderRange.bufferAfter > 0;
		const hasContent = rowCount > 0 || hasBuffer;
		const includeAdditions = !unified && diff.type !== "deleted";
		const includeDeletions = !unified && diff.type !== "new";
		const result = {
			columns: {
				unified: unified && hasContent ? columns.unified.specs : void 0,
				deletions: includeDeletions && hasContent ? columns.deletions.specs : void 0,
				additions: includeAdditions && hasContent ? columns.additions.specs : void 0
			},
			newFileLines: firstNewFileLine == null || lastNewFileLine == null ? void 0 : {
				first: firstNewFileLine,
				last: lastNewFileLine
			},
			patched: void 0,
			hunkData,
			rowCount,
			totalLines
		};
		this.#last = {
			input,
			result
		};
		return result;
	}
	#patch(last, marked, input) {
		const { model } = input;
		const columns = { ...last.result.columns };
		const copied = /* @__PURE__ */ new Set();
		const patched = {
			unified: columns.unified == null ? void 0 : [],
			deletions: columns.deletions == null ? void 0 : [],
			additions: columns.additions == null ? void 0 : []
		};
		const seen = /* @__PURE__ */ new Set();
		const rebuild = (key) => {
			const row = this.#lineRows.get(key);
			const position = this.#positions.get(key);
			if (row == null || position == null || seen.has(key)) return;
			seen.add(key);
			let target = columns[row.column];
			if (target == null) throw new Error("DiffLayout: a kept row is in a column that was not laid out");
			if (!copied.has(row.column)) {
				target = target.slice();
				columns[row.column] = target;
				copied.add(row.column);
			}
			const spec = this.#lineRow(input, row);
			target[position] = spec;
			patched[row.column]?.push(spec);
		};
		for (const line of marked) {
			if (line < 0 || line >= model.lineCount) continue;
			rebuild(`a${model.lineId(line)}`);
			const partner = model.pairFor("additions", line);
			if (partner != null) rebuild(`d${partner}`);
		}
		const result = {
			...last.result,
			columns,
			patched
		};
		this.#last = {
			input,
			result
		};
		return result;
	}
	#pushSeparator(column, type, { hunkIndex, collapsedLines, rangeSize, hunkSpecs, isFirstHunk, isLastHunk, isExpandable }, hunkSeparators, expansionLineCount, hunkData) {
		if (typeof collapsedLines === "number" && collapsedLines <= 0) return false;
		if (hunkSeparators === "metadata") {
			if (hunkSpecs == null) return false;
			const separator = () => createSeparator({
				type: "metadata",
				content: hunkSpecs,
				isFirstHunk,
				isLastHunk
			});
			this.#cells.fixedRow(column, `sep:${type}:${hunkIndex}`, `metadata|${hunkSpecs}|${isFirstHunk}|${isLastHunk}`, () => ({
				gutter: separator(),
				content: readOnly(separator())
			}));
			return true;
		}
		if (hunkSeparators === "simple") {
			if (hunkIndex <= 0) return false;
			const separator = () => createSeparator({
				type: "simple",
				isFirstHunk,
				isLastHunk: false
			});
			this.#cells.fixedRow(column, `sep:${type}:${hunkIndex}`, `simple|${isFirstHunk}`, () => ({
				gutter: separator(),
				content: readOnly(separator())
			}));
			return true;
		}
		const slotName = getHunkSeparatorSlotName(type, hunkIndex);
		const chunked = rangeSize > expansionLineCount;
		const expandIndex = isExpandable ? hunkIndex : void 0;
		const content = typeof collapsedLines === "number" ? i18n.t("unmodifiedLines", { count: collapsedLines }) : i18n.t("unknownUnmodifiedLines");
		const separator = () => createSeparator({
			type: hunkSeparators,
			content,
			expandIndex,
			chunked,
			slotName,
			isFirstHunk,
			isLastHunk
		});
		this.#cells.fixedRow(column, `sep:${slotName}`, `${hunkSeparators}|${content}|${expandIndex}|${chunked}|${isFirstHunk}|${isLastHunk}`, () => ({
			gutter: separator(),
			content: readOnly(separator())
		}));
		hunkData.push({
			slotName,
			hunkIndex,
			lines: typeof collapsedLines === "number" ? collapsedLines : 0,
			lineCountKnown: typeof collapsedLines === "number",
			type,
			expandable: isExpandable ? {
				up: !isFirstHunk,
				down: !isLastHunk,
				chunked
			} : void 0
		});
		return true;
	}
	#pushLineRow(input, column, row) {
		this.#lineRows.set(row.key, row);
		this.#positions.set(row.key, column.specs.length);
		pushRow(column, this.#lineRow(input, row));
	}
	#lineRow(input, row) {
		const { model, rows } = input;
		const base = row.side === "additions" ? rows.additionRow(model, row.lineIndex) : rows.deletionRow(model, row.lineIndex);
		const ranges = row.marked ? lineDiffRangesFor(model, row.side, row.lineIndex, this.#ranges) : NO_RANGES;
		const content = this.#line(base, ranges, row, input);
		return {
			key: row.key,
			gutter: this.#cells.gutter(row.key, row.gutterLineType, row.lineNumber, row.lineIndexText, row.gutterProperties),
			content
		};
	}
	#line(base, ranges, row, { model }) {
		const { side, lineIndex, lineNumber, altLineNumber, contentProperties, lineIndexText } = row;
		let marked = base;
		if (ranges.length > 0) {
			const cached = this.#markedRows.get(base);
			if (cached != null && areRangesEqual(cached.ranges, ranges)) marked = cached.row;
			else {
				marked = markRow(base, ranges);
				this.#markedRows.set(base, {
					ranges,
					row: marked
				});
			}
		}
		const { lineCuts } = this;
		const shown = side === "additions" ? lineCuts.additionRow(marked, model, lineIndex, lineNumber, altLineNumber) : lineCuts.deletionRow(marked, model, lineIndex, lineNumber, altLineNumber);
		return this.#cells.line(shown, contentProperties, lineNumber, altLineNumber, lineIndexText, row.column === "unified" && side === "deletions");
	}
	#pushFileAnnotations(input, columns, pushAnnotationRow, countRow) {
		const { model, renderRange, deletionAnnotations, additionAnnotations } = input;
		if (!shouldRenderFileAnnotations(renderRange)) return;
		const { diff } = model;
		const names = (annotations) => annotations?.map((annotation) => input.annotationSlotName(annotation)) ?? [];
		const deletionNames = diff.type !== "new" ? names(getFileAnnotations(deletionAnnotations)) : [];
		const additionNames = diff.type !== "deleted" ? names(getFileAnnotations(additionAnnotations)) : [];
		if (deletionNames.length === 0 && additionNames.length === 0) return;
		const hunkIndex = -1;
		const lineIndex = -1;
		if (this.options.diffStyle === "unified") pushAnnotationRow(columns.unified, "file", {
			type: "annotation",
			hunkIndex,
			lineIndex,
			annotations: deletionNames.concat(additionNames)
		}, "context");
		else {
			pushAnnotationRow(columns.deletions, "file", {
				type: "annotation",
				hunkIndex,
				lineIndex,
				annotations: deletionNames
			}, "context");
			pushAnnotationRow(columns.additions, "file", {
				type: "annotation",
				hunkIndex,
				lineIndex,
				annotations: additionNames
			}, "context");
		}
		countRow();
	}
};
function bufferKey(column) {
	return `buf:${column.lastKey ?? "top"}`;
}
function injectedRowKey(row, anchor, index) {
	return row.id != null ? `inj:${row.id}` : `inj:${anchor}:${index}`;
}
function pushUnifiedInjectedRows(column, rows, anchor) {
	for (const [index, row] of rows.entries()) pushRow(column, {
		key: injectedRowKey(row, anchor, index),
		gutter: row.gutter,
		content: row.content
	});
	return rows.length;
}
function pushSplitInjectedRows(columns, rows, anchor, pendingBuffer, flushBuffer) {
	let added = 0;
	for (const [index, { deletion, addition }] of rows.entries()) {
		if (deletion == null && addition == null) continue;
		const missingSide = deletion != null && addition != null ? void 0 : deletion == null ? "deletions" : "additions";
		if (missingSide == null || pendingBuffer.side !== missingSide) flushBuffer();
		if (deletion != null) pushRow(columns.deletions, {
			key: injectedRowKey(deletion, anchor, index),
			gutter: deletion.gutter,
			content: deletion.content
		});
		if (addition != null) pushRow(columns.additions, {
			key: injectedRowKey(addition, anchor, index),
			gutter: addition.gutter,
			content: addition.content
		});
		if (missingSide != null) {
			pendingBuffer.side = missingSide;
			pendingBuffer.size += 1;
		}
		added++;
	}
	return added;
}
function getUnifiedAnnotationSpan(input, deletionLineNumber, additionLineNumber, hunkIndex, lineIndex) {
	const annotations = [];
	if (deletionLineNumber != null) for (const annotation of input.deletionAnnotations[deletionLineNumber] ?? []) annotations.push(input.annotationSlotName(annotation));
	if (additionLineNumber != null) for (const annotation of input.additionAnnotations[additionLineNumber] ?? []) annotations.push(input.annotationSlotName(annotation));
	return annotations.length > 0 ? {
		type: "annotation",
		hunkIndex,
		lineIndex,
		annotations
	} : void 0;
}
function getSplitAnnotationSpans(input, deletionLineNumber, additionLineNumber, hunkIndex, lineIndex) {
	const deletionSpan = {
		type: "annotation",
		hunkIndex,
		lineIndex,
		annotations: []
	};
	const additionSpan = {
		type: "annotation",
		hunkIndex,
		lineIndex,
		annotations: []
	};
	if (deletionLineNumber != null) for (const annotation of input.deletionAnnotations[deletionLineNumber] ?? []) deletionSpan.annotations.push(input.annotationSlotName(annotation));
	if (additionLineNumber != null) for (const annotation of input.additionAnnotations[additionLineNumber] ?? []) additionSpan.annotations.push(input.annotationSlotName(annotation));
	if (deletionSpan.annotations.length === 0 && additionSpan.annotations.length === 0) return;
	return {
		deletionSpan,
		additionSpan
	};
}
function areRangesEqual(a, b) {
	return a === b || a.length === b.length && a.every((range, index) => range[0] === b[index][0] && range[1] === b[index][1]);
}
// node_modules/@pierre/diffs/dist/utils/updateDiffHunks.js
/** Rebuilds all hunk metadata from the current deletion/addition line arrays. */
function recomputeDiffHunks(diff, parseDiffOptions) {
	const recomputed = parseDiffFromFile({
		name: diff.prevName ?? diff.name,
		contents: diff.deletionLines.join("")
	}, {
		name: diff.name,
		contents: diff.additionLines.join(""),
		lang: diff.lang
	}, parseDiffOptions);
	return {
		hunks: recomputed.hunks,
		splitLineCount: recomputed.splitLineCount,
		unifiedLineCount: recomputed.unifiedLineCount,
		additionLines: recomputed.additionLines,
		deletionLines: diff.deletionLines,
		additionCharacterCount: recomputed.additionCharacterCount,
		deletionCharacterCount: recomputed.deletionCharacterCount,
		type: recomputed.type
	};
}
function buildTopAlignedAdditionSentinel(lineCount, deletionContents) {
	const count = Math.max(lineCount, 1);
	let sentinel = Array.from({ length: count }, (_, index) => `${" ".repeat(index + 1)}\n`).join("");
	if (sentinel === deletionContents) sentinel = Array.from({ length: count }, (_, index) => `\u0000${" ".repeat(index)}\n`).join("");
	return sentinel;
}
function hasOnlyBlankAdditionContents(additionLines) {
	for (const line of additionLines) if (line.trim().length > 0) return false;
	return true;
}
function shouldTopAlignAdditionRecompute(diff, additionLines) {
	return additionLines.length > 0 && additionLines.length < diff.deletionLines.length && hasOnlyBlankAdditionContents(additionLines);
}
function recomputeTopAlignedAdditionDiff(diff, additionLines, additionCharacterCount, parseDiffOptions) {
	const deletionContents = diff.deletionLines.join("");
	const additionSentinel = buildTopAlignedAdditionSentinel(additionLines.length, deletionContents);
	const recomputed = parseDiffFromFile({
		name: diff.prevName ?? diff.name,
		contents: deletionContents
	}, {
		name: diff.name,
		contents: additionSentinel,
		lang: diff.lang
	}, parseDiffOptions);
	return {
		hunks: recomputed.hunks,
		splitLineCount: recomputed.splitLineCount,
		unifiedLineCount: recomputed.unifiedLineCount,
		additionLines,
		deletionLines: diff.deletionLines,
		additionCharacterCount,
		deletionCharacterCount: recomputed.deletionCharacterCount,
		type: recomputed.type
	};
}
function recomputeEmptyDocumentDiff(diff, parseDiffOptions) {
	return recomputeTopAlignedAdditionDiff(diff, [""], 0, parseDiffOptions);
}
/** Rebuilds diff hunks after an edit, top-aligning sparse addition sides when needed. */
function recomputeDiffHunksForEdit(diff, parseDiffOptions) {
	if (diff.additionLines.length === 0) return recomputeEmptyDocumentDiff(diff, parseDiffOptions);
	if (shouldTopAlignAdditionRecompute(diff, diff.additionLines)) return recomputeTopAlignedAdditionDiff(diff, diff.additionLines, diff.additionCharacterCount, parseDiffOptions);
	return recomputeDiffHunks(diff, parseDiffOptions);
}
function syncHunkNoEOFCRFromFullFile(diff, hunkIndex) {
	const hunk = diff.hunks[hunkIndex];
	if (hunk == null) return;
	hunk.noEOFCRAdditions = endsFileWithoutNewline(diff.additionLines, hunk.additionLineIndex, hunk.additionCount);
	hunk.noEOFCRDeletions = endsFileWithoutNewline(diff.deletionLines, hunk.deletionLineIndex, hunk.deletionCount);
}
function endsFileWithoutNewline(lines, start, count) {
	const last = lines.at(-1);
	return start >= 0 && start + count === lines.length && last != null && last !== "" && !last.endsWith("\n");
}
function offsetHunkContent(content, additionOffset, deletionOffset) {
	return {
		...content,
		additionLineIndex: content.additionLineIndex + additionOffset,
		deletionLineIndex: content.deletionLineIndex + deletionOffset
	};
}
function recomputeHunkRenderLineCounts(hunk) {
	let splitLineCount = 0;
	let unifiedLineCount = 0;
	for (const content of hunk.hunkContent) if (content.type === "context") {
		splitLineCount += content.lines;
		unifiedLineCount += content.lines;
	} else {
		splitLineCount += Math.max(content.additions, content.deletions);
		unifiedLineCount += content.additions + content.deletions;
	}
	hunk.splitLineCount = splitLineCount;
	hunk.unifiedLineCount = unifiedLineCount;
}
function recomputeDiffRenderLineCounts(diff) {
	let splitTotal = 0;
	let unifiedTotal = 0;
	let lastHunkAdditionEnd = 0;
	for (const hunk of diff.hunks) {
		hunk.collapsedBefore = Math.max(getHunkSideStartBoundary(hunk.additionStart, hunk.additionCount) - lastHunkAdditionEnd, 0);
		hunk.splitLineStart = splitTotal + hunk.collapsedBefore;
		hunk.unifiedLineStart = unifiedTotal + hunk.collapsedBefore;
		recomputeHunkRenderLineCounts(hunk);
		splitTotal += hunk.collapsedBefore + hunk.splitLineCount;
		unifiedTotal += hunk.collapsedBefore + hunk.unifiedLineCount;
		lastHunkAdditionEnd = getHunkSideEndBoundary(hunk.additionStart, hunk.additionCount);
	}
	if (diff.hunks.length > 0) {
		const lastHunk = diff.hunks[diff.hunks.length - 1];
		const collapsedAfter = Math.max(diff.additionLines.length - getHunkSideEndBoundary(lastHunk.additionStart, lastHunk.additionCount), 0);
		splitTotal += collapsedAfter;
		unifiedTotal += collapsedAfter;
	}
	diff.splitLineCount = splitTotal;
	diff.unifiedLineCount = unifiedTotal;
}
// node_modules/@pierre/diffs/dist/utils/editSessionHunks.js
var deletionLineSetCache = /* @__PURE__ */ new WeakMap();
/**
* Find the complete old/current divergence core. The old side is immutable
* during an edit session, so this result needs no prior-pass snapshot.
*/
function findDivergenceCore(deletionLines, additionLines) {
	const maxStart = Math.min(deletionLines.length, additionLines.length);
	let start = 0;
	while (start < maxStart && deletionLines[start] === additionLines[start]) start++;
	let deletionEnd = deletionLines.length;
	let additionEnd = additionLines.length;
	while (deletionEnd > start && additionEnd > start && deletionLines[deletionEnd - 1] === additionLines[additionEnd - 1]) {
		deletionEnd--;
		additionEnd--;
	}
	if (start === deletionEnd && start === additionEnd) return;
	return {
		start,
		deletionEnd,
		additionEnd
	};
}
/**
* Rebuild session regions from old/current lines and the previous change blocks.
* A full parse supplies changes, preserving existing blank positions while
* sliding new or edited blank changes up for the live editor. Previous line text
* distinguishes edits to an insertion from untouched blocks of the same size.
*/
function rebuildSessionHunks(diff, parseDiffOptions, getPreviousAdditionLine) {
	const previousHunks = diff.hunks;
	const plans = buildRegionPlans(previousHunks, parseSessionChangeBlocks(diff, parseDiffOptions, getPreviousAdditionLine), diff.deletionLines.length);
	diff.hunks = buildRegionHunks(diff, plans);
	diff.editSessionDirty = true;
	finalizeSessionHunks(diff);
	if (!hasRegionOrSplitLayoutChanged(previousHunks, diff.hunks)) return;
	return { regions: plans.map((plan) => plan.previousSpan) };
}
/**
* Keep a cheap content-only path when a same-line-count pass cannot alter the
* canonical blocks. Gap, ambiguous, or multi-region edits rebuild statelessly.
*/
function applySessionChangedLines(diff, changedAdditionLineIndexes, parseDiffOptions, previousAdditionLines) {
	const changedLines = new Set(changedAdditionLineIndexes);
	const lines = Array.from(changedLines).filter((line) => line >= 0 && line < diff.additionLines.length).sort((a, b) => a - b);
	if (lines.length === 0) return;
	const getPreviousAdditionLine = (index) => changedLines.has(index) ? previousAdditionLines?.get(index) : diff.additionLines[index];
	const { hunks } = diff;
	let regionIndex;
	let hunkIndex = 0;
	for (const line of lines) {
		while (hunkIndex < hunks.length) {
			const hunk = hunks[hunkIndex];
			if (line < getHunkAdditionStart(hunk) + hunk.additionCount) break;
			hunkIndex++;
		}
		const hunk = hunks[hunkIndex];
		const start = hunk == null ? void 0 : getHunkAdditionStart(hunk);
		if (start == null || line < start || regionIndex != null && regionIndex !== hunkIndex) return rebuildSessionHunks(diff, parseDiffOptions, getPreviousAdditionLine);
		regionIndex = hunkIndex;
	}
	if (regionIndex == null) return;
	if (canRetainCanonicalBlocks(diff, lines, regionIndex, previousAdditionLines, parseDiffOptions)) {
		diff.editSessionDirty = true;
		return;
	}
	return rebuildSessionHunks(diff, parseDiffOptions, getPreviousAdditionLine);
}
function canRetainCanonicalBlocks(diff, changedLines, regionIndex, previousAdditionLines, parseDiffOptions) {
	if (previousAdditionLines == null || parseDiffOptions?.ignoreWhitespace === true || parseDiffOptions?.stripTrailingCr === true) return false;
	const deletionLineSet = getDeletionLineSet(diff);
	const hunk = diff.hunks[regionIndex];
	if (hunk.hunkContent.some(isPureChange)) return false;
	for (const line of changedLines) {
		const previousLine = previousAdditionLines.get(line);
		const additionLine = diff.additionLines[line];
		if (previousLine == null || additionLine == null || deletionLineSet.has(previousLine) || deletionLineSet.has(additionLine)) return false;
		let insideBalancedChange = false;
		for (const content of hunk.hunkContent) if (content.type === "change" && content.additions === content.deletions && line >= content.additionLineIndex && line < content.additionLineIndex + content.additions) {
			insideBalancedChange = true;
			break;
		}
		if (!insideBalancedChange) return false;
	}
	return true;
}
function getDeletionLineSet(diff) {
	const { deletionLines } = diff;
	let set = deletionLineSetCache.get(deletionLines);
	if (set == null) {
		set = new Set(deletionLines);
		deletionLineSetCache.set(deletionLines, set);
	}
	return set;
}
function isPureChange(content) {
	return content?.type === "change" && (content.additions === 0 || content.deletions === 0);
}
/** Preserve expansion at the surviving outer edges of rebuilt old-side gaps. */
function remapExpandedHunksForRegionChange(expandedHunks, change) {
	const remapped = /* @__PURE__ */ new Map();
	const { regions } = change;
	for (let key = 0; key <= regions.length; key++) {
		const previous = regions[key - 1];
		const next = regions[key];
		const fromStartSource = key === 0 ? expandedHunks.get(0) : previous == null ? void 0 : expandedHunks.get(previous.lastIndex + 1);
		const fromEndSource = next == null ? void 0 : expandedHunks.get(next.firstIndex);
		const fromStart = fromStartSource?.fromStart ?? 0;
		const fromEnd = fromEndSource?.fromEnd ?? 0;
		if (fromStart > 0 || fromEnd > 0) remapped.set(key, {
			fromStart,
			fromEnd
		});
	}
	return remapped;
}
/** Snapshot the expanded gap-edge slices before the exit recompute. */
function captureExpansionAnchors(diff, expandedHunks, collapsedContextThreshold) {
	const anchors = [];
	if (diff.isPartial) return anchors;
	for (const [hunkIndex, hunk] of diff.hunks.entries()) {
		const region = getExpandedRegion({
			isPartial: diff.isPartial,
			rangeSize: hunk.collapsedBefore,
			expandedHunks,
			hunkIndex,
			collapsedContextThreshold
		});
		if (region.rangeSize <= collapsedContextThreshold) continue;
		const gapEnd = getHunkDeletionStart(hunk);
		const gapStart = gapEnd - region.rangeSize;
		if (region.fromStart > 0) anchors.push([gapStart, gapStart + region.fromStart]);
		if (region.fromEnd > 0) anchors.push([gapEnd - region.fromEnd, gapEnd]);
	}
	const trailingRegion = getTrailingExpandedRegion({
		fileDiff: diff,
		hunkIndex: diff.hunks.length - 1,
		expandedHunks,
		collapsedContextThreshold,
		errorPrefix: "captureExpansionAnchors"
	});
	if (trailingRegion != null && trailingRegion.fromStart > 0 && trailingRegion.rangeSize > collapsedContextThreshold) {
		const lastHunk = diff.hunks[diff.hunks.length - 1];
		const gapStart = getHunkDeletionStart(lastHunk) + lastHunk.deletionCount;
		anchors.push([gapStart, gapStart + trailingRegion.fromStart]);
	}
	return anchors;
}
/**
* Rebuild gap expansion state against the recomputed hunks: for each new
* gap, an anchor touching the gap's start edge restores `fromStart`, one
* touching its end edge restores `fromEnd`, and anchors for gaps that no
* longer exist drop.
*/
function rebuildExpansionFromAnchors(diff, anchors) {
	const rebuilt = /* @__PURE__ */ new Map();
	if (anchors.length === 0) return rebuilt;
	const applyGap = (key, gapStart, gapEnd) => {
		if (gapEnd <= gapStart) return;
		let fromStart = 0;
		let fromEnd = 0;
		for (const [start, end] of anchors) {
			if (end <= gapStart || start >= gapEnd) continue;
			if (start <= gapStart) fromStart = Math.max(fromStart, Math.min(end, gapEnd) - gapStart);
			if (end >= gapEnd) fromEnd = Math.max(fromEnd, gapEnd - Math.max(start, gapStart));
		}
		if (fromStart > 0 || fromEnd > 0) rebuilt.set(key, {
			fromStart,
			fromEnd
		});
	};
	for (const [hunkIndex, hunk] of diff.hunks.entries()) {
		const gapEnd = getHunkDeletionStart(hunk);
		applyGap(hunkIndex, gapEnd - Math.max(hunk.collapsedBefore, 0), gapEnd);
	}
	const lastHunk = diff.hunks[diff.hunks.length - 1];
	if (lastHunk != null && !diff.isPartial && diff.deletionLines.length > 0) applyGap(diff.hunks.length, getHunkDeletionStart(lastHunk) + lastHunk.deletionCount, diff.deletionLines.length);
	return rebuilt;
}
/**
* While editing, hunk updates keep a lightweight session-specific shape and
* mark the diff with `editSessionDirty`. Called at session end, this
* recomputes the hunks in full from the diff's current lines — the same
* hunks a non-session edit would have produced — and clears the flag.
* Returns true when a recompute ran.
*/
function finishEditSessionForDiff(diff, parseDiffOptions) {
	if (diff.editSessionDirty !== true) return false;
	delete diff.editSessionDirty;
	Object.assign(diff, diff.additionLines.length <= 1 && diff.additionLines.join("") === "" ? recomputeDiffHunks(diff, parseDiffOptions) : recomputeDiffHunksForEdit(diff, parseDiffOptions));
	return true;
}
function parseSessionChangeBlocks(diff, parseDiffOptions, getPreviousAdditionLine) {
	if (findDivergenceCore(diff.deletionLines, diff.additionLines) == null) return [];
	const parsed = parseDiffFromFile({
		name: diff.prevName ?? diff.name,
		contents: diff.deletionLines.join("")
	}, {
		name: diff.name,
		contents: diff.additionLines.join(""),
		lang: diff.lang
	}, parseDiffOptions);
	let previousBlocks;
	const resolveSlide = (block, maxSlide) => {
		previousBlocks ??= collectPureChangeBlocks(diff.hunks);
		for (let offset = 0; offset <= maxSlide; offset++) {
			const previous = previousBlocks.get(block.deletionLineIndex - offset);
			if (previous == null || previous.additions !== block.additions || previous.deletions !== block.deletions) continue;
			if (block.additions > 0 && getPreviousAdditionLine != null) {
				for (let line = 0; line < block.additions; line++) if (getPreviousAdditionLine(previous.additionLineIndex + line) !== parsed.additionLines[block.additionLineIndex + line]) return maxSlide;
			}
			return offset;
		}
		return maxSlide;
	};
	const blocks = [];
	let coveredAdditions = 0;
	let coveredDeletions = 0;
	for (const hunk of parsed.hunks) {
		slideBlankBoundaryBlocksUp(hunk, parsed, resolveSlide);
		const contextLines = hunk.additionCount > 0 ? hunk.additionLineIndex - coveredAdditions : hunk.deletionLineIndex - coveredDeletions;
		coveredAdditions += contextLines;
		coveredDeletions += contextLines;
		for (const content of hunk.hunkContent) {
			if (content.type === "context") {
				coveredAdditions += content.lines;
				coveredDeletions += content.lines;
				continue;
			}
			const block = offsetHunkContent(content, 0, 0);
			if (block.additions === 0) block.additionLineIndex = coveredAdditions;
			if (block.deletions === 0) block.deletionLineIndex = coveredDeletions;
			blocks.push(block);
			coveredAdditions += block.additions;
			coveredDeletions += block.deletions;
		}
	}
	return blocks;
}
function collectPureChangeBlocks(hunks) {
	const blocks = /* @__PURE__ */ new Map();
	for (const hunk of hunks) for (const content of hunk.hunkContent) if (content.type === "change" && (content.additions === 0 || content.deletions === 0)) blocks.set(content.deletionLineIndex, content);
	return blocks;
}
function buildRegionPlans(previousHunks, blocks, deletionLineCount) {
	const previousPlans = previousHunks.map((hunk, index) => {
		const deletionStart = getHunkDeletionStart(hunk);
		return {
			deletionStart,
			deletionEnd: deletionStart + hunk.deletionCount,
			blocks: [],
			previousSpan: {
				firstIndex: index,
				lastIndex: index
			}
		};
	});
	const plans = [];
	let previousIndex = 0;
	for (const block of blocks) {
		const blockStart = block.deletionLineIndex;
		const blockEnd = blockStart + block.deletions;
		while (previousIndex < previousPlans.length && previousPlans[previousIndex].deletionEnd < blockStart) {
			plans.push(previousPlans[previousIndex]);
			previousIndex++;
		}
		let plan = plans.length > 0 && blockTouchesRegion(blockStart, blockEnd, plans[plans.length - 1]) ? plans.pop() : void 0;
		while (previousIndex < previousPlans.length && previousPlans[previousIndex].deletionStart <= blockEnd) {
			plan = mergeRegionPlans(plan, previousPlans[previousIndex]);
			previousIndex++;
		}
		if (plan == null) {
			let deletionStart = blockStart;
			let deletionEnd = blockEnd;
			if ((block.deletions === 0 || block.additions === 0) && deletionLineCount > block.deletions) {
				const previousEnd = plans[plans.length - 1]?.deletionEnd ?? 0;
				const nextStart = previousPlans[previousIndex]?.deletionStart ?? deletionLineCount;
				if (blockStart > previousEnd) deletionStart--;
				else if (blockEnd < nextStart) deletionEnd++;
			}
			plan = {
				deletionStart,
				deletionEnd,
				blocks: [],
				previousSpan: void 0
			};
		}
		plan.deletionStart = Math.min(plan.deletionStart, blockStart);
		plan.deletionEnd = Math.max(plan.deletionEnd, blockEnd);
		plan.blocks.push(block);
		plans.push(plan);
	}
	while (previousIndex < previousPlans.length) {
		plans.push(previousPlans[previousIndex]);
		previousIndex++;
	}
	return plans;
}
function blockTouchesRegion(blockStart, blockEnd, region) {
	return blockStart <= region.deletionEnd && blockEnd >= region.deletionStart;
}
function mergeRegionPlans(target, source) {
	if (target == null) return source;
	target.deletionStart = Math.min(target.deletionStart, source.deletionStart);
	target.deletionEnd = Math.max(target.deletionEnd, source.deletionEnd);
	target.blocks.push(...source.blocks);
	if (source.previousSpan != null) {
		target.previousSpan ??= { ...source.previousSpan };
		target.previousSpan.firstIndex = Math.min(target.previousSpan.firstIndex, source.previousSpan.firstIndex);
		target.previousSpan.lastIndex = Math.max(target.previousSpan.lastIndex, source.previousSpan.lastIndex);
	}
	return target;
}
function buildRegionHunks(diff, plans) {
	const hunks = [];
	let deletionCursor = 0;
	let additionCursor = 0;
	for (const plan of plans) {
		const contextBefore = plan.deletionStart - deletionCursor;
		if (contextBefore < 0) throw new Error("buildRegionHunks: overlapping old-side regions");
		deletionCursor += contextBefore;
		additionCursor += contextBefore;
		const additionStart = additionCursor;
		const hunkContent = [];
		for (const canonicalBlock of plan.blocks) {
			const deletionContext = canonicalBlock.deletionLineIndex - deletionCursor;
			const additionContext = canonicalBlock.additionLineIndex - additionCursor;
			if (deletionContext < 0 || deletionContext !== additionContext) throw new Error("buildRegionHunks: canonical block context mismatch");
			pushContext(hunkContent, deletionContext, additionCursor, deletionCursor);
			deletionCursor += deletionContext;
			additionCursor += additionContext;
			hunkContent.push({ ...canonicalBlock });
			deletionCursor += canonicalBlock.deletions;
			additionCursor += canonicalBlock.additions;
		}
		const trailingContext = plan.deletionEnd - deletionCursor;
		if (trailingContext < 0) throw new Error("buildRegionHunks: block exceeds its old-side region");
		pushContext(hunkContent, trailingContext, additionCursor, deletionCursor);
		deletionCursor += trailingContext;
		additionCursor += trailingContext;
		hunks.push(createRegionHunk(diff, {
			additionStart,
			additionEnd: additionCursor,
			deletionStart: plan.deletionStart,
			deletionEnd: plan.deletionEnd
		}, hunkContent));
	}
	if (diff.deletionLines.length - deletionCursor !== diff.additionLines.length - additionCursor) throw new Error("buildRegionHunks: trailing context mismatch");
	return hunks;
}
function createRegionHunk(diff, bounds, hunkContent) {
	const additionCount = bounds.additionEnd - bounds.additionStart;
	const deletionCount = bounds.deletionEnd - bounds.deletionStart;
	let additionLines = 0;
	let deletionLines = 0;
	for (const content of hunkContent) if (content.type === "change") {
		additionLines += content.additions;
		deletionLines += content.deletions;
	}
	const hunk = {
		collapsedBefore: 0,
		additionStart: getUnifiedStart(bounds.additionStart, additionCount),
		additionCount,
		additionLines,
		additionLineIndex: getUnifiedLineIndex(bounds.additionStart, additionCount),
		deletionStart: getUnifiedStart(bounds.deletionStart, deletionCount),
		deletionCount,
		deletionLines,
		deletionLineIndex: getUnifiedLineIndex(bounds.deletionStart, deletionCount),
		hunkContent,
		hunkSpecs: `@@ -${getUnifiedStart(bounds.deletionStart, deletionCount)},${deletionCount} +${getUnifiedStart(bounds.additionStart, additionCount)},${additionCount} @@`,
		splitLineStart: 0,
		splitLineCount: 0,
		unifiedLineStart: 0,
		unifiedLineCount: 0,
		noEOFCRAdditions: false,
		noEOFCRDeletions: false
	};
	recomputeHunkRenderLineCounts(hunk);
	return hunk;
}
function pushContext(hunkContent, lines, additionLineIndex, deletionLineIndex) {
	if (lines > 0) hunkContent.push({
		type: "context",
		lines,
		additionLineIndex,
		deletionLineIndex
	});
}
function hasRegionOrSplitLayoutChanged(previous, next) {
	if (previous.length !== next.length) return true;
	for (let index = 0; index < previous.length; index++) {
		const previousHunk = previous[index];
		const nextHunk = next[index];
		if (getHunkDeletionStart(previousHunk) !== getHunkDeletionStart(nextHunk) || previousHunk.deletionCount !== nextHunk.deletionCount || getHunkAdditionStart(previousHunk) !== getHunkAdditionStart(nextHunk) || previousHunk.additionCount !== nextHunk.additionCount || previousHunk.splitLineCount !== nextHunk.splitLineCount || !haveSameSplitRowMapping(previousHunk, nextHunk)) return true;
	}
	return false;
}
function haveSameSplitRowMapping(previous, next) {
	const previousRows = iterateSplitRowMapping(previous);
	const nextRows = iterateSplitRowMapping(next);
	while (true) {
		const previousRow = previousRows.next();
		const nextRow = nextRows.next();
		if (previousRow.done === true || nextRow.done === true) return previousRow.done === nextRow.done;
		if (previousRow.value[0] !== nextRow.value[0] || previousRow.value[1] !== nextRow.value[1]) return false;
	}
}
function* iterateSplitRowMapping(hunk) {
	for (const content of hunk.hunkContent) {
		if (content.type === "context") {
			for (let offset = 0; offset < content.lines; offset++) yield [content.deletionLineIndex + offset, content.additionLineIndex + offset];
			continue;
		}
		const rowCount = Math.max(content.deletions, content.additions);
		for (let offset = 0; offset < rowCount; offset++) yield [offset < content.deletions ? content.deletionLineIndex + offset : void 0, offset < content.additions ? content.additionLineIndex + offset : void 0];
	}
}
function getHunkAdditionStart(hunk) {
	return getHunkSideStartBoundary(hunk.additionStart, hunk.additionCount);
}
function getHunkDeletionStart(hunk) {
	return getHunkSideStartBoundary(hunk.deletionStart, hunk.deletionCount);
}
function getUnifiedStart(lineIndex, count) {
	return count === 0 ? lineIndex : lineIndex + 1;
}
function getUnifiedLineIndex(lineIndex, count) {
	return count === 0 ? lineIndex - 1 : lineIndex;
}
function finalizeSessionHunks(diff) {
	recomputeDiffRenderLineCounts(diff);
	for (let index = 0; index < diff.hunks.length; index++) syncHunkNoEOFCRFromFullFile(diff, index);
}
// node_modules/@pierre/diffs/dist/model/DiffModel.js
/**
* The diff a component renders: the old lines, the new lines, and the hunks
* that pair them. A static model wraps a `FileDiffMetadata` and never changes
* it. A live model owns its diff for an edit session: `applyChange` keeps the
* new lines and hunks current as the editor's document changes, using the
* session rules (regions keep their old-side bounds, a reverted region stays
* as context until `finish`), and `LineMap` gives every document line a
* stable id.
*
* The diff's new lines are the document's lines without the empty line after
* a final line break, so they always have the shape a parse gives them. That
* line is still a document line with an id; it renders as an extra row with
* no text.
*/
var DiffModel = class DiffModel {
	/** A read-only model over a diff the caller owns. Nothing is copied. */
	static fromDiff(diff) {
		return new DiffModel(diff, void 0);
	}
	/**
	* A live model for editing `inputDiff`'s new file. The diff is a shallow
	* copy without a cache key; its arrays are shared with the input until an
	* edit replaces them, and the input is never written to.
	*/
	static startEditSession(inputDiff, options = {}) {
		const { document, snapshot, parseDiffOptions } = options;
		if (inputDiff.isPartial) throw new Error("DiffModel.startEditSession: the diff must not be partial");
		const inputContents = uniformLineEndings(inputDiff.additionLines.join(""));
		const documentContents = document == null ? void 0 : uniformLineEndings(document.contents);
		const restoresSnapshot = snapshot != null && canRestoreSnapshot(snapshot, inputDiff);
		if (snapshot != null && !restoresSnapshot) throw new Error("DiffModel.startEditSession: the retained session was diffed against a different old file");
		if (documentContents != null && documentContents !== inputContents && !restoresSnapshot) throw new Error("DiffModel.startEditSession: retained edits are missing their diff session state");
		const diff = { ...inputDiff };
		delete diff.cacheKey;
		if (inputContents !== inputDiff.additionLines.join("")) {
			diff.additionLines = splitFileContents$1(inputContents);
			diff.additionCharacterCount = inputContents.length;
			rebuildSessionHunks(diff, parseDiffOptions);
			diff.editSessionDirty = true;
		}
		const usesInputDocument = document == null || document.name === inputDiff.name && document.lang === inputDiff.lang && documentContents === inputContents;
		if (document != null && !usesInputDocument) {
			diff.name = document.name;
			diff.lang = document.lang;
		}
		if (restoresSnapshot && snapshot != null && documentContents != null) {
			diff.additionLines = splitFileContents$1(documentContents);
			diff.additionCharacterCount = documentContents.length;
			diff.type = snapshot.type;
			diff.hunks = snapshot.hunks;
			diff.editSessionDirty = true;
			recomputeDiffRenderLineCounts(diff);
		}
		const model = new DiffModel(diff, new LineMap(countLineBreaks(diff.additionLines.join("")) + 1));
		if (diff.additionLines.length === 0) {
			Object.assign(diff, recomputeEmptyDocumentDiff(diff, parseDiffOptions));
			diff.editSessionDirty = true;
		}
		return model;
	}
	diff;
	#lines;
	#sharedAdditionLines;
	#blockIndex;
	constructor(diff, lines) {
		this.diff = diff;
		this.#lines = lines;
		this.#sharedAdditionLines = diff.additionLines;
	}
	/** Whether this model follows an editor's document. */
	get live() {
		return this.#lines != null;
	}
	/**
	* The number of new-file lines: the editor document's while editing,
	* otherwise the diff's.
	*/
	get lineCount() {
		return this.#lines?.lineCount ?? this.diff.additionLines.length;
	}
	/** A stable id for a new-file line while editing; the index otherwise. */
	lineId(line) {
		return this.#lines?.idAt(line) ?? line;
	}
	/**
	* The text of a new-file line, with its line break. Empty for the line
	* after a final line break, which has no entry.
	*/
	lineText(line) {
		return this.diff.additionLines[line] ?? "";
	}
	/** The new-file line that has this id, or undefined once it was deleted. */
	lineOf(id) {
		return this.#lines?.lineOf(id) ?? (id < this.diff.additionLines.length ? id : void 0);
	}
	/** The hunk block containing a line, or undefined between hunks. */
	blockAt(side, lineIndex) {
		const { starts, ends, blocks } = this.#getBlockIndex()[side];
		let low = 0;
		let high = blocks.length;
		while (low < high) {
			const middle = low + high >>> 1;
			if (ends[middle] <= lineIndex) low = middle + 1;
			else high = middle;
		}
		return low < blocks.length && starts[low] <= lineIndex ? blocks[low] : void 0;
	}
	/**
	* The line on the other side that a changed line is paired with, by
	* position inside its change block, for word diff highlights. Undefined for
	* context and for unpaired lines.
	*/
	pairFor(side, lineIndex) {
		const block = this.blockAt(side, lineIndex);
		if (block?.type !== "change") return;
		const offset = lineIndex - (side === "deletions" ? block.deletionLineIndex : block.additionLineIndex);
		if (offset >= Math.min(block.deletions, block.additions)) return;
		const deletionIndex = block.deletionLineIndex + offset;
		const additionIndex = block.additionLineIndex + offset;
		const { deletionLines, additionLines } = this.diff;
		if (deletionLines[deletionIndex] == null || additionLines[additionIndex] == null) return;
		return side === "deletions" ? additionIndex : deletionIndex;
	}
	/**
	* The new-file line where editing continues from an old-file line number:
	* the same line for context, the block's first added line for a deleted
	* one, or the line after the block when it adds nothing (the line count
	* when the deletion ends the file). Undefined outside every hunk.
	*/
	editLineFor(deletionLineNumber) {
		for (const hunk of this.diff.hunks) {
			const offset = deletionLineNumber - hunk.deletionStart;
			if (offset < 0 || offset >= hunk.deletionCount) continue;
			const lineIndex = hunk.deletionLineIndex + offset;
			const block = this.blockAt("deletions", lineIndex);
			if (block == null) throw new Error(`DiffModel.editLineFor: old line ${deletionLineNumber} is inside a hunk but outside its blocks`);
			return block.type === "context" ? block.additionLineIndex + (lineIndex - block.deletionLineIndex) : block.additionLineIndex;
		}
	}
	/**
	* Brings the diff up to date with one change to the editor's document.
	* Same-line-count edits copy the changed lines in and keep the hunks when
	* the session rules allow; line-count edits reread the document and
	* rebuild the session regions.
	*/
	applyChange(change, document, session = {}) {
		const lines = this.#lines;
		if (lines == null) throw new Error("DiffModel.applyChange: the model is not live");
		const removedLineIds = lines.applyChange(change);
		const { diff } = this;
		const { parseDiffOptions } = session;
		let expandedHunks = session.expandedHunks ?? /* @__PURE__ */ new Map();
		const keepsLineCount = change.lineDelta === 0;
		const { hunks: previousHunks } = diff;
		let changedLines;
		let regionsChanged = false;
		if (keepsLineCount) {
			changedLines = [];
			const previousTexts = /* @__PURE__ */ new Map();
			const lineCount = diff.additionLines.length;
			for (const [line, text] of readChangedLines(document, change)) {
				const isFinalEmptyLine = line > 0 && line === document.lineCount - 1 && text === "";
				if (line < 0 || line > lineCount || line === lineCount && (isFinalEmptyLine || document.lineCount !== lineCount + 1)) continue;
				const previous = diff.additionLines[line] ?? "";
				if (!isFinalEmptyLine && previous === text) continue;
				if (diff.additionLines === this.#sharedAdditionLines) diff.additionLines = diff.additionLines.slice();
				if (isFinalEmptyLine) diff.additionLines.pop();
				else diff.additionLines[line] = text;
				diff.additionCharacterCount += text.length - previous.length;
				changedLines.push(line);
				previousTexts.set(line, previous);
			}
			if (changedLines.length > 0) {
				if (isEmptyDocument(diff)) {
					this.#applyRecompute(recomputeEmptyDocumentDiff(diff, parseDiffOptions));
					regionsChanged = true;
				} else if (shouldTopAlignAdditionRecompute(diff, diff.additionLines)) {
					this.#applyRecompute(recomputeTopAlignedAdditionDiff(diff, diff.additionLines, diff.additionCharacterCount, parseDiffOptions));
					regionsChanged = true;
				} else if (diff.additionLines.length !== lineCount) {
					const regionChange = rebuildSessionHunks(diff, parseDiffOptions, (index) => previousTexts.has(index) ? previousTexts.get(index) : diff.additionLines[index]);
					expandedHunks = remapExpansion(expandedHunks, regionChange);
					regionsChanged = regionChange != null;
				} else {
					const regionChange = applySessionChangedLines(diff, changedLines, parseDiffOptions, previousTexts);
					expandedHunks = remapExpansion(expandedHunks, regionChange);
					regionsChanged = regionChange != null;
				}
			}
		} else {
			const previousLines = diff.additionLines;
			const { lines: nextLines, characterCount } = readAllLines(document);
			if (nextLines.length > 1 && nextLines.at(-1) === "") nextLines.pop();
			diff.additionLines = nextLines;
			diff.additionCharacterCount = characterCount;
			if (isEmptyDocument(diff)) this.#applyRecompute(recomputeEmptyDocumentDiff(diff, parseDiffOptions));
			else if (shouldTopAlignAdditionRecompute(diff, nextLines)) this.#applyRecompute(recomputeTopAlignedAdditionDiff(diff, nextLines, characterCount, parseDiffOptions));
			else expandedHunks = remapExpansion(expandedHunks, rebuildSessionHunks(diff, parseDiffOptions, (index) => previousLines[index]));
			regionsChanged = true;
			changedLines = [];
			for (const [start, end] of change.changedLineRanges) {
				const last = Math.min(end, diff.additionLines.length - 1);
				for (let line = start; line <= last; line++) changedLines.push(line);
			}
		}
		this.#blockIndex = void 0;
		return {
			changedLines,
			hunksChanged: diff.hunks !== previousHunks,
			removedLineIds,
			lineDelta: change.lineDelta,
			regionsChanged,
			expandedHunks
		};
	}
	/** The id of every line, in line order. */
	lineIds() {
		return this.#lines?.ids() ?? Array.from({ length: this.lineCount }, (_, line) => line);
	}
	/** The state another session needs to resume this one's draft. */
	snapshot() {
		const { diff } = this;
		return {
			oldFile: diff.type !== "new" ? {
				name: diff.prevName ?? diff.name,
				lines: [...diff.deletionLines]
			} : null,
			type: diff.type,
			hunks: cloneHunks(diff.hunks)
		};
	}
	/** Whether an edit has changed the diff since the session started. */
	get hasChanges() {
		return this.diff.editSessionDirty === true;
	}
	/**
	* Ends the session: recomputes the hunks the way a plain diff of the final
	* text would, and keeps expansion at the gap edges that survive. Returns
	* whether a recompute ran, and the expansion to use from now on.
	*/
	finish(collapsedContextThreshold, session = {}) {
		const { diff } = this;
		const { parseDiffOptions } = session;
		const expandedHunks = session.expandedHunks ?? /* @__PURE__ */ new Map();
		if (diff.editSessionDirty !== true) return {
			changed: false,
			expandedHunks
		};
		const anchors = captureExpansionAnchors(diff, expandedHunks, collapsedContextThreshold);
		finishEditSessionForDiff(diff, parseDiffOptions);
		this.#blockIndex = void 0;
		return {
			changed: true,
			expandedHunks: rebuildExpansionFromAnchors(diff, anchors)
		};
	}
	#applyRecompute(update) {
		const { diff } = this;
		const sessionType = diff.type;
		Object.assign(diff, update);
		diff.type = sessionType;
		diff.editSessionDirty = true;
		this.#blockIndex = void 0;
	}
	#getBlockIndex() {
		const { hunks } = this.diff;
		if (this.#blockIndex?.hunks === hunks) return this.#blockIndex;
		const deletions = {
			starts: [],
			ends: [],
			blocks: []
		};
		const additions = {
			starts: [],
			ends: [],
			blocks: []
		};
		for (const hunk of hunks) for (const block of hunk.hunkContent) {
			const deletionCount = block.type === "context" ? block.lines : block.deletions;
			const additionCount = block.type === "context" ? block.lines : block.additions;
			if (deletionCount > 0) {
				deletions.starts.push(block.deletionLineIndex);
				deletions.ends.push(block.deletionLineIndex + deletionCount);
				deletions.blocks.push(block);
			}
			if (additionCount > 0) {
				additions.starts.push(block.additionLineIndex);
				additions.ends.push(block.additionLineIndex + additionCount);
				additions.blocks.push(block);
			}
		}
		return this.#blockIndex = {
			hunks,
			deletions,
			additions
		};
	}
};
function canRestoreSnapshot(snapshot, inputDiff) {
	const { oldFile } = snapshot;
	if (oldFile == null) return inputDiff.type === "new";
	return inputDiff.type !== "new" && oldFile.name === (inputDiff.prevName ?? inputDiff.name) && oldFile.lines.length === inputDiff.deletionLines.length && oldFile.lines.every((line, index) => line === inputDiff.deletionLines[index]);
}
function isEmptyDocument(diff) {
	return diff.additionLines.length <= 1 && diff.additionLines.join("") === "";
}
function remapExpansion(expandedHunks, change) {
	return change == null ? expandedHunks : remapExpandedHunksForRegionChange(expandedHunks, change);
}
// node_modules/@pierre/diffs/dist/utils/areDiffRenderOptionsEqual.js
function areDiffRenderOptionsEqual(optionsA, optionsB) {
	return areThemesEqual(optionsA.theme, optionsB.theme) && (optionsA.preferredDiffLib ?? "jsdiff") === (optionsB.preferredDiffLib ?? "jsdiff") && optionsA.useTokenTransformer === optionsB.useTokenTransformer && optionsA.tokenizeMaxLineLength === optionsB.tokenizeMaxLineLength && optionsA.lineDiffType === optionsB.lineDiffType && optionsA.maxLineDiffLength === optionsB.maxLineDiffLength;
}
// node_modules/@pierre/diffs/dist/utils/renderDiffWithHighlighter.js
var DEFAULT_PLAIN_TEXT_OPTIONS = { forcePlainText: false };
function renderDiffWithHighlighter(diff, highlighter, options, { forcePlainText, lazyLineAST = false, startingLine, totalLines, expandedHunks, collapsedContextThreshold = 1 } = DEFAULT_PLAIN_TEXT_OPTIONS) {
	if (forcePlainText) {
		startingLine ??= 0;
		totalLines ??= 1e400;
	} else {
		startingLine = 0;
		totalLines = 1e400;
	}
	const isWindowedHighlight = startingLine > 0 || totalLines < 1e400;
	lazyLineAST &&= !forcePlainText && !options.useTokenTransformer;
	const baseThemeType = typeof options.theme === "string" ? highlighter.getTheme(options.theme).type : void 0;
	const themeStyles = getHighlighterThemeStyles({
		theme: options.theme,
		highlighter
	});
	const code = {
		deletionLines: [],
		additionLines: []
	};
	const shouldGroupAll = !forcePlainText && !diff.isPartial;
	const expandedHunksForIteration = forcePlainText ? expandedHunks : void 0;
	const buckets = /* @__PURE__ */ new Map();
	function getBucketForHunk(hunkIndex) {
		const index = shouldGroupAll ? 0 : hunkIndex;
		const bucket = buckets.get(index) ?? createBucket();
		buckets.set(index, bucket);
		return bucket;
	}
	function appendContent(lineContent, lineIndex, segments, contentWrapper) {
		if (isWindowedHighlight) {
			let segment = segments.at(-1);
			if (segment == null || segment.targetIndex + segment.count !== lineIndex) {
				segment = {
					targetIndex: lineIndex,
					originalOffset: contentWrapper.length,
					count: 0
				};
				segments.push(segment);
			}
			segment.count++;
		}
		contentWrapper.push(lineContent);
	}
	const rows = new DiffRowCursor({
		diff,
		diffStyle: "both",
		startingLine,
		totalLines,
		expandedHunks: isWindowedHighlight ? expandedHunksForIteration : true,
		collapsedContextThreshold
	});
	while (rows.next()) {
		const { hunkIndex, type, splitLineIndex } = rows;
		const bucket = getBucketForHunk(hunkIndex);
		if (rows.hasDeletion) {
			const { deletionLineIndex, deletionLineNumber, deletionUnifiedLineIndex } = rows;
			appendContent(diff.deletionLines[deletionLineIndex], deletionLineIndex, bucket.deletionSegments, bucket.deletionContent);
			bucket.deletionInfo.push({
				type: type === "change" ? "change-deletion" : type,
				lineNumber: deletionLineNumber,
				altLineNumber: type === "change" ? void 0 : rows.additionLineNumber,
				lineIndex: `${deletionUnifiedLineIndex},${splitLineIndex}`
			});
		}
		if (rows.hasAddition) {
			const { additionLineIndex, additionLineNumber, additionUnifiedLineIndex } = rows;
			appendContent(diff.additionLines[additionLineIndex], additionLineIndex, bucket.additionSegments, bucket.additionContent);
			bucket.additionInfo.push({
				type: type === "change" ? "change-addition" : type,
				lineNumber: additionLineNumber,
				altLineNumber: type === "change" ? void 0 : rows.deletionLineNumber,
				lineIndex: `${additionUnifiedLineIndex},${splitLineIndex}`
			});
		}
	}
	for (const bucket of buckets.values()) {
		if (bucket.deletionContent.length === 0 && bucket.additionContent.length === 0) continue;
		const deletionFile = {
			name: diff.prevName ?? diff.name,
			contents: bucket.deletionContent.value
		};
		const additionFile = {
			name: diff.name,
			contents: bucket.additionContent.value
		};
		const { deletionLines, additionLines } = renderTwoFiles({
			deletionFile,
			deletionInfo: bucket.deletionInfo,
			additionFile,
			additionInfo: bucket.additionInfo,
			highlighter,
			options,
			languageOverride: forcePlainText ? "text" : diff.lang,
			lazyLineAST
		});
		if (shouldGroupAll) {
			code.deletionLines = deletionLines;
			code.additionLines = additionLines;
			continue;
		}
		for (const [target, lines, segments] of [[
			code.deletionLines,
			deletionLines,
			bucket.deletionSegments
		], [
			code.additionLines,
			additionLines,
			bucket.additionSegments
		]]) if (segments.length > 0) for (const segment of segments) for (let index = 0; index < segment.count; index++) target[segment.targetIndex + index] = lines[segment.originalOffset + index];
		else if (lazyLineAST) {
			const offset = target.length;
			for (let index = 0; index < lines.length; index++) setDeferredArrayItem(target, offset + index, () => lines[index]);
		} else appendItems(target, lines);
	}
	return {
		code,
		themeStyles,
		baseThemeType
	};
}
function createBucket() {
	return {
		deletionContent: {
			push(value) {
				this.value += value;
				this.length++;
			},
			value: "",
			length: 0
		},
		additionContent: {
			push(value) {
				this.value += value;
				this.length++;
			},
			value: "",
			length: 0
		},
		deletionInfo: [],
		additionInfo: [],
		deletionSegments: [],
		additionSegments: []
	};
}
function renderTwoFiles({ lazyLineAST, deletionFile, additionFile, deletionInfo, additionInfo, highlighter, languageOverride, options: { theme, useTokenTransformer, tokenizeMaxLineLength } }) {
	const renderFile = (file, lineInfo) => {
		if (file.contents === "") return [];
		return renderTokenLines(highlighter.codeToTokens(cleanLastNewline(file.contents), getTokenOptions(languageOverride ?? getFiletypeFromFileName(file.name), theme, tokenizeMaxLineLength)).tokens, {
			state: { lineInfo },
			useTokenTransformer,
			lazyLineAST,
			cacheHtmlStyles: highlighter.name === "highlights"
		});
	};
	return {
		deletionLines: renderFile(deletionFile, deletionInfo),
		additionLines: renderFile(additionFile, additionInfo)
	};
}
// node_modules/@pierre/diffs/dist/utils/isDiffPlainText.js
function isDiffPlainText(diff) {
	const computedLang = diff.lang ?? getFiletypeFromFileName(diff.name);
	const computedPreviousLang = diff.lang ?? (diff.prevName != null ? getFiletypeFromFileName(diff.prevName) : "text");
	return computedLang === "text" && computedPreviousLang === "text";
}
// node_modules/@pierre/diffs/dist/renderers/DiffHunksRenderer.js
var instanceId$1 = -1;
var DiffHunksRenderer = class {
	options;
	annotationSlotName;
	onRenderUpdate;
	workerManager;
	__id = `diff-hunks-renderer:${++instanceId$1}`;
	diff;
	lineCuts = new LineCuts();
	expandedHunks = /* @__PURE__ */ new Map();
	annotationList = [];
	deletionAnnotations = {};
	additionAnnotations = {};
	computedLangs = ["text"];
	renderCache;
	pendingHighlightResult;
	layout;
	rowSource;
	model;
	editSessionActive = false;
	localHighlight;
	constructor(options = { theme: DEFAULT_THEMES }, annotationSlotName = getLineAnnotationName, onRenderUpdate, workerManager) {
		this.options = options;
		this.annotationSlotName = annotationSlotName;
		this.onRenderUpdate = onRenderUpdate;
		this.workerManager = workerManager;
	}
	cleanUp() {
		this.endEditSession();
		this.recycle();
		this.lineCuts.clear();
		this.expandedHunks.clear();
		this.workerManager = void 0;
		this.onRenderUpdate = void 0;
	}
	recycle() {
		this.localHighlight?.cancel();
		this.diff = void 0;
		if (this.editSessionActive) {
			this.workerManager?.cancelLocalThemeRender(this);
			if (this.renderCache != null) this.renderCache.renderRange = void 0;
			this.pendingHighlightResult = void 0;
		} else this.clearRenderCache();
		this.annotationList = [];
		this.additionAnnotations = {};
		this.deletionAnnotations = {};
		this.workerManager?.cleanUpTasks(this);
	}
	/**
	* Starts editing `inputDiff`'s new file and returns the diff being edited,
	* a copy that edits change in place. Rows come from the input diff's
	* highlighted rows while a line is unchanged, and from the editor's tokens
	* once it has sent some.
	*/
	startEditSession(inputDiff, options = {}) {
		const model = DiffModel.startEditSession(inputDiff, {
			...options,
			parseDiffOptions: this.options.parseDiffOptions
		});
		const { rowSource } = this;
		const renderCache = this.promoteReadyResult(inputDiff) ?? this.renderCache;
		this.editSessionActive = true;
		this.model = model;
		this.diff = model.diff;
		this.pendingHighlightResult = void 0;
		const { options: renderOptions } = this.getRenderOptions(model.diff);
		if (renderCache?.result != null && renderCache.highlighted && model.diff.additionLines === inputDiff.additionLines && areDiffTargetsEqual(renderCache.diff, inputDiff) && areDiffRenderOptionsEqual(renderCache.options, renderOptions)) {
			const { result } = renderCache;
			const lines = {
				ids: model.lineIds(),
				texts: model.diff.additionLines.slice()
			};
			this.renderCache = {
				diff: model.diff,
				options: renderOptions,
				highlighted: true,
				result,
				renderRange: renderCache.renderRange,
				lines
			};
			if (rowSource != null && rowSource.result === result) {
				rowSource.source.setHighlightRows({
					deletionRows: result.code.deletionLines,
					additionRows: result.code.additionLines,
					additionLines: lines.texts,
					lineIds: lines.ids
				});
				this.layout?.invalidateLines();
				rowSource.model = model;
			} else this.rowSource = void 0;
		} else {
			if (renderCache != null && renderCache.options.useTokenTransformer !== true) reportEditWithoutTokenTransformer(model.diff.name);
			this.renderCache = void 0;
			this.rowSource = void 0;
		}
		return model.diff;
	}
	promoteReadyResult(diff) {
		const { options } = this.getRenderOptions(diff);
		const ready = this.getReadyRenderResult(diff, options);
		return ready != null ? {
			...ready,
			diff,
			renderRange: void 0
		} : void 0;
	}
	/**
	* Applies one change of the editor's document to the diff being edited,
	* with the tokens the editor produced for it. Returns what changed besides
	* the text: the line delta and whether collapsed regions moved.
	*/
	applyChange(change, document, tokens) {
		const model = this.requireSession();
		const result = model.applyChange(change, document, {
			parseDiffOptions: this.options.parseDiffOptions,
			expandedHunks: this.expandedHunks
		});
		this.expandedHunks = result.expandedHunks;
		if (result.removedLineIds.length > 0) {
			this.editSessionRows(model).source.forgetLines(result.removedLineIds);
			this.layout?.forgetLines(result.removedLineIds);
		}
		if (result.lineDelta !== 0 || result.removedLineIds.length > 0 || result.regionsChanged || result.hunksChanged) this.layout?.invalidateLines();
		else this.layout?.markLines(result.changedLines);
		if (tokens != null) this.setTokens(tokens);
		return result;
	}
	/**
	* Stores tokens the editor produced in the background. Returns the lines
	* whose rows changed.
	*/
	setTokens(tokens) {
		const model = this.requireSession();
		const rows = this.editSessionRows(model).source;
		const changed = [];
		for (const [line, lineTokens] of tokens) if (rows.setTokens(model.lineId(line), lineTokens)) changed.push(line);
		this.layout?.markLines(changed);
		return changed;
	}
	/** The key of the row showing a line of the editor's document. */
	lineKey(line) {
		const model = this.requireSession();
		return line >= 0 && line < model.lineCount ? `a${model.lineId(line)}` : void 0;
	}
	/** The document line a row key shows, or undefined for other rows. */
	lineOfKey(key) {
		const model = this.requireSession();
		return key.startsWith("a") ? model.lineOf(Number(key.slice(1))) : void 0;
	}
	/**
	* The document line where editing continues from an old-file line number
	* (a read-only row's `data-line`), or undefined outside every hunk.
	*/
	editLineFor(deletionLineNumber) {
		return this.requireSession().editLineFor(deletionLineNumber);
	}
	/**
	* Called when the editor detaches. Recomputes the hunks as a fresh diff of
	* the final text would, keeping context the user expanded, then leaves
	* edit mode. The rows stay until another diff renders. Returns whether the
	* hunks changed.
	*/
	endEditSession() {
		const model = this.editSessionActive ? this.model : void 0;
		let changed = false;
		if (model != null) {
			const { collapsedContextThreshold } = this.getOptionsWithDefaults();
			const finished = model.finish(collapsedContextThreshold, {
				parseDiffOptions: this.options.parseDiffOptions,
				expandedHunks: this.expandedHunks
			});
			changed = finished.changed;
			this.expandedHunks = finished.expandedHunks;
		}
		this.editSessionActive = false;
		this.pendingHighlightResult = void 0;
		if (this.diff == null) this.clearRenderCache();
		return changed;
	}
	requireSession() {
		const { model } = this;
		if (!this.editSessionActive || model == null || !model.live) throw new Error("DiffHunksRenderer: no edit session is active");
		return model;
	}
	editSessionRows(model) {
		const { rowSource } = this;
		if (rowSource != null && rowSource.model === model) return rowSource;
		const source = new RowSource({
			deletionRows: [],
			additionRows: [],
			additionLines: [],
			lineIds: []
		});
		return this.rowSource = {
			result: {
				code: {
					additionLines: [],
					deletionLines: []
				},
				themeStyles: "",
				baseThemeType: void 0
			},
			source,
			model
		};
	}
	/**
	* Whether the rows on screen are ones the editor can update in place: laid
	* out from a highlighted result that carries the token spans it reads.
	*/
	editorRenderReady() {
		const { renderCache, rowSource } = this;
		return renderCache?.options.useTokenTransformer === true && renderCache.highlighted && renderCache.result != null && rowSource?.result === renderCache.result;
	}
	includesTrailingNewline() {
		return this.editSessionActive;
	}
	hasTrailingNewlineRow(diff) {
		return this.includesTrailingNewline() && endsWithNewline(diff, "additions");
	}
	showsNoNewlineMarkers() {
		return !this.editSessionActive;
	}
	/**
	* Re-highlights the current diff in the background and stages the fresh
	* result for the next render. Needed after an edit session's exit recompute:
	* session passes plain-fill shifted lines in the cached result, and the
	* recompute mutates the keyless session diff in place, so object identity
	* alone would otherwise treat the stale highlight as current forever. The
	* current result — content-correct, mostly highlighted — keeps rendering
	* until the fresh one is promoted, so no interim paint drops highlighting.
	*/
	refreshHighlightedResult() {
		const { diff, renderCache, workerManager } = this;
		if (diff == null || renderCache == null || !areDiffTargetsEqual(renderCache.diff, diff) || isDiffPlainText(diff) || isDiffMassive(diff, this.getTokenizeMaxLength())) return Promise.resolve();
		if (!this.editSessionActive && workerManager?.isWorkingPool() === true && diff.cacheKey != null) {
			workerManager.evictDiffFromCache(diff.cacheKey);
			return workerManager.primeDiffHighlightCache(diff).then(() => {
				this.applyRefreshedResult(diff, workerManager.getDiffResultCache(diff));
			}).catch((error) => {
				if (!isHandledWorkerPoolError(error)) this.onHighlightError(error);
			});
		}
		return this.asyncHighlight(diff).then((fresh) => this.applyRefreshedResult(diff, fresh)).catch((error) => this.onHighlightError(error));
	}
	applyRefreshedResult(diff, fresh) {
		const { diff: currentDiff, renderCache } = this;
		if (fresh == null || currentDiff == null || renderCache == null || !areDiffTargetsEqual(currentDiff, diff) || !areDiffTargetsEqual(renderCache.diff, diff) || this.editSessionActive) return;
		const { options } = this.getRenderOptions(currentDiff);
		if (!areDiffRenderOptionsEqual(options, fresh.options)) return;
		this.pendingHighlightResult = {
			diff: currentDiff,
			options: fresh.options,
			highlighted: true,
			result: fresh.result
		};
		this.onRenderUpdate?.();
	}
	get diffCache() {
		return this.renderCache?.diff ?? this.diff;
	}
	waitForLocalTheme(langs = []) {
		const { workerManager, onRenderUpdate, diff } = this;
		if (onRenderUpdate == null) return false;
		if (workerManager != null) return workerManager.renderWhenLocalThemeLoads(this, onRenderUpdate, langs);
		if (langs.length === 0 || this.renderCache?.hydrated === true) return false;
		const { theme } = this.options;
		this.localHighlight ??= new LocalHighlight();
		this.localHighlight.start(getHighlighterOptions(langs, this.options), this, () => !this.editSessionActive && areDiffTargetsEqual(this.diff, diff) && areThemesEqual(this.options.theme, theme));
		return true;
	}
	clearRenderCache() {
		this.localHighlight?.cancel();
		this.workerManager?.cancelLocalThemeRender(this);
		this.renderCache = void 0;
		this.pendingHighlightResult = void 0;
		this.layout = void 0;
		if (this.editSessionActive) this.rowSource?.source.forgetTokens();
		else {
			this.rowSource = void 0;
			this.model = void 0;
		}
	}
	expandLine(target) {
		this.lineCuts.expand(target);
		this.layout?.invalidateLines();
	}
	setOptions(options) {
		this.options = options;
	}
	mergeOptions(options) {
		this.options = {
			...this.options,
			...options
		};
	}
	expandHunk(index, direction, expansionLineCount = this.getOptionsWithDefaults().expansionLineCount) {
		this.expandedHunks.set(index, growExpandedRegion(this.expandedHunks.get(index), direction, expansionLineCount));
		this.handleExpansionChange();
	}
	handleExpansionChange() {
		if (this.diff?.isPartial === true) return;
		if (this.renderCache?.highlighted !== true) this.clearRenderCache();
		this.layout?.invalidateLines();
	}
	getExpandedHunk(hunkIndex) {
		return this.expandedHunks.get(hunkIndex) ?? DEFAULT_EXPANDED_REGION;
	}
	getExpandedHunksMap() {
		return this.expandedHunks;
	}
	/** Replace the whole expansion state, such as with a pending one. */
	setExpandedHunksMap(expandedHunks) {
		this.expandedHunks = expandedHunks;
		this.handleExpansionChange();
	}
	setLineAnnotations(lineAnnotations) {
		const { annotationList } = this;
		if (lineAnnotations === annotationList || lineAnnotations.length === 0 && annotationList.length === 0) return;
		this.annotationList = lineAnnotations;
		this.additionAnnotations = {};
		this.deletionAnnotations = {};
		for (const annotation of lineAnnotations) {
			const map = (() => {
				switch (annotation.side) {
					case "deletions": return this.deletionAnnotations;
					case "additions": return this.additionAnnotations;
				}
			})();
			const arr = map[annotation.lineNumber] ?? [];
			map[annotation.lineNumber] = arr;
			arr.push(annotation);
		}
	}
	getUnifiedLineDecoration({ lineType }) {
		return {
			gutterLineType: lineType,
			contentProperties: { "data-line-type": lineType }
		};
	}
	getSplitLineDecoration({ side, type }) {
		const lineType = type === "change" ? side === "deletions" ? "change-deletion" : "change-addition" : type;
		return {
			gutterLineType: lineType,
			contentProperties: { "data-line-type": lineType }
		};
	}
	createAnnotationElement(span) {
		return createAnnotationElement(span);
	}
	getOptionsWithDefaults() {
		const { diffIndicators = "bars", diffStyle = "split", disableBackground = false, disableFileHeader = false, disableLineNumbers = false, disableVirtualizationBuffers = false, collapsed = false, expandUnchanged = false, collapsedContextThreshold = 1, expansionLineCount = 100, hunkSeparators = "line-info", lineDiffType = "word-alt", maxLineDiffLength = 1e3, overflow = "scroll", stickyHeader = false, theme = DEFAULT_THEMES, headerRenderMode = "default", tokenizeMaxLineLength = 1e3, tokenizeMaxLength = DEFAULT_TOKENIZE_MAX_LENGTH, useTokenTransformer = false, useCSSClasses = false } = this.options;
		return {
			diffIndicators,
			diffStyle,
			disableBackground,
			disableFileHeader,
			disableLineNumbers,
			disableVirtualizationBuffers,
			collapsed,
			expandUnchanged,
			collapsedContextThreshold,
			expansionLineCount,
			hunkSeparators,
			lineDiffType,
			maxLineDiffLength,
			overflow,
			stickyHeader,
			theme: this.workerManager?.getDiffRenderOptions().theme ?? theme,
			headerRenderMode,
			tokenizeMaxLineLength,
			tokenizeMaxLength,
			useTokenTransformer,
			useCSSClasses
		};
	}
	initializeHighlighter(langs = this.computedLangs) {
		return getSharedHighlighter(getHighlighterOptions(langs, {
			theme: this.getLocalHighlightTheme(),
			preferredHighlighter: resolvePreferredHighlighter(this.workerManager, this.options)
		}));
	}
	hydrate(diff) {
		if (diff == null) return;
		this.diff = diff;
		const { options } = this.getRenderOptions(diff);
		const massiveDiff = isDiffMassive(diff, this.getTokenizeMaxLength());
		let cache = this.workerManager?.getDiffResultCache(diff);
		if (cache != null && !areDiffRenderOptionsEqual(options, cache.options)) cache = void 0;
		this.renderCache ??= {
			diff,
			hydrated: true,
			highlighted: !massiveDiff && !isDiffPlainText(diff),
			options,
			result: massiveDiff ? void 0 : cache?.result,
			renderRange: void 0
		};
		const workerManager = this.getHighlightWorkerManager(diff);
		if (workerManager != null) {
			if (this.renderCache.result == null && !massiveDiff) workerManager.highlightDiffAST(this, this.diff);
		} else if (this.options.deferHydrationHighlight !== true && getHighlighterIfLoaded({ theme: this.getLocalHighlightTheme() }) == null) {
			this.computedLangs = getDiffLanguages(diff);
			this.initializeHighlighter().catch((error) => {
				if (!(error instanceof HighlighterDisposedError)) this.onHighlightError(error);
			});
		}
	}
	/**
	* Whether a session started now would throw away a pool highlight that is
	* still on its way: the pool highlights `diff` with the token spans the
	* editor reads, and that result is neither rendered nor ready to render.
	* The pool task is joined through the diff's cache key, so a diff without
	* one is never waited on, and neither is one the pool already refused: a
	* session highlights that diff locally, as a read-only render of it stays
	* plain.
	*/
	awaitsPoolHighlight(diff) {
		const workerManager = this.getHighlightWorkerManager(diff);
		if (workerManager == null || diff.cacheKey == null || workerManager.didHighlightFail(diff)) return false;
		const options = workerManager.getDiffRenderOptions();
		return options.useTokenTransformer === true && (diff.additionLines.length > 0 || diff.deletionLines.length > 0) && !isDiffPlainText(diff) && !isDiffMassive(diff, this.getTokenizeMaxLength()) && !this.hasHighlightedRenderCache(diff, options) && this.getReadyRenderResult(diff, options) == null;
	}
	getHighlightWorkerManager(diff) {
		const { editSessionActive, workerManager } = this;
		return !editSessionActive && workerManager?.isWorkingPool() === true && !workerManager.shouldHighlightOnMainThread(diff) ? workerManager : void 0;
	}
	cacheHighlightResult(diff, renderResult) {
		const { editSessionActive, workerManager } = this;
		if (!editSessionActive && workerManager?.isWorkingPool() === true) workerManager.setDiffResultCache(diff.cacheKey, renderResult);
	}
	getLocalHighlightTheme() {
		return this.workerManager?.getDiffRenderOptions().theme ?? this.options.theme ?? DEFAULT_THEMES;
	}
	getLineCutLength(options = this.options) {
		if (this.editSessionActive) return 1e400;
		const { tokenizeMaxLineLength = 1e3 } = this.getEffectiveCodeOptions(options);
		return tokenizeMaxLineLength > 0 ? tokenizeMaxLineLength : 1e400;
	}
	getEffectiveCodeOptions(options = this.options) {
		const poolOptions = this.workerManager?.getDiffRenderOptions();
		return {
			theme: poolOptions?.theme ?? this.options.theme ?? DEFAULT_THEMES,
			tokenizeMaxLineLength: poolOptions?.tokenizeMaxLineLength ?? options.tokenizeMaxLineLength
		};
	}
	getRenderOptions(diff) {
		const options = (() => {
			if (this.workerManager != null) {
				const poolOptions = this.workerManager.getDiffRenderOptions();
				if (this.editSessionActive && poolOptions.useTokenTransformer !== true) return {
					...poolOptions,
					useTokenTransformer: true
				};
				return poolOptions;
			}
			const { theme, tokenizeMaxLineLength, lineDiffType, maxLineDiffLength } = this.getOptionsWithDefaults();
			return {
				theme,
				useTokenTransformer: this.editSessionActive || this.options.useTokenTransformer === true,
				tokenizeMaxLineLength,
				lineDiffType,
				preferredDiffLib: this.options.parseDiffOptions?.preferredDiffLib,
				maxLineDiffLength
			};
		})();
		this.getOptionsWithDefaults();
		const { renderCache } = this;
		if (renderCache?.result == null) return {
			options,
			forceHighlight: true
		};
		if (!areDiffTargetsEqual(diff, renderCache.diff) || !areDiffRenderOptionsEqual(options, renderCache.options)) return {
			options,
			forceHighlight: true
		};
		return {
			options,
			forceHighlight: false
		};
	}
	/**
	* Returns the diff that the next synchronous render can commit without
	* changing the renderer's current diff or render cache. Components use this
	* to prepare state that must match the following DOM render.
	*/
	getDiffForNextRender(diff) {
		const { options } = this.getRenderOptions(diff);
		if (this.getReadyRenderResult(diff, options) != null) return diff;
		if (this.renderCache == null) return diff;
		if (areDiffTargetsEqual(this.renderCache.diff, diff)) return this.renderCache.diff;
		const forcePlainText = !(diff.additionLines.length > 0 || diff.deletionLines.length > 0) || isDiffPlainText(diff) || isDiffMassive(diff, this.getTokenizeMaxLength());
		return this.canRenderDiff(diff, options, forcePlainText) ? diff : this.renderCache.diff;
	}
	canRenderDiff(diff, options, forcePlainText) {
		const { renderCache } = this;
		if (renderCache == null || areDiffTargetsEqual(renderCache.diff, diff)) return true;
		if (forcePlainText) return renderCache.result == null && renderCache.hydrated !== true || this.workerManager?.isWorkingPool() === true && !this.workerManager.shouldHighlightOnMainThread(diff) || getHighlighterIfLoaded({ theme: options.theme }) != null;
		if (renderCache.result == null && renderCache.hydrated !== true) return true;
		if (this.getHighlightWorkerManager(diff) != null) return !renderCache.highlighted;
		return getHighlighterIfLoaded({ theme: options.theme }) != null;
	}
	renderCollapsed(diff) {
		this.localHighlight?.cancel();
		this.workerManager?.cancelLocalThemeRender(this);
		this.diff = diff;
		const { renderCache } = this;
		if (renderCache != null && (!areDiffTargetsEqual(renderCache.diff, diff) || renderCache.hydrated === true && renderCache.result == null)) this.clearRenderCache();
		const theme = this.getLocalHighlightTheme();
		const highlighter = getHighlighterIfLoaded({ theme });
		if (highlighter == null) {
			this.initializeHighlighter(["text"]).then(() => this.onRenderUpdate?.()).catch((error) => {
				if (!(error instanceof HighlighterDisposedError)) this.onHighlightError(error);
			});
			return;
		}
		const { disableFileHeader = false } = this.options;
		return {
			headerElement: disableFileHeader ? void 0 : this.renderHeader(diff),
			themeStyles: getHighlighterThemeStyles({
				theme,
				highlighter
			}),
			baseThemeType: typeof theme === "string" ? highlighter.getTheme(theme).type : void 0
		};
	}
	renderDiff(diff = this.diff, renderRange = DEFAULT_RENDER_RANGE) {
		this.diff = diff;
		if (diff == null) {
			this.pendingHighlightResult = void 0;
			return;
		}
		const { expandUnchanged, collapsedContextThreshold } = this.getOptionsWithDefaults();
		let { options, forceHighlight } = this.getRenderOptions(diff);
		const readyResult = this.getReadyRenderResult(diff, options);
		this.pendingHighlightResult = void 0;
		if (readyResult != null) {
			this.renderCache = {
				...readyResult,
				diff,
				renderRange: void 0,
				lines: this.lineSnapshot(diff)
			};
			forceHighlight = false;
		}
		this.renderCache ??= {
			diff,
			highlighted: false,
			options,
			result: void 0,
			renderRange: void 0
		};
		const hasContent = diff.additionLines.length > 0 || diff.deletionLines.length > 0;
		const forcePlainText = !hasContent || isDiffPlainText(diff) || isDiffMassive(diff, this.getTokenizeMaxLength());
		const canRenderDiff = this.canRenderDiff(diff, options, forcePlainText);
		const newContent = !areDiffTargetsEqual(diff, this.renderCache.diff);
		const newRenderRange = !areRenderRangesEqual(this.renderCache.renderRange, renderRange);
		const workerManager = this.getHighlightWorkerManager(diff);
		if (workerManager != null) {
			const preserveHydratedContent = this.renderCache.result == null && this.renderCache.highlighted && !forcePlainText && !newContent && isDefaultRenderRange(renderRange);
			if (canRenderDiff && !preserveHydratedContent && (forcePlainText || this.renderCache.result == null || !this.renderCache.highlighted && (newContent || newRenderRange))) {
				this.renderCache.diff = diff;
				this.renderCache.options = options;
				this.renderCache.highlighted = false;
				if (this.renderCache.result == null || newContent || newRenderRange || forceHighlight) {
					const windowResult = workerManager.getPlainDiffAST(diff, renderRange.startingLine, renderRange.totalLines, isDefaultRenderRange(renderRange) ? true : expandUnchanged ? true : this.expandedHunks, collapsedContextThreshold);
					if (windowResult == null) this.waitForLocalTheme();
					const { result: currentResult } = this.renderCache;
					const nextResult = currentResult != null && windowResult != null && !newContent && !forceHighlight ? addPlainRows(currentResult, windowResult) : windowResult;
					if (nextResult !== currentResult) this.renderCache.lines = this.lineSnapshot(diff);
					this.renderCache.result = nextResult;
				}
				this.renderCache.renderRange = renderRange;
			}
			if (!forcePlainText && hasContent && (!this.renderCache.highlighted || forceHighlight)) workerManager.highlightDiffAST(this, diff);
		} else {
			this.computedLangs = getDiffLanguages(diff);
			const highlighter = getHighlighterIfLoaded();
			const hasThemes = highlighter != null && areThemesAttached(options.theme, highlighter);
			const hasLangs = highlighter != null && areLanguagesAttached(this.computedLangs, highlighter);
			const canHighlight = !forcePlainText && hasLangs;
			const lazyLineAST = Number.isFinite(renderRange.totalLines);
			if (canRenderDiff && highlighter != null && hasThemes && (forceHighlight || !this.renderCache.highlighted && canHighlight || this.renderCache.result == null)) {
				const { result, options } = this.renderDiffWithHighlighter(diff, highlighter, forcePlainText || !hasLangs, lazyLineAST);
				this.renderCache = {
					diff,
					options,
					highlighted: canHighlight,
					result,
					renderRange: void 0,
					lines: this.lineSnapshot(diff)
				};
				if (canHighlight) this.cacheHighlightResult(diff, {
					result,
					options
				});
			}
			if (hasThemes && (forcePlainText || hasLangs)) this.localHighlight?.cancel();
			else if (this.localHighlight?.handlesRender(hasThemes) !== true) {
				if (this.renderCache.result == null && !this.renderCache.highlighted && !this.editSessionActive && this.waitForLocalTheme(forcePlainText || hasLangs ? [] : this.computedLangs)) return;
				this.asyncHighlight(diff, lazyLineAST).then(({ result, options }) => {
					if (!forcePlainText) this.cacheHighlightResult(diff, {
						result,
						options
					});
					this.applyHighlightResult(diff, result, options, !forcePlainText);
				}).catch((error) => {
					if (!(error instanceof HighlighterDisposedError)) this.onHighlightError(error);
				});
			}
		}
		if (this.renderCache.result != null) {
			this.workerManager?.cancelLocalThemeRender(this);
			return this.layoutResult(this.renderCache.diff, renderRange, this.renderCache.result, this.renderCache.lines);
		}
		if (!this.editSessionActive) return;
		const { result } = this.editSessionRows(this.requireSession());
		return this.layoutResult(this.renderCache.diff, renderRange, result, {
			ids: [],
			texts: []
		});
	}
	async asyncRender(diff, renderRange = DEFAULT_RENDER_RANGE) {
		this.diff = diff;
		const { result } = await this.asyncHighlight(diff, Number.isFinite(renderRange.totalLines));
		return this.layoutResult(diff, renderRange, result);
	}
	createPreElement(split, totalLines, customProperties) {
		const { diffIndicators, disableBackground, disableLineNumbers, overflow } = this.getOptionsWithDefaults();
		return createPreElement({
			type: "diff",
			diffIndicators,
			disableBackground,
			disableLineNumbers,
			overflow,
			split,
			totalLines,
			customProperties
		});
	}
	async asyncHighlight(diff, lazyLineAST = false) {
		const forcePlainText = isDiffMassive(diff, this.getTokenizeMaxLength());
		this.computedLangs = forcePlainText ? ["text"] : getDiffLanguages(diff);
		let highlighter = getHighlighterIfLoaded();
		const hasThemes = highlighter != null && areThemesAttached(this.getLocalHighlightTheme(), highlighter);
		const hasLangs = forcePlainText || highlighter != null && areLanguagesAttached(this.computedLangs, highlighter);
		if (highlighter == null || !hasThemes || !hasLangs) highlighter = await this.initializeHighlighter();
		return this.renderDiffWithHighlighter(diff, highlighter, forcePlainText, lazyLineAST);
	}
	renderDiffWithHighlighter(diff, highlighter, forcePlainText = false, lazyLineAST = false) {
		const { options } = this.getRenderOptions(diff);
		const { collapsedContextThreshold } = this.getOptionsWithDefaults();
		return {
			result: renderDiffWithHighlighter(diff, highlighter, options, {
				forcePlainText,
				lazyLineAST,
				expandedHunks: forcePlainText ? true : void 0,
				collapsedContextThreshold
			}),
			options
		};
	}
	onHighlightSuccess(diff, result, options, highlighted = true) {
		if (this.editSessionActive) return;
		this.applyHighlightResult(diff, result, options, highlighted);
	}
	applyHighlightResult(diff, result, options, highlighted = true) {
		const { diff: currentDiff, renderCache } = this;
		if (currentDiff == null || renderCache == null || !areDiffTargetsEqual(currentDiff, diff) || !areDiffRenderOptionsEqual(options, this.getRenderOptions(currentDiff).options)) return;
		if (!(renderCache.result == null || !renderCache.highlighted || !areDiffRenderOptionsEqual(renderCache.options, options) || !areDiffTargetsEqual(renderCache.diff, currentDiff))) return;
		this.pendingHighlightResult = {
			diff: currentDiff,
			options,
			highlighted,
			result
		};
		this.onRenderUpdate?.();
	}
	getMatchingWorkerResultCache(diff, options) {
		if (this.editSessionActive) return;
		const cache = this.workerManager?.getDiffResultCache(diff);
		if (cache == null || !areDiffRenderOptionsEqual(options, cache.options)) return;
		return cache;
	}
	getReadyRenderResult(diff, options) {
		const { pendingHighlightResult } = this;
		if (pendingHighlightResult != null && areDiffTargetsEqual(pendingHighlightResult.diff, diff) && areDiffRenderOptionsEqual(pendingHighlightResult.options, options)) return pendingHighlightResult;
		const workerCache = this.getMatchingWorkerResultCache(diff, options);
		if (workerCache == null || this.hasHighlightedRenderCache(diff, options)) return;
		return {
			diff,
			highlighted: true,
			...workerCache
		};
	}
	hasHighlightedRenderCache(diff, options) {
		const { renderCache } = this;
		return renderCache?.result != null && renderCache.highlighted && areDiffTargetsEqual(diff, renderCache.diff) && areDiffRenderOptionsEqual(options, renderCache.options);
	}
	onHighlightError(error) {
		console.error(error);
	}
	onLocalFallback() {
		this.onRenderUpdate?.();
	}
	getTokenizeMaxLength() {
		return this.options.tokenizeMaxLength ?? 1e5;
	}
	layoutWithOptions(diff) {
		const { diffStyle, expandUnchanged, expansionLineCount, collapsedContextThreshold, hunkSeparators } = this.getOptionsWithDefaults();
		const { lineDiffType, maxLineDiffLength, preferredDiffLib } = this.getRenderOptions(diff).options;
		const layoutOptions = {
			diffStyle,
			expandUnchanged,
			expansionLineCount,
			collapsedContextThreshold,
			hunkSeparators,
			lineDiffType,
			maxLineDiffLength,
			preferredDiffLib,
			canHydrateContext: canHydrateCollapsedContext(diff, this.options.loadDiffFiles != null)
		};
		const layout = this.layout ??= new DiffLayout(layoutOptions, this.lineCuts);
		layout.setOptions(layoutOptions);
		return layout;
	}
	/**
	* The editor works in new-file lines, while a window is a range of rows
	* (separators and old-side rows included). This is the range of new-file
	* lines the window's rows show, so the editor can finish coloring exactly
	* those lines before a render.
	*/
	editorRenderRange(diff, renderRange) {
		if (renderRange == null || diff == null || isDefaultRenderRange(renderRange)) return renderRange;
		const model = this.model?.diff === diff ? this.model : this.model = DiffModel.fromDiff(diff);
		const rows = this.rowSource?.source ?? new RowSource({
			deletionRows: [],
			additionRows: [],
			additionLines: [],
			lineIds: []
		});
		const lines = this.layoutWithOptions(diff).newFileLines(this.layoutInput(model, rows, renderRange));
		return lines == null ? {
			...renderRange,
			startingLine: 0,
			totalLines: 0
		} : {
			...renderRange,
			startingLine: lines.first - 1,
			totalLines: lines.last - lines.first + 1
		};
	}
	layoutInput(model, rows, renderRange) {
		this.lineCuts.setLimit(this.getLineCutLength());
		return {
			host: this,
			model,
			rows,
			renderRange,
			expandedHunks: this.expandedHunks,
			deletionAnnotations: this.deletionAnnotations,
			additionAnnotations: this.additionAnnotations,
			annotationSlotName: this.annotationSlotName,
			includeTrailingNewline: this.includesTrailingNewline(),
			showNoNewlineMarkers: this.showsNoNewlineMarkers()
		};
	}
	layoutResult(diff, renderRange, result, lines) {
		const { themeStyles, baseThemeType } = result;
		const { disableFileHeader } = this.getOptionsWithDefaults();
		const layout = this.layoutWithOptions(diff);
		const model = this.model?.diff === diff ? this.model : this.model = DiffModel.fromDiff(diff);
		const previousResult = this.rowSource?.result;
		const rows = this.getRowSource(result, model, lines);
		const { columns, patched, hunkData, rowCount, totalLines } = layout.layout(this.layoutInput(model, rows, renderRange));
		return {
			fileDiff: diff,
			columns,
			allRowsChanged: previousResult !== result,
			patched,
			hunkData,
			preNode: this.createPreElement(columns.deletions != null && columns.additions != null, totalLines),
			themeStyles,
			baseThemeType,
			headerElement: !disableFileHeader ? this.renderHeader(diff) : void 0,
			totalLines,
			rowCount,
			bufferBefore: renderRange.bufferBefore,
			bufferAfter: renderRange.bufferAfter
		};
	}
	lineSnapshot(diff) {
		const { model } = this;
		if (model == null || model.diff !== diff || !model.live) return;
		return {
			ids: model.lineIds(),
			texts: diff.additionLines.slice()
		};
	}
	getRowSource(result, model, lines) {
		const { rowSource } = this;
		if (rowSource != null && rowSource.result === result) return rowSource.source;
		if (model.live && lines == null) throw new Error("DiffHunksRenderer: a highlight result for an edited diff has no line snapshot");
		const highlightRows = {
			deletionRows: result.code.deletionLines,
			additionRows: result.code.additionLines,
			additionLines: lines?.texts ?? model.diff.additionLines,
			lineIds: lines?.ids
		};
		if (rowSource != null && model.live && rowSource.model === model) {
			rowSource.source.setHighlightRows(highlightRows);
			this.layout?.invalidateLines();
			rowSource.result = result;
			return rowSource.source;
		}
		const source = new RowSource(highlightRows);
		this.rowSource = {
			result,
			source,
			model
		};
		return source;
	}
	renderCodeAST(type, result) {
		const specs = result.columns[type];
		if (specs == null) return;
		const cells = columnCells(specs);
		const gutter = createGutterWrapper(cells.gutter);
		gutter.properties.style = `grid-row: span ${result.rowCount}`;
		return [gutter, createContentColumn(cells.content, result.rowCount)];
	}
	renderFullAST(result, children = []) {
		const containerSize = this.getOptionsWithDefaults().hunkSeparators === "line-info";
		const unifiedAST = this.renderCodeAST("unified", result);
		if (unifiedAST != null) {
			children.push(createHastElement({
				tagName: "code",
				children: unifiedAST,
				properties: {
					"data-code": "",
					"data-container-size": containerSize ? "" : void 0,
					"data-unified": ""
				}
			}));
			return {
				...result.preNode,
				children
			};
		}
		const deletionsAST = this.renderCodeAST("deletions", result);
		if (deletionsAST != null) children.push(createHastElement({
			tagName: "code",
			children: deletionsAST,
			properties: {
				"data-code": "",
				"data-container-size": containerSize ? "" : void 0,
				"data-deletions": ""
			}
		}));
		const additionsAST = this.renderCodeAST("additions", result);
		if (additionsAST != null) children.push(createHastElement({
			tagName: "code",
			children: additionsAST,
			properties: {
				"data-code": "",
				"data-container-size": containerSize ? "" : void 0,
				"data-additions": ""
			}
		}));
		return {
			...result.preNode,
			children
		};
	}
	renderFullHTML(result, tempChildren = []) {
		return hastToHtml(this.renderFullAST(result, tempChildren));
	}
	renderPartialHTML(children, columnType) {
		if (columnType == null) return hastToHtml(children);
		return hastToHtml(createHastElement({
			tagName: "code",
			children,
			properties: {
				"data-code": "",
				"data-container-size": this.getOptionsWithDefaults().hunkSeparators === "line-info" ? "" : void 0,
				[`data-${columnType}`]: ""
			}
		}));
	}
	renderHeader(diff) {
		const { headerRenderMode, stickyHeader } = this.getOptionsWithDefaults();
		return createFileHeaderElement({
			fileOrDiff: diff,
			mode: headerRenderMode,
			stickyHeader
		});
	}
};
function addPlainRows(current, window) {
	addMissingRows(current.code.deletionLines, window.code.deletionLines);
	addMissingRows(current.code.additionLines, window.code.additionLines);
	return current;
}
function getDiffLanguages(diff) {
	if (diff.lang != null) return [diff.lang];
	const deletionLang = getFiletypeFromFileName(diff.prevName ?? diff.name);
	const additionLang = getFiletypeFromFileName(diff.name);
	return deletionLang === additionLang ? [additionLang] : [deletionLang, additionLang];
}
function isDiffMassive(diff, tokenizeMaxLength) {
	return Math.max(diff.additionLines.length, diff.deletionLines.length) > tokenizeMaxLength;
}
function canHydrateCollapsedContext(fileDiff, hasFileLoader) {
	return fileDiff.isPartial && hasFileLoader && (fileDiff.type === "change" || fileDiff.type === "rename-changed");
}
// node_modules/@pierre/diffs/dist/utils/areDiffLineAnnotationsEqual.js
function areDiffLineAnnotationsEqual(annotationA, annotationB) {
	return annotationA.lineNumber === annotationB.lineNumber && annotationA.side === annotationB.side && annotationA.metadata === annotationB.metadata;
}
// node_modules/@pierre/diffs/dist/utils/areHunkDataEqual.js
function areHunkDataEqual(hunkA, hunkB) {
	return hunkA.slotName === hunkB.slotName && hunkA.hunkIndex === hunkB.hunkIndex && hunkA.lines === hunkB.lines && hunkA.lineCountKnown === hunkB.lineCountKnown && hunkA.type === hunkB.type && hunkA.expandable?.chunked === hunkB.expandable?.chunked && hunkA.expandable?.up === hunkB.expandable?.up && hunkA.expandable?.down === hunkB.expandable?.down;
}
// node_modules/@pierre/diffs/dist/utils/awaitWithTimeout.js
async function awaitWithTimeout(callback, timeout = 300) {
	let timeoutId;
	try {
		await Promise.race([callback(), new Promise((resolve) => {
			timeoutId = setTimeout(resolve, timeout);
		})]);
	} finally {
		if (timeoutId != null) clearTimeout(timeoutId);
	}
}
// node_modules/@pierre/diffs/dist/utils/getDiffFileInput.js
function getDiffFileInput({ oldFile, newFile }, context) {
	if (oldFile === void 0 && newFile === void 0) return;
	if (oldFile === void 0 || newFile === void 0) throw new Error(`${context}: Pass null for an intentionally missing oldFile or newFile side`);
	if (oldFile === null) {
		if (newFile === null) throw new Error(`${context}: You must pass oldFile, newFile, or both`);
		return {
			oldFile,
			newFile
		};
	}
	if (newFile === null) return {
		oldFile,
		newFile
	};
	return {
		oldFile,
		newFile
	};
}
// node_modules/@pierre/diffs/dist/utils/getDiffHunksRendererOptions.js
function getDiffHunksRendererOptions(options) {
	return {
		theme: options?.theme,
		disableLineNumbers: options?.disableLineNumbers,
		overflow: options?.overflow,
		collapsed: options?.collapsed,
		disableFileHeader: options?.disableFileHeader,
		disableVirtualizationBuffers: options?.disableVirtualizationBuffers,
		stickyHeader: options?.stickyHeader,
		preferredHighlighter: options?.preferredHighlighter,
		deferHydrationHighlight: options?.deferHydrationHighlight,
		useCSSClasses: options?.useCSSClasses,
		useTokenTransformer: shouldUseTokenTransformer(options),
		tokenizeMaxLineLength: options?.tokenizeMaxLineLength,
		tokenizeMaxLength: options?.tokenizeMaxLength,
		diffStyle: options?.diffStyle,
		diffIndicators: options?.diffIndicators,
		disableBackground: options?.disableBackground,
		hunkSeparators: typeof options?.hunkSeparators === "function" ? "custom" : options?.hunkSeparators,
		expandUnchanged: options?.expandUnchanged,
		loadDiffFiles: options?.loadDiffFiles,
		parseDiffOptions: options?.parseDiffOptions,
		collapsedContextThreshold: options?.collapsedContextThreshold,
		lineDiffType: options?.lineDiffType,
		maxLineDiffLength: options?.maxLineDiffLength,
		expansionLineCount: options?.expansionLineCount,
		headerRenderMode: options?.renderCustomHeader != null ? "custom" : "default"
	};
}
// node_modules/@pierre/diffs/dist/components/FileDiff.js
var SEPARATOR_LOADING_DELAY_MS = 200;
var SEPARATOR_ERROR_DURATION_MS = 2e3;
function canHydrateDiff(fileDiff) {
	return fileDiff.isPartial && (fileDiff.type === "change" || fileDiff.type === "rename-changed" || fileDiff.type === "rename-pure");
}
function shouldResetUndoState(prevDiff, nextDiff) {
	if (prevDiff.isPartial || nextDiff.isPartial) throw new Error("FileDiff.shouldResetEditorForExternalDiff: diffs must be fully hydrated");
	const prevLanguage = prevDiff.lang ?? getFiletypeFromFileName(prevDiff.name);
	const nextLanguage = nextDiff.lang ?? getFiletypeFromFileName(nextDiff.name);
	const prevHasOldFile = prevDiff.type !== "new";
	const nextHasOldFile = nextDiff.type !== "new";
	if (prevDiff.name !== nextDiff.name || prevLanguage !== nextLanguage || prevHasOldFile !== nextHasOldFile || prevDiff.deletionLines.length !== nextDiff.deletionLines.length) return true;
	return prevDiff.deletionLines.some((line, index) => line !== nextDiff.deletionLines[index]);
}
var instanceId = -1;
var FileDiff = class {
	options;
	workerManager;
	requestOwnerRender;
	static LoadedCustomComponent = true;
	__id = `file-diff:${++instanceId}`;
	type = "file-diff";
	fileContainer;
	spriteSVG;
	pre;
	codeColumns = new CodeColumns();
	bufferBefore;
	bufferAfter;
	themeCSSStyle;
	appliedThemeCSS;
	hasAdoptedThemeCSS = false;
	unsafeCSSStyle;
	appliedUnsafeCSS;
	gutterUtilityContent;
	headerElement;
	headerPrefix;
	headerFilenameSuffix;
	headerMetadata;
	headerCustom;
	separatorCache = /* @__PURE__ */ new Map();
	errorWrapper;
	placeHolder;
	hunksRenderer;
	resizeManager;
	scrollSyncManager;
	interactionManager;
	annotationCache = /* @__PURE__ */ new Map();
	get lineAnnotations() {
		return this.renderedData?.lineAnnotations ?? EMPTY_LINE_ANNOTATIONS;
	}
	managersDirty = false;
	appliedManagerSetup;
	deletionFile;
	additionFile;
	#inputDiff;
	editSession;
	renderedData;
	pendingData;
	forceRenderOverride;
	renderRange;
	loadState;
	appliedPreAttributes;
	headerCache = {
		lastRenderedHTML: void 0,
		html: void 0,
		fileDiff: void 0,
		messagesVersion: void 0
	};
	lastRowCount;
	columnReconcilers = /* @__PURE__ */ new WeakMap();
	changedRowKeys = [];
	mounted = false;
	enabled = true;
	editor;
	constructor(options = { theme: DEFAULT_THEMES }, workerManager, requestOwnerRender) {
		this.options = options;
		this.workerManager = workerManager;
		this.requestOwnerRender = requestOwnerRender;
		this.hunksRenderer = this.createHunksRenderer(options);
		this.resizeManager = new ResizeManager();
		this.scrollSyncManager = new ScrollSyncManager();
		this.interactionManager = new InteractionManager("diff", pluckInteractionOptions(options, this.expandLine, typeof options.hunkSeparators === "function" || (options.hunkSeparators ?? "line-info") === "line-info" || options.hunkSeparators === "line-info-basic" ? this.handleExpandHunk : void 0, this.getLineIndex));
		this.enabled = true;
	}
	get fileDiff() {
		return this.#inputDiff;
	}
	set fileDiff(fileDiff) {
		if (this.loadState != null && this.loadState.fileDiff !== fileDiff) {
			this.clearSeparatorFeedback();
			this.loadState = void 0;
		}
		this.#inputDiff = fileDiff;
	}
	subscribeToChanges() {
		this.workerManager?.subscribeToThemeChanges(this);
		i18n.subscribe(this);
	}
	handleHighlightRender = () => {
		this.rerender();
	};
	getTheme() {
		return this.workerManager?.getDiffRenderOptions().theme ?? this.options.theme ?? DEFAULT_THEMES;
	}
	getHunksRendererOptions(options) {
		return getDiffHunksRendererOptions(options);
	}
	createHunksRenderer(options) {
		return new DiffHunksRenderer(this.getHunksRendererOptions(options), this.getAnnotationSlotName, this.handleHighlightRender, this.workerManager);
	}
	getLineIndex = (lineNumber, side = "additions") => {
		return this.getLineIndexForDiff(this.getDiffForLineIndex(), lineNumber, side);
	};
	getDiffForLineIndex() {
		return this.getRenderedDiff();
	}
	getLineIndexForDiff(fileDiff, lineNumber, side) {
		return getLineIndexForDiff(fileDiff, lineNumber, side);
	}
	setOptions(options) {
		if (options == null) return;
		if (options.unsafeCSS !== this.options.unsafeCSS) this.editor?.__setSearchPanelUnsafeCSS(options.unsafeCSS);
		this.options = options;
		this.clearReusableHeader();
		this.syncRenderOptions();
		this.managersDirty = true;
	}
	syncRenderOptions() {
		const options = this.getHunksRendererOptions(this.options);
		if (this.hunksRenderer.options.loadDiffFiles != null && options.loadDiffFiles == null && this.getWorkingDiff()?.isPartial === true) this.clearHunkExpansions();
		this.hunksRenderer.setOptions(options);
		this.syncInteractionOptions();
	}
	syncInteractionOptions() {
		const { hunkSeparators = "line-info", loadDiffFiles } = this.options;
		const lineInfo = hunkSeparators === "line-info" || hunkSeparators === "line-info-basic";
		if (this.loadState?.separator != null && (loadDiffFiles == null || !lineInfo)) this.clearSeparatorFeedback();
		this.interactionManager.setOptions(pluckInteractionOptions(this.options, this.expandLine, typeof hunkSeparators === "function" || lineInfo ? this.handleExpandHunk : void 0, this.getLineIndex));
	}
	mergeOptions(options) {
		this.options = {
			...this.options,
			...options
		};
	}
	setThemeType(themeType) {
		if ((this.options.themeType ?? "system") === themeType) return;
		this.mergeOptions({ themeType });
		if (this.editSession != null) this.onThemeChange();
		else this.applyCachedThemeState(themeType);
	}
	applyCachedThemeState(themeType) {
		if (typeof this.options.theme === "string" || this.fileContainer == null || this.appliedThemeCSS == null) return false;
		const effectiveThemeType = this.appliedThemeCSS.baseThemeType ?? themeType;
		if (this.appliedThemeCSS.themeType === effectiveThemeType) return false;
		this.applyThemeState(this.fileContainer, this.appliedThemeCSS.themeStyles, themeType, this.appliedThemeCSS.baseThemeType);
		return true;
	}
	hasThemeChanged() {
		return this.appliedThemeCSS != null && !areThemesEqual(this.appliedThemeCSS.theme, this.getTheme());
	}
	getHoveredLine = () => {
		return this.interactionManager.getHoveredLine();
	};
	getAnnotationSlotName = (annotation) => {
		return resolveEditSessionSlotName(this.editSession?.annotations, annotation, getLineAnnotationName);
	};
	getLatestAnnotations() {
		return this.pendingData?.lineAnnotations ?? this.editSession?.annotations?.current ?? this.lineAnnotations;
	}
	getAnnotationsForDiff(fileDiff) {
		const { pendingData } = this;
		return pendingData != null && areDiffTargetsEqual(fileDiff, pendingData.fileDiff) ? pendingData.lineAnnotations : this.lineAnnotations;
	}
	isNewAnnotations(lineAnnotations) {
		const session = this.editSession?.annotations;
		if (lineAnnotations === this.getLatestAnnotations()) return false;
		return session == null || lineAnnotations !== session.provided && lineAnnotations !== session.current;
	}
	setLineAnnotations(lineAnnotations) {
		const sessionAnnotations = this.editSession?.annotations;
		if (sessionAnnotations != null) {
			if (!this.isNewAnnotations(lineAnnotations)) return;
			writeEditSessionAnnotations(sessionAnnotations, lineAnnotations, getLineAnnotationName);
		}
		const fileDiff = this.getWorkingDiff();
		if (fileDiff != null) this.pendingData = {
			fileDiff,
			lineAnnotations
		};
	}
	syncEditSessionAnnotationsFromEditor(lineAnnotations) {
		const session = this.editSession?.annotations;
		if (session == null || lineAnnotations === session.current) return false;
		session.current = lineAnnotations;
		if (this.renderedData != null) this.renderedData.lineAnnotations = lineAnnotations;
		this.pendingData = void 0;
		this.hunksRenderer.setLineAnnotations(lineAnnotations);
		this.renderAnnotations();
		return true;
	}
	setSelectedLines(range, options) {
		this.interactionManager.setSelection(range, options);
	}
	setEditorActiveLine(lineNumber, options) {
		this.interactionManager.setEditorActiveLine(lineNumber, {
			lineNumberOnly: options?.lineNumberOnly,
			side: options?.side ?? "additions"
		});
	}
	flushManagers() {
		if (this.pre == null) {
			this.managersDirty = false;
			return;
		}
		const { diffStyle = "split", overflow = "scroll" } = this.options;
		const setup = {
			overflow,
			diffStyle,
			disableAnnotations: overflow === "wrap" || this.lineAnnotations.length === 0,
			columnVariables: this.shouldApplyColumnVariables(overflow) ? "apply" : "measure"
		};
		if (!this.managersDirty && areObjectsEqual(setup, this.appliedManagerSetup)) return;
		this.interactionManager.setup(this.pre);
		this.resizeManager.setup(this.pre, {
			disableAnnotations: setup.disableAnnotations,
			columnVariables: setup.columnVariables
		});
		if (overflow === "scroll" && diffStyle === "split") this.scrollSyncManager.setup(this.pre, this.codeDeletions, this.codeAdditions);
		else this.scrollSyncManager.cleanUp();
		this.appliedManagerSetup = setup;
		this.managersDirty = false;
	}
	shouldApplyColumnVariables(overflow) {
		if (typeof this.options.hunkSeparators === "function") return true;
		return overflow === "scroll" && (this.lineAnnotations.length > 0 || this.pre?.hasAttribute("data-has-merge-conflict") === true);
	}
	get codeUnified() {
		return this.codeColumns.get("unified");
	}
	set codeUnified(code) {
		this.codeColumns.set("unified", code);
	}
	get codeDeletions() {
		return this.codeColumns.get("deletions");
	}
	set codeDeletions(code) {
		this.codeColumns.set("deletions", code);
	}
	get codeAdditions() {
		return this.codeColumns.get("additions");
	}
	set codeAdditions(code) {
		this.codeColumns.set("additions", code);
	}
	getCodeScrollLeft() {
		return this.codeColumns.scrollLeft;
	}
	setCodeScrollLeft(position) {
		this.codeColumns.setScrollLeft(position);
	}
	__getEffectiveCodeOptions() {
		return {
			...this.options,
			...this.hunksRenderer.getEffectiveCodeOptions(),
			themeType: this.options.themeType
		};
	}
	cleanUp(recycle = false) {
		const { editor } = this;
		editor?.__assertOutsideChangeCallback("FileDiff.cleanUp");
		dequeueRender(this.handleEditSessionRender);
		this.emitPostRender(true);
		editor?.cleanUp(recycle ? "recycle" : "discard");
		if (!recycle) this.editor = void 0;
		this.resizeManager.cleanUp();
		this.interactionManager.cleanUp();
		this.scrollSyncManager.cleanUp();
		this.managersDirty = false;
		this.workerManager?.unsubscribeToThemeChanges(this);
		i18n.unsubscribe(this);
		this.renderRange = void 0;
		const status = this.loadState?.separator?.status;
		if (!recycle) this.fileDiff = void 0;
		else if (status?.parentNode != null) {
			status.remove();
			status.textContent = "";
		}
		if (!this.isComponentManaged) this.fileContainer?.remove();
		this.fileContainer = void 0;
		this.mounted = false;
		if (!recycle) {
			this.renderedData = void 0;
			this.pendingData = void 0;
		}
		this.clearAuxiliaryNodes();
		this.annotationCache.clear();
		this.pre?.remove();
		this.pre = void 0;
		this.codeColumns.cleanUp();
		this.bufferBefore?.remove();
		this.bufferBefore = void 0;
		this.bufferAfter?.remove();
		this.bufferAfter = void 0;
		this.appliedPreAttributes = void 0;
		this.headerElement?.remove();
		this.headerElement = void 0;
		this.clearHeaderSlots();
		this.placeHolder?.remove();
		this.placeHolder = void 0;
		this.headerCache.lastRenderedHTML = void 0;
		if (!recycle) this.clearReusableHeader();
		this.errorWrapper?.remove();
		this.errorWrapper = void 0;
		this.spriteSVG = void 0;
		this.lastRowCount = void 0;
		this.themeCSSStyle = void 0;
		this.appliedThemeCSS = void 0;
		this.hasAdoptedThemeCSS = false;
		this.unsafeCSSStyle = void 0;
		this.appliedUnsafeCSS = void 0;
		if (recycle) this.hunksRenderer.recycle();
		else {
			this.hunksRenderer.cleanUp();
			this.workerManager = void 0;
			this.editSession = void 0;
			this.deletionFile = void 0;
			this.additionFile = void 0;
		}
		this.enabled = false;
	}
	virtualizedSetup() {
		this.enabled = true;
	}
	hydrate({ fileContainer, prerenderedHTML, preventEmit = false, lineAnnotations, fileDiff, ...fileInputProps }) {
		if (!this.enabled) throw new Error("FileDiff.hydrate: attempting to call hydrate after cleaned up");
		if (this.fileContainer != null) throw new Error("FileDiff.hydrate: hydrate can only be called before the instance has rendered or hydrated");
		const fileInput = getDiffFileInput(fileInputProps, "FileDiff.hydrate");
		const oldFile = fileInput?.oldFile;
		const newFile = fileInput?.newFile;
		this.hydrateElements(fileContainer, prerenderedHTML);
		const forceEditorRender = this.editor != null;
		if (forceEditorRender || shouldRenderCode(this.pre, hasDiffContent({
			fileDiff,
			oldFile,
			newFile
		}), this.options.collapsed) || shouldRenderHeader(this.headerElement, hasDiffHeaderContent({
			fileDiff,
			oldFile,
			newFile
		}), this.options.disableFileHeader)) this.render({
			...fileInputProps,
			fileContainer,
			lineAnnotations,
			fileDiff,
			forceRender: forceEditorRender || fileInputProps.forceRender,
			preventEmit: true
		});
		else this.hydrationSetup({
			fileDiff,
			lineAnnotations,
			...fileInput
		});
		if (!preventEmit) this.emitPostRender();
	}
	hydrateElements(fileContainer, prerenderedHTML) {
		if (this.fileContainer !== fileContainer) this.emitPostRender(true);
		prerenderHTMLIfNecessary(fileContainer, prerenderedHTML);
		for (const element of fileContainer.shadowRoot?.children ?? []) {
			if (element instanceof SVGElement) {
				this.spriteSVG = hydrateSVGSpriteElement(element);
				continue;
			}
			if (!(element instanceof HTMLElement)) continue;
			if (element instanceof HTMLPreElement) {
				this.pre = element;
				for (const code of element.children) {
					if (!(code instanceof HTMLElement) || code.tagName.toLowerCase() !== "code") continue;
					if ("deletions" in code.dataset) this.codeDeletions = code;
					if ("additions" in code.dataset) this.codeAdditions = code;
					if ("unified" in code.dataset) this.codeUnified = code;
				}
				continue;
			}
			if ("diffsHeader" in element.dataset) {
				this.headerElement = element;
				continue;
			}
			if (element instanceof HTMLStyleElement && element.hasAttribute("data-theme-css")) {
				this.themeCSSStyle = element;
				continue;
			}
			if (element instanceof HTMLStyleElement && element.hasAttribute("data-unsafe-css")) {
				this.unsafeCSSStyle = element;
				this.appliedUnsafeCSS = element.textContent;
				continue;
			}
		}
		if (this.pre != null) {
			this.syncCodeNodesFromPre(this.pre);
			this.pre.removeAttribute("data-dehydrated");
		}
		if (this.fileContainer == null) this.subscribeToChanges();
		this.fileContainer = fileContainer;
		this.hydrateMeasuredScrollbar();
	}
	hydrationSetup({ fileDiff, oldFile, newFile, lineAnnotations }) {
		const hydratedAnnotations = lineAnnotations ?? this.getLatestAnnotations();
		this.pendingData = void 0;
		this.additionFile = newFile;
		this.deletionFile = oldFile;
		this.fileDiff = fileDiff ?? (oldFile !== void 0 && newFile !== void 0 ? parseDiffFromFile(oldFile, newFile, this.options.parseDiffOptions) : void 0);
		this.renderedData = this.fileDiff != null ? {
			fileDiff: this.fileDiff,
			lineAnnotations: hydratedAnnotations
		} : void 0;
		if (this.fileDiff != null) this.adoptRenderData(this.fileDiff);
		if (this.pre == null) return;
		this.syncInteractionOptions();
		this.hunksRenderer.hydrate(this.fileDiff);
		this.renderAnnotations();
		this.renderGutterUtility();
		this.injectUnsafeCSS();
		this.managersDirty = true;
		this.flushManagers();
	}
	expandLine = (target) => {
		this.hunksRenderer.expandLine(target);
		this.rerender();
	};
	rerender() {
		if (!this.enabled || this.getInputDiff() == null && this.additionFile == null && this.deletionFile == null) return;
		if (this.requestRender()) return;
		this.render({
			forceRender: true,
			renderRange: this.renderRange
		});
	}
	requestRender() {
		const { requestOwnerRender } = this;
		if (this.editSession != null || requestOwnerRender == null) return false;
		this.forceRenderOverride = true;
		requestOwnerRender();
		return true;
	}
	get isComponentManaged() {
		return this.requestOwnerRender != null;
	}
	onThemeChange() {
		this.hunksRenderer.clearRenderCache();
		this.rerender();
	}
	onMessagesChange() {
		const separator = this.loadState?.separator;
		if (separator != null && separator.status.textContent !== "") announceSeparatorFeedback(separator);
		this.rerender();
	}
	handleExpandHunk = (hunkIndex, direction, expansionLineCountOverride, side = "deletions") => {
		const fileDiff = this.getInputDiff();
		const target = fileDiff?.isPartial === true ? fileDiff : this.getWorkingDiff();
		if (!areDiffTargetsEqual(this.getRenderedDiff(), target)) return;
		if (typeof this.options.hunkSeparators === "function") {
			this.expandHunk(hunkIndex, direction, expansionLineCountOverride);
			return;
		}
		const separator = this.loadState?.separator;
		if (separator != null) {
			if (separator.state !== "error") return;
			this.clearSeparatorFeedback();
		}
		this.expandHunk(hunkIndex, direction, expansionLineCountOverride);
		const { loadState } = this;
		if (loadState?.files == null || loadState.fileDiff !== fileDiff) return;
		const status = document.createElement("span");
		status.setAttribute("role", "status");
		status.dataset.separatorStatus = "";
		this.pre?.after(status);
		const feedback = {
			hunkIndex,
			side,
			status,
			state: "waiting"
		};
		loadState.separator = feedback;
		feedback.timer = setTimeout(() => {
			if (this.loadState?.separator !== feedback) return;
			feedback.timer = void 0;
			feedback.state = "loading";
			announceSeparatorFeedback(feedback);
			this.syncSeparatorFeedback(hunkIndex);
		}, SEPARATOR_LOADING_DELAY_MS);
	};
	syncSeparatorFeedback(hunkIndex) {
		if (this.pre == null || this.getRenderedDiff() !== this.getInputDiff()) return;
		const feedback = this.loadState?.separator;
		const column = this.codeUnified ?? (feedback?.side === "additions" ? this.codeAdditions : this.codeDeletions);
		for (const row of this.pre.querySelectorAll(`[data-gutter] [data-expand-index="${hunkIndex}"]`)) renderSeparatorFeedback(row, feedback, column?.contains(row) === true);
	}
	clearSeparatorFeedback() {
		const { loadState } = this;
		if (loadState?.separator == null) return;
		const { timer, state, hunkIndex, status } = loadState.separator;
		clearTimeout(timer);
		status.remove();
		loadState.separator = void 0;
		if (state !== "waiting") this.syncSeparatorFeedback(hunkIndex);
		this.clearLoadStateIfIdle();
	}
	clearLoadStateIfIdle() {
		const { loadState } = this;
		if (loadState != null && loadState.files == null && loadState.editorAttach == null && loadState.separator == null) this.loadState = void 0;
	}
	expandHunk = (hunkIndex, direction, expansionLineCountOverride) => {
		this.loadFilesIfNecessary();
		this.hunksRenderer.expandHunk(hunkIndex, direction, expansionLineCountOverride);
		this.rerender();
	};
	clearHunkExpansions() {
		if (this.hunksRenderer.getExpandedHunksMap().size > 0) this.hunksRenderer.setExpandedHunksMap(/* @__PURE__ */ new Map());
	}
	loadFilesIfNecessary() {
		const fileDiff = this.getInputDiff();
		const { loadDiffFiles } = this.options;
		if (fileDiff == null || !canHydrateDiff(fileDiff) || this.loadState?.files != null) return;
		if (loadDiffFiles == null) throw new Error("FileDiff: loadDiffFiles is required to load full files for a partial diff");
		const loadState = this.loadState ??= { fileDiff };
		loadState.files = this.loadFilesForDiff(loadState, loadDiffFiles).then(() => this.finishFileLoad(loadState, false), (error) => {
			this.finishFileLoad(loadState, true);
			if (this.options.disableErrorHandling === true) throw error;
			console.error(error);
		});
	}
	finishFileLoad(loadState, failed) {
		if (this.loadState !== loadState) return;
		loadState.files = void 0;
		if (failed && this.getWorkingDiff()?.isPartial === true) this.clearHunkExpansions();
		const { separator } = loadState;
		if (separator == null) this.clearLoadStateIfIdle();
		else if (!failed) this.clearSeparatorFeedback();
		else if (separator.state !== "error") {
			clearTimeout(separator.timer);
			separator.state = "error";
			announceSeparatorFeedback(separator);
			this.syncSeparatorFeedback(separator.hunkIndex);
			separator.timer = setTimeout(() => {
				if (this.loadState?.separator === separator) this.clearSeparatorFeedback();
			}, SEPARATOR_ERROR_DURATION_MS);
		}
	}
	/**
	* Whether a new edit session can start now: the diff is complete (not
	* `isPartial`) and no worker pool highlight the session would reuse is still
	* in flight. When true, `Editor.edit` can be called at once; otherwise await
	* `prepareForEditing`.
	*/
	isReadyToEdit() {
		const fileDiff = this.getInputDiff();
		return fileDiff != null && !fileDiff.isPartial && !this.hunksRenderer.awaitsPoolHighlight(fileDiff);
	}
	/**
	* Gets the diff ready for a new edit session. Call this before Editor.edit:
	* it loads a partial diff through `loadDiffFiles` and renders a pool
	* highlight that is still in flight, so the session starts from highlighted
	* rows instead of highlighting on the main thread. Resolves once this
	* instance can start editing.
	*/
	async prepareForEditing() {
		if (this.isReadyToEdit()) return;
		const pending = this.__prepareForEditing();
		if (pending == null) throw new Error("FileDiff.prepareForEditing: a diff is required before editing");
		await pending;
		if (!this.isReadyToEdit()) throw new Error("FileDiff.prepareForEditing: the diff is not ready to edit");
	}
	/**
	* @internal Resolves once an editor may attach to the current input, or
	* returns undefined when it already may or there is no input. The same
	* promise is returned while it is pending for the same input.
	*/
	__prepareForEditing() {
		const fileDiff = this.getInputDiff();
		if (fileDiff == null || this.isReadyToEdit()) return;
		if (fileDiff.isPartial && !canHydrateDiff(fileDiff)) throw new Error("FileDiff: this partial diff cannot be hydrated; provide a complete diff to edit");
		const loadState = this.loadState ??= { fileDiff };
		loadState.editorAttach ??= this.prepareInputForEditing(fileDiff).finally(() => {
			if (this.loadState === loadState) {
				loadState.editorAttach = void 0;
				this.clearLoadStateIfIdle();
			}
		});
		return loadState.editorAttach;
	}
	async prepareInputForEditing(fileDiff) {
		if (fileDiff.isPartial) {
			this.loadFilesIfNecessary();
			await this.loadState?.files;
			if (!this.enabled || this.getInputDiff() !== fileDiff) return;
		}
		await this.awaitPoolHighlight(fileDiff);
	}
	async awaitPoolHighlight(fileDiff) {
		if (!this.hunksRenderer.awaitsPoolHighlight(fileDiff)) return;
		await this.primeHighlightCache(fileDiff);
		if (this.enabled && this.getInputDiff() === fileDiff && !this.hunksRenderer.awaitsPoolHighlight(fileDiff)) this.rerender();
	}
	async loadFilesForDiff(loadState, loadDiffFiles) {
		const { fileDiff } = loadState;
		const files = await loadDiffFiles(fileDiff);
		if (this.loadState === loadState && this.getInputDiff() === fileDiff) await this.handleFilesLoaded(fileDiff, files);
	}
	async handleFilesLoaded(expectedDiff, files) {
		if (this.getInputDiff() !== expectedDiff || !expectedDiff.isPartial) return;
		hydratePartialDiff("merge", expectedDiff, files, this.options.parseDiffOptions);
		this.setHydratedState(files);
		if (!this.installHydratedDiff(expectedDiff)) {
			await awaitWithTimeout(() => this.primeHighlightCache(expectedDiff));
			if (!this.enabled || this.getInputDiff() !== expectedDiff) return;
		}
		this.rerender();
	}
	installHydratedDiff(expectedDiff) {
		if (this.editSession == null || this.getInputDiff() !== expectedDiff) return false;
		this.replaceEditSession(expectedDiff, this.getLatestAnnotations());
		return true;
	}
	replaceEditSession(incomingDiff, lineAnnotations) {
		const { editor, editSession } = this;
		const previousDiff = editSession?.diff;
		this.installEditSession(incomingDiff);
		if (editor != null && previousDiff != null) editor.__replaceDocument(getAdditionFile(incomingDiff), shouldResetUndoState(previousDiff, incomingDiff), lineAnnotations);
	}
	updateInputDiff(incomingDiff, lineAnnotations) {
		if (areDiffTargetsEqual(this.getInputDiff(), incomingDiff)) return false;
		this.editor?.__assertOutsideChangeCallback("FileDiff.render");
		this.hunksRenderer.lineCuts.clear();
		const previousAnnotations = this.getLatestAnnotations();
		this.fileDiff = incomingDiff;
		const { editSession } = this;
		if (editSession?.annotations != null && lineAnnotations != null) editSession.annotations = adoptEditSessionAnnotations(lineAnnotations, getLineAnnotationName, editSession.annotations);
		if (editSession != null) {
			if (incomingDiff.isPartial) {
				editSession.inputDiff = incomingDiff;
				this.loadFilesIfNecessary();
			} else this.replaceEditSession(incomingDiff, editSession.annotations?.current ?? lineAnnotations ?? previousAnnotations);
		}
		this.pendingData = {
			fileDiff: this.editSession?.diff ?? incomingDiff,
			lineAnnotations: this.editSession?.annotations?.current ?? lineAnnotations ?? previousAnnotations
		};
		return true;
	}
	installEditSession(inputDiff, retainedDocument, retainedSession) {
		const sessionDiff = this.hunksRenderer.startEditSession(inputDiff, {
			document: retainedDocument,
			snapshot: retainedSession
		});
		const annotations = this.editSession?.annotations ?? adoptEditSessionAnnotations(this.getLatestAnnotations(), getLineAnnotationName);
		this.editSession = {
			diff: sessionDiff,
			inputDiff,
			annotations
		};
		this.pendingData = {
			fileDiff: sessionDiff,
			lineAnnotations: annotations.current
		};
	}
	setHydratedState(files) {
		this.deletionFile = files.oldFile;
		this.additionFile = files.newFile;
		this.workerManager?.cleanUpTasks(this.hunksRenderer);
		this.hunksRenderer.clearRenderCache();
	}
	render({ fileDiff, deferManagers = false, forceRender = false, preventEmit = false, lineAnnotations, fileContainer, containerWrapper, renderRange, ...fileInputProps }) {
		if (!this.enabled) throw new Error("FileDiff.render: attempting to call render after cleaned up");
		forceRender = this.forceRenderOverride ?? forceRender;
		this.forceRenderOverride = void 0;
		const fileInput = getDiffFileInput(fileInputProps, "FileDiff.render");
		const oldFile = fileInput?.oldFile;
		const newFile = fileInput?.newFile;
		this.editor?.__postponeBgTokenizeToNextFrame();
		const { collapsed = false, themeType = "system", expandUnchanged = false } = this.options;
		const nextRenderRange = collapsed ? void 0 : renderRange;
		const themeChanged = this.hasThemeChanged();
		const hasFileInput = fileInput != null;
		const filesDidChange = hasFileInput && (!areOptionalFilesEqual(oldFile, this.deletionFile) || !areOptionalFilesEqual(newFile, this.additionFile));
		let diffDidChange = fileDiff != null && !areDiffTargetsEqual(fileDiff, this.getInputDiff());
		const annotationsChanged = lineAnnotations != null && (lineAnnotations.length > 0 || this.getLatestAnnotations().length > 0) ? this.isNewAnnotations(lineAnnotations) : false;
		if (!collapsed && areRenderRangesEqual(nextRenderRange, this.renderRange) && !forceRender && !annotationsChanged && !themeChanged && (fileDiff != null && !diffDidChange || fileDiff == null && !filesDidChange)) {
			const rendered = this.applyCachedThemeState(themeType);
			if (rendered) this.finalizeRender();
			return rendered;
		}
		let nextParsedFileDiff;
		if (fileDiff == null && hasFileInput && (filesDidChange || this.getInputDiff() == null)) nextParsedFileDiff = parseDiffFromFile(fileInput.oldFile, fileInput.newFile, this.options.parseDiffOptions);
		if (fileDiff != null && diffDidChange || nextParsedFileDiff != null) this.editor?.__assertOutsideChangeCallback("FileDiff.render");
		this.renderRange = nextRenderRange;
		if (hasFileInput) {
			this.deletionFile = oldFile;
			this.additionFile = newFile;
		} else if (fileDiff != null) {
			this.deletionFile = void 0;
			this.additionFile = void 0;
		}
		if (fileDiff != null && diffDidChange) this.updateInputDiff(fileDiff, lineAnnotations);
		else if (nextParsedFileDiff != null) {
			diffDidChange = true;
			this.updateInputDiff(nextParsedFileDiff, lineAnnotations);
		}
		if (diffDidChange) this.clearReusableHeader();
		if (lineAnnotations != null) this.setLineAnnotations(lineAnnotations);
		if (annotationsChanged) this.managersDirty = true;
		const workingDiff = this.getWorkingDiff();
		if (workingDiff == null) return false;
		if (workingDiff.editSessionDirty === true && this.shouldSelfHealEditSession()) {
			finishEditSessionForDiff(workingDiff, this.options.parseDiffOptions);
			this.hunksRenderer.refreshHighlightedResult();
		}
		if (expandUnchanged) this.loadFilesIfNecessary();
		this.syncRenderOptions();
		this.prepareRenderData(this.getDiffForNextRender(workingDiff));
		const { disableErrorHandling = false, disableFileHeader = false } = this.options;
		if (disableFileHeader) {
			if (this.headerElement != null) {
				this.headerElement.remove();
				this.headerElement = void 0;
				this.headerCache.lastRenderedHTML = void 0;
			}
			this.clearHeaderSlots();
		}
		fileContainer = this.getOrCreateFileContainer(fileContainer, containerWrapper);
		this.ensureSpriteSVG(fileContainer);
		this.applyCachedThemeState(themeType);
		if (collapsed) {
			this.removeRenderedCode();
			this.clearAuxiliaryNodes();
			try {
				const collapsedResult = this.hunksRenderer.renderCollapsed(workingDiff);
				if (collapsedResult != null) this.applyThemeState(fileContainer, collapsedResult.themeStyles, themeType, collapsedResult.baseThemeType);
				if (collapsedResult?.headerElement != null) this.applyHeaderToDOM(collapsedResult.headerElement, fileContainer, workingDiff);
				this.renderSeparators([]);
				this.adoptRenderData(workingDiff);
				this.injectUnsafeCSS();
			} catch (error) {
				if (disableErrorHandling) throw error;
				console.error(error);
				if (error instanceof Error) this.applyErrorToDOM(error, fileContainer);
			}
			this.finalizeRender();
			if (!preventEmit) this.emitPostRender();
			return true;
		}
		const editorRenderRange = this.editor != null ? this.hunksRenderer.editorRenderRange(workingDiff, nextRenderRange) : void 0;
		const finishedTokens = this.editor?.__prepareRender(editorRenderRange);
		if (finishedTokens != null) this.hunksRenderer.setTokens(finishedTokens);
		try {
			const pre = this.getOrCreatePreNode(fileContainer);
			const hunksResult = this.hunksRenderer.renderDiff(workingDiff, nextRenderRange);
			if (hunksResult == null) return false;
			this.applyThemeState(fileContainer, hunksResult.themeStyles, themeType, hunksResult.baseThemeType);
			if (hunksResult.headerElement != null) this.applyHeaderToDOM(hunksResult.headerElement, fileContainer, hunksResult.fileDiff);
			const { unified, deletions, additions } = hunksResult.columns;
			if (unified != null || deletions != null || additions != null) this.applyHunksToDOM(pre, hunksResult);
			else if (this.pre != null) {
				this.pre.remove();
				this.pre = void 0;
			}
			this.renderSeparators(hunksResult.hunkData);
			this.adoptRenderData(hunksResult.fileDiff);
			this.applyBuffers(pre, nextRenderRange);
			this.injectUnsafeCSS();
			this.renderAnnotations();
			this.renderGutterUtility();
			if (!deferManagers) this.flushManagers();
			this.finalizeRender();
			if (this.editor != null) this.syncRenderViewToEditor(editorRenderRange);
		} catch (error) {
			if (disableErrorHandling) throw error;
			console.error(error);
			if (error instanceof Error) this.applyErrorToDOM(error, fileContainer);
		}
		if (!preventEmit) this.emitPostRender();
		return true;
	}
	finalizeRender() {}
	emitPostRender(unmount = false) {
		const { fileContainer, options: { onPostRender } } = this;
		if (unmount) {
			if (!this.mounted) return;
			this.mounted = false;
			if (fileContainer == null) return;
			this.options.onPostRender?.(fileContainer, this, "unmount");
			return;
		}
		if (fileContainer == null) return;
		const phase = this.mounted ? "update" : "mount";
		this.mounted = true;
		onPostRender?.(fileContainer, this, phase);
	}
	getInputDiff() {
		return this.fileDiff;
	}
	getWorkingDiff(fallbackDiff = this.fileDiff) {
		return this.editSession?.diff ?? fallbackDiff;
	}
	getRenderedDiff() {
		return this.renderedData?.fileDiff;
	}
	/**
	* @internal Data the next render() with this input will display. While a
	* replacement diff is being highlighted, this is still the displayed data.
	*/
	__getNextRenderData({ fileDiff, lineAnnotations }) {
		const sessionAnnotations = this.editSession?.annotations;
		if (sessionAnnotations != null) return {
			fileDiff,
			lineAnnotations: lineAnnotations != null && this.isNewAnnotations(lineAnnotations) ? lineAnnotations : sessionAnnotations.provided
		};
		const workingDiff = this.getWorkingDiff(fileDiff) ?? fileDiff;
		const nextDiff = this.getDiffForNextRender(workingDiff);
		return {
			fileDiff: nextDiff,
			lineAnnotations: lineAnnotations != null && areDiffTargetsEqual(nextDiff, workingDiff) ? lineAnnotations : this.getAnnotationsForDiff(nextDiff)
		};
	}
	getDiffForNextRender(workingDiff) {
		const { collapsed = false } = this.options;
		return collapsed ? workingDiff : this.hunksRenderer.getDiffForNextRender(workingDiff);
	}
	prepareRenderData(fileDiff) {
		this.hunksRenderer.setLineAnnotations(this.getAnnotationsForDiff(fileDiff));
	}
	adoptRenderData(fileDiff) {
		const { pendingData } = this;
		const matchesPending = pendingData != null && areDiffTargetsEqual(fileDiff, pendingData.fileDiff);
		this.renderedData = {
			fileDiff,
			lineAnnotations: matchesPending ? pendingData.lineAnnotations : this.lineAnnotations
		};
		if (matchesPending) this.pendingData = void 0;
		const separator = this.loadState?.separator;
		if (separator == null || this.pre == null) return;
		const { status } = separator;
		if (status.parentNode !== this.pre.parentNode) {
			const pending = status.textContent !== "";
			status.textContent = "";
			this.pre.after(status);
			if (pending) queueRender(() => {
				if (this.loadState?.separator === separator) announceSeparatorFeedback(separator);
			});
		}
		if (separator.state !== "waiting") this.syncSeparatorFeedback(separator.hunkIndex);
	}
	syncRenderViewToEditor(renderRange = this.hunksRenderer.editorRenderRange(this.getWorkingDiff(), this.renderRange)) {
		const { editor, fileContainer } = this;
		const lineAnnotations = this.getLatestAnnotations();
		const fileDiff = this.getWorkingDiff();
		if (editor == null || fileContainer == null || fileDiff == null || fileDiff.isPartial) return;
		const sync = (highlighter) => {
			if (!this.enabled || this.editor !== editor || this.fileContainer !== fileContainer || this.getWorkingDiff() !== fileDiff) return;
			editor.__syncRenderView({
				highlighter,
				fileContainer,
				columns: this.editorColumns(),
				fileDiff,
				lineAnnotations,
				renderRange,
				domCurrent: this.hunksRenderer.editorRenderReady()
			});
		};
		const theme = this.getTheme();
		const lang = fileDiff.lang ?? getFiletypeFromFileName(fileDiff.name);
		const highlighter = getHighlighterIfLoaded({
			theme,
			lang
		});
		if (highlighter != null) sync(highlighter);
		else getSharedHighlighter({
			themes: getThemes(theme),
			langs: ["text", lang],
			preferredHighlighter: resolvePreferredHighlighter(this.workerManager, this.options)
		}).then(sync).catch((error) => {
			if (!(error instanceof HighlighterDisposedError)) console.error(error);
		});
	}
	/** @internal Settle annotations locally. */
	__acceptEditorChange(event) {
		const { lineAnnotations } = event;
		if (lineAnnotations != null) this.syncEditSessionAnnotationsFromEditor(lineAnnotations);
	}
	emitEditChange(event) {
		const { onEditChange } = this.options;
		onEditChange?.(event);
	}
	/**
	* @internal Capture the current diff session, or return `undefined` when no
	* complete compatible session exists.
	*
	* When `clone` is true, the returned lines and hunks are copied.
	*/
	__captureDocumentSessionState(clone = true) {
		const sessionDiff = this.editSession?.diff;
		if (sessionDiff == null || sessionDiff.isPartial) return;
		return {
			diffSession: {
				oldFile: sessionDiff.type !== "new" ? {
					name: sessionDiff.prevName ?? sessionDiff.name,
					lines: clone ? [...sessionDiff.deletionLines] : sessionDiff.deletionLines
				} : null,
				type: sessionDiff.type,
				hunks: clone ? cloneHunks(sessionDiff.hunks) : sessionDiff.hunks
			},
			hasChanges: sessionDiff.editSessionDirty === true
		};
	}
	/** @internal Associate this component with its editor for a render lifecycle. */
	__attachEditor(editor) {
		if (this.type !== "file-diff") throw new Error(`FileDiff.__attachEditor: cannot attach an editor to a "${this.type}" diff`);
		if (this.editor != null) throw new Error("FileDiff.__attachEditor: an editor is already attached");
		if (!this.isReadyToEdit()) throw new Error("FileDiff.__attachEditor: the component is not ready to edit; await prepareForEditing() first");
		const detach = () => {
			this.editor = void 0;
			this.endEditSession();
		};
		try {
			this.resumeEditorRendering(editor);
			return detach;
		} catch (error) {
			detach();
			throw error;
		}
	}
	/** @internal Resume rendering for the editor already associated with this component. */
	__resumeEditor(editor) {
		if (this.editor !== editor) throw new Error("FileDiff.__resumeEditor: editor association changed");
		this.resumeEditorRendering(editor);
	}
	resumeEditorRendering(editor) {
		const inputDiff = this.getInputDiff();
		const initialInputDiff = this.editSession == null && inputDiff != null && !inputDiff.isPartial ? inputDiff : void 0;
		if (initialInputDiff != null) this.installEditSession(initialInputDiff, editor.__getDocumentContents(getAdditionFile(initialInputDiff)), editor.__getDocumentSessionState());
		this.editor = editor;
		if (this.getInputDiff()?.isPartial === true) this.loadFilesIfNecessary();
		const editSessionDiff = this.editSession?.diff;
		if (editSessionDiff != null && this.hunksRenderer.editorRenderReady() && this.hunksRenderer.diffCache === editSessionDiff) this.adoptRenderData(editSessionDiff);
		this.renderChange(true);
	}
	/**
	* @internal
	*
	* Ends the edit session and settles which diff this component renders.
	* Requires the editor to be detached first. Does nothing when no session
	* exists, so callers can invoke it again safely after it has settled.
	*
	* `onEditComplete` receives the completed diff, current input diff,
	* complete file pair, and both annotation collections even when the final
	* text is unchanged. In `install` mode, accepting installs the completed diff
	* and its annotations; rejecting or having no handler restores the external
	* values. `discard` mode always restores the external values. An accepted
	* diff cannot reuse the replaced diff's `cacheKey`.
	*/
	__completeEditSession(editor, mode) {
		this.settleEditSession(mode === "install", editor);
	}
	settleEditSession(installResult, editor) {
		const { editSession } = this;
		if (editSession == null) return;
		const { diff: editSessionDiff, inputDiff, annotations: editSessionAnnotations } = editSession;
		const inputAnnotations = editSessionAnnotations?.provided ?? this.lineAnnotations;
		if (this.editor != null) throw new Error("FileDiff.__completeEditSession: detach the editor before completing the session");
		this.endEditSession();
		const sessionAnnotationsCurrent = editSessionAnnotations?.current;
		let acceptedDiff;
		let acceptedOldFile = null;
		let acceptedNewFile = null;
		let failed = false;
		let failure;
		if (editor == null) throw new Error("FileDiff.__completeEditSession: editor is required for completion");
		const completedDiff = cloneFileDiffMetadata(editSessionDiff);
		const newFile = {
			name: completedDiff.name,
			contents: completedDiff.additionLines.join("")
		};
		if (completedDiff.lang != null) newFile.lang = completedDiff.lang;
		const event = {
			fileDiff: completedDiff,
			editor,
			originalFileDiff: inputDiff,
			oldFile: completedDiff.type === "new" ? null : {
				name: completedDiff.prevName ?? completedDiff.name,
				contents: completedDiff.deletionLines.join("")
			},
			newFile,
			lineAnnotations: sessionAnnotationsCurrent,
			originalLineAnnotations: inputAnnotations
		};
		Object.freeze(event);
		try {
			editor.__emitEditComplete(event);
			if (this.options.onEditComplete?.(event) === "accept") {
				if (completedDiff.cacheKey != null && completedDiff.cacheKey === inputDiff.cacheKey) throw new Error("FileDiff.__completeEditSession: an accepted diff must not reuse the replaced diff cacheKey");
				acceptedDiff = completedDiff;
				acceptedOldFile = event.oldFile;
				acceptedNewFile = event.newFile;
			}
		} catch (error) {
			failed = true;
			failure = error;
		}
		if (installResult && acceptedDiff != null) {
			this.hunksRenderer.lineCuts.clear();
			if (this.additionFile != null) {
				this.deletionFile = acceptedOldFile;
				this.additionFile = acceptedNewFile;
			}
		}
		this.editSession = void 0;
		this.fileDiff = installResult && acceptedDiff != null ? acceptedDiff : inputDiff;
		this.pendingData = {
			fileDiff: this.fileDiff,
			lineAnnotations: installResult && acceptedDiff != null ? sessionAnnotationsCurrent ?? inputAnnotations : inputAnnotations
		};
		if (installResult && this.fileContainer != null) this.rerender();
		if (failed) throw failure;
	}
	endEditSession() {
		if (this.editSession == null) return;
		if (this.hunksRenderer.endEditSession()) this.hunksRenderer.refreshHighlightedResult();
		this.escalateEditSessionRender("exit");
	}
	/**
	* @internal Applies one change of the editor's document to the diff and the
	* rows on screen.
	*/
	applyChange(document, change, options = {}) {
		if (this.editSession == null) throw new Error("FileDiff.applyChange: requires an active edit session");
		const { tokens, lineAnnotations } = options;
		const { lineDelta, removedLineIds, regionsChanged, hunksChanged } = this.hunksRenderer.applyChange(change, document, tokens);
		if (lineAnnotations != null) this.syncEditSessionAnnotationsFromEditor(lineAnnotations);
		const rowsMoved = lineDelta !== 0 || removedLineIds.length > 0 || regionsChanged;
		this.renderChange(rowsMoved || hunksChanged);
		if (this.fileContainer == null || this.editSession == null) return { rebuiltLines: [] };
		if (rowsMoved) this.interactionManager.setSelectionDirty();
		return { rebuiltLines: this.takeRebuiltLines() };
	}
	renderChange(_structural) {
		if (this.fileContainer == null) return;
		this.rerender();
	}
	/** @internal Repaints lines the editor tokenized in the background. */
	applyTokens(tokens) {
		if (this.editSession == null) return;
		if (this.hunksRenderer.setTokens(tokens).some((line) => this.lineElement(line) != null)) this.rerender();
	}
	recordRowsWritten({ changed, attributesReset, gutterRewritten }) {
		for (const key of changed) {
			this.changedRowKeys.push(key);
			if (!isLineKey(key)) this.managersDirty = true;
		}
		if (attributesReset) this.interactionManager.setSelectionDirty();
		if (attributesReset || gutterRewritten) this.managersDirty = true;
	}
	/** @internal The element showing a line of the editor's document, if rendered. */
	lineElement(line) {
		const code = this.codeAdditions ?? this.codeUnified;
		if (code == null || this.editSession == null) return;
		const key = this.hunksRenderer.lineKey(line);
		return key == null ? void 0 : this.columnReconcilers.get(code)?.elementFor(key)?.content;
	}
	/**
	* @internal The document line where editing continues from an old-file line
	* number: the line itself for context, the first line a change added for a
	* deleted one, or the line after a deletion that added nothing. Undefined
	* outside an edit session or outside every hunk.
	*/
	editLineFor(deletionLineNumber) {
		return this.editSession != null ? this.hunksRenderer.editLineFor(deletionLineNumber) : void 0;
	}
	takeRebuiltLines() {
		const keys = this.changedRowKeys;
		this.changedRowKeys = [];
		const lines = [];
		for (const key of keys) {
			const line = this.hunksRenderer.lineOfKey(key);
			if (line != null) lines.push(line);
		}
		return lines;
	}
	isLineInCollapsedContext(lineNumber, side = "additions", expandedHunks = this.hunksRenderer.getExpandedHunksMap()) {
		const fileDiff = this.getRenderedDiff() ?? this.getWorkingDiff();
		if (fileDiff == null) return false;
		const { expandUnchanged = false, collapsedContextThreshold = 1 } = this.options;
		return isDiffLineInCollapsedContext({
			fileDiff,
			lineNumber,
			side,
			expandedHunks: expandUnchanged ? true : expandedHunks,
			collapsedContextThreshold
		});
	}
	getNearestRenderableLine(lineNumber, direction) {
		const fileDiff = this.getRenderedDiff() ?? this.getWorkingDiff();
		if (fileDiff == null) return lineNumber;
		const { expandUnchanged = false, collapsedContextThreshold = 1 } = this.options;
		return getNearestRenderableAdditionLine({
			fileDiff,
			lineNumber,
			direction,
			expandedHunks: expandUnchanged ? true : this.hunksRenderer.getExpandedHunksMap(),
			collapsedContextThreshold
		});
	}
	revealLine(lineNumber, side = "additions") {
		const fileDiff = this.getRenderedDiff() ?? this.getWorkingDiff();
		const { expandUnchanged = false, collapsedContextThreshold = 1, expansionLineCount = 100 } = this.options;
		if (fileDiff == null || fileDiff.isPartial || expandUnchanged) return false;
		const expandedHunks = this.hunksRenderer.getExpandedHunksMap();
		for (const [hunkIndex, hunk] of fileDiff.hunks.entries()) {
			const [hunkStart, hunkEnd] = getHunkLineRange(hunk, side);
			if (lineNumber < hunkStart) {
				const region = getExpandedRegion({
					isPartial: fileDiff.isPartial,
					rangeSize: hunk.collapsedBefore,
					expandedHunks,
					hunkIndex,
					collapsedContextThreshold
				});
				const gapStart = hunkStart - region.rangeSize;
				if (region.renderAll || lineNumber < gapStart + region.fromStart || lineNumber >= hunkStart - region.fromEnd) return false;
				const fromStartDistance = lineNumber - (gapStart + region.fromStart) + 1;
				const fromEndDistance = hunkStart - region.fromEnd - lineNumber;
				if (fromStartDistance <= fromEndDistance) this.expandHunk(hunkIndex, "up", fromStartDistance + expansionLineCount);
				else this.expandHunk(hunkIndex, "down", fromEndDistance + expansionLineCount);
				return true;
			}
			if (lineNumber < hunkEnd) return false;
		}
		const trailingRegion = getTrailingExpandedRegion({
			fileDiff,
			hunkIndex: fileDiff.hunks.length - 1,
			expandedHunks,
			collapsedContextThreshold,
			errorPrefix: "FileDiff.revealLine"
		});
		if (trailingRegion == null || trailingRegion.renderAll) return false;
		const [, trailingStart] = getHunkLineRange(fileDiff.hunks[fileDiff.hunks.length - 1], side);
		if (lineNumber < trailingStart + trailingRegion.fromStart || lineNumber >= trailingStart + trailingRegion.rangeSize) return false;
		this.expandHunk(fileDiff.hunks.length, "up", lineNumber - (trailingStart + trailingRegion.fromStart) + 1 + expansionLineCount);
		return true;
	}
	shouldSelfHealEditSession() {
		return this.editor == null;
	}
	escalateEditSessionRender(_cause) {
		queueRender(this.handleEditSessionRender);
	}
	handleEditSessionRender = () => {
		this.rerender();
	};
	removeRenderedCode() {
		this.resizeManager.cleanUp();
		this.scrollSyncManager.cleanUp();
		this.interactionManager.cleanUp();
		this.bufferBefore?.remove();
		this.bufferBefore = void 0;
		this.bufferAfter?.remove();
		this.bufferAfter = void 0;
		this.codeUnified?.remove();
		this.codeDeletions?.remove();
		this.codeAdditions?.remove();
		this.codeColumns.cleanUp();
		this.pre?.remove();
		this.pre = void 0;
		this.appliedPreAttributes = void 0;
		this.lastRowCount = void 0;
	}
	clearAuxiliaryNodes() {
		for (const { element } of this.separatorCache.values()) element.remove();
		this.separatorCache.clear();
		for (const { element } of this.annotationCache.values()) element.remove();
		this.annotationCache.clear();
		this.gutterUtilityContent?.remove();
		this.gutterUtilityContent = void 0;
	}
	renderPlaceholder(height) {
		if (this.fileContainer == null) return false;
		this.editor?.__captureFocusForDOMReplacement();
		this.emitPostRender(true);
		this.cleanChildNodes();
		if (this.placeHolder == null) {
			const shadowRoot = this.fileContainer.shadowRoot ?? this.fileContainer.attachShadow({ mode: "open" });
			this.placeHolder = document.createElement("div");
			this.placeHolder.dataset.placeholder = "";
			shadowRoot.appendChild(this.placeHolder);
		}
		return this.setPlaceholderHeight(height);
	}
	setPlaceholderHeight(height) {
		if (this.placeHolder == null) return false;
		this.placeHolder.style.setProperty("height", `${height}px`);
		return true;
	}
	async primeHighlightCache(fileDiff = this.getInputDiff()) {
		const { workerManager } = this;
		if (fileDiff == null || workerManager == null || !workerManager.isWorkingPool() || fileDiff.cacheKey == null || isDiffPlainText(fileDiff)) return;
		const tokenizeMaxLength = this.options.tokenizeMaxLength ?? 1e5;
		if (Math.max(fileDiff.additionLines.length, fileDiff.deletionLines.length) > tokenizeMaxLength) return;
		await workerManager.primeDiffHighlightCache(fileDiff).catch((error) => {
			if (isHandledWorkerPoolError(error)) return;
			console.error(error);
		});
	}
	cleanChildNodes() {
		this.resizeManager.cleanUp();
		this.scrollSyncManager.cleanUp();
		this.interactionManager.cleanUp();
		this.clearAuxiliaryNodes();
		this.bufferAfter?.remove();
		this.bufferBefore?.remove();
		this.codeAdditions?.remove();
		this.codeDeletions?.remove();
		this.codeUnified?.remove();
		this.errorWrapper?.remove();
		this.headerElement?.remove();
		this.headerPrefix?.remove();
		this.headerFilenameSuffix?.remove();
		this.headerMetadata?.remove();
		this.headerCustom?.remove();
		this.pre?.remove();
		this.spriteSVG?.remove();
		this.themeCSSStyle?.remove();
		this.unsafeCSSStyle?.remove();
		this.bufferAfter = void 0;
		this.bufferBefore = void 0;
		this.codeColumns.cleanUp();
		this.errorWrapper = void 0;
		this.headerElement = void 0;
		this.headerPrefix = void 0;
		this.headerFilenameSuffix = void 0;
		this.headerMetadata = void 0;
		this.headerCustom = void 0;
		this.pre = void 0;
		this.spriteSVG = void 0;
		this.themeCSSStyle = void 0;
		this.appliedThemeCSS = void 0;
		this.hasAdoptedThemeCSS = false;
		this.unsafeCSSStyle = void 0;
		this.appliedUnsafeCSS = void 0;
		this.headerCache.lastRenderedHTML = void 0;
		this.lastRowCount = void 0;
		this.mounted = false;
	}
	renderSeparators(hunkData) {
		const { hunkSeparators } = this.options;
		if (this.isComponentManaged || this.fileContainer == null || typeof hunkSeparators !== "function") {
			for (const { element } of this.separatorCache.values()) element.remove();
			this.separatorCache.clear();
			return;
		}
		const staleSeparators = new Map(this.separatorCache);
		for (const hunk of hunkData) {
			const id = hunk.slotName;
			let cache = this.separatorCache.get(id);
			if (cache == null || !areHunkDataEqual(hunk, cache.hunkData)) {
				cache?.element.remove();
				const element = document.createElement("div");
				element.style.display = "contents";
				element.slot = hunk.slotName;
				const child = hunkSeparators(hunk, this);
				if (child != null) element.appendChild(child);
				this.fileContainer.appendChild(element);
				cache = {
					element,
					hunkData: hunk
				};
				this.separatorCache.set(id, cache);
			}
			staleSeparators.delete(id);
		}
		for (const [id, { element }] of staleSeparators.entries()) {
			this.separatorCache.delete(id);
			element.remove();
		}
	}
	renderAnnotations() {
		if (this.isComponentManaged || this.fileContainer == null) {
			for (const { element } of this.annotationCache.values()) element.remove();
			this.annotationCache.clear();
			return;
		}
		const staleAnnotations = new Map(this.annotationCache);
		const { renderedData, options: { renderAnnotation } } = this;
		if (renderAnnotation != null && renderedData != null) {
			const { fileDiff, lineAnnotations } = renderedData;
			for (const [index, annotation] of lineAnnotations.entries()) {
				const name = this.getAnnotationSlotName(annotation);
				const id = `${index}-${name}`;
				let cache = this.annotationCache.get(id);
				if (cache == null || cache.fileDiff !== fileDiff || !areDiffLineAnnotationsEqual(annotation, cache.annotation)) {
					cache?.element.remove();
					const content = renderAnnotation(annotation, fileDiff);
					if (content == null) continue;
					cache = {
						element: createAnnotationWrapperNode(name),
						annotation,
						fileDiff
					};
					cache.element.appendChild(content);
					this.fileContainer.appendChild(cache.element);
					this.annotationCache.set(id, cache);
				}
				staleAnnotations.delete(id);
			}
		}
		for (const [id, { element }] of staleAnnotations.entries()) {
			this.annotationCache.delete(id);
			element.remove();
		}
	}
	renderGutterUtility() {
		const { renderGutterUtility } = this.options;
		if (this.fileContainer == null || renderGutterUtility == null) {
			this.gutterUtilityContent?.remove();
			this.gutterUtilityContent = void 0;
			return;
		}
		const element = renderGutterUtility(this.interactionManager.getHoveredLine);
		if (element != null && this.gutterUtilityContent != null) return;
		else if (element == null) {
			this.gutterUtilityContent?.remove();
			this.gutterUtilityContent = void 0;
			return;
		}
		const gutterUtilityContent = createGutterUtilityContentNode();
		gutterUtilityContent.appendChild(element);
		this.fileContainer.appendChild(gutterUtilityContent);
		this.gutterUtilityContent = gutterUtilityContent;
	}
	getOrCreateFileContainer(fileContainer, parentNode) {
		const { fileContainer: previousContainer } = this;
		const nextContainer = fileContainer ?? previousContainer ?? document.createElement("diffs-container");
		const containerChanged = previousContainer !== nextContainer;
		if (previousContainer != null && containerChanged) this.editor?.__captureFocusForDOMReplacement();
		if (containerChanged) this.emitPostRender(true);
		if (previousContainer == null) this.subscribeToChanges();
		this.fileContainer = nextContainer;
		if (previousContainer != null && containerChanged) {
			this.headerCache.lastRenderedHTML = void 0;
			this.headerElement = void 0;
		}
		if (parentNode != null && this.fileContainer.parentNode !== parentNode) parentNode.appendChild(this.fileContainer);
		if (containerChanged) this.adoptReusableShellElements(this.fileContainer);
		return this.fileContainer;
	}
	adoptReusableShellElements(fileContainer) {
		const { shadowRoot } = fileContainer;
		if (shadowRoot == null) return;
		for (const element of shadowRoot.children) if (element instanceof SVGElement) this.spriteSVG ??= element;
		else if (isStyleNode(element) && element.hasAttribute("data-theme-css")) {
			this.themeCSSStyle ??= element;
			this.hasAdoptedThemeCSS = true;
		} else if (isStyleNode(element) && element.hasAttribute("data-unsafe-css")) {
			this.unsafeCSSStyle ??= element;
			this.appliedUnsafeCSS ??= this.options.unsafeCSS ?? void 0;
		}
	}
	ensureSpriteSVG(fileContainer) {
		const shadowRoot = fileContainer.shadowRoot ?? fileContainer.attachShadow({ mode: "open" });
		this.spriteSVG ??= createSVGSpriteElement();
		if (this.spriteSVG != null && this.spriteSVG.parentNode !== shadowRoot) shadowRoot.appendChild(this.spriteSVG);
	}
	getOrCreatePreNode(container) {
		const shadowRoot = container.shadowRoot ?? container.attachShadow({ mode: "open" });
		if (this.pre == null) {
			this.pre = document.createElement("pre");
			this.appliedPreAttributes = void 0;
			this.codeColumns.cleanUp();
			shadowRoot.appendChild(this.pre);
			this.managersDirty = true;
		} else if (this.pre.parentNode !== shadowRoot) {
			this.editor?.__captureFocusForDOMReplacement();
			shadowRoot.appendChild(this.pre);
			this.appliedPreAttributes = void 0;
			this.managersDirty = true;
		}
		this.placeHolder?.remove();
		this.placeHolder = void 0;
		return this.pre;
	}
	syncCodeNodesFromPre(pre) {
		this.codeColumns.cleanUp();
		for (const child of Array.from(pre.children)) {
			if (!(child instanceof HTMLElement)) continue;
			if (child.hasAttribute("data-unified")) this.codeUnified = child;
			else if (child.hasAttribute("data-deletions")) this.codeDeletions = child;
			else if (child.hasAttribute("data-additions")) this.codeAdditions = child;
		}
	}
	applyHeaderToDOM(headerAST, container, fileDiff) {
		this.cleanupErrorWrapper();
		this.placeHolder?.remove();
		this.placeHolder = void 0;
		const { headerCache: { fileDiff: cachedHeaderDiff, html: cachedHeaderHTML, lastRenderedHTML, messagesVersion: cachedMessagesVersion } } = this;
		const editSessionDiff = this.editSession?.diff;
		const { version: messagesVersion } = i18n;
		const headerHTML = (fileDiff !== editSessionDiff && cachedMessagesVersion === messagesVersion && areDiffTargetsEqual(cachedHeaderDiff, fileDiff) ? cachedHeaderHTML : void 0) ?? hastToHtml(headerAST);
		this.headerCache.html = headerHTML;
		this.headerCache.fileDiff = fileDiff;
		this.headerCache.messagesVersion = messagesVersion;
		if (headerHTML !== lastRenderedHTML) {
			const tempDiv = document.createElement("div");
			tempDiv.innerHTML = headerHTML;
			const newHeader = tempDiv.firstElementChild;
			if (!(newHeader instanceof HTMLElement)) return;
			if (this.headerElement != null) container.shadowRoot?.replaceChild(newHeader, this.headerElement);
			else container.shadowRoot?.prepend(newHeader);
			this.headerElement = newHeader;
			this.headerCache.lastRenderedHTML = headerHTML;
		}
		if (this.isComponentManaged) return;
		const { renderCustomHeader, renderHeaderPrefix, renderHeaderFilenameSuffix, renderHeaderMetadata } = this.options;
		if (renderCustomHeader != null) {
			const content = renderCustomHeader(fileDiff) ?? void 0;
			this.headerCustom = this.upsertHeaderSlotElement(container, this.headerCustom, CUSTOM_HEADER_SLOT_ID, content);
			this.headerPrefix?.remove();
			this.headerFilenameSuffix?.remove();
			this.headerMetadata?.remove();
			this.headerPrefix = void 0;
			this.headerFilenameSuffix = void 0;
			this.headerMetadata = void 0;
			return;
		}
		const prefix = renderHeaderPrefix?.(fileDiff) ?? void 0;
		const suffix = renderHeaderFilenameSuffix?.(fileDiff) ?? void 0;
		const content = renderHeaderMetadata?.(fileDiff) ?? void 0;
		this.headerPrefix = this.upsertHeaderSlotElement(container, this.headerPrefix, HEADER_PREFIX_SLOT_ID, prefix);
		this.headerFilenameSuffix = this.upsertHeaderSlotElement(container, this.headerFilenameSuffix, HEADER_FILENAME_SUFFIX_SLOT_ID, suffix);
		this.headerMetadata = this.upsertHeaderSlotElement(container, this.headerMetadata, HEADER_METADATA_SLOT_ID, content);
		this.headerCustom?.remove();
		this.headerCustom = void 0;
	}
	clearReusableHeader() {
		this.headerCache.html = void 0;
		this.headerCache.fileDiff = void 0;
	}
	clearHeaderSlots() {
		this.headerPrefix?.remove();
		this.headerFilenameSuffix?.remove();
		this.headerMetadata?.remove();
		this.headerCustom?.remove();
		this.headerPrefix = void 0;
		this.headerFilenameSuffix = void 0;
		this.headerMetadata = void 0;
		this.headerCustom = void 0;
	}
	upsertHeaderSlotElement(container, current, slot, content) {
		if (content == null) {
			current?.remove();
			return;
		}
		const element = current ?? this.createHeaderSlotElement(slot);
		if (current == null) container.appendChild(element);
		this.replaceHeaderSlotContent(element, content);
		return element;
	}
	replaceHeaderSlotContent(element, content) {
		element.replaceChildren();
		if (content instanceof Element) element.appendChild(content);
		else element.innerText = `${content}`;
	}
	createHeaderSlotElement(slot) {
		const element = document.createElement("div");
		element.slot = slot;
		return element;
	}
	injectUnsafeCSS() {
		const { unsafeCSS } = this.options;
		this.pre?.toggleAttribute("data-custom-styles", Boolean(unsafeCSS));
		const shadowRoot = this.fileContainer?.shadowRoot;
		if (shadowRoot == null) return;
		if (unsafeCSS == null || unsafeCSS === "") {
			if (this.unsafeCSSStyle != null) {
				this.unsafeCSSStyle.remove();
				this.unsafeCSSStyle = void 0;
			}
			this.appliedUnsafeCSS = void 0;
			return;
		}
		if (this.unsafeCSSStyle?.parentNode === shadowRoot && this.appliedUnsafeCSS === unsafeCSS) return;
		this.unsafeCSSStyle ??= createUnsafeCSSStyleNode();
		if (this.unsafeCSSStyle.parentNode !== shadowRoot) shadowRoot.appendChild(this.unsafeCSSStyle);
		this.unsafeCSSStyle.textContent = wrapUnsafeCSS(unsafeCSS);
		this.appliedUnsafeCSS = unsafeCSS;
	}
	applyThemeState(container, themeStyles, themeType, baseThemeType) {
		if (themeStyles === "") return;
		const shadowRoot = container.shadowRoot ?? container.attachShadow({ mode: "open" });
		const effectiveThemeType = baseThemeType ?? themeType;
		const currentTheme = this.getTheme();
		const theme = typeof currentTheme === "string" ? currentTheme : { ...currentTheme };
		const scrollbarGutter = getMeasuredScrollbarGutter(shadowRoot);
		if (this.themeCSSStyle?.parentNode === shadowRoot && this.appliedThemeCSS?.themeStyles === themeStyles && this.appliedThemeCSS.themeType === effectiveThemeType && this.appliedThemeCSS.scrollbarGutter === scrollbarGutter) {
			this.appliedThemeCSS.theme = theme;
			return;
		}
		if (this.hasAdoptedThemeCSS && this.themeCSSStyle?.parentNode === shadowRoot) {
			this.hasAdoptedThemeCSS = false;
			this.appliedThemeCSS = {
				theme,
				themeStyles,
				themeType: effectiveThemeType,
				baseThemeType,
				scrollbarGutter
			};
			return;
		}
		this.themeCSSStyle = upsertHostThemeStyle({
			shadowRoot,
			currentNode: this.themeCSSStyle,
			themeCSS: wrapThemeCSS(themeStyles, effectiveThemeType, scrollbarGutter)
		});
		this.appliedThemeCSS = this.themeCSSStyle != null ? {
			theme,
			themeStyles,
			themeType: effectiveThemeType,
			baseThemeType,
			scrollbarGutter
		} : void 0;
	}
	hydrateMeasuredScrollbar() {
		const shadowRoot = this.fileContainer?.shadowRoot;
		if (shadowRoot == null || this.themeCSSStyle == null) return;
		this.themeCSSStyle.textContent = patchScrollbarGutterSize(this.themeCSSStyle.textContent ?? "", getMeasuredScrollbarGutter(shadowRoot));
	}
	shouldGuardRebuildScroll() {
		return this.editor != null && isSafari();
	}
	applyHunksToDOM(pre, result) {
		if (this.shouldGuardRebuildScroll()) guardWebKitScrollDuringRebuild(pre, () => this.replaceCodeColumns(pre, result));
		else this.replaceCodeColumns(pre, result);
	}
	writeColumn(code, specs, patched, { rowCount, allRowsChanged }) {
		let columns = this.getColumnPair(code);
		if (columns == null) {
			columns = this.createColumns(code, rowCount);
			this.managersDirty = true;
		} else if (rowCount !== this.lastRowCount) {
			columns.gutter.style.setProperty("grid-row", `span ${rowCount}`);
			columns.content.style.setProperty("grid-row", `span ${rowCount}`);
		}
		let reconciler = this.columnReconcilers.get(code);
		if (reconciler == null) {
			reconciler = new ColumnReconciler(columns.gutter, columns.content);
			this.columnReconcilers.set(code, reconciler);
			if (!allRowsChanged && columns.content.childElementCount > 0) reconciler.adopt(specs);
		}
		if (allRowsChanged) {
			reconciler.replaceAll(specs);
			for (const spec of specs) this.changedRowKeys.push(spec.key);
			this.interactionManager.setSelectionDirty();
			this.managersDirty = true;
		} else this.recordRowsWritten(reconciler.reconcile(specs, patched));
	}
	removeStaleRows(code, specs) {
		if (code == null || specs == null) return;
		this.columnReconcilers.get(code)?.removeStale(specs);
	}
	createColumns(code, rowCount) {
		const gutter = createGutterWrapper();
		gutter.properties.style = `grid-row: span ${rowCount}`;
		code.innerHTML = hastToHtml([gutter, createContentColumn([], rowCount)]);
		const columns = this.getColumnPair(code);
		if (columns == null) throw new Error("FileDiff.createColumns: the columns did not parse");
		return columns;
	}
	replaceCodeColumns(pre, result) {
		const { overflow = "scroll" } = this.options;
		const containerSize = (this.options.hunkSeparators ?? "line-info") === "line-info";
		const rowSpan = overflow === "wrap" ? result.rowCount : void 0;
		this.cleanupErrorWrapper();
		this.applyPreNodeAttributes(pre, result);
		this.changedRowKeys = [];
		let shouldReplace = false;
		const codeElements = [];
		const { unified, deletions, additions } = result.columns;
		const { patched } = result;
		this.editor?.__captureFocusForDOMReplacement();
		if (!result.allRowsChanged && patched == null) {
			this.removeStaleRows(this.codeUnified, unified);
			this.removeStaleRows(this.codeDeletions, deletions);
			this.removeStaleRows(this.codeAdditions, additions);
		}
		if (unified != null) {
			shouldReplace = this.codeUnified == null || this.codeAdditions != null || this.codeDeletions != null;
			this.codeDeletions?.remove();
			this.codeDeletions = void 0;
			this.codeAdditions?.remove();
			this.codeAdditions = void 0;
			this.codeUnified = getOrCreateCodeNode({
				code: this.codeUnified,
				columnType: "unified",
				rowSpan,
				containerSize
			});
			this.writeColumn(this.codeUnified, unified, patched?.unified, result);
			codeElements.push(this.codeUnified);
		} else if (deletions != null || additions != null) {
			if (deletions != null) {
				shouldReplace = this.codeDeletions == null || this.codeUnified != null;
				this.codeUnified?.remove();
				this.codeUnified = void 0;
				this.codeDeletions = getOrCreateCodeNode({
					code: this.codeDeletions,
					columnType: "deletions",
					rowSpan,
					containerSize
				});
				this.writeColumn(this.codeDeletions, deletions, patched?.deletions, result);
				codeElements.push(this.codeDeletions);
			} else {
				this.codeDeletions?.remove();
				this.codeDeletions = void 0;
			}
			if (additions != null) {
				shouldReplace = shouldReplace || this.codeAdditions == null || this.codeUnified != null;
				this.codeUnified?.remove();
				this.codeUnified = void 0;
				this.codeAdditions = getOrCreateCodeNode({
					code: this.codeAdditions,
					columnType: "additions",
					rowSpan,
					containerSize
				});
				this.writeColumn(this.codeAdditions, additions, patched?.additions, result);
				codeElements.push(this.codeAdditions);
			} else {
				this.codeAdditions?.remove();
				this.codeAdditions = void 0;
			}
		} else {
			this.codeUnified?.remove();
			this.codeDeletions?.remove();
			this.codeAdditions?.remove();
			this.codeColumns.cleanUp();
		}
		if (codeElements.length === 0) pre.textContent = "";
		else if (shouldReplace) {
			pre.replaceChildren(...codeElements);
			this.managersDirty = true;
		}
		this.lastRowCount = result.rowCount;
	}
	editorColumns() {
		const code = this.codeAdditions ?? this.codeUnified;
		const pair = this.getColumnPair(code);
		if (code == null || pair == null) return;
		return {
			code,
			gutter: pair.gutter,
			content: pair.content,
			deletions: this.getColumnPair(this.codeDeletions)
		};
	}
	getColumnPair(code) {
		if (code == null) return;
		const gutter = code.children[0];
		const content = code.children[1];
		if (!(gutter instanceof HTMLElement) || !(content instanceof HTMLElement) || gutter.dataset.gutter == null || content.dataset.content == null) return;
		return {
			gutter,
			content
		};
	}
	updateBuffers(renderRange) {
		if (this.pre != null) this.applyBuffers(this.pre, renderRange);
	}
	applyBuffers(pre, renderRange) {
		if (renderRange == null || this.shouldDisableVirtualizationBuffers()) {
			if (this.bufferBefore != null) {
				this.bufferBefore.remove();
				this.bufferBefore = void 0;
			}
			if (this.bufferAfter != null) {
				this.bufferAfter.remove();
				this.bufferAfter = void 0;
			}
			return;
		}
		if (renderRange.bufferBefore > 0) {
			if (this.bufferBefore == null) {
				this.bufferBefore = document.createElement("div");
				this.bufferBefore.dataset.virtualizerBuffer = "before";
				pre.before(this.bufferBefore);
			}
			this.bufferBefore.style.setProperty("height", `${renderRange.bufferBefore}px`);
			this.bufferBefore.style.setProperty("contain", "strict");
		} else if (this.bufferBefore != null) {
			this.bufferBefore.remove();
			this.bufferBefore = void 0;
		}
		if (renderRange.bufferAfter > 0) {
			if (this.bufferAfter == null) {
				this.bufferAfter = document.createElement("div");
				this.bufferAfter.dataset.virtualizerBuffer = "after";
				pre.after(this.bufferAfter);
			}
			this.bufferAfter.style.setProperty("height", `${renderRange.bufferAfter}px`);
			this.bufferAfter.style.setProperty("contain", "strict");
		} else if (this.bufferAfter != null) {
			this.bufferAfter.remove();
			this.bufferAfter = void 0;
		}
	}
	shouldDisableVirtualizationBuffers() {
		return this.options.disableVirtualizationBuffers ?? false;
	}
	applyPreNodeAttributes(pre, { columns, totalLines }, customProperties) {
		const { diffIndicators = "bars", disableBackground = false, disableLineNumbers = false, overflow = "scroll", diffStyle = "split" } = this.options;
		const preProperties = {
			type: "diff",
			diffIndicators,
			disableBackground,
			disableLineNumbers,
			overflow,
			split: diffStyle === "unified" ? false : columns.additions != null && columns.deletions != null,
			totalLines,
			customProperties
		};
		if (arePrePropertiesEqual(preProperties, this.appliedPreAttributes)) return;
		setPreNodeProperties(pre, preProperties);
		this.appliedPreAttributes = preProperties;
	}
	applyErrorToDOM(error, container) {
		this.cleanupErrorWrapper();
		this.pre?.remove();
		this.pre = void 0;
		this.appliedPreAttributes = void 0;
		const shadowRoot = container.shadowRoot ?? container.attachShadow({ mode: "open" });
		this.errorWrapper ??= document.createElement("div");
		this.errorWrapper.dataset.errorWrapper = "";
		this.errorWrapper.textContent = "";
		shadowRoot.appendChild(this.errorWrapper);
		const errorMessage = document.createElement("div");
		errorMessage.dataset.errorMessage = "";
		errorMessage.innerText = error.message;
		this.errorWrapper.appendChild(errorMessage);
		const errorStack = document.createElement("pre");
		errorStack.dataset.errorStack = "";
		errorStack.innerText = error.stack ?? "No Error Stack";
		this.errorWrapper.appendChild(errorStack);
	}
	cleanupErrorWrapper() {
		this.errorWrapper?.remove();
		this.errorWrapper = void 0;
	}
};
function separatorMessage(state) {
	return i18n.t(state === "error" ? "failedToLoadUnchangedLines" : "loadingUnchangedLines");
}
function announceSeparatorFeedback({ status, state }) {
	const message = separatorMessage(state);
	if (status.textContent !== message) status.textContent = message;
}
function renderSeparatorFeedback(row, feedback, clickedColumn) {
	const loading = feedback?.state === "loading" && clickedColumn;
	const failed = feedback?.state === "error";
	row.toggleAttribute("data-separator-loading", loading);
	row.toggleAttribute("data-separator-error", failed);
	const label = row.querySelector("[data-unmodified-lines]");
	if (label == null) return;
	if (failed || loading) {
		const message = separatorMessage(feedback.state);
		label.dataset.originalLabel ??= label.textContent;
		if (label.textContent !== message) label.textContent = message;
	} else if (label.dataset.originalLabel != null) {
		label.textContent = label.dataset.originalLabel;
		delete label.dataset.originalLabel;
	}
}
function getAdditionFile(fileDiff) {
	return {
		name: fileDiff.name,
		lang: fileDiff.lang,
		contents: fileDiff.additionLines.join("")
	};
}
function areOptionalFilesEqual(fileA, fileB) {
	if (fileA == null || fileB == null) return fileA == null && fileB == null;
	return areFilesEqual(fileA, fileB);
}
function hasDiffContent({ fileDiff, oldFile, newFile }) {
	return fileDiff != null && fileDiff.hunks.length > 0 || oldFile != null || newFile != null;
}
function hasDiffHeaderContent({ fileDiff, oldFile, newFile }) {
	return fileDiff != null || oldFile != null || newFile != null;
}
function shouldRenderCode(pre, hasContent, collapsed = false) {
	return !collapsed && pre == null && hasContent;
}
function shouldRenderHeader(headerElement, hasContent, disableFileHeader = false) {
	return headerElement == null && hasContent && !disableFileHeader;
}
// node_modules/@pierre/diffs/dist/highlighter/themes/createCSSVariablesTheme.js
/** A CSS palette shared by TextMate scopes and Highlights syntax categories. */
function createCSSVariablesTheme({ name = "css-variables", variablePrefix = "--diffs-", variableDefaults = {}, fontStyle = true } = {}) {
	const variable = (key) => {
		const fallback = variableDefaults[key];
		return `var(${variablePrefix}${key}${fallback != null && fallback !== "" ? `, ${fallback}` : ""})`;
	};
	const fg = variable("foreground");
	const bg = variable("background");
	const colors = {
		"editor.foreground": fg,
		"editor.background": bg
	};
	for (const color of [
		"black",
		"red",
		"green",
		"yellow",
		"blue",
		"magenta",
		"cyan",
		"white"
	]) {
		const title = color[0].toUpperCase() + color.slice(1);
		colors[`terminal.ansi${title}`] = variable(`ansi-${color}`);
		colors[`terminal.ansiBright${title}`] = variable(`ansi-bright-${color}`);
	}
	const syntax = {
		comment: "token-comment",
		string: "token-string-expression",
		"string.escape": "token-constant",
		"text.literal": "token-string",
		keyword: "token-keyword",
		operator: "token-keyword",
		preproc: "token-keyword",
		boolean: "token-constant",
		number: "token-constant",
		constant: "token-constant",
		property: "token-constant",
		"property.json_key": "token-keyword",
		"variable.special": "token-constant",
		"variable.parameter": "token-parameter",
		function: "token-function",
		constructor: "token-function",
		type: "token-function",
		attribute: "token-function",
		tag: "token-string-expression",
		punctuation: "token-punctuation",
		link_text: "token-link",
		link_uri: "token-link",
		"diff.plus": "token-inserted",
		"diff.minus": "token-deleted"
	};
	if (fontStyle) {
		syntax.emphasis = { font_style: "italic" };
		syntax["emphasis.strong"] = { font_weight: 700 };
		syntax.title = { font_weight: 700 };
	}
	return {
		name,
		type: "dark",
		fg,
		bg,
		colors,
		cssVariables: {
			name,
			variablePrefix,
			variableDefaults,
			fontStyle
		},
		zed: {
			name,
			appearance: "dark",
			cssVariables: {
				prefix: variablePrefix,
				defaults: variableDefaults
			},
			style: {
				"editor.foreground": "foreground",
				"editor.background": "background",
				syntax
			}
		}
	};
}
// node_modules/@pierre/diffs/dist/highlighter/themes/registerCustomTheme.js
function registerCustomTheme(themeName, loader, type = "textmate") {
	const themes = customThemes.get(themeName) ?? {};
	if (themes[type] != null) {
		console.error("SharedHighlight.registerCustomTheme: theme name and type already registered", themeName, type);
		return;
	}
	themes[type] = loader;
	customThemes.set(themeName, themes);
}
// node_modules/@pierre/diffs/dist/highlighter/themes/registerCustomCSSVariableTheme.js
function registerCustomCSSVariableTheme(name, variableDefaults, fontStyle = false) {
	const theme = createCSSVariablesTheme({
		name,
		variablePrefix: formatCSSVariablePrefix("global"),
		variableDefaults,
		fontStyle
	});
	registerCustomTheme(name, () => Promise.resolve(theme), "diffs");
}
// src/app/panel/diffs-theme.ts
var THEME_NAME = "tabsh";
var DIFFS_VARIABLES = {
	foreground: "var(--foreground)",
	background: "var(--background)",
	"token-comment": "var(--syntax-comment)",
	"token-keyword": "var(--syntax-keyword)",
	"token-string": "var(--syntax-string)",
	"token-string-expression": "var(--syntax-string)",
	"token-constant": "var(--syntax-constant)",
	"token-function": "var(--syntax-function)",
	"token-parameter": "var(--syntax-parameter)",
	"token-punctuation": "var(--syntax-punctuation)",
	"token-link": "var(--syntax-link)",
	"token-inserted": "var(--syntax-inserted)",
	"token-deleted": "var(--syntax-deleted)"
};
// src/app/panel/lang.ts
var BY_EXTENSION = {
	ts: "typescript",
	tsx: "tsx",
	js: "javascript",
	json: "json",
	css: "css",
	py: "python",
	go: "go",
	rs: "rust",
	yaml: "yaml",
	yml: "yaml"
};
function langOf(path) {
	const name = path.slice(path.lastIndexOf("/") + 1);
	const dot = name.lastIndexOf(".");
	if (dot <= 0) return "text";
	return BY_EXTENSION[name.slice(dot + 1).toLowerCase()] ?? "text";
}
// src/app/panel/diffs.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div class=change-diff>`);
registerCustomCSSVariableTheme(THEME_NAME, DIFFS_VARIABLES, false);
function sectionsOf(patch) {
	const out = /* @__PURE__ */ new Map();
	for (const p of parsePatchFiles(patch)) for (const f of p.files) out.set(f.name, {
		...f,
		lang: langOf(f.name)
	});
	return out;
}
function DiffBody(props) {
	let drawn;
	const host = getNextElement(_tmpl$);
	const [near, setNear] = createSignal(false);
	const options = (diffStyle) => ({
		theme: THEME_NAME,
		diffStyle,
		disableFileHeader: true
	});
	createEffect(() => near() ? {
		diffStyle: props.diffStyle,
		section: props.section
	} : null, (want) => {
		if (!want) return;
		if (!drawn) {
			drawn = new FileDiff(options(want.diffStyle));
			drawn.render({
				fileDiff: want.section,
				containerWrapper: host
			});
		} else if (drawn.options.diffStyle !== want.diffStyle) {
			drawn.setOptions(options(want.diffStyle));
			drawn.rerender();
		}
	});
	const watch = new IntersectionObserver((entries) => {
		if (!entries.some((e) => e.isIntersecting)) return;
		watch.disconnect();
		setNear(true);
	}, { rootMargin: "300px" });
	watch.observe(host);
	onCleanup(() => {
		watch.disconnect();
		drawn?.cleanUp();
	});
	return host;
}
export { DiffBody, sectionsOf };
