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

async function open(t, { webkitVendor = false } = {}) {
  if (unavailable) {
    t.skip(unavailable);
    return null;
  }
  const page = await browser.newPage({ viewport: { width: 1360, height: 860 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  if (webkitVendor) {
    await page.addInitScript(() => Object.defineProperty(navigator, "vendor", { get: () => "Apple Computer, Inc." }));
  }
  // Hermetic: web fonts are optional, so the page must work with the network blocked
  await page.route(/^https?:/, (route) => route.abort());
  await page.goto(PREVIEW);
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, [], "page raised script errors");
  });
  return page;
}

const userBlocks = (page) => page.locator(".cds-user-block-wrap").count();
const pressEnter = (page, init = {}) =>
  page.evaluate((extra) => {
    const e = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, isComposing: !!extra.isComposing });
    if (extra.keyCode) Object.defineProperty(e, "keyCode", { get: () => extra.keyCode });
    document.getElementById("composerInput").dispatchEvent(e);
  }, init);

test("IME guard: Enter during composition never sends", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.fill("#composerInput", "nihao");
  const before = await userBlocks(page);
  await pressEnter(page, { isComposing: true });
  await pressEnter(page, { keyCode: 229 });
  assert.equal(await userBlocks(page), before);
  await pressEnter(page);
  assert.equal(await userBlocks(page), before + 1, "a plain Enter still sends");
});

test("IME guard: WebKit swallows Enter for 500ms after compositionend", async (t) => {
  const page = await open(t, { webkitVendor: true });
  if (!page) return;
  await page.fill("#composerInput", "你好");
  const before = await userBlocks(page);
  await page.evaluate(() => document.getElementById("composerInput").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
  await pressEnter(page);
  assert.equal(await userBlocks(page), before, "Enter right after compositionend is the IME commit, not a send");
  await page.evaluate(() => document.getElementById("composerInput").dispatchEvent(new CompositionEvent("compositionend", { bubbles: true })));
  await page.waitForTimeout(560);
  await pressEnter(page);
  assert.equal(await userBlocks(page), before + 1, "Enter after the 500ms window sends");
});

const distanceFromBottom = (page) =>
  page.evaluate(() => {
    const el = document.getElementById("chatStream");
    return el.scrollHeight - el.scrollTop - el.clientHeight;
  });

test("scroll pin: follows within 40px of the bottom, yields to the user for 150ms", async (t) => {
  const page = await open(t);
  if (!page) return;
  const grow = () =>
    page.evaluate(() => {
      const p = document.createElement("p");
      p.textContent = "streamed line ".repeat(40);
      document.getElementById("assistantProse").appendChild(p);
      followStreamIfPinned();
    });
  const box = await page.locator("#chatStream").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.evaluate(() => { const el = document.getElementById("chatStream"); el.scrollTop = el.scrollHeight; });
  await page.waitForTimeout(200);

  const duringCooldown = await page.evaluate(() => {
    const el = document.getElementById("chatStream");
    el.scrollTop -= 20;
    el.dispatchEvent(new WheelEvent("wheel", { deltaY: -20, bubbles: true }));
    const p = document.createElement("p");
    p.textContent = "streamed line ".repeat(40);
    document.getElementById("assistantProse").appendChild(p);
    followStreamIfPinned();
    return el.scrollHeight - el.scrollTop - el.clientHeight;
  });
  assert.ok(duringCooldown >= 15, `output inside the 150ms cooldown must not grab the viewport (${duringCooldown}px from bottom)`);
  await page.waitForTimeout(200);
  await page.evaluate(() => { const el = document.getElementById("chatStream"); el.scrollTop = el.scrollHeight - el.clientHeight - 20; });
  await grow();
  assert.ok((await distanceFromBottom(page)) <= 2, "after the cooldown, being within 40px re-pins to the bottom");

  await page.mouse.wheel(0, -600);
  await page.waitForTimeout(200);
  const away = await distanceFromBottom(page);
  assert.ok(away > 40, `user scrolled away (${away}px)`);
  await grow();
  assert.ok((await distanceFromBottom(page)) >= away, "a user who scrolled away is never pulled back");
});

async function openArtifact(page) {
  await page.click("#artifactInlineCard");
  await page.waitForSelector("#artifactPane:not(.hidden)");
  const box = await page.locator("#splitResizer").boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
const paneWidth = (page) => page.evaluate(() => document.getElementById("artifactPane").getBoundingClientRect().width);

test("splitter: 4px dead zone, iframe shield while dragging, release clears it", async (t) => {
  const page = await open(t);
  if (!page) return;
  const { x, y } = await openArtifact(page);
  const start = await paneWidth(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 3, y);
  assert.equal(await page.getAttribute("html", "data-pane-dragging"), null, "3px is inside the dead zone");
  assert.equal(await paneWidth(page), start);

  await page.mouse.move(x - 60, y, { steps: 4 });
  assert.equal(await page.getAttribute("html", "data-pane-dragging"), "true");
  assert.ok((await paneWidth(page)) > start + 40, "pane follows the pointer past the dead zone");
  const shield = await page.evaluate(() => getComputedStyle(document.getElementById("artifactPreviewView")).pointerEvents);
  assert.equal(shield, "none", "iframe must not swallow pointer events mid-drag");

  await page.mouse.up();
  assert.equal(await page.getAttribute("html", "data-pane-dragging"), null);
});

test("splitter: double click snaps to 50/50", async (t) => {
  const page = await open(t);
  if (!page) return;
  const { x, y } = await openArtifact(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 120, y, { steps: 4 });
  await page.mouse.up();
  const box = await page.locator("#splitResizer").boundingBox();
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(400);
  const ratio = await page.evaluate(() => {
    const split = document.getElementById("artifactPane").parentElement.getBoundingClientRect().width;
    return document.getElementById("artifactPane").getBoundingClientRect().width / split;
  });
  assert.ok(Math.abs(ratio - 0.5) < 0.01, `pane ratio is ${ratio.toFixed(3)}`);
});

test("artifact renders in a sandboxed iframe without same-origin access", async (t) => {
  const page = await open(t);
  if (!page) return;
  await openArtifact(page);
  const sandbox = await page.getAttribute("#artifactPreviewView", "sandbox");
  assert.ok(sandbox !== null && !sandbox.includes("allow-same-origin"), `sandbox="${sandbox}"`);
  const frame = page.frameLocator("#artifactPreviewView");
  assert.equal(await frame.locator("h2").textContent(), "Editorial Warmth Artifact");
  assert.equal(await frame.locator(".sw").count(), 3);
});

test("nested confirm dialog blurs the dialog beneath it", async (t) => {
  const page = await open(t);
  if (!page) return;
  await page.evaluate(() => document.getElementById("settingsModal").classList.remove("hidden"));
  await page.click("#deleteAllBtn");
  assert.equal(await page.getAttribute("#settingsModal .cds-dialog", "data-nested-dialog-open"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await page.getAttribute("#settingsModal .cds-dialog", "data-nested-dialog-open"), null);
  assert.equal(await page.evaluate(() => document.getElementById("settingsModal").classList.contains("hidden")), false, "Escape closes only the top dialog");
});

test("text selection uses the warm neutral token instead of the system blue", async (t) => {
  const page = await open(t);
  if (!page) return;
  const selectionBg = () => page.evaluate(() => getComputedStyle(document.querySelector("#composerInput"), "::selection").backgroundColor);
  assert.equal(await selectionBg(), "rgba(31, 30, 29, 0.14)");
  await page.evaluate(() => document.documentElement.setAttribute("data-mode", "dark"));
  assert.equal(await selectionBg(), "rgba(255, 255, 255, 0.2)");
});

test("splitter: artifact pane never shrinks below 420px while open", async (t) => {
  const page = await open(t);
  if (!page) return;
  const { x, y } = await openArtifact(page);
  const start = await paneWidth(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + (start - 300), y, { steps: 6 });
  assert.equal(Math.round(await paneWidth(page)), 420);
  await page.mouse.up();
});

test("chat layout: user bubbles hug the right edge, assistant replies and actions stay left", async (t) => {
  const page = await open(t);
  if (!page) return;
  assert.equal(await page.locator("#chatScene .cds-user-block .cds-user-avatar").count(), 0, "user bubbles carry no avatar");
  const rect = (sel) => page.locator(sel).last().evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width }; });
  const column = await page.locator("#chatScene").evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, width: r.width }; });

  await page.fill("#composerInput", "你好");
  await page.keyboard.press("Enter");
  const short = await rect("#chatScene .cds-user-block");
  assert.ok(Math.abs(short.right - column.right) <= 1, `bubble right edge ${short.right} vs column ${column.right}`);
  assert.ok(short.width < column.width * 0.4, `short message fits its content (${short.width}px)`);

  await page.fill("#composerInput", "一段很长的用户消息。".repeat(40));
  await page.keyboard.press("Enter");
  const long = await rect("#chatScene .cds-user-block");
  assert.ok(long.width <= column.width * 0.85 + 1 && long.width > column.width * 0.8, `long message caps at 85% (${long.width} of ${column.width})`);
  assert.ok(Math.abs(long.right - column.right) <= 1);

  const userActions = await rect("#chatScene .cds-user-block-wrap .cds-message-actions");
  assert.ok(Math.abs(userActions.right - column.right) <= 6, "user actions sit under the bubble on the right");
  const assistantActions = await rect("#chatScene .cds-assistant-block .cds-message-actions");
  assert.ok(assistantActions.left - column.left < 60, `assistant actions start at the left (${assistantActions.left - column.left}px in)`);
});
