---
title: "UE5 材质备忘录"
slug: "ue5-material-reference"
summary: "整理主材质、风格化着色、后处理描边、程序化表面、运行时材质控制与性能对比。"
categories: ["Unreal Engine"]
tags: ["Unreal Engine", "Materials", "PBR", "NPR", "Rendering"]
date: "2026-06-09T07:36:23.000Z"
lastmod: "2026-06-21T07:43:56.000Z"
draft: false
yuque_slug: "xle6wz959o7asdvg"
source: "https://www.yuque.com/u62694975/iaaa/xle6wz959o7asdvg"
---

## PBR Master Material

一个支持 packed ORM、normal map、detail normal、emissive、clear coat、wetness、vertex color blend 的主材质。通过材质实例复用同一套参数体系。

## NPR Character Shader

ramp diffuse、step specular、rim light、matcap、outline。

## Post Process Outline

用 depth / normal / custom stencil 做边缘检测。需要注意 SceneTexture、CustomDepth、Blendable Location。

## Procedural Surface

雪地、湿润、苔藓、沙地、岩石高度混合。重点是 world position、noise、triplanar、height blend。

## Runtime Material Control

C++ 或 Blueprint 控制 Material Instance Dynamic，比如受伤变色、溶解进度、扫描线、雨天 wetness。

## Optimization Case Study

同一个材质做高/低两个版本，对比 texture samples、instruction count、shader complexity、static switch。

原文：[UE5材质备忘录](<https://www.yuque.com/u62694975/iaaa/xle6wz959o7asdvg>)
