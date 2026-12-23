import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
export const APP_ROOT = path.resolve(SCRIPT_DIR, "..");
export const SRC_ROOT = path.join(APP_ROOT, "src");
export const MESSAGES_DIR = path.join(SRC_ROOT, "i18n/messages");
export const OVERRIDES_PATH = path.join(SRC_ROOT, "i18n/overrides.json");
export const MENU_I18N_PATH = path.join(APP_ROOT, "electron/menu-i18n.json");

export const LOCALE_CODES = [
  "zh-Hans",
  "zh-Hant",
  "en-US",
  "fr-FR",
  "de-DE",
  "hi-IN",
  "id-ID",
  "it-IT",
  "ja-JP",
  "ko-KR",
  "pt-BR",
  "es-419",
  "es-ES",
];

export const ELECTRON_MENU_KEYS = [
  "About {appName}",
  "Services",
  "Hide {appName}",
  "Hide Others",
  "Unhide",
  "Quit {appName}",
  "Edit",
  "Undo",
  "Redo",
  "Cut",
  "Copy",
  "Paste",
  "Select All",
  "View",
  "Reload",
  "Force Reload",
  "Toggle Developer Tools",
  "Reset Zoom",
  "Zoom In",
  "Zoom Out",
  "Toggle Full Screen",
  "Window",
  "Minimize",
  "Zoom",
  "Close",
  "Bring All to Front",
];

const CANONICAL_UI_VALUES = [
  "Light",
  "Dark",
  "Cloud",
  "Read",
  "Ungrouped",
  "In review",
  "No pull request",
  "all changes",
  "working tree",
  "Hello, night owl",
  "Good morning",
  "Good afternoon",
  "Good evening",
  "New conversation",
  "Attached files for review.",
  "Thinking…",
  "Local Workspace Connector",
  "Editorial Review Skill",
  "Read-only local workspace index for the prototype.",
  "Checks prose tone and semantic token usage.",
  "Help me create a plugin.",
];

const TECHNICAL_EXACT_STRINGS = new Set([
  "AudioContext",
  "CSSProperties",
  "False",
  "HTMLElement",
  "KeyboardEvent",
  "PointerEvent",
  "Promise",
  "ReactNode",
  "Record",
  "True",
  "A +",
  "AGENTS.md ›",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Enter",
  "Escape",
  "Home",
  "End",
  "Tab",
  "Backspace",
]);

const SOURCE_EXTENSIONS = new Set([".ts", ".tsx"]);
const VISIBLE_ATTRIBUTES = new Set([
  "aria-label",
  "ariaLabel",
  "placeholder",
  "title",
  "label",
  "header",
  "description",
  "emptyText",
  "tooltip",
]);
const VISIBLE_PROPERTIES = new Set([
  "ariaLabel",
  "content",
  "name",
  "previewText",
  "schedule",
  "sessionTitle",
  "status",
  "summary",
  "description",
  "emptyText",
  "header",
  "hint",
  "keywords",
  "label",
  "placeholder",
  "title",
  "tooltip",
]);
const COPY_CALLS = new Set(["onNotice", "onShowToast", "showToast", "setToast"]);
const TECHNICAL_STRINGS = new Set([]);

function walkFiles(dir, output = []) {
  if (!fs.existsSync(dir)) return output;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!["node_modules", "dist"].includes(entry.name)) walkFiles(full, output);
    } else if (SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
      output.push(full);
    }
  }
  return output;
}

export function sourceFiles() {
  return walkFiles(SRC_ROOT).sort();
}

export function readJson(filePath, fallback = {}) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

export function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

export function catalogPath(locale) {
  return path.join(MESSAGES_DIR, `${locale}.json`);
}

export function readCatalogs() {
  return Object.fromEntries(LOCALE_CODES.map((locale) => [locale, readJson(catalogPath(locale))]));
}

export function loadOverrides() {
  return readJson(OVERRIDES_PATH, {});
}

function parseSource(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const kind = filePath.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(filePath, text, ts.ScriptTarget.ES2022, true, kind);
}

function lineOf(sourceFile, node) {
  return sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1;
}

function stringLiteralText(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  return null;
}

function isTranslatorCall(node) {
  if (!ts.isCallExpression(node)) return false;
  const expression = node.expression;
  if (ts.isIdentifier(expression) && expression.text === "t") return true;
  return ts.isPropertyAccessExpression(expression) && expression.name.text === "t";
}

export function extractExplicitTranslationKeys() {
  const keys = new Set();
  for (const filePath of sourceFiles()) {
    const sourceFile = parseSource(filePath);
    const visit = (node) => {
      if (isTranslatorCall(node)) {
        const first = node.arguments[0];
        const text = first && stringLiteralText(first);
        if (text) keys.add(text);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }
  return [...keys].sort((a, b) => a.localeCompare(b));
}


export function extractCallAndArrayCopyKeys() {
  const keys = new Set();
  for (const filePath of sourceFiles()) {
    if (filePath.endsWith(path.join("src", "data", "mockData.ts"))) continue;
    const sourceFile = parseSource(filePath);
    const visit = (node) => {
      if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && looksLikeVisibleCopy(node.text) && !isInsideTranslatorCall(node)) {
        const parent = node.parent;
        if ((parent && ts.isArrayLiteralExpression(parent)) || (parent && ts.isCallExpression(parent))) {
          keys.add(node.text.replace(/\s+/g, " ").trim());
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }
  return [...keys].sort((a, b) => a.localeCompare(b));
}


const MOCK_COPY_PROPERTIES = new Set([
  "content",
  "customInstructions",
  "description",
  "error",
  "name",
  "previewText",
  "schedule",
  "sessionTitle",
  "status",
  "summary",
  "thinking",
  "timestamp",
  "title",
  "updatedAt",
  "updatedLabel",
]);

function splitFileStem(value) {
  const match = String(value).match(/^(.+)(\.[A-Za-z0-9]{1,8})$/);
  return match ? match[1] : null;
}

function objectLiteralHasProperty(objectLiteral, name) {
  return objectLiteral.properties.some(
    (property) => ts.isPropertyAssignment(property) && property.name.getText() === name
  );
}

export function extractMockSchemaKeys() {
  const filePath = path.join(SRC_ROOT, "data", "mockData.ts");
  const keys = new Set();
  if (!fs.existsSync(filePath)) return [];
  const sourceFile = parseSource(filePath);
  const visit = (node) => {
    if (ts.isPropertyAssignment(node) && MOCK_COPY_PROPERTIES.has(node.name.getText(sourceFile))) {
      const text = stringLiteralText(node.initializer);
      if (text) {
        const normalized = text.trim();
        if (!normalized) return;
        const parentObject = ts.isPropertyAssignment(node) && ts.isObjectLiteralExpression(node.parent) ? node.parent : null;
        if (parentObject && objectLiteralHasProperty(parentObject, "initials")) return;
        if (node.name.getText(sourceFile) === "name" && parentObject && objectLiteralHasProperty(parentObject, "branch")) return;
        const stem = node.name.getText(sourceFile) === "name" ? splitFileStem(normalized) : null;
        keys.add(stem ?? normalized);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return [...keys].sort((a, b) => a.localeCompare(b));
}

export function extractSettingsKeywordKeys() {
  const filePath = path.join(SRC_ROOT, "components", "SettingsModal.tsx");
  const keys = new Set();
  if (!fs.existsSync(filePath)) return [];
  const sourceFile = parseSource(filePath);
  const visit = (node) => {
    if (
      ts.isPropertyAssignment(node) &&
      node.name.getText(sourceFile) === "keywords" &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      for (const element of node.initializer.elements) {
        const text = stringLiteralText(element);
        if (text) keys.add(text.trim());
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return [...keys].filter(Boolean).sort((a, b) => a.localeCompare(b));
}

export function extractVisibleConfigurationKeys() {
  const files = sourceFiles().filter((filePath) => !filePath.endsWith(path.join("src", "data", "mockData.ts")));
  return [...new Set(scanVisibleConfigurationCopy(files).map((finding) => finding.text))].sort((a, b) => a.localeCompare(b));
}

function hasAncestor(node, predicate) {
  let current = node.parent;
  while (current) {
    if (predicate(current)) return true;
    current = current.parent;
  }
  return false;
}

export function extractConditionalCopyKeys() {
  const keys = new Set();
  for (const filePath of sourceFiles()) {
    if (filePath.includes(`${path.sep}i18n${path.sep}`)) continue;
    const sourceFile = parseSource(filePath);
    const visit = (node) => {
      if (
        (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) &&
        !isInsideTranslatorCall(node) &&
        hasAncestor(node, ts.isConditionalExpression) &&
        !hasAncestor(node, (ancestor) => ts.isJsxAttribute(ancestor) && ancestor.name.getText(sourceFile) === "className")
      ) {
        const normalized = node.text.replace(/\s+/g, " ").trim();
        if (looksLikeVisibleCopy(normalized)) keys.add(splitFileStem(normalized) ?? normalized);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }
  return [...keys].sort((a, b) => a.localeCompare(b));
}

export function extractCatalogKeys() {
  return [
    ...new Set([
      ...extractExplicitTranslationKeys(),
      ...extractVisibleConfigurationKeys(),
      ...extractConditionalCopyKeys(),
      ...extractCallAndArrayCopyKeys(),
      ...extractMockSchemaKeys(),
      ...extractSettingsKeywordKeys(),
      ...ELECTRON_MENU_KEYS,
      ...CANONICAL_UI_VALUES,
    ]),
  ].sort((a, b) => a.localeCompare(b));
}

export function validateCatalogs(expectedKeys, { includeElectron = true } = {}) {
  const errors = [];
  const catalogs = readCatalogs();
  const expected = new Set(expectedKeys);
  for (const locale of LOCALE_CODES) {
    const catalog = catalogs[locale];
    if (!catalog || typeof catalog !== "object" || Array.isArray(catalog)) {
      errors.push(`${locale}: catalog missing or not an object`);
      continue;
    }
    const actual = new Set(Object.keys(catalog));
    for (const key of expected) {
      if (!actual.has(key)) errors.push(`${locale}: missing key ${JSON.stringify(key)}`);
      else if (typeof catalog[key] !== "string" || catalog[key].trim() === "") {
        errors.push(`${locale}: empty translation for ${JSON.stringify(key)}`);
      }
    }
    for (const key of actual) {
      if (!expected.has(key)) errors.push(`${locale}: extra key ${JSON.stringify(key)}`);
    }
  }
  const en = catalogs["en-US"] ?? {};
  for (const [key, value] of Object.entries(en)) {
    if (value !== key) errors.push(`en-US: non-identity value for ${JSON.stringify(key)}`);
  }
  for (const locale of LOCALE_CODES.filter((code) => code !== "en-US")) {
    for (const key of expected) {
      const source = en[key];
      const translated = catalogs[locale]?.[key];
      if (typeof source !== "string" || typeof translated !== "string") continue;
      for (const difference of protectionDifferences(source, translated, locale)) {
        errors.push(`${locale}: ${JSON.stringify(key)} ${difference}`);
      }
    }
  }
  if (includeElectron) {
    for (const key of ELECTRON_MENU_KEYS) {
      if (!expected.has(key)) errors.push(`electron menu key is not in extraction: ${JSON.stringify(key)}`);
    }
  }
  return { errors, catalogs };
}

const LETTER_PATTERN = /\p{L}/u;
const URL_PATTERN = /^(?:https?:\/\/|mailto:)\S+$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_PATTERN = /^--[a-z0-9-]+$/i;
const CLASS_PATTERN = /^[a-z][a-z0-9]*(?:-+[a-z0-9]+)+$/;
const SHORTCUT_PATTERN = /^[⌘⇧⌥⌃+A-Za-z0-9,.←→↑↓\s]+$/;
const PATH_PATTERN = /^(?:~|\.{1,2}|\/|[A-Za-z]:\\)[^\s]*$/;
const VERSION_PATTERN = /^v?\d+(?:\.\d+)+$/;
const IDENTIFIER_PATTERN = /^[A-Za-z_$][A-Za-z0-9_$]*(?:::[A-Za-z_$][A-Za-z0-9_$]*)?$/;

export function looksLikeVisibleCopy(value) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (text.length < 2 || !LETTER_PATTERN.test(text)) return false;
  if (TECHNICAL_STRINGS.has(text) || TECHNICAL_STRINGS.has(text.toLowerCase())) return false;
  if (TECHNICAL_EXACT_STRINGS.has(text)) return false;
  if (/^[a-z][A-Za-z0-9]*$/.test(text)) return false;
  if (/^(?:\[|:scope|input,|[.#])[\S\s]*$/.test(text)) return false;
  if (/^var\(--/.test(text)) return false;
  if (/^\(?prefers-/.test(text)) return false;
  if (/^\d+(?:\.\d+)?\s?(?:px|ms|s|d|h|w|m|y|%)$/.test(text)) return false;
  if (/^\d+(?:\.\d+)?\s?(?:B|KB|MB|GB)$/i.test(text)) return false;
  if (/^\d+(?:px)?(?:\s+\d+(?:px)?)+$/.test(text)) return false;
  if (/^(?:calc|linear-gradient|radial-gradient)\(/.test(text)) return false;
  if (/^\d+px\s+solid\s+/.test(text)) return false;
  if (/^[Mm]\d/.test(text)) return false;
  if (/^[a-z]{2}(?:-[A-Z][A-Za-z0-9]+)+$/.test(text)) return false;
  if (URL_PATTERN.test(text) || EMAIL_PATTERN.test(text) || TOKEN_PATTERN.test(text)) return false;
  if (CLASS_PATTERN.test(text) || PATH_PATTERN.test(text) || VERSION_PATTERN.test(text)) return false;
  if (/^[⌘⇧⌥⌃]/.test(text) && SHORTCUT_PATTERN.test(text)) return false;
  if (/^--?/.test(text)) return false;
  if (/^[\w-]+\.(?:css|json|tsx?|jsx?|mjs|cjs|md|png|svg|webp?|html?)$/i.test(text)) return false;
  if (/^[a-z0-9]+(?:\/[a-z0-9._-]+)+$/i.test(text)) return false;
  if (IDENTIFIER_PATTERN.test(text) && text === text.toLowerCase()) return false;
  return true;
}

function isInsideTranslatorCall(node) {
  let current = node.parent;
  while (current) {
    if (isTranslatorCall(current)) return true;
    current = current.parent;
  }
  return false;
}

function addRawCopyFinding(findings, sourceFile, filePath, node, text, kind) {
  const normalized = String(text).replace(/\s+/g, " ").trim();
  if (!looksLikeVisibleCopy(normalized) || isInsideTranslatorCall(node)) return;
  findings.push({
    file: path.relative(APP_ROOT, filePath),
    line: lineOf(sourceFile, node),
    kind,
    text: normalized,
  });
}

export function scanVisibleConfigurationCopy(files = sourceFiles()) {
  const findings = [];
  for (const filePath of files) {
    if (filePath.includes(`${path.sep}i18n${path.sep}`)) continue;
    const sourceFile = parseSource(filePath);
    const visit = (node) => {
      if (ts.isPropertyAssignment(node) && VISIBLE_PROPERTIES.has(node.name.getText(sourceFile))) {
        const text = stringLiteralText(node.initializer);
        if (text) addRawCopyFinding(findings, sourceFile, filePath, node.initializer, text, "object-property");
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }
  return findings;
}

export function scanRawCopy(files = sourceFiles()) {
  const findings = [];
  for (const filePath of files) {
    if (filePath.includes(`${path.sep}i18n${path.sep}`)) continue;
    const sourceFile = parseSource(filePath);
    const visit = (node) => {
      if (ts.isJsxText(node)) {
        addRawCopyFinding(findings, sourceFile, filePath, node, node.getText(sourceFile), "jsx-text");
      }
      if (ts.isJsxAttribute(node) && VISIBLE_ATTRIBUTES.has(node.name.getText(sourceFile))) {
        const initializer = node.initializer;
        if (initializer && ts.isStringLiteral(initializer)) {
          addRawCopyFinding(findings, sourceFile, filePath, initializer, initializer.text, "jsx-attribute");
        } else if (initializer && ts.isJsxExpression(initializer) && initializer.expression) {
          const text = stringLiteralText(initializer.expression);
          if (text) addRawCopyFinding(findings, sourceFile, filePath, initializer.expression, text, "jsx-attribute");
        }
      }
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && COPY_CALLS.has(node.expression.text)) {
        const text = node.arguments[0] && stringLiteralText(node.arguments[0]);
        if (text) addRawCopyFinding(findings, sourceFile, filePath, node.arguments[0], text, "toast-call");
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
  }
  return findings;
}

const PROTECTION_RULES = [
  ["codeFence", /```[\s\S]*?```/g],
  ["inlineCode", /`[^`\n]+`/g],
  ["url", /https?:\/\/[^\s)>\]]+/gi],
  ["email", /\b[^\s@]+@[^\s@]+\.[^\s@]+\b/g],
  ["placeholder", /\{[A-Za-z][A-Za-z0-9_]*\}/g],
  ["shortcut", /(?:[⌘⇧⌥⌃][A-Za-z0-9,.←→↑↓]?)+/g],
  ["cssToken", /--cds-[a-z0-9-]+/gi],
  ["version", /\bv?\d+\.\d+\.\d+\b/g],
  ["brand", /\b(?:Claude(?:\s+(?:Sonnet|Opus|Haiku)\s+4| Code)?|Anthropic)\b/g],
];

// Product feature names with no accurate, natural Chinese translation stay in
// English for the Chinese locales only (spec 3.7, user decision 2026-12-24).
const LOCALE_PROTECTION_RULES = {
  "zh-Hans": [["productTerm", /\b[Aa]rtifacts?\b/g]],
  "zh-Hant": [["productTerm", /\b[Aa]rtifacts?\b/g]],
};

function protectionRulesFor(locale) {
  return [...PROTECTION_RULES, ...(LOCALE_PROTECTION_RULES[locale] ?? [])];
}

export function maskProtected(source, locale) {
  const replacements = [];
  let text = String(source);
  const put = (value, kind) => {
    const token = `zxq${replacements.length}qzx`;
    replacements.push({ token, value, kind });
    return token;
  };
  for (const [kind, pattern] of protectionRulesFor(locale)) {
    text = text.replace(pattern, (value) => {
      const existing = replacements.find((item) => item.value === value && value.length <= 24 && !/\s/.test(value));
      return existing ? existing.token : put(value, kind);
    });
  }
  return { text, replacements };
}

export function unmaskProtected(text, replacements) {
  let output = String(text);
  for (const item of [...replacements].reverse()) {
    output = output.replace(new RegExp(item.token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), item.value);
  }
  return output;
}

function protectedUnits(source, kind, locale) {
  const rule = protectionRulesFor(locale).find(([name]) => name === kind);
  if (!rule) return [];
  return [...String(source).matchAll(new RegExp(rule[1].source, rule[1].flags))].map((match) => match[0]).sort();
}

export function protectionDifferences(source, translated, locale) {
  const differences = [];
  for (const [kind] of protectionRulesFor(locale)) {
    const before = protectedUnits(source, kind, locale);
    const after = protectedUnits(translated, kind, locale);
    // Embedded product terms are proper nouns in Chinese: capitalization is
    // normalized there, so compare case-insensitively (number still matters).
    const normalize = kind === "productTerm" ? (value) => value.toLowerCase() : (value) => value;
    if (before.length !== after.length || before.some((value, index) => normalize(value) !== normalize(after[index]))) {
      differences.push(`${kind} protection mismatch`);
    }
  }
  return differences;
}

export function sortedCatalogObject(keys, existing = {}, translations = {}) {
  const output = {};
  for (const key of [...keys].sort((a, b) => a.localeCompare(b))) {
    output[key] = translations[key] ?? existing[key] ?? key;
  }
  return output;
}
