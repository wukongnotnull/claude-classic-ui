import { useEffect, useMemo, useRef, useState } from "react";
import type { Conversation } from "../types";
import { shouldBlockImeEnter } from "../utils/guards";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  onSelectConversation: (id: string) => void;
}

export function CommandPalette({
  open,
  onClose,
  conversations,
  onSelectConversation,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const imeEndRef = useRef(-1000);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches = conversations.filter((conv) => {
      if (!q) return true;
      if (conv.title.toLowerCase().includes(q)) return true;
      return Object.values(conv.nodes).some((n) => n.content.toLowerCase().includes(q));
    });

    const groups: { label: string; items: Conversation[] }[] = [
      { label: "Starred", items: matches.filter((c) => c.starred) },
      { label: "Today", items: matches.filter((c) => !c.starred && c.group === "Today") },
      {
        label: "Previous 7 Days",
        items: matches.filter((c) => !c.starred && c.group === "Previous 7 Days"),
      },
    ].filter((g) => g.items.length > 0);

    const flat = groups.flatMap((g) => g.items);
    return { groups, flat };
  }, [conversations, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const activeItem = grouped.flat[activeIndex] ?? null;

  const handleSelect = (convId: string) => {
    onSelectConversation(convId);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      alignTop
      ariaLabel="Search chats"
      className="cds-command"
      initialFocusRef={inputRef}
    >
      <div className="cds-command-input-row">
        <Icon name="magnifying-glass" size={17} />
        <input
          ref={inputRef}
          className="cds-command-input"
          type="text"
          value={query}
          placeholder="Search chats…"
          role="combobox"
          aria-expanded={true}
          aria-controls="command-search-listbox"
          aria-autocomplete="list"
          aria-activedescendant={activeItem ? `cmd-opt-${activeItem.id}` : undefined}
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          onCompositionEnd={(e) => {
            imeEndRef.current = e.timeStamp;
          }}
          onKeyDown={(e) => {
            if (shouldBlockImeEnter(e, imeEndRef)) return;
            const len = grouped.flat.length;
            if (e.key === "ArrowDown" && len > 0) {
              e.preventDefault();
              setActiveIndex((prev) => (prev + 1) % len);
            } else if (e.key === "ArrowUp" && len > 0) {
              e.preventDefault();
              setActiveIndex((prev) => (prev - 1 + len) % len);
            } else if (e.key === "Enter" && activeItem) {
              e.preventDefault();
              handleSelect(activeItem.id);
            }
          }}
        />
        <span className="cds-kbd">Esc</span>
      </div>

      {grouped.flat.length === 0 ? (
        <div className="cds-empty-state">
          <Icon name="magnifying-glass" size={22} />
          <div className="cds-empty-state__title">No matching chats found</div>
          <div className="cds-empty-state__hint">Try a different keyword or topic</div>
        </div>
      ) : (
        <div
          id="command-search-listbox"
          className="cds-command-list"
          role="listbox"
          aria-label="Chats"
        >
          {grouped.groups.map((group) => (
            <div key={group.label}>
              <div className="cds-sidebar-section" role="presentation">
                {group.label}
              </div>
              {group.items.map((conv) => {
                const idx = grouped.flat.findIndex((c) => c.id === conv.id);
                const selected = idx === activeIndex;
                return (
                  <div
                    key={conv.id}
                    id={`cmd-opt-${conv.id}`}
                    className="cds-session-row"
                    role="option"
                    aria-selected={selected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(conv.id)}
                  >
                    <span className="cds-session-title">{conv.title}</span>
                    {conv.starred && <Icon name="star-fill" size={12} className="text-ink-muted" />}
                    <span className="cds-tabular-nums text-[11px] text-ink-muted">
                      {conv.updatedAt}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </Dialog>
  );
}
