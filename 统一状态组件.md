---
name: frontend-result-state
description: "在设计空态、错误或加载等结果状态时使用。"
---

# 统一结果状态组件设计

## 适用

空态、信息、警告、错误、成功与加载结果组件；以及后续 empty / info / warning / error / success / loading 状态页。

## 关键结论

合并为一个 `Result`，以 `status` 区分 empty / info / warning / error / success / loading；不保留 `Empty`、`ErrorState` 两套组件。

## 1. 结论

`Empty` 与 `ErrorState` 的布局、标题、说明、图标与操作区高度重复，且 `AsyncContent` 的 error 分支错误地使用了 `Empty`。

当前组件库未发布，不需要兼容旧 API。方案为：

- 删除 `Empty` 与 `ErrorState`。
- 新建一个统一组件 **`Result`**。
- 用 `status` 表达 empty / info / warning / error / success / loading。
- 保持一个布局、一套 props、一套 slots、一套 a11y 规则。

## 2. 命名

推荐 `Result`：

- 直接表达“结果状态”，覆盖无数据、信息、警告、失败、成功、加载。
- 与常见设计系统的 `Result` 语义一致。
- 比 `Empty` 更准确，比 `State` / `Status` 更具体。

备选：`StateView`。不采用 `Empty` 扩展，因为 `status="error"` 与“空”冲突。

## 3. API

```ts
export type ResultStatus = 'empty' | 'info' | 'warning' | 'error' | 'success' | 'loading';
export type ResultSize = 'sm' | 'md' | 'lg';
export type ResultActionVariant = 'primary' | 'secondary' | 'danger';

export interface Props {
  status?: ResultStatus;
  title?: string;
  description?: string;
  size?: ResultSize;
  image?: string;
  imageAlt?: string;
  showIcon?: boolean;
  actionText?: string;
  actionVariant?: ResultActionVariant;
}

export interface Emits {
  action: [];
}

export interface Slots {
  icon: () => unknown;
  default: () => unknown;
  action: () => unknown;
}
```

默认值：

- `status: 'empty'`
- `size: 'md'`
- `showIcon: true`
- `actionVariant` 按状态推导：仅 `empty` 默认 `secondary`，其余状态（info / warning / error / success / loading）默认 `primary`。

## 4. 状态矩阵

| status | 默认视觉 | 颜色 | role / live | 默认 actionVariant | 其他 |
| --- | --- | --- | --- | --- | --- |
| `empty` | 空盒轮廓 | 中性 | 无 live region | `secondary` | 默认状态 |
| `info` | 信息图标 | `state.info` | `role="status"`, `aria-live="polite"` | `primary` | 信息提示 |
| `warning` | 警告图标 | `state.warning` | `role="status"`, `aria-live="polite"` | `primary` | 警告提示 |
| `error` | 警告图标 | `state.danger` | `role="alert"`, `aria-live="assertive"`, `aria-atomic="true"` | `primary` | 常用重试 |
| `success` | 勾选图标 | `state.success` | `role="status"`, `aria-live="polite"` | `primary` | 成功反馈 |
| `loading` | 旋转指示器 | `action.primary` | `role="status"`, `aria-live="polite"`, `aria-busy="true"` | `primary` | 忽略 image/icon |

## 5. 视觉与插槽优先级

视觉优先级：`#icon` 插槽 > `image` > 状态默认图标 > 隐藏（`showIcon=false`）。

- `status="loading"` 始终使用内置 spinner，忽略 `image` 和默认图标；`#icon` 仍可覆盖。
- `#action` 插槽存在时替代自动按钮。
- `default` 插槽渲染在说明与操作区之间，用于补充内容。
- 标题与说明均为可选；只渲染传入的部分。

## 6. 用法

```vue
<Result status="empty" title="暂无应用" description="安装后可在这里启动与更新。" />

<Result
  status="error"
  title="加载失败"
  description="请检查网络后重试"
  action-text="重试"
  @action="reload"
/>

<Result status="info" title="新版本可用" description="更新后即可使用新功能" />

<Result status="warning" title="配额不足" description="请清理空间后继续" />

<Result status="success" title="保存成功" />

<Result status="loading" description="正在加载" />
```

## 7. 与 AsyncContent 的组合

`AsyncContent` 的 error 分支改用 `Result status="error"`：

```vue
<Result
  status="error"
  :description="errorText || errorMessage"
  :image="errorImage"
  :action-text="errorButtonText"
  @action="reload"
/>
```

- `subComponents.empty` 改为 `subComponents.result`。
- 内部插槽改为 `#sub-component-result-action`。
- `AsyncContent` 新增可选 `errorTitle`，映射到 `Result.title`；`errorText` 继续作为 description。
- 不再用“空态组件”承载错误态。

## 8. 迁移原则

1. 新建统一 `Result` 组件包。
2. 删除旧空态与错误态组件及其 gallery、examples、tests、README、文档卡片与侧边栏。
3. 更新 `AsyncContent` 依赖与 error 分支为 `Result`；更新 `subComponents.result` 与示例。
4. 迁移 gallery / 文档示例为 `Empty / Info / Warning / Error / Success / Loading` 六种状态。
5. 更新组件库聚合依赖、文档覆盖基线、组件总览数量与规则索引。
6. 全量运行组件测试、`AsyncContent` 测试、文档构建、文档测试与规则测试。

## 9. 测试清单

- 六种 status（empty / info / warning / error / success / loading）的默认图标、颜色和文案渲染。
- `info` / `warning` / `success` / `loading` 的 `role=status`、`aria-live=polite`；`error` 的 `role=alert`、`aria-live=assertive`、`aria-atomic=true`；`empty` 无 role / live region。
- `loading` 的 `aria-busy=true`。
- 默认 `actionVariant`：仅 `empty` 为 `secondary`，其余状态为 `primary`。
- `image` / `#icon` / `showIcon=false` 的优先级。
- `action` 事件与 `#action` 插槽优先级。
- `default` 插槽渲染位置。
- `AsyncContent` 失败时使用 `Result`，`@action` 触发 reload。
- 中英文文档与 README 一致。

## 10. 不采用的方案

- **保留两个组件，只抽公共壳**：仍保留 `Empty` 的错误用法，语义问题不解决。
- **`Empty` 增加 `status`**：名称与 info/warning/error/success 等非空语义冲突，调用方会困惑。
- **`State variant`**：与 `Result` 等价但命名更泛，无法说明“结果状态”。
