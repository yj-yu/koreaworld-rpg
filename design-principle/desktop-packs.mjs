// Pass the two apps/desktop/ui/packs.html HTTP URLs from two local checkouts to ui:visual.
import { PACKS } from '../scripts/app-files.mjs';
import assert from 'node:assert/strict';

export const views = { pc:[980,670,false], compact:[860,465,false], mobile:[390,844,true], landscape:[844,390,true] };
const sizes = [528,244,583,236,81,139,163,275,29,164];
export async function run({ page, url, device, side, capture }) {
  const mobile = views[device][2];
  const packs = PACKS.map(([id, first, ko, en], i) => ({
    id, ko, en, want:!!first, files:10, haveFiles:0, haveBytes:0, bytes:(sizes[i] || 100) * 1e6,
  }));
  await page.addInitScript(({mobile, packs}) => {
    const state = { app:mobile ? 'android' : 'desktop', ready:true, build:'example', free:20e9, packs };
    window.koopFiles = { call:async what => { window.action = what; return JSON.stringify(state); } };
    Object.defineProperty(navigator, 'language', { get:() => location.hash.slice(1) });
  }, { mobile, packs });
  for (const lang of ['ko', 'en']) {
    await page.goto(url + '?lang=' + lang + '#' + lang);
    await page.waitForSelector('#list li');
    await capture('files-' + lang, 'main');
    if (side !== 'after') continue;
    assert.equal(await page.locator('#country').isVisible(), !mobile);
    if (!mobile) {
      const overflow = await page.evaluate(() => [...document.querySelectorAll('button:not([hidden])')].some(el => {
        const b = el.getBoundingClientRect();
        return b.top < 0 || b.bottom > innerHeight || b.right > innerWidth;
      }));
      assert.equal(overflow, false, device + ' ' + lang);
      await page.locator('#country').click();
      assert.equal(await page.evaluate(() => window.action), 'country');
    }
  }
}
