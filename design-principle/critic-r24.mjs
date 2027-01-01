// Run with ui:visual against local main and PR builds (critic round 24).
// Phone portrait 390x664 and landscape 844x340: walking controls (car button), the driving HUD
// (wish chip, folded story card, Follow and place line) and the full map header with the current place.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { mobile: [390, 664, true], land: [844, 340, true] };

const HUD = '#mb-root, #god-wish, #god-vg, #explore-plan, #hud-time, #explore-use, #spd-w, #toast';

export async function run({ page, url, capture }) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const target = new URL(url);
  target.searchParams.set('lang', 'en');
  target.searchParams.set('touch', '1');
  target.searchParams.set('lowspec', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').click({ timeout: 100000 });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4 && document.body.classList.contains('explore'), null, { timeout: 120000 });
  await page.evaluate(() => document.querySelector('#uc-skip')?.click());
  await page.waitForTimeout(4000);
  await capture('walk', HUD, { allowMissing: true });
  // Before hides the car button on foot. Call the car through the same button in both builds.
  await page.evaluate(() => document.getElementById('mb-btn-car').click());
  await page.waitForFunction(() => window.__game.st.mode === 'drive', null, { timeout: 60000 });
  await page.waitForTimeout(5000);
  await capture('car', HUD, { allowMissing: true });
  await page.evaluate(() => document.getElementById('mb-btn-car').click());
  await page.waitForFunction(() => window.__game.st.mode === 'walk', null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__game.map.toggleBig());
  await page.locator('#bigmap[open]').waitFor({ timeout: 30000 });
  await page.waitForTimeout(1500);
  await capture('map-head', '#bigmap .world-head', { allowMissing: true });
}
