import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PREVIEW = pathToFileURL(path.join(ROOT, "assets/preview/design-system-preview.html")).href;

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

async function open(t, viewport = { width: 1360, height: 860 }) {
  if (unavailable) {
    t.skip(unavailable);
    return null;
  }
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // Hermetic: web fonts are optional, so the page must work with the network blocked
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(PREVIEW);
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, [], "page raised script errors");
  });
  return page;
}
const activeIs = (page, sel) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, sel);
const hidden = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); return !el || el.classList.contains("hidden") || el.hidden; }, sel);
const text = (page, sel) => page.locator(sel).first().textContent().then((s) => s.trim());

test("Cmd+K: opens, filters, navigates with arrows, opens a chat with Enter", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.keyboard.press("Control+k");
  assert.equal(await hidden(page, "#commandModal"), false);
  assert.ok(await activeIs(page, "#commandInput"));
  const options = page.locator('#commandList [role="option"]:visible');
  const all = await options.count();
  assert.ok(all >= 5, `lists chats (${all})`);

  await page.keyboard.type("zzzz");
  assert.equal(await options.count(), 0);
  assert.equal(await hidden(page, "#commandEmpty"), false, "no results shows the empty state");

  await page.fill("#commandInput", "Artifacts");
  assert.equal(await options.count(), 1);
  await page.fill("#commandInput", "");
  assert.equal(await options.count(), all);

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  const activeId = await page.getAttribute("#commandInput", "aria-activedescendant");
  assert.equal(await page.getAttribute(`#${activeId}`, "aria-selected"), "true");
  assert.ok(await activeIs(page, "#commandInput"), "focus stays in the input while options change");
  const chosen = await text(page, `#${activeId} .cds-session-title`);
  await page.keyboard.press("Enter");
  assert.equal(await hidden(page, "#commandModal"), true);
  assert.equal(await text(page, "#headerTitle"), chosen);

  await page.keyboard.press("Control+k");
  await page.keyboard.press("Escape");
  assert.equal(await hidden(page, "#commandModal"), true);
});

const row = (page, title) => page.locator(".cds-sidebar-scroll .cds-session-row", { hasText: title });
async function openSessionMenu(page, title) {
  await row(page, title).hover();
  await row(page, title).locator(".cds-session-more").click();
  assert.equal(await hidden(page, "#sessionMenu"), false);
}

test("session menu: rename with Enter, cancel with Escape, star, delete after confirmation", async (t) => {
  const page = await open(t);
  if (!page) return;
  await openSessionMenu(page, "Markdown");
  assert.equal(await page.getAttribute("#sessionMenu", "role"), "menu");
  await page.click('#sessionMenu [data-action="rename"]');
  assert.ok(await activeIs(page, ".cds-session-rename"));
  await page.keyboard.press("Control+a");
  await page.keyboard.type("重命名后的会话");
  await page.keyboard.press("Enter");
  assert.equal(await row(page, "重命名后的会话").count(), 1);

  await openSessionMenu(page, "重命名后的会话");
  await page.click('#sessionMenu [data-action="rename"]');
  await page.keyboard.type("不应保存");
  await page.keyboard.press("Escape");
  assert.equal(await row(page, "重命名后的会话").count(), 1);
  assert.equal(await row(page, "不应保存").count(), 0);

  await openSessionMenu(page, "重命名后的会话");
  await page.click('#sessionMenu [data-action="star"]');
  assert.equal(await row(page, "重命名后的会话").locator(".cds-session-star").count(), 1);

  await row(page, "重命名后的会话").click({ button: "right" });
  assert.equal(await hidden(page, "#sessionMenu"), false, "right click opens the same menu");
  await page.click('#sessionMenu [data-action="delete"]');
  assert.equal(await page.getAttribute("#deleteChatModal .cds-dialog", "role"), "alertdialog");
  assert.equal(await row(page, "重命名后的会话").count(), 1, "nothing is deleted before confirmation");
  await page.click("#deleteChatConfirmBtn");
  assert.equal(await row(page, "重命名后的会话").count(), 0);
});

test("message edit: save creates a branch, branch nav switches versions", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.fill("#composerInput", "first version");
  await page.keyboard.press("Enter");
  const wrap = page.locator(".cds-user-block-wrap").last();
  assert.equal(await wrap.locator(".cds-branch-nav").isVisible(), false, "no branch nav with a single version");

  await wrap.hover();
  await wrap.locator('[data-action="edit"]').click();
  assert.equal(await wrap.locator(".cds-user-block").getAttribute("data-editing"), "true");
  assert.ok(await activeIs(page, ".cds-user-edit-input"));
  assert.equal(await wrap.locator(".cds-user-edit-input").inputValue(), "first version");

  await wrap.locator(".cds-user-edit-input").fill("ignored");
  await wrap.locator('[data-action="edit-cancel"]').click();
  assert.equal((await wrap.locator(".cds-user-block-content").textContent()).trim(), "first version");

  await wrap.hover();
  await wrap.locator('[data-action="edit"]').click();
  await wrap.locator(".cds-user-edit-input").fill("second version");
  await page.evaluate(() => {
    const e = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, isComposing: true });
    document.querySelector(".cds-user-edit-input").dispatchEvent(e);
  });
  assert.equal(await wrap.locator(".cds-user-block").getAttribute("data-editing"), "true", "Enter during IME composition does not save");
  await wrap.locator('[data-action="edit-save"]').click();

  const content = () => wrap.locator(".cds-user-block-content").textContent().then((s) => s.trim());
  const count = () => wrap.locator(".cds-branch-count").textContent().then((s) => s.replace(/\s+/g, " ").trim());
  assert.equal(await content(), "second version");
  assert.equal(await count(), "2 / 2");
  assert.equal(await wrap.locator('[data-action="branch-next"]').isDisabled(), true);
  await wrap.locator('[data-action="branch-prev"]').click();
  assert.equal(await content(), "first version");
  assert.equal(await count(), "1 / 2");
  assert.equal(await wrap.locator('[data-action="branch-prev"]').isDisabled(), true);
});

test("citations: pill shows a tooltip on focus and jumps to its source", async (t) => {
  const page = await open(t);
  if (!page) return;
  const pill = page.locator(".cds-citation").first();
  await pill.focus();
  const tipId = await pill.getAttribute("aria-describedby");
  assert.equal(await page.getAttribute(`#${tipId}`, "data-open"), "true");
  assert.equal(await page.getAttribute(`#${tipId}`, "role"), "tooltip");
  await pill.click();
  assert.ok(await activeIs(page, "#source-1"), "focus moves to the matching source row");
  assert.equal(await page.locator(".cds-sources .cds-source-row").count(), 3);
});

test("attach menu: keyboard opens it, Upload adds a tile, Escape returns focus", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.focus("#attachMenuBtn");
  await page.keyboard.press("Enter");
  assert.equal(await hidden(page, "#attachMenu"), false);
  assert.ok(await activeIs(page, '#attachMenu [role="menuitem"]'));
  await page.keyboard.press("Escape");
  assert.equal(await hidden(page, "#attachMenu"), true);
  assert.ok(await activeIs(page, "#attachMenuBtn"));

  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#composerAttachments .cds-attachment-tile").count(), 1);
});

test("share dialog: copy state decays after 2.5s, Escape restores focus", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.click("#shareBtn");
  assert.equal(await hidden(page, "#shareModal"), false);
  assert.equal(await page.getAttribute("#shareLink", "readonly"), "");
  assert.match(await page.inputValue("#shareLink"), /^https:\/\//);
  await page.click("#copyShareLinkBtn");
  assert.match(await text(page, "#copyShareLinkBtn"), /Copied/);
  await page.waitForTimeout(2700);
  assert.match(await text(page, "#copyShareLinkBtn"), /Copy link/);
  await page.keyboard.press("Escape");
  assert.equal(await hidden(page, "#shareModal"), true);
  assert.ok(await activeIs(page, "#shareBtn"));
});

test("error states: offline banner and failed message with Retry", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.click("#toggleErrorStateBtn");
  assert.equal(await page.getAttribute("#offlineBanner", "role"), "alert");
  assert.equal(await page.locator("#offlineBanner").isVisible(), true);
  const error = page.locator(".cds-message-error");
  assert.equal(await error.isVisible(), true);
  await error.locator("button").click();
  assert.equal(await page.locator(".cds-message-error").count(), 0);
});

test("narrow window collapses the sidebar below 900px and restores it when widened", async (t) => {
  const page = await open(t);
  if (!page) return;
  const collapsed = () => page.getAttribute("#sidebar", "data-collapsed");
  assert.equal(await collapsed(), "false");
  await page.setViewportSize({ width: 880, height: 800 });
  await page.waitForTimeout(100);
  assert.equal(await collapsed(), "true");
  await page.setViewportSize({ width: 1300, height: 800 });
  await page.waitForTimeout(100);
  assert.equal(await collapsed(), "false");

  await page.click("#collapseSidebarBtn");
  await page.setViewportSize({ width: 880, height: 800 });
  await page.setViewportSize({ width: 1300, height: 800 });
  await page.waitForTimeout(100);
  assert.equal(await collapsed(), "true", "a sidebar the user collapsed stays collapsed");
});

test("model menu stays inside the chat column when the artifact pane is open", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.click("#artifactInlineCard");
  await page.waitForSelector("#artifactPane:not(.hidden)");
  await page.click("#modelBtn");
  const [menu, column] = await page.evaluate(() => ["#modelMenu", "#mainColumn"].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.right]; }));
  assert.ok(menu[0] >= column[0] && menu[1] <= column[1], `menu ${menu} inside column ${column}`);
});
