import { useState } from "react";
import type { AppMode, ChatSession, CodeFolderGroup } from "../types";
import { Icon } from "./Icons";

interface ActivityPanelProps {
  mode: AppMode;
  session?: ChatSession;
  folder?: CodeFolderGroup;
  savedEnvironment: boolean;
  onSaveEnvironment: () => void;
  onAddInstructions: () => void;
  onOpenMemory: () => void;
}

export function ActivityPanel({
  mode,
  session,
  folder,
  savedEnvironment,
  onSaveEnvironment,
  onAddInstructions,
  onOpenMemory,
}: ActivityPanelProps) {
  const [envExpanded, setEnvExpanded] = useState(true);

  return (
    <aside
      aria-label="Activity panel"
      className="w-[290px] shrink-0 border-l border-border-token bg-surface-1 flex flex-col overflow-y-auto"
    >
      <div className="p-4 flex flex-col gap-3">
        <section aria-label="Environment" className="flex flex-col gap-2">
          <button
            type="button"
            className="flex items-center justify-between w-full bg-transparent border-0 p-0 cursor-pointer text-left"
            aria-expanded={envExpanded}
            onClick={() => setEnvExpanded((v) => !v)}
          >
            <span className="text-[13px] font-semibold text-ink-primary">Environment</span>
            <Icon
              name={envExpanded ? "caret-down" : "caret-right"}
              size={12}
              className="text-ink-muted"
            />
          </button>

          {envExpanded && (
            <div className="flex flex-col gap-2.5 pt-1 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-ink-primary">
                  <Icon name="cube" size={15} className="text-ink-secondary" />
                  <span>{session?.environment ?? "Local"}</span>
                </span>
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs text-ink-secondary underline"
                  onClick={onSaveEnvironment}
                >
                  {savedEnvironment ? "Saved" : "Save"}
                </button>
              </div>

              <div className="flex items-center gap-2 text-ink-primary min-w-0">
                <Icon name="book-open" size={15} className="text-ink-secondary shrink-0" />
                <span className="truncate font-medium">
                  {folder?.name ?? "workspace"}
                </span>
                <span className="truncate text-ink-muted text-[12px] font-mono">
                  · {folder?.path ?? "~/Workspace"}
                </span>
              </div>

              {mode === "code" && (
                <div className="flex items-center gap-2 text-ink-primary font-mono text-[12.5px]">
                  <Icon name="link" size={14} className="text-ink-secondary shrink-0" />
                  <span>{session?.branch ?? folder?.branch ?? "main"}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-ink-primary">
                  <Icon name="file-text" size={15} className="text-ink-secondary" />
                  <span>Instructions</span>
                </span>
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs text-ink-secondary"
                  onClick={onAddInstructions}
                >
                  Add
                </button>
              </div>

              <button
                type="button"
                className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary hover:text-ink-secondary"
                onClick={onOpenMemory}
              >
                <Icon name="sparkle" size={15} className="text-ink-secondary" />
                <span>Memory</span>
              </button>
            </div>
          )}
        </section>

        {mode === "claude" && session && (
          <section className="pt-3 border-t border-border-token flex flex-col gap-1.5 text-[12.5px] text-ink-secondary">
            <div className="text-[12px] font-semibold text-ink-primary">Session details</div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Updated</span>
              <span className="tabular-nums">{session.updatedAt}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Messages</span>
              <span className="tabular-nums">{Object.keys(session.nodes).length}</span>
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
