import { D as template, E as style, S as setAttribute, _ as readShallow, c as className, d as effect, f as getNextElement, g as memo, h as insert, o as applyRef, p as getNextMarker, v as ref, w as setStyleProperty, x as scope } from "./web.dev.CAipSST6.js";
import { J as untrack, c as createComponent, j as onSettled, n as For, o as Switch, r as Match, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { v as SETUP_PROMPT } from "./mic-button.BIbYRuUm.js";
import { Ct as saveSettings, It as THEMES, Kt as setStatus, Lt as TYPING_SOUNDS, Pt as FONTS, Rt as fontStack, St as saveSetting, _t as current } from "./card-menu.DrtW5Ol5.js";
import { h as openSetupCard } from "./view.CDLBkYiG.js";
import { a as gateMode } from "./client.Cm1aOBo6.js";
import { g as cn, m as Button, o as go } from "./hugeicons.ChDgbBeh.js";
import { n as DialogContent, t as Dialog } from "./dialog.c0466MUx.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { a as closesAfterSetup, c as viewChoice, d as SOUND_PACKS, f as keySound, i as clampStep, l as viewSettings, m as playSample, n as WELCOME_SCREENS, o as dismissWelcome, p as loadPack, r as agentSetupPatch, s as typingBeats, t as PREVIEW_COMMAND } from "./steps.COG1mOoM.js";
import { n as icons, r as providerIcon, t as glyph } from "./icons.DlYY-y4F.js";
// src/app/welcome/view.tsx
var _tmpl$ = /* @__PURE__ */ template(`<i>`);
var _tmpl$2 = /* @__PURE__ */ template(`<section><header><!$><!/><!$><!/></header><div>`);
var _tmpl$3 = /* @__PURE__ */ template(`<span>`);
var _tmpl$4 = /* @__PURE__ */ template(`<span class="font-normal text-muted-foreground">`);
var _tmpl$5 = /* @__PURE__ */ template(`<span class="ml-[.08em] inline-block h-[1.05em] w-[.55ch] animate-caret bg-foreground align-text-bottom">`);
var _tmpl$6 = /* @__PURE__ */ template(`<div><span class=text-[color:var(--preview-accent)]>Compiling</span> api v0.4.1 (~/code/api)`);
var _tmpl$7 = /* @__PURE__ */ template(`<div><span class=text-[color:var(--preview-accent)]>Finished</span> \`test\` profile [unoptimized + debuginfo] in 3.42s`);
var _tmpl$8 = /* @__PURE__ */ template(`<div><span class=text-[color:var(--preview-accent)]>Running</span> unittests src/lib.rs`);
var _tmpl$9 = /* @__PURE__ */ template(`<div>test auth::login ... <span class=text-[color:var(--preview-accent)]>ok`);
var _tmpl$10 = /* @__PURE__ */ template(`<div>test result: <span class=text-[color:var(--preview-accent)]>ok</span>. 48 passed; 0 failed; finished in 0.81s`);
var _tmpl$11 = /* @__PURE__ */ template(`<div><div><span>~/code/api </span><span class=text-[color:var(--preview-accent)]>❯</span><!$><!/><!$><!/></div><!$><!/><!$><!/>`);
var _tmpl$12 = /* @__PURE__ */ template(`<div><span>~/code/api </span><span class=text-[color:var(--preview-accent)]>❯</span><!$><!/>`);
var _tmpl$13 = /* @__PURE__ */ template(`<span class="flex max-w-44 min-w-0 items-center gap-[.4rem] rounded-t-[7px] px-2 py-[.28rem] bg-transparent text-[color-mix(in_srgb,var(--foreground)_62%,var(--background))]"><span class="size-2 flex-none rounded-[2px] shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--foreground)_28%,transparent)]"></span><!$><!/>`);
var _tmpl$14 = /* @__PURE__ */ template(`<span class="mt-1 size-4 rounded-full border-2 border-border bg-background shadow-[inset_0_0_0_3px_var(--background)] transition-[border-color,background] duration-150 group-aria-pressed/choice:border-foreground group-aria-pressed/choice:bg-foreground"aria-hidden=true>`);
var _tmpl$15 = /* @__PURE__ */ template(`<span class="flex min-w-0 flex-col gap-px"><span class="truncate text-[.9375rem] leading-[1.2] font-semibold"></span><span class="text-[.8125rem] leading-[1.25] [overflow-wrap:anywhere] text-muted-foreground">`);
var _tmpl$16 = /* @__PURE__ */ template(`<div class="flex max-h-full min-h-0 flex-auto scroll-pt-16 scroll-pb-16 flex-col gap-1.5 overflow-y-auto px-1 pt-1.5 pb-6 [scrollbar-width:thin] fade-y [&amp;.fade-bottom]:[--fade-b:4rem] [&amp;.fade-top]:[--fade-t:4rem]">`);
var _tmpl$17 = /* @__PURE__ */ template(`<section class="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto pr-1 [scrollbar-width:thin]"><span class="text-sm font-normal tracking-normal text-muted-foreground">Why a browser tab?</span><ul class="m-0 flex list-disc flex-col gap-[.9rem] pl-[1.35rem] text-[.95rem] leading-[1.55] font-normal text-foreground marker:font-normal marker:text-muted-foreground [&amp;_strong]:font-medium"><li><strong>Work already happens in tabs.</strong> Issues, pull requests, docs, chats, AI, and localhost apps are already in your browser.</li><li><strong>Keep the real thing open.</strong> Tabsh leaves GitHub as GitHub, Slack as Slack, and makes your shells and agents one more tab beside them.</li><li><strong>Switch less, stay with the work.</strong> Your shells and agents sit next to the thing they build, so your train of thought has fewer places to fall off.`);
var _tmpl$18 = /* @__PURE__ */ template(`<div class="flex min-h-0 flex-auto flex-col gap-2.5 overflow-hidden"><div class="flex min-h-0 flex-auto flex-col gap-1.5 px-1 py-1.5 [scrollbar-width:thin] overflow-y-auto max-[52rem]:flex-[0_1_auto] max-[52rem]:overflow-visible">`);
var _tmpl$19 = /* @__PURE__ */ template(`<div class="flex min-h-0 flex-auto flex-col gap-2.5 overflow-hidden">`);
var _tmpl$20 = /* @__PURE__ */ template(`<span class="grid h-6.5 w-10 grid-cols-4 grid-rows-2 overflow-hidden rounded-md border border-border bg-muted"aria-hidden=true>`);
var _tmpl$21 = /* @__PURE__ */ template(`<span class="inline-flex h-7 min-w-10 items-center justify-center rounded-md border border-border bg-background text-[.9375rem] font-bold"aria-hidden=true>Aa`);
var _tmpl$22 = /* @__PURE__ */ template(`<div class="flex min-h-0 flex-auto flex-col gap-2.5 overflow-hidden gap-3 overflow-y-auto"><div class="flex min-h-0 flex-auto flex-col gap-1.5 px-1 py-1.5 [scrollbar-width:thin] flex-[0_1_auto] overflow-visible"></div><div class="flex items-center gap-3 text-[.8125rem] whitespace-nowrap text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">Or copy to your coding agent</div><pre class="m-0 rounded-[4px] bg-[color-mix(in_srgb,var(--foreground)_8%,var(--background))] px-4 py-3 font-['Geist_Mono',ui-monospace,Menlo,monospace] text-sm/[1.45] tracking-normal whitespace-pre-wrap"><span class=text-muted-foreground>></span><!$><!/><!$><!/>`);
var _tmpl$23 = /* @__PURE__ */ template(`<span class="flex items-center [&amp;_svg]:size-5"aria-hidden=true>`);
var _tmpl$24 = /* @__PURE__ */ template(`<article class="flex flex-col gap-1.5 rounded-md border border-border bg-card px-3 py-2.5 text-[.8125rem] text-card-foreground"><div class="flex items-start gap-2"><span class="line-clamp-2 min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">shop: npm run dev</span><!$><!/><!$><!/></div><div class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate"><!$><!/><span>~/code/shop</span></div><div class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate"><span>2m`);
var _tmpl$25 = /* @__PURE__ */ template(`<article class="flex flex-col gap-1.5 rounded-md border border-border bg-card px-3 py-2.5 text-[.8125rem] text-card-foreground"><div class="flex items-start gap-2"><span class="line-clamp-2 min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">claude</span><!$><!/><!$><!/></div><div class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate"><!$><!/><span>~/code/shop</span></div><div class="line-clamp-2 text-xs [overflow-wrap:anywhere] text-muted-foreground">Run the tests before I commit?</div><div class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate"><span class="inline-flex flex-none [&amp;_svg]:size-3"></span><span>4m`);
var _tmpl$26 = /* @__PURE__ */ template(`<article class="flex min-h-10 flex-row flex-wrap content-center items-center gap-x-2.5 gap-y-0.5 rounded-md py-1 pr-2 pl-[calc(.75rem+14px+.375rem)] text-[.8125rem]"><!$><!/><span class="block max-w-full min-w-0 flex-[0_1_auto] truncate font-medium">shop: npm run dev</span><div class="ml-auto flex max-w-full flex-[1_0_auto] flex-wrap items-center justify-end gap-x-2.5 gap-y-1.5"><span class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate max-w-32 min-w-5 flex-[0_100_auto] overflow-hidden [&amp;>svg]:flex-none"><!$><!/><span>~/code/shop</span></span><span class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate flex-none">3m</span><!$><!/>`);
var _tmpl$27 = /* @__PURE__ */ template(`<article class="flex min-h-10 flex-row flex-wrap content-center items-center gap-x-2.5 gap-y-0.5 rounded-md py-1 pr-2 pl-[calc(.75rem+14px+.375rem)] text-[.8125rem]"><!$><!/><span class="block max-w-full min-w-0 flex-[0_1_auto] truncate font-medium">claude</span><div class="ml-auto flex max-w-full flex-[1_0_auto] flex-wrap items-center justify-end gap-x-2.5 gap-y-1.5"><span class="w-24 min-w-0 flex-[1_1_6rem] truncate text-xs text-muted-foreground">Run the tests before I commit?</span><span class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate max-w-32 min-w-5 flex-[0_100_auto] overflow-hidden [&amp;>svg]:flex-none"><!$><!/><span>~/code/shop</span></span><span class="inline-flex flex-none [&amp;_svg]:size-3"></span><span class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate flex-none">5m</span><!$><!/>`);
var _tmpl$28 = /* @__PURE__ */ template(`<article class="flex min-h-10 flex-row flex-wrap content-center items-center gap-x-2.5 gap-y-0.5 rounded-md py-1 pr-2 pl-[calc(.75rem+14px+.375rem)] text-[.8125rem]"><!$><!/><span class="block max-w-full min-w-0 flex-[0_1_auto] truncate font-medium">api: cargo test</span><div class="ml-auto flex max-w-full flex-[1_0_auto] flex-wrap items-center justify-end gap-x-2.5 gap-y-1.5"><span class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate max-w-32 min-w-5 flex-[0_100_auto] overflow-hidden [&amp;>svg]:flex-none"><!$><!/><span>~/code/api</span></span><span class="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&amp;>span]:truncate flex-none">4m</span><!$><!/>`);
var _tmpl$29 = /* @__PURE__ */ template(`<div class="bg-preview-ground rounded-[4px] px-5 pt-[1.15rem] pb-[1.35rem]"><div class="welcome-browser flex aspect-[16/10] flex-col overflow-hidden rounded-[10px] border border-[rgb(48_38_28/32%)] bg-background shadow-[0_16px_36px_rgb(28_22_16/18%)]"><div class="flex items-end gap-2 bg-[color-mix(in_srgb,var(--foreground)_5%,var(--background))] px-[.55rem] pt-[.3rem] text-xs"><span class="flex gap-[5px] self-center pb-[.28rem] [&amp;>i]:size-2 [&amp;>i]:rounded-full [&amp;>i]:bg-[color-mix(in_srgb,var(--foreground)_22%,var(--background))]"><i></i><i></i><i></i></span><!$><!/><!$><!/><span class="flex max-w-44 min-w-0 items-center gap-[.4rem] rounded-t-[7px] px-2 py-[.28rem] bg-background text-foreground"><!$><!/>tabsh<span class="ml-auto text-muted-foreground">×</span></span><!$><!/></div><div class="border-b border-border px-[.55rem] py-[.28rem]"><span class="block truncate rounded-full bg-[color-mix(in_srgb,var(--foreground)_5%,var(--background))] px-[.6rem] py-[.05rem] text-[.7rem] text-muted-foreground">tabsh.cc/app</span></div><div class="relative min-h-0 w-full flex-1 overflow-hidden font-sans [container-type:size]"aria-hidden=true><div class="pointer-events-none absolute top-0 left-0 flex h-[calc(1200px*100cqh/100cqw)] w-[1200px] origin-top-left [transform:scale(calc(100cqw/1200px))] flex-col bg-background"><div class="flex h-[2.625rem] items-center gap-1.5 bg-background px-2"><!$><!/><!$><!/><!$><!/></div><div class="flex min-h-0 flex-1"><div><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/></div><div class="flex min-w-0 flex-1 flex-col border-l border-border"><header class="flex h-[2.625rem] items-center gap-1.5 bg-background px-2"><!$><!/><!$><!/><span class="min-w-0 flex-1 truncate text-base font-medium">api: cargo test</span><span class="inline-flex items-center gap-1.5 [&amp;>svg]:size-3.5 [&amp;>svg]:text-muted-foreground"><!$><!/>Completed<!$><!/></span><!$><!/></header><div class="m-0 min-h-0 flex-1 overflow-hidden bg-background px-4 py-3 font-[family-name:var(--preview-font)] text-[.8125rem] leading-[1.45] whitespace-pre-wrap text-foreground">`);
var _tmpl$30 = /* @__PURE__ */ template(`<div class="grid h-full w-full max-w-none min-w-0 flex-auto grid-cols-[minmax(0,2fr)_minmax(0,1fr)] content-center items-center gap-y-0 min-h-0 max-[52rem]:flex max-[52rem]:flex-col max-[52rem]:items-stretch max-[52rem]:overflow-auto"><div class="col-span-2 flex min-h-0 min-w-0 flex-col justify-center gap-3 px-[clamp(1.25rem,2.5vw,2rem)] pt-[clamp(1.25rem,4vh,2.5rem)] pb-0 max-[52rem]:items-start max-[52rem]:px-5 max-[52rem]:pt-6"><h2 class="m-0 text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.15] font-medium tracking-[-.03em]"></h2><p class="m-0 pb-5 text-lg font-normal text-muted-foreground max-[52rem]:pb-0"></p></div><div class="welcome-visual col-start-1 row-start-2 w-full min-w-0 pr-3 pl-[clamp(1.25rem,2.5vw,2rem)] max-[52rem]:mt-3"></div><div class="welcome-main col-start-2 row-start-2 flex h-0 min-h-full min-w-0 flex-1 flex-col justify-start self-stretch overflow-hidden px-[clamp(1.25rem,2.5vw,2rem)] py-[clamp(1.25rem,3vh,2rem)] max-[52rem]:h-auto max-[52rem]:min-h-0 max-[52rem]:overflow-visible max-[52rem]:px-5 max-[52rem]:py-4"><div class="flex min-h-0 flex-auto flex-col justify-start gap-3 overflow-hidden py-0 max-[52rem]:overflow-visible"></div><footer class="flex items-center gap-3 pt-4"><div class="flex items-center gap-1.5"aria-hidden=true></div><div class="ml-auto flex items-center gap-2"><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$31 = /* @__PURE__ */ template(`<div style=display:none>`);
var _tmpl$32 = /* @__PURE__ */ template(`<span class="size-2 rounded-full bg-border transition-colors aria-[current=step]:bg-foreground">`);
var [step, setStep] = syncSignal(0);
var [pickedView, setPickedView] = syncSignal(null);
var [providers, setProviders] = syncSignal([]);
var [provider, setProvider] = syncSignal("");
var [busy, setBusy] = syncSignal(false);
var [chosenTheme, setChosenTheme] = syncSignal(current.saved.theme);
var [chosenFont, setChosenFont] = syncSignal(current.saved.font);
var [chosenSound, setChosenSound] = syncSignal(null);
var on = () => WELCOME_SCREENS[step()];
var [open, setOpen] = syncSignal(false);
var chosenView = () => viewChoice(current.saved.boardLayout);
function pickView(choice) {
	saveSettings(viewSettings(choice));
	setPickedView(choice);
}
function closeWelcome(split = false, tab) {
	setOpen(false);
	if (split) go({
		view: "board",
		drawer: true,
		...tab ? { tab } : {}
	});
	else if (pickedView() !== null) go({ view: "board" });
}
var VIEW_NAMES = {
	kanban: "Kanban",
	list: "List"
};
var VIEW_DETAILS = {
	kanban: "Cards grouped by work status.",
	list: "The same cards in compact rows."
};
var OUTPUT_COUNT = 5;
var fullPreview = () => ({
	chars: PREVIEW_COMMAND.length,
	lines: OUTPUT_COUNT,
	caret: false
});
var [typedPreview, setTypedPreview] = syncSignal(fullPreview());
var typingTimer = 0;
var typingToken = 0;
function stopTyping() {
	window.clearTimeout(typingTimer);
	typingToken += 1;
	setTypedPreview(fullPreview());
}
function playTyping(sound) {
	const mine = ++typingToken;
	window.clearTimeout(typingTimer);
	setTypedPreview({
		chars: 0,
		lines: 0,
		caret: true
	});
	const beats = typingBeats(PREVIEW_COMMAND, OUTPUT_COUNT);
	const run = () => {
		if (mine !== typingToken) return;
		let index = 0;
		const stepBeat = () => {
			if (mine !== typingToken || on().id !== "sound") return;
			const beat = beats[index];
			if (!beat) {
				setTypedPreview({
					chars: PREVIEW_COMMAND.length,
					lines: OUTPUT_COUNT,
					caret: true
				});
				return;
			}
			setTypedPreview({
				chars: beat.chars,
				lines: beat.lines,
				caret: true
			});
			if (beat.key && sound !== "off") {
				const release = keySound(sound, beat.key);
				if (release) window.setTimeout(() => playSample(release), 48);
			}
			index += 1;
			typingTimer = window.setTimeout(stepBeat, beat.key ? 72 : 40);
		};
		stepBeat();
	};
	if (SOUND_PACKS[sound]) loadPack(sound).then(run, run);
	else run();
}
var themePreviewColors = (id) => {
	const c = THEMES[id].colors;
	return [
		c.background,
		c.foreground,
		c.blue,
		c.green,
		c.yellow,
		c.red,
		c.magenta,
		c.cyan
	];
};
function Ghost(props) {
	return createComponent(Button, {
		variant: "ghost",
		size: "icon-sm",
		get "class"() {
			return props.extra;
		},
		tabindex: "-1",
		get children() {
			return props.icon();
		}
	});
}
function StatusGlyph(props) {
	var _el$ = getNextElement(_tmpl$);
	insert(_el$, scope(() => {
		return glyph(props.status);
	}));
	effect(() => {
		return {
			e: readShallow(cn("inline-flex shrink-0 text-muted-foreground", props.status === "needs_input" && "text-needs-input", props.class)),
			t: props.status
		};
	}, ({ e, t }, _p$) => {
		className(_el$, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$, "data-status", t);
	});
	return _el$;
}
var ROW_GLYPH = "mr-[-.25rem] ml-[calc(-14px-.375rem)]";
function PreviewColumn(props) {
	var _el$2 = getNextElement(_tmpl$2);
	var _el$3 = _el$2.firstChild;
	var _el$4 = _el$3.firstChild;
	var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
	var _el$7 = _el$5.nextSibling;
	var [_el$8, _el$9] = getNextMarker(_el$7.nextSibling);
	var _el$10 = _el$3.nextSibling;
	insert(_el$3, scope((() => {
		var _c$ = memo(() => {
			return !!props.list;
		});
		return () => {
			return _c$() ? createComponent(Button, {
				variant: "ghost",
				class: "h-auto min-w-0 flex-1 justify-start gap-2 self-stretch rounded-[inherit] bg-transparent py-0 pr-0 pl-2 font-[inherit] [&>svg:first-child]:size-3.5 [&>svg:first-child]:text-muted-foreground",
				tabindex: "-1",
				get children() {
					return [
						memo(() => {
							return icons.chevronDown();
						}),
						createComponent(StatusGlyph, { get status() {
							return props.status;
						} }),
						(() => {
							var _el$11 = getNextElement(_tmpl$3);
							insert(_el$11, scope(() => {
								return props.name;
							}));
							return _el$11;
						})(),
						(() => {
							var _el$12 = getNextElement(_tmpl$4);
							insert(_el$12, scope(() => {
								return props.count;
							}));
							return _el$12;
						})()
					];
				}
			}) : [
				createComponent(StatusGlyph, { get status() {
					return props.status;
				} }),
				(() => {
					var _el$13 = getNextElement(_tmpl$3);
					insert(_el$13, scope(() => {
						return props.name;
					}));
					return _el$13;
				})(),
				(() => {
					var _el$14 = getNextElement(_tmpl$4);
					insert(_el$14, scope(() => {
						return props.count;
					}));
					return _el$14;
				})()
			];
		};
	})()), _el$5, _el$6);
	insert(_el$3, scope((() => {
		var _c$2 = memo(() => {
			return !!props.plus;
		});
		return () => {
			return _c$2() ? createComponent(Button, {
				variant: "ghost",
				size: "icon-xs",
				class: "ml-auto text-muted-foreground",
				tabindex: "-1",
				get children() {
					return icons.plus();
				}
			}) : void 0;
		};
	})()), _el$8, _el$9);
	insert(_el$10, scope((() => {
		var _c$3 = memo(() => {
			return !!props.list;
		});
		return () => {
			return _c$3() ? props.row : props.card;
		};
	})()));
	effect(() => {
		return {
			e: readShallow(cn("flex min-h-0 flex-col", props.list ? "flex-none" : "flex-[0_0_18rem]", !props.list && props.status !== "in_progress" && props.status !== "needs_input" && "hidden")),
			t: props.status,
			a: readShallow(props.list ? "sticky top-0 z-1 mb-0.5 flex min-h-9 items-center gap-2 rounded-md bg-muted py-0 pr-1 pl-0 text-[.8125rem] font-medium" : "flex min-h-9 items-center gap-2 px-1 pt-1 pb-2 text-[.8125rem] font-medium"),
			o: readShallow(props.list ? "flex min-h-0 flex-none flex-col gap-0 overflow-visible p-0" : "flex min-h-12 flex-1 flex-col gap-2 overflow-y-auto rounded-lg p-0.5")
		};
	}, ({ e, t, a, o }, _p$) => {
		className(_el$2, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$2, "data-status", t);
		className(_el$3, a, _p$?.a);
		className(_el$10, o, _p$?.o);
	});
	return _el$2;
}
function PreviewCaret() {
	return getNextElement(_tmpl$5);
}
function OutputLine(props) {
	const i = props.index;
	if (i === 0) return getNextElement(_tmpl$6);
	if (i === 1) return getNextElement(_tmpl$7);
	if (i === 2) return getNextElement(_tmpl$8);
	if (i === 3) return getNextElement(_tmpl$9);
	return getNextElement(_tmpl$10);
}
function TerminalFrame(props) {
	const cmd = () => PREVIEW_COMMAND.slice(0, props.frame.chars);
	const lines = () => Array.from({ length: props.frame.lines }, (_, i) => i);
	var _el$28 = getNextElement(_tmpl$11);
	var _el$29 = _el$28.firstChild;
	var _el$32 = _el$29.firstChild.nextSibling.nextSibling;
	var [_el$33, _el$34] = getNextMarker(_el$32.nextSibling);
	var _el$35 = _el$33.nextSibling;
	var [_el$36, _el$37] = getNextMarker(_el$35.nextSibling);
	var _el$38 = _el$29.nextSibling;
	var [_el$39, _el$40] = getNextMarker(_el$38.nextSibling);
	var _el$41 = _el$39.nextSibling;
	var [_el$42, _el$43] = getNextMarker(_el$41.nextSibling);
	insert(_el$29, (() => {
		var _c$4 = memo(() => {
			return !!cmd();
		});
		return () => {
			return _c$4() ? ` ${cmd()}` : "";
		};
	})(), _el$33, _el$34);
	insert(_el$29, scope((() => {
		var _c$5 = memo(() => {
			return !!(props.frame.caret && props.frame.lines === 0);
		});
		return () => {
			return _c$5() ? createComponent(PreviewCaret, {}) : void 0;
		};
	})()), _el$36, _el$37);
	insert(_el$28, createComponent(For, {
		get each() {
			return lines();
		},
		children: (i) => createComponent(OutputLine, { index: i })
	}), _el$39, _el$40);
	insert(_el$28, scope((() => {
		var _c$6 = memo(() => {
			return props.frame.lines >= OUTPUT_COUNT;
		});
		return () => {
			return _c$6() ? (() => {
				var _el$44 = getNextElement(_tmpl$12);
				var _el$47 = _el$44.firstChild.nextSibling.nextSibling;
				var [_el$48, _el$49] = getNextMarker(_el$47.nextSibling);
				insert(_el$44, scope((() => {
					var _c$7 = memo(() => {
						return !!props.frame.caret;
					});
					return () => {
						return _c$7() ? createComponent(PreviewCaret, {}) : void 0;
					};
				})()), _el$48, _el$49);
				return _el$44;
			})() : void 0;
		};
	})()), _el$42, _el$43);
	return _el$28;
}
function TabshIcon() {
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("class", "size-4 flex-none rounded-[3px]");
	svg.setAttribute("viewBox", "0 0 32 32");
	svg.setAttribute("aria-hidden", "true");
	const rect = document.createElementNS(svg.namespaceURI, "rect");
	rect.setAttribute("width", "32");
	rect.setAttribute("height", "32");
	rect.setAttribute("rx", "7");
	rect.setAttribute("fill", "#18181b");
	const path = document.createElementNS(svg.namespaceURI, "path");
	path.setAttribute("d", "M8 11l5 5-5 5M15 22h9");
	path.setAttribute("fill", "none");
	path.setAttribute("stroke", "#e4e4e7");
	path.setAttribute("stroke-width", "2.6");
	path.setAttribute("stroke-linecap", "round");
	path.setAttribute("stroke-linejoin", "round");
	svg.append(rect, path);
	return svg;
}
function BrowserTab(props) {
	var _el$50 = getNextElement(_tmpl$13);
	var _el$51 = _el$50.firstChild;
	var _el$52 = _el$51.nextSibling;
	var [_el$53, _el$54] = getNextMarker(_el$52.nextSibling);
	insert(_el$50, scope(() => {
		return props.name;
	}), _el$53, _el$54);
	effect(() => props.mark, (_v$) => {
		setStyleProperty(_el$51, "background", _v$);
	});
	return _el$50;
}
function ChoiceCard(props) {
	var _ref$ = listen("click", props.onclick);
	return createComponent(Button, {
		variant: "outline",
		class: "welcome-choice-card group/choice grid h-auto min-h-13.5 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-start justify-normal gap-2.5 rounded-lg border-border bg-transparent px-2.5 py-2 text-left font-normal whitespace-normal text-foreground shadow-[0_1px_2px_rgb(0_0_0/.06)] hover:bg-accent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-pressed:border-[color-mix(in_srgb,var(--foreground)_34%,var(--border))] aria-pressed:bg-muted dark:bg-transparent dark:hover:bg-accent dark:aria-pressed:bg-muted",
		get "aria-pressed"() {
			return props.selected() ? "true" : "false";
		},
		ref(r$) {
			(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
		},
		get children() {
			return [
				getNextElement(_tmpl$14),
				(() => {
					var _el$56 = getNextElement(_tmpl$15);
					var _el$57 = _el$56.firstChild;
					var _el$58 = _el$57.nextSibling;
					insert(_el$57, scope(() => {
						return props.label;
					}));
					insert(_el$58, scope(() => {
						return props.detail;
					}));
					return _el$56;
				})(),
				memo(() => {
					return props.preview;
				})
			];
		}
	});
}
function ScrollChoiceList(props) {
	let list;
	const update = () => {
		if (!list.isConnected) return;
		const end = list.scrollHeight - list.clientHeight;
		list.classList.toggle("fade-top", list.scrollTop > 1);
		list.classList.toggle("fade-bottom", end > 1 && list.scrollTop < end - 1);
	};
	onSettled(() => {
		const observer = new ResizeObserver(update);
		observer.observe(list);
		list.addEventListener("scroll", update, { passive: true });
		update();
		return () => observer.disconnect();
	});
	var _el$59 = getNextElement(_tmpl$16);
	var _ref$2 = list;
	typeof _ref$2 === "function" || Array.isArray(_ref$2) ? ref(() => {
		return _ref$2;
	}, _el$59) : list = _el$59;
	insert(_el$59, scope(() => {
		return props.children;
	}));
	return _el$59;
}
function IntroMessage() {
	return getNextElement(_tmpl$17);
}
function ViewChoices(props) {
	var _el$61 = getNextElement(_tmpl$18);
	var _el$62 = _el$61.firstChild;
	insert(_el$62, createComponent(For, {
		each: ["kanban", "list"],
		children: (choice) => createComponent(ChoiceCard, {
			get label() {
				return VIEW_NAMES[choice];
			},
			get detail() {
				return VIEW_DETAILS[choice];
			},
			selected: () => props.selected() === choice,
			onclick: () => pickView(choice)
		})
	}));
	return _el$61;
}
function ThemeChoices(props) {
	var _el$63 = getNextElement(_tmpl$19);
	insert(_el$63, createComponent(ScrollChoiceList, { get children() {
		return createComponent(For, {
			get each() {
				return Object.entries(THEMES);
			},
			children: ([id, t]) => createComponent(ChoiceCard, {
				get label() {
					return t.name;
				},
				get detail() {
					return memo(() => {
						return !!t.system;
					})() ? "Follows your system setting." : t.light ? "A light terminal palette." : "A dark terminal palette.";
				},
				selected: () => props.chosen() === id,
				get preview() {
					var _el$64 = getNextElement(_tmpl$20);
					insert(_el$64, createComponent(For, {
						get each() {
							return themePreviewColors(id);
						},
						children: (color) => (() => {
							var _el$65 = getNextElement(_tmpl$3);
							setStyleProperty(_el$65, "background", color);
							return _el$65;
						})()
					}));
					return _el$64;
				},
				onclick: () => {
					setChosenTheme(id);
					saveSetting("theme", id);
				}
			})
		});
	} }));
	return _el$63;
}
function FontChoices(props) {
	var _el$66 = getNextElement(_tmpl$19);
	insert(_el$66, createComponent(ScrollChoiceList, { get children() {
		return createComponent(For, {
			get each() {
				return Object.entries(FONTS);
			},
			children: ([id, f]) => createComponent(ChoiceCard, {
				get label() {
					return f.name;
				},
				get detail() {
					return f.google ? "Loaded for the terminal." : "Uses your system font stack.";
				},
				selected: () => props.chosen() === id,
				get preview() {
					var _el$67 = getNextElement(_tmpl$21);
					effect(() => fontStack(f), (_v$) => {
						setStyleProperty(_el$67, "font-family", _v$);
					});
					return _el$67;
				},
				onclick: () => {
					setChosenFont(id);
					saveSetting("font", id);
				}
			})
		});
	} }));
	return _el$66;
}
var SOUND_DETAILS = {
	"mx-black-pbt": "A quiet linear press.",
	"mx-blue": "A click on every key.",
	"holy-panda": "A soft tactile bump.",
	"gateron-black-ink": "A deep, muted press.",
	off: "Silence."
};
function SoundChoices(props) {
	var _el$68 = getNextElement(_tmpl$18);
	var _el$69 = _el$68.firstChild;
	insert(_el$69, createComponent(For, {
		get each() {
			return Object.entries(TYPING_SOUNDS);
		},
		children: ([id, name]) => createComponent(ChoiceCard, {
			label: name,
			get detail() {
				return SOUND_DETAILS[id] ?? "";
			},
			selected: () => props.chosen() === id,
			onclick: () => {
				setChosenSound(id);
				saveSetting("typingSound", id);
				playTyping(id);
			}
		})
	}));
	return _el$68;
}
function AgentChoices(props) {
	const [copied, setCopied] = syncSignal(false);
	let copyTimer = 0;
	const copyPrompt = () => {
		navigator.clipboard.writeText(SETUP_PROMPT).then(() => {
			setCopied(true);
			window.clearTimeout(copyTimer);
			copyTimer = window.setTimeout(() => setCopied(false), 1500);
		}, () => {});
	};
	var _el$70 = getNextElement(_tmpl$22);
	var _el$71 = _el$70.firstChild;
	var _el$73 = _el$71.nextSibling.nextSibling;
	var _el$75 = _el$73.firstChild.nextSibling;
	var [_el$76, _el$77] = getNextMarker(_el$75.nextSibling);
	var _el$78 = _el$76.nextSibling;
	var [_el$79, _el$80] = getNextMarker(_el$78.nextSibling);
	insert(_el$71, createComponent(For, {
		get each() {
			return props.names();
		},
		children: (name) => {
			const command = current.saved.providers.find((p) => p.name === name)?.command ?? "";
			return createComponent(ChoiceCard, {
				label: name,
				detail: command,
				selected: () => props.chosen() === name,
				get preview() {
					var _el$81 = getNextElement(_tmpl$23);
					insert(_el$81, scope(() => {
						return providerIcon(command)();
					}));
					return _el$81;
				},
				onclick: () => {
					setProvider(name);
					saveSetting("agentProvider", name);
				}
			});
		}
	}));
	insert(_el$73, ` ${SETUP_PROMPT}  `, _el$76, _el$77);
	insert(_el$73, (() => {
		var _ref$3 = listen("click", copyPrompt);
		return createComponent(Button, {
			variant: "link",
			class: "welcome-prompt-copy h-auto rounded-none p-0 align-baseline font-[inherit] text-[length:inherit] tracking-[inherit] text-[#7aa7ee] hover:text-foreground hover:no-underline focus-visible:ring-0 [@media(prefers-color-scheme:light)]:text-[#3b78d8]",
			"aria-label": "Copy setup prompt",
			ref(r$) {
				(typeof _ref$3 === "function" || Array.isArray(_ref$3)) && applyRef(_ref$3, r$);
			},
			get children() {
				return copied() ? "[copied]" : "[copy]";
			}
		});
	})(), _el$79, _el$80);
	return _el$70;
}
async function setUpAgent() {
	if (busy()) return;
	const chosen = current.saved.providers.find((p) => p.name === provider()) ?? current.saved.providers[0];
	if (!chosen) return;
	const toBoard = pickedView() !== null;
	setBusy(true);
	const s = await openSetupCard({
		command: chosen.command,
		resume: chosen.resume,
		focus: !toBoard
	});
	if (!closesAfterSetup(s !== null) || s === null) {
		setBusy(false);
		return;
	}
	saveSettings(agentSetupPatch(chosen.name));
	await setStatus(s, "in_progress").catch(console.error);
	setBusy(false);
	closeWelcome(true, s.id);
}
function AppPreview(props) {
	const list = () => props.selected() === "list";
	var _el$82 = getNextElement(_tmpl$24);
	var _el$83 = _el$82.firstChild;
	var _el$85 = _el$83.firstChild.nextSibling;
	var [_el$86, _el$87] = getNextMarker(_el$85.nextSibling);
	var _el$88 = _el$86.nextSibling;
	var [_el$89, _el$90] = getNextMarker(_el$88.nextSibling);
	var _el$91 = _el$83.nextSibling;
	var _el$92 = _el$91.firstChild;
	var [_el$93, _el$94] = getNextMarker(_el$92.nextSibling);
	insert(_el$83, createComponent(StatusGlyph, { status: "in_progress" }), _el$86, _el$87);
	insert(_el$83, scope(() => {
		return icons.more();
	}), _el$89, _el$90);
	insert(_el$91, scope(() => {
		return icons.folder();
	}), _el$93, _el$94);
	const shopCard = _el$82;
	var _el$97 = getNextElement(_tmpl$25);
	var _el$98 = _el$97.firstChild;
	var _el$100 = _el$98.firstChild.nextSibling;
	var [_el$101, _el$102] = getNextMarker(_el$100.nextSibling);
	var _el$103 = _el$101.nextSibling;
	var [_el$104, _el$105] = getNextMarker(_el$103.nextSibling);
	var _el$106 = _el$98.nextSibling;
	var _el$107 = _el$106.firstChild;
	var [_el$108, _el$109] = getNextMarker(_el$107.nextSibling);
	var _el$113 = _el$106.nextSibling.nextSibling.firstChild;
	insert(_el$98, createComponent(StatusGlyph, { status: "needs_input" }), _el$101, _el$102);
	insert(_el$98, scope(() => {
		return icons.more();
	}), _el$104, _el$105);
	insert(_el$106, scope(() => {
		return icons.folder();
	}), _el$108, _el$109);
	insert(_el$113, scope(() => {
		return icons.claude();
	}));
	const claudeCard = _el$97;
	var _el$114 = getNextElement(_tmpl$26);
	var _el$115 = _el$114.firstChild;
	var [_el$116, _el$117] = getNextMarker(_el$115.nextSibling);
	var _el$119 = _el$116.nextSibling.nextSibling;
	var _el$120 = _el$119.firstChild;
	var _el$121 = _el$120.firstChild;
	var [_el$122, _el$123] = getNextMarker(_el$121.nextSibling);
	var _el$126 = _el$120.nextSibling.nextSibling;
	var [_el$127, _el$128] = getNextMarker(_el$126.nextSibling);
	insert(_el$114, createComponent(StatusGlyph, {
		status: "in_progress",
		class: ROW_GLYPH
	}), _el$116, _el$117);
	insert(_el$120, scope(() => {
		return icons.folder();
	}), _el$122, _el$123);
	insert(_el$119, scope(() => {
		return icons.more();
	}), _el$127, _el$128);
	const shopRow = _el$114;
	var _el$129 = getNextElement(_tmpl$27);
	var _el$130 = _el$129.firstChild;
	var [_el$131, _el$132] = getNextMarker(_el$130.nextSibling);
	var _el$134 = _el$131.nextSibling.nextSibling;
	var _el$136 = _el$134.firstChild.nextSibling;
	var _el$137 = _el$136.firstChild;
	var [_el$138, _el$139] = getNextMarker(_el$137.nextSibling);
	var _el$141 = _el$136.nextSibling;
	var _el$143 = _el$141.nextSibling.nextSibling;
	var [_el$144, _el$145] = getNextMarker(_el$143.nextSibling);
	insert(_el$129, createComponent(StatusGlyph, {
		status: "needs_input",
		class: ROW_GLYPH
	}), _el$131, _el$132);
	insert(_el$136, scope(() => {
		return icons.folder();
	}), _el$138, _el$139);
	insert(_el$141, scope(() => {
		return icons.claude();
	}));
	insert(_el$134, scope(() => {
		return icons.more();
	}), _el$144, _el$145);
	const claudeRow = _el$129;
	var _el$146 = getNextElement(_tmpl$28);
	var _el$147 = _el$146.firstChild;
	var [_el$148, _el$149] = getNextMarker(_el$147.nextSibling);
	var _el$151 = _el$148.nextSibling.nextSibling;
	var _el$152 = _el$151.firstChild;
	var _el$153 = _el$152.firstChild;
	var [_el$154, _el$155] = getNextMarker(_el$153.nextSibling);
	var _el$158 = _el$152.nextSibling.nextSibling;
	var [_el$159, _el$160] = getNextMarker(_el$158.nextSibling);
	insert(_el$146, createComponent(StatusGlyph, {
		status: "completed",
		class: ROW_GLYPH
	}), _el$148, _el$149);
	insert(_el$152, scope(() => {
		return icons.folder();
	}), _el$154, _el$155);
	insert(_el$151, scope(() => {
		return icons.more();
	}), _el$159, _el$160);
	const doneRow = _el$146;
	const previewStyle = () => {
		const c = THEMES[props.theme()].colors;
		const f = FONTS[props.font()];
		const bg = c.background;
		const fg = c.foreground;
		return {
			"--preview-accent": c.green,
			"--preview-font": fontStack(f),
			"--background": bg,
			"--foreground": fg,
			"--muted": `color-mix(in srgb, ${fg} 8%, ${bg})`,
			"--muted-foreground": `color-mix(in srgb, ${fg} 60%, ${bg})`,
			"--border": `color-mix(in srgb, ${fg} 14%, ${bg})`,
			"--card": `color-mix(in srgb, ${fg} 4%, ${bg})`,
			"--card-foreground": fg
		};
	};
	var _el$161 = getNextElement(_tmpl$29);
	var _el$163 = _el$161.firstChild.firstChild;
	var _el$165 = _el$163.firstChild.nextSibling;
	var [_el$166, _el$167] = getNextMarker(_el$165.nextSibling);
	var _el$168 = _el$166.nextSibling;
	var [_el$169, _el$170] = getNextMarker(_el$168.nextSibling);
	var _el$171 = _el$169.nextSibling;
	var _el$172 = _el$171.firstChild;
	var [_el$173, _el$174] = getNextMarker(_el$172.nextSibling);
	var _el$176 = _el$171.nextSibling;
	var [_el$177, _el$178] = getNextMarker(_el$176.nextSibling);
	var _el$180 = _el$163.nextSibling.nextSibling;
	var _el$182 = _el$180.firstChild.firstChild;
	var _el$183 = _el$182.firstChild;
	var [_el$184, _el$185] = getNextMarker(_el$183.nextSibling);
	var _el$186 = _el$184.nextSibling;
	var [_el$187, _el$188] = getNextMarker(_el$186.nextSibling);
	var _el$189 = _el$187.nextSibling;
	var [_el$190, _el$191] = getNextMarker(_el$189.nextSibling);
	var _el$193 = _el$182.nextSibling.firstChild;
	var _el$194 = _el$193.firstChild;
	var [_el$195, _el$196] = getNextMarker(_el$194.nextSibling);
	var _el$197 = _el$195.nextSibling;
	var [_el$198, _el$199] = getNextMarker(_el$197.nextSibling);
	var _el$200 = _el$198.nextSibling;
	var [_el$201, _el$202] = getNextMarker(_el$200.nextSibling);
	var _el$203 = _el$201.nextSibling;
	var [_el$204, _el$205] = getNextMarker(_el$203.nextSibling);
	var _el$206 = _el$204.nextSibling;
	var [_el$207, _el$208] = getNextMarker(_el$206.nextSibling);
	var _el$210 = _el$193.nextSibling.firstChild;
	var _el$211 = _el$210.firstChild;
	var [_el$212, _el$213] = getNextMarker(_el$211.nextSibling);
	var _el$214 = _el$212.nextSibling;
	var [_el$215, _el$216] = getNextMarker(_el$214.nextSibling);
	var _el$218 = _el$215.nextSibling.nextSibling;
	var _el$219 = _el$218.firstChild;
	var [_el$220, _el$221] = getNextMarker(_el$219.nextSibling);
	var _el$223 = _el$220.nextSibling.nextSibling;
	var [_el$224, _el$225] = getNextMarker(_el$223.nextSibling);
	var _el$226 = _el$218.nextSibling;
	var [_el$227, _el$228] = getNextMarker(_el$226.nextSibling);
	var _el$229 = _el$210.nextSibling;
	insert(_el$163, createComponent(BrowserTab, {
		name: "GitHub",
		mark: "#f0f0f0"
	}), _el$166, _el$167);
	insert(_el$163, createComponent(BrowserTab, {
		name: "Slack",
		mark: "#e01e5a"
	}), _el$169, _el$170);
	insert(_el$171, scope(() => {
		return TabshIcon();
	}), _el$173, _el$174);
	insert(_el$163, createComponent(BrowserTab, {
		name: "Notion",
		mark: "#fff"
	}), _el$177, _el$178);
	insert(_el$182, scope((() => {
		var _c$8 = memo(() => {
			return !!list();
		});
		return () => {
			return _c$8() ? createComponent(Ghost, { get icon() {
				return icons.rows;
			} }) : createComponent(Ghost, { get icon() {
				return icons.board;
			} });
		};
	})()), _el$184, _el$185);
	insert(_el$182, createComponent(Ghost, {
		get icon() {
			return icons.listFilter;
		},
		extra: "ml-auto"
	}), _el$187, _el$188);
	insert(_el$182, createComponent(Ghost, { get icon() {
		return icons.settings;
	} }), _el$190, _el$191);
	insert(_el$193, createComponent(PreviewColumn, {
		status: "backlog",
		name: "Backlog",
		count: "0",
		plus: true,
		get list() {
			return list();
		}
	}), _el$195, _el$196);
	insert(_el$193, createComponent(PreviewColumn, {
		status: "in_progress",
		name: "In progress",
		count: "1",
		plus: true,
		get list() {
			return list();
		},
		card: shopCard,
		row: shopRow
	}), _el$198, _el$199);
	insert(_el$193, createComponent(PreviewColumn, {
		status: "needs_input",
		name: "Needs input",
		count: "1",
		plus: false,
		get list() {
			return list();
		},
		card: claudeCard,
		row: claudeRow
	}), _el$201, _el$202);
	insert(_el$193, createComponent(PreviewColumn, {
		status: "completed",
		name: "Completed",
		count: "1",
		plus: false,
		get list() {
			return list();
		},
		row: doneRow
	}), _el$204, _el$205);
	insert(_el$193, createComponent(PreviewColumn, {
		status: "archived",
		name: "Archived",
		count: "0",
		plus: false,
		get list() {
			return list();
		}
	}), _el$207, _el$208);
	insert(_el$210, createComponent(Ghost, { get icon() {
		return icons.arrowRightToLine;
	} }), _el$212, _el$213);
	insert(_el$210, createComponent(Ghost, { get icon() {
		return icons.panel;
	} }), _el$215, _el$216);
	insert(_el$218, createComponent(StatusGlyph, { status: "completed" }), _el$220, _el$221);
	insert(_el$218, scope(() => {
		return icons.chevronDown();
	}), _el$224, _el$225);
	insert(_el$210, createComponent(Ghost, { get icon() {
		return icons.expand;
	} }), _el$227, _el$228);
	insert(_el$229, createComponent(TerminalFrame, { get frame() {
		return typedPreview();
	} }));
	effect(() => {
		return {
			e: props.selected(),
			t: readShallow(previewStyle()),
			a: readShallow(cn("flex min-h-0 min-w-0 flex-1 bg-background p-3", list() ? "flex-col gap-1 overflow-x-hidden overflow-y-auto" : "gap-3 overflow-x-auto"))
		};
	}, ({ e, t, a }, _p$) => {
		e !== _p$?.e && setAttribute(_el$180, "data-kind", e);
		style(_el$180, t, _p$?.t);
		className(_el$193, a, _p$?.a);
	});
	return _el$161;
}
function Welcome() {
	const step$ = step;
	const picked$ = pickedView;
	const providers$ = providers;
	const provider$ = provider;
	const theme$ = chosenTheme;
	const font$ = chosenFont;
	const sound$ = chosenSound;
	const screen = () => WELCOME_SCREENS[step$()];
	const selected = () => picked$() ?? chosenView();
	createEffect(() => screen().id !== "sound", (away) => {
		if (away) untrack(stopTyping);
	});
	const titleStyle = () => {
		if (screen().id !== "font") return void 0;
		const face = FONTS[font$()];
		return face ? { "font-family": fontStack(face) } : void 0;
	};
	return createComponent(Dialog, {
		get open() {
			return open();
		},
		dismissible: false,
		get children() {
			return createComponent(DialogContent, {
				id: "welcome",
				"aria-label": "Welcome",
				showCloseButton: false,
				initialFocus: "[data-welcome-next]",
				class: "inset-0 flex size-full max-w-none translate-0 items-stretch justify-center gap-0 overflow-hidden rounded-none bg-background p-0 pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-base text-foreground ring-0 sm:max-w-none data-open:zoom-in-100 data-ending-style:zoom-out-100",
				get children() {
					var _el$230 = getNextElement(_tmpl$30);
					var _el$231 = _el$230.firstChild;
					var _el$232 = _el$231.firstChild;
					var _el$233 = _el$232.nextSibling;
					var _el$234 = _el$231.nextSibling;
					var _el$236 = _el$234.nextSibling.firstChild;
					var _el$238 = _el$236.nextSibling.firstChild;
					var _el$239 = _el$238.nextSibling;
					var _el$240 = _el$239.firstChild;
					var [_el$241, _el$242] = getNextMarker(_el$240.nextSibling);
					var _el$243 = _el$241.nextSibling;
					var [_el$244, _el$245] = getNextMarker(_el$243.nextSibling);
					var _el$246 = _el$244.nextSibling;
					var [_el$247, _el$248] = getNextMarker(_el$246.nextSibling);
					var _el$249 = _el$247.nextSibling;
					var [_el$250, _el$251] = getNextMarker(_el$249.nextSibling);
					insert(_el$232, scope(() => {
						return screen().title;
					}));
					insert(_el$233, scope(() => {
						return screen().body;
					}));
					insert(_el$234, createComponent(AppPreview, {
						selected,
						theme: theme$,
						font: font$
					}));
					insert(_el$236, createComponent(Switch, {
						get fallback() {
							return getNextElement(_tmpl$31);
						},
						get children() {
							return [
								createComponent(Match, {
									get when() {
										return screen().id === "intro";
									},
									get children() {
										return createComponent(IntroMessage, {});
									}
								}),
								createComponent(Match, {
									get when() {
										return screen().id === "view";
									},
									get children() {
										return createComponent(ViewChoices, { selected });
									}
								}),
								createComponent(Match, {
									get when() {
										return screen().id === "theme";
									},
									get children() {
										return createComponent(ThemeChoices, { chosen: theme$ });
									}
								}),
								createComponent(Match, {
									get when() {
										return screen().id === "font";
									},
									get children() {
										return createComponent(FontChoices, { chosen: font$ });
									}
								}),
								createComponent(Match, {
									get when() {
										return screen().id === "sound";
									},
									get children() {
										return createComponent(SoundChoices, { chosen: sound$ });
									}
								}),
								createComponent(Match, {
									get when() {
										return screen().id === "agents";
									},
									get children() {
										return createComponent(AgentChoices, {
											names: providers$,
											chosen: provider$
										});
									}
								})
							];
						}
					}));
					insert(_el$238, createComponent(For, {
						each: WELCOME_SCREENS,
						children: (_, i) => (() => {
							var _el$253 = getNextElement(_tmpl$32);
							effect(() => step$() === i() ? "step" : void 0, (_v$) => {
								setAttribute(_el$253, "aria-current", _v$);
							});
							return _el$253;
						})()
					}));
					insert(_el$239, scope((() => {
						var _c$9 = memo(() => {
							return step$() !== 0;
						});
						return () => {
							return _c$9() ? (() => {
								var _ref$4 = listen("click", () => setStep(clampStep(step() - 1)));
								return createComponent(Button, {
									variant: "ghost",
									get disabled() {
										return busy();
									},
									ref(r$) {
										(typeof _ref$4 === "function" || Array.isArray(_ref$4)) && applyRef(_ref$4, r$);
									},
									children: "Back"
								});
							})() : void 0;
						};
					})()), _el$241, _el$242);
					insert(_el$239, scope((() => {
						var _c$10 = memo(() => {
							return !!screen().skip;
						});
						return () => {
							return _c$10() ? (() => {
								var _ref$5 = listen("click", () => {
									saveSetting("welcomeSeen", dismissWelcome().welcomeSeen);
									closeWelcome();
								});
								return createComponent(Button, {
									variant: "ghost",
									get disabled() {
										return busy();
									},
									ref(r$) {
										(typeof _ref$5 === "function" || Array.isArray(_ref$5)) && applyRef(_ref$5, r$);
									},
									children: "Skip"
								});
							})() : void 0;
						};
					})()), _el$244, _el$245);
					insert(_el$239, scope((() => {
						var _c$11 = memo(() => {
							return !!screen().setup;
						});
						return () => {
							return _c$11() ? [(() => {
								var _ref$6 = listen("click", () => {
									saveSettings(dismissWelcome());
									closeWelcome(true);
								});
								return createComponent(Button, {
									variant: "ghost",
									get disabled() {
										return busy();
									},
									ref(r$) {
										(typeof _ref$6 === "function" || Array.isArray(_ref$6)) && applyRef(_ref$6, r$);
									},
									children: "Finish without setup"
								});
							})(), (() => {
								var _ref$7 = listen("click", () => void setUpAgent());
								return createComponent(Button, {
									"data-welcome-next": "",
									get disabled() {
										return busy();
									},
									ref(r$) {
										(typeof _ref$7 === "function" || Array.isArray(_ref$7)) && applyRef(_ref$7, r$);
									},
									get children() {
										return busy() ? "Setting up…" : "Set up";
									}
								});
							})()] : void 0;
						};
					})()), _el$247, _el$248);
					insert(_el$239, scope((() => {
						var _c$12 = memo(() => {
							return !screen().setup;
						});
						return () => {
							return _c$12() ? (() => {
								var _ref$8 = listen("click", () => setStep(clampStep(step() + 1)));
								return createComponent(Button, {
									"data-welcome-next": "",
									ref(r$) {
										(typeof _ref$8 === "function" || Array.isArray(_ref$8)) && applyRef(_ref$8, r$);
									},
									children: "Continue"
								});
							})() : void 0;
						};
					})()), _el$250, _el$251);
					effect(() => {
						return {
							e: screen().id,
							t: readShallow(titleStyle())
						};
					}, ({ e, t }, _p$) => {
						e !== _p$?.e && setAttribute(_el$230, "data-screen", e);
						style(_el$232, t, _p$?.t);
					});
					return _el$230;
				}
			});
		}
	});
}
function showWelcome() {
	if (gateMode() !== null) return;
	setStep(0);
	setPickedView(null);
	setBusy(false);
	const names = current.saved.providers.map((p) => p.name);
	setProviders(names);
	setProvider(names.includes(current.saved.agentProvider) ? current.saved.agentProvider : names[0] ?? "");
	setChosenTheme(current.saved.theme);
	setChosenFont(current.saved.font);
	setChosenSound(null);
	setOpen(true);
}
export { Welcome, showWelcome };
