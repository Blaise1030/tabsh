const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/dist.CLVYvPA1.js","_astro/dist.BoO_W3VH.js","_astro/dist.CM_1ZPGA.js","_astro/dist.CiO0AQI-.js","_astro/dist.2opGZ206.js","_astro/dist.CTU5SQqV.js","_astro/dist.CR2M_hvf.js","_astro/dist.aYlJblkI.js","_astro/dist.C_-ihAdY.js","_astro/dist.DCJZY7PL.js","_astro/dist.m0pXVdIw.js","_astro/dist.BLKlpdV7.js","_astro/dist.BODgzNKT.js","_astro/dist.KsfkRoxj.js","_astro/dist.DFLO2lUY.js"])))=>i.map(i=>d[i]);
import { E as template, _ as ref, b as scope, d as getNextElement, f as getNextMarker, h as memo, m as insert, s as className, u as effect, v as render, w as spread, x as setAttribute, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { J as untrack, c as createComponent, d as createMemo, j as onSettled, m as createRoot, n as For, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { E as here, N as cn, T as go, a as formatSize, c as readFile, f as icons, h as dirtyFiles, i as fileVersion, j as Button, l as saveFile, n as displayPath, o as fromDisk$1, s as rawBlobUrl, t as FileError, u as toDisk, x as setDirtyFiles } from "./api.DK9Bnme3.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { t as isMac } from "./dom.zJtoOL51.js";
import { $ as showDialog, A as syntaxHighlighting, B as dropCursor, Ct as countColumn, E as indentUnit, F as ViewPlugin, G as highlightActiveLineGutter, H as getPanel, I as WidgetType, J as keymap, K as highlightSpecialChars, L as activateHover, M as Decoration, N as Direction, O as matchBrackets, Ot as tags, P as EditorView, Q as runScopeHandlers, R as crosshairCursor, S as getIndentation, St as combineConfig, T as indentString, Tt as fromCodePoint, V as getDialog, W as highlightActiveLine, Y as lineNumbers, Z as rectangularSelection, _t as StateField, at as ChangeSet, bt as codePointAt, c as StreamLanguage, ct as EditorSelection, et as showPanel, f as defaultHighlightStyle, ft as Prec, g as foldGutter, gt as StateEffect, it as ChangeDesc, j as syntaxTree, jt as NodeProp, l as bracketMatching, lt as EditorState, mt as RangeSetBuilder, n as IndentContext, nt as crelt, ot as CharCategory, q as hoverTooltip, rt as Annotation, st as Compartment, t as HighlightStyle, ut as Facet, v as foldKeymap, vt as Text, w as indentOnInput, wt as findClusterBreak, x as getIndentUnit, xt as codePointSize, yt as Transaction, z as drawSelection } from "./dist.CiO0AQI-.js";
import { i as closeBracketsKeymap, n as autocompletion, o as completionKeymap, r as closeBrackets } from "./dist.2opGZ206.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
// src/app/files/comments.ts
var HIDDEN = /[\p{Cc}\p{Cf}\u{E0000}-\u{E007F}\u{115F}\u{1160}\u{3164}\u{FFA0}]|[\u{FE00}-\u{FE0F}]|[\u{E0100}-\u{E01EF}]|\u{034F}/gu;
function oneLine(s, max) {
	const text = s.replace(HIDDEN, " ").replace(/\s+/g, " ").trim();
	const chars = Array.from(text);
	return chars.length > max ? `${chars.slice(0, max - 1).join("")}…` : text;
}
var QUOTE_MAX = 200;
var NOTE_MAX = 2e3;
var PATH_MAX = 1e3;
var linesLabel = (c) => c.fromLine === c.toLine ? `line ${c.fromLine}` : `lines ${c.fromLine}-${c.toLine}`;
var shortLines = (c) => c.fromLine === c.toLine ? `L${c.fromLine}` : `L${c.fromLine}-${c.toLine}`;
function quoteParts(raw) {
	const text = raw.replace(/\r\n/g, "\n").trim();
	const breakAt = text.indexOf("\n");
	return {
		lead: (breakAt < 0 ? text : text.slice(0, breakAt)).replace(/^#{1,6}\s+/, "").trim(),
		rest: breakAt < 0 ? "" : text.slice(breakAt + 1).trim()
	};
}
var newlines = (s) => s.split("\n").length - 1;
var esc = (s) => s.replace(/[&<>"]/g, (ch) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;"
})[ch] ?? ch);
function placeTokens(src, tokens, base = 0) {
	walkTokens(src, tokens, base);
}
function walkTokens(src, tokens, base) {
	let cursor = base;
	for (const t of tokens) {
		if (t.raw) {
			const at = src.indexOf(t.raw, cursor);
			const start = at < 0 ? cursor : at;
			t.srcFrom = start;
			t.srcTo = start + t.raw.length;
		}
		const origin = t.srcFrom ?? cursor;
		let child = origin;
		if (t.tokens?.length) child = walkTokens(src, t.tokens, origin);
		if (t.items?.length) child = walkTokens(src, t.items, origin);
		if (t.header?.length) child = walkTokens(src, t.header, origin);
		if (t.rows) for (const row of t.rows) child = walkTokens(src, row, child);
		cursor = t.srcTo ?? child;
	}
	return cursor;
}
var sourceSpan = (token, html) => token.srcFrom == null || token.srcTo == null ? html : `<span class="src" data-from="${token.srcFrom}" data-to="${token.srcTo}">${html}</span>`;
function withSourceSpans(m) {
	const renderer = new m.Renderer();
	const renderText = renderer.text.bind(renderer);
	const renderCode = renderer.codespan.bind(renderer);
	renderer.text = (token) => {
		const html = renderText(token);
		return token.tokens?.length ? html : sourceSpan(token, html);
	};
	renderer.codespan = (token) => sourceSpan(token, renderCode(token));
	return {
		lexer: (src) => m.lexer(src),
		parser: (tokens) => m.parser(tokens, { renderer })
	};
}
function caretInSpan(spanFrom, spanTo, renderedLength, offset) {
	const at = Math.max(0, Math.min(offset, renderedLength));
	if (renderedLength === spanTo - spanFrom) return spanFrom + at;
	return at === 0 ? spanFrom : spanTo;
}
function sourceQuote(src, from, to) {
	if (from < 0 || to > src.length || from >= to) return null;
	const quote = src.slice(from, to);
	if (!quote.trim()) return null;
	return {
		quote,
		from,
		to,
		fromLine: lineAt(src, from),
		toLine: lineAt(src, to - 1)
	};
}
function lineAt(src, index) {
	let line = 1;
	const end = Math.min(Math.max(index, 0), src.length);
	for (let i = 0; i < end; i++) if (src.charCodeAt(i) === 10) line++;
	return line;
}
function previewHtml(m, src, comments) {
	const live = comments.filter((c) => !c.lost);
	let line = 1;
	let cursor = 0;
	let out = "";
	for (const t of m.lexer(src)) {
		placeTokens(src, [t], cursor);
		cursor = t.srcTo ?? cursor;
		const to = line + newlines(t.raw.replace(/\n+$/, ""));
		const html = t.type === "space" || t.type === "def" ? "" : m.parser([t]);
		const hit = live.filter((c) => c.fromLine <= to && c.toLine >= line);
		if (html && hit.length) {
			const notes = hit.map((c) => `<p class="tabsh-comment-note"><span class="tabsh-comment-quote">“${esc(oneLine(c.quote, QUOTE_MAX))}”</span>${esc(oneLine(c.note, NOTE_MAX))}</p>`).join("");
			out += t.type === "html" ? notes + html : `<div class="tabsh-comment">${notes}${html}</div>`;
		} else out += html;
		line += newlines(t.raw);
	}
	return out;
}
function commentMessage(path, comments) {
	return [`Make these changes to ${oneLine(path, PATH_MAX)} for me:`, ...comments.map((c) => `- ${linesLabel(c)}, "${oneLine(c.quote, QUOTE_MAX)}": ${oneLine(c.note, NOTE_MAX)}`)].join("\n");
}
function projectMessage(files) {
	return files.filter((f) => f.comments.length).map((f) => commentMessage(f.path, f.comments)).join("\n\n");
}
function mapComments(doc, changes, comments) {
	if (changes.empty) return comments.slice();
	const next = changes.apply(doc);
	return comments.map((c) => {
		if (c.lost) return c;
		const from = changes.mapPos(c.from, 1);
		const to = changes.mapPos(c.to, -1);
		if (from >= to || next.sliceString(from, to) !== c.quote) return {
			...c,
			lost: true
		};
		return {
			...c,
			from,
			to,
			fromLine: next.lineAt(from).number,
			toLine: next.lineAt(to - 1).number
		};
	});
}
// node_modules/@codemirror/commands/dist/index.js
/**
Comment or uncomment the current selection. Will use line comments
if available, otherwise falling back to block comments.
*/
var toggleComment = (target) => {
	let { state } = target, line = state.doc.lineAt(state.selection.main.from), config = getConfig(target.state, line.from);
	return config.line ? toggleLineComment(target) : config.block ? toggleBlockCommentByLine(target) : false;
};
function command(f, option) {
	return ({ state, dispatch }) => {
		if (state.readOnly) return false;
		let tr = f(option, state);
		if (!tr) return false;
		dispatch(state.update(tr));
		return true;
	};
}
/**
Comment or uncomment the current selection using line comments.
The line comment syntax is taken from the
[`commentTokens`](https://codemirror.net/6/docs/ref/#commands.CommentTokens) [language
data](https://codemirror.net/6/docs/ref/#state.EditorState.languageDataAt).
*/
var toggleLineComment = /*@__PURE__*/ command(changeLineComment, 0);
/**
Comment or uncomment the current selection using block comments.
The block comment syntax is taken from the
[`commentTokens`](https://codemirror.net/6/docs/ref/#commands.CommentTokens) [language
data](https://codemirror.net/6/docs/ref/#state.EditorState.languageDataAt).
*/
var toggleBlockComment = /*@__PURE__*/ command(changeBlockComment, 0);
/**
Comment or uncomment the lines around the current selection using
block comments.
*/
var toggleBlockCommentByLine = /*@__PURE__*/ command((o, s) => changeBlockComment(o, s, selectedLineRanges(s)), 0);
function getConfig(state, pos) {
	let data = state.languageDataAt("commentTokens", pos, 1);
	return data.length ? data[0] : {};
}
var SearchMargin = 50;
/**
Determines if the given range is block-commented in the given
state.
*/
function findBlockComment(state, { open, close }, from, to) {
	let textBefore = state.sliceDoc(from - SearchMargin, from);
	let textAfter = state.sliceDoc(to, to + SearchMargin);
	let spaceBefore = /\s*$/.exec(textBefore)[0].length, spaceAfter = /^\s*/.exec(textAfter)[0].length;
	let beforeOff = textBefore.length - spaceBefore;
	if (textBefore.slice(beforeOff - open.length, beforeOff) == open && textAfter.slice(spaceAfter, spaceAfter + close.length) == close) return {
		open: {
			pos: from - spaceBefore,
			margin: spaceBefore && 1
		},
		close: {
			pos: to + spaceAfter,
			margin: spaceAfter && 1
		}
	};
	let startText, endText;
	if (to - from <= 100) startText = endText = state.sliceDoc(from, to);
	else {
		startText = state.sliceDoc(from, from + SearchMargin);
		endText = state.sliceDoc(to - SearchMargin, to);
	}
	let startSpace = /^\s*/.exec(startText)[0].length, endSpace = /\s*$/.exec(endText)[0].length;
	let endOff = endText.length - endSpace - close.length;
	if (startText.slice(startSpace, startSpace + open.length) == open && endText.slice(endOff, endOff + close.length) == close) return {
		open: {
			pos: from + startSpace + open.length,
			margin: /\s/.test(startText.charAt(startSpace + open.length)) ? 1 : 0
		},
		close: {
			pos: to - endSpace - close.length,
			margin: /\s/.test(endText.charAt(endOff - 1)) ? 1 : 0
		}
	};
	return null;
}
function selectedLineRanges(state) {
	let ranges = [];
	for (let r of state.selection.ranges) {
		let fromLine = state.doc.lineAt(r.from);
		let toLine = r.to <= fromLine.to ? fromLine : state.doc.lineAt(r.to);
		if (toLine.from > fromLine.from && toLine.from == r.to) toLine = r.to == fromLine.to + 1 ? fromLine : state.doc.lineAt(r.to - 1);
		let last = ranges.length - 1;
		if (last >= 0 && ranges[last].to > fromLine.from) ranges[last].to = toLine.to;
		else ranges.push({
			from: fromLine.from + /^\s*/.exec(fromLine.text)[0].length,
			to: toLine.to
		});
	}
	return ranges;
}
function changeBlockComment(option, state, ranges = state.selection.ranges) {
	let tokens = ranges.map((r) => getConfig(state, r.from).block);
	if (!tokens.every((c) => c)) return null;
	let comments = ranges.map((r, i) => findBlockComment(state, tokens[i], r.from, r.to));
	if (option != 2 && !comments.every((c) => c)) return { changes: state.changes(ranges.map((range, i) => {
		if (comments[i]) return [];
		return [{
			from: range.from,
			insert: tokens[i].open + " "
		}, {
			from: range.to,
			insert: " " + tokens[i].close
		}];
	})) };
	else if (option != 1 && comments.some((c) => c)) {
		let changes = [];
		for (let i = 0, comment; i < comments.length; i++) if (comment = comments[i]) {
			let token = tokens[i], { open, close } = comment;
			changes.push({
				from: open.pos - token.open.length,
				to: open.pos + open.margin
			}, {
				from: close.pos - close.margin,
				to: close.pos + token.close.length
			});
		}
		return { changes };
	}
	return null;
}
function changeLineComment(option, state, ranges = state.selection.ranges) {
	let lines = [];
	let prevLine = -1;
	ranges: for (let { from, to } of ranges) {
		let startI = lines.length, minIndent = 1e9, token;
		for (let pos = from; pos <= to;) {
			let line = state.doc.lineAt(pos);
			if (token == void 0) {
				token = getConfig(state, line.from).line;
				if (!token) continue ranges;
			}
			if (line.from > prevLine && (from == to || to > line.from)) {
				prevLine = line.from;
				let indent = /^\s*/.exec(line.text)[0].length;
				let empty = indent == line.length;
				let comment = line.text.slice(indent, indent + token.length) == token ? indent : -1;
				if (indent < line.text.length && indent < minIndent) minIndent = indent;
				lines.push({
					line,
					comment,
					token,
					indent,
					empty,
					single: false
				});
			}
			pos = line.to + 1;
		}
		if (minIndent < 1e9) {
			for (let i = startI; i < lines.length; i++) if (lines[i].indent < lines[i].line.text.length) lines[i].indent = minIndent;
		}
		if (lines.length == startI + 1) lines[startI].single = true;
	}
	if (option != 2 && lines.some((l) => l.comment < 0 && (!l.empty || l.single))) {
		let changes = [];
		for (let { line, token, indent, empty, single } of lines) if (single || !empty) changes.push({
			from: line.from + indent,
			insert: token + " "
		});
		let changeSet = state.changes(changes);
		return {
			changes: changeSet,
			selection: state.selection.map(changeSet, 1)
		};
	} else if (option != 1 && lines.some((l) => l.comment >= 0)) {
		let changes = [];
		for (let { line, comment, token } of lines) if (comment >= 0) {
			let from = line.from + comment, to = from + token.length;
			if (line.text[to - line.from] == " ") to++;
			changes.push({
				from,
				to
			});
		}
		return { changes };
	}
	return null;
}
var fromHistory = /*@__PURE__*/ Annotation.define();
/**
Transaction annotation that will prevent that transaction from
being combined with other transactions in the undo history. Given
`"before"`, it'll prevent merging with previous transactions. With
`"after"`, subsequent transactions won't be combined with this
one. With `"full"`, the transaction is isolated on both sides.
*/
var isolateHistory = /*@__PURE__*/ Annotation.define();
/**
This facet provides a way to register functions that, given a
transaction, provide a set of effects that the history should
store when inverting the transaction. This can be used to
integrate some kinds of effects in the history, so that they can
be undone (and redone again).
*/
var invertedEffects = /*@__PURE__*/ Facet.define();
var historyConfig = /*@__PURE__*/ Facet.define({ combine(configs) {
	return combineConfig(configs, {
		minDepth: 100,
		newGroupDelay: 500,
		joinToEvent: (_t, isAdjacent) => isAdjacent
	}, {
		minDepth: Math.max,
		newGroupDelay: Math.min,
		joinToEvent: (a, b) => (tr, adj) => a(tr, adj) || b(tr, adj)
	});
} });
var historyField_ = /*@__PURE__*/ StateField.define({
	create() {
		return HistoryState.empty;
	},
	update(state, tr) {
		let config = tr.state.facet(historyConfig);
		let fromHist = tr.annotation(fromHistory);
		if (fromHist) {
			let item = HistEvent.fromTransaction(tr, fromHist.selection), from = fromHist.side;
			let other = from == 0 ? state.undone : state.done;
			if (item) other = updateBranch(other, other.length, config.minDepth, item);
			else other = addSelection(other, tr.startState.selection);
			return new HistoryState(from == 0 ? fromHist.rest : other, from == 0 ? other : fromHist.rest);
		}
		let isolate = tr.annotation(isolateHistory);
		if (isolate == "full" || isolate == "before") state = state.isolate();
		if (tr.annotation(Transaction.addToHistory) === false) return !tr.changes.empty ? state.addMapping(tr.changes.desc) : state;
		let event = HistEvent.fromTransaction(tr);
		let time = tr.annotation(Transaction.time), userEvent = tr.annotation(Transaction.userEvent);
		if (event) state = state.addChanges(event, time, userEvent, config, tr);
		else if (tr.selection) state = state.addSelection(tr.startState.selection, time, userEvent, config.newGroupDelay);
		if (isolate == "full" || isolate == "after") state = state.isolate();
		return state;
	},
	toJSON(value) {
		return {
			done: value.done.map((e) => e.toJSON()),
			undone: value.undone.map((e) => e.toJSON())
		};
	},
	fromJSON(json) {
		return new HistoryState(json.done.map(HistEvent.fromJSON), json.undone.map(HistEvent.fromJSON));
	}
});
/**
Create a history extension with the given configuration.
*/
function history(config = {}) {
	return [
		historyField_,
		historyConfig.of(config),
		EditorView.domEventHandlers({ beforeinput(e, view) {
			let command = e.inputType == "historyUndo" ? undo : e.inputType == "historyRedo" ? redo : null;
			if (!command) return false;
			e.preventDefault();
			return command(view);
		} })
	];
}
function cmd(side, selection) {
	return function({ state, dispatch }) {
		if (!selection && state.readOnly) return false;
		let historyState = state.field(historyField_, false);
		if (!historyState) return false;
		let tr = historyState.pop(side, state, selection);
		if (!tr) return false;
		dispatch(tr);
		return true;
	};
}
/**
Undo a single group of history events. Returns false if no group
was available.
*/
var undo = /*@__PURE__*/ cmd(0, false);
/**
Redo a group of history events. Returns false if no group was
available.
*/
var redo = /*@__PURE__*/ cmd(1, false);
/**
Undo a change or selection change.
*/
var undoSelection = /*@__PURE__*/ cmd(0, true);
/**
Redo a change or selection change.
*/
var redoSelection = /*@__PURE__*/ cmd(1, true);
var HistEvent = class HistEvent {
	constructor(changes, effects, mapped, startSelection, selectionsAfter) {
		this.changes = changes;
		this.effects = effects;
		this.mapped = mapped;
		this.startSelection = startSelection;
		this.selectionsAfter = selectionsAfter;
	}
	setSelAfter(after) {
		return new HistEvent(this.changes, this.effects, this.mapped, this.startSelection, after);
	}
	toJSON() {
		var _a, _b, _c;
		return {
			changes: (_a = this.changes) === null || _a === void 0 ? void 0 : _a.toJSON(),
			mapped: (_b = this.mapped) === null || _b === void 0 ? void 0 : _b.toJSON(),
			startSelection: (_c = this.startSelection) === null || _c === void 0 ? void 0 : _c.toJSON(),
			selectionsAfter: this.selectionsAfter.map((s) => s.toJSON())
		};
	}
	static fromJSON(json) {
		return new HistEvent(json.changes && ChangeSet.fromJSON(json.changes), [], json.mapped && ChangeDesc.fromJSON(json.mapped), json.startSelection && EditorSelection.fromJSON(json.startSelection), json.selectionsAfter.map(EditorSelection.fromJSON));
	}
	static fromTransaction(tr, selection) {
		let effects = none;
		for (let invert of tr.startState.facet(invertedEffects)) {
			let result = invert(tr);
			if (result.length) effects = effects.concat(result);
		}
		if (!effects.length && tr.changes.empty) return null;
		return new HistEvent(tr.changes.invert(tr.startState.doc), effects, void 0, selection || tr.startState.selection, none);
	}
	static selection(selections) {
		return new HistEvent(void 0, none, void 0, void 0, selections);
	}
};
function updateBranch(branch, to, maxLen, newEvent) {
	let start = to + 1 > maxLen + 20 ? to - maxLen - 1 : 0;
	let newBranch = branch.slice(start, to);
	newBranch.push(newEvent);
	return newBranch;
}
function isAdjacent(a, b) {
	let ranges = [], isAdjacent = false;
	a.iterChangedRanges((f, t) => ranges.push(f, t));
	b.iterChangedRanges((_f, _t, f, t) => {
		for (let i = 0; i < ranges.length;) {
			let from = ranges[i++], to = ranges[i++];
			if (t >= from && f <= to) isAdjacent = true;
		}
	});
	return isAdjacent;
}
function eqSelectionShape(a, b) {
	return a.ranges.length == b.ranges.length && a.ranges.filter((r, i) => r.empty != b.ranges[i].empty).length === 0;
}
function conc(a, b) {
	return !a.length ? b : !b.length ? a : a.concat(b);
}
var none = [];
var MaxSelectionsPerEvent = 200;
function addSelection(branch, selection) {
	if (!branch.length) return [HistEvent.selection([selection])];
	else {
		let lastEvent = branch[branch.length - 1];
		let sels = lastEvent.selectionsAfter.slice(Math.max(0, lastEvent.selectionsAfter.length - MaxSelectionsPerEvent));
		if (sels.length && sels[sels.length - 1].eq(selection)) return branch;
		sels.push(selection);
		return updateBranch(branch, branch.length - 1, 1e9, lastEvent.setSelAfter(sels));
	}
}
function popSelection(branch) {
	let last = branch[branch.length - 1];
	let newBranch = branch.slice();
	newBranch[branch.length - 1] = last.setSelAfter(last.selectionsAfter.slice(0, last.selectionsAfter.length - 1));
	return newBranch;
}
function addMappingToBranch(branch, mapping) {
	if (!branch.length) return branch;
	let length = branch.length, selections = none;
	while (length) {
		let event = mapEvent(branch[length - 1], mapping, selections);
		if (event.changes && !event.changes.empty || event.effects.length) {
			let result = branch.slice(0, length);
			result[length - 1] = event;
			return result;
		} else {
			mapping = event.mapped;
			length--;
			selections = event.selectionsAfter;
		}
	}
	return selections.length ? [HistEvent.selection(selections)] : none;
}
function mapEvent(event, mapping, extraSelections) {
	let selections = conc(event.selectionsAfter.length ? event.selectionsAfter.map((s) => s.map(mapping)) : none, extraSelections);
	if (!event.changes) return HistEvent.selection(selections);
	let mappedChanges = event.changes.map(mapping), before = mapping.mapDesc(event.changes, true);
	let fullMapping = event.mapped ? event.mapped.composeDesc(before) : before;
	return new HistEvent(mappedChanges, StateEffect.mapEffects(event.effects, mapping), fullMapping, event.startSelection.map(before), selections);
}
var joinableUserEvent = /^(input\.type|delete)($|\.)/;
var HistoryState = class HistoryState {
	constructor(done, undone, prevTime = 0, prevUserEvent = void 0) {
		this.done = done;
		this.undone = undone;
		this.prevTime = prevTime;
		this.prevUserEvent = prevUserEvent;
	}
	isolate() {
		return this.prevTime ? new HistoryState(this.done, this.undone) : this;
	}
	addChanges(event, time, userEvent, config, tr) {
		let done = this.done, lastEvent = done[done.length - 1];
		if (lastEvent && lastEvent.changes && !lastEvent.changes.empty && event.changes && (!userEvent || joinableUserEvent.test(userEvent)) && (!lastEvent.selectionsAfter.length && time - this.prevTime < config.newGroupDelay && config.joinToEvent(tr, isAdjacent(lastEvent.changes, event.changes)) || userEvent == "input.type.compose")) done = updateBranch(done, done.length - 1, config.minDepth, new HistEvent(event.changes.compose(lastEvent.changes), conc(StateEffect.mapEffects(event.effects, lastEvent.changes), lastEvent.effects), lastEvent.mapped, lastEvent.startSelection, none));
		else done = updateBranch(done, done.length, config.minDepth, event);
		return new HistoryState(done, none, time, userEvent);
	}
	addSelection(selection, time, userEvent, newGroupDelay) {
		let last = this.done.length ? this.done[this.done.length - 1].selectionsAfter : none;
		if (last.length > 0 && time - this.prevTime < newGroupDelay && userEvent == this.prevUserEvent && userEvent && /^select($|\.)/.test(userEvent) && eqSelectionShape(last[last.length - 1], selection)) return this;
		return new HistoryState(addSelection(this.done, selection), this.undone, time, userEvent);
	}
	addMapping(mapping) {
		return new HistoryState(addMappingToBranch(this.done, mapping), addMappingToBranch(this.undone, mapping), this.prevTime, this.prevUserEvent);
	}
	pop(side, state, onlySelection) {
		let branch = side == 0 ? this.done : this.undone;
		if (branch.length == 0) return null;
		let event = branch[branch.length - 1], selection = event.selectionsAfter[0] || (event.startSelection ? event.startSelection.map(event.changes.invertedDesc, 1) : state.selection);
		if (onlySelection && event.selectionsAfter.length) return state.update({
			selection: event.selectionsAfter[event.selectionsAfter.length - 1],
			annotations: fromHistory.of({
				side,
				rest: popSelection(branch),
				selection
			}),
			userEvent: side == 0 ? "select.undo" : "select.redo",
			scrollIntoView: true
		});
		else if (!event.changes) return null;
		else {
			let rest = branch.length == 1 ? none : branch.slice(0, branch.length - 1);
			if (event.mapped) rest = addMappingToBranch(rest, event.mapped);
			return state.update({
				changes: event.changes,
				selection: event.startSelection,
				effects: event.effects,
				annotations: fromHistory.of({
					side,
					rest,
					selection
				}),
				filter: false,
				userEvent: side == 0 ? "undo" : "redo",
				scrollIntoView: true
			});
		}
	}
};
HistoryState.empty = /*@__PURE__*/ new HistoryState(none, none);
/**
Default key bindings for the undo history.

- Mod-z: [`undo`](https://codemirror.net/6/docs/ref/#commands.undo).
- Mod-y (Mod-Shift-z on macOS) + Ctrl-Shift-z on Linux: [`redo`](https://codemirror.net/6/docs/ref/#commands.redo).
- Mod-u: [`undoSelection`](https://codemirror.net/6/docs/ref/#commands.undoSelection).
- Alt-u (Mod-Shift-u on macOS): [`redoSelection`](https://codemirror.net/6/docs/ref/#commands.redoSelection).
*/
var historyKeymap = [
	{
		key: "Mod-z",
		run: undo,
		preventDefault: true
	},
	{
		key: "Mod-y",
		mac: "Mod-Shift-z",
		run: redo,
		preventDefault: true
	},
	{
		linux: "Ctrl-Shift-z",
		run: redo,
		preventDefault: true
	},
	{
		key: "Mod-u",
		run: undoSelection,
		preventDefault: true
	},
	{
		key: "Alt-u",
		mac: "Mod-Shift-u",
		run: redoSelection,
		preventDefault: true
	}
];
function updateSel(sel, by) {
	return EditorSelection.create(sel.ranges.map(by), sel.mainIndex);
}
function setSel(state, selection) {
	return state.update({
		selection,
		scrollIntoView: true,
		userEvent: "select"
	});
}
function moveSel({ state, dispatch }, how) {
	let selection = updateSel(state.selection, how);
	if (selection.eq(state.selection, true)) return false;
	dispatch(setSel(state, selection));
	return true;
}
function rangeEnd(range, forward) {
	return EditorSelection.cursor(forward ? range.to : range.from);
}
function cursorByChar(view, forward) {
	return moveSel(view, (range) => range.empty ? view.moveByChar(range, forward) : rangeEnd(range, forward));
}
function ltrAtCursor(view) {
	return view.textDirectionAt(view.state.selection.main.head) == Direction.LTR;
}
/**
Move the selection one character to the left (which is backward in
left-to-right text, forward in right-to-left text).
*/
var cursorCharLeft = (view) => cursorByChar(view, !ltrAtCursor(view));
/**
Move the selection one character to the right.
*/
var cursorCharRight = (view) => cursorByChar(view, ltrAtCursor(view));
function cursorByGroup(view, forward) {
	return moveSel(view, (range) => range.empty ? view.moveByGroup(range, forward) : rangeEnd(range, forward));
}
/**
Move the selection to the left across one group of word or
non-word (but also non-space) characters.
*/
var cursorGroupLeft = (view) => cursorByGroup(view, !ltrAtCursor(view));
/**
Move the selection one group to the right.
*/
var cursorGroupRight = (view) => cursorByGroup(view, ltrAtCursor(view));
typeof Intl != "undefined" && Intl.Segmenter;
function interestingNode(state, node, bracketProp) {
	if (node.type.prop(bracketProp)) return true;
	let len = node.to - node.from;
	return len && (len > 2 || /[^\s,.;:]/.test(state.sliceDoc(node.from, node.to))) || node.firstChild;
}
function moveBySyntax(state, start, forward) {
	let pos = syntaxTree(state).resolveInner(start.head);
	let bracketProp = forward ? NodeProp.closedBy : NodeProp.openedBy;
	for (let at = start.head;;) {
		let next = forward ? pos.childAfter(at) : pos.childBefore(at);
		if (!next) break;
		if (interestingNode(state, next, bracketProp)) pos = next;
		else at = forward ? next.to : next.from;
	}
	let bracket = pos.type.prop(bracketProp), match, newPos;
	if (bracket && (match = forward ? matchBrackets(state, pos.from, 1) : matchBrackets(state, pos.to, -1)) && match.matched) newPos = forward ? match.end.to : match.end.from;
	else newPos = forward ? pos.to : pos.from;
	return EditorSelection.cursor(newPos, forward ? -1 : 1);
}
/**
Move the cursor over the next syntactic element to the left.
*/
var cursorSyntaxLeft = (view) => moveSel(view, (range) => moveBySyntax(view.state, range, !ltrAtCursor(view)));
/**
Move the cursor over the next syntactic element to the right.
*/
var cursorSyntaxRight = (view) => moveSel(view, (range) => moveBySyntax(view.state, range, ltrAtCursor(view)));
function cursorByLine(view, forward) {
	return moveSel(view, (range) => {
		if (!range.empty) return rangeEnd(range, forward);
		let moved = view.moveVertically(range, forward);
		return moved.head != range.head ? moved : view.moveToLineBoundary(range, forward);
	});
}
/**
Move the selection one line up.
*/
var cursorLineUp = (view) => cursorByLine(view, false);
/**
Move the selection one line down.
*/
var cursorLineDown = (view) => cursorByLine(view, true);
function pageInfo(view) {
	let selfScroll = view.scrollDOM.clientHeight < view.scrollDOM.scrollHeight - 2;
	let marginTop = 0, marginBottom = 0, height;
	if (selfScroll) {
		for (let source of view.state.facet(EditorView.scrollMargins)) {
			let margins = source(view);
			if (margins === null || margins === void 0 ? void 0 : margins.top) marginTop = Math.max(margins === null || margins === void 0 ? void 0 : margins.top, marginTop);
			if (margins === null || margins === void 0 ? void 0 : margins.bottom) marginBottom = Math.max(margins === null || margins === void 0 ? void 0 : margins.bottom, marginBottom);
		}
		height = view.scrollDOM.clientHeight - marginTop - marginBottom;
	} else height = (view.dom.ownerDocument.defaultView || window).innerHeight;
	return {
		marginTop,
		marginBottom,
		selfScroll,
		height: Math.max(view.defaultLineHeight, height - 5)
	};
}
function cursorByPage(view, forward) {
	let page = pageInfo(view);
	let { state } = view, selection = updateSel(state.selection, (range) => {
		return range.empty ? view.moveVertically(range, forward, page.height) : rangeEnd(range, forward);
	});
	if (selection.eq(state.selection)) return false;
	let effect;
	if (page.selfScroll) {
		let startPos = view.coordsAtPos(state.selection.main.head);
		let scrollRect = view.scrollDOM.getBoundingClientRect();
		let scrollTop = scrollRect.top + page.marginTop, scrollBottom = scrollRect.bottom - page.marginBottom;
		if (startPos && startPos.top > scrollTop && startPos.bottom < scrollBottom) effect = EditorView.scrollIntoView(selection.main.head, {
			y: "start",
			yMargin: startPos.top - scrollTop
		});
	}
	view.dispatch(setSel(state, selection), { effects: effect });
	return true;
}
/**
Move the selection one page up.
*/
var cursorPageUp = (view) => cursorByPage(view, false);
/**
Move the selection one page down.
*/
var cursorPageDown = (view) => cursorByPage(view, true);
function moveByLineBoundary(view, start, forward) {
	let line = view.lineBlockAt(start.head), moved = view.moveToLineBoundary(start, forward);
	if (moved.head == start.head && moved.head != (forward ? line.to : line.from)) moved = view.moveToLineBoundary(start, forward, false);
	if (!forward && moved.head == line.from && line.length) {
		let space = /^\s*/.exec(view.state.sliceDoc(line.from, Math.min(line.from + 100, line.to)))[0].length;
		if (space && start.head != line.from + space) moved = EditorSelection.cursor(line.from + space);
	}
	return moved;
}
/**
Move the selection to the next line wrap point, or to the end of
the line if there isn't one left on this line.
*/
var cursorLineBoundaryForward = (view) => moveSel(view, (range) => moveByLineBoundary(view, range, true));
/**
Move the selection to previous line wrap point, or failing that to
the start of the line. If the line is indented, and the cursor
isn't already at the end of the indentation, this will move to the
end of the indentation instead of the start of the line.
*/
var cursorLineBoundaryBackward = (view) => moveSel(view, (range) => moveByLineBoundary(view, range, false));
/**
Move the selection one line wrap point to the left.
*/
var cursorLineBoundaryLeft = (view) => moveSel(view, (range) => moveByLineBoundary(view, range, !ltrAtCursor(view)));
/**
Move the selection one line wrap point to the right.
*/
var cursorLineBoundaryRight = (view) => moveSel(view, (range) => moveByLineBoundary(view, range, ltrAtCursor(view)));
/**
Move the selection to the start of the line.
*/
var cursorLineStart = (view) => moveSel(view, (range) => view.moveToLineBoundary(range, false, false));
/**
Move the selection to the end of the line.
*/
var cursorLineEnd = (view) => moveSel(view, (range) => view.moveToLineBoundary(range, true, false));
function toMatchingBracket(state, dispatch, extend) {
	let found = false, selection = updateSel(state.selection, (range) => {
		let matching = matchBrackets(state, range.head, -1) || matchBrackets(state, range.head, 1) || range.head > 0 && matchBrackets(state, range.head - 1, 1) || range.head < state.doc.length && matchBrackets(state, range.head + 1, -1);
		if (!matching || !matching.end) return range;
		found = true;
		let head = matching.start.from == range.head ? matching.end.to : matching.end.from;
		return extend ? EditorSelection.range(range.anchor, head) : EditorSelection.cursor(head);
	});
	if (!found) return false;
	dispatch(setSel(state, selection));
	return true;
}
/**
Move the selection to the bracket matching the one it is currently
on, if any.
*/
var cursorMatchingBracket = ({ state, dispatch }) => toMatchingBracket(state, dispatch, false);
function extendSel(target, forward, how) {
	let selection = updateSel(target.state.selection, (range) => {
		if (range.undirectional && range.head >= range.anchor != forward) range = EditorSelection.range(range.head, range.anchor);
		let head = how(range);
		return EditorSelection.range(range.anchor, head.head, head.goalColumn, head.bidiLevel || void 0, head.assoc);
	});
	if (selection.eq(target.state.selection)) return false;
	target.dispatch(setSel(target.state, selection));
	return true;
}
function selectByChar(view, forward) {
	return extendSel(view, forward, (range) => view.moveByChar(range, forward));
}
/**
Move the selection head one character to the left, while leaving
the anchor in place.
*/
var selectCharLeft = (view) => selectByChar(view, !ltrAtCursor(view));
/**
Move the selection head one character to the right.
*/
var selectCharRight = (view) => selectByChar(view, ltrAtCursor(view));
function selectByGroup(view, forward) {
	return extendSel(view, forward, (range) => view.moveByGroup(range, forward));
}
/**
Move the selection head one [group](https://codemirror.net/6/docs/ref/#commands.cursorGroupLeft) to
the left.
*/
var selectGroupLeft = (view) => selectByGroup(view, !ltrAtCursor(view));
/**
Move the selection head one group to the right.
*/
var selectGroupRight = (view) => selectByGroup(view, ltrAtCursor(view));
/**
Move the selection head over the next syntactic element to the left.
*/
var selectSyntaxLeft = (view) => {
	let forward = !ltrAtCursor(view);
	return extendSel(view, forward, (range) => moveBySyntax(view.state, range, forward));
};
/**
Move the selection head over the next syntactic element to the right.
*/
var selectSyntaxRight = (view) => {
	let forward = ltrAtCursor(view);
	return extendSel(view, forward, (range) => moveBySyntax(view.state, range, forward));
};
function selectByLine(view, forward) {
	return extendSel(view, forward, (range) => view.moveVertically(range, forward));
}
/**
Move the selection head one line up.
*/
var selectLineUp = (view) => selectByLine(view, false);
/**
Move the selection head one line down.
*/
var selectLineDown = (view) => selectByLine(view, true);
function selectByPage(view, forward) {
	return extendSel(view, forward, (range) => view.moveVertically(range, forward, pageInfo(view).height));
}
/**
Move the selection head one page up.
*/
var selectPageUp = (view) => selectByPage(view, false);
/**
Move the selection head one page down.
*/
var selectPageDown = (view) => selectByPage(view, true);
/**
Move the selection head to the next line boundary.
*/
var selectLineBoundaryForward = (view) => extendSel(view, true, (range) => moveByLineBoundary(view, range, true));
/**
Move the selection head to the previous line boundary.
*/
var selectLineBoundaryBackward = (view) => extendSel(view, false, (range) => moveByLineBoundary(view, range, false));
/**
Move the selection head one line boundary to the left.
*/
var selectLineBoundaryLeft = (view) => {
	let forward = !ltrAtCursor(view);
	return extendSel(view, forward, (range) => moveByLineBoundary(view, range, forward));
};
/**
Move the selection head one line boundary to the right.
*/
var selectLineBoundaryRight = (view) => {
	let forward = ltrAtCursor(view);
	return extendSel(view, forward, (range) => moveByLineBoundary(view, range, forward));
};
/**
Move the selection head to the start of the line.
*/
var selectLineStart = (view) => extendSel(view, false, (range) => EditorSelection.cursor(view.lineBlockAt(range.head).from));
/**
Move the selection head to the end of the line.
*/
var selectLineEnd = (view) => extendSel(view, true, (range) => EditorSelection.cursor(view.lineBlockAt(range.head).to));
/**
Move the selection to the start of the document.
*/
var cursorDocStart = ({ state, dispatch }) => {
	dispatch(setSel(state, { anchor: 0 }));
	return true;
};
/**
Move the selection to the end of the document.
*/
var cursorDocEnd = ({ state, dispatch }) => {
	dispatch(setSel(state, { anchor: state.doc.length }));
	return true;
};
/**
Move the selection head to the start of the document.
*/
var selectDocStart = ({ state, dispatch }) => {
	dispatch(setSel(state, {
		anchor: state.selection.main.anchor,
		head: 0
	}));
	return true;
};
/**
Move the selection head to the end of the document.
*/
var selectDocEnd = ({ state, dispatch }) => {
	dispatch(setSel(state, {
		anchor: state.selection.main.anchor,
		head: state.doc.length
	}));
	return true;
};
/**
Select the entire document.
*/
var selectAll = ({ state, dispatch }) => {
	dispatch(state.update({
		selection: {
			anchor: 0,
			head: state.doc.length
		},
		userEvent: "select"
	}));
	return true;
};
/**
Expand the selection to cover entire lines.
*/
var selectLine = ({ state, dispatch }) => {
	let ranges = selectedLineBlocks(state).map(({ from, to }) => EditorSelection.undirectionalRange(from, Math.min(to + 1, state.doc.length)));
	dispatch(state.update({
		selection: EditorSelection.create(ranges),
		userEvent: "select"
	}));
	return true;
};
/**
Select the next syntactic construct that is larger than the
selection. Note that this will only work insofar as the language
[provider](https://codemirror.net/6/docs/ref/#language.language) you use builds up a full
syntax tree.
*/
var selectParentSyntax = ({ state, dispatch }) => {
	let selection = updateSel(state.selection, (range) => {
		let tree = syntaxTree(state), stack = tree.resolveStack(range.from, 1);
		if (range.empty) {
			let stackBefore = tree.resolveStack(range.from, -1);
			if (stackBefore.node.from >= stack.node.from && stackBefore.node.to <= stack.node.to) stack = stackBefore;
		}
		for (let cur = stack; cur; cur = cur.next) {
			let { node } = cur;
			if ((node.from < range.from && node.to >= range.to || node.to > range.to && node.from <= range.from) && cur.next) return EditorSelection.undirectionalRange(node.from, node.to);
		}
		return range;
	});
	if (selection.eq(state.selection)) return false;
	dispatch(setSel(state, selection));
	return true;
};
function addCursorVertically(view, forward) {
	let { state } = view, sel = state.selection, ranges = state.selection.ranges.slice();
	for (let range of state.selection.ranges) {
		let line = state.doc.lineAt(range.head);
		if (forward ? line.to < view.state.doc.length : line.from > 0) for (let cur = range;;) {
			let next = view.moveVertically(cur, forward);
			if (next.head < line.from || next.head > line.to) {
				if (!ranges.some((r) => r.head == next.head)) ranges.push(next);
				break;
			} else if (next.head == cur.head) break;
			else cur = next;
		}
	}
	if (ranges.length == sel.ranges.length) return false;
	view.dispatch(setSel(state, EditorSelection.create(ranges, ranges.length - 1)));
	return true;
}
/**
Expand the selection by adding a cursor above the heads of
currently selected ranges.
*/
var addCursorAbove = (view) => addCursorVertically(view, false);
/**
Expand the selection by adding a cursor below the heads of
currently selected ranges.
*/
var addCursorBelow = (view) => addCursorVertically(view, true);
/**
Simplify the current selection. When multiple ranges are selected,
reduce it to its main range. Otherwise, if the selection is
non-empty, convert it to a cursor selection.
*/
var simplifySelection = ({ state, dispatch }) => {
	let cur = state.selection, selection = null;
	if (cur.ranges.length > 1) selection = EditorSelection.create([cur.main]);
	else if (!cur.main.empty) selection = EditorSelection.create([EditorSelection.cursor(cur.main.head)]);
	if (!selection) return false;
	dispatch(setSel(state, selection));
	return true;
};
function deleteBy(target, by) {
	if (target.state.readOnly) return false;
	let event = "delete.selection", { state } = target;
	let changes = state.changeByRange((range) => {
		let { from, to } = range;
		if (from == to) {
			let towards = by(range);
			if (towards < from) {
				event = "delete.backward";
				towards = skipAtomic(target, towards, false);
			} else if (towards > from) {
				event = "delete.forward";
				towards = skipAtomic(target, towards, true);
			}
			from = Math.min(from, towards);
			to = Math.max(to, towards);
		} else {
			from = skipAtomic(target, from, false);
			to = skipAtomic(target, to, true);
		}
		return from == to ? { range } : {
			changes: {
				from,
				to
			},
			range: EditorSelection.cursor(from, from < range.head ? -1 : 1)
		};
	});
	if (changes.changes.empty) return false;
	target.dispatch(state.update(changes, {
		scrollIntoView: true,
		userEvent: event,
		effects: event == "delete.selection" ? EditorView.announce.of(state.phrase("Selection deleted")) : void 0
	}));
	return true;
}
function skipAtomic(target, pos, forward) {
	if (target instanceof EditorView) for (let ranges of target.state.facet(EditorView.atomicRanges).map((f) => f(target))) ranges.between(pos, pos, (from, to) => {
		if (from < pos && to > pos) pos = forward ? to : from;
	});
	return pos;
}
var deleteByChar = (target, forward, byIndentUnit) => deleteBy(target, (range) => {
	let pos = range.from, { state } = target, line = state.doc.lineAt(pos), before, targetPos;
	if (byIndentUnit && !forward && pos > line.from && pos < line.from + 200 && !/[^ \t]/.test(before = line.text.slice(0, pos - line.from))) {
		if (before[before.length - 1] == "	") return pos - 1;
		let drop = countColumn(before, state.tabSize) % getIndentUnit(state) || getIndentUnit(state);
		for (let i = 0; i < drop && before[before.length - 1 - i] == " "; i++) pos--;
		targetPos = pos;
	} else {
		targetPos = findClusterBreak(line.text, pos - line.from, forward, forward) + line.from;
		if (targetPos == pos && line.number != (forward ? state.doc.lines : 1)) targetPos += forward ? 1 : -1;
		else if (!forward && /[\ufe00-\ufe0f]/.test(line.text.slice(targetPos - line.from, pos - line.from))) targetPos = findClusterBreak(line.text, targetPos - line.from, false, false) + line.from;
	}
	return targetPos;
});
/**
Delete the selection, or, for cursor selections, the character or
indentation unit before the cursor.
*/
var deleteCharBackward = (view) => deleteByChar(view, false, true);
/**
Delete the selection or the character after the cursor.
*/
var deleteCharForward = (view) => deleteByChar(view, true, false);
var deleteByGroup = (target, forward) => deleteBy(target, (range) => {
	let pos = range.head, { state } = target, line = state.doc.lineAt(pos);
	let categorize = state.charCategorizer(pos);
	for (let cat = null;;) {
		if (pos == (forward ? line.to : line.from)) {
			if (pos == range.head && line.number != (forward ? state.doc.lines : 1)) pos += forward ? 1 : -1;
			break;
		}
		let next = findClusterBreak(line.text, pos - line.from, forward) + line.from;
		let nextChar = line.text.slice(Math.min(pos, next) - line.from, Math.max(pos, next) - line.from);
		let nextCat = categorize(nextChar);
		if (cat != null && nextCat != cat) break;
		if (nextChar != " " || pos != range.head) cat = nextCat;
		pos = next;
	}
	return pos;
});
/**
Delete the selection or backward until the end of the next
[group](https://codemirror.net/6/docs/ref/#view.EditorView.moveByGroup), only skipping groups of
whitespace when they consist of a single space.
*/
var deleteGroupBackward = (target) => deleteByGroup(target, false);
/**
Delete the selection or forward until the end of the next group.
*/
var deleteGroupForward = (target) => deleteByGroup(target, true);
/**
Delete the selection, or, if it is a cursor selection, delete to
the end of the line. If the cursor is directly at the end of the
line, delete the line break after it.
*/
var deleteToLineEnd = (view) => deleteBy(view, (range) => {
	let lineEnd = view.lineBlockAt(range.head).to;
	return range.head < lineEnd ? lineEnd : Math.min(view.state.doc.length, range.head + 1);
});
/**
Delete the selection, or, if it is a cursor selection, delete to
the start of the line or the next line wrap before the cursor.
*/
var deleteLineBoundaryBackward = (view) => deleteBy(view, (range) => {
	let lineStart = view.moveToLineBoundary(range, false).head;
	return range.head > lineStart ? lineStart : Math.max(0, range.head - 1);
});
/**
Delete the selection, or, if it is a cursor selection, delete to
the end of the line or the next line wrap after the cursor.
*/
var deleteLineBoundaryForward = (view) => deleteBy(view, (range) => {
	let lineStart = view.moveToLineBoundary(range, true).head;
	return range.head < lineStart ? lineStart : Math.min(view.state.doc.length, range.head + 1);
});
/**
Replace each selection range with a line break, leaving the cursor
on the line before the break.
*/
var splitLine = ({ state, dispatch }) => {
	if (state.readOnly) return false;
	let changes = state.changeByRange((range) => {
		return {
			changes: {
				from: range.from,
				to: range.to,
				insert: Text.of(["", ""])
			},
			range: EditorSelection.cursor(range.from)
		};
	});
	dispatch(state.update(changes, {
		scrollIntoView: true,
		userEvent: "input"
	}));
	return true;
};
/**
Flip the characters before and after the cursor(s).
*/
var transposeChars = ({ state, dispatch }) => {
	if (state.readOnly) return false;
	let changes = state.changeByRange((range) => {
		if (!range.empty || range.from == 0 || range.from == state.doc.length) return { range };
		let pos = range.from, line = state.doc.lineAt(pos);
		let from = pos == line.from ? pos - 1 : findClusterBreak(line.text, pos - line.from, false) + line.from;
		let to = pos == line.to ? pos + 1 : findClusterBreak(line.text, pos - line.from, true) + line.from;
		return {
			changes: {
				from,
				to,
				insert: state.doc.slice(pos, to).append(state.doc.slice(from, pos))
			},
			range: EditorSelection.cursor(to)
		};
	});
	if (changes.changes.empty) return false;
	dispatch(state.update(changes, {
		scrollIntoView: true,
		userEvent: "move.character"
	}));
	return true;
};
function selectedLineBlocks(state) {
	let blocks = [], upto = -1;
	for (let range of state.selection.ranges) {
		let startLine = state.doc.lineAt(range.from), endLine = state.doc.lineAt(range.to);
		if (!range.empty && range.to == endLine.from) endLine = state.doc.lineAt(range.to - 1);
		if (upto >= startLine.number) {
			let prev = blocks[blocks.length - 1];
			prev.to = endLine.to;
			prev.ranges.push(range);
		} else blocks.push({
			from: startLine.from,
			to: endLine.to,
			ranges: [range]
		});
		upto = endLine.number + 1;
	}
	return blocks;
}
function moveLine(state, dispatch, forward) {
	if (state.readOnly) return false;
	let changes = [], ranges = [];
	for (let block of selectedLineBlocks(state)) {
		if (forward ? block.to == state.doc.length : block.from == 0) continue;
		let nextLine = state.doc.lineAt(forward ? block.to + 1 : block.from - 1);
		let size = nextLine.length + 1;
		if (forward) {
			changes.push({
				from: block.to,
				to: nextLine.to
			}, {
				from: block.from,
				insert: nextLine.text + state.lineBreak
			});
			for (let r of block.ranges) ranges.push(EditorSelection.range(Math.min(state.doc.length, r.anchor + size), Math.min(state.doc.length, r.head + size)));
		} else {
			changes.push({
				from: nextLine.from,
				to: block.from
			}, {
				from: block.to,
				insert: state.lineBreak + nextLine.text
			});
			for (let r of block.ranges) ranges.push(EditorSelection.range(r.anchor - size, r.head - size));
		}
	}
	if (!changes.length) return false;
	dispatch(state.update({
		changes,
		scrollIntoView: true,
		selection: EditorSelection.create(ranges, state.selection.mainIndex),
		userEvent: "move.line"
	}));
	return true;
}
/**
Move the selected lines up one line.
*/
var moveLineUp = ({ state, dispatch }) => moveLine(state, dispatch, false);
/**
Move the selected lines down one line.
*/
var moveLineDown = ({ state, dispatch }) => moveLine(state, dispatch, true);
function copyLine(state, dispatch, forward) {
	if (state.readOnly) return false;
	let changes = [];
	for (let block of selectedLineBlocks(state)) if (forward) changes.push({
		from: block.from,
		insert: state.doc.slice(block.from, block.to) + state.lineBreak
	});
	else changes.push({
		from: block.to,
		insert: state.lineBreak + state.doc.slice(block.from, block.to)
	});
	let changeSet = state.changes(changes);
	dispatch(state.update({
		changes: changeSet,
		selection: state.selection.map(changeSet, forward ? 1 : -1),
		scrollIntoView: true,
		userEvent: "input.copyline"
	}));
	return true;
}
/**
Create a copy of the selected lines. Keep the selection in the top copy.
*/
var copyLineUp = ({ state, dispatch }) => copyLine(state, dispatch, false);
/**
Create a copy of the selected lines. Keep the selection in the bottom copy.
*/
var copyLineDown = ({ state, dispatch }) => copyLine(state, dispatch, true);
/**
Delete selected lines.
*/
var deleteLine = (view) => {
	if (view.state.readOnly) return false;
	let { state } = view, changes = state.changes(selectedLineBlocks(state).map(({ from, to }) => {
		if (from > 0) from--;
		else if (to < state.doc.length) to++;
		return {
			from,
			to
		};
	}));
	let selection = updateSel(state.selection, (range) => {
		let dist = void 0;
		if (view.lineWrapping) {
			let block = view.lineBlockAt(range.head), pos = view.coordsAtPos(range.head, range.assoc || 1);
			if (pos) dist = block.bottom + view.documentTop - pos.bottom + view.defaultLineHeight / 2;
		}
		return view.moveVertically(range, true, dist);
	}).map(changes);
	view.dispatch({
		changes,
		selection,
		scrollIntoView: true,
		userEvent: "delete.line"
	});
	return true;
};
function isBetweenBrackets(state, pos) {
	if (/\(\)|\[\]|\{\}/.test(state.sliceDoc(pos - 1, pos + 1))) return {
		from: pos,
		to: pos
	};
	let context = syntaxTree(state).resolveInner(pos);
	let before = context.childBefore(pos), after = context.childAfter(pos), closedBy;
	if (before && after && before.to <= pos && after.from >= pos && (closedBy = before.type.prop(NodeProp.closedBy)) && closedBy.indexOf(after.name) > -1 && state.doc.lineAt(before.to).from == state.doc.lineAt(after.from).from && !/\S/.test(state.sliceDoc(before.to, after.from))) return {
		from: before.to,
		to: after.from
	};
	return null;
}
/**
Replace the selection with a newline and indent the newly created
line(s). If the current line consists only of whitespace, this
will also delete that whitespace. When the cursor is between
matching brackets, an additional newline will be inserted after
the cursor.
*/
var insertNewlineAndIndent = /*@__PURE__*/ newlineAndIndent(false);
/**
Create a blank, indented line below the current line.
*/
var insertBlankLine = /*@__PURE__*/ newlineAndIndent(true);
function newlineAndIndent(atEof) {
	return ({ state, dispatch }) => {
		if (state.readOnly) return false;
		let changes = state.changeByRange((range) => {
			let { from, to } = range, line = state.doc.lineAt(from);
			let explode = !atEof && from == to && isBetweenBrackets(state, from);
			if (atEof) from = to = (to <= line.to ? line : state.doc.lineAt(to)).to;
			let cx = new IndentContext(state, {
				simulateBreak: from,
				simulateDoubleBreak: !!explode
			});
			let indent = getIndentation(cx, from);
			if (indent == null) indent = countColumn(/^\s*/.exec(state.doc.lineAt(from).text)[0], state.tabSize);
			while (to < line.to && /\s/.test(line.text[to - line.from])) to++;
			if (explode) ({from, to} = explode);
			else if (from > line.from && from < line.from + 100 && !/\S/.test(line.text.slice(0, from))) from = line.from;
			let insert = ["", indentString(state, indent)];
			if (explode) insert.push(indentString(state, cx.lineIndent(line.from, -1)));
			return {
				changes: {
					from,
					to,
					insert: Text.of(insert)
				},
				range: EditorSelection.cursor(from + 1 + insert[1].length)
			};
		});
		dispatch(state.update(changes, {
			scrollIntoView: true,
			userEvent: "input"
		}));
		return true;
	};
}
function changeBySelectedLine(state, f) {
	let atLine = -1;
	return state.changeByRange((range) => {
		let changes = [];
		for (let pos = range.from; pos <= range.to;) {
			let line = state.doc.lineAt(pos);
			if (line.number > atLine && (range.empty || range.to > line.from)) {
				f(line, changes, range);
				atLine = line.number;
			}
			pos = line.to + 1;
		}
		let changeSet = state.changes(changes);
		return {
			changes,
			range: EditorSelection.range(changeSet.mapPos(range.anchor, 1), changeSet.mapPos(range.head, 1))
		};
	});
}
/**
Auto-indent the selected lines. This uses the [indentation service
facet](https://codemirror.net/6/docs/ref/#language.indentService) as source for auto-indent
information.
*/
var indentSelection = ({ state, dispatch }) => {
	if (state.readOnly) return false;
	let updated = Object.create(null);
	let context = new IndentContext(state, { overrideIndentation: (start) => {
		let found = updated[start];
		return found == null ? -1 : found;
	} });
	let changes = changeBySelectedLine(state, (line, changes, range) => {
		let indent = getIndentation(context, line.from);
		if (indent == null) return;
		if (!/\S/.test(line.text)) indent = 0;
		let cur = /^\s*/.exec(line.text)[0];
		let norm = indentString(state, indent);
		if (cur != norm || range.from < line.from + cur.length) {
			updated[line.from] = indent;
			changes.push({
				from: line.from,
				to: line.from + cur.length,
				insert: norm
			});
		}
	});
	if (!changes.changes.empty) dispatch(state.update(changes, { userEvent: "indent" }));
	return true;
};
/**
Add a [unit](https://codemirror.net/6/docs/ref/#language.indentUnit) of indentation to all selected
lines.
*/
var indentMore = ({ state, dispatch }) => {
	if (state.readOnly) return false;
	dispatch(state.update(changeBySelectedLine(state, (line, changes) => {
		changes.push({
			from: line.from,
			insert: state.facet(indentUnit)
		});
	}), { userEvent: "input.indent" }));
	return true;
};
/**
Remove a [unit](https://codemirror.net/6/docs/ref/#language.indentUnit) of indentation from all
selected lines.
*/
var indentLess = ({ state, dispatch }) => {
	if (state.readOnly) return false;
	dispatch(state.update(changeBySelectedLine(state, (line, changes) => {
		let space = /^\s*/.exec(line.text)[0];
		if (!space) return;
		let col = countColumn(space, state.tabSize), keep = 0;
		let insert = indentString(state, Math.max(0, col - getIndentUnit(state)));
		while (keep < space.length && keep < insert.length && space.charCodeAt(keep) == insert.charCodeAt(keep)) keep++;
		changes.push({
			from: line.from + keep,
			to: line.from + space.length,
			insert: insert.slice(keep)
		});
	}), { userEvent: "delete.dedent" }));
	return true;
};
/**
Enables or disables
[tab-focus mode](https://codemirror.net/6/docs/ref/#view.EditorView.setTabFocusMode). While on, this
prevents the editor's key bindings from capturing Tab or
Shift-Tab, making it possible for the user to move focus out of
the editor with the keyboard.
*/
var toggleTabFocusMode = (view) => {
	view.setTabFocusMode();
	return true;
};
/**
Array of key bindings containing the Emacs-style bindings that are
available on macOS by default.

- Ctrl-b: [`cursorCharLeft`](https://codemirror.net/6/docs/ref/#commands.cursorCharLeft) ([`selectCharLeft`](https://codemirror.net/6/docs/ref/#commands.selectCharLeft) with Shift)
- Ctrl-f: [`cursorCharRight`](https://codemirror.net/6/docs/ref/#commands.cursorCharRight) ([`selectCharRight`](https://codemirror.net/6/docs/ref/#commands.selectCharRight) with Shift)
- Ctrl-p: [`cursorLineUp`](https://codemirror.net/6/docs/ref/#commands.cursorLineUp) ([`selectLineUp`](https://codemirror.net/6/docs/ref/#commands.selectLineUp) with Shift)
- Ctrl-n: [`cursorLineDown`](https://codemirror.net/6/docs/ref/#commands.cursorLineDown) ([`selectLineDown`](https://codemirror.net/6/docs/ref/#commands.selectLineDown) with Shift)
- Ctrl-a: [`cursorLineStart`](https://codemirror.net/6/docs/ref/#commands.cursorLineStart) ([`selectLineStart`](https://codemirror.net/6/docs/ref/#commands.selectLineStart) with Shift)
- Ctrl-e: [`cursorLineEnd`](https://codemirror.net/6/docs/ref/#commands.cursorLineEnd) ([`selectLineEnd`](https://codemirror.net/6/docs/ref/#commands.selectLineEnd) with Shift)
- Ctrl-d: [`deleteCharForward`](https://codemirror.net/6/docs/ref/#commands.deleteCharForward)
- Ctrl-h: [`deleteCharBackward`](https://codemirror.net/6/docs/ref/#commands.deleteCharBackward)
- Ctrl-k: [`deleteToLineEnd`](https://codemirror.net/6/docs/ref/#commands.deleteToLineEnd)
- Ctrl-Alt-h: [`deleteGroupBackward`](https://codemirror.net/6/docs/ref/#commands.deleteGroupBackward)
- Ctrl-o: [`splitLine`](https://codemirror.net/6/docs/ref/#commands.splitLine)
- Ctrl-t: [`transposeChars`](https://codemirror.net/6/docs/ref/#commands.transposeChars)
- Ctrl-v: [`cursorPageDown`](https://codemirror.net/6/docs/ref/#commands.cursorPageDown)
- Alt-v: [`cursorPageUp`](https://codemirror.net/6/docs/ref/#commands.cursorPageUp)
*/
var emacsStyleKeymap = [
	{
		key: "Ctrl-b",
		run: cursorCharLeft,
		shift: selectCharLeft,
		preventDefault: true
	},
	{
		key: "Ctrl-f",
		run: cursorCharRight,
		shift: selectCharRight
	},
	{
		key: "Ctrl-p",
		run: cursorLineUp,
		shift: selectLineUp
	},
	{
		key: "Ctrl-n",
		run: cursorLineDown,
		shift: selectLineDown
	},
	{
		key: "Ctrl-a",
		run: cursorLineStart,
		shift: selectLineStart
	},
	{
		key: "Ctrl-e",
		run: cursorLineEnd,
		shift: selectLineEnd
	},
	{
		key: "Ctrl-d",
		run: deleteCharForward
	},
	{
		key: "Ctrl-h",
		run: deleteCharBackward
	},
	{
		key: "Ctrl-k",
		run: deleteToLineEnd
	},
	{
		key: "Ctrl-Alt-h",
		run: deleteGroupBackward
	},
	{
		key: "Ctrl-o",
		run: splitLine
	},
	{
		key: "Ctrl-t",
		run: transposeChars
	},
	{
		key: "Ctrl-v",
		run: cursorPageDown
	}
];
/**
An array of key bindings closely sticking to platform-standard or
widely used bindings. (This includes the bindings from
[`emacsStyleKeymap`](https://codemirror.net/6/docs/ref/#commands.emacsStyleKeymap), with their `key`
property changed to `mac`.)

- ArrowLeft: [`cursorCharLeft`](https://codemirror.net/6/docs/ref/#commands.cursorCharLeft) ([`selectCharLeft`](https://codemirror.net/6/docs/ref/#commands.selectCharLeft) with Shift)
- ArrowRight: [`cursorCharRight`](https://codemirror.net/6/docs/ref/#commands.cursorCharRight) ([`selectCharRight`](https://codemirror.net/6/docs/ref/#commands.selectCharRight) with Shift)
- Ctrl-ArrowLeft (Alt-ArrowLeft on macOS): [`cursorGroupLeft`](https://codemirror.net/6/docs/ref/#commands.cursorGroupLeft) ([`selectGroupLeft`](https://codemirror.net/6/docs/ref/#commands.selectGroupLeft) with Shift)
- Ctrl-ArrowRight (Alt-ArrowRight on macOS): [`cursorGroupRight`](https://codemirror.net/6/docs/ref/#commands.cursorGroupRight) ([`selectGroupRight`](https://codemirror.net/6/docs/ref/#commands.selectGroupRight) with Shift)
- Cmd-ArrowLeft (on macOS): [`cursorLineStart`](https://codemirror.net/6/docs/ref/#commands.cursorLineStart) ([`selectLineStart`](https://codemirror.net/6/docs/ref/#commands.selectLineStart) with Shift)
- Cmd-ArrowRight (on macOS): [`cursorLineEnd`](https://codemirror.net/6/docs/ref/#commands.cursorLineEnd) ([`selectLineEnd`](https://codemirror.net/6/docs/ref/#commands.selectLineEnd) with Shift)
- ArrowUp: [`cursorLineUp`](https://codemirror.net/6/docs/ref/#commands.cursorLineUp) ([`selectLineUp`](https://codemirror.net/6/docs/ref/#commands.selectLineUp) with Shift)
- ArrowDown: [`cursorLineDown`](https://codemirror.net/6/docs/ref/#commands.cursorLineDown) ([`selectLineDown`](https://codemirror.net/6/docs/ref/#commands.selectLineDown) with Shift)
- Cmd-ArrowUp (on macOS): [`cursorDocStart`](https://codemirror.net/6/docs/ref/#commands.cursorDocStart) ([`selectDocStart`](https://codemirror.net/6/docs/ref/#commands.selectDocStart) with Shift)
- Cmd-ArrowDown (on macOS): [`cursorDocEnd`](https://codemirror.net/6/docs/ref/#commands.cursorDocEnd) ([`selectDocEnd`](https://codemirror.net/6/docs/ref/#commands.selectDocEnd) with Shift)
- Ctrl-ArrowUp (on macOS): [`cursorPageUp`](https://codemirror.net/6/docs/ref/#commands.cursorPageUp) ([`selectPageUp`](https://codemirror.net/6/docs/ref/#commands.selectPageUp) with Shift)
- Ctrl-ArrowDown (on macOS): [`cursorPageDown`](https://codemirror.net/6/docs/ref/#commands.cursorPageDown) ([`selectPageDown`](https://codemirror.net/6/docs/ref/#commands.selectPageDown) with Shift)
- PageUp: [`cursorPageUp`](https://codemirror.net/6/docs/ref/#commands.cursorPageUp) ([`selectPageUp`](https://codemirror.net/6/docs/ref/#commands.selectPageUp) with Shift)
- PageDown: [`cursorPageDown`](https://codemirror.net/6/docs/ref/#commands.cursorPageDown) ([`selectPageDown`](https://codemirror.net/6/docs/ref/#commands.selectPageDown) with Shift)
- Home: [`cursorLineBoundaryBackward`](https://codemirror.net/6/docs/ref/#commands.cursorLineBoundaryBackward) ([`selectLineBoundaryBackward`](https://codemirror.net/6/docs/ref/#commands.selectLineBoundaryBackward) with Shift)
- End: [`cursorLineBoundaryForward`](https://codemirror.net/6/docs/ref/#commands.cursorLineBoundaryForward) ([`selectLineBoundaryForward`](https://codemirror.net/6/docs/ref/#commands.selectLineBoundaryForward) with Shift)
- Ctrl-Home (Cmd-Home on macOS): [`cursorDocStart`](https://codemirror.net/6/docs/ref/#commands.cursorDocStart) ([`selectDocStart`](https://codemirror.net/6/docs/ref/#commands.selectDocStart) with Shift)
- Ctrl-End (Cmd-Home on macOS): [`cursorDocEnd`](https://codemirror.net/6/docs/ref/#commands.cursorDocEnd) ([`selectDocEnd`](https://codemirror.net/6/docs/ref/#commands.selectDocEnd) with Shift)
- Enter and Shift-Enter: [`insertNewlineAndIndent`](https://codemirror.net/6/docs/ref/#commands.insertNewlineAndIndent)
- Ctrl-a (Cmd-a on macOS): [`selectAll`](https://codemirror.net/6/docs/ref/#commands.selectAll)
- Backspace: [`deleteCharBackward`](https://codemirror.net/6/docs/ref/#commands.deleteCharBackward)
- Delete: [`deleteCharForward`](https://codemirror.net/6/docs/ref/#commands.deleteCharForward)
- Ctrl-Backspace (Alt-Backspace on macOS): [`deleteGroupBackward`](https://codemirror.net/6/docs/ref/#commands.deleteGroupBackward)
- Ctrl-Delete (Alt-Delete on macOS): [`deleteGroupForward`](https://codemirror.net/6/docs/ref/#commands.deleteGroupForward)
- Cmd-Backspace (macOS): [`deleteLineBoundaryBackward`](https://codemirror.net/6/docs/ref/#commands.deleteLineBoundaryBackward).
- Cmd-Delete (macOS): [`deleteLineBoundaryForward`](https://codemirror.net/6/docs/ref/#commands.deleteLineBoundaryForward).
*/
var standardKeymap = /*@__PURE__*/ [
	{
		key: "ArrowLeft",
		run: cursorCharLeft,
		shift: selectCharLeft,
		preventDefault: true
	},
	{
		key: "Mod-ArrowLeft",
		mac: "Alt-ArrowLeft",
		run: cursorGroupLeft,
		shift: selectGroupLeft,
		preventDefault: true
	},
	{
		mac: "Cmd-ArrowLeft",
		run: cursorLineBoundaryLeft,
		shift: selectLineBoundaryLeft,
		preventDefault: true
	},
	{
		key: "ArrowRight",
		run: cursorCharRight,
		shift: selectCharRight,
		preventDefault: true
	},
	{
		key: "Mod-ArrowRight",
		mac: "Alt-ArrowRight",
		run: cursorGroupRight,
		shift: selectGroupRight,
		preventDefault: true
	},
	{
		mac: "Cmd-ArrowRight",
		run: cursorLineBoundaryRight,
		shift: selectLineBoundaryRight,
		preventDefault: true
	},
	{
		key: "ArrowUp",
		run: cursorLineUp,
		shift: selectLineUp,
		preventDefault: true
	},
	{
		mac: "Cmd-ArrowUp",
		run: cursorDocStart,
		shift: selectDocStart
	},
	{
		mac: "Ctrl-ArrowUp",
		run: cursorPageUp,
		shift: selectPageUp
	},
	{
		key: "ArrowDown",
		run: cursorLineDown,
		shift: selectLineDown,
		preventDefault: true
	},
	{
		mac: "Cmd-ArrowDown",
		run: cursorDocEnd,
		shift: selectDocEnd
	},
	{
		mac: "Ctrl-ArrowDown",
		run: cursorPageDown,
		shift: selectPageDown
	},
	{
		key: "PageUp",
		run: cursorPageUp,
		shift: selectPageUp
	},
	{
		key: "PageDown",
		run: cursorPageDown,
		shift: selectPageDown
	},
	{
		key: "Home",
		run: cursorLineBoundaryBackward,
		shift: selectLineBoundaryBackward,
		preventDefault: true
	},
	{
		key: "Mod-Home",
		run: cursorDocStart,
		shift: selectDocStart
	},
	{
		key: "End",
		run: cursorLineBoundaryForward,
		shift: selectLineBoundaryForward,
		preventDefault: true
	},
	{
		key: "Mod-End",
		run: cursorDocEnd,
		shift: selectDocEnd
	},
	{
		key: "Enter",
		run: insertNewlineAndIndent,
		shift: insertNewlineAndIndent
	},
	{
		key: "Mod-a",
		run: selectAll
	},
	{
		key: "Backspace",
		run: deleteCharBackward,
		shift: deleteCharBackward,
		preventDefault: true
	},
	{
		key: "Delete",
		run: deleteCharForward,
		preventDefault: true
	},
	{
		key: "Mod-Backspace",
		mac: "Alt-Backspace",
		run: deleteGroupBackward,
		preventDefault: true
	},
	{
		key: "Mod-Delete",
		mac: "Alt-Delete",
		run: deleteGroupForward,
		preventDefault: true
	},
	{
		mac: "Mod-Backspace",
		run: deleteLineBoundaryBackward,
		preventDefault: true
	},
	{
		mac: "Mod-Delete",
		run: deleteLineBoundaryForward,
		preventDefault: true
	}
].concat(/*@__PURE__*/ emacsStyleKeymap.map((b) => ({
	mac: b.key,
	run: b.run,
	shift: b.shift
})));
/**
The default keymap. Includes all bindings from
[`standardKeymap`](https://codemirror.net/6/docs/ref/#commands.standardKeymap) plus the following:

- Alt-ArrowLeft (Ctrl-ArrowLeft on macOS): [`cursorSyntaxLeft`](https://codemirror.net/6/docs/ref/#commands.cursorSyntaxLeft) ([`selectSyntaxLeft`](https://codemirror.net/6/docs/ref/#commands.selectSyntaxLeft) with Shift)
- Alt-ArrowRight (Ctrl-ArrowRight on macOS): [`cursorSyntaxRight`](https://codemirror.net/6/docs/ref/#commands.cursorSyntaxRight) ([`selectSyntaxRight`](https://codemirror.net/6/docs/ref/#commands.selectSyntaxRight) with Shift)
- Alt-ArrowUp: [`moveLineUp`](https://codemirror.net/6/docs/ref/#commands.moveLineUp)
- Alt-ArrowDown: [`moveLineDown`](https://codemirror.net/6/docs/ref/#commands.moveLineDown)
- Shift-Alt-ArrowUp: [`copyLineUp`](https://codemirror.net/6/docs/ref/#commands.copyLineUp)
- Shift-Alt-ArrowDown: [`copyLineDown`](https://codemirror.net/6/docs/ref/#commands.copyLineDown)
- Ctrl-Alt-ArrowUp (Cmd-Alt-ArrowUp on macOS): [`addCursorAbove`](https://codemirror.net/6/docs/ref/#commands.addCursorAbove).
- Ctrl-Alt-ArrowDown (Cmd-Alt-ArrowDown on macOS): [`addCursorBelow`](https://codemirror.net/6/docs/ref/#commands.addCursorBelow).
- Escape: [`simplifySelection`](https://codemirror.net/6/docs/ref/#commands.simplifySelection)
- Ctrl-Enter (Cmd-Enter on macOS): [`insertBlankLine`](https://codemirror.net/6/docs/ref/#commands.insertBlankLine)
- Alt-l (Ctrl-l on macOS): [`selectLine`](https://codemirror.net/6/docs/ref/#commands.selectLine)
- Ctrl-i (Cmd-i on macOS): [`selectParentSyntax`](https://codemirror.net/6/docs/ref/#commands.selectParentSyntax)
- Ctrl-[ (Cmd-[ on macOS): [`indentLess`](https://codemirror.net/6/docs/ref/#commands.indentLess)
- Ctrl-] (Cmd-] on macOS): [`indentMore`](https://codemirror.net/6/docs/ref/#commands.indentMore)
- Ctrl-Alt-\\ (Cmd-Alt-\\ on macOS): [`indentSelection`](https://codemirror.net/6/docs/ref/#commands.indentSelection)
- Shift-Ctrl-k (Shift-Cmd-k on macOS): [`deleteLine`](https://codemirror.net/6/docs/ref/#commands.deleteLine)
- Shift-Ctrl-\\ (Shift-Cmd-\\ on macOS): [`cursorMatchingBracket`](https://codemirror.net/6/docs/ref/#commands.cursorMatchingBracket)
- Ctrl-/ (Cmd-/ on macOS): [`toggleComment`](https://codemirror.net/6/docs/ref/#commands.toggleComment).
- Shift-Alt-a (Shift-Ctrl-a on macOS): [`toggleBlockComment`](https://codemirror.net/6/docs/ref/#commands.toggleBlockComment).
- Ctrl-m (Alt-Shift-m on macOS): [`toggleTabFocusMode`](https://codemirror.net/6/docs/ref/#commands.toggleTabFocusMode).
*/
var defaultKeymap = /*@__PURE__*/ [
	{
		key: "Alt-ArrowLeft",
		mac: "Ctrl-ArrowLeft",
		run: cursorSyntaxLeft,
		shift: selectSyntaxLeft
	},
	{
		key: "Alt-ArrowRight",
		mac: "Ctrl-ArrowRight",
		run: cursorSyntaxRight,
		shift: selectSyntaxRight
	},
	{
		key: "Alt-ArrowUp",
		run: moveLineUp
	},
	{
		key: "Shift-Alt-ArrowUp",
		run: copyLineUp
	},
	{
		key: "Alt-ArrowDown",
		run: moveLineDown
	},
	{
		key: "Shift-Alt-ArrowDown",
		run: copyLineDown
	},
	{
		key: "Mod-Alt-ArrowUp",
		run: addCursorAbove
	},
	{
		key: "Mod-Alt-ArrowDown",
		run: addCursorBelow
	},
	{
		key: "Escape",
		run: simplifySelection
	},
	{
		key: "Mod-Enter",
		run: insertBlankLine
	},
	{
		key: "Alt-l",
		mac: "Ctrl-l",
		run: selectLine
	},
	{
		key: "Mod-i",
		run: selectParentSyntax,
		preventDefault: true
	},
	{
		key: "Mod-[",
		run: indentLess
	},
	{
		key: "Mod-]",
		run: indentMore
	},
	{
		key: "Mod-Alt-\\",
		run: indentSelection
	},
	{
		key: "Shift-Mod-k",
		run: deleteLine
	},
	{
		key: "Shift-Mod-\\",
		run: cursorMatchingBracket
	},
	{
		key: "Mod-/",
		run: toggleComment
	},
	{
		key: "Alt-A",
		mac: "Ctrl-A",
		run: toggleBlockComment
	},
	{
		key: "Ctrl-m",
		mac: "Shift-Alt-m",
		run: toggleTabFocusMode
	}
].concat(standardKeymap);
// node_modules/@codemirror/search/dist/index.js
var basicNormalize = typeof String.prototype.normalize == "function" ? (x) => x.normalize("NFKD") : (x) => x;
/**
A search cursor provides an iterator over text matches in a
document.
*/
var SearchCursor = class {
	/**
	Create a text cursor. The query is the search string, `from` to
	`to` provides the region to search.
	
	When `normalize` is given, it will be called, on both the query
	string and the content it is matched against, before comparing.
	You can, for example, create a case-insensitive search by
	passing `s => s.toLowerCase()`.
	
	Text is always normalized with
	[`.normalize("NFKD")`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/normalize)
	(when supported).
	*/
	constructor(text, query, from = 0, to = text.length, normalize, test) {
		this.test = test;
		/**
		The current match (only holds a meaningful value after
		[`next`](https://codemirror.net/6/docs/ref/#search.SearchCursor.next) has been called and when
		`done` is false).
		
		The `precise` flag will be set to false if the match starts or
		ends _inside_ a character that, when normalized, expands to
		multiple characters. It indicates that the `from`-`to` range
		covers content that isn't part of the actual match.
		*/
		this.value = {
			from: 0,
			to: 0,
			precise: false
		};
		/**
		Whether the end of the iterated region has been reached.
		*/
		this.done = false;
		this.matches = [];
		this.buffer = "";
		this.bufferPos = 0;
		this.iter = text.iterRange(from, to);
		this.bufferStart = from;
		this.normalize = normalize ? (x) => normalize(basicNormalize(x)) : basicNormalize;
		this.query = this.normalize(query);
	}
	peek() {
		if (this.bufferPos == this.buffer.length) {
			this.bufferStart += this.buffer.length;
			this.iter.next();
			if (this.iter.done) return -1;
			this.bufferPos = 0;
			this.buffer = this.iter.value;
		}
		return codePointAt(this.buffer, this.bufferPos);
	}
	/**
	Look for the next match. Updates the iterator's
	[`value`](https://codemirror.net/6/docs/ref/#search.SearchCursor.value) and
	[`done`](https://codemirror.net/6/docs/ref/#search.SearchCursor.done) properties. Should be called
	at least once before using the cursor.
	*/
	next() {
		while (this.matches.length) this.matches.pop();
		return this.nextOverlapping();
	}
	/**
	The `next` method will ignore matches that partially overlap a
	previous match. This method behaves like `next`, but includes
	such matches.
	*/
	nextOverlapping() {
		for (;;) {
			let next = this.peek();
			if (next < 0) {
				this.done = true;
				return this;
			}
			let str = fromCodePoint(next), start = this.bufferStart + this.bufferPos;
			this.bufferPos += codePointSize(next);
			let norm = this.normalize(str);
			if (norm.length) for (let i = 0, pos = start, posPrecise = true;; i++) {
				let code = norm.charCodeAt(i);
				let match = this.match(code, pos, posPrecise, this.bufferPos + this.bufferStart, i == norm.length - 1);
				if (match) {
					this.value = match;
					return this;
				}
				if (i == norm.length - 1) break;
				if (posPrecise && i < str.length && str.charCodeAt(i) == code) pos++;
				else posPrecise = false;
			}
		}
	}
	match(code, pos, posPrecise, end, endPrecise) {
		let match = null;
		for (let i = 0; i < this.matches.length;) {
			let partial = this.matches[i], keep = false;
			if (this.query.charCodeAt(partial.index) == code) {
				if (partial.index == this.query.length - 1) match = {
					from: partial.from,
					to: end,
					precise: endPrecise && partial.precise
				};
				else {
					partial.index++;
					keep = true;
				}
			}
			if (keep) i++;
			else this.matches.splice(i, 1);
		}
		if (this.query.charCodeAt(0) == code) {
			if (this.query.length == 1) match = {
				from: pos,
				to: end,
				precise: posPrecise && endPrecise
			};
			else this.matches.push({
				from: pos,
				index: 1,
				precise: posPrecise
			});
		}
		if (match && this.test && !this.test(match.from, match.to, this.buffer, this.bufferStart)) match = null;
		return match;
	}
};
if (typeof Symbol != "undefined") SearchCursor.prototype[Symbol.iterator] = function() {
	return this;
};
var empty = {
	from: -1,
	to: -1,
	match: /*@__PURE__*/ /.*/.exec(""),
	precise: true
};
var baseFlags = "gm" + (/x/.unicode == null ? "" : "u");
/**
This class is similar to [`SearchCursor`](https://codemirror.net/6/docs/ref/#search.SearchCursor)
but searches for a regular expression pattern instead of a plain
string.
*/
var RegExpCursor = class {
	/**
	Create a cursor that will search the given range in the given
	document. `query` should be the raw pattern (as you'd pass it to
	`new RegExp`).
	*/
	constructor(text, query, options, from = 0, to = text.length) {
		this.text = text;
		this.to = to;
		this.curLine = "";
		/**
		Set to `true` when the cursor has reached the end of the search
		range.
		*/
		this.done = false;
		/**
		Will contain an object with the extent of the match and the
		match object when [`next`](https://codemirror.net/6/docs/ref/#search.RegExpCursor.next)
		sucessfully finds a match. The `precise` flag is always true for
		this type of cursor, and only there to make sure this cursor is
		a subtype of `SearchCursor`.
		*/
		this.value = empty;
		if (/\\[sWDnr]|\n|\r|\[\^/.test(query)) return new MultilineRegExpCursor(text, query, options, from, to);
		this.re = new RegExp(query, baseFlags + ((options === null || options === void 0 ? void 0 : options.ignoreCase) ? "i" : ""));
		this.test = options === null || options === void 0 ? void 0 : options.test;
		this.iter = text.iter();
		let startLine = text.lineAt(from);
		this.curLineStart = startLine.from;
		this.matchPos = toCharEnd(text, from);
		this.getLine(this.curLineStart);
	}
	getLine(skip) {
		this.iter.next(skip);
		if (this.iter.lineBreak) this.curLine = "";
		else {
			this.curLine = this.iter.value;
			if (this.curLineStart + this.curLine.length > this.to) this.curLine = this.curLine.slice(0, this.to - this.curLineStart);
			this.iter.next();
		}
	}
	nextLine() {
		this.curLineStart = this.curLineStart + this.curLine.length + 1;
		if (this.curLineStart > this.to) this.curLine = "";
		else this.getLine(0);
	}
	/**
	Move to the next match, if there is one.
	*/
	next() {
		for (let off = this.matchPos - this.curLineStart;;) {
			this.re.lastIndex = off;
			let match = this.matchPos <= this.to && this.re.exec(this.curLine);
			if (match) {
				let from = this.curLineStart + match.index, to = from + match[0].length;
				this.matchPos = toCharEnd(this.text, to + (from == to ? 1 : 0));
				if (from == this.curLineStart + this.curLine.length) this.nextLine();
				if ((from < to || from > this.value.to) && (!this.test || this.test(from, to, match))) {
					this.value = {
						from,
						to,
						precise: true,
						match
					};
					return this;
				}
				off = this.matchPos - this.curLineStart;
			} else if (this.curLineStart + this.curLine.length < this.to) {
				this.nextLine();
				off = 0;
			} else {
				this.done = true;
				return this;
			}
		}
	}
};
var flattened = /*@__PURE__*/ new WeakMap();
var FlattenedDoc = class FlattenedDoc {
	constructor(from, text) {
		this.from = from;
		this.text = text;
	}
	get to() {
		return this.from + this.text.length;
	}
	static get(doc, from, to) {
		let cached = flattened.get(doc);
		if (!cached || cached.from >= to || cached.to <= from) {
			let flat = new FlattenedDoc(from, doc.sliceString(from, to));
			flattened.set(doc, flat);
			return flat;
		}
		if (cached.from == from && cached.to == to) return cached;
		let { text, from: cachedFrom } = cached;
		if (cachedFrom > from) {
			text = doc.sliceString(from, cachedFrom) + text;
			cachedFrom = from;
		}
		if (cached.to < to) text += doc.sliceString(cached.to, to);
		flattened.set(doc, new FlattenedDoc(cachedFrom, text));
		return new FlattenedDoc(from, text.slice(from - cachedFrom, to - cachedFrom));
	}
};
var MultilineRegExpCursor = class {
	constructor(text, query, options, from, to) {
		this.text = text;
		this.to = to;
		this.done = false;
		this.value = empty;
		this.matchPos = toCharEnd(text, from);
		this.re = new RegExp(query, baseFlags + ((options === null || options === void 0 ? void 0 : options.ignoreCase) ? "i" : ""));
		this.test = options === null || options === void 0 ? void 0 : options.test;
		this.flat = FlattenedDoc.get(text, from, this.chunkEnd(from + 5e3));
	}
	chunkEnd(pos) {
		return pos >= this.to ? this.to : this.text.lineAt(pos).to;
	}
	next() {
		for (;;) {
			let off = this.re.lastIndex = this.matchPos - this.flat.from;
			let match = this.re.exec(this.flat.text);
			if (match && !match[0] && match.index == off) {
				this.re.lastIndex = off + 1;
				match = this.re.exec(this.flat.text);
			}
			if (match) {
				let from = this.flat.from + match.index, to = from + match[0].length;
				if ((this.flat.to >= this.to || match.index + match[0].length <= this.flat.text.length - 10) && (!this.test || this.test(from, to, match))) {
					this.value = {
						from,
						to,
						precise: true,
						match
					};
					this.matchPos = toCharEnd(this.text, to + (from == to ? 1 : 0));
					return this;
				}
			}
			if (this.flat.to == this.to) {
				this.done = true;
				return this;
			}
			this.flat = FlattenedDoc.get(this.text, this.flat.from, this.chunkEnd(this.flat.from + this.flat.text.length * 2));
		}
	}
};
if (typeof Symbol != "undefined") RegExpCursor.prototype[Symbol.iterator] = MultilineRegExpCursor.prototype[Symbol.iterator] = function() {
	return this;
};
function validRegExp(source) {
	try {
		new RegExp(source, baseFlags);
		return true;
	} catch (_a) {
		return false;
	}
}
function toCharEnd(text, pos) {
	if (pos >= text.length) return pos;
	let line = text.lineAt(pos), next;
	while (pos < line.to && (next = line.text.charCodeAt(pos - line.from)) >= 56320 && next < 57344) pos++;
	return pos;
}
/**
Command that shows a dialog asking the user for a line number, and
when a valid position is provided, moves the cursor to that line.

Supports line numbers, relative line offsets prefixed with `+` or
`-`, document percentages suffixed with `%`, and an optional
column position by adding `:` and a second number after the line
number.
*/
var gotoLine$1 = (view) => {
	let open = getDialog(view, "cm-goto-line");
	if (open) {
		let field = open.dom.querySelector("input[type=text]");
		if (field) field.select();
		return true;
	}
	let { state } = view;
	let line = String(state.doc.lineAt(view.state.selection.main.head).number);
	let { close, result } = showDialog(view, {
		class: "cm-goto-line",
		label: state.phrase("Go to line"),
		input: {
			type: "text",
			name: "line",
			value: line
		},
		focus: true,
		submitLabel: state.phrase("go")
	});
	result.then((form) => {
		let match = form && /^([+-])?(\d+)?(:\d+)?(%)?$/.exec(form.elements["line"].value);
		if (!match) {
			view.dispatch({ effects: close });
			return;
		}
		let startLine = state.doc.lineAt(state.selection.main.head);
		let [, sign, ln, cl, percent] = match;
		let col = cl ? +cl.slice(1) : 0;
		let line = ln ? +ln : startLine.number;
		if (ln && percent) {
			let pc = line / 100;
			if (sign) pc = pc * (sign == "-" ? -1 : 1) + startLine.number / state.doc.lines;
			line = Math.round(state.doc.lines * pc);
		} else if (ln && sign) line = line * (sign == "-" ? -1 : 1) + startLine.number;
		let docLine = state.doc.line(Math.max(1, Math.min(state.doc.lines, line)));
		let selection = EditorSelection.cursor(docLine.from + Math.max(0, Math.min(col, docLine.length)));
		view.dispatch({
			effects: [close, EditorView.scrollIntoView(selection.from, { y: "center" })],
			selection
		});
	});
	return true;
};
var defaultHighlightOptions = {
	highlightWordAroundCursor: false,
	minSelectionLength: 1,
	maxMatches: 100,
	wholeWords: false
};
var highlightConfig = /*@__PURE__*/ Facet.define({ combine(options) {
	return combineConfig(options, defaultHighlightOptions, {
		highlightWordAroundCursor: (a, b) => a || b,
		minSelectionLength: Math.min,
		maxMatches: Math.min
	});
} });
/**
This extension highlights text that matches the selection. It uses
the `"cm-selectionMatch"` class for the highlighting. When
`highlightWordAroundCursor` is enabled, the word at the cursor
itself will be highlighted with `"cm-selectionMatch-main"`.
*/
function highlightSelectionMatches(options) {
	let ext = [defaultTheme, matchHighlighter];
	if (options) ext.push(highlightConfig.of(options));
	return ext;
}
var matchDeco = /*@__PURE__*/ Decoration.mark({ class: "cm-selectionMatch" });
var mainMatchDeco = /*@__PURE__*/ Decoration.mark({ class: "cm-selectionMatch cm-selectionMatch-main" });
function insideWordBoundaries(check, state, from, to) {
	return (from == 0 || check(state.sliceDoc(from - 1, from)) != CharCategory.Word) && (to == state.doc.length || check(state.sliceDoc(to, to + 1)) != CharCategory.Word);
}
function insideWord(check, state, from, to) {
	return check(state.sliceDoc(from, from + 1)) == CharCategory.Word && check(state.sliceDoc(to - 1, to)) == CharCategory.Word;
}
var matchHighlighter = /*@__PURE__*/ ViewPlugin.fromClass(class {
	constructor(view) {
		this.decorations = this.getDeco(view);
	}
	update(update) {
		if (update.selectionSet || update.docChanged || update.viewportChanged) this.decorations = this.getDeco(update.view);
	}
	getDeco(view) {
		let conf = view.state.facet(highlightConfig);
		let { state } = view, sel = state.selection;
		if (sel.ranges.length > 1) return Decoration.none;
		let range = sel.main, query, check = null;
		if (range.empty) {
			if (!conf.highlightWordAroundCursor) return Decoration.none;
			let word = state.wordAt(range.head);
			if (!word) return Decoration.none;
			check = state.charCategorizer(range.head);
			query = state.sliceDoc(word.from, word.to);
		} else {
			let len = range.to - range.from;
			if (len < conf.minSelectionLength || len > 200) return Decoration.none;
			if (conf.wholeWords) {
				query = state.sliceDoc(range.from, range.to);
				check = state.charCategorizer(range.head);
				if (!(insideWordBoundaries(check, state, range.from, range.to) && insideWord(check, state, range.from, range.to))) return Decoration.none;
			} else {
				query = state.sliceDoc(range.from, range.to);
				if (!query) return Decoration.none;
			}
		}
		let deco = [];
		for (let part of view.visibleRanges) {
			let cursor = new SearchCursor(state.doc, query, part.from, part.to);
			while (!cursor.next().done) {
				let { from, to } = cursor.value;
				if (!check || insideWordBoundaries(check, state, from, to)) {
					if (range.empty && from <= range.from && to >= range.to) deco.push(mainMatchDeco.range(from, to));
					else if (from >= range.to || to <= range.from) deco.push(matchDeco.range(from, to));
					if (deco.length > conf.maxMatches) return Decoration.none;
				}
			}
		}
		return Decoration.set(deco);
	}
}, { decorations: (v) => v.decorations });
var defaultTheme = /*@__PURE__*/ EditorView.baseTheme({
	".cm-selectionMatch": { backgroundColor: "#99ff7780" },
	".cm-searchMatch .cm-selectionMatch": { backgroundColor: "transparent" }
});
var selectWord = ({ state, dispatch }) => {
	let { selection } = state;
	let newSel = EditorSelection.create(selection.ranges.map((range) => state.wordAt(range.head) || EditorSelection.cursor(range.head)), selection.mainIndex);
	if (newSel.eq(selection)) return false;
	dispatch(state.update({ selection: newSel }));
	return true;
};
function findNextOccurrence(state, query) {
	let { main, ranges } = state.selection;
	let word = state.wordAt(main.head), fullWord = word && word.from == main.from && word.to == main.to;
	for (let cycled = false, cursor = new SearchCursor(state.doc, query, ranges[ranges.length - 1].to);;) {
		cursor.next();
		if (cursor.done) {
			if (cycled) return null;
			cursor = new SearchCursor(state.doc, query, 0, Math.max(0, ranges[ranges.length - 1].from - 1));
			cycled = true;
		} else {
			if (cycled && ranges.some((r) => r.from == cursor.value.from)) continue;
			if (fullWord) {
				let word = state.wordAt(cursor.value.from);
				if (!word || word.from != cursor.value.from || word.to != cursor.value.to) continue;
			}
			return cursor.value;
		}
	}
}
/**
Select next occurrence of the current selection. Expand selection
to the surrounding word when the selection is empty.
*/
var selectNextOccurrence = ({ state, dispatch }) => {
	let { ranges } = state.selection;
	if (ranges.some((sel) => sel.from === sel.to)) return selectWord({
		state,
		dispatch
	});
	let searchedText = state.sliceDoc(ranges[0].from, ranges[0].to);
	if (state.selection.ranges.some((r) => state.sliceDoc(r.from, r.to) != searchedText)) return false;
	let range = findNextOccurrence(state, searchedText);
	if (!range) return false;
	dispatch(state.update({
		selection: state.selection.addRange(EditorSelection.range(range.from, range.to), false),
		effects: EditorView.scrollIntoView(range.to)
	}));
	return true;
};
var searchConfigFacet = /*@__PURE__*/ Facet.define({ combine(configs) {
	return combineConfig(configs, {
		top: false,
		caseSensitive: false,
		literal: false,
		regexp: false,
		wholeWord: false,
		createPanel: (view) => new SearchPanel(view),
		scrollToMatch: (range) => EditorView.scrollIntoView(range)
	});
} });
/**
A search query. Part of the editor's search state.
*/
var SearchQuery = class {
	/**
	Create a query object.
	*/
	constructor(config) {
		this.search = config.search;
		this.caseSensitive = !!config.caseSensitive;
		this.literal = !!config.literal;
		this.regexp = !!config.regexp;
		this.replace = config.replace || "";
		this.valid = !!this.search && (!this.regexp || validRegExp(this.search));
		this.unquoted = this.unquote(this.search);
		this.wholeWord = !!config.wholeWord;
		this.test = config.test;
	}
	/**
	@internal
	*/
	unquote(text) {
		return this.literal ? text : text.replace(/\\([nrt\\])/g, (_, ch) => ch == "n" ? "\n" : ch == "r" ? "\r" : ch == "t" ? "	" : "\\");
	}
	/**
	Compare this query to another query.
	*/
	eq(other) {
		return this.search == other.search && this.replace == other.replace && this.caseSensitive == other.caseSensitive && this.regexp == other.regexp && this.wholeWord == other.wholeWord && this.test == other.test;
	}
	/**
	@internal
	*/
	create() {
		return this.regexp ? new RegExpQuery(this) : new StringQuery(this);
	}
	/**
	Get a search cursor for this query, searching through the given
	range in the given state.
	*/
	getCursor(state, from = 0, to) {
		let st = state.doc ? state : EditorState.create({ doc: state });
		if (to == null) to = st.doc.length;
		return this.regexp ? regexpCursor(this, st, from, to) : stringCursor(this, st, from, to);
	}
};
var QueryType = class {
	constructor(spec) {
		this.spec = spec;
	}
};
function wrapStringTest(test, state, inner) {
	return (from, to, buffer, bufferPos) => {
		if (inner && !inner(from, to, buffer, bufferPos)) return false;
		return test(from >= bufferPos && to <= bufferPos + buffer.length ? buffer.slice(from - bufferPos, to - bufferPos) : state.doc.sliceString(from, to), state, from, to);
	};
}
function stringCursor(spec, state, from, to) {
	let test;
	if (spec.wholeWord) test = stringWordTest(state.doc, state.charCategorizer(state.selection.main.head));
	if (spec.test) test = wrapStringTest(spec.test, state, test);
	return new SearchCursor(state.doc, spec.unquoted, from, to, spec.caseSensitive ? void 0 : (x) => x.toLowerCase(), test);
}
function stringWordTest(doc, categorizer) {
	return (from, to, buf, bufPos) => {
		if (bufPos > from || bufPos + buf.length < to) {
			bufPos = Math.max(0, from - 2);
			buf = doc.sliceString(bufPos, Math.min(doc.length, to + 2));
		}
		return (categorizer(charBefore(buf, from - bufPos)) != CharCategory.Word || categorizer(charAfter(buf, from - bufPos)) != CharCategory.Word) && (categorizer(charAfter(buf, to - bufPos)) != CharCategory.Word || categorizer(charBefore(buf, to - bufPos)) != CharCategory.Word);
	};
}
var StringQuery = class extends QueryType {
	constructor(spec) {
		super(spec);
	}
	nextMatch(state, curFrom, curTo) {
		let cursor = stringCursor(this.spec, state, curTo, state.doc.length).nextOverlapping();
		if (cursor.done) {
			let end = Math.min(state.doc.length, curFrom + this.spec.unquoted.length);
			cursor = stringCursor(this.spec, state, 0, end).nextOverlapping();
		}
		return cursor.done || cursor.value.from == curFrom && cursor.value.to == curTo ? null : cursor.value;
	}
	prevMatchInRange(state, from, to) {
		for (let pos = to;;) {
			let start = Math.max(from, pos - 1e4 - this.spec.unquoted.length);
			let cursor = stringCursor(this.spec, state, start, pos), range = null;
			while (!cursor.nextOverlapping().done) range = cursor.value;
			if (range) return range;
			if (start == from) return null;
			pos -= 1e4;
		}
	}
	prevMatch(state, curFrom, curTo) {
		let found = this.prevMatchInRange(state, 0, curFrom);
		if (!found) found = this.prevMatchInRange(state, Math.max(0, curTo - this.spec.unquoted.length), state.doc.length);
		return found && (found.from != curFrom || found.to != curTo) ? found : null;
	}
	getReplacement(_result) {
		return this.spec.unquote(this.spec.replace);
	}
	matchAll(state, limit) {
		let cursor = stringCursor(this.spec, state, 0, state.doc.length), ranges = [];
		while (!cursor.next().done) {
			if (ranges.length >= limit) return null;
			ranges.push(cursor.value);
		}
		return ranges;
	}
	highlight(state, from, to, add) {
		let cursor = stringCursor(this.spec, state, Math.max(0, from - this.spec.unquoted.length), Math.min(to + this.spec.unquoted.length, state.doc.length));
		while (!cursor.next().done) add(cursor.value.from, cursor.value.to);
	}
};
function wrapRegexpTest(test, state, inner) {
	return (from, to, match) => {
		return (!inner || inner(from, to, match)) && test(match[0], state, from, to);
	};
}
function regexpCursor(spec, state, from, to) {
	let test;
	if (spec.wholeWord) test = regexpWordTest(state.charCategorizer(state.selection.main.head));
	if (spec.test) test = wrapRegexpTest(spec.test, state, test);
	return new RegExpCursor(state.doc, spec.search, {
		ignoreCase: !spec.caseSensitive,
		test
	}, from, to);
}
function charBefore(str, index) {
	return str.slice(findClusterBreak(str, index, false), index);
}
function charAfter(str, index) {
	return str.slice(index, findClusterBreak(str, index));
}
function regexpWordTest(categorizer) {
	return (_from, _to, match) => !match[0].length || (categorizer(charBefore(match.input, match.index)) != CharCategory.Word || categorizer(charAfter(match.input, match.index)) != CharCategory.Word) && (categorizer(charAfter(match.input, match.index + match[0].length)) != CharCategory.Word || categorizer(charBefore(match.input, match.index + match[0].length)) != CharCategory.Word);
}
var RegExpQuery = class extends QueryType {
	nextMatch(state, curFrom, curTo) {
		let cursor = regexpCursor(this.spec, state, curTo, state.doc.length).next();
		if (cursor.done) cursor = regexpCursor(this.spec, state, 0, curFrom).next();
		return cursor.done ? null : cursor.value;
	}
	prevMatchInRange(state, from, to) {
		for (let size = 1;; size++) {
			let start = Math.max(from, to - size * 1e4);
			let cursor = regexpCursor(this.spec, state, start, to), range = null;
			while (!cursor.next().done) range = cursor.value;
			if (range && (start == from || range.from > start + 10)) return range;
			if (start == from) return null;
		}
	}
	prevMatch(state, curFrom, curTo) {
		return this.prevMatchInRange(state, 0, curFrom) || this.prevMatchInRange(state, curTo, state.doc.length);
	}
	getReplacement(result) {
		return this.spec.unquote(this.spec.replace).replace(/\$([$&]|\d+)/g, (m, i) => {
			if (i == "&") return result.match[0];
			if (i == "$") return "$";
			for (let l = i.length; l > 0; l--) {
				let n = +i.slice(0, l);
				if (n > 0 && n < result.match.length) return result.match[n] + i.slice(l);
			}
			return m;
		});
	}
	matchAll(state, limit) {
		let cursor = regexpCursor(this.spec, state, 0, state.doc.length), ranges = [];
		while (!cursor.next().done) {
			if (ranges.length >= limit) return null;
			ranges.push(cursor.value);
		}
		return ranges;
	}
	highlight(state, from, to, add) {
		let cursor = regexpCursor(this.spec, state, Math.max(0, from - 250), Math.min(to + 250, state.doc.length));
		while (!cursor.next().done) add(cursor.value.from, cursor.value.to);
	}
};
/**
A state effect that updates the current search query. Note that
this only has an effect if the search state has been initialized
(by including [`search`](https://codemirror.net/6/docs/ref/#search.search) in your configuration or
by running [`openSearchPanel`](https://codemirror.net/6/docs/ref/#search.openSearchPanel) at least
once).
*/
var setSearchQuery = /*@__PURE__*/ StateEffect.define();
var togglePanel$1 = /*@__PURE__*/ StateEffect.define();
var searchState = /*@__PURE__*/ StateField.define({
	create(state) {
		return new SearchState(defaultQuery(state).create(), null);
	},
	update(value, tr) {
		for (let effect of tr.effects) if (effect.is(setSearchQuery)) value = new SearchState(effect.value.create(), value.panel);
		else if (effect.is(togglePanel$1)) value = new SearchState(value.query, effect.value ? createSearchPanel : null);
		return value;
	},
	provide: (f) => showPanel.from(f, (val) => val.panel)
});
var SearchState = class {
	constructor(query, panel) {
		this.query = query;
		this.panel = panel;
	}
};
var matchMark = /*@__PURE__*/ Decoration.mark({ class: "cm-searchMatch" });
var selectedMatchMark = /*@__PURE__*/ Decoration.mark({ class: "cm-searchMatch cm-searchMatch-selected" });
var searchHighlighter = /*@__PURE__*/ ViewPlugin.fromClass(class {
	constructor(view) {
		this.view = view;
		this.decorations = this.highlight(view.state.field(searchState));
	}
	update(update) {
		let state = update.state.field(searchState);
		if (state != update.startState.field(searchState) || update.docChanged || update.selectionSet || update.viewportChanged) this.decorations = this.highlight(state);
	}
	highlight({ query, panel }) {
		if (!panel || !query.spec.valid) return Decoration.none;
		let { view } = this;
		let builder = new RangeSetBuilder();
		for (let i = 0, ranges = view.visibleRanges, l = ranges.length; i < l; i++) {
			let { from, to } = ranges[i];
			while (i < l - 1 && to > ranges[i + 1].from - 500) to = ranges[++i].to;
			query.highlight(view.state, from, to, (from, to) => {
				let selected = view.state.selection.ranges.some((r) => r.from == from && r.to == to);
				builder.add(from, to, selected ? selectedMatchMark : matchMark);
			});
		}
		return builder.finish();
	}
}, { decorations: (v) => v.decorations });
function searchCommand(f) {
	return (view) => {
		let state = view.state.field(searchState, false);
		return state && state.query.spec.valid ? f(view, state) : openSearchPanel(view);
	};
}
/**
Open the search panel if it isn't already open, and move the
selection to the first match after the current main selection.
Will wrap around to the start of the document when it reaches the
end.
*/
var findNext = /*@__PURE__*/ searchCommand((view, { query }) => {
	let { to } = view.state.selection.main;
	let next = query.nextMatch(view.state, to, to);
	if (!next) return false;
	let selection = EditorSelection.single(next.from, next.to);
	let config = view.state.facet(searchConfigFacet);
	view.dispatch({
		selection,
		effects: [announceMatch(view, next), config.scrollToMatch(selection.main, view)],
		userEvent: "select.search"
	});
	selectSearchInput(view);
	return true;
});
/**
Move the selection to the previous instance of the search query,
before the current main selection. Will wrap past the start
of the document to start searching at the end again.
*/
var findPrevious = /*@__PURE__*/ searchCommand((view, { query }) => {
	let { state } = view, { from } = state.selection.main;
	let prev = query.prevMatch(state, from, from);
	if (!prev) return false;
	let selection = EditorSelection.single(prev.from, prev.to);
	let config = view.state.facet(searchConfigFacet);
	view.dispatch({
		selection,
		effects: [announceMatch(view, prev), config.scrollToMatch(selection.main, view)],
		userEvent: "select.search"
	});
	selectSearchInput(view);
	return true;
});
/**
Select all instances of the search query.
*/
var selectMatches = /*@__PURE__*/ searchCommand((view, { query }) => {
	let ranges = query.matchAll(view.state, 1e3);
	if (!ranges || !ranges.length) return false;
	view.dispatch({
		selection: EditorSelection.create(ranges.map((r) => EditorSelection.range(r.from, r.to))),
		userEvent: "select.search.matches"
	});
	return true;
});
/**
Select all instances of the currently selected text.
*/
var selectSelectionMatches = ({ state, dispatch }) => {
	let sel = state.selection;
	if (sel.ranges.length > 1 || sel.main.empty) return false;
	let { from, to } = sel.main;
	let ranges = [], main = 0;
	for (let cur = new SearchCursor(state.doc, state.sliceDoc(from, to)); !cur.next().done;) {
		if (ranges.length > 1e3) return false;
		if (cur.value.from == from) main = ranges.length;
		ranges.push(EditorSelection.range(cur.value.from, cur.value.to));
	}
	dispatch(state.update({
		selection: EditorSelection.create(ranges, main),
		userEvent: "select.search.matches"
	}));
	return true;
};
/**
Replace the current match of the search query.
*/
var replaceNext = /*@__PURE__*/ searchCommand((view, { query }) => {
	let { state } = view, { from, to } = state.selection.main;
	if (state.readOnly) return false;
	let match = query.nextMatch(state, from, from);
	if (!match) return false;
	let next = match;
	let changes = [], selection, replacement;
	let effects = [];
	if (!next.precise) next = query.nextMatch(state, next.from, next.to);
	else if (next.from == from && next.to == to) {
		replacement = state.toText(query.getReplacement(next));
		changes.push({
			from: next.from,
			to: next.to,
			insert: replacement
		});
		next = query.nextMatch(state, next.from, next.to);
		effects.push(EditorView.announce.of(state.phrase("replaced match on line $", state.doc.lineAt(from).number) + "."));
	}
	let changeSet = view.state.changes(changes);
	if (next) {
		selection = EditorSelection.single(next.from, next.to).map(changeSet);
		effects.push(announceMatch(view, next));
		effects.push(state.facet(searchConfigFacet).scrollToMatch(selection.main, view));
	}
	view.dispatch({
		changes: changeSet,
		selection,
		effects,
		userEvent: "input.replace"
	});
	return true;
});
/**
Replace all instances of the search query with the given
replacement.
*/
var replaceAll = /*@__PURE__*/ searchCommand((view, { query }) => {
	if (view.state.readOnly) return false;
	let changes = [];
	for (let match of query.matchAll(view.state, 1e9)) {
		let { from, to, precise } = match;
		if (precise) changes.push({
			from,
			to,
			insert: query.getReplacement(match)
		});
	}
	if (!changes.length) return false;
	let announceText = view.state.phrase("replaced $ matches", changes.length) + ".";
	view.dispatch({
		changes,
		effects: EditorView.announce.of(announceText),
		userEvent: "input.replace.all"
	});
	return true;
});
function createSearchPanel(view) {
	return view.state.facet(searchConfigFacet).createPanel(view);
}
function defaultQuery(state, fallback) {
	var _a, _b, _c, _d, _e;
	let sel = state.selection.main;
	let selText = sel.empty || sel.to > sel.from + 100 ? "" : state.sliceDoc(sel.from, sel.to);
	if (fallback && !selText) return fallback;
	let config = state.facet(searchConfigFacet);
	return new SearchQuery({
		search: ((_a = fallback === null || fallback === void 0 ? void 0 : fallback.literal) !== null && _a !== void 0 ? _a : config.literal) ? selText : selText.replace(/\n/g, "\\n"),
		caseSensitive: (_b = fallback === null || fallback === void 0 ? void 0 : fallback.caseSensitive) !== null && _b !== void 0 ? _b : config.caseSensitive,
		literal: (_c = fallback === null || fallback === void 0 ? void 0 : fallback.literal) !== null && _c !== void 0 ? _c : config.literal,
		regexp: (_d = fallback === null || fallback === void 0 ? void 0 : fallback.regexp) !== null && _d !== void 0 ? _d : config.regexp,
		wholeWord: (_e = fallback === null || fallback === void 0 ? void 0 : fallback.wholeWord) !== null && _e !== void 0 ? _e : config.wholeWord
	});
}
function getSearchInput(view) {
	let panel = getPanel(view, createSearchPanel);
	return panel && panel.dom.querySelector("[main-field]");
}
function selectSearchInput(view) {
	let input = getSearchInput(view);
	if (input && input == view.root.activeElement) input.select();
}
/**
Make sure the search panel is open and focused.
*/
var openSearchPanel = (view) => {
	let state = view.state.field(searchState, false);
	if (state && state.panel) {
		let searchInput = getSearchInput(view);
		if (searchInput && searchInput != view.root.activeElement) {
			let query = defaultQuery(view.state, state.query.spec);
			if (query.valid) view.dispatch({ effects: setSearchQuery.of(query) });
			searchInput.focus();
			searchInput.select();
		}
	} else view.dispatch({ effects: [togglePanel$1.of(true), state ? setSearchQuery.of(defaultQuery(view.state, state.query.spec)) : StateEffect.appendConfig.of(searchExtensions)] });
	return true;
};
/**
Close the search panel.
*/
var closeSearchPanel = (view) => {
	let state = view.state.field(searchState, false);
	if (!state || !state.panel) return false;
	let panel = getPanel(view, createSearchPanel);
	if (panel && panel.dom.contains(view.root.activeElement)) view.focus();
	view.dispatch({ effects: togglePanel$1.of(false) });
	return true;
};
/**
Default search-related key bindings.

- Mod-f: [`openSearchPanel`](https://codemirror.net/6/docs/ref/#search.openSearchPanel)
- F3, Mod-g: [`findNext`](https://codemirror.net/6/docs/ref/#search.findNext)
- Shift-F3, Shift-Mod-g: [`findPrevious`](https://codemirror.net/6/docs/ref/#search.findPrevious)
- Mod-Alt-g: [`gotoLine`](https://codemirror.net/6/docs/ref/#search.gotoLine)
- Mod-d: [`selectNextOccurrence`](https://codemirror.net/6/docs/ref/#search.selectNextOccurrence)
*/
var searchKeymap = [
	{
		key: "Mod-f",
		run: openSearchPanel,
		scope: "editor search-panel"
	},
	{
		key: "F3",
		run: findNext,
		shift: findPrevious,
		scope: "editor search-panel",
		preventDefault: true
	},
	{
		key: "Mod-g",
		run: findNext,
		shift: findPrevious,
		scope: "editor search-panel",
		preventDefault: true
	},
	{
		key: "Escape",
		run: closeSearchPanel,
		scope: "editor search-panel"
	},
	{
		key: "Mod-Shift-l",
		run: selectSelectionMatches
	},
	{
		key: "Mod-Alt-g",
		run: gotoLine$1
	},
	{
		key: "Mod-d",
		run: selectNextOccurrence,
		preventDefault: true
	}
];
var SearchPanel = class {
	constructor(view) {
		this.view = view;
		let query = this.query = view.state.field(searchState).query.spec;
		this.commit = this.commit.bind(this);
		this.searchField = crelt("input", {
			value: query.search,
			placeholder: phrase(view, "Find"),
			"aria-label": phrase(view, "Find"),
			class: "cm-textfield",
			name: "search",
			form: "",
			"main-field": "true",
			onchange: this.commit,
			onkeyup: this.commit
		});
		this.replaceField = crelt("input", {
			value: query.replace,
			placeholder: phrase(view, "Replace"),
			"aria-label": phrase(view, "Replace"),
			class: "cm-textfield",
			name: "replace",
			form: "",
			onchange: this.commit,
			onkeyup: this.commit
		});
		this.caseField = crelt("input", {
			type: "checkbox",
			name: "case",
			form: "",
			checked: query.caseSensitive,
			onchange: this.commit
		});
		this.reField = crelt("input", {
			type: "checkbox",
			name: "re",
			form: "",
			checked: query.regexp,
			onchange: this.commit
		});
		this.wordField = crelt("input", {
			type: "checkbox",
			name: "word",
			form: "",
			checked: query.wholeWord,
			onchange: this.commit
		});
		function button(name, onclick, content) {
			return crelt("button", {
				class: "cm-button",
				name,
				onclick,
				type: "button"
			}, content);
		}
		this.dom = crelt("div", {
			onkeydown: (e) => this.keydown(e),
			class: "cm-search"
		}, [
			this.searchField,
			button("next", () => findNext(view), [phrase(view, "next")]),
			button("prev", () => findPrevious(view), [phrase(view, "previous")]),
			button("select", () => selectMatches(view), [phrase(view, "all")]),
			crelt("label", null, [this.caseField, phrase(view, "match case")]),
			crelt("label", null, [this.reField, phrase(view, "regexp")]),
			crelt("label", null, [this.wordField, phrase(view, "by word")]),
			...view.state.readOnly ? [] : [
				crelt("br"),
				this.replaceField,
				button("replace", () => replaceNext(view), [phrase(view, "replace")]),
				button("replaceAll", () => replaceAll(view), [phrase(view, "replace all")])
			],
			crelt("button", {
				name: "close",
				onclick: () => closeSearchPanel(view),
				"aria-label": phrase(view, "close"),
				type: "button"
			}, ["×"])
		]);
	}
	commit() {
		let query = new SearchQuery({
			search: this.searchField.value,
			caseSensitive: this.caseField.checked,
			regexp: this.reField.checked,
			wholeWord: this.wordField.checked,
			replace: this.replaceField.value
		});
		if (!query.eq(this.query)) {
			this.query = query;
			this.view.dispatch({ effects: setSearchQuery.of(query) });
		}
	}
	keydown(e) {
		if (runScopeHandlers(this.view, e, "search-panel")) e.preventDefault();
		else if (e.keyCode == 13 && e.target == this.searchField) {
			e.preventDefault();
			(e.shiftKey ? findPrevious : findNext)(this.view);
		} else if (e.keyCode == 13 && e.target == this.replaceField) {
			e.preventDefault();
			replaceNext(this.view);
		}
	}
	update(update) {
		for (let tr of update.transactions) for (let effect of tr.effects) if (effect.is(setSearchQuery) && !effect.value.eq(this.query)) this.setQuery(effect.value);
	}
	setQuery(query) {
		this.query = query;
		this.searchField.value = query.search;
		this.replaceField.value = query.replace;
		this.caseField.checked = query.caseSensitive;
		this.reField.checked = query.regexp;
		this.wordField.checked = query.wholeWord;
	}
	mount() {
		this.searchField.select();
	}
	get pos() {
		return 80;
	}
	get top() {
		return this.view.state.facet(searchConfigFacet).top;
	}
};
function phrase(view, phrase) {
	return view.state.phrase(phrase);
}
var AnnounceMargin = 30;
var Break = /[\s\.,:;?!]/;
function announceMatch(view, { from, to }) {
	let line = view.state.doc.lineAt(from), lineEnd = view.state.doc.lineAt(to).to;
	let start = Math.max(line.from, from - AnnounceMargin), end = Math.min(lineEnd, to + AnnounceMargin);
	let text = view.state.sliceDoc(start, end);
	if (start != line.from) {
		for (let i = 0; i < AnnounceMargin; i++) if (!Break.test(text[i + 1]) && Break.test(text[i])) {
			text = text.slice(i);
			break;
		}
	}
	if (end != lineEnd) {
		for (let i = text.length - 1; i > text.length - AnnounceMargin; i--) if (!Break.test(text[i - 1]) && Break.test(text[i])) {
			text = text.slice(0, i);
			break;
		}
	}
	return EditorView.announce.of(`${view.state.phrase("current match")}. ${text} ${view.state.phrase("on line")} ${line.number}.`);
}
var baseTheme$1 = /*@__PURE__*/ EditorView.baseTheme({
	".cm-panel.cm-search": {
		padding: "2px 6px 4px",
		position: "relative",
		"& [name=close]": {
			position: "absolute",
			top: "0",
			right: "4px",
			backgroundColor: "inherit",
			border: "none",
			font: "inherit",
			padding: 0,
			margin: 0
		},
		"& input, & button, & label": { margin: ".2em .6em .2em 0" },
		"& input[type=checkbox]": { marginRight: ".2em" },
		"& label": {
			fontSize: "80%",
			whiteSpace: "pre"
		}
	},
	"&light .cm-searchMatch": { backgroundColor: "#ffff0054" },
	"&dark .cm-searchMatch": { backgroundColor: "#00ffff8a" },
	"&light .cm-searchMatch-selected": { backgroundColor: "#ff6a0054" },
	"&dark .cm-searchMatch-selected": { backgroundColor: "#ff00ff8a" }
});
var searchExtensions = [
	searchState,
	/*@__PURE__*/ Prec.low(searchHighlighter),
	baseTheme$1
];
// node_modules/@codemirror/lint/dist/index.js
var SelectedDiagnostic = class {
	constructor(from, to, diagnostic) {
		this.from = from;
		this.to = to;
		this.diagnostic = diagnostic;
	}
};
var LintState = class LintState {
	constructor(diagnostics, panel, selected) {
		this.diagnostics = diagnostics;
		this.panel = panel;
		this.selected = selected;
	}
	static init(diagnostics, panel, state) {
		let diagnosticFilter = state.facet(lintConfig).markerFilter;
		if (diagnosticFilter) diagnostics = diagnosticFilter(diagnostics, state);
		let sorted = diagnostics.slice().sort((a, b) => a.from - b.from || a.to - b.to);
		let deco = new RangeSetBuilder(), active = [], pos = 0;
		let scan = state.doc.iter(), scanPos = 0, docLen = state.doc.length;
		for (let i = 0;;) {
			let next = i == sorted.length ? null : sorted[i];
			if (!next && !active.length) break;
			let from, to;
			if (active.length) {
				from = pos;
				to = active.reduce((p, d) => Math.min(p, d.to), next && next.from > from ? next.from : 1e8);
			} else {
				from = next.from;
				if (from > docLen) break;
				to = next.to;
				active.push(next);
				i++;
			}
			while (i < sorted.length) {
				let next = sorted[i];
				if (next.from == from && (next.to > next.from || next.to == from)) {
					active.push(next);
					i++;
					to = Math.min(next.to, to);
				} else {
					to = Math.min(next.from, to);
					break;
				}
			}
			to = Math.min(to, docLen);
			let widget = false;
			if (active.some((d) => d.from == from && (d.to == to || to == docLen))) {
				widget = from == to;
				if (!widget && to - from < 10) {
					let behind = from - (scanPos + scan.value.length);
					if (behind > 0) {
						scan.next(behind);
						scanPos = from;
					}
					for (let check = from;;) {
						if (check >= to) {
							widget = true;
							break;
						}
						if (!scan.lineBreak && scanPos + scan.value.length > check) break;
						check = scanPos + scan.value.length;
						scanPos += scan.value.length;
						scan.next();
					}
				}
			}
			let sev = maxSeverity(active);
			if (widget) deco.add(from, from, Decoration.widget({
				widget: new DiagnosticWidget(sev),
				diagnostics: active.slice()
			}));
			else {
				let markClass = active.reduce((c, d) => d.markClass ? c + " " + d.markClass : c, "");
				deco.add(from, to, Decoration.mark({
					class: "cm-lintRange cm-lintRange-" + sev + markClass,
					diagnostics: active.slice(),
					inclusiveEnd: active.some((a) => a.to > to)
				}));
			}
			pos = to;
			if (pos == docLen) break;
			for (let i = 0; i < active.length; i++) if (active[i].to <= pos) active.splice(i--, 1);
		}
		let set = deco.finish();
		return new LintState(set, panel, findDiagnostic(set));
	}
};
function findDiagnostic(diagnostics, diagnostic = null, after = 0) {
	let found = null;
	diagnostics.between(after, 1e9, (from, to, { spec }) => {
		if (diagnostic && spec.diagnostics.indexOf(diagnostic) < 0) return;
		if (!found) found = new SelectedDiagnostic(from, to, diagnostic || spec.diagnostics[0]);
		else if (spec.diagnostics.indexOf(found.diagnostic) < 0) return false;
		else found = new SelectedDiagnostic(found.from, to, found.diagnostic);
	});
	return found;
}
function hideTooltip(tr, tooltip) {
	let from = tooltip.pos, to = tooltip.end || from;
	let result = tr.state.facet(lintConfig).hideOn(tr, from, to);
	if (result != null) return result;
	let line = tr.startState.doc.lineAt(tooltip.pos);
	return !!(tr.effects.some((e) => e.is(setDiagnosticsEffect)) || tr.changes.touchesRange(line.from, Math.max(line.to, to)));
}
function maybeEnableLint(state, effects) {
	return state.field(lintState, false) ? effects : effects.concat(StateEffect.appendConfig.of(lintExtensions));
}
/**
The state effect that updates the set of active diagnostics. Can
be useful when writing an extension that needs to track these.
*/
var setDiagnosticsEffect = /*@__PURE__*/ StateEffect.define();
var togglePanel = /*@__PURE__*/ StateEffect.define();
var movePanelSelection = /*@__PURE__*/ StateEffect.define();
var lintState = /*@__PURE__*/ StateField.define({
	create() {
		return new LintState(Decoration.none, null, null);
	},
	update(value, tr) {
		if (tr.docChanged && value.diagnostics.size) {
			let mapped = value.diagnostics.map(tr.changes), selected = null, panel = value.panel;
			if (value.selected) {
				let selPos = tr.changes.mapPos(value.selected.from, 1);
				selected = findDiagnostic(mapped, value.selected.diagnostic, selPos) || findDiagnostic(mapped, null, selPos);
			}
			if (!mapped.size && panel && tr.state.facet(lintConfig).autoPanel) panel = null;
			value = new LintState(mapped, panel, selected);
		}
		for (let effect of tr.effects) if (effect.is(setDiagnosticsEffect)) {
			let panel = !tr.state.facet(lintConfig).autoPanel ? value.panel : effect.value.length ? LintPanel.open : null;
			value = LintState.init(effect.value, panel, tr.state);
		} else if (effect.is(togglePanel)) value = new LintState(value.diagnostics, effect.value ? LintPanel.open : null, value.selected);
		else if (effect.is(movePanelSelection)) value = new LintState(value.diagnostics, value.panel, effect.value);
		return value;
	},
	provide: (f) => [showPanel.from(f, (val) => val.panel), EditorView.decorations.from(f, (s) => s.diagnostics)]
});
var activeMark = /*@__PURE__*/ Decoration.mark({ class: "cm-lintRange cm-lintRange-active" });
function lintTooltip(view, pos, side) {
	let { diagnostics } = view.state.field(lintState);
	let found, start = -1, end = -1;
	diagnostics.between(pos - (side < 0 ? 1 : 0), pos + (side > 0 ? 1 : 0), (from, to, { spec }) => {
		if (pos >= from && pos <= to && (from == to || (pos > from || side > 0) && (pos < to || side < 0))) {
			found = spec.diagnostics;
			start = from;
			end = to;
			return false;
		}
	});
	let diagnosticFilter = view.state.facet(lintConfig).tooltipFilter;
	if (found && diagnosticFilter) found = diagnosticFilter(found, view.state);
	if (!found) return null;
	return {
		pos: start,
		end,
		above: true,
		create() {
			return { dom: diagnosticsTooltip(view, found) };
		}
	};
}
function diagnosticsTooltip(view, diagnostics) {
	return crelt("ul", { class: "cm-tooltip-lint" }, diagnostics.map((d) => renderDiagnostic(view, d, false)));
}
/**
Command to open and focus the lint panel.
*/
var openLintPanel = (view) => {
	let field = view.state.field(lintState, false);
	if (!field || !field.panel) view.dispatch({ effects: maybeEnableLint(view.state, [togglePanel.of(true)]) });
	let panel = getPanel(view, LintPanel.open);
	if (panel) panel.dom.querySelector(".cm-panel-lint ul").focus();
	return true;
};
/**
Command to close the lint panel, when open.
*/
var closeLintPanel = (view) => {
	let field = view.state.field(lintState, false);
	if (!field || !field.panel) return false;
	view.dispatch({ effects: togglePanel.of(false) });
	return true;
};
/**
Move the selection to the next diagnostic.
*/
var nextDiagnostic = (view) => {
	let field = view.state.field(lintState, false);
	if (!field) return false;
	let sel = view.state.selection.main, next = findDiagnostic(field.diagnostics, null, sel.to + 1);
	if (!next) {
		next = findDiagnostic(field.diagnostics, null, 0);
		if (!next || next.from == sel.from && next.to == sel.to) return false;
	}
	view.dispatch({
		selection: {
			anchor: next.from,
			head: next.to
		},
		scrollIntoView: true
	});
	activateHover(view, next.from, 1, {
		tooltip: lintHover,
		until: (tr) => tr.docChanged || tr.newSelection.main.head < next.from || tr.newSelection.main.head > next.to
	});
	return true;
};
/**
A set of default key bindings for the lint functionality.

- Ctrl-Shift-m (Cmd-Shift-m on macOS): [`openLintPanel`](https://codemirror.net/6/docs/ref/#lint.openLintPanel)
- F8: [`nextDiagnostic`](https://codemirror.net/6/docs/ref/#lint.nextDiagnostic)
*/
var lintKeymap = [{
	key: "Mod-Shift-m",
	run: openLintPanel,
	preventDefault: true
}, {
	key: "F8",
	run: nextDiagnostic
}];
var lintConfig = /*@__PURE__*/ Facet.define({ combine(input) {
	return {
		sources: input.map((i) => i.source).filter((x) => x != null),
		...combineConfig(input.map((i) => i.config), {
			delay: 750,
			markerFilter: null,
			tooltipFilter: null,
			needsRefresh: null,
			hideOn: () => null
		}, {
			delay: Math.max,
			markerFilter: combineFilter,
			tooltipFilter: combineFilter,
			needsRefresh: (a, b) => !a ? b : !b ? a : (u) => a(u) || b(u),
			hideOn: (a, b) => !a ? b : !b ? a : (t, x, y) => a(t, x, y) || b(t, x, y),
			autoPanel: (a, b) => a || b
		})
	};
} });
function combineFilter(a, b) {
	return !a ? b : !b ? a : (d, s) => b(a(d, s), s);
}
function assignKeys(actions) {
	let assigned = [];
	if (actions) actions: for (let { name } of actions) {
		for (let i = 0; i < name.length; i++) {
			let ch = name[i];
			if (/[a-zA-Z]/.test(ch) && !assigned.some((c) => c.toLowerCase() == ch.toLowerCase())) {
				assigned.push(ch);
				continue actions;
			}
		}
		assigned.push("");
	}
	return assigned;
}
function renderDiagnostic(view, diagnostic, inPanel) {
	var _a;
	let keys = inPanel ? assignKeys(diagnostic.actions) : [];
	return crelt("li", { class: "cm-diagnostic cm-diagnostic-" + diagnostic.severity }, crelt("span", { class: "cm-diagnosticText" }, diagnostic.renderMessage ? diagnostic.renderMessage(view) : diagnostic.message), (_a = diagnostic.actions) === null || _a === void 0 ? void 0 : _a.map((action, i) => {
		let fired = false, click = (e) => {
			e.preventDefault();
			if (fired) return;
			fired = true;
			let found = findDiagnostic(view.state.field(lintState).diagnostics, diagnostic);
			if (found) action.apply(view, found.from, found.to);
		};
		let { name } = action, keyIndex = keys[i] ? name.indexOf(keys[i]) : -1;
		let nameElt = keyIndex < 0 ? name : [
			name.slice(0, keyIndex),
			crelt("u", name.slice(keyIndex, keyIndex + 1)),
			name.slice(keyIndex + 1)
		];
		let markClass = action.markClass ? " " + action.markClass : "";
		return crelt("button", {
			type: "button",
			class: "cm-diagnosticAction" + markClass,
			onclick: click,
			onmousedown: click,
			"aria-label": ` Action: ${name}${keyIndex < 0 ? "" : ` (access key "${keys[i]})"`}.`
		}, nameElt);
	}), diagnostic.source && crelt("div", { class: "cm-diagnosticSource" }, diagnostic.source));
}
var DiagnosticWidget = class extends WidgetType {
	constructor(sev) {
		super();
		this.sev = sev;
	}
	eq(other) {
		return other.sev == this.sev;
	}
	toDOM() {
		return crelt("span", { class: "cm-lintPoint cm-lintPoint-" + this.sev });
	}
};
var PanelItem = class {
	constructor(view, diagnostic) {
		this.diagnostic = diagnostic;
		this.id = "item_" + Math.floor(Math.random() * 0xffffffff).toString(16);
		this.dom = renderDiagnostic(view, diagnostic, true);
		this.dom.id = this.id;
		this.dom.setAttribute("role", "option");
	}
};
var LintPanel = class LintPanel {
	constructor(view) {
		this.view = view;
		this.items = [];
		let onkeydown = (event) => {
			if (event.ctrlKey || event.altKey || event.metaKey) return;
			if (event.keyCode == 27) {
				closeLintPanel(this.view);
				this.view.focus();
			} else if (event.keyCode == 38 || event.keyCode == 33) this.moveSelection((this.selectedIndex - 1 + this.items.length) % this.items.length);
			else if (event.keyCode == 40 || event.keyCode == 34) this.moveSelection((this.selectedIndex + 1) % this.items.length);
			else if (event.keyCode == 36) this.moveSelection(0);
			else if (event.keyCode == 35) this.moveSelection(this.items.length - 1);
			else if (event.keyCode == 13) this.view.focus();
			else if (event.keyCode >= 65 && event.keyCode <= 90 && this.selectedIndex >= 0) {
				let { diagnostic } = this.items[this.selectedIndex], keys = assignKeys(diagnostic.actions);
				for (let i = 0; i < keys.length; i++) if (keys[i].toUpperCase().charCodeAt(0) == event.keyCode) {
					let found = findDiagnostic(this.view.state.field(lintState).diagnostics, diagnostic);
					if (found) diagnostic.actions[i].apply(view, found.from, found.to);
				}
			} else return;
			event.preventDefault();
		};
		let onclick = (event) => {
			for (let i = 0; i < this.items.length; i++) if (this.items[i].dom.contains(event.target)) this.moveSelection(i);
		};
		this.list = crelt("ul", {
			tabIndex: 0,
			role: "listbox",
			"aria-label": this.view.state.phrase("Diagnostics"),
			onkeydown,
			onclick
		});
		this.dom = crelt("div", { class: "cm-panel-lint" }, this.list, crelt("button", {
			type: "button",
			name: "close",
			"aria-label": this.view.state.phrase("close"),
			onclick: () => closeLintPanel(this.view)
		}, "×"));
		this.update();
	}
	get selectedIndex() {
		let selected = this.view.state.field(lintState).selected;
		if (!selected) return -1;
		for (let i = 0; i < this.items.length; i++) if (this.items[i].diagnostic == selected.diagnostic) return i;
		return -1;
	}
	update() {
		let { diagnostics, selected } = this.view.state.field(lintState);
		let i = 0, needsSync = false, newSelectedItem = null;
		let seen = /* @__PURE__ */ new Set();
		diagnostics.between(0, this.view.state.doc.length, (_start, _end, { spec }) => {
			for (let diagnostic of spec.diagnostics) {
				if (seen.has(diagnostic)) continue;
				seen.add(diagnostic);
				let found = -1, item;
				for (let j = i; j < this.items.length; j++) if (this.items[j].diagnostic == diagnostic) {
					found = j;
					break;
				}
				if (found < 0) {
					item = new PanelItem(this.view, diagnostic);
					this.items.splice(i, 0, item);
					needsSync = true;
				} else {
					item = this.items[found];
					if (found > i) {
						this.items.splice(i, found - i);
						needsSync = true;
					}
				}
				if (selected && item.diagnostic == selected.diagnostic) {
					if (!item.dom.hasAttribute("aria-selected")) {
						item.dom.setAttribute("aria-selected", "true");
						newSelectedItem = item;
					}
				} else if (item.dom.hasAttribute("aria-selected")) item.dom.removeAttribute("aria-selected");
				i++;
			}
		});
		while (i < this.items.length && !(this.items.length == 1 && this.items[0].diagnostic.from < 0)) {
			needsSync = true;
			this.items.pop();
		}
		if (this.items.length == 0) {
			this.items.push(new PanelItem(this.view, {
				from: -1,
				to: -1,
				severity: "info",
				message: this.view.state.phrase("No diagnostics")
			}));
			needsSync = true;
		}
		if (newSelectedItem) {
			this.list.setAttribute("aria-activedescendant", newSelectedItem.id);
			this.view.requestMeasure({
				key: this,
				read: () => ({
					sel: newSelectedItem.dom.getBoundingClientRect(),
					panel: this.list.getBoundingClientRect()
				}),
				write: ({ sel, panel }) => {
					let scaleY = panel.height / this.list.offsetHeight;
					if (sel.top < panel.top) this.list.scrollTop -= (panel.top - sel.top) / scaleY;
					else if (sel.bottom > panel.bottom) this.list.scrollTop += (sel.bottom - panel.bottom) / scaleY;
				}
			});
		} else if (this.selectedIndex < 0) this.list.removeAttribute("aria-activedescendant");
		if (needsSync) this.sync();
	}
	sync() {
		let domPos = this.list.firstChild;
		function rm() {
			let prev = domPos;
			domPos = prev.nextSibling;
			prev.remove();
		}
		for (let item of this.items) if (item.dom.parentNode == this.list) {
			while (domPos != item.dom) rm();
			domPos = item.dom.nextSibling;
		} else this.list.insertBefore(item.dom, domPos);
		while (domPos) rm();
	}
	moveSelection(selectedIndex) {
		if (this.selectedIndex < 0) return;
		let selection = findDiagnostic(this.view.state.field(lintState).diagnostics, this.items[selectedIndex].diagnostic);
		if (!selection) return;
		this.view.dispatch({
			selection: {
				anchor: selection.from,
				head: selection.to
			},
			scrollIntoView: true,
			effects: movePanelSelection.of(selection)
		});
	}
	static open(view) {
		return new LintPanel(view);
	}
};
function svg(content, attrs = `viewBox="0 0 40 40"`) {
	return `url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${encodeURIComponent(content)}</svg>')`;
}
function underline(color) {
	return svg(`<path d="m0 2.5 l2 -1.5 l1 0 l2 1.5 l1 0" stroke="${color}" fill="none" stroke-width=".7"/>`, `width="6" height="3"`);
}
var baseTheme = /*@__PURE__*/ EditorView.baseTheme({
	".cm-diagnostic": {
		padding: "3px 6px 3px 8px",
		marginLeft: "-1px",
		display: "block",
		whiteSpace: "pre-wrap"
	},
	".cm-diagnostic-error": { borderLeft: "5px solid #d11" },
	".cm-diagnostic-warning": { borderLeft: "5px solid orange" },
	".cm-diagnostic-info": { borderLeft: "5px solid #999" },
	".cm-diagnostic-hint": { borderLeft: "5px solid #66d" },
	".cm-diagnosticAction": {
		font: "inherit",
		border: "none",
		padding: "2px 4px",
		backgroundColor: "#444",
		color: "white",
		borderRadius: "3px",
		marginLeft: "8px",
		cursor: "pointer"
	},
	".cm-diagnosticSource": {
		fontSize: "70%",
		opacity: .7
	},
	".cm-lintRange": {
		backgroundPosition: "left bottom",
		backgroundRepeat: "repeat-x",
		paddingBottom: "0.7px"
	},
	".cm-lintRange-error": { backgroundImage: /*@__PURE__*/ underline("#f11") },
	".cm-lintRange-warning": { backgroundImage: /*@__PURE__*/ underline("orange") },
	".cm-lintRange-info": { backgroundImage: /*@__PURE__*/ underline("#999") },
	".cm-lintRange-hint": { backgroundImage: /*@__PURE__*/ underline("#66d") },
	".cm-lintRange-active": { backgroundColor: "#ffdd9980" },
	".cm-tooltip-lint": {
		padding: 0,
		margin: 0
	},
	".cm-lintPoint": {
		position: "relative",
		"&:after": {
			content: "\"\"",
			position: "absolute",
			bottom: 0,
			left: "-2px",
			borderLeft: "3px solid transparent",
			borderRight: "3px solid transparent",
			borderBottom: "4px solid #d11"
		}
	},
	".cm-lintPoint-warning": { "&:after": { borderBottomColor: "orange" } },
	".cm-lintPoint-info": { "&:after": { borderBottomColor: "#999" } },
	".cm-lintPoint-hint": { "&:after": { borderBottomColor: "#66d" } },
	".cm-panel.cm-panel-lint": {
		position: "relative",
		"& ul": {
			maxHeight: "100px",
			overflowY: "auto",
			"& [aria-selected]": {
				backgroundColor: "#ddd",
				"& u": { textDecoration: "underline" }
			},
			"&:focus [aria-selected]": {
				background_fallback: "#bdf",
				backgroundColor: "Highlight",
				color_fallback: "white",
				color: "HighlightText"
			},
			"& u": { textDecoration: "none" },
			padding: 0,
			margin: 0
		},
		"& [name=close]": {
			position: "absolute",
			top: "0",
			right: "2px",
			background: "inherit",
			border: "none",
			font: "inherit",
			padding: 0,
			margin: 0
		}
	},
	"&dark .cm-lintRange-active": { backgroundColor: "#86714a80" },
	"&dark .cm-panel.cm-panel-lint ul": { "& [aria-selected]": { backgroundColor: "#2e343e" } }
});
function severityWeight(sev) {
	return sev == "error" ? 4 : sev == "warning" ? 3 : sev == "info" ? 2 : 1;
}
function maxSeverity(diagnostics) {
	let sev = "hint", weight = 1;
	for (let d of diagnostics) {
		let w = severityWeight(d.severity);
		if (w > weight) {
			weight = w;
			sev = d.severity;
		}
	}
	return sev;
}
var lintHover = /*@__PURE__*/ hoverTooltip(lintTooltip, { hideOn: hideTooltip });
var lintExtensions = [
	lintState,
	/*@__PURE__*/ EditorView.decorations.compute([lintState], (state) => {
		let { selected, panel } = state.field(lintState);
		return !selected || !panel || selected.from == selected.to ? Decoration.none : Decoration.set([activeMark.range(selected.from, selected.to)]);
	}),
	lintHover,
	baseTheme
];
// node_modules/codemirror/dist/index.js
/**
This is an extension value that just pulls together a number of
extensions that you might want in a basic editor. It is meant as a
convenient helper to quickly set up CodeMirror without installing
and importing a lot of separate packages.

Specifically, it includes...

- [the default command bindings](https://codemirror.net/6/docs/ref/#commands.defaultKeymap)
- [line numbers](https://codemirror.net/6/docs/ref/#view.lineNumbers)
- [special character highlighting](https://codemirror.net/6/docs/ref/#view.highlightSpecialChars)
- [the undo history](https://codemirror.net/6/docs/ref/#commands.history)
- [a fold gutter](https://codemirror.net/6/docs/ref/#language.foldGutter)
- [custom selection drawing](https://codemirror.net/6/docs/ref/#view.drawSelection)
- [drop cursor](https://codemirror.net/6/docs/ref/#view.dropCursor)
- [multiple selections](https://codemirror.net/6/docs/ref/#state.EditorState^allowMultipleSelections)
- [reindentation on input](https://codemirror.net/6/docs/ref/#language.indentOnInput)
- [the default highlight style](https://codemirror.net/6/docs/ref/#language.defaultHighlightStyle) (as fallback)
- [bracket matching](https://codemirror.net/6/docs/ref/#language.bracketMatching)
- [bracket closing](https://codemirror.net/6/docs/ref/#autocomplete.closeBrackets)
- [autocompletion](https://codemirror.net/6/docs/ref/#autocomplete.autocompletion)
- [rectangular selection](https://codemirror.net/6/docs/ref/#view.rectangularSelection) and [crosshair cursor](https://codemirror.net/6/docs/ref/#view.crosshairCursor)
- [active line highlighting](https://codemirror.net/6/docs/ref/#view.highlightActiveLine)
- [active line gutter highlighting](https://codemirror.net/6/docs/ref/#view.highlightActiveLineGutter)
- [selection match highlighting](https://codemirror.net/6/docs/ref/#search.highlightSelectionMatches)
- [search](https://codemirror.net/6/docs/ref/#search.searchKeymap)
- [linting](https://codemirror.net/6/docs/ref/#lint.lintKeymap)

(You'll probably want to add some language package to your setup
too.)

This extension does not allow customization. The idea is that,
once you decide you want to configure your editor more precisely,
you take this package's source (which is just a bunch of imports
and an array literal), copy it into your own code, and adjust it
as desired.
*/
var basicSetup = /*@__PURE__*/ (() => [
	lineNumbers(),
	highlightActiveLineGutter(),
	highlightSpecialChars(),
	history(),
	foldGutter(),
	drawSelection(),
	dropCursor(),
	EditorState.allowMultipleSelections.of(true),
	indentOnInput(),
	syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
	bracketMatching(),
	closeBrackets(),
	autocompletion(),
	rectangularSelection(),
	crosshairCursor(),
	highlightActiveLine(),
	highlightSelectionMatches(),
	keymap.of([
		...closeBracketsKeymap,
		...defaultKeymap,
		...searchKeymap,
		...historyKeymap,
		...foldKeymap,
		...completionKeymap,
		...lintKeymap
	])
])();
// src/app/files/editor.ts
var legacy = (load) => async () => StreamLanguage.define(await load());
var js = (typescript) => async () => (await __vitePreload(async () => {
	const { javascript } = await import("./dist.CLVYvPA1.js");
	return { javascript };
}, __vite__mapDeps([0,1,2,3,4]))).javascript({
	jsx: true,
	typescript
});
var LANGS = {
	js: js(false),
	mjs: js(false),
	cjs: js(false),
	jsx: js(false),
	ts: js(true),
	mts: js(true),
	cts: js(true),
	tsx: js(true),
	rs: async () => (await __vitePreload(async () => {
		const { rust } = await import("./dist.CTU5SQqV.js");
		return { rust };
	}, __vite__mapDeps([5,2,3]))).rust(),
	py: async () => (await __vitePreload(async () => {
		const { python } = await import("./dist.CR2M_hvf.js");
		return { python };
	}, __vite__mapDeps([6,2,3,4]))).python(),
	go: async () => (await __vitePreload(async () => {
		const { go } = await import("./dist.aYlJblkI.js");
		return { go };
	}, __vite__mapDeps([7,2,3,4]))).go(),
	json: async () => (await __vitePreload(async () => {
		const { json } = await import("./dist.C_-ihAdY.js");
		return { json };
	}, __vite__mapDeps([8,2,3]))).json(),
	yml: async () => (await __vitePreload(async () => {
		const { yaml } = await import("./dist.DCJZY7PL.js");
		return { yaml };
	}, __vite__mapDeps([9,2,3]))).yaml(),
	yaml: async () => (await __vitePreload(async () => {
		const { yaml } = await import("./dist.DCJZY7PL.js");
		return { yaml };
	}, __vite__mapDeps([9,2,3]))).yaml(),
	html: async () => (await __vitePreload(async () => {
		const { html } = await import("./dist.m0pXVdIw.js");
		return { html };
	}, __vite__mapDeps([10,11,2,3,12,1,4]))).html(),
	htm: async () => (await __vitePreload(async () => {
		const { html } = await import("./dist.m0pXVdIw.js");
		return { html };
	}, __vite__mapDeps([10,11,2,3,12,1,4]))).html(),
	css: async () => (await __vitePreload(async () => {
		const { css } = await import("./dist.KsfkRoxj.js");
		return { css };
	}, __vite__mapDeps([13,12,2,3]))).css(),
	md: async () => (await __vitePreload(async () => {
		const { markdown } = await import("./dist.DFLO2lUY.js");
		return { markdown };
	}, __vite__mapDeps([14,3,4,11,2,12,1]))).markdown(),
	markdown: async () => (await __vitePreload(async () => {
		const { markdown } = await import("./dist.DFLO2lUY.js");
		return { markdown };
	}, __vite__mapDeps([14,3,4,11,2,12,1]))).markdown(),
	toml: legacy(async () => (await __vitePreload(async () => {
		const { toml } = await import("./toml.D0Pix_8Q.js");
		return { toml };
	}, [])).toml),
	sh: legacy(async () => (await __vitePreload(async () => {
		const { shell } = await import("./shell.Dh5IwHd-.js");
		return { shell };
	}, [])).shell),
	bash: legacy(async () => (await __vitePreload(async () => {
		const { shell } = await import("./shell.Dh5IwHd-.js");
		return { shell };
	}, [])).shell),
	zsh: legacy(async () => (await __vitePreload(async () => {
		const { shell } = await import("./shell.Dh5IwHd-.js");
		return { shell };
	}, [])).shell)
};
function languageFor(path) {
	const name = path.slice(path.lastIndexOf("/") + 1).toLowerCase();
	const dot = name.lastIndexOf(".");
	if (/^\.(bash|zsh)(rc|_profile|env)$|^\.profile$/.test(name)) return LANGS.sh;
	return dot > 0 ? LANGS[name.slice(dot + 1)] : void 0;
}
var darkHighlight = HighlightStyle.define([
	{
		tag: [
			tags.keyword,
			tags.modifier,
			tags.operatorKeyword,
			tags.controlKeyword
		],
		color: "#c678dd"
	},
	{
		tag: [
			tags.string,
			tags.special(tags.string),
			tags.regexp
		],
		color: "#98c379"
	},
	{
		tag: [tags.comment, tags.meta],
		color: "#7f848e",
		fontStyle: "italic"
	},
	{
		tag: [
			tags.number,
			tags.bool,
			tags.null,
			tags.atom
		],
		color: "#d19a66"
	},
	{
		tag: [
			tags.typeName,
			tags.className,
			tags.namespace
		],
		color: "#e5c07b"
	},
	{
		tag: [
			tags.function(tags.variableName),
			tags.function(tags.propertyName),
			tags.macroName
		],
		color: "#61afef"
	},
	{
		tag: [tags.propertyName, tags.attributeName],
		color: "#e06c75"
	},
	{
		tag: [tags.tagName, tags.heading],
		color: "#e06c75",
		fontWeight: "bold"
	},
	{
		tag: tags.link,
		color: "#56b6c2",
		textDecoration: "underline"
	},
	{
		tag: tags.invalid,
		color: "#ff5555"
	}
]);
function themeExtension(th) {
	const muted = `color-mix(in srgb, ${th.foreground} 45%, ${th.background})`;
	return [EditorView.theme({
		"&": {
			color: th.foreground,
			backgroundColor: th.background,
			height: "100%",
			fontSize: `${th.fontSize}px`
		},
		".cm-scroller": { fontFamily: th.fontFamily },
		".cm-content": { caretColor: th.cursor },
		".cm-cursor, .cm-dropCursor": { borderLeftColor: th.cursor },
		"&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, ::selection": { backgroundColor: th.selectionBackground },
		".cm-gutters": {
			backgroundColor: th.background,
			color: muted,
			border: "none"
		},
		".cm-activeLine, .cm-activeLineGutter": { backgroundColor: `color-mix(in srgb, ${th.foreground} 6%, transparent)` },
		".cm-goto-line": { backgroundColor: `color-mix(in srgb, ${th.cursor} 22%, transparent)` },
		".cm-comment": {
			backgroundColor: th.light ? "oklch(0.93 0.08 85)" : `color-mix(in oklab, oklch(0.8 0.15 75) 30%, ${th.background})`,
			textDecorationLine: "underline",
			textDecorationThickness: "2px",
			textDecorationColor: th.light ? "oklch(0.72 0.16 70)" : "oklch(0.8 0.15 75)",
			textUnderlineOffset: "3px"
		}
	}, { dark: !th.light }), syntaxHighlighting(th.light ? defaultHighlightStyle : darkHighlight)];
}
var setGoto = StateEffect.define();
var gotoLine = StateField.define({
	create: () => Decoration.none,
	update(deco, tr) {
		deco = deco.map(tr.changes);
		for (const e of tr.effects) if (e.is(setGoto)) deco = e.value === null ? Decoration.none : Decoration.set([Decoration.line({ class: "cm-goto-line" }).range(e.value)]);
		return deco;
	},
	provide: (f) => EditorView.decorations.from(f)
});
var fromDisk = Annotation.define();
var REST_MS = 150;
var setCommentList = StateEffect.define();
var commentField = StateField.define({
	create: () => [],
	update(list, tr) {
		for (const e of tr.effects) if (e.is(setCommentList)) return e.value;
		if (!tr.docChanged) return list;
		return mapComments(tr.startState.doc, tr.changes, list);
	},
	provide: (f) => EditorView.decorations.compute([f], (state) => commentMarks(state.field(f)))
});
function commentMarks(comments) {
	const live = comments.filter((c) => !c.lost && c.from < c.to).sort((a, b) => a.from - b.from || a.to - b.to);
	const ranges = [];
	for (const c of live) {
		const last = ranges[ranges.length - 1];
		if (last && c.from <= last.to) last.to = Math.max(last.to, c.to);
		else ranges.push({
			from: c.from,
			to: c.to
		});
	}
	if (!ranges.length) return Decoration.none;
	return Decoration.set(ranges.map((r) => Decoration.mark({ class: "cm-comment" }).range(r.from, r.to)));
}
function rangeRect(view, from, to) {
	const start = view.coordsAtPos(from);
	const end = view.coordsAtPos(to, -1);
	if (!start) return null;
	const tail = end ?? start;
	return {
		top: Math.min(start.top, tail.top),
		bottom: Math.max(start.bottom, tail.bottom),
		left: Math.min(start.left, tail.left),
		right: Math.max(start.right, tail.right)
	};
}
function createEditor(parent, opts) {
	const readOnly = new Compartment(), theme = new Compartment(), language = new Compartment();
	const ro = (on) => EditorState.readOnly.of(on);
	const view = new EditorView({
		parent,
		state: EditorState.create({
			doc: opts.doc,
			extensions: [
				keymap.of([{
					key: "Mod-s",
					preventDefault: true,
					run: () => {
						opts.onSave();
						return true;
					}
				}]),
				basicSetup,
				readOnly.of(ro(opts.readOnly)),
				theme.of(themeExtension(opts.theme)),
				language.of([]),
				gotoLine,
				commentField,
				EditorView.updateListener.of((u) => {
					if (u.docChanged) {
						if (!u.transactions.some((tr) => tr.annotation(fromDisk))) opts.onChange();
						opts.onDoc(u.startState.doc, u.changes, u.state.field(commentField));
					}
					if (u.selectionSet && u.transactions.some((tr) => tr.annotation(Transaction.userEvent) !== void 0)) {
						cursorMoved();
						selectionRested();
					}
				})
			]
		})
	});
	let destroyed = false;
	let cursorTimer;
	let selTimer;
	let hoverId = null;
	const cursorLine = () => view.state.doc.lineAt(view.state.selection.main.head).number;
	function cursorMoved() {
		if (cursorTimer !== void 0) return;
		cursorTimer = window.setTimeout(() => {
			cursorTimer = void 0;
			if (!destroyed) opts.onCursor(cursorLine());
		}, 300);
	}
	function selectionRested() {
		clearTimeout(selTimer);
		if (view.state.selection.main.empty) {
			opts.onSelection(null);
			return;
		}
		selTimer = window.setTimeout(() => {
			selTimer = void 0;
			if (destroyed) return;
			const sel = view.state.selection.main;
			if (sel.empty) {
				opts.onSelection(null);
				return;
			}
			opts.onSelection({
				from: sel.from,
				to: sel.to,
				quote: view.state.doc.sliceString(sel.from, sel.to),
				fromLine: view.state.doc.lineAt(sel.from).number,
				toLine: view.state.doc.lineAt(Math.max(sel.from, sel.to - 1)).number
			});
		}, REST_MS);
	}
	function hoverAt(x, y) {
		const pos = view.posAtCoords({
			x,
			y
		});
		const hit = pos == null ? void 0 : view.state.field(commentField).find((c) => !c.lost && pos >= c.from && pos < c.to);
		const id = hit?.id ?? null;
		if (id === hoverId) return;
		hoverId = id;
		if (!hit) {
			opts.onHover(null);
			return;
		}
		const rect = rangeRect(view, hit.from, hit.to);
		opts.onHover(rect ? {
			id: hit.id,
			rect
		} : null);
	}
	view.dom.addEventListener("mousemove", (e) => hoverAt(e.clientX, e.clientY));
	view.dom.addEventListener("mouseleave", () => {
		hoverId = null;
		opts.onHover(null);
	});
	view.scrollDOM.addEventListener("scroll", () => {
		hoverId = null;
		opts.onScroll();
	});
	view.dom.addEventListener("pointerup", () => {
		requestAnimationFrame(() => {
			if (!destroyed && !view.state.selection.main.empty) selectionRested();
		});
	});
	languageFor(opts.path)?.().then((ext) => {
		if (!destroyed) view.dispatch({ effects: language.reconfigure(ext) });
	}, () => {});
	return {
		view,
		setReadOnly: (on) => view.dispatch({ effects: readOnly.reconfigure(ro(on)) }),
		setTheme: (th) => view.dispatch({ effects: theme.reconfigure(themeExtension(th)) }),
		goTo(line, col) {
			const doc = view.state.doc;
			const l = doc.line(Math.min(Math.max(line, 1), doc.lines));
			const pos = Math.min(l.from + Math.max((col ?? 1) - 1, 0), l.to);
			view.dispatch({
				selection: EditorSelection.cursor(pos),
				effects: [setGoto.of(l.from), EditorView.scrollIntoView(pos, { y: "center" })]
			});
		},
		reveal(from, to) {
			const doc = view.state.doc;
			const start = Math.max(0, Math.min(from, doc.length));
			const end = Math.max(start, Math.min(to, doc.length));
			const range = EditorSelection.range(start, end);
			view.dispatch({
				selection: range,
				effects: EditorView.scrollIntoView(range, { y: "center" })
			});
			view.focus();
		},
		line: cursorLine,
		text: () => view.state.doc.toString(),
		setComments(comments) {
			hoverId = null;
			view.dispatch({ effects: setCommentList.of(comments) });
		},
		rangeRect: (from, to) => rangeRect(view, from, to),
		setText(text) {
			const old = view.state.doc.toString();
			let from = 0;
			while (from < old.length && from < text.length && old[from] === text[from]) from++;
			let end = 0;
			while (end < old.length - from && end < text.length - from && old[old.length - 1 - end] === text[text.length - 1 - end]) end++;
			if (from === old.length && from === text.length) return;
			view.dispatch({
				changes: {
					from,
					to: old.length - end,
					insert: text.slice(from, text.length - end)
				},
				annotations: fromDisk.of(true)
			});
		},
		destroy() {
			destroyed = true;
			clearTimeout(cursorTimer);
			clearTimeout(selTimer);
			view.destroy();
		}
	};
}
// src/app/kit/kbd.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<kbd>`);
var Kbd = (props) => (() => {
	var _el$ = getNextElement(_tmpl$$2);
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
// src/app/files/notes.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<textarea class="box-border w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"rows=3 placeholder="What should change?"aria-label=Comment>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<span>Comment`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<div class="comment-quote flex max-h-30 flex-col gap-0.5 overflow-auto rounded-md bg-foreground/8 px-2 py-1.5 text-foreground"><p class="comment-quote-lead leading-[1.35] font-semibold"></p><p class="comment-quote-rest leading-[1.4] font-normal whitespace-pre-wrap text-muted-foreground">`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<footer class="flex w-full items-center justify-between gap-1"><!$><!/><div class="comment-box-actions flex items-center gap-1.5"><!$><!/><!$><!/>`);
var _tmpl$5$1 = /* @__PURE__ */ template(`<p class=comment-note>`);
var _tmpl$6$1 = /* @__PURE__ */ template(`<footer class="flex items-center gap-1"><code class="comment-lines text-xs text-muted-foreground"></code><!$><!/><!$><!/>`);
var GAP = 6;
var NO_COMMENTS = [];
var HIDE_MS = 250;
function KbdHint(props) {
	return createComponent(Kbd, {
		class: "h-auto min-w-0 bg-transparent px-0 text-xs text-current opacity-72",
		get children() {
			return props.keys;
		}
	});
}
function SmallButton(props) {
	return createComponent(Button, {
		variant: "ghost",
		size: "icon-xs",
		class: "first-of-type:ml-auto",
		get title() {
			return props.label;
		},
		get "aria-label"() {
			return props.label;
		},
		get onClick() {
			return props.onClick;
		},
		get children() {
			return props.icon();
		}
	});
}
function createNotes(host) {
	const [comments, setComments] = syncSignal([]);
	const files = host.files;
	const setFiles = host.setFiles;
	const [hovered, setHovered] = syncSignal(null);
	const [quoteLead, setQuoteLead] = syncSignal("");
	const [quoteRest, setQuoteRest] = syncSignal("");
	let editor = null;
	let lostText = "";
	let picked = null;
	let pickedLost = false;
	let editing = null;
	let hoverRect = null;
	let menuAt = null;
	let anchor = null;
	let filePath = "";
	let fileLabel = "";
	let jumpId = null;
	let didJump = false;
	let hideTimer = 0;
	const surface = "row-menu absolute z-4 flex flex-col gap-1.5 rounded-lg border border-border bg-popover p-1 text-[.8125rem] text-popover-foreground shadow-[0_4px_16px_rgb(0_0_0/.25)]";
	const menu = document.createElement("div");
	menu.className = `${surface} comment-menu w-max min-w-0`;
	menu.setAttribute("role", "menu");
	menu.setAttribute("aria-label", "Selection");
	menu.hidden = true;
	const box = document.createElement("div");
	box.className = `${surface} comment-box w-88`;
	box.setAttribute("role", "dialog");
	box.setAttribute("aria-label", "Comment");
	box.hidden = true;
	const card = document.createElement("div");
	card.className = `${surface} comment-hover w-64`;
	card.hidden = true;
	const note = getNextElement(_tmpl$$1);
	function place(el, rect, above, at) {
		el.hidden = false;
		const view = el.offsetParent;
		if (!(view instanceof HTMLElement)) return {
			top: 0,
			left: 0
		};
		const v = view.getBoundingClientRect();
		const head = view.querySelector(".pane-head")?.offsetHeight ?? 0;
		let top;
		let left;
		if (at) ({top, left} = at);
		else {
			top = rect.top - v.top - el.offsetHeight - GAP;
			if (!above || top < head + GAP) top = rect.bottom - v.top + GAP;
			left = rect.left - v.left;
		}
		top = Math.max(head + GAP, Math.min(top, v.height - el.offsetHeight - 8));
		left = Math.max(8, Math.min(left, v.width - el.offsetWidth - 8));
		el.style.top = `${top}px`;
		el.style.left = `${left}px`;
		return {
			top,
			left
		};
	}
	function hideCard() {
		clearTimeout(hideTimer);
		card.hidden = true;
		setHovered(null);
	}
	function hideCardSoon() {
		clearTimeout(hideTimer);
		hideTimer = window.setTimeout(hideCard, HIDE_MS);
	}
	function hideAll() {
		menu.hidden = true;
		box.hidden = true;
		editing = null;
		hideCard();
	}
	function push() {
		editor?.setComments(comments());
	}
	function commit() {
		if (!filePath) return;
		const next = comments();
		const i = files().findIndex((f) => f.path === filePath);
		if (!next.length) {
			if (i >= 0) setFiles(files().filter((f) => f.path !== filePath));
			return;
		}
		const bucket = {
			path: filePath,
			label: fileLabel,
			comments: next
		};
		setFiles(i < 0 ? [...files(), bucket] : files().map((f, n) => n === i ? bucket : f));
	}
	function openBox(c) {
		const target = c ?? picked;
		if (!target) return;
		const at = c ? hoverRect : editor?.rangeRect(target.from, target.to) ?? anchor;
		if (!at) return;
		editing = c;
		const parts = quoteParts(target.quote);
		setQuoteLead(parts.lead);
		setQuoteRest(parts.rest);
		note.value = c?.note ?? "";
		menu.hidden = true;
		hideCard();
		queueMicrotask(() => {
			if (c || !menuAt) place(box, at, false);
			else place(box, at, false, menuAt);
			note.focus({ preventScroll: true });
		});
	}
	function save() {
		const text = note.value.trim();
		if (!text) return;
		if (editing) {
			const id = editing.id;
			setComments(comments().map((c) => c.id === id ? {
				...c,
				note: text
			} : c));
		} else if (picked) {
			const id = host.nextId();
			setComments([...comments(), {
				id,
				...picked,
				note: text,
				lost: pickedLost
			}]);
			picked = null;
			pickedLost = false;
		} else return;
		commit();
		push();
		hideAll();
		reportLost();
	}
	function sendDirect() {
		const text = note.value.trim();
		const target = editing ?? picked;
		if (!text || !target) return;
		const result = host.paste(commentMessage(fileLabel || host.file().label, [{
			id: editing?.id ?? 0,
			from: target.from,
			to: target.to,
			quote: target.quote,
			fromLine: target.fromLine,
			toLine: target.toLine,
			note: text,
			lost: editing ? editing.lost : pickedLost
		}]));
		if (result !== "pasted") {
			pasteFailed(result);
			return;
		}
		if (editing) {
			setComments(comments().filter((c) => c.id !== editing?.id));
			commit();
			push();
			reportLost();
		}
		picked = null;
		pickedLost = false;
		hideAll();
	}
	function pasteFailed(result) {
		host.status(result === "closed" ? "Not sent: this tab's terminal is closed" : "Not sent: the terminal isn't at a prompt that takes a paste safely");
	}
	function reportLost() {
		const n = comments().filter((c) => c.lost).length;
		if (n === 0) {
			if (lostText && host.shownStatus() === lostText) host.status("");
			lostText = "";
			return;
		}
		lostText = n === 1 ? "1 comment no longer matches the file" : `${n} comments no longer match the file`;
		host.status(lostText);
	}
	function remove(id) {
		setComments(comments().filter((c) => c.id !== id));
		commit();
		push();
		hideCard();
		reportLost();
	}
	box.addEventListener("keydown", (e) => {
		const mod = (isMac ? e.metaKey : e.ctrlKey) && !e.altKey && !e.shiftKey;
		const key = e.key.toLowerCase();
		if (mod && (key === "e" || key === "s")) {
			e.preventDefault();
			e.stopPropagation();
			return;
		}
		if (e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			hideAll();
		} else if (e.key === "Enter" && !e.altKey && !e.metaKey && !e.ctrlKey) {
			e.preventDefault();
			e.stopPropagation();
			if (e.shiftKey) save();
			else sendDirect();
		}
	});
	card.addEventListener("mouseenter", () => clearTimeout(hideTimer));
	card.addEventListener("mouseleave", hideCardSoon);
	const outside = (e) => {
		const t = e.target;
		if (t instanceof Node && (menu.contains(t) || box.contains(t) || card.contains(t))) return;
		menu.hidden = true;
	};
	document.addEventListener("mousedown", outside);
	function followList(next) {
		const now = comments();
		if (next === now || !next.length && !now.length) return;
		setComments(next);
		push();
		reportLost();
	}
	const stop = createRoot((dispose) => {
		createEffect(() => host.files().find((f) => f.path === filePath)?.comments ?? NO_COMMENTS, (next) => untrack(() => followList(next)));
		render(() => createComponent(Button, {
			variant: "ghost",
			role: "menuitem",
			class: "h-auto justify-start gap-1.5 rounded-md px-2 py-1.5 font-normal hover:bg-accent focus-visible:bg-accent [&_svg]:size-4 [&_svg]:text-muted-foreground hover:[&_svg]:text-inherit focus-visible:[&_svg]:text-inherit",
			onClick: () => openBox(null),
			get children() {
				return [memo(() => {
					return icons.messageSquarePlus();
				}), getNextElement(_tmpl$2$1)];
			}
		}), menu);
		render(() => [
			(() => {
				var _el$3 = getNextElement(_tmpl$3$1);
				var _el$4 = _el$3.firstChild;
				var _el$5 = _el$4.nextSibling;
				insert(_el$4, scope(() => {
					return quoteLead();
				}));
				insert(_el$5, scope(() => {
					return quoteRest();
				}));
				effect(() => quoteRest() === "", (_v$) => {
					setAttribute(_el$5, "hidden", _v$);
				});
				return _el$3;
			})(),
			note,
			(() => {
				var _el$6 = getNextElement(_tmpl$4$1);
				var _el$7 = _el$6.firstChild;
				var [_el$8, _el$9] = getNextMarker(_el$7.nextSibling);
				var _el$10 = _el$8.nextSibling;
				var _el$11 = _el$10.firstChild;
				var [_el$12, _el$13] = getNextMarker(_el$11.nextSibling);
				var _el$14 = _el$12.nextSibling;
				var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
				insert(_el$6, createComponent(Button, {
					variant: "secondary",
					size: "sm",
					onClick: () => hideAll(),
					children: "Cancel"
				}), _el$8, _el$9);
				insert(_el$10, createComponent(Button, {
					variant: "outline",
					size: "sm",
					class: "gap-1.5",
					onClick: () => save(),
					get children() {
						return ["Queue", createComponent(KbdHint, { keys: isMac ? "⇧↩" : "Shift+Enter" })];
					}
				}), _el$12, _el$13);
				insert(_el$10, createComponent(Button, {
					size: "sm",
					class: "gap-1.5",
					onClick: () => sendDirect(),
					get children() {
						return ["Send directly", createComponent(KbdHint, { keys: isMac ? "↩" : "Enter" })];
					}
				}), _el$15, _el$16);
				return _el$6;
			})()
		], box);
		render(() => [(() => {
			var _el$17 = getNextElement(_tmpl$5$1);
			insert(_el$17, scope(() => {
				return hovered()?.note ?? "";
			}));
			return _el$17;
		})(), (() => {
			var _el$18 = getNextElement(_tmpl$6$1);
			var _el$19 = _el$18.firstChild;
			var _el$20 = _el$19.nextSibling;
			var [_el$21, _el$22] = getNextMarker(_el$20.nextSibling);
			var _el$23 = _el$21.nextSibling;
			var [_el$24, _el$25] = getNextMarker(_el$23.nextSibling);
			insert(_el$19, scope((() => {
				var _c$ = memo(() => {
					return !!hovered();
				});
				return () => {
					return _c$() ? shortLines(hovered()) : "";
				};
			})()));
			insert(_el$18, createComponent(SmallButton, {
				get icon() {
					return icons.edit;
				},
				label: "Edit comment",
				onClick: () => {
					const c = hovered();
					if (c) openBox(c);
				}
			}), _el$21, _el$22);
			insert(_el$18, createComponent(SmallButton, {
				get icon() {
					return icons.close;
				},
				label: "Delete comment",
				onClick: () => {
					const c = hovered();
					if (c) remove(c.id);
				}
			}), _el$24, _el$25);
			return _el$18;
		})()], card);
		return dispose;
	});
	return {
		comments,
		files,
		pieces: [
			menu,
			box,
			card
		],
		attach(ed) {
			editor = ed;
			ed.setComments(comments());
			didJump = false;
			if (jumpId == null) return;
			const c = comments().find((x) => x.id === jumpId);
			jumpId = null;
			if (!c) return;
			if (c.lost) ed.goTo(c.fromLine);
			else ed.reveal(c.from, c.to);
			ed.view.focus();
			didJump = true;
		},
		openedFile() {
			const file = host.file();
			filePath = file.path;
			fileLabel = file.label;
			const shown = files().find((f) => f.path === filePath)?.comments ?? [];
			setComments(shown);
			if (jumpId != null && !shown.some((c) => c.id === jumpId)) jumpId = null;
			const i = files().findIndex((f) => f.path === filePath);
			if (i >= 0 && files()[i].label !== fileLabel) setFiles(files().map((f, n) => n === i ? {
				...f,
				label: fileLabel
			} : f));
			push();
			reportLost();
		},
		armJump(id) {
			jumpId = id;
		},
		willJump: () => jumpId != null,
		jumped: () => didJump,
		detach() {
			editor = null;
			menu.hidden = true;
			hideCard();
		},
		pick(sel, rect) {
			if (!box.hidden) return;
			const at = rect ?? (sel && editor ? editor.rangeRect(sel.from, sel.to) : null);
			if (!sel?.quote.trim() || !at) {
				menu.hidden = true;
				return;
			}
			picked = sel;
			pickedLost = false;
			anchor = rect ?? null;
			hideCard();
			menuAt = place(menu, at, true);
		},
		mapped(doc, changes, list) {
			setComments(list);
			commit();
			menu.hidden = true;
			if (picked && !pickedLost) {
				const [next] = mapComments(doc, changes, [{
					id: 0,
					...picked,
					note: "",
					lost: false
				}]);
				if (next.lost) pickedLost = true;
				else picked = {
					from: next.from,
					to: next.to,
					quote: next.quote,
					fromLine: next.fromLine,
					toLine: next.toLine
				};
			}
			reportLost();
		},
		hover(hit) {
			if (!box.hidden) return;
			if (!hit) {
				hideCardSoon();
				return;
			}
			const c = comments().find((x) => x.id === hit.id);
			if (!c) return;
			clearTimeout(hideTimer);
			setHovered(c);
			hoverRect = hit.rect;
			queueMicrotask(() => place(card, hit.rect, false));
		},
		scrolled() {
			menu.hidden = true;
			hideCard();
		},
		send() {
			const noted = files().filter((f) => f.comments.length);
			if (!noted.length) return;
			const result = host.paste(projectMessage(noted.map((f) => ({
				path: f.label,
				comments: f.comments
			}))));
			if (result === "pasted") {
				setFiles([]);
				setComments([]);
				push();
				hideAll();
				picked = null;
				host.status("");
				lostText = "";
			} else host.status(result === "closed" ? "Not sent: this tab's terminal is closed" : "Not sent: the terminal isn't at a prompt that takes a paste safely");
		},
		clear() {
			setFiles([]);
			setComments([]);
			jumpId = null;
			picked = null;
			pickedLost = false;
			push();
			hideAll();
			reportLost();
		},
		dispose() {
			stop();
			document.removeEventListener("mousedown", outside);
			clearTimeout(hideTimer);
		}
	};
}
// src/app/files/pane.tsx
var _tmpl$ = /* @__PURE__ */ template(`<span class="pane-send-badge pointer-events-none absolute -top-0.5 -right-0.5 h-3.5 min-w-3.5 rounded-full bg-primary px-[.2rem] text-center text-[.625rem] leading-3.5 font-semibold text-primary-foreground">`);
var _tmpl$2 = /* @__PURE__ */ template(`<div class="pane-send-wrap relative"><!$><!/><div class="row-menu pane-comments absolute top-[calc(100%+.25rem)] right-0 z-5 flex max-h-72 w-64 flex-col overflow-auto rounded-lg border border-border bg-popover p-1 text-[.8125rem] text-popover-foreground shadow-[0_4px_16px_rgb(0_0_0/.25)]"role=menu aria-label=Comments><div class="pane-comments-send sticky -top-1 z-1 -mx-1 -mt-1 mb-1 bg-popover p-1"></div><div class=pane-comment-rows>`);
var _tmpl$3 = /* @__PURE__ */ template(`<span class="comment-top flex w-full min-w-0 items-baseline justify-between gap-1.5"><span class="comment-file min-w-0 truncate text-xs font-medium text-muted-foreground"></span><code class="comment-lines shrink-0 text-xs text-muted-foreground">`);
var _tmpl$4 = /* @__PURE__ */ template(`<span class="comment-note block w-full min-w-0 truncate font-medium">`);
var _tmpl$5 = /* @__PURE__ */ template(`<span class="comment-quote block w-full min-w-0 truncate text-muted-foreground">`);
var _tmpl$6 = /* @__PURE__ */ template(`<header><span class="pane-path min-w-0 flex-1 truncate font-mono text-muted-foreground"></span><span class="pane-status text-xs whitespace-nowrap text-muted-foreground"role=status></span><span class="pane-dot text-primary"title="Unsaved changes">●</span><!$><!/><!$><!/>`);
var _tmpl$7 = /* @__PURE__ */ template(`<div class="pane-bar absolute inset-x-0 bottom-3 z-1 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-1 rounded-lg border border-border bg-background py-1 pr-1 pl-3 text-[.8125rem] text-foreground shadow-[0_4px_16px_rgb(0_0_0/.18)]"role=alert><span class="mr-2 flex-1 before:text-destructive before:content-['●_']">Changed on disk. Your edits are unsaved.</span><!$><!/><!$><!/>`);
var _tmpl$8 = /* @__PURE__ */ template(`<section class="pane-view relative flex min-h-0 flex-1 flex-col"><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$9 = /* @__PURE__ */ template(`<div class="pane-msg grid h-full place-content-center gap-3 p-4 text-center text-muted-foreground"><p>`);
var host;
var filesEl;
var disposeRoot;
var states = /* @__PURE__ */ new Map();
var keyOf = (card, path) => `${card}\0${path}`;
var [panes, setPanes] = syncSignal([]);
var [current, setCurrent] = syncSignal(null);
var seqs = /* @__PURE__ */ new Map();
var reads = /* @__PURE__ */ new Map();
var buckets = /* @__PURE__ */ new Map();
function bucketOf(card) {
	let b = buckets.get(card);
	if (!b) {
		b = syncSignal([]);
		buckets.set(card, b);
	}
	return b;
}
var lastId = /* @__PURE__ */ new Map();
var armed = /* @__PURE__ */ new Map();
var toReveal = /* @__PURE__ */ new Map();
var listOpen = /* @__PURE__ */ new Set();
var EDITABLE = /* @__PURE__ */ new Set([
	"text",
	"html",
	"markdown",
	"svg"
]);
var POLL_MS = 2e3;
var polling = false;
var wired = false;
var currentState = () => {
	const key = current();
	return key === null ? void 0 : states.get(key);
};
function findState(card, path) {
	return states.get(keyOf(card, path));
}
function init(h) {
	host = h;
	filesEl = document.getElementById("files");
	disposeRoot?.();
	filesEl.replaceChildren();
	disposeRoot = render(() => createComponent(PaneChrome, {}), filesEl);
	if (wired) return;
	wired = true;
	filesEl.addEventListener("keydown", (e) => {
		const st = currentState();
		const key = e.key.toLowerCase();
		if ((isMac ? e.metaKey : e.ctrlKey) && !e.altKey && !e.shiftKey && st && (key === "s" || key === "e")) {
			const handled = e.defaultPrevented;
			e.preventDefault();
			if (!handled) {
				if (key === "s") save(st);
				else toggleMode(st);
			}
		} else if (e.key === "Escape" && !e.defaultPrevented) {
			if (st?.commentsOpen()) {
				st.setCommentsOpen(false);
				return;
			}
			host.focusTerminal();
		}
	});
	document.addEventListener("mousedown", (e) => {
		const t = e.target;
		const node = t instanceof Node ? t : null;
		for (const st of states.values()) {
			if (!st.commentsOpen()) continue;
			if (node && st.commentsWrap?.contains(node)) continue;
			st.setCommentsOpen(false);
		}
	});
	window.setInterval(() => void poll(), POLL_MS);
	document.addEventListener("visibilitychange", () => void poll());
	window.addEventListener("focus", () => void poll());
}
function PaneChrome() {
	return createComponent(For, {
		get each() {
			return panes();
		},
		children: (st) => createComponent(PaneView, { st })
	});
}
function TextButton(props) {
	return createComponent(Button, {
		variant: "ghost",
		size: "sm",
		get title() {
			return props.label;
		},
		get onClick() {
			return props.onClick;
		},
		get children() {
			return props.label;
		}
	});
}
function IconButton(props) {
	return createComponent(Button, {
		variant: "ghost",
		size: "icon-sm",
		get title() {
			return props.label;
		},
		get "aria-label"() {
			return props.label;
		},
		get disabled() {
			return props.disabled;
		},
		get onClick() {
			return props.onClick;
		},
		get children() {
			return props.icon();
		}
	});
}
function EditToggle(props) {
	const st = props.st;
	const mod = isMac ? "⌘" : "Ctrl-";
	return createComponent(IconButton, {
		icon: () => st.editing() ? icons.preview() : icons.edit(),
		get label() {
			return `${st.editing() ? "Preview" : "Edit"} (${mod}E)`;
		},
		onClick: () => toggleMode(st),
		get disabled() {
			return !st.editable();
		}
	});
}
function ensureEditor(st) {
	if (st.editor || !st.editable() || !st.info || st.info.kind === "text") return;
	st.setEditing(true);
	mountRich(st);
}
function baseName(path) {
	const i = Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\"));
	return i >= 0 ? path.slice(i + 1) : path;
}
function revealComment(st, path, c) {
	if (path !== st.path().abs) {
		const key = keyOf(st.id, path);
		if (states.has(key)) toReveal.set(key, c);
		else armed.set(key, c.id);
		listOpen.add(key);
		st.setCommentsOpen(false);
		go({
			file: path,
			line: c.fromLine
		});
		return;
	}
	ensureEditor(st);
	const ed = st.editor;
	if (!ed) return;
	if (c.lost) ed.goTo(c.fromLine);
	else ed.reveal(c.from, c.to);
	ed.view.focus();
}
function SendButton(props) {
	const st = props.st;
	const listed = createMemo(() => st.notes.files().flatMap((f) => f.comments.map((c) => ({
		...c,
		path: f.path,
		label: f.label
	}))));
	const n = () => listed().length;
	const label = () => `${n()} comment${n() === 1 ? "" : "s"}`;
	const currentOf = (c) => listed().find((x) => x.id === c.id && x.path === c.path) ?? c;
	let shown;
	createEffect(() => ({
		list: st.notes.comments(),
		none: n() === 0,
		editing: st.editing()
	}), ({ list, none, editing }) => {
		if (none) st.setCommentsOpen(false);
		if (list === shown) return;
		const prev = shown;
		shown = list;
		if (prev === void 0) return;
		if (!st.frame || editing || st.info?.kind !== "markdown") return;
		const seq = ++st.previewSeq;
		const frame = st.frame;
		const doc = st.doc;
		__vitePreload(() => import("./marked.esm.Bzjiyfg0.js").then((marked) => {
			if (seq !== st.previewSeq || st.frame !== frame) return;
			const html = previewHtml(withSourceSpans(marked), doc, list);
			st.markdown = html;
			setPreview(frame, html);
		}), []);
	});
	var _el$ = getNextElement(_tmpl$2);
	var _el$3 = _el$.firstChild;
	var [_el$4, _el$5] = getNextMarker(_el$3.nextSibling);
	var _el$6 = _el$4.nextSibling;
	var _el$7 = _el$6.firstChild;
	var _el$8 = _el$7.nextSibling;
	ref(() => {
		return (el) => {
			st.commentsWrap = el;
		};
	}, _el$);
	insert(_el$, createComponent(Button, {
		variant: "ghost",
		size: "icon-sm",
		class: "pane-send relative overflow-visible",
		get title() {
			return label();
		},
		get "aria-label"() {
			return label();
		},
		get "aria-expanded"() {
			return st.commentsOpen() ? "true" : "false";
		},
		get hidden() {
			return n() === 0;
		},
		onClick: () => st.setCommentsOpen(!st.commentsOpen()),
		get children() {
			return [memo(() => {
				return icons.send();
			}), (() => {
				var _el$2 = getNextElement(_tmpl$);
				insert(_el$2, scope(() => {
					return String(n());
				}));
				return _el$2;
			})()];
		}
	}), _el$4, _el$5);
	insert(_el$7, createComponent(Button, {
		size: "sm",
		class: "w-full",
		onClick: () => st.notes.send(),
		children: "Send to terminal"
	}));
	insert(_el$8, createComponent(For, {
		get each() {
			return listed();
		},
		children: (c) => {
			const row = () => currentOf(c);
			return createComponent(Button, {
				variant: "ghost",
				get "class"() {
					return cn("comment-row h-auto w-full min-w-0 cursor-default flex-col items-start justify-start gap-0.5 rounded-md px-2 py-1.5 text-left font-normal whitespace-normal hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:ring-0 dark:hover:bg-accent", row().lost && "lost opacity-55");
				},
				onClick: () => revealComment(st, c.path, row()),
				get children() {
					return [
						(() => {
							var _el$9 = getNextElement(_tmpl$3);
							var _el$10 = _el$9.firstChild;
							var _el$11 = _el$10.nextSibling;
							insert(_el$10, scope(() => {
								return baseName(row().path);
							}));
							insert(_el$11, scope(() => {
								return shortLines(row());
							}));
							effect(() => row().path, (_v$) => {
								setAttribute(_el$10, "title", _v$);
							});
							return _el$9;
						})(),
						(() => {
							var _el$12 = getNextElement(_tmpl$4);
							insert(_el$12, scope(() => {
								return oneLine(row().note, 160);
							}));
							return _el$12;
						})(),
						(() => {
							var _el$13 = getNextElement(_tmpl$5);
							insert(_el$13, () => {
								return `“${oneLine(row().quote, 160)}”`;
							});
							return _el$13;
						})()
					];
				}
			});
		}
	}));
	effect(() => !st.commentsOpen(), (_v$) => {
		setAttribute(_el$6, "hidden", _v$);
	});
	return _el$;
}
function PaneHead(props) {
	const st = props.st;
	var _el$14 = getNextElement(_tmpl$6);
	var _el$15 = _el$14.firstChild;
	var _el$16 = _el$15.nextSibling;
	var _el$17 = _el$16.nextSibling;
	var _el$18 = _el$17.nextSibling;
	var [_el$19, _el$20] = getNextMarker(_el$18.nextSibling);
	var _el$21 = _el$19.nextSibling;
	var [_el$22, _el$23] = getNextMarker(_el$21.nextSibling);
	insert(_el$15, scope(() => {
		return st.path().text;
	}));
	insert(_el$16, scope(() => {
		return st.status();
	}));
	insert(_el$14, createComponent(SendButton, { st }), _el$19, _el$20);
	insert(_el$14, createComponent(EditToggle, { st }), _el$22, _el$23);
	effect(() => {
		return {
			e: ["pane-head relative z-2 flex items-center gap-1 bg-background px-1 py-0.5 text-[.8125rem] after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-linear-to-b after:from-background after:to-transparent after:opacity-0 after:transition-opacity after:duration-150 after:content-['']", { "scrolled after:opacity-100": st.scrolled() }],
			t: st.path().abs,
			a: !st.dirty()
		};
	}, ({ e, t, a }, _p$) => {
		className(_el$14, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$15, "title", t);
		a !== _p$?.a && setAttribute(_el$17, "hidden", a);
	});
	return _el$14;
}
function ConflictBar(props) {
	const st = props.st;
	var _el$24 = getNextElement(_tmpl$7);
	var _el$26 = _el$24.firstChild.nextSibling;
	var [_el$27, _el$28] = getNextMarker(_el$26.nextSibling);
	var _el$29 = _el$27.nextSibling;
	var [_el$30, _el$31] = getNextMarker(_el$29.nextSibling);
	insert(_el$24, createComponent(TextButton, {
		label: "Reload",
		onClick: () => void reload(st)
	}), _el$27, _el$28);
	insert(_el$24, createComponent(TextButton, {
		label: "Overwrite",
		onClick: () => void save(st, true)
	}), _el$30, _el$31);
	effect(() => st.conflict() === null, (_v$) => {
		setAttribute(_el$24, "hidden", _v$);
	});
	return _el$24;
}
function PaneView(props) {
	const st = props.st;
	createEffect(() => st.mount(), (req) => {
		if (req) untrack(() => void fulfillMount(st, req));
	});
	let view;
	onSettled(() => {
		view.addEventListener("scroll", (e) => {
			st.setScrolled(e.target.scrollTop > 0);
		}, true);
	});
	var _el$32 = getNextElement(_tmpl$8);
	var _el$33 = _el$32.firstChild;
	var [_el$34, _el$35] = getNextMarker(_el$33.nextSibling);
	var _el$36 = _el$34.nextSibling;
	var [_el$37, _el$38] = getNextMarker(_el$36.nextSibling);
	var _el$39 = _el$37.nextSibling;
	var [_el$40, _el$41] = getNextMarker(_el$39.nextSibling);
	var _el$42 = _el$40.nextSibling;
	var [_el$43, _el$44] = getNextMarker(_el$42.nextSibling);
	ref(() => {
		return (el) => {
			view = el;
		};
	}, _el$32);
	insert(_el$32, createComponent(PaneHead, { st }), _el$34, _el$35);
	insert(_el$32, scope(() => {
		return st.body;
	}), _el$37, _el$38);
	insert(_el$32, createComponent(ConflictBar, { st }), _el$40, _el$41);
	insert(_el$32, scope(() => {
		return st.notes.pieces;
	}), _el$43, _el$44);
	effect(() => current() !== st.key, (_v$) => {
		setAttribute(_el$32, "hidden", _v$);
	});
	return _el$32;
}
var FRAME = "pane-frame block h-full w-full border-0 bg-white";
function Frame(srcdoc, sandbox, title) {
	const frame = document.createElement("iframe");
	frame.className = FRAME;
	frame.title = title;
	frame.setAttribute("sandbox", sandbox);
	frame.srcdoc = srcdoc;
	return frame;
}
function Blob(kind, url, title) {
	if (kind === "pdf") {
		const frame = document.createElement("iframe");
		frame.className = FRAME;
		frame.src = url;
		frame.title = title;
		return frame;
	}
	const image = document.createElement("img");
	image.className = "pane-img mx-auto my-4 block max-w-full";
	image.src = url;
	image.alt = title;
	return image;
}
function Msg(text) {
	return (() => {
		var _el$45 = getNextElement(_tmpl$9);
		var _el$46 = _el$45.firstChild;
		insert(_el$46, text);
		return _el$45;
	})();
}
function dropEditor(st) {
	st.notes.detach();
	st.editor?.destroy();
	st.editor = null;
}
function clear(st) {
	dropEditor(st);
	if (st.blobUrl) URL.revokeObjectURL(st.blobUrl);
	st.blobUrl = null;
	st.markdown = null;
	st.frame = null;
}
function markDirty(key, on) {
	const now = dirtyFiles();
	if (now.has(key) === on) return;
	const next = new Set(now);
	if (on) next.add(key);
	else next.delete(key);
	setDirtyFiles(next);
}
function select(card, path = null) {
	const st = card && path ? findState(card, path) : void 0;
	setCurrent(st ? st.key : null);
	poll();
}
function dropView(st) {
	seqs.set(st.key, (seqs.get(st.key) ?? 0) + 1);
	reads.set(st.key, (reads.get(st.key) ?? 0) + 1);
	if (current() === st.key) setCurrent(null);
	clear(st);
	st.notes.dispose();
	clearTimeout(st.timer);
	states.delete(st.key);
	armed.delete(st.key);
	toReveal.delete(st.key);
	listOpen.delete(st.key);
	markDirty(st.key, false);
	setPanes([...states.values()]);
}
function forgetFile(card, path) {
	const st = findState(card, path);
	if (st) dropView(st);
}
function forget(card) {
	for (const st of [...states.values()]) if (st.id === card) dropView(st);
	buckets.delete(card);
	lastId.delete(card);
}
var unsent = (card) => bucketOf(card)[0]().reduce((n, f) => n + f.comments.length, 0);
function hasUnsaved() {
	for (const st of states.values()) if (st.dirty()) return true;
	for (const card of buckets.keys()) if (unsent(card) > 0) return true;
	return false;
}
var nameOf = (st) => (st.info?.path ?? st.requested).split("/").pop();
var plural = (n, noun) => `${n} ${noun}${n === 1 ? "" : "s"}`;
function cardQuestion(card) {
	const dirty = [...states.values()].filter((st) => st.id === card && st.dirty());
	const n = unsent(card);
	const edits = dirty.length === 1 ? `changes to ${nameOf(dirty[0])}` : `changes to ${plural(dirty.length, "file")}`;
	if (dirty.length && n > 0) return `Discard unsaved ${edits} and ${plural(n, "unsent comment")}?`;
	if (dirty.length) return `Discard unsaved ${edits}?`;
	if (n > 0) return `Discard ${plural(n, "unsent comment")}?`;
	return null;
}
function confirmDiscard(card, path) {
	let question;
	if (path === void 0) question = cardQuestion(card);
	else {
		const st = findState(card, path);
		question = st?.dirty() ? `Discard unsaved changes to ${nameOf(st)}?` : null;
	}
	if (!question) return true;
	return confirm(question);
}
function shownPath(st, abs) {
	const rel = st.requested.replace(/^\.\//, "");
	if (rel.startsWith("/") || rel.startsWith("~") || !abs.endsWith("/" + rel)) return abs;
	return displayPath(abs, abs.slice(0, abs.length - rel.length));
}
function setStatus(st, text, ms) {
	clearTimeout(st.timer);
	st.setStatus(text);
	if (ms) st.timer = window.setTimeout(() => {
		st.setStatus("");
	}, ms);
}
function currentText(st) {
	return st.editor ? st.editor.text() : st.doc;
}
function toggleMode(st) {
	if (!st.editable() || !st.info) return;
	const edit = !st.editing();
	if (st.info.kind === "text") {
		st.editor?.setReadOnly(!edit);
		if (edit) st.editor?.view.focus();
		st.setEditing(edit);
		return;
	}
	if (st.editor) st.doc = st.editor.text();
	st.setEditing(edit);
	mountRich(st);
}
async function save(st, overwrite = false) {
	const info = st.info;
	if (!info || !st.editable() || st.saving) return;
	if (!overwrite && !st.dirty()) return;
	const conflict = st.conflict();
	const version = overwrite && conflict !== null ? conflict : st.version;
	const text = currentText(st);
	const epoch = st.epoch;
	st.saving = true;
	let res = null;
	let error = "";
	try {
		res = await saveFile(host.fetch, info.path, toDisk(text, st.eol), version);
	} catch (err) {
		error = err instanceof FileError ? err.message : "Couldn't reach tabsh";
	}
	if (st.epoch !== epoch || states.get(st.key) !== st) return;
	st.saving = false;
	if (res && "conflict" in res) {
		st.setConflict(res.conflict);
		setStatus(st, "");
	} else if (res && !res.version) {
		st.setConflict(null);
		setStatus(st, "Saved, but the server didn't return a version; reload before saving again");
	} else if (res) {
		st.version = res.version;
		st.setConflict(null);
		if (currentText(st) === text) st.setDirty(false);
		setStatus(st, "Saved", 1500);
	} else setStatus(st, error);
}
async function reload(st, focus = true) {
	await load(st.id, st.info?.path ?? st.requested, {
		focus,
		reload: true
	});
}
async function poll() {
	const st = currentState();
	if (polling || document.hidden || !st?.info || st.info.kind === "dir" || st.saving) return;
	const { epoch, version } = st;
	polling = true;
	let disk;
	try {
		disk = await fileVersion(host.fetch, st.id, st.info.path);
	} catch {
		return;
	} finally {
		polling = false;
	}
	if (st.epoch !== epoch || st.version !== version || st.saving || states.get(st.key) !== st) return;
	if (disk === null || disk === version || disk === st.conflict()) return;
	if (st.dirty()) st.setConflict(disk);
	else await pull(st);
}
async function pull(st) {
	const epoch = st.epoch;
	let info;
	try {
		info = await readFile(host.fetch, st.id, st.info.path);
	} catch {
		return;
	}
	if (st.epoch !== epoch || states.get(st.key) !== st || st.dirty() || st.saving) return;
	if (!(info.content !== void 0 && EDITABLE.has(info.kind)) || !st.editable() || info.kind !== st.info.kind) return reload(st, false);
	Object.assign(st, {
		info,
		version: info.version,
		eol: info.eol ?? "lf",
		doc: fromDisk$1(info.content)
	});
	st.setConflict(null);
	if (st.editor) st.editor.setText(st.doc);
	else mountRich(st);
}
function markdownDoc(html, th) {
	return `<!doctype html><meta charset="utf-8"><style>${`body{margin:0;padding:1rem 1.5rem;font:14px/1.6 system-ui,sans-serif;background:${th.background};color:${th.foreground}}a{color:${th.cursor}}pre,code{font-family:ui-monospace,Menlo,monospace;font-size:.9em}pre{padding:.75rem;overflow:auto;background:color-mix(in srgb,${th.foreground} 8%,${th.background})}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid color-mix(in srgb,${th.foreground} 20%,${th.background});padding:.25rem .5rem}body::before{content:"";position:fixed;top:0;left:0;right:0;height:1rem;z-index:1;pointer-events:none;background:linear-gradient(${th.background},transparent);opacity:0;animation:fade linear both;animation-timeline:scroll(root);animation-range:0 1px}@keyframes fade{to{opacity:1}}.tabsh-comment{margin:.5rem 0;padding:.375rem .625rem;background:${th.light ? "oklch(0.93 0.08 85)" : `color-mix(in oklab, oklch(0.8 0.15 75) 30%, ${th.background})`};box-shadow:inset 0 -2px 0 ${th.light ? "oklch(0.72 0.16 70)" : "oklch(0.8 0.15 75)"}}.tabsh-comment-note{margin:0 0 .35rem;font-size:.75rem;line-height:1.4;user-select:none}.tabsh-comment-quote{display:block;color:color-mix(in srgb,${th.foreground} 65%,${th.background})}`}</style>${html}`;
}
function svgDoc(svg) {
	return "<!doctype html><meta charset=\"utf-8\"><style>html,body{height:100%;margin:0}body{display:grid;place-items:center}svg{max-width:100%;max-height:100%}</style>" + svg;
}
function newEditor(st, body, readOnly) {
	const editor = createEditor(body, {
		doc: st.doc,
		path: st.info.path,
		readOnly,
		theme: host.theme(),
		onChange: () => {
			st.setDirty(true);
			st.setStatus("");
		},
		onSave: () => void save(st),
		onCursor: (line) => reportLine(st, line),
		onSelection: (sel) => st.notes.pick(sel),
		onDoc: (doc, changes, list) => st.notes.mapped(doc, changes, list),
		onHover: (hit) => st.notes.hover(hit),
		onScroll: () => st.notes.scrolled()
	});
	st.notes.attach(editor);
	return editor;
}
function reportLine(st, line) {
	const p = here();
	if (navigation.transition || current() !== st.key || p.tab !== st.id) return;
	if (!st.info || p.file !== st.info.path || p.line === line) return;
	go({ line }, "replace");
}
function setPreview(frame, html) {
	const doc = frame.contentDocument;
	const scrolling = doc?.scrollingElement;
	if (!doc?.body || !scrolling) {
		frame.srcdoc = markdownDoc(html, host.theme());
		return;
	}
	const top = scrolling.scrollTop;
	const parsed = new DOMParser().parseFromString(markdownDoc(html, host.theme()), "text/html");
	const nextStyle = parsed.querySelector("style");
	if (nextStyle) {
		let style = doc.querySelector("style");
		if (!style) {
			style = doc.createElement("style");
			doc.head.append(style);
		}
		style.textContent = nextStyle.textContent;
	}
	doc.body.replaceChildren(...[...parsed.body.childNodes].map((node) => doc.importNode(node, true)));
	if (scrolling.scrollTop !== top) scrolling.scrollTop = top;
}
function watchPreviewSelection(st, frame) {
	let timer = 0;
	let generation = 0;
	let bound = null;
	const read = (gen, attempt) => {
		if (gen !== generation) return;
		const doc = frame.contentDocument;
		if (!doc) return;
		const sel = doc.getSelection();
		const picked = previewSelection(st.doc, sel);
		const rect = picked && sel ? selectionRect(frame, sel) : null;
		if (!!sel && !sel.isCollapsed && (!picked || !rect) && attempt < 4) {
			requestAnimationFrame(() => read(gen, attempt + 1));
			return;
		}
		st.notes.pick(picked, rect);
	};
	const schedule = () => {
		window.clearTimeout(timer);
		const gen = ++generation;
		timer = window.setTimeout(() => read(gen, 0), 150);
	};
	const bind = () => {
		const doc = frame.contentDocument;
		if (!doc || doc === bound) return;
		bound = doc;
		doc.addEventListener("selectionchange", schedule);
		doc.addEventListener("mouseup", schedule);
		doc.addEventListener("keyup", schedule);
		doc.addEventListener("mousedown", () => {
			window.clearTimeout(timer);
			generation++;
			st.notes.pick(null);
		});
		doc.addEventListener("scroll", () => st.notes.scrolled(), true);
	};
	frame.addEventListener("load", bind);
}
function selectionRect(frame, sel) {
	if (sel.rangeCount === 0) return null;
	const r = sel.getRangeAt(0).getBoundingClientRect();
	if (r.width === 0 && r.height === 0) return null;
	const f = frame.getBoundingClientRect();
	return {
		top: f.top + r.top,
		left: f.left + r.left,
		bottom: f.top + r.bottom,
		right: f.left + r.right
	};
}
function previewSelection(src, sel) {
	if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
	const range = sel.getRangeAt(0);
	if (insideNote(range.startContainer) || insideNote(range.endContainer)) return null;
	const start = caretPoint(range.startContainer, range.startOffset);
	const end = caretPoint(range.endContainer, range.endOffset);
	if (start == null || end == null) return null;
	return sourceQuote(src, Math.min(start, end), Math.max(start, end));
}
function insideNote(node) {
	return !!(node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement)?.closest(".tabsh-comment-note");
}
function caretPoint(node, offset) {
	if (node.nodeType === Node.TEXT_NODE) {
		const text = node;
		const span = text.parentElement?.closest(".src");
		if (!span) return null;
		return spanCaret(span, offset + textBefore(span, text));
	}
	if (node.nodeType !== Node.ELEMENT_NODE) return null;
	const el = node;
	if (el.classList.contains("src")) return spanCaret(el, offset <= 0 ? 0 : el.textContent?.length ?? 0);
	if (offset >= el.childNodes.length) {
		const last = lastSourceSpan(el);
		return last ? spanCaret(last, last.textContent?.length ?? 0) : null;
	}
	const span = firstSourceSpan(el.childNodes[offset]);
	return span ? spanCaret(span, 0) : null;
}
function spanCaret(span, textOffset) {
	const from = Number(span.dataset.from);
	const to = Number(span.dataset.to);
	if (!Number.isInteger(from) || !Number.isInteger(to)) return null;
	return caretInSpan(from, to, span.textContent?.length ?? 0, textOffset);
}
function firstSourceSpan(node) {
	if (node.nodeType === Node.ELEMENT_NODE) {
		const el = node;
		if (el.classList.contains("src")) return el;
		return el.querySelector(".src");
	}
	return node.parentElement?.closest(".src") ?? null;
}
function lastSourceSpan(node) {
	const el = node;
	if (el.classList.contains("src")) return el;
	const all = el.querySelectorAll(".src");
	return all.length ? all[all.length - 1] : null;
}
function textBefore(root, target) {
	const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	let count = 0;
	let cur = walker.nextNode();
	while (cur && cur !== target) {
		count += cur.textContent?.length ?? 0;
		cur = walker.nextNode();
	}
	return count;
}
function mountRich(st) {
	const body = st.body;
	const kind = st.info.kind;
	const seq = ++st.previewSeq;
	dropEditor(st);
	st.frame = null;
	st.markdown = null;
	body.replaceChildren();
	if (st.editing()) {
		st.editor = newEditor(st, body, false);
		st.editor.view.focus();
		return;
	}
	const title = st.info.path;
	const show = (srcdoc, sandbox) => {
		const frame = Frame(srcdoc, sandbox, title);
		body.append(frame);
		return frame;
	};
	if (kind === "html") show(st.doc, "allow-scripts allow-popups");
	else if (kind === "svg") show(svgDoc(st.doc), "");
	else __vitePreload(() => import("./marked.esm.Bzjiyfg0.js").then((marked) => previewHtml(withSourceSpans(marked), st.doc, st.notes.comments())), []).then((html) => {
		if (st.previewSeq !== seq || st.editing()) return;
		st.markdown = html;
		const frame = document.createElement("iframe");
		frame.className = FRAME;
		frame.title = title;
		frame.setAttribute("sandbox", "allow-same-origin");
		watchPreviewSelection(st, frame);
		frame.srcdoc = markdownDoc(html, host.theme());
		body.append(frame);
		st.frame = frame;
	}, () => {
		if (st.previewSeq === seq) body.replaceChildren(Msg("Couldn't render the preview"));
	});
}
async function renderBody(st, info, body, isCurrent) {
	const tooLarge = () => Msg(`Too large to open here (${formatSize(info.size)})`);
	switch (info.kind) {
		case "image":
		case "pdf": {
			const url = await rawBlobUrl(host.fetch, info.path);
			if (!isCurrent()) {
				URL.revokeObjectURL(url);
				return;
			}
			st.blobUrl = url;
			body.append(Blob(info.kind, url, info.path));
			return;
		}
		case "binary":
			body.append(Msg(`Binary file, ${formatSize(info.size)}`));
			return;
		case "html":
		case "svg":
		case "markdown":
			if (info.content === void 0) {
				body.append(tooLarge());
				return;
			}
			mountRich(st);
			return;
		case "text":
			if (info.content === void 0) {
				body.append(tooLarge());
				return;
			}
			st.editor = newEditor(st, body, true);
			if (!st.notes.jumped()) st.editor.goTo(st.line ?? 1);
			return;
	}
}
async function fulfillMount(st, req) {
	const { seq, info, error, focus } = req;
	const isCurrent = () => states.get(st.key) === st && seqs.get(st.key) === seq && st.mount() === req;
	if (!isCurrent()) return;
	const body = st.body;
	body.replaceChildren();
	if (error || !info) {
		body.append(Msg(error ?? "Not found"));
		return;
	}
	try {
		await renderBody(st, info, body, isCurrent);
		if (focus && isCurrent() && untrack(current) === st.key) {
			if (st.editor) st.editor.view.focus();
			else filesEl.focus();
		}
	} catch (err) {
		if (!isCurrent()) return;
		const big = err instanceof FileError && err.status === 413;
		body.replaceChildren(big ? Msg(`Too large to open here (${formatSize(info.size)})`) : Msg(err instanceof FileError ? err.message : `Couldn't open ${info.path}`));
	}
}
async function showFile(card, path, line, opts) {
	const known = findState(card, path);
	if (known?.info) return reveal(known, line, opts.focus);
	const res = await load(card, path, {
		...opts,
		line: line ?? void 0
	});
	if (!res) return null;
	if (res.again) return reveal(res.st, line, opts.focus);
	return res.st.info?.path ?? path;
}
function reveal(st, line, focus) {
	const selected = current() === st.key;
	setCurrent(st.key);
	if (line !== null) {
		st.line = line;
		if (st.editor && st.editor.line() !== line) st.editor.goTo(line);
	}
	if (listOpen.delete(st.key)) st.setCommentsOpen(true);
	const c = toReveal.get(st.key);
	toReveal.delete(st.key);
	if (c) revealComment(st, st.path().abs, c);
	else if (focus && !selected) {
		if (st.editor) st.editor.view.focus();
		else filesEl.focus();
	}
	if (!selected) poll();
	return st.info?.path ?? null;
}
function newState(id, key, requested) {
	let st;
	const [path, setPath] = syncSignal({
		abs: requested,
		text: requested
	});
	const [dirty, setDirtyRaw] = syncSignal(false);
	const setDirty = (v) => {
		setDirtyRaw(v);
		markDirty(key, v);
	};
	const [status, setStatusSig] = syncSignal("");
	const [conflict, setConflict] = syncSignal(null);
	const [editing, setEditing] = syncSignal(false);
	const [editable, setEditable] = syncSignal(false);
	const [scrolled, setScrolled] = syncSignal(false);
	const [mount, setMount] = syncSignal(null);
	const [commentsOpen, setCommentsOpen] = syncSignal(false);
	const body = document.createElement("div");
	body.className = "pane-body relative min-h-0 flex-1 overflow-auto";
	const [files, setFiles] = bucketOf(id);
	const notes = createNotes({
		file: () => ({
			path: st.path().abs,
			label: st.path().text
		}),
		files,
		setFiles,
		nextId: () => {
			const n = (lastId.get(id) ?? 0) + 1;
			lastId.set(id, n);
			return n;
		},
		paste: (text) => host.paste(id, text),
		status: (text) => setStatus(st, text),
		shownStatus: () => st.status()
	});
	const jump = armed.get(key);
	armed.delete(key);
	if (jump !== void 0) notes.armJump(jump);
	st = {
		id,
		key,
		path,
		setPath,
		dirty,
		setDirty,
		status,
		setStatus: setStatusSig,
		conflict,
		setConflict,
		editing,
		setEditing,
		editable,
		setEditable,
		scrolled,
		setScrolled,
		body,
		mount,
		setMount,
		commentsOpen,
		setCommentsOpen,
		doc: "",
		version: "",
		eol: "lf",
		saving: false,
		epoch: 0,
		previewSeq: 0,
		timer: void 0,
		info: null,
		requested,
		editor: null,
		blobUrl: null,
		markdown: null,
		frame: null,
		notes,
		commentsWrap: null
	};
	return st;
}
async function load(card, path, opts = {}) {
	const { line, focus = true, signal } = opts;
	const asked = keyOf(card, path);
	const read = (reads.get(asked) ?? 0) + 1;
	reads.set(asked, read);
	let info = null;
	let error = null;
	try {
		info = await readFile(host.fetch, card, path);
	} catch (err) {
		error = err instanceof FileError ? `${err.message}: ${path}` : `Couldn't reach tabsh: ${path}`;
	}
	if (reads.get(asked) !== read || signal?.aborted) return null;
	if (info?.kind === "dir") {
		if (opts.dirTab) host.newTabAt(info.path);
		return null;
	}
	const key = keyOf(card, info?.path ?? path);
	let st = states.get(key);
	if (!info && !st) return null;
	if (st?.info && !opts.reload) return {
		st,
		again: true
	};
	if (!st) {
		st = newState(card, key, path);
		states.set(key, st);
		setPanes([...states.values()]);
	}
	const seq = (seqs.get(key) ?? 0) + 1;
	seqs.set(key, seq);
	clear(st);
	clearTimeout(st.timer);
	st.epoch++;
	st.previewSeq++;
	const editable = !!info && info.content !== void 0 && EDITABLE.has(info.kind);
	Object.assign(st, {
		info,
		requested: path,
		line,
		saving: false,
		doc: editable ? fromDisk$1(info.content) : "",
		version: info?.version ?? "",
		eol: info?.eol ?? "lf"
	});
	const abs = info?.path ?? path;
	st.setPath({
		abs,
		text: info ? shownPath(st, abs) : abs
	});
	st.notes.openedFile();
	st.setEditable(editable);
	st.setEditing(!!editable && st.notes.willJump());
	st.setDirty(false);
	st.setConflict(null);
	st.setStatus("");
	st.setScrolled(false);
	if (!opts.reload) setCurrent(key);
	if (listOpen.delete(key)) st.setCommentsOpen(true);
	st.setMount({
		seq,
		info,
		error,
		focus
	});
	return {
		st,
		again: false
	};
}
function applyTheme() {
	const th = host.theme();
	for (const st of states.values()) {
		st.editor?.setTheme(th);
		if (st.frame && st.markdown !== null) setPreview(st.frame, st.markdown);
	}
}
export { applyTheme, confirmDiscard, forget, forgetFile, hasUnsaved, init, select, showFile };
