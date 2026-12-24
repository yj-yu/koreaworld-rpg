// Run with ui:visual against local main and PR builds (critic round 27).
// Desktop 1280x720 and phone portrait 390x664 (touch), English: the citizen introduction card that
// opens after Start. It used to ask a second time ('Live as this person / Start as myself') for the
// person already picked on the start screen; it is now an introduction with one button.
import { prepareCitizen } from './indoor-entry.mjs';

export const views = { desk: [1280, 720, false], sport: [390, 664, true] };

export async function run({ page, url, capture }) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    let s = 27; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  });
  await prepareCitizen(page);
  page.on('pageerror', err => console.warn(err.message.slice(0, 160)));
  const target = new URL(url);
  target.searchParams.set('lang', 'en');
  target.searchParams.set('lowspec', '1');
  if (page.viewportSize().width < 600) target.searchParams.set('touch', '1');
  await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.getElementById('start')?.style.display === 'block', null, { timeout: 150000 });
  await page.locator('#start').click({ timeout: 90000 });
  await page.locator('#koop-me.on button.y').waitFor({ timeout: 150000 });
  await page.waitForTimeout(1500);
  await capture('card', '#koop-bd');
}
