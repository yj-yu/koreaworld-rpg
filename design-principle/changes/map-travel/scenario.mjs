// Run with design-principle/visual-review.mjs against two local builds.
import { join } from 'node:path';

export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, side, device, capture }) {
  const [width, height, touch] = views[device];
  const press = sel => page.locator(sel)[touch ? 'tap' : 'click']();
  const wait = fn => page.waitForFunction(fn, null, { timeout: 90000 });
  async function pair(view, selector) {
    await page.mouse.move(width - 3, height - 3);
    await page.waitForTimeout(320);
    await wait(() => document.fonts.status === 'loaded');
    if (process.env.MAP_ORIGINALS) {
      const path = join(process.env.MAP_ORIGINALS, view, device + '-' + side + '.png');
      await page.screenshot({ path, scale: 'css', timeout: 60000 });
    }
    await capture(view, selector);
  }
  page.setDefaultTimeout(90000);
  const target = new URL(url);
  target.search = '?lang=ko&npc=0&touch=' + (touch ? '1&lowspec=1' : '0');
  // Use the same installed fallback fonts on both sides of the comparison.
  await page.route('https://cdn.jsdelivr.net/**', route => route.fulfill({ body: '', contentType: 'text/css' }));
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await press('#start');
  await wait(() => window.__game?.worldFrames >= 24 && window.__game.screens &&
    document.querySelector('body.explore #ui-coach.open') && document.querySelector('#loading').style.display === 'none');
  await page.evaluate(() => {
    if (document.pointerLockElement) document.exitPointerLock();
    window.__loopHook = () => {};
  });
  await wait(() => !document.pointerLockElement);
  console.log('Start', await page.evaluate(() => window.__game.st.pos.toArray()));
  await press('#uc-next');
  if (!touch) await pair('look', '#ui-coach');
  await press('#uc-next');
  await pair('guide', '#mini, #ui-coach');
  await press('#mini');
  await wait(() => window.__game.map.bigOpen && document.querySelector('#bigmap .world #map-chips button'));
  await pair('map', '#bigmap');
  await press('#bigmap .map-shortcuts');
  await pair('places', '#bigmap');
  // The old dialog always opens a preview. On the branch, choose directions first.
  if (await page.locator('#map-details').count()) await press('label:has(#map-details)');
  await press('#map-chips button:first-child');
  await wait(() => document.querySelector('#ui-place[open]'));
  await pair('directions', '#bigmap, #ui-place');
  await press('#up-close');
  await press('#bigmap .map-x');
  if (await page.locator('#ui-coach.open').count()) await press('#uc-skip');

  await page.evaluate(() => { window.__game.map.pickDest('자동 비행 목적지'); });
  await wait(() => window.__game.map.bigOpen);
  await pair('destination', '#bigmap');
  await press('#bigmap .map-x');

  if (!touch) {
    await press('#keys-toggle');
    await press('#keys-pop [data-cat="ctrl"]');
    await pair('controls', '#keys');
    await press('#keys-toggle');
  }
  await page.evaluate(() => window.__game.ui.open('help'));
  await wait(() => document.querySelector('#ui-help .ui-binding'));
  if (touch) await page.locator('#ui-help-find').fill('지도와 길 찾기');
  await pair('help', '#ui-menu');
  if (device === 'mobile') await arrival(page, url, pair);
}

// Recreate the short overlap between a first power notice and the opening
// citizen choices. Use the same narrow-screen fixture as citizen-drawer.
async function arrival(page, url, pair) {
  const source = await page.evaluate(() => Array.from(document.querySelectorAll(
    'head > style:first-of-type,link[rel="stylesheet"][href*="assets/"]'), e => e.outerHTML).join(''));
  const scene = new URL('arrival-check.html', url).href;
  await page.route(scene, route => route.fulfill({ contentType: 'text/html; charset=utf-8',
    body: '<!doctype html><html lang="ko"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      source + '<body class="mb-touch mb-port"><div id="toast"></div></body></html>' }));
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto(scene);
  await page.evaluate(async () => {
    const n = { uuid: 'arrival', displayName: '소연', districtShort: '관악구', age: 25, plan: [], anchors: {} };
    window.__god = { s: { a: { possess: 1, door: 1 } }, sv() {} };
    window.__game = { ensureNpc: () => ({ life: { n } }) };
    const [side, power, vignette] = await Promise.all([
      import('./ui/side-dock.js'), import('./god/god.js'), import('./god/vignette.js'),
    ]);
    side.start();
    power.wake('door', 1);
    await vignette.start(n, 12);
  });
  await page.locator('#god-vg .vg-tease').tap();
  await page.locator('#god-vg .sd-grip').waitFor();
  await page.locator('#god-wake.on').waitFor({ timeout: 2000 });
  const gap = await page.evaluate(() => document.querySelector('#god-vg').getBoundingClientRect().top -
    document.querySelector('#god-wake').getBoundingClientRect().bottom);
  console.log('Power notice clearance', gap);
  await pair('arrival', '#god-vg, #god-wake, #god-wish');
}
