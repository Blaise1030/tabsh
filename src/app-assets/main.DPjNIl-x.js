const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/new-card.mWl31E35.js","_astro/web.dev.CAipSST6.js","_astro/solid.dev.0vK90Kku.js","_astro/switch.CstuQmWv.js","_astro/sync-signal.D-_mCEbV.js","_astro/client.xvWkeTBF.js","_astro/mic-button.DtENptzq.js","_astro/icons.BdpmmxFN.js","_astro/preload-helper.ClfaHOv8.js","_astro/events.Dp1GUFqR.js","_astro/links.B9ZCdFKU.js","_astro/sides.rBkmav1O.js","_astro/command.BGZSIqT4.js","_astro/typeahead.Bl39W1wq.js","_astro/announce.B_Sop5rY.js","_astro/item.DhPrhSB0.js","_astro/textarea.Cf8Ytsbr.js","_astro/dialog.DL8MwLfP.js","_astro/keyboard.X5ed_1sM.js","_astro/dropdown-menu.BBteAC3g.js","_astro/listen.FyvB8rK1.js","_astro/card-menu.yengjMcu.js","_astro/api.BppvIBa4.js","_astro/kbd.Bva3uNBf.js","_astro/tags-submenu.DXrW_EKN.js","_astro/listing.B5BUw87T.js","_astro/view.Cw6D_xa6.js","_astro/panel.CyAmJc9L.js","_astro/pointer.MFpm0yfG.js","_astro/segmented-control.Bm_oi1PC.js","_astro/markdown.Ch7__fop.js","_astro/rolldown-runtime.nwr4M8im.js","_astro/ccount.Dkq8ZATN.js"])))=>i.map(i=>d[i]);
import { D as template, S as setAttribute, _ as readShallow, a as addEvent, b as runHydrationEvents, c as className, d as effect, f as getNextElement, g as memo, h as insert, l as delegateEvents, o as applyRef, p as getNextMarker, s as claimElement, x as scope, y as render } from "./web.dev.CAipSST6.js";
import { A as onCleanup, J as untrack, O as merge, U as getOwner, a as Show, c as createComponent, d as createMemo, m as createRoot, n as For } from "./solid.dev.0vK90Kku.js";
import { _ as MIXED_BLOCKED, a as gateMode, f as adoptToken, g as DAEMON, h as localAppUrl, i as daemonFetch, l as uploadFile, m as keepsTokenInAddress, o as pairWith, p as getToken, r as boardEventsUrl, u as waitForDaemon } from "./client.xvWkeTBF.js";
import { $ as termSessions, C as looked, Ct as onApply, D as noTab, E as newTabAt, F as sendSize, Ft as matchesKey, G as sync, Ht as prefersLight, I as sessionList, J as openSession, K as TermHost, Lt as FONTS, Ot as terminalOptions, P as savedActive, Pt as keyLabel, Q as syncTerminalVisibility, S as isOnScreen, St as loadSettings, T as newSession, Tt as saveSetting, U as store, Ut as applyCard, Vt as fontStack, Y as parkedMs, at as initTabStrip, b as initTabRouting, bt as current, ct as setName, dt as TagMenuHost, f as initBell, ft as initTabLabels, gt as Input, h as allTerms, in as activityEffect, k as onScreen$1, kt as PANEL_WIDTH, l as setEditCard, m as active, n as DrawerMoveButton, nt as grouping, ot as orderTabs, p as ring, rt as initTabGroups, t as CardMenuHost, tt as TabStrip, u as later, v as findTerm, vt as KEYBINDINGS, w as mode, wt as onSaved, x as isChatCard, y as focusedTerm, yt as applySettings, zt as THEMES } from "./card-menu.yengjMcu.js";
import { B as since, F as prsOf, S as asStatus, T as dropOrder, Y as STATUS_NAMES, f as deliverAgentImages, g as isImageFile, j as inScope, m as focusAgentSurface, n as initVoice, p as deliverAgentText, r as cardDelivery } from "./mic-button.DtENptzq.js";
import { C as startRouter, E as cn, T as buttonVariants, _ as go, l as initFilePane, n as icons, u as loadedPane, w as Button } from "./icons.BdpmmxFN.js";
import { $ as initExplorer, A as readDocument, B as approveVersion, C as approveGate, D as gateKey, E as envelope, F as snapshots, G as newestSnapshot, H as changedSince, I as SLICE_NAMES, J as pollState, K as nextPoll, L as SLICE_STATES, M as repoFilter, N as setRepoFilter, O as initFactory, P as shownVersions, Q as waitingCount, R as approveOffer, T as closeFactory, U as factoryCards, V as buildAllLanes, W as laneId, X as readState, Y as railOrder, Z as repoGroups, _ as initPalette, a as PanelButton, c as initPanel, et as initChime, g as Palette, h as DIVIDER, i as Panel, j as receivedAt, k as openFactory, l as openPrTab, m as KeyBar, n as initWelcome, p as lastFileOf, q as otherCards, s as coversAgent, t as Welcome, tt as playChime, u as restorePanel, w as approveNotes, z as approveQuestion } from "./welcome.CxAG7Z2f.js";
import { C as setOpenPrTab, S as RowHovercardHost, a as ProjectBadge, c as closeDrawer, d as initBoard, f as layout, g as openTerminalOnPhone, i as PR_MARK, l as drawer, m as now, o as STATUS_TEXT, r as FilterButton, s as StatusGlyph, t as Board, u as drawerExpanded, v as setNewCard, x as toggleDrawerExpanded, y as shown } from "./view.Cw6D_xa6.js";
import { d as SOUND_PACKS, f as keySound, m as playSample, p as loadPack } from "./steps.COG1mOoM.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { c as CollapsibleContent, l as CollapsibleTrigger, s as Collapsible } from "./item.DhPrhSB0.js";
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
		if (!inScope(ev, mode())) return;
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
var dialog = () => __vitePreload(() => import("./new-card.mWl31E35.js"), __vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26]));
var View = later(() => dialog().then((m) => m.NewCard));
function withDialog(open) {
	View.ready().then(dialog).then(open, console.error);
}
function NewCard() {
	setNewCard((status) => withDialog((m) => m.openNewCard(status)));
	setEditCard((s) => withDialog((m) => m.openEditCard(s)));
	return createComponent(View, {});
}
// src/app/factory/view.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<span class="factory-edge-line h-px flex-1 bg-current">`);
var _tmpl$2$2 = /* @__PURE__ */ template(`<li aria-hidden=true>`);
var _tmpl$3$2 = /* @__PURE__ */ template(`<div aria-hidden=true>`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<div class="card-head flex min-w-0 items-center gap-2 text-[.75rem] text-muted-foreground"><!$><!/><span class="card-project min-w-0 flex-1 truncate"></span><span class="card-status flex shrink-0 items-center gap-1.5"><!$><!/><span class=card-status-name></span><!$><!/>`);
var _tmpl$5$1 = /* @__PURE__ */ template(`<span class="factory-node-label card-title line-clamp-2 wrap-anywhere data-[state=current]:font-medium">`);
var _tmpl$6$1 = /* @__PURE__ */ template(`<span class="card-since tabular-nums">`);
var _tmpl$7 = /* @__PURE__ */ template(`<span class="card-meta min-w-0 truncate text-[.75rem] text-muted-foreground">`);
var _tmpl$8 = /* @__PURE__ */ template(`<span class="mt-auto flex justify-end text-[.75rem]"><span data-state=open><!$><!/>#<!$><!/>`);
var _tmpl$9 = /* @__PURE__ */ template(`<button type=button>`);
var _tmpl$10 = /* @__PURE__ */ template(`<div>`);
var _tmpl$11 = /* @__PURE__ */ template(`<div class="card-head flex min-w-0 items-center gap-2 text-[.75rem] text-muted-foreground"><span class="card-status flex min-w-0 flex-1 items-center gap-1.5"><!$><!/><span class="factory-slice-state card-status-name">`);
var _tmpl$12 = /* @__PURE__ */ template(`<span class="card-title line-clamp-2 wrap-anywhere">#<!$><!/> <!$><!/>`);
var _tmpl$13 = /* @__PURE__ */ template(`<span class="mt-auto flex justify-end text-[.75rem]"><a data-state=open target=_blank rel="noopener noreferrer"><!$><!/>#<!$><!/>`);
var _tmpl$14 = /* @__PURE__ */ template(`<li class=factory-slice>`);
var _tmpl$15 = /* @__PURE__ */ template(`<nav id=factory-rail aria-label="Needs you first"class="sticky top-0 left-0 z-10 max-h-full w-56 shrink-0 self-start overflow-y-auto rounded-lg bg-secondary p-1 text-secondary-foreground shadow-md">`);
var _tmpl$16 = /* @__PURE__ */ template(`<span class="flex-1 text-left">Needs you first`);
var _tmpl$17 = /* @__PURE__ */ template(`<span class=tabular-nums>`);
var _tmpl$18 = /* @__PURE__ */ template(`<ul class="flex flex-col gap-0.5 pt-0.5">`);
var _tmpl$19 = /* @__PURE__ */ template(`<p class="px-2 py-1 text-[.75rem] text-muted-foreground">Nothing here.`);
var _tmpl$20 = /* @__PURE__ */ template(`<li><button type=button><span class="block truncate font-medium">#<!$><!/> <!$><!/></span><span class="block truncate text-[.75rem] leading-4 text-muted-foreground"><!$><!/> · <span class=factory-rail-repo></span></span></button> `);
var _tmpl$21 = /* @__PURE__ */ template(`<div class="factory-gate flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$22 = /* @__PURE__ */ template(`<span>document not on this machine`);
var _tmpl$23 = /* @__PURE__ */ template(`<span>worktree is behind the PR`);
var _tmpl$24 = /* @__PURE__ */ template(`<span role=status>approved: next stage starts within a minute`);
var _tmpl$25 = /* @__PURE__ */ template(`<span role=status>`);
var _tmpl$26 = /* @__PURE__ */ template(`<span role=status>changed since the gate opened: re-read before approving`);
var _tmpl$27 = /* @__PURE__ */ template(`<article class="factory-lane flex items-center"><div><div class="card-head flex min-w-0 items-center gap-2 text-[.75rem] text-muted-foreground"><!$><!/><span class="card-project min-w-0 flex-1 truncate"></span><span class="card-status flex shrink-0 items-center gap-1.5"><!$><!/><span class=card-status-name></span><span class="card-since tabular-nums"></span></span></div><h3 class="card-title line-clamp-2 wrap-anywhere font-medium">#<!$><!/> <!$><!/></h3><span data-kind=status></span><!$><!/><!$><!/><div class="mt-auto flex min-w-0 items-end gap-2"><!$><!/><!$><!/></div></div><!$><!/><ol class="factory-stages flex items-center"aria-label=Stages></ol><!$><!/>`);
var _tmpl$28 = /* @__PURE__ */ template(`<ul class="factory-counts flex flex-wrap gap-x-2 text-[.75rem] text-muted-foreground"aria-label=Slices>`);
var _tmpl$29 = /* @__PURE__ */ template(`<li><span class=tabular-nums></span> <!$><!/>`);
var _tmpl$30 = /* @__PURE__ */ template(`<ul class="flex min-w-0 flex-1 flex-wrap gap-1"aria-label=Cards>`);
var _tmpl$31 = /* @__PURE__ */ template(`<li><button type=button>`);
var _tmpl$32 = /* @__PURE__ */ template(`<a data-state=open target=_blank rel="noopener noreferrer"><!$><!/>#<!$><!/>`);
var _tmpl$33 = /* @__PURE__ */ template(`<li>`);
var _tmpl$34 = /* @__PURE__ */ template(`<section class="factory-build flex flex-col gap-2"aria-label=Build><h4 class="factory-build-stage text-[.75rem] font-medium text-muted-foreground"></h4><ul class="flex flex-col gap-2"aria-label="Slices fanned out">`);
var _tmpl$35 = /* @__PURE__ */ template(`<p id=factory-countdown class="ml-auto text-[.75rem] text-muted-foreground tabular-nums data-[state=overdue]:text-destructive">`);
var _tmpl$36 = /* @__PURE__ */ template(`<p id=factory-polled class="text-xs text-muted-foreground">`);
var _tmpl$37 = /* @__PURE__ */ template(`<fieldset id=factory-repo-filter aria-label=Repo class="m-0 flex min-w-0 flex-wrap items-center gap-1 border-0 p-0"><!$><!/><!$><!/>`);
var _tmpl$38 = /* @__PURE__ */ template(`<h2 class="factory-repo-header flex min-w-0 items-center gap-2 text-[.8125rem] font-medium"><!$><!/><span class="min-w-0 truncate"></span><span class="factory-repo-polled text-[.75rem] font-normal text-muted-foreground data-[state=stale]:text-destructive">`);
var _tmpl$39 = /* @__PURE__ */ template(`<section id=factory aria-label=Factory class="flex min-h-0 min-w-0 flex-1 flex-col drawer-full:hidden drawer-expanded:hidden split:col-start-1 split:row-start-2"><header class="flex items-baseline gap-3 px-4 py-2"><h1 class="text-sm font-medium">Factory</h1><!$><!/><!$><!/><!$><!/></header><div id=factory-canvas class="mx-2 mb-2 flex min-h-0 flex-1 gap-3 overflow-auto rounded-lg bg-white p-3 dark:bg-black [background-attachment:local] [background-image:radial-gradient(color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1px)] [background-size:18px_18px]"><!$><!/><div id=factory-lanes class="flex min-w-max flex-1 flex-col gap-6 py-1"><!$><!/><!$><!/>`);
var _tmpl$40 = /* @__PURE__ */ template(`<p class="text-sm text-muted-foreground">No feature issues are open.`);
var _tmpl$41 = /* @__PURE__ */ template(`<section class="factory-repo flex flex-col gap-3"><!$><!/><!$><!/>`);
var _tmpl$42 = /* @__PURE__ */ template(`<section aria-label="Other cards"class="flex flex-col gap-1.5"><h2 class="text-[.6875rem] font-medium text-muted-foreground">Other cards</h2><ul class="flex flex-wrap gap-1">`);
var cards = createMemo(() => factoryCards(sessionList().map((s) => ({
	id: s.id,
	name: s.name(),
	status: s.card().status,
	statusAt: s.card().statusAt,
	factoryStage: s.card().factoryStage,
	factoryIssue: s.card().factoryIssue,
	factoryRepo: s.card().factoryRepo
}))));
/** The cards the factory's cards made with `tabsh new`: they serve no issue, so no lane holds them. */
var others = createMemo(() => otherCards(sessionList().map((s) => ({
	id: s.id,
	name: s.name(),
	status: s.card().status,
	statusAt: s.card().statusAt,
	factoryRepo: s.card().factoryRepo,
	factoryIssue: s.card().factoryIssue
}))));
/** The server's clock when it answered: stale is judged by it, not this page's. */
var serverNow = () => envelope()?.now ?? 0;
/** One group for each repo the daemon holds a snapshot of, narrowed by the top bar's filter. */
var groups = createMemo(() => repoGroups(snapshots(), cards(), serverNow(), repoFilter()));
/** What the rail lists: the lanes of the repos shown. */
var lanes = createMemo(() => groups().flatMap((g) => g.lanes));
/** What the toggle beside the board counts: the gates and cards waiting on you, in every repo. */
var factoryWaiting = createMemo(() => waitingCount(buildAllLanes(snapshots(), [])));
/** The top bar's poll state follows the newest snapshot: one stopped factory marks only its own repo. */
var poll = createMemo(() => pollState(newestSnapshot(snapshots()), serverNow()));
var WAITING = {
	you: "Waits on you",
	"a card": "Waits on a card",
	"a slice": "Waits on a slice",
	blocked: "Blocked"
};
var HOVER = "hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]";
var FOCUS = "outline-none focus-visible:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] focus-visible:inset-ring-1 focus-visible:inset-ring-ring";
var NODE = "factory-node flex w-56 shrink-0 flex-col gap-1.5 rounded-lg bg-card px-3 py-2.5 text-card-foreground shadow-sm data-[state=current]:inset-ring-1 data-[state=current]:inset-ring-ring data-[state=todo]:text-muted-foreground";
var NODE_GLYPH = {
	done: "completed",
	todo: "backlog"
};
var HOVER_NODE = "cursor-pointer hover:bg-accent";
function Edge(props) {
	const inner = [getNextElement(_tmpl$$2), memo(() => {
		return icons.chevronRight();
	})];
	const cls = cn("flex w-8 shrink-0 items-center self-center text-muted-foreground data-[state=todo]:text-muted-foreground/40 [&_svg]:-ml-2 [&_svg]:size-3.5", props.class);
	return props.as === "li" ? (() => {
		var _el$2 = getNextElement(_tmpl$2$2);
		insert(_el$2, inner);
		effect(() => {
			return {
				e: readShallow(cls),
				t: props.state
			};
		}, ({ e, t }, _p$) => {
			className(_el$2, e, _p$?.e);
			t !== _p$?.t && setAttribute(_el$2, "data-state", t);
		});
		return _el$2;
	})() : (() => {
		var _el$3 = getNextElement(_tmpl$3$2);
		insert(_el$3, inner);
		effect(() => {
			return {
				e: readShallow(cls),
				t: props.state
			};
		}, ({ e, t }, _p$) => {
			className(_el$3, e, _p$?.e);
			t !== _p$?.t && setAttribute(_el$3, "data-state", t);
		});
		return _el$3;
	})();
}
var open = (id) => go({
	tab: id,
	drawer: true
});
function NodeBody(props) {
	const n = props.node;
	const status = n.state === "current" ? props.status : NODE_GLYPH[n.state];
	const body = [
		(() => {
			var _el$4 = getNextElement(_tmpl$4$1);
			var _el$5 = _el$4.firstChild;
			var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
			var _el$8 = _el$6.nextSibling;
			var _el$9 = _el$8.nextSibling;
			var _el$10 = _el$9.firstChild;
			var [_el$11, _el$12] = getNextMarker(_el$10.nextSibling);
			var _el$13 = _el$11.nextSibling;
			var _el$14 = _el$13.nextSibling;
			var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
			insert(_el$4, createComponent(ProjectBadge, { get name() {
				return props.repo;
			} }), _el$6, _el$7);
			insert(_el$8, scope(() => {
				return props.repo;
			}));
			insert(_el$9, createComponent(StatusGlyph, { status }), _el$11, _el$12);
			insert(_el$13, scope(() => {
				return STATUS_NAMES[status];
			}));
			insert(_el$9, createComponent(Show, {
				get when() {
					return n.cardAt;
				},
				children: (t) => (() => {
					var _el$18 = getNextElement(_tmpl$6$1);
					insert(_el$18, scope(() => {
						return since(t(), now());
					}));
					return _el$18;
				})()
			}), _el$15, _el$16);
			return _el$4;
		})(),
		(() => {
			var _el$17 = getNextElement(_tmpl$5$1);
			insert(_el$17, scope(() => {
				return n.label;
			}));
			effect(() => n.state, (_v$) => {
				setAttribute(_el$17, "data-state", _v$);
			});
			return _el$17;
		})(),
		createComponent(Show, {
			get when() {
				return n.cardName;
			},
			children: (name) => (() => {
				var _el$19 = getNextElement(_tmpl$7);
				insert(_el$19, scope(() => {
					return name();
				}));
				return _el$19;
			})()
		}),
		createComponent(Show, {
			get when() {
				return props.pr;
			},
			children: (num) => (() => {
				var _el$20 = getNextElement(_tmpl$8);
				var _el$21 = _el$20.firstChild;
				var _el$22 = _el$21.firstChild;
				var [_el$23, _el$24] = getNextMarker(_el$22.nextSibling);
				var _el$26 = _el$23.nextSibling.nextSibling;
				var [_el$27, _el$28] = getNextMarker(_el$26.nextSibling);
				insert(_el$21, scope(() => {
					return icons.gitPullRequest();
				}), _el$23, _el$24);
				insert(_el$21, scope(() => {
					return num();
				}), _el$27, _el$28);
				effect(() => readShallow(PR_MARK), (_v$, _$p) => {
					className(_el$21, _v$, _$p);
				});
				return _el$20;
			})()
		})
	];
	return props.as === "button" ? (() => {
		var _el$29 = getNextElement(_tmpl$9);
		addEvent(_el$29, "click", props.onClick, true);
		insert(_el$29, body);
		effect(() => {
			return {
				e: readShallow(props.class),
				t: n.state,
				a: n.gate ? "" : void 0
			};
		}, ({ e, t, a }, _p$) => {
			className(_el$29, e, _p$?.e);
			t !== _p$?.t && setAttribute(_el$29, "data-state", t);
			a !== _p$?.a && setAttribute(_el$29, "data-gate", a);
		});
		runHydrationEvents();
		return _el$29;
	})() : (() => {
		var _el$30 = getNextElement(_tmpl$10);
		insert(_el$30, body);
		effect(() => {
			return {
				e: readShallow(props.class),
				t: n.state,
				a: n.gate ? "" : void 0
			};
		}, ({ e, t, a }, _p$) => {
			className(_el$30, e, _p$?.e);
			t !== _p$?.t && setAttribute(_el$30, "data-state", t);
			a !== _p$?.a && setAttribute(_el$30, "data-gate", a);
		});
		return _el$30;
	})();
}
var SLICE_GLYPH = {
	merged: "completed",
	in_review: "in_progress",
	building: "in_progress",
	ready: "backlog",
	waiting: "backlog",
	blocked: "backlog"
};
function SliceNode(props) {
	const x = () => props.slice;
	const body = [
		(() => {
			var _el$31 = getNextElement(_tmpl$11);
			var _el$32 = _el$31.firstChild;
			var _el$33 = _el$32.firstChild;
			var [_el$34, _el$35] = getNextMarker(_el$33.nextSibling);
			var _el$36 = _el$34.nextSibling;
			insert(_el$32, createComponent(StatusGlyph, { get status() {
				return SLICE_GLYPH[x().state];
			} }), _el$34, _el$35);
			insert(_el$36, scope(() => {
				return SLICE_NAMES[x().state];
			}));
			return _el$31;
		})(),
		(() => {
			var _el$37 = getNextElement(_tmpl$12);
			var _el$39 = _el$37.firstChild.nextSibling;
			var [_el$40, _el$41] = getNextMarker(_el$39.nextSibling);
			var _el$43 = _el$40.nextSibling.nextSibling;
			var [_el$44, _el$45] = getNextMarker(_el$43.nextSibling);
			insert(_el$37, scope(() => {
				return x().issue;
			}), _el$40, _el$41);
			insert(_el$37, scope(() => {
				return x().title;
			}), _el$44, _el$45);
			effect(() => `#${x().issue} ${x().title}`, (_v$) => {
				setAttribute(_el$37, "title", _v$);
			});
			return _el$37;
		})(),
		createComponent(Show, {
			get when() {
				return memo(() => {
					return !!x().pr;
				})() ? x().prNumber : x().pr;
			},
			children: (num) => (() => {
				var _el$46 = getNextElement(_tmpl$13);
				var _el$47 = _el$46.firstChild;
				var _el$48 = _el$47.firstChild;
				var [_el$49, _el$50] = getNextMarker(_el$48.nextSibling);
				var _el$52 = _el$49.nextSibling.nextSibling;
				var [_el$53, _el$54] = getNextMarker(_el$52.nextSibling);
				var _o$ = getOwner();
				_el$47._$$click = (e) => e.stopPropagation();
				insert(_el$47, scope(() => {
					return icons.gitPullRequest();
				}), _el$49, _el$50);
				insert(_el$47, scope(() => {
					return num();
				}), _el$53, _el$54);
				effect(() => {
					return {
						e: readShallow(cn(PR_MARK, "hover:underline")),
						t: x().pr ?? void 0
					};
				}, ({ e, t }, _p$) => {
					className(_el$47, e, _p$?.e);
					t !== _p$?.t && setAttribute(_el$47, "href", t);
					claimElement(_el$47, _o$);
				});
				runHydrationEvents();
				return _el$46;
			})()
		})
	];
	var _el$55 = getNextElement(_tmpl$14);
	insert(_el$55, createComponent(Show, {
		get when() {
			return x().cardId;
		},
		get fallback() {
			var _el$56 = getNextElement(_tmpl$10);
			insert(_el$56, body);
			effect(() => readShallow(cn(NODE, "factory-slice-node")), (_v$, _$p) => {
				className(_el$56, _v$, _$p);
			});
			return _el$56;
		},
		children: (id) => (() => {
			var _el$57 = getNextElement(_tmpl$10);
			_el$57._$$click = () => open(id());
			insert(_el$57, body);
			effect(() => readShallow(cn(NODE, "factory-slice-node", HOVER_NODE)), (_v$, _$p) => {
				className(_el$57, _v$, _$p);
			});
			runHydrationEvents();
			return _el$57;
		})()
	}));
	effect(() => {
		return {
			e: x().state,
			t: x().issue
		};
	}, ({ e, t }, _p$) => {
		e !== _p$?.e && setAttribute(_el$55, "data-state", e);
		t !== _p$?.t && setAttribute(_el$55, "data-issue", t);
	});
	return _el$55;
}
function Rail() {
	const ordered = createMemo(() => railOrder(lanes()));
	var _el$58 = getNextElement(_tmpl$15);
	insert(_el$58, createComponent(Collapsible, {
		defaultOpen: true,
		get children() {
			return [createComponent(CollapsibleTrigger, { render: (trigger) => createComponent(Button, merge(trigger, {
				variant: "ghost",
				class: "h-auto w-full cursor-pointer justify-start gap-2 rounded-md px-2 py-1 text-[.75rem] font-medium text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)] aria-expanded:bg-transparent [&>svg:first-child]:size-3.5 [&>svg:first-child]:transition-transform aria-[expanded=false]:[&>svg:first-child]:-rotate-90",
				get children() {
					return [
						memo(() => {
							return icons.chevronDown();
						}),
						getNextElement(_tmpl$16),
						(() => {
							var _el$60 = getNextElement(_tmpl$17);
							insert(_el$60, scope(() => {
								return ordered().length;
							}));
							return _el$60;
						})()
					];
				}
			})) }), createComponent(CollapsibleContent, { get children() {
				return memo(() => {
					return memo(() => {
						return !!ordered().length;
					})() ? (() => {
						var _el$61 = getNextElement(_tmpl$18);
						insert(_el$61, createComponent(For, {
							get each() {
								return ordered();
							},
							children: (lane) => (() => {
								var _el$63 = getNextElement(_tmpl$20);
								var _el$64 = _el$63.firstChild;
								var _el$65 = _el$64.firstChild;
								var _el$67 = _el$65.firstChild.nextSibling;
								var [_el$68, _el$69] = getNextMarker(_el$67.nextSibling);
								var _el$71 = _el$68.nextSibling.nextSibling;
								var [_el$72, _el$73] = getNextMarker(_el$71.nextSibling);
								var _el$74 = _el$65.nextSibling;
								var _el$75 = _el$74.firstChild;
								var [_el$76, _el$77] = getNextMarker(_el$75.nextSibling);
								var _el$79 = _el$76.nextSibling.nextSibling;
								_el$64._$$click = () => document.getElementById(laneId(lane.repo, lane.issue))?.scrollIntoView();
								insert(_el$65, scope(() => {
									return lane.issue;
								}), _el$68, _el$69);
								insert(_el$65, scope(() => {
									return lane.title;
								}), _el$72, _el$73);
								insert(_el$74, scope(() => {
									return WAITING[lane.waitingOn] ?? lane.waitingOn;
								}), _el$76, _el$77);
								insert(_el$79, scope(() => {
									return lane.repo;
								}));
								effect(() => {
									return {
										e: readShallow(cn("factory-rail-row w-full rounded-md px-2 py-1 text-left text-[.8125rem] leading-5", HOVER, FOCUS)),
										t: lane.issue,
										a: lane.repo,
										o: lane.waitingOn
									};
								}, ({ e, t, a, o }, _p$) => {
									className(_el$64, e, _p$?.e);
									t !== _p$?.t && setAttribute(_el$64, "data-issue", t);
									a !== _p$?.a && setAttribute(_el$64, "data-repo", a);
									o !== _p$?.o && setAttribute(_el$64, "data-waiting", o);
								});
								runHydrationEvents();
								return _el$63;
							})()
						}));
						return _el$61;
					})() : getNextElement(_tmpl$19);
				});
			} })];
		}
	}));
	return _el$58;
}
function GateRead(props) {
	const gate = () => props.lane.gate;
	const read = createMemo(() => {
		const g = gate();
		return g ? readState(g) : null;
	});
	const key = () => gateKey(props.lane.repo, props.lane.issue, gate()?.stage ?? "");
	const changed = () => changedSince(shownVersions()[key()], gate());
	const noun = () => gate()?.stage ?? "document";
	const note = "min-w-0 text-[.75rem] text-muted-foreground";
	return createComponent(Show, {
		get when() {
			return gate();
		},
		children: (g) => (() => {
			var _el$80 = getNextElement(_tmpl$21);
			var _el$81 = _el$80.firstChild;
			var [_el$82, _el$83] = getNextMarker(_el$81.nextSibling);
			var _el$84 = _el$82.nextSibling;
			var [_el$85, _el$86] = getNextMarker(_el$84.nextSibling);
			var _el$87 = _el$85.nextSibling;
			var [_el$88, _el$89] = getNextMarker(_el$87.nextSibling);
			var _el$90 = _el$88.nextSibling;
			var [_el$91, _el$92] = getNextMarker(_el$90.nextSibling);
			var _el$93 = _el$91.nextSibling;
			var [_el$94, _el$95] = getNextMarker(_el$93.nextSibling);
			var _el$96 = _el$94.nextSibling;
			var [_el$97, _el$98] = getNextMarker(_el$96.nextSibling);
			var _el$99 = _el$97.nextSibling;
			var [_el$100, _el$101] = getNextMarker(_el$99.nextSibling);
			insert(_el$80, scope((() => {
				var _c$ = memo(() => {
					return !!(read()?.kind === "read" || read()?.kind === "missing");
				});
				return () => {
					return _c$() ? createComponent(Button, {
						type: "button",
						size: "xs",
						variant: "secondary",
						class: "factory-read cursor-pointer",
						get disabled() {
							return read()?.kind !== "read";
						},
						onClick: (e) => {
							e.stopPropagation();
							const r = read();
							if (r?.kind === "read") readDocument(key(), g().version, r);
						},
						get children() {
							return ["Read ", memo(() => {
								return noun();
							})];
						}
					}) : void 0;
				};
			})()), _el$82, _el$83);
			insert(_el$80, scope((() => {
				var _c$2 = memo(() => {
					return read()?.kind === "missing";
				});
				return () => {
					return _c$2() ? (() => {
						var _el$102 = getNextElement(_tmpl$22);
						effect(() => readShallow(cn(note, "factory-read-note")), (_v$, _$p) => {
							className(_el$102, _v$, _$p);
						});
						return _el$102;
					})() : void 0;
				};
			})()), _el$85, _el$86);
			insert(_el$80, scope((() => {
				var _c$3 = memo(() => {
					return read()?.kind === "behind";
				});
				return () => {
					return _c$3() ? (() => {
						var _el$103 = getNextElement(_tmpl$23);
						effect(() => readShallow(cn(note, "factory-read-note")), (_v$, _$p) => {
							className(_el$103, _v$, _$p);
						});
						return _el$103;
					})() : void 0;
				};
			})()), _el$88, _el$89);
			insert(_el$80, scope((() => {
				var _c$4 = memo(() => {
					return approveOffer(g()) === "ready";
				});
				return () => {
					return _c$4() ? createComponent(Button, {
						type: "button",
						size: "xs",
						class: "factory-approve cursor-pointer",
						onClick: (e) => {
							e.stopPropagation();
							if (!confirm(approveQuestion(g(), props.lane.issue))) return;
							approveGate(key(), props.lane.repo, props.lane.issue, approveVersion(shownVersions()[key()], g()));
						},
						get children() {
							return ["Approve ", memo(() => {
								return noun();
							})];
						}
					}) : void 0;
				};
			})()), _el$91, _el$92);
			insert(_el$80, scope((() => {
				var _c$5 = memo(() => {
					return approveOffer(g()) === "approved";
				});
				return () => {
					return _c$5() ? (() => {
						var _el$104 = getNextElement(_tmpl$24);
						effect(() => readShallow(cn(note, "factory-approved")), (_v$, _$p) => {
							className(_el$104, _v$, _$p);
						});
						return _el$104;
					})() : void 0;
				};
			})()), _el$94, _el$95);
			insert(_el$80, createComponent(Show, {
				get when() {
					return memo(() => {
						return approveOffer(g()) === "ready";
					})() && approveNotes()[key()];
				},
				children: (msg) => (() => {
					var _el$105 = getNextElement(_tmpl$25);
					insert(_el$105, scope(() => {
						return msg();
					}));
					effect(() => readShallow(cn(note, "factory-approve-note")), (_v$, _$p) => {
						className(_el$105, _v$, _$p);
					});
					return _el$105;
				})()
			}), _el$97, _el$98);
			insert(_el$80, scope((() => {
				var _c$6 = memo(() => {
					return !!changed();
				});
				return () => {
					return _c$6() ? (() => {
						var _el$106 = getNextElement(_tmpl$26);
						effect(() => readShallow(cn(note, "factory-changed text-destructive")), (_v$, _$p) => {
							className(_el$106, _v$, _$p);
						});
						return _el$106;
					})() : void 0;
				};
			})()), _el$100, _el$101);
			effect(() => read()?.kind, (_v$) => {
				setAttribute(_el$80, "data-read", _v$);
			});
			return _el$80;
		})()
	});
}
function LaneView(props) {
	const lane = () => props.lane;
	const first = () => lane().nodes[0]?.state ?? "todo";
	const pr = (n) => n.gate && n.state === "current" ? lane().prNumber : null;
	var _el$107 = getNextElement(_tmpl$27);
	var _el$108 = _el$107.firstChild;
	var _el$109 = _el$108.firstChild;
	var _el$110 = _el$109.firstChild;
	var [_el$111, _el$112] = getNextMarker(_el$110.nextSibling);
	var _el$113 = _el$111.nextSibling;
	var _el$114 = _el$113.nextSibling;
	var _el$115 = _el$114.firstChild;
	var [_el$116, _el$117] = getNextMarker(_el$115.nextSibling);
	var _el$118 = _el$116.nextSibling;
	var _el$119 = _el$118.nextSibling;
	var _el$120 = _el$109.nextSibling;
	var _el$122 = _el$120.firstChild.nextSibling;
	var [_el$123, _el$124] = getNextMarker(_el$122.nextSibling);
	var _el$126 = _el$123.nextSibling.nextSibling;
	var [_el$127, _el$128] = getNextMarker(_el$126.nextSibling);
	var _el$129 = _el$120.nextSibling;
	var _el$130 = _el$129.nextSibling;
	var [_el$131, _el$132] = getNextMarker(_el$130.nextSibling);
	var _el$133 = _el$131.nextSibling;
	var [_el$134, _el$135] = getNextMarker(_el$133.nextSibling);
	var _el$136 = _el$134.nextSibling;
	var _el$137 = _el$136.firstChild;
	var [_el$138, _el$139] = getNextMarker(_el$137.nextSibling);
	var _el$140 = _el$138.nextSibling;
	var [_el$141, _el$142] = getNextMarker(_el$140.nextSibling);
	var _el$143 = _el$108.nextSibling;
	var [_el$144, _el$145] = getNextMarker(_el$143.nextSibling);
	var _el$146 = _el$144.nextSibling;
	var _el$147 = _el$146.nextSibling;
	var [_el$148, _el$149] = getNextMarker(_el$147.nextSibling);
	_el$108._$$click = () => {
		const id = lane().openId;
		if (id) open(id);
	};
	insert(_el$109, createComponent(ProjectBadge, { get name() {
		return lane().repo;
	} }), _el$111, _el$112);
	insert(_el$113, scope(() => {
		return lane().repo;
	}));
	insert(_el$114, createComponent(StatusGlyph, { get status() {
		return lane().status;
	} }), _el$116, _el$117);
	insert(_el$118, scope(() => {
		return STATUS_NAMES[lane().status];
	}));
	insert(_el$119, scope(() => {
		return since(lane().updatedAt, now());
	}));
	insert(_el$120, scope(() => {
		return lane().issue;
	}), _el$123, _el$124);
	insert(_el$120, scope(() => {
		return lane().title;
	}), _el$127, _el$128);
	insert(_el$129, scope(() => {
		return WAITING[lane().waitingOn] ?? lane().waitingOn;
	}));
	insert(_el$108, createComponent(GateRead, { get lane() {
		return lane();
	} }), _el$131, _el$132);
	insert(_el$108, scope((() => {
		var _c$7 = memo(() => {
			return !!lane().buildStage;
		});
		return () => {
			return _c$7() ? (() => {
				var _el$150 = getNextElement(_tmpl$28);
				insert(_el$150, createComponent(For, {
					each: SLICE_STATES,
					children: (s) => (() => {
						var _el$151 = getNextElement(_tmpl$29);
						var _el$152 = _el$151.firstChild;
						var _el$154 = _el$152.nextSibling.nextSibling;
						var [_el$155, _el$156] = getNextMarker(_el$154.nextSibling);
						setAttribute(_el$151, "data-state", s);
						insert(_el$152, scope(() => {
							return lane().counts[s];
						}));
						insert(_el$151, scope(() => {
							return SLICE_NAMES[s];
						}), _el$155, _el$156);
						return _el$151;
					})()
				}));
				return _el$150;
			})() : void 0;
		};
	})()), _el$134, _el$135);
	insert(_el$136, scope((() => {
		var _c$8 = memo(() => {
			return !!lane().cards.length;
		});
		return () => {
			return _c$8() ? (() => {
				var _el$157 = getNextElement(_tmpl$30);
				insert(_el$157, createComponent(For, {
					get each() {
						return lane().cards;
					},
					children: (c) => (() => {
						var _el$158 = getNextElement(_tmpl$31);
						var _el$159 = _el$158.firstChild;
						_el$159._$$click = (e) => {
							e.stopPropagation();
							open(c.id);
						};
						insert(_el$159, scope(() => {
							return c.name;
						}));
						effect(() => {
							return {
								e: readShallow(cn("factory-card rounded-sm bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] px-1.5 py-0.5 text-[.6875rem] text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)] hover:text-foreground", FOCUS)),
								t: c.status
							};
						}, ({ e, t }, _p$) => {
							className(_el$159, e, _p$?.e);
							t !== _p$?.t && setAttribute(_el$159, "data-status", t);
						});
						runHydrationEvents();
						return _el$158;
					})()
				}));
				return _el$157;
			})() : void 0;
		};
	})()), _el$138, _el$139);
	insert(_el$136, createComponent(Show, {
		get when() {
			return memo(() => {
				return !!lane().pr;
			})() ? lane().prNumber : lane().pr;
		},
		children: (n) => (() => {
			var _el$160 = getNextElement(_tmpl$32);
			var _el$161 = _el$160.firstChild;
			var [_el$162, _el$163] = getNextMarker(_el$161.nextSibling);
			var _el$165 = _el$162.nextSibling.nextSibling;
			var [_el$166, _el$167] = getNextMarker(_el$165.nextSibling);
			var _o$2 = getOwner();
			_el$160._$$click = (e) => e.stopPropagation();
			insert(_el$160, scope(() => {
				return icons.gitPullRequest();
			}), _el$162, _el$163);
			insert(_el$160, scope(() => {
				return n();
			}), _el$166, _el$167);
			effect(() => {
				return {
					e: readShallow(cn(PR_MARK, "ml-auto text-[.75rem] hover:underline")),
					t: lane().pr ?? void 0
				};
			}, ({ e, t }, _p$) => {
				className(_el$160, e, _p$?.e);
				t !== _p$?.t && setAttribute(_el$160, "href", t);
				claimElement(_el$160, _o$2);
			});
			runHydrationEvents();
			return _el$160;
		})()
	}), _el$141, _el$142);
	insert(_el$107, createComponent(Edge, {
		class: "factory-link",
		get state() {
			return first();
		}
	}), _el$144, _el$145);
	insert(_el$146, createComponent(For, {
		get each() {
			return lane().nodes;
		},
		children: (n, i) => [memo(() => {
			return memo(() => {
				return i() > 0;
			})() ? createComponent(Edge, {
				as: "li",
				class: "factory-arrow",
				get state() {
					return n.state;
				}
			}) : void 0;
		}), (() => {
			var _el$168 = getNextElement(_tmpl$33);
			insert(_el$168, createComponent(Show, {
				get when() {
					return n.cardId;
				},
				get fallback() {
					return createComponent(NodeBody, {
						node: n,
						get status() {
							return lane().status;
						},
						get repo() {
							return lane().repo;
						},
						get pr() {
							return pr(n);
						},
						class: NODE
					});
				},
				children: (id) => createComponent(NodeBody, {
					node: n,
					get status() {
						return lane().status;
					},
					get repo() {
						return lane().repo;
					},
					get pr() {
						return pr(n);
					},
					as: "button",
					get "class"() {
						return cn(NODE, "text-left", HOVER_NODE, FOCUS);
					},
					onClick: (e) => {
						e.stopPropagation();
						open(id());
					}
				})
			}));
			return _el$168;
		})()]
	}));
	insert(_el$107, createComponent(Show, {
		get when() {
			return lane().buildStage;
		},
		children: (stage) => [createComponent(Edge, {
			class: "factory-link",
			state: "current"
		}), (() => {
			var _el$169 = getNextElement(_tmpl$34);
			var _el$170 = _el$169.firstChild;
			var _el$171 = _el$170.nextSibling;
			insert(_el$170, scope(() => {
				return stage();
			}));
			insert(_el$171, createComponent(For, {
				get each() {
					return lane().slices;
				},
				children: (x) => createComponent(SliceNode, { slice: x })
			}));
			effect(() => stage(), (_v$) => {
				setAttribute(_el$169, "data-stage", _v$);
			});
			return _el$169;
		})()]
	}), _el$148, _el$149);
	effect(() => {
		return {
			e: laneId(lane().repo, lane().issue),
			t: lane().repo,
			a: lane().issue,
			o: lane().stage,
			i: lane().waitingOn,
			n: readShallow(cn("factory-feature flex w-72 shrink-0 flex-col gap-1.5 rounded-lg bg-card px-3 py-2.5 text-card-foreground shadow-sm", lane().openId && HOVER_NODE)),
			s: `#${lane().issue} ${lane().title}`,
			h: readShallow(cn("row-line2-text factory-waiting min-w-0 truncate text-[.75rem]", STATUS_TEXT)),
			r: lane().status
		};
	}, ({ e, t, a, o, i, n, s, h, r }, _p$) => {
		e !== _p$?.e && setAttribute(_el$107, "id", e);
		t !== _p$?.t && setAttribute(_el$107, "data-repo", t);
		a !== _p$?.a && setAttribute(_el$107, "data-issue", a);
		o !== _p$?.o && setAttribute(_el$107, "data-stage", o);
		i !== _p$?.i && setAttribute(_el$107, "data-waiting", i);
		className(_el$108, n, _p$?.n);
		s !== _p$?.s && setAttribute(_el$120, "title", s);
		className(_el$129, h, _p$?.h);
		r !== _p$?.r && setAttribute(_el$129, "data-status", r);
	});
	runHydrationEvents();
	return _el$107;
}
var [tick, setTick] = syncSignal(Date.now());
function Countdown() {
	const timer = setInterval(() => setTick(Date.now()), 1e3);
	onCleanup(() => clearInterval(timer));
	const next = createMemo(() => {
		const env = envelope();
		return nextPoll(newestSnapshot(snapshots()), (env?.now ?? 0) + Math.max(0, tick() - receivedAt()));
	});
	return memo(() => {
		return memo(() => {
			return !!next();
		})() ? (() => {
			var _el$172 = getNextElement(_tmpl$35);
			insert(_el$172, (() => {
				var _c$9 = memo(() => {
					return next().kind === "counting";
				});
				return () => {
					return _c$9() ? `Next poll in ${next().secs}s` : `Poll overdue ${next().secs}s`;
				};
			})());
			effect(() => next().kind, (_v$) => {
				setAttribute(_el$172, "data-state", _v$);
			});
			return _el$172;
		})() : void 0;
	});
}
var polledText = (p) => {
	if (p.kind === "none") return "No factory has run yet.";
	const when = new Date(p.polledAt).toLocaleTimeString();
	return p.kind === "stale" ? `last polled ${when} (stale: the factory may have stopped)` : `last polled ${when}`;
};
function PolledLine() {
	var _el$173 = getNextElement(_tmpl$36);
	insert(_el$173, scope(() => {
		return polledText(poll());
	}));
	effect(() => poll().kind, (_v$) => {
		setAttribute(_el$173, "data-state", _v$);
	});
	return _el$173;
}
function RepoFilter() {
	const repos = createMemo(() => snapshots().map((s) => s.repo).sort((a, b) => a.localeCompare(b)));
	const current = () => repoFilter() !== null && repos().includes(repoFilter()) ? repoFilter() : null;
	const chip = (label, value) => createComponent(Button, {
		type: "button",
		variant: "ghost",
		class: "factory-repo-filter-option h-auto cursor-pointer rounded-md px-2 py-0.5 text-[.75rem] text-muted-foreground aria-pressed:bg-secondary aria-pressed:text-secondary-foreground",
		get "aria-pressed"() {
			return current() === value ? "true" : "false";
		},
		"data-repo": value ?? void 0,
		onClick: () => void setRepoFilter(value),
		children: label
	});
	return memo(() => {
		return memo(() => {
			return repos().length > 1;
		})() ? (() => {
			var _el$174 = getNextElement(_tmpl$37);
			var _el$175 = _el$174.firstChild;
			var [_el$176, _el$177] = getNextMarker(_el$175.nextSibling);
			var _el$178 = _el$176.nextSibling;
			var [_el$179, _el$180] = getNextMarker(_el$178.nextSibling);
			insert(_el$174, scope(() => {
				return chip("All", null);
			}), _el$176, _el$177);
			insert(_el$174, createComponent(For, {
				get each() {
					return repos();
				},
				children: (r) => chip(r, r)
			}), _el$179, _el$180);
			return _el$174;
		})() : void 0;
	});
}
function GroupHeader(props) {
	var _el$181 = getNextElement(_tmpl$38);
	var _el$182 = _el$181.firstChild;
	var [_el$183, _el$184] = getNextMarker(_el$182.nextSibling);
	var _el$185 = _el$183.nextSibling;
	var _el$186 = _el$185.nextSibling;
	insert(_el$181, createComponent(ProjectBadge, { get name() {
		return props.group.repo;
	} }), _el$183, _el$184);
	insert(_el$185, scope(() => {
		return props.group.repo;
	}));
	insert(_el$186, scope(() => {
		return polledText(props.group.poll);
	}));
	effect(() => props.group.poll.kind, (_v$) => {
		setAttribute(_el$186, "data-state", _v$);
	});
	return _el$181;
}
function FactoryView() {
	var _el$187 = getNextElement(_tmpl$39);
	var _el$188 = _el$187.firstChild;
	var _el$190 = _el$188.firstChild.nextSibling;
	var [_el$191, _el$192] = getNextMarker(_el$190.nextSibling);
	var _el$193 = _el$191.nextSibling;
	var [_el$194, _el$195] = getNextMarker(_el$193.nextSibling);
	var _el$196 = _el$194.nextSibling;
	var [_el$197, _el$198] = getNextMarker(_el$196.nextSibling);
	var _el$199 = _el$188.nextSibling;
	var _el$200 = _el$199.firstChild;
	var [_el$201, _el$202] = getNextMarker(_el$200.nextSibling);
	var _el$203 = _el$201.nextSibling;
	var _el$204 = _el$203.firstChild;
	var [_el$205, _el$206] = getNextMarker(_el$204.nextSibling);
	var _el$207 = _el$205.nextSibling;
	var [_el$208, _el$209] = getNextMarker(_el$207.nextSibling);
	insert(_el$188, createComponent(PolledLine, {}), _el$191, _el$192);
	insert(_el$188, createComponent(RepoFilter, {}), _el$194, _el$195);
	insert(_el$188, createComponent(Countdown, {}), _el$197, _el$198);
	insert(_el$199, createComponent(Rail, {}), _el$201, _el$202);
	insert(_el$203, scope((() => {
		var _c$10 = memo(() => {
			return !!lanes().length;
		});
		return () => {
			return _c$10() ? createComponent(For, {
				get each() {
					return groups();
				},
				children: (g) => (() => {
					var _el$211 = getNextElement(_tmpl$41);
					var _el$212 = _el$211.firstChild;
					var [_el$213, _el$214] = getNextMarker(_el$212.nextSibling);
					var _el$215 = _el$213.nextSibling;
					var [_el$216, _el$217] = getNextMarker(_el$215.nextSibling);
					insert(_el$211, createComponent(GroupHeader, { group: g }), _el$213, _el$214);
					insert(_el$211, createComponent(For, {
						get each() {
							return g.lanes;
						},
						children: (lane) => createComponent(LaneView, { lane })
					}), _el$216, _el$217);
					effect(() => {
						return {
							e: g.repo,
							t: g.repo
						};
					}, ({ e, t }, _p$) => {
						e !== _p$?.e && setAttribute(_el$211, "data-repo", e);
						t !== _p$?.t && setAttribute(_el$211, "aria-label", t);
					});
					return _el$211;
				})()
			}) : getNextElement(_tmpl$40);
		};
	})()), _el$205, _el$206);
	insert(_el$203, scope((() => {
		var _c$11 = memo(() => {
			return !!others().length;
		});
		return () => {
			return _c$11() ? (() => {
				var _el$218 = getNextElement(_tmpl$42);
				var _el$220 = _el$218.firstChild.nextSibling;
				insert(_el$220, createComponent(For, {
					get each() {
						return others();
					},
					children: (c) => (() => {
						var _el$221 = getNextElement(_tmpl$31);
						var _el$222 = _el$221.firstChild;
						_el$222._$$click = () => open(c.id);
						insert(_el$222, scope(() => {
							return c.name;
						}));
						effect(() => {
							return {
								e: readShallow(cn("factory-card rounded-sm bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] px-1.5 py-0.5 text-[.6875rem] text-muted-foreground hover:bg-[color-mix(in_srgb,var(--foreground)_10%,transparent)] hover:text-foreground", FOCUS)),
								t: c.status
							};
						}, ({ e, t }, _p$) => {
							className(_el$222, e, _p$?.e);
							t !== _p$?.t && setAttribute(_el$222, "data-status", t);
						});
						runHydrationEvents();
						return _el$221;
					})()
				}));
				return _el$218;
			})() : void 0;
		};
	})()), _el$208, _el$209);
	effect(() => mode() !== "factory" || !shown(), (_v$) => {
		setAttribute(_el$187, "hidden", _v$);
	});
	return _el$187;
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
			n: localAppUrl(DAEMON, getToken()),
			s: mode() !== "pair",
			h: mode() !== "pair"
		};
	}, ({ e, t, a, o, i, n, s, h }, _p$) => {
		className(_el$7, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$7, "hidden", t);
		a !== _p$?.a && setAttribute(_el$8, "hidden", a);
		o !== _p$?.o && setAttribute(_el$17, "hidden", o);
		className(_el$26, i, _p$?.i);
		n !== _p$?.n && setAttribute(_el$26, "href", n);
		s !== _p$?.s && setAttribute(_el$27, "hidden", s);
		h !== _p$?.h && setAttribute(_el$32, "hidden", h);
		claimElement(_el$26, _o$);
	});
	return _el$7;
}
// src/app/ui/app.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/><!$><!/>`);
var _tmpl$2 = /* @__PURE__ */ template(`<header><!$><!/><span class="drawer-title min-w-0 flex-1 truncate text-base font-medium"></span><!$><!/><!$><!/><!$><!/>`);
var _tmpl$3 = /* @__PURE__ */ template(`<div id=workspace class="relative flex min-h-0 flex-1 max-[799px]:flex-col [&amp;.dragging]:cursor-col-resize [&amp;.dragging]:select-none [&amp;.dragging_iframe]:pointer-events-none"><div id=agent-col><!$><!/><div id=main class="flex min-h-0 min-w-0 flex-1 flex-col pointer-coarse:[body:has(.chat_textarea:focus)_&amp;]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))] pointer-coarse:[body:has(.term_.xterm-helper-textarea:focus)_&amp;]:pb-[max(0px,var(--keyboard,0px)_-_env(safe-area-inset-bottom))]"><div id=terms class="relative min-h-0 min-w-0 flex-1 overflow-hidden"><div id=empty><p>No terminals open.</p><!$><!/></div><!$><!/><!$><!/><!$><!/></div><!$><!/></div></div><!$><!/>`);
var _tmpl$4 = /* @__PURE__ */ template(`<div class="chat-host absolute inset-0 min-h-0 min-w-0">`);
var _tmpl$5 = /* @__PURE__ */ template(`<div id=stage><!$><!/><!$><!/><div id=drawer-divider></div><div id=frame>`);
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
var ChatPanel = later(() => __vitePreload(() => import("./panel.CyAmJc9L.js").then((m) => m.ChatPanel), __vite__mapDeps([27,1,2,6,4,7,8,9,10,11,5,28,15,3,12,13,14,16,17,18,20,29,22,30,31,32])), { onMount: true });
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
	var _el$23 = _el$21.nextSibling;
	var [_el$24, _el$25] = getNextMarker(_el$23.nextSibling);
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
	insert(_el$, createComponent(Button, {
		variant: "ghost",
		size: "sm",
		id: "factory-btn",
		get "aria-pressed"() {
			return mode() === "factory" ? "true" : "false";
		},
		class: "aria-pressed:bg-muted aria-pressed:text-foreground",
		onClick: () => mode() === "factory" ? closeFactory() : openFactory(),
		get children() {
			return memo(() => {
				return !!factoryWaiting();
			})() ? `Factory (${factoryWaiting()})` : "Factory";
		}
	}), _el$6, _el$7);
	insert(_el$, createComponent(TabStrip, {}), _el$9, _el$10);
	insert(_el$, createComponent(BarButton, {
		get icon() {
			return icons.plus;
		},
		label: "New terminal",
		title: "New terminal",
		newSession: true
	}), _el$12, _el$13);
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
	}), _el$15, _el$16);
	insert(_el$, createComponent(FilterButton, {}), _el$18, _el$19);
	insert(_el$, createComponent(PanelButton, {}), _el$21, _el$22);
	insert(_el$, createComponent(BarButton, {
		get icon() {
			return icons.settings;
		},
		class: "settings-btn",
		label: "Settings",
		id: "settings-btn"
	}), _el$24, _el$25);
	effect(() => readShallow(cn("tabbar", BAR, shown$2() && "on-board [&>:not(#board-btn,#factory-btn,.settings-btn,#board-filter-btn,#board-view-chip,[popover])]:hidden [&>#factory-btn]:mr-auto", "split:z-5 split:col-start-1 split:row-start-1 split:min-w-0 split:self-center drawer-full:hidden drawer-expanded:hidden [body:has(#gate:not([hidden]))_&]:invisible")), (_v$, _$p) => {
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
	var _el$26 = getNextElement(_tmpl$2);
	var _el$27 = _el$26.firstChild;
	var [_el$28, _el$29] = getNextMarker(_el$27.nextSibling);
	var _el$30 = _el$28.nextSibling;
	var _el$31 = _el$30.nextSibling;
	var [_el$32, _el$33] = getNextMarker(_el$31.nextSibling);
	var _el$34 = _el$32.nextSibling;
	var [_el$35, _el$36] = getNextMarker(_el$34.nextSibling);
	var _el$37 = _el$35.nextSibling;
	var [_el$38, _el$39] = getNextMarker(_el$37.nextSibling);
	insert(_el$26, createComponent(BarButton, {
		get icon() {
			return icons.arrowRightToLine;
		},
		label: "Close drawer",
		title: "Close drawer",
		id: "drawer-close",
		onClick: closeDrawer
	}), _el$28, _el$29);
	insert(_el$30, scope(() => {
		return title();
	}));
	insert(_el$26, scope((() => {
		var _c$ = memo(() => {
			return !!drawer$1();
		});
		return () => {
			return _c$() ? createComponent(DrawerMoveButton, { session: tab }) : void 0;
		};
	})()), _el$32, _el$33);
	insert(_el$26, createComponent(PanelButton, {}), _el$35, _el$36);
	insert(_el$26, createComponent(BarButton, {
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
	}), _el$38, _el$39);
	effect(() => {
		return {
			e: readShallow(cn("drawer-bar", BAR)),
			t: !drawer$1()
		};
	}, ({ e, t }, _p$) => {
		className(_el$26, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$26, "hidden", t);
	});
	return _el$26;
}
function Workspace() {
	const empty = noTab;
	const covers = coversAgent;
	const terms = createMemo((prev) => termSessions(prev ?? []));
	const chatCards = createMemo(() => sessionList().filter(isChatCard));
	var _el$40 = getNextElement(_tmpl$3);
	var _el$41 = _el$40.firstChild;
	var _el$42 = _el$41.firstChild;
	var [_el$43, _el$44] = getNextMarker(_el$42.nextSibling);
	var _el$45 = _el$43.nextSibling;
	var _el$46 = _el$45.firstChild;
	var _el$47 = _el$46.firstChild;
	var _el$49 = _el$47.firstChild.nextSibling;
	var [_el$50, _el$51] = getNextMarker(_el$49.nextSibling);
	var _el$52 = _el$47.nextSibling;
	var [_el$53, _el$54] = getNextMarker(_el$52.nextSibling);
	var _el$55 = _el$53.nextSibling;
	var [_el$56, _el$57] = getNextMarker(_el$55.nextSibling);
	var _el$58 = _el$56.nextSibling;
	var [_el$59, _el$60] = getNextMarker(_el$58.nextSibling);
	var _el$61 = _el$46.nextSibling;
	var [_el$62, _el$63] = getNextMarker(_el$61.nextSibling);
	var _el$64 = _el$41.nextSibling;
	var [_el$65, _el$66] = getNextMarker(_el$64.nextSibling);
	insert(_el$41, createComponent(DrawerBar, {}), _el$43, _el$44);
	insert(_el$47, createComponent(Button, {
		"data-new-session": "",
		children: "New terminal"
	}), _el$50, _el$51);
	insert(_el$46, createComponent(Gate, {}), _el$53, _el$54);
	insert(_el$46, createComponent(For, {
		get each() {
			return terms();
		},
		children: (s) => isChatCard(s) || s.parent ? null : createComponent(TermHost, { session: s })
	}), _el$56, _el$57);
	insert(_el$46, createComponent(For, {
		get each() {
			return chatCards();
		},
		children: (s) => {
			const visible = () => active()?.id === s.id;
			var _el$67 = getNextElement(_tmpl$4);
			insert(_el$67, createComponent(ChatPanel, {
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
				setAttribute(_el$67, "hidden", _v$);
			});
			return _el$67;
		}
	}), _el$59, _el$60);
	insert(_el$45, createComponent(KeyBar, { under: "agent" }), _el$62, _el$63);
	insert(_el$40, createComponent(Panel, {}), _el$65, _el$66);
	effect(() => {
		return {
			e: readShallow(cn("flex min-h-0 min-w-0 flex-1 flex-col [#workspace:has(#panel:not([hidden]))>&]:min-[800px]:min-w-80", covers() && "flex-none")),
			t: covers(),
			a: readShallow(EMPTY),
			o: !empty()
		};
	}, ({ e, t, a, o }, _p$) => {
		className(_el$41, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$45, "hidden", t);
		className(_el$47, a, _p$?.a);
		o !== _p$?.o && setAttribute(_el$47, "hidden", o);
	});
	return _el$40;
}
function Stage() {
	const shown$3 = shown;
	const drawer$2 = drawer;
	const expanded = drawerExpanded;
	var _el$68 = getNextElement(_tmpl$5);
	var _el$69 = _el$68.firstChild;
	var [_el$70, _el$71] = getNextMarker(_el$69.nextSibling);
	var _el$72 = _el$70.nextSibling;
	var [_el$73, _el$74] = getNextMarker(_el$72.nextSibling);
	var _el$75 = _el$73.nextSibling;
	var _el$76 = _el$75.nextSibling;
	insert(_el$68, createComponent(Board, {}), _el$70, _el$71);
	insert(_el$68, createComponent(FactoryView, {}), _el$73, _el$74);
	insert(_el$76, createComponent(Workspace, {}));
	effect(() => {
		return {
			e: readShallow(cn("flex min-h-0 flex-1 [&.dragging]:cursor-col-resize [&.dragging]:select-none [&.dragging_iframe]:pointer-events-none", expanded() && "expanded [&_#board]:hidden", mode() === "factory" && "[&_#board]:hidden", "drawer-full:[&_#board]:hidden split:contents split:[&>#board]:col-start-1 split:[&>#board]:row-start-2 split:[&>#board]:min-h-0")),
			t: readShallow(cn(DIVIDER, "drawer-full:hidden drawer-expanded:hidden split:z-6 split:col-start-2 split:row-span-full split:-ml-px split:w-px split:justify-self-start")),
			a: !drawer$2(),
			o: readShallow(cn("flex min-h-0 min-w-0 flex-1 flex-col", drawer$2() && "in-drawer relative flex-[0_0_calc(var(--drawer-width,.5)*100%)] before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:z-4 before:w-24 before:bg-linear-to-r before:from-transparent before:to-background before:content-[''] before:[mask-image:linear-gradient(to_bottom,transparent,#000_4rem)] max-[799px]:basis-full [#stage:has(#board.list)_&]:before:hidden [#stage:has(#board.focus)_&]:before:hidden", expanded() && "flex-[1_1_100%] before:hidden", "split:z-1 split:col-start-2 split:row-span-full split:w-auto split:min-w-0 split:flex-none")),
			i: shown$3() && !drawer$2()
		};
	}, ({ e, t, a, o, i }, _p$) => {
		className(_el$68, e, _p$?.e);
		className(_el$75, t, _p$?.t);
		a !== _p$?.a && setAttribute(_el$75, "hidden", a);
		className(_el$76, o, _p$?.o);
		i !== _p$?.i && setAttribute(_el$76, "hidden", i);
	});
	return _el$68;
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
if (MIXED_BLOCKED && launched) location.replace(localAppUrl(DAEMON, getToken()));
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
		initFactory();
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
