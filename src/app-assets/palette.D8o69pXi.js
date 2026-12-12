import { D as template, S as setAttribute, d as effect, f as getNextElement, g as memo, h as insert, p as getNextMarker, s as claimElement, w as setStyleProperty, x as scope } from "./web.dev.CAipSST6.js";
import { U as getOwner, V as flush, a as Show, c as createComponent, d as createMemo, n as For } from "./solid.dev.0vK90Kku.js";
import { E as boardViews, T as applyView, _ as setBoardLayout, b as toggleBoard, w as activeViewId } from "./view.CDLBkYiG.js";
import { f as focusAgentSurface, q as STATUS_NAMES } from "./mic-button.BIbYRuUm.js";
import { i as daemonFetch, t as ApiError, y as pageRow } from "./client.Cm1aOBo6.js";
import { At as comboProblem, Bt as PAGE, Ft as FONT_SIZES, It as THEMES, Lt as TYPING_SOUNDS, Nt as CARD_SOUNDS, Ot as providerNameProblem, Pt as FONTS, S as isChatCard, St as saveSetting, U as store, Vt as linkTo, _t as current, gt as applySettings, ht as KEYBINDINGS, jt as keyLabel, kt as comboFromEvent, ot as renameSession, wt as setPreviewing } from "./card-menu.DrtW5Ol5.js";
import { a as CommandInput, i as CommandGroupLabel, n as CommandEmpty, o as CommandItem, r as CommandGroup, s as CommandList, t as Command } from "./command.Bc6JHvlZ.js";
import { i as DialogTitle, n as DialogContent, t as Dialog } from "./dialog.c0466MUx.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { c as isLeavingPalette, i as backPastPalette, l as isPaletteEntry, o as go, r as back, s as here, u as leaveTo } from "./hugeicons.ChDgbBeh.js";
import { E as previewChime, S as sessionMatches, b as parseQuery, d as searchFiles, f as toggleExplorer, o as closeSelectedFile, r as showWelcome, v as visits, x as recentFirst, y as itemMatches } from "./welcome.D0ywai2d.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { h as previewSound } from "./steps.COG1mOoM.js";
import { d as isMac } from "./api.BppvIBa4.js";
import { n as icons, r as providerIcon, t as glyph } from "./icons.DlYY-y4F.js";
// src/app/remote/model.ts
var TAILSCALE_DOWNLOAD = "https://tailscale.com/download";
var DOWNLOAD_LABEL = "download page";
function tailscaleDownloadLink(message) {
	const at = message.indexOf(DOWNLOAD_LABEL);
	if (at < 0) return null;
	return {
		before: message.slice(0, at),
		label: DOWNLOAD_LABEL,
		href: TAILSCALE_DOWNLOAD,
		after: message.slice(at + 13)
	};
}
function remoteScreen(info) {
	if (info === "forbidden") return "forbidden";
	if (info.host !== null) return "host";
	if (info.address === null) return "no-tailscale";
	return info.enabled ? "on" : "off";
}
function remoteMessage(info) {
	switch (remoteScreen(info)) {
		case "forbidden": return "Open this on the Mac running tabsh.";
		case "host": return `tabsh already listens on ${info.host}. Sharing is set by HOST.`;
		case "no-tailscale": return "Install Tailscale on this Mac and the other device, sign both in to the same account, then reopen this. Get it from the download page.";
		default: return null;
	}
}
function lastSeen(device, now) {
	if (device.last_seen === null) return "Not used yet";
	const seconds = Math.max(0, now - device.last_seen);
	if (seconds < 60) return "Just now";
	if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
	if (seconds < 86400) return `${Math.floor(seconds / 3600)} h ago`;
	return `${Math.floor(seconds / 86400)} d ago`;
}
// src/app/remote/api.ts
async function call(method, path, body) {
	const res = await daemonFetch(`/api/remote${path}`, {
		method,
		headers: body === void 0 ? {} : { "Content-Type": "application/json" },
		body: body === void 0 ? void 0 : JSON.stringify(body)
	});
	if (!res.ok) throw new ApiError(`${method} /api/remote${path}: ${res.status}`, res.status);
	return res;
}
async function getRemote() {
	try {
		return await (await call("GET", "")).json();
	} catch (e) {
		if (e instanceof ApiError && e.status === 403) return "forbidden";
		throw e;
	}
}
async function setSharing(enabled) {
	return (await call("PUT", "", { enabled })).json();
}
async function addDevice(name) {
	return (await call("POST", "/devices", { name })).json();
}
async function revokeDevice(id) {
	await call("DELETE", `/devices/${encodeURIComponent(id)}`);
}
// src/app/remote/qr.ts
var NS = "http://www.w3.org/2000/svg";
var QUIET = 4;
async function qrSvg(text) {
	const { encode } = await __vitePreload(async () => {
		const { encode } = await import("./dist.CYvTPit2.js");
		return { encode };
	}, []);
	const { size, data } = encode(text, { border: 0 });
	const full = size + 8;
	const svg = document.createElementNS(NS, "svg");
	svg.setAttribute("viewBox", `0 0 ${full} ${full}`);
	svg.setAttribute("shape-rendering", "crispEdges");
	svg.setAttribute("role", "img");
	svg.setAttribute("aria-label", "QR code for the device link");
	const ground = document.createElementNS(NS, "rect");
	ground.setAttribute("width", String(full));
	ground.setAttribute("height", String(full));
	ground.setAttribute("fill", "#fff");
	svg.append(ground);
	data.forEach((row, y) => {
		row.forEach((dark, x) => {
			if (!dark) return;
			const rect = document.createElementNS(NS, "rect");
			rect.setAttribute("x", String(x + QUIET));
			rect.setAttribute("y", String(y + QUIET));
			rect.setAttribute("width", "1");
			rect.setAttribute("height", "1");
			rect.setAttribute("fill", "#000");
			svg.append(rect);
		});
	});
	return svg;
}
// src/app/remote/share.ts
var EMPTY = {
	info: null,
	problem: null,
	busy: false,
	added: null
};
var view = EMPTY;
var session = 0;
var changed = () => {};
var remoteView = () => view;
function onRemoteChange(fn) {
	changed = fn;
}
function set(next) {
	view = {
		...view,
		...next
	};
	changed();
}
function failure(e) {
	return e instanceof ApiError ? `That did not work (${e.status}).` : "Could not reach tabsh.";
}
function forgetRemote() {
	session++;
	view = EMPTY;
}
async function loadRemote() {
	const at = session;
	try {
		const info = await getRemote();
		if (at === session) set({ info });
	} catch (e) {
		if (at === session) set({ problem: failure(e) });
	}
}
async function change(work) {
	if (view.busy) return;
	const at = session;
	set({
		busy: true,
		problem: null
	});
	let problem = null;
	try {
		await work(at);
	} catch (e) {
		problem = failure(e);
	}
	if (at !== session) return;
	await loadRemote();
	if (at !== session) return;
	set({
		busy: false,
		problem: problem ?? view.problem
	});
}
var toggleSharing = () => change(async (at) => {
	const on = view.info !== null && view.info !== "forbidden" && view.info.enabled;
	const info = await setSharing(!on);
	if (at === session) set({
		info,
		added: on ? null : view.added
	});
});
var addRemoteDevice = (name) => change(async (at) => {
	set({ added: null });
	const device = await addDevice(name);
	if (at !== session) return;
	set({ added: {
		id: device.id,
		url: device.url,
		qr: null
	} });
	try {
		const qr = await qrSvg(device.url);
		if (at === session && view.added?.id === device.id) set({ added: {
			...view.added,
			qr
		} });
	} catch {
		if (at === session) set({ problem: "Could not draw the QR code. Use the link instead." });
	}
});
var revokeRemoteDevice = (id) => change(async (at) => {
	await revokeDevice(id);
	if (at === session && view.added?.id === id) set({ added: null });
});
// src/app/ui/about.ts
var aboutRows = null;
function uptime(up) {
	return up < 60 ? `${up}s` : up < 3600 ? `${Math.floor(up / 60)}m` : `${Math.floor(up / 3600)}h ${Math.floor(up % 3600 / 60)}m`;
}
async function loadAbout() {
	const info = await daemonFetch("/api/about").then((r) => r.json()).catch(() => null);
	aboutRows = info ? [
		["Version", info.version],
		["Shell", info.shell],
		["State", info.state_path],
		["Uptime", uptime(info.uptime_secs)],
		["Sessions", `${info.sessions_running} running, ${info.sessions_total} total`],
		["Built with", "Rust · axum · xterm.js · Solid UI"]
	] : [];
}
// src/app/ui/performance.ts
var UNITS = [
	[1024 ** 3, "GB"],
	[1024 ** 2, "MB"],
	[1024, "KB"],
	[1, "B"]
];
function formatAmount(n) {
	const rounded = n >= 10 || Number.isInteger(n) ? Math.round(n) : Math.round(n * 10) / 10;
	return Number.isInteger(rounded) ? String(Math.round(rounded)) : String(rounded);
}
function formatMemory(bytes) {
	const [unit, label] = UNITS.find(([size]) => bytes >= size) ?? [1, "B"];
	return `${formatAmount(bytes / unit)} ${label}`;
}
function formatCpu(percent) {
	const rounded = percent >= 10 ? Math.round(percent) : Math.round(percent * 10) / 10;
	return `${Number.isInteger(rounded) ? String(Math.round(rounded)) : String(rounded)}%`;
}
function performanceRows(info) {
	return [["RAM", formatMemory(info.total.memory_bytes)], ["CPU", formatCpu(info.total.cpu_percent)]];
}
// src/app/palette/pages.ts
var BOARD_LAYOUT_ROWS = [
	["columns", "Columns"],
	["list", "List"],
	["focus", "Focus"]
];
var keyIds = Object.keys(KEYBINDINGS);
var GROUPINGS = {
	none: "No grouping",
	repo: "By repo",
	tag: "By tag"
};
function pages(ctx) {
	const { saved } = current;
	return {
		root: () => ({
			placeholder: `Search sessions and settings…  (> for sessions only)`,
			groups: [
				...ctx.sessions.length ? [{
					heading: "Sessions",
					items: ctx.sessions.map((s) => ({
						label: s.title,
						icon: () => glyph(s.status),
						hint: STATUS_NAMES[s.status],
						session: s,
						run: () => ctx.goToSession(s.id)
					}))
				}] : [],
				{
					heading: "Appearance",
					items: [
						{
							label: "Theme…",
							icon: icons.theme,
							hint: THEMES[saved.theme].name,
							keywords: "color colour scheme dark light",
							go: "theme"
						},
						{
							label: "Font…",
							icon: icons.font,
							hint: FONTS[saved.font].name,
							keywords: "typeface family",
							go: "font"
						},
						{
							label: "Font size…",
							icon: icons.size,
							hint: `${saved.fontSize}px`,
							keywords: "zoom text bigger smaller",
							go: "fontSize"
						}
					]
				},
				{
					heading: "Sound",
					items: [
						{
							label: "Typing sound…",
							icon: icons.sound,
							hint: TYPING_SOUNDS[saved.typingSound],
							keywords: "keyboard click clack audio mute",
							go: "typingSound"
						},
						{
							label: "Needs input sound…",
							icon: icons.sound,
							hint: CARD_SOUNDS[saved.needsInputSound],
							keywords: "notification alert chime board card waiting audio mute",
							go: "needsInputSound"
						},
						{
							label: "Completed sound…",
							icon: icons.sound,
							hint: CARD_SOUNDS[saved.completedSound],
							keywords: "notification alert chime board card done finished audio mute",
							go: "completedSound"
						}
					]
				},
				{
					heading: "Tabs",
					items: [
						...ctx.activeId !== null ? [{
							label: "Rename session…",
							icon: icons.edit,
							hint: ctx.sessions.find((s) => s.id === ctx.activeId)?.title,
							keywords: "rename title name tab card",
							go: `rename:${ctx.activeId}`
						}] : [],
						...ctx.page === "board" ? [{
							label: "Toggle board",
							icon: icons.boardPage,
							hint: keyLabel(saved.keyToggleBoard, isMac),
							keywords: "kanban cards tasks status overview",
							run: ctx.toggleBoard
						}] : [],
						{
							label: pageRow(ctx.page).label,
							icon: icons.boardPage,
							keywords: "factory board page features specs plans gates approve ai sdlc",
							run: () => ctx.goToPage(pageRow(ctx.page).to)
						},
						...ctx.page === "board" ? [
							...BOARD_LAYOUT_ROWS.map(([layout, name]) => ({
								label: `Board layout: ${name}`,
								icon: icons.boardPage,
								hint: saved.boardLayout === layout ? "Active" : void 0,
								keywords: "kanban list rows columns vertical view focus needs input",
								run: () => ctx.setBoardLayout(layout)
							})),
							...ctx.views.map((v) => ({
								label: `View: ${v.name}`,
								icon: icons.listFilter,
								hint: v.id === ctx.activeView ? "Active" : void 0,
								keywords: "board filter saved query view",
								run: () => ctx.applyView(v.id)
							})),
							...ctx.activeView ? [{
								label: "Clear view",
								icon: icons.listFilter,
								keywords: "board filter saved query view reset all cards",
								run: () => ctx.applyView(null)
							}] : []
						] : [],
						{
							label: "Group tabs…",
							icon: icons.group,
							hint: GROUPINGS[saved.tabGrouping],
							keywords: "tags repos projects collapse filter",
							go: "tabGrouping"
						}
					]
				},
				{
					heading: "Navigate",
					items: [{
						label: "Go back",
						icon: icons.back,
						hint: keyLabel(saved.keyBack, isMac),
						keywords: KEYBINDINGS.keyBack.keywords,
						disabled: !ctx.canGoBack,
						run: ctx.canGoBack ? ctx.goBack : void 0
					}]
				},
				{
					heading: "Agents",
					items: [{
						label: "Agent providers…",
						icon: icons.agent,
						hint: saved.providers.map((p) => p.name).join(", "),
						keywords: "agent provider command resume acp startup launch claude codex gemini opencode new card",
						go: "providers"
					}]
				},
				{
					heading: "Files",
					items: [
						{
							label: "Toggle file explorer",
							icon: icons.explorer,
							hint: keyLabel(saved.keyToggleExplorer, isMac),
							keywords: "files sidebar tree folders project",
							run: ctx.toggleExplorer
						},
						{
							label: "Search files",
							icon: icons.explorer,
							hint: keyLabel(saved.keySearchFiles, isMac),
							keywords: "find filter name tree explorer",
							run: ctx.searchFiles
						},
						...ctx.hasFile ? [{
							label: "Close file",
							icon: icons.info,
							keywords: "pane editor hide",
							run: ctx.closeFile
						}] : []
					]
				},
				{
					heading: "Keybindings",
					items: keyIds.map((id) => ({
						label: `${KEYBINDINGS[id].name}…`,
						icon: icons.keybinding,
						hint: keyLabel(saved[id], isMac),
						keywords: `shortcut hotkey keybinding keyboard ${KEYBINDINGS[id].keywords} ${keyLabel(saved[id], isMac, true)}`,
						go: id
					}))
				},
				{
					heading: "Help",
					items: [
						...ctx.page === "board" ? [{
							label: "Show welcome",
							icon: icons.preview,
							keywords: "onboarding tour intro",
							run: ctx.showWelcome
						}] : [],
						{
							label: "Open on another device…",
							icon: icons.info,
							keywords: "phone tablet tailscale remote qr share pair",
							go: "remote"
						},
						{
							label: "Performance…",
							icon: icons.activity,
							keywords: "cpu ram memory usage stats",
							go: "performance"
						},
						{
							label: "About tabsh…",
							icon: icons.info,
							keywords: "version info uptime shell",
							go: "about"
						}
					]
				}
			]
		}),
		providers: () => ({
			placeholder: "Search providers…",
			groups: [{
				heading: "Agent providers",
				items: saved.providers.map((p, i) => ({
					label: p.name,
					icon: providerIcon(p.command),
					hint: p.command,
					keywords: `${p.command} ${p.resume}`,
					go: `provider:${i}`
				}))
			}, ...saved.providers.length < 12 ? [{
				heading: "New",
				items: [{
					label: "Add provider…",
					icon: icons.plus,
					keywords: "new create custom agent",
					edit: {
						value: "",
						placeholder: "Name the provider, then Enter  (Esc to cancel)",
						save: (name) => {
							const problem = providerNameProblem(saved.providers, -1, name);
							if (problem) return { problem };
							const n = name.trim();
							const p = {
								name: n,
								command: `${n.toLowerCase()} {prompt}`,
								resume: ""
							};
							saveSetting("providers", [...saved.providers, p]);
							return { next: `provider:${saved.providers.length}` };
						}
					}
				}]
			}] : []]
		}),
		performance: () => ({
			placeholder: "Search performance…",
			groups: [{
				heading: "Performance",
				items: ctx.performance === null ? [{
					label: "Loading…",
					disabled: true
				}] : ctx.performance.length ? ctx.performance.map(([label, value]) => ({
					label,
					hint: value,
					keywords: value,
					copy: value
				})) : [{
					label: "Could not reach the tabsh daemon.",
					disabled: true
				}]
			}]
		}),
		about: () => ({
			placeholder: "Search about tabsh…",
			groups: [{
				heading: "About tabsh",
				items: ctx.about === null ? [{
					label: "Loading…",
					disabled: true
				}] : ctx.about.length ? ctx.about.map(([label, value]) => ({
					label,
					hint: value,
					keywords: value,
					copy: value
				})) : [{
					label: "Could not reach the tabsh daemon.",
					disabled: true
				}]
			}]
		}),
		remote: () => remotePage(ctx),
		...Object.fromEntries(ctx.sessions.map((s) => [`rename:${s.id}`, () => ({
			placeholder: "",
			groups: [],
			edit: {
				value: s.title,
				placeholder: "Name, then Enter  (Esc to cancel)",
				save: (name) => {
					const v = name.trim();
					if (!v) return { problem: "The name can’t be empty" };
					ctx.renameSession(s.id, v);
					return { next: null };
				}
			}
		})])),
		...Object.fromEntries(remoteDevices(ctx.remote).map((d) => [`remote:${d.id}`, () => ({
			placeholder: `${d.name}…`,
			groups: [{
				heading: d.name,
				items: [{
					label: "Revoke",
					icon: icons.trash,
					hint: lastSeen(d, Date.now() / 1e3),
					keywords: "remove delete forget unpair",
					run: () => ctx.revokeDevice(d.id),
					go: "remote"
				}]
			}]
		})])),
		...Object.fromEntries(saved.providers.map((_, i) => [`provider:${i}`, () => providerPage(saved.providers, i)])),
		theme: () => {
			const entries = Object.entries(THEMES);
			const item = ([id, t]) => ({
				label: t.name,
				key: "theme",
				value: id,
				swatch: t.colors
			});
			return {
				placeholder: "Search themes…",
				groups: [
					{
						heading: "System",
						items: entries.filter(([, t]) => t.system).map(item)
					},
					{
						heading: "Dark",
						items: entries.filter(([, t]) => !t.system && !t.light).map(item)
					},
					{
						heading: "Light",
						items: entries.filter(([, t]) => !t.system && t.light).map(item)
					}
				]
			};
		},
		font: () => ({
			placeholder: "Search fonts…",
			groups: [{
				heading: "Font",
				items: Object.entries(FONTS).map(([id, f]) => ({
					label: f.name,
					key: "font",
					value: id,
					hint: f.google ? "Google Fonts" : "System"
				}))
			}]
		}),
		typingSound: () => ({
			placeholder: "Search…",
			groups: [{
				heading: "Typing sound",
				items: Object.entries(TYPING_SOUNDS).map(([id, name]) => ({
					label: name,
					key: "typingSound",
					value: id
				}))
			}]
		}),
		...Object.fromEntries(["needsInputSound", "completedSound"].map((key) => [key, () => ({
			placeholder: "Search…",
			groups: [{
				heading: key === "needsInputSound" ? "Needs input sound" : "Completed sound",
				items: Object.entries(CARD_SOUNDS).map(([id, name]) => ({
					label: name,
					key,
					value: id
				}))
			}]
		})])),
		fontSize: () => ({
			placeholder: "Search sizes…",
			groups: [{
				heading: "Font size",
				items: FONT_SIZES.map((n) => ({
					label: `${n}px`,
					key: "fontSize",
					value: n
				}))
			}]
		}),
		tabGrouping: () => ({
			placeholder: "Group tabs…",
			groups: [{
				heading: "Group tabs",
				items: Object.entries(GROUPINGS).map(([value, label]) => ({
					label,
					key: "tabGrouping",
					value
				}))
			}]
		}),
		...Object.fromEntries(keyIds.map((id) => [id, () => {
			const { presets } = KEYBINDINGS[id];
			const combos = presets.includes(saved[id]) ? presets : [...presets, saved[id]];
			return {
				placeholder: "Search shortcuts…",
				groups: [{
					heading: KEYBINDINGS[id].name,
					items: combos.map((combo) => ({
						label: keyLabel(combo, isMac),
						key: id,
						value: combo,
						keywords: keyLabel(combo, isMac, true)
					}))
				}, {
					heading: "Custom",
					items: [{
						label: "Record shortcut…",
						icon: icons.keybinding,
						keywords: "custom record press new other",
						record: id
					}]
				}]
			};
		}]))
	};
}
function providerPage(list, i) {
	const p = list[i];
	const self = `provider:${i}`;
	const put = (changes) => saveSetting("providers", list.map((q, j) => {
		if (j !== i) return q;
		const next = {
			...q,
			...changes
		};
		if (changes.acp !== void 0 && !changes.acp) delete next.acp;
		return next;
	}));
	const command = (field, placeholder) => ({
		value: p[field] ?? "",
		placeholder,
		save: (value) => {
			const v = value.trim();
			if (field === "command" && !v) return { problem: "The startup command can’t be empty" };
			put({ [field]: v });
			return { next: self };
		}
	});
	return {
		placeholder: `${p.name}…`,
		groups: [{
			heading: p.name,
			items: [
				{
					label: "Name…",
					icon: icons.edit,
					hint: p.name,
					keywords: "rename title",
					edit: {
						value: p.name,
						placeholder: "Name, then Enter  (Esc to cancel)",
						save: (name) => {
							const problem = providerNameProblem(list, i, name);
							if (problem) return { problem };
							put({ name: name.trim() });
							if (current.saved.agentProvider === p.name) saveSetting("agentProvider", name.trim());
							return { next: self };
						}
					}
				},
				{
					label: "Startup command…",
					icon: icons.edit,
					hint: p.command,
					keywords: "launch start run command prompt",
					edit: command("command", "{prompt} is the card’s first prompt, {session} a conversation id tabsh picks; Enter saves  (Esc to cancel)")
				},
				{
					label: "Resume command…",
					icon: icons.edit,
					hint: p.resume || "None",
					keywords: "resume restart continue session restore",
					edit: command("resume", "{session} is the conversation (tabsh’s, or what its hooks report); empty for none  (Esc to cancel)")
				},
				{
					label: "ACP command…",
					icon: icons.edit,
					hint: p.acp || "None — UI mode stays off",
					keywords: "acp ui mode chat agent client protocol",
					edit: command("acp", "Command that speaks ACP for UI-mode cards (e.g. opencode acp); empty keeps UI mode off  (Esc to cancel)")
				}
			]
		}, ...list.length > 1 ? [{
			heading: "Remove",
			items: [{
				label: "Delete provider",
				icon: icons.trash,
				keywords: "remove delete",
				run: () => saveSetting("providers", list.filter((_, j) => j !== i)),
				go: "providers"
			}]
		}] : []]
	};
}
function remoteDevices(remote) {
	return remote.info && remote.info !== "forbidden" ? remote.info.devices : [];
}
function remotePage(ctx) {
	const { info, problem, busy, added } = ctx.remote;
	const notes = [];
	if (problem) notes.push({
		label: problem,
		disabled: true
	});
	if (info === null) notes.push({
		label: "Loading…",
		disabled: true
	});
	const screen = info === null ? null : remoteScreen(info);
	const message = info === null ? null : remoteMessage(info);
	if (message) {
		const download = screen === "no-tailscale" ? tailscaleDownloadLink(message) : null;
		notes.push({
			label: message,
			disabled: true,
			href: download?.href
		});
	}
	const groups = [];
	if (notes.length) groups.push({
		heading: "Open on another device",
		items: notes
	});
	if (info === null || info === "forbidden" || screen !== "on" && screen !== "off") return {
		placeholder: "Search devices…",
		groups
	};
	groups.push({
		heading: "Sharing",
		items: [{
			label: "Share over Tailscale",
			icon: icons.activity,
			hint: info.enabled ? `On · ${info.address}:${info.port}` : "Off",
			keywords: "tailscale share remote on off enable disable",
			checked: info.enabled,
			disabled: busy,
			run: ctx.toggleSharing,
			go: "remote"
		}, ...info.error ? [{
			label: info.error,
			disabled: true
		}] : []]
	});
	if (!info.enabled) return {
		placeholder: "Search devices…",
		groups
	};
	if (added) groups.push({
		heading: "New device · shown once",
		items: [...added.qr ? [{
			label: "Scan with the other device",
			figure: added.qr
		}] : [], {
			label: "Copy link",
			icon: icons.send,
			hint: "or open it on the other device",
			keywords: "link url copy clipboard",
			copy: added.url
		}]
	});
	groups.push({
		heading: "Devices",
		items: [{
			label: "Add device…",
			icon: icons.plus,
			keywords: "new pair phone tablet qr",
			disabled: busy,
			edit: {
				value: "iPhone",
				placeholder: "Name the device, then Enter  (Esc to cancel)",
				save: (name) => {
					ctx.addDevice(name.trim());
					return { next: "remote" };
				}
			}
		}, ...info.devices.map((d) => ({
			label: d.name,
			icon: icons.info,
			hint: lastSeen(d, Date.now() / 1e3),
			keywords: "device revoke",
			go: `remote:${d.id}`
		}))]
	});
	return {
		placeholder: "Search devices…",
		groups
	};
}
// src/app/palette/palette.tsx
var _tmpl$ = /* @__PURE__ */ template(`<p class="px-2 py-1.5 text-sm whitespace-normal text-muted-foreground"><!$><!/><a target=_blank rel="noopener noreferrer"class="text-foreground underline underline-offset-2"></a><!$><!/>`);
var _tmpl$2 = /* @__PURE__ */ template(`<div class="palette-figure flex justify-center py-2 [&amp;_svg]:size-48 [&amp;_svg]:max-w-full [&amp;_svg]:rounded-lg">`);
var _tmpl$3 = /* @__PURE__ */ template(`<span class="min-w-0 flex-1 truncate">`);
var _tmpl$4 = /* @__PURE__ */ template(`<span class="flex gap-0.5 rounded border border-border p-[3px]">`);
var _tmpl$5 = /* @__PURE__ */ template(`<i class="h-2.5 w-1.5 rounded-[1px]">`);
var _tmpl$6 = /* @__PURE__ */ template(`<span class="ml-auto min-w-0 truncate text-xs text-muted-foreground">`);
var _tmpl$7 = /* @__PURE__ */ template(`<span class="ml-1 shrink-0">`);
var paletteInput = () => document.getElementById("palette-input");
var [page, setPage] = syncSignal(null);
var opened = false;
var [isOpen, setIsOpen] = syncSignal(false);
var recording = null;
var editing = null;
var [listHidden, setListHidden] = syncSignal(false);
var [query, setQuery] = syncSignal("");
var [placeholder, setPlaceholder] = syncSignal("");
var [highlight, setHighlight] = syncSignal(null);
var performanceView = null;
async function loadPerformance() {
	const info = await daemonFetch("/api/performance").then((r) => r.ok ? r.json() : null).catch(() => null);
	performanceView = info ? performanceRows(info) : [];
}
function paletteSessions() {
	const cards = store.sessions.filter((s) => !s.leaving()).map((s) => ({
		s,
		id: s.id,
		statusAt: s.card().statusAt,
		archived: s.card().status === "archived"
	}));
	return recentFirst(cards, visits(), store.active?.id ?? null).map(({ s }, rank) => ({
		id: s.id,
		title: s.name(),
		status: s.card().status,
		cwd: s.card().cwd,
		note: s.card().note,
		rank
	}));
}
function palettePages() {
	const active = store.active;
	return pages({
		hasFile: !!active && here().panel === "file",
		closeFile: closeSelectedFile,
		about: aboutRows,
		performance: performanceView,
		toggleExplorer,
		toggleBoard: () => toggleBoard(),
		page: PAGE,
		goToPage: (to) => leaveTo(linkTo(to)),
		setBoardLayout,
		views: boardViews(),
		activeView: activeViewId(),
		applyView,
		showWelcome: () => {
			closePalette();
			showWelcome();
		},
		remote: remoteView(),
		toggleSharing: () => void toggleSharing(),
		addDevice: (name) => void addRemoteDevice(name),
		revokeDevice: (id) => void revokeRemoteDevice(id),
		searchFiles,
		canGoBack: navigation.canGoBack,
		goBack: backPastPalette,
		sessions: paletteSessions(),
		goToSession: (id) => go({
			tab: id,
			drawer: true
		}),
		activeId: active?.id ?? null,
		renameSession: (id, name) => {
			const s = store.sessions.find((x) => x.id === id);
			if (s) renameSession(s, name);
		}
	});
}
var [menu, setMenu] = syncSignal([]);
var rowsById = /* @__PURE__ */ new Map();
function showPage(name) {
	setPage(name);
	recording = null;
	editing = null;
	setListHidden(false);
	const { placeholder: hint, groups, edit } = palettePages()[name]();
	const next = groups.map((g) => ({
		heading: g.heading,
		rows: g.items.map((item) => ({
			id: `pi-${rowSeq++}`,
			item,
			checked: !!(item.key && current.saved[item.key] === item.value || item.checked)
		}))
	}));
	rowsById = new Map(next.flatMap((g) => g.rows.map((r) => [r.id, r])));
	setMenu(next);
	setQuery("");
	setPlaceholder(name === "root" ? hint : `${hint}  (Esc to go back)`);
	const rows = next.flatMap((g) => g.rows).filter((r) => selectable(r.item));
	setHighlight((rows.find((r) => r.checked) ?? rows[0])?.id ?? null);
	if (name === "root") applySettings(current.saved);
	flush();
	if (edit) startEditing(edit);
	else paletteInput().focus();
}
var selectable = (item) => !item.figure && !item.disabled;
var rowSeq = 0;
function firstShown() {
	const raw = paletteInput().value;
	for (const g of menu()) for (const r of g.rows) if (selectable(r.item) && matches(r, raw, page())) return r.id;
	return null;
}
function matches(r, raw, at) {
	const q = parseQuery(raw, at === "root");
	return r.item.session ? sessionMatches(r.item.session, q) : itemMatches({
		label: r.item.label,
		keywords: r.item.keywords ?? ""
	}, q);
}
function PaletteGroup(props) {
	const rows = createMemo(() => props.group.rows.filter((r) => matches(r, query(), page())));
	return memo(() => {
		return memo(() => {
			return !!rows().length;
		})() ? createComponent(CommandGroup, { get children() {
			return [createComponent(CommandGroupLabel, { get children() {
				return props.group.heading;
			} }), createComponent(For, {
				get each() {
					return rows();
				},
				children: (row) => createComponent(PaletteRow, { row })
			})];
		} }) : void 0;
	});
}
var SWATCH = [
	"red",
	"green",
	"yellow",
	"blue",
	"magenta"
];
var keepsOpen = (item) => !!(item.go || item.record || item.edit || item.copy !== void 0);
function pick(item) {
	if (item.go) {
		item.run?.();
		go({ palette: item.go }, "replace");
	} else if (item.record) startRecording(item.record);
	else if (item.edit) startEditing(item.edit);
	else if (item.copy !== void 0) navigator.clipboard.writeText(item.copy).then(() => setPlaceholder(`Copied ${item.label}  (Esc to go back)`), () => {});
	else if (item.key) saveSetting(item.key, item.value);
	else item.run?.();
}
function run(value) {
	const row = rowsById.get(value);
	if (!row || !selectable(row.item)) return;
	pick(row.item);
	if (!keepsOpen(row.item)) closePalette();
}
var previewed;
function highlighted(proposed) {
	const value = proposed ?? firstShown();
	setHighlight(value);
	const item = value ? rowsById.get(value)?.item : void 0;
	if (opened && item?.key) applySettings({
		...current.saved,
		[item.key]: item.value
	});
	if (opened && item?.key === "typingSound" && item !== previewed) previewSound(String(item.value));
	if (opened && (item?.key === "needsInputSound" || item?.key === "completedSound") && item !== previewed) previewChime(String(item.value));
	if (opened && item?.preview) item.preview();
	previewed = item;
}
function PaletteRow(props) {
	const item = props.row.item;
	const download = item.href ? tailscaleDownloadLink(item.label) : null;
	if (download) {
		var _el$ = getNextElement(_tmpl$);
		var _el$2 = _el$.firstChild;
		var [_el$3, _el$4] = getNextMarker(_el$2.nextSibling);
		var _el$5 = _el$3.nextSibling;
		var _el$6 = _el$5.nextSibling;
		var [_el$7, _el$8] = getNextMarker(_el$6.nextSibling);
		var _o$ = getOwner();
		insert(_el$, scope(() => {
			return download.before;
		}), _el$3, _el$4);
		insert(_el$5, scope(() => {
			return download.label;
		}));
		insert(_el$, scope(() => {
			return download.after;
		}), _el$7, _el$8);
		effect(() => {
			return {
				e: item.label,
				t: download.href
			};
		}, ({ e, t }, _p$) => {
			e !== _p$?.e && setAttribute(_el$, "data-filter", e);
			t !== _p$?.t && setAttribute(_el$5, "href", t);
			claimElement(_el$5, _o$);
		});
		return _el$;
	}
	if (item.figure) {
		var _el$9 = getNextElement(_tmpl$2);
		insert(_el$9, scope(() => {
			return item.figure;
		}));
		effect(() => item.label, (_v$) => {
			setAttribute(_el$9, "data-filter", _v$);
		});
		return _el$9;
	}
	const { swatch } = item;
	return createComponent(CommandItem, {
		get value() {
			return props.row.id;
		},
		get label() {
			return item.label;
		},
		get disabled() {
			return item.disabled;
		},
		get "data-filter"() {
			return item.label;
		},
		get "data-keywords"() {
			return item.keywords ?? "";
		},
		get "data-session"() {
			return item.session?.id;
		},
		get "data-checked"() {
			return props.row.checked ? "true" : void 0;
		},
		class: "gap-2",
		get children() {
			return [
				memo(() => {
					return item.icon?.() ?? (swatch && (() => {
						var _el$11 = getNextElement(_tmpl$4);
						insert(_el$11, scope(() => {
							return SWATCH.map((c) => (() => {
								var _el$12 = getNextElement(_tmpl$5);
								effect(() => swatch[c], (_v$) => {
									setStyleProperty(_el$12, "background", _v$);
								});
								return _el$12;
							})());
						}));
						effect(() => swatch.background, (_v$) => {
							setStyleProperty(_el$11, "background", _v$);
						});
						return _el$11;
					})());
				}),
				(() => {
					var _el$10 = getNextElement(_tmpl$3);
					insert(_el$10, scope(() => {
						return item.label;
					}));
					effect(() => !!item.disabled, (_v$) => {
						_el$10.classList.toggle("whitespace-normal", _v$);
					});
					return _el$10;
				})(),
				memo(() => {
					return memo(() => {
						return !!item.hint;
					})() ? (() => {
						var _el$13 = getNextElement(_tmpl$6);
						insert(_el$13, scope(() => {
							return item.hint;
						}));
						return _el$13;
					})() : item.hint;
				}),
				memo(() => {
					return memo(() => {
						return !!(item.key || item.checked);
					})() ? (() => {
						var _el$14 = getNextElement(_tmpl$7);
						insert(_el$14, scope(() => {
							return icons.check();
						}));
						effect(() => !props.row.checked, (_v$) => {
							_el$14.classList.toggle("invisible", _v$);
						});
						return _el$14;
					})() : item.key || item.checked;
				})
			];
		}
	});
}
function Palette() {
	return createComponent(Dialog, {
		get open() {
			return isOpen();
		},
		onOpenChange: (next) => {
			if (!next) closePalette();
		},
		get children() {
			return createComponent(DialogContent, {
				id: "palette",
				keepMounted: true,
				finalFocus: "none",
				showCloseButton: false,
				class: "top-[10%] flex max-h-[min(75%,44rem)] max-w-[min(36rem,calc(100%-2rem))] translate-y-0 flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(36rem,calc(100%-2rem))] max-[799px]:top-auto max-[799px]:bottom-[var(--keyboard,0px)] max-[799px]:left-0 max-[799px]:w-full max-[799px]:max-w-none max-[799px]:translate-x-0 max-[799px]:rounded-b-none max-[799px]:max-h-[calc(85dvh-var(--keyboard,0px))] max-[799px]:sm:max-w-none",
				get children() {
					return [createComponent(DialogTitle, {
						class: "sr-only",
						children: "Command menu"
					}), createComponent(Command, {
						class: "min-h-0 flex-1",
						filter: false,
						get query() {
							return query();
						},
						onQueryChange: (next) => setQuery(next),
						get value() {
							return highlight();
						},
						onValueChange: (next) => highlighted(next),
						onAction: (value) => run(value),
						get children() {
							return [createComponent(CommandInput, {
								id: "palette-input",
								"aria-label": "Search",
								autocomplete: "off",
								autocorrect: "off",
								spellcheck: "false",
								get placeholder() {
									return placeholder();
								}
							}), createComponent(Show, {
								get when() {
									return !listHidden();
								},
								get children() {
									return [createComponent(CommandEmpty, { children: "No results found." }), createComponent(CommandList, {
										id: "palette-menu",
										class: "scroll-fade-y max-h-none min-h-0 flex-1",
										get children() {
											return createComponent(For, {
												get each() {
													return menu();
												},
												children: (g) => createComponent(PaletteGroup, { group: g })
											});
										}
									})];
								}
							})];
						}
					})];
				}
			});
		}
	});
}
function startRecording(id) {
	recording = id;
	setQuery("");
	setPlaceholder("Press the new shortcut…  (Esc to cancel)");
	flush();
	paletteInput().focus();
}
function startEditing(edit) {
	editing = edit;
	setListHidden(true);
	setQuery(edit.value);
	setPlaceholder(edit.placeholder);
	flush();
	paletteInput().focus();
	paletteInput().select();
}
function editKey(e) {
	if (!editing || !opened || e.target !== paletteInput()) return;
	if (e.key !== "Enter" && e.key !== "Escape") return;
	e.preventDefault();
	e.stopImmediatePropagation();
	const at = page() ?? "root";
	if (e.key === "Escape") {
		const shown = palettePages()[at];
		if (!shown || shown().edit) closePalette();
		else showPage(at);
		return;
	}
	const result = editing.save(paletteInput().value);
	if ("problem" in result) {
		setPlaceholder(`${result.problem}  (Esc to cancel)`);
		if (!paletteInput().value.trim()) setQuery("");
		return;
	}
	if (result.next === null) closePalette();
	else if (result.next === at) showPage(at);
	else go({ palette: result.next }, "replace");
}
function recordKey(e) {
	if (!recording || !opened) return;
	e.preventDefault();
	e.stopImmediatePropagation();
	if (e.key === "Escape" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
		showPage(recording);
		return;
	}
	const combo = comboFromEvent(e);
	if (!combo) return;
	const problem = comboProblem(combo, recording, current.saved, isMac);
	if (problem) {
		setPlaceholder(`${problem}. Try another  (Esc to cancel)`);
		return;
	}
	const id = recording;
	saveSetting(id, combo);
	showPage(id);
}
function backKey(e) {
	if (!opened || editing || recording || e.target !== paletteInput()) return;
	if (!(e.key === "Escape" || e.key === "Backspace" && !paletteInput().value)) return;
	const at = page();
	if (at && at !== "root") {
		e.preventDefault();
		e.stopImmediatePropagation();
		const up = at.startsWith("provider:") ? "providers" : at.startsWith("remote:") ? "remote" : "root";
		go({ palette: up }, "replace");
	} else if (e.key === "Escape") {
		e.preventDefault();
		e.stopImmediatePropagation();
		closePalette();
	}
}
function showPalette(at) {
	const wasRemote = isRemotePage(page());
	if (!isRemotePage(at)) forgetRemote();
	if (!at) {
		setPage(null);
		closePalette();
		return;
	}
	if (!opened) {
		opened = true;
		setIsOpen(true);
		setPreviewing(true);
	} else if (page() === at) return;
	if (at === "about") loadAbout().then(() => {
		if (page() === "about") showPage("about");
	});
	if (at === "performance") loadPerformance().then(() => {
		if (page() === "performance") showPage("performance");
	});
	if (isRemotePage(at) && !wasRemote) loadRemote();
	showPage(at);
}
var isRemotePage = (name) => name === "remote" || !!name?.startsWith("remote:");
function closePalette() {
	if (!opened) return;
	opened = false;
	setIsOpen(false);
	flush();
	forgetRemote();
	recording = null;
	editing = null;
	setPreviewing(false);
	applySettings(current.saved);
	const shown = store.active;
	if (shown) focusAgentSurface(isChatCard(shown), shown.id, shown.term);
	if (!here().palette || isLeavingPalette()) return;
	if (isPaletteEntry()) back();
	else go({ palette: null }, "replace");
}
var isOpened = () => opened;
function step(to) {
	const known = !to.palette || Object.hasOwn(palettePages(), to.palette);
	showPalette(known ? to.palette : "root");
	return known ? void 0 : { palette: "root" };
}
function init() {
	onRemoteChange(() => {
		if (opened && isRemotePage(page()) && !editing) showPage(page());
	});
}
export { Palette, backKey, closePalette, editKey, init, isOpened, page, recordKey, setPage, step };
