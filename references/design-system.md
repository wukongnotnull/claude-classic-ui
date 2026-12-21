# Claude Desktop 经典版（1.x）设计系统规范

> **版本**：`v2.0.0`（阶段 A 完全体）  
> **溯源基线**：基于 [`Caho1/open-claude-ui`](https://github.com/Caho1/open-claude-ui)（`docs/v1/` 经典基线、`docs/v2/03-架构重构与对比分析.md` 代际对照、以及 `docs/v5.11492.5/09` 官方 21 阶暖灰品牌色板）提取与收口。  
> **定位**：面向 **Claude Desktop 老版经典 UI（3.7 黄金经典功能集 + 早期 `claude.ai` 纯正暖羊皮纸/暖炭灰审美）** 的零构建、模块化生产级设计系统，支持 Web 与 Electron / Tauri 桌面端双栖适配。

---

## 0. 老版经典态（本规范） vs 2.0+ 新版工作站

| 维度 | 老版经典 UI（本规范锁定） | 新版工作站（2.0+） |
| :--- | :--- | :--- |
| **整体调性** | **温润羊皮纸 / 暖炭灰**，人文书卷与阅读沉浸感 | 去黄冷白 `#FCFCFB` / 黑曜石墨 `#151515` 极客控制台 |
| **浅色表面** | 侧栏 `#F5F4ED` → 主画布 `#FAF9F5` → 输入框 `#FFFFFF` | `#F9F9F7` → `#FCFCFB` → `#FFFFFF` |
| **深色表面** | 侧栏 `#1F1E1D` → 主画布 `#262624` → 输入框 `#30302E` | `#0B0B0B` → `#151515` → `#20201F` |
| **用户消息形态** | **左对齐全宽版心暖灰块**（`18px` 圆角 + 左侧 `28px` 首字母圆头像） | 右对齐收敛气泡（`12px`） |
| **代码块风格** | **浅色暖纸底 `#F5F4ED` / 深色暖炭底 `#141413`** + 暖调语法高亮 | 双模统一纯黑 `#0D0D0C` |
| **聊天输入框** | 标志性 **`20px`** 大圆角舒适胶囊 + 三态双环弥散阴影 | `12px` / `14px` 平直紧凑工作坞 |
| **左侧边栏** | 宽大 `38px` 行高、`288px` 宽，支持**固定 / 收起后贴边悬浮滑出** | `28px` 高密工程状态列（附 Git 分支与 PR 状态） |
| **基础控件密度** | 默认控件高 **`32px`**、圆角 **`8px`** | 默认紧凑高 `24px`、圆角 `6px` |

---

## 1. 设计哲学与六条硬规则

1. **温润的人文质感（Editorial Warmth）**：浅色画布永不用纯白 `#FFFFFF`，暗色画布永不用死黑 `#000000`；依赖暖灰阶梯、充沛留白与衬线/无衬线混排构建高级感。
2. **陶土色专属于 Claude（Clay is Claude's Color）**：`#D97757`（深陶土 `#C6613F`）仅用于 Claude 品牌星芒、发送动作、思考脉冲与生成中微强调；普通系统链接与非 Claude 强调克制使用中性墨色或系统蓝 `#2A78D6`。
3. **衬线体是 Claude 的声音（Serif is Claude's Voice）**：首屏问候语与 AI 回复正文默认使用温润衬线体，UI Chrome 与用户输入统一无衬线，代码与思维日志使用等宽体，同时保留原版三档 Font 偏好切换（`default` / `system` / `dyslexic`）。
4. **单闭合边框原则（The 1-Border Rule）**：视线从主画布穿透任意控件最多穿过 **1 层** 闭合矩形边框。凡外层已有闭合边框的容器（20px 输入框、卡片、代码块、弹窗），内部按钮一律无边框（Secondary 浅底或 Ghost 透明）。
5. **不靠 `opacity` 弱化文字**：次级与辅助文案必须消费 `--cds-text-secondary` / `--cds-text-muted`，防止文字在不同表面明度上对比度漂移。
6. **高分屏发丝细线与零抖动描边**：`@2x` 视网膜屏自动将 `--cds-ring-hairline` 收敛为 `0.5px`；状态切换优先使用 `box-shadow: inset` 替代动态增删 `border`。

---

## 2. 色彩系统（纯正 21 阶暖灰体系）

### 2.1 表面层级（Surface 0–3）

| 语义令牌 | 浅色模式（暖羊皮纸） | 深色模式（暖炭灰） | 用途 |
| :--- | :--- | :--- | :--- |
| `--cds-surface-0` | **`#F5F4ED`**（Warm 100） | **`#1F1E1D`**（Warm 850） | 左侧边栏、思考折叠卡、窗口底层 |
| `--cds-surface-1` | **`#FAF9F5`**（Warm 050 · Ivory） | **`#262624`**（Warm 800） | 主聊天画布（整页底色） |
| `--cds-surface-2` | **`#FFFFFF`**（Warm 000） | **`#30302E`**（Warm 750） | Artifact 面板、卡片、附件磁贴 |
| `--cds-surface-3` | **`#FFFFFF`**（Warm 000） | **`#30302E`**（Warm 750） | 20px 输入框容器、最高层浮起控件 |
| `--cds-surface-popover` | **`#FFFFFF`** | **`#383835`** | 下拉菜单、模型选择器、Settings 模态框 |
| `--cds-bg-user-message` | **`#F0EEE6`**（Warm 150） | **`#141413`**（Warm 950） | 左对齐全宽用户消息块底色 |
| `--cds-avatar-bg` / `text` | **`#262624`** / `#FAF9F5` | **`#E3DACC`** / `#141413` | 用户消息块内左侧 `28px` 首字母圆头像 |

### 2.2 品牌色、正文色与状态色

| 令牌 | 浅色模式 | 深色模式 | 说明 |
| :--- | :--- | :--- | :--- |
| `--cds-clay` | **`#D97757`** | **`#D97757`** | 经典陶土橙：星芒图标、思考脉冲、拖拽导轨 |
| `--brand` / `--cds-clay-emphasized` | **`#C6613F`** | **`#C6613F`** | 发送主按钮、Brand CTA（双模同值） |
| `--cds-clay-hover` | **`#CC5A36`** | **`#E08264`** | 陶土悬停态 |
| `--cds-clay-light` | **`#FBF3EF`** | **`rgba(217, 119, 87, 0.16)`** | 陶土浅底衬（Thinking 激活胶囊、徽标底色） |
| `--cds-oat` | **`#E3DACC`** | **`#3D3D3A`** | 暖燕麦辅助色 |
| `--cds-text-primary` | **`#141413`** | **`#F0EFEC`** | 一级正文、标题 |
| `--cds-text-secondary` | **`#5E5D59`** | **`#C2C0B6`** | 次级文案、侧栏未选中会话、幽灵图标 |
| `--cds-text-muted` | **`#87867F`** | **`#87867F`** | 占位符、时间戳、分组标签、快捷键 |
| `--cds-accent` / `danger` / `success` / `warning` | `#2A78D6` / `#DC2626` / `#16A34A` / `#B45309` | `#6DA7EC` / `#F87171` / `#34D399` / `#FBBF24` | 系统语义角色色 |

### 2.3 代码块与暖调语法高亮色板

浅色模式下代码块柔和融入暖羊皮纸画布，深色模式下自然沉入暖炭黑；完整 CSS 定义见 [claude-classic-prose.css](../assets/tokens/claude-classic-prose.css)：

| 语法令牌 | 浅色（暖纸底 `#F5F4ED`） | 深色（暖炭底 `#141413`） | 语义 |
| :--- | :--- | :--- | :--- |
| `--cds-code-bg` / `header` | `#F5F4ED` / `#EEECE3` | `#141413` / `#1C1B1A` | 代码主体与 `36px` 顶栏 |
| `--cds-code-inline-bg` / `text` | `rgba(31,30,29,0.06)` / `#A4492B` | `rgba(255,255,255,0.08)` / `#E69273` | 行内代码微暖药丸 |
| `--cds-syn-keyword` | `#B54D2B`（深陶土） | `#E88966`（亮陶土） | 关键字 / 声明 |
| `--cds-syn-string` | `#506C3B`（橄榄绿） | `#9CB87C`（柔青绿） | 字符串 / 字面量 |
| `--cds-syn-func` | `#255B99`（编辑蓝） | `#7EB0E0`（柔天蓝） | 函数名 / 方法 |
| `--cds-syn-type` | `#7D416A`（无花果紫） | `#D28AB5`（柔梅紫） | 类型 / 类名 |
| `--cds-syn-number` | `#9A5B13`（暖琥珀） | `#DFB06C`（暖金） | 数值 / 常量 |
| `--cds-syn-comment` | `#87867F`（斜体） | `#87867F`（斜体） | 注释 |

### 2.4 窗口失焦态（`[data-window-active="false"]`）

当桌面应用窗口失去系统焦点时，自动将品牌陶土按钮、星芒与顶栏标题柔和降饱和（浅色品牌色退为 `--warm-450`，暗色退为 `--warm-550`；macOS 红绿灯褪为统一暖灰），还原原生 macOS 桌面应用细腻的焦点层级。

---

## 3. 排版、三档字体偏好与定制滚动条

### 3.1 分层字体栈（零商业二进制字体依赖）

- **无衬线（UI Chrome / 用户输入）**：`"Anthropic Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, "PingFang SC", "PingFang TC", "Hiragino Sans", "Apple SD Gothic Neo", "Microsoft YaHei", sans-serif`
- **衬线（问候语 / AI 正文默认）**：`"Anthropic Serif", "Newsreader", "Source Serif 4", "Noto Serif SC", "Source Han Serif SC", ui-serif, Georgia, "Songti SC", "Times New Roman", serif`
- **等宽（代码 / 思考日志 / 计数）**：`"Anthropic Mono", "JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace`
- **易读档（Dyslexic friendly）**：`"OpenDyslexic", "Atkinson Hyperlegible", "PingFang SC", system-ui, sans-serif`

### 3.2 原版三档字体切换（`[data-font]`）

| 属性值 | 对应原版选项 | AI 正文字体 / 字号 / 行高 |
| :--- | :--- | :--- |
| `data-font="default"`（默认） | Default（经典衬线） | `--cds-font-serif` · `16px` · `1.68` |
| `data-font="system"` | Match system（系统无衬线） | `--cds-font-sans` · `15px` · `1.62` |
| `data-font="dyslexic"` | Dyslexic friendly（易读宽距） | `--cds-font-dyslexic` · `15.5px` · `1.78` · 字距 `0.025em` |

### 3.3 光学微调与极细暖灰滚动条

- **暗色字重逆补偿**：可变字体在暗色下自动减薄 30–40 刻度（`400→360`、`500→460`、`580→550`），防止白字在暖炭底上产生视网膜光晕发胀。
- **行内图标对齐**：标准正文行内 SVG 使用 `vertical-align: -0.125em`，小字使用 `-0.075em`；全局关闭装饰连字 `"dlig" 0`，动态数字强制 `tabular-nums`。
- **定制极细暖灰滚动条**：宽 `6px`、全圆角胶囊、轨道透明，浅色 `rgba(31,30,29,0.16→0.30)`、深色 `rgba(255,255,255,0.15→0.28)`，避免原生粗滚动条破坏暖纸质感。

---

## 4. 空间、圆角、阴影与双栖宿主规范

### 4.1 经典圆角与控件阶梯

- **圆角**：`2px (xs)` / `4px (kbd)` / `6px (xs btn)` / **`8px (标准按钮与侧栏行)`** / `10px (面板)` / **`12px (代码块、Artifact、思考卡、大按钮)`** / **`16px (Dialog 模态框与浮层侧栏)`** / **`18px (用户消息块)`** / **`20px (聊天输入框)`** / `9999px (胶囊与状态点)`。
- **控件高度**：`XXS 20px` / `XS 24px` / `SM 28px` / **`MD 32px`** / `LG 40px`。
- **核心尺寸**：侧栏宽 `288px`、侧栏行高 `38px`、阅读版心 `740px`、底部缓冲垫 `35vh`、输入框 `48px–384px`、Artifacts 最小宽 `360px`（默认 `50/50`）。

### 4.2 双环投影与输入框三态阴影

- **暗色倒角高光逆转**：暗色模式下 Popover 与悬浮侧栏撤除外轮廓，改用 `inset 0 0 0 1px rgba(255,255,255,0.10)` 模拟硬件顶部倒角反光。
- **20px 输入框三态阴影**：常态 `0 4px 20px rgba(0,0,0,0.035) + inset 1px border`，悬停/聚焦平滑加深至 `border-strong` 双环；文件拖入触发陶土内漫射光晕 `--cds-shadow-drop-glow`。

### 4.3 Web + 桌面壳双栖规范（`[data-platform]`）

- 默认 `Web` 模式：`--cds-traffic-light-spacer: 0px`，不出现多余红绿灯占位，顶栏简洁干净。
- `macOS Desktop` 模式（`[data-platform="macos-desktop"]` 或 Electron 自动触发 `@supports (-webkit-app-region: drag)`）：自动激活 `45px` 顶部拖拽带与 `74px` 交通灯逆缩放避让槽（`Math.round(74 / Math.min(zoom, 1))`），全屏时归零；可交互控件统一加 `.cds-no-drag`。

---

## 5. 五大经典核心模块蓝图

### 模块一：双态侧边栏（固定 / 边缘悬浮抽屉）与经典顶栏
- **固定态（Pinned）**：左侧 `288px` 常驻，`--cds-surface-0`，右侧 `0.5px` 发丝分割线。顶部含 `+ New chat`（陶土圆形图标）、`Projects` 入口；下方按 `Starred` → `Today` → `Previous 7 Days` 分组展示 `38px` 舒适行高会话；支持 `4px` 死区拖拽置顶重排。
- **收起悬浮态（Collapsed + Hover-Edge Floating）**：点击收起后主画布居中释放全部视野；左侧保留 `14px` 透明感应带，鼠标贴近左边缘时侧栏以 `16px` 圆角、`--cds-shadow-floating-sidebar` 悬浮卡片形式平滑滑出（`260ms cubic-bezier(0.16, 1, 0.3, 1)`），移开后优雅收回。

### 模块二：经典会话流、Markdown 正文与 20px 输入框
- **左对齐全宽用户块（`.cds-user-block`）**：`100%` 对齐 `740px` 阅读版心、`18px` 圆角、无边框暖灰底（浅 `#F0EEE6` / 暗 `#141413`）；左侧固定 `28px` 首字母圆头像；超 `300px` 自动折叠并附底部 `3rem` 透明遮罩 + `Show more`；`Copy / Edit` 悬停显现于块右下角。
- **零边框 AI 回答（`.cds-prose`）**：直接落于暖羊皮纸/暖炭灰画布，左侧 `4px` 光学微缩进（遇代码块/表格/Artifact/MCP 卡片自动归零）；完整定义 H1–H4、引用陶土竖条、暖灰行内代码、发丝线表格、有序/无序列表与暖调语法高亮代码块（复制勾选 `2.5s` 状态衰减）。
- **原创 12 瓣暖陶土星芒 SVG**：静息态稳重温暖，流式生成中平滑旋转并微幅呼吸（`3.2s linear infinite`），配合正文末端陶土打字光标与「停止生成」方形按钮。
- **Extended Thinking 折叠器 & MCP 决策卡片**：思考中锁定展开并显示 3 点 `1.9s` 陶土波浪，完成后以 CSS Grid `0fr ↔ 1fr` 无抖动折叠；MCP 工具调用支持 `pending_approval`（陶土柔和外环 + Allow Once / Always Allow / Deny 三阶决议）→ `running` → `success / error`。
- **20px 聊天输入框**：内部按钮遵循单闭合边框原则，集成 `+` 附件上传、`Extended thinking` 开关、`Style` 语气选择（Normal / Concise / Explanatory / Formal）、模型切换下拉（Claude 3.7 Sonnet 等）与陶土发送按钮。

### 模块三：Artifacts 右侧弹性分屏工作区
- 点击流内 Artifact 卡片后，右侧平滑展开独立分屏（最小 `360px`，默认 `50/50`）。
- 顶栏提供标题、版本选择（`v1 / v2`）、`Preview / Code` 分段胶囊切换、复制与下载按钮、关闭按钮。
- 中缝 `9px` 拖拽分割条（内含 `2px` 居中细柄，悬停变 `3px` 陶土高亮）：带 **`4px` 移动死区**、拖拽中注入 `[data-pane-dragging="true"]` 阻断 iframe 指针吞噬、**双击分割条瞬时回弹 `50/50`**、拖过边缘阈值自动收起。

### 模块四：Projects（项目空间）与附件灯箱
- **Project 详情视图**：左侧项目主区（项目标题、描述、专属 20px 输入框与该项目历史对话）+ 右侧知识栏（`Custom instructions` 卡片 + `Project knowledge` 进度容量条与已上传文件列表）。
- **附件磁贴与灯箱**：`116×116px` 卡片磁贴，右上角 `-7px` 悬浮 `20px` 圆形移除钮；长文件名采用**双向中间截断**（`.cds-mid-truncate` 永远完整保留 `.tsx`/`.pdf` 扩展名）；图片附件点击可唤起居中高清灯箱。

### 模块五：Settings 设置弹窗与边界容灾态
- **经典 Settings 模态框**：`16px` 圆角、`--cds-shadow-popover` 双环投影、背景 `blur(4px)`；内含 `Appearance`（浅色暖羊皮纸 / 深色暖炭灰）、`Chat font`（Default 衬线 / Match system 无衬线 / Dyslexic friendly）、`Host platform`（Web / macOS Desktop 预览）、`Sound effects`（Web Audio 纯代码轻提示音开关）与 `MCP Servers` 状态清单；支持嵌套弹窗时对父弹窗施加 `blur(2px)` 虚化。
- **边界容灾态**：429 速率限制 / 503 过载退避重试横幅（含等宽倒计时，指数退避最多自动重试 3 次）、网络断开提示条、105° 倾角级联骨架屏（`2s linear infinite`，级联偏移 `90ms`）。

---

## 6. 动效物理学与五大交互守卫

- **时长**：`60ms (fast)` / `120ms (snap)` / `200ms (base)` / `300ms (sheet)` / `450ms (slow)`。
- **物理弹簧**：按压释放采用 15 阶纯 CSS `linear()` 弹簧（`--cds-btn-spring`，+9.15% 回弹）；JS 物理动效使用 `SPRING_BOUNCY (600/30)`、`SPRING_SNAPPY (320/28)`、`SPRING_HEAVY_SNAP (1200/80/0.1)`。
- **7 档非线性滚动渐隐**：`28px` 羽化区内贴合 $y \approx x^{1.5}$ 幂律采样，触顶/触底归零。
- **可选 Web Audio 合成轻提示音**：30% 柔和音量、`OscillatorNode` 指数包络防爆音（发送轻柔双音 `440→587Hz`，完成柔和和弦 `523+659Hz`），默认可控开关，零外部音频资产。
- **核心防御守卫**：WebKit 500ms CJK 输入法合成守卫、150ms + 40px 流式滚动图钉防抢夺、4px 拖拽死区、iframe 沙箱隔离（禁用 `allow-same-origin`）、`prefers-reduced-motion` 自动降级。

---

## 7. Skill 资产目录与快速接入

```text
claude-classic-ui/
├── SKILL.md                                # Skill 入口（YAML frontmatter + 铁律 + 工作流）
├── README.md                               # 安装与使用说明
├── LICENSE                                 # MIT 许可证
├── AGENTS.md                               # 仓库协作铁律
├── references/
│   ├── design-system.md                    # 本规范手册
│   └── interaction-guards.md               # 必装交互物理与守卫参考代码
├── assets/
│   ├── tokens/
│   │   ├── claude-classic.tokens.json      # 全量结构化令牌真源 (v2.0)
│   │   ├── claude-classic.css              # Layer 1: 核心令牌、明暗、三档字体、窗口失焦、滚动条与动效
│   │   ├── claude-classic-prose.css        # Layer 2: 完整 Markdown 正文与暖调语法高亮
│   │   ├── claude-classic-components.css   # Layer 3: 5 大模块组件原语与桌面壳样式
│   │   └── tailwind.classic.config.js      # Tailwind 主题扩展配置
│   └── preview/
│       └── design-system-preview.html      # 零构建全场景可交互预览（浏览器直接打开）
└── scripts/
    └── verify-classic-ui.mjs               # Skill 自检与目标项目审计脚本
```

```css
/* 按顺序引入三层样式即可零框架开箱使用 */
@import "./assets/tokens/claude-classic.css";
@import "./assets/tokens/claude-classic-prose.css";
@import "./assets/tokens/claude-classic-components.css";
```
