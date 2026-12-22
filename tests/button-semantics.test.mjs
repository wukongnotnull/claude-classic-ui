import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("share Copy link is a neutral utility button, not strong or clay", () => {
  const gallery = read("assets/preview/component-gallery.html");
  const galleryButton = gallery.match(/<button class="([^"]*)"[^>]*>\s*<svg class="cds-icon"[^>]*><use href="#ph-link"[^>]*><\/svg>\s*Copy link<\/button>/)?.[1] ?? "";
  assert.match(galleryButton, /cds-btn--secondary/, "gallery Copy link should use secondary");
  assert.doesNotMatch(galleryButton, /cds-btn--strong|cds-btn--primary/, "gallery Copy link must not use strong or clay");

  const preview = read("assets/preview/design-system-preview.html");
  const previewButton = preview.match(/<button class="([^"]*)" id="copyShareLinkBtn"/)?.[1] ?? "";
  assert.match(previewButton, /cds-btn--secondary/, "design preview Copy link should use secondary");
  assert.doesNotMatch(previewButton, /cds-btn--strong|cds-btn--primary/, "design preview Copy link must not use strong or clay");
});

test("dialog Save uses inverse strong for object/form confirmation", () => {
  const gallery = read("assets/preview/component-gallery.html");
  const footer = gallery.match(/<div class="cds-dialog-footer">[\s\S]*?<\/div>/)?.[0] ?? "";
  const save = footer.match(/<button class="([^"]*)"[^>]*>Save<\/button>/)?.[1] ?? "";
  assert.match(save, /cds-btn--strong/, "Save should use strong inverse emphasis");
  assert.doesNotMatch(save, /cds-btn--primary/, "Save is not a Claude action CTA");
});

test("button provenance records the adopted three-layer semantics", () => {
  const provenance = read("references/provenance.md");
  assert.match(provenance, /Claude 动作\/推进型 CTA/);
  assert.match(provenance, /Copy link.*secondary\/ghost/i);
  assert.doesNotMatch(provenance, /Save、Copy link 等非 Claude 动作的确认按钮/);
});

test("prototype reserves clay primary buttons for send/Claude actions", () => {
  const componentsDir = path.join(ROOT, "examples/claude-app/src/components");
  const offenders = [];
  for (const file of fs.readdirSync(componentsDir).filter((name) => name.endsWith(".tsx"))) {
    const rel = `examples/claude-app/src/components/${file}`;
    const source = read(rel);
    assert.doesNotMatch(source, /cds-btn--brand/, `${rel} must not reference the undefined brand button class`);
    if (/cds-btn--primary/.test(source) && !["Composer.tsx", "SidePanel.tsx"].includes(file)) {
      offenders.push(rel);
    }
  }
  assert.deepEqual(offenders, [], "only composer send affordances may use clay primary in the prototype");

  const composer = read("examples/claude-app/src/components/Composer.tsx");
  assert.match(composer, /className="cds-send-btn cds-btn-squish"/, "welcome composer uses the shared send primitive");
  const css = read("assets/tokens/claude-classic-components.css");
  const sendBlock = css.match(/\.cds-send-btn\s*\{[\s\S]*?\n\}/)?.[0] ?? "";
  assert.match(sendBlock, /background:\s*var\(--cds-fill-brand\)/, "send primitive is clay");
  assert.match(css, /\.cds-send-btn\[data-action="stop"\]\s*\{[\s\S]*?background:\s*var\(--cds-text-primary\)/, "stop uses the inverse action variant");
});
