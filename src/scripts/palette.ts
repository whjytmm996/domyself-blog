// 命令面板：Ctrl/⌘+K 打开，支持导航命令 + Pagefind 全文搜索
// v2.9.1：默认态展示最近文章 + 热门标签；无结果给兜底入口；结果带分类、日期与命中片段
import site from '../data/site.json';

type Cmd = { label: string; hint: string; href?: string; action?: () => void; excerpt?: string };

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
  let pagefind: any = null;
  let seq = 0;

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
    { label: '更新日志', hint: '/tech/', href: '/tech/' },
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

  async function loadPagefind() {
    if (pagefind) return pagefind;
    try {
      // pagefind.js 由构建期生成，路径固定；Vite 忽略此动态导入
      pagefind = await import(/* @vite-ignore */ '/pagefind/pagefind.js');
      await pagefind.options?.({});
      await pagefind.init?.();
    } catch {
      pagefind = null;
    }
    return pagefind;
  }

  function escapeHtml(s: string) {
    return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
  }

  function render() {
    if (!items.length) {
      listEl!.innerHTML = '<li class="cmdk-empty mono">// 无匹配结果</li>';
      return;
    }
    listEl!.innerHTML = items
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

  function fallbackItems(q: string): Cmd[] {
    const shortQ = q.length > 16 ? q.slice(0, 16) + '…' : q;
    return [
      { label: `没找到「${shortQ}」相关文章`, hint: '去归档看看 →', href: '/archive/' },
      { label: '按标签找找', hint: '全部标签 →', href: '/tags/' },
    ];
  }

  async function update(query: string) {
    const q = query.trim();
    active = 0;
    if (!q) {
      items = defaultItems.length ? defaultItems : commands;
      render();
      listEl!.scrollTop = 0;
      return;
    }
    const lower = q.toLowerCase();
    const cmdHits = commands.filter((c) => c.label.toLowerCase().includes(lower));
    // 本地命令直接命中时排在前面
    items = [...cmdHits];
    render();

    const mySeq = ++seq;
    const pf = await loadPagefind();
    if (mySeq !== seq) return;
    if (!pf) {
      items = [...cmdHits, ...fallbackItems(q)];
      render();
      return;
    }
    try {
      const res = await pf.search(q);
      const data = await Promise.all(res.results.slice(0, 8).map((r: any) => r.data()));
      if (mySeq !== seq) return;
      const hits: Cmd[] = data.map((d: any) => {
        const cat = d.meta?.category || (Array.isArray(d.filters?.category) ? d.filters.category[0] : '') || '';
        const date = d.meta?.date || '';
        const hint = [cat, date].filter(Boolean).join(' · ') || d.url;
        return { label: d.meta?.title || d.url, hint, href: d.url, excerpt: d.excerpt || '' };
      });
      items = hits.length ? [...cmdHits, ...hits] : [...cmdHits, ...fallbackItems(q)];
      render();
    } catch {
      items = [...cmdHits, ...fallbackItems(q)];
      render();
    }
  }

  function open() {
    overlay!.hidden = false;
    document.documentElement.classList.add('cmdk-open');
    input!.value = '';
    active = 0;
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

  // 预热索引，首次打开无等待
  loadPagefind();
}