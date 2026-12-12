import { D as template, S as setAttribute, _ as readShallow, c as className, d as effect, f as getNextElement, g as memo, h as insert, p as getNextMarker, x as scope } from "./web.dev.CAipSST6.js";
import { O as merge, V as flush, a as Show, c as createComponent, d as createMemo } from "./solid.dev.0vK90Kku.js";
import { m as Button, o as go } from "./hugeicons.ChDgbBeh.js";
import { a as ContextMenuGroup, c as ContextMenuRadioGroup, i as ContextMenuContent, l as ContextMenuRadioItem, n as TagsSubmenu, o as ContextMenuItem, r as ContextMenu, s as ContextMenuLabel, u as ContextMenuSeparator } from "./tags-submenu.DIEQuYcJ.js";
import { n as DropdownMenuContent, s as DropdownMenuTrigger, t as DropdownMenu, x as createMenuController } from "./dropdown-menu.C6TzoZgm.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { Wt as moveCard, _ as closeSession, c as refocus, i as cardEl, o as editCard, r as STATUS_GLYPH } from "./card-menu.DrtW5Ol5.js";
import { n as icons, t as glyph } from "./icons.DlYY-y4F.js";
import { t as createPr } from "./create-pr.NQtpQC2p.js";
import { H as canCreatePr, g as COLUMNS, q as STATUS_NAMES } from "./mic-button.BIbYRuUm.js";
// src/app/board/move-menu.tsx
var _tmpl$ = /* @__PURE__ */ template(`<i>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span>Rename…`);
var _tmpl$3 = /* @__PURE__ */ template(`<span>`);
var _tmpl$4 = /* @__PURE__ */ template(`<span>Delete session`);
var _tmpl$5 = /* @__PURE__ */ template(`<span>Edit card`);
var _tmpl$6 = /* @__PURE__ */ template(`<span>Create PR`);
var _tmpl$7 = /* @__PURE__ */ template(`<span>Create draft PR`);
var _tmpl$8 = /* @__PURE__ */ template(`<span class="inline-flex items-center gap-1.5 [&amp;>svg]:size-3.5 [&amp;>svg]:text-muted-foreground"><!$><!/><!$><!/><!$><!/>`);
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
function CardMenuRows(props) {
	const s = props.session;
	const now = createMemo(() => s.card().status);
	const moveTo = (status) => void moveCard(s, status).then((moved) => moved && props.refocus && refocus(s.id));
	const editable = () => {
		const card = s.card();
		return card.status === "backlog" && !!card.prompt;
	};
	const archived = () => now() === "archived";
	const worktree = () => canCreatePr(s.card());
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
								var _el$5 = getNextElement(_tmpl$3);
								insert(_el$5, scope(() => {
									return STATUS_NAMES[status];
								}));
								return _el$5;
							})()];
						}
					}));
				}
			})];
		} }),
		createComponent(ContextMenuSeparator, {}),
		createComponent(TagsSubmenu, { session: s }),
		createComponent(ContextMenuItem, {
			onSelect: () => go({ palette: `rename:${s.id}` }),
			get children() {
				return [memo(() => {
					return icons.edit();
				}), getNextElement(_tmpl$2)];
			}
		}),
		memo(() => {
			return memo(() => {
				return !!editable();
			})() ? createComponent(ContextMenuItem, {
				onSelect: () => editCard(s),
				get children() {
					return [memo(() => {
						return icons.edit();
					}), getNextElement(_tmpl$5)];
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
					}), getNextElement(_tmpl$6)];
				}
			}), createComponent(ContextMenuItem, {
				onSelect: () => createPr(s, true),
				get children() {
					return [memo(() => {
						return icons.arrowUpRight();
					}), getNextElement(_tmpl$7)];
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
					var _el$3 = getNextElement(_tmpl$3);
					insert(_el$3, () => {
						return archived() ? "Restore" : "Archive";
					});
					return _el$3;
				})()];
			}
		}),
		createComponent(ContextMenuItem, {
			variant: "destructive",
			class: "mt-1",
			onSelect: () => void closeSession(s),
			get children() {
				return [memo(() => {
					return icons.trash();
				}), getNextElement(_tmpl$4)];
			}
		})
	];
}
var MENU_CLASS = "min-w-48";
var [subject, setSubject] = syncSignal(null);
var cardMenu = createMenuController();
function inView(card, c) {
	if (!c.width) return false;
	const lists = [];
	for (let l = card.closest(".board-cards"); l; l = l.parentElement?.closest(".board-cards") ?? null) lists.push(l);
	const boxes = [...lists, document.getElementById("board")].map((b) => b?.getBoundingClientRect());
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
	return cardMenu.open({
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
				var _el$9 = getNextElement(_tmpl$8);
				var _el$10 = _el$9.firstChild;
				var [_el$11, _el$12] = getNextMarker(_el$10.nextSibling);
				var _el$13 = _el$11.nextSibling;
				var [_el$14, _el$15] = getNextMarker(_el$13.nextSibling);
				var _el$16 = _el$14.nextSibling;
				var [_el$17, _el$18] = getNextMarker(_el$16.nextSibling);
				insert(_el$9, createComponent(StatusGlyph, { get status() {
					return status();
				} }), _el$11, _el$12);
				insert(_el$9, scope(() => {
					return STATUS_NAMES[status()];
				}), _el$14, _el$15);
				insert(_el$9, scope(() => {
					return icons.chevronDown();
				}), _el$17, _el$18);
				return _el$9;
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
