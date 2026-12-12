// src/app/ui/drop-paths.ts
var shellQuote = (p) => /^[A-Za-z0-9_@%+=:,./-]+$/.test(p) ? p : `'${p.replace(/'/g, `'\\''`)}'`;
function localPaths(uriList) {
	return uriList.split(/\r?\n/).filter((l) => l.startsWith("file://")).map((l) => {
		try {
			return decodeURIComponent(new URL(l).pathname);
		} catch {
			return null;
		}
	}).filter((p) => !!p);
}
// src/app/explorer/listing.ts
function shown(l) {
	if (l.truncated) return l.foldersOnly && l.paths.length ? {
		kind: "folders",
		paths: l.paths
	} : { kind: "too-many" };
	if (!l.paths.length) return { kind: "empty" };
	return {
		kind: "tree",
		paths: l.paths
	};
}
var isDirectory = (path) => path.endsWith("/");
function absolutePath(root, path) {
	const rel = isDirectory(path) ? path.slice(0, -1) : path;
	return `${root.replace(/\/+$/, "")}/${rel}`;
}
var pastedPath = (root, path) => shellQuote(absolutePath(root, path));
var rootName = (root) => root.replace(/\/+$/, "").split("/").pop() || "/";
var cdCommand = (root, path) => `cd -- ${pastedPath(root, path)}`;
function folderOf(root, path) {
	const abs = absolutePath(root, path);
	if (isDirectory(path)) return abs;
	const cut = abs.lastIndexOf("/");
	return cut > 0 ? abs.slice(0, cut) : "/";
}
var rowActions = (path) => isDirectory(path) ? [
	"insert",
	"cd",
	"tab"
] : ["insert", "tab"];
function menuStep(at, count, key) {
	if (key === "ArrowDown") return (at + 1) % count;
	if (key === "ArrowUp") return (at - 1 + count) % count;
	if (key === "Home") return 0;
	if (key === "End") return count - 1;
	return null;
}
var opensSearch = (e, searchOpen) => e.key === "/" && !searchOpen && !e.ctrlKey && !e.metaKey && !e.altKey;
var enterAction = (path) => path === null ? null : isDirectory(path) ? "toggle" : "open";
export { menuStep as a, rootName as c, localPaths as d, shellQuote as f, folderOf as i, rowActions as l, cdCommand as n, opensSearch as o, enterAction as r, pastedPath as s, absolutePath as t, shown as u };
