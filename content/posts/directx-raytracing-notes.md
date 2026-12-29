---
title: "DXR 基础笔记"
slug: "directx-raytracing-notes"
summary: "记录 DXR 着色器、TLAS 与 BLAS、光线追踪管线，以及资源描述结构在 CPU 与 GPU 之间的作用。"
categories: ["DirectX 12"]
tags: ["DirectX 12", "DX12", "DXR", "Ray Tracing", "Acceleration Structure"]
date: "2026-03-01T13:52:00.000Z"
lastmod: "2026-03-07T03:13:56.000Z"
draft: false
yuque_slug: "rk3k1k9ql8uytqkh"
source: "https://www.yuque.com/u62694975/iaaa/rk3k1k9ql8uytqkh"
---

<a id="ua75cee01"></a>
## DXR 的五种着色器

CPU 在派发前准备几何体、实例、管线状态和着色器表。`DispatchRays` 启动光线生成着色器，后者通过 [TraceRay](/posts/dxr-dx12-functions/) 发出射线。沿途访问哪些几何体、是否命中、最后需要哪段着色逻辑，都取决于这条射线的遍历结果。

| 着色器 | 执行时机 | 典型职责 |
| --- | --- | --- |
| Ray Generation | 每个派发位置的入口 | 构造相机射线，初始化 Payload，写回颜色 |
| Intersection | 遍历程序化图元的包围盒时 | 计算真实交点，通过 `ReportHit` 报告候选命中 |
| Any Hit | 需要进一步判定的候选交点 | 根据透明度裁剪等条件忽略交点，或提前结束搜索 |
| Closest Hit | 确定最终接受的最近交点后 | 插值属性、查询材质并计算着色结果 |
| Miss | 没有接受的交点 | 返回背景或环境光 |

<a id="r9Mga"></a>

---

<a id="u95e15a6a"></a>
## 关于 TLAS 和 BLAS

<a id="u24c13e11"></a>在 DXR中，我们不再是简单地把顶点丢给管线去画三角形，而是要在三维空间中发射数百万条光线，并计算它们与场景的交点。这是一个极其恐怖的计算量。为了让顶级显卡能在几毫秒内算完，我们必须建立一种极其高效的空间数据结构

<a id="u96d810f8"></a>一种解决方法是，创建包围盒（BV），此时光线只需要分别求出在三组相对平面之间的区间，再取交集，如果与BV存在交集，则进一步对包含在其中的物体进行求交；反之，如果光线与更大的BV都没有交集，就更不可能与位于其中的物体存在交集。

<a id="u5abf286a"></a>但当场景内的物体变多时，这样的计算速度仍然很低，于是可以采用层次包围盒的方法（BVH），即在多个包围盒形成的集合之外再嵌套包围盒，检测原理同上。

<a id="ud1cd1110"></a>但但但但但是，整个场景中只存在一个BVH还是不够，如果场景中的一个物体出现了移动（哪怕只有1mm），它在世界空间中的包围盒也需要更新，但它本身的几何形状可能一点都没变。因此将加速结构分为TLAS（Top-Level Acceleration Structure）和BLAS（Bottom-Level Acceleration Structure）。

其中，BLAS 对应 Local Space 中的一组几何体，TLAS 组织这些几何体的实例。实例描述中包含变换矩阵和对应 BLAS 的 GPU 地址。这样就可以将光线变换至 BLAS 所在的 Local Space 进行求交。

<a id="H2Knf"></a>

---

<a id="u8c30189c"></a>
## 构建 RTPSO

建立光追管线状态对象（RTPSO）时，DXIL 库提供着色器导出名称，命中组描述关联相应导出。Shader Config 指定 Payload 与交点属性的最大字节数，Pipeline Config 则限制嵌套 `TraceRay` 的深度。

<a id="R1kfv"></a>

---

<a id="u4b0e33c2"></a>
## 关于 Desc 的一些理解

`D3D12_RESOURCE_DESC` 描述资源的维度、格式、Mip 层数、采样设置和用途标志。描述符指定如何访问资源，根签名则规定着色器参数与绑定位置的对应关系。

比如，如果没在 `Flags` 里声明 `D3D12_RESOURCE_FLAG_ALLOW_RENDER_TARGET`，哪怕这块内存再大，它也不能作为渲染目标。

<a id="jNXhX"></a>

---

<a id="u05d252c0"></a>
## CBV，SRV，UAV 等等都是什么东西？

| HLSL 寄存器 | 绑定内容 | 例子 |
| --- | --- | --- |
| `b` | CBV（常量缓冲区视图）或根常量 | 相机矩阵、帧常量 |
| `t` | SRV（着色器资源视图） | 纹理、顶点数据、TLAS |
| `s` | Sampler | 过滤与寻址模式 |
| `u` | UAV（无序访问视图） | 光追输出纹理、可写缓冲区 |

全局根签名可绑定整次派发共用的场景数据。局部根签名可为每条着色器记录提供不同参数。

<a id="WkEwj"></a>

---

<a id="uc287837d"></a>
## SBT（Shader Binding Table）

不同于光栅化，在DXR中，CPU无法预知光线会打在哪个材质的表面，因此需要提前写好SBT。比如当光线击中玻璃材质时，就根据相应的记录找到命中组，当什么也没有击中时，就调用 Miss 着色器。

Shader Binding Table（SBT，也称 Shader Table）按用途存放 Ray Generation、Miss 和 Hit Group 等记录。每条记录以着色器标识符开头，随后可以带局部根参数。例如实例 0 和实例 1 共用同一段 Closest Hit 代码，却能通过不同记录绑定不同材质。命中组索引由实例、几何序号和射线类型共同决定。

<a id="ua41229d4"></a>也就是说，现在渲染的主体是一束光线，我们跟着光线的路径进行着色，而不是像光栅化的时候那样，逐物体的去进行渲染

<a id="WPnaI"></a>

---

<a id="uf158f9be"></a>
## RayGen 着色器的 Payload

`Payload` 是调用方与相关着色器之间传递的自定义数据。阴影射线可以只带可见性标志，辐射射线则可能需要颜色和递归层数。三角形的重心坐标由交点属性提供，和 Payload 分开。减少 Payload 大小有助于降低资源压力，具体物理存储由编译器和驱动决定。

<a id="sG2Tg"></a>

---

<a id="u44de81ae"></a>
## Hit Group 的组成与作用

三角形有内建求交逻辑。程序化图元通常用 AABB 描述范围，再提供 Intersection 着色器。Hit Group 将同一类图元的求交和命中逻辑关联起来。对于不透明三角形，常见组合只需要 Closest Hit。

<a id="uTNAu"></a>

---

<a id="ub8ca7765"></a>
## vector 的 data() 函数的作用

<a id="ud7a5b8ca"></a>`.data()`<strong> 方法的作用，就是向 </strong>`std::vector`<strong> 索要它内部那块</strong><strong>连续内存的起始原生指针 (Raw Pointer)</strong><strong>。</strong>

- <a id="ud71f5a7d"></a><strong>比喻：</strong>`std::vector`<strong> 就像是一艘高度现代化的集装箱货轮（有船长、航海日志、容量信息）。</strong>`memcpy`<strong> 是码头上的巨型起重机，它只负责吊装里面的货物（数据）。</strong>`.data()`<strong> 就是打开货舱盖，直接把第一个集装箱的挂钩交到起重机手里。</strong>

<a id="dWHo8"></a>

```cpp
// mapped 指向容量足够的已映射上传缓冲区。
if (!matrices.empty()) {
    std::memcpy(mapped, matrices.data(),
                matrices.size() * sizeof(matrices[0]));
}
```

这里要求矩阵元素可按字节复制，且内存布局、矩阵主序和着色器读取约定一致。再次写入缓冲区之前，还需要确认 GPU 已完成读取，参见 [Fence 与帧资源复用](/posts/directx12-hresult/#fence)。

原文：[DXR](<https://www.yuque.com/u62694975/iaaa/rk3k1k9ql8uytqkh>)
