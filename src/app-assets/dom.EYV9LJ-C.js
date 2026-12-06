// src/app/ui/dom.ts
var isMac = /Mac|iPhone|iPad/.test(navigator.platform);
var phone = matchMedia("(max-width: 799px) and (pointer: coarse)");
export { phone as n, isMac as t };
