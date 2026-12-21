# 框架接入与字体加载

本 Skill 的交付物与框架无关：三层 CSS 提供全部视觉，交互守卫与键盘行为由你在目标框架里实现。下面每段只说明该框架下容易出错的地方。

## 通用做法

- 根元素上维护四个属性：`data-mode`（`light` / `dark`）、`data-font`（`default` / `system` / `dyslexic`）、`data-platform`（`web` / `macos-desktop`）、`data-window-active`（`true` / `false`）。主题切换只改属性，不要手写暗色覆盖。
- 组件用 `.cds-*` 类名与 `data-*` 状态属性，标记结构照抄 [组件画廊](../assets/preview/component-gallery.html)。
- 不要把 `.cds-*` 规则复制进组件作用域样式里再改；需要变体时加新的修饰类，并且只用 `var(--cds-*)`。

## React

- 状态用 `data-*` 属性表达，例如 `<div className="cds-thinking" data-open={open}>`。
- IME 守卫读 `e.nativeEvent.isComposing` 与 `e.keyCode === 229`；`compositionend` 的时间戳存在 `useRef` 里，不要放进 state。
- 滚动图钉的“最近一次用户滚动时间”和“是否钉住”同样放 `useRef`，否则每次流式更新都会触发重渲染。
- 流式输出时在 `useLayoutEffect` 里调用跟随逻辑，避免先绘制再跳动。
- 弹窗用 Portal 挂到 `document.body`，关闭时把焦点还给触发元素。
- 侧栏自动收起用 `matchMedia("(max-width: 900px)")` 监听，并记住“是自动收起还是用户手动收起”，只恢复前者。

## Vue

- `v-model` 在输入法合成期间不更新；发送键判断仍要自己拦 `isComposing` 与 `keyCode === 229`，不能依赖 `@keydown.enter` 修饰符。
- 单文件组件里不要给 `.cds-*` 写 `scoped` 覆盖；三层 CSS 在入口全局引入一次。
- 弹窗用 `<Teleport to="body">`。

## 图标与 12 瓣星芒

`assets/icons/sprite.svg`（由 `node scripts/build-icons.mjs` 生成）已打包全部 41 枚 Phosphor 图标（`#ph-*`）与原创 12 瓣陶土星芒（`#claude-classic-spark`，单文件源码也在 `assets/icons/claude-classic-spark.svg`），符号不带硬编码 `fill`，统一由 `.cds-icon` 与 `.cds-spark-icon` 的 `fill: currentColor` 继承颜色。

- **Vite / React / Vue（推荐内联注入）**：直接用 `?raw` 读取 `sprite.svg` 在应用根节点挂一次，随后任意组件即可写 `<svg className="cds-icon"><use href="#ph-copy" /></svg>` 或 `<svg className="cds-spark-icon"><use href="#claude-classic-spark" /></svg>`，离线与本地文件协议均可用。
- **静态资源托管**：也可复制到 `public/sprite.svg`，通过 `<use href="/sprite.svg#ph-copy" />` 引用（注意同源限制，`file://` 协议不可用）。

## Tailwind CSS

### Tailwind CSS v4（`@tailwindcss/vite` / CSS-first）

直接复制 `assets/tokens/tailwind.classic.v4.css`（生成物，包含 `@custom-variant dark` 与 `@theme inline` 映射），并用 CSS `@layer` 包裹三层样式表，避免无层组件规则压过 Tailwind 的 `@layer utilities`，也避免 `claude-classic.css` 中 `--radius-xs`..`--radius-2xl` 覆盖 Tailwind v4 默认命名空间：

```css
@import "tailwindcss";
@import "./styles/claude-classic.css" layer(base);
@import "./styles/claude-classic-prose.css" layer(components);
@import "./styles/claude-classic-components.css" layer(components);
@import "./styles/tailwind.classic.v4.css";
```

- `claude-classic-prose.css` 已显式声明 `.cds-prose ul / ol` 的 `list-style-type`，在 Tailwind Preflight 下不会丢失 Markdown 列表符号。
- 可直接使用 `bg-surface-1`、`text-ink-muted`、`rounded-composer`、`shadow-composer`、`font-prose` 等语义类，且在 `[data-mode="dark"]` 与 `.dark` 下自动响应。

### Tailwind CSS v3

- 把 `assets/tokens/tailwind.classic.config.js` 的 `theme.extend` 合并进项目配置，并照常引入三层 CSS。该文件同样是生成物。

### 通用约束

- 颜色、圆角、阴影类都映射到 `var(--cds-*)`，例如 `bg-surface-1`、`rounded-composer`、`shadow-composer`。
- 不要用 `rounded-xl`、`bg-white`、`bg-black`、`text-black/60` 这类绕过令牌的写法；`opacity` 修饰的文字色违反铁律 4。
- 校验脚本目前只检查 CSS 规则，查不到 JSX 里的 Tailwind 类名，这部分靠评审。

## Electron

- 窗口：`titleBarStyle: 'hiddenInset'`，并设置 `trafficLightPosition`（如 `{ x: 16, y: 16 }`），让红绿灯垂直居中落在 `45px` 顶栏与 `74px` 避让区内；窗口默认与最小尺寸参考 `claude-classic.runtime.json` 的 `layout.windowDefault` / `windowMin`；初始 `backgroundColor` 设为 `#FAF9F5`，并在切换明暗主题时同步更新 `BrowserWindow.setBackgroundColor`（`#FAF9F5` / `#262624`）与 `nativeTheme.themeSource`，避免白屏闪烁。
- 根元素设 `data-platform="macos-desktop"`。侧栏顶栏（`.cds-sidebar-top`）、聊天顶栏（`.cds-chat-header`）和 Artifacts 顶栏（`.cds-artifact-header`）都应挂 `.cds-desktop-drag-strip`，其中的可点击按钮与选择器加 `.cds-no-drag`。
- **红绿灯避让（展开态与收起态都要留位）**：桌面壳里的红绿灯由系统绘制，不要渲染 `.cds-traffic-light`（它只用于网页示意），只保留空的 `.cds-traffic-light-slot` 占位。**侧栏收起后，聊天顶栏 `.cds-chat-header-left` 同样要在展开按钮前放一个 `.cds-traffic-light-slot`**，防止展开按钮和标题撞进左上角红绿灯底下；监听 `enter-full-screen` / `leave-full-screen` 在全屏时把 `--cds-traffic-light-spacer` 归零，非全屏时按 `Math.round(74 / Math.min(zoom, 1))` 逆缩放。
- 监听 `BrowserWindow` 的 `focus` / `blur`，经 IPC 更新根元素的 `data-window-active`。
- macOS 下自定义菜单至少保留标准 `Edit`（`undo` / `redo` / `cut` / `copy` / `paste` / `selectAll`）角色，否则输入框里 `Cmd+C/V/A/Z` 会失效。
- Artifact 预览的 iframe 保持 `sandbox` 且不含 `allow-same-origin`。

## Tauri

- `tauri.conf.json` 里窗口设 `"titleBarStyle": "Overlay"` 与 `"hiddenTitle": true`。
- Tauri 不识别 `-webkit-app-region`，拖拽带元素要另加 `data-tauri-drag-region` 属性。
- 用 `getCurrentWindow().onFocusChanged(({ payload: focused }) => …)` 更新 `data-window-active`。
- macOS 上的 WebView 是 WebKit，输入法 `500ms` 合成后守卫在这里是必需的。

## 可参考的上游实现

上游 [`Caho1/open-claude-ui`](https://github.com/Caho1/open-claude-ui) 的 `code-examples/` 有 30 个 React 组件（MIT）。**只参考交互逻辑**：

| 需求 | 上游文件 |
| --- | --- |
| 流式滚动图钉 | `useClaudeScrollPinning.ts` |
| 分屏分割条 | `ArtifactsSplitPaneResizer.tsx` |
| 输入框与 IME | `ChatComposer.tsx` |
| Electron 主窗口 | `createClaudeMainWindow.ts` |

它们的令牌、色板与圆角属于新版客户端（冷白 `#fcfcfb`、黑 `#0b0b0b`、输入框约 `12px` 圆角），**不要照搬样式**；视觉一律以本 Skill 的三层 CSS 为准。

## 字体加载

三层 CSS 默认只声明回退栈，不加载任何网络字体，离线可用。回退栈里排在系统字体之前的名字都是可免费使用的开源字体（SIL OFL），装了就生效，没装就落到系统字体：

| 用途 | 开源字体 | 系统回退 |
| --- | --- | --- |
| AI 正文与问候语（衬线） | Newsreader、Source Serif 4；中文 Noto Serif SC | Georgia、宋体 |
| 界面与用户输入（无衬线） | Inter | 系统界面字体、苹方、微软雅黑 |
| 代码（等宽） | JetBrains Mono | SF Mono、Menlo、Consolas |
| 易读档 | OpenDyslexic、Atkinson Hyperlegible | 系统界面字体 |

想要更接近的衬线观感时，任选一种方式加载上表的开源字体：

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,400&display=swap" rel="stylesheet" />
```

- 用 `display=swap`，字体加载失败或被屏蔽时界面照常显示回退字体。
- 桌面应用或无法访问外网的环境，用包管理器安装对应的开源字体包并自托管；本仓库不分发任何字体文件。
- 回退栈首位的 `Anthropic Sans` / `Anthropic Serif` / `Anthropic Mono` 是商业字体，本 Skill 不提供也不要求；不要去找它们的字体文件。
