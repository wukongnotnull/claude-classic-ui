import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTokens, checkGenerated } from "../scripts/build-tokens.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function copyTokens() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cds-tokens-"));
  fs.cpSync(path.join(ROOT, "assets/tokens"), path.join(tmp, "assets/tokens"), { recursive: true });
  return tmp;
}

test("resolves var() chains per scope", () => {
  const { json } = buildTokens(ROOT);
  assert.equal(json.tokens.light["--cds-surface-1"], "#faf9f5");
  assert.equal(json.tokens.dark["--cds-surface-1"], "#262624");
  assert.equal(json.tokens.light["--cds-radius-composer"], "20px");
  assert.equal(json.tokens.light["--radius-card"], "calc(8px + 4px)");
  assert.equal(json.tokens.fontSystem["--cds-prose-leading"], "1.62");
  assert.ok(!("--cds-radius-composer" in json.tokens.dark), "dark holds only values that differ from light");
});

test("carries runtime constants that CSS cannot express", () => {
  const { json } = buildTokens(ROOT);
  assert.equal(json.runtime.guards.scrollPinCooldownMs, 150);
  assert.equal(json.runtime.springs.gentle, undefined);
});

test("committed generated files match the CSS source", () => {
  assert.deepEqual(checkGenerated(ROOT), []);
});

test("detects drift between CSS and generated files", () => {
  const tmp = copyTokens();
  const cssPath = path.join(tmp, "assets/tokens/claude-classic.css");
  fs.writeFileSync(cssPath, fs.readFileSync(cssPath, "utf8").replace("--cds-prose-leading: 1.68;", "--cds-prose-leading: 1.7;"));
  const problems = checkGenerated(tmp);
  assert.ok(problems.some((p) => p.includes("claude-classic.tokens.json") && p.includes("--cds-prose-leading")), problems.join("\n"));
});

test("fails loudly on unparsable CSS instead of writing output", () => {
  const tmp = copyTokens();
  fs.appendFileSync(path.join(tmp, "assets/tokens/claude-classic.css"), "\n:root { --broken: red;\n");
  assert.throws(() => buildTokens(tmp), /unbalanced/i);
});

test("no value is borrowed from upstream newer-version volumes", () => {
  const { json } = buildTokens(ROOT);
  const names = Object.keys(json.tokens.light);
  assert.deepEqual(names.filter((n) => n.startsWith("--cds-accent")), [], "the blue accent role is gone");
  assert.equal(json.tokens.dark["--cds-surface-popover"], "#30302e");
  assert.equal(json.tokens.light["--cds-artifact-min-width"], "420px");
  assert.equal(json.tokens.light["--cds-attachment-tile-size"], "120px");
});
