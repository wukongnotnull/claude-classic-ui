import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { AppView, Conversation } from "../types";
import { shouldBlockImeEnter } from "../utils/guards";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";

interface FloatingMenuState {
  convId: string;
  x: number;
  y: number;
  triggerEl: HTMLElement | null;
}

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  activeView: AppView;
  projectsCount: number;
  collapsed: boolean;
  hoverOpen: boolean;
  onSetHoverOpen: (open: boolean) => void;
  onToggleSidebar: () => void;
  onNewChat: () => void;
  onOpenSearch: () => void;
  onOpenProjects: () => void;
  onSelectConversation: (id: string) => void;
  onToggleStar: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  onOpenSettings: () => void;
}

export function Sidebar({
  conversations,
  activeConversationId,
  activeView,
  projectsCount,
  collapsed,
  hoverOpen,
  onSetHoverOpen,
  onToggleSidebar,
  onNewChat,
  onOpenSearch,
  onOpenProjects,
  onSelectConversation,
  onToggleStar,
  onRenameConversation,
  onDeleteConversation,
  onOpenSettings,
}: SidebarProps) {
  const [menuState, setMenuState] = useState<FloatingMenuState | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [pendingDelete, setPendingDelete] = useState<Conversation | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const menuItemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const renameCompositionEndRef = useRef(-1000);
  const renameCancelledRef = useRef(false);

  const starred = conversations.filter((c) => c.starred);
  const today = conversations.filter((c) => !c.starred && c.group === "Today");
  const prev7 = conversations.filter((c) => !c.starred && c.group === "Previous 7 Days");
  const orderedIds = [...starred, ...today, ...prev7].map((c) => c.id);

  // Focus first item when floating session menu opens + close on outside pointerdown
  useEffect(() => {
    if (!menuState) return;
    const raf = requestAnimationFrame(() => {
      menuItemRefs.current[0]?.focus();
    });
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuState(null);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [menuState]);

  // Select all text when entering inline rename
  useEffect(() => {
    if (!renamingId) return;
    const raf = requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
    return () => cancelAnimationFrame(raf);
  }, [renamingId]);

  const openMenuAt = (convId: string, x: number, y: number, triggerEl: HTMLElement | null) => {
    const menuWidth = 164;
    const menuHeight = 112;
    const clampedX = Math.max(8, Math.min(x, window.innerWidth - menuWidth - 8));
    const clampedY = Math.max(8, Math.min(y, window.innerHeight - menuHeight - 8));
    setMenuState({ convId, x: clampedX, y: clampedY, triggerEl });
  };

  const closeMenu = (restoreFocus: boolean) => {
    const trigger = menuState?.triggerEl;
    setMenuState(null);
    if (restoreFocus) {
      requestAnimationFrame(() => trigger?.focus());
    }
  };

  const startRename = (conv: Conversation) => {
    renameCancelledRef.current = false;
    setRenamingId(conv.id);
    setRenameDraft(conv.title);
    setMenuState(null);
  };

  const commitRename = (convId: string) => {
    if (renameCancelledRef.current) {
      renameCancelledRef.current = false;
      return;
    }
    const trimmed = renameDraft.trim();
    if (trimmed) {
      onRenameConversation(convId, trimmed);
    }
    setRenamingId(null);
    requestAnimationFrame(() => rowRefs.current[convId]?.focus());
  };

  const cancelRename = (convId: string) => {
    renameCancelledRef.current = true;
    setRenamingId(null);
    requestAnimationFrame(() => rowRefs.current[convId]?.focus());
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;
    const idx = orderedIds.indexOf(pendingDelete.id);
    const nextFocusId = orderedIds[idx + 1] ?? orderedIds[idx - 1] ?? null;
    const delId = pendingDelete.id;
    setPendingDelete(null);
    onDeleteConversation(delId);
    if (nextFocusId) {
      requestAnimationFrame(() => rowRefs.current[nextFocusId]?.focus());
    }
  };

  const activeMenuConv = menuState
    ? conversations.find((c) => c.id === menuState.convId) ?? null
    : null;

  const renderGroup = (label: string, items: Conversation[]) => {
    if (items.length === 0) return null;
    return (
      <div key={label}>
        <div className="cds-sidebar-section">{label}</div>
        {items.map((conv) => {
          const isActive = activeView === "chat" && activeConversationId === conv.id;
          const isRenaming = renamingId === conv.id;
          const isMenuOpen = menuState?.convId === conv.id;

          if (isRenaming) {
            return (
              <div key={conv.id} className="cds-session-row" data-active={isActive ? "true" : undefined}>
                <input
                  ref={renameInputRef}
                  className="cds-session-rename"
                  value={renameDraft}
                  aria-label="Rename chat"
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onCompositionEnd={(e) => {
                    renameCompositionEndRef.current = e.timeStamp;
                  }}
                  onKeyDown={(e) => {
                    if (shouldBlockImeEnter(e, renameCompositionEndRef)) return;
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitRename(conv.id);
                    } else if (e.key === "Escape") {
                      e.preventDefault();
                      cancelRename(conv.id);
                    }
                  }}
                  onBlur={() => commitRename(conv.id)}
                />
              </div>
            );
          }

          return (
            <div
              key={conv.id}
              ref={(el) => {
                rowRefs.current[conv.id] = el;
              }}
              className="cds-session-row"
              data-active={isActive ? "true" : undefined}
              data-menu-open={isMenuOpen ? "true" : undefined}
              aria-current={isActive ? "page" : undefined}
              tabIndex={0}
              onClick={() => {
                onSelectConversation(conv.id);
                if (collapsed) onSetHoverOpen(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectConversation(conv.id);
                  if (collapsed) onSetHoverOpen(false);
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                openMenuAt(conv.id, e.clientX, e.clientY, e.currentTarget);
              }}
            >
              <span className="cds-session-title">{conv.title}</span>
              {conv.starred && (
                <Icon name="star-fill" size={12} className="cds-session-star" />
              )}
              <button
                type="button"
                className="cds-session-more"
                aria-label={`Chat options for ${conv.title}`}
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  if (isMenuOpen) {
                    closeMenu(true);
                  } else {
                    const rowRect = (e.currentTarget.closest(".cds-session-row") ?? e.currentTarget).getBoundingClientRect();
                    const menuWidth = 164;
                    const menuHeight = 112;
                    const x = rowRect.right - menuWidth;
                    const belowY = rowRect.bottom + 4;
                    const aboveY = rowRect.top - menuHeight - 4;
                    const y = belowY + menuHeight + 8 > window.innerHeight && aboveY >= 8 ? aboveY : belowY;
                    openMenuAt(conv.id, x, y, e.currentTarget);
                  }
                }}
              >
                <Icon name="dots-three" size={16} />
              </button>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {collapsed && (
        <div
          className="cds-sidebar-edge-trigger"
          aria-hidden="true"
          onMouseEnter={() => onSetHoverOpen(true)}
        />
      )}

      <aside
        className="cds-sidebar"
        aria-label="Chat sidebar"
        data-collapsed={collapsed ? "true" : "false"}
        data-hover-open={collapsed && hoverOpen ? "true" : "false"}
        onMouseLeave={() => {
          if (collapsed && !menuState && !renamingId) {
            onSetHoverOpen(false);
          }
        }}
      >
        <div className="cds-sidebar-inner">
          <div className="cds-sidebar-top cds-desktop-drag-strip">
            <div className="flex items-center gap-1 min-w-0">
              <div className="cds-traffic-light-slot cds-no-drag" aria-hidden="true">
                {!window.claudeDesktop?.isElectron && (
                  <>
                    <span className="cds-traffic-light cds-traffic-light--close" />
                    <span className="cds-traffic-light cds-traffic-light--minimize" />
                    <span className="cds-traffic-light cds-traffic-light--zoom" />
                  </>
                )}
              </div>
              <span className="font-serif text-[17px] font-medium tracking-[-0.01em] truncate">
                Claude
              </span>
            </div>
            <button
              type="button"
              className="cds-btn cds-btn--icon-sm cds-btn--ghost cds-no-drag"
              aria-label={collapsed ? "Pin sidebar" : "Collapse sidebar"}
              title={
                collapsed
                  ? "Pin sidebar open"
                  : "Collapse sidebar (hover left edge to reveal)"
              }
              onClick={onToggleSidebar}
            >
              <Icon name="sidebar-simple" size={16} />
            </button>
          </div>

          <button
            type="button"
            className="cds-new-chat-row cds-btn-squish"
            onClick={() => {
              onNewChat();
              if (collapsed) onSetHoverOpen(false);
            }}
          >
            <span className="cds-new-chat-badge">
              <Icon name="plus" size={13} />
            </span>
            <span>New chat</span>
          </button>

          <div
            className="cds-session-row"
            role="button"
            tabIndex={0}
            onClick={onOpenSearch}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpenSearch();
              }
            }}
          >
            <Icon name="magnifying-glass" size={15} />
            <span className="cds-session-title">Search chats</span>
            <span className="cds-kbd">⌘K</span>
          </div>

          <div
            className="cds-session-row"
            role="button"
            tabIndex={0}
            data-active={activeView === "projects" ? "true" : undefined}
            aria-current={activeView === "projects" ? "page" : undefined}
            onClick={() => {
              onOpenProjects();
              if (collapsed) onSetHoverOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpenProjects();
                if (collapsed) onSetHoverOpen(false);
              }
            }}
          >
            <Icon name="squares-four" size={15} />
            <span className="cds-session-title">Projects</span>
            <span className="cds-tabular-nums text-[11px] text-ink-muted">{projectsCount}</span>
          </div>

          <div className="cds-sidebar-scroll cds-scrollable">
            {conversations.length === 0 ? (
              <div className="cds-empty-state">
                <Icon name="chat-circle" size={22} />
                <div className="cds-empty-state__title">No conversations yet</div>
                <div className="cds-empty-state__hint">
                  Click New chat to begin a conversation
                </div>
              </div>
            ) : (
              <>
                {renderGroup("Starred", starred)}
                {renderGroup("Today", today)}
                {renderGroup("Previous 7 Days", prev7)}
              </>
            )}
          </div>

          <div className="cds-sidebar-footer">
            <div className="flex items-center gap-[9px] min-w-0">
              <span className="cds-user-avatar w-[26px] h-[26px] text-[11px]">W</span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium truncate">Wukong</div>
                <div className="text-[11px] text-ink-muted">Pro Plan</div>
              </div>
            </div>
            <button
              type="button"
              className="cds-btn cds-btn--icon-sm cds-btn--ghost"
              aria-label="Open Settings"
              onClick={onOpenSettings}
            >
              <Icon name="gear" size={15} />
            </button>
          </div>
        </div>
      </aside>

      {menuState &&
        activeMenuConv &&
        createPortal(
          <div
            ref={menuRef}
            className="cds-popover-menu"
            data-floating="true"
            role="menu"
            aria-label="Chat options"
            style={{ left: menuState.x, top: menuState.y }}
            onKeyDown={(e) => {
              const items = menuItemRefs.current.filter(Boolean) as HTMLButtonElement[];
              const idx = items.indexOf(document.activeElement as HTMLButtonElement);
              if (e.key === "ArrowDown") {
                e.preventDefault();
                items[(idx + 1) % items.length]?.focus();
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                items[(idx - 1 + items.length) % items.length]?.focus();
              } else if (e.key === "Home") {
                e.preventDefault();
                items[0]?.focus();
              } else if (e.key === "End") {
                e.preventDefault();
                items[items.length - 1]?.focus();
              } else if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                closeMenu(true);
              } else if (e.key === "Tab") {
                closeMenu(false);
              }
            }}
          >
            <button
              ref={(el) => {
                menuItemRefs.current[0] = el;
              }}
              type="button"
              className="cds-popover-item"
              role="menuitem"
              tabIndex={-1}
              onClick={() => {
                onToggleStar(activeMenuConv.id);
                closeMenu(true);
              }}
            >
              <span className="cds-popover-item-label">
                <Icon name={activeMenuConv.starred ? "star-fill" : "star"} size={15} />
                <span>{activeMenuConv.starred ? "Unstar" : "Star"}</span>
              </span>
            </button>

            <button
              ref={(el) => {
                menuItemRefs.current[1] = el;
              }}
              type="button"
              className="cds-popover-item"
              role="menuitem"
              tabIndex={-1}
              onClick={() => startRename(activeMenuConv)}
            >
              <span className="cds-popover-item-label">
                <Icon name="pencil-simple" size={15} />
                <span>Rename</span>
              </span>
            </button>

            <div className="cds-popover-separator" role="separator" />

            <button
              ref={(el) => {
                menuItemRefs.current[2] = el;
              }}
              type="button"
              className="cds-popover-item"
              role="menuitem"
              data-danger="true"
              tabIndex={-1}
              onClick={() => {
                setMenuState(null);
                setPendingDelete(activeMenuConv);
              }}
            >
              <span className="cds-popover-item-label">
                <Icon name="trash" size={15} />
                <span>Delete</span>
              </span>
            </button>
          </div>,
          document.body
        )}

      <Dialog
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        role="alertdialog"
        ariaLabelledBy="delete-chat-title"
        maxWidth={400}
      >
        <div className="cds-dialog-header">
          <h2 id="delete-chat-title" className="cds-dialog-title">
            Delete chat?
          </h2>
        </div>
        <div className="cds-dialog-body text-[13px] text-ink-secondary leading-[1.5]">
          “{pendingDelete?.title}” will be permanently removed from this workspace.
        </div>
        <div className="cds-dialog-footer">
          <button
            type="button"
            className="cds-btn cds-btn--sm cds-btn--ghost"
            onClick={() => setPendingDelete(null)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--sm cds-btn--danger cds-btn-squish"
            onClick={confirmDelete}
          >
            Delete
          </button>
        </div>
      </Dialog>
    </>
  );
}
