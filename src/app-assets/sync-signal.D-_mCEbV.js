import { H as getObserver, h as createSignal } from "./solid.dev.0vK90Kku.js";
// src/app/kit/sync-signal.ts
function syncSignal(value, options) {
	const [read, write] = createSignal(value, options);
	let now = value;
	const get = () => getObserver() ? read() : now;
	const set = ((next) => {
		now = typeof next === "function" ? next(now) : next;
		const written = now;
		write(() => written);
		return written;
	});
	return [get, set];
}
export { syncSignal as t };
