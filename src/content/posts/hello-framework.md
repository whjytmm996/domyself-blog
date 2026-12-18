---
title: 站点框架搭建完成
published: 2026-12-18
description: 从终端控制台到星光玻璃：DoMyself 的新视觉、联系方式页与本站访问统计的上线记录。
cover: /images/cover-framework.jpg
category: 建站
tags: [Astro, 建站]
pinned: true
---

这是 DoMyself 的第一篇文章，用来验证整套骨架能跑通。

## 已完成

- Astro 7 静态构建，Markdown 内容集合
- 首页终端式首屏 + 最近文章列表
- 归档页按年份分组
- 文章详情页：阅读进度条、代码块一键复制
- 深浅色切换（记忆到 localStorage）
- RSS 与 sitemap

## 文本与代码样式检查

> 物物而不物于物，念念而不念于念。

```bash
pnpm install
pnpm dev
pnpm build
```

行内代码 `src/content/posts/` 用于存放文章。