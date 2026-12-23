import { chromium } from '@playwright/test';
const b = await chromium.launch({
  args: ['--autoplay-policy=no-user-gesture-required'],
  ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
});
const page = await b.newPage({ viewport: { width: 1180, height: 820 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(new URL('../../docs/ux/prototype/index.html', import.meta.url).href);
// Usage: node tools/prototype/walk.mjs   (screenshots go to test-results/prototype/)
const shot = (n) => page.screenshot({ path: `test-results/prototype/${n}.png` });
await page.waitForSelector('#egg.ready', { timeout: 15000 });
await page.waitForTimeout(800);
await shot('1-landing');
await page.click('#egg', { force: true });
await page.waitForSelector('#s-setup.on', { timeout: 15000 });
await page.waitForTimeout(600);
await shot('2-setup');
await page.click('[data-k=listen] [data-v=touch]');
await page.click('#setup-done');
await page.waitForSelector('#s-home.on');
await page.waitForTimeout(1200);
await shot('3-home');
await page.click('#play', { force: true });
const waitKey = () => page.waitForFunction(() => window.__proto.waiting, null, { timeout: 30000 });
const tap = async (m) => {
  await waitKey();
  await page.locator(`#kb-lesson [data-m="${m}"]`).dispatchEvent('pointerdown');
};
await waitKey();
await shot('4-lesson-bunny');
await tap(64);
await tap(61); // a miss, then bunny ears
await waitKey();
await shot('5-meet-c');
await tap(60);
for (let r = 0; r < 3; r++) {
  if (r === 2) {
    await tap(62);
    await tap(65);
    await waitKey();
    await shot('6-find-help');
  }
  await tap(r === 1 ? 72 : 60);
}
const song = [64, 62, 60, 64, 62, 60, 60, 60, 60, 60, 62, 62, 62, 62, 64, 62, 60];
await waitKey();
await shot('7-song');
for (const [i, m] of song.entries()) {
  if (i === 5) await tap(65);
  await tap(m);
}
await page.waitForSelector('#s-celebrate.on', { timeout: 30000 });
await page.waitForTimeout(1600);
await shot('8-celebrate');
await page.click('#stars button');
await page.waitForSelector('#s-map.on');
await page.waitForTimeout(3500);
await shot('9-map');
await page.click('#s-map .homebtn');
await page.waitForTimeout(2000);
await shot('10-home-flower');
await page.click('#d-stage');
await page.waitForTimeout(700);
for (const m of [60, 64, 67, 72, 61]) {
  await page.locator(`#kb-stage [data-m="${m}"]`).dispatchEvent('pointerdown');
  await page.waitForTimeout(120);
}
await shot('11-stage');
await page.click('#s-stage .homebtn');
await page.waitForTimeout(700);
const g = await page.locator('#gear').boundingBox();
await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
await page.mouse.down();
await page.waitForTimeout(1200);
await page.mouse.up();
const early = await page.evaluate(() => window.__proto.cur);
await page.mouse.down();
await page.waitForTimeout(3300);
await page.mouse.up();
await page.waitForSelector('#s-grown.on');
await page.waitForTimeout(500);
await shot('12-grown');
await page.click('#g-eve');
await page.click('#g-back');
await page.waitForTimeout(1200);
await shot('13-home-evening');
console.log('short hold stayed on:', early, '| state:', JSON.stringify(await page.evaluate(() => window.__proto.S)));
await page.reload();
await page.waitForSelector('#egg.ready');
await page.waitForTimeout(900);
await shot('14-landing-evening-return');
await page.click('#egg', { force: true });
await page.waitForSelector('#s-home.on', { timeout: 15000 });
console.log('returning visit skips setup: ok');
console.log('errors:', errs.length ? errs : 'none');
await b.close();
