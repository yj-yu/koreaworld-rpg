// Run with ui:visual against local main and PR builds (critic round 22).
// Mobile: city arrival card stack in Busan and the phone with the current place line.
// PC: an English citizen answer in the drawer.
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
  if (touch) {
    await page.evaluate(() => window.__game.searchTeleport('Haeundae'));
    await page.locator('#city-banner.on').waitFor({ timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(1200);
    await capture('arrival', '#hud, #city-banner, #gov-chip, #ui-nearby, #journey-radio, #city-quiz', { allowMissing: true });
    await page.waitForTimeout(6500);
    await capture('arrival-next', '#hud, #city-banner, #gov-chip, #ui-nearby, #journey-radio, #city-quiz', { allowMissing: true });
    await page.evaluate(async () => (await window.__game.phone()).go('home'));
    await page.waitForTimeout(2000);
    await capture('phone', '#ph');
  } else {
    await page.evaluate(() => window.__game.openNpc?.());
    await page.waitForTimeout(3000);
    for (const q of ['Do you live with your family?', 'What do you do for work?']) {
      await page.evaluate(q => [...document.querySelectorAll('#npc-drawer button')].find(b => b.innerText.replace(/\s+/g, ' ').trim() === q)?.click(), q);
      await page.waitForTimeout(3500);
    }
    await capture('chat', '#npc-drawer');
  }
}
