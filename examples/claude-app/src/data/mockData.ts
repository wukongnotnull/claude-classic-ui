import type {
  AppSettingsState,
  ArtifactRecord,
  ChatSession,
  CodeFolderGroup,
  MessageNode,
  ProjectItem,
  ScheduledTaskItem,
} from "../types";

export const APP_VERSION_LABEL = "19.39161.4";

export const DEFAULT_USER = {
  name: "Alex",
  initials: "A",
  email: "alex@example.com",
  plan: "Pro",
};

export const INITIAL_SETTINGS: AppSettingsState = {
  theme: "light",
  interfaceFont: "Default · System",
  responseFont: "default",
  transcriptWidth: "narrow",
  zoom: "100%",
  motion: "System",
  contrast: "System",
  popups: "Auto-dismiss",
  virtualization: true,
  scrollToBottomOnSend: true,
  singleKeyShortcuts: true,
  lightCodeTheme: "Claude Light",
  darkCodeTheme: "Claude Dark",
  codeFontFamily: "JetBrains Mono",
  codeFontSize: "Default · 13 px",
  switchModelsOnFlag: false,
  soundEnabled: false,
  windowActiveOverride: true,
  autoMemory: true,
  outputStyle: "Default",
  branchPrefix: "claude",
  defaultTranscriptView: "normal",
  dynamicWorkflows: true,
  promptSuggestions: true,
  summaryAndNextSteps: true,
  unrelatedTaskBehavior: "Ask me",
  switchModelsInCode: false,
  autoFixPRs: false,
  autoArchiveAfterPR: false,
  builtInBrowser: true,
  autoOpenWrittenFiles: false,
  keepCookies: "Until quit",
  allowBypassPermissions: false,
  archiveInactive: "Never",
  worktreeLocation: "Inside project",
  strictSandbox: false,
  keepAwakeForCode: "While working",
  runOnStartup: false,
  messageAnywhereShortcut: "Tap Option twice",
  showInMenuBar: true,
  keepComputerAwake: false,
  pauseDownloadsLowData: true,
  askWhereToSaveDownloads: false,
  storageFolder: "~/Claude",
};

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: "proj-design-notes",
    name: "Editorial Design System Notes",
    folderPath: "~/Workspace/editorial-design-notes",
    updatedLabel: "Nov 10",
    pinned: true,
    description:
      "Warm parchment surface hierarchy, typography scale, and desktop shell interaction guidelines.",
    customInstructions:
      "Always reference semantic --cds-* tokens rather than raw hex colors. Keep prose crisp and direct.",
    files: [
      {
        id: "pf-1",
        name: "warm_parchment_tokens_reference.md",
        kind: "md",
        sizeLabel: "18 KB",
      },
      {
        id: "pf-2",
        name: "desktop_window_shell_checklist.pdf",
        kind: "pdf",
        sizeLabel: "420 KB",
      },
    ],
  },
  {
    id: "proj-research-briefs",
    name: "Quarterly Product Briefs",
    folderPath: "~/Workspace/quarterly-briefs",
    updatedLabel: "Nov 6",
    pinned: false,
    description: "Structured product review memos, release notes, and research synthesis.",
    customInstructions:
      "Summarize decisions up front in three bullet points before showing supporting detail.",
    files: [
      {
        id: "pf-3",
        name: "q4_release_outline_draft.md",
        kind: "md",
        sizeLabel: "12 KB",
      },
    ],
  },
];

export const INITIAL_CODE_FOLDERS: CodeFolderGroup[] = [
  {
    id: "folder-inbox",
    name: "scratchpad",
    path: "~/Workspace",
    branch: "main",
    collapsed: true,
  },
  {
    id: "folder-design-kit",
    name: "parchment-ui-kit",
    path: "~/Workspace/parchment-ui-kit",
    branch: "main",
    collapsed: false,
  },
  {
    id: "folder-docs-site",
    name: "editorial-docs",
    path: "~/Workspace/editorial-docs",
    branch: "feat/search-palette",
    collapsed: false,
  },
  {
    id: "folder-desktop-shell",
    name: "desktop-shell-lab",
    path: "~/Workspace/desktop-shell-lab",
    branch: "main",
    collapsed: false,
  },
];

export const INITIAL_SESSIONS: ChatSession[] = [
  {
    id: "chat-project-overview",
    mode: "claude",
    title: "Warm parchment system overview",
    summary: "Summarized token layers, serif voice, and desktop window chrome.",
    projectId: "proj-design-notes",
    updatedAt: "Nov 10, 10:29 AM",
    nodes: {
      "n-1": {
        id: "n-1",
        parentId: null,
        role: "user",
        content: "Summarize how the warm parchment palette and editorial typography work together in this desktop layout.",
        timestamp: "Nov 10, 10:28 AM",
      },
      "n-2": {
        id: "n-2",
        parentId: "n-1",
        role: "assistant",
        content: `The layout separates structural chrome from reading surfaces through a quiet 21-step warm gray ramp:

- **Sidebar (\`--cds-surface-0\`)** sits slightly warmer (\`#F5F4ED\`) so navigation frames the canvas without heavy borders.
- **Main canvas (\`--cds-surface-1\`)** uses soft parchment (\`#FAF9F5\`) paired with serif prose for long-form readability.
- **User messages** sit in right-aligned \`18px\` warm stone bubbles (\`#F0EEE6\`), while assistant replies remain completely borderless.

\`\`\`css
.cds-composer {
  border-radius: var(--cds-radius-composer); /* 20px */
  background: var(--cds-surface-3);
  box-shadow: var(--cds-shadow-composer);
}
\`\`\`

Terracotta (\`--cds-clay\`) stays reserved for the brand spark, primary send action, keyboard focus ring, and active state cues.`,
        timestamp: "Nov 10, 10:29 AM",
        citations: [
          {
            id: 1,
            title: "Warm Parchment Surface Hierarchy",
            domain: "design-tokens.local",
            url: "#source-1",
          },
        ],
      },
    },
    childrenByParent: {
      __root__: ["n-1"],
      "n-1": ["n-2"],
    },
    activeChildByParent: {
      __root__: "n-1",
      "n-1": "n-2",
    },
  },
  {
    id: "chat-quick-check",
    mode: "claude",
    title: "What is this layout mode?",
    summary: "Compared Claude mode navigation against Code workspace tools.",
    updatedAt: "Nov 8, 4:15 PM",
    nodes: {
      "q-1": {
        id: "q-1",
        parentId: null,
        role: "user",
        content: "What is the difference between Claude mode and Code mode in the sidebar switcher?",
        timestamp: "Nov 8, 4:14 PM",
      },
      "q-2": {
        id: "q-2",
        parentId: "q-1",
        role: "assistant",
        content: `The top-right switcher in the sidebar toggles between two focused workspaces:

1. **Claude mode** centers on general conversations, **Projects**, **Artifacts**, **Scheduled tasks**, and **Plugins**, with \`Pinned\` and \`Recents\` threads below.
2. **Code mode** organizes sessions by local repository folder, shows PR status badges inline, adds a 3-tier command composer with context & cost indicators, and exposes the right-hand **Activity panel** for your active environment.`,
        timestamp: "Nov 8, 4:15 PM",
      },
    },
    childrenByParent: {
      __root__: ["q-1"],
      "q-1": ["q-2"],
    },
    activeChildByParent: {
      __root__: "q-1",
      "q-1": "q-2",
    },
  },
  {
    id: "chat-first-hello",
    mode: "claude",
    title: "初次问候",
    summary: "你好，我在！有什么可以帮你的吗？",
    updatedAt: "Nov 3, 5:04 PM",
    nodes: {
      "h-1": {
        id: "h-1",
        parentId: null,
        role: "user",
        content: "你好",
        timestamp: "Nov 3, 5:03 PM",
      },
      "h-2": {
        id: "h-2",
        parentId: "h-1",
        role: "assistant",
        content: "你好，我在！有什么可以帮你的吗？",
        timestamp: "Nov 3, 5:04 PM",
      },
    },
    childrenByParent: {
      __root__: ["h-1"],
      "h-1": ["h-2"],
    },
    activeChildByParent: {
      __root__: "h-1",
      "h-1": "h-2",
    },
  },
  // Code mode sessions (grouped by folder)
  {
    id: "code-session-1",
    mode: "code",
    title: "Quick workspace check",
    summary: "你好！今天想一起处理什么？",
    folderId: "folder-desktop-shell",
    branch: "main",
    environment: "Local",
    contextPercent: 4,
    contextLabel: "11.2K / 272K (4%)",
    costLabel: "$0.17",
    updatedAt: "Today, 9:12 PM",
    nodes: {
      "c1-1": {
        id: "c1-1",
        parentId: null,
        role: "user",
        content: "你好",
        timestamp: "9:11 PM",
      },
      "c1-2": {
        id: "c1-2",
        parentId: "c1-1",
        role: "assistant",
        content: "你好！今天想一起处理什么？",
        timestamp: "9:12 PM",
      },
    },
    childrenByParent: {
      __root__: ["c1-1"],
      "c1-1": ["c1-2"],
    },
    activeChildByParent: {
      __root__: "c1-1",
      "c1-1": "c1-2",
    },
  },
  {
    id: "code-session-2",
    mode: "code",
    title: "Token build pipeline cleanup",
    summary: "Generated Tailwind v4 theme file and verified drift checks pass.",
    folderId: "folder-design-kit",
    branch: "main",
    environment: "Local",
    prBadge: { label: "Merged", merged: true },
    contextPercent: 18,
    contextLabel: "48.9K / 272K (18%)",
    costLabel: "$0.42",
    updatedAt: "Yesterday",
    nodes: {
      "c2-1": {
        id: "c2-1",
        parentId: null,
        role: "user",
        content: "Check whether the generated Tailwind v4 token sheet stays in sync with claude-classic.css.",
        timestamp: "Yesterday, 4:20 PM",
      },
      "c2-2": {
        id: "c2-2",
        parentId: "c2-1",
        role: "assistant",
        content: `Verified \`scripts/build-tokens.mjs\` and ran the drift suite:

- All semantic tokens map cleanly into \`@theme inline\` without circular references.
- \`npm run verify\` and \`npm test\` both pass cleanly.

\`\`\`bash
npm run build:tokens && npm run verify
\`\`\``,
        timestamp: "Yesterday, 4:21 PM",
      },
    },
    childrenByParent: {
      __root__: ["c2-1"],
      "c2-1": ["c2-2"],
    },
    activeChildByParent: {
      __root__: "c2-1",
      "c2-1": "c2-2",
    },
  },
  {
    id: "code-session-3",
    mode: "code",
    title: "Command palette keyboard shortcuts",
    summary: "Added Left/Right type tab navigation and / filter hint bar.",
    folderId: "folder-docs-site",
    branch: "feat/search-palette",
    environment: "Local",
    prBadge: { label: "PR #142", merged: false },
    contextPercent: 12,
    contextLabel: "32.6K / 272K (12%)",
    costLabel: "$0.29",
    updatedAt: "Nov 18",
    nodes: {
      "c3-1": {
        id: "c3-1",
        parentId: null,
        role: "user",
        content: "Wire Left and Right arrow keys to switch filter tabs inside the Search command palette.",
        timestamp: "Nov 18, 2:10 PM",
      },
      "c3-2": {
        id: "c3-2",
        parentId: "c3-1",
        role: "assistant",
        content:
          "Wired `ArrowLeft` and `ArrowRight` to cycle through **All / Artifacts / Sessions / Code / Projects / Scheduled** while keeping `ArrowUp` / `ArrowDown` bound to result rows.",
        timestamp: "Nov 18, 2:11 PM",
      },
    },
    childrenByParent: {
      __root__: ["c3-1"],
      "c3-1": ["c3-2"],
    },
    activeChildByParent: {
      __root__: "c3-1",
      "c3-1": "c3-2",
    },
  },
  {
    id: "code-session-4",
    mode: "code",
    title: "Window focus & traffic light spacer",
    summary: "Synced BrowserWindow focus/blur and fullscreen inset spacing.",
    folderId: "folder-desktop-shell",
    branch: "main",
    environment: "Local",
    contextPercent: 9,
    contextLabel: "24.5K / 272K (9%)",
    costLabel: "$0.21",
    updatedAt: "Nov 15",
    nodes: {
      "c4-1": {
        id: "c4-1",
        parentId: null,
        role: "user",
        content: "Make sure collapsed chat headers reserve 74px for macOS traffic lights when not in full screen.",
        timestamp: "Nov 15, 11:02 AM",
      },
      "c4-2": {
        id: "c4-2",
        parentId: "c4-1",
        role: "assistant",
        content:
          "Updated the collapsed header to keep `.cds-traffic-light-slot` ahead of the sidebar toggle and reset `--cds-traffic-light-spacer` to `0px` on `enter-full-screen`.",
        timestamp: "Nov 15, 11:03 AM",
      },
    },
    childrenByParent: {
      __root__: ["c4-1"],
      "c4-1": ["c4-2"],
    },
    activeChildByParent: {
      __root__: "c4-1",
      "c4-1": "c4-2",
    },
  },
];

export const INITIAL_ARTIFACTS: ArtifactRecord[] = [];

export const SCHEDULED_TEMPLATES: ScheduledTaskItem[] = [
  {
    id: "tpl-daily-briefing",
    title: "Daily briefing",
    description: "What needs your attention today across calendar, email, and messages.",
    schedule: "Weekdays at 8:00 AM",
    icon: "sun-horizon",
    isTemplate: true,
  },
  {
    id: "tpl-inbox-triage",
    title: "Inbox triage",
    description: "Categorize your inbox and draft replies to anything urgent.",
    schedule: "Weekdays at 8:00 AM",
    icon: "envelope-open",
    isTemplate: true,
  },
  {
    id: "tpl-meeting-prep",
    title: "Meeting prep",
    description:
      "A short brief before each meeting on your calendar, covering attendees, context, and agenda.",
    schedule: "Weekdays at 8:00 AM",
    icon: "calendar-blank",
    isTemplate: true,
  },
  {
    id: "tpl-weekly-review",
    title: "Weekly review",
    description: "A Friday summary of what happened this week.",
    schedule: "Every Friday at 4:00 PM",
    icon: "list-checks",
    isTemplate: true,
  },
  {
    id: "tpl-content-ideas",
    title: "Content ideas",
    description: "Draft a few post ideas each week from the latest news in your industry.",
    schedule: "Every Monday at 9:00 AM",
    icon: "lightbulb",
    isTemplate: true,
  },
  {
    id: "tpl-monitor-topic",
    title: "Monitor a topic",
    description: "Watch for news or mentions of a topic, competitor, or keyword.",
    schedule: "Daily at 9:00 AM",
    icon: "binoculars",
    isTemplate: true,
  },
];

export function getActiveThread(session: ChatSession): MessageNode[] {
  const result: MessageNode[] = [];
  let parentKey = "__root__";
  const visited = new Set<string>();

  while (true) {
    const children = session.childrenByParent[parentKey];
    if (!children || children.length === 0) break;
    const chosenId =
      session.activeChildByParent[parentKey] &&
      children.includes(session.activeChildByParent[parentKey])
        ? session.activeChildByParent[parentKey]
        : children[children.length - 1];
    if (visited.has(chosenId)) break;
    visited.add(chosenId);
    const node = session.nodes[chosenId];
    if (!node) break;
    result.push(node);
    parentKey = chosenId;
  }

  return result;
}

export function buildSimulatedReply(prompt: string, mode: "claude" | "code"): string {
  const cleaned = prompt.trim();
  if (mode === "code") {
    return `Reviewed your request in the active local workspace:

> ${cleaned.slice(0, 140)}${cleaned.length > 140 ? "…" : ""}

\`\`\`bash
git status --short && npm run build
\`\`\`

Everything stays within the warm parchment \`claude-classic-ui\` token system—no changes were written to disk in this interactive prototype.`;
  }

  return `Here is a concise response for **${cleaned.slice(0, 80)}${cleaned.length > 80 ? "…" : ""}**:

- **Navigation & UX** follow the desktop layout (\`Claude\` / \`Code\` modes, global \`⌘K\` search, \`Projects\`, \`Artifacts\`, \`Scheduled\`, and \`Plugins\`).
- **Visual design** remains 100% grounded in the classic warm parchment palette (\`#FAF9F5\` canvas, \`#F5F4ED\` sidebar, terracotta accents).`;
}
