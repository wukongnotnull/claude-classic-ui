import { useRef, useState } from "react";
import type { AttachmentItem, ModelOption, StyleOption } from "../types";
import { shouldBlockImeEnter } from "../utils/guards";
import { AttachmentTile } from "./AttachmentTile";
import { Icon } from "./Icons";
import { PopoverMenu, type PopoverMenuOption } from "./PopoverMenu";

const MODEL_OPTIONS: PopoverMenuOption<ModelOption>[] = [
  {
    value: "Claude 3.7 Sonnet",
    label: "Claude 3.7 Sonnet",
    description: "Extended thinking & coding",
  },
  {
    value: "Claude 3.5 Sonnet",
    label: "Claude 3.5 Sonnet",
    description: "Balanced everyday tasks",
  },
  {
    value: "Claude 3.5 Haiku",
    label: "Claude 3.5 Haiku",
    description: "Fast & concise replies",
  },
];

const STYLE_OPTIONS: PopoverMenuOption<StyleOption>[] = [
  { value: "Normal", label: "Normal", description: "Default Claude voice" },
  { value: "Concise", label: "Concise", description: "Shorter, tighter responses" },
  { value: "Explanatory", label: "Explanatory", description: "Educational & thorough" },
  { value: "Formal", label: "Formal", description: "Polished & structured" },
];

type AttachAction = "upload" | "screenshot" | "project";

const ATTACH_OPTIONS: PopoverMenuOption<AttachAction>[] = [
  { value: "upload", label: "Upload a file", icon: "paperclip" },
  { value: "screenshot", label: "Take a screenshot", icon: "image" },
  { value: "project", label: "Add from project", icon: "book-open" },
];

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop?: () => void;
  isStreaming: boolean;
  extendedThinking: boolean;
  onToggleExtendedThinking: () => void;
  model: ModelOption;
  onSelectModel: (model: ModelOption) => void;
  styleOption: StyleOption;
  onSelectStyle: (style: StyleOption) => void;
  attachments: AttachmentItem[];
  onAddAttachment: (item: AttachmentItem) => void;
  onRemoveAttachment: (id: string) => void;
  onPreviewAttachment?: (item: AttachmentItem) => void;
  placeholder?: string;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

function guessKind(filename: string): AttachmentItem["kind"] {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".md")) return "md";
  if (lower.endsWith(".ts") || lower.endsWith(".tsx") || lower.endsWith(".js")) return "ts";
  if (lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".webp")) return "png";
  return "txt";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Composer({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  extendedThinking,
  onToggleExtendedThinking,
  model,
  onSelectModel,
  styleOption,
  onSelectStyle,
  attachments,
  onAddAttachment,
  onRemoveAttachment,
  onPreviewAttachment,
  placeholder = "How can Claude help you today?",
  textareaRef,
}: ComposerProps) {
  const [dropActive, setDropActive] = useState(false);
  const lastCompositionEndRef = useRef(-1000);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const canSend = (value.trim().length > 0 || attachments.length > 0) && !isStreaming;

  const handleAttachAction = (action: AttachAction) => {
    if (action === "upload") {
      fileInputRef.current?.click();
      return;
    }
    if (action === "screenshot") {
      onAddAttachment({
        id: `att-${Date.now()}`,
        name: `workspace_capture_warm_parchment_${Math.floor(Math.random() * 90 + 10)}.png`,
        kind: "png",
        sizeLabel: "312 KB",
        previewImage: true,
      });
      return;
    }
    onAddAttachment({
      id: `att-${Date.now()}`,
      name: "claude_classic_design_tokens_specification_v3.md",
      kind: "md",
      sizeLabel: "18.4 KB",
    });
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const kind = guessKind(file.name);
      onAddAttachment({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        kind,
        sizeLabel: formatBytes(file.size),
        previewImage: kind === "png",
      });
    });
  };

  return (
    <div
      className="cds-composer"
      data-drop-active={dropActive ? "true" : undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setDropActive(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setDropActive(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDropActive(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {attachments.length > 0 && (
        <div className="cds-composer-attachments">
          {attachments.map((att) => (
            <AttachmentTile
              key={att.id}
              item={att}
              onRemove={onRemoveAttachment}
              onPreview={onPreviewAttachment}
            />
          ))}
        </div>
      )}

      <textarea
        ref={textareaRef}
        className="cds-composer-textarea"
        rows={1}
        value={value}
        placeholder={placeholder}
        aria-label="Message Claude"
        onChange={(e) => onChange(e.target.value)}
        onCompositionEnd={(e) => {
          lastCompositionEndRef.current = e.timeStamp;
        }}
        onKeyDown={(e) => {
          if (shouldBlockImeEnter(e, lastCompositionEndRef)) return;
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (canSend) onSend();
          }
        }}
      />

      <div className="cds-composer-toolbar">
        <div className="cds-composer-group">
          <PopoverMenu
            menuLabel="Add attachment"
            mode="action"
            options={ATTACH_OPTIONS}
            onSelect={handleAttachAction}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--icon-sm cds-btn--ghost cds-btn-squish"
                aria-label="Add attachment"
                onClick={toggle}
                {...ariaProps}
              >
                <Icon name="plus" size={15} />
              </button>
            )}
          />

          <button
            type="button"
            className={
              extendedThinking
                ? "cds-thinking-pill active cds-btn-squish"
                : "cds-thinking-pill cds-btn-squish"
            }
            aria-pressed={extendedThinking}
            onClick={onToggleExtendedThinking}
          >
            {extendedThinking ? (
              <span className="status-dot" data-kind="clay" />
            ) : (
              <Icon name="sliders-horizontal" size={13} />
            )}
            <span>Extended thinking</span>
          </button>

          <PopoverMenu
            menuLabel="Choose style"
            mode="radio"
            options={STYLE_OPTIONS}
            selectedValue={styleOption}
            onSelect={onSelectStyle}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--sm cds-btn--ghost cds-btn-squish"
                onClick={toggle}
                {...ariaProps}
              >
                <span>Style: {styleOption}</span>
                <Icon name="caret-down" size={11} />
              </button>
            )}
          />
        </div>

        <div className="cds-composer-group">
          <PopoverMenu
            menuLabel="Choose model"
            mode="radio"
            options={MODEL_OPTIONS}
            selectedValue={model}
            onSelect={onSelectModel}
            alignRight
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button
                ref={triggerRef}
                type="button"
                className="cds-btn cds-btn--sm cds-btn--ghost cds-btn-squish text-[12px]"
                onClick={toggle}
                {...ariaProps}
              >
                <span>{model}</span>
                <Icon name="caret-down" size={11} />
              </button>
            )}
          />

          <button
            type="button"
            className="cds-send-btn cds-btn-squish"
            data-action={isStreaming ? "stop" : "send"}
            disabled={!isStreaming && !canSend}
            aria-label={isStreaming ? "Stop generating" : "Send message"}
            onClick={() => {
              if (isStreaming) {
                onStop?.();
              } else if (canSend) {
                onSend();
              }
            }}
          >
            {isStreaming ? <Icon name="stop-fill" size={13} /> : <Icon name="arrow-up" size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
