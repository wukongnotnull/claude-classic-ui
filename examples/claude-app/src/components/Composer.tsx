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
import { ContextPopover } from "./ContextPopover";
import { MenuTrigger, type MenuNode } from "./NestedMenu";
import { PopoverMenu } from "./PopoverMenu";
import { ToggleSwitch } from "./SettingsControls";
import { t } from "../i18n/translate";

interface ComposerProps {
  variant: "welcome" | "chat" | "code";
  /** Code mode only: the New page uses the tall composer and a shorter footer. */
  stage?: "new" | "session";
  onNotice?: (message: string) => void;
  onNavigatePlugins?: () => void;
  onRequestCreateProject?: () => void;
  onNewSession?: () => void;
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
  stage = "session",
  onNotice,
  onNavigatePlugins,
  onRequestCreateProject,
  onNewSession,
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
  textareaRef: externalRef,
}: ComposerProps) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = externalRef ?? internalRef;
  const lastCompositionEndRef = useRef<number>(-1000);
  const [isDragOver, setIsDragOver] = useState(false);
  const [worktree, setWorktree] = useState(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 384)}px`;
  }, [value, textareaRef, variant]);

  const canSend = value.trim().length > 0 || attachments.length > 0;

  const placeholder =
    variant === "welcome"
      ? t("How can I help you today?")
      : variant === "code"
      ? t("Type / for commands")
      : t("Reply");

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
  const tall = variant === "welcome" || (variant === "code" && stage === "new");
  const notInPrototype = (what: string) => () => onNotice?.(t("{feature} is not part of this prototype", { feature: t(what) }));
  const SEP: MenuNode = { type: "separator" };

  // "Add" menus as observed in local Claude 19.39161.4 for each composer.
  const addItems = (): MenuNode[] =>
    variant === "code"
      ? [
          { id: "files", label: "Add files or photos", icon: "paperclip", onSelect: () => onAddAttachment("file") },
          { id: "folder", label: "Add folder", icon: "folder", onSelect: () => onAddAttachment("project") },
          ...(stage === "new"
            ? [{ id: "issue", label: "Import GitHub issue", icon: "git-branch", onSelect: notInPrototype("Importing GitHub issues") } as MenuNode]
            : []),
          { id: "slash", label: "Slash commands", icon: "code", onSelect: () => onChange(value.startsWith("/") ? value : `/${value}`) },
          ...(stage === "session"
            ? [{ id: "connectors", label: "Connectors", icon: "plug", onSelect: onNavigatePlugins } as MenuNode]
            : []),
          { id: "plugins", label: "Plugins", icon: "plug", onSelect: onNavigatePlugins },
          {
            id: "permission",
            label: "Permission mode",
            icon: "shield",
            hint: autoMode ? "Auto" : permissionMode,
            children: (["Accept edits", "Ask before edits", "Plan mode"] as PermissionMode[]).map<MenuNode>((m) => ({
              id: m,
              label: m,
              checked: !autoMode && permissionMode === m,
              onSelect: () => {
                onAutoModeChange?.(false);
                onPermissionModeChange?.(m);
              },
            })),
          },
        ]
      : [
          { id: "upload", label: "Upload", icon: "arrow-up", onSelect: () => onAddAttachment("file") },
          { id: "files", label: "Add files", icon: "paperclip", onSelect: () => onAddAttachment("file") },
          { id: "folder", label: "Add folder", icon: "folder", onSelect: () => onAddAttachment("project") },
          SEP,
          { id: "plugins", label: "Plugins", icon: "plug", onSelect: onNavigatePlugins },
          ...(variant === "welcome"
            ? [SEP, { id: "memory", label: "Memory", icon: "globe", onSelect: notInPrototype("Memory") } as MenuNode]
            : []),
        ];

  const addButton = (
    <MenuTrigger
      label={t("Add files, connectors, and more")}
      items={addItems}
      placement={tall ? "bottom-start" : "top-start"}
      renderTrigger={({ toggle, triggerRef, ariaProps }) => (
        <button
          ref={triggerRef}
          type="button"
          className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon shrink-0"
          aria-label={variant === "code" ? t("Add") : t("Add files, connectors, and more")}
          title={variant === "code" ? t("Add") : t("Add files, connectors, and more")}
          onClick={toggle}
          {...ariaProps}
        >
          <Icon name="plus" size={16} />
        </button>
      )}
    />
  );

  const folderItems = (): MenuNode[] => [
    { id: "finder", label: "Show in Finder", onSelect: notInPrototype("Showing folders in Finder") },
    { id: "github", label: "Open repository on GitHub", onSelect: notInPrototype("Opening GitHub") },
    SEP,
    {
      id: "copy-path",
      label: "Copy path",
      onSelect: () => {
        navigator.clipboard?.writeText(activeFolder?.path ?? "").catch(() => {});
        onNotice?.(t("Path copied"));
      },
    },
    {
      id: "change",
      label: "Change folder…",
      children: codeFolders.map<MenuNode>((f) => ({
        id: f.id,
        label: f.name,
        hint: f.path,
        checked: f.id === activeFolder?.id,
        onSelect: () => onSelectFolder?.(f.id),
      })),
    },
    { id: "add-folder", label: "Add folder…", onSelect: notInPrototype("Adding folders") },
    SEP,
    { id: "terminal-pane", label: "Open in terminal pane", onSelect: notInPrototype("The terminal pane") },
  ];

  return (
    <div className="w-full flex flex-col gap-2">
      {/* Main 20px classic composer */}
      <div
        className="cds-composer"
        style={tall ? undefined : { padding: 0 }}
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

        {tall ? (
          <>
            <textarea
              ref={textareaRef}
              className="cds-composer-textarea"
              aria-label={variant === "code" ? t("Prompt") : t("Write your prompt to Claude")}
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
                {addButton}
              </div>

              <div className="cds-composer-group">
                {isStreaming ? (
                  <button
                    type="button"
                    className="cds-send-btn cds-btn-squish"
                    data-action="stop"
                    aria-label={t("Stop response")}
                    onClick={onStop}
                  >
                    <Icon name="stop-fill" size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="cds-send-btn cds-btn-squish"
                    aria-label={t("Send message")}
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
            {addButton}

            <textarea
              ref={textareaRef}
              className="cds-composer-textarea flex-1 min-w-0"
              style={{ minHeight: 30, padding: "4px 2px", lineHeight: "22px" }}
              aria-label={variant === "code" ? t("Prompt") : t("Write your prompt to Claude")}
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
                className="cds-btn cds-btn--primary cds-btn--sm cds-btn--icon cds-btn-squish shrink-0"
                aria-label={t("Stop response")}
                onClick={onStop}
              >
                <Icon name="stop-fill" size={14} />
              </button>
            ) : (
              <button
                type="button"
                className="cds-btn cds-btn--primary cds-btn--sm cds-btn--icon cds-btn-squish shrink-0"
                aria-label={t("Send message")}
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
          <MenuTrigger
            label={t("Project or folder")}
            searchPlaceholder="Search projects"
            placement="bottom-start"
            items={() => [
              { id: "filter", label: "Filter and sort", icon: "funnel-simple", onSelect: notInPrototype("Filtering this list") },
              SEP,
              ...(projects.some((p) => p.pinned) ? [{ type: "label", label: "Pinned" } as MenuNode] : []),
              ...[...projects]
                .sort((a, b) => Number(b.pinned) - Number(a.pinned))
                .map<MenuNode>((p) => ({
                  id: p.id,
                  label: p.name,
                  hint: p.folderPath,
                  checked: p.id === selectedProjectId,
                  onSelect: () => onSelectProject?.(p.id === selectedProjectId ? undefined : p.id),
                })),
              SEP,
              { id: "new-project", label: "New project", icon: "plus", onSelect: onRequestCreateProject },
              { id: "add-folder", label: "Add folder", icon: "folder", onSelect: notInPrototype("Adding folders") },
            ]}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--xs text-ink-primary"
                aria-label={t("Project or folder")}
                onClick={toggle}
                {...ariaProps}
              >
                <span>{selectedProject ? selectedProject.name : t("Project or folder")}</span>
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
                <span>{t(model)}</span>
                <Icon name="caret-down" size={11} />
              </button>
            )}
          />
        </div>
      )}

      {variant === "chat" && (
        <div className="flex items-center justify-between px-1.5 text-[12px] text-ink-muted">
          <span>{t("Claude is AI and can make mistakes.")}</span>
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
                <span>{t(model)}</span>
                <Icon name="caret-down" size={11} />
              </button>
            )}
          />
        </div>
      )}

      {variant === "code" && stage === "new" && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-ink-secondary">
          <div className="flex items-center gap-1.5 min-w-0">
            <MenuTrigger
              label={t("Environment: {name}", { name: activeFolder?.name ?? t("Start from scratch") })}
              placement="bottom-start"
              searchPlaceholder="Search"
              items={() => [
                { type: "label", label: "Recent" },
                { id: "scratch", label: "Start from scratch", onSelect: notInPrototype("Starting without a folder") },
                ...codeFolders.map<MenuNode>((f) => ({
                  id: f.id,
                  label: f.name,
                  checked: f.id === activeFolder?.id,
                  onSelect: () => onSelectFolder?.(f.id),
                })),
                SEP,
                {
                  id: "folders",
                  label: "Folders",
                  icon: "folder",
                  children: codeFolders.map<MenuNode>((f) => ({
                    id: `folder-${f.id}`,
                    label: f.name,
                    hint: f.path,
                    onSelect: () => onSelectFolder?.(f.id),
                  })),
                },
                {
                  id: "environments",
                  label: "Environments",
                  icon: "cube",
                  children: [{ id: "none", label: "No saved environments", disabled: true }],
                },
                { id: "open-folder", label: "Open a folder", icon: "plus", onSelect: notInPrototype("Opening folders") },
              ]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs"
                  aria-label={t("Environment: {name}", { name: activeFolder?.name ?? t("Start from scratch") })}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="cube" size={13} />
                  <span>{activeFolder?.name ?? t("Start from scratch")}</span>
                </button>
              )}
            />
            <MenuTrigger
              label={t("Runs on: {environment}", { environment: t(environment) })}
              placement="bottom-start"
              items={() => [
                { type: "label", label: "Runs on" },
                { id: "local", label: "Local", icon: "laptop", checked: environment === "Local", onSelect: () => onEnvironmentChange?.("Local") },
                {
                  id: "other",
                  label: "Other machines",
                  icon: "desktop",
                  children: [{ id: "none", label: "No other machines", disabled: true }],
                },
                SEP,
                { id: "branch", label: "Branch", icon: "git-branch", hint: branch, disabled: true },
                { id: "worktree", label: "Worktree", icon: "arrows-down-up", switchOn: worktree, onSelect: () => setWorktree((v) => !v) },
              ]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs"
                  aria-label={t("Runs on: {environment}", { environment: t(environment) })}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="laptop" size={13} />
                  <span>{t(environment)}</span>
                </button>
              )}
            />
          </div>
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
                  <span>{t(model)}</span>
                </button>
              )}
            />
        </div>
      )}

      {variant === "code" && stage === "session" && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[12px] text-ink-secondary">
          <div className="flex items-center gap-1.5 min-w-0">
            <MenuTrigger
              label={t("Folder: {name}", { name: activeFolder?.name ?? t("workspace") })}
              placement="top-start"
              items={folderItems}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs"
                  aria-label={t("Folder: {name}", { name: activeFolder?.name ?? t("workspace") })}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="folder" size={13} />
                  <span>{activeFolder?.name ?? t("workspace")}</span>
                </button>
              )}
            />
            <MenuTrigger
              label={t("Environment: {environment}", { environment: t(environment) })}
              placement="top-start"
              items={[{ id: "new", label: "New session", onSelect: onNewSession }]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs"
                  aria-label={t("Environment: {environment}", { environment: t(environment) })}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="laptop" size={13} />
                  <span>{t(environment)}</span>
                </button>
              )}
            />
            <MenuTrigger
              label={t("Branch: {branch}", { branch })}
              placement="top-start"
              items={[
                { id: "switch", label: "Switch branch", hint: "Asks Claude", onSelect: () => onChange(`Switch to branch `) },
                {
                  id: "copy",
                  label: "Copy branch name",
                  onSelect: () => {
                    navigator.clipboard?.writeText(branch).catch(() => {});
                    onNotice?.(t("Branch name copied"));
                  },
                },
              ]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs"
                  aria-label={t("Branch: {branch}", { branch })}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="git-branch" size={13} />
                  <span>{branch}</span>
                </button>
              )}
            />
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
                  <span>{t(model)}</span>
                </button>
              )}
            />
            <span className="px-2 py-0.5 rounded-md bg-surface-0 text-ink-primary whitespace-nowrap" aria-label={t("Permission mode: {mode}", { mode: t(permissionMode) })}>
              {t(permissionMode)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              {!autoMode && <Icon name="x" size={12} className="text-ink-muted" />}
              <ToggleSwitch
                checked={autoMode}
                label={t("Switch to Auto")}
                onChange={(next) => onAutoModeChange?.(next)}
              />
            </span>
            <ContextPopover />
          </div>
        </div>
      )}
    </div>
  );
}
