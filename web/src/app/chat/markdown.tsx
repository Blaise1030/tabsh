// Chat markdown, drawn from `chatTree`'s syntax tree as Solid elements: no
// markup string is ever parsed, and the agent's raw HTML is already gone.
// A streaming reply is parsed from its last block only (`parseIncremental`,
// which keeps the earlier blocks' nodes), and rows are matched by position,
// so a delta patches the block it grows instead of redrawing the message.
import type { JSX } from '@solidjs/web';
import type { AlignType, Heading, Image, Link, List, ListItem, Nodes, Parent, Root, Table, Text } from 'mdast';
import { createMemo, For, Match, Show, Switch } from 'solid-js';
import { openInPane } from '../files/open.tsx';
import { Badge } from '../kit/badge.tsx';
import { CopyButton } from './copy-button.tsx';
import { MarkdownImage } from './image-lightbox.tsx';
import { encodeFileHref, parseFileHref, parseIncremental } from './markdown.ts';

// A message's blocks: a column with no margins of their own.
const BODY = 'chat-md flex min-w-0 flex-col gap-2';
const HEADING = 'text-[1.1em] font-semibold';

// `parse` is how a text becomes its tree (`chatTree` when not given); the Pull
// requests tab passes a stricter one for a PR's description.
export function Markdown(props: {
  text: string;
  class?: string;
  sessionId?: string;
  parse?: (text: string) => Root;
}): JSX.Element {
  // The previous text and its tree, kept here so markdown.ts stays pure.
  const parsed = createMemo<{ text: string; tree: Root }>((prev) => {
    const text = props.text;
    return { text, tree: parseIncremental(prev ?? null, text, props.parse) };
  });
  return (
    <div class={props.class ? `${BODY} ${props.class}` : BODY}>
      <MdNodes nodes={parsed().tree.children} sessionId={props.sessionId} />
    </div>
  );
}

function MdNodes(props: { nodes: Nodes[]; sessionId?: string }): JSX.Element {
  return (
    <For each={props.nodes} keyed={false}>
      {(node) => <MdNode node={node()} sessionId={props.sessionId} />}
    </For>
  );
}

const kids = (node: Nodes): Nodes[] => (node as Parent).children ?? [];

function MdNode(props: { node: Nodes; sessionId?: string }): JSX.Element {
  const inner = () => <MdNodes nodes={kids(props.node)} sessionId={props.sessionId} />;
  return (
    <Switch>
      <Match when={props.node.type === 'text'}>{(props.node as Text).value}</Match>
      <Match when={props.node.type === 'paragraph'}>
        <p>{inner()}</p>
      </Match>
      <Match when={props.node.type === 'heading'}>
        <MdHeading depth={(props.node as Heading).depth}>{inner()}</MdHeading>
      </Match>
      <Match when={props.node.type === 'emphasis'}>
        <em>{inner()}</em>
      </Match>
      <Match when={props.node.type === 'strong'}>
        <strong>{inner()}</strong>
      </Match>
      <Match when={props.node.type === 'delete'}>
        <del>{inner()}</del>
      </Match>
      <Match when={props.node.type === 'inlineCode'}>
        <code class="chat-md-codespan rounded-sm bg-muted px-[.35em] py-[.1em] font-mono text-[.875em] text-foreground">
          {(props.node as Text).value}
        </code>
      </Match>
      <Match when={props.node.type === 'code'}>
        <div class="relative" data-slot="code-block">
          <pre class="chat-md-code overflow-x-auto rounded-md border border-border bg-muted p-3 pr-10">
            <code
              class={[
                'font-mono text-[.875em] whitespace-pre',
                (props.node as { lang?: string | null }).lang
                  ? `language-${(props.node as { lang?: string }).lang}`
                  : undefined,
              ]}
            >
              {(props.node as Text).value}
            </code>
          </pre>
          <CopyButton
            label="Copy code"
            text={() => (props.node as Text).value}
            class="absolute top-1.5 right-1.5 text-muted-foreground"
          />
        </div>
      </Match>
      <Match when={props.node.type === 'blockquote'}>
        <blockquote class="border-l-2 border-border pl-3 text-muted-foreground">{inner()}</blockquote>
      </Match>
      <Match when={props.node.type === 'list'}>
        <Show when={(props.node as List).ordered} fallback={<ul class="pl-5">{inner()}</ul>}>
          <ol class="pl-5" start={(props.node as List).start ?? undefined}>
            {inner()}
          </ol>
        </Show>
      </Match>
      <Match when={props.node.type === 'listItem'}>
        <li>
          <Show when={(props.node as ListItem).checked != null}>
            <input type="checkbox" disabled checked={!!(props.node as ListItem).checked} />{' '}
          </Show>
          {/* A tight list's paragraphs are its items' text, as in HTML. */}
          <Show
            when={(props.node as ListItem).spread}
            fallback={<MdNodes nodes={tightKids(props.node)} sessionId={props.sessionId} />}
          >
            {inner()}
          </Show>
        </li>
      </Match>
      <Match when={props.node.type === 'thematicBreak'}>
        <hr />
      </Match>
      <Match when={props.node.type === 'break'}>
        <br />
      </Match>
      <Match when={props.node.type === 'link'}>
        <MdLink node={props.node as Link} sessionId={props.sessionId}>
          {inner()}
        </MdLink>
      </Match>
      <Match when={props.node.type === 'image'}>
        <MarkdownImage
          src={(props.node as Image).url || undefined}
          alt={(props.node as Image).alt ?? undefined}
          title={(props.node as Image).title ?? undefined}
        />
      </Match>
      <Match when={props.node.type === 'table'}>
        <MdTable node={props.node as Table} sessionId={props.sessionId} />
      </Match>
      <Match when={props.node.type === 'footnoteReference'}>
        <sup>
          [
          {(props.node as { label?: string; identifier: string }).label ??
            (props.node as { identifier: string }).identifier}
          ]
        </sup>
      </Match>
      <Match when={props.node.type === 'footnoteDefinition'}>
        <div>
          <sup>
            [
            {(props.node as { label?: string; identifier: string }).label ??
              (props.node as { identifier: string }).identifier}
            ]
          </sup>{' '}
          {inner()}
        </div>
      </Match>
      {/* Anything else: its text, in order. */}
      <Match when={'children' in props.node}>{inner()}</Match>
    </Switch>
  );
}

// A tight list item's paragraphs drawn as their contents.
const tightKids = (node: Nodes): Nodes[] => kids(node).flatMap((n) => (n.type === 'paragraph' ? n.children : [n]));

function MdHeading(props: { depth: number; children: JSX.Element }): JSX.Element {
  return (
    <Switch fallback={<h6>{props.children}</h6>}>
      <Match when={props.depth === 1}>
        <h1 class={HEADING}>{props.children}</h1>
      </Match>
      <Match when={props.depth === 2}>
        <h2 class={HEADING}>{props.children}</h2>
      </Match>
      <Match when={props.depth === 3}>
        <h3 class={HEADING}>{props.children}</h3>
      </Match>
      <Match when={props.depth === 4}>
        <h4>{props.children}</h4>
      </Match>
      <Match when={props.depth === 5}>
        <h5>{props.children}</h5>
      </Match>
    </Switch>
  );
}

// A file path opens in the pane; so does an absolute path written as a
// markdown link (`/Users/…/a.ts`). Anything else opens in a new tab.
function MdLink(props: { node: Link; sessionId?: string; children: JSX.Element }): JSX.Element {
  const href = () => props.node.url;
  const file = () => {
    const parsed = parseFileHref(href());
    if (parsed) return parsed;
    const h = href().trim();
    return h.startsWith('/') && !h.startsWith('//') ? { text: h } : null;
  };
  return (
    <Show
      when={props.sessionId ? file() : null}
      fallback={
        <a
          class="cursor-pointer text-primary underline underline-offset-2"
          href={href() || undefined}
          title={props.node.title ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
        >
          {props.children}
        </a>
      }
    >
      {(f) => (
        // A file path is a pill, not an underlined link; one per line when listed.
        <Badge
          as="a"
          variant="outline"
          href={href() || encodeFileHref(f().text, f().line)}
          title={props.node.title ?? f().text}
          class="chat-md-path my-[.1rem] h-auto min-h-6.5 max-w-full cursor-pointer rounded-md border-border bg-muted/80 px-2 py-[.15rem] align-middle font-mono text-[.9em] leading-[1.35] break-all whitespace-normal text-foreground no-underline hover:bg-muted"
          rel="noopener noreferrer"
          onClick={(e: MouseEvent) => {
            e.preventDefault();
            if (props.sessionId) openInPane({ id: props.sessionId, closed: false }, f());
          }}
        >
          {props.children}
        </Badge>
      )}
    </Show>
  );
}

// A table cell; a heading cell is bold on a muted band.
const CELL =
  'border border-border px-[.6rem] py-[.35rem] text-left align-top [overflow-wrap:anywhere] [th&]:bg-muted/70 [th&]:font-semibold';

const ALIGN: Record<NonNullable<AlignType>, 'left' | 'right' | 'center'> = {
  left: 'left',
  right: 'right',
  center: 'center',
};

function MdTable(props: { node: Table; sessionId?: string }): JSX.Element {
  const align = (i: number) => {
    const a = props.node.align?.[i];
    return a ? { 'text-align': ALIGN[a] } : undefined;
  };
  return (
    <div class="chat-md-table w-full max-w-full overflow-x-auto">
      <table class="w-max max-w-none min-w-full border-collapse text-[1em] leading-[1.4]">
        <thead>
          <Show when={props.node.children[0]}>
            {(head) => (
              <tr>
                <For each={head().children} keyed={false}>
                  {(cell, i) => (
                    <th class={CELL} style={align(i)}>
                      <MdNodes nodes={cell().children} sessionId={props.sessionId} />
                    </th>
                  )}
                </For>
              </tr>
            )}
          </Show>
        </thead>
        <tbody>
          <For each={props.node.children.slice(1)} keyed={false}>
            {(row) => (
              <tr class="even:[&>td]:bg-muted/35">
                <For each={row().children} keyed={false}>
                  {(cell, i) => (
                    <td class={CELL} style={align(i)}>
                      <MdNodes nodes={cell().children} sessionId={props.sessionId} />
                    </td>
                  )}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}
