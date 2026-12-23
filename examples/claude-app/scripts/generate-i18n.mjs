#!/usr/bin/env node
import fs from "node:fs";
import OpenCC from "opencc-js";
import {
  ELECTRON_MENU_KEYS,
  LOCALE_CODES,
  MENU_I18N_PATH,
  catalogPath,
  extractCatalogKeys,
  loadOverrides,
  maskProtected,
  protectionDifferences,
  readCatalogs,
  sortedCatalogObject,
  unmaskProtected,
  writeJson,
} from "./i18n-lib.mjs";

const GOOGLE_TARGET_LOCALE = {
  "zh-Hans": "zh-CN",
  "zh-Hant": "zh-TW",
  "en-US": "en",
  "fr-FR": "fr",
  "de-DE": "de",
  "hi-IN": "hi",
  "id-ID": "id",
  "it-IT": "it",
  "ja-JP": "ja",
  "ko-KR": "ko",
  "pt-BR": "pt",
  "es-419": "es",
  "es-ES": "es",
};


const simplifiedToTraditional = OpenCC.Converter({ from: "cn", to: "twp" });

function postprocessMachineTranslation(locale, text) {
  return locale === "zh-Hant" ? simplifiedToTraditional(text) : text;
}

const BATCH_CHAR_LIMIT = 3200;
const BATCH_ITEM_LIMIT = 40;

function chunkEntries(entries) {
  const chunks = [];
  let current = [];
  let chars = 0;
  for (const entry of entries) {
    const size = entry.masked.text.length + 12;
    if (current.length && (chars + size > BATCH_CHAR_LIMIT || current.length >= BATCH_ITEM_LIMIT)) {
      chunks.push(current);
      current = [];
      chars = 0;
    }
    current.push(entry);
    chars += size;
  }
  if (current.length) chunks.push(current);
  return chunks;
}

function splitBatchOutput(output, count) {
  const markers = [...output.matchAll(/@@@(\d{3})@@@/g)];
  if (!markers.length) return null;
  const result = Array(count).fill(null);
  for (let i = 0; i < markers.length; i += 1) {
    const index = Number(markers[i][1]);
    if (index >= count) continue;
    const start = markers[i].index + markers[i][0].length;
    const end = i + 1 < markers.length ? markers[i + 1].index : output.length;
    result[index] = output.slice(start, end).replace(/^\s+|\s+$/g, "");
  }
  return result.every((value) => typeof value === "string" && value.length) ? result : null;
}

async function requestTranslation(text, targetLocale, attempts = 3) {
  const params = new URLSearchParams({
    client: "gtx",
    sl: "en",
    tl: targetLocale,
    dt: "t",
    q: text,
  });
  const url = `https://translate.googleapis.com/translate_a/single?${params}`;
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      return data[0].map((part) => part[0] ?? "").join("");
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 500 * (attempt + 1)));
    }
  }
  throw lastError;
}


async function translateSingle(entry, locale, targetLocale) {
  const translatedPayload = await requestTranslation(entry.masked.text, targetLocale);
  const translated = unmaskProtected(postprocessMachineTranslation(locale, translatedPayload), entry.masked.replacements);
  const differences = protectionDifferences(entry.key, translated, locale);
  if (differences.length) throw new Error(differences.join(", "));
  return translated;
}

async function translateMissing(keys, locale) {
  const targetLocale = GOOGLE_TARGET_LOCALE[locale];
  const entries = keys.map((key) => ({ key, masked: maskProtected(key, locale) }));
  const output = {};
  const failures = [];
  for (const chunk of chunkEntries(entries)) {
    const payload = chunk.map((entry, index) => `@@@${String(index).padStart(3, "0")}@@@ ${entry.masked.text}`).join("\n");
    try {
      const translatedPayload = await requestTranslation(payload, targetLocale);
      const parts = splitBatchOutput(translatedPayload, chunk.length);
      if (!parts) throw new Error("batch markers were not preserved");
      for (const [index, entry] of chunk.entries()) {
        const translated = unmaskProtected(postprocessMachineTranslation(locale, parts[index]), entry.masked.replacements);
        const differences = protectionDifferences(entry.key, translated, locale);
        if (differences.length) {
          try {
            output[entry.key] = await translateSingle(entry, locale, targetLocale);
          } catch (singleError) {
            failures.push(`${entry.key}: ${differences.join(", ")}; single retry: ${singleError.message}`);
          }
        } else {
          output[entry.key] = translated;
        }
      }
    } catch (error) {
      for (const entry of chunk) {
        try {
          output[entry.key] = await translateSingle(entry, locale, targetLocale);
        } catch (singleError) {
          failures.push(`${entry.key}: ${singleError.message}`);
        }
      }
    }
  }
  return { output, failures };
}

async function main() {
  const keys = extractCatalogKeys();
  const catalogs = readCatalogs();
  const overrides = loadOverrides();
  const missingByLocale = {};

  writeJson(catalogPath("en-US"), sortedCatalogObject(keys, {}, Object.fromEntries(keys.map((key) => [key, key]))));

  for (const locale of LOCALE_CODES.filter((code) => code !== "en-US")) {
    const existing = catalogs[locale] ?? {};
    const localeOverrides = overrides[locale] ?? {};
    const missing = keys.filter(
      (key) =>
        localeOverrides[key] === undefined &&
        (typeof existing[key] !== "string" || existing[key].trim() === "")
    );
    missingByLocale[locale] = missing;
    const generated = missing.length ? await translateMissing(missing, locale) : { output: {}, failures: [] };
    const merged = {};
    for (const key of keys) {
      const machineTranslated = existing[key] ?? generated.output[key];
      const translated =
        localeOverrides[key] ??
        (typeof machineTranslated === "string" ? postprocessMachineTranslation(locale, machineTranslated) : machineTranslated);
      if (typeof translated === "string" && translated.trim()) merged[key] = translated;
    }
    writeJson(catalogPath(locale), merged);
    if (generated.failures.length) {
      console.warn(`[i18n] ${locale}: ${generated.failures.length} key(s) could not be machine-generated`);
      for (const failure of generated.failures.slice(0, 12)) console.warn(`  - ${failure}`);
    }
    console.log(`[i18n] ${locale}: ${missing.length} missing before generation, ${Object.keys(generated.output).length} generated`);
  }

  const refreshed = readCatalogs();
  const menu = {};
  for (const locale of LOCALE_CODES) {
    menu[locale] = Object.fromEntries(ELECTRON_MENU_KEYS.map((key) => [key, refreshed[locale]?.[key] ?? key]));
  }
  writeJson(MENU_I18N_PATH, menu);
  console.log(`[i18n] wrote ${fs.existsSync(MENU_I18N_PATH) ? MENU_I18N_PATH : "electron menu catalog"}`);
}

main().catch((error) => {
  console.error(`[i18n] generation failed: ${error.stack || error}`);
  process.exit(1);
});
