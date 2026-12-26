import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORY_LIST, isLogCategory } from './taxonomy';

export type Post = CollectionEntry<'posts'>;

/** 已发布文章，置顶优先，其余按日期倒序 */
export async function getPublishedPosts(): Promise<Post[]> {
  // v2.9.3：本地后台「一键预览」（PREVIEW_DRAFTS=1 的构建）会把草稿也编出来，正式构建/部署不设这个变量
  const posts = await getCollection('posts', (p) => !p.data.draft || process.env.PREVIEW_DRAFTS === '1');
  return posts.sort((a, b) => {
    if (a.data.pinned !== b.data.pinned) return a.data.pinned ? -1 : 1;
    return b.data.published.valueOf() - a.data.published.valueOf();
  });
}

/** 粗略阅读时长：中文按 400 字/分钟，英文按 200 词/分钟 */
export function readingTime(body: string | undefined): number {
  const text = body ?? '';
  const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const words = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length;
  return Math.max(1, Math.round(cjk / 400 + words / 200));
}

/** 总字数：中文字符 + 英文/数字词 */
export function wordCount(body: string | undefined): number {
  const text = body ?? '';
  const cjk = (text.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const words = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length;
  return cjk + words;
}

/** 相关文章：共享标签每个 +2 分，同分类 +1 分，按得分与发布时间排序 */
export function getRelatedPosts(current: Post, all: Post[], limit = 3): Post[] {
  const tags = new Set(current.data.tags);
  return all
    .filter((p) => p.id !== current.id)
    .map((p) => {
      const shared = p.data.tags.filter((t) => tags.has(t)).length;
      const score = shared * 2 + (p.data.category === current.data.category ? 1 : 0);
      return { post: p, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.post.data.published.valueOf() - a.post.data.published.valueOf())
    .slice(0, limit)
    .map((s) => s.post);
}

export function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function tagHref(tag: string): string {
  return `/tags/${encodeURIComponent(tag)}/`;
}

export function categoryHref(category: string): string {
  return `/categories/${encodeURIComponent(category)}/`;
}

export function countBy(posts: Post[], pick: (p: Post) => string[]): { name: string; count: number }[] {
  const map = new Map<string, number>();
  for (const post of posts) {
    for (const name of pick(post)) {
      map.set(name, (map.get(name) ?? 0) + 1);
    }
  }
  return [...map.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/**
 * 全站内容统计（唯一口径，首页 Hero / 页脚 / 归档共用）：
 * - 文章数 = 已发布文章（含站点日志）
 * - 分类数 = taxonomy.json 里定义的分类数（含暂未开写的分类）
 * - 总字数 = 各篇 wordCount 之和（与文章页、列表页单篇字数同一算法）
 * - 最后更新 = 最新一篇文章的发布日期（按时间取最大，不受置顶影响）
 */
export interface SiteStats {
  postCount: number;
  categoryCount: number;
  tagCount: number;
  totalWords: number;
  lastUpdated: Date | null;
}

export function getSiteStats(posts: Post[]): SiteStats {
  const last = posts.length ? posts.reduce((a, b) => (a.data.published > b.data.published ? a : b)) : null;
  return {
    postCount: posts.length,
    categoryCount: CATEGORY_LIST.length,
    tagCount: countBy(posts, (p) => p.data.tags).length,
    totalWords: posts.reduce((sum, p) => sum + wordCount(p.body), 0),
    lastUpdated: last ? last.data.published : null,
  };
}

/** 主内容文章（排除站点日志）：首页主列表、主 RSS、命令面板最近文章共用 */
export function getFeedPosts(posts: Post[]): Post[] {
  return posts.filter((p) => !isLogCategory(p.data.category));
}

/** 分类导览数据：按 taxonomy.json 顺序，带描述与篇数（与首页/分类页/侧栏同源） */
export interface CategoryStat {
  name: string;
  desc: string;
  count: number;
  log: boolean;
}

export function getCategoryStats(posts: Post[]): CategoryStat[] {
  const counts = new Map(countBy(posts, (p) => [p.data.category]).map((c) => [c.name, c.count]));
  return CATEGORY_LIST.map((c) => ({
    name: c.name,
    desc: c.desc,
    count: counts.get(c.name) ?? 0,
    log: Boolean(c.log),
  }));
}

/** 按发布时间倒序（不看置顶），首页「最新文章」用 */
export function sortByDateDesc(posts: Post[]): Post[] {
  return [...posts].sort((a, b) => b.data.published.valueOf() - a.data.published.valueOf());
}