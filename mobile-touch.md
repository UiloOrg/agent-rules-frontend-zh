---
name: frontend-mobile-touch
description: '在实现或评审移动端/触屏交互、响应式布局、浮层与数据展示组件时使用。'
---

# 移动端与触屏交互

## 适用

改组件响应式、触屏热区、移动浮层、表格/树/选择器、移动导航或 E2E 移动审计时先读。

## 关键结论

先用输入能力与可用宽度判定，再按组件结构决定是否换交互表面；不是所有组件都需要移动专属方案。触屏目标 ≥44×44，输入字号 ≥16px，hover 门控（新增/修改必须门控，存量逐步补齐），移动浮层必须处理安全区、动态视口与焦点返回。

## 1. 判定顺序

1. **输入能力**：当前 `coarsePointer` 与触屏 token 均按主指针 `(pointer: coarse)` 判定（不读 `any-pointer` / 最后输入类型，不承诺覆盖触屏笔记本等混合输入）；hover 用 `hover: hover`/`any-hover: hover`，不要用 UA 或仅用屏幕宽度推断。
2. **可用宽度**：组件用 CSS 容器查询（320 / 480 / 640 / 768）；页面用 640 / 768 / 1024 / 1280 / 1536 断点；组件/粗指针窄屏允许 `(pointer: coarse) and (width < 640px)` 等 range/max-width 写法，页面 `min-width` 白名单由 Stylelint 约束。
3. **阅读任务**：记录浏览用卡片，列间比较用横滚 + 固定首列。
4. **结构变化**：只有交互表面、导航结构或信息架构必须改变时，才做移动专属方案。

- 结构模式可由输入模式判定工具决定：触屏交互表面（Select/TreeSelect/ColorPicker 底部面板、紧凑分页）用 `coarsePointer`；`compactTouch`（粗指针 + 窄视口）只用于手机专属布局（Splitter 纵向、AppShell 覆盖、Descriptions 单列）。像素级布局仍由 CSS 承担，禁止监听 resize 改布局。
- 文档预览与无头测试必须支持 `html[data-touch]`；`data-mobile="off"` 关闭 token 规格提升与 JS 移动判定，不自动关闭组件媒体规则，预览层/组件媒体规则需保持同步。
- 浮层结构变化统一复用底部抽屉或通用 Popup，不各写一套。
- 纯移动端 DOM（底部面板、columns 双栏、移动工具栏）加 `data-mobile-only`，PC 不展示、不参与布局（允许 DOM 存在，由 CSS 隐藏）。

## 2. 触屏基线

- 独立控件最小 44×44；行内链接按 WCAG 24×24 + 间距例外；宽高都要满足，不能只量高度。
- 输入类触屏字号 ≥16px（`max(16px, 1rem)`），避免 iOS Safari 聚焦放大；字号用 rem 跟随用户字体设置。
- 布局 token 用 px，不随根字号；字号 token 用 rem；禁止在触屏把布局单位 token 改为 rem 做整体布局缩放。
- 系统字号由应用壳接入：`<meta name="text-scale">`、iOS `-apple-system-body`、WebView `setTextZoom`；组件库不写死根字号。
- 新增/修改组件的 hover 样式必须放在 `@media (hover: hover) and (pointer: fine)` 内；存量逐步补齐（如 `Button` 等为已知例外）。
- 底部操作接 `--safe-area-bottom`，顶部固定层接 `--safe-area-top`；全屏层用 `dvh`/`svh`。
- 浮层必须有 `max-height` + 内部滚动；移动浮层需有明确高度上限并配边界测试（当前 `Popup` 底部面板上限 `90dvh`，日期/时间选择器等按各自测试约束，统一时同步规则与测试）；打开浮层不强制聚焦首项，键盘打开才聚焦。
- 动态视口与软键盘用 `visualViewport` 处理；锚点定位同时观察容器尺寸。
- 触屏拖动用 Pointer Events + `setPointerCapture`；轨道/画布按需 `touch-action: none`。

## 3. 组件分级

### 3.1 需要移动专属方案

`ButtonGroup`、`AppShell`、`Splitter`、`Sticky`、`Tabs`、`Select`、`InputNumber`、`Rate`、`Slider`、`ColorPicker`、`Toast`、`Menu`、`Pagination`、`Segmented`、`Skeleton`、`Dropdown`、`Popover`、`Popup`、`Descriptions`、`Table`、`Timeline`、`Tree`、`TreeSelect`。

- 浮层类：`Popup` 内部居中弹窗在窄屏粗指针（`(pointer: coarse) and (width < 640px)`）下自动转底部面板（宽度占满、顶部圆角、安全区与高度上限）；其余紧凑触屏改底部面板或加最大高度内部滚动；多选使用草稿值 + 取消/完成。
- 表单复杂控件：步进器、星级、滑块、取色器必须提供 44px 热区与触屏手势。
- 布局/导航：侧栏转抽屉，分割器转纵向，横向菜单转溢出菜单，分页/分段响应式收敛。
- 数据展示：表格卡片/横滚 + 排序入口；树深缩进转 drill；descriptions 单列重置 span；timeline alternate 折叠。

### 3.2 只需触屏尺寸与 hover 隔离

`Button`、`Link`、`Tag`、`Card`、`Collapse`、`Alert`、`Result`、`Breadcrumb`、`Steps`、`Dialog`、`Drawer`、`Popconfirm`、`ImageViewer`、`Carousel`、`List`、`Input`、`Textarea`、`RadioGroup`、`Upload`。

- 不改变 DOM 结构与交互模型，只补 44px 热区、输入字号、hover 门控与安全区细节。

### 3.3 无需移动专属方案

`Avatar`、`Badge`、`Icon`、`Typography`、`AspectRatio`、`Divider`、`Grid`、`Stack`、`Toolbar`、`Form`、`FormField`、`Label`、`Checkbox`、`CheckboxGroup`、`Radio`、`Switch`、`AsyncContent`、`LoadingBlock`、`LoadingOverlay`、`Progress`、`Spinner`、`Countdown`、`Image`、`Statistic`、`Tooltip`。

- 仍需统一触屏判定与 hover 门控；`Form`/`FormField` 的 left/inline 由调用方在窄屏切换。

## 4. 关键组件规则

### 4.1 Select / Picker / Dropdown / Popover

- 桌面保留锚定浮层；基础 `Dropdown` / `Popover` 仍为锚定浮层；选择类组件（`Select` / `TreeSelect` / `Cascader` / `DatePicker` / `TimePicker` / `DateTimePicker` / `ColorPicker` 等）经 `useMobileDrawer` 统一使用移动抽屉（`DrawerMobile`），不再各写 `Drawer` props 或 `dock`。
- 选择类组件统一接入移动抽屉封装逻辑，并暴露 `mobileMode: 'auto' | 'popover' | 'sheet'`；`auto` 按 `coarsePointer`（主指针 `pointer: coarse`，混合输入设备当前不覆盖）切换。统一默认值来自选择器的公共默认配置（`mobileMode`），组件显式值优先。
- 移动抽屉固定底部，默认高度随内容（`size: 'auto'`）；长列表由面板自身 `max-height` 与滚动控制，移动浮层需有明确高度上限并配边界测试。
- 抽屉默认尺寸、关闭、内边距只由 `MobileDrawer` 提供，组件不得覆盖；外部通过移动抽屉的组件默认配置统一调整，基础抽屉默认配置不得影响移动抽屉。
- 搜索框放面板内并吸顶；多选有确认时用草稿 + 底部“取消/完成”，点选即提交时保持展开并保留取消；单选点选即提交并关闭。
- 底部操作统一用 `DrawerActions`，只传文案、确认显隐与禁用；禁止各组件自写 footer 按钮或内部区样式；需要替换操作区时用 `footer` 插槽（当前仅 `TreeSelect` 提供，统一前按组件文档为准）。
- 长菜单必须有 `max-height` + 内部滚动；`trigger="hover"` 在触屏自动降级 click。
- 触发器、标签删除、清除按钮均需 44px 热区；触屏触发器用 16px 字号、紧凑标签（伪元素扩热区），打开面板时不抢占键盘。移动选择面板必须锁定页面滚动，并在底部提供浅灰色“取消”操作（由 `DrawerActions` 统一实现）。
- 输入联想类（`AutoComplete` / `Mentions`）不套用选择器抽屉：保持单一输入框，候选列表贴输入框下方全宽内联展示，输入即过滤、点选即回填收起；不搬输入框、不加“只读再启用”步骤。`mobileMode` 用 `auto | popover | inline`，`sheet` 兼容映射为 `inline`。

### 4.2 Table

- 先判任务：记录浏览用卡片，列间比较用横滚 + 固定首列。
- 卡片模式不依赖 `display:block` 改表格语义；保留 table 结构或显式 ARIA role，表头不得直接 `display:none` 丢失关联。
- 卡片模式必须有排序入口；列提供 `mobileRole`（title/meta/hidden）与优先级。
- 用容器查询决定卡片/横滚；页面不得横向滚动。

### 4.3 Tree / TreeSelect

- 触屏树行高 48、文字 16px，箭头与复选框 44；缩进 clamp，长标签截断或换行。TreeSelect 可用 columns 双栏：左栏 1/3 分类、右栏 2/3 选项，独立滚动，右栏行高 48、选中图标在右侧。
- 深度 >3 的树在紧凑触屏优先 drill（面包屑 + 返回 + 当前层级）；drill 可由外层选择器实现，树用 `depthOffset` 保持 ARIA 层级。
- TreeSelect 组合 `PickerTrigger` + `Tree` + 桌面 `Popover` / 触屏 `MobileDrawer`；不 fork `Select`/`Tree`。
- 勾选策略统一作用于返回值与标签展示：`all` / `parent` / `child`；`checkStrictly` 忽略策略。

### 4.4 AppShell / Splitter / Tabs / Menu

- AppShell 窄屏侧栏转抽屉；Header/Footer 接安全区；折叠按钮 44px。
- Splitter 窄屏自动纵向；分割条用 44px 伪元素；限制最小面板，不允许拖到 0。
- Tabs 横向滚动加 scroll-snap 与边缘提示；card 模式不得 `overflow:visible` 溢出。
- 横向 Menu 窄屏转溢出菜单/抽屉；item 44px。

## 5. 测试

- 文档站与演练场的响应式预览必须给预览 iframe 根同步触屏标记；否则输入模式判定会回落为桌面，移动面板失效。
- 移动 E2E：`390×844`、`hasTouch`、`deviceScaleFactor:2`；桌面 `1440×900`；布局组件补 `768×1024` 平板与 `320` 窄屏。
- 根字号 16/20/24、浏览器 200% 缩放、400% reflow 下断言无裁剪/重叠/内容丢失；不要用 `deviceScaleFactor` 代替文字缩放。
- 断言：无横向溢出、触屏目标 44×44（独立控件）/24×24（行内）、输入字号 ≥16px、浮层贴底/宽度占满/明确高度上限（当前 `Popup` 底部面板上限 `90dvh`，日期/时间选择器等按各自测试约束，统一时同步规则与测试）、安全区、焦点返回。
- 表格额外断言排序入口、卡片语义、容器宽度切换；树额外断言 drill 返回与深树无溢出。
- 截图按测试环境纪律：入口 → 过程 → 结果，浅色/深色，一图一要点。
- 审计选择器必须匹配真实 DOM 的实际 class，不按猜测或旧命名。

## 5.1 视口与缩放边界

- 移动端页面配置 viewport 禁止用户手动缩放（`user-scalable=no`、`maximum-scale=1`），设置 `-webkit-text-size-adjust: 100%` 与 `format-detection: telephone=no`，触控交互使用 `touch-action: manipulation`，避免 iOS 聚焦自动放大与文本自适应膨胀。
- 上述禁止的是聚焦自动放大、用户手动缩放与文本自动膨胀；不禁止用户系统字号和项目显式根字号适配（`text-scale`、`-apple-system-body`、根字号 16/20/24、`rem` 跟随用户字体设置），两者测试口径分别保留，不得因禁用缩放移除系统字号支持。
- 移动端溢出与输入态必须在 WebKit/Safari 真实复现并验证，不只在桌面 Chromium 断言。

## 6. 验收

- [ ] 结构模式由输入模式判定工具确定，CSS 布局由容器查询/断点承担。
- [ ] 触屏标记可触发移动布局，`data-mobile="off"` 可关闭 token 规格提升与 JS 移动判定，预览层与组件媒体规则保持同步。
- [ ] 独立控件 44×44、行内 24×24、输入字号 ≥16px，hover 已门控。
- [ ] 字号 rem 跟随系统/浏览器字号，布局 px 不随根字号；根字号 20/24 与 200%/400% 已测。
- [ ] 移动浮层有最大高度、内部滚动、安全区与焦点返回。
- [ ] A 类组件有专项 E2E；B 类通过热区审计；C 类确认无结构性问题。
- [ ] lint、类型检查、相关测试与规则检查通过。
