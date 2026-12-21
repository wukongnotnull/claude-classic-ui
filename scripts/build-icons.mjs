#!/usr/bin/env node
/**
 * build-icons.mjs
 * Inlines assets/icons/*.svg (Phosphor, MIT) as <symbol> sprites into the preview
 * pages between <!-- cds-icons:start --> and <!-- cds-icons:end -->. Inline sprites
 * are required because browsers block external <use href> on file:// pages.
 *
 *   node scripts/build-icons.mjs          rewrite the marked regions
 *   node scripts/build-icons.mjs --check  exit 1 if a page embeds a stale sprite
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SKILL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const START = "<!-- cds-icons:start -->";
const END = "<!-- cds-icons:end -->";

export function spriteMarkup(root = SKILL_ROOT) {
  const dir = path.join(root, "assets/icons");
  const symbols = fs.readdirSync(dir).filter((f) => f.endsWith(".svg")).sort().map((file) => {
    const svg = fs.readFileSync(path.join(dir, file), "utf8");
    const viewBox = svg.match(/viewBox="([^"]+)"/)?.[1];
    const inner = svg.match(/<svg[^>]*>([\s\S]*)<\/svg>/)?.[1];
    if (!viewBox || !inner) throw new Error(`assets/icons/${file}: not a single-root SVG with a viewBox`);
    return `      <symbol id="ph-${path.basename(file, ".svg")}" viewBox="${viewBox}">${inner.trim()}</symbol>`;
  });
  return `<svg width="0" height="0" style="position:absolute;" aria-hidden="true">\n    <defs>\n${symbols.join("\n")}\n    </defs>\n  </svg>`;
}

export function injectSprite(html, sprite) {
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if (a === -1 || b === -1 || b < a) throw new Error(`missing ${START} ... ${END} markers`);
  return `${html.slice(0, a + START.length)}\n  ${sprite}\n  ${html.slice(b)}`;
}

function previewPages(root) {
  const dir = path.join(root, "assets/preview");
  return fs.readdirSync(dir).filter((f) => f.endsWith(".html")).map((f) => path.join(dir, f));
}

export function checkIconSprites(root = SKILL_ROOT) {
  const sprite = spriteMarkup(root);
  const problems = [];
  for (const file of previewPages(root)) {
    const rel = path.relative(root, file);
    const html = fs.readFileSync(file, "utf8");
    try {
      if (injectSprite(html, sprite) !== html) problems.push(`${rel} embeds a stale icon sprite; run node scripts/build-icons.mjs`);
    } catch (err) {
      problems.push(`${rel}: ${err.message}`);
    }
    for (const m of html.matchAll(/href="#ph-([\w-]+)"/g)) {
      if (!sprite.includes(`id="ph-${m[1]}"`)) problems.push(`${rel} uses icon ph-${m[1]} which is not in assets/icons/`);
    }
  }
  return problems;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.includes("--check")) {
      const problems = checkIconSprites();
      for (const p of problems) console.error(`  FAIL: ${p}`);
      if (problems.length) process.exit(1);
      console.log("  PASS: preview pages embed the current icon sprite");
    } else {
      const sprite = spriteMarkup();
      for (const file of previewPages(SKILL_ROOT)) {
        fs.writeFileSync(file, injectSprite(fs.readFileSync(file, "utf8"), sprite));
        console.log(`  wrote ${path.relative(SKILL_ROOT, file)}`);
      }
    }
  } catch (err) {
    console.error(`  FAIL: ${err.message}`);
    process.exit(1);
  }
}
