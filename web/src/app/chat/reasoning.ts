// What the agent thought in each turn, for the Reasoning element. The
// transcript's lines leave thinking out (thread.ts); this reads it from the
// chunks. Turn n starts at the n-th user message; turn 0 is before any.
export function turnThoughts(chunks: { type: string; text?: string }[]): string[] {
  const turns = [''];
  for (const chunk of chunks) {
    if (chunk.type === 'user_text') turns.push('');
    else if (chunk.type === 'thought_delta') turns[turns.length - 1] += chunk.text ?? '';
  }
  return turns;
}
