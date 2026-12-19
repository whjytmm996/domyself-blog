---
title: "v1.0.0 站点上线：星光玻璃初版"
published: 2026-12-16T09:00:00+08:00
description: "DoMyself 从零搭建并上线：全屏壁纸 Hero、毛玻璃卡片、侧边栏组件、Pagefind 搜索与 Cloudflare D1 自建访问统计。"
category: 技术博客
tags: [站点搭建]
changeType: 站点初始化
version: v1.0.0
cover: "/images/covers/v1-0-0.jpg"
---

## 这次做了什么

- 用 **Astro 7** 重写整站：静态输出 + Cloudflare Pages 托管，未买域名，先用 `domyself-blog.pages.dev`。
- 确定「星光玻璃」视觉：全屏壁纸 Hero、居中头像、联系方式胶囊、侧边栏组件（联系我 / 站点统计 / 今日一言 / 日历与时间进度 / 分类标签 / 雨声电台）。
- 搜索用 **Pagefind**，控制台用 `Ctrl / ⌘ + K` 命令面板统一入口。
- 自建访问统计：Cloudflare Pages Functions + D1，站长访问 `?self=1` 后不计入访问。
- 素材全部原创生成或 Web Audio 合成，没有盗用参考站 rainzt.cn 的公开图片与歌曲。

## 踩坑记录

- `pnpm-lock.yaml` 未纳入 Git，需要忽略以免污染提交。
- GitHub 首次推送遇到 curl 28 超时，重试后成功。