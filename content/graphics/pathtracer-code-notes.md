---
title: "Pathtracer 梳理"
slug: "pathtracer-code-notes"
summary: "按路径追踪、几何与 BVH、材质接口、PBR 和 IBL/MIS 梳理个人渲染器的代码职责与工程优化。"
categories: ["图形学"]
tags: ["Computer Graphics", "Path Tracing", "BVH", "PBR", "MIS", "C++"]
date: "2026-06-02T06:16:19.000Z"
lastmod: "2026-06-02T08:17:15.000Z"
draft: false
yuque_slug: "xkyt3prgqt2mnn3g"
source: "https://www.yuque.com/u62694975/iaaa/xkyt3prgqt2mnn3g"
---

下面的文件和行号对应 [PathTracer-CPP 的递归版本](https://github.com/JiaT-T/PathTracer-CPP/tree/eb1ecabde2c1b32c86b564a3af7c3c97eaa76f6d/PathTracer-CPP)。

<a id="uce68ae99"></a>
## 1. 基础路径追踪架构

路径追踪的核心是从相机发射射线，找到最近交点，根据材质生成下一条采样射线，递归累积直接光、间接光和自发光。

`Camera.h:413` 负责 `ray_color()` 递归积分；`Ray.h` 表示射线；`Hittable.h` 用 `HitRecord` 保存交点、法线、材质、UV、TBN 等信息。

<a id="u9af950ee"></a>
## 2. 几何与 BVH 加速

路径追踪如果每条光线遍历所有物体，复杂度很高，所以需要用包围盒和 BVH 把求交范围快速缩小。

`BVH.h:7` 用 `BVH_Node` 递归构建左右子树；`AABB.h` 做包围盒测试；`Triangle.h:95` 还实现了三角形光源采样所需的 `pdf_value()` 和 `random()`。这部分对应早期 [PR #18](<https://github.com/JiaT-T/PathTracer-CPP/pull/18>)：三角形 PDF / random sampling 和 WaveFront OBJ loader。

<a id="uf5948a24"></a>
## 3. 材质抽象

把材质拆成三件事：`Scatter` 决定怎么采样下一条方向，`Eval` 计算这个方向上的 BRDF 值，`PDF` 返回这个采样方向的概率密度。这里返回的 PDF 必须和实际的采样分布一致，否则渲染会有偏。

`Material.h:26` 的 `Material` 基类提供 `Scatter()`、`Eval()`、`PDF()`；传统材质包括 `Lambertian`、`Metal`、`Dielectric`、`Diffuse_Light`、`isotropic`，PBR 材质也接入同一套接口。

<a id="u109a2499"></a>
## 4. Russian Roulette

路径不能无限递归，简单用固定 `max_depth` 会截断能量；Russian Roulette 是在一定 bounce 后按概率终止路径，未终止的路径用生存概率补偿能量。

Issue [#12](<https://github.com/JiaT-T/PathTracer-CPP/issues/12>) 要求用 Russian Roulette 替代原来的固定深度；[PR #20](<https://github.com/JiaT-T/PathTracer-CPP/pull/20>) 引入基于材质反照率的动态生存概率，并配合 firefly clamping 控制低采样下的高亮噪点。

存活的路径除以生存概率 `p`，期望仍然是 `p × (C / p) = C`。固定深度的截断和对高亮样本的限幅仍可能引入偏差。

<a id="u674d3fb7"></a>
## 5. OBJ / MTL 资产导入

从硬编码球体过渡到真实模型，关键不只是读顶点，还要正确读面索引、UV、法线、材质 ID，并把 MTL 中的贴图路径映射到渲染器材质。

`ObjLoader.h:13` 使用 tinyobjloader；`ObjLoader.h:99` 通过 `material_id` 找每个 face 的材质；`ObjLoader.h:166` 读取 diffuse / normal / roughness / metallic 贴图。对应 [PR #28](<https://github.com/JiaT-T/PathTracer-CPP/pull/28>)，目标是让 OBJ 材质能自动进入 `PBR_Material`。

<a id="ua333730a"></a>
## 6. 纹理与颜色空间

baseColor 是颜色，要从 sRGB 转 linear；roughness、metallic、normal 是数据，不应该做 sRGB 变换。

`Texture.h:7` 区分 `color_space::SRGB` 和 `color_space::Linear`；`Texture.h:22` 做 sRGB 到 linear；`ObjLoader.h:177` 明确 normal / roughness / metallic 作为 linear 数据贴图加载。

<a id="udef33529"></a>
## 7. Normal Map 与 TBN

normal map 的值在切线空间里，不能直接当世界空间法线用；需要三角形根据 UV 计算 tangent / bitangent，再和法线组成 TBN，把贴图法线变换到世界空间。还要区分几何法线和着色法线，避免求交偏移、正反面判断和视觉法线混在一起。

`Triangle.h:126` 计算 tangent space；`Triangle.h:212` 同时保留 `geo_n` 和 `n`；`Material.h:388` 在 `PBR_Material` 中采样 normal map；`ObjLoader.h:255` 根据文件名判断 OpenGL / DirectX normal map 约定。对应 [PR #27](<https://github.com/JiaT-T/PathTracer-CPP/pull/27>) 和 Issue [#29](<https://github.com/JiaT-T/PathTracer-CPP/issues/29>)。

<a id="ufe474ab0"></a>
## 8. PBR 材质

我实现的是 metallic-roughness 工作流，baseColor 决定基础颜色，metallic 控制材质在电介质和金属之间过渡，roughness 控制微表面粗糙程度。镜面项用 GGX 描述微表面法线分布，Schlick Fresnel 描述视角越擦边反射越强，Smith 几何项描述微表面之间的遮挡。diffuse 和 specular 不是随便相加，而是根据 metallic 和 Fresnel 做能量分配，避免材质反射出超过入射光的能量。

`Material.h:203` 是 `PBR_Material`；`Material.h:227` 的 `Scatter()` 建立 diffuse cosine PDF 和 GGX PDF 的混合采样；`Material.h:246` 的 `Eval()` 计算 PBR BRDF；`Material.h:309` 包含 GGX、Smith、Fresnel 组合。Issue [#25](<https://github.com/JiaT-T/PathTracer-CPP/issues/25>) 是 PBR 主目标，[PR #26](<https://github.com/JiaT-T/PathTracer-CPP/pull/26>) 和 [PR #28](<https://github.com/JiaT-T/PathTracer-CPP/pull/28>) 分别推进基础 PBR 与资产驱动 PBR。

<a id="ue3639340"></a>
## 9. GGX VNDF 采样

普通 GGX 半程向量采样可能采到很多从当前视角不可见的微表面，尤其低 roughness 金属会浪费样本并产生高亮噪点。VNDF 采样会根据 view direction 采样“可见法线分布”，更适合光滑金属。

`PDF.h:101` 是 `GGX_PDF`；`PDF.h:107` 标注其用于 PBR 的 VNDF specular PDF；`PDF.h:169` 通过 roughness space 拉伸视线方向并采样 visible-normal domain。PR #28 的评论记录里也有 “NDF -&gt; VNDF” 的验证图。

<a id="ucd21713a"></a>
## 10. IBL

IBL 不是只把环境贴图当背景。真正用于路径追踪时，环境图应该同时提供两件事：miss 时返回环境辐射；作为无穷远光源被显式采样。因为经纬图不是等面积映射，采样权重不能只看像素亮度，还要考虑球面面积权重，也就是靠近极点的 texel 在球面上面积更小。

`Environment.h:23` 是 `LatLong_Environment`；`Environment.h:199` 构建采样分布；`Environment.h:261` 用两级 CDF 采样 row / column；`Environment.h:285` 的 `texel_weight()` 使用 luminance 和 `sin(theta)`；`Environment.h:73` 把 UV PDF 转为 solid-angle PDF。

<a id="u6d561423"></a>
## 11. MIS

直接光照有两个常见采样策略：从光源采样，或者从 BSDF 采样。光源采样适合面积光和环境高亮区域；BSDF 采样适合镜面/金属方向性很强的材质。MIS 不是二选一，而是把两个估计器按 PDF 可靠性加权组合，避免某个策略在特定场景下方差过高。

`Camera.h:18` 有 power heuristic；`Camera.h:436` 构建 light PDF，把几何光和环境光合并；`Camera.h:542` 显式计算 light-side direct estimator；`Camera.h:556` 显式计算 BSDF-side direct estimator；`Camera.h:641` 单独处理 indirect continuation。对应 [PR #30](<https://github.com/JiaT-T/PathTracer-CPP/pull/30>)。

<a id="u64929434"></a>
## 12. 第一跳 direct lighting 重构

在这个场景里，第一跳对画面噪点影响很大，但如果每增加一个样本就递归整条路径，成本会爆炸。更好的做法是第一跳加强 direct lighting，间接路径仍保持单次 continuation。还要避免 direct lighting 已经显式估计了发光体后，递归又把同一个 emission 加一次。

PR #30 把第一跳拆成 `sample_direct_light_once()`、`sample_direct_bsdf_once()`、`sample_indirect_once()`；`Camera.h:496` 的递归版本带 `allow_emission`；`Camera.h:679` 间接 continuation 关闭重复 emission。

<a id="u87d34e0a"></a>
## 13. 多线程

路径追踪每个像素、每个 sample 基本独立，天然适合并行。这里需要注意共享数据的边界：每个 tile 写 framebuffer 的不重叠区域，所以像素写入不需要锁；进度计数用 atomic；预览窗口和日志刷新属于共享状态，要用 mutex 控制；随机数生成器用了 thread-local，否则多个线程无同步地共享 RNG 会产生数据竞争和采样相关性。

`Camera.h:114` 定义 `RenderTile`；`Camera.h:125` 的 `render_impl()` 统一串行/并行渲染；`Camera.h:219` 用 `std::for_each(std::execution::par, tiles.begin(), tiles.end(), render_tile)` 调度；`My_Common.h:29` 使用 `thread_local std::mt19937`。

采样公式和早期版本的多线程测试数据见 [CPU 路径追踪器项目细节](/graphics/pathtracer-project-details/)。

<a id="u8b6b57d2"></a>
## 14. 实时预览窗口

离线路径追踪时间长，实时预览能让用户看到 tile 渲染进度，但预览只应该读已经完成的 tile 数据，不能干扰渲染主流程。

`PPMPreviewWindow.h` 负责窗口显示；`Camera.h:276` 把 tile 结果 blit 到 preview buffer；对应 [Issue #23](<https://github.com/JiaT-T/PathTracer-CPP/issues/23>) 和 [PR #24](<https://github.com/JiaT-T/PathTracer-CPP/pull/24>)。

<a id="u3b46e41e"></a>
## 15. 展示场景与验证

项目不只是堆功能，还要有能验证功能的场景：PBR 球、normal map 对比、OBJ PBR 自动映射、HDRI + area light 的 IBL/MIS 场景、README 综合展示场景。

`Renderer.cpp` 中有 `PBR_Test()`、`PBR_Benchmark()`、`PBR_Normal_Map_Test()`、`Obj_PBR_Test()`、`PBR_IBL_Test()`、`README_Showcase()`。README 也明确列了当前能力和 benchmark 数据。

在[迭代版 Integrator.h](https://github.com/JiaT-T/PathTracer-CPP/blob/1773aa76447afaa7626dce93f07990952ae51ec9/PathTracer-CPP/Integrator.h) 中，`PathIntegrator` 用循环维护路径吞吐量 `beta`。延续射线兼作 BSDF 直接光样本，命中发光体或环境时再根据上一跳的密度和样本数计算 MIS 权重。与递归版相比，每次非镜面反弹可省去一条独立的 BSDF 直接光射线。

原文：[Pathtracer 梳理](<https://www.yuque.com/u62694975/iaaa/xkyt3prgqt2mnn3g>)
