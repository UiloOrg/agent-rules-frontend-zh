---
name: frontend-subcomponent-passthrough
description: "在设计复合组件与内部插槽透传时使用。"
---

# 复合组件内部能力透传规范

## 适用

组件库中内部渲染其他组件库组件的复合组件；新增或改造复合组件前先读。

## 关键结论

统一使用 `subComponents`、`#sub-component-<key>-<slot>` 与 `subComponents` ref；外层状态与可访问性优先，内部能力只做增量透传。

## 1. 目标

复合组件（如 `Select` 内部渲染 `Dropdown`）需要同时满足：

1. 外层组件保持稳定、语义化的公共 API。
2. 调用方可以拿到内部组件的 ref，并配置内部组件的 props / events / slots。
3. 内部实现升级时不破坏外层 API，也不把内部私有状态泄露成公共契约。

非目标：

- 不把内部组件替换成任意组件。
- 不为列表/重复实例提供单一 `subComponents`；重复实例用作用域插槽。
- 不通过 `$attrs` 把外层属性无差别灌入内部组件。
- 不暴露内部响应式状态或私有方法。

## 2. 适用范围

“复合组件”指组件直接渲染另一个组件库 UI 组件的组件。常见形态：

| 场景 | 直接内部组件 | 说明 |
| --- | --- | --- |
| 选择器 | `Dropdown` / `MobileDrawer` | 传入 props/events/slots 与 ref |
| 树选择 | `Popover` / `MobileDrawer` / `Tree` / `Tag` | 重复标签实例只转发 props/events |
| 弹窗 | `Popup` | 透传内部配置与 ref |
| 异步内容 | `Result` / `LoadingBlock` / `LoadingOverlay` | 错误结果通过统一结果组件呈现（当前无 empty 态） |
| 抽屉/轻提示 | `Popup` | 透传内部配置与 ref |
| 移动抽屉 | `Drawer` | 移动 preset，透传 `subComponents` |
| 加载遮罩 | `Spinner` | 透传内部配置与 ref |
| 输入装饰图标 | `Icon` | 不适用：多实例装饰图标 |
| 图片查看器 | `Carousel` | 透传内部配置与 ref |
| 标签页 | `Sticky` | 透传内部配置与 ref |
| 表格/树/复选组 | 重复的 `Checkbox` 或 `Icon` | 不适用：每行/每节点/每项/每菜单项为重复实例 |

判定原则：内部只渲染一个可配置子组件时适用单实例透传；内部渲染多行/多项/多节点时用项级作用域插槽，不适用 `subComponents`。

## 3. 统一 API：`subComponents`

一个 `subComponents` 对象承载全部直接内部组件配置：

```ts
export interface SelectDropdownPart {
  props?: Partial<DropdownProps>;
  events?: EventHandlers<DropdownEmits>;
  slots?: {
    item?: DropdownSlots['item'];
  };
}

export interface SubComponents {
  dropdown?: SelectDropdownPart;
}
```

```vue
<Select
  :sub-components="{
    dropdown: {
      props: { panelClass: 'app-menu' },
      events: { 'update:open': onOpen },
      slots: { item: itemSlot },
    },
  }"
/>
```

规则：

- key 使用内部组件在清单中的 camelCase 名称，如 `dropdown`、`popup`、`loadingBlock`。
- 只允许配置直接内部组件；嵌套组件由直接内部组件自己的 `subComponents` 继续透传。
- 不传时行为与当前版本完全一致。
- 移除 `innerProps` / `innerEvents`，不再保留两套入口。

### 3.1 属性 slots

模板插槽与属性函数同时支持：

```vue
<AsyncContent>
  <template #sub-component-result-action>
    <Button>重试</Button>
  </template>
</AsyncContent>
```

```tsx
const resultAction: ResultSlots['action'] = () => <Button>重试</Button>;

<AsyncContent
  :sub-components="{ result: { slots: { action: resultAction } } }"
/>
```

规则：

- 插槽名 = `sub-component-` + camelCase key 转 kebab-case + `-` + 内部插槽名。
- 作用域参数原样透传，不重命名、不裁剪。
- 优先级：**外层语义插槽 > `#sub-component-*` 模板插槽 > `subComponents.<key>.slots` 函数 > 内部默认内容**。
- 同一个内部插槽同时存在外层语义插槽时，外层语义插槽负责外层结构；内部插槽只覆盖内部组件自己的插槽。
- 被外层组件用于核心结构的内部插槽（如选择器的 dropdown `default`/`content`）不转发，由外层模板独占。

### 3.2 ref

```ts
export interface SelectExpose {
  root: HTMLElement | null;
  subComponents: {
    dropdown: DropdownExpose | null;
  };
  focus: () => void;
  open: () => void;
  close: () => void;
}
```

```vue
<script setup lang="ts">
import { Select, type SelectExpose } from '<component-package>';
import { ref } from 'vue';

const select = ref<SelectExpose | null>(null);
</script>

<template>
  <Select ref="select" />
  <button @click="select?.focus()">聚焦</button>
  <button @click="select?.subComponents.dropdown?.toggle()">切换面板</button>
</template>
```

规则：

- `root`：外层根 DOM。
- `subComponents`：key 与配置一致，值为内部组件暴露的实例；条件渲染/Teleport 未挂载时可为 `null`。
- 常用操作提供外层语义方法（`focus`、`blur`、`open`、`close`、`clear`、`validate` 等），内部实例作为逃生舱。
- 内部组件需要补 `defineExpose`；不把内部组件所有方法直接平铺到外层。
- 不暴露内部响应式状态、`$` 私有字段或可写 ref。

## 4. 合并与优先级

### 4.1 props

优先级从低到高：

1. 内部组件默认值。
2. `subComponents.<key>.props`。
3. 外层组件显式/计算得到的值。

含义：

- 外层已经在自有值里给出的属性（如 `open`、`matchWidth`、`contentRole`）天然覆盖内部配置。
- 外层没有接管、但内部组件支持的 prop（如 `panelClass`、`placement`）由内部配置补足。
- 要改外层已接管的属性，用它在外层的同名 prop；外层必须把这些属性显式写进自有值，不依赖任何“保护项清单”兜底。

### 4.2 events

- 内部组件自己的处理器先执行，`subComponents.<key>.events` 的处理器随后执行；两者都会执行，不提供取消。
- 外层组件已重新发出的事件不会因为内部事件配置而消失。
- 需要依赖外层状态更新的逻辑，用外层事件；需要观察内部原始事件，用内部事件。

### 4.3 slots

- `#sub-component-*` 存在时优先于内部默认内容。
- 不存在时使用 `subComponents.<key>.slots` 函数。
- 都不存在时保持内部组件原有插槽行为。
- 不把外层 `default` 自动转发给内部 `default`，避免双重渲染。

## 5. 合并实现

- 统一使用公共合并工具处理 props / events，不维护 `internals.ts` 之类的清单文件。
- props：`mergeSubProps(subComponents.<key>.props, own)`；`own` 必须写出外层接管的全部属性（受控状态、结构属性、a11y 属性）。
- events：`mergeSubEvents(subComponents.<key>.events, own)`；组件自身处理器在前，调用方处理器随后。
- 内部组件名与可透传范围只作文档口径，写进 `meta.ts` / TSDoc，不再单独落成清单文件。

## 6. 类型与实现

- 合并实现来自公共工具包（`EventHandlers`、`mergeSubProps`、`mergeSubEvents`），组件包内不再复制一份。
- 外层接管的属性必须显式写入自有值；不引入保护项清单，避免出现第二份需要同步的真相。
- 组件类型导出 `SubComponents`、各 Part 类型与 `Expose`，由包入口汇总。

## 7. 文档生成

- 组件文档新增「内部组件」区块：内部名称、ref key、可配置 props/events/slots。
- `Expose` 类型新增「实例方法」区块。
- README 同步；中英文都从 TSDoc/meta 生成。
- 复杂类型（如 `DropdownItem`、`OverlayTarget`）继续用类型表组件展开。

## 8. 测试

每个复合组件至少覆盖：

1. `subComponents.<key>.props` 生效。
2. 同一属性外层自有值优先于内部配置，外层未接管时内部配置补足。
3. `subComponents.<key>.events` 与内部/外层事件都触发，顺序稳定。
4. `#sub-component-*` 模板插槽渲染，作用域参数正确。
5. `subComponents.<key>.slots` 函数可渲染，且模板插槽优先。
6. `ref` 的 `root`、`subComponents`、外层方法可用。
7. 内部组件条件卸载时 `subComponents.*` 为 `null` 且不报错。
8. 类型检查、文档生成、SSR 构建通过。

## 9. 迁移顺序

1. 补内部基础组件的 `defineExpose`：`Dropdown`、`Popup`、`Spinner`、`Icon`、`Link`、`Result`、`LoadingBlock`、`LoadingOverlay`。
2. 合并实现统一从公共工具包导入；组件内不保留清单文件，覆盖关系由合并优先级保证。
3. 先试点 `Select`、`Dialog`、`AsyncContent`。
4. 再覆盖 `Drawer` / `Toast`、`LoadingOverlay`、`ImageViewer`；`RouterLink` 并入 `Link`；输入类装饰图标为多实例装饰元素，不适用单实例透传。
5. 补文档、检查脚本与测试，统一发布 minor 版本。

## 10. 边界

- **重复实例不支持**：内部渲染多行/多项时用项级作用域插槽。
- **嵌套只在直接层**：`AsyncContent` 透传 `loadingOverlay`，`loadingOverlay` 自己的 `spinner` 由它继续按本规范透传。
- **条件挂载**：Teleport / `v-if` 下的内部 ref 可能为 `null`，调用方必须可选链。
- **不替换组件**：不提供 `as` / `component` 替换内部实现。
- **事件顺序**：内部状态处理器先于用户处理器；不提供阻止内部状态更新的能力。
- **不转发 `$attrs`**：外层 `class` / `style` / `aria-*` 留在外层根节点。

## 11. 验收清单

- [ ] `subComponents` 的 key 与内部组件一一对应，内部名称已写入 `meta.ts` / TSDoc。
- [ ] 内部基础组件已有稳定 `defineExpose`。
- [ ] 外层接管的受控状态、结构、a11y 属性已显式写入自有值。
- [ ] `#sub-component-*` 插槽与属性 slots 函数都可用，模板优先。
- [ ] `ref` 的 `root`、`subComponents` 与语义方法可用。
- [ ] 内部组件卸载时 ref 为 `null`，无运行时报错。
- [ ] props / events / slots / ref 测试齐全。
- [ ] 文档与 README 有「内部组件」与「实例方法」区块。
- [ ] 复合组件检查与规则检查通过。
- [ ] lint、类型检查、测试、文档生成通过。
