import type { APIRoute } from 'astro';
import { getPublishedPosts, sortByDateDesc, formatDate } from '../lib/posts';

// v2.9.4：站内搜索索引（构建期生成，纯文本 JSON）。
// 站点只有几十篇，整份索引几十 KB，换来中文「整词匹配」——不再出现 Pagefind 把长词拆成单字、搜不存在的词也硬凑结果的问题。
// 只收录已发布文章（含站点日志，和文章页一致）；草稿不进。
function plainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/[*`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const GET: APIRoute = async () => {
  const posts = sortByDateDesc(await getPublishedPosts());
  const docs = posts.map((p) => ({
    u: `/posts/${p.id}/`,
    t: p.data.title,
    d: p.data.description || '',
    c: p.data.category,
    g: p.data.tags || [],
    dt: formatDate(p.data.published),
    b: plainText(p.body || ''),
  }));
  return new Response(JSON.stringify(docs), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};