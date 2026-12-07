import { D as heldRead, E as template, S as setProperty, T as style, _ as ref, a as applyRef, b as scope, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, m as insert, s as className, u as effect, x as setAttribute } from "./web.dev.Cycj7s1z.js";
import { O as merge, _ as createUniqueId, c as createComponent, k as omit, n as For } from "./solid.dev.0vK90Kku.js";
import { a as menuStep } from "./listing.B5BUw87T.js";
import { _ as MenuSeparator, b as MenuSubTrigger, c as Menu, d as MenuGroup, f as MenuGroupLabel, g as MenuRadioItem, h as MenuRadioGroup, l as MenuCheckboxItem, m as MenuItemIndicator, p as MenuItem, u as MenuContent, v as MenuSub, y as MenuSubContent } from "./dropdown-menu.CdXy8ABY.js";
import { N as cn, f as icons } from "./api.DK9Bnme3.js";
import { _t as searchTags, at as setTags, ft as inputClass, gt as pickTyped, ht as pickLeftover, mt as exactTag, nt as SEARCH_TAGS, st as usedTags, tt as CreateTagRow, vt as tagColor, yt as toggleTag } from "./card-menu.ldihgk7R.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
// src/app/kit/context-menu.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true class=ml-auto><path d="m9 18 6-6-6-6">`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<svg width=24 height=24 viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true><path d="M20 6 9 17l-5-5">`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<span class="absolute right-2 pointer-events-none">`);
var ContextMenu = (props) => createComponent(Menu, props);
var ContextMenuContent = (props) => createComponent(MenuContent, merge(props, { get "class"() {
	return cn("min-w-36 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-ending-style:animate-out data-ending-style:fade-out-0 data-ending-style:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 z-50 max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none", props.class);
} }));
var ContextMenuGroup = (props) => createComponent(MenuGroup, merge(props, { get "class"() {
	return props.class;
} }));
var ContextMenuLabel = (props) => {
	const others = omit(props, "class", "inset");
	return createComponent(MenuGroupLabel, merge({
		get "class"() {
			return cn("px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:pl-7 data-inset:pl-8", props.class);
		},
		get "data-inset"() {
			return props.inset;
		}
	}, others));
};
var ContextMenuItem = (rawProps) => {
	const local = merge({ variant: "default" }, rawProps);
	const others = omit(rawProps, "class", "inset", "variant");
	return createComponent(MenuItem, merge({
		get "class"() {
			return cn("group/context-menu-item gap-1.5 rounded-md px-1.5 py-1 text-sm focus:bg-accent focus:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 [&_svg:not([class*='size-'])]:size-4 focus:*:[svg]:text-accent-foreground data-[variant=destructive]:*:[svg]:text-destructive relative flex cursor-default items-center outline-hidden select-none data-inset:pl-8 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", local.class);
		},
		get "data-inset"() {
			return local.inset;
		},
		get "data-variant"() {
			return local.variant;
		}
	}, others));
};
var ContextMenuSub = (props) => createComponent(MenuSub, props);
var ContextMenuSubTrigger = (props) => {
	const others = omit(props, "class", "children", "inset");
	return createComponent(MenuSubTrigger, merge({
		get "class"() {
			return cn("gap-1.5 rounded-md px-1.5 py-1 text-sm focus:bg-accent focus:text-accent-foreground data-inset:pl-7 data-open:bg-accent data-open:text-accent-foreground [&_svg:not([class*='size-'])]:size-4 flex cursor-default items-center outline-hidden select-none data-inset:pl-8 [&_svg]:pointer-events-none [&_svg]:shrink-0", props.class);
		},
		get "data-inset"() {
			return props.inset;
		}
	}, others, { get children() {
		return [memo(() => {
			return props.children;
		}), getNextElement(_tmpl$$1)];
	} }));
};
var ContextMenuSubContent = (props) => createComponent(MenuSubContent, merge(props, { get "class"() {
	return cn("min-w-36 rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-ending-style:animate-out data-ending-style:fade-out-0 data-ending-style:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 min-w-32 rounded-lg border bg-popover p-1 text-popover-foreground shadow-lg duration-100 data-ending-style:animate-out data-ending-style:fade-out-0 data-ending-style:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 shadow-lg z-50 max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto outline-none", props.class);
} }));
var ContextMenuCheckboxItem = (props) => {
	const others = omit(props, "class", "children", "value");
	const value = createUniqueId();
	return createComponent(MenuCheckboxItem, merge({
		get value() {
			return props.value ?? value;
		},
		get "class"() {
			return cn("gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm focus:bg-accent focus:text-accent-foreground data-inset:pl-7 [&_svg:not([class*='size-'])]:size-4 relative flex cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", props.class);
		}
	}, others, { get children() {
		return [(() => {
			var _el$2 = getNextElement(_tmpl$3$1);
			insert(_el$2, createComponent(MenuItemIndicator, { get children() {
				return getNextElement(_tmpl$2$1);
			} }));
			return _el$2;
		})(), memo(() => {
			return props.children;
		})];
	} }));
};
var ContextMenuRadioGroup = (props) => createComponent(MenuRadioGroup, merge(props, { get "class"() {
	return props.class;
} }));
var ContextMenuRadioItem = (props) => {
	const others = omit(props, "class", "children");
	return createComponent(MenuRadioItem, merge({ get "class"() {
		return cn("gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm focus:bg-accent focus:text-accent-foreground data-inset:pl-7 [&_svg:not([class*='size-'])]:size-4 relative flex cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0", props.class);
	} }, others, { get children() {
		return [(() => {
			var _el$4 = getNextElement(_tmpl$3$1);
			insert(_el$4, createComponent(MenuItemIndicator, { get children() {
				return getNextElement(_tmpl$2$1);
			} }));
			return _el$4;
		})(), memo(() => {
			return props.children;
		})];
	} }));
};
var ContextMenuSeparator = (props) => createComponent(MenuSeparator, merge(props, { get "class"() {
	return cn("-mx-1 my-1 h-px bg-border", props.class);
} }));
// src/app/board/tags-submenu.tsx
var _tmpl$ = /* @__PURE__ */ template(`<input maxlength=24 autocomplete=off spellcheck=false aria-label="Search or create tag">`);
var _tmpl$2 = /* @__PURE__ */ template(`<div class="tags-submenu fixed z-51 flex min-w-48 max-w-64 flex-col gap-1 rounded-lg border border-border bg-popover p-1 text-sm text-popover-foreground shadow-[0_4px_12px_rgb(0_0_0/.08)]"role=menu aria-label=Tags><!$><!/><div class="flex max-h-56 flex-col overflow-y-auto"><!$><!/><!$><!/><!$><!/>`);
var _tmpl$3 = /* @__PURE__ */ template(`<div class="tags-submenu-empty px-2 py-1.5 text-muted-foreground">No tags yet`);
var _tmpl$4 = /* @__PURE__ */ template(`<label class="menu-check flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent [&amp;>i]:size-2 [&amp;>i]:shrink-0 [&amp;>i]:rounded-full [&amp;>span]:min-w-0 [&amp;>span]:flex-1 [&amp;>span]:truncate"><input type=checkbox class="m-0 size-4 shrink-0 accent-primary"tabindex=-1><i></i><span>`);
var _tmpl$5 = /* @__PURE__ */ template(`<span>Tags`);
var _tmpl$6 = /* @__PURE__ */ template(`<input class="mb-1 h-8 w-full rounded-md border border-input bg-transparent px-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring"maxlength=24 autocomplete=off spellcheck=false aria-label="Search or create tag">`);
var _tmpl$7 = /* @__PURE__ */ template(`<div class="max-h-56 overflow-y-auto"><!$><!/><!$><!/><!$><!/>`);
var _tmpl$8 = /* @__PURE__ */ template(`<div class="px-1.5 py-1 text-muted-foreground">No tags yet`);
var _tmpl$9 = /* @__PURE__ */ template(`<i class="size-2 shrink-0 rounded-full">`);
var _tmpl$10 = /* @__PURE__ */ template(`<span class="min-w-0 flex-1 truncate">`);
var _tmpl$11 = /* @__PURE__ */ template(`<span class="min-w-0 truncate">Create “<!$><!/>”`);
function TagsPanel(get, set, back, left = false) {
	const [shown, setShown] = syncSignal(false);
	const [offered, setOffered] = syncSignal([]);
	const has = (tag) => get().includes(tag);
	const [typed, setTyped] = syncSignal("");
	const items = () => [...panel.querySelectorAll("input, .tags-create")];
	const pick = () => {
		if (!field.value.trim()) return;
		const next = pickTyped(get(), offered(), field.value);
		set(next);
		setOffered([.../* @__PURE__ */ new Set([...offered(), ...next])].sort());
		field.value = "";
		setTyped("");
		field.focus();
	};
	const field = (() => {
		var _el$ = getNextElement(_tmpl$);
		setAttribute(_el$, "placeholder", SEARCH_TAGS);
		ref(() => {
			return [listen("input", () => setTyped(field.value)), listen("keydown", (e) => {
				if (e.key !== "Enter" || e.isComposing) return;
				e.preventDefault();
				pick();
			})];
		}, _el$);
		effect(() => readShallow(inputClass), (_v$, _$p) => {
			className(_el$, _v$, _$p);
		});
		return _el$;
	})();
	const panel = (() => {
		var _el$2 = getNextElement(_tmpl$2);
		var _el$3 = _el$2.firstChild;
		var [_el$4, _el$5] = getNextMarker(_el$3.nextSibling);
		var _el$6 = _el$4.nextSibling;
		var _el$7 = _el$6.firstChild;
		var [_el$8, _el$9] = getNextMarker(_el$7.nextSibling);
		var _el$10 = _el$8.nextSibling;
		var [_el$11, _el$12] = getNextMarker(_el$10.nextSibling);
		var _el$13 = _el$11.nextSibling;
		var [_el$14, _el$15] = getNextMarker(_el$13.nextSibling);
		var _ref$ = listen("keydown", (e) => {
			e.stopPropagation();
			const all = items();
			const at = all.indexOf(document.activeElement);
			if (e.key === "Escape" || left && e.key === "ArrowLeft" && document.activeElement !== field) {
				e.preventDefault();
				back();
				return;
			}
			if (document.activeElement === field && e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
			const to = menuStep(at, all.length, e.key);
			if (to === null) return;
			e.preventDefault();
			all[to]?.focus();
		});
		(typeof _ref$ === "function" || Array.isArray(_ref$)) && ref(() => {
			return _ref$;
		}, _el$2);
		insert(_el$2, field, _el$4, _el$5);
		insert(_el$6, scope((() => {
			var _c$ = memo(() => {
				return !!(!offered().length && !typed().trim());
			});
			return () => {
				return _c$() ? getNextElement(_tmpl$3) : void 0;
			};
		})()), _el$8, _el$9);
		insert(_el$6, createComponent(For, {
			get each() {
				return searchTags(offered(), typed());
			},
			children: (tag) => {
				const dot = `background:${tagColor(tag)}`;
				let box;
				var _el$17 = getNextElement(_tmpl$4);
				var _el$18 = _el$17.firstChild;
				var _el$19 = _el$18.nextSibling;
				var _el$20 = _el$19.nextSibling;
				var _ref$2 = listen("mousedown", (e) => e.preventDefault());
				(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && ref(() => {
					return _ref$2;
				}, _el$17);
				_el$18.addEventListener("change", () => set(toggleTag(get(), tag, box.checked)));
				var _ref$3 = box;
				typeof _ref$3 === "function" || Array.isArray(_ref$3) ? ref(() => {
					return _ref$3;
				}, _el$18) : box = _el$18;
				insert(_el$20, tag);
				effect(() => {
					return {
						e: has(tag),
						t: readShallow(dot),
						a: heldRead()
					};
				}, ({ e, t, a }, _p$) => {
					(e !== _p$?.e || !a) && setProperty(_el$18, "checked", e);
					style(_el$19, t, _p$?.t);
				});
				return _el$17;
			}
		}), _el$11, _el$12);
		insert(_el$6, scope((() => {
			var _c$2 = memo(() => {
				return !!(typed().trim() && !exactTag(offered(), typed()));
			});
			return () => {
				return _c$2() ? createComponent(CreateTagRow, {
					get typed() {
						return typed();
					},
					make: pick
				}) : void 0;
			};
		})()), _el$14, _el$15);
		effect(() => !shown(), (_v$) => {
			setAttribute(_el$2, "hidden", _v$);
		});
		return _el$2;
	})();
	function open(focus) {
		if (!shown()) {
			setOffered([.../* @__PURE__ */ new Set([...usedTags(), ...get()])].sort());
			field.value = "";
			setTyped("");
		}
		setShown(true);
		if (focus) requestAnimationFrame(() => {
			if (!panel.contains(document.activeElement)) items()[0]?.focus();
		});
	}
	function close() {
		setShown(false);
	}
	const withTyped = (picked) => pickLeftover(picked, offered(), field.value);
	return {
		panel,
		field,
		withTyped,
		open,
		close
	};
}
function TagsSubmenu(props) {
	const s = props.session;
	const [offered, setOffered] = syncSignal([]);
	const [typed, setTyped] = syncSignal("");
	let field;
	let content;
	let fromKeys = false;
	const toField = () => {
		fromKeys = false;
		field.focus({ preventScroll: true });
	};
	const rows = () => [...content.querySelectorAll("[role^=\"menuitem\"]")];
	const pick = () => {
		if (!field.value.trim()) return;
		const next = pickTyped(s.tags(), offered(), field.value);
		setTags(s, next);
		setOffered([.../* @__PURE__ */ new Set([...offered(), ...next])].sort());
		field.value = "";
		setTyped("");
		field.focus();
	};
	return createComponent(ContextMenuSub, {
		onOpenChange: (open) => {
			if (!open) {
				fromKeys = false;
				return;
			}
			setOffered([.../* @__PURE__ */ new Set([...usedTags(), ...s.tags()])].sort());
			setTyped("");
			if (fromKeys) requestAnimationFrame(() => fromKeys && toField());
		},
		get children() {
			return [(() => {
				var _ref$4 = listen("keydown", (e) => {
					fromKeys = [
						"ArrowRight",
						"Enter",
						" "
					].includes(e.key);
				});
				return createComponent(ContextMenuSubTrigger, {
					class: "gap-2",
					ref(r$) {
						(typeof _ref$4 === "function" || Array.isArray(_ref$4)) && applyRef(_ref$4, r$);
					},
					get children() {
						return [memo(() => {
							return icons.tag();
						}), getNextElement(_tmpl$5)];
					}
				});
			})(), createComponent(ContextMenuSubContent, {
				"aria-label": "Tags",
				class: "w-56",
				ref: [
					(el) => content = el,
					listen("focusin", (e) => {
						if (fromKeys && e.target !== field) toField();
					}),
					listen("keydown", (e) => {
						if (e.key !== "ArrowUp" || document.activeElement !== rows()[0]) return;
						e.preventDefault();
						e.stopPropagation();
						field.focus();
					}, { capture: true })
				],
				get children() {
					return [(() => {
						var _el$22 = getNextElement(_tmpl$6);
						setAttribute(_el$22, "placeholder", SEARCH_TAGS);
						ref(() => {
							return [
								(el) => field = el,
								listen("input", () => setTyped(field.value)),
								listen("keydown", (e) => {
									if (e.key === "Enter" && !e.isComposing) {
										e.preventDefault();
										e.stopPropagation();
										pick();
										return;
									}
									const atStart = field.selectionStart === 0 && field.selectionEnd === 0;
									if (![
										"Escape",
										"Tab",
										"ArrowDown",
										"ArrowUp"
									].includes(e.key) && !(e.key === "ArrowLeft" && atStart)) e.stopPropagation();
								})
							];
						}, _el$22);
						return _el$22;
					})(), (() => {
						var _el$23 = getNextElement(_tmpl$7);
						var _el$24 = _el$23.firstChild;
						var [_el$25, _el$26] = getNextMarker(_el$24.nextSibling);
						var _el$27 = _el$25.nextSibling;
						var [_el$28, _el$29] = getNextMarker(_el$27.nextSibling);
						var _el$30 = _el$28.nextSibling;
						var [_el$31, _el$32] = getNextMarker(_el$30.nextSibling);
						insert(_el$23, scope((() => {
							var _c$3 = memo(() => {
								return !!(!offered().length && !typed().trim());
							});
							return () => {
								return _c$3() ? getNextElement(_tmpl$8) : void 0;
							};
						})()), _el$25, _el$26);
						insert(_el$23, createComponent(For, {
							get each() {
								return searchTags(offered(), typed());
							},
							children: (tag) => createComponent(ContextMenuCheckboxItem, {
								class: "gap-2",
								get checked() {
									return s.tags().includes(tag);
								},
								onCheckedChange: (on) => setTags(s, toggleTag(s.tags(), tag, on)),
								get children() {
									return [(() => {
										var _el$34 = getNextElement(_tmpl$9);
										effect(() => `background:${tagColor(tag)}`, (_v$, _$p) => {
											style(_el$34, _v$, _$p);
										});
										return _el$34;
									})(), (() => {
										var _el$35 = getNextElement(_tmpl$10);
										insert(_el$35, tag);
										return _el$35;
									})()];
								}
							})
						}), _el$28, _el$29);
						insert(_el$23, scope((() => {
							var _c$4 = memo(() => {
								return !!(typed().trim() && !exactTag(offered(), typed()));
							});
							return () => {
								return _c$4() ? createComponent(ContextMenuItem, {
									class: "gap-2",
									closeOnSelect: false,
									onSelect: pick,
									get children() {
										return [memo(() => {
											return icons.plus();
										}), (() => {
											var _el$36 = getNextElement(_tmpl$11);
											var _el$38 = _el$36.firstChild.nextSibling;
											var [_el$39, _el$40] = getNextMarker(_el$38.nextSibling);
											insert(_el$36, scope(() => {
												return typed().trim();
											}), _el$39, _el$40);
											return _el$36;
										})()];
									}
								}) : void 0;
							};
						})()), _el$31, _el$32);
						return _el$23;
					})()];
				}
			})];
		}
	});
}
export { ContextMenuGroup as a, ContextMenuRadioGroup as c, ContextMenuContent as i, ContextMenuRadioItem as l, TagsSubmenu as n, ContextMenuItem as o, ContextMenu as r, ContextMenuLabel as s, TagsPanel as t, ContextMenuSeparator as u };
