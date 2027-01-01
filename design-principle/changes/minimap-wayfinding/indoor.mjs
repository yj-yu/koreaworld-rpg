// Isolate the indoor map and use the room fixture from tests/indoor-map.mjs.
// Use the offline system font so both revisions get identical metrics.
import assert from 'node:assert/strict';
export const views = {pc:[1280,720,false],mobile:[390,664,true],landscape:[844,390,true],narrow:[320,568,true]};

export async function run({page, side, url, capture}) {
  const fixture = new URL('room.html',url).href;
  await page.route(fixture,r => r.fulfill({contentType:'text/html',body:
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><body class="ci-inside"><span id="where">Yongdu-dong, Dongdaemun-gu, Seoul</span></body></html>'}));
  await page.goto(fixture);
  await page.evaluate(async () => {
    const dictionary = await (await fetch(new URL('i18n/en.json',document.baseURI))).json();
    window.__i18n = {tr: text => dictionary[text] ?? text};
    window.__game = {interact: {floor:{
      W:8,D:10,door:[1,4.2],counter:[0,-3],solid:[[-9,-1,-2,1]],group:{position:{x:100,y:4,z:-50}}
    }}};
    await import(new URL('ui/indoor-map.js',document.baseURI).href);
    const {openNearMap} = await import(new URL('ui/near-map.js',document.baseURI).href);
    openNearMap({mode:'walk',pos:{x:101,y:4,z:-47},yaw:0,camYaw:.4});
  });
  const title = page.locator('#nm-title');
  await title.waitFor();
  await page.evaluate(() => document.fonts.ready);
  const bounds = () => title.evaluate(t => {
    const c = t.closest('dialog');
    const {top,bottom,left,right} = c.getBoundingClientRect();
    return {label:t.textContent,extra:t.scrollWidth-t.clientWidth,hidden:t.scrollHeight-t.clientHeight,
      fits:top>=0 && bottom<=innerHeight && left>=0 && right<=innerWidth && c.scrollHeight<=c.clientHeight+1};
  });
  console.log(await bounds());
  await capture('indoor','#near-map');
  if (side === 'after') {
    for (const label of ['Yongdu-dong, Dongdaemun-gu, Seoul','Sillim-dong, Gwanak-gu, Seoul','Macheon-dong, Songpa-gu, Seoul']) {
      await page.locator('#where').evaluate((t,value) => {t.textContent = value;},label);
      await page.waitForFunction(value => document.querySelector('#nm-title').textContent === value, label);
      const box = await bounds();
      assert(box.extra<=1 && box.hidden<=1 && box.fits,JSON.stringify(box));
    }
  }
  await page.locator('.nm-x').click();
  assert(await page.locator('#near-map').isHidden());
}
