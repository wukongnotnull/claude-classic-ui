# claude-classic-ui 设计系统规范

> **版本**：`v3.1.0`  
> **基准**：视觉取经典 claude.ai 的暖羊皮纸与暖炭灰色板，交互物理与桌面壳几何取自上游 [`Caho1/open-claude-ui`](https://github.com/Caho1/open-claude-ui) 的 `docs/v1`。本规范不对应某个具体客户端版本号。  
> **来源等级**：每组数值是“文档转述”还是“推断”，见 [provenance.md](./provenance.md)。目前没有数值达到“实测”。  
> **铁律**：不可妥协的规则只写在 [SKILL.md](../SKILL.md)，本文件是展开细节。

---

## 0. 经典态（本规范） vs 上游记录的新版客户端

| 维度 | 经典 UI（本规范锁定） | 上游记录的新版客户端 |
| :--- | :--- | :--- |
| **整体调性** | **温润羊皮纸 / 暖炭灰**，人文书卷与阅读沉浸感 | 去黄冷白 `#FCFCFB` / 黑曜石墨 `#151515` 极客控制台 |
| **浅色表面** | 侧栏 `#F5F4ED` → 主画布 `#FAF9F5` → 输入框 `#FFFFFF` | `#F9F9F7` → `#FCFCFB` → `#FFFFFF` |
| **深色表面** | 侧栏 `#1F1E1D` → 主画布 `#262624` → 输入框 `#30302E` | `#0B0B0B` → `#151515` → `#20201F` |
| **用户消息形态** | **右对齐暖灰气泡**（宽度随内容、最宽 `85%`、`18px` 圆角、无头像） | 右对齐收敛气泡（`12px`） |
| **代码块风格** | **浅色暖纸底 `#F5F4ED` / 深色暖炭底 `#141413`** + 暖调语法高亮 | 双模统一纯黑 `#0D0D0C` |
| **聊天输入框** | 标志性 **`20px`** 大圆角舒适胶囊 + 三态双环弥散阴影 | `12px` / `14px` 平直紧凑工作坞 |
| **左侧边栏** | 宽大 `38px` 行高、`288px` 宽，支持**固定 / 收起后贴边悬浮滑出** | `28px` 高密工程状态列（附 Git 分支与 PR 状态） |
| **基础控件密度** | 默认控件高 **`32px`**、圆角 **`8px`** | 默认紧凑高 `24px`、圆角 `6px` |

---

## 1. 设计哲学

六条铁律见 [SKILL.md](../SKILL.md)。这里补充两条铁律之外的设计取向：

- **衬线体是 Claude 的声音**：首屏问候语与 AI 回复正文默认用衬线体，界面与用户输入用无衬线，代码与思考日志用等宽体。
- **发丝细线与零抖动描边**：`@2x` 屏上 `--cds-ring-hairline` 自动收敛为 `0.5px`；状态切换优先用 `box-shadow: inset`，不动态增删 `border`。

---

## 2. 色彩系统（纯正 21 阶暖灰体系）

### 2.1 表面层级（Surface 0–3）

| 语义令牌 | 浅色模式（暖羊皮纸） | 深色模式（暖炭灰） | 用途 |
| :--- | :--- | :--- | :--- |
| `--cds-surface-0` | **`#F5F4ED`**（Warm 100） | **`#1F1E1D`**（Warm 850） | 左侧边栏、思考折叠卡、窗口底层 |
| `--cds-surface-1` | **`#FAF9F5`**（Warm 050 · Ivory） | **`#262624`**（Warm 800） | 主聊天画布（整页底色） |
| `--cds-surface-2` | **`#FFFFFF`**（Warm 000） | **`#30302E`**（Warm 750） | Artifact 面板、卡片、附件磁贴 |
| `--cds-surface-3` | **`#FFFFFF`**（Warm 000） | **`#30302E`**（Warm 750） | 20px 输入框容器、最高层浮起控件 |
| `--cds-surface-popover` | **`#FFFFFF`** | **`#30302E`**（Warm 750） | 下拉菜单、模型选择器、Settings 模态框 |
| `--cds-bg-user-message` | **`#F0EEE6`**（Warm 150） | **`#141413`**（Warm 950） | 右对齐用户消息气泡底色 |
| `--cds-avatar-bg` / `text` | **`#262624`** / `#FAF9F5` | **`#E3DACC`** / `#141413` | 侧栏底部账户头像（用户气泡不带头像） |

### 2.2 品牌色、正文色与状态色

| 令牌 | 浅色模式 | 深色模式 | 说明 |
| :--- | :--- | :--- | :--- |
| `--cds-clay` | **`#D97757`** | **`#D97757`** | 经典陶土橙：星芒图标、思考脉冲、拖拽导轨 |
| `--brand` / `--cds-clay-emphasized` | **`#C6613F`** | **`#C6613F`** | Claude 动作/推进型 CTA（发送、Continue、Let's go；双模同值） |
| `--cds-clay-hover` | **`#CC5A36`** | **`#E08264`** | 陶土悬停态 |
| `--cds-clay-light` | **`#FBF3EF`** | **`rgba(217, 119, 87, 0.16)`** | 陶土浅底衬（Thinking 激活胶囊、菜单选中项） |
| `--cds-oat` | **`#E3DACC`** | **`#3D3D3A`** | 暖燕麦辅助色 |
| `--cds-text-primary` | **`#141413`** | **`#F0EFEC`** | 一级正文、标题 |
| `--cds-text-secondary` | **`#5E5D59`** | **`#C2C0B6`** | 次级文案、侧栏未选中会话、幽灵图标 |
| `--cds-text-muted` | **`#87867F`** | **`#87867F`** | 占位符、时间戳、分组标签、快捷键 |
| `--cds-danger` / `success` / `warning` | `#DC2626` / `#16A34A` / `#B45309` | `#F87171` / `#34D399` / `#FBBF24` | 状态色。没有蓝色强调色；链接是墨色加下划线 |

### 2.3 代码块与暖调语法高亮色板

浅色模式下代码块柔和融入暖羊皮纸画布，深色模式下自然沉入暖炭黑；完整 CSS 定义见 [claude-classic-prose.css](../assets/tokens/claude-classic-prose.css)：

| 语法令牌 | 浅色（暖纸底 `#F5F4ED`） | 深色（暖炭底 `#141413`） | 语义 |
| :--- | :--- | :--- | :--- |
| `--cds-code-bg` / `header` | `#F5F4ED` / `#EEECE3` | `#141413` / `#1C1B1A` | 代码主体与 `36px` 顶栏 |
| `--cds-code-inline-bg` / `text` | `rgba(31,30,29,0.06)` / `#141413` | `rgba(255,255,255,0.08)` / `#E8E6DC` | 行内代码药丸（中性墨色文字） |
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

三层 CSS 只声明回退栈，不加载网络字体。栈首的 Anthropic 字体是商业字体，本 Skill 不提供；其后的 Newsreader、Inter、JetBrains Mono 等都是开源字体，加载方式见 [framework-integration.md](./framework-integration.md)。

### 3.2 三档字体切换（`[data-font]`）

| 属性值 | 对应原版选项 | AI 正文字体 / 字号 / 行高 |
| :--- | :--- | :--- |
| `data-font="default"`（默认） | Default（经典衬线） | `--cds-font-serif` · `16px` · `1.68` |
| `data-font="system"` | Match system（系统无衬线） | `--cds-font-sans` · `15px` · `1.62` |
| `data-font="dyslexic"` | Dyslexic friendly（易读宽距） | `--cds-font-dyslexic` · `15.5px` · `1.78` · 字距 `0.025em` |

### 3.3 光学微调与极细暖灰滚动条

- **暗色字重逆补偿**：可变字体在暗色下自动减薄 30–40 刻度（`400→360`、`500→460`、`580→550`），防止白字在暖炭底上产生视网膜光晕发胀。
- **行内图标对齐**：标准正文行内 SVG 使用 `vertical-align: -0.125em`，小字使用 `-0.075em`；全局关闭装饰连字 `"dlig" 0`，动态数字强制 `tabular-nums`。
- **暖灰文字选中色**：`::selection` 使用 `--cds-selection-bg`（浅色 `rgba(31,30,29,0.14)`、深色 `rgba(255,255,255,0.20)`），文字颜色不变，避免系统默认的冷蓝选中色出现在暖纸界面上。
- **定制极细暖灰滚动条**：宽 `6px`、全圆角胶囊、轨道透明，浅色 `rgba(31,30,29,0.16→0.30)`、深色 `rgba(255,255,255,0.15→0.28)`，避免原生粗滚动条破坏暖纸质感。

---

## 4. 空间、圆角、阴影与双栖宿主规范

### 4.1 经典圆角与控件阶梯

- **圆角**：`2px (xs)` / `4px (kbd)` / `6px (xs btn)` / **`8px (标准按钮与侧栏行)`** / `10px (面板)` / **`12px (代码块、Artifact、思考卡、大按钮)`** / **`16px (Dialog 模态框与浮层侧栏)`** / **`18px (用户消息块)`** / **`20px (聊天输入框)`** / `9999px (胶囊与状态点)`。
- **控件高度**：`XXS 20px` / `XS 24px` / `SM 28px` / **`MD 32px`** / `LG 40px`。
- **核心尺寸**：侧栏宽 `288px`、侧栏行高 `38px`、阅读版心 `740px`、底部缓冲垫 `35vh`、输入框 `48px–384px`、Artifacts 最小宽 `420px`（默认 `50/50`）。

### 4.2 双环投影与输入框三态阴影

- **暗色倒角高光逆转**：暗色模式下 Popover 与悬浮侧栏撤除外轮廓，改用 `inset 0 0 0 1px rgba(255,255,255,0.10)` 模拟硬件顶部倒角反光。
- **键盘焦点环**：`--cds-focus-shadow` 为陶土色 `--cds-clay` 细环加微光晕，所有可聚焦组件在 `:focus-visible` 时统一使用。
- **20px 输入框三态阴影**：常态 `0 4px 20px rgba(0,0,0,0.035) + inset 1px border`，悬停/聚焦平滑加深至 `border-strong` 双环；文件拖入触发陶土内漫射光晕 `--cds-shadow-drop-glow`。

### 4.3 Web + 桌面壳双栖规范（`[data-platform]`）

- 默认 `Web` 模式：`--cds-traffic-light-spacer: 0px`，不出现多余红绿灯占位，顶栏简洁干净。
- `macOS Desktop` 模式（`[data-platform="macos-desktop"]` 或 Electron 自动触发 `@supports (-webkit-app-region: drag)`）：自动激活 `45px` 顶部拖拽带与 `74px` 交通灯逆缩放避让槽（`Math.round(74 / Math.min(zoom, 1))`），全屏时归零；可交互控件统一加 `.cds-no-drag`。

---

## 5. 五大经典核心模块蓝图

### 模块一：双态侧边栏（固定 / 边缘悬浮抽屉）与经典顶栏
- **固定态（Pinned）**：左侧 `288px` 常驻，`--cds-surface-0`，右侧 `0.5px` 发丝分割线。顶部含 `+ New chat`（陶土圆形图标）、`Projects` 入口；下方按 `Starred` → `Today` → `Previous 7 Days` 分组展示 `38px` 舒适行高会话。
- **收起悬浮态（Collapsed + Hover-Edge Floating）**：点击收起后主画布居中释放全部视野；左侧保留 `14px` 透明感应带，鼠标贴近左边缘时侧栏以 `16px` 圆角、`--cds-shadow-floating-sidebar` 悬浮卡片形式平滑滑出（`260ms cubic-bezier(0.16, 1, 0.3, 1)`），移开后优雅收回。悬浮层（`z-index: 40`）滑出时会盖住顶栏展开钮，因此侧栏顶部的切换按钮在收起态应切换为“钉回侧栏（Pin sidebar）”；在 `< 900px` 窄屏下点击侧栏按钮应切换悬浮抽屉（`data-hover-open`），不要强行固定 `288px` 挤压 `380px` 最小聊天栏。

### 模块二：经典会话流、Markdown 正文与 20px 输入框
- **右对齐用户气泡（`.cds-user-block`）**：贴阅读版心右缘，宽度随内容、最宽 `85%`，`18px` 圆角、无边框暖灰底（浅 `#F0EEE6` / 暗 `#141413`），不带头像；超 `300px` 自动折叠并附底部 `3rem` 透明遮罩 + `Show more`。气泡下方右对齐一行：时间、Retry、Edit、Copy 图标，悬停或聚焦时显现。编辑态下气泡展开为整行。
- **AI 回复操作条**：回复下方左对齐一行图标（Copy、Retry、赞 / 踩）与时间。
- **零边框 AI 回答（`.cds-prose`）**：直接落于暖羊皮纸/暖炭灰画布，左侧 `4px` 光学微缩进（遇代码块/表格/Artifact/MCP 卡片自动归零）；完整定义 H1–H4、引用中性竖条、暖灰行内代码、发丝线表格、有序/无序列表与暖调语法高亮代码块（复制勾选 `2.5s` 状态衰减）。
- **原创 12 瓣暖陶土星芒 SVG**：静息态稳重温暖，流式生成中平滑旋转并微幅呼吸（`3.2s linear infinite`），配合正文末端陶土打字光标与「停止生成」方形按钮。
- **Extended Thinking 折叠器 & MCP 决策卡片**：思考中锁定展开并显示 3 点 `1.9s` 陶土波浪，完成后以 CSS Grid `0fr ↔ 1fr` 无抖动折叠；MCP 工具调用支持 `pending_approval`（陶土柔和外环 + Allow Once / Always Allow / Deny 三阶决议）→ `running` → `success / error`。
- **20px 聊天输入框**：内部按钮遵循单闭合边框原则，集成附件上传、`Extended thinking` 开关、`Style` 语气选择（Normal / Concise / Explanatory / Formal）、模型切换下拉（Claude 3.7 Sonnet 等）与陶土发送按钮。

### 模块三：Artifacts 右侧弹性分屏工作区
- 点击流内 Artifact 卡片后，右侧平滑展开独立分屏（右栏最小 `420px`、左栏最小 `380px`，默认 `50/50`）。
- 顶栏提供标题、版本选择（`v1 / v2`）、`Preview / Code` 分段胶囊切换、复制与下载按钮、关闭按钮。
- 中缝 `9px` 拖拽分割条（内含 `2px` 居中细柄，悬停变 `3px` 陶土高亮）：带 **`4px` 移动死区**、拖拽中注入 `[data-pane-dragging="true"]` 阻断 iframe 指针吞噬、**双击分割条瞬时回弹 `50/50`**、拖过边缘阈值自动收起。

### 模块四：Projects（项目空间）与附件灯箱
- **Project 详情视图**：左侧项目主区（项目标题、描述、专属 20px 输入框与该项目历史对话）+ 右侧知识栏（`Custom instructions` 卡片 + `Project knowledge` 进度容量条与已上传文件列表）。
- **附件磁贴与灯箱**：`120×120px` 卡片磁贴，右上角 `-7px` 悬浮 `20px` 圆形移除钮；长文件名采用**双向中间截断**（`.cds-mid-truncate` 永远完整保留 `.tsx`/`.pdf` 扩展名）；图片附件点击可唤起居中高清灯箱。

### 模块五：Settings 设置弹窗与边界容灾态
- **经典 Settings 模态框**：`16px` 圆角、`--cds-shadow-popover` 双环投影、极轻磨砂遮罩（`blur(0.25px)`，极低不透明度保持底层文字清晰可读）；内含 `Appearance`（浅色暖羊皮纸 / 深色暖炭灰）、`Chat font`（Default 衬线 / Match system 无衬线 / Dyslexic friendly）、`Host platform`（Web / macOS Desktop 预览）、`Sound effects`（Web Audio 纯代码轻提示音开关）与 `MCP Servers` 状态清单；支持嵌套弹窗时对父弹窗施加 `blur(2px)` 虚化。
- **边界容灾态**：429 速率限制 / 503 过载退避重试横幅（含等宽倒计时，指数退避最多自动重试 3 次）、网络断开提示条、105° 倾角级联骨架屏（`2s linear infinite`，级联偏移 `90ms`）。

---

### P1 界面（由上述原语组合，来源等级为“推断”）

- **按钮语义分层**：陶土 Primary / `.cds-send-btn` 只用于 Claude 动作/推进型 CTA（发送、Continue、Let's go）；Create、Save、Done 等对象管理或表单主确认用反色 Strong；Cancel、Copy link 等取消与 utility 操作用 Secondary/Ghost。
- **Cmd/Ctrl+K 搜索（`.cds-command`）**：靠上的 Dialog（遮罩 `data-align="top"`，最大宽 `600px`），`52px` 高的搜索输入行加发丝分隔线，下方按时间分组列出 `38px` 会话条目；无结果时显示 `.cds-empty-state`。
- **会话菜单**：条目悬停或聚焦时在右端出现 `24px` 的“更多”按钮（`.cds-session-more`），打开浮动 Popover 菜单（Star / Rename / Delete，危险项用 `--cds-danger`）；右键条目打开同一菜单。Rename 在条目内就地编辑（`.cds-session-rename`），Delete 先过二次确认弹窗。
- **消息编辑态**：用户块加 `data-editing="true"`，内容区换成 `12px` 圆角的输入区与 Cancel / Save；Save 用墨色强调按钮 `.cds-btn--strong`，不使用陶土色。保存即生成新分支。
- **分支导航（`.cds-branch-nav`）**：两个 XXS Ghost 图标按钮夹一个 `tabular-nums` 计数（`2 / 3`），位于用户消息操作条最左，到头时按钮禁用。
- **引用块**：正文内 `18px` 高的编号药丸（`.cds-citation`，中性浅底），悬停或聚焦显示含标题与域名的 Tooltip；回复末尾一条发丝线后是 `.cds-sources` 来源列表，每行为编号、标题、右对齐域名，点击药丸定位到对应行。
- **`+` 附件菜单**：输入框工具栏最左的 `28px` 图标按钮打开 Popover 菜单（Upload a file / Take a screenshot / Add from project）。
- **分享弹窗**：说明文字加 `.cds-share-row`（只读 `.cds-input` 与 Copy link 按钮）；Copy link 是 utility 操作，用 Secondary，复制状态 `2.5s` 后复原。
- **空态与错误态**：`.cds-empty-state`（图标、一行标题、一行提示）；发送失败在消息下方放一行 `.cds-message-error` 加 Retry，不加边框；断网用 `.cds-banner--danger`。
- **窄窗口**：窗口宽度小于 `900px` 时侧栏自动转为收起加左边缘浮层，放宽后恢复；用户手动收起的不自动展开。

---

## 6. 动效物理学与五大交互守卫

- **时长**：`60ms (fast)` / `120ms (snap)` / `200ms (base)` / `300ms (sheet)` / `450ms (slow)`。
- **物理弹簧**：按压释放用 15 阶纯 CSS `linear()` 弹簧（`--cds-btn-spring`，+9.15% 回弹）。使用 Framer Motion 等 JS 动效库的项目可选用上游记录的三组弹簧：`600/30`（+8.8% 过冲，小控件）、`320/28`（+1.9%，拖拽释放回弹）、`1200/80/mass 0.1`（零过冲，面板宽度）。上游另有一组 `380/18`，其自身声明并非取自客户端，本规范不收录。
- **7 档非线性滚动渐隐**：`28px` 羽化区内贴合 $y \approx x^{1.5}$ 幂律采样，触顶/触底归零。
- **可选 Web Audio 合成轻提示音**：30% 柔和音量、`OscillatorNode` 指数包络防爆音（发送轻柔双音 `440→587Hz`，完成柔和和弦 `523+659Hz`），默认可控开关，零外部音频资产。
- **核心防御守卫**：WebKit 500ms CJK 输入法合成守卫、150ms + 40px 流式滚动图钉防抢夺、4px 拖拽死区、iframe 沙箱隔离（禁用 `allow-same-origin`）、`prefers-reduced-motion` 自动降级。

---

## 7. 资产与接入

目录结构与安装方式见 [README.md](../README.md)；接入步骤见 [SKILL.md](../SKILL.md) 的工作流；每个组件的标记结构见 [组件画廊](../assets/preview/component-gallery.html)。

- `claude-classic.css` 是令牌唯一真源；`claude-classic.tokens.json`、`tailwind.classic.config.js` 与 `tailwind.classic.v4.css` 由 `scripts/build-tokens.mjs` 生成。
- 图标为 Phosphor regular（MIT）加原创 12 瓣星芒 `claude-classic-spark.svg`，位于 `assets/icons/`；`scripts/build-icons.mjs` 会生成独立的 `assets/icons/sprite.svg` 并同步内联到预览页，用 `.cds-icon` / `.cds-spark-icon` 继承文字颜色。
- Tooltip（`.cds-tooltip`）与 Popover、Dialog 并列为三种浮层原语；同屏最多两层浮层高度。
