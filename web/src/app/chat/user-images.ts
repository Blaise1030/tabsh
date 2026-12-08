// User messages append uploaded image paths after a blank line (withImages).
// Split those off for previews while the agent still sees the full text.

const IMAGE_PATH = /^(?:~|\/|\.\/|\.\.\/).+\.(?:png|jpe?g|gif|webp|svg|bmp|heic)$/i;

export function splitAttachedImages(text: string): { body: string; images: string[] } {
  const lines = text.split('\n');
  const images: string[] = [];
  while (lines.length) {
    const last = lines[lines.length - 1]!.trim();
    if (!last) {
      lines.pop();
      continue;
    }
    if (IMAGE_PATH.test(last)) {
      images.unshift(last);
      lines.pop();
      continue;
    }
    break;
  }
  while (lines.length && !lines[lines.length - 1]!.trim()) lines.pop();
  return { body: lines.join('\n'), images };
}

export type UserMessageRow = { kind: 'text'; text: string } | { kind: 'image'; path: string };

// Chat-list rows for a user send: the prompt bubble, then one row per image.
export function userMessageRows(text: string): UserMessageRow[] {
  const { body, images } = splitAttachedImages(text);
  const rows: UserMessageRow[] = [];
  if (body) rows.push({ kind: 'text', text: body });
  for (const path of images) rows.push({ kind: 'image', path });
  return rows;
}
