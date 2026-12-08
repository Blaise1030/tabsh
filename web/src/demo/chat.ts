// The pretend daemon's chat stream frames, in the real daemon's wire format
// (src/chat/routes.rs): every history chunk has the id `<epoch>:<n>`, n
// counting from 1; `resume=<epoch>:<n>` within this epoch and the history
// gets the chunks after n; anything else gets `event: reset` with the
// history's length, then all of it. Pure.

import type { ChatConfigOption, ChatSelect } from '../app/chat/client.ts';

export type DemoChunk = Record<string, unknown>;

/** `GET` and `POST …/chat/config`: the demo's agent has its model list, as the `model` role. */
export function demoConfig(models: ChatSelect): { options: ChatConfigOption[] } {
  return {
    options: [{ id: 'model', name: 'Model', role: 'model', current: models.current ?? '', options: models.options }],
  };
}

/** `POST …/chat/config`: a model the list offers becomes the current one; answers the refreshed config. */
export function demoSetConfig(models: ChatSelect, configId: unknown, value: unknown): { options: ChatConfigOption[] } {
  if (configId === 'model' && models.options.some((o) => o.id === value)) models.current = value as string;
  return demoConfig(models);
}

/** The position a `resume` asks for, or null when it can't be honoured. */
function resumeAt(resume: string | null, epoch: string, length: number): number | null {
  if (!resume) return null;
  const colon = resume.lastIndexOf(':');
  if (colon < 0 || resume.slice(0, colon) !== epoch) return null;
  const raw = resume.slice(colon + 1);
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return n <= length ? n : null;
}

/** One history chunk at position `n`. */
export function chunkFrame(epoch: string, n: number, chunk: DemoChunk): string {
  return `id: ${epoch}:${n}\ndata: ${JSON.stringify(chunk)}\n\n`;
}

/** What a new connection sends before live chunks. */
export function openingFrames(history: DemoChunk[], epoch: string, resume: string | null): string[] {
  const from = resumeAt(resume, epoch, history.length);
  const frames = from === null ? [`event: reset\ndata: ${JSON.stringify({ n: history.length })}\n\n`] : [];
  history.forEach((chunk, i) => {
    if (i >= (from ?? 0)) frames.push(chunkFrame(epoch, i + 1, chunk));
  });
  return frames;
}

/** Appends `chunk` to the history and frames it at its new position. */
export function recordChunk(history: DemoChunk[], epoch: string, chunk: DemoChunk): string {
  history.push(chunk);
  return chunkFrame(epoch, history.length, chunk);
}
