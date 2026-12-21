import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_USER } from "../data/mockData";
import type {
  AppMode,
  ChatSession,
  CodeFolderGroup,
  NavRoute,
  ProjectItem,
  ResolvedTheme,
} from "../types";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";
import { PopoverMenu } from "./PopoverMenu";

interface SidebarProps {
  mode: AppMode;
  route: NavRoute;
  sessions: ChatSession[];
  projects: ProjectItem[];
  codeFolders: CodeFolderGroup[];
  collapsed: boolean;
  hoverOpen: boolean;
  width: number;
  canGoBack: boolean;
  canGoForward: boolean;
  resolvedTheme: ResolvedTheme;
  onWidthChange: (width: number) => void;
  onToggleCollapse: () => void;
  onHoverOpenChange: (open: boolean) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onSwitchMode: (mode: AppMode) => void;
  onNavigate: (route: NavRoute) => void;
  onOpenSearch: (initialTab?: "all" | "sessions" | "code") => void;
  onOpenSettings: (tab?: "appearance" | "code" | "desktop-app" | "account") => void;
  onCreateProject: () => void;
  onCreateScheduledTask: () => void;
  onToggleFolderCollapse: (folderId: string) => void;
  onTogglePinSession: (id: string) => void;
  onTogglePinProject: (id: string) => void;
  onRenameSession: (id: string, nextTitle: string) => void;
  onDeleteSession: (id: string) => void;
  onToggleThemeQuick: () => void;
}

interface FloatingMenuState {
  kind: "session" | "project";
  id: string;
  x: number;
  y: number;
}

const MENU_WIDTH = 168;
const MENU_HEIGHT = 120;

export function Sidebar({
  mode,
  route,
  sessions,
  projects,
  codeFolders,
  collapsed,
  hoverOpen,
  width,
  canGoBack,
  canGoForward,
  resolvedTheme,
  onWidthChange,
  onToggleCollapse,
  onHoverOpenChange,
  onGoBack,
  onGoForward,
  onSwitchMode,
  onNavigate,
  onOpenSearch,
  onOpenSettings,
  onCreateProject,
  onCreateScheduledTask,
  onToggleFolderCollapse,
  onTogglePinSession,
  onTogglePinProject,
  onRenameSession,
  onDeleteSession,
  onToggleThemeQuick,
}: SidebarProps) {
  const [pinnedOpen, setPinnedOpen] = useState(true);
  const [recentsOpen, setRecentsOpen] = useState(true);
  const [recentSort, setRecentSort] = useState<"recent" | "title">("recent");
  const [menuState, setMenuState] = useState<FloatingMenuState | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ChatSession | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  const claudeSessions = useMemo(() => {
    const list = sessions.filter((s) => s.mode === "claude" && !s.archived);
    if (recentSort === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [sessions, recentSort]);

  const morePage =
    route.view === "projects"
      ? "Projects"
      : route.view === "artifacts"
        ? "Artifacts"
        : route.view === "scheduled" || route.view === "scheduled-new"
          ? "Scheduled"
          : null;

  const pinnedProjects = useMemo(() => projects.filter((p) => p.pinned), [projects]);
  const pinnedSessions = useMemo(
    () => claudeSessions.filter((s) => s.pinned),
    [claudeSessions]
  );

  const codeSessionsByFolder = useMemo(() => {
    const map = new Map<string, ChatSession[]>();
    for (const f of codeFolders) map.set(f.id, []);
    for (const s of sessions) {
      if (s.mode !== "code") continue;
      const key = s.folderId || codeFolders[0]?.id;
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return map;
  }, [sessions, codeFolders]);

  useEffect(() => {
    if (!menuState) return;
    const raf = requestAnimationFrame(() => menuItemRefs.current[0]?.focus());
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuState(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setMenuState(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuState]);

  useEffect(() => {
    if (renamingId) {
      requestAnimationFrame(() => {
        renameInputRef.current?.focus();
        renameInputRef.current?.select();
      });
    }
  }, [renamingId]);

  const openFloatingMenu = (
    kind: "session" | "project",
    id: string,
    x: number,
    y: number
  ) => {
    const clampedX = Math.max(8, Math.min(x, window.innerWidth - MENU_WIDTH - 8));
    const clampedY =
      y + MENU_HEIGHT > window.innerHeight - 12 ? Math.max(8, y - MENU_HEIGHT - 8) : y;
    setMenuState({ kind, id, x: clampedX, y: clampedY });
  };

  const openMenuFromRow = (
    kind: "session" | "project",
    id: string,
    targetEl: HTMLElement
  ) => {
    const row = targetEl.closest(".cds-session-row") ?? targetEl;
    const rect = row.getBoundingClientRect();
    openFloatingMenu(kind, id, rect.right - MENU_WIDTH, rect.bottom + 4);
  };

  const handleResizePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (collapsed) return;
    e.preventDefault();
    const startX = e.clientX;
    const startW = width;
    const onMove = (ev: PointerEvent) => {
      const next = Math.max(236, Math.min(380, Math.round(startW + (ev.clientX - startX))));
      onWidthChange(next);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startRename = (s: ChatSession) => {
    setMenuState(null);
    setRenamingId(s.id);
    setRenameDraft(s.title);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const trimmed = renameDraft.trim();
    if (trimmed) onRenameSession(renamingId, trimmed);
    setRenamingId(null);
  };

  const activeMenuSession =
    menuState?.kind === "session"
      ? sessions.find((s) => s.id === menuState.id) ?? null
      : null;
  const activeMenuProject =
    menuState?.kind === "project"
      ? projects.find((p) => p.id === menuState.id) ?? null
      : null;

  return (
    <>
      {collapsed && (
        <div
          className="cds-sidebar-edge-trigger"
          aria-hidden="true"
          onMouseEnter={() => onHoverOpenChange(true)}
        />
      )}

      <aside
        className="cds-sidebar"
        aria-label="Sidebar"
        data-collapsed={collapsed ? "true" : "false"}
        data-hover-open={collapsed && hoverOpen ? "true" : "false"}
        style={!collapsed ? { width: `${width}px`, minWidth: `${width}px` } : undefined}
        onMouseLeave={() => {
          if (collapsed && hoverOpen) onHoverOpenChange(false);
        }}
      >
        <div className="cds-sidebar-inner">
          {/* Top bar: traffic-light spacer + hide sidebar + back/forward + Claude/Code switcher */}
          <div className="cds-sidebar-top cds-desktop-drag-strip gap-1">
            <div className="flex items-center gap-0.5 min-w-0">
              <div className="cds-traffic-light-slot" aria-hidden="true" />
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                aria-label={collapsed ? "Pin sidebar open" : "Hide sidebar"}
                title={collapsed ? "Pin sidebar open" : "Hide sidebar"}
                onClick={onToggleCollapse}
              >
                <Icon name="sidebar-simple" size={16} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                aria-label="Back"
                title="Back"
                disabled={!canGoBack}
                onClick={onGoBack}
              >
                <Icon name="caret-left" size={14} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                aria-label="Forward"
                title="Forward"
                disabled={!canGoForward}
                onClick={onGoForward}
              >
                <Icon name="caret-right" size={14} />
              </button>
            </div>

            <div className="cds-segmented cds-no-drag" role="radiogroup" aria-label="Mode">
              <button
                type="button"
                role="radio"
                aria-checked={mode === "claude"}
                aria-selected={mode === "claude"}
                aria-label="Claude"
                title="Claude"
                className={`cds-segmented__btn px-2 ${mode === "claude" ? "active" : ""}`}
                onClick={() => onSwitchMode("claude")}
              >
                <Icon name="chat-circle" size={15} />
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === "code"}
                aria-selected={mode === "code"}
                aria-label="Code"
                title="Code"
                className={`cds-segmented__btn px-2 ${mode === "code" ? "active" : ""}`}
                onClick={() => onSwitchMode("code")}
              >
                <Icon name="code" size={15} />
              </button>
            </div>
          </div>

          {/* Scrollable sidebar body */}
          <div className="cds-sidebar-scroll">
            {mode === "claude" ? (
              <>
                <nav aria-label="Navigation" className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    data-active={
                      route.mode === "claude" && route.view === "new" ? "true" : undefined
                    }
                    onClick={() => onNavigate({ mode: "claude", view: "new" })}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="plus" size={15} className="shrink-0" />
                      <span className="truncate">New</span>
                    </span>
                    <span aria-hidden="true" className="cds-nav-hint text-[11px] text-ink-muted font-mono shrink-0">⌘N</span>
                  </button>

                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    onClick={() => onOpenSearch("all")}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="magnifying-glass" size={15} className="shrink-0" />
                      <span className="truncate">Search</span>
                    </span>
                    <span aria-hidden="true" className="cds-nav-hint text-[11px] text-ink-muted font-mono shrink-0">⌘K</span>
                  </button>

                  <div
                    className="cds-session-row"
                    data-active={
                      route.mode === "claude" && route.view === "projects" && !route.projectId
                        ? "true"
                        : undefined
                    }
                    onClick={() => onNavigate({ mode: "claude", view: "projects" })}
                  >
                    <button
                      type="button"
                      className="flex items-center gap-2.5 flex-1 min-w-0 bg-transparent border-0 p-0 text-left text-inherit font-inherit cursor-pointer"
                    >
                      <Icon name="stack" size={15} className="shrink-0" />
                      <span className="truncate">Projects</span>
                    </button>
                    <button
                      type="button"
                      className="cds-session-more"
                      aria-label="Create project"
                      title="Create project"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCreateProject();
                      }}
                    >
                      <Icon name="plus" size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    data-active={
                      route.mode === "claude" && route.view === "artifacts" ? "true" : undefined
                    }
                    onClick={() => onNavigate({ mode: "claude", view: "artifacts" })}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="shapes" size={15} className="shrink-0" />
                      <span className="truncate">Artifacts</span>
                    </span>
                  </button>

                  <div
                    className="cds-session-row"
                    data-active={
                      route.view === "scheduled" || route.view === "scheduled-new" ? "true" : undefined
                    }
                    onClick={() => onNavigate({ mode: "claude", view: "scheduled" })}
                  >
                    <button
                      type="button"
                      className="flex items-center gap-2.5 flex-1 min-w-0 bg-transparent border-0 p-0 text-left text-inherit font-inherit cursor-pointer"
                    >
                      <Icon name="clock" size={15} className="shrink-0" />
                      <span className="truncate">Scheduled</span>
                    </button>
                    <button
                      type="button"
                      className="cds-session-more"
                      aria-label="New task"
                      title="New task"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCreateScheduledTask();
                      }}
                    >
                      <Icon name="plus" size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    data-active={
                      route.mode === "claude" && route.view === "plugins" ? "true" : undefined
                    }
                    onClick={() => onNavigate({ mode: "claude", view: "plugins" })}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="plug" size={15} className="shrink-0" />
                      <span className="truncate">Plugins</span>
                    </span>
                  </button>
                </nav>

                {/* Pinned section */}
                {(pinnedProjects.length > 0 || pinnedSessions.length > 0) && (
                  <div className="mt-3">
                    <button
                      type="button"
                      className="cds-sidebar-section flex items-center gap-1 bg-transparent border-0 cursor-pointer w-full text-left"
                      onClick={() => setPinnedOpen((v) => !v)}
                      aria-expanded={pinnedOpen}
                    >
                      <span>Pinned</span>
                      <Icon name={pinnedOpen ? "caret-down" : "caret-right"} size={11} />
                    </button>
                    {pinnedOpen && (
                      <div className="flex flex-col gap-0.5">
                        {pinnedProjects.map((proj) => {
                          const isActive =
                            route.mode === "claude" &&
                            route.view === "projects" &&
                            route.projectId === proj.id;
                          const isMenuOpen =
                            menuState?.kind === "project" && menuState.id === proj.id;
                          return (
                            <div
                              key={proj.id}
                              className="cds-session-row"
                              data-active={isActive ? "true" : undefined}
                              data-menu-open={isMenuOpen ? "true" : undefined}
                              onClick={() =>
                                onNavigate({
                                  mode: "claude",
                                  view: "projects",
                                  projectId: proj.id,
                                })
                              }
                            >
                              <span className="flex items-center gap-2 min-w-0 flex-1">
                                <Icon name="stack" size={14} className="shrink-0 text-ink-muted" />
                                <span className="cds-session-title">{proj.name}</span>
                              </span>
                              <button
                                type="button"
                                className="cds-session-more"
                                aria-label={`More options for ${proj.name}`}
                                aria-haspopup="menu"
                                aria-expanded={isMenuOpen}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openMenuFromRow("project", proj.id, e.currentTarget);
                                }}
                              >
                                <Icon name="dots-three" size={14} />
                              </button>
                            </div>
                          );
                        })}
                        {pinnedSessions.map((s) => {
                          const isActive =
                            route.mode === "claude" &&
                            route.view === "chat" &&
                            route.sessionId === s.id;
                          const isMenuOpen =
                            menuState?.kind === "session" && menuState.id === s.id;
                          return (
                            <div
                              key={s.id}
                              className="cds-session-row"
                              data-active={isActive ? "true" : undefined}
                              data-menu-open={isMenuOpen ? "true" : undefined}
                              onClick={() =>
                                onNavigate({ mode: "claude", view: "chat", sessionId: s.id })
                              }
                            >
                              <span className="flex items-center gap-2 min-w-0 flex-1">
                                <Icon name="chat-circle" size={14} className="shrink-0 text-ink-muted" />
                                <span className="cds-session-title">{s.title}</span>
                              </span>
                              <button
                                type="button"
                                className="cds-session-more"
                                aria-label={`More options for ${s.title}`}
                                aria-haspopup="menu"
                                aria-expanded={isMenuOpen}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openMenuFromRow("session", s.id, e.currentTarget);
                                }}
                              >
                                <Icon name="dots-three" size={14} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Recents section */}
                <div className="mt-3">
                  <div className="cds-recents-head flex items-center justify-between pr-1">
                    <button
                      type="button"
                      className="cds-sidebar-section flex items-center gap-1 bg-transparent border-0 cursor-pointer"
                      onClick={() => setRecentsOpen((v) => !v)}
                      aria-expanded={recentsOpen}
                    >
                      <span>Recents</span>
                      <Icon name={recentsOpen ? "caret-down" : "caret-right"} size={11} />
                    </button>

                    <PopoverMenu<"recent" | "title">
                      menuLabel="Filter and group recents"
                      alignRight
                      dropDown
                      selectedValue={recentSort}
                      options={[
                        { value: "recent", label: "Sort by recent" },
                        { value: "title", label: "Sort alphabetically" },
                      ]}
                      onSelect={(v) => setRecentSort(v)}
                      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                        <button
                          ref={triggerRef}
                          type="button"
                          className="cds-recents-filter cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                          aria-label="Filter and group recents"
                          title="Filter and group recents"
                          onClick={toggle}
                          {...ariaProps}
                        >
                          <Icon name="funnel-simple" size={13} />
                        </button>
                      )}
                    />
                  </div>

                  {recentsOpen && (
                    <div className="flex flex-col gap-0.5">
                      {claudeSessions.map((s) => {
                        const isActive =
                          route.mode === "claude" &&
                          route.view === "chat" &&
                          route.sessionId === s.id;
                        const isRenaming = renamingId === s.id;
                        const isMenuOpen =
                          menuState?.kind === "session" && menuState.id === s.id;

                        return (
                          <div
                            key={s.id}
                            className="cds-session-row"
                            data-active={isActive ? "true" : undefined}
                            data-menu-open={isMenuOpen ? "true" : undefined}
                            onClick={() => {
                              if (!isRenaming) {
                                onNavigate({
                                  mode: "claude",
                                  view: "chat",
                                  sessionId: s.id,
                                });
                              }
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              openFloatingMenu("session", s.id, e.clientX, e.clientY);
                            }}
                          >
                            {isRenaming ? (
                              <input
                                ref={renameInputRef}
                                type="text"
                                className="cds-session-rename"
                                value={renameDraft}
                                aria-label="Rename conversation"
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    commitRename();
                                  } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    setRenamingId(null);
                                  }
                                }}
                                onBlur={commitRename}
                              />
                            ) : (
                              <>
                                <span className="cds-session-title">{s.title}</span>
                                <button
                                  type="button"
                                  className="cds-session-more"
                                  aria-label={`More options for ${s.title}`}
                                  aria-haspopup="menu"
                                  aria-expanded={isMenuOpen}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openMenuFromRow("session", s.id, e.currentTarget);
                                  }}
                                >
                                  <Icon name="dots-three" size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        className="cds-session-row w-full border-0 text-left text-ink-muted"
                        data-active={
                          route.mode === "claude" && route.view === "recents" ? "true" : undefined
                        }
                        onClick={() => onNavigate({ mode: "claude", view: "recents" })}
                      >
                        <span>View all</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Code mode sidebar */
              <>
                <nav aria-label="Navigation" className="flex flex-col gap-0.5">
                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    data-active={
                      route.mode === "code" && route.view === "new" ? "true" : undefined
                    }
                    onClick={() => onNavigate({ mode: "code", view: "new" })}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="plus" size={15} className="shrink-0" />
                      <span className="truncate">New</span>
                    </span>
                    <span aria-hidden="true" className="cds-nav-hint text-[11px] text-ink-muted font-mono shrink-0">⌘N</span>
                  </button>

                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    onClick={() => onOpenSearch("code")}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="magnifying-glass" size={15} className="shrink-0" />
                      <span className="truncate">Search</span>
                    </span>
                    <span aria-hidden="true" className="cds-nav-hint text-[11px] text-ink-muted font-mono shrink-0">⌘K</span>
                  </button>

                  <button
                    type="button"
                    className="cds-session-row w-full border-0 text-left"
                    data-active={
                      route.mode === "code" && route.view === "plugins" ? "true" : undefined
                    }
                    onClick={() => onNavigate({ mode: "code", view: "plugins" })}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon name="plug" size={15} className="shrink-0" />
                      <span className="truncate">Plugins</span>
                    </span>
                  </button>

                  <PopoverMenu<"projects" | "artifacts" | "scheduled">
                    menuLabel="More navigation items"
                    mode="action"
                    dropDown
                    options={[
                      { value: "projects", label: "Projects", icon: "stack" },
                      { value: "artifacts", label: "Artifacts", icon: "shapes" },
                      { value: "scheduled", label: "Scheduled", icon: "clock" },
                    ]}
                    onSelect={(val) => onNavigate({ mode: "code", view: val })}
                    renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                      <button
                        ref={triggerRef}
                        type="button"
                        className="cds-session-row w-full border-0 text-left"
                        data-active={morePage ? "true" : undefined}
                        onClick={toggle}
                        {...ariaProps}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon name="dots-three" size={15} className="shrink-0" />
                          <span className="truncate">{morePage ?? "More"}</span>
                        </span>
                      </button>
                    )}
                  />
                </nav>

                {/* Folder-grouped Code sessions */}
                <div className="mt-3 flex flex-col gap-2.5">
                  {codeFolders.map((folder) => {
                    const list = codeSessionsByFolder.get(folder.id) ?? [];
                    const isCollapsed = Boolean(folder.collapsed);
                    return (
                      <div key={folder.id} className="flex flex-col gap-0.5">
                        <div className="cds-session-row" style={{ height: 28 }}>
                          <button
                            type="button"
                            className="flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer flex-1 min-w-0 text-left text-[11.5px] font-medium text-ink-muted"
                            onClick={() => onToggleFolderCollapse(folder.id)}
                            aria-expanded={!isCollapsed}
                          >
                            <span className="truncate">{folder.name}</span>
                            <Icon
                              name={isCollapsed ? "caret-right" : "caret-down"}
                              size={11}
                              className="shrink-0"
                            />
                          </button>
                          <button
                            type="button"
                            className="cds-session-more"
                            aria-label={`New session in ${folder.name}`}
                            title={`New session in ${folder.name}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onNavigate({ mode: "code", view: "new", folderId: folder.id });
                            }}
                          >
                            <Icon name="plus" size={13} />
                          </button>
                        </div>

                        {!isCollapsed &&
                          list.map((s) => {
                            const isActive =
                              route.mode === "code" &&
                              route.view === "session" &&
                              route.sessionId === s.id;
                            const isMenuOpen =
                              menuState?.kind === "session" && menuState.id === s.id;
                            return (
                              <div
                                key={s.id}
                                className="cds-session-row items-start py-2"
                                style={{ height: "auto" }}
                                data-active={isActive ? "true" : undefined}
                                data-menu-open={isMenuOpen ? "true" : undefined}
                                onClick={() =>
                                  onNavigate({
                                    mode: "code",
                                    view: "session",
                                    sessionId: s.id,
                                  })
                                }
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  openFloatingMenu("session", s.id, e.clientX, e.clientY);
                                }}
                              >
                                <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="truncate text-[13px] text-ink-primary font-medium">
                                      {s.title}
                                    </span>
                                    {s.prBadge && (
                                      <span
                                        className={`cds-badge shrink-0 ${
                                          s.prBadge.merged ? "cds-badge--success" : ""
                                        }`}
                                        style={{ height: 18, fontSize: 10.5, padding: "0 6px" }}
                                      >
                                        {s.prBadge.label}
                                      </span>
                                    )}
                                  </div>
                                  <span className="truncate text-[12px] text-ink-muted">
                                    {s.summary}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  className="cds-session-more mt-0.5"
                                  aria-label={`More options for ${s.title}`}
                                  aria-haspopup="menu"
                                  aria-expanded={isMenuOpen}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openMenuFromRow("session", s.id, e.currentTarget);
                                  }}
                                >
                                  <Icon name="dots-three" size={14} />
                                </button>
                              </div>
                            );
                          })}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Footer account menu */}
          <div className="cds-sidebar-footer">
            <PopoverMenu<"settings" | "appearance" | "code" | "theme">
              menuLabel="Account menu"
              mode="action"
              block
              options={[
                {
                  value: "settings",
                  label: "Settings",
                  description: "⌘,",
                  icon: "gear",
                },
                {
                  value: "appearance",
                  label: "Appearance",
                  icon: "sliders-horizontal",
                },
                {
                  value: "code",
                  label: "Claude Code settings",
                  icon: "code",
                },
                {
                  value: "theme",
                  label:
                    resolvedTheme === "light"
                      ? "Switch to dark theme"
                      : "Switch to light theme",
                  icon: "eye",
                  separatorBefore: true,
                },
              ]}
              onSelect={(action) => {
                if (action === "settings") onOpenSettings("account");
                else if (action === "appearance") onOpenSettings("appearance");
                else if (action === "code") onOpenSettings("code");
                else if (action === "theme") onToggleThemeQuick();
              }}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-session-row w-full border-0 text-left"
                  aria-label={DEFAULT_USER.name}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="cds-user-avatar"
                      style={{ width: 24, height: 24, fontSize: 11 }}
                      aria-hidden="true"
                    >
                      {DEFAULT_USER.initials}
                    </span>
                    <span className="truncate text-[13px] font-medium text-ink-primary">
                      {DEFAULT_USER.name}
                    </span>
                  </span>
                  <Icon name="caret-down" size={13} className="text-ink-muted shrink-0" />
                </button>
              )}
            />
          </div>
        </div>

        {/* Resizable sidebar splitter */}
        {!collapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize sidebar"
            className="absolute top-0 right-0 bottom-0 w-1.5 cursor-col-resize"
            onPointerDown={handleResizePointerDown}
            onDoubleClick={() => onWidthChange(320)}
          />
        )}
      </aside>

      {/* Floating context menu for session or pinned project */}
      {menuState &&
        (activeMenuSession || activeMenuProject) &&
        createPortal(
          <div
            ref={menuRef}
            className="cds-popover-menu"
            role="menu"
            data-floating="true"
            style={{
              left: `${menuState.x}px`,
              top: `${menuState.y}px`,
              minWidth: `${MENU_WIDTH}px`,
            }}
          >
            {activeMenuProject ? (
              <button
                ref={(el) => {
                  menuItemRefs.current[0] = el;
                }}
                type="button"
                role="menuitem"
                className="cds-popover-item"
                onClick={() => {
                  onTogglePinProject(activeMenuProject.id);
                  setMenuState(null);
                }}
              >
                <span className="cds-popover-item-label">
                  <Icon name={activeMenuProject.pinned ? "push-pin-fill" : "push-pin"} size={14} />
                  <span>{activeMenuProject.pinned ? "Unpin" : "Pin"}</span>
                </span>
              </button>
            ) : activeMenuSession ? (
              <>
                <button
                  ref={(el) => {
                    menuItemRefs.current[0] = el;
                  }}
                  type="button"
                  role="menuitem"
                  className="cds-popover-item"
                  onClick={() => {
                    onTogglePinSession(activeMenuSession.id);
                    setMenuState(null);
                  }}
                >
                  <span className="cds-popover-item-label">
                    <Icon name={activeMenuSession.pinned ? "push-pin-fill" : "push-pin"} size={14} />
                    <span>{activeMenuSession.pinned ? "Unpin" : "Pin"}</span>
                  </span>
                </button>
                <button
                  ref={(el) => {
                    menuItemRefs.current[1] = el;
                  }}
                  type="button"
                  role="menuitem"
                  className="cds-popover-item"
                  onClick={() => startRename(activeMenuSession)}
                >
                  <span className="cds-popover-item-label">
                    <Icon name="pencil-simple" size={14} />
                    <span>Rename</span>
                  </span>
                </button>
                <div className="cds-popover-separator" role="separator" />
                <button
                  ref={(el) => {
                    menuItemRefs.current[2] = el;
                  }}
                  type="button"
                  role="menuitem"
                  className="cds-popover-item"
                  data-danger="true"
                  onClick={() => {
                    setDeleteTarget(activeMenuSession);
                    setMenuState(null);
                  }}
                >
                  <span className="cds-popover-item-label">
                    <Icon name="trash" size={14} />
                    <span>Delete</span>
                  </span>
                </button>
              </>
            ) : null}
          </div>,
          document.body
        )}

      {/* Delete confirmation dialog */}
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
          <button
            type="button"
            className="cds-btn cds-btn--secondary"
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--danger"
            onClick={() => {
              if (deleteTarget) onDeleteSession(deleteTarget.id);
              setDeleteTarget(null);
            }}
          >
            Delete
          </button>
        </div>
      </Dialog>
    </>
  );
}
