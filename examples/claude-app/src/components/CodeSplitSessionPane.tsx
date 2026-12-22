import { useEffect, useMemo, useRef, useState } from "react";
import type {
  AttachmentItem,
  ChatSession,
  CodeFolderGroup,
  ModelOption,
  PermissionMode,
} from "../types";
import { getActiveThread } from "../data/mockData";
import { ActivityPanel } from "./ActivityPanel";
import { Composer } from "./Composer";
import { Icon } from "./Icons";
import { MessageItem } from "./MessageItem";
import { MenuTrigger, type MenuNode } from "./NestedMenu";
import type { SidePanelKind } from "./SidePanel";

interface CodeSplitSessionPaneProps {
  session: ChatSession;
  folder?: CodeFolderGroup;
  codeFolders: CodeFolderGroup[];
  focused: boolean;
  expanded: boolean;
  hidden: boolean;
  hiddenCount: number;
  activityOpen: boolean;
  menuItems: MenuNode[];
  maxProseWidth: string;
  savedEnvironment: boolean;
  onFocus: () => void;
  onClose: () => void;
  onToggleExpand: () => void;
  onToggleActivity: () => void;
  onOpenSidePanel: (kind?: SidePanelKind) => void;
  onOpenMemorySettings: () => void;
  onUpdateSession: (patch: Partial<ChatSession>) => void;
  onNotice: (message: string) => void;
  onNavigatePlugins: () => void;
  onNewSession: () => void;
  onSend: (content: string, attachments: AttachmentItem[]) => void;
  onStop: () => void;
  onSelectFolder: (folderId: string) => void;
  onEnvironmentChange: (environment: "Local" | "Cloud") => void;
  onSaveEnvironment: () => void;
  onSwitchBranch: (parentKey: string, direction: -1 | 1) => void;
  onEditSave: (messageId: string, nextContent: string) => void;
  onRetry: (messageId: string) => void;
  onCopyText: (text: string) => void;
  onFork: () => void;
}

export function CodeSplitSessionPane({
  session,
  folder,
  codeFolders,
  focused,
  expanded,
  hidden,
  hiddenCount,
  activityOpen,
  menuItems,
  maxProseWidth,
  savedEnvironment,
  onFocus,
  onClose,
  onToggleExpand,
  onToggleActivity,
  onOpenSidePanel,
  onOpenMemorySettings,
  onUpdateSession,
  onNotice,
  onNavigatePlugins,
  onNewSession,
  onSend,
  onStop,
  onSelectFolder,
  onEnvironmentChange,
  onSaveEnvironment,
  onSwitchBranch,
  onEditSave,
  onRetry,
  onCopyText,
  onFork,
}: CodeSplitSessionPaneProps) {
  const [composerText, setComposerText] = useState("");
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [model, setModel] = useState<ModelOption>("Default model");
  const [permissionMode, setPermissionMode] = useState<PermissionMode>("Accept edits");
  const [autoMode, setAutoMode] = useState(false);
  const paneRef = useRef<HTMLElement | null>(null);
  const [paneWidth, setPaneWidth] = useState(0);

  useEffect(() => {
    const el = paneRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setPaneWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const thread = useMemo(() => getActiveThread(session), [session]);
  const isStreaming = Object.values(session.nodes).some((node) => node.isStreaming);
  const activityFloating = paneWidth < 760;

  const addAttachment = (kind: "file" | "screenshot" | "project") => {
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
    setAttachments((prev) => [...prev, sample]);
  };

  const send = () => {
    const trimmed = composerText.trim();
    if (!trimmed && attachments.length === 0) return;
    onSend(trimmed || "Attached files for review.", attachments);
    setComposerText("");
    setAttachments([]);
  };

  const activityPanel = (
    <ActivityPanel
      mode="code"
      session={session}
      folder={folder}
      savedEnvironment={savedEnvironment}
      onSaveEnvironment={onSaveEnvironment}
      onOpenMemorySettings={onOpenMemorySettings}
      onNotice={onNotice}
      onOpenSidePanel={onOpenSidePanel}
      onUpdateSession={onUpdateSession}
      floating={activityFloating}
      onDismiss={onToggleActivity}
    />
  );

  return (
    <section
      ref={paneRef}
      className="cds-session-split-pane"
      data-split-session-pane="true"
      data-focused={focused ? "true" : "false"}
      data-expanded={expanded ? "true" : "false"}
      hidden={hidden}
      aria-label={`Split view: ${session.title}`}
      onMouseDown={() => {
        if (!focused) onFocus();
      }}
    >
      <header className="cds-chat-header cds-session-split-header border-b border-border-token">
        <div className="cds-chat-header-left">
          <div className="cds-session-split-title-cluster" data-split-title-cluster>
            <h2 className="cds-chat-header-title m-0">{session.title}</h2>
            <MenuTrigger
              label={`More options for ${session.title}`}
              items={menuItems}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                  aria-label={`More options for ${session.title}`}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="dots-three" size={14} />
                </button>
              )}
            />
            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
              aria-label="Close split view"
              title="Close split view"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
            >
              <Icon name="x" size={14} />
            </button>
          </div>
        </div>

        <div className="cds-session-split-tools" role="toolbar" aria-label="Session tools">
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Activity panel"
            aria-pressed={activityOpen}
            aria-expanded={activityOpen}
            title="Activity panel"
            onClick={onToggleActivity}
          >
            <Icon name="list-bullets" size={15} />
          </button>
          {expanded ? (
            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--sm cds-session-split-expand"
              title="Show all split views"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onToggleExpand}
            >
              <Icon name="squares-four" size={15} />
              <span>Show {hiddenCount} hidden</span>
            </button>
          ) : (
            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
              aria-label="Expand split view"
              title="Expand split view"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onToggleExpand}
            >
              <Icon name="rectangle" size={15} />
            </button>
          )}
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Side panel"
            title="Side panel"
            onClick={() => onOpenSidePanel()}
          >
            <Icon name="sidebar-simple" size={15} className="-scale-x-100" />
          </button>
        </div>
      </header>

      <div className="cds-session-split-body">
        <div className="cds-session-split-conversation">
          <div className="cds-chat-stream flex-1 min-h-0 overflow-y-auto px-6 py-6">
            <div className="mx-auto flex flex-col gap-5 pb-16" style={{ maxWidth: maxProseWidth }}>
              {folder && (
                <div className="flex items-center gap-2 text-[12.5px] text-ink-muted pb-2">
                  <span>Started in {folder.name}</span>
                  <span>·</span>
                  <button
                    type="button"
                    className="bg-transparent border-0 p-0 text-[12.5px] text-ink-secondary underline cursor-pointer"
                    onClick={onSaveEnvironment}
                  >
                    {savedEnvironment ? "Saved as environment" : "Save as environment"}
                  </button>
                </div>
              )}

              {thread.map((msg) => {
                const parentKey = msg.parentId ?? "__root__";
                const siblings = session.childrenByParent[parentKey] ?? [msg.id];
                const siblingIndex = Math.max(0, siblings.indexOf(msg.id));
                return (
                  <MessageItem
                    key={msg.id}
                    message={msg}
                    siblingCount={siblings.length}
                    siblingIndex={siblingIndex}
                    onSwitchBranch={(dir) => onSwitchBranch(parentKey, dir)}
                    onEditSave={onEditSave}
                    onRetry={onRetry}
                    onSpinOff={() => onNotice("Spinning off is not part of split view in this prototype")}
                    onCopyText={onCopyText}
                    codeActions={{
                      onFork,
                      onRewind: () => onNotice("Rewinding is not part of this prototype"),
                      onSideChat: () => onNotice("Side chat is not part of split view in this prototype"),
                    }}
                  />
                );
              })}
            </div>
          </div>

          <div className="cds-session-split-composer shrink-0 px-6 pt-2 pb-4 bg-surface-1">
            <div className="mx-auto" style={{ maxWidth: maxProseWidth }}>
              <Composer
                variant="code"
                onNotice={onNotice}
                onNavigatePlugins={onNavigatePlugins}
                onNewSession={onNewSession}
                value={composerText}
                onChange={setComposerText}
                onSend={send}
                onStop={onStop}
                isStreaming={isStreaming}
                model={model}
                onModelChange={setModel}
                attachments={attachments}
                onAddAttachment={addAttachment}
                onRemoveAttachment={(id) => setAttachments((prev) => prev.filter((a) => a.id !== id))}
                activeFolder={folder}
                codeFolders={codeFolders}
                onSelectFolder={onSelectFolder}
                environment={session.environment ?? "Local"}
                onEnvironmentChange={onEnvironmentChange}
                branch={session.branch ?? folder?.branch ?? "main"}
                permissionMode={permissionMode}
                onPermissionModeChange={setPermissionMode}
                autoMode={autoMode}
                onAutoModeChange={setAutoMode}
              />
            </div>
          </div>
        </div>

        {activityOpen && !activityFloating && activityPanel}
      </div>

      {activityOpen && activityFloating && activityPanel}
    </section>
  );
}
