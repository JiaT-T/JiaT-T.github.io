---
title: "Blender Character Short Skill · 角色短片制作工作流"
heading: "Blender Character Short Skill"
description: "把 AI Agent 接到 Blender 的角色制作流程。用外部配置描述每个角色，让材质、动作、场景和渲染步骤能在不同工程中复用。"
layout: project
project: blender
domain: Technical Art
edition: v48.3 · Python · Eevee · MCP
revision: 5304ead9250c6ecdd117fcfcc8c453a4c87476f2
sourcebase: blender-character-short
cover:
  image: media/blender/cover.webp
film:
  file: media/blender/nietiya-demo-1080p30.mp4
  time: "13.03 s"
  caption: "涅缇娅·亡歌 / 旖梦逝影　·　Eevee　·　1920 × 1080　·　30 fps　·　无声"
chapters:
  - {id: look, label: 角色外观, title: "先看全身，再决定哪些材质可以共用"}
  - {id: face, label: 面部合成, title: "怎样看清刘海下的眉眼？"}
  - {id: motion, label: 动作与场景, title: "一次抬手，两个观察距离"}
  - {id: workflow, label: 制作流程, title: "从分镜到可重开的 Blender 工程"}
  - {id: usage, label: 使用方式, title: "让 Agent 从现有工程开始"}
---

{{< chapter "look" >}}
<div class="case-row look-row">
  {{< shot "full-body-material-outline.png" "涅缇娅全身正面，黑色礼服、浅色长发与金色衣摆边线" "涅缇娅 · 全身材质与原生描边检查" >}}
  <div>
    <h3>从涅缇娅的礼服开始</h3>
    <p>把镜头拉远，看浅色头发能否从深色衣服中分出来，裙摆的金色纹饰是否还清楚，透明边缘是否被描成一圈黑线。短片里的人物外观参考华胥的材质参数，在 Eevee 中近似实现光照、投影与 Bloom。</p>
    <p>我把不同角色之间能重复使用的部分拆成材质配置和检查脚本。通用模块按组指定分段着色、主光和轮廓光方向。描边读取 PMX 的边线颜色与顶点权重，装饰、透明片和特殊材质可分别排除。</p>
    <p>工程里已经完成的合成随 <code>.blend</code> 保存。渲染直接使用这套节点，避免输出时再叠一次调色和辉光。</p>
    <p class="case-refs">{{< src-link "@/references/character-materials.md" "材质与描边" >}} {{< src-link "docs/DEMO-CREDITS.md" "短片制作说明" >}}</p>
  </div>
</div>
<div class="case-explain">
  <div><h3>01　核对角色基线</h3><p>导入 PMX / PMD 或复用已有 MMR 控制器。检查 FK、IK、手腕、手指和头部能否真正带动蒙皮，保存副本，再从独立进程重开。</p></div>
  <div><h3>02　选择外观路径</h3><p>几何、UV 和槽位一致时能迁移已有外观。换了网格，就在外部 JSON 中逐槽填入对象、索引、贴图、UV 层和哈希。无法确认的特殊材质保留原样。</p></div>
  <div><h3>03　验证材质响应</h3><p>替换材质可能让表情滑块仍在，却驱动了旧材质。对有原生材质变形的槽保留原着色并重新绑定，让权重从零升起再归零，检查显示、节点响应和其他槽是否被误改。</p></div>
</div>
<p class="case-refs">{{< src-link "@/references/character-materials.example.json" "打开配置模板" >}} {{< src-link "@/scripts/character_materials.py#L334-L428" "查看预检与写入" >}} {{< src-link "release/character-materials-evidence-v48_3.json" "合成样例的重开验证" >}}</p>

{{< chapter "face" >}}
<p class="case-intro">把整片头发调透明，会连带露出不该看见的皮肤和后方物体。角色项目用了两个视图层。主层保留原始头发与遮挡，接收层只移去指定前发和对应描边，两层共享几何、蒙皮和形态键。</p>
<div class="case-pair face-pair">
  <div>
    {{< shot "face-occlusion-layers.png" "银发双马尾角色的面部近景，前发覆盖眉眼" "局部遮挡 · 观察前发与眉、眼、睫毛的交界" >}}
    <h3>莱亚 · 分区域验证</h3>
    <p>将主层可见的前发与接收层眉、眼、睫毛的遮罩分别求交，再检查深度差和前景遮挡。假刘海阴影单独投影到脸部。这个案例检查过四项独立开关、近远、角度和少量时间样本。</p>
  </div>
  <div>
    {{< shot "face-composite-preview.png" "戴宽檐帽角色的正面预览，发丝遮住部分眉毛和睫毛" "正面合成 · 核对眉部和睫毛的独立贡献" >}}
    <h3>比安卡 · 换角色重测</h3>
    <p>同一方法换到新模型，需要重划区域。Eevee 正面测试中，单独切换眉透与睫透分别改变 1,072 和 898 个像素，并检查了前景遮挡。眼透、假阴影、紧深度门限、侧角和连续动作还要复测。</p>
  </div>
</div>
<aside class="case-callout"><strong>复用的是验证方法</strong><p>从两次实测中整理出分区、深度、前景保护与独立开关的检查步骤。当前通用材质 JSON 没有这四项效果的生成字段，实际遮罩与合成参数仍在各角色工程中配置。{{< src-link "@/references/facial-effects.md" "分层方法与实测范围" >}}</p></aside>

{{< chapter "motion" >}}
<div class="case-row reverse">
  {{< shot "expression-keyframe.png" "剧场中抬起戴手套的手，手肘、发梢、裙摆和身体轮廓清晰可见" "动作关键帧 · 手掌方向、肘部弯曲与服装轮廓" >}}
  <div>
    <h3>近景看手势和衔接</h3>
    <p>片中挥手和鞠躬来自两段外部录制动作。先校准朝向和脚底参考，按源骨架与目标骨架的骨段长度拟合比例，再接入已有 MMD / MMR 控制器。手指姿态、眨眼和微笑单独补足。</p>
    <p>通用片段脚本检查帧率与裁剪区间，过渡时对位置做线性插值，对骨骼旋转做四元数球面插值。停顿长短、脚下滑动和衣服穿插，还要回到正常速度的镜头中判断。</p>
    <p class="case-refs">{{< src-link "@/scripts/fit_body_motion.py#L41-L74" "比例与姿态拟合" >}} {{< src-link "@/scripts/compose_recorded_actions.py#L33-L80" "动作裁剪与衔接" >}}</p>
  </div>
</div>
<div class="case-row">
  {{< shot "scene-action-wide.png" "剧场广角，角色站在圆形地台中央，后方有立柱、入口与冷暖局部灯光" "同一动作的广角检查 · 人物尺度、活动范围与背景层次" >}}
  <div>
    <h3>远景看角色与环境的关系</h3>
    <p>简化剧场用圆形地台标出表演区。拉到广角后，可以同时看见脚底接触面、入口的冷色光和立柱的暖色亮边，也能判断抬手时轮廓会不会与背景重叠。</p>
    <p>需要新环境时，Agent 可读独立的场景 Skill，用白盒确定比例、行动空间和机位，再按集合组织模块、材质与局部灯光。已有场景则直接交回短片工程，由主流程负责角色受光、最终相机、色彩管理和后期。</p>
    <p class="case-refs">{{< src-link "blender-scene-building/references/scene-method.md" "场景方法" >}} {{< src-link "blender-scene-building/scripts/scene_handoff.py#L44-L95" "场景交接检查" >}}</p>
  </div>
</div>
<p class="case-note">场景工具能校验依赖、单位、原点、环境集合、相机锚点与待处理事项，也能提出灯光候选。场景搭建、方案选择和画面判断需要在 Blender 中实际完成。</p>

{{< chapter "workflow" >}}
<p class="case-intro">短片主入口组织角色、动作和交付。分镜确定以后，Agent 按任务查阅对应说明，选择脚本和外部配置。角色和场景通过保存工程交接，每一步都能在 Blender 里重新打开检查。</p>
{{< diagram "workflow" "工作流程 · 两个 Skill 与同一份短片工程" >}}
<div class="case-copy">
  <h3>分镜和资产先于批量渲染</h3>
  <p>从用户想表达的动作和结果出发，先排节拍、切镜点与表演范围。核对模型、贴图和动作授权，建立角色基线。用低成本预览检查整段视线、手势、接触和遮挡，修改影响物理的动作后重新烘焙。最后冻结画面与镜头。</p>
  <h3>Agent 怎样操作 Blender</h3>
  <p><code>SKILL.md</code> 给出步骤和选择条件，<code>references/</code> 记录各环节的输入和检查方法，<code>scripts/</code> 执行具体任务。主机 Python 可以直接启动后台 Blender，由内置 Python 调用 <code>bpy</code>。也可通过 MCP 作业服务提交阶段、查状态和日志。已有的 Blender MCP 可用于交互编辑，和后台作业分别记录。</p>
  <p class="case-refs">{{< src-link "@/SKILL.md" "角色短片 Skill" >}} {{< src-link "blender-scene-building/SKILL.md" "场景 Skill" >}} {{< src-link "@/references/verified-mcp-production.md" "MCP 作业路径" >}}</p>
  <h3>中途停止后，哪些帧能继续用？</h3>
  <p>续跑要核对工程哈希、脚本、Blender 版本、镜头切换和输出规格。逐帧校验 PNG 回执后才接受旧帧。换过相机或生产脚本，就要使用新的输出版本，避免把两次制作的画面混在一起。序列完整后交给 FFmpeg 编码，再完整解码检查尺寸、帧数和时长。</p>
  <p class="case-refs">{{< src-link "@/scripts/saved_project_render.py#L10-L54" "渲染与续跑" >}} {{< src-link "@/scripts/encode_saved_project.py#L6-L23" "编码与检查" >}}</p>
</div>
<dl class="scope-list">
  <div><dt>示范片</dt><dd>页首为仓库保存的 391 帧无声原片，已做完整解码和选帧检查。成片包含后续角色专用材质与渲染适配，尚未记录这一版的整段正常速度视觉验收。{{< src-link "release/demo-media.json" "影片记录" >}}</dd></div>
  <div><dt>可复用部分</dt><dd>角色基线检查、材质配置、片段处理、场景交接、渲染与编码可以分开使用。新项目默认 Eevee、1280 × 720、24 fps。已有工程沿用保存的帧率。</dd></div>
  <div><dt>手动决策</dt><dd>剧情和动作选择、骨骼映射、特殊材质适配、镜头及成片验收仍需逐项目完成。<code>build</code> 只检查运行环境并准备基线和外观。</dd></div>
</dl>

{{< chapter "usage" >}}
<div class="case-copy">
  <h3>准备本地环境</h3>
  <p>从仓库选择 <code>blender-character-short</code>，放入支持 SKILL.md 的客户端技能目录。需要搭景时再安装 <code>blender-scene-building</code>。准备兼容的 Blender、可用的图形设备、MMD Tools，以及主机 Python 的 NumPy、Pillow、imageio-ffmpeg。使用 MMR 路线另需匹配的 MikuMikuRig 与 Rigify。</p>
  <p>把项目 JSON、授权模型、贴图、映射和动作库留在 Skill 外。可先在仓库根目录运行以下两条命令，无需启动 Blender。第二条只检查示例配置语法。</p>
  <div class="case-code">
    <div class="code-heading">命令行 · 检查入口与模板</div>
{{< highlight shell "linenos=false" >}}
python -B blender-character-short/scripts/short_project.py --help
python -B blender-character-short/scripts/character_materials.py validate --config blender-character-short/references/character-materials.example.json --syntax-only
{{< /highlight >}}
  </div>
  <p>填好真实路径、版本和哈希后，按使用说明运行 <code>doctor</code> 和 <code>baseline</code>，按模型条件选择 <code>look</code> 或单独配置材质。完成表演、场景、物理和镜头后，将新工程与哈希写回项目，执行 <code>render</code>、<code>encode</code>。</p>
  <div class="case-links">
    <a class="btn btn-primary" href="https://github.com/JiaT-T/blender-character-short-skill">GitHub 仓库 ↗</a>
    {{< src-link "@/references/usage.md" "中文使用说明" >}}
    {{< src-link "@/references/mcp-setup.md" "MCP 配置" >}}
  </div>
</div>
<section class="case-credits">
  <h3>示范素材与署名</h3>
  <p>非商业同人制作展示。涅缇娅·亡歌 / 旖梦逝影，模型制作 战双帕弥什 / 1010浣，角色及模型最终版权归广州库洛科技有限公司。面部案例来自不同角色工程。展示仅包含成品静帧与视频。</p>
  <p>挥手与鞠躬取自 <a href="https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset">Bandai Namco Research Motion Dataset 1</a>，2022 Bandai Namco Research Inc. All Rights Reserved. 按 <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a> 使用，经过校准、重定向、动作衔接、表情与手势补充、分镜和剪辑。</p>
  <p class="case-refs">{{< src-link "docs/DEMO-CREDITS.md" "影片完整借物表" >}} {{< src-link "docs/README-MEDIA-CREDITS.md" "静帧来源" >}} {{< src-link "THIRD_PARTY_NOTICES.md" "第三方说明" >}}</p>
</section>
