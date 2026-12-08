// A UI card's agent surface: the Chat element (a Message Scroller that
// follows the end while the user is there) holding the stream's replay, then
// whatever the agent says next, with the Prompt Input along the bottom. A
// dropped stream connects again; the first chunk of that connection replaces
// the transcript, because the daemon replays finished turns before the new
// ones. A send paints the user line at once; while a turn is open, further
// sends wait in the Queue above the Prompt Input and drain after turn_end
// (Steer stops first, then sends that text next).

import type { JSX } from '@solidjs/web';
import { createEffect, createMemo, For, Show, untrack } from 'solid-js';
import { withImages } from '../board/model.ts';
import { ApiError, uploadFile } from '../daemon/client.ts';
import {
  createMessageScrollerController,
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerViewport,
} from '../kit/message-scroller.tsx';
import { syncSignal } from '../kit/sync-signal.ts';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '../kit/trace.tsx';
import { icons } from '../ui/icons.tsx';
import { ApprovalsToggle } from './approvals-toggle.tsx';
import { isImageFile, type PendingImage, revokeImages } from './attach.tsx';
import { type ChatChunk, postMessage, postStop, readChatStream } from './client.ts';
import { Composer } from './composer.tsx';
import { loading, takePending } from './optimistic.ts';
import { Block, chatBlocks, ThinkingRow } from './parts.tsx';
import { loadQueue, saveQueue } from './queue.ts';
import { replayFlushDelay } from './replay.ts';
import { ModelSelector, ModeSelect } from './select-picker.tsx';
import { applyChunks, emptyTranscript, replaceTranscript, type Transcript } from './thread.ts';

// Dev build only: flushes so far, which e2e divides main-thread time by
// (chat-long-thread.spec.ts). Absent from the production build, so the
// spec knows to skip there.
const flushCounter = globalThis as { __tabshChatFlushes?: number };
if (import.meta.env.DEV) flushCounter.__tabshChatFlushes ??= 0;

export function ChatPanel(props: {
  sessionId: string;
  agentCommand?: string | null;
  /** When false, the panel stays mounted but drops its stream (tab not visible). */
  active?: boolean;
}): JSX.Element {
  const [transcript, setTranscript] = syncSignal<Transcript>(emptyTranscript());
  // POSTed, waiting for the matching SSE user_text.
  const [pendingUser, setPendingUser] = syncSignal<string[]>([]);
  // Not POSTed yet; shown like user lines, drained when the turn is idle.
  // Hydrated from this browser so a refresh keeps the queue.
  const [queue, setQueue] = syncSignal<string[]>(untrack(() => loadQueue(props.sessionId)));
  const [notice, setNotice] = syncSignal<string | null>(null);
  const [images, setImages] = syncSignal<PendingImage[]>([]);
  // The scroller follows new output while the user is at the end; a send
  // brings it back there.
  const scroller = createMessageScrollerController();
  let posting = false;
  const isActive = () => props.active !== false;
  // The latest turn, folded chunk by chunk as they arrive (thread.ts). A text
  // delta leaves it the same object, so what reads it below (every block's
  // reasoning, Stop, Loading) doesn't run again.
  const turn = createMemo(() => transcript().turn);
  // Server turn only — queued lines must not keep busy latched.
  const busy = createMemo(() => turn().open);
  // Loading only until the agent has produced a visible chunk this turn.
  const waiting = createMemo(() => loading(turn(), pendingUser()));
  // Server blocks grow via applyChunk; pending rows are a cheap tip overlay,
  // in the turn after the transcript's last. Queued lines are not in the
  // transcript: they wait in the Queue.
  const blockList = createMemo(() => {
    const base = transcript().blocks;
    const pending = pendingUser();
    if (!pending.length) return base;
    const lines = pending.map((text) => ({ chunk: { type: 'user_text', text }, text }));
    return base.concat(chatBlocks(lines, turn().thoughts.length - 1));
  });
  const lastIsAgent = createMemo(() => blockList().at(-1)?.role === 'agent');
  // What the agent thought in each turn; an agent block belongs to the turn
  // of the user lines before it (ChatBlock.turn).
  const thoughts = createMemo(() => turn().thoughts);
  // Which block is last changes only when one is added, not on each delta.
  const lastIndex = createMemo(() => blockList().length - 1);

  const scrollToBottom = () => requestAnimationFrame(() => scroller.scrollToEnd({ behavior: 'instant' }));

  const clearImages = () => {
    setImages((list) => {
      revokeImages(list);
      return [];
    });
  };

  const addImages = (files: FileList | File[]) => {
    const added = [...files].filter(isImageFile).map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    if (added.length) setImages((list) => [...list, ...added]);
  };

  const removeImage = (gone: PendingImage) => {
    URL.revokeObjectURL(gone.url);
    setImages((list) => list.filter((x) => x !== gone));
  };

  /** Upload pending thumbs (if any) and return the text to send, or null on failure. */
  const withUploads = async (text: string): Promise<string | null> => {
    const pending = images();
    if (!pending.length) return text.trim() ? text.trim() : null;
    try {
      const paths = await Promise.all(pending.map((x) => uploadFile(x.file)));
      clearImages();
      setNotice(null);
      return withImages(text.trim(), paths);
    } catch {
      setNotice("Couldn't attach the images");
      return null;
    }
  };

  // Persist the not-yet-sent queue across reloads (and keep it while inactive).
  createEffect(
    () => ({ id: props.sessionId, list: queue() }),
    ({ id, list }) => saveQueue(id, list),
  );

  createEffect(
    () => ({ id: props.sessionId, active: isActive() }),
    ({ id, active }) => {
      // Inactive panels keep transcript + queue; only the visible card streams.
      if (!active) {
        setPendingUser([]);
        posting = false;
        return;
      }
      setPendingUser([]);
      setNotice(null);
      scrollToBottom();
      // setImages updater does not subscribe this effect to `images`.
      clearImages();
      posting = false;
      const ac = new AbortController();
      let gone = false;
      // Trailing timer while coalescing the SSE replay across TCP reads.
      let replayTimer: ReturnType<typeof setTimeout> | null = null;
      const stop = () => {
        gone = true;
        ac.abort();
        if (replayTimer) {
          clearTimeout(replayTimer);
          replayTimer = null;
        }
      };
      void (async () => {
        // A stream error clears once the next connection delivers a chunk.
        // A send error stays until the composer clears it.
        let streamError = false;
        while (!gone) {
          // First idle window of each connection replaces; later flushes apply at the tip.
          // A single queueMicrotask flush after the first read painted a partial replay
          // (outdated transcript) before the rest of the history arrived.
          let replacing = true;
          // When this connection's first chunk came, for the replay's deadline.
          let firstAt: number | null = null;
          let batch: ChatChunk[] = [];
          let applyScheduled = false;
          const flush = () => {
            applyScheduled = false;
            if (replayTimer) {
              clearTimeout(replayTimer);
              replayTimer = null;
            }
            if (gone || !batch.length) return;
            if (import.meta.env.DEV) flushCounter.__tabshChatFlushes! += 1;
            const next = batch;
            batch = [];
            if (replacing) {
              replacing = false;
              setTranscript(replaceTranscript(next));
              if (streamError) {
                streamError = false;
                setNotice(null);
              }
            } else {
              setTranscript((t) => applyChunks(t, next));
            }
          };
          const scheduleFlush = () => {
            if (replacing) {
              // Paint once the replay goes quiet, or by its deadline: a live
              // reply streaming faster than the quiet gap never goes quiet.
              const now = performance.now();
              firstAt ??= now;
              if (replayTimer) clearTimeout(replayTimer);
              replayTimer = setTimeout(
                () => {
                  replayTimer = null;
                  flush();
                },
                replayFlushDelay(firstAt, now),
              );
              return;
            }
            if (!applyScheduled) {
              applyScheduled = true;
              queueMicrotask(flush);
            }
          };
          try {
            await readChatStream(id, ac.signal, (chunk) => {
              if (gone) return;
              if (chunk.type === 'user_text' && typeof chunk.text === 'string') {
                setPendingUser((list) => takePending(list, chunk.text ?? ''));
              }
              batch.push(chunk);
              scheduleFlush();
            });
            // Connection ended mid-replay debounce: commit what we have.
            if (!gone && batch.length) flush();
          } catch (e) {
            if (gone || ac.signal.aborted) return;
            if (batch.length) flush();
            streamError = true;
            setNotice(e instanceof ApiError ? e.message : 'The chat stream stopped.');
          }
          if (gone || ac.signal.aborted) return;
          await wait(1000, ac.signal);
        }
      })();
      return stop;
    },
  );

  const postOne = async (text: string, id: string) => {
    setPendingUser((list) => [...list, text]);
    scrollToBottom();
    posting = true;
    try {
      await postMessage(id, text);
      setNotice(null);
    } catch (e) {
      setPendingUser((list) => takePending(list, text));
      setQueue((list) => [text, ...list]);
      setNotice(e instanceof ApiError ? e.message : 'Could not send that message.');
    } finally {
      posting = false;
    }
  };

  // When the agent is idle and something is queued, send the next line.
  createEffect(
    () => ({ id: props.sessionId, open: busy(), next: queue()[0] }),
    ({ id, open, next }) => {
      if (open || posting || !next) return;
      setQueue((list) => list.slice(1));
      void postOne(next, id);
    },
  );

  return (
    <section
      // `chat` is the page's hook for the keyboard inset (styles/app.css).
      class="chat absolute inset-0 flex min-h-0 min-w-0 flex-col overflow-x-hidden bg-background text-[length:var(--chat-font-size,13px)] text-foreground"
      aria-label="Chat"
    >
      <MessageScroller controller={scroller} class="min-h-0 flex-1">
        <MessageScrollerViewport class="scroll-fade-y">
          <MessageScrollerContent class="mx-auto w-full max-w-5xl gap-4 px-4 pt-6 pb-4">
            {/* Matched by position: the streaming block grows in place, so what
                the user opened in it (a tool group, a tool) stays open. */}
            <For each={blockList()} keyed={false}>
              {(block, i) => {
                const last = () => i === lastIndex();
                return (
                  <MessageScrollerItem>
                    <Block
                      block={block()}
                      sessionId={props.sessionId}
                      agentCommand={props.agentCommand}
                      thinking={waiting() && block().role === 'agent' && last()}
                      reasoning={block().role === 'agent' ? thoughts()[block().turn] : undefined}
                      running={busy() && last()}
                      onError={setNotice}
                    />
                  </MessageScrollerItem>
                );
              }}
            </For>
            <Show when={notice()}>
              {(message) => (
                <MessageScrollerItem>
                  <Block
                    block={{
                      role: 'error',
                      lines: [{ chunk: { type: 'error', message: message() }, text: message() }],
                      turn: 0,
                    }}
                    sessionId={props.sessionId}
                    agentCommand={props.agentCommand}
                    onError={setNotice}
                  />
                </MessageScrollerItem>
              )}
            </Show>
            <Show when={waiting() && !lastIsAgent()}>
              <MessageScrollerItem>
                <ThinkingRow agentCommand={props.agentCommand} thought={thoughts().at(-1)} />
              </MessageScrollerItem>
            </Show>
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
      <div class="mx-auto flex w-full max-w-5xl flex-col gap-2 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))]">
        <Show when={queue().length}>
          <Queue items={queue()} />
        </Show>
        <Composer
          sessionId={props.sessionId}
          busy={busy()}
          images={images()}
          onAddImages={addImages}
          onRemoveImage={removeImage}
          onError={setNotice}
          onSend={(text) => {
            void withUploads(text).then((body) => {
              if (body === null) return;
              if (busy()) {
                setQueue((list) => [...list, body]);
                return;
              }
              void postOne(body, props.sessionId);
            });
          }}
          onSteer={(text) => {
            void withUploads(text).then((body) => {
              if (body === null) return;
              // This text goes next; anything already queued stays after it.
              setQueue((list) => [body, ...list]);
              void postStop(props.sessionId).then(
                () => setNotice(null),
                (e) => setNotice(e instanceof ApiError ? e.message : 'Could not stop the agent.'),
              );
            });
          }}
        >
          <ModeSelect sessionId={props.sessionId} busy={busy()} active={isActive()} onError={setNotice} />
          <ModelSelector
            sessionId={props.sessionId}
            agentCommand={props.agentCommand}
            busy={busy()}
            active={isActive()}
            onError={setNotice}
          />
          <ApprovalsToggle sessionId={props.sessionId} onError={setNotice} />
        </Composer>
      </div>
    </section>
  );
}

/** Queue: the messages sent while a turn runs, in the order they will go. */
function Queue(props: { items: string[] }): JSX.Element {
  return (
    <section aria-label="Queue" class="rounded-xl border px-3 py-2">
      <Trace>
        <TraceCollapsible defaultOpen>
          <TraceCollapsibleTrigger>
            <TraceLine>
              <TraceIcon>{icons.messageSquarePlus()}</TraceIcon>
              <TraceTitle>{props.items.length} queued</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent>
            <Trace>
              <For each={props.items}>
                {(text) => (
                  <TraceLine status="pending">
                    <TraceTitle>{text}</TraceTitle>
                  </TraceLine>
                )}
              </For>
            </Trace>
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
    </section>
  );
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}
