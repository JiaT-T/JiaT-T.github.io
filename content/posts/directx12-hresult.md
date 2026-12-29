---
title: "DX12：HRESULT 与错误检查"
slug: "directx12-hresult"
summary: "整理 HRESULT 的返回值含义、位字段和成功与失败判断，以及 DirectX 12 调用中的错误检查方式。"
categories: ["DirectX 12"]
tags: ["DirectX 12", "DX12", "HRESULT", "COM", "Error Handling"]
date: "2026-01-08T06:51:51.000Z"
lastmod: "2026-05-19T13:38:41.000Z"
draft: false
yuque_slug: "rhd7wb13tid8hgze"
source: "https://www.yuque.com/u62694975/iaaa/rhd7wb13tid8hgze"
---

## 如何判断 HRESULT 表示成功还是失败？

从技术上讲，`HRESULT` 是一个 <strong>32位整数</strong>（`long`），它是 COM (Component Object Model) 组件的标准返回值。DirectX 是基于 COM 构建的，所以沿用了这一标准。

在 DirectX 12 和 Windows COM 编程中，它不仅记录“出错了”，还记录“错哪了”甚至“成功了但有些小状况”。判断调用是否失败用 `FAILED(hr)`，判断成功用 `SUCCEEDED(hr)`。有些接口还会返回 `S_FALSE` 等非零成功状态，需要根据接口约定继续区分。

我们通常用 16 进制来看它，比如常见的失败代码 `0x80070057`。最高位为 1，表示失败。来源字段为 7，对应 Win32。低 16 位为 `0x0057`，即十进制 87，对应参数错误。这也是 `E_INVALIDARG` 的值。排查时先记录原始返回值和调用位置，再检查参数组合与调试层输出。[HRESULT 的位字段说明](https://learn.microsoft.com/en-us/windows/win32/com/structure-of-com-error-codes)

```cpp
struct DxError {
    HRESULT hr;
    const char* operation;
};

void ThrowIfFailed(HRESULT hr, const char* operation) {
    if (FAILED(hr)) {
        throw DxError{hr, operation};
    }
}
```

抛出异常会中断当前初始化路径，控制流转到匹配的 `catch`。这可以避免设备创建失败后继续解引用空指针。对不返回 `HRESULT` 的命令录制接口，还要结合调试层检查参数与资源状态。

## 设备创建与 COM 接口

```cpp
Microsoft::WRL::ComPtr<ID3D12Device> device;
ThrowIfFailed(
    D3D12CreateDevice(nullptr, D3D_FEATURE_LEVEL_11_0,
                      IID_PPV_ARGS(device.GetAddressOf())),
    "D3D12CreateDevice");
```

GUID ：  它本质上是一个 <strong>128位 (16字节)</strong> 的超大整数， 是每一个组件的“身份证”。COM 用 GUID 标识接口。这里的 [IID_PPV_ARGS](https://learn.microsoft.com/en-us/windows/win32/api/combaseapi/nf-combaseapi-iid_ppv_args) 根据输出指针类型生成接口 ID 和输出参数，减少手写两者时类型不匹配的风险。

换成裸指针写法，假设传入的是 `&rawDevice`，这里的 `rawDevice` 是一个 `ID3D12Device*` 类型的裸指针。`&rawDevice` 的类型就是 `ID3D12Device**`，解引用两次得到的类型就是 `ID3D12Device`，这样 `__uuidof` 就知道该取哪个接口的 GUID 了。

| 用法 | 对应场景 |
| --- | --- |
| `resource.Get()` | 借用已存在的 `ID3D12Resource*`，例如创建视图或记录资源屏障 |
| `resource.GetAddressOf()` | 提供 `ID3D12Resource**` 输出位置，常用于初始化空指针 |
| `resource.ReleaseAndGetAddressOf()` | 确认可以放弃旧引用后，先释放再接收新的接口 |

## 窗口、交换链和描述符

Win32 初始化时，`WNDCLASS` 指定窗口过程、实例和类名。调用 `RegisterClass` 注册窗口类，使用 `AdjustWindowRect` 根据目标客户区反推窗口尺寸，再通过 `CreateWindow` 创建窗口。渲染分辨率通常依据客户区尺寸设置。

交换链就好比观众在看 A 黑板，而这时候你在写 B 黑板，之后再把两块黑板调换位置。

交换链管理多张后台缓冲区。通过 `GetBuffer` 取得资源，给每张缓冲区创建 RTV。深度与模板数据通常放在单独的资源中，并通过 DSV 访问。资源存放数据，视图描述格式及访问范围，CPU 描述符句柄定位描述符堆中的具体条目。

```cpp
const UINT stride = device->GetDescriptorHandleIncrementSize(
    D3D12_DESCRIPTOR_HEAP_TYPE_RTV);
auto rtv = rtvHeap->GetCPUDescriptorHandleForHeapStart();
rtv.ptr += static_cast<SIZE_T>(backBufferIndex) * stride;
device->CreateRenderTargetView(backBuffer.Get(), nullptr, rtv);
```

描述符步长取决于设备和堆类型。同样，MSAA 支持情况要按格式与样本数查询。对 `DXGI_FORMAT_R8G8B8A8_UNORM` 查询到可用的 4 倍采样级别，不能推断 HDR 或深度格式也支持相同配置。

```cpp
D3D12_FEATURE_DATA_MULTISAMPLE_QUALITY_LEVELS msaa{};
msaa.Format = DXGI_FORMAT_R8G8B8A8_UNORM;
msaa.SampleCount = 4;
msaa.Flags = D3D12_MULTISAMPLE_QUALITY_LEVELS_FLAG_NONE;
ThrowIfFailed(device->CheckFeatureSupport(
    D3D12_FEATURE_MULTISAMPLE_QUALITY_LEVELS, &msaa, sizeof(msaa)),
    "CheckFeatureSupport");
// 只有 NumQualityLevels 非零时，才有可选的质量等级。
```

## 录制命令与转换资源状态

CPU 使用命令列表（List）作为工具，将指令记录在分配器（Allocator）提供的内存上，最后将关闭后的命令列表交给队列（Queue）去执行。直接向后台缓冲区绘制时，先把它从 `PRESENT` 转至 `RENDER_TARGET`，绘制完毕后切回 `PRESENT`，再提交和显示。

创建深度缓冲时可指定优化清除值 `D3D12_CLEAR_VALUE`，格式与清除使用的视图匹配。若资源初始状态为 `COMMON`，首次作为可写深度缓冲使用前，需要转换为 `DEPTH_WRITE`。

```cpp
auto barrier = CD3DX12_RESOURCE_BARRIER::Transition(
    depthStencilBuffer.Get(), D3D12_RESOURCE_STATE_COMMON,
    D3D12_RESOURCE_STATE_DEPTH_WRITE);
commandList->ResourceBarrier(1, &barrier);
```

## Fence 与帧资源复用 {#fence}

CPU 完成命令提交时，GPU 可能还在读取常量缓冲区或执行命令。为每份帧资源保存提交时的 Fence 值，只有在即将复用它时才检查进度。下面假定 `eventHandle` 是已创建的自动重置事件，且应用使用单调递增的队列信号值。

```cpp
// 提交这一帧的命令后记录完成标记。
frame.fenceValue = ++nextFenceValue;
ThrowIfFailed(queue->Signal(fence.Get(), frame.fenceValue), "Signal");

// 下次准备复用这份帧资源时再检查。
if (fence->GetCompletedValue() < frame.fenceValue) {
    ThrowIfFailed(fence->SetEventOnCompletion(frame.fenceValue, eventHandle),
                  "SetEventOnCompletion");
    if (WaitForSingleObject(eventHandle, INFINITE) != WAIT_OBJECT_0) {
        throw std::runtime_error("Fence wait failed");
    }
}
ThrowIfFailed(frame.allocator->Reset(), "Allocator reset");
```

若每次提交后立即等待，CPU 与 GPU 的工作会被串行化。有了多份帧资源，在提交了第一帧的命令之后，CPU 不会傻等，而是去填写第二帧与第三帧的命令，只有要复用第一帧的资源时才需要确认 GPU 是否已经用完。交换链的缓冲数量和应用维护的帧资源数量是两个概念。工程中还应单独处理设备移除和等待失败。[基于 Fence 管理资源](https://learn.microsoft.com/en-us/windows/win32/direct3d12/fence-based-resource-management)

## 模板测试案例：平面镜

先将可见镜面区域写入模板缓冲，再按镜面所在的平面构造反射变换。镜像物体使用独立的渲染层和光照常量，模板测试限制它们只在镜面区域通过。反射会改变三角形绕序，需要同步检查背面剔除设置。镜面可以任意朝向，反射矩阵由平面方程决定。

之后我们需要在 RenderItem结构体中添加layer成员变量，用于控制渲染过程使用的不同的passconstant ： 在BuildRenderItems（）中赋予属性，在Draw（）中进行调用。

原文：[DX12](<https://www.yuque.com/u62694975/iaaa/rhd7wb13tid8hgze>)
