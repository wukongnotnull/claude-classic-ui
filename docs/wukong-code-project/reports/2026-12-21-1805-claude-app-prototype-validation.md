# Claude App 原型盲测与 Skill 验证报告

- **日期**：2026-12-21
- **被测 Skill 版本**：`claude-classic-ui` `3.1.0`
- **原型目录**：`examples/claude-app/`
- **技术栈**：React 19 + Vite 6 + TypeScript 5.7 + Tailwind CSS 4（`@tailwindcss/vite`），零第三方组件库与图标库（未引入 shadcn / Radix / lucide）
- **验证方式**：由全新上下文的子代理仅凭仓库内 [SKILL.md](../../../SKILL.md) 及按需索引的规范与资产从零编写原型；主会话作为独立验收方，执行静态校验、无头浏览器逐项核对人工验收清单、人工看图审阅，并复核子代理的摩擦日志。
- **跟踪 Issue**：https://github.com/wukongnotnull/claude-classic-ui/issues/2

## 1. 总体结论

**Skill 的视觉体系与核心交互规范已经能支撑独立 Agent 一次产出高度可用的经典暖纸风格 Claude 应用**。全新子代理在不读任何会话历史的情况下，首次生成的原型在浅色暖羊皮纸、深色暖炭灰、右对齐用户气泡、无边框衬线 AI 正文、20px 输入框、Artifacts 弹性分屏、Projects、Settings、Cmd+K 搜索等全部主界面上均与设计系统高度一致。

同时，这次盲测**精确暴露了 5 类 Skill 本体缺口**（集中在 Tailwind CSS 4 适配、图标与品牌星芒的框架侧分发、`verify-classic-ui.mjs` 误报、少量缺失的 `.cds-*` 布局原语，以及少量过时注释/过渡细节）。这些缺口后续应修在 Skill 文档与资产里，而不是靠下游项目自己绕路。

## 2. 自动化与逐项验收结果

### 2.1 构建与静态校验

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 原型类型检查与构建 | `cd examples/claude-app && npm run build` | **PASS**（0 错误，CSS 59.66 kB / JS 331.37 kB） |
| 目标项目静态校验 | `node scripts/verify-classic-ui.mjs examples/claude-app` | **PASS**（0 硬违规；4 条 `WARN` 全部为对复制进去的 `claude-classic.css` 自身的误报） |
| Skill 仓库自检 | `npm run verify` | **PASS**（170 CSS vars 闭合） |
| Skill 仓库单测 | `npm test` | **PASS**（47/47 通过） |

### 2.2 视觉铁律实测（Playwright 无头 Chromium）

| 铁律 | 实测数据 | 结论 |
| --- | --- | --- |
| 浅色暖纸色板 | 画布 `#FAF9F5`、侧栏 `#F5F4ED`、用户气泡 `#F0EEE6`、代码块 `#F5F4ED` | PASS |
| 深色暖炭色板 | 画布 `#262624`、侧栏 `#1F1E1D`、输入框 `#30302E`、用户气泡与代码块 `#141413` | PASS |
| 几何与版式 | 侧栏 `288px`、输入框圆角 `20px`、用户气泡圆角 `18px` 且右对齐（最宽 `85%`）、AI 正文零背景零边框、无横向溢出 | PASS |
| 单闭合边框 | 零原生 `<select>`；输入框内部按钮均 `border: 0` | PASS |

### 2.3 `SKILL.md` 人工验收清单（14 项逐条核对）

| # | 清单项 | 结果 | 验证说明 |
| --- | --- | --- | --- |
| 1 | 中文输入法选词 Enter 不发送；WebKit 500ms 内 Enter 不发送 | **PASS** | `isComposing=true` 拦截；模拟 WebKit `navigator.vendor` 后 `compositionend` 500ms 内拦截，超时后正常发送 |
| 2 | 流式输出自动贴底；滚轮上滑脱离图钉不被拉回 | **PASS** | 贴底 `bottomBefore=0`；上滑至 `scrollTop=1548` 后 700ms 内保持 `1548` |
| 3 | 分割条 4px 死区、拖动时 iframe 护盾、双击复位 50/50、安全 sandbox | **PASS** | 3px 拖动无变化；120px 拖动触发 `data-pane-dragging="true"`；双击复位 `0.50`；`sandbox="allow-scripts"` |
| 4 | 超 300px 用户消息折叠并可展开 | **PASS** | 折叠态 `300px`，点 `Show more` 展开至 `741.5px` |
| 5 | 代码复制“已复制”约 2.5s 后复原 | **PASS** | `Copy code -> Copied -> Copy code` |
| 6 | 侧栏收起后鼠标贴近左边缘滑出浮层 | **PASS** | `data-collapsed="true"` 下移至 `x=4` 触发 `data-hover-open="true"` |
| 7 | 菜单方向键/Esc 归还焦点；弹窗内 Tab 焦点陷阱 | **PASS** | `ArrowDown` 命中 `menuitemradio`，`Esc` 归还触发器；弹窗内循环 Tab 无逃逸 |
| 8 | Cmd/Ctrl+K 搜索、方向键/Enter 打开；重命名 Enter/Esc；删除二次确认 | **PASS** | 过滤 `IME` 并 Enter 打开；Esc 撤销重命名、Enter 保存；删除弹出 `alertdialog` |
| 9 | 编辑消息保存后出现分支导航，计数准确且边界禁用 | **PASS** | 保存后显示 `2 / 2`，上一页可点、下一页禁用 |
| 10 | `<900px` 自动收起且放宽恢复；用户手动收起不自动展开 | **PASS** | 800px 自动收起 -> 1440px 恢复；手动收起经历 800px -> 1440px 保持收起 |
| 11 | 计时、配额、计数启用 `tabular-nums` | **PASS** | 计算样式命中 `tabular-nums` |
| 12 | 长文件名中间截断且保留扩展名 | **PASS** | `.cds-mid-truncate__stem` + `.cds-mid-truncate__ext` 正常渲染（如 `claude_clas....md`、`warm_parc....png`） |
| 13 | 开启 `prefers-reduced-motion: reduce` 后停止动画 | **部分通过** | `.cds-spark-icon` 等动画归零（`0s`），但 Skill CSS 未覆盖 `.cds-composer` 等容器的 `transition-duration`（仍为 `0.22s`） |
| 14 | 浅色、深色、三档字体、窗口失焦四种状态 | **PASS** | 全部切换生效；`data-font="dyslexic"` 命中易读字体栈，`data-window-active="false"` 柔化陶土色 |

### 2.4 视觉截图审阅

8 张 2x 截图已保存至桌面 `~/Desktop/claude-classic-ui-shots/prototype-eval/`：

- `01-chat-light.png`：浅色主会话（右对齐气泡、分支计数、Thinking 折叠条、衬线正文、暖调表格、引用药丸、20px 输入框）
- `02-chat-dark-artifacts.png`：深色主会话 + Artifacts 50/50 分屏（暖炭灰层级、暖调代码高亮、沙箱预览与版本切换）
- `03-welcome-light.png`：欢迎页空态（12 瓣陶土星芒、衬线问候、居中输入框与推荐提示词胶囊）
- `04-projects-light.png`：Projects 双栏视图（项目切换、自定义指令、知识配额条与中间截断附件卡片）
- `05-settings-modal.png`：Settings 弹窗（明暗切换、三档字体、Web Audio 提示音、窗口失焦预览、MCP 状态、嵌套删除确认）
- `06-cmdk-search.png`：Cmd/Ctrl+K 搜索面板（顶部对齐、实时过滤、分组列表）
- `07-collapsed-flyout.png`：侧栏收起后左边缘悬停滑出的圆角浮层抽屉
- `08-window-inactive-dyslexic.png`：易读字体档 + `[data-window-active="false"]` 失焦陶土柔化态

## 3. 发现的 Skill 缺陷清单（按优先级排序）

以下均为本轮验证直接暴露出的 **Skill 本体缺口**（后续应修在 Skill 的规范、脚本与资产中）：

### P0（高优先：阻塞或静默破坏 Tailwind 4 / 现代框架接入）

1. **Tailwind CSS 4 接入缺口（3 处）**
   - `assets/tokens/tailwind.classic.config.js` 是 Tailwind v3 的 CommonJS 配置，在 Tailwind v4（`@tailwindcss/vite`）下不可直接使用；[references/framework-integration.md](../../../references/framework-integration.md) 缺少 Tailwind v4 的 `@theme`、`@custom-variant dark` 和 `@layer` 引入示例。
   - `assets/tokens/claude-classic-prose.css` 未给 `.cds-prose ul` / `.cds-prose ol` 声明 `list-style-type: disc` / `decimal`。在 Tailwind v4 Preflight（`ol, ul { list-style: none }`）下，**所有 Markdown 列表的圆点与编号都会静默消失**，下游开发者必须自行打补丁。
   - `assets/tokens/claude-classic.css` 定义了未加前缀的 `--radius-xs` 至 `--radius-2xl`，与 Tailwind v4 内置 `--radius-*` 命名空间冲突；若直接按 `SKILL.md` 无 `@layer` 方式 `@import`，三层 CSS 还会压过 Tailwind v4 的 `@layer utilities`。

2. **图标与 12 瓣星芒的框架分发缺口**
   - `scripts/build-icons.mjs` 只能回填仓库内两个预览 HTML，没有产出独立的 `assets/icons/sprite.svg` 或供 React/Vue 消费的映射文件。
   - **原创 12 瓣陶土星芒 `#claude-classic-spark` 甚至不在 `assets/icons/` 中**，只内联在两个预览页 HTML 里；下游框架应用只能从预览页源码里手工抠出 SVG path。

### P1（中优先：校验误报与高频缺失组件原语）

3. **`verify-classic-ui.mjs` 对下游项目误报 Skill 自身的 `claude-classic.css`**
   - `SKILL.md` 工作流要求先复制 `claude-classic.css` 到目标项目，再运行 `verify-classic-ui.mjs <目录>`。
   - 但 `auditTarget()` 没有像 `verifySelf()` 那样跳过 Layer 1 令牌文件，导致任何遵照文档接入的下游项目都会在 `:root`、`.dark`、`0%, 100%`、`50%` 上收到 4 条陶土色误报 `WARN`。

4. **多处常用结构缺少 `.cds-*` 原语，迫使下游手写 CSS 或内联样式**
   - **应用外壳容器**：`claude-classic-components.css` 没有外壳类（预览页在 `<style>` 里写了 `.shell-frame`），原型不得不自建 `.app-shell`。
   - **Dialog 内部骨架**：缺少 `.cds-dialog-header`、`.cds-dialog-body`、`.cds-dialog-footer`（预览页全靠内联 `style` 撑开间距与分割线）。
   - **Thinking 折叠箭头旋转**：缺少 `.cds-thinking[data-open="false"]` 下箭头旋转的 CSS 规则（预览页靠 JS 改内联 `transform`）。
   - **赞/踩按钮激活态**：`.cds-btn--ghost[aria-pressed="true"]` 没有选中态视觉样式。
   - **多项目切换样式**：只定义了单项目详情网格 `.cds-projects-grid`，未定义多项目切换入口。

### P2（低–中优先：细节打磨与交互边界）

5. **规范与 CSS 遗留细节**
   - `assets/tokens/claude-classic.css` 第 32–40 行重复声明了两次 `--cds-traffic-*` 变量；`claude-classic.css:84` 与 `claude-classic-components.css:154` 仍残留 3.1 之前的“Left-aligned full-width user block”旧注释。
   - `prefers-reduced-motion: reduce` 仅覆盖了部分元素动画，未对 `.cds-composer`、`.cds-sidebar`、`.cds-thinking__grid` 的 `transition-duration` 归零。
   - 侧栏收起后的左边缘浮层（`left: 8px; z-index: 40`）会盖住顶栏展开按钮，规范未说明在浮层展开态如何钉回侧栏，也未说明 `<900px` 窄屏点击侧栏按钮应展开浮层而非强行挤占 288px。
   - `.cds-popover-menu` 默认向上弹出，在 Welcome / Projects 页顶部附近容易接近视口上沿；`references/interaction-guards.md` 缺少 `>300px` 用户消息高度测量与折叠的参考实现。

## 4. 原型自身的两处小问题（未手工改原型，如实记录）

按既定验收原则，本轮不手改原型掩盖问题，以下为子代理代码自身的两处小瑕疵：

1. `examples/claude-app/src/index.css:33` 写了自引用变量 `--radius-card: var(--radius-card);`（笔误，实际卡片走的是 `.cds-*` 令牌未受影响）。
2. `navigator.clipboard?.writeText(...)` 未加 `.catch(() => {})`，在无剪贴板写权限的无头浏览器里会触发未捕获的 `NotAllowedError`（在常规浏览器点击下正常）。
