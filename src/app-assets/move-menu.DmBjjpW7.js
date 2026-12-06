import { E as template, b as scope, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, m as insert, s as className, u as effect, x as setAttribute } from "./web.dev.Cycj7s1z.js";
import { O as merge, V as flush, a as Show, c as createComponent, d as createMemo } from "./solid.dev.0vK90Kku.js";
import { n as api, t as ApiError } from "./client.Bp2RwSXm.js";
import { d as glyph, f as icons, j as Button } from "./api.CQ14844t.js";
import { a as ContextMenuGroup, c as ContextMenuRadioGroup, i as ContextMenuContent, l as ContextMenuRadioItem, n as TagsSubmenu, o as ContextMenuItem, r as ContextMenu, s as ContextMenuLabel, u as ContextMenuSeparator } from "./tags-submenu.DTVOAwrO.js";
import { b as createMenuController, n as DropdownMenuContent, o as DropdownMenuTrigger, t as DropdownMenu } from "./dropdown-menu.CXSGUphp.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { Ft as cardOf, It as setStatus, Pt as applyCard, f as closeSession, i as editCard, r as STATUS_GLYPH, rt as STATUS_NAMES } from "./card-menu.Dagk2K11.js";
import { At as COLUMNS } from "./links.DhVNBAGc.js";
// src/app/board/move-menu.tsx
var _tmpl$ = /* @__PURE__ */ template(`<i>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span>`);
var _tmpl$3 = /* @__PURE__ */ template(`<span>Delete session`);
var _tmpl$4 = /* @__PURE__ */ template(`<span>Edit card`);
var _tmpl$5 = /* @__PURE__ */ template(`<span>Create PR`);
var _tmpl$6 = /* @__PURE__ */ template(`<span>Create draft PR`);
var _tmpl$7 = /* @__PURE__ */ template(`<span class="inline-flex items-center gap-1.5 [&amp;>svg]:size-3.5 [&amp;>svg]:text-muted-foreground"><!$><!/><!$><!/><!$><!/>`);
var StatusGlyph = (props) => (() => {
	var _el$ = getNextElement(_tmpl$);
	insert(_el$, scope(() => {
		return glyph(props.status);
	}));
	effect(() => {
		return {
			e: readShallow(STATUS_GLYPH),
			t: props.status
		};
	}, ({ e, t }, _p$) => {
		className(_el$, e, _p$?.e);
		t !== _p$?.t && setAttribute(_el$, "data-status", t);
	});
	return _el$;
})();
var cardEl = (id) => document.querySelector(`#board .board-card[data-id="${CSS.escape(id)}"]`);
function refocus(id) {
	flush();
	const active = document.activeElement;
	if (active && active !== document.body && active.isConnected) return;
	cardEl(id)?.focus({ preventScroll: true });
}
var creatingPr = /* @__PURE__ */ new Set();
function createPr(session, draft) {
	if (creatingPr.has(session.id)) return;
	creatingPr.add(session.id);
	const popup = window.open("about:blank", "_blank");
	if (popup) popup.opener = null;
	(async () => {
		try {
			const info = await api("POST", `/${session.id}/pr`, { draft });
			if (!info) {
				popup?.close();
				return;
			}
			applyCard(session, {
				...cardOf(info),
				prError: null
			});
			if (info.pr_url && popup) popup.location.href = info.pr_url;
			else popup?.close();
		} catch (err) {
			popup?.close();
			const message = err instanceof ApiError ? err.message : "Couldn't create the pull request";
			applyCard(session, {
				...session.card(),
				prError: message
			});
		} finally {
			creatingPr.delete(session.id);
		}
	})();
}
function CardMenuRows(props) {
	const s = props.session;
	const now = createMemo(() => s.card().status);
	const moveTo = (status) => {
		if (now() === status) return;
		const prev = s.card();
		if (status === "archived") applyCard(s, {
			...prev,
			status: "archived"
		});
		setStatus(s, status).then(() => props.refocus && refocus(s.id)).catch((err) => {
			console.error(err);
			if (status === "archived") applyCard(s, prev);
		});
	};
	const editable = () => {
		const card = s.card();
		return card.status === "backlog" && !!card.prompt;
	};
	const archived = () => now() === "archived";
	const worktree = () => !!s.card().branch;
	return [
		createComponent(ContextMenuGroup, { get children() {
			return [createComponent(ContextMenuLabel, { children: "Move to" }), createComponent(ContextMenuRadioGroup, {
				get value() {
					return now();
				},
				onValueChange: (v) => moveTo(v),
				get children() {
					return COLUMNS.map(({ status }) => createComponent(ContextMenuRadioItem, {
						value: status,
						closeOnSelect: true,
						get disabled() {
							return now() === status;
						},
						class: "gap-2",
						get children() {
							return [createComponent(StatusGlyph, { status }), (() => {
								var _el$4 = getNextElement(_tmpl$2);
								insert(_el$4, scope(() => {
									return STATUS_NAMES[status];
								}));
								return _el$4;
							})()];
						}
					}));
				}
			})];
		} }),
		createComponent(ContextMenuSeparator, {}),
		createComponent(TagsSubmenu, { session: s }),
		memo(() => {
			return memo(() => {
				return !!editable();
			})() ? createComponent(ContextMenuItem, {
				onSelect: () => editCard(s),
				get children() {
					return [memo(() => {
						return icons.edit();
					}), getNextElement(_tmpl$4)];
				}
			}) : void 0;
		}),
		memo(() => {
			return memo(() => {
				return !!worktree();
			})() ? [createComponent(ContextMenuItem, {
				onSelect: () => createPr(s, false),
				get children() {
					return [memo(() => {
						return icons.arrowUpRight();
					}), getNextElement(_tmpl$5)];
				}
			}), createComponent(ContextMenuItem, {
				onSelect: () => createPr(s, true),
				get children() {
					return [memo(() => {
						return icons.arrowUpRight();
					}), getNextElement(_tmpl$6)];
				}
			})] : void 0;
		}),
		createComponent(ContextMenuSeparator, {}),
		createComponent(ContextMenuItem, {
			class: "gap-2",
			onSelect: () => moveTo(archived() ? "backlog" : "archived"),
			get children() {
				return [createComponent(StatusGlyph, { get status() {
					return archived() ? "backlog" : "archived";
				} }), (() => {
					var _el$2 = getNextElement(_tmpl$2);
					insert(_el$2, () => {
						return archived() ? "Restore" : "Archive";
					});
					return _el$2;
				})()];
			}
		}),
		createComponent(ContextMenuItem, {
			variant: "destructive",
			onSelect: () => void closeSession(s),
			get children() {
				return [memo(() => {
					return icons.trash();
				}), getNextElement(_tmpl$3)];
			}
		})
	];
}
var MENU_CLASS = "min-w-48";
var [subject, setSubject] = syncSignal(null);
var cardMenu = createMenuController();
function inView(card, c) {
	if (!c.width) return false;
	const boxes = [card.closest(".board-cards"), document.getElementById("board")].map((b) => b?.getBoundingClientRect());
	boxes.push(new DOMRect(0, 0, innerWidth, innerHeight));
	return boxes.every((b) => !b || c.bottom > b.top && c.top < b.bottom && c.right > b.left && c.left < b.right);
}
function pinned(id, el, x, y) {
	const r = el.getBoundingClientRect();
	const dx = x - r.left;
	const dy = y - r.top;
	let last = new DOMRect(x, y, 0, 0);
	return { getBoundingClientRect: () => {
		const card = el.isConnected ? el : cardEl(id);
		const c = card?.getBoundingClientRect();
		if (!card || !c || !inView(card, c)) {
			queueMicrotask(() => cardMenu.close());
			return last;
		}
		last = new DOMRect(c.left + dx, c.top + dy, 0, 0);
		return last;
	} };
}
function openCardMenu(s, el, x, y) {
	setSubject(s);
	flush();
	const check = () => {
		const card = el.isConnected ? el : cardEl(s.id);
		const c = card?.getBoundingClientRect();
		if (!card || !c || !inView(card, c)) cardMenu.close();
	};
	addEventListener("scroll", check, true);
	addEventListener("resize", check);
	cardMenu.open({
		payload: s,
		anchor: pinned(s.id, el, x, y)
	}).then(() => {
		removeEventListener("scroll", check, true);
		removeEventListener("resize", check);
	});
}
function CardMenuHost() {
	return createComponent(ContextMenu, {
		controller: cardMenu,
		get children() {
			return createComponent(ContextMenuContent, {
				"aria-label": "Card",
				side: "bottom",
				align: "start",
				class: MENU_CLASS,
				finalFocus: () => {
					const s = subject();
					return s ? cardEl(s.id) : null;
				},
				get children() {
					return createComponent(Show, {
						get when() {
							return subject();
						},
						keyed: true,
						children: (s) => createComponent(CardMenuRows, {
							session: s,
							refocus: true
						})
					});
				}
			});
		}
	});
}
function DrawerMoveButton(props) {
	const status = () => props.session()?.card().status ?? "backlog";
	return createComponent(DropdownMenu, { get children() {
		return [createComponent(DropdownMenuTrigger, { render: (trigger) => createComponent(Button, merge(trigger, {
			variant: "ghost",
			size: "sm",
			class: "drawer-move",
			title: "Move to…",
			get children() {
				var _el$8 = getNextElement(_tmpl$7);
				var _el$9 = _el$8.firstChild;
				var [_el$10, _el$11] = getNextMarker(_el$9.nextSibling);
				var _el$12 = _el$10.nextSibling;
				var [_el$13, _el$14] = getNextMarker(_el$12.nextSibling);
				var _el$15 = _el$13.nextSibling;
				var [_el$16, _el$17] = getNextMarker(_el$15.nextSibling);
				insert(_el$8, createComponent(StatusGlyph, { get status() {
					return status();
				} }), _el$10, _el$11);
				insert(_el$8, scope(() => {
					return STATUS_NAMES[status()];
				}), _el$13, _el$14);
				insert(_el$8, scope(() => {
					return icons.chevronDown();
				}), _el$16, _el$17);
				return _el$8;
			}
		})) }), createComponent(DropdownMenuContent, {
			"aria-label": "Card",
			side: "bottom",
			align: "end",
			class: MENU_CLASS,
			get children() {
				return createComponent(Show, {
					get when() {
						return props.session();
					},
					keyed: true,
					children: (s) => createComponent(CardMenuRows, { session: s })
				});
			}
		})];
	} });
}
export { CardMenuHost, DrawerMoveButton, openCardMenu };
