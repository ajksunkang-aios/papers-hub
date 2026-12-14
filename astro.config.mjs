// @ts-check
import { defineConfig } from 'astro/config';

// Python refreshes public/data. Astro prerenders the library and proceedings
// and emits smaller search and area indexes alongside the original snapshots.
export default defineConfig({
  site: 'https://ajksunkang-aios.github.io',
  // Relative links must also work under the GitHub Pages project path.
  build: { format: 'file', assetsPrefix: '.' },
  publicDir: './public',
});
