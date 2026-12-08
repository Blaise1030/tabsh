import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chatTree, encodeFileHref, parseFileHref, parseIncremental, safeHref, transformLinkUri } from './markdown.ts';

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

// F3.2–F3.4: the incremental parse. A tree without positions, to compare an
// incremental tree with a whole-message one.
type Positioned = { position?: unknown; children?: Positioned[] };
function bare(node: Positioned): unknown {
  const { position: _, children, ...rest } = node;
  return children ? { ...rest, children: children.map(bare) } : rest;
}

// Where each node starts in the message, depth first.
function starts(node: Positioned & { position?: { start: { offset?: number; line: number } } }): unknown[] {
  return [node.position?.start ?? null, ...(node.children ?? []).flatMap((c) => starts(c as typeof node))];
}

// The Markdown corpus: each fixture streams one character at a time.
const CORPUS: Record<string, string> = {
  'headings, paragraphs and a setext heading':
    '# One\n\nA paragraph that runs\nover two lines.\n\nSetext\n======\n\n## Two\n\ntext after\n---\n\nend',
  'indented fences and indented lists':
    'Intro\n\n   ```js\n   const a = 1;\n   ```\n\n  - one\n  - two\n    - nested\n\n   1. first\n   2. second\n\nafter',
  'lists with blank lines between items': '- first\n\n- second\n\n  continued\n\n- third\n\n1. a\n\n2. b\n\nplain',
  'fenced code containing blank lines':
    'Code:\n\n```python\ndef f():\n\n    return 1\n\n\nprint(f())\n```\n\nafter the fence',
  'an unclosed fence while streaming': 'Before\n\n```\nstill streaming\n\nmore code',
  tables: '| Col A | Col B |\n| :---- | ----: |\n| a1 | b1 |\n| a2 | b2 |\n\nAfter the table\n\n| x |\n| - |\n| 1 |',
  'block quotes': '> quoted\n> lines\nlazy continuation\n\n> another\n>\n> - with a list\n\nout',
  'raw HTML that is dropped':
    'Raw <b>bold</b> inline.\n\n<div class="x">\nblock html\n</div>\n\nafter html\n\n<!-- comment -->\n\nend',
  'links, paths and emphasis':
    'See [docs](https://example.com) and /Users/me/a.ts:3 and https://x.dev/y with *em*, **strong** and ~~del~~.\n\n- [ ] task\n- [x] done',
  'thematic breaks and breaks': 'one  \ntwo\\\nthree\n\n***\n\n- a\n- b\n---\n\nc',
  footnotes: 'A claim[^1] here.\n\nMore text.\n\n[^1]: The source.\n\nAfter.',
  'a list that interrupts a paragraph': 'Key dates:\n- 2019. Founded in Berlin\n- 2021. Moved to Paris\n\nAfter.',
  'nested empty markers': 'Quote:\n> - item\n\n*e*|a\n* 2) x',
  'a reference definition in a quote': '> [x]: https://example.com\n\nsee [link][x] here',
  'a reference definition after its use, in a list': 'see [link][x] here\n\n- [x]: https://e.com',
  'reference links':
    'A [ref link][r] and [another].\n\nMiddle.\n\n[r]: https://example.com/r "Title"\n[another]: /docs\n\nEnd.',
};

test('the incremental parse equals a whole-message parse at every streamed prefix', () => {
  for (const [name, text] of Object.entries(CORPUS)) {
    let prev: { text: string; tree: ReturnType<typeof chatTree> } | null = null;
    for (let n = 0; n <= text.length; n++) {
      const prefix = text.slice(0, n);
      const tree = parseIncremental(prev, prefix);
      const full = chatTree(prefix);
      assert.deepEqual(bare(tree), bare(full), `${name}, after ${n} characters: ${JSON.stringify(prefix)}`);
      // The kept and the re-parsed nodes sit where they are in the message.
      assert.deepEqual(starts(tree), starts(full), `${name}, positions after ${n} characters`);
      prev = { text: prefix, tree };
    }
  }
});

test('the incremental parse equals a whole-message parse when deltas are several characters', () => {
  for (const [name, text] of Object.entries(CORPUS)) {
    let prev: { text: string; tree: ReturnType<typeof chatTree> } | null = null;
    for (let n = 0; n <= text.length + 6; n += 7) {
      const prefix = text.slice(0, n);
      const tree = parseIncremental(prev, prefix);
      assert.deepEqual(bare(tree), bare(chatTree(prefix)), `${name}, after ${n} characters`);
      prev = { text: prefix, tree };
    }
  }
});

// The start of the line the last top-level node begins on.
function lastLineStart(text: string, tree: ReturnType<typeof chatTree>): number {
  const at = tree.children.at(-1)?.position?.start.offset ?? 0;
  return text.lastIndexOf('\n', at - 1) + 1;
}

test('each delta parses only from the start of the last block, and earlier blocks are kept', () => {
  const blocks = [
    '# Title',
    'A paragraph.',
    '- one\n- two',
    '```\ncode\n\nmore\n```',
    '> quote',
    '| a |\n| - |\n| 1 |',
  ];
  const text = `${blocks.join('\n\n')}\n\nThe last paragraph streams in.`;
  const parsed: string[] = [];
  const spy = (part: string) => {
    parsed.push(part);
    return chatTree(part);
  };
  let prev: { text: string; tree: ReturnType<typeof chatTree> } | null = null;
  const wholeAt: number[] = [];
  for (let n = 1; n <= text.length; n += 3) {
    const prefix = text.slice(0, n);
    parsed.length = 0;
    const tree = parseIncremental(prev, prefix, spy);
    if (prev && prev.tree.children.length > 0) {
      const tail = prefix.slice(lastLineStart(prev.text, prev.tree));
      if (parsed.at(-1) === prefix && tail !== prefix) {
        // A block turned into another kind (a list item, a table, a fence
        // opening): parsed whole, once at its start.
        wholeAt.push(n);
      } else {
        assert.deepEqual(parsed, [tail], `after ${n} characters`);
        // Every top-level node before the last one is the same object.
        const kept = prev.tree.children.length - 1;
        for (let i = 0; i < kept; i++) assert.equal(tree.children[i], prev.tree.children[i], `node ${i} after ${n}`);
      }
    }
    prev = { text: prefix, tree };
  }
  // Parsed whole only where a block changes kind or its line is only
  // markers: `- ` and `- one\n- ` (empty items), the ``` that turns a
  // paragraph into a fence, a lone `>`, and the `| - |` that makes a table.
  assert.deepEqual(wholeAt, [25, 31, 40, 58, 76]);
  // At the end, the last delta parsed only the last paragraph.
  assert.deepEqual(parsed, [text.slice(text.lastIndexOf('\n') + 1, text.length - ((text.length - 1) % 3))]);
});

test('an indented last block is re-parsed from the start of its line, indent included', () => {
  const parsed: string[] = [];
  const spy = (part: string) => {
    parsed.push(part);
    return chatTree(part);
  };
  const first = 'Intro\n\n   ```\n   code';
  const prev = { text: first, tree: chatTree(first) };
  parseIncremental(prev, `${first}\n   more`, spy);
  assert.deepEqual(parsed, ['   ```\n   code\n   more']);
});

test('the same text returns the same tree, with no parse', () => {
  const text = '# A\n\nb';
  const prev = { text, tree: chatTree(text) };
  const parsed: string[] = [];
  const tree = parseIncremental(prev, text, (part) => {
    parsed.push(part);
    return chatTree(part);
  });
  assert.equal(tree, prev.tree);
  assert.deepEqual(parsed, []);
});

test('a footnote, a reference definition, or text that does not extend the last parses the whole message', () => {
  const cases: [string, string][] = [
    ['A claim[^1] here.\n\nMore', 'A claim[^1] here.\n\nMore text'],
    ['A [ref][r].\n\nMore', 'A [ref][r].\n\nMore\n\n[r]: https://example.com'],
    ['  [r]: /docs\n\nMore', '  [r]: /docs\n\nMore text'],
    ['# A\n\nfirst', '# B\n\nfirst and more'],
  ];
  for (const [before, after] of cases) {
    const parsed: string[] = [];
    const spy = (part: string) => {
      parsed.push(part);
      return chatTree(part);
    };
    const tree = parseIncremental({ text: before, tree: chatTree(before) }, after, spy);
    assert.deepEqual(parsed, [after], JSON.stringify(after));
    assert.deepEqual(bare(tree), bare(chatTree(after)));
  }
});

// Documents built from block snippets joined by one or two newlines, so
// blocks meet in every order: a list after a list, a table after a paragraph,
// lazy lines, indented code. A seeded generator keeps failures reproducible.
const SNIPPETS = [
  '# Heading',
  'A paragraph',
  'two lines\nof text',
  '- a\n- b',
  '* star',
  '1. one\n2. two',
  '3) paren',
  '- item\n\n  inner paragraph',
  '    indented code',
  '```\nfenced\n\ncode\n```',
  '~~~ts\nlet x\n~~~',
  '> quote\n> - in a list',
  'lazy\n> quote',
  '| h |\n| - |\n| c |',
  'Setext\n---',
  '***',
  '<div>\nhtml\n</div>',
  '<span>inline html</span> text',
  'see /tmp/a.ts:1 and https://example.com',
  '- [ ] task',
  '  - indented list',
  '2.',
  '-',
  'Lead-in:\n- 2019. item\n- 3) x',
  '> [r]: /docs',
  'use [a][r] here',
  '> -',
  '* 2)',
];

function* documents(count: number): Generator<string> {
  let seed = 7;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return seed;
  };
  for (let d = 0; d < count; d++) {
    const parts: string[] = [];
    const blocks = 2 + (next() % 5);
    for (let b = 0; b < blocks; b++) {
      parts.push(SNIPPETS[next() % SNIPPETS.length]!);
      parts.push(next() % 3 === 0 ? '\n' : '\n\n');
    }
    yield parts.join('');
  }
}

test('the incremental parse equals a whole-message parse for mixed documents, at every prefix', () => {
  for (const text of documents(80)) {
    let prev: { text: string; tree: ReturnType<typeof chatTree> } | null = null;
    for (let n = 0; n <= text.length; n++) {
      const prefix = text.slice(0, n);
      const tree = parseIncremental(prev, prefix);
      assert.deepEqual(bare(tree), bare(chatTree(prefix)), `after ${n} characters: ${JSON.stringify(prefix)}`);
      prev = { text: prefix, tree };
    }
  }
});
