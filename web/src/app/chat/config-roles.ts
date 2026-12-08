// The popover's pure side (loaded by `node --test`, so no DOM or Solid): which
// of the agent's options plays which role, and what the composer's button says.

import type { ChatConfigOption } from './client.ts';
import { type ModelBrand, modelBrand } from './model-brand.ts';

export interface ConfigRoles {
  model: ChatConfigOption | null;
  effort: ChatConfigOption | null;
  speed: ChatConfigOption | null;
  ultracode: ChatConfigOption | null;
  mode: ChatConfigOption | null;
}

/** Each role's option. The daemon tags the role (one option per role), so this only reads it. */
export function configRoles(options: ChatConfigOption[]): ConfigRoles {
  const by = (role: NonNullable<ChatConfigOption['role']>) => options.find((o) => o.role === role) ?? null;
  return {
    model: by('model'),
    effort: by('effort'),
    speed: by('speed'),
    ultracode: by('ultracode'),
    mode: by('mode'),
  };
}

/** The name of an option's current choice; its id when the agent lists no such choice. */
function currentName(option: ChatConfigOption): string {
  return option.options.find((c) => c.id === option.current)?.name ?? option.current;
}

/**
 * The button's text: the model and its reasoning level ("Opus 5.5 High"). The
 * level is left out when it is Claude's `default` sentinel or the agent has
 * none. An agent with no model option shows its current mode; one with
 * neither has no label.
 */
export function triggerLabel(roles: ConfigRoles): string | null {
  const { model, effort, mode } = roles;
  if (model) {
    const name = currentName(model) || 'Model';
    if (!effort || effort.current === 'default') return name;
    const level = currentName(effort);
    return level ? `${name} ${level}` : name;
  }
  return mode ? currentName(mode) || null : null;
}

/** One entry of the vendor rail: the models it shows and the mark it wears (`null`: the card agent's). */
export interface Provider {
  id: string;
  label: string;
  brand: ModelBrand | null;
  choices: ChatConfigOption['options'];
}

const vendorLabels: Record<NonNullable<ModelBrand>, string> = {
  claude: 'Claude',
  openai: 'OpenAI',
  gemini: 'Gemini',
  cursor: 'Cursor',
};

/**
 * The vendor rail: "All", then each vendor `modelBrand` finds in the order the
 * models first show it, then "Other" for the models no rule matched. An agent
 * whose models span fewer than two vendors has no rail (an empty list); a
 * model nothing matched is not a vendor of its own.
 */
export function providers(choices: ChatConfigOption['options']): Provider[] {
  const byBrand = new Map<NonNullable<ModelBrand>, ChatConfigOption['options']>();
  const other: ChatConfigOption['options'] = [];
  for (const choice of choices) {
    const brand = modelBrand(choice.id, choice.name);
    if (!brand) {
      other.push(choice);
      continue;
    }
    const held = byBrand.get(brand);
    if (held) held.push(choice);
    else byBrand.set(brand, [choice]);
  }
  if (byBrand.size < 2) return [];
  return [
    { id: 'all', label: 'All', brand: null, choices },
    ...[...byBrand].map(([brand, held]) => ({ id: brand, label: vendorLabels[brand], brand, choices: held })),
    ...(other.length ? [{ id: 'other', label: 'Other', brand: null, choices: other }] : []),
  ];
}
