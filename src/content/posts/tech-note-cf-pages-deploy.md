---
title: "Cloudflare Pages 直传 dist 踩坑记：旧图缓存、中文重定向和一次目录搬家"
published: 2026-12-26T14:40:00+08:00
description: "不走 Git 自动构建，本地 wrangler 直接把 dist 传上去，四个容易忽略的坑：删了源文件线上还能访问、_redirects 里中文要写百分号编码、meta refresh 不是 301、目录改名要同时改内链和旧地址。"
cover: "/images/covers/v2-9-1.jpg"
category: 技术笔记
tags: [Cloudflare, 前端]
pinned: false
draft: true
---

## 场景 / 问题

这个小站是 Astro 静态构建 + Cloudflare Pages，部署不走 Git 自动构建，而是在本机构建完，用 wrangler 直接把 `dist` 传上去：

```bash
pnpm dlx wrangler pages deploy dist --project-name=domyself-blog --branch=main --commit-dirty=true
```

代码照样推 GitHub，只是当备份；要上线就手动跑上面这条。用了几天，踩到四个坑。

## 排查过程

### 坑 1：删了源文件，线上还能访问

有篇随笔换封面后，旧封面图 `cover-1797668196133.png` 的源文件已经不在仓库里，但线上地址依然 200。用 curl 看响应头：

```
cf-cache-status: HIT
age: 7161
```

是 Cloudflare 的边缘缓存，还没过期。另外构建前 `public/images` 里如果躺着没清理的测试图、未入库的图，Astro 会原样拷进 `dist`，一并发上线。

**结论**：别用「线上还能不能打开」判断文件删没删干净；看响应头的 `cf-cache-status` 和 `age`。部署前把 `dist` 里不该带的东西删掉，或者直接删源文件再构建。

### 坑 2：`_redirects` 里写中文 URL 匹配不上

改分类名之后，旧分类链接要跳新地址。一开始在 `public/_redirects` 里直接写中文：

```
/categories/更新日志/ /categories/站点日志/ 301
```

线上不生效。原因是浏览器请求时路径已经是百分号编码，匹配的是编码后的字符串。改成编码形式才行：

```
/categories/%E6%9B%B4%E6%96%B0%E6%97%A5%E5%BF%97/ /categories/%E7%AB%99%E7%82%B9%E6%97%A5%E5%BF%97/ 301
```

验证不要只看页面能不能打开，要看状态码和跳转目标：

```bash
curl -I -x http://127.0.0.1:65532 'https://domyself-blog.pages.dev/categories/更新日志/'
# HTTP/2 301
# location: https://domyself-blog.pages.dev/categories/%E7%AB%99%E7%82%B9%E6%97%A5%E5%BF%97/
```

（本机直连不通时才需要 `-x` 走代理；`wrangler pages deploy` 上传前反而要把 `HTTP_PROXY` / `HTTPS_PROXY` 清掉，不然容易卡住。）

### 坑 3：meta refresh 不是 301

旧标签页（比如 `/tags/首页/`、`/tags/星夜/`）太多太碎，不想一条条写 `_redirects`，就让 Astro 给它们生成了一个带 `<meta http-equiv="refresh">` 的静态跳转页。

能用，但它返回的是 **200**，不是 301；搜索引擎和部分工具会当成一篇普通页面。所以规则是：**能进 `_redirects` 的尽量 301，meta refresh 只当兜底**。

顺便确认了一件事：`_redirects` 里的静态规则优先级高于同路径的静态文件——旧分类既写了 301 规则、又保留了跳转页兜底，线上实测拿到的是 301。

### 坑 4：目录搬家 `/tech/` → `/changelog/`

站点日志的列表页和文章地址原来是 `/tech/`、`/posts/tech/...`，和技术笔记分类撞名。搬家要同时改四处，漏一处就 404：

1. 前端路由：`src/pages/tech/index.astro` → `src/pages/changelog/index.astro`；
2. 文章 id 生成规则：`content.config.ts` 的 `generateId` 把 `站点日志/` 前缀从 `tech/` 换成 `changelog/`；
3. 旧地址 301：

   ```
   /tech /changelog/ 301
   /tech/ /changelog/ 301
   /posts/tech/* /posts/changelog/:splat 301
   ```

4. 全站内链：导航、页脚、移动端 Dock、首页入口、命令面板、后台生成的链接——文章链接大多是拼出来的（`/posts/${id}/`），但页面级的 `/tech/` 是写死的，得 grep 一遍确认清零：

   ```bash
   # 构建产物里不应该再有指向旧地址的站内链接
   grep -rn 'href="/tech/"\|href="/posts/tech/' dist --include='*.html' | wc -l  # 期望 0
   ```

## 结论 / 做法

每次上线按这个顺序过一遍：

```bash
# 1. 构建
node node_modules/astro/bin/astro.mjs build

# 2. 清掉 dist 里不该带的本地图片（看 git status 的未跟踪文件）
Remove-Item dist/images/<不该带的图>

# 3. 上传（先清代理环境变量）
$env:HTTP_PROXY=''; $env:HTTPS_PROXY=''
pnpm dlx wrangler pages deploy dist --project-name=domyself-blog --branch=main --commit-dirty=true

# 4. 线上复核：首页、新地址、旧地址 301、RSS
curl -sI -x http://127.0.0.1:65532 https://domyself-blog.pages.dev/changelog/            # 200
curl -sI -x http://127.0.0.1:65532 https://domyself-blog.pages.dev/tech/            # 301 → /changelog/
curl -sI -x http://127.0.0.1:65532 https://domyself-blog.pages.dev/posts/tech/v2-9-3-polish-reading-admin/  # 301 → /posts/changelog/...
```

## 一点边界

wrangler 直传的优点是快、不依赖 Git 构建，缺点是**没有 PR 预览**，也没有「push 即部署」的自动化——每次都要记得手动跑。等以后想省这一步，就接 GitHub → Cloudflare Pages 的自动构建，再配一个线上管理页；现在这个阶段，本地一条命令够用了。