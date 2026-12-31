# DoMyself 设计系统 · 苔痕纸页（Editorial Paper）

v2.9.8 起生效。实现集中在 `src/styles/editorial.css`（在 `global.css` 之后加载，只覆盖不改旧文件；回滚 = 删 `BaseLayout.astro` 的 import + 删本文件）。

> 历史包袱：v2.9.6「灯下手记」（窄墨色）由 `fee53b6` 回滚，分支 `backup-v2.9.6-45ececa`；v2.9.7「星河晨雾」整层 `aurora.css` 已删除。站点核心资产不变：星夜/雨夜壁纸、星屑雨声、开场幕布。

## 方向

照编辑部刊物排版：**左边一列竖排目录，版面靠细线分栏，衬线标题，苔绿一点色**。
透明玻璃卡片、渐变、阴影、全圆角胶囊退出主界面；纸页感来自留白、发丝线与层级，而不是盒子。

## 颜色（语义 token）

| 角色 | 浅色 | 深色 | 用法 |
| --- | --- | --- | --- |
| `--bg` | `#f6f2e9` | `#0b0f14` | 页面底色 |
| `--ink` / `--ink-2` / `--muted` | `#1b1a17` / `#3d3a33` / `#6d695f` | `#ece8de` / `#c6c2b6` / `#8d897e` | 标题 / 正文 / 元信息 |
| `--accent`（苔绿） | `#2f6b4f` | `#8fc4a6` | 链接、编号、当前导航线、图标 |
| `--accent-2`（赭石） | `#8a5a2b` | `#d3a878` | 日志「功能更新」等次要点缀 |
| `--accent-3`（砖红） | `#b0492f` | `#de927c` | Bug、心形等提醒 |
| `--line` / `--glass-border` | 墨 16% / 14% | 纸白 15% / 13% | 细线、边框 |
| `--chip` | 墨 5% | 纸白 6% | hover 底、代码底 |
| `--grad` | `#2f6b4f` | `#8fc4a6` | 已退化为纯色，仅为兼容旧规则 |

- 壁纸保留原色：深色 `saturate(1) brightness(.92)`，浅色 `saturate(.85) brightness(1.05) contrast(.94)`。
- 强调色只出现在：编号、细线、链接悬停、当前导航竖线、小徽标文字；不做大面积填色。

## 字体

| 角色 | 字族 | 规格 |
| --- | --- | --- |
| 标题 / 刊头 | 系统衬线：`"Source Han Serif SC", "Noto Serif SC", "Songti SC", "STSong", "SimSun", Georgia, serif` | 首页 `h1` `clamp(56px, 8vw, 112px)`/600；子页标题 `clamp(38px, 5vw, 60px)`/600；板块标题 27px/600；`prose h2` 28px/600；年份 36px |
| 正文 / 界面 | `Inter Variable` + 系统黑体 | 正文 15.5px；文章正文 16.5px / 1.92；行宽 `--prose: 720px` |
| 编号 / 元信息 | `JetBrains Mono Variable` | 导航编号、小标签、日期、字数；统一 `tabular-nums` |

停用站酷快乐体（`--font-kuaile` 指向 `--font-display`）。`h1–h4` 使用 `text-wrap: balance`。仪表盘式小标签全小写英文由等宽体 + 字距 `0.16em` 呈现，不再用全大写标题。

## 布局结构

- **≥1081px**：`body` 左留 104px；`.topbar` 变为 `position: fixed` 竖排 rail（头像 + `DOMYSELF` 站名，7 个栏目竖排带 `01–07` 编号与当前页左侧 2px 苔绿竖线，搜索/雨声/主题按钮贴底）。内容区不再需要顶部横向导航。
- **首页 Hero**：单栏、左对齐、最大 1120px：细线小标签 → 衬线大标题 → 通栏细线 → 签名 → 简介 → 状态 → 两个 44px 按钮 → 细线统计条 → 联系方式横排（图标 18px + 等宽小标签 + 值）→ `最新一篇` 横条（左文右图，340px 封面）→ 图标 Dock。
- **首页正文**：`.panel` 不再有卡片样式，改为 `border-top: 1px solid var(--line)` 的连续版面；每个板块标题前有 `01/02/03` 编号（CSS counter）；分类导览两列编号；逛逛小站四列编号；文章列表左图（188px）右文。
- **子页**：`.page-hero` 与正文容器（`.narrow` / `.guestbook` / `.pfx`）统一 1080px 同宽同边距；页头底部一根通栏细线；`page-kicker` 是「细线 + 等宽文字」（`DoMyself / 归档`），不是胶囊。
- **归档**：年份大号衬线 + 细线，行纯细线分隔；标签是 3px 圆角描边小方块。
- **文章页**：正文 720px，右栏目录与作者卡作为边注；分享/纯净阅读按钮 3px 圆角描边。
- **页脚**：超大衬线站名改成仅描边空心字（`-webkit-text-stroke: 1px var(--line)`）。

## 移动端 44px 触控标准（`@media (pointer: coarse)` 全部强制）

| 元素 | 最小高度 |
| --- | --- |
| 首页联系方式（`.contact-chip`） | 44px |
| 归档年份（`.arc-year` / `.arc-years .arc-year` / `.year-pill`） | 44×44px |
| 标签（`.tag` / `.tag-pill` / `.chip` / `.post-cat` / `.arc-cat` / `.pin-chip` / `.type-badge` / `.ver-badge`） | 44px |
| 分类筛选（`.arc-filter` / `.tax-item a` / `.tags-cloud a`） | 44px |
| 导航 / 顶栏按钮 / Dock / 回到顶部 / 灯箱关闭 | 44px |
| 按钮类（`.btn` / `.btn-sm` / `.focus-toggle` / `.tech-tab` / `.share-btn` / 作者链接） | 44px |
| 次级链接（`.sec-link` / `.hl-all` / 页脚链接 / 面包屑 / 目录 / 搜索框） | 44px |
| 标题链接（`.post-title a` / `.tl-title a` / `.page-desc a`） | 44px |

正文段落里的行内链接不抬行高（正常例外）。

## 验收口径（数字）

`D:\PROJECT_DOUBAO\_shots\auto\shot-editorial.mjs`（1440×900 桌面 + 390×844 触屏，18 页）：横向溢出 0、`pageerror` 0、`contactChip/tag/arcYear/arcFilter ≥ 44`；`check-touch-44.mjs` 扫描全站触控目标；截图与数据在 `_shots\raw\review-1231e\`。

## 不要做

- 不要把玻璃卡片、渐变按钮、全圆角胶囊、渐变标题搬回来。
- 不要把顶部改回居中横向胶囊导航（桌面端导航是左侧竖排 rail）。
- 不要恢复卡通体；不要压缩壁纸到发黑；不要降低行高或行宽。
- 新组件先复用 token，不新增一次性十六进制颜色；新交互在触屏下必须 ≥44px。
