import { useEffect, useMemo, useRef, useState } from "react";
import { LANGUAGE_OPTIONS, type LocaleCode } from "../i18n/languages";
import { useI18n } from "../i18n/I18nContext";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";

interface LanguageDialogProps {
  open: boolean;
  onClose: () => void;
}

export function LanguageDialog({ open, onClose }: LanguageDialogProps) {
  const { locale, setLocale, t } = useI18n();
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const filteredLanguages = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return LANGUAGE_OPTIONS;
    return LANGUAGE_OPTIONS.filter((option) =>
      [option.localName, option.englishName, option.code].some((value) =>
        value.toLocaleLowerCase().includes(needle)
      )
    );
  }, [query]);

  const selectLocale = (nextLocale: LocaleCode) => {
    setLocale(nextLocale);
    onClose();
  };

  const focusOption = (index: number) => {
    if (!filteredLanguages.length) return;
    const normalized = (index + filteredLanguages.length) % filteredLanguages.length;
    optionRefs.current[normalized]?.focus();
  };

  const focusInitialOption = () => {
    const selectedIndex = filteredLanguages.findIndex((option) => option.code === locale);
    focusOption(selectedIndex >= 0 ? selectedIndex : 0);
  };

  const handleOptionKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const grid = event.currentTarget.parentElement;
    const columnCount = grid
      ? Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(" ").length)
      : 1;
    const movement: Record<string, number> = {
      ArrowUp: -columnCount,
      ArrowDown: columnCount,
      ArrowLeft: -1,
      ArrowRight: 1,
    };
    if (event.key in movement) {
      event.preventDefault();
      focusOption(index + movement[event.key]);
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      focusOption(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      focusOption(filteredLanguages.length - 1);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectLocale(filteredLanguages[index].code);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      ariaLabel={t("Choose your language")}
      maxWidth={640}
      initialFocusRef={searchRef}
    >
      <div className="cds-dialog-header">
        <h3 className="cds-dialog-title">{t("Choose your language")}</h3>
        <button
          type="button"
          className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
          aria-label={t("Close")}
          onClick={onClose}
        >
          <Icon name="x" size={15} />
        </button>
      </div>
      <div className="cds-dialog-body flex flex-col gap-4">
        <input
          ref={searchRef}
          type="search"
          className="cds-input w-full"
          placeholder={t("Search languages")}
          aria-label={t("Search languages")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              focusInitialOption();
            }
          }}
        />
        <div
          role="radiogroup"
          aria-label={t("Choose your language")}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5"
        >
          {filteredLanguages.map((option, index) => {
            const selected = option.code === locale;
            return (
              <button
                key={option.code}
                ref={(node) => {
                  optionRefs.current[index] = node;
                }}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`flex min-w-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:shadow-focus focus-visible:outline-none ${
                  selected ? "bg-surface-2" : "hover:bg-surface-2"
                }`}
                onClick={() => selectLocale(option.code)}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-ink-primary">
                    {option.localName}
                  </span>
                  <span className="block truncate text-[12px] text-ink-muted">
                    {option.englishName}
                  </span>
                </span>
                {selected && <Icon name="check" size={15} className="shrink-0 text-clay" />}
              </button>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
