// Touch top bar (#mb-top) after possessing: the people icon now carries a 'People' caption.
import { boot, possess } from './common.mjs';
export const views = { mobile: [390, 844, true], landscape: [844, 390, true] };

export async function run({ page, url, capture }) {
  await boot(page, url);
  await possess(page);
  await page.waitForTimeout(3000);
  await capture('top-bar', '#mb-top');
}
