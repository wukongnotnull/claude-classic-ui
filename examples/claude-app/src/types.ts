export type ThemeMode = "light" | "dark";
export type FontMode = "default" | "system" | "dyslexic";
export type PlatformMode = "web" | "macos-desktop";
export type StyleOption = "Normal" | "Concise" | "Explanatory" | "Formal";
export type ModelOption = "Claude 3.7 Sonnet" | "Claude 3.5 Sonnet" | "Claude 3.5 Haiku";

export type AppView = "welcome" | "chat" | "projects";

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

export interface ArtifactVersion {
  version: string;
  label: string;
  html: string;
}

export interface ArtifactItem {
  id: string;
  title: string;
  subtitle: string;
  language: string;
  filename: string;
  versions: ArtifactVersion[];
}

export interface MessageNode {
  id: string;
  parentId: string | null;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  attachments?: AttachmentItem[];
  thinking?: string;
  thinkingSeconds?: number;
  isThinkingStreaming?: boolean;
  isStreaming?: boolean;
  citations?: CitationSource[];
  artifactId?: string;
  feedback?: "up" | "down" | null;
  error?: string;
}

export interface Conversation {
  id: string;
  title: string;
  group: "Today" | "Previous 7 Days";
  starred: boolean;
  projectId?: string;
  updatedAt: string;
  nodes: Record<string, MessageNode>;
  childrenByParent: Record<string, string[]>;
  activeChildByParent: Record<string, string>;
}

export interface ProjectItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  customInstructions: string;
  quotaPercent: number;
  files: AttachmentItem[];
}
