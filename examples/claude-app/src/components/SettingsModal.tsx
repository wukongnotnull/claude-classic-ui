import { useEffect, useMemo, useState } from "react";
import { APP_VERSION_LABEL } from "../data/mockData";
import type {
  AppSettingsState,
  FontMode,
  SettingsTabId,
  ThemePreference,
  TranscriptViewMode,
  TranscriptWidth,
} from "../types";
import { Dialog } from "./Dialog";
import { Icon, type IconName } from "./Icons";
import { SelectControl, SettingRow, ToggleSwitch } from "./SettingsControls";
import {
  AccountPanel,
  DeveloperPanel,
  ImportExportPanel,
  NotificationsPanel,
  PluginsPanel,
  PrivacyPanel,
  UsagePanel,
  YourClaudePanel,
} from "./SettingsPanels";
import { t } from "../i18n/translate";

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTabId;
  settings: AppSettingsState;
  onUpdate: <K extends keyof AppSettingsState>(key: K, value: AppSettingsState[K]) => void;
  onClose: () => void;
  onShowToast: (msg: string) => void;
  onOpenPlugins: () => void;
}

interface NavGroup {
  items: { id: SettingsTabId; label: string; icon: IconName; keywords: string[] }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { id: "account", label: "Account", icon: "user", keywords: ["profile", "email", "sign out", "plan"] },
      { id: "usage", label: "Usage", icon: "gauge", keywords: ["limits", "tokens", "quota"] },
    ],
  },
  {
    items: [
      {
        id: "appearance",
        label: "Appearance",
        icon: "palette",
        keywords: ["theme", "light", "dark", "system", "font", "zoom", "width", "accessibility", "motion", "contrast"],
      },
      {
        id: "your-claude",
        label: "Your Claude",
        icon: "call-bell",
        keywords: ["preferences", "profile", "instructions", "memory"],
      },
      {
        id: "notifications",
        label: "Notifications",
        icon: "bell",
        keywords: ["sound", "chime", "alerts", "desktop", "badge"],
      },
      { id: "privacy", label: "Privacy", icon: "shield", keywords: ["data", "retention", "export", "delete"] },
    ],
  },
  {
    items: [
      { id: "plugins", label: "Plugins", icon: "plug", keywords: ["connectors", "skills", "mcp"] },
      {
        id: "code",
        label: "Code",
        icon: "code",
        keywords: [
          "branch",
          "prefix",
          "transcript",
          "worktree",
          "sandbox",
          "pull requests",
          "browser",
          "memory",
          "instructions",
        ],
      },
    ],
  },
  {
    items: [
      {
        id: "desktop-app",
        label: "Desktop app",
        icon: "desktop",
        keywords: ["version", "startup", "menu bar", "awake", "storage", "folder", "trusted", "shortcuts", "focus"],
      },
      {
        id: "import-export",
        label: "Import & export",
        icon: "download-simple",
        keywords: ["backup", "json", "export", "data"],
      },
      {
        id: "developer",
        label: "Developer",
        icon: "wrench",
        keywords: ["diagnostics", "logs", "provider", "window", "focus"],
      },
    ],
  },
];

export function SettingsModal({
  open,
  initialTab = "appearance",
  settings,
  onUpdate,
  onClose,
  onShowToast,
  onOpenPlugins,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setSearch("");
    }
  }, [open, initialTab]);

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({
      items: g.items.filter(
        (i) =>
          t(i.label).toLowerCase().includes(q) ||
          i.keywords.some((keyword) => t(keyword).toLowerCase().includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [search]);

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        ariaLabel={t("Settings")}
        maxWidth={1024}
      >
        <div
          className="flex flex-col"
          style={{ height: "min(696px, calc(100dvh - 90px))" }}
        >
          {/* Top header */}
          <div className="cds-dialog-header py-3.5 px-5">
            <h2 className="cds-dialog-title text-[15.5px]">{t("Settings")}</h2>
            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
              aria-label={t("Close")}
              onClick={onClose}
            >
              <Icon name="x" size={16} />
            </button>
          </div>

          {/* Two-column body matching local Claude 19.39161.4 Settings */}
          <div className="flex flex-1 min-h-0">
            {/* Left sidebar nav */}
            <aside className="w-[216px] shrink-0 border-r border-border-token bg-transparent p-3 flex flex-col gap-3 overflow-y-auto">
              <div className="relative">
                <Icon
                  name="magnifying-glass"
                  size={13}
                  className="text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="text"
                  className="cds-input w-full text-[12.5px]"
                  style={{ height: 30, paddingLeft: 28 }}
                  placeholder={t("Search")}
                  aria-label={t("Search settings")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <nav aria-label={t("Settings sections")} className="flex flex-col gap-3">
                {filteredGroups.map((group, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col gap-0.5 ${
                      idx > 0 ? "pt-2.5 border-t border-border-token" : ""
                    }`}
                  >
                    {group.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="cds-session-row w-full border-0 text-left text-[13px]"
                        style={{ height: 32 }}
                        data-active={activeTab === item.id ? "true" : undefined}
                        aria-current={activeTab === item.id ? "page" : undefined}
                        onClick={() => setActiveTab(item.id)}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon name={item.icon} size={15} className="shrink-0" />
                          <span className="truncate">{t(item.label)}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                ))}
              </nav>
            </aside>

            {/* Right scrollable content */}
            <div className="flex-1 min-w-0 overflow-y-auto px-7 py-5">
              {activeTab === "appearance" && (
                <div>
                  <h3 className="text-[14px] font-semibold text-ink-primary mt-0 mb-1">
                    {t("General")}</h3>
                  <SettingRow
                    title={t("Theme")}
                    control={
                      <div className="cds-segmented" role="radiogroup" aria-label={t("Theme")}>
                        {(
                          [
                            { id: "system", icon: "desktop" },
                            { id: "light", icon: "sun" },
                            { id: "dark", icon: "moon" },
                          ] as { id: ThemePreference; icon: IconName }[]
                        ).map((themeOption) => (
                          <button
                            key={themeOption.id}
                            type="button"
                            role="radio"
                            aria-checked={settings.theme === themeOption.id}
                            aria-selected={settings.theme === themeOption.id}
                            aria-label={t(themeOption.id[0].toUpperCase() + themeOption.id.slice(1))}
                            title={t(themeOption.id[0].toUpperCase() + themeOption.id.slice(1))}
                            className={`cds-segmented__btn px-2 ${settings.theme === themeOption.id ? "active" : ""}`}
                            onClick={() => onUpdate("theme", themeOption.id)}
                          >
                            <Icon name={themeOption.icon} size={15} />
                          </button>
                        ))}
                      </div>
                    }
                  />
                  <SettingRow
                    title={t("Interface font")}
                    description={t("Font for the whole interface — menus, sidebars, and panels.")}
                    control={
                      <SelectControl
                        ariaLabel={t("Interface font")}
                        value={settings.interfaceFont}
                        options={["Default · System", "Warm Sans"] as const}
                        onChange={(v) => onUpdate("interfaceFont", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Response font")}
                    description={t("Three-mode assistant reading voice.")}
                    control={
                      <div className="cds-segmented" role="radiogroup" aria-label={t("Response font")}>
                        {(
                          [
                            { id: "default", label: "Default" },
                            { id: "system", label: "Match system" },
                            { id: "dyslexic", label: "Dyslexic" },
                          ] as { id: FontMode; label: string }[]
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            role="radio"
                            aria-checked={settings.responseFont === opt.id}
                            aria-selected={settings.responseFont === opt.id}
                            className={`cds-segmented__btn ${settings.responseFont === opt.id ? "active" : ""}`}
                            onClick={() => onUpdate("responseFont", opt.id)}
                          >
                            {t(opt.label)}
                          </button>
                        ))}
                      </div>
                    }
                  />
                  <SettingRow
                    title={t("Transcript width")}
                    description={t("How wide the conversation and message box can get.")}
                    control={
                      <SelectControl
                        ariaLabel={t("Transcript width")}
                        value={settings.transcriptWidth}
                        options={["narrow", "wide"] as readonly TranscriptWidth[]}
                        formatLabel={(v) => (v === "narrow" ? t("Narrow") : t("Wide"))}
                        onChange={(v) => onUpdate("transcriptWidth", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Zoom")}
                    control={
                      <SelectControl
                        ariaLabel={t("Zoom")}
                        value={settings.zoom}
                        options={["90%", "100%", "110%", "125%"] as const}
                        onChange={(v) => onUpdate("zoom", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    {t("Accessibility")}</h3>
                  <SettingRow
                    title={t("Motion")}
                    control={
                      <SelectControl
                        ariaLabel={t("Motion")}
                        value={settings.motion}
                        options={["System", "Reduced"] as const}
                        onChange={(v) => onUpdate("motion", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Contrast")}
                    control={
                      <SelectControl
                        ariaLabel={t("Contrast")}
                        value={settings.contrast}
                        options={["System", "Higher"] as const}
                        onChange={(v) => onUpdate("contrast", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Popups")}
                    control={
                      <SelectControl
                        ariaLabel={t("Popups")}
                        value={settings.popups}
                        options={["Auto-dismiss", "Stay open"] as const}
                        onChange={(v) => onUpdate("popups", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Dynamic conversations (virtualization)")}
                    description={t("Screen readers can’t reach unloaded messages.")}
                    control={
                      <ToggleSwitch
                        checked={settings.virtualization}
                        label={t("Dynamic conversations (virtualization)")}
                        onChange={(v) => onUpdate("virtualization", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Scroll to the bottom on send")}
                    description={t("Turn this off to stay where you are reading.")}
                    control={
                      <ToggleSwitch
                        checked={settings.scrollToBottomOnSend}
                        label={t("Scroll to the bottom on send")}
                        onChange={(v) => onUpdate("scrollToBottomOnSend", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Single-key shortcuts")}
                    description={t("Start typing anywhere to write a message, and press / to search a list.")}
                    control={
                      <ToggleSwitch
                        checked={settings.singleKeyShortcuts}
                        label={t("Single-key shortcuts")}
                        onChange={(v) => onUpdate("singleKeyShortcuts", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">{t("Code")}</h3>
                  <SettingRow
                    title={t("Light code theme")}
                    control={
                      <SelectControl
                        ariaLabel={t("Light code theme")}
                        value={settings.lightCodeTheme}
                        options={["Claude Light", "Paper Minimal"] as const}
                        onChange={(v) => onUpdate("lightCodeTheme", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Dark code theme")}
                    control={
                      <SelectControl
                        ariaLabel={t("Dark code theme")}
                        value={settings.darkCodeTheme}
                        options={["Claude Dark", "Warm Charcoal"] as const}
                        onChange={(v) => onUpdate("darkCodeTheme", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Code font")}
                    control={
                      <input
                        type="text"
                        aria-label={t("Code font family")}
                        className="cds-input font-mono text-[12px]"
                        style={{ height: 30, width: 170 }}
                        value={settings.codeFontFamily}
                        onChange={(e) => onUpdate("codeFontFamily", e.target.value)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Code font size")}
                    control={
                      <SelectControl
                        ariaLabel={t("Code font size")}
                        value={settings.codeFontSize}
                        options={["12 px", "Default · 13 px", "14 px"] as const}
                        onChange={(v) => onUpdate("codeFontSize", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">{t("Models")}</h3>
                  <SettingRow
                    title={t("Switch models when a message is flagged")}
                    description={t("When off, Claude stops at the flagged message.")}
                    control={
                      <ToggleSwitch
                        checked={settings.switchModelsOnFlag}
                        label={t("Switch models when a message is flagged")}
                        onChange={(v) => onUpdate("switchModelsOnFlag", v)}
                      />
                    }
                  />
                </div>
              )}

              {activeTab === "code" && (
                <div>
                  <h3 className="text-[14px] font-semibold text-ink-primary mt-0 mb-1">
                    {t("Your setup")}</h3>
                  <SettingRow
                    title={t("Personal instructions")}
                    badge="Local only"
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast(t("Opened local instructions editor"))}
                      >
                        {t("Edit")}</button>
                    }
                  />
                  <SettingRow
                    title={t("Auto memory")}
                    badge="Local only"
                    description={t("Claude saves and uses notes on this computer, including in the terminal.")}
                    control={
                      <ToggleSwitch
                        checked={settings.autoMemory}
                        label={t("Auto memory")}
                        onChange={(v) => onUpdate("autoMemory", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Output style")}
                    control={
                      <SelectControl
                        ariaLabel={t("Output style")}
                        value={settings.outputStyle}
                        options={["Default", "Concise", "Explanatory"] as const}
                        onChange={(v) => onUpdate("outputStyle", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="settings.json"
                    badge="Local only"
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast(t("Opened settings.json preview"))}
                      >
                        {t("Edit")}</button>
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    {t("Claude Code")}</h3>
                  <SettingRow
                    title={t("Branch prefix")}
                    control={
                      <input
                        type="text"
                        aria-label={t("Branch prefix")}
                        className="cds-input font-mono text-[12.5px]"
                        style={{ height: 30, width: 150 }}
                        value={settings.branchPrefix}
                        onChange={(e) => onUpdate("branchPrefix", e.target.value)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Default transcript view")}
                    control={
                      <div
                        className="cds-segmented"
                        role="radiogroup"
                        aria-label={t("Default transcript view")}
                      >
                        {(["normal", "focus", "thinking", "verbose"] as TranscriptViewMode[]).map(
                          (v) => (
                            <button
                              key={v}
                              type="button"
                              role="radio"
                              aria-checked={settings.defaultTranscriptView === v}
                              aria-selected={settings.defaultTranscriptView === v}
                              className={`cds-segmented__btn capitalize ${settings.defaultTranscriptView === v ? "active" : ""}`}
                              onClick={() => onUpdate("defaultTranscriptView", v)}
                            >
                              {t(v[0].toUpperCase() + v.slice(1))}
                            </button>
                          )
                        )}
                      </div>
                    }
                  />
                  <SettingRow
                    title={t("Code theme and font")}
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => setActiveTab("appearance")}
                      >
                        {t("Open Appearance")}</button>
                    }
                  />
                  <SettingRow
                    title={t("Dynamic workflows")}
                    badge="Local only"
                    description={t("Let Claude run several agents at once on complex tasks. Uses more tokens.")}
                    control={
                      <ToggleSwitch
                        checked={settings.dynamicWorkflows}
                        label={t("Dynamic workflows")}
                        onChange={(v) => onUpdate("dynamicWorkflows", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Prompt suggestions")}
                    badge="Local only"
                    description={t("Uses a few more tokens.")}
                    control={
                      <ToggleSwitch
                        checked={settings.promptSuggestions}
                        label={t("Prompt suggestions")}
                        onChange={(v) => onUpdate("promptSuggestions", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Summary and next steps")}
                    badge="Local only"
                    control={
                      <ToggleSwitch
                        checked={settings.summaryAndNextSteps}
                        label={t("Summary and next steps")}
                        onChange={(v) => onUpdate("summaryAndNextSteps", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("When you ask for an unrelated task")}
                    badge="Local only"
                    control={
                      <SelectControl
                        ariaLabel={t("When you ask for an unrelated task")}
                        value={settings.unrelatedTaskBehavior}
                        options={["Ask me", "Start new session", "Stay here"] as const}
                        onChange={(v) => onUpdate("unrelatedTaskBehavior", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    {t("Pull requests")}</h3>
                  <SettingRow
                    title={t("Auto-fix pull requests")}
                    description={t("Claude pushes fixes and may post comments on your behalf.")}
                    control={
                      <ToggleSwitch
                        checked={settings.autoFixPRs}
                        label={t("Auto-fix pull requests")}
                        onChange={(v) => onUpdate("autoFixPRs", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Auto-archive sessions after PR merge or close")}
                    description={t("Can delete files Git doesn’t track.")}
                    control={
                      <ToggleSwitch
                        checked={settings.autoArchiveAfterPR}
                        label={t("Auto-archive sessions after PR merge or close")}
                        onChange={(v) => onUpdate("autoArchiveAfterPR", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    {t("Tools Claude can use")}</h3>
                  <SettingRow
                    title={t("Let Claude use the built-in browser")}
                    description={t("Let Claude run your dev servers and check its changes in a live preview.")}
                    control={
                      <ToggleSwitch
                        checked={settings.builtInBrowser}
                        label={t("Let Claude use the built-in browser")}
                        onChange={(v) => onUpdate("builtInBrowser", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Auto-open files Claude writes")}
                    control={
                      <ToggleSwitch
                        checked={settings.autoOpenWrittenFiles}
                        label={t("Auto-open files Claude writes")}
                        onChange={(v) => onUpdate("autoOpenWrittenFiles", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Keep cookies")}
                    description={t("Sessions in the same folder share saved logins.")}
                    control={
                      <SelectControl
                        ariaLabel={t("Keep cookies")}
                        value={settings.keepCookies}
                        options={["Until quit", "Session only", "Always"] as const}
                        onChange={(v) => onUpdate("keepCookies", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    {t("Local development")}</h3>
                  <SettingRow
                    title={t("Worktree location")}
                    control={
                      <SelectControl
                        ariaLabel={t("Worktree location")}
                        value={settings.worktreeLocation}
                        options={["Inside project", "Sibling directory"] as const}
                        onChange={(v) => onUpdate("worktreeLocation", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Strict sandbox mode")}
                    description={t("Block commands that can’t run in the sandbox instead of asking.")}
                    control={
                      <ToggleSwitch
                        checked={settings.strictSandbox}
                        label={t("Strict sandbox mode")}
                        onChange={(v) => onUpdate("strictSandbox", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">{t("Sleep")}</h3>
                  <SettingRow
                    title={t("Keep computer awake for Claude Code")}
                    description={t("Closing the lid still puts it to sleep.")}
                    control={
                      <SelectControl
                        ariaLabel={t("Keep computer awake for Claude Code")}
                        value={settings.keepAwakeForCode}
                        options={["While working", "Always", "Never"] as const}
                        onChange={(v) => onUpdate("keepAwakeForCode", v)}
                      />
                    }
                  />
                </div>
              )}

              {activeTab === "desktop-app" && (
                <div>
                  <h3 className="text-[14px] font-semibold text-ink-primary mt-0 mb-1">
                    {t("Desktop app")}</h3>
                  <SettingRow
                    title={t("Desktop app version")}
                    control={
                      <span className="text-[13px] font-mono text-ink-secondary tabular-nums">
                        {APP_VERSION_LABEL}
                      </span>
                    }
                  />
                  <SettingRow
                    title={t("Run on startup")}
                    control={
                      <ToggleSwitch
                        checked={settings.runOnStartup}
                        label={t("Run on startup")}
                        onChange={(v) => onUpdate("runOnStartup", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Message Claude from anywhere")}
                    control={
                      <SelectControl
                        ariaLabel={t("Message Claude from anywhere")}
                        value={settings.messageAnywhereShortcut}
                        options={["Tap Option twice", "Option + Space", "Off"] as const}
                        onChange={(v) => onUpdate("messageAnywhereShortcut", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Keyboard shortcuts")}
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast(t("⌘N New · ⌘K Search · ⌘, Settings"))}
                      >
                        {t("Manage")}</button>
                    }
                  />
                  <SettingRow
                    title={t("Show Claude in the menu bar")}
                    control={
                      <ToggleSwitch
                        checked={settings.showInMenuBar}
                        label={t("Show Claude in the menu bar")}
                        onChange={(v) => onUpdate("showInMenuBar", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Keep computer awake")}
                    description={t("Closing the lid still puts it to sleep.")}
                    control={
                      <ToggleSwitch
                        checked={settings.keepComputerAwake}
                        label={t("Keep computer awake")}
                        onChange={(v) => onUpdate("keepComputerAwake", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Pause downloads on low-data networks")}
                    control={
                      <ToggleSwitch
                        checked={settings.pauseDownloadsLowData}
                        label={t("Pause downloads on low-data networks")}
                        onChange={(v) => onUpdate("pauseDownloadsLowData", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Ask where to save downloads")}
                    control={
                      <ToggleSwitch
                        checked={settings.askWhereToSaveDownloads}
                        label={t("Ask where to save downloads")}
                        onChange={(v) => onUpdate("askWhereToSaveDownloads", v)}
                      />
                    }
                  />
                  <SettingRow
                    title={t("Space Claude uses on this computer")}
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast(t("Storage breakdown is not part of this prototype"))}
                      >
                        {t("Manage")}</button>
                    }
                  />
                  <SettingRow
                    title={t("Storage folder")}
                    description={t("Your artifacts and scheduled tasks are stored at {folder}.", { folder: settings.storageFolder })}
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast(t("Storage folder: {folder}", { folder: settings.storageFolder }))}
                      >
                        {t("Change")}</button>
                    }
                  />
                  <SettingRow
                    title={t("Trusted folders")}
                    description={t("Claude can use everything in these folders.")}
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast(t("2 trusted folders configured"))}
                      >
                        {t("Manage")}</button>
                    }
                  />
                </div>
              )}

              {activeTab === "account" && <AccountPanel />}
              {activeTab === "usage" && <UsagePanel />}
              {activeTab === "your-claude" && <YourClaudePanel onShowToast={onShowToast} />}
              {activeTab === "notifications" && (
                <NotificationsPanel
                  soundEnabled={settings.soundEnabled}
                  onSoundEnabledChange={(v) => onUpdate("soundEnabled", v)}
                />
              )}
              {activeTab === "privacy" && <PrivacyPanel />}
              {activeTab === "plugins" && <PluginsPanel onOpenPlugins={onOpenPlugins} />}
              {activeTab === "import-export" && <ImportExportPanel onShowToast={onShowToast} />}
              {activeTab === "developer" && <DeveloperPanel onShowToast={onShowToast} />}
            </div>
          </div>
        </div>
      </Dialog>

    </>
  );
}
