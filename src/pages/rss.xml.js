import rss from '@astrojs/rss';
import { render } from 'astro:content';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { getPublishedPosts, getFeedPosts, sortByDateDesc } from '../lib/posts';

// v2.9.4：主 RSS 只收录内容类文章，站点日志不进（日志只在 /logs/ 时间线看）
// - 严格按发布时间倒序（不再因为置顶把旧文排到最前）
// - 输出全文 content:encoded，正文里的站内相对链接补成绝对地址，阅读器里能直接点
export async function GET(context) {
  const site = context.site ?? 'https://domyself-blog.pages.dev';
  const origin = new URL(site).origin;
  const posts = sortByDateDesc(getFeedPosts(await getPublishedPosts()));
  const container = await AstroContainer.create();
  const items = [];
  for (const post of posts) {
    const { Content } = await render(post);
    const html = (await container.renderToString(Content)).replace(/(href|src)="\/(?!\/)/g, `$1="${origin}/`);
    items.push({
      title: post.data.title,
      pubDate: post.data.published,
      description: post.data.description,
      link: `/posts/${post.id}/`,
      categories: post.data.tags,
      content: html,
    });
  }
  return rss({
    title: 'DoMyself',
    description: '物物而不物于物，念念而不念于念。',
    site,
    customData: '<language>zh-CN</language>',
    items,
  });
}