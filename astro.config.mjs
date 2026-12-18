import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 部署前把 site 改成自己的域名（例如 https://example.com）
export default defineConfig({
  site: 'https://example.com',
  integrations: [sitemap()],
});