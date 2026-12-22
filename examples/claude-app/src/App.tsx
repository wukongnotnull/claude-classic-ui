import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityPanel } from "./components/ActivityPanel";
import { ArtifactsView } from "./components/ArtifactsView";
import { CommandPalette } from "./components/CommandPalette";
import { CreateProjectDialog } from "./components/CreateProjectDialog";
import { Dialog } from "./components/Dialog";
import { Composer } from "./components/Composer";
import { Icon, IconSprite, SparkIcon } from "./components/Icons";
import { MessageItem } from "./components/MessageItem";
import { MenuTrigger } from "./components/NestedMenu";
import { PluginsView } from "./components/PluginsView";
import { ProjectsView } from "./components/ProjectsView";
import { RecentsView } from "./components/RecentsView";
import { ScheduledTaskForm } from "./components/ScheduledTaskForm";
import { ScheduledView } from "./components/ScheduledView";
import { SettingsModal } from "./components/SettingsModal";
import { useSidePanels, type SidePanelKind } from "./components/SidePanel";
import { Sidebar } from "./components/Sidebar";
import { buildProjectMenu, buildSessionMenu, type SessionMenuContext } from "./utils/sessionMenu";
import {
  buildSimulatedReply,
  getActiveThread,
  INITIAL_ARTIFACTS,
  INITIAL_CODE_FOLDERS,
  INITIAL_PROJECTS,
  INITIAL_SESSIONS,
  INITIAL_SETTINGS,
} from "./data/mockData";
import type {
  NamedGroup,
  AppMode,
  AppSettingsState,
  ArtifactRecord,
  AttachmentItem,
  ChatSession,
  CodeFolderGroup,
  MessageNode,
  ModelOption,
  NavRoute,
  PermissionMode,
  PluginItem,
  ProjectItem,
  ResolvedTheme,
  ScheduledTaskItem,
  SearchFilterType,
  SettingsTabId,
} from "./types";
import {
  formatShortTime,
  getGreeting,
  playClassicChime,
  RUNTIME_GUARDS,
} from "./utils/guards";

interface ActiveStream {
  sessionId: string;
  msgId: string;
  intervalId: number;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettingsState>(INITIAL_SETTINGS);
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-color-scheme: dark)").matches
      : false
  );
  const [windowFocused, setWindowFocused] = useState(true);

  // Atomic navigation history stack (prevents index/entries desync on repeated clicks)
  const [navState, setNavState] = useState<{ entries: NavRoute[]; index: number }>({
    entries: [{ mode: "claude", view: "chat", sessionId: INITIAL_SESSIONS[0].id }],
    index: 0,
  });
  const route = navState.entries[navState.index] ?? navState.entries[0];
  const mode: AppMode = route.mode;

  // Data state (100% sanitized local prototype data)
  const [sessions, setSessions] = useState<ChatSession[]>(INITIAL_SESSIONS);
  const [projects, setProjects] = useState<ProjectItem[]>(INITIAL_PROJECTS);
  const [codeFolders, setCodeFolders] = useState<CodeFolderGroup[]>(INITIAL_CODE_FOLDERS);
  const [artifacts, setArtifacts] = useState<ArtifactRecord[]>(INITIAL_ARTIFACTS);
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTaskItem[]>([]);
  const [plugins, setPlugins] = useState<PluginItem[]>([]);
  const [sections, setSections] = useState<NamedGroup[]>([]);
  const [groups, setGroups] = useState<NamedGroup[]>([]);
  const [renameRequest, setRenameRequest] = useState<{ id: string; nonce: number } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatSession | null>(null);
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  // Layout & panels
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [manualCollapsed, setManualCollapsed] = useState(false);
  const [narrowCollapsed, setNarrowCollapsed] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(`(max-width: ${RUNTIME_GUARDS.responsiveSidebarBreakpointPx}px)`).matches
      : false
  );
  const [sidebarHoverOpen, setSidebarHoverOpen] = useState(false);
  const [activityPanelOpen, setActivityPanelOpen] = useState(false);
  const [sidePanelOpen, setSidePanelOpen] = useState(false);
  // The panels hook is created further down (it needs the active folder); shortcuts and
  // the Activity panel reach it through this ref.
  const chatColumnRef = useRef<HTMLDivElement | null>(null);
  const [chatColumnWidth, setChatColumnWidth] = useState(Number.POSITIVE_INFINITY);
  useEffect(() => {
    const el = chatColumnRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setChatColumnWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const openPanelTabRef = useRef<(kind: SidePanelKind) => void>(() => {});
  const openSidePanelTab = useCallback((kind: SidePanelKind) => {
    setSidePanelOpen(true);
    openPanelTabRef.current(kind);
  }, []);
  const [savedEnvs, setSavedEnvs] = useState<Record<string, boolean>>({});

  // Composer state
  const [composerText, setComposerText] = useState("");
  const [composerAttachments, setComposerAttachments] = useState<AttachmentItem[]>([]);
  const [model, setModel] = useState<ModelOption>("Default model");
  const [welcomeProjectId, setWelcomeProjectId] = useState<string | undefined>(undefined);
  const [selectedFolderId, setSelectedFolderId] = useState<string>(INITIAL_CODE_FOLDERS[1].id);
  const [codeEnvironment, setCodeEnvironment] = useState<"Local" | "Cloud">("Local");
  const [permissionMode, setPermissionMode] = useState<PermissionMode>("Accept edits");
  const [autoMode, setAutoMode] = useState(false);

  // Modals & search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialTab, setSearchInitialTab] = useState<SearchFilterType>("all");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTabId>("appearance");

  // Streaming & toast
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamTick, setStreamTick] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const activeStreamRef = useRef<ActiveStream | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const chatStreamRef = useRef<HTMLDivElement | null>(null);
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const lastUserScrollInputAtRef = useRef(0);
  const isScrollPinnedRef = useRef(true);

  const sidebarCollapsed = manualCollapsed || narrowCollapsed;

  const resolvedTheme: ResolvedTheme =
    settings.theme === "system" ? (systemDark ? "dark" : "light") : settings.theme;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2200);
  }, []);

  const updateSetting = useCallback(
    <K extends keyof AppSettingsState>(key: K, value: AppSettingsState[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  // System dark media listener
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Sync theme, font, window active, and Electron native theme
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-mode", resolvedTheme);
    root.classList.toggle("dark", resolvedTheme === "dark");
    window.claudeDesktop?.setTheme(resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font", settings.responseFont);
  }, [settings.responseFont]);

  useEffect(() => {
    const effectiveActive = windowFocused && settings.windowActiveOverride;
    document.documentElement.setAttribute("data-window-active", String(effectiveActive));
  }, [windowFocused, settings.windowActiveOverride]);

  // Electron macOS desktop shell sync
  useEffect(() => {
    const desktop = window.claudeDesktop;
    const root = document.documentElement;
    if (!desktop?.isElectron) {
      root.setAttribute("data-platform", "web");
      return;
    }

    root.setAttribute("data-platform", desktop.platform);
    let isFullScreen = false;

    const syncTrafficSpacer = () => {
      if (desktop.platform !== "macos-desktop") return;
      if (isFullScreen) {
        root.style.setProperty("--cds-traffic-light-spacer", "0px");
        return;
      }
      const zoom = desktop.getZoomFactor?.() || 1;
      const spacer = Math.round(74 / Math.min(zoom, 1));
      root.style.setProperty("--cds-traffic-light-spacer", `${spacer}px`);
    };

    void desktop.getState().then((state) => {
      setWindowFocused(state.isFocused);
      isFullScreen = state.isFullScreen;
      syncTrafficSpacer();
    });

    const offFocus = desktop.onFocusChange((focused) => setWindowFocused(focused));
    const offFullScreen = desktop.onFullScreenChange((fs) => {
      isFullScreen = fs;
      syncTrafficSpacer();
    });
    window.addEventListener("resize", syncTrafficSpacer);

    return () => {
      offFocus();
      offFullScreen();
      window.removeEventListener("resize", syncTrafficSpacer);
      root.style.removeProperty("--cds-traffic-light-spacer");
    };
  }, []);

  // Responsive <900px auto-collapse (preserving manual collapse)
  useEffect(() => {
    const mq = window.matchMedia(
      `(max-width: ${RUNTIME_GUARDS.responsiveSidebarBreakpointPx}px)`
    );
    const onChange = (e: MediaQueryListEvent) => setNarrowCollapsed(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Navigation helper with atomic Back/Forward history stack
  const navigate = useCallback((next: NavRoute) => {
    setNavState((prev) => {
      const sliced = prev.entries.slice(0, prev.index + 1);
      const current = sliced[sliced.length - 1];
      if (JSON.stringify(current) === JSON.stringify(next)) {
        return prev;
      }
      const nextEntries = [...sliced, next];
      return { entries: nextEntries, index: nextEntries.length - 1 };
    });
    setSidebarHoverOpen(false);
  }, []);

  // Global shortcuts: Cmd+K Search, Cmd+N New, Cmd+, Settings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      // Side panel tabs, as listed in the local app's New tab menu.
      const inSession = route.view === "chat" || route.view === "session";
      const tab: SidePanelKind | undefined = e.shiftKey
        ? ({ d: "Changes", p: "Browser", f: "Files" } as const)[key as "d" | "p" | "f"]
        : ({ j: "Terminal", ";": "Side chat" } as const)[key as "j" | ";"];
      if (tab && inSession) {
        e.preventDefault();
        openSidePanelTab(tab);
        return;
      }
      if (key === "k") {
        e.preventDefault();
        setSearchInitialTab("all");
        setSearchOpen((prev) => !prev);
      } else if (key === "n") {
        e.preventDefault();
        navigate({ mode, view: "new" });
      } else if (key === ",") {
        e.preventDefault();
        setSettingsOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, navigate, route.view, openSidePanelTab]);

  const activeSession = useMemo(() => {
    if (route.mode === "claude" && route.view === "chat") {
      return sessions.find((s) => s.id === route.sessionId) ?? null;
    }
    if (route.mode === "code" && route.view === "session") {
      return sessions.find((s) => s.id === route.sessionId) ?? null;
    }
    return null;
  }, [route, sessions]);

  const activeThread = useMemo(
    () => (activeSession ? getActiveThread(activeSession) : []),
    [activeSession]
  );

  const activeFolder = useMemo(() => {
    const fid =
      activeSession?.folderId ??
      (route.mode === "code" && route.view === "new" ? route.folderId : undefined) ??
      selectedFolderId;
    return codeFolders.find((f) => f.id === fid) ?? codeFolders[0];
  }, [activeSession, route, selectedFolderId, codeFolders]);

  // Stop streaming helper
  const stopStreaming = useCallback(() => {
    const current = activeStreamRef.current;
    if (!current) return;
    window.clearInterval(current.intervalId);
    activeStreamRef.current = null;
    setIsStreaming(false);
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== current.sessionId) return s;
        const node = s.nodes[current.msgId];
        if (!node) return s;
        return {
          ...s,
          nodes: {
            ...s.nodes,
            [current.msgId]: { ...node, isStreaming: false },
          },
        };
      })
    );
  }, []);

  useEffect(() => () => stopStreaming(), [stopStreaming]);

  // Streaming scroll pinning (150ms cooldown + 40px tolerance; only auto-pin while streaming)
  useEffect(() => {
    if (!isStreaming || !settings.scrollToBottomOnSend) return;
    const el = chatStreamRef.current;
    if (!el || !isScrollPinnedRef.current) return;
    if (performance.now() - lastUserScrollInputAtRef.current < RUNTIME_GUARDS.scrollPinCooldownMs) {
      return;
    }
    el.scrollTop = el.scrollHeight;
  }, [isStreaming, activeThread.length, streamTick, settings.scrollToBottomOnSend]);

  const startSimulatedResponse = useCallback(
    (sessionId: string, parentMsgId: string, prompt: string, sessionMode: AppMode) => {
      stopStreaming();
      const assistantId = `msg-a-${Date.now()}`;
      const fullReply = buildSimulatedReply(prompt, sessionMode);
      const chunks = fullReply.match(/\S+\s*/g) ?? [fullReply];

      const assistantNode: MessageNode = {
        id: assistantId,
        parentId: parentMsgId,
        role: "assistant",
        content: "",
        timestamp: formatShortTime(),
        isStreaming: true,
      };

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== sessionId) return s;
          const siblings = s.childrenByParent[parentMsgId] ?? [];
          return {
            ...s,
            summary: fullReply.replace(/[#`*>\n]+/g, " ").trim().slice(0, 72),
            updatedAt: formatShortTime(),
            nodes: { ...s.nodes, [assistantId]: assistantNode },
            childrenByParent: {
              ...s.childrenByParent,
              [parentMsgId]: [...siblings, assistantId],
            },
            activeChildByParent: {
              ...s.activeChildByParent,
              [parentMsgId]: assistantId,
            },
          };
        })
      );

      setIsStreaming(true);
      isScrollPinnedRef.current = true;

      let cursor = 0;
      const intervalId = window.setInterval(() => {
        cursor = Math.min(chunks.length, cursor + 3);
        const partial = chunks.slice(0, cursor).join("");
        const done = cursor >= chunks.length;

        setSessions((prev) =>
          prev.map((s) => {
            if (s.id !== sessionId) return s;
            const node = s.nodes[assistantId];
            if (!node) return s;
            return {
              ...s,
              nodes: {
                ...s.nodes,
                [assistantId]: {
                  ...node,
                  content: partial,
                  isStreaming: !done,
                },
              },
            };
          })
        );
        setStreamTick((t) => t + 1);

        if (done) {
          window.clearInterval(intervalId);
          activeStreamRef.current = null;
          setIsStreaming(false);
          if (settings.soundEnabled) playClassicChime("complete");
        }
      }, 36);

      activeStreamRef.current = { sessionId, msgId: assistantId, intervalId };
    },
    [stopStreaming, settings.soundEnabled]
  );

  const handleSend = useCallback(() => {
    const trimmed = composerText.trim();
    if (!trimmed && composerAttachments.length === 0) return;

    if (settings.soundEnabled) playClassicChime("send");

    const userMsgId = `msg-u-${Date.now()}`;
    const userNode: MessageNode = {
      id: userMsgId,
      parentId: null,
      role: "user",
      content: trimmed || "Attached files for review.",
      timestamp: formatShortTime(),
      attachments: composerAttachments.length > 0 ? [...composerAttachments] : undefined,
    };

    if (activeSession) {
      const thread = getActiveThread(activeSession);
      const lastId = thread.length > 0 ? thread[thread.length - 1].id : "__root__";
      userNode.parentId = lastId === "__root__" ? null : lastId;

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== activeSession.id) return s;
          const siblings = s.childrenByParent[lastId] ?? [];
          return {
            ...s,
            nodes: { ...s.nodes, [userMsgId]: userNode },
            childrenByParent: {
              ...s.childrenByParent,
              [lastId]: [...siblings, userMsgId],
            },
            activeChildByParent: {
              ...s.activeChildByParent,
              [lastId]: userMsgId,
            },
          };
        })
      );
      setComposerText("");
      setComposerAttachments([]);
      startSimulatedResponse(activeSession.id, userMsgId, userNode.content, activeSession.mode);
      return;
    }

    // Create new session in current mode
    const newId = `${mode}-session-${Date.now()}`;
    const title = (trimmed || "New conversation").slice(0, 42);
    const newSession: ChatSession = {
      id: newId,
      mode,
      title,
      summary: "Thinking…",
      projectId: mode === "claude" ? welcomeProjectId : undefined,
      folderId: mode === "code" ? activeFolder?.id : undefined,
      branch: mode === "code" ? activeFolder?.branch ?? "main" : undefined,
      environment: mode === "code" ? codeEnvironment : undefined,
      updatedAt: formatShortTime(),
      nodes: { [userMsgId]: userNode },
      childrenByParent: { __root__: [userMsgId] },
      activeChildByParent: { __root__: userMsgId },
    };

    setSessions((prev) => [newSession, ...prev]);
    setComposerText("");
    setComposerAttachments([]);
    navigate(
      mode === "code"
        ? { mode: "code", view: "session", sessionId: newId }
        : { mode: "claude", view: "chat", sessionId: newId }
    );
    startSimulatedResponse(newId, userMsgId, userNode.content, mode);
  }, [
    composerText,
    composerAttachments,
    settings.soundEnabled,
    activeSession,
    mode,
    welcomeProjectId,
    activeFolder,
    codeEnvironment,
    navigate,
    startSimulatedResponse,
  ]);

  const handleSwitchMode = (nextMode: AppMode) => {
    if (nextMode === mode) return;
    setActivityPanelOpen(nextMode === "code");
    if (nextMode === "code") {
      const firstCode = sessions.find((s) => s.mode === "code");
      navigate(
        firstCode
          ? { mode: "code", view: "session", sessionId: firstCode.id }
          : { mode: "code", view: "new" }
      );
    } else {
      const firstClaude = sessions.find((s) => s.mode === "claude");
      navigate(
        firstClaude
          ? { mode: "claude", view: "chat", sessionId: firstClaude.id }
          : { mode: "claude", view: "new" }
      );
    }
  };

  const handleAddAttachment = (kind: "file" | "screenshot" | "project") => {
    const sample: AttachmentItem =
      kind === "screenshot"
        ? {
            id: `att-${Date.now()}`,
            name: "desktop_window_capture_2026_12_21.png",
            kind: "png",
            sizeLabel: "248 KB",
            previewImage: true,
          }
        : kind === "project"
        ? {
            id: `att-${Date.now()}`,
            name: "warm_parchment_tokens_reference.md",
            kind: "md",
            sizeLabel: "18 KB",
          }
        : {
            id: `att-${Date.now()}`,
            name: "session_notes_editorial_review_draft.txt",
            kind: "txt",
            sizeLabel: "14 KB",
          };
    setComposerAttachments((prev) => [...prev, sample]);
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast("Copied to clipboard");
  };

  const handleSpinOff = (msg: MessageNode) => {
    const newId = `claude-spinoff-${Date.now()}`;
    const seedNode: MessageNode = {
      id: `msg-u-${Date.now()}`,
      parentId: null,
      role: "user",
      content: `Continue from previous response:\n\n> ${msg.content.slice(0, 160)}`,
      timestamp: formatShortTime(),
    };
    const nextSession: ChatSession = {
      id: newId,
      mode: "claude",
      title: `Follow-up: ${activeSession?.title ?? "Task"}`,
      summary: "Spun off from previous message",
      updatedAt: formatShortTime(),
      nodes: { [seedNode.id]: seedNode },
      childrenByParent: { __root__: [seedNode.id] },
      activeChildByParent: { __root__: seedNode.id },
    };
    setSessions((prev) => [nextSession, ...prev]);
    navigate({ mode: "claude", view: "chat", sessionId: newId });
    startSimulatedResponse(newId, seedNode.id, seedNode.content, "claude");
  };

  const handleEditSave = (messageId: string, nextContent: string) => {
    if (!activeSession) return;
    const orig = activeSession.nodes[messageId];
    if (!orig) return;
    const parentKey = orig.parentId ?? "__root__";
    const branchId = `msg-u-${Date.now()}`;
    const branchNode: MessageNode = {
      ...orig,
      id: branchId,
      content: nextContent,
      timestamp: formatShortTime(),
    };
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== activeSession.id) return s;
        const siblings = s.childrenByParent[parentKey] ?? [];
        return {
          ...s,
          nodes: { ...s.nodes, [branchId]: branchNode },
          childrenByParent: {
            ...s.childrenByParent,
            [parentKey]: [...siblings, branchId],
          },
          activeChildByParent: {
            ...s.activeChildByParent,
            [parentKey]: branchId,
          },
        };
      })
    );
    startSimulatedResponse(activeSession.id, branchId, nextContent, activeSession.mode);
  };

  const handleSwitchBranch = (parentKey: string, direction: -1 | 1) => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== activeSession.id) return s;
        const siblings = s.childrenByParent[parentKey] ?? [];
        const currentId = s.activeChildByParent[parentKey] ?? siblings[siblings.length - 1];
        const idx = siblings.indexOf(currentId);
        const nextIdx = Math.max(0, Math.min(siblings.length - 1, idx + direction));
        return {
          ...s,
          activeChildByParent: {
            ...s.activeChildByParent,
            [parentKey]: siblings[nextIdx],
          },
        };
      })
    );
  };

  const handleRetry = (assistantMsgId: string) => {
    if (!activeSession) return;
    const node = activeSession.nodes[assistantMsgId];
    if (!node || !node.parentId) return;
    const parentUser = activeSession.nodes[node.parentId];
    if (!parentUser) return;
    startSimulatedResponse(
      activeSession.id,
      parentUser.id,
      parentUser.content,
      activeSession.mode
    );
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeSession?.id === id) {
      navigate({ mode, view: "new" });
    }
    showToast("Conversation deleted");
  };

  const visibleProjects = useMemo(() => projects.filter((p) => !p.archived), [projects]);

  const updateSession = (id: string, patch: Partial<ChatSession>) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    if (patch.archived && activeSession?.id === id) navigate({ mode, view: "new" });
  };

  const sessionMenuContext: SessionMenuContext = {
    sessions,
    projects: visibleProjects,
    codeFolders,
    sections,
    groups,
    update: updateSession,
    fork: (id) => {
      const source = sessions.find((s) => s.id === id);
      if (!source) return;
      const forkId = `${source.mode}-fork-${Date.now()}`;
      setSessions((prev) => {
        const at = prev.findIndex((s) => s.id === id);
        const fork: ChatSession = {
          ...source,
          id: forkId,
          title: `${source.title} (fork)`,
          parentSessionId: source.id,
          pinned: false,
          unread: false,
          prBadge: undefined,
        };
        return [...prev.slice(0, at + 1), fork, ...prev.slice(at + 1)];
      });
      navigate(
        source.mode === "code"
          ? { mode: "code", view: "session", sessionId: forkId }
          : { mode: "claude", view: "chat", sessionId: forkId }
      );
    },
    requestRename: (id) => setRenameRequest({ id, nonce: Date.now() }),
    requestDelete: (id) => setDeleteTarget(sessions.find((s) => s.id === id) ?? null),
    moveToNewSection: (id) => {
      const section = { id: `section-${Date.now()}`, name: `Section ${sections.length + 1}` };
      setSections((prev) => [...prev, section]);
      updateSession(id, { sectionId: section.id });
    },
    moveToNewGroup: (id) => {
      const group = { id: `group-${Date.now()}`, name: `Group ${groups.length + 1}` };
      setGroups((prev) => [...prev, group]);
      updateSession(id, { groupId: group.id });
    },
    addToNewProject: (id) => {
      const project: ProjectItem = {
        id: `proj-${Date.now()}`,
        name: "Untitled project",
        folderPath: "~/Workspace/untitled-project",
        updatedLabel: "Just now",
        pinned: false,
        description: "",
        customInstructions: "",
        files: [],
      };
      setProjects((prev) => [project, ...prev]);
      updateSession(id, { projectId: project.id });
      showToast("Added to a new project");
    },
    copyText: (text, message) => {
      navigator.clipboard?.writeText(text).catch(() => {});
      showToast(message);
    },
    toast: showToast,
  };
  const sessionMenu = (s: ChatSession) => buildSessionMenu(s, sessionMenuContext);
  const projectMenu = (p: ProjectItem) =>
    buildProjectMenu(p, {
      togglePin: () =>
        setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, pinned: !x.pinned } : x))),
      editDetails: () => navigate({ mode, view: "projects", projectId: p.id }),
      archive: () => {
        setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, archived: true } : x)));
        showToast(`Archived “${p.name}”`);
      },
      remove: () => {
        setProjects((prev) => prev.filter((x) => x.id !== p.id));
        showToast(`Deleted “${p.name}”`);
      },
    });

  const handleCreateScheduledTask = (kind: "claude" | "manual") => {
    if (kind === "manual") {
      navigate({ mode, view: "scheduled-new" });
      return;
    }
    setComposerText("Help me set up a scheduled task.");
    navigate({ mode, view: "new" });
  };

  const handleCreateProject = (name: string, description: string, folderPath?: string) => {
    const project: ProjectItem = {
      id: `proj-${Date.now()}`,
      name,
      folderPath: folderPath ?? "",
      updatedLabel: "Just now",
      pinned: false,
      description,
      customInstructions: "",
      files: [],
    };
    setProjects((prev) => [project, ...prev]);
    showToast(`Created project “${name}”`);
    navigate({ mode, view: "projects" });
  };

  const canGoBack = navState.index > 0;
  const canGoForward = navState.index < navState.entries.length - 1;
  const maxProseWidth = settings.transcriptWidth === "wide" ? "920px" : "740px";

  const isSessionView =
    (route.mode === "claude" && route.view === "chat") ||
    (route.mode === "code" && route.view === "session");

  const panels = useSidePanels({
    visible: isSessionView && sidePanelOpen,
    folderName: activeFolder?.name ?? "workspace",
    branch: activeSession?.branch ?? activeFolder?.branch ?? "main",
    onHide: () => setSidePanelOpen(false),
    onNotice: showToast,
  });
  openPanelTabRef.current = panels.open;
  const activityPanelShown = isSessionView && activityPanelOpen;
  // The local app floats the panel at a chat width of about 715px and keeps it inline at 950px.
  const activityPanelFloating = chatColumnWidth < 760;

  const isWelcomeView =
    (route.mode === "claude" && route.view === "new") ||
    (route.mode === "code" && route.view === "new");

  return (
    <div className="cds-app-shell">
      <IconSprite />

      <Sidebar
        mode={mode}
        route={route}
        sessions={sessions}
        projects={visibleProjects}
        codeFolders={codeFolders}
        collapsed={sidebarCollapsed}
        hoverOpen={sidebarHoverOpen}
        width={sidebarWidth}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        onWidthChange={setSidebarWidth}
        onToggleCollapse={() => {
          setManualCollapsed((v) => !v);
          setSidebarHoverOpen(false);
        }}
        onHoverOpenChange={setSidebarHoverOpen}
        onGoBack={() =>
          setNavState((prev) => ({ ...prev, index: Math.max(0, prev.index - 1) }))
        }
        onGoForward={() =>
          setNavState((prev) => ({
            ...prev,
            index: Math.min(prev.entries.length - 1, prev.index + 1),
          }))
        }
        onSwitchMode={handleSwitchMode}
        onNavigate={navigate}
        onOpenSearch={(tab) => {
          setSearchInitialTab(tab ?? "all");
          setSearchOpen(true);
        }}
        onOpenSettings={(tab) => {
          setSettingsTab(tab ?? "appearance");
          setSettingsOpen(true);
        }}
        onCreateProject={() => setCreateProjectOpen(true)}
        onCreateScheduledTask={handleCreateScheduledTask}
        onCreateSection={() =>
          setSections((prev) => [...prev, { id: `section-${Date.now()}`, name: `Section ${prev.length + 1}` }])
        }
        onShowToast={showToast}
        onToggleFolderCollapse={(folderId) =>
          setCodeFolders((prev) =>
            prev.map((f) => (f.id === folderId ? { ...f, collapsed: !f.collapsed } : f))
          )
        }
        sections={sections}
        groups={groups}
        sessionMenu={sessionMenu}
        projectMenu={projectMenu}
        renameRequest={renameRequest}
        onRenameSession={(id, title) =>
          setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)))
        }
      />

      {/* Primary pane */}
      <main className="flex-1 min-w-0 flex flex-col bg-surface-1 overflow-hidden">
        {panels.zone("Top")}
        <div
          className="flex-1 min-h-0"
          style={{ display: panels.expanded === "Top" || panels.expanded === "Bottom" ? "none" : "flex" }}
        >
        {panels.zone("Left")}
        <div
          ref={chatColumnRef}
          className="relative flex-1 min-w-0 min-h-0 flex-col overflow-hidden"
          style={{
            display: panels.expanded ? "none" : "flex",
            minWidth: 320,
          }}
        >
        {/* Top bar (session tools / collapsed desktop traffic-light spacer) */}
        <header
          className={`cds-chat-header cds-desktop-drag-strip ${
            isSessionView || route.view === "scheduled-new" ? "border-b border-border-token" : ""
          }`}
        >
          <div className="cds-chat-header-left">
            {sidebarCollapsed && (
              <>
                <div className="cds-traffic-light-slot" aria-hidden="true" />
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                  aria-label="Expand sidebar"
                  onClick={() => setManualCollapsed(false)}
                >
                  <Icon name="sidebar-simple" size={16} />
                </button>
              </>
            )}

            {route.view === "scheduled-new" && (
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-[13.5px] cds-no-drag">
                <button
                  type="button"
                  className="bg-transparent border-0 p-0 cursor-pointer text-ink-secondary hover:text-ink-primary font-inherit"
                  onClick={() => navigate({ mode, view: "scheduled" })}
                >
                  Scheduled tasks
                </button>
                <span aria-hidden="true" className="text-ink-muted">/</span>
                <span className="text-ink-primary truncate" aria-current="page">
                  New local scheduled task
                </span>
              </nav>
            )}

            {isSessionView && activeSession && (
              <div className="flex items-center gap-1 min-w-0 cds-no-drag">
                <h1 className="cds-chat-header-title m-0">{activeSession.title}</h1>
                <MenuTrigger
                  label={`More options for ${activeSession.title}`}
                  items={() => sessionMenu(activeSession)}
                  renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                    <button
                      ref={triggerRef}
                      type="button"
                      className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                      aria-label={`More options for ${activeSession.title}`}
                      onClick={toggle}
                      {...ariaProps}
                    >
                      <Icon name="dots-three" size={15} />
                    </button>
                  )}
                />
              </div>
            )}
          </div>

          {isSessionView && (
            <div className="flex items-center gap-1 cds-no-drag" role="toolbar" aria-label="Page tools">
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                aria-label="Activity panel"
                aria-pressed={activityPanelOpen}
                title="Activity panel"
                onClick={() => setActivityPanelOpen((v) => !v)}
              >
                <Icon name="list-bullets" size={16} />
              </button>
              {!sidePanelOpen && (
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label="Side panel"
                  aria-pressed={false}
                  title="Side panel"
                  onClick={() => setSidePanelOpen(true)}
                >
                  <Icon name="sidebar-simple" size={16} className="-scale-x-100" />
                </button>
              )}
            </div>
          )}
        </header>

        {/* Main view body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {isWelcomeView && (
              <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center px-6 pb-16">
                <div className="w-full" style={{ maxWidth: 680 }}>
                  <div className="flex items-center justify-center gap-3 mb-7">
                    {mode === "claude" && <SparkIcon size={32} />}
                    <h1 className="font-prose text-[34px] font-normal tracking-tight text-ink-primary m-0">
                      {mode === "code" ? "What’s up next?" : getGreeting()}
                    </h1>
                  </div>

                  <Composer
                    variant={mode === "code" ? "code" : "welcome"}
                    stage="new"
                    onNotice={showToast}
                    onNavigatePlugins={() => navigate({ mode, view: "plugins" })}
                    onRequestCreateProject={() => setCreateProjectOpen(true)}
                    onNewSession={() => navigate({ mode, view: "new" })}
                    value={composerText}
                    onChange={setComposerText}
                    onSend={handleSend}
                    onStop={stopStreaming}
                    isStreaming={isStreaming}
                    model={model}
                    onModelChange={setModel}
                    attachments={composerAttachments}
                    onAddAttachment={handleAddAttachment}
                    onRemoveAttachment={(id) =>
                      setComposerAttachments((prev) => prev.filter((a) => a.id !== id))
                    }
                    projects={visibleProjects}
                    selectedProjectId={welcomeProjectId}
                    onSelectProject={setWelcomeProjectId}
                    activeFolder={activeFolder}
                    codeFolders={codeFolders}
                    onSelectFolder={setSelectedFolderId}
                    environment={codeEnvironment}
                    onEnvironmentChange={setCodeEnvironment}
                    branch={activeFolder?.branch ?? "main"}
                    permissionMode={permissionMode}
                    onPermissionModeChange={setPermissionMode}
                    autoMode={autoMode}
                    onAutoModeChange={setAutoMode}
                    textareaRef={composerTextareaRef}
                  />
                </div>
              </div>
            )}

            {isSessionView && activeSession && (
              <>
                <div
                  ref={chatStreamRef}
                  className="cds-chat-stream flex-1 min-h-0 overflow-y-auto px-6 py-6"
                  onWheel={() => {
                    lastUserScrollInputAtRef.current = performance.now();
                  }}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
                    isScrollPinnedRef.current =
                      dist <= RUNTIME_GUARDS.scrollPinBottomTolerancePx;
                  }}
                >
                  <div
                    className="mx-auto flex flex-col gap-5 pb-16"
                    style={{ maxWidth: maxProseWidth }}
                  >
                    {activeSession.mode === "code" && activeFolder && (
                      <div className="flex items-center gap-2 text-[12.5px] text-ink-muted pb-2">
                        <span>Started in {activeFolder.name}</span>
                        <span>·</span>
                        <button
                          type="button"
                          className="bg-transparent border-0 p-0 text-[12.5px] text-ink-secondary underline cursor-pointer"
                          onClick={() => {
                            setSavedEnvs((prev) => ({ ...prev, [activeFolder.id]: true }));
                            showToast(`Saved ${activeFolder.name} as environment`);
                          }}
                        >
                          {savedEnvs[activeFolder.id]
                            ? "Saved as environment"
                            : "Save as environment"}
                        </button>
                      </div>
                    )}

                    {activeThread.map((msg) => {
                      const parentKey = msg.parentId ?? "__root__";
                      const siblings = activeSession.childrenByParent[parentKey] ?? [msg.id];
                      const siblingIndex = Math.max(0, siblings.indexOf(msg.id));
                      return (
                        <MessageItem
                          key={msg.id}
                          message={msg}
                          siblingCount={siblings.length}
                          siblingIndex={siblingIndex}
                          onSwitchBranch={(dir) => handleSwitchBranch(parentKey, dir)}
                          onEditSave={handleEditSave}
                          onRetry={handleRetry}
                          onSpinOff={handleSpinOff}
                          onCopyText={handleCopyText}
                          codeActions={
                            mode === "code"
                              ? {
                                  onFork: () => sessionMenuContext.fork(activeSession.id),
                                  onRewind: () => showToast("Rewinding is not part of this prototype"),
                                  onSideChat: () => setSidePanelOpen(true),
                                }
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Bottom composer dock */}
                <div className="shrink-0 px-6 pt-2 pb-4 bg-surface-1">
                  <div className="mx-auto" style={{ maxWidth: maxProseWidth }}>
                    <Composer
                      variant={activeSession.mode === "code" ? "code" : "chat"}
                      onNotice={showToast}
                      onNavigatePlugins={() => navigate({ mode, view: "plugins" })}
                      onRequestCreateProject={() => setCreateProjectOpen(true)}
                      onNewSession={() => navigate({ mode, view: "new" })}
                      value={composerText}
                      onChange={setComposerText}
                      onSend={handleSend}
                      onStop={stopStreaming}
                      isStreaming={isStreaming}
                      model={model}
                      onModelChange={setModel}
                      attachments={composerAttachments}
                      onAddAttachment={handleAddAttachment}
                      onRemoveAttachment={(id) =>
                        setComposerAttachments((prev) => prev.filter((a) => a.id !== id))
                      }
                      activeFolder={activeFolder}
                      codeFolders={codeFolders}
                      onSelectFolder={(fid) => {
                        setSelectedFolderId(fid);
                        setSessions((prev) =>
                          prev.map((s) =>
                            s.id === activeSession.id ? { ...s, folderId: fid } : s
                          )
                        );
                      }}
                      environment={activeSession.environment ?? codeEnvironment}
                      onEnvironmentChange={(env) => {
                        setCodeEnvironment(env);
                        setSessions((prev) =>
                          prev.map((s) =>
                            s.id === activeSession.id ? { ...s, environment: env } : s
                          )
                        );
                      }}
                      branch={activeSession.branch ?? activeFolder?.branch ?? "main"}
                      permissionMode={permissionMode}
                      onPermissionModeChange={setPermissionMode}
                      autoMode={autoMode}
                      onAutoModeChange={setAutoMode}
                      textareaRef={composerTextareaRef}
                    />
                  </div>
                </div>
              </>
            )}

            {route.view === "projects" && (
              <ProjectsView
                projects={visibleProjects}
                activeProjectId={route.projectId}
                sessions={sessions}
                onSelectProject={(projectId) =>
                  navigate({ mode, view: "projects", projectId })
                }
                onTogglePinProject={(projectId) =>
                  setProjects((prev) =>
                    prev.map((p) =>
                      p.id === projectId ? { ...p, pinned: !p.pinned } : p
                    )
                  )
                }
                onRequestCreateProject={() => setCreateProjectOpen(true)}
                projectMenu={projectMenu}
                onUpdateInstructions={(projectId, text) => {
                  setProjects((prev) =>
                    prev.map((p) =>
                      p.id === projectId ? { ...p, customInstructions: text } : p
                    )
                  );
                  showToast("Project instructions saved");
                }}
                onOpenSession={(sessionId) =>
                  navigate({ mode: "claude", view: "chat", sessionId })
                }
                onStartProjectChat={(projectId) => {
                  setWelcomeProjectId(projectId);
                  navigate({ mode: "claude", view: "new" });
                }}
              />
            )}

            {((route.mode === "claude" && route.view === "recents") ||
              (route.mode === "code" && route.view === "sessions")) && (
              <RecentsView
                key={mode}
                mode={mode}
                metaOf={
                  mode === "code"
                    ? (s) => codeFolders.find((f) => f.id === s.folderId)?.name
                    : undefined
                }
                onFindMissing={
                  mode === "code" ? () => showToast("Finding missing sessions is not part of this prototype") : undefined
                }
                sessions={sessions}
                onOpenSession={(sessionId) =>
                  navigate(
                    mode === "code"
                      ? { mode: "code", view: "session", sessionId }
                      : { mode: "claude", view: "chat", sessionId }
                  )
                }
                onNewSession={() => navigate({ mode, view: "new" })}
                sessionMenu={sessionMenu}
                onSetArchived={(ids, archived) =>
                  setSessions((prev) =>
                    prev.map((s) => (ids.includes(s.id) ? { ...s, archived } : s))
                  )
                }
              />
            )}

            {route.view === "artifacts" && (
              <ArtifactsView
                artifacts={artifacts}
                onCreateArtifact={(title) => {
                  const next: ArtifactRecord = {
                    id: `art-${Date.now()}`,
                    title,
                    kind: "document",
                    updatedAt: formatShortTime(),
                    sessionTitle: "New session",
                    previewText:
                      "Interactive artifact summary generated inside the classic parchment workspace.",
                  };
                  setArtifacts((prev) => [next, ...prev]);
                  showToast(`Created artifact “${title}”`);
                }}
              />
            )}

            {route.view === "scheduled" && (
              <ScheduledView
                tasks={scheduledTasks}
                onAddTask={(task) => {
                  setScheduledTasks((prev) => [
                    { ...task, id: `task-${Date.now()}` },
                    ...prev,
                  ]);
                  showToast(`Scheduled “${task.title}”`);
                }}
                onToggleTask={(id) =>
                  setScheduledTasks((prev) =>
                    prev.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t))
                  )
                }
                onDeleteTask={(id) => {
                  setScheduledTasks((prev) => prev.filter((t) => t.id !== id));
                  showToast("Scheduled task removed");
                }}
                onNewTask={handleCreateScheduledTask}
              />
            )}

            {route.view === "scheduled-new" && (
              <ScheduledTaskForm
                folders={codeFolders.map((f) => f.name)}
                onCancel={() => navigate({ mode, view: "scheduled" })}
                onCreate={(task) => {
                  setScheduledTasks((prev) => [{ ...task, id: `task-${Date.now()}` }, ...prev]);
                  showToast(`Scheduled “${task.title}”`);
                  navigate({ mode, view: "scheduled" });
                }}
              />
            )}

            {((route.mode === "claude" && route.view === "plugins") ||
              (route.mode === "code" && route.view === "plugins")) && (
              <PluginsView
                plugins={plugins}
                onShowToast={showToast}
                onCreateWithClaude={() => {
                  setComposerText("Help me create a plugin.");
                  navigate({ mode, view: "new" });
                }}
                onAddPlugin={(kind) => {
                  const next: PluginItem = {
                    id: `plug-${Date.now()}`,
                    name:
                      kind === "connector"
                        ? "Local Workspace Connector"
                        : "Editorial Review Skill",
                    kind,
                    description:
                      kind === "connector"
                        ? "Read-only local workspace index for the prototype."
                        : "Checks prose tone and semantic token usage.",
                    status: "connected",
                  };
                  setPlugins((prev) => [next, ...prev]);
                  showToast(`Added ${next.name}`);
                }}
              />
            )}
          </div>

          {/* Right Activity panel (shown in Code mode by default, toggleable in any session) */}
          {activityPanelShown && (
            <ActivityPanel
              mode={mode}
              session={activeSession ?? undefined}
              folder={activeFolder}
              savedEnvironment={Boolean(activeFolder && savedEnvs[activeFolder.id])}
              onSaveEnvironment={() => {
                if (!activeFolder) return;
                setSavedEnvs((prev) => ({ ...prev, [activeFolder.id]: true }));
                showToast(`Saved ${activeFolder.name} as environment`);
              }}
              onOpenMemorySettings={() => {
                setSettingsTab("code");
                setSettingsOpen(true);
              }}
              onNotice={showToast}
              onOpenSidePanel={openSidePanelTab}
              onUpdateSession={(patch) => activeSession && updateSession(activeSession.id, patch)}
              floating={activityPanelFloating}
              onDismiss={() => setActivityPanelOpen(false)}
            />
          )}

          {/* Optional right Side panel */}
        </div>
        </div>

        {panels.zone("Side panel")}
        {panels.zone("Right")}
        </div>
        {panels.zone("Bottom")}
      </main>

      {/* Modals */}
      <CommandPalette
        open={searchOpen}
        initialTab={searchInitialTab}
        sessions={sessions}
        projects={visibleProjects}
        artifacts={artifacts}
        scheduledTasks={scheduledTasks}
        codeFolders={codeFolders}
        onClose={() => setSearchOpen(false)}
        onNavigate={navigate}
      />

      <SettingsModal
        open={settingsOpen}
        initialTab={settingsTab}
        settings={settings}
        onUpdate={updateSetting}
        onClose={() => setSettingsOpen(false)}
        onShowToast={showToast}
        onOpenPlugins={() => {
          setSettingsOpen(false);
          navigate({ mode, view: "plugins" });
        }}
      />

      <CreateProjectDialog
        open={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
        onCreate={handleCreateProject}
      />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        role="alertdialog"
        ariaLabel="Delete conversation"
        maxWidth={400}
      >
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">Delete conversation?</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setDeleteTarget(null)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body">
          <p className="m-0 text-[13.5px] leading-relaxed text-ink-secondary">
            This removes <strong className="text-ink-primary">{deleteTarget?.title}</strong> from
            this local prototype session.
          </p>
        </div>
        <div className="cds-dialog-footer">
          <button type="button" className="cds-btn cds-btn--secondary" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--danger"
            onClick={() => {
              if (deleteTarget) handleDeleteSession(deleteTarget.id);
              setDeleteTarget(null);
            }}
          >
            Delete
          </button>
        </div>
      </Dialog>

      {/* Toast feedback */}
      <div
        className={`cds-toast ${toastMsg ? "show" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toastMsg}
      </div>
    </div>
  );
}
