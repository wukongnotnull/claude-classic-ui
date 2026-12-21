import type {
  ArtifactItem,
  CitationSource,
  Conversation,
  MessageNode,
  ModelOption,
  ProjectItem,
  StyleOption,
} from "../types";

function buildWarmPaletteArtifact(versionNote: string, includeInteractive: boolean): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      background: #faf9f5;
      color: #141413;
      line-height: 1.5;
    }
    h1 {
      font-family: Georgia, "Times New Roman", serif;
      font-weight: 400;
      font-size: 24px;
      margin: 0 0 6px;
    }
    .sub {
      font-size: 12.5px;
      color: #5e5d59;
      margin: 0 0 20px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 12px;
      margin-bottom: 20px;
    }
    .swatch {
      border-radius: 12px;
      overflow: hidden;
      background: #ffffff;
      box-shadow: 0 0 0 1px rgba(31, 30, 29, 0.12), 0 2px 8px rgba(0, 0, 0, 0.05);
      cursor: pointer;
      transition: transform 160ms cubic-bezier(0.16, 1, 0.3, 1);
    }
    .swatch:hover { transform: translateY(-2px); }
    .chip { height: 64px; }
    .meta { padding: 10px 12px; }
    .name { font-size: 12.5px; font-weight: 600; }
    .hex { font-family: ui-monospace, Menlo, monospace; font-size: 11px; color: #87867f; }
    .panel {
      background: #f5f4ed;
      border: 1px solid rgba(31, 30, 29, 0.1);
      border-radius: 12px;
      padding: 14px 16px;
      font-size: 13px;
      color: #5e5d59;
    }
    .status {
      margin-top: 12px;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 11.5px;
      color: #16a34a;
      min-height: 18px;
    }
  </style>
</head>
<body>
  <h1>Classic Warm Parchment Palette</h1>
  <p class="sub">${versionNote}</p>
  <div class="grid">
    <div class="swatch" data-hex="#FAF9F5">
      <div class="chip" style="background:#FAF9F5;border-bottom:1px solid rgba(31,30,29,0.08)"></div>
      <div class="meta"><div class="name">Surface 1 · Canvas</div><div class="hex">#FAF9F5</div></div>
    </div>
    <div class="swatch" data-hex="#F5F4ED">
      <div class="chip" style="background:#F5F4ED;border-bottom:1px solid rgba(31,30,29,0.08)"></div>
      <div class="meta"><div class="name">Surface 0 · Sidebar</div><div class="hex">#F5F4ED</div></div>
    </div>
    <div class="swatch" data-hex="#F0EEE6">
      <div class="chip" style="background:#F0EEE6;border-bottom:1px solid rgba(31,30,29,0.08)"></div>
      <div class="meta"><div class="name">User Bubble</div><div class="hex">#F0EEE6</div></div>
    </div>
    <div class="swatch" data-hex="#262624">
      <div class="chip" style="background:#262624"></div>
      <div class="meta"><div class="name">Dark Canvas</div><div class="hex">#262624</div></div>
    </div>
    <div class="swatch" data-hex="#141413">
      <div class="chip" style="background:#141413"></div>
      <div class="meta"><div class="name">Slate Ink</div><div class="hex">#141413</div></div>
    </div>
    <div class="swatch" data-hex="#D97757">
      <div class="chip" style="background:#D97757"></div>
      <div class="meta"><div class="name">Terracotta Clay</div><div class="hex">#D97757</div></div>
    </div>
  </div>
  <div class="panel">
    <strong>Sandboxed Preview</strong> — Rendered inside an isolated iframe with <code>sandbox="allow-scripts"</code> (no <code>allow-same-origin</code>). Drag the left divider or double-click it to snap back to 50/50.
  </div>
  <div class="status" id="status"></div>
  ${
    includeInteractive
      ? `<script>
    document.querySelectorAll('.swatch').forEach(function (el) {
      el.addEventListener('click', function () {
        var hex = el.getAttribute('data-hex');
        document.getElementById('status').textContent = 'Selected token ' + hex + ' (isolated sandbox)';
      });
    });
  </script>`
      : ""
  }
</body>
</html>`;
}

function buildTypographyArtifact(): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <style>
    body {
      margin: 0;
      padding: 28px;
      background: #faf9f5;
      color: #141413;
      font-family: Georgia, "Times New Roman", serif;
      line-height: 1.7;
    }
    article { max-width: 560px; margin: 0 auto; }
    h1 { font-size: 28px; font-weight: 400; margin: 0 0 12px; letter-spacing: -0.015em; }
    .meta {
      font-family: system-ui, sans-serif;
      font-size: 12px;
      color: #87867f;
      margin-bottom: 20px;
    }
    blockquote {
      margin: 18px 0;
      padding-left: 14px;
      border-left: 2.5px solid rgba(31, 30, 29, 0.22);
      color: #5e5d59;
    }
    .meter {
      margin-top: 20px;
      padding: 12px 14px;
      border-radius: 10px;
      background: #f5f4ed;
      font-family: ui-monospace, Menlo, monospace;
      font-size: 12px;
      color: #5e5d59;
    }
  </style>
</head>
<body>
  <article>
    <h1>Serif Is Claude’s Voice</h1>
    <div class="meta">Reading Column · 740px max · 16px / 1.68 leading</div>
    <p>Good reading software gets out of the way. Instead of stark white surfaces and heavy borders around every reply, warm parchment lowers luminance contrast just enough to invite sustained thought.</p>
    <blockquote>Terracotta stays quiet until an action belongs to Claude: the spark, the send button, the focus ring, and the thinking pulse.</blockquote>
    <div class="meter">Measure: ~68ch · Hairline: 0.5px @2x · Selection: warm neutral</div>
  </article>
</body>
</html>`;
}

export const INITIAL_ARTIFACTS: Record<string, ArtifactItem> = {
  "art-palette": {
    id: "art-palette",
    title: "Warm Parchment Palette Card",
    subtitle: "Interactive HTML · 2 versions",
    language: "html",
    filename: "warm-parchment-palette.html",
    versions: [
      {
        version: "v1",
        label: "v1 · Initial swatches",
        html: buildWarmPaletteArtifact(
          "Version 1 — Static warm parchment swatch reference.",
          false
        ),
      },
      {
        version: "v2",
        label: "v2 (Latest)",
        html: buildWarmPaletteArtifact(
          "Version 2 — Click any swatch to inspect its hex inside the sandboxed iframe.",
          true
        ),
      },
    ],
  },
  "art-typography": {
    id: "art-typography",
    title: "Editorial Reading Specimen",
    subtitle: "Interactive HTML · v1",
    language: "html",
    filename: "editorial-reading-specimen.html",
    versions: [
      {
        version: "v1",
        label: "v1 (Latest)",
        html: buildTypographyArtifact(),
      },
    ],
  },
};

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: "proj-classic-ui",
    name: "Claude Classic UI System",
    subtitle: "Project · Design System",
    description:
      "Warm parchment (#FAF9F5) and warm charcoal (#262624) dialogue interface built on 21-step warm grays, 20px composer geometry, and restrained terracotta actions.",
    customInstructions:
      "Follow the single-stroke border discipline: buttons inside cards, dialogs, and composers must be borderless. Never use pure #FFFFFF or #000000 as a page canvas. Reserve terracotta (#D97757 / #C6613F) strictly for Claude actions.",
    quotaPercent: 64,
    files: [
      {
        id: "pf-1",
        name: "claude_classic_design_tokens_specification_v3.md",
        kind: "md",
        sizeLabel: "18.4 KB",
      },
      {
        id: "pf-2",
        name: "warm_parchment_palette_reference_sheet.png",
        kind: "png",
        sizeLabel: "420 KB",
        previewImage: true,
      },
      {
        id: "pf-3",
        name: "interaction_guards_scroll_pinning_ime.ts",
        kind: "ts",
        sizeLabel: "6.2 KB",
      },
    ],
  },
  {
    id: "proj-editorial",
    name: "Editorial Essay Craft",
    subtitle: "Project · Writing",
    description:
      "Long-form technical essays on calm interfaces, reading ergonomics, and typography for AI-assisted thought.",
    customInstructions:
      "Write with crisp clarity and restrained warmth. Prefer concrete examples and short paragraphs over bullet-heavy filler.",
    quotaPercent: 32,
    files: [
      {
        id: "pf-4",
        name: "essay_draft_calm_reading_interfaces_final.md",
        kind: "md",
        sizeLabel: "11.8 KB",
      },
      {
        id: "pf-5",
        name: "typography_optical_weight_notes_2025.pdf",
        kind: "pdf",
        sizeLabel: "1.4 MB",
      },
    ],
  },
  {
    id: "proj-architecture",
    name: "Frontend Architecture Notes",
    subtitle: "Project · Engineering",
    description:
      "Zero-dependency browser primitives, accessible keyboard navigation, and resilient streaming state machines.",
    customInstructions:
      "Return minimal, strictly typed TypeScript. Keep Refs for high-frequency pointer and scroll guards so streaming tokens never cause unnecessary re-renders.",
    quotaPercent: 48,
    files: [
      {
        id: "pf-6",
        name: "branching_message_tree_state_machine.ts",
        kind: "ts",
        sizeLabel: "9.1 KB",
      },
    ],
  },
];

export const STARTER_PROMPTS = [
  "Walk me through the warm parchment 21-step palette & code block styling",
  "Generate an interactive Artifacts preview I can resize and inspect",
  "Explain the WebKit 500ms IME guard and 150ms scroll-pinning cooldown",
  "Compare serif vs. system vs. dyslexic prose typography settings",
];

function createConversationFromLinear(
  base: Omit<Conversation, "nodes" | "childrenByParent" | "activeChildByParent">,
  messages: Omit<MessageNode, "parentId">[]
): Conversation {
  const nodes: Record<string, MessageNode> = {};
  const childrenByParent: Record<string, string[]> = {};
  const activeChildByParent: Record<string, string> = {};

  let prevId: string | null = null;
  for (const msg of messages) {
    const parentKey = prevId ?? "root";
    nodes[msg.id] = { ...msg, parentId: prevId };
    childrenByParent[parentKey] = [...(childrenByParent[parentKey] ?? []), msg.id];
    activeChildByParent[parentKey] = msg.id;
    prevId = msg.id;
  }

  return {
    ...base,
    nodes,
    childrenByParent,
    activeChildByParent,
  };
}

const LONG_USER_PROMPT = `Here is a complete design audit checklist I want to verify across both Light (Warm Parchment) and Dark (Warm Charcoal) modes before we ship the prototype. Please keep this full specification in mind as we iterate:

1. Canvas & Surfaces:
   - Light mode canvas stays at #FAF9F5 (--cds-surface-1), sidebar at #F5F4ED (--cds-surface-0), and right-aligned user bubbles at #F0EEE6 (--cds-bg-user-message).
   - Dark mode canvas stays at #262624, sidebar at #1F1E1D, composer & elevated cards at #30302E, and recessed user bubbles at #141413.
   - Never introduce cold #FFFFFF or #000000 page backgrounds anywhere in the workspace.

2. Typography & Reading Ergonomics:
   - Assistant prose must inherit var(--cds-font-prose) so switching Default (Serif), Match system (Sans), and Dyslexic friendly in Settings updates the entire thread immediately.
   - Dynamic counters, branch indices (1 / 2), timers, and quota percentages use tabular-nums so digits never jitter horizontally.
   - Text selection uses warm neutral ink wash rather than browser-default cold blue.

3. Single-Stroke Border Discipline & Terracotta Restraint:
   - From canvas to any interactive control, cross at most one closed border. Buttons inside composers, dialogs, and cards must be borderless.
   - Terracotta (#D97757 / #C6613F) is reserved strictly for Claude actions: spark, send button, thinking pulse, drag highlight, focus ring, selected menu item, and New chat.

4. Interaction Guards:
   - CJK IME composition guard with 500ms WebKit post-composition cooldown so pressing Enter to confirm kanji/hanzi never sends prematurely.
   - Streaming scroll pin guard with 150ms user input cooldown and 40px bottom tolerance so scrolling up while Claude streams never fights the user.
   - Artifacts divider with 4px drag dead-zone, iframe pointer-event shield, edge auto-collapse below 240px, and double-click 50/50 reset.`;

const conv1 = createConversationFromLinear(
  {
    id: "conv-classic-system",
    title: "Warm Parchment Design System & Artifacts",
    group: "Today",
    starred: true,
    projectId: "proj-classic-ui",
    updatedAt: "2m ago",
  },
  [
    {
      id: "m-1",
      role: "user",
      timestamp: "2:14 PM",
      content:
        "Show me how the classic warm parchment palette, syntax-highlighted code blocks, citations, and Artifacts split-pane fit together.",
    },
    {
      id: "m-2",
      role: "assistant",
      timestamp: "2:14 PM",
      thinkingSeconds: 2.4,
      thinking:
        "> Review Layer 1 tokens: light canvas #FAF9F5, sidebar #F5F4ED, user bubble #F0EEE6.\n> Keep AI prose borderless on the canvas and bind font-family to var(--cds-font-prose).\n> Include warm editorial syntax tokens, inline citation pills, and a sandboxed HTML Artifact.",
      artifactId: "art-palette",
      citations: [
        {
          id: 1,
          title: "Classic Warm Parchment & 21-Step Warm Gray Palette",
          domain: "claude-classic-ui.spec",
          url: "#source-palette",
        },
        {
          id: 2,
          title: "Streaming Scroll-Pinning & 150ms Cooldown Guard",
          domain: "interaction-guards.md",
          url: "#source-scroll",
        },
        {
          id: 3,
          title: "Single-Stroke Border Discipline & Terracotta Restraint",
          domain: "design-system.md",
          url: "#source-borders",
        },
      ],
      content: `## Why Warm Parchment Feels Calm

What gives classic **Claude** its unmistakable editorial warmth is a restrained 21-step warm gray ramp paired with borderless prose directly on the canvas [1]. Instead of surrounding every assistant message in a box, text breathes in a \`740px\` reading column bound to \`var(--cds-font-prose)\`.

> Reserve terracotta (\`#D97757\`) for moments that belong to Claude — the 12-petal spark, the send action, the thinking pulse, and focus rings [3]. Everything structural steps back into warm stone and parchment.

### Core Surface Hierarchy

| Surface Token | Light · Parchment | Dark · Charcoal | Role |
| --- | --- | --- | --- |
| \`--cds-surface-0\` | \`#F5F4ED\` | \`#1F1E1D\` | Collapsible sidebar & thinking cards |
| \`--cds-surface-1\` | \`#FAF9F5\` | \`#262624\` | Main reading canvas |
| \`--cds-surface-3\` | \`#FFFFFF\` | \`#30302E\` | 20px composer & floating controls |
| \`--cds-bg-user-message\` | \`#F0EEE6\` | \`#141413\` | Right-aligned user bubble (18px) |

### Scroll-Pinning Guard in TypeScript

During token streaming, any user wheel, touch, or pointer input releases bottom pinning for \`150ms\` so the viewport never fights your reading position [2]:

\`\`\`ts
// 40px bottom tolerance + 150ms cooldown lock
export function shouldAutoFollow(
  el: HTMLElement,
  lastUserInputAt: number,
  pinned: boolean
): boolean {
  if (performance.now() - lastUserInputAt <= 150) return false;
  const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
  return pinned || distFromBottom <= 40;
}
\`\`\`

- Click **Warm Parchment Palette Card** below to open the resizable Artifacts split-pane.
- Try editing your message above or toggling **Light / Dark** and **Chat font** in Settings (\`⌘K\` searches all chats).`,
    },
    {
      id: "m-3",
      role: "user",
      timestamp: "2:18 PM",
      content: LONG_USER_PROMPT,
    },
    {
      id: "m-4",
      role: "assistant",
      timestamp: "2:18 PM",
      thinkingSeconds: 1.7,
      thinking:
        "> Confirm the long user prompt triggers the 300px fade-out mask with Show more / Show less.\n> Summarize verification steps concisely.",
      content: `That checklist covers every visual invariant and runtime guard. Notice that your prompt above exceeds \`300px\`, so it automatically collapses with a \`3rem\` bottom gradient mask and a **Show more** toggle.

You can also click **Edit** on any user message to create a branch and navigate between versions with \`1 / 2\` controls right below the bubble.`,
    },
  ]
);

// Add a pre-seeded second branch on m-1 so branch navigation is immediately discoverable too
const altUserId = "m-1-v2";
const altAssistantId = "m-2-v2";
conv1.nodes[altUserId] = {
  id: altUserId,
  parentId: null,
  role: "user",
  timestamp: "2:12 PM",
  content:
    "Give me a concise summary of the classic Claude color tokens and typography defaults.",
};
conv1.nodes[altAssistantId] = {
  id: altAssistantId,
  parentId: altUserId,
  role: "assistant",
  timestamp: "2:12 PM",
  thinkingSeconds: 1.2,
  thinking: "> Keep the response short and scannable while demonstrating branch switching.",
  content: `### Classic Claude in Three Lines

1. **Warm surfaces**: Light parchment \`#FAF9F5\` canvas with \`#F5F4ED\` sidebar; Dark charcoal \`#262624\` canvas with \`#1F1E1D\` sidebar.
2. **Editorial typography**: Default serif voice (\`Newsreader\` / \`Source Serif 4\` / \`Georgia\`) at \`16px / 1.68\`, switchable to system sans or dyslexic-friendly spacing.
3. **Classic geometry**: \`20px\` composer radius, \`18px\` right-aligned user bubbles capped at \`85%\` width, and \`288px\` sidebar with hover-edge flyout.`,
};
// Keep m-1 as active branch 2/2 and altUserId as branch 1/2
conv1.childrenByParent["root"] = [altUserId, "m-1"];
conv1.childrenByParent[altUserId] = [altAssistantId];
conv1.activeChildByParent[altUserId] = altAssistantId;
conv1.activeChildByParent["root"] = "m-1";

const conv2 = createConversationFromLinear(
  {
    id: "conv-typography",
    title: "Serif Voice & Three-Mode Font Switching",
    group: "Today",
    starred: true,
    projectId: "proj-editorial",
    updatedAt: "1h ago",
  },
  [
    {
      id: "m-201",
      role: "user",
      timestamp: "1:05 PM",
      content:
        "Why does switching between Default, Match system, and Dyslexic friendly only change the assistant prose and not the sidebar chrome?",
    },
    {
      id: "m-202",
      role: "assistant",
      timestamp: "1:05 PM",
      thinkingSeconds: 1.9,
      thinking:
        "> Explain the semantic split between --cds-font-sans (UI chrome) and --cds-font-prose (assistant reading voice).\n> Attach the Editorial Reading Specimen artifact.",
      artifactId: "art-typography",
      content: `Keeping UI chrome on \`--cds-font-sans\` while binding \`.cds-prose\` to \`--cds-font-prose\` preserves compact, predictable button heights (\`32px\`) and sidebar row rhythm (\`38px\`) regardless of the reader's prose preference.

\`\`\`css
[data-font="system"] {
  --cds-font-prose: var(--cds-font-sans);
  --cds-prose-size: 15px;
  --cds-prose-leading: 1.62;
}
[data-font="dyslexic"] {
  --cds-font-prose: var(--cds-font-dyslexic);
  --cds-prose-size: 15.5px;
  --cds-prose-leading: 1.78;
  --cds-prose-tracking: 0.025em;
}
\`\`\`

Open **Settings** from the sidebar footer and toggle all three modes while viewing this reply to watch the prose reflow cleanly.`,
    },
  ]
);

const conv3 = createConversationFromLinear(
  {
    id: "conv-ime-guards",
    title: "WebKit 500ms CJK IME Guard Implementation",
    group: "Previous 7 Days",
    starred: false,
    projectId: "proj-architecture",
    updatedAt: "3d ago",
  },
  [
    {
      id: "m-301",
      role: "user",
      timestamp: "May 12",
      content: "Why isn't checking e.isComposing enough for Chinese and Japanese IME in Safari?",
    },
    {
      id: "m-302",
      role: "assistant",
      timestamp: "May 12",
      content: `In Safari and WebKit-based shells (such as Tauri on macOS), \`compositionend\` fires *before* the confirming \`Enter\` key's \`keydown\` event. By the time your \`onKeyDown\` listener runs, \`e.isComposing\` is already \`false\`.

Recording \`e.timeStamp\` on \`compositionend\` in a mutable \`useRef\` and suppressing any \`Enter\` within \`500ms\` on WebKit prevents accidental sends without adding latency to normal typing.`,
    },
  ]
);

const conv4 = createConversationFromLinear(
  {
    id: "conv-split-pane",
    title: "Artifacts Split-Pane Drag Physics & Sandbox",
    group: "Previous 7 Days",
    starred: false,
    projectId: "proj-classic-ui",
    updatedAt: "5d ago",
  },
  [
    {
      id: "m-401",
      role: "user",
      timestamp: "May 10",
      content: "What prevents an iframe from swallowing pointer events while resizing a split pane?",
    },
    {
      id: "m-402",
      role: "assistant",
      timestamp: "May 10",
      content: `Once pointer movement crosses the \`4px\` dead-zone, attach \`data-pane-dragging="true"\` to \`document.documentElement\`. Layer 3 applies:

\`\`\`css
[data-pane-dragging="true"] iframe {
  pointer-events: none !important;
}
\`\`\`

Combined with \`setPointerCapture\`, dragging across the sandboxed preview stays silky smooth even at fast pointer speeds.`,
    },
  ]
);

export const INITIAL_CONVERSATIONS: Conversation[] = [conv1, conv2, conv3, conv4];

export interface SimulatedReplyPlan {
  thinking: string;
  content: string;
  citations?: CitationSource[];
  artifactId?: string;
}

export function buildSimulatedReply(
  prompt: string,
  model: ModelOption,
  style: StyleOption
): SimulatedReplyPlan {
  const lower = prompt.toLowerCase();

  if (lower.includes("artifact") || lower.includes("split") || lower.includes("preview")) {
    return {
      thinking: `> Model: ${model} · Style: ${style}\n> User asked for an interactive Artifacts preview.\n> Prepare sandboxed HTML card with warm parchment tokens and explain divider controls.`,
      artifactId: "art-palette",
      content: `I’ve prepared an interactive **Warm Parchment Palette Card** in the Artifacts split-pane.

- **Drag** the \`9px\` center divider (it waits past a \`4px\` dead-zone before activating).
- **Double-click** the divider (or focus it and press \`Enter\`) to smoothly snap back to \`50 / 50\`.
- Drag it narrower than \`240px\` to auto-collapse the pane, or switch between **Preview** and **Code** in the header.

\`\`\`html
<iframe
  class="cds-artifact-frame"
  sandbox="allow-scripts"
  title="Warm Parchment Palette Card"
></iframe>
\`\`\``,
    };
  }

  if (lower.includes("ime") || lower.includes("scroll") || lower.includes("guard")) {
    return {
      thinking: `> Model: ${model} · Style: ${style}\n> Summarize the two critical chat runtime guards: WebKit IME 500ms cooldown and scroll-pin 150ms cooldown.`,
      citations: [
        {
          id: 1,
          title: "WebKit 500ms Post-Composition IME Guard",
          domain: "interaction-guards.md",
          url: "#ime-guard",
        },
        {
          id: 2,
          title: "Scroll-Pinning 40px Tolerance & 150ms Cooldown",
          domain: "interaction-guards.md",
          url: "#scroll-guard",
        },
      ],
      content: `Here are the two interaction guards keeping this conversation stream calm under real-world typing and streaming [1]:

1. **CJK IME Double Guard**: Checks \`e.nativeEvent.isComposing\`, \`keyCode === 229\`, and a \`500ms\` post-\`compositionend\` window on WebKit so confirming a character never submits early [1].
2. **Scroll-Pinning Guard**: Any \`wheel\`, \`touchmove\`, or \`pointerdown\` event immediately unpins auto-scroll and opens a \`150ms\` cooldown [2]. Scrolling back within \`40px\` of the bottom seamlessly re-pins.

\`\`\`ts
const COOLDOWN_MS = 150;
const BOTTOM_TOLERANCE_PX = 40;
if (performance.now() - lastUserInputAt > COOLDOWN_MS) {
  const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
  if (gap <= BOTTOM_TOLERANCE_PX) pinned = true;
}
\`\`\``,
    };
  }

  const styleNote: Record<StyleOption, string> = {
    Normal: "balanced, clear explanation",
    Concise: "tight, high-signal answer",
    Explanatory: "step-by-step walkthrough with rationale",
    Formal: "structured, formal editorial summary",
  };

  return {
    thinking: `> Active model: ${model}\n> Tone style: ${style} (${styleNote[style]})\n> Compose a warm parchment Markdown response with structured typography and a TypeScript snippet.`,
    citations: [
      {
        id: 1,
        title: "claude-classic-ui Design Tokens & Palette",
        domain: "claude-classic.css",
        url: "#tokens",
      },
    ],
    content: `### Response (${model} · ${style})

You asked: *“${prompt.slice(0, 120)}${prompt.length > 120 ? "…" : ""}”*

In **${style}** style, here is a ${styleNote[style]} grounded in the warm parchment system [1]:

- **Surface calm**: All reading flows sit directly on \`#FAF9F5\` (light) or \`#262624\` (dark) without wrapping boxes.
- **Restrained accents**: Only Claude actions carry terracotta \`#D97757\`; links, citations, and secondary controls remain neutral warm ink.
- **Responsive chrome**: Narrowing the viewport below \`900px\` automatically collapses the \`288px\` sidebar into a left-edge hover drawer.

\`\`\`ts
export const replyMeta = {
  model: "${model}",
  style: "${style}",
  composerRadius: "20px",
  bubbleRadius: "18px",
} as const;
\`\`\`

Try scrolling up while a reply streams to test the scroll-pinning guard, or click **Edit** on your message to branch this turn.`,
  };
}

export function getActiveThread(conv: Conversation): MessageNode[] {
  const result: MessageNode[] = [];
  let parentKey = "root";
  const visited = new Set<string>();

  while (true) {
    const children = conv.childrenByParent[parentKey];
    if (!children || children.length === 0) break;
    const activeId =
      conv.activeChildByParent[parentKey] && children.includes(conv.activeChildByParent[parentKey])
        ? conv.activeChildByParent[parentKey]
        : children[children.length - 1];
    if (visited.has(activeId)) break;
    visited.add(activeId);
    const node = conv.nodes[activeId];
    if (!node) break;
    result.push(node);
    parentKey = activeId;
  }

  return result;
}
