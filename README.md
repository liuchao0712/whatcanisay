# 刘超 · 个人主页

> 把好奇心，做成可以玩的东西。

[在线访问](https://liuchao0712.github.io/whatcanisay/) · [GitHub](https://github.com/liuchao0712)

![刘超个人主页社交封面](assets/img/og-cover.png)

一个不套模板的个人主页：**暖纸色 × 瑞士编辑网格 × 超大的中文衬线字**，再配上一整片会回应你的粒子、一个能调色的工具和一张能改写情绪的字海报。

整个网站只用原生 HTML、CSS 和 JavaScript，没有框架、没有构建步骤、没有 CDN、没有第三方统计脚本；字体、插画和交互代码都在仓库里，推到 GitHub Pages 即可上线。

---

## 页面里有什么

| 区块 | 内容与体验 |
| --- | --- |
| 首屏 `#home` | 超大排版逐行入场；橙色「好奇心星球」、旋转文字徽章、贴纸、轨道线与指针视差；实时 UTC+8 时钟 |
| 跑马灯 | 关键词无限滚动；悬停时暂停 |
| 关于 `#about` | 杂志式自述、手绘高亮、可倾斜的个人名片、NOW 近况卡；随滚动出现的逐段内容 |
| 作品 `#work` | 三张不对称编辑网格作品卡：悬停有 3D 倾斜、跟随光斑和自定义指针标签；手绘圈线在进入视口时绘制出来 |
| 灵感游乐场 `#playground` | 实时 Canvas 2D 粒子流场：**移动/触摸搅动、点击爆发、三套配色、暂停/播放、重新开始**；移出视口自动停止渲染以省电 |
| 色谱 `#spectrum-dialog` | 真正可用的径向渐变工具：三个颜色选择器、三种构图、换一组配色、**复制可用的 CSS** |
| 字间 `#type-dialog` | 真正可用的排印海报工具：最多 40 字实时编辑、三种字体情绪、自动字号适配、换一句灵感 |
| 联系 `#contact` | 橙色大底、超大字、巨型滚动字带；跳转 GitHub、复制本页链接、回到顶部 |
| 全局体验 | 明暗主题（圆形揭示转场并记住选择）、滚动进度、导航高亮、⌘/Ctrl K 快捷导航（支持搜索与方向键）、键盘可达、`prefers-reduced-motion` 完整适配 |

### 动效与可访问性

- **入场与滚动**：`IntersectionObserver` 触发逐段显现与 SVG 圈线绘制；顶栏在滚动后收紧，进度条与导航高亮同步。
- **指针细节**：磁吸按钮、项目卡片 3D 倾斜 + 柔光、首屏分层视差、自绘的差值混合指针光圈（仅在精细指针设备启用）。
- **主题切换**：支持 `View Transitions API` 的浏览器会从点击位置圆形揭开新主题；不支持时自动降级。首次访问尊重系统明暗设置，选择保存在 `localStorage` 的 `lc-theme`。
- **减少动态效果**：`prefers-reduced-motion: reduce` 下关闭跑马灯、入场动画、视差与指针特效；粒子场以静态图启动，只有用户主动点「播放」才会动。
- **无障碍**：语义化地标与标题层级、跳至主内容链接、清晰的 `:focus-visible`、对话框焦点回归与 Esc 关闭、表单标签、字母级快捷键。自动化 axe 检查覆盖页面、三个弹窗、命令面板、暗色模式和手机菜单，均为 0 项违规。
- **响应式**：从 320px 到 1920px 均无横向溢出；手机上使用全屏菜单、单列作品、全宽按钮与可滚动弹窗。

---

## 本地预览

需要 Node.js 18 或更新版本。网站本身没有运行时依赖。

```bash
npm run dev
```

打开 <http://127.0.0.1:4173> 即可。也可以直接运行：

```bash
node scripts/serve.mjs 4173
```

> 请通过本地服务器访问，而不是直接双击 `index.html`：浏览器会阻止 `file://` 页面加载 ES Modules。
> 第一次打开如果有字体未加载完全，刷新或稍等一秒即可；中文字体按 `unicode-range` 分片加载，只下载页面实际用到的字形。

---

## 如何改成你的版本

目前这版是依据仓库用户名 `liuchao0712` 和这次对话做的**起步版本**，展示名暂用「刘超 / Liu Chao」，自述、近况和标签都是可以直接修改的通用文案。没有编造公司、职位、客户、奖项、邮箱或社交账号；三件「作品」是网站内置、确实能玩的互动实验。

### 1. 改名字、介绍和近况

打开 [`index.html`](index.html)，搜索并替换这些内容：

- 名字：`刘超`、`LIU CHAO`、`Liu Chao`、`liuchao0712`
- 首屏标语：`把想法，做成有回响的数字体验。`
- 关于我段落与三个关键词：`先开始 / 再打磨 / 保持玩心`
- 近况卡的三种状态：`正在探索 / 正在练习 / 正在相信`
- 记住同时更新 `<title>`、`meta description`、`og:*`、JSON-LD 和脚本里的介绍文本。

### 2. 改链接和联系方式

当前只公开了一个真实入口：你的 GitHub 主页。需要更新时，全局搜索：

- `https://github.com/liuchao0712` — 出现在手机菜单、联系按钮、页脚、命令面板里的「去 GitHub 逛逛」、JSON-LD
- `https://liuchao0712.github.io/whatcanisay/` — 出现在 `canonical`、`og:url`、`og:image`、`twitter:image`、`sitemap.xml`、`robots.txt`
- 如果想加邮箱或其它社交账号，可以仿照联系区 `.contact-actions` 的按钮写一个新链接；不要把私人邮箱写进公开仓库，除非你确实想公开它。

### 3. 改配色

[`assets/css/styles.css`](assets/css/styles.css) 文件顶部有三个位置：

- `:root`：全局固定色（联系区橙色 `--contact`、酸橙 `--acid`、钴蓝 `--blue`、手绘强调色等）
- `html[data-theme="light"]`：浅色主题的纸张色、文字色、强调色与焦点色
- `html[data-theme="dark"]`：深色主题对应色

改动时请同时留意小号文字与背景的对比度（WCAG AA 正文 4.5:1、大字 3:1）。`--accent` 适合做色块和装饰，小字请用 `--accent-text`。

### 4. 改作品

作品卡在 [`index.html`](index.html) 的 `#work` 区块，交互弹窗在文件下方的 `#spectrum-dialog`、`#type-dialog`。每个实验的逻辑单独放在：

- [`assets/js/flow.js`](assets/js/flow.js)：流场粒子引擎（封面预览和主画布共用）
- [`assets/js/spectrum.js`](assets/js/spectrum.js)：色谱配色工具
- [`assets/js/typestudio.js`](assets/js/typestudio.js)：字间海报工具
- [`assets/js/app.js`](assets/js/app.js)：主题、导航、指针、弹窗、命令面板等全局行为

如果以后想换成真实项目：保留 `.project`、`.project-cover`、`.project-info` 结构，把封面里的装饰内容替换成 `<img>` 或新的 CSS 图形，补上真实标题、描述、年份和链接即可；不再需要的实验可以连同对应 `<dialog>` 和脚本引用一起删除。

### 5. 重新生成分享封面

改完标题、名字或主色后，可以重新生成 1200×630 的社交分享图：

```bash
npm install
npm run og
```

脚本会渲染 [`scripts/og-card.html`](scripts/og-card.html) 并覆盖 [`assets/img/og-cover.png`](assets/img/og-cover.png)。Windows 下默认调用本机 Microsoft Edge；其它系统需要先 `npx playwright install chromium`（或设置 `PW_CHANNEL=chrome` 使用本机 Chrome）。

> `npm run og` 只是**本机设计工具**，不是部署步骤。封面图已经提交在仓库中；在 Cloudflare 构建环境里该脚本会自动跳过，请不要把它设为 Cloudflare 的构建命令。

---

## 项目结构

```text
.
├─ index.html                 页面结构与全部中文文案
├─ assets/
│  ├─ css/
│  │  ├─ fonts.css            本地字体 @font-face（由 Fontsource 包整理）
│  │  └─ styles.css           设计令牌、布局、动效与响应式
│  ├─ js/
│  │  ├─ app.js               主题 / 导航 / 指针 / 弹窗 / 命令面板
│  │  ├─ flow.js              Canvas 粒子流场
│  │  ├─ spectrum.js          色谱渐变工具
│  │  ├─ typestudio.js        字间排印工具
│  │  └─ utils.js             复制、toast、设备判断
│  ├─ fonts/                  自托管 woff2 + 四套 OFL 授权文本
│  └─ img/                    favicon.svg、og-cover.png
├─ scripts/
│  ├─ serve.mjs               零依赖本地静态服务器
│  ├─ build.mjs               复制公开文件到 dist/ 的静态构建脚本
│  ├─ build-og.mjs            社交封面导出脚本
│  └─ og-card.html            封面画板
├─ tests/site.spec.js         Playwright 端到端与无障碍测试
├─ playwright.config.mjs
├─ wrangler.jsonc             Cloudflare Workers 静态资源与构建配置
├─ robots.txt / sitemap.xml
├─ dist/                      npm run build 的产物（已忽略，不提交）
└─ .nojekyll                  GitHub Pages 跳过 Jekyll 处理
```

---

## 测试

跑测试、生成封面图或本地使用 Wrangler 需要 Node.js 22.19 或更新版本（当前依赖的要求；只预览网站仍只需要 Node.js 18+）。

```bash
npm install
npm test
```

默认调用本机 Edge 无头模式。当前测试套件包含 11 个场景，覆盖：

- 首屏/全页资源本地加载，无外部请求、无控制台报错
- 滚动显现、导航高亮与视口宽度约束
- 明暗主题切换、持久化、系统深色偏好
- 色谱：实时编辑、换组、复制 CSS 与剪贴板内容
- 字间：文字与字体情绪实时更新、长文自适应
- 快捷命令：Ctrl/⌘ K、`/`、搜索过滤、键盘执行、Esc
- 流场：动画帧变化、暂停后静止、恢复、切配色、重置、画布点击交互
- 手机视口：菜单、inert 背景、弹窗尺寸、无横向溢出
- `prefers-reduced-motion`：内容立即显示，粒子场等待用户主动播放
- axe WCAG 2.0/2.1/2.2 A/AA 自动检查（核心页面状态）

可选环境变量：`PW_CHANNEL=chrome`、`PW_CHANNEL=chromium`；`TEST_PORT=4174` 可换测试端口。测试截图、报告和失败追踪默认写入已忽略的 `test-results/`、`playwright-report/`。

---

## 部署到 Cloudflare Workers

网站是纯静态文件，Cloudflare 用 **Workers Static Assets** 托管即可。项目已准备好 [`wrangler.jsonc`](wrangler.jsonc)、[`scripts/build.mjs`](scripts/build.mjs) 和 `wrangler` 依赖：`npm run build` 会把公开文件复制到 `dist/`，再由 `wrangler deploy` 上传。

### 在 Cloudflare 控制台修改一次设置

你截图里的项目是 Worker `sparkling-rain-9635`。进入它的 **Settings → Build**，把设置改为：

| 设置项 | 应填写的值 |
| --- | --- |
| Build command（构建命令） | `npm run build` |
| Deploy command（部署命令） | `npx wrangler deploy`（或 `npm run deploy`） |
| Root directory（根目录） | 留空（仓库根目录） |
| Production branch（生产分支） | `main` |

保存后点 **Retry deployment**，或推送一个新提交都会触发部署。

> **重要：** 不要把构建命令写成 `npm run og`。它是在本机生成社交分享封面的 Playwright 截图脚本，默认依赖 Edge 浏览器；Cloudflare 的 Linux 构建机并没有 Edge，所以会报 `Chromium distribution 'msedge' is not found at /opt/microsoft/msedge/msedge`。封面已经随仓库提交，部署时完全不需要重新生成。

几点说明：

- [`wrangler.jsonc`](wrangler.jsonc) 里的 Worker 名称是截图中的 `sparkling-rain-9635`。如果你在 Cloudflare 给 Worker 改了名字，请同步修改这里的 `name`。
- `wrangler.jsonc` 还配置了 `build.command`，因此 `npx wrangler deploy` 时 Wrangler 会再执行一次 `npm run build`。即使控制台的 Build command 留空，`dist/` 也会被正确生成；重复执行构建脚本没有副作用。
- 本地可以用 `npm run build` 检查产物，它会输出类似 `Built static site -> dist/ (… files, … MB)`；`dist/` 已被 `.gitignore` 忽略，不需要提交。
- 如果你用的是 **Cloudflare Pages** 而不是 Workers：Build command 填 `npm run build`，Build output directory 填 `dist`。
- 绑定新的正式域名后，记得把 `index.html` 里的 `canonical`、`og:url`、`og:image`、`twitter:image`，以及 `sitemap.xml`、`robots.txt` 里的 GitHub Pages 地址改成正式域名。

### 本地手动部署（可选）

已登录 Cloudflare 的电脑上也可以直接运行：

```bash
npx wrangler login
npm run deploy
```

这样不依赖 Cloudflare 的 Git 构建，但以后每次改完页面都要在本地执行一次 `npm run deploy`。本项目当前的自动部署仍是 GitHub 集成方式。

---

## 部署到 GitHub Pages

仓库已配置为从 `main` 分支根目录直接发布（`.nojekyll` 已就位）。每次把新提交推到 `main`，GitHub Pages 会自动重新构建，通常 1–2 分钟生效。

如果要在另一个仓库重新开启：

1. 进入仓库的 **Settings → Pages**。
2. **Build and deployment → Source** 选择 **Deploy from a branch**。
3. Branch 选 `main`，目录选 `/ (root)`，保存。
4. 等待 Actions / Pages 构建完成，访问 `https://<用户名>.github.io/<仓库名>/`。

换仓库名或绑定自定义域名时，请同步修改 `index.html` 里的 canonical、OG/Twitter 地址，`sitemap.xml`、`robots.txt`、封面底部网址，以及 [`scripts/og-card.html`](scripts/og-card.html) 上的展示 URL。

---

## 设计参考

做这个页面时主要参考了下面这些优秀案例的**布局方法与动效思路**，页面中的代码、文案、插画图形和小实验均为本项目原创，没有复制或嵌入它们的素材：

- [Corentin Bernadou's WebGL Portfolio Blends Swiss Design and Code — Abduzeedo](https://abduzeedo.com/corentin-bernadous-webgl-portfolio-blends-swiss-design-and-code)：瑞士风格编辑网格、橙白黑的高对比配色、平面排版与立体几何之间的张力。
- [Eva Sánchez Portfolio — Awwwards Case Study](https://www.awwwards.com/eva-sanchez-portfolio-the-result-of-a-collaboration-case-study.html)：大块面字体排版、强对比的自述段落与富有冲击力的页脚。
- [SwitzFolio — Framer Template](https://marketplace.framer.com/marketplace/templates/66527/)：瑞士网格、明暗双主题、跑马灯与干净的粘性滚动节奏。
- [Aimeos pagible themes — aura](https://packagist.org/packages/aimeos/pagible-themes-aura)：胶囊玻璃顶栏、命令面板、减少动态效果的系统级尊重。

## 字体与素材

- **Noto Serif SC**（中文衬线标题）— SIL Open Font License 1.1
- **Instrument Serif**（英文斜体强调）— SIL Open Font License 1.1
- **Manrope**（拉丁与数字正文）— SIL Open Font License 1.1
- **JetBrains Mono**（标签与技术信息）— SIL Open Font License 1.1

授权原文位于 [`assets/fonts/licenses/`](assets/fonts/licenses/)。中文与英文通过本地字体回退保证离线可用；无外部图片、无图库素材、无分析或追踪代码。

---

## 后面想继续加，可以从哪里开始

- **日志 / 文章**：新增 `<section id="notes">` 和一段自己的网格样式；如果文章变多，可以再迁移到 Markdown 驱动的静态站点生成器。
- **相册 / 生活切片**：在作品与联系之间加横向滚动图片带，注意压缩图片、写明 `alt`、开启懒加载。
- **项目详情页**：为某个真实项目单独做 HTML 页面，把卡片封面改成链接。
- **中英双语**：把主要文案改成 `data-i18n` 的键，或做独立的 `en.html`。
- **简历下载**：把 PDF 放到 `assets/files/`，在关于区增加一个下载按钮。

改完记得跑一遍 `npm test`，然后推送到 `main` 就会自动上线。
