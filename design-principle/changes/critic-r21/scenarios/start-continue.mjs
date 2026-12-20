// Start screen with a saved continue state (seoulworld-rpg.cont.v1) on both revisions.
// main has no Continue, so Before shows the usual start button for the same citizen pool.
import { boot } from './common.mjs';
export const views = { pc: [1280, 720, false], mobile: [390, 844, true] };

export async function run({ page, url, capture }) {
  await boot(page, url, { cont: true });
  await page.locator('#start').waitFor({ state: 'visible', timeout: 120000 });
  await page.waitForFunction(() => !document.getElementById('start').disabled, null, { timeout: 120000 });
  await page.waitForTimeout(2500);
  await capture('start', '.ld-info');
}
