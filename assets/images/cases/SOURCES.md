# 作品集演示素材

这里记录网站使用的成品画面和来源版本。原始模型、材质包、动作数据、工程、测试日志和游戏包体均不在网站中。Hugo 以原始比例生成不同宽度的 WebP，视频由访问者点击后加载。

## PGR Combat UE5

[公开发行 v1.0.0](https://github.com/JiaT-T/PGR-Combat-UE5/releases/tag/v1.0.0) 对应源码 `86ba02a4`。下列 PNG 是该 Win64 试玩包的实机渲染结果，测试入口见 [NanamiPresentationTest.cpp](https://github.com/JiaT-T/PGR-Combat-UE5/blob/v1.0.0/Source/PGRCombat/Private/Tests/NanamiPresentationTest.cpp) 和 [NanamiCycleTest.cpp](https://github.com/JiaT-T/PGR-Combat-UE5/blob/v1.0.0/Source/PGRCombat/Private/Tests/NanamiCycleTest.cpp)。

| 文件 | 采集用例与画面 |
| --- | --- |
| eyes.png | UltimateFraming / sword-eyes，剑盾必杀近景 |
| blade.png、entry.png、burn.png | StatusBurn / cinematic、entry、flame，焚烧路线 |
| air.png、smash.png | GardenAir / air，GardenSmash / knockdown，园丁受击 |
| targets.png | FocusGroup / manual-on，三目标训练 |
| burst.png、return.png | UltimateInterrupt / axe-effect、axe-after，特写中断前后 |

`gm.png` 为早期单机训练场 GM 调试界面截图。四张 JPG 与四段无声 MP4 分别取自[仓库展示目录](https://github.com/JiaT-T/PGR-Combat-UE5/tree/v1.0.0/docs/showcase)的同名封面、GIF 和动态 WebP。按原播放时间转码为 H.264，保留原分辨率，不插入其他画面。双必杀录制于 2b520dba。

该项目为非官方非商业技术研究。《战双帕弥什》角色、动画、界面和相关原作素材归库洛游戏及相应权利人所有。

## Blender Character Short Skill

[静帧与视频所在提交](https://github.com/JiaT-T/blender-character-short-skill/tree/5304ead9250c6ecdd117fcfcc8c453a4c87476f2/docs) 已包含这五张 PNG、短片海报及原始无声 MP4。短片保留 1920 × 1080、30 fps 与 391 帧。制作与署名详见[影片借物表](https://github.com/JiaT-T/blender-character-short-skill/blob/5304ead9250c6ecdd117fcfcc8c453a4c87476f2/docs/DEMO-CREDITS.md)和[静帧说明](https://github.com/JiaT-T/blender-character-short-skill/blob/5304ead9250c6ecdd117fcfcc8c453a4c87476f2/docs/README-MEDIA-CREDITS.md)。

涅缇娅·亡歌 / 旖梦逝影的模型由战双帕弥什 / 1010浣制作，最终版权归广州库洛科技有限公司。挥手与鞠躬动作取自 [Bandai Namco Research Motion Dataset 1](https://github.com/BandaiNamcoResearchInc/Bandai-Namco-Research-Motiondataset)。2022 Bandai Namco Research Inc. All Rights Reserved. [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)。非商业展示，原动作经朝向校准、比例拟合、控制器重定向、衔接、表情与手指补充以及分镜剪辑。第三方素材仍遵循各自的使用条件。
