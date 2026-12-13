// Each tab's card: its status on the tab (a glyph), archived tabs out of the
// strip, and a bell when a card starts needing you. The board follows `s.card`.
import { api } from '../daemon/client.ts';
import { ring } from '../sessions/bell.ts';
import { repoName } from '../sessions/labels.ts';
import type { Session, SessionInfo } from '../sessions/store.ts';
import { asStatus, type Card, prsOf, type Status } from './model.ts';
import { dropMark, expectMove, type Marks, takeMark } from './motion.ts';

export const cardOf = (info: SessionInfo): Card => ({
  status: asStatus(info.status),
  statusAt: info.status_at ?? 0,
  note: info.note ?? null,
  cwd: info.cwd ?? null,
  prompt: info.pending_prompt ?? null,
  command: info.pending_command ?? null,
  agent: info.agent_command ?? null,
  acp: info.acp_command ?? null,
  branch: info.branch ?? null,
  prs: prsOf(info),
  prError: null,
  cleanupNote: info.cleanup_note ?? null,
  repo: info.repo_root ? repoName(info.repo_root) : null,
  factoryRepo: info.factory_repo ?? null,
  factoryIssue: info.factory_issue ?? null,
  factoryStage: info.factory_stage ?? null,
});

// Draws a status change. The board registers it (motion-layer.tsx); it calls
// `apply` once, as it likes: after reading where the card is, and before
// reading where it went. None before the board loads: a plain apply.
type Mover = (id: string, apply: () => void, animate: boolean) => void;
let mover: Mover | null = null;
export function setMotion(fn: Mover | null): void {
  mover = fn;
}

// The card menu's marks (motion.ts): its own change comes back as a user
// event, which doesn't animate by itself.
const marks: Marks = new Map();
export const markMove = (id: string, status: Status): void => expectMove(marks, id, status, Date.now());
export const unmarkMove = (id: string): void => dropMark(marks, id);

// The tab's glyph, its title and `.archived` follow `s.card` (tab.tsx), as
// does the board. A change of status animates (the card slides, or fades) if
// `animate` says so (a hook's), or the card menu marked it; a drag, another
// browser's change, a re-read and a rollback don't. `also` runs just before
// the card is set, inside what the board draws (a hook's reorder of the tabs).
export function applyCard(s: Session, card: Card, opts?: { animate?: boolean; also?: () => void }): void {
  const before = s.card().status;
  const apply = () => {
    opts?.also?.();
    s.setCard(card); // an archived one leaves the strip and its groups
    if (before !== 'needs_input' && card.status === 'needs_input') ring(s);
  };
  if (before === card.status || !mover) {
    apply();
    return;
  }
  const marked = takeMark(marks, s.id, card.status, Date.now());
  mover(s.id, apply, marked || !!opts?.animate);
}

// A drag on the board: always applies.
export async function setStatus(s: Session, status: Status): Promise<void> {
  const info = await api<SessionInfo>('PATCH', `/${s.id}/status`, { status, source: 'user' });
  if (info) applyCard(s, cardOf(info));
}

// A move the user asked for, from the card menu or a row's hovercard: it
// animates (marked first: whichever of the optimistic write, the response and
// its echo reaches the card first takes the mark). Archive stops the shell, so
// the card is marked archived before Exit, to stay. A failure puts it back.
// True once the daemon saved it; false for no move or a failed one.
export async function moveCard(s: Session, status: Status): Promise<boolean> {
  const prev = s.card();
  if (prev.status === status) return false;
  markMove(s.id, status);
  if (status === 'archived') applyCard(s, { ...prev, status: 'archived' });
  try {
    await setStatus(s, status);
    return true;
  } catch (err) {
    console.error(err);
    unmarkMove(s.id);
    if (status === 'archived') applyCard(s, prev);
    return false;
  }
}
