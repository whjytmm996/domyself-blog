// 紧凑列表键盘操作：J/↓ 下一行，K/↑ 上一行，Enter 打开当前行（自动跳过被筛选隐藏的行）
export function bindRowKeys(root: Document | HTMLElement = document): void {
  const rows = Array.from(root.querySelectorAll<HTMLElement>('.arc-row'));
  const filters = Array.from(root.querySelectorAll<HTMLElement>('[data-arc-filter]'));
  const groups = Array.from(root.querySelectorAll<HTMLElement>('[data-arc-group]'));
  const countEl = root.querySelector<HTMLElement>('[data-arc-count]');
  let i = -1;

  const visibleRows = () => rows.filter((r) => !r.hidden);
  const paint = () => {
    rows.forEach((r) => r.classList.remove('is-focused'));
    const list = visibleRows();
    if (i < 0 || i >= list.length) return;
    list[i].classList.add('is-focused');
  };

  filters.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-arc-filter');
      filters.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      let shown = 0;
      rows.forEach((r) => {
        const ok = val === 'all' || r.getAttribute('data-cat') === val;
        r.hidden = !ok;
        if (ok) shown++;
      });
      groups.forEach((g) => {
        const visible = g.querySelectorAll('.arc-row:not([hidden])').length;
        g.hidden = visible === 0;
        // v2.9.4：年份标题旁的篇数跟着筛选结果一起变，不再一直显示总数
        const yc = g.querySelector<HTMLElement>('.year-count');
        if (yc) yc.textContent = `${visible} 篇`;
      });
      if (countEl && countEl.firstChild) {
        countEl.firstChild.nodeValue = val === 'all' ? `共 ${rows.length} 篇 · ` : `${val} · ${shown} 篇 · `;
      }
      // v2.9.4：页面顶部「共 N 篇」也跟着筛选结果更新
      const totalEl = root.querySelector<HTMLElement>('[data-arc-total]');
      if (totalEl) totalEl.textContent = String(shown);
      i = -1;
      paint();
    });
  });

  document.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) return;
    if (document.documentElement.classList.contains('cmdk-open')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const list = visibleRows();
    if (!list.length) return;
    // v2.9.4：大写 J/K 也认
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === 'ArrowDown' || key === 'j') {
      e.preventDefault();
      i = (i + 1) % list.length;
      paint();
      list[i].scrollIntoView({ block: 'nearest' });
    } else if (key === 'ArrowUp' || key === 'k') {
      e.preventDefault();
      i = (i - 1 + list.length) % list.length;
      paint();
      list[i].scrollIntoView({ block: 'nearest' });
    } else if (key === 'Enter' && i >= 0) {
      const cur = visibleRows()[i];
      const a = cur?.querySelector<HTMLAnchorElement>('a[href]');
      if (a) window.location.href = a.getAttribute('href') || '';
    }
  });
}