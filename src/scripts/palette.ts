// 命令面板：Ctrl/⌘+K 打开，支持导航命令 + 站内全文搜索
// v2.9.4：搜索改用构建期生成的 /search-index.json —— 中文整词匹配、搜不到就是搜不到、按时间倒序、摘要干净、不闪“无匹配”
import site from '../data/site.json';
import { loadSearchIndex, searchDocs, escapeHtml } from './search-core';

type Cmd = { label: string; hint: string; href?: string; action?: () => void; excerpt?: string; recommend?: boolean };

type SearchData = {
  recent: { t: string; u: string; c: string; d: string }[];
  tags: { t: string; u: string; n: number }[];
};

function readSearchData(): SearchData {
  try {
    const el = document.getElementById('ds-cmdk-data');
    if (!el) return { recent: [], tags: [] };
    const raw = JSON.parse(el.textContent || '{}');
    return {
      recent: Array.isArray(raw.recent) ? raw.recent : [],
      tags: Array.isArray(raw.tags) ? raw.tags : [],
    };
  } catch {
    return { recent: [], tags: [] };
  }
}

const overlay = document.getElementById('cmdk') as HTMLElement | null;
const input = document.getElementById('cmdk-input') as HTMLInputElement | null;
const listEl = document.getElementById('cmdk-list') as HTMLElement | null;
const trigger = document.getElementById('cmdk-open');

if (overlay && input && listEl) {
  let items: Cmd[] = [];
  let active = 0;
  let seq = 0;
  let loading = false;
  let recommendMode = false; // v2.9.9：没结果时兜底推荐不计入命中数

  const searchData = readSearchData();
  const recentItems: Cmd[] = searchData.recent.map((r) => ({ label: r.t, hint: `${r.c} · ${r.d}`, href: r.u }));
  const tagItems: Cmd[] = searchData.tags.map((t) => ({ label: `#${t.t}`, hint: `${t.n} 篇`, href: t.u }));

  const toggleTheme = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {}
  };

  const copy = (val: string) => () => {
    navigator.clipboard?.writeText(val).then(
      () => (window as any).showToast?.('已复制：' + val),
      () => (window as any).showToast?.('复制失败，请手动复制：' + val)
    );
  };

  const commands: Cmd[] = [
    { label: '首页', hint: '/', href: '/' },
    { label: '文章归档', hint: '/archive/', href: '/archive/' },
    { label: '作品集 · 项目截图', hint: '/projects/', href: '/projects/' },
    { label: '站点日志', hint: '/changelog/', href: '/changelog/' },
    { label: '留言板', hint: '/guestbook/', href: '/guestbook/' },
    { label: '标签', hint: '/tags/', href: '/tags/' },
    { label: '联系方式', hint: '/about/#contact', href: '/about/#contact' },
    { label: '关于', hint: '/about/', href: '/about/' },
    { label: `Telegram @${site.telegram}`, hint: `t.me/${site.telegram}`, href: `https://t.me/${site.telegram}` },
    { label: `复制微信号 ${site.wechat}`, hint: 'wechat', action: copy(site.wechat) },
    { label: `复制邮箱 ${site.email}`, hint: 'email', action: copy(site.email) },
    { label: '播放 / 暂停雨声', hint: 'rain', action: () => (window as any).toggleRain?.() },
    { label: '全文搜索页', hint: '/search/', href: '/search/' },
    { label: 'RSS 订阅', hint: '/rss.xml', href: '/rss.xml' },
    { label: '切换深浅色主题', hint: 'theme', action: toggleTheme },
  ];

  // 默认态：最近文章 + 热门标签（不再是一进来就一列命令）
  const defaultItems: Cmd[] = [...recentItems, ...tagItems];

  const statusEl = document.getElementById('cmdk-status');

  function render() {
    // v2.9.4：无障碍播报结果数量（读屏能听到搜到了几条）
    if (statusEl) {
      statusEl.textContent = loading ? '搜索中' : recommendMode ? '0 条结果 · 下面是推荐' : items.length ? `找到 ${items.length} 条结果` : '0 条结果';
    }
    if (!items.length) {
      listEl!.innerHTML = loading
        ? '<li class="cmdk-empty mono">// 搜索中…</li>'
        : '<li class="cmdk-empty mono">// 无匹配结果</li>';
      return;
    }
    const head = recommendMode ? '<li class="cmdk-sep mono" role="presentation">推荐 · 与搜索词无关</li>' : '';
    listEl!.innerHTML = head + items
      .map(
        (it, i) =>
          `<li class="cmdk-item${i === active ? ' is-active' : ''}" role="option" aria-selected="${i === active}" data-i="${i}">
            <span class="cmdk-main">
              <span class="cmdk-label">${escapeHtml(it.label)}</span>
              ${it.excerpt ? `<span class="cmdk-excerpt">${it.excerpt}</span>` : ''}
            </span>
            <span class="cmdk-hint mono">${escapeHtml(it.hint)}</span>
          </li>`
      )
      .join('');
  }

  function run(it: Cmd | undefined) {
    if (!it) return;
    close();
    if (it.action) it.action();
    else if (it.href) window.location.href = it.href;
  }

  function fallbackItems(): Cmd[] {
    // v2.9.9：没搜到只给「推荐」，recommend 标记不被计入结果数
    const picks = recentItems.slice(0, 3).map((it) => ({ ...it, recommend: true }));
    return [...picks, { label: '去归档翻翻全部文章', hint: '/archive/', href: '/archive/', recommend: true }];
  }

  async function update(query: string) {
    const q = query.trim();
    const mySeq = ++seq;
    active = 0;
    loading = false;
    if (!q) {
    recommendMode = false;
      items = defaultItems.length ? defaultItems : commands;
      render();
      listEl!.scrollTop = 0;
      return;
    }
    const lower = q.toLowerCase();
    const cmdHits = commands.filter((c) => c.label.toLowerCase().includes(lower) || c.hint.toLowerCase().includes(lower));
    items = [...cmdHits];
    // 有本地命令就先显示命令；没有就先清空，等索引结果回来再出——
    // 超过 90ms 还没回来才显示“搜索中…”，绝不闪一下“无匹配结果”
    if (items.length) render();
    else listEl!.innerHTML = '';
    const loadingTimer = window.setTimeout(() => {
      if (mySeq !== seq || items.length) return;
      loading = true;
      render();
    }, 90);

    const docs = await loadSearchIndex();
    window.clearTimeout(loadingTimer);
    if (mySeq !== seq) return;
    loading = false;
    if (!docs) {
      items = [...cmdHits, { label: '搜索索引没加载出来', hint: '去归档看看 →', href: '/archive/' }];
      render();
      return;
    }
    const hits: Cmd[] = searchDocs(docs, q, 8).map((h) => ({
      label: h.t,
      hint: [h.c, h.dt].filter(Boolean).join(' · ') || h.u,
      href: h.u,
      excerpt: h.excerptHtml,
    }));
    items = [...cmdHits, ...hits];
    recommendMode = items.length === 0;
    if (recommendMode) items = fallbackItems();
    render();
  }

  function open() {
    overlay!.hidden = false;
    document.documentElement.classList.add('cmdk-open');
    input!.value = '';
    active = 0;
    loading = false;
    items = defaultItems.length ? defaultItems : commands;
    render();
    listEl!.scrollTop = 0;
    requestAnimationFrame(() => input!.focus());
  }

  function close() {
    overlay!.hidden = true;
    document.documentElement.classList.remove('cmdk-open');
  }

  trigger?.addEventListener('click', open);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  input.addEventListener('input', () => update(input.value));

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      active = (active + 1) % Math.max(1, items.length);
      render();
      listEl!.querySelector('.cmdk-item.is-active')?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      active = (active - 1 + items.length) % Math.max(1, items.length);
      render();
      listEl!.querySelector('.cmdk-item.is-active')?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      run(items[active]);
    } else if (e.key === 'Escape') {
      close();
    }
  });

  listEl.addEventListener('mousemove', (e) => {
    const li = (e.target as HTMLElement).closest('.cmdk-item') as HTMLElement | null;
    if (li && Number(li.dataset.i) !== active) {
      active = Number(li.dataset.i);
      render();
    }
  });

  listEl.addEventListener('click', (e) => {
    const li = (e.target as HTMLElement).closest('.cmdk-item') as HTMLElement | null;
    if (li) run(items[Number(li.dataset.i)]);
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      overlay.hidden ? open() : close();
    } else if (e.key === 'Escape' && !overlay.hidden) {
      close();
    }
  });

  // 预热索引（约几十 KB），首次打开输入即出结果
  loadSearchIndex();
}
