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
  page.setDefaultTimeout(2500);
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

test("standalone switch: Space toggles aria state and checked track uses clay brand fill", async (t) => {
  const page = await open(t);
  if (!page) return;
  const sw = light(page, '[data-demo="standalone-switch"]');
  assert.equal(await sw.getAttribute("aria-checked"), "true");
  const colors = () => sw.evaluate((el) => ({
    track: getComputedStyle(el).backgroundColor,
    knob: getComputedStyle(el, "::after").backgroundColor,
  }));
  assert.deepEqual(await colors(), { track: "rgb(198, 97, 63)", knob: "rgb(255, 255, 255)" });
  await sw.focus();
  await page.keyboard.press("Space");
  assert.equal(await sw.getAttribute("aria-checked"), "false");
  await page.waitForTimeout(180);
  assert.notEqual((await colors()).track, "rgb(198, 97, 63)");
  await page.keyboard.press("Space");
  await page.waitForTimeout(180);
  assert.equal(await sw.getAttribute("aria-checked"), "true");
  assert.deepEqual(await colors(), { track: "rgb(198, 97, 63)", knob: "rgb(255, 255, 255)" });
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

// --- P2: nested menus -------------------------------------------------------

async function openNestedMenu(page) {
  const trigger = light(page, '[data-demo="nested-trigger"]');
  await trigger.focus();
  await page.keyboard.press("Enter");
  return trigger;
}
const focusedText = (page) => page.evaluate(() => document.activeElement?.textContent?.trim().replace(/\s+/g, " ") ?? "");

test("nested menu: ArrowRight opens a submenu, ArrowLeft returns, Escape closes everything", async (t) => {
  const page = await open(t);
  if (!page) return;
  const trigger = await openNestedMenu(page);
  assert.match(await focusedText(page), /^Open in/, "focus lands on the first item");
  const parent = light(page, '[data-demo="nested-menu"] [aria-haspopup="menu"]');
  await page.keyboard.press("ArrowRight");
  assert.equal(await parent.getAttribute("aria-expanded"), "true");
  assert.ok(await activeIs(page, ".cds-menu-sub [role='menuitem']"), "focus moves into the submenu");
  await page.keyboard.press("ArrowLeft");
  assert.equal(await parent.getAttribute("aria-expanded"), "false");
  assert.match(await focusedText(page), /^Open in/, "focus returns to the parent item");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  assert.equal(await light(page, '[data-demo="nested-menu"]').isHidden(), true);
  assert.ok(await activeIs(page, '[data-demo="nested-trigger"]'), "Escape returns focus to the trigger");
});

test("nested menu: hover opens a submenu and moving to a sibling closes it", async (t) => {
  const page = await open(t);
  if (!page) return;
  await openNestedMenu(page);
  const parent = light(page, '[data-demo="nested-menu"] [aria-haspopup="menu"]');
  await parent.hover();
  assert.equal(await parent.getAttribute("aria-expanded"), "true");
  await light(page, '[data-demo="nested-menu"] [data-shortcut="p"]').hover();
  assert.equal(await parent.getAttribute("aria-expanded"), "false");
});

test("nested menu: single-key shortcuts run root items, disabled items are skipped", async (t) => {
  const page = await open(t);
  if (!page) return;
  const trigger = await openNestedMenu(page);
  await page.keyboard.press("End");
  assert.match(await focusedText(page), /^Delete/, "End skips the disabled item and lands on the last enabled one");
  await page.keyboard.press("r");
  assert.equal(await trigger.getAttribute("aria-expanded"), "false", "a shortcut runs its item and closes the menu");
  assert.equal(await light(page, '[data-demo="nested-status"]').textContent(), "Rename");
  assert.ok(await activeIs(page, '[data-demo="nested-trigger"]'));
});

test("menu switch: checked track uses the clay brand fill", async (t) => {
  const page = await open(t);
  if (!page) return;
  const sw = light(page, '[data-demo="menu-switch"] [role="menuitemcheckbox"][aria-checked="true"] .cds-menu-switch');
  assert.equal(
    await sw.evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(198, 97, 63)",
    "checked menu switch uses clay brand fill (#c6613f)"
  );
});

test("nested menu: Show checkbox items toggle without closing, radio items show the value on the parent", async (t) => {
  const page = await open(t);
  if (!page) return;
  const trigger = await openNestedMenu(page);
  const item = (name) => light(page, `[data-demo="nested-menu"] .cds-menu-row > [role="menuitem"]:has-text("${name}")`);
  await item("Show").focus();
  await page.keyboard.press("ArrowRight");
  const first = light(page, '[data-demo="nested-menu"] [role="menu"][aria-label="Show"] [role="menuitemcheckbox"]');
  const before = await first.getAttribute("aria-checked");
  assert.equal(await first.locator(".cds-menu-switch").count(), 0, "Show items are checkboxes, not switches");
  const box = await first.locator(".cds-popover-item-label > .cds-menu-checkbox:first-child").evaluate((el) => {
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundColor, w: el.getBoundingClientRect().width, tick: getComputedStyle(el.querySelector("svg")).visibility };
  });
  assert.equal(box.bg, "rgb(20, 20, 19)", "checked box uses the ink fill (--cds-text-primary)");
  assert.equal(box.w, 14, "checkbox is 14px square");
  assert.equal(box.tick, "visible", "checked box shows the tick");
  await page.keyboard.press("Enter");
  assert.notEqual(await first.getAttribute("aria-checked"), before, "Enter toggles the checkbox item");
  assert.equal(
    await first.locator(".cds-menu-checkbox svg").evaluate((el) => getComputedStyle(el).visibility),
    "hidden",
    "unchecked box hides the tick"
  );
  assert.equal(await trigger.getAttribute("aria-expanded"), "true", "the menu stays open after toggling");
  await page.keyboard.press("ArrowLeft");
  await item("Group by").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowDown");
  const choice = await focusedText(page);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter"); // reopen from the trigger
  assert.equal((await item("Group by").locator(".cds-menu-hint").textContent()).trim(), choice, "parent row shows the chosen value");
});

test("nested menu: a filter field narrows a long list and ArrowDown enters it", async (t) => {
  const page = await open(t);
  if (!page) return;
  await openNestedMenu(page);
  await light(page, '[data-demo="nested-menu"] .cds-menu-row > [role="menuitem"]:has-text("Nest under")').focus();
  await page.keyboard.press("ArrowRight");
  assert.ok(await activeIs(page, ".cds-menu-search"), "focus lands in the filter field");
  await page.keyboard.type("token");
  const visible = light(page, '[data-demo="nested-menu"] .cds-menu-sub:not([hidden]) .cds-menu-scroll [role="menuitem"]:not([hidden])');
  assert.equal(await page.locator('[data-gallery-panel="light"] [data-demo="nested-menu"] .cds-menu-sub:not([hidden]) .cds-menu-scroll [role="menuitem"]:not([hidden])').count(), 1);
  await page.keyboard.press("ArrowDown");
  assert.match(await focusedText(page), /token/i);
  assert.ok(await visible.isVisible());
});

// --- P2: dockable tab groups & panels ---------------------------------------

test("dockable tabs: arrow keys switch tabs, preview tab is italic, closing focuses adjacent tab and reveals launcher when empty", async (t) => {
  const page = await open(t);
  if (!page) return;
  const side = light(page, '[data-demo="dock-layout"] .cds-dock[data-dock="side"]');
  const firstTab = side.locator('[role="tab"][aria-selected="true"]');
  assert.equal((await firstTab.textContent()).trim(), "Changes");
  await firstTab.focus();
  await page.keyboard.press("ArrowRight");
  const secondTab = side.locator('[role="tab"][aria-selected="true"]');
  assert.equal((await secondTab.textContent()).trim(), "README.md");
  const fontStyle = await secondTab.evaluate((el) => getComputedStyle(el).fontStyle);
  assert.equal(fontStyle, "italic", "preview tab renders in italic");

  await page.keyboard.press("Delete");
  assert.equal(await side.locator('[role="tab"]').count(), 2);
  assert.ok(await activeIs(page, '[data-gallery-panel="light"] [data-dock="side"] [role="tab"][aria-selected="true"]'), "closing a tab focuses its neighbor");
  assert.equal(await focusedText(page), "Terminal");

  while ((await side.locator(".cds-tab-close").count()) > 0) {
    await side.locator(".cds-tab-close").first().click();
  }
  assert.equal(await side.isVisible(), true, "side panel stays open when its last tab closes");
  const launcher = side.locator(".cds-launcher");
  assert.equal(await launcher.isVisible(), true, "empty side panel shows the launcher");
  await launcher.locator("button", { hasText: "Changes" }).click();
  assert.equal(await side.locator('[role="tab"][aria-selected="true"]').textContent(), "Changes");
});

test("dockable tabs: context menu Move to opens target dock and hides empty non-side docks", async (t) => {
  const page = await open(t);
  if (!page) return;
  const layout = light(page, '[data-demo="dock-layout"]');
  const side = layout.locator('.cds-dock[data-dock="side"]');
  const left = layout.locator('.cds-dock[data-dock="left"]');
  const bottom = layout.locator('.cds-dock[data-dock="bottom"]');
  const main = layout.locator(".cds-dock-main");

  assert.equal(await left.isHidden(), true);
  await side.locator('[role="tab"]', { hasText: "Changes" }).click({ button: "right" });
  const menu = light(page, '[data-demo="tab-context-menu"]');
  await menu.locator('[aria-haspopup="menu"]', { hasText: "Move to" }).hover();
  await menu.locator('.cds-menu-sub [role="menuitem"]', { hasText: "Left" }).click();

  assert.equal(await left.isVisible(), true, "Left dock appears when a tab moves into it");
  assert.ok((await left.boundingBox()).x < (await main.boundingBox()).x, "Left dock sits left of main content");

  await left.locator('[role="tab"]', { hasText: "Changes" }).click({ button: "right" });
  await menu.locator('[aria-haspopup="menu"]', { hasText: "Move to" }).hover();
  await menu.locator('.cds-menu-sub [role="menuitem"]', { hasText: "Bottom" }).click();

  assert.equal(await left.isHidden(), true, "empty Left dock disappears");
  assert.equal(await bottom.isVisible(), true, "Bottom dock appears");
  assert.ok((await bottom.boundingBox()).y > (await main.boundingBox()).y, "Bottom dock sits below main row");
});

test("dockable tabs: resizer has 4px dead zone, shields iframes, supports arrow keys and double-click reset", async (t) => {
  const page = await open(t);
  if (!page) return;
  const side = light(page, '[data-demo="dock-layout"] .cds-dock[data-dock="side"]');
  const resizer = side.locator(".cds-dock-resizer");
  await resizer.scrollIntoViewIfNeeded();
  const initialWidth = Math.round((await side.boundingBox()).width);
  const box = await resizer.boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx - 3, cy);
  assert.equal(Math.round((await side.boundingBox()).width), initialWidth, "movement <= 4px stays in dead zone");
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-pane-dragging")), null);

  await page.mouse.move(cx - 44, cy, { steps: 3 });
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-pane-dragging")), "true", "dragging shields iframes");
  const draggedWidth = Math.round((await side.boundingBox()).width);
  assert.ok(draggedWidth >= initialWidth + 36, `expected width >= ${initialWidth + 36}, got ${draggedWidth}`);
  await page.mouse.up();
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-pane-dragging")), null);

  await resizer.focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(Math.round((await side.boundingBox()).width), draggedWidth + 16, "ArrowLeft widens side dock by 16px");

  await resizer.dblclick();
  assert.equal(Math.round((await side.boundingBox()).width), initialWidth, "double-click resets dock size");
});

// --- P2: floating side panel & reorderable sections -------------------------

test("floating side panel: inline when wide, floats when narrow, keeps open for internal menus, closes on outside click and Escape", async (t) => {
  const page = await open(t);
  if (!page) return;
  const host = light(page, '[data-demo="side-panel-host"]');
  const toggle = host.locator('[data-demo="side-panel-toggle"]');
  const panel = host.locator(".cds-side-panel");
  await host.scrollIntoViewIfNeeded();

  assert.equal(await toggle.getAttribute("aria-expanded"), "true");
  assert.equal(await panel.getAttribute("data-floating"), null, "inline column while host is wide");

  await host.evaluate((el) => { el.style.width = "360px"; });
  await page.waitForTimeout(80);
  assert.equal(await panel.getAttribute("data-floating"), "true", "ResizeObserver switches panel to floating when narrow");

  await panel.locator('[data-demo="panel-menu-trigger"]').click();
  const extMenu = light(page, '[data-demo="panel-external-menu"]');
  assert.equal(await extMenu.isVisible(), true);
  await extMenu.locator('[role="menuitem"]').first().click();
  assert.equal(await panel.isVisible(), true, "clicking an external menu opened from the panel does not dismiss it");

  await host.locator('[data-demo="side-panel-outside"]').click({ position: { x: 8, y: 8 } });
  assert.equal(await panel.isHidden(), true, "clicking outside dismisses the floating panel");
  assert.equal(await toggle.getAttribute("aria-expanded"), "false");

  await toggle.click();
  assert.equal(await panel.isVisible(), true);
  await page.keyboard.press("Escape");
  assert.equal(await panel.isHidden(), true, "Escape dismisses the floating panel");
  assert.ok(await activeIs(page, '[data-gallery-panel="light"] [data-demo="side-panel-toggle"]'), "Escape restores focus to the toggle");
});

test("reorderable panel sections: collapse toggle, drag handle reorder, ArrowUp/ArrowDown reorder with polite live announcement", async (t) => {
  const page = await open(t);
  if (!page) return;
  const host = light(page, '[data-demo="side-panel-host"]');
  const panel = host.locator(".cds-side-panel");
  await host.scrollIntoViewIfNeeded();

  const order = () => panel.locator(".cds-panel-section").evaluateAll((els) => els.map((el) => el.dataset.section));
  assert.deepEqual(await order(), ["Environment", "Outputs", "Changes"]);

  const envToggle = panel.locator('.cds-panel-section[data-section="Environment"] .cds-panel-section-toggle');
  await envToggle.click();
  assert.equal(await envToggle.getAttribute("aria-expanded"), "false");
  await envToggle.click();
  assert.equal(await envToggle.getAttribute("aria-expanded"), "true");

  await panel.locator('.cds-panel-section[data-section="Changes"]').hover();
  const handle = panel.locator('button.cds-panel-section-handle[aria-label="Reorder Changes"]');
  const from = await handle.boundingBox();
  const outputs = await panel.locator('.cds-panel-section[data-section="Outputs"]').boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, outputs.y + 4, { steps: 5 });
  await page.mouse.up();
  assert.deepEqual(await order(), ["Environment", "Changes", "Outputs"], "dragging handle moves Changes above Outputs");

  await handle.focus();
  await page.keyboard.press("ArrowUp");
  assert.deepEqual(await order(), ["Changes", "Environment", "Outputs"], "ArrowUp moves Changes to first position");
  assert.ok(await activeIs(page, '[data-gallery-panel="light"] button.cds-panel-section-handle[aria-label="Reorder Changes"]'));
  assert.match(await host.locator('[data-demo="panel-live"]').textContent(), /Changes.*1.*3/i);
});

// --- P2: session split view ---------------------------------------------------

const splitPane = (page, index) => page.locator('[data-gallery-panel="light"] [data-demo="session-split"] > .cds-session-split-pane').nth(index);
const splitWidths = async (page) => Promise.all([0, 1].map(async (i) => Math.round((await splitPane(page, i).boundingBox()).width)));

test("session split view: card columns, focus dimming, and sidebar row states", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.setViewportSize({ width: 1800, height: 900 });
  const row = light(page, '[data-demo="session-split"]');
  await row.scrollIntoViewIfNeeded();
  assert.equal(await row.locator(':scope > .cds-session-split-pane').count(), 2);

  const widths = await splitWidths(page);
  assert.ok(Math.abs(widths[0] - widths[1]) <= 1, `initial columns share width evenly: ${widths}`);
  const rowBox = await row.boundingBox();
  const firstCard = await splitPane(page, 0).locator(':scope > .cds-dock-layout').boundingBox();
  const secondCard = await splitPane(page, 1).locator(':scope > .cds-dock-layout').boundingBox();
  assert.equal(Math.round(firstCard.x - rowBox.x), 2, "left card keeps the 2px outer rhythm");
  assert.equal(Math.round(firstCard.y - rowBox.y), 2, "top card keeps the 2px outer rhythm");
  assert.equal(Math.round(secondCard.x - (firstCard.x + firstCard.width)), 2, "adjacent cards keep a 2px gap");
  assert.equal(await splitPane(page, 0).locator(':scope > .cds-dock-layout').evaluate((el) => getComputedStyle(el).borderTopLeftRadius), "6px");

  assert.equal(await splitPane(page, 0).getAttribute("data-focused"), "true");
  assert.equal(await splitPane(page, 1).getAttribute("data-focused"), "false");
  assert.equal(await splitPane(page, 1).locator(".cds-chat-stream").evaluate((el) => getComputedStyle(el).opacity), "0.58");
  await splitPane(page, 1).locator(".cds-chat-stream").click({ position: { x: 12, y: 12 } });
  assert.equal(await splitPane(page, 0).getAttribute("data-focused"), "false");
  assert.equal(await splitPane(page, 1).getAttribute("data-focused"), "true");
  assert.equal(await splitPane(page, 0).locator(".cds-chat-stream").evaluate((el) => getComputedStyle(el).opacity), "0.58");
  assert.equal(await splitPane(page, 1).locator(".cds-chat-stream").evaluate((el) => getComputedStyle(el).opacity), "1");

  const openRow = light(page, '[data-demo="split-sidebar-open"]');
  const focusedRow = light(page, '[data-demo="split-sidebar-focused"]');
  assert.notEqual(await openRow.evaluate((el) => getComputedStyle(el).backgroundColor), await focusedRow.evaluate((el) => getComputedStyle(el).backgroundColor));
  assert.match(await focusedRow.evaluate((el) => getComputedStyle(el).boxShadow), /inset/);
});

test("session split view: resizer dead zone, drag fractions, keyboard step, and reset", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.setViewportSize({ width: 2200, height: 900 });
  const resizer = light(page, '[data-demo="session-split"] > .cds-session-split-resizer');
  await resizer.scrollIntoViewIfNeeded();
  const initial = (await splitWidths(page))[0];
  const box = await resizer.boundingBox();
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;

  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 3, cy);
  assert.equal((await splitWidths(page))[0], initial, "movement <= 4px stays in the dead zone");
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-pane-dragging")), null);

  await page.mouse.move(cx + 100, cy, { steps: 4 });
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-pane-dragging")), "true", "dragging shields iframe-like content");
  const afterDrag = await splitWidths(page);
  assert.ok(Math.abs(afterDrag[0] - (initial + 100)) <= 2, `left column widens by drag delta: ${initial} -> ${afterDrag[0]}`);
  assert.ok(afterDrag[1] >= 320, `right column never shrinks below 320px, got ${afterDrag[1]}`);
  await page.mouse.up();
  assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-pane-dragging")), null);

  await resizer.focus();
  await page.keyboard.press("ArrowRight");
  const afterKey = (await splitWidths(page))[0];
  assert.ok(Math.abs(afterKey - (afterDrag[0] + 16)) <= 1, `ArrowRight steps the left column by 16px: ${afterDrag[0]} -> ${afterKey}`);

  await resizer.dblclick();
  const afterDouble = await splitWidths(page);
  assert.ok(Math.abs(afterDouble[0] - afterDouble[1]) <= 1, `double-click restores equal columns: ${afterDouble}`);

  await resizer.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  const afterEnter = await splitWidths(page);
  assert.ok(Math.abs(afterEnter[0] - afterEnter[1]) <= 1, `Enter restores equal columns: ${afterEnter}`);
});

test("session split view: expand/restore, close/reset, and per-pane side panels", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.setViewportSize({ width: 1800, height: 900 });
  const row = light(page, '[data-demo="session-split"]');
  const resizer = light(page, '[data-demo="session-split"] > .cds-session-split-resizer');
  await row.scrollIntoViewIfNeeded();

  const expand = splitPane(page, 0).locator('[data-split-expand]');
  await expand.click();
  assert.equal(await splitPane(page, 0).isVisible(), true);
  assert.equal(await splitPane(page, 1).isHidden(), true, "expand hides the other split column");
  assert.equal(await resizer.isHidden(), true, "expand hides the split resizer");
  assert.match(await expand.textContent(), /Show 1 hidden/);
  assert.equal(await expand.getAttribute("aria-label"), "Show all split views");
  const rowWidth = (await row.boundingBox()).width;
  assert.ok((await splitPane(page, 0).boundingBox()).width > rowWidth * 0.9, "expanded column fills the row");

  await expand.click();
  assert.equal(await splitPane(page, 1).isVisible(), true, "restore brings back the hidden column");
  assert.equal(await resizer.isVisible(), true, "restore brings back the split resizer");

  await splitPane(page, 0).locator('[data-split-side]').click();
  await splitPane(page, 1).locator('[data-split-side]').click();
  assert.equal(await splitPane(page, 0).locator('.cds-dock[data-dock="side"]').isVisible(), true);
  assert.equal(await splitPane(page, 1).locator('.cds-dock[data-dock="side"]').isVisible(), true);
  assert.notEqual(
    await splitPane(page, 0).locator('.cds-dock[data-dock="side"]').textContent(),
    await splitPane(page, 1).locator('.cds-dock[data-dock="side"]').textContent(),
    "each pane owns independent side-panel content"
  );
  await splitPane(page, 0).locator('[data-split-side]').click();
  assert.equal(await splitPane(page, 0).locator('.cds-dock[data-dock="side"]').isHidden(), true, "closing one pane panel does not close the other");
  assert.equal(await splitPane(page, 1).locator('.cds-dock[data-dock="side"]').isVisible(), true);

  await splitPane(page, 1).locator('[data-split-close]').click();
  assert.equal(await splitPane(page, 1).isHidden(), true, "close removes the column from the split row");
  assert.equal(await splitPane(page, 0).isVisible(), true);
  assert.equal(await resizer.isHidden(), true, "no resizer remains with a single visible column");

  await light(page, '[data-demo="session-split-reset"]').click();
  assert.equal(await splitPane(page, 0).isVisible(), true);
  assert.equal(await splitPane(page, 1).isVisible(), true, "reset restores the initial two-column demo");
  const resetWidths = await splitWidths(page);
  assert.ok(Math.abs(resetWidths[0] - resetWidths[1]) <= 1, `reset restores equal widths: ${resetWidths}`);
});
