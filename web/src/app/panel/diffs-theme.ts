// The diff view's colours: the library's CSS-variables theme, whose variables fall back to the
// app's own colour variables (styles/tokens.css). A colour is read when it is painted, so the
// diff follows the app between light and dark with nothing redrawn. Plain data, so a unit test
// can check it without the library.

export const THEME_NAME = 'tabsh';

// The theme's variable (without its `--diffs-` prefix) and the app variable it is.
export const DIFFS_VARIABLES: Record<string, string> = {
  foreground: 'var(--foreground)',
  background: 'var(--background)',
  'token-comment': 'var(--syntax-comment)',
  'token-keyword': 'var(--syntax-keyword)',
  'token-string': 'var(--syntax-string)',
  'token-string-expression': 'var(--syntax-string)',
  'token-constant': 'var(--syntax-constant)',
  'token-function': 'var(--syntax-function)',
  'token-parameter': 'var(--syntax-parameter)',
  'token-punctuation': 'var(--syntax-punctuation)',
  'token-link': 'var(--syntax-link)',
  'token-inserted': 'var(--syntax-inserted)',
  'token-deleted': 'var(--syntax-deleted)',
};
