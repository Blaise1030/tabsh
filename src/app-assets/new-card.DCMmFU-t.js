import { E as template, _ as ref, a as applyRef, b as scope, d as getNextElement, f as getNextMarker, g as readShallow, h as memo, m as insert, s as className, u as effect, w as spread, x as setAttribute, y as runHydrationEvents } from "./web.dev.Cycj7s1z.js";
import { O as merge, V as flush, a as Show, c as createComponent, k as omit, n as For, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { i as daemonFetch, l as uploadFile, n as api, t as ApiError } from "./client.Bp2RwSXm.js";
import { G as usePrimitive, Gt as formInternals, Ht as bindInternals, I as createParts, Kt as hiddenInputStyle, N as cn, Qt as valueMissingMessage, V as rootScope, Vt as bindHiddenInput, W as usePart, Wt as dispatchChange, Xt as submitImplicitly, d as glyph, f as icons, j as Button, nn as keepsValueOnReset, nt as definePrimitive, p as providerIcon, q as createChange, qt as isDisabled } from "./api.DK9Bnme3.js";
import { n as DialogContent, r as DialogTitle, t as Dialog } from "./dialog.DiPgDZGM.js";
import { a as DropdownMenuRadioItem, i as DropdownMenuRadioGroup, n as DropdownMenuContent, o as DropdownMenuSeparator, s as DropdownMenuTrigger, t as DropdownMenu } from "./dropdown-menu.CdXy8ABY.js";
import { t as listen } from "./listen.FyvB8rK1.js";
import { Dt as saveSetting, E as openTab, Gt as applyCard, Kt as cardOf, L as store, St as current, Z as newTabGroup, at as setTags, ct as Popover, et as setName, lt as PopoverContent, o as setEditCard, ot as tagBadge, pt as STATUS_NAMES, ut as PopoverTrigger } from "./card-menu.ldihgk7R.js";
import { i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select.D0ndwmVm.js";
import { C as joinField, Zt as withImages, mt as checkedAttrs, qt as recentFolders, w as useFieldControl } from "./links.sQY2NVnm.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { t as isMac } from "./dom.zJtoOL51.js";
import { t as TagsPanel } from "./tags-submenu.BFnTy-i6.js";
import { c as moveToTop, f as setNewCard, v as worktreeBody, y as worktreeToggle } from "./view.BdquyKPo.js";
// node_modules/@ui-sdk/core/dist/foundation/forms/toggle-control.js
function toggleState(options) {
	const checked = options.checked ?? options.defaultChecked ?? false;
	return {
		checked,
		initial: checked,
		disabled: !!options.disabled,
		readOnly: !!options.readOnly,
		required: !!options.required,
		name: options.name,
		value: options.value ?? "on",
		form: options.form,
		formDisabled: false
	};
}
function syncToggle(options) {
	return {
		disabled: !!options.disabled,
		readOnly: !!options.readOnly,
		required: !!options.required,
		name: options.name,
		value: options.value ?? "on",
		form: options.form,
		...options.defaultChecked === void 0 ? {} : { initial: options.defaultChecked },
		...options.checked === void 0 ? {} : { checked: options.checked }
	};
}
function toggleControl({ store, element, options }, change, group) {
	const formElement = () => {
		const root = element("root");
		return formInternals(root) ? root : element("input");
	};
	const formOwner = () => {
		const root = element("root");
		return formInternals(root)?.form ?? element("input")?.form ?? group?.owner()?.formOwner();
	};
	function write(checked, details) {
		const owner = group?.owner();
		return group && owner ? group.write(owner, checked, details) : change("checked", checked, details);
	}
	function setState(checked, { reason = "imperative", event } = {}) {
		const state = store.get();
		if (isDisabled(state) || state.readOnly) return false;
		return commit(checked, {
			reason,
			event
		});
	}
	function commit(checked, details) {
		const done = write(checked, details);
		if (done && details.reason !== "restore") dispatchChange(formElement());
		return done;
	}
	return {
		getChecked: () => store.get().checked,
		setChecked: (checked, details) => setState(checked, details),
		toggle(details = {}) {
			return setState(store.get().checked !== true, details);
		},
		focus: () => element("root")?.focus(),
		form: formOwner,
		internal: {
			write: (checked) => commit(checked, { reason: "imperative" }),
			restore(saved) {
				write(saved === "indeterminate" ? "indeterminate" : saved === "true", { reason: "restore" });
			},
			reset() {
				if (group?.owner() || keepsValueOnReset(options().checked, options().defaultChecked)) return;
				change("checked", store.get().initial, { reason: "reset" });
			},
			setFormDisabled(formDisabled) {
				store.set({ formDisabled });
			},
			root: () => element("root")
		}
	};
}
var isNativeButton = (el) => el instanceof HTMLButtonElement;
var switchState = (state) => ({
	checked: state.checked === true,
	disabled: isDisabled(state),
	readOnly: state.readOnly,
	required: state.required
});
var toggleDataAttrs = (state) => ({
	...checkedAttrs(state.checked),
	"data-disabled": isDisabled(state) ? "" : void 0,
	"data-readonly": state.readOnly ? "" : void 0,
	"data-required": state.required ? "" : void 0
});
function toggleSlots(role, slot, publicState) {
	return {
		root: slot({
			...role === "checkbox" ? { role: "checkbox" } : { role: "switch" },
			focus: "tab-stop",
			state: publicState,
			attrs: (state) => ({
				type: "button",
				"aria-checked": state.checked === "indeterminate" ? "mixed" : String(state.checked),
				"aria-readonly": state.readOnly ? "true" : void 0,
				"aria-required": state.required ? "true" : void 0,
				"aria-disabled": isDisabled(state) ? "true" : void 0,
				disabled: state.disabled ? "" : void 0,
				tabindex: isDisabled(state) ? void 0 : "0",
				...toggleDataAttrs(state)
			}),
			press: ({ api }, event) => {
				event?.preventDefault();
				api.toggle({
					reason: "press",
					event
				});
			},
			on: {
				keydown: (event, { api, el }) => {
					if (event.key === "Enter") {
						event.preventDefault();
						if (!event.repeat) submitImplicitly(api.form());
					} else if (event.key === " " && !isNativeButton(el)) event.preventDefault();
				},
				keyup: (event, { api, el }) => {
					if (event.key === " " && !isNativeButton(el)) api.toggle({
						reason: "press",
						event
					});
				}
			},
			bind: (el, { api, store }) => bindInternals(el, {
				value: () => store.get().checked === true && store.get().name !== void 0 ? store.get().value : null,
				state: () => String(store.get().checked),
				restore: api.internal.restore,
				valueMissing: () => store.get().required && store.get().checked !== true,
				message: () => valueMissingMessage("checkbox"),
				reset: api.internal.reset,
				disabled: api.internal.setFormDisabled,
				subscribe: store.subscribe
			})
		}),
		input: slot({
			attrs: (state) => ({
				type: "checkbox",
				name: state.name,
				value: state.value,
				form: state.form,
				checked: state.initial === true ? "" : void 0,
				required: state.required ? "" : void 0,
				disabled: state.disabled ? "" : void 0,
				"aria-hidden": "true",
				tabindex: "-1",
				style: hiddenInputStyle
			}),
			bind: (el, { api, store }) => bindHiddenInput(el, {
				checked: () => store.get().checked === true,
				indeterminate: () => store.get().checked === "indeterminate",
				subscribe: store.subscribe,
				focus: api.focus,
				control: api.internal.root,
				activate: (event) => api.toggle({
					reason: "press",
					event
				}),
				reset: api.internal.reset,
				disabled: api.internal.setFormDisabled
			})
		})
	};
}
// node_modules/@ui-sdk/core/dist/components/switch/switch.js
var switchPrimitive = /* @__PURE__ */ definePrimitive({
	name: "switch",
	options: {
		checked: "boolean",
		defaultChecked: "boolean",
		onCheckedChange: "callback",
		disabled: "boolean",
		readOnly: "boolean",
		required: "boolean",
		name: "string",
		value: "string",
		form: "string",
		controller: "value"
	},
	state: (options) => toggleState(options),
	controlled: ["checked"],
	sync: syncToggle,
	api: (context) => toggleControl(context, createChange(context)),
	slots: (slot) => ({
		...toggleSlots("switch", slot, switchState),
		thumb: slot({
			state: switchState,
			attrs: (state) => toggleDataAttrs(state)
		})
	}),
	agent: { actions: ["setChecked"] }
});
// node_modules/@ui-sdk/solid/dist/solid/switch.jsx
var _tmpl$$1 = /* @__PURE__ */ template(`<input>`);
var parts = createParts(switchPrimitive, { thumb: "span" });
var Switch$1 = /* @__PURE__ */ rootScope(function Switch2(props) {
	const field = useFieldControl();
	const control = usePrimitive(switchPrimitive, () => ({
		checked: props.checked,
		defaultChecked: props.defaultChecked,
		onCheckedChange: props.onCheckedChange,
		disabled: props.disabled || field?.disabled(),
		readOnly: props.readOnly,
		required: props.required,
		name: props.name ?? field?.name(),
		value: props.value,
		form: props.form,
		controller: props.controller,
		debug: props.debug
	}));
	const rest = omit(props, "checked", "defaultChecked", "onCheckedChange", "disabled", "readOnly", "required", "name", "value", "form", "controller", "debug");
	const input = control.slot("input");
	return [memo(() => {
		return usePart(control, "root", void 0, joinField(field, rest, "button"), "button");
	}), (() => {
		var _el$ = getNextElement(_tmpl$$1);
		spread(_el$, input, false);
		runHydrationEvents();
		return _el$;
	})()];
});
var SwitchThumb = parts.Thumb;
// src/app/kit/switch.tsx
var Switch = (props) => {
	const rest = omit(props, "class", "children", "size");
	return createComponent(Switch$1, merge(rest, {
		get "data-size"() {
			return props.size ?? "default";
		},
		get "class"() {
			return cn("shrink-0 rounded-full border border-transparent group-has-[:focus-visible]/field-label:border-transparent group-has-[:focus-visible]/field-label:ring-0 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 peer group/switch relative inline-flex items-center justify-start p-0 transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50", props.class);
		},
		get children() {
			return createComponent(SwitchThumb, { get "class"() {
				return cn("rounded-full bg-background group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:ltr:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:ltr:translate-x-[calc(100%-2px)] group-data-[size=default]/switch:data-checked:rtl:-translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:rtl:-translate-x-[calc(100%-2px)] dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:ltr:translate-x-0 group-data-[size=sm]/switch:data-unchecked:ltr:translate-x-0 group-data-[size=default]/switch:data-unchecked:rtl:-translate-x-0 group-data-[size=sm]/switch:data-unchecked:rtl:-translate-x-0 dark:data-unchecked:bg-foreground pointer-events-none block rounded-[inherit] ring-0 transition-transform");
			} });
		}
	}));
};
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
// src/app/board/new-card.tsx
var _tmpl$ = /* @__PURE__ */ template(`<span class=truncate>`);
var _tmpl$2 = /* @__PURE__ */ template(`<span class="group relative size-18 overflow-hidden rounded-lg border border-border bg-muted"><img class="block size-full object-cover"><!$><!/>`);
var _tmpl$3 = /* @__PURE__ */ template(`<span class=truncate>Tags`);
var _tmpl$4 = /* @__PURE__ */ template(`<span class="ml-0.5 shrink-0 rounded bg-foreground/8 px-1.5 text-[.6875rem] font-medium text-muted-foreground">`);
var _tmpl$5 = /* @__PURE__ */ template(`<label class="flex cursor-default items-center justify-between gap-3 px-1.5 py-1 text-[.8125rem] has-disabled:opacity-55"><span>Mode</span><span class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><span>TUI</span><!$><!/><span>UI`);
var _tmpl$6 = /* @__PURE__ */ template(`<input class="w-full border-0 border-b border-border bg-transparent px-2 py-1.5 text-[.8125rem] text-inherit outline-none"name=cwd placeholder="Search folders or type a path…"aria-label=Folder autocomplete=off spellcheck=false>`);
var _tmpl$7 = /* @__PURE__ */ template(`<ul id=new-card-folders class="m-0 max-h-64 list-none overflow-y-auto p-0 text-[.8125rem] [&amp;>[role=option]]:cursor-default [&amp;>[role=option]]:truncate [&amp;>[role=option]]:rounded-md [&amp;>[role=option]]:px-2 [&amp;>[role=option]]:py-1.5 [&amp;>[role=option]]:hover:bg-accent [&amp;>[role=option][aria-selected=true]]:bg-accent [&amp;>[role=option][aria-selected=true]]:text-accent-foreground"role=listbox aria-label=Folders hidden>`);
var _tmpl$8 = /* @__PURE__ */ template(`<form id=new-card-form class="flex flex-col gap-3"><header class="flex items-start gap-2"><div class="flex min-w-0 flex-1 flex-wrap items-center gap-1.5"><!$><!/><span class="inline-flex text-muted-foreground [&amp;_svg]:size-3.5"aria-hidden=true></span><!$><!/></div><div class="-mt-1 -mr-1.5 flex gap-0.5"><!$><!/><!$><!/></div></header><section class="flex flex-col gap-3"><textarea name=prompt rows=2 required aria-label="First prompt"placeholder="What should the agent do?"></textarea><!$><!/></section><div class="flex flex-wrap items-center gap-1.5"><!$><!/><!$><!/><!$><!/></div><p class="new-card-error m-0 text-[.8125rem] text-destructive"role=alert></p><footer class="flex items-center gap-3"><!$><!/><input type=file accept=image/* multiple hidden><!$><!/><!$><!/></footer><div aria-hidden=true><!$><!/><span>Drop images to attach`);
var _tmpl$9 = /* @__PURE__ */ template(`<span><!$><!/><span class=truncate>`);
var _tmpl$10 = /* @__PURE__ */ template(`<div class="flex flex-wrap gap-2">`);
var _tmpl$11 = /* @__PURE__ */ template(`<label><!$><!/><span>Worktree</span><!$><!/>`);
var _tmpl$12 = /* @__PURE__ */ template(`<label class="ml-auto inline-flex cursor-pointer items-center gap-2 text-[.8125rem] text-muted-foreground"><!$><!/>Create more`);
var content;
var formEl;
var promptEl;
var cwdEl;
var folder;
var tagsPanel;
var [providers, setProviders] = syncSignal([]);
var [provider, setProvider] = syncSignal("");
var [agentMode, setAgentMode] = syncSignal("tui");
var [error, setError] = syncSignal(null);
var [open, setOpen] = syncSignal(false);
var [folderOpen, setFolderOpen] = syncSignal(false);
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
	setFolderOpen(false);
	setTagsOpen(false);
	setDragging(false);
	clearImages();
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
	const recent = recentFolders(store.sessions.map((s) => ({ card: s.card() })));
	folder.reset(recent, cardsHome());
	cwdEl.value = recent[0] ?? "";
	setFolderText(recent[0] ?? "");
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
}
function openEditCard(s) {
	setEditing(s);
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
	if (more) {
		promptEl.value = "";
		clearImages();
		promptEl.focus();
	} else close();
	await moveToTop(s, start());
}
var CHIP = "inline-flex h-7.5 min-w-0 max-w-96 items-center gap-1.5 rounded-lg border border-border bg-transparent px-2.5 text-[.8125rem] text-foreground outline-none hover:bg-accent focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-open:bg-accent [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground [&_.tag-badge]:text-xs";
var named = (icon, text) => [icon(), (() => {
	var _el$ = getNextElement(_tmpl$);
	insert(_el$, text);
	return _el$;
})()];
function Thumb(props) {
	const x = props.image;
	var _el$2 = getNextElement(_tmpl$2);
	var _el$3 = _el$2.firstChild;
	var _el$4 = _el$3.nextSibling;
	var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
	insert(_el$2, (() => {
		var _ref$ = listen("click", () => removeImage(x));
		return createComponent(Button, {
			variant: "ghost",
			size: "icon-xs",
			class: "absolute top-1 right-1 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 hover:bg-black/60 hover:text-white focus-visible:opacity-100",
			get "aria-label"() {
				return `Remove ${x.file.name}`;
			},
			ref(r$) {
				(typeof _ref$ === "function" || Array.isArray(_ref$)) && applyRef(_ref$, r$);
			},
			get children() {
				return icons.close();
			}
		});
	})(), _el$5, _el$6);
	effect(() => {
		return {
			e: x.url,
			t: x.file.name,
			a: x.file.name
		};
	}, ({ e, t, a }, _p$) => {
		e !== _p$?.e && setAttribute(_el$3, "src", e);
		t !== _p$?.t && setAttribute(_el$3, "alt", t);
		a !== _p$?.a && setAttribute(_el$3, "title", a);
	});
	return _el$2;
}
function FolderChip(props) {
	return createComponent(Popover, {
		get open() {
			return folderOpen();
		},
		onOpenChange: (next) => {
			setFolderOpen(next);
			if (!next) return;
			flush();
			requestAnimationFrame(() => {
				props.cwd.focus();
				folder.open();
			});
		},
		get children() {
			return [createComponent(PopoverTrigger, {
				"aria-label": "Folder",
				class: CHIP,
				get children() {
					return [memo(() => {
						return icons.folder();
					}), (() => {
						var _el$7 = getNextElement(_tmpl$);
						insert(_el$7, scope(() => {
							return folderText() || "Folder";
						}));
						effect(() => folderText(), (_v$) => {
							setAttribute(_el$7, "title", _v$);
						});
						return _el$7;
					})()];
				}
			}), (() => {
				var _ref$2 = listen("keydown", (e) => {
					if (e.key !== "Escape" && !(e.key === "Enter" && !e.isComposing && props.list.hidden)) return;
					e.preventDefault();
					e.stopPropagation();
					setFolderOpen(false);
				}, { capture: true });
				return createComponent(PopoverContent, {
					"aria-label": "Folder",
					align: "start",
					keepMounted: true,
					initialFocus: () => props.cwd,
					class: "w-96 max-w-[calc(100vw-2rem)] gap-1 p-1",
					ref(r$) {
						(typeof _ref$2 === "function" || Array.isArray(_ref$2)) && applyRef(_ref$2, r$);
					},
					get children() {
						return [memo(() => {
							return props.cwd;
						}), memo(() => {
							return props.list;
						})];
					}
				});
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
						})() ? pickedTags().map((t) => tagBadge(t)) : getNextElement(_tmpl$3);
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
				class: CHIP,
				get children() {
					return [
						memo(() => {
							return providerIcon(prov()?.command ?? "")();
						}),
						(() => {
							var _el$9 = getNextElement(_tmpl$);
							insert(_el$9, scope(() => {
								return provider() || "Agent";
							}));
							return _el$9;
						})(),
						(() => {
							var _el$10 = getNextElement(_tmpl$4);
							insert(_el$10, () => {
								return agentMode() === "ui" ? "UI" : "TUI";
							});
							return _el$10;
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
							var _el$11 = getNextElement(_tmpl$5);
							var _el$13 = _el$11.firstChild.nextSibling;
							var _el$14 = _el$13.firstChild;
							var _el$15 = _el$14.nextSibling;
							var [_el$16, _el$17] = getNextMarker(_el$15.nextSibling);
							var _el$18 = _el$16.nextSibling;
							insert(_el$13, createComponent(Switch, {
								size: "sm",
								"aria-label": "UI mode",
								get checked() {
									return agentMode() === "ui";
								},
								get disabled() {
									return !canUseUi(prov());
								},
								onCheckedChange: (on) => setAgentMode(on && canUseUi(prov()) ? "ui" : "tui")
							}), _el$16, _el$17);
							effect(() => {
								return {
									e: readShallow(agentMode() === "tui" ? "font-medium text-foreground" : ""),
									t: readShallow(agentMode() === "ui" ? "font-medium text-foreground" : "")
								};
							}, ({ e, t }, _p$) => {
								className(_el$14, e, _p$?.e);
								className(_el$18, t, _p$?.t);
							});
							return _el$11;
						})()
					];
				}
			})];
		}
	});
}
function NewCard() {
	const cwd = (() => {
		var _el$19 = getNextElement(_tmpl$6);
		var _ref$3 = listen("input", () => setFolderText(cwd.value));
		(typeof _ref$3 === "function" || Array.isArray(_ref$3)) && ref(() => {
			return _ref$3;
		}, _el$19);
		return _el$19;
	})();
	cwdEl = cwd;
	const folderList = getNextElement(_tmpl$7);
	tagsPanel = TagsPanel(() => pickedTags(), (next) => setPickedTags(next), () => setTagsOpen(false));
	let files;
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
				initialFocus: () => promptEl,
				get "class"() {
					return cn("w-[min(44rem,100%-2rem)] max-w-none gap-3 overflow-visible rounded-[calc(var(--radius)+6px)] px-4 pt-3.5 pb-4 sm:max-w-none", big() && "w-[min(64rem,100%-2rem)]", "max-[799px]:top-auto max-[799px]:bottom-(--keyboard,0px) max-[799px]:left-0 max-[799px]:max-h-[calc(92dvh-var(--keyboard,0px))] max-[799px]:w-full max-[799px]:translate-0 max-[799px]:rounded-b-none max-[799px]:pt-5.5 max-[799px]:pb-[calc(1rem+max(0px,env(safe-area-inset-bottom)-var(--keyboard,0px)))] max-[799px]:before:absolute max-[799px]:before:top-1.5 max-[799px]:before:left-1/2 max-[799px]:before:h-1 max-[799px]:before:w-9 max-[799px]:before:-translate-x-1/2 max-[799px]:before:rounded-sm max-[799px]:before:bg-border max-[799px]:before:content-['']");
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
					return [createComponent(DialogTitle, {
						class: "sr-only",
						get children() {
							return editing() ? "Edit card" : "New card";
						}
					}), (() => {
						var _el$21 = getNextElement(_tmpl$8);
						var _el$22 = _el$21.firstChild;
						var _el$23 = _el$22.firstChild;
						var _el$24 = _el$23.firstChild;
						var [_el$25, _el$26] = getNextMarker(_el$24.nextSibling);
						var _el$27 = _el$25.nextSibling;
						var _el$28 = _el$27.nextSibling;
						var [_el$29, _el$30] = getNextMarker(_el$28.nextSibling);
						var _el$31 = _el$23.nextSibling;
						var _el$32 = _el$31.firstChild;
						var [_el$33, _el$34] = getNextMarker(_el$32.nextSibling);
						var _el$35 = _el$33.nextSibling;
						var [_el$36, _el$37] = getNextMarker(_el$35.nextSibling);
						var _el$38 = _el$22.nextSibling;
						var _el$39 = _el$38.firstChild;
						var _el$40 = _el$39.nextSibling;
						var [_el$41, _el$42] = getNextMarker(_el$40.nextSibling);
						var _el$43 = _el$38.nextSibling;
						var _el$44 = _el$43.firstChild;
						var [_el$45, _el$46] = getNextMarker(_el$44.nextSibling);
						var _el$47 = _el$45.nextSibling;
						var [_el$48, _el$49] = getNextMarker(_el$47.nextSibling);
						var _el$50 = _el$48.nextSibling;
						var [_el$51, _el$52] = getNextMarker(_el$50.nextSibling);
						var _el$53 = _el$43.nextSibling;
						var _el$54 = _el$53.nextSibling;
						var _el$55 = _el$54.firstChild;
						var [_el$56, _el$57] = getNextMarker(_el$55.nextSibling);
						var _el$58 = _el$56.nextSibling;
						var _el$59 = _el$58.nextSibling;
						var [_el$60, _el$61] = getNextMarker(_el$59.nextSibling);
						var _el$62 = _el$60.nextSibling;
						var [_el$63, _el$64] = getNextMarker(_el$62.nextSibling);
						var _el$65 = _el$54.nextSibling;
						var _el$66 = _el$65.firstChild;
						var [_el$67, _el$68] = getNextMarker(_el$66.nextSibling);
						_el$21.addEventListener("submit", submit);
						ref(() => {
							return (el) => {
								formEl = el;
							};
						}, _el$21);
						insert(_el$23, scope((() => {
							var _c$ = memo(() => {
								return !editing();
							});
							return () => {
								return _c$() ? createComponent(FolderChip, {
									cwd,
									list: folderList
								}) : (() => {
									var _el$70 = getNextElement(_tmpl$9);
									var _el$71 = _el$70.firstChild;
									var [_el$72, _el$73] = getNextMarker(_el$71.nextSibling);
									var _el$74 = _el$72.nextSibling;
									insert(_el$70, scope(() => {
										return icons.folder();
									}), _el$72, _el$73);
									insert(_el$74, scope(() => {
										return folderText();
									}));
									effect(() => {
										return {
											e: readShallow(cn(CHIP, "cursor-default text-muted-foreground hover:bg-transparent")),
											t: folderText()
										};
									}, ({ e, t }, _p$) => {
										className(_el$70, e, _p$?.e);
										t !== _p$?.t && setAttribute(_el$70, "title", t);
									});
									return _el$70;
								})();
							};
						})()), _el$25, _el$26);
						insert(_el$27, scope(() => {
							return icons.chevronRight();
						}));
						insert(_el$23, createComponent(AgentMenu, {}), _el$29, _el$30);
						insert(_el$31, (() => {
							var _ref$4 = listen("click", () => setBig(!big()));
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
									(typeof _ref$4 === "function" || Array.isArray(_ref$4)) && applyRef(_ref$4, r$);
								},
								get children() {
									return memo(() => {
										return !!big();
									})() ? icons.shrink() : icons.expand();
								}
							});
						})(), _el$33, _el$34);
						insert(_el$31, (() => {
							var _ref$5 = listen("click", close);
							return createComponent(Button, {
								variant: "ghost",
								size: "icon-sm",
								value: "cancel",
								"aria-label": "Close",
								ref(r$) {
									(typeof _ref$5 === "function" || Array.isArray(_ref$5)) && applyRef(_ref$5, r$);
								},
								get children() {
									return icons.close();
								}
							});
						})(), _el$36, _el$37);
						_el$39.addEventListener("paste", (e) => {
							const pasted = [...e.clipboardData?.files ?? []].filter(isImage);
							if (!pasted.length) return;
							e.preventDefault();
							addImages(pasted);
						});
						ref(() => {
							return [(el) => {
								promptEl = el;
							}, listen("keydown", (e) => {
								if (e.key === "Enter" && (isMac ? e.metaKey : e.ctrlKey)) {
									e.preventDefault();
									formEl.requestSubmit();
								}
							})];
						}, _el$39);
						insert(_el$38, scope((() => {
							var _c$2 = memo(() => {
								return !!images().length;
							});
							return () => {
								return _c$2() ? (() => {
									var _el$75 = getNextElement(_tmpl$10);
									insert(_el$75, createComponent(For, {
										get each() {
											return images();
										},
										children: (x) => createComponent(Thumb, { image: x })
									}));
									return _el$75;
								})() : void 0;
							};
						})()), _el$41, _el$42);
						insert(_el$43, scope((() => {
							var _c$3 = memo(() => {
								return !editing();
							});
							return () => {
								return _c$3() ? createComponent(ColumnChip, {}) : void 0;
							};
						})()), _el$45, _el$46);
						insert(_el$43, createComponent(TagsChip, {}), _el$48, _el$49);
						insert(_el$43, scope((() => {
							var _c$4 = memo(() => {
								return !editing();
							});
							return () => {
								return _c$4() ? (() => {
									var _el$76 = getNextElement(_tmpl$11);
									var _el$77 = _el$76.firstChild;
									var [_el$78, _el$79] = getNextMarker(_el$77.nextSibling);
									var _el$81 = _el$78.nextSibling.nextSibling;
									var [_el$82, _el$83] = getNextMarker(_el$81.nextSibling);
									insert(_el$76, createComponent(Switch, {
										size: "sm",
										"aria-label": "Worktree",
										get disabled() {
											return !worktreeToggle(repoAnswer()).enabled;
										},
										get checked() {
											return worktreeOn();
										},
										onCheckedChange: (on) => setWorktreeOn(on)
									}), _el$78, _el$79);
									insert(_el$76, createComponent(Show, {
										get when() {
											return worktreeToggle(repoAnswer()).branchLabel;
										},
										children: (label) => (() => {
											var _el$84 = getNextElement(_tmpl$);
											insert(_el$84, scope(() => {
												return label();
											}));
											return _el$84;
										})()
									}), _el$82, _el$83);
									effect(() => readShallow(cn(CHIP, "cursor-text")), (_v$, _$p) => {
										className(_el$76, _v$, _$p);
									});
									return _el$76;
								})() : void 0;
							};
						})()), _el$51, _el$52);
						insert(_el$53, scope(() => {
							return error() ?? "";
						}));
						insert(_el$54, (() => {
							var _ref$6 = listen("click", () => files.click());
							return createComponent(Button, {
								variant: "outline",
								size: "icon",
								"aria-label": "Attach images",
								title: "Attach images (or drop them here)",
								ref(r$) {
									(typeof _ref$6 === "function" || Array.isArray(_ref$6)) && applyRef(_ref$6, r$);
								},
								get children() {
									return icons.paperclip();
								}
							});
						})(), _el$56, _el$57);
						_el$58.addEventListener("change", () => {
							addImages(files.files ?? []);
							files.value = "";
						});
						var _ref$7 = files;
						typeof _ref$7 === "function" || Array.isArray(_ref$7) ? ref(() => {
							return _ref$7;
						}, _el$58) : files = _el$58;
						insert(_el$54, scope((() => {
							var _c$5 = memo(() => {
								return !editing();
							});
							return () => {
								return _c$5() ? (() => {
									var _el$85 = getNextElement(_tmpl$12);
									var _el$86 = _el$85.firstChild;
									var [_el$87, _el$88] = getNextMarker(_el$86.nextSibling);
									insert(_el$85, createComponent(Switch, {
										size: "sm",
										name: "more"
									}), _el$87, _el$88);
									return _el$85;
								})() : void 0;
							};
						})()), _el$60, _el$61);
						insert(_el$54, createComponent(Button, {
							type: "submit",
							get "class"() {
								return editing() ? "ml-auto" : "";
							},
							get disabled() {
								return busy();
							},
							get children() {
								return memo(() => {
									return !!editing();
								})() ? busy() ? "Saving…" : "Save" : busy() ? "Creating…" : "Create card";
							}
						}), _el$63, _el$64);
						insert(_el$65, scope(() => {
							return icons.paperclip();
						}), _el$67, _el$68);
						effect(() => {
							return {
								e: readShallow(cn("max-h-[50vh] min-h-[calc(2lh+.5rem)] w-full resize-none border-0 bg-transparent py-1 text-[1.0625rem] leading-normal text-inherit outline-none [field-sizing:content] placeholder:text-muted-foreground", big() && "min-h-64 max-h-[65vh] max-[799px]:min-h-[calc(2lh+.5rem)] max-[799px]:max-h-[50vh]")),
								t: error() === null,
								a: readShallow(cn("pointer-events-none absolute inset-1.5 z-20 hidden flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-ring bg-background/88 text-sm font-medium text-foreground [&_svg]:size-5", dragging() && "flex"))
							};
						}, ({ e, t, a }, _p$) => {
							className(_el$39, e, _p$?.e);
							t !== _p$?.t && setAttribute(_el$53, "hidden", t);
							className(_el$65, a, _p$?.a);
						});
						return _el$21;
					})()];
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
	folder = initFolderPicker(cwd, folderList, () => {
		setFolderText(cwd.value);
		setFolderOpen(false);
	});
	setNewCard(openNewCard);
	setEditCard(openEditCard);
	return dialog;
}
export { NewCard, openEditCard, openNewCard };
