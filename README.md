# DoMyself

个人博客 · 深色星夜太空舱 + 浅色雨后窗景，玻璃拟态（Starlight Glass）视觉。深色全站统一星空舱底图 + 星尘/流星/点击星屑，浅色走雨后都市窗景 + 斜雨。

- 线上地址：https://domyself-blog.pages.dev（暂用 Cloudflare Pages 默认域名，未绑定自定义域名）
- 仓库：https://github.com/whjytmm996/domyself-blog
- 联系方式（已上线在首页 Hero、侧边栏、关于页、页脚）：Telegram [@Nice_598](https://t.me/Nice_598) · 微信 `nice598_`（点击复制） · 邮箱 `whjytmm99@gmail.com`

## 本地命令

环境要求：Node.js 22.23.2+、pnpm 9+。

> 版本说明：当前锁定 `astro@7.3.8`。Astro 7.4+ 要求 Node ≥ 22.23.4，本机是 22.23.2；升级 Node 后可执行 `pnpm up astro` 解禁。

```bash
pnpm install
pnpm dev      # 本地开发 http://localhost:4321
pnpm build    # 输出 dist/ 并自动生成 pagefind 搜索索引
pnpm preview  # 预览构建产物（不含 /api/views 函数）
pnpm index    # 仅重建搜索索引（改完 dist 后手动用）
pnpm deploy   # 构建并发布到 Cloudflare Pages（需本机已 wrangler login）
pnpm admin    # 本地可视化后台 → http://127.0.0.1:4319（端口可用 ADMIN_PORT 改）
```

## 本地后台（admin）

`pnpm admin` 启动仅监听 `127.0.0.1` 的本地后台（`scripts/admin.mjs` + `scripts/admin-ui.html`，零外部依赖）。

> **不想敲命令**：直接双击项目根目录的 `打开后台.bat`（桌面快捷方式「DoMyself 后台」同样效果）——会自动启动后台并打开浏览器 `http://127.0.0.1:4319`；已在运行则直接开浏览器。弹出的黑色窗口别关，关掉后台就停了。脚本依赖全局 pnpm：`npm install -g pnpm`。

- **文章（v2.4.0 收藏夹 + 标签规范化）**：左栏是「文章收藏夹」——全部文章 + 按类型（`src/data/taxonomy.json`）分文件夹，带篇数，新建时选类型后落进对应文件夹；更新日志下多一排「按更新类型看」（功能更新 / Bug 修复 / 体验优化 / 站点初始化）筛选。标签不再手打：按「站点模块 / 视觉与动效 / 技术栈 / 工作与生活」分组点选，最多 6 个，也可以输入新标签「加入标签池并选上」。新建 / 删除类型走侧栏输入框（更新日志不可删、有文章的类型不可删）；更新类型走下拉，版本号只在更新日志时出现；**文件名和 Slug 自动生成**（更新日志优先用版本号 → `更新日志/v2-4-0`，其他用标题，保留中文、符号压成 `-`，重名自动 `-2`…），编辑器顶部实时显示「归属 / 话题 / 将保存为 → URL」，要改也能在「高级」里自己填。保存后编辑器锁定当前文件并高亮列表。编辑器内可上传正文图片自动插入、「上传封面」一键填入（均可传到 `public/images/`）
- **文章 URL（v2.4.0 修复）**：`src/content.config.ts` 的 `generateId` 改为保留中文（`[^\p{L}\p{N}_/-]+`），中文标题文章从 `/posts/-/` 恢复为 `/posts/海外业务/`；标签清零重复元标签后 `/tags/` 只保留 26 个话题标签
- **站点设置**：可视化改 `src/data/site.json`（站点名、站长、签名、简介、**头像**、TG / 微信 / 邮箱 / GitHub、开始计时时间、**下一站名称 / 日期**、版本号、近况、首页公告、**首页动态壁纸三项 `heroVideo` / `heroVideoMobile` / `heroVideoLight`**）；「换头像」选图后自动上传到 `public/images/avatar-<时间戳>.<ext>` 并保存 `avatar` 字段，全站（首页大头像、顶栏、侧边栏、关于页、文章版权卡）统一跟着变；「首页动态壁纸」三个槽位各有上传按钮（`POST /api/upload-video?name=原文件名`，原始二进制，≤24MB，仅 `.mp4`/`.webm`，落 `public/videos/`），传完自动填路径并保存；保存时会校验头像路径（必须 `/images/` 下图片）、动态壁纸路径（只认 `/videos/` 下 `.mp4`/`.webm`，留空合法）与日期格式（`YYYY-MM-DD`）
- **文章评论**：直接读写线上 D1 `comments` 表（列出最新 200 条、按文章筛选、单条删除）；删除立刻生效，不需要再发布
- **访问统计**：只读查看线上 D1 `counters` / `visitors`：本站访问、本站访客、今日访问 / 访客、最近 14 天按日数据、浏览量前 10 的页面
- **发布上线**：一键执行 `pnpm build` → `wrangler pages deploy`，可选同步 `git commit + push`
- **留言管理**：直接读写线上 D1 `messages` 表（列出最新 200 条、单条删除）；删除立刻生效，不需要再发布。依赖本机 wrangler 登录态，token 过期时先执行一次 `pnpm dlx wrangler login`
- 后台只改本地文件（留言管理除外，它直连线上库）；不点「发布上线」不会影响线上。默认端口 `4319`（`4310` 可能被本机其他程序占用）

## 站点配置与内容

- 站点资料集中在 `src/data/site.json`（首页 Hero、关于页、侧边栏、命令面板都从这里读）
- 示例文章已全部清空；首页 / 归档 / 侧边栏 / 分类标签均有空状态文案
- 背景：深色主题用 `site.json` 的 `heroPoster`（v2.2.0 起全站生效：首页 + 所有子页；未配置时回退 `public/images/hero-bg.jpg`），浅色主题用 `public/images/hero-bg-light.jpg`（均为 1920×1080），`position: fixed` 全屏固定铺满，遮罩叠加见 `src/styles/global.css` 的 `--overlay` 与 `.bg-image`
- 首页动态壁纸（视频，可选）：`site.json` 的 `heroVideo`（桌面·深色）、`heroVideoMobile`（手机竖屏，可选）、`heroVideoLight`（浅色主题，可选），文件放 `public/videos/`。`BaseLayout.astro` 在背景舞台里、`.bg-image` 之上、`.bg-veil` 与 `#fx` 之下渲染 `.bg-video`（`preload="none"` + 静音循环 + `canplay` 后淡入）；`index.astro` 脚本负责选片源（深色：手机版优先否则桌面版；浅色：只认 `heroVideoLight`，没配就回退静态浅色壁纸）、`IntersectionObserver` 滚出 Hero 暂停、`visibilitychange` 暂停、主题切换换源、加载失败 toast 并回退静态、Hero Dock 第五个按钮开关（`localStorage.ds_hero_video`），`prefers-reduced-motion` / `saveData` 直接不加载。规格建议 1920×1080、8–20 秒无缝循环、无声、mp4 优先、≤24MB（CF Pages 单文件上限 25MiB）
- 开场幕布（仅首页）：`#home-intro`（`index.astro` 内联标记 + `global.css` 的 `.home-intro*`）。上下两块场景从屏幕外合拢 → 横带拉出 → `Do` / `Myself` 左右滑入 → 头像弹出 → 标题下星轨手写线逐段画出并收笔点星（SVG `pathLength=1` + `stroke-dashoffset`）→ 打字机逐字敲出签名句（`site.json` 的 `sign`，带闪烁光标，52ms/字）→ 左下 `DOMYSELF.PAGES.DEV`、右下进度计数 `000→100`（3.2s 缓动）→ 到点后幕布淡出缩放，同时外层 `#intro-burst` 画布从标题中心炸开星屑与一圈星环（约 1.25s，`prefers-reduced-motion` 不画）；点一下任意处 / Esc 跳过；「以后不放了」写 `localStorage.ds_intro=off`；Hero 底部「重看开场」按钮手动回放（会重置计数与打字）；开场期间 `html.intro-on` 会冻住 Hero 进场动画并锁滚动；`prefers-reduced-motion` 直接跳过且点重看会 toast 提示；v2.3.0 修正了 `.home-intro.is-leaving` 缺 `display:flex` 导致退场动画从没播出来的问题
- 背景氛围特效（`BaseLayout.astro` 的 `#fx` Canvas，随 `<html data-fx>` 切换，v2.1.0 起双模式）：
  - **雨夜 `rain`**：斜雨 + 远处闪电 + 光标柔光 + 点击涟漪/闪电；浅色主题固定走雨夜（浅色背景是雨后窗景）
  - **星夜 `star`**：上浮星尘 + 柔光光斑 + 隔几秒一颗流星 + 点击炸一簇星屑/星环/极轻提亮，光标划过星尘会被轻轻带偏；v2.2.0 起深色全站（首页与所有子页）生效
  - 模式来源：`site.json` 的 `fxMode`（`star` / `rain` / 留空自动：有动态壁纸或首帧→星夜，否则雨夜）；v2.2.0 起子页不再固定回退雨夜城图，与首页共用 `heroPoster` 与星夜特效；浅色仍固定 `rain`
  - 视差同时驱动 `.bg-image` 与 `.bg-video`（两者共用 `--bg-x/--bg-y`）；提示文案/开场副标题/欢迎卡尾部按 `data-fx` 显示雨夜或星夜版本（`[data-fx-copy]`）
- 首页动态壁纸首帧 `heroPoster`（v2.1.0，v2.2.0 起全站生效）：`site.json` 的 `heroPoster`（`/images/` 下图片）。深色在视频加载前先用它铺 `.bg-image` 不闪回旧雨夜图、所有子页深色背景也用它，开场幕布 `.home-intro__scene` 也用它（`--hero-poster` / `--intro-bg`，head 里 `preload` 该图）；后台传桌面版视频时自动截约 10% 处一帧上传并填写
- 子页可读性（v2.2.0）：`.page-hero::before` 加径向 scrim（深色压暗 / 浅色压白），深色 `.page-title` 用亮阶渐变 `#b9a8ff → #7fe3ff → #ffa6d9`，浅色 `.page-title` 改纯墨蓝 `#16182f`，`--ink-2` 深色 `#d0cde8` / 浅色 `#343a5c`；`.tech-summary` 统计行加玻璃底。实测深色副标题 8.0–11.7:1、标题最差色段 ≥4.65:1，浅色副标题 ≈10:1、标题 ≈15:1
- 浅色主题（v2.2.0 提质）：`--ink #16182f` / `--ink-2 #343a5c` / `--muted #5a6086`，白玻璃 `.86/.95`，阴影改中性靛蓝去粉；首页 `.hero-name` 浅色换深阶渐变 `#3f37d6 → #0b6e96 → #b02a72`；浅色背景图降饱和、遮罩换中性白
- 字体系统（v2.6.0）：中文展示字用站酷快乐体 ZCOOL KuaiLe（`@fontsource/zcool-kuaile` 本地自托管，只引 400 字重，按 unicode-range 分片按需加载），落在首页签名、开场打字机、页标题、区块标题、文章卡片标题、侧栏小标题、正文 h2、文章封面标题、关于页标题、项目名、时间线标题与公告抬头；正文拉丁字符用 Inter Variable（`@fontsource-variable/inter`），中文回退 PingFang SC / 微软雅黑；英文品牌、统计数字、年份日期继续 Space Grotesk Variable，代码保持 JetBrains Mono Variable。新增 `--font-kuaile` token，v2.6.0 覆盖样式集中在 `global.css` 末尾（含 ≤640px 字号收敛）；要回滚删末尾样式块 + `BaseLayout.astro` 里对应 import 即可
- 文章封面（v2.7.0）：18 篇更新日志封面统一在 `public/images/covers/v1-0-0.jpg` … `v2-7-0.jpg`，1200×675 JPEG（q84 progressive，单张 47–248KB，合计 1.97MB），素材来自本机壁纸库抽帧和平时的图片裁切；各文章 frontmatter 的 `cover:` 填对应路径，PostList 卡片 / 文章页顶部 / `og:image` 自动取用；`.article-cover::after` 底部遮罩 0.82 保证亮图上的白标题可读；生成与裁切脚本在本地 `D:\PROJECT_DOUBAO\_shots\auto\make-covers-v27.py`
- 更新日志板块（v2.8.0）：更新日志独立分类（`src/data/taxonomy.json` 的 `更新日志`，`log: true`），目录 `src/content/posts/更新日志/`，URL 继续映射 `/posts/tech/...`；导航 / 页脚 / 移动 Dock / 命令面板 / 首页入口统一叫「更新日志」；各分类补齐内容
- 作品集补上「底稿」（v2.8.1）：`/projects/` 首位新增 `dibao`（在线版 https://dibao-ah9.pages.dev/ ，仓库 https://github.com/whjytmm996/dibao ），新增专属封面 `public/images/projects/dibao-cover.jpg` 与 4 张 1280×800 展示图（`dibao-today/deck/spine/dark.jpg`，由 `_shots/auto/make-dibao-assets.py` 用仓库 `screenshots/v29` 真实界面合成）；新增项目文章 `src/content/posts/dibao-record-system.md`，`showcase-github-projects.md` 同步补底稿段落与链接
- 欢迎卡（仅首页）：Hero 顶部浮卡 `[data-welcome]`，问候语 + 日期 + 本机到访次数（`localStorage.ds_visits`），开场结束后淡入；点 × 记 `ds_welcome_day`（YYYY-MM-DD），当天不再弹
- 雨夜互动：光标移动触发背景视差与柔光，点击/轻触非交互区域触发闪电微光与扩散涟漪；雨声电台为 Web Audio 双层滤波白噪声（低频 520Hz lowpass + 高频 1.1k–6.5kHz bandpass），诊断：播放后 `<html data-rain-rms>` > 0 且 `data-rain-state=running` 即表示有真实音频信号输出

## 页面与功能

- 首页：开场幕布 + 到访欢迎卡 + 全屏壁纸 Hero（头像、三条联系方式胶囊、社交 Dock、吉祥物、雨幕 Canvas、可选动态壁纸视频）；主列顶部显示「欢迎来访者」公告卡片（文案读 `site.json` 的 `announcement`，留空不显示；访客手动关闭后本机记住，改了文案会重新出现）；头像下方的小状态条读 `site.json` 的 `status`（后台「近况」）；v2.5.0 起文章主列表只放非「更新日志」文章（`pinned: true` 置顶在前），最新 3 条更新日志收成卡片下方「最近更新」窄带 + 全部日志入口
- 侧边栏：联系我 / 站点统计（实时访问）/ 今日一言 / 最近留言（v2.5.0，拉 `/api/messages` 最新 3 条，点进直达 `/guestbook/#msg-<id>` 并高亮对应楼层；接口失败或暂无留言时静默隐藏）/ 日历与时间进度（含「距离下一站 · 名称 还有 N 天」倒计时，读 `site.json` 的 `nextStopName` / `nextStopDate`，日期留空不显示；当天显示「就是今天」，过完显示「已过 N 天」）/ 分类标签 / 雨声电台（Web Audio 实时合成，无音频文件）/ 站点信息（构建平台、版本、许可、构建时间 + 随机看一篇）；文章页额外在顶部显示「文章目录」
- 子页面：`/projects/`（作品集，真实截图 + GIF 演示）、`/archive/`、`/tech/`（更新日志更新日志，可按时间 / 按类型切换）、`/guestbook/`（留言板）、`/tags/`、`/categories/`、`/search/`、`/about/#contact`、`/posts/[slug]/`、404、RSS、sitemap
- 文章分类：`src/content/posts/更新日志/` 专放版本更新与 Bug 修复日志（frontmatter 支持 `changeType` 与 `version`）；另有「项目作品」展示文章
- 文章评论：`functions/api/comments.js` + D1 `comments` 表；前端组件 `src/components/Comments.astro`（挂在文章页底部，样式复用留言板 `gb-*`）。`GET /api/comments?post=<文章id>` 取该文章最新 100 条；`POST /api/comments` 提交 `{ post, name, content, website }`（`website` 为蜜罐）。校验与留言板一致：昵称 1–20 字、正文 2–300 字、同 IP 每分钟最多 3 条、10 分钟内同文重复拦截
- 留言板：`functions/api/messages.js` + D1 `messages` 表；前端在 `src/pages/guestbook.astro`，含留言须知、字数统计、昵称记忆、蜜罐字段与前后端双重校验（昵称 1–20 字、正文 2–300 字、同 IP 每分钟最多 3 条、10 分钟内重复内容拦截）
- 头像：默认赛博雨夜风格 `public/images/avatar-cyber.jpg`（512×512，配旋转霓虹光环），路径读 `site.json` 的 `avatar`（后台「换头像」可改，留空或字段缺失时回退到默认图）；`hero-bg.jpg` 为赛博雷雨背景（1920×1080）
- 作品集：`src/pages/projects/index.astro`，项目数据内联在文件顶层数组里；素材在 `public/images/projects/`（`quiz.gif`、`site.gif`、`dibao-cover.jpg` + 12 张 1280×800 展示图）。截图流程：Chrome headless `--window-size=1440,900 --hide-scrollbars --virtual-time-budget=4000` 抓 PNG → PIL 缩到 1280×800 存 JPEG（q82）→ 同组帧拼 GIF（1000×625、64 色、1400ms/帧、`dither=NONE`、`disposal=2`）。v2.5.0 起每个项目的 GIF + 4 张截图组成一组，点开站内灯箱（`src/components/Lightbox.astro`：左右按钮 / `← →` 键切换、`n / 总数` 计数、图注、点大图切原始尺寸、Esc 或点遮罩关闭、底部保留「在新标签页打开原图」）
- 交互：`Ctrl/⌘ + K` 命令面板（导航 + 联系方式 + Pagefind 全文搜索）；归档页 `↑ ↓` / `j k` 移动、`Enter` 打开；文章页顶部阅读进度条、代码块一键复制、自动目录与滚动高亮（窄屏为折叠目录）、标题悬停 `#` 锚点（点击复制本节链接）、正文图片灯箱（点击放大、点大图切换原始尺寸、Esc / 点遮罩关闭）、版权声明与分享（复制链接 / Telegram / 系统分享）、相关推荐（共享标签 ×2 + 同分类 ×1 打分取 3 篇）；文章底部独立评论区（D1 `comments`，和留言板同一套校验）；全站右下角「回到顶部」按钮（外圈为整页阅读进度环，滚动超约 0.9 屏后出现）；深浅色切换（记忆到 localStorage）；v2.5.0 起触屏（`hover: none` + `pointer: coarse`）显示触屏文案（首页提示 / 归档说明 / 命令面板底栏不再出现鼠标键盘词）；页面顶部有「跳到正文」skip-link，`<main id="main">`；`og:image` 默认取当前星夜首帧，文章页优先用文章封面
- 移动端：悬浮底部 Dock（首页滑出 Hero 后出现；v2.5.0 起下滑自动收起、上滑或停约 0.65s 再滑出，表单输入聚焦时自动让位）；联系方式在 Hero 中为纵向大按钮

## 访问统计（自建，不依赖第三方）

- 入口：`functions/api/views.js`（Cloudflare Pages Functions）+ D1 数据库 `domyself-views`（绑定名 `DB`，见 `wrangler.toml`）
- 表结构：`counters(key TEXT PRIMARY KEY, count INTEGER)`、`visitors(id TEXT PRIMARY KEY, first_seen TEXT, last_seen TEXT)`
- 指标：今日访客 / 今日访问 / 本站访客（按浏览器本地 ID 去重）/ 本站访问 / 本页浏览
- 站长模式（本人访问不计入）：访问一次 `https://domyself-blog.pages.dev/?self=1`，该浏览器会写入 `localStorage.ds_owner=1` 并永久跳过计数（页脚显示「站长模式 · 不计入访问」）；访问 `?self=0` 取消
- 数据查看/清零示例：

```bash
pnpm dlx wrangler d1 execute domyself-views --remote --command "SELECT * FROM counters ORDER BY count DESC"
pnpm dlx wrangler d1 execute domyself-views --remote --command "DELETE FROM counters; DELETE FROM visitors;"
```

## 留言板（D1 `messages` 表）

- 接口：`GET /api/messages` 返回最新 100 条留言与总数；`POST /api/messages` 提交留言（JSON：`{ name, content, website }`，`website` 为蜜罐字段，正常用户留空）
- 建表 SQL：

```sql
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at DESC);
```

- 查看 / 删除测试留言：

```bash
pnpm dlx wrangler d1 execute domyself-views --remote --command "SELECT id,name,content,datetime(created_at/1000,'unixepoch','+8 hours') AS t FROM messages ORDER BY id DESC LIMIT 20"
pnpm dlx wrangler d1 execute domyself-views --remote --command "DELETE FROM messages WHERE id = 1"
```

- 文章评论表（`comments`，建表 SQL）：

```sql
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post TEXT NOT NULL,
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  ip_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post, created_at DESC);
```

- 查看 / 删除评论：

```bash
pnpm dlx wrangler d1 execute domyself-views --remote --command "SELECT id,post,name,content,datetime(created_at/1000,'unixepoch','+8 hours') AS t FROM comments ORDER BY id DESC LIMIT 20"
pnpm dlx wrangler d1 execute domyself-views --remote --command "DELETE FROM comments WHERE id = 1"
```

## 目录结构

```
functions/api/views.js     访问统计 API（Pages Functions + D1）
functions/api/messages.js  留言板 API（GET / POST，含校验与限流）
functions/api/comments.js  文章评论 API（GET ?post= / POST，含校验与限流）
wrangler.toml              Pages 配置与 D1 绑定
public/images/             原创插画素材（Hero 壁纸、头像 avatar-cyber.jpg、吉祥物、文章封面）
public/videos/             首页动态壁纸视频（后台「站点设置」上传落这里；空目录靠 .gitkeep 占位）
scripts/admin.mjs          本地 admin 后台服务（Node 内置模块，仅 127.0.0.1；含 GET /videos/* 预览与 POST /api/upload-video）
scripts/admin-ui.html      本地 admin 后台前端
src/data/site.json         站点可配置资料（名称/签名/联系方式/头像/开始时间/下一站/版本号/近况/首页公告/动态壁纸四字段/首帧封面/特效模式 fxMode）
src/
├── components/PostList.astro  封面文章卡片列表（更新日志卡片显示类型与版本徽章）
├── components/Sidebar.astro   侧边栏组件（文章目录 / 联系我 / 统计 / 一言 / 日历 / 雨声电台 / 站点信息）
├── components/Comments.astro  文章评论区组件（D1 comments，复用留言板 gb-* 样式）
├── content/posts/       Markdown 文章（含 更新日志/ 更新日志目录）
├── layouts/BaseLayout.astro   全局壳：背景舞台、顶栏、页脚、移动 Dock、命令面板、统计与交互脚本
├── lib/posts.ts         文章排序、阅读时长、字数、标签/分类统计与链接
├── pages/               首页、归档、更新日志、留言板、标签、分类、搜索、文章页、关于、404、rss
├── scripts/palette.ts   命令面板 Ctrl/⌘+K
├── styles/global.css    星光玻璃 design tokens 与全局样式
└── content.config.ts    文章 schema（含 cover、changeType、version 字段与 更新日志/ 目录 ID 映射）
```

## 新增文章

在 `src/content/posts/` 新建 `.md`，frontmatter：

```yaml
---
title: 标题
published: 2026-12-18
description: 一句话摘要
cover: /images/cover-framework.jpg   # 可选，放 public/images/
category: 随笔
tags: [标签]
pinned: false
draft: false
---

# 更新日志更新日志额外字段（放在 src/content/posts/更新日志/ 目录下）
changeType: 功能更新   # 功能更新 | Bug 修复 | 体验优化 | 站点初始化
version: v1.2.0
```

- 更新日志用第一人称口语写（"干了啥、踩了啥坑、怎么测的"），不要写成表格报告体
- 站内文案避免模板腔和鸡汤：短句、口语、具体，能说"直接戳"就别写"欢迎通过以下方式取得联系"

## 发布

当前为 wrangler 直传 Cloudflare Pages（项目 `domyself-blog`，生产分支 `main`）：

```bash
pnpm deploy
```

等价于 `pnpm build && pnpm dlx wrangler pages deploy dist --project-name=domyself-blog --branch=main`（`wrangler.toml` 已声明 `pages_build_output_dir = "dist"` 与 D1 绑定，functions 会自动打包上传）。

- 仓库尚未接 Cloudflare 自动构建；要 push 自动上线：Dashboard → Pages 项目 → Settings → Builds & deployments → Connect to Git
- `pnpm-lock.yaml` 暂未纳入 Git（本地通过 `.git/info/exclude` 忽略）
- 站内未使用外部站点的公开素材；图片为自选壁纸裁切，雨声为 Web Audio 实时合成

## 换正式域名时

1. 域名接入 Cloudflare 后，在 Pages 项目 Custom domains 绑定。
2. 改 `astro.config.mjs` 的 `site` 与 `public/robots.txt` 的 Sitemap 为新域名。
3. `pnpm deploy`。

## 回滚

- Cloudflare Pages 控制台 Deployment 列表可回滚到任意历史版本。
- 本地保留的 `dist/` 可随时用 `wrangler pages deploy dist --project-name=domyself-blog --branch=main` 重新上传。
- 访问统计数据在 D1 `domyself-views`，回滚页面不影响计数；需要清零见上方命令。