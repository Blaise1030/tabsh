// src/app/ui/dom.ts
var isMac = /Mac|iPhone|iPad/.test(navigator.platform);
var phone = matchMedia("(max-width: 799px) and (pointer: coarse)");
var narrow = matchMedia("(max-width: 799px)");
// src/app/files/api.ts
var FileError = class extends Error {
	status;
	constructor(status, message) {
		super(message);
		this.status = status;
	}
};
function fail(res) {
	const msg = res.status === 404 ? "Not found" : res.status === 403 ? "Permission denied" : res.status === 413 ? "Too large to open here" : `Request failed (${res.status})`;
	return new FileError(res.status, msg);
}
function filesUrl(session, path) {
	return `/api/files?session=${encodeURIComponent(session)}&path=${encodeURIComponent(path)}`;
}
async function exists(f, session, path) {
	return (await f(filesUrl(session, path), { method: "HEAD" })).status === 200;
}
async function fileVersion(f, session, path) {
	const res = await f(filesUrl(session, path), { method: "HEAD" });
	if (res.status === 404) return null;
	if (!res.ok) throw fail(res);
	return res.headers.get("x-tabsh-version");
}
async function readFile(f, session, path) {
	const res = await f(filesUrl(session, path));
	if (!res.ok) throw fail(res);
	return res.json();
}
async function rawBlobUrl(f, absPath) {
	const res = await f(`/api/files/raw?path=${encodeURIComponent(absPath)}`);
	if (!res.ok) throw fail(res);
	return URL.createObjectURL(await res.blob());
}
async function saveFile(f, path, content, version) {
	const res = await f("/api/files", {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			path,
			content,
			version
		})
	});
	if (res.status === 409) return { conflict: (await res.json()).version };
	if (!res.ok) throw fail(res);
	return { version: res.headers.get("x-tabsh-version") ?? "" };
}
function fromDisk(text) {
	return text.replace(/\r\n/g, "\n");
}
function toDisk(text, eol) {
	return eol === "crlf" ? text.replace(/\n/g, "\r\n") : text;
}
function displayPath(absPath, base) {
	if (!base) return absPath;
	const b = base.endsWith("/") ? base : base + "/";
	return absPath.startsWith(b) ? absPath.slice(b.length) : absPath;
}
function formatSize(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	let v = bytes / 1024;
	for (const u of [
		"KB",
		"MB",
		"GB"
	]) {
		if (v < 1024 || u === "GB") return `${v < 10 ? v.toFixed(1) : Math.round(v)} ${u}`;
		v /= 1024;
	}
	return "";
}
export { formatSize as a, readFile as c, isMac as d, narrow as f, fileVersion as i, saveFile as l, displayPath as n, fromDisk as o, phone as p, exists as r, rawBlobUrl as s, FileError as t, toDisk as u };
