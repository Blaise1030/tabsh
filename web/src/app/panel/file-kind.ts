// Which glyph a File tab wears, from its file's name: text, code, data, an image,
// or a plain file. Pure.

export type FileKind = 'text' | 'code' | 'data' | 'image' | 'file';

const KINDS: Record<string, FileKind> = {};
const add = (kind: FileKind, exts: string) => {
  for (const ext of exts.split(' ')) KINDS[ext] = kind;
};
add('text', 'md mdx markdown txt rst adoc org log');
add(
  'code',
  'ts tsx js jsx mjs cjs rs go py rb java kt swift c h cc cpp hpp cs php sh bash zsh fish lua zig vue svelte astro html css scss sass less sql',
);
add('data', 'json jsonc json5 yaml yml toml xml csv tsv ini env lock');
add('image', 'png jpg jpeg gif webp svg ico bmp avif');

export function fileKind(path: string): FileKind {
  const name = path.slice(path.lastIndexOf('/') + 1).toLowerCase();
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return name === 'dockerfile' || name === 'makefile' ? 'code' : 'file';
  return KINDS[name.slice(dot + 1)] ?? 'file';
}
