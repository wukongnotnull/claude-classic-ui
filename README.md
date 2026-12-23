<div align="center">

# claude-classic-ui

<br>

> **把经典 Claude 的暖羊皮纸界面，蒸馏成可复用的设计系统 Skill** <br>

[![License: MIT](https://img.shields.io/badge/License-MIT-orange.svg)](LICENSE)
[![Claude Code](https://img.shields.io/badge/Claude%20Code-Skill-blueviolet)](https://claude.ai/code)
[![Skills](https://img.shields.io/badge/skills.sh-Compatible-green)](https://skills.sh)

<br>

**经典 Claude 的暖纸色板，** <br>
**新版 Claude 的会话骨架，** <br>
**结果：一套可安装、可校验、可复用的 UI Skill。**

<br>

不是某个真实客户端版本的逐像素复刻，<br>
而是把暖羊皮纸色板、右对齐气泡、无边框 AI 回复与桌面工作区结构，<br>
沉淀成 Agent 能直接执行的三层 CSS 令牌、组件规范与校验脚本。

---

**快捷导航**

[使用演示](#使用演示) | [快速安装](#快速安装) | [本地预览](#本地预览) | [核心能力](#核心能力) | [设计系统结构](#设计系统结构) | [仓库结构](#仓库结构) | [校验命令](#校验命令) | [关于我](#关于我)

</div>

---

## 使用演示

用户一句话，Agent 按需加载规范并输出可运行界面：

```text
用户      ❯ 用经典 Claude 暖羊皮纸风格做一个 AI 对话界面

Agent     ❯ 【claude-classic-ui 执行中】
            ✓ 读取 SKILL.md 与 design-system / provenance
            ✓ 引入三层 CSS 令牌：tokens → prose → components
            ✓ 复用 .cds-* 组件与 Phosphor 图标 sprite
            ✓ 植入 IME、滚动图钉、分割条与键盘守卫
            ✓ 运行 verify-classic-ui 静态审计
            ✓ 按人工验收清单检查浅色 / 深色 / 三档字体 / 失焦态

            产出：暖羊皮纸画布 + 20px 圆角输入框
                  右对齐暖灰用户气泡 + 无边框 AI 回复
                  暖纸代码块 + 可停靠工作区面板
```

> **核心视觉锚点**：浅色暖羊皮纸 `#FAF9F5` / `#F5F4ED` / `#F0EEE6`，深色暖炭灰 `#262624` / `#1F1E1D` / `#30302E`，陶土橙 `#D97757` / `#C6613F`，`20px` 圆角输入框，右对齐暖灰用户气泡与无边框 AI 回复，暖纸代码块，三档字体切换，双态悬浮侧栏与 Artifacts 弹性分屏。

---

## 快速安装

### 技术人员

同一份 `SKILL.md` 可在 Claude Code、Cursor、Codex、Antigravity 等宿主上使用，差别只是发现目录。推荐使用通用 Skills CLI：

```bash
npx skills add wukongnotnull/claude-classic-ui
```

也可以按客户端手动克隆：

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

安装完成后，在 Agent 的对话框中说：

```markdown
> 复刻 Claude 经典 UI
> 用老版 Claude 暖羊皮纸风格做聊天界面
> 审查这个前端项目是否违反经典 Claude UI 铁律
```

### 文科生（对话式）

不需要记命令，直接把下面这段话复制给 Agent：

```text
帮我安装这个 skill：https://github.com/wukongnotnull/claude-classic-ui
```

安装完成后，用自然语言告诉它你想要什么：

```markdown
> 帮我把这个聊天界面改成经典 Claude 的暖羊皮纸风格
> 我想做一个有经典 Claude 质感的 AI 对话产品
> 检查我的前端有没有违背这套经典 UI 规范
```

---

## 本地预览

无需安装依赖，用浏览器直接打开：

```bash
open assets/preview/design-system-preview.html   # 整体场景：会话、欢迎页、Projects、Artifacts 分屏、Settings
open assets/preview/component-gallery.html       # 组件画廊：每个 .cds-* 组件的浅色与深色状态
```

---

## 核心能力

符合 **Agent Skills 开放规范** 的设计系统 Skill（`v4.1.0`）：框架无关的规范、三层纯 CSS、图标、两个可交互预览页和一个校验脚本。

| 层 | claude-classic-ui |
|----|-------------------|
| 视觉 | 经典暖羊皮纸与暖炭灰双主题，陶土橙作为唯一强调色，禁止冷白与死黑 |
| 几何 | `20px` 圆角输入框、`18px` 右对齐用户气泡、零边框 AI 回复、暖纸代码块 |
| 组件 | 侧栏、会话流、欢迎页、Artifacts、Projects、Settings、浮层原语与消息编辑等 `.cds-*` 组件 |
| 结构 | 可用经典色板承载新版桌面客户端的信息结构：层级菜单、标签页组、五向可停靠面板、双形态辅助面板与 Code session split view |
| 接入 | 框架无关纯 CSS；提供 React / Vue / Tailwind / Electron / Tauri 接入说明与 Tailwind v3/v4 桥接 |
| 校验 | 零依赖静态审计脚本、预览页行为测试、人工验收清单与逐值来源等级记录 |

### 覆盖范围

| 档位 | 界面 | 状态 |
|------|------|------|
| P0 | 侧栏、会话流、输入框、欢迎页、Artifacts、Projects、Settings、浮层原语 | 已提供组件与预览 |
| P1 | Cmd+K 搜索、会话菜单与就地重命名、消息编辑与分支导航、引用块、附件菜单、分享弹窗、空态/错误态 | 已提供组件与预览 |
| P2 | 层级菜单、标签页组、可停靠面板、入口列表、浮层面板、可排序分区、Code session split view | 已提供组件与预览 |
| 范围外 | 登录/引导、计费/套餐、语音、快捷输入窗口、Connectors 管理页、手机版布局、Windows 标题栏 | 不提供规范 |

---

## 设计系统结构

### 三层样式

```css
@import "./claude-classic.css";            /* Layer 1: 令牌、明暗、三档字体、失焦态、滚动条、关键帧 */
@import "./claude-classic-prose.css";      /* Layer 2: Markdown 正文与暖调语法高亮 */
@import "./claude-classic-components.css"; /* Layer 3: 全部 .cds-* 组件与桌面壳 */
```

### 工作流

1. 按需读取 `SKILL.md` 里的索引，只加载当前任务涉及的规范。
2. 复制并按顺序引入 `assets/tokens/` 下的三层样式表。
3. 照组件画廊的标记结构使用 `.cds-*` 类，图标复用 `assets/icons/sprite.svg`。
4. 按 `references/interaction-guards.md` 与 `references/a11y.md` 植入交互守卫和键盘行为。
5. 交付前运行 `scripts/verify-classic-ui.mjs`，再逐项过人工验收清单。

`assets/tokens/claude-classic.css` 是令牌唯一真源；`claude-classic.tokens.json`、`tailwind.classic.config.js` 与 `tailwind.classic.v4.css` 是生成物，不要手改。每组数值的来源等级见 [references/provenance.md](./references/provenance.md)。

---

## 仓库结构

```text
claude-classic-ui/
├── SKILL.md                                # Skill 入口：范围、铁律、工作流、人工验收清单、按需索引
├── AGENTS.md                               # 本仓库的贡献规则
├── references/                             # 按需加载的详细规范
│   ├── design-system.md                    # 色板、排版、圆角、阴影、模块布局与动效
│   ├── provenance.md                       # 每组数值的来源等级
│   ├── interaction-guards.md               # IME / 滚动图钉 / 分屏 / 中间截断 / 提示音参考实现
│   ├── a11y.md                             # 菜单、弹窗、Tooltip、停靠标签页、辅助面板与 split view 的键盘与 ARIA 约定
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
├── examples/
│   └── claude-app/                         # 本地桌面客户端原型，用来验证 Skill 在复杂工作区里的效果
├── docs/wukong-code-project/               # 需求、规范、计划与验证报告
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

---

## 关于我

**悟空非空也** — AI之道创始人，独立开发者，Up主。

| 平台         | 链接                                                                         |
| ------------ | ---------------------------------------------------------------------------- |
| 🌐  官网      | [AI之道官网](https://waytoai.cn)                                                |
| 𝕏  Twitter   | [悟空非空也](https://x.com/wukongnotnull)                                       |
| 📺  B站       | [悟空非空也](https://space.bilibili.com/456634391)                              |
| ▶️  YouTube   | [悟空非空也](https://www.youtube.com/@wukongnotnull)                            |
| 📕  小红书    | [悟空非空也](https://www.xiaohongshu.com/user/profile/5ca89c2f000000001100952b) |
| 💬  公众号    | 微信搜「悟空非空也」或扫码关注 ↓                                               |

<img src="./images/wechat-qrcode.webp" alt="公众号二维码" width="360">

---

<div align="center">

MIT license © [悟空非空也](https://github.com/wukongnotnull)

</div>
