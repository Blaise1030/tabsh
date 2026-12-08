// The Pull request tab's diffs, drawn by @pierre/diffs. This module is the only importer
// of the library and is loaded when a card's changes first arrive (pr.tsx), never with the
// page: the library and its Shiki engine are large. The build swaps small stand-ins for its
// grammar and theme catalogs (src/vendor/aliases.mjs).

import { FileDiff, type FileDiffMetadata, parsePatchFiles, registerCustomCSSVariableTheme } from '@pierre/diffs';
import type { JSX } from '@solidjs/web';
import { onCleanup } from 'solid-js';

export type Section = FileDiffMetadata;

// The theme's colours are CSS variables, so the app's own can drive it.
const THEME = 'tabsh';
registerCustomCSSVariableTheme(THEME, {}, false);

// The sections of a patch by the path they are for (a rename's new path, a deleted file's
// old one). Plain text for now: no language is loaded.
export function sectionsOf(patch: string): Map<string, Section> {
  const out = new Map<string, Section>();
  for (const p of parsePatchFiles(patch)) {
    for (const f of p.files) out.set(f.name, { ...f, lang: 'text' });
  }
  return out;
}

// One file's diff, drawn when it nears the screen (a long list does not build hundreds
// of diff elements at once) and taken down with the list.
export function DiffBody(props: { section: Section }): JSX.Element {
  let drawn: FileDiff | undefined;
  const host = (<div class="change-diff" />) as HTMLDivElement;
  const draw = () => {
    drawn = new FileDiff({ theme: THEME, diffStyle: 'unified', disableFileHeader: true });
    drawn.render({ fileDiff: props.section, containerWrapper: host });
  };
  const watch = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      draw();
    },
    { rootMargin: '300px' },
  );
  watch.observe(host);
  onCleanup(() => {
    watch.disconnect();
    drawn?.cleanUp();
  });
  return host;
}
