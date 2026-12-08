// The language the diff view colours a file as, from its name: the nine languages the build
// carries a grammar for (src/vendor/stubs/langs.js), or 'text', which is one colour. The
// extension decides, in any case; a dotfile like `.ts` has none.

const BY_EXTENSION: Record<string, string> = {
  ts: 'typescript',
  tsx: 'tsx',
  js: 'javascript',
  json: 'json',
  css: 'css',
  py: 'python',
  go: 'go',
  rs: 'rust',
  yaml: 'yaml',
  yml: 'yaml',
};

export function langOf(path: string): string {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return 'text';
  const lang = BY_EXTENSION[name.slice(dot + 1).toLowerCase()];
  return lang ?? 'text';
}
