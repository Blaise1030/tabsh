const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/main.CrWWrEBk.js","_astro/main.kpLdbJSh.js","_astro/web.dev.CAipSST6.js","_astro/solid.dev.0vK90Kku.js","_astro/client.Cm1aOBo6.js","_astro/sync-signal.D-_mCEbV.js","_astro/card-menu.DrtW5Ol5.js","_astro/mic-button.BIbYRuUm.js","_astro/hugeicons.ChDgbBeh.js","_astro/preload-helper.ClfaHOv8.js","_astro/events.Dp1GUFqR.js","_astro/popup.ir6iz_ki.js","_astro/sides.rBkmav1O.js","_astro/icons.DlYY-y4F.js","_astro/api.BppvIBa4.js","_astro/listen.FyvB8rK1.js","_astro/links.CXRWFz5h.js","_astro/input.K5_IVz0s.js","_astro/field-context.DOyDIkcu.js","_astro/welcome.D0ywai2d.js","_astro/item-icon.DptK0Xso.js","_astro/live.DGPNQxvB.js","_astro/dropdown-menu.C6TzoZgm.js","_astro/typeahead.Bl39W1wq.js","_astro/item.DLiCYssX.js","_astro/listing.B5BUw87T.js","_astro/segmented-control.DwfsqNMW.js","_astro/dialog.c0466MUx.js","_astro/keyboard.X5ed_1sM.js","_astro/textarea.DiD7_Bm4.js","_astro/create-pr.NQtpQC2p.js","_astro/steps.COG1mOoM.js","_astro/view.CDLBkYiG.js","_astro/kbd.DuojEXch.js","_astro/state.CHsjMO7M.js"])))=>i.map(i=>d[i]);
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
// src/demo/chat.ts
/** `GET` and `POST …/chat/config`: the demo's agent has its model list, as the `model` role. */
function demoConfig(models) {
	return { options: [{
		id: "model",
		name: "Model",
		role: "model",
		current: models.current ?? "",
		options: models.options
	}] };
}
/** `POST …/chat/config`: a model the list offers becomes the current one; answers the refreshed config. */
function demoSetConfig(models, configId, value) {
	if (configId === "model" && models.options.some((o) => o.id === value)) models.current = value;
	return demoConfig(models);
}
/** The position a `resume` asks for, or null when it can't be honoured. */
function resumeAt(resume, epoch, length) {
	if (!resume) return null;
	const colon = resume.lastIndexOf(":");
	if (colon < 0 || resume.slice(0, colon) !== epoch) return null;
	const raw = resume.slice(colon + 1);
	if (!/^\d+$/.test(raw)) return null;
	const n = Number(raw);
	return n <= length ? n : null;
}
/** One history chunk at position `n`. */
function chunkFrame(epoch, n, chunk) {
	return `id: ${epoch}:${n}\ndata: ${JSON.stringify(chunk)}\n\n`;
}
/** What a new connection sends before live chunks. */
function openingFrames(history, epoch, resume) {
	const from = resumeAt(resume, epoch, history.length);
	const frames = from === null ? [`event: reset\ndata: ${JSON.stringify({ n: history.length })}\n\n`] : [];
	history.forEach((chunk, i) => {
		if (i >= (from ?? 0)) frames.push(chunkFrame(epoch, i + 1, chunk));
	});
	return frames;
}
/** Appends `chunk` to the history and frames it at its new position. */
function recordChunk(history, epoch, chunk) {
	history.push(chunk);
	return chunkFrame(epoch, history.length, chunk);
}
// src/demo/daemon.ts
var WS_DEMO = "http://demo.tabsh.invalid".replace(/^http/, "ws");
var mem = /* @__PURE__ */ new Map();
var storage = {
	get length() {
		return mem.size;
	},
	key: (i) => [...mem.keys()][i] ?? null,
	getItem: (k) => mem.get(k) ?? null,
	setItem: (k, v) => void mem.set(k, String(v)),
	removeItem: (k) => void mem.delete(k),
	clear: () => mem.clear()
};
Object.defineProperty(window, "localStorage", {
	value: storage,
	configurable: true
});
Object.defineProperty(window, "Notification", {
	value: void 0,
	configurable: true
});
var focus = HTMLElement.prototype.focus;
var touched = false;
HTMLElement.prototype.focus = function(opts) {
	if (touched) focus.call(this, opts);
};
addEventListener("pointerdown", () => touched = true, {
	capture: true,
	once: true
});
if (window.parent !== window) {
	Element.prototype.scrollIntoView = function() {
		for (let box = this.parentElement; box; box = box.parentElement) {
			const { overflowX, overflowY } = getComputedStyle(box);
			if (!/auto|scroll/.test(overflowX + overflowY)) continue;
			const r = this.getBoundingClientRect();
			const c = box.getBoundingClientRect();
			if (r.left < c.left) box.scrollLeft -= c.left - r.left;
			else if (r.right > c.right) box.scrollLeft += r.right - c.right;
			if (r.top < c.top) box.scrollTop -= c.top - r.top;
			else if (r.bottom > c.bottom) box.scrollTop += r.bottom - c.bottom;
			return;
		}
	};
	const LINE = 16;
	const scrollPage = (y) => window.parent.scrollBy({
		top: y,
		behavior: "instant"
	});
	addEventListener("wheel", (e) => {
		if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
		e.preventDefault();
		e.stopImmediatePropagation();
		scrollPage(e.deltaY * (e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? window.parent.innerHeight : 1));
	}, {
		capture: true,
		passive: false
	});
	let start = null;
	let vertical = null;
	addEventListener("touchstart", (e) => {
		start = {
			x: e.touches[0].clientX,
			y: e.touches[0].clientY
		};
		vertical = null;
	}, {
		capture: true,
		passive: true
	});
	addEventListener("touchmove", (e) => {
		if (!start) return;
		const { clientX: x, clientY: y } = e.touches[0];
		vertical ??= Math.abs(y - start.y) > Math.abs(x - start.x);
		if (!vertical) return;
		e.preventDefault();
		e.stopImmediatePropagation();
		scrollPage(start.y - y);
		start = {
			x,
			y
		};
	}, {
		capture: true,
		passive: false
	});
}
var HOME = "/Users/you";
var esc = (code) => (s) => `\x1b[${code}m${s}\x1b[0m`;
var dim = esc("2");
var bold = esc("1");
var green = esc("32");
var red = esc("31");
var cyan = esc("36");
var orange = esc("38;5;208");
var lines = (...l) => `${l.join("\r\n")}\r\n`;
var promptIn = (dir) => `${dim(`${dir.replace(HOME, "~")} ❯`)} `;
var now = () => Math.floor(Date.now() / 1e3);
var nextId = 1;
var shells = [];
function addShell(name, cwd, status, output, extra = {}) {
	const prompt = promptIn(cwd);
	const sh = {
		info: {
			id: `demo-${nextId++}`,
			name,
			status,
			status_at: now() - 60 * nextId,
			note: null,
			cwd,
			pinned: true,
			mode: "tui"
		},
		output: output + prompt,
		input: "",
		prompt,
		socket: null,
		...extra
	};
	shells.push(sh);
	return sh;
}
var SHOP = `${HOME}/code/shop`;
var API = `${HOME}/code/api`;
addShell("shop: npm run dev", SHOP, "in_progress", lines(`${promptIn(SHOP)}npm run dev`, "", `  ${bold(green("VITE"))} v6.0.3  ${dim("ready in")} 412 ms`, "", `  ${green("➜")}  Local:   http://localhost:5173/`, `  ${dim("➜  Network: use --host to expose")}`, "", `${dim("12:04:51")} ${cyan("[vite]")} hmr update /src/Cart.tsx`));
addShell("api: cargo test", API, "completed", lines(`${promptIn(API)}cargo test`, `   ${bold(green("Compiling"))} api v0.4.1 (~/code/api)`, `    ${bold(green("Finished"))} \`test\` profile [unoptimized + debuginfo] in 3.42s`, `     ${bold(green("Running"))} unittests src/lib.rs`, "", "running 48 tests", `test auth::login ... ${green("ok")}`, `test auth::refresh_token ... ${green("ok")}`, `test cart::add_item ... ${green("ok")}`, `test orders::refund ... ${green("ok")}`, "", `test result: ${green("ok")}. 48 passed; 0 failed; finished in 0.81s`, ""));
var claude = addShell("claude", SHOP, "needs_input", lines(`${orange(">")} review the refund path before I merge`, "", `${orange("⏺")} I'll trace the refund flow, check the order-status guard, and run the tests.`, "", `${orange("⏺")} ${bold("Read")}(src/refund.ts)`, `  ${dim("⎿")}  Read 12 lines`, "", `${orange("⏺")} ${bold("Read")}(src/orders.rs)`, `  ${dim("⎿")}  Read 18 lines`, "", `${orange("⏺")} ${bold("Read")}(src/refund.test.ts)`, `  ${dim("⎿")}  Read 41 lines`, "", `${orange("⏺")} The refund path now checks the order status first.`, `  ${dim("⎿")}  Updated src/refund.ts ${green("(+12)")} ${red("(−4)")}`, `  ${dim("⎿")}  Updated src/orders.rs ${green("(+6)")}`, `  ${dim("⎿")}  Added src/refund.test.ts ${green("(+18)")}`, "", `${orange("⏺")} ${bold("Bash")}(cargo test)`, `  ${dim("⎿")}  ${green("42 passed")} in 0.81s`, "", `${orange("⏺")} The fix is idempotent: an already-refunded order returns the original`, "  refund instead of issuing a second one. The diff is limited to the refund path.", "", `Run the tests before I commit? ${dim("(y/n)")}`, `  ${dim("⏵⏵ accept edits on (shift+tab to cycle)")}   ${dim("Claude Sonnet 4.5")}`), {
	prompt: orange("> "),
	reply: (cmd) => {
		if (!/^y(es)?$/i.test(cmd)) return /^n(o)?$/i.test(cmd) ? lines(`${orange("⏺")} Okay, leaving it uncommitted.`) : null;
		setTimeout(() => hook(claude, "completed", "Committed a1c9e04"), 600);
		return lines(`${orange("⏺")} ${bold("Bash")}(cargo test)`, `  ${dim("⎿")}  ${green("42 passed")} in 0.81s`, `${orange("⏺")} Committed as ${dim("a1c9e04")}.`);
	}
});
claude.output = claude.output.replace(/[^\n]*$/, claude.prompt);
claude.info.note = "Run the tests before I commit?";
storage.setItem("tabsh.active", claude.info.id);
claude.info.agent_command = "claude";
claude.info.branch = "tabsh/fix-refund-status";
var tags = {};
var uiCardId = null;
if (new URLSearchParams(location.search).get("view") === "board") {
	claude.info.name = "Fix refund status · #142";
	tags[claude.info.id] = ["bug"];
	const card = (name, cwd, status, agent, tagged, info = {}) => {
		const sh = addShell(name, cwd, status, "");
		sh.info = {
			...sh.info,
			agent_command: agent,
			...info
		};
		tags[sh.info.id] = tagged;
		return sh;
	};
	const backlog = (name, cwd, agent, tagged) => card(name, cwd, "backlog", agent, tagged, {
		pending_prompt: name,
		pending_command: `${agent} {prompt}`
	});
	backlog("Add dark mode to checkout", SHOP, "claude", ["ui"]);
	backlog("Paginate order history", API, "codex", ["api"]);
	const deps = card("Bump Vite to 7", SHOP, "in_progress", "gemini", ["chore"]);
	const limit = card("Rate-limit login", API, "in_progress", "opencode", ["api"]);
	card("Cache product images", SHOP, "completed", "codex", ["perf"], { note: "Opened PR #139" });
	uiCardId = card("Review the auth flow", SHOP, "needs_input", "claude", ["review"], {
		mode: "ui",
		acp_command: "npx --yes @agentclientprotocol/claude-agent-acp",
		note: "Two files changed"
	}).info.id;
	let moved = false;
	new IntersectionObserver((seen) => {
		if (moved || !seen.some((e) => e.isIntersecting)) return;
		moved = true;
		setTimeout(() => hook(deps, "needs_input", "Vite 7 drops Node 18. Bump CI too?"), 2500);
		setTimeout(() => hook(limit, "completed", "Opened PR #148"), 6e3);
	}).observe(document.documentElement);
}
storage.setItem("tabsh.tags", JSON.stringify(tags));
var FILES = {
	[SHOP]: {
		"README.md": "# shop\n\nThe storefront. `npm run dev` serves it on localhost:5173.\n",
		"package.json": "{\n  \"name\": \"shop\",\n  \"scripts\": { \"dev\": \"vite\", \"build\": \"vite build\" }\n}\n",
		"src/Cart.tsx": "export function Cart({ items }: { items: Item[] }) {\n  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);\n  return <aside className=\"cart\">Total: {format(total)}</aside>;\n}\n",
		"src/refund.ts": "export async function refund(order: Order) {\n  if (order.status !== 'paid') throw new Error('only a paid order can be refunded');\n  return payments.refund(order.paymentId, order.total);\n}\n",
		"src/refund.test.ts": "import { refund } from './refund';\n\ntest('an unpaid order is not refunded', async () => {\n  await expect(refund({ status: 'open' } as Order)).rejects.toThrow('paid');\n});\n",
		"src/main.tsx": "import { createRoot } from 'react-dom/client';\nimport { App } from './App';\n\ncreateRoot(document.getElementById('root')!).render(<App />);\n"
	},
	[API]: {
		"Cargo.toml": "[package]\nname = \"api\"\nversion = \"0.4.1\"\nedition = \"2024\"\n",
		"src/lib.rs": "pub mod auth;\npub mod cart;\npub mod orders;\n",
		"src/orders.rs": "pub fn refund(order: &Order) -> Result<Refund> {\n    ensure!(order.is_paid(), \"not paid\");\n    Ok(Refund::of(order))\n}\n"
	}
};
var REFUND_PATCH = [
	"diff --git a/src/legacy-refund.ts b/src/legacy-refund.ts",
	"deleted file mode 100644",
	"index 3f2a1c4..0000000",
	"--- a/src/legacy-refund.ts",
	"+++ /dev/null",
	"@@ -1,3 +0,0 @@",
	"-export function legacyRefund(amount: number) {",
	"-  return amount;",
	"-}",
	"diff --git a/src/index.tsx b/src/main.tsx",
	"similarity index 100%",
	"rename from src/index.tsx",
	"rename to src/main.tsx",
	"diff --git a/src/refund.test.ts b/src/refund.test.ts",
	"new file mode 100644",
	"index 0000000..9a1b2c3",
	"--- /dev/null",
	"+++ b/src/refund.test.ts",
	"@@ -0,0 +1,3 @@",
	"+import { refund } from './refund';",
	"+",
	"+test('refunds the whole amount', () => expect(refund(5)).toBe(5));",
	"diff --git a/src/refund.ts b/src/refund.ts",
	"index 7d3e9a1..c41b2f0 100644",
	"--- a/src/refund.ts",
	"+++ b/src/refund.ts",
	"@@ -1,3 +1,4 @@",
	" export function refund(amount: number) {",
	"-  return amount * 0.9;",
	"+  // A refund returns what was paid, fees included.",
	"+  return amount;",
	" }",
	""
].join("\n");
var rootOf = (sh) => sh?.info.cwd && FILES[sh.info.cwd] ? sh.info.cwd : SHOP;
function listing(root) {
	const out = /* @__PURE__ */ new Set();
	for (const f of Object.keys(FILES[root] ?? {})) {
		const parts = f.split("/");
		for (let i = 1; i < parts.length; i++) out.add(`${parts.slice(0, i).join("/")}/`);
		out.add(f);
	}
	return [...out].sort();
}
function fileAt(sh, path) {
	const root = rootOf(sh);
	const abs = path.startsWith("/") ? path : `${root}/${path.replace(/^\.\//, "")}`;
	for (const [r, files] of Object.entries(FILES)) {
		const rel = abs.startsWith(`${r}/`) ? abs.slice(r.length + 1) : null;
		if (rel !== null && rel in files) return {
			abs,
			content: files[rel]
		};
	}
	return null;
}
var started = Date.now();
var enc = new TextEncoder();
var dec = new TextDecoder();
function run(sh, cmd) {
	const custom = cmd && sh.reply?.(cmd);
	if (custom) return custom;
	const [name, ...args] = cmd.split(/\s+/);
	const cwd = sh.info.cwd ?? HOME;
	switch (name) {
		case "": return "";
		case "clear": return "\x1B[2J\x1B[3J\x1B[H";
		case "pwd": return lines(cwd);
		case "whoami": return lines("you");
		case "echo": return lines(args.join(" "));
		case "ls": return lines([...new Set(listing(rootOf(sh)).map((p) => p.split("/")[0] + (p.includes("/") ? "/" : "")))].join("  "));
		default: return lines(`${dim("demo: this shell can’t run")} ${name}${dim(". Install tabsh for a real one.")}`);
	}
}
var ESC = "\x1B";
var KEYS = new RegExp(`${ESC}\\[[0-9;]*[A-Za-z]|${ESC}O.`, "g");
var CLEARED = new RegExp(`[\\s\\S]*${ESC}\\[2J(${ESC}\\[3J)?${ESC}\\[H`);
function type(sh, data) {
	let out = "";
	for (const ch of data.replace(KEYS, "")) if (ch === "\r") {
		out += `\r\n${run(sh, sh.input.trim())}${sh.prompt}`;
		sh.input = "";
	} else if (ch === "") {
		if (sh.input) {
			sh.input = [...sh.input].slice(0, -1).join("");
			out += "\b \b";
		}
	} else if (ch === "") {
		out += `^C\r\n${sh.prompt}`;
		sh.input = "";
	} else if (ch === "\f") out += `\x1b[2J\x1b[H${sh.prompt}${sh.input}`;
	else if (ch >= " " && sh.input.length < 200) {
		sh.input += ch;
		out += ch;
	}
	if (!out) return;
	sh.output = (sh.output + out).replace(CLEARED, "").slice(-5e4);
	sh.socket?.deliver(enc.encode(out).buffer);
}
var RealSocket = window.WebSocket;
var FakeSocket = class extends EventTarget {
	static CONNECTING = 0;
	static OPEN = 1;
	static CLOSING = 2;
	static CLOSED = 3;
	CONNECTING = 0;
	OPEN = 1;
	CLOSING = 2;
	CLOSED = 3;
	readyState = 0;
	binaryType = "blob";
	url;
	onopen = null;
	onmessage = null;
	onclose = null;
	onerror = null;
	shell;
	constructor(url) {
		super();
		this.url = url;
		const u = new URL(url);
		if (u.pathname === "/ws") this.shell = shells.find((s) => s.info.id === u.searchParams.get("id"));
		if (u.pathname === "/api/board/events") boardSockets.add(this);
		setTimeout(() => {
			if (this.readyState !== 0) return;
			if (u.pathname === "/ws" && !this.shell) return this.close();
			this.readyState = 1;
			this.fire(new Event("open"));
			if (this.shell) {
				this.shell.socket?.close();
				this.shell.socket = this;
				this.deliver(enc.encode(this.shell.output).buffer);
			}
		});
	}
	deliver(data) {
		setTimeout(() => this.readyState === 1 && this.fire(new MessageEvent("message", { data })));
	}
	send(data) {
		if (this.readyState !== 1 || !this.shell || typeof data === "string") return;
		type(this.shell, dec.decode(data));
	}
	close() {
		if (this.readyState >= 2) return;
		this.readyState = 3;
		boardSockets.delete(this);
		if (this.shell?.socket === this) this.shell.socket = null;
		setTimeout(() => this.fire(new CloseEvent("close", {
			wasClean: true,
			code: 1e3
		})));
	}
	fire(e) {
		const handler = this[`on${e.type}`];
		if (typeof handler === "function") handler.call(this, e);
		this.dispatchEvent(e);
	}
};
window.WebSocket = new Proxy(RealSocket, {
	construct(target, [url, protocols]) {
		const href = String(url);
		if (href.startsWith(WS_DEMO)) return new FakeSocket(href);
		if (new URL(href).host !== location.host) throw new DOMException(`demo: no socket to ${href}`, "SecurityError");
		return new target(href, protocols);
	},
	get: (target, key) => key in FakeSocket ? FakeSocket[key] : Reflect.get(target, key)
});
var boardSockets = /* @__PURE__ */ new Set();
function hook(sh, status, note) {
	sh.info = {
		...sh.info,
		status,
		status_at: now(),
		note
	};
	for (const ws of boardSockets) ws.deliver(JSON.stringify({
		id: sh.info.id,
		status,
		status_at: sh.info.status_at,
		note,
		source: "hook",
		scope: "manual"
	}));
}
var json = (body, status = 200) => new Response(JSON.stringify(body), {
	status,
	headers: { "Content-Type": "application/json" }
});
var empty = (status) => new Response(null, { status });
/** This page's chat epoch: a reload is a new daemon run. */
var chatEpoch = `demo-${Math.random().toString(36).slice(2, 10)}`;
var transcripts = /* @__PURE__ */ new Map();
var chatFans = /* @__PURE__ */ new Map();
function scriptedChat(id) {
	let rows = transcripts.get(id);
	if (!rows) {
		rows = id === uiCardId ? [
			{
				type: "user_text",
				session_id: id,
				text: "Review the refund path before I merge."
			},
			{
				type: "text_delta",
				session_id: id,
				text: "The refund path now checks the order status first. Two files changed: `src/refund.ts` and `src/orders.rs`."
			},
			{
				type: "turn_end",
				session_id: id,
				stop_reason: "end_turn"
			},
			{
				type: "user_text",
				session_id: id,
				text: "What happens if the order was already refunded?"
			},
			{
				type: "tool_call",
				session_id: id,
				tool_call: {
					toolCallId: "tc-refund",
					title: "Read src/refund.ts",
					status: "completed"
				}
			},
			{
				type: "text_delta",
				session_id: id,
				text: "It returns the original refund id instead of charging again. I added a regression test for the double-refund case."
			},
			{
				type: "turn_end",
				session_id: id,
				stop_reason: "end_turn"
			},
			{
				type: "user_text",
				session_id: id,
				text: "Run the tests and check the diff."
			},
			{
				type: "tool_call",
				session_id: id,
				tool_call: {
					toolCallId: "tc-test",
					title: "shell: npm test",
					status: "completed"
				}
			},
			{
				type: "text_delta",
				session_id: id,
				text: "All 42 tests pass. The diff is limited to `src/refund.ts`, `src/orders.rs` and `src/refund.test.ts`."
			},
			{
				type: "turn_end",
				session_id: id,
				stop_reason: "end_turn"
			},
			{
				type: "user_text",
				session_id: id,
				text: "Log the refund id when we short-circuit."
			},
			{
				type: "tool_call",
				session_id: id,
				tool_call: {
					toolCallId: "tc-log",
					title: "Edit src/refund.ts",
					status: "completed"
				}
			},
			{
				type: "text_delta",
				session_id: id,
				text: "Added the refund id to the existing info log. Nothing else changed."
			},
			{
				type: "turn_end",
				session_id: id,
				stop_reason: "end_turn"
			},
			{
				type: "user_text",
				session_id: id,
				text: "Does the API return the same shape?"
			},
			{
				type: "text_delta",
				session_id: id,
				text: "Yes. The response still has `refund_id`, `status` and `amount`; the short-circuit path returns the original values."
			},
			{
				type: "turn_end",
				session_id: id,
				stop_reason: "end_turn"
			},
			{
				type: "user_text",
				session_id: id,
				text: "Great. Summarize the change for the PR."
			},
			{
				type: "text_delta",
				session_id: id,
				text: "Refunds are idempotent: an already-refunded order returns the original refund instead of issuing a second one. Tests cover the short-circuit path, and the refund id is logged."
			},
			{
				type: "turn_end",
				session_id: id,
				stop_reason: "end_turn"
			},
			{
				type: "user_text",
				session_id: id,
				text: "Can you add a changelog entry?"
			},
			{
				type: "tool_call",
				session_id: id,
				tool_call: {
					toolCallId: "tc-changelog",
					title: "Edit CHANGELOG.md",
					status: "completed"
				}
			},
			{
				type: "text_delta",
				session_id: id,
				text: "Added a line under Fixed: refunds are now idempotent when the order was already refunded."
			},
			{
				type: "turn_end",
				session_id: id,
				stop_reason: "end_turn"
			},
			{
				type: "user_text",
				session_id: id,
				text: "Perfect. Anything else I should check?"
			},
			{
				type: "text_delta",
				session_id: id,
				text: "Only the migration note: no schema change, so nothing to run. The branch is ready for review."
			},
			{
				type: "turn_end",
				session_id: id,
				stop_reason: "end_turn"
			}
		] : [{
			type: "text_delta",
			session_id: id,
			text: "This demo agent is ready."
		}, {
			type: "turn_end",
			session_id: id,
			stop_reason: "end_turn"
		}];
		transcripts.set(id, rows);
	}
	return rows;
}
function pushChat(id, chunk) {
	const frame = enc.encode(recordChunk(scriptedChat(id), chatEpoch, chunk));
	for (const send of chatFans.get(id) ?? []) send(frame);
}
function chatEvents(id, resume) {
	let listener;
	const body = new ReadableStream({
		start(controller) {
			const replay = [...scriptedChat(id)];
			const fans = chatFans.get(id) ?? /* @__PURE__ */ new Set();
			listener = (frame) => {
				try {
					controller.enqueue(frame);
				} catch {
					if (listener) fans.delete(listener);
				}
			};
			fans.add(listener);
			chatFans.set(id, fans);
			for (const frame of openingFrames(replay, chatEpoch, resume)) controller.enqueue(enc.encode(frame));
		},
		cancel() {
			if (listener) chatFans.get(id)?.delete(listener);
		}
	});
	return new Response(body, { headers: {
		"Content-Type": "text/event-stream",
		"Cache-Control": "no-cache"
	} });
}
function chatMessage(id, body) {
	const text = typeof body.text === "string" ? body.text.trim() : "";
	if (!text) return empty(400);
	pushChat(id, {
		type: "user_text",
		session_id: id,
		text
	});
	pushChat(id, {
		type: "text_delta",
		session_id: id,
		text: `Demo reply: ${text.slice(0, 80)}`
	});
	pushChat(id, {
		type: "turn_end",
		session_id: id,
		stop_reason: "end_turn"
	});
	return empty(202);
}
var settings = {
	boardOnboarded: true,
	welcomeSeen: true,
	...new URLSearchParams(location.search).get("layout") === "list" ? { boardLayout: "list" } : {}
};
var remote = {
	enabled: true,
	address: "100.101.102.103",
	port: 7681,
	host: null,
	error: null,
	devices: [{
		id: "demo-device-1",
		name: "iPhone",
		created: now() - 86400,
		last_seen: now() - 120
	}, {
		id: "demo-device-2",
		name: "MacBook Air",
		created: now() - 172800,
		last_seen: now() - 7200
	}]
};
var demoModels = {
	current: "claude-sonnet",
	options: [
		{
			id: "claude-sonnet",
			name: "Claude Sonnet 4.5"
		},
		{
			id: "claude-opus",
			name: "Claude Opus 4.1"
		},
		{
			id: "claude-haiku",
			name: "Claude Haiku 4.5"
		}
	]
};
var demoApprovals = /* @__PURE__ */ new Map();
async function answer(method, url, body) {
	const path = url.pathname;
	const q = url.searchParams;
	const shell = (id) => shells.find((s) => s.info.id === id);
	if (path === "/api/git/repo") return json({ repo: false });
	if (path === "/api/about") return json({
		version: "demo",
		shell: "/bin/zsh",
		state_path: "~/.tabsh/tabsh.db",
		uptime_secs: Math.floor((Date.now() - started) / 1e3) + 9240,
		sessions_running: shells.length,
		sessions_total: shells.length
	});
	if (path === "/api/performance") return json({
		total: {
			memory_bytes: 0xb400000,
			cpu_percent: 6.2
		},
		processes: [{
			name: "tabsh",
			memory_bytes: 50331648,
			cpu_percent: 1.1
		}, {
			name: "zsh",
			memory_bytes: 0x8400000,
			cpu_percent: 5.1
		}]
	});
	if (path === "/api/settings") {
		if (method === "PUT") settings = body;
		return method === "PUT" ? empty(204) : json(settings);
	}
	if (path === "/api/factory") return json({
		now: now() * 1e3,
		snapshots: []
	});
	if (path === "/api/remote") {
		if (method === "PUT") {
			remote.enabled = !!body?.enabled;
			return json(remote);
		}
		return json(remote);
	}
	if (path === "/api/remote/devices" && method === "POST") {
		const name = body?.name ?? "Device";
		const device = {
			id: `demo-device-${remote.devices.length + 1}`,
			name,
			created: now(),
			last_seen: now()
		};
		remote.devices.push(device);
		return json({
			...device,
			url: `http://100.101.102.103:7681/#token=demo`
		});
	}
	if (path.startsWith("/api/remote/devices/") && method === "DELETE") {
		const id = path.slice(20);
		remote.devices = remote.devices.filter((d) => d.id !== id);
		return empty(204);
	}
	if (path.startsWith("/api/sessions")) {
		const [id, action, sub] = path.slice(14).split("/");
		const b = body ?? {};
		if (!id && method === "GET") return json(q.get("scope") === "factory" ? [] : shells.map((s) => s.info));
		if (!id && method === "POST") {
			const card = typeof b.parent === "string" ? shells.find((s) => s.info.id === b.parent && !s.info.parent) : void 0;
			if (typeof b.parent === "string") {
				if (!card) return json({ error: "No such card" }, 404);
				const taken = new Set(shells.filter((s) => s.info.parent === card.info.id).map((s) => s.info.name));
				let n = 1;
				while (taken.has(`Terminal ${n}`)) n++;
				const side = addShell(`Terminal ${n}`, card.info.cwd ?? HOME, "backlog", "");
				side.info.parent = card.info.id;
				return json(side.info);
			}
			const cwd = typeof b.cwd === "string" ? b.cwd : HOME;
			const prompt = typeof b.prompt === "string" ? b.prompt.trim() : "";
			const n = shells.filter((s) => s.info.name.startsWith("zsh")).length;
			const titled = prompt.split("\n")[0]?.slice(0, 100);
			const sh = addShell(typeof b.name === "string" ? b.name : titled || (n ? `zsh ${n + 1}` : "zsh"), cwd, "backlog", "");
			sh.info.pinned = typeof b.name === "string";
			sh.info.mode = b.mode === "ui" ? "ui" : "tui";
			if (prompt) {
				sh.info.pending_prompt = prompt;
				if (typeof b.command === "string") {
					sh.info.pending_command = b.command;
					sh.info.agent_command = b.command;
				}
			}
			if (typeof b.acp_command === "string" && b.acp_command.trim()) sh.info.acp_command = b.acp_command.trim();
			return json(sh.info);
		}
		if (id === "order" && method === "PUT") {
			const ids = b.ids ?? [];
			shells.sort((a, c) => ids.indexOf(a.info.id) - ids.indexOf(c.info.id));
			return empty(204);
		}
		const sh = shell(id);
		if (!sh) return empty(404);
		if (action === "chat") {
			if (method === "GET" && !sub) return json({ messages: [...scriptedChat(sh.info.id)] });
			if (method === "GET" && sub === "stream") return chatEvents(sh.info.id, q.get("resume"));
			if (method === "GET" && sub === "models") return json(demoModels);
			if (sub === "config") {
				if (method === "POST") {
					const { configId, value } = b;
					return json(demoSetConfig(demoModels, configId, value));
				}
				return json(demoConfig(demoModels));
			}
			if (method === "POST" && sub === "start") return empty(204);
			if (sub === "approvals") {
				if (method === "GET") return json({ auto: demoApprovals.get(sh.info.id) ?? false });
				if (method === "POST") {
					const auto = Boolean(b.auto);
					demoApprovals.set(sh.info.id, auto);
					return json({ auto });
				}
			}
			if (method === "POST" && sub === "model") {
				const id = b.id;
				if (typeof id === "string") demoModels.current = id;
				return json(demoModels);
			}
			if (method === "POST" && sub === "message") return chatMessage(sh.info.id, b);
			if (method === "POST" && (sub === "stop" || sub === "approve")) return empty(204);
			return empty(404);
		}
		if (method === "DELETE") {
			for (const child of shells.filter((s) => s.info.parent === sh.info.id)) {
				shells.splice(shells.indexOf(child), 1);
				child.socket?.deliver(JSON.stringify({ exit: 0 }));
			}
			shells.splice(shells.indexOf(sh), 1);
			sh.socket?.deliver(JSON.stringify({ exit: 0 }));
			return json({ cleanup_note: null });
		}
		if (method === "POST" && action === "pr") return json({ error: "Create PR is not available in the demo" }, 400);
		if (method === "GET" && action === "changes") {
			if (!sh.info.branch || sh.info.parent) return json({ error: "not a worktree card: it has no branch to compare" }, 400);
			return json({
				root: rootOf(sh),
				base: "origin/main",
				branch: sh.info.branch,
				files: [
					{
						path: "src/legacy-refund.ts",
						status: "D"
					},
					{
						path: "src/main.tsx",
						status: "R",
						from: "src/index.tsx"
					},
					{
						path: "src/refund.test.ts",
						status: "A"
					},
					{
						path: "src/refund.ts",
						status: "M"
					}
				],
				truncated: 0,
				patch: REFUND_PATCH,
				skipped: []
			});
		}
		if (method === "PATCH" && action === "status") sh.info = {
			...sh.info,
			status: String(b.status),
			status_at: now()
		};
		else if (method === "PATCH" && !action && typeof b.name === "string") sh.info = {
			...sh.info,
			name: b.name,
			pinned: !b.auto
		};
		return json(sh.info);
	}
	if (path === "/api/files/root") return json({ root: rootOf(shell(q.get("session"))) });
	if (path === "/api/files/tree") {
		const root = rootOf(shell(q.get("session")));
		return json({
			root,
			paths: listing(root),
			truncated: false
		});
	}
	if (path === "/api/files/folders") return json({
		home: HOME,
		folders: [SHOP, API]
	});
	if (path === "/api/files") {
		if (method === "PUT") {
			const b = body;
			const abs = fileAt(void 0, b.path)?.abs ?? "";
			for (const [r, files] of Object.entries(FILES)) if (abs.startsWith(`${r}/`)) files[abs.slice(r.length + 1)] = b.content;
			return json({ version: String(Date.now()) });
		}
		const f = fileAt(shell(q.get("session")), q.get("path") ?? "");
		if (!f) return empty(404);
		if (method === "HEAD") return new Response(null, {
			status: 200,
			headers: { "x-tabsh-version": "demo" }
		});
		return json({
			path: f.abs,
			kind: "text",
			size: f.content.length,
			version: "demo",
			content: f.content,
			eol: "lf"
		});
	}
	return empty(404);
}
var realFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
	const url = new URL(input instanceof Request ? input.url : String(input), location.href);
	if (url.origin === location.origin) return realFetch(input, init);
	if (url.origin !== "http://demo.tabsh.invalid") throw new TypeError(`demo: no request to ${url.origin}`);
	return answer((init.method ?? "GET").toUpperCase(), url, typeof init.body === "string" ? JSON.parse(init.body) : void 0);
};
await __vitePreload(() => import("./main.CrWWrEBk.js"), __vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34]));
