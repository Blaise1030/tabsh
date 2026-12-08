// One transcript turn as a Message: the user's in a Bubble on the right, the
// agent's on the left under its mark. Consecutive text (or thought) deltas
// are one line, so a stream of tokens reads as a sentence. The agent's turn
// holds a Reasoning element (what it thought), Tool elements (each call,
// collapsed, its output inside), Plan elements and Confirmations: Allow or
// Deny posts to the daemon, and a 204 for an id the agent already left is not
// an error.

import type { JSX } from '@solidjs/web';
import { createEffect, createMemo, For, Match, Show, Switch } from 'solid-js';
import { daemonFetch } from '../daemon/client.ts';
import { rawBlobUrl } from '../files/api.ts';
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
import { errorNotice, fetchToolOutput, postApprove } from './client.ts';
import { replyText } from './copy.ts';
import { CopyButton } from './copy-button.tsx';
import { USER_IMAGE, ZoomableImage } from './image-lightbox.tsx';
import { Markdown } from './markdown.tsx';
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
import { splitAttachedImages } from './user-images.ts';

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
        <UserMessage text={text()} sessionId={props.sessionId} />
      </Match>
      <Match when={chunk().type === 'text_delta'}>
        <Markdown text={text()} sessionId={props.sessionId} />
      </Match>
      <Match when={chunk().type === 'thought_delta'}>{null}</Match>
      <Match when={chunk().type === 'tool_call' || chunk().type === 'tool_call_update'}>
        <Trace>
          <ToolRow tool={chunk().tool_call} sessionId={props.sessionId} />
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
  /** "Loading…" under this agent block while waiting for the first reply. */
  thinking?: boolean;
  /** What the agent thought in this turn, shown as Reasoning above its reply. */
  reasoning?: string;
  /** The turn is still running, so its Reasoning is open and live. */
  running?: boolean;
  onError?: (message: string | null) => void;
}): JSX.Element {
  const segments = () => lineSegments(props.block.lines);
  return (
    <Show
      when={props.block.role !== 'user'}
      fallback={
        <Message align="end">
          <MessageContent>
            <Bubble align="end" variant="muted">
              <BubbleContent>
                <For each={props.block.lines} keyed={false}>
                  {(line) => <Part line={line()} sessionId={props.sessionId} onError={props.onError} />}
                </For>
              </BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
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
                    {(line) => <Part line={line()} sessionId={props.sessionId} onError={props.onError} />}
                  </For>
                }
              >
                <ToolGroup lines={seg().lines} sessionId={props.sessionId} />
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

/** Reasoning: open while the turn thinks, folded to "Thought" once it's done. */
function Reasoning(props: { text: string; running: boolean }): JSX.Element {
  const [open, setOpen] = syncSignal<boolean | null>(null);
  return (
    <Trace>
      <TraceCollapsible open={open() ?? props.running} onOpenChange={(next: boolean) => setOpen(next)}>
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

function UserMessage(props: { text: string; sessionId?: string }): JSX.Element {
  const split = () => splitAttachedImages(props.text);
  return (
    <div class="flex w-full min-w-0 flex-col gap-2">
      <Show when={split().body}>{(body) => <Markdown text={body()} sessionId={props.sessionId} />}</Show>
      <Show when={split().images.length}>
        <div class="flex flex-wrap gap-2">
          <For each={split().images}>{(path) => <ChatImage path={path} />}</For>
        </div>
      </Show>
    </div>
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
          class="chat-md-codespan rounded-sm bg-muted px-[.35em] py-[.1em] font-mono text-[.875em] text-foreground"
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

function ErrorLine(props: { message: string }): JSX.Element {
  const note = () => errorNotice(props.message);
  return (
    <p class="m-0 flex flex-col gap-1 whitespace-pre-wrap text-destructive" role="alert">
      <span>{note().text}</span>
      <Show when={note().hint}>{(hint) => <span class="text-muted-foreground">{hint()}</span>}</Show>
    </p>
  );
}

/**
 * A run of consecutive tool calls, folded to one "N operations" row; each
 * call keeps its own collapsed Tool row inside. Matched by position, so the
 * group stays open while its calls stream in.
 */
function ToolGroup(props: { lines: ChatLine[]; sessionId?: string }): JSX.Element {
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
              {(line) => <ToolRow tool={line().chunk.tool_call} sessionId={props.sessionId} />}
            </For>
          </Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

/**
 * Tool: the call's name and status, collapsed; its command and output inside.
 * A replay leaves out output over 2 KiB (a stand-in); opening the row fetches
 * it, one request per distinct stand-in, and the body shows its command and
 * "Loading output…" until the answers arrive.
 */
function ToolRow(props: { tool: unknown; sessionId?: string }): JSX.Element {
  // What the daemon answered, by the `at` of the stand-in it replaced.
  const [answers, setAnswers] = syncSignal<Record<string, unknown>>({});
  const asked = new Set<string>();
  const filled = () => fillStandIns(props.tool, answers());
  const waiting = () => standInAts(filled()).length > 0;
  const detail = () => {
    if (waiting()) return toolDetail(filled(), 'Loading output…');
    const hadStandIn = standInAts(props.tool).length > 0;
    return toolDetail(filled(), hadStandIn && !outputText(filled()) ? 'No output.' : undefined);
  };
  const summary = () => toolSummary(props.tool);
  const status = () => toolStatus(props.tool);
  const fetchOutput = () => {
    const id = props.sessionId;
    if (!id) return;
    for (const at of standInAts(filled())) {
      if (asked.has(at)) continue;
      asked.add(at);
      fetchToolOutput(id, at)
        .then((fields) => setAnswers({ ...answers(), [at]: fields }))
        // A failed fetch is not told to the user yet: the row stays on
        // "Loading output…", and opening it again asks again.
        .catch(() => asked.delete(at));
    }
  };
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
      <TraceCollapsible onOpenChange={(open: boolean) => open && fetchOutput()}>
        <TraceCollapsibleTrigger>{line()}</TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <pre class="m-0 max-h-64 overflow-auto font-mono text-xs whitespace-pre-wrap">{detail()}</pre>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Show>
  );
}
