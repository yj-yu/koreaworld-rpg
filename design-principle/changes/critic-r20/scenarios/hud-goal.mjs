// Collapsed place card (#hud-me) right after possessing a citizen with a goal, touch portrait and landscape.
import { boot, possess } from './common.mjs';
export const views = { mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, capture }) {
  await boot(page, url);
  await possess(page);
  await page.waitForTimeout(3000);
  await page.evaluate(() => document.getElementById('hud')?.classList.remove('xp'));
  await capture('hud', '#hud-me');
}
