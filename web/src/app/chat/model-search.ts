// The Model Selector's search: the agent's models whose name or id holds the
// text typed, ignoring case, in the agent's order. Pure.
import type { ChatSelectChoice } from './client.ts';

export function searchChoices(options: ChatSelectChoice[], query: string): ChatSelectChoice[] {
  const q = query.trim().toLowerCase();
  if (!q) return options;
  return options.filter((o) => o.name.toLowerCase().includes(q) || o.id.toLowerCase().includes(q));
}
