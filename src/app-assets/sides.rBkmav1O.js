// node_modules/@ui-sdk/core/dist/foundation/platform/env.js
var isBrowser = typeof window !== "undefined" && typeof document !== "undefined";
function isIOS() {
	return isBrowser && (/iP(hone|ad|od)/.test(navigator.platform) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isAndroid() {
	return isBrowser && /Android/i.test(navigator.userAgent);
}
function isRTL(el) {
	return !!el && isBrowser && getComputedStyle(el).direction === "rtl";
}
// node_modules/@ui-sdk/core/dist/foundation/platform/sides.js
var isLogical = (side) => side === "start" || side === "end" || side === "inline-start" || side === "inline-end";
function physicalSide(side, rtl = false) {
	if (side === "start" || side === "inline-start") return rtl ? "right" : "left";
	if (side === "end" || side === "inline-end") return rtl ? "left" : "right";
	return side;
}
var opposite = {
	top: "bottom",
	bottom: "top",
	left: "right",
	right: "left"
};
export { isBrowser as a, isAndroid as i, opposite as n, isIOS as o, physicalSide as r, isRTL as s, isLogical as t };
