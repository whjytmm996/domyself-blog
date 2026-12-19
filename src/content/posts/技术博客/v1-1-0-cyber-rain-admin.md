---
title: "v1.1.0 赛博雷雨夜：新背景、雨声电台与本地后台"
published: 2026-12-18T09:30:00+08:00
description: "整站换成都市赛博雷雨夜景，升级双层 Web Audio 雨声，站点资料收进 site.json，并新增本地可视化 admin 后台。"
category: 技术博客
tags: [视觉, 工具]
changeType: 功能更新
version: v1.1.0
cover: "/images/covers/v1-1-0.jpg"
---

## 功能更新

- **全屏背景换新**：原创都市赛博雷雨夜景，叠加动画斜雨雨幕与偶发轻闪电；默认深色主题，浅色模式加了白色 veil 保证可读性。
- **雨声电台升级**：Web Audio 实时合成双层白噪声（520Hz 低频雨幕 + 1.1k–6.5kHz 高频雨丝），零音频文件、零流量。
- **站点配置化**：新增 `src/data/site.json`，站点名、签名、简介、TG / 微信 / 邮箱 / GitHub、开始计时时间一处处改全站生效。
- **本地 admin 后台**：`pnpm admin` 启动，文章增删改、图片上传、站点设置、一键发布上线；另附 `启动后台.bat` 双击启动。
- **内容清理**：删除 3 篇示例文章；友链、歌词播放暂不做。

## Bug 修复

- 修复滚动进场动画把 `boundingClientRect` 误写成 `boundingRect` 导致内容区块不淡入、脚本提前中断的问题。

## 体验优化

- 雨声电台加入实时信号电平诊断（`data-rain-rms`），线上实测 `AudioContext=running`、增益 1.0、RMS 0.0261。
- 首页、归档、侧边栏补齐空状态文案。