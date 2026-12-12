import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
// src/app/daemon/config.ts
var meta = document.querySelector("meta[name=\"tabsh-daemon\"]");
var DAEMON = (new URLSearchParams(location.search).get("daemon") ?? (meta?.content || location.origin)).replace(/\/+$/, "");
var MIXED_BLOCKED = location.protocol === "https:" && DAEMON.startsWith("http:") && navigator.vendor === "Apple Computer, Inc.";
// src/app/daemon/parse.ts
function parseToken(text) {
	const t = text.trim();
	return /token=([0-9a-f]+)/i.exec(t)?.[1] ?? (/^[0-9a-f]{32,}$/i.test(t) ? t : null);
}
function keepsTokenInAddress(hostname) {
	const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
	if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return !host.startsWith("127.");
	return host.includes(":") && host !== "::1" && !/^::ffff:127\./.test(host);
}
function localAppUrl(daemon, token) {
	return `${daemon.replace(/\/+$/, "").replace(/:\/\/(127\.0\.0\.1|localhost):/, "://tabsh.localhost:")}/app/${token ? `#token=${token}` : ""}`;
}
// src/app/daemon/token.ts
var TOKEN_KEY = `tabsh.token:${DAEMON}`;
var token = null;
try {
	token = localStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(`webterm.token:${DAEMON}`);
} catch {}
function getToken() {
	return token;
}
function adoptToken(text) {
	const t = parseToken(text);
	if (!t) return false;
	token = t;
	try {
		localStorage.setItem(TOKEN_KEY, t);
	} catch {}
	return true;
}
// src/app/daemon/client.ts
function daemonFetch(path, init = {}) {
	const token = getToken();
	const headers = {
		...init.headers,
		...token && { Authorization: `Bearer ${token}` }
	};
	return fetch(DAEMON + path, {
		...init,
		headers
	});
}
var ApiError = class extends Error {
	status;
	constructor(message, status) {
		super(message);
		this.status = status;
	}
};
async function uploadFile(file) {
	const res = await daemonFetch(`/api/uploads?name=${encodeURIComponent(file.name)}`, {
		method: "POST",
		body: file
	});
	if (!res.ok) throw new ApiError(`upload ${file.name}: ${res.status}`, res.status);
	return (await res.json()).path;
}
async function api(method, path, body) {
	const res = await daemonFetch(`/api/sessions${path}`, {
		method,
		headers: body ? { "Content-Type": "application/json" } : {},
		body: body ? JSON.stringify(body) : void 0
	});
	if (!res.ok) throw new ApiError(await res.clone().json().then((b) => typeof b?.error === "string" ? b.error : null).catch(() => null) ?? `${method} ${path}: ${res.status}`, res.status);
	return res.status === 204 ? null : res.json();
}
function socketUrl(id) {
	const token = getToken();
	const auth = token ? `&token=${token}` : "";
	return `${DAEMON.replace(/^http/, "ws")}/ws?id=${id}${auth}`;
}
function watchUrl(session) {
	const token = getToken();
	const auth = token ? `&token=${token}` : "";
	return `${DAEMON.replace(/^http/, "ws")}/api/files/watch?session=${encodeURIComponent(session)}${auth}`;
}
var [gateMode, setGateMode] = syncSignal(null);
var wake = () => {};
async function waitForDaemon() {
	for (;;) {
		let status = 0;
		try {
			status = (await daemonFetch("/api/about")).status;
		} catch {}
		if (status === 200) {
			setGateMode(null);
			return;
		}
		setGateMode(status === 401 ? "pair" : MIXED_BLOCKED ? "safari" : "offline");
		await new Promise((resolve) => {
			wake = resolve;
			setTimeout(resolve, 2e3);
		});
	}
}
function pairWith(text) {
	if (!adoptToken(text)) return false;
	wake();
	return true;
}
function boardEventsUrl() {
	const token = getToken();
	const auth = token ? `?token=${token}` : "";
	return `${DAEMON.replace(/^http/, "ws")}/api/board/events${auth}`;
}
export { MIXED_BLOCKED as _, gateMode as a, socketUrl as c, watchUrl as d, adoptToken as f, DAEMON as g, localAppUrl as h, daemonFetch as i, uploadFile as l, keepsTokenInAddress as m, api as n, pairWith as o, getToken as p, boardEventsUrl as r, setGateMode as s, ApiError as t, waitForDaemon as u };
