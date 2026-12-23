import { useState } from "react";
import type { ScheduledTaskItem } from "../types";
import { Icon } from "./Icons";
import { SelectControl } from "./SettingsControls";
import { t } from "../i18n/translate";

interface ScheduledTaskFormProps {
  folders: string[];
  onCancel: () => void;
  onCreate: (task: Omit<ScheduledTaskItem, "id">) => void;
}

const FREQUENCIES = ["Hourly", "Daily", "Weekdays", "Weekly"] as const;
const PERMISSIONS = ["Manual", "Accept edits", "Auto"] as const;
const MODELS = ["Default", "Claude Sonnet 4", "Claude Opus 4", "Claude Haiku 4"] as const;

const formatTime = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  const date = new Date(2024, 0, 1, h, m);
  return new Intl.DateTimeFormat(document.documentElement.lang || "en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
};

// "New local scheduled task" page from local Claude 19.39161.4 (Code mode).
export function ScheduledTaskForm({ folders, onCancel, onCreate }: ScheduledTaskFormProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [folder, setFolder] = useState("Select folder");
  const [permissions, setPermissions] = useState<(typeof PERMISSIONS)[number]>("Manual");
  const [model, setModel] = useState<(typeof MODELS)[number]>("Default");
  const [frequency, setFrequency] = useState<(typeof FREQUENCIES)[number]>("Daily");
  const [time, setTime] = useState("09:00");

  const canCreate = Boolean(name.trim() && description.trim());
  const required = (
    <span aria-hidden="true" className="text-danger">
      {" "}
      *
    </span>
  );

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-10 py-8">
      <form
        className="max-w-[680px] mx-auto flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canCreate) return;
          onCreate({
            title: name.trim(),
            description: description.trim(),
            schedule:
              frequency === "Hourly"
                ? t("Hourly")
                : t("{frequency} at {time}", {
                    frequency: frequency === "Weekly" ? t("Every week") : t(frequency),
                    time: formatTime(time),
                  }),
            icon: "clock",
            enabled: true,
          });
        }}
      >
        <div className="flex items-center gap-2.5 rounded-xl border border-border-token px-4 py-3 text-[13.5px] text-ink-primary">
          <Icon name="info" size={15} className="text-ink-secondary shrink-0" />
          <span>{t("Local scheduled tasks only run while your computer is awake and online.")}</span>
        </div>

        <label className="flex flex-col gap-2 text-[13.5px] text-ink-primary">
          <span>{t("Name")}{required}</span>
          <input
            type="text"
            className="cds-input"
            required
            placeholder="daily-code-review"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="flex flex-col gap-2 text-[13.5px] text-ink-primary">
          <span>{t("Description")}{required}</span>
          <input
            type="text"
            className="cds-input"
            required
            placeholder={t("Review yesterday's commits and flag anything concerning")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        <div className="flex flex-col gap-2 text-[13.5px] text-ink-primary">
          <label htmlFor="task-instructions">{t("Instructions")}</label>
          <textarea
            id="task-instructions"
            className="cds-input resize-none py-2.5 leading-relaxed"
            style={{ height: 120 }}
            placeholder={t("Look at the commits from the last 24 hours. Summarize what changed, call out any risky patterns or missing tests, and note anything worth following up on.")}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <SelectControl
              ariaLabel={t("Folder")}
              value={folder}
              options={["Select folder", ...folders]}
              onChange={setFolder}
            />
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-ink-muted">
                <input type="checkbox" disabled />
                {t("Worktree")}</label>
              <SelectControl
                ariaLabel={t("Permissions")}
                value={permissions}
                options={PERMISSIONS}
                onChange={setPermissions}
              />
              <SelectControl ariaLabel={t("Model")} value={model} options={MODELS} onChange={setModel} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 text-[13.5px] text-ink-primary">
          <span>{t("Schedule")}</span>
          <div className="flex items-center gap-2">
            <SelectControl
              ariaLabel={t("Frequency")}
              filled
              value={frequency}
              options={FREQUENCIES}
              onChange={setFrequency}
            />
            {frequency !== "Hourly" && (
              <input
                type="time"
                className="cds-input tabular-nums"
                style={{ width: 132, height: 30 }}
                aria-label={t("Time")}
                value={time}
                onChange={(e) => setTime(e.target.value || "09:00")}
              />
            )}
            <span className="text-[12.5px] text-ink-secondary">
              {`GMT${new Date().getTimezoneOffset() <= 0 ? "+" : "-"}${Math.abs(new Date().getTimezoneOffset() / 60)}`}
            </span>
          </div>
          <p className="text-[12.5px] text-ink-secondary m-0">
            {t("Scheduled tasks use a randomized delay of several minutes for server performance.")}</p>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" className="cds-btn cds-btn--secondary cds-btn--sm" onClick={onCancel}>
            {t("Cancel")}</button>
          <button type="submit" className="cds-btn cds-btn--strong cds-btn--sm" disabled={!canCreate}>
            {t("Create")}</button>
        </div>
      </form>
    </div>
  );
}
