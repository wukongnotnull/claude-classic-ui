import type {
  ArtifactRecord,
  AttachmentItem,
  ChatSession,
  CodeFolderGroup,
  PluginItem,
  ProjectItem,
  ScheduledTaskItem,
} from "../types";
import type { LocaleCode } from "./languages";
import deDE from "./messages/de-DE.json";
import enUS from "./messages/en-US.json";
import es419 from "./messages/es-419.json";
import esES from "./messages/es-ES.json";
import frFR from "./messages/fr-FR.json";
import hiIN from "./messages/hi-IN.json";
import idID from "./messages/id-ID.json";
import itIT from "./messages/it-IT.json";
import jaJP from "./messages/ja-JP.json";
import koKR from "./messages/ko-KR.json";
import ptBR from "./messages/pt-BR.json";
import zhHans from "./messages/zh-Hans.json";
import zhHant from "./messages/zh-Hant.json";

export type TranslationValues = Record<string, string | number>;
export type Catalog = Record<string, string>;

export const catalogs: Record<LocaleCode, Catalog> = {
  "zh-Hans": zhHans,
  "zh-Hant": zhHant,
  "en-US": enUS,
  "fr-FR": frFR,
  "de-DE": deDE,
  "hi-IN": hiIN,
  "id-ID": idID,
  "it-IT": itIT,
  "ja-JP": jaJP,
  "ko-KR": koKR,
  "pt-BR": ptBR,
  "es-419": es419,
  "es-ES": esES,
};

const interpolationPattern = /\{([A-Za-z][A-Za-z0-9_]*)\}/g;
const warnedMissing = new Set<string>();
let activeLocale: LocaleCode = "en-US";

export function interpolate(source: string, values?: TranslationValues): string {
  if (!values) return source;
  return source.replace(interpolationPattern, (match, name: string) =>
    values[name] === undefined ? match : String(values[name])
  );
}

export function translate(locale: LocaleCode, source: string, values?: TranslationValues): string {
  const catalog = catalogs[locale];
  let translated = catalog[source];
  if (translated === undefined) {
    translated = catalogs["en-US"][source] ?? source;
    if (import.meta.env.DEV && !warnedMissing.has(`${locale}:${source}`)) {
      warnedMissing.add(`${locale}:${source}`);
      console.warn(`[i18n] Missing translation for ${locale}: ${source}`);
    }
  }
  return interpolate(translated, values);
}

export function createTranslator(locale: LocaleCode) {
  return (source: string, values?: TranslationValues) => translate(locale, source, values);
}

export function setActiveLocale(locale: LocaleCode) {
  activeLocale = locale;
}

export function t(source: string, values?: TranslationValues): string {
  return translate(activeLocale, source, values);
}

function localizeText(value: string): string {
  return value ? t(value) : value;
}

function localizeOptionalText(value: string | undefined): string | undefined {
  return value === undefined ? undefined : localizeText(value);
}

function localizeFileName(name: string): string {
  const match = name.match(/^(.+)(\.[A-Za-z0-9]{1,8})$/);
  if (!match) return localizeText(name);
  return `${localizeText(match[1])}${match[2]}`;
}

function localizePath(path: string): string {
  const parts = path.split("/");
  const last = parts[parts.length - 1];
  if (!last) return path;
  parts[parts.length - 1] = localizeText(last);
  return parts.join("/");
}

function localizeAttachment(attachment: AttachmentItem): AttachmentItem {
  return {
    ...attachment,
    name: localizeFileName(attachment.name),
  };
}

export function localizeSessions(sessions: ChatSession[]): ChatSession[] {
  return sessions.map((session) => ({
    ...session,
    title: localizeText(session.title),
    summary: localizeText(session.summary),
    updatedAt: localizeText(session.updatedAt),
    prBadge: session.prBadge ? { ...session.prBadge, label: localizeText(session.prBadge.label) } : undefined,
    nodes: Object.fromEntries(
      Object.entries(session.nodes).map(([id, node]) => [
        id,
        {
          ...node,
          content: localizeText(node.content),
          timestamp: localizeText(node.timestamp),
          thinking: localizeOptionalText(node.thinking),
          error: localizeOptionalText(node.error),
          attachments: node.attachments?.map(localizeAttachment),
          citations: node.citations?.map((citation) => ({
            ...citation,
            title: localizeText(citation.title),
          })),
        },
      ])
    ),
  }));
}

export function localizeProjects(projects: ProjectItem[]): ProjectItem[] {
  return projects.map((project) => ({
    ...project,
    name: localizeText(project.name),
    folderPath: localizePath(project.folderPath),
    updatedLabel: localizeText(project.updatedLabel),
    description: localizeText(project.description),
    customInstructions: localizeText(project.customInstructions),
    files: project.files.map(localizeAttachment),
  }));
}

export function localizeCodeFolders(folders: CodeFolderGroup[]): CodeFolderGroup[] {
  return folders.map((folder) => ({
    ...folder,
    name: localizeText(folder.name),
    path: localizePath(folder.path),
  }));
}

export function localizeArtifacts(artifacts: ArtifactRecord[]): ArtifactRecord[] {
  return artifacts.map((artifact) => ({
    ...artifact,
    title: localizeText(artifact.title),
    updatedAt: localizeText(artifact.updatedAt),
    sessionTitle: localizeText(artifact.sessionTitle),
    previewText: localizeText(artifact.previewText),
  }));
}

export function localizeScheduledTasks(tasks: ScheduledTaskItem[]): ScheduledTaskItem[] {
  return tasks.map((task) => ({
    ...task,
    title: localizeText(task.title),
    description: localizeText(task.description),
    schedule: localizeText(task.schedule),
  }));
}

export function localizePlugins(plugins: PluginItem[]): PluginItem[] {
  return plugins.map((plugin) => ({
    ...plugin,
    name: localizeText(plugin.name),
    description: localizeText(plugin.description),
    status: localizeText(plugin.status) as PluginItem["status"],
  }));
}
