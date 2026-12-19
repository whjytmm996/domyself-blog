import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/posts',
    // 「技术博客」文件夹的更新日志映射为 /posts/tech/... 的干净 URL
    // v2.4.0 起保留中文等 Unicode 文字：以前中文文件名会被压成一个「-」（如 海外业务.md → /posts/-/）
    generateId: ({ entry }) =>
      entry
        .replace(/\.md$/, '')
        .replace(/^技术博客\//, 'tech/')
        .replace(/[^\p{L}\p{N}_/-]+/gu, '-')
        .replace(/-{2,}/g, '-')
        .replace(/^-+|-+$/g, ''),
  }),
  schema: z.object({
    title: z.string(),
    published: z.coerce.date(),
    description: z.string(),
    cover: z.string().default('/images/cover-framework.jpg'),
    category: z.string().default('生活随笔'),
    tags: z.array(z.string()).default([]),
    pinned: z.boolean().default(false),
    draft: z.boolean().default(false),
    // 更新日志专用字段（技术博客分类）
    changeType: z.enum(['功能更新', 'Bug 修复', '体验优化', '站点初始化']).default('功能更新'),
    version: z.string().default(''),
  }),
});

export const collections = { posts };