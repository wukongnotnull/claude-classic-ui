# 4.1.0 session split view Skill 化实施计划

规范：[../specs/2026-12-23-1308-session-split-view-skill-design.md](../specs/2026-12-23-1308-session-split-view-skill-design.md)　跟踪：issue #15

**目标**：把原型中已确认的 Code session split view 收进 Skill 本体，成为框架无关、可测试、可复用的 `.cds-session-split-*` 组件族，并让 `examples/claude-app` 回迁到同一套核心 CSS。

**架构**：核心视觉只进 `assets/tokens/claude-classic-components.css`；框架无关交互参考实现进 `assets/preview/component-gallery.html`；`examples/claude-app` 继续保留 React 状态与会话数据逻辑，但删除与核心重复的 split CSS。

**全局约束（摘自规范）**
- 不新增颜色令牌；核心 CSS 只用 `var(--cds-*)`。
- 不改动既有 `.cds-split-resizer` 与 `.cds-dock-resizer` 的语义。
- 会话数据、消息流、打开哪个 session、窗口级快捷键与 `Move split view` 仍由宿主负责。
- 每个任务按“失败测试 → 最小实现 → 通过 → 独立提交”执行。

## 文件

| 文件 | 职责 |
| --- | --- |
| `tests/gallery-a11y.test.mjs` | 新增 session split 画廊行为测试 |
| `tests/example-sync.test.mjs` | 新增核心/原型边界静态回归 |
| `assets/tokens/claude-classic-components.css` | `.cds-session-split-*` 核心样式 |
| `assets/preview/component-gallery.html` | session split 画廊区块与原生 JS 参考实现 |
| `references/a11y.md` | separator、toolbar、expand、焦点与面板约定 |
| `references/modern-shell.md` | split view 与五向 dock 的组合关系 |
| `references/provenance.md` | split view 数值来源登记 |
| `SKILL.md`、`README.md` | 能力索引、验收清单与版本号 |
| `examples/claude-app/src/index.css` | 删除已上收的重复 split CSS |
| `examples/claude-app/*` | 仅在回迁需要时做最小适配 |

## 任务

1. **失败测试先行**：在 `gallery-a11y.test.mjs` 写 session split 的静态与行为测试（结构、焦点、尺寸、拖动、键盘、expand/restore、close/reset、双列独立 side panel）；在 `example-sync.test.mjs` 写原型不重复持有 split CSS 的检查。先运行并确认失败。
2. **核心组件 CSS**：把 `.cds-session-split-*` 视觉规则上收进 `claude-classic-components.css`，保留 2px 节奏、6px 卡片圆角、非焦点减弱、分割条 hover/拖动/聚焦反馈与 hidden 语义。
3. **组件画廊**：新增 `data-component="session-split"` 区块与原生 JavaScript 参考实现；复用已有 `.cds-dock-layout` 演示表达每列独立 side panel；补 sidebar row 的 split-open/focused 小示例。
4. **文档与版本**：更新 `a11y.md`、`modern-shell.md`、`provenance.md`、`SKILL.md`、`README.md`，版本号升 `4.1.0`。
5. **原型回迁**：删除 `examples/claude-app/src/index.css` 中重复 split 样式；只在核心 CSS 与原型结构有真实差异时做最小适配；确认四份样式表仍与 Skill 逐字节一致。
6. **验证与发布**：`npm test`、`npm run verify`、原型 `npm run build` / `npm run parity` 全过后逐阶段提交；最终推送并发布 `v4.1.0`，更新 issue #15。

## 风险与处理

- 画廊里嵌套多个 `.cds-dock-layout` 需要事件作用域保持独立；测试会验证两列同时开 side panel 不串状态。
- opacity 减弱只作用于会话容器与 composer，不直接削弱文本选择器；如果触发现有验证规则，按根因调整 selector 或验证规则的适用范围，不绕过规则。
- 原型回迁后视觉若有偏差，优先补核心 CSS 的通用表达，不把差异重新藏回 `examples/`。
