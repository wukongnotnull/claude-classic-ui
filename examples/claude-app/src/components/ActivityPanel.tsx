import { useState } from "react";
import type { AppMode, ChatSession, CodeFolderGroup } from "../types";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";
import { MenuTrigger, type MenuNode } from "./NestedMenu";
import { CHANGES_ADDED, CHANGES_REMOVED, DiffCount, type SidePanelKind } from "./SidePanel";

// Demo outputs; the section structure follows local Claude 19.39161.4.
const OUTPUT_FILES = ["tokens.css", "Sidebar.tsx", "parity-check.mjs", "validation-report.md", "README.md"];

interface ActivityPanelProps {
  mode: AppMode;
  session?: ChatSession;
  folder?: CodeFolderGroup;
  savedEnvironment: boolean;
  onSaveEnvironment: () => void;
  onOpenMemorySettings: () => void;
  onNotice: (message: string) => void;
  onOpenSidePanel: (kind: SidePanelKind) => void;
}

export function ActivityPanel({
  mode,
  session,
  folder,
  savedEnvironment,
  onSaveEnvironment,
  onOpenMemorySettings,
  onNotice,
  onOpenSidePanel,
}: ActivityPanelProps) {
  const [envExpanded, setEnvExpanded] = useState(true);
  const [outputsExpanded, setOutputsExpanded] = useState(true);
  const [changesExpanded, setChangesExpanded] = useState(true);
  const [showAllOutputs, setShowAllOutputs] = useState(false);
  const [dialog, setDialog] = useState<"instructions" | "memory" | null>(null);
  const [scope, setScope] = useState<"Everyone on this project" | "Only me">("Everyone on this project");
  const [instructions, setInstructions] = useState("");
  const folderName = folder?.name ?? "workspace";
  const folderPath = folder?.path ?? "~/Workspace";
  const branch = session?.branch ?? folder?.branch ?? "main";
  const notInPrototype = (what: string) => () => onNotice(`${what} is not part of this prototype`);
  const copy = (text: string, message: string) => () => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotice(message);
  };
  const SEP: MenuNode = { type: "separator" };

  if (mode === "claude") {
    return (
      <aside
        aria-label="Session activity panel"
        className="w-[290px] shrink-0 border-l border-border-token bg-surface-1 flex flex-col items-center text-center px-8 pt-16"
      >
        <Icon name="shapes" size={44} className="text-ink-secondary mb-4" />
        <h2 className="text-[14px] font-medium text-ink-primary m-0">Nothing here yet</h2>
        <p className="text-[13px] text-ink-secondary leading-relaxed mt-1.5 mb-0">
          Files Claude makes and tools it uses will show up here.
        </p>
      </aside>
    );
  }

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
                  <Icon name="laptop" size={15} className="text-ink-secondary" />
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

              <MenuTrigger
                label={`${folderName} ${folderPath}`}
                items={[
                  { id: "finder", label: "Show in Finder", onSelect: notInPrototype("Showing folders in Finder") },
                  { id: "github", label: "Open repository on GitHub", onSelect: notInPrototype("Opening GitHub") },
                  SEP,
                  { id: "copy-path", label: "Copy path", onSelect: copy(folderPath, "Path copied") },
                  { id: "change", label: "Change folder…", onSelect: notInPrototype("Changing the folder here") },
                  { id: "add", label: "Add folder…", onSelect: notInPrototype("Adding folders") },
                  SEP,
                  { id: "terminal-pane", label: "Open in terminal pane", onSelect: notInPrototype("The terminal pane") },
                  SEP,
                  {
                    id: "open-in",
                    label: "Open in",
                    children: [
                      { id: "finder2", label: "Finder", onSelect: notInPrototype("Opening Finder") },
                      { id: "terminal", label: "Terminal", onSelect: notInPrototype("Opening Terminal") },
                    ],
                  },
                ]}
                renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                  <button
                    ref={triggerRef}
                    type="button"
                    className="flex items-center gap-2 min-w-0 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary font-inherit"
                    aria-label={`${folderName} ${folderPath}`}
                    onClick={toggle}
                    {...ariaProps}
                  >
                    <Icon name="folder" size={15} className="text-ink-secondary shrink-0" />
                    <span className="truncate font-medium">{folderName}</span>
                    <span className="truncate text-ink-muted text-[12.5px]">· {folderPath}</span>
                  </button>
                )}
              />

              <MenuTrigger
                label={branch}
                items={[
                  { id: "copy", label: "Copy branch name", onSelect: copy(branch, "Branch name copied") },
                  SEP,
                  { id: "terminal", label: "Open in terminal", onSelect: notInPrototype("Opening Terminal") },
                ]}
                renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                  <button
                    ref={triggerRef}
                    type="button"
                    className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary font-mono text-[12.5px]"
                    aria-label={branch}
                    onClick={toggle}
                    {...ariaProps}
                  >
                    <Icon name="git-branch" size={14} className="text-ink-secondary shrink-0" />
                    <span>{branch}</span>
                  </button>
                )}
              />

              <button
                type="button"
                className="flex items-center justify-between gap-2 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary font-inherit"
                aria-label="Instructions Add"
                onClick={() => setDialog("instructions")}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon name="file-text" size={15} className="text-ink-secondary" />
                  <span>Instructions</span>
                </span>
                <span className="text-[12px] text-ink-secondary">{instructions ? "Edit" : "Add"}</span>
              </button>

              <button
                type="button"
                className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary hover:text-ink-secondary"
                onClick={() => setDialog("memory")}
              >
                <Icon name="globe" size={15} className="text-ink-secondary" />
                <span>Memory</span>
              </button>
            </div>
          )}
        </section>

        <section aria-label="Outputs" className="flex flex-col gap-2 pt-3 border-t border-border-token">
          <button
            type="button"
            className="flex items-center justify-between w-full bg-transparent border-0 p-0 cursor-pointer text-left"
            aria-expanded={outputsExpanded}
            onClick={() => setOutputsExpanded((v) => !v)}
          >
            <span className="text-[13px] font-semibold text-ink-primary">Outputs</span>
            <Icon name={outputsExpanded ? "caret-down" : "caret-right"} size={12} className="text-ink-muted" />
          </button>
          {outputsExpanded && (
            <div className="flex flex-col gap-2 pt-1 text-[13px]">
              {OUTPUT_FILES.slice(0, showAllOutputs ? undefined : 3).map((name) => (
                <button
                  key={name}
                  type="button"
                  className="flex items-center gap-2 min-w-0 bg-transparent border-0 p-0 cursor-pointer text-left text-ink-primary font-inherit hover:text-ink-secondary"
                  onClick={() => onOpenSidePanel("Files")}
                >
                  <Icon name="file-text" size={15} className="text-ink-secondary shrink-0" />
                  <span className="truncate">{name}</span>
                </button>
              ))}
              <button
                type="button"
                className="self-start bg-transparent border-0 p-0 cursor-pointer text-[12.5px] text-ink-secondary font-inherit hover:text-ink-primary"
                onClick={() => setShowAllOutputs((v) => !v)}
              >
                {showAllOutputs ? "Show less" : "Show more"}
              </button>
            </div>
          )}
        </section>

        <section aria-label="Changes" className="flex flex-col gap-2 pt-3 border-t border-border-token">
          <button
            type="button"
            className="flex items-center justify-between w-full bg-transparent border-0 p-0 cursor-pointer text-left"
            aria-expanded={changesExpanded}
            onClick={() => setChangesExpanded((v) => !v)}
          >
            <span className="text-[13px] font-semibold text-ink-primary">Changes</span>
            <Icon name={changesExpanded ? "caret-down" : "caret-right"} size={12} className="text-ink-muted" />
          </button>
          {changesExpanded && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                className="flex items-center gap-2 bg-transparent border-0 p-0 cursor-pointer font-inherit"
                aria-label={`Open changes, ${CHANGES_ADDED} added, ${CHANGES_REMOVED} removed`}
                onClick={() => onOpenSidePanel("Changes")}
              >
                <Icon name="plus-minus" size={15} className="text-ink-secondary" />
                <DiffCount added={CHANGES_ADDED} removed={CHANGES_REMOVED} />
              </button>
              <button
                type="button"
                className="cds-btn cds-btn--secondary cds-btn--xs"
                onClick={() => onNotice("Committing is not part of this prototype")}
              >
                Commit changes
              </button>
            </div>
          )}
        </section>
      </div>

      <Dialog
        open={dialog === "instructions"}
        onClose={() => setDialog(null)}
        ariaLabel={`Instructions for ${folderName}`}
        maxWidth={680}
      >
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">Instructions for {folderName}</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setDialog(null)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body flex flex-col gap-2.5">
          <div className="cds-segmented self-start" role="radiogroup" aria-label="Who these instructions apply to">
            {(["Everyone on this project", "Only me"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={scope === opt}
                aria-selected={scope === opt}
                className={`cds-segmented__btn ${scope === opt ? "active" : ""}`}
                onClick={() => setScope(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
          <p className="text-[12.5px] text-ink-secondary m-0">
            {scope === "Only me" ? "Kept on this computer." : "Shared with teammates once committed."}
          </p>
          <div className="relative">
            <textarea
              className="cds-input w-full resize-none py-2.5 leading-relaxed"
              style={{ height: 220 }}
              aria-label="Instructions"
              placeholder="What should Claude always know about this project?"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
            <button
              type="button"
              className="cds-btn cds-btn--secondary cds-btn--xs absolute right-2.5 bottom-3"
              onClick={() =>
                setInstructions("Keep changes small and explain trade-offs. Run the checks before saying a task is done.")
              }
            >
              Draft for me
            </button>
          </div>
          <div className="flex items-center justify-between text-[12px] text-ink-secondary">
            <span>
              <span className="font-mono">CLAUDE.md</span>
              <span className="ml-2">Created when you save</span>
            </span>
            <span>Personal instructions ›</span>
          </div>
        </div>
        <div className="cds-dialog-footer">
          <button
            type="button"
            className="cds-btn cds-btn--strong cds-btn--sm"
            disabled={!instructions.trim()}
            onClick={() => {
              setDialog(null);
              onNotice("Instructions saved");
            }}
          >
            Save
          </button>
        </div>
      </Dialog>

      <Dialog open={dialog === "memory"} onClose={() => setDialog(null)} ariaLabel="Memory" maxWidth={520}>
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">Memory</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setDialog(null)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body text-[13px] text-ink-secondary" style={{ minHeight: 260 }}>
          <p className="mt-0 mb-5 leading-relaxed">
            Shared with Claude Code in your terminal and IDE for this folder or repository.
          </p>
          <div className="text-[12px] mb-1.5">Saved by Claude</div>
          <p className="m-0 text-ink-primary leading-relaxed">
            Notes appear here as Claude works. You can also ask it to remember something.
          </p>
        </div>
        <div className="cds-dialog-footer justify-start text-[12px] text-ink-secondary">
          <span>
            Auto memory is on.{" "}
            <button
              type="button"
              className="bg-transparent border-0 p-0 underline underline-offset-2 cursor-pointer text-inherit font-inherit"
              onClick={() => {
                setDialog(null);
                onOpenMemorySettings();
              }}
            >
              Change in Settings
            </button>
          </span>
        </div>
      </Dialog>
    </aside>
  );
}
