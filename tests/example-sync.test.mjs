import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

test("prototype token sheets stay byte-identical to the Skill sources", () => {
  for (const name of ["claude-classic.css", "claude-classic-prose.css", "claude-classic-components.css", "tailwind.classic.v4.css"]) {
    assert.equal(
      read(`examples/claude-app/src/styles/${name}`),
      read(`assets/tokens/${name}`),
      `${name} drifted from assets/tokens`
    );
  }
});

test("prototype unread dot uses the approved clay token", () => {
  const css = read("examples/claude-app/src/index.css");
  const block = css.match(/\.cds-unread-dot\s*\{[\s\S]*?\}/)?.[0] ?? "";
  assert.match(block, /background:\s*var\(--cds-clay\)/);
  assert.doesNotMatch(block, /--cds-warning/);
});

test("prototype settings switch uses the shared switch primitive", () => {
  const source = read("examples/claude-app/src/components/SettingsControls.tsx");
  assert.match(source, /className="cds-switch"/);
  assert.doesNotMatch(source, /--cds-clay-emphasized/);
  assert.doesNotMatch(source, /background: "var\(--cds-surface-2\)"/);
});

test("prototype Group and sort › Show uses checkbox items, not switches (issue #7)", () => {
  const sidebar = read("examples/claude-app/src/components/Sidebar.tsx");
  const show = sidebar.match(/id: "show",[\s\S]*?\n {6}\},/)?.[0] ?? "";
  assert.ok(show, "Show submenu not found in Sidebar.tsx");
  assert.doesNotMatch(sidebar.match(/const codeViewMenu[\s\S]*?\n {2}\};/)?.[0] ?? "", /switchOn/);
  assert.match(sidebar, /checkbox: codeView\[key\]/);
  assert.match(show, /checkbox: true/);
  const menu = read("examples/claude-app/src/components/NestedMenu.tsx");
  assert.match(menu, /className="cds-menu-checkbox"/);
});

test("prototype settings navigation shares the dialog surface (issue #9)", () => {
  const source = read("examples/claude-app/src/components/SettingsModal.tsx");
  const aside = source.match(/<aside className="[^"]+">/)?.[0] ?? "";
  assert.ok(aside, "Settings navigation aside not found");
  assert.match(aside, /bg-transparent/);
  assert.doesNotMatch(aside, /bg-surface-0/);
});

test("prototype Code sessions wire split view interactions (issue #10)", () => {
  const menu = read("examples/claude-app/src/utils/sessionMenu.ts");
  assert.match(menu, /ctx\.openSplitView\(s\.id\)/);
  const sidebar = read("examples/claude-app/src/components/Sidebar.tsx");
  assert.match(sidebar, /onOpenCodeSession\(s\.id, e\.altKey\)/);
  const pane = read("examples/claude-app/src/components/CodeSplitSessionPane.tsx");
  assert.match(pane, /data-split-session-pane/);
  assert.match(pane, /<Composer/);
  const app = read("examples/claude-app/src/App.tsx");
  assert.match(app, /openSessionInSplit/);
  assert.match(app, /splitSessions\.map/);
});


test("prototype split panes expose local session tool clusters (issue #11)", () => {
  const pane = read("examples/claude-app/src/components/CodeSplitSessionPane.tsx");
  assert.match(pane, /data-split-title-cluster/);
  assert.match(pane, /More options for \{title\}/);
  assert.match(pane, /aria-label=\{t\("Activity panel"\)\}/);
  assert.match(pane, /aria-label=\{t\("Expand split view"\)\}/);
  assert.match(pane, /aria-label=\{t\("Side panel"\)\}/);
  assert.match(pane, /<ActivityPanel/);
  assert.match(pane, /<MenuTrigger/);
  const app = read("examples/claude-app/src/App.tsx");
  assert.match(app, /expandedSplitPaneIndex/);
  assert.match(app, /splitActivityOpen/);
  assert.match(app, /toggleSplitPaneExpand/);
});

test("prototype sidebar marks every split-open session active (issue #11)", () => {
  const sidebar = read("examples/claude-app/src/components/Sidebar.tsx");
  assert.match(sidebar, /splitSessionIds/);
  const app = read("examples/claude-app/src/App.tsx");
  assert.match(app, /splitSessionIds=/);
});

test("prototype sidebar distinguishes the focused split row by fill strength (issue #11)", () => {
  const sidebar = read("examples/claude-app/src/components/Sidebar.tsx");
  // The focused pane's row keeps the strong active fill while the other split-open
  // rows use a lighter treatment, so the focus target reads at a glance.
  assert.match(sidebar, /focusedSplitSessionId/);
  assert.match(sidebar, /data-split-open/);
  assert.match(sidebar, /data-split-focused/);
  const app = read("examples/claude-app/src/App.tsx");
  assert.match(app, /focusedSplitSessionId=/);
  const css = read("examples/claude-app/src/styles/claude-classic-components.css");
  assert.match(css, /\.cds-session-row\[data-split-open="true"\]/);
  assert.match(css, /\.cds-session-row\[data-split-focused="true"\][^}]*--cds-clay/);
});

test("prototype normalizes split column fractions when panes are added or closed (issue #11)", () => {
  const app = read("examples/claude-app/src/App.tsx");
  // Explicit drag fractions rescale into the budget left by fairly-shared unset panes,
  // so a newly added column is never starved off-screen and totals never overflow.
  assert.match(app, /normalizedSplitColumnSizes/);
  assert.match(app, /widthFraction=\{normalizedSplitColumnSizes\[/);
});

test("prototype split pane header shares the dock tab row (issue #11)", () => {
  const pane = read("examples/claude-app/src/components/CodeSplitSessionPane.tsx");
  // The session header renders inside the dock-main column so the title cluster,
  // session tools, and dock tab strips share one title row like the local app.
  assert.ok(
    pane.indexOf("cds-dock-main") < pane.indexOf("cds-session-split-header"),
    "session header should render inside the dock-main column"
  );
});

test("prototype split columns are drag-resizable (issue #11)", () => {
  const app = read("examples/claude-app/src/App.tsx");
  assert.match(app, /Resize pane columns/);
  assert.match(app, /splitColumnSizes/);
});

test("prototype split panes each own a side panel dock (issue #11)", () => {
  const pane = read("examples/claude-app/src/components/CodeSplitSessionPane.tsx");
  assert.match(pane, /useSidePanels/);
  assert.match(pane, /panels\.zone\("Side panel"\)/);
  assert.match(pane, /panels\.zone\("Left"\)/);
  assert.match(pane, /panels\.zone\("Bottom"\)/);
  const app = read("examples/claude-app/src/App.tsx");
  assert.match(app, /splitPanelApis/);
});

test("session split view styles live in the Skill core, not prototype-only CSS (issue #15)", () => {
  const core = read("assets/tokens/claude-classic-components.css");
  for (const cls of [
    "cds-session-split-row",
    "cds-session-split-pane",
    "cds-session-split-resizer",
    "cds-session-split-header",
    "cds-session-split-title-cluster",
    "cds-session-split-tools",
    "cds-session-split-expand",
    "cds-session-split-body",
    "cds-session-split-conversation",
    "cds-session-split-composer",
  ]) {
    assert.match(core, new RegExp(`\\.${cls}\\b`), `${cls} missing from Skill core components`);
  }
  assert.doesNotMatch(core.match(/\.cds-session-split[\s\S]*?(?=\/\* P2: Auxiliary|$)/)?.[0] ?? core, /#[0-9a-fA-F]{3,8}\b/, "split styles must use semantic tokens");

  const prototype = read("examples/claude-app/src/index.css");
  assert.doesNotMatch(
    prototype,
    /\.cds-session-split-(row|pane|resizer|header|title-cluster|tools|expand|body|conversation|composer)\b/,
    "prototype should consume the core split styles instead of duplicating them"
  );
});

test("session split view is documented as a Skill capability (issue #15)", () => {
  for (const rel of ["SKILL.md", "README.md", "references/modern-shell.md", "references/a11y.md", "references/provenance.md"]) {
    assert.match(read(rel), /session split|split view/i, `${rel} does not document session split view`);
  }
});
