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
    checkRelativeMarkdownLinks(skillMdPath, errors);
  }

  // 2. Check all Markdown files for portable links
  for (const mdRel of ["README.md", "AGENTS.md", "references/design-system.md", "references/interaction-guards.md"]) {
    const full = path.join(SKILL_ROOT, mdRel);
    if (fs.existsSync(full)) checkRelativeMarkdownLinks(full, errors);
  }

  // 3. Validate JSON tokens
  const jsonPath = path.join(SKILL_ROOT, "assets/tokens/claude-classic.tokens.json");
  try {
    const parsed = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    if (parsed.color?.semantic?.light?.surface1?.toLowerCase() !== "#faf9f5") {
      errors.push("Tokens JSON light surface1 must be #faf9f5");
    }
    if (parsed.color?.semantic?.dark?.surface1?.toLowerCase() !== "#262624") {
      errors.push("Tokens JSON dark surface1 must be #262624");
    }
  } catch (err) {
    errors.push(`Invalid tokens JSON: ${err.message}`);
  }

  // 4. Validate 3-layer CSS files & var() closure
  const cssRelPaths = [
    "assets/tokens/claude-classic.css",
    "assets/tokens/claude-classic-prose.css",
    "assets/tokens/claude-classic-components.css",
  ];
  const definedVars = new Set();
  const usedVars = new Set();
  for (const rel of cssRelPaths) {
    const full = path.join(SKILL_ROOT, rel);
    if (!fs.existsSync(full)) {
      errors.push(`Missing CSS asset: ${rel}`);
      continue;
    }
    const css = fs.readFileSync(full, "utf8");
    const opens = (css.match(/\{/g) || []).length;
    const closes = (css.match(/\}/g) || []).length;
    if (opens !== closes) errors.push(`${rel}: unbalanced braces (${opens} { vs ${closes} })`);
    for (const m of css.matchAll(/(--[a-zA-Z0-9_-]+)\s*:/g)) definedVars.add(m[1]);
    for (const m of css.matchAll(/var\((--[a-zA-Z0-9_-]+)/g)) usedVars.add(m[1]);
  }
  const missingVars = [...usedVars].filter((v) => !definedVars.has(v));
  if (missingVars.length) {
    errors.push(`Undefined CSS variables referenced: ${missingVars.join(", ")}`);
  }

  // 5. Validate preview HTML references & inline JS
  const previewPath = path.join(SKILL_ROOT, "assets/preview/design-system-preview.html");
  if (fs.existsSync(previewPath)) {
    const html = fs.readFileSync(previewPath, "utf8");
    for (const cssName of ["claude-classic.css", "claude-classic-prose.css", "claude-classic-components.css"]) {
      if (!html.includes(`../tokens/${cssName}`)) {
        errors.push(`Preview HTML missing link to ../tokens/${cssName}`);
      }
    }
    const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
    if (scriptMatch) {
      try {
        new Function(scriptMatch[1]);
      } catch (err) {
        errors.push(`Preview HTML inline JS syntax error: ${err.message}`);
      }
    }
  } else {
    errors.push("Missing assets/preview/design-system-preview.html");
  }

  // 6. Enforce zero proprietary binary font/audio assets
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
  const textExts = new Set([".css", ".scss", ".html", ".tsx", ".jsx", ".ts", ".js", ".vue", ".svelte"]);

  let usesClassicTokens = false;

  for (const file of files) {
    const rel = path.relative(absTarget, file);
    const ext = path.extname(file).toLowerCase();
    if (FORBIDDEN_BINARY_EXTS.has(ext)) {
      issues.push(`${rel}: forbidden proprietary binary font/audio asset`);
      continue;
    }
    if (!textExts.has(ext)) continue;
    const content = fs.readFileSync(file, "utf8");

    if (content.includes("--cds-surface-1") || content.includes("claude-classic.css")) {
      usesClassicTokens = true;
    }
    if (/background(?:-color)?\s*:\s*#(?:fcfcfb|000000|000\b|0b0b0b|151515)/i.test(content)) {
      warnings.push(`${rel}: detected cold-white/pure-black background (classic palette uses #FAF9F5 light / #262624 dark)`);
    }
    if (/sandbox\s*=\s*["'][^"']*allow-same-origin/i.test(content)) {
      issues.push(`${rel}: iframe sandbox must NOT include allow-same-origin`);
    }
    if (/<select[\s>]/i.test(content)) {
      warnings.push(`${rel}: raw <select> detected (native OS dropdown breaks warm parchment popover styling; use custom CDS Popover)`);
    }
  }

  if (!usesClassicTokens) {
    warnings.push("No references to claude-classic.css or --cds-surface-1 tokens detected in target directory.");
  }

  console.log(`[claude-classic-ui] Audited ${files.length} files in ${absTarget}`);
  for (const w of warnings) console.warn(`  WARN: ${w}`);
  if (issues.length) {
    for (const i of issues) console.error(`  FAIL: ${i}`);
    process.exit(1);
  }
  console.log("  PASS: No hard classic-UI rule violations found.");
}

const arg = process.argv[2];
if (!arg || arg === "--self") {
  verifySelf();
} else {
  auditTarget(arg);
}
