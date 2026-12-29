---
title: "UE 底层知识"
slug: "ue-low-level-notes"
summary: "梳理 UObject、反射与 GC、Actor 和组件，以及 UE 各模块协作中的基础概念。"
categories: ["Unreal Engine"]
tags: ["Unreal Engine", "UObject", "Reflection", "Garbage Collection", "Game Architecture"]
date: "2026-06-30T13:54:08.000Z"
lastmod: "2026-06-30T14:27:27.000Z"
draft: false
yuque_slug: "qll8et82fkf65inq"
source: "https://www.yuque.com/u62694975/iaaa/qll8et82fkf65inq"
---

<a id="udb06eea3"></a>
## 1. UObject / 反射系统

<a id="u4244d464"></a>UE 通过 UHT，也就是 Unreal Header Tool，在编译前扫描带有 UCLASS、UPROPERTY、UFUNCTION 等宏的代码，生成额外的反射代码。反射信息会记录类名、父类、属性、函数、元数据等，使对象可以被编辑器识别、被蓝图调用、被序列化、被 GC 追踪。

<a id="u60546c1c"></a>UE 不完全依赖 C++ RTTI，是因为引擎需要更强的跨平台、编辑器、蓝图、序列化和对象管理能力。C++ RTTI 只能解决运行时类型识别，不能满足属性面板、蓝图暴露、网络复制、存档等需求。

<a id="ud14e2c3e"></a>
## 2. UObject 生命周期与 GC

<a id="u057d4454"></a>UE GC 采用标记清除思路。它从 Root Set 出发，沿着 GC 能追踪到的强引用遍历对象引用关系。能被访问到的对象保留，访问不到的对象会在 GC 阶段被回收。

<a id="u50aebf52"></a>UPROPERTY 的意义是把对象引用暴露给反射系统和 GC。如果一个 UObject 指针只是普通 C++ 裸指针，GC 可能不知道这个引用存在，导致对象被误回收。MarkAsGarbage 只是标记对象可回收，不是立刻 delete。

<a id="ue8d91ebe"></a>
## 3. Actor / Component 架构

<a id="u460bcd0a"></a>Actor 继承自 UObject，是一种可以存在于关卡中的对象，拥有 Transform、生命周期、Tick、网络复制等能力。ActorComponent 也是 UObject，但它不能独立放在场景中，通常挂在 Actor 上提供功能。

<a id="uc998de4b"></a>使用 Component 的好处是组合优于继承。例如攻击系统、装备系统、交互系统、血量系统都可以做成 Component，不同角色按需挂载，复用性更好，也避免角色类越来越臃肿。

<a id="u77a320ae"></a>
## 4. World / Level / GameInstance

<a id="ua2e74d69"></a>UE 的运行世界由 UWorld 管理，Level 是场景内容，GameInstance 是整个游戏进程生命周期内较持久的对象。

<a id="u82cf98e0"></a>GameInstance 的生命周期贯穿整个游戏实例，切换关卡时也可以保留，适合保存全局状态。

<a id="ubd7272bf"></a>GameMode 只在服务器存在，负责游戏规则，比如玩家出生、胜负条件。

<a id="ua9e4d0e2"></a>GameState 服务器和客户端都有，用来同步公共游戏状态。

<a id="ua3507eb6"></a>PlayerController 代表玩家控制逻辑，处理输入和控制 Pawn。

<a id="u1a9ab8d1"></a>Pawn 是可以被控制的角色或单位，Character 是 Pawn 的一种，内置移动组件和胶囊体。

<a id="u8ad87831"></a>
## 5. Tick 与引擎主循环

<a id="uce691de6"></a>UE 每帧会执行输入、游戏逻辑、动画、物理、渲染提交等流程。Tick 是最常见的每帧更新入口，但不能滥用。

<a id="u9c3e47f8"></a>Tick 是对象每帧更新逻辑的入口，Actor、Component 都可以 Tick。但大量 Tick 会增加 Game Thread 压力，尤其是很多对象每帧做查询、寻路、Trace 或复杂判断时容易卡顿。

<a id="u0ee9d773"></a>可以用 Timer、事件驱动、AnimNotify、Behavior Tree Service、状态变化回调等方式替代 Tick。比如 AI 距离检测不需要每帧做，可以 0.3 到 0.5 秒更新一次。

<a id="u42e7b858"></a>
## 6. 蓝图与 C++ 通信

<a id="uecebf124"></a>C++ 可以通过 UFUNCTION 暴露函数给蓝图，通过 UPROPERTY 暴露变量给编辑器和蓝图。BlueprintCallable 表示蓝图可以调用这个 C++ 函数；BlueprintImplementableEvent 表示 C++ 声明事件，蓝图实现；BlueprintNativeEvent 表示 C++ 可以提供默认实现，蓝图也可以重写。

<a id="u3bf05488"></a>底层逻辑、性能敏感、多人同步、复杂系统框架适合 C++；UI、动画衔接、关卡脚本、数值配置、简单交互适合蓝图。

<a id="ub194f5c2"></a>
## 7. 委托 / 事件系统

<a id="u96303cb0"></a>委托用于解耦模块。例如血量组件血量归零后广播 OnDeath，AI、UI、任务系统都可以监听，不需要血量组件直接调用它们。

<a id="ub2c5d39a"></a>单播委托绑定一个回调，多播委托可以绑定多个回调。动态委托支持反射和蓝图绑定，但开销更高；普通 C++ 委托性能更好。

<a id="ue9af8a55"></a>
## 8. 序列化与资源系统

<a id="u8c4adcbe"></a>UE 序列化负责把 UObject 的属性保存到磁盘，或者从磁盘加载回来。UPROPERTY 标记的属性可以被引擎识别并参与序列化、编辑器显示、复制等流程。

<a id="u49f397d1"></a>如果修改了类成员，需要考虑旧资源兼容，比如给新字段默认值、保留旧字段迁移数据、使用版本号处理加载逻辑。

<a id="uf3a196f5"></a>DataAsset 更适合一个对象一份配置，比如武器、敌人、技能；DataTable 更适合表格化批量数据，比如大量物品或数值配置。

<a id="u7a48a5ab"></a>
## 9. 动画系统与 AnimNotify

<a id="u58a23b42"></a>攻击输入只代表玩家想攻击，但真正的伤害判定应该发生在武器挥到敌人那一段动画时间里，所以用 AnimNotify 打开 Trace 或碰撞窗口更合理。

<a id="ude250c2a"></a>Montage 适合播放攻击、翻滚、受击、处决这类临时动作，可以插入 Notify、分段播放、打断和混合。动画状态机更适合待机、走路、跑步、跳跃等持续状态切换。

<a id="u447b6ece"></a>
## 10. 碰撞与 Trace

<a id="u3c118a01"></a>Overlap 表示两个碰撞体发生重叠，不一定有物理阻挡；Hit 通常表示发生阻挡碰撞，有命中点、法线等信息。

<a id="u3d189a1a"></a>LineTrace 适合射线检测，比如枪械、视线检测；SphereTrace 有体积，更适合近战武器扫击或容错检测；Overlap 适合范围触发器。

<a id="u719fafd4"></a>高速子弹如果只靠离散碰撞，可能一帧前在敌人前，一帧后在敌人后，直接穿过去。解决方法是使用连续检测，比如上一帧位置到当前帧位置做 LineTrace / SphereTrace，或者启用 CCD。

<a id="u188ebbd6"></a>
## 11. AIController / Blackboard / Behavior Tree

<a id="u0df9f802"></a>AIController 是 AI 的控制者，Blackboard 是行为树共享的数据表，比如 TargetActor、Distance、PatrolLocation。Behavior Tree 根据黑板状态选择行为。

<a id="uc8989992"></a>Task 执行具体动作，比如移动、攻击；Service 定时更新数据，比如目标距离；Decorator 判断条件，比如是否有目标、是否在攻击范围内。

<a id="u59e5a192"></a>行为树比 Tick 里写大量 if else 更清晰，状态切换更可视化，也更适合策划和程序协作。

<a id="u35bca21f"></a>
## 12. NavMesh 与寻路

<a id="u356b19e2"></a>NavMesh 表示角色可行走区域。AI MoveTo 时会根据目标点在 NavMesh 上搜索路径，然后沿路径移动。

<a id="u08c80455"></a>MoveTo 失败常见原因包括目标点不在 NavMesh 上、NavMesh Bounds Volume 没覆盖、角色碰撞体太大、Agent 半径/高度配置不匹配、目标不可达。

<a id="u263836b0"></a>A\* 是常见寻路算法，NavMesh 提供图结构，A\* 在图上搜索从起点到终点的较优路径。

<a id="u84a54caf"></a>
## 13. 网络复制基础

<a id="u4f5322f5"></a>Replication 是服务器把 Actor 或属性状态同步到客户端。服务器通常拥有权威状态，客户端负责表现和输入。

<a id="uac3ddb12"></a>Server RPC 是客户端请求服务器执行逻辑，例如释放技能；Client RPC 是服务器通知某个客户端；Multicast RPC 是服务器通知所有相关客户端。

<a id="u9726099e"></a>不能相信客户端是因为客户端容易被篡改。伤害、掉落、购买、技能命中等关键逻辑应该由服务器校验。

<a id="ub4589eb3"></a>
## 14. 引擎线程模型

<a id="uff31c276"></a>Game Thread 负责游戏逻辑、Actor Tick、输入、AI 等。Render Thread 负责把渲染命令组织并提交给底层图形接口。RHI Thread 更接近底层图形 API 调用。

<a id="u3f59df16"></a>网络请求、文件加载、AI 请求、耗时计算不能阻塞 Game Thread，否则会卡帧。异步完成后，如果要操作 UObject 或 UI，通常需要切回 Game Thread。

<a id="u60fe6bab"></a>
## 15. 模块与插件系统

<a id="u5e3d6964"></a>Runtime Module 是游戏运行时需要的代码，可以打包进游戏；Editor Module 只在编辑器中使用，比如自定义面板、导入工具、资产检查工具。

<a id="uec40362a"></a>插件设计时，运行时能力应该放 Runtime，编辑器工具放 Editor，避免把编辑器依赖带进最终包体。对外接口可以用 Subsystem、ActorComponent 和 BlueprintCallable API 暴露。

<a id="u16616631"></a>
## 16. 渲染管线与 RHI

<a id="u7f0faa87"></a>UE 渲染大体经过场景收集、可见性剔除、阴影、BasePass、光照、后处理、UI 等阶段。RHI 用来屏蔽不同图形 API 差异。

<a id="u5e09d39c"></a>RHI 是 Render Hardware Interface，负责抽象 DirectX、Vulkan、Metal 等底层图形 API，让上层渲染代码可以跨平台。

<a id="u9b5be024"></a>Render Thread 把渲染提交和游戏逻辑分开，减少 Game Thread 被 GPU 提交细节拖慢。

<a id="uf52f2bee"></a>Nanite 是 UE5 的虚拟化几何系统，用于高面数模型的高效渲染；Lumen 是动态全局光照和反射系统，用于更实时的间接光效果。

<a id="uc5be2f6f"></a>
## 17. 性能分析与调试

<a id="u73a6a181"></a>我会先复现问题，然后用 stat unit 看 Game、Draw、GPU 时间。如果 Game 高，优先看 Tick、AI、蓝图、碰撞、网络；如果 Draw 高，看渲染提交和物体数量；如果 GPU 高，看材质、后处理、阴影、透明物体、粒子。

<a id="uabeeacb3"></a>AI 问题可以看 Behavior Tree Debugger、Blackboard 值、NavMesh 可视化、MoveTo 返回结果和碰撞设置。

原文：[可能的UE底层知识](<https://www.yuque.com/u62694975/iaaa/qll8et82fkf65inq>)
