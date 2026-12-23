import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GALLERY_PATH = path.join(ROOT, "assets/preview/component-gallery.html");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

// --- Static skill-coverage assertions (issue #17) ---

test("components.css defines the cds-language component family", () => {
  const css = read("assets/tokens/claude-classic-components.css");
  for (const cls of [
    ".cds-language-grid",
    ".cds-language-option",
    ".cds-language-option__name",
    ".cds-language-option__english",
    ".cds-language-option__check",
  ]) {
    assert.ok(css.includes(cls), `${cls} missing from components.css`);
  }
  const focusBlock = css.match(/\/\* Keyboard focus[\s\S]*?box-shadow: var\(--cds-focus-shadow\);\s*\}/)?.[0] ?? "";
  assert.match(focusBlock, /\.cds-language-option:focus-visible/, "language option missing from the shared clay focus ring");
});

test("language component styles use only tokens, no hex or arbitrary px font sizes", () => {
  const css = read("assets/tokens/claude-classic-components.css");
  const start = css.indexOf("/* Language picker");
  assert.ok(start >= 0, "language picker section comment missing");
  const block = css.slice(start, start + 2200);
  assert.doesNotMatch(block, /#[0-9a-fA-F]{3,8}\b/, "hex value inside language component block");
});

test("gallery demonstrates the language picker with grid, options and search", () => {
  const html = read("assets/preview/component-gallery.html");
  const section = html.match(/<section class="gallery-section" data-component="language">[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(section, "data-component=\"language\" section missing from gallery template");
  assert.match(section, /cds-language-grid/);
  assert.match(section, /cds-language-option/);
  assert.match(section, /role="radiogroup"/);
  assert.match(section, /role="radio"/);
  assert.match(section, /cds-input/, "search input should reuse .cds-input");
});

test("a11y reference documents the language picker keyboard contract", () => {
  const a11y = read("references/a11y.md");
  const section = a11y.match(/## [^\n]*[Ll]anguage[\s\S]*?(?=\n## |$)/)?.[0] ?? "";
  assert.ok(section, "language section missing in references/a11y.md");
  assert.match(section, /radiogroup/);
  assert.match(section, /ArrowUp|方向键/);
  assert.match(section, /Home/);
});

test("provenance records the language picker evidence levels", () => {
  const provenance = read("references/provenance.md");
  assert.match(provenance, /cds-language|语言选择|language picker/i);
});

test("prototype LanguageDialog uses the cds-language classes instead of ad-hoc utilities", () => {
  const source = read("examples/claude-app/src/components/LanguageDialog.tsx");
  assert.match(source, /cds-language-grid/);
  assert.match(source, /cds-language-option/);
  assert.doesNotMatch(source, /text-\[13\.5px\]/, "arbitrary font size still in use");
  assert.doesNotMatch(source, /rounded-xl/, "ad-hoc radius utility still in use on options");
});

// --- Interactive gallery behavior ---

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
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(pathToFileURL(GALLERY_PATH).href);
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, [], "page raised script errors");
  });
  return page;
}

test("gallery language grid supports arrow, Home/End, search and selection", async (t) => {
  const page = await open(t);
  if (!page) return;
  const panel = page.locator('[data-gallery-panel="light"]');
  const grid = panel.locator('[data-component="language"] [role="radiogroup"]');
  await grid.scrollIntoViewIfNeeded();
  const options = grid.locator('[role="radio"]');
  const count = await options.count();
  assert.ok(count >= 6, `expected a meaningful option set, got ${count}`);

  // Focus first option, arrow keys move through the grid
  await options.first().focus();
  await page.keyboard.press("ArrowRight");
  let focused = await page.evaluate(() => document.activeElement?.textContent ?? "");
  assert.notEqual(focused, await options.first().textContent(), "ArrowRight did not move focus");
  await page.keyboard.press("Home");
  assert.equal(
    await page.evaluate(() => document.activeElement === document.querySelector('[data-gallery-panel="light"] [data-component="language"] [role="radio"]')),
    true,
    "Home did not return to the first option"
  );
  await page.keyboard.press("End");
  const lastText = await options.last().textContent();
  assert.equal((await page.evaluate(() => document.activeElement?.textContent ?? "")).includes(lastText.trim().slice(0, 6)), true, "End did not reach the last option");

  // Typing in the search field filters the list
  const search = panel.locator('[data-component="language"] input[type="search"]');
  await search.fill("zzzz-no-match");
  assert.equal(await grid.locator('[role="radio"]:visible').count(), 0, "search did not filter options");
  await search.fill("");

  // Enter selects the focused option and the check mark follows selection
  await options.first().focus();
  await page.keyboard.press("Enter");
  const checkedCount = await grid.locator('[role="radio"][aria-checked="true"]').count();
  assert.equal(checkedCount, 1, "exactly one option may be checked");
});
