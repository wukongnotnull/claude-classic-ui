import { useState, type ReactNode } from "react";
import type { AttachmentItem, Conversation, ProjectItem } from "../types";
import { AttachmentTile } from "./AttachmentTile";
import { Dialog } from "./Dialog";
import { Icon } from "./Icons";

interface ProjectsViewProps {
  projects: ProjectItem[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  conversations: Conversation[];
  onSelectConversation: (id: string) => void;
  onUpdateInstructions: (projectId: string, nextInstructions: string) => void;
  onPreviewAttachment: (item: AttachmentItem) => void;
  composerSlot: ReactNode;
}

export function ProjectsView({
  projects,
  activeProjectId,
  onSelectProject,
  conversations,
  onSelectConversation,
  onUpdateInstructions,
  onPreviewAttachment,
  composerSlot,
}: ProjectsViewProps) {
  const project = projects.find((p) => p.id === activeProjectId) ?? projects[0];
  const projectChats = conversations.filter((c) => c.projectId === project.id);

  const [editingInstructions, setEditingInstructions] = useState(false);
  const [draftInstructions, setDraftInstructions] = useState(project.customInstructions);

  return (
    <div className="cds-projects-grid">
      <div className="flex flex-col gap-[18px] min-w-0">
        <div className="cds-pill-tabs" role="tablist" aria-label="Switch project">
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={p.id === project.id}
              data-active={p.id === project.id ? "true" : undefined}
              className="cds-pill-tab"
              onClick={() => onSelectProject(p.id)}
            >
              <Icon name="squares-four" size={13} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>

        <div>
          <div className="text-[12px] text-ink-muted mb-1">{project.subtitle}</div>
          <h1 className="font-serif text-[28px] font-normal m-0 mb-2 leading-[1.25]">
            {project.name}
          </h1>
          <p className="m-0 text-[14px] text-ink-secondary leading-[1.55]">
            {project.description}
          </p>
        </div>

        <div>{composerSlot}</div>

        <div className="cds-project-card">
          <div className="text-[13px] font-semibold">Project conversations</div>
          {projectChats.length === 0 ? (
            <div className="cds-empty-state">
              <Icon name="chat-circle" size={22} />
              <div className="cds-empty-state__title">No chats in this project yet</div>
              <div className="cds-empty-state__hint">
                Send a message above to start a conversation grounded in this project’s knowledge
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {projectChats.map((chat) => (
                <div
                  key={chat.id}
                  className="cds-session-row"
                  tabIndex={0}
                  onClick={() => onSelectConversation(chat.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectConversation(chat.id);
                    }
                  }}
                >
                  <span className="cds-session-title">{chat.title}</span>
                  <span className="cds-tabular-nums text-[11px] text-ink-muted shrink-0">
                    {chat.updatedAt}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3.5 min-w-0">
        <div className="cds-project-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold">Custom instructions</span>
            <button
              type="button"
              className="cds-btn cds-btn--xs cds-btn--ghost"
              onClick={() => {
                setDraftInstructions(project.customInstructions);
                setEditingInstructions(true);
              }}
            >
              Edit
            </button>
          </div>
          <p className="m-0 text-[12.5px] text-ink-secondary leading-[1.55]">
            {project.customInstructions}
          </p>
        </div>

        <div className="cds-project-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold">Project knowledge</span>
            <span className="cds-tabular-nums text-[11.5px] text-ink-muted">
              {project.quotaPercent}% of context
            </span>
          </div>
          <div className="cds-quota-track">
            <div className="cds-quota-fill" style={{ width: `${project.quotaPercent}%` }} />
          </div>
          {project.files.length === 0 ? (
            <div className="cds-empty-state">
              <Icon name="file-text" size={22} />
              <div className="cds-empty-state__title">No files added yet</div>
              <div className="cds-empty-state__hint">
                Files added here give Claude shared context across all project chats
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {project.files.map((file) => (
                <AttachmentTile
                  key={file.id}
                  item={file}
                  onPreview={file.previewImage ? onPreviewAttachment : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog
        open={editingInstructions}
        onClose={() => setEditingInstructions(false)}
        ariaLabelledBy="edit-instructions-title"
        maxWidth={500}
      >
        <div className="cds-dialog-header">
          <h2 id="edit-instructions-title" className="cds-dialog-title">
            Custom instructions
          </h2>
          <button
            type="button"
            className="cds-btn cds-btn--icon-sm cds-btn--ghost"
            aria-label="Close"
            onClick={() => setEditingInstructions(false)}
          >
            <Icon name="x" size={14} />
          </button>
        </div>
        <div className="cds-dialog-body">
          <textarea
            className="cds-user-edit-input min-h-[120px]"
            aria-label="Project custom instructions"
            value={draftInstructions}
            onChange={(e) => setDraftInstructions(e.target.value)}
          />
        </div>
        <div className="cds-dialog-footer">
          <button
            type="button"
            className="cds-btn cds-btn--sm cds-btn--ghost"
            onClick={() => setEditingInstructions(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="cds-btn cds-btn--sm cds-btn--strong cds-btn-squish"
            onClick={() => {
              onUpdateInstructions(project.id, draftInstructions.trim());
              setEditingInstructions(false);
            }}
          >
            Save instructions
          </button>
        </div>
      </Dialog>
    </div>
  );
}
