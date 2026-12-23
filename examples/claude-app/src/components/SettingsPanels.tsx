import { useState } from "react";
import { DEFAULT_USER } from "../data/mockData";
import { Icon } from "./Icons";
import { MenuTrigger } from "./NestedMenu";
import { SelectControl, SettingRow, ToggleSwitch } from "./SettingsControls";
import { t } from "../i18n/translate";

// Settings groups mirroring local Claude 19.39161.4. Values are demo data.

function SectionTitle({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return (
    <h3 className={`text-[14px] font-semibold text-ink-primary mb-1 ${first ? "mt-0" : "mt-6"}`}>
      {children}
    </h3>
  );
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="cds-segmented" role="radiogroup" aria-label={t(label)}>
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          role="radio"
          aria-checked={value === opt}
          aria-selected={value === opt}
          className={`cds-segmented__btn ${value === opt ? "active" : ""}`}
          onClick={() => onChange(opt)}
        >
          {t(opt)}
        </button>
      ))}
    </div>
  );
}

const AVATAR_FILLS = ["var(--cds-avatar-bg)", "var(--cds-text-secondary)", "var(--cds-text-muted)"];
const WORK_OPTIONS = [
  "Select",
  "Software engineering",
  "Design",
  "Product management",
  "Research",
  "Writing & content",
  "Other",
] as const;

export function AccountPanel() {
  const [avatar, setAvatar] = useState(0);
  const [greet, setGreet] = useState(true);
  const [work, setWork] = useState<(typeof WORK_OPTIONS)[number]>("Select");

  return (
    <div>
      <SectionTitle first>{t("Profile")}</SectionTitle>
      <SettingRow
        title={t("Avatar")}
        control={
          <button
            type="button"
            className="cds-user-avatar border-0 cursor-pointer"
            style={{ width: 32, height: 32, background: AVATAR_FILLS[avatar] }}
            aria-label={t("Randomize avatar")}
            title={t("Randomize avatar")}
            onClick={() => setAvatar((v) => (v + 1) % AVATAR_FILLS.length)}
          >
            {DEFAULT_USER.initials}
          </button>
        }
      />
      <SettingRow
        title={t("Greet you by name in this app")}
        control={
          <ToggleSwitch checked={greet} label={t("Greet you by name in this app")} onChange={setGreet} />
        }
      />
      <SettingRow
        title={t("What best describes your work?")}
        control={
          <SelectControl
            ariaLabel={t("What best describes your work?")}
            value={work}
            options={WORK_OPTIONS}
            onChange={setWork}
          />
        }
      />
    </div>
  );
}

const USAGE_RANGES = ["This month", "7d", "30d", "90d"] as const;
type UsageRange = (typeof USAGE_RANGES)[number];
const RANGE_SCALE: Record<UsageRange, number> = { "This month": 0.7, "7d": 0.25, "30d": 1, "90d": 2.6 };
const USAGE_BLOCKS = [
  { name: "Chat", input: 1820, output: 2410, cacheRead: 9600, cacheWrite: 1200, searches: 2 },
  { name: "Tasks", input: 444, output: 304, cacheRead: 18013, cacheWrite: 1043, searches: 0 },
  { name: "Code", input: 34280, output: 158370, cacheRead: 2844370, cacheWrite: 247000, searches: 0 },
];
const USAGE_DAYS = [42, 0, 0, 18, 0, 0, 0, 0, 22, 48, 54, 0, 6, 0];
const SERIES_FILL = {
  Chat: "var(--cds-text-muted)",
  Tasks: "var(--cds-text-secondary)",
  Code: "var(--cds-text-primary)",
} as const;

const compact = (n: number) =>
  n >= 10_000
    ? new Intl.NumberFormat(document.documentElement.lang || "en-US", {
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(n)
    : n.toLocaleString(document.documentElement.lang || "en-US");

export function UsagePanel() {
  const [range, setRange] = useState<UsageRange>("30d");
  const scale = RANGE_SCALE[range];

  return (
    <div>
      <div className="flex items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-ink-secondary leading-relaxed m-0">
          {t("Token usage on this device across Claude and Code. Costs aren’t shown — your organization is billed at its own provider rates.")}</p>
        <div className="shrink-0">
          <Segmented label={t("Time range")} value={range} options={USAGE_RANGES} onChange={setRange} />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {USAGE_BLOCKS.map((block) => {
          const rows = [
            ["Input (uncached)", block.input],
            ["Output", block.output],
            ["Cache read", block.cacheRead],
            ["Cache write", block.cacheWrite],
          ] as const;
          return (
            <div key={block.name} className="rounded-xl bg-surface-0 p-3.5">
              <div className="text-[13.5px] text-ink-secondary mb-2">{t(block.name)}</div>
              <div className="text-[12.5px] text-ink-secondary mb-2">
                <span className="text-[14px] font-semibold text-ink-primary tabular-nums">
                  {compact(Math.round((block.input + block.output) * scale))}
                </span>{" "}
                {t("input + output tokens")}</div>
              <dl className="m-0 text-[12.5px] text-ink-secondary">
                {rows.map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-2 leading-[1.6]">
                    <dt className="flex items-center gap-1">
                      {t(label)}
                      <Icon name="info" size={12} className="text-ink-muted" />
                    </dt>
                    <dd className="m-0 tabular-nums">{Math.round(value * scale).toLocaleString(document.documentElement.lang || "en-US")}</dd>
                  </div>
                ))}
              </dl>
              <div className="text-[12.5px] text-ink-secondary mt-2">
                {Math.round(block.searches * scale)} {t("web searches")}</div>
            </div>
          );
        })}
      </div>

      <p className="text-[12.5px] text-ink-secondary leading-relaxed mt-3 mb-5 max-w-[440px]">
        {t("Your provider’s bill covers your whole organization and charges for cached tokens, so it won’t match these totals.")}</p>

      <div className="rounded-xl border border-border-token p-4">
        <div className="text-[14px] font-medium text-ink-primary">{t("Tokens per day")}</div>
        <div className="text-[12.5px] text-ink-secondary mt-1 mb-3">
          {range === "This month"
            ? t("Input and output tokens by tab, this month")
            : t("Input and output tokens by tab, last {days} days", { days: range.replace("d", "") })}
        </div>
        <div className="flex items-center gap-4 text-[12.5px] text-ink-secondary mb-3">
          {(Object.keys(SERIES_FILL) as (keyof typeof SERIES_FILL)[]).map((name) => (
            <span key={name} className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: SERIES_FILL[name] }} />
              {t(name)}
            </span>
          ))}
        </div>
        <div
          className="flex items-end gap-2 h-[140px] border-b border-border-token"
          role="img"
          aria-label={t("Tokens per day bar chart")}
        >
          {USAGE_DAYS.map((v, i) => (
            <span
              key={i}
              className="flex-1 rounded-t-sm"
              style={{ height: `${v * 1.8}%`, background: SERIES_FILL.Code }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export function YourClaudePanel({ onShowToast }: { onShowToast: (msg: string) => void }) {
  const [instructions, setInstructions] = useState("");
  const [memory, setMemory] = useState(true);

  return (
    <div>
      <SectionTitle first>{t("Instructions")}</SectionTitle>
      <label className="block">
        <span className="block text-[13px] text-ink-secondary mt-2 mb-2">
          <span className="sr-only">{t("Instructions for Claude.")}</span>
          {t("Claude will keep these in mind across chats within Anthropic’s guidelines.")}</span>
        <textarea
          className="cds-input w-full resize-none py-2.5 leading-relaxed"
          style={{ height: 72 }}
          aria-label={t("Instructions for Claude")}
          placeholder={t("e.g. keep explanations brief and to the point")}
          value={instructions}
          onChange={(e) => setInstructions(e.target.value)}
        />
      </label>

      <SectionTitle>{t("Memory")}</SectionTitle>
      <SettingRow
        title={t("Use memory in sessions")}
        description={t("Claude will read and update your memories during sessions.")}
        control={<ToggleSwitch checked={memory} label={t("Use memory in sessions")} onChange={setMemory} />}
      />
      <SettingRow
        title={t("Claude’s memory")}
        description={t("View, edit, or delete what’s in memory.")}
        control={
          <button
            type="button"
            className="cds-btn cds-btn--secondary cds-btn--xs"
            onClick={() => onShowToast(t("Memory is empty in this prototype"))}
          >
            {t("Open")}</button>
        }
      />
    </div>
  );
}

const ALERT_STYLES = ["Banners", "Alerts", "Off"] as const;
type AlertStyle = (typeof ALERT_STYLES)[number];
const SOUND_OPTIONS = ["System sound", "None"] as const;

export function NotificationsPanel({
  soundEnabled,
  onSoundEnabledChange,
}: {
  soundEnabled: boolean;
  onSoundEnabledChange: (enabled: boolean) => void;
}) {
  const [styles, setStyles] = useState<Record<string, AlertStyle>>({});
  const [bounce, setBounce] = useState(true);

  return (
    <div>
      <SectionTitle first>{t("On this computer")}</SectionTitle>
      {["Permission requests", "Questions", "Task complete"].map((name) => (
        <SettingRow
          key={name}
          title={name}
          control={
            <SelectControl
              ariaLabel={name}
              value={styles[name] ?? "Banners"}
              options={ALERT_STYLES}
              onChange={(v) => setStyles((prev) => ({ ...prev, [name]: v }))}
            />
          }
        />
      ))}
      <SettingRow
        title={t("Notification sound")}
        control={
          <SelectControl
            ariaLabel={t("Notification sound")}
            value={soundEnabled ? "System sound" : "None"}
            options={SOUND_OPTIONS}
            onChange={(v) => onSoundEnabledChange(v === "System sound")}
          />
        }
      />
      <SettingRow
        title={t("Bounce the Dock icon when Claude needs your attention")}
        control={
          <ToggleSwitch
            checked={bounce}
            label={t("Bounce the Dock icon when Claude needs your attention")}
            onChange={setBounce}
          />
        }
      />
    </div>
  );
}

export function PrivacyPanel() {
  return (
    <div className="text-[13.5px] text-ink-primary leading-relaxed">
      <p className="mt-0 mb-4">
        {t("You’re running Claude through your organization’s own inference provider (localhost:8080). Your conversations are sent there.")}</p>
      <p className="mt-0 mb-2 text-ink-secondary">
        {t("What the app may send to Anthropic (configured by your organization)")}</p>
      <ul className="m-0 pl-5 flex flex-col gap-1">
        <li>{t("Crash reports and error diagnostics, so we can fix bugs")}</li>
        <li>{t("Anonymous usage metrics including usage counts (not conversation content)")}</li>
        <li>{t("Update-check requests, so the app can stay current")}</li>
      </ul>
    </div>
  );
}

const PLUGIN_TYPES = ["All", "Connectors", "Skills"] as const;
const TOOL_MODES = ["Default", "Always ask", "Blocked"] as const;
type ToolMode = (typeof TOOL_MODES)[number];
const INCLUDED_SKILLS = [
  "consolidate-memory",
  "context",
  "docx",
  "explain-usage",
  "frontend-design",
  "pdf",
  "pdf-reading",
  "pptx",
  "setup-claude",
  "xlsx",
];

export function PluginsPanel({ onOpenPlugins }: { onOpenPlugins: () => void }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<(typeof PLUGIN_TYPES)[number]>("All");
  const [toolModes, setToolModes] = useState<Record<string, ToolMode>>({});

  const q = query.trim().toLowerCase();
  const skills = type === "Connectors" ? [] : INCLUDED_SKILLS.filter((name) => !q || name.includes(q));

  return (
    <div>
      <div className="flex items-center gap-2 mb-6">
        <div className="relative flex-1 min-w-0">
          <Icon
            name="magnifying-glass"
            size={14}
            className="text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            className="cds-input w-full text-[13px]"
            style={{ height: 32, paddingLeft: 32 }}
            placeholder={t("Filter your plugins")}
            aria-label={t("Filter your plugins")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <Segmented label={t("Type")} value={type} options={PLUGIN_TYPES} onChange={setType} />
      </div>

      <h3 className="sr-only">{t("Your plugins")}</h3>
      <div className="flex flex-col items-center text-center py-8">
        <Icon name="plug" size={36} className="text-ink-secondary mb-3" />
        <div className="text-[14px] font-medium text-ink-primary">{t("No plugins yet")}</div>
        <p className="text-[13px] text-ink-secondary mt-1 mb-0">
          {t("You can find and add plugins in Plugins.")}{" "}
          <button
            type="button"
            className="bg-transparent border-0 p-0 text-inherit font-inherit underline underline-offset-2 cursor-pointer"
            onClick={onOpenPlugins}
          >
            {t("Open Plugins")}</button>
        </p>
      </div>

      <div className="text-[12.5px] text-ink-secondary mt-4 mb-1">{t("Built-in tools")}</div>
      {(["Web search", "Web fetch"] as const).map((tool) => (
        <SettingRow
          key={tool}
          title={tool}
          control={
            <Segmented
              label={tool}
              value={toolModes[tool] ?? "Default"}
              options={TOOL_MODES}
              onChange={(v) => setToolModes((prev) => ({ ...prev, [tool]: v }))}
            />
          }
        />
      ))}
      <p className="text-[13px] text-ink-secondary mt-2 mb-0">
        {t("A task or session that’s already running may not get a change until it next starts.")}</p>

      <SectionTitle>{t("Active")}</SectionTitle>
      <div className="text-[12.5px] text-ink-secondary mt-3 mb-1">{t("Included")}</div>
      {skills.length === 0 ? (
        <p className="text-[13px] text-ink-muted my-3">{t("No matching plugins")}</p>
      ) : (
        skills.map((name) => (
          <div
            key={name}
            className="flex items-center gap-3 py-2.5 border-b border-border-token last:border-b-0"
          >
            <span className="w-7 h-7 rounded-lg border border-border-token flex items-center justify-center text-ink-secondary shrink-0">
              <Icon name="file-text" size={14} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium text-ink-primary truncate">{name}</span>
              <span className="block text-[12.5px] text-ink-secondary">{t("Skill · From Anthropic")}</span>
            </span>
            <MenuTrigger
              label={t("More actions for {name}", { name })}
              placement="bottom-end"
              minWidth={120}
              items={[{ id: "remove", label: "Remove", disabled: true }]}
              renderTrigger={({ toggle, triggerRef, ariaProps }) => (
                <button
                  ref={triggerRef}
                  type="button"
                  className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
                  aria-label={t("More actions for {name}", { name })}
                  title={t("More actions for {name}", { name })}
                  onClick={toggle}
                  {...ariaProps}
                >
                  <Icon name="dots-three" size={16} />
                </button>
              )}
            />
          </div>
        ))
      )}
    </div>
  );
}

export function ImportExportPanel({ onShowToast }: { onShowToast: (msg: string) => void }) {
  return (
    <SettingRow
      title={t("Import")}
      description={t("To continue chats or work you started on claude.ai, or in an earlier Claude setup, import them here. Each import is a one-time copy and won’t stay in sync.")}
      control={
        <button
          type="button"
          className="cds-btn cds-btn--secondary cds-btn--xs"
          onClick={() => onShowToast(t("Import is not part of this prototype"))}
        >
          {t("Import…")}</button>
      }
    />
  );
}

export function DeveloperPanel({ onShowToast }: { onShowToast: (msg: string) => void }) {
  return (
    <div>
      <SectionTitle first>{t("Local MCP servers")}</SectionTitle>
      <p className="text-[13px] text-ink-secondary mt-1 mb-4">
        {t("Add and manage MCP servers that you’re working on.")}</p>
      <div className="rounded-xl border border-border-token flex flex-col items-center gap-3 py-8">
        <span className="text-[13.5px] text-ink-secondary">{t("No servers added")}</span>
        <button
          type="button"
          className="cds-btn cds-btn--secondary cds-btn--sm"
          onClick={() => onShowToast(t("Config editing is not part of this prototype"))}
        >
          {t("Edit config")}</button>
      </div>
      <a
        className="inline-flex items-center gap-1 text-[13px] text-ink-secondary underline underline-offset-2 mt-4"
        href="https://modelcontextprotocol.io/docs"
        target="_blank"
        rel="noreferrer"
      >
        {t("Developer docs")}<Icon name="arrow-square-out" size={12} />
      </a>
    </div>
  );
}
