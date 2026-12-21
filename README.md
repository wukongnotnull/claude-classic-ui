# claude-classic-ui

符合 **Agent Skills 开放规范** 的设计系统 Skill，用于高保真复刻 **Claude Desktop 老版经典 UI（1.x / 早期 `claude.ai` 暖羊皮纸与暖炭灰时代）**。

> **核心视觉锚点**：浅色暖羊皮纸 `#FAF9F5` / `#F5F4ED` / `#F0EEE6`，深色暖炭灰 `#262624` / `#1F1E1D` / `#30302E`，陶土橙 `#D97757` / `#C6613F`，`20px` 圆角输入框，左对齐全宽暖灰用户块（带 `28px` 头像），暖纸代码块，三档衬线字体切换，以及双态悬浮侧栏与 Artifacts 弹性分屏。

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

## 本地直接预览样板

无需安装任何依赖，直接用浏览器打开即可交互体验全部 5 大经典模块（浅色羊皮纸 / 深色暖炭灰、三档字体、Web/macOS 双栖壳、失焦态、边缘悬浮侧栏、Artifacts 拖拽分屏与双击 `50/50` 复位、Projects、Settings 与灯箱）：

```bash
open assets/preview/design-system-preview.html
```

---

## 目录结构（标准 Agent Skill 布局）

```text
claude-classic-ui/
├── SKILL.md                                # Skill 入口（YAML frontmatter + 视觉铁律 + 工作流 + 按需索引）
├── README.md                               # 安装与使用说明
├── LICENSE                                 # MIT 许可证
├── AGENTS.md                               # 仓库协作铁律
├── references/                             # 按需加载的详细规范（渐进式披露）
│   ├── design-system.md                    # 完整色板、排版、5 大模块布局与动效规范
│   └── interaction-guards.md               # CJK IME / 滚动锁 / 分屏 / 中间截断 / Web Audio 参考实现
├── assets/                                 # 可直接复用的零构建前端资产
│   ├── tokens/
│   │   ├── claude-classic.css              # Layer 1: 核心令牌、明暗双模、三档字体、失焦态、细滚动条
│   │   ├── claude-classic-prose.css        # Layer 2: 完整 Markdown 正文与双模暖调语法高亮
│   │   ├── claude-classic-components.css   # Layer 3: 5 大模块组件原语与桌面壳
│   │   ├── claude-classic.tokens.json      # 机器可读全量设计令牌 JSON
│   │   └── tailwind.classic.config.js      # Tailwind CSS 主题扩展配置
│   └── preview/
│       └── design-system-preview.html      # 独立全场景可交互预览样板
└── scripts/
    └── verify-classic-ui.mjs               # 零依赖校验脚本（支持 Skill 自检与目标项目审计）
```

---

## 校验命令

```bash
# 1. 校验本 Skill 的 frontmatter、链接、CSS 变量与合规性
node scripts/verify-classic-ui.mjs

# 2. 审计任意目标前端项目是否违反经典 Claude UI 铁律
node scripts/verify-classic-ui.mjs /path/to/your-app/src
```

---

## 致谢与合规

- 设计令牌与交互物理学溯源参考自开源研究项目 [`Caho1/open-claude-ui`](https://github.com/Caho1/open-claude-ui)（MIT License）。
- 本仓库采用 Clean-Room 实现：**零商业二进制字体与录音文件**，采用免费开源字体 + 系统回退栈、原创 12 瓣放射星芒 SVG 插槽与 Web Audio 纯代码合成轻提示音。
- 本项目基于 [MIT License](./LICENSE) 开源。
