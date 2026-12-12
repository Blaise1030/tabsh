const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/client.Dq5nge9A.js","_astro/client.Cm1aOBo6.js","_astro/sync-signal.D-_mCEbV.js","_astro/solid.dev.0vK90Kku.js"])))=>i.map(i=>d[i]);
import { O as merge, a as Show, c as createComponent, k as omit, n as For, s as children, u as createEffect } from "./solid.dev.0vK90Kku.js";
import { D as template, S as setAttribute, T as spread, b as runHydrationEvents, d as effect, f as getNextElement, g as memo, v as ref } from "./web.dev.CAipSST6.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { t as ApiError } from "./client.Cm1aOBo6.js";
import { h as registerComposer, m as isImageFile, p as insertIntoComposer, t as MicButton } from "./mic-button.BIbYRuUm.js";
import { A as createChange, At as hiddenInputStyle, B as definePrimitive, D as usePart, Et as bindInternals, Ft as submitImplicitly, Lt as valueMissingMessage, O as usePrimitive, Ot as dispatchChange, Tt as bindHiddenInput, Vt as keepsValueOnReset, _ as cva, g as cn, jt as isDisabled, kt as formInternals, m as Button, w as rootScope, y as createParts } from "./hugeicons.ChDgbBeh.js";
import { t as __vitePreload } from "./preload-helper.ClfaHOv8.js";
import { d as InputGroupButton, f as InputGroupTextarea, l as InputGroup, u as InputGroupAddon } from "./command.Bc6JHvlZ.js";
import { pt as checkedAttrs } from "./popup.ir6iz_ki.js";
import { n as icons } from "./icons.DlYY-y4F.js";
import { n as useFieldControl, t as joinField } from "./field-context.DOyDIkcu.js";
// src/app/kit/attachment.tsx
var _tmpl$$3 = /* @__PURE__ */ template(`<div>`);
var _tmpl$2$1 = /* @__PURE__ */ template(`<span>`);
var attachmentVariants = cva("w-fit rounded-xl focus-within:ring-1 focus-within:ring-ring/50 group/attachment relative flex max-w-full min-w-0 shrink-0 flex-wrap border bg-card text-card-foreground transition-colors has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed", { variants: {
	size: {
		default: "gap-2 text-sm has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2 has-data-[slot=attachment-media]:p-2",
		sm: "gap-2.5 text-xs has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5 has-data-[slot=attachment-media]:p-1.5",
		xs: "gap-1.5 rounded-lg text-xs has-data-[slot=attachment-content]:px-1.5 has-data-[slot=attachment-content]:py-1 has-data-[slot=attachment-media]:p-1"
	},
	orientation: {
		horizontal: "min-w-40 items-center",
		vertical: "w-24 has-data-[slot=attachment-content]:w-30 flex-col"
	}
} });
var attachmentMediaVariants = cva("w-10 rounded-lg bg-muted text-foreground group-data-[orientation=vertical]/attachment:w-full group-data-[size=sm]/attachment:w-8 group-data-[size=xs]/attachment:w-7 group-data-[size=xs]/attachment:rounded-md group-data-[orientation=vertical]/attachment:*:data-[slot=spinner]:size-6! [&_svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&_svg:not([class*='size-'])]:size-6 group-data-[size=xs]/attachment:[&_svg:not([class*='size-'])]:size-3.5 relative flex aspect-square shrink-0 items-center justify-center overflow-hidden group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-destructive [&_svg]:pointer-events-none", {
	variants: { variant: {
		icon: "",
		image: "opacity-60 group-data-[state=done]/attachment:opacity-100 group-data-[state=idle]/attachment:opacity-100 *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover"
	} },
	defaultVariants: { variant: "icon" }
});
function Attachment(props) {
	const rest = omit(props, "class", "state", "size", "orientation");
	var _el$ = getNextElement(_tmpl$$3);
	spread(_el$, [rest, {
		"data-slot": "attachment",
		get "data-state"() {
			return props.state ?? "done";
		},
		get "data-size"() {
			return props.size ?? "default";
		},
		get "data-orientation"() {
			return props.orientation ?? "horizontal";
		},
		get "class"() {
			return cn(attachmentVariants({
				size: props.size ?? "default",
				orientation: props.orientation ?? "horizontal"
			}), props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$;
}
function AttachmentMedia(props) {
	const rest = omit(props, "class", "variant");
	var _el$2 = getNextElement(_tmpl$$3);
	spread(_el$2, [rest, {
		"data-slot": "attachment-media",
		get "data-variant"() {
			return props.variant ?? "icon";
		},
		get "class"() {
			return cn(attachmentMediaVariants({ variant: props.variant ?? "icon" }), props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$2;
}
function AttachmentContent(props) {
	var _el$3 = getNextElement(_tmpl$$3);
	spread(_el$3, [props, {
		"data-slot": "attachment-content",
		get "class"() {
			return cn("leading-tight group-data-[orientation=vertical]/attachment:px-1 max-w-full min-w-0 flex-1", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$3;
}
function AttachmentTitle(props) {
	var _el$4 = getNextElement(_tmpl$2$1);
	spread(_el$4, [props, {
		"data-slot": "attachment-title",
		get "class"() {
			return cn("font-medium block max-w-full min-w-0 truncate group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$4;
}
function AttachmentActions(props) {
	var _el$6 = getNextElement(_tmpl$$3);
	spread(_el$6, [props, {
		"data-slot": "attachment-actions",
		get "class"() {
			return cn("relative z-20 group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-3 group-data-[orientation=vertical]/attachment:right-3 group-data-[orientation=vertical]/attachment:gap-1 flex shrink-0 items-center", props.class);
		}
	}], false);
	runHydrationEvents();
	return _el$6;
}
function AttachmentAction(props) {
	return createComponent(Button, merge({
		variant: "ghost",
		size: "icon-xs"
	}, props, {
		"data-slot": "attachment-action",
		get "class"() {
			return cn("", props.class);
		}
	}));
}
// src/app/chat/attach.tsx
var _tmpl$$2 = /* @__PURE__ */ template(`<img alt>`);
var _tmpl$2 = /* @__PURE__ */ template(`<input type=file accept=image/* multiple hidden>`);
function revokeImages(list) {
	for (const x of list) URL.revokeObjectURL(x.url);
}
function Attachments(props) {
	return createComponent(For, {
		get each() {
			return props.images;
		},
		children: (x) => createComponent(Attachment, {
			size: "xs",
			get title() {
				return x.file.name;
			},
			get children() {
				return [
					createComponent(AttachmentMedia, {
						variant: "image",
						get children() {
							var _el$ = getNextElement(_tmpl$$2);
							effect(() => x.url, (_v$) => {
								setAttribute(_el$, "src", _v$);
							});
							return _el$;
						}
					}),
					createComponent(AttachmentContent, { get children() {
						return createComponent(AttachmentTitle, { get children() {
							return x.file.name;
						} });
					} }),
					createComponent(AttachmentActions, { get children() {
						return createComponent(AttachmentAction, {
							get "aria-label"() {
								return `Remove ${x.file.name}`;
							},
							onClick: () => props.onRemove(x),
							get children() {
								return icons.close();
							}
						});
					} })
				];
			}
		})
	});
}
function AttachButton(props) {
	let input;
	return [createComponent(InputGroupButton, {
		size: "icon-sm",
		variant: "ghost",
		class: "size-7 rounded-md",
		"aria-label": "Attach images",
		title: "Attach images",
		onClick: () => input?.click(),
		get children() {
			return icons.paperclip();
		}
	}), (() => {
		var _el$2 = getNextElement(_tmpl$2);
		_el$2.addEventListener("change", () => {
			if (input?.files?.length) props.onAdd(input.files);
			if (input) input.value = "";
		});
		var _ref$ = input;
		typeof _ref$ === "function" || Array.isArray(_ref$) ? ref(() => {
			return _ref$;
		}, _el$2) : input = _el$2;
		return _el$2;
	})()];
}
// src/app/chat/client.ts
var CHUNK_TYPES = /* @__PURE__ */ new Set([
	"text_delta",
	"thought_delta",
	"user_text",
	"tool_call",
	"tool_call_update",
	"plan",
	"permission",
	"permission_answered",
	"turn_end",
	"unknown",
	"error"
]);
function feedSse(buffer, incoming) {
	const parts = (buffer + incoming).split("\n\n");
	const rest = parts.pop() ?? "";
	const events = [];
	for (const frame of parts) {
		const event = eventFromFrame(frame);
		if (event) events.push(event);
	}
	return {
		events,
		rest
	};
}
function readableError(message) {
	const body = message.replace(/^ACP error:\s*/, "");
	if (!body.startsWith("{")) return message;
	try {
		const parsed = JSON.parse(body);
		if (parsed && typeof parsed === "object" && "message" in parsed) {
			const text = parsed.message;
			if (typeof text === "string" && text.trim()) return text.trim();
		}
	} catch {}
	return message;
}
function errorNotice(message) {
	const text = readableError(message);
	const lower = message.toLowerCase();
	if (/auth|not logged|login|unauthor/.test(lower)) return {
		text,
		hint: "Log in with that agent's own CLI, then try again."
	};
	if (/spawn|not found|no such file|enoent/.test(lower)) return {
		text,
		hint: "Install the agent, or switch this card to TUI."
	};
	return {
		text,
		hint: null
	};
}
function postFailure(status) {
	if (status === 502) return "The agent failed to start. Install it, or switch this card to TUI.";
	if (status === 409) return "This card already has a terminal running.";
	if (status === 400) return "That message could not be sent.";
	return `The chat request failed (${status}).`;
}
function failureText(status, body) {
	if (status === 409) return postFailure(409);
	const trimmed = body.trim();
	if (trimmed.startsWith("{")) try {
		const parsed = JSON.parse(trimmed);
		if (typeof parsed.message === "string" && parsed.message.trim()) return parsed.message;
	} catch {}
	if (trimmed) return trimmed;
	return postFailure(status);
}
function settingFailure(status, body) {
	if (status === 409) try {
		const message = JSON.parse(body).message;
		if (typeof message === "string" && message.trim()) return message;
	} catch {}
	return failureText(status, body);
}
async function postMessage(sessionId, text) {
	await postChat(sessionId, "message", { text });
}
async function postStop(sessionId) {
	await postChat(sessionId, "stop");
}
async function postApprove(sessionId, requestId, allow, optionId) {
	await postChat(sessionId, "approve", optionId ? {
		requestId,
		allow,
		optionId
	} : {
		requestId,
		allow
	});
}
async function fetchModels(sessionId) {
	return fetchSelect(sessionId, "models");
}
/** The live agent's session modes (how it asks permission). */
async function fetchModes(sessionId) {
	return fetchSelect(sessionId, "modes");
}
async function fetchSelect(sessionId, action) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`);
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return await res.json();
}
/** Every select the live agent advertises, in its order. Empty until the agent is live. */
async function fetchConfig(sessionId) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/config`);
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return (await res.json()).options;
}
/** Set one option on the live agent; answers the refreshed list. */
async function postConfig(sessionId, configId, value) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/config`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			configId,
			value
		})
	});
	if (!res.ok) throw new ApiError(settingFailure(res.status, await res.text()), res.status);
	return (await res.json()).options;
}
/**
* What an older daemon, which has no `…/chat/config`, can tell: its model and
* mode lists, as the two options they are. Nothing else is known.
*/
function legacyOptions(models, modes) {
	const list = [];
	if (models?.options.length) list.push({
		id: "model",
		name: "Model",
		role: "model",
		current: models.current ?? "",
		options: models.options
	});
	if (modes?.options.length) list.push({
		id: "mode",
		name: "Mode",
		role: "mode",
		current: modes.current ?? "",
		options: modes.options
	});
	return list;
}
/** Start the ACP agent with no prompt so models become available. */
async function ensureChat(sessionId) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/start`, { method: "POST" });
	if (!res.ok && res.status !== 204) throw new ApiError(failureText(res.status, await res.text()), res.status);
}
async function postModel(sessionId, id) {
	return postSelect(sessionId, "model", id);
}
/** Choose a session mode on the live agent. */
async function postMode(sessionId, id) {
	return postSelect(sessionId, "mode", id);
}
async function postSelect(sessionId, action, id) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ id })
	});
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return await res.json();
}
async function fetchApprovals(sessionId) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/approvals`);
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return await res.json();
}
async function postApprovals(sessionId, auto) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/approvals`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ auto })
	});
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
	return await res.json();
}
async function postChat(sessionId, action, body) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`, {
		method: "POST",
		headers: body === void 0 ? void 0 : { "Content-Type": "application/json" },
		body: body === void 0 ? void 0 : JSON.stringify(body)
	});
	if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
}
function openChatStream(sessionId, resume, on) {
	const ac = new AbortController();
	let cursor = resume;
	(async () => {
		while (!ac.signal.aborted) {
			try {
				await readChatStream(sessionId, cursor, ac.signal, (event) => {
					if (ac.signal.aborted) return;
					if (event.kind === "reset") {
						cursor = null;
						on.reset(event.n);
						return;
					}
					if (event.kind === "skip") {
						cursor = event.id;
						on.skip?.(event.id);
						return;
					}
					if (event.id) cursor = event.id;
					on.chunk(event.id, event.chunk);
				});
			} catch (e) {
				if (ac.signal.aborted) return;
				const { ApiError } = await __vitePreload(async () => {
					const { ApiError } = await import("./client.Dq5nge9A.js");
					return { ApiError };
				}, __vite__mapDeps([0,1,2,3]));
				on.error?.(e instanceof ApiError ? e.message : "The chat stream stopped.");
			}
			if (ac.signal.aborted) return;
			await wait(1e3, ac.signal);
		}
	})();
	return () => ac.abort();
}
async function readChatStream(sessionId, resume, signal, onEvent) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const query = resume ? `?resume=${encodeURIComponent(resume)}` : "";
	const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/stream${query}`, {
		headers: { Accept: "text/event-stream" },
		signal
	});
	if (!res.ok) throw new ApiError(postFailure(res.status), res.status);
	if (!res.body) return;
	const reader = res.body.getReader();
	const decoder = new TextDecoder();
	let rest = "";
	try {
		for (;;) {
			const { value, done } = await reader.read();
			if (done) break;
			const fed = feedSse(rest, decoder.decode(value, { stream: true }));
			rest = fed.rest;
			for (const event of fed.events) onEvent(event);
		}
	} finally {
		reader.releaseLock();
	}
}
function wait(ms, signal) {
	return new Promise((resolve) => {
		const timer = setTimeout(resolve, ms);
		signal.addEventListener("abort", () => {
			clearTimeout(timer);
			resolve();
		}, { once: true });
	});
}
function eventFromFrame(frame) {
	let event = "message";
	let id = null;
	for (const line of frame.split("\n")) if (line.startsWith("event:")) event = line.slice(6).trim();
	else if (line.startsWith("id:")) id = line.slice(3).trim() || null;
	if (event === "reset") {
		const n = parseData(frame)?.n;
		return {
			kind: "reset",
			n: typeof n === "number" && Number.isInteger(n) && n >= 0 ? n : 0
		};
	}
	const chunk = chunkFromFrame(frame);
	if (chunk) return {
		kind: "chunk",
		id,
		chunk
	};
	return id ? {
		kind: "skip",
		id
	} : null;
}
function parseData(frame) {
	const data = frame.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).replace(/^ /, ""));
	if (!data.length) return null;
	try {
		return JSON.parse(data.join("\n"));
	} catch {
		return null;
	}
}
function chunkFromFrame(frame) {
	let event = "message";
	const data = [];
	for (const line of frame.split("\n")) {
		if (!line || line.startsWith(":")) continue;
		const colon = line.indexOf(":");
		const field = colon === -1 ? line : line.slice(0, colon);
		const raw = colon === -1 ? "" : line.slice(colon + 1);
		const value = raw.startsWith(" ") ? raw.slice(1) : raw;
		if (field === "event") event = value;
		else if (field === "data") data.push(value);
	}
	if (data.length === 0) return null;
	const raw = data.join("\n");
	let parsed;
	try {
		parsed = JSON.parse(raw);
	} catch {
		return null;
	}
	if (event === "error") {
		const message = messageOf(parsed);
		return message ? {
			type: "error",
			message
		} : null;
	}
	if (!parsed || typeof parsed !== "object") return null;
	const chunk = parsed;
	if (typeof chunk.type !== "string" || !CHUNK_TYPES.has(chunk.type)) return null;
	if (chunk.type === "error") {
		const message = messageOf(parsed);
		return message ? {
			type: "error",
			message
		} : null;
	}
	return chunk;
}
function messageOf(value) {
	if (typeof value === "string" && value.trim()) return value;
	if (!value || typeof value !== "object" || !("message" in value)) return null;
	const message = value.message;
	return typeof message === "string" && message.trim() ? message : null;
}
/** The daemon's path for one elided tool output: the card, and the stand-in's `at`. */
function toolOutputPath(sessionId, at) {
	return `/api/sessions/${encodeURIComponent(sessionId)}/chat/output?at=${encodeURIComponent(at)}`;
}
/** The output fields of an answer: `content` and `rawOutput`, whichever the chunk recorded. */
function toolOutputFields(body) {
	if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("The output answer was not an object.");
	const answer = body;
	const out = {};
	for (const key of ["content", "rawOutput"]) if (answer[key] !== void 0 && answer[key] !== null) out[key] = answer[key];
	return out;
}
/**
* Fetches the output fields a replay left out, by the `at` of a stand-in.
* A failed request throws an `ApiError` carrying the status.
*/
async function fetchToolOutput(sessionId, at, signal) {
	const { ApiError, daemonFetch } = await __vitePreload(async () => {
		const { ApiError, daemonFetch } = await import("./client.Dq5nge9A.js");
		return {
			ApiError,
			daemonFetch
		};
	}, __vite__mapDeps([0,1,2,3]));
	const res = await daemonFetch(toolOutputPath(sessionId, at), { signal });
	if (!res.ok) throw new ApiError(`The tool output request failed (${res.status}).`, res.status);
	return toolOutputFields(await res.json());
}
// src/app/chat/composer-keys.ts
/**
* Enter sends (or queues while busy); ⌘/Ctrl+Enter steers a busy turn;
* Shift+Enter is a newline. Null leaves the key to the textarea, as for the
* Enter that commits an IME composition (keyCode 229 is how Safari reports it).
*/
function composerKey(e, busy) {
	if (e.key !== "Enter" || e.shiftKey) return null;
	if (e.isComposing || e.keyCode === 229) return null;
	if (busy && (e.metaKey || e.ctrlKey)) return "steer";
	return "send";
}
// src/app/chat/composer.tsx
var _tmpl$$1 = /* @__PURE__ */ template(`<span class=ml-auto>`);
/**
* The Prompt Input's frame, shared by the chat and the New card dialog:
* an optional `header` row, pending images as Attachments above the field, the
* field (a textarea the caller configures), and a toolbar below it that starts
* with the paperclip, then the caller's `children`. A pasted image is attached, not typed.
*/
function PromptBox(props) {
	const header = children(() => props.header);
	return createComponent(InputGroup, {
		get "class"() {
			return props.class;
		},
		get children() {
			return [
				createComponent(Show, {
					get when() {
						return header();
					},
					get children() {
						return createComponent(InputGroupAddon, {
							align: "block-start",
							class: "items-start gap-2 pb-0",
							get children() {
								return header();
							}
						});
					}
				}),
				createComponent(Show, {
					get when() {
						return props.images.length;
					},
					get children() {
						return createComponent(InputGroupAddon, {
							align: "block-start",
							class: "flex-wrap gap-1.5",
							get children() {
								return createComponent(Attachments, {
									get images() {
										return props.images;
									},
									get onRemove() {
										return props.onRemoveImage;
									}
								});
							}
						});
					}
				}),
				createComponent(InputGroupTextarea, merge(() => {
					return props.field;
				}, { onPaste: (e) => {
					const pasted = [...e.clipboardData?.files ?? []].filter(isImageFile);
					if (!pasted.length) return;
					e.preventDefault();
					props.onAddImages(pasted);
				} })),
				createComponent(InputGroupAddon, {
					align: "block-end",
					get "class"() {
						return cn("gap-1", props.toolbarClass);
					},
					get children() {
						return [createComponent(AttachButton, { get onAdd() {
							return props.onAddImages;
						} }), memo(() => {
							return props.children;
						})];
					}
				})
			];
		}
	});
}
function Composer(props) {
	const [text, setText] = syncSignal("");
	let field;
	const fitField = () => {
		const el = field;
		if (!el) return;
		el.style.height = "auto";
		el.style.height = `${el.scrollHeight}px`;
	};
	createEffect(() => ({
		id: props.sessionId,
		attachImages: props.onAddImages
	}), ({ id, attachImages }) => registerComposer(id, {
		insert: (incoming) => setText((cur) => insertIntoComposer(cur, incoming)),
		focus: () => field?.focus(),
		attachImages
	}));
	createEffect(text, () => queueMicrotask(fitField));
	const take = () => {
		const value = text().trim();
		if (!value && !props.images.length) return null;
		setText("");
		return value;
	};
	const send = () => {
		const value = take();
		if (value !== null) props.onSend(value);
	};
	const steer = () => {
		const value = take();
		if (value !== null) props.onSteer(value);
	};
	const stop = async () => {
		try {
			await postStop(props.sessionId);
			props.onError(null);
		} catch (e) {
			props.onError(e instanceof ApiError ? e.message : "Could not stop the agent.");
		}
	};
	return createComponent(PromptBox, {
		class: "h-auto rounded-xl bg-background dark:bg-background",
		get images() {
			return props.images;
		},
		get onAddImages() {
			return props.onAddImages;
		},
		get onRemoveImage() {
			return props.onRemoveImage;
		},
		get field() {
			return {
				ref: (el) => {
					field = el;
				},
				rows: 1,
				class: "max-h-48 min-h-10 px-3 text-[length:inherit]",
				placeholder: props.busy ? "Queue a follow-up, or ⌘Enter to steer" : "Message",
				"aria-label": "Message",
				value: text(),
				onInput: (e) => {
					setText(e.currentTarget.value);
					fitField();
				},
				onKeyDown: (e) => {
					const action = composerKey(e, props.busy);
					if (!action) return;
					e.preventDefault();
					if (action === "steer") steer();
					else send();
				}
			};
		},
		get children() {
			return [
				createComponent(MicButton, {
					get cardId() {
						return props.sessionId;
					},
					get onError() {
						return props.onError;
					}
				}),
				memo(() => {
					return props.children;
				}),
				getNextElement(_tmpl$$1),
				createComponent(Show, {
					get when() {
						return props.busy;
					},
					get fallback() {
						return createComponent(InputGroupButton, {
							size: "icon-sm",
							variant: "default",
							class: "size-7 rounded-md",
							"aria-label": "Send",
							title: "Send",
							onClick: send,
							get children() {
								return icons.send();
							}
						});
					},
					get children() {
						return createComponent(InputGroupButton, {
							size: "icon-sm",
							variant: "default",
							class: "size-7 rounded-md",
							"aria-label": "Stop",
							title: "Stop",
							onClick: () => void stop(),
							get children() {
								return icons.stop();
							}
						});
					}
				})
			];
		}
	});
}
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
var _tmpl$ = /* @__PURE__ */ template(`<input>`);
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
		var _el$ = getNextElement(_tmpl$);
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
			return cn("shrink-0 rounded-full border border-transparent in-[[data-slot=field-label]:has(:focus-visible)]:border-transparent in-[[data-slot=field-label]:has(:focus-visible)]:ring-0 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[size=default]:h-[18.4px] data-[size=default]:w-[32px] data-[size=sm]:h-[14px] data-[size=sm]:w-[24px] dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:bg-primary data-unchecked:bg-input dark:data-unchecked:bg-input/80 peer group/switch relative inline-flex items-center justify-start p-0 transition-all outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50", props.class);
		},
		get children() {
			return createComponent(SwitchThumb, { get "class"() {
				return cn("rounded-full bg-background group-data-[size=default]/switch:size-4 group-data-[size=sm]/switch:size-3 group-data-[size=default]/switch:data-checked:ltr:translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:ltr:translate-x-[calc(100%-2px)] group-data-[size=default]/switch:data-checked:rtl:-translate-x-[calc(100%-2px)] group-data-[size=sm]/switch:data-checked:rtl:-translate-x-[calc(100%-2px)] dark:data-checked:bg-primary-foreground group-data-[size=default]/switch:data-unchecked:ltr:translate-x-0 group-data-[size=sm]/switch:data-unchecked:ltr:translate-x-0 group-data-[size=default]/switch:data-unchecked:rtl:-translate-x-0 group-data-[size=sm]/switch:data-unchecked:rtl:-translate-x-0 dark:data-unchecked:bg-foreground pointer-events-none block rounded-[inherit] ring-0 transition-transform");
			} });
		}
	}));
};
export { postMode as _, errorNotice as a, revokeImages as b, fetchModels as c, legacyOptions as d, openChatStream as f, postMessage as g, postConfig as h, ensureChat as i, fetchModes as l, postApprove as m, Composer as n, fetchApprovals as o, postApprovals as p, PromptBox as r, fetchConfig as s, Switch as t, fetchToolOutput as u, postModel as v, postStop as y };
