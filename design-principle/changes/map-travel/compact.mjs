// Compact landscape. Capture matching windows with a mouse and with touch.
import { join } from 'node:path';

export const views = { pc: [568, 320, false], mobile: [568, 320, true] };

export async function run({ page, url, device, side, capture }) {
  const touch = views[device][2];
  const press = selector => page.locator(selector)[touch ? 'tap' : 'click']();
  page.setDefaultTimeout(120000);
  await page.addInitScript(() => localStorage.setItem('seoulworld.ui.v1', JSON.stringify({ guide: 1 })));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  async function pair(name) {
    await page.mouse.move(4, 4);
    await page.waitForTimeout(300);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    if (process.env.MAP_ORIGINALS) {
      const path = join(process.env.MAP_ORIGINALS, name, device + '-' + side + '.png');
      await page.screenshot({ path, scale: 'css', timeout: 60000 });
    }
    await capture(name, '#bigmap');
  }
  for (const [lang, width] of [['en', 568], ['ko', 480]]) {
    await page.setViewportSize({ width, height: 320 });
    const params = '?npc=0&lang=' + lang + (touch ? '&touch=1&lowspec=1' : '&touch=0');
    await page.goto(new URL(params, url).href, { waitUntil: 'domcontentloaded' });
    await press('#start');
    await page.waitForFunction(() => window.__game?.worldFrames >= 30 && window.__game.screens &&
      document.getElementById('loading').style.display === 'none', null, { timeout: 120000 });
    await page.evaluate(() => {
      if (document.pointerLockElement) document.exitPointerLock();
      window.__loopHook = () => {};
    });
    await page.waitForFunction(() => !document.pointerLockElement);
    await press('#mini');
    await page.waitForFunction(() => window.__game.map.bigOpen);
    await page.locator('#bigmap .map-shortcuts').waitFor();
    await pair('map-' + lang);
    await press('#bigmap .map-shortcuts');
    await page.locator('#map-chips button').first().waitFor();
    await pair('places-' + lang);
  }
}
