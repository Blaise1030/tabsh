// src/app/ui/dom.ts
var isMac = /Mac|iPhone|iPad/.test(navigator.platform);
var phone = matchMedia("(max-width: 799px) and (pointer: coarse)");
var narrow = matchMedia("(max-width: 799px)");
export { narrow as n, phone as r, isMac as t };
