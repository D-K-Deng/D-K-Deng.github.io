---
title: Markdown 示例
published: 2023-10-01
description: 一篇简单的 Markdown 博客文章示例。
tags: [Markdown, 博客, 示例]
category: 示例
draft: true
lang: zh-CN
---

# 一个 h1 标题

段落之间用一个空行分隔。

这是第二段。_斜体_、**粗体**和 `monospace` 都可以使用。项目符号列表看起来是这样的：

- 这一项
- 那一项
- 另一项

请注意，先不考虑星号，实际文字内容会从第 4 列开始。

> 块引用
> 可以这样写。
>
> 如果愿意，它也可以
> 跨越多个段落。

三个连字符可以表示破折号，两个连字符则可表示范围，例如“内容都在第 12--14 章”。三个点 ... 会转换成省略号。Markdown 也支持 Unicode。☺

## 一个 h2 标题

下面是一个有序列表：

1. 第一项
2. 第二项
3. 第三项

再次留意，实际文字从第 4 列开始，也就是距左侧 4 个字符。下面是一段代码：

    # Let me re-iterate ...
    for i in 1 .. 10 { do-something(i) }

你大概已经猜到了，这里使用了 4 个空格的缩进。如果不想缩进整个代码块，也可以改用围栏式代码块：

```
define foobar() {
    print "Welcome to flavor country!";
}
```

这样复制和粘贴会更方便。还可以为围栏式代码块指定语言，让 Pandoc 进行语法高亮：

```python
import time
# Quick, count to ten!
for i in range(10):
    # (but not *too* quick)
    time.sleep(0.5)
    print i
```

### 一个 h3 标题

现在来看一个嵌套列表：

1. 首先，准备这些食材：

    - 胡萝卜
    - 芹菜
    - 扁豆

2. 烧一锅水。

3. 把所有食材倒进锅里，然后按照下面的算法操作：

        find wooden spoon
        uncover pot
        stir
        cover pot
        balance wooden spoon precariously on pot handle
        wait 10 minutes
        goto first step (or shut off burner when done)

    别碰到木勺，否则它会掉下来。

再看一次，所有文字都与 4 个空格的缩进对齐，包括上面延续列表第 3 项的最后一行。

这里有一个指向[网站](http://foo.bar)的链接、一个指向[本地文档](local-doc.html)的链接，以及一个指向[当前文档小节标题](#一个-h2-标题)的链接。这里还有一条脚注 [^1]。

[^1]: 脚注文字写在这里。

表格可以写成这样：

尺码 材质 颜色

---

9 皮革 棕色
10 麻布 原色
11 玻璃 透明

表：鞋子的尺码与材质

上面这行是表格标题。Pandoc 也支持多行表格：

---

关键词 文字

---

红色 日落、苹果，以及
其他红色或偏红的
事物。

绿色 树叶、青草、青蛙，
以及其他觉得生活
并不轻松的事物。

---

下面是一条水平分隔线。

---

下面是一个定义列表：

苹果
: 很适合用来做苹果酱。
橙子
: 柑橘类水果！
番茄
: 英文单词 tomato 的末尾没有字母 “e”。

这里的文字同样缩进 4 个空格。如果希望各组术语和定义之间更疏朗，可以在每组之间留一个空行。

下面是一个“行块”：

| 第一行
| 第二行
| 第三行

图像可以这样指定：

[//]: # (![example image]&#40;./demo-banner.png "An exemplary image"&#41;)

行内数学公式可以这样写：$\omega = d\phi / dt$。展示公式应独占一行，并放在两对美元符号之间：

$$I = \int \rho R^{2} dV$$

$$
\begin{equation*}
\pi
=3.1415926535
 \;8979323846\;2643383279\;5028841971\;6939937510\;5820974944
 \;5923078164\;0628620899\;8628034825\;3421170679\;\ldots
\end{equation*}
$$

如果希望标点符号按字面显示，可以在前面加反斜杠进行转义，例如 \`foo\`、\*bar\* 等。
