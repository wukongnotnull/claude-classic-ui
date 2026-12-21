import { useState } from "react";
import type { FontMode, ThemeMode } from "../types";
import { playClassicChime } from "../utils/guards";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  mode: ThemeMode;
  onChangeMode: (mode: ThemeMode) => void;
  fontMode: FontMode;
  onChangeFontMode: (font: FontMode) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  windowActiveOverride: boolean;
  onToggleWindowActiveOverride: () => void;
  onDeleteAllChats: () => void;
}

export function SettingsModal({
  open,
  onClose,
  mode,
  onChangeMode,
  fontMode,
  onChangeFontMode,
  soundEnabled,
  onToggleSound,
  windowActiveOverride,
  onToggleWindowActiveOverride,
  onDeleteAllChats,
}: SettingsModalProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        ariaLabel="Settings"
        nestedOpen={confirmOpen}
      >
        <div className="cds-dialog-header">
          <h2 className="cds-dialog-title">Settings</h2>
          <button
            type="button"
            className="cds-btn cds-btn--icon-sm cds-btn--ghost"
            aria-label="Close Settings"
            onClick={onClose}
          >
            <Icon name="x" size={14} />
          </button>
        </div>

        <div className="cds-dialog-body pt-1">
          <div className="cds-settings-row">
            <div>
              <div className="text-[13.5px] font-medium">Appearance</div>
              <div className="text-[12px] text-ink-muted">
                Warm parchment (#FAF9F5) or warm charcoal (#262624)
              </div>
            </div>
            <div className="cds-segmented" role="group" aria-label="Appearance mode">
              <button
                type="button"
                className={mode === "light" ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-pressed={mode === "light"}
                onClick={() => onChangeMode("light")}
              >
                Light
              </button>
              <button
                type="button"
                className={mode === "dark" ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-pressed={mode === "dark"}
                onClick={() => onChangeMode("dark")}
              >
                Dark
              </button>
            </div>
          </div>

          <div className="cds-settings-row">
            <div>
              <div className="text-[13.5px] font-medium">Chat font</div>
              <div className="text-[12px] text-ink-muted">
                Three-mode assistant prose voice
              </div>
            </div>
            <div className="cds-segmented" role="group" aria-label="Chat font mode">
              <button
                type="button"
                className={fontMode === "default" ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-pressed={fontMode === "default"}
                onClick={() => onChangeFontMode("default")}
              >
                Default
              </button>
              <button
                type="button"
                className={fontMode === "system" ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-pressed={fontMode === "system"}
                onClick={() => onChangeFontMode("system")}
              >
                Match system
              </button>
              <button
                type="button"
                className={fontMode === "dyslexic" ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-pressed={fontMode === "dyslexic"}
                onClick={() => onChangeFontMode("dyslexic")}
              >
                Dyslexic
              </button>
            </div>
          </div>

          <div className="cds-settings-row">
            <div>
              <div className="text-[13.5px] font-medium">Subtle sound effects</div>
              <div className="text-[12px] text-ink-muted">
                Synthesized Web Audio chime (≤ 30% volume, zero audio files)
              </div>
            </div>
            <button
              type="button"
              className="cds-btn cds-btn--sm cds-btn--secondary cds-btn-squish"
              aria-pressed={soundEnabled}
              onClick={() => {
                if (!soundEnabled) {
                  playClassicChime("complete");
                }
                onToggleSound();
              }}
            >
              {soundEnabled ? "On" : "Off"}
            </button>
          </div>

          <div className="cds-settings-row">
            <div>
              <div className="text-[13.5px] font-medium">Window focus state</div>
              <div className="text-[12px] text-ink-muted">
                Preview [data-window-active=&quot;false&quot;] terracotta softening
              </div>
            </div>
            <div className="cds-segmented" role="group" aria-label="Window focus preview">
              <button
                type="button"
                className={windowActiveOverride ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-pressed={windowActiveOverride}
                onClick={() => {
                  if (!windowActiveOverride) onToggleWindowActiveOverride();
                }}
              >
                Active
              </button>
              <button
                type="button"
                className={!windowActiveOverride ? "cds-segmented__btn active" : "cds-segmented__btn"}
                aria-pressed={!windowActiveOverride}
                onClick={() => {
                  if (windowActiveOverride) onToggleWindowActiveOverride();
                }}
              >
                Inactive
              </button>
            </div>
          </div>

          <div className="cds-settings-row">
            <div>
              <div className="text-[13.5px] font-medium">Local MCP Servers</div>
              <div className="text-[12px] text-ink-muted">filesystem · git · memory</div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-success">
              <span className="status-dot" data-kind="ready" />
              <span>3 Connected</span>
            </span>
          </div>

          <div className="cds-settings-row">
            <div>
              <div className="text-[13.5px] font-medium">Delete all chats</div>
              <div className="text-[12px] text-ink-muted">
                Opens a nested confirmation dialog with parent blur
              </div>
            </div>
            <button
              type="button"
              className="cds-btn cds-btn--sm cds-btn--secondary cds-btn-squish"
              onClick={() => setConfirmOpen(true)}
            >
              Delete…
            </button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        role="alertdialog"
        ariaLabelledBy="confirm-delete-all-title"
        maxWidth={400}
      >
        <div className="cds-dialog-header">
          <h2 id="confirm-delete-all-title" className="cds-dialog-title">
            Delete all chats?
          </h2>
        </div>
        <div className="cds-dialog-body text-[13px] text-ink-secondary leading-[1.5]">
          This clears all local mock conversations in the current session. You can start fresh from the welcome screen.
        </div>
        <div className="cds-dialog-footer">
          <button
            type="button"
            className="cds-btn cds-btn--sm cds-btn--ghost"
            onClick={() => setConfirmOpen(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--sm cds-btn--danger cds-btn-squish"
            onClick={() => {
              setConfirmOpen(false);
              onDeleteAllChats();
              onClose();
            }}
          >
            Delete all
          </button>
        </div>
      </Dialog>
    </>
  );
}
