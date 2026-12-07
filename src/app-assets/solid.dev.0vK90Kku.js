// node_modules/@solidjs/signals/dist/dev-shared.js
/**
* Thrown by a tracked read whose value is currently pending (an async memo /
* `createSignal(asyncFn)` / projection / store derivation that hasn't settled
* yet). Surfacing through the reactive graph is what suspends the consumer
* scope — the nearest enclosing `<Loading>` boundary catches the throw and
* renders its fallback until the source resolves.
*
* App code rarely catches this directly; `<Loading>` is the canonical
* handler. The error type is exposed for advanced cases — e.g. interop layers
* that bridge Solid's pending-throw protocol to a different async strategy,
* or tests that want to assert on the suspension shape.
*
* @example
* ```ts
* // Advanced: distinguish "not ready yet" from a real error in custom
* // boundary plumbing. App code should rely on `<Loading>` / `<Errored>`.
* try {
*   const value = readReactiveSource();
* } catch (err) {
*   if (err instanceof NotReadyError) throw err; // re-throw to suspend
*   reportError(err);
* }
* ```
*/
var NotReadyError = class extends Error {
	constructor(source) {
		super();
		this.source = source;
	}
};
var StatusError = class extends Error {
	constructor(source, original) {
		try {
			var message = String(original instanceof Error ? original.message : original);
		} catch {}
		super(message, { cause: original });
		this.source = source;
	}
};
/** Return the user's error from an internal status wrapper. */
function unwrapStatusError(error) {
	return error instanceof StatusError ? error.cause : error;
}
var NoOwnerError = class extends Error {
	constructor() {
		super("Context can only be accessed under a reactive root.");
	}
};
var ContextNotFoundError = class extends Error {
	constructor() {
		super(contextNotFoundMessage(arguments[0], arguments[1]));
	}
};
/**
* Dev message for a context read with no value. `undefined` means "not
* provided" for context, from either side — no default, or a provider
* passing `undefined` — so the message says which happened and points at
* `null` as the explicit empty value.
*/
function contextNotFoundMessage(context, providedUndefined) {
	if (!context) return "Context must either be created with a default value or a value must be provided before accessing it.";
	const description = context.id.description;
	const name = description ? `Context "${description}"` : "Context";
	if (providedUndefined) return `${name} was provided with \`undefined\`, which counts as not provided: \`undefined\` means "no value" for context. To provide an empty value, create the context with a \`null\` default (\`createContext<T | null>(null)\`) and pass \`null\`.`;
	if (context._undefinedDefault) return `${name} has no provider above this read, and \`createContext(undefined)\` does not give it a default: \`undefined\` means "no value" for context. Mount a provider above this read, or use \`null\` as an explicit empty default: \`createContext<T | null>(null)\`.`;
	return `${name} has no provider above this read and no default value. Mount a provider above this read, or create the context with a default; for an optional context, use \`null\` as the empty default (\`createContext<T | null>(null)\`), not \`undefined\`.`;
}
var REACTIVE_NONE = 0;
var REACTIVE_IN_HEAP_HEIGHT = 16;
var REACTIVE_LAZY = 512;
var REACTIVE_MANUAL_WRITE = 1024;
/** L2, rule 3 — the node's LAST pass was a render effect's read of the
* future as committed (`frameRead`): the frame shows the committed world
* beside a future it also derives from, and re-derives at the landing.
* Survives its own pass's wipe; the next pass's wipe clears it (a pass that
* re-derived the frame — in the future, or without the held read — owes the
* landing nothing). The landing consumes it (the transaction's `_reruns`). */
var REACTIVE_FRAME_READ = 2048;
/**
* A dependency write landed while this subscriber was mid-recompute — a
* nested pull committed beneath one of its reads (#3037). The heap refuses
* RECOMPUTING nodes, so recompute's tail consumes this latch and reschedules:
* values the pass read before the nested commit are stale. Only set for
* links validated this pass (gen-current): a write to an untouched link is
* either re-read later in the pass (fresh) or trimmed with it (not a dep).
*/
var REACTIVE_MISSED_WAKE = 4096;
/** The pass was served a node's ambient staging — written this flush, not
* held. If the flush parks, the pass is the frame's with it (the same sync
* frame as the async): a verdict read cannot break it out. Per pass. */
var REACTIVE_STAGED_READ = 16384;
/** The pass entered a verdict window (`isPending`/`latest`). Per pass: a
* pass that did not keeps CONFIG_VERDICT no longer — the frame-reader
* posture lasts exactly as long as the probing does. */
var REACTIVE_PROBED = 32768;
/** Lanes — the node (a lane's member) was dirtied by the lane's own
* re-staging (a re-guess, lane work re-derived): its next pass is the
* lane's from the start (`recompute`), not a stale reader's re-run by an
* unrelated write (#3460). Consumed by the pass. */
var REACTIVE_LANE_DIRTY = 65536;
/** Lanes — the pass read a lane's value as lane work (`enterLane`): a
* tracked derivation's read of displayed optimism, a verdict read routed
* into the holder's verdict lane. A pass in a lane's seat that read none of
* its world has left the lane (`recompute`'s tail). Per pass. */
var REACTIVE_LANE_READ = 1 << 17;
/** Lanes — a render effect in the frame's seat was served the screen
* for a lane's node (`laneRead`: a stale reader of a lane that has not
* shown). Its pass computing exactly what it last applied has nothing to
* run — an effect has no comparator, and the guess's notification is not a
* change it can see. Per pass. */
var REACTIVE_SCREEN_READ = 1 << 18;
/** The pass opened a verdict window of its own (`isPending`/`latest`) — not
* only read a verdict memo (F-6, core.ts `read`). An async memo whose pass
* did not is D-25's hold work while its flight is up (verdict.ts
* `holdWork`). Per pass. */
var REACTIVE_WINDOW = 1 << 21;
/** #4544: a render effect born into a hold read a settled verdict reader's
* value this pass (core.ts `read`). Per pass: `recompute`'s tail keeps it as
* CONFIG_AHEAD. */
var REACTIVE_AHEAD = 1 << 20;
/** An observation-lifecycle node found unobserved by a settle (#2934) while
* a pass of it was already queued — a source's landing re-enqueued the
* `_blocked` reader it walks (`settlePendingSource`). The release waits for
* that pass: a memo nobody read has still produced what the flushes it
* missed gave it (D-22, #4474), so the queued pass runs, then `recompute`'s
* tail releases the node. Survives the head wipe; the tail consumes it. */
var REACTIVE_RELEASE_AFTER = 1 << 22;
/** A computed its own owner reads (a memo reading the memo it created): the
* owner sits below it (heights put owners first), so a wake of it wakes the
* owner too — the owner's pass re-creates it and is what its readers see. */
var REACTIVE_OWNER_READS = 1 << 23;
var CONFIG_OWNED_WRITE = 1;
var CONFIG_NO_SNAPSHOT = 2;
var CONFIG_SYNC = 64;
/** A member of the uncommitted frame a held pass built (ruling A): set at
* the park seam on every computed under a staged node (`holdFrame`). Never
* shown, it has no screen: its reads are its transaction's, whichever flush
* runs it (`bornInto`, #4010). Cleared by its commit. */
var CONFIG_HELD_FRAME = 1 << 20;
/** F-1 (#3305): a commit published this flight's inputs
* beneath it — the node was pending, nothing staged, when it committed — so
* its committed value is torn against the visible frame. A render effect
* revealing it cannot be a stale reader: it observes the flight (pends,
* holds) instead of showing the pre-flight value. Outlives the flight that
* earned it for as long as the node stays pending, and no longer: the
* commit that lands a value clears it. */
var CONFIG_INPUTS_PUBLISHED = 1024;
/** Lanes — the node has a lane's value (`_x._lane`): a written guess
* (CONFIG_GUESS) or a lane pass's derivation of one. Its lane is
* `_x._transaction`. The gate to the lane arm of `read`; `_value` stays the
* committed truth and `_pendingValue` a transaction's staging throughout —
* a value's world is where it lives, never a bit. */
var CONFIG_OVERRIDE = 2048;
/** A store slot node whose staging is a USER setter's proposal, not its
* derive's derivation (D-8's discriminator for derived stores — the
* leaf twin of REACTIVE_MANUAL_WRITE). Set by the user setter, cleared by
* the derive's own write to the key. */
var CONFIG_MANUAL_WRITE = 1 << 18;
/** D-41: the staged value in `_pendingValue` is an error — an
* answer of the held frame, published at its landing like a value. */
var CONFIG_STAGED_ERROR = 1 << 21;
/** Lanes — the node carries a written guess (`optimisticWrite`): its own
* source recomputing it, or a plain write landing on it, is the truth
* (`supersede`). A lane's derived staging is not. */
var CONFIG_GUESS = 8192;
/** The node's pass read a verdict (`isPending`/`latest`): a dependency going
* pending is a question for its next pass — the verdict changed — so the
* propagation re-derives it instead of marking it pending (as a kept-tail
* link does, D-10). Set at the window, never cleared: a reader that stopped
* asking re-derives once and goes pending through its own read. The same
* bit as REACTIVE_PROBED: a pass's probe (or a read of a verdict memo,
* core.ts `read`) carries into the config at its end without a shift. */
var CONFIG_VERDICT = 32768;
/** The reader wants the truth, not the lane's guess (`until`, signals.ts):
* a read of displayed optimism serves the base the guess covers, makes the
* pass no lane's, and the truth landing wakes it even when it confirms the
* guess (the one case ordinary subscribers are not told, F-11). */
var CONFIG_AUTHORITATIVE = 1 << 17;
var CONFIG_HAS_SNAPSHOT = 512;
/** F-10: the node was written inside a recompute that ran OUTSIDE a flush
* (a creation-time compute — boundary machinery, a mapArray's first run). Such
* a write is promoted at that recompute's end: readers in the same block see
* it. Cleared when the next flush begins; set only on that rare path. */
var CONFIG_PROMOTED = 1 << 22;
/** Observe tiers only: the node is framework plumbing (the `solid-js/refresh`
* HMR memo between a component's root and its body) — it has no name, is no
* segment of any owner path, and the attribution engine records nothing about
* it (creation, re-runs, checks) and does not count it toward another scope's
* WIDE_SCOPE_DEPS or a write's engine-side HUGE_FAN_OUT, while the nodes it
* owns stay fully observed.
* Set from the internal `_plumbing` option at creation; never set in prod. */
var CONFIG_PLUMBING = 1 << 25;
/** Observe tiers only: a framework scope wide by construction (`@solidjs/web`'s
* insert child-resolution pass, which must track each row's resolved child) —
* the attribution engine's WIDE_SCOPE_DEPS skips it; the always-on HUGE_FAN_IN
* does not. Set from the internal `_wide` option at creation by dev builds only
* (the observe artifact mangles the option name, as it does `_plumbing`). */
var CONFIG_WIDE = 1 << 26;
/** Observe tiers only: a framework async node that supersedes its own flights
* by design (`@solidjs/web/frames`' per-key slot-arg memo, re-run by every
* re-shipped record while the arg is still pending) — the attribution
* engine's ABANDONED_FLIGHTS skips it; its flight records and the feedback
* fold's counts are unchanged. Set from the internal `_supersedes` option at
* creation by dev builds only (the observe artifact mangles the option name,
* as it does `_wide`). */
var CONFIG_SUPERSEDES = 1 << 27;
/** Observe tiers only: the memo `merge()` creates for a function source — a
* key bag readers consume key by key, built by the framework (a compiled
* component spread) with options no user can reach. The attribution engine's
* UNSTABLE_MEMO_OUTPUT skips it: a fresh-but-equal bag is the idiom
* (`{...(on() ? { a } : {})}`), and the advice (`equals`) cannot be applied
* (#4256). Set through `_extraConfig` by observe builds only. */
var CONFIG_KEY_BAG = 1 << 28;
/** A render effect created by a pass that probed (`isPending`/`latest`) —
* the mount a display-ahead `Show` opens (S-46, D-25). Stamped at its first
* pass; its first read of a hold's staging or flight is born held, not a
* D-3 leaf of the screen, and the verdict lane that opened it reveals with
* the landing (lanes.ts `mountPending`). */
var CONFIG_MOUNT_AHEAD = 1 << 24;
/** The node's last answering pass registered a flight: an async memo. Kept
* by the verdict engine alone (verdict.ts `holdWork`), which reads it. */
var CONFIG_ASYNC = 1 << 29;
/** #4544 (F-6): the effect's last pass read a display-ahead value
* (REACTIVE_AHEAD): what it went pending on does not hold its hold
* (scheduler.ts `blockedBy`). The sign bit: tested by `&` only. */
var CONFIG_AHEAD = -0x80000000;
var STATUS_NONE = 0;
/** An error that answered a node's first read (no value has ever landed):
* the error, not UNINITIALIZED, is its status while shown, but a re-ask
* makes it uninitialized-pending again — it still has no value (#4244). */
var STATUS_NO_VALUE = 8;
var NOT_PENDING = {};
var NO_SNAPSHOT = {};
var SUPPORTS_PROXY = typeof Proxy === "function";
var defaultContext = {};
/**
* Brand symbol used by `Refreshable<T>` values (projection stores, async
* memos) to expose their underlying computation to `refresh()`. Not part of
* the user-facing API.
*
* @internal
*/
var $REFRESH = Symbol("refresh");
var NewSet = Set;
/** Dev: the strict-read label compiled dev DOM output reads an event handler expression under (#1742). */
var EVENT_HANDLER_READ = "an event handler expression";
var COPY = { rooted: false };
var warned = false;
var shared = globalThis.Solid$$copies ||= {
	copies: 0,
	running: void 0
};
shared.copies++;
function warnOnce(detail) {
	if (warned) return;
	warned = true;
	console.warn(`You appear to have multiple instances of Solid: ${detail} Make sure every package resolves the same solid-js (e.g. \`resolve.dedupe\` in Vite) and that libraries keep solid-js external.`);
}
function markCopyRooted() {
	COPY.rooted = true;
}
/**
* Marks this copy as the one running; returns the slot's previous value. A
* nested run of the same copy (most runs inside a flush) only reads the slot.
*/
function enterCopy() {
	if (shared.copies < 2) return COPY;
	const prev = shared.running;
	if (prev !== COPY) shared.running = COPY;
	return prev;
}
function exitCopy(prev) {
	if (prev !== COPY) shared.running = prev;
}
/** @internal Runs `fn` with this copy marked as the one running. */
function runAsSolidCopy(fn) {
	if (shared.copies < 2) return fn();
	const prev = enterCopy();
	try {
		return fn();
	} finally {
		exitCopy(prev);
	}
}
/** @internal An ownerless component or context read: warns if another copy is running. */
function checkForeignOwnerless() {
	if (shared.copies < 2) return;
	const running = shared.running;
	if (running && running !== COPY) warnOnce("a component or useContext() from one copy ran inside a component rendered by another, so it has no owner and will not react or find its providers.");
}
/**
* An untracked read: warns if another copy's computation is running, unless
* both copies render through roots of their own (an app calling into an
* isolated copy's API, which reads its own state untracked by design).
*/
function checkForeignRead() {
	if (shared.copies < 2) return;
	const running = shared.running;
	if (running && running !== COPY && !(running.rooted && COPY.rooted)) warnOnce("a signal or store from one copy was read inside a computation of another, so the read is not tracked and will not update.");
}
/**
* Run `fn` as the handler of a user interaction: every root write it performs
* (and every action step, effect or flight the write causes) is attributed to
* `ref` by whichever engine is installed. The web runtime wraps event
* dispatch in this; custom renderers and test harnesses call it themselves.
* With no engine installed it is `fn()` — the wiring, not the engine, so it
* lives in core and is reachable as `OBSERVE.attribution.withInteraction`.
*
* The `finally` is deliberate and safe under the try rule above: this
* function is referenced only from the `OBSERVE` object, which prod builds
* fold to `undefined`, so nothing retains it there.
*/
function withInteraction(ref, fn) {
	return fn();
}
/**
* Run `fn` as a declared unit of work — a router's navigation: every root
* write it performs is attributed to `ref` (and, through it, to the enclosing
* interaction when there is one), so the hold those writes wait in, the
* re-runs they cause and the verdicts on them all carry the route's name
* instead of a bare signal's. Same contract as `withInteraction`: the wiring,
* not the engine; `fn()` with no engine installed. Reachable as
* `OBSERVE.attribution.withOrigin`.
*
* ```ts
* OBSERVE
*   ? OBSERVE.attribution.withOrigin(
*       { kind: "navigation", name: match.pattern, to, from, params: match.params },
*       () => setLocation(to)
*     )
*   : setLocation(to);
* ```
*/
function withOrigin(ref, fn) {
	return fn();
}
/**
* The provenance a root write performed now would carry, as the installed
* engine sees it (`AttributionHooks.currentOrigin`); `undefined` with no
* engine, or when nothing is in effect. Reachable as
* `OBSERVE.attribution.currentOrigin` — how a runtime stamps a fact of its
* own (a server-function call) with the interaction or navigation it ran
* for, so an observer joins the two by identity.
*/
function currentOrigin() {}
/** Re-warn once the count has grown by this much since the last warning. */
var GRAPH_SIZE_WARN_EVERY = 500;
var writeDevStoreSlot;
/**
* @internal The store package registers the slot-write path so this module
* does not import the store (avoids a core ↔ store cycle).
*/
function registerDevStoreSlotWriter(fn) {
	writeDevStoreSlot = fn;
}
/**
* Devtools write entry for a reactive node. Prefer the app's own setters in
* application code; this exists for tools that only have the node.
*/
function setDevSignal(node, value) {
	runWithOwner(null, () => {
		if (node._config & 4096 && writeDevStoreSlot) {
			writeDevStoreSlot(node, value);
			return;
		}
		setSignal(node, value);
	});
}
var hooks = {};
var diagnosticListeners = /* @__PURE__ */ new Set();
var diagnosticCaptures = /* @__PURE__ */ new Set();
var diagnosticSequence = 0;
var consoleFooter;
var footeredCodes = /* @__PURE__ */ new Set();
/**
* Registers the console footer appended to the first console report of
* each diagnostic code — a discovery pointer to deeper guidance. Reported
* events carry it as trailing lines of the same console entry; events that
* surface as a thrown error instead get it as a follow-up line. Returning
* undefined for an event suppresses the footer. Passing undefined
* unregisters and resets the once-per-code memory.
*
* @internal A seam for `solid-js`, which owns the repair skill the footer
* names and installs it from both of its entries; not part of `DEV`. No-op
* outside dev builds, where nothing reports to the console.
*/
function setConsoleFooter(footer) {
	consoleFooter = footer;
	footeredCodes.clear();
}
var diagnostics = {
	subscribe(listener) {
		diagnosticListeners.add(listener);
		return () => diagnosticListeners.delete(listener);
	},
	emit(event, subject = null) {
		return emitDiagnostic(event, subject);
	},
	capture() {
		const events = [];
		diagnosticCaptures.add(events);
		return {
			get events() {
				return events;
			},
			clear() {
				events.length = 0;
			},
			stop() {
				diagnosticCaptures.delete(events);
				return [...events];
			}
		};
	}
};
var flightOrigins = /* @__PURE__ */ new WeakMap();
var attributionSlot = {
	get installed() {
		return null;
	},
	withInteraction,
	withOrigin,
	currentOrigin,
	markFlight(flight, startedAt = performance.now()) {
		if (!(flightOrigins.get(flight) <= startedAt)) flightOrigins.set(flight, startedAt);
	},
	flightOrigin: (flight) => flightOrigins.get(flight)
};
var RECORDS = Symbol.for("@solidjs/signals/observe/records");
function recordsChannel() {
	const g = globalThis;
	if (g[RECORDS]) return g[RECORDS];
	const listeners = /* @__PURE__ */ new Map();
	const bodyListeners = /* @__PURE__ */ new Map();
	return g[RECORDS] = {
		subscribe(type, listener, options) {
			const current = listeners.get(type);
			if (current === void 0 || !current.includes(listener)) {
				listeners.set(type, current === void 0 ? [listener] : [...current, listener]);
				if (options !== void 0 && options.bodies) {
					let wanting = bodyListeners.get(type);
					if (wanting === void 0) bodyListeners.set(type, wanting = /* @__PURE__ */ new Set());
					wanting.add(listener);
				}
			}
			return () => {
				const list = listeners.get(type);
				if (list === void 0 || !list.includes(listener)) return;
				const next = list.filter((l) => l !== listener);
				if (next.length > 0) listeners.set(type, next);
				else listeners.delete(type);
				const wanting = bodyListeners.get(type);
				if (wanting !== void 0 && wanting.delete(listener) && wanting.size === 0) bodyListeners.delete(type);
			};
		},
		observed(type, facet) {
			return facet === "bodies" ? bodyListeners.has(type) : listeners.has(type);
		},
		emit(type, event, live) {
			const list = listeners.get(type);
			if (list === void 0) return;
			for (let i = 0; i < list.length; i++) try {
				list[i](event, live);
			} catch (error) {
				console.error(error);
			}
		}
	};
}
var OBSERVE$1 = {
	diagnostics,
	records: recordsChannel(),
	attribution: attributionSlot,
	server: {},
	exclude(owner) {
		markedOwners.set(owner, true);
		hasExclusions = true;
	},
	include(owner) {
		markedOwners.set(owner, false);
	},
	isExcluded,
	ownerPath
};
var markedOwners = /* @__PURE__ */ new WeakMap();
var hasExclusions = false;
/** Events built for an excluded subject: never delivered, never reported. */
var suppressedEvents = /* @__PURE__ */ new WeakSet();
function isExcluded(subject) {
	if (!hasExclusions || !subject) return false;
	let owner = "_parent" in subject ? subject : subject._owner ?? null;
	for (; owner !== null; owner = owner._parent) {
		const marked = markedOwners.get(owner);
		if (marked !== void 0) return marked;
	}
	return false;
}
var GUIDE_URL = "https://docs.solidjs.com/reference/solid-js/diagnostics/";
var DEV$1 = {
	hooks,
	getChildren,
	getSignals,
	getParent,
	getSources,
	getObservers,
	setSignal: setDevSignal,
	report: reportDiagnostic,
	guideUrl(code) {
		return GUIDE_URL + code.toLowerCase().replace(/_/g, "-");
	}
};
/**
* Dev-mode internal consistency check. A failure means the reactive system
* contradicted itself (not that user code misbehaved) — see
* INTERNALS-ASYNC-STATE.md for the invariant catalog. Throws under false
* so the suite (and fuzzing) treats any violation as a hard failure; logs in
* dev builds so user apps degrade instead of crashing.
*/
function assertInvariant(condition, name, message) {
	if (condition) return;
	reportDiagnostic(emitDiagnostic({
		code: "INVARIANT_VIOLATION",
		kind: "error",
		severity: "error",
		message: `[INVARIANT_VIOLATION] ${name}: ${message}`,
		data: { invariant: name }
	}));
}
/**
* Root-first names of the owners enclosing `subject` (inclusive when the
* subject is itself a named owner). Signals hop to their registering owner
* (`_owner`, set by registerGraph). Unnamed owners are skipped so the path
* reads as the component tree plus the scope: `<App> › <TodoRow> › effect`.
* Public as `OBSERVE.ownerPath`; the core's own sites import it directly.
*/
function ownerPath(subject) {
	if (!subject) return void 0;
	let owner = "_parent" in subject ? subject : subject._owner ?? null;
	const path = [];
	for (; owner !== null; owner = owner._parent) {
		const name = owner._name;
		if (typeof name === "string" && name.length) path.push(name);
	}
	return path.length ? path.reverse() : void 0;
}
/**
* The innermost source location on the subject's chain: the subject's own
* `_loc` (a signal or computation created with `{ loc }`), else the first
* `_loc` up the owners — a signal hops to its registering owner, then
* `_parent` upward (a component root carries its JSX site). The same walk
* `ownerPath` makes; `undefined` when nothing on the chain was located.
*/
function locationOf(subject) {
	for (let node = subject; node; node = node._parent !== void 0 ? node._parent : node._owner) if (node._loc) return node._loc;
}
var OPTIMISTIC_WRITE_WHILE_LOADING_MESSAGE = "[OPTIMISTIC_WRITE_WHILE_LOADING] Optimistic write to a source that is loading a new question. The guess is an edit of the previous answer, and the new answer replaces it (D-34). Keep the control unavailable until the source has loaded (inside its `Loading`, or disabled while it is pending), or keep the pending change in a separate list until it lands.";
/** A `refresh()` re-ask is the same question (D-34): its own, or every
* source the node waits on re-asked. */
var reasked$1 = (n) => !!(n._flags & 8192 || n._x?._reask) || !!n._x?._pendingSources?.size && [...n._x._pendingSources].every((s) => s !== n && (s._flags & 8192 || s._x?._reask));
var warnedWhileLoading = /* @__PURE__ */ new WeakSet();
/** DEV (#4795): an optimistic write to a source that has
* answered before and is loading a new question (an input changed): the
* setter composes on the previous answer, and the new one replaces the
* guess (D-34). Not before the first answer (S-56: the setter gets
* `undefined`), not over a `refresh()` (the same question), not a node
* already carrying a guess. Once per source. Called under `true` only. */
function devWarnOptimisticWhileLoading(n) {
	if (n && (n._statusFlags & 5) === 1 && !(n._config & 2048) && !reasked$1(n) && !warnedWhileLoading.has(n)) {
		warnedWhileLoading.add(n);
		reportDiagnostic(emitDiagnostic({
			code: "OPTIMISTIC_WRITE_WHILE_LOADING",
			kind: "write",
			severity: "warn",
			message: OPTIMISTIC_WRITE_WHILE_LOADING_MESSAGE,
			nodeName: n._name,
			data: { operation: "optimistic" }
		}, n));
	}
}
function emitDiagnostic(event, subject = context) {
	const entry = {
		sequence: ++diagnosticSequence,
		...event
	};
	if (isExcluded(subject)) {
		suppressedEvents.add(entry);
		return entry;
	}
	if (entry.ownerPath === void 0) {
		const path = ownerPath(subject);
		if (path) entry.ownerPath = path;
	}
	if (entry.loc === void 0) {
		const loc = locationOf(subject);
		if (loc !== void 0) entry.loc = loc;
	}
	const live = subject ?? void 0;
	if (live !== void 0) eventSubjects.set(entry, live);
	for (const listener of diagnosticListeners) listener(entry, live);
	for (const capture of diagnosticCaptures) capture.push(entry);
	if (entry.severity === "error" && consoleFooter && !footeredCodes.has(entry.code)) queueMicrotask(() => {
		const footer = takeFooter(entry);
		if (footer) console.warn(footer);
	});
	return entry;
}
/** The once-per-code footer text, consuming the slot. Undefined if taken or unregistered. */
function takeFooter(entry) {
	if (!consoleFooter || footeredCodes.has(entry.code)) return void 0;
	footeredCodes.add(entry.code);
	return consoleFooter(entry);
}
/**
* The subject each emitted event was about, for the console step, which
* runs after `emitDiagnostic` returned and can show what the node knows: a
* rendering runtime may stamp a binding effect with the DOM element it
* writes (`_devElement`), and a live element reference beside the message
* is the most addressable pointer a console can print. Listeners get the
* subject as their second argument instead; the map exists only to carry
* it from `emitDiagnostic` to `reportDiagnostic` across the call site's
* `reportDiagnostic(emitDiagnostic(…))`. Weak, keyed by the entry.
*/
var eventSubjects = /* @__PURE__ */ new WeakMap();
/**
* The `at` line of a console report: the event's `loc` as the compiler wrote
* it (`src/App.tsx:18:3`), or — in a browser, where a dev server serves the
* project root at `location.origin` — `http://localhost:5173/src/App.tsx:18:3`,
* which Chrome and Firefox link to the Sources panel. A path that leaves the
* root (`../`) or is absolute is not under the origin and prints as-is.
*/
function locationLine(loc) {
	if (typeof document !== "undefined" && typeof location !== "undefined" && !loc.startsWith("..") && !loc.startsWith("/")) return `${location.origin}/${loc}`;
	return loc;
}
/**
* The locating lines of a console report: `\n  in <App> › <TodoRow> › effect`
* (the owner path) and `\n  at src/App.tsx:18:3` (see `locationLine`), each
* when the entry carries it; `""` when it carries neither. Shared by
* `reportDiagnostic` and the sites that print their own console entry (the
* halt, which logs its cause beside the message).
*/
function locationLines(entry) {
	let text = "";
	if (entry.ownerPath) text += `\n  in ${entry.ownerPath.join(" › ")}`;
	if (entry.loc) text += `\n  at ${locationLine(entry.loc)}`;
	return text;
}
/**
* The console face of a diagnostic — ONE entry per finding: the message, the
* owner path (`in <App> › <TodoRow> › effect`) so a human can locate it, the
* source location (`at src/App.tsx:18:3` — see `locationLine`) when a node on
* the chain was compiled with one, the once-per-code footer as trailing
* lines, and — when the subject is a binding effect the rendering runtime
* tagged — the element it writes, as a second console argument (hover
* highlights it, click jumps to Elements).
* Severity picks the console method. Call sites report the entry
* `emitDiagnostic` returned so the structured and console channels never
* disagree. Dev-tier: in an observe build this is a no-op, so wiring paths
* that both emit and report (graph-size warnings) reach the channel only —
* production observability never writes to the console.
*/
function reportDiagnostic(entry) {
	if (suppressedEvents.has(entry)) return;
	let text = entry.message + locationLines(entry);
	const footer = takeFooter(entry);
	if (footer) text += `\n${footer}`;
	const element = eventSubjects.get(entry)?._devElement;
	const args = element !== void 0 ? [text, element] : [text];
	entry.severity === "error" ? console.error(...args) : console.warn(...args);
}
/**
* Shared strict-read diagnostics for core read() and the store proxy traps.
* Single source for the message text — the #2897 safeguard parity between
* memos and stores is exactly these firing identically from both paths.
*/
function throwPendingUntrackedRead(strictReadLabel, fields) {
	const message = `[PENDING_ASYNC_UNTRACKED_READ] Reading a pending async value directly in ${strictReadLabel}. ` + (strictReadLabel === EVENT_HANDLER_READ ? `Event handlers are not reactive: read the value inside the handler function instead.` : `Async values must be read within a tracking scope (JSX, a memo, or an effect's compute function).`);
	emitDiagnostic({
		code: "PENDING_ASYNC_UNTRACKED_READ",
		kind: "async",
		severity: "error",
		message,
		...fields,
		data: { strictRead: strictReadLabel }
	});
	throw new Error(message);
}
function warnStrictReadUntracked(strictReadLabel, fields) {
	const nodeName = fields?.nodeName;
	const value = `[STRICT_READ_UNTRACKED] Reactive value${nodeName !== void 0 && nodeName !== "signal" && nodeName !== "computed" ? ` "${nodeName}"` : ""} read `;
	reportDiagnostic(emitDiagnostic({
		code: "STRICT_READ_UNTRACKED",
		kind: "strict-read",
		severity: "warn",
		message: strictReadLabel === EVENT_HANDLER_READ ? value + `in ${strictReadLabel}. Event handlers are not reactive: read the value inside the handler function instead.` : value + `directly in ${strictReadLabel} will not update. Move it into a tracking scope (JSX, a memo, or an effect's compute function).`,
		data: { strictRead: strictReadLabel },
		...fields
	}));
}
/**
* Observe-tier: stamp a signal with its creating owner so `ownerPath` can
* locate signal subjects. The per-owner `_signals` list and the devtools
* `onGraph` hook are dev-tier — the observe build pays one property write.
*/
function registerGraph(value, owner) {
	value._owner = owner;
	if (owner) {
		if (!owner._signals) owner._signals = [];
		owner._signals.push(value);
	}
	DEV$1.hooks.onGraph?.(value, owner);
}
function clearSignals(node) {
	node._signals = void 0;
}
/**
* Observe-tier: the live top-level roots — owners created with no parent
* (`render()`'s root, a `createRoot()` at module scope, a devtools panel).
* Held weakly so an undisposed root nothing references still collects; a
* root a subscription keeps alive is exactly the leak `graphSize()` exists
* to count. Registered by `createOwner` and released by its disposal, so
* the cost is one Set write per top-level root, never per node.
*/
var liveRoots = /* @__PURE__ */ new Set();
var rootRefs = /* @__PURE__ */ new WeakMap();
var rootReaper = typeof FinalizationRegistry === "function" ? new FinalizationRegistry((ref) => liveRoots.delete(ref)) : null;
function registerRoot(owner) {
	if (typeof WeakRef !== "function") return;
	const ref = new WeakRef(owner);
	rootRefs.set(owner, ref);
	liveRoots.add(ref);
	rootReaper?.register(owner, ref, ref);
}
function unregisterRoot(owner) {
	const ref = rootRefs.get(owner);
	if (ref === void 0) return;
	rootRefs.delete(owner);
	liveRoots.delete(ref);
	rootReaper?.unregister(ref);
}
function getChildren(owner) {
	const children = [];
	let child = owner._firstChild;
	while (child) {
		children.push(child);
		child = child._nextSibling;
	}
	return children;
}
function getSignals(owner) {
	return owner._signals ? [...owner._signals] : [];
}
function getParent(owner) {
	return owner._parent;
}
function getSources(computation) {
	const sources = [];
	let link = computation._deps;
	while (link) {
		sources.push(link._dep);
		link = link._nextDep;
	}
	return sources;
}
function getObservers(node) {
	const observers = [];
	let link = node._subs;
	while (link) {
		observers.push(link._sub);
		link = link._nextSub;
	}
	return observers;
}
/**
* Graph-size warnings are once per node, re-warning only when the count has
* grown by GRAPH_SIZE_WARN_EVERY since the last one — off-node, so the
* pathological handful of nodes that ever reach the threshold are the only
* ones that cost anything, and no node carries a bookkeeping field for it.
*/
var graphSizeWarnedAt = /* @__PURE__ */ new WeakMap();
function shouldWarnGraphSize(node, count) {
	const last = graphSizeWarnedAt.get(node);
	if (last !== void 0 && count < last + GRAPH_SIZE_WARN_EVERY) return false;
	graphSizeWarnedAt.set(node, count);
	return true;
}
/**
* Observe-tier: a committed change on `node` is about to re-run `count`
* subscribers. Two reporters, one finding, one dedupe: the core counts the
* notify walk in `insertSubs` as it goes (fan-out costs exactly one local
* increment in a loop that already visits every edge, and nothing at link
* time) and fires from GRAPH_SIZE_WARN_AT up, always-on wherever the
* channel exists — a graph-size pathology should surface without asking.
* The attribution engine, while enabled, reports the same code from its
* lower `fanOut` threshold (default 250) on the root writes it stamps, with
* the write kind it knows, and hands over to the core at
* GRAPH_SIZE_WARN_AT so one change never carries two findings. Both fire on
* the write rather than the link: a fan-out that is never written costs
* nothing, and one that is re-runs every subscriber this flush. Once per
* node, re-warning only once the count has grown by GRAPH_SIZE_WARN_EVERY.
*/
function noteFanOut(node, count, write) {
	if (!shouldWarnGraphSize(node, count)) return;
	const name = node._name;
	reportDiagnostic(emitDiagnostic({
		code: "HUGE_FAN_OUT",
		kind: "graph",
		severity: "warn",
		message: `[HUGE_FAN_OUT] ${name ? `Signal "${name}"` : "A signal"} changed with ${count} subscribers — every one re-runs this flush. If many independent computations read the same value (for example every row of a list comparing against one selected id), prefer a per-key store or projection so only the items whose result flipped update.`,
		nodeName: name,
		ownerId: node.id,
		ownerName: name,
		data: write === void 0 ? { count } : {
			count,
			write
		}
	}, node));
}
/**
* Observe-tier: a recompute pass of `node` tracked `count` distinct sources
* (its trimmed dep list, walked once at the end of the pass — see recompute;
* no per-link work, no pass bracket). Fires from GRAPH_SIZE_WARN_AT up.
*/
function noteFanIn(node, count) {
	if (!shouldWarnGraphSize(node, count)) return;
	const name = node._name;
	reportDiagnostic(emitDiagnostic({
		code: "HUGE_FAN_IN",
		kind: "graph",
		severity: "warn",
		message: `[HUGE_FAN_IN] ${name ? `Computation "${name}"` : "A computation"} tracked ${count} sources. It will re-run when any of them change. Narrow the read or split the derivation so each computation tracks only what it needs.`,
		nodeName: name,
		ownerId: node.id,
		ownerName: name,
		data: { count }
	}, node));
}
/**
* Dev-only: attribute reads that run after an `await` inside an async compute.
* JS has no async context, so a native-promise flight is consumed by a uniquely
* named async function instead of `.then`; V8's async stack traces then carry a
* `__solidAsyncCompute_<id>` frame on every read in the compute's continuation.
* `await` on a native promise settles on the same tick as `.then`, so dev and
* prod timing match. Other thenables, and engines without async frames
* (Firefox, Safari), are left alone and never warn.
*/
var asyncTailFlights = 0;
var tailFlights = /* @__PURE__ */ new Map();
var warnedTailReads = /* @__PURE__ */ new WeakMap();
var tailFlightId = 0;
var TAIL_FRAME = /^__solidAsyncCompute_(\d+)$/;
function watchAsyncTail(el, flight) {
	if (!(flight instanceof Promise) || flight.constructor !== Promise) return flight;
	return { then(onFulfilled, onRejected) {
		const id = ++tailFlightId;
		const name = `__solidAsyncCompute_${id}`;
		const done = () => {
			if (tailFlights.delete(id)) asyncTailFlights--;
		};
		if (tailFlights.size >= nextTailSweep) sweepTailFlights();
		asyncTailFlights++;
		tailFlights.set(id, {
			el: new WeakRef(el),
			flight: new WeakRef(flight)
		});
		({ async [name]() {
			let value;
			try {
				value = await flight;
			} catch (error) {
				done();
				return onRejected(error);
			}
			done();
			onFulfilled(value);
		} })[name]();
	} };
}
/**
* `dep` is the node a tracked read would have linked (undefined when a store key
* was never tracked); `holder`/`key` identify the read for once-only reporting.
*/
function checkPostAwaitRead(dep, holder, key, nodeName, throwsPending) {
	if (context !== null) return;
	if (callbackDepth !== 0) return;
	if (disposalDepth !== 0) {
		if (!disposalHealQueued) {
			disposalHealQueued = true;
			queueMicrotask(healDisposalDepth);
		}
		return;
	}
	let id = windowFlight;
	if (id === void 0) {
		id = windowFlight = attributedFlight();
		queueMicrotask(resetWindowFlight);
	} else if (id !== 0) id = attributedFlight();
	if (id === 0) return;
	const entry = tailFlights.get(id);
	const el = entry?.el.deref();
	if (!el || throwsPending || el === dep) return;
	const flight = entry.flight.deref();
	if (!flight || el._x?._inFlight !== flight) return;
	if (dep !== void 0) {
		for (let d = el._deps; d !== null; d = d._nextDep) if (d._dep === dep) return;
	}
	let byHolder = warnedTailReads.get(el);
	if (!byHolder) warnedTailReads.set(el, byHolder = /* @__PURE__ */ new WeakMap());
	let keys = byHolder.get(holder);
	if (!keys) byHolder.set(holder, keys = /* @__PURE__ */ new Set());
	if (keys.has(key)) return;
	keys.add(key);
	reportDiagnostic(emitDiagnostic({
		code: "UNTRACKED_READ_AFTER_AWAIT",
		kind: "async",
		severity: "warn",
		message: `[UNTRACKED_READ_AFTER_AWAIT] ${nodeName ? `"${nodeName}"` : "A reactive value"} was first read after an \`await\` in an async computation, so it is not a dependency: the computation will not re-run when it changes. Read it before the first \`await\`, or wrap the read in untrack() if a one-time value is intended.`,
		ownerId: el.id,
		ownerName: el._name,
		nodeName
	}, el));
}
var thrownReads = /* @__PURE__ */ new WeakMap();
var caughtReadReported = /* @__PURE__ */ new WeakSet();
/** The pass a read's throw lands in: `context`, through a root to the
* computed that created it (as `read()` resolves `c`). `untrack` does not
* null it: an untracked read inside a pass still throws into that pass. */
function runningPass() {
	const c = context;
	return c?._root ? c._parentComputed : c;
}
/** A reactive read threw `error` (NotReady or `source`'s error) into the
* running pass. Called at `read()`'s throw sites, dev only. */
function noteThrownRead(source, error) {
	const c = runningPass();
	if (c !== null) thrownReads.set(c, {
		error,
		source,
		flight: void 0
	});
}
/** The runtime's own catch swallowed (or re-routed) the last throw into the
* running pass: it is the mechanism, not a user catch. Dev only.
* @internal Also solid-js's: its hydration trace runs a compute whose
* throws the tracer, not user code, observes. */
function forgetThrownRead() {
	const c = runningPass();
	if (c !== null) thrownReads.delete(c);
}
/** The head of `el`'s pass: whatever an earlier pass left is not this one's. */
function clearThrownRead(el) {
	thrownReads.delete(el);
}
/** Flight shape, as `handleAsync` probes it (untracked: a store proxy's
* `then` is a read). */
function isFlight(result) {
	if (typeof result !== "object" || result === null) return false;
	return untrack(() => !!result[Symbol.asyncIterator] || typeof result.then === "function");
}
/** `el`'s `_fn` returned `result`. A throw still recorded against the pass
* was caught inside the body — unless `result` is the flight the body
* became (an `async` function's rejected promise where a sync body would
* have thrown): then the flight's settle judges it (`caughtReadFlightSettled`).
* Called before `handleAsync` sees the result: a pending flight throws
* NotReady out of it, and the verdict must already be pinned to the flight. */
function checkCaughtRead(el, result) {
	const thrown = thrownReads.get(el);
	if (thrown === void 0) return;
	if (thrown.flight === void 0 && isFlight(result)) {
		thrown.flight = result;
		return;
	}
	if (thrown.flight !== void 0) return;
	thrownReads.delete(el);
	reportCaughtRead(el, thrown);
}
/** The flight `el`'s body became settled (async.ts; the caller has checked
* it is still `el`'s registered flight). `landed`: a value — the body
* swallowed the read's throw and answered. A rejection is the throw
* continuing: forgotten. A record never pinned is this flight's too: the
* pass registered it after the throw and then threw out (a projection's
* self-registration suspending, an async iterable's live first pull) — a
* later pass would have cleared the record at its head. */
function caughtReadFlightSettled(el, flight, landed) {
	const thrown = thrownReads.get(el);
	if (thrown === void 0 || thrown.flight !== void 0 && thrown.flight !== flight) return;
	thrownReads.delete(el);
	if (landed) reportCaughtRead(el, thrown);
}
function reportCaughtRead(el, thrown) {
	if (caughtReadReported.has(el)) return;
	caughtReadReported.add(el);
	const ownerName = el._name;
	const nodeName = thrown.source._name;
	const owner = ownerName ? `"${ownerName}"` : "A computation";
	const source = nodeName ? `"${nodeName}"` : "a reactive value";
	reportDiagnostic(emitDiagnostic({
		code: "CAUGHT_REACTIVE_READ",
		kind: "async",
		severity: "warn",
		message: thrown.error instanceof NotReadyError ? `[CAUGHT_REACTIVE_READ] ${owner} caught the not-ready throw of ${source} and completed with a value. A reactive read is not an await: the throw is how the read suspends to a <Loading> boundary or holds the change, and when the source changes later this computation is marked pending and not re-run, so the catch will not fire again. Branch on readiness with isPending(), show ahead with latest(), or let the read suspend.` : `[CAUGHT_REACTIVE_READ] ${owner} caught the error of ${source} and completed with a value. An error is the source's status, not a throw this computation owns: the computation is errored with it regardless, and today's runtime may complete with the caught value until the source is retried, when the error reaches <Errored> (or halts) and the catch does not fire again. Handle errors with <Errored> or createEffect's error option.`,
		ownerId: el.id,
		ownerName,
		nodeName
	}, el));
}
var nextTailSweep = 64;
function sweepTailFlights() {
	for (const [id, { el, flight }] of tailFlights) {
		const node = el.deref();
		const current = flight.deref();
		if (!node || !current || node._x?._inFlight !== current) {
			tailFlights.delete(id);
			asyncTailFlights--;
		}
	}
	nextTailSweep = Math.max(64, tailFlights.size * 2);
}
var windowFlight;
function resetWindowFlight() {
	windowFlight = void 0;
}
var disposalHealQueued = false;
function healDisposalDepth() {
	disposalHealQueued = false;
	if (disposalDepth !== 0) resetDisposalDepth();
}
/** The innermost tail flight on the async stack, or 0. Reads V8 call sites, skipping `.stack` formatting. */
function attributedFlight() {
	const V8Error = Error;
	if (!V8Error.captureStackTrace) return 0;
	const prevPrepare = V8Error.prepareStackTrace;
	const prevLimit = V8Error.stackTraceLimit;
	const target = {};
	let sites;
	V8Error.prepareStackTrace = (_, callSites) => callSites;
	V8Error.stackTraceLimit = 50;
	try {
		V8Error.captureStackTrace(target, attributedFlight);
		sites = target.stack;
	} finally {
		V8Error.prepareStackTrace = prevPrepare;
		V8Error.stackTraceLimit = prevLimit;
	}
	if (!Array.isArray(sites)) return 0;
	for (const site of sites) {
		const match = TAIL_FRAME.exec(site.getFunctionName?.() ?? "");
		if (match) return +match[1];
	}
	return 0;
}
function markDisposal(el) {
	let child = el._firstChild;
	while (child) {
		child._flags |= 32;
		markDisposal(child);
		child = child._nextSibling;
	}
}
var cleanupError;
/** Runs a cleanup or `unobserved` hook; a throw is collected, not raised. @internal */
function runCleanup(fn) {
	try {
		fn();
	} catch (e) {
		forgetThrownRead();
		cleanupError ||= [e];
		schedule();
	}
}
/** Rethrows the error `runCleanup` collected, once; `drop` discards it. @internal */
function rethrowCleanupError(drop) {
	const error = cleanupError;
	cleanupError = void 0;
	if (error && !drop) throw error[0];
}
function disposeChildren(node, self = false, zombie) {
	const flags = node._flags;
	if (flags & 64) return;
	if (self) {
		if (!zombie && node._x !== null && (node._x._pendingFirstChild !== null || node._x._pendingDisposal !== null)) disposeChildren(node, false, true);
		node._flags = flags | 64;
		if (node._parent === null && node._root) unregisterRoot(node);
		clearSignals(node);
		if (node._fn) {
			clearInFlight(node);
			if (node._statusFlags & 1 && node._x?._transaction != null || flags & 2048 || pendingNodes.length) schedule();
		}
	}
	let child = zombie ? node._x._pendingFirstChild : node._firstChild;
	if (zombie) node._x._pendingFirstChild = null;
	else node._firstChild = null;
	while (child) {
		child._config &= -33;
		deleteFromHeap(child, dirtyQueue);
		clearDeps(child);
		child._prevSibling = child;
		disposeChildren(child, true);
		child = child._nextSibling;
	}
	if (!zombie) node._childCount = 0;
	if (self && !zombie && !(flags & 32) && node._parent !== null && !(node._parent._flags & 64)) {
		const prev = node._prevSibling;
		const next = node._nextSibling;
		assertInvariant(prev !== null || node._parent._firstChild === node, "owner-chain-head", "head node is not parent._firstChild — a node was spliced while flagged live but not in the chain (see #3543)");
		if (prev !== null) prev._nextSibling = next;
		else node._parent._firstChild = next;
		if (next !== null) next._prevSibling = prev;
		node._prevSibling = null;
	}
	runDisposal(node, zombie);
	if (self && node._cleanup) {
		const effectCleanup = node._cleanup;
		node._cleanup = void 0;
		enterDisposal();
		runCleanup(effectCleanup);
		exitDisposal();
	}
}
function linkChild(parent, node) {
	const head = parent._firstChild;
	node._prevSibling = null;
	node._nextSibling = head;
	if (head !== null) head._prevSibling = node;
	parent._firstChild = node;
}
function runDisposal(node, zombie) {
	const disposal = zombie ? node._x._pendingDisposal : node._disposal;
	if (!disposal) return;
	if (zombie) node._x._pendingDisposal = null;
	else node._disposal = null;
	enterDisposal();
	if (Array.isArray(disposal)) for (let i = disposal.length - 1; i >= 0; i--) runCleanup(disposal[i]);
	else runCleanup(disposal);
	exitDisposal();
}
function childId(counter, consume) {
	while (counter._config & 4 && counter._parent) counter = counter._parent;
	if (counter.id != null) return formatId(counter.id, consume ? counter._childCount++ : counter._childCount);
	throw new Error("Cannot get child id from owner without an id");
}
/**
* Allocates and returns the next stable child id for `owner`. Used by
* hydration plumbing and `createUniqueId`. Not part of the user-facing API.
*
* @internal
*/
function getNextChildId(owner) {
	return childId(owner, true);
}
/**
* The id a freshly-created node inherits: an explicit `options.id` wins;
* transparent nodes share their parent's id; otherwise the parent's next
* child id is consumed (or `undefined` outside an id-carrying tree).
*/
function inheritId(options, transparent, parent) {
	return options?.id ?? (transparent ? parent?.id : parent?.id != null ? getNextChildId(parent) : void 0);
}
/**
* Returns the *next* child id for `owner` without consuming it. Used by
* hydration plumbing to peek at the id a future child will receive.
*
* @internal
*/
function peekNextChildId(owner) {
	return childId(owner, false);
}
function formatId(prefix, id) {
	const num = id.toString(36), len = num.length - 1;
	return prefix + (len ? String.fromCharCode(64 + len) : "") + num;
}
/**
* Returns the currently-tracking observer (the computation that subscribes to
* reactive reads at this point), or `null` if reads here would be untracked.
* Used by reactive primitives that need to know whether they're inside a
* tracking scope. App code rarely needs this — see `getOwner()` for the
* lifecycle owner instead.
*
* @example
* ```ts
* // Library predicate: only register a hot-path subscription when the
* // caller is inside a tracking scope (memo / effect compute / JSX).
* function trackIfTracked(source: () => unknown) {
*   if (getObserver()) source();
* }
* ```
*/
function getObserver() {
	return tracking ? context : null;
}
/**
* Returns the current reactive **owner** — the lifecycle node that the next
* `cleanup()` / `onCleanup()` / `createSignal()` etc. will be attached to.
*
* Returns `null` if called outside any owner. Capture the owner with
* `getOwner()` and re-enter it later with `runWithOwner(owner, fn)` to attach
* disposables created from a callback (event handler, async resolution, etc.)
* back to a component's lifecycle.
*
* @example
* ```ts
* function defer<T>(fn: () => T) {
*   const owner = getOwner();
*   queueMicrotask(() => runWithOwner(owner, fn));
* }
* ```
*/
function getOwner() {
	return context;
}
/**
* Low-level: registers `fn` as a disposal callback on the current owner.
* Most code should use `onCleanup()` from `solid-js`, which adds dev-mode
* checks. `cleanup()` is the unchecked primitive used by internals; `owner`
* (internal) targets a specific owner's disposal list instead of the ambient
* one.
*/
function cleanup(fn, owner = context) {
	if (!owner) return fn;
	if (!owner._disposal) owner._disposal = fn;
	else if (Array.isArray(owner._disposal)) owner._disposal.push(fn);
	else owner._disposal = [owner._disposal, fn];
	return fn;
}
/**
* Returns `true` if the owner has been disposed. Pair with a captured owner
* to bail out of late callbacks whose surrounding component already
* unmounted.
*
* @example
* ```ts
* function onSettleSafe(fn: () => void) {
*   const owner = getOwner();
*   queueMicrotask(() => {
*     if (owner && isDisposed(owner)) return; // component unmounted; skip
*     runWithOwner(owner, fn);
*   });
* }
* ```
*/
function isDisposed(node) {
	return !!(node._flags & 64);
}
function disposeRootSelf(self = true) {
	disposeChildren(this, self);
	if (cleanupError && !globalQueue._running) rethrowCleanupError();
}
/**
* Creates a fresh owner attached as a child of the current owner (or as a
* detached root if there is none). Used by framework internals to group
* cleanups; app code should use `createRoot()` (host a reactive scope outside
* a component) or `runWithOwner()` (re-enter a captured owner).
*
* @internal
*/
function createOwner(options) {
	const parent = context;
	const transparent = options?.transparent ?? false;
	const owner = {
		id: inheritId(options, transparent, parent),
		_config: transparent ? 4 : 0,
		_flags: REACTIVE_NONE,
		_root: true,
		_parentComputed: parent?._root ? parent._parentComputed : parent,
		_firstChild: null,
		_nextSibling: null,
		_prevSibling: null,
		_disposal: null,
		_context: parent?._context || defaultContext,
		_childCount: 0,
		_x: null,
		_parent: parent,
		dispose: disposeRootSelf,
		_name: void 0,
		_loc: void 0
	};
	if (parent && parent._config & 16) {
		emitDiagnostic({
			code: "PRIMITIVE_IN_FORBIDDEN_SCOPE",
			kind: "lifecycle",
			severity: "error",
			message: PRIMITIVE_IN_FORBIDDEN_SCOPE_MESSAGE,
			ownerId: parent.id,
			ownerName: parent._name
		});
		throw new Error(PRIMITIVE_IN_FORBIDDEN_SCOPE_MESSAGE);
	}
	assertNotInEffectCallback();
	if (parent) linkChild(parent, owner);
	else registerRoot(owner);
	DEV$1.hooks.onOwner?.(owner);
	return owner;
}
/**
* Creates a reactive root — an owner scope with its own `dispose()`. A root
* created inside an existing owner is owned by it and is disposed when the
* parent is disposed; call `dispose()` to tear it down earlier. To create a
* root that outlives its creator, detach explicitly:
* `runWithOwner(null, () => createRoot(...))`. Pass `id` to seed hydration
* ids for the tree it owns.
*
* `dispose()` tears down every signal, memo, effect, and `onCleanup`
* registered inside the root.
*
* Use this to host long-lived reactive scopes outside of a component (custom
* controllers, app bootstrapping, tests). Inside a component, prefer
* letting Solid's component lifecycle own things.
*
* @example
* ```ts
* // At module level there is no owner, so this root lives until disposed.
* const dispose = createRoot(dispose => {
*   const [n, setN] = createSignal(0);
*   createEffect(() => n(), value => console.log(value));
*   setInterval(() => setN(x => x + 1), 1000);
*   return dispose;
* });
*
* // Later, to tear everything down:
* dispose();
*
* // Inside an owner (component, effect, another root), detach explicitly
* // if the root must outlive its creator:
* const detached = runWithOwner(null, () => createRoot(d => d));
* ```
*
* @description https://docs.solidjs.com/reference/solid-js/advanced/owner-introspection/create-root
*/
function createRoot$1(init, options) {
	const owner = createOwner(options);
	markCopyRooted();
	return runWithOwner(owner, () => init(disposeRootSelf.bind(owner, true)));
}
var laneReadHook = null;
var laneStageHook = null;
var laneOutcomeHook = null;
var laneWriteHook = null;
var applyGuessesHook = null;
var laneSeamsHook = null;
var laneCorrectionsHook = null;
var endLanesHook = null;
var lanesBlockedHook = null;
/** R5 (verdict.ts: the seam parks a frame flight of a reader that reads
* ahead): the landing's re-derive of the reader adopts the flight instead
* (`adoptParked`; true: adopted, nothing to queue). */
var laneAdoptHook = null;
/** R5 at the seam (verdict.ts `r5`): a reader whose probe is unanswered, a
* hold's parked flight still up (`r` null), the seam's end (both null). */
var r5Hook = null;
/** core.ts `frameRead` served lane work or a verdict reader a held node's
* committed value (lanes.ts `laneServed`). */
var laneServedHook = null;
/** A guess was written (guesses.ts `optimisticWrite`): the arms only a guess
* reaches (CONFIG_GUESS) — a build without `createOptimistic` or
* `createOptimisticStore` never sets it, and its bundler folds them. */
var guessing = false;
function armGuessing() {
	guessing = true;
}
function installLaneHooks(read, stage, write, seams, end, blocked, served) {
	laneReadHook = read;
	laneStageHook = stage;
	laneWriteHook = write;
	laneSeamsHook = seams;
	endLanesHook = end;
	lanesBlockedHook = (t) => {
		const prev = judge;
		judge ??= t;
		const r = blocked(t);
		judge = prev;
		return r;
	};
	laneServedHook = served;
}
function installGuessHooks(outcome, applyGuesses, corrections) {
	laneOutcomeHook = outcome;
	applyGuessesHook = applyGuesses;
	laneCorrectionsHook = corrections;
}
var catchHook = null;
var freshHook = null;
var hiddenHook = null;
var boundarySeamHook = null;
var heldRunHook = null;
function installBoundaryHooks(caught, fresh, hidden, seam, heldRun) {
	catchHook = caught;
	freshHook = fresh;
	hiddenHook = hidden;
	boundarySeamHook = seam;
	heldRunHook = heldRun;
}
/** Store (store/store.ts): `park` — the flush parked into `t`: the store
* materializes and holds the container node of every staging that had none
* (a staging needs the node as its home only when something can read the
* frame through it; a hold can); `commit` — fold the pending backings whose
* container nodes this flush committed (the owned-raw model's one mutation
* point). */
var storeParkHook = null;
var storeCommitHook = null;
function installStoreHooks(park, commit) {
	storeParkHook = park;
	storeCommitHook = commit;
}
/** `affects()` marks (affects.ts): the releases at a landing and at the seam
* (ambient marks). */
var releaseMarksHook = null;
var releaseAmbientMarksHook = null;
function installMarkHooks(release, releaseAmbient) {
	releaseMarksHook = release;
	releaseAmbientMarksHook = releaseAmbient;
}
/** Verdicts (verdict.ts). */
var observeFlightHook = null;
/** D-25's hold work (verdict.ts `holdWork`): on `source` going pending,
* whether verdict reader `n` waits on it instead of re-deriving. */
var holdWorkHook = null;
/** D-41's staged-error mark (verdict.ts `stageMark`): the settle walk's
* reached node `n` carries staged error source `el`'s staging. */
var stageMarkHook = null;
/** #4417 (verdict.ts `keepReaders`); a landing's held re-derivation run (verdict.ts `attachWaits`). */
var keepReadersHook = null;
var attachHook = null;
/** #4544 (verdict.ts). Null without the verdict engine. */
var holdStagingHook = null;
/** D-8 (verdict engine), at the flush: the readers a tick netting to its
* starting value woke are let go (verdict.ts `revert`). */
var revertHook = null;
/** Verdict engine, a pass's head (D-22, D-41: the held error `latest` keeps
* showing) and, with `tail`, its end
* (A19 exc. 2: whether it asked the committed question again). */
var passHook = null;
function installVerdictHooks(observeFlight, holdWork, stageMark, keepReaders, attach, holdStaging, adopt, r5, revert, pass) {
	revertHook = revert;
	passHook = pass;
	observeFlightHook = observeFlight;
	holdWorkHook = holdWork;
	stageMarkHook = stageMark;
	keepReadersHook = keepReaders;
	attachHook = attach;
	holdStagingHook = holdStaging;
	laneAdoptHook = adopt;
	r5Hook = r5;
}
/** External-source bridge (wired by enableExternalSource(); undefined while
* no config is active — including after _resetExternalSourceConfig()). */
var wireExternalSourceHook = void 0;
var externalUntrackHook = void 0;
/** Live transactions — opened, unmerged, not landed. Scanned at every seam
* while non-empty; nothing on the plain path. */
var transactions = [];
/** Observe tier: this flush parked its transaction (`holdStart` fired). */
var holding = false;
/** A transaction (listed here) or a lane (lanes.ts lists its own). */
function newTransaction(lane, parent = null) {
	const t = {
		_nodes: [],
		_queues: [[], []],
		_reruns: [],
		_into: null,
		_parent: parent,
		_lane: lane,
		_verdict: null,
		_open: 0,
		_acted: false,
		_links: null,
		_shown: false,
		_held: false,
		_marks: null
	};
	if (!lane) transactions.push(t);
	return t;
}
/** The lane the running pass is work of; set at `recompute`'s head from the
* node, moved by a derivation's lane read, saved and restored around the
* pass. */
var passLane = null;
function setPassLane(l) {
	passLane = l;
}
/** The transaction this flush parks into: set by the first join, merged
* with every further one. Consumed at the seam. A join outside a flush (a
* mount's pending observer, a write to a held node, an action opening)
* schedules the seam that consumes it: membership is the tick's — the same
* synchronous frame — and the next tick's writes are not this one's. */
var flushTransaction = null;
/** The transaction the passes running OUTSIDE a flush this tick derive from
* (a mainline mount, a mainline re-pass): the passes' own (A29, creation-
* time form — "the entry is the pass's alone"): their results are staged
* into it, and nothing else in the tick is — a write made after the mount
* is a mainline write, a render effect mounted beside it a stale reader.
* Inside a flush, or in a tick that already has its transaction (an
* action's body), the frame joins instead (`flushTransaction`) — except a
* first pass a loading boundary that has not shown content catches (`own`,
* A29's boundary exemption, #3540): it is the boundary's, not the tick's,
* and a flush that has joined nothing keeps it pass-scoped as outside one.
* Cleared by the flush the join schedules, and at the end of a flush that
* set it. */
var passTx = null;
function joinPassTx(t, own) {
	if (globalQueue._running && !own || flushTransaction !== null) return joinFuture(t);
	if (passTx === null) passTx = resolveTx(t);
	else merge$1(resolveTx(t), passTx);
	schedule();
}
/** The transaction holding a node (CONFIG_HELD set), resolved through
* merges; the path is compressed. */
function txOf(n) {
	return n._x._transaction = resolveTx(n._x._transaction);
}
/** `t` resolved through merges while it is still parked or open; null once
* it has landed. */
function liveTx(t) {
	t = resolveTx(t);
	return transactions.indexOf(t) !== -1 ? t : null;
}
function resolveTx(t) {
	while (t._into !== null) t = t._into;
	return t;
}
function joinFuture(t) {
	if (laneStageHook && t?._lane) return;
	const l = t && liveTx(t), f = flushTransaction;
	if (f === null) {
		if (t === null || l) flushTransaction = l || newTransaction(false);
	} else if (l) merge$1(l, f);
	if (!globalQueue._running) schedule();
}
/** `t` merges into `f`: the work that touched both entangles them (A15).
* A lane never merges: it is a sub-frame, not a peer — its work is routed
* per pass (`passLane`). */
/** #4777: the merges made since a pass adopted the flush's hold (core.ts
* `adopter`), as [t, f._acted before]: a restart gives them back too. */
var adopted = [];
function merge$1(t, f) {
	t = resolveTx(t);
	f = resolveTx(f);
	if (t === f || t._lane || f._lane) return;
	if (observeFlightHook && adopter) adopted.push(t, f._acted);
	t._into = f;
	f._open += t._open;
	f._acted ||= t._acted;
	append(f._nodes, t._nodes);
	append(f._queues[0], t._queues[0]);
	append(f._queues[1], t._queues[1]);
	append(f._reruns, t._reruns);
	if (t._marks !== null) append(f._marks ??= [], t._marks);
	transactions.splice(transactions.indexOf(t), 1);
}
/** A15: a hold is a property of the async node — observed pending by a
* render reader. A transaction is blocked while a node it holds, in flight,
* has one: a pending render effect (the frame itself), or a pending held
* node a render effect reads. A stale reader served the committed value
* never went pending, but derives from the flight all the same (#3494) and
* is still linked to it; a memo between them is pending, and held, too — so
* one hop of `_subs` is the chain. Reads of the reader's LAST pass only (the
* link's generation is the pass's): a tail kept for A30 — the committed
* frame's dependency, awaiting the run that retires it — is not a read of
* the flight, and a reader that stopped reading releases it (O3, #3494).
* An errored pass (NotReady included) did not stop: it never got there, and
* its full list stands (A30) — the reads it did not reach still observe. A
* flight nobody renders holds nothing (A29). Only the nodes `t` still owns
* count: one a lane took over since is the lane's to wait on. A guess whose
* own truth is in flight blocks the lane's parent, not the lane — it stands
* in for the flight (A17: "visible until its own fetch settles"). */
function blocked(t) {
	return t._open !== 0 || blockedBy(t._nodes, t) || !!lanesBlockedHook?.(t);
}
/** The transaction being judged — the outermost `blocked` of a nest (a lane
* consulted on its behalf judges for it): a zombie whose removal it stages
* is moot for it alone (`onScreen`). Set around the lanes' hook
* (`installLaneHooks`), the only path that nests; null otherwise, where the
* transaction judged is `blockedBy`'s own `owner`. */
var judge = null;
/** `t`'s own flights only — not its lanes': a flight the frame asked for
* (a refetch, a plain load) is authoritative; a lane's derivation flight is
* not (lanes.ts, the body-end corollary). A pending reader counts only if
* one of the sources it waits on is `t`'s (a render effect marked pending
* by a lane flight, never re-run, is the lane's wait, not the frame's). */
function ownFlights(t) {
	return blockedBy(t._nodes, t, ownSource);
}
/** A source the pending node waits on that is `t`'s (held by it, or by no
* one) — not another transaction's or lane's work. Itself, when it is the
* source. */
function ownSource(n, t) {
	const sources = n._x?._pendingSources;
	if (sources === void 0) return true;
	for (const s of sources) {
		const u = s._x?._transaction;
		if (u == null || resolveTx(u) === t) return true;
	}
	return false;
}
/** `own`: the pending node's filter (`ownFlights` passes `ownSource`) — a
* parameter, not a flag, so a build without lanes or guesses (the only
* callers of `ownFlights`) does not retain `ownSource`. */
function blockedBy(nodes, owner, own) {
	for (let i = 0; i < nodes.length; i++) {
		const n = nodes[i];
		if (!(n._statusFlags & 1) || n._flags & 64 || n._config & 8192 || n._x._transaction !== null && txOf(n) !== owner || own && !own(n, owner) || guessing && owner._lane && n._x._pendingSources && reasks(n)) continue;
		if (n._type === 1) {
			if (!(observeFlightHook && n._config & CONFIG_AHEAD && !owner._lane) && onScreen(n, judge ?? owner)) return true;
			continue;
		}
		for (let s = n._subs; s !== null; s = s._nextSub) {
			const r = s._sub;
			if ((r._type === 1 && r._statusFlags & 1 && !(observeFlightHook && r._config & CONFIG_AHEAD && !owner._lane) || r._flags & 2048 || r._config & 16384 && r._statusFlags === 1) && (s._gen === r._depGen || r._x?._error != null) && !(r._flags & 64) && onScreen(r, judge ?? owner)) return true;
		}
	}
	return false;
}
/** A frame reader whose say counts for `t`'s hold — `t` the transaction
* being judged: not a zombie whose removal `t` stages (A15 #3463: a re-ask
* in the unmount frame lands its pending on the zombie it unmounts — the
* compiled <Show> of #3372; a zombie blocks every other judgment while it
* is visible, a lane's reveal included: only the commit that disposes it
* makes its say moot), and not behind a fallback (A33: a boundary showing its fallback is the display of
* everything under it, so a reader there is not on screen and holds
* nothing — boundaries.ts). */
function onScreen(r, t) {
	return !hiddenHook?.(r) && !(r._flags & 32 && removalStagedBy(r, t));
}
/** A15 (#3463): a reader whose removal is staged — a zombie, parked by a
* pass awaiting its commit — is still on screen and live for every hold,
* except the transaction staging its removal: for that one its say is moot
* (done, and the commit disposes it; not done, and it stays parked). The
* staging transaction is the one holding the pass that parked the frame:
* the nearest non-zombie ancestor. */
function removalStagedBy(o, t) {
	while (o?._flags & 32) o = o._parent;
	return o?._config & 256 && o._x?._transaction != null && txOf(o) === resolveTx(t);
}
/** Unchanged passes this flush whose stale dependency tail awaits the
* flush's verdict (A30, #3469): trimmed when the flush commits, kept when
* it parks — the committed frame still derives from the previous pass's
* dependencies, and a write to one of them must reach the node until a
* committing pass replaces it. */
var heldTrims = [];
function heldTrim(el) {
	heldTrims.push(el);
}
/** Zombies popped from the dirty heap this flush (`deferZombie`). The seam
* decides their fate: a park cancels them (the writes that dirtied them are
* held with it); a commit runs the survivors — the ones whose owner is still
* awaiting its commit — in height order, after the commits that would have
* disposed them (#3546). No second heap: the list is the deferral. */
var deferredZombies = [];
function deferZombie(el) {
	deleteFromHeap(el, dirtyQueue);
	el._flags &= -4;
	deferredZombies.push(el);
}
/** Put a staged node in a transaction: flagged, stamped, on its landing
* list. */
function holdNode(n, t) {
	n._config |= 256;
	list(n, t);
}
/** Put a node on a transaction's list, once: a node's `_transaction` is the
* transaction whose `_nodes` it is on (every site that sets one does the
* other), so a re-pass, a re-landing or a re-staging adds nothing. */
function list(n, t) {
	const x = ext(n);
	if (x._transaction === t) return;
	x._transaction = t;
	t._nodes.push(n);
}
/** Hold the (uncommitted) frame under a held pass: every computed in the
* live child chain, recursively. Plain owners are walked through, not held
* — nothing reads or re-passes them. Once per park, over the parked frames
* only; recomputes pay nothing for it. A lane's node in the frame (listed on
* a lane: a verdict reader broken out of this very hold — display-ahead — or
* a derivation of a guess, CONFIG_OVERRIDE; a lane pass's effect) is the
* lane's, as the seam's own loop has it: "lane work never makes its node
* transaction work" (A15, #3698). Re-listed here it would carry the lane's
* value on the transaction's list, where the landing nulls its transaction
* and `dissolveLane` no longer finds it — a lane node with no lane, which the
* next read of it trips over (`laneRead` → `txOf`). Its frame is the lane's
* too (ruling A: a lane pass's children are the lane's), revealed and
* retired at the lane's seam. */
function holdFrame(owner, t) {
	for (let c = owner._firstChild; c !== null; c = c._nextSibling) {
		if (c._x?._transaction?._lane) continue;
		if (c._fn !== void 0) {
			if (!(c._config & 256)) holdNode(c, t);
			c._config |= CONFIG_HELD_FRAME;
		}
		holdFrame(c, t);
	}
}
/** `n` leaves the hold it was staged in: its next pass publishes mainline. */
function unhold(n) {
	n._x._transaction = null;
	n._config &= -257;
}
var dirtyQueue = {
	_heap: new Array(2e3).fill(void 0),
	_marked: false,
	_min: 0,
	_max: 0
};
var clock = 0;
var scheduled = false;
var halted = false;
var haltNotified = false;
var haltedAt = "";
var haltSubject;
var syncDepth = 0;
var inTrackedQueueCallback = false;
var _enforceLoadingBoundary = false;
var _hitUnhandledAsync = false;
var _reportedUnhandledAsync = false;
/**
* Consume the unhandled-async hit. Returns whether this is the first report
* of the current enforcement window — the caller warns only then.
*/
function resetUnhandledAsync() {
	_hitUnhandledAsync = false;
	if (_reportedUnhandledAsync) return false;
	_reportedUnhandledAsync = true;
	return true;
}
/**
* Toggles the dev-mode "must be inside a `<Loading>` boundary" enforcement
* window. Only `render()` calls this — wrapping the initial mount so that a
* top-level uncaught async read surfaces the diagnostic. Not part of the
* user-facing API.
*
* @internal
*/
function enforceLoadingBoundary(enabled) {
	_enforceLoadingBoundary = enabled;
	if (enabled) _reportedUnhandledAsync = false;
}
function setTrackedQueueCallback(value) {
	inTrackedQueueCallback = value;
}
/** @internal Action bodies on the stack (action.ts): `flush()` is refused
* inside one — the body's writes are its transaction's and commit when it
* settles; a drain mid-step cannot reveal them, and dev says so. Read live
* by `@solidjs/web`'s server function transport: a call made while it is
* nonzero is the action's mutation (#4913). */
var actionDepth = 0;
/** Provenance (A18, #3331): the question being asked — an action's
* sequence while a slice of its body and the flush that carries it run, 0
* otherwise. A guess is stamped with it (lanes.ts; a mainline guess takes a
* fresh sequence: the newest intent), a flight with the question that
* started it (async.ts; mainline is always the current question). An
* answer from an older question than the guess it lands on is stale: held
* silently, it does not move the graph. */
var question = 0;
var questions = 0;
function setQuestion(q) {
	question = q;
}
function nextQuestion() {
	return ++questions;
}
var MAINLINE_QUESTION = 0x7fffffff;
var inEffectCallback = false;
/** Dev-only: matches no event, so a window or phase holding it applies
* whatever event is current (see `strictReadEvent`, core.ts). */
var ANY_EVENT = {};
/** Dev-only: the DOM event current when the effect phase was entered. A
* handler dispatched synchronously from that phase (`el.focus()`) runs under
* a different event and is not in it (#4235). */
var effectCallbackEvent = ANY_EVENT;
/** Dev-only: the context a callback scope runs in — null for an effect
* callback, the creating pass's for a ref callback (`runRefCallback`, #4761).
* A primitive created in that context is created in the callback; one
* created by a computation the callback pulls is that computation's. */
var effectCallbackOwner = null;
function setEffectCallback(value, event = ANY_EVENT, owner = null) {
	inEffectCallback = value;
	effectCallbackEvent = event;
	effectCallbackOwner = owner;
}
function schedule() {
	if (halted) {
		notifyHalted();
		return;
	}
	if (scheduled) return;
	scheduled = true;
	if (!syncDepth && !globalQueue._running) queueMicrotask(flush);
}
/**
* Permanently halts the reactive system. Called when a user error escapes
* every boundary — app state is undefined at that point, so scheduling stops
* entirely rather than limping along with a half-applied update.
*/
/**
* The key a root owner carries its client error hook under (`render`'s
* `onError`) — registered, so a runtime writes it with no import of the hook
* module (core/error-hooks.ts) and no property mangling in the way. Defined
* HERE, not there: a runtime that only writes the key must not retain the
* hook machinery (pay-for-use).
*/
var ROOT_ERROR_HOOK = Symbol.for("solid-js/root-error-hook");
var HALTED = "[REACTIVITY_HALTED]";
function haltReactivity(cause) {
	if (halted) return;
	halted = true;
	rethrowCleanupError(true);
	let message = HALTED;
	message += " An uncaught error halted the reactive system. No further updates will be processed. Handle errors with <Errored> or treat this as a crash.";
	haltedAt = locationLines(emitDiagnostic({
		code: "REACTIVITY_HALTED",
		kind: "error",
		severity: "error",
		message
	}, haltSubject));
	message += haltedAt;
	const report = cause !== void 0 && globalThis.reportError;
	report || cause === void 0 ? console.error(message) : console.error(message, cause);
	report && report(cause);
}
/**
* Dev: `haltReactivity`, located at `subject` — the computation the uncaught
* error escaped from — for the REACTIVITY_HALTED message's owner path. Call
* sites pick it in dev builds only (`haltReactivity(e)` in production), so
* production keeps the one-argument halt and its bytes unchanged.
*/
function haltReactivityAt(cause, subject) {
	haltSubject = subject;
	haltReactivity(cause);
	haltSubject = void 0;
}
function notifyHalted() {
	if (haltNotified) return;
	haltNotified = true;
	console.error("[REACTIVITY_HALTED] Update ignored: the reactive system was halted by an earlier uncaught error." + haltedAt);
}
/** @internal Test/dev-reload hook. Revives scheduling after a halt. */
function resetErrorHalt() {
	halted = false;
	haltNotified = false;
	haltedAt = "";
	if (scheduled) {
		scheduled = false;
		schedule();
	}
}
var GlobalQueue = class GlobalQueue {
	_queues = [[], []];
	_running = false;
	flush() {
		if (this._running) return;
		this._running = true;
		resyncUnflushedCompanions();
		passLane = null;
		passTx = null;
		try {
			sweepDormant();
			if (revertHook) revertHook();
			runHeap(dirtyQueue, GlobalQueue._update);
			this.settle();
			clock++;
			scheduled = dirtyQueue._max >= dirtyQueue._min || pendingNodes.length !== 0;
			this.run(1);
			this.run(2);
			if (holding) {
				holding = false;
				null.holdEnd();
			}
			if (!scheduled) {}
			DEV$1.hooks.onUpdate?.();
		} finally {
			this._running = false;
			passTx = null;
		}
	}
	/** L2 — the seam: end of the pure phase. Commit this flush's staged nodes,
	* or park them with the transaction the flush joined; then land every
	* transaction no frame is waiting on. The landing flush is an ordinary
	* flush: the settle walk (async.ts) re-ran the parked readers in its pure
	* phase, and here no flight the transaction holds has a frame deriving
	* from it (`blocked`). */
	settle() {
		if (laneCorrectionsHook?.()) runHeap(dirtyQueue, GlobalQueue._update);
		const joined = flushTransaction;
		flushTransaction = null;
		applyGuessesHook?.(joined);
		const t = joined !== null && !joined._lane ? resolveTx(joined) : null;
		if (t !== null) {
			const count = pendingNodes.length;
			for (let i = 0; i < count; i++) {
				const n = pendingNodes[i];
				if (!(n._config & 2304) && (n._x === null || n._x._transaction === null || !n._x._transaction._lane)) {
					if (n._pendingValue === NOT_PENDING && n._statusFlags & 4 && n._type !== 1) continue;
					if (n._pendingValue !== NOT_PENDING && !(n._statusFlags & 5) && n._x?._pendingFirstChild == null && n._x?._pendingDisposal == null && !n._x?._shownError && isSame(n, n._value, n._pendingValue)) {
						n._pendingValue = NOT_PENDING;
						n._config &= -129;
						continue;
					}
					holdNode(n, t);
				}
				if (n._config & 128) holdFrame(n, t);
			}
			pendingNodes.length = 0;
			storeParkHook?.(t);
			const zombies = deferredZombies.splice(0);
			if (observeFlightHook) {
				zombies.sort((a, b) => a._height - b._height);
				for (let i = 0; i < zombies.length; i++) if ((zombies[i]._flags & 96) === 32 && zombies[i]._config & 32768) recompute(zombies[i]);
			}
		} else {
			commitPendingNodes();
			for (let i = 0; i < heldTrims.length; i++) {
				const t = heldTrims[i];
				if (t._x?._error == null && !t._modified) trimStaleDeps(t);
			}
		}
		if (heldTrims.length) heldTrims.length = 0;
		const own = this._queues;
		let lanes = null;
		if (laneSeamsHook) {
			this._queues = lanes = [[], []];
			laneSeamsHook(t);
			if (stagedReaders.length) stagedReaders.length = 0;
		}
		this._queues = [[], []];
		for (let k = transactions.length - 1; k >= 0; k--) {
			const u = transactions[k];
			if (blocked(u)) continue;
			transactions.splice(k, 1);
			endLanesHook?.(u);
			land(u);
			k = transactions.length;
		}
		storeCommitHook?.();
		const live = t && liveTx(t);
		releaseAmbientMarksHook?.(live);
		const parked = live !== null;
		for (let i = 0; i < 2; i++) {
			if (parked) append(live._queues[i], own[i]);
			this._queues[i] = parked || lanes?.[i].length || this._queues[i].length ? (lanes ? lanes[i] : []).concat(parked ? [] : own[i], this._queues[i]) : own[i];
		}
		if (deferredZombies.length !== 0) {
			const zombies = deferredZombies.splice(0).sort((a, b) => a._height - b._height);
			for (let i = 0; i < zombies.length; i++) if (!(zombies[i]._flags & 64)) recompute(zombies[i]);
		}
		boundarySeamHook?.();
	}
	run(type) {
		const effects = this._queues[type - 1];
		if (effects.length) {
			this._queues[type - 1] = [];
			runQueue(effects, type);
		}
	}
	enqueue(type, fn, lane = passLane) {
		if (type) (lane?._lane ? lane : this)._queues[type - 1].push(fn);
		schedule();
	}
	/** Status reaching the root: pending is absorbed (the root mount defers —
	* dev records it for the ASYNC_OUTSIDE_LOADING_BOUNDARY FYI); an error is
	* unhandled (`false` → the caller halts).
	*
	* L2: this is where a transaction is registered. Pending that reaches an
	* observer (a render effect: the frame) is a frame that cannot show — the
	* flush parks, and the transaction waits on the flight while a frame
	* derives from it (`blocked`). Pending nobody observes holds nothing: a
	* memo in flight that no frame reads is not a frame waiting. (Base: the
	* queue's `_asyncReporters`, INV-3's one registration site.)
	*
	* A boundary between the observer and the root (boundaries.ts) is asked
	* first: a fallback catches what is not ready under it, and the root
	* never hears of it. */
	notify(node, mask, flags, error) {
		if (catchHook?.(node, flags & mask, error)) return true;
		if (mask & 1) {
			if (flags & 1) {
				if (_enforceLoadingBoundary) _hitUnhandledAsync = true;
				if (passLane === null) joinFuture(null);
			}
			return true;
		}
		return false;
	}
};
/** A15's stale readers: a frame whose LAST pass read a held node as
* committed re-derives on the landed world — next round, after the commits.
* One re-derived since (any later pass cleared the bit: in the transaction,
* or without the held read) owes nothing. A run this transaction stashed
* for it is void (#3322: an effect has one value slot, and the stale pass
* overwrote the value that run was for) — the re-derivation's run replaces
* it. Truthy when an effect re-derives (`land`). */
function reruns(u) {
	let frame;
	for (let i = 0; i < u._reruns.length; i++) {
		const r = u._reruns[i];
		const s = r._x?._error?.source;
		if (r._flags & 64 || r._statusFlags & 2 && (r._type || !(r._config & 8388608)) && s !== r && (s?._statusFlags ?? 2) & 2) continue;
		if (r._flags & 2048 || observeFlightHook && r._config & 32768) {
			frame = 1;
			if (!u._lane) r._flags &= -2049;
			r._modified = false;
			for (let c = r._firstChild; c !== null; c = c._nextSibling) if (c._type) c._modified = false;
			laneAdoptHook?.(r);
			enqueueSub(r);
		}
	}
	u._reruns.length = 0;
	return frame;
}
/** The landing: the held frame becomes the frame. */
function land(u) {
	const frame = reruns(u);
	if (releaseMarksHook && u._marks !== null) releaseMarksHook(u._marks);
	for (let i = 0; i < u._nodes.length; i++) {
		const n = u._nodes[i];
		if (n._x._transaction === null || txOf(n) !== u) continue;
		n._x._transaction = null;
		commitPendingNode(n);
	}
	if (frame) globalQueue._queues[1].push(() => releaseQueues(u));
	else releaseQueues(u);
}
/** The held runs join this flush's effect phase after its own runs (the
* landing's re-passes, in height order): the frame's effects run as one
* pass would have queued them — a shell re-derived at the landing before a
* boundary swap held since the write (#3540's log order). */
function releaseQueues(u) {
	for (let i = 0; i < 2; i++) {
		append(globalQueue._queues[i], u._queues[i]);
		u._queues[i] = [];
	}
}
/** `a.push(...b)` without the argument-count limit. */
function append(a, b) {
	for (let i = 0; i < b.length; i++) a.push(b[i]);
}
/** Nodes staged this flush (`_pendingValue` set), committed at its end. */
var pendingNodes = [];
/** Held slots rewritten since the last flush, with the verdict engine (D-8: `revertHook`). */
var heldRewrites = [];
/** Passes that read a staging of this flush as the screen — lane work
* (core.ts `stagedRead`), a verdict reader before the frame's verdict
* (verdict.ts): if the frame parks they read a held write — re-derived next
* round (lanes.ts; a lane's runs wait that round). */
var stagedReaders = [];
/** A15's stale reader: `c` was served the committed value of a node `t`
* holds (a render effect, a verdict reader, lane work) and is re-derived
* after `t`'s landing (`_reruns`). Called per read of a held node, so `t`'s
* list holds one entry per such read, not one per pass: `reruns` re-runs the
* reader at its first entry and skips the rest by the cleared flag. (A dedupe
* here costs ~17-30 B minified in every client bundle, which the 10 KB
* compiled floor cannot take; the repeats are inert and short-lived — the
* list empties at the landing.) */
function staleReader(c, t) {
	t._reruns.push(c);
	c._flags |= REACTIVE_FRAME_READ;
}
function queuePendingNode(node) {
	lastStagedNodeName = node._name ?? null;
	pendingNodes.push(node);
	if (!globalQueue._running) markUnflushedStaged();
}
var lastStagedNodeName = null;
/** §12d: bumped by every recompute and every new subscriber edge. A node's
* staged-rewrite skip is sound only while NOTHING recomputed or linked since
* its last notify — a mid-batch pull can clean a marked subscriber, and a
* skipped re-write would leave it stale. */
var notifyEpoch = 0;
function bumpNotifyEpoch() {
	notifyEpoch++;
}
function insertSubs(node) {
	node._notifiedAt = notifyEpoch;
	const hasSnapshot = (node._config & CONFIG_HAS_SNAPSHOT) !== 0 && node._x?._snapshotValue !== void 0;
	let fanOut = 0;
	for (let s = node._subs; s !== null; s = s._nextSub) {
		const sub = s._sub;
		fanOut++;
		if (sub._flags & 4 && s._gen === sub._depGen && (s !== sub._depsTail || !node._fn)) sub._flags |= REACTIVE_MISSED_WAKE;
		if (hasSnapshot && sub._config & 8) {
			sub._flags |= 256;
			continue;
		}
		enqueueSub(sub);
		if (sub._flags & REACTIVE_OWNER_READS) markNode(sub._parent, 1);
	}
	if (fanOut >= 2e3) noteFanOut(node, fanOut);
}
/** Every flight `c` waits on is a `refresh()` re-ask (`_reask`): its own,
* with no sources, or each source's, through a source that waits on
* another's flight (a projection over the re-asked memo, #4824). The
* propagated copies can form a cycle: two keyed projections whose derives
* each read a row lent from the other's store are each pending on the
* other's derive (D-1, D-9: a read of a pending leaf is pending on it), and
* both on the real flight (#4969). A source already walked adds no flight of
* its own; the flights at the ends of the walk decide. */
function reasks(c, seen = new NewSet()) {
	return [...c._x._pendingSources ?? [c]].every((p) => p === c ? p._x._reask : seen.has(p) || (seen.add(p), reasks(p, seen)));
}
/** Lane work re-staged (lanes.ts; `recompute`): the node's subscribers are
* notified (`insertSubs`), and the lane's members among them re-derive as
* the lane's work (REACTIVE_LANE_DIRTY), their runs held with it — not as
* stale readers republishing the committed view (#3460). `l` is a lane, so
* it has a parent. A render effect on no lane is marked too: inert for its
* pass (`recompute` seats a lane only from its own `_x`), it is a live
* write if the effect becomes a zombie later this flush — an
* on-screen reader whose removal an adopted write stages follows the lane
* (the lane-membership ruling, 2026-10-05; `_update`).
*
* A render effect re-run by a verdict memo's change (`createMemo(() =>
* latest(x))`, CONFIG_VERDICT) is the verdict reader the same read inline
* makes it, for that pass (F-6; D-26 `[s(), L()]`, #4284): a frame reader
* of its other reads — a staging's screen, a flight's committed value. One
* an earlier propagation this flush seated in another lane leaves that
* seat: its pass starts from the frame's, as the inline effect's does, and
* `laneRead` re-derives it on the screen if that lane holds (`entered`). */
function laneDirty(node, l) {
	insertSubs(node);
	if (node._config & 4096) GlobalQueue._slotDirty?.(node, l);
	for (let s = node._subs; s !== null; s = s._nextSub) {
		const c = s._sub;
		let t = c._x?._transaction, render = c._type === 1;
		if ((c._statusFlags & 5) === 1 && !(c._config & 2048) && (reasks(c) || !c._type && t && !t._lane && resolveTx(t) === resolveTx(l._parent))) list(c, t = l);
		if (render && node._config & 32768) c._config |= CONFIG_VERDICT, c._flags &= -65537;
		if (t?._lane ? sameLane(t, l) || c._flags & 32 : c._type) c._flags |= REACTIVE_LANE_DIRTY;
	}
}
/** An effect owes a run: marked, and its bound runner queued in its phase. */
function queueEffectRun(node) {
	node._modified = true;
	globalQueue.enqueue(node._type, node._boundRunEffect ??= GlobalQueue._runEffect.bind(null, node));
}
/** One lane, or two of one link group (#3335): one reveal unit. */
function sameLane(a, b) {
	return a === b || a._links !== null && a._links === b._links;
}
/** A staged value becomes the node's value: truthy when one was staged. */
function applyStaged(n) {
	return n._pendingValue !== NOT_PENDING && (n._value = n._pendingValue, n._pendingValue = NOT_PENDING);
}
function superseded(n) {
	return !(n._statusFlags & 4) && !!n._x?._inFlight && !n._x._reask && (n._pendingValue = NOT_PENDING, true);
}
function commitPendingNode(n) {
	if (!n._fn) {
		n._config &= -385;
		applyStaged(n);
		return;
	}
	const inFlight = (n._statusFlags & 1) !== 0 && (n._pendingValue === NOT_PENDING || superseded(n));
	const err = n._config & CONFIG_STAGED_ERROR;
	if (!inFlight && n._x) n._x._shownError = null;
	n._config = inFlight ? n._config & -1048833 | CONFIG_INPUTS_PUBLISHED : n._config & -3147137;
	if (err) {
		const e = n._pendingValue;
		n._pendingValue = NOT_PENDING;
		n._time = clock + 1;
		notifyStatus(n, 2, e);
	} else if (applyStaged(n)) {
		n._statusFlags &= -5;
		if (n._x != null) n._x._reask = false, n._x._flushed = NOT_PENDING;
		if (n._type && n._type !== 3) queueEffectRun(n);
	}
	n._loading = false;
	n._flags &= -1025;
	if (n._x?._error == null) trimStaleDeps(n);
	if (!(n._statusFlags & 1)) n._statusFlags &= -5;
	if (!inFlight && n._x != null && (n._x._pendingFirstChild !== null || n._x._pendingDisposal !== null)) GlobalQueue._dispose(n, false, true);
}
function commitPendingNodes() {
	for (let i = 0; i < pendingNodes.length; i++) {
		const n = pendingNodes[i];
		if (!(n._config & 2304)) commitPendingNode(n);
	}
	pendingNodes.length = 0;
}
var globalQueue = new GlobalQueue();
function flush(fn) {
	if (actionDepth > 0) throw new Error("[FLUSH_IN_ACTION] flush() inside an action body is not allowed. An action's writes are held in its transaction and commit when the action settles: flush() cannot reveal them, and draining here would detach the writes that follow from the transaction. Remove the flush(); to observe the result, read after the action resolves.");
	if (fn) {
		syncDepth++;
		try {
			return fn();
		} finally {
			try {
				flush();
			} finally {
				syncDepth--;
			}
		}
	}
	if (globalQueue._running) {
		if (inTrackedQueueCallback) throw new Error("Cannot call flush() from inside onSettled or createTrackedEffect. flush() is not reentrant there. Writes made here are processed in the same flush's continuation; to force a drain afterwards, defer it: queueMicrotask(() => flush()).");
		if (inEffectCallback) reportDiagnostic(emitDiagnostic({
			code: "FLUSH_IN_EFFECT_CALLBACK",
			kind: "lifecycle",
			severity: "warn",
			message: "[FLUSH_IN_EFFECT_CALLBACK] flush() called from inside an effect callback is a no-op: the flush that runs effects is already in progress. Writes made here are processed in the same flush's continuation; to force a drain afterwards, defer it: queueMicrotask(() => flush())."
		}));
		return;
	}
	if (halted) return;
	let count = 0;
	while (scheduled) {
		if (++count === 1e5) {
			rethrowCleanupError(true);
			throw new Error(`Potential Infinite Loop Detected. Kept alive by scheduled work${lastStagedNodeName ? `; last staged node: ${lastStagedNodeName}` : ""}`);
		}
		globalQueue.flush();
	}
	rethrowCleanupError();
}
/** Dev-only: the DOM event current when the running effect queue started,
* or `ANY_EVENT` outside one. Read once per queue rather than once per
* effect (the getter is costly under jsdom); no event starts or ends between
* two effects of one synchronous queue (#4235). */
var queueEvent = ANY_EVENT;
function runQueue(queue, type) {
	{
		const prev = queueEvent;
		queueEvent = dispatchingEvent();
		try {
			for (let i = 0; i < queue.length; i++) queue[i](type);
		} finally {
			queueEvent = prev;
		}
		return;
	}
}
/**
* Schedule one subscriber to re-run on the next flush: inserted into the
* dirty heap with the `_min` cursor pulled down. Tracked effects ride the
* heap too — the heap visit is their (empty) compute phase, which hands the
* callback to the user queue once the pass has committed (see
* GlobalQueue._update, #3291).
*/
function enqueueSub(node) {
	if (dirtyQueue._min > node._height) dirtyQueue._min = node._height;
	insertIntoHeap(node, dirtyQueue);
}
function actualInsertIntoHeap(n, heap) {
	const parentHeight = (n._parent?._root ? n._parent._parentComputed?._height : n._parent?._height) ?? -1;
	if (parentHeight >= n._height) n._height = parentHeight + 1;
	const height = n._height;
	const heapAtHeight = heap._heap[height];
	if (heapAtHeight === void 0) heap._heap[height] = n;
	else {
		const tail = heapAtHeight._prevHeap;
		tail._nextHeap = n;
		n._prevHeap = tail;
		heapAtHeight._prevHeap = n;
	}
	if (height > heap._max) heap._max = height;
}
function insertIntoHeap(n, heap) {
	let flags = n._flags;
	if (flags & 12) return;
	if (flags & 1) n._flags = flags & -4 | 10;
	else {
		n._flags = flags | 8;
		if (heap._marked) markNode(n);
	}
	if (!(flags & REACTIVE_IN_HEAP_HEIGHT)) actualInsertIntoHeap(n, heap);
}
function insertIntoHeapHeight(n, heap) {
	let flags = n._flags;
	if (flags & 28) return;
	n._flags = flags | REACTIVE_IN_HEAP_HEIGHT;
	actualInsertIntoHeap(n, heap);
}
function deleteFromHeap(n, heap) {
	const flags = n._flags;
	if (!(flags & 24)) return;
	n._flags = flags & -25;
	const height = n._height;
	if (n._prevHeap === n) heap._heap[height] = void 0;
	else {
		const next = n._nextHeap;
		const dhh = heap._heap[height];
		const end = next ?? dhh;
		if (n === dhh) heap._heap[height] = next;
		else n._prevHeap._nextHeap = next;
		end._prevHeap = n._prevHeap;
	}
	n._prevHeap = n;
	n._nextHeap = void 0;
}
function markHeap(heap) {
	if (heap._marked) return;
	heap._marked = true;
	for (let i = 0; i <= heap._max; i++) for (let el = heap._heap[i]; el !== void 0; el = el._nextHeap) if (el._flags & 8) markNode(el);
}
function markNode(el, newState = 2) {
	const flags = el._flags;
	if ((flags & 3) >= newState) return;
	el._flags = flags & -4 | newState;
	for (let link = el._subs; link !== null; link = link._nextSub) markNode(link._sub, 1);
}
function runHeap(heap, recompute) {
	heap._marked = false;
	for (heap._min = 0; heap._min <= heap._max; heap._min++) {
		let el = heap._heap[heap._min];
		while (el !== void 0) {
			if (el._flags & 8) recompute(el);
			else adjustHeight(el, heap);
			el = heap._heap[heap._min];
		}
	}
	heap._max = 0;
}
function adjustHeight(el, heap) {
	deleteFromHeap(el, heap);
	let newHeight = el._height;
	for (let d = el._deps; d; d = d._nextDep) {
		const dep = d._dep;
		if (dep._fn && dep._height >= newHeight) newHeight = dep._height + 1;
	}
	if (el._height !== newHeight) {
		el._height = newHeight;
		liftOwned(el, newHeight);
		for (let s = el._subs; s !== null; s = s._nextSub) if (s._sub !== el._parent) insertIntoHeapHeight(s._sub, heap);
	}
}
/**
* A raised node's owned computations (through roots) move above it (#4848).
* The heap places a node above its direct owner only, at insert, so an owner
* raised after its children's birth left a grandchild at or below it, to run
* before the owner whose run disposes it. Paid when a height changes, never
* per insert. A child waiting in the heap keeps its seat this pass (its next
* insert lifts it above its owner); what it owns moves either way.
*/
function liftOwned(o, h) {
	for (let c = o._firstChild; c; c = c._nextSibling) if (c._root) liftOwned(c, h);
	else if (c._height <= h) {
		const f = c._flags & 24;
		deleteFromHeap(c, dirtyQueue);
		c._height = h + 1;
		if (f) (f & 8 ? insertIntoHeap : insertIntoHeapHeight)(c, dirtyQueue);
		liftOwned(c, h + 1);
	}
}
/** The store's shared slot-node release handler (store/store.ts installs it
* once) — a live binding read directly by the sweep site: no wrapper frame,
* no null check (a CONFIG_SLOT_NODE node existing implies the store module
* loaded and registered it). */
var slotUnobservedHook;
function setSlotUnobserved(fn) {
	slotUnobservedHook = fn;
}
function unlinkSubs(link) {
	const dep = link._dep;
	const nextDep = link._nextDep;
	const nextSub = link._nextSub;
	const prevSub = link._prevSub;
	if (nextSub !== null) nextSub._prevSub = prevSub;
	else dep._subsTail = prevSub;
	if (prevSub !== null) prevSub._nextSub = nextSub;
	else {
		dep._subs = nextSub;
		if (nextSub === null) {
			if (dep._config & 4096) slotUnobservedHook(dep);
			else if (dep._x?._unobserved) runCleanup(dep._x._unobserved);
			dep._fn && dep._config & 32 && !(dep._flags & 32) && !(dep._statusFlags & 1) && (deferredReleases$1 ? deferredReleases$1.push(dep) : unobserved(dep));
		}
	}
	return nextDep;
}
function trimStaleDeps(el) {
	const depsTail = el._depsTail;
	let toRemove = depsTail !== null ? depsTail._nextDep : el._deps;
	if (toRemove !== null) {
		do
			toRemove = unlinkSubs(toRemove);
		while (toRemove !== null);
		if (depsTail !== null) depsTail._nextDep = null;
		else el._deps = null;
	}
}
function clearDeps(el) {
	if (el._deps) {
		el._depsTail = null;
		trimStaleDeps(el);
	}
}
/**
* Last-one-out releases held back while a pass tears down the frame of an
* earlier pass that never committed (#4142). The pass is about to rebuild
* the same children, which read the same lazy nodes again. Released on the
* spot, a lazy async memo whose only reader was the old frame's child memo
* was torn down, re-ran on the new child's read, went pending, and the cycle
* repeated forever. `recompute` collects them around that teardown and
* releases what is still unobserved when the pass ends.
*/
var deferredReleases$1 = null;
var deferReleases = (list) => deferredReleases$1 = list;
function unobserved(el) {
	deleteFromHeap(el, dirtyQueue);
	clearDeps(el);
	disposeChildren(el, true);
}
/**
* Deferred dormancy for never-observed auto-dispose computeds (#3078).
*
* An untracked top-level read of a subscriber-less observation-lifecycle memo
* used to call unobserved() inline at the end of read(). That kept the leak
* closed (the compute links the memo into its deps' sub lists — without a
* teardown point a never-observed memo is retained by its sources forever;
* upstream alien-signals has exactly this retention), but it made reads
* destructive: each read disposed the node, the next read revived it with a
* full recompute in whatever ambient transition/lane context happened to be
* current, so consecutive reads could return different answers with no write
* in between.
*
* Instead, reads queue the node here and the scheduler sweeps at the top of
* the next flush (before runHeap, so a same-tick dirtying is reclaimed
* instead of recomputed). Reads become idempotent within a tick (the node
* stays alive and serves its cache, uniform with observed memos) while
* reclamation still happens within one microtask — the enqueue site arms
* schedule(), so a flush is guaranteed even when no other work is queued.
*/
var dormantNodes = new NewSet();
function sweepDormant() {
	if (dormantNodes.size === 0) return;
	for (const el of dormantNodes) if (!el._subs && el._config & 32 && !(el._statusFlags & 1) && !(el._flags & 96)) unobserved(el);
	dormantNodes.clear();
}
/** Truthy when it reuses the link `sub`'s last pass made: a re-read. */
function link(dep, sub) {
	const prevDep = sub._depsTail;
	if (prevDep !== null && prevDep._dep === dep) return;
	let nextDep = null;
	const isRecomputing = sub._flags & 4;
	if (isRecomputing) {
		nextDep = prevDep !== null ? prevDep._nextDep : sub._deps;
		if (nextDep !== null && nextDep._dep === dep) {
			nextDep._gen = sub._depGen;
			return sub._depsTail = nextDep;
		}
	}
	const prevSub = dep._subsTail;
	if (prevSub !== null && prevSub._sub === sub && (!isRecomputing || prevSub._gen === sub._depGen)) return;
	const newLink = sub._depsTail = dep._subsTail = {
		_dep: dep,
		_sub: sub,
		_nextDep: nextDep,
		_prevSub: prevSub,
		_nextSub: null,
		_gen: sub._depGen
	};
	if (prevDep !== null) prevDep._nextDep = newLink;
	else sub._deps = newLink;
	if (prevSub !== null) prevSub._nextSub = newLink;
	else dep._subs = newLink;
	bumpNotifyEpoch();
}
function addPendingSource(el, source) {
	if (el._x?._pendingSources?.has(source)) return false;
	(ext(el)._pendingSources ??= new NewSet()).add(source);
	return true;
}
function removePendingSource(el, source) {
	const sources = el._x?._pendingSources;
	if (!sources?.delete(source)) return false;
	if (!sources.size) el._x._pendingSources = void 0;
	return true;
}
function clearInFlight(el) {
	if (el._x !== null) el._x._inFlight = null;
}
function clearPendingSources(el) {
	if (el._x !== null) el._x._pendingSources = void 0;
}
function retryReaches(el, source) {
	for (let d = el._deps; d; d = d._nextDep) {
		const dep = d._dep;
		if (!(dep._flags & 64) && (dep === source ? dep._statusFlags & 1 : dep._x?._pendingSources?.has(source))) return true;
	}
	return false;
}
/** Park a loading-window node on an unready source: registered for the
* source's settle, with no visible pending and no propagation. */
function parkLoadingWindow(el, e) {
	ext(el)._blocked = true;
	if (e.source) addPendingSource(el, e.source);
	if (!(el._statusFlags & 2)) setPendingError(el, e.source, e);
}
function setPendingError(el, source, error) {
	if (!source) {
		if (el._x !== null) el._x._error = null;
		return;
	}
	const current = error instanceof NotReadyError && error.source === source ? error : el._x?._error;
	ext(el)._error = current instanceof NotReadyError && current.source === source ? current : new NotReadyError(source);
}
function forEachDependent(el, fn) {
	for (let s = el._subs; s !== null; s = s._nextSub) fn(s._sub, s);
}
/** Depth first. `fn` sees every arrival (`seen` on a diamond's second);
* returning false leaves the node unmarked so a later branch may walk it. */
function walkDependents(el, fn) {
	const visited = new NewSet();
	const visit = (node) => {
		const seen = visited.has(node);
		if (fn(node, seen) !== false && !seen) {
			visited.add(node);
			forEachDependent(node, visit);
		}
	};
	forEachDependent(el, visit);
}
function releaseIfSettledUnobserved(node) {
	if (node._fn && node._config & 32 && !node._subs && !(node._flags & 32) && !(node._statusFlags & 1)) node._flags & 8 ? node._flags |= REACTIVE_RELEASE_AFTER : unobserved(node);
}
function releaseSettledDependents(el) {
	let candidates;
	walkDependents(el, (node, seen) => {
		if (!seen && !node._subs && node._config & 32) (candidates ??= []).push(node);
	});
	if (candidates) for (const node of candidates) releaseIfSettledUnobserved(node);
}
/** An error a held node's pass found is an answer of that frame, staged like
* a value and published at the commit (D-41). Not for a lane pass, nor a
* node born held. Returns whether it was staged. */
function stageError(el, error, inPass) {
	if (!(el._config & 256 || inPass && el._flags & 16384 && globalQueue._running && !el._fam) || passLane) return false;
	clearPendingSources(el);
	if (el._x) el._x._blocked = false;
	if (!((el._statusFlags &= 6) & 2)) setPendingError(el);
	el._pendingValue = error instanceof StatusError ? error : new StatusError(el, error);
	el._config |= 2097280;
	settlePendingSource(el);
	schedule();
	return true;
}
function settleErroredDependents(el, error) {
	let scheduled = false;
	walkDependents(el, (node, seen) => {
		if (!seen && node._x?._error === error) {
			enqueueSub(node);
			scheduled = true;
		}
	});
	if (scheduled) schedule();
}
function settlePendingSource(el, source = el) {
	{
		const sources = el._x?._pendingSources;
		if (el._statusFlags & 4 && el._pendingValue === NOT_PENDING && !el._x?._error && !(sources?.size && (sources.size > 1 || !sources.has(el)))) reportDiagnostic(emitDiagnostic({
			code: "SETTLE_WALK_UNINITIALIZED_SOURCE",
			kind: "lifecycle",
			severity: "error",
			message: "[SETTLE_WALK_UNINITIALIZED_SOURCE] settlePendingSource was called on a source that never produced a value. Settling parked readers requires truth to reveal — an uninitialized source waking its dependents serves them its initial face instead of settled data.",
			ownerId: el.id,
			ownerName: el._name
		}, el));
	}
	removePendingSource(el, source);
	let scheduled = false;
	let released;
	walkDependents(el, (node, seen) => {
		if (seen || source !== el && retryReaches(node, source) || !removePendingSource(node, source)) return holdWorkHook && (node._config & 32768 ? enqueueSub(node) : stageMarkHook(node, el)), false;
		node._time = clock;
		const remaining = node._x?._pendingSources?.values().next().value;
		const errored = node._statusFlags & 2;
		if (remaining) {
			if (!errored) setPendingError(node, remaining);
		} else {
			node._statusFlags &= -2;
			if (!errored) setPendingError(node);
			if (node._config & 256 && !(source._statusFlags & 1)) joinFuture(txOf(node));
			if (node._x?._blocked) {
				enqueueSub(node);
				scheduled = true;
			} else if (storeParkHook) node._fam?.st();
			if (node._x !== null) node._x._blocked = false;
			if (!node._subs && node._config & 32) (released ??= []).push(node);
			stageMarkHook?.(node, el);
		}
	});
	if (released) for (const node of released) releaseIfSettledUnobserved(node);
	if (scheduled) schedule();
}
function isThenable(value) {
	return value != null && typeof value === "object" && typeof value.then === "function";
}
function releaseFlightTeardown(el) {
	const teardown = el._x?._flightTeardown;
	if (teardown != null) {
		el._x._flightTeardown = null;
		teardown();
	}
}
/** A flight's landing through a setter (bound by store/projection.ts). A throw
* from `commit` is the flight's error (`fail`, false returned). */
function landBySetter(el, value, commit, wasUninitialized, fail) {
	try {
		commit(value);
	} catch (error) {
		fail(error);
		return false;
	}
	if (!(el._config & 256)) {
		el._x._shownError = null;
		el._config &= -1025;
	}
	if (wasUninitialized) landStatus(el, true);
	return true;
}
function handleAsync(el, result, setter, onError) {
	let iterator = false;
	let thenable = false;
	if (typeof result === "object" && result !== null) untrack(() => {
		iterator = result[Symbol.asyncIterator];
		thenable = !iterator && isThenable(result);
	});
	if (!thenable && !iterator) {
		if (el._x !== null) {
			el._x._inFlight = null;
			if (holdWorkHook) el._config &= -536870913;
		}
		el._loading = false;
		return result;
	}
	if (el._config & CONFIG_SYNC) {
		const message = `[SYNC_NODE_RECEIVED_ASYNC] A computed/effect created with \`sync: true\` returned ${thenable ? "a Promise" : "an AsyncIterable"}. The value would be stored as-is and never awaited in production; remove \`sync: true\` to use async-aware behavior, or unwrap the value before returning.`;
		emitDiagnostic({
			code: "SYNC_NODE_RECEIVED_ASYNC",
			kind: "lifecycle",
			severity: "error",
			message,
			ownerId: el.id,
			ownerName: el._name
		});
		throw new Error(message);
	}
	ext(el)._inFlight = result;
	if (holdWorkHook) el._config |= CONFIG_ASYNC;
	el._x._q = question || MAINLINE_QUESTION;
	el._x._pendingSources = void 0;
	let syncValue;
	const handleError = (error) => {
		if (el._x?._inFlight !== result) return;
		caughtReadFlightSettled(el, result, false);
		let stillPending = error instanceof NotReadyError;
		if (stillPending && !retryReaches(el, error.source)) {
			stillPending = false;
			error = /* @__PURE__ */ new Error("Read of an unresolved async source after an `await`. Reads inside async computations only register as dependencies before the first `await`; a source first read after it cannot retry when it settles. Read it before the first `await` (or restructure so the value is an input).");
		}
		if (stillPending && el._loading) {
			clearInFlight(el);
			parkLoadingWindow(el, error);
			el._time = clock;
			return;
		}
		if (stillPending || !stageError(el, error)) {
			notifyStatus(el, stillPending ? 1 : 2, error);
			if (!stillPending) disposeChildren(el, false, true);
		}
		if (stillPending) settlePendingSource(el);
		el._time = clock;
		if (!stillPending) releaseSettledDependents(el);
		onError?.(error, stillPending);
	};
	const asyncWrite = (value, then) => {
		if (el._x?._inFlight !== result) return;
		caughtReadFlightSettled(el, result, true);
		if (el._flags & 2 && !(holdWorkHook && el._statusFlags & 4)) return;
		const carried = holdWorkHook && pendingNodes.some((n) => n._pendingValue !== NOT_PENDING);
		const wasUninitialized = el._statusFlags & 4;
		landStatus(el);
		if (setter) {
			if (!setter(value, wasUninitialized, handleError)) return;
		} else setSignal(el, () => value);
		if (el._pendingValue === NOT_PENDING) {
			el._loading = false;
			trimStaleDeps(el);
		}
		settlePendingSource(el);
		schedule();
		if (then || !carried) flush();
		then?.();
	};
	const settleAutodispose = () => {
		if (el._config & 32 && !el._subs && !(el._statusFlags & 1)) {
			unobserved(el);
			return true;
		}
		return false;
	};
	const consumeIterator = (source, owner) => {
		const it = source[Symbol.asyncIterator]();
		let hadValue = false;
		let completed = false;
		let initialRead = !owner;
		const close = () => {
			if (completed) return;
			completed = true;
			try {
				const returned = it.return?.();
				if (isThenable(returned)) returned.then(void 0, () => {});
			} catch {}
		};
		cleanup(close, owner);
		ext(el)._flightTeardown = close;
		const iterateOrRelease = () => {
			try {
				if (!settleAutodispose()) iterate();
			} catch (e) {
				handleError(e);
			}
		};
		const iterate = () => {
			let syncResult, syncError, resolved = false, rejected = false, isSync = true;
			const step = it.next();
			(isThenable(step) ? step : { then: (onSettle) => void onSettle(step) }).then((r) => {
				if (isSync && initialRead) {
					syncResult = r;
					resolved = true;
					if (r.done) completed = true;
				} else if (el._x?._inFlight !== result) return;
				else if (!r.done) {
					hadValue = true;
					asyncWrite(r.value, iterateOrRelease);
				} else {
					completed = true;
					if (hadValue) {
						schedule();
						flush();
					} else asyncWrite(void 0);
					settleAutodispose();
				}
			}, (e) => {
				if (isSync && initialRead) {
					syncError = e;
					rejected = true;
				} else if (el._x?._inFlight === result) {
					completed = true;
					handleError(e);
					settleAutodispose();
				}
			});
			isSync = false;
			if (rejected) {
				completed = true;
				handleError(syncError);
				if (initialRead) throw syncError;
				return true;
			}
			if (resolved && !syncResult.done) {
				syncValue = syncResult.value;
				hadValue = true;
				return iterate();
			}
			return resolved && syncResult.done;
		};
		const immediatelyDone = iterate();
		initialRead = false;
		return hadValue || immediatelyDone;
	};
	let liveLanded = null;
	const flattenIfIterable = (value, owner) => {
		let innerIterator = false;
		if (typeof value === "object" && value !== null) untrack(() => {
			innerIterator = value[Symbol.asyncIterator];
		});
		if (!innerIterator) return false;
		syncValue = void 0;
		const landed = consumeIterator(value, owner);
		if (!owner) liveLanded = landed;
		return true;
	};
	if (thenable) {
		let resolved = false, rejected = false, syncError, isSync = true;
		watchAsyncTail(el, result).then((v) => {
			if (isSync) {
				syncValue = v;
				resolved = true;
			} else {
				try {
					if (el._x?._inFlight === result && !(el._flags & 64) && flattenIfIterable(v, el)) return;
					asyncWrite(v);
				} catch (e) {
					handleError(e);
				}
				settleAutodispose();
			}
		}, (e) => {
			if (isSync) {
				syncError = e;
				rejected = true;
			} else {
				handleError(e);
				settleAutodispose();
			}
		});
		isSync = false;
		if (rejected) {
			handleError(syncError);
			throw syncError;
		} else if (!resolved) liveLanded = false;
		else if (!flattenIfIterable(syncValue)) el._loading = false;
	}
	if (iterator) flattenIfIterable(result);
	if (liveLanded !== null) {
		if (!liveLanded) {
			if (el._loading) return el._value;
			throw new NotReadyError(context);
		}
		el._loading = false;
	}
	caughtReadFlightSettled(el, result, true);
	return syncValue;
}
function clearStatus(el, clearUninitialized = false) {
	if (el._x?._pendingSources) clearPendingSources(el);
	if (el._x?._blocked) el._x._blocked = false;
	el._statusFlags = clearUninitialized ? 0 : el._statusFlags & 4;
	if (el._x?._error) setPendingError(el);
	const notify = statusNotifierOf(el);
	if (notify) notify.call(el);
}
/** A landing answers the node's own question: it retires the self entry, not
* pending its sources propagated. With another source still pending the
* node stays pending on it (#3373, #3376). `_blocked` clears, so an input
* settling unchanged does not ask again; `_error` moves off self. */
function landStatus(el, clearUninitialized = false) {
	const sources = el._x?._pendingSources;
	if (sources && (sources.delete(el), sources.size)) {
		el._x._blocked = false;
		if (clearUninitialized) el._statusFlags = 1;
		setPendingError(el, sources.values().next().value);
	} else clearStatus(el, clearUninitialized);
}
function notifyStatus(el, status, error) {
	if (status === 2 && !(error instanceof StatusError) && !(error instanceof NotReadyError)) error = new StatusError(el, error);
	const pendingSource = status === 1 && error instanceof NotReadyError && error.source;
	if (pendingSource) {
		if (el._statusFlags & 2) el._x._shownError = el._x._error;
		addPendingSource(el, pendingSource);
	} else clearPendingSources(el);
	el._statusFlags = status | (status === 2 ? el._statusFlags & 12 ? STATUS_NO_VALUE : 0 : status === 1 && el._statusFlags & STATUS_NO_VALUE ? 4 : el._statusFlags & 4);
	if (pendingSource) setPendingError(el, pendingSource, error);
	else ext(el)._error = error;
	if (guessing && status === 1 && el._config & 8192) {
		if (passLane === null) joinFuture(el._flags & 8192 ? null : txOf(el)._parent);
		return;
	}
	const elNotify = statusNotifierOf(el);
	if (elNotify) {
		elNotify.call(el);
		return;
	}
	propagateStatus(el, status, error);
}
/** The dependents' half of `notifyStatus`. Also used alone for a store
* family's leaves, which are not the derive's dependents. */
function propagateStatus(el, status, error) {
	const pendingSource = status === 1 && error instanceof NotReadyError && error.source;
	forEachDependent(el, (sub, link) => {
		sub._time = clock;
		if (sub._config & 16384 || holdWorkHook && (sub._config & 32768 || pendingSource && sub._config & 2097152) && !(pendingSource && holdWorkHook(sub, el)) || status === 1 && link._gen !== sub._depGen) {
			if (status !== 1 && removePendingSource(sub, el)) settlePendingSource(sub, el);
			enqueueSub(sub);
			schedule();
			return;
		}
		if (pendingSource && sub._x?._pendingSources?.has(pendingSource)) {
			if (passLane === null && (sub._config & 2304) === 256 && globalQueue._running && !freshHook?.(sub, pendingSource._time === clock)) joinFuture(txOf(sub));
			return;
		}
		if (pendingSource || status !== 1 && (sub._x?._error !== error || sub._x?._pendingSources)) {
			if (laneStageHook && passLane !== null) laneStageHook(sub, passLane, true, el);
			else {
				queuePendingNode(sub);
				if (status === 1 && (sub._config & 2304) === 256 && !sub._type) if (guessing && sub._statusFlags & 1 && reasks(sub)) unhold(sub);
				else joinFuture(txOf(sub));
			}
			notifyStatus(sub, status, error);
			sub._fam?.st(status, error);
		}
	});
}
/** A guess its lane has not revealed yet (F-6). The one value a node has
* beside its two slots; it moves to `_value` at the reveal (lanes.ts
* `reveal`). */
var covers = /* @__PURE__ */ new WeakMap();
/** A lane node's latest value. A guess: the one waiting for its reveal,
* else the one on screen. A derivation: its staging under the lane, else
* what the screen shows; NOT_PENDING for a node with neither (D-22). */
function latestOf(el) {
	if (el._config & 8192) return covers.has(el) ? covers.get(el) : el._value;
	return el._pendingValue !== NOT_PENDING ? el._pendingValue : el._statusFlags & 4 ? NOT_PENDING : el._value;
}
/** What a guess shows over: the screen's value until its reveal, the
* hold's pending value after (F-11). */
function covered(n) {
	return n._x._shown ? n._pendingValue : n._value;
}
/** What the guess's hold will commit: a truth landed beneath it, else the
* value it reverts to (F-11, D-34). */
function underOf(n) {
	return n._pendingValue !== NOT_PENDING ? n._pendingValue : covered(n);
}
/** Live lanes (parented). Scanned at every seam while non-empty. */
var lanes = [];
/** A pass left a shown lane (`laneStage`): the node's notify stamp
* (`_notifiedAt`, never negative once it notifies — `insertSubs` overwrites
* it, so a pass that does notify clears the mark). The seam wakes its
* readers (#3892). */
var LEFT_SHOWN = -2;
function newLane(parent) {
	const l = newTransaction(true, parent);
	lanes.push(l);
	return l;
}
/** `v` is lane `l`'s value of `n` from now. A guess goes to the lane's
* record and is revealed at once when the lane has shown, unless `wait`:
* a shown guess re-asked reveals with its lane's passes (F-1, S-30). */
function setLaneValue(n, l, v, wait) {
	if (n._config & 8192) {
		covers.set(n, v);
		if (!wait && (l._shown || n._x._shown)) reveal(n);
	} else if (l._shown || n._x._shown) {
		n._value = v;
		n._x._shown = true;
		if (n._statusFlags & 4) n._statusFlags &= -5;
	} else n._pendingValue = v;
}
/** A guess leaves its lane's record for the screen. With no truth held
* beneath it, what it shows over is staged as the value it reverts to: the
* revert is its hold's write (F-11). */
function reveal(n) {
	const g = covers.get(n);
	covers.delete(n);
	if (n._pendingValue === NOT_PENDING) n._pendingValue = n._value, n._x._revert = true;
	n._value = g;
	n._x._shown = true;
	if (n._statusFlags & 4) n._statusFlags &= -5;
}
/** What the screen shows of a node: NOT_PENDING when nothing (uninitialized). */
function screenOf(el) {
	return el._statusFlags & 4 ? NOT_PENDING : el._value;
}
/** A truth landed beneath a guess: the parent's staging, held for its
* landing to commit (CONFIG_HELD) — an older question's answer (A18), or the
* guess's confirmation (A24). The guess stays the value. */
function landBeneath(n, truth) {
	n._pendingValue = truth;
	n._x._revert = false;
	n._config |= 256;
}
/** This module's copy of scheduler.ts `guessing`: its readers here stay
* foldable when a bundler splits lanes.ts from scheduler.ts into separate
* chunks (a cross-chunk binding is not folded; the compiled live page). */
var guessed = false;
/** A guess was written (guesses.ts `optimisticWrite`). */
function armGuessed() {
	guessed = true;
}
var guessWriteHook = null;
function installGuessLayer(write) {
	guessWriteHook = write;
}
/** Shown guesses a correction re-homed into their hold (guesses.ts
* `supersede`, `dissolveLane`): the slot's value for the screen and untracked
* reads until that hold lands (D-34). Each keeps the hold open on its own
* flight as it did while a guess (`lanesBlocked`); the hold's landing clears
* them (`endLanes`). */
var marked$1 = /* @__PURE__ */ new WeakSet();
/** A guess's own truth is in flight: the node's own refetch — or, a store
* leaf's, its family's derive (the slot's flight; store/optimistic.ts
* installs the resolver). A17: the guess stands in for the flight. */
function inFlight$1(n) {
	return n._statusFlags & 1 || n._config & 4096 && GlobalQueue._slotFlight?.(n);
}
/** The running pass read lane `l`'s work as a derivation: it is `l`'s — or,
* already another lane's, the frame it computes derives from both guesses
* and cannot show one without the other (#3335, A15 for lanes): the two
* lanes are linked — one reveal unit, each blocked while any is — while
* their lifetimes stay their own (#2912: a guess reverts with its own
* action, not with the one it shares a reader with). (Lanes never nest: a
* lane is never the flush's transaction, D-37, so no guess is parented to
* one.) */
function enterLane(l, c) {
	const f = c._flags |= REACTIVE_LANE_READ, p = passLane;
	if (p === null) {
		const verdict = isVerdict(l);
		let hold;
		if (!(verdict && (creatorReads(c, c._type || f) || (hold = resolveTx(l._parent), (c._config & 8947968) === 256 && txOf(c) !== hold) || c._config & 1048576 && bornInto(c, hold)))) {
			setPassLane(l);
			if (f & 16384 && (guessed || verdict || f & 128)) stagedRead(c);
		}
	} else if (sameLane(p, l)) setPassLane(l);
	else {
		linkLanes(p, l);
		setPassLane(l);
	}
}
/** Is `l` a verdict lane (its parent's `_verdict`)? False for none. */
function isVerdict(l) {
	return l?._parent?._verdict === l;
}
/** One link group (a shared array) for both lanes' groups. */
function linkLanes(a, b) {
	const ga = a._links ?? (a._links = [a]);
	const gb = b._links;
	if (gb === ga) return;
	if (gb === null) {
		ga.push(b);
		b._links = ga;
	} else for (let i = 0; i < gb.length; i++) {
		ga.push(gb[i]);
		gb[i]._links = ga;
	}
}
/** A linked lane blocked on its own account blocks the group — `blocked(k)`
* without the group recursion. (A guess in `k` whose own truth is in flight
* blocks `k`'s parent, not `k` — nor, through the link, `l`: the guess
* shows, A17.) */
function linkBlocked(l) {
	const g = l._links;
	if (g !== null) for (let i = 0; i < g.length; i++) {
		const k = g[i];
		if (k !== l && (k._open !== 0 || ownFlights(k) || nestedBlocked(k))) return true;
	}
	return false;
}
function unlink(l) {
	const g = l._links;
	if (g === null) return;
	const k = g.indexOf(l);
	if (k !== -1) g.splice(k, 1);
	l._links = null;
}
/** Verdicts (maintainer, 2026-10-01): `isPending` and `latest` are
* optimistic state the system supplies — a verdict is a guess ("pending,
* until this lands"; "the proposal is the value") decided at the seam like
* a user's, and its readers break out of the hold the same way: work of a
* lane under the holder, shown now, re-derived at the landing, ending with
* it. Judged at the seam like any lane: blocked while a verdict reader's
* own derivation is in flight (lane rule 3), shown otherwise. */
function verdictLane(t) {
	return t._verdict ??= newLane(t);
}
/** A lane pass's node (core.ts `recompute`, before its staging; a pending
* propagation under a lane pass, async.ts): listed, carrying the lane's
* value from now (a derivation of a guess — its readers become lane work).
* Entering the lane supersedes a frame staging the node carried: this
* pass's answer replaces it, and the frame's hold on it is over. An
* effect's value slot is private (no lane value). A pass in a lane's seat
* that read none of the lane's world has left it (false): its result is the
* frame's — a derivation whose branch no longer reaches the guess — and no
* hold the lane took over from a transaction stays on it (#3698: lane work
* never makes its node transaction work; a born-held effect's hold went to
* the lane). A pass interrupted before it got there (pending, errored) did
* not leave (A30: it never got there). A first pass under a lane is the
* lane's (ruling A); a guess is written, not derived — it never leaves this
* way. `errored`: the pass has no answer — or, a lane pass's pending
* propagation (async.ts `propagateStatus`), the node gone pending. */
function laneStage(el, l, create, errored) {
	if (!create && el._statusFlags & 1 && el._flags & 16384) {
		if (!(el._flags & 131072) && !(el._config & 536870912)) errored = false;
		else laneWait(el, l);
	}
	if (!(create || errored || el._flags & 131072 || el._config & 8192)) {
		const x = el._x;
		if (x !== null) {
			const tx = x._transaction;
			if (tx?._lane) {
				if (tx._shown && !(el._statusFlags & 1) && (!flushTransaction || !blocked(resolveTx(tx._parent)))) el._notifiedAt = LEFT_SHOWN;
				x._shown = false;
				x._transaction = null;
			}
			if (el._pendingValue !== NOT_PENDING) insertSubs(el);
			el._pendingValue = NOT_PENDING;
		}
		el._config &= -1050881;
		if (guessed) for (let i = 0; i < l._nodes.length; i++) {
			const n = l._nodes[i];
			if (n._host?._fam?.node === el && n._x._transaction === l) {
				const v = n._pendingValue;
				laneStage(n, l, false, false);
				if (v !== NOT_PENDING) queuePendingNode(n), n._pendingValue = v;
			}
		}
		return false;
	}
	if (!el._type) {
		if (!(el._config & 2048)) {
			if (el._config & 256 && el._pendingValue !== NOT_PENDING && l._parent._verdict !== l) insertSubs(el);
			el._pendingValue = NOT_PENDING;
			el._config = el._config & -1048833 | CONFIG_OVERRIDE;
			ext(el);
		}
		if (guessed && el._config & 8192 && el._x._transaction?._lane && resolveTx(el._x._transaction._parent) !== resolveTx(l._parent)) {
			const h = resolveTx(el._x._transaction._parent);
			merge$1(resolveTx(l._parent), h);
			l.over = resolveTx(h);
			l._held = true;
			return false;
		} else if (!errored) {
			if (guessed && el._config & 8192) {
				covers.delete(el);
				if (el._x._revert) el._pendingValue = NOT_PENDING, el._x._revert = false;
			}
			el._config &= -8193;
		}
	} else if (errored) {
		if (errored !== true && (el._config & 256 || !(errored._statusFlags & 4) && el._flags & 4) && !el._x?._transaction?._lane) {
			queuePendingNode(el);
			return false;
		}
		el._flags |= REACTIVE_LANE_DIRTY;
	}
	list(el, l);
	return true;
}
/** A lane's end, two ways. `into === null`: the parent landed — the lane's
* values are the truth now: a guess lands the truth staged beneath it or
* reverts to the one it covered (`_value`, untouched by the guess); a
* derivation's latest value commits (its frame with it); what the screen
* showed and changes notifies. Otherwise the lane dissolves into `into`
* (the parent, on a correction): its values are void — what it showed stays
* the screen (`_value` takes it, so the parent's re-derivation compares
* against what is seen), a truth staged beneath a guess is the parent's to
* land, and the runs it held (showing the void guess) are dropped: the
* parent's re-derivation makes the runs that show. */
function dissolveLane(l, into, except) {
	const k = lanes.indexOf(l);
	if (k !== -1) lanes.splice(k, 1);
	unlink(l);
	const v = l._verdict;
	if (v !== null) {
		l._verdict = null;
		if (lanes.indexOf(v) !== -1) dissolveLane(v, null);
	}
	for (let i = 0; i < l._nodes.length; i++) {
		const n = l._nodes[i];
		const x = n._x;
		if (n === except || x._transaction !== l || n._flags & 64) continue;
		const effect = n._type;
		const guess = n._config & CONFIG_GUESS;
		const shown = n._value;
		const truth = guess ? underOf(n) : NOT_PENDING;
		n._config &= -10241;
		n._x._shown = n._x._revert = false;
		covers.delete(n);
		if (into === null) {
			x._transaction = null;
			if (guess) n._pendingValue = truth;
			commitPendingNode(n);
			if (!effect) {
				if (n._flags & 11 || n._statusFlags & 1) n._config |= CONFIG_INPUTS_PUBLISHED;
				if (!n._equals || !n._equals(shown, n._value)) insertSubs(n);
			}
			if (n._flags & 2048 && n._statusFlags & 2 && x._error.source === n) enqueueSub(n);
		} else if (guess || guessed && n._config & 4096 && n._pendingValue !== NOT_PENDING) {
			if (guess) n._pendingValue = truth;
			if (l._shown && guessed) marked$1.add(n);
			holdNode(n, into);
			insertSubs(n);
		} else {
			x._transaction = null;
			if (!effect) {
				if (!l._held && n._pendingValue !== NOT_PENDING) insertSubs(n);
				n._pendingValue = NOT_PENDING;
				n._config &= -2097153;
				if (n._statusFlags & 1) {
					x._inFlight = null;
					enqueueSub(n);
				}
			}
			if (l._shown) {
				const born = !effect && n._statusFlags & 4;
				commitPendingNode(n);
				if (!effect) {
					n._config |= CONFIG_INPUTS_PUBLISHED;
					if (born) enqueueSub(n);
				} else if (l._held && n._prevValue === void 0) enqueueSub(n);
			} else {
				if (x._pendingFirstChild !== null || x._pendingDisposal !== null) GlobalQueue._dispose(n, false, true);
				n._config &= -1048961;
			}
		}
	}
	if (into === null || l._shown && !l._held) releaseQueues(l);
	else l._queues[0].length = l._queues[1].length = 0;
}
/** Lanes. A lane's node is read by its reader's kind: an authoritative
* reader (`until`) sees the truth — staged beneath a guess, else committed
* — and is no lane's; an untracked read sees the lane's latest value (A17:
* "direct read shows optimistic"; A28); a children-forbidden reader sees
* the frame (A32). A render effect in the frame's seat reading a lane the
* seam found blocked, or a member whose own flight is up (held or not — the
* lane-membership ruling, 2026-10-05), sees the screen, re-derived at the
* reveal (#3460's stale reader) — or, the node a
* flight that has never shown (nothing to show), waits on it: its own frame
* holds (A15, #3334), not the lane's parent. Any other tracked reader is
* the lane's work from this read — a derivation; a leaf reading a lane that
* has shown, or one the seam has not judged yet (its run waits on the
* verdict: released if the lane shows, held if it blocks) — and sees the
* lane's latest. NOT_PENDING falls through: lane work's read of a pending
* member throws like any. A verdict reader entering a lane the seam has
* not judged reads ahead of it like a staging read: if the seam holds the
* lane, the pass re-derives on the screen (`entered`, #4284) — `latest()`
* beside the lane's nodes tears ahead of the hold however the reads are
* grouped into effects. */
/** #4788: the lanes whose guesses an action read imperatively (its body, a
* setter: `laneRead`, a store setter's draft), each with the question the
* reading action asks (`question`): a guess that action writes next derives
* from them (guesses.ts `optimisticWrite`); another action's reads are not
* its own. Kept while the lane read lives (guesses.ts `applyGuessesAt`). */
var readGuesses = [];
function laneRead(c, el) {
	const guess = el._config & CONFIG_GUESS;
	const l = txOf(el);
	const folded = c !== null && l.folded;
	if (folded) {
		const v = folded(c, el);
		if (v !== NOT_PENDING) return v;
	}
	if (c !== null && c._config & 131072) return GlobalQueue._truth(el);
	const status = el._statusFlags;
	if (!guess && status & 2) {
		if (c !== null && tracking && !(c._config & 16)) enterLane(l, c);
		return NOT_PENDING;
	}
	if (c === null) {
		if (guess && actionDepth && !(el._config & 4096)) readGuesses.push(l, question);
		return latestOf(el);
	}
	const pending = !guess && status & 1;
	if (!tracking || c._config & 16) {
		if (passLane === null || c._config & 16) return screenOf(el);
	} else if (c._type === 1) {
		const never = pending && !el._x._shown && !reasks(el);
		const p = passLane;
		if (isVerdict(p) && (never || p !== l)) setPassLane(null);
		if (passLane === null || !sameLane(passLane, l)) {
			if (never && l._shown) return NOT_PENDING;
			if (!guess && l._shown && isVerdict(l) && el._pendingValue !== NOT_PENDING && c._config & 256 && flushTransaction !== null && resolveTx(flushTransaction) === txOf(c)) return el._pendingValue;
			if (l._held || pending) {
				if (pending && c._config & CONFIG_MOUNT_AHEAD && c._statusFlags & 4) return NOT_PENDING;
				if (!(c._flags & REACTIVE_SCREEN_READ) && (l._held || !l._shown)) {
					c._flags |= 264192;
					l._reruns.push(c);
				}
				const v = screenOf(el);
				if (v === NOT_PENDING) throw new NotReadyError(null);
				return v;
			}
			if (c._config & 32768 && !isVerdict(l)) entered.push(c);
		}
	}
	enterLane(l, c);
	return pending && !(guessed && !(c._type > 1) && reasks(el)) && !(c._config & 8388608 && !c._type && el._x._shown) ? NOT_PENDING : latestOf(el);
}
/** A guess in `l` whose own truth is in flight (its refetch — authoritative:
* the landing supersedes, not the body's end). */
function guessFlights(l) {
	for (let i = 0; i < l._nodes.length; i++) {
		const n = l._nodes[i];
		if (n._config & 8192 && n._x._transaction === l && inFlight$1(n)) return true;
	}
	return false;
}
/** The seam's verdict on a lane. Blocked — its own flight is up — nothing
* moves: the screen keeps what it shows, the lane's runs wait. Unblocked,
* the lane shows: its values are the screen from now (`_shown`), the
* staging its passes made since the last reveal is promoted, their frames
* (children) apply, the stale readers re-derive (#3460), its runs go. */
function laneSeam(l, leaked) {
	if (leaked || blocked(l) || l.over && blocked(liveTx(l.over) || l)) {
		l._held = true;
		return;
	}
	l._held = false;
	l._shown = true;
	const p = resolveTx(l._parent), v = p._reruns.filter((r) => r._modified && r._x?._transaction === l);
	if (reruns(l)) revealing.push(p);
	else if (l._queues[0].length > v.length) l._queues[0].unshift(() => v.forEach((r) => r._modified = true));
	for (let i = 0; i < l._nodes.length; i++) {
		const n = l._nodes[i];
		if (n._notifiedAt === LEFT_SHOWN) insertSubs(n);
		const x = n._x;
		if (x._transaction !== l) continue;
		if (!n._type) {
			if (n._config & 8192) {
				if (covers.has(n)) reveal(n);
			} else if (n._pendingValue !== NOT_PENDING) {
				commitPendingNode(n);
				n._x._shown = true;
			}
		}
		if (x._pendingFirstChild !== null || x._pendingDisposal !== null) GlobalQueue._dispose(n, false, true);
		n._config &= -129;
	}
	releaseQueues(l);
}
/** The parent landed: its lanes end, nested first. (None is blocked: a
* blocked lane blocks its parent.) */
function endLanes(u) {
	if (guessed) for (const n of u._nodes) marked$1.delete(n);
	for (let k = lanes.length - 1; k >= 0; k--) {
		const l = lanes[k];
		if (resolveTx(l._parent) !== u) continue;
		endLanes(l);
		dissolveLane(l, null);
	}
}
/** A blocked lane blocks its parent (maintainer, 2026-10-01): the lane's
* pending work derives from the frame's write through the guess, so the
* frame is not complete without it (A15) — landing it would commit the write
* beside a derivation still showing the old one. A guess whose own flight is
* up likewise: the question was asked in this frame. So does a shown guess
* a correction re-homed into `t` (`marked`): still the screen's and the
* untracked reads' value (F-11, D-34), its flight — the action's `refresh()`
* after an outside re-ask corrected it — is the answer it waits for, as
* before the correction (D-7, D-35). With no render effect pending on that
* flight, `t` landed at the body's end: effects and untracked reads saw the
* re-ask's answer until the refresh landed, while rendered readers kept the
* guess (#4690). Not a lane's: guessed again there, its flight blocks the
* parent, not the lane (A17, `linkBlocked`). */
function lanesBlocked(t) {
	if (guessed && !t._lane && t._nodes.some((n) => marked$1.has(n) && inFlight$1(n))) return true;
	if (!t._lane) for (let i = 0; i < lanes.length; i++) {
		const l = lanes[i];
		if (l.waits !== void 0 && l.over !== void 0 && liveTx(l.over) === t && l.waits.some((n) => n._statusFlags & 1)) return true;
	}
	if (t._lane && t._parent._verdict === t && (t._opened && holdsOn(resolveTx(t._parent)) || heldMountUnder(null, t))) return true;
	if (!t._lane && r5Hook && r5Hook(null, t)) return true;
	return t._lane && linkBlocked(t) || nestedBlocked(t);
}
/** Mounts a probing pass opened and a hold holds (CONFIG_MOUNT_AHEAD,
* born held render effects): collected from the live transactions' node
* lists — each list scanned once past where it was last scanned, so a
* node is looked at once in its life — and pruned as they attach or go
* away. Almost always empty: a born-held mount is rare, and every check
* below is a walk of this list, never of the holds. */
var aheadMounts = [];
function collectMounts() {
	for (let k = 0; k < transactions.length; k++) {
		const t = transactions[k], nodes = t._nodes;
		for (let i = t.scanned ?? 0; i < nodes.length; i++) {
			const r = nodes[i];
			if (r._config & CONFIG_MOUNT_AHEAD) aheadMounts.push(r);
		}
		t.scanned = nodes.length;
	}
}
/** The hold `t` waits: an action open in its frame, or a flight it holds. */
function holdsOn(t) {
	return t._open !== 0 || t._nodes.some((n) => !n._type && n._statusFlags & 1 && !(n._flags & 64));
}
function shownBy(r) {
	for (let s = r._subs; s !== null; s = s._nextSub) if (s._sub._type === 1 && !hiddenHook?.(s._sub)) return 1;
}
/** A collected mount still held, uninitialized, on screen and waiting —
* on its own flight, an action open in its frame, or a flight its frame
* holds — under `o`, or under one of lane `l`'s nodes (by its owner
* chain). */
function heldMountUnder(o, l) {
	collectMounts();
	for (let i = aheadMounts.length - 1; i >= 0; i--) {
		const r = aheadMounts[i];
		if (!(r._statusFlags & 4) || !(r._config & 256) || r._flags & 64) {
			aheadMounts.splice(i, 1);
			continue;
		}
		const holds = holdsOn(resolveTx(r._x._transaction));
		if ((r._type ? hiddenHook?.(r) : !shownBy(r)) || !(r._statusFlags & 1 || holds) || l !== null && !holds && !r._x._pendingSources?.size && (l._links || [l]).some((u) => u._reruns.indexOf(r) !== -1)) continue;
		for (let p = r._parent; p !== null; p = p._parent) if (l !== null ? p._x?._transaction === l : p === o) return true;
	}
	return false;
}
/** F-2 (S-57): a pass this flush dirtied — it read the flush's staging —
* ran as a lane's (a derivation of a guess, or a `latest`-only asker in a
* verdict lane) and asked: its flight is the lane's, so the flush would
* have nothing of its own to wait for and would publish the write beside a
* stale derivation of it (F-1). The flush joins a frame instead and holds
* on the flight, revealing with the lane at its landing. */
function laneWait(el, l) {
	if (!globalQueue._running || l._parent._verdict === l) return;
	const t = flushTransaction;
	if (t !== null && resolveTx(l._parent) === t) return;
	const o = l.over && liveTx(l.over);
	if (o && o !== t) return;
	joinFuture(null);
	l.over = flushTransaction;
	(l.waits ??= []).push(el);
	const k = stagedReaders.indexOf(el);
	if (k !== -1) stagedReaders.splice(k, 1);
}
/** Parents whose lane revealed this seam with readers to re-derive there
* (`laneSeam`): the lane shows ahead of its parent (F-6), so the parent lands
* a round later — after those readers have shown the lane's answer — even
* when nothing else holds it (#4393). */
var revealing = [];
/** The lanes under `t` (its own; a link group's are each other's). */
function nestedBlocked(t) {
	if (revealing.indexOf(t) !== -1) return true;
	for (let i = 0; i < lanes.length; i++) {
		const l = lanes[i];
		if (resolveTx(l._parent) !== t) continue;
		if (blocked(l) || guessFlights(l)) return true;
	}
	return false;
}
/** A write landing on a lane's node (core.ts `setSignal`: a user's write, an
* async landing). On a guess it is its truth (A18 — an async guess's own
* landing), judged against the guess. On a derivation it is the lane's
* latest: its staging once the lane has shown (promoted at the next
* reveal), its slot before; the lane's members re-derive as its work. */
function laneWrite(el, v) {
	if (el._config & 8192) return guessWriteHook(el, v), v;
	const l = txOf(el);
	if (el._equals && el._equals(latestOf(el), v)) return v;
	el._pendingValue = v;
	if (el._fn !== void 0) el._time = clock;
	laneDirty(el, l);
	schedule();
	return v;
}
/** The lanes alive before this seam's guesses opened theirs (a prefix of
* `lanes`; nothing dissolves one between here and the seam loop): a lane
* born at the seam has no work to judge yet (its passes run next round) —
* it is neither shown nor blocked until it has. */
var judged = 0;
/** The guess layer's seam (guesses.ts `applyGuessesAt`), before its
* guesses open their lanes. */
function markJudged() {
	judged = lanes.length;
}
/** The effects that derive plainly from a landing this round that
* re-derives a stale reader (A15) reading it as committed: its held runs
* wait for the re-derivation (`land`), and these runs are that frame too —
* they wait with them (verdict.ts `attachWaits`; F-1, F-7, #4677). The walk
* stops at verdict readers: what derives from a display-ahead read shows
* now (F-6, D-25, #4398). Dropped at the end of the round's effect phase. */
var waiting = null;
/** A transaction lands: its lanes end, nested first (`endLanes`). */
function landing$1(u) {
	walk(u);
	endLanes(u);
}
/** Read before the lanes end: a lane's runs are its reveal's (F-6). */
function walk(u) {
	if (!u._reruns.some((r) => !r._type && r._flags & 2048) || !u._reruns.some((r) => (r._flags & 2048 || r._config & 32768) && (r._type || r._config & 256))) return;
	if (!waiting) waiting = /* @__PURE__ */ new Set(), globalQueue._queues[1].push(() => waiting = null);
	const q = u._nodes.filter((n) => !(n._config & CONFIG_VERDICT));
	for (let n; n = q.pop();) for (let s = n._subs; s; s = s._nextSub) {
		const c = s._sub;
		if (waiting.has(c) || c._config & 32768 || c._x?._transaction?._lane) continue;
		waiting.add(c);
		if (!c._type) q.push(c);
	}
}
/** `r`'s pass read a node a transaction holds (#4439). */
function readsHeld(r) {
	for (let d = r._deps; d; d = d._nextDep) if (d._dep._config & 256) return true;
	return false;
}
var laneSeams = (t) => {
	if (revealing.length) revealing.length = 0;
	for (const c of ahead.splice(0)) c._flags & 2048 && (c._flags ^= 2048, t?._reruns.splice(t._reruns.indexOf(c) >>> 0, 1));
	const leaked = [];
	if (t !== null) for (let i = 0; i < stagedReaders.length; i++) {
		const r = stagedReaders[i], l = r._x?._transaction || (r._flags & 16384 ? t : null);
		if (r._flags & 64 || (l?._lane ? isVerdict(l) && (r._config & 32768 ? !(r._flags & 524288) : !blocked(t)) || (l._links || [l]).some((u) => u.over && liveTx(u.over) == t) : l && !(r._flags & 524288 || (r._flags & 16384 || readsHeld(r)) && blocked(l) && !bornInto(r, l)))) continue;
		if (l?._lane && r._type) r._flags |= REACTIVE_LANE_DIRTY;
		else if (!l?._lane && r._flags & 524288) {
			if (r5Hook(r, t)) continue;
			if (t?._verdict && leaked.indexOf(t._verdict) === -1) leaked.push(t._verdict);
		}
		enqueueSub(r);
		if (l?._lane && leaked.indexOf(l) === -1) leaked.push(l);
	}
	for (let k = lanes.length - 1; k >= 0; k--) if (k < judged && lanes[k]._reguessed !== clock || isVerdict(lanes[k])) laneSeam(lanes[k], leaked.indexOf(lanes[k]) !== -1);
	for (let r; r = entered.pop();) if (r._x._transaction?._held) {
		r._flags &= -65537;
		enqueueSub(r);
	}
	if (r5Hook) r5Hook(null, null);
};
/** A15: lane work or a verdict reader was served `el`'s committed value
* (core.ts `frameRead`), so its pass does not wait on `el`'s flight: what
* `el`'s pending propagated onto it before the pass (its origins, `el`
* included) is not this pass's — the landing re-derives it (`reruns`).
* Kept, a pass that went pending on another source never woke when that
* source settled (#4397). Only a reader something made pending has anything
* to drop. What the drop retires is retired from the dependents that carried
* it through `c` too: the source's own landing walk stops at `c`, which no
* longer has it, and a render effect left marked would hold its transaction
* on a flight that has landed (D-11, F-2, #4576; a nested action's refresh). */
/** Each lane pass served a flight's committed value: that flight, and the
* pass (`_depGen`), so a later pass of the same node did not read it. Kept
* per node: a pass that runs another node's pass inside its own (a nested
* memo created or pulled mid-body) must still find its own record after the
* inner one recorded (#4927). */
var served = /* @__PURE__ */ new WeakMap();
var laneServed = (c, el, flight) => {
	if (el === null) {
		const s = served.get(c);
		if (s && s[1] === c._depGen && s[0]._statusFlags & 1) {
			if (flight) return true;
			throw s[0]._x._error;
		}
		return;
	}
	if (flight) {
		if (c._flags & 16384) return false;
		const u = el._x?._transaction || flushTransaction;
		if (u) staleReader(c, resolveTx(u));
		served.set(c, [el, c._depGen]);
		return true;
	}
	const from = el._x?._pendingSources;
	if (from && c._x?._pendingSources) {
		for (const s of from) if (removePendingSource(c, s)) settlePendingSource(c, s);
	}
};
/** This flush's verdict readers that read a flight ahead of the frame
* (#4661, the seam). */
var ahead = [];
/** Render effects that read a verdict and entered a lane before its seam (#4284). */
var entered = [];
installLaneHooks(laneRead, laneStage, laneWrite, laneSeams, landing$1, lanesBlocked, laneServed);
GlobalQueue._laneGuesses = (t) => {
	const out = [];
	for (let i = 0; i < lanes.length; i++) {
		const l = lanes[i];
		if (resolveTx(l._parent) !== t) continue;
		for (let j = 0; j < l._nodes.length; j++) if (l._nodes[j]._config & 8192 && l._nodes[j]._x._transaction === l) out.push(l._nodes[j]);
	}
	return out;
};
GlobalQueue._verdictLane = verdictLane;
GlobalQueue._update = (el) => {
	if (el._type === 3) {
		deleteFromHeap(el, dirtyQueue);
		el._modified = true;
		globalQueue.enqueue(2, el._run);
	} else if (el._flags & 32 && !(el._flags & 65536)) deferZombie(el);
	else if (laneStageHook && el._flags & 32 && laneFrameMember(el)) {
		deleteFromHeap(el, dirtyQueue);
		el._flags &= -65540;
	} else if (!(laneAdoptHook && el._x?._parked && laneAdoptHook(el, 1))) recompute(el);
};
/** The nearest non-zombie owner carries a lane's value or, an effect, is
* listed in a lane. */
function laneFrameMember(el) {
	let o = el._parent;
	while (o._flags & 32) o = o._parent;
	return (o._config & 10240) === 2048 || o._type && o._x?._transaction?._lane;
}
GlobalQueue._dispose = disposeChildren;
var PRIMITIVE_IN_FORBIDDEN_SCOPE_MESSAGE = "[PRIMITIVE_IN_FORBIDDEN_SCOPE] Cannot create reactive primitives inside createTrackedEffect or owner-backed onSettled";
var PRIMITIVE_IN_EFFECT_CALLBACK_MESSAGE = "[PRIMITIVE_IN_EFFECT_CALLBACK] Cannot create a memo, effect or root with no owner inside an effect callback. The effect phase runs with no ambient owner, so a computation created here belongs to nobody: it is never disposed and never held. Create it in the compute (a flow component owns its children), or parent it explicitly with runWithOwner.";
var PRIMITIVE_IN_REF_CALLBACK_MESSAGE = "[PRIMITIVE_IN_EFFECT_CALLBACK] Cannot create a memo, effect or root inside a ref callback. A ref callback runs like a render effect's callback; create it in the factory that returns the ref (the component body).";
/** Dev: a computed or root created ownerless in an effect callback is outside
* every owner and hold. `runWithOwner` there is deliberate and allowed. */
function assertNotInEffectCallback() {
	if (inEffectCallback && context === effectCallbackOwner && (effectCallbackEvent === ANY_EVENT || dispatchingEvent() === effectCallbackEvent)) {
		const message = context ? PRIMITIVE_IN_REF_CALLBACK_MESSAGE : PRIMITIVE_IN_EFFECT_CALLBACK_MESSAGE;
		emitDiagnostic({
			code: "PRIMITIVE_IN_EFFECT_CALLBACK",
			kind: "lifecycle",
			severity: "error",
			message
		});
		throw new Error(message);
	}
}
var REACTIVE_WRITE_IN_OWNED_SCOPE_SIGNAL_MESSAGE = "[REACTIVE_WRITE_IN_OWNED_SCOPE] Writing to reactive state inside an owned scope (component, computation) is not allowed. Move the write outside or set the `ownedWrite` option if this is intentional.";
var tracking = false;
var context = null;
var snapshotCaptureActive = false;
/** The lane at the root of the running chain of first passes, inherited by
* every first pass under it (#4166). */
var laneRoot;
var snapshotSources = null;
function ownerInSnapshotScope(owner) {
	while (owner) {
		if (owner._snapshotScope) return true;
		owner = owner._parent;
	}
	return false;
}
function setSnapshotCapture(active) {
	snapshotCaptureActive = active;
	if (active && !snapshotSources) snapshotSources = new NewSet();
}
/** Mark `owner` a snapshot scope: readers created under it serve each
* source's value from when hydration began and replay at
* `releaseSnapshotScope`. With `served`, `owner` is a hydrated computed and
* `served` its server answer: it becomes the node's snapshot if it has none. */
function markSnapshotScope(owner, served) {
	if (arguments.length < 2) owner._snapshotScope = true;
	else if (snapshotCaptureActive && owner._x?._snapshotValue === void 0) takeSnapshot(owner, served);
}
function releaseSnapshotScope(owner) {
	owner._snapshotScope = false;
	releaseSubtree(owner);
	schedule();
}
function releaseSubtree(owner) {
	let child = owner._firstChild;
	while (child) {
		if (child._snapshotScope) {
			child = child._nextSibling;
			continue;
		}
		if (child._fn) {
			const comp = child;
			comp._config &= -9;
			if (comp._flags & 256) {
				comp._flags &= -257;
				comp._flags |= 2;
				if (dirtyQueue._min > comp._height) dirtyQueue._min = comp._height;
				insertIntoHeap(comp, dirtyQueue);
			}
		}
		releaseSubtree(child);
		child = child._nextSibling;
	}
}
function clearSnapshots() {
	if (snapshotSources) {
		for (const source of snapshotSources) {
			const x = source._x;
			if (x != null) x._snapshotValue = void 0;
		}
		snapshotSources = null;
	}
	snapshotCaptureActive = false;
}
function recompute(el, create = false) {
	bumpNotifyEpoch();
	const isEffect = el._type;
	let released;
	let superseded = NOT_PENDING;
	const prevLane = passLane;
	const prevMount = laneRoot;
	const mount = laneStageHook && (laneRoot = create && (prevLane || prevMount));
	if (laneAdoptHook && !create && el._x) {
		const p = el._x._parked;
		if (p ? p !== el._x._inFlight && (el._x._parked = void 0, 1) : el._config & 2048 && !(el._flags & 65536)) laneAdoptHook(el, 2);
	}
	if (laneStageHook) {
		const cp = create ? creatorPass(context) : null;
		const cf = cp?._flags | 0;
		if (cf & 32768 || cp && (cp._config & CONFIG_MOUNT_AHEAD && cp._statusFlags & 4 || cp._type === 1 && cp._depsTail && hasDep(cp, (d) => d._config & 32768, cp._depsTail))) el._config |= CONFIG_MOUNT_AHEAD;
		setPassLane((el._flags & 65536 || (el._config & 10240) === 2048) && el._x?._transaction?._lane ? el._x._transaction : prevLane?._parent._verdict != prevLane && cf & 4 ? prevLane : null);
	}
	el._devWindows = 0;
	const replaced = el._config & CONFIG_STAGED_ERROR;
	let linked;
	if (!create) {
		deleteFromHeap(el, dirtyQueue);
		if (laneStageHook && !isEffect && (el._statusFlags & 1 || (el._config & 0x60000100) === 536871168)) el._config &= -32769;
		if (el._x !== null) {
			el._x._inFlight = null;
			releaseFlightTeardown(el);
		}
		if (el._config & 256) {
			const tx = txOf(el);
			if (tx._lane || el._config & 524288);
			else if (!(el._config & 8421376) || observeFlightHook && !(el._config & 1 << 23) && bornInto(el, tx)) joinPassTx(tx, freshHook?.(el, el._statusFlags & 4));
			else if (tx !== flushTransaction && !(el._statusFlags & 4 || el._config & 1048576)) {
				if ((superseded = el._pendingValue) !== NOT_PENDING) insertSubs(el);
				el._pendingValue = NOT_PENDING;
				el._config &= -257;
			}
		}
		if (isEffect === 3 || el._config & 128) {
			const prev = deferredReleases$1;
			deferReleases(released = []);
			disposeChildren(el);
			deferReleases(prev);
		} else if (el._firstChild !== null || el._disposal !== null) parkChildren(el);
		if (passHook) {
			linked = el._deps !== null;
			if (el._x !== null && (el._config & 2097152 || el._x._aheadError !== void 0)) passHook(el);
		}
		if (el._config & 2097152) {
			el._pendingValue = NOT_PENDING;
			el._config ^= CONFIG_STAGED_ERROR;
		}
		clearSignals(el);
	}
	const wasUninitialized = el._statusFlags & 4;
	const outgoingError = el._statusFlags & 2 && el._x?._error;
	const outgoingPendingSources = (el._statusFlags & 1) !== 0 && el._x?._pendingSources;
	const wasPendingSource = el._x?._pendingSources?.has(el);
	let stagedErr = false;
	let reask = (el._flags & 8192) !== 0 && !(el._x !== null && !el._x._reask && (el._statusFlags & 1 || el._pendingValue !== NOT_PENDING && !el._x._revert && !(el._flags & 1024)));
	const oldcontext = context;
	context = el;
	el._depsTail = null;
	el._depGen++;
	const releaseAfter = el._flags & REACTIVE_RELEASE_AFTER;
	el._flags = 4 | el._flags & 8224;
	el._time = clock;
	let value = el._pendingValue !== NOT_PENDING ? el._pendingValue : el._value;
	let oldHeight = el._height;
	let missedWake = false;
	let joined = false;
	let prevTracking = tracking;
	let prevStrictRead = false;
	let prevStrictPending = false;
	prevStrictRead = strictRead;
	prevStrictPending = strictPending;
	strictRead = strictPending = false;
	const prevCopy = enterCopy();
	tracking = true;
	clearThrownRead(el);
	try {
		{
			const prevInFlight = el._x?._inFlight;
			const fnResult = el._fn(value);
			const isAsyncResult = typeof fnResult === "object" && fnResult !== null;
			const selfRegistered = el._x?._inFlight !== prevInFlight;
			checkCaughtRead(el, selfRegistered ? el._x._inFlight : fnResult);
			value = selfRegistered || !isAsyncResult ? fnResult : handleAsync(el, fnResult);
			if (!selfRegistered && !isAsyncResult) {
				if (el._x !== null) {
					el._x._inFlight = null;
					if (holdWorkHook) el._config &= -536870913;
				}
				el._loading = false;
			}
		}
		if ((el._statusFlags !== 0 || el._x !== null) && !(laneServedHook && el._statusFlags & 1 && laneServedHook(el, null, true))) clearStatus(el, create);
	} catch (e) {
		const notReady = e instanceof NotReadyError;
		if (holdWorkHook && (!notReady || el._loading)) el._config &= -536870913;
		if (notReady && el._loading) parkLoadingWindow(el, e);
		else {
			if (notReady || !(stagedErr = stageError(el, e, true))) {
				if (notReady) ext(el)._blocked = true;
				notifyStatus(el, notReady ? 1 : 2, e);
				if (notReady && wasPendingSource && !el._x?._inFlight) settlePendingSource(el);
			}
			if ((notReady || stagedErr) && outgoingPendingSources) {
				for (const source of outgoingPendingSources) if (source !== el && !(el._x?._pendingSources?.has(source) && (source._statusFlags & 1 || retryReaches(el, source)))) settlePendingSource(el, source);
			}
		}
	} finally {
		tracking = prevTracking;
		if (laneStageHook) laneRoot = prevMount;
		strictRead = prevStrictRead;
		strictPending = prevStrictPending;
		exitCopy(prevCopy);
		missedWake = (el._flags & REACTIVE_MISSED_WAKE) !== 0;
		joined = !!(el._flags & (mount ? prevLane || isEffect || !(el._statusFlags & 1) ? 16512 : 0 : 128));
		if (observeFlightHook) el._config = el._config & 0x3fff7fff | el._flags & REACTIVE_PROBED | (el._flags & REACTIVE_WINDOW) << 9 | (el._flags & REACTIVE_AHEAD) << 11;
		el._flags = el._flags & 936032 | (create ? el._flags & 256 : 0);
		context = oldcontext;
		if (released) for (const node of released) releaseIfSettledUnobserved(node);
		if (linked && !reask && el._statusFlags & 1) reask = !!passHook(el, 1);
		if (el._x !== null) el._x._reask = reask && (el._statusFlags & 1) !== 0;
	}
	if (el._flags & 64) {
		clearDeps(el);
		clearInFlight(el);
		if (laneStageHook) setPassLane(prevLane);
		return;
	}
	let lane = !laneStageHook ? null : passLane;
	const errored = !!el._x?._error || stagedErr;
	if (laneStageHook && lane !== null) {
		if (laneStageHook(el, lane, create, errored)) setPassLane(lane);
		else lane = null;
	}
	if (!errored) {
		{
			let fanIn = 0;
			for (let d = el._deps; d !== null; d = d._nextDep) {
				fanIn++;
				if (d === el._depsTail) break;
			}
			if (fanIn >= 2e3) noteFanIn(el, fanIn);
		}
		const unstaged = el._pendingValue === NOT_PENDING;
		const compareValue = !unstaged ? el._pendingValue : el._value;
		const tx = flushTransaction ?? passTx;
		const valueChanged = unstaged && wasUninitialized && !isEffect || !!el._x?._shownError || !!(outgoingError && tx) || !!replaced || lane !== null && el._parent?._config & 256 || !isSame(el, compareValue, value);
		if (isEffect && valueChanged && !(el._flags & REACTIVE_SCREEN_READ && !el._modified && Object.is(el._prevValue, value)) && unstaged) {
			el._modified = !el._x?._error;
			if (!create) globalQueue.enqueue(isEffect, el._boundRunEffect ??= GlobalQueue._runEffect.bind(null, el), lane);
		}
		if (laneOutcomeHook && !create && lane === null && el._config & 8192 && laneOutcomeHook(el, value, errored));
		else if (errored);
		else if (valueChanged) {
			if (lane !== null) {
				if (isEffect && el._pendingValue === NOT_PENDING) el._value = value;
				else el._pendingValue = value;
				if (create && !isEffect) el._statusFlags |= 4;
			} else if (create ? !(tx !== null && (joined || creatorPass(oldcontext)?._flags & 128)) : isEffect && el._pendingValue === NOT_PENDING) el._value = value;
			else {
				el._pendingValue = value;
				if (outgoingError) el._x._shownError = outgoingError;
				if (create) {
					holdNode(el, tx);
					el._statusFlags |= 4;
					freshHook?.(el, !mount && flushTransaction);
				}
			}
			if (el._subs !== null) lane !== null ? laneDirty(el, lane) : insertSubs(el);
		} else if (el._height != oldHeight) for (let s = el._subs; s !== null; s = s._nextSub) insertIntoHeapHeight(s._sub, dirtyQueue);
		if (!valueChanged && !el._x?._error) {
			if (outgoingError) settleErroredDependents(el, outgoingError);
			if (outgoingPendingSources) {
				for (const source of outgoingPendingSources) if (source !== el) settlePendingSource(el, source);
			}
		}
		if (wasPendingSource && !(el._statusFlags & 5)) settlePendingSource(el);
	}
	if (create && lane === null && joined && el._statusFlags & 1) {
		const t = flushTransaction ?? passTx;
		t && !t._lane && (isEffect && freshHook?.(el) === 2 || holdNode(el, t));
	}
	if (!el._x?._error && (lane !== null || el._pendingValue === NOT_PENDING) && !(isEffect && el._modified)) {
		if (create || isEffect === 3) trimStaleDeps(el);
		else heldTrim(el);
	}
	if (el._pendingValue !== NOT_PENDING || el._x !== null && (el._x._pendingFirstChild !== null || el._x._pendingDisposal !== null) || (el._statusFlags & 5) !== 0 && (!create || (el._statusFlags & 1) !== 0)) {
		el._config |= 128;
		if (lane === null) queuePendingNode(el);
	}
	if (laneStageHook) setPassLane(prevLane);
	if (missedWake) {
		enqueueSub(el);
		schedule();
	}
	if (keepReadersHook && superseded !== NOT_PENDING && Object.is(value, superseded)) keepReadersHook(el);
	if (releaseAfter) releaseIfSettledUnobserved(el);
}
function updateIfNecessary(el) {
	if (el._flags & 68) return;
	if (el._flags & 1) for (let d = el._deps; d; d = d._nextDep) {
		const dep = d._dep;
		if (dep._fn) updateIfNecessary(dep);
		if (el._flags & 2) break;
	}
	if (el._flags & 2 || el._x?._error && el._time < clock && !el._x?._inFlight) recompute(el);
	el._flags = el._flags & 937336;
}
function computed(fn, options) {
	const transparent = options?.transparent ?? false;
	const loading = options !== null && typeof options === "object" && "loadingValue" in options;
	const self = {
		id: inheritId(options, transparent, context),
		_config: (transparent ? 4 : 0) | (options?.ownedWrite ? CONFIG_OWNED_WRITE : 0) | (!context || options?.lazy ? 32 : 0) | (options?.sync ? CONFIG_SYNC : 0) | (options?._noSnapshot ? CONFIG_NO_SNAPSHOT : 0) | (options?._plumbing ? CONFIG_PLUMBING : 0) | (options?._extraConfig ?? 0) | (snapshotCaptureActive && ownerInSnapshotScope(context) ? 8 : 0),
		_equals: options?.equals ?? isEqual,
		_disposal: null,
		_context: context?._context ?? defaultContext,
		_childCount: 0,
		_fn: fn,
		_value: loading ? options.loadingValue : void 0,
		_height: 0,
		_nextHeap: void 0,
		_prevHeap: null,
		_deps: null,
		_depsTail: null,
		_depGen: 0,
		_subs: null,
		_subsTail: null,
		_parent: context,
		_nextSibling: null,
		_prevSibling: null,
		_firstChild: null,
		_flags: options?.lazy ? REACTIVE_LAZY : REACTIVE_NONE,
		_statusFlags: loading ? 0 : 4,
		_time: clock,
		_pendingValue: NOT_PENDING,
		_notifiedAt: -1,
		_loading: loading,
		_x: null,
		_name: options?._plumbing ? void 0 : options?.name ?? "computed",
		_loc: options?.loc,
		_devWindows: 0
	};
	if (options?.unobserved) ext(self)._unobserved = options.unobserved;
	if (options?._supersedes) self._config |= CONFIG_SUPERSEDES;
	setupComputedNode(self, options);
	return self;
}
/** Lazily allocate the cold extension. Hot paths read `el._x?._field` behind
* `_config` bits; never call `ext()` just to store a default. */
function ext(el) {
	return el._x ??= {
		_inFlight: null,
		_flightTeardown: null,
		_error: void 0,
		_blocked: void 0,
		_pendingSources: void 0,
		_unobserved: void 0,
		_snapshotValue: void 0,
		_pendingFirstChild: null,
		_pendingDisposal: null,
		_transaction: null,
		_reask: false,
		_flushed: NOT_PENDING,
		_flushedAt: -1,
		_q: 0,
		_shown: false,
		_marks: 0,
		_shownError: null
	};
}
/** A tracked read of a held node joins the flush to its hold (D-1), unless the
* reader is a render effect: the frame reads the committed value outside its
* hold's flush (D-25, `frameRead`). A node born held has no committed value,
* so every reader joins. Under a boundary that has not shown content, a first
* pass is the boundary's (F-4, #3540). */
/** The pass whose plain read made this flush adopt a hold: a window it then
* opens can give the hold back (#4777). */
var adopter = null;
function joinPass(c, el) {
	if (observeFlightHook && !flushTransaction) adopter = c, adopted.length = 0;
	c._flags |= 128;
	if (el._statusFlags & 4 || c._type !== 1) joinPassTx(txOf(el), !c._type && c._statusFlags & 4 || freshHook?.(c));
}
/** `joinPass` into hold `t` (a folded guess, D-34); never a render effect. */
function joinPassAt(c, t) {
	c._flags |= 128;
	joinPassTx(t, !c._type && c._statusFlags & 4 || freshHook?.(c));
}
/** A frame reader of a node another hold holds is served the committed value,
* publishes mainline and re-derives at that landing (D-25). Not one born
* into that hold (#4010), nor a flight whose inputs already show: that would
* tear (F-1, #3305). Lane work is a frame reader too: a lane sees the screen
* plus its own guesses (F-6). */
function frameRead(c, el) {
	const verdict = observeFlightHook && c._config & 32768;
	const lane = laneStageHook && passLane !== null;
	if (laneStageHook && c._config & CONFIG_MOUNT_AHEAD && c._statusFlags & 4 && (!lane || el._statusFlags & 1)) {
		joinPass(c, el);
		return false;
	}
	if (!(verdict && holdStagingHook(c, el)) && !((!lane || c._statusFlags & 4 && el._statusFlags & 1) && !verdict && (!(c._config & 1 << 23) || el._config & 1024))) {
		const t = txOf(el);
		if (lane && passLane.over && resolveTx(passLane.over) === t && !verdict) return false;
		if (!(!lane && t === flushTransaction && !verdict || bornInto(c, t))) {
			staleReader(c, t);
			if (lane || verdict) laneServedHook(c, el);
			return true;
		}
	}
	joinPass(c, el);
	return false;
}
/** Born into `t`: held and never committed, or a member of a frame its held
* pass built. It reads `t`'s values in any flush and keeps staging (#4010). */
function bornInto(c, t) {
	return (c._statusFlags & 4 || c._config & 1048576) && c._config & 256 && txOf(c) === t;
}
/** With `tail`, this pass's reads only. */
function hasDep(c, f, tail) {
	for (let d = c._deps; d !== null; d = d === tail ? null : d._nextDep) if (f(d._dep)) return 1;
}
/** A staging a verdict pass reads for the first time is content it opens,
* not a value it keeps (D-25, S-46, #4806). */
var fresh;
function readsFresh(c, el) {
	return el._pendingValue !== NOT_PENDING && c._config & 32768 && !hasDep(c, (d) => d === el);
}
/** The computed a creation under `owner` belongs to, or null. */
function creatorPass(owner) {
	return owner !== null && owner._root ? owner._parentComputed : owner;
}
/** Whether the passes running around `p` read the future or a staging: a pass
* they created has no screen (#4341). */
function creatorReads(p, born) {
	return (p = creatorPass(p._parent))?._flags & 4 ? creatorReads(p, born | p._flags) : born & 16512;
}
/** Park the previous pass's children and disposal list until this node's
* commit replaces them. */
function parkChildren(el) {
	markDisposal(el);
	const x = ext(el);
	x._pendingDisposal = el._disposal;
	x._pendingFirstChild = el._firstChild;
	el._disposal = null;
	el._firstChild = null;
	el._childCount = 0;
}
/** One literal with every effect field, so V8 sees the full shape at construction. */
function createEffectNode(fn, effectFn, errorFn, type, options) {
	const transparent = options?.transparent ?? false;
	const self = {
		id: inheritId(options, transparent, context),
		_config: type << 23 | (transparent ? 4 : 0) | (options?.ownedWrite ? CONFIG_OWNED_WRITE : 0) | (options?.sync ? CONFIG_SYNC : 0) | (options?._extraConfig ?? 0) | (snapshotCaptureActive && ownerInSnapshotScope(context) ? 8 : 0),
		_equals: false,
		_disposal: null,
		_context: context?._context ?? defaultContext,
		_childCount: 0,
		_fn: fn,
		_value: void 0,
		_height: 0,
		_nextHeap: void 0,
		_prevHeap: null,
		_deps: null,
		_depsTail: null,
		_depGen: 0,
		_subs: null,
		_subsTail: null,
		_parent: context,
		_nextSibling: null,
		_prevSibling: null,
		_firstChild: null,
		_flags: REACTIVE_LAZY,
		_statusFlags: 4,
		_time: clock,
		_pendingValue: NOT_PENDING,
		_notifiedAt: -1,
		_loading: false,
		_modified: false,
		_prevValue: void 0,
		_effectFn: effectFn,
		_errorFn: errorFn,
		_cleanup: void 0,
		_type: type,
		_x: null,
		_name: options?.name ?? "effect",
		_loc: options?.loc,
		_devWindows: 0
	};
	if (options?.unobserved) ext(self)._unobserved = options.unobserved;
	if (options?._wide) self._config |= CONFIG_WIDE;
	setupComputedNode(self, lazyOptions);
	return self;
}
/** The shared effect status notifier, installed by effect.ts. */
var effectStatusNotify = null;
function setEffectStatusNotify(fn) {
	effectStatusNotify = fn;
}
/** Effect nodes get the shared notifier; presence also marks a display consumer. */
function statusNotifierOf(el) {
	return el._type ? effectStatusNotify : null;
}
var lazyOptions = { lazy: true };
function setupComputedNode(self, options) {
	self._prevHeap = self;
	const parent = context?._root ? context._parentComputed : context;
	if (context && context._config & 16) {
		emitDiagnostic({
			code: "PRIMITIVE_IN_FORBIDDEN_SCOPE",
			kind: "lifecycle",
			severity: "error",
			message: PRIMITIVE_IN_FORBIDDEN_SCOPE_MESSAGE,
			ownerId: context.id,
			ownerName: context._name
		});
		throw new Error(PRIMITIVE_IN_FORBIDDEN_SCOPE_MESSAGE);
	}
	assertNotInEffectCallback();
	if (context) linkChild(context, self);
	DEV$1.hooks.onOwner?.(self);
	if (parent) self._height = parent._height + 1;
	wireExternalSourceHook?.(self);
	!options?.lazy && recompute(self, true);
	if (snapshotCaptureActive && !options?.lazy) {
		if (!(self._statusFlags & 1) && !(self._config & CONFIG_NO_SNAPSHOT)) takeSnapshot(self, self._value);
	}
}
function signal(v, options) {
	const s = {
		_equals: options?.equals ?? isEqual,
		_config: (options?.ownedWrite ? CONFIG_OWNED_WRITE : 0) | (options?._noSnapshot ? CONFIG_NO_SNAPSHOT : 0),
		_value: v,
		_subs: null,
		_subsTail: null,
		_time: clock,
		_pendingValue: NOT_PENDING,
		_notifiedAt: -1,
		_x: null,
		_name: options?.name ?? "signal",
		_loc: options?.loc,
		_owner: null
	};
	s._internal = false;
	if (options?.unobserved) ext(s)._unobserved = options.unobserved;
	if (snapshotCaptureActive && !(s._config & CONFIG_NO_SNAPSHOT)) takeSnapshot(s, v);
	return s;
}
function isEqual(a, b) {
	return a === b;
}
/** A store slot node in one literal: target and key as back-refs, the wrap
* cache (`px`/`pxv`) and accessor verdict pre-shaped. No options, no `_x`,
* no expandos. Observe adds label and location slots. */
function slotSignal(v, equals, host, key, acc) {
	const s = {
		_equals: equals,
		_config: 4097,
		_value: v,
		_subs: null,
		_subsTail: null,
		_time: clock,
		_pendingValue: NOT_PENDING,
		_notifiedAt: -1,
		_x: null,
		_host: host,
		_key: key,
		acc,
		px: void 0,
		pxv: void 0,
		_name: "signal",
		_loc: void 0,
		_owner: null
	};
	s._internal = false;
	return s;
}
/** Dev: when set to a component name, a reactive read outside a nested
* tracking scope warns. Managed by `untrack(fn, strictReadLabel)`. */
/** The verdict windows' read, set while a window is open. */
var verdict = null;
var strictRead = false;
/** Dev: the label a plain `untrack` keeps from its strict scope, so a pending
* read of a memo the same body created throws `PENDING_ASYNC_UNTRACKED_READ`
* (it would loop). A memo created outside is a sanctioned read (D-23). */
var strictPending = false;
var untrackDepth = 0;
/** Dev: > 0 while user code that is imperative by construction runs (effect
* callback, action slice), so the post-await check does not blame the caller. */
var callbackDepth = 0;
function enterCallback() {
	callbackDepth++;
}
function exitCallback() {
	callbackDepth--;
}
/** Dev: > 0 while teardown runs cleanups: their writes are imperative too, so
* the owned-scope guard stands down (#4165). No try/finally here (prod), so
* dev.ts resets it on the next microtask. */
var disposalDepth = 0;
function enterDisposal() {
	disposalDepth++;
}
function exitDisposal() {
	disposalDepth--;
}
function resetDisposalDepth() {
	disposalDepth = 0;
}
/** Dev: the event current when the strict-read window opened, or `ANY_EVENT`.
* A handler dispatched synchronously from an effect callback is a snapshot,
* so a read under a different event is outside the window (#4235). Read
* once per queue: the getter is costly under jsdom. */
var strictReadEvent;
var dispatchingEvent = () => globalThis.event ?? null;
function setStrictRead(v, event = ANY_EVENT) {
	const prev = strictRead;
	strictRead = v;
	strictReadEvent = event;
	return prev;
}
function strictReadActive() {
	return !!strictRead && (strictReadEvent === ANY_EVENT || dispatchingEvent() === strictReadEvent);
}
/**
* Runs `fn` outside of any reactive tracking — reads inside `fn` will not
* subscribe the current scope. Returns whatever `fn` returns.
*
* Use `untrack` inside a memo or effect when you need to read a signal once
* without making the surrounding computation depend on its future changes.
*
* In a component body, `untrack` marks a read as a deliberate one-time
* snapshot and silences `STRICT_READ_UNTRACKED`. Use it only when the value
* must never update and is never downstream of async: an async-derived value
* can still be pending (the read throws) or mid-transition (the snapshot is
* the old committed value). When it should follow its source, move the read
* to where the value is used (JSX, a memo, an effect's compute, the event
* handler, or an accessor passed to the hook that needs it) instead.
*
* `untrack` stops dependency tracking, not async settlement. Reading an
* uninitialized async source still suspends the owning computation; it runs
* again when that source first resolves. Afterward, the untracked read is a
* snapshot and does not subscribe the computation to later changes.
*
* If the first read must return immediately, give the async source a
* `loadingValue` before reading it with `untrack`. `isPending` and `latest`
* inspect updates to an existing value; neither supplies a missing initial
* value.
*
* Pass a `strictReadLabel` string to enable a dev-mode warning: any reactive
* read inside `fn` that isn't inside a nested tracking scope will log a
* warning naming the label.
*
* @example
* ```ts
* createEffect(
*   () => trigger(),                 // tracks `trigger` only
*   () => {
*     const snapshot = untrack(() => state); // read once, untracked
*     log(snapshot);
*   }
* );
*
* const color = createMemo<string>(() => fetchColor(), { loadingValue: "gray" });
* const initialColor = untrack(color); // "gray" while the fetch is unresolved
* ```
*/
function untrack(fn, strictReadLabel) {
	const prevTracking = tracking;
	const prevStrictRead = strictRead;
	const prevStrictReadEvent = strictReadEvent;
	const prevStrictPending = strictPending;
	tracking = false;
	if (strictReadLabel === void 0) {
		if (strictReadActive()) strictPending = strictRead;
	} else strictPending = false;
	strictRead = strictReadLabel || false;
	strictReadEvent = ANY_EVENT;
	untrackDepth++;
	try {
		if (externalUntrackHook) return externalUntrackHook(fn);
		return fn();
	} finally {
		tracking = prevTracking;
		strictRead = prevStrictRead;
		strictReadEvent = prevStrictReadEvent;
		strictPending = prevStrictPending;
		untrackDepth--;
	}
}
/** > 0 while `runRefCallback` runs: a ref born into a held node's hold may
* read its staging (#4767, F-7). */
var refCallbackDepth = 0;
/** A write, refresh, action call or `onFlush` here is an effect callback's
* imperative work, not a computation's. */
function inRefCallback() {
	return refCallbackDepth > 0 || inEffectCallback && context !== null && context === effectCallbackOwner;
}
/** Runs a compiled `ref()` callback untracked in the creating pass's context
* (#4761); in dev, creating a primitive there is PRIMITIVE_IN_EFFECT_CALLBACK.
*
* @internal */
function runRefCallback(fn) {
	refCallbackDepth++;
	try {
		{
			const prev = inEffectCallback, prevEvent = effectCallbackEvent, prevOwner = effectCallbackOwner;
			setEffectCallback(true, ANY_EVENT, context);
			try {
				untrack(fn, false);
			} finally {
				setEffectCallback(prev, prevEvent, prevOwner);
			}
		}
	} finally {
		refCallbackDepth--;
	}
}
function prepareComputed(comp, refresh) {
	if (comp._flags & REACTIVE_LAZY) {
		comp._flags &= -513;
		recompute(comp, true);
	} else if (comp._flags & 64) {
		if (comp._config & 32) {
			const parent = comp._parent;
			if (parent !== null) {
				if (parent._flags & 64) {
					comp._config &= -33;
					return;
				}
				if (!(comp._flags & 32)) linkChild(parent, comp);
			}
			recompute(comp, true);
		}
	}
}
/** Does reader `c` see a staged node's committed value? Read's fast block
* carries the same test inline. An untracked read and a frame-only reader
* (createTrackedEffect / onSettled, D-29) see the committed frame. */
function readerSeesCommitted(el, c) {
	return !c || el._pendingValue === NOT_PENDING || c._config & 16;
}
/** Set when a node is staged outside a flush, cleared when a flush begins:
* one module boolean keeps the F-10 arm free inside a flush. */
var unflushedStaged = false;
function markUnflushedStaged() {
	unflushedStaged = true;
}
/** A write is visible from the flush that carries it (F-10): outside a flush
* a staged node serves its committed value. Promoted writes are exempt. */
function unflushedValue(el) {
	if (globalQueue._running || el._pendingValue === NOT_PENDING || el._config & 4194304) return NOT_PENDING;
	if (el._config & 256) return el._x._flushedAt === clock ? el._x._flushed : NOT_PENDING;
	return el._value;
}
/** The value a signal had when this tick began writing it (F-10). */
function tickBase(el) {
	return el._config & 256 && el._x?._flushedAt === clock ? el._x._flushed : el._value;
}
/** A held node rewritten outside a flush keeps the last flushed staging until
* the flush that carries the rewrite (F-10); the clock stamps the stash. */
function stashFlushed(el) {
	const x = el._x;
	if (x._flushedAt !== clock) {
		if (revertHook) heldRewrites.push(el);
		x._flushed = el._pendingValue;
		x._flushedAt = clock;
		unflushedStaged = true;
	}
}
var promotedWrites = [];
/** A derivation served the committed value because of an unflushed write runs
* again in the flush that carries it: it linked after the write walked (F-10, #3337). */
function markLateLinker(c) {
	c._flags |= REACTIVE_MISSED_WAKE;
	return true;
}
function resyncUnflushedCompanions() {
	unflushedStaged = false;
	if (promotedWrites.length !== 0) {
		for (const el of promotedWrites) el._config &= -4194305;
		promotedWrites.length = 0;
	}
}
function pullComputed(owner, c) {
	if (owner._height >= dirtyQueue._min || owner._flags & 1) {
		markNode(c);
		markHeap(dirtyQueue);
		updateIfNecessary(owner);
	} else if (c._config & 65536) updateIfNecessary(owner);
	const height = owner._height;
	if (owner._parent === c) owner._flags |= REACTIVE_OWNER_READS;
	else if (height >= c._height) liftOwned(c, c._height = height + 1);
}
/** Dev: every read's diagnostics. `nodeValue`'s first landing serves a store
* leaf without `read`, so it calls this too. */
function devRead(el) {
	DEV$1.hooks.onRead?.(el);
	if (!tracking) checkForeignRead();
	if (asyncTailFlights !== 0 && !tracking && untrackDepth === 0) checkPostAwaitRead(el, el, void 0, el._name, (el._statusFlags & 5) === 5);
}
/** A first answer staged this flush and re-asked in it (D-22, F-9): a memo
* with no value derives from that answer once, as a flush of the answer
* alone would have let it, then waits on the re-ask. One served pass a
* flush (`_served`), or a pass that throws anyway re-runs without end. Not a
* render effect, lane work, a verdict lane's pass (D-25) or a held node. */
function servesStaged(c, el, owner) {
	return passLane === null && c._statusFlags & owner._statusFlags & 4 && el._pendingValue !== NOT_PENDING && !(el._config & 2097408) && !c._type && (c._flags & 4096 || c._pendingValue === NOT_PENDING && c._x?._served !== clock && (!(c._statusFlags & 1) || c._x?._pendingSources?.delete(owner._x._error.source)) && (ext(c)._served = clock, c._flags |= 4096));
}
/** @internal Compiler output (`@solidjs/web`): truthy while the running pass is
* a stale reader of an open hold (D-9). A grouped stateful prop binding then
* skips an unchanged write, so a sibling's re-run does not put the committed
* value back over the field (#4872). */
function heldRead() {
	return context._flags & REACTIVE_FRAME_READ;
}
function read(el) {
	devRead(el);
	let c = context;
	if (c?._root) c = c._parentComputed;
	if (verdict !== null) try {
		return verdict(el, c);
	} catch (e) {
		noteThrownRead(el, e);
		throw e;
	}
	if (typeof el._fn === "function") prepareComputed(el);
	if (!el._fn && el._x?._snapshotValue === void 0 && !snapshotCaptureActive && (!unflushedStaged || el._pendingValue === NOT_PENDING) && !(el._config & 2048) && !strictRead) {
		if (c) {
			if (laneStageHook) fresh = tracking && readsFresh(c, el);
			if (tracking) link(el, c);
			if (el._config & 256 && !(c._config & 16)) {
				if (frameRead(c, el)) return el._value;
			}
		}
		if (!c || el._pendingValue === NOT_PENDING || c._config & 16) return el._value;
		if (el._pendingValue === el._value && Object.is(el._pendingValue, el._value) || (observeFlightHook && c._config & 32768 || laneStageHook && passLane?.folded) && stagedScreen(c, el)) return el._value;
		stagedRead(c);
		return el._pendingValue;
	}
	if (el._statusFlags & 1 && (strictReadActive() && strictRead || strictPending && el._parent === context)) throwPendingUntrackedRead(strictReadActive() && strictRead || strictPending, {
		ownerId: c?.id,
		ownerName: c?._name,
		nodeName: el?._name
	});
	let committed = false;
	let reread;
	if (c) {
		if (laneStageHook) fresh = tracking && readsFresh(c, el);
		if (tracking) {
			reread = link(el, c);
			if (el._fn) {
				pullComputed(el, c);
				if (observeFlightHook && (c._statusFlags & 4 ? c._config & 256 || flushTransaction : c._config & 1048576)) {
					if (c._type === 1 && el._config & 32768 && !(el._statusFlags & 5)) c._flags |= REACTIVE_AHEAD;
					if ((el._config & 0x60808000) === 32768 && !(c._config & 536870912)) {
						const t = resolveTx(c._config & 256 ? txOf(c) : flushTransaction), x = ext(el);
						if (x._readIn !== t) {
							x._readIn = t;
							recompute(el);
						}
					}
				}
				if (observeFlightHook && !c._type) c._flags |= el._config & CONFIG_VERDICT & (el._statusFlags & 1 && (c._config & 128 || c._statusFlags & 4) ? c._config : -1);
			}
		}
		if (el._config & 256 && !(el._config & 2048) && !(c._config & 16)) {
			if (el._statusFlags & 4) joinPass(c, el);
			else committed = frameRead(c, el);
		}
	}
	if (laneReadHook && el._config & 2048) {
		const v = laneReadHook(c, el);
		if (v !== NOT_PENDING) return v;
	}
	if (strictRead && strictReadActive()) warnStrictReadUntracked(strictRead, {
		ownerId: c?.id,
		ownerName: c?._name,
		nodeName: el?._name
	});
	if (snapshotCaptureActive && c && c._config & 8) {
		const sv = el._x?._snapshotValue;
		if (sv !== void 0 && !(el._statusFlags & 2)) {
			const snapshot = sv === NO_SNAPSHOT ? void 0 : sv;
			if ((el._pendingValue !== NOT_PENDING ? el._pendingValue : el._value) !== snapshot) c._flags |= 256;
			return snapshot;
		}
	}
	if (laneStageHook && el._statusFlags & 1 && !committed && !(el._config & 2048) && !(el._statusFlags & 4)) {
		if (c !== null && c._config & 32768 && !(c._config & CONFIG_MOUNT_AHEAD && c._statusFlags & 4)) committed = observeFlightHook(c, el);
		else if (passLane !== null && (!(c?._statusFlags & 4) || bornOfLaneRerun(c))) committed = laneServedHook(c, el, true);
	}
	if (el._statusFlags & 1 && !committed) {
		if (c) {
			if (c._config & 16) reportDiagnostic(emitDiagnostic({
				code: "PENDING_ASYNC_FORBIDDEN_SCOPE",
				kind: "async",
				severity: "warn",
				message: "[PENDING_ASYNC_FORBIDDEN_SCOPE] Reading a pending async value inside createTrackedEffect or onSettled serves the committed value (and throws while uninitialized). Use createEffect instead which supports async-aware reactivity.",
				ownerId: c.id,
				ownerName: c._name,
				nodeName: el?._name
			}, c));
			if (!(c._config & 16 || refCallbackDepth && !tracking) || el._statusFlags & 4) {
				if (observeFlightHook && servesStaged(c, el, el)) return el._pendingValue;
				if (!tracking && el !== c) link(el, c);
				noteThrownRead(el, el._x?._error);
				throw el._x?._error;
			}
		} else if (el._statusFlags & 4) throw el._x?._error;
	}
	if (el._fn && el._statusFlags & 2) {
		if (reread && el._time < clock && !(el._flags & 32)) {
			recompute(el);
			return read(el);
		}
		if (!committed && el._config & 2097152) serve(el, c);
		noteThrownRead(el, el._x?._error);
		throw el._x?._error;
	}
	if (committed || !c) throwShown(el);
	const value = serve(el, committed ? null : c);
	if (!c && typeof el._fn === "function" && el._config & 32 && !(el._statusFlags & 1) && !el._subs) {
		dormantNodes.add(el);
		schedule();
	}
	return value;
}
/** A first pass a guess lane's re-run creates stands where the memo it
* replaces stood, so lane work's read of a parent's flight is the screen's
* for it too (#4824). A boundary's structure (F-7, #3835) and a mount a
* display-ahead read opens (S-58, D-25) still see the flight. */
function bornOfLaneRerun(c) {
	const p = c._parent;
	return passLane._parent?._verdict !== passLane && p?._fn && !(p._statusFlags & 4 | p._config & 8388608);
}
/** A reader served the screen reads a shown error until its replacement
* commits (D-41). */
function throwShown(el) {
	if (el._x?._shownError) {
		noteThrownRead(el, el._x._shownError);
		throw el._x._shownError;
	}
}
/** The value reader `c` (null: untracked) is served from `el`; read's fast
* block keeps its trivial ternary for speed. */
function serve(el, c) {
	if (el._pendingValue !== NOT_PENDING && el._statusFlags & 4 && (!c || c._config & 16)) {
		if (refCallbackDepth > 0) {
			const pass = creatorPass(context);
			if (pass && el._config & 256 && bornInto(pass, txOf(el))) return el._pendingValue;
		}
		{
			const e = new NotReadyError(null);
			noteThrownRead(el, e);
			throw e;
		}
	}
	const u = c && unflushedStaged ? unflushedValue(el) : NOT_PENDING;
	if (u !== NOT_PENDING) {
		markLateLinker(c);
		return u;
	}
	if (readerSeesCommitted(el, c) || observeFlightHook && c._config & 32768 && !(el._statusFlags & 4) && stagedScreen(c, el) && !throwShown(el)) return el._value;
	if (!strictRead || el._fn || el._pendingValue !== el._value || !Object.is(el._pendingValue, el._value)) stagedRead(c, el);
	if (el._config & 2097152) {
		noteThrownRead(el, el._pendingValue);
		throw el._pendingValue;
	}
	return el._pendingValue;
}
/** A pass read a staging of this flush: the seam decides (D-25). Lane work
* too: if the flush parks, the pass re-derives on the committed world and
* its lane waits that round, so the held write never shows through it. A
* folded lane only before the frame has a transaction (D-34). Not a node
* born staged: a re-run would read the same staging every round (#3969). */
function stagedRead(c, el) {
	if (!(el?._statusFlags & 4)) {
		if (laneServedHook && passLane !== null) laneServedHook(c, null);
		c._flags |= REACTIVE_STAGED_READ;
		if (laneSeamsHook && (passLane !== null || c._type && c._config & 32768)) stagedReaders.push(c);
	}
}
/** A verdict reader's plain read of a staged node sees the screen once the
* frame has a transaction, and re-derives at its landing (D-25, #3322).
* Before that the seam answers. A node born into the future (F-7), a reader
* born into the transaction (#4010) or into the hold (D-25) has no screen. */
function stagedScreen(c, el) {
	if (flushTransaction === null || bornInto(c, flushTransaction) || (el?._config & 2304) === 256 || observeFlightHook && holdStagingHook(c, el)) return false;
	if (laneStageHook && el && fresh && passLane && c._flags >> 24 != 1) passLane._opened = 1;
	staleReader(c, flushTransaction);
	return true;
}
function ownedScopeWriteMessage(owner) {
	const name = owner._name;
	return name ? `${REACTIVE_WRITE_IN_OWNED_SCOPE_SIGNAL_MESSAGE} (in ${name})` : REACTIVE_WRITE_IN_OWNED_SCOPE_SIGNAL_MESSAGE;
}
/** A write inside a recompute outside a flush is promoted at that pass's end. */
function notePromotedWrite(el) {
	if (globalQueue._running || el._config & 4194304) return;
	el._config |= CONFIG_PROMOTED;
	promotedWrites.push(el);
}
/** The first write during snapshot capture to a plain user signal records the
* pre-write value. Async landings reveal, and projection leaves are their
* compute's, so neither qualifies. */
function captureWriteSnapshot(el, current) {
	if (el._config & CONFIG_NO_SNAPSHOT || el._fn !== void 0 || el._x?._snapshotValue !== void 0) return;
	takeSnapshot(el, current);
}
function takeSnapshot(el, value) {
	ext(el)._snapshotValue = value === void 0 ? NO_SNAPSHOT : value;
	el._config |= CONFIG_HAS_SNAPSHOT;
	snapshotSources.add(el);
}
/** Called before every signal or store write while set. The server-components
* client mounts still-deferred slots before a write applies, then clears it. */
var writeHook = null;
/** The one guarded comparator call. A comparator that read unresolved async
* reports a change (#4111); any other throw is `el`'s error, routed to its
* boundary and answered "same" (D-38, #2837).
* @internal */
function isSame(el, a, b) {
	if (el._equals === isEqual) return a === b;
	try {
		return el._equals && el._equals(a, b);
	} catch (e) {
		forgetThrownRead();
		if (!(e instanceof NotReadyError)) return notifyStatus(el, 2, e), true;
	}
}
function setSignal(el, v) {
	if (writeHook !== null) writeHook(el);
	if (!(el._config & CONFIG_OWNED_WRITE) && !(context && context._config & 16) && context && !disposalDepth && !inRefCallback()) {
		emitDiagnostic({
			code: "REACTIVE_WRITE_IN_OWNED_SCOPE",
			kind: "write",
			severity: "error",
			message: REACTIVE_WRITE_IN_OWNED_SCOPE_SIGNAL_MESSAGE,
			ownerId: context.id,
			ownerName: context._name,
			nodeName: el._name,
			data: { operation: "setSignal" }
		});
		throw new Error(ownedScopeWriteMessage(context));
	}
	const currentValue = el._pendingValue === NOT_PENDING ? el._value : el._pendingValue;
	if (typeof v === "function") v = v(currentValue);
	if (laneWriteHook && el._config & 2048) return laneWriteHook(el, v);
	if (el._config & 256) joinFuture(txOf(el));
	const custom = observeFlightHook ? el._equals !== isEqual : null;
	if (!(!!(el._statusFlags & 4) || !!el._x?._shownError || (custom === false ? currentValue !== v : !isSame(el, currentValue, v)))) return v;
	if (snapshotCaptureActive) captureWriteSnapshot(el, currentValue);
	const wasStaged = el._pendingValue !== NOT_PENDING;
	if (!wasStaged) queuePendingNode(el);
	else if (el._config & 256 && !globalQueue._running) stashFlushed(el);
	el._pendingValue = custom && wasStaged && !(el._statusFlags & 4 || el._x?._shownError) && isSame(el, el._value, v) ? el._value : v;
	if (context !== null) notePromotedWrite(el);
	if (el._fn !== void 0) el._time = clock;
	if (wasStaged && el._notifiedAt === notifyEpoch) return v;
	insertSubs(el);
	schedule();
	return v;
}
/** User-facing setter for the memo form of `createSignal(fn)`. The write
* stages like any other, and a later source change re-derives with it as
* `prev` (D-8, CS-R31). REACTIVE_MANUAL_WRITE marks it a user proposal until
* a pass re-derives it or the commit lands it. */
function setMemo(el, v) {
	const held = el._config & 256 && !(el._flags & 1024) && txOf(el) !== flushTransaction;
	if (held && typeof v === "function") {
		const value = v(el._value);
		v = () => value;
	}
	if (el._statusFlags & 2) {
		el._x._shownError = el._x._error;
		notifyStatus(el, STATUS_NONE);
	}
	v = setSignal(el, v);
	el._config &= -2097153;
	if (held) {
		el._flags = el._flags & -2 | 2;
		insertIntoHeap(el, dirtyQueue);
		schedule();
	} else if (el._pendingValue !== NOT_PENDING) el._flags |= REACTIVE_MANUAL_WRITE;
	return v;
}
/**
* Executes `fn` with the given `owner` set as the current owner. Any reactive
* primitives (`createSignal`, `createMemo`, `createEffect`, `onCleanup`,
* `cleanup`, etc.) created inside `fn` are attached to that owner, so they
* are disposed when the owner is disposed.
*
* The classic pattern: capture the current owner with `getOwner()` inside a
* component, then re-enter it from a callback (event handler, async resolve,
* setTimeout) so disposables created in the callback get cleaned up with the
* component.
*
* @example
* ```ts
* function delayed<T>(ms: number, fn: () => T) {
*   const owner = getOwner();
*   setTimeout(() => runWithOwner(owner, fn), ms);
* }
* ```
*/
function runWithOwner(owner, fn) {
	if (owner && owner._flags & 64) reportDiagnostic(emitDiagnostic({
		code: "RUN_WITH_DISPOSED_OWNER",
		kind: "owner",
		severity: "warn",
		message: "[RUN_WITH_DISPOSED_OWNER] runWithOwner called with a disposed owner. Children created inside will never be disposed.",
		ownerId: owner.id,
		ownerName: owner._name
	}, owner));
	const oldContext = context;
	const prevTracking = tracking;
	context = owner;
	tracking = false;
	try {
		return fn();
	} finally {
		context = oldContext;
		tracking = prevTracking;
	}
}
function staleValues(fn, set = true) {
	try {
		return fn();
	} finally {}
}
// node_modules/@solidjs/signals/dist/dev.js
/** Seat the pass in the holder's verdict lane, unless it is already lane
* work or the hold's own work (D-25: a pass the hold built reads plainly). */
function route(c, t) {
	if (!passLane && !(c._flags & 16512) && !(c._config & 1048576 && bornInto(c, resolveTx(t)))) setPassLane(verdictLane(t));
	c._flags |= REACTIVE_LANE_READ;
}
/** A verdict reader's plain read of a flight, served the committed value,
* still holds the frame on that flight (D-23: `[isPending(x), x()]` holds
* like `x()`; D-25). A flight nothing held yet is queued here, so the hold
* has an entry for it (#3458; without it the reader re-derived every flush,
* fuzzer F12). True when the reader is served the committed value: not
* when that would tear against inputs already on screen (F-1, #3305), nor
* for a reader born into the flight's hold (#4010). */
function observeFlight(c, el) {
	if (el._config & 1024 || el._config & 256 && bornInto(c, txOf(el))) return false;
	if (globalQueue._running && c._fam?.live.size !== 0) {
		joinFuture(null);
		if (!(el._config & 256)) queuePendingNode(el);
		ahead.splice(ahead.indexOf(c) >>> 0, 1);
		verdictRead(c, flushTransaction, true);
	}
	return true;
}
var probing = false;
/** A verdict read of a held node. A probe re-runs at the landing because
* nothing notifies its flip; `latest` needs no re-run, the landing reaches
* it through its link. */
function verdictRead(c, t, plain) {
	route(c, t);
	if (plain) staleReader(c, t);
	else if (probing && t._reruns[t._reruns.length - 1] !== c) t._reruns.push(c);
}
/** An async memo with no window of its own (it read a verdict memo) is the
* hold's work while its flight is up, in a lane, or re-asked: it drops the
* verdict posture and waits like any derivation (D-25, F-9; #3884, #4408).
* Called at a pass's head and when `source` goes pending. */
function holdWork(n, source) {
	if ((n._config & 0x60000000) === 536870912 && (!(n._statusFlags & 1) || n._x._transaction?._lane || source._flags & 8192)) return n._config &= ~CONFIG_VERDICT;
}
/** A derivation of a staged error carries it with the same frame, marked
* rather than re-run, so the frame its content owns is kept (D-41, #4562).
* `EFFECT_TRACKED << 23` spans CONFIG_FRAME and every effect type. */
function stageMark(node, el) {
	if (el._config & 2097152 && !(node._config & 27279360)) {
		for (let d = node._deps; d; d = d._nextDep) if (d._dep._config & 2097152 && !(node._x?._transaction?._lane && (!(d._dep._config & 8192) || d._dep._x._transaction === node._x._transaction))) {
			node._pendingValue = el._pendingValue;
			node._config |= CONFIG_STAGED_ERROR;
			queuePendingNode(node);
			node._fam?.st(2);
			return settlePendingSource(node);
		}
	}
}
/** `el` was republished mainline with the value it had staged: a held reader
* whose only held read was `el` keeps its pass and publishes as is (#4417). */
function keepReaders(el) {
	for (let s = el._subs; s !== null; s = s._nextSub) {
		const r = s._sub;
		if ((r._config & 384) !== 384 || r._type) continue;
		let d = r._deps;
		while (d !== null && (d._dep === el || !(d._dep._config & 256))) d = d._nextDep;
		if (d !== null) continue;
		if (heldMountUnder(r, null)) continue;
		deleteFromHeap(r, dirtyQueue);
		r._flags &= -4;
		r._config &= -257;
		queuePendingNode(r);
		insertSubs(r);
	}
}
/** A run the landing holds (lanes.ts `waiting`) runs next round with its held runs. */
function attachWaits(node) {
	if (waiting?.has(node)) return globalQueue.enqueue(node._type, node._boundRunEffect ??= GlobalQueue._runEffect.bind(null, node)), true;
	return false;
}
/** Whether a plain read of `el` is served the hold's staging. A pass that
* opened no window of its own inherits no posture (D-25, #4544): it is the
* hold's work where it reads the hold's own sync write, unless a window
* asked of that staging under the same hold (`_askedIn`, D-25 pair
* atomicity). A frame reads the screen. No `el`: a plain store key with no
* node, decided by posture alone, as for a signal. */
function holdStaging(c, el) {
	const r = c._x?._readIn, a = el?._x?._askedIn, h = el && resolveTx(el._config & 256 ? el._x._transaction : flushTransaction);
	if (el && !c._type && !passLane && el._fn && (el._config & 536905984) === 32768) return true;
	return r && !(c._config & 0x40800000 || c._flags & 2621440) && (!el || el._pendingValue !== NOT_PENDING && !(el._config & 536872960) && a !== clock && !(typeof a == "object" && resolveTx(a) === h) && resolveTx(r) === h) && (!passLane || passLane._parent._verdict === passLane && (setPassLane(null), true));
}
/** Parked frame flights. When the seam re-derives a verdict reader in its
* lane, the frame pass's flight already asked the hold's question; the
* landing adopts it instead of asking again (F-9, D-25; #4365, #4393).
* Adopted at the reader's own turn in the next round, not at the landing,
* so the hold is judged with the flight on it (F-1). Through a promise of
* its own, so the frame pass's listener cannot land it twice. */
var armed = [];
/** Readers whose parked frame flight is up: the hold waits on it, however
* the lane pass came out (F-2, #3884). */
var parks = [];
function park(r, t) {
	const p = r._x._parked = r._x._inFlight, done = () => {
		const i = parks.indexOf(r);
		if (i !== -1 && r._x._parked === p) parks.splice(i, 1), schedule();
	};
	if (t._nodes.some((n) => {
		if (n._statusFlags & 1 && (n === r || n._x._pendingSources?.has(r))) {
			if (n._type === 1) return true;
			for (let s = n._subs; s; s = s._nextSub) {
				const e = s._sub;
				if (e._type === 1 ? e._statusFlags & 1 || e._flags & 2048 : e._config & 16384 && e._statusFlags === 1) return true;
			}
		}
	})) {
		parks.indexOf(r) === -1 && parks.push(r);
		p.then(done, done);
	}
}
function parkUp(t) {
	for (let i = parks.length - 1; i >= 0; i--) {
		const x = parks[i]._x, l = x._transaction;
		if (!x._parked || parks[i]._flags & 64) parks.splice(i, 1);
		else if (l?._lane && resolveTx(l._parent) === t) return true;
	}
	return false;
}
/** Passes `reask` returned to the frame; truthy when the lane pass was unanswered. */
var left = /* @__PURE__ */ new Map();
/** A write the hold took reached lane member `c` while the hold waits on a
* parked flight of it: that flight answers a superseded question, so the
* new one is asked now by returning `c` (and the lane members it reads) to
* the frame (F-2, F-9, D-25; #3884). */
function reask(c, l, cur) {
	if (left.has(c)) return;
	const i = parks.indexOf(c);
	if (i === -1) {
		if (!c._type && c._x?._transaction === l) for (let s = c._subs; s; s = s._nextSub) reask(s._sub, l, cur);
		return;
	}
	parks.splice(i, 1);
	leave(c, l, cur);
}
/** Seat a lane pass from its first read. */
function seat(r, t) {
	list(r, verdictLane(t));
	r._flags |= REACTIVE_LANE_DIRTY;
}
function leave(c, l, cur) {
	const x = c._x;
	left.set(c, !x._shown && c._statusFlags & 1);
	x._shown = false;
	x._transaction = null;
	x._parked = void 0;
	c._pendingValue = NOT_PENDING;
	c._config &= -34817;
	if (c !== cur) c._flags |= 2, enqueueSub(c);
	for (let d = c._deps; d; d = d._nextDep) {
		const n = d._dep;
		if (n._fn && n._x?._transaction === l && !left.has(n)) leave(n, l, cur);
	}
}
var adoptParked = (r, visit) => {
	if (visit === 2) {
		const l = r._x._transaction;
		if (parks.length && isVerdict(l)) reask(r, l, r);
		return false;
	}
	if (visit) {
		const i = armed.indexOf(r);
		if (i < 0) return false;
		armed.splice(i, 1);
		const parked = r._x._parked;
		deleteFromHeap(r, dirtyQueue);
		r._flags &= -4;
		r._x._parked = void 0;
		releaseFlightTeardown(r);
		try {
			handleAsync(r, parked.then());
		} catch {}
		r._x._blocked = true;
		notifyStatus(r, 1, new NotReadyError(r));
		return true;
	}
	if (!(r._type || r._config & 536870912)) for (let s = r._subs; s !== null; s = s._nextSub) {
		const e = s._sub;
		if (e._type && e._modified) {
			e._modified = false;
			enqueueSub(e);
		}
		arm$1(e);
	}
	arm$1(r);
	return false;
};
var arm$1 = (r) => r._x?._parked && !(r._flags & 11) && !armed.includes(r) && armed.push(r);
/** The seam's park step (lanes.ts `laneSeams`, `lanesBlocked`). `r` set:
* its probe is unanswered, truthy when nothing re-derives. `r` null: does
* hold `t` wait on a parked flight. Both null: the seam's end, clear. */
function r5(r, t) {
	if (!r) {
		if (t) return parkUp(t);
		armed.length = 0;
		left.clear();
		return;
	}
	if (isThenable(r._x?._inFlight)) {
		if (!blocked(t)) return 1;
		park(r, t);
		seat(r, t);
	} else if (blocked(t)) {
		if (left.has(r)) seat(r, t);
		for (let s = r._subs, n; s; s = s._nextSub) if (isThenable((n = s._sub)._x?._inFlight) && n._x._pendingSources?.has(n) && n._config & 256 && txOf(n) === t && !(n._flags & 2048)) {
			park(n, t);
			if (left.get(n)) seat(n, t), enqueueSub(n);
		}
	}
}
/** At the flush: writes that net to the tick's start made no change (D-8),
* so readers with every source unchanged leave the heap and ask nothing
* (F-9). Verdict readers still re-run. Done here rather than per write: an
* extra arm in the setter cost it its inlining. */
function revert() {
	for (const n of pendingNodes) if (n._pendingValue === n._value && (!n._fn || n._flags & 1024)) unwake(n);
	if (heldRewrites.length !== 0) for (const n of heldRewrites.splice(0)) unwake(n);
}
function unwake(n) {
	if (n._pendingValue === NOT_PENDING || !isSame(n, tickBase(n), n._pendingValue)) return;
	for (let s = n._subs; s !== null; s = s._nextSub) {
		const sub = s._sub;
		if (!(sub._flags & 8) || sub._flags & 4096 || sub._config & 32768) continue;
		let same = true;
		for (let d = sub._deps; d !== null && same; d = d._nextDep) {
			const dep = d._dep;
			const fn = dep._fn !== void 0;
			same = !(fn && dep._flags & 11) && (dep._pendingValue === NOT_PENDING || fn && !(dep._flags & 1024) || isSame(dep, tickBase(dep), dep._pendingValue));
		}
		if (same) {
			deleteFromHeap(sub, dirtyQueue);
			sub._flags &= -4;
		}
	}
}
/** A pass whose every source is at its committed value is a quiet re-ask
* (F-9). Not under a guess or in a lane, nor with no committed value. */
function pass(el, tail) {
	if (!tail) {
		el._x._aheadError = (el._config & 2097408) === 2097408 ? el._pendingValue : void 0;
		return false;
	}
	if (guessing || passLane !== null || el._statusFlags & 4) return false;
	for (let d = el._deps; d !== null; d = d._nextDep) {
		const dep = d._dep;
		if (dep._pendingValue !== NOT_PENDING ? !isSame(dep, dep._value, dep._pendingValue) : dep._fn && dep._statusFlags & 1) return false;
		if (d === el._depsTail) break;
	}
	return true;
}
installVerdictHooks(observeFlight, holdWork, stageMark, keepReaders, attachWaits, holdStaging, adoptParked, r5, revert, pass);
/** An `affects()` mark on a store record with no node (store/affects.ts). */
GlobalQueue._witnessMark = () => {
	if (probing);
};
/**
* @internal Called with every plain signal `createSignal` makes, and every
* plain store root `createStore` makes, while set (the namer above). Never
* set unless `setSignalIdentities` is imported, so a bundle without it keeps
* only a null check.
*/
var signalHook = null;
/**
* Low-level owner-targeted context read. The user-facing read API is
* `useContext` (in `solid-js`), which wraps this primitive. Exposed here for
* cross-package wiring (e.g. hydration-aware context plumbing).
*
* @throws `NoOwnerError` in dev if there's no owner at the time of call; production
*   reads the default instead (see below).
* @throws `ContextNotFoundError` if a context value has not been set yet.
*
* @internal
*/
function getContext(context, owner = getOwner()) {
	let value;
	if (owner) value = owner._context[context.id];
	else throw new NoOwnerError();
	if (value === void 0) value = context.defaultValue;
	if (value === void 0) throw new ContextNotFoundError(context, context.id in owner._context);
	return value;
}
/**
* Low-level owner-targeted context write. The user-facing API is
* `createContext` (in `solid-js`); its provider component wraps this
* primitive. Exposed here for cross-package wiring.
*
* @throws `NoOwnerError` if there's no owner at the time of call.
*
* @internal
*/
function setContext(context, value, owner = getOwner()) {
	if (!owner) throw new NoOwnerError();
	owner._context = {
		...owner._context,
		[context.id]: value === void 0 ? context.defaultValue : value
	};
}
/**
* Effects are the leaf nodes of our reactive graph. When their sources change, they are
* automatically added to the queue of effects to re-execute, which will cause them to fetch their
* sources and recompute
*/
function effect(compute, effect, error, options) {
	const node = createEffectNode(compute, effect, error, !!options?.user ? 2 : 1, options);
	recompute(node, true);
	options?.defer ? applyStaged(node) : node._pendingValue === NOT_PENDING && (node._x?._transaction?._lane || node._type === 2 || options?.schedule ? globalQueue.enqueue(node._type, runEffect.bind(null, node), node._x?._transaction) : runEffect(node, 0));
	if (!node._parent) reportDiagnostic(emitDiagnostic({
		code: "NO_OWNER_EFFECT",
		kind: "lifecycle",
		severity: "warn",
		message: "[NO_OWNER_EFFECT] Effects created outside a reactive context will never be disposed",
		ownerId: node.id,
		ownerName: node._name,
		data: { effectType: "effect" }
	}, node));
}
function notifyEffectStatus() {
	const actualStatus = this._statusFlags;
	const actualError = this._x?._error;
	if (actualStatus & 2) {
		globalQueue.notify(this, 1, 0);
		if (this._type === 2) {
			if (this._statusFlags & 2) queueEffectRun(this);
			return;
		}
		escalate(this, unwrapStatusError(actualError), actualError instanceof StatusError ? actualError.source : void 0);
	} else if (this._type === 2) {
		if (actualStatus & 1 && this._modified && !actualError?.source?._x?._reask) ext(this)._blocked = !(this._modified = false);
	} else if (this._type === 1) {
		globalQueue.notify(this, 3, actualStatus, actualError);
		if (_hitUnhandledAsync && resetUnhandledAsync()) reportDiagnostic(emitDiagnostic({
			code: "ASYNC_OUTSIDE_LOADING_BOUNDARY",
			kind: "async",
			severity: "warn",
			message: "[ASYNC_OUTSIDE_LOADING_BOUNDARY] An async value was read outside a Loading boundary. The root mount will be deferred until all pending async settles.",
			ownerId: this.id,
			ownerName: this._name
		}, this));
	}
}
/** An effect's error no boundary takes halts the system (boundary-or-halt):
* halted with `cause` and rethrown; dev locates it at `subject` (default:
* the effect). */
function escalate(node, cause, subject) {
	if (!globalQueue.notify(node, 2, 2)) {
		haltReactivityAt(cause, subject ?? node);
		throw cause;
	}
}
function runEffect(node, type) {
	if (!node._modified || node._flags & 64) return;
	if (type && heldRunHook?.(node)) return;
	if (type && attachHook?.(node)) return;
	if (node._statusFlags & 2 && node._type === 2) {
		const err = unwrapStatusError(node._x?._error);
		node._prevValue = node._value;
		node._modified = false;
		try {
			node._errorFn ? node._errorFn(err, () => {
				const prevCleanup = node._cleanup;
				node._cleanup = void 0;
				prevCleanup?.();
			}) : console.error(err);
		} catch (error) {
			forgetThrownRead();
			escalate(node, error);
		}
		return;
	}
	const cleanPass = node._x?._error == null;
	let prevStrictRead = false;
	let prevStrictReadEvent;
	prevStrictReadEvent = strictReadEvent;
	prevStrictRead = setStrictRead("an effect callback", queueEvent);
	setEffectCallback(true, queueEvent);
	enterCallback();
	const prevCleanup = node._cleanup;
	node._cleanup = void 0;
	try {
		prevCleanup?.();
		const nextCleanup = node._effectFn(node._value, node._prevValue);
		if (nextCleanup !== void 0 && typeof nextCleanup !== "function") throw new Error(`${node._name || "effect"} callback returned an invalid cleanup value. Return a cleanup function or undefined.`);
		node._cleanup = nextCleanup;
	} catch (error) {
		forgetThrownRead();
		ext(node)._error = new StatusError(node, error);
		node._statusFlags |= 2;
		escalate(node, error);
	} finally {
		setStrictRead(prevStrictRead, prevStrictReadEvent);
		setEffectCallback(false);
		exitCallback();
		node._prevValue = node._value;
		node._modified = false;
		if (cleanPass) trimStaleDeps(node);
	}
}
GlobalQueue._runEffect = runEffect;
/**
* Internal tracked effect - bypasses heap, goes directly to effect queue.
* Runs as a leaf owner: child primitives and onCleanup are forbidden (true throws).
* Uses stale reads.
*/
function trackedEffect(fn, options) {
	let owed = false, land;
	const run = () => {
		if (!node._modified || node._flags & 64) return;
		if (heldRunHook?.(node)) return;
		setTrackedQueueCallback(true);
		const epoch = notifyEpoch;
		owed = false;
		try {
			node._modified = false;
			recompute(node);
		} finally {
			setTrackedQueueCallback(false);
		}
		for (let d = node._deps; d !== null; d = d._nextDep) {
			const dep = d._dep;
			if (dep._pendingValue !== NOT_PENDING && !(dep._config & 2048) && (dep._pendingValue !== dep._value || !Object.is(dep._pendingValue, dep._value))) {
				if (dep._config & 256) {
					if (!owed) {
						owed = true;
						txOf(dep)._queues[1].push(land ||= () => {
							if (owed) {
								node._modified = true;
								run();
							}
						});
					}
				} else if (dep._notifiedAt <= epoch || dep._fn) {
					enqueueSub(node);
					schedule();
					break;
				}
			}
		}
	};
	const node = computed(() => {
		const prevCleanup = node._cleanup;
		node._cleanup = void 0;
		prevCleanup?.();
		const cleanup = staleValues(fn);
		if (cleanup !== void 0 && typeof cleanup !== "function") throw new Error(`${node._name || "trackedEffect"} callback returned an invalid cleanup value. Return a cleanup function or undefined.`);
		node._cleanup = cleanup;
	}, {
		...options,
		lazy: true
	});
	node._cleanup = void 0;
	node._config = node._config & -33 | 16;
	node._modified = true;
	node._type = 3;
	if (options?.name === void 0) node._name = "trackedEffect";
	node._run = run;
	enqueueSub(node);
	schedule();
	if (!node._parent) reportDiagnostic(emitDiagnostic({
		code: "NO_OWNER_EFFECT",
		kind: "lifecycle",
		severity: "warn",
		message: "[NO_OWNER_EFFECT] Effects created outside a reactive context will never be disposed",
		ownerId: node.id,
		ownerName: node._name,
		data: { effectType: "trackedEffect" }
	}, node));
}
setEffectStatusNotify(notifyEffectStatus);
var reported = /* @__PURE__ */ new WeakSet();
/** The nearest root's hook above `owner` (parked under `ROOT_ERROR_HOOK`), else the ambient one. */
function hookFor(owner) {
	for (let o = owner; o; o = o._parent) {
		const hook = o[ROOT_ERROR_HOOK];
		if (hook !== void 0) return hook;
	}
}
/** Component labels up the owner chain, root first — `_name` where the runtime keeps it. */
function labels(owner) {
	const path = [];
	for (let o = owner; o; o = o._parent) {
		const name = o._name;
		if (typeof name === "string" && name.length) path.push(name);
	}
	return path.length ? path.reverse() : void 0;
}
/**
* Tells the client error hook about `error`, caught by the boundary whose
* owner is `owner`, thrown by `thrower` (the computation the engine's status
* wrapper named; unknown for a value that never crossed one) — once per
* error object. A throwing hook is reported on the console and otherwise
* ignored — a monitor must never take the app down.
* @internal
*/
function reportClientError(error, owner, thrower) {
	if (error !== null && (typeof error === "object" || typeof error === "function")) {
		if (reported.has(error)) return;
		reported.add(error);
	}
	const hook = hookFor(owner);
	if (hook === void 0) return;
	const context = {};
	const boundary = labels(owner);
	const path = labels(thrower) ?? boundary;
	if (path !== void 0) context.ownerPath = path;
	if (boundary !== void 0) context.boundaryPath = boundary;
	try {
		hook(error, context);
	} catch (hookError) {
		console.error(hookError);
	}
}
/**
* Ownership stamp (#3360): every backing the store ALLOCATES (CoW clones,
* privatized committed backings) carries its owning target under this
* enumerable symbol. One property write replaces the two weak-collection
* registrations (ownership set + raw→target map) a fresh object used to pay
* per draft — V8's identity-hash + ephemeron cost dominated the one-key
* write floor. Enumerable so a spread copy (the plain-data clone path) stays
* on the fast path and carries the stamp along.
*
* Owned backings are never user-reachable (`snapshot` copies them, the traps
* hide the key), so every raw key walk in the store must skip `$OWNER`, and
* ownership is answered by `isOwned` — a user object never carries it.
* Overlay drafts (`Object.create(v)` over an owned `v`) inherit the stamp.
*/
var $OWNER = Symbol("STORE_OWNER");
/** raw → target for plain (family-less) stores. Family stores use their own
* map so one raw can wrap once per family (§7b). */
var storeLookup = /* @__PURE__ */ new WeakMap();
function setLookup(raw, t) {
	(t._fam?.map ?? storeLookup).set(raw, t);
}
function isOwned(raw) {
	return raw[$OWNER] !== void 0;
}
/** The target wrapping `raw` in `fam` (or the plain lookup). An owned raw
* answers from its stamp; a user raw from the map. */
function lookupTarget(raw, fam) {
	const owner = raw[$OWNER];
	return owner !== void 0 && owner._fam === fam ? owner : (fam?.map ?? storeLookup).get(raw);
}
/** Sticky descendants flag up the parent chain (§6d): adoption descends
* into a changed child pair only where a target with nodes exists below. */
function markDescendants(target) {
	let t = target;
	while (t && !t.d) {
		t.d = true;
		t = t.u;
	}
}
/** Brand keys the proxy answers directly (never user data). */
var $TRACK = Symbol("STORE_TRACK");
var $PATCH = Symbol("STORE_PATCH");
var $TARGET = Symbol("STORE_TARGET");
var $PROXY = Symbol("STORE_PROXY");
var $RECORD = Symbol("VIEW_RECORD");
var rawValues = /* @__PURE__ */ new WeakSet();
var rawValuesUsed = false;
function isRawValue(value) {
	return rawValuesUsed && rawValues.has(value);
}
/** A shallow store's ingested record: raw by contract (values served
* verbatim, slots replaced by reference). */
function markRawOne(v) {
	if (isWrappable(v)) {
		if (v[$TARGET] !== void 0) return;
		if (lookupTarget(v, null) !== void 0) throw new Error("shallow store: an ingested record is already tracked as a deep store — one value cannot present both wrapped and raw");
		rawValuesUsed = true;
		rawValues.add(v);
	}
}
function markRawIngest(container) {
	if (Array.isArray(container)) for (let i = 0, len = container.length; i < len; i++) markRawOne(container[i]);
	else for (const k in container) markRawOne(container[k]);
}
var OBJECT_PROTO = Object.prototype;
var wrappableProtos = /* @__PURE__ */ new WeakMap();
function isWrappable(obj) {
	if (obj == null || typeof obj !== "object") return false;
	const proto = Object.getPrototypeOf(obj);
	if (proto === OBJECT_PROTO || proto === null) return true;
	if (Array.isArray(obj)) return true;
	let wrappable = wrappableProtos.get(proto);
	if (wrappable === void 0) {
		wrappable = Object.prototype.toString.call(obj) === "[object Object]" && (typeof Node === "undefined" || !(obj instanceof Node)) && isWrappable(proto);
		wrappableProtos.set(proto, wrappable);
	}
	return wrappable;
}
function ownEnumerableKeys(o) {
	return Reflect.ownKeys(o).filter((k) => Object.prototype.propertyIsEnumerable.call(o, k));
}
var writeOverride = false;
function setWriteOverride(value) {
	writeOverride = value;
}
/** The list driver's view of a shallow store (map.ts): the backing a read of
* every slot serves this reader, or `undefined` when the list is no shallow
* store or a slot read could differ from it. Installed by store.ts's top
* level, so a `<For>` in an app without stores carries none of it; it lives
* beside `$TRACK` so map.ts reaches no other store module. */
var shallowView = null;
function installShallowView(view) {
	shallowView = view;
}
/** Guesses written since the last seam, as `[node, value, question, …]`.
* Applied at the seam: only then is it known whether there is a hold to
* guess over (D-33). */
var pendingGuesses = [];
/** The lanes this seam's guesses read from (D-33). */
var readFrom = [];
/** What an optimistic updater composes on (F-10: the writer sees its own
* unflushed writes). */
function guessedValueOf(n) {
	let g = pendingGuessOf(n);
	return g !== NOT_PENDING || n._config & 2048 && (g = latestOf(n)) !== NOT_PENDING ? g : n._value;
}
function pendingGuessOf(n) {
	for (let i = pendingGuesses.length - 3; i >= 0; i -= 3) if (pendingGuesses[i] === n) return pendingGuesses[i + 1];
	return NOT_PENDING;
}
function optimisticWrite(n, v) {
	devWarnOptimisticWhileLoading(n);
	const prev = guessedValueOf(n);
	if (typeof v === "function") v = v(prev);
	if (n._equals && n._equals(prev, v) && !(n._config & 8192)) return v;
	pendingGuesses.push(n, v, question || nextQuestion());
	for (let i = 0; i < readGuesses.length; i += 2) if (readGuesses[i + 1] === question) readFrom.push(readGuesses[i]);
	armGuessing();
	armGuessed();
	schedule();
	return v;
}
/** Each guess becomes its node's lane value. With no hold to guess over
* and no flight of its own, the guess is dropped (D-33). */
function applyGuesses(parent) {
	let lane = null;
	for (let i = 0; i < pendingGuesses.length; i += 3) {
		const n = pendingGuesses[i];
		const v = pendingGuesses[i + 1];
		let changed = true, wait = false;
		let holder = null;
		if (n._config & 2048) {
			changed = !n._equals || !n._equals(latestOf(n), v);
			if (!(n._config & 8192)) {
				n._pendingValue = NOT_PENDING;
				n._config |= CONFIG_GUESS;
			} else if (n._x._shown) wait = true;
			if (wait) txOf(n)._reguessed = clock;
			setLaneValue(n, txOf(n), v, wait);
			holder = txOf(n)._parent;
		} else {
			let l;
			if (n._config & 256) l = newLane(holder = txOf(n));
			else {
				if (parent === null && inFlight$1(n)) parent = newTransaction(false);
				if (parent === null) continue;
				l = lane ??= newLane(parent);
			}
			n._config |= CONFIG_OVERRIDE | CONFIG_GUESS;
			list(n, l);
			setLaneValue(n, l, v);
		}
		if (parent !== null && holder !== null) merge$1(parent, holder);
		ext(n)._q = pendingGuesses[i + 2];
		if (changed) laneDirty(n, txOf(n));
	}
	pendingGuesses.length = 0;
}
/** `markJudged` first: a lane born at this seam has no work to judge yet. */
var applyGuessesAt = (parent) => {
	markJudged();
	if (pendingGuesses.length !== 0) {
		if (parent !== null) {
			for (const r of readFrom) if (lanes.includes(r)) merge$1(parent, r._parent);
		}
		applyGuesses(parent);
	}
	let k = 0;
	for (let i = 0; i < readGuesses.length; i += 2) if (lanes.includes(readGuesses[i])) readGuesses[k++] = readGuesses[i], readGuesses[k++] = readGuesses[i + 1];
	readFrom.length = 0;
	readGuesses.length = k;
};
/** A guess's truth arrived: a different one corrects, an equal one confirms
* (F-11, D-34). The truth is held by the guess's hold, not by the tick that
* carried it, so one landing answering two actions' guesses does not
* entangle them (D-33). */
function supersede(n, value, changed) {
	const l = txOf(n);
	const parent = resolveTx(l._parent ?? l);
	if (changed && n._config & 4096 && GlobalQueue._echoes?.(latestOf(n), value)) changed = false;
	if (changed) {
		dissolveLane(l, parent, n);
		if (l._shown) marked$1.add(n), n._config &= ~CONFIG_INPUTS_PUBLISHED;
		n._config &= -10241;
		n._x._shown = n._x._revert = false;
		covers.delete(n);
		holdNode(n, parent);
		n._pendingValue = value;
		for (let s = n._subs; s; s = s._nextSub) if (s._sub._flags & 32) staleReader(s._sub, parent);
		if (n._subs !== null) insertSubs(n);
	} else {
		landBeneath(n, value);
		GlobalQueue._confirmed?.(l);
	}
}
/** Body-end correction (D-34): once the action body has returned and no
* truth is in flight, the truth at hand judges each guess. Runs before the
* park decision so the correction's flights are the parent's (#3409). True
* when a lane was judged. */
function laneCorrections() {
	let judged = false;
	const live = lanes.slice();
	for (let k = 0; k < live.length; k++) {
		const l = live[k];
		if (lanes.indexOf(l) === -1) continue;
		const p = resolveTx(l._parent);
		if (!p._acted || p._open !== 0 || p._lane || ownFlights(p) || guessFlights(l)) continue;
		judged = true;
		for (let i = 0; i < l._nodes.length && lanes.indexOf(l) !== -1; i++) {
			const n = l._nodes[i];
			if (n._config & 8192 && n._x._transaction === l) {
				const truth = underOf(n);
				supersede(n, truth, !n._equals || !n._equals(latestOf(n), truth));
			}
		}
	}
	return judged;
}
/** A write landing on a guess: its truth, judged or held beneath (D-34). */
function guessWrite(el, v) {
	GlobalQueue._slotMerge?.(el);
	const older = stale(el, question);
	if (GlobalQueue._laneRebase?.(el, v, older) || older) landBeneath(el, v);
	else supersede(el, v, !el._equals || !el._equals(latestOf(el), v));
	schedule();
}
/** A guess's own pass finished: whatever recomputes the node is its
* source (D-34). An errored pass stages nothing; a stale answer is held
* beneath (provenance, D-34). */
function laneOutcome(el, value, errored) {
	if (errored) return true;
	if (stale(el, answered(el))) {
		landBeneath(el, value);
		return true;
	}
	supersede(el, value, !el._equals || !el._equals(latestOf(el), value));
	return true;
}
/** Provenance (D-34): unstamped (0) answers are current. */
function stale(el, q) {
	return q !== 0 && q < el._x._q;
}
/** The newest question among the sources that changed this round; 0 when none is stamped. */
function answered(el) {
	let q = 0;
	for (let l = el._deps; l !== null; l = l._nextDep) {
		const d = l._dep;
		if (d._x !== null && d._x._q > q && d._time === clock) q = d._x._q;
	}
	return q;
}
installGuessLayer(guessWrite);
installGuessHooks(laneOutcome, applyGuessesAt, () => lanes.length !== 0 && laneCorrections());
/**
* Low-level reactive-cleanup primitive. Registers a callback that runs when
* the surrounding owner is disposed.
*
* **In 2.0 user code this is rare.** The two cases where you might reach for
* it have better-shaped tools:
*
* - **Component lifecycle (mount/unmount, listeners, intervals):** use
*   {@link onSettled} and **return** a cleanup function. Setup and teardown
*   stay paired in one block. This replaces the 1.x `onMount` + `onCleanup`
*   pairing.
* - **Cleanup tied to an effect run:** `onCleanup` does not belong in
*   `createEffect`'s apply phase. If a compute phase genuinely needs per-run
*   teardown, that's usually a sign the work should be a memo/projection
*   instead, or moved to `onSettled` if it's lifecycle-shaped.
*
* Where `onCleanup` is the right tool is **library / custom-primitive
* internals** — coordinating disposal inside a `createRoot` body, or wiring
* cleanup to a captured owner via `runWithOwner` from a custom factory.
* Application code rarely needs to write any of those shapes directly.
*
* Must be called inside an owner. Calling outside an owner is a no-op (with a
* dev-mode warning).
*
* Cannot be used inside `createTrackedEffect` or `onSettled` — return a
* cleanup function from the callback body instead.
*
* Cleanups run in unwind order: an owner's children are disposed before its
* own cleanups, and within one owner later registrations run before earlier
* ones. In production a component body shares its enclosing owner, so
* register cleanup before creating children when the order between them
* matters.
*
* @example
* ```ts
* // Library shape: thread a resource's disposal into a *captured* owner
* // from a factory that has no settle-phase setup of its own. `onSettled`
* // would queue a callback we don't need; `onCleanup` is the leaner
* // primitive when the only job is "register disposal on this owner".
* function bindToOwner<T extends { dispose(): void }>(owner: Owner, resource: T): T {
*   runWithOwner(owner, () => onCleanup(() => resource.dispose()));
*   return resource;
* }
* ```
*/
function onCleanup(fn) {
	{
		const owner = getOwner();
		if (!owner) reportDiagnostic(emitDiagnostic({
			code: "NO_OWNER_CLEANUP",
			kind: "lifecycle",
			severity: "warn",
			message: "[NO_OWNER_CLEANUP] onCleanup called outside a reactive context will never be run"
		}));
		else if (owner._config & 16 || inRefCallback()) {
			const message = inRefCallback() ? "[CLEANUP_IN_FORBIDDEN_SCOPE] Cannot use onCleanup inside a ref callback; register it in the factory that returns the ref (the component body)" : "[CLEANUP_IN_FORBIDDEN_SCOPE] Cannot use onCleanup inside createTrackedEffect or onSettled; return a cleanup function instead";
			emitDiagnostic({
				code: "CLEANUP_IN_FORBIDDEN_SCOPE",
				kind: "lifecycle",
				severity: "error",
				message,
				ownerId: owner.id,
				ownerName: owner._name
			});
			throw new Error(message);
		}
	}
	return cleanup(fn);
}
function accessor(node) {
	const fn = read.bind(null, node);
	fn[$REFRESH] = node;
	return fn;
}
function createSignal$1(first, second) {
	if (typeof first === "function") {
		const node = computed(first, second);
		node._config &= -33;
		return [accessor(node), setMemo.bind(null, node)];
	}
	const node = signal(first, second);
	registerGraph(node, getOwner());
	if (signalHook !== null) signalHook(node);
	return [accessor(node), setSignal.bind(null, node)];
}
function createMemo$1(compute, options) {
	return accessor(computed(compute, options));
}
/**
* Creates a reactive effect with **separate compute and effect phases**.
*
* - `compute(prev)` runs reactively — *put all reactive reads here*. The
*   returned value is passed to `effect` and is also the new "previous" value
*   for the next run.
* - `effect(next, prev?)` runs imperatively (untracked) after the queue
*   flushes. *Put DOM writes / fetch / logging / subscriptions here.* It may
*   return a cleanup function which runs before the next effect or on
*   disposal.
*
* Reactive reads inside `effect` will *not* re-trigger this effect — that's
* intentional. If you need a single-phase tracked effect, use
* `createTrackedEffect` (with the tradeoffs noted there).
*
* Pass an `EffectBundle` (`{ effect, error }`) instead of a plain function to
* intercept **compute-phase** errors — errors thrown by `compute` or arriving
* from upstream reactive sources (including async rejections), which your own
* code has no frame to `try/catch`. The `error` handler is the error arm of
* the effect phase: it runs on the same schedule and in the same imperative,
* writable scope as `effect` (setting error state via signals is fine), and
* only for *settled* errors — a transient error that recovers before the
* effect phase runs `effect` with the recovered value instead, and a held
* transition defers it exactly as it defers `effect`. Without an `error`
* handler a compute-phase error is logged and the effect simply skips that
* run — a non-render effect's reactivity failing does not crash the app.
* Rethrowing from `error` escalates it to the nearest error boundary
* (halting the system if none exists).
*
* The **effect phase is different**: it is your own imperative code, so handle
* failures with `try/catch` where they occur. An uncaught effect-phase throw
* is treated as an unhandled application error — caught by the nearest
* `createErrorBoundary`/`<Errored>`, and permanently halting the reactive
* system if there is none. It is *not* routed to the bundle's `error` handler.
*
* ```typescript
* createEffect<T>(compute, effectFn | { effect, error }, options?: EffectOptions);
* ```
* @param compute a function that receives its previous value and returns a new value used to react on a computation
* @param effectFn a function that receives the new value and is used to perform side effects (return a cleanup function), or an `EffectBundle` with `effect` and `error` handlers
* @param options `EffectOptions` -- name, defer, schedule, transparent
*
* @example
* ```ts
* const [count, setCount] = createSignal(0);
*
* createEffect(
*   () => count(),                  // compute: tracks `count`
*   value => console.log(value)     // effect: side effect
* );
*
* setCount(1); // logs 1 after the next flush
* ```
*
* @example
* ```ts
* createEffect(
*   () => userId(),
*   id => {
*     const ctrl = new AbortController();
*     fetch(`/users/${id}`, { signal: ctrl.signal });
*     return () => ctrl.abort(); // cleanup before next run / disposal
*   }
* );
* ```
*
* @description https://docs.solidjs.com/reference/solid-js/reactivity/create-effect
*/
function createEffect$1(compute, effectFn, options) {
	if (effectFn === void 0) {
		const message = "[MISSING_EFFECT_FN] createEffect requires both a compute function and an effect function. Use `createEffect(() => signal(), value => doWork(value))`. If you want a derived value, use `createMemo`. If you want a one-shot side effect, just call the function directly.";
		emitDiagnostic({
			code: "MISSING_EFFECT_FN",
			kind: "lifecycle",
			severity: "error",
			message
		});
		throw new Error(message);
	}
	effect(compute, effectFn.effect || effectFn, effectFn.error, {
		user: true,
		...options
	});
}
/**
* Creates a reactive computation that runs during the render phase as DOM elements
* are created and updated but not necessarily connected.
*
* Same compute / effect split as `createEffect`, but scheduled inside the render
* queue rather than after it. Reach for this only when authoring renderer
* plumbing (custom DOM bindings, JSX-generated `insert()` / `spread()` calls).
* App code should use `createEffect`.
*
* ```typescript
* createRenderEffect<T>(compute, effectFn, options?: EffectOptions);
* ```
* @param compute a function that receives its previous value and returns a new value used to react on a computation
* @param effectFn a function that receives the new value and is used to perform side effects
* @param options `EffectOptions` -- name, defer, schedule, transparent
*
* @example
* ```ts
* // Custom directive: bind an element's textContent to a reactive source.
* function bindText(el: HTMLElement, source: () => string) {
*   createRenderEffect(
*     () => source(),
*     value => { el.textContent = value; }
*   );
* }
* ```
*
* @description https://docs.solidjs.com/reference/solid-js/advanced/specialized-reactivity/create-render-effect
*/
function createRenderEffect$1(compute, effectFn, options) {
	effect(compute, effectFn, void 0, options);
}
/**
* Schedules `callback` to run **once** after the reactive graph has fully
* settled — i.e. once every pending async read inside the current owner has
* resolved and the queue has flushed. Each call registers a single fire; it
* does not create an ongoing subscription.
*
* The canonical lifecycle primitive in 2.0. Three main usages:
*
* - **Component-level setup-and-teardown** *(the most common shape)*: run
*   setup after the component's first stable render and **return a cleanup
*   function** to dispose it on owner disposal. This is the replacement for
*   the 1.x `onMount` + `onCleanup` pairing — setup and teardown live in one
*   block, and `onCleanup` is no longer the right tool for component
*   bodies. (`onMount` no longer exists in 2.0.)
* - **Post-settle "ready" hook:** run once after a component's first stable
*   render — analytics ping, focus, scroll-into-view, etc. No cleanup needed.
* - **Inside an event handler:** schedule work to run after the action /
*   transition triggered by the event has completed.
*
* Reactive reads inside the callback are *not* tracked — to react to
* subsequent settles, register a new `onSettled` each time.
*
* The callback runs during the settle flush itself, which gives it the same
* write semantics as every other effect-phase scope (the effect half of
* `createEffect`, event handlers):
*
* - **Writes** are queued into the same flush's continuation — dependent memos
*   and effects update before the flush returns — but reads inside the
*   callback keep returning the settled (pre-write) values. A callback never
*   observes its own unsettled write. Functional setters still compose:
*   `set(v => v + 1)` twice increments twice.
* - **`flush()` cannot be called** from inside the callback — the flush is
*   already running (dev throws; production is a no-op). To force a drain
*   after this settle, defer it: `queueMicrotask(() => flush())`.
*
* `onCleanup` is **not** allowed inside the callback — return a cleanup
* function instead. The returned cleanup runs on owner disposal.
*
* A cleanup return is only honored when `onSettled` is called from an **owned**
* scope (e.g. a component body). When it fires out of band from an *unowned*
* scope — an event handler, a tracked effect, or another `onSettled` — there is
* no owner lifecycle to bind a cleanup to; returning one is a dev-mode error
* (and is dropped in production). Use the post-settle/event-handler forms below
* for one-shot work, and keep setup-with-teardown in an owned scope.
*
* @example
* ```tsx
* // Component-level setup + teardown — replaces onMount + onCleanup.
* // Subscribe to an external source on mount, unsubscribe on dispose.
* function useViewportWidth() {
*   const [width, setWidth] = createSignal(window.innerWidth);
*   onSettled(() => {
*     const onResize = () => setWidth(window.innerWidth);
*     window.addEventListener("resize", onResize);
*     return () => window.removeEventListener("resize", onResize);
*   });
*   return width;
* }
* ```
*
* @example
* ```tsx
* // Post-settle "ready" hook — no cleanup needed.
* function Dashboard() {
*   const data = createMemo(async () => fetchData());
*
*   onSettled(() => {
*     analytics.track("dashboard.ready");
*   });
*
*   return <Loading fallback={<Spinner />}><pre>{data()}</pre></Loading>;
* }
* ```
*
* @example
* ```tsx
* // Event-handler — runs after the action settles.
* function SaveButton() {
*   const save = action(function* () {
*     yield api.save();
*   });
*
*   const handleClick = () => {
*     save();
*     onSettled(() => toast("Saved!"));
*   };
*
*   return <button onClick={handleClick}>Save</button>;
* }
* ```
*
* @param callback Function to run; may return a cleanup function that fires
*   on owner disposal
*/
function onSettled(callback) {
	const owner = getOwner();
	owner && !(owner._config & 16) ? trackedEffect(() => untrack(callback), { name: "onSettled" }) : globalQueue.enqueue(2, function fire() {
		if (dirtyQueue._max >= dirtyQueue._min) return globalQueue.enqueue(2, fire);
		if (callback() !== void 0) {
			const message = "[SETTLED_CLEANUP_UNOWNED] onSettled returned a cleanup in an unowned scope; a cleanup can only be honored under an owner. Call your setup helper from an owned scope (e.g. the component body) instead of from inside an event handler, tracked effect, or another onSettled.";
			emitDiagnostic({
				code: "SETTLED_CLEANUP_UNOWNED",
				kind: "lifecycle",
				severity: "error",
				message
			});
			throw new Error(message);
		}
	});
}
function mapArray(list, map, options) {
	const keyFn = typeof options?.keyed === "function" ? options.keyed : void 0;
	const indexes = map.length > 1;
	const wrappedMap = options?.name ? (...args) => {
		setStrictRead(options.name);
		try {
			return map(...args);
		} finally {
			setStrictRead(false);
		}
	} : map;
	const data = {
		_owner: createOwner(),
		_len: 0,
		_list: list,
		_items: [],
		_map: wrappedMap,
		_mappings: [],
		_nodes: [],
		_key: keyFn,
		_rows: keyFn || options?.keyed === false ? [] : void 0,
		_indexes: indexes && options?.keyed !== false ? [] : void 0,
		_byIndex: options?.keyed === false,
		_fallback: options?.fallback
	};
	const node = computed(updateKeyedMap.bind(data), options?.name ? { name: options.name } : void 0);
	node._config &= -33;
	return accessor(node);
}
var pureOptions = { ownedWrite: true };
function trySmallMove(data, newItems, newLen, start) {
	const oldItems = data._items;
	const oldEnd = data._len - 1;
	const srcPos = [];
	const dstPos = [];
	const runs = [];
	let budget = 256;
	let i = start;
	let j = start;
	while (i <= oldEnd && j <= newLen - 1) {
		const oldItem = oldItems[i];
		const newItem = newItems[j];
		if (oldItem === newItem) {
			const from = i;
			do
				j++;
			while (++i <= oldEnd && j < newLen && oldItems[i] === newItems[j]);
			runs.push(from, j - i + from, i - from);
			continue;
		}
		let del = -1;
		let lim = Math.min(32 - srcPos.length, oldEnd - i, budget);
		for (let a = 1; a <= lim; a++) if (oldItems[i + a] === newItem) {
			del = a;
			break;
		}
		budget -= del === -1 ? lim : del;
		let ins = -1;
		lim = Math.min(32 - dstPos.length, newLen - 1 - j, budget);
		for (let a = 1; a <= lim; a++) if (newItems[j + a] === oldItem) {
			ins = a;
			break;
		}
		budget -= ins === -1 ? lim : ins;
		if (del !== -1 && (ins === -1 || del <= ins)) {
			while (del-- > 0) srcPos.push(i++);
			continue;
		}
		if (ins !== -1) {
			while (ins-- > 0) dstPos.push(j++);
			continue;
		}
		if (budget <= 0 || srcPos.length === 32 || dstPos.length === 32) return false;
		srcPos.push(i++);
		dstPos.push(j++);
	}
	for (; i <= oldEnd; i++) {
		if (srcPos.length === 32) return false;
		srcPos.push(i);
	}
	for (; j <= newLen - 1; j++) {
		if (dstPos.length === 32) return false;
		dstPos.push(j);
	}
	return commitSmallMove(data, newItems, newLen, start, srcPos, dstPos, runs);
}
/** PHASE 2 of the small-move path, in its OWN function so that a pass which
* only SCANS and bails (a full replace: the first structural pass of a page,
* typically) compiles nothing but the scan — V8 parses and compiles lazily
* per function, and cold `replace` measured +0.5 ms with both phases in one
* body. Pairs displaced sources with destinations (an unmatched destination
* is a replacement/insertion → general path), then commits: slice() the live
* arrays, copy shifted runs, patch displaced pairs, dispose leftovers. */
function commitSmallMove(data, newItems, newLen, start, srcPos, dstPos, runs) {
	const oldItems = data._items;
	let i;
	let j;
	let consumed;
	if (dstPos.length !== 0) {
		consumed = new Array(srcPos.length);
		for (j = 0; j < dstPos.length; j++) {
			let found = -1;
			for (i = 0; i < srcPos.length; i++) if (!consumed[i] && oldItems[srcPos[i]] === newItems[dstPos[j]]) {
				found = i;
				break;
			}
			if (found === -1) return false;
			consumed[found] = true;
			dstPos[j] = dstPos[j] << 6 | found;
		}
	}
	for (i = 0; i < srcPos.length; i++) {
		const item = oldItems[srcPos[i]];
		if (item === void 0) return false;
		for (j = start - 1; (j = oldItems.indexOf(item, j + 1)) !== -1;) if (!srcPos.includes(j)) return false;
	}
	const oldMappings = data._mappings;
	const oldNodes = data._nodes;
	const mappings = oldMappings.slice(0, newLen);
	const nodes = oldNodes.slice(0, newLen);
	for (let r = 0; r < runs.length; r += 3) {
		const ro = runs[r];
		const rn = runs[r + 1];
		if (ro !== rn) for (let a = 0; a < runs[r + 2]; a++) {
			mappings[rn + a] = oldMappings[ro + a];
			nodes[rn + a] = oldNodes[ro + a];
		}
	}
	for (j = 0; j < dstPos.length; j++) {
		const p = dstPos[j] >> 6;
		const q = srcPos[dstPos[j] & 63];
		mappings[p] = oldMappings[q];
		nodes[p] = oldNodes[q];
	}
	data._mappings = mappings;
	data._nodes = nodes;
	data._len = newLen;
	data._items = newItems;
	for (i = 0; i < srcPos.length; i++) if (consumed === void 0 || !consumed[i]) oldNodes[srcPos[i]].dispose();
	return true;
}
/** Stage a PURE REMOVAL without the key map: when the new window is the old
* window with items dropped, in order (one-item removals, every-nth, the
* table filters), a two-pointer walk lands every survivor in the window
* stage with one key call per item and returns the leavers; a shape that is
* not an ordered subsequence returns null with the node stage cleared, and
* the map path below starts from scratch (it rewrites every window slot of
* `temp` / `rows` / `indexes`, so only `tempNodes`' `!== undefined` probe
* needs the reset). The stage arrays are scratch — nothing live is touched. */
function stageRemoval(data, newItems, start, end, newEnd, temp, tempNodes, rows, indexes) {
	const key = data._key;
	const oldItems = data._items;
	const nodes = data._nodes;
	const removed = [];
	let i = start;
	for (let j = start; j <= newEnd; i++, j++) {
		const nk = key ? key(newItems[j]) : newItems[j];
		while (i <= end && (key ? key(oldItems[i]) : oldItems[i]) !== nk) removed.push(nodes[i++]);
		if (i > end) {
			tempNodes.fill(void 0);
			return null;
		}
		temp[j] = data._mappings[i];
		tempNodes[j - start] = nodes[i];
		if (rows) rows[j - start] = data._rows[i];
		if (indexes) indexes[j - start] = data._indexes[i];
	}
	for (; i <= end; i++) removed.push(nodes[i]);
	return removed;
}
/** Land a staged window into the live bookkeeping arrays in place: shift the
* suffix by `dif` (a loop walked from the side that never overwrites an
* unread slot), take the window from the stage, write survivors' row and
* index signals. Its own function so the general path's body stays under
* the JIT's optimization budget — the inlined commit measured ~10% slower on
* full-window reorders (the small-move note has the same finding). */
function commitWindow(data, newItems, newLen, start, end, newEnd, tempNodes, rows, indexes) {
	const nodes = data._nodes;
	const liveRows = data._rows;
	const liveIndexes = data._indexes;
	const oldLen = data._len;
	const dif = newLen - oldLen;
	let i, j;
	if (dif > 0) {
		nodes.length = newLen;
		if (liveRows) liveRows.length = newLen;
		if (liveIndexes) liveIndexes.length = newLen;
		for (i = oldLen - 1, j = newLen - 1; i > end; i--, j--) {
			nodes[j] = nodes[i];
			if (liveRows) liveRows[j] = liveRows[i];
			if (liveIndexes) liveIndexes[j] = liveIndexes[i];
		}
	} else if (dif < 0) {
		for (i = end + 1, j = newEnd + 1; i < oldLen; i++, j++) {
			nodes[j] = nodes[i];
			if (liveRows) liveRows[j] = liveRows[i];
			if (liveIndexes) liveIndexes[j] = liveIndexes[i];
		}
		nodes.length = newLen;
		if (liveRows) liveRows.length = newLen;
		if (liveIndexes) liveIndexes.length = newLen;
	}
	for (j = start; j <= newEnd; j++) {
		nodes[j] = tempNodes[j - start];
		if (liveRows) writeRow(liveRows[j] = rows[j - start], newItems[j]);
		if (liveIndexes) setSignal(liveIndexes[j] = indexes[j - start], j);
	}
	for (j = newEnd + 1; j < newLen; j++) {
		if (liveRows) writeRow(liveRows[j], newItems[j]);
		if (liveIndexes && dif !== 0) setSignal(liveIndexes[j], j);
	}
}
var writeRow = (row, v) => row._value === v && row._pendingValue === NOT_PENDING || setSignal(row, v);
function updateKeyedMap() {
	this._owner._parentComputed = getOwner();
	let newItems = this._list() || [];
	newItems[$TRACK];
	newItems = shallowView?.(newItems[$TARGET]) ?? newItems;
	const newLen = newItems.length;
	runWithOwner(this._owner, updateKeyedRows.bind(this, newItems, newLen));
	return this._mappings;
}
function updateKeyedRows(list, newLen) {
	const newItems = list.slice(0);
	let i, j, slot, rows, indexes, mapper = this._rows ? this._byIndex ? () => {
		rows[slot] = signal(newItems[j], pureOptions);
		return this._map(accessor(rows[slot]), j);
	} : () => {
		rows[slot] = signal(newItems[j], pureOptions);
		indexes && (indexes[slot] = signal(j, pureOptions));
		return this._map(accessor(rows[slot]), indexes ? accessor(indexes[slot]) : void 0);
	} : this._indexes ? () => {
		const item = newItems[j];
		indexes[slot] = signal(j, pureOptions);
		return this._map(item, accessor(indexes[slot]));
	} : () => {
		const item = newItems[j];
		return this._map(item);
	};
	if (newLen === 0) {
		if (this._len !== 0) {
			this._owner.dispose(false);
			this._nodes = [];
			this._items = [];
			this._mappings = [];
			this._len = 0;
			this._rows && (this._rows = []);
			this._indexes && (this._indexes = []);
		}
		if (this._fallback && !this._mappings.length) {
			this._nodes[0]?.dispose();
			this._mappings[0] = runWithOwner(this._nodes[0] = createOwner(), this._fallback);
		}
	} else if (this._len === 0) {
		const mappings = new Array(newLen);
		const nodes = new Array(newLen);
		rows = this._rows && new Array(newLen);
		indexes = this._indexes && new Array(newLen);
		try {
			for (j = 0; j < newLen; j++) {
				slot = j;
				mappings[j] = runWithOwner(nodes[j] = createOwner(), mapper);
			}
		} catch (err) {
			for (i = 0; i <= j; i++) nodes[i]?.dispose();
			throw err;
		}
		if (this._nodes[0]) this._nodes[0].dispose();
		this._mappings = mappings;
		this._nodes = nodes;
		rows && (this._rows = rows);
		indexes && (this._indexes = indexes);
		this._items = newItems;
		this._len = newLen;
	} else {
		let start, end, newEnd, item, key, newIndices, newIndicesNext, removed, created;
		for (start = 0, end = Math.min(this._len, newLen); start < end && (this._items[start] === newItems[start] || this._rows && compare(this._key, this._items[start], newItems[start])); start++) if (this._rows) writeRow(this._rows[start], newItems[start]);
		for (end = this._len - 1, newEnd = newLen - 1; end >= start && newEnd >= start && (this._items[end] === newItems[newEnd] || this._rows && compare(this._key, this._items[end], newItems[newEnd])); end--, newEnd--);
		if (start === newLen && this._len === newLen) {
			this._items = newItems;
			return;
		}
		if (newLen <= this._len && end - start > 64 && this._rows === void 0 && this._indexes === void 0) {
			const m = start + (newEnd - start >> 1);
			const probe = newItems[m];
			const hi = Math.min(end, m + 32);
			let k = Math.max(start, m - 32);
			while (k <= hi && this._items[k] !== probe) k++;
			if (k <= hi && trySmallMove(this, newItems, newLen, start)) return;
		}
		const dif = newLen - this._len;
		const wLen = newEnd - start + 1;
		const temp = new Array(newLen);
		const tempNodes = new Array(wLen);
		rows = this._rows ? new Array(wLen) : void 0;
		indexes = this._indexes ? new Array(wLen) : void 0;
		const pure = dif < 0 ? stageRemoval(this, newItems, start, end, newEnd, temp, tempNodes, rows, indexes) : null;
		if (pure !== null) {
			if (pure.length !== 0) removed = pure;
		} else {
			newIndices = /* @__PURE__ */ new Map();
			newIndicesNext = new Array(wLen);
			for (j = newEnd; j >= start; j--) {
				item = newItems[j];
				key = this._key ? this._key(item) : item;
				i = newIndices.get(key);
				newIndicesNext[j - start] = i === void 0 ? -1 : i;
				newIndices.set(key, j);
			}
			for (i = start; i <= end; i++) {
				item = this._items[i];
				key = this._key ? this._key(item) : item;
				j = newIndices.get(key);
				if (j !== void 0 && j !== -1) {
					temp[j] = this._mappings[i];
					tempNodes[j - start] = this._nodes[i];
					rows && (rows[j - start] = this._rows[i]);
					indexes && (indexes[j - start] = this._indexes[i]);
					j = newIndicesNext[j - start];
					newIndices.set(key, j);
				} else (removed ??= []).push(this._nodes[i]);
			}
			try {
				for (j = start; j <= newEnd; j++) {
					if (tempNodes[j - start] !== void 0) continue;
					(created ??= []).push(tempNodes[j - start] = createOwner());
					slot = j - start;
					temp[j] = runWithOwner(tempNodes[j - start], mapper);
				}
			} catch (err) {
				if (created) for (i = 0; i < created.length; i++) created[i].dispose();
				throw err;
			}
		}
		for (i = 0; i < start; i++) temp[i] = this._mappings[i];
		for (j = newEnd + 1; j < newLen; j++) temp[j] = this._mappings[j - dif];
		commitWindow(this, newItems, newLen, start, end, newEnd, tempNodes, rows, indexes);
		this._mappings = temp;
		this._len = newLen;
		this._items = newItems;
		if (removed) for (i = 0; i < removed.length; i++) removed[i].dispose();
	}
}
function compare(key, a, b) {
	return key ? key(a) === key(b) : true;
}
var optHooks = null;
function installOptHooks(hooks) {
	optHooks = hooks;
}
var affectsHooks = null;
/**
* Store — plain stores on L2 (plan sec. 31, S1).
*
* A store is a tree of L2 nodes and nothing else carries reactive state:
*
* - **Leaf nodes** (one per tracked-or-written key, lazy; `slotSignal`, one
*   literal): `_value` committed, `_pendingValue` this batch's staging.
* - **Presence nodes** (`in` tracks presence, not value — R13) and the
*   **deep witness** (`deep()` subscribes one node per record).
* - The **container node** `k` (plan sec. 31.3, Q-A): the `$TRACK` node given a
*   value. `_value` is the committed backing, `_pendingValue` the pending
*   backing the draft mutates — so a write to a key nobody reads has a
*   staging home the scheduler owns, and park/commit/revert of the backing
*   is the hold model's, not a fold ledger of the store's. Structural
*   readers (`ownKeys`, iteration, `$TRACK`, `length`, `deep`) subscribe to
*   it; value readers never do — a key with no leaf reads through the
*   container's visible backing without subscribing (R1: node existence is
*   unobservable).
*
* The committed backing (`t.v`) is owned raw (CoW: a user object is shared
* until the first write privatizes it and its ancestor chain). It mutates at
* exactly one moment — the flush's commit (`_storeCommit`), after the
* container node committed its staging. Reads: context-free readers see the
* committed backing until the flush; a pass sees the staging (signal
* parity, RUL-1); the draft reads its own staging.
*
* Perf contracts (plan sec. 31.4): lazy nodes; one literal per node; O(written) per
* setter (`wk`); overlay drafts for large plain records; zero allocation
* for adopted-but-unread objects.
*/
/** Key of the deep-witness slot node (never a user key). */
var $DEEP = Symbol("STORE_DEEP");
/** Pre-shaped constructor for store targets: V8 tips a bare `{}` into
* dictionary mode once ~19 named properties are assigned onto it (the #3044
* `ovl`/`del` fields crossed that line — every trap's field read became a
* hash lookup, a 15% deep-dbmon tick regression). Declaring every field in a
* constructor pre-allocates in-object slots so the map stays fast, with
* headroom for future fields. It is the proxy's handler: the traps live on
* its prototype and read it as `this`. */
function TargetShape(value, parent, parentKey, fam) {
	this.v = value;
	this.ch = value[$TARGET] !== void 0;
	this.pb = null;
	this.n = null;
	this.h = null;
	this.k = null;
	this.dk = null;
	this.u = parent;
	this.pk = parentKey;
	this.px = null;
	this.d = false;
	this.a = false;
	this.sc = 0;
	this.kc = 0;
	this.nc = 0;
	this.hc = 0;
	this._fam = fam;
	this.o = fam !== null && fam.opt === true;
	this.s = false;
	this.ovl = false;
	this.del = null;
	this.wk = null;
}
function createTarget(value, parent, parentKey, fam = parent?._fam ?? null) {
	const t = new TargetShape(value, parent, parentKey, fam);
	t.px = new Proxy(Array.isArray(value) ? [] : {}, t);
	setLookup(value, t);
	return t;
}
function wrap(value, parent = null, parentKey = null, fam = parent?._fam ?? null) {
	if (rawValuesUsed && isRawValue(value)) return value;
	const existing = lookupTarget(value, fam);
	if (existing !== void 0) return existing.px;
	const t = value[$TARGET];
	if (t?.px === value) {
		if (fam === null || t._fam === fam) return value;
		return createTarget(value, parent, parentKey, fam).px;
	}
	return createTarget(value, parent, parentKey, fam).px;
}
/** Unwrap our own proxies to their current backing; leave everything else.
* A projection draft wrapper is registered as its target's alias
* (projection.ts `wrapDraft`) — adopted as a backing, it would forward to
* itself (#3767). */
function unwrapValue(v) {
	if (v == null || typeof v !== "object") return v;
	const t = v[$TARGET];
	if (t !== void 0 && (t.px === v || lookupTarget(v, t._fam) === t) && t.v !== void 0) {
		if (t.ovl) materializePB(t);
		return t.pb ?? t.v;
	}
	return v;
}
var slotNodeEquals = function(a, b) {
	return isEqual(a, b) || sameLogicalSlot(this._host, a, b);
};
function sameKey(a, b) {
	return a === b || a !== a && b !== b;
}
/** The container node's comparator: a staging is a backing (identity — a
* pending backing is never "equal" to the committed one). A guess never
* sits on the container: it is the target's carrier's (optimistic.ts, S2). */
var containerEquals = function(_a, _b) {
	return _a === _b;
};
function sameLogicalSlot(target, a, b) {
	if (a === null || typeof a !== "object" || b === null || typeof b !== "object") return false;
	const at = lookupTarget(a, target._fam);
	return at !== void 0 && at === lookupTarget(b, target._fam);
}
/** Slot nodes whose last subscriber left while they still held a staging:
* released at the commit that resolves it (`drainFolds`). */
var deferredReleases = /* @__PURE__ */ new Set();
function releaseSlot(node) {
	const t = node._host;
	const key = node._key;
	if (key === $TRACK) {
		if (t.k === node) t.k = null;
	} else if (key === $PATCH) return;
	else if (key === $DEEP) {
		if (t.dk === node) t.dk = null;
	} else if (t.n?.[key] === node) {
		delete t.n[key];
		if (--t.nc === 0) t.n = null;
	} else if (t.h?.[key] === node) {
		delete t.h[key];
		if (--t.hc === 0) t.h = null;
	}
	if (t._fam !== null && t.nc === 0 && t.k === null && t.dk === null && t.h === null) t._fam.live.delete(t);
}
/** A node was born on `target`: a family target enters the live index. */
function noteNode(target, node, key) {
	if (target._fam !== null) target._fam.live.add(target);
	markDescendants(target);
	if (affectsHooks !== null) affectsHooks._born(target, node, key);
}
var slotKept = (node) => node._pendingValue !== NOT_PENDING || node._config & 2048 || node._host.k?._config & 256;
setSlotUnobserved((node) => {
	if (slotKept(node)) deferredReleases.add(node);
	else releaseSlot(node);
});
/** A node born while its container has a staging is born from the two
* frames (A29): committed from the committed backing, the staging from the
* pending one — and held by the container's transaction when the container
* is held (#3706: the unit of the hold is the key — a key the batch left
* unchanged stages nothing and holds no one). */
function bornStaged(target, node, staged, key) {
	if (node._equals && node._equals(node._value, staged)) return;
	queuePendingNode(node);
	node._pendingValue = staged;
	const k = target.k;
	if (k === null) return;
	if (laneStageHook && (k._config & 10240) === 2048) holdWithDerive(target, node, txOf(k));
	else if (k._config & 256 && heldKeyChanged(target, key)) {
		const l = txOf(k);
		if (!(k._config & 2048) || l.folded) holdNode(node, resolveTx(l._parent ?? l));
	}
	if (k._config & 4194304) notePromotedWrite(node);
}
function getNode(target, key, accKnown = -1) {
	const nodes = target.n ??= Object.create(null);
	let node = nodes[key];
	if (node === void 0) {
		const pb = target.pb;
		const created = node = slotSignal(committed(target)[key], slotNodeEquals, target, key, accKnown === -1 ? isAccessorKey(pb ?? target.v, key) : accKnown === 1);
		if (pb !== null && !created.acc) bornStaged(target, created, target.del?.has(key) ? void 0 : pb[key], key);
		nodes[key] = node;
		target.nc++;
		noteNode(target, created, key);
	}
	return node;
}
function getHasNode(target, key) {
	const nodes = target.h ??= Object.create(null);
	let node = nodes[key];
	if (node === void 0) {
		const created = node = slotSignal(key in committed(target), isEqual, target, key, false);
		const pb = target.pb;
		if (pb !== null) bornStaged(target, created, key in pb && !target.del?.has(key), key);
		nodes[key] = node;
		target.hc++;
		noteNode(target, created, key);
	}
	return node;
}
/** The container node (plan sec. 31.3): created by the first structural subscription
* or the first write that needs to stage. Its committed value is the
* committed backing. */
function getContainerNode(target) {
	let k = target.k;
	if (k === null) {
		k = target.k = slotSignal(target.v, containerEquals, target, $TRACK, false);
		noteNode(target, k, $TRACK);
		if (target.pb !== null && !directCommit) {
			k._value = preBatch(target);
			k._pendingValue = target.pb;
			queuePendingNode(k);
		}
	}
	return k;
}
/** Q-A's escape hatch (plan sec. 33; measured plan sec. 41.4): a staging needs the container
* node as its home only when something can read the frame through it — a
* structural subscriber (the node exists), lane work (the staging is the
* lane's), a pass outside a flush (its write is promoted at the pass's end,
* A28 (4)), or a derive a transaction holds (the staging is the derive's,
* `holdWithDerive`). Otherwise the backing and the fold queue are the whole
* staging: nothing allocates, nothing is swept at the commit (dbmon's tick
* re-created, queued, swept and dropped ~7000 container nodes). If the
* flush parks, the seam materializes and holds the node then
* (`storeParkHook`) — the one case the staging home exists for. */
function stageOn(target, pb) {
	if (target.k === null && passLane === null && (context === null || globalQueue._running) && !deriveHolds(target)) return;
	const k = getContainerNode(target);
	if (k._pendingValue === NOT_PENDING) queuePendingNode(k);
	k._pendingValue = pb;
	if (context !== null) notePromotedWrite(k);
	if (target._fam !== null && !userWrite) holdWithDerive(target, k);
}
/** The projection's derive is held by a transaction and this is its own
* write (not a user setter's): the staging is the derive's (`holdWithDerive`). */
function deriveHolds(target) {
	const fw = target._fam?.node;
	return fw != null && !userWrite && (fw._config & 256) !== 0;
}
var storePark = (t) => {
	for (let i = 0; i < foldList.length; i++) {
		const target = foldList[i];
		if (target.k === null && target.pb !== null) holdNode(getContainerNode(target), t);
	}
	optHooks?.park(t);
};
var deepUsed = false;
function bumpDeep(t) {
	if (t.dk !== null) setSignal(t.dk, 1);
}
/** The structural readers' one notification: a membership/arrangement
* change on the container (the staging is already on the node; `setSignal`
* re-stages the same backing and walks the subscribers — and, on later
* steps, routes a held or lane-owned container the way any node is). */
function notifyContainer(k, pb) {
	if ((k._config & 10240) === 10240) setSignal(k, pb);
	else {
		if (k._config & 256) joinFuture(txOf(k));
		if (snapshotCaptureActive) captureWriteSnapshot(k, k._value);
		insertSubs(k);
		schedule();
	}
}
function storeRoot(target) {
	let root = target;
	while (root.u !== null) root = root.u;
	return root;
}
var hasOwn$1 = Object.prototype.hasOwnProperty;
var protoOf = Object.getPrototypeOf;
var setProto = Object.setPrototypeOf;
var lookupGetter = Object.prototype.__lookupGetter__;
var lookupSetter = Object.prototype.__lookupSetter__;
var propertyIsEnumerable$1 = Object.prototype.propertyIsEnumerable;
function isOwnAccessor(src, key) {
	return hasOwn$1.call(src, key) && (lookupGetter.call(src, key) !== void 0 || lookupSetter.call(src, key) !== void 0);
}
function isAccessorKey(src, key) {
	return isOwnAccessor(src, key) || key !== "__proto__" && !hasOwn$1.call(src, key) && lookupGetter.call(src, key) !== void 0;
}
/** Shallow clone into store ownership. Plain data (grade 2) spreads; anything
* else copies descriptors (accessors kept, everything made configurable). */
function cloneRaw(source, t) {
	t.sc || scanAccessorsOnce(t);
	if (t.sc === 2) {
		const clone = { ...source };
		clone[$OWNER] = t;
		return clone;
	}
	let clone;
	if (!t.a && t.kc <= source.length + 1 && protoOf(source) === Array.prototype) clone = source.slice();
	else {
		const descs = Object.getOwnPropertyDescriptors(source);
		for (const key of Reflect.ownKeys(descs)) {
			const d = descs[key];
			if (key === "length" && Array.isArray(source)) continue;
			d.configurable = true;
			if (!d.get && !d.set) d.writable = true;
			else t.a = true;
		}
		clone = Object.defineProperties(Array.isArray(source) ? setProto([], protoOf(source)) : Object.create(protoOf(source)), descs);
	}
	clone[$OWNER] = t;
	return clone;
}
/** Wide plain clone (many keys): null-prototype build, then reset. */
function wideClone(source, t) {
	const clone = Object.create(null);
	for (const key of Reflect.ownKeys(source)) clone[key] = source[key];
	setProto(clone, Object.prototype);
	clone[$OWNER] = t;
	return clone;
}
function copyOwn(to, from, key) {
	const d = Object.getOwnPropertyDescriptor(from, key);
	if (d.get || d.set || !d.enumerable || !d.writable || !d.configurable) Object.defineProperty(to, key, d);
	else to[key] = d.value;
}
/** One descriptor scan per container (grade 1/2, `a`, `kc`). */
function scanAccessorsOnce(target) {
	const src = target.v;
	const keys = Reflect.ownKeys(src);
	let plain = protoOf(src) === Object.prototype;
	for (const key of keys) {
		if (isOwnAccessor(src, key)) {
			target.a = true;
			plain = false;
			break;
		}
		if (plain && !propertyIsEnumerable$1.call(src, key)) plain = false;
	}
	target.sc = plain ? 2 : 1;
	target.kc = keys.length;
	return !target.a;
}
var OVERLAY_MIN_KEYS = 32;
var OVERLAY_REBUILD_MAX_KEYS = 1024;
var OVERLAY_REBUILD_MIN_ADDS = 16;
var WK_ALL = /* @__PURE__ */ new Set();
var plainProto = (o) => {
	const p = protoOf(o);
	return p === Object.prototype || p === Array.prototype || p === null;
};
/** An overlay with many adds (or any delete) rebuilds the committed
* container at flatten so its shape stays fast (#3689). */
function overlayRebuilds(t, pb) {
	if (t.kc > OVERLAY_REBUILD_MAX_KEYS) return false;
	if (t.del?.size) return true;
	const wk = t.wk;
	if (wk !== null && wk !== WK_ALL && wk.u === void 0 && wk.size <= OVERLAY_REBUILD_MIN_ADDS) return false;
	const v = t.v;
	let adds = 0;
	for (const key of Reflect.ownKeys(pb)) if (!hasOwn$1.call(v, key) && ++adds > OVERLAY_REBUILD_MIN_ADDS) return true;
	return false;
}
/** Downgrade an overlay to a real clone (a consumer needs a container). */
function materializePB(target) {
	const pb = target.pb;
	if (!target.ovl) return pb;
	const clone = overlayOnto(target, target.sc === 2 ? wideClone(target.v, target) : cloneRaw(target.v, target), pb);
	target.pb = clone;
	if (target.k?._pendingValue === pb) target.k._pendingValue = clone;
	return clone;
}
/** The batch's pending backing, created on the first draft write: an overlay
* of an owned plain-data record above the key threshold, a clone otherwise.
* Staged on the container node (the scheduler owns its lifetime) and queued
* for the fold at the flush's commit. */
function ensurePB(target) {
	let pb = target.pb;
	if (optHooks !== null && target.o && userWrite && !pendingNotify.has(target)) return target.pb = optHooks.draft(target);
	if (pb !== null && !isOwned(pb)) {
		pb = target.pb = cloneRaw(pb, target);
		const k = target.k;
		if (k !== null && (!(k._config & 256) || txOf(k) === flushTransaction)) k._pendingValue = pb;
	} else if (pb === null) {
		const v = target.v;
		if (!directCommit) queueFold(target);
		if (!target.ch && !Array.isArray(v) && (target.sc !== 0 ? !target.a : scanAccessorsOnce(target)) && target.kc > OVERLAY_MIN_KEYS && isOwned(v)) {
			pb = target.pb = Object.create(v);
			target.ovl = true;
		} else try {
			pb = target.pb = cloneRaw(v, target);
		} catch (e) {
			if (!(e instanceof NotReadyError)) throw e;
			devWriteThroughLoading(target);
			return {};
		}
		if (!directCommit) stageOn(target, pb);
	}
	return pb;
}
/** Privatize `target`'s committed backing (and its ancestor chain — a shared
* parent cannot point at an owned child). Not a reactive event. */
function privatizeCommitted(target) {
	if (isOwned(target.v)) return;
	const before = target.v;
	target.v = cloneRaw(before, target);
	target.ch = false;
	if (target.u) {
		privatizeCommitted(target.u);
		const pv = target.u.v;
		const slot = parentSlotKey(target, before);
		if (pv[slot] === before) pv[slot] = target.v;
	}
}
/** The key this target sits under in its parent — re-resolved by identity
* when an array parent moved it (#3282). Not searched when the slot already
* holds this target's backing (a parent adopted whole carries its children's
* new raws before the children fold — the miss was O(rows) per changed row
* of a keyed reconcile). */
function parentSlotKey(target, expected) {
	const pk = target.pk;
	const pv = target.u.v;
	if (pv[pk] === expected || pv[pk] === target.v || !Array.isArray(pv)) return pk;
	const at = pv.indexOf(expected);
	if (at === -1) return pk;
	target.pk = at;
	return at;
}
/** Overlay flatten (#3044): own keys onto the owned committed backing in
* place — the backing keeps its identity. */
function flattenOverlay(t, pb) {
	privatizeCommitted(t);
	overlayOnto(t, t.v, pb);
}
/** An overlay's own keys and deletions onto `to` (the two are disjoint: a
* write un-deletes its key); the overlay is closed. */
function overlayOnto(t, to, pb) {
	for (const key of Reflect.ownKeys(pb)) t.sc === 2 ? to[key] = pb[key] : copyOwn(to, pb, key);
	if (t.del !== null) {
		for (const key of t.del) delete to[key];
		t.kc -= t.del.size;
		t.del = null;
	}
	t.ovl = false;
	return to;
}
/** Adoption (a setter's returned replacement; reconcile and projection
* landings in S3): the incoming object becomes the backing by reference at
* the fold — no clones, no user-object mutation, ownership resets to
* shared. It is the container's staging until then (signal parity: a
* handler reads the committed frame until the flush; a hold keeps it
* staged with the rest). The nodes are told now, diffed against the view
* they were LAST told (#3296): the draft's pending backing when one
* preceded the adoption this batch — its node writes were real, and the
* adoption's re-stage cancels or confirms each — else the committed
* backing. */
function adoptPB(target, incoming, notify = true) {
	if (!directCommit) queueFold(target);
	let base;
	if (target.pb !== null) {
		if (target.ovl) materializePB(target);
		base = target.pb;
	} else base = target.v;
	if (userWrite && target.k?._config & 256 && !Array.isArray(base)) for (const key in {
		...base,
		...incoming
	}) deferredReleases.add(getNode(target, key));
	if (directCommit) {
		target.pb = null;
		if (target.k !== null) target.k._value = incoming;
	} else {
		target.pb = incoming;
		stageOn(target, incoming);
	}
	target.v = incoming;
	target.ch = incoming[$TARGET] !== void 0;
	target.ovl = false;
	target.del = null;
	target.sc = 0;
	target.a = false;
	target.wk = null;
	if (incoming[$OWNER]?._fam === target._fam) incoming[$OWNER] = target;
	else setLookup(incoming, target);
	if (optHooks !== null && target.o) optHooks.judge(target, incoming);
	if (notify && base !== incoming) notifyFold(target, base, incoming);
}
/** The fold queue: the targets with a batch open (`pb !== null` IS the
* membership — a target is queued exactly while it carries a staging; the
* drain skips one already folded), in two reusable arrays. Nothing here
* allocates per batch once warm: a dbmon tick queues ~7000 containers, and
* a map built and drained per tick cost ~540 KB of table allocation — most
* of the tick's young-generation GC, and the whole of its gap to `next`
* (plan sec. 41.5).
*
* Beside each target, its PRE-BATCH committed backing — `t.v` as the batch
* opened on it (`foldOlds`, parallel to `foldList`). That one record is the
* fold's base in every case: a draft's backing does not move until the fold
* (so the record is `t.v` still), an adoption swaps it eagerly (the record
* is the frame committed readers keep), a mid-batch privatization or a
* draft over an adopted raw moves it again (the record is what the batch
* started from, which is all the fold wants to know). The record lives
* exactly as long as the batch: a weak map keyed by target kept every
* container's LAST adopted-away backing alive until its next adoption —
* for a keyed reconcile, the whole previous tree promoted out of the
* nursery every tick (the saturated listened-paths shape ran 15–25% over
* the fork, all of it this; plan sec. 43.2) — and for a store adopted
* once, for its lifetime.
*
* The target carries no slot for its record,
* so a lookup by target (`preBatch`: a container node born onto an open
* staging, a committed-frame read of a node-less staging, a park) indexes
* the list through a map built on first use per batch — the drain itself
* walks the two lists in step and never builds it. */
var foldList = [];
var foldOlds = [];
var foldSpare = [];
var foldOldsSpare = [];
var foldIndex = null;
/** Before the staging is set and before an adoption swaps the backing. */
function queueFold(target) {
	if (target.pb !== null) return;
	schedule();
	if (foldIndex !== null) foldIndex.set(target, foldList.length);
	foldList.push(target);
	foldOlds.push(target.v);
}
/** The committed backing before this batch (valid while `pb !== null`). */
function preBatch(t) {
	if (foldIndex === null) {
		foldIndex = /* @__PURE__ */ new Map();
		for (let i = 0; i < foldList.length; i++) foldIndex.set(foldList[i], i);
	}
	const at = foldIndex.get(t);
	return at === void 0 ? t.v : foldOlds[at];
}
/** The flush committed its pending nodes: fold every pending backing whose
* container node committed (its staging is gone — `_value` is the backing
* now) into the committed home; one a later step holds (its node still
* staged) waits for the flush that commits it. Then the deferred slot
* releases. */
function drainFolds() {
	if (foldList.length !== 0) {
		const list = foldList;
		const olds = foldOlds;
		foldList = foldSpare;
		foldOlds = foldOldsSpare;
		foldSpare = list;
		foldOldsSpare = olds;
		foldIndex = null;
		for (let i = 0; i < list.length; i++) {
			const t = list[i];
			if (t.pb === null) continue;
			const k = t.k;
			if (k !== null && k._pendingValue !== NOT_PENDING) {
				foldList.push(t);
				foldOlds.push(olds[i]);
			} else foldTarget(t, olds[i]);
		}
		list.length = 0;
		olds.length = 0;
	}
	if (deferredReleases.size !== 0) {
		for (const node of deferredReleases) if (node._subs === null && !slotKept(node)) {
			deferredReleases.delete(node);
			releaseSlot(node);
		}
	}
}
/** Core asks: is a slot node's truth in flight? Its family's derive is —
* lanes (A17, #2864: a guess mid-refetch stands in for the flight) and
* marks (an ambient `affects()` over a declared reload lives to the
* landing) read it. */
GlobalQueue._slotFlight = (n) => {
	return ((n._host?._fam)?.node?._statusFlags & 1) !== 0;
};
installStoreHooks(storePark, () => {
	drainFolds();
	optHooks?.sweep();
});
/** The store half of `affects()` (store/affects.ts) makes its marks' nodes
* and walks records through these: it never imports the engine. */
GlobalQueue._storeNode = getNode;
GlobalQueue._storeWrappable = isWrappable;
/** A projection's creation run commits directly (a memo's first value is
* its `_value`, not a staging): the draft still writes a clone of the seed,
* nothing is staged on the nodes, and the setter's exit folds the touched
* containers at once. Only the synchronous first run. */
var directCommit = false;
function runDirect(fn) {
	const was = directCommit;
	directCommit = true;
	try {
		fn();
	} finally {
		directCommit = was;
	}
}
/** Fold one target's pending backing into its committed home. */
function foldTarget(t, old) {
	{
		const k = t.k;
		const pb = t.pb;
		if (pb !== null) {
			if (pb === t.v);
			else if (t.ovl && (t.v !== old || !overlayRebuilds(t, pb) && k?._x?._snapshotValue !== old)) flattenOverlay(t, pb);
			else if (t.v !== old) {
				privatizeCommitted(t);
				const v = t.v;
				const wk = t.wk;
				if (wk !== null && wk !== WK_ALL) for (let w = wk; w !== void 0; w = w.u) for (const key of w) if (hasOwn$1.call(pb, key)) copyOwn(v, pb, key);
				else delete v[key];
				else {
					for (const key of Reflect.ownKeys(pb)) if (key !== $OWNER) copyOwn(v, pb, key);
					for (const key of Reflect.ownKeys(old)) if (key !== $OWNER && !hasOwn$1.call(pb, key)) delete v[key];
				}
			} else {
				t.v = t.ovl ? materializePB(t) : pb;
				t.ch = t.v[$TARGET] !== void 0;
			}
			t.pb = null;
			t.wk = null;
		}
		if (k !== null) {
			if (k._subs === null) t.k = null;
			else k._value = t.v;
		}
		if (t.v !== old && t.u) {
			const slot = parentSlotKey(t, old);
			if (t.u.v[slot] === old) {
				privatizeCommitted(t.u);
				t.u.v[slot] = t.v;
			}
		}
	}
}
/** A user setter wrote a key whose staging is a derivation another
* transaction holds (A34 (3), #3612): the hold re-derives over the write. */
var heldDerivationHit = false;
/** The open setter is a USER'S (`storeSetter(…, guard = true)`), not the
* derive's draft or landing. */
var userWrite = false;
/** A hold whose staging the outermost user setter read from its draft (#5046). */
var draftReadTx = null;
/** Is the open setter a user's? (reconcile.ts: a user's reconcile on an
* optimistic family writes the draft.) */
function userWriting() {
	return userWrite;
}
function heldDerivation(t, node, key) {
	if (t._fam === null || !userWrite) return false;
	if (node !== void 0) return (node._config & 262400) === 256 && txOf(node) !== flushTransaction;
	const k = t.k;
	return k !== null && (k._config & 256) !== 0 && txOf(k) !== flushTransaction && heldKeyChanged(t, key);
}
/** Setter exit: one node write per changed observed key (the leaves stage
* like signals — holds and lanes engage here on later steps), presence and
* deep witnesses, and the container when membership changed. */
function notifyWrites(t) {
	let pb = t.pb;
	if (pb === null) return;
	if (optHooks !== null && t.o) {
		if (userWrite) {
			t.pb = null;
			t.wk = null;
			t.pb = optHooks.writes(t, pb);
			return;
		}
		optHooks.pair(t, pb);
		optHooks.judge(t, pb);
	}
	const old = t.v;
	if (DEV$1.hooks.onStoreNodeUpdate) {
		if (t.ovl) materializePB(t);
		pb = t.pb;
		for (const key of Reflect.ownKeys(pb)) {
			if (Array.isArray(pb) && key === "length" || key === $OWNER) continue;
			const ov = old[key];
			const nv = pb[key];
			if (!isEqual(ov, nv)) DEV$1.hooks.onStoreNodeUpdate(t.px, key, nv, ov);
		}
		for (const key of Reflect.ownKeys(old)) {
			if (key in pb || key === $OWNER) continue;
			DEV$1.hooks.onStoreNodeUpdate(t.px, key, void 0, old[key]);
		}
	}
	const nodes = t.n;
	const wk0 = t.wk;
	const writtenKeys = wk0 === WK_ALL || t.a === true || !plainProto(t.ovl ? t.v : pb) ? null : wk0;
	if (t._fam !== null && !heldDerivationHit && writtenKeys !== null) {
		for (const key of writtenKeys) if (heldDerivation(t, nodes?.[key], key)) {
			heldDerivationHit = true;
			break;
		}
	}
	if (nodes !== null) {
		const keys = writtenKeys ?? Reflect.ownKeys(nodes);
		for (const key of keys) {
			const node = nodes[key];
			if (node === void 0) continue;
			let own = false;
			if (node.acc === true || (own = hasOwn$1.call(pb, key)) && lookupGetter.call(pb, key) !== void 0) {
				node.acc = isAccessorKey(pb, key);
				const od = Object.getOwnPropertyDescriptor(old, key);
				const nd = Object.getOwnPropertyDescriptor(pb, key);
				if (!nd || nd.get || nd.set) {
					if (od?.get !== nd?.get || od?.set !== nd?.set || od?.value !== nd?.value) setSignal(node, () => FORCE);
					continue;
				}
				if (od?.get || od?.set || !isEqual(od?.value, nd.value)) setSignal(node, () => nd.value);
				continue;
			}
			const nv = own || !(t.del?.has(key) || key === "__proto__") ? pb[key] : void 0;
			if (optHooks !== null && t.o && optHooks.covers(t, key, false)) {
				coveredSet(node, nv);
				continue;
			}
			setSignal(node, () => nv);
			if (t._fam !== null) {
				if (!userWrite) {
					node._config &= ~CONFIG_MANUAL_WRITE;
					holdWithDerive(t, node);
				} else node._config |= CONFIG_MANUAL_WRITE;
			}
		}
	}
	const has = t.h;
	if (has !== null) {
		const keys = writtenKeys ?? Reflect.ownKeys(has);
		for (const key of keys) {
			const node = has[key];
			if (node !== void 0) {
				if (optHooks !== null && t.o && optHooks.covers(t, key, true)) {
					coveredSet(node, key in pb && !t.del?.has(key));
					continue;
				}
				setSignal(node, key in pb && !t.del?.has(key));
				if (t._fam !== null && !userWrite) holdWithDerive(t, node);
			}
		}
	}
	if (deepUsed && t.dk !== null) {
		if (t.del?.size) bumpDeep(t);
		else for (const key of writtenKeys ?? Reflect.ownKeys(pb)) {
			if (key === $OWNER) continue;
			const nv = pb[key];
			const ov = old[key];
			if (nv !== null && typeof nv === "object" ? !targetsEqual(ov, nv) : !isEqual(ov, nv)) {
				bumpDeep(t);
				break;
			}
		}
	}
	const k = t.k;
	if (k !== null && (k._subs !== null || k._config & 2048)) {
		let changed;
		if (t.ovl) {
			changed = !!t.del?.size;
			if (!changed) {
				for (const key of Reflect.ownKeys(pb)) if (!hasOwn$1.call(old, key)) {
					changed = true;
					break;
				}
			}
		} else changed = Array.isArray(pb) && Array.isArray(old) ? arrayStructureChanged(old, pb) : membershipChanged(old, pb);
		if (changed) notifyContainer(k, pb);
	}
}
/** A covered leaf records the truth and says nothing (S2). A staging it
* was born with or held from an older landing (`bornStaged`) is that older
* truth: the hold's commit lands this one, never the older one once the
* guess ends (#4904). */
function coveredSet(node, v) {
	node._value = v;
	if (node._pendingValue !== NOT_PENDING) node._pendingValue = v;
}
/** Accessor-node wake sentinel: readers re-run and re-invoke the getter. */
var FORCE = Symbol();
/** Two raws that wrap to the same target are the same logical value. */
function targetsEqual(ov, nv) {
	if (ov === null || typeof ov !== "object" || nv === null || typeof nv !== "object") return false;
	const ot = lookupTarget(ov, null);
	return ot !== void 0 && ot === lookupTarget(nv, null);
}
/** Positional identity IS content for arrays (R15). */
function arrayStructureChanged(old, neu) {
	if (old.length !== neu.length) return true;
	for (let i = 0; i < neu.length; i++) {
		const ov = old[i];
		const nv = neu[i];
		if (!isEqual(ov, nv) && !targetsEqual(ov, nv)) return true;
	}
	return false;
}
function membershipChanged(old, neu) {
	const nk = Reflect.ownKeys(neu);
	if (Reflect.ownKeys(old).length - +isOwned(old) !== nk.length - +isOwned(neu)) return true;
	for (const key of nk) if (key !== $OWNER && !(key in old)) return true;
	return false;
}
/** An adoption's leaf write. A derive's pass that is a lane's work (a
* display-ahead pass, F-6) writes the lane's derivation (D-25), as its draft
* writes do (`notifyWrites` → `holdWithDerive`): the lane's value, the
* committed value — and a truth a transaction holds beneath — untouched
* (#4631: staged into the hold instead, the leaf showed the screen beside a
* container showing the lane). */
function leafSet(node, v) {
	const t = node._host;
	if (optHooks !== null && t.o && optHooks.covers(t, node._key, t.h?.[node._key] === node)) {
		coveredSet(node, typeof v === "function" ? v() : v);
		return;
	}
	setSignal(node, v);
	if (passLane !== null && !userWrite && node._host._fam !== null) holdWithDerive(node._host, node);
}
/** One leaf's notification for an adoption diff (descriptor-aware). */
function notifyKeyDiff(node, key, old, neu, probe = true) {
	if (node.acc === true || probe && hasOwn$1.call(neu, key) && lookupGetter.call(neu, key) !== void 0) {
		node.acc = isAccessorKey(neu, key);
		const od = Object.getOwnPropertyDescriptor(old, key);
		const nd = Object.getOwnPropertyDescriptor(neu, key);
		if (!nd || nd.get || nd.set) {
			if (od?.get !== nd?.get || od?.set !== nd?.set || od?.value !== nd?.value) leafSet(node, () => FORCE);
			return;
		}
		const ov = od?.value;
		const nv = nd?.value;
		if (od?.get || od?.set || !isEqual(ov, nv) && !targetsEqual(ov, nv)) leafSet(node, typeof nv === "function" ? () => nv : nv);
	} else {
		const ov = old[key];
		const nv = neu[key];
		if (old[$TARGET] || !isEqual(ov, nv) && !targetsEqual(ov, nv)) leafSet(node, typeof nv === "function" ? () => nv : nv);
	}
}
function hasAccessorFlag(node) {
	return node.acc === true;
}
/** One leaf's notification when the caller already has both values. */
function notifyKeyValue(node, key, ov, nv, old, neu) {
	if (node.acc === true) {
		notifyKeyDiff(node, key, old, neu, false);
		return;
	}
	if (!isEqual(ov, nv) && !targetsEqual(ov, nv)) leafSet(node, typeof nv === "function" ? () => nv : nv);
}
/** The structural half of an adoption's notifications (reconcile does the
* leaves itself): presence by `in`, the container by membership. Presence
* is DIFFED `old` → `neu` like the leaves (#3743): a presence node is
* written only where `in` changed between the view it was last told
* (#3296) and the adoption — `setSignal` joins a held node's transaction
* before its equality gate (A34 (1)), so repeating an unchanged absence to
* a node an action holds would make the whole tick the action's (an
* unrelated `a.value` stayed stale until the action settled). A real
* change still writes, and on a held node still proposes. A live chained
* `old` (a store proxy, §7b) reflects the inner store, not what the node
* was last told — written unconditionally, as before; its container too
* (#4361).
*
* The container is told of an arrangement change when it has structural
* subscribers OR carries an arrangement guess (S4): for a guessed
* container the write is the landing that judges the guess (Q-D, plan
* sec. 39 — confirm, supersede, or hold beneath), not a subscriber
* notification, and a landing whose truth changed no guessed key's value
* or presence (a newer question's rows beneath an optimistic push) still
* answers the arrangement — before, only the presence write reached the
* lane, by accident of being unconditional. */
function notifyFoldTail(t, old, neu) {
	const has = t.h;
	const live = old[$TARGET];
	if (has !== null) {
		for (const key of Reflect.ownKeys(has)) if (live || key in old !== key in neu) leafSet(has[key], key in neu);
	}
	const k = t.k;
	if (k !== null && (k._subs !== null || k._config & 2048)) {
		if (live || (Array.isArray(neu) && Array.isArray(old) ? arrayStructureChanged(old, neu) : membershipChanged(old, neu))) notifyContainer(k, neu);
	}
}
/** An adoption's notifications: every node of the target, diffed `old` →
* `neu` (value nodes by key, presence by `in`, the container by
* membership, the deep witness by identity). */
function notifyFold(t, old, neu) {
	if (deepUsed && t.dk !== null && old !== neu) bumpDeep(t);
	const nodes = t.n;
	if (nodes !== null) for (const key of Reflect.ownKeys(nodes)) notifyKeyDiff(nodes[key], key, old, neu);
	notifyFoldTail(t, old, neu);
}
var writing = 0;
/** Roots of the stores with an open setter: reads of THEIR drafts are the
* writer's (no tracking, pending backing served); every other store reads
* normally — a derive's external reads are its dependencies (#3037). */
var writeScopes = null;
var pendingNotify = /* @__PURE__ */ new Set();
function scopeKey(target) {
	if (target._fam !== null) return target._fam;
	let t = target;
	while (t.u !== null) t = t.u;
	return t;
}
function inDraft(target) {
	return writeScopes !== null && writeScopes.has(scopeKey(target));
}
/** Shallow store: values served verbatim (a nested store proxy still wraps
* into the family so writes stay isolated). */
function serveShallow(target, key, v) {
	if (v !== null && typeof v === "object" && v[$TARGET] !== void 0) return draftServe(target, wrap(v, target, key));
	return v;
}
/** A child proxy served to a draft joins the draft's scope. */
function draftServe(target, proxy) {
	if (writeScopes !== null && inDraft(target)) {
		const ct = proxy?.[$TARGET];
		if (ct?.v !== void 0) writeScopes.add(scopeKey(ct));
	}
	return proxy;
}
/** The committed backing: the container node's committed value while a
* batch is staged on it (an adoption swaps `t.v` eagerly — INTERNALS §3,
* "adoption is eager by contract" — and the node keeps the frame committed
* readers under a hold still see), `t.v` otherwise. */
function committed(t) {
	const k = t.k;
	if (k !== null) return k._pendingValue !== NOT_PENDING ? k._value : t.v;
	return t.pb !== null ? preBatch(t) : t.v;
}
/** The pass that sees this flush's staging (signal parity — `read()`'s
* staged arm): the computation running (`context`, never the owner — a
* handler, an effect callback or `onSettled` has an owner but no pass),
* unless it is a frame reader (children-forbidden, A32). Null = the
* committed frame. */
function stagingReader() {
	let c = context;
	if (c === null) return null;
	if (c._root) c = c._parentComputed ?? null;
	return c === null || c._config & 16 ? null : c;
}
/** The backing a read serves (RUL-1, signal parity): the draft and the write
* override read the pending backing; a tracked reader reads it too — only
* for presence and descriptors, its leaf (born from the two frames) decides
* the value through core; a context-free or frame reader the committed
* backing; a pass reading UNTRACKED asks the container node — `read()`
* without a link: the node's value is the backing, chosen by the hold rules
* (a render effect outside the parking flush sees committed and re-derives
* at the landing; a memo joins the future; a staging is marked read). */
/** The backing a read of `target` is served from — the truth (committed,
* or the staging a pass may see). An optimistic family's lane values are
* NOT composed here: a guessed key always has its node, and the node is
* what serves its value (`nodeValue`); presence and enumeration compose
* per key / per walk (`optimisticHas`, `enumerationSource`). */
function readSource(target, key, shape = false) {
	if (optHooks !== null && userWrite && target.o && !pendingNotify.has(target) && inDraft(target)) {
		const draft = ensurePB(target);
		pendingNotify.add(target);
		return draft;
	}
	const pb = target.pb;
	if (pb === null) return target.v;
	if (inDraft(target) || writeOverride) {
		if (userWrite !== writeOverride) {
			const leaf = key !== void 0 ? target.n?.[key] : void 0;
			const k = leaf ?? target.k;
			if (k != null && (k._config & 2304) === 256 && (leaf !== void 0 || key === void 0 || heldKeyChanged(target, key))) userWrite ? draftReadTx = txOf(k) : joinPassTx(txOf(k));
		}
		return pb;
	}
	const k = target.k;
	if (key !== void 0) {
		const leaf = target.n?.[key];
		if (leaf?._config & 2048 && k?._x?._transaction !== (leaf._x._transaction || 0)) return committed(target);
	}
	const held = k !== null && (k._config & 256) !== 0;
	if (held && key !== void 0 && !heldKeyChanged(target, key, shape)) return pb;
	const c = stagingReader();
	if (c === null) {
		if (getObserver() !== null) return pb;
		if (familyAhead(target)) return pb;
		if (verdict === null || !held && key !== void 0 && !keyChanged(target, key, shape)) return held ? k._value : target.v;
		return k === null ? committed(target) : read(k);
	}
	if (!held) {
		if (c._flags & 16384 && !(c._config & 32784)) return pb;
		if (key !== void 0 && !keyChanged(target, key, shape)) return committed(target);
		if (k === null) {
			if (c._config & 32768 && stagedScreen(c)) return committed(target);
			stagedRead(c);
			return pb;
		}
	}
	return untrack(() => read(k));
}
/** Did the HELD staging (the container node's, not a mainline layer above
* it) change `key`? */
function heldKeyChanged(target, key, shape = true) {
	return changedBetween(target, target.k._value, target.k._pendingValue, key, shape) && !adoptChild(target, key);
}
/** The values of a held frame, built once per frame: neither the committed
* frame nor the held staging changes while the hold stands (a draft writes a
* clone), so the set stays true for every first read of the hold. */
var frameRaws = /* @__PURE__ */ new WeakMap();
function rawsOf(frame) {
	let raws = frameRaws.get(frame);
	if (raws === void 0) frameRaws.set(frame, raws = new Set(Object.values(frame)));
	return raws;
}
/** The same row at a slot, as the adoption pairs rows (reconcile.ts): two
* objects whose keys agree — positionally for an unkeyed family. */
function sameRow(pv, nv, keyFn) {
	return pv !== null && typeof pv === "object" && nv !== null && typeof nv === "object" && (keyFn === null || sameKey(keyFn(pv), keyFn(nv)));
}
/** A key of a held adoption whose old and new values are the same row that
* nothing had proxied when the adoption ran, so `descend` never paired
* them: paired now, as it would have been (#3712) — one target, the old
* raw its committed frame, the new raw its staging, held by the same
* transaction. Both raws resolve to it, so the slot reads as unchanged and
* the row's own leaves decide: `id` the same in both frames holds no one,
* `version` holds. A record's keys pair by name; an array's by the family's
* key — without a family the pairing is not known here and the hold stands. */
function adoptChild(target, key) {
	const k = target.k;
	const old = k._value;
	const ov = old[key];
	const nv = k._pendingValue[key];
	const keyFn = Array.isArray(old) ? target._fam?.key : null;
	if (target.s || keyFn === void 0 || !sameRow(ov, nv, keyFn) || !isWrappable(ov) || !isWrappable(nv) || Array.isArray(ov) !== Array.isArray(nv) || lookupTarget(ov, target._fam) !== void 0 || lookupTarget(nv, target._fam) !== void 0 || rawsOf(old).has(nv) || rawsOf(k._pendingValue).has(ov)) return false;
	const ct = wrap(ov, target, key)[$TARGET];
	if (ct?.v !== ov) return false;
	adoptPB(ct, nv, false);
	holdNode(getContainerNode(ct), txOf(k));
	return true;
}
/** A family target's unheld staging, read with no pass (a handler). */
function familyAhead(target) {
	return target._fam !== null && context === null && !(target.k?._config & 256);
}
/** Did this batch change `key` — value (slot equality), presence, and (for
* a `shape` reader — a descriptor read, a node's hold) enumerability or
* accessor-ness? A swapped or non-plain prototype, or a chained backing,
* changes every key (#3706: those hold the whole container).
*
* A VALUE read asks without `shape`: a key whose value is the same in both
* frames serves the same value from either, whatever its descriptor did —
* and the descriptor probes (`__lookupGetter__`, `propertyIsEnumerable`,
* twice each) are the cost of the question on a wide container read under
* a staging (a keyed reconcile's 1k rows, read by `mapArray` in the flush
* that staged them: ~3× the tick). A container with accessors seen (`a`)
* keeps the full test — a getter's answer is not a slot's. */
function keyChanged(target, key, shape = true) {
	return changedBetween(target, committed(target), target.pb, key, shape);
}
function changedBetween(target, v, pb, key, shape) {
	if (target.ch || pb[$TARGET] !== void 0 || protoOf(pb) !== protoOf(v) || !plainProto(v)) return true;
	if (target.del?.has(key)) return key in v;
	const inNew = hasOwn$1.call(pb, key) || target.ovl && hasOwn$1.call(target.v, key);
	if (inNew !== hasOwn$1.call(v, key)) return true;
	if (!inNew) return false;
	if ((shape || target.a) && (isOwnAccessor(v, key) || isOwnAccessor(pb, key) || propertyIsEnumerable$1.call(v, key) !== propertyIsEnumerable$1.call(pb, key))) return true;
	const nv = pb[key];
	const ov = v[key];
	return !isEqual(ov, nv) && !sameLogicalSlot(target, ov, nv);
}
/** Value of a key with a leaf: core's — `read()` links a tracked reader and,
* tracked or not, applies the hold and A28 rules a signal's read does. A
* projection's unheld staging is ahead for a handler (`familyAhead`), and is
* the only value while its derive has never committed: the committed side
* is the seed, never observable (A25) — a reader core serves the screen (a
* verdict reader, #4355) is served the staging, as for a memo born staged
* (core `serve`). */
function nodeValue(node, backing, target) {
	let v;
	if (node._pendingValue !== NOT_PENDING && !(node._config & 256) && target._fam !== null && (context === null || target._fam.node?._statusFlags & 4)) {
		devRead(node);
		if (context !== null && tracking) link(node, context);
		v = node._pendingValue;
	} else v = read(node);
	return v === FORCE ? backing : v;
}
/** Serve a present data key: link the leaf for a tracked reader (creating it
* on first read), wrap a wrappable child through the per-node wrap cache. */
function serveDataKey(target, key, backingValue, src, node, accKnown = -1) {
	const chained = target.ch && src === target.v;
	let v = backingValue;
	if (!inDraft(target) && !writeOverride) {
		if (node === void 0 && getObserver() !== null) node = getNode(target, key, accKnown);
		if (node !== void 0) {
			const nv = nodeValue(node, backingValue, target);
			if (chained) node._value = backingValue;
			else v = nv;
		}
	}
	if (target.ch && !chained && v !== null && typeof v === "object" && v[$TARGET]?.px !== v) v = resolveChainedRaw(target, key, v);
	if (target.s) return serveShallow(target, key, v);
	if (node !== void 0) {
		if (node.pxv === v && v !== void 0) return draftServe(target, node.px);
		if (!isWrappable(v)) return v;
		const p = wrap(v, target, key);
		node.px = p;
		node.pxv = v;
		return draftServe(target, p);
	}
	if (!isWrappable(v)) return v;
	return draftServe(target, wrap(v, target, key));
}
/** The value of `key` as the reader gets it (the tail of `serveDataKey`, for
* the optimistic hook's carrier read): shallow-served, a chained raw
* resolved to the inner store's (#3767, #3859), a wrappable wrapped (cached
* on the key's node by value identity). */
function serveKeyValue(target, key, v, chained, node) {
	if (target.ch && v !== null && typeof v === "object" && v[$TARGET]?.px !== v) v = resolveChainedRaw(target, key, v);
	if (target.s) return serveShallow(target, key, v);
	if (node !== void 0) {
		if (node.pxv === v && v !== void 0) return draftServe(target, node.px);
		if (!isWrappable(v)) return v;
		const p = wrap(v, target, key);
		node.px = p;
		node.pxv = v;
		return draftServe(target, p);
	}
	if (!isWrappable(v)) return v;
	return draftServe(target, wrap(v, target, key));
}
/** Is `c` among `n`'s subscribers (any pass's link — a kept tail included)?
* `n`'s subs, not `c`'s deps: the derive's are its few flight observers. */
function linkedTo(c, n) {
	for (let s = n._subs; s !== null; s = s._nextSub) if (s._sub === c) return true;
	return false;
}
/** Does `n` read `c`, through any chain of computations? Only a chain of
* nodes above `c` can reach it, so the walk stops at `c`'s height (a signal
* has no height and ends it too). */
function feeds(n, c) {
	for (let l = n._deps; l; l = l._nextDep) {
		const d = l._dep;
		if (d === c || d._height > c._height && feeds(d, c)) return true;
	}
	return false;
}
/** The projection's obligation (plan sec. 31.7 Q-B): before any value is served
* through a family target, the derive — the firewall — is brought up to
* date WITHOUT the reader subscribing to it. Core's `read()` of the
* firewall with no link does all of it: the pull, the status gate
* (uninitialized / pending → NotReady, errored → the error; a verdict
* window judges it; a pending source registers the reader for the landing)
* and the reader's height. The derive's own draft ops are exempt (the write
* override): the derive is the author. */
function pullFamily(target) {
	const fw = target._fam.node;
	if (fw === null || writeOverride || inDraft(target)) return;
	const c = context;
	if (c?._subs && feeds(fw, c)) return;
	if (fw._statusFlags & 3 || fw._config & 2097152) {
		if (verdict === null && fw._statusFlags & 1 && optHooks?.stands(target)) return;
		if (c !== null && c._type === 1 && fw._statusFlags & 1 && fw._config & 256 && flushTransaction !== txOf(fw) && !linkedTo(c, fw)) return;
		if (c?._deps !== void 0 && fw._config & 2097152) link(fw, c);
		if (observeFlightHook && fw._config & 32768 && !(fw._flags & 1 << 21) && tracking) {
			for (let l = fw._deps; l; l = l._nextDep) if (l._dep._statusFlags & 1) read(l._dep);
		}
		read(fw);
	} else {
		let r = context;
		if (r?._root) r = r._parentComputed;
		if (r) pullComputed(fw, r);
		untrack(() => read(fw));
		if (observeFlightHook && fw._config & 32768 && !(fw._flags & 1 << 21) && tracking) {
			const fam = target._fam;
			fam.w = 0;
			for (let l = fw._deps; l; l = l._nextDep) if (l._dep._statusFlags & 1) fam.w = 1, read(l._dep);
		}
	}
}
/** A projection's writes are its derive's: a staging made while the derive
* is held (a flight up — its continuation writes after an `await`, a
* callback's late write) belongs to the derive's transaction and reveals
* with it, never drained early — and answers the derive's question: a quiet
* re-ask's landing is quiet through its reveal (A19 exc. 2; the leaf's own
* classification, as core reads it — `heldNotFinal`). Callers pass only the
* derive's own writes (its draft or landing), never a user setter's
* (`userWrite`): a user's is a proposal (A34 (3)'s discriminator). */
function holdWithDerive(target, node, lane = passLane) {
	const fw = target._fam?.node;
	if (laneStageHook && lane !== null && node._pendingValue !== NOT_PENDING && !(node._config & 2048)) {
		list(node, lane);
		node._config |= CONFIG_OVERRIDE;
		return;
	}
	if (fw !== void 0 && fw !== null && fw._config & 256 && node._pendingValue !== NOT_PENDING && !(node._config & 2304)) {
		holdNode(node, txOf(fw));
		node._x._reask = fw._x._reask;
	}
}
/** A chained backing's child (§7b): a raw the inner family owns, or holds
* at this key, is served as the inner store's wrapper — never a fresh
* raw-keyed one — so the chained targets are the same objects across
* settled and pending views. */
function resolveChainedRaw(target, key, v) {
	const innerT = target.v[$TARGET];
	if (innerT.ch) {
		const iv = resolveChainedRaw(innerT, key, v);
		return iv === v ? v : wrap(iv, innerT, key);
	}
	const owned = lookupTarget(v, innerT._fam);
	if (owned !== void 0) return owned.px;
	if ((innerT.v[key] === v || innerT.pb?.[key] === v) && isWrappable(v)) return wrap(v, innerT, key);
	return v;
}
/** The backing a structural read serves: a tracked reader subscribes to the
* container and reads the frame core serves it — committed or staging by
* the hold rules (`read()` on the node: the node's value IS the backing);
* anyone else reads by `readSource`. */
function enumerationSource(target) {
	if (!inDraft(target) && !writeOverride && getObserver() !== null) {
		const base = read(getContainerNode(target));
		if (optHooks !== null && target.o) {
			const frame = optHooks.frame(target);
			if (frame !== NOT_PENDING) return frame;
		}
		return base;
	}
	const src = readSource(target);
	return optRead(target) ? optHooks.view(target, src) : src;
}
/** A read on an optimistic family that composes the lanes' values: not the
* draft's (it composed already), not a derive's write-override read (the
* derive composes on the truth). */
function optRead(target) {
	return optHooks !== null && target.o && !inDraft(target) && !writeOverride;
}
/** Pollution keys are never served from the prototype (core R30). */
var UNSAFE_KEYS = /* @__PURE__ */ new Set([
	"__proto__",
	"prototype",
	"constructor"
]);
/** A trap write: the target is told at the setter's exit, the key recorded
* in this setter's `wk`. A setter's first write to a target still staged by
* an earlier setter of the batch opens a set of its own (the notify visits
* it, D-8) and chains the earlier one behind for the fold's union. */
function touch(target, key) {
	let wk = target.wk;
	if (!pendingNotify.has(target)) {
		pendingNotify.add(target);
		if (wk !== null && wk !== WK_ALL) {
			wk = /* @__PURE__ */ new Set();
			wk.u = target.wk;
			target.wk = wk;
		}
	}
	if (wk !== WK_ALL) (target.wk ??= /* @__PURE__ */ new Set()).add(key);
}
/** Dev: targets (and their keys) already warned about for a write outside
* the setter — #4179's once-per-target+key memory. */
var warnedOutsideWrites;
/** Dev: set while the runtime itself writes through a proxy it knows the
* trap ignores (`registerGraph`'s `_owner` stamp). */
var internalOutsideWrite = false;
/** Dev: a write, defineProperty or delete on a store proxy outside its
* setter's draft is ignored (the trap returns `true` so strict-mode code
* does not throw) — say so once per target+key instead of silently dropping
* it (#4179). */
function warnWriteOutsideSetter(target, key, operation) {
	if (internalOutsideWrite) return;
	warnedOutsideWrites ??= /* @__PURE__ */ new WeakMap();
	let keys = warnedOutsideWrites.get(target);
	if (keys === void 0) warnedOutsideWrites.set(target, keys = /* @__PURE__ */ new Set());
	if (keys.has(key)) return;
	keys.add(key);
	const name = String(key);
	const access = typeof key === "string" && /^[A-Za-z_$][\w$]*$/.test(key) ? `.${key}` : typeof key === "string" && /^\d+$/.test(key) ? `[${key}]` : `[${typeof key === "string" ? JSON.stringify(key) : name}]`;
	const hint = operation === "deleteProperty" ? `setStore(s => { delete s${access} })` : `setStore(s => { s${access} = value })`;
	reportDiagnostic(emitDiagnostic({
		code: "STORE_WRITE_OUTSIDE_SETTER",
		kind: "write",
		severity: "warn",
		message: `[STORE_WRITE_OUTSIDE_SETTER] ${operation === "deleteProperty" ? "Deleting" : "Writing"} store property "${name}" outside its setter was ignored. Stores are read-only outside the setter's draft: use \`${hint}\`.`,
		nodeName: name,
		data: {
			operation,
			property: name
		}
	}));
}
/** #4808: a nested write through a child that is another store still
* loading its first answer needs that store's contents as the draft's base,
* and they do not exist yet (its seed is never observable, A25), so the
* write is refused with the read's NotReadyError. Dev names the cause. */
function devWriteThroughLoading(target) {
	const name = String(target.pk ?? "");
	reportDiagnostic(emitDiagnostic({
		code: "STORE_WRITE_THROUGH_LOADING",
		kind: "write",
		severity: "warn",
		message: `[STORE_WRITE_THROUGH_LOADING] A store setter wrote inside "${name}", which is another store still loading its first answer. The write was dropped: when that store loads, its answer is what shows, as for a write to a loading store itself. Write after it loads, or replace the whole value: \`setStore(s => { s.${name} = value })\`.`,
		nodeName: name,
		data: {
			operation: "set",
			property: name
		}
	}));
}
TargetShape.prototype = {
	get(_, key, receiver) {
		const target = this;
		if (getObserver() === null) checkForeignRead();
		if (typeof key !== "string") {
			if (key === $TARGET) return target;
			if (key === $PROXY) return receiver;
			if (key === $OWNER) return void 0;
			if (key === $RECORD) return void 0;
			if (key === $REFRESH) return target._fam?.node ?? void 0;
			if (key === $TRACK) {
				if (target._fam !== null) pullFamily(target);
				if (!inDraft(target) && getObserver() !== null) {
					read(getContainerNode(target));
					if (optHooks !== null && target.o && !writeOverride) optHooks.frame(target);
					const srcT = readSource(target);
					if (srcT[$TARGET] !== void 0) srcT[$TRACK];
				}
				return;
			}
		}
		if (verdict !== null && affectsHooks !== null && getObserver() === null) affectsHooks._witness(target, key);
		if (target._fam !== null) pullFamily(target);
		if (optHooks !== null && target.o && !writeOverride) {
			if (inDraft(target)) optHooks.drafted(target, key);
			else {
				const v = optHooks.read(target, key);
				if (v !== NOT_PENDING) return v;
			}
		}
		const node0 = target.n?.[key];
		if (writeScopes === null && !writeOverride) {
			const nodeH = node0;
			if (nodeH !== void 0 && nodeH.acc !== true && !target.ch) {
				const nv = nodeValue(nodeH, void 0, target);
				if (nv === null || typeof nv !== "object") return nv;
				if (target.s) return serveShallow(target, key, nv);
				if (nodeH.pxv === nv) return nodeH.px;
				if (isWrappable(nv)) {
					const p = wrap(nv, target, key);
					nodeH.px = p;
					nodeH.pxv = nv;
					return p;
				}
				return nv;
			}
		}
		const src = readSource(target, key);
		if (src === target.pb && target.del?.has(key)) {
			if (!inDraft(target) && getObserver() !== null) read(getNode(target, key));
			return;
		}
		if (asyncTailFlights !== 0 && untrackDepth === 0 && !inDraft(target) && typeof key === "string" && key !== "then" && getObserver() === null && (hasOwn$1.call(src, key) || hasOwn$1.call(target.v, key))) checkPostAwaitRead(target.n?.[key], storeRoot(target), void 0, key, false);
		if (strictRead && !inDraft(target) && typeof key === "string" && key !== "then" && getObserver() === null && strictReadActive()) warnStrictReadUntracked(strictRead, {
			nodeName: key,
			data: {
				strictRead,
				property: key,
				source: "store"
			}
		});
		let accProbe = -1;
		{
			let acc;
			if (node0 !== void 0) acc = node0.acc === true;
			else if (!inDraft(target) && getObserver() !== null) {
				acc = isAccessorKey(src, key);
				if (src === (target.pb ?? target.v)) accProbe = acc ? 1 : 0;
			} else acc = false;
			if (acc) {
				if (!inDraft(target) && getObserver() !== null) read(node0 ?? getNode(target, key, accProbe));
				const v = Reflect.get(src, key, receiver);
				if (target.s) return serveShallow(target, key, v);
				return isWrappable(v) ? draftServe(target, wrap(v, target, key)) : v;
			}
		}
		const viewOvl = target.ovl && src === target.pb;
		if ((key === "constructor" ? writeOverride || inDraft(target) : key === "__proto__" || key === "prototype") && !hasOwn$1.call(src, key) && !(viewOvl && hasOwn$1.call(target.v, key))) return void 0;
		let v = src[key];
		if (v === void 0 ? !hasOwn$1.call(src, key) && !(viewOvl && hasOwn$1.call(target.v, key)) : false) {
			v = Reflect.get(src, key, receiver);
			if (typeof v === "function") return v;
			if (target.ch && src === target.v) return serveDataKey(target, key, v, src, node0, accProbe);
			if (v === void 0 && !inDraft(target)) {
				if (getObserver() !== null) getNode(target, key, accProbe);
				const node = target.n?.[key];
				if (node) {
					const nv = nodeValue(node, void 0, target);
					if (target.s) return serveShallow(target, key, nv);
					return isWrappable(nv) ? draftServe(target, wrap(nv, target, key)) : nv;
				}
			}
			if (target.s) return serveShallow(target, key, v);
			return isWrappable(v) ? draftServe(target, wrap(v, target, key)) : v;
		}
		if (typeof v === "function" && !hasOwn$1.call(src, key) && !(viewOvl && hasOwn$1.call(target.v, key))) return v;
		return serveDataKey(target, key, v, src, node0, accProbe);
	},
	has(_, key) {
		const target = this;
		if (key === $TARGET || key === $PROXY || key === $TRACK) return true;
		if (key === $OWNER || key === $RECORD) return false;
		if (verdict !== null && affectsHooks !== null && getObserver() === null) affectsHooks._witness(target, key);
		if (target._fam !== null) pullFamily(target);
		if (optHooks !== null && target.o && !writeOverride && inDraft(target)) optHooks.drafted(target, key, true);
		if (optRead(target)) {
			const guessed = optHooks.has(target, key);
			if (guessed !== void 0) return guessed;
		}
		const src = readSource(target, key);
		if (!inDraft(target) && !writeOverride) {
			if (getObserver() !== null) {
				const node = getHasNode(target, key);
				const nv = read(node);
				if (!target.ch || src !== target.v) return !!nv;
				const present = key in src;
				node._value = present;
				return present;
			}
		}
		return key in src && !(src === target.pb && target.del?.has(key));
	},
	ownKeys() {
		const target = this;
		if (verdict !== null && affectsHooks !== null && getObserver() === null) affectsHooks._witness(target, void 0);
		if (target._fam !== null) pullFamily(target);
		if (optHooks !== null && target.o && !writeOverride && inDraft(target)) optHooks.drafted(target, void 0, true);
		return visibleKeys(target, enumerationSource(target));
	},
	getOwnPropertyDescriptor(shell, key) {
		const target = this;
		if (key === $OWNER || key === $RECORD) return void 0;
		const obs = getObserver();
		if (verdict !== null && affectsHooks !== null && obs === null) affectsHooks._witness(target, key);
		if (target._fam !== null) pullFamily(target);
		const plain = obs !== null && !inDraft(target) && !writeOverride;
		const enumerating = plain && observerHoldsContainer(target, obs);
		if (!enumerating && optRead(target)) {
			const guessed = optHooks.descriptor(target, key, Array.isArray(shell));
			if (guessed !== void 0) return guessed === null ? void 0 : guessed;
		}
		let src;
		if (enumerating) src = enumerationSource(target);
		else if (plain) {
			const present = read(getHasNode(target, key));
			src = readSource(target, key, true);
			if (!present && (!target.ch || !(key in src))) return void 0;
		} else src = readSource(target, key, true);
		let desc;
		desc ??= visibleDescriptor(target, src, key);
		if (desc === void 0) return void 0;
		if (key === "length" && Array.isArray(shell)) desc.writable = true;
		else desc.configurable = true;
		return desc;
	},
	set(_, key, value) {
		const target = this;
		const draft = inDraft(target);
		if (!draft && !writeOverride) {
			warnWriteOutsideSetter(target, key, "set");
			return true;
		}
		if (key === "__proto__") return true;
		const uv = target.s || target._fam && value?.[$TARGET]?._fam !== target._fam ? value : unwrapValue(value);
		const pb = ensurePB(target);
		if (userWrite && target.k?._config & 256) deferredReleases.add(getNode(target, key));
		if (Array.isArray(pb)) {
			touch(target, key);
			if (key === "length") target.wk = WK_ALL;
			else touch(target, "length");
		} else {
			touch(target, key);
			if (!(key in pb)) target.kc++;
		}
		const unsafe = UNSAFE_KEYS.has(key);
		if (unsafe || target.ovl && target.sc !== 2 && !hasOwn$1.call(pb, key)) Object.defineProperty(pb, key, {
			value: uv,
			writable: true,
			enumerable: true,
			configurable: true
		});
		else pb[key] = uv;
		target.del?.delete(key);
		if (unsafe) return true;
		if (target.s && uv !== null && typeof uv === "object") markRawOne(uv);
		if (!draft) notifyWrites(target);
		return true;
	},
	defineProperty(_, key, desc) {
		const target = this;
		const draft = inDraft(target);
		if (!draft && !writeOverride) {
			warnWriteOutsideSetter(target, key, "defineProperty");
			return true;
		}
		if (key === "__proto__") return true;
		if (desc.get || desc.set) target.a = true;
		if ("value" in desc) desc = {
			...desc,
			value: unwrapValue(desc.value)
		};
		const pb = ensurePB(target);
		if (target.a || !(desc.enumerable && desc.writable && desc.configurable)) target.sc = 1;
		touch(target, key);
		Object.defineProperty(pb, key, desc);
		target.del?.delete(key);
		if (!draft) notifyWrites(target);
		return true;
	},
	deleteProperty(_, key) {
		const target = this;
		const draft = inDraft(target);
		if (!draft && !writeOverride) {
			warnWriteOutsideSetter(target, key, "deleteProperty");
			return true;
		}
		const pb = ensurePB(target);
		touch(target, key);
		const committed = target.ovl && hasOwn$1.call(target.v, key);
		if (hasOwn$1.call(pb, key)) {
			delete pb[key];
			committed || target.kc--;
		}
		if (committed) (target.del ??= /* @__PURE__ */ new Set()).add(key);
		if (!draft) notifyWrites(target);
		return true;
	},
	getPrototypeOf() {
		return protoOf(this.v);
	},
	preventExtensions: () => false,
	setPrototypeOf: () => false
};
/** Is `obs` subscribed to the container BY THIS PASS (its enumerator holds
* it)? A link left from a previous pass is stale — the reader must subscribe
* to the key's presence node or a later add never re-runs it. */
function observerHoldsContainer(target, obs) {
	const k = target.k;
	if (k === null) return false;
	const l = k._subsTail;
	return l !== null && l._sub === obs && (!(obs._flags & 4) || l._gen === obs._depGen);
}
var ASYNC_STORE_SETTER_MESSAGE = "[ASYNC_STORE_SETTER] Store setter callback returned a Promise. A store setter is a synchronous transaction: the draft closes when the callback returns, so writes after an `await` are lost. Move the await into an action() and call the setter from there.";
/** A store setter inside an owned scope (a memo body) is the owned-scope
* write violation — the user guard (`mapArray`'s pattern: the node-level
* writes carry `ownedWrite`; the setter asks). */
function devGuardStoreSetterWrite() {
	if (context && !(context._config & 16) && !disposalDepth && !inRefCallback()) {
		emitDiagnostic({
			code: "REACTIVE_WRITE_IN_OWNED_SCOPE",
			kind: "write",
			severity: "error",
			message: REACTIVE_WRITE_IN_OWNED_SCOPE_SIGNAL_MESSAGE,
			ownerId: context.id,
			ownerName: context._name,
			data: { operation: "setStore" }
		});
		throw new Error(ownedScopeWriteMessage(context));
	}
}
/** The callback's return has one meaning — a replacement root to adopt — and
* a thenable can never be that: it is the signature of `setStore(async d =>
* …)`, where only the writes before the first `await` were in the
* transaction. Setters are synchronous; async orchestration is `action()`'s. */
function devGuardStoreSetterResult(result) {
	if (result == null) return;
	if ((typeof result === "object" || typeof result === "function") && typeof result.then === "function") {
		emitDiagnostic({
			code: "ASYNC_STORE_SETTER",
			kind: "write",
			severity: "error",
			message: ASYNC_STORE_SETTER_MESSAGE,
			ownerId: context?.id,
			ownerName: context?._name,
			data: { operation: "setStore" }
		});
		throw new Error(ASYNC_STORE_SETTER_MESSAGE);
	}
}
function storeSetter(proxy, fn, guard = true) {
	if (writeHook !== null) writeHook(proxy);
	if (guard) devGuardStoreSetterWrite();
	const target = proxy[$TARGET];
	const prevScopes = writeScopes;
	writeScopes = /* @__PURE__ */ new Set();
	writeScopes.add(scopeKey(target));
	const prevUser = userWrite;
	userWrite = guard;
	if (writing === 0 && pendingNotify.size) pendingNotify.clear();
	writing++;
	let result;
	try {
		result = fn(proxy);
		if (optHooks !== null && guard && target.o && !writeOverride && result !== void 0 && result !== proxy && isWrappable(result)) {
			optHooks.reconcile(proxy, unwrapValue(result), target._fam?.key ?? null);
			result = void 0;
		}
	} finally {
		writing--;
		writeScopes = prevScopes;
		if (writing === 0 && pendingNotify.size) {
			if (draftReadTx !== null) joinFuture(draftReadTx);
			const touched = [...pendingNotify];
			pendingNotify.clear();
			for (const t of touched) notifyWrites(t);
			if (directCommit) {
				for (const t of touched) if (t.pb !== null) foldTarget(t, t.v);
			}
		}
		userWrite = prevUser;
		if (writing === 0) draftReadTx = null;
	}
	if (guard) devGuardStoreSetterResult(result);
	if (result !== void 0 && result !== proxy && isWrappable(result)) adoptPB(target, unwrapValue(result));
	if (guard && heldDerivationHit) {
		heldDerivationHit = false;
		const fw = target._fam.node;
		if (!(fw._flags & 2)) {
			fw._flags = fw._flags & -2 | 2;
			insertIntoHeap(fw, dirtyQueue);
			schedule();
		}
	}
}
function createStore$1(initialValue, options) {
	const shallow = options?.shallow === true;
	if (shallow && true) {
		const existing = lookupTarget(initialValue, null);
		if (existing !== void 0 && !existing.s) throw new Error("createStore({ shallow }): value is already tracked as a deep store");
		if (initialValue[$TARGET]) throw new Error("createStore({ shallow }): value is already a store proxy");
	}
	const proxy = wrap(initialValue);
	if (signalHook !== null) signalHook(proxy[$TARGET]);
	if (shallow) {
		proxy[$TARGET].s = true;
		markRawIngest(initialValue);
	}
	{
		const owner = getOwner();
		internalOutsideWrite = true;
		registerGraph(proxy, owner);
		internalOutsideWrite = false;
	}
	const setter = (fn) => storeSetter(proxy, fn);
	return [proxy, setter];
}
/** The list driver's slot view of a shallow store (types.ts `shallowView`):
* one `readSource` for the container instead of a trap per slot. A shallow
* store's slots hold raw records, so the backing the container read serves
* is what each slot read would — except where a slot's own leaf can answer
* differently: an optimistic family's guesses, a chained backing, accessor
* keys, or a read inside a draft or write scope. Those keep the trap. */
installShallowView((t) => {
	if (t?.s && !(t.ch || t.a || writeScopes || writeOverride || t._fam?.opt)) return t._fam && pullFamily(t), readSource(t);
});
function visibleKeys(target, src) {
	let keys;
	if (target.ovl && src === target.pb) {
		keys = Reflect.ownKeys(target.v);
		const del = target.del;
		if (del?.size) keys = keys.filter((key) => !del.has(key));
		for (const key of Reflect.ownKeys(src)) if (!hasOwn$1.call(target.v, key)) keys.push(key);
	} else keys = Reflect.ownKeys(src);
	for (let i = keys.length - 1; i >= 0 && typeof keys[i] === "symbol"; i--) if (keys[i] === $OWNER) {
		keys.splice(i, 1);
		break;
	}
	return keys;
}
function visibleDescriptor(target, src, key) {
	let desc = Object.getOwnPropertyDescriptor(src, key);
	if (target.ovl && src === target.pb) {
		if (target.del?.has(key)) return void 0;
		if (desc === void 0) desc = Object.getOwnPropertyDescriptor(target.v, key);
	}
	return desc;
}
registerDevStoreSlotWriter((node, value) => {
	const host = node._host;
	const key = node._key;
	if (!host?.px || key === $TRACK) {
		setSignal(node, value);
		return;
	}
	storeSetter(host.px, (draft) => {
		draft[key] = value;
	});
});
/**
* Store — reconcile: the immutable-diff adoption channel (INTERNALS §3).
*
* Reconcile never merge-writes into backing objects: it adopts `incoming`
* as the backing at every proxied level (an internal pointer swap at the
* fold — no clones, no user-object mutation), value-notifies only where
* nodes exist, and descends into a changed child pair only where a target
* with nodes or the sticky descendants flag exists below (§6d: diff the
* listened path, not every cell). Reference-equal unowned pairs skip
* outright (an owned backing is setter-diverged and must diff).
*
* Keyed arrays: the aligned prefix is walked positionally; from the first
* misalignment rows match by key (surviving rows keep their proxy
* identity), unkeyed items fall back to position.
*/
function reconcileState(value, state, key, replace = false) {
	if (state == null) throw new Error("Cannot reconcile null or undefined state");
	const t = state[$TARGET];
	if (t?.px !== state) throw new Error("reconcile target is not a store proxy");
	const keyFn = key === null ? null : typeof key === "string" ? (item) => item?.[key] : key;
	if (optHooks !== null && t.o && userWriting()) {
		optHooks.reconcile(state, unwrapValue(value), keyFn);
		return;
	}
	if (replace && value !== state && value?.[$TARGET] !== void 0) {
		if ((t.pb ?? t.v) === value) return;
		adoptPB(t, value);
		return;
	}
	const incoming = unwrapValue(value);
	if (keyFn) {
		const prev = t.pb ?? t.v;
		const eq = keyFn(prev);
		if (eq !== void 0 && !sameKey(keyFn(incoming), eq)) {
			if (!replace) throw new Error("Cannot reconcile states with different identity");
			if (isOwned(prev)) delete prev[$OWNER];
			else (t._fam?.map ?? storeLookup).delete(prev);
			adoptPB(t, incoming);
			return;
		}
	}
	applyAdopt(t, incoming, keyFn, replace);
}
/** Adopt `incoming` at `t` and notify its nodes — one leaf write per
* changed observed key, the structural nodes once — descending into
* changed child pairs that are proxied below. */
function applyAdopt(t, incoming, keyFn, proj = false) {
	const old = t.ovl ? materializePB(t) : t.pb ?? t.v;
	if (incoming === old && !isOwned(old)) return;
	const prevView = optHooks !== null && t.o ? (optHooks.pair(t, incoming, true), optHooks.view(t, old)) : old;
	const nextArr = Array.isArray(incoming);
	const shallow = t.s === true;
	adoptPB(t, incoming, false);
	if (shallow) markRawIngest(incoming);
	let bumped = t.dk === null;
	if (Array.isArray(prevView) !== nextArr || old[$TARGET]) {
		notifyFold(t, old, incoming);
		return;
	}
	if (nextArr) {
		const nodes = t.n;
		let nodesHit = 0;
		if (keyFn && !shallow) {
			const plen = prevView.length;
			const nlen = incoming.length;
			let i = 0;
			for (const end = Math.min(plen, nlen); i < end; i++) {
				const nv = incoming[i];
				const pvRaw = prevView[i];
				if (pvRaw !== nv && !sameRow(pvRaw, nv, keyFn)) break;
				if (nv !== null && typeof nv === "object" && (pvRaw !== nv || isOwned(nv))) descend(unwrapValue(pvRaw), nv, keyFn, proj, t, i);
				if (deepUsed && !bumped && !(nv !== null && typeof nv === "object" ? targetsEqual(pvRaw, nv) : isEqual(pvRaw, nv))) {
					bumpDeep(t);
					bumped = true;
				}
				if (nodes !== null) {
					const node = nodes[i];
					if (node !== void 0) {
						nodesHit++;
						notifyKeyValue(node, i, old[i], nv, old, incoming);
					}
				}
			}
			if (deepUsed && !bumped && i < incoming.length) bumpDeep(t);
			const structStart = i;
			let prevByKey = null;
			for (; i < incoming.length; i++) {
				const nv = incoming[i];
				if (nv !== null && typeof nv === "object") {
					const nk = keyFn(nv);
					let pv;
					if (nk !== void 0) {
						if (prevByKey === null) {
							prevByKey = /* @__PURE__ */ new Map();
							for (let j = structStart; j < prevView.length; j++) {
								const p = unwrapValue(prevView[j]);
								if (p !== null && typeof p === "object") {
									const pk = keyFn(p);
									if (pk === void 0) continue;
									const existing = prevByKey.get(pk);
									if (existing === void 0) prevByKey.set(pk, j);
									else if (Array.isArray(existing)) existing.push(j);
									else prevByKey.set(pk, [existing, j]);
								}
							}
						}
						const m = prevByKey.get(nk);
						if (m === void 0) pv = void 0;
						else if (Array.isArray(m)) {
							pv = unwrapValue(prevView[m.shift()]);
							if (m.length === 1) prevByKey.set(nk, m[0]);
						} else {
							pv = unwrapValue(prevView[m]);
							prevByKey.delete(nk);
						}
					} else pv = unwrapValue(prevView[i]);
					descend(pv, nv, keyFn, proj, t, i);
				}
				if (nodes !== null) {
					const node = nodes[i];
					if (node !== void 0) {
						nodesHit++;
						notifyKeyDiff(node, i, old, incoming, false);
					}
				}
			}
		} else {
			const dlen = Math.min(prevView.length, incoming.length);
			const nlen = incoming.length;
			for (let i = 0; i < nlen; i++) {
				const nvP = incoming[i];
				if (!shallow && i < dlen && nvP !== null && typeof nvP === "object") descend(unwrapValue(prevView[i]), nvP, keyFn, proj, t, i);
				if (deepUsed && !bumped && !(nvP !== null && typeof nvP === "object" ? targetsEqual(prevView[i], nvP) : isEqual(prevView[i], nvP))) {
					bumpDeep(t);
					bumped = true;
				}
				if (nodes !== null) {
					const node = nodes[i];
					if (node !== void 0) {
						nodesHit++;
						notifyKeyDiff(node, i, old, incoming, false);
					}
				}
			}
		}
		if (nodes !== null && nodesHit < t.nc) for (const key of Reflect.ownKeys(nodes)) {
			const idx = typeof key === "string" ? +key : NaN;
			if (!(idx >= 0 && idx < incoming.length)) notifyKeyDiff(nodes[key], key, old, incoming, false);
		}
		notifyFoldTail(t, old, incoming);
		return;
	}
	const nodes = t.n;
	let nodesHit = 0;
	for (const k in incoming) {
		const nv = incoming[k];
		let ov = old[k];
		if (optHooks && ov === nv && prevView !== old) ov = prevView[k];
		const isObj = nv !== null && typeof nv === "object";
		if (ov === nv && (!isObj || !isOwned(nv)) && (nodes === null || nodes[k] === void 0 || !hasAccessorFlag(nodes[k]))) {
			if (nodes?.[k] !== void 0) nodesHit++;
			continue;
		}
		if (isObj && !shallow) descend(unwrapValue(prevView[k]), nv, keyFn, proj, t, k);
		if (deepUsed && !bumped && !(isObj ? targetsEqual(ov, nv) : isEqual(ov, nv))) {
			bumpDeep(t);
			bumped = true;
		}
		if (nodes !== null) {
			const node = nodes[k];
			if (node !== void 0) {
				nodesHit++;
				notifyKeyValue(node, k, ov, nv, old, incoming);
			}
		}
	}
	const syms = Object.getOwnPropertySymbols(incoming);
	for (let i = 0; i < syms.length; i++) {
		const k = syms[i];
		if (k === $OWNER) continue;
		const nv = incoming[k];
		if (!shallow && nv !== null && typeof nv === "object") descend(unwrapValue(old[k]), nv, keyFn, proj, t, k);
		if (nodes !== null) {
			const node = nodes[k];
			if (node !== void 0) {
				nodesHit++;
				notifyKeyValue(node, k, old[k], nv, old, incoming);
			}
		}
	}
	if (nodes !== null && nodesHit < t.nc) {
		for (const key of Reflect.ownKeys(nodes)) if (!hasOwnP.call(incoming, key)) notifyKeyDiff(nodes[key], key, old, key === "__proto__" ? Object.create(null) : incoming, false);
	}
	notifyFoldTail(t, old, incoming);
}
var hasOwnP = Object.prototype.hasOwnProperty;
/** Descend into a changed child pair — only where something is proxied
* below (§6d), never into a raw-marked leaf, never across array/object or a
* key mismatch (that is a replacement, handled by the parent's slot).
*
* A raw in both frames (the same objects swapped, reordered or shifted,
* #4001) must not leave two slots on one row. A raw already a live row keeps
* it at the slot it moved to; a row's `pk` follows the slot it sits at (a
* move or a pairing writes it), so a row whose raw is at that slot of the
* incoming frame is spoken for and not paired again here; a raw still
* resolving to a row that moved on drops the lookup (it wraps fresh, or is
* paired here). One lookup of `nv` on the common path, no allocation. */
function descend(pv, nv, keyFn, proj, t, k) {
	if (pv === null || typeof pv !== "object") return;
	const fam = t._fam;
	nv = unwrapValue(nv);
	let ct = lookupTarget(pv, fam);
	const nt = lookupTarget(nv, fam);
	if (ct !== void 0 && ct.pk !== k) {
		if (ct.pk != k && t.v[ct.pk] === ct.v) ct = void 0;
		else if (ct.u === t) ct.pk = k;
	}
	if (nt !== void 0 && nt !== ct) {
		if (nt.v === nv) {
			if (nt.u === t) nt.pk = k;
			return;
		}
		(fam?.map ?? storeLookup).delete(nv);
	}
	if (ct === void 0) return;
	if (!isWrappable(nv)) return;
	if (rawValuesUsed && isRawValue(nv)) return;
	if (Array.isArray(pv) !== Array.isArray(nv)) return;
	if (typeof k !== "number" && keyFn) {
		const pk = keyFn(pv);
		const nk = keyFn(nv);
		if (pk !== void 0 && nk !== void 0 && !sameKey(pk, nk)) return;
	}
	if (!proj && keyFn !== null && !ct.d) return;
	applyAdopt(ct, nv, keyFn, proj);
}
/**
* Store — projections (plan sec. 31, S3; INTERNALS §7/§7b).
*
* A projection is a computed store: the derive runs inside a computed — the
* **firewall** — whose pass writes the store through a draft; its output is
* adopted through the reconcile channel (replace-mode root: entity changes
* merge in place, the root proxy is stable for life). Children wrap into
* the projection's own FAMILY (writes land here, never in a source family).
*
* The firewall exists so writes from inside a computation are safe (the
* derive owns its leaves); the price is the ordering obligation: before any
* value is served through the projection, the derive is brought up to date
* — **without** the reader subscribing to it (that is the propagation
* barrier). The store's traps do that pull (`pullFamily`, store.ts): core's
* `read()` of the firewall with no link — freshness, the status gate
* (uninitialized / pending / errored) and the reader's height, by the
* rules a memo's read follows. No per-leaf back-pointer, nothing in core.
*/
/**
* Wrap a store proxy as a projection DRAFT: every operation carries the write
* override (the derive is the author — its ops must not hit the status gate,
* even in a continuation after an `await`/`yield` where the sync write scope
* has closed).
*
* FAKE TARGET, not the store proxy itself (#3060): after a proxy trap
* returns, the engine runs spec invariant validation against the proxy's
* TARGET — [[OwnPropertyKeys]] after ownKeys, [[GetOwnProperty]] after
* set/getOwnPropertyDescriptor/defineProperty. With the store proxy as
* target those checks re-enter the store's traps OUTSIDE the override
* bracket, so `Object.keys(state)` in a derive continuation fired the gate.
*/
function wrapDraft(inner, isActive, aroundWrite, shallow, afterWrite, asking) {
	const mutate = (op) => {
		if (!isActive()) return true;
		setWriteOverride(true);
		const prevQ = question;
		if (asking !== void 0) setQuestion(asking());
		try {
			aroundWrite ? aroundWrite(op) : op();
		} finally {
			setWriteOverride(false);
			setQuestion(prevQ);
		}
		if (afterWrite) afterWrite();
		return true;
	};
	const read = (op) => {
		setWriteOverride(true);
		try {
			return op();
		} finally {
			setWriteOverride(false);
		}
	};
	const px = new Proxy(Array.isArray(inner) ? [] : {}, {
		get(_, prop) {
			const value = read(() => inner[prop]);
			return !shallow && typeof value === "object" && value !== null && prop !== $TARGET ? wrapDraft(value, isActive, aroundWrite, false, afterWrite, asking) : value;
		},
		has: (_, prop) => read(() => prop in inner),
		set: (_, prop, value) => mutate(() => {
			inner[prop] = value;
		}),
		deleteProperty: (_, prop) => mutate(() => {
			delete inner[prop];
		}),
		ownKeys: () => read(() => Reflect.ownKeys(inner)),
		getPrototypeOf: () => protoOf(inner),
		getOwnPropertyDescriptor(_, prop) {
			const d = read(() => Reflect.getOwnPropertyDescriptor(inner, prop));
			if (d) d.configurable = true;
			return d;
		},
		defineProperty: (_, prop, desc) => mutate(() => {
			Reflect.defineProperty(inner, prop, desc);
		})
	});
	const t = inner[$TARGET];
	if (t !== void 0) setLookup(px, t);
	return px;
}
function cloneState(v, shallow) {
	return shallow ? Array.isArray(v) ? v.slice() : { ...v } : JSON.parse(JSON.stringify(v));
}
/** The derive's pass went pending (a new question in flight): every reader
* of a leaf learns it as a reader of the derive would (A9: any leaf reports
* the firewall's refetch) — core's own rule for a dependency going pending
* (`notifyStatus`): a verdict or re-derive reader re-runs, any other is
* pending derivatively on the derive (its readers hold; it re-runs at the
* landing). The leaves do not subscribe to the derive, so the family does
* the walk. */
function wakeFamily(fam) {
	const fw = fam.node;
	const error = new NotReadyError(fw);
	fam._woke = true;
	const skip = optHooks?.ask(fam);
	forEachFamilyNode(fam, (n) => {
		if (n._subs === null || skip?.(n)) return;
		addPendingSource(n, fw);
		propagateStatus(n, 1, error);
	});
}
/** The derive's flight rejected: every live reader of the family
* re-derives (its pull throws the derive's error) — but a reader that
* already shows this very `error` has had its answer: re-run, its error arm
* would see the one error twice (D-41: the arm runs once, at the reveal; as
* core `propagateStatus` re-notifies no reader of an error it carries). A
* re-run of the derive meets an upstream error again, the same object, when
* a reader's pull retries it or a held error's commit dirties it (#4457). */
function errorFamily(fam, error) {
	forEachFamilyNode(fam, (n) => {
		if (n._subs === null) return;
		forEachDependent(n, (sub) => {
			sub._statusFlags & 2 && sub._x._error === error || enqueueSub(sub);
		});
	});
	schedule();
}
/** The flight landed: the readers the wake left pending on the derive
* settle — core's walk, from each leaf (the leaves are not the derive's
* dependents, so its own settle walk does not reach them). */
function settleFamily(fam) {
	if (!fam._woke) return;
	fam._woke = false;
	const fw = fam.node;
	forEachFamilyNode(fam, (n) => {
		if (n._subs !== null) settlePendingSource(n, fw);
	});
	insertSubs(fw);
}
/** A source's status reached the derive by propagation (core
* `propagateStatus`), its pass not re-run: the family learns it as from the
* pass's own throw. */
function familyStatus(status, error) {
	if (status & 1) wakeFamily(this);
	else if (!status) settleFamily(this);
	else if (status & 2) errorFamily(this, error);
}
function forEachFamilyNode(fam, fn) {
	for (const t of fam.live) {
		const nodes = t.n;
		if (nodes !== null) for (const key of Reflect.ownKeys(nodes)) fn(nodes[key]);
		const has = t.h;
		if (has !== null) for (const key of Reflect.ownKeys(has)) fn(has[key]);
		if (t.k !== null) fn(t.k);
		if (t.dk !== null) fn(t.dk);
	}
}
/** The derive's pass: run `fn` against a draft of the store; commit its
* result (sync, or each async landing) through the reconcile channel.
* Draft validity is per run (R37): live from here until the NEXT run starts
* — a sync derive that subscribes to an external source and pushes into
* the draft from the callback (#3585) is the model use. */
function runProjectionComputed(wrappedStore, fn, key, wrapCommit, aroundDraftWrite) {
	const owner = getOwner();
	const target = wrappedStore[$TARGET];
	const fam = target._fam;
	const run = fam.run = (fam.run || 0) + 1;
	if (observeFlightHook && (fam._woke || fam.w)) {
		fam.w = 0;
		owner._config &= ~CONFIG_VERDICT;
		if (passLane?._parent._verdict === passLane) setPassLane(null);
	}
	let result;
	const shadow = owner._loading ? cloneState(target.v, target.s) : null;
	const asking = () => question || (owner._x !== null && owner._x._inFlight !== null ? owner._x._q : 0);
	const draft = wrapDraft(wrappedStore, () => fam.run === run && !isDisposed(owner), aroundDraftWrite, target.s, () => {
		if (!(owner._statusFlags & 1) && !owner._loading) schedule();
	}, asking);
	const first = run === 1;
	const pass = () => storeSetter(draft, (s) => {
		result = fn(shadow ?? s);
		const commit = (v, wake = 1) => {
			if (shadow && (v === void 0 || v === shadow)) v = cloneState(shadow, target.s);
			if (v !== s && v !== void 0) {
				const write = () => {
					const prevQ = question;
					setQuestion(asking());
					try {
						storeSetter(wrappedStore, (st) => reconcileState(v, st, key, true), false);
					} finally {
						setQuestion(prevQ);
					}
				};
				wrapCommit ? wrapCommit(write, v) : write();
			}
			if ((!first || !(owner._statusFlags & 4)) && !(laneServedHook && owner._statusFlags & 1 && laneServedHook(owner, null, true))) settleFamily(fam);
			if (wake) insertSubs(owner);
		};
		const land = (value, uninitialized, fail) => landBySetter(owner, value, commit, uninitialized, fail);
		const sync = handleAsync(owner, result, land, (error, pending) => {
			if (first && owner._statusFlags & 4) return;
			if (pending) wakeFamily(fam);
			else errorFamily(fam, error);
		});
		if (!owner._loading) commit(sync, owner._statusFlags & 3);
	}, false);
	try {
		first ? runDirect(pass) : pass();
	} catch (e) {
		if (!first) e instanceof NotReadyError ? wakeFamily(fam) : errorFamily(fam, e);
		throw e;
	}
	if (owner._statusFlags & 1 && owner._x._inFlight !== null && !owner._loading && !first) wakeFamily(fam);
	return owner;
}
/** A derived store's family and root (`opt`: an optimistic store's, its
* derive `fn` optional — the plain form has none). */
function createProjectionInternal(fn, seed, options, opt) {
	seed ||= {};
	const keyOption = options?.key === void 0 ? "id" : options.key;
	const fam = {
		map: /* @__PURE__ */ new WeakMap(),
		node: null,
		live: /* @__PURE__ */ new Set(),
		st: familyStatus,
		_shallow: !!options?.shallow,
		opt,
		key: typeof keyOption === "function" ? keyOption : keyOption === null ? null : (row) => isWrappable(row) ? row[keyOption] : void 0
	};
	const store = wrap(seed, null, null, fam);
	if (fam._shallow) {
		store[$TARGET].s = true;
		markRawIngest(seed);
	}
	let nodeOptions;
	if (options?.seedLoadingValue) nodeOptions = { loadingValue: void 0 };
	if (options?.name || options?.loc) {
		nodeOptions = {
			...nodeOptions,
			name: options.name,
			loc: options.loc
		};
		options.name, options.loc;
	}
	if (fn) {
		const node = computed(() => {
			if (!fam.node) fam.node = getOwner();
			runProjectionComputed(store, fn, keyOption);
		}, nodeOptions);
		node._config &= -33;
		fam.node = node;
		node._fam = fam;
	}
	return store;
}
function createProjection$1(fn, seed, options) {
	return createProjectionInternal(fn, seed, options);
}
/** `createStore(fn, seed, options)`: a projection with a user setter. */
function createStoreDerived(fn, seed, options) {
	const store = createProjectionInternal(fn, seed, options);
	return [store, (f) => storeSetter(store, f)];
}
/**
* Store — optimistic stores on lanes (plan sec. 31, S4; INTERNALS §3/§7, RUL-3;
* S2: a guess is a patch).
*
* No store-side layer, no backup snapshots, no retaining ledger: a user
* write to an optimistic store is one GUESS per target — the user's draft,
* carried by the target's guess carrier (`kg`, a `$PATCH` slot node like a
* hold's), with the keys the draft changed recorded on it. Lanes do the rest
* on that one node (`optimisticWrite`, the same write `createOptimistic`'s
* setter makes): the guess shows under the action's hold, a landing beneath
* it stages as truth and confirms it when equal (A18/A24), the action's
* settle dissolves it (a revert to the frame it covered, or the landed
* truth). The committed backing is never touched by a guess; a guess folds
* nothing (its truth lands through its own batch).
*
* Reads find the carrier by key (store.ts `frameOf`: a key the guess
* changed reads through it, tracked, by core's lane rules — what the lane
* shows; presence, descriptors and enumeration are the patch frame's). A
* chained target's committed frame is the inner store's proxy: an unguessed
* key reads through to the inner store's current frame by construction.
*
* Landings (Q-D, plan sec. 31.7): the derive's output is reconciled against the
* optimistic VIEW — a row the guess added and the server returns with the
* same key in the same position keeps its proxy (the row target adopts the
* server object) — and reaches the carrier as a truth frame (store.ts
* `notifyWrites` → `setSignal` → lanes `laneWrite`), judged over the guess's
* own keys (`echoes`): confirmed beneath, re-based over an older truth
* (`_laneRebase`), folded (D-34), or a correction.
*/
var hasOwn = Object.prototype.hasOwnProperty;
/** S2 — a target's guess carriers, one per lane (per action): `$PATCH` slot
* nodes whose lane value is the user's draft, the keys it changed recorded
* (`wk`, `del`; a keyed list's rows as written and removed keys with it).
* Oldest first; a carrier that is no lane's is dropped (`sweepOverlaid`).
* Off the target (a plain store carries nothing for the optimistic engine). */
var carriers = /* @__PURE__ */ new WeakMap();
var kgOf = (t) => carriers.get(t) ?? null;
var INDEX = /^(0|[1-9]\d*)$/;
/** The newest live guess carrier for `key`, if any: a lane's guess, or one a
* correction re-homed into its hold (HELD) — the screen keeps what it showed
* until that hold lands (A18 (c)), a member reads the truth beneath;
* `read()` of the carrier decides. Its record (`wk`, `del`) has the key —
* or, for a read (`reads`), the key is an index or the length of a keyed
* list's arrangement guess (`g`): a list reader enters the lane through
* them, as it did through the guessed container. An arrangement guess does
* not claim a key it only carried over from another live guess's carrier
* (`borrowed`, #4784): the read falls through to that carrier — or to the
* truth once it dissolves — instead of serving this frame's stale copy of
* the expired guess. A row carried over verbatim in a keyed list is not
* borrowed (`carriedVerbatim`, #4724): the row target decides its contents.
* A landing asks without `reads`: a key the guess only carried over is the
* truth's, and its leaf tells its readers as ever (store.ts `leafSet`). */
function guessFor(t, key, shape = false, reads = true) {
	const kg = kgOf(t);
	if (kg !== null) for (let i = kg.length - 1; i >= 0; i--) {
		const g = kg[i];
		if (g._config & 2304 && (g.wk?.has(key) || g.del?.has(key) || reads && g.g !== void 0 && !g.borrowed?.has(key) && (key === "length" || typeof key === "string" && INDEX.test(key)))) return g;
	}
	return null;
}
/** The newest live guess carrier (the frame a structural read sees). */
function newestGuess(t) {
	const kg = kgOf(t);
	if (kg !== null) {
		for (let i = kg.length - 1; i >= 0; i--) if (kg[i]._config & 2304) return kg[i];
	}
	return null;
}
/** The hold's carrier of a truth staged beneath the screen: the container
* node while a transaction holds its staging (a landing adopted under an
* action), else null. A guess made over it carries that truth beneath. */
function heldCarrier(t) {
	const k = t.k;
	return k !== null && k._config & 256 && k._pendingValue !== NOT_PENDING ? k : null;
}
/** A guessed key's value from the carrier's frame. */
function carrierValue(frame, key) {
	return hasOwn.call(frame, key) || key !== "__proto__" ? frame[key] : void 0;
}
/** An optimistic setter's targets whose staging was set aside (`draft`),
* restored when the setter's writes become guesses (`writes`). */
var optStaged = /* @__PURE__ */ new Map();
/** The view the setter composes on (`writer`): the committed frame — a
* chained backing resolved through the inner store's — with the lane's
* value and the tick's own guess over it; `plain`: the committed frame
* alone (the comparator's world). */
function writerBacking(t, plain = false) {
	const base = committed(t);
	const inner = base[$TARGET];
	const src = inner === void 0 ? base : writerBacking(inner, plain);
	return plain ? src : guessView(t, src, true);
}
/** `src` with the target's guess over it: the carrier's unflushed guess or
* lane value when it carries one, else `src` itself. */
function guessView(t, src, writer = false) {
	const kg = kgOf(t);
	if (kg !== null) for (let i = kg.length - 1; i >= 0; i--) {
		const g = kg[i];
		if (writer) {
			const v = writerFrame(g);
			if (v !== NOT_PENDING) return ownedKeys(t, g, kg, v);
		} else if (g._config & 2304) {
			const v = untrack(() => read(g));
			if (v !== NOT_PENDING) return v;
		}
	}
	return src;
}
/** A carrier's frame as the writer sees it: the unflushed guess or the
* lane's value, a corrected guess's screen until its hold lands (D-34). */
function writerFrame(g) {
	if (g._config & 2048 || pendingGuessOf(g) !== NOT_PENDING) {
		const v = guessedValueOf(g);
		if (v !== NOT_PENDING) return v;
	}
	return g._config & 256 ? g._value : NOT_PENDING;
}
/** The newest carrier's frame with each key another carrier owns taken from
* that carrier, as a read of the key finds it (`guessFor`): the newest frame
* only copied those keys when it was written, and an older carrier a later
* guess on the same key went to has moved on since (#4988). A list's frame
* is its arrangement, taken whole. */
function ownedKeys(t, g, kg, v) {
	let out = v;
	if (!Array.isArray(v)) {
		for (const o of kg) if (o !== g && o.wk !== null) {
			for (const key of o.wk) if (guessFor(t, key, false, false) === o) {
				const f = writerFrame(o);
				if (f !== NOT_PENDING && f[key] !== out[key]) (out === v ? out = { ...v } : out)[key] = f[key];
			}
		}
	}
	return out;
}
/** The user's draft on an optimistic family: a clone of the view the user
* saw (#3665). A staging already on the target (a landing adopted this
* flush) is set aside for the setter's duration: the guess goes over it, it
* stays the truth beneath. */
function optimisticDraft(t) {
	if (t.pb !== null) optStaged.set(t, t.pb);
	return cloneRaw(writerBacking(t), t);
}
/** The target's guess carrier, made at the first guess: its committed value
* the frame the guess is shown over. Its comparator judges a truth against
* the guess over the keys the guess changed (`echoes`: the server's echo of a
* guessed row is a new object with the same contents, #3898). */
function guessCarrier(t, keys) {
	let kg = kgOf(t);
	if (kg === null) carriers.set(t, kg = []);
	for (let i = kg.length - 1; i >= 0; i--) {
		const g = kg[i];
		const live = g._config & (CONFIG_OVERRIDE | CONFIG_GUESS);
		if (!live && pendingGuessOf(g) === NOT_PENDING && !(g._config & 256 && keys)) continue;
		if (pendingGuessOf(g) !== NOT_PENDING || live && keys === void 0) return entangle(t, g, keys);
		if (g.wk !== null) {
			for (const key of keys) if (g.wk.has(key) || g.del?.has(key)) return g;
		}
	}
	const g = slotSignal(committed(t), patchEquals, t, $PATCH, false);
	const p = heldCarrier(t);
	if (p !== null) {
		g._pendingValue = p._pendingValue;
		holdNode(g, txOf(p));
	}
	g.guess = true;
	g.wk = null;
	g.del = null;
	g.removed = null;
	g.borrowed = null;
	g.g = void 0;
	kg.push(g);
	return g;
}
/** This flush's carrier writes a key another action's live guess holds: two
* suggestions for one slot, and their frames entangle (A34 (1)) — as the one
* leaf node's lanes merged at the seam (`applyGuesses`): an unapplied
* carrier is held on that guess's frame, so its lane is born under it; an
* applied one's frame merges now. */
function entangle(t, g, keys) {
	if (keys !== void 0) {
		for (const o of kgOf(t)) if (o !== g && o._config & 2048 && o.wk !== null) {
			for (const key of keys) if (o.wk.has(key) || o.del?.has(key)) {
				const holder = resolveTx(txOf(o)._parent);
				if (g._config & 2048) merge$1(resolveTx(txOf(g)._parent), holder);
				else if (!(g._config & 256)) holdNode(g, holder);
				break;
			}
		}
	}
	return g;
}
/** The derive's open question is a re-ask of the same one (D-34 ¶3): its
* own `refresh()`, or every source it waits on re-asked (`refresh(list)`
* ahead of a sync derive over `list`, #4724) — an input re-asked is not an
* input changed. A guess written over it stands in for the flight (A17). */
function reasked(d) {
	if (d._flags & 8192 || d._x?._reask) return true;
	const ps = d._x?._pendingSources;
	if (!ps?.size) return false;
	for (const s of ps) if (s === d || !(s._flags & 8192 || s._x?._reask)) return false;
	return true;
}
function patchEquals(a, b) {
	if (a === b) return true;
	if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return false;
	const at = a[$TARGET];
	if (at !== void 0) a = writerBacking(at, true);
	const bt = b[$TARGET];
	if (bt !== void 0) b = writerBacking(bt, true);
	const fam = this._host._fam;
	if (this.g !== void 0 && (a.length !== b.length || a.some((r, i) => !rowSame(r, b[i], fam)))) return false;
	const wk = this.wk;
	if (wk !== null) for (const key of wk) {
		if (key in a !== key in b) return false;
		if (!GlobalQueue._echoes(a[key], b[key])) return false;
	}
	const del = this.del;
	if (del !== null) {
		for (const key of del) if (key in a !== key in b) return false;
	}
	return true;
}
function carriedVerbatim(t, old, pb, key) {
	if (typeof key !== "string" || !INDEX.test(key)) return false;
	const keyFn = t._fam?.key;
	if (keyFn === null || keyFn === void 0) return false;
	const row = unwrapValue(pb[key]);
	return isWrappable(row) && row === old[key];
}
function notifyOptimisticWrites(t, pb) {
	const old = writerBacking(t);
	const isArr = Array.isArray(pb);
	const inner = t.ch ? t.v : null;
	const changed = /* @__PURE__ */ new Set();
	let del = null;
	let structural = false, shape = false;
	for (const key of Reflect.ownKeys(pb)) {
		if (key === $OWNER) continue;
		const nv = unwrapValue(pb[key]);
		if (!(key in old)) {
			changed.add(key);
			structural = shape = true;
		} else {
			const previous = old[key];
			const ov = unwrapValue(inner !== null && previous ? previous : previous);
			if (!isEqual(ov, nv) && !targetsEqual(ov, nv)) {
				if (isArr && echoes(ov, nv)) pb[key] = previous;
				else {
					changed.add(key);
					if (isArr) structural = true;
				}
			}
		}
	}
	for (const key of Reflect.ownKeys(old)) {
		if (key === $OWNER || key in pb) continue;
		(del ??= /* @__PURE__ */ new Set()).add(key);
		structural = shape = true;
	}
	const staged = optStaged.get(t);
	if (staged !== void 0) optStaged.delete(t);
	if (changed.size === 0 && del === null) return staged ?? null;
	const g = guessCarrier(t, del === null ? changed : /* @__PURE__ */ new Set([...changed, ...del]));
	(g.qs ??= /* @__PURE__ */ new Set()).add(question);
	if (g.wk === null) g.wk = changed;
	else for (const key of changed) g.wk.add(key);
	if (del !== null) {
		if (g.del === null) g.del = del;
		else for (const key of del) g.del.add(key);
	}
	const kg = kgOf(t);
	if (kg !== null && kg.length > 1 && !shape && !changed.has("length")) for (const o of kg) {
		if (o === g) continue;
		if (!(o._config & 10496 || pendingGuessOf(o) !== NOT_PENDING)) continue;
		for (const key of o.wk ?? []) if (!changed.has(key) && !del?.has(key) && !carriedVerbatim(t, old, pb, key)) (g.borrowed ??= /* @__PURE__ */ new Set()).add(key);
		for (const key of o.del ?? []) if (!changed.has(key) && !del?.has(key) && !carriedVerbatim(t, old, pb, key)) (g.borrowed ??= /* @__PURE__ */ new Set()).add(key);
	}
	if (structural && isArr) {
		const rows = pb.map(arrangementRow, t._fam);
		let removed = null;
		const keyFn = t._fam.key;
		if (keyFn !== null && keyFn !== void 0) {
			removed = /* @__PURE__ */ new Set();
			const kept = /* @__PURE__ */ new Set();
			const base = committed(t);
			const truth = new Set(base);
			for (let i = 0; i < rows.length; i++) {
				const k = isWrappable(rows[i]) ? keyFn(rows[i]) : void 0;
				if (k !== void 0) kept.add(k);
			}
			const n = old.length;
			const all = [...old, ...base];
			for (let i = 0; i < all.length; i++) {
				const r = unwrapValue(all[i]);
				const k = isWrappable(r) ? keyFn(r) : void 0;
				if (k !== void 0 && (!kept.has(k) || i < n && truth.has(r))) removed.add(k);
			}
		}
		g.removed = removed;
		g.g = rows;
		const d = t._fam.node;
		if (removed && d?._statusFlags & 1 && !reasked(d)) g.g = null;
	}
	optimisticWrite(g, () => pb);
	if (t.dk !== null) optimisticWrite(t.dk, {});
	markOverlaid(t);
	return staged ?? null;
}
function arrangementRow(row) {
	return row?.[$TARGET]?._fam !== this ? row : unwrapValue(row);
}
/** Two rows of a keyed list's arrangement, by identity — by key when the
* family has one. */
function rowSame(a, b, fam) {
	if (isEqual(a, b) || targetsEqual(a, b)) return true;
	const keyFn = fam.key;
	if (!keyFn || !isWrappable(a) || !isWrappable(b)) return false;
	const ta = lookupTarget(a = unwrapValue(a), fam);
	const tb = lookupTarget(b = unwrapValue(b), fam);
	if (ta || tb) return ta === tb;
	return sameKey(keyFn(a), keyFn(b));
}
/** Whether reconcile would write anything into `a` from `b`: wrappable
* pairs descend, leaves compare as its writes do. A key mismatch is a
* replacement, which a content difference already says. Plain data — the
* server's echo of a guessed row is a new object with the same contents. */
function echoes(a, b) {
	if (a === b) return true;
	if (!isWrappable(a) || !isWrappable(b)) return false;
	a = unwrapValue(a);
	b = unwrapValue(b);
	const ak = Object.keys(a);
	if (Array.isArray(a) !== Array.isArray(b) || ak.length !== Object.keys(b).length) return false;
	for (const k of ak) if (!hasOwn.call(b, k) || !echoes(a[k], b[k])) return false;
	return true;
}
GlobalQueue._echoes = (a, b) => {
	try {
		return echoes(a, b);
	} catch {
		return false;
	}
};
/** Write `incoming` into the draft `draft` (a store proxy inside a user's
* setter): arrays match rows by key (position when unkeyed) and recurse into
* the matched row's draft; objects recurse into a wrappable pair, assign
* otherwise; keys `incoming` lacks are deleted. */
function reconcileDraft(draft, incoming, keyFn) {
	if (Array.isArray(incoming)) {
		const n = draft.length;
		const prev = new Array(n);
		for (let i = 0; i < n; i++) prev[i] = draft[i];
		let byKey = null;
		if (keyFn !== null) {
			byKey = /* @__PURE__ */ new Map();
			for (let i = 0; i < n; i++) {
				const raw = unwrapValue(prev[i]);
				if (!isWrappable(raw)) continue;
				const k = keyFn(raw);
				if (k !== void 0 && !byKey.has(k)) byKey.set(k, prev[i]);
			}
		}
		for (let i = 0; i < incoming.length; i++) {
			const nv = incoming[i];
			let match;
			if (isWrappable(nv)) {
				if (byKey !== null) {
					const k = keyFn(nv);
					if (k !== void 0) match = byKey.get(k);
				} else if (i < n && isWrappable(unwrapValue(prev[i]))) match = prev[i];
			}
			if (match !== void 0) {
				if (unwrapValue(match) !== nv) reconcileDraft(match, nv, keyFn);
				if (draft[i] !== match) draft[i] = match;
			} else if (unwrapValue(draft[i]) !== nv) draft[i] = nv;
		}
		if (draft.length !== incoming.length) draft.length = incoming.length;
		return;
	}
	for (const k of Object.keys(incoming)) {
		const nv = incoming[k];
		const cur = draft[k];
		const curRaw = unwrapValue(cur);
		if (isWrappable(nv) && isWrappable(curRaw) && Array.isArray(nv) === Array.isArray(curRaw) && (keyFn === null || Array.isArray(nv) || sameKey(keyFn(nv), keyFn(curRaw)))) {
			if (curRaw !== nv) reconcileDraft(cur, nv, keyFn);
		} else if (curRaw !== nv) draft[k] = nv;
	}
	for (const k of Object.keys(draft)) if (!(k in incoming)) delete draft[k];
}
/** Core asks (scheduler `laneDirty`): the lane dirtied the target's guess
* carrier — its readers are the readers of the leaves of the keys the guess
* changed (they link their leaves, and the carrier once they read through
* it): dirtied as the lane's work, with the presence nodes and the
* container (a structural guess). */
/** The nodes the readers of a guess carrier's keys link: the leaves and
* presence nodes of the keys it changed, and the container. */
function readersOf(n, fn) {
	if (n._key !== $PATCH || !n.guess) return;
	const t = n._host;
	const each = (keys) => {
		for (const key of keys) {
			const leaf = t.n?.[key];
			if (leaf !== void 0 && leaf._subs !== null) fn(leaf);
			const has = t.h?.[key];
			if (has !== void 0 && has._subs !== null) fn(has);
		}
	};
	each(n.wk ?? []);
	if (n.del !== null) each(n.del);
	const k = t.k;
	if (k !== null && k._subs !== null) fn(k);
}
GlobalQueue._slotDirty = (n, l) => readersOf(n, (node) => laneDirty(node, l));
/** Core asks (lanes `rerun`): a guess coming back at a landing re-derives
* the carrier's readers there — the readers of its keys' leaves. */
GlobalQueue._slotRerun = (n, t) => readersOf(n, (node) => {
	for (let s = node._subs; s !== null; s = s._nextSub) staleReader(s._sub, t);
});
/** Core asks (guesses.ts `guessWrite`): the family's derive, re-asking in a
* lane of another hold than the one that guessed this target, writes it.
* The two holds merge: the re-ask is their question, and its lane reveals
* with them (D-33, D-34). */
GlobalQueue._slotMerge = (n) => {
	const d = n._host?._fam?.node?._x?._transaction;
	const g = txOf(n);
	if (!d?._lane || sameAction(d, g)) return;
	const h = resolveTx(g._parent);
	merge$1(resolveTx(d._parent), h);
	d.over = resolveTx(h);
	d._held = true;
};
/** Q-D (plan sec. 39): an OLDER question's truth landed beneath a guess
* (`laneWrite` held it — another action's landing is not this guess's
* answer). The guess's edit is re-based over it: the truth frame with the
* guess's own keys over it; a keyed list's order from the guess, rows from
* the truth by key (a guessed row the truth has is the truth's object — the
* row target adopted it, its proxy survives), rows the guess added — or
* carried from another action's guess — kept (their landings judge them),
* truth rows the guess lacks appended unless it removed them. A row the
* guess only carried over from the truth it was written on is that truth's,
* not the guess's: the new truth decides it, so after a new question the
* old list's rows never show beside the new one's (F-1, D-35, #4482;
* `removed`). Unkeyed lists compose positionally — the guess stands as
* written (the documented residue). A current truth re-bases, the same way,
* a guess written while its question was being asked (`g` null, #4525):
* asked before the guess, it is the older question; its rows are held
* beneath the guess. True: the lane holds the landing (`laneWrite`). */
GlobalQueue._laneRebase = (el, truth, older) => {
	const t = el._host;
	if (t === void 0) return false;
	if (el._key !== $PATCH) {
		if (older) return true;
		const g = kgOf(t)?.find((c) => c._config & 2048 && c.removed);
		return g !== void 0 && g.g !== null ? fold(g, truth) : false;
	}
	const guess = latestOf(el);
	if (!older && el.g !== null) return fold(el, truth);
	if (older && el.qs?.has(question)) return true;
	let by;
	if (older) {
		for (const o of kgOf(t)) if (o !== el && o.qs?.has(question)) {
			if (sameAction(txOf(o), txOf(el))) return true;
			by = o.g;
		}
	}
	if (!Array.isArray(truth) || !Array.isArray(guess)) return true;
	const keyFn = t._fam?.key;
	if (!keyFn) return;
	const byKey = /* @__PURE__ */ new Map();
	for (let i = 0; i < truth.length; i++) {
		const r = truth[i];
		const k = isWrappable(r) ? keyFn(r) : void 0;
		if (k !== void 0 && !byKey.has(k)) byKey.set(k, r);
	}
	const used = /* @__PURE__ */ new Set();
	const removed = el.removed ?? /* @__PURE__ */ new Set();
	const rows = [];
	if (el.g === null) txOf(el).over = t._fam.node._x._transaction;
	const guessed = el.g ??= guess.map(arrangementRow, t._fam);
	for (let i = 0; i < guessed.length; i++) {
		const g = guessed[i];
		const k = isWrappable(g) ? keyFn(g) : void 0;
		const tr = k !== void 0 ? byKey.get(k) : void 0;
		if (tr !== void 0) {
			const gt = isWrappable(g) ? lookupTarget(unwrapValue(g), t._fam) : void 0;
			if (gt !== void 0 && lookupTarget(tr, t._fam) === void 0) reconcileState(tr, gt.px, keyFn, true);
			rows.push(tr);
			used.add(k);
		} else if (!removed.has(k) && !by?.includes(g)) rows.push(g);
	}
	for (let i = 0; i < truth.length; i++) {
		const r = truth[i];
		const k = isWrappable(r) ? keyFn(r) : void 0;
		if (k !== void 0 && !used.has(k) && !removed.has(k)) rows.push(r);
	}
	const wk = el.wk ?? (el.wk = /* @__PURE__ */ new Set());
	const n = Math.max(rows.length, guess.length, committed(t).length);
	for (let i = 0; i < n; i++) wk.add(String(i));
	wk.add("length");
	const l = txOf(el);
	setLaneValue(el, l, rows);
	if (!sameRows(guess, rows, t._fam)) laneDirty(el, l);
	return true;
};
/** Two row lists show the same through the proxies: each slot the same
* target (a row the guessed one's target adopted is the same proxy) or
* the same primitive. */
function sameRows(a, b, fam) {
	if (a.length !== b.length) return false;
	for (let i = 0; i < a.length; i++) {
		const x = unwrapValue(a[i]), y = unwrapValue(b[i]);
		if (isWrappable(x)) {
			const xt = lookupTarget(x, fam);
			if (xt === void 0 || xt !== lookupTarget(y, fam)) return false;
		} else if (!isEqual(x, y)) return false;
	}
	return true;
}
/** D-34 for a keyed arrangement guess: rows by key, not positions. A
* current truth that differs folds into the hold beneath it instead of
* voiding the lane: the guess stays the lane's value and the screen's until
* the hold commits, where rows match by key, and the graph outside the lane
* re-derives from the truth now (`foldedRead`). A confirmation is silent
* (A17): only truth readers are told. True: the lane stages the truth
* beneath (`laneWrite`). */
function fold(el, truth) {
	const l = txOf(el);
	if (!l._shown || !el.removed) return false;
	const guess = latestOf(el);
	if ((!el._equals || !el._equals(guess, truth)) && !GlobalQueue._echoes(guess, truth)) l.folded = foldedRead;
	else GlobalQueue._confirmed?.(l);
	if (l.folded) insertSubs(el);
	joinFuture(resolveTx(l._parent ?? l));
	return true;
}
/** A folded lane's guess read by a deriving pass outside the lane, tracked
* or not (`untrack` is about dependencies, not about which world a pass
* derives from), or by `latest()` (`c` null): the hold's world — the truth
* staged beneath the guess, else the value it covered — and the pass joins
* the hold. Lane passes and the screen keep the guess: held truth is masked
* from lane passes only (#3164). The store's own derive reconciles its
* landings against the arrangement the guesses made: it is the author, not
* a reader. */
function foldedRead(c, el) {
	if (c !== null) {
		if (!(el._config & 8192) || passLane !== null || c._type === 1 || c._config & 16 || el._host?._fam?.node === c) return NOT_PENDING;
		const l = txOf(el);
		joinPassAt(c, resolveTx(l._parent ?? l));
	}
	if (el._pendingValue !== NOT_PENDING) return el._pendingValue;
	return covered(el);
}
/** D-34 for a per-key guess (#4329): the derive's draft wrote new objects
* over a target holding guessed rows (`d.length = 0; d.push(...rows)`, or
* `d.issues = rows`). The container on the way down to each guessed row
* reconciles the new object at its slot — in a keyed list, the one with
* the row's key — exactly as a returned landing would: rows match by key,
* a guessed row keeps its target, and its leaves are judged against their
* guesses. With no guess out, rows nothing guessed are left as the draft
* wrote them. */
function pairRows(t, pb, viewed) {
	const fam = t._fam;
	const keyFn = fam.key;
	const list = Array.isArray(pb);
	let at;
	const pair = (k, px, lent) => {
		if (list && at === void 0) {
			at = /* @__PURE__ */ new Map();
			pb.forEach((r, i) => {
				const rk = isWrappable(r) && keyFn ? keyFn(r) : void 0;
				if (rk !== void 0 && !at.has(rk)) at.set(rk, i);
			});
		}
		if (viewed && px[$TARGET].ch) return;
		const i = list ? at.get(k) : k;
		const nv = i === void 0 ? void 0 : pb[i];
		if (isWrappable(nv) && !lookupTarget(nv, fam)) {
			reconcileState(nv, px, keyFn, true);
			if (lent) pb[i] = px;
		}
	};
	for (let c of fam._overlaid ?? []) {
		while (c.u !== t) if ((c = c.u) === null) break;
		if (c !== null) pair(list ? keyFn?.(c.v) : c.pk, c.px);
	}
	if (!keyFn || !list) return;
	if (fam._overlaid?.size) for (const ov of committed(t)) {
		const rt = isWrappable(ov) ? lookupTarget(ov, fam) : void 0;
		if (rt !== void 0) pair(keyFn(ov), rt.px);
	}
	if (!viewed) kgOf(t)?.forEach((c) => {
		const f = guessedValueOf(c);
		if (Array.isArray(f)) for (const r of f) {
			const ft = r?.[$TARGET];
			if (ft?.px === r && ft._fam !== fam) pair(keyFn(r), r, true);
		}
	});
}
/** #4788 (D-33): an action read `key` of `t` (`v`, else the writer's view
* of it): when a live guess wrote that key, a guess the action writes next
* derives from it (core lanes.ts `readGuesses`). A row reached through a
* guessed index, or the length of a guessed arrangement, is navigation, not
* a value the write is computed from: the row's own keys say what was read
* of it. Nor is the keyed diff a returned array is written by (`diffing`):
* the user's own reads are the setter's. */
var diffing = false;
/** #4812: a record a live guess put in place (a replaced child), with the
* record it replaced: what the setter reads under it derives from that
* guess, however deep — where it differs from what the replaced record
* holds (a rewritten row's unchanged `id` is navigation, #4724). */
var placed = /* @__PURE__ */ new WeakMap();
function noteRead(t, key, v) {
	if (!actionDepth || diffing) return;
	const g = guessFor(t, key, false, false);
	const p = g && g._config & 2048 ? null : placed.get(t.v);
	if (!p && !(g && g._config & 2048)) return;
	const l = p ? p[0] : txOf(g), old = unwrapValue(p ? p[1]?.[key] : t.v[key]), r = unwrapValue(v ?? (g ? carrierValue(guessedValueOf(g), key) : t.v[key]));
	if (isWrappable(r)) r !== old && placed.set(r, [l, old]);
	else if (!p || !Object.is(r, old)) readGuesses.push(l, question);
}
/** #4812: presence (`in`) and enumeration in a setter's draft read the key
* set a live guess changed — a key it added or deleted. */
function noteShape(t, key) {
	const kg = actionDepth && !diffing ? kgOf(t) : null;
	if (kg !== null) for (let i = kg.length - 1; i >= 0; i--) {
		const g = kg[i];
		if (g._config & 2048 && (key !== void 0 ? g.del?.has(key) || g.wk?.has(key) && !(key in t.v) : g.del?.size || [...g.wk ?? []].some((k) => !(k in t.v)))) readGuesses.push(txOf(g), question);
	}
}
installOptHooks({
	pair: pairRows,
	draft: optimisticDraft,
	writes: notifyOptimisticWrites,
	view: guessView,
	reconcile: (d, v, k) => {
		diffing = true;
		reconcileDraft(d, v, k);
		diffing = false;
	},
	sweep: sweepOverlaid,
	read: (t, key) => {
		const g = guessFor(t, key);
		const obs = getObserver();
		if (g === null) {
			if (obs !== null) kgOf(t)?.forEach((c) => c.borrowed?.has(key) && link(c, obs));
			return NOT_PENDING;
		}
		const frame = read(g);
		const node = obs !== null ? getNode(t, key) : t.n?.[key];
		if (obs !== null) link(node, obs);
		const v = carrierValue(frame, key);
		if (obs === null) noteRead(t, key, v);
		return serveKeyValue(t, key, v, false, node);
	},
	drafted: (t, key, shape) => shape ? noteShape(t, key) : noteRead(t, key),
	has: (t, key) => {
		const g = guessFor(t, key, true);
		if (g === null) return void 0;
		const obs = getObserver();
		if (obs !== null) link(getHasNode(t, key), obs);
		return key in read(g);
	},
	descriptor: (t, key, array) => {
		const g = guessFor(t, key, true);
		if (g === null) return void 0;
		const obs = getObserver();
		if (obs !== null) link(getHasNode(t, key), obs);
		const frame = read(g);
		if (!(key in frame)) return null;
		const value = frame[key];
		const length = key === "length" && Array.isArray(frame);
		return {
			value,
			writable: true,
			enumerable: !length,
			configurable: !(length && array)
		};
	},
	frame: (t) => {
		const g = newestGuess(t);
		return g === null ? NOT_PENDING : read(g);
	},
	covers: (t, key, shape) => guessFor(t, key, shape, false) !== null,
	judge: (t, truth) => {
		const kg = kgOf(t);
		if (kg === null) return;
		const frame = Array.isArray(truth) ? truth.slice() : { ...truth };
		for (let i = 0; i < kg.length; i++) if (kg[i]._config & 2304) setSignal(kg[i], frame);
	},
	ask: (fam) => {
		if (!fam._overlaid?.size) return;
		if (reasked(fam.node)) return (n) => n._subs._sub._x?._transaction?._lane;
		let a = ~clock;
		for (const g of fam._overlaid) {
			const n = laneNodeOf(g);
			if (n) {
				if (passLane === null) a = clock + 1;
				else if (sameAction(txOf(n), passLane)) return;
			}
		}
		if ((fam._asked = a) > 0) joinFuture(null);
	},
	stands: (t) => {
		const f = t._fam;
		const o = f._overlaid;
		const a = f._asked;
		const d = f.node;
		const c = context;
		if (!o?.size || a === clock + 1 && (passLane === null ? !o.has(t) : ![...o].some((g) => (g = laneNodeOf(g)) && sameAction(txOf(g), passLane))) || a === ~clock) return false;
		const j = heldC === c && heldAt === clock;
		if (linkedTo(c, d)) return j && heldV > 1;
		if (kgOf(t)?.some((g) => g.g === null) && c?._statusFlags & 1) {
			if (c._type === 1) read(d);
			else if (j ? heldV : (heldC = c, heldAt = clock, heldV = held(c))) d._x?._transaction ? (link(d, c), staleReader(c, txOf(d)), heldV = 2) : read(d);
		} else if (c?._depsTail !== void 0 && c._type !== 1 && d._x?._reask && d._x._transaction && !ownFlight(o, txOf(d))) link(d, c), staleReader(c, txOf(d));
		return true;
	},
	park: (t) => {
		for (const fam of overlaidFamilies) if (fam._asked === clock + 1) for (const g of fam._overlaid) {
			const n = laneNodeOf(g, true);
			if (n) merge$1(txOf(n)._parent, t);
		}
	}
});
/** A derivation in the frame's hold (scheduler.ts `blockedBy`): one a
* pending render effect reads, through any chain of pending derivations
* (#4561: memo -> memo -> binding, `mapArray` -> memo -> binding). Each
* derivation is walked once (`seen`): a diamond graph stays linear. */
function held(c, seen = /* @__PURE__ */ new Set()) {
	for (let s = c._subs; s; s = s._nextSub) {
		const r = s._sub;
		if (r._statusFlags & 1 && (r._type === 1 || !r._type && !seen.has(r) && (seen.add(r), held(r, seen)))) return true;
	}
}
/** The last reader judged (`heldC`) this pass (`heldAt`, the pass's `clock`)
* and its verdict (`heldV`: 2 once this pass linked it): a reader's key reads
* come in one run, so each does not re-walk its subscribers. */
var heldC;
var heldAt;
var heldV;
/** A guess in `o` (live or held) belongs to the transaction `f` that holds
* the flight it stands in for. */
function ownFlight(o, f) {
	for (const t of o) for (const n of [...kgOf(t) ?? [], t.dk]) if (n?._x?._transaction) {
		const l = txOf(n);
		if (resolveTx(l._parent ?? l) === f) return true;
	}
	return false;
}
function sameAction(a, b) {
	return resolveTx(a._parent ?? a) === resolveTx(b._parent ?? b);
}
/** Families with a target carrying a lane value — swept at the flush's
* commit (`sweepOverlaid`): a target whose carrier is no lane's any more
* leaves its family's `_overlaid` and drops the carrier. (Not on the read
* path: a guess is pending between the setter and the seam, and a read in
* between must not take the target for clean.) */
var overlaidFamilies = /* @__PURE__ */ new Set();
function markOverlaid(t) {
	const fam = t._fam;
	(fam._overlaid ??= /* @__PURE__ */ new Set()).add(t);
	overlaidFamilies.add(fam);
}
function sweepOverlaid() {
	if (overlaidFamilies.size === 0) return;
	for (const fam of overlaidFamilies) {
		const set = fam._overlaid;
		for (const t of set) if (!laneNodeOf(t)) {
			set.delete(t);
			const live = kgOf(t)?.filter((g) => g._config & 256 || g._pendingValue !== NOT_PENDING);
			if (!live || live.length === 0) carriers.delete(t);
			else carriers.set(t, live);
		} else if (kgOf(t) !== null) {
			const live = kgOf(t).filter((g) => g._config & 10496 || g._pendingValue !== NOT_PENDING);
			if (live.length === 0) carriers.delete(t);
			else carriers.set(t, live);
		}
		if (set.size === 0) overlaidFamilies.delete(fam);
	}
}
/** The node of `t` carrying a lane value, if any — the guess carrier or the
* deep witness (`read`: one a reader's last pass read). */
function laneNodeOf(t, read) {
	for (const n of [...kgOf(t) ?? [], t.dk]) if (n !== null && n._config & 2048) {
		if (!read) return n;
		for (let s = n._subs; s !== null; s = s._nextSub) if (s._gen === s._sub._depGen) return n;
	}
}
function trueFn() {
	return true;
}
var EMPTY = Object.freeze({});
function leafOf(s, kind) {
	return kind === 3 ? (s = s()) || EMPTY : s;
}
/** @internal The record behind an `omit()` proxy: `source` with `hidden`
* keys removed. It is the proxy's TARGET, so the shared handler reads it as
* plain fields — no per-instance closures — and it is what props consumers
* walk directly (`merge`, `spread`, `ssrElement`): a view never materializes
* a copy, and a consumer that knows the record never goes through its traps
* (a `getOwnPropertyDescriptor` trap per key allocates a descriptor and a
* getter, so enumerating a proxy costs more than the copy it was avoiding).
* `hidden` is a key list or a predicate (`omit(props, k => k[0] === "$")`).
*
* An omit over a `merge()` holds the merge's RECORD (`MergeView`, kind
* `SOURCE_MERGE`) — never its proxy, so no read hops through a trap — and is
* one record however many leaves the merge has. A consumer walks it as ONE
* filtered entry (`sourceKeys` / `sourceGet` recurse into the merge's
* sources by function call), and a later `merge()` over it carries the
* record as one entry instead of copying its leaves: on a component chain of
* defaults + omit + spread (`merge(omit(merge(omit(props))))`) the layers
* nest as records, each a few fields, where a flatten to leaf views built a
* view and a combined key list per leaf per layer — the largest allocation
* of a Kobalte-shaped render. A merge leaf may be merge's memo for a
* function source; it is resolved on access. */
var OmitView = class {
	source;
	kind;
	hidden;
	/** see `MergeView.table` */
	table = 0;
	/** see `tableOwnKeys` / `tableDescriptor` */
	keys = void 0;
	descs = void 0;
	constructor(source, kind, hidden) {
		this.source = source;
		this.kind = kind;
		this.hidden = hidden;
	}
};
function isHidden(view, key) {
	const h = view.hidden;
	return typeof h === "function" ? h(key) : h.includes(key);
}
function combineHidden(a, b) {
	if (typeof a !== "function" && typeof b !== "function") {
		const out = a.slice();
		for (let i = 0; i < b.length; i++) out.push(b[i]);
		return out;
	}
	return (key) => (typeof a === "function" ? a(key) : a.includes(key)) || (typeof b === "function" ? b(key) : b.includes(key));
}
function viewSource(view) {
	return leafOf(view.source, view.kind);
}
function recordOf(o) {
	return o[$RECORD];
}
function leafKeys(leaf, kind) {
	if (kind === 0) return Object.keys(leaf);
	if (kind === 2 || leaf[$PROXY] === leaf) {
		const t = leaf[$TARGET];
		return (t?.px === leaf ? t : Reflect).ownKeys(leaf);
	}
	return Object.keys(leaf);
}
/** @internal Own string keys of a source entry — every consumer skips
* symbols itself. */
function sourceKeys(s, kind) {
	if (kind === 1) {
		if (s.kind === 4) return mergeKeysOf(s.source, false, s);
		const keys = leafKeys(viewSource(s), s.kind);
		const out = [];
		for (let i = 0; i < keys.length; i++) if (!isHidden(s, keys[i])) out.push(keys[i]);
		return out;
	}
	return leafKeys(leafOf(s, kind), kind);
}
/** @internal `key in entry`. */
function sourceHas(s, kind, key) {
	if (kind === 1) {
		if (isHidden(s, key)) return false;
		return s.kind === 4 ? mergeHas(s.source, key) : key in viewSource(s);
	}
	return key in leafOf(s, kind);
}
/** @internal `entry[key]` — the source's getter runs once, here. */
function sourceGet(s, kind, key) {
	if (kind === 1) {
		if (isHidden(s, key)) return void 0;
		return s.kind === 4 ? mergeGet(s.source, key) : viewSource(s)[key];
	}
	return leafOf(s, kind)[key];
}
function entryHasStaticKeys(s, kind) {
	if (kind === 0) return true;
	if (kind !== 1) return false;
	if (s.kind === 0) return true;
	return s.kind === 4 && mergeHasStaticKeys(s.source);
}
function mergeHasStaticKeys(view) {
	const f = view.sources, k = view.kinds;
	for (let i = 0; i < f.length; i++) if (!entryHasStaticKeys(f[i], k[i])) return false;
	return true;
}
/** @internal Whether the own key set of a props object cannot change
* reactively: a plain object, or a merge/omit view over plain objects only.
* A consumer may then decide from `Object.getOwnPropertyDescriptor` once —
* "no `children` key" or "a data `children`" holds for the object's lifetime,
* so no tracking scope is needed for it (#3388). For a store, or a view with
* a store or memo leaf, keys can appear later and the reactive path is the
* only correct one. */
function hasStaticKeys(o) {
	if (!($PROXY in o)) return true;
	const r = recordOf(o);
	if (r instanceof MergeView) return mergeHasStaticKeys(r);
	return r !== void 0 && entryHasStaticKeys(r, 1);
}
/**
* Whether `o[key]` can never change for the lifetime of `o`: the key is a
* data property of a plain object, or is absent from an object whose key set
* is fixed. A getter, a key on a store, a memo-backed `merge()` source, or
* any key of an object whose keys can appear later (a store) is not static.
*
* Looks through `merge()`/`omit()` views to the leaf that owns the key. Any
* object will do, but props are the case it exists for: the compiler encodes
* a literal at the call site (`as="button"`) as a data property and an
* expression (`as={isLink() ? "a" : "button"}`) as a getter, so a component
* library reads the caller's own static/dynamic classification of a prop at
* runtime — identically on server and client, the compiler emitting the same
* own DESCRIPTORS on both (the object behind them may differ: the server
* builds props as a plain-prototype instance with shared getters) — and can
* take a no-computation path for the literal:
*
* ```tsx
* const Tag = dynamic(() => props.as, { static: isStatic(props, "as") });
* ```
*
* One descriptor lookup; no read of the value, nothing tracked.
*/
function isStatic(o, key) {
	if ($PROXY in o) {
		if (viewOf(o) === void 0) return false;
		const desc = Reflect.getOwnPropertyDescriptor(o, key);
		return desc === void 0 ? hasStaticKeys(o) : desc.get === void 0;
	}
	const desc = Reflect.getOwnPropertyDescriptor(o, key);
	return desc === void 0 || desc.get === void 0 && desc.set === void 0;
}
function accessorDescriptor(get, enumerable = true) {
	return {
		configurable: true,
		enumerable,
		get,
		set: trueFn
	};
}
/** The descriptor a consumer should see for `key` on an entry —
* the view proxies answer `getOwnPropertyDescriptor` with it, so it tells the
* truth through any depth of merge/omit layers.
*
* A DATA descriptor means "nothing reactive can hide behind this value": the
* key is a data property of a plain-object leaf — the compiler's own
* encoding of a static attribute. Everything else is an accessor: a getter
* on a leaf, a key on a store proxy (its "data" is a signal), or a key on a
* merge memo source (the whole object is reactive). That is what lets a
* consumer skip a reactive node for a static prop at the bottom of a
* component chain, and it is why the store case must NOT forward the store's
* own descriptor, which reports a value.
*
* `configurable: true` always — the target has no such property, and the
* Proxy invariants forbid reporting a non-configurable one. */
function sourceDescriptor(s, kind, key, present = false) {
	if (kind === 1) {
		if (isHidden(s, key)) return void 0;
		return sourceDescriptor(s.source, s.kind, key, present);
	}
	if (kind === 4) return mergeDescriptor(s, key);
	if (kind === 3) return present || key in leafOf(s, kind) ? accessorDescriptor(() => leafOf(s, kind)[key]) : void 0;
	if (kind === 2) {
		if (recordOf(s) !== void 0) return Reflect.getOwnPropertyDescriptor(s, key);
		return present || key in s ? accessorDescriptor(() => s[key]) : void 0;
	}
	const desc = Reflect.getOwnPropertyDescriptor(s, key);
	if (desc === void 0) return void 0;
	if (desc.get !== void 0 || desc.set !== void 0) return accessorDescriptor(() => s[key], desc.enumerable);
	if (desc.configurable) return desc;
	return {
		configurable: true,
		enumerable: desc.enumerable,
		writable: true,
		value: desc.value
	};
}
function sourceEnumerableKeys(s, kind) {
	{
		if (s.kind === 4) return mergeEnumerableKeys(s.source, s);
		const keys = ownEnumerableKeys(viewSource(s));
		const out = [];
		for (let i = 0; i < keys.length; i++) if (!isHidden(s, keys[i])) out.push(keys[i]);
		return out;
	}
}
/** @internal */
var MergeView = class {
	sources;
	kinds;
	/** key → the plain leaf that owns it (later sources win), built by an
	* enumeration or once the reads have paid for it (see `resolvedTable`)
	* when every leaf has static keys; `null` when one doesn't. Until then
	* the slot counts the per-key trap reads so far. One slot rather than a
	* counter field of its own: a view is built per source per component
	* layer, and each field initializer is a measurable share of a
	* constructor that small in the lower JIT tiers. */
	table = 0;
	/** see `tableOwnKeys` / `tableDescriptor` */
	keys = void 0;
	descs = void 0;
	constructor(sources, kinds) {
		this.sources = sources;
		this.kinds = kinds;
	}
};
/** @internal The record behind a merge() or omit() proxy — a `MergeView`
* (flattened `sources` with their `kinds`) or an `OmitView` — or undefined
* for anything else (a plain object, a store, a foreign proxy). Two fast
* traps on a proxy (`has`, then `$RECORD`), none on a plain object. */
function viewOf(o) {
	return o && $PROXY in o ? o[$RECORD] : void 0;
}
/** @internal The resolved key table of a merge/omit view — every own key of
* the view mapped to the plain object that owns it, in merged order (a key
* at the position of the last source that carries it, see `tableSet`) — or
* undefined when it has none: a leaf is a store or a memo source, whose
* keys can change, or the object is not a view at all.
*
* This is the flat object the eager copy used to build, made lazily and
* without copying: one pass over the leaves' own keys, then every
* `get`/`has`/descriptor is one lookup plus one read of the owning leaf, and
* a consumer (`spread` rerunning its effect) walks the table instead of
* re-deriving shadowing from the leaves each time. Own keys only, as the
* copy's were: a plain source's key set is fixed once merged (keys added to
* it later are not seen — the copy didn't see them either).
*
* It is built by an ENUMERATION — the `ownKeys` trap, or a consumer asking
* for it here — or once per-key reads have paid for it (`READS_FOR_TABLE`),
* not on the first read. A per-key read has a direct answer (a walk of the
* sources, last to first, one `in` each) whose cost is the source count,
* while the table's is every key of every leaf, so the walk wins until a
* view has been read about as many times as it has keys. On the server it
* never is: a component reads its props a few times, the element enumerates
* them once through its own source walk, and the view is gone — building on
* first read there cost a component chain a table per layer (profiled on
* the Kobalte-shaped chain: a third of SSR time in the table code and its
* garbage). On the
* client a view read on every reactive rerun crosses the threshold in its
* first few updates and is one lookup per read from then on, as before.
* Once built — by a `spread`, `Object.keys`, `{...props}`, or the count —
* every trap uses it. */
function resolvedTable(o) {
	if (!o || !($PROXY in o)) return void 0;
	const r = recordOf(o);
	if (r instanceof OmitView) return omitTable(r);
	return r === void 0 ? void 0 : mergeTable(r);
}
function mergeTable(view) {
	let table = view.table;
	if (typeof table !== "object") {
		const f = view.sources, k = view.kinds;
		for (let i = 0; i < f.length; i++) if (!entryHasStaticKeys(f[i], k[i])) {
			view.table = null;
			return;
		}
		table = /* @__PURE__ */ new Map();
		collectTable(table, view, void 0);
		view.table = table;
	}
	return table === null ? void 0 : table;
}
function collectTable(table, view, filters) {
	const f = view.sources, k = view.kinds;
	for (let i = 0; i < f.length; i++) {
		const leaf = f[i];
		if (k[i] === 1) {
			if (leaf.kind === 4) {
				if (filters === void 0) filters = [leaf];
				else filters.push(leaf);
				collectTable(table, leaf.source, filters);
				filters.pop();
				continue;
			}
			const src = leaf.source;
			const keys = Reflect.ownKeys(src);
			for (let j = 0; j < keys.length; j++) {
				const key = keys[j];
				if (!isHidden(leaf, key) && !hiddenByAny(filters, key)) tableSet(table, key, src);
			}
		} else {
			const keys = Reflect.ownKeys(leaf);
			for (let j = 0; j < keys.length; j++) {
				const key = keys[j];
				if (!hiddenByAny(filters, key)) tableSet(table, key, leaf);
			}
		}
	}
}
function hiddenByAny(filters, key) {
	if (filters !== void 0) {
		for (let i = filters.length - 1; i >= 0; i--) if (isHidden(filters[i], key)) return true;
	}
	return false;
}
function tableSet(table, key, leaf) {
	if (table.has(key)) table.delete(key);
	table.set(key, leaf);
}
function omitTable(view) {
	let table = view.table;
	if (typeof table !== "object") {
		const src = view.source;
		if (view.kind === 4) {
			if (!mergeHasStaticKeys(src)) {
				view.table = null;
				return;
			}
			table = /* @__PURE__ */ new Map();
			collectTable(table, src, [view]);
		} else if (view.kind === 0) {
			table = /* @__PURE__ */ new Map();
			const keys = Reflect.ownKeys(src);
			for (let j = 0; j < keys.length; j++) {
				const key = keys[j];
				if (!isHidden(view, key)) table.set(key, src);
			}
		} else {
			view.table = null;
			return;
		}
		view.table = table;
	}
	return table === null ? void 0 : table;
}
var propertyIsEnumerable = Object.prototype.propertyIsEnumerable;
function tableOwnKeys(view, table) {
	let keys = view.keys;
	if (keys === void 0) {
		keys = view.keys = [];
		for (const [key, leaf] of table) if (propertyIsEnumerable.call(leaf, key)) keys.push(key);
	}
	return keys;
}
function tableDescriptor(view, table, key) {
	const leaf = table.get(key);
	if (leaf === void 0) return void 0;
	let descs = view.descs;
	if (descs === void 0) descs = view.descs = /* @__PURE__ */ new Map();
	let cached = descs.get(key);
	if (cached === void 0) {
		cached = sourceDescriptor(leaf, 0, key);
		if (cached === void 0) return void 0;
		descs.set(key, cached);
		return cached;
	}
	if (cached.get !== void 0) return cached;
	return {
		configurable: true,
		enumerable: cached.enumerable,
		writable: cached.writable,
		value: leaf[key]
	};
}
var READS_FOR_TABLE = 16;
function mergeReadTable(view) {
	const table = view.table;
	if (typeof table === "object") return table === null ? void 0 : table;
	if (table + 1 < READS_FOR_TABLE) {
		view.table = table + 1;
		return;
	}
	return mergeTable(view);
}
function omitReadTable(view) {
	const table = view.table;
	if (typeof table === "object") return table === null ? void 0 : table;
	if (table + 1 < READS_FOR_TABLE) {
		view.table = table + 1;
		return;
	}
	return omitTable(view);
}
function tableOf(view) {
	const table = view.table;
	return typeof table === "object" && table !== null ? table : void 0;
}
var MISSING = Symbol();
function mergeLookup(view, property) {
	const table = tableOf(view);
	if (table !== void 0) {
		const leaf = table.get(property);
		return leaf === void 0 ? MISSING : leaf[property];
	}
	const f = view.sources, k = view.kinds;
	for (let i = f.length - 1; i >= 0; i--) {
		const kind = k[i];
		if (kind === 0) {
			const s = f[i];
			if (property in s) return s[property];
			continue;
		}
		if (kind === 1) {
			const v = f[i];
			if (isHidden(v, property)) continue;
			if (v.kind === 4) {
				const value = mergeLookup(v.source, property);
				if (value !== MISSING) return value;
				continue;
			}
			const s = viewSource(v);
			if (property in s) return s[property];
		} else {
			const s = leafOf(f[i], kind);
			if (property in s) return s[property];
		}
	}
	return MISSING;
}
function mergeGet(view, property) {
	const value = mergeLookup(view, property);
	return value === MISSING ? void 0 : value;
}
function mergeHas(view, property) {
	const table = tableOf(view);
	if (table !== void 0) return table.has(property);
	const f = view.sources, k = view.kinds;
	for (let i = f.length - 1; i >= 0; i--) if (sourceHas(f[i], k[i], property)) return true;
	return false;
}
function mergeDescriptor(view, property) {
	const table = tableOf(view);
	if (table !== void 0) return tableDescriptor(view, table, property);
	const f = view.sources, k = view.kinds;
	for (let i = f.length - 1; i >= 0; i--) {
		if (!sourceHas(f[i], k[i], property)) continue;
		return sourceDescriptor(f[i], k[i], property, true) ?? accessorDescriptor(() => mergeGet(view, property));
	}
}
function mergeKeysOf(view, enumerable, filter) {
	const out = [];
	collectKeys(view, filter === void 0 ? void 0 : [filter], enumerable, out, null);
	return out;
}
function collectKeys(view, filters, enumerable, keys, owners) {
	const f = view.sources, k = view.kinds;
	for (let i = 0; i < f.length; i++) {
		let leaf = f[i], kind = k[i];
		let filter;
		if (kind === 1) {
			if (leaf.kind === 4) {
				if (filters === void 0) filters = [leaf];
				else filters.push(leaf);
				collectKeys(leaf.source, filters, enumerable, keys, owners);
				filters.pop();
				continue;
			}
			filter = leaf;
			kind = leaf.kind;
			leaf = leaf.source;
		}
		leaf = leafOf(leaf, kind);
		const ks = enumerable ? ownEnumerableKeys(leaf) : leafKeys(leaf, kind);
		for (let j = 0; j < ks.length; j++) {
			const key = ks[j];
			if (filter !== void 0 && isHidden(filter, key)) continue;
			if (hiddenByAny(filters, key)) continue;
			addKey(keys, owners, key, leaf);
		}
	}
}
function addKey(keys, owners, key, owner) {
	const at = keys.indexOf(key);
	if (at !== -1) {
		keys.splice(at, 1);
		if (owners !== null) owners.splice(at, 1);
	}
	keys.push(key);
	if (owners !== null) owners.push(owner);
}
function mergeEnumerableKeys(view, filter) {
	const table = mergeTable(view);
	if (table === void 0) return mergeKeysOf(view, true, filter);
	const keys = tableOwnKeys(view, table);
	if (filter === void 0) return keys;
	const out = [];
	for (let i = 0; i < keys.length; i++) if (!isHidden(filter, keys[i])) out.push(keys[i]);
	return out;
}
var mergeTraps = {
	get(view, property, receiver) {
		if (typeof property === "symbol") {
			if (property === $PROXY) return receiver;
			if (property === $RECORD) return view;
			if (property === $TARGET) return void 0;
		}
		const state = view.table;
		let table;
		if (typeof state !== "object") {
			if (state + 1 < READS_FOR_TABLE) {
				view.table = state + 1;
				const f = view.sources, k = view.kinds;
				for (let i = f.length - 1; i >= 0; i--) {
					if (k[i] !== 0) return mergeGet(view, property);
					const v = f[i][property];
					if (v !== void 0 || property in f[i]) return v;
				}
				return;
			}
			table = mergeTable(view);
			if (table === void 0) return mergeGet(view, property);
		} else if (state === null) return mergeGet(view, property);
		else table = state;
		const leaf = table.get(property);
		return leaf === void 0 ? void 0 : leaf[property];
	},
	has(view, property) {
		if (property === $PROXY) return true;
		if (property === $TARGET || property === $RECORD) return false;
		const table = mergeReadTable(view);
		if (table !== void 0) return table.has(property);
		return mergeHas(view, property);
	},
	set: trueFn,
	deleteProperty: trueFn,
	getOwnPropertyDescriptor(view, property) {
		if (property === $PROXY || property === $TARGET || property === $RECORD) return void 0;
		const table = mergeReadTable(view);
		if (table !== void 0) return tableDescriptor(view, table, property);
		return mergeDescriptor(view, property);
	},
	ownKeys(view) {
		return mergeEnumerableKeys(view);
	}
};
var omitTraps = {
	get(view, property, receiver) {
		if (property === $PROXY) return receiver;
		if (property === $RECORD) return view;
		if (property === $TARGET) return void 0;
		if (view.kind === 4) {
			const table = omitReadTable(view);
			if (table !== void 0) {
				const leaf = table.get(property);
				return leaf === void 0 ? void 0 : leaf[property];
			}
			if (isHidden(view, property)) return void 0;
			return mergeGet(view.source, property);
		}
		if (isHidden(view, property)) return void 0;
		return viewSource(view)[property];
	},
	has(view, property) {
		if (property === $PROXY) return true;
		if (property === $TARGET || property === $RECORD) return false;
		if (view.kind === 4) {
			const table = omitReadTable(view);
			if (table !== void 0) return table.has(property);
			if (isHidden(view, property)) return false;
			return mergeHas(view.source, property);
		}
		if (isHidden(view, property)) return false;
		return property in viewSource(view);
	},
	set: trueFn,
	deleteProperty: trueFn,
	getOwnPropertyDescriptor(view, property) {
		if (property === $PROXY || property === $TARGET || property === $RECORD) return void 0;
		if (view.kind === 4) {
			const table = omitReadTable(view);
			if (table !== void 0) return tableDescriptor(view, table, property);
		}
		return sourceDescriptor(view, 1, property);
	},
	ownKeys(view) {
		if (view.kind === 4) {
			const table = omitTable(view);
			if (table !== void 0) return tableOwnKeys(view, table);
			return sourceEnumerableKeys(view);
		}
		const keys = Reflect.ownKeys(viewSource(view));
		const out = [];
		for (let i = 0; i < keys.length; i++) if (!isHidden(view, keys[i])) out.push(keys[i]);
		return out;
	}
};
/**
* Merges multiple props-like objects into a single proxy that *preserves
* reactivity*. Reads are forwarded to the right-most source that defines the
* property, so later sources override earlier ones (like `Object.assign`).
*
* Function arguments are treated as memo-backed sources — useful for passing
* derived defaults whose computation should track reactively.
*
* The result is a live VIEW of its sources, never a copy: creating it costs
* nothing per key, every read goes to the source that owns the key (a getter
* runs there, a data property is read live), and writing to it is a no-op.
* A single non-function source is returned as is. To own a mutable object,
* copy it: `{ ...merged }` snapshots the current values.
*
* Use this in component bodies to merge defaults / overrides without losing
* Solid's per-property tracking.
*
* Reading props, here and anywhere: a prop's getter is defined only for a
* read through its own object (`props.x`, `{ ...props }`, `Reflect.get`,
* these views). Forwarding its descriptor onto another object and reading it
* there is not supported — the compiler's server-side props keep their state
* on the instance, so the getter needs its object as receiver. A copy that
* must stay live defines its own getter that reads through the source, as
* the no-Proxy paths of merge() and omit() do.
*
* @example
* ```tsx
* function Button(_props: { label: string; type?: string; disabled?: boolean }) {
*   const props = merge({ type: "button", disabled: false }, _props);
*
*   return <button type={props.type} disabled={props.disabled}>{props.label}</button>;
* }
* ```
*/
function merge(...sources) {
	if (sources.length === 1 && typeof sources[0] !== "function") return sources[0];
	const flattened = new Array(sources.length);
	const kinds = new Array(sources.length);
	let n = 0;
	let only = void 0;
	let count = 0;
	for (let i = 0; i < sources.length; i++) {
		const s = sources[i];
		if (!s) continue;
		count++;
		only = s;
		if (typeof s === "function") {
			flattened[n] = createMemo$1(s, {
				name: "merge",
				_extraConfig: CONFIG_KEY_BAG
			});
			kinds[n++] = 3;
			continue;
		}
		if ($PROXY in s) {
			const r = recordOf(s);
			if (r instanceof MergeView) for (let j = 0; j < r.sources.length; j++) {
				flattened[n] = r.sources[j];
				kinds[n++] = r.kinds[j];
			}
			else if (r !== void 0) {
				flattened[n] = r;
				kinds[n++] = 1;
			} else {
				flattened[n] = s;
				kinds[n++] = 2;
			}
			continue;
		}
		flattened[n] = s;
		kinds[n++] = 0;
	}
	if (n !== flattened.length) {
		flattened.length = n;
		kinds.length = n;
	}
	if (SUPPORTS_PROXY) {
		if (count === 1 && typeof only !== "function") return only;
		return new Proxy(new MergeView(flattened, kinds), mergeTraps);
	}
	const defined = Object.create(null);
	let nonTargetKey = false;
	let lastIndex = flattened.length - 1;
	for (let i = lastIndex; i >= 0; i--) {
		const source = flattened[i];
		if (!source) {
			i === lastIndex && lastIndex--;
			continue;
		}
		const sourceKeys = Object.getOwnPropertyNames(source);
		for (let j = sourceKeys.length - 1; j >= 0; j--) {
			const key = sourceKeys[j];
			if (key === "__proto__" || key === "constructor") continue;
			if (!defined[key]) {
				nonTargetKey = nonTargetKey || i !== lastIndex;
				const desc = Object.getOwnPropertyDescriptor(source, key);
				defined[key] = desc.get ? {
					enumerable: true,
					configurable: true,
					get: desc.get.bind(source)
				} : desc;
			}
		}
	}
	if (!nonTargetKey) return flattened[lastIndex];
	const target = {};
	const definedKeys = Object.keys(defined);
	for (let i = definedKeys.length - 1; i >= 0; i--) {
		const key = definedKeys[i], desc = defined[key];
		if (desc.get) Object.defineProperty(target, key, desc);
		else target[key] = desc.value;
	}
	return target;
}
function omit(props, ...keys) {
	let hidden = keys.length === 1 && typeof keys[0] === "function" ? keys[0] : keys;
	if (SUPPORTS_PROXY) {
		let source = props;
		let kind = 0;
		if (typeof props === "function") kind = 3;
		else if ($PROXY in props) {
			kind = 2;
			const r = recordOf(props);
			if (r instanceof OmitView) {
				source = r.source;
				kind = r.kind;
				hidden = combineHidden(r.hidden, hidden);
			} else if (r !== void 0) {
				source = r;
				kind = 4;
			}
		}
		return new Proxy(new OmitView(source, kind, hidden), omitTraps);
	}
	const result = {};
	const propNames = Object.getOwnPropertyNames(props);
	const isHiddenKey = typeof hidden === "function" ? hidden : hidden.length > 4 && propNames.length > hidden.length ? ((blocked) => (key) => blocked.has(key))(new Set(hidden)) : (key) => hidden.includes(key);
	for (const propName of propNames) if (!isHiddenKey(propName)) {
		const desc = Object.getOwnPropertyDescriptor(props, propName);
		if (!desc.get && !desc.set && desc.enumerable && desc.writable && desc.configurable) result[propName] = desc.value;
		else if (desc.get || desc.set) Object.defineProperty(result, propName, {
			enumerable: desc.enumerable,
			configurable: true,
			get: desc.get && desc.get.bind(props),
			set: desc.set && desc.set.bind(props)
		});
		else Object.defineProperty(result, propName, desc);
	}
	return result;
}
function createStore$2(first, second, third) {
	if (typeof first === "function") return createStoreDerived(first, second, third);
	return createStore$1(first, second);
}
/**
* A setter transform that reconciles `value` into the store by key
* (`"id"` by default; `null` positional), preserving store identity for
* surviving rows.
*/
function reconcile(value, key = "id") {
	return (state) => reconcileState(value, state, key);
}
/** Live marks, every declarer — the gate on the probe's walk. */
var active = 0;
/** The verdict readers downstream of `node` — through derivations, stopping
* at effects — re-derive: the mark's one notification (a probe's answer
* changed with no value notifying anyone). Truth readers (`until`, the
* `refresh` waiter) too, which a lagging flight parked (deferred.ts) — but
* not through a derived store, whose leaves change only once its derive
* re-runs: they re-derive at that write. */
function repoll(node, seen = /* @__PURE__ */ new Set(), readers = CONFIG_VERDICT | CONFIG_AUTHORITATIVE) {
	for (let s = node._subs; s !== null; s = s._nextSub) {
		const sub = s._sub;
		if (seen.has(sub)) continue;
		seen.add(sub);
		if (sub._config & readers) enqueueSub(sub);
		if (!sub._type) repoll(sub, seen, readers);
		const fam = sub._fam;
		if (fam) {
			for (const t of fam.live) for (const o of [
				t.n,
				t.h,
				{
					k: t.k,
					d: t.dk
				}
			]) if (o) for (const k of Reflect.ownKeys(o)) o[k] && repoll(o[k], seen, 32768);
		}
	}
}
/** A node is covered by a live mark iff it carries one, or derives — through
* its current dependencies — from one that does. A store slot derives from
* its family's derive (a derived store's leaves are not the derive's
* dependents, store/projection.ts), so coverage hops there. A real error
* outranks an inherited mark (D-23): coverage does not flow through an
* errored node (a direct mark on one still reads pending). Mid-recompute,
* only the validated prefix of the dependency list is this pass's. */
function marked(el, seen) {
	if (el._x !== null && el._x._marks !== 0) return true;
	const c = el;
	if (c._statusFlags & 2 || seen.has(el)) return false;
	seen.add(el);
	if (c._config & 4096) {
		const derive = c._host?._fam?.node;
		return derive != null && marked(derive, seen);
	}
	const tail = c._flags & 4 ? c._depsTail : void 0;
	if (tail !== null) for (let d = c._deps ?? null; d !== null; d = d._nextDep) {
		if (marked(d._dep, seen)) return true;
		if (d === tail) break;
	}
	return false;
}
/** One mark on `node`. The declarer repolls once its bookkeeping is done. */
function mark(node) {
	ext(node)._marks++;
	active++;
}
/** Drops one mark from `node`: true when it was the last — the node's
* verdict readers have re-derived. */
function unmark(node) {
	active--;
	if (--node._x._marks !== 0) return false;
	repoll(node);
	return true;
}
GlobalQueue._marked = (el) => active !== 0 && marked(el, /* @__PURE__ */ new Set());
GlobalQueue._mark = mark;
var scopes = /* @__PURE__ */ new Map();
/** The carrier's last mark released (affects.ts): its scope dies, and the
* nodes that inherited the mark release theirs. */
function releaseMarkScope(carrier) {
	const entry = scopes.get(carrier);
	if (entry === void 0) return;
	scopes.delete(carrier);
	releaseMarksHook(entry._inherited);
}
/** Marks declared outside a transaction: released at the next seam. */
var ambient = [];
/** Releases one scope's marks (a landed transaction's, the ambient list at
* the seam): a node whose last mark drops re-derives its verdict readers. */
function release$1(nodes) {
	for (let i = 0; i < nodes.length; i++) {
		const n = nodes[i];
		if (unmark(n)) releaseMarkScope(n);
	}
	nodes.length = 0;
}
installMarkHooks((nodes) => {
	const done = [];
	for (let i = 0; i < nodes.length; i++) (inFlight(nodes[i]) ? ambient : done).push(nodes[i]);
	nodes.length = 0;
	release$1(done);
}, (parked) => {
	if (ambient.length === 0) return;
	if (parked !== null) {
		const list = parked._marks ??= [];
		for (let i = 0; i < ambient.length; i++) list.push(ambient[i]);
		ambient.length = 0;
		return;
	}
	let kept = 0;
	const done = [];
	for (let i = 0; i < ambient.length; i++) {
		const n = ambient[i];
		if (inFlight(n)) ambient[kept++] = n;
		else done.push(n);
	}
	ambient.length = kept;
	if (done.length !== 0) release$1(done);
});
function inFlight(n) {
	return (n._statusFlags & 1) !== 0 || (n._config & 4096) !== 0 && GlobalQueue._slotFlight?.(n) === true;
}
/** Deferred nodes with a flight up. */
var lagging = /* @__PURE__ */ new Set();
/** The deferred node with a flight up that `c`'s value derives from, if
* any: `c` itself, or one reached through its current dependencies. */
function lagOf(c, seen) {
	if (lagging.has(c)) return c;
	if (seen.has(c)) return;
	seen.add(c);
	if (c._config & 4096) return lagOf(c._host?._fam?.node ?? c, seen);
	const tail = c._flags & 4 ? c._depsTail : void 0;
	if (tail !== null) for (let d = c._deps ?? null; d !== null; d = d._nextDep) {
		const l = lagOf(d._dep, seen);
		if (l) return l;
		if (d === tail) break;
	}
}
GlobalQueue._lagging = (c) => lagging.size !== 0 ? lagOf(c, /* @__PURE__ */ new Set()) : void 0;
/**
* Resolves nested accessors and arrays in a children tree to their rendered
* values. See the `children()` helper in solid-js for the memoized form.
*/
function flatten(children, options) {
	if (typeof children === "function" && !children.length) {
		if (options?.doNotUnwrap) return children;
		do
			children = children();
		while (typeof children === "function" && !children.length);
	}
	if (options?.skipNonRendered && (children == null || children === true || children === false || children === "")) return;
	if (Array.isArray(children)) {
		let results = [];
		if (flattenArray(children, results, options)) return () => {
			let nested = [];
			flattenArray(results, nested, {
				...options,
				doNotUnwrap: false
			});
			return nested;
		};
		return results;
	}
	return children;
}
function flattenArray(children, results = [], options) {
	let notReady = null;
	let needsUnwrap = false;
	for (let i = 0; i < children.length; i++) try {
		let child = children[i];
		if (typeof child === "function" && !child.length) {
			if (options?.doNotUnwrap) {
				results.push(child);
				needsUnwrap = true;
				continue;
			}
			do
				child = child();
			while (typeof child === "function" && !child.length);
		}
		if (Array.isArray(child)) needsUnwrap = flattenArray(child, results, options) || needsUnwrap;
		else if (options?.skipNonRendered && (child == null || child === true || child === false || child === "")) {} else results.push(child);
	} catch (e) {
		if (!(e instanceof NotReadyError)) throw e;
		notReady = e;
	}
	if (notReady) throw notReady;
	return needsUnwrap;
}
/** Boundaries — the display consumers between a frame reader and the root:
* `createLoadingBoundary` (`<Loading>`) and `createErrorBoundary`
* (`<Errored>`).
*
* A boundary is an owner whose context names it (`BOUNDARY`), so every node
* created under it finds it in O(1) and the enclosing boundaries through
* `_parent`; a `tree` (the content, flattened) and an `output` that shows
* the tree or the fallback. The output is a frame reader (CONFIG_REDERIVE):
* status reaching it from its content re-derives it instead of marking it,
* and its pass decides.
*
* Status: `GlobalQueue.notify` asks `catchStatus` before the root. The
* nearest collecting boundary of that status records the reader and shows
* its fallback, and the root never hears of it: a fallback-caught flight
* holds nothing (F-3, F-5). A loading boundary showing content forwards.
*
* The hold asks `hiddenBy`: a reader behind any fallback is not on screen
* and holds nothing (F-3).
*
* Reveal: the seam (`boundarySeam`) drops readers that settled, died, or
* landed and committed; a fallback with none left re-derives its output. A
* held reader is not settled: the content reveals at the commit (#3540).
*
* `on` (loading only): a pass of it after the mount arms the boundary for
* the flush; anything pending under it is collected and the fallback shows
* with the change's frame (D-17). */
/** Context key: the nearest boundary of a node, inherited at creation. */
var BOUNDARY = Symbol("boundary");
var revealHooks = null;
function setRevealHooks(h) {
	revealHooks = h;
}
/** Boundaries with readers to sweep (or an arm to resolve) at the seam. */
var collecting = /* @__PURE__ */ new Set();
var boundaryOf = (node) => node._context[BOUNDARY];
/** An error boundary at or above `b` shows its fallback: content under it
* is not on screen. */
var behindError = (b) => !!b && (b._type === 2 && b._fallback || behindError(b._parent));
/** Catches what reaches it: an error boundary always; a loading one until it
* has shown content, or while re-armed. Behind an error fallback nothing is
* on screen, so the error boundary's recovery re-arms the subtree: a loading
* boundary there has not shown content (D-41, F-4, #4627) — a query; the
* boundary is fresh again once it catches (`caught`). */
var isCollecting = (b) => b._type === 2 || !b._initialized || b._armed || behindError(b._parent);
/** The statuses that keep reader `r` of `b`: `b`'s own and pending — and,
* for a loading boundary behind an error fallback, the error of a reader
* directly under it (an error boundary between them shows that error
* itself; a held signal it waits on has no context): there is nothing to
* reveal, the error shows above. Revealing re-derived the content, whose
* re-read retried the error's source: pending again, caught again, without
* end (#4870). The error's recovery answers the reader, which reveals it
* with the recovered content. */
var keeps = (b, r) => b._type | 1 | (behindError(b._parent) && r._context?.[BOUNDARY] === b ? 2 : 0);
/** A reader `b` waits on: recorded for its `on`, and `b` visited at the seam. */
function record(b, node, source = node) {
	b._readers.set(node, source);
	collecting.add(b);
}
/** The reader goes to the fallback: recorded, and the output re-derives
* (a no-op while the output's own pass is running — its post-check
* decides). */
function caught(b, node, error, source = node) {
	if (b._type === 2) {
		const lane = laneStageHook ? passLane ?? (node._x?._transaction?._lane ? txOf(node) : null) : null;
		if (laneStageHook && !b._fallback) b._lane = lane;
		error ??= node._x?._error;
		source = error?.source ?? node;
		if (source._flags & 64) source = node;
		const caught = unwrapStatusError(error);
		if (laneStageHook && lane) laneStageHook(b._error, lane, true, false);
		setSignal(b._error, caught);
		reportClientError(caught, b._owner, source);
	} else b._initialized = false;
	record(b, node, source);
	if (b._armed) flip(b);
	if (!b._fallback) redraw(b);
	if (revealHooks && b._reveal !== null) revealHooks._changed(b._reveal);
}
/** A re-armed boundary found something pending: fresh again, and the swap
* the arming pass asked for is that pass's lane's (if any): the output is
* the lane's work from its next pass's head — not a re-pass of the
* transaction holding its pending content, which would entangle that
* transaction with the arming frame's (#3540 `on: () => latest(dep)`). */
function flip(b) {
	b._initialized = false;
	b._lane = b._armLane;
	const o = b._output;
	if (!b._lane && o._config & 256 && txOf(o) !== flushTransaction) unhold(o);
	if (laneStageHook && b._lane !== null && b._output !== null) laneStageHook(b._output, b._lane, true, false);
}
function redraw(b) {
	if (b._output !== null && !(b._output._flags & 96)) {
		enqueueSub(b._output);
		schedule();
	}
}
/** `catchHook` (scheduler.ts): status from a frame reader, nearest boundary first.
* A loading boundary on the way records a pending reader whether or not it
* catches it (its `on` may collect it later). */
function catchStatus(node, flags, error) {
	if (flags === 0) {
		if (collecting.size) {
			for (let b = boundaryOf(node); b; b = b._parent) if (!(b._readers.get(node)?._statusFlags & keeps(b, node)) && b._readers.delete(node) && !prune(b, 0)) {
				if (b._fallback) redraw(b);
				if (revealHooks && b._reveal !== null) revealHooks._changed(b._reveal);
			}
		}
		return false;
	}
	for (let b = boundaryOf(node); b; b = b._parent) {
		if (!(b._type & flags)) {
			if (b._fallback && b._type > flags) record(b, node);
			continue;
		}
		if (isCollecting(b)) {
			caught(b, node, error);
			return b._armed ? 2 : true;
		}
		record(b, node);
	}
	return false;
}
/** The nearest loading boundary that would catch `node` was re-armed this
* flush. */
function armedOver(node) {
	for (let b = boundaryOf(node); b; b = b._parent) if (b._type & 1 && isCollecting(b)) return b._armed;
}
/** The nearest boundary on `r`'s chain showing its fallback, if any
* (`hiddenHook`: `r` is behind a fallback). */
function hiddenBy(r, seen) {
	for (let b = boundaryOf(r); b; b = b._parent) if (b._fallback) return b;
	let h, s = r._subs;
	if (seen || r._config & 16384) for (seen ||= /* @__PURE__ */ new Set(), h = r._type != 1; s && (h = seen.size == seen.add(s._sub).size || hiddenBy(s._sub, seen));) s = s._nextSub;
	return h;
}
/** `heldRunHook` (scheduler.ts): a queued run behind a fallback waits for the
* reveal (F-3). A user effect would read a DOM that is not attached; a
* render update mounts Portals and head tags outside the hidden subtree. A
* render effect's first run is synchronous on creation and never comes
* here. The reveal re-queues the run by type (`release`). */
function heldRun(node) {
	const b = hiddenBy(node);
	if (b === void 0 || b._output._config & (laneStageHook ? 2304 : 256)) return false;
	(b._runs ??= /* @__PURE__ */ new Set()).add(node);
	return true;
}
/** `r`, held by error boundary `b` for the error `s` threw, is pending
* again after `s` answered, and a loading boundary between them that has
* not shown content catches it: that boundary is its display, beside the
* recovered content (D-41, F-4, #4627). Not while that boundary's swap to
* its fallback is staged in a hold (a recovery written in an action's tick):
* the error stays up until the hold reveals both (D-41, F-1). */
function caughtBelow(b, r, s) {
	if (!(s._statusFlags & 3 || r._statusFlags & 2)) {
		for (let l = boundaryOf(r); l && l !== b; l = l._parent) if (l._type & 1 && isCollecting(l)) return !(l._output._config & 256);
	}
	return false;
}
/** `n` reads `s`, directly or through derivations wherever they live (a
* hoisted memo, a derived store's derive, a loading boundary's output). Each
* upstream node is walked once (`seen`), so a shared upstream graph costs its
* size, not its paths. */
function reads(n, s, seen) {
	for (let l = n._deps, h; l; l = l._nextDep) if ((h = l._dep) === s || (seen ||= /* @__PURE__ */ new Set()).size < seen.add(h).size && reads(h, s, seen)) return 1;
}
/** Drop the readers that settled or died. Settled: a loading reader no
* longer pending; an error's source neither errored nor in flight, or no
* longer read by the reader that caught it (D-41, #4644). A held reader is
* not settled: the content reveals at the commit. A reader pending again
* after the source that threw answered has no new answer yet: the error
* stays the display (D-41), unless a loading boundary under the error one
* catches it (`caughtBelow`, #4627).
*
* `pass` 0: a reader clearing asks whether it was the last (`catchStatus`).
* The first kept reader ends the walk, so a recovery of N readers walks
* each once (#4526). */
function prune(b, pass) {
	const mask = b._type | 1;
	for (const [r, s] of b._readers) {
		if (!((r._flags | s._flags) & 64)) {
			const k = keeps(b, r);
			if ((r._statusFlags & k || s._statusFlags & k && reads(r, s)) && !(mask & 2 && caughtBelow(b, r, s)) || mask & 2 && s._config & 2097152 || r._config & 32768 && r._flags & 8) {
				if (pass === 0) break;
				continue;
			}
			if ((s !== b._tree || b._armed) && (s._config & 2304) === 256) {
				if (!pass || !b._initialized) continue;
				joinFuture(txOf(s));
			}
		}
		b._readers.delete(r);
	}
	return b._readers.size;
}
/** `boundarySeamHook` (scheduler.ts), end of the seam: readers that settled, died,
* or landed and committed are dropped; a fallback with none left reveals
* next round. An arm resolves: nothing collected, nothing happened. */
function boundarySeam() {
	for (const b of collecting) {
		const flags = b._output._flags;
		if (flags & 64) {
			collecting.delete(b);
			continue;
		}
		if (flags & 32) continue;
		if (!b._initialized) {
			for (const [r] of b._readers) for (const n of r._statusFlags & 1 ? r._x?._pendingSources || [] : [r]) if (!(n._config & 256)) for (let d = n._deps; d; d = d._nextDep) {
				const h = d._dep;
				if (h._config & 256 && (n === r || !txOf(h)._open)) record(b, h);
			}
		}
		prune(b);
		const o = b._output;
		if (b._type & 1 && !b._initialized && o._config & 256 && [...b._readers].every(([, s]) => !(s._statusFlags & 1) && s._config & 256 && txOf(s) === txOf(o))) {
			b._readers.clear();
			b._initialized = true;
		}
		if (b._armed && !b._initialized && !b._ahead) reportOutsideHold(b);
		b._armed = false;
		if (b._readers.size === 0) {
			collecting.delete(b);
			if (b._fallback) redraw(b);
			if (revealHooks && b._reveal !== null) revealHooks._changed(b._reveal);
		}
	}
}
/** DEV, at the re-arm that flipped a boundary to its fallback: a source it
* now waits on is also read by a frame reader outside it — the frame waits
* on the very source, and the fallback can never be seen. Structural, so
* reported once, at the change, naming the source; a display-ahead arm
* (`latest()` in `on`) is the user's choice and not reported. */
function reportOutsideHold(b) {
	const outside = (reader, hop) => {
		if (!(reader._statusFlags & 1) || reader._flags & 64) return false;
		if (reader._type !== 1 && boundaryOf(reader)?._tree !== reader) {
			if (hop) {
				for (let s = reader._subs; s !== null; s = s._nextSub) if (outside(s._sub, false)) return true;
			}
			return false;
		}
		const rb = boundaryOf(reader);
		if (hiddenBy(reader) || rb?._tree === reader && rb._output && hiddenBy(rb._output)) return false;
		for (let o = boundaryOf(reader); o; o = o._parent) if (o === b) return false;
		return true;
	};
	for (const r of b._readers.keys()) {
		const sources = r._x?._pendingSources;
		if (sources === void 0) continue;
		for (const source of sources) {
			if (source._time !== clock) continue;
			for (let s = source._subs; s !== null; s = s._nextSub) {
				if (!outside(s._sub, true)) continue;
				const name = source._name;
				reportDiagnostic(emitDiagnostic({
					code: "LOADING_ON_OUTSIDE_HOLD",
					kind: "async",
					severity: "warn",
					message: `[LOADING_ON_OUTSIDE_HOLD] \`on\` re-armed a Loading boundary, but ${name ? `\`${name}\`` : "a source it is waiting on"} is also read outside it and holds the frame: the fallback can never be seen — the frame waits on the very source the boundary is waiting on. Move the outside read under the boundary so one hold owns the data. (Reading \`latest()\` in \`on\` shows the fallback now, beside the held frame.)`,
					nodeName: name,
					data: { source: name }
				}, b._owner));
				return;
			}
		}
	}
}
installBoundaryHooks(catchStatus, (node, held) => !held && (node._statusFlags & 4 ? catchStatus(node, 1) : armedOver(node)), hiddenBy, boundarySeam, heldRun);
setRevealHooks({
	_register: (controller, b) => controller._register(b),
	_unregister: (controller, b) => controller._unregister(b),
	_changed: (controller) => controller._evaluate()
});
/**
* Observe tier (diagnostics channel, attribution hook slot + interaction
* frame): dev and observe builds. The attribution engine itself is the
* `@solidjs/signals/attribution` entry.
*/
var OBSERVE$2 = OBSERVE$1;
/** Dev tier (devtools hooks, graph traversal, console reporting): dev builds only. */
var DEV$2 = DEV$1;
// node_modules/solid-js/dist/solid.dev.js
function checkForeignCopy() {
	if (!getOwner()) checkForeignOwnerless();
}
var $DEVCOMP = Symbol("COMPONENT_DEV");
function createContext(defaultValue, options) {
	const id = Symbol(options && options.name || "");
	function provider(props) {
		const value = props.value;
		const c = createMemo$1((p) => (p || setContext(provider, value), props.children), { lazy: true });
		return createMemo$1((p) => (p || setContext(provider, value), flatten(c())), {
			lazy: true,
			sync: true
		});
	}
	provider.id = id;
	provider.defaultValue = defaultValue;
	if (arguments.length && defaultValue === void 0) provider._undefinedDefault = true;
	return provider;
}
function useContext(context) {
	checkForeignCopy();
	return getContext(context);
}
function children(fn) {
	const c = createMemo$1(fn, { lazy: true });
	const memo = createMemo$1(() => flatten(c()), {
		name: "children",
		lazy: true,
		sync: true
	});
	memo.toArray = () => {
		const v = memo();
		return Array.isArray(v) ? v : v != null ? [v] : [];
	};
	return memo;
}
function createConsoleTask(name) {
	const createTask = console.createTask;
	return typeof createTask === "function" ? createTask.call(console, name) : void 0;
}
function observedComponent(Comp, props, name, loc) {
	if (typeof Comp !== "function") throw new Error(`createComponent: expected a component function but got ${Comp === null ? "null" : typeof Comp}. A JSX tag resolved to a non-function value — check the import: a missing or misnamed export resolves to undefined.`);
	name ||= Comp.name;
	const label = `<${name || "Anonymous"}>`;
	return createRoot$1(() => {
		const owner = getOwner();
		owner._name = label;
		owner._loc = loc;
		owner._component = {
			fn: Comp,
			props,
			name,
			task: OBSERVE$2.attribution.installed !== null ? createConsoleTask(label) : void 0
		};
		Object.assign(Comp, { [$DEVCOMP]: true });
		return untrack(() => Comp(props), label);
	}, { transparent: true });
}
function createShadowDraft(realDraft, shallow) {
	const shadow = shallow ? Array.isArray(realDraft) ? realDraft.slice() : { ...realDraft } : JSON.parse(JSON.stringify(realDraft));
	let useShadow = true;
	return {
		proxy: new Proxy(shadow, {
			get(_, prop) {
				return useShadow ? shadow[prop] : realDraft[prop];
			},
			set(_, prop, value) {
				if (useShadow) {
					shadow[prop] = value;
					return true;
				}
				return Reflect.set(realDraft, prop, value);
			},
			deleteProperty(_, prop) {
				if (useShadow) {
					delete shadow[prop];
					return true;
				}
				return Reflect.deleteProperty(realDraft, prop);
			},
			has(_, prop) {
				return prop in (useShadow ? shadow : realDraft);
			},
			ownKeys() {
				return Reflect.ownKeys(useShadow ? shadow : realDraft);
			},
			getOwnPropertyDescriptor(_, prop) {
				return Object.getOwnPropertyDescriptor(useShadow ? shadow : realDraft, prop);
			}
		}),
		activate() {
			useShadow = false;
		}
	};
}
function quietAnswer(thenable) {
	let step = 0;
	return { [Symbol.asyncIterator]() {
		return { next() {
			if (step === 0) {
				step = 1;
				return syncThenable({
					done: false,
					value: void 0
				});
			}
			if (step === 1) {
				step = 2;
				return thenable.then((v) => ({
					done: false,
					value: v
				}));
			}
			return Promise.resolve({
				done: true,
				value: void 0
			});
		} };
	} };
}
function hydrateStoreFromAsyncIterable(coreFn, fn, initialValue, options) {
	const expectedId = peekNextChildId(getOwner());
	if (!sharedConfig.has(expectedId)) return null;
	const loaded = sharedConfig.load(expectedId);
	if (!isAsyncIterable(loaded)) return null;
	const srcIt = loaded[Symbol.asyncIterator]();
	const loading = hasLoadingWindow(options);
	let isFirst = true;
	let buffered = null;
	let terminal = false;
	const fail = (e) => {
		terminal = true;
		throw e;
	};
	return coreFn((draft) => {
		if (terminal) return fn(draft);
		const { proxy } = createShadowDraft(draft, options?.shallow);
		subFetch(fn, proxy);
		const process = (res) => {
			if (res.done) {
				terminal = true;
				return {
					done: true,
					value: void 0
				};
			}
			if (isFirst) {
				isFirst = false;
				setSnapshotCapture(false);
				try {
					if (Array.isArray(res.value)) {
						for (let i = 0; i < res.value.length; i++) draft[i] = res.value[i];
						draft.length = res.value.length;
					} else {
						for (const key of Object.keys(draft)) if (!(key in res.value)) delete draft[key];
						Object.assign(draft, res.value);
					}
				} finally {
					setSnapshotCapture(true);
				}
			} else applyPatches(draft, res.value);
			return {
				done: false,
				value: void 0
			};
		};
		return { [Symbol.asyncIterator]() {
			return {
				next() {
					if (isFirst) {
						const r = srcIt.next();
						if (r && typeof r.then === "function") return { then(fn, rej) {
							r.then((v) => {
								let out;
								try {
									out = process(v);
								} catch (e) {
									terminal = true;
									rej(e);
									return;
								}
								fn(out);
							}, (e) => {
								terminal = true;
								rej(e);
							});
						} };
						if (loading) return new Promise((resolvePull) => {
							onHydrationEnd(() => resolvePull(process(r)));
						});
						return syncThenable(process(r));
					}
					if (buffered) {
						const b = buffered;
						buffered = null;
						return b.then(process, fail);
					}
					let r = srcIt.next();
					if (r && typeof r.then === "function") return r.then(process, fail);
					return new Promise((resolvePull) => {
						onHydrationEnd(() => {
							let result = process(r);
							while (!r.done) {
								const peek = srcIt.next();
								if (peek && typeof peek.then === "function") {
									buffered = peek;
									break;
								}
								r = peek;
								if (!r.done) result = process(r);
							}
							resolvePull(result);
						});
					});
				},
				return(value) {
					buffered = null;
					return forwardIteratorReturn(srcIt, value);
				}
			};
		} };
	}, initialValue, options);
}
function wrapStoreFn(fn, options) {
	return (draft) => readSerializedOrCompute(() => fn(draft), draft, options);
}
function hydrateStoreLikeFn(coreFn, fn, initialValue, options, ssrSource) {
	if (ssrSource === "client") return withHydrationGate((hydrated) => coreFn((draft) => {
		if (!hydrated()) return UNASKED;
		return fn(draft);
	}, initialValue, options));
	if (ssrSource === "hybrid") {
		const id = peekNextChildId(getOwner());
		if (!sharedConfig.has(id)) return coreFn(fn, initialValue, options);
		const initP = sharedConfig.load(id);
		let takeover;
		const detect = (draft) => {
			const r = fn(draft);
			takeover = isAsyncIterable(r);
			return r;
		};
		const [hydrated, setHydrated] = createSignal$1(false, { ownedWrite: true });
		let live = false;
		const flip = () => {
			if (!live) setHydrated(true);
		};
		let adopted = false;
		let creating = true;
		let landedOnCreate = false;
		const result = coreFn((draft) => {
			if (live) return fn(draft);
			if (takeover === false) return readSerializedOrCompute(() => fn(draft), draft, options);
			if (hydrated()) {
				live = true;
				const { proxy, activate } = createShadowDraft(draft, options?.shallow);
				const r = fn(proxy);
				if (isAsyncIterable(r)) return wrapFirstYield(r, activate);
				if (r != null && typeof r.then === "function") return quietAnswer(r);
				return r;
			}
			if (adopted) {
				live = true;
				return fn(draft);
			}
			subFetch(detect, draft);
			let answer;
			try {
				answer = readHydratedValue(initP, () => {}, options);
			} catch (e) {
				if (takeover) live = true;
				throw e;
			}
			if (!takeover) return answer;
			adopted = true;
			if (answer != null && typeof answer.then === "function") return adoptedAnswerStream(answer, flip, () => live = true);
			if (creating) landedOnCreate = true;
			else queueMicrotask(flip);
			return answer;
		}, initialValue, options);
		creating = false;
		if (landedOnCreate) flip();
		return result;
	}
	const aiResult = hydrateStoreFromAsyncIterable(coreFn, fn, initialValue, options);
	if (aiResult !== null) return aiResult;
	return coreFn(wrapStoreFn(fn, options), initialValue, options);
}
function hydrateStoreLike(coreFn, fn, initialValue, options) {
	if (noHydrationId()) return coreFn(fn, initialValue, options);
	markTopLevelSnapshotScope();
	return hydrateStoreLikeFn(coreFn, fn, initialValue, options, options?.ssrSource);
}
var NoHydrateContext = {
	id: Symbol("NoHydrateContext"),
	defaultValue: false
};
var sharedConfig = {
	hydrating: false,
	registry: void 0,
	done: false
};
function hydrationGetNextContextId() {
	const o = getOwner();
	if (!o) throw new Error(`getNextContextId cannot be used under non-hydrating context`);
	if (getContext(NoHydrateContext)) return void 0;
	return getNextChildId(o);
}
function hydrationDevPeekNextContextId() {
	const o = getOwner();
	return o && o.id != null ? peekNextChildId(o) : void 0;
}
var noop = () => {};
var _hydrationEndCallbacks = null;
var _pendingBoundaries = 0;
var _hydrationDone = false;
var _snapshotRootOwner = null;
var _claimOwner = null;
var _claimRound;
function isClaiming(served) {
	for (let owner = getOwner(); owner; owner = owner._parent) if (owner === _claimOwner || owner._nc && !served) return owner === _claimOwner;
	return !_claimOwner;
}
function markTopLevelSnapshotScope() {
	if (_snapshotRootOwner) return;
	let owner = getOwner();
	if (!owner) return;
	while (owner._parent) owner = owner._parent;
	markSnapshotScope(owner);
	openLiveScope(owner);
	_snapshotRootOwner = owner;
}
function isHydrationInProgress() {
	return !_hydrationDone && (sharedConfig.hydrating || _pendingBoundaries > 0);
}
function isHydrating() {
	return sharedConfig.hydrating && (!sharedConfig.isClaiming || sharedConfig.isClaiming());
}
function onHydrationEnd(callback) {
	if (_hydrationDone || !sharedConfig.hydrating && _pendingBoundaries === 0) {
		queueMicrotask(callback);
		return;
	}
	if (!_hydrationEndCallbacks) _hydrationEndCallbacks = [];
	_hydrationEndCallbacks.push(callback);
}
function drainHydrationCallbacks() {
	if (_hydrationDone) return;
	_hydrationDone = true;
	_doneValue = true;
	clearSnapshots();
	setSnapshotCapture(false);
	flush();
	const cbs = _hydrationEndCallbacks;
	_hydrationEndCallbacks = null;
	if (cbs) for (const cb of cbs) cb();
	setTimeout(() => {
		if (sharedConfig.verifyHydration) sharedConfig.verifyHydration();
		if (globalThis._$HY) globalThis._$HY.done = true;
		sharedConfig.registry?.clear();
	});
}
function checkHydrationComplete() {
	if (!_hydratingValue && _pendingBoundaries === 0) drainHydrationCallbacks();
}
var _hydratingValue = false;
var _doneValue = false;
var _createMemo;
var _createEffect;
var _hydrateStoreLike;
var MockPromise = /* @__PURE__ */ (() => {
	class MockPromise {
		catch() {
			return new MockPromise();
		}
		then() {
			return new MockPromise();
		}
		finally() {
			return new MockPromise();
		}
	}
	for (const k of [
		"all",
		"allSettled",
		"any",
		"race",
		"reject",
		"resolve",
		"try"
	]) MockPromise[k] = () => new MockPromise();
	MockPromise.withResolvers = () => ({
		promise: new MockPromise(),
		resolve() {},
		reject() {}
	});
	return MockPromise;
})();
var tracing = 0;
function subFetch(fn, prev) {
	const ogFetch = fetch;
	const ogPromise = Promise;
	tracing++;
	try {
		window.fetch = () => new MockPromise();
		Promise = MockPromise;
		const result = fn(prev);
		if (result && typeof result.next === "function" && typeof result[Symbol.asyncIterator] === "function") {
			const it = result[Symbol.asyncIterator]();
			if (it === result) it.next();
		}
		if (result && typeof result.then === "function") result.then(void 0, noop);
		if (result && (typeof result.then === "function" || typeof result[Symbol.asyncIterator] === "function")) forgetThrownRead();
		return result;
	} finally {
		window.fetch = ogFetch;
		Promise = ogPromise;
		tracing--;
	}
}
function syncThenable(value) {
	return { then(fn) {
		fn(value);
	} };
}
var servedPass = (write, adopt) => (x) => {
	flush();
	_hydratingValue = _snapshotRootOwner = !!adopt;
	_claimOwner = ~clock;
	if (adopt) markSnapshotScope(adopt);
	try {
		write(x);
		flush();
	} finally {
		_claimOwner = _hydratingValue = _snapshotRootOwner = null;
		if (adopt) releaseSnapshotScope(adopt);
		checkHydrationComplete();
	}
};
function readHydratedValue(initP, refresh, options) {
	refresh();
	if (initP != null && typeof initP === "object") {
		if (!hasLoadingWindow(options)) {
			if (initP.s === 2) {
				initP.then?.(void 0, noop);
				throw initP.v;
			}
			if (initP.s === 1) return isAsyncIterable(initP.v) ? { [Symbol.asyncIterator]: () => normalizeIterator(initP.v[Symbol.asyncIterator]()) } : initP.v;
		}
		if (typeof initP.then === "function") return { then: (a, b) => initP.then(servedPass(a), servedPass(b)) };
	}
	return initP;
}
var latchedOnce = /* @__PURE__ */ new WeakSet();
function readSerializedOrCompute(compute, prev, options, value) {
	const o = getOwner();
	const gate = nodeGate.get(o);
	if (gate && (sharedConfig.done || gate())) return takeOver(o, gate, compute, prev);
	if (sharedConfig.done) return compute(prev);
	if (!sharedConfig.has(o.id)) {
		const result = compute(prev);
		if (options?.ssrSource !== "hybrid" && result != null && typeof result === "object" && result[LIVE_SOURCE] && result[LIVE_LOCAL] !== void 0) {
			armLiveTakeover(o);
			return result[LIVE_LOCAL];
		}
		return result;
	}
	const initP = sharedConfig.load(o.id);
	if (latchedOnce.has(o)) {
		if (options?.ssrSource !== "hybrid" && _claimOwner !== ~clock && !(initP?.s === 2 && _claimRound === clock)) {
			let p = o;
			while (p && !p._hp) p = p._parent;
			if (!p && !(sharedConfig.hydrating && isClaiming(1))) return compute(prev);
			armLiveTakeover(o);
		}
	} else {
		latchedOnce.add(o);
		if (value && initP?.then) initP.then((v) => markSnapshotScope(o, v), noop);
	}
	return readHydratedValue(initP, () => {
		const traced = subFetch(compute, prev);
		if (options?.ssrSource !== "hybrid" && traced != null && traced[LIVE_SOURCE]) armLiveTakeover(o, !hasLoadingWindow(options) && initP?.then && !initP.s);
		return traced;
	}, options);
}
function takeOver(o, gate, compute, prev) {
	const result = compute(prev);
	if (gate !== TAKEN) {
		nodeGate.set(o, TAKEN);
		if (result != null && typeof result === "object" && result[LIVE_SOURCE]) result[LIVE_RESUME_FROM] = prev;
	}
	return result;
}
var UNASKED = { then() {} };
var LIVE_SOURCE = Symbol.for("solid.LiveSource");
var LIVE_RESUME_FROM = Symbol.for("solid.LiveResumeFrom");
var LIVE_LOCAL = Symbol.for("solid.LiveLocal");
var openScopes = /* @__PURE__ */ new Set();
var liveGates = /* @__PURE__ */ new Map();
var nodeGate = /* @__PURE__ */ new WeakMap();
var TAKEN = () => true;
function liveScopeOf(o) {
	if (openScopes.size === 0) return null;
	let owner = o;
	while (owner) {
		if (openScopes.has(owner)) return owner;
		owner = owner._parent;
	}
	return null;
}
function armLiveTakeover(o, streaming) {
	let gate = nodeGate.get(o);
	if (!gate) {
		const scope = streaming ? null : liveScopeOf(o);
		let entry = liveGates.get(scope);
		if (!entry) {
			entry = createSignal$1(false);
			liveGates.set(scope, entry);
			if (scope === null) onHydrationEnd(() => {
				liveGates.delete(null);
				entry[1](true);
			});
		}
		gate = entry[0];
		nodeGate.set(o, gate);
	}
	gate();
}
function openLiveScope(scope) {
	openScopes.add(scope);
}
function releaseLiveScope(scope) {
	openScopes.delete(scope);
	const entry = liveGates.get(scope);
	if (!entry) return;
	liveGates.delete(scope);
	entry[1](true);
}
function hasLoadingWindow(options) {
	return options != null && typeof options === "object" && ("loadingValue" in options || options.seedLoadingValue === true);
}
function forwardIteratorReturn(it, value) {
	const returned = it.return?.(value);
	return returned && typeof returned.then === "function" ? returned : syncThenable(returned ?? {
		done: true,
		value
	});
}
function pullStep(it) {
	try {
		return it.next();
	} catch (e) {
		const rejected = Promise.reject(e);
		rejected.catch(noop);
		return rejected;
	}
}
function normalizeIterator(it, deferFirst) {
	let first = true;
	let buffered = null;
	return {
		next() {
			if (first) {
				first = false;
				const r = it.next();
				if (r && typeof r.then === "function") return r;
				return deferFirst ? Promise.resolve(r) : syncThenable(r);
			}
			if (buffered) {
				const b = buffered;
				buffered = null;
				return b;
			}
			let latest = pullStep(it);
			if (latest && typeof latest.then === "function") return latest;
			let result = latest;
			while (!latest.done) {
				const peek = pullStep(it);
				if (peek && typeof peek.then === "function") {
					buffered = peek;
					break;
				}
				latest = peek;
				if (!latest.done) result = latest;
				else if (result !== latest) buffered = Promise.resolve(latest);
			}
			return Promise.resolve(result);
		},
		return(value) {
			buffered = null;
			return forwardIteratorReturn(it, value);
		}
	};
}
function applyPatches(target, patches) {
	for (const patch of patches) {
		const path = patch[0];
		let current = target;
		for (let i = 0; i < path.length - 1; i++) current = current[path[i]];
		const key = path[path.length - 1];
		if (patch.length === 1) Array.isArray(current) ? current.splice(key, 1) : delete current[key];
		else if (patch.length === 3) current.splice(key, 0, patch[1]);
		else current[key] = patch[1];
	}
}
function isAsyncIterable(v) {
	return v != null && typeof v[Symbol.asyncIterator] === "function";
}
function noHydrationId() {
	const o = getOwner();
	return !o || o.id == null;
}
function wrapFirstYield(iterable, activate, quiet) {
	const srcIt = iterable[Symbol.asyncIterator]();
	let step = 0;
	return { [Symbol.asyncIterator]() {
		return {
			next() {
				if (step === 0) {
					step = 1;
					return syncThenable({
						done: false,
						value: quiet
					});
				}
				const p = srcIt.next();
				if (step === 1) {
					step = 2;
					return p.then((r) => {
						activate?.();
						return r.done ? r : {
							done: false,
							value: quiet
						};
					});
				}
				return p;
			},
			return(value) {
				return forwardIteratorReturn(srcIt, value);
			}
		};
	} };
}
function adoptedAnswerStream(thenable, onLanded, onRejected) {
	let pulled = false;
	return { [Symbol.asyncIterator]() {
		return { next() {
			if (pulled) {
				onLanded();
				return Promise.resolve({
					done: true,
					value: void 0
				});
			}
			pulled = true;
			return { then(res, rej) {
				thenable.then((v) => res({
					done: false,
					value: v
				}), (e) => {
					onRejected();
					rej(e);
				});
			} };
		} };
	} };
}
function hydrateSignalFromAsyncIterable(coreFn, compute, options) {
	const expectedId = peekNextChildId(getOwner());
	if (!sharedConfig.has(expectedId)) return null;
	const loaded = sharedConfig.load(expectedId);
	if (!isAsyncIterable(loaded)) return null;
	const base = normalizeIterator(loaded[Symbol.asyncIterator](), hasLoadingWindow(options));
	let terminal = false;
	const it = {
		next() {
			const p = base.next();
			return { then(res, rej) {
				return p.then((r) => {
					if (r.done) terminal = true;
					return res(r);
				}, (e) => {
					terminal = true;
					if (rej) return rej(e);
					throw e;
				});
			} };
		},
		return(value) {
			return base.return(value);
		}
	};
	const iterable = { [Symbol.asyncIterator]() {
		return it;
	} };
	return coreFn((prev) => {
		if (terminal) return compute(prev);
		subFetch(compute, prev);
		return iterable;
	}, options);
}
function withHydrationGate(create) {
	const [hydrated, setHydrated] = createSignal$1(false, { ownedWrite: true });
	const result = create(hydrated);
	setHydrated(true);
	return result;
}
function hydrateSignalLike(coreFn, fn, options) {
	if (options?.transparent || noHydrationId()) return coreFn(fn, options);
	markTopLevelSnapshotScope();
	const ssrSource = options?.ssrSource;
	if (ssrSource === "client") return withHydrationGate((hydrated) => coreFn((prev) => {
		if (!hydrated()) return UNASKED;
		return fn(prev);
	}, options));
	if (ssrSource === "hybrid" && sharedConfig.has(peekNextChildId(getOwner()))) {
		let takeover;
		const detect = (prev) => {
			const r = fn(prev);
			takeover = isAsyncIterable(r);
			return r;
		};
		const [hydrated, setHydrated] = createSignal$1(false, { ownedWrite: true });
		let live = false;
		const flip = () => {
			if (!live) setHydrated(true);
		};
		let adopted = false;
		let creating = true;
		let landedOnCreate = false;
		const result = coreFn((prev) => {
			if (live) return fn(prev);
			if (hydrated()) {
				live = true;
				const r = fn(prev);
				return isAsyncIterable(r) ? wrapFirstYield(r, void 0, prev) : r;
			}
			if (adopted) {
				live = true;
				return fn(prev);
			}
			let answer;
			try {
				answer = readSerializedOrCompute(detect, prev, options);
			} catch (e) {
				if (takeover) live = true;
				throw e;
			}
			if (!takeover) return answer;
			adopted = true;
			if (answer != null && typeof answer.then === "function") return adoptedAnswerStream(answer, flip, () => live = true);
			if (creating) landedOnCreate = true;
			else queueMicrotask(flip);
			return answer;
		}, options);
		creating = false;
		if (landedOnCreate) flip();
		return result;
	}
	const aiResult = hydrateSignalFromAsyncIterable(coreFn, fn, options);
	if (aiResult !== null) return aiResult;
	return coreFn((prev) => readSerializedOrCompute(fn, prev, options, true), options);
}
function hydratedCreateMemo(compute, options) {
	if (!sharedConfig.hydrating) return createMemo$1(compute, options);
	return hydrateSignalLike(createMemo$1, compute, options);
}
function hydratedCreateSignal(fn, second) {
	if (typeof fn !== "function" || !sharedConfig.hydrating) return createSignal$1(fn, second);
	return hydrateSignalLike(createSignal$1, fn, second);
}
function hydratedCreateRoot(init, options) {
	return createRoot$1(sharedConfig.hydrating ? (dispose) => {
		markTopLevelSnapshotScope();
		return init(dispose);
	} : init, options);
}
function hydratedEffect(coreFn, compute, effectFn, options) {
	if (!sharedConfig.hydrating || options?.transparent || noHydrationId()) return coreFn(compute, effectFn, options);
	if (options?.ssrSource === "client") {
		let active = false;
		withHydrationGate((hydrated) => coreFn((prev) => {
			if (!hydrated()) return prev;
			active = true;
			return compute(prev);
		}, (next, prev) => {
			if (!active) return;
			return effectFn(next, prev);
		}, options));
		return;
	}
	markTopLevelSnapshotScope();
	coreFn((prev) => readSerializedOrCompute(compute, prev), effectFn, options);
}
function hydratedCreateRenderEffect(compute, effectFn, options) {
	return hydratedEffect(createRenderEffect$1, compute, effectFn, options);
}
function hydratedCreateEffect(compute, effectFn, options) {
	return hydratedEffect(createEffect$1, compute, effectFn, options);
}
function enableHydration() {
	createRoot = hydratedCreateRoot;
	_createMemo = hydratedCreateMemo;
	createSignal = hydratedCreateSignal;
	_hydrateStoreLike = hydrateStoreLike;
	createRenderEffect = hydratedCreateRenderEffect;
	_createEffect = hydratedCreateEffect;
	sharedConfig.getNextContextId = hydrationGetNextContextId;
	sharedConfig.devPeekNextContextId = hydrationDevPeekNextContextId;
	sharedConfig.isHydrationInProgress = isHydrationInProgress;
	sharedConfig.onHydrationEnd = onHydrationEnd;
	sharedConfig.isClaiming = isClaiming;
	const hy = globalThis._$HY;
	if (hy && !hy.f) {
		hy.f = fragmentPolicy;
		const prevFe = hy.fe;
		hy.fe = (id, parent) => {
			prevFe && prevFe(id, parent);
			for (const sub of _revealSubs) sub(id, parent);
		};
		watchTruncation(hy);
	}
	_hydratingValue = sharedConfig.hydrating;
	_doneValue = sharedConfig.done;
	Object.defineProperty(sharedConfig, "hydrating", {
		get() {
			return _hydratingValue;
		},
		set(v) {
			const was = _hydratingValue;
			_hydratingValue = v;
			if (!was && v) {
				_hydrationDone = false;
				_doneValue = false;
				setSnapshotCapture(true);
				_snapshotRootOwner = null;
			} else if (was && !v) {
				if (_snapshotRootOwner) {
					releaseSnapshotScope(_snapshotRootOwner);
					releaseLiveScope(_snapshotRootOwner);
					_snapshotRootOwner = null;
				}
				checkHydrationComplete();
			}
		},
		configurable: true,
		enumerable: true
	});
	Object.defineProperty(sharedConfig, "done", {
		get() {
			return _doneValue;
		},
		set(v) {
			_doneValue = v;
			if (v) drainHydrationCallbacks();
		},
		configurable: true,
		enumerable: true
	});
}
var createMemo = (...args) => {
	return (_createMemo || createMemo$1)(...args);
};
var createSignal = createSignal$1;
var createProjection = (...args) => {
	return sharedConfig.hydrating ? _hydrateStoreLike(createProjection$1, args[0], args[1] ?? {}, args[2]) : createProjection$1(...args);
};
var createStore = (...args) => {
	return typeof args[0] === "function" && sharedConfig.hydrating ? _hydrateStoreLike(createStore$2, args[0], args[1] ?? {}, args[2]) : createStore$2(...args);
};
var createRoot = createRoot$1;
var createRenderEffect = createRenderEffect$1;
var createEffect = (...args) => (_createEffect || createEffect$1)(...args);
var _fragments = /* @__PURE__ */ new Map();
var _truncated = /* @__PURE__ */ new Set();
var _revealSubs = /* @__PURE__ */ new Set();
var _truncationRejectors = /* @__PURE__ */ new Map();
function fragmentState(id) {
	let f = _fragments.get(id);
	if (!f) _fragments.set(id, f = {});
	return f;
}
function fragmentPolicy(id) {
	const f = fragmentState(id);
	if (!_hydrationDone || f.claimed || false) return globalThis.$dfr(id);
	f.held = true;
	return 0;
}
function watchTruncation(hy) {
	const sweep = () => {
		if (!hy.r) return;
		const consumed = dropTruncatedRefs(hy);
		for (const key in hy.r) {
			if (key.length <= 3 || !key.endsWith("_fr")) continue;
			const ref = hy.r[key];
			if (ref && typeof ref === "object" && !ref.s) markTruncated(hy, key.slice(0, -3));
		}
		setTimeout(() => rejectTruncatedRefs(consumed));
	};
	if (typeof document === "undefined") return;
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sweep, { once: true });
	else if (hy.s) sweep();
}
function dropTruncatedRefs(hy) {
	const consumed = [];
	const R = globalThis.$R;
	if (!R || typeof R !== "object") return consumed;
	let registryKeys;
	const sweep = (entry) => {
		if (!entry || typeof entry !== "object" || typeof entry.f !== "function" || !entry.p || typeof entry.p.then !== "function" || entry.p.s) return;
		if (!registryKeys) {
			registryKeys = /* @__PURE__ */ new Map();
			for (const key in hy.r) registryKeys.set(hy.r[key], key);
		}
		const key = registryKeys.get(entry.p);
		if (key === void 0) consumed.push(entry);
		else if (!key.endsWith("_fr")) delete hy.r[key];
	};
	for (const key in R) {
		const value = R[key];
		if (Array.isArray(value)) for (const entry of value) sweep(entry);
		else sweep(value);
	}
	return consumed;
}
function rejectTruncatedRefs(consumed) {
	for (const entry of consumed) {
		if (entry.p.s) continue;
		const err = /* @__PURE__ */ new Error("Hydration value was truncated: the stream ended before it settled.");
		entry.f(err);
		entry.p.s = 2;
		entry.p.v = err;
		entry.p.then(void 0, noop);
	}
}
function markTruncated(hy, id) {
	if (_truncated.has(id)) return;
	_truncated.add(id);
	const err = /* @__PURE__ */ new Error(`Hydration fragment "${id}" was truncated: the stream ended before its content arrived.`);
	const ref = hy.r[id + "_fr"];
	if (ref && typeof ref === "object") {
		ref.s = 2;
		ref.v = err;
	}
	const reject = _truncationRejectors.get(id);
	if (reject) {
		_truncationRejectors.delete(id);
		reject(err);
	}
	for (const sub of _revealSubs) sub(id);
}
function createComponent(Comp, props, name, loc) {
	checkForeignCopy();
	return runAsSolidCopy(() => observedComponent(Comp, props || {}, name, loc));
}
var counter = 0;
function createUniqueId() {
	return sharedConfig.hydrating ? sharedConfig.getNextContextId() : `cl-${counter++}`;
}
var COMPONENT_BINDING = /*#__PURE__*/ Symbol.for("solid.component-binding");
var FLIGHT = /*#__PURE__*/ Symbol("solid.dynamic-flight");
function bindingOf(value) {
	return value?.[COMPONENT_BINDING] || void 0;
}
function dynamicCore(source, options, tagArm) {
	if (options?.static) return staticDynamic(untrack(source), tagArm);
	const sites = /* @__PURE__ */ new Set();
	let deliveredAddress;
	let kept;
	const resolveBinding = (next, prev) => {
		const binding = bindingOf(next);
		if (!binding) return next;
		deliveredAddress = binding.address;
		const prevBinding = bindingOf(prev);
		if (prevBinding && prevBinding.component === binding.component) {
			for (const deliver of sites) deliver(binding.address);
			kept = prev;
			return prev;
		}
		return next;
	};
	const sameInstance = (prev, next) => {
		if (next === kept) {
			kept = void 0;
			if (prev === next) return true;
		}
		const held = bindingOf(prev);
		const incoming = bindingOf(next);
		if (!held || !incoming || held.component !== incoming.component) return prev === next;
		if (deliveredAddress === void 0) return held.address === incoming.address;
		if (incoming.address !== deliveredAddress) {
			deliveredAddress = incoming.address;
			for (const deliver of sites) deliver(incoming.address);
		}
		return true;
	};
	const cached = createMemo((prev) => {
		const next = source();
		if (!next || typeof next.then !== "function") return resolveBinding(next, prev);
		return { [FLIGHT]: next };
	}, {
		lazy: true,
		equals: sameInstance
	});
	return (props) => {
		if (sharedConfig.hydrating) try {
			untrack(cached);
		} catch {
			forgetThrownRead();
		}
		let latest = 0;
		const value = createMemo((prev) => {
			const c = cached();
			if (!c || !c[FLIGHT]) return resolveBinding(c, prev);
			const next = c[FLIGHT];
			const token = ++latest;
			return { then: (onFulfilled, onRejected) => next.then((resolved) => {
				const landed = token === latest ? resolveBinding(resolved, prev) : resolved;
				return onFulfilled ? onFulfilled(landed) : landed;
			}, onRejected) };
		}, { equals: sameInstance });
		return createMemo(() => {
			const component = value();
			switch (typeof component) {
				case "function": {
					Object.assign(component, { [$DEVCOMP]: true });
					const binding = bindingOf(component);
					if (binding) {
						const [address, setAddress] = createSignal(deliveredAddress ??= binding.address, { ownedWrite: true });
						sites.add(setAddress);
						onCleanup(() => sites.delete(setAddress));
						return untrack(() => binding.component(props, address));
					}
					return untrack(() => component(props));
				}
				case "string": return tagArm ? tagArm(component, props) : void 0;
			}
		});
	};
}
function staticDynamic(component, tagArm) {
	if (component && typeof component.then === "function") throw new Error("dynamic(): a static source must resolve synchronously, not to a promise");
	if (typeof component === "function") {
		Object.assign(component, { [$DEVCOMP]: true });
		const binding = bindingOf(component);
		if (binding) {
			const address = () => binding.address;
			return (props) => untrack(() => binding.component(props, address));
		}
		return (props) => untrack(() => component(props));
	}
	if (typeof component === "string" && tagArm) return (props) => tagArm(component, props);
	return () => void 0;
}
var narrowedError = (name) => {
	throw `Attempting to access a stale value from <${name}> that could possibly be undefined. This may occur because you are reading the accessor returned from the component at a time where it has already been unmounted. We recommend cleaning up any stale timers or async, or reading from the initial condition.`;
};
function For(props) {
	const options = "fallback" in props ? {
		keyed: props.keyed,
		fallback: () => props.fallback
	} : { keyed: props.keyed };
	options.name = "<For>";
	const owner = getOwner();
	let mapped;
	const create = () => runWithOwner(owner, () => mapArray(() => props.each, props.children, options));
	if (sharedConfig.hydrating) mapped = create();
	const list = () => (mapped ?? (mapped = create()))();
	return list;
}
function Show(props) {
	const keyed = props.keyed;
	const conditionValue = createMemo$1(() => props.when, { name: "condition value" });
	const condition = keyed ? conditionValue : createMemo$1(conditionValue, {
		equals: (a, b) => !a === !b,
		name: "condition",
		sync: true
	});
	return createMemo$1(() => {
		const c = condition();
		if (c) {
			const child = props.children;
			return typeof child === "function" && child.length > 0 ? keyed ? untrack(() => child(c), "<Show>") : untrack(() => child(() => {
				condition() || narrowedError("Show");
				return conditionValue();
			}), "<Show>") : child;
		}
		return props.fallback;
	}, {
		name: "value",
		sync: true
	});
}
function Switch(props) {
	const chs = children(() => props.children);
	const switchFunc = createMemo$1(() => {
		const mps = chs.toArray();
		let func = () => void 0;
		for (let i = 0; i < mps.length; i++) {
			const index = i;
			const mp = mps[i];
			if (mp == null) continue;
			const prevFunc = func;
			const conditionValue = createMemo$1(() => prevFunc() ? void 0 : mp.when, { name: "condition value" });
			const condition = mp.keyed ? conditionValue : createMemo$1(conditionValue, {
				equals: (a, b) => !a === !b,
				name: "condition",
				sync: true
			});
			func = () => {
				const prev = prevFunc();
				if (prev) return prev;
				const c = condition();
				return c ? [
					index,
					c,
					conditionValue,
					mp
				] : void 0;
			};
		}
		return func;
	}, {
		name: "conditions",
		sync: true
	});
	return createMemo$1(() => {
		const sel = switchFunc()();
		if (!sel) return props.fallback;
		const [index, value, conditionValue, mp] = sel;
		const child = mp.children;
		return typeof child === "function" && child.length > 0 ? mp.keyed ? untrack(() => child(value), "<Match>") : untrack(() => child(() => {
			untrack(switchFunc)()?.[0] === index || narrowedError("Match");
			return conditionValue();
		}), "<Match>") : child;
	}, {
		name: "eval conditions",
		sync: true
	});
}
function Match(props) {
	return props;
}
var SKILLS_URL = "https://github.com/solidjs/solid/blob/next/packages";
var SKILL_PATH = "solid-js/skills/reactivity-diagnostics/SKILL.md";
function installConsoleFooter() {
	const guideUrl = DEV$2.guideUrl;
	setConsoleFooter((event) => {
		const anchor = `#${event.code.toLowerCase()}`;
		const base = `[${event.code}] what it means and how to fix it: ${guideUrl(event.code)}\n[${event.code}] agent repair guide: node_modules/${SKILL_PATH}${anchor} — ${SKILLS_URL}/solid/skills/reactivity-diagnostics/SKILL.md${anchor}`;
		return event.kind === "perf" || event.kind === "graph" || event.kind === "responsiveness" ? base + `\n[${event.code}] deeper evidence: import { attribution } from "solid-js/attribution"; attribution.enable() explains every re-run — why-chains, costs(), feedback(), history("hold" | "waterfall") — agent loop: node_modules/@solidjs/diagnostics/skills/agent-loops/SKILL.md — ${SKILLS_URL}/diagnostics/skills/agent-loops/SKILL.md` : base;
	});
}
var OBSERVE = OBSERVE$2;
var DEV = DEV$2;
installConsoleFooter();
export { onCleanup as A, enforceLoadingBoundary as B, $PROXY as C, isStatic as D, hasStaticKeys as E, sourceHas as F, resetErrorHalt as G, getObserver as H, sourceKeys as I, untrack as J, runRefCallback as K, viewOf as L, reconcile as M, resolvedTable as N, merge as O, sourceGet as P, ROOT_ERROR_HOOK as R, useContext as S, flatten as T, getOwner as U, flush as V, heldRead as W, createUniqueId as _, Show as a, isHydrating as b, createComponent as c, createMemo as d, createProjection as f, createStore as g, createSignal as h, OBSERVE as i, onSettled as j, omit as k, createContext as l, createRoot as m, For as n, Switch as o, createRenderEffect as p, runWithOwner as q, Match as r, children as s, DEV as t, createEffect as u, dynamicCore as v, OmitView as w, sharedConfig as x, enableHydration as y, createOwner as z };
