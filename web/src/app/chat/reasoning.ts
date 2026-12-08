// What the agent thought in each turn, for the Reasoning element. The
// transcript's lines leave thinking out (thread.ts); this folds it from the
// chunks, one at a time. Turn n starts at the n-th user message; turn 0 is
// before any. A step returns a new list when it changes and the same list
// when it doesn't, so a text delta costs nothing here.
export function stepThoughts(thoughts: string[], chunk: { type: string; text?: string }): string[] {
  if (chunk.type === 'user_text') return thoughts.concat('');
  if (chunk.type !== 'thought_delta' || !chunk.text) return thoughts;
  const next = thoughts.slice();
  next[next.length - 1] += chunk.text;
  return next;
}
