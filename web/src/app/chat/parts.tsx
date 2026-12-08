// One transcript turn as a Message: the user's in a Bubble on the right, the
// agent's on the left under its mark. Consecutive text (or thought) deltas
// are one line, so a stream of tokens reads as a sentence. The agent's turn
// holds a Reasoning element (what it thought), Tool elements (each call,
// collapsed, its output inside), Plan elements and Confirmations: Allow or
// Deny posts to the daemon, and a 204 for an id the agent already left is not
// an error.

import type { JSX } from '@solidjs/web';
import { createEffect, createMemo, For, Match, onCleanup, Show, Switch } from 'solid-js';
import { daemonFetch } from '../daemon/client.ts';
import { rawBlobUrl } from '../files/api.ts';
import { Alert, AlertDescription, AlertTitle } from '../kit/alert.tsx';
import { Bubble, BubbleContent } from '../kit/bubble.tsx';
import { Button } from '../kit/button.tsx';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '../kit/item.tsx';
import { Message, MessageContent, MessageFooter } from '../kit/message.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '../kit/trace.tsx';
import { icons } from '../ui/icons.tsx';
import { errorNotice, postApprove } from './client.ts';
import { replyText } from './copy.ts';
import { CopyButton } from './copy-button.tsx';
import { USER_IMAGE, ZoomableImage } from './image-lightbox.tsx';
import { Markdown } from './markdown.tsx';
import type { KeptTexts, ToolOutputs } from './outputs.ts';
import {
  applyChunk,
  applyChunks,
  type ChatBlock,
  type ChatLine,
  chatBlocks,
  chatLines,
  emptyTranscript,
  lineSegments,
  operationsLabel,
  replaceTranscript,
} from './thread.ts';
import {
  failureNote,
  fillStandIns,
  outputText,
  standInAts,
  toolDetail,
  toolGroupStatus,
  toolOpenable,
  toolStatus,
  toolSummary,
} from './tool.ts';
import { type PermissionChoice, permissionChoices, permissionLabel, primaryChoice } from './turn.ts';
import { splitAttachedImages, type UserMessageRow, userMessageRows } from './user-images.ts';

export type { ChatBlock, ChatLine };
export { applyChunk, applyChunks, chatBlocks, chatLines, emptyTranscript, replaceTranscript };

/** Shared across remounts so streaming list churn does not flash screenshots. */
const imageUrlCache = new Map<string, Promise<string>>();
const imageUrlReady = new Map<string, string>();

function cachedImageUrl(path: string): Promise<string> {
  const ready = imageUrlReady.get(path);
  if (ready) return Promise.resolve(ready);
  let pending = imageUrlCache.get(path);
  if (!pending) {
    pending = rawBlobUrl(daemonFetch, path).then(
      (url) => {
        imageUrlReady.set(path, url);
        return url;
      },
      (err) => {
        imageUrlCache.delete(path);
        throw err;
      },
    );
    imageUrlCache.set(path, pending);
  }
  return pending;
}

export function Part(props: {
  line: ChatLine;
  sessionId?: string;
  outputs: ToolOutputs;
  kept: () => KeptTexts;
  onError?: (message: string | null) => void;
}): JSX.Element {
  const chunk = () => props.line.chunk;
  const text = () => props.line.text;
  return (
    <Switch>
      <Match when={chunk().type === 'error'}>
        <ErrorLine message={text()} />
      </Match>
      <Match when={chunk().type === 'user_text'}>
        <Markdown text={splitAttachedImages(text()).body} sessionId={props.sessionId} />
      </Match>
      <Match when={chunk().type === 'text_delta'}>
        <Markdown text={text()} sessionId={props.sessionId} />
      </Match>
      <Match when={chunk().type === 'thought_delta'}>{null}</Match>
      <Match when={chunk().type === 'tool_call' || chunk().type === 'tool_call_update'}>
        <Trace>
          <ToolRow tool={chunk().tool_call} outputs={props.outputs} kept={props.kept} />
        </Trace>
      </Match>
      <Match when={chunk().type === 'plan'}>
        <PlanRow entries={chunk().entries} />
      </Match>
      <Match when={chunk().type === 'permission'}>
        <Confirmation
          sessionId={props.sessionId ?? ''}
          requestId={chunk().request_id ?? ''}
          tool={chunk().tool_call}
          options={chunk().options}
          onError={props.onError}
        />
      </Match>
    </Switch>
  );
}

// Lines are matched by position (`keyed={false}`): a streamed delta replaces
// the tip line's object, and a keyed `For` would mount its Part, and its
// Markdown, again on every flush.
export function Block(props: {
  block: ChatBlock;
  sessionId: string;
  /** The tool output the page has fetched (`outputs.ts`), and how to ask for more. */
  outputs: ToolOutputs;
  kept: () => KeptTexts;
  /** "Loading…" under this agent block while waiting for the first reply. */
  thinking?: boolean;
  /** What the agent thought in this turn, shown as Reasoning above its reply. */
  reasoning?: string;
  /** The turn is still running: Reasoning shows "Thinking" instead of "Thought". */
  running?: boolean;
  onError?: (message: string | null) => void;
}): JSX.Element {
  const segments = () => lineSegments(props.block.lines);
  return (
    <Show
      when={props.block.role !== 'user'}
      fallback={
        <div class="flex w-full min-w-0 flex-col gap-4">
          <For each={props.block.lines} keyed={false}>
            {(line) => (
              <For each={userMessageRows(line().text)} keyed={false}>
                {(row) => <UserRow row={row()} sessionId={props.sessionId} />}
              </For>
            )}
          </For>
        </div>
      }
    >
      <Message>
        <MessageContent class="gap-3">
          <Show when={props.reasoning}>{(text) => <Reasoning text={text()} running={!!props.running} />}</Show>
          <For each={segments()} keyed={false}>
            {(seg) => (
              <Show
                when={seg().kind === 'tools'}
                fallback={
                  <For each={seg().lines} keyed={false}>
                    {(line) => (
                      <Part
                        line={line()}
                        sessionId={props.sessionId}
                        outputs={props.outputs}
                        kept={props.kept}
                        onError={props.onError}
                      />
                    )}
                  </For>
                }
              >
                <ToolGroup lines={seg().lines} outputs={props.outputs} kept={props.kept} />
              </Show>
            )}
          </For>
          <Show when={props.thinking}>
            <LoadingLine />
          </Show>
          <Show when={replyText(props.block.lines)}>
            {(text) => (
              <MessageFooter class="px-0">
                <CopyButton label="Copy message" text={text} class="-ml-1 text-muted-foreground" />
              </MessageFooter>
            )}
          </Show>
        </MessageContent>
      </Message>
    </Show>
  );
}

/** Loading when the turn is waiting and no agent block yet. */
export function ThinkingRow(props: { thought?: string }): JSX.Element {
  return (
    <Message role="status" aria-busy="true" aria-label="Loading">
      <MessageContent>
        <Show when={props.thought} fallback={<LoadingLine />}>
          {(text) => <Reasoning text={text()} running />}
        </Show>
      </MessageContent>
    </Message>
  );
}

function LoadingLine(): JSX.Element {
  return (
    <TraceLine status="running">
      <TraceTitle>Loading…</TraceTitle>
    </TraceLine>
  );
}

/** Reasoning: folded by default; "Thinking" while the turn runs, then "Thought". */
function Reasoning(props: { text: string; running: boolean }): JSX.Element {
  const [open, setOpen] = syncSignal(false);
  return (
    <Trace>
      <TraceCollapsible open={open()} onOpenChange={(next: boolean) => setOpen(next)}>
        <TraceCollapsibleTrigger>
          <TraceLine status={props.running ? 'running' : undefined}>
            <TraceIcon>{icons.activity()}</TraceIcon>
            <TraceTitle>{props.running ? 'Thinking' : 'Thought'}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent class="whitespace-pre-wrap">{props.text}</TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

type PlanEntry = { content: string; status: string };

function planEntries(entries: unknown): PlanEntry[] {
  if (!Array.isArray(entries)) return [];
  return entries.flatMap((e) => {
    if (!e || typeof e !== 'object') return [];
    const { content, status } = e as { content?: unknown; status?: unknown };
    return typeof content === 'string' ? [{ content, status: typeof status === 'string' ? status : 'pending' }] : [];
  });
}

/** The agent's plan: its steps, how many are done, each with its state. */
function PlanRow(props: { entries: unknown }): JSX.Element {
  const steps = () => planEntries(props.entries);
  const done = () => steps().filter((s) => s.status === 'completed').length;
  return (
    <Trace>
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>{icons.map()}</TraceIcon>
            <TraceTitle>Plan</TraceTitle>
            <TraceDescription>
              {done()} of {steps().length} done
            </TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            <For each={steps()}>
              {(step) => (
                <TraceLine
                  status={step.status === 'in_progress' ? 'running' : step.status === 'pending' ? 'pending' : undefined}
                >
                  <TraceIcon>{step.status === 'completed' ? icons.circleCheck() : icons.chevronRight()}</TraceIcon>
                  <TraceTitle>{step.content}</TraceTitle>
                </TraceLine>
              )}
            </For>
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

function UserRow(props: { row: UserMessageRow; sessionId?: string }): JSX.Element {
  return (
    <Switch>
      <Match when={props.row.kind === 'text' ? props.row : null}>
        {(row) => (
          <Message align="end">
            <MessageContent>
              <Bubble align="end" variant="muted">
                <BubbleContent>
                  <Markdown text={row().text} sessionId={props.sessionId} />
                </BubbleContent>
              </Bubble>
            </MessageContent>
          </Message>
        )}
      </Match>
      <Match when={props.row.kind === 'image' ? props.row : null}>
        {(row) => (
          <Message align="end">
            <MessageContent class="items-end">
              <ChatImage path={row().path} />
            </MessageContent>
          </Message>
        )}
      </Match>
    </Switch>
  );
}

function ChatImage(props: { path: string }): JSX.Element {
  const [url, setUrl] = syncSignal<string | null>(null);
  createEffect(
    () => props.path,
    (path) => {
      const hit = imageUrlReady.get(path);
      if (hit) {
        setUrl(hit);
        return;
      }
      let cancelled = false;
      setUrl(null);
      void cachedImageUrl(path).then(
        (u) => {
          if (!cancelled) setUrl(u);
        },
        () => {
          if (!cancelled) setUrl(null);
        },
      );
      return () => {
        cancelled = true;
      };
    },
  );
  return (
    <Show
      when={url()}
      fallback={
        <code
          class="chat-md-codespan max-w-full self-end rounded-sm bg-muted px-[.35em] py-[.1em] font-mono text-[.875em] break-all text-foreground"
          title={props.path}
        >
          {props.path}
        </code>
      }
    >
      {(src) => <ZoomableImage class={USER_IMAGE} src={src()} alt="" title={props.path} />}
    </Show>
  );
}

/** Allow and Deny, for a request that carries no options of its own. */
const FALLBACK_CHOICES: PermissionChoice[] = [
  { id: '', name: 'Allow', kind: 'allow_once', allow: true },
  { id: '', name: 'Deny', kind: 'reject_once', allow: false },
];

/**
 * Confirmation: the agent asks to run a tool; one of the agent's own options
 * (Allow once, Allow always, Reject…) answers it, or Allow or Deny when it
 * sent none. The primary button is the first allow-once option, else the
 * first allowing one.
 */
function Confirmation(props: {
  sessionId: string;
  requestId: string;
  tool: unknown;
  options?: unknown;
  onError?: (message: string | null) => void;
}): JSX.Element {
  // The request answered here, not a flag: rows are matched by position, so
  // when an answered request's row goes, the next request moves into this one.
  const [answered, setAnswered] = syncSignal<string | null>(null);
  const done = () => answered() === props.requestId;
  const choices = createMemo(() => {
    const offered = permissionChoices(props.options);
    return offered.length ? offered : FALLBACK_CHOICES;
  });
  const primary = () => primaryChoice(choices());
  const answer = async (choice: PermissionChoice) => {
    if (done() || !props.sessionId || !props.requestId) return;
    const requestId = props.requestId;
    setAnswered(requestId);
    try {
      await postApprove(props.sessionId, requestId, choice.allow, choice.id || undefined);
      props.onError?.(null);
    } catch (e) {
      setAnswered((id) => (id === requestId ? null : id));
      const { ApiError } = await import('../daemon/client.ts');
      props.onError?.(e instanceof ApiError ? e.message : 'Could not answer that permission.');
    }
  };
  return (
    <Show when={!done()}>
      <Item variant="outline" size="sm" role="group" aria-label="Permission request" class="flex-wrap">
        <ItemMedia variant="icon">{icons.shield()}</ItemMedia>
        <ItemContent class="min-w-0">
          <ItemTitle class="break-all whitespace-normal">{permissionLabel(props.tool)}</ItemTitle>
          <ItemDescription>Needs your approval.</ItemDescription>
        </ItemContent>
        <Show when={props.requestId}>
          <ItemActions class="flex-wrap">
            <For each={choices()}>
              {(choice) => (
                <Button
                  size="sm"
                  variant={choice === primary() ? 'default' : 'outline'}
                  onClick={() => void answer(choice)}
                >
                  {choice.name}
                </Button>
              )}
            </For>
          </ItemActions>
        </Show>
      </Item>
    </Show>
  );
}

function errorIcon(): SVGSVGElement {
  const icon = icons.circleX();
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function ErrorLine(props: { message: string }): JSX.Element {
  const note = () => errorNotice(props.message);
  return (
    <Alert variant="destructive">
      {errorIcon()}
      <AlertTitle>{note().text}</AlertTitle>
      <Show when={note().hint}>{(hint) => <AlertDescription>{hint()}</AlertDescription>}</Show>
    </Alert>
  );
}

/**
 * A run of consecutive tool calls, folded to one "N operations" row; each
 * call keeps its own collapsed Tool row inside. Matched by position, so the
 * group stays open while its calls stream in.
 */
function ToolGroup(props: { lines: ChatLine[]; outputs: ToolOutputs; kept: () => KeptTexts }): JSX.Element {
  const status = () => toolGroupStatus(props.lines.map((line) => line.chunk.tool_call));
  return (
    <Trace>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine status={status()}>
            <TraceIcon>{icons.group()}</TraceIcon>
            <TraceTitle>{operationsLabel(props.lines.length)}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>
            <For each={props.lines} keyed={false}>
              {(line) => <ToolRow tool={line().chunk.tool_call} outputs={props.outputs} kept={props.kept} />}
            </For>
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

/**
 * Tool: the call's name and status, collapsed; its command and output inside.
 * A replay leaves out output over 2 KiB (a stand-in). While the row is open it
 * asks for each stand-in it holds, once (`outputs.ts` keeps what comes back, so
 * closing and opening it again, or its group, asks for nothing); the body shows
 * its command and "Loading output…" until the text is kept. The row is drawn from
 * what it holds now, so a replay that swaps its inline field for a stand-in
 * while it is open shows "Loading output…" and asks, never the old text.
 */
function ToolRow(props: { tool: unknown; outputs: ToolOutputs; kept: () => KeptTexts }): JSX.Element {
  const [open, setOpen] = syncSignal(false);
  const filled = () => fillStandIns(props.tool, props.kept());
  const waiting = () => standInAts(filled()).length > 0;
  const summary = () => toolSummary(props.tool);
  const status = () => toolStatus(props.tool);
  // What the row still waits for that failed: told in its body, with Retry for
  // the failures that may pass (`outputs.ts` asks again only on Retry).
  const failure = () => failureNote(standInAts(filled()), props.outputs.failed());
  const detail = () => {
    const failed = failure();
    if (failed) return toolDetail(filled(), failed.note);
    if (waiting()) return toolDetail(filled(), 'Loading output…');
    const hadStandIn = standInAts(props.tool).length > 0;
    return toolDetail(filled(), hadStandIn && !outputText(filled()) ? 'No output.' : undefined);
  };
  // Positions this row asked for: a row that goes away aborts them.
  const asked = new Set<string>();
  onCleanup(() => {
    for (const at of asked) props.outputs.release(at);
  });
  createEffect(
    () => (open() ? standInAts(filled()) : []),
    (ats) => {
      for (const at of ats) {
        asked.add(at);
        props.outputs.ask(at);
      }
    },
  );
  const line = () => (
    <TraceLine
      status={
        status() === 'failed' ? 'error' : status() === 'pending' || status() === 'in progress' ? 'running' : undefined
      }
    >
      <TraceIcon>{icons.bot()}</TraceIcon>
      <TraceTitle>{summary()}</TraceTitle>
      <Show when={status()}>{(s) => <TraceDescription>{s()}</TraceDescription>}</Show>
    </TraceLine>
  );
  return (
    <Show when={toolOpenable(props.tool)} fallback={line()}>
      <TraceCollapsible onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>{line()}</TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <pre class="m-0 max-h-64 overflow-auto font-mono text-xs whitespace-pre-wrap">{detail()}</pre>
          <Show when={failure()?.retry.length}>
            <Button
              variant="outline"
              size="sm"
              class="mt-2"
              onClick={() => {
                for (const at of failure()?.retry ?? []) props.outputs.retry(at);
              }}
            >
              Retry
            </Button>
          </Show>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Show>
  );
}
