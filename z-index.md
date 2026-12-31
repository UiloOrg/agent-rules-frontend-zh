---
name: frontend-z-index
description: "在新增浮层、弹窗或调整层级时使用。"
---

# 层级与 z-index

## 适用

弹层、浮层、遮罩、Toast、Loading、固定导航等所有需要层级的 UI。

## 关键结论

四层 `1000 / 2000 / 3000 / 4000`，同层按 1 递增；遮罩与面板同属模态层。

## 1. 四层模型

| 层级 | 范围 | token | 用途 |
| --- | --- | --- | --- |
| 页面固定层 | 1000–1999 | `--z-base: 1000` | 顶栏、Tabbar、Sticky、固定操作、浮标 |
| 非模态浮层 | 2000–2999 | `--z-floating: 2000` | Dropdown、Select 面板、Popover、锚点浮层 |
| 模态层 | 3000–3999 | `--z-modal: 3000` | 遮罩 + Dialog / Drawer / ImageViewer |
| 全局反馈层 | 4000–4999 | `--z-feedback: 4000` | Toast、Tooltip、全局 Loading |

同层内严格按 **1** 递增，不设子段：

- 模态实例：`--z-modal`（3000、3001、3002…）
- 全局反馈实例：`--z-feedback`（4000、4001、4002…）
- Toast、Tooltip、Loading 共用全局反馈层，按打开顺序递增。

## 2. 管理工具与唯一源

层级基数与层宽只在 token 源文件定义（`--z-base` / `--z-floating` / `--z-modal` / `--z-feedback`、`--z-layer-size`）；层级常量由该文件在构建期生成，仅供 SSR 与样式未加载时回退，禁止手改。层级管理工具优先读取 `getComputedStyle(document.documentElement)` 的 `--z-*`，读不到才用生成常量；覆盖 token 会直接改变浮层实际层级。不保留第二套全局基线配置。

层级管理工具提供层级申请/释放/组合式 API，内部维护每层已占用集合；同层从层起始值开始按 1 找空闲值，释放后可复用。

## 3. 强制规则

- 遮罩和面板必须属于**同一个模态实例、同一个层级**：遮罩在实例内 `z-index: 0`，面板 `z-index: 1`；不能把遮罩固定在一个较低层。
- 两个模态同时存在时，后打开的整个实例（遮罩 + 面板）必须在同一层内 `+1`，否则第二个遮罩盖不住第一个面板。
- 遮罩固定在模态实例内，不单独提升到全局层；只有独立遮罩才使用 `--z-modal`。
- 全局层叠只使用 `--z-*`；组件内部局部堆叠可用 `0/1/2`，禁止写 `9999`、`2147483647` 等魔法值。
- 禁止在 TS/组件样式里手写层级基数；调整基数先改 token 源文件并重新生成层级常量。
- 组件样式只写 `var(--z-x)`，禁止带数值 fallback（如 `var(--z-modal, 3000)`），回退由 JS 生成常量负责。
- 同一层内按 1 递增；新增浮层从所属层起始值开始占用，不直接写绝对数字。
- 遮罩动画只能是 opacity 淡入淡出；面板位移/缩放只作用于面板。左侧抽屉尤其禁止遮罩跟着 `translateX`。
- `z-index` 只在定位元素或 flex/grid 子项上生效；先确认元素已建立定位或层叠上下文。
- `transform`、`opacity`、`filter`、`will-change` 会创建新的层叠上下文；嵌套浮层必须在正确的上下文内计算层级。

## 4. 组件映射

| 组件 | token / 值 |
| --- | --- |
| `Popup` / `Dialog` / `Drawer` / `ImageViewer` | `--z-modal` |
| `PopupMask`（内部基元） | 实例内 `0`，面板 `1` |
| `Dropdown` / `Popover` | `--z-floating` |
| `Tooltip` / `Toast` / `LoadingOverlay` / `LoadingBlock` | `--z-feedback` |
| 固定导航 / Tabbar | `--z-base` |
| `Sticky` | 默认不设 z-index，由调用方显式传入并受约束 |

## 5. 验收要点

- 连续打开两个模态时，第二个实例的遮罩能覆盖第一个面板。
- 所有全局层级都能通过覆盖 token 改变，组件内无魔法数字与数值 fallback。
- 遮罩只做透明度动画，面板位移不带动遮罩。
- 嵌套浮层在预期层叠上下文中显示，不被父级 transform / opacity 错误裁剪或覆盖。
