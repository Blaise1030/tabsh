import { B as enforceLoadingBoundary, C as $PROXY, E as hasStaticKeys, F as sourceHas, G as resetErrorHalt, I as sourceKeys, J as untrack, K as runRefCallback, L as viewOf, N as resolvedTable, P as sourceGet, R as ROOT_ERROR_HOOK, T as flatten, U as getOwner, V as flush, W as heldRead$1, c as createComponent, d as createMemo, i as OBSERVE, k as omit, m as createRoot, p as createRenderEffect, q as runWithOwner, t as DEV, u as createEffect, v as dynamicCore$1, w as OmitView, x as sharedConfig$1, y as enableHydration, z as createOwner } from "./solid.dev.0vK90Kku.js";
// node_modules/solid-js/dist/internal.js
var heldRead = heldRead$1;
var dynamicCore = dynamicCore$1;
var sharedConfig = sharedConfig$1;
// node_modules/@solidjs/web/dist/web.dev.js
var DOMWithState = {
	INPUT: {
		value: 1,
		defaultValue: 2,
		checked: 1,
		defaultChecked: 2
	},
	SELECT: { value: 1 },
	OPTION: {
		value: 1,
		selected: 1,
		defaultSelected: 2
	},
	TEXTAREA: {
		value: 1,
		defaultValue: 2
	},
	VIDEO: {
		muted: 1,
		defaultMuted: 2
	},
	AUDIO: {
		muted: 1,
		defaultMuted: 2
	}
};
var ChildProperties = /*#__PURE__*/ new Set([
	"innerHTML",
	"textContent",
	"innerText",
	"children"
]);
var $$SLOT = /*#__PURE__*/ Symbol("slot");
var $$INDEX = /*#__PURE__*/ Symbol("index");
var $$HOST = /*#__PURE__*/ Symbol("host");
var DelegatedEvents = /*#__PURE__*/ new Set([
	"beforeinput",
	"click",
	"dblclick",
	"contextmenu",
	"focusin",
	"focusout",
	"input",
	"keydown",
	"keyup",
	"mousedown",
	"mousemove",
	"mouseout",
	"mouseover",
	"mouseup",
	"pointerdown",
	"pointermove",
	"pointerout",
	"pointerover",
	"pointerup",
	"touchend",
	"touchmove",
	"touchstart"
]);
var SVGElements = /*#__PURE__*/ new Set([
	"altGlyph",
	"altGlyphDef",
	"altGlyphItem",
	"animate",
	"animateColor",
	"animateMotion",
	"animateTransform",
	"circle",
	"clipPath",
	"color-profile",
	"cursor",
	"defs",
	"desc",
	"ellipse",
	"feBlend",
	"feColorMatrix",
	"feComponentTransfer",
	"feComposite",
	"feConvolveMatrix",
	"feDiffuseLighting",
	"feDisplacementMap",
	"feDistantLight",
	"feDropShadow",
	"feFlood",
	"feFuncA",
	"feFuncB",
	"feFuncG",
	"feFuncR",
	"feGaussianBlur",
	"feImage",
	"feMerge",
	"feMergeNode",
	"feMorphology",
	"feOffset",
	"fePointLight",
	"feSpecularLighting",
	"feSpotLight",
	"feTile",
	"feTurbulence",
	"filter",
	"font",
	"font-face",
	"font-face-format",
	"font-face-name",
	"font-face-src",
	"font-face-uri",
	"foreignObject",
	"g",
	"glyph",
	"glyphRef",
	"hkern",
	"image",
	"line",
	"linearGradient",
	"marker",
	"mask",
	"metadata",
	"missing-glyph",
	"mpath",
	"path",
	"pattern",
	"polygon",
	"polyline",
	"radialGradient",
	"rect",
	"set",
	"stop",
	"svg",
	"switch",
	"symbol",
	"text",
	"textPath",
	"tref",
	"tspan",
	"use",
	"view",
	"vkern"
]);
var MathMLElements = /*#__PURE__*/ new Set([
	"annotation",
	"annotation-xml",
	"maction",
	"math",
	"menclose",
	"merror",
	"mfenced",
	"mfrac",
	"mi",
	"mmultiscripts",
	"mn",
	"mo",
	"mover",
	"mpadded",
	"mphantom",
	"mprescripts",
	"mroot",
	"mrow",
	"ms",
	"mspace",
	"msqrt",
	"mstyle",
	"msub",
	"msubsup",
	"msup",
	"mtable",
	"mtd",
	"mtext",
	"mtr",
	"munder",
	"munderover",
	"semantics"
]);
var Namespaces = {
	svg: "http://www.w3.org/2000/svg",
	mathml: "http://www.w3.org/1998/Math/MathML",
	xlink: "http://www.w3.org/1999/xlink",
	xml: "http://www.w3.org/XML/1998/namespace"
};
var transparentOptions = {
	transparent: true,
	sync: true
};
var spreadName;
var spreadLoc;
function setSpreadName(name, loc) {
	spreadName = name;
	spreadLoc = loc;
}
var syncOptions = { sync: true };
var bindingEffect = null;
function tagElement(node) {
	if (bindingEffect !== null && bindingEffect._devElement === void 0) bindingEffect._devElement = node;
}
function effect(fn, effectFn, options) {
	if (spreadName !== void 0 && (options === void 0 || options.name === void 0)) options = {
		...options,
		name: spreadName + ".spread",
		loc: spreadLoc
	};
	const nodeOptions = options ? {
		sync: true,
		...options,
		transparent: !options.scope
	} : transparentOptions;
	{
		let node = null;
		createRenderEffect((prev) => {
			node = getOwner();
			return fn(prev);
		}, (value, prev) => {
			const outer = bindingEffect;
			bindingEffect = node;
			try {
				return effectFn(value, prev);
			} finally {
				bindingEffect = outer;
			}
		}, nodeOptions);
		return;
	}
}
function memo(fn) {
	return getOwner() ? createMemo(() => fn(), syncOptions) : fn;
}
function reconcileArrays(parentNode, a, b, marker) {
	let bLength = b.length, aEnd = a.length, bEnd = bLength, aStart = 0, bStart = 0, stamped, after, index, anchor;
	while (aStart < aEnd && a[aStart] === b[bStart]) {
		aStart++;
		bStart++;
	}
	if (aStart === aEnd && bStart === bEnd) return;
	const mv = parentNode.moveBefore && parentNode.isConnected;
	const slot = marker || parentNode;
	const insert = (n, ref) => {
		mv && n.isConnected ? parentNode.moveBefore(n, ref) : parentNode.insertBefore(n, ref);
		if (marker || n[$$SLOT]) n[$$SLOT] = slot;
	};
	if (!aEnd) {
		for (const n of b) insert(n, marker);
		return;
	}
	const isLive = (n) => n && n.parentNode === parentNode && (!(n = n[$$SLOT]) || n === slot);
	const ref = (k) => {
		while (k < bLength && !isLive(b[k])) k++;
		return b[k] || (after && after.parentNode !== parentNode ? marker || null : after);
	};
	after = isLive(anchor = a[aEnd - 1]) ? anchor.nextSibling : marker || null;
	while (aStart < aEnd || bStart < bEnd) {
		if (a[aStart] === b[bStart]) {
			aStart++;
			bStart++;
			continue;
		}
		while (aEnd > aStart && bEnd > bStart && a[aEnd - 1] === b[bEnd - 1]) {
			aEnd--;
			bEnd--;
		}
		if (aEnd === aStart) {
			anchor = ref(bEnd);
			while (bStart < bEnd) insert(b[bStart++], anchor);
		} else if (!isLive(anchor = a[aStart])) aStart++;
		else if (b[bStart] === a[aEnd - 1] && (anchor === b[bEnd - 1] || !stamped && anchor === b[bStart + 1] && a[aStart + 1] === b[bStart + 2])) do {
			insert(a[--aEnd], anchor);
			bStart++;
		} while (aStart < aEnd - 1 && bStart < bEnd && anchor === b[bEnd - 1] && b[bStart] === a[aEnd - 1]);
		else if (bStart < bEnd && anchor === b[bEnd - 1] && a[aStart + 1] !== b[bEnd - 2] && isLive(b[bStart]) && isLive(a[aEnd - 1])) {
			insert(anchor, ref(bEnd));
			aStart++;
			bEnd--;
		} else {
			if (!stamped) {
				stamped = 1;
				for (index = bStart; index < bEnd;) b[index][$$INDEX] = index++;
			}
			if ((index = anchor[$$INDEX]) >= 0 && b[index] === anchor) {
				if (bStart < index && index < bEnd) {
					let i = aStart, sequence = 1;
					while (++i < aEnd && i < bEnd && a[i] === b[index + sequence]) sequence++;
					if (sequence > index - bStart) while (bStart < index) insert(b[bStart++], anchor);
					else {
						const newNode = b[bStart++];
						aStart++;
						mv ? insert(newNode, anchor) : parentNode.replaceChild(newNode, anchor);
						if (marker || newNode[$$SLOT]) newNode[$$SLOT] = slot;
					}
				} else aStart++;
			} else {
				anchor.remove();
				aStart++;
			}
		}
	}
}
function emitFinding(finding, subject = getOwner()) {
	if (OBSERVE === void 0) return;
	const entry = OBSERVE.diagnostics.emit(finding, subject);
	if (DEV !== void 0) DEV.report(entry);
}
function devCheck(finding, subject) {
	emitFinding(finding, subject);
}
function unscopedHoleAllocatedIds(before, after, site, subject) {
	devCheck({
		code: "UNSCOPED_HOLE_ALLOCATED_IDS",
		kind: "render",
		severity: "warn",
		message: `[UNSCOPED_HOLE_ALLOCATED_IDS] A JSX hole received ${site.name ? `\`${site.name}\`` : "a function"} instead of a value, and calling it built hydratable content. The hole is unscoped, so that content took ids from the enclosing scope's counter: ${site.registered !== void 0 ? `the server evaluated it at ${before} (→ ${after}), after the scoped holes that follow it had reserved theirs, but it was registered at ${site.registered}, where the client builds it in place` : `the client built it in place at ${before} (→ ${after}) and its content missed its server-rendered keys, because the server evaluates it after the scoped holes that follow it`}. The hydration keys of this hole's content and of the holes after it permute between server and client. Pass the built value — call it at the hole (\`{${site.name || "render"}()}\`) or assign the result first — rather than the function; a function is not a JSX.Element, so this shape is reached only from JavaScript or through a cast.`,
		data: {
			before,
			after,
			...site
		}
	}, subject);
}
var lowercaseEventAttributesReported = /*#__PURE__*/ new Set();
function lowercaseEventAttribute(name, node) {
	if (lowercaseEventAttributesReported.has(name)) return;
	lowercaseEventAttributesReported.add(name);
	const event = name.slice(name.charAt(2) === ":" ? 3 : 2);
	const handler = "on" + event.charAt(0).toUpperCase() + event.slice(1);
	devCheck({
		code: "LOWERCASE_EVENT_ATTRIBUTE",
		kind: "render",
		severity: "warn",
		message: `[LOWERCASE_EVENT_ATTRIBUTE] \`${name}\` received a function, but \`${name}\` is an attribute in Solid 2.0, not an event handler: the function was set as the attribute's text. Use \`${handler}\` for event handlers.`,
		data: {
			name,
			handler,
			tag: node.localName
		}
	});
}
var statefulWrites = /*#__PURE__*/ new WeakMap();
function statefulRecord(node, prop) {
	if (DOMWithState[node.nodeName]?.[prop] !== 1 || node.nodeName === "SELECT") return;
	let records = statefulWrites.get(node);
	if (!records) statefulWrites.set(node, records = {});
	return records;
}
function checkStatefulWrite(node, prop, value) {
	const record = statefulRecord(node, prop)?.[prop];
	if (!record || record.w || value !== record.v || node[prop] === record.d) return;
	record.w = 1;
	const tag = node.localName;
	const type = tag === "input" ? node.type : void 0;
	const name = node.getAttribute("name") || void 0, id = node.id || void 0;
	let element = `<${tag}`;
	if (type) element += ` type="${type}"`;
	if (name) element += ` name="${name}"`;
	else if (id) element += ` id="${id}"`;
	element += `>.${prop}`;
	const handler = prop === "muted" ? "onVolumeChange" : prop === "value" ? "onInput" : "onChange";
	const defaultProp = "default" + prop.charAt(0).toUpperCase() + prop.slice(1);
	devCheck({
		code: "UNCOMMITTED_INPUT_OVERWRITTEN",
		kind: "render",
		severity: "warn",
		message: `[UNCOMMITTED_INPUT_OVERWRITTEN] ${element} was changed by the user, but the change was never committed to the signal bound to \`${prop}\`, and Solid is writing the bound value back over it: the user's input is lost. A compiled \`${prop}\` binding re-applies the bound value whenever its effect runs — here with the value unchanged, because another binding in the same template changed, a spread re-ran, or the source fired with an equal value — and the signal is the source of truth. Write the signal on every edit (\`${handler}={e => setValue(e.currentTarget.${prop})}\`, a draft signal you commit later), use \`${defaultProp}\` for an uncontrolled element, or write a rejected edit back explicitly (\`e.currentTarget.${prop} = next\`).`,
		data: {
			tag,
			prop,
			type,
			name,
			id
		}
	});
}
function recordStatefulWrite(node, prop, value) {
	const records = statefulRecord(node, prop);
	if (records) records[prop] = {
		v: value,
		d: node[prop],
		w: records[prop]?.w
	};
}
var EVENT_KEY = "_$$";
var $$EVENT_OWNER = "_$SOLID_EVENT_OWNER";
var $$EVENT_TUPLE = Symbol();
var hasOwn = Object.prototype.hasOwnProperty;
var INNER_OWNED = {};
var delegatedEvents = /* @__PURE__ */ new Set();
var delegatedContainers = /* @__PURE__ */ new Map();
function render(code, element, init, options = {}) {
	if (!element) throw new Error("The `element` passed to `render(..., element)` doesn't exist. Make sure `element` exists in the document.");
	resetErrorHalt();
	enforceLoadingBoundary(true);
	let disposer;
	registerDelegatedRoot(element);
	try {
		createRoot((dispose) => {
			disposer = dispose;
			if (options.onError) getOwner()[ROOT_ERROR_HOOK] = options.onError;
			const tree = code();
			if (element === document) effect(() => flatten(tree), () => {});
			else insert(element, () => tree, element.firstChild ? null : void 0, init, {
				...options.insertOptions,
				schedule: true
			});
		}, { id: options.renderId });
		flush();
	} catch (err) {
		if (disposer) disposer();
		unregisterDelegatedRoot(element);
		throw err;
	} finally {
		enforceLoadingBoundary(false);
	}
	return () => {
		disposer();
		unregisterDelegatedRoot(element);
		element.textContent = "";
	};
}
function create(html, bypassGuard, flag) {
	if (isHydrating() && !bypassGuard) throw new Error("Failed attempt to create new DOM elements during hydration. Check that the libraries you are using support hydration.");
	if (/^<(html|head|body)[\s>]/i.test(html)) throw new Error("Document shell templates (<html>, <head>, <body>) cannot be client-created: a <template> parse strips those tags. Render this component through hydrate(), where the document shell already exists.");
	const t = document.createElement("template");
	t.innerHTML = html;
	const node = t.content.firstChild;
	return flag === 2 ? node.firstChild : node;
}
function template(html, flag) {
	let node;
	const fn = (bypassGuard) => (node || (node = create(html, bypassGuard, flag)), flag === 1 ? document.importNode(node, true) : node.cloneNode(true));
	fn._html = flag === 2 ? html.replace(/^<[^>]+>/, "") : html;
	return fn;
}
function delegateEvents(eventNames) {
	for (const name of eventNames) if (!delegatedEvents.has(name)) {
		delegatedEvents.add(name);
		delegatedContainers.forEach((state, container) => attachDelegatedEvent(name, container, state));
	}
}
function registerDelegatedRoot(root) {
	registerDelegatedContainer(root, root);
}
function unregisterDelegatedRoot(root) {
	unregisterDelegatedContainer(root, root);
}
function registerDelegatedContainer(container, owner = container) {
	if (!container || !owner) return;
	let state = delegatedContainers.get(container);
	if (!state) delegatedContainers.set(container, state = {
		owners: /* @__PURE__ */ new Map(),
		handlers: /* @__PURE__ */ new Map()
	});
	state.owners.set(owner, (state.owners.get(owner) || 0) + 1);
	delegatedEvents.forEach((name) => attachDelegatedEvent(name, container, state));
}
function unregisterDelegatedContainer(container, owner = container) {
	const state = delegatedContainers.get(container);
	if (!state) return;
	const count = state.owners.get(owner);
	if (count > 1) state.owners.set(owner, count - 1);
	else state.owners.delete(owner);
	if (state.owners.size) return;
	state.handlers.forEach((handler, name) => {
		container.removeEventListener(name, resetDelegatedEvent, true);
		container.removeEventListener(name, handler);
	});
	delegatedContainers.delete(container);
}
function resetDelegatedEvent(e) {
	delete e[$$EVENT_OWNER];
}
function attachDelegatedEvent(name, container, state) {
	if (state.handlers.has(name)) return;
	const handler = (e) => dispatchAsInteraction(e, () => eventHandler(e, container, state));
	state.handlers.set(name, handler);
	container.addEventListener(name, resetDelegatedEvent, true);
	container.addEventListener(name, handler);
}
function describeEventTarget(target) {
	if (!target || typeof target.tagName !== "string") return void 0;
	const tag = target.tagName.toLowerCase();
	let out = tag;
	if (target.id) out += `#${target.id}`;
	else if (typeof target.name === "string" && target.name) out += `[name=${target.name}]`;
	if (tag !== "input" && tag !== "textarea" && tag !== "select") {
		const text = (target.textContent || "").trim().replace(/\s+/g, " ");
		if (text) out += ` "${text.length > 30 ? text.slice(0, 29) + "…" : text}"`;
	}
	return out;
}
function interactionStart(e) {
	const at = e.timeStamp;
	return typeof at === "number" && at >= 0 && at <= performance.now() ? at : void 0;
}
function dispatchAsInteraction(e, fn) {
	return OBSERVE.attribution.withInteraction({
		type: e.type,
		target: describeEventTarget(e.target),
		at: interactionStart(e),
		event: e
	}, fn);
}
function getDelegatedRoot(node) {
	while (node) {
		if (delegatedContainers.get(node)?.owners.has(node)) return node;
		node = parentOf(node);
	}
}
var parentOf = (node) => node._$host || node.parentNode || node.host;
function findOwner(node, state) {
	let distance = 0;
	while (node) {
		if (state.owners.has(node)) return {
			owner: node,
			distance
		};
		distance++;
		node = parentOf(node);
	}
}
function setProperty(node, name, value) {
	tagElement(node);
	if (isHydrating(node)) return;
	const nodeName = node.nodeName;
	checkStatefulWrite(node, name, value);
	if (name === "value" && nodeName === "SELECT") writeSelectValue(node, value);
	else if ((name === "value" || name === "defaultValue") && (nodeName === "INPUT" || nodeName === "TEXTAREA")) {
		if (value == null && /^(checkbox|radio)$/.test(node.type)) node.removeAttribute("value");
		else node[name] = value ?? "";
	} else node[name] = value;
	recordStatefulWrite(node, name, value);
	reclaimAttribute(node, name);
}
var claimHandlers = null;
var claimAttributeSets = [];
function runClaimHandlers(handlers, node) {
	for (let i = 0; i < handlers.length; i++) handlers[i](node);
}
function reclaimAttribute(node, name) {
	if (claimHandlers !== null && node._$claimed && claimAttributeSets.some((set) => set.includes(name.slice(name.indexOf(":") + 1)))) runClaimHandlers(claimHandlers, node);
}
function claimElement(node, owner) {
	if (claimHandlers !== null && !node._$claimed) {
		node._$claimed = true;
		if (owner === void 0) runClaimHandlers(claimHandlers, node);
		else runWithOwner(owner, () => runClaimHandlers(claimHandlers, node));
	}
	return node;
}
function setAttribute(node, name, value) {
	tagElement(node);
	if (typeof value === "function" && name.startsWith("on")) lowercaseEventAttribute(name, node);
	if (isHydrating(node)) return;
	const selectMultiple = name === "multiple" && node.localName === "select";
	if (value == null || value === false) node.removeAttribute(name);
	else {
		node.setAttribute(name, value === true ? "" : value);
		if (selectMultiple && !node._$multiple) {
			const options = node.options;
			for (let i = 0; i < options.length; i++) if (options[i].defaultSelected) options[i].selected = true;
		}
	}
	if (selectMultiple) node._$multiple = true;
	reclaimAttribute(node, name);
}
function setAttributeNS(node, namespace, name, value) {
	tagElement(node);
	if (isHydrating(node)) return;
	if (value == null || value === false) node.removeAttributeNS(namespace, name.indexOf(":") > -1 ? name.split(":").pop() : name);
	else node.setAttributeNS(namespace, name, value === true ? "" : value);
	reclaimAttribute(node, name);
}
function className(node, value, prev) {
	tagElement(node);
	if (typeof value === "number") value = "" + value;
	if (typeof prev === "number") prev = "" + prev;
	if (isHydrating(node)) {
		node._$classes = value && typeof value === "object" ? classListToObject(value) : void 0;
		return;
	}
	if (value == null || value === false) {
		if (prev || node._$classes) {
			node.removeAttribute("class");
			node._$classes = void 0;
		}
		return;
	}
	if (typeof value === "string") {
		if (node._$classes) node._$classes = void 0;
		value !== prev && node.setAttribute("class", value);
		return;
	}
	let applied;
	if (typeof prev === "string") {
		applied = {};
		node.removeAttribute("class");
	} else applied = node._$classes || classListToObject(prev || {});
	value = classListToObject(value);
	const classKeys = Object.keys(value);
	const prevKeys = Object.keys(applied);
	let i, len;
	for (i = 0, len = prevKeys.length; i < len; i++) {
		const key = prevKeys[i];
		if (!key || key === "undefined" || value[key]) continue;
		node.classList.remove(key);
	}
	for (i = 0, len = classKeys.length; i < len; i++) {
		const key = classKeys[i], classValue = !!value[key];
		if (!key || key === "undefined" || applied[key] === classValue || !classValue) continue;
		node.classList.add(key);
	}
	node._$classes = value;
}
function addEvent(node, name, handler, delegate) {
	if (delegate) {
		const key = EVENT_KEY + name;
		let data;
		if (Array.isArray(handler)) {
			data = handler[1];
			node[key] = handler[0];
		} else node[key] = handler;
		node[`${key}Data`] = data;
		return;
	}
	if (Array.isArray(handler)) {
		const handlerFn = handler[0];
		const listener = (e) => dispatchAsInteraction(e, () => handlerFn.call(node, handler[1], e));
		listener[$$EVENT_TUPLE] = handler;
		node.addEventListener(name, listener);
		return listener;
	}
	if (typeof handler === "function") {
		const listener = (e) => dispatchAsInteraction(e, () => handler.call(node, e));
		node.addEventListener(name, listener);
		return listener;
	}
	node.addEventListener(name, handler, typeof handler !== "function" && handler);
	return handler;
}
function style(node, value, prev) {
	tagElement(node);
	if (isHydrating(node)) return;
	if (!value) {
		if (prev || node._$styles) {
			setAttribute(node, "style");
			node._$styles = void 0;
		}
		return;
	}
	const nodeStyle = node.style;
	if (typeof value === "string") {
		node._$styles = void 0;
		return nodeStyle.cssText = value;
	}
	if (typeof prev === "string") {
		nodeStyle.cssText = "";
		prev = void 0;
	}
	let applied = node._$styles;
	if (!applied) applied = node._$styles = prev ? { ...prev } : {};
	let v, s;
	for (s in applied) if (!hasOwn.call(value, s) || value[s] == null) {
		nodeStyle.removeProperty(s);
		delete applied[s];
	}
	for (s in value) {
		if (!hasOwn.call(value, s)) continue;
		v = value[s];
		if (v != null && v !== applied[s]) {
			nodeStyle.setProperty(s, v);
			applied[s] = v;
		}
	}
}
function readShallow(value) {
	if (value === null || typeof value !== "object") return value;
	if (Array.isArray(value)) return value.map(readShallow);
	if (value[$PROXY] !== value) return value;
	const keys = Reflect.ownKeys(value);
	const out = {};
	for (let i = 0; i < keys.length; i++) {
		const k = keys[i];
		if (typeof k === "string") out[k] = value[k];
	}
	return out;
}
function setStyleProperty(node, name, value) {
	tagElement(node);
	if (isHydrating(node)) return;
	value != null ? node.style.setProperty(name, value) : node.style.removeProperty(name);
}
function spread(node, props, skipChildren, skip, name, loc) {
	if (name !== void 0) {
		const outer = spreadName;
		const outerLoc = spreadLoc;
		setSpreadName(name, loc);
		try {
			return spread(node, props, skipChildren, skip);
		} finally {
			setSpreadName(outer, outerLoc);
		}
	}
	const prevProps = {};
	const owner = claimHandlers !== null && (node.localName === "a" || node.localName === "form") ? getOwner() : void 0;
	let held = 0;
	const apply = (newProps) => {
		const r = newProps.ref;
		if (r !== prevProps.ref && (typeof r === "function" || Array.isArray(r))) ref(() => r, node);
		spreadHeld = held;
		assign(node, newProps, true, prevProps, true);
		spreadHeld = 0;
		if (owner !== void 0) claimElement(node, owner);
	};
	const read = (fn) => () => {
		const p = fn();
		held = heldRead();
		return p;
	};
	if (Array.isArray(props)) {
		effect(read(() => collectSources({}, props, void 0, skip)), apply);
		unscopedByDesign = node;
		if (!skipChildren && !(skip !== void 0 && skip("children"))) insert(node, () => {
			for (let i = props.length - 1; i >= 0; i--) {
				const s = resolveSource(props[i]);
				if (s && entryHas(s, "children")) return entryGet(s, "children");
			}
		});
		unscopedByDesign = null;
		return prevProps;
	}
	const collect = () => {
		const source = resolveSource(props);
		const newProps = {};
		const table = resolvedTable(source);
		if (table !== void 0) return collectTable(newProps, table, skip);
		if (source) {
			const view = viewOf(source);
			if (view instanceof OmitView) collectProps(newProps, view, 1, skip);
			else if (view !== void 0) collectSources(newProps, view.sources, view.kinds, skip);
			else collectProps(newProps, source, $PROXY in source ? 2 : 0, skip);
		}
		return newProps;
	};
	effect(read(collect), apply);
	unscopedByDesign = node;
	if (!skipChildren && !(skip !== void 0 && skip("children"))) {
		if (typeof props !== "function" && props != null && hasStaticKeys(props)) {
			const desc = Object.getOwnPropertyDescriptor(props, "children");
			if (desc !== void 0) {
				if (desc.get === void 0) insert(node, desc.value);
				else insert(node, () => props.children);
			}
		} else insert(node, () => {
			const source = resolveSource(props);
			return source && entryHas(source, "children") ? entryGet(source, "children") : void 0;
		});
	}
	unscopedByDesign = null;
	return prevProps;
}
function collectTable(out, table, skip) {
	for (const [prop, leaf] of table) {
		if (typeof prop !== "string" || prop === "children") continue;
		if (skip !== void 0 && skip(prop)) continue;
		const v = leaf[prop];
		out[prop] = prop === "style" || prop === "class" ? readShallow(v) : v;
	}
	return out;
}
function resolveSource(s) {
	return typeof s === "function" ? s() : s;
}
function entryHas(s, key) {
	const view = viewOf(s);
	return view instanceof OmitView ? sourceHas(view, 1, key) : key in s;
}
function entryGet(s, key) {
	const view = viewOf(s);
	return view instanceof OmitView ? sourceGet(view, 1, key) : s[key];
}
function collectSources(out, sources, kinds, skip) {
	const resolved = [];
	const resolvedKinds = [];
	for (let i = 0; i < sources.length; i++) pushEntry(resolved, resolvedKinds, sources[i], kinds !== void 0 ? kinds[i] : 3);
	for (let i = 0; i < resolved.length; i++) collectProps(out, resolved[i], resolvedKinds[i], skip, resolved, resolvedKinds, i + 1);
	return out;
}
function pushEntry(resolved, kinds, s, kind) {
	if (kind !== 3) {
		resolved.push(s);
		kinds.push(kind);
		return;
	}
	s = resolveSource(s);
	if (!s) return;
	const view = viewOf(s);
	if (view instanceof OmitView) {
		resolved.push(view);
		kinds.push(1);
	} else if (view !== void 0) {
		const f = view.sources, k = view.kinds;
		for (let j = 0; j < f.length; j++) pushEntry(resolved, kinds, f[j], k[j]);
	} else {
		resolved.push(s);
		kinds.push($PROXY in s ? 2 : 0);
	}
}
function collectProps(out, s, kind, skip, later, laterKinds, from) {
	const keys = sourceKeys(s, kind);
	outer: for (let i = 0; i < keys.length; i++) {
		const prop = keys[i];
		if (typeof prop !== "string" || prop === "children") continue;
		if (skip !== void 0 && skip(prop)) continue;
		if (later !== void 0) {
			for (let j = from; j < later.length; j++) if (sourceHas(later[j], laterKinds[j], prop)) continue outer;
		}
		const v = sourceGet(s, kind, prop);
		out[prop] = prop === "style" || prop === "class" ? readShallow(v) : v;
	}
}
function applyRef(r, element) {
	Array.isArray(r) ? r.flat(1e400).forEach((f) => f && f(element)) : r(element);
}
function ref(fn, element) {
	const resolved = untrack(fn);
	runRefCallback(() => applyRef(resolved, element));
}
function scope(fn) {
	fn.$s = true;
	return fn;
}
var SCOPE_OPTIONS = { scope: true };
var unscopedByDesign = null;
var reportedHoleSites = null;
var hydrationKeyMisses = 0;
function unscopedHoleSnapshot(accessor, parent) {
	if (accessor.$s || !sharedConfig.hydrating || parent === unscopedByDesign || sharedConfig.devPeekNextContextId === void 0) return void 0;
	return {
		next: sharedConfig.devPeekNextContextId(),
		misses: hydrationKeyMisses
	};
}
function checkUnscopedHole(snapshot, accessor, parent) {
	if (snapshot === void 0 || hydrationKeyMisses === snapshot.misses) return;
	const after = sharedConfig.devPeekNextContextId();
	if (after === snapshot.next) return;
	let site = parent.nodeName + "|" + accessor.name;
	for (let o = getOwner(); o !== null; o = o._parent) if (o._name) site = o._name + "|" + site;
	if ((reportedHoleSites || (reportedHoleSites = /* @__PURE__ */ new Set())).has(site)) return;
	reportedHoleSites.add(site);
	unscopedHoleAllocatedIds(snapshot.next, after, accessor.name ? { name: accessor.name } : {});
}
var hydrationRt = null;
var selectInsert = null;
var hostRt = null;
function installHostTagging() {
	hostRt = tagHost;
}
function checkParserMoved(parent, node) {
	const at = node.parentNode;
	if (!at || at === parent || parent.$$nest) return;
	parent.$$nest = 1;
	const wrapped = at.parentNode === parent && !at.hasAttribute("_hk");
	const p = `<${parent.localName}>`, n = `<${node.localName}>`;
	devCheck({
		code: "INVALID_HTML_NESTING",
		kind: "render",
		severity: "warn",
		message: `[INVALID_HTML_NESTING] The server rendered ${n} inside ${p}, which HTML does not allow there, and the browser's parser ` + (wrapped ? `wrapped it in a <${at.localName}> it added` : `moved it: it now sits in <${at.localName}>`) + `. Hydration keeps the parser's tree, so the page differs from a client render and Solid cannot update ${n} through ${p} (a removed node stays, a new one lands elsewhere). The nesting usually spans a component boundary, which the compiler cannot check. ` + (wrapped ? `Write the <${at.localName}> yourself: \`${p}<${at.localName}>…</${at.localName}></${parent.localName}>\`.` : `Change the outer element (a <div> for a <p> that holds blocks), or move ${n} out of ${p}.`),
		data: {
			parent: parent.localName,
			child: node.localName,
			found: at.localName
		}
	});
}
function installHydrationRuntime() {
	hydrationRt = {
		claimInitial(parent, multi, initial) {
			if (isHydrating(parent)) {
				if (!multi && initial === void 0 && parent) initial = claimChildNodes(parent);
				else if (Array.isArray(initial)) stripTextSeparators(initial);
			}
			return initial;
		},
		reclaimRegion(current, parent, marker) {
			if (!sharedConfig.hydrating || current == null || !parent.isConnected) return current;
			if (Array.isArray(current) ? current.every((n) => !n || n.isConnected) : current.isConnected) return current;
			let nodes;
			if (marker) {
				nodes = [];
				let node = marker.previousSibling, depth = 0;
				while (node) {
					if (node.nodeType === 8) {
						const v = node.nodeValue;
						if (v === "/") depth++;
						else if (v === "$") {
							if (depth === 0) break;
							depth--;
						}
					}
					nodes.unshift(node);
					node = node.previousSibling;
				}
			} else return claimChildNodes(parent);
			return stripTextSeparators(nodes);
		},
		dedupEvent(e) {
			return !!(sharedConfig.registry && sharedConfig.events && sharedConfig.events.find(([el, ev]) => ev === e));
		}
	};
}
function stripTextSeparators(nodes) {
	let j = 0;
	for (let i = 0; i < nodes.length; i++) {
		const node = nodes[i], t = node.nodeType;
		if (t === 8 && node.nodeValue === "!$") {
			node.remove();
			continue;
		}
		if (isPlaceholderScaffolding(node, t)) continue;
		nodes[j++] = node;
	}
	nodes.length = j;
	return nodes;
}
function claimChildNodes(parent) {
	const live = parent.childNodes;
	const out = [];
	for (let i = 0, n = live.length; i < n; i++) {
		const node = live[i], t = node.nodeType;
		if (t === 8 && node.nodeValue === "!$") {
			node.remove();
			i--;
			n--;
			continue;
		}
		if (isPlaceholderScaffolding(node, t)) continue;
		out.push(node);
	}
	return out;
}
function isPlaceholderScaffolding(node, t) {
	return t === 8 ? node.nodeValue.startsWith("pl-") : t === 1 && node.localName === "template" && node.id.startsWith("pl-");
}
function insert(parent, accessor, marker, current, options) {
	if (spreadName !== void 0 && (options === void 0 || options.name === void 0)) options = {
		...options,
		name: spreadName + ".children",
		loc: spreadLoc
	};
	const multi = marker !== void 0;
	if (multi && !current) current = [];
	if (hydrationRt !== null) current = hydrationRt.claimInitial(parent, multi, current);
	if (typeof accessor !== "function") {
		accessor = normalize(accessor, current, multi, true);
		if (typeof accessor !== "function") {
			insertExpression(parent, accessor, current, marker);
			hostRt !== null && options && options.host && hostRt(accessor, options.host);
			return;
		}
	}
	if (multi && current.length === 0) {
		const placeholder = document.createTextNode("");
		parent.insertBefore(placeholder, marker);
		current = [placeholder];
	}
	let ran = false;
	effect(() => {
		if (hydrationRt !== null) current = hydrationRt.reclaimRegion(current, parent, marker);
		const devNext = unscopedHoleSnapshot(accessor, parent);
		const value = normalize(accessor(), current, multi, true);
		checkUnscopedHole(devNext, accessor, parent);
		const again = ran;
		ran = true;
		if (typeof value !== "function") return value;
		effect(() => (hydrationRt !== null && (current = hydrationRt.reclaimRegion(current, parent, marker)), normalize(value, current, multi)), (inner) => {
			current = insertExpression(parent, inner, current, marker);
			hostRt !== null && options && options.host && hostRt(current, options.host);
		}, {
			...again && !(options && options.schedule) ? {
				...options,
				schedule: true
			} : options,
			_wide: true
		});
		checkUnscopedHole(devNext, accessor, parent);
		return INNER_OWNED;
	}, (value) => {
		if (value === INNER_OWNED) return;
		current = insertExpression(parent, value, current, marker);
		hostRt !== null && options && options.host && hostRt(current, options.host);
	}, accessor.$s ? options ? {
		...options,
		scope: true
	} : SCOPE_OPTIONS : options);
}
function assign(node, props, skipChildren, prevProps = {}, skipRef = false) {
	tagElement(node);
	const nodeName = node.nodeName;
	props || (props = {});
	for (const prop in prevProps) if (!(prop in props)) {
		if (prop === "children") continue;
		prevProps[prop] = assignProp(node, prop, null, prevProps[prop], skipRef, nodeName);
	}
	for (const prop in props) {
		if (prop === "children") {
			if (!skipChildren) insertExpression(node, normalize(props.children, void 0, false));
			continue;
		}
		prevProps[prop] = assignProp(node, prop, props[prop], prevProps[prop], skipRef, nodeName);
	}
}
function loadModuleAssets(mapping) {
	const hy = globalThis._$HY;
	if (!hy) return;
	const pending = [];
	for (const key in mapping) {
		if (hy.modules[key]) continue;
		const entryUrl = new URL(mapping[key], document.baseURI).href;
		if (!hy.loading[key]) hy.loading[key] = import(entryUrl).then((mod) => {
			hy.modules[key] = mod;
		}, (err) => {
			delete hy.loading[key];
			throw err;
		});
		pending.push(hy.loading[key]);
	}
	return pending.length ? Promise.all(pending).then(() => {}) : void 0;
}
function hydrate(code, element, options = {}) {
	enableHydration();
	installHydrationRuntime();
	const hy = globalThis._$HY;
	const id = options.renderId || "";
	if (hy.s && !hy.s[id] && !hy.s[""] && !hy.done && document.readyState === "loading") {
		let started, disposer;
		const start = () => started || (started = true, disposer = hydrate(code, element, options));
		(hy.sp || (hy.sp = [])).push([id, start]);
		hy.sw = (key) => hy.sp.forEach(([k, f]) => (!key || k === key) && queueMicrotask(f));
		document.addEventListener("DOMContentLoaded", start, { once: true });
		return () => {
			started = true;
			disposer && disposer();
		};
	}
	if (hy.done) return render(code, element, [...element.childNodes], options);
	const head = (element.nodeType === 9 ? element : element.ownerDocument).head;
	if (head && element.contains(head)) for (const n of [...head.childNodes]) {
		if (n.nodeType !== 1 || !n.hasAttribute("data-dh") || n.hasAttribute("data-dhf")) break;
		head.appendChild(n);
	}
	options.renderId ||= "";
	if (!globalThis._$HY.modules) globalThis._$HY.modules = {};
	if (!globalThis._$HY.loading) globalThis._$HY.loading = {};
	sharedConfig.completed = globalThis._$HY.completed;
	sharedConfig.events = globalThis._$HY.events;
	sharedConfig.load = (id) => globalThis._$HY.r[id];
	sharedConfig.has = (id) => id in globalThis._$HY.r;
	sharedConfig.gather = (root) => gatherHydratable(element, root);
	sharedConfig.loadModuleAssets = loadModuleAssets;
	sharedConfig.cleanupFragment = (id) => {
		const tpl = document.getElementById("pl-" + id);
		if (tpl) {
			let node = tpl.nextSibling;
			while (node) {
				const next = node.nextSibling;
				if (node.nodeType === 8 && node.nodeValue === "pl-" + id) {
					node.remove();
					break;
				}
				node.remove();
				node = next;
			}
			tpl.remove();
		}
	};
	sharedConfig.registry = /* @__PURE__ */ new Map();
	if (!sharedConfig.boundaryScopes) sharedConfig.boundaryScopes = /* @__PURE__ */ new Map();
	sharedConfig.captureBoundaryScope = (id) => {
		if (sharedConfig.registry) sharedConfig.boundaryScopes.set(id, {
			registry: sharedConfig.registry,
			gather: sharedConfig.gather
		});
	};
	sharedConfig.hydrating = true;
	sharedConfig.verifyHydration = () => {
		if (sharedConfig.registry && sharedConfig.registry.size) {
			const orphaned = [...sharedConfig.registry.values()].filter((node) => node.isConnected);
			sharedConfig.registry.clear();
			if (!orphaned.length) return;
			console.warn(`Hydration completed with ${orphaned.length} unclaimed server-rendered node(s):\n` + orphaned.map((node) => `  ${node.outerHTML.slice(0, 100)}`).join("\n"));
		}
	};
	const hyr = globalThis._$HY.r;
	const rootMapping = hyr && (hyr[options.renderId + "_assets"] || hyr["_assets"]);
	if (rootMapping && typeof rootMapping === "object") {
		const p = loadModuleAssets(rootMapping);
		if (p) {
			gatherHydratable(element, options.renderId);
			const registry = sharedConfig.registry;
			const gather = sharedConfig.gather;
			let disposer;
			p.then(() => {
				sharedConfig.registry = registry;
				sharedConfig.gather = gather;
				sharedConfig.hydrating = true;
				try {
					disposer = render(code, element, [...element.childNodes], options);
				} finally {
					sharedConfig.hydrating = false;
				}
			}, (err) => {
				sharedConfig.hydrating = false;
				sharedConfig.registry = void 0;
				if (element.nodeType === 9) {
					console.error("Hydration module preload failed for a document root; a document shell cannot be client-rendered, so hydration was abandoned and the page is not interactive.");
					(globalThis.reportError || console.error)(err);
					return;
				}
				console.error("Hydration module preload failed, falling back to client render:", err);
				disposer = render(code, element, [...element.childNodes], options);
			});
			return () => disposer && disposer();
		}
	}
	try {
		gatherHydratable(element, options.renderId);
		return render(code, element, [...element.childNodes], options);
	} finally {
		sharedConfig.hydrating = false;
	}
}
function getNextElement(template) {
	let key = sharedConfig.hydrating && getHydrationKey(), node = isHydrating() && sharedConfig.registry.get(key);
	if (!node) {
		if (!template) throw new Error(`Hydration Mismatch. Unable to find DOM nodes for hydration key: ${key}`);
		if (isHydrating()) {
			hydrationKeyMisses++;
			console.warn(`Hydration key miss for "${key}": no server-rendered element carries this key` + (template._html ? ` (template: ${template._html.slice(0, 60)})` : "") + ". A detached element was created instead; its subtree will not appear in the document or become interactive. This usually means the server and client hydration id namespaces are misaligned — when hydrating a subtree of a larger server render, wrap the document shell in <NoHydration> and re-enter with <Hydration> around the hydrated subtree (or pass hydrate() a renderId matching the server's <Hydration id>)." + (template._html && template._html.startsWith("<form") ? " If this <form> renders inside another <form> (through a component), the browser's HTML parser dropped it: forms cannot nest. Move it out of the outer form." : ""));
		}
		return template(true);
	}
	if (template && template._html) {
		const expected = template._html.match(/^<([^\s/>]+)/)?.[1];
		if (expected && node.localName !== expected) console.warn(`Hydration tag mismatch for key "${key}": expected <${expected}> but found`, node);
	}
	if (sharedConfig.completed) sharedConfig.completed.add(node);
	sharedConfig.registry.delete(key);
	return node;
}
function getNextMarker(start) {
	let end = start, count = 0, current = [];
	if (isHydrating(start)) while (end) {
		if (end.nodeType === 8) {
			const v = end.nodeValue;
			if (v === "$") count++;
			else if (v === "/") {
				if (count === 0) return [end, current];
				count--;
			}
		}
		current.push(end);
		end = end.nextSibling;
	}
	return [end, current];
}
function runHydrationEvents() {
	if (sharedConfig.events && !sharedConfig.events.queued) {
		queueMicrotask(() => {
			const { completed, events } = sharedConfig;
			if (!events) return;
			events.queued = false;
			while (events.length) {
				const [el, e, origin] = events[0];
				if (!completed.has(el)) return;
				events.shift();
				const target = origin || e.target;
				const replay = (container, state) => (Object.defineProperty(e, "target", {
					configurable: true,
					value: target
				}), eventHandler(e, container, state));
				let matchContainer, matchState, matchDistance, matches;
				for (const [container, state] of delegatedContainers) {
					if (!state.handlers.has(e.type)) continue;
					const entry = findOwner(target, state);
					if (!entry) continue;
					if (matchContainer) {
						if (!matches) matches = [{
							container: matchContainer,
							state: matchState,
							distance: matchDistance
						}];
						matches.push({
							container,
							state,
							distance: entry.distance
						});
					} else {
						matchContainer = container;
						matchState = state;
						matchDistance = entry.distance;
					}
				}
				if (matches) {
					matches.sort((a, b) => a.distance - b.distance);
					for (let i = 0; i < matches.length; i++) replay(matches[i].container, matches[i].state);
				} else if (matchContainer) replay(matchContainer, matchState);
				delete e.target;
				flush();
			}
			if (sharedConfig.done) {
				sharedConfig.events = _$HY.events = null;
				sharedConfig.completed = _$HY.completed = null;
			}
		});
		sharedConfig.events.queued = true;
	}
}
function isHydrating(node) {
	if (!sharedConfig.hydrating) return false;
	if (sharedConfig.isClaiming && !sharedConfig.isClaiming()) return false;
	if (!node || node.isConnected) return true;
	return serverComponentClaims !== null && serverComponentClaims.claimed(node);
}
var serverComponentClaims = null;
function classListToObject(classList) {
	if (Array.isArray(classList)) {
		const result = {};
		flattenClassList(classList, result);
		classList = result;
	}
	if (classList && typeof classList === "object") {
		const result = {}, keys = Object.keys(classList);
		for (let i = 0, len = keys.length; i < len; i++) {
			const key = keys[i];
			if (!classList[key]) continue;
			const classNames = key.trim().split(/\s+/);
			for (let j = 0, nameLen = classNames.length; j < nameLen; j++) classNames[j] && (result[classNames[j]] = true);
		}
		return result;
	}
	return classList;
}
function flattenClassList(list, result) {
	for (let i = 0, len = list.length; i < len; i++) {
		const item = list[i];
		if (Array.isArray(item)) flattenClassList(item, result);
		else if (typeof item === "object" && item != null) Object.assign(result, item);
		else if (typeof item !== "boolean" && (item || item === 0)) result[item] = true;
	}
}
var spreadHeld = 0;
function assignProp(node, prop, value, prev, skipRef, nodeName) {
	if (prop === "style") return style(node, value, prev), value;
	if (prop === "class") return className(node, value, prev), value;
	if (value === prev && (spreadHeld || DOMWithState[nodeName]?.[prop] !== 1)) return prev;
	if (prop === "ref") {
		if (!skipRef && value) ref(() => value, node);
		return value;
	}
	let c;
	const hasNamespace = prop.indexOf(":") > -1;
	if (!hasNamespace && prop.startsWith("on") && (c = prop.charCodeAt(2)) > 64 && c < 91) {
		const name = prop.slice(2).toLowerCase();
		const delegate = DelegatedEvents.has(name);
		if (!delegate && prev) {
			if (Array.isArray(value) && typeof prev === "function" && prev[$$EVENT_TUPLE] === value) return prev;
			node.removeEventListener(name, prev, typeof prev !== "function" && prev);
		}
		if (delegate || value) {
			const attached = addEvent(node, name, value, delegate);
			delegate && delegateEvents([name]);
			if (!delegate) return attached;
		}
	} else if (hasNamespace && prop.slice(0, 5) === "prop:" || ChildProperties.has(prop) || DOMWithState[nodeName]?.[prop]) {
		if (hasNamespace) prop = prop.slice(5);
		else if (isHydrating(node)) return value;
		checkStatefulWrite(node, prop, value);
		if (prop === "value" && nodeName === "SELECT") writeSelectValue(node, value);
		else if ((prop === "value" || prop === "defaultValue") && (nodeName === "INPUT" || nodeName === "TEXTAREA")) {
			if (value == null && /^(checkbox|radio)$/.test(node.type)) node.removeAttribute("value");
			else node[prop] = value ?? "";
		} else node[prop] = value;
		recordStatefulWrite(node, prop, value);
		reclaimAttribute(node, prop);
	} else {
		const ns = hasNamespace && Namespaces[prop.split(":")[0]];
		if (ns) setAttributeNS(node, ns, prop, value);
		else setAttribute(node, prop, value);
	}
	return value;
}
function eventHandler(e, container, state) {
	if (hydrationRt !== null && hydrationRt.dedupEvent(e)) return;
	const prev = e[$$EVENT_OWNER];
	let resumeNode;
	if (prev) {
		if (prev === true || prev === container || !container.contains(prev)) return;
		resumeNode = prev;
	}
	const owner = state.owners.size === 1 && state.owners.has(container) ? container : findOwner(e.target, state)?.owner;
	if (!owner) return;
	if (owner === resumeNode) return;
	e[$$EVENT_OWNER] = owner;
	let node = resumeNode || e.target;
	const key = EVENT_KEY + e.type;
	const define = (name, value) => Object.defineProperty(e, name, {
		configurable: true,
		value
	});
	const handleNode = () => {
		const handler = node[key];
		if (handler && !node.disabled) {
			define("currentTarget", node);
			const data = node[`${key}Data`];
			data !== void 0 ? handler.call(node, data, e) : typeof handler === "function" ? handler.call(node, e) : handler.handleEvent(e);
			if (e.cancelBubble) return;
		}
		node.host && typeof node.host !== "string" && !node.host._$host && node.contains(e.target) && define("target", node.host);
		return true;
	};
	const atOwner = () => node === owner || node.parentNode === owner;
	const walkUpTree = () => {
		while (node && handleNode() && !atOwner()) node = parentOf(node);
	};
	if (resumeNode) {
		if (resumeNode === e.target) node = parentOf(resumeNode);
		if (node && node !== owner) walkUpTree();
	} else if (e.composedPath) {
		const path = e.composedPath();
		if (path.length) {
			define("target", path[0]);
			for (let i = 0; i < path.length; i++) {
				node = path[i];
				if (!handleNode()) break;
				if (node._$host) {
					node = node._$host;
					walkUpTree();
					break;
				}
				if (atOwner()) break;
			}
		} else walkUpTree();
	} else walkUpTree();
	delete e.target;
	delete e.currentTarget;
}
function insertExpression(parent, value, current, marker) {
	tagElement(parent);
	if (hydrationRt !== null && isHydrating(parent)) {
		if (value && value !== current) {
			const arr = Array.isArray(value);
			for (const n of arr ? value : [value]) if (n && n.nodeType) {
				if (!isHydrating(n)) return current;
				if (n.nodeType === 1 && parent.nodeType === 1) checkParserMoved(parent, n);
			} else if (arr && (typeof n === "string" || typeof n === "number")) return current;
		}
		return value;
	}
	if (value === current) return value;
	if (hydrationRt !== null && sharedConfig.hydrating && value && value.length !== 0) {
		const tracked = [].concat(current ?? []);
		if ([].concat(value).every((n) => (n === tracked[0] && tracked.shift(), n?.parentNode === parent)) && !tracked.length) return value;
	}
	const t = typeof value;
	if (t === "string" || t === "number") {
		const tc = typeof current;
		if (tc === "string" || tc === "number") parent.firstChild.data = value;
		else if (ownsAllChildren(parent, current)) parent.textContent = value;
		else {
			removeOwnedChildren(parent, current);
			parent.insertBefore(document.createTextNode(value), parent.firstChild);
		}
	} else if (value === void 0) cleanChildren(parent, current, marker);
	else if (value.nodeType) {
		if (Array.isArray(current)) cleanChildren(parent, current, marker ?? null, value);
		else if (current != null && current.nodeType) current.parentNode === parent ? parent.replaceChild(value, current) : parent.appendChild(value);
		else if (current != null && parent.firstChild) parent.replaceChild(value, parent.firstChild);
		else parent.appendChild(value);
		if (marker || value[$$SLOT]) value[$$SLOT] = marker || parent;
	} else if (Array.isArray(value)) {
		const currentArray = Array.isArray(current);
		for (let i = 0, len = value.length; i < len; i++) {
			const item = value[i], t = typeof item;
			if (t === "string" || t === "number") {
				const prev = currentArray ? current[i] : void 0;
				if (prev && prev.nodeType === 3) {
					const last = prev._$d;
					if (last !== item && (last !== void 0 || prev.data !== "" + item)) prev.data = prev._$d = item;
					value[i] = prev;
				} else value[i] = document.createTextNode(item);
			}
		}
		if (value.length === 0) cleanChildren(parent, current, marker);
		else if (currentArray) reconcileArrays(parent, current, value, marker);
		else {
			if (current != null) cleanChildren(parent, current);
			reconcileArrays(parent, [], value);
		}
	} else devCheck({
		code: "UNRECOGNIZED_INSERT_VALUE",
		kind: "render",
		severity: "warn",
		message: `[UNRECOGNIZED_INSERT_VALUE] Unrecognized value. Skipped inserting (${typeof value}).`,
		data: {
			type: typeof value,
			value
		}
	});
	selectInsert && selectInsert(parent);
	return value;
}
function selectChange(e) {
	(e = e.currentTarget || e)._$v = null;
	e.removeEventListener("change", selectChange, true);
}
function writeSelectValue(node, value) {
	const had = node._$v && node._$v.map;
	if (value != null && value.map) had || node.addEventListener("change", selectChange, true);
	else had && node.removeEventListener("change", selectChange, true);
	const write = node._$n = (node._$n || 0) + 1;
	if (value == null) {
		node._$v = null;
		return queueMicrotask(() => node._$n === write && (node.value = value)) || (node.value = value);
	}
	node._$v = value;
	(selectInsert ||= applySelectValue)(node);
	queueMicrotask(() => selectInsert(node));
}
function applySelectValue(p) {
	p && p._$v == null && (p = p.parentNode);
	const v = p && p._$v;
	if (v == null) return;
	if (v.map) {
		const o = [...p.options];
		for (let i = 0; i < o.length; i++) o[i].selected = v.some((x) => x == o[i].value);
		v.every((x) => o.some((el) => el.value == x)) && selectChange(p);
	} else p.value = v, p.selectedIndex > -1 && p.value == v && (p._$v = null);
}
function normalize(value, current, multi, doNotUnwrap) {
	value = flatten(value, {
		skipNonRendered: true,
		doNotUnwrap
	});
	if (doNotUnwrap && typeof value === "function") return value;
	if (multi && !Array.isArray(value)) value = [value != null ? value : ""];
	if (hydrationRt !== null && sharedConfig.hydrating && Array.isArray(value)) for (let i = 0, len = value.length; i < len; i++) {
		const item = value[i], prev = current && current[i], t = typeof item;
		if ((t === "string" || t === "number") && prev && prev.nodeType === 3 && isHydrating(prev)) value[i] = prev;
	}
	return value;
}
function hostGetter() {
	return this[$$HOST]();
}
function tagHost(value, host) {
	if (Array.isArray(value)) for (let i = 0, len = value.length; i < len; i++) tagHost(value[i], host);
	else if (value && value.nodeType && value[$$HOST] !== host) {
		value[$$HOST] = host;
		Object.defineProperty(value, "_$host", {
			get: hostGetter,
			configurable: true
		});
	}
}
function ownsAllChildren(parent, current) {
	if (current == null) return true;
	if (Array.isArray(current)) return current.length ? parent.firstChild === current[0] && parent.lastChild === current[current.length - 1] : parent.firstChild === null;
	if (current === "") return parent.firstChild === null;
	if (current.nodeType) return parent.firstChild === current && parent.lastChild === current;
	const first = parent.firstChild;
	return first !== null && first.nodeType === 3 && parent.lastChild === first;
}
function removeOwnedChildren(parent, current) {
	if (Array.isArray(current)) for (let i = 0; i < current.length; i++) {
		const el = current[i];
		if (el.parentNode === parent) el.remove();
	}
	else if (current.nodeType) {
		if (current.parentNode === parent) current.remove();
	} else {
		const first = parent.firstChild;
		if (first && first.nodeType === 3) first.remove();
	}
}
function cleanChildren(parent, current, marker, replacement) {
	if (marker === void 0) {
		if (ownsAllChildren(parent, current)) return parent.textContent = "";
		return removeOwnedChildren(parent, current);
	}
	if (current.length) {
		let inserted = false;
		for (let i = current.length - 1; i >= 0; i--) {
			const el = current[i];
			if (replacement !== el) {
				const tag = el[$$SLOT];
				const owns = el.parentNode === parent && (!tag || tag === (marker || parent));
				if (replacement && !inserted && !i) owns ? parent.replaceChild(replacement, el) : parent.insertBefore(replacement, marker);
				else if (owns) el.remove();
			} else inserted = true;
		}
	} else if (replacement) parent.insertBefore(replacement, marker);
	if (replacement && (marker || replacement[$$SLOT])) replacement[$$SLOT] = marker || parent;
}
function gatherHydratable(element, root) {
	const templates = element.querySelectorAll(root ? `[_hk^="${root.replace(/["\\]/g, "\\$&")}"]` : `*[_hk]`);
	const inFrame = root || serverComponentClaims === null ? void 0 : serverComponentClaims.inFrame(element);
	const registry = sharedConfig.registry;
	for (let i = 0; i < templates.length; i++) {
		const node = templates[i];
		if (inFrame !== void 0 && inFrame(node)) continue;
		const key = node.getAttribute("_hk");
		if (!registry.has(key)) registry.set(key, node);
	}
}
function getHydrationKey() {
	return sharedConfig.getNextContextId();
}
function Portal(props) {
	return runWithOwner(createOwner(), () => portalImpl(props));
}
var claimPortal;
function portalImpl(props) {
	let kids = [];
	const treeMarker = document.createTextNode(""), startMarker = document.createTextNode(""), endMarker = document.createTextNode(""), mount = () => props.mount || document.body, content = createMemo(() => {
		const prev = claimPortal;
		kids = [];
		claimPortal = (n) => kids.push(n);
		try {
			return [startMarker, props.children];
		} finally {
			claimPortal = prev;
		}
	}, {
		ssrSource: "client",
		loadingValue: void 0
	});
	claimPortal && claimPortal(startMarker);
	createRenderEffect(() => [
		mount(),
		content(),
		getOwner()
	], ([, c, owner]) => {
		const m = untrack(mount);
		m.insertBefore(endMarker, kids.find((k) => k.parentNode === m) || null);
		const dispose = runWithOwner(owner, () => createRoot((d) => {
			installHostTagging();
			insert(m, c, endMarker, void 0, { host: () => treeMarker.parentNode });
			return d;
		}));
		return () => {
			dispose();
			let c = startMarker;
			while (c) {
				const n = c.nextSibling;
				m.removeChild(c);
				if (c === endMarker) break;
				c = n;
			}
		};
	}, {
		schedule: true,
		ssrSource: "client"
	});
	createEffect(mount, () => {
		const m = untrack(mount);
		const ownerRoot = getDelegatedRoot(treeMarker);
		if (!ownerRoot || ownerRoot.contains(m)) return;
		registerDelegatedContainer(m, ownerRoot);
		return () => unregisterDelegatedContainer(m, ownerRoot);
	}, { ssrSource: "client" });
	if (sharedConfig.hydrating) return createMemo(() => treeMarker, {
		ssrSource: "client",
		loadingValue: void 0
	});
	return treeMarker;
}
function dynamic(source, options) {
	return dynamicCore(source, options, staticElement);
}
function staticElement(tag, props) {
	const hydrating = sharedConfig.hydrating;
	const create = () => createElement(tag, untrack(() => props.is), untrack(() => props.xmlns));
	const el = hydrating ? getNextElement(create) : create();
	spread(el, props);
	if (hydrating) runHydrationEvents();
	return el;
}
function Dynamic(props) {
	const Comp = dynamic(() => props.component);
	return createComponent(Comp, omit(props, "component"));
}
function createElement(tagName, is = void 0, xmlns = void 0) {
	return xmlns ? document.createElementNS(xmlns, tagName, { is }) : SVGElements.has(tagName) ? document.createElementNS(Namespaces.svg, tagName) : MathMLElements.has(tagName) ? document.createElementNS(Namespaces.mathml, tagName) : document.createElement(tagName, { is });
}
export { setProperty as C, template as D, style as E, heldRead as O, setAttribute as S, spread as T, readShallow as _, addEvent as a, runHydrationEvents as b, className as c, effect as d, getNextElement as f, memo as g, insert as h, SVGElements as i, delegateEvents as l, hydrate as m, MathMLElements as n, applyRef as o, getNextMarker as p, Portal as r, claimElement as s, Dynamic as t, dynamic as u, ref as v, setStyleProperty as w, scope as x, render as y };
