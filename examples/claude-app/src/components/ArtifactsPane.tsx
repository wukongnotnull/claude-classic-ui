import { useEffect, useRef, useState } from "react";
import type { ArtifactItem } from "../types";
import { RUNTIME_GUARDS } from "../utils/guards";
import { Icon } from "./Icons";
import { CodeBlock } from "./MarkdownRenderer";
import { PopoverMenu } from "./PopoverMenu";

interface ArtifactsPaneProps {
  artifact: ArtifactItem | null;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function ArtifactsPane({
  artifact,
  containerRef,
  onClose,
  onNotify,
}: ArtifactsPaneProps) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [version, setVersion] = useState<string>("");
  const [widthStyle, setWidthStyle] = useState<string>("50%");
  const [copied, setCopied] = useState(false);

  const dragStartXRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const paneRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const snapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (artifact) {
      const latest = artifact.versions[artifact.versions.length - 1];
      setVersion(latest?.version ?? "v1");
      setTab("preview");
    }
  }, [artifact]);

  useEffect(() => {
    return () => {
      document.documentElement.removeAttribute("data-pane-dragging");
      document.documentElement.removeAttribute("data-pane-snapping");
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
    };
  }, []);

  if (!artifact) return null;

  const activeVersion =
    artifact.versions.find((v) => v.version === version) ??
    artifact.versions[artifact.versions.length - 1];

  const snapToHalf = () => {
    document.documentElement.setAttribute("data-pane-snapping", "true");
    setWidthStyle("50%");
    if (snapTimerRef.current !== null) window.clearTimeout(snapTimerRef.current);
    snapTimerRef.current = window.setTimeout(() => {
      document.documentElement.removeAttribute("data-pane-snapping");
    }, 280);
    onNotify("Reset split pane to 50 / 50");
  };

  const adjustWidthBy = (deltaPx: number) => {
    const container = containerRef.current;
    const pane = paneRef.current;
    if (!container || !pane) return;
    const rect = container.getBoundingClientRect();
    const current = pane.getBoundingClientRect().width;
    const clamped = Math.max(
      RUNTIME_GUARDS.artifactMinWidthPx,
      Math.min(rect.width - RUNTIME_GUARDS.chatMinWidthPx, current + deltaPx)
    );
    setWidthStyle(`${Math.round(clamped)}px`);
  };

  const handleCopy = () => {
    void navigator.clipboard?.writeText(activeVersion.html)?.catch(() => {});
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), RUNTIME_GUARDS.copyCheckDecayMs);
  };

  const handleDownload = () => {
    const blob = new Blob([activeVersion.html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = artifact.filename;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded ${artifact.filename}`);
  };

  return (
    <>
      <div
        className="cds-split-resizer"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize Artifacts pane"
        tabIndex={0}
        title="Drag to resize (double-click or Enter to reset 50/50)"
        onPointerDown={(e) => {
          dragStartXRef.current = e.clientX;
          draggingRef.current = false;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (dragStartXRef.current === null || !containerRef.current) return;
          if (
            !draggingRef.current &&
            Math.abs(e.clientX - dragStartXRef.current) <= RUNTIME_GUARDS.pointerDragDeadzonePx
          ) {
            return;
          }
          if (!draggingRef.current) {
            draggingRef.current = true;
            document.documentElement.setAttribute("data-pane-dragging", "true");
          }
          const rect = containerRef.current.getBoundingClientRect();
          const rawRight = rect.right - e.clientX;
          if (rawRight < RUNTIME_GUARDS.artifactCollapseThresholdPx) {
            dragStartXRef.current = null;
            draggingRef.current = false;
            document.documentElement.removeAttribute("data-pane-dragging");
            onClose();
            onNotify("Artifacts pane auto-collapsed (<240px)");
            return;
          }
          const clamped = Math.max(
            RUNTIME_GUARDS.artifactMinWidthPx,
            Math.min(rect.width - RUNTIME_GUARDS.chatMinWidthPx, rawRight)
          );
          setWidthStyle(`${Math.round(clamped)}px`);
        }}
        onPointerUp={() => {
          dragStartXRef.current = null;
          draggingRef.current = false;
          document.documentElement.removeAttribute("data-pane-dragging");
        }}
        onPointerCancel={() => {
          dragStartXRef.current = null;
          draggingRef.current = false;
          document.documentElement.removeAttribute("data-pane-dragging");
        }}
        onDoubleClick={snapToHalf}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            adjustWidthBy(16);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            adjustWidthBy(-16);
          } else if (e.key === "Enter") {
            e.preventDefault();
            snapToHalf();
          }
        }}
      />

      <aside
        ref={paneRef}
        className="cds-artifact-pane"
        aria-label={`Artifact: ${artifact.title}`}
        style={{ width: widthStyle }}
      >
        <div className="cds-artifact-header cds-desktop-drag-strip">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="text-[13px] font-semibold truncate">{artifact.title}</span>
            {artifact.versions.length > 1 && (
              <div className="cds-no-drag shrink-0">
                <PopoverMenu
                  menuLabel="Artifact version"
                  mode="radio"
                  dropDown
                  selectedValue={activeVersion.version}
                  options={artifact.versions.map((v) => ({
                    value: v.version,
                    label: v.label,
                  }))}
                  onSelect={(nextVer) => setVersion(nextVer)}
                  renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                    <button
                      ref={triggerRef}
                      type="button"
                      className="cds-btn cds-btn--xs cds-btn--secondary cds-btn-squish font-mono text-ink-secondary shrink-0"
                      onClick={toggle}
                      {...ariaProps}
                    >
                      <span>{activeVersion.version}</span>
                      <Icon name="caret-down" size={10} />
                    </button>
                  )}
                />
              </div>
            )}
          </div>

          <div className="cds-no-drag flex items-center gap-1 shrink-0">
            <div className="cds-segmented" role="tablist" aria-label="Artifact view mode">
              <button
                type="button"
                role="tab"
                className={tab === "preview" ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-selected={tab === "preview"}
                onClick={() => setTab("preview")}
              >
                Preview
              </button>
              <button
                type="button"
                role="tab"
                className={tab === "code" ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-selected={tab === "code"}
                onClick={() => setTab("code")}
              >
                Code
              </button>
            </div>

            <button
              type="button"
              className="cds-btn cds-btn--xs cds-btn--ghost"
              onClick={handleCopy}
              style={copied ? { color: "var(--cds-success)" } : undefined}
            >
              {copied ? (
                <>
                  <Icon name="check" size={12} />
                  <span>Copied</span>
                </>
              ) : (
                "Copy"
              )}
            </button>

            <button
              type="button"
              className="cds-btn cds-btn--icon-sm cds-btn--ghost"
              aria-label="Download artifact"
              title="Download HTML"
              onClick={handleDownload}
            >
              <Icon name="download-simple" size={14} />
            </button>

            <button
              type="button"
              className="cds-btn cds-btn--icon-sm cds-btn--ghost"
              aria-label="Close Artifacts pane"
              onClick={onClose}
            >
              <Icon name="x" size={14} />
            </button>
          </div>
        </div>

        <div className="cds-artifact-body">
          {tab === "preview" ? (
            <iframe
              className="cds-artifact-frame"
              sandbox="allow-scripts"
              title={artifact.title}
              srcDoc={activeVersion.html}
            />
          ) : (
            <CodeBlock
              code={activeVersion.html}
              lang={`${artifact.language} · ${artifact.filename}`}
              zeroInset={false}
            />
          )}
        </div>
      </aside>
    </>
  );
}
