// What Copy on an agent reply puts on the clipboard: the reply's own text,
// as markdown, its parts a blank line apart. Tools, plans and permissions
// are left out. Pure.

export function replyText(lines: { chunk: { type: string }; text: string }[]): string {
  return lines
    .filter((line) => line.chunk.type === 'text_delta' && line.text.trim())
    .map((line) => line.text.trim())
    .join('\n\n');
}
