// npm run ui:visual -- --before <base-origin> --after <branch-origin> \
//   --scenario scripts/regional-access/visual.mjs --out design-principle/changes/village-services
// Serve public/ at each origin. Keep the same player position and itinerary
// on both sides, including the nearest existing screen for new detail views.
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
    window.openBook = ()=>city.tourCard(0,0).btns[0][1]();
    await window.openBook();
  });
  const selector = 'dialog[open]';
  const dialog = page.locator(selector);
  const button = name=>dialog.getByRole('button',{name,exact:typeof name==='string'});
  await button('마을 우편 배달').click();
  await dialog.getByRole('searchbox').fill('강릉시');
  await button(/^강원 - 강릉시/).click();
  await dialog.locator('[data-mail="rel-q42056-c81e9f94611f"]').click();
  await button('지도에 표시하고 출발').waitFor();
  await capture('preview',selector);
  if (side==='after') {
    await button('코스 주변 시설').click();
    await dialog.getByRole('combobox').selectOption('-1');
    await dialog.locator('[data-facility="info"]').waitFor();
  }
  await capture('nearby',selector);
  if (side==='after') {
    await dialog.locator('[data-facility="info"]').click();
    await button('시설 위치 표시').waitFor();
  }
  await capture('details',selector);
  if (side==='after') {
    await button('‹ 시설 목록').click();
    await button('‹ 돌아가기').click();
  }
  await button('지도에 표시하고 출발').click();
  await dialog.waitFor({state:'detached'});
  await page.evaluate(()=>window.openBook());
  await button(/^다음 목적지 표시/).waitFor();
  await capture('active',selector);
}
