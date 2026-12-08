// A session mode's icon, inferred from what the agent advertises: the open
// shield for modes that skip every permission check, the bot
// for modes that let it act, the map for modes that only read or plan, the
// shield for modes that ask first, and a neutral icon for anything else (a
// safety cue must not look safe by default).
//
// Patterns match whole words of the id and name (camelCase, `-` and `_`
// split words). When a mode matches more than one kind, the most permissive
// wins (shield-off, then bot, then map, then shield), so the icon over-warns rather than
// under-warns: "Code Review" wears the bot.

export type ModeIcon = 'shieldOff' | 'bot' | 'map' | 'shield' | 'neutral';

const kinds: [ModeIcon, RegExp][] = [
  ['shieldOff', /\b(bypass|full|yolo)\b/],
  ['bot', /\b(allow|auto|agent|build|code|accept)\b/],
  ['map', /\b(plan|read.only|review)\b/],
  ['shield', /\b(ask|default|permissions?|confirm)\b/],
];

export function modeIcon(id: string, name: string): ModeIcon {
  const text = `${id} ${name}`
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase();
  for (const [icon, pattern] of kinds) {
    if (pattern.test(text)) return icon;
  }
  return 'neutral';
}
