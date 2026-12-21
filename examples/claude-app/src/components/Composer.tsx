import { useEffect, useRef, useState } from "react";
import type {
  AttachmentItem,
  CodeFolderGroup,
  ModelOption,
  PermissionMode,
  ProjectItem,
} from "../types";
import { shouldBlockImeEnter } from "../utils/guards";
import { AttachmentTile } from "./AttachmentTile";
import { Icon } from "./Icons";
import { PopoverMenu } from "./PopoverMenu";

interface ComposerProps {
  variant: "welcome" | "chat" | "code";
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isStreaming: boolean;
  model: ModelOption;
  onModelChange: (model: ModelOption) => void;
  attachments: AttachmentItem[];
  onAddAttachment: (kind: "file" | "screenshot" | "project") => void;
  onRemoveAttachment: (id: string) => void;
  projects?: ProjectItem[];
  selectedProjectId?: string;
  onSelectProject?: (projectId: string | undefined) => void;
  // Code mode props
  activeFolder?: CodeFolderGroup;
  codeFolders?: CodeFolderGroup[];
  onSelectFolder?: (folderId: string) => void;
  environment?: "Local" | "Cloud";
  onEnvironmentChange?: (env: "Local" | "Cloud") => void;
  branch?: string;
  permissionMode?: PermissionMode;
  onPermissionModeChange?: (mode: PermissionMode) => void;
  autoMode?: boolean;
  onAutoModeChange?: (next: boolean) => void;
  contextPercent?: number;
  contextLabel?: string;
  costLabel?: string;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const MODELS: ModelOption[] = [
  "Default model",
  "Claude Sonnet 4",
  "Claude Opus 4",
  "Claude Haiku 4",
];

export function Composer({
  variant,
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  model,
  onModelChange,
  attachments,
  onAddAttachment,
  onRemoveAttachment,
  projects = [],
  selectedProjectId,
  onSelectProject,
  activeFolder,
  codeFolders = [],
  onSelectFolder,
  environment = "Local",
  onEnvironmentChange,
  branch = "main",
  permissionMode = "Accept edits",
  onPermissionModeChange,
  autoMode = false,
  onAutoModeChange,
  contextPercent = 4,
  contextLabel = "11.2K / 272K (4%)",
  costLabel = "$0.17",
  textareaRef: externalRef,
}: ComposerProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = externalRef ?? internalRef;
  const lastCompositionEndRef = useRef<number>(-1000);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 384)}px`;
  }, [value, textareaRef, variant]);

  const canSend = value.trim().length > 0 || attachments.length > 0;

  const placeholder =
    variant === "welcome"
      ? "How can I help you today?"
      : variant === "code"
      ? "Type / for commands"
      : "Reply";

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (shouldBlockImeEnter(e, lastCompositionEndRef)) {
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isStreaming) return;
      if (canSend) onSend();
    }
  };

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  return (
    <div className="w-full flex flex-col gap-2">
      {/* Code mode top session status strip */}
      {variant === "code" && (
        <div
          className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border border-border-token bg-surface-0 text-[12px] text-ink-secondary"
          aria-label="Session status"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface-2 border border-border-token text-ink-primary font-medium truncate">
              <Icon name="code" size={12} />
              <span className="truncate">{activeFolder?.name ?? "workspace"}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-ink-secondary shrink-0">
              <Icon name="link" size={12} />
              <span>{branch}</span>
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0 tabular-nums">
            <span className="inline-flex items-center gap-1.5" title={contextLabel}>
              <span
                className="inline-block w-3 h-3 rounded-full border-2 border-border-token"
                style={{
                  background: `conic-gradient(var(--cds-clay) ${contextPercent * 3.6}deg, transparent 0deg)`,
                }}
                aria-hidden="true"
              />
              <span className="text-ink-muted">Context</span>
              <span className="text-ink-primary font-medium">{contextPercent}%</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="text-ink-muted">Cost</span>
              <span className="text-ink-primary font-medium">{costLabel}</span>
            </span>
          </div>
        </div>
      )}

      {/* Main 20px classic composer */}
      <div
        className="cds-composer"
        style={variant === "welcome" ? undefined : { padding: 0 }}
        data-dragover={isDragOver ? "true" : undefined}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          onAddAttachment("file");
        }}
      >
        {attachments.length > 0 && (
          <div className="cds-attachments-row">
            {attachments.map((item) => (
              <AttachmentTile key={item.id} item={item} onRemove={onRemoveAttachment} />
            ))}
          </div>
        )}

        {variant === "welcome" ? (
          <>
            <textarea
              ref={textareaRef}
              className="cds-composer-textarea"
              aria-label="Write your prompt to Claude"
              placeholder={placeholder}
              rows={2}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onCompositionEnd={(e) => {
                lastCompositionEndRef.current = e.timeStamp;
              }}
              onKeyDown={handleKeyDown}
            />
            <div className="cds-composer-toolbar">
              <div className="cds-composer-group">
                <PopoverMenu<"file" | "screenshot" | "project">
                  menuLabel="Add files, connectors, and more"
                  mode="action"
                  options={[
                    { value: "file", label: "Upload a file", icon: "paperclip" },
                    { value: "screenshot", label: "Take a screenshot", icon: "image" },
                    { value: "project", label: "Add from project", icon: "squares-four" },
                  ]}
                  onSelect={(action) => onAddAttachment(action)}
                  renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                    <button
                      ref={triggerRef}
                      type="button"
                      className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                      aria-label="Add files, connectors, and more"
                      title="Add files, connectors, and more"
                      onClick={toggle}
                      {...ariaProps}
                    >
                      <Icon name="plus" size={16} />
                    </button>
                  )}
                />
              </div>

              <div className="cds-composer-group">
                {isStreaming ? (
                  <button
                    type="button"
                    className="cds-btn cds-btn--brand cds-btn--sm cds-btn--icon"
                    aria-label="Stop response"
                    onClick={onStop}
                  >
                    <Icon name="stop-fill" size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cds-btn cds-btn--brand cds-btn--sm cds-btn--icon"
                    aria-label="Send message"
                    disabled={!canSend}
                    onClick={onSend}
                  >
                    <Icon name="arrow-up" size={16} />
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          /* Compact single-row reply / Code command input inside 20px composer */
          <div className="flex items-end gap-2 px-2 py-[5px]">
            <PopoverMenu<"file" | "screenshot" | "project">
              menuLabel="Add files, connectors, and more"
              mode="action"
              options={[
                { value: "file", label: "Upload a file", icon: "paperclip" },
                { value: "screenshot", label: "Take a screenshot", icon: "image" },
                { value: "project", label: "Add from project", icon: "squares-four" },
              ]}
              onSelect={(action) => onAddAttachment(action)}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon shrink-0"
                  aria-label="Add files, connectors, and more"
                  title="Add files, connectors, and more"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="plus" size={16} />
                </button>
              )}
            />

            <textarea
              ref={textareaRef}
              className="cds-composer-textarea flex-1 min-w-0"
              style={{ minHeight: 30, padding: "4px 2px", lineHeight: "22px" }}
              aria-label={variant === "code" ? "Prompt" : "Write your prompt to Claude"}
              placeholder={placeholder}
              rows={1}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onCompositionEnd={(e) => {
                lastCompositionEndRef.current = e.timeStamp;
              }}
              onKeyDown={handleKeyDown}
            />

            {isStreaming ? (
              <button
                type="button"
                className="cds-btn cds-btn--brand cds-btn--sm cds-btn--icon shrink-0"
                aria-label="Stop response"
                onClick={onStop}
              >
                <Icon name="stop-fill" size={14} />
              </button>
            ) : (
              <button
                type="button"
                className="cds-btn cds-btn--brand cds-btn--sm cds-btn--icon shrink-0"
                aria-label="Send message"
                disabled={!canSend}
                onClick={onSend}
              >
                <Icon name="arrow-up" size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Bottom outside metadata bar — strictly matching local Claude 19.39161.4 */}
      {variant === "welcome" && (
        <div className="flex items-center justify-between px-1.5 text-[12.5px] text-ink-secondary">
          <PopoverMenu<string>
            menuLabel="Project or folder"
            selectedValue={selectedProjectId ?? "__none__"}
            options={[
              { value: "__none__", label: "No project selected" },
              ...projects.map((p) => ({
                value: p.id,
                label: p.name,
                description: p.folderPath,
                icon: "squares-four" as const,
              })),
            ]}
            onSelect={(val) =>
              onSelectProject?.(val === "__none__" ? undefined : val)
            }
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs text-ink-primary"
                onClick={toggle}
                {...ariaProps}
              >
                <span>{selectedProject ? selectedProject.name : "Project or folder"}</span>
                <Icon name="caret-down" size={12} className="text-ink-muted" />
              </button>
            )}
          />

          <PopoverMenu<ModelOption>
            menuLabel="Select model"
            alignRight
            selectedValue={model}
            options={MODELS.map((m) => ({ value: m, label: m }))}
            onSelect={onModelChange}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs text-ink-muted"
                onClick={toggle}
                {...ariaProps}
              >
                <span>{model}</span>
                <Icon name="caret-down" size={11} />
              </button>
            )}
          />
        </div>
      )}

      {variant === "chat" && (
        <div className="flex items-center justify-between px-1.5 text-[12px] text-ink-muted">
          <span>Claude is AI and can make mistakes.</span>
          <PopoverMenu<ModelOption>
            menuLabel="Select model"
            alignRight
            selectedValue={model}
            options={MODELS.map((m) => ({ value: m, label: m }))}
            onSelect={onModelChange}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs text-ink-muted"
                onClick={toggle}
                {...ariaProps}
              >
                <span>{model}</span>
                <Icon name="caret-down" size={11} />
              </button>
            )}
          />
        </div>
      )}

      {variant === "code" && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-ink-secondary">
          <div className="flex items-center gap-1.5 min-w-0">
            <PopoverMenu<string>
              menuLabel="Folder"
              selectedValue={activeFolder?.id ?? ""}
              options={codeFolders.map((f) => ({
                value: f.id,
                label: f.name,
                description: f.path,
              }))}
              onSelect={(id) => onSelectFolder?.(id)}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="book-open" size={13} />
                  <span>{activeFolder?.name ?? "workspace"}</span>
                </button>
              )}
            />

            <PopoverMenu<"Local" | "Cloud">
              menuLabel="Environment"
              selectedValue={environment}
              options={[
                { value: "Local", label: "Local", description: "Run directly on this computer" },
                { value: "Cloud", label: "Cloud", description: "Remote sandbox environment" },
              ]}
              onSelect={(v) => onEnvironmentChange?.(v)}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="cube" size={13} />
                  <span>{environment}</span>
                </button>
              )}
            />

            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-ink-secondary font-mono text-[11.5px]">
              <Icon name="link" size={12} />
              <span>{branch}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <PopoverMenu<ModelOption>
              menuLabel="Select model"
              alignRight
              selectedValue={model}
              options={MODELS.map((m) => ({ value: m, label: m }))}
              onSelect={onModelChange}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs text-ink-muted"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <span>{model}</span>
                </button>
              )}
            />

            <PopoverMenu<PermissionMode>
              menuLabel="Permission mode"
              alignRight
              selectedValue={permissionMode}
              options={[
                { value: "Accept edits", label: "Accept edits" },
                { value: "Ask before edits", label: "Ask before edits" },
                { value: "Plan mode", label: "Plan mode" },
              ]}
              onSelect={(v) => onPermissionModeChange?.(v)}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--secondary cds-btn--xs"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <span>{permissionMode}</span>
                  <Icon name="caret-down" size={11} />
                </button>
              )}
            />

            <button
              type="button"
              role="switch"
              aria-checked={autoMode}
              aria-label="Switch to Auto"
              title={autoMode ? "Auto mode enabled" : "Switch to Auto"}
              className={`cds-btn cds-btn--xs ${
                autoMode ? "cds-btn--strong" : "cds-btn--ghost"
              }`}
              onClick={() => onAutoModeChange?.(!autoMode)}
            >
              <span>Auto</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
