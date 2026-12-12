import { D as template, S as setAttribute, d as effect, f as getNextElement, g as memo, h as insert, p as getNextMarker, x as scope } from "./web.dev.CAipSST6.js";
import { c as createComponent, d as createMemo, n as For } from "./solid.dev.0vK90Kku.js";
import { m as Button } from "./hugeicons.ChDgbBeh.js";
import { i as DialogTitle, n as DialogContent, r as DialogDescription, t as Dialog } from "./dialog.c0466MUx.js";
import { t as Input } from "./input.K5_IVz0s.js";
import { i as SelectTrigger, n as SelectContent, r as SelectItem, t as Select } from "./select.c-81_A5J.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { t as Textarea } from "./textarea.DiD7_Bm4.js";
import { H as requestProblem, I as pollState, V as requestHint, _ as setRequestPick, f as requestOpen, g as setRequestOpen, m as sendRequest, p as requestPick, r as envelope, x as snapshots } from "./state.CHsjMO7M.js";
// src/app/factory/request.tsx
var _tmpl$ = /* @__PURE__ */ template(`<form id=factory-request-form class="flex flex-col gap-3"><div class="flex flex-col gap-1.5 text-[.8125rem] font-medium"><span id=factory-request-repo-label>Repo</span><!$><!/></div><div class="flex flex-col gap-1.5 text-[.8125rem] font-medium"><label for=factory-request-title>Title</label><!$><!/></div><div class="flex flex-col gap-1.5 text-[.8125rem] font-medium"><label for=factory-request-body>Description</label><!$><!/></div><p class="factory-request-problem min-h-4 text-[.75rem] text-muted-foreground empty:hidden"role=status></p><p class="factory-request-failure text-[.75rem] text-destructive empty:hidden"role=alert></p><div class="flex justify-end gap-2"><!$><!/><!$><!/>`);
var [title, setTitle] = syncSignal("");
var [body, setBody] = syncSignal("");
var [sending, setSending] = syncSignal(false);
/** The daemon's or `gh`'s refusal, shown until the next try; the fields keep their text. */
var [failure, setFailure] = syncSignal(null);
function RequestDialog() {
	const repos = createMemo(() => snapshots().map((s) => s.repo).sort((a, b) => a.localeCompare(b)));
	/** Repos whose factory has stopped polling: a request there waits until it runs again. */
	const stale = createMemo(() => new Set(snapshots().filter((s) => pollState(s, envelope()?.now ?? 0).kind === "stale").map((s) => s.repo)));
	const problem = createMemo(() => requestProblem(title(), body()));
	const shownProblem = () => requestHint(title(), body());
	const label = (r) => stale().has(r) ? `${r} (not polling)` : r;
	let titleEl;
	const close = () => {
		setRequestOpen(false);
		setFailure(null);
	};
	const submit = async (e) => {
		e.preventDefault();
		const repo = requestPick();
		if (!repo || problem() || sending()) return;
		setSending(true);
		setFailure(null);
		const refused = await sendRequest(repo, title(), body());
		setSending(false);
		if (refused) {
			if (requestOpen()) setFailure(refused);
			return;
		}
		setTitle("");
		setBody("");
		close();
	};
	return createComponent(Dialog, {
		get open() {
			return requestOpen();
		},
		onOpenChange: (next) => next ? setRequestOpen(true) : close(),
		get children() {
			return createComponent(DialogContent, {
				id: "factory-request",
				initialFocus: () => titleEl,
				class: "sm:max-w-md",
				get children() {
					return [
						createComponent(DialogTitle, { children: "New request" }),
						createComponent(DialogDescription, {
							class: "text-[.8125rem] text-muted-foreground",
							children: "Files a GitHub issue labelled for the factory. It starts on the next poll."
						}),
						(() => {
							var _el$ = getNextElement(_tmpl$);
							var _el$2 = _el$.firstChild;
							var _el$4 = _el$2.firstChild.nextSibling;
							var [_el$5, _el$6] = getNextMarker(_el$4.nextSibling);
							var _el$7 = _el$2.nextSibling;
							var _el$9 = _el$7.firstChild.nextSibling;
							var [_el$10, _el$11] = getNextMarker(_el$9.nextSibling);
							var _el$12 = _el$7.nextSibling;
							var _el$14 = _el$12.firstChild.nextSibling;
							var [_el$15, _el$16] = getNextMarker(_el$14.nextSibling);
							var _el$17 = _el$12.nextSibling;
							var _el$18 = _el$17.nextSibling;
							var _el$19 = _el$18.nextSibling;
							var _el$20 = _el$19.firstChild;
							var [_el$21, _el$22] = getNextMarker(_el$20.nextSibling);
							var _el$23 = _el$21.nextSibling;
							var [_el$24, _el$25] = getNextMarker(_el$23.nextSibling);
							_el$.addEventListener("submit", submit);
							insert(_el$2, createComponent(Select, {
								get value() {
									return requestPick() ?? void 0;
								},
								onValueChange: (v) => v && setRequestPick(v),
								get children() {
									return [createComponent(SelectTrigger, {
										id: "factory-request-repo",
										"aria-labelledby": "factory-request-repo-label",
										class: "w-full justify-between font-normal",
										get children() {
											return memo(() => {
												return !!requestPick();
											})() ? label(requestPick()) : "No factory is running";
										}
									}), createComponent(SelectContent, {
										"aria-label": "Repo",
										align: "start",
										get children() {
											return createComponent(For, {
												get each() {
													return repos();
												},
												children: (r) => createComponent(SelectItem, {
													value: r,
													label: r,
													get children() {
														return label(r);
													}
												})
											});
										}
									})];
								}
							}), _el$5, _el$6);
							insert(_el$7, createComponent(Input, {
								ref: (el) => {
									titleEl = el;
								},
								id: "factory-request-title",
								name: "title",
								required: true,
								autocomplete: "off",
								get value() {
									return title();
								},
								onValueChange: (v) => setTitle(v)
							}), _el$10, _el$11);
							insert(_el$12, createComponent(Textarea, {
								id: "factory-request-body",
								name: "body",
								required: true,
								rows: 6,
								class: "resize-y font-normal",
								get value() {
									return body();
								},
								onInput: (e) => setBody(e.currentTarget.value)
							}), _el$15, _el$16);
							insert(_el$17, scope(() => {
								return shownProblem() ?? "";
							}));
							insert(_el$18, scope(() => {
								return failure() ?? "";
							}));
							insert(_el$19, createComponent(Button, {
								type: "button",
								variant: "ghost",
								onClick: close,
								children: "Cancel"
							}), _el$21, _el$22);
							insert(_el$19, createComponent(Button, {
								type: "submit",
								id: "factory-request-create",
								get disabled() {
									return !requestPick() || problem() !== null || sending();
								},
								get children() {
									return sending() ? "Creating…" : "Create";
								}
							}), _el$24, _el$25);
							effect(() => !failure(), (_v$) => {
								setAttribute(_el$18, "hidden", _v$);
							});
							return _el$;
						})()
					];
				}
			});
		}
	});
}
export { RequestDialog };
