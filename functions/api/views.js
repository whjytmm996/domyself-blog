// 访问统计 API（Cloudflare Pages Functions + D1）
// GET  /api/views?path=/xxx/      → 只读统计（站长模式不计访问）
// POST /api/views {path, vid}     → 记录一次访问并返回最新统计
// 数据表：counters(key TEXT PRIMARY KEY, count INTEGER) / visitors(id TEXT PRIMARY KEY, first_seen TEXT, last_seen TEXT)

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function beijingDate() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function cleanPath(p) {
  if (typeof p !== 'string') return '/';
  let s = p.split('?')[0].split('#')[0];
  if (!s.startsWith('/')) s = '/' + s;
  if (s.length > 200) s = s.slice(0, 200);
  return s;
}

async function readCount(db, key) {
  const row = await db.prepare('SELECT count FROM counters WHERE key = ?').bind(key).first();
  return row ? Number(row.count) || 0 : 0;
}

async function buildStats(db, path, today) {
  const [totalViews, todayViews, pageViews, todayVisitors, totalVisitorsRow] = await Promise.all([
    readCount(db, 'total_views'),
    readCount(db, `day:${today}:views`),
    readCount(db, `page:${path}`),
    readCount(db, `day:${today}:visitors`),
    db.prepare('SELECT COUNT(*) AS c FROM visitors').first(),
  ]);
  return {
    total_views: totalViews,
    today_views: todayViews,
    page: pageViews,
    today_visitors: todayVisitors,
    total_visitors: totalVisitorsRow ? Number(totalVisitorsRow.c) || 0 : 0,
  };
}

export async function onRequestGet(context) {
  const { request, env } = context;
  if (!env.DB) return json({ error: 'D1 binding missing' }, 503);
  const url = new URL(request.url);
  const path = cleanPath(url.searchParams.get('path') || '/');
  try {
    const stats = await buildStats(env.DB, path, beijingDate());
    return json(stats);
  } catch (err) {
    return json({ error: 'stats query failed' }, 500);
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;
  if (!env.DB) return json({ error: 'D1 binding missing' }, 503);
  let body = {};
  try {
    body = await request.json();
  } catch (err) {
    return json({ error: 'invalid json' }, 400);
  }
  const path = cleanPath(body.path);
  const rawVid = typeof body.vid === 'string' ? body.vid : '';
  const vid = /^[a-zA-Z0-9_-]{8,64}$/.test(rawVid) ? rawVid : '';
  const today = beijingDate();
  const db = env.DB;

  try {
    const existing = vid
      ? await db.prepare('SELECT id FROM visitors WHERE id = ?').bind(vid).first()
      : null;

    const stmts = [
      db.prepare("INSERT INTO counters (key, count) VALUES ('total_views', 1) ON CONFLICT(key) DO UPDATE SET count = count + 1"),
      db.prepare('INSERT INTO counters (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1').bind(`day:${today}:views`),
      db.prepare('INSERT INTO counters (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1').bind(`page:${path}`),
    ];

    if (vid && !existing) {
      stmts.push(
        db.prepare('INSERT OR IGNORE INTO visitors (id, first_seen, last_seen) VALUES (?, ?, ?)').bind(vid, today, today),
        db.prepare('INSERT INTO counters (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1').bind(`day:${today}:visitors`)
      );
    } else if (vid && existing) {
      stmts.push(db.prepare('UPDATE visitors SET last_seen = ? WHERE id = ?').bind(today, vid));
    }

    await db.batch(stmts);
    const stats = await buildStats(db, path, today);
    return json(stats);
  } catch (err) {
    return json({ error: 'stats update failed' }, 500);
  }
}

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  if (context.request.method === 'POST') return onRequestPost(context);
  return json({ error: 'method not allowed' }, 405);
}