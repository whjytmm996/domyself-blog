// v2.9.4：站内搜索核心（命令面板 Ctrl+K 与 /search/ 搜索页共用）
// 数据来自构建期生成的 /search-index.json：中文按完整子串匹配，多个词用空格隔开 = 全部命中；
// 结果按发布时间倒序；摘要自己截取，不夹带页面按钮等杂质。

export interface SearchDoc {
  u: string; // 文章地址
  t: string; // 标题
  d: string; // 摘要
  c: string; // 分类
  g: string[]; // 标签
  dt: string; // 发布日期 YYYY-MM-DD
  b: string; // 正文纯文本
}

export interface SearchHit extends SearchDoc {
  excerptHtml: string; // 已转义、带 <mark> 高亮的摘要 HTML
}

let indexPromise: Promise<SearchDoc[] | null> | null = null;

/** 返回 null 表示索引加载失败（调用方要提示“没加载出来”，不能假装“没找到”） */
export function loadSearchIndex(): Promise<SearchDoc[] | null> {
  if (!indexPromise) {
    indexPromise = fetch('/search-index.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('search index ' + r.status))))
      .then((data) => (Array.isArray(data) ? (data as SearchDoc[]) : null))
      .catch(() => {
        indexPromise = null; // 失败不缓存，下次输入还能重试
        return null;
      });
  }
  return indexPromise;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function queryTerms(q: string): string[] {
  return q
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}

/** 先做 HTML 转义，再给命中的词包 <mark> */
export function highlightText(text: string, terms: string[]): string {
  if (!terms.length) return escapeHtml(text);
  const pattern = new RegExp(terms.slice().sort((a, b) => b.length - a.length).map(escapeRegExp).join('|'), 'gi');
  let out = '';
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text))) {
    if (!m[0].length) {
      pattern.lastIndex++;
      continue;
    }
    out += escapeHtml(text.slice(last, m.index)) + '<mark>' + escapeHtml(m[0]) + '</mark>';
    last = m.index + m[0].length;
  }
  out += escapeHtml(text.slice(last));
  return out;
}

/** 截取命中点附近的一段正文做摘要；正文没命中（只命中标题/标签）就从头取，不带任何页面杂质 */
export function buildExcerpt(doc: SearchDoc, terms: string[], radius = 52): string {
  const body = doc.b || '';
  if (!body) return '';
  const lower = body.toLowerCase();
  let idx = -1;
  for (const t of terms) {
    const i = lower.indexOf(t);
    if (i >= 0 && (idx < 0 || i < idx)) idx = i;
  }
  if (idx < 0) idx = 0;
  let start = Math.max(0, idx - radius);
  let end = Math.min(body.length, idx + radius * 2);
  // 起点尽量贴到标点/空格后，避免半句话开头
  if (start > 0) {
    const lead = body.slice(start, idx);
    const m = lead.match(/[，。；！？、,.;!?\s][^，。；！？、,.;!?\s]*$/);
    if (m && m.index !== undefined) start += m.index + 1;
  }
  const raw = body.slice(start, end).trim();
  return (start > 0 ? '…' : '') + highlightText(raw, terms) + (end < body.length ? '…' : '');
}

export function searchDocs(docs: SearchDoc[], q: string, limit = 8): SearchHit[] {
  const terms = queryTerms(q);
  if (!terms.length) return [];
  const hits: { doc: SearchDoc; titleHits: number; descHits: number }[] = [];
  for (const doc of docs) {
    const title = (doc.t || '').toLowerCase();
    const desc = (doc.d || '').toLowerCase();
    const tags = (doc.g || []).join(' ').toLowerCase();
    const body = (doc.b || '').toLowerCase();
    // 严格模式：每个词都得真实出现在标题 / 摘要 / 标签 / 正文里（中文按完整子串，不拆字）
    const hay = title + '\n' + desc + '\n' + tags + '\n' + body;
    if (!terms.every((t) => hay.includes(t))) continue;
    const titleHits = terms.filter((t) => title.includes(t)).length;
    const descHits = terms.filter((t) => desc.includes(t) || tags.includes(t)).length;
    hits.push({ doc, titleHits, descHits });
  }
  hits.sort((a, b) => b.doc.dt.localeCompare(a.doc.dt) || b.titleHits - a.titleHits || b.descHits - a.descHits);
  return hits.slice(0, limit).map(({ doc }) => ({ ...doc, excerptHtml: buildExcerpt(doc, terms) }));
}