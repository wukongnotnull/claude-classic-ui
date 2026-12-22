import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTokens } from "../scripts/build-tokens.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("modal backdrop keeps underlying text legible with a lighter veil and no frost", () => {
  const { json } = buildTokens(ROOT);
  assert.equal(json.tokens.light["--cds-backdrop"], "rgba(20, 20, 19, 0.04)");
  assert.equal(json.tokens.dark["--cds-backdrop"], "rgba(0, 0, 0, 0.10)");

  const components = fs.readFileSync(path.join(ROOT, "assets/tokens/claude-classic-components.css"), "utf8");
  const backdrop = components.match(/\.cds-modal-backdrop\s*\{[^}]*\}/)?.[0] ?? "";
  assert.ok(backdrop, "modal backdrop rule exists");
  assert.doesNotMatch(backdrop, /backdrop-filter/);
});
