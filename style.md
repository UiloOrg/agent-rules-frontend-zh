---
name: frontend-style
description: '在写前端样式、组件或 UI 状态时使用。'
---

# 前端样式规范

## 适用

修改桌面应用、管理后台或任何前端界面的样式时先读。

## 关键结论

只用 design tokens；优先复用组件库；状态、空态、加载、错误、深色、窄屏必须齐全；UI 改动必须截图。
每次改 token 必须同步文档、schema 与主题定制表单，并运行 token 校验。

## 1. 设计原则

1. **清晰优先**：一屏只有一个主操作，层级靠字号、字重、留白区分，不靠堆颜色。
2. **克制**：颜色、字号、间距、圆角、阴影只用 token 里的有限集合，不临时发明。
3. **一致**：同类操作复用同一组件与同一状态表达；文案、图标、间距统一。
4. **可访问**：正文对比度 ≥ 4.5:1，大字与非文本控件 ≥ 3:1；键盘可达、焦点可见。
5. **深浅色同源**：通过语义 token 映射，不写两套组件样式。

### 1.1 风格定位

视觉基线是 **Quiet Desktop（安静桌面）**：中性表面、紧凑密度、清晰边界、键盘优先、单一强调色。

| 维度 | 定义                                               |
| ---- | -------------------------------------------------- |
| 气质 | 安静、克制、可信；信息优先，装饰退后               |
| 表面 | 中性灰阶（neutral）；层级用亮度差与 1px 边框表达   |
| 强调 | 只用一个品牌强调色（默认紫罗兰 Linear #5E6AD2）；状态色只在表达状态时出现 |
| 密度 | 桌面紧凑：正文 13px、控件 30/34/38、行高 36/40     |
| 形状 | 圆角 4/6/8/10/14/full；控件不做胶囊（tag/avatar 与按钮 circle/round 除外） |
| 阴影 | 仅浮层使用；静态表面靠边框与表面色                 |
| 动效 | 150–250ms，只动 `transform` / `opacity`            |

主流依据：语义 token 与 CSS 变量对齐现代 headless 组件库实践；密度与 13px 正文参考紧凑桌面工具；边框优先与数据密度参考 GitHub Primer；表单/表格规范参考 Ant Design；颜色用 OKLCH。

不采用：大圆角与宽松间距（可保留为未来 style preset，不作为默认）；Material 的强品牌色块；Fluent 的重层次阴影；任何玻璃拟态、渐变主视觉、拟物与重阴影。

## 2. Token 三层

| 层        | 用途                       | 示例                                                   |
| --------- | -------------------------- | ------------------------------------------------------ |
| Primitive | 原始值，不直接用于组件     | `--color-neutral-900`、`--space-4`                     |
| Semantic  | UI 角色，组件默认使用      | `--color-text-primary`、`--color-bg-surface`           |
| Component | 组件级覆盖，重复出现才新增 | `--button-bg-primary`                                  |

- 组件只消费 semantic / component token，禁止直接用 primitive。
- 采用 DTCG 思路（`$value` / `$type` / `$description`）；CSS 变量使用统一项目前缀。
- Primitive 使用 **OKLCH**（感知均匀，便于派生与对比度计算）；语义层只引用 primitive，不直接写色值。
- 中性色统一用 `neutral`，不再使用 slate/zinc 混搭；强调色只有一个品牌色。
- Component token 只在同一覆盖重复出现于 ≥3 个页面或 ≥2 个组件时新增。
- 禁止硬编码颜色、字号、间距、圆角、阴影；`0`、`1px` 边框、`100%`、`auto`、`inherit` 例外。
- 新增 token 必须说明用途、覆盖场景，并同时补 light/dark 映射。
- **每个 token 必须有说明**：在 token 源文件声明上一行写一行中文说明（用途 + 覆盖场景）；生成器缺说明即失败，并据注释生成 token schema 的 `description` 与 token 文档一览表。
- **引用前必须确认存在**：未知 token 必须先读 token 源文件；本会话已确认过的已知 token 可直接复用；禁止凭记忆或命名习惯臆造。组件局部变量必须在同一文件声明或登记到 token 检查白名单。token 引用校验扫描 `var(--uilo-*)` 引用，未定义即失败；非 `--uilo-*` 前缀的局部变量不在校验范围，组件局部变量仍须用 `--uilo-*` 前缀。
- **统一逐项定制**：应用级调整通过配置实例的 `tokens` 或 Provider 的 `config.tokens`；临时成对覆盖用带 parent 的配置实例并在结束时 `dispose()`；禁止在业务代码里散落 `document.documentElement.style.setProperty('--*')`。
- **每次改 token 必须同步文档与定制表单**：token 生成器产出 token 文档、schema、名称与元数据模块；表单直接消费元数据，新增 token 只改源文件（必要时改生成器配置与联动关系）；删除/改名由生成器校验兜底。
- **同步完成判定**：生成物已更新、定制表单可见变更、token 校验通过；只改 token 源文件未重新生成视为未完成。

### 2.1 class 与选择器命名

- 统一 BEM：
  - 块：`ui-button`、`block-app-card`、`page-market`
  - 元素：`ui-button__icon`
  - 修饰：`ui-button--primary`
- 语义前缀：基础组件 `ui-`，业务块 `block-`，页面 `page-`。
- 状态：优先伪类/ARIA；需要 class 时统一 `is-loading`、`is-selected`、`is-disabled`。
- 选择器最多 2 层；禁止标签选择器、ID 选择器、`!important`。
- 组件用 `<style scoped>`；`:deep()` 仅用于覆盖第三方组件，且需注释原因。
- 全局样式只放 token、reset、utilities；不写业务选择器。
- 禁止用位置/颜色/尺寸命名：`left`、`red`、`mt10`、`w200`。

## 3. 间距与布局

- 基准 4px，只允许：4、8、12、16、24、32、40、48、64。
- 密度（桌面紧凑）：控件高 30 / 34 / 38，行高 36 / 40；触屏场景用 44。
- 常用：卡片内边距 16/24；表单字段间距 16；行内元素间距 8/12；区块间距 32/48。
- 布局用 flex/grid + `gap`，不用 margin 拼间距。
- 8pt 网格对齐；容器最大宽 1200/1440；侧栏 300、折叠 64；内容区 padding 24/32。
- 触屏点击区 ≥ 44×44；桌面最小 32×32。

## 4. 排版

- 字体栈：`var(--font-sans)`（`system-ui`、`PingFang SC`、`Microsoft YaHei`）。
- 主流组件库多用 Geist / Inter；优先跨平台、中文覆盖与离线可用时选系统栈。需要品牌字体时自托管可变字体，不用 Google Fonts。
- 代码、版本号、数值列用 `var(--font-mono)`。
- 字号：12、13、14、16、18、20、24、32；行高 1 / 1.35 / 1.4 / 1.45 / 1.5 / 1.6。
- 字重：400 正文、500 标签、600 标题；不使用 700 以上。
- 角色：
  - Display 32/40
  - H1 24/32
  - H2 20/28
  - H3 16/24
  - Body 13/19（紧凑桌面）；Comfortable 14/20
  - Caption 12/18
- 中文不设负 letter-spacing；英文标题可用 `-0.01em`。
- 正文每行 60–80 字符；长文本容器设最大宽度。

## 5. 颜色

- 语义角色：
  - 文本：`text-primary`、`text-secondary`、`text-muted`、`text-inverse`
  - 背景：`bg-canvas`、`bg-surface`、`bg-raised`、`bg-subtle`、`bg-accent`、`bg-overlay`
  - 边框：`border-default`、`border-subtle`、`border-strong`、`border-input`
  - 操作：`action-primary`、`action-primary-hover`、`action-primary-pressed`、`action-primary-fg`、`action-subtle`、`action-subtle-fg`
  - 状态：`state-success`、`state-warning`、`state-danger`、`state-info` 及对应 `-bg` / `-fg`
- 颜色用 OKLCH primitive；中性色统一 neutral；只有一个品牌强调色。
- 不用纯黑/纯白做大面积背景；用 near-black / near-white。
- 状态不能只靠颜色表达，必须同时有图标或文案。
- 深色模式通过 `[data-theme="dark"]` 重映射同名 token，不改组件结构；深色用更亮的表面表达层级，强调色提亮并适度去饱和。

### 5.1 主题定制

- 三个层级：
  1. **系统主题**：`light` / `dark` / `system`，通过 `data-theme` 切换。
  2. **品牌主题**：`data-brand`，只覆盖 semantic token，不改 primitive，不写组件选择器。
  3. **组件级覆盖**：容器级 CSS 变量覆盖，仅限局部场景；重复出现再考虑组件 token。
- 主题包：
  - 一期用 CSS 文件：`[data-brand="xxx"] { --color-action-primary: ... }`。
  - 后续可引入 DTCG JSON + 样式字典生成 CSS 变量；不直接手写多套组件样式。
- 覆盖优先级：组件 token > 品牌 semantic 覆盖 > 默认 semantic > primitive。
- 统一入口：配置实例接收 `locale`、`theme`、`brand`、`tokens`，Provider 只创建子树作用域；组件不读取全局主题状态。
- 运行时 API：`useConfig()` 返回当前实例，提供 `value`、`set`、`reset`；主题与品牌通过 `set({ theme })` / `set({ brand })` 修改。
- 持久化：`themePreference: 'light' | 'dark' | 'system'` 存本地；`system` 跟随 `prefers-color-scheme`。
- 防闪烁：应用启动前先设置 `data-theme`；桌面壳在主进程注入，Web 用内联脚本，避免首屏闪白/闪黑。
- 约束：
  - 组件内禁止判断主题名（如 `if (theme === 'dark')`），只消费 token。
  - 品牌主题只覆盖 semantic token，不改 primitive。
  - 主题切换不得引发布局位移。
  - 每个主题与品牌组合下，对比度都必须达标。
- 品牌色与下游色关系：
  - 品牌色是源，下游只有操作色（`action-*`）；信息色（`state-info` 所在的 blue 色阶）属于状态语义，默认独立。
  - 操作色：浅色主操作取 `brand-700`，悬停 / 按下取 `brand-800` / `brand-900`，深色取 `brand-400` / `300` / `200`，焦点环取主题焦点 token（默认映射 `brand-600` / `400`，浅色 / 深色均满足 3:1 非文本对比度）；默认单向（品牌 → 操作色），可独立覆盖且优先级高于品牌派生。
  - 信息色：默认独立（`brandInfo: none`），固定蓝色语义，不随品牌色变化；产品明确要求跟随时才改为 `down`，并保持色相与品牌至少相差 10°。
  - 成功 / 警告 / 危险状态色不跟随品牌。
  - 主操作前景与背景对比度必须 ≥ 4.5:1；`action-subtle-fg` 专用于 `action-subtle` 浅底上的品牌文字，禁止用 `action-primary` 直接配 `action-subtle`。
- 主题定制表单关系：
  - 联动关系由项目配置文件中的 `relations` 决定，不向最终用户开放配置。
  - `colorScale` / `sizeScale` 控制同色阶、同尺寸档位是否联动；`brandAction` 控制品牌 → 操作色（默认 `down`），`brandInfo` 控制品牌 → 信息色（默认 `none`）。
  - 编辑品牌后，表单以有效值显示下游操作色；下游已有显式覆盖时，先展示联动建议，确认后再清除或更新覆盖。
- 验证：主题 × 品牌组合截图；切换无闪烁、无位移；`prefers-reduced-motion` 生效。

## 6. 圆角、边框、阴影

- 圆角：4（小控件）、6（输入/按钮）、8（卡片）、10（大卡片）、14（弹窗）、full（胶囊）。
- 边框优先：静态表面用 `1px solid var(--color-border-default)` 表达边界，不靠阴影。
- 阴影：`sm`（卡片）、`md`（浮层）、`lg`（弹窗）；只用于浮层/弹出层。
- 深色模式不用阴影抬升，用表面亮度差 + 边框；同一页面不超过三种阴影层级。

## 7. 组件规范

- **按钮**：primary / secondary / ghost / danger；尺寸 sm 30、md 34、lg 38；必须覆盖 hover、active、focus-visible、disabled、loading。
- **表单**：label 在上，必填标记，帮助文案在 label 下，错误文案在控件下；错误用 `aria-describedby` 关联；移动端字号 ≥ 16px。
- **卡片**：surface + border + radius 8/12 + padding 16/24；只有可点击卡片才做 hover。
- **表格**：行高 36/40；数字右对齐，数值用 tabular-nums；空态与加载态必须有。
- **弹窗**：应用内实现，禁止系统原生弹窗；宽度 360/480/640；Esc 关闭；焦点陷阱；遮罩用 `bg-overlay`。
- **空态 / 加载 / 错误**：三态齐全；加载用 skeleton，不用整页 spinner；错误必须给出下一步操作。
- **图标**：统一用图标组件承载 SVG（16/20/24）；纯图标按钮必须提供 `aria-label`；不用 emoji 当图标。

## 8. 交互状态

每个可交互元素至少覆盖：

- `hover`：背景/边框变化，不使用位移。
- `active`：轻微压缩或颜色加深。
- `focus-visible`：键盘焦点可见，使用主题焦点 token（`--focus-ring-*`）或中性边框/内部状态表达，不能只靠颜色。
- `disabled`：降低对比但保持可读，`cursor: not-allowed`。
- `selected` / `loading` / `error`：有明确视觉与无障碍状态。

## 9. 响应式

### 9.1 断点

- 移动优先；页面固定断点 `min-width`：640 / 768 / 1024 / 1280 / 1536。组件/粗指针窄屏允许 `(pointer: coarse) and (width < 640px)` 等 range/max-width 写法（与既有组件实现一致）。
- 页面 `min-width` 断点值由 Stylelint `media-feature-name-value-allowed-list` 强制，白名单外直接失败，不得自定义页面断点；组件/粗指针窄屏的 range/max-width 写法当前不受该白名单拦截，需评审把关。
- 容器查询断点：320 / 480 / 640 / 768，按组件容器宽度使用；不与页面断点混用。
- 断点不能写成 CSS 变量用于 `@media/@container`；统一为文档常量 + lint 白名单。
- 栅格组件的 `xs/sm/md/lg/xl` 是公开 API，保留 `768/992/1200/1920`；作为显式例外，禁止新增其它自定义断点。

### 9.2 组件级

- 布局/容器组件优先用 CSS 容器查询：父级 `container-type: inline-size`，子组件用 `@container` 调整列数、间距与显隐；不通过 JS 监听 resize 改布局。
- 容器查询只用于独立布局块；浮层内部、Sticky、Splitter 滚动区、Tabs 滚动容器、Carousel、Table 内部单元格不直接加 containment，改用 wrapper 或视口/锚点测量；容器必须命名。
- 组件不得依赖固定页面宽度；`max-width: 100%`、flex/grid 子项加 `min-width: 0`，长文本 `overflow-wrap: anywhere` 或截断。
- 尺寸、间距、字号只用 token；布局 token 用 px，字号 token 用 rem（`--font-unit`），禁止在触屏把布局单位 token 改为 rem 做整体布局缩放。
- `clamp()` 仅用于页面级 padding/gap 与展示型字号，范围必须有上下限；组件内部间距仍走 token 档位。
- 宽度类约束用 `min(100%, token)`；浮层用 `min(90vw, token)` + `dvh`/安全区，禁止固定 `100vw/100vh`。
- 布局组件（Stack、Grid、Toolbar）必须支持 wrap / columns / gap 的窄容器行为。

### 9.3 窄屏行为

| 组件                | 窄屏行为                              |
| ------------------- | ------------------------------------- |
| Dialog / Drawer     | 全屏或底部抽屉，Esc 与焦点返回保持    |
| Table / DataGrid    | 横向滚动 + 固定关键列，或切换卡片列表 |
| Select / TreeSelect | 紧凑触屏改底部面板；多选使用确认      |
| Tree                | 触屏大热区；深层树逐级下钻            |
| Toolbar             | 换行或收入溢出菜单                    |
| Sidebar             | 折叠为抽屉或图标栏                    |
| Tabs                | 横向滚动或下拉                        |
| Form                | 单列；label 不遮挡；输入字号 ≥ 16px   |

移动端专属交互、全组件分级与浮层/表格/树细则见「移动端与触屏交互」专题。

### 9.4 验证

- 视口：320 / 375 / 390 / 768 / 1024 / 1280 / 1440。
- 容器宽度：320 / 480 / 640 / 768，在组件测试或预览环境中对齐。
- 断言 `document.scrollingElement.scrollWidth <= window.innerWidth`（允许 1px 取整误差）。
- 触控目标：独立控件 ≥ 44×44；行内链接按 WCAG 24×24 + 间距例外；`touch-action: manipulation`；移动端表单字号 ≥ 16px（`max(16px, 1rem)`）。
- 根字号 16/20/24 与浏览器 200% 缩放、400% reflow 下无裁剪、重叠或内容丢失；不要用 deviceScaleFactor 代替文字缩放。
- 系统字号接入：应用壳按平台使用 `<meta name="text-scale">` / iOS `-apple-system-body` / WebView `setTextZoom`；组件库不写死根字号。
- 浮层用 `Teleport` + `position: fixed`，避免被滚动容器裁剪；浮层需 `dvh`、安全区、焦点返回与背景不可聚焦（可用焦点陷阱/scroll lock/`inert` 实现，`inert` 为可选）。

## 10. 动效

- 时长 150 / 200 / 250ms；进入用 `--ease-out`，退出用标准 `ease-in` 关键字。
- 只动 `transform` 与 `opacity`；避免大幅位移、弹跳、无限动画。
- `prefers-reduced-motion: reduce` 时关闭非必要动画。
- 加载动画不阻塞操作。

## 11. 可访问性

- 键盘可完成所有操作；焦点顺序与视觉顺序一致。
- 焦点指示可见，满足 WCAG 2.2 Focus Appearance。
- 图片有 `alt`；装饰图 `alt=""`。
- 表单错误与字段关联；状态变化用 `aria-live`。
- 对比度：正文 4.5:1，大字 3:1，控件边界 3:1。
- 语言切换后日期、数字、货币用 `Intl`。

## 12. 开发工作流

1. 先读本规范与测试环境纪律。
2. 查 token 源文件是否已有可用 token；没有则新增并说明。
3. 优先复用组件库组件；缺组件先补进组件库，不在页面里复制一套。
4. 每次改 token 后：运行 token 生成，在主题定制表单确认变更可见，跑 token 校验与相关包构建。
5. 写组件：props 类型、默认值、全部状态、可访问性属性。
6. 本地构建组件库。
7. 截图：入口 → 过程 → 结果；覆盖浅色/深色、正常/空/错/载、窄屏；高亮色、视口与命名按测试环境纪律。
8. 自检清单全部通过后再提交。

## 13. 禁止事项

- 硬编码颜色、字号、间距、圆角、阴影。
- 内联 `style`（动态计算除外，且必须走 token）。
- `!important`、深层选择器、全局标签选择器。
- 系统原生弹窗、emoji 图标。
- 渐变作为主视觉、玻璃拟态（`backdrop-filter`）、拟物/新拟态、重阴影。
- 纯黑/纯白大面积背景；同一页面出现多个强调色。
- 只做浅色不做深色；只做正常态不做 hover/focus/disabled/loading/error。
- 用颜色单独表达状态。
- 同一页面出现多套按钮/弹窗/日志容器实现。

## 14. 自检清单

- [ ] 所有颜色/间距/字号来自 token
- [ ] 组件来自组件库或已补进组件库
- [ ] hover / active / focus-visible / disabled / loading / error 齐全
- [ ] 空态、加载态、错误态齐全
- [ ] 浅色与深色都正常
- [ ] 窄屏不横向滚动，触屏目标 ≥ 44px
- [ ] 对比度达标，键盘可操作
- [ ] 改 token 后已按「Token 三层」同步定制表单并通过 token 校验
- [ ] 已附入口/过程/结果截图
- [ ] 组件库构建与相关测试通过

## 15. 样式接入

- 组件入口自带样式：构建期在 JS 入口注入 CSS，`import { X } from '<component-package>'` 即可，禁止要求使用者再单独引入样式。
- `<component-package>/style.css` 仅作为可选出口保留（非打包环境或只要样式时使用），文档与 README 不主动宣传。
- 组件内部只用 `var(--*)`；不要在页面重复定义颜色/间距。
- 深色切换：`document.documentElement.dataset.theme = 'dark' | 'light'`。
- 统一视觉示例：输出浅色与深色对照截图。

## 15.1 字体与图标

- 禁止使用 Google Fonts；禁止 fontsource emoji 字体（色彩位图 emoji 体积大、跨平台渲染不一致）。需要品牌字体时自托管可变字体并做子集化，优先系统字体栈保证中文覆盖与离线可用。
- 图标使用一致的 SVG/图标库，不把 emoji 当图标；字体与图标接入必须经真实浏览器验证渲染，检查字形宽度/高度、换行、对比度与截图，不能只看 CSS 或构建通过。

## 16. 参考来源

- WCAG 2.2（对比度、焦点可见、减少动效）：https://www.w3.org/TR/WCAG22/
- Material Design 3（语义色角色、字体阶梯、层级）：https://m3.material.io/
- Apple Human Interface Guidelines（层级、留白、克制）：https://developer.apple.com/design/human-interface-guidelines/
- GitHub Primer（design tokens、间距与组件状态）：https://primer.style/
- Ant Design（4/8 网格、表单与表格规范）：https://ant.design/
- Refactoring UI（层级、对比、间距）：https://www.refactoringui.com/
