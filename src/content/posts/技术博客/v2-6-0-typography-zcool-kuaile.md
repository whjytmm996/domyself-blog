---
title: "v2.6.0 换字体了：中文标题用站酷快乐体，正文拉丁交给 Inter"
published: 2026-12-19T23:59:30+08:00
description: "参考 somoe.xyz 的字体分工：中文展示标题统一换成本地自托管的站酷快乐体（ZCOOL KuaiLe），正文拉丁字符和数字用 Inter Variable，英文品牌和统计数字继续 Space Grotesk，代码仍是 JetBrains Mono；首页签名、开场打字机、页标题、区块标题、文章卡片、侧栏标题、正文 h2、文章封面标题、关于页与作品集标题一并调了字号和字距，手机上单独收小一档。"
category: 技术博客
tags: [视觉, 全站, 前端]
changeType: 体验优化
version: v2.6.0
cover: "/images/covers/v2-6-0.jpg"
---

这一版只干一件事：把字体这套东西捋成自己的分工。之前中文全靠系统黑体撑场，Windows 上就掉到微软雅黑，标题和正文基本一个味道，看久了像没收拾过的样板间。

## 参考 somoe.xyz 的到底是什么

不是照搬皮肤。扒了它的线上样式和网络请求，它用的其实是两套字：

- 中文展示标题：`ZCOOL KuaiLe`（站酷快乐体），圆润、有点手写劲，只放标题，不碰长正文；
- 正文和界面：`Inter` 打头，中文回退 PingFang SC / 微软雅黑。

它的 H1 是 56px、字距 1.4px、行高 1.25，标题有性格，正文很克制，所以整页不闹。这套思路正好补我的短板，就按这个分工落。

## 本站现在的四套字体

- **中文展示字**：站酷快乐体（`@fontsource/zcool-kuaile`，本地自托管，只引 400 字重，按 unicode-range 分片按需加载）。用在：首页签名、开场打字机签名句、页标题（更新日志 / 关于 / 归档 / 留言板 / 搜索 / 分类 / 标签 / 作品集）、区块标题、文章卡片标题、侧栏小标题、正文 h2、文章封面大标题、关于页标题、项目名、时间线标题、公告抬头。
- **正文拉丁字符**：Inter Variable（`@fontsource-variable/inter`），中文继续回退系统的 PingFang SC / 微软雅黑。Windows 上邮箱、Telegram 这些英文数字不再靠雅黑凑。
- **英文品牌和数字**：`DoMyself` 大标题、顶栏品牌、站点统计数字、年份、日期继续用 Space Grotesk Variable，不跟中文标题抢戏。
- **代码**：JetBrains Mono Variable 不变。

CSS 里新增 `--font-kuaile` 一个变量，v2.6.0 的覆盖规则集中追加在 `global.css` 末尾，要回滚删掉末尾这一块和 `BaseLayout.astro` 里的字体 import 就行。

## 顺手调过的字号和字距

快乐体笔画圆，字号太小会糊，所以每个落点都单独定了尺寸，不是换个 `font-family` 完事：

- 首页签名：17px → 22px（手机 18px），字距 0.06em，行高 1.55；
- 开场打字机：clamp(16px, 1.8vw, 20px)，字距 0.08em，在幕布上不再像一行小字注释；
- 页标题：clamp(36px, 5.8vw, 54px)，字距 0.03em，行高 1.22；手机 clamp(30px, 9vw, 40px)；
- 区块标题 22px、侧栏小标题 16px、文章卡片标题 25px（字距 0.015em、行高 1.4）；
- 正文 h2 23px（手机 21px），行高 1.45、字距 0.025em；
- 关于页名字 26px、分节标题 19px，项目名 22px。

正文中文还是原来的 15.5px / 1.75 行高，没动；标题的渐变、玻璃卡片、深浅主题配色也都没动。

## 怎么验证的

- `pnpm build` 通过，pagefind 索引 17 页；
- Playwright headless 实测 computed style：`.hero-sign` / `.sec-title` / `.post-title` / `.widget-title` / `.article-cover-text h1` / `.prose h2` 的首选字体都是 `"ZCOOL KuaiLe"`，`.hero-name` 仍是 `"Space Grotesk Variable"`，`.prose p` 首选是 `"Inter Variable"`；
- `document.fonts.check('16px "ZCOOL KuaiLe"')` 为 true，字片请求全部 200；
- 字体分片是按需拉的：实测首页首次 26 片约 516KB，文章页 28 片约 568KB，之后走缓存；
- 390px 宽手机端首页、更新日志页 `scrollWidth === innerWidth`（390），无横向溢出；手机页标题 35.1px；
- 桌面深色 / 浅色、手机端截图逐张看过：标题有性格但不糊，正文没被抢。

## 遗留

- 14 篇技术博客日志还没有各自封面，列表里继续共用默认封面；下一版再处理 P0-3。