import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(ROOT, "examples/claude-app");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const EXPECTED_LANGUAGES = [
  ["zh-Hans", "Chinese (Simplified)", "中文（简体）"],
  ["zh-Hant", "Chinese (Traditional)", "中文（繁體）"],
  ["en-US", "English (United States)", "English (United States)"],
  ["fr-FR", "French (France)", "français (France)"],
  ["de-DE", "German (Germany)", "Deutsch (Deutschland)"],
  ["hi-IN", "Hindi (India)", "हिन्दी (भारत)"],
  ["id-ID", "Indonesian (Indonesia)", "Indonesia (Indonesia)"],
  ["it-IT", "Italian (Italy)", "italiano (Italia)"],
  ["ja-JP", "Japanese (Japan)", "日本語 (日本)"],
  ["ko-KR", "Korean (South Korea)", "한국어(대한민국)"],
  ["pt-BR", "Portuguese (Brazil)", "português (Brasil)"],
  ["es-419", "Spanish (Latin America)", "español (Latinoamérica)"],
  ["es-ES", "Spanish (Spain)", "español (España)"],
];

test("i18n language metadata exactly matches the approved thirteen-locale list", () => {
  const rel = "examples/claude-app/src/i18n/languages.ts";
  assert.ok(exists(rel), `${rel} is missing`);
  const source = read(rel);
  for (const [code, englishName, localName] of EXPECTED_LANGUAGES) {
    assert.match(source, new RegExp(`code:\\s*["']${code.replace("-", "\\-")}["'][\\s\\S]{0,160}englishName:\\s*["']${englishName.replace(/[()]/g, "\\$&")}["'][\\s\\S]{0,160}localName:\\s*["']${localName.replace(/[()]/g, "\\$&")}["']`), `${code} metadata missing or out of shape`);
  }
  for (const forbidden of ["am-ET", "bn-BD", "ar-SA"]) {
    assert.doesNotMatch(source, new RegExp(forbidden), `the full 49-language catalog must not be exposed: ${forbidden}`);
  }
  assert.match(source, /localeCompare/);
});

test("thirteen static locale catalogs exist and en-US is an identity map", () => {
  for (const [code] of EXPECTED_LANGUAGES) {
    const rel = `examples/claude-app/src/i18n/messages/${code}.json`;
    assert.ok(exists(rel), `${rel} is missing`);
    const catalog = JSON.parse(read(rel));
    assert.ok(Object.keys(catalog).length > 0, `${rel} is empty`);
  }
  const en = JSON.parse(read("examples/claude-app/src/i18n/messages/en-US.json"));
  for (const [key, value] of Object.entries(en)) assert.equal(value, key, `en-US must be an identity map for ${key}`);
});

test("i18n provider owns locale persistence, document language, and the translator API", () => {
  const context = read("examples/claude-app/src/i18n/I18nContext.tsx");
  assert.match(context, /createContext/);
  assert.match(context, /useI18n/);
  assert.match(context, /localStorage\.getItem|localStorage\.setItem/);
  assert.match(context, /document\.documentElement\.lang/);
  assert.match(context, /document\.documentElement\.dir/);
  assert.match(context, /claudeDesktop\?\.setLocale/);
  const translate = read("examples/claude-app/src/i18n/translate.ts");
  assert.match(translate, /createTranslator/);
  assert.match(translate, /\{([A-Za-z][A-Za-z0-9_]*)\}/);
});

test("LanguageDialog implements the verified dialog structure and keyboard semantics", () => {
  const rel = "examples/claude-app/src/components/LanguageDialog.tsx";
  assert.ok(exists(rel), `${rel} is missing`);
  const source = read(rel);
  assert.match(source, /Choose your language/);
  assert.match(source, /Search languages/);
  assert.match(source, /role="radiogroup"/);
  assert.match(source, /role="radio"/);
  assert.match(source, /aria-checked/);
  assert.match(source, /ArrowUp/);
  assert.match(source, /ArrowDown/);
  assert.match(source, /ArrowLeft/);
  assert.match(source, /ArrowRight/);
  assert.match(source, /Enter/);
  assert.match(source, /name="check"/);
  assert.doesNotMatch(source, /#(?:2578b5|1d63ed|2563eb)/i, "the modern blue selection treatment must not be copied");
  assert.match(source, /cds-language-grid/, "the responsive grid must come from the shared component class");
  assert.match(source, /cds-language-option/, "option rows must use the shared component class");
});

test("the account menu opens LanguageDialog instead of the not-in-prototype toast", () => {
  const sidebar = read("examples/claude-app/src/components/Sidebar.tsx");
  assert.match(sidebar, /import \{ LanguageDialog \}/);
  assert.match(sidebar, /<LanguageDialog/);
  assert.match(sidebar, /setLanguageDialogOpen\(true\)/);
  assert.doesNotMatch(sidebar, /id: "language", label: "Language"[^\n]*notInPrototype/);
});

test("the app root mounts I18nProvider", () => {
  const main = read("examples/claude-app/src/main.tsx");
  assert.match(main, /import \{ I18nProvider \}/);
  assert.match(main, /<I18nProvider>/);
});

test("i18n tooling extracts explicit keys, validates catalogs, and derives Electron menu keys", async () => {
  assert.ok(exists("examples/claude-app/scripts/i18n-lib.mjs"), "i18n-lib.mjs is missing");
  assert.ok(exists("examples/claude-app/scripts/check-i18n.mjs"), "check-i18n.mjs is missing");
  assert.ok(exists("examples/claude-app/scripts/generate-i18n.mjs"), "generate-i18n.mjs is missing");
  const lib = await import("../examples/claude-app/scripts/i18n-lib.mjs");
  const keys = lib.extractCatalogKeys();
  for (const key of ["Choose your language", "Search languages", "Close", "Language", "Edit", "View", "Window"]) {
    assert.ok(keys.includes(key), `expected extracted catalog key: ${key}`);
  }
  const validation = lib.validateCatalogs(keys);
  assert.deepEqual(validation.errors, []);
});

test("i18n translation masking protects placeholders, code, URLs, tokens, and brands", async () => {
  const lib = await import("../examples/claude-app/scripts/i18n-lib.mjs");
  const source = "Use `npm test` before opening https://example.com/{name}; keep --cds-clay, {count}, alex@example.com, ⌘K, and Claude unchanged.";
  const masked = lib.maskProtected(source);
  assert.doesNotMatch(masked.text, /npm test/);
  assert.doesNotMatch(masked.text, /https:\/\/example\.com/);
  assert.doesNotMatch(masked.text, /--cds-clay/);
  assert.doesNotMatch(masked.text, /\{count\}/);
  assert.doesNotMatch(masked.text, /alex@example\.com/);
  assert.doesNotMatch(masked.text, /⌘K/);
  assert.doesNotMatch(masked.text, /Claude/);
  assert.equal(lib.unmaskProtected(masked.text, masked.replacements), source);
  assert.deepEqual(lib.protectionDifferences(source, source), []);
});

test("raw-copy scanner reports bypassed visible copy without flagging technical strings", async () => {
  const lib = await import("../examples/claude-app/scripts/i18n-lib.mjs");
  assert.equal(typeof lib.scanRawCopy, "function");
  assert.equal(typeof lib.looksLikeVisibleCopy, "function");
  assert.equal(lib.looksLikeVisibleCopy("Search languages"), true);
  assert.equal(lib.looksLikeVisibleCopy("--cds-clay"), false);
  assert.equal(lib.looksLikeVisibleCopy("https://example.com/docs"), false);
  assert.equal(lib.looksLikeVisibleCopy("⌘K"), false);
  assert.equal(lib.looksLikeVisibleCopy("cds-btn--primary"), false);
});

test("shared primitives localize canonical labels, hints, descriptions, and dialog metadata", async () => {
  for (const rel of [
    "examples/claude-app/src/components/NestedMenu.tsx",
    "examples/claude-app/src/components/PopoverMenu.tsx",
    "examples/claude-app/src/components/SettingsControls.tsx",
    "examples/claude-app/src/components/Dialog.tsx",
    "examples/claude-app/src/components/Tooltip.tsx",
  ]) {
    const source = read(rel);
    assert.match(source, /i18n\/translate/, `${rel} does not use the shared translator`);
    assert.match(source, /\bt\(/, `${rel} does not translate rendered copy`);
  }
  const menu = read("examples/claude-app/src/components/NestedMenu.tsx");
  assert.match(menu, /t\(item\.label\)/);
  assert.match(menu, /t\(item\.hint\)/);
});

test("catalog extraction includes visible configuration copy as canonical English keys", async () => {
  const lib = await import("../examples/claude-app/scripts/i18n-lib.mjs");
  const keys = lib.extractCatalogKeys();
  for (const key of ["Status", "Group by", "Sort by", "Show in Finder", "Appearance", "Artifacts"]) {
    assert.ok(keys.includes(key), `visible configuration key missing from extraction: ${key}`);
  }
});

test("mock fixtures use canonical English and schema-aware localization helpers exist", async () => {
  const mock = read("examples/claude-app/src/data/mockData.ts");
  assert.doesNotMatch(mock, /初次问候|你好/);
  const translate = read("examples/claude-app/src/i18n/translate.ts");
  for (const name of ["localizeSessions", "localizeProjects", "localizeCodeFolders", "localizeArtifacts", "localizeScheduledTasks", "localizePlugins"]) {
    assert.match(translate, new RegExp(`export function ${name}`), `${name} missing`);
  }
  assert.match(mock, /buildSimulatedReply[\s\S]*\bt\(/, "system-generated demo reply templates must be translated");
  const lib = await import("../examples/claude-app/scripts/i18n-lib.mjs");
  const keys = lib.extractCatalogKeys();
  for (const key of ["Warm parchment system overview", "Daily briefing", "warm_parchment_tokens_reference", "First greeting"]) {
    assert.ok(keys.includes(key), `mock schema key missing from extraction: ${key}`);
  }
});



test("Chinese terminology is human-reviewed and proper or technical names stay unchanged", async () => {
  const lib = await import("../examples/claude-app/scripts/i18n-lib.mjs");
  const keys = lib.extractCatalogKeys();
  assert.ok(!keys.includes("Alex"), "user display names must not be catalogued for translation");
  assert.ok(keys.includes("Quick workspace check"), "code-session titles must remain catalogued even though folder names are technical");
  assert.ok(lib.protectionDifferences("Claude Sonnet 4", "Claude十四行诗4").length > 0);
  assert.ok(lib.protectionDifferences("About Anthropic", "关于人类").length > 0);
  assert.ok(lib.protectionDifferences("Artifacts", "工件", "zh-Hans").length > 0, "zh-Hans must keep Artifacts in English");
  assert.ok(lib.protectionDifferences("Artifacts", "成品", "zh-Hant").length > 0, "zh-Hant must keep Artifacts in English");
  assert.equal(lib.protectionDifferences("Artifacts", "Artefakte", "de-DE").length, 0, "non-Chinese locales may translate artifact terms");
  assert.equal(lib.protectionDifferences("New artifact", "新建 Artifact", "zh-Hans").length, 0, "product-term comparison is case-insensitive");

  const zhHans = JSON.parse(read("examples/claude-app/src/i18n/messages/zh-Hans.json"));
  const zhHant = JSON.parse(read("examples/claude-app/src/i18n/messages/zh-Hant.json"));
  assert.equal(zhHans.Artifacts, "Artifacts");
  assert.equal(zhHans["New artifact"], "新建 Artifact");
  assert.equal(zhHans["New session"], "新会话");
  assert.equal(zhHans.Sessions, "会话");
  assert.equal(zhHans["Default model"], "默认模型");
  assert.equal(zhHans.Scheduled, "计划任务");
  assert.equal(zhHans["How can I help you today?"], "今天我能帮你做什么？");
  assert.equal(zhHant.Artifacts, "Artifacts");
  assert.equal(zhHant["New artifact"], "新增 Artifact");
  assert.equal(zhHant["New session"], "新工作階段");
  assert.equal(zhHant.Sessions, "工作階段");
  assert.equal(zhHant["Default model"], "預設模型");
  assert.equal(zhHant.Scheduled, "排程任務");
  assert.equal(zhHant["How can I help you today?"], "今天我能幫你什麼？");
  assert.equal(zhHans.Active, "活跃");
  assert.equal(zhHant.Active, "作用中");
  assert.equal(zhHans.Fork, "派生");
  assert.equal(zhHant.Permissions, "權限");
  assert.equal(zhHant["Nest under"], "移至其下");
  assert.equal(zhHant["Web fetch"], "網頁擷取");

  const menu = JSON.parse(read("examples/claude-app/electron/menu-i18n.json"));
  assert.equal(menu["zh-Hant"].Edit, "編輯");
  assert.equal(menu["zh-Hant"].Copy, "複製");
  assert.equal(menu["zh-Hant"].Paste, "貼上");
  assert.equal(menu["zh-Hant"].Window, "視窗");
});

test("non-Chinese core terminology is human-reviewed against machine translation errors", async () => {
  const load = (loc) => JSON.parse(fs.readFileSync(new URL(`../examples/claude-app/src/i18n/messages/${loc}.json`, import.meta.url), "utf8"));
  const de = load("de-DE");
  const fr = load("fr-FR");
  const es = load("es-ES");
  const it = load("it-IT");
  const pt = load("pt-BR");
  const id = load("id-ID");
  const ja = load("ja-JP");
  const ko = load("ko-KR");
  const hi = load("hi-IN");

  // direction/geometry senses must not collapse into correctness/judgement senses
  assert.equal(ko.Right, "오른쪽", "ko Right is a dock direction, not agreement");
  assert.equal(hi.Right, "दाएँ", "hi Right is a dock direction");
  // product and computing terms must not translate into everyday objects or offices
  assert.equal(ko.Artifacts, "아티팩트", "ko Artifacts must not be archaeological relics");
  assert.equal(hi.Artifacts, "आर्टिफैक्ट", "hi Artifacts must not be artworks");
  assert.equal(ja.Branch, "ブランチ", "ja Branch must not be a branch office");
  assert.equal(ko.Branch, "브랜치", "ko Branch must not be a branch office");
  assert.equal(de.Branch, "Branch", "de Branch must not be Zweigstelle");
  assert.equal(fr.Sessions, "Sessions", "fr Sessions must not be cinema showings");
  assert.equal(de.Sessions, "Sessions", "de Sessions must not be parliamentary sittings");
  assert.equal(de.Fork, "Fork", "de Fork must not be cutlery");
  assert.equal(hi.Fork, "फोर्क", "hi Fork must not be cutlery");
  assert.equal(it.Pin, "Fissa", "it Pin must not be a sewing pin");
  assert.equal(id.Recover, "Pulihkan", "id Recover must not mean healing from illness");
  assert.equal(hi.Unarchive, "संग्रह से हटाएँ", "hi Unarchive must not be a pomegranate blossom");
  // macOS product names stay English
  assert.equal(fr.Finder, "Finder");
  assert.equal(es.Finder, "Finder");
  // computing senses must not collapse into physical-world senses
  assert.equal(de.Environment, "Umgebung", "de computing environment");
  assert.equal(es.Environment, "Entorno", "es computing environment must not be ecology");
  assert.equal(fr["Match system"], "Comme le système", "fr Match system must not be correspondence");
  assert.equal(ja["Match system"], "システムに合わせる", "ja Match system must not be a sports match");
  assert.equal(ko.Cloud === "클라우드" || !!ko.Cloud, true, "ko Cloud exists");
  assert.equal(hi.Cloud, "क्लाउड", "hi Cloud must not be a rain cloud");
  assert.equal(ja.memory, "メモリ", "ja AI memory must not be nostalgia");
  assert.equal(ko.memory, "메모리", "ko AI memory must not be nostalgia");
  assert.equal(de.Memory, "Erinnerung", "de AI memory stays consistent");
  // undo must not collide with cancel
  assert.notEqual(ko.Undo, ko.Cancel, "ko Undo must differ from Cancel");
  // theme names are product names in every locale
  for (const loc of [de, fr, es, it, pt, id, ja, ko, hi]) {
    assert.equal(loc["Warm Sans"], "Warm Sans", "theme names stay in English");
    assert.equal(loc["Paper Minimal"], "Paper Minimal");
    assert.equal(loc["Warm Charcoal"], "Warm Charcoal");
  }
});

test("Electron native menus follow the renderer locale through the preload bridge", () => {
  const main = read("examples/claude-app/electron/main.mjs");
  const preload = read("examples/claude-app/electron/preload.cjs");
  const menu = JSON.parse(read("examples/claude-app/electron/menu-i18n.json"));
  assert.match(preload, /desktop:set-locale/);
  assert.match(preload, /setLocale/);
  assert.match(main, /menu-i18n\.json/);
  assert.match(main, /ipcMain\.on\("desktop:set-locale"/);
  assert.match(main, /buildAppMenu\(/);
  for (const [code] of EXPECTED_LANGUAGES) {
    assert.ok(menu[code], `${code} missing from generated Electron menu catalog`);
    for (const key of ["Edit", "Undo", "Redo", "Cut", "Copy", "Paste", "Select All", "View", "Window"]) {
      assert.equal(typeof menu[code][key], "string", `${code} missing Electron menu key ${key}`);
    }
  }
  assert.notEqual(menu["zh-Hans"].Edit, "Edit");
  assert.notEqual(menu["zh-Hant"].Edit, "Edit");
});

test("localized fixture helpers translate catalogued mock content but preserve user-generated text and file extensions", async () => {
  const lib = await import("../examples/claude-app/scripts/i18n-lib.mjs");
  assert.equal(typeof lib.extractMockSchemaKeys, "function");
  const keys = lib.extractMockSchemaKeys();
  assert.ok(keys.includes("Hello"));
  assert.ok(!keys.includes("warm_parchment_tokens_reference.md"), "file extensions must not be catalogued as translatable text");
  const context = read("examples/claude-app/src/i18n/I18nContext.tsx");
  assert.match(context, /localizeSessions/);
  assert.match(context, /localizeProjects/);
});
