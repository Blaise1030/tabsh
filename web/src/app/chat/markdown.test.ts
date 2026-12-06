import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chatTree, encodeFileHref, parseFileHref, safeHref, transformLinkUri } from './markdown.ts';

test('safeHref allows http(s), relative, and tabsh-file; rejects javascript', () => {
  assert.equal(safeHref('https://example.com/a'), 'https://example.com/a');
  assert.equal(safeHref('http://example.com'), 'http://example.com');
  assert.equal(safeHref('/docs'), '/docs');
  assert.equal(safeHref(encodeFileHref('/Users/a/b.ts', 3)), encodeFileHref('/Users/a/b.ts', 3));
  assert.equal(safeHref('javascript:alert(1)'), null);
  assert.equal(safeHref('data:text/html,x'), null);
  assert.equal(safeHref(''), null);
});

test('safeHref rejects a path a browser reads as another host', () => {
  assert.equal(safeHref('/\\evil.example/x'), null);
  assert.equal(safeHref('//evil.example/x'), null);
  assert.equal(safeHref('/ok\\x'), null);
  // A browser drops tabs and newlines inside a URL: `/\t/host` is `//host`.
  assert.equal(safeHref('/\t/evil.example/y'), null);
  assert.equal(safeHref('/\n/evil.example/z'), null);
  assert.equal(safeHref('/Users/me/a.ts'), '/Users/me/a.ts');
});

test('transformLinkUri drops unsafe schemes', () => {
  assert.equal(transformLinkUri('https://ok.example'), 'https://ok.example');
  assert.equal(transformLinkUri('javascript:alert(1)'), '');
});

test('encodeFileHref / parseFileHref round-trip path and line', () => {
  const href = encodeFileHref('/Users/me/web/src/a.ts', 12);
  assert.deepEqual(parseFileHref(href), { text: '/Users/me/web/src/a.ts', line: 12 });
  assert.deepEqual(parseFileHref(encodeFileHref('web/src/a.ts')), { text: 'web/src/a.ts' });
  assert.equal(parseFileHref('https://x'), null);
});

// The pure tree step the chat renderer draws from (chat/markdown.tsx).
type Node = { type: string; value?: string; url?: string; children?: Node[] };
const nodes = (n: Node): Node[] => [n, ...(n.children ?? []).flatMap(nodes)];

test('chatTree drops raw HTML, inline and block, keeping the text around it', () => {
  const tree = chatTree('Raw <b>bold</b> stays text.\n\n<div onclick="x()">block</div>\n\nafter') as Node;
  assert.deepEqual(
    nodes(tree).filter((n) => n.type === 'html'),
    [],
  );
  const text = nodes(tree)
    .filter((n) => n.type === 'text')
    .map((n) => n.value)
    .join('|');
  assert.equal(text, 'Raw |bold| stays text.|after');
});

test('chatTree turns a file path into a file link, with its line', () => {
  const tree = chatTree('see /Users/me/web/src/a.ts:12 now') as Node;
  const links = nodes(tree).filter((n) => n.type === 'link');
  assert.equal(links.length, 1);
  assert.equal(links[0].url, encodeFileHref('/Users/me/web/src/a.ts', 12));
  assert.equal(links[0].children?.[0].value, '/Users/me/web/src/a.ts:12');
  assert.equal(links[0].url, 'tabsh-file:%2FUsers%2Fme%2Fweb%2Fsrc%2Fa.ts#12');
  const relative = nodes(chatTree('in web/src/a.ts:3 too') as Node).filter((n) => n.type === 'link');
  assert.deepEqual(
    relative.map((n) => n.url),
    ['tabsh-file:web%2Fsrc%2Fa.ts#3'],
  );
});

test('chatTree keeps GFM tables and autolinks, and empties unsafe link targets', () => {
  const tree = chatTree('| a | b |\n| - | - |\n| 1 | 2 |\n\nhttps://example.com and [x](javascript:alert(1))') as Node;
  assert.equal(nodes(tree).filter((n) => n.type === 'table').length, 1);
  const urls = nodes(tree)
    .filter((n) => n.type === 'link')
    .map((n) => n.url);
  assert.deepEqual(urls, ['https://example.com', '']);
});
