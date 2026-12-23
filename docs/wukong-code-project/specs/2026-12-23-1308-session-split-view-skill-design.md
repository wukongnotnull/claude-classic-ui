# 把 Code session split view 沉淀为 `.cds-session-split-*` 组件族（4.1.0）

状态：**已批准**（2026-12-23）。用户已明确批准本规范；实施跟踪见 issue #15 与 [../plans/2026-12-23-1312-session-split-view-skill-plan.md](../plans/2026-12-23-1312-session-split-view-skill-plan.md)。

## 1. 问题与目标

`examples/claude-app` 已经实现并验证了 Code session split view：多个会话并排成列、列宽拖动、expand/restore、每列独立 side panel、sidebar 分级高亮、悬浮卡片列边界。除 sidebar 行的 `data-split-open` / `data-split-focused` 通用状态样式外，这些能力仍只在原型 React 代码与 `examples/claude-app/src/index.css` 中。

结果是：安装 Skill 的 Agent 无法仅凭 `SKILL.md`、三层令牌和组件画廊实现这套 split view，只能照原型逆向或另写同类样式，违背本 Skill “组件样式只复用 `.cds-*`” 的工作流。

目标：把 split view 的**框架无关结构、视觉样式、可访问性约定和交互守卫**收进 Skill 本体，并让 `examples/claude-app` 回迁到同一套 `.cds-session-split-*` 样式；版本号从 `4.0.0` 升到 `4.1.0` 后发布。

## 2. 约束、兼容性与非目标

- 只收已经在一轮原型迭代中确认过的结构与数值；颜色、圆角、阴影、间距继续使用 `var(--cds-*)` 令牌，不新增颜色令牌。
- 交付物保持框架无关：CSS 类、组件画廊里的原生 HTML/JavaScript 参考实现、文档与测试；不发布 React 组件。
- 不改动既有 `.cds-split-resizer`（Artifacts 分屏）和 `.cds-dock-resizer`（停靠面板）的语义；新增类只用于 session split view。
- `data-split-open` / `data-split-focused` 已在 `.cds-session-row` 中，本次保留并补画廊示例与文档，不改数值。
- 不改变原型当前用户已确认的视觉结果：列间/四边 2px 节奏、卡片 `--radius-md` 6px 圆角、`--cds-border-strong` 细边、`--cds-shadow-sm`，抓手不常驻，仅 hover / 拖动 / 键盘聚焦时呈陶土色。
- 以下仍由宿主或原型负责，**不进 Skill**：会话数据模型、消息发送与流式状态、打开/追加哪个 session 的菜单逻辑、跨列键盘焦点切换快捷键、窗口级 `Cmd+Ctrl+W` 之类应用快捷键、side panel 内具体工具内容、`Move split view` 与拖动整列重排。
- 不承诺 4 列以上在窄窗口中完全可见；列最少宽度优先，溢出时行容器横向滚动。

## 3. 组件边界与标记合同

新增一组 session split 类，outer row 由宿主放在会话页面主体内：

```html
<div class="cds-session-split-row">
  <section class="cds-session-split-pane" data-focused="true" aria-label="Split view: Session A">
    <div class="cds-dock-layout"><!-- 每个 pane 自己的 dock / side panel / 会话内容 --></div>
  </section>
  <div class="cds-session-split-resizer" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize pane columns"></div>
  <section class="cds-session-split-pane" data-focused="false" aria-label="Split view: Session B">
    <div class="cds-dock-layout"><!-- 另一个 pane 的独立内容 --></div>
  </section>
</div>
```

| 类 / 属性 | 用途 |
| --- | --- |
| `.cds-session-split-row` | 横向 session 列容器；`overflow-x: auto`，底色 `--cds-alpha-1`，四边外距节奏 2px |
| `.cds-session-split-pane` | 单个 session 列；默认 `flex: 1 1 0`，最小宽 `320px`，左右各 1px padding 拼出 2px 列间隙 |
| `.cds-session-split-pane > .cds-dock-layout` | 列内容卡片；`--radius-md` 6px 圆角、`--cds-border-strong` 细边、`--cds-shadow-sm` |
| `.cds-session-split-pane[hidden]` | expand 时隐藏其他列；隐藏列仍属于 split view |
| `.cds-session-split-pane[data-focused="true" \| "false"]` | 标记焦点列；非焦点列的会话流和 composer 减弱，header 底色略退 |
| `.cds-session-split-resizer` | 相邻列之间的 8px 拖动热区；负 margin 对齐到 2px 间隙正中，不遮挡点击目标 |
| `.cds-session-split-header` | pane 内会话标题行，复用 `.cds-chat-header` |
| `.cds-session-split-title-cluster` | 左侧胶囊：会话标题、该会话 More options、Close split view |
| `.cds-session-split-tools` | 右侧工具组：`Activity panel`、`Expand split view`、`Side panel` |
| `.cds-session-split-expand` | expand/restore 控件 |
| `.cds-session-split-body` | header 以下的列内容区 |
| `.cds-session-split-conversation` | transcript 与 composer 所在的纵向会话列；pane 内最小宽 `240px` |
| `.cds-session-split-composer` | composer 容器钩子，供焦点减弱样式命中 |

结构约束：

- `.cds-session-split-header` 位于 `.cds-dock-main` 内，并和 dock 标签条共享同一行高；不得再横跨整列额外叠一行。
- 每个 pane 内部嵌入自己的 `.cds-dock-layout`。side panel、dock 标签页、停靠区与内容都归属该 pane，不使用窗口级 side panel。
- 没有显式宽度分数时，各列均分；有手动拖出的宽度分数时，宿主用行宽分数写 `style="flex: 0 0 <fraction>%"`。expand 中的列必须丢弃显式分数并撑满整行。
- `.cds-session-split-resizer` 只放在相邻两个可见列之间；有列 expand 时不渲染。

## 4. 行为与交互守卫

以下行为写进组件画廊的原生 JavaScript 参考实现，并作为下游实现约定：

1. **焦点列**：pointer down 或点击 pane 内内容时，该列 `data-focused="true"`，其他列为 `false`。非焦点列只视觉减弱，不禁止输入或点击。
2. **列宽拖动**：分割条有 `4px` 移动死区；开始拖动后设置 `data-dragging="true"` 并在根元素设置 `data-pane-dragging="true"`，复用 iframe 指针护盾；两列最小宽都是 `320px`。
3. **键盘分割条**：`role="separator"`、`tabindex="0"`、`aria-orientation="vertical"`、`aria-label="Resize pane columns"`；`←` / `→` 每次调整 `16px`，`Enter` 或双击清除相邻两列的显式宽度分数，恢复均分。
4. **宽度分数归一化**：宽度按行宽分数存储。没有显式分数的列获得公平份额 `1/n`；显式分数列按比例缩进剩余预算，保证新增或关闭列后没有任何一列被挤出可视预算。参考实现使用原型已验证算法：
   - `fair = 1 / n`
   - `budget = max(0, 1 - (n - explicitCount) * fair)`
   - `scale = explicitSum > 0 ? budget / explicitSum : 0`
   - 显式列使用 `storedFraction * scale`，非显式列使用 `fair`
5. **expand / restore**：`Expand split view` 隐藏其他列并让当前列撑满整行；展开后控件变为 `Show N hidden`（宽度不足时仍保留可访问名 `Show all split views`）；激活 restore 后所有列回到 split view，原宽度分数恢复。
6. **close**：关闭一列后剩余列重新分配宽度；只剩一列时宿主可以回到单会话视图。Skill 不规定宿主何时销毁 session 数据。
7. **per-pane side panel**：每列自己的 `.cds-dock-layout` 内可以有独立 side panel；多列可同时打开，标签页、停靠区、可见性和内容互不影响。面板快捷键如何路由到焦点列由宿主实现，但约定路由目标是焦点列自己的面板。
8. **Activity panel**：每列的 Activity panel 归属该列；窄列时使用既有 `.cds-side-panel[data-floating="true"]` 浮层形态。原型断点 `760px` 只作为参考实现，不写死进 CSS。
9. **窄空间**：当总列宽需求超过 row 宽，保持 `320px` 列下限并允许 `.cds-session-split-row` 横向滚动；不得压缩到不可读宽度。

## 5. 文档与画廊交付

- `assets/tokens/claude-classic-components.css`：新增第 3 节后面的 “Session split view” 组件段，只使用 `var(--cds-*)` 令牌。
- `assets/preview/component-gallery.html`：新增 `data-component="session-split"` 区块，浅色与深色模板都展示：
  - 两个并排 session pane、标题胶囊、三个工具按钮、focus/非 focus 状态；
  - 每列内嵌独立 `.cds-dock-layout` / side panel 示例；
  - expand/restore、close 后重置演示、focus 切换、列宽拖动、键盘调整与双击/Enter 复位。
  - 一个 sidebar row 小示例同时展示 `data-split-open` 弱填充与 `data-split-focused` 强填充加 1px 陶土左缘。
- `SKILL.md`：
  - P2 范围补“session split view”；
  - “套用新版客户端的结构”提及 `.cds-session-split-*`；
  - 人工验收清单补 split view 条目；
  - 按需索引保持不变或补到 modern-shell 行描述；
  - 版本号升 `4.1.0`。
- `references/modern-shell.md`：对应表新增 session split view，说明它与五向 dock 的组合关系。
- `references/a11y.md`：补 separator、toolbar、expand/restore、focus 状态与 per-pane panel 的约定。
- `references/provenance.md`：把原型中已经确认的 split view 数值登记为 Skill 取值；来源仍按事实标为本机运行时取证、用户决定或原型推断，不标“实测”。
- `README.md`：核心能力/覆盖范围同步提到 split view，版本号升 `4.1.0`。
- `examples/claude-app`：删除 `src/index.css` 中与 Skill 重复的 `.cds-session-split-*` 规则，改用核心样式；四份样式表继续与 Skill 逐字节一致。

## 6. 验收标准与测试

先写会失败的测试，再实现：

1. 静态测试：
   - `assets/tokens/claude-classic-components.css` 存在全部 `.cds-session-split-*` 类；不写硬编码 HEX。
   - 每个新增 `.cds-session-split-*` 类都出现在组件画廊。
   - `SKILL.md` / `modern-shell.md` / `a11y.md` / `provenance.md` 均提到 session split view。
   - 原型不再持有与核心重复的 `.cds-session-split-*` CSS 块。
2. 组件画廊行为测试：
   - 初始两列等宽、同为整高，且卡片圆角为 6px、列间隙与四边外距为 2px。
   - 点击非焦点列后 `data-focused` 翻转，dim 状态跟随。
   - 拖动分割条左右各转移约 100px；`4px` 死区内不触发；列宽不小于 `320px`；`←` / `→` 步进 `16px`；双击与 `Enter` 复位。
   - expand 后仅一列可见且撑满整行，restore 后两列回来；分割条随 expand 隐藏/恢复。
   - 两列可同时打开各自 side panel，内容互不泄漏。
   - close 一列后剩余列重新分配；演示 reset 能恢复初始两列。
3. 回归：
   - `npm test` 全绿。
   - `npm run verify` PASS。
   - `examples/claude-app` 的 `npm run build` PASS、`npm run parity` 全部通过（当前基线 59/59）。
4. 视觉人工验收：浅色、深色、三档字体、窗口失焦四种状态下检查画廊新增区块；原型 split view 与回迁前视觉一致。

## 7. 实施顺序（获批后）

1. 写实施计划。
2. 先写静态与画廊行为测试，确认失败。
3. 把 `.cds-session-split-*` CSS 收进核心组件样式，迁移组件画廊参考实现。
4. 更新 `a11y.md` / `modern-shell.md` / `provenance.md` / `SKILL.md` / `README.md`，版本升 `4.1.0`。
5. 原型回迁并删除重复 CSS。
6. 全量验证后提交、推送、发布 `v4.1.0`。
