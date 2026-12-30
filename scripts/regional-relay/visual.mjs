// npm run ui:visual -- --before <base-origin> --after <branch-origin> \
//   --scenario scripts/regional-relay/visual.mjs --out design-principle/changes/village-mail
// Serve each public/ at its origin. Use the same empty page on both sides so
// the renderer, service workers and live multiplayer cannot affect captures.
export async function run({page,url,side,capture}) {
  await page.route(url,route=>route.fulfill({
    contentType:'text/html; charset=utf-8',
    body:'<!DOCTYPE html><html lang="ko"><meta name="viewport" content="width=device-width"><body></body></html>',
  }));
  await page.goto(url);
  await page.clock.setFixedTime(new Date('2027-01-30T15:01:00Z'));
  await page.evaluate(async()=>{
    const {createCityDiscovery} = await import('/journey/city-discovery.js');
    const G = {map:{}};
    const toXZ = (lat,lon)=>[(lon-126.978)*88237.38,(37.5665-lat)*110950];
    const city = createCityDiscovery({G,toXZ});
    const [x,z] = toXZ(35.2756,127.13816);
    G.st = {pos:{x,z}};
    await city.tourCard(0,0).btns[0][1]();
  });
  const dialog = page.locator('dialog[open]');
  await dialog.waitFor();
  await dialog.evaluate(d=>{ d.scrollTop=d.scrollHeight; });
  await capture('book','dialog[open]');
  // The base has no mail screens. Preserve its actual journey picker,
  // the nearest existing state, for all three comparisons.
  if (side==='after') {
    await dialog.getByRole('button',{name:'마을 우편 배달'}).click();
    await dialog.getByRole('searchbox').waitFor();
  }
  await capture('desk','dialog[open]');
  if (side==='after') {
    await dialog.getByRole('searchbox').fill('ㄱㄹㅅ');
    await dialog.getByRole('button',{name:/강원 - 강릉시/}).click();
    await dialog.locator('[data-mail]').first().waitFor();
  }
  await capture('routes','dialog[open]');
  if (side==='after') {
    await dialog.locator('[data-mail]').first().click();
    await dialog.getByRole('button',{name:'지도에 표시하고 출발'}).waitFor();
  }
  await capture('stops','dialog[open]');
}
