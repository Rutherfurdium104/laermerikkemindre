// @ts-check
import { defineConfig } from 'astro/config';
import rehypeSeksjoner from './src/lib/rehype-seksjoner.mjs';

// GitHub Pages: siden ligger på https://rutherfurdium104.github.io/laermerikkemindre/
export default defineConfig({
  site: 'https://rutherfurdium104.github.io',
  base: '/laermerikkemindre',
  trailingSlash: 'always',
  markdown: {
    rehypePlugins: [rehypeSeksjoner],
  },
});
