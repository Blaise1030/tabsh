// A PR's description as the syntax tree the Pull requests tab draws (#403): the
// chat's own tree (`chatTree`: GFM, raw HTML dropped, unsafe targets emptied),
// then made stricter for text the PR's author wrote, not this user's agent. A
// link stays a link only to the web (`http(s)`); any other (a path the chat
// would open in the pane, a relative or same-page link, an emptied one) is its
// text. An image is never loaded (the app's CSP blocks other hosts' images, and
// a load would tell that host who looked): a web image is a link to it named by
// its alt text, any other is its alt text. Pure.
import type { Link, Parents, PhrasingContent, Root, Text } from 'mdast';
import { visit } from 'unist-util-visit';
import { chatTree } from '../chat/markdown.ts';

const WEB = /^https?:\/\//i;

// What an image with no alt text is called.
const IMAGE = 'Image';

export function descriptionTree(text: string): Root {
  const tree = chatTree(text);
  visit(tree, (node, index, parent: Parents | undefined) => {
    if (index == null || !parent) return;
    if (node.type === 'link' && !WEB.test(node.url)) {
      (parent.children as PhrasingContent[]).splice(index, 1, ...node.children);
      return index;
    }
    if (node.type === 'image') {
      const label: Text = { type: 'text', value: node.alt || IMAGE };
      const link: Link = { type: 'link', url: node.url, title: node.title ?? null, children: [label] };
      // In a link (a badge) it is that link's text: a link never holds a link.
      const web = WEB.test(node.url) && parent.type !== 'link';
      (parent.children as PhrasingContent[])[index] = web ? link : label;
    }
  });
  return tree;
}
