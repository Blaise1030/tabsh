// The Pull request tab's diffs, drawn by @pierre/diffs. This module is the only importer
// of the library and is loaded when a card's changes first arrive (pr.tsx), never with the
// page: the library and its Shiki engine are large. The build swaps small stand-ins for its
// grammar and theme catalogs (src/vendor/aliases.mjs): nine languages, and a theme whose
// colours are the app's own variables (diffs-theme.ts).

import { FileDiff, type FileDiffMetadata, parsePatchFiles, registerCustomCSSVariableTheme } from '@pierre/diffs';
import type { JSX } from '@solidjs/web';
import { createEffect, createSignal, onCleanup } from 'solid-js';
import type { DiffLayout } from '../settings/schema.ts';
import { DIFFS_VARIABLES, THEME_NAME } from './diffs-theme.ts';
import { langOf } from './lang.ts';

export type Section = FileDiffMetadata;

// The theme's colours are CSS variables that fall back to the app's own, so the diff follows
// the app between light and dark with nothing redrawn.
registerCustomCSSVariableTheme(THEME_NAME, DIFFS_VARIABLES, false);

// The sections of a patch by the path they are for (a rename's new path, a deleted file's
// old one), each with the language its file name says (plain text for any other).
export function sectionsOf(patch: string): Map<string, Section> {
  const out = new Map<string, Section>();
  for (const p of parsePatchFiles(patch)) {
    for (const f of p.files) out.set(f.name, { ...f, lang: langOf(f.name) });
  }
  return out;
}

// One file's diff, drawn when it nears the screen (a long list does not build hundreds
// of diff elements at once) and taken down with the list. `diffStyle` is Stacked
// (`unified`) or Split; a change redraws the drawn diff in place, not a new one.
export function DiffBody(props: { section: Section; diffStyle: DiffLayout }): JSX.Element {
  let drawn: FileDiff | undefined;
  const host = (<div class="change-diff" />) as HTMLDivElement;
  const [near, setNear] = createSignal(false);
  const options = (diffStyle: DiffLayout) => ({ theme: THEME_NAME, diffStyle, disableFileHeader: true });
  createEffect(
    () => (near() ? { diffStyle: props.diffStyle, section: props.section } : null),
    (want) => {
      if (!want) return;
      if (!drawn) {
        drawn = new FileDiff(options(want.diffStyle));
        drawn.render({ fileDiff: want.section, containerWrapper: host });
      } else if (drawn.options.diffStyle !== want.diffStyle) {
        drawn.setOptions(options(want.diffStyle));
        drawn.rerender();
      }
    },
  );
  const watch = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      setNear(true);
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
