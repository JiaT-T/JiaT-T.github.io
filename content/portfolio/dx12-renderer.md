---
title: "DX12-Renderer · Sponza 实时渲染"
heading: "DX12-Renderer"
description: "沿着 Sponza 中庭的光影看一帧画面怎样生成。这个 C++ 前向渲染器用 DirectX 12 管理 GPU 资源，在 HLSL 中处理直接光照、环境反射与阴影。"
layout: project
project: dx12
domain: Real-time Rendering
edition: C++ · HLSL
revision: f2082b7e0c4ec118ea5e41ab1c699b8d98fa607c
sourcebase: DX12
cover:
  image: media/dx12/cover.webp
  caption: "渲染器实机截图 · 使用外部 Sponza 模型与 HDR 环境贴图"
chapters:
  - {id: frame, label: 渲染流程, title: "从廊柱的投影看一帧画面"}
  - {id: lighting, label: 环境光照, title: "阴影里的材质为什么还有明暗变化？"}
  - {id: assets, label: 运行与资源, title: "复现中庭场景"}
---

{{< chapter "frame" >}}
<div class="case-explain">
  <div>
    <h3>先从光源看中庭</h3>
    <p>每帧先把阴影贴图从着色器读取状态切到深度写入状态。渲染器只绑定深度目标，绘制不透明物体，记录从光源出发最先碰到的表面。写完后再切回可采样状态。</p>
    <p class="case-refs">{{< src-link "@/ShapesApp.cpp#L1125-L1148" "阴影贴图与资源屏障" >}}</p>
  </div>
  <div>
    <h3>再从相机看地面</h3>
    <p>主通道先画天空，再绘制场景。像素着色器把地面上的点投到光源空间，取周围 3 × 3 个位置比较深度。九次比较的平均值控制直接光的强度，让阴影边缘柔和过渡。</p>
    <p class="case-refs">{{< src-link "@/Shaders/Color.hlsl#L142-L178" "PCF 阴影采样" >}}</p>
  </div>
  <div>
    <h3>交给 GPU，轮换帧资源</h3>
    <p>提交命令并调用 Present 后，渲染器给这组帧资源记下 Fence 值。CPU 再次使用这组资源时，先检查 GPU 的完成进度。只有上一轮还在使用它时，CPU 才等待，再更新物体、材质和相机常量。</p>
    <p class="case-refs">{{< src-link "@/ShapesApp.cpp#L302-L373" "提交一帧" >}} {{< src-link "@/ShapesApp.cpp#L2762-L2781" "复用前的同步" >}}</p>
  </div>
</div>

{{< chapter "lighting" >}}
<div class="case-pair">
  <div>
    <h3>把环境积分留在初始化阶段</h3>
    <p>同一张 HDR 环境贴图会照亮许多表面。渲染器在启动时生成三份资源，分别存储 BRDF 积分、不同粗糙度下的预过滤环境光和漫反射辐照度。这样每帧可以直接查表和采样贴图。</p>
    <p class="case-refs">{{< src-link "@/ShapesApp.cpp#L277-L290" "初始化" >}} {{< src-link "@/Shaders/PrefilterEnvMap.hlsl#L86-L123" "GGX 预过滤" >}}</p>
  </div>
  <div>
    <h3>让粗糙度控制反射</h3>
    <p>着色器沿法线读取漫反射光照，沿反射方向按粗糙度选择镜面贴图的 mip 层。表面越粗糙，反射越模糊。阴影只衰减直接光，背光的拱廊仍能收到环境光。最后对合成结果做 ACES 色调映射和 Gamma 校正。</p>
    <p class="case-refs">{{< src-link "@/Shaders/Color.hlsl#L179-L218" "主像素着色器" >}}</p>
  </div>
</div>

{{< chapter "assets" >}}
<p class="case-intro">在支持 DirectX 12 的 Windows 设备上，用 Visual Studio 2022 和 CMake 构建。仓库默认使用程序生成的 PBR 校验场景。复现上图需自行准备有使用许可的 Sponza 模型、材质贴图与 HDR 环境图，通过 <code>DX12_ASSET_ROOT</code> 指定资源目录。</p>
<p class="case-refs">{{< src-link "README.md" "构建与运行" >}} {{< src-link "ASSETS.md" "外部资源说明" >}} {{< src-link "@/ShapesApp.cpp#L2550-L2573" "场景选择" >}}</p>
