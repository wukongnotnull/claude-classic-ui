import { useMemo, useState } from "react";
import { SCHEDULED_TEMPLATES } from "../data/mockData";
import type { ScheduledTaskItem } from "../types";
import { Icon } from "./Icons";
import { MenuTrigger } from "./NestedMenu";
import { PopoverMenu } from "./PopoverMenu";
import { useI18n } from "../i18n/I18nContext";
import { t } from "../i18n/translate";

const TASK_STATUSES = ["All", "Active", "Paused", "Turned off automatically", "On hold"] as const;
type TaskStatus = (typeof TASK_STATUSES)[number];

interface ScheduledViewProps {
  tasks: ScheduledTaskItem[];
  onAddTask: (task: Omit<ScheduledTaskItem, "id">) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onNewTask: (kind: "claude" | "manual") => void;
}

export function ScheduledView({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onNewTask,
}: ScheduledViewProps) {
  const { locale, localizeScheduledTasks } = useI18n();
  const [tab, setTab] = useState<"yours" | "templates">("yours");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filterEnabled, setFilterEnabled] = useState<TaskStatus>("All");
  const [sortBy, setSortBy] = useState<"Next run" | "Name">("Next run");
  const [includeCompleted, setIncludeCompleted] = useState(false);

  const visibleTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tasks.filter((task) => {
      if (filterEnabled === "Active" && !task.enabled) return false;
      if (filterEnabled === "Paused" && task.enabled) return false;
      if (filterEnabled === "Turned off automatically" || filterEnabled === "On hold") return false;
      return (
        !q ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        task.schedule.toLowerCase().includes(q)
      );
    });
    if (sortBy === "Name") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [tasks, query, filterEnabled, sortBy]);

  const localizedTemplates = useMemo(
    () => localizeScheduledTasks(SCHEDULED_TEMPLATES),
    [locale, localizeScheduledTasks]
  );

  const visibleTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return localizedTemplates.filter(
      (task) =>
        !q ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        task.schedule.toLowerCase().includes(q)
    );
  }, [localizedTemplates, query]);

  const adoptTemplate = (tpl: ScheduledTaskItem) => {
    const canonical = SCHEDULED_TEMPLATES.find((item) => item.id === tpl.id) ?? tpl;
    onAddTask({
      title: canonical.title,
      description: canonical.description,
      schedule: canonical.schedule,
      icon: canonical.icon,
      enabled: true,
    });
    setTab("yours");
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-8 pt-2 pb-8">
      <div className="max-w-[1000px] mx-auto">
        <h1 className="font-prose text-[26px] font-medium text-ink-primary mt-0 mb-5">
          {t("Scheduled tasks")}</h1>

        {/* Sub-header tabs & toolbar matching local Claude 19.39161.4 */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
          <div role="tablist" aria-label={t("Scheduled tasks view")} className="flex items-center gap-5">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "yours"}
              className={`bg-transparent border-0 pb-1.5 text-[14px] cursor-pointer transition-colors ${
                tab === "yours"
                  ? "text-ink-primary font-medium border-b-2 border-ink-primary"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
              style={
                tab === "yours"
                  ? { borderBottom: "2px solid var(--cds-text-primary)" }
                  : { borderBottom: "2px solid transparent" }
              }
              onClick={() => setTab("yours")}
            >
              {t("Yours")}</button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "templates"}
              className={`bg-transparent border-0 pb-1.5 text-[14px] cursor-pointer transition-colors ${
                tab === "templates"
                  ? "text-ink-primary font-medium"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
              style={
                tab === "templates"
                  ? { borderBottom: "2px solid var(--cds-text-primary)" }
                  : { borderBottom: "2px solid transparent" }
              }
              onClick={() => setTab("templates")}
            >
              {t("Templates")}</button>
          </div>

          <div className="flex items-center gap-1.5">
            {searchOpen ? (
              <input
                type="text"
                className="cds-input"
                style={{ width: 190, height: 32 }}
                placeholder={t("Search tasks...")}
                value={query}
                autoFocus
                onChange={(e) => setQuery(e.target.value)}
                onBlur={() => {
                  if (!query) setSearchOpen(false);
                }}
              />
            ) : (
              <button
                type="button"
                className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                aria-label={t("Search scheduled tasks")}
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="magnifying-glass" size={15} />
              </button>
            )}

            <PopoverMenu<TaskStatus>
              menuLabel="Filter scheduled tasks"
              alignRight
              dropDown
              selectedValue={filterEnabled}
              options={TASK_STATUSES.map((value) => ({ value, label: value }))}
              onSelect={setFilterEnabled}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label={t("Filter scheduled tasks")}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="funnel-simple" size={15} />
                </button>
              )}
            />

            <MenuTrigger
              label={t("Sort scheduled tasks")}
              placement="bottom-end"
              items={[
                { id: "next-run", label: "Next run", checked: sortBy === "Next run", onSelect: () => setSortBy("Next run") },
                { id: "name", label: "Name", checked: sortBy === "Name", onSelect: () => setSortBy("Name") },
                { type: "separator" },
                {
                  id: "completed",
                  label: "Include completed",
                  checked: includeCompleted,
                  onSelect: () => setIncludeCompleted((v) => !v),
                },
              ]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label={t("Sort scheduled tasks")}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="arrows-down-up" size={15} />
                </button>
              )}
            />

            <PopoverMenu<"claude" | "manual">
              menuLabel="New task"
              alignRight
              dropDown
              mode="action"
              options={[
                { value: "claude", label: "Create with Claude", icon: "chat-circle" },
                { value: "manual", label: "Set up manually", icon: "gear" },
              ]}
              onSelect={onNewTask}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--strong cds-btn--sm"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <span>{t("New task")}</span>
                  <Icon name="caret-down" size={12} />
                </button>
              )}
            />
          </div>
        </div>

        {/* Yours tab */}
        {tab === "yours" && (
          <div>
            {visibleTasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Icon name="clock" size={56} className="text-ink-primary mb-4" />
                <p className="text-[14px] text-ink-secondary mt-0 mb-3">
                  {t("No scheduled tasks yet.")}</p>
                <button
                  type="button"
                  className="cds-btn cds-btn--secondary cds-btn--sm"
                  onClick={() => onNewTask("manual")}
                >
                  {t("Set up manually")}</button>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 mb-8">
                {visibleTasks.map((task) => (
                  <div
                    key={task.id}
                    className="flex items-center justify-between gap-4 p-4 rounded-xl border border-border-token bg-surface-0"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-lg bg-surface-2 border border-border-token flex items-center justify-center text-ink-secondary shrink-0">
                        <Icon name={task.icon} size={17} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-ink-primary">
                          {task.title}
                        </div>
                        <p className="text-[13px] text-ink-secondary mt-0.5 mb-1">
                          {task.description}
                        </p>
                        <div className="inline-flex items-center gap-1.5 text-[12px] text-ink-muted">
                          <Icon name="clock" size={12} />
                          <span>{task.schedule}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        className={`cds-btn cds-btn--xs ${
                          task.enabled ? "cds-btn--strong" : "cds-btn--secondary"
                        }`}
                        onClick={() => onToggleTask(task.id)}
                      >
                        {task.enabled ? t("Active") : t("Paused")}
                      </button>
                      <button
                        type="button"
                        className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                        aria-label={t("Delete {title}", { title: task.title })}
                        onClick={() => onDeleteTask(task.id)}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Wavy editorial divider matching local Claude 19.39161.4 */}
            <div className="my-8 overflow-hidden text-ink-muted" aria-hidden="true">
              <svg
                width="100%"
                height="8"
                viewBox="0 0 920 8"
                preserveAspectRatio="none"
                fill="none"
              >
                <path
                  d="M0 4 Q 10 1, 20 4 T 40 4 T 60 4 T 80 4 T 100 4 T 120 4 T 140 4 T 160 4 T 180 4 T 200 4 T 220 4 T 240 4 T 260 4 T 280 4 T 300 4 T 320 4 T 340 4 T 360 4 T 380 4 T 400 4 T 420 4 T 440 4 T 460 4 T 480 4 T 500 4 T 520 4 T 540 4 T 560 4 T 580 4 T 600 4 T 620 4 T 640 4 T 660 4 T 680 4 T 700 4 T 720 4 T 740 4 T 760 4 T 780 4 T 800 4 T 820 4 T 840 4 T 860 4 T 880 4 T 900 4 T 920 4"
                  stroke="var(--cds-border)"
                  strokeWidth="1.2"
                />
              </svg>
            </div>
          </div>
        )}

        {/* 6 official preset template cards (shown below divider in Yours, or full view in Templates) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {visibleTemplates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              className="group flex items-start gap-3.5 p-3 -m-3 rounded-xl text-left bg-transparent border border-transparent hover:bg-surface-0 hover:border-border-token transition-colors cursor-pointer"
              onClick={() => adoptTemplate(tpl)}
            >
              <span className="w-9 h-9 rounded-lg bg-surface-0 border border-border-token flex items-center justify-center text-ink-secondary shrink-0 mt-0.5">
                <Icon name={tpl.icon} size={17} />
              </span>
              <span className="flex flex-col min-w-0">
                <span className="text-[14px] font-medium text-ink-primary">
                  {tpl.title}
                </span>
                <span className="text-[13px] text-ink-secondary leading-relaxed mt-0.5">
                  {tpl.description}
                </span>
                <span className="inline-flex items-center gap-1.5 text-[12px] text-ink-muted mt-1.5">
                  <Icon name="clock" size={12} />
                  <span>{tpl.schedule}</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
