import assert from 'node:assert/strict';

// A sea leg cannot be assembled by increasing the ordinary land radius.
export async function islandTrip({ page, inp, click, first }) {
  await click('menu');
  await inp.fill('목포역');
  const station = page.locator('#sw-list [data-i]').filter({ hasText: '기차역' }).filter({ hasText: '목포역' }).first();
  const index = await station.getAttribute('data-i');
  await click('access:choose');
  await click('access:start:' + index);
  await first.filter({ hasText: '목포역' }).waitFor();
  await click('access:sail');
  const sailing = page.locator('[data-region^="access:sailto:"]').filter({ hasText: '제주' });
  assert.match(await sailing.innerText(), /35,400/);
  await sailing.tap();
  await click('access:find:bus');
  const list = page.locator('#sw-list');
  const add = page.locator('[data-region="access:add:0"]');
  const a = await add.innerText();
  assert.match(await list.innerText(), /제주/);
  assert.equal(await page.locator('[data-region^="access:radius:"]').count(), 0);
  await click('access:nearpage:next');
  await page.locator('[data-region="access:nearpage:prev"]').waitFor();
  const b = await add.innerText();
  assert.notEqual(b, a);
  await click('access:nearpage:prev');
  await page.locator('[data-region="access:nearpage:next"]').waitFor();
  assert.equal(await add.innerText(), a);
  await click('access:add:0');
  await click('access:ferry');
  await click('access:ferryleg:0');
  await list.filter({ hasText: '270 min' }).waitFor();
  assert.match(await list.innerText(), /35,400/);
  assert.ok(await list.evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('access:back');
  await first.filter({ hasText: '목포역' }).waitFor();
  assert.equal(await page.locator('#sw-list [data-i]').count(), 2);
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
}
