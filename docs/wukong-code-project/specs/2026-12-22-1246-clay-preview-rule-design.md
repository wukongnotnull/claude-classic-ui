# 调整铁律 2：取消陶土色硬性克制限制，改为使用前预览确认（规范草稿）

状态：**已批准**（2026-12-22）。用户审阅浅色/深色预览后批准本规范，并确认两项决定：A 采用方案 A1（Skill 自检保留已确认选择器登记，下游项目审计仅打印 `NOTE` 提醒已向用户预览、不计警告或错误）；B 原型未读圆点 `.cds-unread-dot` 一并改为 `--cds-clay`（`#D97757`）。

## 1. 问题与目标

用户在审阅 `SKILL.md` 第 47 行（铁律 2“陶土色克制使用”）及菜单开关配色后明确提出：

1. **不要“克制使用”**：取消过去把陶土色死锁在少数几个选择器上的硬性禁令。
2. **每次使用的时候先让用户预览**：陶土色仍是本 Skill 唯一强调色（不使用蓝色强调色）；在默认场景之外新增陶土色用法，或调整某类控件是否使用陶土色时，先生成视觉预览供用户确认，确认后再定稿。
3. **开启态拨动开关支持陶土色**：经预览确认后，菜单开关 `.cds-menu-switch` 与独立拨动开关 `.cds-switch`（含原型 Settings 开关）开启态统一使用陶土色令牌 `--cds-fill-brand`（`#C6613F`）配 `--cds-text-on-brand`（`#FFFFFF`）滑块，并在窗口失焦 `[data-window-active="false"]` 时自动随 `--cds-fill-brand` 柔化。

## 2. 架构与组件边界

| 文件 | 变更职责 |
| --- | --- |
| `SKILL.md` | 更新铁律 2（标题与正文）及工作流说明：保留“唯一强调色为陶土色、无蓝色强调色”，取消“克制使用”禁令，改为“新增陶土色用色位置时先向用户展示预览确认”；把开启态开关纳入已确认的默认陶土色场景 |
| `scripts/verify-classic-ui.mjs` | 更新陶土色静态检查：将开启态开关（`switch` / `toggle`）纳入已确认白名单；对未登记的新增陶土色选择器，在目标项目审计中输出提示（提醒确认已给用户预览），在 Skill 自检中要求新增用色同步登记到已确认白名单（待定 A） |
| `tests/verify-rules.test.mjs` | 更新铁律 2 相关单测，覆盖开关选择器允许使用陶土色 |
| `assets/tokens/claude-classic-components.css` | `.cds-menu-switch` 开启态改为 `background: var(--cds-fill-brand)`、滑块 `background: var(--cds-text-on-brand)` |
| `references/modern-shell.md`、`references/provenance.md` | 同步更新关于开关配色与铁律 2 的说明 |
| `examples/claude-app/` | 同步 `claude-classic-components.css`；可选把未读圆点 `.cds-unread-dot` 也从 `--cds-warning` 改为 `--cds-clay`（待定 B） |

## 3. 接口、数据与行为

### 3.1 铁律 2 新表述（拟稿）

> 2. **唯一强调色为陶土色，用色前先预览确认**：本 Skill 唯一的强调色是 `#D97757`（`--cds-clay`）与 `#C6613F`（`--brand` / `--cds-fill-brand`），没有蓝色强调色。已确认的默认位置包括：品牌星芒、发送按钮、Thinking 脉冲、拖拽高亮、键盘焦点环、菜单选中项、开启态拨动开关（Switch），以及 Claude 动作/推进型 CTA。Create、Save、Done 等对象管理或表单主确认用反色 Strong；Cancel、Copy link 等取消与 utility 操作用 Secondary/Ghost。不硬性禁止在其他控件上使用陶土色，但**每次在新的位置使用陶土色时，必须先生成视觉预览交由用户确认，确认后再写入样式**。普通正文超链接默认仍用墨色加下划线。

### 3.2 菜单开关 `.cds-menu-switch` 开启态

- 开启态轨道：`background: var(--cds-fill-brand)`（浅色与深色均为 `#C6613F`，失焦态自动降饱和为 `--warm-450` / `--warm-550`）。
- 开启态圆点滑块：`background: var(--cds-text-on-brand)`（`#FFFFFF`）。
- 关闭态保持不变（`var(--cds-alpha-3)` 轨道）。

### 3.3 校验脚本行为（决定 A：采用 A1）

- 保留 `CLAY_CONFIRMED_SELECTOR`（在原有列表上加入 `switch` / `toggle`）：
  - Skill 自身（`--self`）：未登记选择器报错，确保仓库内每次新增陶土色都经过用户预览并显式登记；
  - 下游项目审计（`verify-classic-ui.mjs <dir>`）：未登记选择器仅打印 `NOTE` 提醒“请确认该处陶土色已向用户预览”，不计入 `warnings` 或 `issues`。

### 3.4 原型未读圆点（决定 B：一并改为陶土色）

原型的 `.cds-unread-dot` 从 `--cds-warning` 改为 `--cds-clay`（`#D97757`），`examples/claude-app/scripts/parity-check.mjs` 中未读圆点的期望颜色与测试名称同步更新。

## 4. 约束、兼容性与非目标

- 不新增颜色令牌，不引入蓝色强调色。
- 不改动其他五条铁律（暖纸色板、`20px` 输入框与 `18px` 右对齐用户气泡、单闭合边框、Web/桌面双栖、零商业二进制资产）。
- `examples/claude-app` 的四份拷贝样式表继续与 `assets/tokens/` 逐字节一致。

## 5. 错误处理与运维

- 纯前端 CSS 与零依赖静态校验脚本变更，无运行时外部依赖或数据迁移。

## 6. 验收标准与测试

1. 先更新 `tests/verify-rules.test.mjs` 与 `tests/gallery-a11y.test.mjs`（断言开启态 `.cds-menu-switch` 计算背景色为 `rgb(198, 97, 63)`），确认实现前失败、实现后通过。
2. `npm run verify`、`npm test`、`npm run build:tokens`（无漂移）全部通过。
3. `examples/claude-app` 的 `npm run build`、`node scripts/verify-classic-ui.mjs examples/claude-app` 与 `npm run parity` 全部通过（若待定 B 选改为 `--cds-clay`，同步更新对应的未读圆点颜色断言）。

## 7. 增补：按钮三层语义（2026-12-22 用户采纳）

用户补充提供新版 Claude Desktop 视频证据，并在审阅结论后明确回复“采纳”。本规范据此修正“主 CTA”表述：不再把所有主 CTA 一概视为陶土色默认位置，而采用三层按钮语义。

1. **陶土 Primary / `.cds-send-btn`**：只用于 Claude 动作/推进型 CTA，例如发送、Continue、Let's go；MCP `Allow Once` 因直接授权 Claude 执行工具，归入此类。
2. **反色 Strong**：用于 Create、Save、Done 等对象管理或表单主确认，例如项目创建、instructions 保存、消息编辑保存。它不是陶土色，也不是破坏操作。
3. **Secondary / Ghost**：用于 Cancel、Copy link、Unpublish 等取消与 utility 操作。`Copy link` 不使用 Strong，也不使用陶土 Primary。

2024 classic 截图显示陶土色使用范围更广；本仓库定位为经典色板上的再设计，因此按用户决定采用上述新版语义分层。状态按钮（如 Scheduled 的 Active）与错误恢复按钮（如 Recover）暂无直接证据，维持现状，后续有证据或用户决定时单独处理。
