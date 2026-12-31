---
name: frontend-component
description: '在新增或修改组件 API 与行为时使用。'
---

# 组件规范

## 适用

新增/修改组件库组件、在页面中封装业务组件时先读。

## 关键结论

组件 API 覆盖数据/事件/状态/样式钩子/可访问性；状态与键盘行为由组件负责；文档写清何时用与何时不用。组件默认值统一经公共配置模块读取，禁止另建全局配置通道。组件样式一律接入 token 变量，改 token 按前端样式规范同步定制表单。

## 1. 组件 API

设计或补齐组件 API、交互与示例前，先实际调研多个主流 PC 与移动端组件库（同功能可能异名），记录参考、缺口与取舍；不得只查一家或凭记忆。

一个组件的 API 不只是 props，至少覆盖：

| 维度     | 要求                                                                                     |
| -------- | ---------------------------------------------------------------------------------------- |
| 数据输入 | props 有默认值；复杂对象用类型；避免布尔爆炸                                             |
| 事件输出 | `update:modelValue`、`update:open`、`change`；参数结构稳定                               |
| 状态归属 | 明确受控 / 非受控；受控时内部不偷偷改值                                                  |
| DOM 透传 | `class`、`style`、`id`、`data-*`、`aria-*` 透传到根元素                                  |
| 样式钩子 | `variant`、`size`、`tone`；不暴露内部 class 名                                           |
| 可访问性 | 角色、键盘、焦点、必填 accessible name 由组件保证                                        |
| 主题     | 只消费 token，不判断主题名；主题覆盖走 ConfigProvider 或 CSS 变量；改 token 同步定制表单 |
| 版本演进 | 新增 prop 不破坏默认行为；废弃走 deprecation                                             |
| 响应式   | 随容器/视口自适应；不依赖固定宽度；窄屏行为明确                                          |

命名约定：

- 布尔：`disabled`、`loading`、`readOnly`、`required`、`open`。
- 尺寸：`size: 'sm' | 'md' | 'lg'`。
- 变体：`variant: 'primary' | 'secondary' | 'ghost' | 'danger'`。
- Vue 双向绑定：`modelValue` / `update:modelValue`；浮层：`open` / `update:open`。
- 不用 `isXxx` 前缀（Vue 生态统一用无前缀布尔）。
- 同类交互字段必须同名同义：确认按钮统一 `needConfirm`；新增字段先检索同类组件，禁止另造 `showActions` 等近义字段。
- 字段名描述行为与语义，不用宽泛 `showXxx` 或实现细节命名。

### 1.1 文件与目录命名

- 组件文件：`PascalCase.vue`，如 `Button.vue`、`AppCard.vue`。
- 基础组件统一项目前缀；业务组件按域 `App*`、`Market*`；不使用 `Base`、`Common` 这类空泛前缀。
- 组件复杂时用目录：

```text
components/Button/
├── Button.vue
├── Button.stories.ts
└── index.ts

tests/components/Button.test.ts
```

- 组合式函数 `useXxx.ts`；类型 `ButtonProps`、`ButtonEmits`；常量 `BUTTON_SIZES`。
- 导出：`export { default as Button } from './Button.vue'`；聚合 `index.ts` 统一 re-export。
- 类型写在组件 SFC 的普通 `<script>` 块并显式 `export`；不再使用独立 `src/*.types.ts`。
- 解析、激活态与跳转一律经公共导航工具：`href` / `isActive` / `push` / `replace` / `openExternal`；宿主未提供 Location 时组件创建默认实例（native 策略，等价 `href`），不得绕过 Location 直接调用 `router.push/replace`、`window.open`、`location.assign`。
- 一个包只导出一个可独立安装、独立文档化的 UI 组件；并列组件禁止合并（如全屏遮罩与居中加载块必须拆两个包）。父子复合组件（如 `Steps`/`Step`）可同包，但子组件仅作为父组件组成部分，不单独进侧边栏、不提供子路径导出。
- 测试统一放包根 `tests/` 并镜像被测路径（`tests/components/Button.test.ts`）；Story 与组件同目录；文档与组件同名。

### 1.2 class 与 CSS 变量命名

- 根：`ui-button`；元素：`ui-button__icon`、`ui-button__label`；修饰：`ui-button--primary`、`ui-button--sm`。
- 业务块：`block-app-card`、`block-app-card__header`、`block-app-card--selected`。
- 页面：`page-market`、`page-market__content`。
- 状态优先用原生伪类与 ARIA：`:disabled`、`:focus-visible`、`[aria-expanded="true"]`、`[data-state="loading"]`。
- 需要状态 class 时统一 `is-loading`、`is-selected`、`is-disabled`；不混用 `active` / `current` / `on`。
- 禁止：`btn`、`button1`、`red`、`left`、`mt10`、`box` 等无语义或魔法命名。
- CSS 变量：`--<component>-<property>[-<state>]`，如 `--button-bg-primary-hover`。
- 组件样式值（颜色、间距、字号、圆角、阴影、边框、动效）一律接入 `var(--*)`；无对应 token 时先在 token 包补充，不在组件内硬编码。
- 不把内部 class 暴露为公共 API；调用方通过 props / CSS 变量定制。

禁止：

- 用多个布尔组合表达变体（应使用 `variant`）。
- 事件参数在不同组件间不一致。
- 组件内部状态无法被父级控制或读取。
- 把可访问性责任推给调用方（如要求每个调用点自己写焦点陷阱）。

### 1.3 复合组件

内部直接渲染其他组件库组件时，必须提供 `subComponents`（含 props/events/slots）、`#sub-component-<key>-<slot>` 与 `subComponents` ref，并按复合组件透传规范声明；外层状态与 a11y 优先，不可被内部配置覆盖。

### 1.4 全局默认值

组件默认值统一经公共配置模块提供的默认值命名空间与组合式读取函数，禁止组件内另建全局配置通道。优先级：显式 props > 组件默认配置 > 全局配置（如 `size`）；组件内置默认值只在没有全局配置项时兜底。

## 2. 状态矩阵

每个组件按适用性覆盖：

| 状态          | 要求                                 |
| ------------- | ------------------------------------ |
| default       | 默认外观                             |
| hover         | 鼠标反馈，不位移                     |
| active        | 按下态                               |
| focus-visible | 键盘焦点可见，主题焦点 token 或中性边框/内部状态 |
| disabled      | 不可交互，保持可读                   |
| loading       | 保留原布局与文案，显示进度           |
| error         | 错误样式 + 文案 + aria-invalid       |
| selected      | 选中态，aria-selected / aria-checked |
| empty         | 空数据                               |
| read-only     | 可读不可改                           |

组件文档必须列出实际支持的状态；不支持的状态不要假装支持。

## 3. 可访问性契约

- **语义优先**：能用 `button`、`a`、`label`、`table` 就不用 `div` + role。
- **按 APG 模式实现**：dialog、menu、tabs、combobox、listbox、table/grid、tooltip、disclosure、accordion、switch。
- **焦点管理**：
  - Dialog：打开时移入、Tab 陷阱、Esc 关闭、关闭后返回触发元素。
  - Menu：关闭后返回 trigger。
  - 复合组件内部用 roving tabindex 或 activedescendant。
- **必填名称**：图标按钮、Dialog、Tablist 必须有 `aria-label` 或 `aria-labelledby`；类型上尽量必填。
- **状态用 ARIA 表达**：`aria-expanded`、`aria-selected`、`aria-checked`、`aria-invalid`、`aria-describedby`、`aria-live`。
- **媒体组件**：图片加载失败必须回退到文字或调用方插槽；无 `alt` 或语义时整块按装饰性处理（`aria-hidden`），不进入可访问树。
- **键盘**：Enter / Space / Esc / Arrow / Home / End / Tab 按 APG 约定。
- **对比度**：正文 4.5:1，大字 3:1，控件边界与焦点 3:1。
- **减少动效**：尊重 `prefers-reduced-motion`。

## 4. 组件分类与最低要求

| 类别 | 组件                                                                                      | 最低要求                                   |
| ---- | ----------------------------------------------------------------------------------------- | ------------------------------------------ |
| 基础 | Button、ButtonGroup、Icon、Link、Input、Textarea、Select、Checkbox、Radio、Switch、Slider | 全部状态、label 关联、键盘、焦点可见     |
| 反馈 | Alert、Toast、Badge、Progress、Skeleton、EmptyState、ErrorState                           | 状态语义、aria-live、可关闭、可操作        |
| 布局 | Card、Stack、Grid、Divider、Toolbar                                                       | 间距用 token、响应式、无魔法值             |
| 导航 | Tabs、Breadcrumb、Menu、Pagination、Sidebar                                               | APG 模式、当前项 aria-current、键盘        |
| 浮层 | Dialog、Drawer、Popup、Popover、Tooltip、Dropdown                                         | focus trap、Esc、遮罩、Teleport、返回焦点  |
| 数据 | Table、DataGrid、List、Tree                                                               | 语义结构、排序 aria-sort、空/载/错态、键盘 |

## 5. 表单

- 每个字段统一 anatomy：`label` → `description` → 控件 → `errorMessage`。
- `error` 时用 `aria-invalid` + `aria-describedby` 关联错误文案。
- 提交时聚焦第一个错误；错误文案说明「怎么修」。
- Enter 提交（单输入或最后一个控件）；Textarea 用 Cmd/Ctrl+Enter 提交。
- 不阻止粘贴；不预先禁用提交；允许提交后展示校验。
- 设置 `autocomplete`、`name`、`inputmode`；邮箱/代码类关闭拼写检查。
- 移动端输入字号 ≥ 16px；触屏目标 ≥ 44px。

## 6. 表格与数据网格

- 静态数据用语义 `table`；可交互网格才用 grid 模式。
- 排序、筛选、分页状态写入 URL 或明确的组件状态。
- 数字右对齐，使用 `tabular-nums`。
- 必须有空态、加载态、错误态；长内容截断并可通过 tooltip/详情查看。
- 行选择、批量操作要有明确的全选/半选状态与 `aria-checked`。

## 7. 弹窗与浮层

- 禁止系统原生弹窗；统一用应用内 Dialog / ConfirmDialog。
- Dialog：`role="dialog"`、`aria-modal="true"`、标题关联、focus trap、Esc、遮罩点击策略明确。
- 遮罩必须由独立基础组件负责，只做 opacity 淡入淡出；面板位移/缩放只能作用于面板，禁止遮罩与面板共用同一 transition。
- 浮层层级按「层级与 z-index」的四层模型，只消费 `--z-*`。
- 文档中的类型使用必须可点击：本组件类型锚点到 `#type-<TypeName>`；跨组件类型链接到对应文档页的 `#props` / `#events` / `#slots` 或 `#type-<TypeName>`。
- 浮层（下拉/菜单/提示）用 `Teleport` + `position: fixed`，避免被滚动容器裁剪。
- 关闭条件：点击外部、Esc、窗口 resize、外层滚动；菜单自身滚动不关闭。
- 打开时锁定背景滚动，关闭后恢复。

## 8. 文档

每个组件至少包含：

1. 用途与「何时不用」。
2. Anatomy（结构图或说明）。
3. Props / Events / Slots 表格，含默认值与类型。
4. 状态示例。
5. 键盘与 ARIA 说明。
6. Do / Don't。
7. 可运行代码示例。

文档站用 VitePress 承载（中英文双语，中文为唯一源）；示例必须来自真实组件，不手写假 DOM。文档生成、翻译与示例语言版本规则见组件文档与示例规范。

## 9. 测试

- 单元：渲染、props、事件、状态切换。
- 可访问性：axe-core 扫描；关键组件补键盘路径测试。
- 视觉：Playwright 截图，覆盖 light/dark × 品牌主题与关键状态。
- E2E：只覆盖跨组件的关键流程，不重复单测；每个组件仓自带 `tests/e2e` + `test:e2e`，父仓只聚合调用。

## 10. 版本与兼容

- 组件包遵循语义化版本；破坏性变更升 major。
- 废弃：先标记 deprecated + 文档说明，至少保留一个小版本。
- 变更日志写清「为什么」与迁移方式；不静默改默认行为。

## 11. 检查清单

- [ ] API 覆盖数据、事件、状态、DOM 透传、样式钩子、a11y
- [ ] 受控/非受控行为明确
- [ ] 状态矩阵按适用性齐全
- [ ] 键盘与 focus 行为符合 APG
- [ ] accessible name 必填或有明确约束
- [ ] 表单错误关联、表格排序与空态、弹窗焦点管理
- [ ] 文档含何时用/何时不用、props、状态、a11y、示例
- [ ] 组件样式全部接入 token 变量，改 token 已同步主题定制表单并跑 token 校验
- [ ] 单测、axe、视觉截图通过
- [ ] light/dark 与品牌主题下均正常，无硬编码主题判断
- [ ] 320/375/768 视口与 320/480/640/768 容器宽度无横向溢出

## 12. 响应式契约

- 组件必须在容器内自适应：父容器变窄时布局降级，不出现横向溢出。
- 布局组件优先用容器查询（`@container`），页面级编排用媒体查询；禁止 JS 监听 resize 改布局。
- 容器查询只用于独立布局块，并使用命名容器；浮层内部、Sticky、Splitter 滚动区、Tabs 滚动容器、Carousel、Table 内部单元格改用 wrapper 或视口/锚点测量。
- 组件不使用固定像素宽度作为默认行为；宽度类约束用 `min(100%, token)`；尺寸/间距/字号来自 token，响应式由 CSS 承担。
- 布局 token 用 px，字号 token 用 rem（`--font-unit`）；禁止在触屏把布局单位 token 改为 rem 做整体布局缩放；`clamp()` 只用于页面级间距与展示型字号。
- 窄屏行为按前端样式规范的矩阵实现：Dialog/Drawer 全屏或底部抽屉，Table 横滚或卡片，Toolbar 换行/溢出菜单，Sidebar 折叠，Tabs 横滚，Form 单列。
- 每个组件在测试中至少覆盖 320/480/640/768 容器宽度；页面级覆盖 320/375/390/768/1024/1440 视口。
- 断言 `scrollWidth <= innerWidth`；独立控件 ≥44×44、行内链接 ≥24×24，输入字号 ≥16px（`max(16px, 1rem)`）。
- 根字号 16/20/24 与 200% 缩放、400% reflow 下无裁剪/重叠；系统字号接入由应用壳负责（`text-scale`/Dynamic Type/WebView）。

## 13. Lint 强制清单

以下条款由共享 lint 配置直接拒绝，提交即失败；新增条目必须同步本清单：

| 条款                                          | 规则                                                                                        |
| --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| 组件名必须多词、模板内 PascalCase             | `vue/multi-word-component-names`、`vue/component-name-in-template-casing`                   |
| 组件文件 PascalCase                           | `unicorn/filename-case`（`*.vue` 作用域）                                                   |
| SFC 块顺序、`defineEmits` 等宏顺序            | `vue/block-order`、`vue/define-macros-order`                                                |
| 显式声明 emits                                | `vue/require-explicit-emits`                                                                |
| emits 校验器必须有显式返回值                  | `vue/return-in-emits-validator`                                                             |
| 不在子级修改 props、模板不渲染 HTML           | `vue/no-mutating-props`、`vue/no-v-html`                                                    |
| computed 内不许异步、模板变量不遮蔽外层       | `vue/no-async-in-computed-properties`、`vue/no-template-shadow`                             |
| UI 组件域纯展示：禁止引入平台运行时或直接请求 | `no-restricted-imports`、`no-restricted-globals`（UI 包接入共享 UI lint 配置）              |
| 函数复杂度/长度/参数阈值                      | 见函数拆分规范                                                                              |
| 页面 `min-width` 断点白名单（640/768/1024/1280/1536） | Stylelint `media-feature-name-value-allowed-list`                                     |
| 容器查询断点白名单（320/480/640/768）与命名   | Stylelint 容器查询约束规则                                                                  |

不强制、靠评审把关的条款：目录结构（`Button/` + `index.ts`）、状态矩阵完整度、a11y 细节、文档与测试完备性。
