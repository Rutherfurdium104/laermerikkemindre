// @ts-check
import { defineConfig } from 'astro/config';

// GitHub Pages: siden ligger på https://rutherfurdium104.github.io/laermerikkemindre/
export default defineConfig({
  site: 'https://rutherfurdium104.github.io',
  base: '/laermerikkemindre',
  trailingSlash: 'always',
});
