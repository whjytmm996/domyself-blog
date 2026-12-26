---
title: "把作品摆上桌：底稿、刷题宝典和这座小站"
published: 2026-12-18T19:00:00+08:00
description: "把 GitHub 上公开的三个作品摆出来：只给自己用的记录系统「底稿」、单文件网络运维刷题宝典、以及这座 DoMyself 博客——各自解决什么问题、怎么打开就用、边界在哪，想找现成开源小工具的可以照着挑。"
category: 项目作品
tags: [GitHub, 运维, 开源]
cover: /images/cover-projects.jpg
pinned: true
---

写博客有个好处：作品做完了不用只躺在硬盘里，可以摆出来见见人。这篇整理一下我 GitHub 上目前公开的项目，顺带说明它们各自解决什么问题、边界在哪。

> 想直接看界面？去 [作品集](/projects/)，那里有每个项目的真实截图和动图演示。

## 底稿 · dibao

**仓库：** [whjytmm996/dibao](https://github.com/whjytmm996/dibao)  
**在线打开：** [dibao-ah9.pages.dev](https://dibao-ah9.pages.dev/)

一个只给自己用的「记录 → 回看 → 沉淀」系统。没有账号、社交和推荐流，打开只有三处：今天这一页用来写，右下角小圆点用来回看，最上面的日期当脊用来找。

- 底部输入条常驻，记一句、想法、待办都从这里进；`@某人` 会自动建人，提到时间会认成待办
- 回看是一天一副牌，最多七张；右滑做完，左滑推一天或放掉，不制造焦虑
- 内容分四层：流水、想法、人、经验；日记是原料，经验卡才是产品
- 纯网页、零构建、离线可用；数据只存本机 localStorage，可导出与恢复备份

细节我单独写了一篇：[底稿：只给自己用的记录系统](/posts/dibao-record-system/)。

## 网络运维刷题宝典 · ops-quiz

**仓库：** [whjytmm996/ops-quiz](https://github.com/whjytmm996/ops-quiz)  
**在线直接刷：** [whjytmm996.github.io/ops-quiz](https://whjytmm996.github.io/ops-quiz/)

这是我把运维知识做成的一套“工单驱动”练习：先看现场与用途，再学判断和命令，最后进实验、做闭卷验收。整套应用是**单文件 HTML、零构建依赖**，下载根目录的 `index.html` 用浏览器打开就能用。

目前的体量（以站内实际界面为准）：

- 8 周主线 + 16 周扩展，覆盖 24 周训练路径
- 39 门专题课、22 台实验机、7 个排障场景、127 条命令
- 386 道题：实操 137 道，选择 / 判断 249 道（其中单选 236 道，严格最长 68 道、占比 28.81%）
- 知识体系 19 篇（13 篇专题 + 6 篇故障长文）

实验台是离线模拟器：命令语法与真实 Linux 一致，输出是预置数据，不在你机器上执行真实命令，所以也破坏不了任何东西。学习进度只存本机浏览器，不需要账号。

发布走 GitHub Actions：推送到 `main` 后校验单文件哈希，再自动同步到 `gh-pages` 分支，由 GitHub Pages 托管。它的好处就是简单、离线可用、换电脑不折腾环境。

## DoMyself · 你正在看的这座小站

**仓库：** [whjytmm996/domyself-blog](https://github.com/whjytmm996/domyself-blog)  
**线上地址：** [domyself-blog.pages.dev](https://domyself-blog.pages.dev)

这个博客是我自己的试验田，也是各种想法的落点：

- **视觉**：赛博雷雨都市夜景背景、斜雨 Canvas 动画、偶发轻闪电微光，深色模式为主但不堆特效。
- **声音**：双层 Web Audio 实时合成的雨声，可一键开关，不依赖外部音频文件。
- **内容**：Astro 7 静态生成，文章、标签、归档、更新日志一应俱全。
- **互动**：基于 Cloudflare Pages Functions + D1 的留言板和访问统计；站长访问带 `?self=1` 不计入统计。
- **维护**：本地 `pnpm admin` 开一个后台，浏览器里改文章和站点资料，再部署；常用操作收口成双击脚本。

技术栈很轻：Astro + 原生 CSS/JS + Cloudflare Pages + D1，没有重型 CMS 和数据库服务器，零域名、免费额度内运行。

## 还在打磨的私有项目

- **CS2 环境管家**：基于 Tauri 2 + React + Rust 的桌面工具，目标是网吧或陌生电脑上把 CS2 配置一键恢复与优化。目前仓库还是私有状态，等交互和稳定性打磨好再考虑公开。

## 怎么逛

- 想随手记点东西，打开 [底稿在线版](https://dibao-ah9.pages.dev/)，或先看 [底稿介绍](/posts/dibao-record-system/)。
- 想直接刷运维题，点 [ops-quiz 在线版](https://whjytmm996.github.io/ops-quiz/)。
- 想看我怎么写这个小站，仓库和每一条更新日志都在这里，旁边的「更新日志」也会持续记录改动。