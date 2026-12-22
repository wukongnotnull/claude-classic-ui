export type AppMode = "claude" | "code";
export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";
export type FontMode = "default" | "system" | "dyslexic";
export type TranscriptWidth = "narrow" | "wide";
export type TranscriptViewMode = "normal" | "focus" | "thinking" | "verbose";
export type ModelOption = "Default model" | "Claude Sonnet 4" | "Claude Opus 4" | "Claude Haiku 4";
export type PermissionMode = "Accept edits" | "Ask before edits" | "Plan mode";

export type NavRoute =
  | { mode: "claude"; view: "new" }
  | { mode: "claude"; view: "chat"; sessionId: string }
  | { mode: AppMode; view: "projects"; projectId?: string }
  | { mode: AppMode; view: "artifacts" }
  | { mode: AppMode; view: "scheduled" }
  | { mode: AppMode; view: "scheduled-new" }
  | { mode: "claude"; view: "plugins" }
  | { mode: "claude"; view: "recents" }
  | { mode: "code"; view: "new"; folderId?: string }
  | { mode: "code"; view: "session"; sessionId: string }
  | { mode: "code"; view: "plugins" }
  | { mode: "code"; view: "sessions" };

export type SearchFilterType =
  | "all"
  | "artifacts"
  | "sessions"
  | "code"
  | "projects"
  | "scheduled";

export type SettingsTabId =
  | "account"
  | "usage"
  | "appearance"
  | "your-claude"
  | "notifications"
  | "privacy"
  | "plugins"
  | "code"
  | "desktop-app"
  | "import-export"
  | "developer";

export interface AttachmentItem {
  id: string;
  name: string;
  kind: "pdf" | "md" | "ts" | "png" | "txt";
  sizeLabel: string;
  previewImage?: boolean;
}

export interface CitationSource {
  id: number;
  title: string;
  domain: string;
  url: string;
}

export interface MessageNode {
  id: string;
  parentId: string | null;
  role: "user" | "assistant" | "system-notice";
  content: string;
  timestamp: string;
  attachments?: AttachmentItem[];
  thinking?: string;
  thinkingSeconds?: number;
  isStreaming?: boolean;
  citations?: CitationSource[];
  error?: string;
}

export interface ChatSession {
  id: string;
  mode: AppMode;
  title: string;
  summary: string;
  pinned?: boolean;
  archived?: boolean;
  unread?: boolean;
  keepAwake?: boolean;
  parentSessionId?: string;
  sectionId?: string;
  groupId?: string;
  projectId?: string;
  folderId?: string;
  branch?: string;
  environment?: "Local" | "Cloud";
  prBadge?: { label: string; merged?: boolean };
  updatedAt: string;
  nodes: Record<string, MessageNode>;
  childrenByParent: Record<string, string[]>;
  activeChildByParent: Record<string, string>;
}

export interface NamedGroup {
  id: string;
  name: string;
}

export interface CodeFolderGroup {
  id: string;
  name: string;
  path: string;
  branch: string;
  collapsed?: boolean;
}

export interface ProjectItem {
  id: string;
  name: string;
  folderPath: string;
  updatedLabel: string;
  pinned: boolean;
  archived?: boolean;
  description: string;
  customInstructions: string;
  files: AttachmentItem[];
}

export interface ArtifactRecord {
  id: string;
  title: string;
  kind: "document" | "code" | "diagram";
  updatedAt: string;
  sessionTitle: string;
  previewText: string;
}

export interface ScheduledTaskItem {
  id: string;
  title: string;
  description: string;
  schedule: string;
  icon: "sun-horizon" | "envelope-open" | "calendar-blank" | "list-checks" | "lightbulb" | "binoculars" | "clock";
  enabled?: boolean;
  isTemplate?: boolean;
}

export interface PluginItem {
  id: string;
  name: string;
  kind: "connector" | "skill";
  description: string;
  status: "connected" | "available";
}

export interface AppSettingsState {
  theme: ThemePreference;
  interfaceFont: "Default · System" | "Warm Sans";
  responseFont: FontMode;
  transcriptWidth: TranscriptWidth;
  zoom: "90%" | "100%" | "110%" | "125%";
  motion: "System" | "Reduced";
  contrast: "System" | "Higher";
  popups: "Auto-dismiss" | "Stay open";
  virtualization: boolean;
  scrollToBottomOnSend: boolean;
  singleKeyShortcuts: boolean;
  lightCodeTheme: "Claude Light" | "Paper Minimal";
  darkCodeTheme: "Claude Dark" | "Warm Charcoal";
  codeFontFamily: string;
  codeFontSize: "12 px" | "Default · 13 px" | "14 px";
  switchModelsOnFlag: boolean;
  soundEnabled: boolean;
  windowActiveOverride: boolean;
  // Code settings
  autoMemory: boolean;
  outputStyle: "Default" | "Concise" | "Explanatory";
  branchPrefix: string;
  defaultTranscriptView: TranscriptViewMode;
  dynamicWorkflows: boolean;
  promptSuggestions: boolean;
  summaryAndNextSteps: boolean;
  unrelatedTaskBehavior: "Ask me" | "Start new session" | "Stay here";
  switchModelsInCode: boolean;
  autoFixPRs: boolean;
  autoArchiveAfterPR: boolean;
  builtInBrowser: boolean;
  autoOpenWrittenFiles: boolean;
  keepCookies: "Until quit" | "Session only" | "Always";
  allowBypassPermissions: boolean;
  archiveInactive: "Never" | "After 7 days" | "After 30 days";
  worktreeLocation: "Inside project" | "Sibling directory";
  strictSandbox: boolean;
  keepAwakeForCode: "While working" | "Always" | "Never";
  // Desktop app settings
  runOnStartup: boolean;
  messageAnywhereShortcut: "Tap Option twice" | "Option + Space" | "Off";
  showInMenuBar: boolean;
  keepComputerAwake: boolean;
  pauseDownloadsLowData: boolean;
  askWhereToSaveDownloads: boolean;
  storageFolder: string;
}
