// A File tab's icon: a Hugeicons file glyph for its kind (file-kind.ts), in the tab's
// text color.

import type { JSX } from '@solidjs/web';
import { icons } from '../ui/icons.tsx';
import { fileKind } from './file-kind.ts';

const GLYPH = {
  text: icons.fileText,
  code: icons.fileCode,
  data: icons.fileBraces,
  image: icons.fileImage,
  file: icons.file,
} as const;

export function FileIcon(props: { path: string }): JSX.Element {
  return <>{GLYPH[fileKind(props.path)]()}</>;
}
