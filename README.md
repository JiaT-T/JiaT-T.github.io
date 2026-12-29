# JiaT-T · Graphics & Engine Notes

个人技术网站，展示游戏客户端、角色制作工具、C++ 渲染器、实时图形 API 和 Unreal Engine 实验，同时保留图形学、引擎与编程笔记。

[在线网站](https://jiat-t.github.io/) · [项目入口](https://jiat-t.github.io/portfolio/)

首页与作品集共用八个项目入口。[PGR Combat UE5](https://jiat-t.github.io/portfolio/pgr-combat-ue5/)、[Blender Character Short Skill](https://jiat-t.github.io/portfolio/blender-character-short-skill/)、[DX12-Renderer](https://jiat-t.github.io/portfolio/dx12-renderer/)、[程序化草地](https://jiat-t.github.io/portfolio/ue5-procedural-grassland/) 和 [FFT 海面模拟](https://jiat-t.github.io/portfolio/ue5-fft-ocean/) 有独立详情页，[PathTracer-CPP](https://jiat-t.github.io/graphics/pathtracer-project-details/) 有站内实现笔记。项目数据在 `data/portfolio.json`，不需要手改生成的 HTML。

## 本地构建

依赖 Git 和 **Hugo Extended 0.167.0**，与 GitHub Actions 一致。PaperMod 主题固定到 submodule 提交 `f207ce6d58899e1498af1c569d46ed7ee56d6966`。

```sh
git clone --recurse-submodules https://github.com/JiaT-T/JiaT-T.github.io.git
cd JiaT-T.github.io
# 若已有 clone：git submodule update --init --recursive
hugo server --bind 127.0.0.1
```

打开终端显示的本地地址。生成发布文件：`hugo --gc --minify`。

`public/`、`resources/` 和 `.hugo_build.lock` 为生成文件，不纳入源代码分支。修改源内容、配置或布局后重新生成。

## 内容与发布

- `content/`：笔记与项目介绍；`static/images/`：原有图片。
- `layouts/`、`assets/`：PaperMod 本地布局、样式与搜索扩展。
- `hugo.toml`：导航与站点设置；`data/portfolio.json`：精选项目。
- `.github/workflows/hugo.yml`：`main` 构建，发布到 `gh-pages`；Pages 使用该分支根目录。

PR 分支不会自动更新在线网站。停止跟踪生成文件也不会缩小已有 Git 历史。

## 引用与限制

网站基于 [Hugo](https://gohugo.io/) 和 [PaperMod](https://github.com/adityatelange/hugo-PaperMod)。主题保留自己的许可证；引用与配图遵循各自来源，未新增统一授权。

部分历史笔记仍在整理中。项目页描述源码或已有 UE 资产结构，不代表全部运行、性能或多人验证已完成。


## 视觉与组件

- 保留 PaperMod 与 Hugo Markdown 渲染，默认深色，可切换浅色并记住选择。
- `assets/css/extended/custom.css` 是设计系统入口：颜色（background / foreground / secondary / border / accent / hover / card / code）、字号层级（display、H1–H3、正文、caption、metadata）、间距（容器 1120px、正文 720px、section / card / grid 间距）、圆角与 150–380ms 动效时长都以 CSS 变量定义，并覆盖 PaperMod 原有变量；`home.css`、`portfolio.css`、`reading.css` 分别负责首页、项目和技术阅读。
- 系统无衬线字体用于标题和正文，等宽字体只用于代码、技术标签及 metadata；无外部字体请求、UI 框架或装饰性 WebGL。强调色为克制的青色，不使用大面积渐变。
- 导航栏 60px 高、sticky、半透明模糊背景，滚动后出现底边；当前页面以浅色底高亮。右侧为搜索（`/` 快捷键）、GitHub 与主题切换；手机使用原生 `details` 菜单。
- 首页依次展示 Hero（头像、姓名、方向、简介、技术栈、项目 / 笔记 / GitHub 入口与项目成果轮播）、四个技术方向（含笔记数量）、项目、精选与最近笔记和个人介绍。Hero 背景保留极淡的网格、噪点与径向光。
- 首页和 `/portfolio/` 共用 `layouts/partials/project-grid.html` 与 `project-card.html`。七实和 Blender 项目排在最前。含 `detail` 的项目整卡进入站内详情，仓库与试玩链接独立。其余项目保留仓库、实现笔记和原始预览入口。
- 作品集正文在 `content/portfolio/`。详情页使用 `layouts/_default/project.html`，按需加载 `assets/css/case.css`、`assets/js/case.js`。章节和源码版本由各页 front matter 维护，图表位于 `layouts/partials/case/`。预览用 Hugo 响应式 WebP，视频在 `static/media/`，详见[展示素材来源](assets/images/cases/SOURCES.md)。`layouts/home.json` 保持栏目页和详情页均可被站内搜索。
- 所有原文章 URL 保留；`/archives/` 按主题组织，原 `/posts/`、`/categories/`、`/search/` 仍可访问；404 页提供返回入口。
- 文章采用文档式三栏：左侧笔记目录、720px 正文、右侧大纲（当前标题高亮），小屏折叠为面板。代码块保持深色并带语言栏与复制按钮，表格、引用、图片、标题锚点和上一篇 / 下一篇卡片统一样式；历史语雀内联色值在阅读样式中做主题适配，不修改原笔记内容。
- `layouts/_default/_markup/render-image.html` 为 Markdown 中的本地 JPEG / PNG 生成 720 / 1440px WebP 并写入宽高，原图 URL 仍随 `static/` 发布；为此 `hugo.toml` 把 `static/images` 额外挂载到 assets。
- `assets/js/site.js` 处理主题、移动菜单、导航滚动状态、`/` 搜索快捷键、首屏以下区块的一次性渐入、卡片指针柔光和代码复制；`reading.js` 处理目录。跨页面使用 CSS View Transition 渐变。动效尊重 `prefers-reduced-motion`。
- `data/scenes.json` 按顺序配置首页作品画面和成果说明。`project` 对应 `data/portfolio.json` 中的项目名称，默认复用封面、替代文字和站内详情或实现笔记。可用 `image` 和 `alt` 指定其他实机截图或成品渲染，用 `section` 跳到对应章节。素材记录见[实机与短片](assets/images/cases/SOURCES.md)和[渲染器预览](assets/images/projects/SOURCES.md)。
- `hero-viewport.html` 直接输出可点击的首图，轮播和项目卡片共用 `project-picture.html` 生成的等比 WebP。`assets/js/scenes.js` 在可见且允许自动播放时预取下一张，节省流量模式下跳过预取。每 8 秒顺序轮换，解码后以 400ms 渐变切换，支持左右方向键与暂停。后台、离开视口或键盘聚焦图片与箭头时暂停，减少动态偏好下关闭自动播放和渐变。
- 笔记归档的母分类和递归分组使用原生 `details/summary` 折叠，分类页面链接与折叠操作分开；根分类默认收起，分类页内的分组默认展开。归档与文章侧栏按分类深度统一使用青色、蓝色、暖金，逐层缩进并配有引导线；手机缩小缩进以保留标题宽度，文章标题保持中性色。
- `site-ambient.html` 和 `ambient.css` 提供内容背后的柔和底色与 24 个低强度粒子（手机 12 个），遮罩使粒子只出现在页面两侧，不干扰正文。使用 CSS transform 动画，装饰不拦截点击；减少动态偏好下静止，后台标签页暂停，打印时隐藏。

视觉改动后建议检查首页、项目、归档、长代码文章、公式文章和搜索，并在 375 / 430 / 768 / 1440 / 1920px 下确认布局、深浅主题、目录、键盘操作与控制台。
