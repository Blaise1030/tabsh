import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Image, Link, Nodes, Root } from 'mdast';
import { visit } from 'unist-util-visit';
import { descriptionTree } from './description-tree.ts';

const all = <T extends Nodes>(tree: Root, type: T['type']): T[] => {
  const found: T[] = [];
  visit(tree, type, (n) => {
    found.push(n as T);
  });
  return found;
};
const text = (tree: Root): string => {
  let s = '';
  visit(tree, 'text', (n) => {
    s += n.value;
  });
  return s;
};

test('a PR body keeps its headings, lists and web links', () => {
  const tree = descriptionTree(
    '# Why\n\n- one\n- two\n\nSee [the docs](https://example.com/docs) and [plain](http://example.com/p).',
  );
  assert.equal(all(tree, 'heading').length, 1);
  assert.equal(all(tree, 'listItem').length, 2);
  assert.deepEqual(
    all<Link>(tree, 'link').map((l) => l.url),
    ['https://example.com/docs', 'http://example.com/p'],
  );
});

test('an image is never loaded: a web image becomes a link named by its alt text, any other its alt text', () => {
  const tree = descriptionTree(
    '![screen shot](https://user-images.example.com/a.png)\n\n![](https://example.com/b.png)\n\n![local](./c.png)',
  );
  assert.deepEqual(all<Image>(tree, 'image'), []);
  const links = all<Link>(tree, 'link');
  assert.deepEqual(
    links.map((l) => [l.url, (l.children[0] as { value?: string }).value]),
    [
      ['https://user-images.example.com/a.png', 'screen shot'],
      ['https://example.com/b.png', 'Image'],
    ],
  );
  assert.match(text(tree), /local/);
});

test('a link that is not to the web is its text: a path, a relative or same-page link, a script', () => {
  const tree = descriptionTree(
    'Edit src/app/main.ts and [here](/settings), [up](../x), [top](#a), [bad](javascript:alert(1)).',
  );
  assert.deepEqual(all<Link>(tree, 'link'), []);
  assert.match(text(tree), /src\/app\/main\.ts/);
  assert.match(text(tree), /here.*up.*top.*bad/);
});

test('an image inside a link (a badge) is its alt text in that link, never a link in a link', () => {
  const tree = descriptionTree('[![build](https://ci.example.com/badge.svg)](https://ci.example.com/run)');
  const links = all<Link>(tree, 'link');
  assert.deepEqual(
    links.map((l) => l.url),
    ['https://ci.example.com/run'],
  );
  assert.equal(text(tree), 'build');
});

test('raw HTML in a PR body is dropped', () => {
  const tree = descriptionTree('<img src="https://x.example/t.png" onerror="alert(1)">\n\nok <b>bold</b>');
  assert.deepEqual(all(tree, 'html'), []);
  assert.match(text(tree), /ok/);
});
