// The browser's side of a UI card's chat. The daemon sends one flat
// `UiChunk` (snake_case, `type`-tagged) as each SSE `data:` line, with the
// id `<epoch>:<n>` (n counts history chunks from 1). A connection that sends
// that id back as `?resume=` gets only what came after it; any other starts
// with `event: reset` (`{"n": <history length>}`) and the whole history.
// `: keep-alive` comments hold the stream open. Spawn and auth failures arrive as an
// `event: error` or a `{type:"error"}` chunk; a failed POST is the same
// idea when the daemon answers with a status and no chunk.

export interface ChatChunk {
  type: string;
  session_id?: string;
  text?: string;
  tool_call?: unknown;
  entries?: unknown;
  request_id?: string;
  allow?: boolean;
  options?: unknown;
  stop_reason?: string;
  update?: unknown;
  message?: string;
  /** Client-only: waiting in the composer queue, not POSTed yet. */
  queued?: boolean;
}

const CHUNK_TYPES = new Set([
  'text_delta',
  'thought_delta',
  'user_text',
  'tool_call',
  'tool_call_update',
  'plan',
  'permission',
  'permission_answered',
  'turn_end',
  'unknown',
  'error',
]);

/**
 * One SSE frame of the chat stream: a full replay of `n` chunks follows a
 * reset. A history chunk this page can't read (a type from a newer daemon)
 * is a `skip`: it still has its position.
 */
export type ChatStreamEvent =
  | { kind: 'reset'; n: number }
  | { kind: 'chunk'; id: string | null; chunk: ChatChunk }
  | { kind: 'skip'; id: string };

// Complete frames become events. A frame that has not ended in a blank line
// stays in `rest` for the next read.
export function feedSse(buffer: string, incoming: string): { events: ChatStreamEvent[]; rest: string } {
  const text = buffer + incoming;
  const parts = text.split('\n\n');
  const rest = parts.pop() ?? '';
  const events: ChatStreamEvent[] = [];
  for (const frame of parts) {
    const event = eventFromFrame(frame);
    if (event) events.push(event);
  }
  return { events, rest };
}

// An ACP JSON-RPC failure arrives as `ACP error: {"code","message","data"}`.
// The `message` is what to show; the blob is not.
function readableError(message: string): string {
  const body = message.replace(/^ACP error:\s*/, '');
  if (!body.startsWith('{')) return message;
  try {
    const parsed: unknown = JSON.parse(body);
    if (parsed && typeof parsed === 'object' && 'message' in parsed) {
      const text = parsed.message;
      if (typeof text === 'string' && text.trim()) return text.trim();
    }
  } catch {
    // Not JSON. The line is shown as it arrived.
  }
  return message;
}

// What to show under a spawn or auth failure. `hint` is the recovery; null
// when the message is enough on its own. Classification uses the raw line,
// so a hint still matches fields the title no longer shows.
export function errorNotice(message: string): { text: string; hint: string | null } {
  const text = readableError(message);
  const lower = message.toLowerCase();
  if (/auth|not logged|login|unauthor/.test(lower)) {
    return { text, hint: "Log in with that agent's own CLI, then try again." };
  }
  if (/spawn|not found|no such file|enoent/.test(lower)) {
    return { text, hint: 'Install the agent, or switch this card to TUI.' };
  }
  return { text, hint: null };
}

// A status with no body. 409 always uses this copy. 502 is the fallback
// when the daemon sent no failure string.
export function postFailure(status: number): string {
  if (status === 502) return 'The agent failed to start. Install it, or switch this card to TUI.';
  if (status === 409) return 'This card already has a terminal running.';
  if (status === 400) return 'That message could not be sent.';
  return `The chat request failed (${status}).`;
}

// The string the panel should show. A 502 body is the daemon's spawn or
// auth error (`{"message":...}`), passed on for `errorNotice`. 409 keeps
// its own copy no matter what the body says.
export function failureText(status: number, body: string): string {
  if (status === 409) return postFailure(409);
  const trimmed = body.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as { message?: unknown };
      if (typeof parsed.message === 'string' && parsed.message.trim()) return parsed.message;
    } catch {
      // A non-JSON body is the message itself.
    }
  }
  if (trimmed) return trimmed;
  return postFailure(status);
}

// What to show when a settings call fails. A 409 whose body names a reason
// (a turn is open) shows it; a bare 409 is the terminal claim, with its own copy.
export function settingFailure(status: number, body: string): string {
  if (status === 409) {
    try {
      const message = (JSON.parse(body) as { message?: unknown }).message;
      if (typeof message === 'string' && message.trim()) return message;
    } catch {
      // No JSON body: the terminal claim.
    }
  }
  return failureText(status, body);
}

export async function postMessage(sessionId: string, text: string): Promise<void> {
  await postChat(sessionId, 'message', { text });
}

// Stop the in-flight turn. 204 means the daemon accepted it, including when
// nothing was running.
export async function postStop(sessionId: string): Promise<void> {
  await postChat(sessionId, 'stop');
}

// Answer a permission request: `optionId` is the agent's option the user
// picked, `allow` which way it goes. 204 is success even when that id is
// already gone: the agent moved on, and the click must not surface an error.
export async function postApprove(
  sessionId: string,
  requestId: string,
  allow: boolean,
  optionId?: string,
): Promise<void> {
  await postChat(sessionId, 'approve', optionId ? { requestId, allow, optionId } : { requestId, allow });
}

export interface ChatSelectChoice {
  id: string;
  name: string;
  description?: string;
}

export interface ChatSelect {
  current: string | null;
  options: ChatSelectChoice[];
}

export type ChatModelChoice = ChatSelectChoice;
export type ChatModels = ChatSelect;

export async function fetchModels(sessionId: string): Promise<ChatModels> {
  return fetchSelect(sessionId, 'models');
}

/** The live agent's session modes (how it asks permission). */
export async function fetchModes(sessionId: string): Promise<ChatSelect> {
  return fetchSelect(sessionId, 'modes');
}

async function fetchSelect(sessionId: string, action: string): Promise<ChatSelect> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`);
  if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
  return (await res.json()) as ChatSelect;
}

/** One select the agent advertises. `role` is what tabsh uses it for, if anything. */
export interface ChatConfigOption {
  id: string;
  name: string;
  description?: string;
  category?: string;
  role?: 'model' | 'effort' | 'speed' | 'ultracode' | 'mode';
  current: string;
  options: ChatSelectChoice[];
}

/** Every select the live agent advertises, in its order. Empty until the agent is live. */
export async function fetchConfig(sessionId: string): Promise<ChatConfigOption[]> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/config`);
  if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
  return ((await res.json()) as { options: ChatConfigOption[] }).options;
}

/** Set one option on the live agent; answers the refreshed list. */
export async function postConfig(sessionId: string, configId: string, value: string): Promise<ChatConfigOption[]> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/config`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ configId, value }),
  });
  if (!res.ok) throw new ApiError(settingFailure(res.status, await res.text()), res.status);
  return ((await res.json()) as { options: ChatConfigOption[] }).options;
}

/**
 * What an older daemon, which has no `…/chat/config`, can tell: its model and
 * mode lists, as the two options they are. Nothing else is known.
 */
export function legacyOptions(models: ChatSelect | null, modes: ChatSelect | null): ChatConfigOption[] {
  const list: ChatConfigOption[] = [];
  if (models?.options.length) {
    list.push({ id: 'model', name: 'Model', role: 'model', current: models.current ?? '', options: models.options });
  }
  if (modes?.options.length) {
    list.push({ id: 'mode', name: 'Mode', role: 'mode', current: modes.current ?? '', options: modes.options });
  }
  return list;
}

/** Start the ACP agent with no prompt so models become available. */
export async function ensureChat(sessionId: string): Promise<void> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/start`, {
    method: 'POST',
  });
  if (!res.ok && res.status !== 204) {
    throw new ApiError(failureText(res.status, await res.text()), res.status);
  }
}

export async function postModel(sessionId: string, id: string): Promise<ChatModels> {
  return postSelect(sessionId, 'model', id);
}

/** Choose a session mode on the live agent. */
export async function postMode(sessionId: string, id: string): Promise<ChatSelect> {
  return postSelect(sessionId, 'mode', id);
}

async function postSelect(sessionId: string, action: string, id: string): Promise<ChatSelect> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
  return (await res.json()) as ChatSelect;
}

export interface ChatApprovals {
  auto: boolean;
}

export async function fetchApprovals(sessionId: string): Promise<ChatApprovals> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/approvals`);
  if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
  return (await res.json()) as ChatApprovals;
}

export async function postApprovals(sessionId: string, auto: boolean): Promise<ChatApprovals> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/approvals`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ auto }),
  });
  if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
  return (await res.json()) as ChatApprovals;
}

async function postChat(sessionId: string, action: string, body?: unknown): Promise<void> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/${action}`, {
    method: 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new ApiError(failureText(res.status, await res.text()), res.status);
}

export interface ChatStreamHandlers {
  /** A history chunk and its id; `id` is null only for the launch failure. */
  chunk(id: string | null, chunk: ChatChunk): void;
  /** A full replay of `n` chunks follows: replace the transcript with them. */
  reset(n: number): void;
  /** A history chunk this page can't read, at `id`: it counts, but shows nothing. */
  skip?(id: string): void;
  /** The stream failed; it connects again by itself. */
  error?(message: string): void;
}

// Streams a card's chat until the returned function is called. It starts
// from `resume` (the last id the caller holds), keeps the last id it has
// seen, and connects again with it a second after the stream drops.
export function openChatStream(sessionId: string, resume: string | null, on: ChatStreamHandlers): () => void {
  const ac = new AbortController();
  let cursor = resume;
  void (async () => {
    while (!ac.signal.aborted) {
      try {
        await readChatStream(sessionId, cursor, ac.signal, (event) => {
          if (ac.signal.aborted) return;
          if (event.kind === 'reset') {
            cursor = null;
            on.reset(event.n);
            return;
          }
          if (event.kind === 'skip') {
            cursor = event.id;
            on.skip?.(event.id);
            return;
          }
          if (event.id) cursor = event.id;
          on.chunk(event.id, event.chunk);
        });
      } catch (e) {
        if (ac.signal.aborted) return;
        const { ApiError } = await import('../daemon/client.ts');
        on.error?.(e instanceof ApiError ? e.message : 'The chat stream stopped.');
      }
      if (ac.signal.aborted) return;
      await wait(1000, ac.signal);
    }
  })();
  return () => ac.abort();
}

// Reads one connection until it ends or `signal` aborts.
async function readChatStream(
  sessionId: string,
  resume: string | null,
  signal: AbortSignal,
  onEvent: (event: ChatStreamEvent) => void,
): Promise<void> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const query = resume ? `?resume=${encodeURIComponent(resume)}` : '';
  const res = await daemonFetch(`/api/sessions/${encodeURIComponent(sessionId)}/chat/stream${query}`, {
    headers: { Accept: 'text/event-stream' },
    signal,
  });
  if (!res.ok) throw new ApiError(postFailure(res.status), res.status);
  if (!res.body) return;
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let rest = '';
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const fed = feedSse(rest, decoder.decode(value, { stream: true }));
      rest = fed.rest;
      for (const event of fed.events) onEvent(event);
    }
  } finally {
    reader.releaseLock();
  }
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

function eventFromFrame(frame: string): ChatStreamEvent | null {
  let event = 'message';
  let id: string | null = null;
  for (const line of frame.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('id:')) id = line.slice(3).trim() || null;
  }
  if (event === 'reset') {
    const n = (parseData(frame) as { n?: unknown } | null)?.n;
    return { kind: 'reset', n: typeof n === 'number' && Number.isInteger(n) && n >= 0 ? n : 0 };
  }
  const chunk = chunkFromFrame(frame);
  if (chunk) return { kind: 'chunk', id, chunk };
  return id ? { kind: 'skip', id } : null;
}

function parseData(frame: string): unknown {
  const data = frame
    .split('\n')
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).replace(/^ /, ''));
  if (!data.length) return null;
  try {
    return JSON.parse(data.join('\n'));
  } catch {
    return null;
  }
}

function chunkFromFrame(frame: string): ChatChunk | null {
  let event = 'message';
  const data: string[] = [];
  for (const line of frame.split('\n')) {
    if (!line || line.startsWith(':')) continue;
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    const raw = colon === -1 ? '' : line.slice(colon + 1);
    const value = raw.startsWith(' ') ? raw.slice(1) : raw;
    if (field === 'event') event = value;
    else if (field === 'data') data.push(value);
  }
  if (data.length === 0) return null;
  const raw = data.join('\n');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (event === 'error') {
    const message = messageOf(parsed);
    return message ? { type: 'error', message } : null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const chunk = parsed as ChatChunk;
  if (typeof chunk.type !== 'string' || !CHUNK_TYPES.has(chunk.type)) return null;
  if (chunk.type === 'error') {
    const message = messageOf(parsed);
    return message ? { type: 'error', message } : null;
  }
  return chunk;
}

function messageOf(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value;
  if (!value || typeof value !== 'object' || !('message' in value)) return null;
  const message = (value as { message: unknown }).message;
  return typeof message === 'string' && message.trim() ? message : null;
}

/** The daemon's path for one elided tool output: the card, and the stand-in's `at`. */
export function toolOutputPath(sessionId: string, at: string): string {
  return `/api/sessions/${encodeURIComponent(sessionId)}/chat/output?at=${encodeURIComponent(at)}`;
}

/** The output fields of an answer: `content` and `rawOutput`, whichever the chunk recorded. */
export function toolOutputFields(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('The output answer was not an object.');
  const answer = body as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of ['content', 'rawOutput']) {
    if (answer[key] !== undefined && answer[key] !== null) out[key] = answer[key];
  }
  return out;
}

/**
 * Fetches the output fields a replay left out, by the `at` of a stand-in.
 * A failed request throws an `ApiError` carrying the status.
 */
export async function fetchToolOutput(
  sessionId: string,
  at: string,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const { ApiError, daemonFetch } = await import('../daemon/client.ts');
  const res = await daemonFetch(toolOutputPath(sessionId, at), { signal });
  if (!res.ok) throw new ApiError(`The tool output request failed (${res.status}).`, res.status);
  return toolOutputFields(await res.json());
}
