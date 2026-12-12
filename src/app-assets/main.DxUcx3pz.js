const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/new-card.Vz7sfbJo.js","_astro/web.dev.Cycj7s1z.js","_astro/solid.dev.0vK90Kku.js","_astro/client.Bp2RwSXm.js","_astro/sync-signal.D-_mCEbV.js","_astro/icons.DGhlbJwI.js","_astro/preload-helper.ClfaHOv8.js","_astro/events.Dp1GUFqR.js","_astro/dialog.DLcBzGwk.js","_astro/links.C0TOdko_.js","_astro/sides.rBkmav1O.js","_astro/keyboard.X5ed_1sM.js","_astro/dropdown-menu.CNGLeSOE.js","_astro/typeahead.Bl39W1wq.js","_astro/listen.FyvB8rK1.js","_astro/mic-button.0GaYyVXs.js","_astro/command.Di1Yk-ni.js","_astro/announce.B_Sop5rY.js","_astro/item.xxp92fTv.js","_astro/textarea.D5f4U3Nw.js","_astro/switch.vNB9bq3f.js","_astro/card-menu.hl3w_kRp.js","_astro/api.BppvIBa4.js","_astro/tags-submenu.BMQX6IIC.js","_astro/listing.B5BUw87T.js","_astro/view.CneLj6oI.js","_astro/kbd.BcJhTCHq.js","_astro/panel.BT3Pnn9w.js","_astro/pointer.MFpm0yfG.js","_astro/segmented-control.lByqEbB0.js","_astro/markdown.Bk_YW8oH.js","_astro/rolldown-runtime.nwr4M8im.js","_astro/ccount.Dkq8ZATN.js"])))=>i.map(i=>d[i]);
import { E as template, a as applyRef, b as scope, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, m as insert, o as claimElement, s as className, u as effect, v as render, x as setAttribute } from "./web.dev.Cycj7s1z.js";
import { J as untrack, U as getOwner, c as createComponent, d as createMemo, m as createRoot, n as For } from "./solid.dev.0vK90Kku.js";
import { a as gateMode, f as adoptToken, h as MIXED_BLOCKED, i as daemonFetch, l as uploadFile, m as LOCAL_APP, o as pairWith, p as keepsTokenInAddress, r as boardEventsUrl, u as waitForDaemon } from "./client.Bp2RwSXm.js";
import { $ as TabStrip, Bt as prefersLight, C as looked, Ct as saveSetting, Dt as PANEL_WIDTH, E as noTab, Et as terminalOptions, F as sessionList, Ft as FONTS, H as store, K as openSession, Lt as THEMES, Mt as keyLabel, N as savedActive, Nt as matchesKey, O as onScreen$1, P as sendSize, S as isOnScreen, St as onSaved, T as newTabAt, U as sync, Vt as applyCard, W as TermHost, X as syncTerminalVisibility, Z as termSessions, _t as applySettings, b as initTabRouting, bt as loadSettings, et as grouping, f as initBell, gt as KEYBINDINGS, h as allTerms, it as orderTabs, l as setEditCard, lt as TagMenuHost, m as active, mt as Input, n as DrawerMoveButton, nn as activityEffect, ot as setName, p as ring, q as parkedMs, rt as initTabStrip, t as CardMenuHost, tt as initTabGroups, u as later, ut as initTabLabels, v as findTerm, vt as current, w as newSession, x as isChatCard, xt as onApply, y as focusedTerm, zt as fontStack } from "./card-menu.hl3w_kRp.js";
import { P as prsOf, S as asStatus, T as dropOrder, f as deliverAgentImages, g as isImageFile, m as focusAgentSurface, n as initVoice, p as deliverAgentText, r as cardDelivery } from "./mic-button.0GaYyVXs.js";
import { C as startRouter, E as cn, T as buttonVariants, _ as go, l as initFilePane, n as icons, u as loadedPane, w as Button } from "./icons.DGhlbJwI.js";
import { C as initExplorer, T as playChime, _ as initPalette, a as PanelButton, c as initPanel, g as Palette, h as DIVIDER, i as Panel, l as openPrTab, m as KeyBar, n as initWelcome, p as lastFileOf, s as coversAgent, t as Welcome, u as restorePanel, w as initChime } from "./welcome.C7Ur_20a.js";
import { _ as RowHovercardHost, a as drawer, c as layout, d as openTerminalOnPhone, g as toggleDrawerExpanded, i as closeDrawer, m as shown, o as drawerExpanded, p as setNewCard, r as FilterButton, s as initBoard, t as Board, v as setOpenPrTab } from "./view.CneLj6oI.js";
import { d as SOUND_PACKS, f as keySound, m as playSample, p as loadPack } from "./steps.COG1mOoM.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { d as isMac } from "./api.BppvIBa4.js";
import { d as localPaths, f as shellQuote } from "./listing.B5BUw87T.js";
// src/app/board/notify.ts
var SAYS = {
	needs_input: "Needs your input",
	completed: "Completed"
};
var supported = () => typeof Notification !== "undefined";
var onScreen = (s) => looked(s) && (!shown() || drawer());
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
				prs: prsOf({
					...ev.pr,
					branch: s.card().branch
				}),
				prError: null
			});
			return;
		}
		if (ev.resync) return void sync().catch(() => {});
		const s = store.sessions.find((x) => x.id === ev.id);
		if (!s) return;
		const before = s.card().status;
		const status = asStatus(ev.status);
		const moved = ev.source === "hook" && status !== before;
		applyCard(s, {
			...s.card(),
			status,
			statusAt: ev.status_at,
			note: ev.note,
			cleanupNote: ev.cleanup_note !== void 0 ? ev.cleanup_note : s.card().cleanupNote
		}, moved ? {
			animate: true,
			also: () => {
				const items = store.sessions.map((x) => ({
					id: x.id,
					card: x.card()
				}));
				orderTabs(dropOrder(items, s.id, status, null));
			}
		} : void 0);
		if (moved) notifyStatus(s, status, ev.note);
	};
	ws.onclose = () => setTimeout(initBoardEvents, 1e3);
}
function onActivity(ev) {
	const s = findTerm(ev.session);
	if (!s) return;
	const target = {
		closed: s.closed,
		parkedMs: parkedMs(s),
		active: isOnScreen(s)
	};
	const effect = activityEffect(target, ev.activity, ev.age_ms ?? 0);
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
var dialog = () => __vitePreload(() => import("./new-card.Vz7sfbJo.js"), __vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26]));
var View = later(() => dialog().then((m) => m.NewCard));
function withDialog(open) {
	View.ready().then(dialog).then(open, console.error);
}
function NewCard() {
	setNewCard((status) => withDialog((m) => m.openNewCard(status)));
	setEditCard((s) => withDialog((m) => m.openEditCard(s)));
	return createComponent(View, {});
}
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
var _tmpl$3 = /* @__PURE__ */ template(`<div id=workspace class="relative flex min-h-0 flex-1 max-[799px]:flex-col [&amp;.dragging]:cursor-col-resize [&amp;.dragging]:select-none [&amp;.dragging_iframe]:pointer-events-none"><div id=agent-col><!$><!/><div id=main class="flex min-h-0 min-w-0 flex-1 flex-col pointer-coarse:[body:has(.chat_textarea:focus)_&amp;]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))] pointer-coarse:[body:has(.term_.xterm-helper-textarea:focus)_&amp;]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))]"><div id=terms class="relative min-h-0 min-w-0 flex-1 overflow-hidden"><div id=empty><p>No terminals open.</p><!$><!/></div><!$><!/><!$><!/><!$><!/></div><!$><!/></div></div><!$><!/>`);
var _tmpl$4 = /* @__PURE__ */ template(`<div class="chat-host absolute inset-0 min-h-0 min-w-0">`);
var _tmpl$5 = /* @__PURE__ */ template(`<div id=stage><!$><!/><div id=drawer-divider></div><div id=frame>`);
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
			return !!(shown$1() && board() !== "columns");
		})() ? icons.rows() : icons.board();
	});
}
var ChatPanel = later(() => __vitePreload(() => import("./panel.BT3Pnn9w.js").then((m) => m.ChatPanel), __vite__mapDeps([27,1,2,15,4,5,6,7,9,10,3,28,18,16,13,17,19,8,11,14,29,20,22,30,31,32])), { onMount: true });
var BAR = "box-border flex h-[2.625rem] items-center gap-1.5 border-0 bg-background px-2 shadow-none pointer-coarse:[&_[data-size^=icon]]:size-11";
function TabBar() {
	const shown$2 = shown;
	const groups = grouping;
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
	insert(_el$, createComponent(PanelButton, {}), _el$18, _el$19);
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
		onClick: closeDrawer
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
	insert(_el$23, createComponent(PanelButton, {}), _el$32, _el$33);
	insert(_el$23, createComponent(BarButton, {
		get icon() {
			return memo(() => {
				return !!expanded();
			})() ? icons.shrink : icons.expand;
		},
		get label() {
			return expanded() ? "Collapse terminal" : "Expand terminal";
		},
		get title() {
			return expanded() ? "Collapse terminal" : "Expand terminal";
		},
		id: "drawer-expand",
		class: "max-[799px]:hidden aria-pressed:bg-muted",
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
	const covers = coversAgent;
	const terms = createMemo((prev) => termSessions(prev ?? []));
	const chatCards = createMemo(() => sessionList().filter(isChatCard));
	var _el$37 = getNextElement(_tmpl$3);
	var _el$38 = _el$37.firstChild;
	var _el$39 = _el$38.firstChild;
	var [_el$40, _el$41] = getNextMarker(_el$39.nextSibling);
	var _el$42 = _el$40.nextSibling;
	var _el$43 = _el$42.firstChild;
	var _el$44 = _el$43.firstChild;
	var _el$46 = _el$44.firstChild.nextSibling;
	var [_el$47, _el$48] = getNextMarker(_el$46.nextSibling);
	var _el$49 = _el$44.nextSibling;
	var [_el$50, _el$51] = getNextMarker(_el$49.nextSibling);
	var _el$52 = _el$50.nextSibling;
	var [_el$53, _el$54] = getNextMarker(_el$52.nextSibling);
	var _el$55 = _el$53.nextSibling;
	var [_el$56, _el$57] = getNextMarker(_el$55.nextSibling);
	var _el$58 = _el$43.nextSibling;
	var [_el$59, _el$60] = getNextMarker(_el$58.nextSibling);
	var _el$61 = _el$38.nextSibling;
	var [_el$62, _el$63] = getNextMarker(_el$61.nextSibling);
	insert(_el$38, createComponent(DrawerBar, {}), _el$40, _el$41);
	insert(_el$44, createComponent(Button, {
		"data-new-session": "",
		children: "New terminal"
	}), _el$47, _el$48);
	insert(_el$43, createComponent(Gate, {}), _el$50, _el$51);
	insert(_el$43, createComponent(For, {
		get each() {
			return terms();
		},
		children: (s) => isChatCard(s) || s.parent ? null : createComponent(TermHost, { session: s })
	}), _el$53, _el$54);
	insert(_el$43, createComponent(For, {
		get each() {
			return chatCards();
		},
		children: (s) => {
			const visible = () => active()?.id === s.id;
			var _el$64 = getNextElement(_tmpl$4);
			insert(_el$64, createComponent(ChatPanel, {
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
				setAttribute(_el$64, "hidden", _v$);
			});
			return _el$64;
		}
	}), _el$56, _el$57);
	insert(_el$42, createComponent(KeyBar, { under: "agent" }), _el$59, _el$60);
	insert(_el$37, createComponent(Panel, {}), _el$62, _el$63);
	effect(() => {
		return {
			e: readShallow(cn("flex min-h-0 min-w-0 flex-1 flex-col [#workspace:has(#panel:not([hidden]))>&]:min-[800px]:min-w-80", covers() && "flex-none")),
			t: covers(),
			a: readShallow(EMPTY),
			o: !empty()
		};
	}, ({ e, t, a, o }, _p$) => {
		className(_el$38, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$42, "hidden", t);
		className(_el$44, a, _p$?.a);
		o !== _p$?.o && setAttribute(_el$44, "hidden", o);
	});
	return _el$37;
}
function Stage() {
	const shown$3 = shown;
	const drawer$2 = drawer;
	const expanded = drawerExpanded;
	var _el$65 = getNextElement(_tmpl$5);
	var _el$66 = _el$65.firstChild;
	var [_el$67, _el$68] = getNextMarker(_el$66.nextSibling);
	var _el$69 = _el$67.nextSibling;
	var _el$70 = _el$69.nextSibling;
	insert(_el$65, createComponent(Board, {}), _el$67, _el$68);
	insert(_el$70, createComponent(Workspace, {}));
	effect(() => {
		return {
			e: readShallow(cn("flex min-h-0 flex-1 [&.dragging]:cursor-col-resize [&.dragging]:select-none [&.dragging_iframe]:pointer-events-none", expanded() && "expanded [&_#board]:hidden", "drawer-full:[&_#board]:hidden split:contents split:[&>#board]:col-start-1 split:[&>#board]:row-start-2 split:[&>#board]:min-h-0")),
			t: readShallow(cn(DIVIDER, "drawer-full:hidden drawer-expanded:hidden split:z-6 split:col-start-2 split:row-span-full split:-ml-px split:w-px split:justify-self-start")),
			a: !drawer$2(),
			o: readShallow(cn("flex min-h-0 min-w-0 flex-1 flex-col", drawer$2() && "in-drawer relative flex-[0_0_calc(var(--drawer-width,.5)*100%)] before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:z-4 before:w-24 before:bg-linear-to-r before:from-transparent before:to-background before:content-[''] before:[mask-image:linear-gradient(to_bottom,transparent,#000_4rem)] max-[799px]:basis-full [#stage:has(#board.list)_&]:before:hidden [#stage:has(#board.focus)_&]:before:hidden", expanded() && "flex-[1_1_100%] before:hidden", "split:z-1 split:col-start-2 split:row-span-full split:w-auto split:min-w-0 split:flex-none")),
			i: shown$3() && !drawer$2()
		};
	}, ({ e, t, a, o, i }, _p$) => {
		className(_el$65, e, _p$?.e);
		className(_el$69, t, _p$?.t);
		a !== _p$?.a && setAttribute(_el$69, "hidden", a);
		className(_el$70, o, _p$?.o);
		i !== _p$?.i && setAttribute(_el$70, "hidden", i);
	});
	return _el$65;
}
function App() {
	return [
		createComponent(Palette, {}),
		createComponent(NewCard, {}),
		createComponent(TabBar, {}),
		createComponent(Stage, {}),
		createComponent(Welcome, {}),
		createComponent(CardMenuHost, {}),
		createComponent(RowHovercardHost, {}),
		createComponent(TagMenuHost, {}),
		getNextElement(_tmpl$6)
	];
}
// src/app/ui/divider.ts
function initPanelDivider() {
	const ws = document.getElementById("workspace");
	const divider = document.getElementById("panel-divider");
	const panel = document.getElementById("panel");
	let frac = null;
	let startX = 0;
	let moved = false;
	let frame = 0;
	const widthAt = (x) => Math.min(PANEL_WIDTH.max, Math.max(PANEL_WIDTH.min, (panel.getBoundingClientRect().right - x) / ws.getBoundingClientRect().width));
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
		ws.style.setProperty("--panel-width", String(frac));
		if (!frame) frame = requestAnimationFrame(() => {
			frame = 0;
			for (const shown of onScreen$1()) sendSize(shown);
		});
	});
	const end = (e) => {
		if (frac === null) return;
		const v = frac;
		frac = null;
		ws.classList.remove("dragging");
		if (e.type === "pointerup" && moved) saveSetting("panelWidth", v);
		else applySettings(current.saved);
	};
	divider.addEventListener("pointerup", end);
	divider.addEventListener("pointercancel", end);
	onApply((s) => ws.style.setProperty("--panel-width", String(s.panelWidth)));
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
		const target = focusedTerm();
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
	newTabAt,
	focusTerminal: () => {
		const s = store.active;
		if (s) focusAgentSurface(isChatCard(s), s.id, s.term);
	},
	paste(sessionId, text) {
		const s = store.sessions.find((x) => x.id === sessionId);
		if (!s || s.closed) return "closed";
		if (isChatCard(s)) {
			deliverAgentText(true, s.id, text, s.term);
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
	initPanel();
	setOpenPrTab(openPrTab);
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
	initPanelDivider();
	initDrawerDivider();
	initDrop();
	initKeyboardInset();
	onApply((s) => {
		const opts = terminalOptions(s);
		for (const { term } of allTerms()) Object.assign(term.options, opts);
		loadedPane()?.applyTheme();
		for (const shown of onScreen$1()) sendSize(shown);
	});
	prefersLight?.addEventListener("change", () => current.applied.theme === "tabsh" && applySettings(current.applied));
	for (const b of document.querySelectorAll("[data-new-session]")) b.onclick = newSession;
	let resizeTimer = 0;
	const resized = new ResizeObserver(() => {
		window.clearTimeout(resizeTimer);
		resizeTimer = window.setTimeout(() => {
			for (const s of onScreen$1()) requestAnimationFrame(() => sendSize(s));
		}, 150);
	});
	resized.observe(document.getElementById("terms"));
	resized.observe(document.getElementById("panel-body"));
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
			file: lastFileOf(tab)
		});
		openTerminalOnPhone();
		syncTerminalVisibility();
		if (store.sessions.length) restorePanel();
	})();
});
initVoice({
	deliver: cardDelivery({
		find(cardId) {
			const s = findTerm(cardId);
			return s && !s.closed ? {
				chat: isChatCard(s),
				term: s.term
			} : void 0;
		},
		send: deliverAgentText
	}),
	shortcut: {
		combo: () => current.saved.keyVoice,
		matches: matchesKey,
		target: () => focusedTerm()?.id ?? null,
		label: () => keyLabel(current.saved.keyVoice, isMac)
	}
});
