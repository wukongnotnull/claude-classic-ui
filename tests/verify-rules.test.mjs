import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { auditContent, previewStyleProblems } from "../scripts/verify-classic-ui.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fails = (css, file = "app.css") => auditContent(file, css).issues.join("\n");
const warns = (css, file = "app.css") => auditContent(file, css).warnings.join("\n");

test("composer radius must be 20px", () => {
  assert.match(fails(".chat-composer { border-radius: 12px; }"), /composer.*20px/i);
  assert.equal(fails(".chat-composer { border-radius: 20px; }"), "");
  assert.equal(fails(".chat-composer { border-radius: var(--cds-radius-composer); }"), "");
  assert.equal(fails(".composer-toolbar button { border-radius: 8px; }"), "", "descendants of the composer are not the composer");
});

test("user message is an 18px right-aligned bubble that fits its content", () => {
  assert.match(fails(".user-message { border-radius: 8px; }"), /18px/);
  assert.match(fails(".user-message { width: 100%; }"), /full-width/i);
  assert.match(fails(".user-bubble { align-self: flex-start; }"), /left-aligned/i);
  assert.match(fails(".user-bubble { margin-right: auto; }"), /left-aligned/i);
  assert.equal(fails(".user-message { border-radius: 18px; max-width: 85%; align-self: flex-end; }"), "");
});

test("text must not be weakened with opacity", () => {
  assert.match(fails(".hint-text { opacity: 0.6; }"), /opacity/);
  assert.match(fails(".row .label { color: var(--cds-text-primary); opacity: .5 }"), /opacity/);
  assert.equal(fails(".hint-text { color: var(--cds-text-muted); }"), "");
  assert.equal(fails(".fade-enter { opacity: 0; }"), "", "transition states are not text weakening");
  assert.equal(fails(".label:disabled { opacity: 0.5; }"), "", "disabled controls may dim");
});

test("cold white and dead black page backgrounds are rejected", () => {
  assert.match(fails("body { background: #000; }"), /background/);
  assert.match(fails(".app { background-color: #0B0B0B; }"), /background/);
  assert.equal(fails("body { background: var(--cds-surface-1); }"), "");
});

test("bare hex next to cds tokens is reported", () => {
  assert.match(warns(".card { background: var(--cds-surface-2); color: #333333; }"), /hex/i);
  assert.equal(warns(".card { background: var(--cds-surface-2); color: var(--cds-text-primary); }"), "");
  assert.equal(warns(":root { --my-token: #333333; } .card { color: var(--cds-text-primary); }"), "", "token definitions may hold hex");
});

test("clay is reserved for Claude actions", () => {
  assert.match(warns(".nav-link { color: var(--cds-clay); }"), /clay/i);
  assert.match(warns(".nav-link { color: #D97757; }"), /clay/i);
  assert.equal(warns(".send-button { background: var(--cds-fill-brand); }").match(/clay/i), null);
  assert.equal(warns(".cds-btn--primary { background: var(--cds-fill-brand); }").match(/clay/i), null);
});

test("existing hard rules still hold", () => {
  assert.match(fails('<iframe sandbox="allow-scripts allow-same-origin"></iframe>', "a.html"), /allow-same-origin/);
  assert.match(warns("<select><option>a</option></select>", "a.html"), /select/);
});

test("css-rule checks skip script files", () => {
  assert.equal(fails("const composer = { borderRadius: 12 }; // .composer { border-radius: 12px; }", "a.ts"), "");
});

test("preview pages carry scaffolding styles only", () => {
  const page = (css) => `<html><style>${css}</style></html>`;
  assert.match(previewStyleProblems("p.html", page(".cds-toast { color: red; }")).join(), /cds-toast/);
  assert.match(previewStyleProblems("p.html", page(".my-card:hover { color: red; }")).join(), /my-card/);
  assert.deepEqual(previewStyleProblems("p.html", page("html, body { margin: 0; } .preview-bar { top: 0; } .swatch-card:hover { top: 0; }")), []);
});

test("skill self-check passes", () => {
  const out = execFileSync("node", ["scripts/verify-classic-ui.mjs"], { cwd: ROOT, encoding: "utf8" });
  assert.match(out, /PASS/);
});

test("the skill's own layers use clay only where iron rule 2 allows", () => {
  const out = execFileSync("node", ["scripts/verify-classic-ui.mjs"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const run = execFileSync("sh", ["-c", "node scripts/verify-classic-ui.mjs 2>&1"], { cwd: ROOT, encoding: "utf8" });
  assert.ok(out.includes("PASS"));
  assert.doesNotMatch(run, /uses clay outside/);
  assert.equal(warns(".cds-new-chat-row { color: var(--cds-clay-emphasized); }").match(/clay/i), null);
  assert.equal(warns('.cds-popover-item[data-selected="true"] { background: var(--cds-clay-light); }').match(/clay/i), null);
  assert.match(warns(".cds-popover-item { color: var(--cds-clay); }"), /clay/i, "only the selected item may use clay");
  assert.match(warns(".cds-quota-fill { background: var(--cds-clay); }"), /clay/i);
});

test("auditing a downstream project does not false-positive on copied Skill token sheets", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cds-audit-"));
  fs.mkdirSync(path.join(tmp, "src/styles"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "assets/tokens/claude-classic.css"), path.join(tmp, "src/styles/claude-classic.css"));
  fs.copyFileSync(path.join(ROOT, "assets/tokens/claude-classic-prose.css"), path.join(tmp, "src/styles/claude-classic-prose.css"));
  fs.copyFileSync(path.join(ROOT, "assets/tokens/claude-classic-components.css"), path.join(tmp, "src/styles/claude-classic-components.css"));
  fs.writeFileSync(path.join(tmp, "src/index.css"), '@import "./styles/claude-classic.css";\n.app { background: var(--cds-surface-1); }\n');
  const out = execFileSync("sh", ["-c", `node scripts/verify-classic-ui.mjs "${tmp}" 2>&1`], { cwd: ROOT, encoding: "utf8" });
  assert.match(out, /PASS/);
  assert.doesNotMatch(out, /WARN:/, `unexpected warnings on copied Skill CSS:\n${out}`);
  assert.equal(warns(":root { --brand: #c6613f; }").match(/clay/i), null, "token definitions in :root are not clay UI misuse");
});
