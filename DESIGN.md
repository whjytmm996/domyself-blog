# DoMyself 设计系统 · 星河晨雾（Aurora Glass）

v2.9.7 起生效。实现集中在 `src/styles/aurora.css`（在 `global.css` 之后加载，只覆盖不改旧文件；回滚 = 删 `BaseLayout.astro` 的 import + 删本文件）。

> 历史：v2.9.6「灯下手记」（窄墨色、去圆角、去渐变）已由 `fee53b6` 回滚，不再作为方向；它的分支留在 `backup-v2.9.6-45ececa`。

## 方向

保留站点核心资产：星夜 / 雨夜壁纸、星屑雨声、开场幕布、玻璃卡片。
界面走**晨雾极光**：深蓝底 + 柔和玻璃，主色从「天蓝 → 丁香 → 暖杏」过渡；比上一版更宽、更松、更亮，读长文不累。

## 颜色（语义 token，定义在 `aurora.css` 顶部）

| 角色 | 深色 | 浅色 | 用法 |
| --- | --- | --- | --- |
| `--bg` | `#0a0f1e` | `#f2f5fc` | 页面底色 |
| `--ink` / `--ink-2` / `--muted` | `#f2f4ff` / `#cfd5ee` / `#97a0c4` | `#171c30` / `#3a4360` / `#626c8e` | 标题 / 正文 / 元信息 |
| `--accent` | `#8fc6ff`（天蓝） | `#2f6fd6` | 链接、当前筛选、图标 |
| `--accent-2` | `#b1a3ff`（丁香） | `#6b5bd6` | 次要点缀 |
| `--accent-3` | `#ffc59a`（暖杏） | `#b86a2a` | 提醒、心形等小点缀 |
| `--grad` | `linear-gradient(100deg,#8fc6ff,#a99cff 55%,#ffc59a)` | `linear-gradient(100deg,#4a8ff0,#7a6ce8 55%,#e08a4e)` | 仅用于徽标/主按钮/小图标底/进度条 |
| `--glass` / `--glass-2` | 深蓝 56% / 84% | 白 84% / 95% | 卡片与浮层 |
| `--glass-border` / `--line` | 浅蓝紫 16% / 14% | 蓝 12% / 14% | 发丝描边与分隔线 |
| `--btn-ink` | `#0b1020` | `#ffffff` | 渐变底上的文字 |

- 大标题不再用高饱和紫蓝粉渐变：深色用 `#eef1ff → #b9d2ff → #c9b8ff` 浅阶渐变，浅色用 `#1b2342 → #2f55a8 → #6b4fd0` 深阶渐变。
- 壁纸只压一点亮度（深色 `saturate(1.02) brightness(.95)`，浅色 `saturate(.9) brightness(1.04)`），不再压暗到发闷。
- `html[data-theme]` 声明 `color-scheme`，`theme-color` 按深浅色分别给值。

## 字体

- 停用站酷快乐体（`--font-kuaile` 指向 `--font-display`），标题统一展示黑体（Space Grotesk + 系统中文字体）。
- 首页 `h1`：`clamp(54px, 7.2vw, 92px)` / 700 / `-0.04em`。
- 子页标题：`clamp(34px, 4.6vw, 52px)` / 700；区块标题 21px / 650；`prose h2` 25px / 650。
- 正文：15.5px；文章正文 16.5px / 行高 1.9；日期、统计等宽数字 `tabular-nums`；`h1–h4` 使用 `text-wrap: balance`。

## 布局

- 全站内容宽：`--max: 1240px`，侧栏 344px，间距 26px；仅 ≥1081px 启用两栏。
- 子页统一列宽 1040px（`.page-hero` / `.narrow` / `.guestbook` / `.pfx` 同宽同边距）：左对齐页头 + 小面包屑胶囊（`DoMyself / 归档`），标题下最多两行说明。
- 面板 22px 圆角、内边距 28px；卡片悬停上移 2px；玻璃只留一层 `blur(18px)`。
- 顶栏两条 16px 圆角玻璃条；当前页导航 = `--chip` 底 + 内描边，不用实心色块。
- 按钮：主按钮 = 墨色面板（首页 CTA）或极光渐变（联系/表单类 `.btn-primary`），次按钮 = 玻璃底 + 发丝描边；圆角 12px。
- 标签与徽标保留圆润胶囊；图标底座统一为 `--grad-soft` 轻底 + 极光色描线，不用彩色纯渐变方块，不用 emoji 图标。

## 移动端 44px 触控标准（`@media (pointer: coarse)`）

| 元素 | 最小触控高度 |
| --- | --- |
| 首页联系方式（`.contact-chip`） | 44px |
| 归档年份（`.arc-year`） | 44×44px |
| 标签（`.tag` / `.tag-pill` / `.chip` 等） | 44px |
| 分类筛选（`.arc-filter` / `.tax-item a` / `.tax-cat`） | 44px |
| 按钮类（`.btn` / `.btn-sm` / `.focus-toggle` / `.tech-tab` / `.share-btn` / 作者联系方式） | 44px |
| 其他（页脚链接、面包屑、目录、搜索框、回到顶部、弹层关闭） | 44px |
| 顶栏按钮 / 独立 Dock / 移动 Dock | 44px |
| 导航链接（宽屏触屏） | 44px |
| 次级链接（.sec-link / .hl-all / 页脚链接 / 阅读更多） | 44px |

## 验收口径（数字）

用 `D:\PROJECT_DOUBAO\_shots\auto\shot-aurora.mjs` 在 1440×900（桌面）与 390×844（`hasTouch: true`）抓 18 个页面：横向溢出 = 0、`pageerror` = 0、`contactChip/tag/arcYear/arcFilter` 最小高度 ≥44；全站可点控件用 `check-touch-44.mjs` 排查，低于 44px 的只剩正文段落里的行内链接（不改变行高，属正常例外）；截图落 `_shots\raw\review-1231d\`。

## 不要做

- 不要再把页头与正文收成 920px 窄条；不要恢复 8px 小圆角与纯墨色按钮的「死板」组合。
- 不要把壁纸压到发灰；不要把渐变重新铺到标题与导航实心块上。
- 移动端任何标签/年份/联系方式点击区不许低于 44px。
- 新组件先复用 token，不新增一次性颜色。
