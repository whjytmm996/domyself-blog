// 文章评论 API（Cloudflare Pages Functions + D1）
// GET  /api/comments?post=<文章 id> → 该文章最新 100 条评论 + 总数
// POST /api/comments { post, name, content, website? } → 校验后写入一条评论
// 数据表：comments(id INTEGER PK AUTOINCREMENT, post TEXT, name TEXT, content TEXT, created_at INTEGER, ip_hash TEXT)

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

const NAME_MAX = 20;
const CONTENT_MIN = 2;
const CONTENT_MAX = 300;
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT = 3;
const LIST_LIMIT = 100;
const POST_RE = /^[\w\-/]{1,120}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function cleanText(v) {
  return String(v ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .trim();
}

function charLen(s) {
  return [...s].length;
}

async function hashIp(ip) {
  try {
    const data = new TextEncoder().encode(`domyself-comments:${ip}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return 'unknown';
  }
}

function serialize(row) {
  return {
    id: Number(row.id),
    name: row.name,
    content: row.content,
    created_at: Number(row.created_at),
  };
}

function readPost(url) {
  const post = String(url.searchParams.get('post') || '').trim();
  return POST_RE.test(post) ? post : '';
}

export async function onRequestGet(context) {
  const { env, request } = context;
  if (!env.DB) return json({ error: '服务暂不可用，请稍后再试' }, 503);
  const post = readPost(new URL(request.url));
  if (!post) return json({ error: '缺少文章标识' }, 400);
  try {
    const [list, total] = await Promise.all([
      env.DB.prepare('SELECT id, name, content, created_at FROM comments WHERE post = ? ORDER BY created_at DESC, id DESC LIMIT ?').bind(post, LIST_LIMIT).all(),
      env.DB.prepare('SELECT COUNT(*) AS c FROM comments WHERE post = ?').bind(post).first(),
    ]);
    const rows = Array.isArray(list?.results) ? list.results : [];
    return json({
      comments: rows.map(serialize),
      total: total ? Number(total.c) || 0 : 0,
    });
  } catch (err) {
    return json({ error: '评论读取失败，请稍后再试' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DB) return json({ error: '服务暂不可用，请稍后再试' }, 503);

  let body = {};
  try {
    body = await request.json();
    if (!body || typeof body !== 'object') return json({ error: '请求格式不正确' }, 400);
  } catch {
    return json({ error: '请求格式不正确' }, 400);
  }

  // 蜜罐字段：正常用户看不见也不会填，填了就是机器人
  if (typeof body.website === 'string' && body.website.trim() !== '') {
    return json({ error: '提交被拒绝' }, 400);
  }

  const post = String(body.post || '').trim();
  if (!POST_RE.test(post)) return json({ error: '缺少文章标识' }, 400);

  const name = cleanText(body.name).replace(/\s+/g, ' ');
  const content = cleanText(body.content)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n');

  const nameLen = charLen(name);
  const contentLen = charLen(content);

  if (nameLen < 1) return json({ error: '请填写昵称' }, 400);
  if (nameLen > NAME_MAX) return json({ error: `昵称最多 ${NAME_MAX} 个字` }, 400);
  if (!/[\p{L}\p{N}]/u.test(name)) return json({ error: '昵称需要包含文字或数字' }, 400);
  if (contentLen < CONTENT_MIN) return json({ error: `评论至少 ${CONTENT_MIN} 个字` }, 400);
  if (contentLen > CONTENT_MAX) return json({ error: `评论最多 ${CONTENT_MAX} 个字` }, 400);

  const now = Date.now();
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const ipHash = await hashIp(ip);

  try {
    const [recent, dup] = await Promise.all([
      env.DB.prepare('SELECT COUNT(*) AS c FROM comments WHERE ip_hash = ? AND created_at > ?').bind(ipHash, now - RATE_WINDOW_MS).first(),
      env.DB.prepare('SELECT id FROM comments WHERE ip_hash = ? AND post = ? AND content = ? AND created_at > ? LIMIT 1').bind(ipHash, post, content, now - 10 * 60 * 1000).first(),
    ]);
    if (recent && Number(recent.c) >= RATE_LIMIT) {
      return json({ error: '评论太快啦，歇一分钟再来' }, 429);
    }
    if (dup) {
      return json({ error: '这句刚刚已经发过啦' }, 409);
    }

    const res = await env.DB.prepare('INSERT INTO comments (post, name, content, created_at, ip_hash) VALUES (?, ?, ?, ?, ?)').bind(post, name, content, now, ipHash).run();
    const id = Number(res?.meta?.last_row_id) || 0;
    const [row, total] = await Promise.all([
      id ? env.DB.prepare('SELECT id, name, content, created_at FROM comments WHERE id = ?').bind(id).first() : null,
      env.DB.prepare('SELECT COUNT(*) AS c FROM comments WHERE post = ?').bind(post).first(),
    ]);
    return json({ ok: true, comment: row ? serialize(row) : { id, name, content, created_at: now }, total: total ? Number(total.c) || 0 : 0 }, 201);
  } catch (err) {
    return json({ error: '评论提交失败，请稍后再试' }, 500);
  }
}

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  if (context.request.method === 'POST') return onRequestPost(context);
  return json({ error: 'method not allowed' }, 405);
}