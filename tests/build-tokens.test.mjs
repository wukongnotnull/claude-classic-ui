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

test("generates Tailwind v4 CSS theme with dark variant and non-circular tokens", () => {
  const { files } = buildTokens(ROOT);
  const v4 = files["assets/tokens/tailwind.classic.v4.css"];
  assert.ok(v4, "should generate assets/tokens/tailwind.classic.v4.css");
  assert.match(v4, /@custom-variant\s+dark\s*\(/);
  assert.match(v4, /@theme\s+inline\s*\{/);
  assert.match(v4, /--color-surface-1:\s*var\(--cds-surface-1\);/);
  assert.match(v4, /--radius-composer:\s*var\(--cds-radius-composer\);/);
  assert.doesNotMatch(v4, /--radius-card:\s*var\(--radius-card\)/, "must not self-reference --radius-card");
});

test("core and prose CSS have no duplicate declarations, stale alignment comments, or Preflight-vulnerable lists", () => {
  const core = fs.readFileSync(path.join(ROOT, "assets/tokens/claude-classic.css"), "utf8");
  const prose = fs.readFileSync(path.join(ROOT, "assets/tokens/claude-classic-prose.css"), "utf8");
  const comp = fs.readFileSync(path.join(ROOT, "assets/tokens/claude-classic-components.css"), "utf8");
  assert.equal((core.match(/--cds-traffic-close\s*:/g) || []).length, 1, "no duplicate --cds-traffic-close");
  assert.doesNotMatch(core, /Left-aligned warm user block/i);
  assert.doesNotMatch(comp, /Left-Aligned Full-Width User Block/i);
  assert.match(prose, /\.cds-prose\s+ul\s*\{[^}]*list-style-type:\s*disc/s);
  assert.match(prose, /\.cds-prose\s+ol\s*\{[^}]*list-style-type:\s*decimal/s);
});
