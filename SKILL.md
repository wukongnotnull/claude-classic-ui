---
name: claude-classic-ui
description: >-
  Claude Desktop 经典老版（1.x / 早期 claude.ai 暖羊皮纸与暖炭灰）设计系统与高保真复刻指南。
  当用户想复刻 Claude Desktop 经典界面、构建具有暖羊皮纸 (#FAF9F5) 与暖炭灰 (#262624) 质感的 AI 对话产品、
  实现 20px 圆角聊天输入框、左对齐全宽用户消息块、Artifacts 弹性分屏、Projects 项目空间、
  三档衬线字体切换，或需要按老版 Claude 美学审查和改造现有前端 UI 时使用。
license: MIT
metadata:
  author: wukongnotnull
  version: "2.0.0"
---

# claude-classic-ui

用于高保真复刻 **Claude Desktop 老版经典 UI（1.x 暖羊皮纸与暖炭灰时代）** 的完整设计系统与工程资产包。本 Skill 只保留纯正的老版经典暖纸色板，不混入 2.0+ 后期偏冷的雪花白/石墨黑与 12px 扁平紧凑风。

## 不可妥协的视觉铁律

1. **纯正暖纸色板，禁止冷白与死黑**：
   - 浅色主画布 `#FAF9F5`（`--cds-surface-1`），侧栏 `#F5F4ED`（`--cds-surface-0`），用户块 `#F0EEE6`（`--cds-bg-user-message`）；绝不用纯白 `#FFFFFF` 做页面背景。
   - 深色主画布 `#262624`，侧栏 `#1F1E1D`，输入框/卡片 `#30302E`，用户块 `#141413`；绝不用 `#000000`、`#0B0B0B` 或 `#151515` 做页面背景。
   - 禁止在组件里散落硬编码 HEX，一律使用 `var(--cds-*)` 语义令牌。
2. **陶土色克制使用**：`#D97757`（`--cds-clay`）与 `#C6613F`（`--brand` / `--cds-fill-brand`）仅用于品牌星芒、发送按钮、Thinking 脉冲、拖拽高亮与单视图至多一个主 CTA。
3. **经典几何与版式**：
   - 聊天输入框固定 **`20px`** 圆角（`--cds-radius-composer`）+ 三态双环弥散投影，不得缩成 `12px`。
   - 用户消息采用 **左对齐全宽版心暖灰块**（`18px` 圆角、左侧 `28px` 首字母圆头像、超 `300px` 渐隐折叠），不要做成右对齐窄气泡。
   - AI 助手回复 **零边框、零背景色** 直接落在画布上，默认消费 `var(--cds-font-prose)` 并支持 `[data-font="default" | "system" | "dyslexic"]` 三档字体切换。
   - 代码块在浅色下采用暖纸底 `#F5F4ED` + 暖调语法高亮，深色下采用暖炭底 `#141413`。
   - 左侧边栏默认宽 `288px`、行高 `38px`，收起后支持左边缘 `14px` 悬浮滑出浮层抽屉。
4. **单闭合边框原则（The 1-Border Rule）与自定义浮层**：从画布穿透到任意元素最多穿过 1 层闭合边框；20px 输入框、卡片、代码块、弹窗内部的 Secondary 与 Ghost 按钮必须 `border: 0`。辅助文字用 `--cds-text-secondary` / `--cds-text-muted`，禁止用 `opacity` 降弱文字。**禁止使用浏览器原生 `<select>` 下拉菜单**（会弹出刺眼的系统亮蓝高亮框），所有选择器一律用自定义 CDS Popover 浮层（`--cds-surface-popover` + `--cds-shadow-popover`）。
5. **Web 与桌面壳双栖自适应**：默认 Web 模式不渲染多余红绿灯；在 `[data-platform="macos-desktop"]` 或桌面宿主下自动开启 `45px` 拖拽带、`74px` 交通灯逆缩放避让与 `[data-window-active="false"]` 失焦柔化。
6. **零版权风险资产**：严禁引入商业 `.ttf`/`.otf`/`.woff2` 字体或 `.mp3`/`.wav` 音频文件；星芒用原创 12 瓣暖陶土 SVG 插槽，可选提示音仅用 Web Audio API 合成（音量 `<= 30%`）。

## 工作流

在目标项目中复刻或改造为经典 Claude UI 时，按以下 4 步执行：

1. **按需读取规范**：先查下表，只读取当前任务涉及的参考文档。
2. **引入三层样式与令牌**：将 `assets/tokens/` 下的样式表或 JSON 令牌复制到目标项目，按顺序引入：
   ```css
   @import "./claude-classic.css";            /* Layer 1: 核心令牌、明暗、三档字体、失焦态、细滚动条与关键帧 */
   @import "./claude-classic-prose.css";      /* Layer 2: 完整 Markdown 正文与双模暖调语法高亮 */
   @import "./claude-classic-components.css"; /* Layer 3: 5 大经典模块组件原语与桌面壳 */
   ```
   若目标项目使用 Tailwind CSS，一并参考 [assets/tokens/tailwind.classic.config.js](./assets/tokens/tailwind.classic.config.js)。
3. **装配组件并植入交互守卫**：参照 [references/design-system.md](./references/design-system.md) 构建界面，并按 [references/interaction-guards.md](./references/interaction-guards.md) 植入 CJK 500ms 输入法守卫、150ms 滚动图钉冷却锁、4px 拖拽死区、iframe 指针护盾与沙箱安全隔离。
4. **交付前校验**：运行校验脚本检查是否违反经典 UI 铁律：
   ```bash
   node ./scripts/verify-classic-ui.mjs <目标前端目录>
   ```
   也可在浏览器直接打开 [assets/preview/design-system-preview.html](./assets/preview/design-system-preview.html) 对照像素与交互质感。

## 按需读取索引

| 场景 | 读取文件 |
| --- | --- |
| 需要查看完整色板、排版、5 大模块布局（双态侧栏 / 对话流与 20px 输入框 / Artifacts 分屏 / Projects / Settings）与动效参数 | [references/design-system.md](./references/design-system.md) |
| 需要实现 CJK IME 500ms 守卫、150ms 滚动防抢夺、Artifacts 分割条拖拽与 50/50 吸附、长文件名中间截断或 Web Audio 轻提示音 | [references/interaction-guards.md](./references/interaction-guards.md) |
| 需要将纯 CSS 令牌或 Tailwind 配置直接接入目标工程 | [assets/tokens/claude-classic.css](./assets/tokens/claude-classic.css)、[assets/tokens/claude-classic-prose.css](./assets/tokens/claude-classic-prose.css)、[assets/tokens/claude-classic-components.css](./assets/tokens/claude-classic-components.css)、[assets/tokens/tailwind.classic.config.js](./assets/tokens/tailwind.classic.config.js) |
| 需要机器可读的完整设计令牌 JSON（用于脚本、Style Dictionary 或主题生成） | [assets/tokens/claude-classic.tokens.json](./assets/tokens/claude-classic.tokens.json) |
| 需要核对全场景视觉效果与交互行为参考实现 | [assets/preview/design-system-preview.html](./assets/preview/design-system-preview.html) |
| 需要校验 Skill 自身或审计目标项目是否符合经典 UI 规范 | [scripts/verify-classic-ui.mjs](./scripts/verify-classic-ui.mjs) |
