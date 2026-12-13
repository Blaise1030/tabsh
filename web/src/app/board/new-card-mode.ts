import { plainModel, withModel } from '../settings/agent-models.ts';
import type { AgentMode, Provider } from '../settings/schema.ts';

export function canUseUi(provider: Provider | undefined): boolean {
  return !!provider?.acp?.trim();
}

/**
 * New card's create body. The picked model (null: the agent's default) goes
 * into a TUI card's command in place of `{model}`; a UI card's daemon applies
 * it when its agent starts, so its command drops `{model}`.
 */
export function openTabCreateBody(
  base: { cwd?: string; prompt: string; command: string; resume: string },
  provider: Provider | undefined,
  mode: AgentMode,
  model: string | null = null,
): {
  cwd?: string;
  prompt: string;
  command: string;
  resume: string;
  mode: AgentMode;
  acp_command?: string;
  model?: string;
} {
  const ui = mode === 'ui';
  const body = { ...base, command: withModel(base.command, ui ? null : model), mode };
  if (ui) {
    const acp = provider?.acp?.trim();
    if (acp) return { ...body, acp_command: acp, ...(model && plainModel(model) && { model }) };
  }
  return body;
}
