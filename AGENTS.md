# AGENTS.md — Claude Desktop 经典版（1.x）UI 开发铁律

本文件面向参与本仓库及下游复刻工程（阶段 C Web / Electron / Tauri 应用）的所有 AI 编程助手与人类开发者。生成或修改任何前端界面、样式或交互时，**必须严格遵守以下不可违背的视觉与物理契约**。

---

## 1. 铁律总纲（不可妥协）

1. **只用纯正老版经典暖纸色板，严禁混入冷白/纯黑**
   - 浅色主画布必须是暖羊皮纸 `#FAF9F5`（`var(--cds-surface-1)`），侧栏 `#F5F4ED`（`var(--cds-surface-0)`），用户消息块 `#F0EEE6`（`var(--cds-bg-user-message)`）；**绝不用纯白 `#FFFFFF` 做页面背景**。
   - 深色主画布必须是暖炭灰 `#262624`（`var(--cds-surface-1)`），侧栏 `#1F1E1D`（`var(--cds-surface-0)`），输入框/卡片 `#30302E`（`var(--cds-surface-3)`），用户消息块 `#141413`；**绝不用死黑 `#000000` 或冷黑 `#0B0B0B`/`#151515`**。
   - 禁止在组件内散落硬编码 HEX，一律引用 [assets/tokens/claude-classic.css](assets/tokens/claude-classic.css) 中的 `var(--cds-*)` 语义令牌。

2. **陶土色克制使用，只归 Claude 动作**
   - `#D97757`（`--cds-clay`）与 `#C6613F`（`--brand` / `--cds-fill-brand`）仅用于品牌星芒、发送按钮、Thinking 脉冲、拖拽高亮与单视图至多一个主 CTA。
   - 普通链接与系统强调走 `--cds-accent`（蓝）或中性墨色。

3. **经典版式几何不可被 2.0 扁平风污染**
   - 聊天输入框圆角固定 **`20px`**（`--cds-radius-composer`），严禁缩成 `12px`。
   - 用户消息采用 **左对齐全宽版心暖灰块**（`18px` 圆角、左侧 `28px` 首字母圆头像、超 `300px` 渐隐折叠），**不要改成右对齐窄气泡**。
   - AI 助手回复必须 **零边框、零背景色** 直接落在画布上，正文默认绑定 `var(--cds-font-prose)` 以支持三档字体切换（`[data-font="default" | "system" | "dyslexic"]`）。
   - 代码块在浅色模式下使用暖纸底 `#F5F4ED` + 暖调语法高亮，深色模式下使用暖炭底 `#141413`（见 [assets/tokens/claude-classic-prose.css](assets/tokens/claude-classic-prose.css)）。
   - 左侧边栏默认宽 `288px`、条目高 `38px`，收起后必须支持左边缘 `14px` 悬浮滑出浮层抽屉。

4. **单闭合边框原则（The 1-Border Rule）**
   - 从画布穿透至任意元素最多穿过 1 层闭合边框。
   - 在 20px 输入框、卡片、代码块、弹窗内部，所有 Secondary 与 Ghost 按钮必须 `border: 0`。
   - 辅助文案必须用 `--cds-text-secondary` / `--cds-text-muted`，禁止对文字使用 `opacity` 降弱。

5. **Web 与桌面壳双栖自适应**
   - 默认 Web 模式 `--cds-traffic-light-spacer: 0px`，不渲染多余红绿灯；在 `[data-platform="macos-desktop"]` 或桌面宿主下自动启用 `45px` 拖拽区与 `74px` 交通灯逆缩放避让。
   - 必须支持 `[data-window-active="false"]` 窗口失焦降饱和态。

6. **零版权违规资产**
   - 严禁提交任何 `.ttf` / `.otf` / `.woff2` 商业字体或 `.mp3` / `.wav` 录音文件。
   - 品牌星芒使用干净原创 12 瓣暖陶土放射 SVG 插槽；可选提示音仅允许 Web Audio API `OscillatorNode` 纯代码合成（音量 <= 30%）。

---

## 2. 必装交互物理与防御守卫

在实现阶段 C 业务交互时，以下守卫缺一不可：

- **CJK 输入法双重守卫**：拦截 `e.isComposing || e.keyCode === 229`，并在 WebKit（`/Apple Computer/.test(navigator.vendor)`）中于 `compositionend` 后 `500ms` 内拦截虚假 `Enter`。
- **流式滚动图钉防抢夺**：距底部 `<= 40px` 自动跟随；一旦用户触发滚轮/触摸，立即释放锁定并启动 **`150ms` 冷却时间戳**，绝不抢夺视口。
- **拖拽 `4px` 移动死区**：侧栏重排、Artifacts 分割条拖拽与灯箱平移均要求位移 `> 4px` 才激活。
- **Artifacts 分割条防卡死**：拖拽期间给根容器加 `data-pane-dragging="true"` 使内部 `iframe` 自动 `pointer-events: none`；双击分割条触发 `50/50` 复位。
- **长文件名双向中间截断**：附件磁贴与列表文件名必须保留完整扩展名（使用 `.cds-mid-truncate`）。
- **动态数值防抖**：所有计时器、Token 计数、知识库百分比、倒计时必须加 `.cds-tabular-nums`（`font-variant-numeric: tabular-nums`）。
- **沙箱安全与无障碍**：Artifact 预览 iframe 禁止 `allow-same-origin`；所有动画在 `@media (prefers-reduced-motion: reduce)` 下平滑退化。

---

## 3. 样式与令牌消费顺序

```css
@import "./assets/tokens/claude-classic.css";            /* Layer 1: 核心令牌、明暗、字体、失焦、滚动条、关键帧 */
@import "./assets/tokens/claude-classic-prose.css";      /* Layer 2: 完整 Markdown 正文与暖调语法高亮 */
@import "./assets/tokens/claude-classic-components.css"; /* Layer 3: 5 大模块组件原语与桌面壳 */
```

对外分发与按需加载入口见 [SKILL.md](SKILL.md)；提交前执行 `node scripts/verify-classic-ui.mjs` 必须全部通过。

---

## 4. 提交前自检门禁

- [ ] 浅色画布为 `#FAF9F5`，深色画布为 `#262624`，无硬编码冷白/死黑？
- [ ] 输入框 `20px` 圆角 + 三态阴影，内部控件全部 `border: 0`？
- [ ] 用户消息为左对齐全宽暖灰块 + 左侧 `28px` 头像，AI 正文零边框并响应 `[data-font]` 三档切换？
- [ ] 浅色代码块为暖纸 `#F5F4ED`、深色为暖炭 `#141413`，复制后有 `2.5s` 状态衰减？
- [ ] 侧栏支持收起后左边缘悬浮滑出？Artifacts 分屏支持拖拽 + 双击 `50/50`？
- [ ] 已装 CJK 500ms IME 守卫、150ms 滚动冷却、4px 拖拽死区与 `tabular-nums`？
- [ ] 滚动条为 `6px` 定制暖灰细条，`[data-window-active="false"]` 失焦柔化生效？
