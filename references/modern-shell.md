# 套用新版客户端的信息结构（Modern Shell Mapping）

本指南说明如何用本 Skill 的**经典暖羊皮纸色板与几何铁律**去承载新版桌面客户端（如双模式工作区、多级菜单、多停靠区标签页与辅助信息面板）的信息结构。完整参考原型见 [`examples/claude-app`](../examples/claude-app)，框架无关的最小标记与原生脚本见 [组件画廊](../assets/preview/component-gallery.html)。

## 基本原则

1. **只取信息结构与交互组织，不取新版视觉数值。** 菜单层级、面板停靠关系、空态入口列表、分区折叠与排序方式可以照新版客户端组织；颜色、圆角、阴影、字号、间距与动效曲线一律回到 `assets/tokens/claude-classic.css` 与 `claude-classic-components.css`。
2. **六条视觉铁律优先。** 当新版客户端的某处视觉做法与 [SKILL.md](../SKILL.md) 的铁律冲突（例如冷白/冷灰底色、小圆角输入框、彩色开关或双层闭合边框）时，一律以本 Skill 铁律为准。

## 结构与 `.cds-*` 组件对应表

| 新版客户端结构 | 用途 | 对应 Skill 组件与属性 |
| --- | --- | --- |
| 双模式侧栏（如 `Claude` / `Code`） | 在同一侧栏内切换对话导航与代码工作区目录树 | `.cds-sidebar` + `.cds-segmented`（顶栏模式切换）+ `.cds-session-row` / `.cds-sidebar-section` |
| 多级操作与筛选菜单 | 会话菜单、分组/排序菜单、带当前值提示的子菜单、带开关的显示项、带搜索框的长列表子菜单 | `.cds-popover-menu[data-floating="true"]` + `.cds-menu-row` + `.cds-menu-sub`（翻转用 `data-flip="true"`）+ `.cds-menu-hint` + `.cds-menu-label` + `.cds-menu-switch` + `.cds-menu-search` + `.cds-menu-scroll` |
| 五向可停靠工作区（Side panel + Left / Right / Top / Bottom） | 把变更、文件、终端、预览浏览器、副对话等工具拆成独立标签组，按需停靠在主会话区四周 | 外层 `.cds-dock-layout`（上、`.cds-dock-row`、下）+ 主区 `.cds-dock-main` + 停靠区 `.cds-dock[data-dock="side" \| "left" \| "right" \| "top" \| "bottom"]` + 顶栏 `.cds-dock-bar` + 内容 `.cds-dock-body` + 拖动条 `.cds-dock-resizer` |
| 标签页组与预览态标签 | 同一停靠区内的多工具/多文件切换、斜体预览标签、右键“Move to”跨区迁移 | `.cds-tabstrip`（`role="tablist"`）+ `.cds-tab`（预览态加 `data-preview="true"`）+ `<button role="tab" aria-selected>` + `.cds-tab-close` |
| 侧面板空态启动器 | 侧面板尚无标签页或关闭最后一个标签页后，居中展示可打开的工具列表与快捷键 | `.cds-launcher`（内部条目直接复用 `.cds-session-row` + `.cds-menu-hint`） |
| Code session split view | 多个 Code session 并排成列；每列有自己的标题工具、Activity panel、side panel 与 composer；列宽可拖，列可 expand/restore 或关闭 | `.cds-session-split-row` + `.cds-session-split-pane[data-focused]` + `.cds-session-split-resizer`；每列内嵌 `.cds-dock-layout`，标题用 `.cds-session-split-header` / `.cds-session-split-title-cluster` / `.cds-session-split-tools` / `.cds-session-split-expand`，内容用 `.cds-session-split-body` / `.cds-session-split-conversation` / `.cds-session-split-composer` |
| split view 的侧栏会话行 | split 中所有打开的会话都保持填充；焦点列用强填充和 1px 陶土左缘，非焦点列用弱填充 | 非焦点列 `.cds-session-row[data-split-open="true"]`；焦点列 `.cds-session-row[data-active="true"][data-split-focused="true"]` |
| 双形态辅助面板（如 Activity panel） | 主会话区足够宽时作为右侧并排栏；空间变窄时挂在顶栏开关按钮下方变为浮层 | `.cds-side-panel`（并排栏）与 `.cds-side-panel[data-floating="true"]`（浮层形态） |
| 可折叠、可拖动排序的面板分区 | 辅助面板内的 Environment / Outputs / Changes 等分区折叠与顺序调整 | `.cds-panel-section` + `.cds-panel-section-head` + `.cds-panel-section-toggle` + `.cds-panel-section-handle` + `.cds-sr-only[aria-live="polite"]` |
| 语言选择弹窗 | 账户菜单打开的三列语言网格：搜索框过滤、双行命名（本地名 + 英文名）、单选即选即关 | `.cds-dialog` + `.cds-input` + `.cds-language-grid` + `.cds-language-option`（`role="radiogroup"` / `role="radio"`，选中行陶土浅底 + 陶土对勾） |

各组件的键盘与 ARIA 细则见 [a11y.md](./a11y.md)，来源等级见 [provenance.md](./provenance.md)。

## 必须回到本 Skill 令牌与铁律的取值

套用新版结构时，以下取值不得采用新版客户端的样式：

| 维度 | 必须遵守的经典 Skill 规范 | 禁止借用的新版做法 |
| --- | --- | --- |
| 页面与浮层底色 | 浅色 `#FAF9F5` / `#F5F4ED` / `#FFFFFF`（输入框与浮层），深色 `#262624` / `#1F1E1D` / `#30302E` | 冷白 `#FCFCFB`、纯白页面背景、冷灰或死黑 `#000000` / `#0B0B0B` |
| 强调色与开关 | 唯一强调色为陶土色 `#D97757` / `#C6613F`，开启态开关 `.cds-switch` / `.cds-menu-switch` 用 `--cds-fill-brand`；在已确认场景之外的新位置使用陶土色时，先生成预览由用户确认；对象管理或表单主确认按钮用 `.cds-btn--strong`，Cancel、Copy link 等取消与 utility 操作用 Secondary/Ghost，普通正文链接用墨色加下划线 | 蓝色强调色，或未经用户预览擅自引入新的彩色强调 |
| 输入框与消息气泡 | 聊天输入框固定 `20px` 圆角配三态阴影；用户消息固定 `18px` 圆角、右对齐暖灰气泡、最宽 `85%`、`300px` 折叠；AI 回复无边框且绑定 `var(--cds-font-prose)` | 缩成 `12px` 圆角的输入框、全宽或左对齐用户消息块、AI 回复加卡片边框 |
| 侧栏与辅助栏基准尺寸 | 默认采用 `--cds-sidebar-width`（`288px`）与 `--cds-sidebar-row-height`（`38px`） | 把新版客户端量出的 `320px` 侧栏宽或 `34px` 行高写进通用设计系统 |
| 边框层次 | 单闭合边框原则：`.cds-popover-menu` 内部的 `.cds-menu-search`、`.cds-menu-switch` 及卡片/弹窗内的次要控件一律 `border: 0` | 在已有外框的浮层或卡片内部再套一层有描边的输入框或按钮 |
| 交互物理守卫 | `.cds-dock-resizer`、`.cds-session-split-resizer` 与 `.cds-split-resizer` 同样执行 `4px` 拖拽死区、`data-pane-dragging="true"` iframe 护盾与双击复位；所有输入框遵守 CJK IME `500ms` 守卫 | 无死区裸拖分割条、原生 `<select>` 下拉框、含 `allow-same-origin` 的预览 iframe |
