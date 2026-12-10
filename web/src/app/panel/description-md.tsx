// A PR's description drawn as Solid elements (#403): the chat's `Markdown`, given
// `descriptionTree`, so no markup string is parsed, raw HTML is gone, only web
// links stay links and no image is loaded. Reached through `import()` from
// `pr-description.tsx`: it carries the markdown parser, which the page's first
// load does not.
import type { JSX } from '@solidjs/web';
import { Markdown } from '../chat/markdown.tsx';
import { descriptionTree } from './description-tree.ts';

export function DescriptionMarkdown(props: { text: string }): JSX.Element {
  return (
    <Markdown
      text={props.text}
      parse={descriptionTree}
      class="pr-description-body wrap-anywhere [&_ol]:list-decimal [&_ul]:list-disc"
    />
  );
}
