import rss from '@astrojs/rss';
import { getPublishedPosts, getFeedPosts } from '../lib/posts';

// v2.9.3：主 RSS 只收录内容类文章，站点日志不进（日志只在 /tech/ 时间线看）
export async function GET(context) {
  const posts = getFeedPosts(await getPublishedPosts());
  return rss({
    title: 'DoMyself',
    description: '物物而不物于物，念念而不念于念。',
    site: context.site,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.published,
      description: post.data.description,
      link: `/posts/${post.id}/`,
    })),
  });
}