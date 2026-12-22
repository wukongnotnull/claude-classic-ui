import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./Icons";

export type MenuNode =
  | { type: "separator" }
  | { type: "label"; label: string }
  | {
      type?: "item";
      id: string;
      label: string;
      icon?: IconName;
      /** Single key shown on the right and active while the root menu has focus. */
      shortcut?: string;
      /** Current value or secondary text shown on the right. */
      hint?: string;
      danger?: boolean;
      disabled?: boolean;
      checked?: boolean;
      /** Renders an on/off switch instead of a check mark. */
      switchOn?: boolean;
      onSelect?: () => void;
      children?: MenuNode[];
      /** Adds a filter field above `children`. */
      searchPlaceholder?: string;
    };

type MenuItemNode = Extract<MenuNode, { id: string }>;
const isItem = (node: MenuNode): node is MenuItemNode => "id" in node;

export type MenuPlacement = "bottom-start" | "bottom-end" | "top-start" | "right-start" | "point";

interface NestedMenuProps {
  label: string;
  items: MenuNode[];
  /** Viewport rectangle of the trigger, or a point for context menus. */
  anchor: { left: number; top: number; right: number; bottom: number };
  placement?: MenuPlacement;
  header?: string;
  /** Adds a filter field above the root items. */
  searchPlaceholder?: string;
  minWidth?: number;
  onClose: (restoreFocus: boolean) => void;
}

const SHORTCUT_KEYS: Record<string, string> = { "⌫": "Backspace" };

function Panel({
  label,
  items,
  header,
  searchPlaceholder,
  isRoot,
  onClose,
  onBack,
}: {
  label: string;
  items: MenuNode[];
  header?: string;
  searchPlaceholder?: string;
  isRoot?: boolean;
  onClose: (restoreFocus: boolean) => void;
  onBack?: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [flip, setFlip] = useState(false);
  const [shiftY, setShiftY] = useState(0);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const q = query.trim().toLowerCase();
  const visible = searchPlaceholder
    ? items.filter(
        (node) =>
          !isItem(node) ||
          !q ||
          node.label.toLowerCase().includes(q) ||
          node.hint?.toLowerCase().includes(q)
      )
    : items;

  useLayoutEffect(() => {
    if (isRoot || !panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    setFlip(rect.right > window.innerWidth - 8);
    setShiftY(Math.min(0, window.innerHeight - 8 - rect.bottom));
  }, [isRoot]);

  const focusables = () =>
    Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(
        ":scope > input, :scope > .cds-menu-scroll > .cds-menu-row > [role^='menuitem']:not(:disabled)"
      ) ?? []
    );

  useEffect(() => {
    if (!isRoot) focusables()[0]?.focus();
  }, []);

  const activate = (node: MenuItemNode) => {
    if (node.children) {
      setOpenId(node.id);
      return;
    }
    node.onSelect?.();
    if (node.switchOn === undefined) onClose(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const list = focusables();
    const current = list.indexOf(document.activeElement as HTMLElement);
    const typing = document.activeElement instanceof HTMLInputElement;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      const delta = e.key === "ArrowDown" ? 1 : -1;
      list[(current + delta + list.length) % list.length]?.focus();
    } else if (e.key === "ArrowLeft" && onBack && !typing) {
      e.preventDefault();
      e.stopPropagation();
      onBack();
    } else if (e.key === "ArrowRight" && !typing) {
      const id = (document.activeElement as HTMLElement | null)?.dataset.menuId;
      const node = visible.find((n) => isItem(n) && n.id === id);
      if (node && isItem(node) && node.children) {
        e.preventDefault();
        e.stopPropagation();
        setOpenId(node.id);
      }
    } else if (isRoot && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const hit = items.find(
        (n) =>
          isItem(n) &&
          n.shortcut &&
          !n.disabled &&
          (SHORTCUT_KEYS[n.shortcut] ?? n.shortcut).toLowerCase() === e.key.toLowerCase()
      );
      if (hit && isItem(hit) && e.target instanceof HTMLElement && e.target.closest("[data-menu-root]") === panelRef.current) {
        e.preventDefault();
        activate(hit);
      }
    }
  };

  return (
    <div
      ref={panelRef}
      className="cds-popover-menu"
      data-floating="true"
      data-menu-root={isRoot ? "true" : undefined}
      role="menu"
      aria-label={label}
      style={
        isRoot
          ? { position: "static" }
          : {
              position: "absolute",
              top: -5 + shiftY,
              left: flip ? "auto" : "calc(100% + 2px)",
              right: flip ? "calc(100% + 2px)" : "auto",
              minWidth: searchPlaceholder ? 320 : 176,
            }
      }
      onKeyDown={handleKeyDown}
    >
      {header && <div className="px-2 pt-1.5 pb-1 text-[11.5px] text-ink-muted">{header}</div>}
      {searchPlaceholder && (
        <>
          <input
            type="text"
            className="bg-transparent border-0 outline-none px-2 py-1.5 text-[13px] text-ink-primary placeholder:text-ink-muted"
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="cds-popover-separator" role="separator" />
        </>
      )}
      <div
        className="cds-menu-scroll flex flex-col gap-0.5"
        style={searchPlaceholder ? { maxHeight: 264, overflowY: "auto" } : undefined}
      >
        {visible.map((node, i) => {
          if (!isItem(node)) {
            return node.type === "separator" ? (
              <div key={`sep-${i}`} className="cds-popover-separator" role="separator" />
            ) : (
              <div key={`label-${i}`} className="px-2 pt-1.5 pb-0.5 text-[11.5px] text-ink-muted">
                {node.label}
              </div>
            );
          }
          const hasChildren = Boolean(node.children);
          const role =
            node.switchOn !== undefined
              ? "menuitemcheckbox"
              : node.checked !== undefined
                ? "menuitemradio"
                : "menuitem";
          return (
            <div key={node.id} className="cds-menu-row relative flex flex-col">
              <button
                type="button"
                role={role}
                className="cds-popover-item"
                data-menu-id={node.id}
                data-danger={node.danger ? "true" : undefined}
                data-open={openId === node.id ? "true" : undefined}
                aria-haspopup={hasChildren ? "menu" : undefined}
                aria-expanded={hasChildren ? openId === node.id : undefined}
                aria-checked={node.switchOn ?? node.checked}
                disabled={node.disabled}
                tabIndex={-1}
                onPointerEnter={() => setOpenId(hasChildren ? node.id : null)}
                onClick={() => activate(node)}
              >
                <span className="cds-popover-item-label min-w-0">
                  {node.icon && <Icon name={node.icon} size={14} className="shrink-0" />}
                  <span className="truncate">{node.label}</span>
                </span>
                <span className="flex items-center gap-1.5 shrink-0 text-ink-muted">
                  {node.hint && <span className="text-[12px] max-w-[160px] truncate">{node.hint}</span>}
                  {node.shortcut && <span className="text-[11px] w-3 text-center">{node.shortcut}</span>}
                  {node.checked && <Icon name="check" size={13} className="text-ink-primary" />}
                  {node.switchOn !== undefined && (
                    <span
                      className="relative inline-flex items-center w-7 h-4 rounded-full border border-border-token"
                      style={{
                        background: node.switchOn ? "var(--cds-clay-emphasized)" : "var(--cds-segmented-track)",
                      }}
                    >
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full transition-transform"
                        style={{
                          background: "var(--cds-surface-2)",
                          transform: node.switchOn ? "translateX(14px)" : "translateX(2px)",
                        }}
                      />
                    </span>
                  )}
                  {hasChildren && <Icon name="caret-right" size={11} />}
                </span>
              </button>
              {hasChildren && openId === node.id && (
                <Panel
                  label={node.label}
                  items={node.children!}
                  searchPlaceholder={node.searchPlaceholder}
                  onClose={onClose}
                  onBack={() => {
                    setOpenId(null);
                    panelRef.current
                      ?.querySelector<HTMLElement>(`[data-menu-id="${node.id}"]`)
                      ?.focus();
                  }}
                />
              )}
            </div>
          );
        })}
        {searchPlaceholder && visible.filter(isItem).length === 0 && (
          <div className="px-2 py-2 text-[12.5px] text-ink-muted">No matches</div>
        )}
      </div>
    </div>
  );
}

/** Floating menu with nested submenus, value hints, shortcuts and filterable lists. */
export function NestedMenu({
  label,
  items,
  anchor,
  placement = "bottom-start",
  header,
  searchPlaceholder,
  minWidth = 168,
  onClose,
}: NestedMenuProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    let left = anchor.left;
    let top = anchor.bottom + 4;
    if (placement === "bottom-end") left = anchor.right - width;
    else if (placement === "top-start") top = anchor.top - height - 6;
    else if (placement === "right-start") {
      left = anchor.right + 6;
      top = anchor.top - 4;
    } else if (placement === "point") {
      left = anchor.left;
      top = anchor.top;
    }
    setPos({
      left: Math.max(8, Math.min(left, window.innerWidth - width - 8)),
      top: Math.max(8, Math.min(top, window.innerHeight - height - 8)),
    });
  }, [anchor.left, anchor.top, anchor.right, anchor.bottom, placement]);

  const placed = pos !== null;
  useEffect(() => {
    // The root is hidden until it is placed, and hidden elements cannot take focus.
    if (placed) {
      wrapRef.current?.querySelector<HTMLElement>("input, [role^='menuitem']:not(:disabled)")?.focus();
    }
  }, [placed]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) onClose(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose(true);
      } else if (e.key === "Tab") onClose(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [onClose]);

  return createPortal(
    <div
      ref={wrapRef}
      style={{
        position: "fixed",
        zIndex: 80,
        left: pos?.left ?? 0,
        top: pos?.top ?? 0,
        minWidth,
        visibility: pos ? "visible" : "hidden",
      }}
    >
      <Panel
        label={label}
        items={items}
        header={header}
        searchPlaceholder={searchPlaceholder}
        isRoot
        onClose={onClose}
      />
    </div>,
    document.body
  );
}

interface MenuTriggerProps {
  label: string;
  items: MenuNode[] | (() => MenuNode[]);
  placement?: MenuPlacement;
  header?: string;
  searchPlaceholder?: string;
  minWidth?: number;
  /** Position against the trigger's closest ancestor matching this selector instead of the trigger. */
  anchorClosest?: string;
  /** Take the horizontal edges from this ancestor, e.g. to open beside the whole sidebar. */
  edgeClosest?: string;
  renderTrigger: (props: {
    open: boolean;
    toggle: () => void;
    triggerRef: React.RefObject<HTMLButtonElement | null>;
    ariaProps: { "aria-haspopup": "menu"; "aria-expanded": boolean };
  }) => ReactNode;
}

/** Button-anchored NestedMenu. */
export function MenuTrigger({
  label,
  items,
  placement,
  header,
  searchPlaceholder,
  minWidth,
  anchorClosest,
  edgeClosest,
  renderTrigger,
}: MenuTriggerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closedAtRef = useRef(0);
  const anchorEl = anchorClosest ? triggerRef.current?.closest(anchorClosest) : triggerRef.current;
  const base = open ? (anchorEl ?? triggerRef.current)?.getBoundingClientRect() : undefined;
  const edge = open && edgeClosest ? triggerRef.current?.closest(edgeClosest)?.getBoundingClientRect() : undefined;
  const rect = base && { left: edge?.left ?? base.left, right: edge?.right ?? base.right, top: base.top, bottom: base.bottom };

  return (
    <>
      {renderTrigger({
        open,
        // The outside-press handler closes first; ignore the click that follows it.
        toggle: () => setOpen((v) => (!v && performance.now() - closedAtRef.current < 250 ? v : !v)),
        triggerRef,
        ariaProps: { "aria-haspopup": "menu", "aria-expanded": open },
      })}
      {open && rect && (
        <NestedMenu
          label={label}
          items={typeof items === "function" ? items() : items}
          anchor={rect}
          placement={placement}
          header={header}
          searchPlaceholder={searchPlaceholder}
          minWidth={minWidth}
          onClose={(restoreFocus) => {
            if (!restoreFocus) closedAtRef.current = performance.now();
            setOpen(false);
            if (restoreFocus) requestAnimationFrame(() => triggerRef.current?.focus());
          }}
        />
      )}
    </>
  );
}
