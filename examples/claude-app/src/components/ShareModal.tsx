import { useEffect, useRef, useState } from "react";
import type { AttachmentItem } from "../types";
import { RUNTIME_GUARDS } from "../utils/guards";
import { Dialog } from "./Dialog";
import { Icon, SparkIcon } from "./Icons";

interface ShareModalProps {
  open: boolean;
  chatTitle: string;
  shareUrl: string;
  onClose: () => void;
}

export function ShareModal({ open, chatTitle, shareUrl, onClose }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(shareUrl)?.catch(() => {});
    setCopied(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), RUNTIME_GUARDS.copyCheckDecayMs);
  };

  return (
    <Dialog open={open} onClose={onClose} ariaLabelledBy="share-modal-title" maxWidth={440}>
      <div className="cds-dialog-header">
        <h2 id="share-modal-title" className="cds-dialog-title">
          Share chat
        </h2>
        <button
          type="button"
          className="cds-btn cds-btn--icon-sm cds-btn--ghost"
          aria-label="Close Share dialog"
          onClick={onClose}
        >
          <Icon name="x" size={14} />
        </button>
      </div>
      <div className="cds-dialog-body flex flex-col gap-3.5">
        <div className="text-[13px] text-ink-secondary leading-[1.5]">
          Anyone with this link can view “{chatTitle}” up to this point. Later messages stay private.
        </div>
        <div className="cds-share-row">
          <input
            className="cds-input"
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Share link"
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            type="button"
            className="cds-btn cds-btn--strong cds-btn-squish shrink-0"
            onClick={handleCopy}
          >
            <Icon name={copied ? "check" : "link"} size={14} />
            <span>{copied ? "Copied" : "Copy link"}</span>
          </button>
        </div>
      </div>
    </Dialog>
  );
}

interface LightboxModalProps {
  item: AttachmentItem | null;
  onClose: () => void;
}

export function LightboxModal({ item, onClose }: LightboxModalProps) {
  return (
    <Dialog open={Boolean(item)} onClose={onClose} ariaLabel={item?.name ?? "Image preview"} maxWidth={700}>
      <div className="p-4 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[12.5px] truncate">{item?.name}</span>
          <button
            type="button"
            className="cds-btn cds-btn--icon-sm cds-btn--ghost"
            aria-label="Close preview"
            onClick={onClose}
          >
            <Icon name="x" size={14} />
          </button>
        </div>
        <div
          className="h-[300px] rounded-xl flex flex-col items-center justify-center gap-2 text-center px-6"
          style={{
            background:
              "linear-gradient(135deg, var(--warm-050) 0%, var(--warm-150) 38%, var(--warm-250) 68%, var(--cds-clay) 100%)",
            color: "var(--warm-950)",
          }}
        >
          <SparkIcon size={44} style={{ color: "var(--brand)" }} />
          <div className="font-serif text-[24px]">Classic Warm Parchment Preview</div>
          <div className="text-[12px]" style={{ color: "var(--warm-650)" }}>
            Attachment lightbox · {item?.sizeLabel}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
