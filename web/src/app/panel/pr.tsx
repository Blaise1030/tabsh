// The Pull request tab's body: the card's branch and its pull request. With a PR
// it shows the PR's state, a link that opens it and the branch; with none, the
// branch and Create PR / Create draft PR, which are the card menu's own action
// (board/create-pr.ts). One element for every card: it shows the active card's.
// A card whose worktree merge cleanup has cleared keeps its PR link here until
// the tab closes, though the Pull request is no longer offered for it.

import type { JSX } from '@solidjs/web';
import { Show } from 'solid-js';
import { createPr, creatingPr } from '../board/create-pr.ts';
import { PR_BADGE, prBadge } from '../board/worktree.ts';
import { Button } from '../kit/button.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import { active, type Session } from '../sessions/store.ts';
import { icons } from '../ui/icons.tsx';

// Whether the tab is on screen (selected, in a panel that shows), set by the panel.
const [shown, setShown] = syncSignal(false);
export const showPr = (on: boolean): void => {
  setShown(on);
};

const LABEL = 'text-muted-foreground text-xs';

function PrCard(props: { session: Session }): JSX.Element {
  const card = () => props.session.card();
  return (
    <div class="flex flex-col gap-4 p-4 text-[.8125rem]">
      <Show when={card().branch}>
        {(branch) => (
          <div class="flex flex-col gap-1">
            <span class={LABEL}>Branch</span>
            <code class="pr-branch break-all font-mono">{branch()}</code>
          </div>
        )}
      </Show>
      <Show
        when={card().prUrl}
        fallback={
          <Show when={card().branch}>
            <div class="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={creatingPr(props.session.id)}
                onClick={() => createPr(props.session, false)}
              >
                {icons.arrowUpRight()}
                Create PR
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={creatingPr(props.session.id)}
                onClick={() => createPr(props.session, true)}
              >
                {icons.arrowUpRight()}
                Create draft PR
              </Button>
            </div>
          </Show>
        }
      >
        {(url) => (
          <div class="flex flex-col gap-1">
            <span class={LABEL}>Pull request</span>
            <div class="flex flex-wrap items-center gap-2">
              <Show when={prBadge(card().prState)}>
                {(badge) => (
                  <span class={PR_BADGE} data-state={badge().state}>
                    {badge().label}
                  </span>
                )}
              </Show>
              <a
                class="pr-link inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline [&>svg]:size-3.5"
                href={url()}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open pull request
                {icons.arrowUpRight()}
              </a>
            </div>
          </div>
        )}
      </Show>
      <Show when={card().prError}>
        {(err) => <p class="pr-error m-0 wrap-anywhere text-destructive text-xs">{err()}</p>}
      </Show>
    </div>
  );
}

export function PrBody(): JSX.Element {
  return (
    <section id="pr" aria-label="Pull request" hidden={!shown()} class="absolute inset-0 overflow-auto bg-background">
      <Show when={active()} keyed>
        {(s) => <PrCard session={s} />}
      </Show>
    </section>
  );
}
