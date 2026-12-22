import { chromium } from 'playwright';

const URL_BASE = 'http://localhost:5173/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(URL_BASE, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);

await page.getByRole('radio', { name: 'Code' }).click();
const aside = page.locator('aside');
const title = 'Token build pipeline cleanup';
await aside.locator('.cds-session-row, tr', { hasText: title }).first().hover();
await aside.getByRole('button', { name: `More options for ${title}` }).click();
await page.locator('[data-menu-root]').getByRole('menuitem', { name: /^Open in/, exact: false }).first().hover();
await page.getByRole('menu', { name: 'Open in', exact: true }).getByRole('menuitem', { name: 'Split view', exact: true }).click();
await page.waitForTimeout(1200);

const box = await page.evaluate(() => {
  const r = document.querySelector('.cds-session-split-resizer');
  if (!r) return null;
  const b = r.getBoundingClientRect();
  return { x: b.x, y: b.y, width: b.width, height: b.height };
});
console.log('resizer box:', JSON.stringify(box));
await page.screenshot({ path: '/tmp/claude-split-boundary-full.png' });
if (box) {
  await page.screenshot({
    path: '/tmp/claude-split-boundary-zoom.png',
    clip: { x: Math.max(0, box.x - 130), y: 0, width: 268, height: 520 }
  });
  await page.mouse.move(box.x + box.width / 2, box.y + 300);
  await page.waitForTimeout(400);
  await page.screenshot({
    path: '/tmp/claude-split-boundary-hover.png',
    clip: { x: Math.max(0, box.x - 130), y: 180, width: 268, height: 320 }
  });
}
await browser.close();
console.log('done');
