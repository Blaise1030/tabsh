// Chat markdown as a syntax tree, and its link hygiene. `chatTree` parses a
// message (remark, with GFM), wraps file paths and bare URLs in links (the
// same finder the terminal uses), drops raw HTML, and keeps only safe link
// targets; `markdown.tsx` draws the tree as Solid elements, never as markup.
import type { Definition, Link, Parents, Root, Text } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';
import { findLinks } from '../links/links.ts';

const FILE_SCHEME = 'tabsh-file:';

export function safeHref(href: string | undefined | null): string | null {
  if (!href) return null;
  // As a browser reads it: tabs and newlines inside a URL are dropped.
  const t = href.replace(/[\t\n\r]/g, '').trim();
  if (!t) return null;
  if (/^https?:\/\//i.test(t)) return t;
  if (t.startsWith(FILE_SCHEME)) return t;
  // `//host` and `/\\host` are another host to a browser, not a path.
  if (t.startsWith('//') || t.includes('\\')) return null;
  if (t.startsWith('#') || t.startsWith('/') || t.startsWith('./') || t.startsWith('../')) return t;
  return null;
}

/** A link or image target: keep http(s), file links, and relative; drop the rest. */
export function transformLinkUri(href: string): string {
  return safeHref(href) ?? '';
}

export function encodeFileHref(path: string, line?: number): string {
  const base = `${FILE_SCHEME}${encodeURIComponent(path)}`;
  return line != null && Number.isFinite(line) ? `${base}#${line}` : base;
}

export function parseFileHref(href: string | undefined | null): { text: string; line?: number } | null {
  if (!href?.startsWith(FILE_SCHEME)) return null;
  const rest = href.slice(FILE_SCHEME.length);
  const hash = rest.indexOf('#');
  const body = hash >= 0 ? rest.slice(0, hash) : rest;
  const lineRaw = hash >= 0 ? rest.slice(hash + 1) : '';
  try {
    const text = decodeURIComponent(body);
    if (!text) return null;
    const line = lineRaw ? Number(lineRaw) : undefined;
    return line != null && Number.isFinite(line) ? { text, line } : { text };
  } catch {
    return null;
  }
}

/** Turn bare URLs and paths in text nodes into link nodes (skips existing links). */
export function remarkAutolinkPaths() {
  return (tree: Root) => {
    visit(tree, 'text', (node: Text, index, parent: Parents | undefined) => {
      if (index == null || !parent || parent.type === 'link' || parent.type === 'linkReference') return;
      const found = findLinks(node.value);
      if (!found.length) return;
      const kids: Array<Text | Link> = [];
      let cursor = 0;
      for (const f of found) {
        if (f.start > cursor) kids.push({ type: 'text', value: node.value.slice(cursor, f.start) });
        const label = node.value.slice(f.start, f.end);
        kids.push({
          type: 'link',
          url: f.kind === 'url' ? f.text : encodeFileHref(f.text, f.line),
          children: [{ type: 'text', value: label }],
        });
        cursor = f.end;
      }
      if (cursor < node.value.length) kids.push({ type: 'text', value: node.value.slice(cursor) });
      parent.children.splice(index, 1, ...kids);
      return index + kids.length;
    });
  };
}

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkAutolinkPaths).freeze();

/** A message's markdown as the tree the chat draws: GFM, file paths and URLs
 * as links, raw HTML gone, references resolved, unsafe targets emptied. */
export function chatTree(text: string): Root {
  const tree = parser.runSync(parser.parse(text)) as Root;
  const definitions = new Map<string, Definition>();
  visit(tree, 'definition', (node: Definition) => {
    definitions.set(node.identifier, node);
  });
  visit(tree, (node, index, parent: Parents | undefined) => {
    if (index == null || !parent) return;
    // The agent's raw HTML never reaches the page, not even as an element.
    if (node.type === 'html' || node.type === 'definition') {
      parent.children.splice(index, 1);
      return [SKIP, index];
    }
    if (node.type === 'linkReference' || node.type === 'imageReference') {
      const def = definitions.get(node.identifier);
      const url = transformLinkUri(def?.url ?? '');
      const title = def?.title ?? null;
      parent.children[index] =
        node.type === 'linkReference'
          ? { type: 'link', url, title, children: node.children }
          : { type: 'image', url, title, alt: node.alt ?? '' };
      return;
    }
    if (node.type === 'link' || node.type === 'image') node.url = transformLinkUri(node.url);
  });
  return tree;
}

// A footnote, or a reference definition on its own line: references that
// cross blocks, so a message holding one is always parsed whole.
// A definition may sit inside a quote or a list item, after their markers.
const CROSS_BLOCK = /\[\^[^\]\s]+\]|^[ \t>*+\-\d.)]*\[[^\]\n]+\]:/m;

// A last line that is only markers (`-`, `2.`, `> -`): whether that empty
// item starts a list depends on blocks before the last one, so it is parsed
// whole. The
// next delta (`- item`) is incremental again.
const EMPTY_ITEM = /(?:^|\n)[ \t]*(?:(?:>|[-*+]|\d{1,9}[.)])[ \t]*)+$/;

/**
 * `chatTree(text)`, reusing the tree of an earlier prefix of the same
 * message: the top-level nodes before the last one are kept as they are (the
 * same objects), and the text is parsed again from the start of the line the
 * last one begins on, since a node's offset sits after its indent. The cut
 * points come from the parser, never from hand-written block rules. Falls
 * back to a whole parse when `text` doesn't extend `prev.text`, holds a
 * footnote or a reference definition, or turns the last block into another
 * kind of block. Pure: the caller keeps `prev`.
 */
export function parseIncremental(
  prev: { text: string; tree: Root } | null,
  text: string,
  parse: (text: string) => Root = chatTree,
): Root {
  if (prev && text === prev.text) return prev.tree;
  const last = prev?.tree.children.at(-1);
  const at = last?.position?.start.offset;
  if (!prev || at == null || !text.startsWith(prev.text) || CROSS_BLOCK.test(text) || EMPTY_ITEM.test(text)) {
    return parse(text);
  }
  // Cut where a blank line ends the block before: a block that follows
  // another directly can be read differently in its context (a list item
  // interrupting a paragraph), so walk back to the first block after one.
  let keep = prev.tree.children.length - 1;
  let cut = lineStart(text, at);
  while (keep > 0 && !/\n[ \t]*\n$/.test(text.slice(0, cut))) {
    const start = prev.tree.children[keep - 1]?.position?.start.offset;
    if (start == null) return parse(text);
    keep--;
    cut = lineStart(text, start);
  }
  const first = prev.tree.children[keep]!;
  const tail = parse(text.slice(cut));
  // What came before can decide what a block's first line is (after
  // indented code an empty list item is a paragraph; a list item after a
  // blank line joins the list before it). The tail was parsed without that
  // context, so when the last block turned into another kind of block, as
  // it does once at the start of a list item, a table or a fence, parse the
  // whole message.
  if (tail.children[0]?.type !== first.type) return parse(text);
  if (cut > 0) shiftPositions(tail, cut, text.slice(0, cut).split('\n').length - 1);
  return { ...prev.tree, children: [...prev.tree.children.slice(0, keep), ...tail.children] };
}

// The start of the line holding `offset`.
const lineStart = (text: string, offset: number): number => text.lastIndexOf('\n', offset - 1) + 1;

// Move a tail tree's positions to where the tail sits in the whole message.
function shiftPositions(tree: Root, offset: number, lines: number): void {
  visit(tree, (node) => {
    const pos = node.position;
    if (!pos) return;
    for (const point of [pos.start, pos.end]) {
      point.line += lines;
      if (point.offset != null) point.offset += offset;
    }
  });
  delete tree.position;
}
