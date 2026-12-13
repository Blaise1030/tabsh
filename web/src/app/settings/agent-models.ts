// New card's models, pure: which models a provider offers, the startup
// command with the picked one, and the lists the chat's picker records.
// A model id ends up typed into a shell (TUI) or sent to the daemon (GUI,
// which checks the same rule), so only plain ids are ever kept or used.
import type { AgentMode, Provider } from './schema.ts';

/** One model a provider's agent reported, as the chat's picker saw it. */
export interface KnownModel {
  id: string;
  name: string;
  description?: string;
}

/** A provider's models, and when (ms since the epoch) they were reported. */
export interface KnownModels {
  models: KnownModel[];
  at: number;
}

const PLAIN = /^[A-Za-z0-9][A-Za-z0-9._/:@+-]{0,127}$/;

/**
 * An id safe to type into a shell: 1–128 of letters, digits and
 * `. _ / : @ + -`, starting with a letter or digit (so never a flag).
 */
export function plainModel(id: string): boolean {
  return PLAIN.test(id);
}

/** The command has a `{model}` for New card to fill. */
export function takesModel(command: string): boolean {
  return command.includes('{model}');
}

/**
 * The startup command with `model` in place of `{model}`. With no model (or
 * one that isn't plain), the word holding `{model}` goes, and so does the
 * flag before it: `--model {model}`, `-m {model}`, `--model a/{model}` and
 * `--model={model}` all leave the agent on its default.
 */
export function withModel(command: string, model: string | null): string {
  if (!takesModel(command)) return command;
  if (model && plainModel(model)) return command.replaceAll('{model}', model);
  const words = command.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  for (const word of words) {
    if (!word.includes('{model}')) {
      out.push(word);
      continue;
    }
    // `--model={model}` goes alone; any other word holding it (`{model}`,
    // `"{model}"`, `anthropic/{model}`) is the value of the flag before it.
    if (!word.startsWith('-') && out.at(-1)?.startsWith('-')) out.pop();
  }
  return out.join(' ');
}

/**
 * The model `command` (as a card stored it) was made with from the provider's
 * `template`: the id when it was filled in, null when it runs the default
 * (`{model}` dropped, or the template itself, as an older card stored it),
 * and undefined when `command` isn't this template's at all.
 */
export function modelIn(template: string, command: string): string | null | undefined {
  const norm = (c: string) => c.split(/\s+/).filter(Boolean).join(' ');
  const want = norm(command);
  if (want === norm(template) || want === norm(withModel(template, null))) return null;
  if (!takesModel(template)) return undefined;
  const [before, ...rest] = norm(template).split('{model}');
  const after = rest.join('{model}');
  if (rest.length !== 1 || !want.startsWith(before) || !want.endsWith(after)) return undefined;
  const id = want.slice(before.length, want.length - after.length);
  return plainModel(id) ? id : undefined;
}

/** The provider a UI card runs, found by its ACP command. */
export function providerForAcp(providers: Provider[], acp: string | null | undefined): Provider | undefined {
  const want = acp?.trim();
  if (!want) return undefined;
  return providers.find((p) => p.acp?.trim() === want);
}

/** `known` with `provider`'s list replaced by `models` (plain ids only), reported at `at`. */
export function recordModels(
  known: Record<string, KnownModels>,
  provider: string,
  models: KnownModel[],
  at: number,
): Record<string, KnownModels> {
  const kept = models
    .filter((m) => plainModel(m.id))
    .map((m) => ({ id: m.id, name: m.name || m.id, ...(m.description && { description: m.description }) }));
  return { ...known, [provider]: { models: kept, at } };
}

/**
 * The models New card offers for `provider` in `mode`, after Default: what
 * its agent last reported. In TUI the command must take `{model}`, else
 * there is nowhere to put one.
 */
export function modelsFor(
  provider: Provider | undefined,
  mode: AgentMode,
  known: Record<string, KnownModels>,
): KnownModel[] {
  if (!provider) return [];
  if (mode === 'tui' && !takesModel(provider.command)) return [];
  return (known[provider.name]?.models ?? []).filter((m) => plainModel(m.id));
}

/** How long ago (`at` and `now` in ms) a provider's models were reported. */
export function reportedAgo(at: number, now: number): string {
  const minutes = Math.floor(Math.max(0, now - at) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  return `${Math.floor(minutes / 1440)} d ago`;
}
