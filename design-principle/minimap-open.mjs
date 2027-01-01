// Compare what opens when the minimap is pressed on the street and at home.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { pc: [1280, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, device, capture }) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await prepareCitizen(page);
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  if (device !== 'pc') target.searchParams.set('touch', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').click({ timeout: 100000 });
  await page.locator('#koop-me.on').waitFor({ state: 'hidden' });
  // Only interface layers are compared, so skip drawing the 3D scene.
  await page.evaluate(() => {
    const { renderer } = window.__game;
    renderer.render = (_scene, camera) => camera.updateMatrixWorld();
    document.querySelector('#uc-skip')?.click();
  });
  await page.waitForFunction(() => typeof window.__game.enterHome === 'function' && window.__game.screens &&
    !document.querySelector('#loading')?.getClientRects().length);
  const press = () => device === 'pc' ? page.locator('#mini').click() : page.locator('#mini').tap();
  await press();
  await page.locator('#bigmap[style*="flex"]').waitFor();
  await page.waitForTimeout(3000);
  await capture('street', '#bigmap');
  await page.locator('#bigmap .map-x').click();
  await page.evaluate(() => window.__game.enterHome());
  await page.locator('body.hm-in').waitFor();
  await page.locator('#room-transition').waitFor({ state: 'detached' });
  await press();
  await page.locator('#near-map[open], #hud.xp').waitFor();
  await page.waitForTimeout(500);
  await capture('home', '#mini,#hud,#near-map', { allowMissing: true });
}
