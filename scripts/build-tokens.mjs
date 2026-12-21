#!/usr/bin/env node
/**
 * build-tokens.mjs
 * Generates claude-classic.tokens.json and tailwind.classic.config.js from
 * assets/tokens/claude-classic.css (the single source of truth).
 *
 *   node scripts/build-tokens.mjs          write generated files
 *   node scripts/build-tokens.mjs --check  exit 1 if committed files drifted
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TOKENS_DIR = "assets/tokens";
const JSON_REL = `${TOKENS_DIR}/claude-classic.tokens.json`;
const TAILWIND_REL = `${TOKENS_DIR}/tailwind.classic.config.js`;
const TAILWIND_V4_REL = `${TOKENS_DIR}/tailwind.classic.v4.css`;

const DARK = '[data-mode="dark"]';
const INACTIVE = '[data-window-active="false"]';
const SCOPES = {
  light: [":root"],
  dark: [":root", DARK],
  fontSystem: [":root", '[data-font="system"]'],
  fontDyslexic: [":root", '[data-font="dyslexic"]'],
  macosDesktop: [":root", '[data-platform="macos-desktop"]'],
  windowInactiveLight: [":root", INACTIVE],
  windowInactiveDark: [":root", DARK, INACTIVE, `${DARK}${INACTIVE}`],
};

function topLevelRules(css, file) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const rules = [];
  let depth = 0;
  let selectorStart = 0;
  let bodyStart = 0;
  for (let i = 0; i < src.length; i++) {
    if (src[i] === "{") {
      if (depth === 0) bodyStart = i + 1;
      depth++;
    } else if (src[i] === "}") {
      depth--;
      if (depth < 0) throw new Error(`${file}: unbalanced braces`);
      if (depth === 0) {
        rules.push({ selector: src.slice(selectorStart, bodyStart - 1).trim(), body: src.slice(bodyStart, i) });
        selectorStart = i + 1;
      }
    }
  }
  if (depth !== 0) throw new Error(`${file}: unbalanced braces`);
  return rules;
}

function declarationsBySelector(css, file) {
  const map = new Map();
  for (const { selector, body } of topLevelRules(css, file)) {
    if (selector.startsWith("@")) continue;
    const decls = {};
    for (const m of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) decls[m[1]] = m[2].replace(/\s+/g, " ").trim();
    if (!Object.keys(decls).length) continue;
    for (const sel of selector.split(",").map((s) => s.trim())) {
      map.set(sel, { ...(map.get(sel) || {}), ...decls });
    }
  }
  return map;
}

function resolve(value, vars, seen = []) {
  return value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (_, name, fallback) => {
    if (seen.includes(name)) throw new Error(`Circular var() reference: ${[...seen, name].join(" -> ")}`);
    if (name in vars) return resolve(vars[name], vars, [...seen, name]);
    if (fallback !== undefined) return resolve(fallback.trim(), vars, seen);
    throw new Error(`Undefined CSS variable ${name}`);
  });
}

function tailwindConfig(light) {
  const v = (name) => `var(${name}, ${light[name]})`;
  const q = (s) => `'${s.replace(/'/g, "\\'")}'`;
  const block = (obj, indent) =>
    Object.entries(obj)
      .map(([k, val]) => `${indent}${/^[A-Za-z_]\w*$/.test(k) || /^\d+$/.test(k) ? k : q(k)}: ${typeof val === "string" ? q(val) : `{\n${block(val, indent + "  ")}\n${indent}}`},`)
      .join("\n");
  const theme = {
    colors: {
      clay: { DEFAULT: v("--cds-clay"), brand: v("--brand"), hover: v("--cds-clay-hover"), light: v("--cds-clay-light") },
      ivory: light["--cds-ivory"],
      slateInk: light["--cds-slate"],
      oat: v("--cds-oat"),
      surface: {
        0: "var(--cds-surface-0)", 1: "var(--cds-surface-1)", 2: "var(--cds-surface-2)", 3: "var(--cds-surface-3)",
        popover: "var(--cds-surface-popover)", user: "var(--cds-bg-user-message)", code: "var(--cds-code-bg)",
      },
      ink: { primary: "var(--cds-text-primary)", secondary: "var(--cds-text-secondary)", muted: "var(--cds-text-muted)" },
      borderToken: { DEFAULT: "var(--cds-border)", strong: "var(--cds-border-strong)" },
      danger: "var(--cds-danger)", success: "var(--cds-success)", warning: "var(--cds-warning)",
    },
    borderRadius: {
      xs: v("--radius-xs"), sm: v("--radius-sm"), md: v("--radius-md"), lg: v("--radius-lg"),
      panel: v("--cds-panel-radius"), xl: v("--radius-xl"), card: v("--radius-card"), "2xl": v("--radius-2xl"),
      bubble: v("--cds-message-bubble-radius"), composer: v("--cds-radius-composer"), pill: v("--cds-radius-pill"),
    },
    boxShadow: {
      sm: "var(--cds-shadow-sm)", md: "var(--cds-shadow-md)", lg: "var(--cds-shadow-lg)",
      popover: "var(--cds-shadow-popover)", "floating-sidebar": "var(--cds-shadow-floating-sidebar)",
      panel: "var(--cds-panel-shadow)", "panel-hover": "var(--cds-panel-shadow-hover)",
      composer: "var(--cds-shadow-composer)", "composer-hover": "var(--cds-shadow-composer-hover)",
      "composer-focus": "var(--cds-shadow-composer-focus)", focus: "var(--cds-focus-shadow)", "drop-glow": "var(--cds-shadow-drop-glow)",
    },
    transitionTimingFunction: {
      swift: "var(--cds-ease-swift)", expand: "var(--cds-ease-expand)", snap: "var(--cds-ease-snap)",
      overshoot: "var(--cds-ease-overshoot)", pop: "var(--cds-ease-pop)",
    },
    transitionDuration: {
      fast: light["--cds-dur-fast"], snap: light["--cds-dur-snap"], base: light["--cds-dur-base"],
      sheet: light["--cds-dur-sheet"], slow: light["--cds-dur-slow"],
    },
    animation: {
      "message-fade-up": `cds-message-fade-up 0.42s ${light["--cds-ease-overshoot"]}`,
      "spark-generate": "cds-spark-generate 3.2s linear infinite",
      "stream-cursor": "cds-stream-cursor 0.9s ease-in-out infinite",
      "quiet-dot": `timeline-quiet-dot 1.9s ${light["--cds-ease-pulse"]} infinite`,
      "clay-breathe": "dframe-clay-breathe 3s ease-in-out infinite",
      "skeleton-sweep": "cds-skeleton-sweep 2s linear infinite",
      "saved-decay": `saved-check-decay 0.35s ${light["--cds-ease-out"]} 2.2s forwards`,
    },
  };
  for (const group of Object.values(theme)) {
    for (const val of Object.values(group).flatMap((x) => (typeof x === "string" ? [x] : Object.values(x)))) {
      if (val === undefined) throw new Error("Tailwind template references a token missing from claude-classic.css");
      for (const m of val.matchAll(/var\((--[\w-]+)/g)) {
        if (!(m[1] in light)) throw new Error(`Tailwind template references undefined ${m[1]}`);
      }
    }
  }
  return `/**
 * GENERATED by scripts/build-tokens.mjs from claude-classic.css. Do not edit.
 * Tailwind CSS v3 theme extension for claude-classic-ui. Pair with:
 *   @import "./claude-classic.css";
 *   @import "./claude-classic-prose.css";
 *   @import "./claude-classic-components.css";
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class', '[data-mode="dark"]'],
  theme: {
    extend: {
${block(theme, "      ")}
      fontFamily: {
        sans: ['var(--cds-font-sans)'],
        serif: ['var(--cds-font-serif)'],
        prose: ['var(--cds-font-prose)'],
        voice: ['var(--cds-font-serif)'],
        mono: ['var(--cds-font-mono)'],
        dyslexic: ['var(--cds-font-dyslexic)'],
      },
    },
  },
  plugins: [],
};
`;
}

function tailwindV4Css(light) {
  const entries = [
    ["--color-clay", "var(--cds-clay)"],
    ["--color-clay-brand", "var(--brand)"],
    ["--color-clay-hover", "var(--cds-clay-hover)"],
    ["--color-clay-light", "var(--cds-clay-light)"],
    ["--color-ivory", light["--cds-ivory"]],
    ["--color-slate-ink", light["--cds-slate"]],
    ["--color-oat", "var(--cds-oat)"],
    ["--color-surface-0", "var(--cds-surface-0)"],
    ["--color-surface-1", "var(--cds-surface-1)"],
    ["--color-surface-2", "var(--cds-surface-2)"],
    ["--color-surface-3", "var(--cds-surface-3)"],
    ["--color-surface-popover", "var(--cds-surface-popover)"],
    ["--color-surface-user", "var(--cds-bg-user-message)"],
    ["--color-surface-code", "var(--cds-code-bg)"],
    ["--color-ink-primary", "var(--cds-text-primary)"],
    ["--color-ink-secondary", "var(--cds-text-secondary)"],
    ["--color-ink-muted", "var(--cds-text-muted)"],
    ["--color-border-token", "var(--cds-border)"],
    ["--color-border-token-strong", "var(--cds-border-strong)"],
    ["--color-danger", "var(--cds-danger)"],
    ["--color-success", "var(--cds-success)"],
    ["--color-warning", "var(--cds-warning)"],
    ["--radius-panel", "var(--cds-panel-radius)"],
    ["--radius-card", "calc(var(--cds-panel-radius) + 4px)"],
    ["--radius-bubble", "var(--cds-message-bubble-radius)"],
    ["--radius-composer", "var(--cds-radius-composer)"],
    ["--radius-pill", "var(--cds-radius-pill)"],
    ["--shadow-sm", "var(--cds-shadow-sm)"],
    ["--shadow-md", "var(--cds-shadow-md)"],
    ["--shadow-lg", "var(--cds-shadow-lg)"],
    ["--shadow-popover", "var(--cds-shadow-popover)"],
    ["--shadow-floating-sidebar", "var(--cds-shadow-floating-sidebar)"],
    ["--shadow-panel", "var(--cds-panel-shadow)"],
    ["--shadow-panel-hover", "var(--cds-panel-shadow-hover)"],
    ["--shadow-composer", "var(--cds-shadow-composer)"],
    ["--shadow-composer-hover", "var(--cds-shadow-composer-hover)"],
    ["--shadow-composer-focus", "var(--cds-shadow-composer-focus)"],
    ["--shadow-focus", "var(--cds-focus-shadow)"],
    ["--shadow-drop-glow", "var(--cds-shadow-drop-glow)"],
    ["--font-sans", "var(--cds-font-sans)"],
    ["--font-serif", "var(--cds-font-serif)"],
    ["--font-prose", "var(--cds-font-prose)"],
    ["--font-mono", "var(--cds-font-mono)"],
    ["--font-dyslexic", "var(--cds-font-dyslexic)"],
    ["--ease-swift", "var(--cds-ease-swift)"],
    ["--ease-expand", "var(--cds-ease-expand)"],
    ["--ease-snap", "var(--cds-ease-snap)"],
    ["--ease-overshoot", "var(--cds-ease-overshoot)"],
    ["--ease-pop", "var(--cds-ease-pop)"],
  ];
  for (const [, val] of entries) {
    if (val === undefined) throw new Error("Tailwind v4 template references a token missing from claude-classic.css");
    for (const m of val.matchAll(/var\((--[\w-]+)/g)) {
      if (!(m[1] in light)) throw new Error(`Tailwind v4 template references undefined ${m[1]}`);
    }
  }
  const body = entries.map(([k, v]) => `  ${k}: ${v};`).join("\n");
  return `/* ==========================================================================
 * GENERATED by scripts/build-tokens.mjs from claude-classic.css. Do not edit.
 * Tailwind CSS v4 theme bridge for claude-classic-ui. Pair with CSS layers:
 *   @import "tailwindcss";
 *   @import "./claude-classic.css" layer(base);
 *   @import "./claude-classic-prose.css" layer(components);
 *   @import "./claude-classic-components.css" layer(components);
 *   @import "./tailwind.classic.v4.css";
 * ========================================================================== */

@custom-variant dark (&:where([data-mode="dark"], [data-mode="dark"] *, .dark, .dark *));

@theme inline {
${body}
}
`;
}

export function buildTokens(root = SKILL_ROOT) {
  const cssRel = `${TOKENS_DIR}/claude-classic.css`;
  const bySelector = declarationsBySelector(fs.readFileSync(path.join(root, cssRel), "utf8"), cssRel);
  const runtime = JSON.parse(fs.readFileSync(path.join(root, `${TOKENS_DIR}/claude-classic.runtime.json`), "utf8"));

  const resolved = {};
  for (const [scope, selectors] of Object.entries(SCOPES)) {
    const raw = Object.assign({}, ...selectors.map((s) => bySelector.get(s) || {}));
    resolved[scope] = Object.fromEntries(Object.entries(raw).map(([k, val]) => [k, resolve(val, raw)]));
  }
  const tokens = { light: resolved.light };
  for (const scope of Object.keys(SCOPES).slice(1)) {
    tokens[scope] = Object.fromEntries(Object.entries(resolved[scope]).filter(([k, val]) => resolved.light[k] !== val));
  }

  const { meta, ...runtimeRest } = runtime;
  const json = {
    $schema: "https://design-tokens.org/schema/draft",
    meta: { ...meta, generatedFrom: cssRel, notice: "GENERATED by scripts/build-tokens.mjs. Do not edit; edit the CSS or claude-classic.runtime.json." },
    tokens,
    runtime: runtimeRest,
  };
  return {
    json,
    files: {
      [JSON_REL]: `${JSON.stringify(json, null, 2)}\n`,
      [TAILWIND_REL]: tailwindConfig(resolved.light),
      [TAILWIND_V4_REL]: tailwindV4Css(resolved.light),
    },
  };
}

export function checkGenerated(root = SKILL_ROOT) {
  const problems = [];
  const { json, files } = buildTokens(root);
  for (const [rel, expected] of Object.entries(files)) {
    const full = path.join(root, rel);
    const actual = fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null;
    if (actual === expected) continue;
    let detail = "";
    if (rel === JSON_REL && actual) {
      try {
        const onDisk = JSON.parse(actual).tokens || {};
        const keys = [];
        for (const [scope, vars] of Object.entries(json.tokens)) {
          for (const k of new Set([...Object.keys(vars), ...Object.keys(onDisk[scope] || {})])) {
            if (vars[k] !== onDisk[scope]?.[k]) keys.push(`${scope}.${k}`);
          }
        }
        if (keys.length) detail = ` (${keys.slice(0, 8).join(", ")}${keys.length > 8 ? ", ..." : ""})`;
      } catch {
        detail = " (invalid JSON on disk)";
      }
    }
    problems.push(`${rel} is out of date with claude-classic.css${detail}; run node scripts/build-tokens.mjs`);
  }
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.includes("--check")) {
      const problems = checkGenerated();
      for (const p of problems) console.error(`  FAIL: ${p}`);
      if (problems.length) process.exit(1);
      console.log("  PASS: generated token files match claude-classic.css");
    } else {
      const { files } = buildTokens();
      for (const [rel, content] of Object.entries(files)) {
        fs.writeFileSync(path.join(SKILL_ROOT, rel), content);
        console.log(`  wrote ${rel}`);
      }
    }
  } catch (err) {
    console.error(`  FAIL: ${err.message}`);
    process.exit(1);
  }
}
