# DoMyself

个人博客，Astro 7 静态站 + 工程终端风格。

- 线上地址：https://domyself-blog.pages.dev（暂用 Cloudflare Pages 默认域名，未绑定自定义域名）
- 仓库：https://github.com/whjytmm996/domyself-blog

## 本地命令

环境要求：Node.js 22.23.2+、pnpm 9+。

> 版本说明：当前锁定 `astro@7.3.8`。Astro 7.4+ 要求 Node ≥ 22.23.4，本机是 22.23.2；升级 Node 后可执行 `pnpm up astro` 解禁。

```bash
pnpm install
pnpm dev      # 本地开发 http://localhost:4321
pnpm build    # 输出 dist/ 并自动生成 pagefind 搜索索引
pnpm preview  # 预览构建产物
pnpm index    # 仅重建搜索索引（改完 dist 后手动用）
pnpm deploy   # 构建并发布到 Cloudflare Pages（需本机已 wrangler login）
```

## 交互

- `Ctrl/⌘ + K`：命令面板（导航命令 + Pagefind 全文搜索，↑↓ 选择，Enter 打开，Esc 关闭）
- `/search/`：Pagefind 搜索页（仅构建后可用，dev 模式下无索引）
- 归档页：`↑ ↓` 或 `j k` 移动，`Enter` 打开
- 文章页：顶部阅读进度条、代码块一键复制
- 深浅色切换，选择存入 localStorage

## 目录结构

```
src/
├── components/PostList.astro  文章列表组件
├── content/posts/       Markdown 文章
├── layouts/BaseLayout.astro
├── lib/posts.ts         文章排序、阅读时长、标签/分类统计与链接
├── pages/
│   ├── index.astro      首页
│   ├── archive.astro    归档（含键盘导航）
│   ├── tags/            标签索引 + /tags/[tag]/
│   ├── categories/      分类索引 + /categories/[category]/
│   ├── search.astro     Pagefind 搜索页
│   ├── posts/[...slug].astro   文章详情（进度条、复制代码、上下篇）
│   ├── about.astro
│   ├── 404.astro
│   └── rss.xml.js
├── scripts/palette.ts   命令面板 Ctrl/⌘+K
├── styles/global.css    design tokens 与全局样式
└── content.config.ts    文章 schema
```

## 新增文章

在 `src/content/posts/` 新建 `.md`，frontmatter：

```yaml
---
title: 标题
published: 2026-12-18
description: 一句话摘要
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

等价于 `pnpm build && pnpm dlx wrangler pages deploy dist --project-name=domyself-blog --branch=main`。

- 仓库尚未接 Cloudflare 自动构建；要 push 自动上线：Dashboard → Pages 项目 → Settings → Builds & deployments → Connect to Git
- `pnpm-lock.yaml` 暂未纳入 Git（本地通过 `.git/info/exclude` 忽略），配好 Git 凭据后 `git push` 即可补上
- `src/pages/about.astro` 里的联系方式等资料待替换

## 换正式域名时

1. 域名接入 Cloudflare 后，在 Pages 项目 Custom domains 绑定。
2. 改 `astro.config.mjs` 的 `site` 与 `public/robots.txt` 的 Sitemap 为新域名。
3. `pnpm deploy`。

## 回滚

- Cloudflare Pages 控制台 Deployment 列表可回滚到任意历史版本。
- 本地保留的 `dist/` 可随时用 `wrangler pages deploy dist --project-name=domyself-blog --branch=main` 重新上传。
