#!/usr/bin/env node
// DoMyself 本地后台：仅监听 127.0.0.1，零外部依赖（Node 内置模块）
// 用法：pnpm admin  →  http://127.0.0.1:4319（可用环境变量 ADMIN_PORT 改端口）
import http from 'node:http';
import fs from 'node:fs/promises';
import { existsSync, createReadStream } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const POSTS_DIR = path.join(ROOT, 'src', 'content', 'posts');
const IMAGES_DIR = path.join(ROOT, 'public', 'images');
const VIDEOS_DIR = path.join(ROOT, 'public', 'videos');
const SITE_JSON = path.join(ROOT, 'src', 'data', 'site.json');
const TAXONOMY_JSON = path.join(ROOT, 'src', 'data', 'taxonomy.json');
const UI_HTML = path.join(ROOT, 'scripts', 'admin-ui.html');
const PORT = Number(process.env.ADMIN_PORT || 4319);
const HOST = '127.0.0.1';

// 分类 / 更新类型 / 话题标签池（v2.4.0）：统一放 src/data/taxonomy.json，后台读写它
const DEFAULT_TAXONOMY = {
  categories: [
    { name: '技术笔记', desc: '运维、开发、排障的实操笔记。' },
    { name: '项目作品', desc: '自己做的小工具和作品。' },
    { name: '通信出海', desc: '国际语音、国际短信出海的一线记录与复盘。' },
    { name: '生活随笔', desc: '日常、情绪、路上的零碎。' },
    { name: '站点日志', desc: '这座小站每次改版与修复的记录，会出现在 /tech/ 时间线里。', log: true },
  ],
  changeTypes: ['功能更新', 'Bug 修复', '体验优化', '站点初始化'],
  tagGroups: [
    { name: '站点模块', tags: ['站点搭建', '首页', '后台', '文章页', '留言板', '评论', '作品集', '头像', '目录', '截图', '全站'] },
    { name: '视觉与动效', tags: ['视觉', '动效', '开场', '背景', '互动', '主题', '浅色', '星夜', '动态壁纸'] },
    { name: '技术栈', tags: ['前端', '后端', '运维', 'Astro', 'Cloudflare', 'GitHub', '工具', '开源'] },
    { name: '工作与生活', tags: ['工作', '通信出海', '出海', '随笔', '生活'] },
  ],
  customTags: [],
};

function normalizeTaxonomy(raw) {
  const t = raw && typeof raw === 'object' ? raw : {};
  const out = {
    categories: Array.isArray(t.categories) && t.categories.length ? t.categories : DEFAULT_TAXONOMY.categories,
    changeTypes: Array.isArray(t.changeTypes) && t.changeTypes.length ? t.changeTypes : DEFAULT_TAXONOMY.changeTypes,
    tagGroups: Array.isArray(t.tagGroups) ? t.tagGroups : DEFAULT_TAXONOMY.tagGroups,
    customTags: Array.isArray(t.customTags) ? t.customTags : [],
    // v2.9.3（P1-7/P1-8）：以下字段由 taxonomy.json 维护，读写时必须原样保留
    trialTags: Array.isArray(t.trialTags) ? t.trialTags.map((x) => String(x).trim()).filter(Boolean) : [],
    maxTagsPerPost: Number.isInteger(t.maxTagsPerPost) && t.maxTagsPerPost > 0 ? t.maxTagsPerPost : 3,
    tagAliases: t.tagAliases && typeof t.tagAliases === 'object' && !Array.isArray(t.tagAliases) ? t.tagAliases : {},
    templates: t.templates && typeof t.templates === 'object' && !Array.isArray(t.templates) ? t.templates : {},
    defaultTags: t.defaultTags && typeof t.defaultTags === 'object' && !Array.isArray(t.defaultTags) ? t.defaultTags : {},
  };
  out.categories = out.categories
    .map((c) => ({
      name: String(c?.name || '').trim(),
      desc: String(c?.desc || '').trim(),
      ...(Array.isArray(c?.defaultTags) ? { defaultTags: c.defaultTags.map(String).filter(Boolean) } : {}),
      ...(c?.cover ? { cover: String(c.cover).trim() } : {}),
      ...(c?.log ? { log: true } : {}),
    }))
    .filter((c) => c.name);
  out.tagGroups = out.tagGroups
    .map((g) => ({ name: String(g?.name || '').trim() || '其他', tags: Array.isArray(g?.tags) ? g.tags.map((x) => String(x).trim()).filter(Boolean) : [] }))
    .filter((g) => g.tags.length);
  out.customTags = [...new Set(out.customTags.map((x) => String(x).trim()).filter(Boolean))];
  return out;
}

async function readTaxonomy() {
  try {
    return normalizeTaxonomy(JSON.parse(await fs.readFile(TAXONOMY_JSON, 'utf8')));
  } catch {
    return normalizeTaxonomy(DEFAULT_TAXONOMY);
  }
}

async function writeTaxonomy(t) {
  await fs.mkdir(path.dirname(TAXONOMY_JSON), { recursive: true });
  await fs.writeFile(TAXONOMY_JSON, JSON.stringify(normalizeTaxonomy(t), null, 2) + '\n', 'utf8');
}

function isLogCategory(tax, category) {
  if (category === '站点日志' || category === '更新日志' || category === '技术博客') return true;
  const c = tax.categories.find((x) => x.name === category);
  return !!(c && c.log);
}

// 标题 → 文件名片段：保留中文/字母/数字，其余压成短横线
function slugifyTitle(title) {
  const s = String(title || '')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  return s.slice(0, 48).replace(/-+$/g, '');
}

function slugToUrl(slug) {
  const id = String(slug)
    .replace(/\.md$/, '')
    .replace(/^(站点日志|更新日志|技术博客)\//, 'tech/')
    .replace(/[^\p{L}\p{N}_/-]+/gu, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^\/+|\/+$/g, '');
  return `/posts/${id}/`;
}

// 自动生成不重名的文件名（站点日志 → 站点日志/v2-4-0；其他类型 → 标题当文件名）
async function buildAutoSlug(data) {
  const tax = await readTaxonomy();
  const category = String(data.category || '').trim();
  let base;
  if (isLogCategory(tax, category)) {
    const vRaw = String(data.version || '').trim();
    const v = vRaw.replace(/^v/i, '').replace(/[.\s]+/g, '-').replace(/[^0-9A-Za-z-]/g, '').replace(/^-+|-+$/g, '');
    const seg = v ? `v${v}` : slugifyTitle(data.title);
    if (!seg) throw new Error('站点日志要先填标题或版本号，才能自动生成文件名');
    base = `站点日志/${seg}`;
  } else {
    base = slugifyTitle(data.title);
    if (!base) throw new Error('先填标题才能自动生成文件名');
  }
  let slug = base;
  let n = 1;
  while (safePostPath(slug) && existsSync(safePostPath(slug))) {
    n++;
    if (n > 99) throw new Error('同名文件太多了，换一个标题或版本号');
    slug = `${base}-${n}`;
  }
  if (!safePostPath(slug)) throw new Error('生成的路径不合法，请展开高级自己填一个');
  return slug;
}

const SLUG_SEG_RE = /^[\p{L}\p{N}][\p{L}\p{N}\-_ ]{0,60}$/u;
const IMG_NAME_RE = /^[a-z0-9][a-z0-9._-]{0,80}$/i;
const SITE_KEYS = ['name', 'owner', 'sign', 'bio', 'avatar', 'telegram', 'wechat', 'email', 'github', 'startDate', 'nextStopName', 'nextStopDate', 'version', 'announcement', 'status', 'heroVideo', 'heroVideoMobile', 'heroVideoLight', 'heroPoster', 'fxMode'];
const VIDEO_KEYS = ['heroVideo', 'heroVideoMobile', 'heroVideoLight'];
const VIDEO_PATH_RE = /^\/videos\/[A-Za-z0-9][A-Za-z0-9._-]{0,70}\.(mp4|webm)$/i;
const VIDEO_MAX_BYTES = 24 * 1024 * 1024; // Cloudflare Pages 单文件上限 25MiB，留一点余量

// 接收原始二进制请求体并落盘（给视频上传用）
function receiveFile(req, destPath, limit) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let over = false;
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        over = true;
        reject(new Error(`文件超过 ${Math.round(limit / 1024 / 1024)}MB`));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', async () => {
      if (over) return;
      try {
        await fs.mkdir(path.dirname(destPath), { recursive: true });
        await fs.writeFile(destPath, Buffer.concat(chunks));
        resolve({ size });
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function safePostPath(slug) {
  if (typeof slug !== 'string' || !slug || slug.length > 160) return null;
  const clean = slug.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  const parts = clean.split('/');
  if (!parts.length || parts.length > 3) return null;
  if (!parts.every((p) => SLUG_SEG_RE.test(p))) return null;
  const full = path.resolve(POSTS_DIR, ...parts) + '.md';
  if (!full.startsWith(path.resolve(POSTS_DIR) + path.sep)) return null;
  return full;
}

function splitFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { fm: {}, body: raw };
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  return { fm, body: m[2] };
}

function yamlStr(v, quote = true) {
  const s = String(v ?? '').replace(/\r?\n/g, ' ').trim();
  // 简单场景：含特殊字符或需要保真时用双引号
  if (quote) return JSON.stringify(s);
  return s;
}

function parsePostMeta(slug, raw) {
  const { fm } = splitFrontmatter(raw);
  return {
    slug,
    title: fm.title ? fm.title.replace(/^["']|["']$/g, '') : slug,
    published: fm.published || '',
    draft: fm.draft === 'true',
    updatedAt: raw.length,
  };
}

function buildPostFile(data, tax) {
  const rawTags = Array.isArray(data.tags)
    ? data.tags.map((t) => String(t).trim()).filter(Boolean)
    : String(data.tags || '').split(/[,，]/).map((t) => t.trim()).filter(Boolean);
  const maxTags = (tax && tax.maxTagsPerPost) || 3;
  const tags = [...new Set(rawTags.map((t) => t.replace(/^["'[\]]+|["'[\]]+$/g, '').trim()).filter((t) => t && !/[\[\]]/.test(t)))];
  if (tags.length > maxTags) throw new Error(`标签最多 ${maxTags} 个（现在 ${tags.length} 个），先点掉几个`);
  const title = String(data.title || '').trim();
  const body = String(data.body || '').replace(/\r\n/g, '\n');
  if (!title) throw new Error('标题不能为空');
  if (!body.trim()) throw new Error('正文不能为空');
  let description = String(data.description || '').trim();
  if (!description) description = autoSummary(body);
  if (!description) throw new Error('正文太短，提取不了摘要，补一句摘要或多写两段');
  const category = String(data.category || '').trim() || '生活随笔';
  if (tax && tax.categories.length && !tax.categories.some((c) => c.name === category)) {
    throw new Error(`分类「${category}」不在五类体系里：${tax.categories.map((c) => c.name).join(' / ')}`);
  }
  const isLog = (tax && isLogCategory(tax, category)) || category === '站点日志';
  const changeType = isLog ? (String(data.changeType || '').trim() || '功能更新') : '';
  if (isLog && tax && !tax.changeTypes.includes(changeType)) {
    throw new Error('更新类型只能是：' + tax.changeTypes.join(' / '));
  }
  const published = String(data.published || '').trim() || new Date().toISOString();
  const cover = String(data.cover || '').trim() || pickDefaultCover(tax, category);
  const lines = ['---'];
  lines.push(`title: ${yamlStr(title)}`);
  lines.push(`published: ${published.includes('T') ? published : `${published}T09:00:00+08:00`}`);
  lines.push(`description: ${yamlStr(description)}`);
  lines.push(`cover: ${yamlStr(cover)}`);
  lines.push(`category: ${yamlStr(category)}`);
  lines.push(`tags: [${tags.map((t) => yamlStr(t)).join(', ')}]`);
  lines.push(`pinned: ${data.pinned ? 'true' : 'false'}`);
  lines.push(`draft: ${data.draft ? 'true' : 'false'}`);
  if (changeType) lines.push(`changeType: ${yamlStr(changeType, false)}`);
  const version = String(data.version || '').trim();
  if (version) lines.push(`version: ${yamlStr(version)}`);
  lines.push('---');
  lines.push('');
  lines.push(body.replace(/^\n+/, ''));
  lines.push('');
  return lines.join('\n');
}

// ===== v2.9.3（P1-8/P1-9）：本机规则版「智能补齐」与发布前检查（不接外部模型，全部离线算） =====

/** Markdown → 纯文本 */
function stripMd(text) {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s{0,3}[-*+]\s+/gm, '')
    .replace(/^\s{0,3}\d+\.\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 摘要缺省值：正文第一段，截到句末（最多 max 字） */
/** 正文里第一段「真正的」正文（跳过标题行 / 图片行 / 表格行 / 代码块），模板骨架不算 */
function firstContentPlain(body) {
  const blocks = String(body || '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  for (const b of blocks) {
    if (/^#{1,6}\s/.test(b) || /^!\[/.test(b) || /^\|/.test(b) || /^```/.test(b)) continue;
    const plain = stripMd(b);
    if (plain) return plain;
  }
  return stripMd(body);
}

function autoSummary(body, max = 90) {
  const plain = firstContentPlain(body);
  if (!plain) return '';
  const firstPara = plain.split(/(?<=[。！？!?])\s*/)[0] || plain;
  const s = firstPara.trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const lastStop = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('！'), cut.lastIndexOf('？'), cut.lastIndexOf('，'), cut.lastIndexOf(','));
  return (lastStop >= 30 ? cut.slice(0, lastStop) : cut) + '…';
}

/** 分类默认封面（taxonomy.json 的 categories[].cover），都没有就用 site 默认图 */
function pickDefaultCover(tax, category) {
  const c = tax && tax.categories.find((x) => x.name === category);
  return (c && c.cover) || '/images/cover-framework.jpg';
}

/** 标签建议规则：只从白名单池里挑，按关键词命中打分（不会造新标签） */
const TAG_RULES = [
  ['运维', ['运维', 'VOS', 'Linux', '服务器', 'SIP', '排障', '报错', 'CDN', '部署', '接通率', '线路']],
  ['前端', ['前端', 'CSS', '页面', '组件', '样式', 'Astro', 'TypeScript', 'JavaScript', '交互', '布局']],
  ['后端', ['后端', 'API', '接口', '数据库', 'D1', 'Node', '服务端']],
  ['开源', ['开源', '仓库', 'repo', 'Release', 'GitHub']],
  ['GitHub', ['GitHub', '仓库', 'Release', 'Star']],
  ['工具', ['工具', '脚本', '一键', '小工具', '快捷']],
  ['视觉', ['视觉', '配色', '封面', '壁纸', '字体', '动效', '主题', '浅色', '背景', '动画', '版式', '排版', '界面']],
  ['通信出海', ['出海', '国际短信', '国际语音', '外呼', '短信', '海外', '合规', '线路']],
  ['随笔', ['随笔', '日常', '生活', '开心', '周末', '女朋友', '宝宝', '心情']],
  ['搜索', ['搜索', 'Pagefind', '搜不到', '命令面板']],
  ['Astro', ['Astro']],
  ['Cloudflare', ['Cloudflare', 'Pages', 'Workers', 'Wrangler']],
];

function suggestTags(title, body, category, tax) {
  const pool = new Set([...(tax.tagGroups || []).flatMap((g) => g.tags), ...(tax.customTags || [])]);
  const text = `${title}\n${body}`;
  const scored = [];
  for (const [tag, kws] of TAG_RULES) {
    if (!pool.has(tag)) continue;
    let score = 0;
    for (const k of kws) score += Math.max(0, text.split(k).length - 1);
    if (score > 0) scored.push([tag, score]);
  }
  scored.sort((a, b) => b[1] - a[1]);
  const cat = (tax.categories || []).find((c) => c.name === category);
  const out = [];
  for (const t of (cat && cat.defaultTags) || []) if (pool.has(t) && !out.includes(t)) out.push(t);
  for (const [t] of scored) if (!out.includes(t)) out.push(t);
  return out.slice(0, (tax && tax.maxTagsPerPost) || 3);
}

/** 标题备选（规则版）：拿正文小标题 / 主题词 / 首句拼，按分类补一个「收益后缀」 */
function suggestTitles(title, body, category, tax) {
  const pool = [...(tax.tagGroups || []).flatMap((g) => g.tags)];
  const suffix = {
    技术笔记: '：从踩坑到跑通',
    项目作品: '：做完、用上、再回头改',
    通信出海: '：一线记录与复盘',
    生活随笔: '：记一件想记住的小事',
    站点日志: '：改了什么，好用在哪',
  }[category] || '：这件事我是这么做的';
  const h2 = (String(body).match(/^##\s+(.+)$/m) || [])[1];
  const generic = /^(问题|场景|排查过程|结论|做法|背景|正文|步骤|结果|原因|方案|小标题|场景\s*\/\s*问题|结论\s*\/\s*做法)/;
  const plain = firstContentPlain(body);
  const firstSentence = (plain.split(/[。！？!?\n]/).map((s) => s.trim()).find((s) => s.length >= 8) || '');
  const hit = pool.find((t) => `${title}\n${body}`.includes(t));
  const cand = [];
  const push = (t) => { const s = String(t || '').trim(); if (s && s !== title && !cand.includes(s) && s.length <= 34) cand.push(s); };
  const cleanH2 = h2 ? String(h2).replace(/^#+|[*`]/g, '').trim() : '';
  if (cleanH2.length >= 3 && !generic.test(cleanH2)) push(cleanH2 + suffix);
  if (hit) push(hit + suffix);
  if (firstSentence) {
    const short = firstSentence.replace(/[，,、].*$/, '').slice(0, 20);
    if (short.length >= 4) push(short + suffix);
  }
  return cand.slice(0, 3);
}

/** 封面候选：按分类前缀从 public/images/covers 里挑，再加上分类默认图 */
async function listCoverCandidates(category, tax) {
  const def = pickDefaultCover(tax, category);
  const out = [{ url: def, name: '分类默认图' }];
  const dir = path.join(IMAGES_DIR, 'covers');
  const prefix = { 项目作品: /^(project-|dibao|only-us)/, 通信出海: /^work-/, 生活随笔: /^(life-|mianyang)/, 站点日志: /^v\d/, 技术笔记: /^(tech-|note-)/ }[category];
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    let names = entries.filter((e) => e.isFile() && /\.(jpe?g|png|webp)$/i.test(e.name)).map((e) => e.name);
    if (prefix) names = names.filter((n) => prefix.test(n));
    names.sort().reverse();
    for (const n of names.slice(0, 5)) {
      const u = `/images/covers/${n}`;
      if (u !== def && !out.some((x) => x.url === u)) out.push({ url: u, name: n.replace(/\.[a-z]+$/i, '') });
    }
  } catch {}
  return out.slice(0, 6);
}

/** 发布前检查（P1-8 改法 C）：返回 warnings 字符串数组，可强制忽略 */
function collectPostWarnings(data, tax) {
  const warnings = [];
  const title = String(data.title || '').trim();
  const body = String(data.body || '');
  const desc = String(data.description || '').trim();
  const tags = Array.isArray(data.tags) ? data.tags : [];
  const category = String(data.category || '').trim();
  const isLog = tax && isLogCategory(tax, category);
  if (/(19|20)\d{2}\s*[-年./]\s*\d{1,2}\s*[-月./]\s*\d{1,2}|\d{1,2}\s*月\s*\d{1,2}\s*[日号]/.test(title)) {
    warnings.push('标题里带日期了：时间线会自动显示日期，标题建议写「这件事本身」，别用日期当标题');
  }
  const plain = stripMd(body);
  if (!desc) {
    warnings.push('摘要空着：发布时会自动取正文第一段，建议补一句「读者看完能得到什么」');
  } else if (isLog && !/改|修|加|补|换|上线|新增|修复|优化|好|快|顺/.test(desc)) {
    warnings.push('站点日志摘要第一句最好直接说「用户能感知到什么变化」');
  }
  if (category === '生活随笔' && desc && !/[0-9一二三四五六七八九十]+\s*月|\d+\s*[日号]|今天|昨天|周末|四川|绵阳|家|公司|路上/.test(desc)) {
    warnings.push('生活随笔摘要最好补上时间、地点或事件关键词（方便以后自己和搜索找得到）');
  }
  if (tags.length === 0) warnings.push('还没选标签：白名单里点 1–3 个主题词就行（站点日志可以不打）');
  const whitelist = tax ? [...(tax.tagGroups || []).flatMap((g) => g.tags), ...(tax.customTags || [])] : [];
  const bad = tags.filter((t) => whitelist.length && !whitelist.includes(t));
  if (bad.length) warnings.push(`标签不在白名单里：${bad.join('、')}（后台只会点选白名单标签）`);
  if (tax && tags.length > (tax.maxTagsPerPost || 3)) warnings.push(`标签超过 ${tax.maxTagsPerPost || 3} 个了`);
  const words = (plain.match(/[\u4e00-\u9fff]/g) || []).length + (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  if (words < 80) warnings.push(`正文才 ${words} 字，和标题的承诺可能不太匹配，建议再写两句`);
  if (category === '生活随笔' && !tags.includes('随笔')) warnings.push('生活随笔记得打上「随笔」标签（默认会带）');
  return warnings;
}

function readBody(req, limit = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function json(res, code, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

async function listPosts() {
  await fs.mkdir(POSTS_DIR, { recursive: true });
  const files = [];
  async function walk(dir, prefix) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.name.startsWith('.')) continue;
      const rel = prefix ? `${prefix}/${ent.name}` : ent.name;
      if (ent.isDirectory()) {
        await walk(path.join(dir, ent.name), rel);
      } else if (ent.name.endsWith('.md')) {
        files.push({ file: path.join(dir, ent.name), rel });
      }
    }
  }
  await walk(POSTS_DIR, '');
  const out = [];
  for (const { file, rel } of files) {
    const f = path.basename(file);
    const raw = await fs.readFile(file, 'utf8');
    const { fm, body } = splitFrontmatter(raw);
    const slug = rel.replace(/\.md$/, '').split(path.sep).join('/');
    const meta = parsePostMeta(slug, raw);
    out.push({
      ...meta,
      description: (fm.description || '').replace(/^["']|["']$/g, ''),
      category: (fm.category || '生活随笔').replace(/^["']|["']$/g, ''),
      cover: (fm.cover || '').replace(/^["']|["']$/g, ''),
      pinned: fm.pinned === 'true',
      changeType: (fm.changeType || '').replace(/^["']|["']$/g, ''),
      version: (fm.version || '').replace(/^["']|["']$/g, ''),
      tags: (fm.tags || '').replace(/^\[|\]$/g, '').split(',').map((t) => t.trim().replace(/^["']|["']$/g, '')).filter(Boolean),
      body,
    });
  }
  out.sort((a, b) => String(b.published).localeCompare(String(a.published)));
  return out;
}

function run(cmd, args, timeoutMs = 240000, extraEnv = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    let out = '';
    const child = spawn(cmd, args, { cwd: ROOT, shell: true, env: { ...process.env, FORCE_COLOR: '0', ...extraEnv } });
    const timer = setTimeout(() => {
      out += '\n[超时] 命令执行超过时限，已终止。\n';
      child.kill();
    }, timeoutMs);
    child.stdout.on('data', (d) => (out += d.toString()));
    child.stderr.on('data', (d) => (out += d.toString()));
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, out, ms: Date.now() - started });
    });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: -1, out: out + String(err), ms: Date.now() - started });
    });
  });
}

// ===== v2.9.3（P1-8 改法 C）：发布后自检——页面产物、搜索索引、RSS =====
async function selfCheckLatest() {
  const posts = (await listPosts()).filter((p) => !p.draft).sort((a, b) => String(b.published).localeCompare(String(a.published)));
  const latest = posts[0];
  if (!latest) return null;
  const urlPath = slugToUrl(latest.slug); // 如 /posts/xxx/ 或 /posts/tech/v2-9-3-xxx/
  const htmlPath = path.join(ROOT, 'dist', urlPath.replace(/^\/|\/$/g, ''), 'index.html');
  const htmlOk = existsSync(htmlPath);
  let titleInHtml = false;
  if (htmlOk) {
    const html = await fs.readFile(htmlPath, 'utf8');
    titleInHtml = html.includes(latest.title.replace(/"/g, '&quot;')) || html.includes(latest.title);
  }
  const pfDir = path.join(ROOT, 'dist', 'pagefind');
  const pagefindOk = existsSync(path.join(pfDir, 'pagefind.js'));
  let fragments = 0;
  const fragDir = path.join(pfDir, 'fragment');
  if (existsSync(fragDir)) {
    try {
      for (const lang of await fs.readdir(fragDir)) {
        const sub = path.join(fragDir, lang);
        if ((await fs.stat(sub)).isDirectory()) fragments += (await fs.readdir(sub)).length;
      }
    } catch {}
  }
  const tax = await readTaxonomy();
  const isLog = isLogCategory(tax, latest.category);
  const rssPath = path.join(ROOT, 'dist', 'rss.xml');
  const rssText = existsSync(rssPath) ? await fs.readFile(rssPath, 'utf8') : '';
  const inRss = rssText.includes(urlPath) || rssText.includes(encodeURI(urlPath));
  return {
    slug: latest.slug,
    title: latest.title,
    category: latest.category,
    url: 'https://domyself-blog.pages.dev' + urlPath,
    htmlOk,
    titleInHtml,
    pagefindOk,
    fragments,
    rss: isLog ? '站点日志不进主 RSS，只在 /tech/ 时间线里' : inRss ? '已收录进 /rss.xml' : '没在 /rss.xml 里找到（留意一下）',
  };
}

// 同一时刻只允许一个发布任务
let publishing = false;
let lastPublish = null;

async function publish(pushGit) {
  if (publishing) return { ok: false, busy: true, log: '已有一个发布任务在运行，请稍候。' };
  publishing = true;
  const log = [];
  try {
    log.push('$ pnpm build');
    const b = await run('pnpm', ['build']);
    log.push(b.out.trim());
    if (b.code !== 0) {
      lastPublish = { ok: false, at: new Date().toISOString(), log: log.join('\n') };
      return { ok: false, log: log.join('\n') };
    }
    log.push('\n$ wrangler pages deploy dist');
    const d = await run('pnpm', ['dlx', 'wrangler', 'pages', 'deploy', 'dist', '--project-name=domyself-blog', '--branch=main', '--commit-dirty=true']);
    log.push(d.out.trim());
    if (d.code !== 0) {
      lastPublish = { ok: false, at: new Date().toISOString(), log: log.join('\n') };
      return { ok: false, log: log.join('\n') };
    }
    if (pushGit) {
      log.push('\n$ git add -A && git commit && git push');
      const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
      const c = await run('git', ['add', '-A']);
      const c2 = await run('git', ['commit', '-m', `chore: update content (${stamp})`]);
      log.push(c.out.trim(), c2.out.trim());
      if (c2.code === 0) {
        const p = await run('git', ['push'], 120000);
        log.push(p.out.trim());
      } else {
        log.push('（没有可提交的变更，跳过 push）');
      }
    }
    const check = await selfCheckLatest();
    log.push('\n$ 发布后自检\n' + JSON.stringify(check, null, 2));
    lastPublish = { ok: true, at: new Date().toISOString(), log: log.join('\n'), selfCheck: check };
    return { ok: true, log: log.join('\n'), selfCheck: check };
  } catch (err) {
    log.push(`\n[异常] ${String(err)}`);
    lastPublish = { ok: false, at: new Date().toISOString(), log: log.join('\n') };
    return { ok: false, log: log.join('\n') };
  } finally {
    publishing = false;
  }
}

// 解析 wrangler d1 execute --json 的输出（可能混有日志行）
function parseWranglerJson(out) {
  const start = out.indexOf('[');
  const end = out.lastIndexOf(']');
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(out.slice(start, end + 1));
  } catch {
    return null;
  }
}

// 远程 D1 查询留言（留言板数据在 Cloudflare，不在本地文件里）
async function d1Query(sql) {
  if (/["`$]/.test(sql)) return { ok: false, error: 'SQL 含不支持字符' };
  const r = await run(
    'pnpm',
    ['dlx', 'wrangler', 'd1', 'execute', 'domyself-views', '--remote', '--json', '--command', `"${sql}"`],
    180000
  );
  const parsed = parseWranglerJson(r.out);
  if (!parsed) return { ok: false, error: '无法解析 wrangler 输出', log: r.out.slice(0, 4000) };
  if (r.code !== 0) return { ok: false, error: 'wrangler 执行失败', log: r.out.slice(0, 4000) };
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!first || first.success === false) {
    return { ok: false, error: 'D1 返回失败', log: r.out.slice(0, 4000) };
  }
  return { ok: true, results: first.results || [] };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${HOST}:${PORT}`);
    const pathname = decodeURIComponent(url.pathname);
    const method = req.method || 'GET';

    if (pathname === '/' && method === 'GET') {
      const html = await fs.readFile(UI_HTML, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(html);
      return;
    }

    // 预览 public/images 里的图片给后台用
    if (pathname.startsWith('/images/') && method === 'GET') {
      const name = pathname.slice('/images/'.length);
      if (!IMG_NAME_RE.test(name)) return json(res, 400, { error: '非法文件名' });
      const fp = path.join(IMAGES_DIR, name);
      if (!existsSync(fp)) return json(res, 404, { error: '文件不存在' });
      const ext = path.extname(name).toLowerCase();
      const type = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : ext === '.gif' ? 'image/gif' : ext === '.svg' ? 'image/svg+xml' : 'image/jpeg';
      res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      createReadStream(fp).pipe(res);
      return;
    }

    // 预览 public/videos 里的视频给后台用
    if (pathname.startsWith('/videos/') && method === 'GET') {
      const name = pathname.slice('/videos/'.length);
      if (!IMG_NAME_RE.test(name)) return json(res, 400, { error: '非法文件名' });
      const fp = path.join(VIDEOS_DIR, name);
      if (!existsSync(fp)) return json(res, 404, { error: '文件不存在' });
      const ext = path.extname(name).toLowerCase();
      res.writeHead(200, { 'Content-Type': ext === '.webm' ? 'video/webm' : 'video/mp4', 'Cache-Control': 'no-store' });
      createReadStream(fp).pipe(res);
      return;
    }

    if (pathname === '/api/state' && method === 'GET') {
      const posts = await listPosts();
      const site = JSON.parse(await fs.readFile(SITE_JSON, 'utf8'));
      const taxonomy = await readTaxonomy();
      return json(res, 200, { posts, site, taxonomy, publishing, lastPublish });
    }

    // 自动生成文件名（不重名）：站点日志用版本号 → 站点日志/v2-4-0；其他类型用标题
    if (pathname === '/api/slug' && method === 'POST') {
      const data = JSON.parse((await readBody(req)) || '{}');
      try {
        const slug = await buildAutoSlug(data);
        return json(res, 200, { ok: true, slug, url: slugToUrl(slug) });
      } catch (e) {
        return json(res, 400, { error: String(e?.message || e) });
      }
    }

    // 新增文章类型（收藏夹下的一级分类）
    if (pathname === '/api/taxonomy/categories' && method === 'POST') {
      const data = JSON.parse((await readBody(req)) || '{}');
      const name = String(data.name || '').trim();
      const desc = String(data.desc || '').trim().slice(0, 120);
      if (!/^[\p{L}\p{N}][\p{L}\p{N}\-_ ·]{0,15}$/u.test(name)) {
        return json(res, 400, { error: '类型名 1–16 个字，只能用文字、字母、数字、短横线和空格' });
      }
      const tax = await readTaxonomy();
      if (tax.categories.some((c) => c.name === name)) return json(res, 400, { error: `类型「${name}」已经存在了` });
      tax.categories.push({ name, desc, ...(data.log ? { log: true } : {}) });
      await writeTaxonomy(tax);
      return json(res, 200, { ok: true, taxonomy: tax });
    }

    // 删除没人用的类型（「站点日志」有 /tech/ 页面依赖，不允许删）
    if (pathname.startsWith('/api/taxonomy/categories/') && method === 'DELETE') {
      const name = pathname.slice('/api/taxonomy/categories/'.length);
      if (name === '站点日志' || name === '更新日志' || name === '技术博客') return json(res, 400, { error: '「站点日志」有 /tech/ 页面依赖，不能删' });
      const posts = await listPosts();
      const used = posts.filter((p) => p.category === name).length;
      if (used > 0) return json(res, 400, { error: `还有 ${used} 篇文章归在这个类型下，先把它们改到别的类型再删` });
      const tax = await readTaxonomy();
      const before = tax.categories.length;
      tax.categories = tax.categories.filter((c) => c.name !== name);
      if (tax.categories.length === before) return json(res, 404, { error: '没有这个类型' });
      await writeTaxonomy(tax);
      return json(res, 200, { ok: true, taxonomy: tax });
    }

    // 新标签（写进 taxonomy.json 的自定义标签，下次直接点选）
    if (pathname === '/api/taxonomy/tags' && method === 'POST') {
      const data = JSON.parse((await readBody(req)) || '{}');
      const name = String(data.name || '').trim();
      if (!/^[\p{L}\p{N}][\p{L}\p{N}\-_ +.]{0,15}$/u.test(name)) {
        return json(res, 400, { error: '标签 1–16 个字，不能带逗号、括号等符号' });
      }
      const tax = await readTaxonomy();
      const all = [...tax.tagGroups.flatMap((g) => g.tags), ...tax.customTags];
      if (!all.includes(name)) {
        tax.customTags.push(name);
        await writeTaxonomy(tax);
      }
      return json(res, 200, { ok: true, taxonomy: tax });
    }

    if (pathname === '/api/site' && method === 'PUT') {
      const data = JSON.parse(await readBody(req));
      const current = JSON.parse(await fs.readFile(SITE_JSON, 'utf8'));
      for (const k of SITE_KEYS) {
        if (typeof data[k] !== 'string') continue;
        const v = data[k].trim();
        if (k === 'avatar' && v && !/^\/images\/[A-Za-z0-9][A-Za-z0-9._-]{0,80}$/.test(v)) {
          return json(res, 400, { error: '头像路径只能是 /images/ 下的图片文件名' });
        }
        if (k === 'nextStopDate' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
          return json(res, 400, { error: '下一站日期格式应为 YYYY-MM-DD（如 2027-01-01）' });
        }
        if (VIDEO_KEYS.includes(k) && v && !VIDEO_PATH_RE.test(v)) {
          return json(res, 400, { error: '动态壁纸路径只能是 /videos/ 下的视频文件名（留空表示不用）' });
        }
        if (k === 'heroPoster' && v && !/^\/images\/[A-Za-z0-9][A-Za-z0-9._-]{0,80}\.(jpg|jpeg|png|webp)$/i.test(v)) {
          return json(res, 400, { error: '开场封面帧只能是 /images/ 下的图片文件名（留空表示用默认 hero-bg.jpg）' });
        }
        if (k === 'fxMode' && v && v !== 'rain' && v !== 'star') {
          return json(res, 400, { error: '氛围特效只能是 auto（空）/ rain / star' });
        }
        current[k] = v;
      }
      await fs.writeFile(SITE_JSON, JSON.stringify(current, null, 2) + '\n', 'utf8');
      return json(res, 200, { ok: true, site: current });
    }

    if (pathname === '/api/upload' && method === 'POST') {
      const data = JSON.parse(await readBody(req));
      const rawName = String(data.filename || '');
      let base = path.basename(rawName).toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
      const m = String(data.data || '').match(/^data:image\/([a-z0-9+]+);base64,(.+)$/i);
      if (!m) return json(res, 400, { error: '只支持上传图片（jpg/png/webp/gif）' });
      const ext = base.includes('.') ? path.extname(base) : `.${m[1] === 'jpeg' ? 'jpg' : m[1]}`;
      if (!/\.(jpg|jpeg|png|webp|gif)$/i.test(ext)) return json(res, 400, { error: '仅支持 jpg/png/webp/gif' });
      base = (base.slice(0, base.length - ext.length) || 'image') + ext;
      if (!IMG_NAME_RE.test(base)) base = `img-${Date.now()}${ext}`;
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > 8 * 1024 * 1024) return json(res, 400, { error: '图片超过 8MB' });
      await fs.mkdir(IMAGES_DIR, { recursive: true });
      await fs.writeFile(path.join(IMAGES_DIR, base), buf);
      return json(res, 200, { ok: true, url: `/images/${base}` });
    }

    // 上传首页动态壁纸视频：原始二进制 POST，?name=原文件名（决定扩展名与名字）
    if (pathname === '/api/upload-video' && method === 'POST') {
      const rawName = String(url.searchParams.get('name') || '');
      const safe = path.basename(rawName).toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[-._]+/, '');
      const extMatch = safe.match(/\.(mp4|webm)$/);
      if (!extMatch) return json(res, 400, { error: '只支持上传 mp4 / webm 视频（建议 mp4，兼容性最好）' });
      const ext = '.' + extMatch[1];
      let stem = safe.slice(0, -ext.length).slice(0, 60);
      if (!/^[a-z0-9][a-z0-9._-]*$/.test(stem)) stem = `hero-${Date.now()}`;
      let outName = stem + ext;
      let n = 1;
      while (existsSync(path.join(VIDEOS_DIR, outName)) && n < 50) outName = `${stem}-${++n}${ext}`;
      if (existsSync(path.join(VIDEOS_DIR, outName))) outName = `hero-${Date.now()}${ext}`;
      try {
        const r = await receiveFile(req, path.join(VIDEOS_DIR, outName), VIDEO_MAX_BYTES);
        return json(res, 200, { ok: true, url: `/videos/${outName}`, size: r.size });
      } catch (e) {
        return json(res, 400, { error: String((e && e.message) || e) });
      }
    }

    if (pathname === '/api/messages' && method === 'GET') {
      const r = await d1Query(
        'SELECT id, name, content, created_at FROM messages ORDER BY id DESC LIMIT 200'
      );
      if (!r.ok) return json(res, 500, { error: r.error, log: r.log });
      return json(res, 200, {
        ok: true,
        messages: r.results.map((m) => ({
          id: m.id,
          name: m.name,
          content: m.content,
          created_at: m.created_at,
        })),
      });
    }

    const msgMatch = pathname.match(/^\/api\/messages\/(\d+)$/);
    if (msgMatch && method === 'DELETE') {
      const id = Number(msgMatch[1]);
      const r = await d1Query(`DELETE FROM messages WHERE id = ${id}`);
      if (!r.ok) return json(res, 500, { error: r.error, log: r.log });
      return json(res, 200, { ok: true, id });
    }

    // 文章评论（D1 comments 表）
    if (pathname === '/api/comments' && method === 'GET') {
      const r = await d1Query(
        'SELECT id, post, name, content, created_at FROM comments ORDER BY id DESC LIMIT 200'
      );
      if (!r.ok) return json(res, 500, { error: r.error, log: r.log });
      return json(res, 200, {
        ok: true,
        comments: r.results.map((c) => ({
          id: c.id,
          post: c.post,
          name: c.name,
          content: c.content,
          created_at: c.created_at,
        })),
      });
    }

    const cmMatch = pathname.match(/^\/api\/comments\/(\d+)$/);
    if (cmMatch && method === 'DELETE') {
      const id = Number(cmMatch[1]);
      const r = await d1Query(`DELETE FROM comments WHERE id = ${id}`);
      if (!r.ok) return json(res, 500, { error: r.error, log: r.log });
      return json(res, 200, { ok: true, id });
    }

    // 访问统计（只读）：counters 表 + visitors 去重数
    if (pathname === '/api/stats' && method === 'GET') {
      const [c1, c2] = await Promise.all([
        d1Query('SELECT key, count FROM counters ORDER BY count DESC'),
        d1Query('SELECT COUNT(*) AS c FROM visitors'),
      ]);
      if (!c1.ok) return json(res, 500, { error: c1.error, log: c1.log });
      return json(res, 200, {
        ok: true,
        counters: c1.results,
        visitors: c2.ok && c2.results[0] ? Number(c2.results[0].c) || 0 : null,
        at: new Date().toISOString(),
      });
    }

    const postMatch = pathname.match(/^\/api\/post\/(.+)$/);
    if (postMatch) {
      const slug = postMatch[1];
      const fp = safePostPath(slug);
      if (!fp) return json(res, 400, { error: 'slug 只能包含字母、数字和短横线' });
      if (method === 'GET') {
        if (!existsSync(fp)) return json(res, 404, { error: '文章不存在' });
        return json(res, 200, { ok: true, raw: await fs.readFile(fp, 'utf8') });
      }
      if (method === 'PUT') {
        const data = JSON.parse(await readBody(req));
        const content = buildPostFile(data, await readTaxonomy());
        await fs.mkdir(POSTS_DIR, { recursive: true });
        await fs.writeFile(fp, content, 'utf8');
        return json(res, 200, { ok: true, slug, content });
      }
      if (method === 'DELETE') {
        if (existsSync(fp)) await fs.unlink(fp);
        return json(res, 200, { ok: true });
      }
    }

    // ===== v2.9.3（P1-8）：智能补齐 / 发布前检查 / 本地一键预览 =====
    if (pathname === '/api/autofill' && method === 'POST') {
      const data = JSON.parse((await readBody(req)) || '{}');
      const tax = await readTaxonomy();
      const title = String(data.title || '').trim();
      const body = String(data.body || '');
      const category = String(data.category || '').trim();
      return json(res, 200, {
        ok: true,
        summary: autoSummary(body, 90),
        titles: suggestTitles(title, body, category, tax),
        tags: suggestTags(title, body, category, tax),
        covers: await listCoverCandidates(category, tax),
        defaultCover: pickDefaultCover(tax, category),
        template: (tax.templates || {})[category] || '',
      });
    }

    if (pathname === '/api/check' && method === 'POST') {
      const data = JSON.parse((await readBody(req)) || '{}');
      const tax = await readTaxonomy();
      return json(res, 200, { ok: true, warnings: collectPostWarnings(data, tax) });
    }

    if (pathname === '/api/preview' && method === 'POST') {
      const data = JSON.parse((await readBody(req)) || '{}');
      const slug = String(data.slug || '').trim();
      const fp = safePostPath(slug);
      if (!fp || !existsSync(fp)) return json(res, 400, { error: '先保存文章，再预览' });
      const b = await run('pnpm', ['build'], 180000, { PREVIEW_DRAFTS: '1' });
      if (b.code !== 0) return json(res, 500, { error: '构建失败', log: b.out.slice(-4000) });
      const open = await new Promise((resolve) => {
        const s = net.connect(4330, '127.0.0.1');
        s.once('connect', () => { s.destroy(); resolve(true); });
        s.once('error', () => resolve(false));
      });
      if (!open) {
        try {
          spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'preview', '--host', '127.0.0.1', '--port', '4330'], { cwd: ROOT, detached: true, stdio: 'ignore' }).unref();
        } catch {}
      }
      return json(res, 200, { ok: true, url: `http://127.0.0.1:4330${slugToUrl(slug)}` });
    }

    if (pathname === '/api/publish' && method === 'POST') {
      const data = JSON.parse((await readBody(req)) || '{}');
      const result = await publish(data.git !== false);
      return json(res, 200, result);
    }

    return json(res, 404, { error: 'Not Found' });
  } catch (err) {
    return json(res, 500, { error: String(err?.message || err) });
  }
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`端口 ${PORT} 已被其他程序占用，请换一个： ADMIN_PORT=4320 pnpm admin`);
  } else {
    console.error('后台启动失败：', err);
  }
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log(`DoMyself 本地后台已启动： http://${HOST}:${PORT}`);
  console.log('按 Ctrl+C 停止。改动只有点击「发布上线」后才会推到线上。');
});