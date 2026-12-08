import solid from '@astrojs/solid-js';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { DIFFS_ALIASES, diffsStubs } from './src/vendor/aliases.mjs';

export default defineConfig({
  output: 'static',
  // The dev toolbar sits over the page's bottom edge; it is not part of the site.
  devToolbar: { enabled: false },
  integrations: [solid()],
  vite: {
    plugins: [tailwindcss(), diffsStubs()],
    // The diff view's library, without its grammar and theme catalogs (src/vendor/aliases.mjs).
    resolve: { alias: DIFFS_ALIASES },
    // `npm run build:dev` (`astro build --devOutput`) keeps names, so Solid's
    // dev diagnostics name the component they are about.
    build: process.env.NODE_ENV === 'development' ? { minify: false } : {},
    // /app/ is built from the daemon's own page in ../src.
    server: { fs: { allow: ['..'] } },
    // remark-* packages re-export default via `export {default} from`, which
    // browsers reject as native ESM. Prebundle so Vite flattens the export.
    optimizeDeps: {
      include: ['remark-gfm', 'remark-parse', 'unified', 'unist-util-visit'],
    },
  },
});
