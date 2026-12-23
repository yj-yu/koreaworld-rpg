// Run with ui:visual against local main and PR builds (critic round 25).
// Desktop 1280x720: the top bar with the new car button and the shortcut hints (R My car),
// then the same bar while driving (the car button turns into Get out).
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { pc: [1280, 720, false] };

const BAR = '#topbar, #keys, #key-suggestion, #hud-time, #mini';

export async function run({ page, url, capture }) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const target = new URL(url);
  target.searchParams.set('lang', 'en');
  target.searchParams.set('lowspec', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').click({ timeout: 100000 });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4 && document.body.classList.contains('explore'), null, { timeout: 120000 });
  await page.evaluate(() => document.querySelector('#uc-skip')?.click());
  await page.waitForTimeout(4000);
  await capture('walk', BAR, { allowMissing: true });
  // Before has no car button. Call the car through the same game call in both builds.
  await page.evaluate(() => window.__game.toggleCar(true));
  await page.waitForFunction(() => window.__game.st.mode === 'drive', null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  await capture('drive', BAR, { allowMissing: true });
}
