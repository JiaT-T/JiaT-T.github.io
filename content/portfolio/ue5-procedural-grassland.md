---
title: "UE5-Procedural-Grassland · 程序化草地"
heading: "程序化草地"
description: "用 PCG 在地形上生成疏密不同的草簇，为道路和障碍物留出空间。再把每个实例的随机值传给材质，让相同的草叶网格呈现不同的颜色和姿态。"
layout: project
project: grassland
domain: UE5-Procedural-Grassland
edition: UE 5.8
revision: cadedf6d7f0f05d19e779edf86530926184bb4db
cover:
  image: media/grassland/cover.webp
  caption: "Grass 测试关卡 · UE 编辑器截图，保留了场景里的白色测试物体和选框"
chapters:
  - {id: distribution, label: 草地生成, title: "怎样让草成簇生长，又给小路留出空间？"}
  - {id: material, label: 材质与距离, title: "近处看草叶，远处看覆盖"}
  - {id: preview, label: 工程预览, title: "在编辑器里重新生成草地"}
---

{{< chapter "distribution" >}}
<div class="case-explain">
  <div>
    <h3>先确定可生长区域</h3>
    <p><code>PCG_Grass</code> 在 Landscape 上采样，再用 Difference 从候选点中剔除道路和障碍物。道路用 Spline 描述，场景物体通过 Actor 标签参与查询。调整路径后，重新生成即可更新边界。</p>
  </div>
  <div>
    <h3>让相邻草叶形成一簇</h3>
    <p>公共子图用 Voronoi 噪声给采样点写入 <code>ClumpID</code>。按取值区间分组后，每组分别调整旋转和缩放。相邻点共享草簇特征，簇内仍保留随机变化。</p>
  </div>
  <div>
    <h3>合并后再处理重叠</h3>
    <p>不同分支的草点可能落在同一块地面上。先用 Merge 汇总各路结果，再用 Self Pruning 去掉过近的点，最后由 Static Mesh Spawner 生成分层实例网格（HISM）。</p>
  </div>
</div>
<p class="case-refs">{{< src-link "README.md#L27-L59" "PCG 主图与公共子图" >}} {{< src-link "README.md#L95-L103" "道路与物体剔除" >}}</p>

{{< chapter "material" >}}
<div class="case-pair">
  <div>
    <h3>草叶为什么会整体偏移？</h3>
    <p>材质用世界位置偏移（WPO）弯曲草叶。曲线算出的是偏移向量，用位置变换会把实例的平移也带进来。改用 <code>TransformVector</code> 后，草叶可以围绕自己的根部弯曲。材质还会读取实例自定义数据，调整草色和形态。</p>
  </div>
  <div>
    <h3>让同一批实例适应观察距离</h3>
    <p>早期按 PCG 网格层级分别生成近、中、远景，重复了多组采样和过滤。现在把距离切换交给 Static Mesh LOD，配合不同材质实例减弱远景风动和高光。超过剔除距离后，由地表材质延续草地的颜色。</p>
  </div>
</div>
<p class="case-refs">{{< src-link "README.md#L60-L94" "草材质、实例数据与 LOD" >}}</p>

{{< chapter "preview" >}}
<p class="case-intro">用 UE 5.8 构建并打开 <code>Proceduarl_Grass.uproject</code>，确认 PCG 插件可用。在 Grass 关卡中选中 PCG Volume，移动 Spline 或带标签的 Actor，依次执行 Cleanup 和 Generate，观察草簇边界的变化。</p>
<p class="case-note">交互草地仍在实验中。蓝图引用了当前状态与历史状态两张 Render Target，以及笔刷、复制和衰减材质。上图展示静态分布，交互弯曲与恢复效果仍需在编辑器内验证。</p>
<p class="case-refs">{{< src-link "Config/DefaultEngine.ini#L1-L4" "默认关卡" >}} {{< src-link "README.md#L104-L139" "打开工程" >}} {{< src-link "README.md#L148-L166" "交互实验与素材说明" >}}</p>
