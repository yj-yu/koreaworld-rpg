// Run with ui:visual against local main and PR builds (critic round 26).
// Phone landscape 844x340 and portrait 390x664 (touch): the start screen at scroll 0
// (the start button used to cover the filter chips in landscape), then walking outdoors
// with and without a nearby action (the car button used to be hidden in nearby mode).
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { sland: [844, 340, true], sport: [390, 664, true] };

const START = '#loading';
const WALK = '#mb-root, #mb-top, #explore-use, #hud, #mini, #hud-time';

export async function run({ page, url, capture }) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    // Same start candidates in both builds: a fixed random sequence.
    let s = 26; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  });
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const target = new URL(url);
  target.searchParams.set('lang', 'en');
  target.searchParams.set('lowspec', '1');
  target.searchParams.set('touch', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('start')?.style.display === 'block' && document.querySelector('#ld-who .wh-c img'), null, { timeout: 120000 });
  await page.waitForTimeout(2500);
  await capture('start', START);
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').click({ timeout: 100000 });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4 && document.body.classList.contains('nearby-mode'), null, { timeout: 120000 });
  await page.evaluate(() => document.querySelector('#uc-skip')?.click());
  await page.waitForTimeout(5000);
  await capture('walk', WALK, { allowMissing: true });
  // A nearby action row ('Go into my home') with the same text in both builds.
  await page.evaluate(() => {
    const root = document.getElementById('explore-use');
    root.hidden = false; document.querySelector('#use-action span').textContent = 'Go into my home';
  });
  await page.waitForTimeout(600);
  await capture('walk-use', WALK, { allowMissing: true });
}
