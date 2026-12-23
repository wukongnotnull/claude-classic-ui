import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEFAULT_LOCALE, LANGUAGE_STORAGE_KEY, normalizeLocale, type LocaleCode } from "./languages";
import {
  createTranslator,
  localizeArtifacts,
  localizeCodeFolders,
  localizePlugins,
  localizeProjects,
  localizeScheduledTasks,
  localizeSessions,
  setActiveLocale,
  type TranslationValues,
} from "./translate";

type Translator = (source: string, values?: TranslationValues) => string;

interface I18nContextValue {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
  t: Translator;
  localizeSessions: typeof localizeSessions;
  localizeProjects: typeof localizeProjects;
  localizeCodeFolders: typeof localizeCodeFolders;
  localizeArtifacts: typeof localizeArtifacts;
  localizeScheduledTasks: typeof localizeScheduledTasks;
  localizePlugins: typeof localizePlugins;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => undefined,
  t: (source) => source,
  localizeSessions,
  localizeProjects,
  localizeCodeFolders,
  localizeArtifacts,
  localizeScheduledTasks,
  localizePlugins,
});

function readStoredLocale(): LocaleCode {
  try {
    return normalizeLocale(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(readStoredLocale);
  setActiveLocale(locale);

  const setLocale = useCallback((nextLocale: LocaleCode) => {
    setLocaleState(nextLocale);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLocale);
    } catch {}
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = "ltr";
  }, [locale]);

  useEffect(() => {
    window.claudeDesktop?.setLocale?.(locale);
  }, [locale]);

  const t = useMemo(() => createTranslator(locale), [locale]);
  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t,
      localizeSessions,
      localizeProjects,
      localizeCodeFolders,
      localizeArtifacts,
      localizeScheduledTasks,
      localizePlugins,
    }),
    [locale, setLocale, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
