// The Pull requests tab's Description | Files changed tabs (#403). A plain card's PR
// view (its one PR, or the one picked from several) has them under the PR's head; a
// worktree card has them above the tab's content. Files changed is what the tab
// showed before; Description is the PR's body (`gh pr view --json body`, through the
// daemon's `/prs/description`), drawn as markdown by `description-md.tsx`, loaded
// through `import()` as the first body arrives. The tab picked is kept per card
// while the page lives.

import { Dynamic, type JSX } from '@solidjs/web';
import { createEffect, For, Show } from 'solid-js';
import { ApiError, api } from '../daemon/client.ts';
import { syncSignal } from '../kit/sync-signal.ts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../kit/tabs.tsx';
import { cn } from '../kit/utils.ts';
import type { CardPr, Session } from '../sessions/store.ts';
import {
  type PrDescription as Answer,
  DEFAULT_PR_TAB,
  descriptionLabel,
  NO_DESCRIPTION,
  NO_PR_YET,
  PR_TABS,
  type PrTab,
  prDescriptionPath,
} from './description.ts';

const LABEL = 'text-muted-foreground text-xs';

// The tab each card shows, by card id; a card not in it shows `DEFAULT_PR_TAB`.
const [tabs, setTabs] = syncSignal<ReadonlyMap<string, PrTab>>(new Map());

/** The tab card `id`'s PR views show. */
export const prTab = (id: string): PrTab => tabs().get(id) ?? DEFAULT_PR_TAB;

/** Description | Files changed, and under them the one picked (`files` or `description`). */
export function PrTabs(props: {
  session: Session;
  files: () => JSX.Element;
  description: () => JSX.Element;
  class?: string;
  listClass?: string;
}): JSX.Element {
  const id = props.session.id;
  return (
    <Tabs
      value={prTab(id)}
      onValueChange={(value) => {
        if (value === 'description' || value === 'files') setTabs(new Map(tabs()).set(id, value));
      }}
      class={cn('pr-tabs gap-3', props.class)}
    >
      <TabsList variant="line" aria-label="Pull request view" class={cn('h-8 gap-3', props.listClass)}>
        <For each={PR_TABS}>
          {(tab) => (
            <TabsTrigger value={tab.value} class="flex-none px-0.5 text-[.8125rem]">
              {tab.label}
            </TabsTrigger>
          )}
        </For>
      </TabsList>
      <TabsContent value="description" class="text-[.8125rem]">
        <Show when={prTab(id) === 'description'}>{props.description()}</Show>
      </TabsContent>
      <TabsContent value="files" class="text-[.8125rem]">
        <Show when={prTab(id) === 'files'}>{props.files()}</Show>
      </TabsContent>
    </Tabs>
  );
}

// What each PR's description last fetched, by card and URL: loading, the body, or
// the daemon's reason. Kept while the page lives, as the PR previews are.
type Loaded = { loading: boolean; data: Answer | null; error: string | null };
const [loaded, setLoaded] = syncSignal<ReadonlyMap<string, Loaded>>(new Map());
const tickets = new Map<string, number>();
const keyOf = (id: string, url: string) => `${id} ${url}`;

function put(key: string, value: Loaded): void {
  setLoaded(new Map(loaded()).set(key, value));
}

// Asks the daemon for the PR's body; an older ask's answer is dropped.
async function load(id: string, url: string): Promise<void> {
  const key = keyOf(id, url);
  const mine = (tickets.get(key) ?? 0) + 1;
  tickets.set(key, mine);
  put(key, { loading: true, data: loaded().get(key)?.data ?? null, error: null });
  try {
    const data = await api<Answer>('GET', prDescriptionPath(id, url));
    if (tickets.get(key) === mine) put(key, { loading: false, data, error: null });
  } catch (err) {
    if (tickets.get(key) !== mine) return;
    const error = err instanceof ApiError ? err.message : "Couldn't get the pull request's description";
    put(key, { loading: false, data: null, error });
  }
}

// The markdown view's code, loaded when the first non-empty body arrives: it holds
// the markdown parser, which the page doesn't carry.
type Md = typeof import('./description-md.tsx');
const [md, setMd] = syncSignal<Md | null>(null);
let mdRequested = false;
function loadMd(): void {
  if (mdRequested) return;
  mdRequested = true;
  import('./description-md.tsx').then(
    (m) => {
      setMd(m);
    },
    (err) => {
      console.error(err);
      mdRequested = false; // tried again with the next body
    },
  );
}

/** One PR's description, under `header` when given: asked for as it comes on screen
 * (`on`: the Pull requests tab is shown), not again while it stays. */
export function PrDescription(props: { session: Session; pr: CardPr; on: boolean; header?: JSX.Element }): JSX.Element {
  const key = () => keyOf(props.session.id, props.pr.url);
  const mine = () => loaded().get(key());
  createEffect(
    () => (props.on ? key() : null),
    (k) => {
      if (!k) return;
      const at = k.indexOf(' ');
      void load(k.slice(0, at), k.slice(at + 1));
    },
  );
  createEffect(
    () => !!mine()?.data?.body,
    (has) => {
      if (has) loadMd();
    },
  );
  return (
    <section aria-label={descriptionLabel(props.pr)} class="pr-description flex min-w-0 flex-col gap-2">
      {props.header}
      <Show when={mine()?.error}>
        {(err) => (
          <p role="alert" class="pr-description-error m-0 wrap-anywhere text-destructive text-xs">
            {err()}
          </p>
        )}
      </Show>
      <Show when={mine()?.data}>
        {(data) => (
          <Show when={data().body} fallback={<p class={`${LABEL} m-0`}>{NO_DESCRIPTION}</p>}>
            {(text) => (
              <Show when={md()} fallback={<p class={`${LABEL} m-0`}>Loading</p>}>
                {(m) => <Dynamic component={m().DescriptionMarkdown} text={text()} />}
              </Show>
            )}
          </Show>
        )}
      </Show>
      <Show when={mine()?.loading && !mine()?.data}>
        <p class={`${LABEL} m-0`}>Loading</p>
      </Show>
    </section>
  );
}

/** A worktree card's Description: each PR it holds, in added order, under `header`
 * (its state, number and title); none, `NO_PR_YET`. */
export function CardDescriptions(props: {
  session: Session;
  prs: readonly CardPr[];
  on: boolean;
  header: (pr: CardPr) => JSX.Element;
}): JSX.Element {
  return (
    <Show when={props.prs.length} fallback={<p class={`${LABEL} pr-empty m-0`}>{NO_PR_YET}</p>}>
      <div class="flex flex-col gap-6">
        <For each={props.prs} keyed={(pr: CardPr) => pr.url}>
          {(pr) => (
            <PrDescription
              session={props.session}
              pr={pr()}
              on={props.on}
              header={<h3 class="m-0 flex flex-wrap items-center gap-2 font-normal">{props.header(pr())}</h3>}
            />
          )}
        </For>
      </div>
    </Show>
  );
}
