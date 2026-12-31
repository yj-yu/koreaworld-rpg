import {play} from './travelling-exhibit-play.mjs';
// Run against two static servers rooted at public/. Both start in Daejeon.
export async function run({page, side, url, capture}) {
  await page.goto(new URL('/journey/museum-directory.js',url).href);
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body>');
  await page.evaluate(async () => {
    const {openMuseumDirectory} = await import('/journey/museum-directory.js');
    await openMuseumDirectory({
      position:{x:0,z:0}, cities:[], mark(){}, travel(){},
      toXZ:(lat,lon)=>[(lon-127.35698)*90000,(36.368281-lat)*111000],
    },{core:{cityAt:()=>({id:'대전'})}});
  });
  await page.locator('#museum-directory article').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await capture('directory','#museum-directory');
  if (side === 'after') await play({page, capture});
  else {
    // Before this feature, the museum directory was the closest
    // reachable view. No show, puzzle or award screens existed.
    for (const name of ['studio','collection','transit','layout','audience','report','labels','packing']) {
      await capture(name,'#museum-directory');
    }
  }
}
