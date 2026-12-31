---
name: frontend-skeleton
description: "在做骨架屏或改生成 CLI 时使用。"
---

# 骨架屏构建

## 适用

为页面/区块补充骨架屏、扩展骨架屏组件包或调整骨架生成工具时先读。

## 关键结论

骨架屏必须由真实 DOM 抽象生成，不手写像素猜测；组件只负责基础形状与动效，生成统一使用骨架生成 CLI。

## 1. 分工

- **组件层**：只提供基础形状与动效，不理解业务结构。
  - `SkeletonShape`：`rect` / `circle` / `text`，坐标为相对容器的 `x/y/width/height`，文本可带 `rows/gap`。
  - `<Skeleton :shapes="shapes" />` 按绝对定位渲染；`animated` 统一控制扫光。
  - 未传 `shapes` 时保留原有 `rows/width/height` 用法。
- **构建层（骨架生成 CLI）**：用 Playwright 打开真实页面，遍历目标容器 DOM，把可见叶子节点抽象为形状；仓库脚本只做转发，不再维护第二份实现。
  - 圆形：近似正方形且 `border-radius` 达到半径；文本：按行高估算 `rows`；按钮/图片/输入等：矩形，胶囊形按短边裁剪圆角。
  - 过滤不可见元素、脚本/样式、`[data-skeleton-ignore]` 与 `--exclude` 选择器。

## 2. 生成命令

推荐直接使用骨架生成 CLI（下例以占位 `<skeleton-cli>` 表示项目接入的 CLI 命令名）：

```bash
# 页面运行中（本地 dev/preview），抓取真实 DOM 并输出 JSON
pnpm exec <skeleton-cli> -- \
  --url http://localhost:<port>/components/card \
  --selector ".demo-card" \
  --out card-skeleton.json

# 输出可直接使用的 Vue SFC
pnpm exec <skeleton-cli> -- \
  --url http://localhost:<port>/components/card \
  --selector ".demo-card" \
  --format vue \
  --out CardSkeleton.vue
```

参数示例：`--viewport 1280x800`、`--wait <ms>`（显式指定，例如 `1200`）、`--exclude ".no-skeleton,[data-live]"`；默认值以具体 CLI 为准。

文档中的「文章页骨架屏」示例就是由 CLI 生成的完整排版示例：原始页面默认折叠，生成时带 `?skeleton-source=1` 让示例自动展开源页面，再以 `.page-source` 为容器抓取：

```bash
pnpm exec <skeleton-cli> -- \
  --url 'http://localhost:<port>/components/skeleton?skeleton-source=1' \
  --selector '.page-source' \
  --viewport 1280x3600 \
  --wait 1200 \
  --out page-skeleton.json
```

示例源文件与生成结果放在同一文件；原始页面用 `<details>` 收起，默认只展示骨架屏。示例说明文案需醒目并直接链接 CLI 仓库；CLI 文档站上线后，该链接替换为骨架屏插件站点。示例顺序由组件项目配置控制。

生成结果：

```ts
const shapes: SkeletonShape[] = [
  { type: 'circle', x: 0, y: 0, width: 48, height: 48 },
  { type: 'text', x: 64, y: 6, width: 180, height: 18 },
  { type: 'rect', x: 0, y: 64, width: 280, height: 96, radius: 8 },
];
```

## 3. 构建时集成

- 在构建/CI 脚本中先启动预览服务（固定端口、独立实例），再执行本工具生成 JSON，作为页面资源或代码生成输入。
- 生成物写入固定路径；同一次构建连续生成应稳定（排序按 `y/x`）。
- 页面结构变更后重新生成，不手改生成物；确需微调时先加 `[data-skeleton-ignore]` 或 `--exclude`。

## 4. 约束

- 工具只连接自己启动的本地/预览实例，不操作用户正在使用的客户端。
- Playwright 启动禁止风控/降级参数（不传 `--no-sandbox` 等）。
- 生成器测试必须真实渲染（当前用 Playwright 打开 fixture），不能只测纯函数。

## 5. 验收

- 骨架形状由真实 DOM 抽象，不手写像素坐标。
- 同一页面连续生成稳定，排序确定。
- 生成 JSON 与生成的 Vue SFC 均可直接使用，示例渲染真实骨架效果。
- 页面结构变更后通过重新生成更新，不手改产物。
- 生成器有真实浏览器渲染测试，且不操作用户实例。
