---
name: claude-classic-ui
description: >-
  以经典 Claude 暖羊皮纸色板为基础的对话界面设计系统。
  当用户想复刻 Claude 经典界面、构建具有暖羊皮纸 (#FAF9F5) 与暖炭灰 (#262624) 质感的 AI 对话产品、
  实现 20px 圆角聊天输入框、右对齐用户消息气泡与无边框 AI 回复、Artifacts 弹性分屏、Projects 项目空间、
  三档衬线字体切换，或需要按经典 Claude 美学审查和改造现有前端 UI 时使用。
  Use when asked to replicate the classic Claude UI, build a warm parchment chat UI,
  clone the old claude.ai look, or review a frontend against classic Claude design rules.
license: MIT
metadata:
  author: wukongnotnull
  version: "4.2.0"
---

# claude-classic-ui

一套 **以经典 Claude 暖羊皮纸色板为基础的再设计**（v4.2.0）：框架无关的规范、三层纯 CSS、图标、两个可交互预览页和一个校验脚本。

**定位**：它不是对某个真实客户端版本的逐像素复刻。
- **色板**取经典 claude.ai 的暖羊皮纸与暖炭灰（画布 `#FAF9F5`、输入框 `#FFFFFF` 已与 2025 年的公开截图核对一致）。
- **对话方式**参考最新 Claude：用户消息是右对齐的小气泡，AI 回复无边框直接落在画布上。
- **交互物理与桌面壳几何**取自上游 [`Caho1/open-claude-ui`](https://github.com/Caho1/open-claude-ui) 的 `docs/v1`。
- **复杂工作区结构**（层级菜单、标签页组与五向可停靠面板、双形态辅助面板、Code session split view）可按新版桌面客户端组织，颜色、圆角、阴影、字体与气泡几何仍以本 Skill 令牌与铁律为准。

每个数值的来源等级见 [references/provenance.md](./references/provenance.md)。

## 范围

| 档位 | 界面 | 状态 |
| --- | --- | --- |
| P0 | 侧栏、会话流、输入框、欢迎页、Artifacts、Projects、Settings、浮层原语（Popover / Menu / Tooltip / Toast / Dialog） | 已提供组件与预览 |
| P1 | Cmd+K 搜索、会话菜单与就地重命名、消息编辑与分支导航、引用块、`+` 附件菜单、分享弹窗、语言选择弹窗、空态/错误态 | 已提供组件与预览；全部由 P0 原语组合，来源等级为“推断” |
| P2 | 层级菜单、标签页组、可停靠面板、入口列表、浮层面板、可排序分区、Code session split view | 已提供组件与预览；交互结构参考新版客户端，数值复用已有令牌，来源等级为“推断” |
| 范围外 | 登录/引导、计费/套餐、语音、快捷输入窗口、Connectors 管理页、手机版布局、Windows 标题栏 | 不提供规范。用户要求时如实说明，不要臆造“经典样式” |

宿主只保证 Web 与 macOS 桌面壳。窗口宽度小于 `900px` 时侧栏自动转为收起加左边缘浮层。

## 不可妥协的视觉铁律

本节是铁律的唯一正文；其他文档只做展开。

1. **纯正暖纸色板，禁止冷白与死黑**
   - 浅色：主画布 `#FAF9F5`（`--cds-surface-1`），侧栏 `#F5F4ED`（`--cds-surface-0`），用户块 `#F0EEE6`（`--cds-bg-user-message`）。绝不用纯白 `#FFFFFF` 做页面背景。
   - 深色：主画布 `#262624`，侧栏 `#1F1E1D`，输入框/卡片 `#30302E`，用户块 `#141413`。绝不用 `#000000`、`#0B0B0B` 或 `#151515` 做页面背景。
   - 组件里不写硬编码 HEX，一律用 `var(--cds-*)` 语义令牌。
2. **唯一强调色为陶土色，新增用色先预览确认**：本 Skill 唯一的强调色是 `#D97757`（`--cds-clay`）与 `#C6613F`（`--brand` / `--cds-fill-brand`），没有蓝色强调色。已确认的默认位置包括：品牌星芒、发送按钮、Thinking 脉冲、拖拽高亮、键盘焦点环、菜单选中项、开启态拨动开关（Switch），以及 Claude 动作/推进型 CTA。按钮按语义分层：Claude 动作/推进型 CTA 用陶土 Primary；Create、Save、Done 等对象管理或表单主确认用反色 Strong；Cancel、Copy link 等取消与 utility 操作用 Secondary/Ghost。不限制在其他界面元素上使用陶土色，但**每次在新的位置使用陶土色时，必须先生成视觉预览让用户确认，确认后再写入定稿**。普通正文超链接默认仍用墨色加下划线。
3. **经典几何与版式**
   - 聊天输入框固定 `20px` 圆角（`--cds-radius-composer`）加三态阴影，不得缩成 `12px`。
   - 用户消息是右对齐的暖灰气泡：宽度随内容、最宽为版心的 `85%`、`18px` 圆角、不带头像，超过 `300px` 渐隐折叠；气泡下方右对齐一行时间与图标操作。不要做成全宽色块，也不要放到左侧。
   - AI 回复下方左对齐一行图标操作与时间。
   - AI 回复零边框、零背景，直接落在画布上；正文绑定 `var(--cds-font-prose)`，响应 `[data-font="default" | "system" | "dyslexic"]`。
   - 代码块浅色用暖纸底 `#F5F4ED`，深色用暖炭底 `#141413`，配暖调语法高亮。
   - 侧栏宽 `288px`、条目高 `38px`；收起后由左边缘 `14px` 感应带滑出浮层抽屉。
4. **单闭合边框原则**：从画布到任意元素最多穿过 1 层闭合边框。输入框、卡片、代码块、弹窗内部的 Secondary 与 Ghost 按钮必须 `border: 0`。辅助文字用 `--cds-text-secondary` / `--cds-text-muted`，不用 `opacity` 降弱。不用浏览器原生 `<select>`，选择器一律用 Popover。
5. **Web 与桌面壳双栖**：默认 Web 模式不渲染红绿灯；`[data-platform="macos-desktop"]` 下启用 `45px` 拖拽带与 `74px` 交通灯避让；支持 `[data-window-active="false"]` 失焦柔化。
6. **零版权风险资产**：不引入商业 `.ttf` / `.otf` / `.woff2` 字体或 `.mp3` / `.wav` 音频。星芒用原创 12 瓣 SVG，图标用 Phosphor（MIT），提示音只用 Web Audio 合成（音量 `<= 30%`）。

## 工作流

1. **按需读取规范**：查下方索引，只读当前任务涉及的文件。
2. **引入三层样式**：把 `assets/tokens/` 下的三个样式表复制到目标项目，按顺序引入。
   ```css
   @import "./claude-classic.css";            /* Layer 1: 令牌、明暗、三档字体、失焦态、滚动条、关键帧 */
   @import "./claude-classic-prose.css";      /* Layer 2: Markdown 正文与暖调语法高亮 */
   @import "./claude-classic-components.css"; /* Layer 3: 全部 .cds-* 组件与桌面壳 */
   ```
   Tailwind CSS v4 项目请按 `@layer` 引入并叠加生成的 `tailwind.classic.v4.css`（详见 [references/framework-integration.md](./references/framework-integration.md)）。`claude-classic.css` 是令牌唯一真源；`claude-classic.tokens.json`、`tailwind.classic.config.js` 与 `tailwind.classic.v4.css` 是生成物，不要手改。
3. **装配组件与图标**：照 [组件画廊](./assets/preview/component-gallery.html) 的标记结构使用 `.cds-*` 类，不要另写同类样式。图标与 12 瓣星芒直接复用 `assets/icons/sprite.svg`（或单文件 `assets/icons/*.svg`，含 `claude-classic-spark.svg`）。
4. **植入交互守卫与键盘行为**：按 [references/interaction-guards.md](./references/interaction-guards.md) 与 [references/a11y.md](./references/a11y.md) 实现。
5. **交付前校验**：
   ```bash
   node ./scripts/verify-classic-ui.mjs <目标前端目录>
   ```
   静态校验只能检查样式规则，无法证明交互正确。再逐条过一遍下面的人工验收清单。

## 套用新版客户端的结构

需要做双模式工作区、多级菜单、可拆分停靠的标签页面板、右侧辅助信息面板或多个 Code session 并排的 split view 时，信息结构与交互组织可以照新版桌面客户端设计，直接使用 P2 的 `.cds-menu-sub`、`.cds-dock-layout` / `.cds-tabstrip`、`.cds-side-panel`、`.cds-session-split-*` 等组件。颜色、圆角、阴影、三档字体、`20px` 输入框和 `18px` 右对齐用户气泡仍严格遵守上方六条铁律，不借用新版色值或尺寸。结构与组件的对应关系见 [references/modern-shell.md](./references/modern-shell.md)，完整桌面原型见 [`examples/claude-app`](./examples/claude-app)。

## 人工验收清单

静态脚本查不到的行为，交付前在浏览器里逐项确认：

- [ ] 中文输入法选词时按 Enter 不会发送；Safari / WebKit 壳里选词上屏后 `500ms` 内的 Enter 也不会发送。
- [ ] 流式输出时停在底部会自动跟随；滚轮或触摸上滑后不再被拉回底部。
- [ ] 分割条拖动 `4px` 以内不触发；拖动中鼠标经过 iframe 不卡住；双击复位 `50/50`。
- [ ] 超过 `300px` 的用户消息折叠并可展开。
- [ ] 代码复制后的“已复制”状态约 `2.5s` 后复原。
- [ ] 侧栏收起后，鼠标贴近左边缘能滑出浮层。
- [ ] 菜单可用方向键移动、Esc 关闭并归还焦点；弹窗内 Tab 不会跑到弹窗外。
- [ ] 子菜单可用左右方向键进出，根层单键快捷键生效，开关项切换不关闭菜单。
- [ ] 标签页可移到其他停靠区，非侧面板的空停靠区会消失，侧面板清空后显示入口列表。
- [ ] Code session split view 中点击列会切换焦点列；分割条 4px 内不触发、ArrowLeft / ArrowRight 每次调整 16px、双击或 Enter 复位；expand/restore 正确隐藏与恢复列，每列 Activity panel 与 side panel 互不影响。
- [ ] Cmd/Ctrl+K 打开搜索，输入即过滤，方向键选择、Enter 打开；重命名时 Enter 保存、Esc 取消；删除会话前有二次确认。
- [ ] 语言选择弹窗打开后焦点在搜索框；输入即按本地名/英文名/代码过滤，↓ 进入列表，方向键按网格行列移动，Enter/Space 选中并关闭。
- [ ] 编辑消息保存后出现分支导航，计数正确，到头时按钮禁用。
- [ ] 窗口缩到 `900px` 以下侧栏自动收起，放宽后恢复；用户手动收起的不自动展开。
- [ ] 计时、Token 数、百分比变化时数字不抖动（`tabular-nums`）。
- [ ] 长文件名中间截断，扩展名完整。
- [ ] 系统开启“减少动态效果”后动画停止。
- [ ] 浅色、深色、三档字体、窗口失焦四种状态下都检查过一遍。

## 按需读取索引

| 场景 | 读取文件 |
| --- | --- |
| 色板、排版、圆角、阴影、五大模块布局与动效参数 | [references/design-system.md](./references/design-system.md) |
| 某个数值是否可以调整、来自哪里 | [references/provenance.md](./references/provenance.md) |
| IME 守卫、滚动图钉、分割条拖拽、中间截断、提示音、iframe 沙箱 | [references/interaction-guards.md](./references/interaction-guards.md) |
| 菜单、弹窗、Tooltip、停靠标签页、辅助面板与 session split view 的键盘与 ARIA 约定 | [references/a11y.md](./references/a11y.md) |
| 用经典暖纸色板套新版客户端的信息结构（层级菜单、停靠标签页、辅助面板、session split view） | [references/modern-shell.md](./references/modern-shell.md) |
| 接入 React / Vue / Tailwind / Electron / Tauri，字体加载 | [references/framework-integration.md](./references/framework-integration.md) |
| 每个组件的标记结构与全部状态 | [assets/preview/component-gallery.html](./assets/preview/component-gallery.html) |
| 整体场景与交互参考实现 | [assets/preview/design-system-preview.html](./assets/preview/design-system-preview.html) |
| 机器可读令牌（生成物） | [assets/tokens/claude-classic.tokens.json](./assets/tokens/claude-classic.tokens.json) |
| 校验 Skill 自身或审计目标项目 | [scripts/verify-classic-ui.mjs](./scripts/verify-classic-ui.mjs) |
