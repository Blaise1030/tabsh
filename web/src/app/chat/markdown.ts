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
