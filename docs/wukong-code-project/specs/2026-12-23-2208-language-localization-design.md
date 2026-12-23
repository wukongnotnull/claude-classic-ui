# Language 全量本地化设计规范

状态：**Approved**（2026-12-23）。本 spec 对应已批准的 [PRD](../prd.md) 与 Issue #16；用户明确批准 PRD 后编写，并在会话中明确回复“批准 spec”。

## 1. 问题与目标

`examples/claude-app` 的账户菜单已有 `Language` 项，但当前只显示“Language selection is not part of this prototype”。用户要求后台核查本机 Claude，在原型中复现 Language 功能，并补充简体中文与繁体中文。PRD 已确认：目标为 13 种语言，且界面框架与原型内置 mock 数据都要随语言切换。

已核实事实：

- 本机 Claude 的 `Language` 入口打开 `Choose your language` 弹窗，不是 submenu；弹窗搜索框占位为 `Search languages`。
- 本机包内默认开放列表为 11 种：`en-US`、`de-DE`、`fr-FR`、`ko-KR`、`ja-JP`、`es-419`、`es-ES`、`it-IT`、`hi-IN`、`pt-BR`、`id-ID`；`zh-Hans` / `zh-Hant` 在语言名称目录和翻译资源中存在，但不在默认开放列表内。
- 公开高清截图（Colearn 的 Claude Desktop 教学页，`https://colearn.live/assets/screenshots/ClaudeDesktopLanguages.webp`）显示：弹窗为三列网格；语言按英文语言名字母序排列；每行第一行显示本地语言名，第二行显示英文语言名；当前选中项右侧有勾选；`English (United States)` 行的主/副文本确实重复显示。
- 截图中的选中底色是新版蓝色，但本仓库铁律禁止蓝色强调色；本原型只复现信息结构与交互，不复用新版视觉色值。

目标：

1. 在原型账户菜单中实现可用的 Language 选择弹窗。
2. 支持 13 种语言：默认 11 种 + 简体中文 + 繁体中文。
3. 界面框架、Electron 原生菜单、原型内置 mock 数据、系统生成的演示性回复模板都随语言切换。
4. 语言选择持久保存，页面 `lang` 语义同步更新，运行时完全离线。
5. 用自动化检查防止缺失翻译、未接入翻译的 visible copy、占位符丢失和语言列表漂移。

## 2. 架构与组件边界

| 文件/目录 | 职责 |
| --- | --- |
| `examples/claude-app/src/i18n/languages.ts` | 定义 `LocaleCode`、13 种语言的 code / English name / local name、排序后的 `LANGUAGE_OPTIONS`、本地存储 key 与 locale 校验 |
| `examples/claude-app/src/i18n/messages/en-US.json` | 英语源文案主清单；flat object，key 与 value 均为英语源串，作为 extraction 和完整性检查基线 |
| `examples/claude-app/src/i18n/messages/<locale>.json` | 其余 12 种语言的 flat object，key 为英语源串，value 为目标语言译文；运行时静态打包，无网络请求 |
| `examples/claude-app/src/i18n/I18nContext.tsx` | `I18nProvider`、`useI18n()`、locale state、localStorage 持久化、`document.documentElement.lang` / `dir` 同步、Electron locale 通知 |
| `examples/claude-app/src/i18n/translate.ts` | `createTranslator(locale)`、简单 `{name}` 插值、缺失 key 的 development warning 与英语兜底；`localize*()` 数据转换 helpers |
| `examples/claude-app/src/components/LanguageDialog.tsx` | Language 弹窗：搜索、三列/响应式语言网格、radio semantics、键盘操作、选中态、选择后关闭 |
| `examples/claude-app/src/components/Sidebar.tsx` | 账户菜单 `Language` 改为打开 `LanguageDialog`；不再提示“not part of this prototype” |
| `examples/claude-app/src/**` 其他组件 | 所有 visible copy 通过 `t()` 或集中 primitive 渲染；settings/search/menu/toast/dialog/empty state/error copy 均接入 |
| `examples/claude-app/src/data/mockData.ts` | 保留 canonical English fixture 数据；技术 id 不变；现有中文 fixture 文案统一改为英语 canonical source，再由本地化层输出中文或其他语言 |
| `examples/claude-app/electron/main.mjs`、`preload.cjs` | 接收 renderer 语言变化并用当前语言重建 Electron 原生应用菜单；Web 运行时无效果；menu strings 使用由同一 catalog 生成的 `electron/menu-i18n.json` 派生产物 |
| `examples/claude-app/scripts/check-i18n.mjs` | TypeScript AST 静态检查：翻译 catalog 完整性、raw visible copy、mock-data schema、placeholder/markdown 保护 |
| `examples/claude-app/scripts/generate-i18n.mjs` | 开发期机器辅助生成/补全翻译；只写静态 JSON artifacts，运行时不依赖该脚本或网络 |
| `tests/i18n.test.mjs` | 仓库级单测入口，调用/复用检查脚本的核心断言 |
| `examples/claude-app/scripts/parity-check.mjs` | 增加 Language 弹窗、语言切换、持久化、简/繁中文差异和布局 smoke checks |

不新增运行时 i18n 框架依赖；原型只需要 flat key lookup、插值和 React context，使用自研轻量实现即可。

## 3. 接口、数据与行为

### 3.1 语言列表与排序

`LANGUAGE_OPTIONS` 按 English name 字母序排列；这对应公开截图中的 Amharic → Bangla → Bhojpuri → Chinese → Danish 的排序规律。13 项 exactly 如下：

| 顺序 | code | English name | local name |
| --- | --- | --- | --- |
| 1 | `zh-Hans` | `Chinese (Simplified)` | `中文（简体）` |
| 2 | `zh-Hant` | `Chinese (Traditional)` | `中文（繁體）` |
| 3 | `en-US` | `English (United States)` | `English (United States)` |
| 4 | `fr-FR` | `French (France)` | `français (France)` |
| 5 | `de-DE` | `German (Germany)` | `Deutsch (Deutschland)` |
| 6 | `hi-IN` | `Hindi (India)` | `हिन्दी (भारत)` |
| 7 | `id-ID` | `Indonesian (Indonesia)` | `Indonesia (Indonesia)` |
| 8 | `it-IT` | `Italian (Italy)` | `italiano (Italia)` |
| 9 | `ja-JP` | `Japanese (Japan)` | `日本語 (日本)` |
| 10 | `ko-KR` | `Korean (South Korea)` | `한국어(대한민국)` |
| 11 | `pt-BR` | `Portuguese (Brazil)` | `português (Brasil)` |
| 12 | `es-419` | `Spanish (Latin America)` | `español (Latinoamérica)` |
| 13 | `es-ES` | `Spanish (Spain)` | `español (España)` |

显示规则忠实于截图：第一行 local name，第二行 English name；即使二者相同（例如 `en-US`）也都显示。当前选中项右侧显示 check icon。

### 3.2 LanguageDialog 行为与视觉结构

- 从账户菜单点击 `Language` 打开；`Dialog` 的 `ariaLabel` 为当前语言下的 `Choose your language`。
- 标题：`Choose your language`；右上角关闭按钮；搜索输入框占位 `Search languages`。
- 默认桌面宽度使用三列网格；容器变窄时降为两列，再窄时降为单列。视觉只使用现有 `--cds-*` 令牌：暖纸/暖炭 surface、hairline border、clay focus ring、ghost selected fill + clay check；禁止截图中的新版蓝色。
- 搜索大小写不敏感，匹配 local name、English name 和 locale code。输入 `Chinese`、`中文`、`zh-Hans` 都必须命中简体中文。
- 选项容器为 `role="radiogroup"`，每个选项为 `role="radio"` 并暴露 `aria-checked`；ArrowUp/ArrowDown/ArrowLeft/ArrowRight 在选项间移动，Enter/Space 选择，Escape 关闭。
- 点击或键盘选择一个 locale 后立即切换界面语言并关闭弹窗；选择当前语言也只关闭，不产生错误。
- 为保持范围最小，搜索无结果时网格为空，不新增空状态文案。

### 3.3 翻译 catalog 与运行时 API

- 英语源串是 catalog key；`en-US.json` 是 identity map。这样同一套 key 既能服务 UI 文案，也能服务 mock fixture 的 exact-source lookup。
- `useI18n()` 返回：
  - `locale`：当前 `LocaleCode`；
  - `setLocale(locale)`：切换并持久化；
  - `t(source, values?)`：翻译并执行 `{name}` 插值；
  - `localizeSessions` / `localizeProjects` / `localizeCodeFolders` / `localizeArtifacts` / `localizeScheduledTasks` / `localizePlugins` 等 schema-aware helpers。
- React state 中的 canonical enum values（例如 `Accept edits`、`Default model`、`System`）不改写；显示层负责翻译，逻辑比较仍使用 canonical English value，避免语言切换破坏状态机。
- 数字、紧凑计数和运行时时间使用 `Intl.NumberFormat(locale)` / `Intl.DateTimeFormat(locale, …)` 或 `toLocaleString(locale)`，不得硬编码 `en-US`。
- 缺失翻译时运行时可回退英语并在 development console 警告，避免白屏；但静态检查必须把它作为失败，不允许静默混入英文。
- 不引入 ICU 依赖。本原型新写动态文案时避免复杂复数句；必须使用计数时使用目标语言可接受的中性表达（例如 `Results: {count}`），并用 `{count}` 插值。

### 3.4 visible copy 迁移规则

- 所有用户可见静态文本都通过 `t()`：JSX 文本、button/menu/tab/empty-state 文案、`aria-label`、`placeholder`、`title`、toast、dialog 标题、settings row title/description、command palette copy、错误恢复 UI。
- 菜单、settings、select、segmented control 等配置对象可保留 canonical English source，但在 render 时必须通过 `t()` 输出；搜索 settings 时使用翻译后的 label 与翻译后的 keywords。
- 动态模板使用完整英语句子作为 key，例如 `More options for {title}`；禁止用多个碎片拼接出无法按语序翻译的句子。
- React rich text 里的少量强调结构可以退化为完整 plain-text 翻译句；不得为了保留 `<strong>` 而拆碎语序。
- 品牌名、产品名、模型名、代码、命令、CSS/token 名、配置 key、快捷键、email、版本号保持原样。`Claude`、`Claude Code`、`Artifacts` 等术语是否翻译遵循术语表，不由机器随意处理。

### 3.5 mock 数据本地化边界

canonical fixture 仍保存在 `mockData.ts`，以英语作为统一源语言。现有中文 fixture（例如“初次问候”“你好”）改为英语 canonical source；这样 `en-US` 表现一致，`zh-Hans` / `zh-Hant` 也通过同一翻译链输出。

schema-aware localization 覆盖：

- sessions：title、summary、updatedAt、message content、timestamp、thinking、error、citation title、attachment display name；
- projects：name、description、customInstructions、updatedLabel、file display name；
- code folders：name 与 path 的自然语言 segment；branch 名作为技术引用保持不变；
- artifacts：title、updatedAt、sessionTitle、previewText；
- scheduled tasks/templates：title、description、schedule；
- plugins：name、description、status 的显示文案；
- 系统生成演示回复：外层的说明性模板翻译，用户 prompt 原文嵌入处不翻译。

不可机械翻译的内容：文件扩展名、代码块、inline code、命令、branch 名、token 名、快捷键、email、URL、版本号。文件名 stem 属于用户要求的 mock 内容，可以翻译，但扩展名必须保留。

用户在运行时新输入、重命名或创建的内容不属于内置 mock fixture；如果 exact source 不在 catalog 中，保持用户原文。系统围绕该内容生成的模板文案仍翻译。

### 3.6 Electron 原生菜单

- renderer 在 locale 初始化和每次切换后通过 preload 发送 locale 到 main process。
- main process 用 `electron/menu-i18n.json` 中对应菜单 key 重建 `Edit` / `View` / `Window` 菜单及 macOS app menu 中可定制的 role labels；该 JSON 由 `generate-i18n.mjs` 从同一 messages catalog 派生，不能定制的 OS 行为仍由 Electron/macOS 处理。
- Web 浏览器里没有 `window.claudeDesktop` 时该路径为 no-op。
- 原生菜单翻译与 Web UI 使用同一术语表，不单独维护一套人工翻译。

### 3.7 翻译生成与术语质量

- 初版翻译采用开发期机器辅助生成，生成结果作为静态 JSON artifacts 提交；脚本只补缺失 key，不覆盖人工 override。当前引导实现使用无需密钥的 Google Translate endpoint；请求内容仅限公开/虚构的 prototype copy，不发送本机 Claude 私有数据、真实聊天或账号信息。endpoint 不可用时可以人工补静态译文，完整性测试仍必须失败于缺失 key。
- 简体中文与繁体中文必须在实现过程中人工审阅核心导航、settings、LanguageDialog、scheduled templates 和主要 mock session；其他语言以自动完整性检查和 smoke 检查为主。
- 生成脚本必须保护 `{placeholder}`、code fence、inline code、URL、email、快捷键、`--cds-*` token、品牌/产品术语，避免机器翻译破坏结构。
- **产品功能专名在中文里保留英文原文**（用户决定，2026-12-24）：当一个英文功能名没有准确且自然的中文译法时，简/繁中文都直接使用英文原文，而不是沿用官方或机器译名。首例：`Artifacts`——「工件」是 build artifact 语境的制造业译法、对普通用户不准确，中文科技社区讨论 Claude 时普遍直接使用英文。单数语境用 `Artifact`，复数/功能名用 `Artifacts`。有准确且自然译名的功能词（插件、连接器、记忆、斜杠命令、项目、会话、计划任务）照常翻译。该政策目前只适用于 zh-Hans/zh-Hant；其他语言按各语种惯例与既有翻译处理。
- 不批量复制本机 Claude 的专有翻译资源文件；本机 Claude 只作为行为、语言 code、语言名称和少量术语证据。

## 4. 约束、兼容性与非目标

- 不改变现有暖羊皮纸色板、按钮三层语义、字体、圆角、阴影或组件令牌；LanguageDialog 只用现有令牌与 Tailwind 布局类。
- 不使用蓝色选中态；截图仅作为信息结构证据。
- 不支持 49 种全目录，不为缺少证据的语言发明额外选项。
- 不翻译用户现场输入的新内容；不调用运行时在线翻译服务。
- 13 种目标语言均为 LTR，本轮不实现 RTL 布局镜像。
- 不修改真实 Claude app、账号语言或本地配置。
- `examples/claude-app` 的四份拷贝样式表继续与 `assets/tokens/` 逐字节一致；本功能不应需要改 token 样式表。

## 5. 错误处理与运维

- localStorage 中 locale 缺失、非法或不可读时回退 `en-US`；存储写失败时仅影响刷新后的持久化，不影响当前会话切换。
- 翻译 JSON 缺失 key、空译文、extra key、placeholder set 不一致、code fence 数量不一致时，`check-i18n` 非零退出。
- 翻译生成脚本网络失败或配额失败时不得清空已有 artifacts；只报告仍缺失的 key。
- Electron locale IPC 失败时 Web UI 仍正常切换；desktop menu 保持上一次语言，不把异常抛到 renderer。
- `html lang` 更新失败不阻塞交互；13 种语言均设置 `dir="ltr"`。

## 6. 验收标准与测试

实现必须按 TDD 先写失败测试，再实现。至少覆盖：

1. **静态 catalog 测试**
   - `LANGUAGE_OPTIONS` exactly 为第 3.1 节 13 项与排序；
   - 13 个 locale JSON 的 key set 完全一致，无空译文；
   - 每个译文的 `{placeholder}` 集合与英语源串一致；
   - markdown code fence/inline code/URL/email/快捷键/token 的保护结构未被破坏；
   - `en-US.json` 为 identity map。
2. **raw copy 扫描**
   - JSX 文本、`aria-label`、`placeholder`、`title`、menu label、settings row、toast、dialog copy 不得绕过 `t()`；
   - `mockData.ts` 第 3.5 节列出的 schema 字段都进入 catalog；
   - 明确的技术字符串 allowlist（id、className、icon name、locale code、path separator、branch 名等）不误报。
3. **LanguageDialog 行为测试（Playwright）**
   - 默认英语界面点击账户菜单 `Language` 后打开 `Choose your language`；
   - 存在 13 个 radio options，`zh-Hans` 显示 `中文（简体）` / `Chinese (Simplified)`，`zh-Hant` 显示 `中文（繁體）` / `Chinese (Traditional)`；
   - 搜索 `Chinese`、`中文`、`zh-Hans` 均能过滤到简体中文；
   - Arrow keys 可移动，Enter/Space 可选择，Escape 关闭并恢复焦点；
   - 选择当前语言会关闭且不报错。
4. **全原型切换测试（Playwright）**
   - 切换到 `zh-Hans` 后：`html lang="zh-Hans"`；账户菜单、侧边导航、settings tab、主要按钮、对话框、toast 不再使用对应英文文案；
   - 示例 session title/summary/message、project、file、scheduled template、plugin/artifact 空态或数据按 catalog 输出；
   - 切换到 `zh-Hant` 后核心文案与 `zh-Hans` 有可检测差异；
   - 切到 `de-DE`、`fr-FR`、`hi-IN` 后核心导航非英文且主要操作仍可点击；
   - 刷新后保持已选语言；
   - 语言弹窗与侧边导航在最长文本 smoke case 中没有横向 overflow 或遮挡主要操作。
5. **Electron 静态测试**
   - preload 暴露 locale 同步方法；
   - main process 包含用当前 locale 重建菜单的路径；
   - 原生菜单所需 key 在 catalog 中完整。
6. **回归命令**
   - 根目录 `npm test` 全部通过；
   - 根目录 `npm run verify` PASS；
   - `examples/claude-app` 下 `npm run build` 通过；
   - 原型 dev server 下 `npm run parity` 通过，包括新增 Language checks。

