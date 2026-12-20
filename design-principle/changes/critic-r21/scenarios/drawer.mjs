// Friends drawer on desktop: hero name (person romanization), rail names and the footer place line.
import { boot, possess } from './common.mjs';
export const views = { pc: [1280, 720, false] };

export async function run({ page, url, capture }) {
  await boot(page, url);
  await possess(page);
  await page.evaluate(() => window.__game.openNpc?.());
  await page.waitForTimeout(4000);
  await capture('drawer', '.world-foot');
}
