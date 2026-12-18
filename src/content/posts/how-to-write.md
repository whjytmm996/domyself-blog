---
title: 怎么写一篇新文章
published: 2026-12-17
description: 新增文章的目录位置与 frontmatter 字段说明，包括封面图 cover 的写法。
cover: /images/cover-writing.jpg
category: 指南
tags: [写作, Astro]
---

在 `src/content/posts/` 下新建一个 `.md` 文件，文件名就是文章 URL。

## frontmatter 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| title | 是 | 文章标题 |
| published | 是 | 发布日期，如 2026-12-18 |
| description | 是 | 摘要，列表页展示 |
| cover | 否 | 封面图，放 `public/images/` |
| category | 否 | 分类，默认「随笔」 |
| tags | 否 | 标签数组 |
| pinned | 否 | 是否置顶 |
| draft | 否 | true 时构建不输出 |