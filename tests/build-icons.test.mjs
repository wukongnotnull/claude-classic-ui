import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkIconSprites, injectSprite, spriteMarkup } from "../scripts/build-icons.mjs";
import { iconGlyphProblems } from "../scripts/verify-classic-ui.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("sprite exposes every shipped icon as a Phosphor 256 symbol and includes the 12-petal brand spark", () => {
  const sprite = spriteMarkup(ROOT);
  assert.match(sprite, /<symbol id="ph-x" viewBox="0 0 256 256">/);
  assert.match(sprite, /<symbol id="ph-star" viewBox="0 0 256 256">/);
  assert.match(sprite, /<symbol id="ph-star-fill"/);
  assert.match(sprite, /<symbol id="claude-classic-spark" viewBox="0 0 32 32">/);
  assert.ok(!/fill="currentColor"/.test(sprite), "symbols inherit fill from .cds-icon / .cds-spark-icon");
  assert.ok(fs.existsSync(path.join(ROOT, "assets/icons/claude-classic-spark.svg")), "spark SVG exists in assets/icons/");
  assert.ok(fs.existsSync(path.join(ROOT, "assets/icons/sprite.svg")), "standalone sprite.svg is generated for framework apps");
});

test("injectSprite replaces only the marked region and needs the markers", () => {
  const page = "<body>\n<!-- cds-icons:start -->old<!-- cds-icons:end -->\n<p>keep</p></body>";
  const out = injectSprite(page, "<svg>new</svg>");
  assert.ok(out.includes("<svg>new</svg>") && !out.includes("old") && out.includes("<p>keep</p>"));
  assert.throws(() => injectSprite("<body></body>", "<svg/>"), /cds-icons:start/);
});

test("preview pages embed the current sprite", () => {
  assert.deepEqual(checkIconSprites(ROOT), []);
});

test("unicode glyphs standing in for icons are rejected", () => {
  assert.match(iconGlyphProblems("p.html", '<body><button title="close">✕</button></body>').join(), /✕/);
  assert.match(iconGlyphProblems("p.html", "<body><script>btn.textContent = 'v2 ▾';</script></body>").join(), /▾/);
  assert.deepEqual(iconGlyphProblems("p.html", "<body><h2>000 → 1000</h2><svg class=\"cds-icon\"><use href=\"#ph-x\"/></svg></body>"), []);
});
