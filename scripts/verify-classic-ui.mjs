#!/usr/bin/env node
/**
 * verify-classic-ui.mjs
 * Zero-dependency validator for:
 *   1. Self-checking this Skill package (`node scripts/verify-classic-ui.mjs`)
 *   2. Auditing any downstream project directory (`node scripts/verify-classic-ui.mjs <target-dir>`)
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTokens, checkGenerated } from "./build-tokens.mjs";
import { checkIconSprites } from "./build-icons.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILL_ROOT = path.resolve(__dirname, "..");

const FORBIDDEN_BINARY_EXTS = new Set([".ttf", ".otf", ".woff", ".woff2", ".mp3", ".wav", ".m4a"]);

function walkFiles(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name === "dist" || entry.name === "build") {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, result);
    } else {
      result.push(full);
    }
  }
  return result;
}

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;
  const raw = match[1];
  const nameMatch = raw.match(/^name:\s*(.+)$/m);
  const descBlock = raw.match(/^description:\s*(?:>-\s*\r?\n((?:\s+.+\r?\n?)+)|(.+))$/m);
  const name = nameMatch ? nameMatch[1].trim().replace(/^["']|["']$/g, "") : "";
  const description = descBlock
    ? (descBlock[1] ? descBlock[1].replace(/\s+/g, " ").trim() : descBlock[2].trim().replace(/^["']|["']$/g, ""))
    : "";
  return { name, description };
}

function checkRelativeMarkdownLinks(mdPath, errors) {
  const content = fs.readFileSync(mdPath, "utf8");
  const relFile = path.relative(SKILL_ROOT, mdPath);
  const linkRe = /\[[^\]]+\]\(([^)]+)\)/g;
  let m;
  while ((m = linkRe.exec(content)) !== null) {
    const href = m[1].trim();
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    if (href.startsWith("file://")) {
      errors.push(`${relFile}: contains machine-specific file:// link (${href}); use relative paths for portable skills`);
      continue;
    }
    const cleanHref = href.split("#")[0];
    if (!cleanHref) continue;
    const resolved = path.resolve(path.dirname(mdPath), cleanHref);
    if (!fs.existsSync(resolved)) {
      errors.push(`${relFile}: broken relative link -> ${href}`);
    }
  }
}

const CSS_RULE_EXTS = new Set([".css", ".scss", ".html", ".vue", ".svelte"]);
const TEXT_EXTS = new Set([...CSS_RULE_EXTS, ".tsx", ".jsx", ".ts", ".js"]);
const CLAY_CONFIRMED_SELECTOR = /spark|send|primary|brand|think|stream|cursor|dot|drop|drag|resiz|pulse|logo|approval|focus|new-chat|language-option|popover-item\[data-selected="true"\]|(?:aria-checked="true"|data-checked="true")[^\n{]*switch|switch\[(?:data-checked|aria-checked)="true"\]|toggle\[aria-checked="true"\]|\[role="switch"\]\[aria-checked="true"\]/i;
const CLAY_VALUE = /var\(--(?:cds-clay[\w-]*|brand|cds-fill-brand[\w-]*)\b|#d97757|#c6613f/i;
const TEXT_SELECTOR = /text|label|caption|hint|muted|secondary|placeholder|subtitle|description|timestamp/i;
const STATE_SELECTOR = /:disabled|\[disabled|aria-disabled|enter|exit|leave|appear|hidden|closed|collapsed|fade|skeleton/i;
const HEX = /#[0-9a-f]{3,8}\b/gi;

function cssRules(content) {
  const rules = [];
  const src = content.replace(/\/\*[\s\S]*?\*\//g, "");
  for (const m of src.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim().split(/[;\n]/).pop().trim();
    if (selector && !selector.startsWith("@")) rules.push({ selector, body: m[2] });
  }
  return rules;
}

/** The last compound selector is the element the rule styles. */
function subjects(selector) {
  return selector.split(",").map((s) => s.trim().split(/[\s>+~]+/).pop() || "");
}

function pxOf(body, prop) {
  const m = body.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*(\\d+(?:\\.\\d+)?)px\\s*(?:;|$|!)`, "i"));
  return m ? Number(m[1]) : null;
}

export function auditContent(rel, content) {
  const issues = [];
  const warnings = [];
  const notes = [];
  const ext = path.extname(rel).toLowerCase();

  if (/sandbox\s*=\s*["'][^"']*allow-same-origin/i.test(content)) {
    issues.push(`${rel}: iframe sandbox must NOT include allow-same-origin`);
  }
  if (/<select[\s>]/i.test(content)) {
    warnings.push(`${rel}: raw <select> detected (native OS dropdown breaks warm parchment popover styling; use custom CDS Popover)`);
  }
  if (!CSS_RULE_EXTS.has(ext)) return { issues, warnings, notes };

  let bareHex = 0;
  const usesTokens = content.includes("var(--cds-");
  for (const { selector, body } of cssRules(content)) {
    const subject = subjects(selector).join(" ");

    if (/background(?:-color)?\s*:\s*#(?:fcfcfb|000000|000|0b0b0b|151515)\b/i.test(body)) {
      issues.push(`${rel}: "${selector}" uses a cold-white/dead-black background (classic palette is #FAF9F5 light / #262624 dark)`);
    }
    if (/composer$/i.test(subject.replace(/[\[:].*$/, ""))) {
      const r = pxOf(body, "border-radius");
      if (r !== null && r !== 20) issues.push(`${rel}: "${selector}" composer border-radius is ${r}px; classic composer is fixed at 20px`);
    }
    if (/user[-_]?(?:block|message|bubble)$/i.test(subject.replace(/[\[:].*$/, ""))) {
      const r = pxOf(body, "border-radius");
      if (r !== null && r !== 18) issues.push(`${rel}: "${selector}" user bubble border-radius is ${r}px; it must be 18px`);
      if (/(?:^|[;\s])width\s*:\s*100%/i.test(body) && !/editing/i.test(selector)) {
        issues.push(`${rel}: "${selector}" makes the user message full-width; it is a right-aligned bubble that fits its content`);
      }
      if (/margin-right\s*:\s*auto|(?:align-self|justify-self)\s*:\s*(?:flex-)?start/i.test(body)) {
        issues.push(`${rel}: "${selector}" makes the user message left-aligned; user bubbles sit on the right`);
      }
    }
    const opacity = body.match(/(?:^|[;\s])opacity\s*:\s*(0?\.\d+)/i);
    if (opacity && TEXT_SELECTOR.test(subject) && !STATE_SELECTOR.test(selector)) {
      issues.push(`${rel}: "${selector}" weakens text with opacity ${opacity[1]}; use --cds-text-secondary / --cds-text-muted`);
    }
    const visible = body.split(";").filter((d) => !/^\s*--/.test(d) && !/mask/i.test(d)).join(";");
    const confirmedClay = selector.split(",").every((s) => CLAY_CONFIRMED_SELECTOR.test(s.trim()));
    if (CLAY_VALUE.test(visible) && !confirmedClay) {
      notes.push(`${rel}: "${selector}" uses clay in a new spot; preview with the user before finalizing (SKILL.md rule 2)`);
    }
    if (usesTokens) {
      bareHex += (visible.match(HEX) || []).length;
    }
  }
  if (bareHex) warnings.push(`${rel}: ${bareHex} bare hex colour(s) alongside --cds-* tokens; use semantic tokens instead`);
  return { issues, warnings, notes };
}

const PREVIEW_SCAFFOLD = /^(?:\*|html|body|\.(?:preview|gallery|spec|swatch|ramp|radius|demo)[\w-]*|\.shell-frame|\.hidden)(?![\w-])/;

/** Preview pages may only carry page scaffolding; component styles belong in components.css. */
export function previewStyleProblems(rel, html) {
  const problems = [];
  for (const block of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) {
    for (const { selector } of cssRules(block[1])) {
      for (const sel of selector.split(",").map((s) => s.trim())) {
        if (!PREVIEW_SCAFFOLD.test(sel)) problems.push(`${rel}: <style> defines component selector "${sel}"; move it to claude-classic-components.css`);
      }
    }
  }
  return problems;
}

const ICON_GLYPHS = /[\u2190\u2191\u2193\u25a0-\u25ff\u2605\u2606\u2699\u2713-\u2718\u2726\u{1F300}-\u{1FAFF}]/gu;

/** Unicode glyphs must not stand in for icons; use the Phosphor sprite (<use href="#ph-...">). */
export function iconGlyphProblems(rel, html) {
  const body = html.slice(Math.max(0, html.indexOf("<body")));
  const found = [...new Set(body.match(ICON_GLYPHS) || [])];
  return found.length ? [`${rel}: unicode glyph(s) ${found.join(" ")} used as icons; use Phosphor SVGs from assets/icons/`] : [];
}

function verifySelf() {
  const errors = [];
  const warnings = [];

  // 1. Validate SKILL.md frontmatter
  const skillMdPath = path.join(SKILL_ROOT, "SKILL.md");
  if (!fs.existsSync(skillMdPath)) {
    errors.push("Missing SKILL.md at skill root");
  } else {
    const skillMd = fs.readFileSync(skillMdPath, "utf8");
    const fm = parseFrontmatter(skillMd);
    if (!fm) {
      errors.push("SKILL.md is missing YAML frontmatter");
    } else {
      const dirName = path.basename(SKILL_ROOT);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fm.name) || fm.name.length > 64) {
        errors.push(`SKILL.md name "${fm.name}" violates Agent Skills naming spec`);
      }
      if (fm.name !== dirName) {
        warnings.push(`SKILL.md name "${fm.name}" differs from directory "${dirName}" (expected to match when installed)`);
      }
      if (!fm.description || fm.description.length > 1024) {
        errors.push(`SKILL.md description must be 1..1024 chars (got ${fm.description.length})`);
      }
    }
    const lineCount = skillMd.split(/\r?\n/).length;
    if (lineCount > 500) {
      warnings.push(`SKILL.md has ${lineCount} lines (recommended <= 500 for progressive disclosure)`);
    }
  }

  // 2. Check all Markdown files for portable links
  for (const file of walkFiles(SKILL_ROOT)) {
    if (file.endsWith(".md")) checkRelativeMarkdownLinks(file, errors);
  }

  // 3. Generated token files must match the CSS source of truth
  let light = {};
  let dark = {};
  try {
    errors.push(...checkGenerated(SKILL_ROOT));
    ({ light, dark } = buildTokens(SKILL_ROOT).json.tokens);
  } catch (err) {
    errors.push(`Token generation failed: ${err.message}`);
  }
  const palette = [
    [light, "--cds-surface-1", "#faf9f5"], [light, "--cds-surface-0", "#f5f4ed"], [light, "--cds-bg-user-message", "#f0eee6"],
    [dark, "--cds-surface-1", "#262624"], [dark, "--cds-surface-0", "#1f1e1d"], [dark, "--cds-surface-3", "#30302e"],
    [dark, "--cds-bg-user-message", "#141413"], [light, "--cds-radius-composer", "20px"],
    [light, "--cds-message-bubble-radius", "18px"], [light, "--cds-sidebar-width", "288px"],
    [light, "--cds-sidebar-row-height", "38px"], [light, "--cds-scrollbar-size", "6px"],
  ];
  for (const [scope, name, expected] of palette) {
    if (scope[name] !== expected) errors.push(`${name} must be ${expected} (got ${scope[name]})`);
  }

  // 4. Validate 3-layer CSS files & var() closure
  const cssRelPaths = [
    "assets/tokens/claude-classic.css",
    "assets/tokens/claude-classic-prose.css",
    "assets/tokens/claude-classic-components.css",
  ];
  const definedVars = new Set();
  const usedVars = new Set();
  const css = {};
  for (const rel of cssRelPaths) {
    const full = path.join(SKILL_ROOT, rel);
    if (!fs.existsSync(full)) {
      errors.push(`Missing CSS asset: ${rel}`);
      continue;
    }
    css[rel] = fs.readFileSync(full, "utf8");
    const opens = (css[rel].match(/\{/g) || []).length;
    const closes = (css[rel].match(/\}/g) || []).length;
    if (opens !== closes) errors.push(`${rel}: unbalanced braces (${opens} { vs ${closes} })`);
    for (const m of css[rel].matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) definedVars.add(m[1]);
    for (const m of css[rel].matchAll(/var\((--[a-zA-Z0-9_-]+)/g)) usedVars.add(m[1]);
  }
  const missingVars = [...usedVars].filter((v) => !definedVars.has(v));
  if (missingVars.length) {
    errors.push(`Undefined CSS variables referenced: ${missingVars.join(", ")}`);
  }

  // 5. Layers 2 and 3 obey the rules the skill imposes on downstream projects
  for (const rel of cssRelPaths.slice(1)) {
    if (!css[rel]) continue;
    const { issues, warnings: w, notes: n } = auditContent(rel, css[rel]);
    errors.push(...issues, ...n);
    for (const msg of w) (/bare hex/.test(msg) ? errors : warnings).push(msg);
  }
  const core = css[cssRelPaths[0]] || "";
  const components = css[cssRelPaths[2]] || "";
  for (const mode of ["system", "dyslexic"]) {
    if (!core.includes(`[data-font="${mode}"]`)) errors.push(`claude-classic.css must define [data-font="${mode}"]`);
  }
  if (!/font-family:\s*var\(--cds-font-prose\)/.test(css[cssRelPaths[1]] || "")) {
    errors.push("claude-classic-prose.css must bind prose to var(--cds-font-prose)");
  }
  if (!/::selection\s*\{[^}]*var\(--cds-selection-bg\)/.test(core)) errors.push("claude-classic.css must style ::selection with --cds-selection-bg");
  if (!core.includes('[data-window-active="false"]')) errors.push('claude-classic.css must define [data-window-active="false"]');
  if (!/\.cds-user-block-content\[data-collapsed="true"\]\s*\{[^}]*max-height:\s*300px/.test(components)) {
    errors.push("components.css must collapse user blocks at 300px");
  }
  if (!/\.cds-user-block-wrap\s*\{[^}]*align-items:\s*flex-end/.test(components)) errors.push("components.css must right-align user bubbles");
  if (!/\.cds-user-block\s*\{[^}]*max-width:\s*85%/.test(components)) errors.push("components.css must cap user bubbles at 85% width");

  // 6. Validate preview HTML references & inline JS
  const previewPath = path.join(SKILL_ROOT, "assets/preview/design-system-preview.html");
  if (fs.existsSync(previewPath)) {
    const html = fs.readFileSync(previewPath, "utf8");
    for (const cssName of ["claude-classic.css", "claude-classic-prose.css", "claude-classic-components.css"]) {
      if (!html.includes(`../tokens/${cssName}`)) {
        errors.push(`Preview HTML missing link to ../tokens/${cssName}`);
      }
    }
    for (const scriptMatch of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
      try {
        new Function(scriptMatch[1]);
      } catch (err) {
        errors.push(`Preview HTML inline JS syntax error: ${err.message}`);
      }
    }
  } else {
    errors.push("Missing assets/preview/design-system-preview.html");
  }

  for (const page of ["design-system-preview.html", "component-gallery.html"]) {
    const rel = `assets/preview/${page}`;
    if (!fs.existsSync(path.join(SKILL_ROOT, rel))) {
      errors.push(`Missing ${rel}`);
      continue;
    }
    const pageHtml = fs.readFileSync(path.join(SKILL_ROOT, rel), "utf8");
    errors.push(...previewStyleProblems(rel, pageHtml), ...iconGlyphProblems(rel, pageHtml), ...auditContent(rel, pageHtml.replace(/<style[\s\S]*?<\/style>/g, "")).issues);
  }
  try {
    errors.push(...checkIconSprites(SKILL_ROOT));
  } catch (err) {
    errors.push(`Icon sprite check failed: ${err.message}`);
  }

  // 7. Enforce zero proprietary binary font/audio assets
  for (const file of walkFiles(SKILL_ROOT)) {
    const ext = path.extname(file).toLowerCase();
    if (FORBIDDEN_BINARY_EXTS.has(ext)) {
      errors.push(`Forbidden binary font/audio asset found: ${path.relative(SKILL_ROOT, file)}`);
    }
  }

  console.log(`[claude-classic-ui] Self-check: ${definedVars.size} CSS vars verified.`);
  for (const w of warnings) console.warn(`  WARN: ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`  FAIL: ${e}`);
    process.exit(1);
  }
  console.log("  PASS: Skill package complies with Agent Skills spec and Classic Claude UI rules.");
}

function auditTarget(targetDir) {
  const absTarget = path.resolve(targetDir);
  if (!fs.existsSync(absTarget)) {
    console.error(`Target path not found: ${absTarget}`);
    process.exit(1);
  }
  const files = walkFiles(absTarget);
  const issues = [];
  const warnings = [];
  const notes = [];
  let usesClassicTokens = false;
  let bindsProseFont = false;

  for (const file of files) {
    const rel = path.relative(absTarget, file);
    const ext = path.extname(file).toLowerCase();
    if (FORBIDDEN_BINARY_EXTS.has(ext)) {
      issues.push(`${rel}: forbidden proprietary binary font/audio asset`);
      continue;
    }
    if (!TEXT_EXTS.has(ext)) continue;
    const content = fs.readFileSync(file, "utf8");
    const baseName = path.basename(file);
    if (content.includes("--cds-surface-1") || content.includes("claude-classic.css")) usesClassicTokens = true;
    if (content.includes("--cds-font-prose") || content.includes("cds-prose") || content.includes("claude-classic-prose.css")) bindsProseFont = true;
    if (baseName === "claude-classic.css" || baseName === "tailwind.classic.v4.css") continue;
    const result = auditContent(rel, content);
    issues.push(...result.issues);
    warnings.push(...result.warnings);
    notes.push(...result.notes);
  }

  if (!usesClassicTokens) {
    warnings.push("No references to claude-classic.css or --cds-surface-1 tokens detected in target directory.");
  } else if (!bindsProseFont) {
    warnings.push('Assistant prose is not bound to var(--cds-font-prose) / .cds-prose; the [data-font] three-mode switch will have no effect.');
  }

  console.log(`[claude-classic-ui] Audited ${files.length} files in ${absTarget}`);
  for (const w of warnings) console.warn(`  WARN: ${w}`);
  for (const n of notes) console.log(`  NOTE: ${n}`);
  console.log("  NOTE: static checks cannot prove interaction guards (IME, scroll pin, drag dead zone); run the manual acceptance checklist in SKILL.md.");
  if (issues.length) {
    for (const i of issues) console.error(`  FAIL: ${i}`);
    process.exit(1);
  }
  console.log("  PASS: No hard classic-UI rule violations found.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const arg = process.argv[2];
  if (!arg || arg === "--self") {
    verifySelf();
  } else {
    auditTarget(arg);
  }
}
