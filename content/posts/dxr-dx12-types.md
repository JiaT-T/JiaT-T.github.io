---
title: "DXR / DX12 常用类型"
slug: "dxr-dx12-types"
summary: "记录 IDxcBlob、DXC 编译产物和 XMVECTOR 等 DirectX 开发中的常用类型。"
categories: ["DirectX 12"]
tags: ["DirectX 12", "DX12", "DXR", "DXC", "HLSL"]
date: "2026-03-22T11:36:33.000Z"
lastmod: "2026-03-22T11:37:06.000Z"
draft: false
yuque_slug: "pdqkkw46v93xhzlt"
source: "https://www.yuque.com/u62694975/iaaa/pdqkkw46v93xhzlt"
---

<a id="u444f1226"></a>
## IDxcBlob

<a id="ubd4bd6f7"></a>Blob的全名 ：  Binary Large Object（二进制大对象）

<a id="u3d606c6f"></a>`IDxcBlob` 属于 <strong>CPU 准备数据</strong> 这一阶段的产物  ， 本质上就是对一块内存的封装

比如将 HLSL Shader 代码交给 DirectX Shader Compiler（简称 DXC），编译出的 DXIL（DirectX Intermediate Language）是中间表示，编译结果可以用一个 `IDxcBlob` 来保存。

<a id="u745f385c"></a>
## XMVECTOR

<a id="ue4d7c385"></a>一个四维向量

原文：[类型](<https://www.yuque.com/u62694975/iaaa/pdqkkw46v93xhzlt>)
