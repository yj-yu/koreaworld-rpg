import assert from 'node:assert/strict';

export const views = {pc:[1440,900,false], mobile:[390,844,true], landscape:[844,390,true]};

export async function run({page, side, url, capture, device}) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url + '?lang=ko#peninsula');
  // Keep the page background in captures of the entire document.
  await page.addStyleTag({content:'html:root,html:root body{background:var(--paper,white)!important}'});
  await page.locator('#kr-types button').last().waitFor();
  await page.locator('#kr-curve path').last().waitFor();
  const small = device === 'mobile', low = device === 'landscape';
  const still = async () => page.evaluate(async () => {
    await document.fonts.ready;
    for (let i=0; i<3; i++) await new Promise(requestAnimationFrame);
  });
  async function snap(name, target, gap=76) {
    await still();
    if (side === 'after' && ['switch','match','culture','lookup','zoom','sky-map'].includes(name)) {
      await page.waitForFunction(() => document.getElementById('kr-grid').value === '100 m 격자');
    }
    await page.locator(target).evaluate((el, offset) => {
      window.scrollBy({top:el.getBoundingClientRect().top-offset,behavior:'instant'});
    }, gap);
    await page.mouse.move(1,1);
    await still();
    await capture(name, 'body');
  }
  const select = label => page.locator('#kr-views').getByText(side === 'after' ? {Seoul:'서울',Busan:'부산'}[label] : label,{exact:true}).click();
  const input = page.locator('#kr-find');
  const focus = small ? '#kr-views' : low ? '.kr-side' : '.kr-map';
  await snap('overview','.kr-map');
  await input.fill('류경호텔');
  assert.match(await page.locator('#kr-name').textContent(), side === 'after' ? /류경호텔/ : /Ryugyong/);
  await snap('match',focus,small ? 460 : 76);
  await select('Seoul');
  if (side === 'after') assert(await page.locator('#kr-go').isHidden());
  await snap('switch',focus,small ? 460 : 76);
  await select('Busan');
  await page.locator('#kr-types button').nth(3).click();
  await snap('culture',small ? '#kr-views' : low ? '#kr-types' : '.kr-map');
  await page.locator('#kr-types button').nth(3).click();
  await input.fill('Station');
  await input.press('Enter');
  await snap('lookup',focus,small ? 460 : 76);
  if (side === 'after') {
    assert.match(await page.locator('#kr-count').textContent(), /^2 \/ /);
    await page.locator('#kr-scale button').first().click();
  }
  await snap('zoom',focus,small ? 460 : 76);
  await snap('skyline',low ? '#kr-sky' : '.kr-wide',low ? 50 : 72);
  const sky = await page.locator('#kr-sky').boundingBox();
  const left = sky.width < 500 ? 40 : 48;
  const towerX = sky.x+left+(37.513-33)/9.6*(sky.width-left-8);
  const towerY = sky.y+sky.height-28-555/600*(sky.height-46);
  if (device === 'pc') await page.mouse.click(towerX,towerY);
  else await page.touchscreen.tap(towerX,towerY);
  if (side === 'after') assert.match(await page.locator('#kr-sky-name').textContent(), /555 m/);
  await snap('tower',low ? '#kr-sky' : '.kr-wide',low ? 50 : 72);
  if (side === 'after') {
    await page.locator('#kr-locate').click();
    assert.match(await page.locator('#kr-name').textContent(), /롯데월드타워/);
  }
  await snap('sky-map',focus,small ? 460 : 76);
  await snap('reach',small || low ? '#kr-curve' : '.kr-reach',small ? 325 : low ? 56 : 76);
  const r = await page.locator('#kr-curve').boundingBox();
  const x = r.x+44+(r.width-58)/20, y = r.y + r.height*.5;
  if (device === 'pc') await page.mouse.click(x,y);
  else await page.touchscreen.tap(x,y);
  await snap('reach-1km',small || low ? '#kr-curve' : '.kr-reach',small ? 325 : low ? 56 : 76);
  if (side === 'after') assert.equal(await page.locator('#kr-radius').inputValue(),'1');
  await page.route('**/peninsula.json',r=>r.fulfill({status:503,body:''}),{times:1});
  await page.goto(url + '?lang=ko&mark=Ryugyong+Hotel#peninsula');
  await page.addStyleTag({content:'html:root,html:root body{background:var(--paper,white)!important}'});
  await page.locator('#peninsula > .minor').waitFor();
  await snap('reload','#peninsula > .minor',low ? 88 : 230);
  if (side==='after') {
    await page.locator('#kr-error button').click();
    await page.locator('#kr-types button').last().waitFor();
    assert.equal(await page.locator('#kr-error').count(),0);
  }
  assert.deepEqual(errors, []);
}
