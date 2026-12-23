export type LocaleCode =
  | "zh-Hans"
  | "zh-Hant"
  | "en-US"
  | "fr-FR"
  | "de-DE"
  | "hi-IN"
  | "id-ID"
  | "it-IT"
  | "ja-JP"
  | "ko-KR"
  | "pt-BR"
  | "es-419"
  | "es-ES";

export interface LanguageOption {
  code: LocaleCode;
  englishName: string;
  localName: string;
}

const LANGUAGE_DEFINITIONS: readonly LanguageOption[] = [
  { code: "zh-Hans", englishName: "Chinese (Simplified)", localName: "中文（简体）" },
  { code: "zh-Hant", englishName: "Chinese (Traditional)", localName: "中文（繁體）" },
  { code: "en-US", englishName: "English (United States)", localName: "English (United States)" },
  { code: "fr-FR", englishName: "French (France)", localName: "français (France)" },
  { code: "de-DE", englishName: "German (Germany)", localName: "Deutsch (Deutschland)" },
  { code: "hi-IN", englishName: "Hindi (India)", localName: "हिन्दी (भारत)" },
  { code: "id-ID", englishName: "Indonesian (Indonesia)", localName: "Indonesia (Indonesia)" },
  { code: "it-IT", englishName: "Italian (Italy)", localName: "italiano (Italia)" },
  { code: "ja-JP", englishName: "Japanese (Japan)", localName: "日本語 (日本)" },
  { code: "ko-KR", englishName: "Korean (South Korea)", localName: "한국어(대한민국)" },
  { code: "pt-BR", englishName: "Portuguese (Brazil)", localName: "português (Brasil)" },
  { code: "es-419", englishName: "Spanish (Latin America)", localName: "español (Latinoamérica)" },
  { code: "es-ES", englishName: "Spanish (Spain)", localName: "español (España)" },
];

export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [...LANGUAGE_DEFINITIONS].sort((a, b) =>
  a.englishName.localeCompare(b.englishName)
);

export const DEFAULT_LOCALE: LocaleCode = "en-US";
export const LANGUAGE_STORAGE_KEY = "claude-classic-ui.locale";

export function isLocaleCode(value: unknown): value is LocaleCode {
  return typeof value === "string" && LANGUAGE_OPTIONS.some((option) => option.code === value);
}

export function normalizeLocale(value: unknown): LocaleCode {
  return isLocaleCode(value) ? value : DEFAULT_LOCALE;
}
