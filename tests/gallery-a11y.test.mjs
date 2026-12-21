import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GALLERY_PATH = path.join(ROOT, "assets/preview/component-gallery.html");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

let browser;
let unavailable = "";
before(async () => {
  try {
    const { chromium } = await import("playwright");
    browser = await chromium.launch();
  } catch (err) {
    unavailable = `UNVERIFIED: headless browser unavailable (${String(err.message).split("\n")[0]}); run npm install && npx playwright install chromium`;
  }
});
after(() => browser?.close());

async function open(t) {
  if (unavailable) {
    t.skip(unavailable);
    return null;
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Hermetic: web fonts are optional, so the page must work with the network blocked
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(pathToFileURL(GALLERY_PATH).href);
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, [], "page raised script errors");
  });
  return page;
}
const light = (page, sel) => page.locator(`[data-gallery-panel="light"] ${sel}`).first();
const activeIs = (page, sel) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, sel);

test("every component class is demonstrated in a preview page", () => {
  const css = read("assets/tokens/claude-classic-components.css") + read("assets/tokens/claude-classic-prose.css") + read("assets/tokens/claude-classic.css");
  const pages = read("assets/preview/component-gallery.html") + read("assets/preview/design-system-preview.html");
  const classes = [...new Set([...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.(cds-[a-z0-9_-]+)/g)].map((m) => m[1]))];
  const missing = classes.filter((c) => !new RegExp(`(?<![\\w-])${c}(?![\\w-])`).test(pages));
  assert.deepEqual(missing, []);
});

test("gallery shows each component in light and dark with the classic canvases", async (t) => {
  const page = await open(t);
  if (!page) return;
  const bg = (mode) => page.evaluate((m) => getComputedStyle(document.querySelector(`[data-gallery-panel="${m}"]`)).backgroundColor, mode);
  assert.equal(await bg("light"), "rgb(250, 249, 245)");
  assert.equal(await bg("dark"), "rgb(38, 38, 36)");
  const counts = await page.evaluate(() => ["light", "dark"].map((m) => document.querySelectorAll(`[data-gallery-panel="${m}"] [data-component]`).length));
  assert.ok(counts[0] >= 15 && counts[0] === counts[1], `component sections per panel: ${counts}`);
});

test("focus ring is the clay ring, not the system blue", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.keyboard.press("Tab");
  await page.waitForTimeout(350);
  const shadow = await page.evaluate(() => getComputedStyle(document.activeElement).boxShadow);
  assert.match(shadow, /rgba?\(217, 119, 87/, shadow);
  assert.doesNotMatch(shadow, /42, 120, 214/);
});

test("menu: arrow keys move, Escape closes and returns focus to the trigger", async (t) => {
  const page = await open(t);
  if (!page) return;
  const trigger = light(page, '[data-demo="menu-trigger"]');
  await trigger.focus();
  await page.keyboard.press("Enter");
  assert.equal(await trigger.getAttribute("aria-expanded"), "true");
  assert.ok(await activeIs(page, '[role="menu"] [role="menuitemradio"][aria-checked="true"]'), "focus lands on the checked item");
  await page.keyboard.press("ArrowDown");
  assert.ok(await activeIs(page, '[role="menuitemradio"][aria-checked="false"]'));
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowDown");
  assert.ok(await activeIs(page, '[role="menuitemradio"]:first-child'), "ArrowDown wraps from last to first");
  await page.keyboard.press("Escape");
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  assert.ok(await activeIs(page, '[data-demo="menu-trigger"]'));
});

test("dialog: focus is trapped inside and restored on Escape", async (t) => {
  const page = await open(t);
  if (!page) return;
  const opener = light(page, '[data-demo="dialog-open"]');
  await opener.focus();
  await page.keyboard.press("Enter");
  assert.ok(await activeIs(page, '[role="dialog"] *'), "focus moves into the dialog");
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    assert.ok(await activeIs(page, '[role="dialog"] *'), `Tab #${i + 1} stays inside the dialog`);
  }
  await page.keyboard.press("Shift+Tab");
  assert.ok(await activeIs(page, '[role="dialog"] *'));
  await page.keyboard.press("Escape");
  assert.equal(await page.locator('[role="dialog"]:visible').count(), 0);
  assert.ok(await activeIs(page, '[data-demo="dialog-open"]'));
});

test("tooltip: shown on focus, wired with aria-describedby, dismissed by Escape", async (t) => {
  const page = await open(t);
  if (!page) return;
  const trigger = light(page, '[data-demo="tooltip-trigger"]');
  await trigger.focus();
  const id = await trigger.getAttribute("aria-describedby");
  assert.ok(id, "trigger references its tooltip");
  const tip = page.locator(`#${id}`);
  assert.equal(await tip.getAttribute("role"), "tooltip");
  assert.equal(await tip.getAttribute("data-open"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await tip.getAttribute("data-open"), "false");
});

test("prose links are ink with an underline, not blue", async (t) => {
  const page = await open(t);
  if (!page) return;
  const link = light(page, ".cds-prose a");
  const style = () => link.evaluate((a) => { const s = getComputedStyle(a); return [s.color, s.textDecorationLine, getComputedStyle(a.closest(".cds-prose")).color]; });
  const [color, line, proseColor] = await style();
  assert.equal(color, proseColor, "link text matches body ink");
  assert.equal(line, "underline");
  const tile = await light(page, ".cds-attachment-tile").boundingBox();
  assert.deepEqual([Math.round(tile.width), Math.round(tile.height)], [120, 120]);
});

test("ships layout/dialog/chevron/tab primitives and honors reduced motion on interactive containers", async (t) => {
  const css = read("assets/tokens/claude-classic-components.css");
  for (const cls of [".cds-app-shell", ".cds-dialog-header", ".cds-dialog-body", ".cds-dialog-footer", ".cds-thinking-chevron", ".cds-pill-tabs", ".cds-pill-tab"]) {
    assert.ok(css.includes(cls), `components.css should define ${cls}`);
  }
  assert.match(css, /\.cds-btn--ghost\[aria-pressed="true"\]/, "ghost toggle buttons should have pressed state styling");
  assert.match(css, /\.cds-session-row\[data-menu-open="true"\]/, "session row should stay highlighted while its floating menu is open");
  assert.match(css, /\.cds-popover-menu\[data-floating="true"\][^}]*border-radius:\s*var\(--cds-panel-radius\)/s, "floating context menu should use compact 10px panel radius");

  const page = await open(t);
  if (!page) return;
  await page.emulateMedia({ reducedMotion: "reduce" });
  const composerDur = await light(page, ".cds-composer").evaluate((el) => getComputedStyle(el).transitionDuration);
  assert.ok(composerDur.split(",").every((d) => parseFloat(d) <= 0.001), `expected reduced-motion transition <= 0.001s, got ${composerDur}`);
});
