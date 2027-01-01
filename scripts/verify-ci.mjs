// CI 构建产物门禁：不依赖任何第三方包，node scripts/verify-ci.mjs
// 只校验「构建出来该有的东西」——页面、新文章、搜索索引、RSS、关键口径，任一失败退出码 1
import fs from 'node:fs';
import path from 'node:path';

const DIST = path.resolve('dist');
const fails = [];
const ok = [];
const check = (name, cond, detail = '') => (cond ? ok : fails).push(`${name}${detail ? ' | ' + detail : ''}`);

const read = (p) => fs.readFileSync(path.join(DIST, p), 'utf8');
const exists = (p) => fs.existsSync(path.join(DIST, p));

// 1. 基础页面
for (const p of ['index.html', '404.html', 'search/index.html', 'categories/index.html', 'archive/index.html', 'rss.xml', 'search-index.json', 'sitemap-index.xml']) {
  check(`page ${p}`, exists(p));
}

// 2. 本轮六篇文章 + 版本日志
const posts = [
  ['vos-ai-helper', 'VOS 小助手'],
  ['only-us-two-person-cinema', 'Only Us'],
  ['muse-wechat-ilink', 'Muse 接微信'],
  ['cs2-setup-helper', 'FeelSync'],
  ['skills-and-delegation', '技能包与派活'],
  ['zero-capital-side-hustles', '零本金副业实录'],
];
for (const [slug, kw] of posts) {
  const p = `posts/${slug}/index.html`;
  const has = exists(p);
  const html = has ? read(p) : '';
  check(`article ${slug}`, has && html.includes(kw), has ? (html.includes(kw) ? 'kw ok' : 'kw missing') : 'missing page');
  check(`article ${slug} has toc + words`, has && /toc/i.test(html) && /字/.test(html) && /分钟/.test(html));
}
check('changelog v2-9-9', exists('posts/changelog/v2-9-9-six-posts-and-fixes/index.html'));

// 3. 搜索索引包含六篇
let idx = [];
try { idx = JSON.parse(read('search-index.json')); } catch {}
for (const [, kw] of posts) {
  check(`search-index has "${kw}"`, idx.some((d) => (d.t + ' ' + d.d + ' ' + d.b).includes(kw)));
}
check('search-index count >= 40', idx.length >= 40, `count=${idx.length}`);

// 4. 搜索页：0 条口径 + 独立推荐块
const searchHtml = read('search/index.html');
check('search page: 0-result copy', searchHtml.includes('找到 0 篇') || /sp-rec/.test(searchHtml));
check('search page: separate recommend block', /id="sp-rec"/.test(searchHtml) && /推荐阅读/.test(searchHtml));

// 5. 首页口径：文章数 / 日志数分开，不混报；无 explore 区块
const home = read('index.html');
check('home hero: 篇文章 + 篇站点日志', /<b>\d+<\/b>\s*篇文章/.test(home) && /<b>\d+<\/b>\s*篇站点日志/.test(home));
check('home: no 含 N 条日志糊弄', !/含\s*\d+\s*条日志/.test(home));
check('home: explore removed', !/class="explore-panel"/.test(home));
check('home: single category set', (home.match(/class="tax-cats"/g) || []).length === 1 && !/class="start-grid"/.test(home));
const taxBlock = home.match(/<div class="tax-cats">[\s\S]*?<\/div>/)?.[0] || '';
check('home: 技术笔记 not empty', /<span>技术笔记<\/span>\s*<em>[1-9]\d*<\/em>/.test(taxBlock));

// 6. 文章页：上下篇不混日志 + 单独日志链接
const vos = read('posts/vos-ai-helper/index.html');
const nav = vos.match(/<nav class="post-nav"[\s\S]*?<\/nav>/)?.[0] || '';
check('post-nav only articles', nav.length > 0 && !nav.includes('/posts/changelog/'));
check('post-nav log link exists', /post-nav-loglink/.test(vos) && vos.includes('/changelog/'));

// 7. 页脚：口径对齐 + 年份自动
check('footer: split stats', /篇文章/.test(home) && /篇站点日志/.test(home) && /footer-site/.test(home));
check('footer: copy-year script', /id="copy-year"/.test(home) && /getFullYear\(\)/.test(home));

// 8. 浅色主题加底
const cssFiles = fs.readdirSync(path.join(DIST, '_astro')).filter((f) => f.endsWith('.css'));
const css = cssFiles.map((f) => fs.readFileSync(path.join(DIST, '_astro', f), 'utf8')).join('\n');
check('css built', css.length > 50000, `${cssFiles.length} file(s) ${css.length}B`);
check('light theme base rules', css.includes('--muted:#5c584e') || /data-theme=.light.[^}]*--muted/.test(css));

// 9. RSS 包含新文章
let rss = '';
try { rss = read('rss.xml'); } catch {}
for (const [, kw] of posts.slice(0, 4)) check(`rss has "${kw}"`, rss.includes(kw));

console.log(`\n== build gate: ${ok.length} passed, ${fails.length} failed ==`);
if (fails.length) {
  for (const f of fails) console.log('FAIL | ' + f);
  process.exit(1);
}
for (const o of ok) console.log('ok   | ' + o);
