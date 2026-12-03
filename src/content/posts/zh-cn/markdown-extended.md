---
title: Markdown 扩展功能
published: 2024-05-01
updated: 2024-11-29
description: '进一步了解 Fuwari 中的 Markdown 功能'
image: ''
tags: [演示, 示例, Markdown, Fuwari]
category: '示例'
draft: true
lang: zh-CN
---

## GitHub 仓库卡片
你可以添加链接到 GitHub 仓库的动态卡片。页面加载时，卡片会通过 GitHub API 获取仓库信息。

::github{repo="Fabrizz/MMM-OnSpotify"}

使用 `::github{repo="<owner>/<repo>"}` 即可创建一张 GitHub 仓库卡片。

```markdown
::github{repo="saicaca/fuwari"}
```

## 提示框

目前支持以下提示框类型：`note` `tip` `important` `warning` `caution`

:::note
突出显示即使快速浏览时也值得留意的信息。
:::

:::tip
帮助用户更顺利完成操作的补充信息。
:::

:::important
用户顺利完成操作所必需的关键信息。
:::

:::warning
因潜在风险而需要用户立即关注的重要内容。
:::

:::caution
某项操作可能带来的负面后果。
:::

### 基本语法

```markdown
:::note
Highlights information that users should take into account, even when skimming.
:::

:::tip
Optional information to help a user be more successful.
:::
```

### 自定义标题

提示框的标题可以自行设置。

:::note[我的自定义标题]
这是一条使用自定义标题的说明。
:::

```markdown
:::note[MY CUSTOM TITLE]
This is a note with a custom title.
:::
```

### GitHub 语法

> [!TIP]
> 同样支持 [GitHub 语法](https://github.com/orgs/community/discussions/16925)。

```
> [!NOTE]
> The GitHub syntax is also supported.

> [!TIP]
> The GitHub syntax is also supported.
```
