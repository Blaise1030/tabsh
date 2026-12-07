// A session mode's icon, inferred from what the agent advertises: the bot
// for modes that let it act, the map for modes that only read or plan, and
// the shield for modes that ask first (also the fallback).

export type ModeIcon = 'bot' | 'map' | 'shield';

const kinds: [ModeIcon, RegExp][] = [
  ['bot', /bypass|allow|full|auto|agent|build|code|accept|yolo/],
  ['map', /plan|read.only|review/],
];

export function modeIcon(id: string, name: string): ModeIcon {
  const text = `${id} ${name}`.toLowerCase();
  for (const [icon, pattern] of kinds) {
    if (pattern.test(text)) return icon;
  }
  return 'shield';
}
