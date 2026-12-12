import { n as api, t as ApiError } from "./client.Bp2RwSXm.js";
import { t as syncSignal } from "./sync-signal.D-_mCEbV.js";
import { Ht as cardOf, Vt as applyCard } from "./card-menu.C9ZuQ84-.js";
import { W as createdPr } from "./mic-button.CbJX7H70.js";
// src/app/board/create-pr.ts
var [creating, setCreating] = syncSignal(/* @__PURE__ */ new Set());
var creatingPr = (id) => creating().has(id);
function mark(id, on) {
	const next = new Set(creating());
	if (on) next.add(id);
	else next.delete(id);
	setCreating(next);
}
function createPr(session, draft) {
	if (creating().has(session.id)) return;
	mark(session.id, true);
	const popup = window.open("about:blank", "_blank");
	if (popup) popup.opener = null;
	(async () => {
		try {
			const info = await api("POST", `/${session.id}/pr`, { draft });
			if (!info) {
				popup?.close();
				return;
			}
			const card = cardOf(info);
			applyCard(session, {
				...card,
				prError: null
			});
			const made = createdPr(card)?.url;
			if (made && popup) popup.location.href = made;
			else popup?.close();
		} catch (err) {
			popup?.close();
			const message = err instanceof ApiError ? err.message : "Couldn't create the pull request";
			applyCard(session, {
				...session.card(),
				prError: message
			});
		} finally {
			mark(session.id, false);
		}
	})();
}
export { creatingPr as n, createPr as t };
