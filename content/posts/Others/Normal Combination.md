---
summary: "比较线性混合、Overlay 和偏导数相加，以切线空间法线说明细节为何会变平及如何保留表面斜率。"

title: "如何混合法线贴图"

date: 2026-05-10

categories: ["图形学"]

draft: false

TocOpen: true  # 这篇文章的目录默认保持展开

math: true
---

### <font style="color:#117CEE;">一：Linear Blending</font>

代码实现：
```hlsl

float3 normal_1 = tex2D(normal_tex1, uv).xyz * 2.0f - 1.0f;

float3 normal_2 = tex2D(normal_tex2, uv).xyz * 2.0f - 1.0f;

float3 n = normalize(normal_1 + normal_2);
```
这是一种非常暴力的方法，实现起来也是最简单的（相加后再归一化即可）；虽然最终可以实现混合法线贴图的效果，但是会导致**混合后的法线变平，细节也就会更加模糊**



产生这种结果的原因有两个，可以分别从**几何维度与物理维度**的方向来分析：  

<font style="background-color:#F1A2AB;">1.几何维度：</font>



法线本质上是定义在球面上的向量。举个例子，假设第二张法线贴图是平的，也就是 (0, 0, 1)，那混合后的结果是不是应该和第一张一样？但是把两个向量相加再 normalize，原本倾斜的法线反而会更接近竖直方向，细节自然就变平了。如果两个向量刚好反向，相加得到的就是零向量，连归一化都没办法做。



<font style="background-color:#F1A2AB;">2.物理维度：</font>



法线贴图存储的是方向，从中可以求出表面的偏导数（斜率），如果使用处理颜色的办法去混合两个法线，**只会导致数据的平均，而不是细节的叠加**



_e.g. 有两张法线贴图，一张代表“砖块的粗糙纹理”，另一张代表“划痕”，线性混合的行为逻辑是：“我有 50% 像砖块，50% 像划痕”， 但真实的逻辑应该是：“在砖块的斜率基础上，叠加划痕的斜率”_



---



### <font style="color:#117CEE;">二：Overlay Blending</font>

代码实现：
```hlsl
float3 a = tex2D(normal_tex1, uv).xyz;
float3 b = tex2D(normal_tex2, uv).xyz;
float3 low = 2 * a * b;
float3 high = 1 - 2 * (1 - a) * (1 - b);
float3 n = normalize(lerp(low, high, step(0.5, a)) * 2 - 1);
```
相比于线性混合，Overlay Blending 是对两张法线贴图进行了类似 PS 中“叠加”的处理，虽然 overlay 对于增强二维图像的对比度有很好的效果，但是法线贴图本身并不应该被当作颜色贴图进行处理；overlay 并不理解法线贴图存储的是斜率信息，因此他会对x、y、z分量无差别地进行非线性缩放，这会导致严重的数学错误与视觉伪影



---



### <font style="color:#117CEE;">三：Partial Derivative Blending</font>

代码实现：
```hlsl

float3 normal_1 = tex2D(texBase, uv).xyz*2 - 1;

float3 normal_2 = tex2D(texDetail, uv).xyz*2 - 1;

float2 pd = normal_1.xy/normal_1.z + normal_2.xy/normal_2.z; //Add the PDs

float3 n  = normalize(float3(pd, 1));
```
根据导数的线性性质：



$$
\frac{\partial F_{total}}{\partial x} = \frac{\partial f_1}{\partial x} + \frac{\partial f_2}{\partial x}
$$



可以得知要想混合两个法线，需要**对它们在切空间中对应的表面梯度进行线性累加，然后将合成后的梯度重新投影回法线空间**



但是在实际的应用中会涉及到两次除法以及一次 normalize，如果法线的 z 分量接近 0，还需要注意除法的稳定性。



