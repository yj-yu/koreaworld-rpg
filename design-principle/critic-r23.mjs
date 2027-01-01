// Run with ui:visual against local main and PR builds (critic round 23).
// Mobile: the My life card with several low needs (+N badge) and the arrival card with the coach.
// PC: the top bar and place card (gov chip name, home dock label).
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { pc: [1280, 720, false], mobile: [390, 844, true] };

export async function run({ page, url, device, capture }) {
  const touch = views[device][2];
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const target = new URL(url);
  target.searchParams.set('lang', 'en');
  if (touch) target.searchParams.set('touch', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').click({ timeout: 100000 });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4 && document.body.classList.contains('explore'), null, { timeout: 120000 });
  await page.evaluate(() => document.querySelector('#uc-skip')?.click());
  await page.waitForTimeout(2500);
  // 낮은 욕구 셋: 가장 급한 하나만 알리고 나머지는 카드에 +N (23차 E2)
  await page.evaluate(() => { const n = window.__game.life?.state?.n; if (n) Object.assign(n, { hun: 12, soc: 18, hyg: 22 }); });
  await page.waitForTimeout(3000);
  await capture('life-card', '#life-pill, #hud', { allowMissing: true });
  if (touch) {
    await page.evaluate(() => window.__game.searchTeleport('Haeundae'));
    await page.locator('#city-banner.on').waitFor({ timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1200);
    await capture('arrival', '#hud, #city-banner, #gov-chip, #ui-nearby, #journey-radio, #city-quiz, #ui-coach', { allowMissing: true });
  } else {
    await capture('topbar', '#hud, #gov-chip, #topbar, #side-dock, #ui-coach', { allowMissing: true });
  }
}
