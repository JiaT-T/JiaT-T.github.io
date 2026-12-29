---
title: "《Ray Tracing in One Weekend》系列总结（一）"
slug: "ray-tracing-in-one-weekend-1"
date: "2026-04-23T17:03:00+08:00"
lastmod: "2026-04-26T22:13:00+08:00"
draft: false
math: true
summary: "从 PPM 图像输出讲起，记录射线与三角形、球体的求交，漫反射与高光、递归式光线追踪、伽马矫正和反走样。"
categories: ["图形学"]
tags: ["Computer Graphics", "Ray Tracing", "C++"]
source: "https://zhuanlan.zhihu.com/p/2027480779370799399"
cover:
  image: "images/ray-tracing-in-one-weekend-1/cover.png"
  alt: "不同材质的彩色球体和镜面球的光线追踪渲染结果"
  hiddenInList: true
---

花了两周时间把[Peter Shirley](https://github.com/petershirley)教授关于光线追踪的三部教程（[Ray Tracing in One Weekend](https://raytracing.github.io/)）学完了（感谢大佬的分享😭），但是我个人感觉仅仅只是把教程里的代码抄了一边..\...然后顺便理解了一下原理..\...所以这篇帖子主要用于我个人的学习总结，然后这个总结也基本上会与原教程的结构保持一致，不过我想我不会把所有的代码都贴上来，因为这毕竟只是一个总结，或许我会尝试在原教程的基础上延申一些东西出来（误）

先叠个甲：本人只是计算机专业的大一学生，也仅仅只是非常浅薄地对图形学学习过一阵子，这也是我第一次记录这么长的内容，所以我的文章中不可避免的会出现非常非常多的错误（这些都是个人的理解偏差），所以也希望能有大佬指出错误，帮助改正，谢谢！

ps：<https://github.com/JiaT-T/PathTracer-CPP>这是我的仓库，然后我把这个路径追踪渲染器的代码和自己新加的一些东西放里面了

## 一：输出文件格式

ppm是一种极简的，无压缩的图像格式，它的实现不需要引入任何第三方库（如：如 `libpng` 或 `stb_image`），仅使用C++的标准库std::ofstream就可以将渲染结果保存下来

这里是原教程中的代码：

```cpp
#include <iostream>

int main() {

    // Image

    int image_width = 256;
    int image_height = 256;

    // Render

    std::cout << "P3\n" << image_width << ' ' << image_height << "\n255\n";

    for (int j = 0; j < image_height; j++) {
        for (int i = 0; i < image_width; i++) {
            auto r = double(i) / (image_width-1);
            auto g = double(j) / (image_height-1);
            auto b = 0.0;

            int ir = int(255.999 * r);
            int ig = int(255.999 * g);
            int ib = int(255.999 * b);

            std::cout << ir << ' ' << ig << ' ' << ib << '\n';
        }
    }
}
```

它的核心原理是将内存中的二维颜色数组，直接序列化为磁盘上的文本或二进制流；在代码中也可以看到是使用了两层循环，从左到右、从上到下，一列一列地对给定大小的二维数组（width*height）进行rgb颜色填充

<strong>请注意这里的255.999，它为什么不是255？</strong>

答：处理浮点数的精度限制以及进行区间映射。在图形学计算中，我们的颜色$C \in [0.0, 1.0]$，之后需要将其映射到整数区间[0, 255]。理想情况下，一个纯白的像素块的计算过程应当是

$$
int(1.0 \times 255) = 255
$$

但是由于浮点数的浮点误差，很多时候不可能取到完美的整数”1.0“，而是诸如”0.999999“之类的数字，那么这时候，如果还是乘以255的话，计算结果就会变成

$$
int(0.999999 \times 255) = int(254.9997) = 254
$$

结果就导致原本纯白的像素块变成了灰色

而如果使用的是255.999的话，由于整型int会对小数部分进行截断，所以我们相当于是在利用这个机制模拟”均匀分布“：

当 $C = 0.0$：$int(0.0 \times 255.999) = 0$

当 $C = 0.5$：$int(0.5 \times 255.999) = 127$

当 $C = 1.0$：$int(1.0 \times 255.999) = 255$

这样就可以保证极度接近1.0的浮点数仍然能够落入255的桶中

## 二：光线追踪的基本原理

在说光线追踪之前，我想先说一说**什么是光栅化**

<strong>光栅化（Rasterize）</strong>一词来源于栅格（Raster），它是一个离散的过程，会将3D连续的物体转化为离散的屏幕像素点。顾名思义，光栅化后得到的图像应该是由一块一块的栅格所组成的，而在光栅化过程中，渲染器会将一块一块的像素对齐到栅格的位置，最终形成网格（也就是光栅图）。而光栅化具体又可以拆分为两个阶段：*三角形组装* 和 *三角形遍历*，前者会找到所有的三角形并对后续需要使用到的数据进行插值计算，后者则会判断三角形覆盖了哪些片段的采样点

简单来说，光栅化就是将3D空间中的几何向量数据（如世界空间里的一个三角形）转化为数字图像中的像素（pixel）的过程，我认为总结起来就是四个字-\-**绘制像素**。

更具体的可以参考这里的文章：

[现代计算机图形学基础二：光栅化（Rasterization）](https://zhuanlan.zhihu.com/p/450540827)

如果说光栅化是“顺向的投影”，那么光线追踪则是“逆向的寻踪”

前者是从物体向屏幕投影，而后者则是从屏幕像素发射射线去判断与物体的相交

**光线追踪的工作过程**可以简要的归结如下：

{{< figure src="/images/ray-tracing-in-one-weekend-1/ray-tracing-pseudocode.png" alt="逐像素生成视线，查找最近交点及法线并计算颜色的伪代码" caption="虎书第四章（Ray Tracing）的一段伪代码" width="563" height="136" loading="lazy" >}}

对于一条射线，它的方程可以表示为：

$$
P(t) = O + tD
$$

其中P(t)是光线与物体的**交点**（Point），O是光线**起点**（Origin），D是光线的**方向**（Direction），t是沿着光线行进的距离的**系数**（当D为单位向量时，t就是沿着光线的行进距离；当D未被归一化时，t纯粹就是一个比例系数）。

既然已经有了射线的方程，那么下一步就是需要求得这条射线会与世界空间中的何种几何体相交于什么位置。在这里我只会总结与球体和三角形的相交（因为我只实现了这两个..\...），然后在*虎书的P80~81*也就是 *4.4.3 Ray-Polygon Intersection* 和 *4.4.4 Intersecting a Group of Objects* 两个小节介绍了另外两者物体的相交，但是我还没有看，说不定我拜读之后会把它们也给加上来..\.

### 2.1 求交部分：

**1).三角形**

重点是 **重心坐标** 与 **Möller-Trumbore 算法**

在空间中，三角形由三个顶点组成（V0, V1, V2），有一种比较繁琐的方法是：求三角形的平面方程（$Ax+By+Cz+D=0$），之后代入射线方程求解。

而更优雅的方法是使用<strong>重心坐标（Barycentric Coordinates）</strong>：

既然要求是否存在交点，最简单的方法就是联立两个方程，如果最终求得的结果满足方程自变量的各个条件，那么就可以认为从这个像素点发出去的光线会与物体发生碰撞。

射线上任意一点可以表示为 **O+tD**，而三角形上任意一点用重心坐标可以表示为 <strong>(1-u-v)V0 + uV1 + vV2</strong>（u，v >= 0, u + v <= 1)

联立得：

$$
O + t\vec{D} = (1 - u - v)V_0 + uV_1 + vV_2
$$

整理可得方程组：

$$
\begin{bmatrix} -D & E_1 & E_2 \end{bmatrix} \begin{bmatrix} t \\ u \\ v \end{bmatrix} = S
$$

其中

$E_1$ (Edge 1): $V_1 - V_0$。三角形的第一条边。

$E_2$ (Edge 2): $V_2 - V_0$。三角形的第二条边。

$S$ : $O - V_0$。从三角形原点 $V_0$ 指向光线起点 $O$ 的向量，这相当于将整个系统平移，使 $V_0$ 成为空间原点。

具体的推导与求解过程可以看阎令琪教授的课程（[GAMES101-现代计算机图形学入门-闫令琪_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1X7411F744/?p=13&t=2925)），我就不在这里献丑了..\..

之后就可以解得t，u，v三个变量，其中u，v用于在<em>rayTriangleIntersect（）</em>函数中判断是否相交，t则用于*可见性判定*（找距离最近的交点）、*阴影计算* (Shadow Rays)等

这里是我自己在Games101作业框架中的一段代码

```cpp
bool rayTriangleIntersect(const Vector3f& v0, const Vector3f& v1,
                          const Vector3f& v2, const Vector3f& orig,
                          const Vector3f& dir, float& tnear, float& u, float& v)
{
    Vector3f edge1 = v1 - v0;
    Vector3f edge2 = v2 - v0;
    Vector3f pvec = crossProduct(dir, edge2);
    float det = dotProduct(edge1, pvec);
    if (det == 0 || det < 0)
        return false;

    Vector3f tvec = orig - v0;
    u = dotProduct(tvec, pvec);
    if (u < 0 || u > det)
        return false;

    Vector3f qvec = crossProduct(tvec, edge1);
    v = dotProduct(dir, qvec);
    if (v < 0 || u + v > det)
        return false;

    float invDet = 1 / det;

    tnear = dotProduct(edge2, qvec) * invDet;
    u *= invDet;
    v *= invDet;

    return true;
}
```

当求交函数返回true，即判定”命中“之后，程序流将从**几何相交阶段**进入到<strong>着色与采样阶段-\--</strong>更新最近击中记录（Payload Update），插值计算交点物理属性等等

**2).球体**

总体思路还是与三角形一致：**联立射线与球体方程并判断是否存在交点**

一个中心在 $C$、半径为 $r$ 的球体，其表面所有点 $P$ 可以表示为：

$$
\|P - C\|^2 = r^2
$$

用向量点积表示即：

$$
(P - C) \cdot (P - C) = r^2
$$

因为是要求一个点，即在射线上，又在球面上，所以可以将P 进行替换：

$$
(O + t\vec{D} - C) \cdot (O + t\vec{D} - C) - r^2 = 0
$$

从而得到了一个关于t的二元一次方程，展开后整理为标准形式 $at^2 + bt + c = 0$

$a = \vec{D} \cdot \vec{D}$ （如果 $\vec{D}$ 是单位向量，则 $a = 1$）

$$
b = 2\vec{D} \cdot (O - C)
$$

$$
c = (O - C) \cdot (O - C) - r^2
$$

之后判断是否存在交点就比较简单了，使用**根的判别式**$\Delta = b^2 - 4ac$判断delta是否大于等于0即可

{{< figure src="/images/ray-tracing-in-one-weekend-1/ray-sphere-intersection.png" alt="射线与球面相离、相切和相交时，方程分别有零个、一个和两个实根" caption="原教程的插图" width="1071" height="742" loading="lazy" >}}

### 2.2 着色部分：

着色阶段的核心就在于解渲染方程

$$
L_o(p, \omega_o) = L_e(p, \omega_o) + \int_{\Omega} f_r(p, \omega_i, \omega_o) L_i(p, \omega_i) (\mathbf{n} \cdot \omega_i) d\omega_i
$$

其中，

$L_o$：出射光（人眼看到的颜色）。

$L_e$：自发光

$f_r$：BRDF（双向反射分布函数），定义了材质如何改变光

$\int$：对半球空间所有入射光的积分（这就是为什么我们需要多次采样）

具体的讲解请转至：[基于物理着色：BRDF - 知乎](https://zhuanlan.zhihu.com/p/21376124)

但是这一阶段，需要做的仅仅只是使用两个简单的模型（**Lambertian Shading** 和 <strong>Phong Shading（Bllin-Phong Shading）</strong>）近似地模拟物理材质即可

*这一部分参考了《Fundamentals of Computer Graphics》P82.与 P234.的内容*

**1).Lambertian Shading**

兰伯特模型模拟的是理想状态下的漫反射：当光线照射到物体表面时，光线会均匀地向**半球空间**的所有方向散射

它的数学表达式是：

$$
I_{diffuse} = k_d \cdot I_L \cdot \max(0, \mathbf{N} \cdot \mathbf{L})
$$

其中：

$I_{diffuse}$是出射光强度，也就是像素颜色（Pixel Color）

$k_d$是漫反射系数，也可以说是物体表面的固有色（Albedo）

$I_L$是入射光强度

N，L分别是单位法向量与单位光源向量

兰伯特材质具有”*视点无关性*“，也就是说，不论观察者从何种方向看向物体上的某一点，这一点的亮度始终都是相同的，物体的颜色只取决于光源的入射角。这也使得兰伯特模型仅仅只能用于基础的漫反射模拟，对于会产生高光的金属、塑料等材质，兰伯特模型无法进行模拟

在这个教程的光线追踪器中，Lambertian 的初步实现方式是：当光线击中表面之后，在以击中点为圆心的半球面上随机选择一个方向进行散射，也就是<strong>均匀半球采样（Uniform Hemispherical Sampling）</strong>。但这样会导致渲染出来的阴影更”硬“、更暗，同时噪点也会增加。

{{< figure src="/images/ray-tracing-in-one-weekend-1/hemisphere-scattering.png" alt="光线击中表面上的 P 点后向上方半球内的各个方向散射" caption="《Ray Tracing in One Weekend》中的原插图" width="984" height="808" loading="lazy" >}}

产生这种视觉效果偏差的原因是-\-没有考虑到入射角度对于出射光线的影响

打个比方：我们想调查全国人口总数（即求解渲染方程的积分）。如果我们采用**均匀采样**，就相当于在地图上随机撒人，无论是大城市（靠近法线、$\cos\theta$ 接近 1、对光线贡献巨大的方向），还是荒无人烟的沙漠（边缘地带、$\cos\theta$ 接近 0、对亮度几乎没贡献的方向），都派出了相同数量的调查员。

结果显而易见：派往沙漠的调查员费了半天劲，带回的全是『0 人』的无效数据；而大城市的调查员虽然带回了『200 万人』的重要信息，但因为样本量太少，根本无法代表城市的真实全貌。这种”旱的旱死，涝的涝死“的采样方式，在统计学上会导致**极高的方差**。这种由于采样分布与实际贡献不匹配而产生的亮度剧烈波动，反映在屏幕上就是满屏乱跳的噪点。

为了解决这个问题，我们需要引入<strong>重要性采样（Importance Sampling）</strong>：既然我们已经预知了$\cos\theta$这个『人口分布规律』，那就把大部分调查员直接派往大城市，只留极少数人去沙漠扫尾。这样每一个样本都能精准捕捉到有效的贡献，均值收敛速度会发生质的飞跃，画面自然就变得丝滑平整了。

不过重要性采样是之后的事，现在需要做的仅仅只是让光线更多地沿法线周围的方向进行散射

附：对比图

{{< figure src="/images/ray-tracing-in-one-weekend-1/uniform-hemisphere.png" alt="在半球面上随机散射时，球体和地面的明暗与噪点" caption="在半球面上随机散射" width="936" height="523" loading="lazy" >}}

{{< figure src="/images/ray-tracing-in-one-weekend-1/normal-offset.png" alt="散射方向加上法向量后，同一球体和地面的明暗与噪点" caption="散射方向加上法向量" width="935" height="523" loading="lazy" >}}

很显然，将出射光线向法线进行偏移之后，明暗对比更加明显，噪点也变少了一点点

**2).Phong Shading**

在Phong 着色模型出现之前，使用的都是<em>Flat Shading（平面着色）</em>与 <em>Gouraud Shading（顶点着色）</em>，这一部分可以参阅[细说图形学渲染管线.pdf (positiveczp.github.io)](https://positiveczp.github.io/%E7%BB%86%E8%AF%B4%E5%9B%BE%E5%BD%A2%E5%AD%A6%E6%B8%B2%E6%9F%93%E7%AE%A1%E7%BA%BF.pdf)中关于着色器的部分

相较于前两种着色，Phong Shading的伟大之处在于———**既然颜色插值会丢失信息，那就对法线进行插值**

不妨跟着Phong Shading的核心逻辑（插值法线）来走一遍着色的流程（简化版）：

1.<strong>顶点着色器（Vertex Shader）</strong>：每个顶点会将自己的法线、位置等信息传给下游

2.<strong>光栅化（Rasterization）</strong>：硬件在三角形面上对法线进行线性插值，这意味着每一个片元都拥有独一无二的、平滑过渡的法线

3.<strong>片元着色器（Pixel Shader）</strong>：在每一个片元上，利用插值得到的法线计算光照方程

这就是为什么它也被称为“<strong>Per-pixel Shading”（逐像素着色）</strong>

**Phong Lighting Model** 是一个经验模型，它假设物体的光照是由三个独立的部分相加而成的：<strong>环境光 (Ambient)</strong>、<strong>漫反射 (Diffuse)</strong> 和 <strong>高光 (Specular)</strong>

数学公式如下：

$$
I = k_a I_a + k_d I_d (\vec{L} \cdot \vec{N}) + k_s I_s (\vec{R} \cdot \vec{V})^n
$$

为了保证物理上的合理性（避免负值），在实际代码中会使用Clamp对点积结果进行截断：

$$
I = k_a I_a + k_d I_d \max(\vec{L} \cdot \vec{N}, 0) + k_s I_s \max(\vec{R} \cdot \vec{V}, 0)^n
$$

其中，在这里比较值得谈论的是公式中关于”高光项“的计算（因为它实现了兰伯特光照无法做到的反射效果），这里就有一篇非常好的文章详细介绍了Phong模型

[计算机图形学五：局部光照模型(Blinn-Phong 反射模型)与着色方法](https://zhuanlan.zhihu.com/p/144331612)

既然提到了Phong模型，那么不可避免地也会讲到**Bllin-Phong模型**

相对于Phong模型，Bllin-Phong模型做出的核心改进就是——<strong>引入半角向量（Halfway Vector）。</strong>在原公式中，计算高光使用的是”反射光线“与”视线“的点乘，而求得”反射光线“往往需要进行经过多次昂贵的叉乘与点乘操作：

$$
\vec{R} = 2(\vec{N} \cdot \vec{L})\vec{N} - \vec{L}
$$

而Bllin-Phong模型就是针对这一计算过程进行了改进——既然我们关注的是“<strong>反射光线是否直接射入眼睛？</strong>”，那将其转化为”<strong>表面的微观法线是否正对着光线和视线的中间？</strong>”岂不是也一样

因此引入了半角向量

$$
\vec{H} = \text{normalize}(\vec{L} + \vec{V})
$$

{{< figure src="/images/ray-tracing-in-one-weekend-1/halfway-vector.png" alt="光源方向与观察方向之间的半角向量 h 及其与法线 n 的夹角" caption="《Fundamentals of Computer Graphics》P238." width="220" height="265" loading="lazy" >}}

此时，高光项变为：

$$
Specular = (\vec{N} \cdot \vec{H})^n
$$

当然，性能提升仅仅只是一方面，还有一处改进就是解决了“**高光断层**”问题：

在原版 Phong 中，当视角 $\vec{V}$ 与反射方向 $\vec{R}$ 的夹角大于 90° 时，点积变为负数，高光会瞬间消失（除非使用Clamp直接进行钳制）。在低粗糙度（高 $n$ 值）时这不明显，但在表现较粗糙的表面时，物体的边缘会出现非常不自然的黑色断层。

而 Blinn-Phong 只要 $\vec{L}$ 和 $\vec{V}$ 都在表面上方，$\vec{N} \cdot \vec{H}$ 就永远不会小于 0，从而产生平滑自然的边缘过渡。

### 2.3 递归式光线追踪（Recursive (Whitted-Style) Ray Tracing）

首先说一下递归公式的数学表达，一个点的颜色 $C$ 可以表示为各分量的加权和：

$$
C = C_{local} + k_s C_{refl} + k_t C_{refr}
$$

其中：

$C_{local}$：本地光照（如 Phong 模型计算的漫反射和高光）

$k_s, k_t$：反射和折射系数

$C_{refl}, C_{refr}$：递归调用追踪函数返回的颜色。

在执行完第一次求交测试之后，一般都会先执行一次“<strong>直接光照计算(Next Event Estimation, NEE)</strong>”，这是因为如果只进行盲目的随机反弹，有可能需要成百上千次弹射最终才能打到光源，这样不仅会使画面变得非常暗，同时还会造成非常严重的噪点，所以在每一次递归之前，都会先做一次<strong>显式的光源采样：</strong>

<strong>发射阴影射线（Shadow Ray）</strong>： 从撞击点 $P$ 向场景中的光源直接发射一条射线

**遮挡检查**： 如果阴影射线没被挡住，说明该点被灯光直射

**着色贡献**： 按照平方反比定律计算光贡献。

$$
L_{direct} = \frac{L_{light} \cdot f_r \cdot \cos\theta}{dist^2}
$$

之后就是**执行递归**的环节——生成“次级射线”，对下一个被击中的物体执行上述的相同操作

请注意：递归式光线追踪的次级射线的**出射方向是确定的**——比如一面镜子，出射方向**只能**是完美的反射方向；而如果是一面玻璃，则会由 **Snell\'s Law** 唯一确定。这也就意味着，对于那些具有“磨砂表面”或是“粗糙材质”的物体，递归式光线追踪无法进行处理（因为这些物体的光线出射方向是不确定的）

这也就是之后引入“<strong>路径追踪（Path Tracing）</strong>”的原因，在 *路径追踪* 中，次级射线的方向是根据材质的 <strong>BRDF（双向反射分布函数）</strong> 随机选取的，所以他也就可以实现所谓的“随机向外弹射”，不过关于路径追踪的介绍是之后的事了

当然，既然有递归，那么也就一定要有相应的**终止条件**。在这里，递归式光线追踪的终止条件有两个：

1.递归深度达到人为设置的最大值（**MAX_DEPTH**)

2.递归后产生的射线**打到了光源或背景板**

首先说说的一种情况，他并不是所谓”**物理正确**“的，因为在自然世界中，哪有什么光线反射到一定次数之后就直接停止的说法，所以物理世界中的光线弹射次数通常可以认为是无限的。但是我们的计算机却不能无限次地模拟弹射的过程，不过好在光线携带的能量具有 *衰减* 的特性，也就是说，**弹射次数越多的光线对最终像素颜色计算的贡献越小**，当这个值小到一定程度时（人眼已经无法察觉），那么将光线剩余的能量直接舍弃也不是不能接受

不过对于递归的终止，还有更好的办法——<strong>Russian Roulette（俄罗斯轮盘赌）</strong>，但是这也是之后再讨论的事

对于第二种情况，

1).**终点是光源**：因为在每次击中物体之后，首先会检测他是否是自发光物体，如果是，就直接返回一个颜色值（光源的亮度），然后这个颜色值就会顺着之前来的路径，一级一级的乘回去——

假设光线跳了 3 次：

第一次撞击红色球（反射率 **0.8 红**）

第二次撞击绿色地板（反射率 **0.5 绿**）

第三次撞击光源（亮度 **10.0 白**）

最终颜色计算：

$$
Color = (10.0_{光源}) \times (0.5_{地板}) \times (0.8_{红球})
$$

2).<strong>终点是背景（天空/环境图）</strong>

此时采样得到的是天空的颜色，或者是环境贴图的颜色。也可以这么理解——天空盒或环境贴图就是一个包围着整个世界的巨大光源，而使用**环境贴图**的这种机制被称为<strong>环境光照（Image-Based Lighting, IBL）</strong>

当光线无法与场景中任何实体几何体相交时，它实际上是”撞击“到了无穷远处的虚拟表面，这时就会返回**固定颜色的值**（纯色背景，比如蓝色）或者是通过纹理采样查找到**环境贴图的纹理坐标上对应的浮点颜色值**（使用环境贴图时）

## 三：伽马矫正

这一部分应该不需要我多说，这里已经有非常详细的资料进行了讲解

[Gamma、Linear、sRGB 和Unity Color Space，你真懂了吗？](https://zhuanlan.zhihu.com/p/66558476)

总结下来就是：

1.线性空间（Linear Space）是物理世界，所有的光照计算都应该在这里进行

2.伽马空间（Gamma Space/sRGB）是人眼与显示器的世界

3.之所以需要使用伽马空间，是因为人眼感知的“非线性”（对暗部敏感，而对亮部的变化迟钝），因此需要使用更多的数值来描述暗部，更少的数值来描述亮部

4.**伽马矫正**：历史上，CRT 显示器（大头电视）由于阴极射线管的物理特性，输入电压和输出亮度之间呈现一个幂函数关系：

$$
Output = Input^{2.2}
$$

巧合的是，这个 $2.2$ 的幂次刚好与人眼感知的非线性反转过来。为了让显示器最终输出“线性”的感觉，我们需要在输出前给数据做一个反向操作：

$$
Corrected = Input^{1/2.2}
$$

我们可以把整个过程写成一个公式。假设物理光强是 $L$：

**渲染器计算**：在 *线性空间* 算出 $L$

<strong>伽马校正（平衡操作）</strong>：在输出给显示器前，先做一次 $L^{1/2.2}$

**显示器物理特性**：显示器自带一个“降亮度”的属性，即 $Input^{2.2}$

**人眼看到的最终效果**：

$$
(L^{1/2.2})^{2.2} = L^1 = L
$$

## 四：反走样

首先说一说产生“<strong>走样（Aliasing）</strong>”的原因：一句话总结就是——**世界空间的信号是连续的，而屏幕上的像素是离散的**

当我们试图用一堆方格（像素）来表示曲线时，如果采样频率（像素密度）不够高，就捕捉不到线条的高频细节，这些丢失的信息就会以“锯齿”的方式出现

这里涉及到的是信号处理方面的知识，所以我想我不会深入地去进行解释（因为说实话我自己还不太明白底层的原理..\..仅仅只是知道怎么进行简单的处理罢了..\..）所以，更详细的部分请参考

[反走样技术（一）：几何反走样](https://zhuanlan.zhihu.com/p/28800047)

[计算机图形学四：抗锯齿SSAA及MSAA算法和遮挡剔除Z-Buffer算法](https://zhuanlan.zhihu.com/p/144331249)

这里我说一下我的理解，既然想要消除掉”锯齿状“的突兀感，那自然而然地就会联想到模糊处理，这也就引入了<strong>SSAA（Supersampling Anti-Aliasing）</strong>的反走样方法

### 4.1 SSAA（Supersampling Anti-Aliasing）

刚才说过，产生走样的原因归根结底是**采样频率不够高**，那么SSAA所做的就是一种简单粗暴的方法——**提高采样次数**，借用一下第一篇文章的内容来说就是：

> SSAA简单的来说可以分三步：\
> （1）在一个像素内取若干个子采样点\
> （2）对子像素点进行颜色计算（采样）\
> （3）根据子像素的颜色和位置，利用一个称之为resolve的合成阶段，计算当前像素的最终颜色输出

对于一个像素 $P$，其 SSAA 后的颜色 $C_P$ 是其内部 $N$ 个采样点 $S_i$ 的加权平均：

$$
C_P = \frac{1}{N} \sum_{i=1}^{N} Color(S_i)
$$

在光线追踪中，SSAA 几乎是自动发生的——当我们**增加每个像素的采样数**（Samples Per Pixel, SPP）时，本质上就是在做 SSAA（比如说：把 SPP 从 1 调到 16，画面变平滑的过程，和光栅化里进行 4x SSAA 的底层逻辑一模一样）

当然，这样一种暴力增加采样的方法无疑会造成很大的开销：如果目标分辨率是 $1920 \times 1080$，开启 4x SSAA 后，引擎会内部渲染一张 $3840 \times 2160$（双倍宽、双倍高）的图像。在显示到屏幕之前，再通过下采样将 4 个像素的颜色求平均值，缩回到原始尺寸)

那么有没有更“聪明”一点的算法，可以避免老老实实地计算每一个点？

### 4.2 MSAA（Multi-Sample Anti-Aliasing）

需要事先说明的是，常规的MSAA并**不能用于光线追踪的渲染流程**中，因为MSAA的核心就是——分离“**覆盖率**”与“**着色**”（具体的内容在上面引用的两篇文章有详细讲解）

但光线追踪是没有“三角形遍历”这个环节的，所以得到像素关于三角形的覆盖率根本无从说起；同时又因为在光线追踪中，着色是与路径相关的，也就是说，即使两条光线一开始打到了同一个点，后续也可能会因为弹射的方向不同而采样到不同的光源，最终呈现的颜色也完全不同

### 4.3 Jittered Sampling（抖动采样）

Jittered Sampling的逻辑非常直观：

1.将一个像素划分为NxN 的网格

2.每次进行采样时，不取子网格的中心点，而是在这个子网格的范围内随机选取一点

这样的做法可以保证采样点在像素内的分布具有一定的均匀性，同时破坏采样点的频率特征，使得高频信号的走样转化为更易于接受的”噪声“

<strong>为什么Jittered Sampling可以实现抗锯齿？</strong>

答：抖动采样的核心逻辑就是将走样转化为噪声，而人眼对于“噪声”的容忍度是远高于“走样”的；从信号处理的方向上来看，抖动采样就是将本该重叠在一起的高频细节，铺成了均匀的底噪

用代码表示就是这样实现的：

```cpp
float u = (static_cast<float>(i) + random_float()) / image_width;
float v = (static_cast<float>(j) + random_float()) / image_height;
Ray r = cam.get_ray(u, v);
```

因为Jittered Sampling的实现仅仅只是将光线进行了小小的偏移，并没有扯到什么循环与递归之类的东西，所以可以说它在光线追踪中基本上是”免费”的。而它的效果反映在图像上就是——边缘变糊了，这也正是我们想要得到的“抗锯齿”的效果

{{< figure src="/images/ray-tracing-in-one-weekend-1/jittered-sampling.png" alt="球体边缘的像素对比，左侧是原始图像，右侧使用了抖动采样" caption="原教程插图（左：原始图像，右：抖动采样处理）" width="936" height="459" loading="lazy" >}}

---

写到这里，我想第一部分涉及到的最重要的东西基本上说完了（因为后面的材质实现基本上都是同一个模板，我觉得理解一下公式就行了）。说实话，我学完第一部教程，敲完教程里的代码只用了两天的时间，但是写这个总结我却大概用了十天左右（虽然也不是每天都在写）。不过把这些知识点罗列出来之后我觉得确实清楚了许多，最后弄出来1w多个字也是吓到我了..\...所以后面两部教程的总结我想我应该也会很快写完（也许吧 ..\..）

当然，这里面的东西都只是我自己的理解，虽然有一些也问了AI、查阅了相关资料，但是肯定还是会有很多不对的地方，希望能够得到指正，谢谢！

知乎原文：[《Ray Tracing in One Weekend》系列总结（一）](https://zhuanlan.zhihu.com/p/2027480779370799399)
