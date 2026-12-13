// Astro builds the pages; build.mjs then packs them, with styles/ and public/, into the Worker
// (dist/worker.mjs). The existing templates render inside Astro as they are, so a page can move
// to .astro or take a React component (src/components/ui, shadcn style) one piece at a time.
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  outDir: 'dist/site',
  publicDir: 'astro-public', // public/ is served by build.mjs, not copied by Astro
  output: 'static',
  compressHTML: false,
  build: { format: 'file', assets: '_astro', inlineStylesheets: 'never' },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  devToolbar: { enabled: false },
});
