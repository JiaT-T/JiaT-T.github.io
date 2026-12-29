---
title: "DXR / DX12 常用函数"
slug: "dxr-dx12-functions"
summary: "整理 TraceRay 的参数、光线递归深度设置和 OMSetStencilRef 等函数的用途。"
categories: ["DirectX 12"]
tags: ["DirectX 12", "DX12", "DXR", "HLSL", "Ray Tracing"]
date: "2026-03-22T11:36:51.000Z"
lastmod: "2026-03-22T11:37:20.000Z"
draft: false
yuque_slug: "ylfz9hlyr71qgbrb"
source: "https://www.yuque.com/u62694975/iaaa/ylfz9hlyr71qgbrb"
---

<a id="u73fefba8"></a>
## TraceRay（）函数
调用 [TraceRay](https://learn.microsoft.com/en-us/windows/win32/direct3d12/traceray-function) 后，从顶层加速结构开始遍历，在 BVH 中进行包围盒与三角形的相交测试。

<a id="uf6165c16"></a>在调用时，需要给出八个参数，e.g :

```hlsl
TraceRay(
    SceneBVH, // 1. RaytracingAccelerationStructure: 整个 3D 世界的加速结构
    RAY_FLAG_NONE, // 2. RayFlags: 光线行为标志位
    0xFF, // 3. InstanceInclusionMask: 剔除掩码（0xFF 仍会跳过实例掩码为零的物体）
    0, // 4. RayContributionToHitGroupIndex: SBT 命中组的基址偏移
    1, // 5. MultiplierForGeometryContributionToHitGroupIndex: SBT 几何体步进乘数
    0, // 6. MissShaderIndex: 如果啥都没撞到，调用 SBT 里的第几个 Miss 着色器
    Ray, // 7. RayDesc: 光线的起点、方向、长短
    payload // 8. Payload: 随光线传递的背包
);
```

<a id="ue73e2bf2"></a>
## SetMaxRecursionDepth（）函数

在 CreateRaytracingPipeline（）中被调用，设置 `TraceRay` 允许的最大嵌套深度。比如 RayGen 发出主射线，Closest Hit 里又调用一次 `TraceRay` 追踪阴影，所需深度至少为 2。

<a id="ue170d1d6"></a>
## OMSetStencilRef（）函数

<a id="ucf33136a"></a>全称是 `ID3D12GraphicsCommandList::OMSetStencilRef`

<a id="u5e2f1757"></a>可以拆解为：<strong>O</strong>utput <strong>M</strong>erger <strong>SetStencilRef</strong>erence，它用于在渲染管线的最后一个阶段（输出合并阶段）设置<strong>模板测试（Stencil Test）的参考值</strong>。

<a id="u0ebe1202"></a>
## XMMatrixShadow（）函数

<a id="udc0240fa"></a>用于构建在特定平面内投影所用的阴影矩阵，定义如下：

```cpp
inline XMMATRIX XM_CALLCONV XMMatrixShadow(
    FXMVECTOR ShadowPlane,
    FXMVECTOR LightPosition);
```

原文：[函数](<https://www.yuque.com/u62694975/iaaa/ylfz9hlyr71qgbrb>)
