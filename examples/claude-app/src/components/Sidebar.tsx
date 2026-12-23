import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULT_USER } from "../data/mockData";
import type {
  AppMode,
  ChatSession,
  CodeFolderGroup,
  NamedGroup,
  NavRoute,
  ProjectItem,
} from "../types";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";
import { LanguageDialog } from "./LanguageDialog";
import { MenuTrigger, NestedMenu, type MenuNode, type MenuPlacement } from "./NestedMenu";
import { t } from "../i18n/translate";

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
  onWidthChange: (width: number) => void;
  onToggleCollapse: () => void;
  onHoverOpenChange: (open: boolean) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onSwitchMode: (mode: AppMode) => void;
  onNavigate: (route: NavRoute) => void;
  onOpenCodeSession: (sessionId: string, openSplitView?: boolean) => void;
  splitSessionIds?: string[];
  focusedSplitSessionId?: string;
  onOpenSearch: (initialTab?: "all" | "sessions" | "code") => void;
  onOpenSettings: (tab?: "appearance" | "code" | "desktop-app" | "account") => void;
  onCreateProject: () => void;
  onCreateScheduledTask: (kind: "claude" | "manual") => void;
  onCreateSection: () => void;
  onShowToast: (message: string) => void;
  onToggleFolderCollapse: (folderId: string) => void;
  sections: NamedGroup[];
  groups: NamedGroup[];
  sessionMenu: (session: ChatSession) => MenuNode[];
  projectMenu: (project: ProjectItem) => MenuNode[];
  renameRequest: { id: string; nonce: number } | null;
  onRenameSession: (id: string, nextTitle: string) => void;
}

// Code-mode nav items the user can pin through "Edit sidebar…"; unpinned ones live under More.
const CODE_NAV_ITEMS = [
  { id: "scheduled", label: "Scheduled", icon: "clock", view: "scheduled" },
  { id: "plugins", label: "Plugins", icon: "plug", view: "plugins" },
] as const;
type CodeNavId = (typeof CODE_NAV_ITEMS)[number]["id"];

const ACTIVITY_WINDOWS = ["1d", "3d", "7d", "30d", "All"] as const;
const RECENTS_DEFAULTS = {
  status: "Active",
  lastActivity: "All",
  scheduled: "Shown",
  groupBy: "None",
  sortBy: "Last activity",
};
const CODE_VIEW_DEFAULTS = {
  groupBy: "Folder",
  sortBy: "Last updated",
  lastActivity: "All",
  metadata: true,
  scheduled: true,
  sideChats: true,
  emptyGroups: true,
  listsInFull: false,
};

/** Submenu of mutually exclusive options that shows the current value on its parent row. */
function choice(
  label: string,
  options: readonly string[],
  current: string,
  onPick: (value: string) => void
): MenuNode {
  return {
    id: label,
    label,
    hint: current,
    children: options.map<MenuNode>((opt) => ({
      id: `${label}-${opt}`,
      label: opt,
      checked: opt === current,
      onSelect: () => onPick(opt),
    })),
  };
}

function groupSessions(list: ChatSession[], labelOf: (s: ChatSession) => string) {
  const groups: { label: string; items: ChatSession[] }[] = [];
  for (const s of list) {
    const label = labelOf(s);
    const group = groups.find((g) => g.label === label);
    if (group) group.items.push(s);
    else groups.push({ label, items: [s] });
  }
  return groups;
}

interface FloatingMenuState {
  kind: "session" | "project";
  id: string;
  anchor: { left: number; top: number; right: number; bottom: number };
  placement: MenuPlacement;
}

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
  onWidthChange,
  onToggleCollapse,
  onHoverOpenChange,
  onGoBack,
  onGoForward,
  onSwitchMode,
  onNavigate,
  onOpenCodeSession,
  splitSessionIds = [],
  focusedSplitSessionId,
  onOpenSearch,
  onOpenSettings,
  onCreateProject,
  onCreateScheduledTask,
  onCreateSection,
  onShowToast,
  onToggleFolderCollapse,
  sections,
  groups,
  sessionMenu,
  projectMenu,
  renameRequest,
  onRenameSession,
}: SidebarProps) {
  const [pinnedOpen, setPinnedOpen] = useState(true);
  const [recentsOpen, setRecentsOpen] = useState(true);
  const [recentsView, setRecentsView] = useState(RECENTS_DEFAULTS);
  const [codeView, setCodeView] = useState(CODE_VIEW_DEFAULTS);
  const [codeNav, setCodeNav] = useState<Record<CodeNavId, boolean>>({ scheduled: false, plugins: true });
  const [editSidebarOpen, setEditSidebarOpen] = useState(false);
  const [languageDialogOpen, setLanguageDialogOpen] = useState(false);
  const [menuState, setMenuState] = useState<FloatingMenuState | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const groupNames = useMemo(
    () => Object.fromEntries(groups.map((g) => [g.id, g.name])),
    [groups]
  );

  const claudeSessions = useMemo(() => {
    const list = sessions.filter(
      (s) =>
        s.mode === "claude" &&
        (recentsView.status === "All" || Boolean(s.archived) === (recentsView.status === "Archived"))
    );
    return recentsView.sortBy === "Name"
      ? [...list].sort((a, b) => a.title.localeCompare(b.title))
      : list;
  }, [sessions, recentsView.status, recentsView.sortBy]);

  const recentGroups = useMemo(
    () =>
      groupSessions(claudeSessions, (s) =>
        recentsView.groupBy === "Date"
          ? s.updatedAt.split(",")[0]
          : recentsView.groupBy === "Unread"
            ? s.unread
              ? "Unread"
              : "Read"
            : recentsView.groupBy === "State"
              ? s.archived
                ? "Archived"
                : "Active"
              : recentsView.groupBy === "Custom groups"
                ? (groupNames[s.groupId ?? ""] ?? "Ungrouped")
                : ""
      ),
    [claudeSessions, recentsView.groupBy, groupNames]
  );

  const codeNavActive = (id: CodeNavId) =>
    route.mode === "code" &&
    (id === "plugins" ? route.view === "plugins" : route.view === "scheduled" || route.view === "scheduled-new");
  // An unpinned page that is open takes over the More row, as in the local app.
  const morePage = CODE_NAV_ITEMS.find((item) => !codeNav[item.id] && codeNavActive(item.id))?.label ?? null;

  const pinnedProjects = useMemo(() => projects.filter((p) => p.pinned), [projects]);
  const pinnedSessions = useMemo(
    () => claudeSessions.filter((s) => s.pinned),
    [claudeSessions]
  );

  const codeSessions = useMemo(() => {
    const list = sessions.filter((s) => s.mode === "code" && !s.archived);
    return codeView.sortBy === "Name" ? [...list].sort((a, b) => a.title.localeCompare(b.title)) : list;
  }, [sessions, codeView.sortBy]);

  const codeSessionsByFolder = useMemo(() => {
    const map = new Map<string, ChatSession[]>();
    for (const f of codeFolders) map.set(f.id, []);
    for (const s of codeSessions) {
      if (s.sectionId) continue;
      const key = s.folderId || codeFolders[0]?.id;
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return map;
  }, [codeSessions, codeFolders]);

  useEffect(() => {
    if (renamingId) {
      requestAnimationFrame(() => {
        renameInputRef.current?.focus();
        renameInputRef.current?.select();
      });
    }
  }, [renamingId]);

  const openFloatingMenu = (kind: "session" | "project", id: string, x: number, y: number) =>
    setMenuState({ kind, id, anchor: { left: x, top: y, right: x, bottom: y }, placement: "point" });

  const openMenuFromRow = (kind: "session" | "project", id: string, targetEl: HTMLElement) =>
    setMenuState({ kind, id, anchor: targetEl.getBoundingClientRect(), placement: "bottom-end" });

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

  useEffect(() => {
    const target = renameRequest && sessions.find((x) => x.id === renameRequest.id);
    if (target) startRename(target);
    // Only a new request should start a rename, not later session updates.
  }, [renameRequest]);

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

  const recentsMenu = (): MenuNode[] => {
    const set = (key: keyof typeof RECENTS_DEFAULTS) => (value: string) =>
      setRecentsView((prev) => ({ ...prev, [key]: value }));
    return [
      choice("Status", ["Active", "Archived", "All"], recentsView.status, set("status")),
      choice("Last activity", ACTIVITY_WINDOWS, recentsView.lastActivity, set("lastActivity")),
      choice("Scheduled", ["Shown", "Grouped", "Hidden"], recentsView.scheduled, set("scheduled")),
      { type: "separator" },
      choice("Group by", ["Date", "Unread", "State", "Custom groups", "None"], recentsView.groupBy, set("groupBy")),
      choice("Sort by", ["Last activity", "Name"], recentsView.sortBy, set("sortBy")),
    ];
  };

  const codeViewMenu = (): MenuNode[] => {
    const set = (key: "groupBy" | "sortBy" | "lastActivity") => (value: string) =>
      setCodeView((prev) => ({ ...prev, [key]: value }));
    const toggle = (key: "metadata" | "scheduled" | "sideChats" | "emptyGroups" | "listsInFull", label: string): MenuNode => ({
      id: key,
      label,
      checkbox: codeView[key],
      onSelect: () => setCodeView((prev) => ({ ...prev, [key]: !prev[key] })),
    });
    const isDefault = JSON.stringify(codeView) === JSON.stringify(CODE_VIEW_DEFAULTS);
    return [
      choice("Group by", ["Date", "Status", "Folder", "Environment", "None"], codeView.groupBy, set("groupBy")),
      choice("Sort by", ["Last updated", "Name"], codeView.sortBy, set("sortBy")),
      choice("Last activity", ACTIVITY_WINDOWS, codeView.lastActivity, set("lastActivity")),
      {
        id: "show",
        label: "Show",
        children: [
          toggle("metadata", "Metadata"),
          { type: "separator" },
          toggle("scheduled", "Scheduled"),
          toggle("sideChats", "Side chats"),
          toggle("emptyGroups", "Empty groups"),
          toggle("listsInFull", "Lists in full"),
          ...(sections.length
            ? [
                { type: "separator" } as MenuNode,
                { type: "label", label: "Sections" } as MenuNode,
                ...sections.map<MenuNode>((sec) => ({ id: `sec-${sec.id}`, label: sec.name, checkbox: true })),
              ]
            : []),
        ],
      },
      { type: "separator" },
      { id: "new-section", label: "New section", onSelect: onCreateSection },
      { type: "separator" },
      {
        id: "reset",
        label: "Reset to defaults",
        disabled: isDefault,
        onSelect: () => setCodeView(CODE_VIEW_DEFAULTS),
      },
      { id: "view-all", label: "View all", onSelect: () => onNavigate({ mode: "code", view: "sessions" }) },
    ];
  };

  const groupAndSortButton = (suffix = "") => (
    <MenuTrigger
      label={t("Group and sort")}
      items={codeViewMenu}
      placement="right-start"
      anchorClosest=".cds-session-row"
      edgeClosest="aside"
      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
        <button
          ref={triggerRef}
          type="button"
          className="cds-session-more"
          aria-label={t("Group and sort{suffix}", { suffix })}
          title={t("Group and sort")}
          onClick={(e) => {
            e.stopPropagation();
            toggle();
          }}
          {...ariaProps}
        >
          <Icon name="funnel-simple" size={13} />
        </button>
      )}
    />
  );

  const notInPrototype = (what: string) => () => onShowToast(t("{feature} is not part of this prototype", { feature: t(what) }));
  const accountMenu: MenuNode[] = [
    { id: "settings", label: "Settings", icon: "gear", hint: "⌘,", onSelect: () => onOpenSettings("account") },
    { id: "language", label: t("Language"), icon: "globe", onSelect: () => setLanguageDialogOpen(true) },
    { id: "setup", label: "Setup", icon: "wrench", onSelect: notInPrototype("Setup") },
    {
      id: "help",
      label: "Help",
      icon: "question",
      children: [
        { id: "shortcuts", label: "Keyboard shortcuts", onSelect: () => onShowToast(t("⌘N New · ⌘K Search · ⌘, Settings")) },
        { id: "changelog", label: "View changelog", onSelect: notInPrototype("The changelog") },
        { type: "separator" },
        { id: "about", label: "About Anthropic", onSelect: notInPrototype("About Anthropic") },
        { id: "tutorials", label: "Tutorials", onSelect: notInPrototype("Tutorials") },
        { id: "courses", label: "Courses", onSelect: notInPrototype("Courses") },
        { type: "separator" },
        { id: "legal", label: "Legal", onSelect: notInPrototype("Legal") },
      ],
    },
    { type: "separator" },
    { id: "logout", label: "Log out", icon: "sign-out", onSelect: notInPrototype("Logging out") },
  ];

  // Children follow their parent so nested (forked or "Nest under") sessions stay together.
  const orderNested = (list: ChatSession[]) => {
    const ids = new Set(list.map((x) => x.id));
    const walk = (parent: ChatSession, depth: number): { session: ChatSession; depth: number }[] => [
      { session: parent, depth },
      ...list.filter((x) => x.parentSessionId === parent.id).flatMap((x) => walk(x, depth + 1)),
    ];
    return list
      .filter((x) => !x.parentSessionId || !ids.has(x.parentSessionId))
      .flatMap((top) => walk(top, 0));
  };

  const renderCodeSession = ({ session: s, depth }: { session: ChatSession; depth: number }) => {
    // In split view every session open in a pane stays filled, but the focused
    // pane's row carries the strong active treatment while the others stay lighter,
    // so the focus target reads at a glance (user decision 2026-12-22).
    const inSplit = splitSessionIds.length > 1;
    const splitOpen = inSplit && splitSessionIds.includes(s.id);
    const splitFocused = splitOpen && s.id === focusedSplitSessionId;
    const isActive = inSplit
      ? splitFocused
      : route.mode === "code" && route.view === "session" && route.sessionId === s.id;
    const isMenuOpen = menuState?.kind === "session" && menuState.id === s.id;
    const isRenaming = renamingId === s.id;
    const nested = depth > 0;
    const hasNested = sessions.some((x) => x.parentSessionId === s.id && !x.archived);
    return (
      <div
        key={s.id}
        className="cds-session-row items-start py-2"
        style={{ height: "auto", marginLeft: depth * 20 || undefined }}
        data-nested={nested ? "true" : undefined}
        data-active={isActive ? "true" : undefined}
        data-split-focused={splitFocused ? "true" : undefined}
        data-split-open={splitOpen && !splitFocused ? "true" : undefined}
        data-menu-open={isMenuOpen ? "true" : undefined}
        onClick={(e) => {
          if (!isRenaming) onOpenCodeSession(s.id, e.altKey);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          openFloatingMenu("session", s.id, e.clientX, e.clientY);
        }}
      >
        <div className="flex flex-col min-w-0 flex-1 gap-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            {isRenaming ? (
              <input
                ref={renameInputRef}
                type="text"
                className="cds-session-rename"
                value={renameDraft}
                aria-label={t("Rename session")}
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
              <span className="truncate text-[13px] text-ink-primary font-medium">{s.title}</span>
            )}
            {hasNested && <Icon name="caret-right" size={11} className="shrink-0 text-ink-muted" />}
            {s.prBadge && (
              <span
                className={`cds-badge shrink-0 ${s.prBadge.merged ? "cds-badge--success" : ""}`}
                style={{ height: 18, fontSize: 10.5, padding: "0 6px" }}
              >
                {s.prBadge.label}
              </span>
            )}
          </div>
          {codeView.metadata && (
            <span className="truncate text-[12px] text-ink-muted">{s.summary}</span>
          )}
        </div>
        {s.unread && <span className="cds-unread-dot mt-1.5" data-unread="true" role="img" aria-label={t("Unread")} />}
        <button
          type="button"
          className="cds-session-more mt-0.5"
          aria-label={t("More options for {title}", { title: s.title })}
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
  };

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
        aria-label={t("Sidebar")}
        data-collapsed={collapsed ? "true" : "false"}
        data-hover-open={collapsed && hoverOpen ? "true" : "false"}
        style={!collapsed ? { width: `${width}px`, minWidth: `${width}px` } : undefined}
        onMouseEnter={() => {
          if (collapsed && hoverOpen) onHoverOpenChange(true);
        }}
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
                aria-label={collapsed ? t("Pin sidebar open") : t("Hide sidebar")}
                title={collapsed ? t("Pin sidebar open") : t("Hide sidebar")}
                onClick={onToggleCollapse}
              >
                <Icon name="sidebar-simple" size={16} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                aria-label={t("Back")}
                title={t("Back")}
                disabled={!canGoBack}
                onClick={onGoBack}
              >
                <Icon name="caret-left" size={14} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon cds-no-drag"
                aria-label={t("Forward")}
                title={t("Forward")}
                disabled={!canGoForward}
                onClick={onGoForward}
              >
                <Icon name="caret-right" size={14} />
              </button>
            </div>

            <div className="cds-segmented cds-no-drag" role="radiogroup" aria-label={t("Mode")}>
              <button
                type="button"
                role="radio"
                aria-checked={mode === "claude"}
                aria-selected={mode === "claude"}
                aria-label={t("Claude")}
                title={t("Claude")}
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
                aria-label={t("Code")}
                title={t("Code")}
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
                <nav aria-label={t("Navigation")} className="flex flex-col gap-0.5">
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
                      <span className="truncate">{t("New")}</span>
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
                      <span className="truncate">{t("Search")}</span>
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
                      <span className="truncate">{t("Projects")}</span>
                    </button>
                    <button
                      type="button"
                      className="cds-session-more"
                      aria-label={t("Create project")}
                      title={t("Create project")}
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
                      <span className="truncate">{t("Artifacts")}</span>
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
                      <span className="truncate">{t("Scheduled")}</span>
                    </button>
                    <MenuTrigger
                      label={t("New task")}
                      placement="right-start"
                      items={[
                        { id: "claude", label: "Create with Claude", icon: "chat-circle", onSelect: () => onCreateScheduledTask("claude") },
                        { id: "manual", label: "Set up manually", icon: "gear", onSelect: () => onCreateScheduledTask("manual") },
                      ]}
                      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                        <button
                          ref={triggerRef}
                          type="button"
                          className="cds-session-more"
                          aria-label={t("New task")}
                          title={t("New task")}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggle();
                          }}
                          {...ariaProps}
                        >
                          <Icon name="plus" size={14} />
                        </button>
                      )}
                    />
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
                      <span className="truncate">{t("Plugins")}</span>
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
                      <span>{t("Pinned")}</span>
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
                                aria-label={t("More options for {name}", { name: proj.name })}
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
                                aria-label={t("More options for {title}", { title: s.title })}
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
                      <span>{t("Recents")}</span>
                      <Icon name={recentsOpen ? "caret-down" : "caret-right"} size={11} />
                    </button>

                    <MenuTrigger
                      label={t("Filter and group recents")}
                      items={recentsMenu}
                      placement="right-start"
                      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                        <button
                          ref={triggerRef}
                          type="button"
                          className="cds-recents-filter cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                          aria-label={t("Filter and group recents")}
                          title={t("Filter and group recents")}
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
                      {recentGroups.map((group) => (
                        <Fragment key={group.label}>
                          {group.label && <div className="cds-sidebar-section">{t(group.label)}</div>}
                          {group.items.map((s) => {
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
                                aria-label={t("Rename conversation")}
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
                                {s.unread && <span className="cds-unread-dot" data-unread="true" role="img" aria-label={t("Unread")} />}
                                <button
                                  type="button"
                                  className="cds-session-more"
                                  aria-label={t("More options for {title}", { title: s.title })}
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
                        </Fragment>
                      ))}

                      <button
                        type="button"
                        className="cds-session-row w-full border-0 text-left text-ink-muted"
                        data-active={
                          route.mode === "claude" && route.view === "recents" ? "true" : undefined
                        }
                        onClick={() => onNavigate({ mode: "claude", view: "recents" })}
                      >
                        <span>{t("View all")}</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Code mode sidebar */
              <>
                <nav aria-label={t("Navigation")} className="flex flex-col gap-0.5">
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
                      <span className="truncate">{t("New")}</span>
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
                      <span className="truncate">{t("Search")}</span>
                    </span>
                    <span aria-hidden="true" className="cds-nav-hint text-[11px] text-ink-muted font-mono shrink-0">⌘K</span>
                  </button>

                  {CODE_NAV_ITEMS.filter((item) => codeNav[item.id]).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="cds-session-row w-full border-0 text-left"
                      data-active={codeNavActive(item.id) ? "true" : undefined}
                      onClick={() => onNavigate({ mode: "code", view: item.view })}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon name={item.icon} size={15} className="shrink-0" />
                        <span className="truncate">{t(item.label)}</span>
                      </span>
                    </button>
                  ))}

                  <MenuTrigger
                    label={t("More navigation items")}
                    placement="right-start"
                    items={() => {
                      const hidden = CODE_NAV_ITEMS.filter((item) => !codeNav[item.id]);
                      return [
                        ...hidden.map<MenuNode>((item) => ({
                          id: item.id,
                          label: item.label,
                          icon: item.icon,
                          onSelect: () => onNavigate({ mode: "code", view: item.view }),
                        })),
                        ...(hidden.length ? [{ type: "separator" } as MenuNode] : []),
                        { id: "edit-sidebar", label: "Edit sidebar…", onSelect: () => setEditSidebarOpen(true) },
                      ];
                    }}
                    renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                      <button
                        ref={triggerRef}
                        type="button"
                        className="cds-session-row w-full border-0 text-left"
                        data-active={morePage ? "true" : undefined}
                        aria-label={morePage ?? "More"}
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

                {/* Code sessions, grouped as chosen in Group and sort */}
                <div className="mt-3 flex flex-col gap-2.5">
                  {sections.map((section) => (
                    <div key={section.id} className="flex flex-col gap-0.5">
                      <div className="cds-session-row" style={{ height: 28 }}>
                        <span className="truncate flex-1 text-[11.5px] font-medium text-ink-muted">
                          {section.name}
                        </span>
                        {groupAndSortButton(`, ${section.name}`)}
                      </div>
                      {orderNested(codeSessions.filter((x) => x.sectionId === section.id)).map(
                        renderCodeSession
                      )}
                    </div>
                  ))}

                  {codeView.groupBy === "Folder"
                    ? codeFolders.map((folder) => {
                        const list = codeSessionsByFolder.get(folder.id) ?? [];
                        const isCollapsed = Boolean(folder.collapsed);
                        if (!list.length && !codeView.emptyGroups) return null;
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
                              {isCollapsed && list.some((x) => x.unread) && <span className="cds-unread-dot" data-unread="true" role="img" aria-label={t("Unread")} />}
                              {groupAndSortButton()}
                              <button
                                type="button"
                                className="cds-session-more"
                                aria-label={t("New session in {folder}", { folder: folder.name })}
                                title={t("New session in {folder}", { folder: folder.name })}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onNavigate({ mode: "code", view: "new", folderId: folder.id });
                                }}
                              >
                                <Icon name="plus" size={13} />
                              </button>
                            </div>
                            {!isCollapsed && orderNested(list).map(renderCodeSession)}
                          </div>
                        );
                      })
                    : groupSessions(
                        codeSessions.filter((x) => !x.sectionId),
                        (x) =>
                          codeView.groupBy === "Date"
                            ? x.updatedAt.split(",")[0]
                            : codeView.groupBy === "Status"
                              ? x.prBadge
                                ? x.prBadge.merged
                                  ? "Merged"
                                  : "In review"
                                : "No pull request"
                              : codeView.groupBy === "Environment"
                                ? (x.environment ?? "Local")
                                : ""
                      ).map((group) => (
                        <div key={group.label} className="flex flex-col gap-0.5">
                          <div className="cds-session-row" style={{ height: 28 }}>
                            <span className="truncate flex-1 text-[11.5px] font-medium text-ink-muted">
                              {group.label ? t(group.label) : t("Sessions")}
                            </span>
                            {groupAndSortButton()}
                          </div>
                          {orderNested(group.items).map(renderCodeSession)}
                        </div>
                      ))}
                </div>
              </>
            )}
          </div>

          {/* Footer account menu */}
          <div className="cds-sidebar-footer">
            <MenuTrigger
              label={t("Account")}
              header={DEFAULT_USER.name}
              placement="top-start"
              minWidth={208}
              items={accountMenu}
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
            aria-label={t("Resize sidebar")}
            className="absolute top-0 right-0 bottom-0 w-1.5 cursor-col-resize"
            onPointerDown={handleResizePointerDown}
            onDoubleClick={() => onWidthChange(320)}
          />
        )}
      </aside>

      <LanguageDialog open={languageDialogOpen} onClose={() => setLanguageDialogOpen(false)} />

      <Dialog
        open={editSidebarOpen}
        onClose={() => setEditSidebarOpen(false)}
        ariaLabel={t("Edit sidebar")}
        maxWidth={400}
      >
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">{t("Edit sidebar")}</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label={t("Close")}
            onClick={() => setEditSidebarOpen(false)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body flex flex-col gap-2.5">
          {CODE_NAV_ITEMS.map((item) => (
            <label key={item.id} className="flex items-center gap-3 text-[13.5px] text-ink-primary cursor-pointer">
              <input
                type="checkbox"
                checked={codeNav[item.id]}
                style={{ accentColor: "var(--cds-text-primary)", width: 16, height: 16 }}
                onChange={(e) => setCodeNav((prev) => ({ ...prev, [item.id]: e.target.checked }))}
              />
              <Icon name={item.icon} size={15} className="text-ink-secondary" />
              <span>{t(item.label)}</span>
            </label>
          ))}
        </div>
        <div className="cds-dialog-footer">
          <button
            type="button"
            className="cds-btn cds-btn--strong cds-btn--sm"
            onClick={() => setEditSidebarOpen(false)}
          >
            {t("Done")}</button>
        </div>
      </Dialog>

      {/* Floating menu for a session or pinned project */}
      {menuState && (activeMenuSession || activeMenuProject) && (
        <NestedMenu
          label={t("More options for {title}", { title: activeMenuSession?.title ?? activeMenuProject?.name ?? "" })}
          items={activeMenuSession ? sessionMenu(activeMenuSession) : projectMenu(activeMenuProject!)}
          anchor={menuState.anchor}
          placement={menuState.placement}
          onClose={() => setMenuState(null)}
        />
      )}
    </>
  );
}
