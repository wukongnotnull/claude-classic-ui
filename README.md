# claude-classic-ui

符合 **Agent Skills 开放规范** 的设计系统 Skill（`v4.0.0`），提供一套 **以经典 Claude 暖羊皮纸色板为基础的对话界面再设计**：色板取经典版，对话方式参考最新 Claude，并支持用经典暖纸色板承载新版桌面客户端的工作区结构（层级菜单、标签页组与五向可停靠面板、双形态辅助面板），不是对某个真实版本的逐像素复刻。

> **核心视觉锚点**：浅色暖羊皮纸 `#FAF9F5` / `#F5F4ED` / `#F0EEE6`，深色暖炭灰 `#262624` / `#1F1E1D` / `#30302E`，陶土橙 `#D97757` / `#C6613F`，`20px` 圆角输入框，右对齐暖灰用户气泡与无边框 AI 回复，暖纸代码块，三档字体切换，双态悬浮侧栏与 Artifacts 弹性分屏。

---

## 安装到你的 AI Coding Agent

### 方式一：使用通用 Skills CLI（推荐，自动适配多客户端）

```bash
npx skills add wukongnotnull/claude-classic-ui
```

### 方式二：按客户端手动克隆

```bash
# Claude Code
git clone https://github.com/wukongnotnull/claude-classic-ui ~/.claude/skills/claude-classic-ui

# Antigravity (Gemini)
git clone https://github.com/wukongnotnull/claude-classic-ui ~/.gemini/config/skills/claude-classic-ui

# OpenAI Codex
git clone https://github.com/wukongnotnull/claude-classic-ui ~/.codex/skills/claude-classic-ui

# Cursor（项目级或全局）
git clone https://github.com/wukongnotnull/claude-classic-ui .cursor/skills/claude-classic-ui
```

安装完成后，只要在对话中提到“复刻 Claude 经典 UI”、“用老版 Claude 暖羊皮纸风格做聊天界面”或直接调用 `claude-classic-ui`，Agent 就会自动按需加载规范、引入三层 CSS 令牌并执行交付前校验。

---

## 本地直接预览

无需安装依赖，用浏览器直接打开：

```bash
open assets/preview/design-system-preview.html   # 整体场景：会话、欢迎页、Projects、Artifacts 分屏、Settings
open assets/preview/component-gallery.html       # 组件画廊：每个 .cds-* 组件的浅色与深色状态
```

---

## 目录结构

```text
claude-classic-ui/
├── SKILL.md                                # Skill 入口：范围、铁律、工作流、人工验收清单、按需索引
├── AGENTS.md                               # 本仓库的贡献规则
├── references/                             # 按需加载的详细规范
│   ├── design-system.md                    # 色板、排版、圆角、阴影、模块布局与动效
│   ├── provenance.md                       # 每组数值的来源等级
│   ├── interaction-guards.md               # IME / 滚动图钉 / 分屏 / 中间截断 / 提示音参考实现
│   ├── a11y.md                             # 菜单、弹窗、Tooltip、停靠标签页与辅助面板的键盘与 ARIA 约定
│   ├── modern-shell.md                     # 用经典色板套新版客户端结构的组件映射与令牌边界
│   └── framework-integration.md            # React / Vue / Tailwind / Electron / Tauri 接入与字体加载
├── assets/
│   ├── tokens/
│   │   ├── claude-classic.css              # Layer 1：令牌唯一真源、明暗、三档字体、失焦态、滚动条
│   │   ├── claude-classic-prose.css        # Layer 2：Markdown 正文与暖调语法高亮
│   │   ├── claude-classic-components.css   # Layer 3：全部 .cds-* 组件与桌面壳
│   │   ├── claude-classic.runtime.json     # CSS 无法表达的运行时常量（弹簧、提示音、守卫阈值）
│   │   ├── claude-classic.tokens.json      # 生成物：机器可读令牌
│   │   ├── tailwind.classic.config.js      # 生成物：Tailwind v3 主题扩展
│   │   └── tailwind.classic.v4.css         # 生成物：Tailwind v4 @theme 桥接
│   ├── icons/                              # Phosphor 图标（MIT）、claude-classic-spark.svg 与生成的 sprite.svg
│   └── preview/
│       ├── design-system-preview.html      # 整体场景预览
│       └── component-gallery.html          # 组件画廊
├── scripts/
│   ├── verify-classic-ui.mjs               # 零依赖校验：Skill 自检与目标项目审计
│   ├── build-tokens.mjs                    # 从 CSS 生成 JSON 与 Tailwind 配置
│   └── build-icons.mjs                     # 把图标内联进预览页
└── tests/                                  # 脚本单测与预览页行为检查（仅本仓库开发用）
```

---

## 校验命令

```bash
# 审计任意目标前端项目是否违反经典 UI 铁律（零依赖）
node scripts/verify-classic-ui.mjs /path/to/your-app/src

# 校验本 Skill 自身
node scripts/verify-classic-ui.mjs
```

审计只做静态样式检查，无法证明交互守卫是否正确；交互请按 `SKILL.md` 的人工验收清单确认。

维护本仓库时另需：

```bash
npm install && npm test    # 行为检查需要 Playwright 的 Chromium
```

---

## 致谢与合规

- 交互物理与桌面壳几何参考自开源研究项目 [`Caho1/open-claude-ui`](https://github.com/Caho1/open-claude-ui)（MIT License）；色板取自其记录的品牌 21 阶暖灰。各数值的来源等级见 [references/provenance.md](./references/provenance.md)。
- 图标来自 [Phosphor Icons](https://phosphoricons.com)（MIT License，许可证见 `assets/icons/LICENSE-phosphor.txt`）。
- 本仓库不含商业字体与录音文件：字体用开源字体加系统回退栈，星芒为原创 12 瓣 SVG，提示音由 Web Audio 代码合成。
- 本项目与 Anthropic 无隶属关系。基于 [MIT License](./LICENSE) 开源。
