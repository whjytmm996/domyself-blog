# DoMyself

个人博客 · 赛博雷雨夜景 + 玻璃拟态（Starlight Glass）视觉。全屏原创雨夜都市壁纸 + 斜雨粒子 + 偶发轻闪电 + 双层 Web Audio 雨声。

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

`pnpm admin` 启动仅监听 `127.0.0.1` 的本地后台（`scripts/admin.mjs` + `scripts/admin-ui.html`，零外部依赖）：

- **文章**：新建 / 编辑 / 删除 `src/content/posts/*.md`（标题、日期、分类、标签、摘要、封面、草稿/置顶、Markdown 正文），编辑器内可上传图片到 `public/images/` 并自动插入
- **站点设置**：可视化改 `src/data/site.json`（站点名、站长、签名、简介、TG / 微信 / 邮箱 / GitHub、开始计时时间）
- **发布上线**：一键执行 `pnpm build` → `wrangler pages deploy`，可选同步 `git commit + push`
- 后台只改本地文件；不点「发布上线」不会影响线上。默认端口 `4319`（`4310` 可能被本机其他程序占用）

## 站点配置与内容

- 站点资料集中在 `src/data/site.json`（首页 Hero、关于页、侧边栏、命令面板都从这里读）
- 示例文章已全部清空；首页 / 归档 / 侧边栏 / 分类标签均有空状态文案
- 背景：`public/images/hero-bg.jpg`（赛博雷雨都市夜景，1920×1080），叠层在 `src/styles/global.css` 的 `--overlay` / `.bg-image`，默认暗色主题
- 雨声电台：Web Audio 双层滤波白噪声（低频 520Hz lowpass + 高频 1.1k–6.5kHz bandpass），诊断：播放后 `<html data-rain-rms>` > 0 且 `data-rain-state=running` 即表示有真实音频信号输出

## 页面与功能

- 首页：全屏壁纸 Hero（问候语、头像、三条联系方式胶囊、社交 Dock、吉祥物、飘落粒子 Canvas）
- 侧边栏：联系我 / 站点统计（实时访问）/ 今日一言 / 日历与时间进度 / 分类标签 / 雨声电台（Web Audio 实时合成，无音频文件）
- 子页面：`/archive/`、`/tags/`、`/categories/`、`/search/`、`/about/#contact`、`/posts/[slug]/`、404、RSS、sitemap
- 交互：`Ctrl/⌘ + K` 命令面板（导航 + 联系方式 + Pagefind 全文搜索）；归档页 `↑ ↓` / `j k` 移动、`Enter` 打开；文章页顶部阅读进度条、代码块一键复制；深浅色切换（记忆到 localStorage）
- 移动端：悬浮底部 Dock（首页滑出 Hero 后出现）；联系方式在 Hero 中为纵向大按钮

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

## 目录结构

```
functions/api/views.js     访问统计 API（Pages Functions + D1）
wrangler.toml              Pages 配置与 D1 绑定
public/images/             原创插画素材（Hero 壁纸、头像、吉祥物、文章封面）
scripts/admin.mjs          本地 admin 后台服务（Node 内置模块，仅 127.0.0.1）
scripts/admin-ui.html      本地 admin 后台前端
src/data/site.json         站点可配置资料（名称/签名/联系方式/开始时间）
src/
├── components/PostList.astro  封面文章卡片列表
├── components/Sidebar.astro   侧边栏组件（联系我 / 统计 / 一言 / 日历 / 雨声电台）
├── content/posts/       Markdown 文章
├── layouts/BaseLayout.astro   全局壳：背景舞台、顶栏、页脚、移动 Dock、命令面板、统计与交互脚本
├── lib/posts.ts         文章排序、阅读时长、字数、标签/分类统计与链接
├── pages/               首页、归档、标签、分类、搜索、文章页、关于、404、rss
├── scripts/palette.ts   命令面板 Ctrl/⌘+K
├── styles/global.css    星光玻璃 design tokens 与全局样式
└── content.config.ts    文章 schema（含 cover 封面字段）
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
```

## 发布

当前为 wrangler 直传 Cloudflare Pages（项目 `domyself-blog`，生产分支 `main`）：

```bash
pnpm deploy
```

等价于 `pnpm build && pnpm dlx wrangler pages deploy dist --project-name=domyself-blog --branch=main`（`wrangler.toml` 已声明 `pages_build_output_dir = "dist"` 与 D1 绑定，functions 会自动打包上传）。

- 仓库尚未接 Cloudflare 自动构建；要 push 自动上线：Dashboard → Pages 项目 → Settings → Builds & deployments → Connect to Git
- `pnpm-lock.yaml` 暂未纳入 Git（本地通过 `.git/info/exclude` 忽略）
- 参考站 rainzt.cn 的公开素材（二次元壁纸、角色、歌曲）均未使用；本站图片为原创生成，雨声为 Web Audio 实时合成

## 换正式域名时

1. 域名接入 Cloudflare 后，在 Pages 项目 Custom domains 绑定。
2. 改 `astro.config.mjs` 的 `site` 与 `public/robots.txt` 的 Sitemap 为新域名。
3. `pnpm deploy`。

## 回滚

- Cloudflare Pages 控制台 Deployment 列表可回滚到任意历史版本。
- 本地保留的 `dist/` 可随时用 `wrangler pages deploy dist --project-name=domyself-blog --branch=main` 重新上传。
- 访问统计数据在 D1 `domyself-views`，回滚页面不影响计数；需要清零见上方命令。