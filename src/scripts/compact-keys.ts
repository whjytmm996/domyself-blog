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
        g.hidden = !g.querySelector('.arc-row:not([hidden])');
      });
      if (countEl && countEl.firstChild) {
        countEl.firstChild.nodeValue = val === 'all' ? `共 ${rows.length} 篇 · ` : `${val} · ${shown} 篇 · `;
      }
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
    if (e.key === 'ArrowDown' || e.key === 'j') {
      e.preventDefault();
      i = (i + 1) % list.length;
      paint();
      list[i].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'ArrowUp' || e.key === 'k') {
      e.preventDefault();
      i = (i - 1 + list.length) % list.length;
      paint();
      list[i].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && i >= 0) {
      const cur = visibleRows()[i];
      const a = cur?.querySelector<HTMLAnchorElement>('a[href]');
      if (a) window.location.href = a.getAttribute('href') || '';
    }
  });
}