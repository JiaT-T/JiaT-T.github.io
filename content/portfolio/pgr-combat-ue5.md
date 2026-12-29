---
title: "PGR Combat UE5 · 七实·芒星之迹战斗系统"
heading: "七实·芒星之迹"
description: "在 UE5 中复刻《战双帕弥什》的双形态战斗。从一颗信号球到一整套连招，研究客户端怎样协调输入、动画、命中与资源结算。"
layout: project
project: pgr
domain: PGR Combat UE5
edition: v1.0.0
revision: 86ba02a4a2d65d596bb46ca60a2653e27b7f8c05
sourcebase: Source/PGRCombat/Private
cover:
  image: media/pgr/cover.webp
  caption: "剑盾必杀「天宇贯星击」 · v1.0.0 实机"
chapters:
  - {id: combat, label: 实机演示, title: "同一套输入，两条战斗路线"}
  - {id: architecture, label: 系统架构, title: "角色决定出哪招，组件负责何时生效"}
  - {id: sequence, label: 技能时序, title: "红球二段何时扣库存？"}
  - {id: rendering, label: 表现与优化, title: "让镜头、声音与特效跟上动作"}
  - {id: release, label: 验证与试玩, title: "把战斗路线变成可重复的测试"}
clips:
  - name: sword
    time: "4.1 s"
    label: 剑盾四连
    action: Attack01–04
    title: 轻击如何接上下一段
    text: "左键或 J 输入普攻。剑盾四段各有自己的缓存区和衔接窗。稍早按下可以等到窗口打开，错过续段截止点，再按就从首段开始。"
    tip: "看剑光与角色落脚的节奏。方向键也要等到移动取消窗，已受理的续段优先。"
  - name: axe
    time: "4.1 s"
    label: 盾斧重击
    action: Attack42
    title: 留住长按需要的资源
    text: "常规对练中，至少 50 星芒时点按黄球切到盾斧。四段强化普攻按关键帧消耗星芒、积累超量。星芒或超量达到 100 时可长按 J 发动重击。"
    tip: "具备重击资格且处于待机时，先等手势判定。否则首段轻击会在第 6 帧提前消耗星芒。"
  - name: sword-ultimate
    time: "7.5 s"
    label: 剑盾必杀
    action: Attack51
    title: 天宇贯星击 · 焚烧
    text: "剑盾下积累至少 50 星芒，长按黄球发动焚冲，分段消耗星芒。等武器分离并回到剑盾，满足 80 SP 后按 R。"
    tip: "观察园丁血条下方的状态。焚冲积累易燃，剑盾必杀命中后转为焚烧。"
  - name: axe-ultimate
    time: "6.2 s"
    label: 盾斧必杀
    action: Attack52
    title: 万兆碎星斩 · 雷
    text: "同样从红蓝球起手，点按黄球切形，接四段强化盾斧和坠星崩殛。达到 80 SP 后按 R，规则按生效中的形态选择必杀。"
    tip: "镜头沿盾斧轨迹切入特写。收招后恢复跟随视角和操作层，角色回到剑盾。"
---

{{< chapter "combat" >}}
<p class="case-intro">我选择七实，是因为同一个按键会随形态、资源和按住时间改变含义。黄球可以切换武器，也能发动持续攻击。动画还没结束时，玩家可能已经按下下一招。我借助 AI Agent 梳理动作配置、实现客户端逻辑，并在单机训练场用自动输入和实机回放验证衔接。</p>

{{< combat-reel >}}
<p class="case-note">四段均为无声实机录像，含快速闪光，点击后播放。取自{{< src-link "docs/showcase/README.md" "早期试玩版演示" >}}，其中双必杀录于 2b520dba。首图及下方战斗截图取自 v1.0.0，GM 面板另标版本。</p>
<details class="case-breakdown">
  <summary>盾斧四连怎样把 100 星芒转成 300 超量？</summary>
  <p>以满星芒、零超量起手，每段都打到结算点。表中的帧是动作配置使用的 20 Hz 逻辑帧，播放进度取自当前 Montage。</p>
  <table class="route-table">
    <thead><tr><th>动作</th><th>结算帧</th><th>剩余星芒</th><th>累计超量</th></tr></thead>
    <tbody>
      <tr><th>Attack61</th><td>6</td><td>90</td><td>30</td></tr>
      <tr><th>Attack62</th><td>18</td><td>65</td><td>105</td></tr>
      <tr><th>Attack63</th><td>15</td><td>35</td><td>195</td></tr>
      <tr><th>Attack64</th><td>18</td><td>0</td><td>300</td></tr>
    </tbody>
  </table>
  <p>每帧先推进动画，再结算标记，最后处理同帧缓存。第二段结算后超量就达到了重击门槛。若在标记前被打断，该段不会消耗星芒。结算前先清掉待处理的段号，资源广播即使触发新的动作，也无法再扣一次。</p>
  <p class="case-refs">{{< src-link "@/Combat/NanamiFormComponent.cpp#L23-L44" "分段配置" >}} {{< src-link "@/Combat/NanamiFormComponent.cpp#L317-L338" "关键帧结算" >}}</p>
</details>

<div class="case-pair">
  <div>
    {{< shot "air.png" "七实用蓝球把园丁打至离地" "蓝球挑空 · GardenAir 受击测试" >}}
    <h3>闪避、位移与命中</h3>
    <p>WASD 决定移动方向。按左 Shift 时，有方向输入就把闪避根运动转向输入方向，无方向则后闪。极限闪避可以触发超算，红蓝球起手也有格挡反击机会。</p>
    <p>命中要能经受帧率波动。一次更新跳过多帧时，判定会按顺序补查跨过的技能帧，插值双方位置。顿帧时只更新位置，避免重复伤害。</p>
    <p class="case-refs">{{< src-link "@/Character/PGRCombatCharacter.cpp#L194-L220" "根运动转向" >}} {{< src-link "@/Combat/NanamiStrike.cpp#L100-L136" "命中采样" >}}</p>
  </div>
  <div>
    {{< shot "targets.png" "三名园丁围绕角色，红色标记锁定了其中一名目标" "多目标训练 · 手动锁定其中一名园丁" >}}
    <h3>园丁怎样追击和还手</h3>
    <p>默认对手会主动追近，在五招候选中结合距离、朝向、冷却与路径条件决定是否出招。玩家侧处理受击、击倒、起身和反击。三目标预设可以用 Tab 切换锁定对象。</p>
    <p>训练属性按等级、阶级等配置计算生命、攻击与防御。盾斧形态提供额外护盾，HUD 同时显示对手血量、状态和当前目标。</p>
    <p class="case-refs">{{< src-link "@/Training/GardenerPursuit.cpp#L101-L144" "追击决策" >}} {{< src-link "@/Training/NanamiDefenseComponent.cpp" "受击处理" >}} {{< src-link "@/Combat/NanamiProfile.cpp" "训练属性" >}}</p>
  </div>
</div>

{{< chapter "architecture" >}}
<p class="case-intro">把“可以接什么”与“现在能不能播”分开。角色规则读状态，给出动作候选。C++ 对照正在播放的动画检查窗口，真正起播后才提交这次动作的结果。</p>
{{< diagram "architecture" "系统架构 · 从输入到动作与表现" >}}
<div class="case-explain">
  <div><h3>规则随角色变化</h3><p>每个角色各有 Combat 和 Motion。一个 GameInstance 共享一份 QuickJS 环境，PuerTS 把指令、按键阶段和方向信息交给 TypeScript。注册表按 <code>RuleSetId</code> 找到七实，普攻查段号，红蓝球查库存和派生资格。黄球的按住与松手由形态组件先区分。</p>
  <p class="case-refs">{{< src-link "TypeScript/PGR/main.ts" "脚本入口" >}} {{< src-link "TypeScript/Combat/Characters/Nanami/Startrail/NanamiRules.ts" "七实选招" >}} {{< src-link "@/Combat/NanamiFormComponent.cpp#L491-L548" "黄球手势" >}}</p></div>
  <div><h3>配置共享，进度独立</h3><p>角色蓝图指定网格、动画类和动作表。Motion 用形态和 <code>ActionId</code> 先查覆盖表，再查共用表。从 Ability 类默认对象读取播放、缓存和取消窗口等 Task，校验重复项与时间范围，解析成当前角色的播放配置。运行进度保存在组件和 Montage 实例上。</p>
  <p class="case-refs">{{< src-link "@/Motion/CombatActionSet.cpp" "动作表" >}} {{< src-link "@/Combat/CombatMontageAbility.cpp#L53" "解析 Task" >}} {{< src-link "@/Motion/CombatMotionComponent.cpp#L33-L140" "播放与绑定" >}}</p></div>
  <div><h3>表现按需要订阅</h3><p>UMG 关心招式是否生效，监听逻辑事件。特效需要网格、播放起点和动画实例，直接监听 Motion。音频按动作路由播放，在对应采样点触发音效。这样同一条动画调速后，各部分仍有明确的时间依据。</p>
  <p class="case-refs">{{< src-link "@/UI/NanamiAbilityWidget.cpp#L288-L334" "HUD 订阅" >}} {{< src-link "@/Characters/Nanami/Startrail/Presentation/NanamiLocalVfxComponent.cpp#L270-L289" "特效订阅" >}} {{< src-link "@/Combat/NanamiActionAudio.cpp" "音频路由" >}}</p></div>
</div>
<aside class="case-callout"><strong>复用到哪里为止</strong><p>这里用自定义 UObject Ability 和配置型 Task，没有接入 UE 的 GAS。新动作可以复用播放、窗口校验与实例管理。当前注册表只有七实，战斗组件还直接检查她的重击资格、形态和音频路由。要支持第二个角色，仍需把这些判断从公共执行路径中拆出。</p></aside>

{{< chapter "sequence" >}}
<div class="case-row">
  {{< shot "entry.png" "固定种子的路线训练，右下角显示初始红蓝库存，底部为资源条" "路线训练起点 · SSS，5 红 3 蓝，星芒和 SP 均为零" >}}
  <div>
    <h3>复现一次 1 → 1 → 2</h3>
    <p>用 <code>Play-Routes.cmd -NanamiOrbSeed=1</code> 启动，贴近园丁，沿可衔接窗口按红、红、蓝。第一次按红只开启三秒派生资格。第二次红球三消，SS 及以上还能直接接一次蓝球二段。</p>
    <table class="route-table">
      <caption>固定输入下的起播结算</caption>
      <thead><tr><th>动作</th><th>红 / 蓝</th><th>星芒</th><th>SP</th></tr></thead>
      <tbody><tr><th>Attack11</th><td>5 / 3</td><td>0</td><td>0</td></tr>
      <tr><th>Attack12</th><td>2 / 3</td><td>50</td><td>12</td></tr>
      <tr><th>Attack22</th><td>2 / 0</td><td>100</td><td>24</td></tr></tbody>
    </table>
    <p class="case-refs">{{< src-link "@/Tests/NanamiCycleTest.cpp#L127-L140" "对照 Fund 测试断言" >}}</p>
  </div>
</div>
{{< diagram "sequence" "技能时序 · 剑盾红球二段 Attack12" >}}
<div class="case-copy">
  <h3>先缓存意图，窗口打开再查一次</h3>
  <p>键盘事件进入 <code>OnCombatInput</code>。红球经 <code>SubmitInput</code> 查询规则，剑盾形态下，有二段资格且还有红球才返回 Attack12。Motion 按 Montage 游标区分关闭、可缓存、可衔接。只进入缓存时，Combat 保留一条输入，等到窗口再消费，期间不扣球。</p>
  <p>如果等待时资格过期，<code>ConsumeBufferedInput</code> 会重查红蓝球分支，按此刻有效的招式执行。普通续段的动作编号若与缓存不符，则放弃这次输入。这样即使等待时换了形态或超算到期，也不会按旧状态扣球。</p>
  <p class="case-refs">{{< src-link "@/Combat/CombatComponent.cpp#L746-L805" "缓存消费与重查" >}} {{< src-link "@/Motion/CombatMotionComponent.cpp#L9-L29" "窗口判定" >}}</p>
  <h3>从动作编号追到动画资产</h3>
  <p>在 <code>DA_NanamiActions</code> 里，剑盾红球二段对应的 Ability 蓝图是 <code>nanami_hongqiu_12</code>。它用播放 Task 引用 <code>AM_EquippedAttack12</code>，再由 Montage 引用装备版 Attack12 序列。缓存、衔接、闪避和移动取消各有窗口 Task。因此调整能否提前闪避时，可以单独改窗口配置，保留选招条件和动画序列。</p>
  <h3>起播成功后，分别计算实际消耗和有效消数</h3>
  <p>Motion 校验通过并播出 Montage 后，Combat 切换当前实例，通知旧动作被接替。新动作起手事件广播完还要复核一次，因为监听者可能在广播中同步打断它。</p>
  <div class="case-code">
    <div class="code-heading">{{< src-link "@/Combat/CombatComponent.cpp#L891-L896" "CombatComponent.cpp · NotifyAction" >}}</div>
{{< highlight cpp "linenos=false" >}}
OnActionChanged.Broadcast(ActionId, InstanceId, Event);
// 监听者可能同步打断或替换本招。只为仍有效的起播实例提交角色规则。
if (Event == ECombatActionEvent::Started && ActiveInstanceId == InstanceId && ScriptHost)
{
    ScriptHost->ActionStarted.ExecuteIfBound(this, ActionId, InstanceId);
}
{{< /highlight >}}
  </div>
  <p>仍然有效的实例进入脚本。常规三消花三颗，超算提供的特殊三消只花一颗，但收益都按三消算。代码把消耗与收益档位分开传回 C++。</p>
  <div class="case-code">
    <div class="code-heading">{{< src-link "TypeScript/Combat/Characters/Nanami/Startrail/SignalOrb.ts#L81-L83" "SignalOrb.ts · onOrbStarted" >}}</div>
{{< highlight ts "linenos=false" >}}
const spent = triple ? 1 : Math.min(stock, orbs.GetPingGroupSize(orb.color));
const spentStars = Math.min(1, state.Stars);
orbs.ApplyOrbResult(instanceId, orb.color, spent, triple ? 3 : spent, spentStars, false);
{{< /highlight >}}
  </div>
  <p><code>ApplyOrbResult</code> 再核对当前动作、实例号、库存和超算时限，拒绝重复提交。这里的 <code>Stars</code> 是格挡相关层数，星芒另由形态组件管理。结算后分别广播球库存、星芒和 SP 变化，HUD 无须自己推算收益。</p>
  <p class="case-refs">{{< src-link "@/Combat/NanamiOrbComponent.cpp#L247-L296" "原生结算" >}} {{< src-link "@/Tests/NanamiCycleTest.cpp#L547-L561" "一球三消测试" >}}</p>
  <h3>同一资源重播，旧回调还能认出自己吗？</h3>
  <p>即使两次播放用了同一份 Montage，Motion 仍用 UE 的 <code>MontageInstanceId</code> 区分淡出。Combat 另分配递增的逻辑编号，把它绑定到结束委托。旧回调晚到时，<code>FinishAction</code> 发现编号不符就返回，不会清掉新招的缓存。</p>
  <p>还有一个低帧率边界。动画可能一次越过衔接窗直达终点，所以只在当前实例自然结束时补尝试一次缓存消费。被打断的动作没有这次机会。</p>
  <p class="case-refs">{{< src-link "@/Combat/CombatComponent.cpp#L661-L744" "起播交接" >}} {{< src-link "@/Combat/CombatComponent.cpp#L845-L896" "中断与结束" >}}</p>
</div>

{{< chapter "rendering" >}}
<div class="case-row">
  {{< shot "blade.png" "剑盾必杀近景，发丝、眉眼、护甲与武器高光" "剑盾必杀 · 跟随动作切换的角色近景" >}}
  <div><h3>近景里，眼睛不能穿过眼皮</h3>
    <p>眉眼需要在刘海下保留可读性，但闭眼后虹膜仍透出来就会破坏表情。角色光照组件拆分前发深度、面部遮挡和眼部接收层，再读取闭眼 Morph Target 与动画曲线，动态控制虹膜可见度。</p>
    <p>自阴影跟随角色和光向，必杀镜头按动画位置采样轨迹。当前是针对七实的实时适配，局部阴影和透发仍有差异。</p>
    <p class="case-refs">{{< src-link "@/Rendering/NanamiFaceLightingComponent.cpp#L249-L295" "遮挡层" >}} {{< src-link "@/Rendering/NanamiFaceLightingComponent.cpp#L499-L511" "闭眼曲线" >}} {{< src-link "@/Camera/TrainingCamera.cpp#L337-L402" "镜头采样" >}}</p>
  </div>
</div>
<div class="case-row reverse">
  {{< shot "smash.png" "盾斧重击砸地产生金色地裂，园丁被击倒并显示连击数" "Attack42 落地 · 本次测试打开了伤害与连击显示" >}}
  <div><h3>从 Unity 粒子到 UE 辉光</h3>
    <p>重击地裂网格没有第二套 UV。核对 Unity 的粒子顶点输入后，发现第二组坐标实际沿用第一组。UE 端据此适配采样，分别计算初闪和地裂的颜色、辉光权重，纯扭曲层只贡献偏移。</p>
    <p>TrainingBloom 在 RDG 中按视图保存权重和合成纹理。基础辉光贯穿必杀，避免镜头先结束时画面突然变暗。对照动作采样点检查亮部、地裂出现时机和收招恢复。</p>
    <p class="case-refs">{{< src-link "docs/integration/camera-vfx.md#训练场战斗辉光" "采样记录" >}} {{< src-link "Source/TrainingBloom/Private/TrainingBloomPass.cpp#L179-L258" "RDG 实现" >}}</p>
  </div>
</div>
<div class="case-pair">
  <div>{{< shot "burst.png" "盾斧必杀切屏时的交叉闪光和爆发层" "强制中断前 · Attack52_Impact 正在播放" >}}</div>
  <div>{{< shot "return.png" "中断后角色和园丁重新出现，操作按钮和资源条已恢复" "中断后 0.4 秒 · 检查爆发层退出、镜头与 HUD 恢复" >}}</div>
</div>
<div class="case-copy">
  <h3>中断时，只清理属于这次特写的效果</h3>
  <p>必杀特写被强制中止时，旧的爆发层可能继续覆盖战场。修复时将剑盾爆发和盾斧冲击绑到对应播放实例，随特写提前退出。已经生效的场地效果仍按自己的寿命更新。回归测试先断言爆发确实在播，再中止动作，避免把“从未出现”算成清理成功。</p>
  <p class="case-refs">{{< src-link "@/Tests/NanamiPresentationTest.cpp#L726-L755" "双必杀中断测试" >}} {{< src-link "@/Characters/Nanami/Startrail/Presentation/NanamiLocalVfxComponent.cpp#L819-L845" "特效生命周期" >}}</p>
</div>
<div class="case-row">
  {{< shot "burn.png" "剑盾必杀后训练场留下持续的领域，园丁血量下方显示焚烧状态" "正常收招对照 · 保留领域和敌方焚烧状态" >}}
  <div>
    <h3>让首次砸地少等一次加载</h3>
    <p>切形和连段时提前读取后续特效。线程池解析帧索引，回到游戏线程检查弱引用和加载代次，再请求异步加载材质。如果同步路径先填好了缓存，就保留原条目，避免正在播放的特效引用失效。</p>
    <p class="case-number">69.43 → 22.36 <small>ms</small></p>
    <p class="case-note">首次砸地附近的最慢帧，上一版与 v1.0.0 对照。Core Ultra 7 265KF、RTX 5060、1440 × 810、限 60 FPS。同机各启一次新进程，未清驱动缓存，不能据此推算其他设备的稳定帧率。</p>
    <p class="case-refs">{{< src-link "@/Characters/Nanami/Startrail/Presentation/NanamiLocalVfxComponent.cpp#L585-L634" "预取与缓存" >}} <a href="https://github.com/JiaT-T/PGR-Combat-UE5/releases/tag/v1.0.0">发行实测 ↗</a></p>
  </div>
</div>

{{< chapter "release" >}}
<div class="case-row reverse">
  {{< shot "gm.png" "训练 GM 面板列出技能、受击动作、生命值和红蓝球库存调整" "早期 GM 面板实机 · 单独调节库存和生命，复现临界条件" >}}
  <div>
    <h3>从单招排查到整包回归</h3>
    <p>按 <kbd>=</kbd> 打开 GM 面板，单独触发招式、受击或调整库存。开发中我用 AI Agent 辅助追踪配置、编写实现和自动输入用例，再用动作日志、固定帧截图和中断前后的状态核对结果。</p>
    <p>UE 5.8.4 的 Win64 Development 包在本机解压后通过 <strong>21 / 21</strong> 项自动化，其中 15 项为 D3D12 离屏渲染，6 项为无渲染逻辑检查。覆盖双图、两条路线、格挡受击、目标切换和必杀中断。</p>
    <p class="case-refs">{{< src-link "@/UI/SNanamiGMPanel.cpp" "GM 面板" >}} {{< src-link "@/Tests/NanamiCycleTest.cpp" "战斗循环测试" >}}</p>
  </div>
</div>
<dl class="scope-list">
  <div><dt>已实现</dt><dd>单角色单机训练、双形态技能循环、园丁对练、训练 HUD、调试面板与独立 Win64 包。伤害数字和连击默认隐藏，控制台输入 <code>pgr.ShowDamageAndCombo 1</code> 可开启。</dd></div>
  <div><dt>部分还原</dt><dd>动画混合、命中与数值、表情、阴影、切屏、粒子和园丁死亡时机按 UE 端已有证据适配，尚未逐帧对齐原作。公开源码缺少部分音效、镜头曲线和园丁数据。</dd></div>
  <div><dt>范围之外</dt><dd>未实现多人同步和完整游戏流程。尚未覆盖跨电脑、实体触屏、长时间压力测试或 Shipping 构建。</dd></div>
</dl>
<section class="case-access">
  <h3>在训练场试一轮</h3>
  <p>Windows x64 与 DirectX 12。下载 Release 中的 <code>PGRCombat-Nanami-Win64-Full.zip</code>，完整解压后双击 <code>Play-PGR.cmd</code>。无需安装 UE 编辑器。WASD 移动，J 普攻，左 Shift 闪避，1 / 2 / 3 操作信号球，80 SP 时按 R。</p>
  <div class="case-links">
    <a class="btn btn-primary" href="https://github.com/JiaT-T/PGR-Combat-UE5/releases/tag/v1.0.0">Win64 试玩 · v1.0.0 ↗</a>
    <a class="btn btn-secondary" href="https://github.com/JiaT-T/PGR-Combat-UE5">GitHub 仓库 ↗</a>
    {{< src-link "README.md#组件关系" "架构与构建文档" >}}
  </div>
</section>
<p class="case-note">个人非商业学习与技术研究，非官方复刻，采用 AI 辅助开发。角色、场景、动画、特效、界面和音频等原作素材归库洛游戏及各自权利人所有。本文以公开提交 86ba02a4 为准，仅展示实机结果。</p>
