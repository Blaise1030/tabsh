// Stands in for `shiki/langs` (see aliases.mjs): the nine languages the diff view colours
// (F4.1), one lazy chunk each, not the library's catalog of every grammar. panel/lang.ts
// maps a file name to one of these names.
export const bundledLanguages = {
  css: () => import('@shikijs/langs/css'),
  go: () => import('@shikijs/langs/go'),
  javascript: () => import('@shikijs/langs/javascript'),
  json: () => import('@shikijs/langs/json'),
  python: () => import('@shikijs/langs/python'),
  rust: () => import('@shikijs/langs/rust'),
  tsx: () => import('@shikijs/langs/tsx'),
  typescript: () => import('@shikijs/langs/typescript'),
  yaml: () => import('@shikijs/langs/yaml'),
};
