# Language 全量本地化实施计划

## 目标

按已批准的 [Language 全量本地化设计规范](../specs/2026-12-23-2208-language-localization-design.md)，在 `examples/claude-app` 中实现 13 种语言的离线切换，覆盖界面框架、内置 mock 数据、系统生成演示模板与 Electron 原生菜单。

## 架构与技术栈

React 19 + TypeScript + Vite + Electron；不新增运行时 i18n 框架依赖。实现轻量 `I18nProvider` / `useI18n()`、flat exact-source JSON catalog、schema-aware mock-data localization、TypeScript AST 静态扫描、开发期机器辅助翻译生成和静态提交的 locale artifacts。

全局约束（从 spec 原样摘录）：

- 不改变现有暖羊皮纸色板、按钮三层语义、字体、圆角、阴影或组件令牌；LanguageDialog 只用现有令牌与 Tailwind 布局类。
- 不使用蓝色选中态；截图仅作为信息结构证据。
- 不支持 49 种全目录，不为缺少证据的语言发明额外选项。
- 不翻译用户现场输入的新内容；不调用运行时在线翻译服务。
- 13 种目标语言均为 LTR，本轮不实现 RTL 布局镜像。
- 不修改真实 Claude app、账号语言或本地配置。
- `examples/claude-app` 的四份拷贝样式表继续与 `assets/tokens/` 逐字节一致；本功能不应需要改 token 样式表。

## 假设

- 翻译对象是公开/虚构的 prototype copy；不会把真实聊天、账号信息或本机私有数据发送给开发期翻译 endpoint。
- 机器辅助翻译只用于初稿；简体中文与繁体中文核心文案在提交前人工审阅。
- 现有原型组件未使用 `React.memo`，但仍按正常 React context/hook 方式接入，不依赖整树强制 remount。
- 静态扫描无法完美理解自然语言意图，因此采用“visible-copy 启发式扫描 + 明确技术字符串 allowlist + 人工审查差异”的组合。

## 文件与职责

### 新增

- `examples/claude-app/src/i18n/languages.ts`：13 种语言 metadata、排序、locale 校验、storage key。
- `examples/claude-app/src/i18n/messages/*.json`：13 个 locale 的静态 flat catalog。
- `examples/claude-app/src/i18n/translate.ts`：translator、插值、缺失警告、schema-aware fixture localization。
- `examples/claude-app/src/i18n/I18nContext.tsx`：provider/hook、持久化、`html lang/dir`、Electron locale 通知。
- `examples/claude-app/src/components/LanguageDialog.tsx`：语言选择弹窗。
- `examples/claude-app/scripts/check-i18n.mjs`：catalog/raw-copy/mock-schema/Electron-key 静态检查。
- `examples/claude-app/scripts/generate-i18n.mjs`：开发期翻译生成、placeholder/code/brand mask、人工 override 保护、`electron/menu-i18n.json` 派生。
- `examples/claude-app/src/i18n/overrides.json`：人工术语与译文 override。
- `tests/i18n.test.mjs`：仓库级静态单测。

### 修改

- `examples/claude-app/src/main.tsx`：挂载 `I18nProvider`，本地化错误边界。
- `examples/claude-app/src/App.tsx`：localized fixture data flow、动态回复模板、toast/greeting/time locale。
- `examples/claude-app/src/components/*.tsx`：visible copy 接入 `t()` 或本地化 primitives。
- `examples/claude-app/src/utils/sessionMenu.ts`、`utils/guards.ts`：菜单文案、greeting、时间格式化接入 locale。
- `examples/claude-app/src/data/mockData.ts`：现有中文 fixture 改为 canonical English；保留技术 id。
- `examples/claude-app/electron/main.mjs`、`preload.cjs`：locale IPC 与原生菜单重建。
- `examples/claude-app/scripts/parity-check.mjs`：新增 Language 与 localization behavior checks。
- `examples/claude-app/tsconfig.json`：允许 JSON module imports（如实现需要）。
- `docs/wukong-code-project/reports/`：最终记录翻译质量/验收结果（仅在需要留存人工审阅证据时新增）。

## 任务拆分

### 任务 1：i18n core 与 LanguageDialog 垂直切片

交付物：13 语言 metadata、最小 catalog、provider/translator、LanguageDialog、Sidebar 菜单接入；默认英语和简/繁中文的弹窗可演示。

步骤：

1. 写失败测试：
   - `tests/i18n.test.mjs` 断言 `LANGUAGE_OPTIONS` exactly 为 spec 表、账户菜单不再把 Language 指向 `notInPrototype`、存在 `LanguageDialog`。
   - 运行 `npm test -- tests/i18n.test.mjs` 或 `node --test tests/i18n.test.mjs`，预期因文件/实现缺失而失败。
2. 最小实现 `languages.ts`、初版 `messages/*.json`（先只含 LanguageDialog/账户菜单核心 key）、`translate.ts`、`I18nContext.tsx`、`LanguageDialog.tsx`。
3. 修改 `main.tsx` 与 `Sidebar.tsx`，让 Language 打开弹窗。
4. 运行 `node --test tests/i18n.test.mjs`，预期通过；再运行 `npm test && npm run verify`。
5. 启动原型并用 Playwright 快速检查：弹窗打开、13 rows、搜索 `zh-Hans`、选择简体后 `html lang` 更新。
6. 提交：`feat(i18n): add language picker core`。

### 任务 2：catalog 检查与生成工具

交付物：`check-i18n.mjs`、`generate-i18n.mjs`、override 机制、菜单派生 JSON、可被根测试调用的完整性检查。

步骤：

1. 写失败测试：断言检查脚本存在、13 locale key set 完全一致、identity map、placeholder/markdown 保护、Electron menu keys 完整；运行确认失败。
2. 实现 TypeScript AST scanner：
   - 提取显式 `t()` / translator 调用；
   - 提取 visible JSX text 与 visible attributes；
   - 提取菜单/settings/toast/dialog 等边界 props；
   - 提取 `mockData.ts` schema 字段；
   - 支持技术字符串 allowlist。
3. 实现 `check-i18n.mjs`：key set、空译文、placeholder、markdown/code/token 保护、raw-copy bypass。
4. 实现 `generate-i18n.mjs`：按语言分批请求开发期 endpoint；mask `{placeholder}`、code fence、inline code、URL、email、快捷键、`--cds-*`、品牌术语；只补缺失 key，不覆盖 overrides；派生 `electron/menu-i18n.json`。
5. 先对任务 1 的小 catalog 运行生成脚本，确认脚本可重复、无网络时不清空已有文件。
6. 运行 `npm test && npm run verify` 与 `npm run build`（prototype）；通过后提交：`feat(i18n): add catalog validation and generation tooling`。

### 任务 3：本地化 shared primitives

交付物：`NestedMenu`、`PopoverMenu`、`Dialog`、`SettingsControls`、`Tooltip` 等共享 primitives 在 render 时翻译 canonical label/hint/title/description；减少调用方重复接入。

步骤：

1. 写失败测试：静态断言 primitives 调用 translator，且菜单搜索使用翻译后的 label/hint。
2. 修改 primitives；保持 canonical English value 用于逻辑比较。
3. 运行检查与生成脚本补全新增 key；确认 catalog 完整。
4. 运行 `npm test && npm run verify`、`examples/claude-app` 的 `npm run build`。
5. 提交：`feat(i18n): localize shared prototype primitives`。

### 任务 4：迁移 shell、导航与会话主链路

交付物：`Sidebar.tsx`、`App.tsx`、`Composer.tsx`、`MessageItem.tsx`、`CommandPalette.tsx`、`utils/sessionMenu.ts`、`utils/guards.ts` 的 visible copy 全接入；greeting/time/number 使用当前 locale。

步骤：

1. 写失败测试：针对该文件组运行 raw-copy scanner，预期报告未迁移文案。
2. 逐文件接入 `useI18n()` / `t()`；动态文案改成完整模板 + `{name}` 插值。
3. 修正 settings/search/menu 搜索，使其匹配翻译后的文本。
4. 运行生成脚本补全新增 key，并运行 `check-i18n`。
5. 运行根测试/verify、prototype build、 targeted parity checks。
6. 提交：`feat(i18n): localize app shell and chat flow`。

### 任务 5：迁移页面、Settings 与侧栏面板

交付物：`RecentsView`、`ProjectsView`、`ArtifactsView`、`ScheduledView`、`ScheduledTaskForm`、`PluginsView`、`CreateProjectDialog`、`SettingsModal`、`SettingsPanels`、`ActivityPanel`、`SidePanel`、`CodeSplitSessionPane` 等剩余 visible copy 全接入。

步骤：

1. 写失败测试：raw-copy scanner 对该文件组应报告清零；先确认失败。
2. 按文件迁移 visible copy；不重构无关逻辑。
3. 运行生成脚本补全新增 key，重点检查长文本 settings 描述是否存在。
4. 运行根测试/verify、prototype build。
5. 提交：`feat(i18n): localize prototype pages and panels`。

### 任务 6：mock 数据 schema-aware 本地化

交付物：canonical English fixtures、schema-aware data localization、系统生成演示回复模板、本地化的 date/time/number 输出。

步骤：

1. 写失败测试：断言 `mockData.ts` 不再含现有中文 fixture source；schema 字段全部进入 catalog；`localizeSessions` 能把示例 title/content 输出为目标语言；用户新增非 catalog 内容保持原文。
2. 把“初次问候”“你好”等 fixture 改为英语 canonical source。
3. 实现并接入 `localizeSessions` / `localizeProjects` / `localizeCodeFolders` / `localizeArtifacts` / `localizeScheduledTasks` / `localizePlugins`。
4. 修改 `buildSimulatedReply`、`getGreeting`、`formatShortTime` 及调用点，使用当前 locale/t。
5. 运行生成脚本补全长 markdown/mock keys；检查 markdown 结构保护。
6. 运行根测试/verify、prototype build 和行为测试。
7. 提交：`feat(i18n): localize prototype fixture data`。

### 任务 7：生成并审阅 12 种非英语翻译

交付物：13 个完整 locale JSON artifacts、人工 overrides、简/繁中文审阅修正。

步骤：

1. 先运行 `check-i18n` 得到缺失 key 清单；确认生成前测试失败。
2. 运行 `generate-i18n.mjs` 分批生成全部缺失译文；若 endpoint 失败，保留已有 artifacts 并报告。
3. 自动验证 placeholder/code/markdown/token/快捷键保护。
4. 人工审阅 `zh-Hans` 与 `zh-Hant`：核心导航、账户菜单、LanguageDialog、settings tab、scheduled templates、主要 mock session；必要处写入 `overrides.json` 并重新生成派生产物。
5. 对 `de-DE`、`fr-FR`、`hi-IN` 做核心导航 smoke 审阅，只修明显机器错误。
6. 运行 `npm test && npm run verify`、prototype `npm run build`。
7. 提交：`feat(i18n): add static translations for thirteen locales`。

### 任务 8：Electron 原生菜单同步

交付物：renderer locale IPC、preload API、main process 菜单重建、`electron/menu-i18n.json` 使用。

步骤：

1. 写失败测试：preload 暴露 locale 同步方法、main 使用派生 menu catalog、菜单 key 完整。
2. 实现 `window.claudeDesktop.setLocale(locale)` 或等价 API；main process 监听并重建菜单。
3. Web 环境确认 no-op，不影响 parity。
4. 运行根测试/verify、prototype build；如可运行，再用 `npm run dev:desktop` 做 smoke check。
5. 提交：`feat(i18n): localize electron application menus`。

### 任务 9：端到端验收、parity 与交付

交付物：完整 Playwright/parity Language checks、布局 smoke、Issue 记录、最终用户验收说明。

步骤：

1. 写/补齐失败 parity checks：
   - 打开语言弹窗、13 options、双行文本、搜索、键盘、Escape；
   - 切 zh-Hans/zh-Hant/de-DE/fr-FR/hi-IN；
   - `html lang`、mock content、导航/settings/按钮、刷新持久化；
   - 简繁差异和文本膨胀 smoke。
2. 启动 dev server，运行 `examples/claude-app` 的 `npm run parity`；修根因而非遮掩。
3. 运行最终完整验证：根 `npm test`、根 `npm run verify`、prototype `npm run build`、prototype `npm run parity`。
4. 更新 Issue #16，列明每项验收结果和未验证项。
5. 提交：`test(i18n): verify language switching end to end`。
