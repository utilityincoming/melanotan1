import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://melanotan1.com',
  output: 'static',
  trailingSlash: 'always',
  integrations: [mdx()],
  // The CSP allows no inline styles and no data: fonts, so everything ships as a file.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
