# 必装交互物理与防御守卫参考实现

本文件提供复刻经典 Claude 界面时最容易遗漏的 5 项底层交互守卫参考代码（纯原生 TypeScript/JavaScript，零框架强依赖，可直接适配 React / Vue / Electron / 原生 Web）。

---

## 1. CJK 输入法双重合成守卫（WebKit 500ms Post-Composition Guard）

解决 macOS / Safari / Electron WebKit 中拼音或假名选词按 `Enter` 时 `compositionend` 早于 `keydown` 导致误发消息的问题。

```ts
export function createImeSubmitGuard(onSubmit: () => void) {
  let lastCompositionEnd = -1000;
  const isWebKit =
    typeof navigator !== "undefined" && /Apple Computer/.test(navigator.vendor || "");

  return {
    onCompositionEnd(e: { timeStamp: number }) {
      lastCompositionEnd = e.timeStamp;
    },
    onKeyDown(e: KeyboardEvent | { key: string; shiftKey: boolean; isComposing?: boolean; nativeEvent?: { isComposing?: boolean }; keyCode?: number; timeStamp: number; preventDefault: () => void }) {
      const composing = Boolean(e.isComposing || e.nativeEvent?.isComposing || e.keyCode === 229);
      if (composing) return;

      if (isWebKit && e.key === "Enter" && Math.abs(e.timeStamp - lastCompositionEnd) < 500) {
        lastCompositionEnd = -1000;
        e.preventDefault();
        return;
      }

      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        onSubmit();
      }
    },
  };
}
```

---

## 2. 流式输出滚动图钉防抢夺（40px 底部容差 + 150ms 冷却锁）

AI 流式吐字期间，若用户主动向上滚动查阅历史，立刻释放锁定并进入 `150ms` 冷却期，绝不把用户强行拉回底部。

```ts
export function createScrollPinController(container: HTMLElement) {
  const COOLDOWN_MS = 150;
  const BOTTOM_TOLERANCE_PX = 40;
  let lastUserInputAt = 0;
  let pinned = true;

  const markUserInput = () => {
    lastUserInputAt = performance.now();
    pinned = false;
  };

  container.addEventListener("wheel", markUserInput, { passive: true });
  container.addEventListener("touchmove", markUserInput, { passive: true });
  container.addEventListener("pointerdown", markUserInput, { passive: true });

  return {
    onTokenAppended() {
      if (performance.now() - lastUserInputAt <= COOLDOWN_MS) return;

      const distanceFromBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight;
      if (distanceFromBottom <= BOTTOM_TOLERANCE_PX) {
        pinned = true;
      }

      if (pinned) {
        container.scrollTo({ top: container.scrollHeight, behavior: "auto" });
      }
    },
    dispose() {
      container.removeEventListener("wheel", markUserInput);
      container.removeEventListener("touchmove", markUserInput);
      container.removeEventListener("pointerdown", markUserInput);
    },
  };
}
```

---

## 3. Artifacts 分割条拖拽（4px 死区 + Iframe 护盾 + 双击 50/50 复位）

拖拽经过预览 `iframe` 时，必须给 `document.documentElement` 挂载 `data-pane-dragging="true"`，配合 `claude-classic-components.css` 中的 `[data-pane-dragging="true"] iframe { pointer-events: none !important; }` 防止拖拽卡死。

```ts
export function attachSplitPaneResizer(options: {
  resizer: HTMLElement;
  container: HTMLElement;
  rightPane: HTMLElement;
  minLeftPx?: number;
  minRightPx?: number;
}) {
  const { resizer, container, rightPane, minLeftPx = 380, minRightPx = 420 } = options;
  let startX: number | null = null;
  let dragging = false;

  const onPointerDown = (e: PointerEvent) => {
    startX = e.clientX;
    dragging = false;
    resizer.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (startX === null) return;
    if (!dragging && Math.abs(e.clientX - startX) <= 4) return; // 4px 移动死区
    if (!dragging) {
      dragging = true;
      document.documentElement.setAttribute("data-pane-dragging", "true");
    }
    const rect = container.getBoundingClientRect();
    const nextWidth = Math.max(minRightPx, Math.min(rect.width - minLeftPx, rect.right - e.clientX));
    rightPane.style.width = `${nextWidth}px`;
  };

  const onPointerUp = () => {
    startX = null;
    dragging = false;
    document.documentElement.removeAttribute("data-pane-dragging");
  };

  const onDoubleClick = () => {
    rightPane.style.width = "50%";
  };

  resizer.addEventListener("pointerdown", onPointerDown);
  resizer.addEventListener("pointermove", onPointerMove);
  resizer.addEventListener("pointerup", onPointerUp);
  resizer.addEventListener("dblclick", onDoubleClick);

  return () => {
    resizer.removeEventListener("pointerdown", onPointerDown);
    resizer.removeEventListener("pointermove", onPointerMove);
    resizer.removeEventListener("pointerup", onPointerUp);
    resizer.removeEventListener("dblclick", onDoubleClick);
  };
}
```

---

## 4. 长文件名双向中间截断（永远保留扩展名）

配合 `claude-classic-components.css` 的 `.cds-mid-truncate` 使用，确保类似 `deep_learning_architecture_spec_final_v3.tsx` 始终保留 `.tsx`。

```ts
export function splitFilenameForMidTruncate(filename: string): { stem: string; ext: string } {
  const lastDot = filename.lastIndexOf(".");
  if (lastDot <= 0 || lastDot === filename.length - 1) {
    return { stem: filename, ext: "" };
  }
  return {
    stem: filename.slice(0, lastDot),
    ext: filename.slice(lastDot),
  };
}
```

---

## 5. 可选 Web Audio 纯代码轻提示音（零外部音频资产，音量 <= 30%）

仅作为可选开关启用，禁止引入 `.mp3` / `.wav` 录音文件。

```ts
let sharedAudioCtx: AudioContext | null = null;

export function playClassicChime(kind: "send" | "complete", volume = 0.3) {
  const clampedVol = Math.min(0.3, Math.max(0, volume));
  const freqs = kind === "send" ? [440, 587.33] : [523.25, 659.25];
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  sharedAudioCtx = sharedAudioCtx || new AudioCtx();
  const now = sharedAudioCtx.currentTime;
  const peakGain = 0.2 * clampedVol; // 轻柔不刺耳

  freqs.forEach((freq, idx) => {
    const osc = sharedAudioCtx!.createOscillator();
    const gain = sharedAudioCtx!.createGain();
    const start = now + idx * 0.045;
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
    osc.connect(gain);
    gain.connect(sharedAudioCtx!.destination);
    osc.start(start);
    osc.stop(start + 0.15);
  });
}
```

---

## 6. Artifact 预览沙箱安全底线

渲染 LLM 生成的 HTML/React/SVG 预览 `iframe` 时：
- 严格设置 `sandbox="allow-scripts"`，**严禁包含 `allow-same-origin`**；
- 宿主与 `iframe` 通信必须校验 `event.origin` 与消息通道；
- 触发下载、剪贴板或外链跳转前必须校验 `navigator.userActivation.isActive`。

---

## 7. 超长用户消息折叠（300px 阈值测量与 Popover 方向避让）

用户气泡正文高度超过 `300px`（`layout.userBlockCollapseThresholdPx`）时挂 `data-collapsed="true"` 触发底部 `3rem` 渐隐遮罩并显示 `Show more` / `Show less` 按钮；留约 `8px` 迟滞避免单行误差反复抖动：

```ts
export function shouldCollapseUserBlock(contentEl: HTMLElement, thresholdPx = 300): boolean {
  return contentEl.scrollHeight > thresholdPx + 8;
}
```

- React 应在 `useLayoutEffect` 中测量，编辑态（`data-editing="true"`）不折叠。
- `.cds-popover-menu` 默认向上弹出（适配底部停靠输入框）。在 Welcome 页或 Projects 页等输入框靠近视口上沿的场景，若触发器距视口顶部小于 `240px`，给菜单加 `.drop-down` 改为向下弹出，避免被视口上沿裁切。
