// Stands in for `shiki/engine/oniguruma` (see aliases.mjs).
export const createOnigurumaEngine = () => {
  throw new Error('the WebAssembly regex engine is not bundled');
};
