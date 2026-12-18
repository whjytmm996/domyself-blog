import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// 正式域名确定后替换此处的 site（影响 canonical / sitemap / RSS 绝对地址）
export default defineConfig({
  site: 'https://domyself-blog.pages.dev',
  integrations: [sitemap()],
});
