// The sidebar's chrome, on the workspace's right: the divider that resizes it,
// then the root's name, the folders-only note, the tree's host and the
// message shown in its place.
// All of it follows explorer.ts's states; the tree's host is made once here
// and filled by view.tsx. The root's name and path come from the disk: text
// and an attribute value only.

import type { JSX } from '@solidjs/web';
import { createRenderEffect, untrack } from 'solid-js';
import { drawTree, message, note, open, root, treeToDraw, width } from './explorer.ts';

// The page's dividers (beside the sidebar, the file pane, and the board's
// drawer) draw no line, so the page reads as one canvas: a short pill in the
// middle marks the drag handle, and darkens while it is hovered or dragged,
// over a grab area wider than the divider itself.
export const DIVIDER =
  "relative flex-[0_0_1px] touch-none before:absolute before:inset-y-0 before:-inset-x-[3px] before:z-6 before:cursor-col-resize before:content-[''] after:pointer-events-none after:absolute after:top-1/2 after:left-1/2 after:z-6 after:h-8 after:w-1 after:-translate-1/2 after:rounded-[2px] after:bg-border after:transition-colors after:duration-150 after:content-[''] hover:after:bg-muted-foreground active:after:bg-muted-foreground";

export function Sidebar(): JSX.Element {
  const shown = open;
  const dir = root;
  const folders = note;
  const msg = message;
  const px = width;
  const host = (<div id="explorer-tree" class="box-border min-h-0 flex-1 pt-1" />) as HTMLDivElement;
  // One effect shows the host and then draws the listing's tree into it, so
  // the tree is never drawn into a hidden host, whatever order Solid runs its
  // effects in.
  createRenderEffect(
    () => ({ treeShown: msg() === null, tree: treeToDraw(), on: shown() }),
    ({ treeShown, tree, on }) => {
      host.hidden = !treeShown;
      if (tree && treeShown && on) untrack(() => drawTree(host, tree));
    },
  );

  return (
    <>
      <div id="explorer-divider" class={`${DIVIDER} max-[799px]:hidden`} hidden={!shown()} />
      <aside
        id="explorer"
        hidden={!shown()}
        aria-label="Files"
        // On a phone it covers the workspace.
        class="flex min-w-0 flex-[0_0_var(--explorer-width,260px)] flex-col bg-background max-[799px]:absolute max-[799px]:inset-0 max-[799px]:z-5"
        // Unset until the settings apply: the stylesheet's default holds.
        style={px() === null ? '' : `--explorer-width: ${px()}px`}
      >
        <p
          id="explorer-root"
          class="m-0 truncate px-3 pt-2 font-semibold text-muted-foreground text-xs"
          hidden={!dir()}
          title={dir()?.path ?? ''}
        >
          {dir()?.name ?? ''}
        </p>
        <p id="explorer-note" class="m-0 px-3 pt-1 text-muted-foreground text-xs" hidden={!folders()}>
          Too many files to list, so only folders are shown.
        </p>
        {host}
        <p id="explorer-msg" class="m-0 p-3 text-[.8125rem] text-muted-foreground" hidden={!msg()}>
          {msg() ?? ''}
        </p>
      </aside>
    </>
  );
}
