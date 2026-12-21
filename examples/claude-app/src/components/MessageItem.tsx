import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ArtifactItem, AttachmentItem, MessageNode } from "../types";
import { RUNTIME_GUARDS, shouldBlockImeEnter } from "../utils/guards";
import { AttachmentTile } from "./AttachmentTile";
import { Icon, SparkIcon } from "./Icons";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface MessageItemProps {
  message: MessageNode;
  branchIndex: number;
  branchCount: number;
  artifact?: ArtifactItem;
  onSwitchBranch: (delta: -1 | 1) => void;
  onEditSave: (messageId: string, nextContent: string) => void;
  onRetry: (messageId: string) => void;
  onCopy: (text: string) => void;
  onFeedback: (messageId: string, kind: "up" | "down") => void;
  onOpenArtifact: (artifactId: string) => void;
  onPreviewAttachment?: (item: AttachmentItem) => void;
}

export function MessageItem({
  message,
  branchIndex,
  branchCount,
  artifact,
  onSwitchBranch,
  onEditSave,
  onRetry,
  onCopy,
  onFeedback,
  onOpenArtifact,
  onPreviewAttachment,
}: MessageItemProps) {
  if (message.role === "user") {
    return (
      <UserMessageBubble
        message={message}
        branchIndex={branchIndex}
        branchCount={branchCount}
        onSwitchBranch={onSwitchBranch}
        onEditSave={onEditSave}
        onRetry={onRetry}
        onCopy={onCopy}
        onPreviewAttachment={onPreviewAttachment}
      />
    );
  }

  return (
    <AssistantMessageBlock
      message={message}
      artifact={artifact}
      onRetry={onRetry}
      onCopy={onCopy}
      onFeedback={onFeedback}
      onOpenArtifact={onOpenArtifact}
    />
  );
}

interface UserMessageBubbleProps {
  message: MessageNode;
  branchIndex: number;
  branchCount: number;
  onSwitchBranch: (delta: -1 | 1) => void;
  onEditSave: (messageId: string, nextContent: string) => void;
  onRetry: (messageId: string) => void;
  onCopy: (text: string) => void;
  onPreviewAttachment?: (item: AttachmentItem) => void;
}

function UserMessageBubble({
  message,
  branchIndex,
  branchCount,
  onSwitchBranch,
  onEditSave,
  onRetry,
  onCopy,
  onPreviewAttachment,
}: UserMessageBubbleProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const contentRef = useRef<HTMLDivElement | null>(null);
  const editInputRef = useRef<HTMLTextAreaElement | null>(null);
  const editBtnRef = useRef<HTMLButtonElement | null>(null);
  const imeEndRef = useRef(-1000);
  const copyTimerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el || editing) return;
    setIsOverflowing(el.scrollHeight > RUNTIME_GUARDS.userBlockCollapseThresholdPx + 8);
  }, [message.content, editing]);

  useEffect(() => {
    if (!editing) return;
    const raf = requestAnimationFrame(() => {
      const input = editInputRef.current;
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [editing]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleSave = () => {
    const trimmed = draft.trim();
    setEditing(false);
    if (trimmed && trimmed !== message.content) {
      onEditSave(message.id, trimmed);
    }
    requestAnimationFrame(() => editBtnRef.current?.focus());
  };

  const handleCancel = () => {
    setEditing(false);
    setDraft(message.content);
    requestAnimationFrame(() => editBtnRef.current?.focus());
  };

  const handleCopy = () => {
    onCopy(message.content);
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), RUNTIME_GUARDS.copyCheckDecayMs);
  };

  const isCollapsed = isOverflowing && !expanded;

  return (
    <div className="cds-user-block-wrap">
      {message.attachments && message.attachments.length > 0 && (
        <div className="flex flex-wrap justify-end gap-2 mb-1">
          {message.attachments.map((att) => (
            <AttachmentTile key={att.id} item={att} onPreview={onPreviewAttachment} />
          ))}
        </div>
      )}

      <div className="cds-user-block" data-editing={editing ? "true" : undefined}>
        {editing ? (
          <div className="cds-user-edit">
            <textarea
              ref={editInputRef}
              className="cds-user-edit-input"
              aria-label="Edit message"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onCompositionEnd={(e) => {
                imeEndRef.current = e.timeStamp;
              }}
              onKeyDown={(e) => {
                if (shouldBlockImeEnter(e, imeEndRef)) return;
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSave();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  handleCancel();
                }
              }}
            />
            <div className="cds-user-edit-actions">
              <button
                type="button"
                className="cds-btn cds-btn--sm cds-btn--ghost"
                onClick={handleCancel}
              >
                Cancel
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--sm cds-btn--strong cds-btn-squish"
                onClick={handleSave}
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="min-w-0 flex-1 flex flex-col">
            <div
              ref={contentRef}
              className="cds-user-block-content whitespace-pre-wrap"
              data-collapsed={isCollapsed ? "true" : "false"}
            >
              {message.content}
            </div>
            {isOverflowing && (
              <button
                type="button"
                className="cds-user-collapse-toggle"
                aria-expanded={expanded}
                onClick={() => setExpanded((prev) => !prev)}
              >
                {expanded ? "Show less" : "Show more"}
              </button>
            )}
          </div>
        )}
      </div>

      <div
        className="cds-message-actions"
        data-visible={branchCount > 1 ? "true" : undefined}
      >
        {branchCount > 1 && (
          <span className="cds-branch-nav" role="group" aria-label="Message versions">
            <button
              type="button"
              className="cds-btn cds-btn--xxs cds-btn--ghost"
              aria-label="Previous version"
              disabled={branchIndex <= 0}
              onClick={() => onSwitchBranch(-1)}
            >
              <Icon name="caret-left" size={12} />
            </button>
            <span className="cds-branch-count" aria-live="polite">
              {branchIndex + 1} / {branchCount}
            </span>
            <button
              type="button"
              className="cds-btn cds-btn--xxs cds-btn--ghost"
              aria-label="Next version"
              disabled={branchIndex >= branchCount - 1}
              onClick={() => onSwitchBranch(1)}
            >
              <Icon name="caret-right" size={12} />
            </button>
          </span>
        )}
        <span className="cds-message-time">{message.timestamp}</span>
        <button
          type="button"
          className="cds-btn cds-btn--xs cds-btn--ghost"
          aria-label="Retry"
          onClick={() => onRetry(message.id)}
        >
          <Icon name="arrow-clockwise" size={14} />
        </button>
        <button
          ref={editBtnRef}
          type="button"
          className="cds-btn cds-btn--xs cds-btn--ghost"
          aria-label="Edit"
          onClick={() => {
            setDraft(message.content);
            setEditing(true);
          }}
        >
          <Icon name="pencil-simple" size={14} />
        </button>
        <button
          type="button"
          className="cds-btn cds-btn--xs cds-btn--ghost"
          aria-label={copied ? "Copied" : "Copy"}
          onClick={handleCopy}
        >
          <Icon name={copied ? "check" : "copy"} size={14} />
        </button>
      </div>

      {message.error && (
        <div className="cds-message-error" role="alert">
          <Icon name="warning" size={14} />
          <span>{message.error}</span>
          <button
            type="button"
            className="cds-btn cds-btn--xxs cds-btn--ghost"
            onClick={() => onRetry(message.id)}
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
}

interface AssistantMessageBlockProps {
  message: MessageNode;
  artifact?: ArtifactItem;
  onRetry: (messageId: string) => void;
  onCopy: (text: string) => void;
  onFeedback: (messageId: string, kind: "up" | "down") => void;
  onOpenArtifact: (artifactId: string) => void;
}

function AssistantMessageBlock({
  message,
  artifact,
  onRetry,
  onCopy,
  onFeedback,
  onOpenArtifact,
}: AssistantMessageBlockProps) {
  const [thinkingOpen, setThinkingOpen] = useState(Boolean(message.isThinkingStreaming));
  const [highlightedSource, setHighlightedSource] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const sourceRefs = useRef<Record<number, HTMLAnchorElement | null>>({});
  const copyTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  // Lock open while thinking is actively streaming; allow user toggle after
  useEffect(() => {
    if (message.isThinkingStreaming) {
      setThinkingOpen(true);
    }
  }, [message.isThinkingStreaming]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const handleCitationClick = (sourceId: number) => {
    const target = sourceRefs.current[sourceId];
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "nearest" });
      target.focus();
    }
    setHighlightedSource(sourceId);
    if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = window.setTimeout(() => setHighlightedSource(null), 2200);
  };

  const handleCopy = () => {
    onCopy(message.content);
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), RUNTIME_GUARDS.copyCheckDecayMs);
  };

  return (
    <div className="cds-assistant-block">
      {message.thinking && (
        <div
          className="cds-thinking cds-assistant-zero-inset"
          data-open={thinkingOpen ? "true" : "false"}
        >
          <button
            type="button"
            className="cds-thinking-head"
            aria-expanded={thinkingOpen}
            onClick={() => {
              if (!message.isThinkingStreaming) {
                setThinkingOpen((prev) => !prev);
              }
            }}
          >
            <span className="inline-flex items-center gap-2">
              {message.isThinkingStreaming ? (
                <>
                  <span className="timeline-quiet-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span>
                    Thinking…{" "}
                    <span className="cds-tabular-nums">
                      {(message.thinkingSeconds ?? 0).toFixed(1)}s
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <Icon name="sparkle" size={14} />
                  <span>
                    Thought for{" "}
                    <span className="cds-tabular-nums">
                      {(message.thinkingSeconds ?? 1.8).toFixed(1)}s
                    </span>
                  </span>
                </>
              )}
            </span>
            <span className="cds-thinking-chevron">
              <Icon name="caret-down" size={13} />
            </span>
          </button>
          <div className="cds-thinking__grid">
            <div className="cds-thinking__inner">
              <div className="cds-thinking-content whitespace-pre-wrap">{message.thinking}</div>
            </div>
          </div>
        </div>
      )}

      {(message.content || message.isStreaming) && (
        <MarkdownRenderer
          content={message.content}
          citations={message.citations}
          onCitationClick={handleCitationClick}
          streaming={Boolean(message.isStreaming && !message.isThinkingStreaming)}
        />
      )}

      {artifact && !message.isStreaming && (
        <div
          className="cds-artifact-inline-card cds-assistant-zero-inset"
          role="button"
          tabIndex={0}
          onClick={() => onOpenArtifact(artifact.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpenArtifact(artifact.id);
            }
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="cds-artifact-badge">
              <Icon name="code" size={17} />
            </div>
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold truncate">{artifact.title}</div>
              <div className="text-[12px] text-ink-muted truncate">{artifact.subtitle}</div>
            </div>
          </div>
          <span className="cds-btn cds-btn--xs cds-btn--secondary">Open preview</span>
        </div>
      )}

      {message.citations && message.citations.length > 0 && !message.isStreaming && (
        <div className="cds-sources cds-assistant-zero-inset" aria-label="Sources">
          <p className="cds-sources-title">Sources</p>
          {message.citations.map((src) => (
            <a
              key={src.id}
              ref={(el) => {
                sourceRefs.current[src.id] = el;
              }}
              className="cds-source-row"
              href={src.url}
              data-highlight={highlightedSource === src.id ? "true" : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleCitationClick(src.id);
              }}
            >
              <span className="cds-source-index">{src.id}</span>
              <span className="cds-source-title">{src.title}</span>
              <span className="cds-source-domain">{src.domain}</span>
            </a>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <SparkIcon size={18} generating={Boolean(message.isStreaming)} />
        {!message.isStreaming && (
          <>
            <div className="cds-message-actions" data-visible="true">
              <button
                type="button"
                className="cds-btn cds-btn--xs cds-btn--ghost"
                aria-label={copied ? "Copied response" : "Copy response"}
                onClick={handleCopy}
              >
                <Icon name={copied ? "check" : "copy"} size={14} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--xs cds-btn--ghost"
                aria-label="Retry response"
                onClick={() => onRetry(message.id)}
              >
                <Icon name="arrow-clockwise" size={14} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--xs cds-btn--ghost"
                aria-label="Good response"
                aria-pressed={message.feedback === "up"}
                onClick={() => onFeedback(message.id, "up")}
              >
                <Icon name="thumbs-up" size={14} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--xs cds-btn--ghost"
                aria-label="Bad response"
                aria-pressed={message.feedback === "down"}
                onClick={() => onFeedback(message.id, "down")}
              >
                <Icon name="thumbs-down" size={14} />
              </button>
            </div>
            <span className="cds-message-time">{message.timestamp}</span>
          </>
        )}
      </div>
    </div>
  );
}
