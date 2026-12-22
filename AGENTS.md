# AGENTS.md — claude-classic-ui 仓库贡献规则

本文件只写**维护这个仓库**时的规则。复刻经典 Claude 界面时必须遵守的视觉铁律、工作流与人工验收清单都在 [SKILL.md](SKILL.md)，那里是唯一正文，这里不重复。

## 定位

本 Skill 是“以经典 Claude 暖羊皮纸色板为基础的再设计”，不是对某个真实客户端版本的复刻。色板取经典版；对话方式（右对齐用户气泡、无边框 AI 回复）参考最新 Claude，依据是用户提供的截图。对外文案不要写成“高保真复刻某版本”。

## 取值来源的硬约束

- **不得采用上游新版的设计系统。** 上游 `Caho1/open-claude-ui` 的 `docs/v2` 及之后各卷（`v2`、`v4.*`、`v5.*`、`v18.*`）和 `code-examples/` 里的令牌、色值、尺寸、圆角都属于新版客户端，不能作为本 Skill 的取值依据，也不能“借用过来填空”。
- 允许的依据只有三类：上游 `docs/v1`（经典版 v1.28）、经典版截图或运行时取证、用户的明确决定。三者都没有时标为“推断”并写进 [references/provenance.md](references/provenance.md)，不要去新版卷里找数。
- 上游 `code-examples/` 只可参考交互逻辑，不可参考样式。
- **信息结构与交互可以参考本机新版客户端**（用户决定，2026-12-22）：菜单层级、面板与标签页的组织方式、键盘行为可以照新版做；颜色、尺寸、圆角、阴影、字体等数值仍只用本 Skill 令牌，量自新版客户端的数值只能留在 `examples/` 里。

## 事实源

- `assets/tokens/claude-classic.css` 是令牌唯一真源。改完运行 `npm run build:tokens`，不要手改 `claude-classic.tokens.json`、`tailwind.classic.config.js` 与 `tailwind.classic.v4.css`。
- CSS 无法表达的运行时常量（弹簧、提示音、守卫阈值）放在 `assets/tokens/claude-classic.runtime.json`。
- 所有组件样式写在 `assets/tokens/claude-classic-components.css`。预览页的 `<style>` 只放页面脚手架（`.preview-*`、`.gallery-*`、`.spec-*` 等），自检会拦截组件选择器。
- 图标放 `assets/icons/`（Phosphor，MIT，以及原创 `claude-classic-spark.svg`）。增删后运行 `node scripts/build-icons.mjs` 重新生成 `assets/icons/sprite.svg` 并内联到预览页。不用 unicode 字符充当图标。
- 新增或修改任何数值时，同步更新 [references/provenance.md](references/provenance.md) 的来源等级。没有截图或运行时取证的数值不得标“实测”。

## 新增组件

1. 在 `components.css` 里只用 `var(--cds-*)` 令牌，不写 HEX。
2. 在 `assets/preview/component-gallery.html` 的模板里加一个 `data-component` 区块；测试会检查每个 `.cds-*` 类都在预览页中出现。
3. 有键盘行为的组件，在 [references/a11y.md](references/a11y.md) 写明约定并在画廊里实现。

## 提交前

```bash
npm install          # 首次；行为测试需要 Playwright 的 Chromium
npm test             # 脚本单测 + 预览页行为检查
npm run verify       # Skill 自检
```

- 每次变动都要提交：一处独立改动完成并通过检查后立即 `git commit`，不要把多处改动攒到最后一起交；不经用户要求不推送。
- 三条命令全部通过才能提交。无头浏览器不可用时测试会标记为跳过并写明“UNVERIFIED”，这不算通过。
- 不提交 `.ttf` / `.otf` / `.woff` / `.woff2` / `.mp3` / `.wav` / `.m4a`。
- 需求与计划在 `docs/wukong-code-project/`；改动范围超出已批准的规范时，先更新规范。
