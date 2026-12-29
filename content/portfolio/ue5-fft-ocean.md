---
title: "UE5-FFT-Ocean · FFT 海面模拟"
heading: "FFT 海面模拟"
description: "用 Niagara 在 GPU 上计算海浪，把波面的位移和着色数据写入纹理。水面材质读取不同尺度的结果，表现远处的涌浪、近处的细波和浪尖的泡沫。"
layout: project
project: ocean
domain: UE5-FFT-Ocean
edition: UE 5.6
revision: 852678958d6a895a8d01af36e127ae071b7a8855
cover:
  image: media/ocean/cover.webp
  caption: "Ocean 测试关卡 · 逆光下的海浪轮廓、反光与泡沫"
chapters:
  - {id: waves, label: 海面模拟, title: "怎样把随时间变化的波谱变成海浪？"}
  - {id: shading, label: 水面材质, title: "波浪轮廓和浪尖细节分别从哪里来？"}
  - {id: preview, label: 工程预览, title: "从 Ocean 关卡查看模拟结果"}
---

{{< chapter "waves" >}}
<div class="case-explain">
  <div>
    <h3>更新波谱</h3>
    <p>不同尺度的波浪需要不同的采样范围。Niagara 系统 <code>FX_Ocean_Water</code> 按级联组织网格，先生成初始波谱，再随时间更新各个频率分量。</p>
  </div>
  <div>
    <h3>先按行，再按列</h3>
    <p>二维逆 FFT 分成行、列两次一维变换。工程中的 USH 辅助代码以 256 个采样点为一组，经过 8 级蝶形运算，在组共享内存中交替读写中间结果。</p>
  </div>
  <div>
    <h3>把结果交给水面材质</h3>
    <p>模拟结果分别写入顶点和像素属性纹理。导出时，越过网格边界的采样坐标会绕回另一侧，相邻位置的查询仍落在同一级联内。</p>
  </div>
</div>
<p class="case-refs">{{< src-link "USHFile/OceanWaterFFT.ush#L19-L60" "蝶形运算" >}} {{< src-link "USHFile/OceanExport.ush#L3-L16" "网格边界与级联偏移" >}}</p>

{{< chapter "shading" >}}
<div class="case-pair">
  <div>
    <h3>让几何轮廓跟上大浪</h3>
    <p>顶点阶段采样位移，推动高密度平面形成波峰和波谷。大浪会把顶点推到原网格的包围盒之外，镜头转动时可能提前剔除仍然可见的水面。工程为此调大了海面网格的包围范围。</p>
  </div>
  <div>
    <h3>让细波改变反光</h3>
    <p>像素阶段读取四级级联的属性纹理，用波面变化和粗糙度控制反光。泡沫与阳光散射分别由材质函数处理，可以单独调试浪尖的白色区域和逆光下的水体颜色。</p>
  </div>
</div>
<p class="case-refs">{{< src-link "README.md#L7-L37" "模拟阶段与材质目录" >}}</p>

{{< chapter "preview" >}}
<p class="case-intro">用 UE 5.6 打开 <code>FFT_Ocean.uproject</code>，保持 Niagara 可用。进入默认的 Ocean 关卡，等待着色器编译完成。可以从 <code>FX_Ocean_Water</code> 跟踪输出纹理，再打开 <code>M_PreviewOceanWater</code> 查看各级采样和材质函数。</p>
<p class="case-note">模拟流程基于 <a href="https://dev.epicgames.com/community/learning/tutorials/qM1o/unreal-engine-ocean-simulation">Epic 社区的 Ocean Simulation 教程</a>。个人迭代集中在材质调参、散射修正和网格包围范围。FFT 辅助代码保留了 Intel 的原始版权和许可声明。</p>
<p class="case-refs">{{< src-link "Config/DefaultEngine.ini#L3-L5" "默认关卡" >}} {{< src-link "README.md#L39-L66" "运行与来源说明" >}}</p>
