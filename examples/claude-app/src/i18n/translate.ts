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
