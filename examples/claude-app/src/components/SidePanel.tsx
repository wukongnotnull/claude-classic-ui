import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./Icons";
import { MenuTrigger, NestedMenu, type MenuNode } from "./NestedMenu";

interface SidePanelProps {
  /** Kept mounted while hidden so open tabs survive hiding the panel. */
  hidden: boolean;
  /** Opens a tab from outside the panel (shortcuts, Activity panel). */
  request: { kind: SidePanelKind; nonce: number } | null;
  folderName: string;
  branch: string;
  expanded: boolean;
  /** Edge of the main area the panel is docked to ("Move to" in the tab menu). */
  dock: SidePanelDock;
  onDockChange: (dock: SidePanelDock) => void;
  onToggleExpanded: () => void;
  onHide: () => void;
  onNotice: (message: string) => void;
}

// Side panel from local Claude 19.39161.4: a launcher when no tab is open, then one tab
// per tool. File names, tasks and diff numbers are demo data.
export const SIDE_PANEL_DOCKS = ["Left", "Right", "Top", "Bottom"] as const;
export type SidePanelDock = (typeof SIDE_PANEL_DOCKS)[number];

export const SIDE_PANEL_KINDS = ["Changes", "Browser", "Files", "Terminal", "Side chat", "Background tasks"] as const;
export type SidePanelKind = (typeof SIDE_PANEL_KINDS)[number];
type Kind = SidePanelKind;
const KINDS = SIDE_PANEL_KINDS;
const KIND_META: Record<Kind, { icon: IconName; shortcut?: string }> = {
  Changes: { icon: "plus-minus", shortcut: "⇧⌘D" },
  Browser: { icon: "globe", shortcut: "⇧⌘P" },
  Files: { icon: "folder", shortcut: "⇧⌘F" },
  Terminal: { icon: "terminal", shortcut: "⌘J" },
  "Side chat": { icon: "chat-circle", shortcut: "⌘;" },
  "Background tasks": { icon: "list-checks" },
};

const CHANGED_FILES = [
  { name: "tokens.css", dir: "src/styles", added: 42, removed: 18, isNew: false },
  { name: "Sidebar.tsx", dir: "src/components", added: 126, removed: 57, isNew: false },
  { name: "parity-check.mjs", dir: "scripts", added: 88, removed: 0, isNew: true },
  { name: "README.md", dir: "", added: 6, removed: 2, isNew: false },
];
export const CHANGES_ADDED = CHANGED_FILES.reduce((n, f) => n + f.added, 0);
export const CHANGES_REMOVED = CHANGED_FILES.reduce((n, f) => n + f.removed, 0);
const FILE_TREE = [
  { name: "scripts", folder: true },
  { name: "src", folder: true },
  { name: "package.json", folder: false },
  { name: "README.md", folder: false },
  { name: "tsconfig.json", folder: false },
];
const FINISHED_TASKS = [
  { name: "Build tokens and Tailwind theme", duration: "1m 12s" },
  { name: "Run preview behaviour checks", duration: "4m 38s" },
  { name: "Typecheck prototype", duration: "26s" },
];

const SEP: MenuNode = { type: "separator" };
const ICON_BTN = "cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon";

export function DiffCount({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="tabular-nums text-[12.5px] whitespace-nowrap">
      <span className="text-success">+{added.toLocaleString("en-US")}</span>
      <span className="text-danger"> −{removed.toLocaleString("en-US")}</span>
    </span>
  );
}

function EmptyState({ icon, title, hint, children }: { icon: IconName; title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center gap-1.5 px-6">
      <Icon name={icon} size={22} className="text-ink-secondary mb-1.5" />
      <div className="text-[13.5px] font-medium text-ink-primary">{title}</div>
      {hint && <p className="text-[12.5px] text-ink-secondary m-0 max-w-[240px] leading-relaxed">{hint}</p>}
      {children}
    </div>
  );
}

export function SidePanel({
  hidden,
  request,
  folderName,
  branch,
  expanded,
  dock,
  onDockChange,
  onToggleExpanded,
  onHide,
  onNotice,
}: SidePanelProps) {
  const asideRef = useRef<HTMLElement | null>(null);
  const [tabMenu, setTabMenu] = useState<{ kind: Kind; x: number; y: number } | null>(null);
  const [fileKept, setFileKept] = useState(false);
  const [fileView, setFileView] = useState<"Preview" | "Code">("Preview");
  const [showTree, setShowTree] = useState(true);
  const [width, setWidth] = useState<number | null>(null);
  const [tabs, setTabs] = useState<Kind[]>([]);
  const [active, setActive] = useState<Kind | null>(null);
  const [scope, setScope] = useState("working tree");
  const [showFiles, setShowFiles] = useState(true);
  const [openFiles, setOpenFiles] = useState<string[]>([]);
  const [sideBySide, setSideBySide] = useState(false);
  const [wordWrap, setWordWrap] = useState(true);
  const [hideWhitespace, setHideWhitespace] = useState(false);
  const [treeFilter, setTreeFilter] = useState("");
  const [previewFile, setPreviewFileRaw] = useState<string | null>(null);
  // A newly opened file starts as a preview tab (italic title) until "Keep open".
  const setPreviewFile = (path: string | null) => {
    setPreviewFileRaw(path);
    setFileKept(false);
  };
  const [terminalLines, setTerminalLines] = useState<string[]>([]);
  const [terminalInput, setTerminalInput] = useState("");
  const [chat, setChat] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [tasks, setTasks] = useState(FINISHED_TASKS);

  const notInPrototype = (what: string) => () => onNotice(`${what} is not part of this prototype`);
  const open = (kind: Kind) => {
    setTabs((prev) => (prev.includes(kind) ? prev : [...prev, kind]));
    setActive(kind);
  };
  const close = (kind: Kind) => {
    if (kind === "Files") setPreviewFile(null);
    const next = tabs.filter((t) => t !== kind);
    setTabs(next);
    if (active === kind) setActive(next[next.length - 1] ?? null);
  };
  useEffect(() => {
    if (request) open(request.kind);
    // Only a new request opens a tab.
  }, [request]);

  const horizontal = dock === "Left" || dock === "Right";
  const fileName = previewFile?.split("/").pop() ?? null;
  const fileDir = previewFile?.includes("/") ? previewFile.slice(0, previewFile.lastIndexOf("/")) : "";
  const tabLabel = (kind: Kind) => (kind === "Files" && fileName ? fileName : kind);
  const tabName = (kind: Kind) =>
    kind === "Files" && fileName && !fileKept ? `${fileName}, preview` : tabLabel(kind);
  const copy = (text: string, message: string) => () => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotice(message);
  };

  // Tab context menus as read from the local app (tool tab vs. file tab).
  const tabMenuItems = (kind: Kind): MenuNode[] => {
    const index = tabs.indexOf(kind);
    const several = tabs.length > 1;
    const isFile = kind === "Files" && Boolean(previewFile);
    const move = (delta: number) => () =>
      setTabs((prev) => {
        const next = [...prev];
        [next[index], next[index + delta]] = [next[index + delta], next[index]];
        return next;
      });
    return [
      { id: "close", label: "Close tab", onSelect: () => close(kind) },
      ...(isFile && !fileKept ? [{ id: "keep", label: "Keep open", onSelect: () => setFileKept(true) } as MenuNode] : []),
      ...(several
        ? ([
            {
              id: "close-others",
              label: "Close other tabs",
              onSelect: () => {
                setTabs([kind]);
                setActive(kind);
              },
            },
            {
              id: "close-all",
              label: "Close all tabs",
              onSelect: () => {
                setTabs([]);
                setActive(null);
              },
            },
          ] as MenuNode[])
        : []),
      SEP,
      ...(isFile
        ? ([
            { id: "attach", label: "Attach as context", onSelect: () => onNotice(`Attached ${fileName}`) },
            {
              id: "copy",
              label: "Copy",
              children: [
                { id: "abs", label: "Absolute path", onSelect: copy(`~/Workspace/${folderName}/${previewFile}`, "Path copied") },
                { id: "rel", label: "Relative path", onSelect: copy(previewFile ?? "", "Path copied") },
                { id: "name", label: "Filename", onSelect: copy(fileName ?? "", "Filename copied") },
                { id: "contents", label: "File contents", onSelect: copy("", "File contents copied") },
              ],
            },
            SEP,
            {
              id: "open-in",
              label: "Open in",
              children: [{ id: "default", label: "Default app", onSelect: notInPrototype("Opening other apps") }],
            },
            { id: "finder", label: "Show in Finder", onSelect: notInPrototype("Showing files in Finder") },
            { id: "tree", label: "Show in file tree", onSelect: () => setShowTree(true) },
            SEP,
            { id: "find", label: "Find in file", hint: "⌘F", onSelect: notInPrototype("Find in file") },
            { id: "reload", label: "Reload file", onSelect: () => onNotice("File reloaded") },
          ] as MenuNode[])
        : [{ id: "refresh", label: "Refresh", onSelect: () => onNotice(`${kind} refreshed`) } as MenuNode]),
      SEP,
      ...(several
        ? [
            {
              id: "reorder",
              label: "Reorder",
              children: [
                { id: "left", label: "Move left", disabled: index === 0, onSelect: move(-1) },
                { id: "right", label: "Move right", disabled: index === tabs.length - 1, onSelect: move(1) },
              ],
            } as MenuNode,
          ]
        : []),
      {
        id: "move-to",
        label: "Move to",
        children: SIDE_PANEL_DOCKS.map<MenuNode>((d) => ({
          id: d,
          label: d,
          checked: d === dock ? true : undefined,
          onSelect: () => onDockChange(d),
        })),
      },
      { id: "new-window", label: "Move to new window", onSelect: notInPrototype("Separate windows") },
    ];
  };

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = asideRef.current?.getBoundingClientRect();
    const onMove = (ev: PointerEvent) =>
      setWidth(
        Math.max(
          320,
          Math.min(
            dock === "Left" ? ev.clientX - (rect?.left ?? 0) : window.innerWidth - ev.clientX,
            window.innerWidth - 640
          )
        )
      );
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const launcherItems = (): MenuNode[] =>
    KINDS.flatMap<MenuNode>((kind) => [
      ...(kind === "Side chat" ? [SEP] : []),
      { id: kind, label: kind, icon: KIND_META[kind].icon, hint: KIND_META[kind].shortcut, onSelect: () => open(kind) },
    ]);
  const prompt = `alex@Mac ${folderName} %`;

  return (
    <aside
      ref={asideRef}
      aria-label="Side panel"
      className={`relative bg-surface-1 flex-col min-w-0 min-h-0 border-border-token ${
        { Right: "border-l", Left: "border-r", Top: "border-b", Bottom: "border-t" }[dock]
      }`}
      style={{
        display: hidden ? "none" : "flex",
        order: dock === "Left" || dock === "Top" ? -1 : undefined,
        flex: expanded ? "1 1 100%" : !horizontal ? "0 1 50%" : width ? `0 1 ${width}px` : "0 1 66%",
      }}
    >
      {!expanded && horizontal && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={`Resize Chat and ${active ? tabLabel(active) : "side panel"}`}
          className={`absolute top-0 bottom-0 w-2 cursor-col-resize z-10 ${dock === "Left" ? "-right-1" : "-left-1"}`}
          onPointerDown={startResize}
          onDoubleClick={() => setWidth(null)}
        />
      )}
      <div
        className="flex items-center justify-between gap-2 px-2.5 border-b border-border-token shrink-0 cds-desktop-drag-strip"
        style={{ height: "var(--cds-titlebar-height)" }}
        role="toolbar"
        aria-label="Side panel controls"
      >
        <div className="flex items-center gap-1 min-w-0 cds-no-drag">
          <div role="tablist" aria-label="Side panel tabs" className="flex items-center gap-1 min-w-0">
            {tabs.map((kind) => (
              <span
                key={kind}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setTabMenu({ kind, x: e.clientX, y: e.clientY });
                }}
                className={`inline-flex items-center gap-0.5 min-w-0 rounded-lg border pl-2 pr-0.5 h-7 text-[13px] ${
                  active === kind
                    ? "border-border-token bg-surface-2 text-ink-primary"
                    : "border-transparent text-ink-secondary"
                }`}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={active === kind}
                  aria-label={tabName(kind)}
                  className="inline-flex items-center gap-1.5 min-w-0 bg-transparent border-0 p-0 cursor-pointer text-inherit font-inherit whitespace-nowrap"
                  onClick={() => setActive(kind)}
                >
                  <Icon name={kind === "Files" && fileName ? "file" : KIND_META[kind].icon} size={14} className="shrink-0" />
                  <span className={`truncate ${kind === "Files" && fileName && !fileKept ? "italic" : ""}`}>
                    {tabLabel(kind)}
                  </span>
                </button>
                <button
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xxs cds-btn--icon"
                  aria-label={`Close tab ${tabName(kind)}`}
                  onClick={() => close(kind)}
                >
                  <Icon name="x" size={12} />
                </button>
              </span>
            ))}
          </div>
          <MenuTrigger
            label="New tab"
            items={launcherItems}
            minWidth={240}
            renderTrigger={({ toggle, triggerRef, ariaProps }) => (
              <button ref={triggerRef} type="button" className={ICON_BTN} aria-label="New tab" title="New tab" onClick={toggle} {...ariaProps}>
                <Icon name="plus" size={16} />
              </button>
            )}
          />
        </div>

        <div className="flex items-center gap-0.5 cds-no-drag">
          {active === "Background tasks" && (
            <button type="button" className={ICON_BTN} aria-label="Clear finished tasks" title="Clear finished tasks" onClick={() => setTasks([])}>
              <Icon name="trash" size={15} />
            </button>
          )}
          {(active === "Side chat" || active === "Terminal") && (
            <button type="button" className={ICON_BTN} aria-label="Minimize" title="Minimize" onClick={onHide}>
              <Icon name="minus" size={15} />
            </button>
          )}
          <button
            type="button"
            className={ICON_BTN}
            aria-label="Expand"
            title={expanded ? "Restore" : "Expand"}
            aria-pressed={expanded}
            onClick={onToggleExpanded}
          >
            <Icon name={expanded ? "arrows-in-simple" : "arrows-out-simple"} size={15} />
          </button>
          <button type="button" className={ICON_BTN} aria-label="Side panel" title="Hide side panel" aria-pressed onClick={onHide}>
            <Icon name="sidebar-simple" size={16} className="-scale-x-100" />
          </button>
        </div>
      </div>

      {active === null && (
        <div className="flex-1 flex items-center justify-center">
          <div role="group" aria-label="Open in side panel" className="flex flex-col gap-1 w-[280px]">
            {KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                className="cds-session-row w-full border-0 text-left text-ink-primary"
                style={{ height: 38 }}
                onClick={() => open(kind)}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon name={KIND_META[kind].icon} size={16} className="shrink-0" />
                  <span className="truncate text-[14px]">{kind}</span>
                  {kind === "Changes" && <DiffCount added={CHANGES_ADDED} removed={CHANGES_REMOVED} />}
                </span>
                <span aria-hidden="true" className="text-[11.5px] text-ink-muted">
                  {KIND_META[kind].shortcut}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {active === "Changes" && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-between gap-2 px-3 h-10 border-b border-border-token shrink-0" role="toolbar" aria-label="Changes controls">
            <MenuTrigger
              label="Diff scope"
              items={[
                { id: "all", label: "All changes vs main", checked: scope === "all changes", onSelect: () => setScope("all changes") },
                { id: "uncommitted", label: "Uncommitted changes", checked: scope === "working tree", onSelect: () => setScope("working tree") },
                SEP,
                { id: "compare", label: "Compare against main", onSelect: notInPrototype("Comparing branches") },
              ]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--xs min-w-0"
                  aria-label={`Diff scope: ${folderName} ${branch} → ${scope}`}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <span className="text-ink-secondary truncate">{folderName}</span>
                  <span className="text-ink-primary whitespace-nowrap">
                    {branch} → {scope}
                  </span>
                  <Icon name="caret-down" size={11} className="text-ink-muted" />
                </button>
              )}
            />
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                className={ICON_BTN}
                aria-label="Show files"
                title="Show files"
                aria-pressed={showFiles}
                onClick={() => setShowFiles((v) => !v)}
              >
                <Icon name="list-bullets" size={15} />
              </button>
              <MenuTrigger
                label="Changes settings"
                placement="bottom-end"
                minWidth={220}
                items={() => [
                  { id: "show-files", label: "Show files", checked: showFiles, onSelect: () => setShowFiles((v) => !v) },
                  {
                    id: "position",
                    label: "File list position",
                    hint: "Automatic",
                    children: ["Automatic", "Left", "Top"].map<MenuNode>((p) => ({ id: p, label: p, checked: p === "Automatic" })),
                  },
                  SEP,
                  { id: "goto", label: "Go to file", onSelect: notInPrototype("Go to file") },
                  { id: "find", label: "Find in changes", onSelect: notInPrototype("Find in changes") },
                  { id: "collapse", label: "Collapse all files", disabled: openFiles.length === 0, onSelect: () => setOpenFiles([]) },
                  {
                    id: "expand",
                    label: "Expand all files",
                    disabled: openFiles.length === CHANGED_FILES.length,
                    onSelect: () => setOpenFiles(CHANGED_FILES.map((f) => f.name)),
                  },
                  SEP,
                  { id: "side", label: "Side by side", checked: sideBySide, onSelect: () => setSideBySide((v) => !v) },
                  { id: "wrap", label: "Word wrap", checked: wordWrap, onSelect: () => setWordWrap((v) => !v) },
                  { id: "ws", label: "Hide whitespace changes", checked: hideWhitespace, onSelect: () => setHideWhitespace((v) => !v) },
                  { id: "more", label: "More settings", onSelect: notInPrototype("More diff settings") },
                  SEP,
                  { id: "refresh", label: "Refresh", onSelect: () => onNotice("Changes refreshed") },
                ]}
                renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                  <button ref={triggerRef} type="button" className={ICON_BTN} aria-label="Changes settings" title="Changes settings" onClick={toggle} {...ariaProps}>
                    <Icon name="dots-three" size={16} />
                  </button>
                )}
              />
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {showFiles &&
              CHANGED_FILES.map((file) => {
                const isOpen = openFiles.includes(file.name);
                const path = file.dir ? `${file.dir}/${file.name}` : file.name;
                return (
                  <div key={file.name} className="border-b border-border-token">
                    <div className="flex items-center gap-2 pl-2 pr-1.5 h-9 bg-surface-0">
                      <button
                        type="button"
                        className="flex items-center gap-2 flex-1 min-w-0 bg-transparent border-0 p-0 cursor-pointer text-left font-inherit"
                        aria-expanded={isOpen}
                        aria-label={`${file.name} ${file.dir}${file.isNew ? " New file" : ""} ${file.added} added, ${file.removed} removed`}
                        onClick={() =>
                          setOpenFiles((prev) => (isOpen ? prev.filter((n) => n !== file.name) : [...prev, file.name]))
                        }
                      >
                        <Icon name={isOpen ? "caret-down" : "caret-right"} size={11} className="text-ink-muted shrink-0" />
                        <Icon name="file-text" size={13} className="text-ink-secondary shrink-0" />
                        <span className={`text-[13px] whitespace-nowrap ${file.isNew ? "text-success" : "text-ink-primary"}`}>
                          {file.name}
                        </span>
                        <span className="text-[12px] text-ink-muted truncate">{file.dir}</span>
                      </button>
                      {file.isNew ? (
                        <span className="tabular-nums text-[12.5px] text-success whitespace-nowrap">A +{file.added}</span>
                      ) : (
                        <DiffCount added={file.added} removed={file.removed} />
                      )}
                      <button
                        type="button"
                        className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                        aria-label="Open file"
                        title="Open file"
                        onClick={() => {
                          setPreviewFile(path);
                          open("Files");
                        }}
                      >
                        <Icon name="arrow-up-right" size={13} />
                      </button>
                      <MenuTrigger
                        label="More actions"
                        placement="bottom-end"
                        items={[
                          { id: "attach", label: "Attach as context", onSelect: () => onNotice(`Attached ${file.name}`) },
                          {
                            id: "copy",
                            label: "Copy",
                            children: [
                              { id: "path", label: "Copy path", onSelect: () => onNotice("Path copied") },
                              { id: "name", label: "Copy file name", onSelect: () => onNotice("File name copied") },
                            ],
                          },
                          SEP,
                          {
                            id: "open",
                            label: "Open file",
                            onSelect: () => {
                              setPreviewFile(path);
                              open("Files");
                            },
                          },
                          {
                            id: "open-in",
                            label: "Open in",
                            children: [
                              { id: "finder", label: "Finder", onSelect: notInPrototype("Opening Finder") },
                              { id: "terminal", label: "Terminal", onSelect: notInPrototype("Opening Terminal") },
                            ],
                          },
                          { id: "finder", label: "Show in Finder", onSelect: notInPrototype("Showing files in Finder") },
                        ]}
                        renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                          <button
                            ref={triggerRef}
                            type="button"
                            className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                            aria-label="More actions"
                            onClick={toggle}
                            {...ariaProps}
                          >
                            <Icon name="dots-three" size={14} />
                          </button>
                        )}
                      />
                    </div>
                    {isOpen && (
                      <pre
                        className="m-0 px-4 py-2.5 font-mono text-[12px] leading-relaxed text-ink-secondary overflow-x-auto"
                        style={{ whiteSpace: wordWrap ? "pre-wrap" : "pre" }}
                      >
                        <span className="text-danger">{`- // previous line in ${file.name}\n`}</span>
                        <span className="text-success">{`+ // updated line in ${file.name}`}</span>
                      </pre>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {active === "Browser" && (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center justify-end gap-0.5 px-2 h-10 shrink-0" role="toolbar" aria-label="Browser controls">
            <button type="button" className={ICON_BTN} aria-label="Go back" disabled>
              <Icon name="caret-left" size={14} />
            </button>
            <button type="button" className={ICON_BTN} aria-label="Go forward" disabled>
              <Icon name="caret-right" size={14} />
            </button>
            <button type="button" className={ICON_BTN} aria-label="Reload" disabled>
              <Icon name="arrow-clockwise" size={14} />
            </button>
            <button type="button" className={ICON_BTN} aria-label="Dev servers" onClick={notInPrototype("Dev servers")}>
              <Icon name="desktop" size={15} />
            </button>
            <button type="button" className={ICON_BTN} aria-label="Browser settings" onClick={notInPrototype("Browser settings")}>
              <Icon name="dots-three" size={16} />
            </button>
          </div>
          <EmptyState icon="globe" title="Preview your app" hint="Start a dev server to see your app here.">
            <button
              type="button"
              className="cds-btn cds-btn--secondary cds-btn--sm mt-2"
              onClick={() => onNotice("No dev server found in this prototype")}
            >
              Detect dev server
            </button>
          </EmptyState>
        </div>
      )}

      {active === "Files" && (
        <div className="flex-1 min-h-0 flex flex-col">
          {previewFile && (
            <div className="flex items-center justify-between gap-2 px-3 h-10 border-b border-border-token shrink-0" role="toolbar" aria-label="Files controls">
              <div className="flex items-center gap-1.5 min-w-0 text-[12.5px]">
                {fileDir && <span className="text-ink-secondary truncate">{fileDir}</span>}
                <span className="text-ink-primary font-medium truncate">{fileName}</span>
              </div>
              <div className="flex items-center gap-0.5 shrink-0">
                <div className="cds-segmented" role="radiogroup" aria-label="File view mode">
                  {(["Preview", "Code"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      role="radio"
                      aria-checked={fileView === mode}
                      aria-selected={fileView === mode}
                      aria-label={mode}
                      title={mode}
                      className={`cds-segmented__btn px-2 ${fileView === mode ? "active" : ""}`}
                      onClick={() => setFileView(mode)}
                    >
                      <Icon name={mode === "Preview" ? "eye" : "code"} size={14} />
                    </button>
                  ))}
                </div>
                <button type="button" className={ICON_BTN} aria-label="Copy file contents" title="Copy file contents" onClick={copy("", "File contents copied")}>
                  <Icon name="copy" size={15} />
                </button>
                <button
                  type="button"
                  className={ICON_BTN}
                  aria-label="Show file tree"
                  title="Show file tree"
                  aria-pressed={showTree}
                  onClick={() => setShowTree((v) => !v)}
                >
                  <Icon name="list-bullets" size={15} />
                </button>
              </div>
            </div>
          )}
          <div className="flex-1 min-h-0 flex">
            {previewFile ? (
              <div className="flex-1 min-w-0 p-4 overflow-y-auto">
                {fileView === "Preview" ? (
                  <>
                    <h3 className="font-prose text-[20px] font-medium text-ink-primary mt-0 mb-2">{fileName}</h3>
                    <p className="text-[13px] text-ink-secondary m-0">File contents are not part of this prototype.</p>
                  </>
                ) : (
                  <pre className="m-0 font-mono text-[12.5px] text-ink-secondary leading-relaxed">{`// ${previewFile}\n// File contents are not part of this prototype.`}</pre>
                )}
              </div>
            ) : (
              <EmptyState
                icon="folder"
                title="Open files appear here"
                hint="Pick a file in the tree, or click a file path in the conversation."
              />
            )}
            {(showTree || !previewFile) && (
              <div className="w-[220px] shrink-0 border-l border-border-token p-2 flex flex-col gap-1.5">
                <input
                  type="text"
                  className="cds-input text-[12.5px]"
                  style={{ height: 28 }}
                  placeholder="Filter, or ? to search"
                  aria-label="Filter files"
                  value={treeFilter}
                  onChange={(e) => setTreeFilter(e.target.value)}
                />
                <div role="tree" aria-label="Project files" className="flex flex-col gap-0.5">
                  {FILE_TREE.filter((n) => n.name.toLowerCase().includes(treeFilter.trim().toLowerCase())).map((node) => (
                    <button
                      key={node.name}
                      type="button"
                      role="treeitem"
                      aria-selected={previewFile === node.name}
                      aria-label={node.name}
                      className="cds-session-row w-full border-0 text-left justify-start gap-2"
                      style={{ height: 28, fontSize: 12.5 }}
                      onClick={() => (node.folder ? onNotice("Folders do not expand in this prototype") : setPreviewFile(node.name))}
                    >
                      <Icon name={node.folder ? "caret-right" : "file"} size={12} className="text-ink-muted shrink-0" />
                      <span className="truncate">{node.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {active === "Terminal" && (
        <form
          className="flex-1 min-h-0 overflow-y-auto p-3 font-mono text-[12.5px] text-ink-primary leading-relaxed"
          onSubmit={(e) => {
            e.preventDefault();
            const cmd = terminalInput.trim();
            setTerminalLines((prev) => [
              ...prev,
              `${prompt} ${cmd}`,
              ...(cmd ? ["Commands do not run in this prototype."] : []),
            ]);
            setTerminalInput("");
          }}
        >
          <div aria-label="Terminal output">
            {terminalLines.map((line, i) => (
              <div key={i} className="whitespace-pre-wrap">
                {line}
              </div>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <span className="whitespace-nowrap">{prompt}</span>
            <input
              type="text"
              className="flex-1 min-w-0 bg-transparent border-0 outline-none p-0 font-mono text-[12.5px] text-ink-primary"
              aria-label="Terminal input"
              autoFocus
              value={terminalInput}
              onChange={(e) => setTerminalInput(e.target.value)}
            />
          </label>
        </form>
      )}

      {active === "Side chat" && (
        <div className="flex-1 min-h-0 flex flex-col">
          {chat.length === 0 ? (
            <EmptyState icon="chat-circle" title="No messages yet" />
          ) : (
            <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col gap-3 text-[13.5px]">
              {chat.map((m, i) => (
                <div
                  key={i}
                  className={m.role === "user" ? "self-end max-w-[85%] px-3 py-2 rounded-2xl bg-surface-user" : "text-ink-primary"}
                >
                  {m.text}
                </div>
              ))}
            </div>
          )}
          <form
            className="m-2.5 cds-composer"
            style={{ padding: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              const text = chatInput.trim();
              if (!text) return;
              setChat((prev) => [
                ...prev,
                { role: "user", text },
                { role: "assistant", text: "Side chat replies are not part of this prototype." },
              ]);
              setChatInput("");
            }}
          >
            <div className="flex items-center gap-2 px-2 py-[5px]">
              <button type="button" className={`${ICON_BTN} shrink-0`} aria-label="Add" onClick={notInPrototype("Attachments in side chat")}>
                <Icon name="plus" size={16} />
              </button>
              <input
                type="text"
                className="flex-1 min-w-0 bg-transparent border-0 outline-none text-[14px] text-ink-primary placeholder:text-ink-muted"
                style={{ height: 30 }}
                placeholder="Ask a quick question"
                aria-label="Side chat prompt"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <button type="submit" className="cds-btn cds-btn--brand cds-btn--sm cds-btn--icon shrink-0" aria-label="Send" disabled={!chatInput.trim()}>
                <Icon name="arrow-up" size={16} />
              </button>
            </div>
          </form>
        </div>
      )}

      {active === "Background tasks" && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4">
          <h3 className="text-[12.5px] font-normal text-ink-secondary mt-0 mb-2.5">Finished {tasks.length}</h3>
          {tasks.length === 0 ? (
            <p className="text-[13px] text-ink-muted m-0">No background tasks.</p>
          ) : (
            <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
              {tasks.map((task) => (
                <li key={task.name}>
                  <button
                    type="button"
                    className="w-full flex items-center justify-between gap-3 px-3 h-9 rounded-lg bg-surface-0 border-0 cursor-pointer text-left font-inherit text-[13px] text-ink-primary"
                    onClick={notInPrototype("Task output")}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{task.name}</span>
                      <Icon name="caret-right" size={11} className="text-ink-muted shrink-0" />
                    </span>
                    <span className="tabular-nums text-[12.5px] text-ink-secondary">{task.duration}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tabMenu && (
        <NestedMenu
          label={`Tab options for ${tabLabel(tabMenu.kind)}`}
          items={tabMenuItems(tabMenu.kind)}
          anchor={{ left: tabMenu.x, top: tabMenu.y, right: tabMenu.x, bottom: tabMenu.y }}
          placement="point"
          minWidth={200}
          onClose={() => setTabMenu(null)}
        />
      )}
    </aside>
  );
}
