import { useMemo, useState } from "react";
import type {
  AttachmentItem,
  ChatSession,
  CodeFolderGroup,
  ModelOption,
  PermissionMode,
} from "../types";
import { getActiveThread } from "../data/mockData";
import { Composer } from "./Composer";
import { Icon } from "./Icons";
import { MessageItem } from "./MessageItem";

interface CodeSplitSessionPaneProps {
  session: ChatSession;
  folder?: CodeFolderGroup;
  codeFolders: CodeFolderGroup[];
  focused: boolean;
  maxProseWidth: string;
  savedEnvironment: boolean;
  onFocus: () => void;
  onClose: () => void;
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
  maxProseWidth,
  savedEnvironment,
  onFocus,
  onClose,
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

  const thread = useMemo(() => getActiveThread(session), [session]);
  const isStreaming = Object.values(session.nodes).some((node) => node.isStreaming);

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

  return (
    <section
      className="cds-session-split-pane"
      data-split-session-pane="true"
      data-focused={focused ? "true" : "false"}
      aria-label={`Split view: ${session.title}`}
      onMouseDown={() => {
        if (!focused) onFocus();
      }}
    >
      <header className="cds-chat-header border-b border-border-token">
        <div className="cds-chat-header-left">
          <h2 className="cds-chat-header-title m-0">{session.title}</h2>
        </div>
        <button
          type="button"
          className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
          aria-label="Close split view"
          title="Close split view"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
        >
          <Icon name="x" size={15} />
        </button>
      </header>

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
    </section>
  );
}
