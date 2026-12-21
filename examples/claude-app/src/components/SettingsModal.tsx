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
  items: { id: SettingsTabId; label: string; icon: IconName; keywords: string }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { id: "account", label: "Account", icon: "user", keywords: "profile email sign out plan" },
      { id: "usage", label: "Usage", icon: "clock", keywords: "limits tokens quota" },
    ],
  },
  {
    items: [
      {
        id: "appearance",
        label: "Appearance",
        icon: "sliders-horizontal",
        keywords: "theme light dark system font zoom width accessibility motion contrast",
      },
      {
        id: "your-claude",
        label: "Your Claude",
        icon: "sparkle",
        keywords: "preferences profile instructions memory",
      },
      {
        id: "notifications",
        label: "Notifications",
        icon: "info",
        keywords: "sound chime alerts desktop badge",
      },
      { id: "privacy", label: "Privacy", icon: "lock", keywords: "data retention export delete" },
    ],
  },
  {
    items: [
      { id: "plugins", label: "Plugins", icon: "link", keywords: "connectors skills mcp" },
      {
        id: "code",
        label: "Code",
        icon: "code",
        keywords:
          "branch prefix transcript worktree sandbox pull requests browser memory instructions",
      },
    ],
  },
  {
    items: [
      {
        id: "desktop-app",
        label: "Desktop app",
        icon: "cube",
        keywords: "version startup menu bar awake storage folder trusted shortcuts focus",
      },
      {
        id: "import-export",
        label: "Import & export",
        icon: "download-simple",
        keywords: "backup json export data",
      },
      {
        id: "developer",
        label: "Developer",
        icon: "gear",
        keywords: "diagnostics logs provider window focus",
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
        (i) => i.label.toLowerCase().includes(q) || i.keywords.includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [search]);

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        ariaLabel="Settings"
        maxWidth={1024}
      >
        <div
          className="flex flex-col"
          style={{ height: "min(696px, calc(100dvh - 90px))" }}
        >
          {/* Top header */}
          <div className="cds-dialog-header py-3.5 px-5">
            <h2 className="cds-dialog-title text-[15.5px]">Settings</h2>
            <button
              type="button"
              className="cds-btn cds-btn--ghost cds-btn--sm cds-btn--icon"
              aria-label="Close"
              onClick={onClose}
            >
              <Icon name="x" size={16} />
            </button>
          </div>

          {/* Two-column body matching local Claude 19.39161.4 Settings */}
          <div className="flex flex-1 min-h-0">
            {/* Left sidebar nav */}
            <aside className="w-[216px] shrink-0 border-r border-border-token bg-surface-0 p-3 flex flex-col gap-3 overflow-y-auto">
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
                  placeholder="Search"
                  aria-label="Search settings"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <nav aria-label="Settings sections" className="flex flex-col gap-3">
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
                          <span className="truncate">{item.label}</span>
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
                    General
                  </h3>
                  <SettingRow
                    title="Theme"
                    control={
                      <div className="cds-segmented" role="radiogroup" aria-label="Theme">
                        {(
                          [
                            { id: "system", icon: "desktop" },
                            { id: "light", icon: "sun" },
                            { id: "dark", icon: "moon" },
                          ] as { id: ThemePreference; icon: IconName }[]
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            role="radio"
                            aria-checked={settings.theme === t.id}
                            aria-selected={settings.theme === t.id}
                            aria-label={t.id[0].toUpperCase() + t.id.slice(1)}
                            title={t.id[0].toUpperCase() + t.id.slice(1)}
                            className={`cds-segmented__btn px-2 ${settings.theme === t.id ? "active" : ""}`}
                            onClick={() => onUpdate("theme", t.id)}
                          >
                            <Icon name={t.icon} size={15} />
                          </button>
                        ))}
                      </div>
                    }
                  />
                  <SettingRow
                    title="Interface font"
                    description="Font for the whole interface — menus, sidebars, and panels."
                    control={
                      <SelectControl
                        ariaLabel="Interface font"
                        value={settings.interfaceFont}
                        options={["Default · System", "Warm Sans"] as const}
                        onChange={(v) => onUpdate("interfaceFont", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Response font"
                    description="Three-mode assistant reading voice."
                    control={
                      <div className="cds-segmented" role="radiogroup" aria-label="Response font">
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
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    }
                  />
                  <SettingRow
                    title="Transcript width"
                    description="How wide the conversation and message box can get."
                    control={
                      <SelectControl
                        ariaLabel="Transcript width"
                        value={settings.transcriptWidth}
                        options={["narrow", "wide"] as readonly TranscriptWidth[]}
                        formatLabel={(v) => (v === "narrow" ? "Narrow" : "Wide")}
                        onChange={(v) => onUpdate("transcriptWidth", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Zoom"
                    control={
                      <SelectControl
                        ariaLabel="Zoom"
                        value={settings.zoom}
                        options={["90%", "100%", "110%", "125%"] as const}
                        onChange={(v) => onUpdate("zoom", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    Accessibility
                  </h3>
                  <SettingRow
                    title="Motion"
                    control={
                      <SelectControl
                        ariaLabel="Motion"
                        value={settings.motion}
                        options={["System", "Reduced"] as const}
                        onChange={(v) => onUpdate("motion", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Contrast"
                    control={
                      <SelectControl
                        ariaLabel="Contrast"
                        value={settings.contrast}
                        options={["System", "Higher"] as const}
                        onChange={(v) => onUpdate("contrast", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Popups"
                    control={
                      <SelectControl
                        ariaLabel="Popups"
                        value={settings.popups}
                        options={["Auto-dismiss", "Stay open"] as const}
                        onChange={(v) => onUpdate("popups", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Dynamic conversations (virtualization)"
                    description="Screen readers can’t reach unloaded messages."
                    control={
                      <ToggleSwitch
                        checked={settings.virtualization}
                        label="Dynamic conversations (virtualization)"
                        onChange={(v) => onUpdate("virtualization", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Scroll to the bottom on send"
                    description="Turn this off to stay where you are reading."
                    control={
                      <ToggleSwitch
                        checked={settings.scrollToBottomOnSend}
                        label="Scroll to the bottom on send"
                        onChange={(v) => onUpdate("scrollToBottomOnSend", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Single-key shortcuts"
                    description="Start typing anywhere to write a message, and press / to search a list."
                    control={
                      <ToggleSwitch
                        checked={settings.singleKeyShortcuts}
                        label="Single-key shortcuts"
                        onChange={(v) => onUpdate("singleKeyShortcuts", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">Code</h3>
                  <SettingRow
                    title="Light code theme"
                    control={
                      <SelectControl
                        ariaLabel="Light code theme"
                        value={settings.lightCodeTheme}
                        options={["Claude Light", "Paper Minimal"] as const}
                        onChange={(v) => onUpdate("lightCodeTheme", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Dark code theme"
                    control={
                      <SelectControl
                        ariaLabel="Dark code theme"
                        value={settings.darkCodeTheme}
                        options={["Claude Dark", "Warm Charcoal"] as const}
                        onChange={(v) => onUpdate("darkCodeTheme", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Code font"
                    control={
                      <input
                        type="text"
                        aria-label="Code font family"
                        className="cds-input font-mono text-[12px]"
                        style={{ height: 30, width: 170 }}
                        value={settings.codeFontFamily}
                        onChange={(e) => onUpdate("codeFontFamily", e.target.value)}
                      />
                    }
                  />
                  <SettingRow
                    title="Code font size"
                    control={
                      <SelectControl
                        ariaLabel="Code font size"
                        value={settings.codeFontSize}
                        options={["12 px", "Default · 13 px", "14 px"] as const}
                        onChange={(v) => onUpdate("codeFontSize", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">Models</h3>
                  <SettingRow
                    title="Switch models when a message is flagged"
                    description="When off, Claude stops at the flagged message."
                    control={
                      <ToggleSwitch
                        checked={settings.switchModelsOnFlag}
                        label="Switch models when a message is flagged"
                        onChange={(v) => onUpdate("switchModelsOnFlag", v)}
                      />
                    }
                  />
                </div>
              )}

              {activeTab === "code" && (
                <div>
                  <h3 className="text-[14px] font-semibold text-ink-primary mt-0 mb-1">
                    Your setup
                  </h3>
                  <SettingRow
                    title="Personal instructions"
                    badge="Local only"
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast("Opened local instructions editor")}
                      >
                        Edit
                      </button>
                    }
                  />
                  <SettingRow
                    title="Auto memory"
                    badge="Local only"
                    description="Claude saves and uses notes on this computer, including in the terminal."
                    control={
                      <ToggleSwitch
                        checked={settings.autoMemory}
                        label="Auto memory"
                        onChange={(v) => onUpdate("autoMemory", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Output style"
                    control={
                      <SelectControl
                        ariaLabel="Output style"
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
                        onClick={() => onShowToast("Opened settings.json preview")}
                      >
                        Edit
                      </button>
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    Claude Code
                  </h3>
                  <SettingRow
                    title="Branch prefix"
                    control={
                      <input
                        type="text"
                        aria-label="Branch prefix"
                        className="cds-input font-mono text-[12.5px]"
                        style={{ height: 30, width: 150 }}
                        value={settings.branchPrefix}
                        onChange={(e) => onUpdate("branchPrefix", e.target.value)}
                      />
                    }
                  />
                  <SettingRow
                    title="Default transcript view"
                    control={
                      <div
                        className="cds-segmented"
                        role="radiogroup"
                        aria-label="Default transcript view"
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
                              {v}
                            </button>
                          )
                        )}
                      </div>
                    }
                  />
                  <SettingRow
                    title="Code theme and font"
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => setActiveTab("appearance")}
                      >
                        Open Appearance
                      </button>
                    }
                  />
                  <SettingRow
                    title="Dynamic workflows"
                    badge="Local only"
                    description="Let Claude run several agents at once on complex tasks. Uses more tokens."
                    control={
                      <ToggleSwitch
                        checked={settings.dynamicWorkflows}
                        label="Dynamic workflows"
                        onChange={(v) => onUpdate("dynamicWorkflows", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Prompt suggestions"
                    badge="Local only"
                    description="Uses a few more tokens."
                    control={
                      <ToggleSwitch
                        checked={settings.promptSuggestions}
                        label="Prompt suggestions"
                        onChange={(v) => onUpdate("promptSuggestions", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Summary and next steps"
                    badge="Local only"
                    control={
                      <ToggleSwitch
                        checked={settings.summaryAndNextSteps}
                        label="Summary and next steps"
                        onChange={(v) => onUpdate("summaryAndNextSteps", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="When you ask for an unrelated task"
                    badge="Local only"
                    control={
                      <SelectControl
                        ariaLabel="When you ask for an unrelated task"
                        value={settings.unrelatedTaskBehavior}
                        options={["Ask me", "Start new session", "Stay here"] as const}
                        onChange={(v) => onUpdate("unrelatedTaskBehavior", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    Pull requests
                  </h3>
                  <SettingRow
                    title="Auto-fix pull requests"
                    description="Claude pushes fixes and may post comments on your behalf."
                    control={
                      <ToggleSwitch
                        checked={settings.autoFixPRs}
                        label="Auto-fix pull requests"
                        onChange={(v) => onUpdate("autoFixPRs", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Auto-archive sessions after PR merge or close"
                    description="Can delete files Git doesn’t track."
                    control={
                      <ToggleSwitch
                        checked={settings.autoArchiveAfterPR}
                        label="Auto-archive sessions after PR merge or close"
                        onChange={(v) => onUpdate("autoArchiveAfterPR", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    Tools Claude can use
                  </h3>
                  <SettingRow
                    title="Let Claude use the built-in browser"
                    description="Let Claude run your dev servers and check its changes in a live preview."
                    control={
                      <ToggleSwitch
                        checked={settings.builtInBrowser}
                        label="Let Claude use the built-in browser"
                        onChange={(v) => onUpdate("builtInBrowser", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Auto-open files Claude writes"
                    control={
                      <ToggleSwitch
                        checked={settings.autoOpenWrittenFiles}
                        label="Auto-open files Claude writes"
                        onChange={(v) => onUpdate("autoOpenWrittenFiles", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Keep cookies"
                    description="Sessions in the same folder share saved logins."
                    control={
                      <SelectControl
                        ariaLabel="Keep cookies"
                        value={settings.keepCookies}
                        options={["Until quit", "Session only", "Always"] as const}
                        onChange={(v) => onUpdate("keepCookies", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">
                    Local development
                  </h3>
                  <SettingRow
                    title="Worktree location"
                    control={
                      <SelectControl
                        ariaLabel="Worktree location"
                        value={settings.worktreeLocation}
                        options={["Inside project", "Sibling directory"] as const}
                        onChange={(v) => onUpdate("worktreeLocation", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Strict sandbox mode"
                    description="Block commands that can’t run in the sandbox instead of asking."
                    control={
                      <ToggleSwitch
                        checked={settings.strictSandbox}
                        label="Strict sandbox mode"
                        onChange={(v) => onUpdate("strictSandbox", v)}
                      />
                    }
                  />

                  <h3 className="text-[14px] font-semibold text-ink-primary mt-6 mb-1">Sleep</h3>
                  <SettingRow
                    title="Keep computer awake for Claude Code"
                    description="Closing the lid still puts it to sleep."
                    control={
                      <SelectControl
                        ariaLabel="Keep computer awake for Claude Code"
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
                    Desktop app
                  </h3>
                  <SettingRow
                    title="Desktop app version"
                    control={
                      <span className="text-[13px] font-mono text-ink-secondary tabular-nums">
                        {APP_VERSION_LABEL}
                      </span>
                    }
                  />
                  <SettingRow
                    title="Run on startup"
                    control={
                      <ToggleSwitch
                        checked={settings.runOnStartup}
                        label="Run on startup"
                        onChange={(v) => onUpdate("runOnStartup", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Message Claude from anywhere"
                    control={
                      <SelectControl
                        ariaLabel="Message Claude from anywhere"
                        value={settings.messageAnywhereShortcut}
                        options={["Tap Option twice", "Option + Space", "Off"] as const}
                        onChange={(v) => onUpdate("messageAnywhereShortcut", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Keyboard shortcuts"
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast("⌘N New · ⌘K Search · ⌘, Settings")}
                      >
                        Manage
                      </button>
                    }
                  />
                  <SettingRow
                    title="Show Claude in the menu bar"
                    control={
                      <ToggleSwitch
                        checked={settings.showInMenuBar}
                        label="Show Claude in the menu bar"
                        onChange={(v) => onUpdate("showInMenuBar", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Keep computer awake"
                    description="Closing the lid still puts it to sleep."
                    control={
                      <ToggleSwitch
                        checked={settings.keepComputerAwake}
                        label="Keep computer awake"
                        onChange={(v) => onUpdate("keepComputerAwake", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Pause downloads on low-data networks"
                    control={
                      <ToggleSwitch
                        checked={settings.pauseDownloadsLowData}
                        label="Pause downloads on low-data networks"
                        onChange={(v) => onUpdate("pauseDownloadsLowData", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Ask where to save downloads"
                    control={
                      <ToggleSwitch
                        checked={settings.askWhereToSaveDownloads}
                        label="Ask where to save downloads"
                        onChange={(v) => onUpdate("askWhereToSaveDownloads", v)}
                      />
                    }
                  />
                  <SettingRow
                    title="Space Claude uses on this computer"
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast("Storage breakdown is not part of this prototype")}
                      >
                        Manage
                      </button>
                    }
                  />
                  <SettingRow
                    title="Storage folder"
                    description={`Your artifacts and scheduled tasks are stored at ${settings.storageFolder}.`}
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast(`Storage folder: ${settings.storageFolder}`)}
                      >
                        Change
                      </button>
                    }
                  />
                  <SettingRow
                    title="Trusted folders"
                    description="Claude can use everything in these folders."
                    control={
                      <button
                        type="button"
                        className="cds-btn cds-btn--secondary cds-btn--xs"
                        onClick={() => onShowToast("2 trusted folders configured")}
                      >
                        Manage
                      </button>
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
