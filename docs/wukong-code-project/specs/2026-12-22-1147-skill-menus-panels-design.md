# 把层级菜单、标签页组与可停靠面板沉淀进 Skill（3.3.0）

状态：**草稿，待用户审阅**。用户于 2026-12-22 同意把三项内容收进 Skill（“1 2 3”）；下文的具体方案由我起草，其中标“待定”的条目需要用户决定后才动手。

## 1. 问题与目标

第二轮对齐期间，`examples/claude-app` 为贴近本机 `Claude 19.39161.4` 新增了一批交互：层级菜单、Side panel 的标签页组与四向停靠、空态启动器等。这些只存在于原型的 React 代码里，Skill 本体没有对应的组件、画廊区块和文档（已核实：`SKILL.md`、`references/`、令牌与 `claude-classic-components.css` 自 3.2.0 以来未改动，只新增了图标）。

结果是：别人按 Skill 做界面时，遇到“带子菜单的菜单”“可拆分的标签页面板”只能自己另写样式，违背 `SKILL.md` 工作流第 3 步“不要另写同类样式”。

目标：让仅凭 Skill 就能做出这三类界面，并说明如何用经典色板套新版客户端的信息结构。

## 2. 约束与非目标

- **只收交互模式，不收新版客户端的数值。** 用到的尺寸、圆角、阴影、颜色全部取自 Skill 已有令牌；确需新增的数值一律标“推断”并写进 `references/provenance.md`。
- 不新增颜色令牌，不改铁律，不改 P0 / P1 已有组件的外观。
- 以下留在原型里，**不进 Skill**：侧栏 `320px` 宽与 `34px` 行高（量自新版客户端）、各页面的具体菜单内容、Settings 分组、定时任务表单、Edit environment / Create a project 等业务对话框、Activity panel 的浮层与分区拖动排序。
- 交付物保持框架无关：CSS 类加画廊里的原生 JavaScript 参考实现，不发布 React 组件。
- **待定 A（需用户决定）**：`AGENTS.md` 现有硬约束只允许三类取值依据。本次要补一句：“信息结构与交互可以参考本机新版客户端（用户决定，2026-12-22），数值仍只用本 Skill 令牌。”是否同意加这句？不加的话，第 3 项文档无法落地。

## 3. 交付内容

### 3.1 层级菜单（扩展现有菜单原语）

在 `.cds-popover-menu` / `.cds-popover-item` 上扩展，不另起一套：

| 新增 | 用途 |
| --- | --- |
| `.cds-menu-sub` | 子菜单面板，贴在父项右侧；放不下时翻到左侧，超出底部时上移 |
| `.cds-popover-item[aria-haspopup="menu"]` 加右侧箭头 | 有子菜单的项；`[data-open="true"]` 保持悬停底色 |
| `.cds-menu-hint` | 项右侧的次要文字：当前值（如 `Folder`）或快捷键（如 `P`） |
| `.cds-menu-label` | 分组小标题 |
| `.cds-menu-search` | 菜单顶部的过滤输入框，下接分隔线；列表区限高并滚动 |
| `.cds-popover-item:disabled` | 禁用项 |
| `.cds-menu-switch` | 项右侧的开关，用于不关闭菜单的布尔项 |

键盘与 ARIA（写入 `references/a11y.md`，画廊里实现）：

- 父项 `aria-haspopup="menu"`、`aria-expanded`；子菜单 `role="menu"` 带 `aria-label`。
- `→` 打开子菜单并聚焦第一项；`←` 关闭子菜单并回到父项；`↑` / `↓` 在当前层循环；`Esc` 关闭整个菜单并归还焦点。
- 悬停父项即打开子菜单，悬停同层其他项则关闭。
- 根层可声明单键快捷键（`.cds-menu-hint` 显示的字母），仅在焦点位于根层且不在输入框内时生效。
- 开关项是 `role="menuitemcheckbox"`，选中不关闭菜单；互斥项仍是 `menuitemradio`。
- 带过滤框的菜单：打开时焦点落在过滤框，`↓` 进入列表。

### 3.2 标签页组与可停靠面板

| 新增 | 用途 |
| --- | --- |
| `.cds-tabstrip` / `.cds-tab` / `.cds-tab-close` | 标签条：图标加标题加关闭按钮；`[aria-selected="true"]` 为当前页；`[data-preview="true"]` 斜体表示预览态 |
| `.cds-dock` 加 `[data-dock="side" \| "left" \| "right" \| "top" \| "bottom"]` | 一个停靠区：顶栏（标签条、新建、区内按钮）加内容区；边框朝向随位置变化 |
| `.cds-dock-resizer` | 停靠区内侧边缘的拖动条，水平或垂直 |
| `.cds-dock-layout` | 外层布局：上、下横跨；左、主区、侧面板、右并排 |
| `.cds-launcher` | 侧面板没有标签页时的居中入口列表（图标、名称、右侧快捷键） |

行为（画廊里用原生 JavaScript 实现，可直接改写）：

- 标签条 `role="tablist"`，标签 `role="tab"`，`←` / `→` 切换，`Delete` 或关闭按钮关闭当前页；内容区 `role="tabpanel"`。
- 标签页右键菜单用 3.1 的层级菜单，含“关闭 / 关闭其他 / 关闭全部”和“移到 ›”。
- “移到”把单个标签页移入另一个停靠区；停靠区在没有标签页时消失，侧面板保留并显示入口列表。
- 拖动条沿用现有分割条的守卫：`4px` 死区、拖动时遮住 iframe、双击复位；`role="separator"`，方向键每次 `16px`。
- **待定 B**：Activity panel 的浮层形态和分区拖动排序是否一并收进来？我的建议是这次不收（见第 2 节），先看这两类组件的使用情况。

### 3.3 文档

- `SKILL.md`：
  - “范围”表新增一档 **P2：层级菜单、标签页组、可停靠面板、入口列表**，来源等级“推断”。
  - 新增一小节“套用新版客户端的结构”，三四行：结构和交互可以照新版，颜色、圆角、字体、输入框和气泡几何照铁律；指向新文档和 `examples/claude-app`。
  - “按需读取索引”加一行。
  - “人工验收清单”加两条：子菜单可用方向键进出；标签页可移到其他停靠区、空停靠区会消失。
- 新增 `references/modern-shell.md`：新版客户端的结构清单（双模式侧栏、Side panel 五个位置、Activity panel）与 Skill 组件的对应表，以及哪些取值必须回到 Skill 令牌。
- `references/a11y.md`：补 3.1、3.2 的约定。
- `references/provenance.md`：新增类与数值登记为“推断”；依据写“本机 `Claude 19.39161.4` 的交互结构（用户决定）”。
- `README.md` 与 `SKILL.md` 版本号升到 `3.3.0`。**待定 C**：版本号用 `3.3.0` 是否合适？

### 3.4 原型回迁

`examples/claude-app` 的 `NestedMenu` 与 `SidePanel` 改用 3.1、3.2 的 `.cds-*` 类，删掉原型 `index.css` 里与之重复的规则；原型的四份样式表继续与 Skill 逐字节一致。

## 4. 验收标准与测试

先写会失败的测试，再实现：

1. `tests/gallery-a11y.test.mjs` 新增：
   - 层级菜单：`→` 打开子菜单、`←` 返回、`Esc` 关闭并归还焦点；单键快捷键触发；开关项不关闭菜单；过滤框能过滤。
   - 标签页组：方向键切换、关闭后焦点落到相邻标签；“移到”后目标停靠区出现、空停靠区消失；拖动条有 `4px` 死区并可双击复位。
2. 现有“每个 `.cds-*` 类都出现在预览页”的测试对新增类通过。
3. `npm run verify`、`npm test`、`npm run build:tokens`（无漂移）通过；陶土色用法检查通过。
4. `examples/claude-app` 的 `npm run build`、`verify-classic-ui.mjs examples/claude-app`（0 警告）和 `npm run parity`（39 项）在回迁后仍全部通过。
5. 浅色、深色、三档字体、窗口失焦四种状态下，画廊新增区块目视检查通过。

## 5. 实施顺序（每步单独提交）

1. `AGENTS.md` 的取值依据补充（待定 A 确认后）。
2. 层级菜单：测试 → CSS → 画廊区块与脚本 → `a11y.md` / `provenance.md`。
3. 标签页组与停靠面板：同上。
4. 原型回迁。
5. `SKILL.md`、`references/modern-shell.md`、版本号。
