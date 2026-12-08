// A UI card's permission posture: Ask (requests wait in the chat) or
// Allow all (the daemon answers them as allow). Per live agent process;
// a restarted agent goes back to Ask.
import type { JSX } from '@solidjs/web';
import { createEffect } from 'solid-js';
import { ApiError } from '../daemon/client.ts';
import { InputGroupButton } from '../kit/input-group.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { icons } from '../ui/icons.tsx';
import { fetchApprovals, postApprovals } from './client.ts';

export function ApprovalsToggle(props: { sessionId: string; onError: (message: string | null) => void }): JSX.Element {
  const [auto, setAuto] = syncSignal(false);
  const [pending, setPending] = syncSignal(false);
  let loadedFor = '';

  createEffect(
    () => props.sessionId,
    (id) => {
      loadedFor = id;
      setAuto(false);
      void fetchApprovals(id)
        .then((next) => {
          if (loadedFor === id) setAuto(next.auto);
        })
        .catch(() => {
          /* no chat yet — Ask is the safe default */
        });
    },
  );

  const toggle = async () => {
    if (pending()) return;
    setPending(true);
    try {
      const next = await postApprovals(props.sessionId, !auto());
      setAuto(next.auto);
      props.onError(null);
    } catch (e) {
      props.onError(e instanceof ApiError ? e.message : 'Could not change the approvals setting.');
    } finally {
      setPending(false);
    }
  };

  const title = () =>
    auto() ? 'Permission requests are approved automatically' : 'Permission requests wait for you in the chat';

  return (
    <InputGroupButton
      size="sm"
      variant="ghost"
      // On (Allow all), it is filled.
      class="rounded-md aria-pressed:bg-muted aria-pressed:text-foreground dark:aria-pressed:bg-input/50"
      aria-label="Approvals"
      aria-pressed={auto() ? 'true' : 'false'}
      disabled={pending()}
      title={title()}
      onClick={() => void toggle()}
    >
      {auto() ? icons.shieldOff() : icons.shield()}
      <span>{auto() ? 'Allow all' : 'Approve'}</span>
    </InputGroupButton>
  );
}
