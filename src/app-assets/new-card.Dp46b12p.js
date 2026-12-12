import { D as template, S as setAttribute, _ as readShallow, c as className, d as effect, f as getNextElement, g as memo, h as insert, o as applyRef, p as getNextMarker, v as ref, w as setStyleProperty, x as scope } from "./web.dev.CAipSST6.js";
import { V as flush, a as Show, c as createComponent, n as For, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { r as PromptBox, t as Switch } from "./switch.UvtxiHKA.js";
import { i as daemonFetch, l as uploadFile, n as api, t as ApiError } from "./client.Cm1aOBo6.js";
import { g as cn, m as Button } from "./hugeicons.ChDgbBeh.js";
import { i as DialogTitle, n as DialogContent, t as Dialog } from "./dialog.c0466MUx.js";
import { a as DropdownMenuRadioItem, i as DropdownMenuRadioGroup, n as DropdownMenuContent, o as DropdownMenuSeparator, s as DropdownMenuTrigger, t as DropdownMenu } from "./dropdown-menu.C6TzoZgm.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { B as withImages, E as folderName, G as worktreeBody, I as shortPath, K as worktreeToggle, P as recentFolders, a as Popover, c as PopoverTrigger, j as projectInitials, o as PopoverContent, q as STATUS_NAMES } from "./mic-button.BIbYRuUm.js";
import { i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select.c-81_A5J.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { A as openTab, Ct as saveSettings, Ht as applyCard, St as saveSetting, U as store, Ut as cardOf, _t as current, ft as setTags, l as setEditCard, pt as tagBadge, rt as newTabGroup, st as setName, tn as tagColor } from "./card-menu.DrtW5Ol5.js";
import { d as isMac } from "./api.BppvIBa4.js";
import { n as icons, r as providerIcon, t as glyph } from "./icons.DlYY-y4F.js";
import { a as CommandInput, c as CommandSeparator, i as CommandGroupLabel, n as CommandEmpty, o as CommandItem, r as CommandGroup, s as CommandList, t as Command } from "./command.Bc6JHvlZ.js";
import { n as KbdGroup, t as Kbd } from "./kbd.DuojEXch.js";
import { t as TagsPanel } from "./tags-submenu.DIEQuYcJ.js";
import { p as moveToTop, v as setNewCard } from "./view.CDLBkYiG.js";
// src/app/board/folders.ts
function tildify(path, home) {
	if (!home) return path;
	if (path === home) return "~";
	return path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path;
}
function expandHome(input, home) {
	if (!home || !(input === "~" || input.startsWith("~/"))) return input;
	return home + input.slice(1);
}
function moveActive(active, delta, count) {
	if (count === 0) return -1;
	if (active < 0) return delta === 1 ? 0 : count - 1;
	return (active + delta + count) % count;
}
function foldersUrl(input) {
	return `/api/files/folders?path=${encodeURIComponent(input)}`;
}
// src/app/board/folder-picker.ts
var SEARCH_DELAY_MS = 120;
function initFolderPicker(input, list, onPick = () => {}) {
	let home = null;
	let recent = [];
	let edited = false;
	let options = [];
	let active = -1;
	let stale = false;
	let timer;
	let latest = 0;
	const close = () => {
		clearTimeout(timer);
		latest++;
		options = [];
		active = -1;
		list.hidden = true;
		list.replaceChildren();
		input.setAttribute("aria-expanded", "false");
		input.removeAttribute("aria-activedescendant");
	};
	const highlight = (i) => {
		active = i;
		list.querySelectorAll("[role=\"option\"]").forEach((li, n) => {
			li.setAttribute("aria-selected", String(n === i));
			if (n === i) li.scrollIntoView({ block: "nearest" });
		});
		if (i >= 0) input.setAttribute("aria-activedescendant", `${list.id}-${i}`);
		else input.removeAttribute("aria-activedescendant");
	};
	const show = (folders) => {
		if (!folders.length) return close();
		options = folders;
		stale = false;
		list.replaceChildren(...folders.map((f, i) => {
			const row = document.createElement("li");
			row.id = `${list.id}-${i}`;
			row.title = f;
			row.setAttribute("role", "option");
			row.onmousedown = (e) => e.preventDefault();
			row.onclick = () => pick(i, false);
			row.textContent = tildify(f, home);
			return row;
		}));
		list.hidden = false;
		input.setAttribute("aria-expanded", "true");
		highlight(0);
	};
	const search = async () => {
		clearTimeout(timer);
		const typed = input.value.trim();
		if (!edited || !typed) return show(recent);
		const mine = ++latest;
		try {
			const res = await daemonFetch(foldersUrl(typed));
			if (!res.ok) return;
			const body = await res.json();
			home = body.home;
			if (mine === latest && document.activeElement === input) show(body.folders);
		} catch {}
	};
	function pick(i, descend) {
		const path = tildify(options[i], home);
		input.value = descend ? `${path}/` : path;
		edited = true;
		if (descend) search();
		else {
			close();
			onPick();
		}
	}
	input.setAttribute("role", "combobox");
	input.setAttribute("aria-autocomplete", "list");
	input.setAttribute("aria-controls", list.id);
	input.setAttribute("aria-expanded", "false");
	input.addEventListener("input", () => {
		edited = true;
		stale = true;
		clearTimeout(timer);
		timer = setTimeout(search, SEARCH_DELAY_MS);
	});
	input.addEventListener("blur", close);
	input.addEventListener("keydown", (e) => {
		const open = !list.hidden;
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			if (!open) return void search();
			highlight(moveActive(active, e.key === "ArrowDown" ? 1 : -1, options.length));
		} else if (open && stale && e.key === "Enter") {
			e.preventDefault();
			close();
			onPick();
		} else if (open && stale && e.key === "Tab" && !e.shiftKey) {
			e.preventDefault();
			search();
		} else if (open && active >= 0 && (e.key === "Enter" || e.key === "Tab" && !e.shiftKey)) {
			e.preventDefault();
			pick(active, e.key === "Tab");
		} else if (open && e.key === "Escape") {
			e.preventDefault();
			e.stopPropagation();
			close();
		}
	});
	return {
		reset(folders, guess) {
			recent = folders;
			home ??= guess;
			edited = false;
			close();
		},
		value: () => expandHome(input.value.trim(), home),
		open: () => void search()
	};
}
// src/app/board/new-card-mode.ts
function canUseUi(provider) {
	return !!provider?.acp?.trim();
}
function openTabCreateBody(base, provider, mode) {
	const body = {
		...base,
		mode
	};
	if (mode === "ui") {
		const acp = provider?.acp?.trim();
		if (acp) return {
			...body,
			acp_command: acp
		};
	}
	return body;
}
// src/app/board/projects.ts
function filterProjects(list, query) {
	const q = query.trim().toLowerCase();
	if (!q) return list;
	return list.filter((p) => p.name.toLowerCase().includes(q) || p.path.toLowerCase().includes(q));
}
function seedProjects(cards, limit = 8) {
	const sorted = [...cards].sort((a, b) => b.card.statusAt - a.card.statusAt);
	const out = [];
	const seen = /* @__PURE__ */ new Set();
	for (const { card } of sorted) {
		if (card.repo || !card.cwd || seen.has(card.cwd)) continue;
		seen.add(card.cwd);
		out.push({
			name: folderName(card.cwd) || card.cwd,
			path: card.cwd
		});
		if (out.length >= limit) break;
	}
	return out;
}
function initialProject(list, lastPath) {
	if (!list.length) return void 0;
	return list.find((p) => p.path === lastPath) ?? list[0];
}
function nextLastProject(current, chosenPath, oneOff) {
	return oneOff ? current : chosenPath;
}
function addProject(list, path) {
	const existing = list.find((p) => p.path === path);
	if (existing) return {
		list,
		chosen: existing
	};
	const chosen = {
		name: folderName(path) || path,
		path
	};
	return {
		list: [...list, chosen],
		chosen
	};
}
function removeProject(list, path) {
	return list.filter((p) => p.path !== path);
}
// src/app/board/project-picker.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<span class="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm px-0.5 font-semibold text-[.625rem] leading-none tracking-wide"aria-hidden=true>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<span>Use a folder…`);
var _tmpl$3$1 = /* @__PURE__ */ template(`<span>Add project…`);
var _tmpl$4$1 = /* @__PURE__ */ template(`<div class="flex min-h-0 min-w-0 flex-col gap-1 overflow-hidden"><!$><!/><p class="m-0 flex items-center gap-3 px-0.5 text-[.75rem] text-muted-foreground"><span class="inline-flex items-center gap-1"><!$><!/>Navigate</span><span class="inline-flex items-center gap-1"><!$><!/>Select</span><span class="inline-flex items-center gap-1"><!$><!/>Close`);
var _tmpl$5$1 = /* @__PURE__ */ template(`<span class="min-w-0 flex-1 truncate">`);
var _tmpl$6$1 = /* @__PURE__ */ template(`<span class="min-w-0 max-w-[40%] shrink truncate text-xs text-muted-foreground">`);
function ProjectBadge(props) {
	const color = () => tagColor(props.name);
	var _el$ = getNextElement(_tmpl$$1);
	insert(_el$, scope(() => {
		return projectInitials(props.name);
	}));
	effect(() => {
		return {
			e: color(),
			t: `color-mix(in srgb, ${color()} 15%, transparent)`
		};
	}, ({ e, t }, _p$) => {
		e !== _p$?.e && setStyleProperty(_el$, "color", e);
		t !== _p$?.t && setStyleProperty(_el$, "background-color", t);
	});
	return _el$;
}
function ProjectPicker(props) {
	const filtered = () => filterProjects(props.projects, props.query);
	const run = (value) => {
		if (value === "action:use") return props.onUseFolder();
		if (value === "action:add") return props.onAddProject();
		if (value.startsWith("project:")) {
			const path = value.slice(8);
			const project = props.projects.find((p) => p.path === path);
			if (project) props.onPickProject(project);
		}
	};
	var _el$2 = getNextElement(_tmpl$4$1);
	var _el$5 = _el$2.firstChild;
	var [_el$6, _el$7] = getNextMarker(_el$5.nextSibling);
	var _el$9 = _el$6.nextSibling.firstChild;
	var _el$10 = _el$9.firstChild;
	var [_el$11, _el$12] = getNextMarker(_el$10.nextSibling);
	var _el$14 = _el$9.nextSibling;
	var _el$15 = _el$14.firstChild;
	var [_el$16, _el$17] = getNextMarker(_el$15.nextSibling);
	var _el$19 = _el$14.nextSibling;
	var _el$20 = _el$19.firstChild;
	var [_el$21, _el$22] = getNextMarker(_el$20.nextSibling);
	insert(_el$2, createComponent(Command, {
		class: "min-h-0 min-w-0 flex-1 overflow-hidden bg-transparent p-0",
		filter: false,
		autoHighlight: false,
		get query() {
			return props.query;
		},
		onQueryChange: (q) => {
			props.onQueryChange(q);
			const first = filterProjects(props.projects, q)[0];
			props.onHighlightChange(first ? `project:${first.path}` : "action:use");
		},
		get value() {
			return props.highlight;
		},
		onValueChange: (value) => {
			if (value != null) props.onHighlightChange(value);
		},
		onAction: run,
		get children() {
			return [
				createComponent(CommandInput, {
					"aria-label": "Search projects",
					placeholder: "Search projects…",
					autocomplete: "off",
					spellcheck: "false",
					ref: (el) => props.searchRef?.(el)
				}),
				createComponent(CommandEmpty, {
					class: "py-2.5 text-sm text-muted-foreground",
					children: "No matching projects"
				}),
				createComponent(CommandList, {
					class: "max-h-[min(20rem,50vh)]",
					get children() {
						return [createComponent(CommandGroup, {
							class: "p-0.5",
							get children() {
								return [createComponent(CommandItem, {
									value: "action:use",
									label: "Use a folder…",
									class: "h-8 gap-2 py-1",
									get children() {
										return [memo(() => {
											return icons.folder();
										}), getNextElement(_tmpl$2$1)];
									}
								}), createComponent(CommandItem, {
									value: "action:add",
									label: "Add project…",
									class: "h-8 gap-2 py-1",
									get children() {
										return [memo(() => {
											return icons.plus();
										}), getNextElement(_tmpl$3$1)];
									}
								})];
							}
						}), createComponent(Show, {
							get when() {
								return filtered().length;
							},
							get children() {
								return [createComponent(CommandSeparator, { class: "my-0.5" }), createComponent(CommandGroup, {
									class: "p-0.5 **:data-[slot=command-group-label]:px-1.5 **:data-[slot=command-group-label]:py-1",
									get children() {
										return [createComponent(CommandGroupLabel, { children: "Projects" }), createComponent(For, {
											get each() {
												return filtered();
											},
											children: (project) => createComponent(CommandItem, {
												get value() {
													return `project:${project.path}`;
												},
												get label() {
													return project.name;
												},
												class: "group h-8 min-w-0 gap-2 overflow-hidden py-1",
												get children() {
													return [
														createComponent(ProjectBadge, { get name() {
															return project.name;
														} }),
														(() => {
															var _el$24 = getNextElement(_tmpl$5$1);
															insert(_el$24, scope(() => {
																return project.name;
															}));
															return _el$24;
														})(),
														(() => {
															var _el$25 = getNextElement(_tmpl$6$1);
															insert(_el$25, scope(() => {
																return shortPath(project.path);
															}));
															effect(() => project.path, (_v$) => {
																setAttribute(_el$25, "title", _v$);
															});
															return _el$25;
														})(),
														(() => {
															var _ref$ = listen("click", (e) => {
																e.preventDefault();
																e.stopPropagation();
																props.onRemove(project.path);
															});
															return createComponent(Button, {
																variant: "ghost",
																size: "icon-xs",
																class: "shrink-0 opacity-0 group-hover:opacity-100 group-data-highlighted/command-item:opacity-100",
																get "aria-label"() {
																	return `Remove ${project.name}`;
																},
																ref(r$) {
																	(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
																},
																get children() {
																	return icons.trash();
																}
															});
														})()
													];
												}
											})
										})];
									}
								})];
							}
						})];
					}
				})
			];
		}
	}), _el$6, _el$7);
	insert(_el$9, createComponent(KbdGroup, { get children() {
		return [createComponent(Kbd, { children: "↑" }), createComponent(Kbd, { children: "↓" })];
	} }), _el$11, _el$12);
	insert(_el$14, createComponent(Kbd, { children: "Enter" }), _el$16, _el$17);
	insert(_el$19, createComponent(Kbd, { children: "Esc" }), _el$21, _el$22);
	return _el$2;
}
// src/app/board/new-card.tsx
var _tmpl$ = /* @__PURE__ */ template(`<span class=truncate>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span class=truncate>Tags`);
var _tmpl$3 = /* @__PURE__ */ template(`<span class="ml-0.5 shrink-0 rounded bg-foreground/8 px-1.5 text-[.6875rem] font-medium text-muted-foreground">`);
var _tmpl$4 = /* @__PURE__ */ template(`<label class="flex cursor-default items-center justify-between gap-3 px-1.5 py-1 text-[.8125rem] has-disabled:opacity-55"><span>Mode</span><span class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span>TUI</span><!$><!/><span>UI`);
var _tmpl$5 = /* @__PURE__ */ template(`<input class="w-full border-0 border-b border-border bg-transparent px-2 py-1.5 text-[.8125rem] text-inherit outline-none"name=cwd placeholder="Search folders or type a path…"aria-label=Folder autocomplete=off spellcheck=false>`);
var _tmpl$6 = /* @__PURE__ */ template(`<ul id=new-card-folders class="m-0 max-h-64 list-none overflow-y-auto p-0 text-[.8125rem] [&amp;>[role=option]]:cursor-default [&amp;>[role=option]]:truncate [&amp;>[role=option]]:rounded-md [&amp;>[role=option]]:px-2 [&amp;>[role=option]]:py-1.5 [&amp;>[role=option]]:hover:bg-accent [&amp;>[role=option][aria-selected=true]]:bg-accent [&amp;>[role=option][aria-selected=true]]:text-accent-foreground"role=listbox aria-label=Folders hidden>`);
var _tmpl$7 = /* @__PURE__ */ template(`<span class=sr-only data-testid=new-card-step>`);
var _tmpl$8 = /* @__PURE__ */ template(`<div>`);
var _tmpl$9 = /* @__PURE__ */ template(`<div><header class="flex items-center gap-1"><!$><!/><h2 class="m-0 flex-1 text-sm font-medium"></h2><!$><!/></header><div class="flex flex-col gap-1"><!$><!/><!$><!/>`);
var _tmpl$10 = /* @__PURE__ */ template(`<label><!$><!/><span>Worktree</span><!$><!/>`);
var _tmpl$11 = /* @__PURE__ */ template(`<span class="ml-auto flex items-center gap-3"><!$><!/><!$><!/>`);
var _tmpl$12 = /* @__PURE__ */ template(`<form id=new-card-form><section></section><p class="new-card-error m-0 text-[.8125rem] text-destructive"role=alert></p><div aria-hidden=true><!$><!/><span>Drop images to attach`);
var _tmpl$13 = /* @__PURE__ */ template(`<div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"><!$><!/><!$><!/><!$><!/>`);
var _tmpl$14 = /* @__PURE__ */ template(`<div class="-mt-1 -mr-1.5 flex gap-0.5"><!$><!/><!$><!/>`);
var _tmpl$15 = /* @__PURE__ */ template(`<span><!$><!/><span class=truncate>`);
var _tmpl$16 = /* @__PURE__ */ template(`<label class="inline-flex cursor-pointer items-center gap-2 text-[.8125rem] text-muted-foreground"><!$><!/>Create more`);
var content;
var formEl;
var promptEl;
var promptRef = [(el) => {
	promptEl = el;
}, listen("keydown", (e) => {
	if (e.key === "Enter" && !e.isComposing && (isMac ? e.metaKey : e.ctrlKey)) {
		e.preventDefault();
		formEl.requestSubmit();
	}
})];
var cwdEl;
var folder;
var tagsPanel;
var [providers, setProviders] = syncSignal([]);
var [provider, setProvider] = syncSignal("");
var [agentMode, setAgentMode] = syncSignal("tui");
var [error, setError] = syncSignal(null);
var [open, setOpen] = syncSignal(false);
var [tagsOpen, setTagsOpen] = syncSignal(false);
var [start, setStart] = syncSignal("backlog");
var [images, setImages] = syncSignal([]);
var [big, setBig] = syncSignal(false);
var [dragging, setDragging] = syncSignal(false);
var [busy, setBusy] = syncSignal(false);
var [folderText, setFolderText] = syncSignal("");
var [repoAnswer, setRepoAnswer] = syncSignal(null);
var [worktreeOn, setWorktreeOn] = syncSignal(false);
var [pickedTags, setPickedTags] = syncSignal([]);
var [editing, setEditing] = syncSignal(null);
var editedProvider = "";
var [step, setStep] = syncSignal("compose");
var [folderMode, setFolderMode] = syncSignal("use");
var [projects, setProjects] = syncSignal([]);
var [chosenProject, setChosenProject] = syncSignal(null);
var [oneOff, setOneOff] = syncSignal(false);
var [projectQuery, setProjectQuery] = syncSignal("");
var [projectHighlight, setProjectHighlight] = syncSignal("");
var searchEl = null;
var cardsHome = () => store.sessions.map((s) => s.card().cwd?.match(/^\/(Users|home)\/[^/]+/)?.[0]).find(Boolean) ?? null;
var isImage = (f) => f.type.startsWith("image/");
var hasFiles = (e) => !!e.dataTransfer?.types.includes("Files");
function addImages(files) {
	const added = [...files].filter(isImage).map((file) => ({
		file,
		url: URL.createObjectURL(file)
	}));
	if (added.length) setImages([...images(), ...added]);
}
function removeImage(gone) {
	URL.revokeObjectURL(gone.url);
	setImages(images().filter((x) => x !== gone));
}
function clearImages() {
	for (const x of images()) URL.revokeObjectURL(x.url);
	setImages([]);
}
function close() {
	setOpen(false);
	setTagsOpen(false);
	setDragging(false);
	clearImages();
	setStep("compose");
}
function ensureProjects() {
	const saved = current.saved.projects;
	if (saved !== null) {
		setProjects(saved);
		return saved;
	}
	const seeded = seedProjects(store.sessions.map((s) => ({ card: s.card() })));
	setProjects(seeded);
	saveSettings({ projects: seeded });
	return seeded;
}
function highlightFor(list) {
	const initial = initialProject(list, current.saved.lastProject);
	return initial ? `project:${initial.path}` : "action:use";
}
function enterCompose(cwd, project, asOneOff) {
	cwdEl.value = cwd;
	setFolderText(cwd);
	setChosenProject(project);
	setOneOff(asOneOff);
	setStep("compose");
	flush();
	requestAnimationFrame(() => promptEl.focus());
}
function backToPicker() {
	setProjectQuery("");
	setProjectHighlight(highlightFor(projects()));
	setStep("pick");
	flush();
	requestAnimationFrame(() => searchEl?.focus());
}
function openFolderStep(mode) {
	setFolderMode(mode);
	const recent = recentFolders(store.sessions.map((s) => ({ card: s.card() })));
	folder.reset(recent, cardsHome());
	cwdEl.value = "";
	setFolderText("");
	setStep("folder");
	flush();
	requestAnimationFrame(() => {
		cwdEl.focus();
		folder.open();
	});
}
function pickProject(project) {
	enterCompose(project.path, project, false);
}
function onFolderPicked() {
	const path = folder.value();
	setFolderText(cwdEl.value);
	if (!path) return;
	if (folderMode() === "add") {
		const { list, chosen } = addProject(projects(), path);
		setProjects(list);
		saveSettings({ projects: list });
		pickProject(chosen);
		return;
	}
	enterCompose(path, null, true);
}
function openNewCard(status) {
	setEditing(null);
	setWorktreeOn(false);
	setRepoAnswer(null);
	setStart(status === "backlog" ? "backlog" : "in_progress");
	formEl.reset();
	setError(null);
	setBusy(false);
	clearImages();
	setChosenProject(null);
	setOneOff(false);
	const recent = recentFolders(store.sessions.map((s) => ({ card: s.card() })));
	folder.reset(recent, cardsHome());
	cwdEl.value = "";
	setFolderText("");
	const list = ensureProjects();
	setProjectQuery("");
	setProjectHighlight(highlightFor(list));
	setStep("pick");
	flush();
	const names = current.saved.providers.map((p) => p.name);
	setProviders(names);
	const last = current.saved.agentProvider;
	const picked = names.includes(last) ? last : names[0] ?? "";
	setProvider(picked);
	const prov = current.saved.providers.find((p) => p.name === picked);
	setAgentMode(current.saved.agentMode === "ui" && canUseUi(prov) ? "ui" : "tui");
	const { tag } = newTabGroup();
	setPickedTags(tag ? [tag] : []);
	tagsPanel.field.value = "";
	setOpen(true);
	flush();
	requestAnimationFrame(() => searchEl?.focus());
}
function openEditCard(s) {
	setEditing(s);
	setStep("compose");
	setChosenProject(null);
	setOneOff(false);
	formEl.reset();
	setError(null);
	setBusy(false);
	clearImages();
	setFolderText(s.card().cwd ?? "~");
	setProviders(current.saved.providers.map((p) => p.name));
	editedProvider = current.saved.providers.find((p) => p.command === s.card().command)?.name ?? "";
	setProvider(editedProvider);
	setPickedTags([...s.tags()]);
	tagsPanel.field.value = "";
	promptEl.value = s.card().prompt ?? "";
	setOpen(true);
}
async function save(s) {
	const picked = tagsPanel.withTyped(pickedTags());
	const chosen = provider() === editedProvider ? null : current.saved.providers.find((p) => p.name === provider());
	setBusy(true);
	setError(null);
	let info;
	try {
		let paths;
		try {
			paths = await Promise.all(images().map((x) => uploadFile(x.file)));
		} catch {
			setError("Couldn't attach the images");
			return;
		}
		const prompt = withImages(promptEl.value.trim(), paths);
		try {
			info = await api("PATCH", `/${s.id}/prompt`, {
				prompt,
				...chosen && {
					command: chosen.command,
					resume: chosen.resume
				}
			});
		} catch (err) {
			setError(err instanceof ApiError && err.status === 409 ? "This card has already started" : "Couldn't save the card");
			return;
		}
	} finally {
		setBusy(false);
	}
	if (info) {
		setName(s, info.name, false);
		applyCard(s, cardOf(info));
	}
	setTags(s, picked);
	if (chosen) saveSetting("agentProvider", chosen.name);
	close();
}
async function submit(e) {
	e.preventDefault();
	if (busy()) return;
	const edited = editing();
	if (edited) return save(edited);
	const data = new FormData(formEl);
	const cwd = folder.value();
	const saved = current.saved.providers;
	const chosen = saved.find((p) => p.name === provider()) ?? saved[0];
	const { command, resume } = chosen;
	const picked = tagsPanel.withTyped(pickedTags());
	const more = data.get("more") === "on";
	setBusy(true);
	setError(null);
	let s;
	try {
		let paths;
		try {
			paths = await Promise.all(images().map((x) => uploadFile(x.file)));
		} catch {
			setError("Couldn't attach the images");
			return;
		}
		const prompt = withImages(String(data.get("prompt") ?? "").trim(), paths);
		try {
			const body = {
				...openTabCreateBody({
					...cwd && { cwd },
					prompt,
					command,
					resume: resume ?? ""
				}, chosen, agentMode()),
				...worktreeBody(worktreeOn() && worktreeToggle(repoAnswer()).enabled)
			};
			s = await openTab(body, false);
		} catch (err) {
			setError(err instanceof ApiError ? err.message : "Couldn't create the card");
			return;
		}
	} finally {
		setBusy(false);
	}
	setTags(s, picked);
	saveSetting("agentProvider", chosen.name);
	saveSetting("agentMode", agentMode());
	const nextLast = nextLastProject(current.saved.lastProject, cwd, oneOff());
	if (nextLast !== current.saved.lastProject) saveSetting("lastProject", nextLast);
	if (more) {
		promptEl.value = "";
		clearImages();
		promptEl.focus();
	} else close();
	await moveToTop(s, start());
}
var CHIP = "inline-flex h-7.5 min-w-0 max-w-96 items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 text-[.8125rem] text-foreground outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-open:bg-accent [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&_.tag-badge]:text-xs";
var AGENT_BUTTON = "inline-flex h-7 min-w-0 max-w-64 items-center gap-1.5 rounded-md border-0 bg-transparent px-2 text-xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-open:bg-accent [&_svg]:size-3.5 [&_svg]:shrink-0";
var named = (icon, text) => [icon(), (() => {
	var _el$ = getNextElement(_tmpl$);
	insert(_el$, text);
	return _el$;
})()];
function ProjectOrFolderChip() {
	const project = () => chosenProject();
	var _ref$ = listen("click", backToPicker);
	return createComponent(Button, {
		variant: "ghost",
		get "aria-label"() {
			return project() ? "Project" : "Folder";
		},
		get "class"() {
			return cn(CHIP, "hover:bg-accent");
		},
		get title() {
			return folderText();
		},
		ref(r$) {
			(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
		},
		get children() {
			return [createComponent(Show, {
				get when() {
					return project();
				},
				get fallback() {
					return icons.folder();
				},
				children: (p) => createComponent(ProjectBadge, { get name() {
					return p().name;
				} })
			}), (() => {
				var _el$2 = getNextElement(_tmpl$);
				insert(_el$2, scope(() => {
					return project()?.name ?? (folderText() || "Folder");
				}));
				return _el$2;
			})()];
		}
	});
}
function TagsChip() {
	return createComponent(Popover, {
		get open() {
			return tagsOpen();
		},
		onOpenChange: (next) => {
			setTagsOpen(next);
			tagsPanel.close();
			if (next) tagsPanel.open(true);
		},
		get children() {
			return [createComponent(PopoverTrigger, {
				"aria-label": "Tags",
				class: CHIP,
				get children() {
					return [memo(() => {
						return icons.tag();
					}), memo(() => {
						return memo(() => {
							return !!pickedTags().length;
						})() ? pickedTags().map((t) => tagBadge(t)) : getNextElement(_tmpl$2);
					})];
				}
			}), createComponent(PopoverContent, {
				"aria-label": "Tags",
				align: "start",
				keepMounted: true,
				class: "w-auto bg-transparent p-0 shadow-none ring-0 [&>.tags-submenu]:static [&>.tags-submenu]:min-w-56 [&>.tags-submenu]:shadow-lg",
				get children() {
					return tagsPanel.panel;
				}
			})];
		}
	});
}
function ColumnChip() {
	return createComponent(Select, {
		get value() {
			return start();
		},
		onValueChange: (v) => v && setStart(v),
		get children() {
			return [createComponent(SelectTrigger, {
				"aria-label": "Column",
				size: "sm",
				get "class"() {
					return cn(CHIP, "h-7.5 border-border pr-1.5 dark:bg-transparent");
				},
				get children() {
					return named(() => glyph(start()), STATUS_NAMES[start()]);
				}
			}), createComponent(SelectContent, {
				"aria-label": "Column",
				align: "start",
				class: "w-auto min-w-40",
				get children() {
					return createComponent(For, {
						each: COLUMNS,
						children: (v) => createComponent(SelectItem, {
							value: v,
							get label() {
								return STATUS_NAMES[v];
							},
							get children() {
								return [memo(() => {
									return glyph(v);
								}), memo(() => {
									return STATUS_NAMES[v];
								})];
							}
						})
					});
				}
			})];
		}
	});
}
var COLUMNS = ["backlog", "in_progress"];
function AgentMenu() {
	const prov = () => current.saved.providers.find((p) => p.name === provider());
	const iconOf = (name) => providerIcon(current.saved.providers.find((p) => p.name === name)?.command ?? "");
	return createComponent(DropdownMenu, {
		modal: false,
		get children() {
			return [createComponent(DropdownMenuTrigger, {
				"aria-label": "Agent",
				class: AGENT_BUTTON,
				get children() {
					return [
						memo(() => {
							return providerIcon(prov()?.command ?? "")();
						}),
						(() => {
							var _el$4 = getNextElement(_tmpl$);
							insert(_el$4, scope(() => {
								return provider() || "Agent";
							}));
							return _el$4;
						})(),
						(() => {
							var _el$5 = getNextElement(_tmpl$3);
							insert(_el$5, () => {
								return agentMode() === "ui" ? "UI" : "TUI";
							});
							return _el$5;
						})(),
						memo(() => {
							return icons.chevronDown();
						})
					];
				}
			}), createComponent(DropdownMenuContent, {
				"aria-label": "Agent",
				align: "start",
				class: "min-w-48",
				get children() {
					return [
						createComponent(DropdownMenuRadioGroup, {
							get value() {
								return provider();
							},
							onValueChange: (v) => {
								setProvider(v);
								const next = current.saved.providers.find((p) => p.name === v);
								if (agentMode() === "ui" && !canUseUi(next)) setAgentMode("tui");
							},
							get children() {
								return createComponent(For, {
									get each() {
										return providers();
									},
									children: (v) => createComponent(DropdownMenuRadioItem, {
										value: v,
										label: v,
										closeOnSelect: true,
										get children() {
											return named(iconOf(v), v || "Agent");
										}
									})
								});
							}
						}),
						createComponent(DropdownMenuSeparator, {}),
						(() => {
							var _el$6 = getNextElement(_tmpl$4);
							var _el$8 = _el$6.firstChild.nextSibling;
							var _el$9 = _el$8.firstChild;
							var _el$10 = _el$9.nextSibling;
							var [_el$11, _el$12] = getNextMarker(_el$10.nextSibling);
							var _el$13 = _el$11.nextSibling;
							insert(_el$8, createComponent(Switch, {
								size: "sm",
								"aria-label": "UI mode",
								get checked() {
									return agentMode() === "ui";
								},
								get disabled() {
									return !canUseUi(prov());
								},
								onCheckedChange: (on) => setAgentMode(on && canUseUi(prov()) ? "ui" : "tui")
							}), _el$11, _el$12);
							effect(() => {
								return {
									e: readShallow(agentMode() === "tui" ? "font-medium text-foreground" : ""),
									t: readShallow(agentMode() === "ui" ? "font-medium text-foreground" : "")
								};
							}, ({ e, t }, _p$) => {
								className(_el$9, e, _p$?.e);
								className(_el$13, t, _p$?.t);
							});
							return _el$6;
						})()
					];
				}
			})];
		}
	});
}
function NewCard() {
	const cwd = (() => {
		var _el$14 = getNextElement(_tmpl$5);
		var _ref$2 = listen("input", () => setFolderText(cwd.value));
		(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && ref(() => {
			return _ref$2;
		}, _el$14);
		return _el$14;
	})();
	cwdEl = cwd;
	const folderList = getNextElement(_tmpl$6);
	tagsPanel = TagsPanel(() => pickedTags(), (next) => setPickedTags(next), () => setTagsOpen(false));
	const dialog = createComponent(Dialog, {
		get open() {
			return open();
		},
		onOpenChange: (next) => next ? setOpen(true) : close(),
		get children() {
			return createComponent(DialogContent, {
				ref: (el) => {
					content = el;
				},
				id: "new-card",
				keepMounted: true,
				showCloseButton: false,
				initialFocus: () => step() === "compose" || editing() ? promptEl : step() === "folder" ? cwdEl : searchEl,
				get "class"() {
					return cn("w-[min(44rem,100%-2rem)] max-w-none rounded-[calc(var(--radius)+6px)] sm:max-w-none", step() === "pick" && !editing() ? "overflow-hidden" : "overflow-visible", step() === "compose" || editing() ? "gap-0 p-0" : "gap-1 p-1.5", big() && step() === "compose" && "w-[min(64rem,100%-2rem)]", "max-[799px]:top-auto max-[799px]:bottom-(--keyboard,0px) max-[799px]:left-0 max-[799px]:max-h-[calc(92dvh-var(--keyboard,0px))] max-[799px]:w-full max-[799px]:translate-0 max-[799px]:rounded-b-none max-[799px]:pt-5.5 max-[799px]:pb-[calc(1rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] max-[799px]:before:absolute max-[799px]:before:top-1.5 max-[799px]:before:left-1/2 max-[799px]:before:h-1 max-[799px]:before:w-9 max-[799px]:before:-translate-x-1/2 max-[799px]:before:rounded-sm max-[799px]:before:bg-border max-[799px]:before:content-['']");
				},
				onDragEnter: (e) => {
					if (!hasFiles(e)) return;
					e.stopPropagation();
					setDragging(true);
				},
				onDragOver: (e) => {
					if (!hasFiles(e)) return;
					e.stopPropagation();
					e.preventDefault();
					if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
					setDragging(true);
				},
				onDragLeave: (e) => {
					e.stopPropagation();
					if (!content.contains(e.relatedTarget)) setDragging(false);
				},
				onDrop: (e) => {
					if (!hasFiles(e)) return;
					e.stopPropagation();
					e.preventDefault();
					setDragging(false);
					addImages(e.dataTransfer?.files ?? []);
				},
				get children() {
					return [
						createComponent(DialogTitle, {
							class: "sr-only",
							get children() {
								return editing() ? "Edit card" : "New card";
							}
						}),
						(() => {
							var _el$16 = getNextElement(_tmpl$7);
							insert(_el$16, scope((() => {
								var _c$ = memo(() => {
									return !!editing();
								});
								return () => {
									return _c$() ? "compose" : step();
								};
							})()));
							return _el$16;
						})(),
						(() => {
							var _el$17 = getNextElement(_tmpl$8);
							insert(_el$17, createComponent(ProjectPicker, {
								get projects() {
									return projects();
								},
								get query() {
									return projectQuery();
								},
								onQueryChange: setProjectQuery,
								get highlight() {
									return projectHighlight();
								},
								onHighlightChange: setProjectHighlight,
								onPickProject: pickProject,
								onUseFolder: () => openFolderStep("use"),
								onAddProject: () => openFolderStep("add"),
								searchRef: (el) => {
									searchEl = el;
								},
								onRemove: (path) => {
									const next = removeProject(projects(), path);
									setProjects(next);
									saveSettings({ projects: next });
									if (projectHighlight() === `project:${path}`) setProjectHighlight(highlightFor(next));
								}
							}));
							effect(() => readShallow(cn("flex min-w-0 flex-col gap-1.5", (step() !== "pick" || editing()) && "hidden")), (_v$, _$p) => {
								className(_el$17, _v$, _$p);
							});
							return _el$17;
						})(),
						(() => {
							var _el$18 = getNextElement(_tmpl$9);
							var _el$19 = _el$18.firstChild;
							var _el$20 = _el$19.firstChild;
							var [_el$21, _el$22] = getNextMarker(_el$20.nextSibling);
							var _el$23 = _el$21.nextSibling;
							var _el$24 = _el$23.nextSibling;
							var [_el$25, _el$26] = getNextMarker(_el$24.nextSibling);
							var _el$27 = _el$19.nextSibling;
							var _el$28 = _el$27.firstChild;
							var [_el$29, _el$30] = getNextMarker(_el$28.nextSibling);
							var _el$31 = _el$29.nextSibling;
							var [_el$32, _el$33] = getNextMarker(_el$31.nextSibling);
							insert(_el$19, (() => {
								var _ref$3 = listen("click", backToPicker);
								return createComponent(Button, {
									variant: "ghost",
									size: "icon-sm",
									"aria-label": "Back",
									ref(r$) {
										(typeof _ref$3 === "function" || Array.isArray(_ref$3)) && applyRef(_ref$3, r$);
									},
									get children() {
										return icons.back();
									}
								});
							})(), _el$21, _el$22);
							insert(_el$23, () => {
								return folderMode() === "add" ? "Add project" : "Use a folder";
							});
							insert(_el$19, (() => {
								var _ref$4 = listen("click", close);
								return createComponent(Button, {
									variant: "ghost",
									size: "icon-sm",
									value: "cancel",
									"aria-label": "Close",
									ref(r$) {
										(typeof _ref$4 === "function" || Array.isArray(_ref$4)) && applyRef(_ref$4, r$);
									},
									get children() {
										return icons.close();
									}
								});
							})(), _el$25, _el$26);
							var _ref$5 = listen("keydown", (e) => {
								if (e.key === "Backspace" && !e.isComposing && cwdEl.value === "") {
									e.preventDefault();
									backToPicker();
									return;
								}
								if (e.key === "Enter" && !e.isComposing && folderList.hidden && cwdEl.value.trim() && document.activeElement === cwdEl) {
									e.preventDefault();
									onFolderPicked();
								}
							});
							(typeof _ref$5 === "function" || Array.isArray(_ref$5)) && ref(() => {
								return _ref$5;
							}, _el$27);
							insert(_el$27, cwd, _el$29, _el$30);
							insert(_el$27, folderList, _el$32, _el$33);
							effect(() => readShallow(cn("flex flex-col gap-1.5", (step() !== "folder" || editing()) && "hidden")), (_v$, _$p) => {
								className(_el$18, _v$, _$p);
							});
							return _el$18;
						})(),
						(() => {
							var _el$34 = getNextElement(_tmpl$12);
							var _el$35 = _el$34.firstChild;
							var _el$51 = _el$35.nextSibling;
							var _el$52 = _el$51.nextSibling;
							var _el$53 = _el$52.firstChild;
							var [_el$54, _el$55] = getNextMarker(_el$53.nextSibling);
							_el$34.addEventListener("submit", submit);
							ref(() => {
								return (el) => {
									formEl = el;
								};
							}, _el$34);
							insert(_el$35, createComponent(PromptBox, {
								class: "h-auto rounded-[inherit] border-0 bg-transparent has-disabled:bg-transparent has-disabled:opacity-100 dark:bg-transparent dark:has-disabled:bg-transparent",
								get images() {
									return images();
								},
								onAddImages: addImages,
								onRemoveImage: removeImage,
								toolbarClass: "flex-wrap",
								get header() {
									return [(() => {
										var _el$57 = getNextElement(_tmpl$13);
										var _el$58 = _el$57.firstChild;
										var [_el$59, _el$60] = getNextMarker(_el$58.nextSibling);
										var _el$61 = _el$59.nextSibling;
										var [_el$62, _el$63] = getNextMarker(_el$61.nextSibling);
										var _el$64 = _el$62.nextSibling;
										var [_el$65, _el$66] = getNextMarker(_el$64.nextSibling);
										insert(_el$57, scope((() => {
											var _c$3 = memo(() => {
												return !editing();
											});
											return () => {
												return _c$3() ? createComponent(ProjectOrFolderChip, {}) : (() => {
													var _el$74 = getNextElement(_tmpl$15);
													var _el$75 = _el$74.firstChild;
													var [_el$76, _el$77] = getNextMarker(_el$75.nextSibling);
													var _el$78 = _el$76.nextSibling;
													insert(_el$74, scope(() => {
														return icons.folder();
													}), _el$76, _el$77);
													insert(_el$78, scope(() => {
														return folderText();
													}));
													effect(() => {
														return {
															e: readShallow(cn(CHIP, "cursor-default text-muted-foreground hover:bg-transparent")),
															t: folderText()
														};
													}, ({ e, t }, _p$) => {
														className(_el$74, e, _p$?.e);
														t !== _p$?.t && setAttribute(_el$74, "title", t);
													});
													return _el$74;
												})();
											};
										})()), _el$59, _el$60);
										insert(_el$57, scope((() => {
											var _c$4 = memo(() => {
												return !editing();
											});
											return () => {
												return _c$4() ? createComponent(ColumnChip, {}) : void 0;
											};
										})()), _el$62, _el$63);
										insert(_el$57, createComponent(TagsChip, {}), _el$65, _el$66);
										return _el$57;
									})(), (() => {
										var _el$67 = getNextElement(_tmpl$14);
										var _el$68 = _el$67.firstChild;
										var [_el$69, _el$70] = getNextMarker(_el$68.nextSibling);
										var _el$71 = _el$69.nextSibling;
										var [_el$72, _el$73] = getNextMarker(_el$71.nextSibling);
										insert(_el$67, (() => {
											var _ref$6 = listen("click", () => setBig(!big()));
											return createComponent(Button, {
												variant: "ghost",
												size: "icon-sm",
												class: "max-[799px]:hidden",
												get "aria-label"() {
													return big() ? "Collapse" : "Expand";
												},
												get "aria-pressed"() {
													return big() ? "true" : "false";
												},
												ref(r$) {
													(typeof _ref$6 === "function" || Array.isArray(_ref$6)) && applyRef(_ref$6, r$);
												},
												get children() {
													return memo(() => {
														return !!big();
													})() ? icons.shrink() : icons.expand();
												}
											});
										})(), _el$69, _el$70);
										insert(_el$67, (() => {
											var _ref$7 = listen("click", close);
											return createComponent(Button, {
												variant: "ghost",
												size: "icon-sm",
												value: "cancel",
												"aria-label": "Close",
												ref(r$) {
													(typeof _ref$7 === "function" || Array.isArray(_ref$7)) && applyRef(_ref$7, r$);
												},
												get children() {
													return icons.close();
												}
											});
										})(), _el$72, _el$73);
										return _el$67;
									})()];
								},
								get field() {
									return {
										ref: promptRef,
										class: cn("max-h-[50vh] min-h-[calc(2lh+.5rem)] px-3 text-[1.0625rem] leading-normal md:text-[1.0625rem] [field-sizing:content]", big() && "min-h-64 max-h-[65vh] max-[799px]:min-h-[calc(2lh+.5rem)] max-[799px]:max-h-[50vh]"),
										name: "prompt",
										rows: 2,
										required: true,
										"aria-label": "First prompt",
										placeholder: "What should the agent do?"
									};
								},
								get children() {
									return [
										createComponent(AgentMenu, {}),
										createComponent(Show, {
											get when() {
												return !editing();
											},
											get children() {
												var _el$36 = getNextElement(_tmpl$10);
												var _el$37 = _el$36.firstChild;
												var [_el$38, _el$39] = getNextMarker(_el$37.nextSibling);
												var _el$41 = _el$38.nextSibling.nextSibling;
												var [_el$42, _el$43] = getNextMarker(_el$41.nextSibling);
												insert(_el$36, createComponent(Switch, {
													size: "sm",
													"aria-label": "Worktree",
													get disabled() {
														return !worktreeToggle(repoAnswer()).enabled;
													},
													get checked() {
														return worktreeOn();
													},
													onCheckedChange: (on) => setWorktreeOn(on)
												}), _el$38, _el$39);
												insert(_el$36, createComponent(Show, {
													get when() {
														return worktreeToggle(repoAnswer()).branchLabel;
													},
													children: (label) => (() => {
														var _el$79 = getNextElement(_tmpl$);
														insert(_el$79, scope(() => {
															return label();
														}));
														return _el$79;
													})()
												}), _el$42, _el$43);
												effect(() => readShallow(cn(CHIP, "cursor-text")), (_v$, _$p) => {
													className(_el$36, _v$, _$p);
												});
												return _el$36;
											}
										}),
										(() => {
											var _el$44 = getNextElement(_tmpl$11);
											var _el$45 = _el$44.firstChild;
											var [_el$46, _el$47] = getNextMarker(_el$45.nextSibling);
											var _el$48 = _el$46.nextSibling;
											var [_el$49, _el$50] = getNextMarker(_el$48.nextSibling);
											insert(_el$44, scope((() => {
												var _c$2 = memo(() => {
													return !editing();
												});
												return () => {
													return _c$2() ? (() => {
														var _el$80 = getNextElement(_tmpl$16);
														var _el$81 = _el$80.firstChild;
														var [_el$82, _el$83] = getNextMarker(_el$81.nextSibling);
														insert(_el$80, createComponent(Switch, {
															size: "sm",
															name: "more"
														}), _el$82, _el$83);
														return _el$80;
													})() : void 0;
												};
											})()), _el$46, _el$47);
											insert(_el$44, createComponent(Button, {
												type: "submit",
												get disabled() {
													return busy();
												},
												get children() {
													return memo(() => {
														return !!editing();
													})() ? busy() ? "Saving…" : "Save" : busy() ? "Creating…" : "Create card";
												}
											}), _el$49, _el$50);
											return _el$44;
										})()
									];
								}
							}));
							insert(_el$51, scope(() => {
								return error() ?? "";
							}));
							insert(_el$52, scope(() => {
								return icons.paperclip();
							}), _el$54, _el$55);
							effect(() => {
								return {
									e: readShallow(cn("flex flex-col gap-3", step() !== "compose" && !editing() && "hidden")),
									t: error() === null,
									a: readShallow(cn("pointer-events-none absolute inset-1.5 z-20 hidden flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ring bg-background/88 text-sm font-medium text-foreground [&_svg]:size-5", dragging() && "flex"))
								};
							}, ({ e, t, a }, _p$) => {
								className(_el$34, e, _p$?.e);
								t !== _p$?.t && setAttribute(_el$51, "hidden", t);
								className(_el$52, a, _p$?.a);
							});
							return _el$34;
						})()
					];
				}
			});
		}
	});
	let repoTimer;
	createEffect(folderText, (path) => {
		clearTimeout(repoTimer);
		if (!path) {
			setRepoAnswer(null);
			return;
		}
		repoTimer = setTimeout(async () => {
			const absolute = folder.value();
			try {
				const res = await daemonFetch(`/api/git/repo?path=${encodeURIComponent(absolute)}`);
				const answer = res.ok ? await res.json() : null;
				if (folderText() !== path) return;
				setRepoAnswer(answer);
			} catch {
				if (folderText() === path) setRepoAnswer(null);
			}
			if (!worktreeToggle(repoAnswer()).enabled) setWorktreeOn(false);
		}, 250);
	});
	folder = initFolderPicker(cwd, folderList, onFolderPicked);
	setNewCard(openNewCard);
	setEditCard(openEditCard);
	return dialog;
}
export { NewCard, openEditCard, openNewCard };
