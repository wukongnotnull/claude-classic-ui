# claude-classic-ui 保真度提升设计（2.1 整固 + 3.0 补面）

状态：2.1 部分已批准并完成；3.0 部分的清单与完成标准已于 2026-12-21 经用户逐项确认。本文由 2026-12-21 的三轮追问（Q1–Q20）产出，每条要求对应一项已确认的决定或已核实的事实。

## 1. 问题与目标

目标：让 AI 编程助手仅凭本 Skill 就能完整复刻经典 Claude 暖羊皮纸界面。

现状审计得到的问题（均已在仓库中核实）：

- 欢迎页、提示词 chips、模型/风格浮层、Artifact 头部与内联卡片、Projects 卡片、Settings 行、Toast、灯箱只存在于预览页的内联 `<style>`，不在 `assets/tokens/claude-classic-components.css` 中。
- Cmd+K 搜索、会话菜单、右键菜单、Tooltip、分享弹窗、消息编辑态、分支导航、引用块、输入框 `+` 菜单、空态与 429 以外的错误态完全缺失。
- `claude-classic.css` 与 `claude-classic.tokens.json` 有漂移：正文行高 `1.68` / `1.65`，h2 字号 `1.28em` / `1.30em`，h3 上边距 `1.05em` / `1.1em`，h1 下边距 `0.55em` / `0.5em`，`remScaleDesktop` `0.941` 对 `--cds-rem-scale: 1`。
- `components.css` 第 49 行硬编码 `#ffffff`；预览页红绿灯三色无令牌。
- `scripts/verify-classic-ui.mjs` 只做字符串检查，未覆盖 `AGENTS.md` 的大部分铁律和全部交互守卫。
- 图标只有星芒 SVG，其余为 unicode 字符。
- 预览页依赖 Google Fonts CDN；预览里的 Artifact 直接渲染 DOM，不是沙箱 iframe；`[data-nested-dialog-open]` 已定义未使用。
- 铁律在 `SKILL.md`、`AGENTS.md`、`references/design-system.md` 重复三份。
- 溯源说明不准确：`#FAF9F5`、`#F5F4ED`、`#F0EEE6`、`#30302E` 在上游 `Caho1/open-claude-ui` 的 `docs/v1` 中出现 0 次，只出现在 `docs/v5.11492.5/09`（品牌物料 21 阶暖灰）。上游 `docs/v1`（客户端 v1.28）记录的产品表面色是 `#f9f9f7` / `#fcfcfb` / `#ffffff` 与 `#0b0b0b` / `#151515` / `#1a1a19`。

## 2. 架构与组件边界

- 交付物保持框架无关：规范文档 + 三层纯 CSS + 预览页。不内置组件库或应用模板。
- `assets/tokens/claude-classic.css` 是令牌唯一真源。`claude-classic.tokens.json` 与 `tailwind.classic.config.js` 由脚本从它生成。
- 所有组件样式位于 `claude-classic-components.css`。预览页与画廊页的 `<style>` 只允许页面脚手架样式，不允许组件样式。
- 预览分两页：现有场景预览（看整体），新增组件画廊（逐个 `.cds-*` 组件列出默认/悬停/聚焦/禁用/深色状态）。
- 文档分工：`SKILL.md` 是铁律唯一正文；`AGENTS.md` 只写本仓库贡献规则并指向 `SKILL.md`；`references/design-system.md` 只保留展开细节；新增 `references/a11y.md` 与一份框架接入指引。

## 3. 接口、数据与行为

### 3.1 复刻基准

- 基准是“经典 claude.ai 暖羊皮纸视觉 + 上游 `docs/v1` 的交互物理与桌面壳几何”。现有色板不变。
- Skill 名保持 `claude-classic-ui`。描述去掉“1.x”，改为“经典 claude.ai / Claude Desktop 暖羊皮纸时代”，补英文触发词。
- 每个数值标注来源等级：文档转述 / 推断。仓库内目前没有参考截图，不使用“实测”标签。
- 溯源说明改写为：色板取自品牌 21 阶暖灰，交互取自上游 `docs/v1`。

### 3.2 范围

- P0（像素级）：侧栏、会话流、输入框、欢迎页、Artifacts、Projects、Settings、浮层原语（Popover / Menu / Tooltip / Toast / Dialog）。
- P1（补齐）：Cmd+K 搜索、会话菜单、消息编辑与分支导航、引用块、`+` 附件菜单、分享弹窗、空态/错误态。
- P1 组件全部由现有原语组合而成并标为“推断”：Cmd+K 用 Dialog 加侧栏条目行；会话菜单与 `+` 菜单用 Popover 加菜单行；消息编辑态复用输入框外壳；分支导航用 Ghost 图标按钮加 `tabular-nums` 计数。

### 3.3 资产

- 图标：Phosphor（MIT）。上游 `docs/v1/01` §6 记录图标为 Phosphor 架构，`viewBox="0 0 256 256"`。Skill 内只附带实际用到的 SVG（约 40 个），替换全部 unicode 图标字符。
- 字体：默认只用系统回退栈；文档给出开源字体映射与可选 CDN 片段；预览页在字体加载失败时版式不变。
- 动效：以纯 CSS 时长与缓动令牌为主；文档另列上游实测的 3 组弹簧（`600/30`、`320/28`、`1200/80/0.1`）；不收录上游声明非实测的 `380/18`；逐条核对 `tokens.json` 中的 `"observed"` 标记。
- 无障碍：`references/a11y.md` 写明各交互组件的键盘与 ARIA 约定（菜单方向键与 Esc、Dialog 焦点圈定与归还、Tooltip `aria-describedby`），焦点环用蓝色 `--cds-accent`；画廊页实现这些约定。
- 框架接入指引：React / Vue / Tailwind / Electron / Tauri 各一段。上游 `code-examples/` 列为交互逻辑参考，并警告其令牌与圆角属于新版，不得照搬样式。

### 3.4 校验

- 分发的 `scripts/verify-classic-ui.mjs` 保持零依赖静态检查，新增规则：输入框 20px 圆角；用户块 18px 圆角、28px 头像、300px 折叠；文字 `opacity` 禁令；组件内裸 HEX；陶土色使用位置；`[data-font]` 三档；令牌三方一致。
- 行为检查（IME 500ms 守卫、150ms 滚动冷却、4px 拖拽死区、分割条双击 50/50）只对本仓库预览页运行，使用无头浏览器，作为仓库开发依赖，不要求下游安装。
- `SKILL.md` 说明静态规则无法证明下游交互正确，并附人工验收清单。

## 4. 约束、兼容性与非目标

- 宿主只保证 Web 与 macOS 桌面壳；窄窗口下侧栏自动收起。
- 非目标，并在 `SKILL.md` 明确声明：登录/引导、计费/套餐、语音、快捷输入窗口、Connectors 管理页、手机版布局、Windows 标题栏。
- 不提交商业字体与音频文件（现有铁律 6 不变）。
- 现有令牌漂移一律以 CSS 值为准。
- 已发布的安装命令与 Skill 名不变。

## 5. 错误处理与运维

- 令牌生成脚本在 CSS 无法解析时以非零退出码失败，不写出半成品文件。
- 校验脚本在生成物与 CSS 不一致时报错并指出具体令牌。
- 行为检查所需的无头浏览器不可用时，明确报告“未验证”，不视为通过。

## 6. 验收标准与测试

### 2.1（整固）

1. 预览页与画廊页的 `<style>` 中没有组件样式，只消费 `.cds-*`。
2. `tokens.json` 与 Tailwind 配置由脚本从 CSS 生成，校验脚本确认三者一致。
3. 预览页中没有 unicode 图标字符，全部为 Phosphor SVG。
4. 补齐后的静态校验与预览页的行为检查全部通过。
5. 文档中每个数值都有来源等级，溯源说明已按 3.1 改写。
6. `components.css` 无硬编码 HEX；红绿灯三色有令牌；预览里的 Artifact 为不含 `allow-same-origin` 的沙箱 iframe。

每条新增校验规则先写一个会触发它的失败样例，确认失败后再实现规则。

### 3.0（补面）

2026-12-21 用户确认的清单与取舍：引用块采用“正文内编号药丸 + 末尾来源列表”；不做侧栏拖拽重排，并删除文档中的相关描述；窄窗口断点为 `900px`。

P1 组件（全部由现有原语组合，不新增色板与圆角，来源等级为“推断”）：

| 组件 | 组合方式 | 关键行为 |
| --- | --- | --- |
| Cmd+K 搜索 | Dialog + 搜索输入 + 侧栏条目行列表，按时间分组 | Cmd/Ctrl+K 打开；输入过滤；方向键移动、Enter 打开、Esc 关闭；无结果显示空态 |
| 会话菜单 | 条目上的“更多”图标按钮 + Popover 菜单（Star、Rename、Delete） | Rename 为条目内就地编辑（Enter 保存、Esc 取消）；Delete 走二次确认弹窗；右键打开同一菜单 |
| 消息编辑态 | 用户块内容区换成输入框外壳 + Cancel / Save | 点 Edit 进入；Save 生成新分支；输入法守卫同样生效 |
| 分支导航 | 两个 Ghost 图标按钮 + `tabular-nums` 计数 | 切换同一条消息的不同版本；到头时按钮禁用 |
| 引用块 | 正文内编号药丸 + 回复末尾来源列表（标题、域名） | 悬停或聚焦药丸显示 Tooltip；点击定位到来源列表对应项 |
| `+` 附件菜单 | 输入框 `+` 图标按钮 + Popover 菜单 | 替换直接添加磁贴的 Attach 按钮；键盘行为同菜单约定 |
| 分享弹窗 | Dialog：说明 + 只读链接框 + Copy link | 复制后 2.5 秒状态衰减；Esc 关闭并归还焦点 |

空态与错误态（现有组件的状态）：侧栏无会话、搜索无结果、项目无知识文件、消息发送失败（错误文字加 Retry）、网络断开横幅。

遗留项：窗口宽度小于 `900px` 时侧栏自动转为收起加边缘浮层；模型菜单按可用空间选择左对齐或右对齐，不再被裁切。

完成标准：

1. 上述组件与状态都在 `components.css` 里，只用现有令牌，自检零警告。
2. 每个组件在组件画廊有浅色、深色展示，在场景预览里可实际操作。
3. 每个带键盘行为的组件在 `references/a11y.md` 有约定，并有无头浏览器测试覆盖：Cmd+K 打开与过滤、重命名的 Enter / Esc、编辑保存生成分支、分支切换计数、引用 Tooltip、`+` 菜单、分享复制、窄窗口自动收起。
4. `SKILL.md` 范围表把 P1 改为已提供；`references/provenance.md` 把这些组件列入“推断”。
5. `npm test` 与自检全部通过，版本号改为 3.0.0。

## 7. 待定事项

- 色板与经典 claude.ai 网页端一致这一判断未经核实。用户提供经典版截图后取色验证，并据此决定是否把相应数值升级为“实测”。
