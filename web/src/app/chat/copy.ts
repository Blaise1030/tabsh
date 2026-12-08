// What Copy on an agent reply puts on the clipboard: the reply's own text,
// as markdown, its parts a blank line apart. Tools, plans and permissions
// are left out. Pure.

export function replyText(lines: { chunk: { type: string }; text: string }[]): string {
  return (
    lines
      .filter((line) => line.chunk.type === 'text_delta' && line.text.trim())
      // Blank lines off the ends, but not the first line's indent: it may be
      // an indented code block.
      .map((line) => line.text.replace(/^(\s*\n)+/, '').trimEnd())
      .join('\n\n')
  );
}
