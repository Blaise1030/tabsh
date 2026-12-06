const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/new-card.te03jIsv.js","_astro/web.dev.Cycj7s1z.js","_astro/solid.dev.0vK90Kku.js","_astro/client.Bp2RwSXm.js","_astro/sync-signal.D-_mCEbV.js","_astro/api.CQ14844t.js","_astro/preload-helper.ClfaHOv8.js","_astro/events.Dp1GUFqR.js","_astro/dialog.BN7ooMLi.js","_astro/links.DhVNBAGc.js","_astro/sides.rBkmav1O.js","_astro/keyboard.X5ed_1sM.js","_astro/dropdown-menu.CXSGUphp.js","_astro/typeahead.Bl39W1wq.js","_astro/listen.FyvB8rK1.js","_astro/card-menu.Dagk2K11.js","_astro/dom.EYV9LJ-C.js","_astro/select.BcTcwJZD.js","_astro/press-keeps-focus.BX5OO_S7.js","_astro/announce.B_Sop5rY.js","_astro/tags-submenu.DTVOAwrO.js","_astro/listing.B5BUw87T.js","_astro/view.CfVTJxlM.js","_astro/panel.DfSUfos8.js","_astro/pointer.MFpm0yfG.js","_astro/input-group.BllBjY8S.js","_astro/textarea.C40i51yi.js"])))=>i.map(i=>d[i]);
import { E as template, T as style, _ as ref, a as applyRef, b as scope, c as delegateEvents, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, m as insert, o as claimElement, s as className, u as effect, v as render, x as setAttribute, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { J as untrack, U as getOwner, a as Show, c as createComponent, d as createMemo, m as createRoot, n as For, p as createRenderEffect } from "./solid.dev.0vK90Kku.js";
import { a as gateMode, f as adoptToken, h as MIXED_BLOCKED, i as daemonFetch, l as uploadFile, m as LOCAL_APP, n as api, o as pairWith, p as keepsTokenInAddress, r as boardEventsUrl, u as waitForDaemon } from "./client.Bp2RwSXm.js";
import { A as TermHost, At as THEMES, B as initTabGroups, D as sessionList, E as sendSize, Et as matchesKey, F as syncTerminalVisibility, H as initTabStrip, I as termSessions, J as initTabLabels, L as typeKey, M as openSession, Mt as fontStack, N as parkedMs, Nt as prefersLight, O as store, Ot as FONTS, P as setCtrlHeld, Pt as applyCard, R as TabStrip, S as onScreen$1, T as screen, U as orderTabs, W as setName, _ as isChatCard, _t as saveSetting, b as noTab, bt as terminalOptions, c as initBell, d as allTerms, dt as applySettings, f as closeSession, ft as current, g as initTermRouting, gt as onSaved, h as initTabRouting, ht as onApply, j as ctrlHeld, k as sync, l as ring, m as findTerm, mt as loadSettings, n as DrawerMoveButton, o as setEditCard, q as TagMenuHost, s as later, t as CardMenuHost, tt as Input, u as active, ut as KEYBINDINGS, v as newSession, w as savedActive, y as newTabAt, z as grouping } from "./card-menu.Dagk2K11.js";
import { Et as focusAgentSurface, It as dropOrder, Ot as isImageFile, Pt as asStatus, Tt as deliverAgentText, wt as deliverAgentImages } from "./links.DhVNBAGc.js";
import { A as startRouter, M as buttonVariants, N as cn, T as go, _ as paneShown, f as icons, h as loadedPane, j as Button, m as initFilePane, v as restoreFiles, x as rememberedFiles } from "./api.CQ14844t.js";
import { S as playChime, a as initPalette, b as width, d as drawTree, f as initExplorer, g as root, h as open, i as Palette, m as note, n as initWelcome, p as message, t as Welcome, v as toggleExplorer, x as initChime, y as treeToDraw } from "./welcome.DQMT9Hni.js";
import { a as drawerExpanded, d as setNewCard, f as shown, h as toggleDrawerExpanded, i as drawer, o as initBoard, r as FilterButton, s as layout, t as Board, u as openTerminalOnPhone } from "./view.CfVTJxlM.js";
import { d as SOUND_PACKS, f as keySound, m as playSample, p as loadPack } from "./steps.DKh19ao3.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { n as DialogContent, r as DialogTitle, t as Dialog } from "./dialog.BN7ooMLi.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { t as Textarea } from "./textarea.C40i51yi.js";
import { d as localPaths, f as shellQuote } from "./listing.B5BUw87T.js";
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
// src/app/board/notify.ts
var SAYS = {
	needs_input: "Needs your input",
	completed: "Completed"
};
var supported = () => typeof Notification !== "undefined";
var onScreen = (s) => document.hasFocus() && onScreen$1() === s && (!shown() || drawer());
function notifyStatus(s, status, note) {
	const says = SAYS[status];
	if (!says || onScreen(s)) return;
	playChime(status);
	if (!supported() || Notification.permission !== "granted") return;
	const n = new Notification(s.name(), {
		body: note ? `${says}: ${note}` : says,
		tag: `tabsh-card-${s.id}`,
		silent: true
	});
	n.onclick = () => {
		window.focus();
		go(shown() ? {
			tab: s.id,
			drawer: true
		} : { tab: s.id });
		n.close();
	};
}
function initNotify() {
	if (!supported() || Notification.permission !== "default") return;
	addEventListener("pointerdown", () => void Notification.requestPermission().catch(() => {}), { once: true });
}
// src/app/board/events.ts
function initBoardEvents() {
	const ws = new WebSocket(boardEventsUrl());
	ws.onopen = () => void sync().catch(() => {});
	ws.onmessage = (e) => {
		const ev = JSON.parse(e.data);
		if ("activity" in ev) return onActivity(ev);
		if ("created" in ev) return void openSession(ev.created);
		if ("pr" in ev) {
			const s = store.sessions.find((x) => x.id === ev.pr.session);
			if (!s) return;
			applyCard(s, {
				...s.card(),
				prUrl: ev.pr.pr_url,
				prState: ev.pr.pr_state,
				prError: null
			});
			return;
		}
		if (ev.resync) return void sync().catch(() => {});
		const s = store.sessions.find((x) => x.id === ev.id);
		if (!s) return;
		const before = s.card().status;
		const status = asStatus(ev.status);
		if (ev.source === "hook" && status !== before) {
			const items = store.sessions.map((x) => ({
				id: x.id,
				card: x.card()
			}));
			orderTabs(dropOrder(items, s.id, status, null));
		}
		applyCard(s, {
			...s.card(),
			status,
			statusAt: ev.status_at,
			note: ev.note,
			cleanupNote: ev.cleanup_note !== void 0 ? ev.cleanup_note : s.card().cleanupNote
		});
		if (ev.source === "hook" && status !== before) notifyStatus(s, status, ev.note);
	};
	ws.onclose = () => setTimeout(initBoardEvents, 1e3);
}
function onActivity(ev) {
	const s = findTerm(ev.session);
	if (!s) return;
	const effect = activityEffect({
		closed: s.closed,
		parkedMs: parkedMs(s),
		active: s === onScreen$1()
	}, ev.activity, ev.age_ms ?? 0);
	if (effect.unread) s.setUnread(true);
	if (effect.ring) ring(s);
	if (ev.title && !s.closed && !s.pinned && parkedMs(s) !== null) setName(s, ev.title);
}
// src/app/pwa/register.ts
function serviceWorkerUrl(pathname) {
	if (pathname !== "/app" && !pathname.startsWith("/app/")) return null;
	return "/app/sw.js";
}
function initPwa() {
	const url = serviceWorkerUrl(location.pathname);
	if (!url || !("serviceWorker" in navigator)) return;
	navigator.serviceWorker.register(url, { scope: "/app/" }).catch(() => {});
}
// src/app/sound/typing.ts
var MODIFIERS = /* @__PURE__ */ new Set([
	"Shift",
	"Control",
	"Alt",
	"Meta",
	"CapsLock"
]);
var held = /* @__PURE__ */ new Map();
var isShortcut = (e) => Object.keys(KEYBINDINGS).some((id) => matchesKey(e, current.saved[id]));
function initTypingSound() {
	window.addEventListener("keydown", (e) => {
		const pack = current.applied.typingSound;
		if (pack === "off" || e.repeat || MODIFIERS.has(e.key) || isShortcut(e)) return;
		const release = keySound(pack, e.key);
		if (release) held.set(e.code, release);
	}, { capture: true });
	window.addEventListener("keyup", (e) => {
		const release = held.get(e.code);
		held.delete(e.code);
		if (release) playSample(release);
	}, { capture: true });
	const preload = (s) => {
		if (SOUND_PACKS[s.typingSound]) loadPack(s.typingSound).catch(() => {});
	};
	onSaved(preload);
	onApply(preload);
}
// src/app/board/new-card-host.tsx
var dialog = () => __vitePreload(() => import("./new-card.te03jIsv.js"), __vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22]));
var View = later(() => dialog().then((m) => m.NewCard));
function withDialog(open) {
	View.ready().then(dialog).then(open, console.error);
}
function NewCard() {
	setNewCard((status) => withDialog((m) => m.openNewCard(status)));
	setEditCard((s) => withDialog((m) => m.openEditCard(s)));
	return createComponent(View, {});
}
// src/app/explorer/sidebar.tsx
var _tmpl$$4 = /* @__PURE__ */ template(`<div id=explorer-tree class="box-border min-h-0 flex-1 pt-1">`);
var _tmpl$2$4 = /* @__PURE__ */ template(`<div id=explorer-divider class="relative flex-[0_0_1px] touch-none before:absolute before:inset-y-0 before:-inset-x-[3px] before:z-6 before:cursor-col-resize before:content-[''] after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:z-6 after:h-8 after:w-1 after:-translate-1/2 after:rounded-[2px] after:bg-border after:transition-colors after:duration-150 after:content-[''] hover:after:bg-muted-foreground active:after:bg-muted-foreground max-[799px]:hidden">`);
var _tmpl$3$4 = /* @__PURE__ */ template(`<aside id=explorer aria-label=Files class="flex min-w-0 flex-[0_0_var(--explorer-width,260px)] flex-col bg-background max-[799px]:absolute max-[799px]:inset-0 max-[799px]:z-5"><p id=explorer-root class="m-0 truncate px-3 pt-2 font-semibold text-muted-foreground text-xs"></p><p id=explorer-note class="m-0 px-3 pt-1 text-muted-foreground text-xs">Too many files to list, so only folders are shown.</p><!$><!/><p id=explorer-msg class="m-0 p-3 text-[.8125rem] text-muted-foreground">`);
var DIVIDER = "relative flex-[0_0_1px] touch-none before:absolute before:inset-y-0 before:-inset-x-[3px] before:z-6 before:cursor-col-resize before:content-[''] after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:z-6 after:h-8 after:w-1 after:-translate-1/2 after:rounded-[2px] after:bg-border after:transition-colors after:duration-150 after:content-[''] hover:after:bg-muted-foreground active:after:bg-muted-foreground";
function Sidebar() {
	const shown = open;
	const dir = root;
	const folders = note;
	const msg = message;
	const px = width;
	const host = getNextElement(_tmpl$$4);
	createRenderEffect(() => ({
		treeShown: msg() === null,
		tree: treeToDraw(),
		on: shown()
	}), ({ treeShown, tree, on }) => {
		host.hidden = !treeShown;
		if (tree && treeShown && on) untrack(() => drawTree(host, tree));
	});
	return [(() => {
		var _el$2 = getNextElement(_tmpl$2$4);
		effect(() => !shown(), (_v$) => {
			setAttribute(_el$2, "hidden", _v$);
		});
		return _el$2;
	})(), (() => {
		var _el$3 = getNextElement(_tmpl$3$4);
		var _el$4 = _el$3.firstChild;
		var _el$5 = _el$4.nextSibling;
		var _el$6 = _el$5.nextSibling;
		var [_el$7, _el$8] = getNextMarker(_el$6.nextSibling);
		var _el$9 = _el$7.nextSibling;
		insert(_el$4, scope(() => {
			return dir()?.name ?? "";
		}));
		insert(_el$3, host, _el$7, _el$8);
		insert(_el$9, scope(() => {
			return msg() ?? "";
		}));
		effect(() => {
			return {
				e: !shown(),
				t: readShallow(px() === null ? "" : `--explorer-width: ${px()}px`),
				a: !dir(),
				o: dir()?.path ?? "",
				i: !folders(),
				n: !msg()
			};
		}, ({ e, t, a, o, i, n }, _p$) => {
			e !== _p$?.e && setAttribute(_el$3, "hidden", e);
			style(_el$3, t, _p$?.t);
			a !== _p$?.a && setAttribute(_el$4, "hidden", a);
			o !== _p$?.o && setAttribute(_el$4, "title", o);
			i !== _p$?.i && setAttribute(_el$5, "hidden", i);
			n !== _p$?.n && setAttribute(_el$9, "hidden", n);
		});
		return _el$3;
	})()];
}
// src/app/sessions/keybar.tsx
var _tmpl$$3 = /* @__PURE__ */ template(`<div class="keybar no-scrollbar fade-x hidden flex-none gap-1.5 overflow-x-auto px-2 py-1.5 pointer-coarse:flex [&amp;.fade-left]:[--fade-l:2.5rem] [&amp;.fade-right]:[--fade-r:2.5rem]"role=toolbar aria-label="Terminal keys"><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$2$3 = /* @__PURE__ */ template(`<input type=file multiple hidden>`);
var _tmpl$3$3 = /* @__PURE__ */ template(`<div class="flex justify-end gap-2"><!$><!/><!$><!/>`);
var KEYS = [
	[
		"esc",
		"Esc",
		"Escape"
	],
	[
		"ctrl-c",
		"^C",
		"Control C"
	],
	[
		"tab",
		"Tab",
		"Tab"
	],
	[
		"shift-tab",
		"⇧Tab",
		"Shift Tab"
	],
	[
		"space",
		"Space",
		"Space"
	],
	[
		"enter",
		"⏎",
		"Enter"
	],
	[
		"up",
		"↑",
		"Up"
	],
	[
		"down",
		"↓",
		"Down"
	],
	[
		"left",
		"←",
		"Left"
	],
	[
		"right",
		"→",
		"Right"
	],
	[
		"|",
		"|",
		"Pipe"
	],
	[
		"~",
		"~",
		"Tilde"
	],
	[
		"/",
		"/",
		"Slash"
	],
	[
		"-",
		"-",
		"Dash"
	]
];
var KEY = "h-11 min-w-11 flex-none touch-manipulation rounded-md bg-muted px-2.5 text-sm font-medium text-foreground select-none hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background [&_svg]:mx-auto [&_svg]:size-4";
var keep = (e) => e.preventDefault();
function KeyBar() {
	const [esc, ...rest] = KEYS;
	const shown = screen;
	const ctrl = ctrlHeld;
	const [pasteButton, sheet] = Paste();
	let bar;
	const pty = () => {
		const s = shown();
		return s !== null && !isChatCard(s);
	};
	const view = [(() => {
		var _el$ = getNextElement(_tmpl$$3);
		var _el$2 = _el$.firstChild;
		var [_el$3, _el$4] = getNextMarker(_el$2.nextSibling);
		var _el$5 = _el$3.nextSibling;
		var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
		var _el$8 = _el$6.nextSibling;
		var [_el$9, _el$10] = getNextMarker(_el$8.nextSibling);
		var _el$11 = _el$9.nextSibling;
		var [_el$12, _el$13] = getNextMarker(_el$11.nextSibling);
		var _el$14 = _el$12.nextSibling;
		var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
		var _ref$ = bar;
		typeof _ref$ === "function" || Array.isArray(_ref$) ? ref(() => {
			return _ref$;
		}, _el$) : bar = _el$;
		insert(_el$, createComponent(Attach, {}), _el$3, _el$4);
		insert(_el$, pasteButton, _el$6, _el$7);
		insert(_el$, scope(() => {
			return key(...esc);
		}), _el$9, _el$10);
		insert(_el$, (() => {
			var _ref$2 = listen("pointerdown", keep);
			return createComponent(Button, {
				variant: "secondary",
				class: KEY,
				"aria-label": "Control",
				get "aria-pressed"() {
					return ctrl() ? "true" : "false";
				},
				ref(r$) {
					(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && applyRef(_ref$2, r$);
				},
				onClick: () => {
					setCtrlHeld(!ctrlHeld());
				},
				children: "Ctrl"
			});
		})(), _el$12, _el$13);
		insert(_el$, scope(() => {
			return rest.map((k) => key(...k));
		}), _el$15, _el$16);
		effect(() => !pty(), (_v$) => {
			setAttribute(_el$, "hidden", _v$);
		});
		return _el$;
	})(), sheet];
	const fades = () => {
		const end = bar.scrollWidth - bar.clientWidth;
		bar.classList.toggle("fade-left", bar.scrollLeft > 1);
		bar.classList.toggle("fade-right", bar.scrollLeft < end - 1);
	};
	bar.addEventListener("scroll", fades, { passive: true });
	new ResizeObserver(fades).observe(bar);
	return view;
}
function key(id, label, name) {
	var _ref$3 = listen("pointerdown", keep);
	return createComponent(Button, {
		variant: "secondary",
		class: KEY,
		"aria-label": name,
		ref(r$) {
			(typeof _ref$3 === "function" || Array.isArray(_ref$3)) && applyRef(_ref$3, r$);
		},
		onClick: () => {
			typeKey(id);
		},
		children: label
	});
}
function Attach() {
	let picker;
	return [(() => {
		var _ref$4 = listen("pointerdown", keep);
		return createComponent(Button, {
			variant: "secondary",
			class: KEY,
			"aria-label": "Attach files",
			ref(r$) {
				(typeof _ref$4 === "function" || Array.isArray(_ref$4)) && applyRef(_ref$4, r$);
			},
			onClick: () => picker.click(),
			get children() {
				return icons.paperclip();
			}
		});
	})(), (() => {
		var _el$17 = getNextElement(_tmpl$2$3);
		_el$17.addEventListener("change", async () => {
			const files = [...picker.files ?? []];
			picker.value = "";
			const target = onScreen$1();
			if (!target || !files.length) return;
			try {
				const paths = await Promise.all(files.map(uploadFile));
				if (target.closed) return;
				target.term.paste(`${paths.map(shellQuote).join(" ")} `);
				target.term.focus();
			} catch (err) {
				console.error(err);
			}
		});
		var _ref$5 = picker;
		typeof _ref$5 === "function" || Array.isArray(_ref$5) ? ref(() => {
			return _ref$5;
		}, _el$17) : picker = _el$17;
		return _el$17;
	})()];
}
function Paste() {
	let target = null;
	let box;
	const [open, setOpen] = syncSignal(false);
	const close = () => setOpen(false);
	const closed = () => {
		box.value = "";
		target?.term.focus();
		target = null;
	};
	const deliver = (text) => {
		if (text && target && !target.closed) target.term.paste(text);
		close();
	};
	const dialog = createComponent(Dialog, {
		get open() {
			return open();
		},
		onOpenChange: (next) => setOpen(next),
		onOpenChangeComplete: (next) => {
			if (!next) closed();
		},
		get children() {
			return createComponent(DialogContent, {
				showCloseButton: false,
				initialFocus: () => box,
				finalFocus: "none",
				class: "top-auto bottom-(--keyboard,0px) left-0 w-full max-w-none translate-x-0 translate-y-0 gap-2 rounded-b-none p-3 pb-[calc(.75rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] sm:max-w-none",
				get children() {
					return [
						createComponent(DialogTitle, {
							class: "sr-only",
							children: "Paste"
						}),
						createComponent(Textarea, {
							ref(r$) {
								var _ref$6 = box;
								typeof _ref$6 === "function" || Array.isArray(_ref$6) ? applyRef(_ref$6, r$) : box = r$;
							},
							"aria-label": "Paste text",
							placeholder: "Long-press here and Paste",
							rows: 4,
							spellcheck: "false",
							autocapitalize: "off",
							autocorrect: "off",
							class: "resize-none bg-background font-mono text-base",
							onPaste: (e) => {
								const text = e.clipboardData?.getData("text/plain") ?? "";
								if (!text) return;
								e.preventDefault();
								deliver(text);
							}
						}),
						(() => {
							var _el$18 = getNextElement(_tmpl$3$3);
							var _el$19 = _el$18.firstChild;
							var [_el$20, _el$21] = getNextMarker(_el$19.nextSibling);
							var _el$22 = _el$20.nextSibling;
							var [_el$23, _el$24] = getNextMarker(_el$22.nextSibling);
							insert(_el$18, createComponent(Button, {
								variant: "ghost",
								onClick: close,
								children: "Cancel"
							}), _el$20, _el$21);
							insert(_el$18, createComponent(Button, {
								onClick: () => deliver(box.value),
								children: "Send"
							}), _el$23, _el$24);
							return _el$18;
						})()
					];
				}
			});
		}
	});
	const ask = async () => {
		const s = onScreen$1();
		if (!s) return;
		if (navigator.clipboard?.readText) try {
			const text = await navigator.clipboard.readText();
			if (text) {
				s.term.paste(text);
				s.term.focus();
				return;
			}
		} catch {}
		target = s;
		setOpen(true);
	};
	var _ref$7 = listen("pointerdown", keep);
	return [createComponent(Button, {
		variant: "secondary",
		class: KEY,
		"aria-label": "Paste",
		ref(r$) {
			(typeof _ref$7 === "function" || Array.isArray(_ref$7)) && applyRef(_ref$7, r$);
		},
		onClick: () => void ask(),
		get children() {
			return icons.clipboardPaste();
		}
	}), dialog];
}
// src/app/sessions/session-bar.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<div id=session-bar class="flex min-h-[1.625rem] items-center gap-1 border-0 bg-background px-2 shadow-none"role=tablist aria-label="Card terminals">`);
var _tmpl$2$2 = /* @__PURE__ */ template(`<span>`);
var _tmpl$3$2 = /* @__PURE__ */ template(`<div class="session-bar-row no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto"><!$><!/><!$><!/><!$><!/>`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<span class="tab-name overflow-hidden text-ellipsis">Agent`);
var _tmpl$5$1 = /* @__PURE__ */ template(`<div role=tab><span class="tab-name overflow-hidden text-ellipsis"></span><!$><!/>`);
var SIDE_TAB = [
	"flex h-6 max-w-48 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md border-0 bg-transparent px-1.5 font-normal text-[.8125rem] text-muted-foreground has-[>[data-slot=button]]:pe-0",
	"aria-selected:bg-muted aria-selected:text-foreground",
	"[&:is(.unread,.bell)]:before:size-[.4rem] [&:is(.unread,.bell)]:before:flex-none [&:is(.unread,.bell)]:before:rounded-full [&:is(.unread,.bell)]:before:bg-muted-foreground [&:is(.unread,.bell)]:before:content-[''] [&.bell]:before:bg-bell"
].join(" ");
var AGENT_HOVER = "hover:bg-transparent hover:text-muted-foreground dark:hover:bg-transparent aria-selected:hover:bg-muted aria-selected:hover:text-foreground dark:aria-selected:hover:bg-muted";
function SessionBar() {
	const card = active;
	var _el$ = getNextElement(_tmpl$$2);
	insert(_el$, createComponent(Show, {
		get when() {
			return card();
		},
		keyed: true,
		get fallback() {
			return getNextElement(_tmpl$2$2);
		},
		children: (c) => (() => {
			var _el$3 = getNextElement(_tmpl$3$2);
			var _el$4 = _el$3.firstChild;
			var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
			var _el$7 = _el$5.nextSibling;
			var [_el$8, _el$9] = getNextMarker(_el$7.nextSibling);
			var _el$10 = _el$8.nextSibling;
			var [_el$11, _el$12] = getNextMarker(_el$10.nextSibling);
			insert(_el$3, createComponent(AgentTab, { card: c }), _el$5, _el$6);
			insert(_el$3, createComponent(For, {
				get each() {
					return c.sides();
				},
				children: (side) => createComponent(SideTab, { side })
			}), _el$8, _el$9);
			insert(_el$3, createComponent(Button, {
				variant: "ghost",
				size: "icon-xs",
				class: "flex-none",
				"aria-label": "New terminal",
				title: "New terminal",
				onClick: () => void addSide(c),
				get children() {
					return icons.plus();
				}
			}), _el$11, _el$12);
			return _el$3;
		})()
	}));
	effect(() => !card(), (_v$) => {
		setAttribute(_el$, "hidden", _v$);
	});
	return _el$;
}
function AgentTab(props) {
	const card = props.card;
	const shown = () => screen() === card;
	return createComponent(Button, {
		variant: "ghost",
		get "class"() {
			return cn("side-tab", SIDE_TAB, AGENT_HOVER, {
				active: shown(),
				bell: card.bell(),
				unread: card.unread()
			});
		},
		role: "tab",
		get "aria-selected"() {
			return shown() ? "true" : "false";
		},
		onClick: () => {
			if (onScreen$1() === card) {
				if (!isChatCard(card)) card.term.focus();
			} else go({ term: null });
		},
		get children() {
			return getNextElement(_tmpl$4$1);
		}
	});
}
function SideTab(props) {
	const side = props.side;
	const shown = () => screen() === side;
	var _el$14 = getNextElement(_tmpl$5$1);
	var _el$15 = _el$14.firstChild;
	var _el$16 = _el$15.nextSibling;
	var [_el$17, _el$18] = getNextMarker(_el$16.nextSibling);
	_el$14.addEventListener("auxclick", (e) => e.button === 1 && closeSession(side));
	_el$14._$$click = () => {
		if (onScreen$1() === side) side.term.focus();
		else go({ term: side.id });
	};
	insert(_el$15, scope(() => {
		return side.name();
	}));
	insert(_el$14, (() => {
		var _ref$ = listen("click", (e) => {
			e.stopPropagation();
			closeSession(side);
		});
		return createComponent(Button, {
			variant: "ghost",
			size: "icon-xs",
			class: "size-5 shrink-0 p-0 opacity-0 focus-visible:opacity-100 [.side-tab:hover_&]:opacity-100 [.side-tab[aria-selected=true]_&]:opacity-100",
			"aria-label": "Close terminal",
			ref(r$) {
				(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
			},
			get children() {
				return icons.close();
			}
		});
	})(), _el$17, _el$18);
	effect(() => {
		return {
			e: readShallow([
				"side-tab",
				SIDE_TAB,
				{
					active: shown(),
					bell: side.bell(),
					unread: side.unread()
				}
			]),
			t: shown() ? "true" : "false"
		};
	}, ({ e, t }, _p$) => {
		className(_el$14, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$14, "aria-selected", t);
	});
	runHydrationEvents();
	return _el$14;
}
async function addSide(card) {
	const info = await api("POST", "", { parent: card.id });
	if (!info) return;
	openSession(info);
	go({ term: info.id });
}
delegateEvents(["click"]);
// src/app/ui/gate.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<h2 class="mb-4 font-semibold text-[1em] tracking-[.02em]"><span class=text-muted-foreground>#</span><!$><!/>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<pre class="rounded-[4px] bg-muted px-4 py-3 [font:inherit]"><span class=text-muted-foreground>$</span> tabsh`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<div id=gate><div data-gate=offline><!$><!/><p>Start it in a terminal. This page connects as soon as it's up.</p><!$><!/><p class=text-muted-foreground>> If your browser asks to let this site reach apps on your device, allow it.</p></div><div data-gate=safari><!$><!/><p>Safari doesn't let websites reach apps on your computer, so tabsh serves this page itself. Start it if it isn't running:</p><!$><!/><p><a id=open-local>Open tabsh</a></p><p class=text-muted-foreground>> Add it to your Dock (File → Add to Dock) to open it like an app.</p></div><div data-gate=pair><!$><!/><p>Open the link tabsh printed when it started, or paste it here.</p></div><form data-gate=pair id=pair-form class="flex gap-2"><!$><!/><!$><!/>`);
var EMPTY = "absolute inset-0 grid place-content-center gap-3 text-center text-muted-foreground";
function Heading(props) {
	var _el$ = getNextElement(_tmpl$$1);
	var _el$3 = _el$.firstChild.nextSibling;
	var [_el$4, _el$5] = getNextMarker(_el$3.nextSibling);
	insert(_el$, () => {
		return ` ${props.text}`;
	}, _el$4, _el$5);
	return _el$;
}
function Command() {
	return getNextElement(_tmpl$2$1);
}
function Gate() {
	const mode = gateMode;
	const [invalid, setInvalid] = syncSignal(false);
	let input;
	var _el$7 = getNextElement(_tmpl$3$1);
	var _el$8 = _el$7.firstChild;
	var _el$9 = _el$8.firstChild;
	var [_el$10, _el$11] = getNextMarker(_el$9.nextSibling);
	var _el$13 = _el$10.nextSibling.nextSibling;
	var [_el$14, _el$15] = getNextMarker(_el$13.nextSibling);
	var _el$17 = _el$8.nextSibling;
	var _el$18 = _el$17.firstChild;
	var [_el$19, _el$20] = getNextMarker(_el$18.nextSibling);
	var _el$22 = _el$19.nextSibling.nextSibling;
	var [_el$23, _el$24] = getNextMarker(_el$22.nextSibling);
	var _el$26 = _el$23.nextSibling.firstChild;
	var _el$27 = _el$17.nextSibling;
	var _el$28 = _el$27.firstChild;
	var [_el$29, _el$30] = getNextMarker(_el$28.nextSibling);
	var _el$32 = _el$27.nextSibling;
	var _el$33 = _el$32.firstChild;
	var [_el$34, _el$35] = getNextMarker(_el$33.nextSibling);
	var _el$36 = _el$34.nextSibling;
	var [_el$37, _el$38] = getNextMarker(_el$36.nextSibling);
	var _o$ = getOwner();
	insert(_el$8, createComponent(Heading, { text: "CAN'T REACH TABSH ON THIS COMPUTER" }), _el$10, _el$11);
	insert(_el$8, createComponent(Command, {}), _el$14, _el$15);
	insert(_el$17, createComponent(Heading, { text: "OPEN TABSH FROM YOUR COMPUTER" }), _el$19, _el$20);
	insert(_el$17, createComponent(Command, {}), _el$23, _el$24);
	setAttribute(_el$26, "href", LOCAL_APP);
	insert(_el$27, createComponent(Heading, { text: "PAIR THIS BROWSER WITH TABSH" }), _el$29, _el$30);
	_el$32.addEventListener("submit", (e) => {
		e.preventDefault();
		if (pairWith(input.value)) input.value = "";
		else setInvalid(true);
	});
	insert(_el$32, createComponent(Input, {
		ref(r$) {
			var _ref$ = input;
			typeof _ref$ === "function" || Array.isArray(_ref$) ? applyRef(_ref$, r$) : input = r$;
		},
		class: "flex-1",
		id: "pair-input",
		placeholder: "https://…/app/#token=…",
		autocomplete: "off",
		spellcheck: "false",
		"aria-label": "Pairing link or token",
		get "aria-invalid"() {
			return invalid() ? "true" : void 0;
		}
	}), _el$34, _el$35);
	insert(_el$32, createComponent(Button, {
		type: "submit",
		children: "Pair"
	}), _el$37, _el$38);
	effect(() => {
		return {
			e: readShallow(cn(EMPTY, "z-1 bg-background p-4 text-left font-['Geist_Mono',ui-monospace,Menlo,monospace] text-[14px]/[1.6] text-foreground *:w-[min(34rem,calc(100vw-2rem))] [&_:is(p,pre)]:mb-4 [&_:is(p,pre)]:text-wrap")),
			t: mode() === null,
			a: mode() !== "offline",
			o: mode() !== "safari",
			i: readShallow(buttonVariants()),
			n: mode() !== "pair",
			s: mode() !== "pair"
		};
	}, ({ e, t, a, o, i, n, s }, _p$) => {
		className(_el$7, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$7, "hidden", t);
		a !== _p$?.a && setAttribute(_el$8, "hidden", a);
		o !== _p$?.o && setAttribute(_el$17, "hidden", o);
		className(_el$26, i, _p$?.i);
		n !== _p$?.n && setAttribute(_el$27, "hidden", n);
		s !== _p$?.s && setAttribute(_el$32, "hidden", s);
		claimElement(_el$26, _o$);
	});
	return _el$7;
}
// src/app/ui/app.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$2 = /* @__PURE__ */ template(`<header><!$><!/><span class="drawer-title min-w-0 flex-1 truncate text-base font-medium"></span><!$><!/><!$><!/><!$><!/>`);
var _tmpl$3 = /* @__PURE__ */ template(`<div id=workspace class="relative flex min-h-0 flex-1 [&amp;.dragging]:cursor-col-resize [&amp;.dragging]:select-none [&amp;.dragging_iframe]:pointer-events-none"><div id=main class="flex min-w-0 flex-1 flex-col pointer-coarse:[body:has(.chat_textarea:focus)_&amp;]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))] pointer-coarse:[body:has(.term_.xterm-helper-textarea:focus)_&amp;]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))]"><!$><!/><div id=terms class="relative min-h-0 min-w-0 flex-1 overflow-hidden"><div id=empty><p>No terminals open.</p><!$><!/></div><!$><!/><!$><!/><!$><!/></div><!$><!/></div><div id=pane-divider></div><aside id=pane class="flex min-w-0 flex-[0_0_calc(var(--pane-width,.5)*100%)] flex-col bg-background focus:outline-none max-[799px]:absolute max-[799px]:inset-0 max-[799px]:z-5"tabindex=-1 aria-label=File></aside><!$><!/>`);
var _tmpl$4 = /* @__PURE__ */ template(`<div class="chat-host absolute inset-0 min-h-0 min-w-0">`);
var _tmpl$5 = /* @__PURE__ */ template(`<div id=stage><!$><!/><div id=drawer-divider></div><div id=frame><!$><!/><!$><!/>`);
var _tmpl$6 = /* @__PURE__ */ template(`<div id=drop-glow aria-hidden=true class="pointer-events-none fixed inset-1 z-100 rounded-2xl opacity-0 transition-opacity duration-200 ease-out [&amp;.active]:animate-drop-glow [&amp;.active]:opacity-100 motion-reduce:[&amp;.active]:animate-none motion-reduce:[&amp;.active]:shadow-[inset_0_0_0_2px_color-mix(in_srgb,#7dd3fc_70%,transparent),inset_0_0_40px_6px_color-mix(in_srgb,#7dd3fc_20%,transparent)]">`);
function BarButton(props) {
	return createComponent(Button, {
		variant: "ghost",
		size: "icon-sm",
		get "class"() {
			return props.class;
		},
		get "aria-label"() {
			return props.label;
		},
		get title() {
			return props.title;
		},
		get id() {
			return props.id;
		},
		get "aria-pressed"() {
			return memo(() => {
				return props.pressed === void 0;
			})() ? void 0 : props.pressed ? "true" : "false";
		},
		get "data-new-session"() {
			return props.newSession ? "" : void 0;
		},
		get onClick() {
			return props.onClick;
		},
		get children() {
			return untrack(props.icon);
		}
	});
}
function BoardIcon() {
	const shown$1 = shown;
	const board = layout;
	return memo(() => {
		return memo(() => {
			return !!(shown$1() && board() === "list");
		})() ? icons.rows() : icons.board();
	});
}
var ChatPanel = later(() => __vitePreload(() => import("./panel.DfSUfos8.js").then((m) => m.ChatPanel), __vite__mapDeps([23,1,2,9,5,4,6,7,10,3,24,18,13,19,8,11,25,26,12,17])), { onMount: true });
var BAR = "box-border flex h-[2.625rem] items-center gap-1.5 border-0 bg-background px-2 shadow-none pointer-coarse:[&_[data-size^=icon]]:size-11";
function TabBar() {
	const shown$2 = shown;
	const groups = grouping;
	const explorer = open;
	var _el$ = getNextElement(_tmpl$);
	var _el$2 = _el$.firstChild;
	var [_el$3, _el$4] = getNextMarker(_el$2.nextSibling);
	var _el$5 = _el$3.nextSibling;
	var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
	var _el$8 = _el$6.nextSibling;
	var [_el$9, _el$10] = getNextMarker(_el$8.nextSibling);
	var _el$11 = _el$9.nextSibling;
	var [_el$12, _el$13] = getNextMarker(_el$11.nextSibling);
	var _el$14 = _el$12.nextSibling;
	var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
	var _el$17 = _el$15.nextSibling;
	var [_el$18, _el$19] = getNextMarker(_el$17.nextSibling);
	var _el$20 = _el$18.nextSibling;
	var [_el$21, _el$22] = getNextMarker(_el$20.nextSibling);
	insert(_el$, createComponent(Button, {
		variant: "ghost",
		size: "icon-sm",
		"aria-label": "Board",
		title: "Board",
		id: "board-btn",
		get "aria-pressed"() {
			return shown$2() ? "true" : "false";
		},
		get children() {
			return createComponent(BoardIcon, {});
		}
	}), _el$3, _el$4);
	insert(_el$, createComponent(TabStrip, {}), _el$6, _el$7);
	insert(_el$, createComponent(BarButton, {
		get icon() {
			return icons.plus;
		},
		label: "New terminal",
		title: "New terminal",
		newSession: true
	}), _el$9, _el$10);
	insert(_el$, createComponent(BarButton, {
		get icon() {
			return icons.group;
		},
		label: "Group tabs by repo or tag",
		title: "Group tabs",
		id: "tab-group-btn",
		class: "ml-auto shrink-0 aria-pressed:bg-muted aria-pressed:text-foreground",
		get pressed() {
			return groups() !== "none";
		}
	}), _el$12, _el$13);
	insert(_el$, createComponent(FilterButton, {}), _el$15, _el$16);
	insert(_el$, createComponent(BarButton, {
		get icon() {
			return icons.explorer;
		},
		label: "Toggle file explorer",
		title: "Toggle file explorer",
		id: "explorer-btn",
		get pressed() {
			return explorer();
		}
	}), _el$18, _el$19);
	insert(_el$, createComponent(BarButton, {
		get icon() {
			return icons.settings;
		},
		class: "settings-btn",
		label: "Settings",
		id: "settings-btn"
	}), _el$21, _el$22);
	effect(() => readShallow(cn("tabbar", BAR, shown$2() && "on-board [&>:not(#board-btn,.settings-btn,#board-filter-btn,#board-view-chip,[popover])]:hidden [&>#board-btn]:mr-auto", "split:z-5 split:col-start-1 split:row-start-1 split:min-w-0 split:self-center drawer-full:hidden drawer-expanded:hidden [body:has(#gate:not([hidden]))_&]:invisible")), (_v$, _$p) => {
		className(_el$, _v$, _$p);
	});
	return _el$;
}
function DrawerBar() {
	const drawer$1 = drawer;
	const expanded = drawerExpanded;
	const tab = active;
	const explorer = open;
	const title = () => {
		const s = tab();
		return s ? s.name() : "";
	};
	var _el$23 = getNextElement(_tmpl$2);
	var _el$24 = _el$23.firstChild;
	var [_el$25, _el$26] = getNextMarker(_el$24.nextSibling);
	var _el$27 = _el$25.nextSibling;
	var _el$28 = _el$27.nextSibling;
	var [_el$29, _el$30] = getNextMarker(_el$28.nextSibling);
	var _el$31 = _el$29.nextSibling;
	var [_el$32, _el$33] = getNextMarker(_el$31.nextSibling);
	var _el$34 = _el$32.nextSibling;
	var [_el$35, _el$36] = getNextMarker(_el$34.nextSibling);
	insert(_el$23, createComponent(BarButton, {
		get icon() {
			return icons.arrowRightToLine;
		},
		label: "Close drawer",
		title: "Close drawer",
		id: "drawer-close",
		onClick: () => go({ drawer: false })
	}), _el$25, _el$26);
	insert(_el$27, scope(() => {
		return title();
	}));
	insert(_el$23, scope((() => {
		var _c$ = memo(() => {
			return !!drawer$1();
		});
		return () => {
			return _c$() ? createComponent(DrawerMoveButton, { session: tab }) : void 0;
		};
	})()), _el$29, _el$30);
	insert(_el$23, createComponent(BarButton, {
		get icon() {
			return icons.explorer;
		},
		label: "Toggle file explorer",
		title: "Toggle file explorer",
		get pressed() {
			return explorer();
		},
		onClick: toggleExplorer
	}), _el$32, _el$33);
	insert(_el$23, createComponent(BarButton, {
		get icon() {
			return memo(() => {
				return !!expanded();
			})() ? icons.collapse : icons.expand;
		},
		get label() {
			return expanded() ? "Collapse terminal" : "Expand terminal";
		},
		get title() {
			return expanded() ? "Collapse terminal" : "Expand terminal";
		},
		id: "drawer-expand",
		class: "max-[799px]:hidden",
		get pressed() {
			return expanded();
		},
		onClick: toggleDrawerExpanded
	}), _el$35, _el$36);
	effect(() => {
		return {
			e: readShallow(cn("drawer-bar", BAR)),
			t: !drawer$1()
		};
	}, ({ e, t }, _p$) => {
		className(_el$23, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$23, "hidden", t);
	});
	return _el$23;
}
function Workspace() {
	const empty = noTab;
	const pane = paneShown;
	const terms = createMemo((prev) => termSessions(prev ?? []));
	const shown = screen;
	const chatCards = createMemo(() => sessionList().filter(isChatCard));
	var _el$37 = getNextElement(_tmpl$3);
	var _el$38 = _el$37.firstChild;
	var _el$39 = _el$38.firstChild;
	var [_el$40, _el$41] = getNextMarker(_el$39.nextSibling);
	var _el$42 = _el$40.nextSibling;
	var _el$43 = _el$42.firstChild;
	var _el$45 = _el$43.firstChild.nextSibling;
	var [_el$46, _el$47] = getNextMarker(_el$45.nextSibling);
	var _el$48 = _el$43.nextSibling;
	var [_el$49, _el$50] = getNextMarker(_el$48.nextSibling);
	var _el$51 = _el$49.nextSibling;
	var [_el$52, _el$53] = getNextMarker(_el$51.nextSibling);
	var _el$54 = _el$52.nextSibling;
	var [_el$55, _el$56] = getNextMarker(_el$54.nextSibling);
	var _el$57 = _el$42.nextSibling;
	var [_el$58, _el$59] = getNextMarker(_el$57.nextSibling);
	var _el$60 = _el$38.nextSibling;
	var _el$61 = _el$60.nextSibling;
	var _el$62 = _el$61.nextSibling;
	var [_el$63, _el$64] = getNextMarker(_el$62.nextSibling);
	insert(_el$38, createComponent(SessionBar, {}), _el$40, _el$41);
	insert(_el$43, createComponent(Button, {
		"data-new-session": "",
		children: "New terminal"
	}), _el$46, _el$47);
	insert(_el$42, createComponent(Gate, {}), _el$49, _el$50);
	insert(_el$42, createComponent(For, {
		get each() {
			return terms();
		},
		children: (s) => isChatCard(s) ? null : createComponent(TermHost, { session: s })
	}), _el$52, _el$53);
	insert(_el$42, createComponent(For, {
		get each() {
			return chatCards();
		},
		children: (s) => {
			const visible = () => {
				const on = shown();
				return !!on && on.id === s.id;
			};
			var _el$65 = getNextElement(_tmpl$4);
			insert(_el$65, createComponent(ChatPanel, {
				get sessionId() {
					return s.id;
				},
				get agentCommand() {
					return s.card().agent;
				},
				get active() {
					return visible();
				}
			}));
			effect(() => !visible(), (_v$) => {
				setAttribute(_el$65, "hidden", _v$);
			});
			return _el$65;
		}
	}), _el$55, _el$56);
	insert(_el$38, createComponent(KeyBar, {}), _el$58, _el$59);
	insert(_el$37, createComponent(Sidebar, {}), _el$63, _el$64);
	effect(() => {
		return {
			e: readShallow(EMPTY),
			t: !empty(),
			a: readShallow(cn(DIVIDER, "max-[799px]:hidden")),
			o: !pane(),
			i: !pane()
		};
	}, ({ e, t, a, o, i }, _p$) => {
		className(_el$43, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$43, "hidden", t);
		className(_el$60, a, _p$?.a);
		o !== _p$?.o && setAttribute(_el$60, "hidden", o);
		i !== _p$?.i && setAttribute(_el$61, "hidden", i);
	});
	return _el$37;
}
function Stage() {
	const shown$3 = shown;
	const drawer$2 = drawer;
	const expanded = drawerExpanded;
	var _el$66 = getNextElement(_tmpl$5);
	var _el$67 = _el$66.firstChild;
	var [_el$68, _el$69] = getNextMarker(_el$67.nextSibling);
	var _el$70 = _el$68.nextSibling;
	var _el$71 = _el$70.nextSibling;
	var _el$72 = _el$71.firstChild;
	var [_el$73, _el$74] = getNextMarker(_el$72.nextSibling);
	var _el$75 = _el$73.nextSibling;
	var [_el$76, _el$77] = getNextMarker(_el$75.nextSibling);
	insert(_el$66, createComponent(Board, {}), _el$68, _el$69);
	insert(_el$71, createComponent(DrawerBar, {}), _el$73, _el$74);
	insert(_el$71, createComponent(Workspace, {}), _el$76, _el$77);
	effect(() => {
		return {
			e: readShallow(cn("flex min-h-0 flex-1 [&.dragging]:cursor-col-resize [&.dragging]:select-none [&.dragging_iframe]:pointer-events-none", expanded() && "expanded [&_#board]:hidden", "drawer-full:[&_#board]:hidden split:contents split:[&>#board]:col-start-1 split:[&>#board]:row-start-2 split:[&>#board]:min-h-0")),
			t: readShallow(cn(DIVIDER, "drawer-full:hidden drawer-expanded:hidden split:z-6 split:col-start-2 split:row-span-full split:-ml-px split:w-px split:justify-self-start")),
			a: !drawer$2(),
			o: readShallow(cn("flex min-h-0 min-w-0 flex-1 flex-col", drawer$2() && "in-drawer relative flex-[0_0_calc(var(--drawer-width,.5)*100%)] before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:z-4 before:w-24 before:bg-linear-to-r before:from-transparent before:to-background before:content-[''] before:[mask-image:linear-gradient(to_bottom,transparent,#000_4rem)] max-[799px]:basis-full [#stage:has(#board.list)_&]:before:hidden", expanded() && "flex-[1_1_100%] before:hidden", "split:z-1 split:col-start-2 split:row-span-full split:w-auto split:min-w-0 split:flex-none")),
			i: shown$3() && !drawer$2()
		};
	}, ({ e, t, a, o, i }, _p$) => {
		className(_el$66, e, _p$?.e);
		className(_el$70, t, _p$?.t);
		a !== _p$?.a && setAttribute(_el$70, "hidden", a);
		className(_el$71, o, _p$?.o);
		i !== _p$?.i && setAttribute(_el$71, "hidden", i);
	});
	return _el$66;
}
function App() {
	return [
		createComponent(Palette, {}),
		createComponent(NewCard, {}),
		createComponent(TabBar, {}),
		createComponent(Stage, {}),
		createComponent(Welcome, {}),
		createComponent(CardMenuHost, {}),
		createComponent(TagMenuHost, {}),
		getNextElement(_tmpl$6)
	];
}
// src/app/ui/divider.ts
function initDivider() {
	const ws = document.getElementById("workspace");
	const divider = document.getElementById("pane-divider");
	const pane = document.getElementById("pane");
	let frac = null;
	let startX = 0;
	let moved = false;
	let frame = 0;
	const widthAt = (x) => Math.min(.8, Math.max(.2, (pane.getBoundingClientRect().right - x) / ws.getBoundingClientRect().width));
	divider.addEventListener("pointerdown", (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		divider.setPointerCapture(e.pointerId);
		ws.classList.add("dragging");
		startX = e.clientX;
		moved = false;
		frac = widthAt(e.clientX);
	});
	divider.addEventListener("pointermove", (e) => {
		if (frac === null) return;
		if (!moved && Math.abs(e.clientX - startX) < 4) return;
		moved = true;
		frac = widthAt(e.clientX);
		ws.style.setProperty("--pane-width", String(frac));
		if (!frame) frame = requestAnimationFrame(() => {
			frame = 0;
			const shown = onScreen$1();
			if (shown) sendSize(shown);
		});
	});
	const end = (e) => {
		if (frac === null) return;
		const v = frac;
		frac = null;
		ws.classList.remove("dragging");
		if (e.type === "pointerup") saveSetting("paneWidth", moved ? v : .5);
		else applySettings(current.saved);
	};
	divider.addEventListener("pointerup", end);
	divider.addEventListener("pointercancel", end);
	divider.title = "Drag to resize, click to split equally";
	onApply((s) => ws.style.setProperty("--pane-width", String(s.paneWidth)));
}
function initDrawerDivider() {
	const stage = document.getElementById("stage");
	const divider = document.getElementById("drawer-divider");
	let frac = null;
	let startX = 0;
	let moved = false;
	const widthAt = (x) => {
		const board = document.getElementById("board");
		const frame = document.getElementById("frame");
		const left = board.getBoundingClientRect().left;
		const right = frame.getBoundingClientRect().right;
		const width = right - left;
		return Math.min(.85, Math.max(.25, width > 0 ? (right - x) / width : .5));
	};
	const setWidth = (frac) => document.documentElement.style.setProperty("--drawer-width", String(frac));
	divider.addEventListener("pointerdown", (e) => {
		if (e.button !== 0) return;
		e.preventDefault();
		divider.setPointerCapture(e.pointerId);
		stage.classList.add("dragging");
		startX = e.clientX;
		moved = false;
		frac = widthAt(e.clientX);
	});
	divider.addEventListener("pointermove", (e) => {
		if (frac === null) return;
		if (!moved && Math.abs(e.clientX - startX) < 4) return;
		moved = true;
		frac = widthAt(e.clientX);
		setWidth(frac);
	});
	const end = (e) => {
		if (frac === null) return;
		const v = frac;
		frac = null;
		stage.classList.remove("dragging");
		if (e.type === "pointerup") saveSetting("drawerWidth", moved ? v : .5);
		else applySettings(current.saved);
	};
	divider.addEventListener("pointerup", end);
	divider.addEventListener("pointercancel", end);
	divider.title = "Drag to resize, click to split equally";
	onApply((s) => setWidth(s.drawerWidth));
}
// src/app/ui/drop.ts
var isDroppable = (dt) => !!dt && (!shown() || drawer()) && !dt.types.includes("application/x-tabsh-card") && [
	"Files",
	"text/uri-list",
	"text/plain"
].some((t) => dt.types.includes(t));
async function textForFiles(files) {
	if (!files.length) return "";
	return `${(await Promise.all(files.map(uploadFile))).map(shellQuote).join(" ")} `;
}
function initDrop() {
	const glow = document.getElementById("drop-glow");
	window.addEventListener("dragenter", (e) => {
		if (isDroppable(e.dataTransfer)) glow.classList.add("active");
	});
	window.addEventListener("dragover", (e) => {
		if (!isDroppable(e.dataTransfer)) return;
		glow.classList.add("active");
		e.preventDefault();
		const allowed = e.dataTransfer.effectAllowed;
		e.dataTransfer.dropEffect = allowed === "move" || allowed === "link" ? allowed : "copy";
	});
	window.addEventListener("dragleave", (e) => {
		if (!e.relatedTarget) glow.classList.remove("active");
	});
	window.addEventListener("dragend", () => glow.classList.remove("active"));
	window.addEventListener("drop", async (e) => {
		glow.classList.remove("active");
		if (e.defaultPrevented || !isDroppable(e.dataTransfer)) return;
		e.preventDefault();
		const target = onScreen$1();
		if (!target || target.closed) return;
		const chat = isChatCard(target);
		try {
			const local = localPaths(e.dataTransfer.getData("text/uri-list") || "");
			if (local.length) deliverAgentText(chat, target.id, `${local.map(shellQuote).join(" ")} `, target.term);
			else {
				const files = [...e.dataTransfer.files];
				if (files.length) {
					if (chat) {
						const images = files.filter(isImageFile);
						const other = files.filter((f) => !isImageFile(f));
						if (images.length) deliverAgentImages(target.id, images);
						const text = await textForFiles(other);
						if (text) deliverAgentText(true, target.id, text, target.term);
					} else {
						const text = await textForFiles(files);
						if (text) deliverAgentText(false, target.id, text, target.term);
					}
				} else {
					const plain = e.dataTransfer.getData("text/plain") || "";
					if (plain) deliverAgentText(chat, target.id, plain, target.term);
				}
			}
			if (chat && onScreen$1() !== target) go({ term: null });
		} catch (err) {
			console.error(err);
		}
	});
}
// src/app/ui/keyboard.ts
function initKeyboardInset() {
	const vv = window.visualViewport;
	if (!vv) return;
	const update = () => {
		const covered = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
		document.documentElement.style.setProperty("--keyboard", `${covered}px`);
	};
	vv.addEventListener("resize", update);
	vv.addEventListener("scroll", update);
	update();
}
// src/app/main.ts
render(App, document.getElementById("app"));
var launched = adoptToken(location.hash);
if (location.hash && !keepsTokenInAddress(location.hostname)) history.replaceState(null, "", location.pathname + location.search);
if (MIXED_BLOCKED && launched) location.replace(LOCAL_APP);
initPwa();
initFilePane({
	fetch: daemonFetch,
	theme() {
		const t = THEMES[current.applied.theme];
		const c = t.colors;
		return {
			background: c.background,
			foreground: c.foreground,
			cursor: c.cursor,
			selectionBackground: c.selectionBackground,
			light: !!t.light,
			fontFamily: fontStack(FONTS[current.applied.font]),
			fontSize: current.applied.fontSize
		};
	},
	layout: () => onScreen$1() && sendSize(onScreen$1()),
	newTabAt,
	focusTerminal: () => {
		const s = onScreen$1();
		if (s) focusAgentSurface(isChatCard(s), s.id, s.term);
	},
	paste(sessionId, text) {
		const s = store.sessions.find((x) => x.id === sessionId);
		if (!s || s.closed) return "closed";
		if (isChatCard(s)) {
			deliverAgentText(true, s.id, text, s.term);
			if (onScreen$1() !== s) go({ term: null });
			return "pasted";
		}
		if (!s.term.modes.bracketedPasteMode) return "unsafe";
		s.term.paste(text);
		s.term.focus();
		return "pasted";
	}
}, () => store.active?.id ?? null);
addEventListener("beforeunload", (e) => {
	if (!loadedPane()?.hasUnsaved()) return;
	e.preventDefault();
	e.returnValue = "";
});
createRoot(() => {
	initTabRouting();
	initTermRouting();
	initBell();
	initTabStrip();
	initTabLabels();
	initTabGroups();
	initExplorer();
	initBoard();
	initNotify();
	initChime();
	initTypingSound();
	initPalette();
	initDivider();
	initDrawerDivider();
	initDrop();
	initKeyboardInset();
	onApply((s) => {
		const opts = terminalOptions(s);
		for (const { term } of allTerms()) Object.assign(term.options, opts);
		loadedPane()?.applyTheme();
		const shown = onScreen$1();
		if (shown) sendSize(shown);
	});
	prefersLight?.addEventListener("change", () => current.applied.theme === "tabsh" && applySettings(current.applied));
	for (const b of document.querySelectorAll("[data-new-session]")) b.onclick = newSession;
	let resizeTimer = 0;
	new ResizeObserver(() => {
		window.clearTimeout(resizeTimer);
		resizeTimer = window.setTimeout(() => {
			const s = onScreen$1();
			if (s) requestAnimationFrame(() => sendSize(s));
		}, 150);
	}).observe(document.getElementById("terms"));
	window.addEventListener("focus", () => {
		sync().catch(() => {});
		loadSettings().catch(() => {});
	});
	(async () => {
		const activeId = savedActive();
		applySettings(current.saved);
		await waitForDaemon();
		await loadSettings().catch(() => applySettings(current.saved));
		initWelcome();
		await sync().catch(console.error);
		initBoardEvents();
		if (!store.sessions.length) await newSession().catch(console.error);
		const tab = (store.sessions.find((s) => s.id === activeId) ?? store.sessions[0])?.id ?? null;
		await startRouter({
			tab,
			file: tab && rememberedFiles()[tab] || null,
			explorer: current.saved.explorerOpen
		});
		openTerminalOnPhone();
		syncTerminalVisibility();
		restoreFiles(store.sessions.map((s) => s.id));
	})();
});
