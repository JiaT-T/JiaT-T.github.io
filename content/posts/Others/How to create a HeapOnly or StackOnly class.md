---
summary: "用工厂函数和删除类专属分配函数限制对象的创建路径，说明两种写法能约束什么，以及各自的边界。"
title: "如何构造只能在堆/栈上创建对象的类"
date: 2026-05-10
categories: ["C++", "编程基础"]
tags: ["Modern C++", "RAII", "Memory Management"]
draft: false
TocOpen: true  # 这篇文章的目录默认保持展开
---
### <font style="color:#117CEE;">一：只能在堆上创建对象的类</font>

**核心思想：<font style="background-color:#FBDE28;">限制构造函数的访问权限</font>**

如果人为指定构造函数不可见，那么在类外直接定义一个局部对象时，编译器就会报错。这里还需要把拷贝和移动这两条路堵上。

此时类对象位于堆上，需要通过指针进行管理，因此在类中定义一个“静态工厂函数”：

```cpp
class HeapOnly {
private:
    HeapOnly() = default;
    HeapOnly(const HeapOnly&) = delete;
    HeapOnly(HeapOnly&&) = delete;

public:
    ~HeapOnly() = default;
    static std::unique_ptr<HeapOnly> create() {
        return std::unique_ptr<HeapOnly>(new HeapOnly());
    }
};
```

注意这里析构函数是公开的，否则 `std::unique_ptr` 的默认删除器也没办法释放对象。

还有一种思路是**阻止栈资源的释放**。当编译器在栈上分配资源时，必须确保其能够在离开作用域时通过调用析构函数被释放。如果人为指定析构函数不可见，那么在类外直接定义局部对象就会报错。此时还需要给堆上的对象提供有权限调用析构函数的删除器。

### <font style="color:#117CEE;">二：只能在栈上创建对象的类</font>
**核心思想：禁止普通的 new 和 new[] 操作**

当我们在外部使用“new T（）”创建类对象时，编译器会在类或全局作用域下寻找 new 的重载，如果将 new 标记为 delete，就能禁止这种写法：

```cpp
class StackOnly {
public:
    // 禁止单个对象的堆分配
    void* operator new(std::size_t) = delete;
    void operator delete(void*) = delete;

    // 禁止数组形式的堆分配
    void* operator new[](std::size_t) = delete;
    void operator delete[](void*) = delete;
};
```

不过，这里限制的是 `new StackOnly` 和 `new StackOnly[n]` 这样的写法。显式使用 `::new` 或者把它作为另一个对象的成员，仍然可以让它出现在堆上。
