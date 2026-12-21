import { useMemo, useState } from "react";
import { SCHEDULED_TEMPLATES } from "../data/mockData";
import type { ScheduledTaskItem } from "../types";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";
import { PopoverMenu } from "./PopoverMenu";

interface ScheduledViewProps {
  tasks: ScheduledTaskItem[];
  onAddTask: (task: Omit<ScheduledTaskItem, "id">) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export function ScheduledView({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}: ScheduledViewProps) {
  const [tab, setTab] = useState<"yours" | "templates">("yours");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filterEnabled, setFilterEnabled] = useState<"all" | "enabled">("all");
  const [sortBy, setSortBy] = useState<"recent" | "title">("recent");
  const [manualOpen, setManualOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftDesc, setDraftDesc] = useState("");
  const [draftSchedule, setDraftSchedule] = useState("Weekdays at 9:00 AM");

  const visibleTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = tasks.filter((t) => {
      if (filterEnabled === "enabled" && !t.enabled) return false;
      return (
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.schedule.toLowerCase().includes(q)
      );
    });
    if (sortBy === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [tasks, query, filterEnabled, sortBy]);

  const visibleTemplates = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCHEDULED_TEMPLATES.filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.schedule.toLowerCase().includes(q)
    );
  }, [query]);

  const adoptTemplate = (tpl: ScheduledTaskItem) => {
    onAddTask({
      title: tpl.title,
      description: tpl.description,
      schedule: tpl.schedule,
      icon: tpl.icon,
      enabled: true,
    });
    setTab("yours");
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-10 py-8">
      <div className="max-w-[920px] mx-auto">
        <h1 className="font-prose text-[26px] font-medium text-ink-primary mt-0 mb-5">
          Scheduled tasks
        </h1>

        {/* Sub-header tabs & toolbar matching local Claude 19.39161.4 */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-border-token mb-7">
          <div role="tablist" aria-label="Scheduled tasks view" className="flex items-center gap-5">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "yours"}
              className={`bg-transparent border-0 pb-1.5 -mb-3.5 text-[14px] cursor-pointer transition-colors ${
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
              Yours
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "templates"}
              className={`bg-transparent border-0 pb-1.5 -mb-3.5 text-[14px] cursor-pointer transition-colors ${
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
              Templates
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {searchOpen ? (
              <input
                type="text"
                className="cds-input"
                style={{ width: 190, height: 32 }}
                placeholder="Search tasks..."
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
                aria-label="Search scheduled tasks"
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="magnifying-glass" size={15} />
              </button>
            )}

            <PopoverMenu<"all" | "enabled">
              menuLabel="Filter scheduled tasks"
              alignRight
              dropDown
              selectedValue={filterEnabled}
              options={[
                { value: "all", label: "All tasks" },
                { value: "enabled", label: "Active only" },
              ]}
              onSelect={setFilterEnabled}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label="Filter scheduled tasks"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="sliders-horizontal" size={15} />
                </button>
              )}
            />

            <PopoverMenu<"recent" | "title">
              menuLabel="Sort scheduled tasks"
              alignRight
              dropDown
              selectedValue={sortBy}
              options={[
                { value: "recent", label: "Recently created" },
                { value: "title", label: "Title (A–Z)" },
              ]}
              onSelect={setSortBy}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label="Sort scheduled tasks"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="clock" size={15} />
                </button>
              )}
            />

            <PopoverMenu<"manual" | "template">
              menuLabel="New task"
              alignRight
              dropDown
              mode="action"
              options={[
                { value: "manual", label: "Set up manually", icon: "plus" },
                { value: "template", label: "Browse templates", icon: "sparkle" },
              ]}
              onSelect={(v) => {
                if (v === "manual") setManualOpen(true);
                else setTab("templates");
              }}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--strong cds-btn--sm"
                  onClick={toggle}
                  {...ariaProps}
                >
                  <span>New task</span>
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
                <div className="w-14 h-14 rounded-full border border-border-token bg-surface-0 flex items-center justify-center text-ink-primary mb-4">
                  <Icon name="clock" size={28} />
                </div>
                <p className="text-[14px] text-ink-secondary mt-0 mb-3">
                  No scheduled tasks yet.
                </p>
                <button
                  type="button"
                  className="cds-btn cds-btn--secondary cds-btn--sm"
                  onClick={() => setManualOpen(true)}
                >
                  Set up manually
                </button>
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
                        {task.enabled ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        className="cds-btn cds-btn--ghost cds-btn--xs cds-btn--icon"
                        aria-label={`Delete ${task.title}`}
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

      {/* Manual task setup dialog */}
      <Dialog
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        ariaLabel="Set up scheduled task"
        maxWidth={460}
      >
        <div className="cds-dialog-header">
          <h3 className="cds-dialog-title">New scheduled task</h3>
          <button
            type="button"
            className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
            aria-label="Close"
            onClick={() => setManualOpen(false)}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div className="cds-dialog-body flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-secondary">Task name</span>
            <input
              type="text"
              className="cds-input"
              placeholder="e.g. Morning standup digest"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-secondary">Prompt</span>
            <textarea
              className="cds-user-edit-input"
              rows={3}
              placeholder="What should Claude run on this schedule?"
              value={draftDesc}
              onChange={(e) => setDraftDesc(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-ink-secondary">Cadence</span>
            <input
              type="text"
              className="cds-input"
              value={draftSchedule}
              onChange={(e) => setDraftSchedule(e.target.value)}
            />
          </label>
        </div>
        <div className="cds-dialog-footer">
          <button
            type="button"
            className="cds-btn cds-btn--secondary"
            onClick={() => setManualOpen(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--strong"
            disabled={!draftTitle.trim()}
            onClick={() => {
              if (!draftTitle.trim()) return;
              onAddTask({
                title: draftTitle.trim(),
                description: draftDesc.trim() || "Custom scheduled prompt.",
                schedule: draftSchedule.trim() || "Daily at 9:00 AM",
                icon: "clock",
                enabled: true,
              });
              setDraftTitle("");
              setDraftDesc("");
              setManualOpen(false);
              setTab("yours");
            }}
          >
            Create task
          </button>
        </div>
      </Dialog>
    </div>
  );
}
