import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArtifactsPane } from "./components/ArtifactsPane";
import { CommandPalette } from "./components/CommandPalette";
import { Composer } from "./components/Composer";
import { Icon, IconSprite, SparkIcon } from "./components/Icons";
import { MessageItem } from "./components/MessageItem";
import { ProjectsView } from "./components/ProjectsView";
import { SettingsModal } from "./components/SettingsModal";
import { LightboxModal, ShareModal } from "./components/ShareModal";
import { Sidebar } from "./components/Sidebar";
import {
  buildSimulatedReply,
  getActiveThread,
  INITIAL_ARTIFACTS,
  INITIAL_CONVERSATIONS,
  INITIAL_PROJECTS,
  STARTER_PROMPTS,
} from "./data/mockData";
import type {
  AppView,
  AttachmentItem,
  Conversation,
  FontMode,
  MessageNode,
  ModelOption,
  ProjectItem,
  StyleOption,
  ThemeMode,
} from "./types";
import {
  formatShortTime,
  getGreeting,
  playClassicChime,
  RUNTIME_GUARDS,
} from "./utils/guards";

interface ActiveStream {
  convId: string;
  msgId: string;
  intervalId: number;
}

export default function App() {
  const [mode, setMode] = useState<ThemeMode>("light");
  const [fontMode, setFontMode] = useState<FontMode>("default");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [windowFocused, setWindowFocused] = useState(true);
  const [windowActiveOverride, setWindowActiveOverride] = useState(true);

  const [view, setView] = useState<AppView>("chat");
  const [conversations, setConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [activeConvId, setActiveConvId] = useState<string | null>(INITIAL_CONVERSATIONS[0].id);
  const [projects, setProjects] = useState<ProjectItem[]>(INITIAL_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(INITIAL_PROJECTS[0].id);

  // Sidebar collapse state: distinguish user-manual collapse vs <900px auto-collapse
  const [manualCollapsed, setManualCollapsed] = useState(false);
  const [narrowCollapsed, setNarrowCollapsed] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia(`(max-width: ${RUNTIME_GUARDS.responsiveSidebarBreakpointPx}px)`).matches
      : false
  );
  const [sidebarHoverOpen, setSidebarHoverOpen] = useState(false);

  // Composer state
  const [composerText, setComposerText] = useState("");
  const [composerAttachments, setComposerAttachments] = useState<AttachmentItem[]>([]);
  const [extendedThinking, setExtendedThinking] = useState(true);
  const [model, setModel] = useState<ModelOption>("Claude 3.7 Sonnet");
  const [styleOption, setStyleOption] = useState<StyleOption>("Normal");

  // Artifacts & modals
  const [activeArtifactId, setActiveArtifactId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<AttachmentItem | null>(null);

  // Streaming & feedback
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamTick, setStreamTick] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState("");

  const activeStreamRef = useRef<ActiveStream | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const workspaceSplitRef = useRef<HTMLDivElement | null>(null);
  const chatStreamRef = useRef<HTMLDivElement | null>(null);
  const composerTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Scroll-pinning guard refs (per framework-integration.md, kept in refs to avoid re-renders)
  const lastUserScrollInputAtRef = useRef(0);
  const isScrollPinnedRef = useRef(true);

  const sidebarCollapsed = manualCollapsed || narrowCollapsed;

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2100);
  }, []);

  // Sync root document attributes + Electron native theme
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-mode", mode);
    root.classList.toggle("dark", mode === "dark");
    window.claudeDesktop?.setTheme(mode);
  }, [mode]);

  useEffect(() => {
    document.documentElement.setAttribute("data-font", fontMode);
  }, [fontMode]);

  useEffect(() => {
    const effectiveActive = windowFocused && windowActiveOverride;
    document.documentElement.setAttribute("data-window-active", String(effectiveActive));
  }, [windowFocused, windowActiveOverride]);

  // Electron macOS desktop shell: platform attribute, native focus/blur, fullscreen & zoom spacer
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

  // Real window focus/blur listener (web fallback)
  useEffect(() => {
    if (window.claudeDesktop?.isElectron) return;
    const onFocus = () => setWindowFocused(true);
    const onBlur = () => setWindowFocused(false);
    window.addEventListener("focus", onFocus);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  // Responsive sidebar auto-collapse below 900px
  useEffect(() => {
    const mql = window.matchMedia(
      `(max-width: ${RUNTIME_GUARDS.responsiveSidebarBreakpointPx}px)`
    );
    const handleChange = (e: MediaQueryListEvent | MediaQueryList) => {
      setNarrowCollapsed(e.matches);
      if (!e.matches) {
        setSidebarHoverOpen(false);
      }
    };
    handleChange(mql);
    mql.addEventListener("change", handleChange);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  // Global Cmd/Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Cleanup active stream interval on unmount
  useEffect(() => {
    return () => {
      if (activeStreamRef.current) {
        window.clearInterval(activeStreamRef.current.intervalId);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Dynamic 7-stop scroll fade mask + user input listeners for scroll-pinning guard
  useEffect(() => {
    const el = chatStreamRef.current;
    if (!el) return;

    const updateFades = () => {
      const canScroll = el.scrollHeight > el.clientHeight + 4;
      const atTop = !canScroll || el.scrollTop <= 2;
      const atBottom = !canScroll || el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
      el.style.setProperty("--cds-scroll-fade-top", atTop ? "0px" : "28px");
      el.style.setProperty("--cds-scroll-fade-bottom", atBottom ? "0px" : "28px");
    };

    const markUserScroll = () => {
      lastUserScrollInputAtRef.current = performance.now();
      isScrollPinnedRef.current = false;
    };

    el.addEventListener("scroll", updateFades, { passive: true });
    el.addEventListener("wheel", markUserScroll, { passive: true });
    el.addEventListener("touchmove", markUserScroll, { passive: true });
    el.addEventListener("pointerdown", markUserScroll, { passive: true });

    const ro = new ResizeObserver(updateFades);
    ro.observe(el);
    requestAnimationFrame(updateFades);

    return () => {
      el.removeEventListener("scroll", updateFades);
      el.removeEventListener("wheel", markUserScroll);
      el.removeEventListener("touchmove", markUserScroll);
      el.removeEventListener("pointerdown", markUserScroll);
      ro.disconnect();
    };
  }, [view, activeConvId]);

  // Follow streaming tokens in useLayoutEffect (with 150ms cooldown + 40px bottom tolerance)
  useLayoutEffect(() => {
    if (!isStreaming) return;
    const el = chatStreamRef.current;
    if (!el) return;

    if (performance.now() - lastUserScrollInputAtRef.current <= RUNTIME_GUARDS.scrollPinCooldownMs) {
      return;
    }
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom <= RUNTIME_GUARDS.scrollPinBottomTolerancePx) {
      isScrollPinnedRef.current = true;
    }
    if (isScrollPinnedRef.current) {
      el.scrollTo({ top: el.scrollHeight, behavior: "auto" });
    }
  }, [streamTick, isStreaming]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? null,
    [conversations, activeConvId]
  );

  const activeThread = useMemo(
    () => (activeConversation ? getActiveThread(activeConversation) : []),
    [activeConversation]
  );

  const latestChatArtifactId = useMemo(() => {
    for (let i = activeThread.length - 1; i >= 0; i--) {
      if (activeThread[i].artifactId) return activeThread[i].artifactId!;
    }
    return null;
  }, [activeThread]);

  const stopStreaming = useCallback(
    (announce = true) => {
      const current = activeStreamRef.current;
      if (!current) return;
      window.clearInterval(current.intervalId);
      activeStreamRef.current = null;
      setIsStreaming(false);

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== current.convId) return conv;
          const node = conv.nodes[current.msgId];
          if (!node) return conv;
          return {
            ...conv,
            nodes: {
              ...conv.nodes,
              [current.msgId]: {
                ...node,
                isStreaming: false,
                isThinkingStreaming: false,
              },
            },
          };
        })
      );
      if (announce) {
        setLiveStatus("Generation stopped");
      }
    },
    []
  );

  const startSimulatedResponse = useCallback(
    (convId: string, parentUserId: string, prompt: string) => {
      stopStreaming(false);

      const plan = buildSimulatedReply(prompt, model, styleOption);
      const assistantId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const useThinking = extendedThinking;

      const initialNode: MessageNode = {
        id: assistantId,
        parentId: parentUserId,
        role: "assistant",
        content: "",
        timestamp: formatShortTime(),
        thinking: useThinking ? "" : undefined,
        thinkingSeconds: useThinking ? 0.1 : undefined,
        isThinkingStreaming: useThinking,
        isStreaming: true,
        citations: plan.citations,
        artifactId: plan.artifactId,
      };

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== convId) return conv;
          const existingChildren = conv.childrenByParent[parentUserId] ?? [];
          return {
            ...conv,
            updatedAt: "Just now",
            nodes: { ...conv.nodes, [assistantId]: initialNode },
            childrenByParent: {
              ...conv.childrenByParent,
              [parentUserId]: [...existingChildren, assistantId],
            },
            activeChildByParent: {
              ...conv.activeChildByParent,
              [parentUserId]: assistantId,
            },
          };
        })
      );

      isScrollPinnedRef.current = true;
      setIsStreaming(true);

      let thinkingIdx = 0;
      let contentIdx = 0;
      const startedAt = performance.now();

      const intervalId = window.setInterval(() => {
        if (useThinking && thinkingIdx < plan.thinking.length) {
          thinkingIdx = Math.min(plan.thinking.length, thinkingIdx + 8);
          const elapsedSec = Math.max(0.1, (performance.now() - startedAt) / 1000);
          const stillThinking = thinkingIdx < plan.thinking.length;

          setConversations((prev) =>
            prev.map((conv) => {
              if (conv.id !== convId) return conv;
              const node = conv.nodes[assistantId];
              if (!node) return conv;
              return {
                ...conv,
                nodes: {
                  ...conv.nodes,
                  [assistantId]: {
                    ...node,
                    thinking: plan.thinking.slice(0, thinkingIdx),
                    thinkingSeconds: elapsedSec,
                    isThinkingStreaming: stillThinking,
                  },
                },
              };
            })
          );
          setStreamTick((t) => t + 1);
          return;
        }

        if (contentIdx < plan.content.length) {
          const step = Math.floor(Math.random() * 8) + 6;
          contentIdx = Math.min(plan.content.length, contentIdx + step);
          const done = contentIdx >= plan.content.length;

          setConversations((prev) =>
            prev.map((conv) => {
              if (conv.id !== convId) return conv;
              const node = conv.nodes[assistantId];
              if (!node) return conv;
              return {
                ...conv,
                nodes: {
                  ...conv.nodes,
                  [assistantId]: {
                    ...node,
                    content: plan.content.slice(0, contentIdx),
                    isThinkingStreaming: false,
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
            setLiveStatus("Claude finished responding");
            if (soundEnabled) playClassicChime("complete");
            if (plan.artifactId) {
              setActiveArtifactId(plan.artifactId);
            }
          }
        }
      }, 28);

      activeStreamRef.current = { convId, msgId: assistantId, intervalId };
    },
    [extendedThinking, model, soundEnabled, stopStreaming, styleOption]
  );

  const handleSendMessage = useCallback(
    (overrideText?: string, forceProjectId?: string) => {
      const rawText = (overrideText ?? composerText).trim();
      const atts = overrideText ? [] : composerAttachments;
      if (!rawText && atts.length === 0) return;

      const textToSend = rawText || `Attached ${atts.map((a) => a.name).join(", ")}`;
      if (soundEnabled) playClassicChime("send");

      setComposerText("");
      setComposerAttachments([]);

      const userNodeId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const userNode: MessageNode = {
        id: userNodeId,
        parentId: null,
        role: "user",
        content: textToSend,
        timestamp: formatShortTime(),
        attachments: atts.length > 0 ? atts : undefined,
      };

      // Create a new conversation when sending from Welcome or Projects
      if (view !== "chat" || !activeConversation) {
        const newConvId = `conv-${Date.now()}`;
        const title =
          textToSend.length > 46 ? `${textToSend.slice(0, 46).trim()}…` : textToSend;
        const newConv: Conversation = {
          id: newConvId,
          title,
          group: "Today",
          starred: false,
          projectId: forceProjectId ?? (view === "projects" ? activeProjectId : undefined),
          updatedAt: "Just now",
          nodes: { [userNodeId]: userNode },
          childrenByParent: { root: [userNodeId] },
          activeChildByParent: { root: userNodeId },
        };

        setConversations((prev) => [newConv, ...prev]);
        setActiveConvId(newConvId);
        setView("chat");
        setActiveArtifactId(null);

        requestAnimationFrame(() => {
          startSimulatedResponse(newConvId, userNodeId, textToSend);
        });
        return;
      }

      // Append to end of active conversation thread
      const parentId = activeThread.length > 0 ? activeThread[activeThread.length - 1].id : null;
      const parentKey = parentId ?? "root";
      const convId = activeConversation.id;

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== convId) return conv;
          const existingChildren = conv.childrenByParent[parentKey] ?? [];
          return {
            ...conv,
            updatedAt: "Just now",
            nodes: {
              ...conv.nodes,
              [userNodeId]: { ...userNode, parentId },
            },
            childrenByParent: {
              ...conv.childrenByParent,
              [parentKey]: [...existingChildren, userNodeId],
            },
            activeChildByParent: {
              ...conv.activeChildByParent,
              [parentKey]: userNodeId,
            },
          };
        })
      );

      requestAnimationFrame(() => {
        startSimulatedResponse(convId, userNodeId, textToSend);
      });
    },
    [
      activeConversation,
      activeProjectId,
      activeThread,
      composerAttachments,
      composerText,
      soundEnabled,
      startSimulatedResponse,
      view,
    ]
  );

  const handleEditUserMessage = useCallback(
    (messageId: string, nextContent: string) => {
      if (!activeConversation) return;
      const orig = activeConversation.nodes[messageId];
      if (!orig || orig.role !== "user") return;

      const parentKey = orig.parentId ?? "root";
      const newUserId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newUserNode: MessageNode = {
        id: newUserId,
        parentId: orig.parentId,
        role: "user",
        content: nextContent,
        timestamp: formatShortTime(),
        attachments: orig.attachments,
      };

      const convId = activeConversation.id;
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== convId) return conv;
          const siblings = conv.childrenByParent[parentKey] ?? [];
          return {
            ...conv,
            updatedAt: "Just now",
            nodes: { ...conv.nodes, [newUserId]: newUserNode },
            childrenByParent: {
              ...conv.childrenByParent,
              [parentKey]: [...siblings, newUserId],
            },
            activeChildByParent: {
              ...conv.activeChildByParent,
              [parentKey]: newUserId,
            },
          };
        })
      );

      showToast("Created new message branch");
      requestAnimationFrame(() => {
        startSimulatedResponse(convId, newUserId, nextContent);
      });
    },
    [activeConversation, showToast, startSimulatedResponse]
  );

  const handleSwitchBranch = useCallback(
    (parentKey: string, delta: -1 | 1) => {
      if (!activeConversation) return;
      stopStreaming(false);
      const siblings = activeConversation.childrenByParent[parentKey] ?? [];
      if (siblings.length <= 1) return;
      const currentId =
        activeConversation.activeChildByParent[parentKey] ?? siblings[siblings.length - 1];
      const idx = siblings.indexOf(currentId);
      const nextIdx = Math.max(0, Math.min(siblings.length - 1, idx + delta));
      if (nextIdx === idx) return;

      const convId = activeConversation.id;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === convId
            ? {
                ...conv,
                activeChildByParent: {
                  ...conv.activeChildByParent,
                  [parentKey]: siblings[nextIdx],
                },
              }
            : conv
        )
      );
    },
    [activeConversation, stopStreaming]
  );

  const handleRetryMessage = useCallback(
    (messageId: string) => {
      if (!activeConversation) return;
      const node = activeConversation.nodes[messageId];
      if (!node) return;
      if (node.role === "user") {
        startSimulatedResponse(activeConversation.id, node.id, node.content);
        return;
      }
      if (node.parentId) {
        const parentUser = activeConversation.nodes[node.parentId];
        if (parentUser) {
          startSimulatedResponse(activeConversation.id, parentUser.id, parentUser.content);
        }
      }
    },
    [activeConversation, startSimulatedResponse]
  );

  const handleFeedback = useCallback(
    (messageId: string, kind: "up" | "down") => {
      if (!activeConversation) return;
      const convId = activeConversation.id;
      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== convId) return conv;
          const node = conv.nodes[messageId];
          if (!node) return conv;
          const next = node.feedback === kind ? null : kind;
          return {
            ...conv,
            nodes: {
              ...conv.nodes,
              [messageId]: { ...node, feedback: next },
            },
          };
        })
      );
      showToast(kind === "up" ? "Marked helpful" : "Feedback recorded");
    },
    [activeConversation, showToast]
  );

  const handleDeleteConversation = useCallback(
    (id: string) => {
      if (activeStreamRef.current?.convId === id) {
        stopStreaming(false);
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setActiveArtifactId(null);
        setView("welcome");
      }
      showToast("Chat deleted");
    },
    [activeConvId, showToast, stopStreaming]
  );

  const handleDeleteAllChats = useCallback(() => {
    stopStreaming(false);
    setConversations([]);
    setActiveConvId(null);
    setActiveArtifactId(null);
    setView("welcome");
    showToast("All chats cleared");
  }, [showToast, stopStreaming]);

  const activeArtifact = activeArtifactId ? INITIAL_ARTIFACTS[activeArtifactId] ?? null : null;
  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0];

  const headerTitle =
    view === "welcome"
      ? "New chat"
      : view === "projects"
        ? `Projects · ${activeProject.name}`
        : activeConversation?.title ?? "Claude";

  const sharedComposer = (
    <Composer
      value={composerText}
      onChange={setComposerText}
      onSend={() => handleSendMessage()}
      onStop={() => stopStreaming(true)}
      isStreaming={isStreaming}
      extendedThinking={extendedThinking}
      onToggleExtendedThinking={() => setExtendedThinking((prev) => !prev)}
      model={model}
      onSelectModel={setModel}
      styleOption={styleOption}
      onSelectStyle={setStyleOption}
      attachments={composerAttachments}
      onAddAttachment={(item) => setComposerAttachments((prev) => [...prev, item])}
      onRemoveAttachment={(id) =>
        setComposerAttachments((prev) => prev.filter((item) => item.id !== id))
      }
      onPreviewAttachment={setLightboxItem}
      placeholder={
        view === "projects"
          ? `Message Claude in ${activeProject.name}…`
          : "How can Claude help you today?"
      }
      textareaRef={composerTextareaRef}
    />
  );

  return (
    <div className="cds-app-shell">
      <IconSprite />

      <Sidebar
        conversations={conversations}
        activeConversationId={activeConvId}
        activeView={view}
        projectsCount={projects.length}
        collapsed={sidebarCollapsed}
        hoverOpen={sidebarHoverOpen}
        onSetHoverOpen={setSidebarHoverOpen}
        onToggleSidebar={() => {
          if (sidebarCollapsed) {
            if (narrowCollapsed) {
              setSidebarHoverOpen(false);
            } else {
              setManualCollapsed(false);
              setSidebarHoverOpen(false);
            }
          } else {
            setManualCollapsed(true);
            setSidebarHoverOpen(false);
            showToast("Sidebar collapsed — hover left edge to peek");
          }
        }}
        onNewChat={() => {
          stopStreaming(false);
          setActiveConvId(null);
          setActiveArtifactId(null);
          setView("welcome");
          requestAnimationFrame(() => composerTextareaRef.current?.focus());
        }}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenProjects={() => {
          setActiveArtifactId(null);
          setView("projects");
        }}
        onSelectConversation={(id) => {
          stopStreaming(false);
          setActiveConvId(id);
          setView("chat");
        }}
        onToggleStar={(id) => {
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, starred: !c.starred } : c))
          );
        }}
        onRenameConversation={(id, title) => {
          setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)));
          showToast("Chat renamed");
        }}
        onDeleteConversation={handleDeleteConversation}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="cds-workspace-split" ref={workspaceSplitRef}>
        <main className="cds-main-column">
          <header className="cds-chat-header cds-desktop-drag-strip">
            <div className="cds-chat-header-left">
              {sidebarCollapsed && (
                <>
                  <div className="cds-traffic-light-slot cds-no-drag" aria-hidden="true" />
                  <button
                    type="button"
                    className="cds-btn cds-btn--icon-sm cds-btn--ghost cds-no-drag"
                    aria-label="Expand sidebar"
                    title={narrowCollapsed ? "Open sidebar drawer" : "Pin sidebar open"}
                    onClick={() => {
                      if (narrowCollapsed) {
                        setSidebarHoverOpen((prev) => !prev);
                      } else {
                        setManualCollapsed(false);
                      }
                    }}
                  >
                    <Icon name="sidebar-simple" size={16} />
                  </button>
                </>
              )}
              <span className="cds-chat-header-title">{headerTitle}</span>
            </div>

            <div className="cds-no-drag flex items-center gap-1.5 shrink-0">
              {view === "chat" && activeConversation && (
                <>
                  <button
                    type="button"
                    className="cds-btn cds-btn--xs cds-btn--ghost"
                    onClick={() => setShareOpen(true)}
                  >
                    <Icon name="share-network" size={13} />
                    <span>Share</span>
                  </button>
                  <button
                    type="button"
                    className="cds-btn cds-btn--xs cds-btn--secondary cds-btn-squish"
                    onClick={() => {
                      if (activeArtifactId) {
                        setActiveArtifactId(null);
                      } else {
                        setActiveArtifactId(latestChatArtifactId ?? "art-palette");
                      }
                    }}
                  >
                    <Icon name="code" size={13} />
                    <span>{activeArtifactId ? "Hide Artifact" : "Artifacts"}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                className="cds-btn cds-btn--icon-sm cds-btn--ghost"
                aria-label="Search chats (Cmd+K)"
                title="Search chats (⌘K)"
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="magnifying-glass" size={15} />
              </button>
            </div>
          </header>

          <div className="cds-chat-stream cds-scroll-fade-y" ref={chatStreamRef}>
            {view === "welcome" && (
              <div className="cds-welcome-wrap">
                <h1 className="cds-welcome-greeting">
                  <SparkIcon size={34} />
                  <span>{getGreeting()}</span>
                </h1>
                <div className="cds-welcome-composer-slot">{sharedComposer}</div>
                <div className="cds-chips-row">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="cds-prompt-chip"
                      onClick={() => handleSendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {view === "projects" && (
              <ProjectsView
                projects={projects}
                activeProjectId={activeProjectId}
                onSelectProject={setActiveProjectId}
                conversations={conversations}
                onSelectConversation={(id) => {
                  setActiveConvId(id);
                  setView("chat");
                }}
                onUpdateInstructions={(projectId, nextInstructions) => {
                  setProjects((prev) =>
                    prev.map((p) =>
                      p.id === projectId ? { ...p, customInstructions: nextInstructions } : p
                    )
                  );
                  showToast("Custom instructions updated");
                }}
                onPreviewAttachment={setLightboxItem}
                composerSlot={sharedComposer}
              />
            )}

            {view === "chat" && activeConversation && (
              <div className="cds-chat-inner">
                {activeThread.map((msg) => {
                  const parentKey = msg.parentId ?? "root";
                  const siblings = activeConversation.childrenByParent[parentKey] ?? [msg.id];
                  const branchIndex = Math.max(0, siblings.indexOf(msg.id));
                  const artifact = msg.artifactId
                    ? INITIAL_ARTIFACTS[msg.artifactId]
                    : undefined;

                  return (
                    <MessageItem
                      key={msg.id}
                      message={msg}
                      branchIndex={branchIndex}
                      branchCount={siblings.length}
                      artifact={artifact}
                      onSwitchBranch={(delta) => handleSwitchBranch(parentKey, delta)}
                      onEditSave={handleEditUserMessage}
                      onRetry={handleRetryMessage}
                      onCopy={(text) => {
                        void navigator.clipboard?.writeText(text)?.catch(() => {});
                        showToast("Copied to clipboard");
                      }}
                      onFeedback={handleFeedback}
                      onOpenArtifact={(artId) => setActiveArtifactId(artId)}
                      onPreviewAttachment={setLightboxItem}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {view === "chat" && activeConversation && (
            <div className="cds-composer-dock">
              <div className="cds-composer-wrap">{sharedComposer}</div>
            </div>
          )}
        </main>

        <ArtifactsPane
          artifact={activeArtifact}
          containerRef={workspaceSplitRef}
          onClose={() => setActiveArtifactId(null)}
          onNotify={showToast}
        />
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        mode={mode}
        onChangeMode={setMode}
        fontMode={fontMode}
        onChangeFontMode={(f) => {
          setFontMode(f);
          showToast(`Chat font: ${f}`);
        }}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        windowActiveOverride={windowActiveOverride}
        onToggleWindowActiveOverride={() => setWindowActiveOverride((prev) => !prev)}
        onDeleteAllChats={handleDeleteAllChats}
      />

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        conversations={conversations}
        onSelectConversation={(id) => {
          stopStreaming(false);
          setActiveConvId(id);
          setView("chat");
        }}
      />

      <ShareModal
        open={shareOpen}
        chatTitle={activeConversation?.title ?? "Chat"}
        shareUrl={`https://claude.example/share/${activeConversation?.id ?? "draft"}`}
        onClose={() => setShareOpen(false)}
      />

      <LightboxModal item={lightboxItem} onClose={() => setLightboxItem(null)} />

      <div className={toastMsg ? "cds-toast show" : "cds-toast"} role="status" aria-live="polite">
        {toastMsg ?? ""}
      </div>

      <div className="sr-only" role="status" aria-live="polite">
        {liveStatus}
      </div>
    </div>
  );
}
