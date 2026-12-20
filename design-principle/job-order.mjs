// Compare the same citizen and order. On main the order feature does not exist yet.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { pc: [1280, 720, false], narrow: [640, 720, false], mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, side, capture }) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
  await prepareCitizen(page);
  const target = new URL(url);
  target.searchParams.set('lang', 'ko');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').click({ timeout: 100000 });
  await page.locator('#koop-me.on').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => window.__game?.worldFrames >= 4 && document.body.classList.contains('explore'));
  await page.locator('#ui-coach.open #uc-skip').click({ timeout: 60000 });
  await page.locator('#god-wish.min .chip').waitFor({ state: 'visible', timeout: 60000 });
  await page.waitForFunction(() => !document.body.matches('.ui-modal,.ui-quiet,.map-open'));
  await page.waitForFunction(() => getComputedStyle(document.body).getPropertyValue('--task-bg'));
  await page.evaluate(() => document.fonts.ready);
  await page.clock.setFixedTime(new Date('2026-12-20T03:15:00Z'));
  if (side === 'after') {
    await page.evaluate(async () => {
      const { orderCard } = await import(new URL('economy/job-shift.js', document.baseURI));
      orderCard(document, { head: '손님 2/4', time: '12:15', item: '칼국수', price: '10,000원', verb: '주문 받기' });
    });
  }
  if (side === 'after') await page.locator('#job-order button').waitFor({ state: 'visible' });
  await capture('order', '#job-order', { allowMissing: side === 'before' });
}
