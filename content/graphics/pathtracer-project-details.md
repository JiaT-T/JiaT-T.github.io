---
math: true
title: "CPU 路径追踪器项目细节"
slug: "pathtracer-project-details"
summary: "从 Scatter / Eval / PDF 的分工、HDRI 高亮噪点的排查到光源和 BSDF 的 MIS 采样，再看 BVH 和多线程 tile 渲染的性能。"
categories: ["图形学"]
tags: ["Computer Graphics", "Path Tracing", "PBR", "IBL", "MIS", "C++"]
date: "2026-05-26T05:46:15.000Z"
lastmod: "2026-05-26T14:12:44.000Z"
draft: false
yuque_slug: "erbuu8ky9dn39bpn"
source: "https://www.yuque.com/u62694975/iaaa/erbuu8ky9dn39bpn"
---

## 总体架构

项目主要分成 Camera、Scene / Hittable、BVH、Material、PDF、Environment、Renderer 几个模块。 渲染时按 tile 并行遍历像素，每个像素发射多条 camera ray，累积 radiance 后输出 PPM。

OBJ/MTL 解析生成 Triangle / Material。 三角形和几何体统一进 Hittable 接口。 构建 BVH，减少每条 ray 的相交测试成本。 Camera 生成 primary ray。 命中物体后通过 Material 接口计算 BSDF、PDF、scatter 方向。

使用 Monte Carlo 估计渲染方程。 直接光部分结合 light sampling / environment sampling / BSDF sampling。 使用 MIS 的 power heuristic 平衡不同采样策略，减少只靠随机打中光源带来的高噪声问题。 各个模块对应的源码位置见 [Pathtracer 梳理](/graphics/pathtracer-code-notes/)。

## Scatter / Eval / PDF 为什么要拆开？

路径追踪主流程只关心“采样方向、评价 BSDF、计算 PDF、递归/迭代累积 radiance”。 不同材质只需要实现自己的采样和评价逻辑，主渲染函数不需要知道 Lambert、Metal、Dielectric、PBR 的细节。 这样 `ray_color()` 保持为统一积分框架，而不是堆满材质分支。

MIS 需要知道同一个方向在 BSDF sampling 和 light sampling 下各自的 PDF。 如果没有独立的PDF和Eval，就很难把 light sampling 采到的方向再拿回材质上正确计算 BSDF 与 pdf。

## 为什么单一采样不够？

Monte Carlo 积分的方差和 $f(x)/p(x)$ 的波动有关。 如果采样分布和被积函数不匹配，就会出现高方差和 firefly。 BSDF 采样适合 glossy / specular lobe 明显的方向，但对小面积光源命中率低。 Light sampling 能稳定采到光源方向，但对高光材质或复杂 BSDF 方向不一定匹配。

MIS 不是二选一，而是把不同采样策略的贡献按权重合并。 我的项目里主要结合了 light sampling、environment sampling 和 BSDF sampling。 使用 power heuristic，根据当前方向在不同策略下的 PDF 计算权重，降低单一策略失配带来的噪点。

## HDRI 环境光采样

接入 HDRI / IBL 后，背景能显示 HDR 环境，但画面出现大量 firefly。 同样 spp 下，环境高亮区域附近噪点明显比面积光场景严重。

先检查 gamma、颜色空间和贴图读取。 再对比面积光采样和环境光采样，发现原来的 light sampling 更适合有限面积光源，不适合直接套到无限远环境光。 重点检查环境光采样的两个部分：采样分布和 PDF。

HDRI 的亮度分布很不均匀，高能量集中在少数 texel。 如果只靠 BSDF 采样，或者环境光 PDF 计算不正确，就会导致偶发的高贡献样本，形成 firefly。 环境贴图还涉及经纬图到球面方向的转换，PDF 需要考虑 $\sin\theta$，不能只按纹理坐标面积处理。

### 为什么要乘 $\sin\theta$？

HDRI 经纬图中每个 texel 在 2D 贴图上面积一样。 但映射到球面后，不同纬度对应的立体角不同。

令 $\theta$ 为从极轴量起的角度，$\phi$ 为方位角。取 $u=\phi/(2\pi)$、$v=\theta/\pi$，则

$$
d\omega=\sin\theta\,d\theta\,d\phi
       =2\pi^2\sin\theta\,du\,dv.
$$

赤道附近 $\sin\theta$ 接近 1，同样大小 texel 对应更大的球面面积。 极点附近 $\sin\theta$ 接近 0，同样大小 texel 对应更小的球面面积。 所以构建环境光重要性采样分布时，通常用 `luminance(texel) * sin(theta)`，让采样概率同时反映亮度和球面面积。

1. `Environment.h` 按每个纹素的线性亮度乘以行中心的 $\sin\theta$ 计算权重。
2. 将各行权重求和，构造行的边缘累积分布（CDF）。每行内部再构造列的条件 CDF。采样时先选行，再在该行选列。
3. 若宽高为 $W,H$，纹素被选中的概率为 $P_{xy}$，在纹素内均匀采样时，连续 UV 密度为 $p_{uv}=WH\,P_{xy}$。换成立体角密度后得到

$$
p_\omega(\omega)=\frac{p_{uv}(u,v)}{2\pi^2\sin\theta}.
$$

构造分布时乘正弦，是为了把更多样本分给贡献大的区域。换算密度时除以雅可比，是为了与球面积分的测度一致。只按亮度选纹素会过度采样极区，但只要覆盖有效方向且估计器使用实际采样密度，仍可保持无偏。把 UV 密度直接当成立体角密度才会算错权重。

增加环境光自己的 PDF 接口，并在直接光估计和 MIS 权重中使用正确的环境光 PDF。 firefly 明显减少。 相同采样数下 HDRI 高亮区域的收敛更稳定。

### 同一条方向上的两种采样策略

对非 delta 表面，设 $p_L$ 为光源策略的方向密度，$p_B$ 为 BSDF 的方向密度。直接光的被积函数包括入射辐射、可见性、BSDF 和余弦项。

若先在几何光源与环境光之间随机选择，光源策略的密度还要包含选择概率。例如几何光的选择概率为 $q$ 时，

$$
p_L(\omega)=q\,p_{\mathrm{geom}}(\omega)+(1-q)\,p_{\mathrm{env}}(\omega).
$$

面光源给出面积密度 $p_A$ 时，单个可见采样点对应的方向密度为 $p_A r^2/|\mathbf n_L\cdot(-\omega)|$。这里 $r$ 是到采样点的距离，$\mathbf n_L$ 是光源法线。环境光已经按方向采样，无需套用这个距离因子。

### 样本数不同时的 MIS 权重

光源和 BSDF 分别采 $n_L$、$n_B$ 个样本。对同一方向，用指数为 2 的 power heuristic 计算光源侧权重

$$
w_L=\frac{(n_L p_L)^2}{(n_L p_L)^2+(n_B p_B)^2},
\qquad w_B=1-w_L.
$$

两侧各自对 `贡献 × 权重 / 本策略密度` 取样本平均，再把两个平均值相加。若两侧各采一次，某方向上 $p_L=4p_B>0$，光源侧的权重就是 $16/17$。若只增加了光源侧样本数，权重也要随之调整。理想镜面反射或折射是离散事件，需要单独处理。

### 怎么检查渲染结果？

对关键部分，比如 GGX VNDF、normal map、IBL、MIS，我会重点检查 PDF、坐标空间和能量项是否一致。

每完成一个小模块，就用固定测试场景验证，例如不同 roughness、metallic、normal map、HDRI 光照。

| 对照场景 | 检查内容 |
| --- | --- |
| 均匀白色环境 | 除极区离散误差外，方向密度应接近 $1/(4\pi)$。检查归一化与 UV 到球面的换算 |
| 只保留 HDRI 的一处亮斑 | 比较亮斑方向、实际采样直方图与 `PDF` 返回值，检查经度接缝、上下翻转和极点 |
| `PBR_Test()` 与 `PBR_Normal_Map_Test()` | 分别改变 metallic、roughness 和法线贴图，区分高光采样问题与切线空间错误 |
| `Obj_PBR_Test()` 与 `PBR_IBL_Test()` | 检查贴图通道、颜色空间，再比较仅环境光、仅面积光和混合光源 |
| `README_Showcase()` | 检查组合场景，比较相同采样预算下的噪点与不同随机种子下的平均亮度 |

仅凭亮点减少不能断定积分正确。若平均亮度也随采样策略系统性变化，应检查遗漏的光源选择概率、重复累加的自发光以及样本限幅。

## 性能优化

最初是单线程扫描线渲染，每个像素按顺序计算。 路径追踪每个像素要发射多个 sample，每个 sample 又可能递归多次 bounce，CPU 多核利用率不足。

我把图像划分成固定大小的 tile，例如每个 tile 包含一块连续像素区域。 多线程并行处理不同 tile。 每个 tile 只写自己负责的像素范围，最终 framebuffer 的索引由(x, y)唯一确定，所以不同线程不会写同一个像素，避免数据竞争。 相比“每个像素一个任务”，tile 粒度可以减少任务调度开销，也有更好的 cache locality。

```cpp
std::for_each(std::execution::par, tiles.begin(), tiles.end(), render_tile);
```

路径追踪采样需要大量随机数。 如果多个线程共享 RNG，会有锁竞争或数据竞争。 所以我使用 thread-local RNG，让每个线程有自己的随机数状态，减少同步开销。

未加 BVH 时，每条 ray 都要遍历大量三角形。 BVH 用层次包围盒先剔除不可能命中的区域。 ray 先和 AABB 求交，只有命中包围盒才继续访问子节点或叶子三角形，从而显著减少三角形求交次数。

[早期基准记录](https://github.com/JiaT-T/PathTracer-CPP/blob/eb1ecabde2c1b32c86b564a3af7c3c97eaa76f6d/README.md#benchmark)在 Core Ultra 9 275HX 上运行 `PBR_Benchmark()`，分辨率 800 × 450，每像素 400 次采样，最大深度 20。串行耗时 65.3296 秒，并行耗时 29.9941 秒，加速约 2.18 倍。

这组数据只比较当时的串行与并行路径。[后续实现的测试说明](https://github.com/JiaT-T/PathTracer-CPP/blob/1773aa76447afaa7626dce93f07990952ae51ec9/README.md)记录了旧场景的面积光朝向问题。修正光源、改用迭代积分器或更换机器后，不能直接沿用这个倍率。

高 spp 仍然是主要成本。 复杂场景下 BVH traversal、材质 BSDF 计算、环境光采样和内存访问仍然占比较高。 不同 tile 的复杂度不同，也可能造成线程负载不均衡。

## 实时渲染中的 IBL

离线路径追踪可以对环境光做大量采样。 实时渲染不能每个像素每帧采很多条环境光方向。 所以把环境光积分拆成可以预计算的部分和运行时快速查表的部分。

[Split-Sum IBL](/graphics/split-sum-ibl/) 用法线查询漫反射辐照度，用反射方向和粗糙度查询预滤波环境图，再以视角和粗糙度查 BRDF LUT，组合镜面项 `prefilteredEnv × (F0 × scale + bias)`。

命令提交、Back Buffer、Present 和 Fence 的关系见 [DX12 是如何将一帧绘制到屏幕上的](/posts/dx12/)。

原文：[项目细节](<https://www.yuque.com/u62694975/iaaa/erbuu8ky9dn39bpn>)
